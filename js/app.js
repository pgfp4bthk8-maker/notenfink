// Notenfink – Oberfläche und Navigation.
// Ansichten über den Hash: #/ (Liederliste), #/lied/<id> (Üben), #/einstellungen.
// Zum Testen ohne Trompete: an die Adresse ?sim (richtig gespielt) oder ?sim=fehler anhängen, z. B. #/lied/stille-nacht?sim

import { SONGS, GROUPS, songById } from './songs.js';
import { createPlayer } from './player.js';
import { finchSvg } from './finch.js';
import { createListener } from './listen.js';
import { loadSettings, saveSettings, INSTRUMENTS } from './settings.js';
import { LEVELS, REASON_TEXT } from './judge.js';
import { noteName } from './pitch.js';
import { startMetro } from './metronome.js';

export const APP_VERSION = '0.4.0';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const instrument = INSTRUMENTS.trompete;

// Tempo je Lied in Prozent, nur für diese Sitzung (dauerhaftes Speichern kommt mit den Profilen)
const TEMPO_MIN = 40, TEMPO_MAX = 100, TEMPO_STEP = 5, TEMPO_START = 60;
const tempoOf = new Map();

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
  if (document.visibilityState === 'visible' && location.hash.startsWith('#/lied/')) keepAwake(true);
  if (document.visibilityState === 'hidden') {
    if (player) player.stop();   // App verlassen → anhalten
    closeListener();             // und Mikrofon aus
  }
});

// ---------- Mikrofon ----------
const simMode = () => { const q = (location.hash.split('?')[1] || ''); const m = /(?:^|&)sim(?:=([^&]*))?/.exec(q); return m ? (m[1] || 'ok') : null; };

async function getListener() {
  if (listener) return listener;
  const s = loadSettings();
  listener = await createListener({ sim: !!simMode(), a4: s.a4, transpose: instrument.transpose });
  return listener;
}
function closeListener() { if (listener) { listener.close(); listener = null; } }

const MIC_ERRORS = {
  'mikrofon-verweigert': 'Das Mikrofon ist nicht erlaubt. Auf dem iPad: in Safari links in der Adresszeile auf „aA“ → Website-Einstellungen → Mikrofon → Erlauben. Bis dahin läuft die Übung ohne Zuhören.',
  'kein-mikrofon': 'Dieses Gerät oder dieser Browser gibt kein Mikrofon frei. Die Übung läuft ohne Zuhören.',
  'kein-audio': 'Dieser Browser kann keinen Ton verarbeiten. Die Übung läuft ohne Zuhören.',
};
const micError = (e) => MIC_ERRORS[e && e.message] || 'Das Mikrofon ließ sich nicht starten. Die Übung läuft ohne Zuhören.';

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
      <div class="home-titles">
        <h1>Notenfink</h1>
        <p class="lead">Was möchtest du heute spielen?</p>
      </div>
      <a class="gear" href="#/einstellungen" aria-label="Einstellungen">⚙</a>
    </header>
    <main class="home">${groups}</main>
    <footer class="foot">Notenfink ${APP_VERSION} · Noten für ${esc(instrument.name)}</footer>`;
}

const timeSig = (abc) => {
  const m = /^M:\s*(\S+)/m.exec(abc);
  const v = m ? m[1] : '4/4';
  return (v === 'C|' ? '2/2' : v === 'C' ? '4/4' : v) + '-Takt';
};

// Tempo-Anzeige im Schlag der Taktart: ♩ (Viertel), ♩. (punktierte Viertel bei 6/8), Halbe (2/2)
const beatLabel = (len) => (len === 1.5 ? '♩.' : len === 2 ? 'Halbe' : len === 0.5 ? '♪' : '♩');

// ---------- Üben ----------
function viewSong(id) {
  const song = songById(id);
  if (!song) { location.hash = '#/'; return; }
  if (!tempoOf.has(id)) tempoOf.set(id, TEMPO_START);
  const settings = loadSettings();

  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">${esc(song.title)}</h1>
    </header>
    <div class="controls">
      <button class="play" id="play" type="button">▶ Los</button>
      <button class="demo" id="demo" type="button">🔊 Vorspielen</button>
      <div class="tempo">
        <div class="tempo-row">
          <button class="step" id="slower" type="button" aria-label="Langsamer">−</button>
          <input id="tempo" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}" step="${TEMPO_STEP}" value="${tempoOf.get(id)}" aria-label="Tempo">
          <button class="step" id="faster" type="button" aria-label="Schneller">+</button>
        </div>
        <div class="tempo-label" id="tempo-label"></div>
      </div>
      <div class="mic" id="mic" hidden></div>
    </div>
    <p class="note-msg" id="msg" hidden></p>
    <div class="metro" id="metro" hidden></div>
    <main class="sheet"><div id="notes"></div></main>
    <p class="info hint">Kein Ton beim Vorspielen? Am iPad die Stummschaltung ausschalten und lauter stellen.</p>
    <p class="info">${esc(song.key)} · Vorzeichen: ${esc(song.signs)} · Tonumfang ${esc(song.range)}
      · Zuhören: ${settings.listen ? `an (${esc(LEVELS[settings.level].name)})` : 'aus'}${simMode() ? ' · <b>Simulation</b>' : ''}<br>
      <span class="src">${esc(song.source)}</span></p>
    <div class="done" id="done" hidden>
      <div class="done-box">
        <div id="done-finch"></div>
        <p class="done-text" id="done-text">Geschafft!</p>
        <p class="done-detail" id="done-detail"></p>
        <div class="done-buttons">
          <button class="play" id="again" type="button">↺ Nochmal</button>
          <a class="btn" href="#/">Andere Lieder</a>
        </div>
      </div>
    </div>`;

  const $ = (s) => app.querySelector(s);
  const playBtn = $('#play'), tempo = $('#tempo'), label = $('#tempo-label'), done = $('#done');
  const msg = $('#msg'), metroEl = $('#metro');
  let result = null;
  let stopMetro = null;
  cleanup.push(() => { if (stopMetro) stopMetro(); });

  const showTempo = () => {
    const p = Number(tempo.value);
    tempoOf.set(id, p);
    const len = player ? player.beats.len : 1;
    const bpm = Math.round(song.qpm * p / 100 / len);
    label.innerHTML = `Tempo <b>${p} %</b> <span class="muted">· ${beatLabel(len)} = ${bpm}${p === TEMPO_MAX ? ' · Zieltempo' : ''}</span>`;
  };
  const setTempo = (p) => { tempo.value = String(Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, p))); showTempo(); };

  const showDone = () => {
    const finch = $('#done-finch'), text = $('#done-text'), detail = $('#done-detail');
    if (!result || !result.total) {
      finch.innerHTML = finchSvg(120, 'happy'); text.textContent = 'Geschafft!'; detail.textContent = '';
      return;
    }
    const share = result.ok / result.total;
    finch.innerHTML = finchSvg(120, share >= 0.7 ? 'happy' : 'normal');
    text.textContent = share >= 0.9 ? 'Super!' : share >= 0.7 ? 'Gut gemacht!' : 'Weiter üben!';
    const top = Object.entries(result.reasons).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, n]) => `${n}× ${REASON_TEXT[k] || k}`).join(', ');
    detail.innerHTML = `<b>${result.ok} von ${result.total}</b> Noten richtig${top ? `<br><span class="muted">${esc(top)}</span>` : ''}`;
  };

  player = createPlayer($('#notes'), song, {
    // Einzählen und Metronom in einer Leiste über den Noten (bleibt beim Scrollen oben stehen)
    onGrid(grid) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      if (grid) stopMetro = startMetro(metroEl, grid, { keepRunning: loadSettings().metro });
    },
    onState(s, mode) {
      const busy = s === 'play' || s === 'loading';
      const demoing = busy && mode === 'demo';
      const playing = busy && mode !== 'demo';
      playBtn.textContent = playing ? '■ Stopp' : '▶ Los';
      playBtn.classList.toggle('stop', playing);
      playBtn.disabled = demoing;
      demoBtn.textContent = s === 'loading' ? '⏳ Lädt …' : demoing ? '■ Stopp' : '🔊 Vorspielen';
      demoBtn.classList.toggle('stop', demoing);
      demoBtn.disabled = playing;
      [tempo, $('#slower'), $('#faster')].forEach((b) => { b.disabled = busy; });
      if (s === 'play' && mode !== 'demo') result = null;
      if (s === 'done') showDone();
      done.hidden = s !== 'done';
    },
    onResult(r) { result = r; showDone(); },
  }, { transpose: instrument.transpose });
  if (!player) return;
  const demoBtn = $('#demo');

  async function go() {
    done.hidden = true;
    window.scrollTo({ top: 0 });
    const s = loadSettings();
    let listen = null;
    if (s.listen) {
      try {
        const first = !listener;
        const l = await getListener();
        l.setA4(s.a4);
        if (first) mountMicBadge($('#mic'), l);
        listen = { listener: l, level: s.level, latencyMs: s.latencyMs, simErrors: simMode() === 'fehler' };
        msg.hidden = true;
      } catch (e) {
        msg.textContent = micError(e);
        msg.hidden = false;
      }
    }
    player.start(Number(tempo.value), listen);
  }

  showTempo();
  tempo.addEventListener('input', showTempo);
  $('#slower').addEventListener('click', () => setTempo(Number(tempo.value) - TEMPO_STEP));
  $('#faster').addEventListener('click', () => setTempo(Number(tempo.value) + TEMPO_STEP));
  playBtn.addEventListener('click', () => { if (player.state === 'play') player.stop(); else go(); });
  // Vorspielen: Die App spielt das Lied mit Trompetenklang vor, Cursor und Metronom laufen mit. Bewertet wird nicht.
  demoBtn.addEventListener('click', async () => {
    if (player.state === 'play' || player.state === 'loading') { player.stop(); return; }
    done.hidden = true;
    msg.hidden = true;
    window.scrollTo({ top: 0 });
    try { await player.startDemo(Number(tempo.value)); } catch (e) {
      msg.textContent = 'Vorspielen geht gerade nicht: Der Ton ließ sich nicht starten. Bitte die Seite neu laden und noch einmal versuchen.';
      msg.hidden = false;
    }
  });
  $('#again').addEventListener('click', go);
  keepAwake(true);
}

// ---------- Einstellungen ----------
function viewSettings() {
  const s = loadSettings();
  const seg = (name, value, options) => `<div class="seg" role="group">${options.map(([v, text]) =>
    `<button type="button" data-set="${name}" data-val="${esc(v)}" class="${String(v) === String(value) ? 'on' : ''}">${esc(text)}</button>`).join('')}</div>`;

  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Einstellungen</h1>
    </header>
    <main class="settings">
      <section class="panel">
        <h2>Zuhören</h2>
        <p class="muted">Das Mikrofon hört beim Üben zu und färbt jede Note grün oder rot.</p>
        ${seg('listen', s.listen, [[true, 'An'], [false, 'Aus']])}
      </section>
      <section class="panel">
        <h2>Metronom beim Spielen</h2>
        <p class="muted">Ein Ball springt im Takt von Zahl zu Zahl und landet genau auf dem Schlag – hilft, das Tempo zu halten.
          Eingezählt wird immer, auch wenn das Metronom aus ist.</p>
        ${seg('metro', s.metro, [[true, 'An'], [false, 'Aus']])}
      </section>
      <section class="panel">
        <h2>Wie streng?</h2>
        ${seg('level', s.level, [['locker', 'Locker'], ['normal', 'Normal'], ['streng', 'Streng']])}
        <p class="muted" id="level-help"></p>
      </section>
      <section class="panel">
        <h2>Kammerton</h2>
        <p class="muted">Auf welchen Ton das a' gestimmt ist. Meist 440 Hz, manche Orchester stimmen auf 442 Hz.</p>
        ${seg('a4', s.a4, [[440, '440 Hz'], [442, '442 Hz']])}
      </section>
      <section class="panel">
        <h2>Verzögerung einmessen</h2>
        <p class="muted">Das Mikrofon hört mit einer kleinen Verzögerung. Einmal einmessen, sonst wirkt jeder Einsatz zu spät.
          So geht es: Auf „Einmessen“ tippen, dann leuchten 8 Punkte nacheinander auf. Ab dem <b>3. Punkt</b> bei jedem Aufleuchten
          einen kurzen Ton auf der Trompete spielen.</p>
        <p>Jetzt: <b id="lat">${s.latencyMs} ms</b> <span class="muted">${s.calibrated ? '(eingemessen)' : '(Standardwert)'}</span></p>
        <div class="cal-dots" id="cal-dots" hidden></div>
        <p class="note-msg" id="cal-msg" hidden></p>
        <button class="btn" id="cal" type="button">Einmessen</button>
      </section>
      <section class="panel">
        <h2>Mikrofon testen</h2>
        <p class="muted">Zeigt den Ton, den das Mikrofon gerade hört – so, wie er in den Noten steht (${esc(instrument.name)}).</p>
        <div class="tuner" id="tuner" hidden>
          <div class="tuner-note" id="tuner-note">–</div>
          <div class="tuner-scale"><span class="tuner-mid"></span><span class="tuner-needle" id="tuner-needle"></span></div>
          <div class="muted" id="tuner-cents">&nbsp;</div>
        </div>
        <p class="note-msg" id="tuner-msg" hidden></p>
        <button class="btn" id="tuner-btn" type="button">Mikrofon testen</button>
      </section>
      <p class="foot">Diese Einstellungen gelten nur für dieses Gerät.${simMode() ? ' <b>Simulation an.</b>' : ''}</p>
    </main>`;

  const $ = (q) => app.querySelector(q);
  const levelHelp = () => {
    const L = LEVELS[loadSettings().level];
    $('#level-help').textContent = `Ton bis ${L.cents} Cent daneben, Einsatz bis ${L.onsetMs} ms zu früh oder zu spät, Ton mindestens ${Math.round(L.cover * 100)} % der Notenlänge.`;
  };
  levelHelp();

  app.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.set;
    let val = b.dataset.val;
    if (key === 'listen' || key === 'metro') val = val === 'true';
    if (key === 'a4') { val = Number(val); if (listener) listener.setA4(val); }
    saveSettings({ [key]: val });
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    if (key === 'level') levelHelp();
  }));

  // Mikrofon testen (einfaches Stimmgerät)
  let tunerOff = null;
  $('#tuner-btn').addEventListener('click', async () => {
    if (tunerOff) { tunerOff(); tunerOff = null; closeListener(); $('#tuner').hidden = true; $('#tuner-btn').textContent = 'Mikrofon testen'; return; }
    try {
      const l = await getListener();
      l.setA4(loadSettings().a4);
      $('#tuner').hidden = false; $('#tuner-msg').hidden = true;
      $('#tuner-btn').textContent = 'Test beenden';
      if (l.sim) l.sim.play([{ at: performance.now() + 200, dur: 4000, midi: 67.1 }]);
      let last = 0;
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

  // Einmessen: 8 stille Schläge, ab dem 3. spielt das Kind mit; gemessen wird, wie spät das Mikrofon den Einsatz hört
  $('#cal').addEventListener('click', async () => {
    const btn = $('#cal'), dots = $('#cal-dots'), out = $('#cal-msg');
    let l;
    try { l = await getListener(); } catch (e) { out.textContent = micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); out.hidden = false; return; }
    btn.disabled = true; out.hidden = true;
    const BEATS = 8, MS = 750, t0 = performance.now() + 400;
    const frames = [];
    const off = l.onFrame((f) => frames.push(f));
    if (l.sim) l.sim.play(Array.from({ length: BEATS - 2 }, (_, i) => ({ at: t0 + (i + 2) * MS, dur: 300, midi: 67 })));
    dots.hidden = false;
    const draw = (n) => { dots.innerHTML = Array.from({ length: BEATS }, (_, i) => `<span class="dot${i < n ? ' hit' : ''}${i >= 2 ? ' join' : ''}">${i + 1}</span>`).join(''); };
    draw(0);
    for (let i = 0; i < BEATS; i++) setTimeout(() => draw(i + 1), t0 + i * MS - performance.now());
    setTimeout(() => {
      off();
      // Raumgeräusch aus den ersten zwei Schlägen, dann Einsätze: Ton nach mindestens 60 ms Stille
      const quiet = frames.filter((f) => f.t < t0 + 2 * MS - 100).map((f) => f.rms).sort((a, b) => a - b);
      if (quiet.length > 5) l.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      const onsets = [];
      let silentSince = -Infinity;
      frames.forEach((f) => {
        const voiced = f.midi != null && f.rms >= l.gate;
        if (!voiced) { if (silentSince === -Infinity || silentSince === null) silentSince = f.t; return; }
        if (silentSince !== null && f.t - silentSince >= 60) onsets.push(f.t);
        silentSince = null;
      });
      const offs = [];
      for (let i = 2; i < BEATS; i++) {
        const beat = t0 + i * MS;
        const hit = onsets.find((t) => t >= beat - 150 && t <= beat + 450);
        if (hit != null) offs.push(hit - beat);
      }
      btn.disabled = false;
      if (offs.length < 4) {
        out.textContent = `Hat nicht geklappt: nur ${offs.length} von ${BEATS - 2} Tönen gehört. Bitte noch einmal, etwas lauter und kurz absetzen.`;
        out.hidden = false;
        return;
      }
      offs.sort((a, b) => a - b);
      const ms = Math.max(0, Math.min(400, Math.round(offs[Math.floor(offs.length / 2)])));
      saveSettings({ latencyMs: ms, calibrated: true });
      $('#lat').textContent = `${ms} ms`;
      $('#lat').nextElementSibling.textContent = '(eingemessen)';
      out.textContent = `Fertig: ${offs.length} von ${BEATS - 2} Tönen gehört, Verzögerung ${ms} ms.`;
      out.hidden = false;
    }, t0 + BEATS * MS + 500 - performance.now());
  });
}

// ---------- Navigation ----------
function route() {
  if (player) { player.destroy(); player = null; }
  cleanup.forEach((fn) => { try { fn(); } catch (e) { /* egal */ } });
  cleanup = [];
  closeListener();   // Mikrofon nur an, solange eine Ansicht es braucht
  const path = (location.hash || '#/').slice(2).split('?')[0];
  const parts = path.split('/');
  window.scrollTo({ top: 0 });
  if (parts[0] === 'lied' && parts[1]) viewSong(decodeURIComponent(parts[1]));
  else if (parts[0] === 'einstellungen') { keepAwake(false); viewSettings(); }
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
