// Orchester für die Weihnachtslieder (seit 0.107.0, Nutzer-Wunsch 01.01.2027). Anders als in js/orchestra-scores.js steht hier
// keine ausgeschriebene Partitur: Die Stimmen entstehen aus dem Duett (js/duets.js) – Bass, Begleitung und Harfe aus den
// Akkorden, Gegenstimmen aus der zweiten Stimme (eine Oktave höher liegt sie über der Melodie), das Vorspiel aus der letzten
// Liedzeile, wie an der Orgel. Je Lied steht in SONGS nur, wie es klingen soll. Ändert sich ein Duett, zieht das Orchester mit.
//
// Gerechnet wird in Zweiunddreißigsteln (Viertel = 8), Tonhöhen notiert in B (MIDI), geschrieben mit ausdrücklichen Vorzeichen.

import { DUETS } from './duets.js';
import { walkNotes } from './concert.js';
import { SEATS } from './orchestra-scores.js';

/**
 * art: ruhig (liegende Töne, Harfe) | wiege (schaukelnd) | walzer | marsch | feier (gehender Bass, Choral) | hirten (Dudelsack-Bass)
 * lead: wer im Vorspiel die Melodie spielt; parts: Takte je Abschnitt; level je Abschnitt und Durchgang:
 * 1 Streicher und Harfe, 2 dazu Holz und Horn, 3 dazu Blech und Pauken, 4 alle. soft: bleibt auch am Schluss leise.
 * bells: Schlittenglocken; ring: Triangel und Glöckchen im Rhythmus der Melodie in diesen Takten (ab 1); toll: Glockenschläge
 * h: Takt → eigene Akkorde (Länge in Zweiunddreißigsteln), wo ein Durchgangston sich sonst am Akkord reibt
 */
const SONGS = {
  'zw-stille-nacht': { art: 'wiege', lead: ['Klarinette'], parts: [4, 4, 4], level: [[1, 2, 3]], soft: true },
  'zw-o-tannenbaum': { art: 'walzer', lead: ['Horn'], parts: [4, 4, 4], level: [[1, 2, 2], [3, 2, 4]] },
  'zw-alle-jahre-wieder': { art: 'feier', lead: ['Oboe'], parts: [4, 4], level: [[1, 2], [3, 4]], h: { 1: 'C:24 G7:8', 3: 'C:16 G7:8 C:8' } },
  'zw-leise-rieselt': { art: 'wiege', lead: ['Flöte'], parts: [4, 4], level: [[1, 2], [2, 3]], soft: true },
  'zw-o-du-froehliche': { art: 'feier', lead: ['Geigen', 'Oboe'], parts: [4, 4, 4, 4], level: [[2, 3, 2, 4]], h: { 9: 'G:24 C:8', 11: 'C:24 G7:8', 13: 'C:8 G:8 F:8 C:8' } },
  'zw-kling-gloeckchen': { art: 'marsch', lead: ['Flöte'], parts: [4, 4, 4, 4], level: [[2, 1, 2, 3], [3, 2, 3, 4]], bells: true, ring: [2, 14] },
  'zw-lasst-uns-froh': { art: 'marsch', lead: ['Oboe'], parts: [4, 4, 2], level: [[1, 2, 2], [3, 3, 4]], bells: true, h: { 5: 'C:8 G7:8 C:8 G7:8' } },
  'zw-ihr-kinderlein': { art: 'marsch', lead: ['Klarinette'], parts: [4, 4, 4, 4], level: [[1, 1, 2, 2], [3, 2, 3, 4]] },
  'zw-morgen-weihnachtsmann': { art: 'marsch', lead: ['Flöte', 'Klarinette'], parts: [4, 4, 4], level: [[1, 2, 4]] },
  'zw-jingle-bells': { art: 'marsch', lead: ['Geigen', 'Klarinette'], parts: [4, 4, 4, 4], level: [[2, 2, 3, 4]], bells: true, h: { 3: 'G:24 D7:8', 6: 'C:8 G:24', 11: 'G:24 D7:8', 14: 'C:8 G:24' } },
  'zw-kommet-ihr-hirten': { art: 'hirten', lead: ['Oboe'], parts: [4, 4, 4, 2], level: [[1, 2, 2, 2], [3, 3, 2, 4]] },
  'zw-suesser-die-glocken': { art: 'wiege', lead: ['Horn'], parts: [4, 4, 4, 4], level: [[1, 2, 3, 4]], toll: true },
  'zw-es-ist-ein-ros': { art: 'feier', lead: ['Oboe', 'Geigen'], intro: 5, parts: [5, 5, 2, 5], level: [[1, 2, 1, 3]], soft: true, h: { 16: 'Dm:8 F:16 C:8' } },
  'zw-morgen-kinder': { art: 'marsch', lead: ['Klarinette'], parts: [4, 4, 4], level: [[1, 2, 2], [3, 2, 4]], bells: true },
};

// ---------- Duett lesen ----------
const WHOLE = 32, PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Stimme A oder B → Takte [{ len, notes: [{ at, len, p (null = Pause) }], chords: [{ at, name }] }] */
function readVoice(duet, v) {
  const lines = duet.abc.split('\n'), k = lines.findIndex((l) => /^K:/.test(l)), unit = WHOLE / Number(/^L:1\/(\d+)/m.exec(duet.abc)[1]);
  let on = '';
  const music = lines.slice(k + 1).filter((l) => { if (/^V:/.test(l)) { on = l[2]; return false; } return on === v; }).join(' ');
  const pitch = [], head = `${lines[k]}\n`;
  walkNotes(head + music, (n) => { pitch.push(n.base + n.acc); });
  const bars = [];
  let bar = { len: 0, notes: [], chords: [] }, tie = false, broken = 0, i = 0, m;
  const re = /"([^"]*)"|![^!]*!|(\|\]?)|([_^=]*[A-Ga-g][,']*|z)(\d*)(\/?)(\d*)(-?)(>?)/g;
  while ((m = re.exec(music))) {
    if (m[1] != null) bar.chords.push({ at: bar.len, name: m[1] });
    else if (m[2]) { if (bar.len) bars.push(bar); bar = { len: 0, notes: [], chords: [] }; } else if (m[3]) {
      let len = (unit * Number(m[4] || 1)) / (m[5] ? Number(m[6] || 2) : 1);
      if (broken) { len /= 2; broken = 0; } else if (m[8]) { len *= 1.5; broken = 1; }
      const p = m[3] === 'z' ? null : pitch[i++], last = bar.notes[bar.notes.length - 1];
      if (tie && last && last.p === p) last.len += len; else bar.notes.push({ at: bar.len, len, p, ...(tie ? { tied: true } : {}) });
      tie = !!m[7];
      bar.len += len;
    }
  }
  return bars;
}

// ---------- Akkorde ----------
const chordOf = (name) => {
  const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(name), r = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? 11 : 0)) % 12;
  return { r, third: (r + (m[3] ? 3 : 4)) % 12, fifth: (r + 7) % 12, seventh: m[4] ? (r + 10) % 12 : null };
};
const near = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);                       // tiefster Ton mit diesem Namen ab lo
const stack = (pcs, lo) => pcs.map((x) => near(x, lo)).sort((a, b) => a - b);
const upper = (c) => (c.seventh == null ? c.fifth : c.seventh);
const pad = (c) => stack([c.r, c.third, upper(c)], 55);          // Bratschen, drei Töne ab g
const horn = (c) => stack([c.third, c.seventh == null ? c.r : c.seventh], 59);
const low = (c) => stack([c.r, upper(c)], 52);                    // Posaunen
const two = (c) => stack([c.third, upper(c)], 66);                // Trompeten
const bassOf = (c) => near(c.r, 43);
const fifthOf = (c) => (bassOf(c) + 7 <= 56 ? bassOf(c) + 7 : bassOf(c) - 5);

// ---------- Schreiben ----------
const SHARP = ['=C', '^C', '=D', '^D', '=E', '=F', '^F', '=G', '^G', '=A', '^A', '=B'], FLAT = ['=C', '_D', '=D', '_E', '=E', '=F', '_G', '=G', '_A', '=A', '_B', '=B'];
function noteText(p, flat) {
  const [acc, L] = (flat ? FLAT : SHARP)[p % 12], oct = Math.floor(p / 12) - 5;
  return acc + (oct > 0 ? L.toLowerCase() + "'".repeat(oct - 1) : L + ','.repeat(-oct));
}
const LENS = [32, 24, 16, 12, 8, 6, 4, 3, 2, 1];
const split = (n) => { const out = []; while (n > 0) { const x = LENS.find((l) => l <= n); out.push(x); n -= x; } return out; };
/** Ereignisse eines Takts [{ at, len, p: [Töne] }] → ABC, Lücken werden Pausen */
function barText(events, len, unit, flat) {
  const num = (n) => { let a = n, b = unit; while (a % 2 === 0 && b % 2 === 0) { a /= 2; b /= 2; } return (a === 1 ? '' : a) + (b === 1 ? '' : `/${b}`); };
  const out = [];
  const put = (t, n, tie) => split(n).forEach((x, i, l) => out.push(`${t}${num(x)}${tie && i < l.length - 1 ? '-' : ''}`));
  let at = 0;
  events.filter((e) => e.at < len).sort((a, b) => a.at - b.at).forEach((e) => {
    if (e.at < at) return;
    if (e.at > at) put('z', e.at - at);
    const t = e.p.map((x) => noteText(x, flat));
    const n = Math.min(e.len, len - e.at);
    put(t.length > 1 ? `[${t.join('')}]` : t[0], n, true);
    at = e.at + n;
  });
  if (at < len) put('z', len - at);
  return `${out.join(' ')} |`;
}

// ---------- Partitur bauen ----------
function arrange(duet, o) {
  const A = readVoice(duet, 'A'), B = readVoice(duet, 'B');
  const [, n, d] = /^M:(?:(\d+)\/(\d+)|C\|)/m.exec(duet.abc), six = d === '8';
  const full = n ? (Number(n) * WHOLE) / Number(d) : WHOLE, beat = six ? 12 : 8;
  const unit = WHOLE / Number(/^L:1\/(\d+)/m.exec(duet.abc)[1]), flat = /^K:(F|Bb|Eb)/m.test(duet.abc);
  const pickup = A[0].len < full ? A[0].len : 0;
  // Akkorde je Takt, der letzte klingt weiter; der Schlusstakt wird auf volle Länge gebracht (Auftakt der Wiederholung)
  const main = (pickup ? A.slice(1) : A).map((a, i) => ({ a, b: (pickup ? B.slice(1) : B)[i] }));
  let cur = (A[pickup ? 1 : 0].chords[0] || {}).name;
  const first = cur;
  main.forEach((x, i) => {
    const own = o.h && o.h[i + 1], after = x.a.chords.length ? x.a.chords[x.a.chords.length - 1].name : cur;   // im nächsten Takt gilt wieder der Akkord des Lieds
    if (own) { let at = 0; x.a.chords = own.split(' ').map((t) => { const [name, n2] = t.split(':'), y = { at, name }; at += Number(n2); return y; }); }
    const c = x.a.chords.filter((y) => y.at || ((cur = y.name), false));
    const list = [{ at: 0, name: cur }, ...c];
    cur = own ? after : list[list.length - 1].name;
    x.chords = list.map((y, i) => ({ at: y.at, len: (i + 1 < list.length ? list[i + 1].at : full) - y.at, c: chordOf(y.name) }));
  });
  const key = chordOf(first), tonic = key.r, home = [tonic, (tonic + 7) % 12];

  // Ablauf: Vorspiel (die letzten Takte des Lieds), dann je Durchgang die Abschnitte
  const intro = o.intro || 4, run = [{ bars: main.slice(-intro), level: 1, intro: true }];
  o.level.forEach((levels, pass) => {
    let at = 0;
    o.parts.forEach((count, i) => { run.push({ bars: main.slice(at, at + count), at, level: levels[i], pass }); at += count; });
    if (at !== main.length) throw new Error(`${duet.id}: ${at} statt ${main.length} Takte`);
  });
  const DYN = o.soft ? ['', 'p', 'p', 'mp', 'mf'] : ['', o.art === 'marsch' ? 'mp' : 'p', 'mp', 'mf', 'f'];
  const music = {};
  const march = o.art === 'marsch', flow = o.art === 'wiege' || o.art === 'ruhig', walk = o.art === 'feier';

  run.forEach((ph, k) => {
    const L = ph.level, final = k === run.length - 1, next = run[k + 1], rows = {};
    const minor = ph.bars.some((x) => x.chords.some((y) => y.c.third === (y.c.r + 3) % 12)), drone = o.art === 'hirten' && !minor && L < 4;
    ph.bars.forEach((x, bi) => {
      const lastBar = bi === ph.bars.length - 1, end = final && lastBar;
      const len = end ? full - pickup : full, out = (name, events) => { (rows[name] = rows[name] || [])[bi] = events; };
      const each = (fn) => x.chords.flatMap((s) => fn(s.c, s.at, s.len));
      const held = (voicing) => each((c, at, n2) => [{ at, len: n2, p: voicing(c) }]);
      // Akkord-Takt in Schlägen: fn(Akkord, Schlag im Takt, Beginn des Schlags)
      const beats = (size, fn) => Array.from({ length: Math.ceil(len / size) }, (_, i) => i * size).flatMap((t) => fn(x.chords.filter((s) => s.at <= t).pop().c, t / size, t));
      const arp = (t, c, lo, count, size) => {
        const tones = [c.r, c.third, upper(c)], p = [];
        for (let y = lo; p.length < count; y++) if (tones.includes(y % 12)) p.push(y);
        return p.map((y, i) => ({ at: t + i * size, len: size, p: [y] }));
      };
      if (end) {   // Schluss: alle gemeinsam auf dem Grundton-Akkord
        const last = x.chords.filter((s) => s.at < len).pop(), c = last.c, t0 = last.at, n0 = len - t0;
        const all = (p) => [{ at: t0, len: n0, p }];
        const before = (voicing) => x.chords.filter((s) => s.at < t0).map((s) => ({ at: s.at, len: s.len, p: voicing(s.c) }));   // „G7“ vor dem Schluss-Akkord
        const withAll = (voicing) => [...before(voicing), ...all(voicing(c))], root = (y) => [bassOf(y)];
        ['Celli', 'Kontrabass'].forEach((v) => out(v, withAll(root)));
        out('Bratschen', withAll(pad));
        out('Geigen', all([near(c.third, 74), near(c.r, 79)]));
        out('Harfe', [...arp(t0, c, bassOf(c), 4, 2), { at: t0 + 8, len: n0 - 8, p: [near(c.r, 79)] }].filter((e) => e.len > 0));
        out('Klarinette', withAll((y) => [near(y.third, 62)]));
        out('Oboe', all([near(c.fifth, 67)]));
        out('Flöte', all([near(c.r, 79)]));
        out('Fagott', withAll(root));
        out('Horn', withAll(horn));
        out('Triangel', [{ at: t0, len: 8, p: [81] }]);
        if (L >= 3) {
          out('Posaunen', withAll(low));
          out('Pauken', o.soft ? [{ at: t0, len: 8, p: [bassOf(c)] }] : [...Array.from({ length: 4 }, (_, i) => ({ at: t0 + i * 2, len: 2, p: [bassOf(c)] })), { at: t0 + 8, len: 4, p: [bassOf(c)] }].filter((e) => e.at < len));
        }
        if (L >= 4) {
          out('Tuba', withAll(root));
          out('Trompeten', withAll(two));
          out('Große Trommel', [{ at: t0, len: 8, p: [36] }]);
          out('Becken', [{ at: t0, len: 8, p: [49, 57] }]);
          if (o.bells) out('Schlittenglocken', Array.from({ length: Math.floor(len / 4) }, (_, i) => ({ at: i * 4, len: 4, p: [83] })));
        }
        return;
      }
      // Hält die Melodie am Ende des Takts aus (oder macht sie Pause), antwortet jemand
      const sung = x.a.notes, lastTone = sung.filter((y) => y.p != null).pop(), free = lastTone ? lastTone.at + beat : 0;
      const gap = !ph.intro && (full - (pickup && x.a.len < full ? pickup : 0)) - free >= 8 ? free : -1;
      const gapEnd = pickup && x.a.len < full ? full - pickup : full;
      const second = x.b.notes.filter((y) => y.p != null).map((y) => ({ at: y.at, len: y.len, p: y.p }));
      const line = (oct) => second.map((y) => ({ at: y.at, len: y.len, p: [y.p + oct] }));
      const answer = (lo) => { const c = x.chords.filter((s) => s.at <= gap).pop().c; const size = (gapEnd - gap) >= 16 || six ? 4 : 2; return arp(gap, c, lo, Math.min(4, Math.floor((gapEnd - gap) / size)), size); };
      const withAnswer = (events, lo) => (gap < 0 ? events : [...events.filter((e) => e.at < gap).map((e) => ({ ...e, len: Math.min(e.len, gap - e.at) })), ...answer(lo)]);

      // Bass
      const bass = drone ? [{ at: 0, len: full, p: [near(tonic, 43)] }]
        : walk ? each((c, at, n2) => { const s = L >= 3 ? 8 : 16, r = bassOf(c), t = [r, r + 7 <= 56 ? near(c.third, r) : fifthOf(c), fifthOf(c), near(c.third, 43)]; return Array.from({ length: Math.max(1, Math.floor(n2 / s)) }, (_, i) => ({ at: at + i * s, len: Math.min(s, n2), p: [t[(n2 / s === 2 && i ? 2 : i) % 4]] })); })
          : o.art === 'walzer' ? each((c, at, n2) => [{ at, len: L >= 3 ? n2 : 8, p: [bassOf(c)] }])
            : march ? beats(8, (c, i, t) => (L === 1 && i % 2 ? [] : [{ at: t, len: L >= 3 ? 8 : 4, p: [(i % 2 && !x.chords.some((s) => s.at === t)) ? fifthOf(c) : bassOf(c)] }]))
              : flow ? beats(beat, (c, i, t) => [{ at: t, len: beat, p: [(i % 2 && !x.chords.some((s) => s.at === t)) ? fifthOf(c) : bassOf(c)] }])
                : each((c, at, n2) => [{ at, len: n2, p: [bassOf(c)] }]);
      out('Celli', drone ? [{ at: 0, len: full, p: [near(tonic, 43), near(tonic, 43) + 7] }] : bass);
      if (!(L === 1 && flow)) out('Kontrabass', bass);
      if (L >= 2) out('Fagott', drone ? [{ at: 0, len: full, p: [near(tonic, 43) + 7] }] : bass);
      if (L >= 4) out('Tuba', bass);

      // Begleitung
      const offs = (voicing) => (o.art === 'walzer' ? beats(8, (c, i, t) => (i ? [{ at: t, len: 8, p: voicing(c) }] : [])) : beats(8, (c, i, t) => [{ at: t + 4, len: 4, p: voicing(c) }]));
      const pulse = march || (o.art === 'walzer' && L < 4);
      out('Bratschen', pulse ? offs(pad) : held(pad));
      const harpArp = beats(beat, (c, i, t) => {
        const a = bassOf(c), tones = [a, near(c.fifth, a), near(c.r, a + 1), near(c.third, a + 12), near(upper(c), a + 12), near(c.third, a + 12)];
        const up = six ? (i % 2 ? [tones[3], tones[4], tones[3]] : [tones[0], tones[2], tones[3]]) : (i % 2 ? [tones[3], tones[4]] : [tones[0], tones[2]]);
        return up.map((p, j) => ({ at: t + j * 4, len: 4, p: [p] }));
      });
      if (!(ph.intro && o.lead[0] === 'Harfe')) {
        out('Harfe', o.toll ? beats(beat, (c, i, t) => [{ at: t, len: 4, p: [near(c.r, i % 2 ? 67 : 79)] }, { at: t + 4, len: beat - 4, p: [near(c.fifth, i % 2 ? 60 : 72)] }])
          : pulse ? (L === 1 ? offs(pad) : offs((c) => pad(c).map((p) => p + 12))) : harpArp);
      }
      if (L >= 2) out('Horn', held(horn));
      if (L >= 3) out('Posaunen', held(low));
      if (L >= 4) out('Trompeten', o.soft || !march ? held(two) : beats(16, (c, i, t) => [{ at: t, len: 8, p: two(c) }, { at: t + 8, len: 4, p: two(c) }, { at: t + 12, len: 4, p: two(c) }]));

      // Gegenstimmen: erst Klarinette (zweite Stimme), dann Geigen darüber, zuletzt auch die Flöte
      if (!ph.intro) {
        if (L === 1 && gap >= 0) out(k % 2 ? 'Oboe' : 'Flöte', answer(k % 2 ? 67 : 74));
        if (L === 2) { out('Klarinette', line(0)); if (gap >= 0) out('Flöte', answer(74)); }
        if (L >= 3) {
          out('Geigen', line(12));
          out('Oboe', withAnswer(L === 4 ? line(12) : [], 67));
          out('Klarinette', flow || walk ? line(0) : beats(8, (c, i, t) => [near(c.third, 62), near(c.fifth, 62)].map((p, j) => ({ at: t + j * 4, len: 4, p: [p] }))));
          out('Flöte', withAnswer(L === 4 ? line(o.soft ? 12 : 24) : [], 76));
        }
      } else {
        o.lead.forEach((name) => {
          const tune = sung.filter((y) => y.p != null), lift = name === 'Flöte' ? 12 : 0;
          out(name, tune.map((y) => ({ at: y.at, len: y.at + y.len >= x.a.len && lastBar ? full - pickup - y.at : y.len, p: [y.p + lift] })));
        });
      }

      // Glöckchen: Antworten und hohe zweite Stimme, bei toll schlagen sie die Stunde
      const ring = o.ring && o.ring.includes(ph.at + bi + 1) && !ph.intro;
      if (ring) out('Glöckchen', line(24));
      else if (o.toll) out('Glöckchen', beats(beat, (c, i, t) => [{ at: t, len: beat, p: [near(i % 2 ? c.fifth : c.r, 79)] }]));
      else if (!ph.intro && (o.bells || o.soft)) out('Glöckchen', L >= 3 ? line(24) : gap >= 0 ? answer(81) : []);

      // Schlagwerk
      const drum = (p, list) => list.map(([at, n2]) => ({ at, len: n2, p: [p] })), onBeats = Array.from({ length: full / beat }, (_, i) => i * beat);
      const lead = lastBar && next && next.level >= 3 && next.level > L;   // Wirbel in den stärkeren Abschnitt
      const roll = (p) => drum(p, Array.from({ length: 4 }, (_, i) => [full - 8 + i * 2, 2]));
      const root = x.chords[0].c.r, tail = x.chords[x.chords.length - 1].c.r;
      if (L >= 3) {
        const hits = home.includes(root) ? drum(bassOf(x.chords[0].c), L >= 4 && !o.soft && beat === 8 && x.chords[0].len >= 16 ? [[0, 8], [8, 4], [12, 4]] : [[0, 8]]) : [];
        out('Pauken', [...hits, ...(lead && home.includes(tail) ? roll(bassOf(x.chords[x.chords.length - 1].c)) : [])]);
      } else if (lead && !o.soft && home.includes(tail)) out('Pauken', roll(bassOf(x.chords[x.chords.length - 1].c)));
      out('Triangel', ring ? drum(81, sung.filter((y) => y.p != null).map((y) => [y.at, y.len]))
        : march ? (L >= 2 ? drum(81, onBeats.filter((_, i) => i % 2).map((t) => [t, 8])) : [])
          : bi % 2 === 0 && (L >= 2 || ph.intro) ? drum(81, [[0, 8]]) : []);
      if (o.bells && (L >= 2 || ph.intro)) out('Schlittenglocken', drum(83, onBeats.flatMap((t) => (L >= 3 ? [[t, 4], [t + 4, 4]] : [[t, 8]]))));
      if (march && L >= 3) out('Kleine Trommel', lastBar ? [...drum(38, [[0, 8]]), ...roll(38)] : drum(38, onBeats.flatMap((t, i) => (i % 2 ? [[t, 4], [t + 4, 4]] : [[t, 8]]))));
      if (L >= 4 || (L === 3 && march)) out('Große Trommel', drum(36, march ? onBeats.filter((_, i) => i % 2 === 0).map((t) => [t, 8]) : [[0, 8]]));
      if (L >= 4 && !o.soft && bi === 0) out('Becken', drum(49, [[0, 8]]));
    });
    Object.keys(SEATS).forEach((name) => {
      if (!rows[name]) return;
      const text = ph.bars.map((x, bi) => barText((rows[name][bi] || []), final && bi === ph.bars.length - 1 ? full - pickup : full, unit, flat)).join(' ');
      if (!/[A-Ga-g]/.test(text)) return;
      const mark = name === 'Glöckchen' ? DYN[Math.max(1, L - 1)] : name === 'Schlittenglocken' || name === 'Triangel' ? DYN[Math.min(L, 3)] : ph.intro && o.lead.includes(name) ? 'mf' : DYN[L];
      (music[name] = music[name] || [])[k] = text.replace(/\[|[_^=][A-Ga-g]/, (y) => `!${mark}!${y}`);
    });
  });

  const z = (n2) => barText([], n2, unit, flat).replace(/ \|$/, '');
  const silent = (ph, k) => ph.bars.map((x, bi) => `${z(k === run.length - 1 && bi === ph.bars.length - 1 ? full - pickup : full)} |`).join(' ');
  const count = (n2) => Array.from({ length: Math.round(n2 / beat) }, () => z(beat)).join(' ');
  // Das Kind zählt jeden Schlag mit; ein Auftakt, der kein ganzer Schlag ist, bekommt den Rest als kurze Pause
  const lastRest = full - pickup, whole = Math.floor(lastRest / beat) * beat;
  const introText = `${`${count(full)} | `.repeat(intro - 1)}${count(whole)}${lastRest > whole ? ` ${z(lastRest - whole)}` : ''}${pickup ? '' : ' |'}`;
  return {
    intro: introText, bars: intro, twice: o.level.length > 1, joinBar: !pickup, rest: '',
    voices: Object.keys(SEATS).filter((name) => music[name]).map((name) => ({ name, ...SEATS[name], music: run.map((ph, k) => music[name][k] || silent(ph, k)) })),
  };
}

const done = new Map();
/** Orchester zu einem Weihnachts-Duett oder null (wird beim ersten Mal gerechnet) */
export function xmasOrchestra(id) {
  if (!Object.prototype.hasOwnProperty.call(SONGS, id)) return null;
  if (!done.has(id)) { const duet = DUETS.find((x) => x.id === id); done.set(id, duet ? arrange(duet, SONGS[id]) : null); }
  return done.get(id);
}
export const XMAS_IDS = Object.keys(SONGS);
