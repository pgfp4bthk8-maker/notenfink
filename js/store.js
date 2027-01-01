// Speicher für Profile, Sterne und Übe-Verlauf (IndexedDB).
//
// Schutzregeln (aus SoulTape Stage übernommen, CLAUDE.md Regel 3 und 4):
// - Unlesbare Daten werden nie überschrieben. Sie lassen sich als Rettungsdatei speichern; erst „Neu beginnen“
//   legt sie beiseite (Eintrag 'unlesbar') und startet leer.
// - Daten einer neueren App-Version werden nicht angefasst (erst die App aktualisieren).
// - Datenversion SCHEMA mit Umwandlung älterer Stände in migrate(); neue Felder dürfen fehlen.
// - Vor dem Einspielen einer Sicherung wird der bisherige Stand beiseitegelegt ('vorher', immer nur einer).
// - Mehrere Fenster: Jede Änderung liest, ändert und schreibt in EINEM Schritt (Transaktion) – so kann ein
//   Fenster nie überschreiben, was ein anderes gerade gespeichert hat.
// - Ampel für die Sicherung wie in SoulTape (Fingerabdruck der gesicherten Daten, fällig nach 7 Tagen).

const DB_NAME = 'notenfink';
const DB_VERSION = 1;
const STORE = 'daten';           // Schlüssel: 'stand' (aktuell), 'vorher' (vor dem letzten Einspielen), 'unlesbar' (Rettung)
export const SCHEMA = 1;
// Aussehen je Profil (CLAUDE.md: verspielt / jugendlich / schlicht). Das Notenblatt bleibt immer schwarz auf weiß.
export const LOOKS = ['verspielt', 'jugendlich', 'schlicht'];
const LOG_MAX = 3000;            // so viele Übe-Einträge werden aufgehoben (reicht für Jahre)
const META = 'notenfink-sicherung';   // Stand der Sicherung (localStorage, gehört zum Gerät)
export const BACKUP_DUE_DAYS = 7;

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const clone = (o) => JSON.parse(JSON.stringify(o));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function fresh() {
  return { schema: SCHEMA, rev: 0, created: new Date().toISOString(), profiles: [], results: {}, log: [], pieces: [] };
}

// Ältere Stände auf den aktuellen Aufbau bringen. Bisher gibt es nur Version 1.
function migrate(d) {
  if (!Array.isArray(d.log)) d.log = [];
  if (!isObj(d.results)) d.results = {};
  if (!Array.isArray(d.pieces)) d.pieces = [];   // eigene Stücke, seit 0.9.0
  if (!isObj(d.noteStats)) d.noteStats = {};     // Problem-Töne je Profil, seit 0.24.0
  d.profiles.forEach((p) => {
    if (!p.instrument) p.instrument = 'trompete';
    if (!['locker', 'normal', 'streng'].includes(p.level)) p.level = 'locker';
    if (!LOOKS.includes(p.look)) p.look = 'verspielt';
    if (p.a4 !== 440 && p.a4 !== 442) p.a4 = 440;
  });
  d.schema = SCHEMA;
  return d;
}

// Gespeicherten Stand prüfen. Ergebnis: { d } (lesbar), { newer: true } oder { broken: true }
function check(raw) {
  if (raw === undefined || raw === null) return { d: null };
  if (!isObj(raw) || !Array.isArray(raw.profiles)) return { broken: true };
  if (typeof raw.schema === 'number' && raw.schema > SCHEMA) return { newer: true };
  if (!raw.profiles.every((p) => isObj(p) && typeof p.id === 'string' && typeof p.name === 'string')) return { broken: true };
  if (raw.results !== undefined && !isObj(raw.results)) return { broken: true };
  if (raw.log !== undefined && !Array.isArray(raw.log)) return { broken: true };
  if (raw.pieces !== undefined && !Array.isArray(raw.pieces)) return { broken: true };
  if (raw.sheets !== undefined && !Array.isArray(raw.sheets)) return { broken: true };
  return { d: migrate(clone(raw)) };
}

// ---------- IndexedDB ----------
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('kein-speicher')); return; }
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
    r.onsuccess = () => {
      const d = r.result;
      d.onversionchange = () => { d.close(); dbp = null; };   // neuere App-Version in einem anderen Fenster
      resolve(d);
    };
    r.onerror = () => reject(r.error || new Error('kein-speicher'));
    r.onblocked = () => reject(new Error('blockiert'));
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}
function req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function getKey(key) {
  const t = (await db()).transaction(STORE, 'readonly');
  return req(t.objectStore(STORE).get(key));
}
async function putKey(key, value) {
  const t = (await db()).transaction(STORE, 'readwrite');
  t.objectStore(STORE).put(value, key);
  return new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('abgebrochen')); });
}

// ---------- Zustand ----------
let state = fresh();
let problem = null;   // null | 'broken' | 'newer' | 'access'
let brokenRaw = null;

export const getState = () => state;
export const storageProblem = () => problem;

// Beim Start laden. Fragt den Browser außerdem, die Daten dauerhaft zu behalten (Safari löscht sonst evtl. nach Wochen).
export async function initStore() {
  try {
    const raw = await getKey('stand');
    const c = check(raw);
    if (c.broken) { problem = 'broken'; brokenRaw = raw; }
    else if (c.newer) problem = 'newer';
    else { problem = null; if (c.d) state = c.d; }
  } catch (e) { problem = 'access'; }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* egal */ }
  return state;
}

// Eine Änderung speichern: aktuellen Stand frisch lesen, fn(d) anwenden, zurückschreiben – in einem Schritt.
// Gibt den neuen Stand zurück. Bei unlesbaren Daten oder Daten einer neueren Version wird nichts geschrieben.
export async function mutate(fn) {
  if (problem === 'broken' || problem === 'newer') throw new Error(problem);
  const database = await db();
  const t = database.transaction(STORE, 'readwrite');
  const os = t.objectStore(STORE);
  let result = null, fail = null;
  const r = os.get('stand');
  r.onsuccess = () => {
    const c = check(r.result);
    if (c.broken) { fail = 'broken'; brokenRaw = r.result; t.abort(); return; }
    if (c.newer) { fail = 'newer'; t.abort(); return; }
    const d = c.d || fresh();
    fn(d);
    d.rev = (d.rev || 0) + 1;
    os.put(d, 'stand');
    result = d;
  };
  await new Promise((res, rej) => {
    t.oncomplete = res;
    t.onabort = () => (fail ? res() : rej(t.error || new Error('abgebrochen')));
    t.onerror = () => {};
  });
  if (fail) { problem = fail; throw new Error(fail); }
  state = result;
  problem = null;
  trackBackup();
  return state;
}

// Vor dem Anzeigen: hat ein anderes Fenster inzwischen gespeichert? Dann den neueren Stand übernehmen.
export async function refresh() {
  try {
    const c = check(await getKey('stand'));
    if (c.d && (c.d.rev || 0) !== (state.rev || 0)) state = c.d;
    if (c.broken) problem = 'broken';
    else if (c.newer) problem = 'newer';
    else if (problem === 'access') problem = null;
  } catch (e) { /* bisherigen Stand zeigen */ }
  return state;
}

// ---------- Unlesbare Daten ----------
export const rescueText = () => (brokenRaw === null ? null : JSON.stringify(brokenRaw, null, 2));
// Nach unlesbaren Daten leer beginnen: Der alte Stand wird vorher als 'unlesbar' aufgehoben.
export async function startOver() {
  if (problem !== 'broken') return;
  await putKey('unlesbar', { saved: new Date().toISOString(), raw: brokenRaw });
  await putKey('stand', fresh());
  state = fresh();
  problem = null;
  brokenRaw = null;
}

// ---------- Profile ----------
export const profileById = (id) => state.profiles.find((p) => p.id === id) || null;

// clef (seit 0.46.0, darf fehlen): 'bass' = Posaune im Bassschlüssel
export function addProfile(d, { name, level = 'locker', a4 = 440, instrument = 'trompete', clef = '' }) {
  const p = { id: uid(), name: String(name).trim().slice(0, 40), instrument, level, a4, look: 'verspielt', created: new Date().toISOString() };
  if (clef) p.clef = clef;
  d.profiles.push(p);
  return p;
}

// ---------- Lernpfad (seit 0.8.0) ----------
// Je Profil: stage = Stufe, an der gerade geübt wird; unlocked = höchste freigeschaltete Stufe.
// Beide Felder dürfen fehlen (ältere Stände, Sicherungen) – dann gilt Stufe 1.
// Freischalten (Nutzer-Entscheidung 03.12.2026): Die App schaltet die nächste Stufe frei, das Kind wählt selbst,
// wann es sie ausprobiert. Bedingung: UNLOCK_RUNS Durchgänge „Vom Blatt“ der höchsten Stufe mit mindestens
// UNLOCK_SHARE richtigen Noten (= mindestens 2 Sterne), egal in welchem Tempo.
export const UNLOCK_RUNS = 3;
export const UNLOCK_SHARE = 0.75;
const posInt = (v) => (Number.isInteger(v) && v >= 1 ? v : 1);
// Höchste Stufe des Lernpfads (Jagdhorn hat einen kürzeren, seit 0.43.0) – app.js setzt sie bei jedem Ansichtswechsel.
// Gespeichert wird weiter die ursprüngliche Zahl, damit beim Zurückwechseln des Instruments nichts verloren geht.
let stageCap = Infinity;
export function setStageCap(n) { stageCap = n > 0 ? n : Infinity; }
export const unlockedStage = (p) => Math.min(stageCap, Math.max(posInt(p && p.unlocked), posInt(p && p.stage)));
export const currentStage = (p) => Math.min(posInt(p && p.stage), unlockedStage(p));

// Wie viele gute „Vom Blatt“-Durchgänge es auf dieser Stufe schon gibt
export function stageProgress(d, profileId, stage) {
  const id = `ue-${stage}-blatt`;
  return d.log.filter((x) => x.p === profileId && x.song === id && x.total && x.ok / x.total >= UNLOCK_SHARE).length;
}

// Nach einem Durchgang aufrufen (innerhalb von mutate). Gibt die neu freigeschaltete Stufe zurück oder null.
export function checkUnlock(d, profileId, maxStage) {
  const p = d.profiles.find((x) => x.id === profileId);
  if (!p) return null;
  const u = unlockedStage(p);
  if (u >= maxStage || stageProgress(d, profileId, u) < UNLOCK_RUNS) return null;
  p.unlocked = u + 1;
  return u + 1;
}

// ---------- Zum Üben markiert (seit 0.59.0) ----------
// Je Profil: todo = [Lied-Ids] in der Reihenfolge des Markierens (Wunsch des Nutzers 19.12.2026: Lieder markieren,
// die geübt werden sollen – Knopf auf der Übe-Seite, Rahmen und Bereich „Zum Üben“ auf der Startseite, entfernen
// nur von Hand). Darf fehlen (ältere Stände, Sicherungen) – dann leer.
export const TODO_MAX = 60;
export function todoList(p) {
  const list = p && Array.isArray(p.todo) ? p.todo : [];
  return list.filter((x, i) => typeof x === 'string' && x && list.indexOf(x) === i).slice(0, TODO_MAX);
}
export const isTodo = (p, id) => todoList(p).includes(id);
// An/aus; gibt den neuen Zustand zurück
// also = weitere Ids, die als dasselbe Stück gelten (alte einstimmige Fassung, seit 0.65.0) – beim Entfernen fallen sie mit weg
export function toggleTodo(d, profileId, id, also = []) {
  const p = d.profiles.find((x) => x.id === profileId);
  if (!p || typeof id !== 'string' || !id) return false;
  const list = todoList(p);
  const same = [id, ...also];
  const on = !list.some((x) => same.includes(x));
  p.todo = on ? list.concat(id).slice(-TODO_MAX) : list.filter((x) => !same.includes(x));
  return on;
}

// Notiz am markierten Stück (seit 0.73.0, Issue #44): „Takt 5 bis 8 langsam“. Je Profil todoNotes = { Lied-Id: Text },
// darf fehlen. Bleibt beim Entfernen der Markierung gespeichert (nichts geht durch einen falschen Tipp verloren).
export const TODO_NOTE_MAX = 120;
export function todoNote(p, id) {
  const all = p && p.todoNotes && typeof p.todoNotes === 'object' ? p.todoNotes : {};
  return Object.prototype.hasOwnProperty.call(all, id) && typeof all[id] === 'string' ? all[id].slice(0, TODO_NOTE_MAX) : '';
}
export function setTodoNote(d, profileId, id, text) {
  const p = d.profiles.find((x) => x.id === profileId);
  if (!p || typeof id !== 'string' || !id) return;
  const all = p.todoNotes && typeof p.todoNotes === 'object' && !Array.isArray(p.todoNotes) ? p.todoNotes : {};
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, TODO_NOTE_MAX);
  if (t) all[id] = t; else delete all[id];
  p.todoNotes = all;
}

// ---------- Gehör mit dem Fink (seit 0.13.0) ----------
// Je Profil: ear = { nach: { level, top }, quiz: {…}, rhythmus: {…} } – level = woran geübt wird, top = höchste
// freigeschaltete Stufe. Darf fehlen (ältere Stände, Sicherungen) – dann Stufe 1. Ergebnisse laufen über
// recordPlay() mit der Id ohr-<art>-<stufe> (Sterne, Übe-Zeit und Serie wie bei den Liedern).
export function earState(p, type, max) {
  const e = p && isObj(p.ear) && isObj(p.ear[type]) ? p.ear[type] : {};
  const top = Math.min(max, posInt(e.top));
  return { level: Math.min(top, posInt(e.level)), top };
}
function earEntry(d, profileId, type) {
  const p = d.profiles.find((x) => x.id === profileId);
  if (!p) return null;
  if (!isObj(p.ear)) p.ear = {};
  if (!isObj(p.ear[type])) p.ear[type] = {};
  return p.ear[type];
}
// Stufe wählen (nur bis zur höchsten freigeschalteten)
export function setEarLevel(d, profileId, type, level, max) {
  const e = earEntry(d, profileId, type);
  if (!e) return;
  const top = Math.min(max, Math.max(posInt(e.top), posInt(e.level)));
  e.top = top;
  e.level = Math.max(1, Math.min(top, level));
}
// Nach einer guten Runde die nächste Stufe freischalten. Gibt die neue Stufe zurück oder null.
export function earUnlock(d, profileId, type, level, max) {
  const e = earEntry(d, profileId, type);
  if (!e) return null;
  const top = Math.max(posInt(e.top), posInt(e.level));
  if (level !== top || top >= max) { e.top = top; return null; }
  e.top = top + 1;
  return top + 1;
}

// ---------- Eigene Stücke (seit 0.9.0) ----------
// Vom Nutzer abgetippte Noten. Sie bleiben NUR auf diesem Gerät (und in Sicherungsdateien) – nie im Repository
// (CLAUDE.md, Regel 1). Sie gehören dem Gerät, nicht einem Profil. Aufbau siehe js/pieces.js.
export function addPiece(d, piece) {
  const p = { ...piece, id: uid(), created: new Date().toISOString(), updated: new Date().toISOString() };
  d.pieces.push(p);
  return p;
}
export function updatePiece(d, id, patch) {
  const p = d.pieces.find((x) => x.id === id);
  if (p) Object.assign(p, patch, { id, updated: new Date().toISOString() });
  return p || null;
}
// Löschen: Stück und seine Sterne. Der Übe-Verlauf bleibt (zählt weiter für Minuten und Übe-Serie).
export function deletePiece(d, id) {
  d.pieces = d.pieces.filter((x) => x.id !== id);
  Object.values(d.results).forEach((r) => { delete r[`st-${id}`]; });
  d.profiles.forEach((p) => { if (p.todoNotes && typeof p.todoNotes === 'object') delete p.todoNotes[`st-${id}`]; });
}

// ---------- Akkordblätter (seit 0.93.0) ----------
// Vom Nutzer eingefügt, nur auf diesem Gerät. d.sheets darf fehlen. Aufbau siehe js/chord-sheet.js.
export const sheetsOf = (d) => (Array.isArray(d.sheets) ? d.sheets.filter((x) => isObj(x) && typeof x.id === 'string') : []);
export function addSheet(d, sheet) {
  const now = new Date().toISOString(), s = { ...sheet, id: uid(), created: now, updated: now };
  d.sheets = sheetsOf(d).concat(s);
  return s;
}
export function updateSheet(d, id, patch) {
  const s = sheetsOf(d).find((x) => x.id === id);
  if (s) Object.assign(s, patch, { id, updated: new Date().toISOString() });
  return s || null;
}
export function deleteSheet(d, id) {
  d.sheets = sheetsOf(d).filter((x) => x.id !== id);
  Object.values(d.results).forEach((r) => { delete r[`bg-ab-${id}`]; });
}

// ---------- Sterne, Übe-Verlauf, Serie ----------
// Sterne (am 02.12.2026 mit dem Nutzer festgelegt): 1 ab 50 % richtigen Noten, 2 ab 75 %, 3 ab 90 % –
// der dritte aber nur im Zieltempo (100 %). Je Lied zählt das beste Ergebnis.
// help = mit Hilfe gespielt (Kopfhörer: eigene Stimme leise, seit 0.56.0) → höchstens 2 Sterne (Nutzer-Wunsch 19.12.2026)
// Halbe Sterne (seit 0.62.0, Nutzer-Entscheidung 19.12.2026: der Sprung von 2 auf 3 war zu grob): ½ ab 40 %, 1½ ab 65 %,
// 2½ ab 90 % unter dem Zieltempo. Gespeicherte ganze Sterne bleiben gültig; Summen können jetzt auf ½ enden.
export function starsFor(ok, total, tempo, help = false) {
  if (!total) return 0;
  const share = ok / total + 1e-9;
  if (share >= 0.9) return help ? 2 : tempo >= 100 ? 3 : 2.5;
  if (share >= 0.75) return 2;
  if (share >= 0.65) return 1.5;
  if (share >= 0.5) return 1;
  if (share >= 0.4) return 0.5;
  return 0;
}

export const dayKey = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Einen Durchgang eintragen. entry: { song, tempo, ms, ok?, total?, level? } – ok/total nur, wenn zugehört wurde.
// Gibt { stars, best, record } zurück (record = neuer Bestwert für dieses Lied).
export function recordPlay(d, profileId, entry) {
  const at = new Date().toISOString();
  d.log.push({ p: profileId, at, day: dayKey(), song: entry.song, tempo: entry.tempo, ms: Math.round(entry.ms || 0),
    ...(entry.total ? { ok: entry.ok, total: entry.total, level: entry.level } : {}), ...(entry.help ? { help: true } : {}) });
  if (d.log.length > LOG_MAX) d.log.splice(0, d.log.length - LOG_MAX);
  if (!entry.total) return { stars: 0, best: songResult(d, profileId, entry.song).stars || 0, record: false };
  const stars = starsFor(entry.ok, entry.total, entry.tempo, !!entry.help);
  const share = entry.ok / entry.total;
  const byP0 = d.results[profileId] || {};
  const prev = songResult(d, profileId, entry.song), existed = !!(byP0[entry.song] || (resultAlias[entry.song] && byP0[resultAlias[entry.song]]));   // mit dem Ergebnis der alten einstimmigen Fassung (seit 0.65.0)
  const byP = d.results[profileId] || (d.results[profileId] = {});
  const old = byP[entry.song];
  const better = !old || stars > old.stars || (stars === old.stars && share > old.share + 1e-9);
  if (better) byP[entry.song] = { stars, share: Math.round(share * 1000) / 1000, tempo: entry.tempo, level: entry.level, at, ...(entry.help ? { help: true } : {}) };
  const had = Number.isFinite(prev.stars) ? prev.stars : 0;
  return { stars, best: Math.max(stars, had), record: existed && stars > had };
}

// ---------- Problem-Töne (seit 0.24.0) ----------
// Je Profil und notiertem Ton (MIDI): wie oft gespielt (n), wie oft falsch (bad) und warum (why: Grund → Anzahl).
// Neuere Durchgänge zählen mehr: Ab 40 Einträgen werden alle Zahlen dieses Tons halbiert.
const NOTE_HALF = 40;
export function recordNotes(d, profileId, notes) {
  if (!isObj(d.noteStats)) d.noteStats = {};
  const byP = d.noteStats[profileId] || (d.noteStats[profileId] = {});
  notes.forEach(({ midi, ok, reason }) => {
    if (midi == null || ok == null) return;
    const s = byP[midi] || (byP[midi] = { n: 0, bad: 0, why: {} });
    if (s.n >= NOTE_HALF) {
      s.n /= 2; s.bad /= 2;
      Object.keys(s.why).forEach((k) => { s.why[k] /= 2; });
    }
    s.n++;
    if (!ok) { s.bad++; if (reason) s.why[reason] = (s.why[reason] || 0) + 1; }
  });
}
// Töne, die oft danebengehen: mind. 4× gespielt, mind. 30 % falsch. → [{ midi, n, share, reason }] (schlechteste zuerst)
export function problemNotes(d, profileId, { min = 4, share = 0.3, max = 5 } = {}) {
  const byP = (isObj(d.noteStats) && d.noteStats[profileId]) || {};
  return Object.keys(byP).map((k) => {
    const s = byP[k];
    const why = Object.keys(s.why || {}).sort((a, b) => s.why[b] - s.why[a])[0] || null;
    return { midi: Number(k), n: s.n, share: s.n ? s.bad / s.n : 0, reason: why };
  }).filter((x) => x.n >= min && x.share >= share).sort((a, b) => b.share - a.share).slice(0, max);
}

// Noten-Blitz (seit 0.20.0): wie recordPlay, dazu die Bestzeit je Note (bestMs, darf fehlen).
// Bestzeit zählt nur bei mindestens 75 % Treffern – sonst wäre Überspringen der schnellste Weg.
export function recordBlitz(d, profileId, { song, hits, total, ms, avgMs, level }) {
  const old = songResult(d, profileId, song);
  const res = recordPlay(d, profileId, { song, tempo: avgMs <= entryFast ? 100 : 90, ms, ok: hits, total, level });
  const cur = d.results[profileId] && d.results[profileId][song];
  let bestTime = false;
  if (cur) {
    const prev = old.bestMs || cur.bestMs || null;
    if (total && hits / total >= 0.75 && (!prev || avgMs < prev)) { cur.bestMs = Math.round(avgMs); bestTime = !!prev; }
    else if (prev) cur.bestMs = prev;
  }
  return { ...res, bestTime, bestMs: cur ? cur.bestMs || null : null };
}
const entryFast = 3000;   // wie BLITZ_FAST_MS in blitz.js

// Jedes Lied nur einmal (seit 0.65.0, docs/plan-lieder-einmal.md): Die zweistimmige Fassung ersetzt die einstimmige.
// Ergebnisse unter der alten Id (z. B. 'muss-i-denn') zählen für Stimme A ('zw-muss-i-denn-a') – der bessere Wert
// gewinnt. Gespeichert wird nichts umgeschrieben; app.js setzt die Zuordnung (neue Id → alte Id) je Instrument.
let resultAlias = {};
export function setResultAlias(map) { resultAlias = map || {}; }
const betterResult = (a, b) => (!b ? a : !a ? b : b.stars > a.stars || (b.stars === a.stars && (b.share || 0) > (a.share || 0) + 1e-9) ? b : a);
export const songResult = (d, profileId, songId) => {
  const byP = d.results[profileId] || {};
  const own = byP[songId], old = resultAlias[songId] ? byP[resultAlias[songId]] : null;
  return betterResult(own, old) || { stars: 0 };
};
// Summe aller Sterne, seit 0.62.0 auch mit halben (z. B. 226,5). Fink-Album, Federfarben und Weihnachtsbaum zählen ganze: wholeStars.
export const totalStars = (d, profileId) => Object.values(d.results[profileId] || {}).reduce((s, r) => s + (Number.isFinite(r.stars) ? r.stars : 0), 0);
export const wholeStars = (d, profileId) => Math.floor(totalStars(d, profileId));

// Übe-Serie: wie viele Tage hintereinander geübt wurde. Heute noch nicht geübt → die Serie bis gestern zählt noch.
export function streak(d, profileId, today = new Date()) {
  const days = new Set(d.log.filter((e) => e.p === profileId).map((e) => e.day));
  const cur = new Date(today);
  if (!days.has(dayKey(cur))) cur.setDate(cur.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(cur))) { n++; cur.setDate(cur.getDate() - 1); }
  return { days: n, today: days.has(dayKey(today)) };
}

// Wochenauswertung für die Eltern: die Woche (Montag bis Sonntag), in der `today` liegt.
// perDay (seit 0.29.0): Minuten je Tag, Montag zuerst; to = Sonntag.
export function weekSummary(d, profileId, today = new Date()) {
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));   // Montag
  const keys = [];
  for (let i = 0; i < 7; i++) { const t = new Date(start); t.setDate(start.getDate() + i); keys.push(dayKey(t)); }
  const from = keys[0], to = keys[6];
  const entries = d.log.filter((e) => e.p === profileId && e.day >= from && e.day <= to);
  const songs = {};
  entries.forEach((e) => { songs[e.song] = (songs[e.song] || 0) + 1; });
  const ms = {};
  entries.forEach((e) => { ms[e.day] = (ms[e.day] || 0) + (e.ms || 0); });
  return {
    from,
    to,
    days: new Set(entries.map((e) => e.day)).size,
    minutes: Math.round(entries.reduce((s, e) => s + (e.ms || 0), 0) / 60000),
    runs: entries.length,
    songs,
    perDay: keys.map((k) => ({ day: k, minutes: Math.round((ms[k] || 0) / 60000) })),
  };
}

// ---------- Wochenziel (seit 0.29.0) ----------
// Die Eltern legen je Profil fest, wie viele Minuten und/oder an wie vielen Tagen pro Woche geübt werden soll.
// profile.goal = { minutes, days } – darf fehlen; 0 = dieser Teil ist aus.
export const GOAL_MINUTES = [0, 30, 45, 60, 90, 120, 150, 180, 240];
export const GOAL_DAYS = [0, 2, 3, 4, 5, 6, 7];
export function weekGoal(p) {
  const g = p && isObj(p.goal) ? p.goal : {};
  return { minutes: GOAL_MINUTES.includes(g.minutes) ? g.minutes : 0, days: GOAL_DAYS.includes(g.days) ? g.days : 0 };
}
// Stand einer Woche gegen das Ziel → null, wenn kein Ziel gesetzt ist
export function goalProgress(d, p, today = new Date()) {
  const goal = weekGoal(p);
  if (!p || (!goal.minutes && !goal.days)) return null;
  const w = weekSummary(d, p.id, today);
  const done = (!goal.minutes || w.minutes >= goal.minutes) && (!goal.days || w.days >= goal.days);
  return { goal, w, done };
}

// ---------- Stand der Sicherung (Ampel) ----------
function hash(t) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
// Eigene Stücke zählen erst mit, wenn es welche gibt – sonst wäre nach dem Update jede alte Sicherung „veraltet“
const fingerprint = () => hash(JSON.stringify([state.profiles, state.results, state.log]
  .concat(state.pieces && state.pieces.length ? [state.pieces] : []).concat(sheetsOf(state).length ? [state.sheets] : [])));
const readMeta = () => { try { return JSON.parse(localStorage.getItem(META)) || {}; } catch (e) { return {}; } };
const saveMeta = (m) => { try { localStorage.setItem(META, JSON.stringify(m)); } catch (e) { /* egal */ } };

function trackBackup() {
  const m = readMeta();
  const dirty = fingerprint() !== m.mark;
  if (!dirty && m.dirtySince) { m.dirtySince = null; saveMeta(m); }
  else if (dirty && !m.dirtySince) { m.dirtySince = new Date().toISOString(); saveMeta(m); }
}
export function markBackupDone(at) { saveMeta({ at: at || new Date().toISOString(), mark: fingerprint(), dirtySince: null }); }

// level: 'ok' (alles gesichert) | 'warn' (neue Übe-Ergebnisse) | 'alert' (seit 7 Tagen ungesichert oder noch nie) | 'empty' (noch nichts da)
export function backupStatus() {
  const m = readMeta();
  const at = m.at || null;
  if (!state.profiles.length && !state.log.length && !(state.pieces || []).length && !sheetsOf(state).length) return { level: 'empty', at, days: 0 };
  if (at && fingerprint() === m.mark) return { level: 'ok', at, days: 0 };
  const days = m.dirtySince ? Math.floor((Date.now() - new Date(m.dirtySince).getTime()) / 86400000) : 0;
  if (!at) return { level: state.log.length ? 'alert' : 'warn', at, days };
  return { level: days >= BACKUP_DUE_DAYS ? 'alert' : 'warn', at, days };
}

// ---------- Aufnahmen (seit 0.25.0) ----------
// Je Profil und Übung zwei Aufnahmen: 'letzte' und 'beste'. Eigene Einträge im Speicher (nicht im Stand,
// der bei jeder Änderung ganz geschrieben wird): Schlüssel 'aufnahme|<Profil>|<Lied>|<letzte|beste>',
// Wert { blob, mime, at, ms, ok, total, tempo }. In der Sicherung nur, wenn ausgewählt (CLAUDE.md: abwählbar).
export const REC_PREFIX = 'aufnahme|';
export const recKey = (pid, song, slot) => `${REC_PREFIX}${pid}|${song}|${slot}`;
export async function saveRecording(key, rec) { await putKey(key, rec); }
// Seit 0.75.1 mit einer frischen Kopie im Arbeitsspeicher: Safari gibt Blobs direkt aus IndexedDB teils leer weiter (Teilen, Datei)
export async function loadRecording(key) {
  try {
    const v = await getKey(key);
    if (!v) return null;
    if (!(v.blob instanceof Blob)) return v;
    const data = await v.blob.arrayBuffer();
    return { ...v, blob: new Blob([data], { type: v.mime || v.blob.type || 'audio/mp4' }) };
  } catch (e) { return null; }
}
async function recordingKeys() {
  const t = (await db()).transaction(STORE, 'readonly');
  const keys = await req(t.objectStore(STORE).getAllKeys());
  return keys.filter((k) => typeof k === 'string' && k.startsWith(REC_PREFIX));
}
const blobToBase64 = (blob) => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ''));
  r.onerror = () => fail(r.error);
  r.readAsDataURL(blob);
});
// Alle Aufnahmen für die Sicherung (Text, base64) – vorher holen, das Speichern selbst bleibt dann ohne Warten
export async function recordingsForBackup() {
  const out = [];
  for (const key of await recordingKeys()) {
    const v = await getKey(key);
    if (!v || !(v.blob instanceof Blob)) continue;
    const { blob, ...meta } = v;
    out.push({ key, ...meta, data: await blobToBase64(blob) });
  }
  return out;
}
export async function recordingCount() { try { return (await recordingKeys()).length; } catch (e) { return 0; } }

// ---------- Sicherung als Datei ----------
// recordings: aus recordingsForBackup() (nur wenn die Aufnahmen mitgesichert werden sollen)
export function exportBackup(recordings) {
  const { rev, ...rest } = state;
  return JSON.stringify({ app: 'notenfink', type: 'sicherung', exported: new Date().toISOString(), ...rest,
    ...(recordings && recordings.length ? { recordings } : {}) }, null, 1);
}
export function backupFileName(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `notenfink-backup-${dayKey(date)}-${p(date.getHours())}${p(date.getMinutes())}.json`;
}

// Sicherungsdatei prüfen und lesen → { data, exported, recordings }; wirft mit verständlicher Meldung
export function readBackup(text) {
  let raw;
  try { raw = JSON.parse(text); } catch (e) { throw new Error('Das ist keine Sicherungsdatei von Notenfink.'); }
  if (isObj(raw) && raw.app === 'notenfink-stuecke') throw new Error('Das ist ein geteiltes Stück, keine Sicherung. Einlesen kannst du es unter „Lieder“ → „Meine“ → „Teilen und einlesen“.');
  if (!isObj(raw) || raw.app !== 'notenfink') throw new Error('Das ist keine Sicherungsdatei von Notenfink.');
  const c = check(raw);
  if (c.newer) throw new Error('Diese Sicherung stammt aus einer neueren Notenfink-Version. Bitte zuerst die App aktualisieren.');
  if (!c.d) throw new Error('Die Sicherungsdatei ist beschädigt und lässt sich nicht lesen.');
  const { app, type, exported, recordings, ...data } = c.d;
  return { data, exported, recordings };
}

// Stand eines anderen Geräts einarbeiten (seit 0.81.0, js/merge.js): zusammenführen statt ersetzen. Der bisherige Stand wird
// vorher beiseitegelegt; gerechnet wird in der Transaktion mit dem frischen Stand. data aus readBackup(), map siehe mergeStates.
export async function mergeBackup(data, map) {
  const { mergeStates } = await import('./merge.js');
  const before = await getKey('stand');
  if (before) await putKey('vorher', { saved: new Date().toISOString(), data: before });
  let info = null;
  await mutate((d) => {
    const rev = d.rev, r = mergeStates(d, data, map);
    info = r.info;
    Object.keys(d).forEach((k) => delete d[k]);
    Object.assign(d, r.data, { rev, schema: SCHEMA });
  });
  return info;
}

// Sicherung einspielen. Der bisherige Stand wird vorher beiseitegelegt (Rückweg mit restorePrevious).
export async function importBackup(text) {
  const { data, exported, recordings } = readBackup(text);
  if (problem === 'broken') await startOver();   // unlesbarer Stand wird dabei als 'unlesbar' aufgehoben
  const before = await getKey('stand');
  if (before) await putKey('vorher', { saved: new Date().toISOString(), data: before });
  await mutate((d) => { Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, data, { rev: (before && before.rev) || 0 }); });
  markBackupDone(exported);
  // Aufnahmen aus der Sicherung (seit 0.25.0) zurückschreiben; kaputte einzelne überspringen
  let recs = 0;
  if (Array.isArray(recordings)) {
    for (const r of recordings) {
      if (!r || typeof r.key !== 'string' || !r.key.startsWith(REC_PREFIX) || typeof r.data !== 'string') continue;
      try {
        const bin = atob(r.data);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const { key, data: _d, ...meta } = r;
        await putKey(key, { ...meta, blob: new Blob([bytes], { type: r.mime || 'audio/mp4' }) });
        recs++;
      } catch (e) { /* diese Aufnahme fehlt dann */ }
    }
  }
  return { kept: !!before, profiles: state.profiles.length, recordings: recs };
}

export async function previousInfo() {
  try {
    const v = await getKey('vorher');
    if (!v || !v.data || !Array.isArray(v.data.profiles)) return null;
    return { saved: v.saved, profiles: v.data.profiles.length, plays: (v.data.log || []).length };
  } catch (e) { return null; }
}

// Tauscht den aktuellen Stand gegen den beiseitegelegten – der aktuelle wird dabei selbst beiseitegelegt.
export async function restorePrevious() {
  const v = await getKey('vorher');
  const c = v && check(v.data);
  if (!c || !c.d) return false;
  const cur = await getKey('stand');
  await mutate((d) => { const rev = d.rev; Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, c.d, { rev }); });
  if (cur) await putKey('vorher', { saved: new Date().toISOString(), data: cur });
  return true;
}
