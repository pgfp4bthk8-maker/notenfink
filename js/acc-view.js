// Begleiten mit der Gitarre (seit 0.55.0): Ansichten #/begleiten (Lernpfad: Erklärung, Griffbilder, alle Stufen) und
// #/begleiten/<id> (üben: ak-<stufe> = Akkordwechsel, sm-<stufe> = Schlagmuster, sonst eine Lied-Id). Regeln in js/accompany.js.
// Seit 0.89.0: #/schlagmuster (Stufen-Seite), Auf- und Abschläge werden gezielt an der erwarteten Stelle gehört (js/strum.js),
// Pfeil-Zeile mit Plektrum läuft beim Spielen mit, Vorspielen klingt im gewählten Muster.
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
import { attachChordTap } from './chord-tap.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { ACC_STAGES, accExplain, accConfig, accState, accExerciseId, parseAccExercise, accProgress, accUnlock, strumState, strumExerciseId, parseStrumExercise,
  strumProgress, strumUnlock, makeAccExercise, makeStrumExercise, songAccompaniment, accStageOf, ACC_UNLOCK_RUNS, FULL_FROM, fullGrips } from './accompany.js';
import { attachPatternPlay } from './pattern-play.js';
import { STRUM_STAGES, patternName, patternHtml, patternArrows, createStrumTrack, judgeStroke, hitInRest } from './strum.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHORD_FROM = 60, CHORD_TO = 320;   // Akkord nach dem Anschlag messen (ms)
const NEAR = 0.03;                       // erwarteter Akkord zählt, wenn er höchstens so viel schlechter passt als der beste
const TEMPO_START = 85;                  // Tempo je Stück: seit 0.57.0 je Profil auf dem Gerät gemerkt (settings.js)
const seedOf = new Map();
const modeOf = new Map();                // Lied: 'allein' | 'mit' | 'zusammen'
const patternOf = new Map();             // gewähltes Schlagmuster je Stück (Sitzung)
let patternHear = '';   // gerade im Blatt ausgesucht → nach dem Neuaufbau vorspielen
const MODES = [{ id: 'allein', label: '🎯 Allein', sub: 'nur du, mit Sternen' }, { id: 'mit', label: '🎶 Mit der App', sub: 'die App spielt die Melodie' },
  { id: 'zusammen', label: '👫 Zu zweit', sub: 'jemand spielt oder singt dazu' }];
export const ACC_SONG_PREFIX = 'bg-';

/** Griff, mit dem das Kind einen Akkord (Familie) auf seiner Stufe spielt; noch unbekannte: der Mini-Griff, wenn es einen gibt, bei „Normale Griffe“ der ganze */
export function shapeFor(family, n) {
  const cfg = accConfig(n);
  return cfg.byFamily[family] || SHAPES.find((s) => s.family === family && !!s.mini !== fullGrips()) || SHAPES.find((s) => s.family === family) || null;
}
const griffRow = (families, n) => families.map((f) => shapeFor(f, n)).filter(Boolean)
  .map((sh) => `<button class="acc-grip" type="button" data-shape="${sh.id}" title="${esc(sh.label)} anhören">${chordSvg(sh, 84)}</button>`).join('');

// Mini- oder normale Griffe (seit 0.91.0); leer, sobald der Lernpfad ohnehin bei den normalen ist
const GRIPS = [{ id: 'mini', label: 'Mini-Griffe', sub: 'meist ein Finger, zum Anfangen' }, { id: 'voll', label: 'Normale Griffe', sub: 'gleich die ganzen Akkorde' }];
export const gripSeg = (p) => (accState(p).stage >= FULL_FROM ? '' : `<div class="grip-choice" role="group" aria-label="Griffe">${choiceHtml(GRIPS, fullGrips() ? 'voll' : 'mini', 'grips')}</div>`);
export function wireGrips(root, pid, mutate, done, ok = () => true) {
  root.querySelectorAll('[data-grips]').forEach((b) => b.addEventListener('click', async () => {
    if (!ok() || (b.dataset.grips === 'voll') === fullGrips()) return;
    try { await mutate((d) => { const q = d.profiles.find((x) => x.id === pid); if (b.dataset.grips === 'voll') q.grips = 'voll'; else delete q.grips; }); } catch (e) { return; /* Banner zeigt den Grund */ }
    done();
  }));
}

/** Lieder mit Begleit-Stufe (Startseite) */
const stageCache = new Map();
export function accSongs() {
  return SONGS.filter(hasGuitarVersion).map((s) => {
    if (!stageCache.has(s.id)) {
      const a = songAccompaniment(guitarSong(s), 1);
      stageCache.set(s.id, a ? accStageOf(a.chords) : null);
    }
    return { s, st: stageCache.get(s.id) };
  });
}
export const accTitle = (id) => {
  const n = parseAccExercise(id);
  if (n) return `Akkordwechsel · Stufe ${n}`;
  const m = parseStrumExercise(id);
  if (m) return `Schlagmuster · Stufe ${m}`;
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
        ${gripSeg(p)}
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
  wireGrips(root, p.id, env.mutate, env.reroute);
  return () => strummer.close();
}

/** Stufen-Seite „Schlagmuster“ (#/schlagmuster, seit 0.89.0) */
export function viewStrumStages(root, env) {
  const p = env.profile, st = strumState(p), n = st.stage, stage = STRUM_STAGES[n - 1];
  const beats = stage.meter === '3/4' ? 3 : 4, em = SHAPES.find((s) => s.id === 'em');
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lernpfad</a>
      <h1 class="bar-title">🎸 Schlagmuster · Stufe ${n}</h1>
    </header>
    <main class="stage-page acc-page">
      <section class="panel">
        <h2>${esc(stage.title)}</h2>
        ${patternHtml(n, beats)}
        ${stage.explain.map((t) => `<p>${esc(t)}</p>`).join('')}
        <p class="muted">↓ = nach unten schlagen, ↑ = nach oben schlagen. Blass = Luftschlag: Die Hand schwingt mit, berührt aber keine Saite.</p>
        <p><button class="demo" id="sm-hear" type="button">🔊 Muster anhören</button> <a class="btn" href="#/begleiten/${strumExerciseId(n)}">🔁 Muster üben ›</a></p>
        <div class="acc-grips"><button class="acc-grip big" type="button" data-shape="em">${chordSvg(em, 120)}<span>🔊 anhören</span></button></div>
        <p class="muted">Dieser Griff reicht für alle Schlagmuster. In Liedern kannst du jedes Muster mit deinen anderen Griffen spielen (Einstellen → Schlagmuster).</p>
      </section>
      <p><a class="btn" href="#/pfad">Alle Stufen im Lernpfad ›</a></p>
      <section class="panel">
        <p class="muted">Die nächste Stufe wird frei, wenn du ${ACC_UNLOCK_RUNS}× „Schlagmuster“ deiner höchsten Stufe mit 2 Sternen geschafft hast
          (jetzt: ${strumProgress(env.getState(), p.id, st.unlocked)} von ${ACC_UNLOCK_RUNS}).</p>
      </section>
    </main>`;
  const strummer = createStrummer();
  const btn = root.querySelector('#sm-hear');
  const pat = attachPatternPlay(root, strummer, em, { onState: (on) => { btn.textContent = on ? '■ Stopp' : '🔊 Muster anhören'; } });
  btn.addEventListener('click', () => (pat.running() ? pat.stop() : pat.play()));
  root.querySelector('[data-shape]').addEventListener('click', () => { pat.stop(); strummer.play(em); });
  return () => { pat.close(); strummer.close(); };
}

// ---------- Üben ----------
// env: { id, profile, prefs: { level, a4 }, settings, getListener, sim, micError, mutate, recordPlay, earnItems, starsHtml, onDone? }
export function viewAccompany(root, env) {
  const p = env.profile;
  const st = accState(p);
  const test = env.test || null;   // Einstiegstest (placement.js): { song, title, done(ok, total) } – speichert nichts
  const akN = test ? (test.song.rests ? null : 13) : parseAccExercise(env.id), smN = test ? (test.song.rests ? test.song.pattern : null) : parseStrumExercise(env.id), exN = akN || smN;   // smN: Schlagmuster auf einem Griff
  const base = exN ? null : SONGS.find((s) => s.id === env.id && hasGuitarVersion(s));
  if (!exN && !base) { location.hash = '#/'; return () => {}; }
  const n = akN || Math.max(st.stage, smN ? 4 : 1);   // Em kommt in Griff-Stufe 4
  const sm = strumState(p);
  const cfg = accConfig(n);
  const key = smN ? strumExerciseId(smN) : akN ? accExerciseId(akN) : ACC_SONG_PREFIX + base.id;
  if (akN && !seedOf.has(key)) seedOf.set(key, Math.floor(Math.random() * 1e9));
  // Muster: Griffwechsel wie auf der Stufe vorgesehen; Lieder das höchste Muster, das sicher sitzt. Beides ist wählbar.
  const pattern = test ? test.song.pattern : smN || patternOf.get(key) || (akN ? cfg.pattern : Math.max(1, sm.unlocked - 1));
  const song = test ? test.song : smN ? makeStrumExercise(smN) : akN ? makeAccExercise(akN, seedOf.get(key), pattern) : guitarSong(base);
  const acc = exN ? song : songAccompaniment(song, pattern);
  if (!acc) { root.innerHTML = '<p class="info">Dieses Lied lässt sich noch nicht begleiten.</p>'; return () => {}; }
  const families = [...new Set(acc.strums.map((x) => x.family))];
  const needStage = akN || (smN ? 0 : accStageOf(acc.chords));
  const patBeats = acc.beats && (smN || pattern > 1) ? acc.beats : 0;   // Pfeil-Zeile zeigen (Schläge im Takt)
  const mode = exN ? 'allein' : modeOf.get(key) || 'allein';
  // Kopfhörer-Modus (seit 0.56.0): „Mitspielen“ mit 🎧 = die Melodie im Kopfhörer, die App hört trotzdem zu und bewertet
  const phonesMit = mode === 'mit' && env.settings.phones;
  const slashVoice = exN ? 0 : 1;
  const level = test ? 'locker' : (env.prefs && env.prefs.level) || 'locker';
  const tol = LEVELS[level].onsetMs;

  root.innerHTML = `
    ${practiceHtml({
    back: test ? ['#/pfad', 'Lernpfad'] : smN ? ['#/schlagmuster', 'Schlagmuster'] : exN ? ['#/begleiten', 'Griffe'] : ['#/', 'Lieder'], title: test ? test.title : song.title,
    how: smN ? STRUM_STAGES[smN - 1].title : exN ? (pattern > 1 ? `Muster: ${patternName(pattern, patBeats)}` : 'Jeden Strich einmal anschlagen') : `Begleiten · ${MODES.find((m) => m.id === mode).label.replace(/^\S+ /, '')}${phonesMit ? ' · 🎧 Kopfhörer' : ''}${patBeats ? ` · ${patternName(pattern, patBeats)}` : ''}`,
    tools: akN ? '<button class="chip" id="newnotes" type="button">🎲 Neue Akkorde</button>' : '',
    sheet: (exN ? '' : `<h3>Wie spielst du?</h3>${choiceHtml(MODES, mode, 'mode')}
      ${mode === 'mit' ? `<div class="sw-list opts-gap">${switchHtml('phones', env.settings.phones, '🎧 Kopfhörer', 'Melodie im Kopfhörer, die App hört dir zu')}</div>` : ''}`)
      + (test || smN || !gripSeg(p) ? '' : `<h3>Griffe</h3>${gripSeg(p)}`)
      + (smN ? '' : acc.beats ? `<h3>Schlagmuster</h3>${choiceHtml(STRUM_STAGES.map((s, i) => ({ id: String(i + 1), label: esc(patternName(i + 1, acc.beats)), sub: `${patternArrows(i + 1, acc.beats)}${i + 1 > sm.unlocked ? ` · Stufe ${i + 1}` : ''}` })), String(pattern), 'pattern')}`
      : '<h3>Schlagmuster</h3><p class="muted">In dieser Taktart gibt es einen Abschlag je Schlag.</p>'),
    tempo: test ? 100 : songTempo(p.id, key, TEMPO_START),
  })}
    <div class="song-tips">${exN ? '' : `<div class="seg way-seg" role="group" aria-label="Wie spielst du das Lied?"><button type="button" class="on" aria-pressed="true">🎸 Schlagen</button><button type="button" id="way-pick" aria-pressed="false">🎵 Zupfen</button></div>`}
      ${patBeats ? patternHtml(pattern, patBeats) : ''}<p class="ex-tip">${phonesMit ? '🎧 Die App spielt die Melodie in den Kopfhörer und hört dir zu, mit Sternen.'
      : mode === 'mit' ? '🎶 Die App spielt die Melodie, du begleitest. Ohne Kopfhörer hört sie nicht zu, deshalb gibt es keine Sterne.'
      : mode === 'zusammen' ? '👫 Jemand spielt oder singt die Melodie (obere Zeile, in C-Dur wie Klavier, Flöte oder Gesang). Der Ball zählt ein, die App bleibt still.'
      : smN ? `🎯 Immer derselbe Griff, du achtest nur auf die Hand. ${STRUM_STAGES[smN - 1].explain[1]}` : exN ? '🎯 Schlag an, genau wenn der Ball landet. Kurz vor dem neuen Takt schon umgreifen!' : '🎯 Du begleitest und kannst dazu singen. Die App hört, ob Takt und Akkord stimmen.'}
      ${test ? '' : needStage && needStage > st.unlocked ? ` <span class="muted">Hier kommen Akkorde ab Stufe ${needStage} vor. Probieren darfst du trotzdem.</span>` : needStage || smN ? '' : ' <span class="muted">Ein Akkord hier ist noch nicht im Lernpfad.</span>'}</p></div>
    <div class="acc-grips" id="grips">${griffRow(families, n)}</div>
    <main class="sheet acc-sheet"><div id="notes"></div></main>
    <p class="info hint">Kein Ton beim Vorspielen? Am iPad die Stummschaltung ausschalten und lauter stellen. Ein Griffbild antippen spielt den Akkord vor, ein Akkord über den Strichen zeigt den Griff.</p>
    <p class="info">${esc(song.key || 'C-Dur')} · Akkorde: ${families.map(esc).join(' · ')} · ${patBeats ? `Schlagmuster „${esc(patternName(pattern, patBeats))}“` : 'ein Abschlag je Schlag'}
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
          ${akN ? '<button class="btn" id="again-new" type="button">🎲 Neue Akkorde</button>' : ''}
          <a class="btn" href="${smN ? '#/schlagmuster' : exN ? '#/begleiten' : '#/'}">${exN ? 'Zur Stufe' : 'Andere Lieder'}</a>
        </div>
      </div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const strummer = createStrummer();
  const cleanup = [() => strummer.close()];
  let listener = null, unsub = null, stopMetro = null, grid = null, startedAt = null;
  const lat = env.settings.latencyMs || 0;
  let targets = [], found = [], finder = null, track = null, gate = 0.01, countFrames = [], judged = 0, live = 0, beatMs = 600;
  let slashEls = [];

  const idle = () => !player || (player.state !== 'play' && player.state !== 'loading');
  const bar = wirePractice(root, { pid: p.id, id: key, idle, reroute: env.reroute });
  cleanup.push(() => bar.close());
  // Pfeil-Zeile antippen → Muster im Tempo des Stücks hören; ein neu ausgesuchtes Muster klingt gleich (seit 0.91.0)
  const patPlay = attachPatternPlay(root, strummer, shapeFor(families[0], n) || SHAPES.find((s) => s.id === 'em'), { canPlay: idle,
    e8: () => Math.min(600, Math.max(170, 30000 / ((song.qpm || 72) * (test ? 100 : bar.tempo()) / 100))) });
  cleanup.unshift(() => patPlay.close());
  ['#play', '#demo'].forEach((q) => $(q).addEventListener('click', () => patPlay.stop(), true));   // still, schon während das Mikrofon geöffnet wird (Regel 2)
  if (patternHear === key) Promise.resolve().then(() => patPlay.play());   // erst, wenn die Seite fertig aufgebaut ist
  patternHear = '';
  root.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => {
    if (player && (player.state === 'play' || player.state === 'loading')) return;   // still während des Spielens
    patPlay.stop();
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
  root.querySelectorAll('[data-pattern]').forEach((b) => b.addEventListener('click', () => { if (idle()) { patternOf.set(key, Number(b.dataset.pattern)); patternHear = key; bar.again(); } }));
  if (!test) wireGrips(root, p.id, env.mutate, () => bar.again(), idle);
  if ($('#way-pick')) $('#way-pick').addEventListener('click', () => { location.hash = `#/lied/${encodeURIComponent(base.id)}`; });
  // Pfeil-Zeile, die beim Spielen in der Leiste mitläuft: Das Plektrum pendelt, auf der Zahl nach unten, auf „und“ nach oben
  if (patBeats) {
    $('#metro').insertAdjacentHTML('afterend', `<div class="sm-live" id="sm-live" hidden>${patternHtml(pattern, patBeats)}<i class="sm-plek" aria-hidden="true"></i></div>`);
    cleanup.push(() => cancelAnimationFrame(live));
  }
  function runLive(g) {
    const el = $('#sm-live');
    if (!el) return;
    cancelAnimationFrame(live);
    el.hidden = !g;
    if (!g) return;
    const cells = [...el.querySelectorAll('.sm-cell')], plek = el.querySelector('.sm-plek'), perBar = patBeats * 2, e8 = g.beatMs / 2;
    const first = acc.pickup || 0;   // Auftakt: das Muster zählt ab dem ersten vollen Takt
    let last = -1;
    const tick = () => {
      if (!grid) return;
      const e = (performance.now() - g.musicAt) / e8 - first * 2, k = ((Math.floor(e + 0.25) % cells.length) + cells.length) % cells.length;
      if (k !== last) { cells.forEach((c, i) => c.classList.toggle('now', i === k)); last = k; }
      const c = cells[k];
      plek.style.transform = `translate(${c.offsetLeft + c.offsetWidth / 2 - 9}px, ${(Math.sin(Math.PI * e) * 9).toFixed(1)}px)`;
      live = requestAnimationFrame(tick);
    };
    if (perBar) tick();
  }
  if ($('#newnotes')) $('#newnotes').addEventListener('click', () => { seedOf.set(key, seedOf.get(key) + 1); env.reroute(); });

  const player = createPlayer($('#notes'), { ...song, abc: acc.abc }, {
    onGrid(g) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      grid = g;
      if (g) beatMs = g.beatMs;
      if (g) stopMetro = startMetro($('#metro'), g, { keepRunning: env.settings.metro });
      else $('#metro').hidden = true;
      runLive(g);
      if (g && listening()) planTargets(g);
      if (g && player.mode === 'demo') strummer.pattern(timed(g, acc.strums).map((t) => ({ at: t.at, up: t.up, shape: shapeFor(t.family, n) || shapeFor('C', n) })));
      if (!g) strummer.stop();
    },
    onState(s) {
      $('#play').textContent = s === 'play' ? '■ Stopp' : s === 'loading' ? '⏳ Lädt …' : '▶ Los';
      const busy = s === 'play' || s === 'loading';
      $('#play').classList.toggle('stop', busy);
      bar.setBusy(busy);
      if (busy) patPlay.stop();
      if (busy && chordTap) chordTap.hide();
      $('#demo').disabled = s === 'play' || s === 'loading';
      if (s === 'done') finish(true);
      if (s === 'stop') finish(false);
    },
  }, { abc: acc.abc, mixed: true });
  if (!player) return () => {};
  cleanup.push(() => player.destroy());
  // Akkord über den Strichen antippen → Griffbild (seit 0.89.0)
  const chordTap = attachChordTap($('#notes'), { stage: n, notation: 'en', canTap: idle });
  cleanup.push(() => chordTap.close());
  slashEls = [...$('#notes').querySelectorAll(`.abcjs-note.abcjs-v${slashVoice}`)].filter((e) => !e.classList.contains('abcjs-rest'));
  if (slashEls.length !== acc.strums.length) slashEls = [];

  const listening = () => (mode === 'allein' || phonesMit) && env.settings.listen && !!listener && player.mode !== 'demo';

  const timed = (g, list) => list.map((x, i) => ({ ...x, i, at: g.musicAt + x.pos * g.beatMs * 4 / player.beats.len }));   // Ganze ab Musikbeginn → ms
  // Ziele: jeder Schlag-Strich; beim Schlagmuster dazu die Luftschläge (dort darf nichts klingen)
  function planTargets(g) {
    const hits = timed(g, acc.strums);
    hits.forEach((t, k) => { t.gap = Math.min(k ? t.at - hits[k - 1].at : 1e9, k + 1 < hits.length ? hits[k + 1].at - t.at : 1e9); t.next = k + 1 < hits.length ? hits[k + 1].at - t.at : 1e9; });
    targets = hits.concat(timed(g, acc.rests || []).map((t) => ({ ...t, rest: true }))).sort((a, b) => a.at - b.at);
    found = []; judged = 0; countFrames = []; sparks.length = 0;
    finder = createStrumFinder(lat);
    track = createStrumTrack(lat);
    gate = 0.01;
    slashEls.forEach((e) => e.classList.remove('acc-ok', 'acc-bad'));
    if (listener.sim) simulate();
  }

  function simulate() {
    const errs = env.sim === 'fehler';
    const list = [];
    targets.filter((t) => t.rest).forEach((t, k) => { if (errs && k % 3 === 2) list.push({ at: t.at + lat, midis: shapeMidis(shapeFor('Em', n)), dur: 500 }); });
    targets.filter((t) => !t.rest).forEach((t, k) => {
      if (errs && k % 11 === 10) return;   // vergessen
      let fam = t.family;
      if (errs && !smN && k % 5 === 4) { const others = families.filter((f) => f !== fam); fam = others[0] || (fam === 'C' ? 'G7' : 'C'); }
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
    track.push(f);
    const hit = finder(f, gate);
    if (hit != null) found.push({ t: hit, used: false });
    // fertig gemessene Schläge bewerten
    while (judged < targets.length && f.t > targets[judged].at + lat + tol + CHORD_TO + 40) { judge(targets[judged]); judged++; }
  }

  const sparks = [];   // Stärke der gehörten Schläge (Maßstab für Luftschläge)
  function judge(t) {
    if (t.rest) {
      const usual = sparks.slice().sort((a, b) => a - b)[sparks.length >> 1] || 0;
      t.res = hitInRest(track, t.at, beatMs / 2, gate, usual) ? { ok: false, reason: 'Luftschlag berührt' } : { ok: true, reason: 'ok' };
      return;
    }
    // Kräftige Anschläge findet die Lautstärke (wie vor 0.89.0), leise und dichte die gezielte Messung in strum.js
    const half = Math.min(tol, t.gap * 0.45);
    let best = null;
    found.forEach((x) => { if (!x.used && Math.abs(x.t - t.at) <= half && (!best || Math.abs(x.t - t.at) < Math.abs(best.t - t.at))) best = x; });
    const j = judgeStroke(track, t.at, t.gap, tol, gate);
    // Abschläge sind kräftig: hört nur die gezielte Messung etwas und das schwach, war es ein Nebengeräusch (Umgreifen)
    if (!best && j.ok && !t.up && sparks.length > 3 && j.r < sparks.slice().sort((a, b) => a - b)[sparks.length >> 1] * 0.5) { j.ok = false; j.reason = 'nicht gehört'; }
    if (best) best.used = true;
    if (j.ok) sparks.push(j.r);
    const at = best ? best.t : j.ok ? j.t : null;
    if (at == null) {
      const near = found.find((x) => !x.used && Math.abs(x.t - t.at) <= Math.min(tol * 2.2, t.gap * 0.6));
      if (near) near.used = true;
      t.res = { ok: false, reason: near ? (near.t < t.at ? 'zu früh' : 'zu spät') : j.reason || 'nicht gehört' };
      if (t.up && t.res.reason === 'nicht gehört') t.res.reason = 'Aufschlag nicht gehört';
    } else {
      // Akkord: beim Schlagmuster und bei Aufschlägen (nur ein paar Saiten) zählt nur der Zeitpunkt
      const after = smN || t.up ? [] : track.between(at + CHORD_FROM, at + Math.min(CHORD_TO, t.next - 20)).filter((f) => f.rms >= gate && f.chroma).map((f) => [f.chroma, f.rms]);
      if (!after.length) t.res = { ok: true, reason: 'ok' };
      else {
        const pre = track.between(at - 200, at - 50).filter((f) => f.rms >= gate && f.chroma).map((f) => [f.chroma, f.rms]);
        const rank = rankChords(strumChroma(after, pre));
        // G und G7 (D/D7, A/A7, E/E7, C/C7) unterscheiden sich nur in einem Ton – das zählt als richtig (seit 0.55.0)
        const plain = (f) => f.replace(/7$/, '');
        const fits = (list) => { const mine = list.find((r) => r.family === t.family); return !!mine && (plain(list[0].family) === plain(t.family) || mine.score >= list[0].score - NEAR); };
        // Derselbe Akkord klingt bei schnellen Mustern noch nach: Ihn abzuziehen löscht ihn mit aus, dann zählt auch der ganze Klang
        const before = targets.filter((x) => !x.rest && x.at < t.at).pop();
        const ok = fits(rank) || (!!before && before.family === t.family && fits(rankChords(strumChroma(after, []))));
        t.res = ok ? { ok: true, reason: 'ok' } : { ok: false, reason: 'anderer Akkord', heard: rank[0].family };
      }
    }
    const el = slashEls[t.i];
    if (el) el.classList.add(t.res.ok ? 'acc-ok' : 'acc-bad');
  }

  const nextName = (k) => `${smN ? 'Schlagmuster' : 'Griffe'} Stufe ${k}`, nextStage = (k) => (smN ? STRUM_STAGES : ACC_STAGES)[k - 1];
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
    if (test) { test.done(res ? res.filter((r) => r.ok).length : 0, res ? res.length : 0); return; }
    const ok = res ? res.filter((r) => r.ok).length : 0, total = res ? res.length : 0;
    let earned = null, unlocked = null, cards = [];
    if (p && ms > 3000) {
      try {
        await env.mutate((d) => {
          const before = cheerBefore(d, p.id);   // Feier-Fenster (seit 0.68.0)
          earned = env.recordPlay(d, p.id, { song: key, tempo: bar.tempo(), ms, ...(total ? { ok, total, level } : {}) });
          if (total && exN) unlocked = smN ? strumUnlock(d, p.id) : accUnlock(d, p.id);
          cards = cheerAfter(before, d, p.id, { stage: unlocked ? { label: nextName(unlocked), title: nextStage(unlocked).title,
            href: smN ? '#/schlagmuster' : '#/begleiten', link: 'Ansehen ›' } : null });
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
      $('#done-detail').innerHTML = `<b>${ok} von ${total}</b> ${smN ? ((acc.rests || []).length ? 'Schlägen und Luftschlägen richtig' : 'Schlägen im Takt') : 'Anschlägen im Takt und mit dem richtigen Akkord'}`
        + (Object.keys(why).length ? `<br><span class="muted">${Object.entries(why).map(([k, v]) => `${v}× ${esc(k)}`).join(', ')}</span>` : '')
        + (top ? `<br><span class="muted">Statt des richtigen Akkords klang es meist wie <b>${esc(top[0])}</b> – Griffbild oben antippen und vergleichen.</span>` : '')
        + (why['Aufschlag nicht gehört'] > 2 ? '<br><span class="muted">Tipp: Beim Aufschlag die dünnen Saiten etwas kräftiger mitnehmen, drei reichen.</span>' : '')
        + (why['Luftschlag berührt'] > 2 ? '<br><span class="muted">Tipp: Beim Luftschlag die Hand etwas weiter weg von den Saiten schwingen lassen.</span>' : '')
        + (!smN && why['zu spät'] > 2 ? '<br><span class="muted">Tipp: schon kurz vor dem Schlag umgreifen, dann kommt der Anschlag pünktlich.</span>' : '');
    }
    const un = $('#done-unlock');
    un.hidden = !unlocked;
    if (unlocked) un.innerHTML = `✨ <b>${nextName(unlocked)} ist frei:</b> ${esc(nextStage(unlocked).title)}! <a href="${smN ? '#/schlagmuster' : '#/begleiten'}">Ansehen ›</a>`;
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
    // Vorspielen: die Melodie und dazu die Gitarre im gewählten Schlagmuster (onGrid → strummer.pattern)
    try {
      await strummer.prepare(families.map((f) => shapeFor(f, n)).filter(Boolean));
      await player.startDemo(bar.tempo(), { voicesOff: [slashVoice] }); } catch (e) { $('#msg').textContent = 'Vorspielen geht auf diesem Gerät nicht.'; $('#msg').hidden = false; }
  });
  const onHide = () => { if (document.visibilityState === 'hidden') player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  cleanup.push(() => document.removeEventListener('visibilitychange', onHide));
  cleanup.push(() => { if (unsub) unsub(); if (stopMetro) stopMetro(); });
  return () => cleanup.forEach((f) => f());
}
