// Eigene Stücke (seit 0.9.0): vom Nutzer abgetippte Noten. Datenmodell und Umwandlung in ABC.
// Die Stücke bleiben nur auf dem Gerät (IndexedDB, js/store.js) – nie im Repository (CLAUDE.md, Regel 1).
// Abtippen ist erlaubt, Fotografieren/Scannen geschützter Noten nicht (§ 53 Abs. 4 a UrhG, Entscheidung 02.12.2026).
//
// Stück: { id, title, meter, key, qpm, pickup, notes, instrument, created, updated }
//   meter  '4/4' | '3/4' | '2/4' | '6/8' | '2/2'
//   key    Id aus PIECE_KEYS (notierte Tonart, wie im Heft)
//   qpm    Zieltempo in Vierteln pro Minute (wie bei den Liedern)
//   pickup Auftakt in Sechzehnteln (0 = keiner)
//   notes  [{ m, d, tie?, sp?, ch? }]
//          m  = notierter Ton als MIDI-Zahl (60 = c'), null = Pause
//          d  = Länge in Sechzehnteln (16 Ganze, 12 punktierte Halbe, 8 Halbe, 6, 4 Viertel, 3, 2 Achtel, 1)
//          tie = Haltebogen zur nächsten Note, sp = 'sharp' | 'flat' (Schreibweise schwarzer Tasten),
//          ch = Akkordsymbol (notiert, z. B. 'G7'), tri = Triolen-Note (seit 0.11.0, siehe tripletGroups)
//          art = Artikulation (seit 0.109.0): Liste aus ARTS, ly = Silbe darunter ('Al-' = Wort geht weiter, '_' = Ton weiter halten)
//          { bar: true } = Taktstrich, vom Nutzer gesetzt (seit 0.12.0, freiwillig; siehe pieceAbc)
//          Seit 0.64.0 (Wiederholungen und Sprünge, docs/plan-wiederholungen.md) darf er mehr tragen, alles optional:
//            kind  = Art des Strichs: '|:' ':|' ':|:' '||' '|]' (fehlt = einfacher Strich)
//            volta = 1 | 2: Klammer 1. bzw. 2. beginnt hinter diesem Strich
//            segno / coda = true: 𝄋 bzw. Coda 𝄌 am Anfang des nächsten Takts (Ziel von D.S. bzw. „zur Coda“)
//            toCoda / fine = true: „zur Coda“ bzw. Fine an diesem Strich
//            jump  = 'D.C.alfine' | 'D.S.alfine' | 'D.C.alcoda' | 'D.S.alcoda' (js/jumps.js), withRep = nach dem
//                    Sprung mit Wiederholungen (sonst ohne, gleich die letzte Klammer)
//          Ein Strich ganz am Anfang (vor der ersten Note) ist erlaubt, z. B. für |:.
//   clef   'horn' (seit 0.88.0) = Violinschlüssel, geschrieben fürs Waldhorn in F (klingt 7 Halbtöne tiefer), nur beim Waldhorn zu sehen
//   clef   'bass' = Bassschlüssel (seit 0.67.0, docs/plan-bassschluessel-editor.md): Töne in m stehen dann KLINGEND
//          (Cello, Euphonium, Posaune im Bassschlüssel lesen klingend). Fehlt = Violinschlüssel (notiert wie im Heft,
//          bei der Trompete in B). Wird beim Anlegen nach dem Instrument festgelegt und danach nicht mehr geändert.
//   more   Liedtext, für den noch Noten fehlen (seit 0.109.0)
//   pizz   true = gezupft (seit 0.67.0, nur fürs Cello: „pizz.“ über den Noten, Bewertung nur Einsatz und Tonhöhe)
// Alle Felder werden robust gelesen: Fehlendes bekommt einen Standardwert (Regel 4).

import { rawNoteName } from './pitch.js';
import { inst } from './settings.js';
import { JUMPS, WITH_REPEAT } from './jumps.js';
import { cleanSyllable } from './lyrics.js';

const LETTERS = 'CDEFGAB';
const STEP = [0, 2, 4, 5, 7, 9, 11];

export const PIECE_KEYS = [
  { id: 'C', name: 'C-Dur', abc: 'C', sig: {}, signs: 'keine', flats: false },
  { id: 'F', name: 'F-Dur', abc: 'F', sig: { 6: -1 }, signs: '1 ♭ (b)', flats: true },
  { id: 'Bb', name: 'B-Dur', abc: 'Bb', sig: { 6: -1, 2: -1 }, signs: '2 ♭ (b, es)', flats: true },
  { id: 'Eb', name: 'Es-Dur', abc: 'Eb', sig: { 6: -1, 2: -1, 5: -1 }, signs: '3 ♭ (b, es, as)', flats: true },
  { id: 'G', name: 'G-Dur', abc: 'G', sig: { 3: 1 }, signs: '1 ♯ (fis)', flats: false },
  { id: 'D', name: 'D-Dur', abc: 'D', sig: { 3: 1, 0: 1 }, signs: '2 ♯ (fis, cis)', flats: false },
  { id: 'A', name: 'A-Dur', abc: 'A', sig: { 3: 1, 0: 1, 4: 1 }, signs: '3 ♯ (fis, cis, gis)', flats: false },
  // seit 0.67.0 (Bassschlüssel: Euphonium und Posaune klingen dort, wo die Trompete B- und Es-Dur liest)
  { id: 'Ab', name: 'As-Dur', abc: 'Ab', sig: { 6: -1, 2: -1, 5: -1, 1: -1 }, signs: '4 ♭ (b, es, as, des)', flats: true },
  { id: 'Db', name: 'Des-Dur', abc: 'Db', sig: { 6: -1, 2: -1, 5: -1, 1: -1, 4: -1 }, signs: '5 ♭ (b, es, as, des, ges)', flats: true },
  { id: 'Am', name: 'a-Moll', abc: 'Am', sig: {}, signs: 'keine', flats: false },
  { id: 'Dm', name: 'd-Moll', abc: 'Dm', sig: { 6: -1 }, signs: '1 ♭ (b)', flats: true },
  { id: 'Em', name: 'e-Moll', abc: 'Em', sig: { 3: 1 }, signs: '1 ♯ (fis)', flats: false },
  { id: 'Gm', name: 'g-Moll', abc: 'Gm', sig: { 6: -1, 2: -1 }, signs: '2 ♭ (b, es)', flats: true },
  { id: 'Cm', name: 'c-Moll', abc: 'Cm', sig: { 6: -1, 2: -1, 5: -1 }, signs: '3 ♭ (b, es, as)', flats: true },
];
export const METERS = ['4/4', '3/4', '2/4', '6/8', '2/2'];
export const DURATIONS = [
  { d: 16, name: 'Ganze' }, { d: 8, name: 'Halbe' }, { d: 4, name: 'Viertel' }, { d: 2, name: 'Achtel' }, { d: 1, name: '16tel' },
];
const DUR_NAME = { 16: 'Ganze', 12: 'punktierte Halbe', 8: 'Halbe', 6: 'punktierte Viertel', 4: 'Viertel', 3: 'punktierte Achtel', 2: 'Achtel', 1: 'Sechzehntel' };
export const durName = (d, tri) => (tri ? `${{ 1: 'Sechzehntel', 2: 'Achtel', 4: 'Viertel', 8: 'Halbe' }[d] || `${d}/16`}-Triole` : DUR_NAME[d] || `${d}/16`);
export const KEY_RANGE = [53, 84];   // Klaviatur: notiert f bis c'''
export const BASS_RANGE = [36, 67];  // Klaviatur im Bassschlüssel (seit 0.67.0): klingend C bis g'
const TUBA_RANGE = [28, 60];          // Tuba (seit 0.88.0): klingend E, bis c'
export const keyRange = (piece) => (piece && piece.clef === 'bass' ? (inst().id === 'tuba' ? TUBA_RANGE : BASS_RANGE) : (piece && trebleKind(piece.clef) || {}).range || KEY_RANGE);
// Violinschlüssel in eigener Notenschrift (Waldhorn seit 0.88.0, Holzbläser seit 0.96.0): tr = Klang − Schrift, level = Halbtöne über
// den B-Noten der Trompete (transpose.js). Solche Stücke sieht nur das Instrument mit derselben Kennung (piece in settings.js).
export const TREBLE_KINDS = {
  horn: { tr: -7, level: 5, label: 'Waldhorn in F', at: 'beim Waldhorn', reads: 'in F, so wie das Waldhorn liest' },
  flute: { tr: 0, level: 10, label: 'Querflöte in C', at: 'bei der Querflöte', reads: 'in C, so wie die Querflöte liest', range: [60, 89] },
  oboe: { tr: 0, level: 10, label: 'Oboe in C', at: 'bei der Oboe', reads: 'in C, so wie die Oboe liest', range: [58, 86] },
  alto: { tr: -9, level: 7, label: 'Altsaxofon in Es', at: 'beim Altsaxofon', reads: 'in Es, so wie das Altsaxofon liest', range: [59, 88] },
  tenor: { tr: -14, level: 12, label: 'Tenorsaxofon in B', at: 'beim Tenorsaxofon', reads: 'eine Oktave höher als für die Trompete, so wie das Tenorsaxofon liest', range: [58, 88] },
};
export const trebleKind = (clef) => (Object.prototype.hasOwnProperty.call(TREBLE_KINDS, clef || '') ? TREBLE_KINDS[clef] : null);
/** Klang − Schrift eines eigenen Stücks: Bassschlüssel klingend, 'horn' (seit 0.88.0) in F, sonst wie das Instrument */
export const pieceTranspose = (piece) => (piece && piece.clef === 'bass' ? 0 : piece && trebleKind(piece.clef) ? trebleKind(piece.clef).tr : inst().transpose);

export const keyById = (id) => PIECE_KEYS.find((k) => k.id === id) || PIECE_KEYS[0];
export const barLength = (meter) => { const [n, d] = String(meter).split('/').map(Number); return n && d ? (n * 16) / d : 16; };

// Auftakt-Auswahl je Taktart (Längen in Sechzehnteln)
export function pickupChoices(meter) {
  const bar = barLength(meter);
  const label = (d) => (d === 0 ? 'kein Auftakt' : d % 4 === 0 ? `${d / 4} Viertel` : `${d / 2} Achtel`);
  return [0, 2, 4, 6, 8, 12].filter((d) => d < bar).map((d) => ({ d, label: label(d) }));
}

export function newPiece() {
  return { title: 'Neues Stück', meter: '4/4', key: 'C', qpm: 80, pickup: 0, notes: [], instrument: 'trompete' };
}

// Gespeichertes Stück robust lesen (fehlende oder kaputte Felder → Standard)
export function normalizePiece(p) {
  const n = newPiece();
  const out = { ...n, ...(p || {}) };
  if (typeof out.title !== 'string') out.title = n.title;
  if (!METERS.includes(out.meter)) out.meter = n.meter;
  if (!PIECE_KEYS.some((k) => k.id === out.key)) out.key = n.key;
  out.qpm = Number.isFinite(out.qpm) ? Math.min(200, Math.max(30, Math.round(out.qpm))) : n.qpm;
  out.pickup = pickupChoices(out.meter).some((c) => c.d === out.pickup) ? out.pickup : 0;
  if (out.clef !== 'bass' && !trebleKind(out.clef)) delete out.clef;
  if (typeof out.more !== 'string' || !out.more.trim()) delete out.more; else out.more = out.more.slice(0, 4000);
  out.pizz = out.clef === 'bass' && out.pizz === true;
  if (!out.pizz) delete out.pizz;
  out.notes = Array.isArray(out.notes) ? out.notes.filter((x) => isBar(x) || (x && Number.isFinite(x.d) && x.d > 0))
    .map((x) => (isBar(x) ? normBar(x)
      : { ...x, m: Number.isFinite(x.m) ? x.m : null, tri: x.tri === true && [1, 2, 4, 8].includes(x.d) })) : [];
  return out;
}

// Taktstrich-Eintrag (seit 0.12.0). Ältere Versionen lassen ihn beim Lesen einfach weg (er hat keine Länge).
export const isBar = (x) => !!x && x.bar === true;

// Arten von Taktstrichen (seit 0.64.0): ABC-Zeichen und Name
export const BAR_KINDS = [
  { kind: '|', name: 'Taktstrich' }, { kind: '|:', name: 'Wiederholung Anfang' }, { kind: ':|', name: 'Wiederholung Ende' },
  { kind: ':|:', name: 'Wiederholung Ende und Anfang' }, { kind: '||', name: 'Doppelstrich' }, { kind: '|]', name: 'Schlussstrich' },
];
const BAR_FLAGS = ['segno', 'coda', 'toCoda', 'fine'];
// Taktstrich robust lesen: nur bekannte Angaben behalten
function normBar(x) {
  const b = { bar: true };
  if (BAR_KINDS.some((k) => k.kind === x.kind) && x.kind !== '|') b.kind = x.kind;
  if (x.volta === 1 || x.volta === 2) b.volta = x.volta;
  BAR_FLAGS.forEach((k) => { if (x[k] === true) b[k] = true; });
  if (JUMPS[x.jump]) { b.jump = x.jump; if (x.withRep === true) b.withRep = true; }
  return b;
}

// Lautstärke-Zeichen an einer Note (seit 0.92.0, alle dürfen fehlen): dyn = ab hier so laut, hp = Gabel beginnt
// ('<' lauter, '>' leiser), hpEnd = Gabel endet hier. Ohne hpEnd reicht sie bis vor das nächste Zeichen, sonst bis zum Schluss.
export const DYN_LEVELS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
export function cleanDyn(x) {
  const out = {};
  if (!x || isBar(x) || x.m == null) return out;
  if (DYN_LEVELS.includes(x.dyn)) out.dyn = x.dyn;
  if (x.hp === '<' || x.hp === '>') out.hp = x.hp;
  if (x.hpEnd === true) out.hpEnd = true;
  return out;
}
// Artikulation an einer Note (seit 0.109.0). abc = Zeichen in ABC (den Punkt kennt abcjs nur als „.“), short = klingt kürzer:
// Die Bewertung zählt dann nur Einsatz und Tonhöhe. at 'end' = gehört bei einer geteilten Note ans Ende.
export const ARTS = [
  { id: 'stacc', abc: '.', name: 'Staccato', say: 'kurz', short: true },
  { id: 'tenuto', abc: '!tenuto!', name: 'Tenuto', say: 'breit' },
  { id: 'accent', abc: '!accent!', name: 'Akzent', say: 'betont' },
  { id: 'marcato', abc: '!marcato!', name: 'Marcato', say: 'stark betont', short: true },
  { id: 'fermata', abc: '!fermata!', name: 'Fermate', say: 'lange aushalten', at: 'end' },
  { id: 'breath', abc: '!breath!', name: 'Atemzeichen', say: 'danach Luft holen', at: 'end' },
];
/** Zeichen einer Note in fester Reihenfolge (robust gelesen) */
export const artsOf = (x) => (x && !isBar(x) && x.m != null && Array.isArray(x.art) ? ARTS.filter((a) => x.art.includes(a.id)).map((a) => a.id) : []);
export const cleanArt = (x) => { const a = artsOf(x); return a.length ? { art: a } : {}; };
export const cleanLy = (x) => { const s = x && !isBar(x) && x.m != null ? cleanSyllable(x.ly) : ''; return s ? { ly: s } : {}; };
// ABC der Zeichen für den ersten bzw. letzten Teil einer geteilten Note; abcjs zeichnet das erste Zeichen am nächsten an der Note
const artText = (x, first, last) => { const has = artsOf(x); return ARTS.filter((a) => has.includes(a.id) && (a.at === 'end' ? last : first)).map((a) => a.abc).join(''); };

/** Gabeln eines Stücks: [{ from, to, kind }] (Indizes in notes) */
export function hairpins(notes) {
  const at = notes.map((x, i) => i).filter((i) => !isBar(notes[i]) && notes[i].m != null);
  const out = [];
  at.forEach((i, k) => {
    const kind = cleanDyn(notes[i]).hp;
    if (!kind || k === at.length - 1) return;
    let to = k + 1;
    for (let j = k + 1; j < at.length; j++) {
      const d = cleanDyn(notes[at[j]]);
      if (d.hpEnd) { to = j; break; }
      if (d.dyn || d.hp) { to = Math.max(k + 1, j - 1); break; }
      to = j;
    }
    out.push({ from: i, to: at[to], kind });
  });
  return out;
}
// Zeichen je Note als ABC
function dynMarks(notes) {
  const m = new Map(), add = (i, t) => m.set(i, (m.get(i) || '') + t);
  const pins = hairpins(notes), word = { '<': 'crescendo', '>': 'diminuendo' };
  notes.forEach((x, i) => {
    pins.filter((h) => h.to === i).forEach((h) => add(i, `!${word[h.kind]})!`));
    const d = cleanDyn(x).dyn;
    if (d) add(i, `!${d}!`);
    pins.filter((h) => h.from === i).forEach((h) => add(i, `!${word[h.kind]}(!`));
  });
  return m;
}

/** Was mit Wiederholungen und Sprüngen nicht zusammenpasst: Liste kurzer Meldungen (seit 0.64.0) */
export function jumpProblems(piece) {
  const bars = (piece.notes || []).filter(isBar);
  const has = (k) => bars.some((b) => b[k]);
  const jumps = bars.filter((b) => b.jump);
  const out = [];
  if (jumps.length > 1) out.push('Es gibt mehr als einen Sprung (D.C./D.S.) – Notenfink kann nur einen.');
  jumps.slice(0, 1).forEach((b) => {
    const j = JUMPS[b.jump];
    if (j.back === 'segno' && !has('segno')) out.push(`${j.text} braucht ein Segno-Zeichen – an einem Taktstrich davor setzen.`);
    if (j.end === 'fine' && !has('fine')) out.push(`${j.text} braucht ein Fine – dort endet das Stück nach dem Sprung.`);
    if (j.end === 'coda' && !has('toCoda')) out.push(`${j.text} braucht „zur Coda“ – dort springt man nach dem Sprung zur Coda.`);
    if (j.end === 'coda' && !has('coda')) out.push(`${j.text} braucht eine Coda ⊕ – am Taktstrich vor dem Schlussteil setzen.`);
  });
  if (!jumps.length && (has('fine') || has('toCoda'))) out.push('Fine und „zur Coda“ wirken nur zusammen mit einem Sprung (D.C./D.S.).');
  if (bars.some((b) => b.volta === 2) && !bars.some((b) => b.volta === 1)) out.push('Es gibt eine 2. Klammer, aber keine 1.');
  return out;
}

// Länge für Meldungen: in Vierteln (6/8: in Achteln), Bruchteile als ½, ⅓ …
const FRACS = [[1 / 2, '½'], [1 / 4, '¼'], [3 / 4, '¾'], [1 / 3, '⅓'], [2 / 3, '⅔'], [1 / 6, '⅙'], [5 / 6, '⅚']];
function amountText(len48, unit48) {
  const x = len48 / unit48, whole = Math.floor(x + 1e-9), rest = x - whole;
  if (rest < 1e-9) return String(whole);
  const f = FRACS.find(([v]) => Math.abs(v - rest) < 1e-9);
  if (f) return (whole ? whole : '') + f[1];
  return `etwa ${x.toFixed(1).replace('.', ',')}`;
}

// Schreibweise eines Tons in einer Tonart: { L (Buchstabe 0–6), a (-1, 0, 1) }
export function spell(m, keyId, sp) {
  const key = keyById(keyId);
  const pc = ((m % 12) + 12) % 12;
  for (let L = 0; L < 7; L++) if ((STEP[L] + (key.sig[L] || 0) + 12) % 12 === pc) return { L, a: key.sig[L] || 0 };
  const white = STEP.indexOf(pc);
  if (white >= 0) return { L: white, a: 0 };
  // schwarze Taste außerhalb der Tonart: Kreuz oder b
  const flat = sp === 'flat' ? true : sp === 'sharp' ? false
    : key.flats ? pc !== 6 : pc === 3 || pc === 10;   // ohne Angabe: in b-Tonarten b (außer fis), sonst Kreuz (außer es, b)
  return flat ? { L: STEP.indexOf(pc + 1), a: -1 } : { L: STEP.indexOf(pc - 1), a: 1 };
}

function abcLetter(m, s) {
  const o = Math.floor((m - s.a) / 12) - 5;
  const L = LETTERS[s.L];
  if (o === 0) return L;
  if (o > 0) return L.toLowerCase() + "'".repeat(o - 1);
  return L + ','.repeat(-o);
}

const PIECES = [16, 12, 8, 6, 4, 3, 2, 1];

// Triolen (seit 0.11.0): Note mit tri: true. d ist dann die geschriebene Länge (2 = Achtel), sie klingt 2/3 davon.
// Aufeinanderfolgende Triolen-Noten bilden eine Gruppe, bis ihre geschriebenen Längen 3, 6 oder 12 Sechzehntel
// ergeben (drei 16tel, drei Achtel bzw. Viertel + Achtel, drei Viertel). In ABC: (3:2:n vor der Gruppe.
// Triolen-Noten werden nie über einen Taktstrich geteilt.
const realLen48 = (n) => (n.tri ? n.d * 2 : n.d * 3);   // Länge in 48teln (3 je Sechzehntel)
function tripletGroups(notes) {
  const groups = new Map();   // Index der ersten Note → { count, complete }
  let i = 0;
  while (i < notes.length) {
    if (!notes[i].tri) { i++; continue; }
    let sum = 0, count = 0, complete = false;
    while (i + count < notes.length && notes[i + count].tri) {
      sum += notes[i + count].d; count++;
      if (sum === 3 || sum === 6 || sum === 12) { complete = true; break; }
      if (sum > 12) break;
    }
    groups.set(i, { count, complete });
    i += count;
  }
  return groups;
}

// Taktstriche vom Nutzer (seit 0.12.0, freiwillig): Er tippt „|“ dort, wo im Heft ein Taktstrich steht. Dann wird
// jeder Abschnitt zwischen zwei Strichen geprüft: Er muss genau einen Takt lang sein (oder mehrere – dann fehlten nur
// Striche, die setzt die App selbst). Der erste darf so lang sein wie der eingestellte Auftakt, der letzte kürzer.
// Ein falscher Abschnitt wird gezeichnet wie getippt (keine Note geteilt). Volle Takte an seinem Anfang bekommen seit
// 0.109.1 trotzdem ihren Strich – vorher verschwanden sie, sobald z. B. 16tel vor einem festen Strich dazukamen. Nur der
// Rest landet in bad (rest: davor standen volle Takte).
function barSegments(p, bar48) {
  const segs = [];
  let cur = { from: 0, len: 0, notes: 0, closed: false };
  p.notes.forEach((n, i) => {
    if (isBar(n)) {
      if (cur.notes) { cur.closed = true; cur.to = i; segs.push(cur); }
      cur = { from: i + 1, len: 0, notes: 0, closed: false };
    } else { cur.len += realLen48(n); cur.notes++; }
  });
  if (cur.notes) { cur.to = p.notes.length; segs.push(cur); }
  const first = (p.pickup || barLength(p.meter)) * 3;
  segs.forEach((s, k) => {
    const lastClosed = s.closed && k === segs.length - 1;
    if (!s.closed) s.ok = true;                                   // wird gerade getippt
    else if (k === 0) s.ok = s.len >= first && (s.len - first) % bar48 === 0;
    else s.ok = s.len % bar48 === 0 || (lastClosed && s.len < bar48);   // Schlusstakt darf kürzer sein
  });
  const groups = tripletGroups(p.notes);
  return segs.flatMap((s, k) => {
    if (s.ok) return [s];
    const out = [];
    let from = s.from, len = 0, want = k === 0 ? first : bar48, inTri = 0;
    for (let i = s.from; i < s.to; i++) {
      if (groups.has(i)) inTri = groups.get(i).count;
      len += realLen48(p.notes[i]);
      if (inTri > 0) inTri--;
      if (len > want) break;                                      // Note ragt über den Takt: ab hier ungeteilt lassen
      if (len === want && !inTri) { out.push({ from, to: i + 1, len, ok: true }); from = i + 1; len = 0; want = bar48; }
    }
    if (from < s.to) out.push({ ...s, from, len: s.len - out.reduce((t, x) => t + x.len, 0), rest: out.length > 0 });
    return out;
  });
}

// Stück → ABC. Ohne Taktstriche vom Nutzer setzt die App sie selbst; Noten über den Taktstrich werden mit
// Haltebogen geteilt. Ergebnis: { abc, map (je Eintrag [Anfang, Ende] im ABC-Text), bars, open (fehlende
// Sechzehntel im letzten Takt), long (Namen zu langer Takte), loose (true, wenn eine Triole unvollständig ist),
// manual (Taktstriche vom Nutzer), bad ([{ label, text, notes }] falsche Takte mit Erklärung und Noten-Indizes) }
// chordText: Akkorde anders schreiben (Editor: H/B wie eingestellt); gespeichert und geübt wird immer englisch
// Bindebögen (seit 0.108.0): Ein Bogen verbindet auch verschiedene Töne. Ein Haltebogen „-“ an so einer Stelle blieb in abcjs
// offen und verschluckte später einen Ton. Kette von Noten mit Bogen → „(“ vor der ersten und „)“ hinter der letzten,
// „-“ steht nur noch zwischen gleichen Tönen. → { start: Set, end: Set, hold: Set } (Einträge)
function bows(notes) {
  const list = notes.map((x, i) => ({ x, i })).filter((q) => !isBar(q.x)), start = new Set(), end = new Set(), hold = new Set();
  let run = [];
  list.forEach((q, k) => {
    run.push(q);
    const next = list[k + 1];
    if (q.x.tie && q.x.m !== null && next && next.x.m !== null) { if (next.x.m === q.x.m) hold.add(q.i); return; }
    if (run.some((r) => r.x.m !== run[0].x.m)) { start.add(run[0].i); end.add(run[run.length - 1].i); }
    run = [];
  });
  return { start, end, hold };
}

export function pieceAbc(piece, { chordText = String } = {}) {
  const p = normalizePiece(piece);
  const key = keyById(p.key);
  const bar = barLength(p.meter);
  const beam = (p.meter === '6/8' ? 6 : 4) * 3;
  const header = `X:1\nM:${p.meter}\nL:1/16\nK:${key.abc}${p.clef === 'bass' ? ' clef=bass' : trebleKind(p.clef) ? ' clef=treble' : ''}\n`;
  const groups = tripletGroups(p.notes);
  const manual = p.notes.some(isBar);
  const segs = manual ? barSegments(p, bar * 3) : [];
  const segAt = new Map(segs.map((s) => [s.from, s]));
  const unit48 = p.meter.endsWith('/8') ? 6 : 12, unitName = unit48 === 6 ? 'Achtel' : 'Viertel';
  const amount = (len48) => `${amountText(len48, unit48)} ${unitName}`;
  // Name eines gezeichneten Takts: Mit Auftakt heißt der erste „Auftakt“, gezählt wird ab dem ersten vollen Takt
  const label = (n) => (p.pickup ? (n === 1 ? 'Der Auftakt' : `Takt ${n - 1}`) : `Takt ${n}`);
  const bad = [];
  let body = '';
  const map = [], long = [];
  let loose = false;
  let barLen = (p.pickup || bar) * 3, pos = 0, bars = 0, acc = new Map(), prev = null, inGroup = 0;
  let lastBar = -1;                       // Stelle des letzten '|' im Text
  let pendDeco = '';                      // 𝄋 / Coda für die nächste Note (seit 0.64.0)
  let tied = null;                        // Haltebogen von der vorigen Note: deren Ton „Buchstabe:Oktave:Vorzeichen“ (seit 0.73.1)
  let lastNote = null;                    // { at (Textstelle), idx } der letzten geschriebenen Note
  const endBar = () => {
    bars++;
    if (pos > barLen) long.push(label(bars));
    body += ' ';
    lastBar = body.length;
    body += bars % 4 === 0 ? '|\n' : '| ';
    pos = 0; barLen = bar * 3; acc = new Map(); prev = null;
  };
  // Meldung zu einem falschen Abschnitt
  const badText = (s, n) => {
    const want = n === 1 && p.pickup ? p.pickup * 3 : bar * 3;
    const name = label(n);
    if (n === 1 && p.pickup) return `${name} hat ${amount(s.len)} – eingestellt ${amount(want) === '1 ' + unitName ? 'ist' : 'sind'} ${amount(want)}.`;
    let t = `${name} hat ${s.len < want ? 'nur ' : ''}${amount(s.len)} – im ${p.meter}-Takt sind es ${amount(want)}.`;
    if (n === 1 && s.len < want) t += ' Ist es ein Auftakt? Dann oben bei „Auftakt“ einstellen.';
    else if (s.rest && s.len < want) t += ' Oder ist eine Note davor zu lang?';
    else if (s.len > want * 1.5) t += ' Fehlt dort ein Taktstrich?';
    return t;
  };
  // Text einer Note (oder eines Teils davon) mit Akkord, Vorzeichen, Länge und Haltebogen
  const marks = dynMarks(p.notes), bow = bows(p.notes);
  const words = [];                       // je geschriebener Note die Silbe darunter, null = Pause (putWords in js/lyrics.js)
  const noteText = (n, len, first, tieOut, last, idx) => {
    let txt = first && bow.start.has(idx) ? '(' : '';
    if (first && pendDeco) { txt += pendDeco; pendDeco = ''; }
    if (first && n.ch) txt += `"${chordText(n.ch).replace(/"/g, '')}"`;
    const before = tied;
    tied = null;
    if (first && marks.has(idx)) txt += marks.get(idx);
    words.push(n.m === null ? null : (first && !before && cleanLy(n).ly) || '');
    txt += artText(n, first, last);
    if (n.m === null) return txt + 'z' + (len === 1 ? '' : len);
    const s = spell(n.m, p.key, n.sp);
    const k = `${s.L}:${Math.floor((n.m - s.a) / 12)}`;
    const cur = acc.has(k) ? acc.get(k) : (key.sig[s.L] || 0);
    const held = before === `${k}:${s.a}`;   // Ende eines Haltebogens: derselbe Ton klingt weiter
    // Vorzeichen schreiben, wenn es vom gerade geltenden abweicht – bei übergebundenen Noten im neuen Takt erneut,
    // damit abcjs die Tonhöhe sicher richtig rechnet
    if (held && acc.has(k)) { /* Bogen innerhalb des Takts: braucht kein Vorzeichen */ } else if (s.a !== cur || (!first && s.a !== (key.sig[s.L] || 0))) {
      txt += s.a === 1 ? '^' : s.a === -1 ? '_' : '=';
      // Am Ende eines Haltebogens gilt das Vorzeichen in abcjs nur für diese Note, nicht für den
      // Rest des Takts (seit 0.73.1 beachtet) – dann bekommt die nächste Note auf dieser Stufe wieder eins (null = immer).
      acc.set(k, held ? null : s.a);
    }
    if (tieOut) tied = `${k}:${s.a}`;
    return txt + abcLetter(n.m, s) + (len === 1 ? '' : len) + (last && bow.end.has(idx) ? ')' : '') + (tieOut ? '-' : '');
  };
  let lastIdx = -1;
  p.notes.forEach((n, i) => { if (!isBar(n)) lastIdx = i; });
  const endsWithBar = p.notes.length > 0 && isBar(p.notes[p.notes.length - 1]) && lastIdx >= 0;
  let curSeg = null;
  p.notes.forEach((n, idx) => {
    let start = -1;
    if (isBar(n)) {
      // Taktstrich vom Nutzer: Takt schließen (bei einem richtigen Abschnitt hat die App ihn schon geschlossen)
      if (pos > 0) endBar();
      curSeg = null;
      // Seit 0.64.0: Art des Strichs, Zeichen davor (Fine, zur Coda, Sprung), Klammer dahinter, 𝄋/Coda an der nächsten Note
      const last = idx === p.notes.length - 1;
      const sym = n.kind || (last ? '|]' : '|');
      let pre = (n.fine ? '!fine!' : '') + (n.toCoda ? '!coda!' : '') + (n.jump ? `!${n.jump}!` : '');
      const post = n.volta && !last ? `[${n.volta}` : '';
      pendDeco = (n.segno ? '!segno!' : '') + (n.coda ? '!coda!' : '');
      if (lastIdx < 0 || idx < p.notes.findIndex((x) => !isBar(x))) {
        // ganz am Anfang (vor der ersten Note)
        if (!body) { body = `${sym} `; map[idx] = [header.length, header.length + sym.length]; }
        return;
      }
      // „mit Wiederholung“ als Anmerkung unter die letzte Note vor dem Sprung
      if (n.jump && n.withRep && lastNote) {
        const ann = `"_${WITH_REPEAT}"`;
        body = body.slice(0, lastNote.at) + ann + body.slice(lastNote.at);
        if (map[lastNote.idx]) map[lastNote.idx][1] += ann.length;
        if (lastBar > lastNote.at) lastBar += ann.length;
      }
      if (lastBar < 0) return;
      body = body.slice(0, lastBar) + pre + sym + post + body.slice(lastBar + 1);
      map[idx] = [header.length + lastBar, header.length + lastBar + pre.length + sym.length + post.length];
      lastBar += pre.length + sym.length + post.length - 1;
      pre = '';
      return;
    }
    if (segAt.has(idx)) {
      curSeg = segAt.get(idx);
      // Falscher Abschnitt: als ein Takt zeichnen, nichts teilen
      if (!curSeg.ok) { barLen = Infinity; bad.push({ label: label(bars + 1), text: badText(curSeg, bars + 1), notes: [] }); }
    }
    if (curSeg && !curSeg.ok) bad[bad.length - 1].notes.push(idx);
    if (n.tri) {
      // Triole: ganz schreiben, Gruppe mit (3:2:n beginnen
      const g = groups.get(idx);
      const short = n.m !== null && n.d < 4;
      const sameBeam = inGroup > 0 && prev && prev.short && short && prev.tri;
      if (body && !/\s$/.test(body) && !sameBeam) body += ' ';
      start = header.length + body.length;
      lastNote = { at: body.length, idx };
      if (g) {
        body += `(3:2:${g.count}`;
        inGroup = g.count;
        if (!g.complete && idx + g.count < p.notes.length) loose = true;   // am Ende: wird gerade noch getippt
      }
      body += noteText(n, n.d, true, bow.hold.has(idx), true, idx);
      prev = { short, pos, tri: true };
      inGroup--;
      pos += realLen48(n);
      if (pos >= barLen && inGroup <= 0) endBar();
    } else {
      let left = n.d, first = true;
      while (left > 0) {
        // Nach einer unvollständigen Triole passt der Rest des Taktes evtl. nicht in Sechzehntel – dann neuer Takt
        let room = Math.floor((barLen - pos) / 3);
        if (room < 1) { endBar(); room = barLen / 3; }
        const len = PIECES.find((x) => x <= Math.min(left, room));
        const more = left - len > 0;
        const short = n.m !== null && len < 4;
        const sameBeam = prev && prev.short && short && !prev.tri && Math.floor(prev.pos / beam) === Math.floor(pos / beam);
        if (body && !/\s$/.test(body) && !sameBeam) body += ' ';
        if (start < 0) { start = header.length + body.length; lastNote = { at: body.length, idx }; }
        body += noteText(n, len, first, more || bow.hold.has(idx), !more, idx);
        prev = { short, pos, tri: false };
        left -= len; pos += len * 3; first = false;
        if (pos >= barLen) endBar();
      }
    }
    map[idx] = [start, header.length + body.replace(/[\s|]+$/, '').length];
  });
  const open = pos > 0 ? (barLen - pos) / 3 : 0;
  if (pos > 0) bars++;
  let abc;
  if (endsWithBar && pos === 0) abc = `${header}${body.replace(/\s+$/, '')}`;   // Schlussstrich vom Nutzer (seit 0.64.0)
  else {
    body = body.replace(/[\s|]+$/, '');
    if (lastIdx < 0) body = `${body.replace(/[|:\s]+$/, '')} x${p.pickup || bar}`.trim();   // leeres Notensystem
    abc = `${header}${body} |]`;
  }
  return { abc, map, bars, open, long, loose, manual, bad, words: words.some(Boolean) ? words : null };
}

// Stück → „Lied“ für die Üben-Ansicht. opts.cello: gezupfte Stücke mit „pizz.“ und pizz-Bewertung (nur beim Cello)
export function pieceSong(piece, opts = {}) {
  const p = normalizePiece(piece);
  const key = keyById(p.key);
  const midis = p.notes.filter((n) => !isBar(n) && n.m !== null).map((n) => n.m);
  const { abc, words } = pieceAbc(p);
  const arts = ARTS.filter((a) => p.notes.some((n) => artsOf(n).includes(a.id))).map((a) => a.id);
  const pizz = !!p.pizz && !!opts.cello && midis.length > 0;
  return {
    id: `st-${p.id}`, title: p.title.trim() || 'Ohne Titel', group: 'eigene', qpm: p.qpm,
    key: key.name, signs: key.signs,
    // Namen wie geschrieben (rawNoteName): beim Euphonium verschiebt shownInfo() Violinschlüssel-Stücke selbst
    range: midis.length ? `${rawNoteName(Math.min(...midis))} – ${rawNoteName(Math.max(...midis))}` : '–',
    source: 'Eigenes Stück – nur auf diesem Gerät gespeichert',
    check: false, abc: pizz ? abc.replace(/^(K:[^\n]*\n[\s|:]*)/m, '$1"^pizz."') : abc, own: p.id, empty: !midis.length,
    ...(words ? { words } : {}), ...(arts.length ? { arts } : {}),
    ...(pizz ? { pizz: true } : {}), ...(p.clef ? { clef: p.clef } : {}),
  };
}
