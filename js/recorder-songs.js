// Lieder für die Sopranblockflöte (seit 0.71.0, Plan docs/plan-blockfloete.md, Nutzer-Entscheidungen 27.12.2026: alle Lieder
// in Tonarten, die auf der Flöte gut liegen; zweistimmig nur für zwei Blockflöten, die zweite Stimme nie unter c').
//
// Die Lieder stehen in songs.js und duets.js für die B-Trompete (notiert, tiefster Ton g). Die Tabellen sagen, um wie viele
// Halbtöne das Notenbild für die Flöte verschoben wird. Ausgerechnet am 27.12.2026 mit songStage(): Ziel-Tonart C-, F-, G-
// oder D-Dur, alle Töne c' bis c''', früheste Stufe im Blockflöten-Lernpfad, bei Gleichstand Mittellage um das h'.
// Bei den Duetten müssen beide Stimmen hineinpassen, deshalb liegen sie oft höher (und sind schwerer) als das Lied allein.

import { songStage, isVoice } from './exercises.js';
import { transposeAbc } from './concert.js';
import { minorName } from './songs.js';
import { noteName } from './pitch.js';

export const RECORDER_SHIFT = {
  'stille-nacht': 7, 'o-tannenbaum': 2, 'alle-jahre-wieder': 0, 'leise-rieselt': 5, 'o-du-froehliche': 0,
  'kling-gloeckchen': 5, 'lasst-uns-froh': 0, 'ihr-kinderlein': 5, 'morgen-weihnachtsmann': -5, 'jingle-bells': 0,
  'kommet-ihr-hirten': 0, 'suesser-die-glocken': 7, 'es-ist-ein-ros': 0, 'morgen-kinder': 5,
  'ode-an-die-freude': 2, 'te-deum': 0, 'prince-of-denmark': 5, 'tochter-zion': 5,
  'kuckuck': 0, 'bruder-jakob': 2, 'alle-voegel': 0, 'fuchs-gans': -2, 'kommt-ein-vogel': 0, 'der-mond': -5,
  'gedanken-frei': 5, 'muss-i-denn': 2,
  // seit 0.72.0
  'amazing-grace': 0, 'auld-lang-syne': 0, 'kuckuck-esel': 0, 'paukenschlag': 5, 'bergkoenig': 5,
  'fink-fanfare': 5, 'piratenlied': 2, 'raketen-rock': 5, 'fink-blues': 7, 'zirkusmarsch': 2,
};
export const RECORDER_DUET_SHIFT = {
  'zw-bruder-jakob': 7, 'zw-o-tannenbaum': 7, 'zw-stille-nacht': 7, 'zw-ode-an-die-freude': 7, 'zw-geburtstag': 7,
  'zw-alle-jahre-wieder': 5, 'zw-leise-rieselt': 5, 'zw-o-du-froehliche': 5, 'zw-kling-gloeckchen': 5,
  'zw-ihr-kinderlein': 5, 'zw-lasst-uns-froh': 5, 'zw-kuckuck': 5, 'zw-alle-voegel': 5, 'zw-kommt-ein-vogel': 7,
  'zw-der-mond': 7, 'zw-gedanken-frei': 5, 'zw-morgen-weihnachtsmann': 7, 'zw-jingle-bells': 5,
  'zw-kommet-ihr-hirten': 7, 'zw-suesser-die-glocken': 7, 'zw-es-ist-ein-ros': 7, 'zw-morgen-kinder': 5,
  'zw-te-deum': 5, 'zw-prince-of-denmark': 5, 'zw-tochter-zion': 5, 'zw-fuchs-gans': 3, 'zw-muss-i-denn': 7,
  // seit 0.72.0
  'zw-amazing-grace': 5, 'zw-auld-lang-syne': 7, 'zw-kuckuck-esel': 5, 'zw-paukenschlag': 5, 'zw-bergkoenig': 5,
  'zw-fink-fanfare': 5, 'zw-piratenlied': 7, 'zw-raketen-rock': 5, 'zw-fink-blues': 7, 'zw-zirkusmarsch': 7,
};
// Gesang (seit 0.81.0, Plan docs/plan-singen.md) nutzt denselben Weg mit einer eigenen Tabelle: eine Verschiebung je Lied, für
// Lied und Duett gleich. Ausgerechnet am 31.12.2026 wie bei der Blockflöte: C-, F-, G- oder D-Dur, Melodie zwischen c' und f'',
// möglichst früh im Lernpfad, Mitte um das g'. Die zweite Stimme liegt teils tiefer (bis g).
export const VOICE_SHIFT = {
  'stille-nacht': 5, 'o-tannenbaum': 0, 'alle-jahre-wieder': 0, 'leise-rieselt': 5, 'o-du-froehliche': 0, 'kling-gloeckchen': 5,
  'lasst-uns-froh': 0, 'ihr-kinderlein': 2, 'morgen-weihnachtsmann': -5, 'jingle-bells': -7, 'kommet-ihr-hirten': 0, 'suesser-die-glocken': 0,
  'es-ist-ein-ros': 0, 'morgen-kinder': 3, 'ode-an-die-freude': 0, 'te-deum': -2, 'prince-of-denmark': 5, 'tochter-zion': 2,
  'kuckuck': -7, 'bruder-jakob': 0, 'alle-voegel': 0, 'fuchs-gans': -2, 'kommt-ein-vogel': 0, 'der-mond': -5,
  'gedanken-frei': 5, 'muss-i-denn': 2, 'amazing-grace': -2, 'auld-lang-syne': 0, 'kuckuck-esel': 0, 'paukenschlag': 5,
  'bergkoenig': 5, 'fink-fanfare': 2, 'piratenlied': 0, 'raketen-rock': 0, 'fink-blues': 2, 'zirkusmarsch': 2,
  'geburtstag': 2,
};
/** Halbtöne, um die das Notenbild von Lied oder Duett (Id) verschoben wird; undefined = keine Fassung */
export const songShift = (id) => (isVoice() ? VOICE_SHIFT[id.replace(/^zw-/, '')] : RECORDER_SHIFT[id] != null ? RECORDER_SHIFT[id] : RECORDER_DUET_SHIFT[id]);
export const hasRecorderVersion = (song) => !!song && !/^zw-/.test(song.id) && songShift(song.id) != null;
export const hasRecorderDuet = (duet) => !!duet && /^zw-/.test(duet.id) && songShift(duet.id) != null;

const KEY_NAME = { 0: 'C-Dur', 2: 'D-Dur', 5: 'F-Dur', 7: 'G-Dur' };
const SIGNS = { 'C-Dur': 'keine', 'G-Dur': '1 ♯ (fis)', 'D-Dur': '2 ♯ (fis, cis)', 'F-Dur': '1 ♭ (b)', 'a-Moll': 'keine', 'e-Moll': '1 ♯ (fis)', 'h-Moll': '2 ♯ (fis, cis)', 'd-Moll': '1 ♭ (b)', 'fis-Moll': '3 ♯ (fis, cis, gis)' };
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, Bb: 10, Eb: 3 };
const shiftOf = (x) => songShift(x.id);
/** Tonart auf der Flöte, ohne das ABC umzuschreiben (für die Startseite); x = Lied oder Duett */
export function recorderKey(x) {
  const pc = PC[(/^K:\s*([A-G]b?)/m.exec(x.abc) || [])[1]];
  return (pc != null && minorName(x, KEY_NAME[(((pc + shiftOf(x)) % 12) + 12) % 12])) || x.key;
}

// Tonumfang eines einstimmigen ABC als Text
function rangeOf(abc) {
  const tune = window.ABCJS.parseOnly(abc)[0];
  tune.setUpAudio({ chordsOff: true });
  let lo = 999, hi = 0;
  tune.lines.forEach((l) => (l.staff || []).forEach((st) => st.voices[0].forEach((e) => {
    (e.midiPitches || []).slice(0, 1).forEach((p) => { lo = Math.min(lo, p.pitch); hi = Math.max(hi, p.pitch); });
  })));
  return hi ? `${noteName(lo)} – ${noteName(hi)}` : '';
}

/** Erste Stufe im Lernpfad, ab der alles bekannt ist (null = noch nicht im Lernpfad) */
export const recorderStage = (song) => songStage(song.abc, shiftOf(song));
/** Duett: beide Stimmen müssen gehen; a, b = einstimmige ABC der Stimmen */
export function recorderDuetStage(duet, a, b) {
  const s = [a, b].map((x) => songStage(x, shiftOf(duet)));
  return s[0] && s[1] ? Math.max(s[0], s[1]) : null;
}

/** Das Lied für die Blockflöte: Noten und Akkorde umgeschrieben */
export function recorderSong(song) {
  const abc = transposeAbc(song.abc, shiftOf(song), 'treble', true);
  const key = recorderKey(song);
  return { ...song, abc, key, signs: SIGNS[key] || song.signs, range: rangeOf(abc) || song.range };
}

// Duett umschreiben: jede Stimme für sich (wie pairAbc in duets.js), dann wieder Zeile für Zeile zusammensetzen
const duetCache = new Map();
export function recorderDuet(duet, splitVoice) {
  const cacheKey = `${isVoice() ? 'stimme' : 'floete'}|${duet.id}`;
  if (duetCache.has(cacheKey)) return duetCache.get(cacheKey);
  const one = {};
  ['A', 'B'].forEach((v) => {
    const abc = transposeAbc(splitVoice(duet.abc, v), shiftOf(duet), 'treble', true);
    const lines = abc.split('\n'), k = lines.findIndex((l) => /^K:/.test(l));
    one[v] = { head: lines.slice(0, k + 1), body: lines.slice(k + 1).filter((l) => l.trim()), range: rangeOf(abc) };
  });
  const out = one.A.head.slice();
  for (let i = 0; i < Math.max(one.A.body.length, one.B.body.length); i++) {
    ['A', 'B'].forEach((v) => { if (one[v].body[i] != null) out.push(`V:${v}`, one[v].body[i]); });
  }
  const key = recorderKey(duet);
  const res = { ...duet, abc: out.join('\n'), key, signs: SIGNS[key] || duet.signs,
    voices: { A: { ...duet.voices.A, range: one.A.range }, B: { ...duet.voices.B, range: one.B.range } } };
  duetCache.set(cacheKey, res);
  return res;
}
