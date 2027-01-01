// Tägliches Aufwärmen (seit 0.26.0, aus der Marktrecherche 05.12.2026: Brass Routines, TonalEnergy,
// Brass Player Assistant). Etwa fünf Minuten in fünf Schritten, Route #/aufwaermen:
//   1. Atmen: Kreis wächst beim Einatmen (4 Schläge), schrumpft beim Ausatmen (8 Schläge), drei Runden.
//   2. Mundstück: nur mit dem Mundstück summen („Sirene“), eine Uhr läuft 20 Sekunden.
//   3. Stimmen (seit 0.37.0): Stimmgerät aus tuner.js – gleich nach dem Mundstück, wenn die Trompete zusammengesteckt wird.
//   4. Lange Töne: drei Töne aus der Lernstufe halten. Eine Linie zeigt die Tonhöhe (Mitte = genau richtig),
//      die Uhr zählt, wie lange der Ton ruhig und richtig klingt.
//   5. Bindungen: weiter zur Übung „Lange Töne & Bindungen“ der eigenen Stufe.
// Gesang (seit 0.81.0): Atmen, Summen (Sirene), lange Töne, Bindungen – ohne Stimmen; Töne zum Abnehmen auf Fingertipp.
// Ganz still (Regel 2): Die App macht keinen Ton, alles ist nur zu sehen (Ausnahme: „anhören“ beim Stimmen, nur auf Fingertipp).
//
// Cello (seit 0.51.0, Nutzer-Entscheidungen 18.12.2026: Lockern, Stimmen, lange Bogenstriche, Saitenwechsel; immer mit
// Bogen, auch in den gezupften Stufen; mit Bogen-Leiste): eigene Schrittfolge `CELLO_PLAN`.
//   1. Lockern: drei Bewegungen je LOOSE_SECONDS mit Uhr, ohne Mikrofon.
//   2. Stimmen: Stimmgerät mit Saitenwahl (tuner.js).
//   3. Lange Bogenstriche: leere Saiten, die die Stufe kennt (celloPitchStage), D – A – G – C. Je Saite ein Abstrich
//      und ein Aufstrich; ein Punkt auf der Bogen-Leiste wandert gleichmäßig vom Frosch zur Spitze und zurück
//      (bowBeats(stage) Schläge à BOW_BEAT ms je Strich, vorher drei stille Zählschläge). Ein Strich ist gut, wenn in
//      seiner Mitte (ohne BOW_EDGE_MS am Anfang, ohne das Ende beim Bogenwechsel) mindestens BOW_SHARE der
//      Messpunkte die Saite ± CENTS_OK treffen.
//   4. Saitenwechsel: weiter zur Übung „Lange Töne & Saitenwechsel“ der eigenen Stufe.

import { stageConfig, midiOf } from './exercises.js';
import { fingering, gripPhrase, gripWord, hasGrips, createTone } from './notehelp.js';
import { inst, instDie } from './settings.js';
import { centsFor, nearOctave } from './judge.js';
import { isReed, isNatural, isCello, isRecorder, isVoice, celloPitchStage, CELLO_STRINGS } from './exercises.js';
import { noteName } from './pitch.js';
import { finchSvg } from './finch.js';
import { mutate, recordPlay } from './store.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { mountTuner, slideDer, slideName } from './tuner.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BREATH_BEAT = 1000, BREATH_IN = 4, BREATH_OUT = 8, BREATH_ROUNDS = 3;
const BUZZ_SECONDS = 20;
const CENTS_OK = 35;           // so weit daneben zählt der Ton noch als „richtig“
const GAP_MS = 300;            // so lange darf der Ton aussetzen, ohne dass die Uhr neu beginnt
const LINE_MS = 6000;          // so viel Zeit zeigt die Tonhöhen-Linie
export const WARMUP_ID = 'aufwaermen';
// Cello
const LOOSE_SECONDS = 10;
const LOOSEN = [
  ['🙆', 'Schultern kreisen', 'Beide Schultern langsam nach hinten kreisen lassen – groß und rund.'],
  ['👐', 'Arme ausschütteln', 'Arme locker hängen lassen und ausschütteln, auch die Handgelenke.'],
  ['🐰', 'Bogenhaltung', 'Ohne Bogen üben: Daumen gebeugt, die Finger weich darüber – wie ein Häschen. Dann den Bogen so nehmen.'],
];
const BOW_BEAT = 1000;          // ein Schlag (Tempo 60)
const BOW_COUNT = 3;            // stille Zählschläge vor dem ersten Strich
const BOW_EDGE_MS = 450;        // Anfang des Strichs zählt nicht (Ansprechen, Verzögerung des Mikrofons)
const BOW_END_MS = 250;         // Ende zählt nicht (Bogenwechsel)
export const BOW_SHARE = 0.7;   // so viel des Strichs muss die Saite ruhig klingen
/** Schläge je Strich: anfangs 4, ab Stufe 5 sechs, ab Stufe 9 acht */
export const bowBeats = (stage) => (stage >= 9 ? 8 : stage >= 5 ? 6 : 4);
/** Leere Saiten, die die Stufe schon kennt – in der Reihenfolge D, A, G, C */
export function bowStrings(stage) {
  const order = ['D', 'A', 'G', 'C'];
  return order.map((n) => CELLO_STRINGS.find(([s]) => s === n))
    .filter(([, m]) => (celloPitchStage(m) || 99) <= Math.max(1, stage))
    .map(([name, midi]) => ({ name, midi }));
}
/** Anteil der Messpunkte [t, cents|null] in [from, to], die die Saite treffen */
export function strokeShare(pts, from, to) {
  const inWin = pts.filter((p) => p[0] >= from && p[0] <= to);
  if (inWin.length < 5) return 0;
  return inWin.filter((p) => p[1] != null && Math.abs(p[1]) <= CENTS_OK).length / inWin.length;
}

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
  const cello = isCello(), voice = isVoice();
  const toneStep = voice ? 2 : 3;   // Schritt „Lange Töne“ (Gesang ohne Stimmen)
  const tone = voice ? createTone() : null;
  const notes = cello ? [] : warmupNotes(env.stage);
  const target = holdTarget(env.stage);
  const strings = cello ? bowStrings(env.stage) : [];
  const beats = bowBeats(env.stage);
  const labels = cello ? ['🙆 Lockern', '🎚️ Stimmen', '🎻 Bogenstriche', '〰️ Saitenwechsel']
    : voice ? ['🫁 Atmen', '👄 Summen', '🎤 Lange Töne', '〰️ Bindungen']
    : ['🫁 Atmen', isRecorder() || inst().wood === 'floete' ? '👄 Kopfstück' : ['oboe', 'fagott'].includes(inst().wood) ? '👄 Rohr' : '👄 Mundstück', '🎚️ Stimmen', `${isRecorder() || isReed() ? '🎶' : '🎺'} Lange Töne`, '〰️ Bindungen'];
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">☀️ Aufwärmen</h1>
    </header>
    <main class="ear warm">
      <ol class="warm-steps" id="wu-steps">
        ${labels.map((l, i) => `<li data-s="${i}">${l}</li>`).join('')}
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
      ${env.sim ? `<p class="info"><b>Simulation</b> – die App spielt die ${cello ? 'Bogenstriche' : 'langen Töne'} selbst.</p>` : ''}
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
    if (tone) tone.stop();
  }
  function showSteps() {
    root.querySelectorAll('#wu-steps li').forEach((li) => {
      const s = Number(li.dataset.s);
      li.className = s < step ? 'wu-ok' : s === step ? 'wu-now' : '';
    });
  }
  // Schrittfolge: Bläser bzw. Cello (seit 0.51.0)
  const plan = cello ? [loosenIntro, tune, () => bowIntro(0), slurs] : voice ? [breathIntro, buzzIntro, () => toneIntro(0), slurs] : [breathIntro, buzzIntro, tune, () => toneIntro(0), slurs];
  const next = () => goStep(step + 1);
  function goStep(n) {
    abort();
    if (tuner) { tuner.destroy(); tuner = null; }
    step = n;
    showSteps();
    msgEl.textContent = '';
    setFinch('normal');
    skipBtn.hidden = n >= plan.length;
    if (n < plan.length) plan[n]();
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
      if (t >= cycle * BREATH_ROUNDS) { ball.style.transform = 'scale(0.35)'; txt.textContent = 'Super!'; later(next, 900); return; }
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
    // Blockflöte (seit 0.71.0): nur das Kopfstück, unten mit der Hand zugehalten
    say(voice ? 'Jetzt summen: Lippen locker zu, „mmmm“ – und wie eine Sirene langsam rauf und runter gleiten. Es darf in der Nase kribbeln!'
      : isRecorder() ? 'Jetzt nur das Kopfstück: abnehmen, das offene Ende mit der Hand zuhalten und sanft „dü – dü – dü“ hineinpusten, jeder Ton gleich weich.'
      : inst().wood === 'floete' ? 'Jetzt nur das Kopfstück: einen geraden, ruhigen Ton blasen. Dann das offene Ende mit der Hand zuhalten – der Ton wird tiefer. Ein paar Mal abwechseln.'
      : inst().wood === 'sax' ? 'Jetzt nur das Mundstück auf dem S-Bogen: einen geraden, ruhigen Ton blasen – immer wieder neu ansetzen.'
      : ['oboe', 'fagott'].includes(inst().wood) ? 'Jetzt nur das Rohr, gut angefeuchtet: einen geraden, ruhigen Ton blasen – immer wieder neu ansetzen.'
      : !isReed() ? 'Jetzt nur das Mundstück: Lippen summen lassen und wie eine Sirene rauf und runter brummen.'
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
      if (left <= 0) { clock.textContent = '✓'; setFinch('happy'); say(voice ? 'Schön gesummt! Jetzt ist deine Stimme wach.' : isRecorder() ? 'Schön weich! Jetzt die Blockflöte zusammenstecken.' : !isReed() ? `Gut gebrummt! Jetzt das Mundstück in ${instDie()} ${inst().short}.` : `Gut! Jetzt ${instDie()} ${inst().short} zusammenstecken.`); setGo('Weiter ›', next); return; }
      clock.textContent = String(Math.ceil(left));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  // ---------- 3. Stimmen ----------
  function tune() {
    say(cello ? 'Jetzt stimmen: Saite antippen, die leere Saite lang streichen – die Nadel zeigt, wie du den Feinstimmer drehst.'
      : `${inst().short} zusammenstecken und stimmen: Ton lang spielen, die Nadel zeigt, ob ${slideDer()} ${slideName()} rein oder raus muss.`);
    stageEl.innerHTML = '<div class="warm-tune" id="wu-tune"></div>';
    setGo(null);
    tuner = mountTuner($('#wu-tune'), {
      getListener: env.getListener, a4: env.prefs.a4, transpose: env.transpose, sim: env.sim, micError: env.micError, say, setFinch,
      onTuned: () => { setFinch('happy'); setGo('Weiter ›', next); },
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
        <rect class="tone-band" x="0" y="${80 - toneCents() * 1.4}" width="600" height="${toneCents() * 2.8}"/>
        <line class="tone-mid" x1="0" y1="80" x2="600" y2="80"/>
        <text class="tone-lbl" x="6" y="16">zu hoch</text><text class="tone-lbl" x="6" y="154">zu tief</text>
        <polyline class="tone-path" id="wu-path" points=""/>
      </svg>
      <div class="tone-row"><div class="tone-clock"><span id="wu-hold">0,0</span> s</div>
        <div class="tone-bar"><span id="wu-bar"></span></div>
        <div class="muted" id="wu-best"></div></div>
      ${voice ? '<p><button class="chip" id="wu-hear" type="button">🔔 Ton anhören</button></p>' : ''}
    </div>`;
    if (voice) $('#wu-hear').addEventListener('click', () => { if (!offFrame) tone.play(m + env.transpose).catch(() => false); });
    setGo('▶ Los', holdTone);
  }
  // Blockflöte und Klarinette auf „locker“ (seit 0.71.1): breiterer grüner Streifen (50 Cent, mehr passt nicht ins Bild)
  const toneCents = () => (centsFor(env.prefs.level) > 50 ? 50 : CENTS_OK);
  async function holdTone() {
    const okCents = toneCents();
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
    say(`Gleich … dann <b>${esc(noteName(m))}</b> ${voice ? 'auf „nu“ singen' : 'spielen'} und halten.`);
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
        const cents = voiced ? (nearOctave(f.midi, m) - m) * 100 : null;
        pts.push([f.t, cents]);
        while (pts.length && pts[0][0] < f.t - LINE_MS) pts.shift();
        const ok = cents != null && Math.abs(cents) <= okCents;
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
          setGo(last ? 'Weiter ›' : 'Nächster Ton ›', () => (last ? next() : toneIntro(toneIdx + 1)));
          return;
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      setGo('■ Stopp', () => { abort(); say('Angehalten. Noch einmal?'); setGo('▶ Los', holdTone); });
    }, 700);
  }

  // ---------- Cello 1. Lockern ----------
  function loosenIntro() {
    say('Erst lockern: Drei Bewegungen, je ' + LOOSE_SECONDS + ' Sekunden. Der Fink sagt dir, was dran ist.');
    stageEl.innerHTML = `<div class="loosen">${LOOSEN.map(([icon, title], i) => `<div class="loosen-item" data-i="${i}"><span class="loosen-icon">${icon}</span>${esc(title)}</div>`).join('')}</div>
      <div class="buzz"><div class="buzz-clock" id="wu-clock">${LOOSE_SECONDS}</div><div class="muted">Sekunden</div></div>`;
    setGo('▶ Los', loosen);
  }
  function loosen() {
    abort();
    setGo(null);
    const t0 = performance.now();
    const clock = $('#wu-clock');
    let shown = -1;
    const frame = () => {
      const t = (performance.now() - t0) / 1000;
      const i = Math.floor(t / LOOSE_SECONDS);
      if (i >= LOOSEN.length) {
        clock.textContent = '✓'; setFinch('happy');
        root.querySelectorAll('.loosen-item').forEach((el) => { el.className = 'loosen-item lo-ok'; });
        say('Schön locker! Jetzt das Cello nehmen: Stachel raus, gerade sitzen, Cello an die Brust lehnen.');
        setGo('Weiter ›', next);
        return;
      }
      if (i !== shown) {
        shown = i;
        say(`<b>${esc(LOOSEN[i][1])}:</b> ${esc(LOOSEN[i][2])}`);
        root.querySelectorAll('.loosen-item').forEach((el) => {
          const k = Number(el.dataset.i);
          el.className = 'loosen-item' + (k < i ? ' lo-ok' : k === i ? ' lo-now' : '');
        });
      }
      clock.textContent = String(Math.ceil(LOOSE_SECONDS * (i + 1) - t));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  // ---------- Cello 3. Lange Bogenstriche ----------
  let bowIdx = 0;
  function bowIntro(i) {
    bowIdx = i;
    const s = strings[i];
    if (!s) { next(); return; }
    say(`Bogenstrich ${i + 1} von ${strings.length}: leere <b>${s.name}-Saite</b>. Bogen am Frosch aufsetzen. Ein Strich runter (⊓), einer rauf (V) – je ${beats} Schläge, gleichmäßig mit dem Punkt.`);
    stageEl.innerHTML = `<div class="bow">
      <div class="bow-dir" id="wu-dir">Bogen am Frosch aufsetzen</div>
      <svg class="bow-bar" viewBox="0 0 600 70" role="img" aria-label="Bogen-Leiste">
        <rect class="bow-stick" x="30" y="30" width="540" height="10" rx="5"/>
        <rect class="bow-frog" x="14" y="18" width="30" height="34" rx="6"/>
        <text class="bow-lbl" x="14" y="68">Frosch</text><text class="bow-lbl" x="586" y="68" text-anchor="end">Spitze</text>
        <circle class="bow-dot" id="wu-dot" cx="44" cy="35" r="16"/>
      </svg>
      <div class="bow-beats" id="wu-beats"></div>
      <svg class="tone-line" id="wu-line" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Tonhöhe">
        <rect class="tone-band" x="0" y="${80 - CENTS_OK * 1.4}" width="600" height="${CENTS_OK * 2.8}"/>
        <line class="tone-mid" x1="0" y1="80" x2="600" y2="80"/>
        <text class="tone-lbl" x="6" y="16">zu hoch</text><text class="tone-lbl" x="6" y="154">zu tief</text>
        <polyline class="tone-path" id="wu-path" points=""/>
      </svg>
      <div class="bow-res" id="wu-res"><span data-k="0">⊓ runter</span><span data-k="1">V rauf</span></div>
    </div>`;
    setGo('▶ Los', bowStroke);
  }
  async function bowStroke() {
    abort();
    try {
      listener = await env.getListener();
      listener.setA4(env.prefs.a4);
    } catch (e) { msgEl.textContent = env.micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); return; }
    setGo(null);
    const r0 = run;
    const s = strings[bowIdx];
    const strokeMs = beats * BOW_BEAT;
    const pts = [], quiet = [];
    const t0 = performance.now() + BOW_COUNT * BOW_BEAT;   // Beginn des Abstrichs
    const tEnd = t0 + 2 * strokeMs;
    const results = [null, null];
    offFrame = listener.onFrame((f) => {
      if (f.t < t0 - 300) { quiet.push(f.rms); return; }
      const voiced = f.midi != null && f.rms >= listener.gate;
      pts.push([f.t, voiced ? (f.midi - s.midi) * 100 : null]);
    });
    let noiseSet = false;
    if (listener.sim) {
      const g = 120;
      listener.sim.play([{ at: t0 + 60, dur: strokeMs - g, midi: s.midi + 0.08 }, { at: t0 + strokeMs + 60, dur: strokeMs - g, midi: s.midi - 0.05 }]);
    }
    setGo('■ Stopp', () => { abort(); say('Angehalten. Noch einmal?'); setGo('▶ Los', bowStroke); });
    const dot = $('#wu-dot'), dir = $('#wu-dir'), beatsEl = $('#wu-beats'), res = $('#wu-res');
    const mark = (k, ok) => { const el = res.querySelector(`[data-k="${k}"]`); el.className = ok ? 'bow-ok' : 'bow-bad'; };
    const frame = () => {
      if (r0 !== run) return;
      const now = performance.now();
      if (!noiseSet && now >= t0 - 300) {
        noiseSet = true;
        quiet.sort((a, b) => a - b);
        if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      }
      let pos, k = -1, beat;
      if (now < t0) {
        pos = 0;
        const c = Math.ceil((t0 - now) / BOW_BEAT);
        dir.textContent = `Bereit … ${c}`;
        beat = 0;
      } else {
        k = Math.min(1, Math.floor((now - t0) / strokeMs));
        const p = Math.min(1, (now - t0 - k * strokeMs) / strokeMs);
        pos = k === 0 ? p : 1 - p;
        dir.textContent = k === 0 ? '⊓ Abstrich – runter zur Spitze' : 'V Aufstrich – rauf zum Frosch';
        beat = Math.min(beats, Math.floor(p * beats) + 1);
      }
      dot.setAttribute('cx', (44 + pos * 512).toFixed(1));
      dot.classList.toggle('up', k === 1);
      beatsEl.innerHTML = k < 0 ? '' : Array.from({ length: beats }, (_, i) => `<span class="${i + 1 === beat ? 'on' : ''}">${i + 1}</span>`).join('');
      // Tonhöhen-Linie der letzten Sekunden
      const path = pts.filter((q) => q[1] != null && q[0] > now - LINE_MS).map((q) => {
        const x = 600 - (now - q[0]) / LINE_MS * 600;
        const y = 80 - Math.max(-55, Math.min(55, q[1])) * 1.4;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      $('#wu-path').setAttribute('points', path);
      // Strich fertig → bewerten
      for (let j = 0; j < 2; j++) {
        const end = t0 + (j + 1) * strokeMs;
        if (results[j] == null && now >= end + 150) {
          results[j] = strokeShare(pts, t0 + j * strokeMs + BOW_EDGE_MS, end - BOW_END_MS) >= BOW_SHARE;
          mark(j, results[j]);
        }
      }
      if (now >= tEnd + 200 && results[1] != null) { bowDone(results); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  function bowDone(results) {
    abort();
    const s = strings[bowIdx];
    const last = bowIdx + 1 >= strings.length;
    const good = results.every(Boolean);
    $('#wu-dot').setAttribute('cx', '44');
    $('#wu-dir').textContent = good ? '✓ Schön ruhig!' : 'Noch nicht ganz ruhig';
    $('#wu-beats').innerHTML = '';
    if (good) {
      setFinch('happy');
      say(`🎉 <b>${s.name}-Saite:</b> beide Striche ruhig und gleichmäßig!${last ? '' : ' Weiter zur nächsten Saite.'}`);
    } else {
      say(`<b>${s.name}-Saite:</b> ${results[0] || results[1] ? 'Ein Strich war schon ruhig.' : 'Der Ton war noch nicht ruhig.'} Tipp: Bogen gerade zwischen Steg und Griffbrett, gleichmäßig ziehen, mit dem Arm etwas Gewicht in die Saite geben.`);
    }
    setGo(good ? (last ? 'Weiter ›' : 'Nächste Saite ›') : '↺ Nochmal', () => (good ? (last ? next() : bowIntro(bowIdx + 1)) : bowIntro(bowIdx)));
  }

  // ---------- 5. Bindungen ----------
  let recorded = false, finished = false;
  let cheerLater = [];   // erst am Ende des Aufwärmens feiern, nicht mitten in den Bindungen
  async function saveTime() {
    if (recorded) return;
    recorded = true;
    const pid = env.profile.id;
    try {
      await mutate((d) => {
        const before = cheerBefore(d, pid);   // Feier-Fenster (seit 0.68.0): z. B. Sonnenbrille, Wochenziel
        recordPlay(d, pid, { song: WARMUP_ID, tempo: 100, ms: performance.now() - started });
        cheerLater = cheerAfter(before, d, pid);
      });
    } catch (e) { /* egal */ }
    if (finished) showCheer(cheerLater.splice(0), pid);
  }
  function slurs() {
    saveTime();   // schon hier: Tippt das Kind gleich auf die Bindungen, zählt die Zeit trotzdem
    say(cello ? 'Zum Schluss Saitenwechsel: von Saite zu Saite, ohne dass der Ton abreißt – der Bogen kippt nur ein bisschen.'
      : isNatural() ? 'Zum Schluss Lippenbindungen: von Naturton zu Naturton, ohne neu anzustoßen – nur Lippen und Luft wechseln den Ton.'
      : voice ? 'Zum Schluss weich verbinden: von Ton zu Ton gleiten, ohne abzusetzen.'
      : isRecorder() ? 'Zum Schluss Bindungen: einmal anstoßen und weiterpusten, während die Finger wechseln.'
      : hasGrips() && !isReed() ? `Zum Schluss Lippenbindungen: gleicher ${gripWord()}, nur Lippen und Luft wechseln den Ton.`
      : 'Zum Schluss Bindungen: die Töne weich verbinden, ohne neu anzustoßen.');
    stageEl.innerHTML = `<div class="cards"><a class="card ex" href="#/lied/ue-${env.stage}-ton">
      <span class="card-title">〰️ Lange Töne & ${cello ? 'Saitenwechsel' : 'Bindungen'}</span><span class="card-meta">Übung deiner Stufe ${env.stage}</span></a></div>`;
    setGo('✓ Fertig', next);
  }
  async function finish() {
    abort();
    showSteps();
    skipBtn.hidden = true;
    setFinch('happy');
    say(`Aufgewärmt! Jetzt bist du bereit zum ${voice ? 'Singen' : 'Üben'}. ${cello ? '🎻' : voice ? '🎤' : isRecorder() || isReed() ? '🎶' : '🎺'}`);
    stageEl.innerHTML = '';
    setGo('Weiter ›', () => { location.hash = '#/'; });
    finished = true;
    if (recorded) showCheer(cheerLater.splice(0), env.profile.id);
    saveTime();
  }

  goBtn.addEventListener('click', () => { if (goFn) goFn(); });
  skipBtn.addEventListener('click', () => {
    if (!cello && step === toneStep && toneIdx + 1 < notes.length) { toneIntro(toneIdx + 1); abort(); return; }
    if (cello && step === 2 && bowIdx + 1 < strings.length) { abort(); bowIntro(bowIdx + 1); return; }
    goStep(step + 1);
  });
  const onHide = () => {
    if (document.visibilityState !== 'hidden') return;
    abort(); listener = null;
    if (!cello && step === toneStep) setGo('▶ Los', holdTone);
    if (cello && step === 2) bowIntro(bowIdx);
    if (cello && step === 0) loosenIntro();
  };
  document.addEventListener('visibilitychange', onHide);
  goStep(0);
  return () => { abort(); if (tuner) tuner.destroy(); if (tone) tone.close(); document.removeEventListener('visibilitychange', onHide); };
}
