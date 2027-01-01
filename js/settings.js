import { setNameShift } from './pitch.js';

// Einstellungen dieses Geräts (localStorage). Klein und gerätebezogen: Die Verzögerung des Mikrofons
// hängt vom Gerät ab. Später kommen Kammerton und Strenge in die Profile (IndexedDB, siehe CLAUDE.md).

const KEY = 'notenfink-geraet';

export const DEFAULTS = {
  listen: true,        // Mikrofon hört beim Üben zu
  metro: true,         // visuelles Metronom läuft beim Spielen weiter (eingezählt wird immer)
  countClick: false,   // hörbarer Klick beim Einzählen, nur vor dem ersten Ton (seit 0.16.0)
  beatMarks: true,     // Zählzeiten unter jedem Takt, leuchten im Takt (seit 0.17.0)
  fireSound: true,     // Zischen und Knallen im Silvester-Feuerwerk (seit 0.77.0)
  cheerSound: true,    // Jubel-Pfiff des Finks im Feier-Fenster nach einem Meilenstein (seit 0.68.0)
  editorSound: true,   // Editor: beim Antippen einer Taste klingt der Ton kurz (seit 0.73.0)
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
  seenVersion: '',     // „Was ist neu?“ für diese App-Version schon weggeklickt (seit 0.50.0)
  // Klavier begleiten (seit 0.86.0, js/piano-view.js): Ansicht, wer die Melodie spielt, Noten dazu, Klavier transponiert selbst,
  // Instrument der Melodie ('' = das vom Profil)
  pianoView: 'akkorde', pianoWho: 'app', pianoMelody: false, pianoWritten: false, pianoInst: '',
  guitarTab: false,    // Gitarre: Tabulatur unter den Noten (seit 0.53.0)
  duetCello: false,    // Duett „Zusammen“/„Mitspielen“: dritte Stimme C (Cello-Bass) dazu (seit 0.49.0)
  duetPartner: {},     // Duett „Zusammen“/„Mitspielen“: Instrument der anderen Stimme je eigenem Instrument,
                       // z. B. { euphonium: 'trompete' }; fehlt = gleiches Instrument (seit 0.47.0)
  // Kopfhörer-Modus (seit 0.56.0, Nutzer-Entscheidungen 19.12.2026, Plan docs/plan-kopfhoerer.md): Mit Kabel-Kopfhörern
  // darf die App während des Spielens klingen (Begleitung, andere Stimmen, Klick) und hört trotzdem zu.
  phones: false,       // 🎧 an der Übe-Seite
  phonesClick: true,   // durchgehender Klick im Kopfhörer
  phonesOwn: false,    // eigene Stimme leise im Kopfhörer (Hilfe → keine Sterne)
  phonesVol: 60,       // Lautstärke der Begleitung, 10–100 %
  phonesAsked: false,  // Rückfrage „Kopfhörer eingesteckt?“ schon einmal gezeigt
  // Tempo je Profil und Lied (seit 0.57.0, Issue #3): { <Profil-Id>: { <Lied-Id>: Prozent } }; fehlt = Starttempo.
  // Bewusst nur auf dem Gerät (wie waitSongs), nicht in der Sicherung – ein verlorenes Tempo ist schnell neu eingestellt.
  songTempo: {},
  // Seit 0.62.0 sind alle Lieder 15 % langsamer (Zieltempo × 0,85). Gemerkte Tempi von vorher (tempoBase fehlt) werden
  // beim Lesen umgerechnet, damit sie gleich schnell klingen (altes 85 % = neues 100 %); gespeichert wird mit tempoBase 2.
  tempoBase: 2,
};
// Diese Ids haben ein eigenes Tempo, das sich in 0.62.0 nicht geändert hat: Übungen, Gitarren-Akkordwechsel, eigene Stücke,
// Problem-Töne. Alles andere (Lieder, Duett-Stimmen zw-…, Begleiten bg-…) wird umgerechnet.
const TEMPO_OWN = /^(ue-|ak-|st-|pt-|beispiel-)/;
const TEMPO_FACTOR = 0.85;
const WAIT_MAX = 300;   // so viele Ids werden höchstens gemerkt
const TEMPO_KEEP = 300;  // so viele Lieder je Profil merkt sich das Tempo (die ältesten fallen heraus)
export const TEMPO_MIN = 40, TEMPO_MAX = 100, TEMPO_STEP = 5;
const tempoOk = (v) => Number.isFinite(v) && v >= TEMPO_MIN && v <= TEMPO_MAX;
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
    if (typeof raw.cheerSound === 'boolean') s.cheerSound = raw.cheerSound;
    if (typeof raw.fireSound === 'boolean') s.fireSound = raw.fireSound;
    if (typeof raw.editorSound === 'boolean') s.editorSound = raw.editorSound;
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
    if (typeof raw.duetCello === 'boolean') s.duetCello = raw.duetCello;
    if (typeof raw.guitarTab === 'boolean') s.guitarTab = raw.guitarTab;
    if (['akkorde', 'noten'].includes(raw.pianoView)) s.pianoView = raw.pianoView;
    if (['app', 'kind'].includes(raw.pianoWho)) s.pianoWho = raw.pianoWho;
    if (PIANO_CHOICES.includes(raw.pianoInst)) s.pianoInst = raw.pianoInst;
    ['pianoMelody', 'pianoWritten', 'phones', 'phonesClick', 'phonesOwn', 'phonesAsked'].forEach((k) => { if (typeof raw[k] === 'boolean') s[k] = raw[k]; });
    if (Number.isFinite(raw.phonesVol) && raw.phonesVol >= 10 && raw.phonesVol <= 100) s.phonesVol = Math.round(raw.phonesVol);
    if (typeof raw.seenVersion === 'string' && raw.seenVersion.length < 20) s.seenVersion = raw.seenVersion;
    if (raw.songTempo && typeof raw.songTempo === 'object') {
      s.songTempo = {};
      Object.keys(raw.songTempo).slice(-50).forEach((pid) => {
        const m = raw.songTempo[pid];
        if (!m || typeof m !== 'object' || pid.length > 100) return;
        const keep = {};
        const old = raw.tempoBase !== 2;
        Object.keys(m).filter((id) => id.length < 200 && tempoOk(m[id])).slice(-TEMPO_KEEP)
          .forEach((id) => {
            const v = old && !TEMPO_OWN.test(id) ? Math.min(TEMPO_MAX, m[id] / TEMPO_FACTOR) : m[id];
            keep[id] = Math.round(v / TEMPO_STEP) * TEMPO_STEP;
          });
        s.songTempo[pid] = keep;
      });
    }
    if (raw.duetPartner && typeof raw.duetPartner === 'object') {
      s.duetPartner = {};
      Object.keys(raw.duetPartner).forEach((k) => {
        if (INST_CHOICES.includes(k) && PARTNER_CHOICES.includes(raw.duetPartner[k])) s.duetPartner[k] = raw.duetPartner[k];
      });
    }
  }
  return s;
}

// Gemerktes Tempo eines Lieds (Prozent) oder fallback, wenn es keins gibt (seit 0.57.0)
export function songTempo(profileId, songId, fallback) {
  const m = loadSettings().songTempo[profileId || ''];
  return m && tempoOk(m[songId]) ? m[songId] : fallback;
}
export function saveSongTempo(profileId, songId, percent) {
  if (!tempoOk(percent) || !songId) return;
  const all = loadSettings().songTempo;
  const m = { ...(all[profileId || ''] || {}) };
  if (m[songId] === percent) return;
  delete m[songId];           // neu hinten anhängen = zuletzt benutzt
  m[songId] = percent;
  saveSettings({ songTempo: { ...all, [profileId || '']: m } });
}

export function saveSettings(patch) {
  const s = { ...loadSettings(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* Speicher voll oder gesperrt – dann gilt es nur jetzt */ }
  return s;
}

// Instrumente: transpose = um wie viele Halbtöne der klingende Ton vom notierten abweicht.
// Trompete in B: notiert c'' klingt b' → -2. Klarinette in B (seit 0.39.0) ebenso -2. Später: Altsaxofon -9, Horn -7, Flöte/Gesang 0.
// Posaune in B im Violinschlüssel (seit 0.38.0, wie in Brass Bands): gleiches Notenbild wie die Trompete,
// klingt eine None tiefer → -14. Naturtöne und Griffe entsprechen sich: Ventile 0/2/1/12/23/13/123 = Zug 1–7.
// short: für Sätze („deine Trompete“, „die Posaune“ – beide weiblich). program: General-MIDI-Klang beim Vorspielen,
// sounds: Ordner in sounds/ (Name wie bei abcjs: <Klang>-mp3), soundRange: klingend vorhandene MP3 (MIDI).
// minHz: tiefster Ton, den die Tonerkennung sucht (Posaune: notiert fis = klingend E, 82 Hz, mit Luft nach unten).
// grip: 'ventile', 'zug', 'natur' (Jagdhorn: nur Naturtöne) oder 'keine' (Klarinette: zu viele Griffe für eine einfache Tabelle, nur Notennamen). whistle: Fink-Pfiff in Halbtönen über dem klingenden Ton (immer gleich hoch wie bei
// der Trompete, Nutzer-Entscheidung 09.12.2026). test: Hinweis „(Test)“, solange nicht mit echtem Instrument geprüft.
export const INSTRUMENTS = {
  trompete: { id: 'trompete', name: 'Trompete in B', short: 'Trompete', transpose: -2, program: 56, sounds: 'trumpet-mp3', soundRange: [52, 79], grip: 'ventile', whistle: 12, minHz: 100 },
  posaune: { id: 'posaune', name: 'Posaune in B (Violinschlüssel)', short: 'Posaune', transpose: -14, program: 57, sounds: 'trombone-mp3', soundRange: [40, 67], grip: 'zug', whistle: 24, minHz: 65, test: true },
  // Klarinette in B (seit 0.39.0, für zweistimmige Stücke mit einem Freund): gleiche Noten wie die Trompete.
  // Tiefster Ton notiert e = klingend d (147 Hz). Klänge klingend D3–B5 (notiert e–c''').
  klarinette: { id: 'klarinette', name: 'Klarinette in B', short: 'Klarinette', transpose: -2, program: 71, sounds: 'clarinet-mp3', soundRange: [50, 82], grip: 'keine', whistle: 12, minHz: 120, softCents: 75, test: true },
  // Jagdhorn in B (Fürst-Pless-Horn, seit 0.43.0, Wunsch des Nutzers 18.12.2026 für die Jagdhornbläser): ohne Ventile,
  // nur Naturtöne – notiert c' g' c'' e'' g'' (in C, ohne Vorzeichen), klingt einen Ganzton tiefer wie die B-Trompete.
  // grip 'natur': keine Griff-Anzeige, aber Blechbläser-Texte (Lippen, Mundstück). natural: eigener Lernpfad nur mit
  // Naturtönen (exercises.js). Vorspielen mit dem Trompetenklang (klingend b – f'' liegt in trumpet-mp3).
  // neuter: „das Jagdhorn“ (für Sätze, siehe instDie() usw.)
  jagdhorn: { id: 'jagdhorn', name: 'Jagdhorn in B (Fürst-Pless)', short: 'Jagdhorn', transpose: -2, program: 56, sounds: 'trumpet-mp3', soundRange: [52, 79], grip: 'natur', natural: true, neuter: true, whistle: 12, minHz: 100, test: true },
  // Cello (seit 0.45.0, Wunsch des Nutzers 18.12.2026 für ein Kind, das Cello lernt): klingt wie notiert, Bassschlüssel
  // (clef, siehe withClef in exercises.js), grip 'saite' = Saite + Finger (celloGrip), eigener Lernpfad. Tiefster Ton
  // C (65 Hz) → minHz 58. Pfiff zwei Oktaven über dem klingenden Ton. Klang: sounds/cello-mp3 (C2–A4).
  cello: { id: 'cello', name: 'Cello', short: 'Cello', transpose: 0, program: 42, sounds: 'cello-mp3', soundRange: [36, 69], grip: 'saite', clef: 'bass', neuter: true, whistle: 24, minHz: 58, test: true },
  // Euphonium in C (seit 0.46.0, Wunsch des Nutzers 18.12.2026 für ein Kind in der Bläserklasse): klingt wie notiert,
  // Bassschlüssel. Gleiche Naturtonreihe wie die B-Trompete, eine Oktave tiefer – deshalb rechnet die App intern genau
  // wie bei der Posaune in B (transpose -14, Griffe = Trompetengriffe) und schreibt die Noten erst beim Anzeigen eine
  // None tiefer in klingende Bassschlüssel-Noten um (shift -14, showAbc in js/concert.js). Aus Trompete C-Dur wird B-Dur.
  // Klang: die Posaunen-MP3 (General MIDI hat kein Euphonium).
  euphonium: { id: 'euphonium', name: 'Euphonium in C', short: 'Euphonium', transpose: -14, shift: -14, clef: 'bass', program: 57, sounds: 'trombone-mp3', soundRange: [40, 67], grip: 'ventile', neuter: true, whistle: 24, minHz: 65, test: true },
  // Tenorhorn in B (seit 0.74.0, Nutzer-Wunsch 29.12.2026): Violinschlüssel in B, gleiches Notenbild und gleiche Griffe
  // wie die Trompete, klingt eine None tiefer (wie die Posaune in B). Klang: die Posaunen-MP3 (General MIDI hat keins).
  tenorhorn: { id: 'tenorhorn', name: 'Tenorhorn in B', short: 'Tenorhorn', transpose: -14, program: 57, sounds: 'trombone-mp3', soundRange: [40, 67], grip: 'ventile', neuter: true, whistle: 24, minHz: 65, test: true },
  // Gitarre (seit 0.53.0, Konzertgitarre mit Nylonsaiten; Plan in docs/plan-gitarre.md): Violinschlüssel, klingt eine
  // Oktave tiefer als notiert (transpose -12), grip 'gitarre' = Saite + Bund in der 1. Lage (guitarGrip in exercises.js),
  // eigener Lernpfad ab den hohen leeren Saiten. Gezupfte Töne klingen aus → Bewertung nur Einsatz und Tonhöhe (pizz).
  // Tiefster Ton E (82 Hz) → minHz 70. Pfiff zwei Oktaven über dem klingenden Ton (= eine Oktave über dem notierten).
  gitarre: { id: 'gitarre', name: 'Gitarre', short: 'Gitarre', transpose: -12, program: 24, sounds: 'acoustic_guitar_nylon-mp3', soundRange: [40, 79], grip: 'gitarre', whistle: 24, minHz: 70, test: true },
  // Western-Gitarre (seit 0.87.0, Nutzer-Wunsch 01.01.2027, Plan docs/plan-western-gitarre.md): Stimmung, Noten und Griffe
  // wie die Konzertgitarre (alles über isGuitar()), aber Stahlsaiten (steel → isSteel() in exercises.js): eigener Klang,
  // Texte mit Plektrum, Begleiten steht vor der Melodie.
  western: { id: 'western', name: 'Western-Gitarre', short: 'Western-Gitarre', transpose: -12, program: 25, sounds: 'acoustic_guitar_steel-mp3', soundRange: [40, 79], grip: 'gitarre', steel: true, whistle: 24, minHz: 70, test: true },
  // softCents (seit 0.71.1, Nutzer-Wunsch 27.12.2026): Tonhöhen-Toleranz auf „locker“ – bei Blockflöte und Klarinette
  // treffen Anfänger die Tonhöhe schwer (Luftdruck, Ansatz). Fehlt = 50 Cent, siehe centsFor() in judge.js.
  // Sopranblockflöte (seit 0.71.0, Plan docs/plan-blockfloete.md): Violinschlüssel, klingt eine Oktave höher als notiert
  // (transpose 12), grip 'floete' = Löcher (recorderGrip in exercises.js, barock oder deutsch: Profil-Feld fingers),
  // eigener Lernpfad ab h' a' g'. Klingend c'' (523 Hz) bis d'''' (2349 Hz) → minHz 400, maxHz 2800. Pfiff wie die Flöte.
  blockfloete: { id: 'blockfloete', name: 'Sopranblockflöte in C', short: 'Blockflöte', transpose: 12, program: 74, sounds: 'recorder-mp3', soundRange: [72, 98], grip: 'floete', whistle: 0, minHz: 400, maxHz: 2800, softCents: 75, test: true },
  // Gesang (seit 0.81.0, Plan docs/plan-singen.md): Violinschlüssel, klingt wie notiert – jede Oktave zählt (voice, siehe
  // hitsTone in judge.js), damit auch tiefe Stimmen mitsingen können. minHz 75 = tiefe Männerstimme. Klang zum Anhören: Klarinette.
  gesang: { id: 'gesang', name: 'Gesang', short: 'Stimme', transpose: 0, program: 71, sounds: 'clarinet-mp3', soundRange: [50, 82], grip: 'stimme', voice: true, whistle: 12, minHz: 75, softCents: 75, test: true },
  // Schlagzeug (seit 0.81.0, Plan docs/plan-schlagzeug.md): keine Tonhöhen – eigener Lernpfad und eigene Ansichten
  // (drums.js, drum-view.js), Lieder, Stimmen, Noten-Blitz usw. fallen weg (isDrums in app.js).
  schlagzeug: { id: 'schlagzeug', name: 'Schlagzeug', short: 'Schlagzeug', transpose: 0, program: 128, sounds: 'percussion-mp3', soundRange: [36, 81], grip: 'keine', drums: true, neuter: true, whistle: 12, minHz: 100, test: true },
};
export const INSTRUMENT_IDS = Object.keys(INSTRUMENTS);
// Posaune im Bassschlüssel (seit 0.46.0): dieselbe Posaune, aber klingend notiert wie das Euphonium.
// Im Profil: instrument 'posaune' + clef 'bass' (darf fehlen → Violinschlüssel in B wie bisher).
const POSAUNE_BASS = { ...INSTRUMENTS.posaune, name: 'Posaune in C (Bassschlüssel)', clef: 'bass', shift: -14 };
// Auswahl im Profil: alle Instrumente, nach der Posaune zusätzlich „Posaune im Bassschlüssel“ (Wert 'posaune:bass')
export const INST_CHOICES = INSTRUMENT_IDS.reduce((a, k) => a.concat(k === 'posaune' ? [k, 'posaune:bass'] : [k]), []);
// Partner im Duett (seit 0.47.0): alle außer Jagdhorn (eigene Duette), Cello (Stimme C) und Gitarre (begleitet, seit 0.53.0);
// auch nicht die Blockflöte (seit 0.71.0): spielt nur mit einer zweiten Blockflöte, in eigener Tonart
export const PARTNER_CHOICES = INST_CHOICES.filter((c) => c !== 'jagdhorn' && c !== 'cello' && c !== 'gitarre' && c !== 'western' && c !== 'blockfloete' && c !== 'gesang' && c !== 'schlagzeug');
// Melodie-Instrument beim Klavier (seit 0.86.0): alle mit Liedern, zu denen es Akkorde gibt
export const PIANO_CHOICES = INST_CHOICES.filter((c) => c !== 'jagdhorn' && c !== 'schlagzeug');
export const choiceInst = (c) => (c === 'posaune:bass' ? POSAUNE_BASS : INSTRUMENTS[c] || null);
export const choiceOf = (p) => (p && p.instrument === 'posaune' && p.clef === 'bass' ? 'posaune:bass' : p && INSTRUMENTS[p.instrument] ? p.instrument : 'trompete');
/** Profil-Felder zu einer Auswahl: { instrument, clef } */
export const choiceFields = (c) => (c === 'posaune:bass' ? { instrument: 'posaune', clef: 'bass' } : { instrument: INSTRUMENTS[c] ? c : 'trompete', clef: '' });
// Unbekannte oder fehlende Kennung (ältere Sicherungen, neuere Versionen) → Trompete
export const instrumentById = (id) => INSTRUMENTS[id] || INSTRUMENTS.trompete;
// Instrument des aktuellen Profils – app.js setzt es bei jedem Ansichtswechsel (wie das Aussehen).
// Module, die Klänge, Griffe oder Texte brauchen, lesen es über inst().
let currentInst = INSTRUMENTS.trompete;
// Griffweise der Blockflöte (seit 0.71.0): Profil-Feld fingers 'deutsch', fehlt = barock
let currentFingers = '';
export const germanFingers = () => currentFingers === 'deutsch';
export function setInstrument(id, clef, fingers) {
  currentFingers = fingers || '';
  currentInst = id === 'posaune' && clef === 'bass' ? POSAUNE_BASS : instrumentById(id);
  setNameShift(currentInst.shift);
  return currentInst;
}
export const inst = () => currentInst;
/** Um wie viele Halbtöne die Noten beim Anzeigen verschoben werden (Euphonium, Posaune im Bassschlüssel: -14) */
export const instShift = () => currentInst.shift || 0;
export const instLabel = (i) => i.name + (i.test ? ' (Test)' : '');
// Artikel für Sätze: Trompete, Posaune, Klarinette, Gitarre und Blockflöte sind weiblich, Jagdhorn, Cello, Euphonium und Tenorhorn sächlich
export const instDie = () => (currentInst.neuter ? 'das' : 'die');       // Nominativ/Akkusativ: „die Trompete“, „das Jagdhorn“
export const instDer = () => (currentInst.neuter ? 'dem' : 'der');       // Dativ: „auf der Trompete“, „auf dem Jagdhorn“
export const instDeine = () => (currentInst.neuter ? 'Dein' : 'Deine');  // „Deine Trompete“, „Dein Jagdhorn“
export const instSie = () => (currentInst.neuter ? 'es' : 'sie');
