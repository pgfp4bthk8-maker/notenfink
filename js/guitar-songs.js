// Lieder für die Gitarre (seit 0.53.0, Plan docs/plan-gitarre.md, Nutzer-Entscheidung 18.12.2026: alle Lieder in
// gitarrenfreundlichen Tonarten, ausgerechnet wie beim Cello, „Lieder für deine Stufe“ und „Lieder für später“).
//
// Die Lieder stehen in songs.js für die B-Trompete (notiert). Für die Gitarre wird jedes Lied in C- oder G-Dur gebracht
// (die Dur-Tonarten des Gitarren-Lernpfads) und so hoch oder tief gelegt, dass alle Töne möglichst früh im Lernpfad
// greifbar sind (1. Lage, notiert e bis g''). GUITAR_SHIFT = Halbtöne vom Trompeten-Notenbild zum Gitarren-Notenbild
// (Violinschlüssel, klingt eine Oktave tiefer). Ausgerechnet am 19.12.2026 mit guitarPitchStage(): je Lied die
// Verschiebung mit der frühesten Stufe, bei Gleichstand die mit den höheren Tönen (die hohen Saiten lernt das Kind zuerst).
// Ändern sich die Stufen, bleibt die Tabelle gültig; nur „ab Stufe …“ rechnet neu.

import { guitarPitchStage, guitarKeyStage } from './exercises.js';
import { transposeAbc } from './concert.js';
import { minorName } from './songs.js';
import { noteName } from './pitch.js';

// Ergebnis: alle Lieder in C-Dur (G-Dur kommt erst in Stufe 11 – dann wären die Lieder später dran). Leise rieselt
// braucht in jeder Lage ein cis („noch nicht im Lernpfad“), Kling Glöckchen und Tochter Zion ein fis (Stufe 11).
export const GUITAR_SHIFT = {
  'stille-nacht': 5, 'o-tannenbaum': -5, 'alle-jahre-wieder': 0, 'leise-rieselt': 12, 'o-du-froehliche': 0,
  'kling-gloeckchen': 0, 'lasst-uns-froh': 0, 'ihr-kinderlein': 0, 'morgen-weihnachtsmann': -5, 'jingle-bells': 5,
  'kommet-ihr-hirten': -5, 'suesser-die-glocken': 0, 'es-ist-ein-ros': -5, 'morgen-kinder': -2,
  'ode-an-die-freude': 7, 'te-deum': 5, 'prince-of-denmark': 5, 'tochter-zion': 0,
  'kuckuck': 5, 'bruder-jakob': -5, 'alle-voegel': 0, 'fuchs-gans': -2, 'kommt-ein-vogel': -5, 'der-mond': -5,
  'gedanken-frei': 5, 'muss-i-denn': 2,
  // seit 0.72.0
  'amazing-grace': 5, 'auld-lang-syne': -5, 'kuckuck-esel': 0, 'paukenschlag': 0, 'bergkoenig': 0,
  'fink-fanfare': 0, 'piratenlied': -5, 'raketen-rock': 0, 'fink-blues': 0, 'zirkusmarsch': 2,
};
export const hasGuitarVersion = (song) => !!song && GUITAR_SHIFT[song.id] != null;

const KEY_NAME = { 0: 'C-Dur', 7: 'G-Dur', 2: 'D-Dur', 5: 'F-Dur', 9: 'A-Dur' };
const KEY_ID = { 0: 'C', 7: 'G', 2: 'D', 5: 'F' };
const SIGNS = { 'C-Dur': 'keine', 'G-Dur': '1 ♯ (fis)', 'D-Dur': '2 ♯ (fis, cis)', 'F-Dur': '1 ♭ (b)', 'A-Dur': '3 ♯ (fis, cis, gis)', 'a-Moll': 'keine', 'e-Moll': '1 ♯ (fis)', 'h-Moll': '2 ♯ (fis, cis)', 'd-Moll': '1 ♭ (b)', 'fis-Moll': '3 ♯ (fis, cis, gis)' };
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, Bb: 10, Eb: 3 };
const keyPc = (song) => PC[(/^K:\s*([A-G]b?)/m.exec(song.abc) || [])[1]];
/** Tonart des Lieds auf der Gitarre (ohne das ABC umzuschreiben – für die Startseite) */
export function guitarKey(song, s = GUITAR_SHIFT[song.id]) {
  const pc = keyPc(song);
  return pc != null ? minorName(song, KEY_NAME[(((pc + s) % 12) + 12) % 12]) || song.key : song.key;
}

// Töne des Lieds im Trompeten-Notenbild (MIDI, ohne Doppelte) – einmal je Lied gelesen
const pitchCache = new Map();
function rawPitches(song) {
  if (pitchCache.has(song.id)) return pitchCache.get(song.id);
  const out = new Set();
  try {
    const tune = window.ABCJS.parseOnly(song.abc)[0];
    tune.setUpAudio({ chordsOff: true });
    tune.lines.forEach((l) => (l.staff || []).forEach((st) => st.voices[0].forEach((e) => {
      if (e.midiPitches && e.midiPitches.length) out.add(e.midiPitches[0].pitch);
    })));
  } catch (e) { /* unlesbar → keine Töne, dann „noch nicht im Lernpfad“ */ }
  const list = [...out].sort((a, b) => a - b);
  pitchCache.set(song.id, list);
  return list;
}
/** Töne des Lieds auf der Gitarre (notiert, MIDI, sortiert) */
export const guitarPitches = (song, s = GUITAR_SHIFT[song.id]) => rawPitches(song).map((m) => m + s);

/** Erste Stufe, ab der alle Töne (MIDI, notiert) bekannte Griffe sind und die Tonart (pc 0 = C-Dur, 7 = G-Dur)
 *  bekannt ist – null = noch nicht im Lernpfad */
export function guitarStageOfPitches(ps, pc = 0) {
  if (!ps.length) return null;
  let n = guitarKeyStage(KEY_ID[pc]);
  if (!n) return null;
  for (const m of ps) { const st = guitarPitchStage(m); if (!st) return null; n = Math.max(n, st); }
  return n;
}
const shiftedPc = (song, s) => (((keyPc(song) + s) % 12) + 12) % 12;
export const guitarStage = (song) => guitarStageOfPitches(guitarPitches(song), shiftedPc(song, GUITAR_SHIFT[song.id]));

/**
 * Beste Verschiebung für ein Lied ausrechnen (zum Füllen der Tabelle, z. B. bei neuen Liedern):
 * Ziel-Tonart C- oder G-Dur, früheste Stufe, bei Gleichstand höhere Lage. → { s, stage } oder null
 */
export function bestGuitarShift(song) {
  const pc = keyPc(song);
  if (pc == null) return null;
  let best = null;
  for (let s = -24; s <= 12; s++) {
    const k = (((pc + s) % 12) + 12) % 12;
    if (k !== 0 && k !== 7) continue;
    const st = guitarStageOfPitches(rawPitches(song).map((m) => m + s), k);
    const score = st == null ? 99 : st;
    if (!best || score < best.score || (score === best.score && s > best.s)) best = { s, stage: st, score };
  }
  return best && { s: best.s, stage: best.stage };
}

/** Das Lied für die Gitarre: Noten und Akkorde umgeschrieben, Violinschlüssel, gezupft (Bewertung ohne Länge) */
export function guitarSong(song) {
  const s = GUITAR_SHIFT[song.id];
  const ps = guitarPitches(song);
  const key = guitarKey(song);
  return {
    ...song,
    abc: transposeAbc(song.abc, s, 'treble', true),
    key, signs: SIGNS[key] || song.signs,
    range: ps.length ? `${noteName(ps[0])} – ${noteName(ps[ps.length - 1])}` : song.range,
    pizz: true,
  };
}
