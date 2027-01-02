// Service Worker: macht die App offline-fähig (übernommen aus SoulTape Stage).
// Bei jeder neuen Version CACHE hochzählen – dann lädt das iPad die neuen Dateien
// still im Hintergrund, ohne Pop-up. Beim nächsten Start ist die neue Version aktiv.
// Neue Dateien immer in FILES eintragen, sonst fehlen sie offline.
const CACHE = 'notenfink-v0.108.0';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './CHANGELOG.md',
  './js/app.js', './js/chord-sheet.js', './js/sheet-view.js', './js/songs.js', './js/player.js', './js/finch.js',
  './js/pitch.js', './js/listen.js', './js/judge.js', './js/reveal.js', './js/path-map.js', './js/instrument-view.js', './js/conduct.js', './js/conductor.js', './js/instrument-data.js', './js/settings.js', './js/metronome.js', './js/store.js', './js/chords.js', './js/exercises.js', './js/pieces.js', './js/editor.js', './js/edit-ops.js', './js/ear.js', './js/ear-view.js', './js/click.js', './js/orchestra.js', './js/orchestra-scores.js', './js/orchestra-xmas.js', './js/beatmarks.js', './js/intervals.js', './js/notehelp.js', './js/blitz.js', './js/blitz-view.js', './js/notemarks.js', './js/loop.js', './js/problems.js', './js/recordings.js', './js/warmup.js', './js/tap.js', './js/today.js', './js/practice-bar.js', './js/fx-audio.js', './js/album.js', './js/report.js', './js/stars.js', './js/xmas.js', './js/silvester.js', './js/reise.js', './js/reise-orte.js', './js/tuner.js', './js/duets.js', './js/concert.js', './js/cello-songs.js', './js/cello-bass.js', './js/news.js', './js/inst-icons.js', './js/piano-accomp.js', './js/piano-sheet.js', './js/piano-view.js', './js/piano-chords.js', './js/guitar-songs.js', './js/recorder-songs.js', './js/guitar-chords.js', './js/chord-view.js', './js/accompany.js', './js/acc-view.js', './js/strum.js', './js/pattern-play.js', './js/signs.js', './js/chord-tap.js', './js/placement.js', './js/mixdown.js', './js/jumps.js', './js/cheer.js', './js/share.js', './js/musicxml.js', './js/score-import.js', './js/import-view.js', './js/drums.js', './js/lyrics.js', './js/song-path.js', './js/merge.js', './js/sync-view.js', './js/drum-view.js', './js/transpose.js', './js/print-view.js',
  './lib/abcjs-basic-min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/qr-notenfink.svg',
];
// Trompetenklang zum Vorspielen: ein MP3 je Ton, klingend E3 bis G5 (MIDI 52–79), Namen wie in abcjs (C4, Db4 …)
const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
for (let m = 52; m <= 79; m++) FILES.push(`./sounds/trumpet-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Flügelhorn-Klang für ruhige Stücke (seit 0.85.0, tools/make-trumpet.py), gleicher Umfang
for (let m = 52; m <= 79; m++) FILES.push(`./sounds/flugelhorn-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Posaunenklang (seit 0.38.0): klingend E2 bis G4 (MIDI 40–67) = notiert fis bis a'' für die Posaune in B
for (let m = 40; m <= 67; m++) FILES.push(`./sounds/trombone-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Klarinettenklang (seit 0.39.0): klingend D3 bis B5 (MIDI 50–82) = notiert e bis c''' für die Klarinette in B
for (let m = 50; m <= 82; m++) FILES.push(`./sounds/clarinet-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Cello (seit 0.45.0): klingend C2–A4
for (let m = 36; m <= 69; m++) FILES.push(`./sounds/cello-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Gitarre (seit 0.53.0, Konzertgitarre mit Nylonsaiten): klingend E2–G5 = notiert e bis g'''
for (let m = 40; m <= 79; m++) FILES.push(`./sounds/acoustic_guitar_nylon-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Western-Gitarre (seit 0.87.0, selbst gerechnet mit tools/make-steel-guitar.py): gleicher Umfang
for (let m = 40; m <= 79; m++) FILES.push(`./sounds/acoustic_guitar_steel-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Klavier für die Begleitung im Kopfhörer-Modus (seit 0.56.0): klingend C2–C5
// Blockflöte (seit 0.71.0): klingend C5–D7
for (let m = 72; m <= 98; m++) FILES.push(`./sounds/recorder-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
for (let m = 36; m <= 72; m++) FILES.push(`./sounds/acoustic_grand_piano-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);

// Orchester (seit 0.75.0, daraus auch Oboe und Fagott) und Saxofone (seit 0.97.0): zusammen etwa 10 MB. Diese Klänge ändern sich nie und liegen deshalb in einem eigenen
// Zwischenspeicher, der bei einer neuen Version bleibt. Kommen Töne dazu: hier eintragen, geladen wird nur, was fehlt.
// Geht dabei etwas schief, kommt die neue Version trotzdem – fehlende Töne holt die App beim Abspielen.
const SOUND_CACHE = 'notenfink-orchester';
const SOUNDS = [];
[['string_ensemble_1', 43, 88], ['french_horn', 41, 77], ['flute', 60, 91], ['timpani', 36, 60], ['oboe', 58, 86], ['bassoon', 34, 67],
  ['tuba', 28, 55], ['contrabass', 28, 55], ['orchestral_harp', 36, 88], ['percussion', 36, 36], ['percussion', 38, 38], ['percussion', 49, 49], ['percussion', 57, 57], ['percussion', 81, 81], ['percussion', 83, 83], ['glockenspiel', 72, 108],
  ['alto_sax', 49, 82], ['tenor_sax', 41, 77]].forEach(([dir, lo, hi]) => {
  for (let m = lo; m <= hi; m++) SOUNDS.push(`./sounds/${dir}-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
});
const soundUrls = new Set(SOUNDS.map((f) => new URL(f, location.href).pathname));
async function loadSounds() {
  const c = await caches.open(SOUND_CACHE);
  const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
  const missing = SOUNDS.filter((f) => !have.has(new URL(f, location.href).pathname));
  await Promise.all(missing.map((f) => c.add(f).catch(() => {})));
}

// Dateien immer frisch vom Server holen (cache: 'reload'). GitHub Pages erlaubt dem Browser,
// Dateien 10 Minuten zwischenzuspeichern – ohne 'reload' könnte eine alte Datei im neuen Cache landen.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => loadSounds().catch(() => {}))
    .then(() => self.skipWaiting()));
});

// Nur eigene alte Stände löschen: Die anderen Apps unter derselben Internetadresse teilen sich diesen Speicher.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('notenfink-') && k !== CACHE && k !== SOUND_CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Erst aus dem Cache (schnell & offline), dann im Hintergrund aktualisieren.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (soundUrls.has(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open(SOUND_CACHE).then(async (c) => {
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const r = await fetch(e.request.url);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request.url, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || c.match('./index.html');
  }));
});
