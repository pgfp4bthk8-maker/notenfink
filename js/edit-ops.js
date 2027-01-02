// Rechenkern des Noten-Editors (seit 0.108.0, docs/plan-noteneditor.md): Noten schieben, Länge ändern, kopieren, einfügen,
// Töne über Buchstaben finden. Keine Oberfläche – js/editor.js ruft das auf, prüfen lässt es sich mit Zufallsstücken.

import { isBar, keyById, spell, barLength, artsOf, cleanLy } from './pieces.js';

const STEP = [0, 2, 4, 5, 7, 9, 11];
const clone = (x) => JSON.parse(JSON.stringify(x));
const plainBar = (x) => isBar(x) && Object.keys(x).length === 1;
const len48 = (x) => (isBar(x) ? 0 : x.tri ? x.d * 2 : x.d * 3);

/** Nächste bzw. vorige Note (Pausen zählen mit, Taktstriche nicht) ab Stelle i, i selbst eingeschlossen; -1 = keine */
export function noteFrom(notes, i, dir) {
  for (let k = i; k >= 0 && k < notes.length; k += dir) if (!isBar(notes[k])) return k;
  return -1;
}

/** Note mit allen Noten, die über Haltebögen derselbe Ton sind: [erste, letzte] */
export function tieChain(notes, i) {
  const same = (a, b) => a >= 0 && b >= 0 && !isBar(notes[a]) && notes[a].tie && notes[a].m !== null && notes[a].m === notes[b].m;
  let lo = i, hi = i;
  for (;;) { const k = noteFrom(notes, lo - 1, -1); if (!same(k, lo)) break; lo = k; }
  for (;;) { const k = noteFrom(notes, hi + 1, 1); if (!same(hi, k)) break; hi = k; }
  return [lo, hi];
}

// Schreibweise so speichern, dass spell() genau diesen Buchstaben nimmt (nur, wenn es von selbst anders käme)
function respell(x, keyId, L, a) {
  delete x.sp;
  if (!a || spell(x.m, keyId).L === L) return;
  x.sp = a > 0 ? 'sharp' : 'flat';
  if (spell(x.m, keyId, x.sp).L !== L) delete x.sp;
}

/** Ton eine Stufe der Tonart höher (dir 1) oder tiefer (-1); Vorzeichen vor der Note wandern mit. Ändert x. */
export function stepNote(x, dir, keyId) {
  if (x.m === null) return;
  const sig = keyById(keyId).sig, s = spell(x.m, keyId, x.sp);
  const L = (s.L + dir + 7) % 7, up = s.L + dir > 6 ? 1 : s.L + dir < 0 ? -1 : 0;
  const a = Math.max(-1, Math.min(1, (sig[L] || 0) + s.a - (sig[s.L] || 0)));
  let m = (Math.floor((x.m - s.a) / 12) + up) * 12 + STEP[L] + a;
  if ((m - x.m) * dir <= 0) m = x.m + dir;   // enharmonisch gleich: wenigstens einen Halbton
  x.m = m;
  respell(x, keyId, L, a);
}

/** Töne in notes[lo … hi] schieben: { dir, octave }. Gebundene Nachbarn gehen mit. → neue Liste oder null (passt nicht auf die Klaviatur) */
export function shiftNotes(notes, lo, hi, { dir, octave }, keyId, range) {
  const out = clone(notes), a = tieChain(notes, lo)[0], b = tieChain(notes, hi)[1];
  for (let i = a; i <= b; i++) {
    const x = out[i];
    if (isBar(x) || x.m === null) continue;
    if (octave) x.m += 12 * dir; else stepNote(x, dir, keyId);
    if (x.m < range[0] || x.m > range[1]) return null;
  }
  return out;
}

/** Länge einer Note als Knöpfe: { d, dotted, tri } */
export function lengthOf(x) {
  if (x.tri) return { d: x.d, dotted: false, tri: true };
  return [1, 2, 4, 8, 16].includes(x.d) ? { d: x.d, dotted: false, tri: false } : { d: (x.d * 2) / 3, dotted: true, tri: false };
}
const setLength = (x, { d, dotted, tri }) => { x.d = dotted && !tri && d > 1 ? d * 1.5 : d; if (tri && d <= 8) x.tri = true; else delete x.tri; };

/** Länge aller Noten in lo … hi ändern (direkt in notes). what: { d } | 'dot' | 'tri' (an, wenn es nicht schon alle haben) */
export function changeLength(notes, lo, hi, what) {
  const list = notes.slice(lo, hi + 1).filter((x) => !isBar(x)).map((x) => ({ x, l: lengthOf(x) }));
  const all = (k) => list.every((q) => q.l[k]);
  const dot = !all('dotted'), tri = !all('tri');
  list.forEach(({ x, l }) => setLength(x, what === 'dot' ? { d: l.d, dotted: dot && l.d > 1, tri: false }
    : what === 'tri' ? { d: l.d > 8 ? 8 : l.d, dotted: false, tri } : { d: what.d, dotted: false, tri: l.tri }));
}

/** Stelle zum Kopieren: Noten, Schlüssel und ob es ganze Takte zwischen eigenen Taktstrichen sind */
export function cutOut(piece, lo, hi) {
  const n = piece.notes, items = clone(n.slice(lo, hi + 1));
  const len = items.reduce((s, x) => s + len48(x), 0), bar = barLength(piece.meter) * 3;
  return { items, clef: piece.clef || '', full: n.some(isBar) && len > 0 && len % bar === 0 && (lo === 0 || isBar(n[lo - 1])) && (hi === n.length - 1 || isBar(n[hi + 1])) };
}

/** Noten, unter denen eine Silbe stehen kann: keine Pausen, nicht das Ende eines Haltebogens (seit 0.109.0) */
export function sungNotes(notes) {
  const out = [];
  let prev = null;
  notes.forEach((x, i) => {
    if (isBar(x)) return;
    if (x.m !== null && !(prev && prev.tie && prev.m === x.m)) out.push(i);
    prev = x;
  });
  return out;
}
/** Liedtext lesen: { start (Stelle in sungNotes, an der er beginnt), list (Silben ab dort) } */
export function readWords(notes) {
  const all = sungNotes(notes).map((i) => cleanLy(notes[i]).ly || '');
  const start = Math.max(0, all.findIndex(Boolean));
  let end = all.length;
  while (end > start && !all[end - 1]) end--;
  return { start, list: all.slice(start, end) };
}
/** Silben ab Stelle start unter die Noten schreiben (ändert notes), alles andere verliert seinen Text. → Silben ohne Note */
export function writeWords(notes, start, list) {
  const at = sungNotes(notes);
  notes.forEach((x) => { delete x.ly; });
  list.slice(0, Math.max(0, at.length - start)).forEach((s, k) => { if (s) notes[at[start + k]].ly = s; });
  return list.slice(Math.max(0, at.length - start));
}
/** Artikulation an allen Tönen in lo … hi an oder aus (an, wenn sie nicht schon alle haben); Akzent und Marcato schließen sich aus */
export function toggleArt(notes, lo, hi, id) {
  const list = notes.slice(lo, hi + 1).filter((x) => !isBar(x) && x.m !== null);
  const on = !list.every((x) => artsOf(x).includes(id)), other = { accent: 'marcato', marcato: 'accent' }[id];
  list.forEach((x) => {
    const a = artsOf(x).filter((k) => k !== id && !(on && k === other));
    if (on) a.push(id);
    if (a.length) x.art = a; else delete x.art;
  });
}

/** Kopiertes an Stelle at einsetzen: → { notes, from, to (Stelle dahinter) } oder null, wenn Töne nicht auf die Klaviatur passen */
export function putIn(piece, at, clip, range) {
  const n = piece.notes, own = n.some(isBar);
  let items = clone(clip.items);
  if (items.some((x) => !isBar(x) && x.m !== null && (x.m < range[0] || x.m > range[1]))) return null;
  if (!own && n.length) items = items.filter((x) => !isBar(x));   // Stück ohne eigene Taktstriche: die App setzt sie weiter selbst
  const before = n[at - 1], after = n[at];
  while (items.length && plainBar(items[0]) && (at === 0 || isBar(before))) items.shift();
  while (items.length && plainBar(items[items.length - 1]) && isBar(after)) items.pop();
  if (own && clip.full && items.length) {   // ganze Takte: fehlenden Taktstrich dazwischen setzen
    let len = 0;
    for (let i = at - 1; i >= 0 && !isBar(n[i]); i--) len += len48(n[i]);
    if (before && !isBar(before) && len % (barLength(piece.meter) * 3) === 0 && (!after || isBar(after))) items.unshift({ bar: true });
    else if (after && !isBar(after) && (at === 0 || isBar(before))) items.push({ bar: true });
  }
  return { notes: [...n.slice(0, at), ...items, ...n.slice(at)], from: at, to: at + items.length };
}

/** Stelle lo … hi entfernen; bleiben dabei zwei Taktstriche nebeneinander stehen, fällt ein einfacher weg */
export function takeOut(notes, lo, hi) {
  const out = [...notes.slice(0, lo), ...notes.slice(hi + 1)];
  let at = lo;
  if (at > 0 && isBar(out[at - 1]) && isBar(out[at])) {
    if (plainBar(out[at])) out.splice(at, 1); else if (plainBar(out[at - 1])) { out.splice(at - 1, 1); at--; }
  }
  return { notes: out, at };
}

/** Ton zu einem getippten Buchstaben, möglichst nah an near: { m, sp? } oder null. Deutsch: h und b sind feste Töne. */
export function letterNote(letter, near, keyId, notation, range) {
  const c = letter.toUpperCase(), german = notation !== 'en';
  const L = 'CDEFGAB'.indexOf(c === 'H' ? 'B' : c);
  if (L < 0 || (c === 'H' && !german)) return null;
  const a = german && c === 'H' ? 0 : german && c === 'B' ? -1 : keyById(keyId).sig[L] || 0;
  let best = null;
  for (let o = 0; o < 11; o++) {
    const m = o * 12 + STEP[L] + a;
    if (m >= range[0] && m <= range[1] && (best === null || Math.abs(m - near) < Math.abs(best - near))) best = m;
  }
  if (best === null) return null;
  const x = { m: best };
  respell(x, keyId, L, a);
  return x;
}
