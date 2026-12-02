// Notenfink – Oberfläche und Navigation.
// Ansichten über den Hash: #/ (Liederliste), #/lied/<id> (Üben).

import { SONGS, GROUPS, songById } from './songs.js';
import { createPlayer } from './player.js';
import { finchSvg } from './finch.js';

export const APP_VERSION = '0.1.0';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Tempo je Lied in Prozent, nur für diese Sitzung (dauerhaftes Speichern kommt mit den Profilen)
const TEMPO_MIN = 40, TEMPO_MAX = 100, TEMPO_STEP = 5, TEMPO_START = 60;
const tempoOf = new Map();

let player = null;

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
  if (document.visibilityState === 'visible' && location.hash.startsWith('#/lied/')) keepAwake(true);
  if (document.visibilityState === 'hidden' && player) player.stop();   // App verlassen → anhalten
});

// ---------- Liederliste ----------
function viewHome() {
  const groups = GROUPS.map((g) => {
    const cards = SONGS.filter((s) => s.group === g.id).map((s) => `
      <a class="card" href="#/lied/${esc(s.id)}">
        <span class="card-title">${esc(s.title)}</span>
        <span class="card-meta">${esc(s.key)} · ${esc(timeSig(s.abc))}</span>
      </a>`).join('');
    return `<section><h2>${esc(g.title)}</h2><div class="cards">${cards}</div></section>`;
  }).join('');
  app.innerHTML = `
    <header class="home-head">
      ${finchSvg(96)}
      <div>
        <h1>Notenfink</h1>
        <p class="lead">Was möchtest du heute spielen?</p>
      </div>
    </header>
    <main class="home">${groups}</main>
    <footer class="foot">Notenfink ${APP_VERSION} · Noten für Trompete in B</footer>`;
}

const timeSig = (abc) => {
  const m = /^M:\s*(\S+)/m.exec(abc);
  const v = m ? m[1] : '4/4';
  return (v === 'C|' ? '2/2' : v === 'C' ? '4/4' : v) + '-Takt';
};

// ---------- Üben ----------
function viewSong(id) {
  const song = songById(id);
  if (!song) { location.hash = '#/'; return; }
  if (!tempoOf.has(id)) tempoOf.set(id, TEMPO_START);

  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">${esc(song.title)}</h1>
    </header>
    <div class="controls">
      <button class="play" id="play" type="button">▶ Los</button>
      <div class="tempo">
        <div class="tempo-row">
          <button class="step" id="slower" type="button" aria-label="Langsamer">−</button>
          <input id="tempo" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}" step="${TEMPO_STEP}" value="${tempoOf.get(id)}" aria-label="Tempo">
          <button class="step" id="faster" type="button" aria-label="Schneller">+</button>
        </div>
        <div class="tempo-label" id="tempo-label"></div>
      </div>
      <div class="count" id="count" aria-live="polite" hidden></div>
    </div>
    <main class="sheet"><div id="notes"></div></main>
    <p class="info">${esc(song.key)} · Vorzeichen: ${esc(song.signs)} · Tonumfang ${esc(song.range)}<br>
      <span class="src">${esc(song.source)}</span></p>
    <div class="done" id="done" hidden>
      <div class="done-box">
        ${finchSvg(120, 'happy')}
        <p class="done-text">Geschafft!</p>
        <div class="done-buttons">
          <button class="play" id="again" type="button">↺ Nochmal</button>
          <a class="btn" href="#/">Andere Lieder</a>
        </div>
      </div>
    </div>`;

  const $ = (s) => app.querySelector(s);
  const playBtn = $('#play'), tempo = $('#tempo'), label = $('#tempo-label'), count = $('#count'), done = $('#done');
  const tempoBox = app.querySelector('.tempo');

  const showTempo = () => {
    const p = Number(tempo.value);
    tempoOf.set(id, p);
    const bpm = Math.round(song.qpm * p / 100);
    label.innerHTML = `Tempo <b>${p} %</b> <span class="muted">· ♩ = ${bpm}${p === TEMPO_MAX ? ' · Zieltempo' : ''}</span>`;
  };
  const setTempo = (p) => { tempo.value = String(Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, p))); showTempo(); };

  player = createPlayer($('#notes'), song, {
    // Der Vorzähler steht während des Zählens an der Stelle des Tempo-Reglers – so verrutschen die Noten nicht
    onCount(n, total) {
      if (!n) { count.hidden = true; tempoBox.hidden = false; return; }
      count.hidden = false; tempoBox.hidden = true;
      count.innerHTML = Array.from({ length: total }, (_, i) => `<span class="dot${i < n ? ' hit' : ''}">${i + 1}</span>`).join('');
    },
    onState(s) {
      const playing = s === 'play';
      playBtn.textContent = playing ? '■ Stopp' : '▶ Los';
      playBtn.classList.toggle('stop', playing);
      [tempo, $('#slower'), $('#faster')].forEach((b) => { b.disabled = playing; });
      done.hidden = s !== 'done';
    },
  });
  if (!player) return;

  showTempo();
  tempo.addEventListener('input', showTempo);
  $('#slower').addEventListener('click', () => setTempo(Number(tempo.value) - TEMPO_STEP));
  $('#faster').addEventListener('click', () => setTempo(Number(tempo.value) + TEMPO_STEP));
  playBtn.addEventListener('click', () => {
    if (player.state === 'play') player.stop();
    else { window.scrollTo({ top: 0 }); player.start(Number(tempo.value)); }
  });
  $('#again').addEventListener('click', () => { done.hidden = true; window.scrollTo({ top: 0 }); player.start(Number(tempo.value)); });
  keepAwake(true);
}

// ---------- Navigation ----------
function route() {
  if (player) { player.stop(); player = null; }
  const parts = (location.hash || '#/').slice(2).split('/');
  window.scrollTo({ top: 0 });
  if (parts[0] === 'lied' && parts[1]) viewSong(decodeURIComponent(parts[1]));
  else { keepAwake(false); viewHome(); }
}
window.addEventListener('hashchange', route);
route();

// ---------- Offline-Betrieb ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Ist kurz nach dem Start eine neue Version fertig geladen, lädt sich die App einmal neu –
  // aber nur auf der Liederliste und in den ersten 30 Sekunden, nie mitten im Üben.
  const hadWorker = !!navigator.serviceWorker.controller;
  const startedAt = Date.now();
  let reloaded = false;
  try { reloaded = sessionStorage.getItem('nf-reloaded') === '1'; sessionStorage.removeItem('nf-reloaded'); } catch (e) { /* egal */ }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker || reloaded) return;
    if (Date.now() - startedAt > 30000 || document.visibilityState !== 'visible') return;
    if ((location.hash || '#/') !== '#/') return;
    reloaded = true;
    try { sessionStorage.setItem('nf-reloaded', '1'); } catch (e) { return; }
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
