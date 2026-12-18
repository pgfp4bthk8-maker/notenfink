// Tägliches Aufwärmen (seit 0.26.0, aus der Marktrecherche 05.12.2026: Brass Routines, TonalEnergy,
// Brass Player Assistant). Etwa fünf Minuten in fünf Schritten, Route #/aufwaermen:
//   1. Atmen: Kreis wächst beim Einatmen (4 Schläge), schrumpft beim Ausatmen (8 Schläge), drei Runden.
//   2. Mundstück: nur mit dem Mundstück summen („Sirene“), eine Uhr läuft 20 Sekunden.
//   3. Stimmen (seit 0.37.0): Stimmgerät aus tuner.js – gleich nach dem Mundstück, wenn die Trompete zusammengesteckt wird.
//   4. Lange Töne: drei Töne aus der Lernstufe halten. Eine Linie zeigt die Tonhöhe (Mitte = genau richtig),
//      die Uhr zählt, wie lange der Ton ruhig und richtig klingt.
//   5. Bindungen: weiter zur Übung „Lange Töne & Bindungen“ der eigenen Stufe.
// Ganz still (Regel 2): Die App macht keinen Ton, alles ist nur zu sehen (Ausnahme: „anhören“ beim Stimmen, nur auf Fingertipp).

import { stageConfig, midiOf } from './exercises.js';
import { fingering, gripPhrase, gripWord, hasGrips } from './notehelp.js';
import { inst, instDie } from './settings.js';
import { isReed, isNatural } from './exercises.js';
import { noteName } from './pitch.js';
import { finchSvg } from './finch.js';
import { mutate, recordPlay } from './store.js';
import { mountTuner, slideName } from './tuner.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BREATH_BEAT = 1000, BREATH_IN = 4, BREATH_OUT = 8, BREATH_ROUNDS = 3;
const BUZZ_SECONDS = 20;
const CENTS_OK = 35;           // so weit daneben zählt der Ton noch als „richtig“
const GAP_MS = 300;            // so lange darf der Ton aussetzen, ohne dass die Uhr neu beginnt
const LINE_MS = 6000;          // so viel Zeit zeigt die Tonhöhen-Linie
export const WARMUP_ID = 'aufwaermen';

// Drei Töne aus der Stufe: Mitte (g' oder darunter), tiefster bequemer Ton, ein höherer
export function warmupNotes(stage) {
  const cfg = stageConfig(stage);
  const [lo, hi] = cfg.range;
  const pick = (i) => midiOf(Math.max(lo, Math.min(hi, i)), 'C');
  const list = [pick(4), pick(0), pick(Math.min(hi, 7))];
  return list.filter((m, i) => list.indexOf(m) === i);
}
// Wie lange halten: anfangs 5 s, später bis 10 s
export const holdTarget = (stage) => Math.min(10, 4 + Math.ceil(stage / 2));

export function viewWarmup(root, env) {
  if (!env.profile) { location.hash = '#/'; return () => {}; }
  const notes = warmupNotes(env.stage);
  const target = holdTarget(env.stage);
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">☀️ Aufwärmen</h1>
    </header>
    <main class="ear warm">
      <ol class="warm-steps" id="wu-steps">
        <li data-s="0">🫁 Atmen</li><li data-s="1">👄 Mundstück</li><li data-s="2">🎚️ Stimmen</li><li data-s="3">🎺 Lange Töne</li><li data-s="4">〰️ Bindungen</li>
      </ol>
      <section class="panel ear-stage">
        <div class="ear-finch" id="wu-finch"></div>
        <p class="ear-say" id="wu-say" aria-live="polite"></p>
      </section>
      <div class="warm-stage" id="wu-stage"></div>
      <p class="ear-msg" id="wu-msg"></p>
      <div class="ear-actions">
        <button class="play" id="wu-go" type="button">▶ Los</button>
        <button class="demo" id="wu-skip" type="button">Schritt überspringen ›</button>
      </div>
      ${env.sim ? '<p class="info"><b>Simulation</b> – die App spielt die langen Töne selbst.</p>' : ''}
    </main>`;
  const $ = (s) => root.querySelector(s);
  const stageEl = $('#wu-stage'), sayEl = $('#wu-say'), msgEl = $('#wu-msg'), goBtn = $('#wu-go'), skipBtn = $('#wu-skip');
  let step = -1, raf = 0, timers = [], offFrame = null, listener = null, run = 0, goFn = null, tuner = null;
  const started = performance.now();
  const say = (h) => { sayEl.innerHTML = h; };
  const setFinch = (mood) => { $('#wu-finch').innerHTML = finchSvg(96, mood); };
  const setGo = (label, fn) => { goBtn.textContent = label; goFn = fn; goBtn.hidden = !fn; };
  const later = (fn, ms) => { const r = run; timers.push(setTimeout(() => { if (r === run) fn(); }, ms)); };
  function abort() {
    run++;
    cancelAnimationFrame(raf); raf = 0;
    timers.forEach(clearTimeout); timers = [];
    if (offFrame) { offFrame(); offFrame = null; }
    if (listener && listener.sim) listener.sim.cancel();
    if (tuner) tuner.stop();
  }
  function showSteps() {
    root.querySelectorAll('#wu-steps li').forEach((li) => {
      const s = Number(li.dataset.s);
      li.className = s < step ? 'wu-ok' : s === step ? 'wu-now' : '';
    });
  }
  function goStep(n) {
    abort();
    if (tuner) { tuner.destroy(); tuner = null; }
    step = n;
    showSteps();
    msgEl.textContent = '';
    setFinch('normal');
    skipBtn.hidden = n > 4;
    if (n === 0) breathIntro();
    else if (n === 1) buzzIntro();
    else if (n === 2) tune();
    else if (n === 3) toneIntro(0);
    else if (n === 4) slurs();
    else finish();
  }

  // ---------- 1. Atmen ----------
  function breathIntro() {
    say('Erst richtig atmen: Durch den Mund tief in den Bauch einatmen, dann langsam auf „ffff“ ausatmen.');
    stageEl.innerHTML = '<div class="breath"><div class="breath-ball" id="wu-ball"></div><div class="breath-txt" id="wu-btxt"></div></div>';
    setGo('▶ Los', breathe);
  }
  function breathe() {
    abort();
    setGo(null);
    const ball = $('#wu-ball'), txt = $('#wu-btxt');
    const cycle = (BREATH_IN + BREATH_OUT) * BREATH_BEAT;
    const t0 = performance.now() + 600;
    const frame = () => {
      const t = performance.now() - t0;
      if (t >= cycle * BREATH_ROUNDS) { ball.style.transform = 'scale(0.35)'; txt.textContent = 'Super!'; later(() => goStep(1), 900); return; }
      if (t < 0) { txt.textContent = 'Gleich …'; raf = requestAnimationFrame(frame); return; }
      const c = t % cycle, round = Math.floor(t / cycle) + 1;
      const inMs = BREATH_IN * BREATH_BEAT;
      let scale, label;
      if (c < inMs) { scale = 0.35 + 0.65 * (c / inMs); label = `Einatmen … ${Math.floor(c / BREATH_BEAT) + 1}`; }
      else { const o = c - inMs; scale = 1 - 0.65 * (o / (BREATH_OUT * BREATH_BEAT)); label = `Ausatmen ffff … ${Math.floor(o / BREATH_BEAT) + 1}`; }
      ball.style.transform = `scale(${scale.toFixed(3)})`;
      ball.classList.toggle('out', c >= inMs);
      txt.textContent = label;
      msgEl.textContent = `Runde ${round} von ${BREATH_ROUNDS}`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  // ---------- 2. Mundstück ----------
  function buzzIntro() {
    // Klarinette (seit 0.39.0): Mundstück mit Birne, ein gerader Ton statt Brummen
    say(!isReed() ? 'Jetzt nur das Mundstück: Lippen summen lassen und wie eine Sirene rauf und runter brummen.'
      : 'Jetzt nur Mundstück und Birne: einen geraden, ruhigen Ton blasen – immer wieder neu ansetzen.');
    stageEl.innerHTML = `<div class="buzz"><div class="buzz-clock" id="wu-clock">${BUZZ_SECONDS}</div><div class="muted">Sekunden</div></div>`;
    setGo('▶ Uhr starten', buzz);
  }
  function buzz() {
    abort();
    setGo(null);
    const t0 = performance.now();
    const clock = $('#wu-clock');
    const frame = () => {
      const left = BUZZ_SECONDS - (performance.now() - t0) / 1000;
      if (left <= 0) { clock.textContent = '✓'; setFinch('happy'); say(!isReed() ? `Gut gebrummt! Jetzt das Mundstück in ${instDie()} ${inst().short}.` : `Gut! Jetzt die ${inst().short} zusammenstecken.`); setGo('Weiter ›', () => goStep(2)); return; }
      clock.textContent = String(Math.ceil(left));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  // ---------- 3. Stimmen ----------
  function tune() {
    say(`${inst().short} zusammenstecken und stimmen: Ton lang spielen, die Nadel zeigt, ob ${isReed() ? 'die' : 'der'} ${slideName()} rein oder raus muss.`);
    stageEl.innerHTML = '<div class="warm-tune" id="wu-tune"></div>';
    setGo(null);
    tuner = mountTuner($('#wu-tune'), {
      getListener: env.getListener, a4: env.prefs.a4, transpose: env.transpose, sim: env.sim, micError: env.micError, say, setFinch,
      onTuned: () => { setFinch('happy'); setGo('Weiter ›', () => goStep(3)); },
    });
  }

  // ---------- 4. Lange Töne ----------
  let toneIdx = 0;
  function toneIntro(i) {
    toneIdx = i;
    const m = notes[i];
    const g = fingering(m);
    say(`Langer Ton ${i + 1} von ${notes.length}: <b>${esc(noteName(m))}</b>${g ? ` (${esc(gripPhrase(g))})` : ''}. Halte ihn ruhig und gerade – ${target} Sekunden!`);
    stageEl.innerHTML = `<div class="tone">
      <svg class="tone-line" id="wu-line" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Tonhöhe">
        <rect class="tone-band" x="0" y="${80 - CENTS_OK * 1.4}" width="600" height="${CENTS_OK * 2.8}"/>
        <line class="tone-mid" x1="0" y1="80" x2="600" y2="80"/>
        <text class="tone-lbl" x="6" y="16">zu hoch</text><text class="tone-lbl" x="6" y="154">zu tief</text>
        <polyline class="tone-path" id="wu-path" points=""/>
      </svg>
      <div class="tone-row"><div class="tone-clock"><span id="wu-hold">0,0</span> s</div>
        <div class="tone-bar"><span id="wu-bar"></span></div>
        <div class="muted" id="wu-best"></div></div>
    </div>`;
    setGo('▶ Los', holdTone);
  }
  async function holdTone() {
    abort();
    try {
      listener = await env.getListener();
      listener.setA4(env.prefs.a4);
    } catch (e) { msgEl.textContent = env.micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); return; }
    setGo(null);
    const m = notes[toneIdx];
    const pts = [];   // [t, cents | null]
    let hold = 0, best = 0, lastOk = null, holdStart = null;
    // Raumgeräusch kurz messen
    const quiet = [];
    offFrame = listener.onFrame((f) => quiet.push(f.rms));
    say(`Gleich … dann <b>${esc(noteName(m))}</b> spielen und halten.`);
    later(() => {
      offFrame(); offFrame = null;
      quiet.sort((a, b) => a - b);
      if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      say(`Jetzt: <b>${esc(noteName(m))}</b> – ruhig halten!`);
      if (listener.sim) {
        const t = performance.now();
        listener.sim.play([{ at: t + 500, dur: 2000, midi: m + 0.1 }, { at: t + 2500, dur: (target + 1) * 1000, midi: m - 0.05 }]);
      }
      offFrame = listener.onFrame((f) => {
        const voiced = f.midi != null && f.rms >= listener.gate;
        const cents = voiced ? (f.midi - m) * 100 : null;
        pts.push([f.t, cents]);
        while (pts.length && pts[0][0] < f.t - LINE_MS) pts.shift();
        const ok = cents != null && Math.abs(cents) <= CENTS_OK;
        if (ok) {
          if (holdStart == null || (lastOk != null && f.t - lastOk > GAP_MS)) holdStart = f.t;
          lastOk = f.t;
          hold = (f.t - holdStart) / 1000;
          best = Math.max(best, hold);
        } else if (lastOk != null && f.t - lastOk > GAP_MS) { hold = 0; holdStart = null; }
      });
      const frame = () => {
        const now = performance.now();
        const path = pts.filter((p) => p[1] != null).map((p) => {
          const x = 600 - (now - p[0]) / LINE_MS * 600;
          const y = 80 - Math.max(-55, Math.min(55, p[1])) * 1.4;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        const pathEl = $('#wu-path');
        if (!pathEl) return;
        pathEl.setAttribute('points', path);
        $('#wu-hold').textContent = hold.toFixed(1).replace('.', ',');
        $('#wu-bar').style.width = `${Math.min(100, hold / target * 100)}%`;
        $('#wu-best').textContent = best >= 1 ? `Bestes: ${best.toFixed(1).replace('.', ',')} s` : '';
        if (best >= target) {
          abort();
          setFinch('happy');
          const last = toneIdx + 1 >= notes.length;
          say(`Geschafft – ${target} Sekunden ruhig gehalten! 🎉${last ? '' : ' Kurz ausruhen, dann der nächste Ton.'}`);
          setGo(last ? 'Weiter ›' : 'Nächster Ton ›', () => (last ? goStep(4) : toneIntro(toneIdx + 1)));
          return;
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      setGo('■ Stopp', () => { abort(); say('Angehalten. Noch einmal?'); setGo('▶ Los', holdTone); });
    }, 700);
  }

  // ---------- 5. Bindungen ----------
  let recorded = false;
  async function saveTime() {
    if (recorded) return;
    recorded = true;
    try { await mutate((d) => recordPlay(d, env.profile.id, { song: WARMUP_ID, tempo: 100, ms: performance.now() - started })); } catch (e) { /* egal */ }
  }
  function slurs() {
    saveTime();   // schon hier: Tippt das Kind gleich auf die Bindungen, zählt die Zeit trotzdem
    say(isNatural() ? 'Zum Schluss Lippenbindungen: von Naturton zu Naturton, ohne neu anzustoßen – nur Lippen und Luft wechseln den Ton.'
      : hasGrips() ? `Zum Schluss Lippenbindungen: gleicher ${gripWord()}, nur Lippen und Luft wechseln den Ton.`
      : 'Zum Schluss Bindungen: die Töne weich verbinden, ohne neu anzustoßen.');
    stageEl.innerHTML = `<div class="cards"><a class="card ex" href="#/lied/ue-${env.stage}-ton">
      <span class="card-title">〰️ Lange Töne & Bindungen</span><span class="card-meta">Übung deiner Stufe ${env.stage}</span></a></div>`;
    setGo('✓ Fertig', () => goStep(5));
  }
  async function finish() {
    abort();
    showSteps();
    skipBtn.hidden = true;
    setFinch('happy');
    say('Aufgewärmt! Jetzt bist du bereit zum Üben. 🎺');
    stageEl.innerHTML = '';
    setGo('Zu den Übungen ›', () => { location.hash = '#/'; });
    saveTime();
  }

  goBtn.addEventListener('click', () => { if (goFn) goFn(); });
  skipBtn.addEventListener('click', () => {
    if (step === 3 && toneIdx + 1 < notes.length) { toneIntro(toneIdx + 1); abort(); return; }
    goStep(step + 1);
  });
  const onHide = () => { if (document.visibilityState === 'hidden') { abort(); listener = null; if (step === 3) setGo('▶ Los', holdTone); } };
  document.addEventListener('visibilitychange', onHide);
  goStep(0);
  return () => { abort(); if (tuner) tuner.destroy(); document.removeEventListener('visibilitychange', onHide); };
}
