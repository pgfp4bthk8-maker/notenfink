// Akkord-Test für die Gitarre (seit 0.54.0, Plan docs/plan-gitarre.md Schritt 2), Route #/akkord-test (auch ?sim,
// ?sim=fehler). Das Kind (oder Papa) schlägt Akkorde an; die Seite zeigt, welchen Akkord die App hört, wie sicher sie
// ist und ob die Anschläge im Takt kommen. Damit lässt sich am iPad mit echter Gitarre prüfen, ob die Erkennung taugt,
// bevor die Begleitung danach bewertet. Still während des Spielens (Regel 2): nur der Ball zeigt den Takt.

import { isSteel } from './exercises.js';
import { SHAPES, shapeById, shapeMidis, rankChords, confidence, meanChroma, createStrumFinder, chordSvg, createStrummer } from './guitar-chords.js';
import { startMetro } from './metronome.js';
import { finchSvg } from './finch.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const CHORD_TEST_ID = 'akkord-test';
const TEMPI = [60, 80, 100];
export const ON_BEAT_MS = 120;          // so nah am Schlag heißt „im Takt“
const CHORD_FROM = 60, CHORD_TO = 320;  // Chroma nach dem Anschlag mitteln (ms) – das Anschlaggeräusch zuerst weglassen
const LIVE_MS = 300;                    // Live-Anzeige: Mittel der letzten Messpunkte
const QUIET_MS = 600;
const SIM_ORDER = ['c', 'c', 'g', 'g', 'am', 'am', 'em', 'em', 'mini-c', 'mini-c', 'mini-g7', 'mini-g7', 'd', 'd', 'g', 'g'];

/** Abstand eines Anschlags zum nächsten Schlag (ms, negativ = zu früh) und dessen Nummer */
export function beatOffset(t, t0, beatMs) {
  const n = Math.round((t - t0) / beatMs);
  return { n, ms: Math.round(t - (t0 + n * beatMs)) };
}

// env: { getListener, a4, latencyMs, sim, micError, onPlayed?(ms) }
export function viewChordTest(root, env) {
  let tempo = 80, want = '';   // want = erwarteter Griff (id) oder '' = egal
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">🧪 Akkord-Test</h1>
    </header>
    <main class="ear chord-test">
      <div class="tu-top">
        <div class="tu-finch" id="ct-finch">${finchSvg(80, 'normal')}</div>
        <p class="tu-say" id="ct-say" aria-live="polite">Schlag einen Akkord an – ich zeige dir, welchen ich höre. Mit ▶ Los läuft der Ball, dann sehe ich auch, ob du im Takt bist.</p>
      </div>
      <section class="panel">
        <h2>Ich spiele …</h2>
        <div class="ct-pick" id="ct-pick" role="radiogroup" aria-label="Erwarteter Akkord">
          <button class="chip on" type="button" data-id="">egal</button>
          ${SHAPES.map((s) => `<button class="chip" type="button" data-id="${s.id}">${esc(s.label)}</button>`).join('')}
        </div>
        <div class="ct-want" id="ct-want"></div>
      </section>
      <div class="ct-live">
        <div class="ct-heard" id="ct-heard">–</div>
        <div class="ct-conf"><span id="ct-conf-bar"></span></div>
        <div class="ct-conf-text" id="ct-conf-text">&nbsp;</div>
        <div class="ct-next" id="ct-next"></div>
      </div>
      <div class="metro" id="ct-metro" hidden></div>
      <div class="tu-buttons">
        <button class="play" id="ct-go" type="button">▶ Los</button>
        <div class="ct-tempo" role="radiogroup" aria-label="Tempo">${TEMPI.map((q) => `<button class="chip${q === tempo ? ' on' : ''}" type="button" data-q="${q}">♩ = ${q}</button>`).join('')}</div>
      </div>
      <p class="note-msg" id="ct-msg" hidden></p>
      <section class="panel" id="ct-log-box" hidden>
        <h2>Anschläge</h2>
        <p class="muted" id="ct-sum"></p>
        <ul class="ct-log" id="ct-log"></ul>
      </section>
      <section class="panel tu-tips">
        <h2>So geht's</h2>
        <ol>
          <li><b>Erst stimmen</b> – eine verstimmte Gitarre klingt für die App wie ein anderer Akkord.</li>
          <li><b>Akkord greifen und anschlagen</b>, ${isSteel() ? 'mit dem Plektrum' : 'Daumen oder Finger'} von der tiefsten gespielten Saite nach unten. Oben steht, welchen Akkord die App hört und wie sicher sie ist.</li>
          <li><b>▶ Los:</b> Der Ball zählt einen Takt ein, dann auf jeden Schlag einmal anschlagen. Die Liste zeigt jeden Anschlag: im Takt (grün), zu früh oder zu spät, und welcher Akkord es war.</li>
          <li>Oben „Ich spiele …“ antippen, dann prüft die App, ob genau dieser Akkord kommt.</li>
        </ol>
        <p class="muted">Die Erkennung hört das ganze Klangbild. Ob eine einzelne Saite schnarrt oder fehlt, merkt sie nicht. Mini-Akkorde zählen wie der volle Akkord (Mini-G = G).</p>
      </section>
      ${env.sim ? `<p class="info"><b>Simulation</b> – die App schlägt ${env.sim === 'fehler' ? 'Akkorde mit Fehlern' : 'Akkorde'} selbst an.</p>` : ''}
    </main>`;
  const $ = (s) => root.querySelector(s);
  const strummer = createStrummer();
  let listener = null, off = null, raf = 0, timers = [], run = 0, stopMetro = null;
  let grid = null;           // { t0, beatMs } während ▶ Los
  let recent = [];           // [t, chroma, rms] der letzten Messpunkte
  let pending = [];          // Anschläge, deren Akkord noch gemessen wird: { t, chromas: [] }
  let log = [];
  let finder = createStrumFinder(env.latencyMs || 0);
  let quietUntil = 0;
  let startedAt = 0;

  const say = (h) => { $('#ct-say').innerHTML = h; };
  const showWant = () => {
    const sh = shapeById(want);
    $('#ct-want').innerHTML = sh ? `<div class="ct-want-in">${chordSvg(sh, 120)}<button class="demo" id="ct-hear" type="button">🔊 ${esc(sh.label)} anhören</button></div>` : '';
    if (sh) $('#ct-hear').addEventListener('click', () => { quietUntil = performance.now() + 2500; strummer.play(sh); });
  };
  root.querySelectorAll('#ct-pick [data-id]').forEach((b) => b.addEventListener('click', () => {
    want = b.dataset.id;
    root.querySelectorAll('#ct-pick [data-id]').forEach((x) => x.classList.toggle('on', x === b));
    showWant();
  }));
  root.querySelectorAll('.ct-tempo [data-q]').forEach((b) => b.addEventListener('click', () => {
    if (grid) return;
    tempo = Number(b.dataset.q);
    root.querySelectorAll('.ct-tempo [data-q]').forEach((x) => x.classList.toggle('on', x === b));
  }));

  function showLive(t) {
    while (recent.length && recent[0][0] < t - LIVE_MS) recent.shift();
    const loud = recent.filter((r) => r[2] >= (listener ? listener.gate : 0.01));
    const heard = $('#ct-heard'), bar = $('#ct-conf-bar'), txt = $('#ct-conf-text');
    if (loud.length < 3) { heard.textContent = '–'; heard.classList.remove('ok'); bar.style.width = '0%'; txt.innerHTML = '&nbsp;'; return; }
    const rank = rankChords(meanChroma(loud.map((r) => r[1])));
    const c = confidence(rank);
    heard.textContent = rank[0].family;
    heard.classList.toggle('ok', !!want && rank[0].family === shapeById(want).family);
    bar.style.width = `${Math.round(c * 100)}%`;
    bar.className = c >= 0.6 ? 'hi' : c >= 0.3 ? 'mid' : '';
    txt.textContent = `${c >= 0.6 ? 'ziemlich sicher' : c >= 0.3 ? 'nicht ganz sicher' : 'unsicher'} · danach: ${rank.slice(1, 3).map((r) => r.family).join(', ')}`;
  }

  function addLog(e) {
    log.push(e);
    $('#ct-log-box').hidden = false;
    const li = document.createElement('li');
    const on = e.off == null ? null : Math.abs(e.off.ms) <= ON_BEAT_MS;
    const right = !want ? null : e.family === shapeById(want).family;
    li.className = `${on === false || right === false ? 'bad' : on || right ? 'ok' : ''}`;
    li.innerHTML = `<b>${esc(e.family)}</b> <span class="muted">(${Math.round(e.conf * 100)} %)</span>${right === false ? ' ✗' : right ? ' ✓' : ''}
      ${e.off == null ? '' : ` · ${on ? 'im Takt' : e.off.ms < 0 ? 'zu früh' : 'zu spät'} <span class="muted">${e.off.ms > 0 ? '+' : ''}${e.off.ms} ms</span>`}`;
    const ol = $('#ct-log');
    ol.insertBefore(li, ol.firstChild);
    while (ol.children.length > 16) ol.lastChild.remove();
    const timed = log.filter((x) => x.off != null);
    const okT = timed.filter((x) => Math.abs(x.off.ms) <= ON_BEAT_MS).length;
    const wanted = want ? log.filter((x) => x.want === want) : [];
    const okC = wanted.filter((x) => x.family === shapeById(want).family).length;
    $('#ct-sum').textContent = [timed.length ? `${okT} von ${timed.length} Anschlägen im Takt (± ${ON_BEAT_MS} ms)` : '',
      wanted.length ? `${okC} von ${wanted.length} Mal ${shapeById(want).label} erkannt` : ''].filter(Boolean).join(' · ') || `${log.length} Anschläge`;
  }

  function onFrame(f) {
    if (f.t < quietUntil || !f.chroma) return;
    recent.push([f.t, f.chroma, f.rms]);
    const hit = finder(f, listener.gate);
    if (hit != null) pending.push({ t: hit, chromas: [], want });
    pending = pending.filter((p) => {
      const dt = f.t - p.t;
      if (dt >= CHORD_FROM && dt <= CHORD_TO && f.rms >= listener.gate) p.chromas.push(f.chroma);
      if (dt <= CHORD_TO) return true;
      if (p.chromas.length) {
        const rank = rankChords(meanChroma(p.chromas));
        addLog({ t: p.t, family: rank[0].family, conf: confidence(rank), off: grid ? beatOffset(p.t, grid.t0, grid.beatMs) : null, want: p.want });
      }
      return false;
    });
  }

  function stopRun() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (stopMetro) { stopMetro(); stopMetro = null; }
    $('#ct-metro').hidden = true;
    if (listener && listener.sim) listener.sim.cancel();
    if (grid && env.onPlayed && startedAt) env.onPlayed(performance.now() - startedAt);
    grid = null; startedAt = 0;
    $('#ct-go').textContent = '▶ Los';
    $('#ct-go').classList.remove('stop');
  }

  async function ensure() {
    if (listener) return true;
    try { listener = await env.getListener(); listener.setA4(env.a4); } catch (e) {
      $('#ct-msg').textContent = env.micError ? env.micError(e).replace(' Die Übung läuft ohne Zuhören.', '') : 'Das Mikrofon ließ sich nicht starten.';
      $('#ct-msg').hidden = false;
      return false;
    }
    // Raumgeräusch kurz messen, dann ständig zuhören (auch ohne ▶ Los)
    const quiet = [];
    const q = listener.onFrame((f) => quiet.push(f.rms));
    await new Promise((r) => setTimeout(r, QUIET_MS));
    q();
    quiet.sort((a, b) => a - b);
    if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
    off = listener.onFrame(onFrame);
    const frame = () => { showLive(performance.now()); raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    return true;
  }

  async function go() {
    if (grid) { stopRun(); say('Angehalten. Nochmal ▶ Los – oder einfach so Akkorde anschlagen.'); return; }
    const r = ++run;
    if (!(await ensure()) || r !== run) return;
    log = []; $('#ct-log').innerHTML = ''; $('#ct-sum').textContent = '';
    finder = createStrumFinder(env.latencyMs || 0);
    const beatMs = 60000 / tempo;
    grid = { t0: performance.now() + 400, beatMs, count: 4, countIn: 4 };
    startedAt = performance.now();
    stopMetro = startMetro($('#ct-metro'), grid, { keepRunning: true });
    $('#ct-go').textContent = '■ Stopp';
    $('#ct-go').classList.add('stop');
    say('Ein Takt Einzählen, dann auf jeden Schlag einmal anschlagen.');
    if (listener.sim) {
      const list = [];
      for (let k = 0; k < SIM_ORDER.length; k++) {
        const bad = env.sim === 'fehler';
        const sh = shapeById(want && !(bad && k % 3 === 2) ? want : bad && k % 3 === 2 ? 'a7' : SIM_ORDER[k]);
        const jitter = bad && k % 4 === 3 ? 200 : ((k * 37) % 61) - 30;
        list.push({ at: grid.t0 + (4 + k) * beatMs + jitter + (env.latencyMs || 0),   // wie ein Mikrofon mit Verzögerung
          midis: shapeMidis(sh), dur: beatMs * 0.95, up: false });
      }
      listener.sim.strum(list);
      timers.push(setTimeout(() => { if (r === run) { stopRun(); say('Fertig – die Simulation hat 16 Mal angeschlagen.'); } }, 400 + (4 + SIM_ORDER.length + 1) * beatMs));
    }
  }
  $('#ct-go').addEventListener('click', go);
  // Ohne ▶ Los: beim ersten Fingertipp irgendwo auf der Seite zuhören (Safari erlaubt das Mikrofon nur nach einem Tipp)
  const first = () => { root.removeEventListener('pointerdown', first); ensure(); };
  root.addEventListener('pointerdown', first);
  const onHide = () => { if (document.visibilityState === 'hidden') { stopRun(); if (off) off(); off = null; cancelAnimationFrame(raf); listener = null; } };
  document.addEventListener('visibilitychange', onHide);

  return () => {
    stopRun();
    if (off) off();
    cancelAnimationFrame(raf);
    strummer.close();
    root.removeEventListener('pointerdown', first);
    document.removeEventListener('visibilitychange', onHide);
  };
}
