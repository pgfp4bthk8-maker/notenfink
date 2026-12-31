// Schlagzeug-Ansichten (seit 0.81.0): #/trommeln (Lernpfad) und #/trommeln/<id> (üben). Noten und Regeln in drums.js.
//
// Drei Arten zu üben: „Trommeln“ (das Mikrofon hört, wann geschlagen wird, mit Sternen), „Auf dem iPad tippen“
// (zwei Flächen, ohne Sterne wie „Rhythmus tippen“) und Anhören. Still, solange das Kind spielt (Regel 2).

import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { finchSvg } from './finch.js';
import { LEVELS } from './judge.js';
import { loadSettings, songTempo, saveSongTempo, TEMPO_MIN, TEMPO_MAX, TEMPO_STEP } from './settings.js';
import { createClicker, countInClicks } from './click.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { DRUM_STAGES, DRUM_TYPES, DRUM_PIECES, DRUM_RUNS, drumState, drumProgress, drumUnlock, setDrumStage, drumExerciseId, makeDrum, createHitFinder, judgeHits } from './drums.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seedOf = new Map(), modeOf = { now: 'trommel' };
const TEMPO_START = 85;

// ---------- Klang zum Anhören ----------
// Snare und Bassdrum aus der Orchester-Sammlung, die Hi-Hat ist selbst erzeugtes Rauschen. Nur beim Anhören, nie beim Üben.
export function createDrumKit() {
  let ctx = null, out = null, loading = null, srcs = [];
  const buf = {};
  const noise = () => {
    const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.08), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
    return b;
  };
  const load = (key, file) => fetch(`./sounds/percussion-mp3/${file}.mp3`).then((r) => { if (!r.ok) throw new Error('klang'); return r.arrayBuffer(); })
    .then((a) => new Promise((ok, no) => { ctx.decodeAudioData(a, ok, no); })).then((b) => { buf[key] = b; });
  return {
    /** Im Fingertipp aufrufen (Safari) */
    ready() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return Promise.reject(new Error('kein-audio'));
      if (!ctx) {
        ctx = new AC(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); buf.H = noise();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (!loading) loading = Promise.all([load('S', 'D2'), load('B', 'C2')]).catch((e) => { loading = null; throw e; });
      return loading;
    },
    /** list: [{ at (performance.now), hit }] */
    schedule(list) {
      if (!ctx) return;
      const lat = ctx.outputLatency || ctx.baseLatency || 0;
      const base = ctx.currentTime - performance.now() / 1000 - lat;
      list.forEach(({ at, hit }) => [...hit].forEach((k) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buf[k];
        g.gain.value = k === 'H' ? 0.35 : 3;
        let node = s;
        if (k === 'H') { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; s.connect(f); node = f; }
        node.connect(g).connect(out);
        s.start(Math.max(ctx.currentTime, base + at / 1000));
        srcs.push(s);
      }));
    },
    cancel() { srcs.forEach((s) => { try { s.stop(); } catch (e) { /* schon aus */ } }); srcs = []; },
    close() { this.cancel(); if (ctx) ctx.close().catch(() => {}); ctx = null; },
  };
}

// ---------- Startseite und Lernpfad ----------
export function drumHome(p, d, { starsHtml, songResult }) {
  if (!p) return '';
  const st = drumState(p), n = st.stage;
  const stars = (id) => starsHtml(songResult(d, p.id, id).stars || 0);
  const card = (x) => `<a class="card" href="#/trommeln/tr-st-${x.id}"><span class="card-title">${esc(x.title)}</span>
      <span class="card-meta">${x.meter}-Takt · ab Stufe ${x.st}</span>${stars(`tr-st-${x.id}`)}</a>`;
  const left = Math.max(0, DRUM_RUNS - drumProgress(d, p.id, n));
  return `<section>
      <h2>🥁 Trommeln · Stufe ${n}: ${esc(DRUM_STAGES[n - 1].title)}</h2>
      <p class="stage-link"><a href="#/trommeln">📖 Was ist neu? Erklärung und alle Stufen ›</a></p>
      <div class="cards">
        ${st.unlocked > n ? `<a class="card new-stage" href="#/trommeln"><span class="card-title">✨ Freigeschaltet: Stufe ${st.unlocked}</span><span class="card-meta">${esc(DRUM_STAGES[st.unlocked - 1].title)} – tippen zum Ausprobieren</span></a>` : ''}
        ${DRUM_TYPES.map((t) => `<a class="card ex" href="#/trommeln/${drumExerciseId(n, t.id)}"><span class="card-title">${t.icon} ${esc(t.title)}</span>
          <span class="card-meta">${esc(t.text)}${t.id === 'blatt' && n === st.unlocked && n < DRUM_STAGES.length ? ` Noch ${left}× mit 2 Sternen bis Stufe ${n + 1}.` : ''}</span>${stars(drumExerciseId(n, t.id))}</a>`).join('')}
      </div>
    </section>
    <section><h2>🎵 Trommel-Stücke</h2><p class="muted">Kleine Stücke zum Vorspielen, extra für Notenfink geschrieben. Probieren darfst du alle.</p>
      <div class="cards">${DRUM_PIECES.map(card).join('')}</div></section>`;
}

export function viewDrumStages(root, env) {
  const p = env.profile, st = drumState(p), n = st.stage, stage = DRUM_STAGES[n - 1];
  const ex = makeDrum(drumExerciseId(n, 'muster'), 3);
  root.innerHTML = `
    <header class="bar"><a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Start</a><h1 class="bar-title">🥁 Trommeln · Stufe ${n}</h1></header>
    <main class="stage-page">
      <section class="panel"><h2>${esc(stage.title)}</h2>${stage.explain.map((t) => `<p>${esc(t)}</p>`).join('')}
        <div class="sheet drum-sheet"><div id="dr-ex"></div></div>
        <p class="btn-row">${DRUM_TYPES.map((t) => `<a class="btn" href="#/trommeln/${drumExerciseId(n, t.id)}">${t.icon} ${esc(t.title)} ›</a>`).join('')}</p>
        ${n < 11 ? '<p class="muted">Du brauchst nur eine kleine Trommel oder eine Übungsplatte und zwei Stöcke. Ein fester Karton geht auch.</p>' : '<p class="muted">Ab hier brauchst du ein Schlagzeug mit Bassdrum, Snare und Hi-Hat. Die App hört, wann du schlägst, aber nicht, welche Trommel es ist.</p>'}
      </section>
      ${DRUM_PIECES.some((x) => x.st === n) ? `<section class="panel"><h2>🎵 ${DRUM_PIECES.filter((x) => x.st === n).length === 1 ? 'Ein Stück' : 'Stücke'} auf dieser Stufe</h2>
        <p class="btn-row">${DRUM_PIECES.filter((x) => x.st === n).map((x) => `<a class="btn" href="#/trommeln/tr-st-${x.id}">${esc(x.title)} ›</a>`).join('')}</p></section>` : ''}
      <section class="panel"><h2>Alle Stufen</h2>
        <ul class="stage-list acc-stages">${DRUM_STAGES.map((x, i) => (i < st.unlocked
    ? `<li><button class="linkish${i + 1 === n ? ' on' : ''}" type="button" data-n="${i + 1}">${i + 1 === n ? '▶ ' : ''}Stufe ${i + 1}: ${esc(x.title)}</button></li>` : `<li>🔒 Stufe ${i + 1}: ${esc(x.title)}</li>`)).join('')}</ul>
        <p class="muted">Die nächste Stufe wird frei, wenn du ${DRUM_RUNS}× „Vom Blatt“ deiner höchsten Stufe mit 2 Sternen geschafft hast
          (jetzt: ${drumProgress(env.getState(), p.id, st.unlocked)} von ${DRUM_RUNS}).</p>
        <p class="muted">Du trommelst schon länger? <button class="linkish" type="button" id="dr-skip">Alle Stufen freischalten</button></p>
      </section>
    </main>`;
  // Beispiel: die ersten zwei Takte
  window.ABCJS.renderAbc(root.querySelector('#dr-ex'), ex.abc.replace(/^((?:.*\n){5})((?:[^|]*\|){2})[\s\S]*$/, '$1$2]'),
    { responsive: 'resize', staffwidth: 560, format: { annotationfont: 'Helvetica 13 bold' } });
  const again = () => env.reroute();
  root.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', async () => { await env.mutate((d) => setDrumStage(d, p.id, Number(b.dataset.n))); again(); }));
  root.querySelector('#dr-skip').addEventListener('click', async () => {
    if (!window.confirm('Alle Trommel-Stufen freischalten? Du kannst dann jede Stufe frei wählen.')) return;
    await env.mutate((d) => { const q = d.profiles.find((x) => x.id === p.id); if (q) q.drums = { ...(q.drums || {}), stage: n, unlocked: DRUM_STAGES.length }; });
    again();
  });
  return () => {};
}

// ---------- Üben ----------
export function viewDrum(root, env) {
  const p = env.profile;
  const piece = /^tr-st-/.test(env.id);
  if (!seedOf.has(env.id)) seedOf.set(env.id, 1 + Math.floor(Math.random() * 1e6));
  const song = makeDrum(env.id, seedOf.get(env.id));
  if (!song) { location.replace('#/'); return () => {}; }
  const tapping = modeOf.now === 'tippen';
  const level = (env.prefs && env.prefs.level) || 'locker', tol = LEVELS[level].onsetMs;
  root.innerHTML = `
    <header class="bar"><a class="back" href="#/" aria-label="Zurück">‹ Start</a><h1 class="bar-title">🥁 ${esc(song.title)}</h1></header>
    <div class="controls">
      <button class="play" id="play" type="button">▶ Los</button>
      <button class="demo" id="demo" type="button">🔊 Vorspielen</button>
      ${piece ? '' : '<button class="chip" id="newnotes" type="button">🎲 Neue Noten</button>'}
      <div class="tempo"><div class="tempo-row">
        <button class="step" id="slower" type="button" aria-label="Langsamer">−</button>
        <input id="tempo" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}" step="${TEMPO_STEP}" value="${songTempo(p.id, env.id, TEMPO_START)}" aria-label="Tempo">
        <button class="step" id="faster" type="button" aria-label="Schneller">+</button></div>
        <div class="tempo-label" id="tempo-label"></div></div>
    </div>
    <div class="duet-bar"><span class="duet-label">So üben</span>
      <button class="chip${tapping ? '' : ' on'}" type="button" data-mode="trommel" aria-pressed="${!tapping}">🥁 Trommeln</button>
      <button class="chip${tapping ? ' on' : ''}" type="button" data-mode="tippen" aria-pressed="${tapping}">👆 Auf dem Bildschirm tippen</button></div>
    <p class="ex-tip">${tapping ? '👆 Tippe mit beiden Händen auf die zwei Flächen unten. So kannst du leise üben. Sterne gibt es dabei nicht, die Übe-Zeit zählt.'
    : '🥁 Schlag genau dann, wenn der Ball landet. Die App hört, <b>wann</b> du schlägst.'}${song.set ? ' Noten übereinander schlägst du gleichzeitig.' : ' R = rechte Hand, L = linke Hand.'}</p>
    <p class="note-msg" id="msg" hidden></p>
    <div class="metro" id="metro" hidden></div>
    <main class="sheet acc-sheet drum-sheet"><div id="notes"></div></main>
    <p class="info">${esc(song.meter)}-Takt · Zuhören: ${tapping ? 'Tippen' : env.settings.listen ? `an (${esc(LEVELS[level].name)})` : 'aus'}${env.sim ? ' · <b>Simulation</b>' : ''}<br><span class="src">Von Notenfink</span></p>
    ${tapping ? '<div class="drum-pads" id="pads"><div class="drum-pad" data-pad="L">Links</div><div class="drum-pad" data-pad="R">Rechts</div></div>' : ''}
    <div class="done" id="done" hidden><div class="done-box">
      <div id="done-finch"></div><p class="done-text" id="done-text"></p><div id="done-stars"></div>
      <p class="done-detail" id="done-detail"></p><p class="unlock" id="done-unlock" hidden></p>
      <div class="done-buttons"><button class="play" id="again" type="button">↺ Nochmal</button>
        ${piece ? '' : '<button class="btn" id="again-new" type="button">🎲 Neue Noten</button>'}
        <a class="btn" href="#/">Zur Startseite</a></div></div></div>`;
  const $ = (s) => root.querySelector(s);
  const kit = createDrumKit(), clicker = createClicker(), cleanup = [() => kit.close(), () => clicker.close()];
  let listener = null, unsub = null, stopMetro = null, grid = null, startedAt = null, demo = false, busy = false, gone = false;
  let targets = [], found = [], finder = null, gate = 0.01, quiet = null, painted = 0;

  const tempo = $('#tempo');
  const showTempo = (save) => {
    const v = Number(tempo.value);
    if (save) saveSongTempo(p.id, env.id, v);
    $('#tempo-label').innerHTML = `Tempo <b>${v} %</b>${v === TEMPO_MAX ? ' <span class="muted">· Zieltempo</span>' : ''}`;
  };
  showTempo(false);
  tempo.addEventListener('input', () => showTempo(true));
  [['#slower', -1], ['#faster', 1]].forEach(([s, k]) => $(s).addEventListener('click', () => { tempo.value = String(Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Number(tempo.value) + k * TEMPO_STEP))); showTempo(true); }));
  const idle = () => !busy && player.state !== 'play' && player.state !== 'loading';
  const fresh = () => { seedOf.set(env.id, seedOf.get(env.id) + 1); env.reroute(); };
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { if (idle()) { modeOf.now = b.dataset.mode; env.reroute(); } }));
  if ($('#newnotes')) $('#newnotes').addEventListener('click', () => { if (idle()) fresh(); });

  const player = createPlayer($('#notes'), song, {
    onGrid(g) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      grid = g;
      if (!g) { $('#metro').hidden = true; clicker.cancel(); kit.cancel(); return; }
      stopMetro = startMetro($('#metro'), g, { keepRunning: env.settings.metro });
      if (env.settings.countClick) clicker.schedule(countInClicks(g));
      const wholeMs = (g.beatMs * 4) / player.beats.len;
      const list = song.hits.map((h) => ({ hit: h.hit, at: g.musicAt + h.pos * wholeMs, gapMs: h.gap * wholeMs }));
      if (demo) { kit.schedule(list); return; }
      if (tapping || listener) plan(list);
    },
    onState(s) {
      $('#play').textContent = s === 'play' ? '■ Stopp' : '▶ Los';
      $('#play').classList.toggle('stop', s === 'play');
      $('#demo').disabled = s === 'play';
      if (s === 'done') finish(true);
      if (s === 'stop') finish(false);
    },
  }, { abc: song.abc, mixed: true, beatMarks: env.settings.beatMarks });
  if (!player) return () => cleanup.forEach((f) => f());
  cleanup.push(() => player.destroy());
  let els = [...$('#notes').querySelectorAll('.abcjs-note')].filter((e) => !e.classList.contains('abcjs-rest'));
  if (els.length !== song.hits.length) els = [];

  function plan(list) {
    targets = list; found = []; quiet = []; painted = 0; gate = 0.01;
    els.forEach((e) => e.classList.remove('acc-ok', 'acc-bad', 'acc-near'));
    finder = createHitFinder(env.settings.latencyMs || 0);
    if (!tapping && listener.sim) {
      const lat = env.settings.latencyMs || 0, errs = env.sim === 'fehler';
      const sim = [];
      targets.forEach((t, k) => {
        if (errs && k % 9 === 8) return;                                   // vergessen
        sim.push({ at: t.at + lat + (errs && k % 7 === 6 ? t.gapMs * 0.55 : ((k * 37) % 31) - 15) });
        if (errs && k % 12 === 5) sim.push({ at: t.at + lat + t.gapMs * 0.5 }); // zu viel
      });
      listener.sim.hit(sim);
    }
  }
  function onFrame(f) {
    if (!grid || !targets.length || tapping) return;
    if (f.t < grid.musicAt - 150) { quiet.push(f.rms); return; }
    if (quiet) {
      quiet.sort((a, b) => a - b);
      if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      gate = Math.max(0.006, listener.gate); quiet = null;
    }
    const hit = finder(f, gate);
    if (hit != null) found.push(hit);
    paint(f.t);
  }
  // Noten einfärben, sobald ihr Fenster vorbei ist
  function paint(now) {
    let to = painted;
    while (to < targets.length && now > targets[to].at + tol * 1.5 + (env.settings.latencyMs || 0) + 60) to++;
    if (to === painted) return;
    const { res } = judgeHits(targets, found, tol);
    for (; painted < to; painted++) color(painted, res[painted]);
  }
  const color = (i, r) => { if (!els[i]) return; els[i].classList.remove('acc-ok', 'acc-bad', 'acc-near'); els[i].classList.add(r.ok ? 'acc-ok' : r.near ? 'acc-near' : 'acc-bad'); };

  if (tapping) {
    const down = (e) => {
      const pad = e.target.closest('.drum-pad');
      if (!pad) return;
      e.preventDefault();
      pad.classList.add('on'); setTimeout(() => pad.classList.remove('on'), 110);
      const t = performance.now();
      if (targets.length) { found.push(t); paint(t); }
    };
    $('#pads').addEventListener('pointerdown', down);
    const timer = setInterval(() => { if (targets.length) paint(performance.now()); }, 60);
    cleanup.push(() => clearInterval(timer));
    document.body.classList.add('tapping');
    cleanup.push(() => document.body.classList.remove('tapping'));
  }

  async function finish(done) {
    if (stopMetro) { stopMetro(); stopMetro = null; }
    $('#metro').hidden = true;
    clicker.cancel();
    const ms = startedAt ? performance.now() - startedAt : 0, list = targets, wasDemo = demo;
    startedAt = null; targets = []; grid = null; demo = false;
    if (unsub) { unsub(); unsub = null; }
    if (listener && listener.sim) listener.sim.cancel();
    if (!done || wasDemo) { if (wasDemo && !done) kit.cancel(); return; }
    let r = null;
    if (list.length) {
      const j = judgeHits(list, found, tol);
      j.res.forEach((x, i) => color(i, x));
      const good = j.res.filter((x) => x.ok).length, near = j.res.filter((x) => x.near).length;
      // Fast richtig zählt wie bei den Liedern; überzählige Schläge ziehen ab (sonst reichte wildes Trommeln)
      const ok = Math.max(0, good + near * LEVELS[level].near - j.extra);
      const offs = j.res.filter((x) => x.off != null).map((x) => x.off).sort((a, b) => a - b);
      r = { ...j, good, near, ok, total: list.length, mid: offs.length ? offs[offs.length >> 1] : 0, some: offs.length >= 6 };
    }
    const starred = r && !tapping;
    let earned = null, unlocked = null, cards = [];
    if (ms > 3000) {
      try {
        await env.mutate((d) => {
          const before = cheerBefore(d, p.id);
          earned = env.recordPlay(d, p.id, { song: env.id, tempo: Number(tempo.value), ms, ...(starred ? { ok: r.ok, total: r.total, level } : {}) });
          if (starred && !piece) unlocked = drumUnlock(d, p.id);
          cards = cheerAfter(before, d, p.id, { stage: unlocked ? { label: `Trommel-Stufe ${unlocked}`, title: DRUM_STAGES[unlocked - 1].title, href: '#/trommeln', link: 'Ansehen ›' } : null });
        });
      } catch (e) { earned = null; }
    }
    if (gone) return;
    const share = r ? r.ok / r.total : 1;
    $('#done-finch').innerHTML = finchSvg(120, share >= 0.7 ? 'happy' : 'normal');
    $('#done-text').textContent = r && r.good === r.total && !r.extra ? 'Genau im Takt!' : 'Geschafft!';
    $('#done-stars').innerHTML = starred && earned ? env.starsHtml(earned.stars, true) : '';
    const why = {};
    if (r) r.res.filter((x) => !x.ok).forEach((x) => { why[x.reason] = (why[x.reason] || 0) + 1; });
    const lines = [];
    if (r) {
      lines.push(`<b>${r.good} von ${r.total}</b> Schlägen im Takt${r.near ? ` · ${r.near} fast richtig` : ''}`);
      const w = Object.entries(why).map(([k, v]) => `${v}× ${esc(k)}`);
      if (r.extra) w.push(`${r.extra}× ein Schlag zu viel`);
      if (w.length) lines.push(`<span class="muted">${w.join(', ')}</span>`);
      if (r.some && Math.abs(r.mid) >= 45) lines.push(`<span class="muted">Du warst meistens ein bisschen ${r.mid > 0 ? 'hinter' : 'vor'} dem Ball. ${r.mid > 0 ? 'Hol früher aus, dann triffst du genau.' : 'Warte, bis er wirklich landet.'}</span>`);
      if (tapping) lines.push('<span class="muted">Beim Tippen gibt es keine Sterne, die Übe-Zeit zählt.</span>');
    } else lines.push('<span class="muted">Sterne gibt es, wenn die App zuhört: Einstellungen → Zuhören.</span>');
    $('#done-detail').innerHTML = lines.join('<br>');
    $('#done-unlock').hidden = !unlocked;
    if (unlocked) $('#done-unlock').innerHTML = `✨ <b>Trommel-Stufe ${unlocked} ist frei:</b> ${esc(DRUM_STAGES[unlocked - 1].title)}! <a href="#/trommeln">Ansehen ›</a>`;
    $('#done').hidden = false;
    showCheer(cards, p.id);
  }

  async function go() {
    if (busy) return;
    if (player.state === 'play') { player.stop(); return; }
    $('#done').hidden = true; $('#msg').hidden = true;
    if (env.settings.countClick) clicker.unlock();
    listener = null;
    if (!tapping && env.settings.listen) {
      busy = true;
      try { listener = await env.getListener(); } catch (e) { $('#msg').textContent = env.micError(e); $('#msg').hidden = false; }
      busy = false;
      if (gone) return;
      if (listener) unsub = listener.onFrame(onFrame);
    }
    demo = false; startedAt = performance.now();
    player.start(Number(tempo.value), null);
  }
  $('#play').addEventListener('click', go);
  $('#again').addEventListener('click', go);
  if ($('#again-new')) $('#again-new').addEventListener('click', fresh);
  $('#demo').addEventListener('click', async () => {
    if (!idle()) return;
    $('#done').hidden = true; busy = true;
    try { await kit.ready(); } catch (e) { busy = false; $('#msg').textContent = 'Vorspielen geht gerade nicht – die Trommel-Klänge ließen sich nicht laden.'; $('#msg').hidden = false; return; }
    busy = false;
    if (gone) return;
    demo = true; startedAt = null;
    player.start(Number(tempo.value), null);
  });
  const onHide = () => { if (document.visibilityState === 'hidden' && player.state === 'play') player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  cleanup.push(() => document.removeEventListener('visibilitychange', onHide), () => { if (unsub) unsub(); if (stopMetro) stopMetro(); });
  return () => { gone = true; cleanup.forEach((f) => f()); };
}
