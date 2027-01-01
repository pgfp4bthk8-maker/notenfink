// „Dein Plan für heute“ (seit 0.83.0, docs/plan-bedienung.md): reine Rechnung aus Verlauf, Sternen und Markierungen,
// kein eigenes Speicherfeld. Gewählt wird immer nach dem Stand VOR heute – so springt der Plan während des Tages nicht um.
// Ein Schritt ist geschafft, wenn heute etwas Passendes gespielt wurde (auch etwas anderes als vorgeschlagen).

import { dayKey, songResult } from './store.js';

const REAL_MS = 30000;   // ohne Bewertung zählt ein Durchgang ab 30 s
const BORED_DAYS = 4;    // so oft in den letzten 7 Tagen geübt → auch mal ein anderes Lied vorschlagen
const NO_SONG = /^(ue-|pt-|ak-|sm-|ohr-|blitz-|quiz-|inst-|dirigent-|tr-\d|aufwaermen$)/;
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
const SAFE_STARS = 2;   // so viele Sterne = „kann ich“
/**
 * „Passt jetzt zu dir“ (seit 0.90.0): höchstens drei Lieder nach dem Lernstand → [{ kind, item, stars, played, old }]
 * kind: 'fit' (genau auf der Stufe), 'safe' (leichter, klappt sicher), 'goal' (etwas schwerer, zum Hinarbeiten).
 * Könnte ein Kind mehr, als der Lernpfad weiß (zwei Lieder einer höheren Stufe mit 2 Sternen), zählt diese Stufe.
 * Wechselt jede Woche, innerhalb der Woche bleibt die Auswahl stehen, bis ein Lied drei Sterne hat.
 */
export function suggestSongs(d, pid, songs, unlocked, { today = new Date(), canon = (x) => x } = {}) {
  const now = dayKey(today), last = new Map();
  mine(d, pid).forEach((e) => { if (e.day < now && counts(e)) last.set(pieceKey(canon(e.song)), e.day); });
  const week = Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000 + 3) / 7);   // ab Montag
  const all = songs.filter((x) => x.stage).map((x) => ({ item: x, stage: x.stage, neu: !!x.neu, played: last.get(pieceKey(x.id)) || '',
    stars: Math.max(0, ...(x.voices || [x]).map((v) => songResult(d, pid, v.id).stars || 0)) }));
  const can = all.filter((x) => x.stars >= SAFE_STARS).map((x) => x.stage).sort((a, b) => b - a);
  const level = Math.max(unlocked, can[1] || 0), out = [], used = new Set();
  const take = (kind, list, ...by) => {
    const order = (a, b) => by.reduce((r, f) => r || f(a) - f(b), 0), l = list.filter((x) => !used.has(x)).sort(order);
    const same = l.filter((x) => order(x, l[0]) === 0), best = same[week % same.length];   // gleich gute wechseln sich wochenweise ab
    if (best) { used.add(best); out.push({ kind, item: best.item, stars: best.stars, played: !!best.played, old: best.stars >= 3 }); }
    return best;
  };
  const open = all.filter((x) => x.stars < 3), known = (x) => x.stage <= level && !x.neu;
  const fit = take('fit', open.filter(known), (x) => -x.stage, (x) => (x.played ? 1 : 0));
  // Leichter als „genau richtig“: möglichst zwei Stufen darunter, sonst ein schon geschafftes Lied, das lange nicht dran war
  const top = fit ? fit.stage : level + 1, day = (x) => (x.played ? Number(x.played.replace(/-/g, '')) : 0);
  if (!take('safe', open.filter((x) => known(x) && x.stage < top), (x) => (x.stage <= level - 2 ? 0 : 1), (x) => (x.played ? 1 : 0), (x) => -x.stage)) take('safe', all.filter((x) => x.stars >= 3), day);
  // Ziel: die nächste Stufe; ein schon angefangenes zuerst. Ganz oben: Lieder mit neuen Tönen, dann fehlende dritte Sterne
  const next = open.filter((x) => !known(x));
  take('goal', next.length ? next : open, (x) => (x.played && x.stage <= level + 3 ? 0 : 1), (x) => (next.length ? x.stage : -x.stage), (x) => (x.neu ? 1 : 0));
  return ['safe', 'fit', 'goal'].map((k) => out.find((x) => x.kind === k)).filter(Boolean).map((x) => ({ ...x, level }));
}
const REST_DAYS = 60;   // länger her zählt nicht mehr extra, noch nie gespielt zählt genauso viel
/**
 * „Überrasch mich“ (seit 0.104.0): ein zufälliges Lied, das zur Stufe passt → Eintrag aus songs oder null (weniger als zwei zur Auswahl).
 * Ohne drei Sterne zuerst; je länger nicht gespielt, desto wahrscheinlicher. Heute Gespieltes und skip (zuletzt vorgeschlagen) nur, wenn sonst nichts bleibt.
 */
export function surpriseSong(d, pid, songs, unlocked, { today = new Date(), canon = (x) => x, skip = '', rnd = Math.random } = {}) {
  const last = new Map(), days = (k) => Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10))) / 86400000, now = days(dayKey(today));
  mine(d, pid).forEach((e) => { if (counts(e)) last.set(pieceKey(canon(e.song)), e.day); });
  const ago = (x) => { const k = last.get(pieceKey(x.id)); return k ? Math.max(0, now - days(k)) : REST_DAYS; };
  const stars = (x) => Math.max(0, ...(x.voices || [x]).map((v) => songResult(d, pid, v.id).stars || 0));
  const known = songs.filter((x) => x.stage && x.stage <= unlocked && !x.neu);
  if (known.length < 2) return null;
  const other = known.filter((x) => x.id !== skip), rested = other.filter((x) => ago(x) > 0), open = rested.filter((x) => stars(x) < 3);
  const list = open.length ? open : rested.length ? rested : other;
  const weight = (x) => Math.min(REST_DAYS, Math.max(1, ago(x)));
  let r = rnd() * list.reduce((a, x) => a + weight(x), 0);
  return list.find((x) => (r -= weight(x)) < 0) || list[list.length - 1];
}
/** Woche für die sieben Kreise: [{ name, done, today }] ab Montag */
export function weekDots(d, pid, w, today = new Date()) {
  const days = new Set(mine(d, pid).map((e) => e.day)), key = dayKey(today);
  return w.perDay.map((x, i) => ({ name: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i], done: days.has(x.day), today: x.day === key }));
}
