// Abgleich zwischen zwei Geräten (seit 0.81.0, Plan docs/plan-abgleich.md): zwei Stände zu einem zusammenführen, statt einen durch
// den anderen zu ersetzen. Reine Rechnung ohne Oberfläche und ohne Speicher – ein Heim-Server könnte später dieselbe Regel nutzen.
//
// Grundsätze:
// - Nichts geht verloren: Übe-Verlauf = beide zusammen (jeder Durchgang nur einmal), Sterne = das bessere Ergebnis je Lied,
//   Stufen = die höhere, Fink-Sachen = alles, was auf einem der Geräte verdient wurde.
// - Dieselbe Datei zweimal einlesen ändert beim zweiten Mal nichts.
// - Einstellungen eines Profils (Name, Instrument, Strenge, Aussehen …) bleiben, wie sie auf diesem Gerät sind.
// - Gelöschtes kann zurückkommen, wenn es auf dem anderen Gerät noch da ist – lieber zu viel als etwas verloren.

import { playStars } from './silvester.js';

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const obj = (x) => (isObj(x) ? x : {});
const num = (x) => (Number.isFinite(x) ? x : 0);
const clone = (o) => JSON.parse(JSON.stringify(o));
const LOG_MAX = 3000;   // wie in store.js

/** Welches Profil von hier gehört zu einem Profil der Datei? Gleiche Kennung, sonst gleicher Name (nur ein Vorschlag) */
export function matchProfile(mine, p) {
  const same = mine.profiles.find((x) => x.id === p.id);
  if (same) return same.id;
  const name = (s) => String(s || '').trim().toLowerCase();
  const byName = mine.profiles.filter((x) => name(x.name) === name(p.name));
  return byName.length === 1 ? byName[0].id : null;
}

const better = (a, b) => {
  if (!isObj(a)) return b;
  if (!isObj(b)) return a;
  // Gleich gut: das neuere, damit nach dem Rückweg beide Geräte dasselbe zeigen
  const tie = num(b.stars) === num(a.stars) && Math.abs(num(b.share) - num(a.share)) < 1e-9;
  const win = num(b.stars) > num(a.stars) || (num(b.stars) === num(a.stars) && num(b.share) > num(a.share) + 1e-9) || (tie && String(b.at || '') > String(a.at || '')) ? b : a;
  const ms = [a.bestMs, b.bestMs].filter((x) => Number.isFinite(x) && x > 0);
  return ms.length ? { ...win, bestMs: Math.min(...ms) } : win;
};
// Früherer Zeitpunkt gewinnt (wann verdient, wann angekommen)
const earliest = (a, b) => (typeof a !== 'string' ? b : typeof b !== 'string' ? a : a < b ? a : b);
const mergeDates = (a, b) => { const out = { ...obj(a) }; Object.entries(obj(b)).forEach(([k, v]) => { out[k] = earliest(out[k], v); }); return out; };
const maxOf = (a, b, key) => Math.max(num(obj(a)[key]), num(obj(b)[key]));
// Lernpfad { stage, unlocked }: höchste Freischaltung, geübte Stufe vom Gerät, auf dem zuletzt geübt wurde
const path = (a, b, late) => ({ ...obj(b), ...obj(a), stage: num(obj(late).stage) || num(obj(a).stage) || num(obj(b).stage) || 1, unlocked: Math.max(1, maxOf(a, b, 'unlocked')) });

function mergeProfile(a, b, theirsLater, d, log) {
  const late = theirsLater ? b : a;
  const out = { ...clone(b), ...a, id: a.id };   // Felder, die es nur dort gibt, kommen dazu
  if (a.stage || b.stage || a.unlocked || b.unlocked) { const s = path(a, b, late); out.stage = s.stage; out.unlocked = s.unlocked; }
  ['acc', 'strum', 'drums'].forEach((k) => { if (isObj(a[k]) || isObj(b[k])) out[k] = path(a[k], b[k], late[k]); });
  if (isObj(a.ear) || isObj(b.ear)) {
    out.ear = {};
    new Set([...Object.keys(obj(a.ear)), ...Object.keys(obj(b.ear))]).forEach((t) => {
      const x = obj(obj(a.ear)[t]), y = obj(obj(b.ear)[t]);
      out.ear[t] = { ...y, ...x, level: num(obj(obj(late.ear)[t]).level) || num(x.level) || num(y.level) || 1, top: Math.max(1, num(x.top), num(y.top), num(x.level), num(y.level)) };
    });
  }
  if (Array.isArray(a.todo) || Array.isArray(b.todo)) out.todo = [...new Set([...(Array.isArray(a.todo) ? a.todo : []), ...(Array.isArray(b.todo) ? b.todo : [])])];
  if (isObj(a.todoNotes) || isObj(b.todoNotes)) out.todoNotes = { ...obj(b.todoNotes), ...obj(a.todoNotes) };
  if (isObj(a.finch) || isObj(b.finch)) {
    const x = obj(a.finch), y = obj(b.finch), got = {};
    new Set([...Object.keys(obj(x.got)), ...Object.keys(obj(y.got))]).forEach((k) => {
      const m = obj(obj(x.got)[k]), t = obj(obj(y.got)[k]);
      got[k] = { ...t, ...m, at: earliest(m.at, t.at), seen: !!m.seen || !!t.seen };
    });
    out.finch = { ...y, ...x, got, wear: isObj(x.wear) && Object.keys(x.wear).length ? x.wear : obj(y.wear), colorsSeen: maxOf(x, y, 'colorsSeen') };
  }
  if (isObj(a.care) || isObj(b.care)) {   // Pflege: je Aufgabe der spätere Tag
    out.care = { ...obj(b.care), ...obj(a.care) };
    Object.entries(obj(b.care)).forEach(([k, v]) => { if (typeof v === 'string' && !(out.care[k] >= v)) out.care[k] = v; });
  }
  if (isObj(a.xmas) && isObj(b.xmas)) {
    out.xmas = { ...b.xmas, ...a.xmas, balls: { ...obj(b.xmas.balls), ...obj(a.xmas.balls) }, seen: maxOf(a.xmas, b.xmas, 'seen') };
    if (a.xmas.seenAt != null || b.xmas.seenAt != null) out.xmas.seenAt = maxOf(a.xmas, b.xmas, 'seenAt');
  }
  if (isObj(a.silvester) && isObj(b.silvester)) {
    const x = a.silvester, y = b.silvester;
    out.silvester = num(y.year) > num(x.year) ? { ...x, ...y } : { ...y, ...x };
    if (x.year === y.year) { out.silvester.rockets = maxOf(x, y, 'rockets'); out.silvester.stars = maxOf(x, y, 'stars'); }
    const show = [x.show, y.show].find((s) => Array.isArray(s) && s.length);
    if (show) out.silvester.show = show;
  }
  if (isObj(a.reise) || isObj(b.reise)) {
    out.reise = {};
    new Set([...Object.keys(obj(a.reise)), ...Object.keys(obj(b.reise))]).forEach((y) => {
      const m = obj(a.reise)[y], t = obj(b.reise)[y];
      if (!isObj(m) || !isObj(t)) { out.reise[y] = clone(isObj(m) ? m : obj(t)); return; }
      out.reise[y] = mergeReise(m, t, y, a.id, b.id, d, log);
    });
  }
  return out;
}

// Kilometer: Jedes Gerät hat seine abgeschlossenen Tage schon zusammengezählt (sum bis day). Neu gerechnet wird aus dem
// gemeinsamen Verlauf; ist der schon gekürzt, gilt mindestens der größere der beiden alten Stände – der Fink fällt nie zurück.
function mergeReise(m, t, y, mineId, theirId, d, log) {
  const from = `${y}-01-07`, dayOf = (r) => (typeof r.day === 'string' ? r.day : '');
  const day = dayOf(m) > dayOf(t) ? dayOf(m) : dayOf(t);
  const upTo = (r, data, pid) => num(r.sum) + (day ? playStars(data, pid, from, day, dayOf(r)) : 0);
  const sum = Math.max(upTo(m, d.mine, mineId), upTo(t, d.theirs, theirId), day ? playStars({ log }, mineId, from, day) : 0);
  const out = { ...t, ...m, sum, day, at: mergeDates(m.at, t.at), gold: mergeDates(m.gold, t.gold), fed: maxOf(m, t, 'fed') };
  if (Number.isInteger(m.gift) || Number.isInteger(t.gift)) out.gift = maxOf(m, t, 'gift');
  return out;
}

/**
 * theirs in mine einarbeiten. map: { <Profil-Id in theirs>: <Profil-Id hier> | 'neu' | 'nicht' }; fehlt ein Eintrag, gilt matchProfile.
 * → { data: neuer Stand, info: { runs (neue Durchgänge), results (bessere Ergebnisse), pieces, profiles (neue) }, ids: { theirs-Id: Id hier } }
 */
export function mergeStates(mine, theirs, map = {}) {
  const d = { mine, theirs: clone(theirs) }, info = { runs: 0, results: 0, pieces: 0, profiles: 0 };
  const ids = {};
  d.theirs.profiles.forEach((p) => {
    const to = map[p.id] || matchProfile(mine, p) || 'neu';
    if (to === 'nicht') return;
    // „neu“ behält die Kennung der Datei, damit der nächste Abgleich das Profil wiedererkennt
    ids[p.id] = to === 'neu' ? (mine.profiles.some((x) => x.id === p.id) ? `${p.id}-2` : p.id) : to;
  });
  const out = { ...clone(d.theirs), ...clone(mine) };
  if (typeof mine.created === 'string' || typeof theirs.created === 'string') out.created = earliest(mine.created, theirs.created);

  // Übe-Verlauf: gleicher Durchgang = gleiches Profil, gleicher Zeitpunkt, gleiches Stück
  const keyOf = (e) => `${e.p}|${e.at}|${e.song}`;
  const seen = new Set(mine.log.map(keyOf));
  const add = [];
  d.theirs.log.forEach((e) => {
    if (!isObj(e) || !ids[e.p]) return;
    const x = { ...e, p: ids[e.p] };
    if (seen.has(keyOf(x))) return;
    seen.add(keyOf(x));
    add.push(x);
  });
  const full = clone(mine.log).concat(add).map((e, i) => [e, i])
    .sort(([a, i], [b, k]) => (String(a.at) < String(b.at) ? -1 : String(a.at) > String(b.at) ? 1 : i - k)).map(([e]) => e);
  out.log = full.slice(-LOG_MAX);
  const kept = new Set(out.log.map(keyOf));
  info.runs = add.filter((e) => kept.has(keyOf(e))).length;

  // Eigene Stücke: gleiche Kennung → der zuletzt geänderte Stand
  const newest = (key) => {
    const pieces = new Map(clone(mine[key] || []).filter(isObj).map((x) => [x.id, x]));
    (d.theirs[key] || []).forEach((x) => {
      if (!isObj(x) || typeof x.id !== 'string') return;
      const old = pieces.get(x.id);
      const rank = (o) => String(o.updated || '') + JSON.stringify(o);   // gleiche Zeit: irgendeine feste Reihenfolge
      if (old && !(rank(x) > rank(old))) return;
      pieces.set(x.id, x);
      info.pieces++;
    });
    return [...pieces.values()];
  };
  out.pieces = newest('pieces');
  if (mine.sheets || d.theirs.sheets) out.sheets = newest('sheets');   // Akkordblätter (seit 0.93.0)

  out.results = clone(mine.results || {});
  out.noteStats = clone(mine.noteStats || {});
  out.profiles = clone(mine.profiles);
  d.theirs.profiles.forEach((p) => {
    const id = ids[p.id];
    if (!id) return;
    const last = (log, pid) => log.reduce((m, e) => (e && e.p === pid && String(e.at) > m ? String(e.at) : m), '');
    const theirsLater = last(d.theirs.log, p.id) > last(mine.log, id);
    const k = out.profiles.findIndex((x) => x.id === id);
    if (k < 0) { out.profiles.push({ ...p, id }); info.profiles++; }
    else out.profiles[k] = mergeProfile(out.profiles[k], p, theirsLater, d, full);
    // Sterne: das bessere Ergebnis je Stück
    const mineR = out.results[id] || (out.results[id] = {});
    Object.entries(obj(obj(d.theirs.results)[p.id])).forEach(([song, r]) => {
      if (!isObj(r)) return;
      const win = better(mineR[song], r);
      if (JSON.stringify(win) !== JSON.stringify(mineR[song])) { mineR[song] = win; info.results++; }
    });
    // Problem-Töne: Zählungen lassen sich nicht addieren (doppeltes Einlesen) – es gilt das Gerät, auf dem zuletzt geübt wurde
    const theirN = obj(obj(d.theirs.noteStats)[p.id]), mineN = obj(out.noteStats[id]);
    if (Object.keys(theirN).length) out.noteStats[id] = theirsLater ? { ...mineN, ...theirN } : { ...theirN, ...mineN };
  });
  return { data: out, info, ids };
}
