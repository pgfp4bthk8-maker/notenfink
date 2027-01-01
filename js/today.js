// „Dein Plan für heute“ (seit 0.83.0, docs/plan-bedienung.md): reine Rechnung aus Verlauf, Sternen und Markierungen,
// kein eigenes Speicherfeld. Gewählt wird immer nach dem Stand VOR heute – so springt der Plan während des Tages nicht um.
// Ein Schritt ist geschafft, wenn heute etwas Passendes gespielt wurde (auch etwas anderes als vorgeschlagen).

import { dayKey, songResult } from './store.js';

const REAL_MS = 30000;   // ohne Bewertung zählt ein Durchgang ab 30 s
const BORED_DAYS = 4;    // so oft in den letzten 7 Tagen geübt → auch mal ein anderes Lied vorschlagen
const NO_SONG = /^(ue-|pt-|ak-|sm-|ohr-|blitz-|tr-\d|aufwaermen$)/;
export const isSongId = (id) => !NO_SONG.test(String(id));
/** Duett: beide Stimmen sind dasselbe Stück */
export const pieceKey = (id) => String(id).replace(/^(zw-.+)-[abc]$/, '$1');

const mine = (d, pid) => d.log.filter((e) => e && e.p === pid && e.song);
const counts = (e) => !!e.total || (e.ms || 0) >= REAL_MS;
/** Gerade oder ungerade Tage (Problem-Töne kommen an jedem zweiten Tag) */
export function evenDay(today = new Date()) {
  return Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000) % 2 === 0;
}
/** Zuletzt heute gespielte Id, die passt (match = (id) => bool), sonst null */
export function doneToday(d, pid, match, today = new Date()) {
  const key = dayKey(today);
  const e = mine(d, pid).filter((x) => x.day === key && counts(x) && match(x.song)).pop();
  return e ? e.song : null;
}
/**
 * Lied für heute: markierte Stücke zuerst (das am längsten nicht geübte), dann das zuletzt geübte ohne drei Sterne,
 * dann ein neues auf der höchsten freien Stufe, sonst das am längsten nicht gespielte.
 * songs = [{ id, stage, neu }], marked = Ids, canon = alte Lied-Id → heutige Id
 */
export function pickSong(d, pid, songs, marked, unlocked, { today = new Date(), canon = (x) => x } = {}) {
  const now = dayKey(today), weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const from = dayKey(weekAgo), last = new Map(), days = new Map();
  mine(d, pid).forEach((e) => {
    if (e.day >= now || !counts(e)) return;
    const k = pieceKey(canon(e.song));
    last.set(k, e.at || e.day);
    if (e.day >= from) days.set(k, (days.get(k) || new Set()).add(e.day));
  });
  const stars = (id) => songResult(d, pid, id).stars || 0;
  const lastOf = (id) => last.get(pieceKey(id)) || '';
  const oldest = (a, b) => (lastOf(a.id) < lastOf(b.id) ? -1 : lastOf(a.id) > lastOf(b.id) ? 1 : 0);
  const open = marked.filter((id) => stars(id) < 3).map((id) => ({ id })).sort(oldest);
  if (open.length) return { id: open[0].id, why: 'marked' };
  const known = songs.filter((x) => (x.stage || 99) <= unlocked);
  const recent = songs.filter((x) => lastOf(x.id) && stars(x.id) < 3 && (days.get(pieceKey(x.id)) || new Set()).size < BORED_DAYS)
    .sort((a, b) => oldest(b, a))[0];
  if (recent) return { id: recent.id, why: 'recent' };
  const fresh = known.filter((x) => !lastOf(x.id) && !stars(x.id)).sort((a, b) => (a.neu ? 1 : 0) - (b.neu ? 1 : 0) || b.stage - a.stage)[0];
  if (fresh) return { id: fresh.id, why: 'fresh' };
  const rest = known.slice().sort((a, b) => (stars(a.id) >= 3 ? 1 : 0) - (stars(b.id) >= 3 ? 1 : 0) || oldest(a, b))[0];
  return rest ? { id: rest.id, why: 'again' } : null;
}
/** Woche für die sieben Kreise: [{ name, done, today }] ab Montag */
export function weekDots(d, pid, w, today = new Date()) {
  const days = new Set(mine(d, pid).map((e) => e.day)), key = dayKey(today);
  return w.perDay.map((x, i) => ({ name: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i], done: days.has(x.day), today: x.day === key }));
}
