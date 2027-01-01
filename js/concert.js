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
  return transposeAbc(abc, s, inst().clef || 'treble');   // Waldhorn (seit 0.88.0): Violinschlüssel, eine Quarte höher
}

/**
 * ABC um s Halbtöne umschreiben und clef setzen – auch für eine einzelne Duett-Stimme.
 * Akkorde bleiben, wie sie sind (dort schon passend transponiert), außer chords = true (Cello-Lieder, seit 0.48.0).
 */
export function transposeAbc(abc, s, clef, chords = false) {
  const ABCJS = window.ABCJS;
  // Akkorde vor strTranspose schützen (als Beschriftung „^§…“): sie sind schon transponiert
  const src = tidyMarks(abc);
  const prot = chords ? src : src.split('\n').map((line) => (/^([A-Za-z]:|%%)/.test(line) ? line
    : line.replace(/"([^"]*)"/g, (all, t) => (/^[\^_<>@]/.test(t) ? all : `"^§${t}"`)))).join('\n');
  const move = (abcIn, n) => fixAccidentals(abcIn, ABCJS.strTranspose(abcIn, ABCJS.renderAbc(document.createElement('div'), abcIn), n), n);
  // abcjs verliert bei mehr als zwei Oktaven eine davon (Tuba, -26; seit 0.88.0) → in zwei Schritten
  const out = s < -14 ? move(move(prot, s + 12), -12) : move(prot, s);
  return addClef(out.replace(/"\^§([^"]*)"/g, '"$1"').replace(/\uE021/g, '!'), clef);
}
// strTranspose bricht ab, wenn ein Zeichen !…! zwischen Akkord und Note steht, und hält ein „!“ in einer Beschriftung
// („Bumm!“) für den Anfang eines Zeichens (seit 0.92.0 beachtet): Zeichen vor den Akkord stellen, „!“ im Text ersetzen.
// Die Klammer in !crescendo(! ist dabei kein Bogen (seit 0.100.0): solange ersetzt
function tidyMarks(abc) {
  return abc.split('\n').map((line) => (/^([A-Za-z]:|%%)/.test(line) ? line
    : line.replace(/"[^"]*"/g, (t) => t.replace(/!/g, '\uE021')).replace(/!(crescendo|diminuendo)\(!/g, '!$1\uE022!').replace(/((?:"[^"]*")+\(*|\(+)((?:![^!"]*!)+)/g, '$2$1').replace(/\uE022/g, '('))).join('\n');
}

// ---------- Vorzeichen nach strTranspose nachprüfen (seit 0.73.0) ----------
// abcjs 6.7.3 merkt sich beim Umschreiben die Vorzeichen eines Takts nur je Buchstabe statt je Oktave und findet sie
// außerhalb von c bis h' gar nicht wieder: Aus „^D2 =D2“ (um -14) wird dort „^C,2 C,2“ – das Auflösungszeichen fehlt,
// der Ton wäre einen Halbton zu hoch. Beim Zeichnen und Abspielen gilt ein Vorzeichen in seiner Oktave bis zum
// Taktstrich. Deshalb: jeden Ton nachrechnen und nur dort das Vorzeichen setzen, wo die Tonhöhe sonst nicht stimmt.
const LETTER_STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const FIFTHS = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
const MODE = { mix: -1, dor: -2, m: -3, min: -3, aeo: -3, phr: -4, loc: -5, lyd: 1 };
const ACC = { '__': -2, _: -1, '=': 0, '^': 1, '^^': 2 };
const accText = (n) => Object.keys(ACC).find((k) => ACC[k] === n);

/** Vorzeichen einer Tonart aus dem K:-Text, z. B. „D“ → { F: 1, C: 1 } */
function keyAccs(txt) {
  const m = /^\s*([A-G])([#b]?)\s*([A-Za-z]*)/.exec(txt);
  const out = {};
  if (!m) return out;
  const n = FIFTHS[m[1]] + (m[2] === '#' ? 7 : m[2] ? -7 : 0) + (MODE[m[3].toLowerCase().slice(0, 3)] || 0);
  const order = n > 0 ? 'FCGDAEB' : 'BEADGCF';
  for (let i = 0; i < Math.min(7, Math.abs(n)); i++) out[order[i]] = Math.sign(n);
  return out;
}

/**
 * Alle Töne eines ABC der Reihe nach: visit({ at, len (Stelle und Länge des Vorzeichens im Text), base (MIDI des
 * Stammtons), acc (geltendes Vorzeichen) }). Gibt visit eine Zahl zurück, gilt sie ab hier als Vorzeichen.
 */
export function walkNotes(abc, visit) {
  const voices = new Map();
  let headKey = {}, cur = null, pos = 0;
  const voice = (id) => { if (!voices.has(id)) voices.set(id, { key: headKey, bar: {}, tie: null }); cur = voices.get(id); };
  const field = (f, txt) => {
    if (f === 'V') voice(txt.trim().split(/\s/)[0]);
    else if (f === 'K') { if (cur) cur.key = keyAccs(txt); else headKey = keyAccs(txt); }   // im Kopf: für alle Stimmen
  };
  abc.split('\n').forEach((line) => {
    const start = pos;
    pos += line.length + 1;
    const head = /^([A-Za-z]):(.*)$/.exec(line);
    if (head) { field(head[1], head[2]); return; }
    // Überspringen: Beschriftungen "…", Zeichen !…!, Kommentare. Felder [K:…] gelten, Taktstriche löschen die Vorzeichen.
    const re = /"[^"]*"|![^!]*!|%.*|\[([A-Za-z]):([^\]]*)\]|(\||::)|([_^=]*)([A-Ga-g])([,']*)[\d/]*(-?)/g;
    let m;
    while ((m = re.exec(line))) {
      if (m[1]) { field(m[1], m[2]); continue; }
      if (!m[3] && !m[5]) continue;
      if (!cur) voice('1');
      if (m[3]) { cur.bar = {}; continue; }
      const L = m[5].toUpperCase();
      const oct = (m[5] === L ? 5 : 6) + m[6].split("'").length - m[6].split(',').length;
      const base = oct * 12 + LETTER_STEP[L];
      // Ende eines Haltebogens: Ein Vorzeichen gilt in abcjs nur für diese Note (seit 0.73.1)
      const only = cur.tie === base;
      cur.tie = m[7] ? base : null;
      if (m[4] && !only) cur.bar[base] = ACC[m[4]] || 0;
      const acc = only && m[4] ? ACC[m[4]] || 0 : base in cur.bar ? cur.bar[base] : cur.key[L] || 0;
      const set = visit({ at: start + m.index, len: m[4].length, base, acc });
      if (set != null && !only) cur.bar[base] = set;
    }
  });
}

/** out = src, von abcjs um s Halbtöne umgeschrieben: falsche Töne berichtigen, sonst bleibt der Text Zeichen für Zeichen */
function fixAccidentals(src, out, s) {
  const want = [], fixes = [];
  walkNotes(src, (n) => { want.push(n.base + n.acc + s); });
  let i = 0;
  walkNotes(out, (n) => {
    const need = want[i++] - n.base;
    if (need === n.acc || !(Math.abs(need) <= 2)) return null;
    fixes.push({ ...n, txt: accText(need) });
    return need;
  });
  if (i !== want.length) return out;   // sollte nie vorkommen: abcjs tauscht nur Noten aus
  return fixes.reduceRight((abc, f) => abc.slice(0, f.at) + f.txt + abc.slice(f.at + f.len), out);
}

// Tonarten eine None (= einen Ganzton) tiefer, mit Vorzeichen – für shift -14 und -26 (Tuba)
const KEY_DOWN = {
  'C-Dur': 'B-Dur', 'F-Dur': 'Es-Dur', 'G-Dur': 'F-Dur', 'D-Dur': 'C-Dur', 'B-Dur': 'As-Dur', 'A-Dur': 'G-Dur',
  'Es-Dur': 'Des-Dur', 'As-Dur': 'Ges-Dur', 'Des-Dur': 'Ces-Dur', 'E-Dur': 'D-Dur', 'c-Moll': 'b-Moll', 'a-Moll': 'g-Moll', 'd-Moll': 'c-Moll', 'e-Moll': 'd-Moll', 'g-Moll': 'f-Moll', 'h-Moll': 'a-Moll',
};
// Waldhorn in F (seit 0.88.0, shift 5): eine Quarte höher
const KEY_HORN = {
  'C-Dur': 'F-Dur', 'F-Dur': 'B-Dur', 'G-Dur': 'C-Dur', 'D-Dur': 'G-Dur', 'B-Dur': 'Es-Dur', 'A-Dur': 'D-Dur', 'Es-Dur': 'As-Dur',
  'As-Dur': 'Des-Dur', 'Des-Dur': 'Ges-Dur', 'E-Dur': 'A-Dur', 'c-Moll': 'f-Moll', 'a-Moll': 'd-Moll', 'd-Moll': 'g-Moll', 'e-Moll': 'a-Moll', 'g-Moll': 'c-Moll', 'h-Moll': 'e-Moll',
};
// Altsaxofon in Es (seit 0.96.0, shift 7): eine Quinte höher
const KEY_ALTO = Object.fromEntries(Object.entries(KEY_HORN).map(([from, to]) => [to, from]));
// Querflöte (shift 10) hat dieselben Tonarten wie shift -14, das Tenorsaxofon (shift 12) dieselben wie die Trompete
const keyTable = () => ({ 5: KEY_HORN, 7: KEY_ALTO, 10: KEY_DOWN, 0: {} })[((instShift() % 12) + 12) % 12] || KEY_DOWN;
const SIGNS = {
  'A-Dur': '3 ♯ (fis, cis, gis)', 'e-Moll': '1 ♯ (fis)',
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
  const key = (m && keyTable()[m[1]]) || song.key;
  return { key, signs: SIGNS[key] || song.signs, range: shownRange(song.range) };
}
