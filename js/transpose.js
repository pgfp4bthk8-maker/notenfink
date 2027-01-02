// Eigenes Stück kopieren und dabei in eine andere Tonart, Lage oder einen anderen Schlüssel bringen (seit 0.73.0, Issue #49).
// Rechnet direkt auf dem Stück-Modell (js/pieces.js), nicht auf dem ABC – so bleibt die Kopie normal bearbeitbar.
//
// Schlüssel: Violinschlüssel-Stücke stehen in B-Notation (wie bei der Trompete), Bassschlüssel-Stücke klingend.
// Violin → Bass verschiebt deshalb um eine None nach unten (-14), Bass → Violin um eine None nach oben: Das Stück
// klingt dann gleich (bis auf die Oktave) und passt zur Trompete – solange man die vorgeschlagene Tonart lässt.

import { TREBLE_KINDS, trebleKind, PIECE_KEYS, keyById, keyRange, normalizePiece, isBar, spell } from './pieces.js';
import { formatChord, prefersFlats } from './chords.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LETTERS = 'CDEFGAB';
const STEP = [0, 2, 4, 5, 7, 9, 11];
const mod = (x, n) => ((x % n) + n) % n;
const isMinor = (id) => /m$/.test(id);
const tonic = (id) => mod(PC[id[0]] + (id[1] === 'b' ? -1 : 0), 12);
// Waldhorn in F (clef 'horn', seit 0.88.0) steht eine Quarte höher als die B-Noten
const clefOf = (p) => (p.clef === 'bass' || trebleKind(p.clef) ? p.clef : 'treble');
const LEVEL = { treble: 0, bass: -14, ...Object.fromEntries(Object.entries(TREBLE_KINDS).map(([k, x]) => [k, x.level])) };
const baseShift = (from, to) => LEVEL[to] - LEVEL[from];

/** Mögliche Ziel-Tonarten: gleiche Art (Dur bleibt Dur, Moll bleibt Moll) */
export const targetKeys = (piece) => PIECE_KEYS.filter((k) => isMinor(k.id) === isMinor(piece.key));

/** Vorgeschlagene Tonart: gleicher Schlüssel → wie bisher, sonst so, dass das Stück gleich klingt */
export function suggestedKey(piece, clef) {
  const pc = mod(tonic(piece.key) + baseShift(clefOf(piece), clef), 12);
  const k = targetKeys(piece).find((x) => tonic(x.id) === pc);
  return k ? k.id : piece.key;
}

/**
 * Stück umschreiben. opts: { key, clef: 'treble' | 'bass' | 'horn', octave: -1 | 0 | 1 }
 * → { piece (ohne Id), shift, low, high (null ohne Töne), fits (passt auf die Klaviatur des Editors) }
 */
export function transposePiece(raw, opts = {}) {
  const p = normalizePiece(raw);
  const clef = opts.clef || clefOf(p);
  const key = keyById(opts.key || p.key).id;
  const base = baseShift(clefOf(p), clef);
  // nächster Weg zur neuen Tonart: -5 bis +6 Halbtöne um die Grundverschiebung
  let near = mod(tonic(key) - tonic(p.key) - base, 12);
  if (near > 6) near -= 12;
  const shift = base + near + 12 * (opts.octave || 0);
  const letters = LETTERS.indexOf(key[0]) - LETTERS.indexOf(p.key[0]);   // so viele Notennamen weiter (fis → gis usw.)
  const flats = prefersFlats(key, 0);
  const notes = p.notes.map((n) => {
    if (isBar(n)) return { ...n };
    const x = { ...n };
    if (!x.tri) delete x.tri;
    if (x.ch && shift) x.ch = formatChord(x.ch, shift, 'en', flats);
    if (x.m === null || !shift) return x;
    delete x.sp;
    x.m = n.m + shift;
    // Schreibweise mitnehmen: ein erhöhter Ton bleibt ein erhöhter Ton (cis in d-Moll → dis in e-Moll, nicht es)
    const old = spell(n.m, p.key, n.sp);
    const L = mod(old.L + letters, 7);
    const a = mod(x.m - STEP[L] + 6, 12) - 6;
    if (Math.abs(a) === 1 && spell(x.m, key).L !== L) x.sp = a > 0 ? 'sharp' : 'flat';
    return x;
  });
  const out = { title: p.title, meter: p.meter, key, qpm: p.qpm, pickup: p.pickup, notes, instrument: p.instrument };
  if (p.more) out.more = p.more;
  if (clef === 'bass') { out.clef = 'bass'; if (p.pizz) out.pizz = true; }
  if (trebleKind(clef)) out.clef = clef;
  const ms = notes.filter((n) => !isBar(n) && n.m !== null).map((n) => n.m);
  const low = ms.length ? Math.min(...ms) : null, high = ms.length ? Math.max(...ms) : null;
  const [lo, hi] = keyRange(out);
  return { piece: out, shift, low, high, fits: !ms.length || (low >= lo && high <= hi) };
}

/** Freier Titel für die Kopie: „Lied (Kopie)“, „Lied (Kopie 2)“ … bzw. „Lied (G-Dur)“ */
export function copyTitle(title, label, taken) {
  const base = (title.trim() || 'Ohne Titel').slice(0, 60 - label.length - 6).trim();
  const used = new Set(taken);
  let t = `${base} (${label})`;
  for (let i = 2; used.has(t); i++) t = `${base} (${label} ${i})`;
  return t;
}
