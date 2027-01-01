// Dritte Stimme „C“ fürs Cello in den Lied-Duetten (seit 0.49.0, Nutzer-Entscheidungen 18.12.2026: einfacher Bass aus
// den Akkorden, alle 27 Duette, auch für die anderen Instrumente zuschaltbar).
//
// Die Stimme wird aus den Akkordsymbolen der A-Stimme erzeugt (die Akkorde hat Claude Code selbst geschrieben, Regel 1):
// je Akkord der Grundton (bei „C/E“ der Basston) als lange Note, bei jedem neuen Takt neu angestrichen.
// Sie steht klingend im Bassschlüssel in der Tonart, in der die Bläser klingen (B-Noten einen Ganzton tiefer: aus C-Dur
// wird B-Dur) – nur so klingt es zusammen. Die Lage wählt bassPitch() mit celloPitchStage() (exercises.js): Töne, die im Cello-Lernpfad früh greifbar sind,
// kleine Sprünge, eher tief. Takte, Auftakt und Zeilen wie in der A-Stimme (Taktlängen werden nachgerechnet).

import { celloPitchStage } from './exercises.js';

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// Tonarten der Duette (notiert) → klingend einen Ganzton tiefer, mit Vorzeichen der Tonart (Buchstabe → −1/+1)
const KEY_DOWN = { C: 'Bb', F: 'Eb', G: 'F', D: 'C', Bb: 'Ab', A: 'G', Eb: 'Db', Am: 'Gm', Dm: 'Cm', Em: 'Dm' };
const KEY_ACC = {
  C: {}, F: { B: -1 }, Bb: { B: -1, E: -1 }, Eb: { B: -1, E: -1, A: -1 }, Ab: { B: -1, E: -1, A: -1, D: -1 },
  Db: { B: -1, E: -1, A: -1, D: -1, G: -1 }, G: { F: 1 }, D: { F: 1, C: 1 },
  Am: {}, Gm: { B: -1, E: -1 }, Cm: { B: -1, E: -1, A: -1 }, Dm: { B: -1 },
};

// Name wie in der App (Helmholtz) aus Buchstabe + Vorzeichen: B♭ in der großen Oktave = „B“, es = „es“, Des, fis …
const HELM = { C: 'c', D: 'd', E: 'e', F: 'f', G: 'g', A: 'a', B: 'h' };
function helmName(L, acc, midi) {
  let n = HELM[L];
  if (acc === -1) n = L === 'B' ? 'b' : L === 'E' ? 'es' : L === 'A' ? 'as' : n + 'es';
  if (acc === 1) n += 'is';
  const o = Math.floor((midi - acc - NAT[L]) / 12) - 1;   // 3 = kleine Oktave (c–h), 2 = große (C–H)
  return o <= 2 ? n[0].toUpperCase() + n.slice(1) + ','.repeat(2 - o) : n + "'".repeat(o - 3);
}
// Klingende Tonart der Bassstimme: Name und Vorzeichen für die Info-Zeile
export const BASS_KEY = {
  Bb: ['B-Dur', '2 ♭ (b, es)'], Eb: ['Es-Dur', '3 ♭ (b, es, as)'], F: ['F-Dur', '1 ♭ (b)'], C: ['C-Dur', 'keine'],
  Ab: ['As-Dur', '4 ♭ (b, es, as, des)'], G: ['G-Dur', '1 ♯ (fis)'], Db: ['Des-Dur', '5 ♭ (b, es, as, des, ges)'],
};

// Akkordname (notiert, z. B. „G7“, „Am“, „C/E“, „B♭“) → Buchstabe und Vorzeichen des Basstons
function chordBass(name) {
  const m = /^([A-G])([b#♭♯]?)[^/]*(?:\/([A-G])([b#♭♯]?))?$/.exec(String(name).trim());
  if (!m) return null;
  const L = m[3] || m[1], a = m[3] ? m[4] : m[2];
  return { L, acc: a === '#' || a === '♯' ? 1 : a === 'b' || a === '♭' ? -1 : 0 };
}

// Klingend einen Ganzton tiefer: Buchstabe eins zurück, Vorzeichen so, dass es zwei Halbtöne sind (C → B♭, E → D)
function down(b) {
  const i = LETTERS.indexOf(b.L), L = LETTERS[(i + 6) % 7];
  const pc = (NAT[b.L] + b.acc + 10) % 12;
  let acc = pc - NAT[L];
  if (acc > 6) acc -= 12;
  if (acc < -6) acc += 12;
  return { L, acc, pc };
}

/** Lage des Basstons: früh im Lernpfad greifbar (stagePitch), kleine Sprünge, eher tief (C bis a) */
// kind 'brass' (seit 0.66.0, Euphonium und Posaune im Bassschlüssel): klingend E bis d' (mit drei Ventilen bzw. im
// Zug ab dem tiefen E), am liebsten F bis f (= notiert g bis g' in B-Notation), kleine Sprünge
function bassPitch(pc, prev, kind) {
  let best = null, score = Infinity;
  const brass = kind !== 'cello', o = kind === 'tuba' ? 12 : 0;   // Tuba (seit 0.88.0): klingend E, bis d
  for (let m = brass ? 40 - o : 36; m <= (brass ? 62 - o : 57); m++) {
    if (((m % 12) + 12) % 12 !== pc) continue;
    const s = brass ? Math.abs(m - prev) + (m < 41 - o ? 5 : 0) + (m > 53 - o ? (m - 53 + o) * 2 : 0)
      : (celloPitchStage(m) || 16) * 2 + Math.abs(m - prev) + (m > 52 ? 4 : 0);
    if (s < score) { score = s; best = m; }
  }
  return best;
}

// ABC-Name mit Oktave (C = c' = 60 … C,, = 36); Vorzeichen setzt write()
function abcLetter(L, midi, acc) {
  const o = Math.floor((midi - acc - NAT[L]) / 12) - 5;
  return o >= 0 ? (o === 0 ? L : L.toLowerCase() + "'".repeat(o - 1)) : L + ','.repeat(-o);
}

// Länge in Sechzehnteln → Stücke aus üblichen Notenwerten (Ganze, punktierte Halbe, Halbe …)
const PIECES = [16, 12, 8, 6, 4, 3, 2, 1];
function split16(n) {
  const out = [];
  for (const p of PIECES) while (n >= p) { out.push(p); n -= p; }
  return out;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function lenText(n16, unit16) {   // unit16 = Sechzehntel je L:-Einheit (L:1/8 → 2)
  const g = gcd(n16, unit16), num = n16 / g, den = unit16 / g;
  return den === 1 ? (num === 1 ? '' : String(num)) : `${num === 1 ? '' : num}/${den}`;
}

/**
 * Basslinie aus dem Duett-ABC (V:A mit Akkorden).
 * → { key (klingend, ABC), lines: [ABC-Zeile je A-Zeile], pitches: [MIDI], range } oder null
 */
export function celloBass(duetAbc, kind = 'cello') {
  const ABCJS = window.ABCJS;
  const head = [], aLines = [];
  let cur = null;
  duetAbc.split('\n').forEach((line) => {
    const v = /^V:\s*([AB])\b/.exec(line);
    if (v) { cur = v[1]; return; }
    if (!cur) head.push(line); else if (cur === 'A') aLines.push(line);
  });
  const k = (/^K:\s*(\S+)/m.exec(head.join('\n')) || [])[1];
  const key = KEY_DOWN[k];
  const lm = /^L:\s*1\/(\d+)/m.exec(head.join('\n'));
  const unit16 = 16 / Number(lm ? lm[1] : 8);
  if (!key || !(unit16 >= 1)) return null;
  const keyAcc = KEY_ACC[key] || {};

  const tune = ABCJS.parseOnly([...head, ...aLines].join('\n'))[0];
  // Je Zeile die Takte: [{ len (in 48steln), events: [{ at, bass|null }] }]
  const lines = [];
  let mult = 1;
  (tune.lines || []).forEach((l) => {
    if (!l.staff) return;
    const measures = [];
    let m = { len: 0, events: [] };
    l.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'bar') { if (m.len) measures.push(m); m = { len: 0, events: [] }; return; }
      if (e.el_type !== 'note') return;
      if (e.startTriplet) mult = e.tripletMultiplier || 1;
      const ch = (e.chord || []).find((c) => c.position === 'default' && chordBass(c.name));
      if (ch) m.events.push({ at: m.len, bass: chordBass(ch.name) });
      m.len += Math.round((e.duration || 0) * 48 * mult);
      if (e.endTriplet) mult = 1;
    });
    if (m.len) measures.push(m);
    lines.push(measures);
  });

  let root = null, prev = kind === 'tuba' ? 34 : kind === 'brass' ? 46 : 45;
  const pitches = [], names = {};
  const total = lines.length;
  const out = lines.map((measures, li) => measures.map((mm, mi) => {
    // Abschnitte im Takt: Anfang (alter Akkord neu angestrichen) + jeder Akkordwechsel
    const cuts = [];
    if (!mm.events.length || mm.events[0].at > 0) cuts.push({ at: 0, bass: root });
    mm.events.forEach((ev) => {
      if (ev.at % 3) return;   // Akkord mitten in einer Triole: weglassen (Bass bleibt liegen)
      cuts.push({ at: ev.at, bass: ev.bass });
      root = ev.bass;
    });
    const barAcc = {};
    return cuts.map((c, i) => {
      const n16 = ((i + 1 < cuts.length ? cuts[i + 1].at : mm.len) - c.at) / 3;
      const pieces = split16(Math.round(n16));
      if (!c.bass) return pieces.map((p) => `z${lenText(p, unit16)}`).join(' ');
      const d = down(c.bass);
      const midi = bassPitch(d.pc, prev, kind);
      prev = midi;
      pitches.push(midi);
      names[midi] = names[midi] || helmName(d.L, d.acc, midi);
      // Vorzeichen: nur wenn es von Tonart bzw. früherem Vorzeichen im Takt abweicht
      const want = d.acc, have = barAcc[d.L] != null ? barAcc[d.L] : keyAcc[d.L] || 0;
      const sign = want === have ? '' : want === 1 ? '^' : want === -1 ? '_' : want === 0 ? '=' : want === 2 ? '^^' : '__';
      barAcc[d.L] = want;
      const name = abcLetter(d.L, midi, want);
      return pieces.map((p, j) => `${j ? '' : sign}${name}${lenText(p, unit16)}`).join('-');
    }).join(' ') + (li === total - 1 && mi === measures.length - 1 ? ' |]' : ' |');
  }).join(' '));
  if (!pitches.length) return null;
  const sorted = [...new Set(pitches)].sort((a, b) => a - b);
  return { key, lines: out, pitches: sorted, range: `${names[sorted[0]]} – ${names[sorted[sorted.length - 1]]}` };
}
