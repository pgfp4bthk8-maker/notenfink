// Klavier begleiten (seit 0.86.0, Nutzer-Wunsch 31.12.2026, Plan docs/plan-klavier.md): reine Rechnung ohne Oberfläche.
// Aus den Akkordsymbolen eines Lieds wird ein Akkord-Blatt: Takte mit Akkorden und die Reihenfolge, in der sie gespielt
// werden (Wiederholungen, Klammern, Sprünge – js/jumps.js). Zeiten in Ganzen ab dem ersten Ton.

import { readMeasures, playOrder } from './jumps.js';
import { parseChord, formatChord, prefersFlats, abcKey } from './chords.js';
import { walkNotes, transposeAbc } from './concert.js';

const EPS = 1e-6;

/**
 * → { measures: [{ len, pickup, repStart, repEnd, volta, marks, cells: [{ off, len, chord, held, sym }] }], order, steps, meter }
 * chord = wie im Lied geschrieben (null = noch kein Akkord), held = klingt aus dem Takt davor weiter,
 * sym = laufende Nummer des Akkordsymbols (für die Noten-Ansicht), steps = [{ at, len, m, c }] in Spielreihenfolge.
 */
export function chordSheet(abc) {
  const r = readMeasures(abc);
  const symbols = new Map();
  let n = 0;
  window.ABCJS.parseOnly(abc)[0].lines.forEach((line) => {
    if (!line.staff || !line.staff[0]) return;
    line.staff[0].voices[0].forEach((e) => {
      const ch = e.el_type === 'note' && (e.chord || []).filter((c) => c.position === 'default');
      if (!ch || !ch.length) return;
      const hit = ch.find((c) => parseChord(c.name));
      if (hit) symbols.set(e.startChar, { chord: hit.name, sym: n });
      n += ch.length;
    });
  });
  let cur = null;
  const measures = r.measures.map((m, i) => {
    const cells = [];
    m.notes.forEach((x) => {
      const s = symbols.get(x.start);
      if (!s) return;
      if (!cells.length && x.off > EPS) cells.push({ off: 0, chord: cur, held: true, sym: null });
      cells.push({ off: x.off, chord: s.chord, held: false, sym: s.sym });
      cur = s.chord;
    });
    if (!cells.length) cells.push({ off: 0, chord: cur, held: true, sym: null });
    cells.forEach((c, k) => { c.len = (k + 1 < cells.length ? cells[k + 1].off : m.len) - c.off; });
    const marks = [m.segno && '𝄋', m.coda && 'Coda', m.toCoda && 'zur Coda', m.fine && 'Fine', m.jump && m.jump.replace(/^(D\.[CS]\.)al(.)/, (a, d, x) => `${d} al ${x.toUpperCase()}`)].filter(Boolean);
    return { len: m.len, pickup: i === 0 && r.measures.length > 1 && m.len < r.meter - EPS, repStart: m.repStart, repEnd: m.repEnd, volta: m.volta, marks, cells };
  });
  const order = playOrder(r.measures);
  const steps = [];
  let at = 0;
  order.forEach((mi) => {
    measures[mi].cells.forEach((c, ci) => steps.push({ at: at + c.off, len: c.len, m: mi, c: ci }));
    at += measures[mi].len;
  });
  return { measures, order, steps, total: at, meter: r.meter };
}

/** Schritt, der zur Zeit pos (Ganze) dran ist; vor dem ersten Ton −1 */
export function stepAt(steps, pos) {
  let lo = 0, hi = steps.length - 1, best = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (steps[mid].at <= pos + EPS) { best = mid; lo = mid + 1; } else hi = mid - 1; }
  return best;
}

/** Nächster Schritt mit einem anderen Akkord (−1 = keiner mehr) */
export function nextChange(sheet, i) {
  const chordOf = (s) => sheet.measures[s.m].cells[s.c].chord;
  const now = i < 0 ? null : chordOf(sheet.steps[i]);
  for (let k = i + 1; k < sheet.steps.length; k++) { const c = chordOf(sheet.steps[k]); if (c && c !== now) return k; }
  return -1;
}

/** Tonart des Lieds, um steps Halbtöne verschoben, als deutscher Name („F-Dur“, „d-Moll“) */
export function keyName(song, steps) {
  const k = parseChord(abcKey(song.abc));
  let semi = k.semi, minor = /^m/.test(k.suffix);
  const flats = prefersFlats(abcKey(song.abc), steps);
  if ((song.minor || /Moll/.test(song.key || '')) && !minor) { semi += 9; minor = true; }   // K: nennt die Dur-Tonart mit denselben Vorzeichen
  const n = formatChord(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][semi % 12], steps, 'de', flats)
    .replace(/^([A-H])#$/, '$1is').replace(/^([AE])b$/, '$1s').replace(/^([A-H])b$/, '$1es');
  return minor ? `${n.toLowerCase()}-Moll` : `${n}-Dur`;
}

/** Klingende Töne der Melodie; tr = Klang − Schrift */
export function melodyPitches(abc, tr) {
  const out = [];
  walkNotes(abc, (x) => { out.push(x.base + x.acc + tr); });
  return out;
}

/** So weit lässt sich das Lied verschieben, ohne dass Klänge fehlen (höchstens −6 … +6) → [tiefer, höher] */
export function keyRange(pitches, [lo, hi]) {
  if (!pitches.length) return [0, 0];
  return [Math.min(0, Math.max(-6, lo - Math.min(...pitches))), Math.max(0, Math.min(6, hi - Math.max(...pitches)))];
}

/** Melodie klingend im Violinschlüssel, passende Oktave (für die kleine Notenzeile über den Akkorden) */
export function concertMelody(abc, tr) {
  const p = melodyPitches(abc, tr), mean = p.reduce((a, b) => a + b, 0) / (p.length || 1);
  const s = tr + 12 * Math.round((71 - mean) / 12);
  const plain = abc.replace(/^(K:[^\n%]*?)\s*clef=\S+/m, '$1').split('\n').filter((l) => !/^w:/i.test(l)).join('\n');
  return s ? transposeAbc(plain, s, 'treble') : plain;
}
