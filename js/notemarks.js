// Griffe und Notennamen unter den Noten (seit 0.21.0, aus der Marktrecherche 05.12.2026: Anfänger-Apps wie
// tonestro schreiben Griffe zu den Noten). Eine Hilfe für den Anfang, die man wieder abschaltet.
// Die Beschriftung kommt als ABC-Anmerkung ("_…" = unter der Note) direkt vor jede Note – so verteilt abcjs
// den Platz selbst. Ziffern stehen untereinander wie in Trompetenschulen.

import { fingering, spellNote, usesSlide, gripShort, hasGrips, celloParts } from './notehelp.js';
import { isRecorder, isKeyed, keyParts } from './exercises.js';
import { inst } from './settings.js';

// Blockflöte (seit 0.71.0): Löcher als Säule wie in Flötenheften (Daumen, dann 1–7; ● zu, ○ offen, ◐ halb). Kleine Schrift
// (HOLES_FONT im Player), damit acht Punkte unter eine Notenzeile passen. Zahlenreihen gingen nicht: abcjs schiebt zu
// breite Beschriftungen eine Reihe tiefer, dann stünde die linke Hand in der Reihe der rechten.
const HOLES = (grip) => [...grip].map((c, k) => (k === 4 ? '\u00a0\\n' : '') + (c === '1' ? '●' : c === 'h' ? '◐' : '○')).join('\\n');   // Lücke zwischen den Händen (geschütztes Leerzeichen: eine leere Zeile misst der Browser falsch)
export const HOLES_FONT = 'Helvetica 8 bold';
// Querflöte und Saxofon (seit 0.96.0): Daumen bzw. „O“ für die Oktavklappe, sechs Klappen, darunter weitere Klappen in Kurzform
const KEYS = (grip) => {
  const k = keyParts(grip), wood = inst().wood;
  const dots = (from, list) => [0, 1, 2].map((i) => (from + i === 1 && list[0] === 'h' ? '◐' : list.includes(String(from + i)) ? '●' : '○')).join('\\n');
  // Querflöte: Daumen als Punkt; Klarinette dazu „Ü“ für die Überblasklappe; sonst die Klappe als Zeichen
  const top = wood === 'floete' ? [k.top ? '●' : '○'] : wood === 'klarinette' ? [k.top.includes('R') ? 'Ü' : '\u00a0', k.top.includes('D') ? '●' : '○'] : [k.top || '\u00a0'];
  return [...top, dots(1, k.left), '\u00a0', dots(4, k.right), k.extra.replace(/tiefes |hohes |\b[a-z](?=[A-Z])/g, '').replace(/ /g, '\\n')].filter(Boolean).join('\\n');
};
export const smallMarks = (mode) => (isRecorder() || isKeyed()) && (mode === 'griff' || mode === 'beide');
export const MARK_MODES = ['', 'griff', 'name', 'beide'];
export const MARK_LABEL = { '': 'aus', griff: 'Griffe', name: 'Namen', beide: 'Namen + Griffe' };

const noteCount = (tune) => {
  let n = 0;
  tune.lines.forEach((l) => (l.staff || []).forEach((st) => st.voices.forEach((v) => v.forEach((e) => {
    if (e.el_type === 'note' && !e.rest) n++;
  }))));
  return n;
};

/** ABC mit Beschriftung unter jeder Note. mode: 'griff' | 'name' | 'beide'. Klappt etwas nicht → ABC unverändert.
 *  shift: das ABC ist schon klingend umgeschrieben (Euphonium, seit 0.46.0) – Griff aus der B-Notation (Tonhöhe − shift). */
export function withNoteMarks(abc, mode, shift = 0) {
  const ABCJS = window.ABCJS;
  if (!mode || !ABCJS) return abc;
  if (!hasGrips()) mode = 'name';   // Klarinette (seit 0.39.0): nur Notennamen
  try {
    const tune = ABCJS.parseOnly(abc)[0];
    tune.setUpAudio({ chordsOff: true });   // nur Rechnung: notierte Tonhöhen
    const ins = [];
    const tiedFrom = new Map();
    tune.lines.forEach((line) => (line.staff || []).forEach((st) => st.voices.forEach((voice) => voice.forEach((e) => {
      if (e.el_type !== 'note' || e.rest || !e.pitches || !e.pitches.length) return;
      const p = e.pitches[0];
      const has = e.midiPitches && e.midiPitches.length;
      const midi = has ? e.midiPitches[0].pitch : tiedFrom.get(p.pitch);
      if (midi === undefined) return;
      tiedFrom.set(p.pitch, midi);
      if (!has || p.endTie) return;   // Ende eines Haltebogens: derselbe Ton, nichts Neues
      const grip = fingering(midi - shift);
      // Posaune: eine Zahl (Zugposition), Trompete: Ventile untereinander
      // Cello (seit 0.45.0): oben der Finger, darunter die Saite
      const cp = celloParts(grip);
      // Blockflöte (seit 0.71.0): Säule aus acht Löchern
      const g = !grip ? '–' : isRecorder() ? HOLES(grip) : isKeyed() ? KEYS(grip) : cp ? `${cp.finger}\\n${cp.string}` : usesSlide() ? gripShort(grip) : grip.split('-').join('\\n');
      const name = spellNote(p.pitch, midi).name;
      const text = mode === 'griff' ? g : mode === 'name' ? name : `${name}\\n${g}`;
      // abcjs zählt Leerraum vor der Note mit – die Anmerkung kommt direkt davor, sonst bricht der Balken
      let at = e.startChar;
      while (at < abc.length && /\s/.test(abc[at])) at++;
      ins.push({ at, text: `"_${text.replace(/"/g, '')}"` });
    }))));
    let out = abc;
    ins.sort((a, b) => b.at - a.at).forEach((x) => { out = out.slice(0, x.at) + x.text + out.slice(x.at); });
    const check = ABCJS.parseOnly(out)[0];
    return noteCount(check) === noteCount(tune) ? out : abc;
  } catch (e) {
    return abc;
  }
}
