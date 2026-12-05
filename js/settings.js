// Einstellungen dieses Geräts (localStorage). Klein und gerätebezogen: Die Verzögerung des Mikrofons
// hängt vom Gerät ab. Später kommen Kammerton und Strenge in die Profile (IndexedDB, siehe CLAUDE.md).

const KEY = 'notenfink-geraet';

export const DEFAULTS = {
  listen: true,        // Mikrofon hört beim Üben zu
  metro: true,         // visuelles Metronom läuft beim Spielen weiter (eingezählt wird immer)
  countClick: false,   // hörbarer Klick beim Einzählen, nur vor dem ersten Ton (seit 0.16.0)
  beatMarks: true,     // Zählzeiten unter jedem Takt, leuchten im Takt (seit 0.17.0)
  level: 'locker',     // Strenge der Bewertung: 'locker' | 'normal' | 'streng'
  a4: 440,             // Kammerton in Hz (440 oder 442) – gilt für Bewertung und Anzeige
  latencyMs: 80,       // Verzögerung des Mikrofons (eingemessen), in Millisekunden
  calibrated: false,   // wurde schon eingemessen?
  profileId: null,     // zuletzt benutztes Profil (die App öffnet direkt darin)
  chords: false,       // Klavier-Akkorde über den Noten (notierte Tonart), seit 0.7.0
  notation: 'de',      // Akkord-Schreibweise: 'de' (B = Bb, H = B) oder 'en'
  noteMarks: '',       // unter den Noten: '' | 'griff' | 'name' | 'beide' (seit 0.21.0)
  record: true,        // Durchgänge mit Mikrofon aufnehmen, nur auf dem Gerät (seit 0.25.0)
  recBackup: false,    // Aufnahmen in die Sicherung (seit 0.25.0, CLAUDE.md: abwählbar)
  waitSongs: [],       // Lieder/Übungen mit eingeschaltetem Warte-Modus (Ids, seit 0.30.1 – vorher nur in der Sitzung)
};
const WAIT_MAX = 300;   // so viele Ids werden höchstens gemerkt
// Seit 0.5.0 gehören level und a4 zum Profil (js/store.js). Hier bleiben sie nur als Startwert für das erste Profil.

export function loadSettings() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
  const s = { ...DEFAULTS };
  if (raw && typeof raw === 'object') {
    if (typeof raw.listen === 'boolean') s.listen = raw.listen;
    if (typeof raw.metro === 'boolean') s.metro = raw.metro;
    if (typeof raw.countClick === 'boolean') s.countClick = raw.countClick;
    if (typeof raw.beatMarks === 'boolean') s.beatMarks = raw.beatMarks;
    if (['', 'griff', 'name', 'beide'].includes(raw.noteMarks)) s.noteMarks = raw.noteMarks;
    if (typeof raw.record === 'boolean') s.record = raw.record;
    if (typeof raw.recBackup === 'boolean') s.recBackup = raw.recBackup;
    if (Array.isArray(raw.waitSongs)) s.waitSongs = raw.waitSongs.filter((x) => typeof x === 'string' && x.length < 200).slice(-WAIT_MAX);
    if (['locker', 'normal', 'streng'].includes(raw.level)) s.level = raw.level;
    if (raw.a4 === 440 || raw.a4 === 442) s.a4 = raw.a4;
    if (Number.isFinite(raw.latencyMs) && raw.latencyMs >= 0 && raw.latencyMs <= 500) s.latencyMs = Math.round(raw.latencyMs);
    if (typeof raw.calibrated === 'boolean') s.calibrated = raw.calibrated;
    if (typeof raw.profileId === 'string') s.profileId = raw.profileId;
    if (typeof raw.chords === 'boolean') s.chords = raw.chords;
    if (raw.notation === 'de' || raw.notation === 'en') s.notation = raw.notation;
  }
  return s;
}

export function saveSettings(patch) {
  const s = { ...loadSettings(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* Speicher voll oder gesperrt – dann gilt es nur jetzt */ }
  return s;
}

// Instrumente: transpose = um wie viele Halbtöne der klingende Ton vom notierten abweicht.
// Trompete in B: notiert c'' klingt b' → -2. Später: Klarinette -2, Altsaxofon -9, Horn -7, Flöte/Gesang 0.
export const INSTRUMENTS = {
  trompete: { name: 'Trompete in B', transpose: -2 },
};
