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
// Alle Felder werden robust gelesen: Fehlendes bekommt einen Standardwert (Regel 4).

import { noteName } from './pitch.js';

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
  { id: 'Am', name: 'a-Moll', abc: 'Am', sig: {}, signs: 'keine', flats: false },
  { id: 'Dm', name: 'd-Moll', abc: 'Dm', sig: { 6: -1 }, signs: '1 ♭ (b)', flats: true },
  { id: 'Em', name: 'e-Moll', abc: 'Em', sig: { 3: 1 }, signs: '1 ♯ (fis)', flats: false },
];
export const METERS = ['4/4', '3/4', '2/4', '6/8', '2/2'];
export const DURATIONS = [
  { d: 16, name: 'Ganze' }, { d: 8, name: 'Halbe' }, { d: 4, name: 'Viertel' }, { d: 2, name: 'Achtel' }, { d: 1, name: '16tel' },
];
const DUR_NAME = { 16: 'Ganze', 12: 'punktierte Halbe', 8: 'Halbe', 6: 'punktierte Viertel', 4: 'Viertel', 3: 'punktierte Achtel', 2: 'Achtel', 1: 'Sechzehntel' };
export const durName = (d, tri) => (tri ? `${{ 1: 'Sechzehntel', 2: 'Achtel', 4: 'Viertel', 8: 'Halbe' }[d] || `${d}/16`}-Triole` : DUR_NAME[d] || `${d}/16`);
export const KEY_RANGE = [53, 84];   // Klaviatur: notiert f bis c'''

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
  out.notes = Array.isArray(out.notes) ? out.notes.filter((x) => x && Number.isFinite(x.d) && x.d > 0)
    .map((x) => ({ ...x, m: Number.isFinite(x.m) ? x.m : null, tri: x.tri === true && [1, 2, 4, 8].includes(x.d) })) : [];
  return out;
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

// Stück → ABC. Taktstriche setzt die App selbst; Noten über den Taktstrich werden mit Haltebogen geteilt.
// Ergebnis: { abc, map (je Note [Anfang, Ende] im ABC-Text), bars, open (fehlende Sechzehntel im letzten Takt),
// long (Nummern zu langer Takte), loose (true, wenn eine Triole unvollständig ist) }
export function pieceAbc(piece) {
  const p = normalizePiece(piece);
  const key = keyById(p.key);
  const bar = barLength(p.meter);
  const beam = (p.meter === '6/8' ? 6 : 4) * 3;
  const header = `X:1\nM:${p.meter}\nL:1/16\nK:${key.abc}\n`;
  const groups = tripletGroups(p.notes);
  let body = '';
  const map = [], long = [];
  let loose = false;
  let barLen = (p.pickup || bar) * 3, pos = 0, bars = 0, acc = new Map(), prev = null, inGroup = 0;
  const endBar = () => {
    bars++;
    if (pos > barLen) long.push(bars);
    body += bars % 4 === 0 ? ' |\n' : ' | ';
    pos = 0; barLen = bar * 3; acc = new Map(); prev = null;
  };
  // Text einer Note (oder eines Teils davon) mit Akkord, Vorzeichen, Länge und Haltebogen
  const noteText = (n, len, first, tieOut) => {
    let txt = '';
    if (first && n.ch) txt += `"${String(n.ch).replace(/"/g, '')}"`;
    if (n.m === null) return txt + 'z' + (len === 1 ? '' : len);
    const s = spell(n.m, p.key, n.sp);
    const k = `${s.L}:${Math.floor((n.m - s.a) / 12)}`;
    const cur = acc.has(k) ? acc.get(k) : (key.sig[s.L] || 0);
    // Vorzeichen schreiben, wenn es vom gerade geltenden abweicht – bei übergebundenen Noten im neuen Takt erneut,
    // damit abcjs die Tonhöhe sicher richtig rechnet
    if (s.a !== cur || (!first && s.a !== (key.sig[s.L] || 0))) {
      txt += s.a === 1 ? '^' : s.a === -1 ? '_' : '=';
      acc.set(k, s.a);
    }
    return txt + abcLetter(n.m, s) + (len === 1 ? '' : len) + (tieOut ? '-' : '');
  };
  p.notes.forEach((n, idx) => {
    const hasNext = idx < p.notes.length - 1;
    let start = -1;
    if (n.tri) {
      // Triole: ganz schreiben, Gruppe mit (3:2:n beginnen
      const g = groups.get(idx);
      const short = n.m !== null && n.d < 4;
      const sameBeam = inGroup > 0 && prev && prev.short && short && prev.tri;
      if (body && !/\s$/.test(body) && !sameBeam) body += ' ';
      start = header.length + body.length;
      if (g) {
        body += `(3:2:${g.count}`;
        inGroup = g.count;
        if (!g.complete && idx + g.count < p.notes.length) loose = true;   // am Ende: wird gerade noch getippt
      }
      body += noteText(n, n.d, true, !!n.tie && hasNext);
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
        if (start < 0) start = header.length + body.length;
        body += noteText(n, len, first, more || (!!n.tie && hasNext));
        prev = { short, pos, tri: false };
        left -= len; pos += len * 3; first = false;
        if (pos >= barLen) endBar();
      }
    }
    map[idx] = [start, header.length + body.replace(/[\s|]+$/, '').length];
  });
  const open = pos > 0 ? (barLen - pos) / 3 : 0;
  if (pos > 0) bars++;
  body = body.replace(/[\s|]+$/, '');
  if (!p.notes.length) body = `x${p.pickup || bar}`;   // leeres Notensystem
  return { abc: `${header}${body} |]`, map, bars, open, long, loose };
}

// Stück → „Lied“ für die Üben-Ansicht
export function pieceSong(piece) {
  const p = normalizePiece(piece);
  const key = keyById(p.key);
  const midis = p.notes.filter((n) => n.m !== null).map((n) => n.m);
  return {
    id: `st-${p.id}`, title: p.title.trim() || 'Ohne Titel', group: 'eigene', qpm: p.qpm,
    key: key.name, signs: key.signs,
    range: midis.length ? `${noteName(Math.min(...midis))} – ${noteName(Math.max(...midis))}` : '–',
    source: 'Eigenes Stück – nur auf diesem Gerät gespeichert',
    check: false, abc: pieceAbc(p).abc, own: p.id, empty: !midis.length,
  };
}
