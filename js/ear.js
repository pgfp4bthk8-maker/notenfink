// Gehör-Übungen mit dem Fink (seit 0.13.0, am 03.12.2026 mit dem Nutzer festgelegt).
//
// - Drei Arten, jede mit eigenen Stufen, die mit dem Erfolg wachsen (Freischalten + das Kind wählt, wie im Lernpfad):
//   Nachspielen (der Fink pfeift 2–6 Töne, das Kind spielt sie auf der Trompete nach),
//   Hör-Quiz (höher/tiefer/gleich, Dur oder Moll, Intervalle – Antwort mit Knöpfen, ohne Trompete),
//   Rhythmus-Echo (der Fink pfeift einen Takt Rhythmus, das Kind spielt ihn im nächsten Takt zurück).
// - Der Fink PFEIFT (Wahl des Nutzers: Vogelpfiff statt Trompetenklang), eine Oktave über dem Ton, den die
//   Trompete spielen soll. Der Pfiff wird mit Web Audio erzeugt – keine Klangdatei, läuft offline.
// - Still während des Spielens (CLAUDE.md, Regel 2): Der Fink pfeift nur VOR dem Spielen, erst danach hört die
//   App zu. Beim Rhythmus-Echo zählt dazwischen der Ball einen stillen Takt.
// - Beim Nachspielen zählt der richtige Ton in jeder Oktave (mit Hinweis) – der Pfiff liegt ja höher als die Trompete.
// - Töne kommen nur aus dem Tonumfang und den Tonarten, die das Kind im Lernpfad schon kann.
//
// Alles hier ist reine Rechnung (Aufgaben, Tonfolge erkennen, bewerten) und ohne Bildschirm testbar – bis auf
// createWhistle(). Die Ansicht steht in js/ear-view.js.

import { stageConfig, midiOf, abcName, abcMidi, gripOf, withClef, rngFrom, pick, pickWeighted } from './exercises.js';
import { inst } from './settings.js';
import { showAbc, clefAbc } from './concert.js';
import { hzFromMidi } from './pitch.js';
import { findOnsets } from './judge.js';
import { INTERVALS, spellInterval, isWhite } from './intervals.js';

export const EAR_TYPES = [
  { id: 'nach', title: 'Nachspielen', icon: '🐦', text: 'Der Fink pfeift vor – du spielst nach.', round: 5, mic: true,
    tip: 'Der Fink pfeift höher als die Trompete – spiel die Töne in deiner Lage. Der erste Ton steht in den Noten. Tipp: Erst leise mitsingen, dann spielen.' },
  { id: 'quiz', title: 'Hör-Quiz', icon: '👂', text: 'Höher oder tiefer? Dur oder Moll?', round: 8, mic: false,
    tip: 'Ohne Trompete – einfach gut zuhören und tippen. „Nochmal anhören“ geht, so oft du willst.' },
  { id: 'rhythmus', title: 'Rhythmus-Echo', icon: '🥁', text: 'Hör den Rhythmus – und spiel ihn zurück.', round: 5, mic: true,
    tip: 'Der Ball zählt ein, dann pfeift der Fink einen Rhythmus. Der Ball zählt noch einmal – und du spielst ihn nach, auf einem Ton deiner Wahl.' },
];
export const earType = (id) => EAR_TYPES.find((t) => t.id === id) || null;
export const EAR_SHARE = 0.8;   // so viel richtig in einer Runde → nächste Stufe frei

// ---------- Stufen ----------
// Nachspielen: n Töne, step = größter Abstand in Tonleiter-Stufen (1 = Nachbarton, 2 = Terz, 4 = Quinte, 7 = Oktave)
const NACH = [
  { n: 2, step: 1, ms: 750, text: 'Zwei Töne, Nachbartöne' },
  { n: 3, step: 1, ms: 700, text: 'Drei Töne, nur Schritte' },
  { n: 3, step: 2, ms: 700, text: 'Drei Töne, auch kleine Sprünge (Terz)' },
  { n: 4, step: 2, ms: 650, text: 'Vier Töne, Schritte und Terzen' },
  { n: 4, step: 4, ms: 650, text: 'Vier Töne, Sprünge bis zur Quinte', keys: true },
  { n: 5, step: 4, ms: 600, text: 'Fünf Töne, Sprünge bis zur Quinte', keys: true },
  { n: 5, step: 7, ms: 600, text: 'Fünf Töne, große Sprünge bis zur Oktave', keys: true },
  { n: 6, step: 7, ms: 550, text: 'Sechs Töne – für Profis', keys: true },
];
// Hör-Quiz
const QUIZ = [
  { kind: 'dir', opts: ['hoeher', 'tiefer'], semis: [5, 9], text: 'Höher oder tiefer? Große Unterschiede',
    ask: 'Der Fink pfeift zwei Töne. Ist der zweite höher oder tiefer?' },
  { kind: 'dir', opts: ['hoeher', 'tiefer', 'gleich'], semis: [3, 7], text: 'Höher, tiefer oder gleich?',
    ask: 'Ist der zweite Ton höher, tiefer oder gleich?' },
  { kind: 'dir', opts: ['hoeher', 'tiefer', 'gleich'], semis: [1, 2], text: 'Höher, tiefer oder gleich – ganz nah beieinander',
    ask: 'Ganz genau hinhören: höher, tiefer oder gleich?' },
  { kind: 'dur', opts: ['dur', 'moll'], text: 'Dur oder Moll?',
    ask: 'Der Fink pfeift einen Dreiklang – erst nacheinander, dann zusammen. Klingt er fröhlich (Dur) oder traurig (Moll)?' },
  // Intervalle: vor dem Start erklärt die Ansicht sie mit einer Klaviatur (explain), nach jeder Antwort wird gezählt
  { kind: 'int', opts: ['terz', 'quinte', 'oktave'], text: 'Intervalle: Terz, Quinte, Oktave', explain: true,
    ask: 'Wie weit liegen die zwei Töne auseinander?' },
  { kind: 'int', opts: ['sekunde', 'terz', 'quarte', 'quinte', 'oktave'], text: 'Alle Intervalle bis zur Oktave', explain: true,
    ask: 'Welches Intervall ist das?' },
];
export const ANSWERS = {
  hoeher: { label: '⬆ höher', say: 'Der zweite Ton war höher.' },
  tiefer: { label: '⬇ tiefer', say: 'Der zweite Ton war tiefer.' },
  gleich: { label: '＝ gleich', say: 'Beide Töne waren gleich.' },
  dur: { label: 'Dur 😊', say: 'Das war Dur – fröhlich.' },
  moll: { label: 'Moll 😢', say: 'Das war Moll – traurig.' },
  sekunde: { label: 'Sekunde', say: 'Das war eine Sekunde – der Nachbarton.', semis: [2] },
  terz: { label: 'Terz', say: 'Das war eine Terz – ein Ton übersprungen, wie im Dreiklang.', semis: [3, 4] },
  quarte: { label: 'Quarte', say: 'Das war eine Quarte – wie „O Tan-nen-baum“.', semis: [5] },
  quinte: { label: 'Quinte', say: 'Das war eine Quinte – wie „Mor-gen kommt der Weih-nachts-mann“.', semis: [7] },
  oktave: { label: 'Oktave', say: 'Das war eine Oktave – derselbe Ton, einmal tief und einmal hoch.', semis: [12] },
};
// Rhythmus-Bausteine: d = Längen in Sechzehnteln (negativ = Pause), b = Schläge, lv = ab Stufe
const R_CELLS = [
  { d: [4], b: 1, lv: 1, w: 3 }, { d: [8], b: 2, lv: 1, w: 1.5 },
  { d: [-4], b: 1, lv: 2, w: 0.8 },
  { d: [2, 2], b: 1, lv: 3, w: 2.5 },
  { d: [6, 2], b: 2, lv: 4, w: 1.5 },
  { d: [1, 1, 1, 1], b: 1, lv: 6, w: 1 }, { d: [2, 1, 1], b: 1, lv: 6, w: 1 }, { d: [1, 1, 2], b: 1, lv: 6, w: 1 },
];
const RHY = [
  { bars: 1, lv: 1, qpm: 80, text: 'Viertel und Halbe' },
  { bars: 1, lv: 2, qpm: 80, text: 'Mit Pausen' },
  { bars: 1, lv: 3, qpm: 80, text: 'Mit Achteln' },
  { bars: 1, lv: 4, qpm: 76, text: 'Mit punktierten Vierteln' },
  { bars: 2, lv: 4, qpm: 76, text: 'Zwei Takte' },
  { bars: 2, lv: 6, qpm: 72, text: 'Mit Sechzehnteln' },
];
const LEVELS_OF = { nach: NACH, quiz: QUIZ, rhythmus: RHY };
export const earLevels = (type) => LEVELS_OF[type] || [];
export const earMax = (type) => earLevels(type).length;
export const earLevel = (type, n) => earLevels(type)[n - 1] || null;
export const earLevelText = (type, n) => (earLevels(type)[n - 1] || {}).text || '';
export const earSongId = (type, n) => `ohr-${type}-${n}`;
export function earTitle(id) {
  const m = /^ohr-(\w+)-(\d+)$/.exec(id || '');
  const t = m && earType(m[1]);
  return t ? `${t.title} (Gehör, Stufe ${m[2]})` : '';
}

// ---------- Aufgaben ----------
// Aufgabe je Art (gleicher Startwert = gleiche Aufgabe):
//  nach:     { notes: [{ m, at, dur }] (Pfiff), want: [MIDI notiert], key, abc (alle Töne), first: { m, griff } }
//  quiz:     { notes, answer, opts, ask, abc }
//  rhythmus: { events: [{ d, rest }], bars, qpm, beatMs, abc }
export function makeEarTask(type, level, stage, seed) {
  const rng = rngFrom(seed);
  if (type === 'nach') return nachTask(rng, NACH[level - 1], stage);
  if (type === 'quiz') return quizTask(rng, QUIZ[level - 1]);
  return rhythmTask(rng, RHY[level - 1], level);
}

function nachTask(rng, lv, stage) {
  const cfg = stageConfig(stage);
  const key = lv.keys ? pick(rng, cfg.keys) : 'C';
  const [lo, hi] = cfg.range;
  // Jagdhorn (seit 0.43.0): nur Naturtöne – Schritte zählen dann von Naturton zu Naturton
  const A = cfg.allowed || [];
  for (let i = lo; !cfg.allowed && i <= hi; i++) if (!cfg.okMidi || cfg.okMidi(midiOf(i, key))) A.push(i);   // Cello: nur bekannte Griffe
  const step = Math.min(lv.step, cfg.allowed ? Math.max(1, Math.ceil(lv.step / 2)) : hi - lo, A.length - 1);
  const idx = [pick(rng, A)];
  while (idx.length < lv.n) {
    const prev = idx[idx.length - 1], pp = A.indexOf(prev);
    const next = A.filter((i, q) => i !== prev && Math.abs(q - pp) <= step);
    // kleine Abstände etwas häufiger, damit es singbar bleibt
    idx.push(pickWeighted(rng, next, (i) => 1 / Math.abs(i - prev) + 0.3));
  }
  const want = idx.map((i) => midiOf(i, key));
  const gap = 140;
  const notes = want.map((m, k) => ({ m, at: k * (lv.ms + gap), dur: lv.ms }));
  const abcOf = (list) => showAbc(withClef(`X:1\nM:none\nL:1/4\nK:${key}\n${list.map(abcName).join(' ')} |]`));
  return { notes, want, key, abc: abcOf(idx), firstAbc: abcOf(idx.slice(0, 1)), first: { m: want[0], griff: gripOf(want[0]) } };
}

// Bassschlüssel (Cello seit 0.45.0, Euphonium/Posaune seit 0.46.0): Quiz zwei Oktaven tiefer notiert – der Pfiff
// klingt gleich hoch wie sonst. Die Buchstaben bleiben dabei gleich (passt zur Klaviatur der Intervalle).
function quizTask(rng, lv) {
  const t = quizTaskTreble(rng, lv);
  if (inst().clef !== 'bass') return t;
  // Cello: Töne wirklich zwei Oktaven tiefer (klingt wie notiert). Euphonium/Posaune rechnen intern in B-Notation
  // (transpose -14) – dort bleiben die Töne, sonst pfiffe der Fink zwei Oktaven zu tief.
  if (!inst().shift) t.notes = t.notes.map((n) => Object.assign({}, n, { m: n.m - 24 }));
  // nur die Notenzeile (nach K:) umschreiben: jede Note zwei Oktaven tiefer
  const k = t.abc.indexOf('\n', t.abc.indexOf('\nK:') + 1);
  const body = t.abc.slice(k + 1).replace(/([_^=]*)([A-Ga-g])([,']*)/g, (all, acc, L, marks) => {
    const lvl = (L === L.toLowerCase() ? 1 : 0) + (marks.match(/'/g) || []).length - (marks.match(/,/g) || []).length - 2;
    return acc + (lvl >= 1 ? L.toLowerCase() + "'".repeat(lvl - 1) : L.toUpperCase() + ','.repeat(-lvl));
  });
  t.abc = clefAbc(t.abc.slice(0, k + 1) + body);
  return t;
}

// Töne in K:C mit eigenen Vorzeichen. Ein Vorzeichen gilt bis zum Taktende: kommt derselbe Stammton danach ohne
// Vorzeichen, braucht er ein ♮ (=) – sonst zeigte das Quiz z. B. „as – as“ statt „as – a“ (Fehler bis 0.44.0).
function spellRun(ms) {
  const cur = {};
  return ms.map((m) => {
    const a = abcMidi(m);
    const acc = /^[\^_]/.test(a) ? a[0] : '';
    const note = acc ? a.slice(1) : a;
    const was = cur[note] || '';
    cur[note] = acc;
    return (acc !== was ? (acc || '=') : '') + note;
  });
}

function quizTaskTreble(rng, lv) {
  const abcOf = (ms, chord) => {
    const run = spellRun(chord ? ms.concat(ms) : ms);
    return `X:1\nM:none\nL:1/4\nK:C\n${run.slice(0, ms.length).join(' ')}${chord ? ` [${run.slice(ms.length).join('')}]2` : ''} |]`;
  };
  if (lv.kind === 'dir') {
    const a = 62 + Math.floor(rng() * 11);   // d' … c'' (notiert)
    let answer = pick(rng, lv.opts.includes('gleich') && rng() < 0.3 ? ['gleich'] : ['hoeher', 'tiefer']);
    const s = lv.semis[0] + Math.floor(rng() * (lv.semis[1] - lv.semis[0] + 1));
    const b = answer === 'gleich' ? a : answer === 'hoeher' ? a + s : a - s;
    return { notes: [{ m: a, at: 0, dur: 750 }, { m: b, at: 1000, dur: 750 }], answer, opts: lv.opts, ask: lv.ask, abc: abcOf([a, b]) };
  }
  if (lv.kind === 'dur') {
    const r = 60 + Math.floor(rng() * 8);
    const answer = rng() < 0.5 ? 'dur' : 'moll';
    const ms = [r, r + (answer === 'dur' ? 4 : 3), r + 7];
    const notes = ms.map((m, k) => ({ m, at: k * 480, dur: 420 }))
      .concat(ms.map((m) => ({ m, at: 1600, dur: 1200, vol: 0.45 })));
    return { notes, answer, opts: lv.opts, ask: lv.ask, abc: abcOf(ms, true) };
  }
  // Intervalle: unterer Ton immer eine weiße Taste (c' … a', Oktave bis f'), der obere passend geschrieben (c – es,
  // nicht c – dis) – so geht das Zählen der Notennamen immer auf (js/intervals.js, seit 0.18.0)
  const answer = pick(rng, lv.opts);
  const s = pick(rng, ANSWERS[answer].semis);
  const roots = [];
  for (let m = 60; m <= (answer === 'oktave' ? 65 : 69); m++) if (isWhite(m)) roots.push(m);
  const iv = spellInterval(pick(rng, roots), INTERVALS[answer].num, s);
  const ms = [iv.low.midi, iv.high.midi];
  const notes = [{ m: ms[0], at: 0, dur: 700 }, { m: ms[1], at: 900, dur: 700 }]
    .concat(ms.map((m) => ({ m, at: 1900, dur: 1000, vol: 0.55 })));
  const abc = `X:1\nM:none\nL:1/4\nK:C\n${iv.low.abc} ${iv.high.abc} [${iv.low.abc}${iv.high.abc}]2 |]`;
  return { notes, answer, opts: lv.opts, ask: lv.ask, abc, iv };
}

function rhythmTask(rng, lv, level) {
  const cells = R_CELLS.filter((c) => c.lv <= lv.lv);
  const newest = level > 1 ? R_CELLS.filter((c) => c.lv === lv.lv && lv.lv === level) : [];
  let events = [];
  for (let tries = 0; tries < 60; tries++) {
    const used = [];
    events = [];
    for (let bar = 0; bar < lv.bars; bar++) {
      let beat = 0;
      while (beat < 4) {
        const fit = cells.filter((c) => beat + c.b <= 4 && !(bar === 0 && beat === 0 && c.d[0] < 0));
        const c = pickWeighted(rng, fit, (x) => x.w);
        used.push(c);
        c.d.forEach((d) => events.push({ d: Math.abs(d), rest: d < 0 }));
        beat += c.b;
      }
    }
    // Das Neue der Stufe soll vorkommen, und nicht nur lauter gleiche Viertel
    const hasNew = !newest.length || used.some((c) => newest.includes(c));
    const varied = new Set(events.map((e) => `${e.d}${e.rest}`)).size > 1;
    if (hasNew && varied) break;
  }
  const beatMs = 60000 / lv.qpm;
  return { events, bars: lv.bars, qpm: lv.qpm, beatMs, abc: rhythmAbc(events) };
}

// Rhythmus als Noten auf einer Linie (Schlagzeug-Schlüssel), Balken je Viertel
export function rhythmAbc(events) {
  let body = '', pos = 0;
  events.forEach((e) => {
    const beamOn = !e.rest && e.d < 4 && pos % 4 !== 0;
    if (body && !beamOn) body += ' ';
    body += (e.rest ? 'z' : 'B') + (e.d === 1 ? '' : e.d);
    pos += e.d;
    if (pos % 16 === 0) body += ' |';
  });
  return `X:1\nM:4/4\nL:1/16\nK:C clef=perc stafflines=1\n${body.replace(/\|$/, '|]')}`;
}

// ---------- Tonfolge erkennen ----------
// Aus den Messpunkten des Mikrofons die gespielten Töne: [{ m (gerundet, notiert), start, end, onset }].
// Kurze Störungen (unter minMs) fallen weg; derselbe Ton zweimal hintereinander zählt nur doppelt, wenn neu
// angestoßen wurde (Lautstärkesprung oder Stille, findOnsets).
export function segmentTones(frames, gate = 0, { minMs = 110, gapMs = 90 } = {}) {
  const onsets = new Set(findOnsets(frames, gate));
  const raw = [];
  let cur = null;
  const close = () => { if (cur && cur.end - cur.start >= minMs) raw.push(cur); cur = null; };
  frames.forEach((f) => {
    const voiced = f.midi != null && f.rms >= gate;
    if (!voiced) { if (cur && f.t - cur.end > gapMs) close(); return; }
    const r = Math.round(f.midi);
    const onset = onsets.has(f.t);
    if (cur && r === cur.m && f.t - cur.end <= gapMs && !(onset && f.t - cur.start > 100)) { cur.end = f.t; return; }
    close();
    cur = { m: r, start: f.t, end: f.t, onset };
  });
  close();
  const segs = [];
  raw.forEach((s) => {
    const prev = segs[segs.length - 1];
    if (prev && prev.m === s.m && !s.onset && s.start - prev.end < 200) prev.end = s.end;
    else segs.push({ ...s });
  });
  return segs;
}

// Gewünschte und gespielte Töne vergleichen. Richtiger Ton in anderer Oktave zählt (oct = ±1, ±2).
// Ein zusätzlicher Ton am Anfang (z. B. Anblasgeräusch) wird übersprungen, wenn es dann besser passt.
export function compareTones(want, got) {
  let best = null;
  for (let k = 0; k <= Math.max(0, got.length - want.length); k++) {
    const notes = want.map((m, i) => {
      const g = got[i + k];
      if (g == null) return { want: m, got: null, ok: false, oct: 0 };
      const diff = g - m;
      const ok = diff % 12 === 0;
      return { want: m, got: g, ok, oct: ok ? diff / 12 : 0 };
    });
    const score = notes.filter((n) => n.ok).length;
    if (!best || score > best.score) best = { score, notes };
  }
  return { notes: best.notes, ok: best.score === want.length, right: best.score };
}

// Rhythmus bewerten: targets [{ at, rest }] (Zeitpunkte), onsets = gefundene Einsätze (schon um die Verzögerung
// des Mikrofons korrigiert), tol = erlaubte Abweichung in ms. Jede Note braucht einen eigenen Einsatz in der Nähe.
export function judgeRhythm(targets, onsets, tol) {
  const used = new Set();
  const flags = targets.map((x) => {
    if (x.rest) return null;
    let bi = -1, bd = Infinity;
    onsets.forEach((o, i) => {
      const dd = Math.abs(o - x.at);
      if (!used.has(i) && dd <= tol && dd < bd) { bd = dd; bi = i; }
    });
    if (bi < 0) return false;
    used.add(bi);
    return true;
  });
  const extra = onsets.length - used.size;
  return { flags, extra, hit: flags.filter((f) => f === true).length, notes: flags.filter((f) => f !== null).length,
    ok: flags.every((f) => f !== false) && extra === 0 };
}

// ---------- Der Pfiff des Finken ----------
// Sinuston mit leisem Oberton, kurzem Hochgleiten am Anfang (wie ein Pfiff) und sanftem Vibrato.
// Tonhöhe: notierter Ton → klingend (Transposition des Instruments) → eine Oktave höher.
// Muss nach einem Fingertipp erzeugt werden (Safari erlaubt Ton nur dann).
// shift: Halbtöne über dem klingenden Ton des Instruments (Trompete 12, Posaune 24 – der Pfiff liegt immer gleich hoch)
export async function createWhistle({ a4 = 440, transpose = -2, shift = 12 } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error('kein-audio');
  const ctx = new AC();
  if (ctx.state === 'suspended') await ctx.resume();
  const comp = ctx.createDynamicsCompressor();
  comp.connect(ctx.destination);
  const live = new Set();
  const hzOf = (m) => hzFromMidi(m + transpose + shift, a4);

  function tone(hz, t, dur, vol) {
    const g = ctx.createGain();
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    const lfo = ctx.createOscillator(), lg = ctx.createGain(), lg2 = ctx.createGain();
    o.type = 'sine'; o2.type = 'sine';
    g2.gain.value = 0.1;
    lfo.frequency.value = 5.5;
    // Anfang: von etwas unten heraufgleiten
    o.frequency.setValueAtTime(hz * 0.95, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.05);
    o2.frequency.setValueAtTime(hz * 1.9, t);
    o2.frequency.exponentialRampToValueAtTime(hz * 2, t + 0.05);
    // Vibrato setzt langsam ein
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(hz * 0.007, t + Math.min(0.3, dur * 0.6));
    lg2.gain.setValueAtTime(0, t);
    lg2.gain.linearRampToValueAtTime(hz * 0.014, t + Math.min(0.3, dur * 0.6));
    const peak = 0.32 * vol;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.025);
    g.gain.setValueAtTime(peak, t + Math.max(0.03, dur - 0.06));
    g.gain.linearRampToValueAtTime(0, t + dur);
    lfo.connect(lg).connect(o.frequency);
    lfo.connect(lg2).connect(o2.frequency);
    o.connect(g); o2.connect(g2).connect(g);
    g.connect(comp);
    const nodes = [o, o2, lfo];
    nodes.forEach((n) => { n.start(t); n.stop(t + dur + 0.05); });
    const item = { nodes };
    live.add(item);
    o.onended = () => live.delete(item);
  }

  return {
    // notes: [{ m (notiert), at (ms ab Beginn), dur (ms), vol? }], delayMs = Vorlauf.
    // Ergebnis: { start, end } als performance.now()-Zeiten
    play(notes, delayMs = 80) {
      const base = ctx.currentTime + delayMs / 1000;
      const start = performance.now() + delayMs;
      let end = start;
      notes.forEach((n) => {
        tone(hzOf(n.m), base + n.at / 1000, Math.max(0.08, n.dur / 1000), n.vol || 1);
        end = Math.max(end, start + n.at + n.dur);
      });
      return { start, end };
    },
    async resume() { if (ctx.state !== 'running') await ctx.resume(); },
    stop() {
      live.forEach((item) => item.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* schon aus */ } }));
      live.clear();
    },
    close() { this.stop(); ctx.close().catch(() => {}); },
  };
}
