// Klingend im Bassschlüssel anzeigen (seit 0.46.0): Euphonium in C und Posaune im Bassschlüssel.
//
// Die App rechnet intern immer in B-Notation wie bei der Trompete (Lieder, Lernpfad, Griffe, Problem-Töne,
// Tonerkennung mit transpose -14 wie die Posaune in B). Erst beim Zeichnen werden die Noten um instShift()
// Halbtöne (-14 = eine None) in klingende Noten umgeschrieben: aus Trompete C-Dur wird Euphonium B-Dur.
// Das macht abcjs selbst (strTranspose: Tonart, Vorzeichen, Akkorde). Danach kommt clef=bass in jede K:- und V:-Zeile;
// ein ABC mit clef= gilt als schon umgeschrieben (nie doppelt verschieben).
// Cello (shift 0): nur der Bassschlüssel, die Tonhöhen bleiben.

import { inst, instShift } from './settings.js';
import { noteName } from './pitch.js';

const addClef = (abc, c) => abc.replace(/^((?:K|V):[^\n%]*?)(\s*)$/gm, (all, k, sp) => (/clef=/.test(k) ? all : `${k} clef=${c}${sp}`));
const isShown = (abc) => /^K:[^\n%]*clef=/m.test(abc);

/** Schlüssel des Instruments anhängen, ohne Tonhöhen zu ändern (z. B. Hör-Quiz, das selbst verschiebt) */
export const clefAbc = (abc) => (abc && inst().clef ? addClef(abc, inst().clef) : abc);

/** ABC so, wie das Kind es liest: verschoben und im Bassschlüssel. Akkorde stehen schon passend (chordsForDisplay mit steps = instShift()). */
export function showAbc(abc) {
  const s = instShift();
  if (!abc || !s) return clefAbc(abc);
  if (isShown(abc)) return abc;
  return transposeAbc(abc, s, inst().clef || 'bass');
}

/**
 * ABC um s Halbtöne umschreiben und clef setzen – auch für eine einzelne Duett-Stimme.
 * Akkorde bleiben, wie sie sind (dort schon passend transponiert), außer chords = true (Cello-Lieder, seit 0.48.0).
 */
export function transposeAbc(abc, s, clef, chords = false) {
  const ABCJS = window.ABCJS;
  // Akkorde vor strTranspose schützen (als Beschriftung „^§…“): sie sind schon transponiert
  const prot = chords ? abc : abc.split('\n').map((line) => (/^([A-Za-z]:|%%)/.test(line) ? line
    : line.replace(/"([^"]*)"/g, (all, t) => (/^[\^_<>@]/.test(t) ? all : `"^§${t}"`)))).join('\n');
  const out = ABCJS.strTranspose(prot, ABCJS.renderAbc(document.createElement('div'), prot), s);
  return addClef(out.replace(/"\^§([^"]*)"/g, '"$1"'), clef);
}

// Tonarten eine None (= einen Ganzton) tiefer, mit Vorzeichen – nur für shift -14 (das einzige, was es gibt)
const KEY_DOWN = {
  'C-Dur': 'B-Dur', 'F-Dur': 'Es-Dur', 'G-Dur': 'F-Dur', 'D-Dur': 'C-Dur', 'B-Dur': 'As-Dur', 'A-Dur': 'G-Dur',
  'Es-Dur': 'Des-Dur', 'As-Dur': 'Ges-Dur', 'Des-Dur': 'Ces-Dur', 'E-Dur': 'D-Dur', 'c-Moll': 'b-Moll', 'a-Moll': 'g-Moll', 'd-Moll': 'c-Moll', 'e-Moll': 'd-Moll', 'g-Moll': 'f-Moll', 'h-Moll': 'a-Moll',
};
const SIGNS = {
  'C-Dur': 'keine', 'F-Dur': '1 ♭ (b)', 'B-Dur': '2 ♭ (b, es)', 'Es-Dur': '3 ♭ (b, es, as)', 'As-Dur': '4 ♭ (b, es, as, des)',
  'Des-Dur': '5 ♭ (b, es, as, des, ges)', 'Ges-Dur': '6 ♭ (b, es, as, des, ges, ces)', 'Ces-Dur': '7 ♭', 'b-Moll': '5 ♭ (b, es, as, des, ges)', 'G-Dur': '1 ♯ (fis)', 'D-Dur': '2 ♯ (fis, cis)',
  'a-Moll': 'keine', 'd-Moll': '1 ♭ (b)', 'g-Moll': '2 ♭ (b, es)', 'c-Moll': '3 ♭ (b, es, as)', 'f-Moll': '4 ♭ (b, es, as, des)',
};

// Helmholtz-Name → MIDI (c' = 60; b = B♭, h = H; „es“, „as“, „fis“ …; groß = große Oktave, Komma = tiefer)
const BASE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, h: 11, b: 10 };
function helmMidi(tok) {
  const m = /^([A-Ha-h])(is|es|s)?([',]*)$/.exec(tok);
  if (!m) return null;
  const low = m[1].toLowerCase();
  let v = BASE[low] + (m[2] === 'is' ? 1 : m[2] ? -1 : 0);
  if (low === 'b' && m[2]) return null;
  const up = m[1] !== low;
  v += up ? 36 : 48;
  for (const ch of m[3]) v += ch === "'" ? 12 : -12;
  return v;
}
/** Tonumfang wie „g – c''“ (B-Notation) in angezeigten Namen; noteName verschiebt selbst */
export const shownRange = (txt) => (!instShift() || !txt ? txt
  : String(txt).replace(/[A-Ha-h](?:is|es|s)?[',]*/g, (tok) => { const v = helmMidi(tok); return v == null ? tok : noteName(v); }));

/** Tonart, Vorzeichen und Tonumfang eines Lieds so, wie sie angezeigt werden */
export function shownInfo(song) {
  // Bass-Stimme der Duette (seit 0.66.0): steht schon klingend im Bassschlüssel (clef=) – nichts verschieben, wie showAbc
  if (!instShift() || /clef=/.test(song.abc || '')) return { key: song.key, signs: song.signs, range: song.range };
  const m = /^([A-Ha-h](?:is|es|s)?-(?:Dur|Moll))(.*)$/.exec(song.key || '');
  const key = m && KEY_DOWN[m[1]] ? KEY_DOWN[m[1]] : song.key;
  return { key, signs: SIGNS[key] || song.signs, range: shownRange(song.range) };
}
