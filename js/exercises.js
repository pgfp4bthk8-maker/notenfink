// Erzeugte Übungen mit Lernpfad (seit 0.8.0, am 03.12.2026 mit dem Nutzer festgelegt).
//
// - Der Lernpfad hat Stufen. Jede Stufe bringt genau EINE neue Sache (Ton, Rhythmus, Taktart oder Tonart)
//   und erklärt sie kindgerecht mit einem kleinen Notenbeispiel.
// - Vier Übungsarten je Stufe: Vom Blatt, Rhythmus, Tonleiter, Lange Töne & Bindungen. Sie üben vor allem
//   das Neue der Stufe und wiederholen dabei alles, was vorher kam.
// - Die Noten werden aus Zufallszahlen erzeugt (gleicher Startwert = gleiche Noten). Alles selbst geschrieben,
//   keine Noten aus Büchern (CLAUDE.md, Regel 1). Notiert für die B-Trompete, wie im Heft.
//
// Tonhöhen intern als Stufen-Index i: 0 = c', 1 = d', … 7 = c'', -1 = h, -3 = g. Die Tonart entscheidet,
// ob daraus z. B. b oder fis wird (Vorzeichen in K:). Längen in Sechzehnteln (L:1/16): 4 = Viertel, 16 = Ganze.

import { rawNoteName, noteName } from './pitch.js';
import { inst, instShift, germanFingers, boehmFingers } from './settings.js';

const LETTERS = 'CDEFGAB';
const STEP = [0, 2, 4, 5, 7, 9, 11];
const mod7 = (i) => ((i % 7) + 7) % 7;
const oct = (i) => Math.floor(i / 7);

// Tonarten: acc = Vorzeichen je Buchstabe (Index in LETTERS), tonic = Grundton-Buchstabe
export const KEYS = {
  C: { name: 'C-Dur', abc: 'C', acc: {}, signs: 'keine', tonic: 0 },
  F: { name: 'F-Dur', abc: 'F', acc: { 6: -1 }, signs: '1 ♭ (b)', tonic: 3 },
  G: { name: 'G-Dur', abc: 'G', acc: { 3: 1 }, signs: '1 ♯ (fis)', tonic: 4 },
  Bb: { name: 'B-Dur', abc: 'Bb', acc: { 6: -1, 2: -1 }, signs: '2 ♭ (b, es)', tonic: 6 },
  D: { name: 'D-Dur', abc: 'D', acc: { 3: 1, 0: 1 }, signs: '2 ♯ (fis, cis)', tonic: 1 },
  // a-Moll (seit 0.53.0, Gitarren-Lernpfad): gleiche Töne wie C-Dur, Grundton a
  Am: { name: 'a-Moll', abc: 'Am', acc: {}, signs: 'keine', tonic: 5 },
};

export const midiOf = (i, key) => 60 + 12 * oct(i) + STEP[mod7(i)] + (KEYS[key].acc[mod7(i)] || 0);

// ABC-Name eines Stufen-Index (ohne Vorzeichen – die stehen in K:): 0 → C, 7 → c, 14 → c', -3 → G,
export function abcName(i) {
  const o = oct(i), L = LETTERS[mod7(i)];
  if (o === 0) return L;
  if (o > 0) return L.toLowerCase() + "'".repeat(o - 1);
  return L + ','.repeat(-o);
}

// ABC-Name eines MIDI-Tons mit eigenem Vorzeichen (für K:C), z. B. 70 → _B, 66 → ^F
const PC_ABC = [['C', ''], ['C', '^'], ['D', ''], ['E', '_'], ['E', ''], ['F', ''], ['F', '^'], ['G', ''], ['A', '_'], ['A', ''], ['B', '_'], ['B', '']];
export function abcMidi(m) {
  const [L, acc] = PC_ABC[((m % 12) + 12) % 12];
  const o = Math.floor(m / 12) - 5;
  const name = o === 0 ? L : o > 0 ? L.toLowerCase() + "'".repeat(o - 1) : L + ','.repeat(-o);
  return acc + name;
}

// Griffe der B-Trompete (notierte Töne, Standardgriff). 0 = offen.
export const GRIFF = {
  54: '1-2-3', 55: '1-3', 56: '2-3', 57: '1-2', 58: '1', 59: '2', 60: '0', 61: '1-2-3', 62: '1-3', 63: '2-3',
  64: '1-2', 65: '1', 66: '2', 67: '0', 68: '2-3', 69: '1-2', 70: '1', 71: '2', 72: '0', 73: '1-2', 74: '1',
  75: '2', 76: '0',
};
// Griffe oberhalb der Tabelle (die Übungen brauchen sie nicht), bis c''' wie die Klaviatur im Editor
const HIGH = { 77: '1', 78: '2', 79: '0', 80: '2-3', 81: '1-2', 82: '1', 83: '2', 84: '0' };
// Waldhorn in F mit drei Ventilen (seit 0.88.0), Standardgriffe nach der NOTIERTEN Tonhöhe des Horns (c' = 60). Das Horn spielt
// eine Oktave höher in seiner Naturtonreihe als die Trompete, deshalb liegen dort mehr Töne offen und die Griffe sind andere.
const HORN_NOTIERT = {
  53: '1', 54: '2', 55: '0', 56: '2-3', 57: '1-2', 58: '1', 59: '2', 60: '0', 61: '1-2', 62: '1', 63: '2', 64: '0', 65: '1', 66: '2',
  67: '0', 68: '2-3', 69: '1-2', 70: '1', 71: '2', 72: '0', 73: '1-2', 74: '1', 75: '2', 76: '0', 77: '1', 78: '2', 79: '0', 80: '2-3',
  81: '1-2', 82: '1', 83: '2', 84: '0',
};
/** Ventilgriff eines Tons in B-Notation (wie alles intern); beim Waldhorn aus der eigenen Tabelle, eine Quarte höher gelesen */
export const valveGrip = (m) => (inst().horn ? HORN_NOTIERT[m + instShift()] : GRIFF[m] || HIGH[m]) || '';
// Posaune in B (seit 0.38.0): gleiche Naturtonreihe wie die B-Trompete, deshalb ergibt sich die Zugposition
// direkt aus dem Trompetengriff (notiert gleich): Ventile 0 / 2 / 1 / 1-2 / 2-3 / 1-3 / 1-2-3 = Zug 1 … 7.
// Nur die übliche Position, keine Wechselpositionen (Nutzer-Entscheidung 09.12.2026).
export const ZUG = { '0': 1, '2': 2, '1': 3, '1-2': 4, '2-3': 5, '1-3': 6, '1-2-3': 7 };
export const usesSlide = () => inst().grip === 'zug';
// Klarinette (seit 0.39.0): keine Griffe, nur Notennamen. Jagdhorn (seit 0.43.0): keine Ventile, alles „offen“.
export const hasGrips = () => inst().grip !== 'keine' && !inst().voice && inst().grip !== 'natur';
// Klarinette, seit 0.96.0 auch Querflöte und Saxofon: Texte ohne Lippen/Brummen
export const isReed = () => inst().grip === 'keine' || isKeyed();
export const isKeyed = () => inst().grip === 'klappen';   // Querflöte, Saxofon (seit 0.96.0): Griffe mit Klappen, Tabelle unten
export const isNatural = () => !!inst().natural;          // Jagdhorn: nur Naturtöne, eigener Lernpfad
export const isCello = () => inst().grip === 'saite';      // Cello (seit 0.45.0): Saite + Finger, Bassschlüssel, eigener Lernpfad
export const isGuitar = () => inst().grip === 'gitarre';   // Gitarre (seit 0.53.0): Saite + Bund, eigener Lernpfad, gezupft
export const isSteel = () => !!inst().steel;   // Western-Gitarre (seit 0.87.0): Stahlsaiten und Plektrum, sonst wie die Gitarre

export const isRecorder = () => inst().grip === 'floete';  // Blockflöte (seit 0.71.0): Löcher, eigener Lernpfad

export const isVoice = () => !!inst().voice;               // Gesang (seit 0.81.0): keine Griffe, jede Oktave zählt, eigener Lernpfad

// Querflöte und Saxofon (seit 0.96.0): übliche Griffe nach der NOTIERTEN Tonhöhe (c' = 60). Griff als Text 'oben|links|rechts|dazu':
// oben = 'D' Daumen (Flöte) bzw. 'O' Oktavklappe (Saxofon), links Finger 1–3, rechts Finger 4–6, dazu = weitere Klappen.
// Zweite Oktave wie die erste; einzelne Töne der Flöte (d'', es'', d''' …) weichen ab. Am 01.01.2027 stichprobenweise
// mit dem Woodwind Fingering Guide verglichen (d''/es''/c'''/d'''/es''' der Flöte, d''–e'' des Saxofons).
const QUERFLOETE = {
  60: 'D|123|456|tiefes C', 61: 'D|123|456|tiefes Cis', 62: 'D|123|456|', 63: 'D|123|456|Es', 64: 'D|123|45|Es', 65: 'D|123|4|Es', 66: 'D|123|6|Es',
  67: 'D|123||Es', 68: 'D|123||Gis Es', 69: 'D|12||Es', 70: 'D|1|4|Es', 71: 'D|1||Es', 72: '|1||Es', 73: '|||Es', 74: 'D|23|456|', 75: 'D|23|456|Es',
  84: '|1||Es', 85: '|||Es', 86: 'D|23||Es', 87: 'D|123|456|Gis Es', 88: 'D|12|45|Es', 89: 'D|13|4|Es',
};
for (let m = 76; m <= 83; m++) QUERFLOETE[m] = QUERFLOETE[m - 12];
const SAXOFON = {
  58: '|123|456|tiefes B', 59: '|123|456|tiefes H', 60: '|123|456|tiefes C', 61: '|123|456|tiefes C Cis', 62: '|123|456|', 63: '|123|456|Es', 64: '|123|45|',
  65: '|123|4|', 66: '|123|5|', 67: '|123||', 68: '|123||Gis', 69: '|12||', 70: '|1||B', 71: '|1||', 72: '|2||', 73: '|||',
  84: 'O|2||', 85: 'O|||', 86: 'O|||hohes D', 87: 'O|||hohes D Es', 88: 'O|||hohes D Es E',
};
for (let m = 74; m <= 83; m++) SAXOFON[m] = `O${SAXOFON[m - 12]}`;
// Klarinette, Oboe, Fagott (seit 0.103.0): verglichen am 01.01.2027 mit dem Woodwind Fingering Guide (je Ton der zuerst genannte
// Griff, ohne Nebengriffe; Fagott Heckel-System). 'h' statt einer Zahl = Loch halb zu, weitere Klappen als Kennung aus KEY_NAMES.
// Klarinette: D Daumenloch, R Überblasklappe. Deutsches System als Grundform, KLARINETTE_BOEHM nur mit den Abweichungen.
const KLARINETTE = {
  52: 'D|123|456|E', 53: 'D|123|456|F', 54: 'D|123|456|Fis', 55: 'D|123|456|', 56: 'D|123|456|As', 57: 'D|123|45|', 58: 'D|123|45|sB', 59: 'D|123|4|',
  60: 'D|123||', 61: 'D|123||Cis', 62: 'D|12||', 63: 'D|12||Es', 64: 'D|1||', 65: 'D|1||sF', 66: 'D|||', 67: '|||', 68: '|||Gis', 69: '|||A', 70: 'R|||A',
};
for (let m = 71; m <= 83; m++) KLARINETTE[m] = KLARINETTE[m - 19].replace(/^D/, 'DR');   // überblasen: eine Duodezime höher
KLARINETTE[84] = 'DR|2||';
const KLARINETTE_BOEHM = { 58: 'D|123|4|', 59: 'D|123|5|', 65: 'D|||', 66: '|1||', 77: 'DR|123|4|', 78: 'DR|123|5|', 84: 'DR|||' };
const OBOE = {
  58: '|123|456|B C', 59: '|123|456|H C', 60: '|123|456|C', 61: '|123|456|Cis', 62: '|123|456|', 63: '|123|456|Es', 64: '|123|45|', 65: '|123|45|F', 66: '|123|4|', 67: '|123||', 68: '|123||Gis',
  69: '|12||', 70: '|12|4|', 71: '|1||', 72: '|1|4|', 73: '|h23|456|Cis', 74: '|h23|456|', 75: '|h23|456|Es', 85: '|23|4|C', 86: '|h23||C',
};
for (let m = 76; m <= 84; m++) OBOE[m] = `${m < 81 ? 'I' : 'II'}${OBOE[m - 12]}`;
const FAGOTT = {
  34: '|123|456|lB E F', 35: '|123|456|lH E F', 36: '|123|456|lC E F', 37: '|123|456|lC Cis E F', 38: '|123|456|lD E F', 39: '|123|456|lD Es E F', 40: 'P|123|456|E F', 41: 'P|123|456|F',
  42: 'P|123|456|rFis F', 43: 'P|123|456|', 44: 'P|123|456|As', 45: 'P|123|45|', 46: 'P|123|45|rB', 47: 'P|123|4|', 48: 'P|123||', 49: 'P|123||lD lCis', 50: 'P|12||', 51: 'P|13||', 52: 'P|1||', 53: 'P|||',
  54: 'P|h23|456|rFis F', 55: 'P|h23|456|Es', 56: 'P|h23|456|As', 57: '|123|45|', 58: '|123|45|rB', 59: '|123|4|', 60: '|123||', 61: '|123||lD lCis', 62: '|12||', 63: '|12|456|', 64: '|13|456|Es',
  65: '|13|45|Es', 66: '|23|45|Es rB', 67: 'P|h23|4|Es F',
};
// Was links neben den sechs Fingern gedrückt wird, in Worten
export const KEY_TOPS = { floete: [['D', 'Daumen']], sax: [['O', 'Oktavklappe']], klarinette: [['D', 'Daumen'], ['R', 'Überblasklappe']], oboe: [['I', '1. Oktavklappe'], ['II', '2. Oktavklappe']], fagott: [['P', 'Pianoklappe']] };
const KEY_NAMES = {
  klarinette: { E: 'Klappe E/H', F: 'Klappe F/C', Fis: 'Klappe Fis/Cis', As: 'Klappe As/Es', Cis: 'Klappe Cis/Gis', Es: 'Klappe Es/B', sF: 'Klappe F/C rechts an der Seite', sB: 'Klappe B/F neben den rechten Ringen', Gis: 'Klappe Gis', A: 'Klappe A' },
  fagott: { lB: 'linker Daumen B', lH: 'linker Daumen H', lC: 'linker Daumen C', lD: 'linker Daumen D', lCis: 'linker Daumen Cis', E: 'rechter Daumen E', rB: 'rechter Daumen B', rFis: 'rechter Daumen Fis',
    F: 'rechter kleiner Finger F', As: 'rechter kleiner Finger As', Es: 'linker kleiner Finger Es', Cis: 'linker kleiner Finger Cis' },
};
/** Weitere Klappen in Worten (leer bei Querflöte, Saxofon und Oboe: dort steht der Name schon im Griff) */
export const keyNames = (extra) => { const n = KEY_NAMES[inst().wood]; return n && extra ? extra.split(' ').map((x) => n[x] || x) : []; };
const WOOD_GRIPS = { floete: QUERFLOETE, sax: SAXOFON, oboe: OBOE, fagott: FAGOTT, klarinette: KLARINETTE };
/** Griff eines Tons in B-Notation für Instrumente mit Klappen, oder null */
export const keyGrip = (m) => (inst().wood === 'klarinette' && boehmFingers() && KLARINETTE_BOEHM[m]) || WOOD_GRIPS[inst().wood][m + instShift()] || null;
/** Griff zerlegen: { top: '' | 'D' | 'DR' …, left: '123' oder 'h23' (h = halb), right: '45', extra: 'Es' } */
export function keyParts(grip) {
  const m = /^([DORIP]*)\|([\dh]*)\|(\d*)\|(.*)$/.exec(grip || '');
  return m ? { top: m[1], left: m[2], right: m[3], extra: m[4] } : null;
}
// Kurz über den Noten: „D 1 4“ (ohne die Es-Klappe der Flöte, die fast immer dabei ist), „O 123 45“, „offen“
const keyShort = (grip) => {
  const k = keyParts(grip);
  if (!k) return '';
  return [k.top, k.left.replace('h', '½'), k.right, inst().wood !== 'floete' && k.extra.replace(/\b[a-z](?=[A-Z])/g, '')].filter(Boolean).join(' ') || 'offen';
};

// Sopranblockflöte (seit 0.71.0): Griff als acht Zeichen – Daumenloch, dann Loch 1 bis 7. 1 = zu, 0 = offen, h = halb
// (Daumen: kleiner Spalt offen; Loch 6 und 7: nur eins der beiden kleinen Löcher zu). Notierte Töne c' bis d'''.
// Verglichen am 27.12.2026 mit den Tabellen von Yamaha (barock und deutsch) und dem Woodwind Fingering Guide.
// cis''' fehlt bewusst (sehr schwer, je nach Flöte anders).
const FLOETE = {
  60: '11111111', 61: '1111111h', 62: '11111110', 63: '111111h0', 64: '11111100', 65: '11111011', 66: '11110110',
  67: '11110000', 68: '111011h0', 69: '11100000', 70: '11011000', 71: '11000000', 72: '10100000', 73: '01100000',
  74: '00100000', 75: '00111110', 76: 'h1111100', 77: 'h1111010', 78: 'h1110100', 79: 'h1110000', 80: 'h1101000',
  81: 'h1100000', 82: 'h1101110', 83: 'h1101100', 84: 'h1001100', 86: 'h1011010',
};
// Deutsche Griffweise: nur diese Töne sind anders
const FLOETE_DE = { 65: '11111000', 66: '11110111', 77: 'h1111000', 78: 'h1110101', 80: 'h1110111' };
export const recorderGrip = (m) => (germanFingers() && FLOETE_DE[m]) || FLOETE[m] || null;
/** Griff kurz: „0 123 45“ (0 = Daumen), halbe Löcher mit ½ */
export function recorderShort(grip) {
  if (!/^[01h]{8}$/.test(grip || '')) return '';
  const part = (a, b) => [...grip].slice(a, b).map((c, k) => (c === '1' ? String(a + k) : c === 'h' ? `½${a + k}` : '')).join('');
  return [part(0, 1), part(1, 4), part(4, 8)].filter(Boolean).join(' ');
}

// Cello (seit 0.45.0, Test): Griffe in der 1. Lage. Leere Saiten (klingend = notiert) von hoch nach tief.
// Abstand zur leeren Saite in Halbtönen → Finger: 0 leer, 2 → 1, 3 → 2, 4 → 3, 5 → 4 („enge Griffart“).
// 1 = 1. Finger zurückgesetzt (z. B. b auf der A-Saite), 6 = 4. Finger erweitert (z. B. fis auf der C-Saite).
// Griff als Text 'D-1' (Saite-Finger), Zusätze 'z' (zurück) und 'w' (weit/erweitert): 'A-1z', 'C-4w'.
export const CELLO_STRINGS = [['A', 57], ['D', 50], ['G', 43], ['C', 36]];
const CELLO_FINGER = ['0', '1z', '1', '2', '3', '4', '4w'];
export function celloOffset(m) {
  for (const [, open] of CELLO_STRINGS) if (m >= open) return m - open <= 6 ? m - open : null;
  return null;
}
export function celloGrip(m) {
  for (const [name, open] of CELLO_STRINGS) if (m >= open) return m - open <= 6 ? `${name}-${CELLO_FINGER[m - open]}` : null;
  return null;
}
// Gitarre (seit 0.53.0, Test): 1. Lage, notierte Töne (klingen eine Oktave tiefer). Leere Saiten von hoch nach tief:
// e (1. Saite, notiert e''), H, G, D, A, E (6. Saite, notiert e). Bund = Abstand zur leeren Saite in Halbtönen, in der
// 1. Lage greift Finger n den n. Bund. Jeder Ton auf der höchsten Saite, auf der er geht (kleinster Bund, 0–4).
// Griff als Text 'H-1' (Saite-Bund); die hohe e-Saite klein, die tiefe E-Saite groß geschrieben.
export const GUITAR_STRINGS = [['e', 76], ['H', 71], ['G', 67], ['D', 62], ['A', 57], ['E', 52]];
export function guitarFret(m) {
  for (const [, open] of GUITAR_STRINGS) if (m >= open) return m - open <= 4 ? m - open : null;
  return null;
}
export function guitarGrip(m) {
  for (const [name, open] of GUITAR_STRINGS) if (m >= open) return m - open <= 4 ? `${name}-${m - open}` : null;
  return null;
}
/** Leere Saiten des Instruments (Cello oder Gitarre), von hoch nach tief: [[Name, MIDI notiert], …] */
export const openStrings = () => (isGuitar() ? GUITAR_STRINGS : CELLO_STRINGS);
/** Griff eines notierten Tons fürs Instrument des Profils (Trompete/Posaune: Ventile, Cello: Saite-Finger, Gitarre: Saite-Bund) oder '' */
export const gripOf = (m) => (!hasGrips() ? '' : isCello() ? celloGrip(m) || '' : isGuitar() ? guitarGrip(m) || '' : isRecorder() ? recorderGrip(m) || '' : isKeyed() ? keyGrip(m) || '' : valveGrip(m));
/** ABC mit Bassschlüssel, wenn das Instrument ihn braucht (Cello): an jede K:-Zeile ohne eigenen Schlüssel.
 *  Euphonium/Posaune im Bassschlüssel (seit 0.46.0): nichts – deren ABC bleibt in B-Notation, bis showAbc (concert.js) umschreibt. */
export function withClef(abc) {
  const c = inst().clef;
  if (!c || !abc || instShift()) return abc;
  return abc.replace(/^(K:[^\n%]*?)(\s*)$/gm, (all, k, sp) => (/clef=/.test(k) ? all : `${k} clef=${c}${sp}`));
}
/** Griff kurz, z. B. über/unter den Noten: Trompete „1-3“, Posaune „6“, Klarinette leer */
export const gripShort = (grip) => (!grip || !hasGrips() ? '' : isRecorder() ? recorderShort(grip) : isKeyed() ? keyShort(grip) : usesSlide() ? String(ZUG[grip] || '')
  : isCello() || isGuitar() ? grip.replace(/^([A-Za-z])-(\d)[zw]?$/, '$2 $1') : grip);
/** Text je nach Instrument: Trompete / Posaune (Zugpositionen) / Klarinette (ohne Griffe) / Jagdhorn (Naturtöne) / Cello */
export const byGrip = (trumpet, slide, none, natur, cello) => (isCello() ? (cello != null ? cello : trumpet)
  : isNatural() ? (natur != null ? natur : trumpet)
  : isReed() && none != null ? none : usesSlide() && slide != null ? slide : trumpet);

// Naturtöne je Griff (für Lippenbindungen: gleicher Griff, nur Lippen und Luft ändern sich)
const HARMONICS = {
  '0': [60, 67, 72, 76], '2': [59, 66, 71, 75], '1': [58, 65, 70, 74], '1-2': [57, 64, 69, 73],
  '2-3': [56, 63, 68], '1-3': [55, 62, 67, 71], '1-2-3': [54, 61, 66, 70],
};

// Waldhorn (seit 0.88.0): Naturtöne 3, 4, 5, 6, 8 (notiert g c' e' g' c'') je Griff, in B-Notation (-5)
const HORN_HARMONICS = Object.fromEntries([['0', 0], ['2', 1], ['1', 2], ['1-2', 3], ['2-3', 4]].map(([g, down]) => [g, [55, 60, 64, 67, 72, 76, 79].map((m) => m - down - 5)]));
const harmonics = () => (inst().horn ? HORN_HARMONICS : HARMONICS);

// Rhythmus-Bausteine. d = Längen (negativ = Pause), b = Schläge, st = ab welcher Stufe, k = 's' (4/4, 3/4) oder 'c' (6/8)
// jst = Stufe im Jagdhorn-Pfad, cst = Stufe im Cello-Pfad (99 = dort noch nicht)
// w = Grundgewicht beim Auswürfeln
const CELLS = [
  { id: 'q', cst: 1, jst: 1, d: [4], b: 1, st: 1, k: 's', w: 3 },
  { id: 'h', cst: 1, jst: 1, d: [8], b: 2, st: 1, k: 's', w: 1.5 },
  { id: 'w', cst: 1, jst: 1, d: [16], b: 4, st: 1, k: 's', w: 0.4 },
  { id: 'qr', cst: 3, jst: 2, d: [-4], b: 1, st: 2, k: 's', w: 0.7 },
  { id: 'hr', cst: 3, jst: 2, d: [-8], b: 2, st: 2, k: 's', w: 0.35 },
  { id: 'ee', cst: 7, jst: 4, d: [2, 2], b: 1, st: 4, k: 's', w: 2.5 },
  { id: 'dh', cst: 9, jst: 5, d: [12], b: 3, st: 5, k: 's', w: 1 },
  { id: 'dqe', cst: 12, jst: 7, d: [6, 2], b: 2, st: 8, k: 's', w: 1.5 },
  { id: 'ssss', cst: 99, jst: 10, d: [1, 1, 1, 1], b: 1, st: 11, k: 's', w: 1 },
  { id: 'ess', cst: 99, jst: 10, d: [2, 1, 1], b: 1, st: 11, k: 's', w: 1 },
  { id: 'sse', cst: 99, jst: 10, d: [1, 1, 2], b: 1, st: 11, k: 's', w: 1 },
  { id: 'cdq', cst: 99, jst: 8, d: [6], b: 1, st: 13, k: 'c', w: 2 },
  { id: 'cqe', cst: 99, jst: 8, d: [4, 2], b: 1, st: 13, k: 'c', w: 2.5 },
  { id: 'ceee', cst: 99, jst: 8, d: [2, 2, 2], b: 1, st: 13, k: 'c', w: 2 },
  { id: 'cdqr', cst: 99, jst: 8, d: [-6], b: 1, st: 13, k: 'c', w: 0.6 },
  { id: 'cdh', cst: 99, jst: 8, d: [12], b: 2, st: 13, k: 'c', w: 0.6 },
];
const FINAL = { '4/4': [16], '3/4': [12], '6/8': [12] };

// Der Lernpfad. range = Tonumfang als Stufen-Index (nur angeben, wenn er sich ändert), keys/meters = neu ab hier.
// explain = Erklärung für das Kind, example = kleines Notenbeispiel (ABC-Körper, L:1/16).
const BRASS_STAGES = [
  { title: 'Ganze, Halbe und Viertel', range: [0, 4], keys: ['C'], meters: ['4/4'],
    explain: ['Eine Viertelnote dauert einen Schlag – so lange, wie der Ball von einer Zahl zur nächsten springt.',
      'Eine Halbe (hohler Kopf mit Hals) dauert zwei Schläge, eine Ganze (hohler Kopf ohne Hals) vier.',
      'Die Töne: c\' d\' e\' f\' g\'. Griffe: c\' 0 · d\' 1-3 · e\' 1-2 · f\' 1 · g\' 0.'],
    example: { m: '4/4', k: 'C', abc: 'C16 | E8 G8 | C4 D4 E4 F4 | G16 |]' } },
  { title: 'Pausen',
    explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag.',
      'Die halbe Pause sitzt wie ein kleiner Hut auf der mittleren Linie und dauert zwei Schläge.',
      'In der Pause schnell einatmen – und im Kopf weiterzählen!'],
    example: { m: '4/4', k: 'C', abc: 'C4 z4 E4 z4 | G8 z8 | E4 z4 C8 |]' } },
  { title: 'Tiefe Töne: h, a und g', range: [-3, 4],
    explain: ['Unter dem c\' geht es weiter nach unten: h, a und g.',
      'Griffe: h 2 · a 1-2 · g 1-3.',
      'Für tiefe Töne: Lippen locker lassen, Mund etwas weiter öffnen und warme Luft blasen.'],
    example: { m: '4/4', k: 'C', abc: 'C4 B,4 A,4 G,4 | A,4 B,4 C8 |]' } },
  { title: 'Achtelnoten',
    explain: ['Eine Achtelnote dauert einen halben Schlag. Zwei Achtel sind mit einem Balken verbunden und passen zusammen in einen Schlag.',
      'Zählen: „1 und 2 und 3 und 4 und“ – die erste Achtel auf der Zahl, die zweite auf dem „und“.'],
    example: { m: '4/4', k: 'C', abc: 'C2D2 E2F2 G4 G4 | E2E2 D2D2 C8 |]' } },
  { title: '3/4-Takt', meters: ['3/4'],
    explain: ['Im 3/4-Takt hat jeder Takt nur drei Schläge – wie beim Walzer: EINS zwei drei.',
      'Die punktierte Halbe (Halbe mit Punkt) dauert drei Schläge, also einen ganzen 3/4-Takt.'],
    example: { m: '3/4', k: 'C', abc: 'C4 E4 G4 | G12 | E4 D4 C4 | C12 |]' } },
  { title: 'Hohe Töne: a\' und h\'', range: [-3, 6],
    explain: ['Über dem g\' kommen a\' (Griff 1-2) und h\' (Griff 2, auf der mittleren Linie).',
      'Für hohe Töne: Luft schneller blasen und die Mundwinkel fest halten – nicht stärker aufs Mundstück drücken!'],
    example: { m: '4/4', k: 'C', abc: 'G4 A4 B4 A4 | G4 A4 B8 | G16 |]' } },
  { title: 'Das b: F-Dur', keys: ['F'],
    explain: ['Steht am Anfang jeder Zeile ein ♭ auf der mittleren Linie, wird jedes h zum b – einen Halbton tiefer.',
      'Das b\' greift man mit 1, das tiefe b auch mit 1. Diese Tonart heißt F-Dur.',
      'Das Vorzeichen gilt für das ganze Stück, auch wenn es nicht bei jeder Note steht.'],
    example: { m: '4/4', k: 'F', abc: 'F4 G4 A4 B4 | A4 G4 F8 |]' } },
  { title: 'Punktierte Viertel',
    explain: ['Ein Punkt hinter einer Note macht sie um die Hälfte länger.',
      'Eine punktierte Viertel dauert anderthalb Schläge. Danach kommt meist eine Achtel – zusammen zwei Schläge.',
      'Zählen: „1 (und) 2 und“ – lang … kurz.'],
    example: { m: '4/4', k: 'C', abc: 'C6D2 E4 C4 | E6F2 G8 |]' } },
  { title: 'Das Kreuz: G-Dur', keys: ['G'],
    explain: ['Steht am Anfang ein ♯ auf der obersten Linie, wird jedes f zum fis – einen Halbton höher.',
      'Das fis\' greift man mit 2. Diese Tonart heißt G-Dur.'],
    example: { m: '4/4', k: 'G', abc: 'D4 E4 F4 G4 | F4 E4 D8 | G16 |]' } },
  { title: 'Das hohe c\'\'', range: [-3, 7],
    explain: ['Das c\'\' liegt im dritten Zwischenraum, eine Oktave über dem c\'.',
      'Griff 0 (offen) – wie c\' und g\'. Nur Luft und Lippen entscheiden, welcher Ton kommt.'],
    example: { m: '4/4', k: 'C', abc: 'G4 A4 B4 c4 | c16 |]' } },
  { title: 'Sechzehntel',
    explain: ['Eine Sechzehntel dauert einen Viertel-Schlag. Vier Sechzehntel mit zwei Balken passen in einen Schlag.',
      'Zählen: „1 e und e“. Auch gemischt: eine Achtel und zwei Sechzehntel („1 und e“).',
      'Locker bleiben und die Zunge leicht stoßen: „ta ta ta ta“.'],
    example: { m: '4/4', k: 'C', abc: 'C4 CDEF G4 G4 | E2DC D4 C8 |]' } },
  { title: 'Das d\'\'', range: [-3, 8],
    explain: ['Das d\'\' sitzt auf der vierten Linie. Griff 1.',
      'Je höher, desto wichtiger: viel Luft, schnelle Luft, Mundwinkel fest.'],
    example: { m: '4/4', k: 'C', abc: 'B4 c4 d4 c4 | B16 |]' } },
  { title: '6/8-Takt', meters: ['6/8'],
    explain: ['Im 6/8-Takt hat ein Takt sechs Achtel. Man fühlt aber zwei große Schläge: EINS zwei drei VIER fünf sechs.',
      'Der Ball springt hier zweimal pro Takt – jeder Sprung ist eine punktierte Viertel.'],
    example: { m: '6/8', k: 'C', abc: 'C4D2 E4F2 | G6 G6 | E4D2 C4D2 | C12 |]' } },
  { title: 'Zwei b: B-Dur', keys: ['Bb'],
    explain: ['Zwei ♭ am Anfang: Jedes h wird zum b, jedes e wird zum es.',
      'Das es\' greift man mit 2-3. Diese Tonart heißt B-Dur.'],
    example: { m: '4/4', k: 'Bb', abc: 'B,4 C4 D4 E4 | F4 E4 D4 C4 | B,16 |]' } },
  { title: 'Zwei Kreuze: D-Dur', keys: ['D'],
    explain: ['Zwei ♯ am Anfang: Jedes f wird zum fis, jedes c wird zum cis.',
      'Griffe: cis\' 1-2-3 · cis\'\' 1-2. Diese Tonart heißt D-Dur.'],
    example: { m: '4/4', k: 'D', abc: 'D4 E4 F4 G4 | A4 B4 c4 d4 | d16 |]' } },
  { title: 'Das e\'\'', range: [-3, 9],
    explain: ['Das e\'\' liegt im vierten Zwischenraum, ganz oben im Notensystem. Griff 0 (offen).',
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und die Lippen ausschütteln.'],
    example: { m: '4/4', k: 'C', abc: 'c4 d4 e4 d4 | c16 |]' } },
];

// Jagdhorn in B (Fürst-Pless-Horn, seit 0.43.0): eigener Lernpfad nur mit Naturtönen. Ohne Ventile entscheiden
// allein Lippen und Luft, welcher Ton kommt. Notiert c' g' c'' e'' g'' (Stufen-Index 0, 4, 7, 9, 11), immer K:C.
export const NATURAL = [0, 4, 7, 9, 11];
const JAGD_STAGES = [
  { title: 'Die ersten Naturtöne: c\' und g\'', range: [0, 4], keys: ['C'], meters: ['4/4'],
    explain: ['Das Jagdhorn hat keine Ventile. Welcher Ton kommt, entscheiden nur Lippen und Luft – das nennt man Naturtöne.',
      'Die ersten zwei: das tiefe c\' (unter den Notenlinien, mit Hilfslinie) und das g\' (auf der zweiten Linie). Für das g\' die Lippen etwas fester und die Luft schneller.',
      'Eine Viertel dauert einen Schlag, eine Halbe zwei, eine Ganze vier.'],
    example: { m: '4/4', k: 'C', abc: 'C16 | G16 | C8 G8 | C4 G4 G8 | C16 |]' } },
  { title: 'Pausen',
    explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag, die halbe Pause (der kleine Hut) zwei.',
      'In der Pause schnell einatmen – und im Kopf weiterzählen!'],
    example: { m: '4/4', k: 'C', abc: 'C4 z4 G4 z4 | G8 z8 | C4 z4 C8 |]' } },
  { title: 'Das c\'\'', range: [0, 7],
    explain: ['Über dem g\' kommt der nächste Naturton: das c\'\' im dritten Zwischenraum, eine Oktave über dem tiefen c\'.',
      'Luft schneller blasen und die Mundwinkel fest halten – nicht stärker aufs Mundstück drücken!'],
    example: { m: '4/4', k: 'C', abc: 'G8 c8 | c4 G4 c8 | G4 C4 C8 |]' } },
  { title: 'Achtelnoten',
    explain: ['Eine Achtelnote dauert einen halben Schlag. Zwei Achtel mit einem Balken passen zusammen in einen Schlag.',
      'Zählen: „1 und 2 und 3 und 4 und“. Die Zunge stößt jeden Ton leicht an: „ta ta“.'],
    example: { m: '4/4', k: 'C', abc: 'C2G2 c4 G4 G4 | c2c2 G2G2 C8 |]' } },
  { title: '3/4-Takt', meters: ['3/4'],
    explain: ['Im 3/4-Takt hat jeder Takt nur drei Schläge: EINS zwei drei.',
      'Die punktierte Halbe dauert drei Schläge, also einen ganzen 3/4-Takt.'],
    example: { m: '3/4', k: 'C', abc: 'C4 G4 c4 | c12 | G4 G4 C4 | C12 |]' } },
  { title: 'Das e\'\'', range: [0, 9],
    explain: ['Der nächste Naturton ist das e\'\' im vierten Zwischenraum, ganz oben im Notensystem.',
      'Zwischen c\'\' und e\'\' liegen die Naturtöne schon nah beieinander – genau hinhören, ob der richtige kommt.'],
    example: { m: '4/4', k: 'C', abc: 'c4 e4 c4 G4 | c4 e4 c8 | c16 |]' } },
  { title: 'Punktierte Viertel',
    explain: ['Ein Punkt hinter einer Note macht sie um die Hälfte länger. Eine punktierte Viertel dauert anderthalb Schläge, danach kommt meist eine Achtel.',
      'Zählen: „1 (und) 2 und“ – lang … kurz. Das hört man in vielen Jagdsignalen.'],
    example: { m: '4/4', k: 'C', abc: 'C6G2 c4 G4 | c6e2 c8 |]' } },
  { title: '6/8-Takt', meters: ['6/8'],
    explain: ['Im 6/8-Takt hat ein Takt sechs Achtel, man fühlt aber zwei große Schläge: EINS zwei drei VIER fünf sechs.',
      'Der Ball springt hier zweimal pro Takt – jeder Sprung ist eine punktierte Viertel.'],
    example: { m: '6/8', k: 'C', abc: 'C4G2 c4G2 | c6 G6 | e4c2 G4c2 | c12 |]' } },
  { title: 'Das g\'\'', range: [0, 11],
    explain: ['Das g\'\' sitzt über dem Notensystem (eine Hilfslinie darunter). Es ist der höchste der fünf üblichen Naturtöne.',
      'Hohe Töne brauchen Ausdauer: zwischendurch Pausen machen und die Lippen ausschütteln.'],
    example: { m: '4/4', k: 'C', abc: 'c4 e4 g8 | e4 c4 G8 | c16 |]' } },
  { title: 'Sechzehntel',
    explain: ['Eine Sechzehntel dauert einen Viertel-Schlag. Vier Sechzehntel mit zwei Balken passen in einen Schlag.',
      'Zählen: „1 e und e“. Locker bleiben und die Zunge leicht stoßen: „ta ta ta ta“.'],
    example: { m: '4/4', k: 'C', abc: 'c4 cGce g4 g4 | e2cG c4 c8 |]' } },
];

// Cello (seit 0.45.0, Test; Nutzer-Entscheidungen 18.12.2026: von den leeren Saiten an, erst gezupft, dann D-Dur).
// Klingt wie notiert, Bassschlüssel (withClef). Stufen-Index wie oben (0 = c'): C-Saite −14, G −10, D −6, A −2, d' 1.
// Zusätzliche Felder: only = nur diese Töne (leere Saiten), pizz = gezupft (Bewertung ohne Länge), fingers = erlaubte
// Abstände zur leeren Saite (celloOffset – Melodien nehmen nur Töne, die das Kind schon greifen kann),
// replaceKeys = Tonarten davor zählen nicht mehr, focusPitches/focusKey = das Neue der Stufe, home = Schlusston.
const CELLO_STAGES = [
  { title: 'Leere Saiten: D und A', range: [-6, -2], only: [-6, -2], home: -6, keys: ['C'], meters: ['4/4'], pizz: true, fingers: [0],
    explain: ['Das Cello hat vier Saiten. Ohne Finger klingen sie „leer“ – von tief nach hoch: C, G, D und A. Wir fangen mit D und A an.',
      'Cello-Noten stehen im Bassschlüssel, dem Zeichen mit den zwei Punkten. Die D-Saite ist die Note auf der mittleren Linie, die A-Saite die Note auf der obersten Linie.',
      'Gezupft (pizz.): Mit dem Zeigefinger der rechten Hand die Saite seitlich anzupfen und klingen lassen. Eine Viertel dauert einen Schlag, eine Halbe zwei, eine Ganze vier.'],
    example: { m: '4/4', k: 'C', abc: '"^pizz."D,16 | A,16 | D,8 A,8 | D,4 A,4 D,8 |]' } },
  { title: 'Alle vier leeren Saiten', range: [-14, -2], only: [-14, -10, -6, -2],
    explain: ['Dazu kommen die zwei tiefen Saiten: die G-Saite auf der untersten Linie und die C-Saite ganz tief unter den Notenlinien, mit zwei Hilfslinien.',
      'Die C-Saite ist der tiefste Ton des Cellos. Beim Zupfen kräftig, aber locker anzupfen – dann brummt sie schön.'],
    example: { m: '4/4', k: 'C', abc: '"^pizz."C,,8 G,,8 | D,8 A,8 | A,4 D,4 G,,4 C,,4 | D,16 |]' } },
  { title: 'Pausen',
    explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag, die halbe Pause (der kleine Hut) zwei.',
      'Beim Zupfen klingt die Saite nach. In der Pause die Hand leicht auf die Saite legen – dann ist es wirklich still.'],
    example: { m: '4/4', k: 'C', abc: '"^pizz."D,4 z4 A,4 z4 | G,,8 z8 | D,4 z4 D,8 |]' } },
  { title: "D-Saite: e, fis und g", range: [-6, -2], keys: ['D'], replaceKeys: true, fingers: [0, 2, 4, 5], focusPitches: [-5, -4, -3],
    explain: ['Jetzt greift die linke Hand auf der D-Saite: 1. Finger e, 3. Finger fis, 4. Finger g. Die Finger stehen rund auf der Saite, der Daumen locker hinter dem Hals.',
      'Die zwei ♯ am Anfang heißen: Jedes f wird zum fis, jedes c zum cis. Diese Tonart heißt D-Dur.',
      'Unter „Einstellen“ kannst du die Griffe unter die Noten schreiben lassen: oben der Finger, darunter die Saite. 0 heißt leere Saite.'],
    example: { m: '4/4', k: 'D', abc: '"^pizz."D,4 E,4 F,4 G,4 | A,16 | G,4 F,4 E,4 D,4 | D,16 |]' } },
  { title: "A-Saite: h, cis' und d'", range: [-6, 1], focusPitches: [-1, 0, 1],
    explain: ["Auf der A-Saite greifen die Finger genauso: 1. Finger h, 3. Finger cis', 4. Finger d'.",
      "Zusammen mit der D-Saite ist das die ganze D-Dur-Tonleiter von d bis d'."],
    example: { m: '4/4', k: 'D', abc: '"^pizz."D,4 E,4 F,4 G,4 | A,4 B,4 C4 D4 | D16 |]' } },
  { title: 'Mit dem Bogen', pizz: false,
    explain: ['Jetzt streicht der Bogen. Abstrich ⊓: Bogen nach rechts ziehen. Aufstrich V: Bogen nach links schieben.',
      'Den Bogen gerade halten, zwischen Griffbrett und Steg, und mit dem Gewicht des Arms ziehen – nicht drücken.',
      'Ab jetzt zählt auch, dass der Ton so lange klingt, wie die Note dauert.'],
    example: { m: '4/4', k: 'D', abc: '!downbow!D,8 !upbow!D,8 | !downbow!A,8 !upbow!A,8 | !downbow!D,4 !upbow!E,4 !downbow!F,4 !upbow!G,4 | !downbow!A,16 |]' } },
  { title: 'Achtelnoten',
    explain: ['Eine Achtelnote dauert einen halben Schlag. Zwei Achtel mit einem Balken passen zusammen in einen Schlag.',
      'Zählen: „1 und 2 und 3 und 4 und“. Für Achtel reicht ein kurzer Bogen in der Mitte.'],
    example: { m: '4/4', k: 'D', abc: 'D,2E,2 F,2G,2 A,4 A,4 | F,2F,2 E,2E,2 D,8 |]' } },
  { title: 'G-Saite: a, h und c – G-Dur', range: [-10, 1], keys: ['G'],
    explain: ['Auf der G-Saite: 1. Finger a, 3. Finger h, 4. Finger c.',
      'Ein ♯ am Anfang: Jedes f wird zum fis. Diese Tonart heißt G-Dur – ihre Tonleiter beginnt auf der leeren G-Saite.'],
    example: { m: '4/4', k: 'G', abc: 'G,,4 A,,4 B,,4 C,4 | D,4 E,4 F,4 G,4 | G,16 |]' } },
  { title: '3/4-Takt', meters: ['3/4'],
    explain: ['Im 3/4-Takt hat jeder Takt nur drei Schläge – wie beim Walzer: EINS zwei drei.',
      'Die punktierte Halbe dauert drei Schläge. Den Bogen dafür einteilen: langsam ziehen, damit er reicht.'],
    example: { m: '3/4', k: 'G', abc: 'G,,4 B,,4 D,4 | D,12 | C,4 B,,4 A,,4 | G,,12 |]' } },
  { title: 'C-Saite: d, e und f – C-Dur', range: [-14, 1], keys: ['C'],
    explain: ['Auf der C-Saite: 1. Finger d, 3. Finger e, 4. Finger f.',
      'Ohne Vorzeichen heißt die Tonart C-Dur. Ihre Tonleiter beginnt auf der leeren C-Saite, dem tiefsten Ton des Cellos.'],
    example: { m: '4/4', k: 'C', abc: 'C,,4 D,,4 E,,4 F,,4 | G,,4 A,,4 B,,4 C,4 | C,16 |]' } },
  { title: "Der 2. Finger: f und c'", fingers: [0, 2, 3, 4, 5], focusPitches: [-4, 0], focusKey: 'C',
    explain: ["In C-Dur gibt es kein fis und kein cis. Das f auf der D-Saite und das c' auf der A-Saite greift der 2. Finger – einen halben Ton tiefer als der 3.",
      'Genau hinhören: Der 2. und der 3. Finger liegen ganz nah beieinander.'],
    example: { m: '4/4', k: 'C', abc: 'D,4 E,4 F,4 G,4 | A,4 B,4 C4 B,4 | A,4 G,4 F,4 E,4 | D,16 |]' } },
  { title: 'Punktierte Viertel',
    explain: ['Ein Punkt hinter einer Note macht sie um die Hälfte länger. Eine punktierte Viertel dauert anderthalb Schläge, danach kommt meist eine Achtel.',
      'Zählen: „1 (und) 2 und“ – lang … kurz. Für die lange Note mehr Bogen nehmen, für die kurze wenig.'],
    example: { m: '4/4', k: 'D', abc: 'D,6E,2 F,4 D,4 | F,6G,2 A,8 |]' } },
];

// Gitarre (seit 0.53.0, Test; Plan docs/plan-gitarre.md, Nutzer-Entscheidungen 18.12.2026: ab den hohen leeren Saiten
// wie viele Kinder-Gitarrenschulen, Wechselschlag mit Zeige- und Mittelfinger, dann 1. Lage, dann die Basssaiten mit
// dem Daumen; danach Achtel, G-Dur, 3/4-Takt, Punktierungen, a-Moll). Notiert im Violinschlüssel, Stufen-Index wie oben
// (0 = c'): leere Saiten e'' 9, h' 6, g' 4, d' 1, a -2, e -5. Felder wie beim Cello; fingers = erlaubte Bünde.
// Immer gezupft: Bewertung nur Einsatz und Tonhöhe (stageConfig setzt pizz).
const GUITAR_STAGES = [
  { title: 'Leere Saiten: e und h', range: [6, 9], only: [6, 9], home: 9, keys: ['C'], meters: ['4/4'], fingers: [0],
    explain: ['Die Gitarre hat sechs Saiten. Wir fangen mit den zwei dünnsten an: der e-Saite (ganz unten, wenn du die Gitarre hältst) und der h-Saite gleich darüber. Ohne Finger links klingen sie „leer“.',
      'Gitarrennoten stehen im Violinschlüssel. Die e-Saite ist die Note im obersten Zwischenraum, die h-Saite die Note auf der mittleren Linie. Die Gitarre klingt übrigens eine Oktave tiefer, als die Noten aussehen – das ist bei allen Gitarren so.',
      'Wechselschlag: Zeigefinger (i) und Mittelfinger (m) der rechten Hand zupfen immer abwechselnd – i, m, i, m. Die Saite zur Gitarre hin anzupfen und klingen lassen.'],
    example: { m: '4/4', k: 'C', abc: 'e16 | B16 | e8 B8 | e4 B4 e8 |]' } },
  { title: 'Die g-Saite', range: [4, 9], only: [4, 6, 9],
    explain: ['Dazu kommt die dritte Saite, die g-Saite. Ihre Note sitzt auf der zweiten Linie von unten.',
      'Beim Saitenwechsel bleibt der Wechselschlag: i, m, i, m – auch wenn die Saite wechselt. Die Hand bleibt dabei ruhig.'],
    example: { m: '4/4', k: 'C', abc: 'G8 B8 | e8 B8 | G4 B4 e4 B4 | G16 |]' } },
  { title: 'Pausen',
    explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag, die halbe Pause (der kleine Hut) zwei.',
      'Eine Gitarrensaite klingt lange nach. In der Pause die Finger der rechten Hand sanft auf die Saiten legen – dann ist es wirklich still.'],
    example: { m: '4/4', k: 'C', abc: 'e4 z4 B4 z4 | G8 z8 | B4 z4 e8 |]' } },
  { title: "h-Saite: c'' und d''", range: [4, 9], fingers: [0, 1, 3], focusPitches: [7, 8],
    explain: ["Jetzt greift die linke Hand. Auf der h-Saite: 1. Finger im 1. Bund = c'' (im dritten Zwischenraum), 3. Finger im 3. Bund = d'' (auf der vierten Linie).",
      'Die Fingerkuppe kurz hinter das Bundstäbchen setzen und fest genug drücken, dass es nicht schnarrt. Der Daumen liegt locker hinter dem Hals.',
      'Unter „Einstellen“ kannst du die Griffe unter die Noten schreiben lassen: oben der Bund, darunter die Saite. 0 heißt leere Saite.'],
    example: { m: '4/4', k: 'C', abc: 'B4 c4 d4 c4 | B8 G8 | B4 c4 d4 e4 | e16 |]' } },
  { title: "e-Saite: f'' und g''", range: [4, 11], focusPitches: [10, 11],
    explain: ["Auf der e-Saite genauso: 1. Finger im 1. Bund = f'' (auf der obersten Linie), 3. Finger im 3. Bund = g'' (über der obersten Linie).",
      'Jetzt kennst du schon fast eine ganze Tonleiter von g bis g.'],
    example: { m: '4/4', k: 'C', abc: 'e4 f4 g4 f4 | e8 c8 | d4 e4 f4 g4 | e16 |]' } },
  { title: "g-Saite: a'", fingers: [0, 1, 2, 3], focusPitches: [5],
    explain: ["Auf der g-Saite greift der 2. Finger im 2. Bund das a' (im zweiten Zwischenraum).",
      "Damit ist die C-Dur-Tonleiter von g' bis g'' komplett: g a h c d e f g."],
    example: { m: '4/4', k: 'C', abc: 'G4 A4 B4 c4 | d4 e4 f4 g4 | e4 c4 A4 G4 | c16 |]' } },
  { title: "D-Saite mit dem Daumen: d', e' und f'", range: [1, 11], focusPitches: [1, 2, 3],
    explain: ["Jetzt kommen die dicken Basssaiten. Sie zupft der Daumen (p), mit einem weichen Schlag nach unten. Die D-Saite ist die vierte Saite, ihre Note hängt unter dem Notensystem.",
      "Auf der D-Saite: leer = d', 2. Finger im 2. Bund = e' (auf der untersten Linie), 3. Finger im 3. Bund = f' (im ersten Zwischenraum)."],
    example: { m: '4/4', k: 'C', abc: 'D4 E4 F4 G4 | A4 B4 c8 | B4 G4 E4 D4 | D16 |]' } },
  { title: "A-Saite: a, h und c'", range: [-2, 11], focusPitches: [-2, -1, 0],
    explain: ["Die A-Saite ist die fünfte Saite. Ihre Töne stehen unter dem Notensystem auf Hilfslinien: leer = a (zwei Hilfslinien), 2. Bund = h, 3. Bund = c' (eine Hilfslinie).",
      "Auch hier zupft der Daumen. Von c' aus geht die C-Dur-Tonleiter jetzt eine ganze Oktave hinauf bis c''."],
    example: { m: '4/4', k: 'C', abc: 'A,4 B,4 C4 D4 | E4 F4 G8 | E4 C4 B,4 A,4 | C16 |]' } },
  { title: 'Tiefe E-Saite: e, f und g', range: [-5, 11], focusPitches: [-5, -4, -3],
    explain: ['Die sechste Saite ist die dickste und tiefste, die tiefe E-Saite. Leer = e (ganz tief unter drei Hilfslinien), 1. Bund = f, 3. Bund = g.',
      'Jetzt kennst du alle sechs leeren Saiten: E A D G H e – von der dicksten zur dünnsten.'],
    example: { m: '4/4', k: 'C', abc: 'E,4 F,4 G,4 A,4 | B,4 C4 D4 E4 | C4 G,4 E,8 | C16 |]' } },
  { title: 'Achtelnoten',
    explain: ['Eine Achtelnote dauert einen halben Schlag. Zwei Achtel mit einem Balken passen zusammen in einen Schlag.',
      'Zählen: „1 und 2 und 3 und 4 und“. Bei Achteln ist der Wechselschlag besonders wichtig: i, m, i, m – nie zweimal mit demselben Finger.'],
    example: { m: '4/4', k: 'C', abc: 'c2B2 A2G2 A4 A4 | e2e2 d2d2 c8 |]' } },
  { title: "Das fis – G-Dur", keys: ['G'], fingers: [0, 1, 2, 3, 4],
    explain: ["Ein ♯ am Anfang: Jedes f wird zum fis, einen halben Ton höher. Diese Tonart heißt G-Dur.",
      "Die fis-Griffe: tiefes fis auf der E-Saite im 2. Bund, fis' auf der D-Saite im 4. Bund (kleiner Finger), fis'' auf der e-Saite im 2. Bund."],
    example: { m: '4/4', k: 'G', abc: 'G4 A4 B4 c4 | d4 e4 f4 g4 | d4 B4 A4 F4 | G16 |]' } },
  { title: '3/4-Takt', meters: ['3/4'],
    explain: ['Im 3/4-Takt hat jeder Takt nur drei Schläge – wie beim Walzer: EINS zwei drei.',
      'Die punktierte Halbe dauert drei Schläge. Die Saite einfach weiterklingen lassen, bis der Takt vorbei ist.'],
    example: { m: '3/4', k: 'G', abc: 'G4 B4 d4 | d12 | c4 B4 A4 | G12 |]' } },
  { title: 'Punktierte Viertel',
    explain: ['Ein Punkt hinter einer Note macht sie um die Hälfte länger. Eine punktierte Viertel dauert anderthalb Schläge, danach kommt meist eine Achtel.',
      'Zählen: „1 (und) 2 und“ – lang … kurz.'],
    example: { m: '4/4', k: 'C', abc: 'c6d2 e4 c4 | e6f2 g8 |]' } },
  { title: 'a-Moll', keys: ['Am'],
    explain: ['a-Moll hat dieselben Töne wie C-Dur – keine Vorzeichen. Aber der Grundton ist das a: Melodien fangen oft dort an und hören dort auf.',
      'Moll klingt oft ernster oder trauriger als Dur. Hör beim Beispiel genau hin!'],
    example: { m: '4/4', k: 'Am', abc: 'A4 B4 c4 d4 | e8 c8 | B4 G4 E4 G4 | A16 |]' } },
];

// Western-Gitarre (seit 0.87.0): gleiche Stufen, aber Plektrum statt Finger. Viertel und längere Töne mit Abschlag,
// Wechselschlag erst bei den Achteln. Nach Stufen-Nummer, was fehlt, bleibt wie bei der Gitarre.
const STEEL_TEXT = {
  1: { explain: [GUITAR_STAGES[0].explain[0], GUITAR_STAGES[0].explain[1],
    'Angeschlagen wird mit dem Plektrum, einem kleinen Plättchen. Halte es locker zwischen Daumen und Zeigefinger, nur die Spitze schaut heraus. Jeder Ton ist erst einmal ein Abschlag ⊓: die Saite nach unten anschlagen und klingen lassen.'] },
  2: { explain: [GUITAR_STAGES[1].explain[0],
    'Beim Saitenwechsel wandert das Plektrum nur ein kleines Stück weiter. Der Unterarm liegt locker auf der Gitarre, die Bewegung kommt aus dem Handgelenk.'] },
  3: { explain: [GUITAR_STAGES[2].explain[0],
    'Eine Stahlsaite klingt sehr lange nach. In der Pause die Handkante der rechten Hand sanft auf die Saiten legen – dann ist es wirklich still.'] },
  4: { explain: GUITAR_STAGES[3].explain.concat('Stahlsaiten drücken am Anfang an den Fingerkuppen. Das ist normal und wird mit der Zeit besser: lieber oft und kurz üben, und wenn es wehtut, eine Pause machen.') },
  7: { title: "D-Saite: d', e' und f'", explain: ['Jetzt kommen die dicken Basssaiten. Auch sie schlägst du mit dem Plektrum nach unten an, ruhig etwas kräftiger. Die D-Saite ist die vierte Saite, ihre Note hängt unter dem Notensystem.',
    GUITAR_STAGES[6].explain[1]] },
  8: { explain: [GUITAR_STAGES[7].explain[0], "Auch hier mit dem Plektrum nach unten anschlagen. Von c' aus geht die C-Dur-Tonleiter jetzt eine ganze Oktave hinauf bis c''."] },
  10: { explain: [GUITAR_STAGES[9].explain[0],
    'Zählen: „1 und 2 und 3 und 4 und“. Jetzt kommt der Wechselschlag: auf die Zahl nach unten ⊓, auf das „und“ nach oben V. Die Hand pendelt dabei gleichmäßig weiter.'] },
};
const STEEL_STAGES = GUITAR_STAGES.map((st, i) => Object.assign({}, st, STEEL_TEXT[i + 1] || {}));

/** Erste Gitarren-Stufe, in der der Ton m (MIDI, notiert) greifbar ist und zu einer bekannten Tonart passt – sonst null */
export function guitarPitchStage(m) {
  let range = null, only = null, fingers = null;
  const pcs = new Set();
  for (let s = 1; s <= GUITAR_STAGES.length; s++) {
    const st = GUITAR_STAGES[s - 1];
    if (st.range) { range = st.range; only = st.only || null; }
    if (st.fingers) fingers = st.fingers;
    (st.keys || []).forEach((k) => { for (let i = 0; i < 7; i++) pcs.add(midiOf(i, k) % 12); });
    if (!range || m < midiOf(range[0], 'C') || m > midiOf(range[1], 'C')) continue;
    if (only && !only.some((i) => midiOf(i, 'C') === m)) continue;
    if (fingers && !fingers.includes(guitarFret(m))) continue;
    if (!pcs.has(m % 12)) continue;
    return s;
  }
  return null;
}

/** Erste Gitarren-Stufe, in der die Tonart (Schlüssel in KEYS, z. B. 'G') vorkommt – sonst null */
export function guitarKeyStage(k) {
  const i = GUITAR_STAGES.findIndex((st) => (st.keys || []).includes(k));
  return i < 0 ? null : i + 1;
}

/**
 * Erste Cello-Stufe, in der der Ton m (MIDI) greifbar ist – sonst null. Rechnet direkt mit CELLO_STAGES (wie
 * stageConfig: Tonumfang, only, fingers), also unabhängig vom Instrument des Profils: Die Cello-Bassstimme in den
 * Duetten (cello-bass.js) muss für alle Profile gleich aussehen (seit 0.49.0).
 */
export function celloPitchStage(m) {
  let range = null, only = null, fingers = null;
  for (let s = 1; s <= CELLO_STAGES.length; s++) {
    const st = CELLO_STAGES[s - 1];
    if (st.range) { range = st.range; only = st.only || null; }
    if (st.fingers) fingers = st.fingers;
    if (!range || m < midiOf(range[0], 'C') || m > midiOf(range[1], 'C')) continue;
    if (only && !only.some((i) => midiOf(i, 'C') === m)) continue;
    if (fingers && !fingers.includes(celloOffset(m))) continue;
    return s;
  }
  return null;
}

// Euphonium in C und Posaune im Bassschlüssel (seit 0.46.0): derselbe Lernpfad wie die Trompete, angezeigt eine None
// tiefer (aus C-Dur wird B-Dur, siehe js/concert.js). Titel und Erklärungen hier mit klingenden Namen und den Linien
// im Bassschlüssel (Linien von unten: G B d f a, Zwischenräume: A c e g). Griff bzw. Zug aus der B-Notation (m = MIDI).
const gw = (m) => (usesSlide() ? `Zug ${ZUG[GRIFF[m]]}` : valveGrip(m) === '0' ? 'Griff 0 (offen)' : `Griff ${valveGrip(m)}`);
const gl = (list) => `${usesSlide() ? 'Zug' : 'Griffe'}: ${list.map(([n, m]) => `${n} ${usesSlide() ? ZUG[GRIFF[m]] : valveGrip(m)}`).join(' · ')}.`;
function bassTexts() {
  return {
    0: { title: 'Ganze, Halbe und Viertel', explain: [
      'Eine Viertelnote dauert einen Schlag – so lange, wie der Ball von einer Zahl zur nächsten springt.',
      'Eine Halbe (hohler Kopf mit Hals) dauert zwei Schläge, eine Ganze (hohler Kopf ohne Hals) vier.',
      `Die Töne: B c d es f. ${gl([['B', 60], ['c', 62], ['d', 64], ['es', 65], ['f', 67]])}`,
      'Die Noten stehen im Bassschlüssel. Das B liegt auf der zweiten Linie von unten, das f auf der vierten.',
      'Die zwei ♭ am Anfang jeder Zeile gelten immer: Jedes h wird zum b, jedes e zum es. Diese Tonart heißt B-Dur.'] },
    2: { title: 'Tiefe Töne: A, G und F', explain: [
      'Unter dem B geht es weiter nach unten: A (im ersten Zwischenraum), G (auf der untersten Linie) und F (unter dem Notensystem).',
      gl([['A', 59], ['G', 57], ['F', 55]]),
      'Für tiefe Töne: Lippen locker lassen, Mund etwas weiter öffnen und warme Luft blasen.'] },
    5: { title: 'Hohe Töne: g und a', explain: [
      `Über dem f kommen g (${gw(69)}, im obersten Zwischenraum) und a (${gw(71)}, auf der obersten Linie).`,
      'Für hohe Töne: Luft schneller blasen und die Mundwinkel fest halten – nicht stärker aufs Mundstück drücken!'] },
    6: { title: 'Das as: Es-Dur', explain: [
      'Jetzt stehen drei ♭ am Anfang jeder Zeile: Zu b und es kommt das as – jedes a wird einen Halbton tiefer.',
      `Das hohe as spielt man mit ${gw(70)}, das tiefe As auch. Diese Tonart heißt Es-Dur.`,
      'Die Vorzeichen gelten für das ganze Stück, auch wenn sie nicht bei jeder Note stehen.'] },
    8: { title: 'Nur ein ♭: F-Dur', explain: [
      'Jetzt steht nur ein ♭ am Anfang (das b). Das es fällt weg – jedes e bleibt ein normales e.',
      `Das e (im dritten Zwischenraum) spielt man mit ${gw(66)}. Diese Tonart heißt F-Dur.`] },
    9: { title: 'Das hohe b', explain: [
      'Das hohe b sitzt direkt über der obersten Linie, eine Oktave über dem B.',
      `${gw(72)} – wie B und f. Nur Luft und Lippen entscheiden, welcher Ton kommt.`] },
    11: { title: "Das c'", explain: [
      `Das c' hat eine kleine Hilfslinie über dem Notensystem. ${gw(74)}.`,
      'Je höher, desto wichtiger: viel Luft, schnelle Luft, Mundwinkel fest.'] },
    13: { title: 'Vier ♭: As-Dur', explain: [
      'Vier ♭ am Anfang: Zu b, es und as kommt das des – jedes d wird einen Halbton tiefer.',
      `Das des spielt man mit ${gw(63)}. Diese Tonart heißt As-Dur.`] },
    14: { title: 'Ohne Vorzeichen: C-Dur', explain: [
      'Gar keine Vorzeichen am Anfang: Jetzt ist jedes h ein echtes h und jedes e ein echtes e. Diese Tonart heißt C-Dur.',
      gl([['H', 61], ['h', 73]])] },
    15: { title: "Das d'", explain: [
      `Das d' sitzt über der kleinen Hilfslinie, ganz oben über dem Notensystem. ${gw(76)}.`,
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und die Lippen ausschütteln.'] },
  };
}
// Sopranblockflöte (seit 0.71.0, Nutzer-Entscheidungen 27.12.2026: eigener Pfad ab h' a' g', danach c'' und d'', dann die
// tiefen Töne). Notiert, Stufen-Index wie oben (0 = c'). Eine Funktion, weil Erklärungen von der Griffweise abhängen.
// only = nur diese Töne (solange das f' noch fehlt), home = Schlusston dazu.
function recorderStages() {
  const de = germanFingers();
  return [
    { title: "Die ersten Töne: h', a' und g'", range: [4, 6], only: [4, 5, 6], home: 4, keys: ['C'], meters: ['4/4'],
      explain: ["Die linke Hand ist oben. Der Daumen schließt das Loch hinten, der Zeigefinger das erste Loch vorne: Das ist das h' (auf der mittleren Linie).",
        "Mittelfinger dazu: a' (im zweiten Zwischenraum). Ringfinger dazu: g' (auf der zweiten Linie). Die Fingerkuppen decken die Löcher ganz dicht zu, sonst quietscht es.",
        'Sanft pusten, als ob du „dü“ sagst. Eine Viertel dauert einen Schlag, eine Halbe zwei, eine Ganze vier.'],
      example: { m: '4/4', k: 'C', abc: 'B16 | A16 | G16 | B4 A4 G8 |]' } },
    { title: 'Pausen',
      explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag, die halbe Pause (der kleine Hut) zwei.',
        'In der Pause schnell durch den Mund einatmen – und im Kopf weiterzählen!'],
      example: { m: '4/4', k: 'C', abc: 'B4 z4 A4 z4 | G8 z8 | A4 z4 G8 |]' } },
    { title: "Die Töne c'' und d''", range: [4, 8],
      explain: ["Für das c'' (im dritten Zwischenraum) bleiben nur der Daumen und der Mittelfinger auf den Löchern. Der Zeigefinger geht hoch.",
        "Für das d'' (auf der vierten Linie) geht auch noch der Daumen weg: nur der Mittelfinger bleibt. Die Flöte dabei mit dem rechten Daumen und den Lippen halten."],
      example: { m: '4/4', k: 'C', abc: 'A4 B4 c8 | c4 d4 c8 | d4 c4 B4 A4 | G16 |]' } },
    { title: 'Achtelnoten',
      explain: ['Eine Achtelnote dauert einen halben Schlag. Zwei Achtel mit einem Balken passen zusammen in einen Schlag.',
        'Zählen: „1 und 2 und 3 und 4 und“. Die Zunge stößt jeden Ton weich an: „dü dü“.'],
      example: { m: '4/4', k: 'C', abc: 'G2A2 B2c2 d4 d4 | c2c2 B2B2 A8 |]' } },
    { title: "Die rechte Hand: e' und d'", range: [1, 8], only: [1, 2, 4, 5, 6, 7, 8], home: 4,
      explain: ["Jetzt kommt die rechte Hand dazu. Alle Löcher vom g' bleiben zu, dazu Zeige- und Mittelfinger rechts: e' (auf der untersten Linie).",
        "Ringfinger rechts dazu: d' (unter der untersten Linie).",
        'Tiefe Töne ganz sanft und warm anpusten. Quietscht es, ist meistens ein Loch nicht ganz zu.'],
      example: { m: '4/4', k: 'C', abc: 'G4 E4 G4 E4 | E4 D4 E8 | G4 E4 D4 E4 | G16 |]' } },
    { title: '3/4-Takt', meters: ['3/4'],
      explain: ['Im 3/4-Takt hat jeder Takt nur drei Schläge – wie beim Walzer: EINS zwei drei.',
        'Die punktierte Halbe (Halbe mit Punkt) dauert drei Schläge, also einen ganzen 3/4-Takt.'],
      example: { m: '3/4', k: 'C', abc: 'G4 B4 d4 | d12 | B4 A4 E4 | G12 |]' } },
    { title: "Das f'", range: [1, 8], focusPitches: [3],
      explain: [de ? "Das f' sitzt im ersten Zwischenraum. Deutsche Griffweise: wie das g', dazu nur der rechte Zeigefinger."
        : "Das f' sitzt im ersten Zwischenraum. Barocke Griffweise: wie das e', aber der rechte Mittelfinger geht hoch, dafür kommen Ringfinger und kleiner Finger dazu. Das heißt Gabelgriff.",
        'Klingt dein f falsch? Dann hat deine Flöte vielleicht die andere Griffweise. Unter „Wer übt?“ kannst du zwischen barock und deutsch umschalten.'],
      example: { m: '4/4', k: 'C', abc: 'G4 F4 E8 | E4 F4 G8 | F4 E4 D4 E4 | F16 |]' } },
    { title: "Das tiefe c'", range: [0, 8],
      explain: ["Beim c' sind alle Löcher zu, auch das unterste mit dem rechten kleinen Finger. Die Note hat eine eigene kleine Linie unter dem Notensystem.",
        "Ganz wenig Luft, sonst springt der Ton hoch. Jetzt kannst du die ganze C-Dur-Tonleiter von c' bis c''."],
      example: { m: '4/4', k: 'C', abc: 'C4 D4 E4 F4 | G4 A4 B4 c4 | c16 |]' } },
    { title: 'Punktierte Viertel',
      explain: ['Ein Punkt hinter einer Note macht sie um die Hälfte länger. Eine punktierte Viertel dauert anderthalb Schläge, danach kommt meist eine Achtel.',
        'Zählen: „1 (und) 2 und“ – lang … kurz.'],
      example: { m: '4/4', k: 'C', abc: 'C6D2 E4 C4 | E6F2 G8 |]' } },
    { title: 'Das Kreuz: G-Dur', keys: ['G'],
      explain: ['Steht am Anfang ein ♯ auf der obersten Linie, wird jedes f zum fis – einen Halbton höher. Diese Tonart heißt G-Dur.',
        de ? "Das fis' greifst du wie das g', dazu rechts Mittelfinger, Ringfinger und kleiner Finger. Der rechte Zeigefinger bleibt oben."
          : "Das fis' greifst du wie das g', dazu rechts Mittelfinger und Ringfinger. Der rechte Zeigefinger bleibt oben."],
      example: { m: '4/4', k: 'G', abc: 'D4 E4 F4 G4 | F4 E4 D8 | G16 |]' } },
    { title: 'Das b: F-Dur', keys: ['F'],
      explain: ['Steht am Anfang ein ♭ auf der mittleren Linie, wird jedes h zum b – einen Halbton tiefer. Diese Tonart heißt F-Dur.',
        "Das b' greifst du mit Daumen, Zeigefinger und Ringfinger links, dazu dem rechten Zeigefinger. Der linke Mittelfinger geht hoch."],
      example: { m: '4/4', k: 'F', abc: 'F4 G4 A4 B4 | A4 G4 F8 |]' } },
    { title: "Hohe Töne: e'' und f''", range: [0, 10],
      explain: ['Für die hohen Töne öffnet der Daumen sein Loch einen kleinen Spalt: den Daumen leicht krümmen, so dass der Nagel ins Loch zeigt.',
        `Sonst greifst du das e'' (im obersten Zwischenraum) wie das tiefe e'. Das f'' (auf der obersten Linie) geht ${de ? "wie das tiefe f'" : "fast wie das tiefe f', nur bleibt der kleine Finger oben"}.`,
        'Etwas schneller pusten, aber nicht fester.'],
      example: { m: '4/4', k: 'C', abc: 'c4 d4 e8 | e4 f4 e8 | d4 e4 d4 B4 | c16 |]' } },
    { title: "Das g''", range: [0, 11],
      explain: ["Das g'' sitzt direkt über dem Notensystem. Es wird gegriffen wie das g', aber mit dem Daumenloch einen Spalt offen.",
        "In G-Dur gibt es jetzt auch das hohe fis''. Tippe die Note an, dann siehst du den Griff."],
      example: { m: '4/4', k: 'C', abc: 'e4 f4 g8 | g4 e4 c8 | G16 |]' } },
    { title: 'Zwei Kreuze: D-Dur', keys: ['D'],
      explain: ['Zwei ♯ am Anfang: Jedes f wird zum fis, jedes c wird zum cis. Diese Tonart heißt D-Dur.',
        "Für das cis'' sind nur Zeige- und Mittelfinger links auf den Löchern, der Daumen ist weg."],
      example: { m: '4/4', k: 'D', abc: 'D4 E4 F4 G4 | A4 B4 c4 d4 | d16 |]' } },
    { title: 'Sechzehntel',
      explain: ['Eine Sechzehntel dauert einen Viertel-Schlag. Vier Sechzehntel mit zwei Balken passen in einen Schlag.',
        'Zählen: „1 e und e“. Die Zunge bleibt locker: „dü dü dü dü“.'],
      example: { m: '4/4', k: 'C', abc: 'G4 GABc d4 d4 | B2AG A4 G8 |]' } },
    { title: '6/8-Takt', meters: ['6/8'],
      explain: ['Im 6/8-Takt hat ein Takt sechs Achtel, man fühlt aber zwei große Schläge: EINS zwei drei VIER fünf sechs.',
        'Der Ball springt hier zweimal pro Takt – jeder Sprung ist eine punktierte Viertel.'],
      example: { m: '6/8', k: 'C', abc: 'G4A2 B4c2 | d6 d6 | B4A2 G4A2 | G12 |]' } },
    { title: "Das a''", range: [0, 12],
      explain: ["Das a'' hat eine kleine Linie über dem Notensystem. Es wird gegriffen wie das a', mit dem Daumenloch einen Spalt offen.",
        'Je höher der Ton, desto kleiner der Spalt. Schnelle, schmale Luft – und zwischendurch die Finger ausschütteln.'],
      example: { m: '4/4', k: 'C', abc: 'e4 g4 a8 | a4 g4 e4 c4 | c16 |]' } },
  ];
}
// Tuba in B (seit 0.88.0): wie oben, aber eine Oktave tiefer – viele Töne stehen auf oder zwischen Hilfslinien unter dem System
function tubaTexts() {
  const t = bassTexts();
  return {
    0: { title: t[0].title, explain: [...t[0].explain.slice(0, 2),
      `Die Töne: tiefes B, dann C, D, Es und F. ${gl([['B', 60], ['C', 62], ['D', 64], ['Es', 65], ['F', 67]])} Ganz tiefe Töne schreibt die App mit einem Komma am Ende, das tiefe B also als „B,“.`,
      'Die Noten stehen im Bassschlüssel. Das F hängt direkt unter dem Notensystem, das tiefe B unter der zweiten Hilfslinie.',
      'Die zwei ♭ am Anfang jeder Zeile gelten immer: Jedes h wird zum b, jedes e zum es. Diese Tonart heißt B-Dur.'] },
    2: { title: 'Tiefe Töne: A, G und F', explain: [
      'Unter dem tiefen B geht es weiter nach unten: A (auf der dritten Hilfslinie), G (darunter) und F (auf der vierten Hilfslinie).',
      gl([['A', 59], ['G', 57], ['F', 55]]),
      'Für tiefe Töne: Lippen ganz locker, Mund weit öffnen und viel warme, langsame Luft. Lieber öfter atmen!'] },
    5: { title: 'Höhere Töne: G und A', explain: [
      `Über dem F kommen G (${gw(69)}, auf der untersten Linie) und A (${gw(71)}, im ersten Zwischenraum).`, t[5].explain[1]] },
    6: { title: t[6].title, explain: [t[6].explain[0], `Das As spielt man mit ${gw(70)}, das tiefe As auch. Diese Tonart heißt Es-Dur.`, t[6].explain[2]] },
    8: { title: t[8].title, explain: ['Jetzt steht nur ein ♭ am Anfang (das b). Das es fällt weg – jedes e bleibt ein normales e.',
      `Das E (auf der ersten Hilfslinie unter dem System) spielt man mit ${gw(66)}. Diese Tonart heißt F-Dur.`] },
    9: { title: 'Das B eine Oktave höher', explain: ['Dieses B liegt auf der zweiten Linie von unten, eine Oktave über dem tiefen B.',
      `${gw(72)} – wie das tiefe B und das F. Nur Luft und Lippen entscheiden, welcher Ton kommt.`] },
    11: { title: 'Das c', explain: [`Das c liegt im zweiten Zwischenraum. ${gw(74)}.`, t[11].explain[1]] },
    13: { title: t[13].title, explain: [t[13].explain[0], `Das Des spielt man mit ${gw(63)}. Diese Tonart heißt As-Dur.`] },
    14: { title: t[14].title, explain: [t[14].explain[0], gl([['tiefes H', 61], ['H', 73]])] },
    15: { title: 'Das d', explain: [`Das d liegt auf der mittleren Linie. ${gw(76)}.`, t[15].explain[1]] },
  };
}
// Waldhorn in F (seit 0.88.0): dieselben klingenden Töne wie die Trompete, notiert eine Quarte höher (aus C-Dur wird F-Dur)
function hornTexts() {
  return {
    0: { title: 'Ganze, Halbe und Viertel', explain: [
      'Eine Viertelnote dauert einen Schlag – so lange, wie der Ball von einer Zahl zur nächsten springt.',
      'Eine Halbe (hohler Kopf mit Hals) dauert zwei Schläge, eine Ganze (hohler Kopf ohne Hals) vier.',
      `Die Töne: f' g' a' b' c''. ${gl([["f'", 60], ["g'", 62], ["a'", 64], ["b'", 65], ["c''", 67]])} Die Ventile drückst du mit der linken Hand.`,
      'Die rechte Hand liegt leicht gewölbt im Schallbecher. Immer gleich halten, sonst ändert sich die Tonhöhe.',
      'Das ♭ am Anfang jeder Zeile gilt immer: Jedes h wird zum b. Diese Tonart heißt F-Dur.'] },
    2: { title: "Tiefere Töne: e', d' und c'", explain: [
      "Unter dem f' geht es weiter nach unten: e' (auf der untersten Linie), d' (darunter) und c' (mit einer kleinen Hilfslinie).",
      gl([["e'", 59], ["d'", 57], ["c'", 55]]),
      'Für tiefe Töne: Lippen locker lassen, Mund etwas weiter öffnen und warme Luft blasen.'] },
    5: { title: "Hohe Töne: d'' und e''", explain: [
      `Über dem c'' kommen d'' (${gw(69)}, auf der vierten Linie) und e'' (${gw(71)}, im obersten Zwischenraum).`,
      'Für hohe Töne: Luft schneller blasen und die Mundwinkel fest halten – nicht stärker aufs Mundstück drücken!',
      'Beim Horn liegen die Naturtöne dicht beieinander. Hör den Ton vorher im Kopf, dann triffst du ihn besser.'] },
    6: { title: 'Das es: B-Dur', explain: [
      'Jetzt stehen zwei ♭ am Anfang jeder Zeile: Zum b kommt das es – jedes e wird einen Halbton tiefer.',
      `Das es'' spielt man mit ${gw(70)}, das es' auch. Diese Tonart heißt B-Dur.`,
      'Die Vorzeichen gelten für das ganze Stück, auch wenn sie nicht bei jeder Note stehen.'] },
    8: { title: 'Ohne Vorzeichen: C-Dur', explain: [
      'Gar kein Vorzeichen am Anfang: Jetzt ist jedes h ein echtes h. Diese Tonart heißt C-Dur.',
      `Das h' (auf der mittleren Linie) spielt man mit ${gw(66)}.`] },
    9: { title: "Das hohe f''", explain: [
      "Das f'' liegt auf der obersten Linie, eine Oktave über dem f'.",
      `${gw(72)} – wie das f'. Nur Luft und Lippen entscheiden, welcher Ton kommt.`] },
    11: { title: "Das g''", explain: [
      `Das g'' sitzt direkt über der obersten Linie. ${gw(74)}.`,
      'Je höher, desto wichtiger: viel Luft, schnelle Luft, Mundwinkel fest.'] },
    13: { title: 'Drei ♭: Es-Dur', explain: [
      'Drei ♭ am Anfang: Zu b und es kommt das as – jedes a wird einen Halbton tiefer.',
      `Das as' spielt man mit ${gw(63)}. Diese Tonart heißt Es-Dur.`] },
    14: { title: 'Das Kreuz: G-Dur', explain: [
      'Steht am Anfang ein ♯ auf der obersten Linie, wird jedes f zum fis – einen Halbton höher. Diese Tonart heißt G-Dur.',
      gl([["fis'", 61], ["fis''", 73]])] },
    15: { title: "Das a''", explain: [
      `Das a'' sitzt auf der ersten Hilfslinie über dem Notensystem. ${gw(76)}.`,
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und die Lippen ausschütteln.'] },
  };
}
// Holzbläser mit eigener Notenschrift (seit 0.96.0): angezeigte Töne, ohne Lippen- und Ventil-Texte. Beschrieben wird je Stufe nur,
// was anders ist als bei der Trompete; gemeinsame Sätze stehen hier einmal.
const LONG_NOTES = ['Eine Viertelnote dauert einen Schlag – so lange, wie der Ball von einer Zahl zur nächsten springt.',
  'Eine Halbe (hohler Kopf mit Hals) dauert zwei Schläge, eine Ganze (hohler Kopf ohne Hals) vier.'];
const SEE_GRIP = 'Tippe eine Note an, dann siehst du, welche Klappen du drückst.';
const KEY_WHOLE = 'Die Vorzeichen gelten für das ganze Stück, auch wenn sie nicht bei jeder Note stehen.';
function fluteTexts() {
  return {
    0: { title: 'Ganze, Halbe und Viertel', explain: [...LONG_NOTES,
      `Die Töne: b' c'' d'' es'' f''. ${SEE_GRIP}`,
      "Vom c'' zum d'' wechseln fast alle Finger gleichzeitig. Übe diesen Schritt ganz langsam.",
      'Die zwei ♭ am Anfang jeder Zeile gelten immer: Jedes h wird zum b, jedes e zum es. Diese Tonart heißt B-Dur.'] },
    2: { title: "Tiefere Töne: a', g' und f'", explain: [
      "Unter dem b' geht es weiter nach unten: a' (im zweiten Zwischenraum), g' (auf der zweiten Linie) und f' (im ersten Zwischenraum).",
      'Für jeden tieferen Ton kommt ein Finger dazu: erst links, dann rechts.',
      'Für tiefe Töne: warme, langsame Luft und den Luftstrahl etwas mehr nach unten richten.'] },
    5: { title: "Hohe Töne: g'' und a''", explain: [
      "Über dem f'' kommen g'' (direkt über dem Notensystem) und a'' (auf der ersten Hilfslinie). Die Griffe sind dieselben wie bei g' und a'.",
      'Für hohe Töne: kleinere Lippenöffnung und schnellere Luft, nicht stärker drücken.'] },
    6: { title: 'Das as: Es-Dur', explain: [
      'Jetzt stehen drei ♭ am Anfang jeder Zeile: Zu b und es kommt das as – jedes a wird einen Halbton tiefer.',
      "Das as greifst du wie das g, dazu drückt der linke kleine Finger die Gis-Klappe. Diese Tonart heißt Es-Dur.", KEY_WHOLE] },
    8: { title: 'Nur ein ♭: F-Dur', explain: [
      'Jetzt steht nur ein ♭ am Anfang (das b). Das es fällt weg – jedes e bleibt ein normales e.',
      "Das e'' liegt im obersten Zwischenraum. Diese Tonart heißt F-Dur."] },
    9: { title: "Das hohe b''", explain: [
      "Das b'' sitzt über der ersten Hilfslinie, eine Oktave über dem b'.",
      "Der Griff ist derselbe wie beim b'. Die schnellere Luft macht den Ton hoch."] },
    11: { title: "Das c'''", explain: [
      "Das c''' liegt auf der zweiten Hilfslinie über dem Notensystem. Der Griff ist wie beim c'': nur der linke Zeigefinger und die Es-Klappe, der Daumen ist weg.",
      'Halte die Flöte dabei gut mit dem rechten Daumen und dem Kinn fest.'] },
    13: { title: 'Vier ♭: As-Dur', explain: [
      'Vier ♭ am Anfang: Zu b, es und as kommt das des – jedes d wird einen Halbton tiefer.',
      "Beim des'' ist fast alles offen, nur der rechte kleine Finger drückt die Es-Klappe. Diese Tonart heißt As-Dur."] },
    14: { title: 'Ohne Vorzeichen: C-Dur', explain: [
      'Gar keine Vorzeichen am Anfang: Jetzt ist jedes h ein echtes h und jedes e ein echtes e. Diese Tonart heißt C-Dur.',
      "Das h' (auf der mittleren Linie) greifst du mit Daumen und Zeigefinger links, dazu die Es-Klappe. Das h'' geht genauso."] },
    15: { title: "Das d'''", explain: [
      "Das d''' sitzt über der zweiten Hilfslinie. Es hat einen eigenen Griff: Daumen, Mittelfinger und Ringfinger links, dazu die Es-Klappe.",
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und die Arme ausschütteln.'] },
  };
}
const SAX_LOW = 'Für tiefe Töne: Kiefer locker lassen und warme, ruhige Luft blasen.';
const SAX_HIGH = 'Für hohe Töne: schnellere Luft und den Mund fest ums Mundstück, aber nicht beißen!';
function altoTexts() {
  return {
    0: { title: 'Ganze, Halbe und Viertel', explain: [...LONG_NOTES,
      `Die Töne: g' a' h' c'' d''. ${SEE_GRIP}`,
      "Beim d'' drückt der linke Daumen die Oktavklappe, und alle sechs Finger liegen auf. Übe den Schritt vom c'' zum d'' ganz langsam.",
      'Das ♯ am Anfang jeder Zeile gilt immer: Jedes f wird zum fis. Diese Tonart heißt G-Dur.'] },
    2: { title: "Tiefere Töne: fis', e' und d'", explain: [
      "Unter dem g' geht es weiter nach unten: fis' (im ersten Zwischenraum), e' (auf der untersten Linie) und d' (unter dem Notensystem).",
      "Die linke Hand bleibt liegen, rechts kommen Finger dazu. Das fis' greift der rechte Mittelfinger allein.", SAX_LOW] },
    5: { title: "Hohe Töne: e'' und fis''", explain: [
      "Über dem d'' kommen e'' (im obersten Zwischenraum) und fis'' (auf der obersten Linie). Die Griffe sind wie bei e' und fis', dazu die Oktavklappe.", SAX_HIGH] },
    6: { title: 'Ohne Vorzeichen: C-Dur', explain: [
      'Gar kein Vorzeichen am Anfang: Jetzt bleibt jedes f ein normales f.',
      "Das f' greift der rechte Zeigefinger, das f'' genauso mit Oktavklappe. Diese Tonart heißt C-Dur."] },
    8: { title: 'Zwei Kreuze: D-Dur', explain: [
      'Zwei ♯ am Anfang: Zum fis kommt das cis – jedes c wird einen Halbton höher.',
      "Beim cis'' ist alles offen, kein Finger drückt. Diese Tonart heißt D-Dur."] },
    9: { title: "Das hohe g''", explain: [
      "Das g'' sitzt direkt über dem Notensystem, eine Oktave über dem g'.",
      "Der Griff ist wie beim g', dazu die Oktavklappe."] },
    11: { title: "Das a''", explain: ["Das a'' liegt auf der ersten Hilfslinie. Griff wie beim a', dazu die Oktavklappe.", SAX_HIGH] },
    13: { title: 'Ein ♭: F-Dur', explain: [
      'Ein ♭ am Anfang auf der mittleren Linie: Jedes h wird zum b.',
      "Für das b' drückt der linke Zeigefinger zwei Klappen auf einmal: die vom h' und die kleine B-Klappe darunter. Diese Tonart heißt F-Dur."] },
    14: { title: 'Drei Kreuze: A-Dur', explain: [
      'Drei ♯ am Anfang: Zu fis und cis kommt das gis – jedes g wird einen Halbton höher.',
      'Das gis greifst du wie das g, dazu drückt der linke kleine Finger die Gis-Klappe. Diese Tonart heißt A-Dur.'] },
    15: { title: "Das h''", explain: ["Das h'' sitzt über der ersten Hilfslinie. Griff wie beim h', dazu die Oktavklappe.",
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und den Mund lockern.'] },
  };
}
// Tenorsaxofon (eigener Anfang seit 0.101.0): zuerst h' a' g' mit der linken Hand, die Oktavklappe kommt mit dem d''.
// Töne wie überall intern in der Trompeten-Lage, also eine Oktave tiefer als angezeigt (-3 = g' im Notenbild).
// Die Rhythmus-Themen bleiben auf denselben Stufen wie bei den Bläsern (CELLS, st).
function tenorStages() {
  const own = {
    0: { title: "Die ersten Töne: h', a' und g'", range: [-3, -1], only: [-3, -2, -1], home: -3, keys: ['C'], meters: ['4/4'], explain: [...LONG_NOTES,
      "Nur die linke Hand greift: Zeigefinger für das h' (auf der mittleren Linie), Mittelfinger dazu für das a' (im zweiten Zwischenraum), Ringfinger dazu für das g' (auf der zweiten Linie).",
      `${SEE_GRIP} ${SAX_LOW}`],
      example: { m: '4/4', k: 'C', abc: 'B,16 | A,16 | G,16 | B,4 A,4 G,8 |]' } },
    1: { example: { m: '4/4', k: 'C', abc: 'B,4 z4 A,4 z4 | G,8 z8 | A,4 z4 G,8 |]' } },
    2: { title: "Die Töne c'' und d''", range: [-3, 1], explain: [
      "Für das c'' (im dritten Zwischenraum) drückt nur der linke Mittelfinger.",
      "Beim d'' (auf der vierten Linie) drückt der linke Daumen die Oktavklappe, und alle sechs Finger liegen auf. Übe den Schritt vom c'' zum d'' ganz langsam."],
      example: { m: '4/4', k: 'C', abc: 'A,4 B,4 C8 | C4 D4 C8 | D4 C4 B,4 A,4 | G,16 |]' } },
    3: { example: { m: '4/4', k: 'C', abc: 'G,2A,2 B,2C2 D4 D4 | C2C2 B,2B,2 A,8 |]' } },
    4: { example: { m: '3/4', k: 'C', abc: 'G,4 B,4 D4 | D12 | B,4 A,4 B,4 | G,12 |]' } },
    5: { title: "Die rechte Hand: f', e' und d'", range: [-6, 1], explain: [
      "Jetzt kommt die rechte Hand dazu. Links bleibt alles wie beim g', rechts der Zeigefinger: f' (im ersten Zwischenraum).",
      "Mittelfinger dazu: e' (auf der untersten Linie). Ringfinger dazu: d' (unter dem Notensystem).", SAX_LOW],
      example: { m: '4/4', k: 'C', abc: 'G,4 F,4 E,8 | E,4 D,4 E,8 | F,4 G,4 A,4 B,4 | C16 |]' } },
    6: { title: 'Das b: F-Dur', explain: [
      'Steht am Anfang jeder Zeile ein ♭ auf der mittleren Linie, wird jedes h zum b – einen Halbton tiefer.',
      "Für das b' drückt der linke Zeigefinger zwei Klappen auf einmal: die vom h' und die kleine B-Klappe darunter. Diese Tonart heißt F-Dur.", KEY_WHOLE],
      example: { m: '4/4', k: 'F', abc: 'F,4 G,4 A,4 B,4 | C4 B,4 A,4 G,4 | F,16 |]' } },
    7: { example: { m: '4/4', k: 'C', abc: 'G,6A,2 B,4 G,4 | B,6C2 D8 |]' } },
    8: { title: 'Das Kreuz: G-Dur', explain: [
      'Steht am Anfang ein ♯ auf der obersten Linie, wird jedes f zum fis – einen Halbton höher.',
      "Das fis' greift rechts der Mittelfinger allein. Diese Tonart heißt G-Dur."],
      example: { m: '4/4', k: 'G', abc: 'G,4 F,4 E,4 F,4 | G,4 A,4 B,4 A,4 | G,16 |]' } },
    9: { title: "Hohe Töne: e'', f'' und g''", range: [-6, 4], explain: [
      "Über dem d'' kommen e'' (im obersten Zwischenraum), f'' (auf der obersten Linie) und g'' (direkt über dem Notensystem).",
      "Die Griffe kennst du schon: wie e', f' und g', dazu die Oktavklappe.", SAX_HIGH],
      example: { m: '4/4', k: 'C', abc: 'C4 D4 E4 F4 | G8 E8 | F4 E4 D4 C4 | C16 |]' } },
    11: { title: "Die Töne a'', h'' und c'''", range: [-6, 7], explain: [
      "Das a'' liegt auf der ersten Hilfslinie, das h'' darüber und das c''' auf der zweiten Hilfslinie.",
      "Die Griffe sind wie bei a', h' und c'', dazu die Oktavklappe.", SAX_HIGH],
      example: { m: '4/4', k: 'C', abc: 'G4 A4 B4 c4 | c4 B4 A4 G4 | c16 |]' } },
    13: { title: 'Zwei ♭: B-Dur', explain: [
      'Zwei ♭ am Anfang: Jedes h wird zum b, jedes e wird zum es.',
      "Das es' greifst du wie das d', dazu drückt der rechte kleine Finger die Es-Klappe. Das es'' geht genauso, mit Oktavklappe. Diese Tonart heißt B-Dur."],
      example: { m: '4/4', k: 'Bb', abc: 'B,4 C4 D4 E4 | F4 E4 D4 C4 | B,16 |]' } },
    14: { title: 'Zwei Kreuze: D-Dur', explain: [
      'Zwei ♯ am Anfang: Jedes f wird zum fis, jedes c wird zum cis.',
      "Beim cis'' ist alles offen. Diese Tonart heißt D-Dur."],
      example: { m: '4/4', k: 'D', abc: 'D,4 E,4 F,4 G,4 | A,4 B,4 C4 D4 | D16 |]' } },
    15: { title: "Das d'''", range: [-6, 8], explain: [
      "Das d''' sitzt über der zweiten Hilfslinie und hat einen eigenen Griff: Oktavklappe und dazu eine der hohen Klappen, die du mit der linken Handfläche drückst.",
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und den Mund lockern.'],
      example: { m: '4/4', k: 'C', abc: 'A4 B4 c4 d4 | c16 |]' } },
  };
  return BRASS_STAGES.map(({ title, explain, example, meters, keys }, i) => ({ title, explain, example, ...(meters ? { meters } : {}), ...(keys ? { keys } : {}), ...(own[i] || {}) }));
}
// Oboe (seit 0.103.0): zuerst g' a' b' mit der linken Hand, dann c'' und f'; die Töne ab dem d'' (halbes Loch, Oktavklappen) kommen
// später. Töne intern wie überall in B-Notation (-2 = g' im Notenbild). Rhythmus-Themen wie bei den Bläsern.
function oboeStages() {
  const own = {
    0: { title: "Die ersten Töne: g', a' und b'", range: [-2, 0], only: [-2, -1, 0], home: 0, explain: [...LONG_NOTES,
      "Die linke Hand greift fast alles: Drei Finger für das g' (auf der zweiten Linie), zwei für das a' (im zweiten Zwischenraum). Für das b' (auf der mittleren Linie) kommt rechts der Zeigefinger dazu.",
      `${SEE_GRIP} Das Rohr nur mit den Lippen halten, nicht mit den Zähnen.`,
      'Die zwei ♭ am Anfang jeder Zeile gelten immer: Jedes h wird zum b, jedes e zum es. Diese Tonart heißt B-Dur.'],
      example: { m: '4/4', k: 'C', abc: 'C16 | B,16 | A,16 | A,4 B,4 C8 |]' } },
    1: { explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag, die halbe Pause (der kleine Hut) zwei.',
      'Bei der Oboe bleibt oft noch alte Luft übrig. In der Pause erst ausatmen, dann neu einatmen – und im Kopf weiterzählen!'],
      example: { m: '4/4', k: 'C', abc: 'C4 z4 B,4 z4 | A,8 z8 | B,4 z4 C8 |]' } },
    2: { title: "Die Töne c'' und f'", range: [-3, 1], explain: [
      "Das c'' (im dritten Zwischenraum) greifen nur die beiden Zeigefinger.",
      "Das f' liegt im ersten Zwischenraum. Links bleiben drei Finger liegen, rechts kommen zwei dazu, und der rechte Ringfinger drückt die F-Klappe.",
      'Für tiefe Töne: Kiefer locker lassen und ruhig weiterblasen.'],
      example: { m: '4/4', k: 'C', abc: 'A,4 B,4 C8 | C4 D4 C8 | A,4 G,4 A,8 | C16 |]' } },
    3: { example: { m: '4/4', k: 'C', abc: 'A,2A,2 B,2B,2 C4 C4 | D2C2 B,2B,2 C8 |]' } },
    4: { example: { m: '3/4', k: 'C', abc: 'A,4 B,4 C4 | D12 | C4 B,4 A,4 | C12 |]' } },
    5: { title: "Tiefer hinunter: es' und d'", range: [-5, 1], explain: [
      "Das es' (auf der untersten Linie) und das d' (unter dem Notensystem) brauchen alle sechs Finger.",
      "Beim es' drückt dazu der rechte kleine Finger die Es-Klappe.", 'Alle Löcher ganz dicht zudecken, sonst quietscht es.'],
      example: { m: '4/4', k: 'C', abc: 'A,4 G,4 F,8 | F,4 E,4 F,8 | G,4 A,4 B,4 B,4 | C16 |]' } },
    6: { title: 'Das as: Es-Dur', explain: ['Jetzt stehen drei ♭ am Anfang jeder Zeile: Zu b und es kommt das as – jedes a wird einen Halbton tiefer.',
      'Das as greifst du wie das g, dazu drückt der linke kleine Finger die Gis-Klappe. Diese Tonart heißt Es-Dur.', KEY_WHOLE],
      example: { m: '4/4', k: 'F', abc: 'F,4 G,4 A,4 B,4 | C4 B,4 A,4 G,4 | F,16 |]' } },
    7: { example: { m: '4/4', k: 'C', abc: 'A,6B,2 C4 A,4 | C6D2 C8 |]' } },
    8: { title: 'Nur ein ♭: F-Dur', explain: ['Jetzt steht nur ein ♭ am Anfang (das b). Das es fällt weg – jedes e bleibt ein normales e.',
      "Das e' (auf der untersten Linie) greifst du wie das f', nur ohne die F-Klappe. Diese Tonart heißt F-Dur."],
      example: { m: '4/4', k: 'G', abc: 'G,4 A,4 B,4 C4 | B,4 A,4 G,4 F,4 | G,16 |]' } },
    9: { title: "Hohe Töne: d'', es'' und f''", range: [-5, 4], explain: [
      "Beim d'' (auf der vierten Linie) und es'' (im obersten Zwischenraum) deckt der linke Zeigefinger sein Loch nur halb zu. Rolle den Finger ein kleines Stück nach unten.",
      "Für das f'' (auf der obersten Linie) drückt der linke Daumen die erste Oktavklappe, sonst greifst du wie beim f'.",
      'Für hohe Töne: schnellere Luft, aber nicht ins Rohr beißen.'],
      example: { m: '4/4', k: 'C', abc: 'C4 D4 E4 F4 | G8 E8 | F4 E4 D4 C4 | C16 |]' } },
    11: { title: "Die Töne g'', a'' und b''", range: [-5, 7], explain: [
      "Das g'' sitzt direkt über dem Notensystem, das a'' auf der ersten Hilfslinie, das b'' darüber.",
      "Das g'' greifst du wie das g' mit der ersten Oktavklappe. Ab dem a'' nimmst du die zweite: Sie liegt an der Seite, der linke Zeigefinger drückt sie."],
      example: { m: '4/4', k: 'C', abc: 'G4 A4 B4 c4 | c4 B4 A4 G4 | c16 |]' } },
    13: { title: 'Vier ♭: As-Dur', explain: ['Vier ♭ am Anfang: Zu b, es und as kommt das des – jedes d wird einen Halbton tiefer.',
      "Das des'' greifst du wie das d'', dazu drückt der rechte kleine Finger die Cis-Klappe. Diese Tonart heißt As-Dur."],
      example: { m: '4/4', k: 'Bb', abc: 'B,4 C4 D4 E4 | F4 E4 D4 C4 | B,16 |]' } },
    14: { title: 'Ohne Vorzeichen: C-Dur', explain: ['Gar keine Vorzeichen am Anfang: Jetzt ist jedes h ein echtes h und jedes e ein echtes e. Diese Tonart heißt C-Dur.',
      "Das h' (auf der mittleren Linie) greift der linke Zeigefinger allein."],
      example: { m: '4/4', k: 'D', abc: 'D4 C4 B,4 A,4 | G,4 A,4 B,4 C4 | D16 |]' } },
    15: { title: "Das c'''", range: [-5, 8], explain: ["Das c''' liegt auf der zweiten Hilfslinie. Griff wie beim c'', dazu die zweite Oktavklappe.",
      'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und die Lippen lockern.'],
      example: { m: '4/4', k: 'C', abc: 'A4 B4 c4 d4 | c16 |]' } },
  };
  return BRASS_STAGES.map(({ title, explain, example, meters, keys }, i) => ({ title, explain, example, ...(meters ? { meters } : {}), ...(keys ? { keys } : {}), ...(own[i] || {}) }));
}
// Fagott (seit 0.103.0): Lage wie das Euphonium, klingend im Bassschlüssel
function fagottTexts() {
  return {
    0: { title: 'Ganze, Halbe und Viertel', explain: [...LONG_NOTES,
      `Die Töne im Bassschlüssel: B c d es f. ${SEE_GRIP}`,
      'Das f ist am leichtesten: Alle Löcher sind offen, nur der linke Daumen drückt die Pianoklappe. Für d und c kommen links die Finger dazu, das es greifen Zeige- und Ringfinger.',
      'Die zwei ♭ am Anfang jeder Zeile gelten immer: Jedes h wird zum b, jedes e zum es. Diese Tonart heißt B-Dur.'] },
    2: { title: 'Tiefere Töne: A, G und F', explain: [
      'Unter dem B geht es weiter nach unten: A (im ersten Zwischenraum), G (auf der untersten Linie) und F (unter dem Notensystem).',
      'Für jeden tieferen Ton kommt rechts ein Finger dazu, beim F auch der kleine Finger.', 'Für tiefe Töne: Kiefer locker lassen und viel ruhige Luft blasen.'] },
    5: { title: 'Hohe Töne: g und a', explain: [
      'Das g (im obersten Zwischenraum) greifst du fast wie das G. Der linke Zeigefinger deckt sein Loch nur halb zu, und der linke kleine Finger drückt die Es-Klappe.',
      'Beim a (auf der obersten Linie) lässt der linke Daumen die Pianoklappe los.', 'Für hohe Töne: schnellere Luft, aber nicht ins Rohr beißen.'] },
    6: { title: 'Das as: Es-Dur', explain: ['Jetzt stehen drei ♭ am Anfang jeder Zeile: Zu b und es kommt das as – jedes a wird einen Halbton tiefer.',
      'Das as greifst du wie das g, dazu drückt der rechte kleine Finger die As-Klappe. Diese Tonart heißt Es-Dur.', KEY_WHOLE] },
    8: { title: 'Nur ein ♭: F-Dur', explain: ['Jetzt steht nur ein ♭ am Anfang (das b). Das es fällt weg – jedes e bleibt ein normales e.',
      'Das e (im dritten Zwischenraum) greift der linke Zeigefinger allein. Diese Tonart heißt F-Dur.'] },
    9: { title: 'Das hohe b', explain: ['Das b sitzt direkt über dem Notensystem, eine Oktave über dem B.', 'Du greifst es wie das B, nur ohne die Pianoklappe.'] },
    11: { title: "Das c'", explain: ["Das c' liegt auf der ersten Hilfslinie über dem Notensystem.", 'Nur die drei Finger der linken Hand liegen auf, die Pianoklappe bleibt offen.'] },
    13: { title: 'Vier ♭: As-Dur', explain: ['Vier ♭ am Anfang: Zu b, es und as kommt das des – jedes d wird einen Halbton tiefer.',
      'Beim des hat der linke Daumen viel zu tun: Er drückt mehrere Klappen auf einmal. Tippe die Note an und schau genau hin. Diese Tonart heißt As-Dur.'] },
    14: { title: 'Ohne Vorzeichen: C-Dur', explain: ['Gar keine Vorzeichen am Anfang: Jetzt ist jedes h ein echtes h und jedes e ein echtes e. Diese Tonart heißt C-Dur.',
      'Beim H (auf der zweiten Linie) liegen links drei Finger auf und rechts nur der Zeigefinger.'] },
    15: { title: "Das d'", explain: ["Das d' sitzt über der ersten Hilfslinie. Nur zwei Finger der linken Hand liegen auf.", 'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und die Lippen lockern.'] },
  };
}
const WOOD_TEXTS = { querfloete: fluteTexts, altsaxofon: altoTexts, fagott: fagottTexts };
const bassStages = () => { const t = WOOD_TEXTS[inst().id] ? WOOD_TEXTS[inst().id]() : inst().horn ? hornTexts() : inst().id === 'tuba' ? tubaTexts() : bassTexts(); return BRASS_STAGES.map((st, i) => (t[i] ? Object.assign({}, st, t[i]) : st)); };

// Gesang (seit 0.81.0, Plan docs/plan-singen.md): vom Kuckucksruf (g' – e') über fünf Töne bis zur Oktave, bequeme Kinderlage
// c' bis f''. Wer eine tiefere Stimme hat, singt dieselben Noten eine Oktave tiefer – das zählt genauso.
const VOICE_STAGES = [
  { title: "Der Kuckucksruf: g' und e'", range: [2, 4], only: [2, 4], home: 4, keys: ['C'], meters: ['4/4'],
    explain: ["Ruf einmal „Kuckuck“! Der erste Ton ist höher, der zweite tiefer. In den Noten sitzt das g' auf der zweiten Linie, das e' auf der untersten.",
      'Tippe vor dem Singen auf „🔔 Anfangston“ und summe ihn nach. Dann singst du auf „nu“ oder „la“.',
      'Eine Viertel dauert einen Schlag, eine Halbe zwei, eine Ganze vier. Singst du tiefer? Eine Oktave tiefer zählt genauso.'],
    example: { m: '4/4', k: 'C', abc: 'G4 E4 G4 E4 | G8 E8 | G4 G4 E4 E4 | G16 |]' } },
  { title: 'Pausen',
    explain: ['Pausen sind Noten zum Stillsein. Die Viertelpause (die Zickzack-Linie) dauert einen Schlag, die halbe Pause (der kleine Hut) zwei.',
      'In der Pause leise durch den Mund einatmen, tief in den Bauch – und im Kopf weiterzählen!'],
    example: { m: '4/4', k: 'C', abc: 'G4 z4 E4 z4 | G8 z8 | E4 z4 G8 |]' } },
  { title: "Das a'", range: [2, 5], only: [2, 4, 5], home: 4,
    explain: ["Das a' sitzt im zweiten Zwischenraum, einen Schritt über dem g'. Mit g', a' und e' singt man viele Kinderlieder und Abzählreime.",
      'Kleine Schritte sind schwerer genau zu treffen als große. Erst hören, dann singen.'],
    example: { m: '4/4', k: 'C', abc: 'G4 A4 G4 E4 | G4 G4 A4 A4 | G8 E8 | G16 |]' } },
  { title: 'Achtelnoten',
    explain: ['Eine Achtelnote dauert einen halben Schlag. Zwei Achtel mit einem Balken passen zusammen in einen Schlag.',
      'Zählen: „1 und 2 und 3 und 4 und“. Zum Singen passt „la la“ – die Zunge macht jeden Ton neu.'],
    example: { m: '4/4', k: 'C', abc: 'G2G2 A4 G4 E4 | G2A2 G2E2 G8 |]' } },
  { title: "Fünf Töne: c' bis g'", range: [0, 5], home: 0,
    explain: ["Vom c' bis zum g' sind es fünf Töne, jeder einen Schritt höher: c' d' e' f' g'. Das c' hat eine eigene kleine Linie unter dem Notensystem.",
      "Zwischen e' und f' ist der Schritt nur halb so groß. Hör genau hin!",
      'Tiefe Töne leise und entspannt singen, nicht drücken.'],
    example: { m: '4/4', k: 'C', abc: 'C4 D4 E4 F4 | G8 G8 | F4 E4 D4 D4 | C16 |]' } },
  { title: '3/4-Takt', meters: ['3/4'],
    explain: ['Im 3/4-Takt hat jeder Takt nur drei Schläge – wie beim Walzer: EINS zwei drei.',
      'Die punktierte Halbe (Halbe mit Punkt) dauert drei Schläge. Teile dir die Luft gut ein.'],
    example: { m: '3/4', k: 'C', abc: 'C4 E4 G4 | A12 | G4 F4 D4 | C12 |]' } },
  { title: "Hoch hinauf: h' und c''", range: [0, 7],
    explain: ["Mit h' (auf der mittleren Linie) und c'' (im dritten Zwischenraum) hast du die ganze Tonleiter: eine Oktave.",
      'Für hohe Töne: aufrecht stehen, Mund weit auf, Schultern locker. Nicht schreien – stell dir vor, der Ton schwebt.'],
    example: { m: '4/4', k: 'C', abc: 'C4 D4 E4 F4 | G4 A4 B4 c4 | c4 G4 E4 G4 | C16 |]' } },
  { title: 'Punktierte Viertel',
    explain: ['Ein Punkt hinter einer Note macht sie um die Hälfte länger. Eine punktierte Viertel dauert anderthalb Schläge, danach kommt meist eine Achtel.',
      'Zählen: „1 (und) 2 und“ – lang … kurz. So beginnt auch „Stil-le Nacht“, nur im 6/8-Takt.'],
    example: { m: '4/4', k: 'C', abc: 'C6D2 E4 C4 | E6F2 G8 |]' } },
  { title: 'Das Kreuz: G-Dur', keys: ['G'],
    explain: ['Steht am Anfang ein ♯ auf der obersten Linie, wird jedes f zum fis – einen Halbton höher. Diese Tonart heißt G-Dur.',
      "Das fis' liegt ganz nah unter dem g' und will dorthin. Sing g' – fis' – g', dann spürst du es."],
    example: { m: '4/4', k: 'G', abc: 'G4 F4 G8 | D4 E4 F4 G4 | A4 F4 G8 |]' } },
  { title: 'Das b: F-Dur', keys: ['F'],
    explain: ['Steht am Anfang ein ♭ auf der mittleren Linie, wird jedes h zum b – einen Halbton tiefer. Diese Tonart heißt F-Dur.',
      "Das b' liegt ganz nah über dem a'. F-Dur ist bequem zum Singen, viele Volkslieder stehen darin."],
    example: { m: '4/4', k: 'F', abc: 'F4 G4 A4 B4 | A4 G4 F8 |]' } },
  { title: "Das d''", range: [0, 8],
    explain: ["Das d'' sitzt auf der vierten Linie. Vor dem Einatmen schon an den hohen Ton denken.",
      'Kratzt der Hals oder wird es anstrengend? Dann Pause machen und etwas trinken.'],
    example: { m: '4/4', k: 'C', abc: 'G4 A4 B4 c4 | d8 c8 | B4 d4 c8 |]' } },
  { title: 'Zwei Kreuze: D-Dur', keys: ['D'],
    explain: ['Zwei ♯ am Anfang: Jedes f wird zum fis, jedes c wird zum cis. Diese Tonart heißt D-Dur.',
      "Die Tonleiter klingt genauso wie in C-Dur, sie fängt nur einen Schritt höher an."],
    example: { m: '4/4', k: 'D', abc: 'D4 E4 F4 G4 | A4 B4 c4 d4 | d16 |]' } },
  { title: 'Sechzehntel',
    explain: ['Eine Sechzehntel dauert einen Viertel-Schlag. Vier Sechzehntel mit zwei Balken passen in einen Schlag.',
      'Zählen: „1 e und e“. Mit „la la la la“ bleibt die Zunge locker.'],
    example: { m: '4/4', k: 'C', abc: 'G4 GABc d4 d4 | B2AG A4 G8 |]' } },
  { title: '6/8-Takt', meters: ['6/8'],
    explain: ['Im 6/8-Takt hat ein Takt sechs Achtel, man fühlt aber zwei große Schläge: EINS zwei drei VIER fünf sechs. Er wiegt sich wie ein Schlaflied.',
      'Der Ball springt hier zweimal pro Takt – jeder Sprung ist eine punktierte Viertel.'],
    example: { m: '6/8', k: 'C', abc: 'G4A2 B4c2 | d6 d6 | B4A2 G4A2 | G12 |]' } },
  { title: "Ganz oben: e'' und f''", range: [0, 10],
    explain: ["Das e'' liegt im obersten Zwischenraum, das f'' auf der obersten Linie. So hoch geht es in „Stille Nacht“ bei „himmlischer Ruh“.",
      'Sing hohe Töne leicht und kurz, am Anfang nur ein paar Mal hintereinander. Sie brauchen Geduld.'],
    example: { m: '4/4', k: 'C', abc: 'c4 d4 e4 f4 | e8 c8 | c16 |]' } },
];

// Der Lernpfad des Instruments (live gebunden: app.js ruft syncStages() bei jedem Ansichtswechsel nach setInstrument)
export let STAGES = BRASS_STAGES;
export let MAX_STAGE = STAGES.length;

// Posaune (seit 0.38.0): Zeilen der Erklärung, die statt des Griffs die Zugposition nennen.
// Schlüssel: Stufen-Index (0 = Stufe 1) → Zeilennummer in explain → Text.
const STAGE_ZUG = {
  0: { 2: "Die Töne: c' d' e' f' g'. Zug: c' 1 · d' 6 · e' 4 · f' 3 · g' 1." },
  2: { 1: 'Zug: h 2 · a 4 · g 6 – je tiefer, desto weiter raus.' },
  5: { 0: "Über dem g' kommen a' (Zug 4) und h' (Zug 2, auf der mittleren Linie)." },
  6: { 1: "Das b' spielt man im Zug 3, das tiefe b auch im Zug 3. Diese Tonart heißt F-Dur." },
  8: { 1: "Das fis' spielt man im Zug 2. Diese Tonart heißt G-Dur." },
  9: { 1: "Zug 1 – wie c' und g'. Nur Luft und Lippen entscheiden, welcher Ton kommt." },
  11: { 0: "Das d'' sitzt auf der vierten Linie. Zug 3." },
  13: { 1: "Das es' spielt man im Zug 5. Diese Tonart heißt B-Dur." },
  14: { 1: "Zug: cis' 7 (ganz draußen) · cis'' 4. Diese Tonart heißt D-Dur." },
  15: { 0: "Das e'' liegt im vierten Zwischenraum, ganz oben im Notensystem. Zug 1." },
};
// Klarinette (seit 0.39.0, Test): ohne Griffe und ohne Blechbläser-Tipps (Lippen, Mundstück)
const STAGE_KL = {
  0: { 2: "Die Töne: c' d' e' f' g'. Tippe eine Note an, dann siehst du den Griff." },
  2: { 1: 'Je tiefer der Ton, desto mehr Löcher und Klappen werden geschlossen – alle ganz dicht zudecken.', 2: 'Für tiefe Töne: locker bleiben und warme, ruhige Luft blasen.' },
  5: { 0: "Über dem g' kommen a' und h' (auf der mittleren Linie). Das h' ist der erste Ton mit der Überblasklappe – langsam üben.", 1: 'Für hohe Töne: Luft schneller blasen, den Mund fest ums Mundstück schließen – nicht beißen!' },
  6: { 1: "Das b' und das tiefe b haben eigene Griffe. Diese Tonart heißt F-Dur." },
  8: { 1: "Das fis' hat einen eigenen Griff. Diese Tonart heißt G-Dur." },
  9: { 1: "Auch das c'' spielt man mit der Überblasklappe – wie das h'." },
  11: { 0: "Das d'' sitzt auf der vierten Linie.", 1: 'Je höher, desto wichtiger: gleichmäßige, schnelle Luft.' },
  13: { 1: "Das es' hat einen eigenen Griff. Diese Tonart heißt B-Dur." },
  14: { 1: 'Diese Tonart heißt D-Dur.' },
  15: { 0: "Das e'' liegt im vierten Zwischenraum, ganz oben im Notensystem.", 1: 'Hohe Töne brauchen Ausdauer: Zwischendurch Pausen machen und den Mund lockern.' },
};
/** Erklärung einer Stufe für das Instrument des Profils */
export function stageExplain(st) {
  const n = STAGES.indexOf(st) + 1;
  return stageText(st).concat(n && n === loudStage() ? 'Ab jetzt stehen in „Vom Blatt“ auch Lautstärke-Zeichen: p (Piano) heißt leise, f (Forte) heißt laut. Bewertet wird die Lautstärke nicht.' : [],
    n && n === hairStage() ? 'Neu in „Vom Blatt“ und „Tonleiter“ sind die Gabeln: < heißt lauter werden (Crescendo), > heißt leiser werden (Decrescendo).' : []);
}
function stageText(st) {
  const zug = STAGE_ZUG[STAGES.indexOf(st)] || {};
  const kl = STAGE_KL[STAGES.indexOf(st)] || {};
  if (isNatural() || isCello() || isGuitar() || isRecorder() || isVoice() || instShift()) return st.explain.slice();
  return st.explain.map((t, i) => byGrip(t, zug[i], kl[i]));
}
const TYPE_TIP_ZUG = {
  rhythmus: "Alles auf dem g' (Zug 1). Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.",
  ton: 'Über den Noten steht der Zug. Lange Töne ruhig und gerade halten. Bei den Bindungen (Bogen) nicht neu stoßen und den Zug nicht bewegen – nur Lippen und Luft wechseln den Ton.',
};
const TYPE_TIP_KLAPPEN = 'Lange Töne ruhig und gerade halten. Bei den Bindungen (Bogen) nur einmal anstoßen und weiterblasen, während die Finger wechseln.';
const TYPE_TIP_KL = {
  rhythmus: "Alles auf dem g'. Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.",
  ton: 'Lange Töne ruhig und gerade halten. Bei den Bindungen (Bogen) nicht neu anstoßen – die Töne weich verbinden.',
};

// Übungsarten. qpm = Zieltempo in Vierteln pro Minute
const BRASS_TYPES = [
  { id: 'blatt', title: 'Vom Blatt', icon: '👀', text: 'Jedes Mal neue Noten – lesen und spielen.',
    tip: 'Erst anschauen: Welche Tonart, welcher Takt, wo sind schwierige Stellen? Dann ▶ Los.' },
  { id: 'rhythmus', title: 'Rhythmus', icon: '🥁', text: 'Ein Ton – der Rhythmus ist die Aufgabe.',
    tip: 'Alles auf dem g\' (Griff 0). Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.' },
  { id: 'tonleiter', title: 'Tonleiter', icon: '🪜', text: 'Auf und ab, danach der Dreiklang.',
    tip: 'Gleichmäßig spielen, jeder Ton gleich lang. Auf die Vorzeichen am Anfang achten!' },
  { id: 'ton', title: 'Lange Töne & Bindungen', icon: '🌬️', text: 'Zum Aufwärmen: Ton halten, Lippen bewegen.',
    tip: 'Über den Noten steht der Griff. Lange Töne ruhig und gerade halten. Bei den Bindungen (Bogen) nicht neu stoßen – nur Lippen und Luft wechseln den Ton.' },
];
// Holzbläser (Klarinette, Querflöte, Saxofon; eigener Text seit 0.96.0, vorher stand hier auch bei der Klarinette „Lippen bewegen“)
const WOOD_TYPES = BRASS_TYPES.map((t) => (t.id === 'ton' ? { ...t, text: 'Ton ruhig halten, Töne weich verbinden.' } : t));
// Jagdhorn (seit 0.43.0): statt der Tonleiter die Naturtonreihe, Tipps ohne Griffe
const JAGD_TYPE = {
  rhythmus: { tip: 'Alles auf dem g\'. Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.' },
  tonleiter: { title: 'Naturtöne', text: 'Alle Naturtöne hinauf und hinunter.',
    tip: 'Gleichmäßig spielen, jeder Ton gleich lang. Nur Lippen und Luft wechseln den Ton – vorher kurz hören, wie er klingen soll.' },
  ton: { tip: 'Lange Töne ruhig und gerade halten. Bei den Bindungen (Bogen) nicht neu stoßen – nur Lippen und Luft wechseln den Ton.' },
};
const JAGD_TYPES = BRASS_TYPES.map((t) => Object.assign({}, t, JAGD_TYPE[t.id] || {}));
// Cello (seit 0.45.0): Rhythmus auf der leeren D-Saite, statt Bindungen lange Töne und Saitenwechsel
const CELLO_TYPE = {
  rhythmus: { tip: 'Alles auf der leeren D-Saite. Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.' },
  tonleiter: { tip: 'Gleichmäßig spielen, jeder Ton gleich lang. Auf die Vorzeichen am Anfang achten – und die Finger rund aufsetzen.' },
  ton: { title: 'Lange Töne & Saitenwechsel', icon: '🎻', text: 'Leere Saiten klingen lassen, Saiten wechseln.',
    tip: 'Jeden Ton so lange klingen lassen, wie er dauert. Beim Saitenwechsel ruhig bleiben. Mit dem Bogen: lange, gerade Striche, Abstrich und Aufstrich gleich lang.' },
};
const CELLO_TYPES = BRASS_TYPES.map((t) => Object.assign({}, t, CELLO_TYPE[t.id] || {}));
// Gitarre (seit 0.53.0): Rhythmus auf der leeren h-Saite, statt Bindungen leere Saiten und Saitenwechsel
const GUITAR_TYPE = {
  rhythmus: { tip: 'Alles auf der leeren h-Saite, mit Wechselschlag i – m. Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.' },
  tonleiter: { tip: 'Gleichmäßig spielen, jeder Ton gleich lang. Die Finger der linken Hand kurz hinter das Bundstäbchen setzen.' },
  ton: { title: 'Leere Saiten & Saitenwechsel', icon: '🎸', text: 'Saiten klingen lassen, Saiten wechseln.',
    tip: 'Jede Saite schön klingen lassen. Hohe Saiten mit Wechselschlag (i – m), die Basssaiten D, A und E mit dem Daumen. Beim Saitenwechsel bleibt die Hand ruhig.' },
};
const GUITAR_TYPES = BRASS_TYPES.map((t) => Object.assign({}, t, GUITAR_TYPE[t.id] || {}));
// Western-Gitarre (seit 0.87.0): Plektrum
const STEEL_TYPE = {
  rhythmus: { tip: 'Alles auf der leeren h-Saite. Viertel nach unten anschlagen, Achtel im Wechsel ab und auf. Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.' },
  ton: { tip: 'Jede Saite mit dem Plektrum nach unten anschlagen und schön klingen lassen. Beim Saitenwechsel bleibt die Hand ruhig.' },
};
const STEEL_TYPES = GUITAR_TYPES.map((t) => Object.assign({}, t, STEEL_TYPE[t.id] || {}));
// Rhythmus-Bausteine im Gitarren-Pfad: ab welcher Stufe (fehlt = dort noch nicht)
const GUITAR_CELL = { q: 1, h: 1, w: 1, qr: 3, hr: 3, ee: 10, dh: 12, dqe: 13 };
// Blockflöte (seit 0.71.0)
const RECORDER_TYPE = {
  rhythmus: { tip: "Alles auf dem h' (Daumen und Zeigefinger). Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen." },
  tonleiter: { text: 'Auf und ab, mit allen Tönen, die du kennst.', tip: 'Gleichmäßig spielen, jeder Ton gleich lang. Die Finger bleiben nah über den Löchern. Auf die Vorzeichen am Anfang achten!' },
  ton: { text: 'Ton ruhig halten, Töne weich verbinden.',
    tip: 'Über den Noten stehen die Löcher, die zu sind (0 = Daumen, ½0 = Daumen mit Spalt). Lange Töne ganz gleichmäßig pusten. Bei den Bindungen (Bogen) nur einmal anstoßen und weiterpusten, während die Finger wechseln.' },
};
const RECORDER_TYPES = BRASS_TYPES.map((t) => Object.assign({}, t, RECORDER_TYPE[t.id] || {}));
const RECORDER_CELL = { q: 1, h: 1, w: 1, qr: 2, hr: 2, ee: 4, dh: 6, dqe: 9, ssss: 15, ess: 15, sse: 15, cdq: 16, cqe: 16, ceee: 16, cdqr: 16, cdh: 16 };
// Gesang (seit 0.81.0)
const VOICE_TYPE = {
  blatt: { text: 'Jedes Mal neue Noten – lesen und singen.', tip: 'Erst anschauen: Wo geht es hoch, wo tief, wo ist ein Sprung? Den „🔔 Anfangston“ anhören, dann ▶ Los. Sing auf „nu“ oder „la“.' },
  rhythmus: { tip: "Alles auf dem g'. Sing „la“ und achte genau auf die Längen und Pausen – der Ball hilft beim Zählen." },
  tonleiter: { text: 'Auf und ab, wie auf einer Treppe.', tip: 'Jeder Ton gleich lang. Beim Hinuntersingen wird man leicht zu tief – denk bei jedem Ton nach oben.' },
  ton: { title: 'Lange Töne & Tonschritte', icon: '🌬️', text: 'Zum Einsingen: Ton halten, weich verbinden.',
    tip: 'Tief in den Bauch einatmen und den Ton auf „nu“ ganz ruhig halten. Bei den Bögen nicht absetzen – die Stimme gleitet weich zum nächsten Ton.' },
};
const VOICE_TYPES = BRASS_TYPES.map((t) => Object.assign({}, t, VOICE_TYPE[t.id] || {}));
const VOICE_CELL = { q: 1, h: 1, w: 1, qr: 2, hr: 2, ee: 4, dh: 6, dqe: 8, ssss: 13, ess: 13, sse: 13, cdq: 14, cqe: 14, ceee: 14, cdqr: 14, cdh: 14 };
export let TYPES = BRASS_TYPES;
export const typeById = (id) => TYPES.find((t) => t.id === id);

/** Lernpfad und Übungsarten zum Instrument des Profils wählen (nach setInstrument aufrufen) */
export function syncStages() {
  const nat = isNatural(), cello = isCello(), guitar = isGuitar(), recorder = isRecorder();
  if (isVoice()) { STAGES = VOICE_STAGES; TYPES = VOICE_TYPES; MAX_STAGE = STAGES.length; return MAX_STAGE; }
  STAGES = recorder ? recorderStages() : guitar ? (isSteel() ? STEEL_STAGES : GUITAR_STAGES) : cello ? CELLO_STAGES : nat ? JAGD_STAGES : inst().id === 'tenorsaxofon' ? tenorStages() : inst().id === 'oboe' ? oboeStages() : instShift() ? bassStages() : BRASS_STAGES;
  TYPES = recorder ? RECORDER_TYPES : guitar ? (isSteel() ? STEEL_TYPES : GUITAR_TYPES) : cello ? CELLO_TYPES : nat ? JAGD_TYPES : isReed() ? WOOD_TYPES : BRASS_TYPES;
  MAX_STAGE = STAGES.length;
  return MAX_STAGE;
}

// Was in Stufe n bekannt ist und was neu ist
export function stageConfig(n) {
  n = Math.max(1, Math.min(MAX_STAGE, n));
  let range = [0, 4], prevRange = [0, 4];
  let keys = [], only = null, pizz = false, fingers = null, home = null;
  const meters = [];
  for (let s = 1; s <= n; s++) {
    const st = STAGES[s - 1];
    if (st.range) { if (s === n) prevRange = range; range = st.range; only = st.only || null; home = st.home != null ? st.home : home; }
    if (st.keys) keys = st.replaceKeys ? st.keys.slice() : keys.concat(st.keys);
    if (st.meters) meters.push(...st.meters);
    if (st.pizz != null) pizz = st.pizz;
    if (st.fingers) fingers = st.fingers;
  }
  const st = STAGES[n - 1];
  // Jagdhorn: nur Naturtöne im Tonumfang (sortiert), Cello am Anfang: nur leere Saiten; sonst alle Stufen dazwischen
  const nat = isNatural(), cello = isCello(), guitar = isGuitar(), recorder = isRecorder();
  const allowed = nat ? NATURAL.filter((i) => i >= range[0] && i <= range[1]) : only;
  const newPitches = [];
  if (n > 1 && st.range) for (let i = range[0]; i <= range[1]; i++) if (i < prevRange[0] || i > prevRange[1]) newPitches.push(i);
  const cst = (c) => (isVoice() ? VOICE_CELL[c.id] || 99 : recorder ? RECORDER_CELL[c.id] || 99 : guitar ? GUITAR_CELL[c.id] || 99 : cello ? c.cst : nat ? c.jst : c.st);
  // Cello: nur Töne, die das Kind schon greifen kann (fingers = erlaubte Abstände zur leeren Saite)
  // Gitarre: fingers = erlaubte Bünde in der 1. Lage
  const okMidi = cello && fingers ? (m) => fingers.includes(celloOffset(m))
    : guitar && fingers ? (m) => fingers.includes(guitarFret(m))
    // Blockflöte: tiefes cis' (halbes Loch 7) kommt in den Übungen nicht vor
    : recorder ? (m) => m !== 61 && !!recorderGrip(m) : null;
  const pitches = st.focusPitches || (allowed ? newPitches.filter((i) => allowed.includes(i)) : newPitches);
  return {
    n, range, keys, meters, allowed, pizz: (cello && pizz) || guitar, okMidi, home,
    cells: CELLS.filter((c) => cst(c) <= n),
    focus: {
      cells: n > 1 ? CELLS.filter((c) => cst(c) === n).map((c) => c.id) : [],
      pitches: n > 1 ? pitches : [],
      key: n > 1 && st.keys ? st.keys[0] : n > 1 && st.focusKey ? st.focusKey : null,
      meter: n > 1 && st.meters ? st.meters[0] : null,
    },
  };
}

// ---------- Zufall mit Startwert ----------
export function rngFrom(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
export function pickWeighted(rng, items, weight) {
  const ws = items.map(weight);
  let r = rng() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

// ---------- Rhythmus ----------
const beatsPerBar = (meter) => (meter === '4/4' ? 4 : meter === '3/4' ? 3 : 2);
function fits(c, pos, meter) {
  if (c.b === 1) return true;
  if (meter === '4/4') return c.b === 2 ? pos % 2 === 0 : c.b === 4 ? pos === 0 : false;
  if (meter === '3/4') return c.b === 2 ? pos <= 1 : c.b === 3 ? pos === 0 : false;
  return c.b === 2 && pos === 0;   // 6/8
}

// Takte aus Bausteinen würfeln. Ergebnis: Liste von Takten, jeder Takt = Liste von Bausteinen
function rhythmBars(rng, cfg, meter, count) {
  const kind = meter === '6/8' ? 'c' : 's';
  const known = cfg.cells.filter((c) => c.k === kind);
  const bpb = beatsPerBar(meter);
  const bars = [];
  for (let b = 0; b < count; b++) {
    const bar = [];
    let pos = 0;
    while (pos < bpb) {
      const cand = known.filter((c) => c.b <= bpb - pos && fits(c, pos, meter) && !(b === 0 && pos === 0 && c.d[0] < 0));
      const c = pickWeighted(rng, cand, (x) => x.w * (cfg.focus.cells.includes(x.id) ? 3 : 1));
      bar.push(c);
      pos += c.b;
    }
    bars.push(bar);
  }
  return bars;
}

// Bausteine → Ereignisse { len, rest }
function cellEvents(bars) {
  const ev = [];
  bars.forEach((bar) => bar.forEach((c) => c.d.forEach((d) => ev.push({ len: Math.abs(d), rest: d < 0, cell: c.id }))));
  return ev;
}

// ---------- Melodie ----------
function tonicsIn(range, key) {
  const t = KEYS[key].tonic, out = [];
  for (let i = range[0]; i <= range[1]; i++) if (mod7(i) === t) out.push(i);
  return out;
}
const nearest = (list, x) => list.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));

// Jagdhorn: Schritte zwischen benachbarten Naturtönen (Positionen in cfg.allowed), Schluss auf einem c
function naturalMelody(rng, cfg, count) {
  const A = cfg.allowed;
  const isFocus = (i) => cfg.focus.pitches.includes(i);
  const steps = [[0, 1], [1, 5], [-1, 5], [2, 0.8], [-2, 0.8]];   // Sprünge über einen Naturton hinweg seltener
  let p = Math.min(1, A.length - 1);   // Start auf dem g'
  const out = [A[p]];
  for (let k = 1; k < count; k++) {
    const cand = steps.map(([s, w]) => [p + s, w]).filter(([q]) => q >= 0 && q < A.length);
    p = pickWeighted(rng, cand, ([q, w]) => w * (isFocus(A[q]) ? 3 : 1))[0];
    out.push(A[p]);
  }
  if (count >= 2) {
    // Schluss auf einem c (Jagdhorn) bzw. auf dem Schlusston der Stufe (Cello: leere D-Saite)
    const tonics = cfg.home != null ? [cfg.home] : A.filter((i) => mod7(i) === 0);
    out[count - 1] = nearest(tonics, out[count - 2]);
  }
  return { pitches: out, isFocus };
}

function melodyFor(rng, cfg, key, count) {
  if (cfg.allowed) return naturalMelody(rng, cfg, count);
  const [lo, hi] = cfg.range;
  const altered = Object.keys(KEYS[key].acc).map(Number);
  const focusKey = cfg.focus.key === key;
  const isFocus = (i) => cfg.focus.pitches.includes(i) || (focusKey && altered.includes(mod7(i)));
  const ok = (j) => !cfg.okMidi || cfg.okMidi(midiOf(j, key));   // Cello: nur schon bekannte Griffe
  const tonics = tonicsIn(cfg.range, key).filter(ok);
  const steps = [[0, 1], [1, 5], [-1, 5], [2, 2.5], [-2, 2.5], [3, 1], [-3, 1]];
  if (cfg.n >= 3) steps.push([4, 0.6], [-4, 0.6]);
  let i = nearest(tonics, (lo + hi) / 2);
  const out = [i];
  for (let k = 1; k < count; k++) {
    const cand = steps.map(([s, w]) => [i + s, w]).filter(([j]) => j >= lo && j <= hi && ok(j));
    i = pickWeighted(rng, cand, ([j, w]) => w * (isFocus(j) ? 3 : 1))[0];
    out.push(i);
  }
  // Schluss: Grundton, davor ein Nachbarton (klingt nach „fertig“)
  if (count >= 2) {
    const last = nearest(tonics, out[count - 2]);
    out[count - 1] = last;
    if (count >= 3) {
      const opts = [last + 1, last - 1].filter((j) => j >= lo && j <= hi && ok(j));
      if (opts.length) out[count - 2] = nearest(opts, out[count - 3]);
    }
  }
  return { pitches: out, isFocus };
}

// ---------- ABC schreiben ----------
const PIECES = [16, 12, 8, 6, 4, 3, 2, 1];
function writeAbc(events, meter, key, pizz) {
  const bar = meter === '4/4' ? 16 : 12;
  const beat = meter === '6/8' ? 6 : 4;
  let pos = 0, body = '', bars = 0, prev = null;
  for (const ev of events) {
    let left = ev.len, first = true;
    while (left > 0) {
      const room = bar - (pos % bar);
      const len = PIECES.find((p) => p <= Math.min(left, room));
      const more = left - len > 0;
      const short = !ev.rest && len < 4;
      const sameBeat = prev && prev.short && short && Math.floor(prev.pos / beat) === Math.floor(pos / beat);
      if (body && !/\s$/.test(body) && !sameBeat) body += ' ';
      let txt = '';
      if (ev.rest) txt = 'z' + (len === 1 ? '' : len);
      else {
        if (first && ev.slurStart) txt += '(';
        if (first && ev.dyn) txt += ev.dyn;
        if (first && ev.ann && gripShort(ev.ann)) txt += `"^${gripShort(ev.ann)}"`;
        txt += (ev.abc || abcName(ev.i)) + (len === 1 ? '' : len);
        if (more) txt += '-';
        if (!more && ev.slurEnd) txt += ')';
      }
      body += txt;
      prev = { short, pos };
      left -= len; pos += len; first = false;
      if (pos % bar === 0) { bars++; body += bars % 4 === 0 ? ' |\n' : ' | '; prev = null; }
    }
  }
  body = body.replace(/[\s|]+$/, '') + ' |]';
  if (pizz) body = '"^pizz."' + body;   // Cello gezupft: steht über der ersten Note
  return withClef(`X:1\nM:${meter}\nL:1/16\nK:${KEYS[key].abc}\n${body}`);
}

// Bis zum Taktende mit einer Pause auffüllen (damit der Schlusston auf der Eins beginnt)
function padToBar(events, meter) {
  const bar = meter === '4/4' ? 16 : 12;
  const used = events.reduce((s, e) => s + e.len, 0) % bar;
  if (used) events.push({ len: bar - used, rest: true });
}

// ---------- Die vier Übungsarten ----------
function chooseMeter(rng, cfg) {
  if (cfg.focus.meter && rng() < 0.75) return cfg.focus.meter;
  return pickWeighted(rng, cfg.meters, (m) => (m === '4/4' ? 2 : 1));
}
function chooseKey(rng, cfg) {
  if (cfg.focus.key && rng() < 0.75) return cfg.focus.key;
  return pick(rng, cfg.keys);
}
const countIf = (arr, fn) => arr.reduce((s, x) => s + (fn(x) ? 1 : 0), 0);

function genBlatt(rng, cfg) {
  let best = null;
  for (let tries = 0; tries < 60; tries++) {
    const meter = chooseMeter(rng, cfg);
    const key = chooseKey(rng, cfg);
    const ev = cellEvents(rhythmBars(rng, cfg, meter, 7));
    ev.push({ len: FINAL[meter][0], rest: false, cell: 'final' });
    const notes = ev.filter((e) => !e.rest);
    const mel = melodyFor(rng, cfg, key, notes.length);
    notes.forEach((e, k) => { e.i = mel.pitches[k]; });
    const okCells = !cfg.focus.cells.length || countIf(ev, (e) => cfg.focus.cells.includes(e.cell)) >= 3;
    const needPitch = cfg.focus.pitches.length > 0 || (cfg.focus.key === key && key !== 'Am');   // a-Moll: keine eigenen Töne
    const okPitch = !needPitch || countIf(notes, (e) => mel.isFocus(e.i)) >= 2;
    best = { events: ev, meter, key };
    if (okCells && okPitch) break;
  }
  return best;
}

// Lautstärke-Zeichen (seit 0.100.0): ab loudStage() leise und laut, ab hairStage() dazu die Gabeln. Eigener Zufall,
// damit die Noten zu einem Startwert gleich bleiben. Die Blockflöte bekommt keine Gabeln (lauter heißt dort auch höher).
export const loudStage = () => Math.ceil(MAX_STAGE * 0.3);
export const hairStage = () => (isRecorder() ? 99 : Math.ceil(MAX_STAGE * 0.5));
const LOUD_PLANS = [[['p', 0], ['f', 4]], [['f', 0], ['p', 4]], [['mf', 0], ['p', 4]], [['p', 0], ['mf', 4]]];
const HAIR_PLANS = [[['p', 0], ['<', 2, 3], ['f', 4]], [['f', 0], ['>', 2, 3], ['p', 4]], [['p', 0], ['f', 4], ['>', 6, 7]], [['mf', 0], ['>', 2, 3], ['p', 4], ['<', 6, 7]]];
/** Plan für acht Takte: [[Zeichen, Takt (ab 0)] oder ['<' | '>', erster, letzter Takt]], [] = ohne Zeichen */
export function loudPlan(rng, n, from, hair) { return n < from ? [] : pick(rng, n >= hair && rng() < 0.7 ? HAIR_PLANS : LOUD_PLANS); }
const HAIR = { '<': 'crescendo', '>': 'diminuendo' };
/** Zeichen an die Noten hängen. notes: [{ bar, set(text) }] in Spielreihenfolge, ohne Pausen */
export function applyLoud(plan, notes) {
  plan.forEach(([sign, a, b]) => {
    if (!HAIR[sign]) { const x = notes.find((e) => e.bar >= a); if (x) x.set(`!${sign}!`); return; }
    const inside = notes.filter((e) => e.bar >= a && e.bar <= b);
    if (inside.length < 3) return;
    inside[0].set(`!${HAIR[sign]}(!`);
    inside[inside.length - 1].set(`!${HAIR[sign]})!`);
  });
}
function addLoud(g, type, n, rng) {
  if (type === 'blatt') {
    const len = g.meter === '4/4' ? 16 : 12, notes = [];
    let pos = 0;
    g.events.forEach((e) => { if (!e.rest) notes.push({ bar: Math.floor(pos / len), set: (t) => { e.dyn = (e.dyn || '') + t; } }); pos += e.len; });
    applyLoud(loudPlan(rng, n, loudStage(), hairStage()), notes);
  } else if (type === 'tonleiter' && g.octave && n >= hairStage()) {
    // Die Tonleiter hinauf lauter, oben laut, hinunter leiser
    [[0, '!p!!crescendo(!'], [6, '!crescendo)!'], [7, '!f!'], [8, '!diminuendo(!'], [13, '!diminuendo)!']].forEach(([i, t]) => { g.events[i].dyn = t; });
  }
}

function genRhythmus(rng, cfg) {
  let best = null;
  for (let tries = 0; tries < 60; tries++) {
    const meter = chooseMeter(rng, cfg);
    const ev = cellEvents(rhythmBars(rng, cfg, meter, 7));
    ev.push({ len: FINAL[meter][0], rest: false, cell: 'final' });
    ev.forEach((e) => { if (!e.rest) e.i = rhythmIndex(); });   // alles auf g' (Griff 0), Cello: leere D-Saite, Gitarre: leere h-Saite, Blockflöte: h', Tenorsaxofon: angezeigtes g'
    best = { events: ev, meter, key: 'C' };
    if (!cfg.focus.cells.length || countIf(ev, (e) => cfg.focus.cells.includes(e.cell)) >= 4) break;
  }
  return best;
}

/** Ton der Rhythmus-Übungen als Stufen-Index (in B-Notation) */
const rhythmIndex = () => (isCello() ? -6 : isGuitar() || isRecorder() ? 6 : { tenorsaxofon: -3, oboe: -2 }[inst().id] || 4);
function genTonleiter(rng, cfg) {
  if (cfg.allowed) {
    // Jagdhorn: alle Naturtöne hinauf und hinunter, bei wenigen Tönen zweimal; Schluss auf dem c'
    const A = cfg.allowed;
    const once = [...A, ...A.slice(0, -1).reverse()];
    const path = A.length < 4 ? [...once, ...once.slice(1)] : once;
    const u = cfg.n >= 4 && rng() < 0.5 ? 2 : 4;
    const ev = path.slice(0, -1).map((i) => ({ len: u, i }));
    padToBar(ev, '4/4');
    ev.push({ len: 16, i: A[0] });
    return { events: ev, meter: '4/4', key: 'C' };
  }
  const key = cfg.focus.key || pick(rng, cfg.keys);
  const [lo, hi] = cfg.range;
  const ok = (j) => !cfg.okMidi || cfg.okMidi(midiOf(j, key));   // Cello: nur schon bekannte Griffe
  const tonics = tonicsIn(cfg.range, key).filter(ok);
  // Eine ganze Oktave, wenn sie in den Tonumfang passt – sonst vom Grundton hinauf bis zum höchsten Ton,
  // hinunter bis zum tiefsten und zurück zum Grundton.
  const octaveOk = (t) => { for (let j = t; j <= t + 7; j++) if (!ok(j)) return false; return true; };
  const full = tonics.find((t) => t + 7 <= hi && octaveOk(t));
  const path = [];
  let t;
  if (full !== undefined) {
    t = full;
    for (let i = t; i <= t + 7; i++) path.push(i);
    for (let i = t + 6; i >= t; i--) path.push(i);
  } else {
    t = tonics[0];
    for (let i = t; i <= hi; i++) if (ok(i)) path.push(i);
    for (let i = hi - 1; i >= lo; i--) if (ok(i)) path.push(i);
    for (let i = lo + 1; i <= t; i++) if (ok(i)) path.push(i);
  }
  const u = cfg.n >= 4 && rng() < 0.5 ? 2 : 4;   // Viertel oder (ab Stufe 4) Achtel
  const ev = path.slice(0, -1).map((i) => ({ len: u, i }));
  // Dreiklang (ab Stufe 3): alle Dreiklangstöne im Tonumfang hinauf, hinunter und zurück zum Grundton
  if (cfg.n >= 3) {
    padToBar(ev, '4/4');
    const tonic = KEYS[key].tonic, chord = [];
    for (let i = lo; i <= hi; i++) if ([0, 2, 4].includes(mod7(i - tonic)) && ok(i)) chord.push(i);
    const ti = chord.indexOf(t);
    const arp = [...chord, ...chord.slice(0, -1).reverse(), ...chord.slice(1, ti + 1)];
    arp.slice(0, -1).forEach((i) => ev.push({ len: 4, i }));
  }
  padToBar(ev, '4/4');
  ev.push({ len: 16, i: t });
  return { events: ev, meter: '4/4', key, octave: full !== undefined };
}

function knownMidis(cfg) {
  const set = new Set();
  cfg.keys.forEach((k) => { for (let i = cfg.range[0]; i <= cfg.range[1]; i++) set.add(midiOf(i, k)); });
  return set;
}

function genTon(rng, cfg) {
  if (isCello()) return genTonCello(rng, cfg);
  if (isGuitar()) return genTonGuitar(rng, cfg);
  if (isRecorder() || isVoice() || isKeyed()) return genTonRecorder(rng, cfg);   // Gesang (seit 0.81.0), Querflöte und Saxofon (seit 0.96.0): dieselbe Übung ohne Griffe
  if (cfg.allowed) return genTonNatural(rng, cfg);
  const known = knownMidis(cfg);
  // Neue Töne der Stufe (als MIDI) – die werden bevorzugt geübt
  const focus = new Set(cfg.focus.pitches.map((i) => midiOf(i, 'C')));
  if (cfg.focus.key) {
    const acc = KEYS[cfg.focus.key].acc;
    for (let i = cfg.range[0]; i <= cfg.range[1]; i++) if (acc[mod7(i)]) focus.add(midiOf(i, cfg.focus.key));
  }
  const std = [...known].filter((m) => valveGrip(m));
  // Lange Töne: c', dann die neuen Töne, dann zufällige bekannte – 4 verschiedene
  const tones = [60];
  [...focus].forEach((m) => { if (tones.length < 4 && known.has(m) && !tones.includes(m)) tones.push(m); });
  while (tones.length < 4) {
    const m = pick(rng, std);
    if (!tones.includes(m)) tones.push(m);
  }
  const ev = [];
  tones.forEach((m) => { ev.push({ len: 12, abc: abcMidi(m), midi: m, ann: valveGrip(m) }, { len: 4, rest: true }); });
  // Lippenbindungen: zwei Nachbar-Naturtöne mit demselben Griff, beide bekannt
  const pairs = [];
  Object.entries(harmonics()).forEach(([g, list]) => {
    for (let k = 0; k + 1 < list.length; k++) {
      const a = list[k], b = list[k + 1];
      if (known.has(a) && known.has(b) && valveGrip(a) === g && valveGrip(b) === g) pairs.push([a, b, g]);
    }
  });
  pairs.sort((p, q) => (focus.has(q[0]) || focus.has(q[1]) ? 1 : 0) - (focus.has(p[0]) || focus.has(p[1]) ? 1 : 0) || rng() - 0.5);
  const chosen = pairs.slice(0, 2);
  chosen.forEach(([a, b, g], k) => {
    const A = abcMidi(a), B = abcMidi(b);
    ev.push({ len: 8, abc: A, midi: a, ann: g, slurStart: true }, { len: 8, abc: B, midi: b, slurEnd: true });
    ev.push({ len: 8, abc: B, midi: b, slurStart: true }, { len: 8, abc: A, midi: a, slurEnd: true });
    ev.push({ len: 8, abc: A, midi: a, slurStart: true }, { len: 8, abc: B, midi: b, slurEnd: true });
    ev.push({ len: k === chosen.length - 1 ? 16 : 12, abc: A, midi: a });
    if (k < chosen.length - 1) ev.push({ len: 4, rest: true });
  });
  return { events: ev, meter: '4/4', key: 'C' };
}

// Jagdhorn: lange Töne auf allen bekannten Naturtönen, Lippenbindungen zwischen Nachbar-Naturtönen
function genTonNatural(rng, cfg) {
  const A = cfg.allowed.map((i) => midiOf(i, 'C'));
  const focus = new Set(cfg.focus.pitches.map((i) => midiOf(i, 'C')));
  const tones = [A[0]];
  [...focus].forEach((m) => { if (tones.length < 4 && !tones.includes(m)) tones.push(m); });
  A.forEach((m) => { if (tones.length < 4 && !tones.includes(m)) tones.push(m); });
  const ev = [];
  tones.forEach((m) => { ev.push({ len: 12, abc: abcMidi(m), midi: m }, { len: 4, rest: true }); });
  const pairs = [];
  for (let k = 0; k + 1 < A.length; k++) pairs.push([A[k], A[k + 1]]);
  pairs.sort((p, q) => (focus.has(q[0]) || focus.has(q[1]) ? 1 : 0) - (focus.has(p[0]) || focus.has(p[1]) ? 1 : 0) || rng() - 0.5);
  const chosen = pairs.slice(0, 2);
  chosen.forEach(([a, b], k) => {
    const X = abcMidi(a), Y = abcMidi(b);
    ev.push({ len: 8, abc: X, midi: a, slurStart: true }, { len: 8, abc: Y, midi: b, slurEnd: true });
    ev.push({ len: 8, abc: Y, midi: b, slurStart: true }, { len: 8, abc: X, midi: a, slurEnd: true });
    ev.push({ len: 8, abc: X, midi: a, slurStart: true }, { len: 8, abc: Y, midi: b, slurEnd: true });
    ev.push({ len: k === chosen.length - 1 ? 16 : 12, abc: X, midi: a });
    if (k < chosen.length - 1) ev.push({ len: 4, rest: true });
  });
  return { events: ev, meter: '4/4', key: 'C' };
}

// Cello (seit 0.45.0): lange Töne auf den leeren Saiten der Stufe, dann Saitenwechsel zwischen Nachbarsaiten
// (Halbe, hin und her), Schluss auf der D-Saite. Keine Bindungen – das kommt erst mit mehr Bogen-Übung.
function genTonCello(rng, cfg) {
  const opens = CELLO_STRINGS.map(([, m]) => m).filter((m) => m >= midiOf(cfg.range[0], 'C') && m <= midiOf(cfg.range[1], 'C')).reverse();
  const ev = [];
  const tones = opens.slice(0, 4);
  // bei nur zwei Saiten jede zweimal
  (tones.length < 3 ? tones.concat(tones) : tones).forEach((m) => { ev.push({ len: 12, abc: abcMidi(m), midi: m }, { len: 4, rest: true }); });
  const pairs = [];
  for (let k = 0; k + 1 < opens.length; k++) pairs.push([opens[k], opens[k + 1]]);
  pairs.sort(() => rng() - 0.5);
  pairs.slice(0, 2).forEach(([a, b]) => {
    [a, b, a, b].forEach((m) => ev.push({ len: 8, abc: abcMidi(m), midi: m }));
  });
  padToBar(ev, '4/4');
  ev.push({ len: 16, abc: abcMidi(50), midi: 50 });
  return { events: ev, meter: '4/4', key: 'C' };
}

// Gitarre (seit 0.53.0): jede bekannte leere Saite einmal lang klingen lassen (von hoch nach tief), dann Saitenwechsel
// zwischen Nachbarsaiten in Vierteln (Wechselschlag), Schluss auf der h-Saite.
function genTonGuitar(rng, cfg) {
  const lo = midiOf(cfg.range[0], 'C'), hi = midiOf(cfg.range[1], 'C');
  const only = cfg.allowed ? cfg.allowed.map((i) => midiOf(i, 'C')) : null;
  const opens = GUITAR_STRINGS.map(([, m]) => m).filter((m) => m >= lo && m <= hi && (!only || only.includes(m)));
  const ev = [];
  (opens.length < 3 ? opens.concat(opens) : opens).forEach((m) => { ev.push({ len: 12, abc: abcMidi(m), midi: m }, { len: 4, rest: true }); });
  const pairs = [];
  for (let k = 0; k + 1 < opens.length; k++) pairs.push([opens[k], opens[k + 1]]);
  pairs.sort(() => rng() - 0.5);
  pairs.slice(0, 2).forEach(([a, b]) => {
    [a, b, a, b, a, b, a, b].forEach((m) => ev.push({ len: 4, abc: abcMidi(m), midi: m }));
  });
  padToBar(ev, '4/4');
  ev.push({ len: 16, abc: abcMidi(71), midi: 71 });
  return { events: ev, meter: '4/4', key: 'C' };
}

// Blockflöte (seit 0.71.0): vier lange Töne (das Neue zuerst), dann weiche Bindungen zwischen Nachbartönen
const recorderGripOf = recorderGrip;
function genTonRecorder(rng, cfg) {
  const idx = cfg.allowed || Array.from({ length: cfg.range[1] - cfg.range[0] + 1 }, (_, k) => cfg.range[0] + k);
  const key = cfg.focus.key || 'C';
  const recorderGrip = isVoice() || isKeyed() ? () => undefined : recorderGripOf;
  const known = [...new Set(idx.map((i) => midiOf(i, key)).filter(cfg.okMidi || (() => true)))];
  const focus = new Set(cfg.focus.pitches.map((i) => midiOf(i, key)));
  idx.forEach((i) => { if (cfg.focus.key && KEYS[key].acc[mod7(i)] && known.includes(midiOf(i, key))) focus.add(midiOf(i, key)); });
  const tones = [...focus].slice(0, 3);
  while (tones.length < Math.min(4, known.length)) { const m = pick(rng, known); if (!tones.includes(m)) tones.push(m); }
  const ev = [];
  tones.forEach((m) => { ev.push({ len: 12, abc: abcMidi(m), midi: m, ann: recorderGrip(m) }, { len: 4, rest: true }); });
  const pairs = known.slice(1).map((b, k) => [known[k], b]);
  const hot = (p) => (focus.has(p[0]) || focus.has(p[1]) ? 1 : 0);
  pairs.sort((p, q) => hot(q) - hot(p) || rng() - 0.5);
  const chosen = pairs.slice(0, 2);
  chosen.forEach(([a, b], k) => {
    const A = abcMidi(a), B = abcMidi(b);
    ev.push({ len: 8, abc: B, midi: b, ann: recorderGrip(b), slurStart: true }, { len: 8, abc: A, midi: a, slurEnd: true });
    // Griff nur am Taktanfang, zwei nebeneinander würden sich überlappen
    ev.push({ len: 8, abc: A, midi: a, ann: recorderGrip(a), slurStart: true }, { len: 8, abc: B, midi: b, slurEnd: true });
    ev.push({ len: 8, abc: B, midi: b, slurStart: true }, { len: 8, abc: A, midi: a, slurEnd: true });
    ev.push({ len: k === chosen.length - 1 ? 16 : 12, abc: A, midi: a });
    if (k < chosen.length - 1) ev.push({ len: 4, rest: true });
  });
  return { events: ev, meter: '4/4', key: 'C' };
}

const GEN = { blatt: genBlatt, rhythmus: genRhythmus, tonleiter: genTonleiter, ton: genTon };
const QPM = { blatt: 84, rhythmus: 88, tonleiter: 92, ton: 72 };

// ---------- Übung als „Lied“ für die Üben-Ansicht ----------
export const exerciseId = (stage, type) => `ue-${stage}-${type}`;
export function parseExerciseId(id) {
  const m = /^ue-(\d+)-([a-z]+)$/.exec(id || '');
  if (!m) return null;
  const stage = Number(m[1]), type = typeById(m[2]);
  return stage >= 1 && stage <= MAX_STAGE && type ? { stage, type } : null;
}
export function exerciseTitle(id) {
  const p = parseExerciseId(id);
  return p ? `${p.type.title} · Stufe ${p.stage}` : null;
}

// Erzeugt die Übung. Gleicher seed = gleiche Noten.
// loud: false = ohne Lautstärke-Zeichen (Einstiegstest)
export function makeExercise(id, seed, { loud = true } = {}) {
  const p = parseExerciseId(id);
  if (!p) return null;
  const cfg = stageConfig(p.stage);
  const rng = rngFrom(seed * 7919 + p.stage * 131 + p.type.id.length);
  const g = GEN[p.type.id](rng, cfg);
  if (loud) addLoud(g, p.type.id, p.stage, rngFrom(seed * 31 + p.stage * 17 + 5));
  let qpm = QPM[p.type.id];
  if (p.type.id !== 'ton' && g.events.some((e) => e.len === 1)) qpm = 72;   // mit Sechzehnteln etwas ruhiger
  if (p.type.id === 'tonleiter' && g.events.some((e) => e.len === 2)) qpm = 76;
  const abc = writeAbc(g.events, g.meter, g.key, cfg.pizz && !isGuitar());   // „pizz.“ nur beim Cello
  const midis = g.events.filter((e) => !e.rest).map((e) => (e.midi !== undefined ? e.midi : midiOf(e.i, g.key)));
  const lo = Math.min(...midis), hi = Math.max(...midis);
  return {
    id, title: exerciseTitle(id), group: 'uebung', qpm,
    key: KEYS[g.key].name, signs: g.key === 'C' && p.type.id === 'ton' ? 'nach Bedarf' : KEYS[g.key].signs,
    range: `${rawNoteName(lo)} – ${rawNoteName(hi)}`,   // B-Notation, angezeigt über shownInfo (concert.js)
    source: p.type.id === 'blatt' || p.type.id === 'rhythmus'
      ? 'Übung von Notenfink – mit „🎲 Neue Noten“ jedes Mal anders'
      : 'Übung von Notenfink',
    check: false, abc, pizz: cfg.pizz,
    exercise: { stage: p.stage, type: p.type.id, tip: instShift() && p.type.id === 'rhythmus'
      ? `Alles auf dem ${noteName(midiOf(rhythmIndex(), 'C'))}${isKeyed() ? '' : ` (${usesSlide() ? 'Zug 1' : 'Griff 0'})`}. Achte genau auf die Längen und Pausen – der Ball hilft beim Zählen.`
      : isKeyed() && p.type.id === 'ton' ? TYPE_TIP_KLAPPEN : byGrip(p.type.tip, TYPE_TIP_ZUG[p.type.id], TYPE_TIP_KL[p.type.id], p.type.tip) },
  };
}

// Beispiel einer Stufe als „Lied“ (nur zum Anhören auf der Erklär-Seite)
// Schwierigkeit eines Lieds (seit 0.65.0, docs/plan-lieder-einmal.md): erste Stufe des Lernpfads (des jetzigen
// Instruments), ab der alle Töne, die Tonart, die Taktart und alle Notenlängen bekannt sind. null = noch nicht im
// Lernpfad. abc = notiertes ABC; gezählt wird die erste Stimme. Ergebnis je ABC und Lernpfad gemerkt.
const METER_STAGE = { '2/4': '4/4', '2/2': '4/4', '4/4': '4/4', '3/4': '3/4', '6/8': '6/8', '3/8': '6/8', '9/8': '6/8', '12/8': '6/8' };
const KEY_ID = { C: 'C', F: 'F', G: 'G', Bb: 'Bb', D: 'D', Am: 'Am' };
const PC_OF = { C: 0, D: 2, Eb: 3, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11 };
const KEY_PC = { 0: 'C', 2: 'D', 5: 'F', 7: 'G', 10: 'Bb' };
const stageCache = new Map();
// shift (seit 0.71.0, Blockflöte): Halbtöne, um die das Lied fürs Instrument verschoben wird – ohne es umzuschreiben.
export function songStage(abc, shift = 0) {
  const ck = `${shift}|${germanFingers()}|${STAGES[0].title}|${STAGES.length}|${abc}`;
  if (stageCache.has(ck)) return stageCache.get(ck);
  let res = null;
  try {
    const tune = window.ABCJS.parseOnly(abc)[0];
    const m = tune.getMeterFraction();
    const meter = METER_STAGE[`${m.num}/${m.den}`] || null;
    const km = /^K:\s*([A-G][b#]?)(m(?:in)?)?\b/m.exec(abc);
    const key = km ? KEY_ID[shift && !km[2] ? KEY_PC[(((PC_OF[km[1]] + shift) % 12) + 12) % 12] : km[1] + (km[2] ? 'm' : '')] : null;
    tune.setUpAudio({ chordsOff: true });
    const notes = [];
    let trip = false;
    tune.lines.forEach((line) => {
      if (!line.staff || !line.staff[0]) return;
      line.staff[0].voices[0].forEach((el) => {
        if (el.el_type !== 'note') return;
        if (el.startTriplet) trip = true;
        const len = Math.round((el.duration || 0) * 16 * 100) / 100;
        notes.push({ rest: !!el.rest || !el.pitches, len, trip,
          i: el.pitches && el.pitches[0] ? el.pitches[0].pitch : null,
          midi: el.midiPitches && el.midiPitches[0] ? el.midiPitches[0].pitch : null });
        if (el.endTriplet) trip = false;
      });
    });
    if (meter && key && notes.length && !notes.some((n) => n.trip)) {
      for (let n = 1; n <= MAX_STAGE && res === null; n++) {
        const cfg = stageConfig(n);
        // Blockflöte (seit 0.71.0): G- oder F-Dur darf früher kommen, wenn kein fis bzw. b vorkommt (prüft pcs unten)
        if (!cfg.keys.includes(key) && !isRecorder() && !isVoice()) continue;
        if (!cfg.meters.includes(meter)) continue;
        const pcs = new Set();
        cfg.keys.forEach((k) => { for (let i = 0; i < 7; i++) pcs.add(midiOf(i, k) % 12); });
        const lens = new Set(), rests = cfg.cells.some((c) => c.d.some((x) => x < 0));
        cfg.cells.forEach((c) => c.d.forEach((x) => lens.add(Math.abs(x))));
        if (lens.has(1) && lens.has(6)) lens.add(3);   // punktierte Achtel = Sechzehntel + Punkt
        const fits = notes.every((x) => {
          if (!lens.has(x.len)) return false;
          if (x.rest) return rests;
          if (shift) {   // Ton in einer bekannten Tonart auf einer bekannten Stufe suchen
            if (x.midi === null) return true;   // Ende eines Haltebogens
            const m = x.midi + shift;
            if (cfg.okMidi && !cfg.okMidi(m)) return false;
            for (let i = cfg.range[0]; i <= cfg.range[1]; i++) {
              if ((!cfg.allowed || cfg.allowed.includes(i)) && cfg.keys.some((k) => midiOf(i, k) === m)) return true;
            }
            return false;
          }
          if (x.i === null || x.i < cfg.range[0] || x.i > cfg.range[1]) return false;
          if (cfg.allowed && !cfg.allowed.includes(x.i)) return false;
          if (cfg.okMidi && x.midi !== null && !cfg.okMidi(x.midi)) return false;   // Blockflöte: Griff noch nicht im Lernpfad
          return x.midi === null || pcs.has(((x.midi % 12) + 12) % 12);
        });
        if (fits) res = n;
      }
    }
  } catch (err) { res = null; }
  stageCache.set(ck, res);
  return res;
}

export function stageExample(n) {
  const ex = STAGES[n - 1].example;
  return {
    id: `beispiel-${n}`, title: STAGES[n - 1].title, group: 'beispiel', qpm: 80,
    abc: withClef(`X:1\nM:${ex.m}\nL:1/16\nK:${KEYS[ex.k].abc}\n${ex.abc}`), pizz: stageConfig(n).pizz,
  };
}
