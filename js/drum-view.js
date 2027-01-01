// Schlagzeug-Ansichten (seit 0.81.0): #/trommeln (Lernpfad) und #/trommeln/<id> (üben). Noten und Regeln in drums.js.
//
// Drei Arten zu üben: „Trommeln“ (das Mikrofon hört, wann geschlagen wird, mit Sternen), „Auf dem iPad tippen“
// (zwei Flächen, ohne Sterne wie „Rhythmus tippen“) und Anhören. Still, solange das Kind spielt (Regel 2).

import { createReveal, lineOf, colorTime } from './reveal.js';
import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { finchSvg } from './finch.js';
import { LEVELS } from './judge.js';
import { loadSettings, songTempo } from './settings.js';
import { practiceHtml, choiceHtml, wirePractice } from './practice-bar.js';
import { loudTip } from './signs.js';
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
      list.forEach(({ at, hit, vol = 1 }) => [...hit].forEach((k) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = buf[k];
        g.gain.value = (k === 'H' ? 0.35 : 3) * vol;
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

// ---------- Bereich „Lernpfad“ und Stufen-Seite ----------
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
      <p><a class="btn" href="#/pfad">Alle Stufen im Lernpfad ›</a></p>
      <section class="panel">
        <p class="muted">Die nächste Stufe wird frei, wenn du ${DRUM_RUNS}× „Vom Blatt“ deiner höchsten Stufe mit 2 Sternen geschafft hast
          (jetzt: ${drumProgress(env.getState(), p.id, st.unlocked)} von ${DRUM_RUNS}).</p>
        <p class="muted">Du trommelst schon länger? <button class="linkish" type="button" id="dr-skip">Alle Stufen freischalten</button></p>
      </section>
    </main>`;
  // Beispiel: die ersten zwei Takte
  window.ABCJS.renderAbc(root.querySelector('#dr-ex'), ex.abc.replace(/^((?:.*\n){5})((?:[^|]*\|){2})[\s\S]*$/, '$1$2]'),
    { responsive: 'resize', staffwidth: 560, format: { annotationfont: 'Helvetica 13 bold' } });
  const again = () => env.reroute();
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
  const song = makeDrum(env.id, seedOf.get(env.id), { loud: !env.test });
  if (!song) { location.replace('#/'); return () => {}; }
  const test = env.test || null;   // Einstiegstest (placement.js): { title, done(ok, total) } – speichert nichts
  const tapping = !test && modeOf.now === 'tippen';
  const level = test ? 'locker' : (env.prefs && env.prefs.level) || 'locker', tol = LEVELS[level].onsetMs;
  root.innerHTML = `
    ${practiceHtml({
    back: test ? ['#/pfad', 'Lernpfad'] : ['#/', 'Heute'], title: test ? test.title : song.title, how: `${tapping ? 'Auf dem Bildschirm tippen' : 'Trommeln'} · ${song.meter}-Takt`,
    tools: piece || test ? '' : '<button class="chip" id="newnotes" type="button">🎲 Neue Noten</button>',
    sheet: `<h3>Wie spielst du?</h3>${choiceHtml([{ id: 'trommel', label: '🥁 Trommeln', sub: 'die App hört zu, mit Sternen' }, { id: 'tippen', label: '👆 Tippen', sub: 'leise auf dem Bildschirm, ohne Sterne' }], tapping ? 'tippen' : 'trommel', 'mode')}`,
    tempo: test ? TEMPO_START : songTempo(p.id, env.id, TEMPO_START),
  })}
    <div class="song-tips"><p class="ex-tip">${tapping ? '👆 Tippe mit beiden Händen auf die zwei Flächen unten.' : '🥁 Schlag genau dann, wenn der Ball landet. Die App hört, <b>wann</b> du schlägst.'}${song.set ? ' Noten übereinander schlägst du gleichzeitig.' : ' R = rechte Hand, L = linke Hand.'}</p>${loudTip(song.abc)}</div>
    <main class="sheet acc-sheet drum-sheet"><div id="notes"></div></main>
    <p class="info">${esc(song.meter)}-Takt · Zuhören: ${tapping ? 'Tippen' : env.settings.listen ? `an (${esc(LEVELS[level].name)})` : 'aus'}${env.sim ? ' · <b>Simulation</b>' : ''}<br><span class="src">Von Notenfink</span></p>
    ${tapping ? '<div class="drum-pads" id="pads"><div class="drum-pad" data-pad="L">Links</div><div class="drum-pad" data-pad="R">Rechts</div></div>' : ''}
    <div class="done" id="done" hidden><div class="done-box">
      <div id="done-finch"></div><p class="done-text" id="done-text"></p><div id="done-stars"></div>
      <p class="done-detail" id="done-detail"></p><p class="unlock" id="done-unlock" hidden></p>
      <div class="done-buttons"><button class="play" id="again" type="button">↺ Nochmal</button>
        ${piece ? '' : '<button class="btn" id="again-new" type="button">🎲 Neue Noten</button>'}
        <a class="btn" href="#/">Fertig</a></div></div></div>`;
  const $ = (s) => root.querySelector(s);
  const kit = createDrumKit(), clicker = createClicker(), cleanup = [() => kit.close(), () => clicker.close()];
  let listener = null, unsub = null, stopMetro = null, grid = null, startedAt = null, demo = false, busy = false, gone = false;
  let targets = [], found = [], finder = null, gate = 0.01, quiet = null, painted = 0;

  const idle = () => !busy && (!player || (player.state !== 'play' && player.state !== 'loading'));
  const bar = wirePractice(root, { pid: p.id, id: env.id, idle, reroute: env.reroute });
  cleanup.push(() => bar.close());
  const fresh = () => { seedOf.set(env.id, seedOf.get(env.id) + 1); env.reroute(); };
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { if (idle()) { modeOf.now = b.dataset.mode; bar.again(); } }));
  if ($('#newnotes')) $('#newnotes').addEventListener('click', () => { if (idle()) fresh(); });

  const player = createPlayer($('#notes'), song, {
    onGrid(g) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      grid = g;
      if (!g) { $('#metro').hidden = true; clicker.cancel(); kit.cancel(); return; }
      stopMetro = startMetro($('#metro'), g, { keepRunning: env.settings.metro });
      if (env.settings.countClick) clicker.schedule(countInClicks(g));
      const wholeMs = (g.beatMs * 4) / player.beats.len;
      const list = song.hits.map((h) => ({ hit: h.hit, vol: h.vol, at: g.musicAt + h.pos * wholeMs, gapMs: h.gap * wholeMs }));
      if (demo) { kit.schedule(list); return; }
      if (tapping || listener) plan(list);
    },
    onState(s) {
      $('#play').textContent = s === 'play' ? '■ Stopp' : '▶ Los';
      $('#play').classList.toggle('stop', s === 'play');
      bar.setBusy(s === 'play');
      $('#demo').disabled = s === 'play';
      if (s === 'done') finish(true);
      if (s === 'stop') finish(false);
    },
  }, { abc: song.abc, mixed: true, beatMarks: env.settings.beatMarks });
  if (!player) return () => cleanup.forEach((f) => f());
  cleanup.push(() => player.destroy());
  let els = [...$('#notes').querySelectorAll('.abcjs-note')].filter((e) => !e.classList.contains('abcjs-rest'));
  if (els.length !== song.hits.length) els = [];

  const reveal = createReveal(colorTime(p));   // Farbe gleich, nach der Zeile oder am Ende
  function plan(list) {
    targets = list; found = []; quiet = []; painted = 0; gate = 0.01;
    reveal.clear();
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
    for (; painted < to; painted++) { const i = painted, r = res[i]; reveal.add(lineOf(els[i]), () => color(i, r)); }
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
    reveal.flush();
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
    if (test) { test.done(r ? r.ok : 0, r ? r.total : 0); return; }
    const starred = r && !tapping;
    let earned = null, unlocked = null, cards = [];
    if (ms > 3000) {
      try {
        await env.mutate((d) => {
          const before = cheerBefore(d, p.id);
          earned = env.recordPlay(d, p.id, { song: env.id, tempo: bar.tempo(), ms, ...(starred ? { ok: r.ok, total: r.total, level } : {}) });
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
    player.start(bar.tempo(), null);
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
    player.start(bar.tempo(), null);
  });
  const onHide = () => { if (document.visibilityState === 'hidden' && player.state === 'play') player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  cleanup.push(() => document.removeEventListener('visibilitychange', onHide), () => { if (unsub) unsub(); if (stopMetro) stopMetro(); });
  return () => { gone = true; cleanup.forEach((f) => f()); };
}
