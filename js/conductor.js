// „Der Dirigent“ (seit 0.102.0, Nutzer-Wunsch 01.01.2027): #/dirigent (Schlagfiguren ansehen und nachfahren),
// #/dirigent/zeichen (was die Hände sagen), #/dirigent/folgen (auf die Schläge tippen, Ergebnis dirigent-<1–6>).
// Rechnung in conduct.js. Kein Mikrofon; der einzige Ton ist der Klick beim eigenen Tippen.

import { FIGURES, METERS, TASKS, figurePath, handAt, judgeTaps, makeTask, swing, taskAt } from './conduct.js';
import { createFxAudio } from './fx-audio.js';
import { playClick } from './click.js';
import { LEVELS } from './judge.js';
import { inst } from './settings.js';
import { isVoice } from './exercises.js';
import { finchSvg } from './finch.js';
import { starsHtml } from './stars.js';
import { getState, mutate, recordPlay, songResult } from './store.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';

const PREFIX = 'dirigent-';
const taskId = (n) => `${PREFIX}${n}`;
const numOf = (id) => { const m = /^dirigent-([1-6])$/.exec(id); return m ? Number(m[1]) : 0; };
export const conductTitle = (id) => (numOf(id) ? `Dirigent: ${TASKS[numOf(id) - 1].title}` : '');
export const conductHref = (id) => (numOf(id) ? '#/dirigent/folgen' : '');
export const conductStars = (d, pid) => TASKS.reduce((a, _, i) => a + (songResult(d, pid, taskId(i + 1)).stars || 0), 0);

const TABS = [['', 'Schlagfiguren'], ['zeichen', 'Zeichen der Hände'], ['folgen', 'Folgen']];
const SHOULDER = [112, 72];

// ---------- Bühne: Fink mit Taktstock ----------
// mirror = Blick auf den Dirigenten (er steht dir gegenüber), sonst die eigene Hand
function stageSvg(count, { mirror, path, fink = true }) {
  const P = count ? FIGURES[count].points : [], x = (v) => (mirror ? 100 - v : v);
  return `<svg class="cd-svg" viewBox="0 -12 ${fink ? 170 : 100} 112" role="img" aria-label="${fink ? 'Der Fink dirigiert' : 'Schlagfigur'}">
    ${path && count ? `<path class="cd-path" d="${figurePath(count, mirror)}"/>${P.map((p, i) => `<g class="cd-beat" data-b="${i}"><circle cx="${x(p[0][0])}" cy="${p[0][1]}" r="7"/><text x="${x(p[0][0])}" y="${p[0][1] + 3.3}">${i + 1}</text></g>`).join('')}` : ''}
    ${fink ? `<g transform="translate(172 14) scale(-.82 .82)">${finchSvg(100, 'normal')}</g><path class="cd-arm"/><line class="cd-stick"/>` : ''}
    <circle class="cd-tip" r="${fink ? 2.6 : 5}"/></svg>`;
}
function createStage(box, count, opts) {
  box.innerHTML = stageSvg(count, opts);
  const arm = box.querySelector('.cd-arm'), stick = box.querySelector('.cd-stick'), tip = box.querySelector('.cd-tip'), dots = [...box.querySelectorAll('.cd-beat')];
  return {
    /** Spitze des Taktstocks an [x, y] (Feld 0–100, Sicht des Dirigenten) */
    move([px, py]) {
      const x = opts.mirror ? 100 - px : px;
      tip.setAttribute('cx', x); tip.setAttribute('cy', py);
      if (!arm) return;
      const hx = x + (SHOULDER[0] - x) * 0.45, hy = py + (SHOULDER[1] - py) * 0.45 + 4;   // Hand auf dem Weg zur Schulter
      arm.setAttribute('d', `M${SHOULDER[0]} ${SHOULDER[1]} Q${(SHOULDER[0] + hx) / 2} ${Math.max(SHOULDER[1], hy) + 9} ${hx} ${hy}`);
      stick.setAttribute('x1', hx); stick.setAttribute('y1', hy); stick.setAttribute('x2', x); stick.setAttribute('y2', py);
    },
    light(b) { dots.forEach((d, i) => d.classList.toggle('on', i === b)); },
  };
}
// Bild für Bild; fn bekommt die Zeit seit Beginn in ms und gibt false zurück, wenn Schluss ist
function loop(fn) {
  let raf = 0;
  const t0 = performance.now();
  const step = () => { if (fn(performance.now() - t0) !== false) raf = requestAnimationFrame(step); };
  step();
  return () => cancelAnimationFrame(raf);
}

/** Der Dirigent statt des Metronom-Balls beim Spielen eines Lieds (seit 0.103.0); grid = Taktraster des Players mit beats → stop() */
export function startConductor(el, grid) {
  el.innerHTML = '<div class="cd-lead"></div><div class="mt-label" aria-live="polite"></div>';
  el.hidden = false;
  el.classList.add('conducting');
  const stage = createStage(el.querySelector('.cd-lead'), grid.count, { mirror: true, path: true }), label = el.querySelector('.mt-label'), task = { count: grid.count, beats: grid.beats };
  let told = '';
  const stop = loop(() => {
    const t = Math.max(0, performance.now() - grid.t0), now = taskAt(task, t), beat = grid.beats[now.i];
    stage.move(now.tip);
    stage.light(t - beat.t < 220 ? now.b : -1);
    const say = now.i < grid.countIn ? 'Einzählen …' : beat.hold ? 'Halten!' : '';
    if (say !== told) { told = say; label.textContent = say; }
  });
  return () => { stop(); el.hidden = true; el.classList.remove('conducting'); el.innerHTML = ''; };
}

// env: { profile, tab, level, songs: [{ href, title, sub }] }
export function viewConductor(root, env) {
  if (!env.profile) { location.hash = '#/'; return () => {}; }
  const tab = TABS.some(([k]) => k === env.tab) ? env.tab : '';
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lernpfad</a>
      <h1 class="bar-title">Der Dirigent</h1>
    </header>
    <main class="signs">
      <nav class="seg sn-tabs" aria-label="Themen">${TABS.map(([k, n]) => `<button type="button" data-tab="${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
      <div id="cd-body"></div>
    </main>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => location.replace(`#/dirigent${b.dataset.tab ? `/${b.dataset.tab}` : ''}`)));
  return (tab === 'folgen' ? followView : tab === 'zeichen' ? cuesView : figureView)(root.querySelector('#cd-body'), env);
}

// ---------- Schlagfiguren ----------
const BPM = [50, 120];
let figState = { count: 4, self: false, bpm: 72 };   // nur für diese Sitzung
function figureView(el) {
  let stop = () => {};
  const S = figState;
  const doIt = isVoice() ? 'Sing auf jedem Schlag einen kurzen Ton.' : inst().drums ? 'Nimm deine Stöcke und schlag auf jedem Punkt einmal.' : 'Nimm dein Instrument und spiel auf jedem Schlag einen kurzen Ton.';
  function draw() {
    stop();
    const F = FIGURES[S.count];
    el.innerHTML = `
      <div class="cd-opts"><div class="seg" role="group" aria-label="Taktart">${METERS.map((m) => `<button type="button" data-m="${m}" class="${m === S.count ? 'on' : ''}" aria-pressed="${m === S.count}">${m === 6 ? '6/8' : `${m}/4`}</button>`).join('')}</div>
        <div class="seg" role="group" aria-label="Ansicht">${[[false, 'Zuschauen'], [true, 'Selbst dirigieren']].map(([v, n]) => `<button type="button" data-self="${v ? 1 : ''}" class="${v === S.self ? 'on' : ''}" aria-pressed="${v === S.self}">${n}</button>`).join('')}</div></div>
      <div class="cd-stage${S.self ? ' self' : ''}"></div>
      <div class="cd-tempo"><button type="button" class="btn" data-t="-4" aria-label="langsamer">−</button><span><b>${S.bpm}</b> Schläge pro Minute</span><button type="button" class="btn" data-t="4" aria-label="schneller">+</button></div>
      <section class="panel"><h2>${F.name}: ${F.say}</h2><p>${F.tip}</p>
        <p id="cd-msg" aria-live="polite">${S.self ? 'Das ist deine rechte Hand. Mach die Bewegung in der Luft mit oder fahr mit dem Finger von Zahl zu Zahl.'
    : `So siehst du den Dirigenten von deinem Platz aus. ${doIt} Die App hört dabei nicht zu.`}</p></section>
      <p class="ex-tip">💡 <b>Immer gleich:</b> Die Eins geht gerade nach unten. Auf dem letzten Schlag geht die Hand nach oben, dann atmen alle zusammen ein.</p>
      <p><a class="play" href="#/dirigent/folgen">▶ Dem Dirigenten folgen</a></p>`;
    const box = el.querySelector('.cd-stage'), stage = createStage(box, S.count, { mirror: !S.self, path: true, fink: !S.self });
    const go = () => {
      const bpm = S.bpm * (S.count === 6 ? 1.5 : 1);
      stop = loop((t) => { const b = (t * bpm) / 60000, i = Math.floor(b) % S.count; stage.move(handAt(S.count, i, swing(b % 1))); stage.light(b % 1 < 0.35 ? i : -1); });
    };
    go();
    if (S.self) trace(box, stage, () => stop(), go);
    el.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { S.count = Number(b.dataset.m); draw(); }));
    el.querySelectorAll('[data-self]').forEach((b) => b.addEventListener('click', () => { S.self = !!b.dataset.self; draw(); }));
    el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
      S.bpm = Math.max(BPM[0], Math.min(BPM[1], S.bpm + Number(b.dataset.t)));
      el.querySelector('.cd-tempo b').textContent = S.bpm;
      if (!box.classList.contains('tracing')) { stop(); go(); }
    }));
  }
  // Mit dem Finger nachfahren: Zahlen der Reihe nach treffen; solange der Finger liegt, steht die Vorführung
  function trace(box, stage, halt, go) {
    const svg = box.querySelector('svg'), P = FIGURES[S.count].points;
    let next = 0, bars = 0, down = false;
    const at = (e) => { const m = svg.getScreenCTM().inverse(); return [e.clientX * m.a + m.e, e.clientY * m.d + m.f]; };
    const move = (e) => {
      if (!down) return;
      const [x, y] = at(e);
      stage.move([Math.max(2, Math.min(98, x)), Math.max(-8, Math.min(96, y))]);
      const p = P[next][0];
      if (Math.hypot(x - p[0], y - p[1]) > 10) return;
      stage.light(next);
      next = (next + 1) % S.count;
      if (next) return;
      bars++;
      el.querySelector('#cd-msg').textContent = bars < 4 ? `${bars} ${bars === 1 ? 'Takt' : 'Takte'} dirigiert. Gleich weiter, ohne anzuhalten!` : `${bars} Takte am Stück. Du kannst den ${FIGURES[S.count].name} dirigieren!`;
    };
    svg.addEventListener('pointerdown', (e) => { down = true; next = 0; bars = 0; halt(); stage.light(-1); box.classList.add('tracing'); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* geht auch ohne */ } move(e); });
    svg.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel'].forEach((n) => svg.addEventListener(n, () => { if (!down) return; down = false; box.classList.remove('tracing'); halt(); go(); }));
  }
  draw();
  return () => stop();
}

// ---------- Zeichen der Hände ----------
// beats: Größe der Bewegung je Schlag (4/4); hold = Schlag, auf dem die Hand stehen bleibt; end = danach Schluss
const CUES = [
  { id: 'auftakt', name: 'Auftakt', text: 'Die Hand hebt sich, bevor es losgeht. In diesem Moment atmest du ein. Auf dem nächsten Schlag fängst du an.', start: 3, amp: [1, 1, 1, 1, 1] },
  { id: 'laut', name: 'Laut', text: 'Große Bewegungen heißen: laut spielen.', start: 0, amp: [1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25, 1.25] },
  { id: 'leise', name: 'Leise', text: 'Kleine Bewegungen heißen: leise spielen.', start: 0, amp: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4] },
  { id: 'lauter', name: 'Lauter werden', text: 'Die Bewegung wächst von Schlag zu Schlag. Oft hebt sich dazu die linke Hand mit der Handfläche nach oben.', start: 0, amp: [0.35, 0.45, 0.58, 0.7, 0.85, 1, 1.12, 1.25] },
  { id: 'fermate', name: 'Fermate', text: 'Die Hand bleibt stehen: Halte deinen Ton, bis sie sich wieder bewegt. In den Noten steht dafür ein Bogen mit einem Punkt.', start: 0, amp: [1, 1, 1, 1, 1, 1, 1], hold: 2 },
  { id: 'schluss', name: 'Abwinken', text: 'Ein kleiner Kreis in der Luft, dann ist die Hand still: Alle hören genau zusammen auf.', start: 0, amp: [1, 1, 1, 1], end: true },
];
const CUE_MS = 800, HOLD_MS = 2200, CIRCLE_MS = 700;
function cuesView(el) {
  let stop = () => {}, on = null;
  el.innerHTML = `
    <section class="panel sn-intro">${finchSvg(64, 'happy')}<p>Ein Dirigent spricht mit den Händen. Tippe ein Zeichen an und schau, was der Fink macht.</p></section>
    <div class="cd-stage"></div>
    <section class="panel cd-cue" aria-live="polite"><h2>Was sagt die Hand?</h2><p>Tippe unten auf ein Zeichen.</p></section>
    <div class="cd-cues">${CUES.map((c) => `<button type="button" class="btn" data-cue="${c.id}" aria-pressed="false">${c.name}</button>`).join('')}</div>
    <p class="ex-tip">💡 <b>Im Orchester:</b> Stell den Notenständer so, dass du über den Rand den Dirigenten siehst. Schau mindestens am Anfang jeder Zeile kurz hoch.</p>`;
  const stage = createStage(el.querySelector('.cd-stage'), 0, { mirror: true });
  const rest = handAt(4, 3, 0.42, 0.8);
  stage.move(rest);
  function play(c) {
    stop();
    const marks = c.amp.map((_, i) => CUE_MS * i + (c.hold != null && i > c.hold ? HOLD_MS : 0)), circleAt = CUE_MS * c.amp.length;
    stop = loop((t) => {
      let i = marks.length - 1;
      while (i > 0 && marks[i] > t) i--;
      const past = t - marks[i], b = (c.start + i) % 4, next = c.amp[i + 1] ?? c.amp[i];
      if (c.end && t >= circleAt) {
        const f = Math.min(1, (t - circleAt) / CIRCLE_MS), a = Math.PI * 2 * f, p = handAt(4, 0, 0);
        stage.move([p[0] + 16 * Math.sin(a), p[1] - 16 + 16 * Math.cos(a)]);
        return f < 1;
      }
      let f = past / CUE_MS;
      if (i === c.hold) f = past < CUE_MS * 0.45 ? f : past < CUE_MS * 0.45 + HOLD_MS ? 0.45 : f - HOLD_MS / CUE_MS;
      if (i === marks.length - 1 && !c.end) { f = Math.min(f, 0.45); stage.move(handAt(4, b, swing(f), c.amp[i])); return f < 0.45; }
      f = Math.max(0, Math.min(1, f));
      stage.move(handAt(4, b, swing(f), c.amp[i] + (next - c.amp[i]) * f));
      return true;
    });
  }
  el.querySelectorAll('[data-cue]').forEach((b) => b.addEventListener('click', () => {
    if (on) { on.classList.remove('on'); on.setAttribute('aria-pressed', 'false'); }
    on = b; b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
    const c = CUES.find((x) => x.id === b.dataset.cue);
    el.querySelector('.cd-cue').innerHTML = `<h2>${c.name}</h2><p>${c.text}</p>`;
    play(c);
  }));
  return () => stop();
}

// ---------- Folgen ----------
const TOL = { locker: 200, normal: 140, streng: 95 };   // ms um den Schlag
const tolOf = (level) => TOL[level] || TOL[Object.keys(LEVELS)[0]];
function followView(el, env) {
  const pid = env.profile.id, tol = tolOf(env.level);
  const fx = createFxAudio(() => true, 0.8, 120);
  let stop = () => {}, gone = false, offKey = () => {};
  function menu(msg = '') {
    stop(); offKey();
    const d = getState();
    el.innerHTML = `<section class="panel sn-intro">${finchSvg(64, 'normal')}<p>Der Fink dirigiert. Tippe auf jeden Schlag einmal, genau wenn die Hand unten ankommt. Das Tempo bestimmt allein der Dirigent.</p></section>${msg}
      <div class="cards">${TASKS.map((t, i) => `<button type="button" class="card ex" data-task="${i + 1}"><span class="card-title">${i + 1}. ${t.title}</span><span class="card-meta">${t.text}</span>${starsHtml(songResult(d, pid, taskId(i + 1)).stars || 0)}</button>`).join('')}</div>
      ${(env.songs || []).length ? `<h2>${isVoice() ? 'Mit deiner Stimme' : 'Mit deinem Instrument'}</h2><p class="muted">Jetzt spielst du ein Stück, und der Fink gibt das Tempo vor. Die App hört zu wie sonst auch.</p>
      <div class="cards">${env.songs.map((s) => `<a class="card" href="#/lied/${encodeURIComponent(s.id)}?dirigent"><span class="card-title">🪄 ${s.title.replace(/[&<>]/g, '')}</span><span class="card-meta">${s.sub}</span></a>`).join('')}</div>` : ''}`;
    el.querySelectorAll('[data-task]').forEach((b) => b.addEventListener('click', () => run(Number(b.dataset.task))));
  }
  function run(n) {
    const T = TASKS[n - 1], task = makeTask(n), taps = [];
    el.innerHTML = `<div class="cd-run"><h2>${T.title} <span class="muted">${n <= 2 || n === 3 ? FIGURES[task.count].name : ''}</span></h2>
      <div class="cd-stage"></div><p class="cd-say" aria-live="polite">${n <= 2 ? 'Ein Takt nur schauen …' : 'Achtung, Auftakt …'}</p>
      <button type="button" class="cd-pad">Hier auf jeden Schlag tippen</button>
      <p><button type="button" class="btn" id="cd-stop">■ Abbrechen</button></p></div>`;
    const stage = createStage(el.querySelector('.cd-stage'), task.count, { mirror: true, path: !!T.path });
    const pad = el.querySelector('.cd-pad'), say = el.querySelector('.cd-say'), wait = 900, began = performance.now() + wait;
    el.querySelector('.cd-run').scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
    const tap = (at) => {
      const t = at - began;
      if (t < task.beats[task.first].t - 400) return;
      taps.push(t);
      fx.play((ctx, out) => playClick(ctx, out, ctx.currentTime, false, 0.5));
      // gleich zeigen, wie nah der Tipp am nächsten Schlag war
      const near = task.beats.slice(task.first).reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a) ? b.t - t : a), 1e9);
      pad.classList.remove('ok', 'off'); void pad.offsetWidth; pad.classList.add(Math.abs(near) <= tol ? 'ok' : 'off');
      say.textContent = Math.abs(near) <= tol * 0.5 ? 'Genau!' : Math.abs(near) > tol ? 'Schau auf die Hand' : near > 0 ? 'ein bisschen früh' : 'ein bisschen spät';
    };
    const stamp = (e) => (e.timeStamp > 0 && Math.abs(performance.now() - e.timeStamp) < 500 ? e.timeStamp : performance.now());
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(stamp(e)); });
    const key = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && e.target.id !== 'cd-stop') { e.preventDefault(); tap(stamp(e)); } };
    document.addEventListener('keydown', key);
    offKey = () => { document.removeEventListener('keydown', key); offKey = () => {}; };
    let told = -1;
    stop = loop((t0) => {
      const t = t0 - wait;
      if (t < 0) { const first = task.beats[0]; stage.move(handAt(task.count, first.b, 0)); return true; }
      const now = taskAt(task, t), beat = task.beats[now.i];
      stage.move(now.tip);
      stage.light(t - beat.t < 220 ? now.b : -1);
      if (now.i !== told) { told = now.i; if (now.i === task.first - 1) say.textContent = 'Gleich geht es los …'; else if (beat.hold) say.textContent = 'Fermate: warten!'; }
      if (t < task.end + 250) return true;
      finish(n, task, taps);
      return false;
    });
    el.querySelector('#cd-stop').addEventListener('click', () => menu());
  }
  async function finish(n, task, taps) {
    offKey();
    const r = judgeTaps(task, taps, tol), hits = r.marks.filter((m) => m !== null).sort((a, b) => a - b), mid = hits.length ? hits[Math.floor(hits.length / 2)] : 0;
    let stars = 0, cards = [];
    if (taps.length) {
      try {
        await mutate((d) => {
          const before = cheerBefore(d, pid);
          stars = recordPlay(d, pid, { song: taskId(n), tempo: 100, ms: task.end, ok: r.ok, total: r.total, level: env.level }).stars;
          cards = cheerAfter(before, d, pid);
        });
      } catch (e) { /* Banner zeigt den Grund */ }
    }
    if (gone) return;
    const tip = hits.length < r.total / 2 ? 'Tipp: Such dir den tiefsten Punkt der Bewegung. Genau dort ist der Schlag.'
      : mid > 60 ? 'Du kommst meist ein bisschen spät. Schau schon auf den Weg nach unten, nicht erst auf den Schlag.'
        : mid < -60 ? 'Du bist meist ein bisschen zu früh. Warte, bis die Hand wirklich ankommt.' : 'Du bist sehr nah am Dirigenten. Gut gemacht!';
    el.innerHTML = `<section class="panel cd-result">${finchSvg(90, stars >= 2 ? 'happy' : 'normal')}<h2>${r.ok} von ${r.total} Schlägen getroffen</h2>
      <p class="sn-best">${starsHtml(stars, true)}</p><p>${tip}</p>
      <p class="ear-actions"><button class="play" type="button" id="cd-again">↺ Nochmal</button>${n < TASKS.length ? '<button class="btn" type="button" id="cd-next">Nächste Aufgabe ›</button>' : ''}<button class="btn" type="button" id="cd-menu">Alle Aufgaben</button></p></section>`;
    el.querySelector('#cd-again').addEventListener('click', () => run(n));
    if (n < TASKS.length) el.querySelector('#cd-next').addEventListener('click', () => run(n + 1));
    el.querySelector('#cd-menu').addEventListener('click', () => menu());
    showCheer(cards, pid);
  }
  menu();
  // App im Hintergrund: Durchgang abbrechen
  const hide = () => { if (document.hidden && el.querySelector('.cd-run')) menu('<p class="ex-tip">Angehalten, weil die App im Hintergrund war.</p>'); };
  document.addEventListener('visibilitychange', hide);
  return () => { gone = true; stop(); offKey(); document.removeEventListener('visibilitychange', hide); fx.close(); };
}
