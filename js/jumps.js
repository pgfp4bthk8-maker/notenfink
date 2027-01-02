// Sprungmarken (seit 0.64.0, Wunsch des Nutzers 19.12.2026, Plan in docs/plan-wiederholungen.md).
// abcjs 6.7.3 zeichnet D.C./D.S./Fine/Coda, springt beim Abspielen aber nicht (Wiederholungen |: :| und
// Klammern [1 [2 kann es selbst). Diese Datei rechnet die Spielreihenfolge der Takte aus und baut daraus
//   - den Zeitplan für Cursor, Bewertung und Zählzeiten (patchTimer: noteTimings von abcjs umsortieren),
//   - eine ausgeschriebene Fassung fürs Vorspielen (unrollAbc).
// Die Noten bleiben dabei so angezeigt, wie sie geschrieben sind – der Cursor springt.
//
// Zeichen im ABC (so schreibt sie pieces.js):
//   !segno! an der ersten Note eines Takts = Ziel von D.S.     !coda! an einer Note = Coda (Ziel von „zur Coda“)
//   !coda! am Taktstrich = „zur Coda“ (dort springt man nach D.C./D.S. al Coda zur Coda)
//   !fine! am Taktstrich = Fine                                !D.C.alfine! usw. am Taktstrich = Sprung
//   Anmerkung "_mit Wiederholung" an einer Note im Sprung-Takt = nach dem Sprung Wiederholungen spielen
// Regel nach dem Sprung (Nutzer-Entscheidung): ohne Wiederholungen, gleich die letzte Klammer.

export const JUMPS = {
  'D.C.alfine': { back: 'start', end: 'fine', text: 'D.C. al Fine' },
  'D.S.alfine': { back: 'segno', end: 'fine', text: 'D.S. al Fine' },
  'D.C.alcoda': { back: 'start', end: 'coda', text: 'D.C. al Coda' },
  'D.S.alcoda': { back: 'segno', end: 'coda', text: 'D.S. al Coda' },
};
export const WITH_REPEAT = 'mit Wiederholung';

export const hasJump = (abc) => /!D\.[CS]\.al(fine|coda)!/.test(abc || '');

function endings(s) {
  return String(s).split(/[,\s]+/).flatMap((p) => {
    const r = /^(\d+)-(\d+)$/.exec(p);
    if (r) { const a = []; for (let k = Number(r[1]); k <= Number(r[2]); k++) a.push(k); return a; }
    return /^\d+$/.test(p) ? [Number(p)] : [];
  });
}

/** Takte der ersten Stimme mit allen Zeichen. len und off in Ganzen (Triolen eingerechnet). */
export function readMeasures(abc) {
  const tune = window.ABCJS.parseOnly(abc)[0];
  const lines = abc.split('\n');
  let hdr = 0;
  for (const l of lines) { hdr += l.length + 1; if (/^K:/.test(l)) break; }
  const measures = [];
  let cur = null, pend = { repStart: false, volta: null }, volta = null, trip = null;
  const flags = () => ({ repStart: false, repEnd: false, volta: null, segno: false, coda: false, toCoda: false, fine: false, jump: null, withRep: false });
  const close = () => { if (cur) measures.push(cur); cur = null; };
  tune.lines.forEach((line) => {
    if (!line.staff || !line.staff[0]) return;
    line.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'bar') {
        const prev = cur || measures[measures.length - 1];
        if (cur) close();
        const dec = e.decoration || [];
        if (prev) {
          if (e.type === 'bar_right_repeat' || e.type === 'bar_dbl_repeat') prev.repEnd = true;
          if (dec.includes('fine')) prev.fine = true;
          if (dec.includes('coda')) prev.toCoda = true;
          const j = dec.find((d) => JUMPS[d]);
          if (j) prev.jump = j;
        }
        if (e.endEnding) volta = null;
        if (e.startEnding) volta = endings(e.startEnding);
        pend = { repStart: e.type === 'bar_left_repeat' || e.type === 'bar_dbl_repeat', volta };
        return;
      }
      if (e.el_type !== 'note') return;
      if (!cur) {
        cur = { ...flags(), from: e.startChar, to: e.endChar, len: 0, notes: [], repStart: pend.repStart, volta: pend.volta || volta };
        pend = { repStart: false, volta: null };
      }
      if (e.startTriplet) trip = e.tripletMultiplier || 2 / 3;
      const mult = trip || 1;
      if (e.endTriplet) trip = null;
      const dec = e.decoration || [];
      if (dec.includes('segno')) cur.segno = true;
      if (dec.includes('coda')) cur.coda = true;
      if (dec.includes('fine')) cur.fine = true;
      if ((e.chord || []).some((c) => c.name === WITH_REPEAT)) cur.withRep = true;
      cur.notes.push({ start: e.startChar, off: cur.len });
      cur.len += (e.duration || 0) * mult;
      cur.to = e.endChar;
    });
    // Zeilenende ohne Taktstrich: Takt läuft in der nächsten Zeile nicht weiter (wie loop.js)
    close();
  });
  const m = tune.getMeterFraction();
  return { header: abc.slice(0, hdr), measures, meter: m && m.den ? m.num / m.den : 1 };
}

/** Reihenfolge der Takte (Indizes) mit Wiederholungen, Klammern und Sprüngen.
 *  from/to: nur diese Takte (Stelle üben) – Sprünge mit Ziel außerhalb enden am Sprung. */
export function playOrder(measures, from = 0, to = measures.length - 1) {
  const out = [];
  // höchste Klammer je zusammenhängender Klammer-Gruppe (für „gleich die letzte Klammer“)
  const groupMax = measures.map(() => 0);
  for (let i = from; i <= to;) {
    if (!measures[i].volta) { i++; continue; }
    let j = i, max = 0;
    while (j <= to && measures[j].volta) { max = Math.max(max, ...measures[j].volta); j++; }
    for (let k = i; k < j; k++) groupMax[k] = max;
    i = j;
  }
  let i = from, section = from, pass = 1, back = false, jumped = false, repeats = true, stopAt = null;
  const segno = measures.findIndex((m, k) => k >= from && k <= to && m.segno);
  const coda = measures.findIndex((m, k) => k >= from && k <= to && m.coda);
  let guard = 0;
  while (i <= to && guard++ < 4000) {
    const m = measures[i];
    if (m.repStart && !back) { section = i; pass = 1; }
    back = false;
    if (m.volta) {
      const want = repeats ? pass : groupMax[i];
      if (!m.volta.includes(want)) { i++; continue; }
    }
    out.push(i);
    if (stopAt === 'fine' && m.fine) break;
    if (stopAt === 'coda' && m.toCoda) {
      if (coda < 0 || coda <= i) break;
      i = coda; stopAt = null; repeats = true; section = coda; pass = 1;
      continue;
    }
    if (m.repEnd && repeats) {
      const max = m.volta ? Math.max(groupMax[i], 2) : 2;
      if (pass < max) { pass++; i = section; back = true; continue; }
      pass = 1;
    }
    if (m.jump && !jumped) {
      jumped = true;
      const j = JUMPS[m.jump];
      const target = j.back === 'segno' && segno >= 0 ? segno : (j.back === 'start' || segno < 0 ? from : -1);
      // D.C. in einer Stelle, die nicht am Anfang des Stücks beginnt: Ziel liegt außerhalb → hier enden
      if (j.back === 'start' && from > 0) break;
      if (j.back === 'segno' && segno < 0) break;
      i = target; stopAt = j.end; repeats = m.withRep; section = target; pass = 1;
      continue;
    }
    i++;
  }
  return out;
}

/** Plan für ein ABC mit Sprüngen, sonst null. range = [from, to] für Stelle üben (Takt-Indizes). */
export function jumpPlan(abc, range) {
  if (!hasJump(abc)) return null;
  const r = readMeasures(abc);
  if (!r.measures.length) return null;
  const order = range ? playOrder(r.measures, range[0], range[1]) : playOrder(r.measures);
  const noteAt = new Map();
  r.measures.forEach((m, mi) => m.notes.forEach((n) => noteAt.set(n.start, { m: mi, off: n.off })));
  return { ...r, order, noteAt };
}

/** noteTimings von abcjs in die Spielreihenfolge bringen (Zeiten neu, Takt für Takt hintereinander). */
export function jumpTimings(noteTimings, plan) {
  const ev = noteTimings.filter((e) => e.type === 'event');
  if (!ev.length) return noteTimings;
  const msPerWhole = ev[0].millisecondsPerMeasure / plan.meter;
  const tmpl = plan.measures.map(() => []);
  const seen = new Set();
  ev.forEach((e) => {
    const n = plan.noteAt.get(e.startChar);
    if (!n || seen.has(e.startChar)) return;
    seen.add(e.startChar);
    tmpl[n.m].push({ e, off: n.off });
  });
  const out = [];
  let t = 0;
  plan.order.forEach((mi) => {
    tmpl[mi].forEach(({ e, off }, j) => out.push({ ...e, milliseconds: t + off * msPerWhole, measureStart: j === 0 }));
    t += plan.measures[mi].len * msPerWhole;
  });
  const end = noteTimings.find((e) => e.type === 'end');
  out.push({ ...(end || { type: 'end' }), type: 'end', milliseconds: t });
  return out;
}

/** TimingCallbacks von abcjs auf die Spielreihenfolge umstellen (vor start()). */
export function patchTimer(tc, plan) {
  if (!plan || !tc.noteTimings || !tc.noteTimings.length) return tc;
  const nt = jumpTimings(tc.noteTimings, plan);
  tc.noteTimings = nt;
  tc.lastMoment = nt[nt.length - 1].milliseconds;
  if (tc.millisecondsPerBeat) {
    tc.totalBeats = Math.round(tc.lastMoment / tc.millisecondsPerBeat);
    tc.beatStarts = [];
    for (let k = 0; k < tc.totalBeats + 1; k++) tc.beatStarts.push({ b: k / (tc.beatSubdivisions || 1), ts: Math.round(k * tc.millisecondsPerBeat) });
  }
  return tc;
}

const LOUD = /^!(?:tenuto|accent|pp|p|mp|mf|f|ff|(?:crescendo|diminuendo)[()])!$/;

/** Ausgeschriebene Fassung (Takte in Spielreihenfolge, ohne Zeichen) – nur zum Abspielen. Ohne Sprünge: unverändert. */
export function unrollAbc(abc, range) {
  const plan = jumpPlan(abc, range);
  if (!plan) return abc;
  let body = '';
  plan.order.forEach((mi, k) => {
    let txt = abc.slice(plan.measures[mi].from, plan.measures[mi].to)
      .replace(/![^!\n]*!/g, (t) => (LOUD.test(t) ? t : ''))   // Verzierungen und Sprungzeichen weg, Lautstärke bleibt (seit 0.92.0)
      .replace(/"[_^<>@][^"]*"/g, '')            // Anmerkungen (Akkorde bleiben)
      .trim();
    const next = plan.order[k + 1];
    if (next !== mi + 1) txt = txt.replace(/-\s*$/, '');   // Haltebogen nur zum geschriebenen Nachbartakt
    body += txt + (k === plan.order.length - 1 ? ' |]' : (k + 1) % 4 === 0 ? ' |\n' : ' | ');
  });
  return `${plan.header}${body}\n`;
}
