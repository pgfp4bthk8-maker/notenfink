// Lieder fürs Cello (seit 0.48.0, Wunsch des Nutzers 18.12.2026; Plan in docs/plan-cello-lieder.md).
//
// Die Lieder stehen in songs.js für die B-Trompete (notiert). Fürs Cello wird jedes Lied in eine Cello-freundliche
// Tonart (D-, G- oder C-Dur – die Tonarten des Cello-Lernpfads) und Lage gebracht: CELLO_SHIFT = Halbtöne vom
// Trompeten-Notenbild zum Cello-Ton (klingt wie notiert, Bassschlüssel). Ausgerechnet am 18.12.2026: je Lied die
// Verschiebung, bei der alle Töne am frühesten im Lernpfad greifbar sind (nur 1. Lage, C bis d'), bei Gleichstand die
// Lage um die D-Saite. Ändern sich die Cello-Stufen, bleibt die Tabelle gültig; nur „ab Stufe …“ rechnet neu.
// Leise rieselt braucht in jeder Lage ein cis bzw. dis außerhalb der Griffe des Lernpfads („noch nicht im Lernpfad“).

import { stageConfig, midiOf, MAX_STAGE } from './exercises.js';
import { transposeAbc } from './concert.js';
import { noteName } from './pitch.js';

export const CELLO_SHIFT = {
  'stille-nacht': -12, 'o-tannenbaum': -17, 'alle-jahre-wieder': -10, 'leise-rieselt': -12, 'o-du-froehliche': -10,
  'kling-gloeckchen': -12, 'lasst-uns-froh': -10, 'ihr-kinderlein': -12, 'morgen-weihnachtsmann': -15, 'jingle-bells': -17,
  'kommet-ihr-hirten': -15, 'suesser-die-glocken': -10, 'es-ist-ein-ros': -17, 'morgen-kinder': -12,
  'ode-an-die-freude': -15, 'te-deum': -17, 'prince-of-denmark': -12, 'tochter-zion': -12,
  'kuckuck': -17, 'bruder-jakob': -15, 'alle-voegel': -10, 'fuchs-gans': -12, 'kommt-ein-vogel': -17, 'der-mond': -15,
  'gedanken-frei': -12, 'muss-i-denn': -8,
};
export const hasCelloVersion = (song) => !!song && CELLO_SHIFT[song.id] != null;

const KEY_NAME = { C: 'C-Dur', G: 'G-Dur', D: 'D-Dur', F: 'F-Dur', A: 'A-Dur' };
const SIGNS = { 'C-Dur': 'keine', 'G-Dur': '1 ♯ (fis)', 'D-Dur': '2 ♯ (fis, cis)', 'F-Dur': '1 ♭ (b)', 'A-Dur': '3 ♯ (fis, cis, gis)' };
// Tonart des Lieds auf dem Cello (aus der Trompeten-Tonart, ohne das ABC umzuschreiben – für die Startseite)
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, Bb: 10, Eb: 3 };
const PC_NAME = { 0: 'C', 2: 'D', 5: 'F', 7: 'G', 9: 'A' };
export function celloKey(song) {
  const k = (/^K:\s*([A-G]b?)/m.exec(song.abc) || [])[1];
  const pc = PC[k] != null ? (((PC[k] + CELLO_SHIFT[song.id]) % 12) + 12) % 12 : null;
  return KEY_NAME[PC_NAME[pc]] || song.key;
}

// Töne des Lieds auf dem Cello (MIDI, sortiert, ohne Doppelte) – einmal je Lied gelesen
const pitchCache = new Map();
export function celloPitches(song) {
  if (pitchCache.has(song.id)) return pitchCache.get(song.id);
  const out = new Set();
  try {
    const tune = window.ABCJS.parseOnly(song.abc)[0];
    tune.setUpAudio({ chordsOff: true });
    tune.lines.forEach((l) => (l.staff || []).forEach((s) => s.voices[0].forEach((e) => {
      if (e.midiPitches && e.midiPitches.length) out.add(e.midiPitches[0].pitch + CELLO_SHIFT[song.id]);
    })));
  } catch (e) { /* unlesbar → keine Töne, dann „noch nicht im Lernpfad“ */ }
  const list = [...out].sort((a, b) => a - b);
  pitchCache.set(song.id, list);
  return list;
}

// Töne, die das Kind in Stufe n greifen kann (Tonumfang, nur leere Saiten am Anfang, erlaubte Finger)
const playCache = new Map();
function playable(n) {
  if (playCache.has(n)) return playCache.get(n);
  const c = stageConfig(n);
  const lo = midiOf(c.range[0], 'C'), hi = midiOf(c.range[1], 'C');
  const only = c.allowed ? c.allowed.map((i) => midiOf(i, 'C')) : null;
  const set = new Set();
  for (let m = lo; m <= hi; m++) if ((!only || only.includes(m)) && (!c.okMidi || c.okMidi(m))) set.add(m);
  playCache.set(n, set);
  return set;
}

/** Erste Stufe, ab der alle Töne des Lieds bekannte Griffe sind – null = noch nicht im Lernpfad */
export function celloStage(song) {
  const ps = celloPitches(song);
  if (!ps.length) return null;
  for (let n = 1; n <= MAX_STAGE; n++) if (ps.every((m) => playable(n).has(m))) return n;
  return null;
}

/** Das Lied fürs Cello: Noten und Akkorde umgeschrieben, Bassschlüssel; stage = Stufe des Kindes (gezupft bis Stufe 5) */
export function celloSong(song, stage) {
  const ps = celloPitches(song);
  const key = celloKey(song);
  const pizz = !!stageConfig(stage || 1).pizz;
  let abc = transposeAbc(song.abc, CELLO_SHIFT[song.id], 'bass', true);
  // gezupft: „pizz.“ über der ersten Note (wie bei den Übungen), vor der ersten Zeile nach K:
  if (pizz) abc = abc.replace(/^(K:[^\n]*\n(?:[A-Za-z]:[^\n]*\n|%[^\n]*\n)*)/m, '$1"^pizz."');
  return {
    ...song,
    abc,
    key, signs: SIGNS[key] || song.signs,
    range: ps.length ? `${noteName(ps[0])} – ${noteName(ps[ps.length - 1])}` : song.range,
    pizz,
  };
}
