// Begleiten mit der Gitarre (seit 0.55.0): Ansichten #/begleiten (Lernpfad: Erklärung, Griffbilder, alle Stufen) und
// #/begleiten/<id> (üben: ak-<stufe> = Akkordwechsel, sonst eine Lied-Id). Regeln in js/accompany.js.
//
// Bewertung („Allein“): je Schlag-Strich ein Anschlag – im Takt (± Einsatz-Toleranz der Strenge) und mit dem richtigen
// Akkord (Akkord-Erkennung aus js/guitar-chords.js; der erwartete Akkord zählt, wenn er höchstens knapp hinter dem
// Bestpassenden liegt). Still während des Spielens (Regel 2). „Mitspielen“: Die App spielt die Melodie, hört nicht zu
// (wie bei den Duetten). „Zusammen“: still, für ein Geschwisterkind mit der Melodie.

import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { finchSvg } from './finch.js';
import { LEVELS } from './judge.js';
import { SONGS } from './songs.js';
import { hasGuitarVersion, guitarSong } from './guitar-songs.js';
import { loadSettings, saveSettings, songTempo } from './settings.js';
import { practiceHtml, choiceHtml, switchHtml, wirePractice } from './practice-bar.js';
import { SHAPES, shapeMidis, rankChords, strumChroma, createStrumFinder, chordSvg, createStrummer } from './guitar-chords.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { ACC_STAGES, ACC_MAX, accExplain, accConfig, accState, accExerciseId, parseAccExercise, accProgress, accUnlock, setAccStage,
  makeAccExercise, songAccompaniment, accStageOf, chordFamily, ACC_UNLOCK_RUNS } from './accompany.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHORD_FROM = 60, CHORD_TO = 320;   // Akkord nach dem Anschlag messen (ms)
const NEAR = 0.03;                       // erwarteter Akkord zählt, wenn er höchstens so viel schlechter passt als der beste
const TEMPO_START = 85;                  // Tempo je Stück: seit 0.57.0 je Profil auf dem Gerät gemerkt (settings.js)
const seedOf = new Map();
const modeOf = new Map();                // Lied: 'allein' | 'mit' | 'zusammen'
const MODES = [{ id: 'allein', label: '🎯 Allein', sub: 'nur du, mit Sternen' }, { id: 'mit', label: '🎶 Mit der App', sub: 'die App spielt die Melodie' },
  { id: 'zusammen', label: '👫 Zu zweit', sub: 'jemand spielt oder singt dazu' }];
export const ACC_SONG_PREFIX = 'bg-';

/** Griff, mit dem das Kind einen Akkord (Familie) auf seiner Stufe spielt; noch unbekannte: der leichtere Mini-Griff, wenn es einen gibt */
export function shapeFor(family, n) {
  const cfg = accConfig(n);
  return cfg.byFamily[family] || SHAPES.find((s) => s.family === family && s.mini) || SHAPES.find((s) => s.family === family) || null;
}
const griffRow = (families, n) => families.map((f) => shapeFor(f, n)).filter(Boolean)
  .map((sh) => `<button class="acc-grip" type="button" data-shape="${sh.id}" title="${esc(sh.label)} anhören">${chordSvg(sh, 84)}</button>`).join('');

/** Lieder mit Begleit-Stufe (Startseite) */
const stageCache = new Map();
export function accSongs() {
  return SONGS.filter(hasGuitarVersion).map((s) => {
    if (!stageCache.has(s.id)) {
      const a = songAccompaniment(guitarSong(s), 'q');
      stageCache.set(s.id, a ? accStageOf(a.chords) : null);
    }
    return { s, st: stageCache.get(s.id) };
  });
}
export const accTitle = (id) => {
  const n = parseAccExercise(id);
  if (n) return `Akkordwechsel · Stufe ${n}`;
  if (id && id.startsWith(ACC_SONG_PREFIX)) { const s = SONGS.find((x) => x.id === id.slice(ACC_SONG_PREFIX.length)); return s ? `Begleiten: ${s.title}` : null; }
  return null;
};

// ---------- Lernpfad-Seite ----------
// env: { profile, mutate, getState }
export function viewAccStages(root, env) {
  const p = env.profile;
  const st = accState(p);
  const n = st.stage, stage = ACC_STAGES[n - 1];
  const cfg = accConfig(n);
  const shapes = (stage.chords || []).map((id) => SHAPES.find((s) => s.id === id));
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">🎸 Begleiten · Stufe ${n}</h1>
    </header>
    <main class="stage-page acc-page">
      <section class="panel">
        <h2>${esc(stage.title)}</h2>
        ${accExplain(stage).map((t) => `<p>${esc(t)}</p>`).join('')}
        ${shapes.length ? `<div class="acc-grips">${shapes.map((sh) => `<button class="acc-grip big" type="button" data-shape="${sh.id}">${chordSvg(sh, 120)}<span>🔊 anhören</span></button>`).join('')}</div>` : ''}
        <p class="muted">Im Griffbild: senkrechte Linien = Saiten (links die dicke E-Saite), waagrechte = Bünde. Punkt mit Zahl = welcher Finger, o = leere Saite mitspielen, × = nicht anschlagen.</p>
        <p><a class="btn" href="#/begleiten/${accExerciseId(n)}">🔁 Akkordwechsel üben ›</a></p>
        <p class="muted">Deine Akkorde: ${cfg.families.map((f) => esc(shapeFor(f, n).label)).join(' · ')}</p>
      </section>
      <p><a class="btn" href="#/pfad">Alle Stufen im Lernpfad ›</a></p>
      <section class="panel">
        <p class="muted">Die nächste Stufe wird frei, wenn du ${ACC_UNLOCK_RUNS}× „Akkordwechsel“ deiner höchsten Stufe mit 2 Sternen geschafft hast
          (jetzt: ${p ? accProgress(env.getState(), p.id, st.unlocked) : 0} von ${ACC_UNLOCK_RUNS}).</p>
      </section>
    </main>`;
  const strummer = createStrummer();
  root.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => strummer.play(SHAPES.find((s) => s.id === b.dataset.shape))));
  return () => strummer.close();
}

// ---------- Üben ----------
// env: { id, profile, prefs: { level, a4 }, settings, getListener, sim, micError, mutate, recordPlay, earnItems, starsHtml, onDone? }
export function viewAccompany(root, env) {
  const p = env.profile;
  const st = accState(p);
  const exN = parseAccExercise(env.id);
  const base = exN ? null : SONGS.find((s) => s.id === env.id && hasGuitarVersion(s));
  if (!exN && !base) { location.hash = '#/'; return () => {}; }
  const n = exN || st.stage;
  const cfg = accConfig(n);
  const key = exN ? accExerciseId(exN) : ACC_SONG_PREFIX + base.id;
  if (exN && !seedOf.has(key)) seedOf.set(key, Math.floor(Math.random() * 1e9));
  const song = exN ? makeAccExercise(exN, seedOf.get(key)) : guitarSong(base);
  const acc = exN ? { abc: song.abc, strums: song.strums, chords: song.chords } : songAccompaniment(song, cfg.pattern);
  if (!acc) { root.innerHTML = '<p class="info">Dieses Lied lässt sich noch nicht begleiten.</p>'; return () => {}; }
  const families = [...new Set(acc.strums.map((x) => x.family))];
  const needStage = exN ? exN : accStageOf(acc.chords);
  const mode = exN ? 'allein' : modeOf.get(key) || 'allein';
  // Kopfhörer-Modus (seit 0.56.0): „Mitspielen“ mit 🎧 = die Melodie im Kopfhörer, die App hört trotzdem zu und bewertet
  const phonesMit = mode === 'mit' && env.settings.phones;
  const slashVoice = exN ? 0 : 1;
  const level = (env.prefs && env.prefs.level) || 'locker';
  const tol = LEVELS[level].onsetMs;

  root.innerHTML = `
    ${practiceHtml({
    back: exN ? ['#/begleiten', 'Begleiten'] : ['#/', 'Lieder'], title: song.title,
    how: exN ? 'Jeden Strich einmal anschlagen' : `Begleiten · ${MODES.find((m) => m.id === mode).label.replace(/^\S+ /, '')}${phonesMit ? ' · 🎧 Kopfhörer' : ''}`,
    tools: exN ? '<button class="chip" id="newnotes" type="button">🎲 Neue Akkorde</button>' : '',
    sheet: exN ? '' : `<h3>Wie spielst du?</h3>${choiceHtml(MODES, mode, 'mode')}
      ${mode === 'mit' ? `<div class="sw-list opts-gap">${switchHtml('phones', env.settings.phones, '🎧 Kopfhörer', 'Melodie im Kopfhörer, die App hört dir zu')}</div>` : ''}`,
    tempo: songTempo(p.id, key, TEMPO_START),
  })}
    <div class="song-tips"><p class="ex-tip">${phonesMit ? '🎧 Die App spielt die Melodie in den Kopfhörer und hört dir zu, mit Sternen.'
      : mode === 'mit' ? '🎶 Die App spielt die Melodie, du begleitest. Ohne Kopfhörer hört sie nicht zu, deshalb gibt es keine Sterne.'
      : mode === 'zusammen' ? '👫 Jemand spielt oder singt die Melodie (obere Zeile, in C-Dur wie Klavier, Flöte oder Gesang). Der Ball zählt ein, die App bleibt still.'
      : exN ? '🎯 Schlag an, genau wenn der Ball landet. Kurz vor dem neuen Takt schon umgreifen!' : '🎯 Du begleitest und kannst dazu singen. Die App hört, ob Takt und Akkord stimmen.'}
      ${needStage && needStage > st.unlocked ? ` <span class="muted">Hier kommen Akkorde ab Stufe ${needStage} vor. Probieren darfst du trotzdem.</span>` : needStage ? '' : ' <span class="muted">Ein Akkord hier ist noch nicht im Lernpfad.</span>'}</p></div>
    <div class="acc-grips" id="grips">${griffRow(families, n)}</div>
    <main class="sheet acc-sheet"><div id="notes"></div></main>
    <p class="info hint">Kein Ton beim Vorspielen? Am iPad die Stummschaltung ausschalten und lauter stellen. Ein Griffbild antippen spielt den Akkord vor.</p>
    <p class="info">${esc(song.key || 'C-Dur')} · Akkorde: ${families.map(esc).join(' · ')} · ${cfg.pattern === 'ddu' ? 'Schlagmuster Ab – Ab-Auf' : 'ein Abschlag je Schlag'}
      · Zuhören: ${(mode === 'allein' || phonesMit) && env.settings.listen ? `an (${esc(LEVELS[level].name)})` : 'aus'}${env.sim ? ' · <b>Simulation</b>' : ''}<br>
      <span class="src">${esc(exN ? song.source : `${song.source || ''} · Begleitung: Notenfink`)}</span></p>
    <div class="done" id="done" hidden>
      <div class="done-box">
        <div id="done-finch"></div>
        <p class="done-text" id="done-text">Geschafft!</p>
        <div id="done-stars"></div>
        <p class="done-detail" id="done-detail"></p>
        <p class="unlock" id="done-unlock" hidden></p>
        <div class="done-buttons">
          <button class="play" id="again" type="button">↺ Nochmal</button>
          ${exN ? '<button class="btn" id="again-new" type="button">🎲 Neue Akkorde</button>' : ''}
          <a class="btn" href="${exN ? '#/begleiten' : '#/'}">${exN ? 'Zur Stufe' : 'Andere Lieder'}</a>
        </div>
      </div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const strummer = createStrummer();
  const cleanup = [() => strummer.close()];
  let listener = null, unsub = null, stopMetro = null, grid = null, startedAt = null;
  let recent = [];
  let allTargets = [], targets = [], found = [], finder = null, gate = 0.01, countFrames = [], judged = 0, simTimer = null;
  let slashEls = [];

  const idle = () => !player || (player.state !== 'play' && player.state !== 'loading');
  const bar = wirePractice(root, { pid: p.id, id: key, idle, reroute: env.reroute });
  cleanup.push(() => bar.close());
  root.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => {
    if (player && (player.state === 'play' || player.state === 'loading')) return;   // still während des Spielens
    strummer.play(SHAPES.find((s) => s.id === b.dataset.shape));
  }));
  // Kopfhörer an/aus (gleiche Geräte-Einstellung wie auf der Übe-Seite); beim ersten Einschalten nachfragen
  if ($('#phones')) $('#phones').addEventListener('click', () => {
    if (player && (player.state === 'play' || player.state === 'loading')) return;
    const s = loadSettings();
    if (!s.phones && !s.phonesAsked && !window.confirm('🎧 Sind Kopfhörer mit Kabel eingesteckt?\n\nIm Kopfhörer-Modus spielt die App die Melodie, während du begleitest – und hört trotzdem zu. Ohne Kopfhörer hört das Mikrofon die Melodie mit, dann stimmt die Bewertung nicht.')) return;
    saveSettings({ phones: !s.phones, phonesAsked: true });
    bar.again();
  });
  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    if (player && (player.state === 'play' || player.state === 'loading')) return;
    modeOf.set(key, b.dataset.mode);
    bar.again();
  }));
  if ($('#newnotes')) $('#newnotes').addEventListener('click', () => { seedOf.set(key, seedOf.get(key) + 1); env.reroute(); });

  const player = createPlayer($('#notes'), { ...song, abc: acc.abc }, {
    onGrid(g) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      grid = g;
      if (g) stopMetro = startMetro($('#metro'), g, { keepRunning: env.settings.metro });
      else $('#metro').hidden = true;
      if (g && listening()) planTargets(g);
    },
    onState(s) {
      $('#play').textContent = s === 'play' ? '■ Stopp' : s === 'loading' ? '⏳ Lädt …' : '▶ Los';
      const busy = s === 'play' || s === 'loading';
      $('#play').classList.toggle('stop', busy);
      bar.setBusy(busy);
      $('#demo').disabled = s === 'play' || s === 'loading';
      if (s === 'done') finish(true);
      if (s === 'stop') finish(false);
    },
  }, { abc: acc.abc, mixed: true });
  if (!player) return () => {};
  cleanup.push(() => player.destroy());
  slashEls = [...$('#notes').querySelectorAll(`.abcjs-note.abcjs-v${slashVoice}`)].filter((e) => !e.classList.contains('abcjs-rest'));
  if (slashEls.length !== acc.strums.length) slashEls = [];

  const listening = () => (mode === 'allein' || phonesMit) && env.settings.listen && !!listener && player.mode !== 'demo';

  // Ziele: Zeitpunkt jedes Schlag-Strichs (Ganze ab Musikbeginn → ms)
  function planTargets(g) {
    const wholeMs = g.beatMs * 4 / player.beats.len;
    // Aufschläge (V) werden vorerst nicht bewertet: leiser, nur die dünnen Saiten – in der Simulation oft nicht
    // erkannt (Entscheidung 19.12.2026, mit echter Gitarre prüfen). Sie bleiben in der Simulation, damit es echt klingt.
    allTargets = acc.strums.map((x, i) => ({ ...x, i, at: g.musicAt + x.pos * wholeMs, res: null }));
    targets = allTargets.filter((x) => !x.up);
    found = []; judged = 0; countFrames = [];
    finder = createStrumFinder(env.settings.latencyMs || 0);
    gate = 0.01;
    slashEls.forEach((e) => e.classList.remove('acc-ok', 'acc-bad'));
    if (listener.sim) simulate(g);
  }

  function simulate(g) {
    const errs = env.sim === 'fehler';
    const lat = env.settings.latencyMs || 0;
    const list = [];
    allTargets.forEach((t, k) => {
      if (errs && k % 11 === 10) return;   // vergessen
      let fam = t.family;
      if (errs && k % 5 === 4) { const others = families.filter((f) => f !== fam); fam = others[0] || (fam === 'C' ? 'G7' : 'C'); }
      const sh = shapeFor(fam, n) || shapeFor('C', n);
      list.push({ at: t.at + lat + (errs && k % 7 === 6 ? 320 : ((k * 37) % 41) - 20), midis: t.up ? shapeMidis(sh).slice(-3) : shapeMidis(sh), dur: 700, up: t.up });
    });
    listener.sim.strum(list);
  }

  function onFrame(f) {
    if (!grid || !targets.length) return;
    // Raumgeräusch: Einzählen bis kurz vor dem ersten Ton
    if (f.t < grid.musicAt - 120) { countFrames.push(f.rms); return; }
    if (countFrames) {
      const q = countFrames.sort((a, b) => a - b);
      if (q.length > 5) { listener.setNoiseFloor(q[Math.floor(q.length * 0.3)]); }
      gate = listener.gate;
      countFrames = null;
    }
    if (f.chroma) { recent.push([f.t, f.chroma, f.rms]); while (recent.length && recent[0][0] < f.t - 300) recent.shift(); }
    const hit = finder(f, gate);
    // vorher = Nachklang kurz vor dem Anschlag (bezogen auf den Messpunkt, an dem er gefunden wurde)
    if (hit != null) found.push({ t: hit, chromas: [], used: false, pre: recent.filter((r) => r[0] >= f.t - 220 && r[0] <= f.t - 70 && r[2] >= gate).map((r) => [r[1], r[2]]) });
    found.forEach((x) => { const dt = f.t - x.t; if (dt >= CHORD_FROM && dt <= CHORD_TO && f.rms >= gate && f.chroma) x.chromas.push([f.chroma, f.rms]); });
    // fertig gemessene Schläge bewerten
    while (judged < targets.length && f.t > targets[judged].at + tol + CHORD_TO + 40) { judge(targets[judged]); judged++; }
  }

  function judge(t) {
    let best = null;
    found.forEach((x) => { if (!x.used && Math.abs(x.t - t.at) <= tol && (!best || Math.abs(x.t - t.at) < Math.abs(best.t - t.at))) best = x; });
    if (!best) {
      // knapp daneben: zu früh / zu spät (bis zum halben Abstand zum Nachbar-Schlag)
      const near = found.find((x) => !x.used && Math.abs(x.t - t.at) <= tol * 2.2);
      t.res = { ok: false, reason: near ? (near.t < t.at ? 'zu früh' : 'zu spät') : 'nicht gehört' };
      if (near) near.used = true;
    } else {
      best.used = true;
      if (!best.chromas.length) t.res = { ok: true, reason: 'ok' };   // zu kurz gemessen: Takt zählt
      else {
        const rank = rankChords(strumChroma(best.chromas, best.pre));
        const mine = rank.find((r) => r.family === t.family);
        // G und G7 (D/D7, A/A7, E/E7, C/C7) unterscheiden sich nur in einem Ton – das zählt als richtig (seit 0.55.0)
        const base = (f) => f.replace(/7$/, '');
        const ok = !!mine && (base(rank[0].family) === base(t.family) || mine.score >= rank[0].score - NEAR);
        t.res = ok ? { ok: true, reason: 'ok' } : { ok: false, reason: 'anderer Akkord', heard: rank[0].family };
      }
    }
    const el = slashEls[t.i];
    if (el) el.classList.add(t.res.ok ? 'acc-ok' : 'acc-bad');
  }

  async function finish(done) {
    if (stopMetro) { stopMetro(); stopMetro = null; }
    $('#metro').hidden = true;
    const ms = startedAt ? performance.now() - startedAt : 0;
    startedAt = null;
    if (unsub) { unsub(); unsub = null; }
    if (!done) { targets = []; grid = null; return; }
    const evalNow = targets.length > 0 && listening();
    if (evalNow) { while (judged < targets.length) { judge(targets[judged]); judged++; } }
    const res = evalNow ? targets.map((t) => t.res) : null;
    targets = []; grid = null;
    const ok = res ? res.filter((r) => r.ok).length : 0, total = res ? res.length : 0;
    let earned = null, unlocked = null, cards = [];
    if (p && ms > 3000) {
      try {
        await env.mutate((d) => {
          const before = cheerBefore(d, p.id);   // Feier-Fenster (seit 0.68.0)
          earned = env.recordPlay(d, p.id, { song: key, tempo: bar.tempo(), ms, ...(total ? { ok, total, level } : {}) });
          if (total && exN) unlocked = accUnlock(d, p.id);
          cards = cheerAfter(before, d, p.id, { stage: unlocked ? { label: `Begleit-Stufe ${unlocked}`, title: ACC_STAGES[unlocked - 1].title,
            href: '#/begleiten', link: 'Ansehen ›' } : null });
        });
      } catch (e) { earned = null; }
    }
    showDone(res, ok, total, earned, unlocked);
    if (p) showCheer(cards, p.id);
  }

  function showDone(res, ok, total, earned, unlocked) {
    $('#done-finch').innerHTML = finchSvg(120, !total || ok / total >= 0.7 ? 'happy' : 'normal');
    $('#done-text').textContent = !total ? 'Geschafft!' : ok === total ? 'Super begleitet!' : 'Geschafft!';
    $('#done-stars').innerHTML = total && earned ? env.starsHtml(earned.stars, true) : '';
    if (!total) {
      $('#done-detail').innerHTML = mode === 'allein' ? (env.settings.listen ? '' : '<span class="muted">Sterne gibt es, wenn die App zuhört: Einstellungen → Zuhören.</span>')
        : '<span class="muted">Mit der App und zu zweit gibt es keine Sterne, die Übe-Zeit zählt.</span>';
    } else {
      const why = {};
      res.filter((r) => !r.ok).forEach((r) => { why[r.reason] = (why[r.reason] || 0) + 1; });
      const heard = {};
      res.filter((r) => r.heard).forEach((r) => { heard[r.heard] = (heard[r.heard] || 0) + 1; });
      const top = Object.entries(heard).sort((a, b) => b[1] - a[1])[0];
      $('#done-detail').innerHTML = `<b>${ok} von ${total}</b> ${acc.strums.some((x) => x.up) ? 'Abschlägen' : 'Anschlägen'} im Takt und mit dem richtigen Akkord`
        + (acc.strums.some((x) => x.up) ? '<br><span class="muted">Die Aufschläge V zählt die App noch nicht mit – sie sind leise und schwer zu hören.</span>' : '')
        + (Object.keys(why).length ? `<br><span class="muted">${Object.entries(why).map(([k, v]) => `${v}× ${esc(k)}`).join(', ')}</span>` : '')
        + (top ? `<br><span class="muted">Statt des richtigen Akkords klang es meist wie <b>${esc(top[0])}</b> – Griffbild oben antippen und vergleichen.</span>` : '')
        + (why['zu spät'] > 2 ? '<br><span class="muted">Tipp: schon kurz vor dem Schlag umgreifen, dann kommt der Anschlag pünktlich.</span>' : '');
    }
    const un = $('#done-unlock');
    un.hidden = !unlocked;
    if (unlocked) un.innerHTML = `✨ <b>Begleit-Stufe ${unlocked} ist frei:</b> ${esc(ACC_STAGES[unlocked - 1].title)}! <a href="#/begleiten">Ansehen ›</a>`;
    $('#done').hidden = false;
  }

  async function go() {
    if (player.state === 'play' || player.state === 'loading') { player.stop(); return; }
    $('#done').hidden = true;
    $('#msg').hidden = true;
    const p100 = bar.tempo();
    if (phonesMit && env.settings.listen) {
      try {
        listener = await env.getListener();
        listener.setA4(env.prefs.a4);
        unsub = listener.onFrame(onFrame);
      } catch (e) {
        listener = null;
        $('#msg').textContent = env.micError(e);
        $('#msg').hidden = false;
      }
    }
    if (mode === 'mit') {
      startedAt = performance.now();
      try { await player.startDemo(p100, { voicesOff: [slashVoice], accomp: true, ...(phonesMit ? { volume: loadSettings().phonesVol / 100 } : {}) }); } catch (e) { $('#msg').textContent = 'Vorspielen geht auf diesem Gerät nicht.'; $('#msg').hidden = false; }
      return;
    }
    if (mode === 'allein' && env.settings.listen) {
      try {
        listener = await env.getListener();
        listener.setA4(env.prefs.a4);
        unsub = listener.onFrame(onFrame);
      } catch (e) {
        listener = null;
        $('#msg').textContent = env.micError(e);
        $('#msg').hidden = false;
      }
    }
    startedAt = performance.now();
    player.start(p100, null);
  }
  $('#play').addEventListener('click', go);
  $('#again').addEventListener('click', () => { $('#done').hidden = true; go(); });
  if ($('#again-new')) $('#again-new').addEventListener('click', () => { seedOf.set(key, seedOf.get(key) + 1); env.reroute(); });
  $('#demo').addEventListener('click', async () => {
    if (player.state === 'play' || player.state === 'loading') return;
    $('#done').hidden = true;
    // Vorspielen: Melodie und die Akkorde (Gitarrenklang); die Schlag-Zeile selbst klingt nicht
    try { await player.startDemo(bar.tempo(), { voicesOff: [slashVoice], chords: true }); } catch (e) { $('#msg').textContent = 'Vorspielen geht auf diesem Gerät nicht.'; $('#msg').hidden = false; }
  });
  const onHide = () => { if (document.visibilityState === 'hidden') player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  cleanup.push(() => document.removeEventListener('visibilitychange', onHide));
  cleanup.push(() => { if (unsub) unsub(); if (stopMetro) stopMetro(); if (simTimer) clearTimeout(simTimer); });
  return () => cleanup.forEach((f) => f());
}
