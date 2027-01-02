// Notenfink – Oberfläche und Navigation.
// Ansichten über den Hash: #/ (Heute), #/pfad, #/lieder, #/fink (Leiste unten, seit 0.83.0), #/lied/<id> (Üben – auch erzeugte Übungen ue-<stufe>-<art>),
// #/stufe/<n> (Lernpfad: Erklärung und Übungen einer Stufe), #/stueck/neu und #/stueck/<id> (eigenes Stück abtippen,
// Üben dann unter #/lied/st-<id>), #/gehoer/<art> (Gehör mit dem Fink: nach, quiz, rhythmus), #/einstellungen,
// #/profile (Wer übt?).
// Ohne Profil zeigt die App zuerst die Begrüßung (Profil anlegen).
// Zum Testen ohne Trompete: an die Adresse ?sim (richtig gespielt) oder ?sim=fehler anhängen, z. B. #/lied/stille-nacht?sim
// (?sim=spaet: hinkt wie ein Kind immer weiter hinter dem Ball her, Töne richtig – für die mitlaufende Bewertung)

import { SONGS, GROUPS, songById, songProgram, meterBeats } from './songs.js';
import { DUETS, duetOf, duetSong, duetTitle, voiceId, otherVoice, VOICES, TRIO, pairAbc, duetBass, voiceAbc, playsBass, bassName } from './duets.js';
import { orchestraFor, introAbc, orchestraAbc, orchestraPan } from './orchestra.js';
import { createPlayer } from './player.js';
import { finchSvg, setFinchWear, finchWear } from './finch.js';
import { instIcon } from './inst-icons.js';
import { viewReport } from './report.js';
import { cheerBefore, cheerAfter, showCheer, primeCheer, quietCheer } from './cheer.js';
import { viewAlbum, earnItems, finchState, finchLook, newFeathers, unseenItems, nextGoal, featherColors, FEATHERS, ITEMS as ALBUM_ITEMS } from './album.js';
import { createListener, listMics } from './listen.js';
import { loadSettings, saveSettings, INSTRUMENTS, INSTRUMENT_IDS, setInstrument, inst, instLabel, instDie, instDer,
  instShift, readsBass, INST_GROUPS, notationsOf, baseOf, PIANO_CHOICES, choiceInst, choiceOf, choiceFields, PARTNER_CHOICES,
  TEMPO_MIN, TEMPO_MAX, TEMPO_STEP, songTempo, saveSongTempo } from './settings.js';
import { shownInfo } from './concert.js';
import { CELLO_SHIFT, hasCelloVersion, celloSong, celloStage, celloKey, stageOfPitches } from './cello-songs.js';
import { songShift, hasRecorderVersion, hasRecorderDuet, recorderSong, recorderStage, recorderDuetStage, recorderKey } from './recorder-songs.js';
import { GUITAR_SHIFT, hasGuitarVersion, guitarSong, guitarStage, guitarKey } from './guitar-songs.js';
import { BASS_KEY } from './cello-bass.js';
import { loadNews, recentNews, newsHtml } from './news.js';
import { LEVELS, REASON_TEXT, findOnsets, centsFor } from './judge.js';
import { noteName } from './pitch.js';
import { startMetro } from './metronome.js';
import { createClicker, countInClicks, allClicks } from './click.js';
import { pianoAbc } from './piano-accomp.js';
import { unrollAbc } from './jumps.js';
import { attachNoteHelp } from './notehelp.js';
import { chordsForDisplay } from './chords.js';
import { pieceSong, newPiece, trebleKind, isBar, keyById, normalizePiece } from './pieces.js';
import { viewEditor } from './editor.js';
import { EAR_TYPES, earMax, earLevelText, earSongId, earTitle } from './ear.js';
import { viewEar } from './ear-view.js';
import { viewBlitz } from './blitz-view.js';
import { viewInstrument, instGameTitle, instGameHref, partsId, aboutTitle } from './instrument-view.js';
import { mapHtml, wireMap } from './path-map.js';
import { CONDUCT_MODES, FIGURES } from './conduct.js';
import { startConductor, viewConductor, conductTitle, conductHref, conductStars } from './conductor.js';
import { viewSigns, signTitle, loudTip, artTip, SIGN_QUIZ } from './signs.js';
import { attachPatternPlay } from './pattern-play.js';
import { MARK_MODES, MARK_LABEL } from './notemarks.js';
import { measureMap, measureOfNote, excerptAbc, excerptWords, barLabel, LADDER_STEP, LADDER_SHARE } from './loop.js';
import { blitzId, blitzTitle } from './blitz.js';
import { STAGES, MAX_STAGE, TYPES, syncStages, isNatural, isCello, isGuitar, isSteel, isRecorder, isKeyed, isVoice, stageConfig, stageExplain, makeExercise, exerciseId, exerciseTitle, parseExerciseId, stageExample, songStage } from './exercises.js';
import {
  initStore, refresh, getState, mutate, storageProblem, profileById, addProfile, recordPlay, songResult, totalStars,
  streak, dayKey, weekSummary, weekGoal, goalProgress, GOAL_MINUTES, GOAL_DAYS, backupStatus, markBackupDone, exportBackup, backupFileName, importBackup, previousInfo,
  restorePrevious, rescueText, startOver, BACKUP_DUE_DAYS, currentStage, unlockedStage, setStageCap, stageProgress, checkUnlock,
  UNLOCK_RUNS, sheetsOf, addPiece, LOOKS, earState, recordNotes, problemNotes, recordingsForBackup, recordingCount,
  todoList, isTodo, toggleTodo, todoNote, setTodoNote, TODO_NOTE_MAX, setResultAlias,
} from './store.js';
import { problemSong, problemTitle, problemId, problemTip } from './problems.js';
import { fingering, gripPhrase, gripWord, usesSlide, hasGrips, createTone } from './notehelp.js';
import { withLyrics } from './lyrics.js';
// Knopf „Griffe“ unter den Noten: bei der Posaune „Zug“ (seit 0.38.0), bei der Klarinette nur „Namen“ (seit 0.39.0)
const markWord = () => (!hasGrips() ? 'Namen' : usesSlide() ? 'Zug' : 'Griffe');
const markModes = () => (hasGrips() ? MARK_MODES : ['', 'name']);
const markIcon = () => (!hasGrips() ? '🔤' : usesSlide() ? '🔢' : isCello() ? '🎻' : isGuitar() ? '🎸' : isRecorder() || isKeyed() ? '🔘' : '🎺');
const tapHint = () => `👆 Tippe eine Note an – dann siehst du ihren Namen${hasGrips() ? ` und den ${gripWord()}` : ''}.`;
const markLabel = (mode) => (!mode ? markWord() : mode === 'griff' ? markWord() : mode === 'beide' ? `Namen + ${markWord()}` : MARK_LABEL[mode] || markWord());
import { keepRecording, keepPlainRecording, showRecordings, pauseAll } from './recordings.js';
import { viewWarmup, WARMUP_ID } from './warmup.js';
import { viewTuner, tuneOffset, tuneTip } from './tuner.js';
import { viewChordTest } from './chord-view.js';
import { colorTime, COLOR_TIMES, COLOR_HELP } from './reveal.js';
import { attachChordTap } from './chord-tap.js';
import { viewPlacement, wantsPlacement } from './placement.js';
import { STRUM_STAGES, stageKind, patternHtml, patternArrows } from './strum.js';
import { gripSeg, wireGrips, viewAccompany, viewAccStages, viewStrumStages, accSongs, accTitle, ACC_SONG_PREFIX } from './acc-view.js';
import { viewSheet } from './sheet-view.js';
import { cleanSheet } from './chord-sheet.js';
import { ACC_STAGES, accExplain, accState, accExerciseId, accProgress, setAccStage, strumState, strumExerciseId, strumProgress, setStrumStage, setFullGrips, ACC_UNLOCK_RUNS } from './accompany.js';
import { chordSvg, shapeById, createStrummer } from './guitar-chords.js';
import { viewPiano } from './piano-view.js';
import { viewPianoSheet } from './piano-chords.js';
import { keyName } from './piano-sheet.js';
import { createTapListener } from './tap.js';
import { viewShare } from './share.js';
import { viewDrum, viewDrumStages } from './drum-view.js';
import { drumTitle, drumState, DRUM_STAGES, DRUM_PIECES, DRUM_RUNS, DRUM_TYPES, drumProgress, drumExerciseId, setDrumStage, createHitFinder } from './drums.js';
import { viewImport } from './import-view.js';
import { viewPrint } from './print-view.js';
import { viewSync } from './sync-view.js';
import { placeSong, newTones } from './song-path.js';
import { switchHtml } from './practice-bar.js';
import { pickSong, suggestSongs, surpriseSong, doneToday, evenDay, weekDots, isSongId, pieceKey } from './today.js';
import { viewStars, starHintHtml, starsHtml, starNum, starWord } from './stars.js';
import { xmasSeason, newBalls, newExtras } from './xmas.js';
import { viewReise, reiseSeason, reiseState, ORTE as REISE_ORTE } from './reise.js';
import { viewSilvester, silvesterSeason, silvesterState, silvesterNews } from './silvester.js';

export const APP_VERSION = '0.109.0';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let instrument = inst();   // Instrument des aktuellen Profils, gesetzt in applyLook() (seit 0.38.0: Trompete oder Posaune)

// Akkorde stehen in der Tonart der Noten (notiert, wie die Trompetennoten). Damit das Klavier passt,
// stellt der Klavierspieler am Instrument „Transpose“ ein – das sagt dieser Hinweis.
// Posaune in B (−14): Für Akkorde reicht dieselbe Verschiebung ohne Oktave, also −2 wie bei der Trompete.
function pianoTransposeText(i = instrument) {
  // Euphonium/Posaune im Bassschlüssel (seit 0.46.0): Noten und Akkorde stehen klingend → kein Transponieren
  // i = anderes Instrument (Duett mit zwei Instrumenten: Akkorde stehen über Stimme A in deren Schreibweise)
  let t = (i.transpose - (i === instrument ? instShift() : i.shift || 0)) % 12;
  if (t < -6) t += 12;   // Waldhorn in F: +5 statt −7 (seit 0.88.0)
  if (!t) return 'Das Klavier spielt ohne Transponieren mit.';
  const how = { '-2': 'einen Ganzton tiefer', '2': 'einen Ganzton höher', '-1': 'einen Halbton tiefer', '1': 'einen Halbton höher' }[t]
    || `${Math.abs(t)} Halbtöne ${t < 0 ? 'tiefer' : 'höher'}`;
  return `Am Klavier „Transpose ${t > 0 ? '+' : '−'}${Math.abs(t)}“ einstellen (${how}), dann passt es ${i.neuter ? 'zum' : 'zur'} ${i.name}.`;
}

// ---------- Profil ----------
// Die App öffnet im zuletzt benutzten Profil (am 02.12.2026 so entschieden), Wechsel über „Wer übt?“.
function currentProfile() {
  const s = getState();
  return profileById(loadSettings().profileId) || s.profiles[0] || null;
}
// Aussehen des Profils anwenden: Farben über CSS-Variablen (body[data-look]), dazu die Farbe der Statusleiste
const LOOK_INFO = {
  verspielt: { name: 'Verspielt', text: 'warm und bunt, mit großem Fink', colors: ['#fff8e7', '#f2a33a', '#3b6fd8'], bar: '#f2a33a' },
  jugendlich: { name: 'Jugendlich', text: 'dunkel, mit Türkis', colors: ['#151a22', '#16b8a6', '#7d8bff'], bar: '#151a22' },
  schlicht: { name: 'Schlicht', text: 'hell und ruhig', colors: ['#f4f5f7', '#2f6fb3', '#4b5563'], bar: '#f4f5f7' },
};
// Jedes Lied nur einmal (seit 0.65.0, docs/plan-lieder-einmal.md): Gibt es ein Lied auch zweistimmig, zeigt die
// Startseite nur die zweistimmige Fassung (Karte öffnet Stimme A). Nicht beim Cello und bei der Gitarre – die haben
// eigene Fassungen der Lieder. Ergebnisse, „Zum Üben“, Tempo und Aufnahmen der alten Id zählen für Stimme A.
const OLD_OF = {}, NEW_OF = {};   // 'zw-muss-i-denn-a' ↔ 'muss-i-denn'
DUETS.forEach((x) => {
  const s = x.id.slice(3);
  if (songById(s)) { OLD_OF[voiceId(x, 'A')] = s; NEW_OF[s] = voiceId(x, 'A'); }
});
const OTHER_NOTES = ['bruder-jakob'];   // zweistimmig ein Kanon in anderer Tonart: alte Aufnahmen passen nicht dazu
const isDrums = () => !!instrument.drums;   // Schlagzeug (seit 0.81.0): eigene Startseite und Ansichten, keine Tonhöhen
// Blockflöte und Gesang (seit 0.81.0): Lieder und Duette in eigenen Tonarten (js/recorder-songs.js)
const ownKeys = () => isRecorder() || isVoice();
const duetsOnly = () => !isCello() && !isGuitar() && !ownKeys();
// Liedtext unter den Noten, nur beim Gesang; Duett-Stimme → Text des Lieds
const sungAbc = (abc, id) => (isVoice() ? withLyrics(abc, id.replace(/^zw-(.+)-[ab]$/, '$1')) : abc);
const canonId = (id) => (duetsOnly() && NEW_OF[id]) || id;
const oldIdOf = (id) => (duetsOnly() && OLD_OF[id]) || null;

function applyLook() {
  const p = currentProfile();
  const look = p && LOOKS.includes(p.look) ? p.look : 'verspielt';
  if (document.body.dataset.look !== look) document.body.dataset.look = look;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', LOOK_INFO[look].bar);
  setFinchWear(p ? finchLook(p, Math.floor(totalStars(getState(), p.id))) : {});   // was der Fink trägt (Fink-Album, seit 0.28.0; Federfarbe seit 0.58.0)
  instrument = setInstrument(p && p.instrument, p && p.clef, p && p.fingers);   // clef: Posaune im Bassschlüssel (seit 0.46.0)
  setFullGrips(!!p && p.grips === 'voll');   // Gitarre: normale Griffe statt Mini-Akkorde (seit 0.91.0)
  setStageCap(syncStages());   // Lernpfad zum Instrument (Jagdhorn: nur Naturtöne, seit 0.43.0)
  setResultAlias(duetsOnly() ? OLD_OF : {});   // alte einstimmige Ergebnisse zählen für Stimme A (seit 0.65.0)
}

// Strenge und Kammerton gehören zum Profil; ohne Profil gelten die Geräte-Werte
function prefs() {
  const p = currentProfile(), s = loadSettings();
  return { level: p ? p.level : s.level, a4: p ? p.a4 : s.a4 };
}
async function updateProfile(patch) {
  const p = currentProfile();
  if (!p) return;
  await mutate((d) => { const q = d.profiles.find((x) => x.id === p.id); if (q) Object.assign(q, patch); });
}
// Erzeugte Übungen: Startwert der Zufallsnoten je Übung, nur für diese Sitzung. „🎲 Neue Noten“ zählt ihn hoch.
// Hat das ABC Akkordsymbole? Texte in Anführungszeichen paarweise lesen – „"^pizz."D“ ist kein Akkord (seit 0.67.0)
const hasChordSyms = (abc) => (String(abc).match(/"[^"\n]*"/g) || []).some((s) => /^"[A-H]/.test(s));
const seedOf = new Map();
function songFor(id) {
  const song = songById(id);
  // Cello (seit 0.48.0): Lied in Cello-Tonart und Bassschlüssel, gezupft bis zur Bogen-Stufe
  // Gitarre (seit 0.53.0): Lied in C- oder G-Dur, Lage passend zum Gitarren-Lernpfad, gezupft
  if (song) return isCello() && hasCelloVersion(song) ? celloSong(song, currentStage(currentProfile()))
    : isGuitar() && hasGuitarVersion(song) ? guitarSong(song)
    : ownKeys() && hasRecorderVersion(song) ? recorderSong(song) : song;   // Blockflöte (seit 0.71.0)
  if (id.startsWith('st-')) {
    const piece = getState().pieces.find((x) => `st-${x.id}` === id);
    return piece ? pieceSong(piece, { cello: isCello() }) : null;
  }
  if (id.startsWith('pt-')) return problemSong(id);   // Problem-Töne üben (seit 0.24.0)
  if (id.startsWith('zw-')) return duetSong(id);      // eine Stimme eines zweistimmigen Stücks (seit 0.39.0)
  if (!parseExerciseId(id)) return null;
  if (!seedOf.has(id)) seedOf.set(id, Math.floor(Math.random() * 1e9));
  return makeExercise(id, seedOf.get(id));
}
const titleOf = (id) => (songById(id) || {}).title || accTitle(id) || drumTitle(id) || duetTitle(id) || exerciseTitle(id) || earTitle(id) || blitzTitle(id) || signTitle(id) || instGameTitle(id) || conductTitle(id) || problemTitle(id) || (id === WARMUP_ID ? 'Aufwärmen' : '')
  || (id.startsWith('st-') && (getState().pieces.find((x) => `st-${x.id}` === id) || {}).title) || id;

// Knopf „📌 Zum Üben“ (seit 0.59.0) auf der Übe-Seite
const TODO_TITLE = (on) => (on ? 'Markiert zum Üben – nochmal tippen zum Entfernen' : 'Dieses Stück zum Üben markieren – es steht dann im Bereich „Heute“');
const todoChip = (on) => `<button class="chip todo-chip${on ? ' on' : ''}" id="todo" type="button" aria-pressed="${on}" title="${TODO_TITLE(on)}">📌 ${on ? 'Zum Üben ✓' : 'Zum Üben'}</button>`;
function setTodoChip(btn, on) {
  btn.classList.toggle('on', on);
  btn.setAttribute('aria-pressed', String(on));
  btn.title = TODO_TITLE(on);
  btn.textContent = `📌 ${on ? 'Zum Üben ✓' : 'Zum Üben'}`;
}

const fmtDate = (iso) => { const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };

// Hinweis, wenn der Speicher nicht in Ordnung ist (dann wird nichts gespeichert – geübt werden kann trotzdem)
function storageBanner() {
  const p = storageProblem();
  if (!p) return '';
  const text = {
    broken: 'Die gespeicherten Daten sind beschädigt und werden nicht überschrieben. Unter Einstellungen → Sicherung lassen sie sich als Rettungsdatei speichern.',
    newer: 'Die gespeicherten Daten stammen aus einer neueren Version von Notenfink. Bitte die App schließen und neu öffnen, damit sie sich aktualisiert. Bis dahin wird nichts gespeichert.',
    access: 'Der Speicher ist gerade nicht erreichbar. Sterne werden nicht gespeichert. Bitte die App schließen und neu öffnen.',
  }[p];
  return `<p class="note-msg">${esc(text)}</p>`;
}

// Datei zum Herunterladen anbieten (am iPad: Safari fragt, wohin)
function downloadText(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'application/json' })] })); } catch (e) { return false; } };

const PHONES_OWN = 0.45;   // Kopfhörer: eigene Stimme so leise im Verhältnis zur Begleitung (seit 0.56.0)
// Tempo je Lied in Prozent (TEMPO_MIN/MAX/STEP aus settings.js). Seit 0.57.0 je Profil auf dem Gerät gemerkt
// (songTempo/saveSongTempo, Issue #3) – vorher nur in der Sitzung, nach dem Beenden der Web-App wieder 85 %.
const TEMPO_START = 85;   // Start 85 % (Wunsch des Nutzers 04.12.2026, vorher 60 %)
const condOf = new Map();   // Lied nach dem Dirigenten: '' | 'ruhig' | 'lebendig' (seit 0.103.0, nur in dieser Sitzung)
const tapOf = new Map();    // Rhythmus tippen je Lied an/aus (seit 0.27.0, nur in dieser Sitzung)
// Zweistimmige Stücke (seit 0.39.0): 'allein' | 'mit' (App spielt die andere Stimme) | 'zusammen' (zwei Spieler), je Stück
const duetModeOf = new Map();
// Namen seit 0.63.0 (Rückmeldung des Nutzers 19.12.2026: „Mitspielen“ und „Zusammen“ wurden verwechselt) mit Unterzeile:
// wer spielt? Die Ids bleiben.
const DUET_MODES = [
  { id: 'allein', label: '🎯 Allein', sub: () => 'nur deine Stimme' },
  { id: 'mit', label: '🎶 Mit der App', sub: (o) => `die App spielt ${o.length > 1 ? 'Stimmen' : 'Stimme'} ${o} dazu` },
  { id: 'zusammen', label: (trio) => (trio ? '👫 Zu dritt' : '👫 Zu zweit'), sub: (o, trio) => (trio ? 'drei spielen live' : 'zwei Kinder spielen live') },
];
const ORCH_MODE = { id: 'orchester', label: '🎻 Mit Orchester', sub: () => 'du bist Solist' };   // nur bei Stücken aus js/orchestra.js
const ORCH_VOL = 0.3;   // Lautstärke-Faktor: viele Stimmen zusammen dürfen nicht übersteuern
// Warte-Modus je Lied an/aus (seit 0.22.0). Seit 0.30.1 auf dem Gerät gemerkt (Einstellung waitSongs):
// Das iPad beendet Web-Apps oft im Hintergrund – danach war der Warte-Modus aus und „Los“ lief im Tempo durch.
const waitOf = {
  get: (id) => loadSettings().waitSongs.includes(id),
  set: (id, on) => {
    const list = loadSettings().waitSongs.filter((x) => x !== id);
    if (on) list.push(id);
    saveSettings({ waitSongs: list });
  },
};

let player = null;
let listener = null;     // Mikrofon (oder Simulation), lebt so lange wie die aktuelle Ansicht
let cleanup = [];        // was beim Verlassen der Ansicht aufgeräumt werden muss

// ---------- Bildschirm anlassen (Wake Lock), wie in SoulTape ----------
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* nicht unterstützt → iPad: Automatische Sperre auf „Nie“ */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && (location.hash.startsWith('#/lied/') || location.hash.startsWith('#/gehoer/') || location.hash.startsWith('#/blitz') || location.hash.startsWith('#/aufwaermen') || location.hash.startsWith('#/stimmen') || location.hash.startsWith('#/akkord-test') || location.hash.startsWith('#/begleiten/') || location.hash.startsWith('#/klavier/'))) keepAwake(true);
  if (document.visibilityState === 'hidden') {
    if (player) player.stop();   // App verlassen → anhalten
    closeListener();             // und Mikrofon aus
  }
});

// ---------- Mikrofon ----------
const SIM_QUIET = 0.1;   // Lautstärke-Faktor für ?sim=leise (ergibt Effektivwert ≈ 0,0043 wie in den Messdaten)
const simMode = () => { const q = (location.hash.split('?')[1] || ''); const m = /(?:^|&)sim(?:=([^&]*))?/.exec(q); return m ? (m[1] || 'ok') : null; };

async function getListener() {
  // Vor jedem Durchgang prüfen, ob das Mikrofon noch etwas liefert (seit 0.77.1, Fehler am iPad 30.12.2026: Aufnahme stumm,
  // alle Noten rot). Sonst einmal ganz neu öffnen; bleibt es stumm → Fehler „mikrofon-stumm“ statt falscher Bewertung.
  if (listener && await listener.alive()) return listener;
  // Seit 0.78.1 der Reihe nach auf verschiedenen Wegen öffnen; der erste, auf dem etwas ankommt, wird zuerst wieder genommen
  // Seit 0.79.1 mit Zeitgrenze: Das iPad antwortete beim erneuten Öffnen gar nicht mehr, die Prüfung lief endlos.
  const log = [], failed = new Set();
  let refused = null, hangs = 0, until = Infinity;
  if (listener) log.push(`0: ${listener.info()}`);
  const attempt = async (way) => {
    const key = JSON.stringify(way);
    if (failed.has(key) || hangs > 1 || performance.now() > until) return null;
    failed.add(key);
    if (listener) { closeListener(); await new Promise((r) => setTimeout(r, 400)); }   // dem Gerät Zeit lassen, das Mikrofon freizugeben
    try {
      const l = await openListener(way);
      if (await l.alive(1800)) { micWay = way; return l; }
      log.push(`${log.length + 1}: ${l.info()}`);
      way.used = l.deviceId;
    } catch (e) {
      if (e && e.message === 'keine-antwort') { hangs++; log.push(`${log.length + 1}: keine Antwort`); return null; }
      if (e && e.message !== 'mikrofon-verweigert') throw e;
      refused = refused || e;
      log.push(`${log.length + 1}: verweigert`);
    }
    return null;
  };
  const first = { ...micWay };
  let l = await attempt(first);
  until = performance.now() + 15000;
  if (l) return l;
  if (refused && !micWay.deviceId) { closeListener(); throw refused; }   // Mikrofon nicht erlaubt: nicht weiter nachfragen
  quietCheer();   // eigener Ton-Kanal des Jubel-Pfiffs könnte im Weg sein
  l = await attempt({ session: true, micFirst: true });
  if (l) return l;
  const mics = await listMics();
  for (const m of mics.filter((x) => x.id !== first.used && x.id !== 'default').slice(0, 3)) {
    l = await attempt({ session: true, micFirst: true, deviceId: m.id });
    if (l) return l;
  }
  l = await attempt({ session: true, micFirst: true, voice: true });
  if (l) return l;
  closeListener();
  micWay = {};
  micReport = `${APP_VERSION} · ${log.join(' | ')} | Mikrofone: ${mics.map((m) => m.label).join('; ') || 'keine'}${navigator.audioSession ? '' : ' | ohne audioSession'}`;
  throw new Error('mikrofon-stumm');
}
let micWay = {};       // Weg zum Mikrofon, der zuletzt geklappt hat (js/listen.js, nur Sitzung)
let micReport = '';    // Technik-Zeile zum letzten stummen Mikrofon
async function openListener(way = {}) {
  // ?sim=leise (seit 0.58.1): spielt so leise wie in den Messdaten vom 19.12.2026 (Effektivwert ≈ 0,0045)
  listener = await createListener({ way, sim: !!simMode(), simDead: ['stumm', 'ausfall'].includes(simMode()) ? simMode() : false, reverb: simMode() === 'hall', simGain: simMode() === 'leise' ? SIM_QUIET * (isGuitar() ? 0.25 : 1) : 1,
    a4: prefs().a4, transpose: instrument.transpose,
    minHz: instrument.minHz, maxHz: instrument.maxHz, timbre: instrument.id, chroma: isGuitar(), soft: isGuitar() });   // Gitarre: Akkord-Erkennung (seit 0.54.0)
  return listener;
}
function closeListener() { if (listener) { listener.close(); listener = null; } }

const MIC_ERRORS = {
  'mikrofon-stumm': '🎤 Vom Mikrofon kommt gerade nichts an. Bitte Kopfhörer kurz aus- und wieder einstecken, andere Apps mit Mikrofon oder Anrufe beenden und noch einmal auf „Los“ tippen. Hilft das nicht: App ganz schließen und neu öffnen.',
  'mikrofon-verweigert': 'Das Mikrofon ist nicht erlaubt. Auf dem iPad: in Safari links in der Adresszeile auf „aA“ → Website-Einstellungen → Mikrofon → Erlauben. Bis dahin läuft die Übung ohne Zuhören.',
  'kein-mikrofon': 'Dieses Gerät oder dieser Browser gibt kein Mikrofon frei. Die Übung läuft ohne Zuhören.',
  'kein-audio': 'Dieser Browser kann keinen Ton verarbeiten. Die Übung läuft ohne Zuhören.',
};
const micError = (e) => (e && e.message === 'mikrofon-stumm' && micReport ? `${MIC_ERRORS[e.message]} – Technik (bitte Bildschirmfoto machen): ${micReport}` : MIC_ERRORS[e && e.message]) || 'Das Mikrofon ließ sich nicht starten. Die Übung läuft ohne Zuhören.';

// Kleine Anzeige: welcher Ton gerade erkannt wird (notiert) und wie laut
function mountMicBadge(box, l) {
  box.hidden = false;
  let last = 0;
  const off = l.onFrame((f) => {
    if (f.t - last < 70) return;
    last = f.t;
    const lvl = Math.min(1, f.rms / 0.15);
    box.innerHTML = `<span class="mic-icon">🎤</span><span class="mic-note">${f.midi != null ? esc(noteName(f.midi)) : '–'}</span><span class="mic-level"><span style="width:${Math.round(lvl * 100)}%"></span></span>`;
  });
  cleanup.push(off);
}

// ---------- Liederliste ----------
// Fink-Album (seit 0.28.0): verdiente Sachen zählen, neue auf der Startseite zeigen
const albumCount = (p) => { const got = finchState(p).got; return ALBUM_ITEMS.filter((it) => got[it.id]).length; };
// Hinweise rund um den Fink (seit 0.83.0 als Liste): „Heute“ zeigt höchstens einen, „Mein Fink“ alle → [{ fresh, html }]
function finkNews(p) {
  const out = [], add = (fresh, href, html) => out.push({ fresh, html: `<a class="album-gift" href="${href}">${html} ›</a>` });
  const list = unseenItems(p);
  const stars = Math.floor(totalStars(getState(), p.id));   // Album, Baum, Federn zählen ganze Sterne (seit 0.62.0)
  if (list.length) add(true, '#/album', `🎁 <b>Neu im Fink-Album:</b> ${list.map((x) => esc(x.name)).join(', ')} – ansehen`);
  const feathers = newFeathers(p, stars);                    // Federfarben (seit 0.58.0)
  if (feathers) add(true, '#/album', `🎨 <b>${feathers === 1 ? 'Eine neue Federfarbe' : `${feathers} neue Federfarben`}</b> für deinen Fink – ausprobieren`);
  // Weihnachtsbaum (seit 0.32.0) und Winterwelt (seit 0.33.0)
  const balls = xmasSeason() ? newBalls(p, stars) : 0, extras = xmasSeason() ? newExtras(p, stars) : [];
  if (extras.length) add(true, '#/album', `❄️ <b>Neu in deiner Winterwelt:</b> ${extras.map((e) => esc(`${e.icon} ${e.name}`)).join(', ')} – ansehen`);
  if (balls) add(true, '#/album', `🎄 <b>${balls === 1 ? 'Eine neue Kugel' : `${balls} neue Kugeln`}</b> für deinen Weihnachtsbaum – schmücken`);
  // Silvester-Feuerwerk (seit 0.77.0) und Finken-Reise (seit 0.78.0): in ihrer Zeit immer dabei
  if (silvesterSeason()) {
    const s = silvesterState(getState(), p.id), n = silvesterNews(p, s);
    add(!!(n.first || n.rockets || n.unlocks.length), '#/silvester', `🎆 <b>Silvester-Feuerwerk:</b> Du hast ${s.rockets} Raketen${n.first || !n.rockets ? '' : `, ${n.rockets} neue`}${n.unlocks.length ? ` und neu: ${n.unlocks.slice(0, 3).map((u) => `${u.icon} ${esc(u.name)}`).join(', ')}${n.unlocks.length > 3 ? ` und ${n.unlocks.length - 3} mehr` : ''}` : ''} – Show starten`);
  }
  if (reiseSeason()) {
    const s = reiseState(getState(), p.id), post = REISE_ORTE.filter((o) => s.km >= o.need && o.need > (s.seen === null ? 0 : s.seen)).length;
    add(post > 0, '#/reise', `🗺️ <b>Die große Reise des Finken:</b> ${post ? `${post === 1 ? 'Eine neue Postkarte ist' : `${post} neue Postkarten sind`} da!` : s.next ? `noch ${s.next.need - s.km} Kilometer bis zum nächsten Ort (${esc(s.next.name)})` : `${s.km} Kilometer geflogen`} – zur Landkarte`);
  }
  return out.sort((a, b) => (b.fresh ? 1 : 0) - (a.fresh ? 1 : 0));
}
// Nachholen, was außerhalb der Übe-Ansicht verdient wurde (Gehör, Noten-Blitz, Aufwärmen, Sicherung)
async function earnOnHome(p) {
  let fresh = [];
  try { await mutate((d) => { fresh = earnItems(d, p.id); }); } catch (e) { return; }
  const tab = TAB_OF[hashParts()[0]];
  if (fresh.length && (tab === 'heute' || tab === 'fink') && isTabPage()) { TAB_VIEWS[tab](false); drawNav(tab); }
}

// Wochenziel (seit 0.29.0): Fortschritt für das Kind, festgelegt von den Eltern unter „Wer übt?“
// Seit 0.83.0 eine Wochenkarte: sieben Kreise für die Tage, dazu das Ziel – ohne Ziel nur, was schon geübt ist
function weekCard(p, d) {
  const g = goalProgress(d, p), w = g ? g.w : weekSummary(d, p.id), st = streak(d, p.id);
  const goal = g ? [g.goal.days ? `${w.days} von ${g.goal.days} Tagen` : '', g.goal.minutes ? `${w.minutes} von ${g.goal.minutes} Minuten` : ''].filter(Boolean) : [];
  return `<section class="td-card td-week${g && g.done ? ' done-goal' : ''}">
    <div class="td-days">${weekDots(d, p.id, w).map((x) => `<span class="${x.done ? 'on' : ''}${x.today ? ' now' : ''}"><span aria-hidden="true">${x.done ? '✓' : x.name}</span><small aria-hidden="true">${x.done ? x.name : '&nbsp;'}</small><span class="sr-only">${x.name}: ${x.done ? 'geübt' : 'noch nicht geübt'}</span></span>`).join('')}</div>
    <div class="td-goal"><b>${g && g.done ? '🎉 Wochenziel geschafft!' : goal.length ? goal.join(' · ') : `${w.minutes} Minuten diese Woche`}</b>
      <small>${[g && !g.done ? 'Wochenziel' : '', st.days > 1 ? `${st.days} Tage in Folge` : ''].filter(Boolean).join(' · ') || (st.today ? 'Heute schon geübt' : 'Heute noch nicht geübt')}</small></div>
  </section>`;
}

// Zum Üben markiert (seit 0.59.0): Bereich ganz oben, in der Reihenfolge des Markierens. Stücke, die es für dieses
// Instrument nicht (mehr) gibt (gelöschtes eigenes Stück, Lied ohne Cello-Fassung …), fallen hier weg, bleiben aber gespeichert.
const todoKey = pieceKey;   // Duett: beide Stimmen gehören zur selben Karte
const todoIds = (p) => todoList(p).map(canonId).filter((id, i, all) => all.indexOf(id) === i)
  .filter((id) => { try { const s = songFor(id); return !!s && !s.empty; } catch (e) { return false; } });
function todoHome(p, d) {
  const list = todoIds(p);
  if (!list.length) return '';
  return `<section class="todo-home"><h2>📌 Zum Üben markiert</h2>
      <div class="sg-rows">${list.map((id) => {
    const stars = songResult(d, p.id, id).stars || 0, note = todoNote(p, id);
    return `<a class="card sg-row todo" href="#/lied/${esc(id)}"><span class="sg-text"><span class="card-title">${esc(titleOf(id))}</span>
          ${note ? `<span class="todo-text">✏️ ${esc(note)}</span>` : stars >= 3 ? '<span class="card-meta">🎉 3 Sterne – geschafft!</span>' : ''}</span>
        <span class="sg-stars">${starsHtml(stars)}</span></a>`;
  }).join('')}</div>
      <p class="muted small">Die Markierung entfernst du auf der Übe-Seite unter „Einstellen“.</p></section>`;
}
// Orchester zu einem Lied (Duett-Id 'zw-…') oder null: Stimme A eines Duetts – seit 0.80.0 auch die einstimmigen Lieder,
// die Cello, Gitarre und Blockflöte in eigenen Tonarten haben
function orchIdOf(id) {
  const x = duetOf(id);
  const own = isCello() ? hasCelloVersion : isGuitar() ? hasGuitarVersion : ownKeys() ? hasRecorderVersion : null;
  const orchId = x ? (x.voice === 'A' && !isCello() && !isGuitar() ? x.duet.id : null) : own && own(songById(id)) ? `zw-${id}` : null;
  return orchId && orchestraFor(orchId) ? orchId : null;
}
// Tonart der Partitur und Weg zum klingenden Ton des Kindes (js/orchestra.js); null = Bläser, das Orchester bleibt, wie es ist
function orchSource(id) {
  if (!isCello() && !isGuitar() && !ownKeys()) return null;
  const x = duetOf(id);
  const shift = x ? songShift(x.duet.id) : isCello() ? CELLO_SHIFT[id] : isGuitar() ? GUITAR_SHIFT[id] : songShift(id);
  return { key: /^K:.*$/m.exec((x ? x.duet : songById(id)).abc)[0], shift: shift + inst().transpose };
}
// Kennzeichen „Mit Orchester“ auf den Liedkarten (seit 0.76.0, Nutzer-Wunsch 30.12.2026); id = Lied-Id der Stimme A
function orchTag(id) {
  return orchIdOf(id) ? '<span class="orch-tag">🎻 Mit Orchester</span>' : '';
}
// Rahmen um markierte Stücke in den Listen darunter
function markTodoCards(p) {
  const keys = new Set(todoList(p).map((id) => todoKey(canonId(id))));
  if (!keys.size) return;
  app.querySelectorAll('main.home a.card[href^="#/lied/"]').forEach((a) => {
    const id = a.getAttribute('href').slice(7).split('?')[0];
    if (keys.has(todoKey(id))) a.classList.add('todo');
  });
}

// Lieder mit eigener Fassung (Cello, Gitarre, Blockflöte, Gesang) und ihr Platz im Lernpfad → [{ s, st, neu }]
function pathSongs() {
  const [has, stage] = isCello() ? [hasCelloVersion, celloStage] : isGuitar() ? [hasGuitarVersion, guitarStage] : [hasRecorderVersion, recorderStage];
  return SONGS.filter(has).map((s) => ({ s, ...placeSong(songFor(s.id), stage(s)) }));
}
// Duett für zwei gleiche Instrumente (Blockflöte, Gesang): beide Stimmen müssen gehen
function placeDuet(x) {
  const st = recorderDuetStage(x, voiceAbc(x.abc, 'A'), voiceAbc(x.abc, 'B'));
  const v = st ? 'A' : VOICES.find((k) => newTones(songFor(voiceId(x, k))).length) || 'A';
  return placeSong(songFor(voiceId(x, v)), st);
}
const newMark = (x) => (x.neu ? ` · <b class="new-tone">${esc(x.neu)}</b>` : '');
// Alle Stücke einer Lernpfad-Stufe für die Stufen-Seite (seit 0.81.0) → [{ id, title, key, abc, neu }]
// Lieder zum Spielen nach dem Dirigenten (seit 0.103.0): bis zu sechs bekannte, die schwersten zuerst
function conductSongs() {
  const p = currentProfile(), d = getState();
  if (!p || isDrums()) return [];
  const u = unlockedStage(p), all = songItems(d).filter((x) => !['acc', 'duo', 'trio', 'meine', 'drum'].includes(x.group) && x.stage <= u);
  const list = all.sort((a, b) => b.stage - a.stage || a.title.localeCompare(b.title, 'de')).slice(0, 6).map((x) => ({ id: x.id, title: x.title, sub: `ab Stufe ${x.stage}` }));
  const own = exerciseId(currentStage(p), 'blatt');
  return [{ id: own, title: 'Vom Blatt', sub: `neue Noten, Stufe ${currentStage(p)}` }].concat(list);
}
function stagePieces(n) {
  let list;
  if (isCello() || isGuitar() || ownKeys()) {
    const keyOf = isCello() ? celloKey : isGuitar() ? guitarKey : recorderKey;
    list = pathSongs().map((x) => ({ id: x.s.id, title: x.s.title, key: keyOf(x.s), abc: x.s.abc, stage: x.st, neu: x.neu }));
    // Nur zweistimmig vorhanden (Zum Geburtstag)
    if (ownKeys()) DUETS.filter((x) => hasRecorderDuet(x) && !songById(x.id.slice(3))).forEach((x) => { const q = placeDuet(x); list.push({ id: voiceId(x, 'A'), title: x.title, key: recorderKey(x), abc: x.abc, stage: q.st, neu: q.neu }); });
  } else list = GROUPS.filter((g) => !!g.natural === isNatural()).reduce((all, g) => all.concat(groupSongs(g.id)), []);
  return list.filter((x) => x.stage === n).sort((a, b) => (a.neu ? 1 : 0) - (b.neu ? 1 : 0) || a.title.localeCompare(b.title, 'de'));
}

// Lieder einer Gruppe für die Startseite (seit 0.65.0): zweistimmige Fassung statt der einstimmigen, sortiert nach
// Schwierigkeit (erste Lernpfad-Stufe, ab der alles bekannt ist; Stimme A), bei gleicher Stufe nach dem Titel.
const duetGroup = (x) => (x.id === 'zw-geburtstag' ? 'volkslieder' : (songById(x.id.slice(3)) || {}).group);
function groupSongs(group) {
  const list = SONGS.filter((s) => s.group === group && !NEW_OF[s.id])
    .map((s) => ({ id: s.id, title: s.title, key: shownInfo(s).key, abc: s.abc }))
    .concat(DUETS.filter((x) => duetGroup(x) === group)
      .map((x) => ({ id: voiceId(x, 'A'), title: x.title, key: shownInfo(x).key, abc: x.abc, duet: x })));
  list.forEach((x) => { const pl = placeSong(songFor(x.id), songStage(x.duet ? voiceAbc(x.abc, 'A') : x.abc)); x.stage = pl.st; x.neu = pl.neu; });
  return list.sort((a, b) => (a.stage || 99) - (b.stage || 99) || a.title.localeCompare(b.title, 'de'));
}

// ---------- Vier Bereiche mit Leiste unten (seit 0.83.0, docs/plan-bedienung.md Schritt 2) ----------
// #/ Heute · #/pfad Lernpfad · #/lieder Lieder · #/fink Mein Fink. „‹ Zurück“ aus allen anderen Seiten führt in den
// Bereich, aus dem man kam (lastTab); die Rückwege href="#/" schreibt fixBack() um.
const TAB_OF = { '': 'heute', pfad: 'pfad', lieder: 'lieder', fink: 'fink' };
const NAV_ICON = {
  heute: '<path d="M4 15 16 5l12 10M7 13v14h18V13M13 27v-8h6v8"/>',
  pfad: '<circle cx="7" cy="26" r="3"/><circle cx="25" cy="6" r="3"/><path d="M10 26h11a5 5 0 0 0 0-10H11a5 5 0 0 1 0-10h11"/>',
  lieder: '<path d="M12 24V6l15-3v18"/><circle cx="8.5" cy="24" r="3.5"/><circle cx="23.5" cy="21" r="3.5"/>',
  fink: '<path d="M4 20c2 6 14 8 18 0 1-2 1-4 1-6l5-2-5-3c-2-5-10-5-11 1-1 5-4 6-8 10Z"/><circle cx="18.5" cy="10.5" r=".8" fill="currentColor"/>',
};
const tabName = (tab) => ({ heute: 'Heute', pfad: 'Lernpfad', lieder: isDrums() ? 'Stücke' : 'Lieder', fink: 'Mein Fink' }[tab]);
const tabHref = (tab) => (tab === 'heute' ? '#/' : `#/${tab}`);
const TAB_VIEWS = { heute: (earn) => viewHome(earn), pfad: () => viewPath(), lieder: () => viewSongs(), fink: (earn) => viewFink(earn) };
let lastTab = 'heute', shownTab = null;
const scrollOf = {};
const hashParts = () => (location.hash || '#/').slice(2).split('?')[0].split('/');
const isTabPage = () => { const q = hashParts(); return q.length === 1 && q[0] in TAB_OF; };
// Auf diesen Seiten steht die Leiste (nie beim Üben); der Bereich, zu dem sie gehören, ist hervorgehoben
const navTab = (q) => (q.length === 1 && q[0] in TAB_OF ? TAB_OF[q[0]]
  : q[0] === 'stufe' || q[0] === 'problemtoene' || ((q[0] === 'begleiten' || q[0] === 'trommeln') && !q[1]) || q[0] === 'schlagmuster' ? 'pfad' : ['zeichen', 'dirigent'].includes(q[0]) ? 'pfad' : q[0] === 'schreiben' ? 'lieder' : ['album', 'sterne'].includes(q[0]) ? 'fink' : null);
const nav = document.createElement('nav');
nav.className = 'nav no-print';
nav.setAttribute('aria-label', 'Bereiche');
nav.hidden = true;
document.body.appendChild(nav);
function drawNav(tab) {
  nav.hidden = !tab;
  document.body.classList.toggle('has-nav', !!tab);
  if (!tab) return;
  const p = currentProfile(), fresh = p && finkNews(p).some((x) => x.fresh);
  nav.innerHTML = Object.keys(NAV_ICON).map((k) => `<a href="${tabHref(k)}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>
      <svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${NAV_ICON[k]}</svg>
      <span>${tabName(k)}</span>${k === 'fink' && fresh ? '<i class="nav-dot" title="Neu"></i><span class="sr-only">, etwas Neues</span>' : ''}</a>`).join('');
}
// Schon im Bereich: nochmal antippen = nach oben
nav.addEventListener('click', (e) => { if (e.target.closest('a.on') && isTabPage()) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
function fixBack() {
  app.querySelectorAll('a.back[href="#/"]').forEach((a) => {
    a.href = tabHref(lastTab);
    a.textContent = `‹ ${tabName(lastTab)}`;
    a.setAttribute('aria-label', `Zurück zu „${tabName(lastTab)}“`);
  });
}
new MutationObserver(fixBack).observe(app, { childList: true });
// „Andere Lieder“, „Andere Übungen“, „Fertig“ am Ende einer Übung: ebenfalls zurück in den Bereich, aus dem man kam
app.addEventListener('click', (e) => {
  const a = e.target.closest('a.btn[href="#/"]');
  if (a && lastTab !== 'heute') { e.preventDefault(); location.hash = tabHref(lastTab); }
});

const gearHtml = () => '<a class="gear" href="#/einstellungen" aria-label="Einstellungen">⚙</a>';
const tabHead = (title, sub) => `<header class="tab-head"><div><h1>${title}</h1>${sub ? `<p class="lead">${sub}</p>` : ''}</div>${gearHtml()}</header>${storageBanner()}`;

// ----- Heute -----
// Gitarre (seit 0.89.0): Schlagen (Akkorde, Schlagmuster) oder Zupfen (Melodie) – gilt für Plan, Lernpfad und Liederliste.
// profile.way darf fehlen: Western-Gitarre beginnt mit Schlagen, Konzertgitarre mit Zupfen.
const strumming = (p) => isGuitar() && (p && p.way ? p.way === 'schlagen' : isSteel());
const waySeg = (p) => (isGuitar() && p ? `<div class="seg way-seg" role="group" aria-label="Schlagen oder Zupfen">${[['schlagen', '🎸 Schlagen'], ['zupfen', '🎵 Zupfen']].map(([k, t]) => { const on = (k === 'schlagen') === strumming(p); return `<button type="button" data-way="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${t}</button>`; }).join('')}</div>` : '');
const wireWay = (draw) => app.querySelectorAll('[data-way]').forEach((b) => b.addEventListener('click', async () => {
  const pid = currentProfile().id, y = window.scrollY;
  try { await mutate((x) => { x.profiles.find((q) => q.id === pid).way = b.dataset.way; }); } catch (e) { return; /* Banner zeigt den Grund */ }
  draw(); window.scrollTo(0, y);
}));
// Einstiegstest anbieten, solange noch nichts geübt und keine Stufe gewählt wurde (seit 0.95.0 für alle Instrumente)
const placeCard = (p, d) => (wantsPlacement(p, d) ? `<a class="card place-card" href="#/einstieg"><span class="card-title">🧭 Was kannst du schon?</span><span class="card-meta">Kurzer Test, damit du auf der richtigen Stufe anfängst</span></a>` : '');
// Was heute dran ist → [{ title, text, href, min, done }]; Auswahl in js/today.js
function planSteps(p, d) {
  const did = (match) => doneToday(d, p.id, match), steps = [];
  const add = (id, first, match, min) => {
    const was = did(match);
    // Heute etwas anderes derselben Art gespielt → das zählt und steht dann da
    if (was && was !== first.id && titleOf(was)) steps.push({ title: titleOf(was), text: '', href: hrefOf(was), min, done: true });
    else steps.push({ ...first, min, done: !!was });
  };
  const runs = (left, next) => (left > 0 ? `Noch ${left} × mit 2 Sternen, dann ist Stufe ${next} frei` : 'Neue Noten, jedes Mal anders');
  if (isDrums()) {
    const st = drumState(p), n = st.stage, a = drumExerciseId(n, 'muster'), b = drumExerciseId(n, 'blatt');
    add('m', { id: a, title: titleOf(a), text: 'So gleichmäßig wie eine Uhr', href: hrefOf(a) }, (id) => /^tr-\d+-muster$/.test(id), 4);
    add('b', { id: b, title: titleOf(b), href: hrefOf(b), text: n === st.unlocked && n < DRUM_STAGES.length ? runs(DRUM_RUNS - drumProgress(d, p.id, n), n + 1) : 'Neue Noten, jedes Mal anders' }, (id) => /^tr-\d+-blatt$/.test(id), 5);
  } else {
    if (!isGuitar()) add('w', { id: WARMUP_ID, title: 'Aufwärmen', href: '#/aufwaermen',
      text: isCello() ? 'Lockern, stimmen, lange Bogenstriche' : isVoice() ? 'Atmen, summen, lange Töne' : isRecorder() || instrument.wood === 'floete' ? 'Atmen, Kopfstück, stimmen, lange Töne' : ['oboe', 'fagott'].includes(instrument.wood) ? 'Atmen, Rohr, stimmen, lange Töne' : 'Atmen, Mundstück, stimmen, lange Töne' }, (id) => id === WARMUP_ID, 5);
    const n = currentStage(p), u = unlockedStage(p), isEx = (id) => /^(ue|pt)-/.test(id);
    const probs = problemNotes(d, p.id).map((x) => x.midi);
    const tried = d.log.some((e) => e.p === p.id && String(e.song).startsWith(`ue-${u}-`));
    const blatt = exerciseId(n, 'blatt'), pt = probs.length ? problemId(probs) : '';
    if (strumming(p)) {   // Schlagen: Muster, Griffwechsel, Lied begleiten (seit 0.89.0)
      const s = strumState(p), m = strumExerciseId(s.stage), a = accExerciseId(accState(p).stage);
      add('m', { id: m, title: titleOf(m), text: `${esc(STRUM_STAGES[s.stage - 1].title)}: ${patternArrows(s.stage, stageKind(s.stage))}`, href: hrefOf(m) }, (id) => id.startsWith('sm-'), 4);
      add('a', { id: a, title: titleOf(a), text: 'Auf jeden Schlag anschlagen, rechtzeitig umgreifen', href: hrefOf(a) }, (id) => id.startsWith('ak-'), 4);
    } else if (u > n && !tried) add('e', { id: 'neu', title: `Neu: Stufe ${u}`, text: `${esc(STAGES[u - 1].title)} – erst anschauen, dann ausprobieren`, href: `#/stufe/${u}` }, isEx, 5);
    else if (pt && evenDay()) add('e', { id: pt, title: 'Problem-Töne üben', text: `Heute dran: ${probs.map((m) => esc(noteName(m))).join(', ')}`, href: hrefOf(pt) }, isEx, 4);
    else add('e', { id: blatt, title: titleOf(blatt), href: hrefOf(blatt), text: n === u && n < MAX_STAGE ? runs(UNLOCK_RUNS - stageProgress(d, p.id, n), n + 1) : 'Neue Noten, jedes Mal anders' }, isEx, 4);
  }
  // Gitarre „Schlagen“ (seit 0.87.0 bei der Western-Gitarre): als Stück für heute ein Lied zum Begleiten, solange keins zum Üben markiert ist
  const marked = isDrums() ? [] : todoIds(p).filter(isSongId);
  if (strumming(p) && !marked.some((id) => (songResult(d, p.id, id).stars || 0) < 3)) {
    const isAcc = (id) => id.startsWith(ACC_SONG_PREFIX), s = pickSong(d, p.id, songItems(d).filter((x) => x.group === 'acc'), [], accState(p).unlocked);
    if (s) {
      add('l', { id: s.id, title: titleOf(s.id), text: s.why === 'fresh' ? 'Ein neues Lied zum Begleiten' : 'Lied begleiten', href: hrefOf(s.id) }, isAcc, 6);
      return steps;
    }
  }
  const items = songItems(d).filter((x) => x.group !== 'acc' && x.group !== 'duo' && !x.empty);
  const u = isDrums() ? drumState(p).unlocked : unlockedStage(p);
  const pick = pickSong(d, p.id, items, isDrums() ? [] : todoIds(p).filter(isSongId), u, { canon: canonId });
  if (pick) {
    const it = items.find((x) => x.id === pick.id), stars = songResult(d, p.id, pick.id).stars || 0, note = todoNote(p, pick.id);
    const left = 3 - stars;
    add('l', { id: pick.id, title: titleOf(pick.id), href: hrefOf(pick.id),
      text: note ? `„${esc(note)}“` : pick.why === 'marked' ? '📌 zum Üben markiert' : pick.why === 'fresh' ? 'Ein neues Stück für dich'
        : left > 0 && stars > 0 ? `Bis zum 3. Stern ${left === 0.5 ? 'fehlt noch ein halber' : left === 1 ? 'fehlt noch einer' : `fehlen noch ${starNum(left)}`}` : it && it.stage ? `Stufe ${it.stage}` : '' },
    isSongId, 6);
  } else if (!isDrums()) {   // Anfänger ohne passendes Lied: Gehör
    const ear = EAR_TYPES[0];
    add('l', { id: 'ohr', title: ear.title, text: 'Der Fink pfeift, du spielst nach', href: `#/gehoer/${ear.id}` }, (id) => id.startsWith('ohr-') || isSongId(id), 5);
  }
  return steps;
}
const hrefOf = (id) => (/^tr-/.test(id) ? `#/trommeln/${esc(id)}` : id.startsWith(ACC_SONG_PREFIX) ? `#/begleiten/${esc(id.slice(ACC_SONG_PREFIX.length))}`
  : instGameHref(id) ? instGameHref(id) : conductHref(id) ? conductHref(id) : id === SIGN_QUIZ ? '#/zeichen/quiz' : id.startsWith('ohr-') ? `#/gehoer/${esc(id.split('-')[1])}`
  : /^(ak|sm)-/.test(id) ? `#/begleiten/${esc(id)}` : id === WARMUP_ID ? '#/aufwaermen' : `#/lied/${esc(id)}`);

function planHtml(p, d) {
  const steps = planSteps(p, d), next = steps.findIndex((s) => !s.done), min = steps.filter((s) => !s.done).reduce((a, s) => a + s.min, 0);
  return `<section class="td-card td-plan${next < 0 ? ' all' : ''}">
    <h2>${next < 0 ? `${finchSvg(54, 'happy')} Alles geschafft – super!` : 'Dein Plan für heute'}</h2>
    <p class="muted">${next < 0 ? 'Wenn du noch Lust hast: Spiel einfach, was dir Spaß macht.' : `${steps.some((s) => s.done) ? 'Noch etwa' : 'Etwa'} ${min} Minuten. Du kannst auch etwas anderes ${isVoice() ? 'singen' : 'spielen'}.`}</p>
    ${steps.map((s, i) => `<a class="td-step${s.done ? ' ok' : i === next ? ' now' : ''}" href="${s.href}">
      <span class="td-num" aria-hidden="true">${s.done ? '✓' : i + 1}</span>
      <span class="td-text"><b>${esc(s.title)}</b>${s.done || !s.text ? '' : `<small>${s.text}</small>`}</span>
      <span class="td-end">${s.done ? 'geschafft' : `${s.min} Min.`}</span></a>`).join('')}
    ${next < 0 ? '<a class="btn" href="#/lieder">Etwas aussuchen</a>' : `<a class="play td-go" href="${steps[next].href}">▶ ${steps.some((s) => s.done) ? 'Weiter' : 'Los geht’s'}</a>`}
  </section>`;
}
// „Überrasch mich“ (seit 0.104.0): steht beim Zeichnen schon fest; beim nächsten Mal kommt ein anderes Lied
let lastSurprise = '';
function quickHtml(p, d) {
  const tile = (href, icon, name, sub) => `<a class="card td-quick" href="${href}"><span class="card-title">${icon} ${name}</span><span class="card-meta">${sub}</span></a>`;
  const list = [], luck = surpriseSong(d, p.id, fitItems(p, d), fitStage(p), { canon: canonId, skip: lastSurprise });
  if (luck) { lastSurprise = luck.id; list.push(tile(luck.href, '🎉', 'Überrasch mich', `Der Fink sucht dir ein ${isDrums() ? 'Stück' : 'Lied'} aus`)); }
  if (!isDrums() && !isVoice()) list.push(tile('#/stimmen', '🎚️', 'Stimmen', `Klingt ${instDie()} ${esc(instrument.short)} richtig?`));
  if (isGuitar()) list.push(tile('#/akkord-test', '🧪', 'Akkord-Test', 'Welchen Akkord hört die App?'));
  if (!isDrums() && !isVoice()) list.push(tile('#/blitz', '⚡', 'Noten-Blitz', '20 Noten, die Uhr läuft'));
  // Schlagzeug: nur das Hör-Quiz – Nachspielen und Rhythmus-Echo brauchen ein Instrument mit Tönen
  EAR_TYPES.filter((t) => !isDrums() || t.id === 'quiz').forEach((t) => list.push(tile(`#/gehoer/${t.id}`, t.icon, esc(t.title), 'Gehör mit dem Fink')));
  if (!isDrums()) list.splice(1, 0, tile('#/schreiben', '✏️', 'Noten schreiben', lastPiece(d) ? 'Eigene Stücke eingeben und ändern' : 'Dein erstes eigenes Stück'));
  return `<section><h2>Schnell mal</h2><div class="td-quicks">${list.join('')}</div></section>`;
}
function viewHome(earn = true) {
  const p = currentProfile(), d = getState(), b = backupStatus();
  const st = p ? streak(d, p.id) : null, news = p ? finkNews(p)[0] : null;
  app.innerHTML = `
    <header class="home-head">
      ${p ? `<a class="home-finch" href="#/fink" aria-label="Mein Fink">${finchSvg(96, 'normal', finchWear())}</a>` : finchSvg(96)}
      <div class="home-titles">
        <h1>${p ? `Hallo ${esc(p.name)}!` : 'Notenfink'}</h1>
        ${p ? `<p class="home-tuned">${esc(choiceTuned(choiceOf(p)))}</p>` : ''}
        <p class="lead">${!p ? 'Schön, dass du da bist.' : st.today ? 'Schön, dass du wieder da bist.' : `Was möchtest du heute ${isVoice() ? 'singen' : 'spielen'}?`}</p>
        ${p ? `<p class="badges"><a class="badge link" href="#/sterne" title="Wie gibt es Sterne?">⭐ ${starWord(totalStars(d, p.id))}</a></p>` : ''}
      </div>
      ${p ? `<a class="who" href="#/profile" aria-label="Wer übt? Kind oder Instrument wechseln, jetzt ${esc(instLabel(instrument))}">${instIcon(choiceOf(p), 48)}<small>Wechseln</small></a>` : ''}
      ${gearHtml()}
    </header>
    ${storageBanner()}
    <main class="home">
      ${p ? `${placeCard(p, d)}${weekCard(p, d)}${waySeg(p)}${planHtml(p, d)}${planSteps(p, d).every((s) => s.done) ? fitHtml(p, d) : ''}${news ? news.html : ''}${isDrums() ? '' : todoHome(p, d)}${quickHtml(p, d)}` : '<p><a class="btn" href="#/lieder">Zu den Liedern</a></p>'}
    </main>
    ${b.level === 'alert' ? `<p class="backup-due"><a href="#/einstellungen?sicherung">${b.at ? `Seit ${b.days} Tagen nicht gesichert` : 'Noch nie gesichert'} – jetzt unter Einstellungen eine Sicherung speichern.</a></p>` : ''}
    <footer class="foot">Notenfink ${APP_VERSION} · Noten für ${esc(instLabel(instrument))} · <a href="#/neu">✨ Was ist neu?</a></footer>`;
  wireWay(() => viewHome(false));
  if (p && earn && !storageProblem()) earnOnHome(p);
  showNewsOnce();
}

// ----- Lernpfad ----- Weg mit Stationen (seit 0.84.0, Schritt 3): die aktuelle Stufe ist aufgeklappt
// Ein Modell für alle Wege: Übungen (STAGES), Schlagzeug (DRUM_STAGES) und bei der Gitarre dazu Begleiten (ACC_STAGES).
let pathMode = 'muster';    // Gitarre „Schlagen“: 'muster' (Schlagmuster) | 'griffe' (Akkorde), Sitzung
const GUITAR_PATHS = [['muster', 'Schlagmuster'], ['griffe', 'Griffe']];
const mapSeen = {};         // Landschaft je Profil und Weg: { n, scroll } – wo der Fink zuletzt stand, Rollstelle (Sitzung)
function pathModel(p, d) {
  const items = songItems(d), of = (ok) => (m) => items.filter((x) => x.stage === m && ok(x));
  if (isDrums()) {
    const s = drumState(p);
    return { stages: DRUM_STAGES, n: s.stage, u: s.unlocked, text: (x) => x.explain[0], pieces: of(() => true), href: '#/trommeln', set: setDrumStage,
      ex: DRUM_TYPES.map((t) => ({ id: drumExerciseId(s.stage, t.id), title: t.title })), main: drumExerciseId(s.stage, 'blatt'), mainName: 'Vom Blatt', runs: DRUM_RUNS, done: drumProgress(d, p.id, s.unlocked) };
  }
  if (strumming(p) && pathMode === 'muster') {
    const s = strumState(p), id = strumExerciseId(s.stage);
    return { stages: STRUM_STAGES, n: s.stage, u: s.unlocked, text: (y) => y.explain[0], pieces: () => [], href: '#/schlagmuster', set: setStrumStage,
      ex: [{ id, title: 'Schlagmuster' }], main: id, mainName: 'Schlagmuster', runs: ACC_UNLOCK_RUNS, done: strumProgress(d, p.id, s.unlocked), before: patternHtml(s.stage, stageKind(s.stage)) };
  }
  if (strumming(p)) {
    const s = accState(p), id = accExerciseId(s.stage);
    return { stages: ACC_STAGES, n: s.stage, u: s.unlocked, text: (x) => accExplain(x)[0], pieces: of((x) => x.group === 'acc'), href: '#/begleiten', set: setAccStage,
      ex: [{ id, title: 'Akkordwechsel' }], main: id, mainName: 'Akkordwechsel', runs: ACC_UNLOCK_RUNS, done: accProgress(d, p.id, s.unlocked),
      extra: (ACC_STAGES[s.stage - 1].chords || []).map(shapeById).filter(Boolean).map((x) => chordSvg(x, 76)).join('') };
  }
  const n = currentStage(p), u = unlockedStage(p), probs = problemNotes(d, p.id);
  return { stages: STAGES, n, u, text: (x) => stageExplain(x)[0], pieces: of((x) => !['acc', 'duo', 'trio', 'meine'].includes(x.group)),
    ex: TYPES.map((t) => ({ id: exerciseId(n, t.id), title: t.title })).concat(isVoice() ? [] : [{ id: blitzId(n), title: 'Noten-Blitz', href: '#/blitz' }],
      probs.length ? [{ title: 'Problem-Töne', sub: probs.map((x) => noteName(x.midi)).join(', '), href: '#/problemtoene' }] : []),
    main: exerciseId(n, 'blatt'), mainName: 'Vom Blatt', runs: UNLOCK_RUNS, done: stageProgress(d, p.id, u) };
}
const piecesText = (k) => (k ? `${k} ${k === 1 ? 'Stück' : 'Stücke'}` : '');
function viewPath() {
  const p = currentProfile(), d = getState();
  if (!p) { location.replace('#/'); return; }
  const M = pathModel(p, d), max = M.stages.length, left = Math.max(0, M.runs - M.done);
  const hrefFor = (m) => M.href || `#/stufe/${m}`;
  const status = (m) => {
    const more = piecesText(M.pieces(m).length);
    return (m < M.u ? ['geschafft', more] : m === M.u ? [m === max ? 'die höchste Stufe' : 'freigeschaltet – jetzt ausprobieren', more]
      : m === M.u + 1 ? [`noch ${left} Mal „${M.mainName}“ auf Stufe ${M.u}`, more ? `dann ${more}` : ''] : ['kommt später', more]).filter(Boolean).join(' · ');
  };
  // Die Stufe, an der das Kind übt: Übungen, Fortschritt, Stücke
  const current = () => {
    const m = M.n, s = M.stages[m - 1], pieces = M.pieces(m), open = m === M.u && m < max;
    return `<p class="pt-step">Stufe ${m} · hier bist du</p><h2>${esc(s.title)}</h2><p>${esc(M.text(s))}</p>
      ${M.before || ''}${M.extra ? `<a class="acc-grips" href="${M.href}" aria-label="Neue Griffe ansehen und anhören">${M.extra}</a>` : ''}
      <div class="pt-ex">${M.ex.map((x) => `<a href="${x.href || hrefOf(x.id)}"><span><b>${esc(x.title)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${x.id ? starsHtml(songResult(d, p.id, x.id).stars || 0) : ''}</a>`).join('')}</div>
      ${open ? `<p class="pt-runs">${`<i class="on"></i>`.repeat(Math.min(M.done, M.runs))}${'<i></i>'.repeat(left)}<span>Noch ${left} Mal „${M.mainName}“ mit 2 Sternen bis Stufe ${m + 1}</span></p>`
    : `<p class="pt-runs"><span>${m < M.u ? '✓ Diese Stufe hast du geschafft.' : 'Das ist die höchste Stufe.'}</span></p>`}
      <div class="pt-btns"><a class="play" href="${hrefOf(M.main)}">▶ Üben</a><a class="btn" href="${hrefFor(m)}">Erklärung${M.extra ? ' und Griffe' : ' und Beispiel'}</a></div>
      ${pieces.length ? `<h3>${pieces.length === 1 ? 'Ein Stück' : 'Stücke'} auf dieser Stufe</h3><div class="sg-rows">${pieces.map((x) => songRow(x, p, d)).join('')}</div>` : ''}`;
  };
  // Eine andere Stufe, auf der Karte angetippt
  const other = (m) => {
    const s = M.stages[m - 1];
    return `<p class="pt-step">Stufe ${m} · ${status(m)}</p><h2>${esc(s.title)}</h2><p>${esc(M.text(s))}</p>
      <div class="pt-btns">${m <= M.u ? `<a class="play" href="${hrefFor(m)}" data-open="${m}">Hierhin gehen</a>` : ''}<button class="btn" type="button" id="pt-back">Zurück zu Stufe ${M.n}</button></div>`;
  };
  const key = `${p.id}|${M.main.replace(/\d+/g, '')}`, seen = mapSeen[key] || {};
  app.innerHTML = `${tabHead('Lernpfad', `${esc(instLabel(instrument))} · Stufe ${M.n} von ${max}`)}
    <main class="home">
      ${waySeg(p)}
      ${strumming(p) ? `<div class="sg-filter" role="group" aria-label="Weg">${GUITAR_PATHS.map(([k, name]) => `<button class="chip${k === pathMode ? ' on' : ''}" type="button" data-path="${k}" aria-pressed="${k === pathMode}">${name}</button>`).join('')}<a class="chip" href="#/einstieg">🧭 Was kannst du schon?</a></div>${pathMode === 'griffe' ? gripSeg(p) : ''}` : ''}
      ${strumming(p) ? '' : '<p class="place-link"><a class="chip" href="#/einstieg">🧭 Was kannst du schon?</a></p>'}
      ${mapHtml({ stages: M.stages, n: M.n, u: M.u, sel: M.n })}
      <section class="pt-box" id="pt-cur">${current()}</section>
      <section class="pt-box other" id="pt-other" aria-live="polite" hidden></section>
      <details class="pt-all"><summary>Alle Stufen als Liste</summary>
        <ol>${M.stages.map((s, i) => `<li class="${i + 1 === M.n ? 'cur' : i + 1 < M.u ? 'ok' : i + 1 === M.u ? 'free' : 'later'}">${i + 1 <= M.u ? `<a href="${hrefFor(i + 1)}" data-open="${i + 1}"><b>${esc(s.title)}</b><small>${i + 1 === M.n ? 'hier bist du' : status(i + 1)}</small></a>` : `<div><b>${esc(s.title)}</b><small>${status(i + 1)}</small></div>`}</li>`).join('')}</ol></details>
      ${earHome(p, d)}
    </main>`;
  markTodoCards(p);
  // Schlagmuster antippen → anhören (seit 0.91.0)
  if (M.before) {
    const strummer = createStrummer(), pat = attachPatternPlay(app, strummer, shapeById('em'));
    cleanup.push(() => { pat.close(); strummer.close(); });
  }
  // Schlagzeug und Begleiten: Stufe erst wählen, dann ihre Seite öffnen (#/stufe/<n> wählt selbst)
  const wireOpen = (root) => { if (M.set) root.querySelectorAll('[data-open]').forEach((a) => a.addEventListener('click', async (e) => {
    e.preventDefault();
    try { await mutate((x) => M.set(x, p.id, Number(a.dataset.open))); } catch (err) { /* Banner zeigt den Grund */ }
    location.hash = M.href;
  })); };
  wireOpen(app);
  const cur = app.querySelector('#pt-cur'), oth = app.querySelector('#pt-other');
  const map = wireMap(app, { n: M.n, from: seen.n, scroll: seen.n === M.n ? seen.scroll : null, onPick(m) {
    cur.hidden = m !== M.n; oth.hidden = m === M.n;
    if (m === M.n) return;
    oth.innerHTML = other(m);
    wireOpen(oth);
    oth.querySelector('#pt-back').addEventListener('click', () => { map.center(M.n); app.querySelector(`[data-map="${M.n}"]`).click(); });
  } });
  mapSeen[key] = { n: M.n, scroll: map.scroll() };
  cleanup.push(() => { mapSeen[key] = { n: M.n, scroll: map.scroll() }; });
  wireGrips(app, p.id, mutate, () => { const y = window.scrollY; applyLook(); viewPath(); window.scrollTo(0, y); });
  wireWay(() => viewPath());
  app.querySelectorAll('[data-path]').forEach((b) => b.addEventListener('click', () => { pathMode = b.dataset.path; viewPath(); }));
}

// ----- Lieder ----- eine Liste für alle Instrumente mit Filtern
// → [{ id, href, title, key, meter, stage, neu, group, orch, voices: [{ v, id }] }]; group: Gruppen aus songs.js,
//   'trio' (Cello-Bass), 'duo' (zwei Blockflöten/Stimmen), 'acc' (Gitarre begleiten), 'drum', 'meine'
const itemCache = new Map();
function songItems(d) {
  const p = currentProfile(), key = `${choiceOf(p || {})}|${(p && p.fingers) || ''}`;
  if (!itemCache.has(key)) itemCache.set(key, builtInSongs());
  const own = isDrums() ? [] : d.pieces.filter(pieceVisible).map((x) => {
    const s = pieceSong(x);
    return { id: s.id, href: s.empty ? `#/stueck/${esc(x.id)}` : `#/lied/${esc(s.id)}`, title: s.title, key: s.empty ? '' : shownInfo(s).key, meter: `${x.meter}-Takt`, group: 'meine', empty: s.empty };
  });
  return itemCache.get(key).concat(own);
}
function builtInSongs() {
  if (isDrums()) return DRUM_PIECES.map((x) => ({ id: `tr-st-${x.id}`, href: `#/trommeln/tr-st-${x.id}`, title: x.title, key: '', meter: `${x.meter}-Takt`, stage: x.st, group: 'drum' })).sort((a, b) => a.stage - b.stage);
  const row = (id, title, key, abc, pl, group, more = {}) => ({ id, href: `#/lied/${esc(id)}`, title, key, meter: timeSig(abc), stage: pl.st, neu: pl.neu, group, orch: !!orchIdOf(id), ...more });
  const byStage = (a, b) => (a.stage || 99) - (b.stage || 99) || a.title.localeCompare(b.title, 'de');
  if (isCello() || isGuitar() || ownKeys()) {
    const keyOf = isCello() ? celloKey : isGuitar() ? guitarKey : recorderKey;
    const list = pathSongs().map((x) => row(x.s.id, x.s.title, keyOf(x.s), x.s.abc, x, x.s.group));
    // Cello (seit 0.49.0): Lied-Duette als Trio, das Cello spielt den Bass – klingend in der Tonart der Bläser
    if (isCello()) DUETS.filter((x) => !x.natural).forEach((x) => { const b = duetBass(x); if (b) { const id = voiceId(x, 'C');
      list.push(row(id, x.title, (BASS_KEY[b.key] || [b.key])[0], x.abc, placeSong(songFor(id), stageOfPitches(b.pitches)), 'trio')); } });
    // Blockflöte und Gesang: Fassungen für zwei – liegen höher, damit auch die zweite Stimme passt
    if (ownKeys()) DUETS.filter(hasRecorderDuet).forEach((x) => list.push(row(voiceId(x, 'A'), x.title, recorderKey(x), x.abc, placeDuet(x), 'duo', { voices: VOICES.map((v) => ({ v, id: voiceId(x, v) })) })));
    if (isGuitar()) accSongs().forEach((x) => list.push({ id: ACC_SONG_PREFIX + x.s.id, href: `#/begleiten/${esc(x.s.id)}`, title: x.s.title, key: '', meter: timeSig(x.s.abc), stage: x.st, group: 'acc' }));
    return list.sort(byStage);
  }
  return GROUPS.filter((g) => !!g.natural === isNatural()).reduce((all, g) => all.concat(groupSongs(g.id).map((x) => row(x.id, x.title, x.key, x.abc, { st: x.stage, neu: x.neu }, g.id,
    x.duet ? { voices: VOICES.concat(playsBass() && duetBass(x.duet) ? ['C'] : []).map((v) => ({ v, id: voiceId(x.duet, v) })) } : {}))), []).sort(byStage);
}
// Klang − Schrift, wie das Lied gespeichert ist: eigene Stücke im Bassschlüssel klingend, fürs Waldhorn in F (seit 0.88.0)
const songTranspose = (song) => (song.clef === 'bass' ? 0 : trebleKind(song.clef) ? trebleKind(song.clef).tr : instrument.transpose);
// Klavier begleiten (seit 0.86.0): jedes Stück mit Akkorden einmal, nach dem Titel sortiert, mit klingender Tonart
function pianoSongs(items) {
  return items.filter((x) => !x.empty && !['acc', 'duo', 'trio', 'drum'].includes(x.group)).map((x) => ({ ...x, song: songFor(x.id) }))
    .filter((x) => x.song && hasChordSyms(x.song.abc))
    .map((x) => ({ id: x.id, title: x.title, meter: x.meter, key: keyName(x.song, songTranspose(x.song)) }))
    .sort((a, b) => a.title.localeCompare(b.title, 'de'));
}
/** Lied-Id in der Fassung, die es für das gerade gesetzte Instrument gibt (Trompete zw-x-a, Gitarre x), oder null */
function pianoId(id) {
  if (id.startsWith('st-')) return id;
  const plain = OLD_OF[id] || id;
  if (duetsOnly()) return canonId(plain);
  const has = isCello() ? hasCelloVersion : isGuitar() ? hasGuitarVersion : hasRecorderVersion;
  if (songById(plain)) return has(songById(plain)) ? plain : null;
  return ownKeys() && duetOf(id) && hasRecorderDuet(duetOf(id).duet) ? id : null;
}
function songRow(x, p, d) {
  const stars = (id) => (p ? songResult(d, p.id, id).stars || 0 : 0);
  // Duett: rechts die Sterne der Melodie, darunter nur die Stimmen, die schon Sterne haben
  const more = (x.voices || []).filter((v) => v.id !== x.id && stars(v.id));
  const meta = [x.group === 'acc' ? (x.stage ? `Begleit-Stufe ${x.stage}` : 'noch nicht im Lernpfad') : x.stage ? `Stufe ${x.stage}` : '', x.key, x.empty ? 'noch keine Noten – weiter abtippen' : x.meter].filter(Boolean).map(esc).join(' · ');
  return `<a class="card sg-row" href="${x.href}"><span class="sg-text"><span class="card-title">${esc(x.title)}</span>
      <span class="card-meta">${meta}${newMark(x)}${x.orch ? '<span class="sg-orch">🎻 Mit Orchester</span>' : ''}</span></span>
    ${x.empty || !p ? '' : `<span class="sg-stars">${more.length ? '<small>A</small> ' : ''}${starsHtml(stars(x.id))}${more.map((v) => `<br><small>${v.v === 'C' ? 'Bass' : v.v}</small> ${starsHtml(stars(v.id))}`).join('')}</span>`}</a>`;
}
// „Passt jetzt zu dir“ (seit 0.90.0): drei Lieder nach dem Lernstand, Auswahl in today.js; oben in „Für dich“ und auf „Heute“, wenn der Plan geschafft ist
const FIT_KIND = { safe: ['😊', 'Klappt bestimmt'], fit: ['🎯', 'Genau richtig'], goal: ['🚀', 'Dein Ziel'] };
// Weihnachtslieder nur von November bis 6. Januar vorschlagen
const xmasSongs = (t = new Date()) => t.getMonth() >= 10 || (t.getMonth() === 0 && t.getDate() <= 6);
const isXmas = (x) => /tochter-zion/.test(x.id) || (songById(x.id.replace(/^(bg-|zw-)/, '').replace(/-[abc]$/, '')) || {}).group === 'weihnachten';
/** Lieder, die zum Vorschlagen in Frage kommen, und die freie Stufe dazu (Gitarre „Schlagen“: Begleiten) */
const fitItems = (p, d) => { const acc = strumming(p); return songItems(d).filter((x) => (acc ? x.group === 'acc' : !['acc', 'duo', 'trio', 'meine'].includes(x.group)) && (xmasSongs() || !isXmas(x))); };
const fitStage = (p) => (isDrums() ? drumState(p).unlocked : strumming(p) ? accState(p).unlocked : unlockedStage(p));
const fitSongs = (p, d) => suggestSongs(d, p.id, fitItems(p, d), fitStage(p), { canon: canonId });
function fitWhy(x, p) {
  const s = x.item.stage, names = isDrums() ? DRUM_STAGES : strumming(p) ? ACC_STAGES : STAGES;
  if (x.kind === 'goal') return x.item.neu ? `Hier lernst du: ${esc(x.item.neu.replace(/^neu: /, ''))}` : s > x.level ? `Stufe ${s}: ${esc(names[s - 1].title)}` : x.stars ? 'Hol dir den 3. Stern' : 'Das fehlt dir noch';
  if (x.old) return 'Kannst du schon, war lange nicht dran';
  if (x.stars) return `Dir fehlt noch ${x.stars >= 2 ? 'der 3. Stern' : x.stars >= 1 ? 'der 2. Stern' : 'der 1. Stern'}`;
  return x.kind === 'safe' ? 'Alles daran kennst du schon' : x.played ? 'Schon angefangen, bleib dran' : x.item.stage === x.level ? 'Passt zu deiner Stufe' : 'Das kannst du jetzt schaffen';
}
function fitHtml(p, d) {
  const list = p ? fitSongs(p, d) : [];
  return list.length ? `<section class="ft"><h2>${finchSvg(34, 'happy')} Passt jetzt zu dir</h2><div class="ft-cards">${list.map((x) => `<a class="card ft-card ft-${x.kind}" href="${x.item.href}">
      <span class="ft-kind">${FIT_KIND[x.kind][0]} ${FIT_KIND[x.kind][1]}</span><span class="card-title">${esc(x.item.title)}</span>
      <span class="ft-why">${fitWhy(x, p)}</span>${x.item.orch ? '<span class="sg-orch">🎻 Mit Orchester</span>' : ''}
      <span class="ft-end"><small>Stufe ${x.item.stage}</small>${starsHtml(x.stars)}</span></a>`).join('')}</div></section>` : '';
}
// Kurze Namen für die Filter; Text steht über der Liste
const FILTERS = {
  dich: ['Für dich', ''], alle: ['Alle', 'Von leicht nach schwer. Probieren darfst du jedes Stück.'],
  orch: ['🎻 Orchester', 'Hier spielst du als Solist mit einem ganzen Orchester: auf der Übe-Seite unter „Einstellen“ → „Mit Orchester“.'],
  weihnachten: ['Weihnachten', ''], klassiker: ['Klassiker', ''], volkslieder: ['Volkslieder', ''], eigene: ['Notenfink', 'Extra für Notenfink geschrieben.'],
  jagdsignale: ['Jagdsignale', 'Die klassischen Signale aus J. Rosners Sammlung (Pless 1898), A ist die 1. Stimme, B die 2. Stimme. Heute werden manche etwas anders geblasen – im Zweifel gilt, was deine Bläsergruppe spielt.'],
  jagdhorn: ['Jagdhorn-Stücke', 'Kleine Stücke im Stil von Jagdsignalen, nur mit Naturtönen. Weitere Signale aus deinen Noten kannst du unter „Meine“ abtippen.'],
  trio: ['Bass spielen', 'Du spielst den Bass zu zwei anderen Stimmen: lange Töne, der Grundton jedes Akkords. Er steht in der Tonart, in der Trompete und Klarinette klingen, deshalb kommen Töne wie b und es vor.'],
  klavier: ['🎹 Klavier', 'Hier begleitest du am Klavier: große Akkorde, die im Takt mitlaufen. Die Melodie spielt die App oder jemand von euch.'],
  duo: ['Zu zweit', ''], acc: ['Begleiten', 'Du spielst die Akkorde: allein, zur Melodie aus der App oder mit anderen.'], meine: ['Meine', ''],
};
let songFilter = 'dich';
function viewSongs() {
  const p = currentProfile(), d = getState(), items = songItems(d);
  const u = !p ? 1 : isDrums() ? drumState(p).unlocked : unlockedStage(p);
  const has = (k) => k === 'dich' || (k === 'klavier' && !isDrums() && !isNatural()) || k === 'alle' || (k === 'meine' && !isDrums()) || (k === 'orch' ? items.some((x) => x.orch) : items.some((x) => x.group === k));
  const keys = Object.keys(FILTERS).filter(has);
  if (strumming(p)) keys.splice(1, 0, ...keys.splice(keys.indexOf('acc'), 1));   // Gitarre „Schlagen“: „Begleiten“ gleich nach „Für dich“
  if (!keys.includes(songFilter)) songFilter = 'dich';
  const rows = (list) => `<div class="sg-rows">${list.map((x) => songRow(x, p, d)).join('')}</div>`;
  const solo = items.filter((x) => !['acc', 'duo', 'trio', 'meine'].includes(x.group));
  const listHtml = () => {
    const f = songFilter;
    if (f === 'klavier') return `<p class="muted">${FILTERS[f][1]}</p>${pianoSheets(d)}<h2>Lieder in Notenfink</h2><div class="sg-rows">${pianoSongs(items).map((x) => `<a class="card sg-row" href="#/klavier/${esc(encodeURIComponent(x.id))}"><span class="sg-text"><span class="card-title">${esc(x.title)}</span><span class="card-meta">klingt in ${esc(x.key)} · ${esc(x.meter)}</span></span></a>`).join('')}</div>`;
    if (f === 'dich') {
      // auch höhere Stücke, für die es schon Sterne gibt
      const can = (x) => x.stage <= u || (p && (x.voices || [x]).some((v) => songResult(d, p.id, v.id).stars));
      const now = solo.filter(can), soon = solo.filter((x) => !can(x)).slice(0, 6);
      const ua = p ? accState(p).unlocked : 1, acc = strumming(p) ? items.filter((x) => x.group === 'acc' && (x.stage <= ua || (p && songResult(d, p.id, x.id).stars))) : [];
      return `${acc.length ? `<h2>Das kannst du schon begleiten</h2>${rows(acc)}` : ''}${now.length ? `<h2>Das kannst du schon spielen</h2>${rows(now)}` : `<h2>Bald geht es los</h2><p class="muted">Das erste Stück passt ab Stufe ${Math.min(...solo.map((x) => x.stage || 99))}. Bis dahin helfen dir die Übungen im Lernpfad.</p>`}
        ${soon.length ? `<h2>Bald dran</h2><p class="muted">Hier fehlt dir noch etwas – probieren darfst du trotzdem.</p>${rows(soon)}` : ''}`;
    }
    const list = f === 'alle' ? solo : f === 'orch' ? items.filter((x) => x.orch && x.group !== 'duo') : items.filter((x) => x.group === f);
    const text = f === 'duo' ? `A ist die Melodie, B die zweite Stimme. ${isVoice() ? 'Andere Instrumente passen hier nicht dazu, sie spielen in anderen Tonarten.' : 'Die Noten liegen etwas höher. Trompete und andere Instrumente passen hier nicht dazu.'}` : FILTERS[f][1];
    const sheets = f === 'acc' || f === 'meine' ? sheetsHtml(p, d, f === 'acc') : '';
    return `${f === 'acc' ? `${sheets}${sheets ? '<h2>Lieder in Notenfink</h2>' : ''}` : ''}${text ? `<p class="muted">${text}</p>` : ''}${list.length ? rows(list) : isGuitar() && sheetsOf(d).length ? '' : '<p class="muted">Hier ist noch nichts. So kommen eigene Stücke dazu:</p>'}${f === 'meine' ? sheets + pieceTools() : ''}`;
  };
  app.innerHTML = `${tabHead(tabName('lieder'))}
    <div class="sg-filter" role="group" aria-label="Auswahl">${keys.map((k) => `<button class="chip" type="button" data-f="${k}">${FILTERS[k][0]}</button>`).join('')}</div>
    <main class="home">${editorEntry(d)}<div id="sg-list"></div></main>`;
  const draw = () => {
    app.querySelector('#sg-list').innerHTML = `${songFilter === 'dich' ? fitHtml(p, d) : ''}<section>${listHtml()}</section>`;
    app.querySelectorAll('[data-f]').forEach((b) => { const on = b.dataset.f === songFilter; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    if (p) markTodoCards(p);
  };
  app.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { songFilter = b.dataset.f; draw(); }));
  draw();
}

// ----- Mein Fink -----
function viewFink(earn = true) {
  const p = currentProfile(), d = getState();
  if (!p) { location.replace('#/'); return; }
  const stars = totalStars(d, p.id), whole = Math.floor(stars), news = finkNews(p), has = (x) => news.some((n) => n.fresh && n.html.includes(x));
  // href leer = gerade nicht dran, nur Ankündigung
  const tile = (href, name, sub, fresh) => `<${href ? `a href="${href}"` : 'div'} class="card fk-tile${href ? '' : ' off'}"><span class="card-title">${name}${fresh ? ' <span class="alb-dot">Neu</span>' : ''}</span><span class="card-meta">${sub}</span></${href ? 'a' : 'div'}>`;
  const goal = nextGoal(d, p), colors = featherColors(whole).length;
  app.innerHTML = `${tabHead('Mein Fink')}
    <main class="home fink">
      <div class="fink-big"><a href="#/album" aria-label="Fink anziehen">${finchSvg(230, 'happy', finchWear())}</a>
        <p class="lead"><b>${starWord(stars)}</b> · ${albumCount(p)} von ${ALBUM_ITEMS.length} Sachen im Album</p></div>
      ${news.filter((x) => x.fresh).map((x) => x.html).join('')}
      ${goal ? `<section class="td-card fk-goal"><span>${finchSvg(84, 'normal', { [goal.item.slot]: goal.item.id })}</span><div><h2>Als Nächstes: ${esc(goal.item.name)}</h2>
        <p>${esc(goal.item.text)}</p><span class="goal-bar"><i style="width:${goal.percent}%"></i></span><small>${esc(goal.progress)}</small></div></section>` : ''}
      <div class="fk-tiles">
        ${tile('#/album', 'Sammelalbum', 'Anziehen und sammeln', news.some((n) => n.fresh && n.html.includes('Neu im Fink-Album')))}
        ${tile('#/album?farben', 'Federfarben', colors ? `${colors} von ${FEATHERS.length}` : `ab ${FEATHERS[0].at} Sternen`, news.some((n) => n.fresh && n.html.includes('Federfarbe')))}
        ${tile('#/sterne', 'Deine Sterne', 'So bekommst du welche')}
        ${xmasSeason() ? tile('#/album', 'Weihnachtsbaum', 'bis zum 26. Dezember', news.some((n) => n.fresh && /Weihnachtsbaum|Winterwelt/.test(n.html))) : ''}
        ${silvesterSeason() ? tile('#/silvester', 'Feuerwerk', 'bis zum 6. Januar', has('#/silvester')) : tile(p.silvester ? '#/silvester' : '', 'Feuerwerk', 'wieder ab 27. Dezember')}
        ${reiseSeason() ? tile('#/reise', 'Große Reise', 'Kilometer und Postkarten', has('#/reise')) : tile(p.reise ? '#/reise' : '', 'Große Reise', 'ab 7. Januar')}
      </div>
    </main>`;
  if (earn && !storageProblem()) earnOnHome(p);
}

// Gehör mit dem Fink (seit 0.13.0): drei Übungsarten mit eigenen Stufen
function earHome(p, d) {
  if (!p) return '';
  // Schlagzeug: nur das Hör-Quiz – Nachspielen und Rhythmus-Echo brauchen ein Instrument mit Tönen
  const cards = EAR_TYPES.filter((t) => !isDrums() || t.id === 'quiz').map((t) => {
    const { level } = earState(p, t.id, earMax(t.id));
    return `<a class="card ex ear-card" href="#/gehoer/${t.id}">
        <span class="card-title">${t.icon} ${esc(t.title)}</span>
        <span class="card-meta">Stufe ${level} · ${esc(earLevelText(t.id, level))}</span>
        ${starsHtml(songResult(d, p.id, earSongId(t.id, level)).stars || 0)}
      </a>`;
  }).join('');
  return `<section>
      <h2>${finchSvg(30, 'sing')} Gehör mit dem Fink</h2>
      <div class="cards">${cards}</div>
    </section>
    <section>
      <h2>${finchSvg(30, 'happy')} Musikzeichen</h2>
      <div class="cards"><a class="card ex" href="#/zeichen"><span class="card-title">🎼 Zeichen verstehen</span><span class="card-meta">Laut und leise, Staccato, Akzent und Notenschlüssel</span></a>
        <a class="card ex" href="#/zeichen/quiz"><span class="card-title">❓ Zeichen-Quiz</span><span class="card-meta">Acht Fragen zum Sehen und Hören</span>${starsHtml(songResult(d, p.id, SIGN_QUIZ).stars || 0)}</a>
        <a class="card ex" href="#/dirigent"><span class="card-title">🪄 Der Dirigent</span><span class="card-meta">Schlagfiguren lernen und dem Taktstock folgen${conductStars(d, p.id) ? ` · ${starNum(conductStars(d, p.id))} von 18 ★` : ''}</span></a></div>
    </section>
    <section>
      <h2>${instIcon(choiceOf(p), 34)} ${aboutTitle()}</h2>
      <div class="cards"><a class="card ex" href="#/instrument"><span class="card-title">${isVoice() ? 'So entsteht der Ton' : 'Teile entdecken'}</span><span class="card-meta">Antippen und Suchspiel</span>${starsHtml(songResult(d, p.id, partsId()).stars || 0)}</a>
        <a class="card ex" href="#/instrument/bauen"><span class="card-title">${isVoice() ? 'Vorbereiten' : 'Zusammenbauen'}</span><span class="card-meta">Was kommt zuerst?</span></a>
        <a class="card ex" href="#/instrument/pflege"><span class="card-title">Pflege</span><span class="card-meta">${isVoice() ? 'Damit die Stimme gesund bleibt' : 'Was nach dem Üben und jede Woche dran ist'}</span></a></div>
    </section>`;
}

// Bassschlüssel im Editor (seit 0.67.0, docs/plan-bassschluessel-editor.md): Cello, Euphonium und Posaune im
// Bassschlüssel lesen klingend im Bassschlüssel und legen Stücke im Bassschlüssel an. Sichtbar: Bassschlüssel-Stücke
// nur für sie; Violinschlüssel-Stücke für alle außer dem Cello (Euphonium/Posaune sehen sie umgeschrieben wie die Lieder).
// Seit 0.88.0 dazu Stücke in F: nur beim Waldhorn, das auch die B-Stücke umgeschrieben sieht.
const isHorn = () => !!instrument.horn;
const pieceVisible = (x) => (x.clef === 'bass' ? readsBass() : trebleKind(x.clef) ? x.clef === instrument.piece : !isCello());

// Einstieg in den Noten-Editor (seit 0.108.0, Rückmeldung des Nutzers: war zu versteckt): Karte oben in „Lieder“, Kachel auf „Heute“
const lastPiece = (d) => d.pieces.filter(pieceVisible).sort((a, b) => String(b.updated || b.created || '').localeCompare(String(a.updated || a.created || '')))[0] || null;
const pieceName = (x) => String(x.title || '').trim() || 'Ohne Titel';
function editorEntry(d) {
  if (isDrums()) return '';
  const last = lastPiece(d), n = d.pieces.filter(pieceVisible).length;
  return `<div class="ed-entry"><b>✏️ Eigene Noten schreiben<small>${n ? `${n} ${n === 1 ? 'Stück' : 'Stücke'} bisher` : 'Aus dem Heft abtippen oder selbst etwas erfinden'}</small></b>
      <a class="btn" href="#/stueck/neu">＋ Neues Stück</a>
      ${last ? `<a class="btn" href="#/stueck/${esc(last.id)}">Weiter an „${esc(pieceName(last))}“</a>` : ''}
      ${n > 1 ? '<a class="btn" href="#/schreiben">Alle bearbeiten</a>' : ''}</div>`;
}
// Seite #/schreiben: eigene Stücke, das zuletzt bearbeitete zuerst; antippen öffnet den Editor (nicht das Üben)
function viewWrite() {
  const d = getState(), list = d.pieces.filter(pieceVisible).sort((a, b) => String(b.updated || b.created || '').localeCompare(String(a.updated || a.created || '')));
  if (isDrums()) { location.replace('#/lieder'); return; }
  app.innerHTML = `<header class="bar"><a class="back" href="#/">‹</a><h1 class="bar-title">Noten schreiben</h1></header>
    <main class="home">
      <section><div class="cards"><a class="card add-piece" href="#/stueck/neu"><span class="card-title">＋ Neues Stück</span><span class="card-meta">Noten mit der Klaviatur eingeben</span></a>
        <a class="card add-piece" href="#/import"><span class="card-title">🎼 Noten importieren</span><span class="card-meta">Aus Notenprogrammen, MIDI, Guitar Pro oder TAB als Text</span></a></div></section>
      ${list.length ? `<section><h2>Weiterschreiben</h2><div class="sg-rows">${list.map((x) => { const p = normalizePiece(x), n = p.notes.filter((q) => !isBar(q)).length;
    return `<a class="card sg-row" href="#/stueck/${esc(x.id)}"><span class="sg-text"><span class="card-title">${esc(pieceName(x))}</span><span class="card-meta">${n ? `${n} ${n === 1 ? 'Note' : 'Noten'}` : 'noch leer'} · ${esc(p.meter)}-Takt · ${esc(keyById(p.key).name)}</span></span><span aria-hidden="true">✏️</span></a>`; }).join('')}</div></section>` : ''}
      <p class="muted small">Die Stücke bleiben nur auf diesem Gerät und in der Sicherung.</p>
    </main>`;
}

// Eigene Stücke: Wege zum Anlegen (Bereich „Lieder“, Filter „Meine“)
// Akkordblätter (seit 0.93.0): eigene Blätter zum Begleiten mit der Gitarre, seit 0.103.0 auch am Klavier (jedes Profil)
const sheetCard = '<a class="card add-piece" href="#/akkordblatt"><span class="card-title">＋ Akkordblatt einfügen</span><span class="card-meta">Text mit Akkorden aus dem Internet oder ChordPro</span></a>';
const sheetList = (d) => sheetsOf(d).map((x) => ({ id: x.id, ...cleanSheet(x) })).sort((a, b) => a.title.localeCompare(b.title, 'de'));
const pianoSheets = (d) => `<h2>Deine Akkordblätter</h2><div class="sg-rows">${sheetList(d).map((x) => `<a class="card sg-row" href="#/klavier/ab-${esc(x.id)}"><span class="sg-text"><span class="card-title">${esc(x.title)}</span>
      <span class="card-meta">${x.meter}-Takt</span></span></a>`).join('')}</div><div class="cards cs-add">${sheetCard}</div>`;
function sheetsHtml(p, d, card) {
  if (!isGuitar()) return '';
  const list = sheetList(d);
  return `${list.length || card ? '<h2>Deine Akkordblätter</h2>' : ''}<div class="sg-rows">${list.map((x) => `<a class="card sg-row" href="#/begleiten/ab-${esc(x.id)}"><span class="sg-text"><span class="card-title">${esc(x.title)}</span>
      <span class="card-meta">${x.meter}-Takt${x.capo ? ` · Kapodaster ${x.capo}. Bund` : ''}</span></span>${p ? `<span class="sg-stars">${starsHtml(songResult(d, p.id, `${ACC_SONG_PREFIX}ab-${x.id}`).stars || 0)}</span>` : ''}</a>`).join('')}</div>${card ? `<div class="cards cs-add">${sheetCard}</div>` : ''}`;
}
const pieceTools = () => `<div class="cards">${isGuitar() ? sheetCard : ''}
      <a class="card add-piece" href="#/import"><span class="card-title">🎼 Noten importieren</span>
        <span class="card-meta">Aus Notenprogrammen, MIDI, Guitar Pro oder TAB als Text</span></a>
      <a class="card add-piece" href="#/teilen"><span class="card-title">📤 Teilen und einlesen</span>
        <span class="card-meta">Eigene Stücke als Datei weitergeben oder von anderen übernehmen</span></a></div>`;

// Neues Stück anlegen und gleich zur Eingabe
async function createPiece() {
  let created = null;
  // Schlüssel nach dem Instrument (seit 0.67.0); Cello: gezupft, solange der Lernpfad noch zupft (bis Stufe 5)
  const p = currentProfile();
  const fresh = newPiece();
  if (readsBass()) fresh.clef = 'bass';
  if (instrument.piece) fresh.clef = instrument.piece;
  if (isCello() && p && stageConfig(currentStage(p)).pizz) fresh.pizz = true;
  // Ein noch leeres, unbenanntes Stück weiterverwenden, statt immer neue leere anzulegen (seit 0.108.0)
  const blank = getState().pieces.find((x) => x.title === fresh.title && !(x.notes || []).length && (x.clef || '') === (fresh.clef || ''));
  if (blank) { location.replace(`#/stueck/${blank.id}`); return; }
  try { await mutate((d) => { created = addPiece(d, fresh); }); } catch (e) { location.replace('#/'); return; }
  location.replace(`#/stueck/${created.id}`);
}

// ---------- Lernpfad: eine Stufe mit Erklärung, Beispiel und Übungen ----------
async function viewStage(n) {
  const p = currentProfile();
  if (!p || !(n >= 1 && n <= MAX_STAGE)) { location.hash = '#/'; return; }
  const u = unlockedStage(p);
  // Eine freigeschaltete Stufe öffnen = an ihr üben (so wählt das Kind selbst)
  if (n <= u && n !== currentStage(p)) { try { await updateProfile({ stage: n }); } catch (e) { /* Banner zeigt den Grund */ } }
  const d = getState();
  const st = STAGES[n - 1];
  const locked = n > u;
  const done = stageProgress(d, p.id, n);
  const progress = locked ? '' : n < u ? '<p class="stage-done">✓ Diese Stufe hast du schon geschafft. Wiederholen schadet nie!</p>'
    : n >= MAX_STAGE ? '<p class="muted">Das ist die höchste Stufe – bald kommen weitere dazu.</p>'
    : `<p class="stage-progress">Nächste Stufe: ${Math.min(done, UNLOCK_RUNS)} von ${UNLOCK_RUNS} × „Vom Blatt“ mit mindestens 2 Sternen
        ${'<span class="pdot on">●</span>'.repeat(Math.min(done, UNLOCK_RUNS))}${'<span class="pdot">●</span>'.repeat(Math.max(0, UNLOCK_RUNS - done))}
        <br><span class="muted small">Zählt nur, wenn das Mikrofon zuhört. Neue Noten gibt es jedes Mal mit „🎲 Neue Noten“.</span></p>`;
  const cards = TYPES.map((t) => {
    const id = exerciseId(n, t.id);
    return `<a class="card ex" href="#/lied/${esc(id)}">
        <span class="card-title">${t.icon} ${esc(t.title)}</span>
        <span class="card-meta">${esc(t.text)}</span>
        ${starsHtml(songResult(d, p.id, id).stars || 0)}
      </a>`;
  }).join('');
  const pieces = locked ? [] : stagePieces(n);
  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">Stufe ${n}: ${esc(st.title)}</h1>
    </header>
    ${storageBanner()}
    <main class="settings stage">
      ${locked ? `<section class="panel"><p>🔒 Diese Stufe ist noch gesperrt. Sie wird frei, wenn du Stufe ${u} geschafft hast.</p>
        <p class="muted small">Für Eltern: Den Startwert stellt man unter „Heute“ oben rechts beim Instrument ein (Wer übt? → Profil ändern).</p></section>` : `
      <section class="panel explain">
        <div class="explain-head">${finchSvg(64, 'happy')}<h2>Neu in dieser Stufe</h2></div>
        ${stageExplain(st).map((t) => `<p>${esc(t)}</p>`).join('')}
        <div class="metro" id="metro" hidden></div>
        <div class="sheet example"><div id="notes"></div></div>
        <p><button class="demo" id="demo" type="button">🔊 Anhören</button></p>
        <p class="info hint">${esc(tapHint())}</p>
      </section>
      ${progress}
      <div class="cards">${cards}</div>
      ${pieces.length ? `<section class="stage-songs"><h2>🎵 Stücke auf dieser Stufe</h2>
        <p class="muted">${pieces.every((x) => x.neu) ? '' : 'Mit dem, was du bis hier gelernt hast, kannst du diese Stücke spielen.'}${pieces.some((x) => x.neu) ? ' Bei „neu“ kommt noch etwas dazu, das im Lernpfad nicht geübt wird. Auf der Übe-Seite steht, wie es geht.' : ''}</p>
        <div class="cards">${pieces.map((x) => `<a class="card" href="#/lied/${esc(x.id)}">
          <span class="card-title">${esc(x.title)}</span>
          <span class="card-meta">${esc(x.key)} · ${esc(timeSig(x.abc))}${newMark(x)}</span>
          ${orchTag(x.id)}
          ${starsHtml(songResult(d, p.id, x.id).stars || 0)}
        </a>`).join('')}</div></section>` : ''}`}
      <p><a class="btn" href="#/pfad">Alle Stufen im Lernpfad ›</a></p>
    </main>`;
  if (locked) return;
  const demoBtn = app.querySelector('#demo'), metroEl = app.querySelector('#metro');
  let stopMetro = null;
  cleanup.push(() => { if (stopMetro) stopMetro(); });
  player = createPlayer(app.querySelector('#notes'), stageExample(n), {
    onGrid(grid) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      metroEl.hidden = !grid;
      if (grid) stopMetro = startMetro(metroEl, grid, { keepRunning: true });
    },
    onState(s) {
      demoBtn.textContent = s === 'loading' ? '⏳ Lädt …' : s === 'play' ? '■ Stopp' : '🔊 Anhören';
      if (s !== 'play' && s !== 'loading') metroEl.hidden = true;
      else if (help) help.hide();
    },
  }, { transpose: instrument.transpose, beatMarks: loadSettings().beatMarks });
  if (!player) return;
  // Note antippen → Name und Griff (seit 0.19.0)
  const help = attachNoteHelp(app.querySelector('#notes'), player, {
    transpose: instrument.transpose, canTap: () => player.state !== 'play' && player.state !== 'loading' });
  cleanup.push(() => help.close());
  demoBtn.addEventListener('click', async () => {
    if (player.state === 'play' || player.state === 'loading') { player.stop(); return; }
    try { await player.startDemo(100); } catch (e) { demoBtn.textContent = '🔊 Anhören'; }
  });
}

// Instrument wählen (seit 0.38.0), je Profil. Seit 0.52.0 Kacheln mit Icon (inst-icons.js), seit 0.88.0 nach Gruppen und in zwei
// Schritten: erst das Instrument, darunter die Notenschrift, wenn es zwei gibt (notationsOf). Der gewählte Wert ('posaune:bass' …)
// steht in einem versteckten Feld mit der alten id, damit pickedInst() und die Formulare unverändert bleiben.
// wireInstPickers() nach jedem Aufbau.
const INST_SUB = { trompete: 'in B', fluegelhorn: 'in B', waldhorn: 'in F', tuba: 'in B', ventilposaune: 'Tastenposaune', klarinette: 'in B', oboe: 'in C', altsaxofon: 'in Es', tenorsaxofon: 'in B', jagdhorn: 'Fürst-Pless',
  gitarre: 'Konzertgitarre', western: 'Stahlsaiten', blockfloete: 'Sopran', gesang: 'mit Liedtext', schlagzeug: 'Trommel und Set' };
// Ein bis zwei Sätze zum gewählten Instrument
const INST_INFO = {
  fluegelhorn: 'Gleiche Noten, Griffe und Lernpfad wie die Trompete, mit weicherem Klang.',
  waldhorn: 'Für das Horn in F mit drei Ventilen, mit eigenen Griffen. Es passt zu Trompete, Orchester und Klavier, die Noten stehen dafür in F.',
  tenorhorn: 'Gleiche Griffe und gleicher Lernpfad wie bei Trompete, Bariton und Euphonium.',
  bariton: 'Gleiche Griffe und gleicher Lernpfad wie bei Trompete, Tenorhorn und Euphonium.',
  euphonium: 'Gleiche Griffe und gleicher Lernpfad wie bei Trompete, Tenorhorn und Bariton, mit drei Ventilen.',
  posaune: 'Unter den Noten stehen die Zugpositionen 1 bis 7.',
  ventilposaune: 'Posaune mit Ventilen statt Zug: Griffe wie bei der Trompete.',
  tuba: 'Für die Tuba in B mit drei Ventilen: Griffe wie bei der Trompete, zwei Oktaven tiefer.',
  jagdhorn: 'Ohne Ventile: eigener Lernpfad mit den Naturtönen und eigene Stücke statt der Lieder.',
  klarinette: 'Gleiche Noten wie die Trompete, mit Griffen für jede Note. Deutsches System oder Böhm lässt sich nach dem Anlegen unter „Wer übt?“ wählen.',
  oboe: 'Mit Griffen für jede Note. Der Lernpfad beginnt mit g\', a\' und b\'.',
  fagott: 'Mit Griffen für jede Note, Noten im Bassschlüssel. Der Lernpfad beginnt mit B, c, d, es und f.',
  querfloete: 'Mit Griffen für jede Note. Der Lernpfad beginnt mit b\', c\'\' und d\'\'. Passt zu Trompete, Orchester und Klavier.',
  altsaxofon: 'Mit Griffen für jede Note. Der Lernpfad beginnt mit g\', a\' und h\'.',
  tenorsaxofon: 'Mit Griffen für jede Note. Der Lernpfad beginnt mit h\', a\' und g\'.',
  blockfloete: 'Eigener Lernpfad ab h\', a\' und g\'. Barocke oder deutsche Griffe lassen sich nach dem Anlegen unter „Wer übt?“ wählen.',
  gitarre: 'Eigener Lernpfad, Melodien mit Griffbild und Akkorde zum Begleiten.',
  western: 'Wie die Konzertgitarre, aber mit Stahlsaiten, Plektrum und dem Begleiten vorneweg.',
  cello: 'Eigener Lernpfad im Bassschlüssel: zuerst gezupft, dann mit Bogen.',
  gesang: 'Liedtext unter den Noten, jede Oktave zählt.',
  schlagzeug: 'Eigener Lernpfad von der kleinen Trommel bis zum Rock-Beat.',
};
const instTile = (k, on, size, name, sub) => `<button type="button" class="inst-tile${on ? ' on' : ''}" role="radio" aria-checked="${on}" aria-label="${esc([name, sub].filter(Boolean).join(', '))}" data-choice="${esc(k)}">
    ${instIcon(k || choiceOf(currentProfile()), size)}<span class="inst-name">${esc(name).replace('Ventilp', 'Ventil&shy;p').replace('Tenors', 'Tenor&shy;s')}</span>${sub ? `<span class="inst-sub">${esc(sub)}</span>` : ''}</button>`;
/** Knöpfe für die Notenschrift zum gewählten Instrument (leer, wenn es nur eine gibt) */
const notesSeg = (sel) => { const list = notationsOf(sel); return !list.length ? '' : `<span class="inst-notes-lbl">Noten im</span><div class="seg" role="group" aria-label="Notenschrift">${list.map(([k, t]) =>
  `<button type="button" data-notes="${esc(k)}" class="${k === sel ? 'on' : ''}" aria-pressed="${k === sel}">${esc(t)}</button>`).join('')}</div>`; };
const instInfo = (sel) => { const i = choiceInst(sel); return [INST_INFO[baseOf(sel)], i.test ? 'Noch im Test: Rückmeldungen helfen, die Tonerkennung einzustellen.' : ''].filter(Boolean).join(' '); };
const instSelect = (id, sel) => `<div class="inst-pick" data-for="${id}" data-sel="${esc(sel)}">
    <div role="radiogroup" aria-label="Instrument">${INST_GROUPS.map(([title, ids]) => `<h4 class="inst-group">${title}</h4><div class="inst-row">${ids.map((k) => instTile(k, k === baseOf(sel), 56, choiceInst(k).short, INST_SUB[k])).join('')}</div>${ids.includes(baseOf(sel)) ? `<div class="inst-more"><div class="inst-notes">${notesSeg(sel)}</div><p class="inst-info muted">${esc(instInfo(sel))}</p></div>` : ''}`).join('')}</div></div><input type="hidden" id="${id}" value="${esc(sel)}">`;
/** Kleine Auswahl (Duett-Partner, Klavier): first = Kachel davor ([Wert, Name]), skip = dieses Instrument weglassen */
const instSelectSmall = (attrs, sel, choices, first = null, skip = '') => `<div class="inst-pick small" ${attrs} data-sel="${esc(sel)}"><div class="inst-row">${first ? instTile(first[0], sel === first[0], 30, first[1]) : ''}${
  INST_GROUPS.reduce((a, [, ids]) => a.concat(ids), []).filter((k) => choices.includes(k) && k !== skip).map((k) => instTile(k, !!sel && k === baseOf(sel), 30, choiceInst(k).short)).join('')}</div><div class="inst-notes">${sel ? notesSeg(sel) : ''}</div></div>`;
/** Auswahl bedienbar machen; onPick(wert) optional (sonst nur das versteckte Feld setzen) */
function wireInstPickers(root, onPick) {
  root.querySelectorAll('.inst-pick').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('.inst-tile'), n = e.target.closest('[data-notes]');
    if (!b && !n) return;
    // dasselbe Instrument noch einmal angetippt: gewählte Notenschrift behalten
    const v = n ? n.dataset.notes : b.dataset.choice && b.dataset.choice === baseOf(g.dataset.sel) ? g.dataset.sel : b.dataset.choice;
    if (onPick && onPick(v, g) === false) return;
    g.dataset.sel = v;
    g.querySelectorAll('.inst-tile').forEach((t) => { const on = t.dataset.choice === baseOf(v); t.classList.toggle('on', on); t.setAttribute('aria-checked', String(on)); });
    g.querySelector('.inst-notes').innerHTML = v ? notesSeg(v) : '';
    const more = g.querySelector('.inst-more');   // Notenschrift und Text direkt unter die Gruppe des gewählten Instruments
    if (more) { more.querySelector('.inst-info').textContent = instInfo(v); if (b) b.closest('.inst-row').after(more); }
    const input = root.querySelector(`#${g.dataset.for}`);
    if (input) input.value = v;
  }));
}
// Kurzer Name mit Notenschrift, wenn es nicht die übliche ist: „Posaune (Bassschlüssel)“
// Mit Stimmung und Notenschrift, damit es eindeutig ist (seit 0.89.0): „Euphonium in C · Bassschlüssel“, „Waldhorn in F“
const choiceTuned = (c) => {
  const i = choiceInst(c), name = i.name.replace(/ in (?=[BCF]\b)/, ' in\u00a0').replace(/ \((.+)\)$/, ' · $1');
  return !notationsOf(c).length || /schlüssel/.test(name) ? name : `${name} · ${i.clef === 'bass' ? 'Bassschlüssel' : 'Violinschlüssel'}`;
};
const pickedInst = (el) => (el && choiceInst(el.value) ? el.value : 'trompete');
// Neue Profile mit Instrumenten im Test beginnen auf „locker“
const newProfileLevel = (choice, level) => (choiceInst(choice).test ? 'locker' : level);

// ---------- Begrüßung: erstes Profil anlegen ----------
function viewWelcome() {
  app.innerHTML = `
    <main class="welcome">
      ${finchSvg(140, 'happy')}
      <h1>Willkommen bei Notenfink!</h1>
      <p class="lead">Wie heißt du?</p>
      ${storageBanner()}
      <form id="new" class="new-profile">
        <input id="name" type="text" maxlength="40" autocomplete="off" placeholder="Dein Name" aria-label="Name" required>
        ${instSelect('inst', 'trompete')}
        <button class="play" type="submit">Los geht's</button>
      </form>
      <p class="muted small">Der Name bleibt nur auf diesem Gerät. Weitere Kinder lassen sich später im Bereich „Heute“ oben rechts beim Instrument dazunehmen.</p>
    </main>`;
  const form = app.querySelector('#new');
  wireInstPickers(app);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = app.querySelector('#name').value.trim();
    if (!name) return;
    const s = loadSettings(), instId = pickedInst(app.querySelector('#inst'));
    try {
      let created = null;
      await mutate((d) => { created = addProfile(d, { name, level: newProfileLevel(instId, s.level), a4: s.a4, ...choiceFields(instId) }); });
      saveSettings({ profileId: created.id });
      location.hash = '#/';
      route();
    } catch (err) { form.insertAdjacentHTML('afterend', storageBanner() || '<p class="note-msg">Speichern hat nicht geklappt. Bitte noch einmal versuchen.</p>'); }
  });
}

// ---------- Wer übt? (Profile, Wochenauswertung) ----------
// Minuten je Tag dieser Woche als kleine Säulen (für die Eltern)
const shortDay = (k) => `${Number(k.slice(8, 10))}.${Number(k.slice(5, 7))}.`;
const WEEKDAY = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
function weekDays(w) {
  const max = Math.max(20, ...w.perDay.map((x) => x.minutes));
  const today = dayKey();
  return `<div class="week-days" aria-label="Minuten je Tag">${w.perDay.map((x, i) => `
    <div class="${x.day === today ? 'today' : ''}${x.day > today ? ' later' : ''}"><span class="wd-num">${x.minutes || ''}</span>
      <span class="wd-bar"><i style="height:${Math.round(100 * x.minutes / max)}%"></i></span><span class="wd-name">${WEEKDAY[i]}</span></div>`).join('')}</div>`;
}

function viewProfiles() {
  const d = getState();
  const cur = currentProfile();
  const cards = d.profiles.map((p) => {
    const st = streak(d, p.id);
    return `<button class="card profile${cur && p.id === cur.id ? ' current' : ''}" data-pick="${esc(p.id)}" type="button">
      <span class="card-title">${instIcon(choiceOf(p), 36)} ${esc(p.name)}</span>
      <span class="card-meta">${esc(choiceTuned(choiceOf(p)))} · ⭐ ${starNum(totalStars(d, p.id))} · 🗓 ${st.days} ${st.days === 1 ? 'Tag' : 'Tage'} in Folge</span>
    </button>`;
  }).join('');
  const w = cur ? weekSummary(d, cur.id) : null;
  const goal = weekGoal(cur);
  const hasGoal = !!(goal.minutes || goal.days);
  // Die vier Wochen davor, gemessen am jetzigen Ziel
  const pastWeeks = cur ? [1, 2, 3, 4].map((k) => {
    const t = new Date(); t.setDate(t.getDate() - 7 * k);
    const g = goalProgress(d, cur, t), x = g ? g.w : weekSummary(d, cur.id, t);
    return `<li><span>${shortDay(x.from)} – ${shortDay(x.to)}</span><span>${x.minutes} Min. · ${x.days} ${x.days === 1 ? 'Tag' : 'Tage'}</span>
      ${hasGoal ? `<span class="${g.done ? 'goal-ok' : 'muted'}">${g.done ? '✓ Ziel' : '–'}</span>` : ''}</li>`;
  }).join('') : '';
  const weekSongs = w ? Object.entries(w.songs).sort((a, b) => b[1] - a[1])
    .map(([id, n]) => `${esc(titleOf(id))} (${n}×)`).join(', ') : '';
  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Wer übt?</h1>
    </header>
    ${storageBanner()}
    <main class="settings">
      <div class="cards">${cards}</div>
      <section class="panel">
        <h2>Neues Profil</h2>
        <form id="new" class="new-profile">
          <input id="name" type="text" maxlength="40" autocomplete="off" placeholder="Name" aria-label="Name" required>
          ${instSelect('inst', 'trompete')}
          <button class="btn" type="submit">Anlegen</button>
        </form>
      </section>
      ${cur ? `<section class="panel">
        <h2>Diese Woche: ${esc(cur.name)}</h2>
        <p class="muted">Seit Montag (${esc(fmtDate(w.from))}) – für die Eltern.</p>
        <div class="week">
          <div><b>${w.days}</b><span>Tage geübt</span></div>
          <div><b>${w.minutes}</b><span>Minuten</span></div>
          <div><b>${w.runs}</b><span>Durchgänge</span></div>
        </div>
        ${weekDays(w)}
        ${weekSongs ? `<p>Geübt: ${weekSongs}</p>` : '<p class="muted">Diese Woche noch nichts geübt.</p>'}
        <h3>Wochenziel</h3>
        <p class="muted">${esc(cur.name)} sieht im Bereich „Heute“, wie weit es schon ist. Ein Teil auf „aus“ zählt nicht mit.</p>
        <form id="goal-form" class="new-profile goal-form">
          <select id="goal-min" aria-label="Minuten pro Woche">${GOAL_MINUTES.map((m) => `<option value="${m}"${m === goal.minutes ? ' selected' : ''}>${m ? `${m} Minuten pro Woche` : 'Minuten: aus'}</option>`).join('')}</select>
          <select id="goal-days" aria-label="Tage pro Woche">${GOAL_DAYS.map((n) => `<option value="${n}"${n === goal.days ? ' selected' : ''}>${n ? `an ${n} Tagen pro Woche` : 'Tage: aus'}</option>`).join('')}</select>
          <button class="btn" type="submit">Ziel speichern</button>
        </form>
        <h3>Letzte Wochen</h3>
        <ul class="past-weeks">${pastWeeks}</ul>
        <p><a class="btn" href="#/bericht">📄 Bericht für die Lehrkraft</a></p>
      </section>
      <section class="panel">
        <h2>Profil ändern</h2>
        <form id="rename" class="new-profile">
          <input id="rename-name" type="text" maxlength="40" value="${esc(cur.name)}" aria-label="Neuer Name" required>
          <button class="btn" type="submit">Umbenennen</button>
        </form>
        <h3>Instrument</h3>
        <p class="muted">Sterne und Verlauf bleiben beim Wechseln erhalten.</p>
        <form id="inst-form" class="new-profile">
          ${instSelect('inst-sel', choiceOf(cur))}
          <button class="btn" type="submit">Übernehmen</button>
        </form>
        ${choiceOf(cur) === 'blockfloete' ? `<h3>Griffweise der Blockflöte</h3>
        <p class="muted">Der Unterschied ist vor allem das f. Oft steht hinten an der Flöte ein B (barock) oder G (deutsch).
          Sonst hilft ein Vergleich der Löcher: Ist das vierte Loch von oben kleiner als das fünfte, ist sie barock – ist das fünfte kleiner, deutsch.</p>
        <div class="seg" role="group" aria-label="Griffweise">${[['', 'Barock'], ['deutsch', 'Deutsch']].map(([v, t]) => `<button type="button" data-fingers="${v}" class="${(cur.fingers === 'deutsch') === !!v ? 'on' : ''}" aria-pressed="${(cur.fingers === 'deutsch') === !!v}">${t}</button>`).join('')}</div>` : ''}
        ${choiceOf(cur) === 'klarinette' ? `<h3>Griffsystem der Klarinette</h3>
        <p class="muted">In Deutschland und Österreich spielen viele das deutsche System, sonst ist Böhm üblich. Ein Zeichen: Böhm hat rechts unten vier Klappen für den kleinen Finger, das deutsche System nur zwei. Im Zweifel die Lehrkraft fragen.</p>
        <div class="seg" role="group" aria-label="Griffsystem">${[['', 'Deutsch'], ['boehm', 'Böhm']].map(([v, t]) => `<button type="button" data-fingers="${v}" class="${(cur.fingers === 'boehm') === !!v ? 'on' : ''}" aria-pressed="${(cur.fingers === 'boehm') === !!v}">${t}</button>`).join('')}</div>` : ''}
        ${isDrums() ? `<h3>Trommel-Stufe</h3>
        <p class="muted">Startwert: die Stufe, an der ${esc(cur.name)} gerade steht. Alles darunter gilt als geschafft, höhere Stufen schaltet die App frei.</p>
        <form id="drum-form" class="new-profile">
          <select id="drum-sel" aria-label="Trommel-Stufe">${DRUM_STAGES.map((st, k) => `<option value="${k + 1}"${k + 1 === drumState(cur).unlocked ? ' selected' : ''}>Stufe ${k + 1}: ${esc(st.title)}</option>`).join('')}</select>
          <button class="btn" type="submit">Übernehmen</button>
        </form>` : `<h3>Lernstufe für die Übungen</h3>
        <p class="muted">Startwert: die Stufe, an der ${esc(cur.name)} gerade steht. Alles darunter gilt als geschafft.
          Höhere Stufen schaltet die App danach selbst frei. Jetzt freigeschaltet: bis Stufe ${unlockedStage(cur)}.</p>
        <form id="stage-form" class="new-profile">
          <select id="stage-sel" aria-label="Lernstufe">${STAGES.map((st, k) => `<option value="${k + 1}"${k + 1 === unlockedStage(cur) ? ' selected' : ''}>Stufe ${k + 1}: ${esc(st.title)}</option>`).join('')}</select>
          <button class="btn" type="submit">Übernehmen</button>
        </form>`}
        <h3>Aussehen</h3>
        <p class="muted">Gilt nur für ${esc(cur.name)}. Die Noten bleiben immer schwarz auf weiß.</p>
        <div class="looks">${LOOKS.map((l) => `<button class="look-pick${cur.look === l || (!LOOKS.includes(cur.look) && l === 'verspielt') ? ' on' : ''}" data-look="${l}" type="button">
          <span class="swatch">${LOOK_INFO[l].colors.map((c) => `<span style="background:${c}"></span>`).join('')}</span>
          ${esc(LOOK_INFO[l].name)}<span class="muted small">${esc(LOOK_INFO[l].text)}</span></button>`).join('')}</div>
        <p><button class="btn danger" id="delete" type="button">Profil „${esc(cur.name)}“ löschen …</button></p>
      </section>` : ''}
    </main>`;

  wireInstPickers(app);
  app.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    saveSettings({ profileId: b.dataset.pick });
    location.hash = '#/';
  }));
  app.querySelector('#new').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = app.querySelector('#name').value.trim();
    if (!name) return;
    const s = loadSettings(), instId = pickedInst(app.querySelector('#inst'));
    let created = null;
    try { await mutate((dd) => { created = addProfile(dd, { name, level: newProfileLevel(instId, s.level), a4: s.a4, ...choiceFields(instId) }); }); } catch (err) { route(); return; }
    saveSettings({ profileId: created.id });
    location.hash = '#/';
  });
  if (!cur) return;
  app.querySelector('#rename').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = app.querySelector('#rename-name').value.trim();
    if (!name) return;
    try { await updateProfile({ name: name.slice(0, 40) }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  });
  app.querySelector('#goal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const minutes = Number(app.querySelector('#goal-min').value), days = Number(app.querySelector('#goal-days').value);
    if (!GOAL_MINUTES.includes(minutes) || !GOAL_DAYS.includes(days)) return;
    try { await updateProfile({ goal: { minutes, days } }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  });
  app.querySelector('#inst-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = pickedInst(app.querySelector('#inst-sel'));
    try { await updateProfile(choiceFields(v)); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  });
  app.querySelectorAll('[data-fingers]').forEach((b) => b.addEventListener('click', async () => {   // Griffweise (seit 0.71.0)
    try { await updateProfile({ fingers: b.dataset.fingers }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  }));
  app.querySelectorAll('.look-pick').forEach((b) => b.addEventListener('click', async () => {
    try { await updateProfile({ look: b.dataset.look }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  }));
  if (app.querySelector('#drum-form')) app.querySelector('#drum-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Number(app.querySelector('#drum-sel').value);
    if (!(v >= 1 && v <= DRUM_STAGES.length)) return;
    try { await updateProfile({ drums: { ...(cur.drums || {}), stage: v, unlocked: v } }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  });
  if (app.querySelector('#stage-form')) app.querySelector('#stage-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Number(app.querySelector('#stage-sel').value);
    if (!(v >= 1 && v <= MAX_STAGE)) return;
    try { await updateProfile({ stage: v, unlocked: v }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  });
  // Löschen nur nach Rückfrage: Sterne und Übe-Verlauf dieses Profils sind danach weg (außer in einer Sicherung)
  app.querySelector('#delete').addEventListener('click', async () => {
    if (!confirm(`Profil „${cur.name}“ wirklich löschen?\n\nAlle Sterne und der Übe-Verlauf von ${cur.name} werden auf diesem Gerät gelöscht. Zurückholen geht nur aus einer Sicherung, die vorher gespeichert wurde.`)) return;
    try {
      await mutate((dd) => {
        dd.profiles = dd.profiles.filter((p) => p.id !== cur.id);
        delete dd.results[cur.id];
        dd.log = dd.log.filter((x) => x.p !== cur.id);
      });
    } catch (err) { /* Banner zeigt den Grund */ }
    const next = getState().profiles[0];
    saveSettings({ profileId: next ? next.id : null });
    route();
  });
}

const timeSig = (abc) => {
  const m = /^M:\s*(\S+)/m.exec(abc);
  const v = m ? m[1] : '4/4';
  return (v === 'C|' ? '2/2' : v === 'C' ? '4/4' : v) + '-Takt';
};

// Tempo-Anzeige im Schlag der Taktart: ♩ (Viertel), ♩. (punktierte Viertel bei 6/8), Halbe (2/2)
const beatLabel = (len) => (len === 1.5 ? '♩.' : len === 2 ? 'Halbe' : len === 0.5 ? '♪' : '♩');

// Hinweis im Ergebnis, wenn das Kind im Schnitt deutlich hinter (oder vor) dem Ball lag (seit 0.14.0).
// Auf „locker“ läuft die Bewertung mit – so erfährt das Kind trotzdem, dass es auf den Ball achten soll.
const LAG_TIP_MS = 150;
// Ergebnis-Zeile: „40 von 46 Noten richtig · 3 fast richtig (zählen mit)“ (fast richtig seit 0.62.0)
function scoreHtml(r) {
  const strict = r.okStrict == null ? r.ok : r.okStrict;
  if (!r.near) return `<b>${starNum(strict)} von ${r.total}</b> Noten richtig`;
  return `<b>${strict} von ${r.total}</b> Noten richtig · <span class="near-txt">${r.near} fast richtig</span>
    <span class="muted">(${r.nearWeight >= 1 ? 'zählen mit' : 'zählen halb'})</span>`;
}

function lagTip(lagMs, percent) {
  if (lagMs == null || Math.abs(lagMs) < LAG_TIP_MS) return '';
  const sec = (Math.round(Math.abs(lagMs) / 100) / 10).toFixed(1).replace('.', ',');
  const text = lagMs > 0
    ? `Du warst im Schnitt ${sec} s hinter dem Ball – achte auf den Ball${percent > TEMPO_MIN ? ' oder stell das Tempo langsamer' : ''}.`
    : `Du warst im Schnitt ${sec} s vor dem Ball – warte auf den Ball.`;
  return `<span class="lag-tip">${text}</span>`;
}

// Erste Note eines ABC (notierte Tonhöhe) oder null
function firstPitch(abc) {
  try {
    const tune = window.ABCJS.parseOnly(abc)[0];
    tune.setUpAudio({ chordsOff: true });
    for (const l of tune.lines) for (const e of (l.staff ? l.staff[0].voices[0] : [])) if (e.midiPitches && e.midiPitches.length) return e.midiPitches[0].pitch;
  } catch (e) { /* kein Ton */ }
  return null;
}

// ---------- Üben ----------
let optsKeep = null;   // { y } = Blatt „Einstellen“ beim nächsten Aufbau der Übe-Seite wieder öffnen (Rollstelle)
function viewSong(id) {
  // Alte Links auf die einstimmige Fassung öffnen Stimme A (seit 0.65.0)
  if (canonId(id) !== id) { const q = location.hash.split('?')[1]; location.replace(`#/lied/${encodeURIComponent(canonId(id))}${q != null ? `?${q}` : ''}`); return; }
  const oldId = oldIdOf(id);
  const base = songFor(id);
  if (!base) { location.hash = '#/'; return; }
  if (base.empty) { location.replace(`#/stueck/${base.own}`); return; }
  // Stelle üben (seit 0.23.0): #/lied/<id>?stelle=3-5 = nur Takt 3 bis 5, in Schleife mit Tempo-Treppe
  const sm = /(?:^|&)stelle=(\d+)-(\d+)/.exec(location.hash.split('?')[1] || '');
  const part = sm ? excerptAbc(base.abc, Number(sm[1]) - 1, Number(sm[2]) - 1) : null;
  const loop = part ? { a: Number(sm[1]), b: Number(sm[2]) } : null;
  const bmap = loop ? measureMap(base.abc) : null;
  // Mit Orchester (seit 0.75.0, js/orchestra.js): Das Kind ist Solist (Stimme A), angezeigt wird nur seine Stimme mit den
  // Pausentakten des Vorspiels. Mit 🎧 hört die App zu (Sterne), ohne spielt das Orchester über den Lautsprecher ohne Bewertung.
  const orchId = orchIdOf(id);   // seit 0.80.0 auch bei den Liedern für Cello, Gitarre und Blockflöte (ohne zweite Stimme)
  const orchOk = orchId ? orchestraFor(orchId) : null;
  const orchFrom = orchOk ? orchSource(id) : null;
  const orchKey = base.duet ? base.duet.id : id;   // Übe-Art merken: bei Duetten je Stück, sonst je Lied
  const orch = !loop && orchOk && duetModeOf.get(orchKey) === 'orchester' ? orchOk : null;
  const song = orch ? { ...base, abc: introAbc(base.abc, orch, isGuitar() && loadSettings().guitarTab) } : loop ? { ...base, abc: part, words: excerptWords(base.words, bmap, loop.a - 1, loop.b - 1), title: `${base.title} · ${barLabel(bmap, loop.a - 1)}${loop.b > loop.a ? ` bis ${barLabel(bmap, loop.b - 1).replace('Takt ', '')}` : ''}` } : base;
  const simQ = simMode() ? `&sim${simMode() === 'ok' ? '' : `=${simMode()}`}` : '';
  const ex = song.exercise || null;   // erzeugte Übung: { stage, type, tip }
  // Zweistimmig (seit 0.39.0): „Allein“ = nur die eigene Stimme, wie jedes Lied (Zuhören, Sterne, Stelle üben …).
  // „Mitspielen“ und „Zusammen“ zeigen beide Stimmen, ohne Zuhören und ohne Sterne (nur Übe-Zeit).
  // Mitspielen ist die bewusste Ausnahme von Regel 2: Die App klingt, während das Kind spielt (Nutzer-Entscheidung 18.12.2026).
  const duet = song.duet || null;
  // Bass-Stimme (Stimme C, seit 0.66.0 „Bass“): Cello, Euphonium und Posaune im Bassschlüssel spielen sie (bassPlay),
  // alle anderen sehen und hören sie nur (bassView: kein Los, keine Übe-Arten)
  const bassVoice = !!duet && duet.voice === 'C';
  const bassPlay = bassVoice && playsBass();
  const bassView = bassVoice && !bassPlay;
  const dmode = duet ? (loop || bassView ? 'allein' : (duetModeOf.get(duet.id) === 'orchester' && !orch ? '' : duetModeOf.get(duet.id)) || 'allein') : null;
  // Kopfhörer-Modus (seit 0.56.0): „Mitspielen“ mit 🎧 = die anderen Stimmen im Kopfhörer, angezeigt und bewertet
  // wird nur die eigene Stimme (wie „Allein“, mit Sternen). withOthers = andere Stimmen spielen mit (Partner, Trio).
  const withOthers = dmode === 'mit' || dmode === 'zusammen';
  const phonesMit = dmode === 'mit' && loadSettings().phones;
  const both = withOthers && !phonesMit;   // beide Stimmen werden angezeigt
  const orchLoud = !!orch && !loadSettings().phones;   // Orchester über den Lautsprecher: keine Bewertung, nur Aufnahme
  const unheard = both || orchLoud;   // Durchgang ohne Zuhören
  const info = shownInfo(song);
  // Töne, die im Lernpfad nicht vorkommen (seit 0.81.0): vor dem Üben sagen, wie sie gehen
  const fresh = ex || song.own || id.startsWith('pt-') || (duet && duet.voice === 'C' && !isCello()) ? [] : newTones(songFor(id));
  const freshTip = fresh.length && fresh.length <= 4 ? `<p class="ex-tip">✨ <b>Neu in diesem Stück:</b> ${fresh.map((t) => `${esc(t.name)}${t.grip ? ` (${esc(t.grip)})` : ''}`).join(', ')}. Übe ${fresh.length === 1 ? 'diesen Ton' : 'diese Töne'} zuerst einzeln.</p>` : '';
  // Eigene Stücke im Bassschlüssel (seit 0.67.0) stehen klingend: Klavier-Begleitung ohne Verschiebung
  const songTr = songTranspose(song);   // Tonart/Vorzeichen/Tonumfang so, wie die Noten angezeigt werden (Euphonium: klingend)
  const celloVoice = bassPlay;   // spielt den Bass, A und B kommen von der App (Cello seit 0.49.0, Euphonium/Posaune seit 0.66.0)
  const other = duet ? (bassVoice ? 'A' : otherVoice(duet.voice)) : null;
  // Zwei Instrumente im Duett (seit 0.47.0, Wunsch des Nutzers 18.12.2026: Trompete + Euphonium auf einem iPad):
  // Bei „Mitspielen“ und „Zusammen“ steht die andere Stimme in der Schreibweise und im Klang des Partners
  // (z. B. Trompete im Violinschlüssel in B über dem Euphonium im Bassschlüssel). Gemerkt je eigenem Instrument.
  const myChoice = choiceOf(currentProfile());
  const canPair = !!duet && !duet.natural && !isCello() && !ownKeys() && !bassVoice;
  const partner = canPair && withOthers ? loadSettings().duetPartner[myChoice] || '' : '';
  const partnerInst = !!partner && partner !== myChoice ? choiceInst(partner) : null;
  // Trio mit Bass (seit 0.49.0): wer den Bass spielt immer, sonst mit dem Schalter „+ Bass“ (Gerät, duetCello)
  const trio = withOthers && !!duet && !!duet.bass && (celloVoice || loadSettings().duetCello);
  const mixedAcc = !!partnerInst || trio;   // Klang/Schreibweise je Stimme aus pairAbc
  const mixed = both && mixedAcc;            // … und so angezeigt
  // Instrumente je Stimme: Cello-Profil liest A und B wie im Stück (B-Noten, Trompete und Klarinette);
  // sonst eigene Stimme = eigenes Instrument, andere = Partner (oder wie ich). Klang ohne Partner wie bisher je Stück.
  const pairInst = !mixedAcc ? null : celloVoice ? { A: choiceInst('trompete'), B: choiceInst('klarinette') }
    : { [duet.voice]: instrument, [other]: partnerInst || instrument };
  const pairPrograms = mixedAcc && !partnerInst ? duet.programs : null;
  // nur bei Duetten (bis 0.52.0 auch ohne Duett ausgewertet → Absturz beim Öffnen jedes Lieds ohne zweite Stimme)
  const others = !duet ? '' : celloVoice ? `Stimme A (${esc(duet.sounds.A)}) und Stimme B (${esc(duet.sounds.B)})`
    : `Stimme ${other} (klingt wie ${partnerInst ? esc(partnerInst.short) : esc(duet.sounds[other])})${trio ? ` und den ${bassName('Cello')}` : ''}`;
  const trioSet = !!duet && !!duet.bass && (celloVoice || loadSettings().duetCello);   // Bass dabei, falls mehrere spielen
  const playLabel = () => '▶ Los';
  const demoLabel = () => (orch ? '🔊 Alles anhören' : trio ? '🔊 Alle anhören' : both ? '🔊 Beide anhören' : '🔊 Vorspielen');
  const duetTip = !duet && !orch ? '' : orch
    ? `🎻 <b>Mit Orchester:</b> Du bist Solist! Zuerst spielt das Orchester ${orch.bars} Takte allein – zähle die Pausen mit dem Ball mit, dann kommst du.${orch.twice ? ' Das Stück kommt zweimal: erst mit kleinem, dann mit großem Orchester.' : ''} ${orchLoud ? 'Die App nimmt auf, bewertet aber nicht.' : 'Das Orchester spielt im Kopfhörer, die App hört dir zu – mit Farben und Sternen.'}`
    : phonesMit
    ? `🎧 <b>Mit der App, mit Kopfhörer:</b> Die App spielt ${others} in den Kopfhörer, du spielst Stimme ${duet.voice} – die App hört zu, mit Farben und Sternen wie bei „Allein“.`
    : dmode === 'mit'
    ? `🎶 <b>Mit der App:</b> Die App spielt ${others} über den Lautsprecher, du spielst Stimme ${duet.voice} dazu. Die App nimmt auf, bewertet aber nicht.`
    : dmode === 'zusammen'
      ? (trio ? `👫 <b>Zu dritt:</b> Für drei Spieler – Stimme A für ${esc(pairInst.A.short)} (oben), Stimme B für ${esc(pairInst.B.short)}, der Bass unten (${celloVoice ? esc(instrument.short) : 'Cello, Euphonium, Tuba oder Posaune'}), jede so notiert, wie ihr Instrument liest. Der Ball zählt ein und gibt den Takt vor, die App bleibt still und nimmt euch auf.`
        : mixed ? `👫 <b>Zu zweit:</b> Für zwei Spieler – Stimme A für ${esc(pairInst.A.short)} (oben), Stimme B für ${esc(pairInst.B.short)} (darunter), jede so notiert, wie ihr Instrument liest. Der Ball zählt ein und gibt den Takt vor, die App bleibt still und nimmt euch auf.`
        : '👫 <b>Zu zweit:</b> Für zwei Spieler – Stimme A oben, Stimme B darunter. Der Ball zählt ein und gibt den Takt vor, die App bleibt still und nimmt euch auf.')
      : bassView ? `🎻 <b>Bass:</b> Die dritte Stimme – der Grundton jedes Akkords, lange Töne. Sie steht klingend im Bassschlüssel und ist für Instrumente im Bassschlüssel gedacht: Cello, Euphonium, Tuba, Posaune. Hier kannst du sie dir ansehen und anhören; bei „Mit der App“ und „Zu zweit“ schaltest du sie mit „+ Bass“ dazu.`
      : `🎯 <b>Allein:</b> Nur ${bassVoice ? 'der Bass' : `Stimme ${duet.voice}`} (${esc(bassVoice ? 'lange Töne, der Grundton jedes Akkords' : duet.voiceText)}) – mit Zuhören und Sternen wie bei jedem Lied.`;
  const hasChords = !ex && hasChordSyms(both ? duet.abc : song.abc);
  const settings = loadSettings();
  const pr = prefs();
  const profile = currentProfile();
  // Stelle üben startet mit dem Tempo des Lieds, die Tempo-Treppe schreibt es aber nicht zurück
  // (eine geschaffte Stelle bei 100 % heißt nicht, dass das ganze Lied so schnell geht)
  const pid = profile ? profile.id : '';
  const startTempo = songTempo(pid, id, oldId ? songTempo(pid, oldId, TEMPO_START) : TEMPO_START);
  // Klarinette kennt nur Namen (seit 0.39.0): eine Griff-Einstellung vom Trompeten-Profil zeigt dort die Namen
  const shownMarks = settings.noteMarks && !hasGrips() ? 'name' : settings.noteMarks;
  // Was im Kopfhörer klingt (seit 0.56.0); bei „Zusammen“ (mehrere Spieler) gibt es keinen Kopfhörer-Modus
  // Nach dem Dirigenten (seit 0.103.0): schwankendes Tempo, deshalb nur ohne Begleitung, ohne Warte-Modus und ohne Taktwechsel
  const condOk = !withOthers && !bassView && !orch && !loop && !!FIGURES[meterBeats(song.abc).count] && !/\[M:|\nM:[\s\S]*\nM:/.test(song.abc);
  if (condOk && !condOf.has(id) && /(?:^|&)dirigent/.test(location.hash.split('?')[1] || '')) condOf.set(id, 'ruhig');
  const cond = () => (condOk && !waitOf.get(id) ? condOf.get(id) || '' : '');
  const phonesOn = (s) => !!s.phones && dmode !== 'zusammen' && !cond();
  // Lieder mit Akkorden: liegende Klavier-Akkorde im Kopfhörer (js/piano-accomp.js)
  const pianoOk = !phonesMit && !orch && !ex && hasChordSyms(song.abc);
  const phonesWhat = [orch ? 'Orchester' : phonesMit ? (celloVoice ? 'Stimme A und B' : trio ? `Stimme ${other} und Bass` : `Stimme ${other}`) : pianoOk ? 'Klavier-Akkorde' : '',
    settings.phonesClick ? 'Klick' : '', settings.phonesOwn ? 'deine Stimme leise' : ''].filter(Boolean).join(' · ') || 'noch nichts – Klick oder deine Stimme zuschalten';
  if (both || bassView || orch) tapOf.set(id, false);
  // Neue Übe-Seite (seit 0.82.0, docs/plan-bedienung.md): schmale Leiste, alle Schalter im Blatt „Einstellen“
  const shortTitle = duet ? song.title.replace(/ · (Stimme [AB]|Bass \([^)]*\))/, '') : song.title;
  const sw = (key, on, name, sub, hide) => switchHtml(key, on, name, sub, { hide });
  const keepOpts = optsKeep;   // Blatt nach einem Schalter offen lassen, der die Seite neu aufbaut
  optsKeep = null;

  app.innerHTML = `
    <div class="song-top" id="song-top">
      <div class="song-head">
        ${loop ? `<a class="back" href="#/lied/${esc(id)}${simQ ? `?${simQ.slice(1)}` : ''}" aria-label="Zurück zum ganzen Stück">‹ Ganzes Stück</a>`
          : ex ? `<a class="back" href="#/stufe/${ex.stage}" aria-label="Zurück zur Stufe">‹ Stufe ${ex.stage}</a>`
          : '<a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>'}
        <div><h1 class="bar-title">${esc(shortTitle)}</h1><p class="song-how" id="song-how"></p></div>
      </div>
      <div class="song-tools">
        <button class="play" id="play" type="button"${bassView ? ' hidden' : ''}>▶ Los</button>
        <div class="stepper" role="group" aria-label="Tempo">
          <button id="slower" type="button" aria-label="Langsamer">−</button>
          <span class="stepper-val" id="tempo-label" aria-live="polite"></span>
          <button id="faster" type="button" aria-label="Schneller">+</button>
        </div>
        <button class="demo" id="demo" type="button">${demoLabel()}</button>
        ${isVoice() && !bassView ? '<button class="chip" id="first-tone" type="button" title="Den ersten Ton hören, bevor du anfängst">🔔 Anfangston</button>' : ''}
        ${ex ? '<button class="chip" id="newnotes" type="button">🎲 Neue Noten</button>' : ''}
        <button class="chip" id="skip" type="button" hidden>Note auslassen ›</button>
        <button class="chip opts-btn" id="opts-open" type="button" aria-haspopup="dialog">Einstellen</button>
      </div>
      <div class="metro" id="metro" hidden></div>
      <div class="mic" id="mic" hidden></div>
      <p class="note-msg" id="msg" hidden></p>
    </div>
    <div class="opts-dim" id="opts-dim" hidden></div>
    <section class="opts" id="opts" role="dialog" aria-label="Einstellen" hidden>
      <div class="opts-head"><h2>Einstellen</h2><button class="chip" id="opts-close" type="button">Fertig</button></div>
      ${(duet && !loop && !bassView) || (orchOk && !loop) ? `<h3>Wie spielst du?</h3><div class="opt-grid">
        ${(duet ? DUET_MODES.concat(orchOk ? [ORCH_MODE] : []) : [{ id: 'allein', label: '🎯 Allein', sub: () => 'nur du, mit Sternen' }, ORCH_MODE]).map((m) => {
    const on = duet ? m.id === dmode : (m === ORCH_MODE) === !!orch;
    return `<button class="opt${on ? ' on' : ''}" type="button" data-dmode="${m.id}" aria-pressed="${on}">${typeof m.label === 'function' ? m.label(trioSet) : m.label}<small>${esc(m.sub(celloVoice ? 'A und B' : other, trioSet))}</small></button>`;
  }).join('')}
      </div>` : ''}
      ${duetTip && !loop && (withOthers || bassView || orch) ? `<p class="ex-tip">${duetTip}</p>` : ''}
      ${(dmode === 'mit' || orch) && !settings.phones ? `<div class="phones-nudge">
        <span>🎧 <b>Ohne Kopfhörer hört die App nicht zu</b> – keine Farben, keine Sterne. Mit Kabel-Kopfhörer spielt ${orch ? 'das Orchester' : `sie ${celloVoice ? 'Stimme A und B' : `Stimme ${other}`}`} in den Kopfhörer und gibt Sterne.</span>
        <button class="chip on" id="phones-nudge" type="button">🎧 Kopfhörer einschalten</button>
      </div>` : ''}
      ${duet && !loop ? `<h3>Welche Stimme?</h3><div class="opt-grid">
        ${(isCello() ? ['C'] : VOICES.concat(duet.bass ? ['C'] : [])).map((v) => `<a class="opt voice-pick${v === duet.voice ? ' on' : ''}" href="#/lied/${esc(duet.id)}-${v.toLowerCase()}${simQ ? `?${simQ.slice(1)}` : ''}" aria-current="${v === duet.voice}">${v === 'C' ? 'Bass' : v}<small>${v === 'A' ? 'Melodie' : v === 'B' ? 'zweite Stimme' : 'lange Töne'}</small></a>`).join('')}
      </div>
      <div class="duet-bar">
      ${canPair && withOthers && duet.bass ? `<button class="chip${trio ? ' on' : ''}" id="trio" type="button" aria-pressed="${trio}" title="Dritte Stimme dazu: den Bass (lange Töne, klingt wie ein Cello)">🎻 + Bass</button>` : ''}
      ${canPair && withOthers ? `<span class="duet-label" id="partner-lbl">Stimme ${other} für</span>
      ${instSelectSmall('id="partner" role="group" aria-labelledby="partner-lbl"', partner, PARTNER_CHOICES, ['', `${instrument.short} (wie ich)`], notationsOf(myChoice).length ? '' : myChoice)}` : ''}
      </div>` : ''}
      <h3>Tempo</h3>
      <div class="opts-tempo"><input id="tempo" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}" step="${TEMPO_STEP}" value="${startTempo}" aria-label="Tempo"><span id="tempo-long"></span></div>
      ${condOk ? `<h3>Dirigent</h3><div class="seg" id="cond" role="group" aria-label="Nach dem Dirigenten spielen">${CONDUCT_MODES.map(([k, n]) => `<button type="button" data-cond="${k}" class="${k === cond() ? 'on' : ''}" aria-pressed="${k === cond()}">${n}</button>`).join('')}</div>
      <p class="muted small cond-note">Der Fink dirigiert statt des Balls. Ruhig: Das Tempo schwankt ein wenig. Lebendig: deutlich schneller und langsamer, oft mit einer Fermate. Der Kopfhörer bleibt dabei still.</p>` : ''}
      <h3>Hilfen</h3>
      ${(ex && ex.type === 'ton' && !isKeyed()) || both || bassView ? '' : `<div class="opts-marks"><span id="marks-lbl">${markIcon()} Unter den Noten</span>
        <div class="seg" id="marks" role="group" aria-labelledby="marks-lbl">${markModes().map((m) => `<button type="button" data-marks="${m}" class="${m === (shownMarks || '') ? 'on' : ''}" aria-pressed="${m === (shownMarks || '')}">${m ? esc(markLabel(m)) : 'nichts'}</button>`).join('')}</div></div>`}
      <div class="sw-list">
        ${sw('wait', waitOf.get(id), '🐢 Warte-Modus', 'Es geht erst weiter, wenn der Ton stimmt', both || bassView || orch)}
        ${sw('tapmode', tapOf.get(id), '👆 Tippen', 'Nur den Rhythmus, mit dem Finger auf dem Bildschirm', both || bassView || orch)}
        ${hasChords ? sw('chords', settings.chords, isGuitar() ? '🎸 Akkorde' : '🎹 Akkorde', isGuitar() ? 'Über den Noten, antippen zeigt den Griff' : 'Über den Noten, fürs Klavier') : ''}
        ${base.words ? sw('words', settings.words, '💬 Liedtext', 'Silben unter den Noten') : ''}
        ${isGuitar() && !both ? sw('tab', settings.guitarTab, '🎼 Tabulatur', 'Saite und Bund unter den Noten') : ''}
        ${dmode === 'zusammen' || bassView ? '' : sw('phones', settings.phones, '🎧 Kopfhörer', 'Begleitung und Klick im Kopfhörer, die App hört dir zu')}
      </div>
      ${settings.phones && dmode !== 'zusammen' && !bassView ? `<div class="phones-bar" id="phones-bar">
        <span class="phones-what">Im Kopfhörer: ${esc(phonesWhat)}</span>
        <button class="chip${settings.phonesClick ? ' on' : ''}" id="ph-click" type="button" aria-pressed="${settings.phonesClick}">🥁 Klick</button>
        <button class="chip${settings.phonesOwn ? ' on' : ''}" id="ph-own" type="button" aria-pressed="${settings.phonesOwn}" title="Deine eigene Stimme leise als Hilfe – dann höchstens 2 Sterne">🎵 Meine Stimme leise</button>
        <div class="phones-vol">
          <span class="phones-vol-label">Lautstärke</span>
          <button class="step" id="ph-vol-down" type="button" aria-label="Leiser">−</button>
          <input id="ph-vol" type="range" min="10" max="100" step="10" value="${settings.phonesVol}" aria-label="Lautstärke im Kopfhörer">
          <button class="step" id="ph-vol-up" type="button" aria-label="Lauter">+</button>
          <b class="phones-vol-val" id="ph-vol-val">${settings.phonesVol} %</b>
        </div>
      </div>` : ''}
      <h3>Mehr</h3>
      <div class="opts-more">
        ${loop || both || bassView || orch ? '' : '<button class="chip" id="pick" type="button" title="Eine schwierige Stelle immer wieder üben">🔁 Stelle üben</button>'}
        ${profile && !loop && !bassView ? todoChip(isTodo(profile, id) || (!!oldId && isTodo(profile, oldId))) : ''}
        ${song.own ? `<a class="chip" href="#/stueck/${esc(song.own)}">✏️ Noten bearbeiten</a>` : ''}
        ${hasChords && !loop && !bassView ? `<a class="chip" href="#/klavier/${esc(encodeURIComponent(id))}">🎹 Am Klavier begleiten</a>` : ''}
        ${loop || ex || bassView ? '' : `<a class="chip" href="#/noten/${esc(encodeURIComponent(id))}">🖨 Drucken</a>`}
      </div>
      <div class="todo-note" id="todo-note" hidden></div>
    </section>
    <div class="song-tips">
      ${isGuitar() && hasChords && !loop && songById(id) ? `<div class="seg way-seg" role="group" aria-label="Wie spielst du das Lied?"><button type="button" id="way-strum" aria-pressed="false">🎸 Schlagen</button><button type="button" class="on" aria-pressed="true">🎵 Zupfen</button></div>` : ''}
      <p class="todo-show" id="todo-show" hidden></p>
      ${orch ? `<p class="ex-tip">${duetTip}</p>` : ''}
      ${ex ? `<p class="ex-tip">💡 ${esc(ex.tip)}</p>` : ''}
      ${loop ? `<p class="ex-tip">🔁 <b>Tempo-Treppe:</b> Die Stelle läuft immer wieder. Klappt ein Durchgang (fast alles grün), wird es ${LADDER_STEP} % schneller – bis zum Zieltempo. „■ Stopp“ hält an.</p>` : ''}
      ${isHorn() && duet && duet.voice === 'A' && !loop && !withOthers ? `<p class="ex-tip">📯 Liegt dir das zu hoch? Die zweite Stimme ist tiefer: <a href="#/lied/${esc(duet.id)}-b${simQ ? `?${simQ.slice(1)}` : ''}">Stimme B spielen</a></p>` : ''}
      ${loudTip(song.abc)}${artTip(song.arts)}
      ${freshTip}
    </div>
    <main class="sheet${both ? ` duet duet-own-${duet.index}${dmode === 'mit' ? ' duet-mit' : ''}` : ''}"><div id="notes"></div></main>
    <section class="panel recs" id="recs" hidden></section>
    <button class="tap-pad" id="tap-pad" type="button" ${tapOf.get(id) ? '' : 'hidden'}>👆 Hier tippen – und so lange halten, wie die Note dauert</button>
    ${hasChords && settings.chords && isGuitar() ? '<p class="info hint">🎸 Tippe einen Akkord über den Noten an – dann siehst du den Griff und hörst ihn.</p>' : hasChords && settings.chords ? `<p class="info hint">🎹 Die Akkorde stehen in der Tonart der Noten${mixed ? ' von Stimme A' : ''}. ${esc(pianoTransposeText(mixed ? pairInst.A : instrument))}${settings.listen ? ' Spielt das Klavier mit, hört das Mikrofon beide Instrumente – dann besser unter Einstellungen „Zuhören“ ausschalten.' : ''}</p>` : ''}
    ${mixed || bassView ? '' : `<p class="info hint">${esc(tapHint())}</p>`}
    <p class="info hint">Kein Ton beim Vorspielen? Am iPad die Stummschaltung ausschalten und lauter stellen.</p>
    <p class="info">${esc(info.key)} · Vorzeichen: ${esc(info.signs)} · Tonumfang ${esc(info.range)}
      · Zuhören: ${orchLoud ? 'aus (Orchester im Lautsprecher)' : both ? 'aus (zwei Stimmen)' : settings.listen ? `an (${esc(LEVELS[pr.level].name)})` : 'aus'}${simMode() ? ' · <b>Simulation</b>' : ''}<br>
      <span class="src">${esc(song.source)}</span></p>
    <div class="done" id="done" hidden>
      <div class="done-box">
        <div id="done-finch"></div>
        <p class="done-text" id="done-text">Geschafft!</p>
        <div id="done-stars"></div>
        <p class="done-detail" id="done-detail"></p>
        <p class="unlock" id="done-unlock" hidden></p>
        <div class="recs rec-done" id="done-rec" hidden></div>
        <div class="done-buttons">
          <button class="play" id="again" type="button">↺ Nochmal</button>
          ${ex ? '<button class="btn" id="again-new" type="button">🎲 Neue Noten</button>' : ''}
          ${ex ? `<a class="btn" href="#/stufe/${ex.stage}">Zur Stufe</a>` : lastTab === 'heute' ? '' : '<a class="btn" href="#/">Andere Lieder</a>'}
          ${lastTab === 'heute' ? '<a class="btn" href="#/">Zum Tagesplan</a>' : ''}
        </div>
        <p class="diag-row"><button class="linkish" id="diag" type="button" hidden>Messdaten speichern (für die Fehlersuche)</button></p>
      </div>
    </div>`;

  const $ = (s) => app.querySelector(s);
  const playBtn = $('#play'), tempo = $('#tempo'), label = $('#tempo-label'), done = $('#done');
  // Blatt „Einstellen“ (seit 0.82.0)
  const opts = $('#opts');
  const showOpts = (on, focus = true) => {
    if (opts.hidden === !on) return;
    opts.hidden = !on;
    $('#opts-dim').hidden = !on;
    if (focus) (on ? $('#opts-close') : $('#opts-open')).focus({ preventScroll: true });
  };
  const again = () => { optsKeep = { y: opts.scrollTop }; route(); };   // Seite neu aufbauen, Blatt bleibt offen
  $('#opts-open').addEventListener('click', () => showOpts(true));
  $('#opts-close').addEventListener('click', () => showOpts(false));
  $('#opts-dim').addEventListener('click', () => showOpts(false));
  const onEsc = (e) => { if (e.key === 'Escape') showOpts(false); };
  document.addEventListener('keydown', onEsc);
  app.querySelectorAll('.voice-pick').forEach((a) => a.addEventListener('click', () => { if (a.getAttribute('aria-current') !== 'true') optsKeep = { y: opts.scrollTop }; }));
  if (keepOpts) { showOpts(true, false); opts.scrollTop = keepOpts.y; }
  // Beim Spielen und Vorspielen bleiben nur Stopp, Ball und Noten (body.nf-playing)
  const setBusy = (on) => { document.body.classList.toggle('nf-playing', on); if (on) showOpts(false, false); };
  cleanup.push(() => { document.removeEventListener('keydown', onEsc); setBusy(false); });
  // Unter dem Titel: wie gerade geübt wird – alles, was die Bewertung ändert, muss hier stehen
  const showHow = () => {
    const free = !both && !bassView && !orch;
    $('#song-how').textContent = [
      orch ? 'Mit Orchester' : bassView ? 'Bass zum Ansehen und Anhören' : dmode === 'mit' ? 'Mit der App' : dmode === 'zusammen' ? (trio ? 'Zu dritt' : 'Zu zweit') : duet || orchOk ? 'Allein' : '',
      duet && !bassView && dmode !== 'zusammen' ? (bassVoice ? 'Bass' : `Stimme ${duet.voice}`) : '',
      free && waitOf.get(id) ? '🐢 Warte-Modus' : '', free && tapOf.get(id) ? '👆 Tippen' : '',
      cond() ? '🪄 Nach dem Dirigenten' : '', phonesOn(settings) && !bassView ? '🎧 Kopfhörer' : '',
      unheard ? 'ohne Bewertung' : !settings.listen && !bassView && !tapOf.get(id) ? 'Zuhören ist aus' : '',
    ].filter(Boolean).join(' · ') || `${info.key}`;
  };
  showHow();
  const msg = $('#msg'), metroEl = $('#metro');
  let result = null;
  let earned = null;          // { stars, best, record } nach dem Eintragen
  let unlockedNow = null;     // neu freigeschaltete Stufe (nur bei „Vom Blatt“)
  let cheerCards = [];        // Feier-Fenster (seit 0.68.0): erreichte Meilensteine, gezeigt sobald das Ergebnis sichtbar ist
  let stopMetro = null;
  let playStart = null;       // Beginn des laufenden Durchgangs (zum Zählen der Übe-Minuten)
  let expectResult = false;   // hört das Mikrofon in diesem Durchgang zu? Dann kommt am Ende ein Ergebnis
  let startTone = null;       // Gesang: Anfangston
  if ($('#way-strum')) $('#way-strum').addEventListener('click', () => { location.hash = `#/begleiten/${encodeURIComponent(id)}${simQ ? `?${simQ.slice(1)}` : ''}`; });
  let chordTapHide = null;    // Akkord antippen → Griffbild (Gitarre, js/chord-tap.js)
  let help = null;            // Note antippen → Name und Griff (js/notehelp.js, seit 0.19.0)
  let rec = null, recPending = null, newBest = false;   // Aufnahme des laufenden Durchgangs (seit 0.25.0)
  let recStartAt = null, runGrid = null;   // Gleichlauf mit der Begleitung beim Anhören (seit 0.61.0, js/mixdown.js)
  // Stelle des Musikbeginns in der Aufnahme (Uhren) und erster erkannter Ton laut Bewertung – siehe docs/plan-aufnahme-mix.md
  const recSync = (r) => {
    if (recStartAt == null || !runGrid || runGrid.beats || !r || !r.diag) return null;   // beats = Dirigent: schwankendes Tempo, keine Begleitung dazu
    const lat = Number(r.diag.latencyMs) || 0;
    const f = (r.diag.frames || []).find((x) => x[1] != null && x[0] > -400);
    return { clock: Math.round(runGrid.musicAt + lat - recStartAt), first: f ? f[0] : null, gate: r.diag.gate || null,
      qpm: Math.round(song.qpm * Number(tempo.value)) / 100, ...(orch ? { orch: true } : {}) };   // orch: mit Vorspiel gespielt
  };
  let tapL = null;            // Rhythmus tippen: „Mikrofon“ aus der Tipp-Fläche (seit 0.27.0)
  let tapRun = false;         // läuft/lief der Durchgang mit Tippen?
  let helpRun = false;        // Kopfhörer: eigene Stimme lief leise mit (Hilfe → höchstens 2 Sterne, seit 0.56.0)
  let runPhones = null;       // Kopfhörer-Einstellungen des letzten Durchgangs, für die Messdaten (seit 0.57.2)
  cleanup.push(() => { if (tapL) tapL.close(); document.body.classList.remove('tapping'); });
  if (tapOf.get(id)) document.body.classList.add('tapping');
  let recCleanup = [];
  const showRecs = async () => {
    recCleanup.forEach((f) => f()); recCleanup = [];
    if (!profile || loop || bassView) return;
    try {
      // Mit der App (ohne Kopfhörer) / Zu zweit (seit 0.63.0): eigene Aufnahme des Duetts, die Begleitung ist schon drin
      const [key, mf, title] = unheard ? [duetRecId(), plainMix, orch ? '🎻 Mit Orchester – letzte Aufnahme' : dmode === 'zusammen' ? `👫 ${trio ? 'Zu dritt' : 'Zu zweit'} – letzte Aufnahme` : '🎶 Mit der App – letzte Aufnahme']
        : [song.id, mixFor, ''];
      const old = !unheard && oldId && !OTHER_NOTES.includes(oldId) ? oldId : undefined;   // Aufnahmen der einstimmigen Fassung (seit 0.65.0)
      recCleanup.push(await showRecordings($('#recs'), profile.id, key, mf, title, old));
      recCleanup.push(await showRecordings($('#done-rec'), profile.id, key, mf, title, old));
    } catch (e) { /* ohne Aufnahmen weiter */ }
  };
  cleanup.push(() => { recCleanup.forEach((f) => f()); if (rec) rec.cancel(); });
  cleanup.push(() => { if (stopMetro) stopMetro(); });
  const clicker = createClicker();   // Klick beim Einzählen (Einstellung countClick)
  cleanup.push(() => clicker.close());

  // Aufnahme „Mit der App“ / „Zu zweit“ speichern (seit 0.63.0, ohne Bewertung, nur die letzte)
  async function keepDuetRec(pending, ms) {
    const got = await pending;
    if (!got || !profile) return;
    try { await keepPlainRecording(profile.id, duetRecId(), got, { ms, tempo: Number(tempo.value), mode: dmode }); } catch (e) { /* Speicher voll o. ä. */ }
    await showRecs();
  }

  // Durchgang eintragen: Übe-Zeit, Serie und – wenn zugehört wurde – Sterne
  async function record(r) {
    if (!profile || playStart === null) return;
    const ms = performance.now() - playStart;
    playStart = null;
    const entry = { song: song.id, tempo: Number(tempo.value), ms };
    if (r && r.total) Object.assign(entry, { ok: r.ok, total: r.total, level: pr.level, ...(helpRun ? { help: true } : {}) });
    try {
      await mutate((d) => {
        const before = cheerBefore(d, profile.id);
        earned = recordPlay(d, profile.id, entry);
        unlockedNow = ex && ex.type === 'blatt' ? checkUnlock(d, profile.id, MAX_STAGE) : null;
        const stage = unlockedNow ? { label: `Stufe ${unlockedNow}`, title: STAGES[unlockedNow - 1].title, href: `#/stufe/${unlockedNow}`, link: 'Jetzt ausprobieren ›' } : null;
        cheerCards.push(...cheerAfter(before, d, profile.id, { stage }));   // trägt auch neue Album-Sachen ein
      });
    } catch (e) { earned = null; unlockedNow = null; }
    flushCheer();
  }
  // Feier-Fenster erst, wenn das Ergebnis-Fenster steht – nie während des Spielens (Regel 2)
  function flushCheer() {
    if (done.hidden || !cheerCards.length || !profile) return;
    const list = cheerCards;
    cheerCards = [];
    showCheer(list, profile.id);
  }

  const showTempo = (save = true) => {   // save = false beim Aufbau: nur Verstellen merkt sich das Tempo
    const p = Number(tempo.value);
    if (save && !loop) saveSongTempo(pid, id, p);
    const len = player ? player.beats.len : 1;
    const bpm = Math.round(song.qpm * p / 100 / len);
    label.innerHTML = `<b>${p} %</b><small>${beatLabel(len)} = ${bpm}</small>`;
    $('#tempo-long').innerHTML = `<b>${p} %</b>${p === TEMPO_MAX ? ' · Zieltempo' : ''}`;
  };
  const setTempo = (p) => { tempo.value = String(Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, p))); showTempo(); };

  const showDone = () => {
    const finch = $('#done-finch'), text = $('#done-text'), detail = $('#done-detail'), stars = $('#done-stars');
    stars.innerHTML = '';
    $('#diag').hidden = !(result && result.diag);
    const un = $('#done-unlock');
    un.hidden = !unlockedNow;
    if (unlockedNow) {
      un.innerHTML = `✨ <b>Stufe ${unlockedNow} ist frei:</b> ${esc(STAGES[unlockedNow - 1].title)}!<br>
        <a href="#/stufe/${unlockedNow}">Jetzt ausprobieren ›</a>`;
    } else if (ex && ex.type === 'blatt' && result && result.total && profile) {
      const pr2 = currentProfile();
      const u = unlockedStage(pr2);
      if (ex.stage === u && u < MAX_STAGE) {
        const left = UNLOCK_RUNS - stageProgress(getState(), pr2.id, u);
        if (left > 0) { un.hidden = false; un.innerHTML = `<span class="muted">Noch ${left}× „Vom Blatt“ mit 2 Sternen bis Stufe ${u + 1}.</span>`; }
      }
    }
    if (result && result.wait) {
      const share = result.total ? result.ok / result.total : 0;
      finch.innerHTML = finchSvg(120, share >= 0.7 ? 'happy' : 'normal');
      text.textContent = 'Alle Töne gefunden!';
      detail.innerHTML = `<b>${result.ok} von ${result.total}</b> gleich beim ersten Mal richtig<br><span class="muted">Sterne gibt es im Tempo: Warte-Modus aus und ▶ Los.</span>`;
      return;
    }
    if (!result || !result.total) {
      finch.innerHTML = finchSvg(120, 'happy'); text.textContent = 'Geschafft!';
      // Warum keine Sterne? (seit 0.63.0 je Art erklärt)
      if (unheard) {
        detail.innerHTML = orch ? '<span class="muted">Ohne Kopfhörer hört die App nicht zu, weil das Mikrofon sonst das Orchester mithört. Die Übe-Zeit zählt.<br>Sterne gibt es mit 🎧 Kopfhörer oder bei „🎯 Allein“ (beides unter „Einstellen“).</span>'
          : dmode === 'zusammen'
          ? `<span class="muted">${trio ? 'Zu dritt' : 'Zu zweit'} hört die App nicht zu – mehrere Instrumente gleichzeitig kann sie nicht bewerten. Die Übe-Zeit zählt, eure Aufnahme steht unten.</span>`
          : '<span class="muted">Ohne Kopfhörer hört die App nicht zu – deshalb keine Farben und keine Sterne. Die Übe-Zeit zählt.<br>Sterne gibt es bei „🎯 Allein“ oder mit 🎧 Kopfhörer bei „🎶 Mit der App“ (unter „Einstellen“).</span>';
        return;
      }
      // Ohne Zuhören keine Sterne (seit 0.31.0 erklärt)
      detail.innerHTML = loadSettings().listen ? '' : '<span class="muted">Sterne gibt es, wenn die App zuhört: Einstellungen → Zuhören.</span> <a href="#/sterne">Wie gibt es Sterne? ›</a>';
      return;
    }
    if (tapRun) {
      // Tippen: record(null) liefert 0 Sterne – das sind keine echten 0 Sterne, nur keine Wertung
      stars.innerHTML = `<p class="star-hint">Beim Tippen gibt es keine Sterne – nur mit ${instDer()} ${esc(instrument.short)}.<br><a href="#/sterne">Wie gibt es Sterne? ›</a></p>`;
    } else if (earned) {
      // Seit 0.31.0: Prozent, Tempo und was zum nächsten Stern fehlt (js/stars.js)
      stars.innerHTML = `${starsHtml(earned.stars, true)}${earned.record ? '<p class="record">Neuer Rekord!</p>' : ''}${starHintHtml(result.ok, result.total, Number(tempo.value), earned, helpRun)}`;
    }
    const share = result.ok / result.total;
    finch.innerHTML = finchSvg(120, share >= 0.7 ? 'happy' : 'normal');
    text.textContent = share >= 0.9 ? 'Super!' : share >= 0.7 ? 'Gut gemacht!' : 'Weiter üben!';
    const top = Object.entries(result.reasons).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, n]) => `${n}× ${REASON_TEXT[k] || k}`).join(', ');
    if (newBest) stars.innerHTML += '<p class="record">🎧 Neue beste Aufnahme!</p>';
    detail.innerHTML = `${scoreHtml(result)}${top ? `<br><span class="muted">${esc(top)}</span>` : ''}${lagTip(result.lagMs, Number(tempo.value))}${tapRun || isVoice() ? '' : tuneTip(tuneOffset(result.diag))}`;
  };

  player = createPlayer($('#notes'), song, {
    // Einzählen und Metronom in einer Leiste über den Noten (bleibt beim Scrollen oben stehen)
    onGrid(grid) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      clicker.cancel();
      if (!grid) return;
      if (player.mode === 'play') runGrid = grid;
      const st = loadSettings();
      stopMetro = grid.beats ? startConductor(metroEl, grid) : startMetro(metroEl, grid, { keepRunning: st.metro });
      // Kopfhörer-Modus (seit 0.56.0): Klick auf jedem Schlag bis zum Ende – im Kopfhörer hört das Mikrofon ihn nicht
      if (phonesOn(st) && st.phonesClick && player.mode === 'play') clicker.schedule(allClicks(grid), st.phonesVol / 100);
      // Klick beim Einzählen – nur vor dem ersten Ton, danach ist es still (Regel 2)
      else if (st.countClick) {
        const clicks = countInClicks(grid);
        clicker.schedule(clicks);
        // Simulation: Das Mikrofon würde den Klick im Zimmer mithören – also auch in den Analyser
        if (listener && listener.sim && player.mode === 'play') clicks.forEach((c) => listener.sim.click(c.at, c.one));
      }
    },
    onState(s, mode) {
      const busy = s === 'play' || s === 'loading';
      const demoing = busy && mode === 'demo';
      const playing = busy && mode !== 'demo';
      if (!(s === 'done' && loop && mode !== 'wait')) setBusy(busy);   // Tempo-Treppe: Leiste bleibt zwischen den Runden
      playBtn.textContent = playing ? '■ Stopp' : playLabel();
      $('#skip').hidden = !(playing && mode === 'wait');
      $('#wait').disabled = busy;
      if (!busy && mode === 'wait') msg.hidden = true;
      playBtn.classList.toggle('stop', playing);
      playBtn.disabled = demoing;
      demoBtn.textContent = s === 'loading' && demoing ? '⏳ Lädt …' : demoing ? '■ Stopp' : demoLabel();
      if (s === 'loading' && playing) playBtn.textContent = '⏳ Lädt …';
      demoBtn.classList.toggle('stop', demoing);
      demoBtn.disabled = playing;
      [tempo, $('#slower'), $('#faster'), $('#phones'), $('#ph-click'), $('#ph-own'), $('#ph-vol'), $('#ph-vol-down'), $('#ph-vol-up')].forEach((b) => { if (b) b.disabled = busy; });
      if ($('#first-tone')) $('#first-tone').disabled = busy;
      if (busy && startTone) startTone.stop();
      if (busy && chordTapHide) chordTapHide();
      if (busy && help) help.hide();   // still beim Spielen (Regel 2): Kärtchen weg, Ton aus
      if (busy) { pauseAll(app); $('#recs').hidden = true; }
      else if ($('#recs').innerHTML) $('#recs').hidden = false;
      if (s === 'stop' && rec) { rec.cancel(); rec = null; }
      if (s === 'done' && rec && unheard) { keepDuetRec(rec.stop(), performance.now() - (playStart || performance.now())); rec = null; }
      if (s === 'done' && rec) { recPending = rec.stop(); rec = null; }
      if (s === 'play' && mode !== 'demo') { result = null; earned = null; unlockedNow = null; playStart = performance.now(); }
      // Abgebrochen: Übe-Zeit zählt trotzdem, wenn schon eine Weile gespielt wurde (ohne Sterne)
      if (s === 'stop' && mode !== 'demo' && playStart !== null) {
        if (performance.now() - playStart >= 20000) record(null); else playStart = null;
      }
      if (s === 'done' && loop && mode !== 'wait') { if (!expectResult) { record(null); ladderNext(true, null); } return; }
      if (s === 'done') { showDone(); if (!expectResult) record(null); }
      done.hidden = s !== 'done';
      if (s === 'done') flushCheer();
    },
    async onResult(r) {
      result = r;
      // Problem-Töne (seit 0.24.0): jede bewertete Note merken – auch beim Üben einer Stelle
      if (!r.wait && !tapRun && r.diag && profile) {
        // fast richtig (seit 0.62.0) zählt hier als getroffen: Problem-Töne sind Töne, die oft danebengehen
        const list = r.diag.notes.filter((n) => n.midi != null).map((n) => ({ midi: n.midi, ok: n.ok || !!n.near, reason: n.reason }));
        try { await mutate((d) => recordNotes(d, profile.id, list)); } catch (e) { /* Banner auf der Startseite zeigt den Grund */ }
      }
      await record(r.wait || loop || tapRun ? null : r);
      newBest = false;
      if (recPending) {
        const got = await recPending;
        recPending = null;
        if (got && profile) {
          try { newBest = await keepRecording(profile.id, song.id, got, { ok: r.ok, total: r.total, tempo: Number(tempo.value), help: helpRun, sync: recSync(r) }); } catch (e) { /* Speicher voll o. ä. */ }
          await showRecs();
        }
      }
      if (loop && !r.wait) { ladderNext(r.total ? r.ok / r.total >= LADDER_SHARE : true, r); return; }
      showDone();
      flushCheer();
    },
    // Warte-Modus: Stand und falsche Töne nur anzeigen – still, kein Pop-up (Regel 2)
    onWait({ idx, total, wrong }) {
      msg.innerHTML = wrong != null ? `Note ${idx + 1} von ${total} · Das war <b>${esc(noteName(wrong))}</b> – schau nochmal genau hin!`
        : `🐢 Note ${idx + 1} von ${total} – ich warte, bis der Ton stimmt.`;
      msg.hidden = false;
    },
  }, {
    transpose: instrument.transpose, colors: colorTime(currentProfile()),
    beatMarks: settings.beatMarks,   // Zählzeiten unter den Takten (seit 0.17.0)
    words: settings.words ? song.words : null,   // Liedtext eigener Stücke (seit 0.109.0)
    marks: (ex && ex.type === 'ton' && !isKeyed()) || both ? '' : shownMarks,   // Griffe/Namen unter den Noten (seit 0.21.0)
    tab: isGuitar() && !both && settings.guitarTab,   // Gitarre (seit 0.53.0): Tabulatur unter den Noten
    // Klavier-Akkorde in notierter Tonart (wie die Trompetennoten) – transponieren macht das Klavier selbst
    // (Wunsch des Nutzers 03.12.2026: klingende Akkorde über B-Trompeten-Noten verwirren beim Mitlesen)
    // Euphonium/Posaune im Bassschlüssel (seit 0.46.0): Akkorde klingend wie die Noten (steps = instShift())
    // Zwei Instrumente: Akkorde gehören zu Stimme A und stehen in deren Schreibweise (pairAbc verschiebt sie nicht mehr)
    abc: mixed ? pairAbc(chordsForDisplay(duet.raw, { show: settings.chords, steps: pairInst.A.shift || 0, notation: settings.notation }), pairInst,
      { id: duet.id, programs: pairPrograms, bass: trio ? duet.bass : null })
      : bassView ? song.abc.replace(/^(K:.*)$/m, '$1\n%%MIDI program 42')   // nur ansehen/anhören: klingend, Cello-Klang
      : sungAbc(chordsForDisplay(both ? duet.abc : song.abc, { show: settings.chords, steps: song.clef ? 0 : instShift(), notation: settings.notation }), both ? '' : id),
    mixed: mixed || bassView,
  });
  if (!player) return;
  const demoBtn = $('#demo');
  help = attachNoteHelp($('#notes'), player, {
    // Zwei Instrumente: Name/Griff einer angetippten Note kennt nur das eigene Instrument – dort aus
    transpose: instrument.transpose, canTap: () => !mixed && !bassView && !pick && !ladderTimer && player.state !== 'play' && player.state !== 'loading' });
  cleanup.push(() => help.close());
  // Gitarre: Akkord über den Noten antippen → Griffbild (seit 0.89.0)
  if (isGuitar() && hasChords && settings.chords) {
    const tap = attachChordTap($('#notes'), { stage: accState(profile).stage, notation: settings.notation, canTap: () => !pick && !ladderTimer && player.state !== 'play' && player.state !== 'loading', onOpen: () => help.hide() });
    chordTapHide = tap.hide;
    cleanup.push(() => tap.close());
  }
  // Gesang (seit 0.81.0): ersten Ton anhören, nur auf Fingertipp und nur, wenn gerade nichts läuft (Regel 2)
  if ($('#first-tone')) {
    startTone = createTone();
    cleanup.push(() => startTone.close());
    $('#first-tone').addEventListener('click', () => {
      if (player.state === 'play' || player.state === 'loading') return;
      const m = firstPitch(song.abc);
      if (m != null) startTone.play(m + instrument.transpose).catch(() => false);
    });
  }
  showRecs();   // Aufnahmen dieser Übung (seit 0.25.0)
  // Zum Üben markieren (seit 0.59.0): je Profil, nur hier an- und ausschaltbar; ändert nichts am Spielen
  if ($('#todo')) $('#todo').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    let on = false;
    try { await mutate((d) => { on = toggleTodo(d, pid, id, oldId ? [oldId] : []); }); } catch (err) { return; }
    setTodoChip(btn, on);
    drawTodoNote();
  });
  // Notiz am markierten Stück (seit 0.73.0): steht hier und auf der Startseite; ändern nur, wenn gerade nichts läuft
  function drawTodoNote(edit = false) {
    const box = $('#todo-note');
    const p = profileById(pid);
    if (!box || !p) return;
    box.hidden = !(isTodo(p, id) || (!!oldId && isTodo(p, oldId)));
    const text = todoNote(p, id);
    const show = $('#todo-show');
    show.hidden = box.hidden || !text;
    show.textContent = `📌 ${text}`;
    if (box.hidden) return;
    if (!edit) {
      box.innerHTML = text ? `<span>📌 <b>${esc(text)}</b></span><button class="linkish" type="button">✏️ Ändern</button>`
        : '<button class="linkish" type="button">✏️ Notiz dazu, z. B. „Takt 5 bis 8 langsam“</button>';
      box.querySelector('button').addEventListener('click', () => {
        if (player && (player.state === 'play' || player.state === 'loading')) return;
        drawTodoNote(true);
      });
      return;
    }
    box.innerHTML = `<form><input type="text" maxlength="${TODO_NOTE_MAX}" value="${esc(text)}" placeholder="z. B. Takt 5 bis 8 langsam, 3-mal" aria-label="Notiz zum Üben" autocomplete="off">
      <button class="chip on" type="submit">Speichern</button><button class="chip" type="button">Abbrechen</button></form>`;
    const input = box.querySelector('input');
    input.focus();
    box.querySelector('button[type=button]').addEventListener('click', () => drawTodoNote());
    box.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await mutate((d) => setTodoNote(d, pid, id, input.value)); } catch (err) { return; }   // Banner zeigt den Grund
      if (box.isConnected) drawTodoNote();
    });
  }
  if ($('#todo')) drawTodoNote();
  // Akkorde schnell ein- und ausschalten (Papa am Klavier): Einstellung merken, Ansicht neu zeichnen
  if (hasChords) $('#chords').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ chords: !loadSettings().chords });
    again();
  });
  // Liedtext eigener Stücke ein/aus (seit 0.109.0, Einstellung des Geräts)
  if ($('#words')) $('#words').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ words: !loadSettings().words });
    again();
  });
  // Gitarre: Tabulatur ein/aus (Einstellung des Geräts)
  if ($('#tab')) $('#tab').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ guitarTab: !loadSettings().guitarTab });
    again();
  });
  // Griffe/Namen unter den Noten (Einstellung des Geräts), seit 0.82.0 direkt wählbar statt reihum
  app.querySelectorAll('[data-marks]').forEach((b) => b.addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ noteMarks: b.dataset.marks });
    again();
  }));
  // ---------- Stelle üben (seit 0.23.0) ----------
  // Auswahl: „🔁 Stelle üben“, dann erste und letzte Note antippen → ganze Takte dazwischen
  let pick = null;   // null = keine Auswahl, sonst { first: Takt-Index | null, els }
  const pickBtn = $('#pick');
  const endPick = () => { if (pick) pick.els.forEach((g) => g.classList.remove('nf-tap')); pick = null; if (pickBtn) pickBtn.classList.remove('on'); };
  if (pickBtn) pickBtn.addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    if (pick) { endPick(); msg.hidden = true; return; }
    help.hide();
    showOpts(false);
    pick = { first: null, els: [] };
    pickBtn.classList.add('on');
    msg.innerHTML = '🔁 Tippe die <b>erste Note</b> der schwierigen Stelle an.';
    msg.hidden = false;
  });
  const mmap = loop ? null : measureMap(song.abc);
  $('#notes').addEventListener('click', (e) => {
    if (!pick) return;
    const n = player.noteAt(e.clientX, e.clientY);
    if (!n || n.idx == null) return;
    const m = measureOfNote(mmap, n.idx);
    if (m < 0) return;
    n.els.forEach((g) => g.classList.add('nf-tap'));
    pick.els.push(...n.els);
    if (pick.first == null) {
      pick.first = m;
      msg.innerHTML = `🔁 ${barLabel(mmap, m)} – jetzt die <b>letzte Note</b> der Stelle antippen (oder dieselbe noch einmal für nur diesen Takt).`;
      return;
    }
    const a = Math.min(pick.first, m) + 1, b = Math.max(pick.first, m) + 1;
    endPick();
    location.hash = `#/lied/${encodeURIComponent(id)}?stelle=${a}-${b}${simQ}`;
  });
  cleanup.push(endPick);

  // Tempo-Treppe: nach einem guten Durchgang 5 % schneller und von selbst weiter; im Zieltempo geschafft → fertig
  let ladderTimer = null, laps = 0;
  cleanup.push(() => clearTimeout(ladderTimer));
  function ladderNext(good, r) {
    laps++;
    const t = Number(tempo.value);
    const scoreTxt = r && r.total ? `${starNum(r.ok)} von ${r.total} richtig. ` : '';
    if (good && t >= TEMPO_MAX) {
      setBusy(false);
      playBtn.textContent = playLabel(); playBtn.classList.remove('stop');
      result = r;
      showDone();
      $('#done-text').textContent = 'Im Zieltempo geschafft!';
      $('#done-detail').innerHTML = `${scoreTxt ? `<b>${esc(scoreTxt)}</b><br>` : ''}${laps} ${laps === 1 ? 'Durchgang' : 'Durchgänge'} · Jetzt das ganze Stück probieren!`;
      $('#done-stars').innerHTML = '';
      done.hidden = false;
      flushCheer();
      msg.hidden = true;
      return;
    }
    if (good) setTempo(t + LADDER_STEP);
    msg.innerHTML = `${good ? '👍' : '🔁'} ${esc(scoreTxt)}${good ? `Nächste Runde mit <b>${tempo.value} %</b>` : `Noch einmal mit <b>${t} %</b>`} – gleich geht es weiter …`;
    msg.hidden = false;
    playBtn.textContent = '■ Stopp';
    playBtn.classList.add('stop');
    ladderTimer = setTimeout(() => { ladderTimer = null; go(); }, 2500);
  }

  // Warte-Modus an/aus: Der Cursor bleibt auf jeder Note stehen, bis der richtige Ton kommt
  app.querySelectorAll('[data-cond]').forEach((b) => b.addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    condOf.set(id, b.dataset.cond);
    if (b.dataset.cond) waitOf.set(id, false);
    again();
  }));
  $('#wait').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    waitOf.set(id, !waitOf.get(id));
    const on = !!waitOf.get(id);
    if (condOk && condOf.get(id)) { if (on) condOf.set(id, ''); again(); return; }   // entweder Warte-Modus oder Dirigent
    $('#wait').classList.toggle('on', on);
    $('#wait').setAttribute('aria-checked', String(on));
    showHow();
  });
  // Zweistimmig: Übe-Art wechseln (Stimme wechseln = Link auf die andere Stimme)
  // Instrument der anderen Stimme (seit 0.47.0), gemerkt je eigenem Instrument
  // Cello-Bass dazu an/aus (seit 0.49.0)
  const trioBtn = $('#trio');
  if (trioBtn) trioBtn.addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ duetCello: !loadSettings().duetCello });
    again();
  });
  if ($('#partner')) wireInstPickers(app, (v) => {
    if (player.state === 'play' || player.state === 'loading') return false;
    saveSettings({ duetPartner: { ...loadSettings().duetPartner, [myChoice]: v } });
    again();
    return false;
  });
  app.querySelectorAll('[data-dmode]').forEach((b) => b.addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    duetModeOf.set(orchKey, b.dataset.dmode);
    again();
  }));
  $('#skip').addEventListener('click', () => player.skipWait());
  // Rhythmus tippen an/aus
  $('#tapmode').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    tapOf.set(id, !tapOf.get(id));
    const on = !!tapOf.get(id);
    $('#tapmode').classList.toggle('on', on);
    $('#tapmode').setAttribute('aria-checked', String(on));
    showHow();
    $('#tap-pad').hidden = !on;
    document.body.classList.toggle('tapping', on);
  });
  // Erzeugte Übung: neue Zufallsnoten (gleiche Stufe und Art)
  const newNotes = () => {
    if (player.state === 'play' || player.state === 'loading') return;
    seedOf.set(id, (seedOf.get(id) || 0) + 1);
    route();
  };
  if (ex) { $('#newnotes').addEventListener('click', newNotes); $('#again-new').addEventListener('click', newNotes); }

  // Während das Mikrofon geprüft wird (seit 0.77.1, kann ein paar Sekunden dauern), ist „Los“ gesperrt
  let starting = false;
  async function go() {
    if (starting) return;
    starting = true;
    playBtn.disabled = true;
    const slow = setTimeout(() => { msg.textContent = '🎤 Ich prüfe das Mikrofon … Fragt das Gerät nach dem Mikrofon, bitte erlauben.'; msg.hidden = false; }, 700);
    try { await begin(() => clearTimeout(slow)); } finally {
      clearTimeout(slow);
      starting = false;
      if (player && player.mode !== 'demo') playBtn.disabled = false;
      // Runde der Tempo-Treppe kam nicht zustande (z. B. stummes Mikrofon): Leiste wieder ganz zeigen
      if (player && player.state !== 'play' && player.state !== 'loading' && !ladderTimer && playBtn.isConnected) { setBusy(false); playBtn.textContent = playLabel(); playBtn.classList.remove('stop'); }
    }
  }
  // Seite inzwischen verlassen: nichts mehr starten, Mikrofon nicht offen lassen
  const left = () => { if (playBtn.isConnected) return false; if (!document.getElementById('mic')) closeListener(); return true; };
  async function begin(checked) {
    done.hidden = true;
    window.scrollTo({ top: 0 });
    const s = loadSettings();
    if (s.countClick || phonesOn(s)) clicker.unlock();   // Ton-Kanal im Fingertipp holen (Safari)
    helpRun = false;
    // Zweistimmig: ohne Mikrofon. Mitspielen = App spielt die andere Stimme (eigene stumm), Zusammen = nur Ball und Cursor
    if (unheard) {
      expectResult = false; tapRun = false; msg.hidden = true;
      // Aufnahme ohne Bewertung (seit 0.63.0): Das Mikrofon hört beide Kinder bzw. Kind und Lautsprecher
      if (rec) { rec.cancel(); rec = null; }
      if (profile && s.record) {
        try {
          const before = listener;
          const l = await getListener();
          checked(); msg.hidden = true;
          if (left()) return;
          if (l !== before) mountMicBadge($('#mic'), l);
          rec = l.startRecording();
        } catch (e) {   // ohne Mikrofon: spielen geht trotzdem, nur ohne Aufnahme
          rec = null; checked(); msg.hidden = true;
          if (e && e.message === 'mikrofon-stumm') { msg.textContent = '🎤 Vom Mikrofon kommt gerade nichts an – dieser Durchgang wird nicht aufgenommen.'; msg.hidden = false; }
        }
      }
      if (dmode === 'zusammen') { player.start(Number(tempo.value), null); return; }
      try {
        if (orch) await player.startPhones(Number(tempo.value), null, orchPlan(ORCH_VOL));
        else await player.startDemo(Number(tempo.value), { voicesOff: [duet.index], accomp: true });
      } catch (e) {
        msg.textContent = `„${orch ? 'Mit Orchester' : 'Mit der App'}“ geht gerade nicht: Der Ton ließ sich nicht starten. Bitte die Seite neu laden und noch einmal versuchen.`;
        msg.hidden = false;
      }
      return;
    }
    let listen = null;
    tapRun = !!tapOf.get(id);
    if (tapRun) {
      // Tippen statt spielen: kein Mikrofon, keine Aufnahme, kein Warte-Modus
      if (!tapL) tapL = createTapListener($('#tap-pad'));
      expectResult = true;
      msg.hidden = true;
      startRun({ listener: tapL, level: pr.level, latencyMs: 0, simErrors: false });
      return;
    }
    if (s.listen) {
      try {
        const before = listener;
        const l = await getListener();
        checked();
        if (left()) return;
        l.setA4(pr.a4);
        if (l !== before) mountMicBadge($('#mic'), l);
        listen = { listener: l, level: pr.level, latencyMs: s.latencyMs, simErrors: ['fehler', 'spaet', 'tief', 'schief'].includes(simMode()) ? simMode() : false };
        msg.hidden = true;
      } catch (e) {
        checked();
        msg.textContent = micError(e);
        msg.hidden = false;
        if (e && e.message === 'mikrofon-stumm') return;   // nicht ein ganzes Stück umsonst spielen lassen
      }
    }
    expectResult = !!listen;
    // Aufnahme (seit 0.25.0): nur im Tempo, nicht beim Üben einer Stelle; Einstellung „Aufnehmen“
    if (rec) { rec.cancel(); rec = null; }
    const waiting = waitOf.get(id) && !orch;
    if (listen && !loop && !waiting && profile && loadSettings().record) rec = listen.listener.startRecording();
    recStartAt = rec ? performance.now() : null;
    runGrid = null;
    if (waiting) {
      if (!listen) { msg.textContent = s.listen ? msg.textContent : 'Der Warte-Modus braucht das Mikrofon: unter Einstellungen „Zuhören“ einschalten.'; msg.hidden = false; return; }
      player.startWait({ listener: listen.listener, cents: centsFor(pr.level), simErrors: listen.simErrors === 'fehler' || listen.simErrors === 'spaet' });
      return;
    }
    startRun(listen);
  }

  // Aufnahme mit Begleitung anhören (seit 0.61.0, js/mixdown.js, docs/plan-aufnahme-mix.md): Was beim Anhören
  // dazukommen kann – bei Duetten die andere Stimme (Cello-Profil: A und B) und der Cello-Bass, sonst das Klavier.
  // Nur Aufnahmen mit Gleichlauf-Angaben (sync); ältere spielen wie bisher im Abspieler des Browsers.
  // Aufnahme-Schlüssel für „Mit der App“ und „Zu zweit“ (seit 0.63.0): je Stück und Art, getrennt von „Allein“
  function duetRecId() { return `${orchKey}-${orch ? 'orchester' : dmode === 'zusammen' ? 'zu-zweit' : 'mit-app'}`; }
  function plainMix(entry) {
    if (!entry || !entry.blob) return null;
    return { entry, choices: [], planFor: () => null, title: `${duet ? duet.title : base.title} ${orch ? 'mit Orchester' : dmode === 'zusammen' ? (trio ? 'zu dritt' : 'zu zweit') : 'mit der App'}`,
      minHz: instrument.minHz, maxHz: instrument.maxHz, program: songProgram(instrument.program, song.id) };
  }

  function mixFor(entry) {
    if (!entry || !entry.sync || !(entry.sync.qpm > 0) || loop || !window.ABCJS || !ABCJS.synth) return null;
    const s = loadSettings();
    const choices = [];
    // Mit Orchester aufgenommen: Die Aufnahme enthält das Vorspiel – dazu passt nur das Orchester
    if (entry.sync.orch) {
      if (!orchOk) return null;
      choices.push({ id: 'orch', label: '🎻 + Orchester', on: true });
    } else if (duet) {
      choices.push({ id: 'voice', label: celloVoice ? '🎶 + Stimme A und B' : `🎶 + Stimme ${other}`, on: true });
      if (duet.bass && !celloVoice) choices.push({ id: 'cello', label: '🎻 + Bass', on: !!s.duetCello });
    } else if (!ex && hasChordSyms(song.abc)) choices.push({ id: 'piano', label: '🎹 Klavier', on: true });
    if (!choices.length) return null;
    return { entry, choices, planFor: mixPlan, title: song.title, minHz: instrument.minHz, maxHz: instrument.maxHz, program: songProgram(instrument.program, song.id) };
  }
  function mixPlan(sel) {
    const s = loadSettings();
    if ('orch' in sel) return sel.orch ? orchPlan(ORCH_VOL) : null;
    if (!duet) return sel.piano ? { abc: pianoAbc(unrollAbc(song.abc), songTr), voicesOff: [0], midiTranspose: songTr } : null;
    const plain = (abc) => chordsForDisplay(abc, { show: false, steps: 0, notation: s.notation });
    if (celloVoice) {
      return sel.voice ? { abc: pairAbc(plain(duet.raw), { A: choiceInst('trompete'), B: choiceInst('klarinette') }, { programs: duet.programs, bass: duet.bass }),
        voicesOff: [duet.index], midiTranspose: 0 } : null;
    }
    if (!sel.voice && !sel.cello) return null;
    const off = [duet.index].concat(sel.voice ? [] : [TRIO.indexOf(other)]);
    const pt = canPair ? s.duetPartner[myChoice] || '' : '';
    const pi = pt && pt !== myChoice ? choiceInst(pt) : null;
    if (sel.cello || pi) {
      return { abc: pairAbc(plain(duet.raw), { [duet.voice]: instrument, [other]: pi || instrument }, { id: duet.id, programs: pi ? null : duet.programs, bass: sel.cello ? duet.bass : null }),
        voicesOff: off, midiTranspose: 0 };
    }
    return { abc: plain(duet.abc), voicesOff: off, midiTranspose: instrument.transpose };
  }

  // Orchester (seit 0.75.0): Noten zum Abspielen; die Melodie des Kindes (Stimme 0) ist darin stumm
  function orchPlan(volume) {
    return { abc: orchestraAbc(base.abc, orchOk, { ...instrument, program: songProgram(instrument.program, song.id) }, orchFrom), voicesOff: [0], midiTranspose: 0, volume, pan: orchestraPan(orchOk), hall: true };
  }

  // Kopfhörer-Modus (seit 0.56.0): Was die App in den Kopfhörer spielt – null = nichts (nur Klick oder ganz still)
  function phonesPlan() {
    const s = loadSettings();
    if (!phonesOn(s)) return null;
    const vol = s.phonesVol / 100;
    if (orch) return { ...orchPlan(vol * ORCH_VOL), own: s.phonesOwn ? vol * PHONES_OWN : 0 };
    let abc = null, voicesOff = null, midiTranspose = songTr;
    if (phonesMit) {
      // die anderen Stimmen wie beim Mitspielen; die eigene klingt nicht (oder leise über own)
      abc = mixedAcc ? pairAbc(chordsForDisplay(duet.raw, { show: false, steps: 0, notation: s.notation }), pairInst, { id: duet.id, programs: pairPrograms, bass: trio ? duet.bass : null })
        : chordsForDisplay(duet.abc, { show: false, steps: 0, notation: s.notation });
      voicesOff = [duet.index];
      if (mixedAcc) midiTranspose = 0;
    } else if (pianoOk) {
      // Klavier: das Lied selbst als stumme Stimme 1, die Akkorde als Stimme 2
      abc = pianoAbc(unrollAbc(song.abc), songTr);
      voicesOff = [0];
    }
    const own = s.phonesOwn ? vol * PHONES_OWN : 0;
    if (!abc && !own) return null;
    return { abc, voicesOff, midiTranspose, volume: vol, own };
  }
  // Mikrofon wird mitten im Stück stumm (seit 0.77.1): anhalten, nichts bewerten, nichts speichern
  const micWatch = setInterval(() => {
    if (!expectResult || tapRun || !listener || !player || (player.state !== 'play' && player.state !== 'loading') || listener.silentFor() < 1500) return;
    expectResult = false;
    playStart = null;
    micReport = `${APP_VERSION} · mitten im Stück: ${listener.info()}`;
    player.stop();
    closeListener();
    msg.textContent = `Angehalten – nichts davon zählt. ${micError(new Error('mikrofon-stumm'))}`;
    msg.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, 400);
  cleanup.push(() => clearInterval(micWatch));

  async function startRun(listen) {
    const plan = phonesPlan();
    const s = loadSettings();
    runPhones = phonesOn(s) ? {
      click: s.phonesClick, own: s.phonesOwn, vol: s.phonesVol,
      plays: !plan || !plan.abc ? 'nichts' : orch ? 'orchester' : phonesMit ? `stimmen${partnerInst ? `:${partner}` : ''}${trio ? '+cello' : ''}` : 'klavier',
    } : null;
    if (!plan) { player.start(Number(tempo.value), listen, null, false, false, cond()); return; }
    helpRun = !!plan.own;
    try { await player.startPhones(Number(tempo.value), listen, plan); } catch (e) {
      msg.textContent = 'Der Kopfhörer-Ton ließ sich nicht starten. Bitte die Seite neu laden und noch einmal versuchen.';
      msg.hidden = false;
    }
  }

  // Kopfhörer-Modus an/aus (seit 0.56.0): beim ersten Einschalten nachfragen, ob Kopfhörer eingesteckt sind
  if ($('#phones-nudge')) $('#phones-nudge').addEventListener('click', () => { if ($('#phones')) $('#phones').click(); });
  if ($('#phones')) $('#phones').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    const s = loadSettings();
    if (!s.phones && !s.phonesAsked && !window.confirm('🎧 Sind Kopfhörer mit Kabel eingesteckt?\n\nIm Kopfhörer-Modus spielt die App Begleitung und Klick, während du spielst – und hört trotzdem zu. Ohne Kopfhörer hört das Mikrofon die Begleitung mit, dann stimmt die Bewertung nicht.')) return;
    saveSettings({ phones: !s.phones, phonesAsked: true });
    again();
  });
  const phToggle = (btnId, key) => { if ($(btnId)) $(btnId).addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ [key]: !loadSettings()[key] });
    again();
  }); };
  phToggle('#ph-click', 'phonesClick');
  phToggle('#ph-own', 'phonesOwn');
  // Lautstärke im Kopfhörer (seit 0.60.1 mit − / + und großem Regler wie beim Tempo – der kleine Regler ließ sich
  // am iPad kaum treffen, Rückmeldung des Nutzers 19.12.2026)
  if ($('#ph-vol')) {
    const vol = $('#ph-vol');
    const showVol = () => { $('#ph-vol-val').textContent = `${vol.value} %`; };
    const setVol = (v) => { vol.value = String(Math.min(100, Math.max(10, v))); showVol(); saveSettings({ phonesVol: Number(vol.value) }); };
    vol.addEventListener('input', showVol);
    vol.addEventListener('change', () => setVol(Number(vol.value)));
    $('#ph-vol-down').addEventListener('click', () => setVol(Number(vol.value) - 10));
    $('#ph-vol-up').addEventListener('click', () => setVol(Number(vol.value) + 10));
  }

  showTempo(false);
  tempo.addEventListener('input', () => showTempo());
  $('#slower').addEventListener('click', () => setTempo(Number(tempo.value) - TEMPO_STEP));
  $('#faster').addEventListener('click', () => setTempo(Number(tempo.value) + TEMPO_STEP));
  playBtn.addEventListener('click', () => {
    if (ladderTimer) { clearTimeout(ladderTimer); ladderTimer = null; playBtn.textContent = '▶ Los'; playBtn.classList.remove('stop'); msg.hidden = true; setBusy(false); return; }
    if (player.state === 'play' || player.state === 'loading') player.stop(); else go();
  });
  // Vorspielen: Die App spielt das Lied mit Trompetenklang vor, Cursor und Metronom laufen mit. Bewertet wird nicht.
  demoBtn.addEventListener('click', async () => {
    if (player.state === 'play' || player.state === 'loading') { player.stop(); return; }
    done.hidden = true;
    msg.hidden = true;
    window.scrollTo({ top: 0 });
    if (loadSettings().countClick) clicker.unlock();
    try { await player.startDemo(Number(tempo.value), orch ? { ...orchPlan(ORCH_VOL * 0.7), own: 0.75 } : {}); } catch (e) {
      msg.textContent = 'Vorspielen geht gerade nicht: Der Ton ließ sich nicht starten. Bitte die Seite neu laden und noch einmal versuchen.';
      msg.hidden = false;
    }
  });
  $('#again').addEventListener('click', go);
  // Messdaten des letzten Durchgangs als Datei – für die Eltern, um sie zur Fehlersuche weiterzugeben
  $('#diag').addEventListener('click', () => {
    if (!result || !result.diag) return;
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    downloadText(`notenfink-messung-${song.id}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`,
      JSON.stringify({ ...result.diag, saved: d.toISOString(), version: APP_VERSION,
        // seit 0.57.2: wie geübt wurde – Duett-Modus und Kopfhörer (null = ohne 🎧)
        mode: dmode, conductor: cond(), phones: runPhones, help: helpRun }));
  });
  keepAwake(true);
}

// ---------- Problem-Töne (seit 0.24.0) ----------
// Welche Töne oft rot werden und warum – mit gezielten Übungen (Noten-Blitz und lange Töne mit Nachbartönen)
// „Was ist neu?“ (seit 0.50.0, Nutzer-Entscheidungen 18.12.2026): nach jedem Update einmal beim Start auf der
// Startseite ein Fenster mit den CHANGELOG-Einträgen der letzten 7 Tage – nie während einer Übung (Regel 2).
// „Alles klar“ merkt die Version (Gerät, seenVersion); neue Geräte ohne Profil sehen es nicht (route → markNewsSeen).
let newsShown = false;
const onHome = () => ['', '#', '#/'].includes(location.hash.split('?')[0]);
function markNewsSeen() { if (loadSettings().seenVersion !== APP_VERSION) saveSettings({ seenVersion: APP_VERSION }); }
async function showNewsOnce() {
  if (newsShown || loadSettings().seenVersion === APP_VERSION) return;
  newsShown = true;
  const list = recentNews(await loadNews());
  if (!list.length || !onHome() || app.querySelector('.news')) return;
  const box = document.createElement('div');
  box.className = 'done news';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-labelledby', 'news-title');
  box.innerHTML = `<div class="done-box news-box">
      <div class="news-finch">${finchSvg(70, 'happy')}</div>
      <h2 id="news-title">✨ Was ist neu?</h2>
      ${newsHtml(list)}
      <div class="done-buttons news-buttons"><button class="play" id="news-ok" type="button">Alles klar</button></div>
    </div>`;
  app.appendChild(box);
  box.querySelector('#news-ok').addEventListener('click', () => { markNewsSeen(); box.remove(); });
}

// Seite #/neu: alle Versionen zum Nachlesen (Link unten auf der Startseite)
async function viewNews() {
  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">✨ Was ist neu?</h1>
    </header>
    <main class="ear"><section class="panel news-page" id="news-list"><p class="muted">Einen Moment …</p></section></main>`;
  const list = await loadNews();
  const el = document.querySelector('#news-list');
  if (el) el.innerHTML = list.length ? newsHtml(list) : '<p class="muted">Die Neuigkeiten lassen sich gerade nicht laden.</p>';
}

function viewProblems() {
  const p = currentProfile();
  if (!p) { location.hash = '#/'; return; }
  const d = getState();
  const probs = problemNotes(d, p.id);
  const rows = probs.map((x) => {
    const g = fingering(x.midi);
    return `<li class="prob-row">
        <span class="prob-name">${esc(noteName(x.midi))}</span>
        <span class="prob-grip">${g ? esc(gripPhrase(g)) : ''}</span>
        <span class="prob-share">${Math.round(x.share * 100)} % daneben</span>
        ${x.reason && problemTip(x.reason) ? `<span class="prob-tip">${esc(problemTip(x.reason))}</span>` : ''}
      </li>`;
  }).join('');
  const midis = probs.map((x) => x.midi);
  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">🎯 Problem-Töne</h1>
    </header>
    <main class="ear">
      <section class="panel">
        <p>Diese Töne waren beim Üben oft rot. Die App merkt sich das bei jedem Durchgang mit Mikrofon und beim Noten-Blitz – was du oft richtig spielst, verschwindet von selbst wieder von der Liste.</p>
        ${probs.length ? `<ul class="prob-list">${rows}</ul>` : '<p class="muted">Gerade gibt es keine Problem-Töne. Super! 🎉</p>'}
      </section>
      ${probs.length ? `<div class="cards">
        <a class="card ex" href="#/lied/${esc(problemId(midis))}">
          <span class="card-title">🌬️ Lange Töne mit Nachbarn</span>
          <span class="card-meta">Jeden Ton lange halten, dann mit den Tönen daneben.</span>
          ${starsHtml(songResult(d, p.id, problemId(midis)).stars || 0)}
        </a>
        <a class="card ex" href="#/blitz?ton=${midis.join(',')}">
          <span class="card-title">⚡ Noten-Blitz</span>
          <span class="card-meta">Diese Töne kommen öfter dran.</span>
        </a>
      </div>` : ''}
    </main>`;
}

// ---------- Einstellungen ---------- vier Gruppen (seit 0.84.0, docs/plan-bedienung.md Schritt 4), immer eine sichtbar.
// #/einstellungen?sicherung öffnet gleich die Gruppe „Sicherung und Geräte“.
const SET_GROUPS = [['mikro', 'Zuhören und Mikrofon'], ['noten', 'Noten und Anzeige'], ['toene', 'Töne'], ['sicherung', 'Sicherung und Geräte']];
let setGroup = 'mikro';
function viewSettings() {
  const s = loadSettings();
  const pr = prefs();
  const prof = currentProfile();
  if (/[?&]sicherung/.test(location.hash) || storageProblem()) setGroup = 'sicherung';
  const seg = (name, value, options) => `<div class="seg" role="group">${options.map(([v, text]) =>
    `<button type="button" data-set="${name}" data-val="${esc(v)}" class="${String(v) === String(value) ? 'on' : ''}" aria-pressed="${String(v) === String(value)}">${esc(text)}</button>`).join('')}</div>`;
  const sw = (key, name, sub) => switchHtml('', s[key], name, sub, { attr: `data-set="${key}"` });
  const forWho = prof ? ` <span class="muted small">(für ${esc(prof.name)})</span>` : '';
  const group = (id, html) => `<div class="set-group" data-group="${id}" role="group" aria-label="${SET_GROUPS.find((g) => g[0] === id)[1]}">${html}</div>`;

  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Einstellungen</h1>
    </header>
    ${storageBanner()}
    <main class="settings">
      <div class="sg-filter" role="group" aria-label="Bereich">${SET_GROUPS.map(([k, name]) => `<button class="chip" type="button" data-g="${k}">${name}${k === 'sicherung' && backupStatus().level === 'alert' ? ' <span class="alb-dot">fällig</span>' : ''}</button>`).join('')}</div>
      ${group('mikro', `
      <div class="sw-list">
        ${sw('listen', 'Zuhören', 'Das Mikrofon hört beim Üben zu und zeigt mit Farben, was gestimmt hat.')}
        ${sw('record', 'Aufnehmen', 'Die letzte und die beste Aufnahme je Übung bleiben auf diesem Gerät.')}
      </div>
      <section class="panel">
        <h2>Wie streng?${forWho}</h2>
        ${seg('level', pr.level, [['locker', 'Locker'], ['normal', 'Normal'], ['streng', 'Streng']])}
        <p class="muted" id="level-help"></p>
      </section>
      ${currentProfile() ? `<section class="panel">
        <h2>Wann färben sich die Noten?${forWho}</h2>
        ${seg('colors', colorTime(currentProfile()), COLOR_TIMES)}
        <p class="muted" id="colors-help">${COLOR_HELP[colorTime(currentProfile())]}</p>
      </section>` : ''}
      <section class="panel">
        <h2>Mikrofon testen</h2>
        <p class="muted">${isDrums() ? 'Zeigt, ob das Mikrofon deine Schläge hört.' : 'Zeigt den Ton, den das Mikrofon gerade hört, so wie er in den Noten steht.'}</p>
        <div class="tuner" id="tuner" hidden>
          <div class="tuner-note" id="tuner-note">–</div>
          <div class="tuner-scale"><span class="tuner-mid"></span><span class="tuner-needle" id="tuner-needle"></span></div>
          <div class="muted" id="tuner-cents">&nbsp;</div>
        </div>
        <p class="note-msg" id="tuner-msg" hidden></p>
        <button class="btn" id="tuner-btn" type="button">Mikrofon testen</button>
        ${isDrums() || isVoice() ? '' : `<p><a href="#/stimmen${simMode() ? '?sim' : ''}">${esc(instrument.short)} stimmen, mit Anleitung ›</a></p>`}
      </section>
      <section class="panel">
        <h2>Verzögerung einmessen</h2>
        <p class="muted">Einmal je Gerät, sonst wirkt jeder Einsatz zu spät. Der Ball zählt einen Takt ein, danach 6-mal genau mit dem Ball
          ${isDrums() ? 'einmal kräftig schlagen' : `einen kurzen, kräftigen Ton ${isVoice() ? 'singen („ta“)' : 'spielen'}`}, nicht auf ihn warten.</p>
        <p>Jetzt: <b id="lat">${s.latencyMs} ms</b> <span class="muted">${s.calibrated ? '(eingemessen)' : '(Standardwert)'}</span></p>
        <div class="metro" id="cal-metro" hidden></div>
        <p class="note-msg" id="cal-msg" hidden></p>
        <button class="btn" id="cal" type="button">Einmessen</button>
      </section>
      <section class="panel">
        <h2>Kammerton${forWho}</h2>
        <p class="muted">Auf welchen Ton das a' gestimmt ist. Meist 440 Hz, manche Orchester nehmen 442 Hz.</p>
        ${seg('a4', pr.a4, [[440, '440 Hz'], [442, '442 Hz']])}
      </section>`)}
      ${group('noten', `
      <div class="sw-list">
        ${sw('metro', 'Metronom beim Spielen', 'Der Ball zeigt den Takt. Eingezählt wird immer.')}
        ${sw('beatMarks', 'Schläge unter den Noten', 'Unter jedem Takt steht 1 2 3 4, genau dort, wo der Schlag liegt.')}
        ${sw('chords', 'Klavier-Akkorde', 'Über den Noten, in derselben Tonart wie die Noten.')}
      </div>
      <section class="panel">
        <h2>Akkorde schreiben</h2>
        ${seg('notation', s.notation, [['de', 'Deutsch (B, H)'], ['en', 'Englisch (Bb, B)']])}
        <p class="muted">${esc(pianoTransposeText())} Spielt das Klavier mit, hört das Mikrofon beide Instrumente. Dann „Zuhören“ ausschalten.</p>
      </section>`)}
      ${group('toene', `
      <div class="sw-list">
        ${sw('countClick', 'Klick beim Einzählen', 'Nur beim Einzählen, ab dem ersten Ton ist es still.')}
        ${sw('cheerSound', 'Jubel-Pfiff', 'Der Fink pfeift kurz, wenn etwas Neues geschafft ist. Nie beim Spielen.')}
      </div>
      <p class="muted">Nichts zu hören? Am iPad die Stummschaltung ausschalten und lauter stellen.</p>`)}
      ${group('sicherung', `
      <section class="panel">
        <h2>Sicherung</h2>
        <p class="backup-state" id="backup-state"></p>
        <p class="muted">Profile, Sterne und Übe-Verlauf stehen nur auf diesem Gerät. Eine Sicherung ist eine Datei, zum Beispiel für iCloud Drive,
          mit der du alles zurückholst. Wohin das iPad sie legt, steht dort unter Einstellungen → Safari → Downloads.</p>
        <div class="btn-row">
          <button class="btn" id="bk-save" type="button">Sicherung speichern</button>
          ${canShareFiles() ? '<button class="btn" id="bk-share" type="button">Teilen …</button>' : ''}
          <label class="btn" for="bk-file">Sicherung einspielen …</label>
          <input id="bk-file" type="file" accept=".json,application/json" hidden>
        </div>
        <p id="bk-prev"></p>
        ${storageProblem() === 'broken' ? `<div class="btn-row">
          <button class="btn" id="bk-rescue" type="button">Rettungsdatei speichern</button>
          <button class="btn danger" id="bk-over" type="button">Neu beginnen …</button></div>` : ''}
        <p class="note-msg" id="bk-msg" hidden></p>
      </section>
      <div class="sw-list">
        ${sw('recBackup', 'Aufnahmen mitsichern', 'Die Datei wird dann deutlich größer. <span id="bk-reccount"></span>')}
      </div>
      <section class="panel">
        <h2>Zwei Geräte abgleichen</h2>
        <p class="muted">Sterne, Übe-Zeiten und eigene Stücke zusammenführen, ohne etwas zu überschreiben.</p>
        <p><a class="btn" href="#/abgleich">Abgleichen ›</a></p>
      </section>
      <section class="panel">
        <h2>Notenfink auf einem anderen Gerät</h2>
        <div class="qr-row">
          <img class="qr" src="./icons/qr-notenfink.svg" alt="QR-Code zur Notenfink-Webseite" width="220" height="220">
          <div>
            <p>Mit der Kamera auf den Code zeigen und den Link antippen.</p>
            <p class="muted">Am iPad oder iPhone danach in Safari auf „Teilen“ und „Zum Home-Bildschirm“ tippen. Profile und Sterne kommen dabei nicht mit, dafür ist die Sicherung da.</p>
            <p class="qr-url">pgfp4bthk8-maker.github.io/notenfink</p>
          </div>
        </div>
      </section>`)}
      <p class="foot">Strenge und Kammerton gehören zum Profil, alles andere gilt für dieses Gerät.${simMode() ? ' <b>Simulation an.</b>' : ''}</p>
    </main>`;

  const $ = (q) => app.querySelector(q);
  const showGroup = () => {
    app.querySelectorAll('[data-group]').forEach((g) => { g.hidden = g.dataset.group !== setGroup; });
    app.querySelectorAll('[data-g]').forEach((b) => { const on = b.dataset.g === setGroup; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  };
  showGroup();
  app.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
    if ($('#cal').disabled) return;                 // Einmessen läuft
    if (tunerOff) $('#tuner-btn').click();          // Mikrofon-Test beenden
    setGroup = b.dataset.g; showGroup();
  }));
  const levelHelp = (level) => {
    const L = LEVELS[level];
    $('#level-help').textContent = `Ton bis ${centsFor(level)} Cent daneben${centsFor(level) > L.cents ? ` (bei ${instrument.short} mehr, weil die Tonhöhe schwer zu treffen ist)` : ''}, Einsatz bis ${L.onsetMs} ms zu früh oder zu spät, Ton mindestens ${Math.round(L.cover * 100)} % der Notenlänge.`;
  };
  levelHelp(pr.level);

  app.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', async () => {
    const key = b.dataset.set;
    let val = b.dataset.val;
    if (b.getAttribute('role') === 'switch') {
      val = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(val)); b.classList.toggle('on', val);
    } else b.parentElement.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    if (key === 'a4') { val = Number(val); if (listener) listener.setA4(val); }
    if (key === 'level') levelHelp(val);
    if (key === 'colors') $('#colors-help').textContent = COLOR_HELP[val];
    // Strenge und Kammerton gehören zum Profil, der Rest zum Gerät
    if ((key === 'level' || key === 'a4' || key === 'colors') && currentProfile()) {
      try { await updateProfile({ [key]: val }); } catch (e) { route(); }
    } else saveSettings({ [key]: val });
    if (key === 'recBackup') prepRecs();
  }));

  // ---------- Sicherung ----------
  const bkMsg = (text) => { $('#bk-msg').textContent = text; $('#bk-msg').hidden = !text; };
  const showBackup = async () => {
    const b = backupStatus();
    const el = $('#backup-state');
    el.className = `backup-state ${b.level}`;
    el.textContent = b.level === 'ok' ? `Alles gesichert – letzte Sicherung am ${fmtDate(b.at)}.`
      : b.level === 'empty' ? 'Noch nichts zu sichern.'
      : !b.at ? 'Noch nie gesichert.'
      : b.level === 'alert' ? `Seit ${b.days} Tagen nicht gesichert – bitte jetzt sichern (empfohlen: spätestens alle ${BACKUP_DUE_DAYS} Tage).`
      : `Neue Übe-Ergebnisse seit der letzten Sicherung am ${fmtDate(b.at)}.`;
    const prev = await previousInfo();
    $('#bk-prev').innerHTML = prev ? `<button class="btn" id="bk-restore" type="button">Stand von vor dem Einspielen zurückholen (${esc(fmtDate(prev.saved))}, ${prev.profiles} ${prev.profiles === 1 ? 'Profil' : 'Profile'}) …</button>` : '';
    const r = $('#bk-restore');
    if (r) r.addEventListener('click', async () => {
      if (!confirm('Den Stand von vor dem letzten Einspielen zurückholen?\n\nDer jetzige Stand wird dabei selbst beiseitegelegt – du kannst also wieder zurücktauschen.')) return;
      try { await restorePrevious(); bkMsg('Der vorherige Stand ist zurück.'); } catch (e) { bkMsg('Zurückholen hat nicht geklappt.'); }
      showBackup();
    });
  };
  showBackup();
  // Aufnahmen für die Sicherung vorher holen – Teilen muss direkt im Fingertipp passieren (Safari)
  let recCache = null;
  const prepRecs = async () => {
    recCache = null;
    const n = await recordingCount();
    $('#bk-reccount').textContent = n ? `(${n} ${n === 1 ? 'Aufnahme' : 'Aufnahmen'} auf diesem Gerät)` : '(noch keine Aufnahmen)';
    if (loadSettings().recBackup && n) { try { recCache = await recordingsForBackup(); } catch (e) { recCache = null; } }
  };
  prepRecs();
  const backupText = () => exportBackup(loadSettings().recBackup ? recCache : null);

  $('#bk-save').addEventListener('click', () => {
    downloadText(backupFileName(), backupText());
    markBackupDone();
    bkMsg('Sicherung gespeichert. Am iPad liegt sie im Download-Ordner, den du in Safari eingestellt hast.');
    showBackup();
  });
  const share = $('#bk-share');
  if (share) share.addEventListener('click', async () => {
    const file = new File([backupText()], backupFileName(), { type: 'application/json' });
    try {
      await navigator.share({ files: [file], title: 'Notenfink-Sicherung' });
      markBackupDone();
      bkMsg('Sicherung weitergegeben.');
    } catch (e) {
      if (e && e.name === 'AbortError') return;   // abgebrochen: zählt nicht als gesichert
      downloadText(file.name, backupText());
      markBackupDone();
      bkMsg('Teilen ging nicht – die Sicherung wurde stattdessen gespeichert.');
    }
    showBackup();
  });
  $('#bk-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!confirm(`Sicherung „${f.name}“ einspielen?\n\nAlle Profile, Sterne und der Übe-Verlauf auf diesem Gerät werden durch die Sicherung ersetzt. Der bisherige Stand wird beiseitegelegt und lässt sich hier wieder zurückholen.`)) return;
    try {
      const r = await importBackup(await f.text());
      const cur = getState().profiles.find((p) => p.id === loadSettings().profileId) || getState().profiles[0];
      saveSettings({ profileId: cur ? cur.id : null });
      bkMsg(`Sicherung eingespielt: ${r.profiles} ${r.profiles === 1 ? 'Profil' : 'Profile'}${r.recordings ? `, ${r.recordings} ${r.recordings === 1 ? 'Aufnahme' : 'Aufnahmen'}` : ''}.`);
      prepRecs();
    } catch (err) { bkMsg(err.message || 'Einspielen hat nicht geklappt.'); }
    showBackup();
  });
  const rescue = $('#bk-rescue');
  if (rescue) rescue.addEventListener('click', () => {
    const t = rescueText();
    if (t) downloadText(`notenfink-backup-rettung-${Date.now()}.json`, t);
  });
  const over = $('#bk-over');
  if (over) over.addEventListener('click', async () => {
    if (!confirm('Mit leeren Daten neu beginnen?\n\nDie beschädigten Daten werden vorher in der App beiseitegelegt. Am sichersten: vorher „Rettungsdatei speichern“.')) return;
    try { await startOver(); } catch (e) { /* bleibt beim Hinweis */ }
    route();
  });

  // Mikrofon testen (einfaches Stimmgerät)
  let tunerOff = null;
  $('#tuner-btn').addEventListener('click', async () => {
    if (tunerOff) { tunerOff(); tunerOff = null; closeListener(); $('#tuner').hidden = true; $('#tuner-btn').textContent = 'Mikrofon testen'; return; }
    try {
      const l = await getListener();
      l.setA4(prefs().a4);
      $('#tuner').hidden = false; $('#tuner-msg').hidden = true;
      $('#tuner-btn').textContent = 'Test beenden';
      if (l.sim) l.sim.play([{ at: performance.now() + 200, dur: 4000, midi: 67.1 }]);
      let last = 0;
      if (isDrums()) {
        const finder = createHitFinder(0);
        let n = 0;
        $('#tuner .tuner-scale').hidden = true;
        $('#tuner-cents').textContent = 'Schlag ein paar Mal auf die Trommel.';
        tunerOff = l.onFrame((f) => { if (finder(f, 0.01) != null) { n++; $('#tuner-note').textContent = `🥁 ${n}`; $('#tuner-cents').textContent = n === 1 ? 'Schlag gehört' : `${n} Schläge gehört`; } });
        cleanup.push(() => { if (tunerOff) tunerOff(); });
        return;
      }
      tunerOff = l.onFrame((f) => {
        if (f.t - last < 80) return;
        last = f.t;
        if (f.midi == null) { $('#tuner-note').textContent = '–'; $('#tuner-cents').innerHTML = '&nbsp;'; $('#tuner-needle').style.left = '50%'; return; }
        const cents = Math.round((f.midi - Math.round(f.midi)) * 100);
        $('#tuner-note').textContent = noteName(f.midi);
        $('#tuner-cents').textContent = cents === 0 ? 'genau' : `${cents > 0 ? '+' : ''}${cents} Cent ${cents > 0 ? '(zu hoch)' : '(zu tief)'}`;
        $('#tuner-needle').style.left = `${50 + cents}%`;
      });
      cleanup.push(() => { if (tunerOff) tunerOff(); });
    } catch (e) { $('#tuner-msg').textContent = micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); $('#tuner-msg').hidden = false; }
  });

  // Einmessen (seit 0.6.0): Der Metronom-Ball zählt langsam einen Takt ein (4 × 1,2 s), danach spielt das Kind
  // 6 kurze Töne genau mit dem Ball. Mit dem Ball sieht es den Schlag kommen und spielt mit, statt auf ein
  // Aufleuchten zu reagieren (Reaktionszeit ≈ 200 ms hätte die Messung verfälscht). Lange Pausen wegen Hall im Zimmer.
  $('#cal').addEventListener('click', async () => {
    const btn = $('#cal'), out = $('#cal-msg'), metro = $('#cal-metro');
    let l;
    try { l = await getListener(); } catch (e) { out.textContent = micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); out.hidden = false; return; }
    btn.disabled = true;
    const COUNT = 4, TONES = 6, MS = 1200, t0 = performance.now() + 600;
    const frames = [];
    const off = l.onFrame((f) => frames.push(f));
    if (l.sim) { const at = Array.from({ length: TONES }, (_, i) => ({ at: t0 + (COUNT + i) * MS, dur: 300, midi: 67 })); if (isDrums()) l.sim.hit(at); else l.sim.play(at); }
    const stopMetro = startMetro(metro, { t0, beatMs: MS, count: COUNT, countIn: COUNT }, { keepRunning: true });
    cleanup.push(stopMetro);
    out.textContent = `Erst einzählen, dann bei jeder Landung des Balls ${isDrums() ? 'einmal schlagen' : 'einen kurzen Ton spielen'}.`;
    out.hidden = false;
    setTimeout(() => { out.textContent = `Jetzt mitspielen: 6 ${isDrums() ? 'Schläge' : 'kurze Töne'}, genau mit dem Ball.`; }, t0 + (COUNT - 0.5) * MS - performance.now());
    setTimeout(() => {
      off();
      stopMetro();
      // Raumgeräusch aus den ersten Zählschlägen (da spielt noch niemand)
      const quiet = frames.filter((f) => f.t < t0 + (COUNT - 1) * MS).map((f) => f.rms).sort((a, b) => a - b);
      if (quiet.length > 5) l.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      // Schlagzeug: Schläge statt Töne suchen (dieselbe Erkennung wie beim Üben)
      const finder = createHitFinder(0);
      const onsets = isDrums() ? frames.map((f) => finder(f, Math.max(0.006, l.gate))).filter((t) => t != null) : findOnsets(frames, l.gate);
      const offs = [];
      for (let i = 0; i < TONES; i++) {
        const beat = t0 + (COUNT + i) * MS;
        const hit = onsets.find((t) => t >= beat - 250 && t <= beat + 500);
        if (hit != null) offs.push(hit - beat);
      }
      btn.disabled = false;
      if (offs.length < 4) {
        out.textContent = `Hat nicht geklappt: nur ${offs.length} von ${TONES} ${isDrums() ? 'Schlägen' : 'Tönen'} gehört. Bitte noch einmal – ${isDrums() ? 'einzelne, kräftige Schläge' : 'kurze, kräftige Töne'}, genau mit dem Ball.`;
        out.hidden = false;
        return;
      }
      offs.sort((a, b) => a - b);
      const ms = Math.max(0, Math.min(400, Math.round(offs[Math.floor(offs.length / 2)])));
      saveSettings({ latencyMs: ms, calibrated: true });
      $('#lat').textContent = `${ms} ms`;
      $('#lat').nextElementSibling.textContent = '(eingemessen)';
      out.textContent = `Fertig: ${offs.length} von ${TONES} ${isDrums() ? 'Schlägen' : 'Tönen'} gehört, Verzögerung ${ms} ms.`;
      out.hidden = false;
    }, t0 + (COUNT + TONES) * MS + 500 - performance.now());
  });
}

// ---------- Navigation ----------
let routeSeq = 0;
async function route() {
  const seq = ++routeSeq;
  if (shownTab) scrollOf[shownTab] = window.scrollY;   // Bereich verlassen: Rollstelle merken
  const cameFrom = shownTab;
  if (player) { player.destroy(); player = null; }
  cleanup.forEach((fn) => { try { fn(); } catch (e) { /* egal */ } });
  cleanup = [];
  closeListener();   // Mikrofon nur an, solange eine Ansicht es braucht
  await refresh();   // hat ein anderes Fenster inzwischen gespeichert?
  if (seq !== routeSeq) return;   // inzwischen weiternavigiert
  const path = (location.hash || '#/').slice(2).split('?')[0];
  const parts = path.split('/');
  shownTab = null;
  window.scrollTo({ top: 0 });
  const noProfile = !getState().profiles.length && !storageProblem();
  applyLook();
  drawNav(noProfile ? null : navTab(parts));
  // Schlagzeug: Seiten, die Tonhöhen brauchen, führen zur Startseite
  if (isDrums() && !noProfile && (['lied', 'stufe', 'stueck', 'import', 'teilen', 'noten', 'problemtoene', 'aufwaermen', 'stimmen', 'blitz', 'begleiten', 'akkord-test', 'klavier'].includes(parts[0])
    || (parts[0] === 'gehoer' && parts[1] !== 'quiz'))) { location.replace('#/'); return; }
  // Gesang: kein Stimmen, kein Noten-Blitz (einzelne Töne ohne Bezugston trifft nur, wer das absolute Gehör hat)
  if (isVoice() && !noProfile && ['stimmen', 'blitz'].includes(parts[0])) { location.replace('#/'); return; }
  if (parts[0] === 'begleiten') pathMode = /^sm-/.test(parts[1] || '') ? 'muster' : 'griffe';
  if (parts[0] === 'schlagmuster') pathMode = 'muster';
  if (parts[0] === 'einstellungen') { keepAwake(false); viewSettings(); }
  else if (noProfile) { keepAwake(false); markNewsSeen(); viewWelcome(); }
  else if (parts[0] === 'lied' && parts[1]) viewSong(decodeURIComponent(parts[1]));
  else if (parts[0] === 'profile') { keepAwake(false); viewProfiles(); }
  else if (parts[0] === 'stufe' && parts[1]) { keepAwake(false); viewStage(Number(parts[1])); }
  else if (parts[0] === 'schreiben') { keepAwake(false); viewWrite(); }
  else if (parts[0] === 'stueck' && parts[1] === 'neu') { keepAwake(false); createPiece(); }
  else if (parts[0] === 'stueck' && parts[1]) { keepAwake(false); cleanup.push(viewEditor(app, decodeURIComponent(parts[1]))); }
  else if (parts[0] === 'gehoer' && parts[1]) {
    keepAwake(true);
    const p = currentProfile();
    cleanup.push(viewEar(app, parts[1], {
      profile: p, prefs: prefs(), transpose: instrument.transpose, stage: currentStage(p),
      getListener, sim: simMode(), micError,
    }));
  }
  else if (parts[0] === 'problemtoene') { keepAwake(false); viewProblems(); }
  else if (parts[0] === 'bericht') {
    keepAwake(false);
    cleanup.push(viewReport(app, { profile: currentProfile(), getState, titleOf, instrumentName: instrument.name }));
  }
  else if (parts[0] === 'teilen') {
    keepAwake(false);
    cleanup.push(viewShare(app, { only: new URLSearchParams(location.hash.split('?')[1] || '').get('stueck'),
      visible: pieceVisible, download: downloadText, canShare: canShareFiles() }));
  }
  else if (parts[0] === 'abgleich') {   // Geräte abgleichen (seit 0.81.0)
    keepAwake(false);
    cleanup.push(viewSync(app, { download: downloadText, canShare: canShareFiles(), onMerged: () => applyLook() }));
  }
  else if (parts[0] === 'akkordblatt') {   // Akkordblätter (seit 0.93.0)
    if (isDrums() || isNatural() || !currentProfile()) { location.replace('#/'); return; }
    keepAwake(false);
    cleanup.push(viewSheet(app, { guitar: isGuitar(), id: parts[1] ? decodeURIComponent(parts[1]) : '', notation: loadSettings().notation, getState, mutate }));
  }
  else if (parts[0] === 'import') {   // MusicXML (seit 0.81.0)
    keepAwake(false);
    const bass = readsBass();
    cleanup.push(viewImport(app, { mutate, clef: bass ? 'bass' : instrument.piece || 'treble', transpose: bass ? 0 : instrument.piece ? trebleKind(instrument.piece).tr : instrument.transpose,
      dative: `${instrument.neuter ? 'deinem' : 'deiner'} ${instrument.short}` }));
  }
  else if (parts[0] === 'noten' && parts[1]) {   // Notenblatt drucken (seit 0.73.0)
    keepAwake(false);
    const id = canonId(decodeURIComponent(parts[1]));
    const song = songFor(id);
    if (!song || song.empty) { location.replace('#/'); return; }
    cleanup.push(viewPrint(app, { id, song: isVoice() ? { ...song, abc: sungAbc(song.abc, id) } : song, hasChords: hasChordSyms(song.abc), instrumentName: instrument.name }));
  }
  else if (parts[0] === 'klavier' && parts[1]) {   // Klavier begleiten (seit 0.86.0)
    const p = currentProfile(), s = loadSettings(), mine = choiceOf(p || {});
    if (isDrums() || isNatural()) { location.replace('#/'); return; }
    if (parts[1].startsWith('ab-')) {   // eigenes Akkordblatt (seit 0.103.0)
      const id = decodeURIComponent(parts[1]).slice(3), x = sheetsOf(getState()).find((y) => y.id === id);
      if (!x) { location.replace('#/lieder'); return; }
      keepAwake(true);
      cleanup.push(viewPianoSheet(app, { id, sheet: cleanSheet(x), profile: p, settings: s, onPlayer: (y) => { player = y; }, reroute: route }));
      return;
    }
    // Anderes Melodie-Instrument als im Profil: gilt nur für diese Seite, applyLook() stellt beim nächsten Wechsel zurück
    const choice = s.pianoInst || mine;
    if (choice !== mine) { const c = choiceFields(choice); instrument = setInstrument(c.instrument, c.clef, p && p.fingers); }
    const asked = decodeURIComponent(parts[1]), id = pianoId(asked), song = id && songFor(id);
    if (!song || song.empty || !hasChordSyms(song.abc)) {
      if (choice !== mine) { saveSettings({ pianoInst: '' }); route(); return; }   // gibt es für das gewählte Instrument nicht
      location.replace('#/'); return;
    }
    keepAwake(true);
    cleanup.push(viewPiano(app, {
      id, song, abc: sungAbc(song.abc, id), title: song.title.replace(/ · Stimme [AB]$/, ''), inst: instrument, own: choice === mine,
      profile: p, settings: s, marks: s.noteMarks && !hasGrips() ? 'name' : s.noteMarks,
      pickerHtml: instSelectSmall('id="piano-inst" role="group" aria-label="Melodie-Instrument"', choice, PIANO_CHOICES),
      wirePicker: (root, pick) => wireInstPickers(root, (v) => pick(v === mine ? '' : v)),
      onPlayer: (x) => { player = x; }, mutate, recordPlay, reroute: route,
    }));
  }
  else if (parts[0] === 'neu') { keepAwake(false); viewNews(); }
  else if (parts[0] === 'sterne') { keepAwake(false); cleanup.push(viewStars(app, { profile: currentProfile(), getState, titleOf })); }
  else if (parts[0] === 'album') {
    keepAwake(false);
    cleanup.push(viewAlbum(app, { profile: currentProfile(), mutate, getState, onWear: (w) => setFinchWear(w) }));
  }
  else if (parts[0] === 'reise') {   // Finken-Reise (seit 0.78.0); ?test=<Kilometer> = nur ansehen, speichert nichts
    keepAwake(false);
    const t = /[?&]test(?:=(\d+))?/.exec(location.hash);
    cleanup.push(viewReise(app, { profile: currentProfile(), mutate, getState, songFor, test: t ? Number(t[1] || 0) : null,
      songId: (s) => (instrument.natural || instrument.drums ? null : canonId(s)) }));
  }
  else if (parts[0] === 'silvester') { keepAwake(false); cleanup.push(viewSilvester(app, { profile: currentProfile(), mutate, getState })); }
  else if (parts[0] === 'aufwaermen') {
    if (isGuitar()) { location.replace('#/'); return; }   // Gitarre: Aufwärmen kommt später (Plan docs/plan-gitarre.md)
    keepAwake(true);
    const p = currentProfile();
    cleanup.push(viewWarmup(app, { profile: p, prefs: prefs(), stage: currentStage(p), getListener, sim: simMode(), micError, transpose: instrument.transpose }));
  }
  else if (parts[0] === 'stimmen') {
    keepAwake(true);
    cleanup.push(viewTuner(app, { getListener, a4: prefs().a4, transpose: instrument.transpose, sim: simMode(), micError }));
  }
  else if (parts[0] === 'begleiten') {   // Gitarre begleiten (seit 0.55.0)
    const p = currentProfile();
    if (!isGuitar()) { location.replace('#/'); return; }
    if (parts[1]) {
      keepAwake(true);
      cleanup.push(viewAccompany(app, { id: decodeURIComponent(parts[1]), profile: p, prefs: prefs(), settings: loadSettings(), getListener, sim: simMode(), micError,
        mutate, recordPlay, earnItems, starsHtml, reroute: route, download: downloadText, version: APP_VERSION }));
    } else { keepAwake(false); cleanup.push(viewAccStages(app, { profile: p, mutate, getState, reroute: route })); }
  }
  else if (parts[0] === 'schlagmuster' || parts[0] === 'einstieg') {   // Schlagmuster: Gitarre (seit 0.89.0), Einstiegstest für alle
    const p = currentProfile();
    if (!p || (parts[0] === 'schlagmuster' && !isGuitar())) { location.replace('#/'); return; }
    keepAwake(parts[0] === 'einstieg');
    cleanup.push(parts[0] === 'einstieg'
      ? viewPlacement(app, { profile: p, prefs: prefs(), settings: loadSettings(), getListener, sim: simMode(), micError, mutate, recordPlay, earnItems, starsHtml, reroute: route, onPlaced: () => { pathMode = 'muster'; location.hash = '#/pfad'; } })
      : viewStrumStages(app, { profile: p, getState }));
  }
  else if (parts[0] === 'trommeln') {   // Schlagzeug (seit 0.81.0)
    const p = currentProfile();
    if (!isDrums() || !p) { location.replace('#/'); return; }
    if (parts[1]) {
      keepAwake(true);
      cleanup.push(viewDrum(app, { id: decodeURIComponent(parts[1]), profile: p, prefs: prefs(), settings: loadSettings(), getListener, sim: simMode(), micError, mutate, recordPlay, starsHtml, reroute: route }));
    } else { keepAwake(false); cleanup.push(viewDrumStages(app, { profile: p, mutate, getState, reroute: route })); }
  }
  else if (parts[0] === 'akkord-test') {   // Gitarre (seit 0.54.0): welchen Akkord hört die App?
    keepAwake(true);
    cleanup.push(viewChordTest(app, { getListener, a4: prefs().a4, latencyMs: loadSettings().latencyMs, sim: simMode(), micError }));
  }
  else if (parts[0] === 'instrument') { keepAwake(false); cleanup.push(viewInstrument(app, { profile: currentProfile(), tab: parts[1] || '', level: prefs().level })); }
  else if (parts[0] === 'dirigent') { keepAwake(true); cleanup.push(viewConductor(app, { profile: currentProfile(), tab: parts[1] || '', level: prefs().level, songs: conductSongs() })); }
  else if (parts[0] === 'zeichen') { keepAwake(false); cleanup.push(viewSigns(app, { profile: currentProfile(), tab: parts[1] || '', level: prefs().level })); }
  else if (parts[0] === 'blitz') {
    keepAwake(true);
    const q = /(?:^|&)ton=([\d,]+)/.exec(location.hash.split('?')[1] || '');
    cleanup.push(viewBlitz(app, {
      profile: currentProfile(), prefs: prefs(), getListener, sim: simMode(), micError,
      prefer: q ? q[1].split(',').map(Number).filter((m) => m > 40 && m < 90) : [],
    }));
  }
  else {
    keepAwake(false);
    const tab = isTabPage() ? TAB_OF[parts[0]] : 'heute';
    const back = !cameFrom && lastTab === tab && tab !== 'heute';   // aus einem Lied zurück: dieselbe Stelle der Liste
    lastTab = shownTab = tab;
    if (nav.hidden) drawNav(noProfile ? null : tab);
    TAB_VIEWS[tab]();
    if (back) window.scrollTo({ top: scrollOf[tab] || 0 });
  }
}
window.addEventListener('hashchange', route);
document.addEventListener('click', primeCheer, true);   // Jubel-Pfiff: Ton-Kanal im ersten Fingertipp holen (Safari)
initStore().then(route, route);

// ---------- Offline-Betrieb ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Ist kurz nach dem Start eine neue Version fertig geladen, lädt sich die App einmal neu –
  // aber nur in den vier Bereichen und in den ersten 30 Sekunden, nie mitten im Üben.
  const hadWorker = !!navigator.serviceWorker.controller;
  const startedAt = Date.now();
  let reloaded = false;
  try { reloaded = sessionStorage.getItem('nf-reloaded') === '1'; sessionStorage.removeItem('nf-reloaded'); } catch (e) { /* egal */ }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker || reloaded) return;
    if (Date.now() - startedAt > 30000 || document.visibilityState !== 'visible') return;
    if (!isTabPage()) return;
    reloaded = true;
    try { sessionStorage.setItem('nf-reloaded', '1'); } catch (e) { return; }
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
