// Akkorde für die Klavierbegleitung: lesen, transponieren, deutsch (H/B) oder englisch schreiben.
// Kern aus SoulTape Stage (js/chordpro.js: parseChord, formatChord, prefersFlats) übernommen und gekürzt.
//
// In den Liedern (js/songs.js) stehen die Akkorde als ABC-Akkordsymbole ("C", "G7", "Dm") in NOTIERTER
// Tonart, passend zu den Trompetennoten, und werden seit 0.7.1 auch so angezeigt (steps = 0). Das Klavier
// transponiert selbst (Trompete in B: „Transpose −2“). Intern immer englisch (Bb, B), angezeigt wie eingestellt.

const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
// Tonarten (Halbton 0 = C … 11 = B), die üblicherweise mit b statt # geschrieben werden
const FLAT_MAJOR = new Set([1, 3, 5, 8, 10]);        // Db Eb F Ab Bb
const FLAT_MINOR = new Set([0, 2, 3, 5, 7, 10]);     // Cm Dm Ebm Fm Gm Bbm

const CHORD_RE = /^([A-H])(#|b)?([^/\s]*)(?:\/([A-H])(#|b)?)?$/;
const SUFFIX_OK = /^(m|min|maj|M|dim|aug|sus|add|no|°|ø|\+|-|\(|\)|,|#|b|\d)*$/;
const semiOf = (root, acc) => (BASE[root] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12;

/** Eingabe in der eingestellten Schreibweise → englisch (deutsch: B → Bb, H → B). null, wenn es kein Akkord ist. */
export function chordFromInput(raw, notation = 'de') {
  let t = String(raw || '').trim().replace(/\s+/g, '');
  if (!t) return '';
  if (notation === 'de') t = t.replace(/(^|\/)([BH])(b?)/g, (all, pre, r, b) => pre + (r === 'H' ? 'B' : 'Bb'));
  return parseChord(t) ? t : null;
}

/** Zerlegt einen Akkord (englische Schreibweise). null, wenn es kein Akkord ist. */
export function parseChord(raw) {
  const m = CHORD_RE.exec(String(raw).trim());
  if (!m) return null;
  const [, root, acc = '', suffix, bass, bassAcc = ''] = m;
  if (!SUFFIX_OK.test(suffix)) return null;
  return { semi: semiOf(root, acc), suffix, bassSemi: bass ? semiOf(bass, bassAcc) : null };
}

function noteName(semi, useFlats, notation) {
  let n = (useFlats ? FLAT : SHARP)[((semi % 12) + 12) % 12];
  if (notation === 'de') {
    if (n === 'B') n = 'H';
    else if (n === 'Bb' || n === 'A#') n = 'B';
  }
  return n;
}

/** Wird die Zieltonart eher mit b geschrieben? key = Tonart als Akkordname ("C", "Am"). */
export function prefersFlats(key, steps) {
  const k = parseChord(key);
  if (!k) return false;
  const minor = /^m(?!aj)/.test(k.suffix);
  const t = (k.semi + steps + 120) % 12;
  return minor ? FLAT_MINOR.has(t) : FLAT_MAJOR.has(t);
}

/** Transponiert einen Akkord um steps Halbtöne und schreibt ihn deutsch (H) oder englisch (B). */
export function formatChord(raw, steps = 0, notation = 'de', useFlats = false) {
  const c = parseChord(raw);
  if (!c) return raw;
  let out = noteName(c.semi + steps, useFlats, notation) + c.suffix;
  if (c.bassSemi !== null) out += '/' + noteName(c.bassSemi + steps, useFlats, notation);
  return out;
}

// Übliche Akkorde einer Tonart für die Knöpfe im Editor (seit 0.70.0): [Halbtöne über dem Grundton, Zusatz]
const MAJOR_CHORDS = [[0, ''], [2, 'm'], [4, 'm'], [5, ''], [7, ''], [7, '7'], [9, 'm']];         // C Dm Em F G G7 Am
const MINOR_CHORDS = [[0, 'm'], [3, ''], [5, 'm'], [7, ''], [7, '7'], [8, ''], [10, '']];         // Am C Dm E E7 F G
/** Tonart ("C", "Am") → übliche Akkorde, englisch geschrieben (so wie sie im Stück stehen) */
export function keyChords(key) {
  const k = parseChord(key);
  if (!k) return [];
  const flats = prefersFlats(key, 0);
  return (/^m/.test(k.suffix) ? MINOR_CHORDS : MAJOR_CHORDS).map(([up, suffix]) => noteName(k.semi + up, flats, 'en') + suffix);
}
/** Gleicher Akkord, auch wenn anders geschrieben (Eb = D#)? */
export function sameChord(a, b) {
  const x = parseChord(a || ''), y = parseChord(b || '');
  return !!x && !!y && x.semi === y.semi && x.suffix === y.suffix && x.bassSemi === y.bassSemi;
}

// Tonart aus dem ABC-Kopf (K:G, K:F, K:Am …) als Akkordname
export function abcKey(abc) {
  const m = /^K:\s*([A-G][b#]?)(m(?!aj)|min)?/m.exec(abc);
  return m ? m[1] + (m[2] ? 'm' : '') : 'C';
}

// ABC-Akkordsymbole ("…" vor einer Note) im ganzen Lied umschreiben.
// Texte, die mit ^ _ < > @ beginnen, sind Beschriftungen, keine Akkorde – die bleiben, wie sie sind.
// opts: { show: false → Akkorde entfernen; steps: Halbtöne (Trompete: -2); notation: 'de' | 'en' }
export function chordsForDisplay(abc, { show = true, steps = 0, notation = 'de' } = {}) {
  const flats = prefersFlats(abcKey(abc), steps);
  // Kopfzeilen (V:, T: …) und %%-Zeilen nicht anfassen: Bei zweistimmigen Stücken steht dort V:A name="A" (seit 0.39.0)
  return abc.split('\n').map((line) => (/^([A-Za-z]:|%%)/.test(line) ? line : line.replace(/"([^"]*)"/g, (all, txt) => {
    if (/^[\^_<>@]/.test(txt)) return all;
    if (!show) return '';
    return parseChord(txt) ? `"${formatChord(txt, steps, notation, flats)}"` : all;
  }))).join('\n');
}
