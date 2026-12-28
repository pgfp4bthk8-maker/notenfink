// Service Worker: macht die App offline-fähig (übernommen aus SoulTape Stage).
// Bei jeder neuen Version CACHE hochzählen – dann lädt das iPad die neuen Dateien
// still im Hintergrund, ohne Pop-up. Beim nächsten Start ist die neue Version aktiv.
// Neue Dateien immer in FILES eintragen, sonst fehlen sie offline.
const CACHE = 'notenfink-v0.73.0';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './CHANGELOG.md',
  './js/app.js', './js/songs.js', './js/player.js', './js/finch.js',
  './js/pitch.js', './js/listen.js', './js/judge.js', './js/settings.js', './js/metronome.js', './js/store.js', './js/chords.js', './js/exercises.js', './js/pieces.js', './js/editor.js', './js/ear.js', './js/ear-view.js', './js/click.js', './js/beatmarks.js', './js/intervals.js', './js/notehelp.js', './js/blitz.js', './js/blitz-view.js', './js/notemarks.js', './js/loop.js', './js/problems.js', './js/recordings.js', './js/warmup.js', './js/tap.js', './js/album.js', './js/report.js', './js/stars.js', './js/xmas.js', './js/tuner.js', './js/duets.js', './js/concert.js', './js/cello-songs.js', './js/cello-bass.js', './js/news.js', './js/inst-icons.js', './js/piano-accomp.js', './js/guitar-songs.js', './js/recorder-songs.js', './js/guitar-chords.js', './js/chord-view.js', './js/accompany.js', './js/acc-view.js', './js/mixdown.js', './js/jumps.js', './js/cheer.js', './js/share.js', './js/transpose.js', './js/print-view.js',
  './lib/abcjs-basic-min.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/qr-notenfink.svg',
];
// Trompetenklang zum Vorspielen: ein MP3 je Ton, klingend E3 bis G5 (MIDI 52–79), Namen wie in abcjs (C4, Db4 …)
const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
for (let m = 52; m <= 79; m++) FILES.push(`./sounds/trumpet-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Posaunenklang (seit 0.38.0): klingend E2 bis G4 (MIDI 40–67) = notiert fis bis a'' für die Posaune in B
for (let m = 40; m <= 67; m++) FILES.push(`./sounds/trombone-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Klarinettenklang (seit 0.39.0): klingend D3 bis B5 (MIDI 50–82) = notiert e bis c''' für die Klarinette in B
for (let m = 50; m <= 82; m++) FILES.push(`./sounds/clarinet-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Cello (seit 0.45.0): klingend C2–A4
for (let m = 36; m <= 69; m++) FILES.push(`./sounds/cello-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Gitarre (seit 0.53.0, Konzertgitarre mit Nylonsaiten): klingend E2–G5 = notiert e bis g'''
for (let m = 40; m <= 79; m++) FILES.push(`./sounds/acoustic_guitar_nylon-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
// Klavier für die Begleitung im Kopfhörer-Modus (seit 0.56.0): klingend C2–C5
// Blockflöte (seit 0.71.0): klingend C5–D7
for (let m = 72; m <= 98; m++) FILES.push(`./sounds/recorder-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);
for (let m = 36; m <= 72; m++) FILES.push(`./sounds/acoustic_grand_piano-mp3/${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}.mp3`);

// Dateien immer frisch vom Server holen (cache: 'reload'). GitHub Pages erlaubt dem Browser,
// Dateien 10 Minuten zwischenzuspeichern – ohne 'reload' könnte eine alte Datei im neuen Cache landen.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Erst aus dem Cache (schnell & offline), dann im Hintergrund aktualisieren.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request.url, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || c.match('./index.html');
  }));
});
