// Ansicht Noten-Blitz (seit 0.20.0), Route #/blitz (auch ?sim, ?sim=fehler). Regeln in js/blitz.js.
//
// Ablauf: „▶ Los“ holt das Mikrofon, misst kurz das Raumgeräusch (3 – 2 – 1, stumm), dann erscheint die erste
// Note. Stimmt der Ton, wird sie grün und die nächste kommt. Ein falscher Ton oder 6 s ohne Treffer → die Note
// zählt nicht als Treffer, darunter erscheinen Name und Griff, bis der richtige Ton kommt. Still während des
// Spielens (Regel 2): keine Töne, keine Pop-ups – die Hilfe steht im Blatt.

import { starsHtml as starsBig } from './stars.js';
import {
  BLITZ_NOTES, BLITZ_FAST_MS, BLITZ_HELP_MS, blitzId, makeBlitzRound, createCatcher, stageTitle,
} from './blitz.js';
import { KEYS, isNatural, isCello, isRecorder } from './exercises.js';
import { centsFor } from './judge.js';
import { finchSvg } from './finch.js';
import { getState, mutate, recordBlitz, recordNotes, songResult, unlockedStage, currentStage } from './store.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { noteName } from './pitch.js';
import { spellNote, fingering, gripSvg, gripHtml, gripPhrase, usesSlide, accLines } from './notehelp.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const starsHtml = (n) => starsBig(n, true);
const SHEET = { add_classes: true, responsive: 'resize', staffwidth: 150, paddingtop: 4, paddingbottom: 4, paddingleft: 6, paddingright: 6 };
const sec = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

// root: #app. env: { profile, prefs, getListener(), sim, micError(e), prefer?: [MIDI] (Problem-Töne) }
export function viewBlitz(root, env) {
  if (!env.profile) { location.hash = '#/'; return () => {}; }
  const pid = env.profile.id;
  const me = () => getState().profiles.find((p) => p.id === pid);
  const top = unlockedStage(me());
  let stage = currentStage(me());
  const prefer = env.prefer || [];

  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">⚡ Noten-Blitz</h1>
    </header>
    <main class="ear blitz">
      <section class="panel ear-stage">
        <div class="ear-finch" id="bz-finch"></div>
        <p class="ear-say" id="bz-say" aria-live="polite"></p>
      </section>
      <div class="ear-level">
        <button class="step" id="bz-down" type="button" aria-label="Leichter">−</button>
        <span id="bz-lvl"></span>
        <button class="step" id="bz-up" type="button" aria-label="Schwerer">+</button>
      </div>
      <div class="bz-status"><span id="bz-count"></span><span id="bz-time"></span><span class="bz-mic"><span id="bz-mic"></span></span></div>
      <div class="sheet bz-sheet" id="bz-sheet"><div id="bz-notes"></div></div>
      <div class="bz-help" id="bz-help" hidden></div>
      <p class="ear-msg" id="bz-msg"></p>
      <div class="ear-actions">
        <button class="play" id="bz-go" type="button">▶ Los</button>
        <button class="demo" id="bz-skip" type="button" hidden>Weiter ohne Ton ›</button>
      </div>
      <p class="ex-tip">💡 ${isNatural() ? 'Erst die Note anschauen: Welcher Naturton ist es?' : 'Erst auf die Vorzeichen am Anfang schauen, dann die Note.'} ${isNatural() ? 'Ton im Kopf hören' : isCello() ? 'Saite und Finger finden' : isRecorder() ? 'Löcher schließen' : usesSlide() ? 'Zug einstellen' : 'Griff drücken'}, spielen – sobald der Ton stimmt, kommt die nächste.
        Für den dritten Stern im Schnitt schneller als ${BLITZ_FAST_MS / 1000} Sekunden je Note.</p>
      ${prefer.length ? `<p class="info">🎯 Diese Runde übt öfter: <b>${prefer.map((m) => esc(noteName(m))).join(', ')}</b></p>` : ''}
      ${env.sim ? '<p class="info"><b>Simulation</b> – die App spielt die Töne selbst.</p>' : ''}
      <div class="done" id="done" hidden>
        <div class="done-box">
          <div id="done-finch"></div>
          <p class="done-text" id="done-text"></p>
          <div id="done-stars"></div>
          <p class="done-detail" id="done-detail"></p>
          <p class="done-detail bz-weak" id="done-weak"></p>
          <div class="done-buttons" id="done-buttons"></div>
        </div>
      </div>
    </main>`;

  const $ = (s) => root.querySelector(s);
  const finchEl = $('#bz-finch'), sayEl = $('#bz-say'), msgEl = $('#bz-msg'), notesEl = $('#bz-notes'), helpEl = $('#bz-help');
  const goBtn = $('#bz-go'), skipBtn = $('#bz-skip'), countEl = $('#bz-count'), timeEl = $('#bz-time'), micEl = $('#bz-mic');

  let listener = null, offFrame = null, timers = [], ticker = null, run = 0;
  let round = null;   // { notes, idx, results: [{ midi, hit, ms, wrong: [midi] }], shownAt, catcher, helped, missed }
  const later = (fn, ms) => { const r = run; timers.push(setTimeout(() => { if (r === run) fn(); }, Math.max(0, ms))); };
  const setFinch = (mood) => { finchEl.innerHTML = finchSvg(96, mood); };
  const say = (html) => { sayEl.innerHTML = html; };

  function abort() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (ticker) { clearInterval(ticker); ticker = null; }
    if (offFrame) { offFrame(); offFrame = null; }
    if (listener && listener.sim) listener.sim.cancel();
  }

  function showLevel() {
    $('#bz-lvl').innerHTML = `<b>Stufe ${stage}</b> · ${esc(stageTitle(stage))}`;
    $('#bz-down').disabled = stage <= 1 || !!round;
    $('#bz-up').disabled = stage >= top || !!round;
    const r = songResult(getState(), pid, blitzId(stage));
    timeEl.textContent = r.bestMs ? `Bestzeit ${sec(r.bestMs)} je Note` : '';
    countEl.textContent = '';
  }

  // Note zeichnen; cls: 'nf-ok' | 'nf-bad' | null
  function draw(n, cls) {
    const visual = window.ABCJS.renderAbc(notesEl, n.abc, SHEET)[0];
    if (!cls || !visual) return;
    visual.lines.forEach((l) => l.staff && l.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'note' && e.abselem) e.abselem.elemset.forEach((g) => g.classList.add(cls));
    }));
  }

  function showHelp(n) {
    const { name, base, acc } = spellNote(n.i, n.midi);
    const keyAcc = KEYS[n.key].acc[((n.i % 7) + 7) % 7] || 0;
    const [what, why] = accLines(base, acc, { written: null, keyAcc, tie: false });
    const grip = fingering(n.midi);
    helpEl.innerHTML = `<div class="nh-name">${esc(name)}</div>
      ${what ? `<div class="nh-acc"><b>${esc(what)}</b>${why ? `<br>${esc(why)}` : ''}</div>` : ''}
      ${grip ? `${gripSvg(grip)}<div class="nh-grip">${gripHtml(grip)}</div>` : ''}`;
    helpEl.hidden = false;
  }

  // ---------- Runde ----------
  async function start() {
    abort();
    msgEl.textContent = '';
    $('#done').hidden = true;
    try {
      listener = await env.getListener();
      listener.setA4(env.prefs.a4);
    } catch (e) { msgEl.textContent = env.micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); return; }
    round = { notes: makeBlitzRound(stage, Math.floor(Math.random() * 1e9), { prefer }), idx: -1, results: [], started: 0 };
    showLevel();
    goBtn.textContent = '■ Abbrechen';
    goFn = stopRound;
    helpEl.hidden = true;
    notesEl.innerHTML = '';
    // Stumm einzählen und dabei das Raumgeräusch messen
    const quiet = [];
    offFrame = listener.onFrame((f) => quiet.push(f.rms));
    say('Gleich geht es los …');
    setFinch('normal');
    [3, 2, 1].forEach((k, j) => later(() => say(`<span class="bz-count">${k}</span>`), j * 600));
    later(() => {
      if (offFrame) { offFrame(); offFrame = null; }
      quiet.sort((a, b) => a - b);
      if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      offFrame = listener.onFrame(onFrame);
      ticker = setInterval(tick, 100);
      next();
    }, 1800);
  }

  function next() {
    const prev = round.idx >= 0 ? round.notes[round.idx].midi : null;
    round.idx++;
    if (round.idx >= round.notes.length) { finish(); return; }
    const n = round.notes[round.idx];
    round.cur = { midi: n.midi, hit: false, helped: false, wrong: [], shownAt: performance.now() };
    round.catcher = createCatcher(n.midi, prev, centsFor(env.prefs.level));
    draw(n, null);
    helpEl.hidden = true;
    msgEl.textContent = '';
    skipBtn.hidden = false;
    setFinch('normal');
    say('Welcher Ton ist das? Spiel ihn! 🎺');
    countEl.textContent = `Note ${round.idx + 1} von ${round.notes.length}`;
    const r = run;
    const idx = round.idx;
    later(() => { if (round && round.idx === idx && r === run) { round.cur.helped = true; showHelp(n); say('Schau – so geht der Ton:'); } }, BLITZ_HELP_MS);
    if (listener.sim) simulate(n, idx);
  }

  function simulate(n, idx) {
    const t = performance.now();
    if (env.sim === 'fehler' && idx % 4 === 1) {
      listener.sim.play([{ at: t + 500, dur: 450, midi: n.midi + 2 }, { at: t + 1300, dur: 600, midi: n.midi }]);
    } else if (env.sim === 'fehler' && idx % 9 === 4) {
      listener.sim.play([{ at: t + BLITZ_HELP_MS + 500, dur: 600, midi: n.midi }]);
    } else {
      listener.sim.play([{ at: t + 700 + (idx % 3) * 300, dur: 600, midi: n.midi }]);
    }
  }

  function onFrame(f) {
    const lvl = Math.min(1, f.rms / 0.15);
    micEl.style.width = `${Math.round(lvl * 100)}%`;
    if (!round || !round.catcher || !round.cur) return;
    const res = round.catcher(f, listener.gate);
    if (!res) return;
    const n = round.notes[round.idx];
    if (res.hit) {
      const cur = round.cur;
      round.cur = null;
      round.catcher = null;
      const ms = Math.max(0, res.t - cur.shownAt);
      const hit = !cur.wrong.length && !cur.helped;
      round.results.push({ midi: n.midi, hit, ms, wrong: cur.wrong });
      draw(n, hit ? 'nf-ok' : null);
      setFinch('happy');
      say(hit ? `Richtig! ${esc(spellNote(n.i, n.midi).name)} ✓` : `Jetzt stimmt's: ${esc(spellNote(n.i, n.midi).name)}`);
      skipBtn.hidden = true;
      later(next, hit ? 450 : 1100);
    } else {
      round.cur.wrong.push(res.midi);
      draw(n, 'nf-bad');
      setFinch('normal');
      say(`Das war ${esc(noteName(res.midi))} – schau nochmal genau hin!`);
      showHelp(n);
    }
  }

  function skip() {
    if (!round || !round.cur) return;
    const n = round.notes[round.idx];
    round.results.push({ midi: n.midi, hit: false, ms: Math.max(BLITZ_HELP_MS, performance.now() - round.cur.shownAt), wrong: round.cur.wrong, skipped: true });
    round.cur = null;
    round.catcher = null;
    next();
  }

  function tick() {
    if (!round) return;
    const done = round.results.reduce((s, r) => s + r.ms, 0);
    const now = round.cur ? performance.now() - round.cur.shownAt : 0;
    timeEl.textContent = `⏱ ${sec(done + now)}`;
  }

  function stopRound() {
    abort();
    round = null;
    notesEl.innerHTML = '';
    helpEl.hidden = true;
    skipBtn.hidden = true;
    msgEl.textContent = '';
    say('Abgebrochen. Neue Runde mit ▶ Los.');
    goBtn.textContent = '▶ Los';
    goFn = start;
    showLevel();
  }

  async function finish() {
    abort();
    const res = round.results;
    round = null;
    skipBtn.hidden = true;
    const hits = res.filter((r) => r.hit).length, total = res.length;
    const ms = res.reduce((s, r) => s + r.ms, 0), avgMs = ms / total;
    let earned = null, cards = [];
    try {
      await mutate((d) => {
        const before = cheerBefore(d, pid);   // Feier-Fenster (seit 0.68.0)
        earned = recordBlitz(d, pid, { song: blitzId(stage), hits, total, ms, avgMs, level: env.prefs.level });
        // Problem-Töne (seit 0.24.0): verwechselt oder erst mit Hilfe gefunden zählt als daneben
        recordNotes(d, pid, res.map((r) => ({ midi: r.midi, ok: r.hit, reason: r.hit ? null : r.wrong.length ? 'falsch' : 'hilfe' })));
        cards = cheerAfter(before, d, pid);
      });
    } catch (e) { earned = null; }
    // Welche Töne haben gehakt?
    const weak = {};
    res.filter((r) => !r.hit).forEach((r) => { weak[r.midi] = (weak[r.midi] || 0) + 1; });
    const weakList = Object.keys(weak).map(Number).sort((a, b) => weak[b] - weak[a]).slice(0, 5);
    const share = hits / total;
    $('#done-finch').innerHTML = finchSvg(110, share >= 0.7 ? 'happy' : 'normal');
    $('#done-text').textContent = share >= 0.9 ? 'Blitzschnell gelesen!' : share >= 0.7 ? 'Gut gemacht!' : 'Weiter üben!';
    $('#done-stars').innerHTML = earned ? starsHtml(earned.stars) + (earned.record ? '<p class="record">Neuer Rekord!</p>' : '')
      + (earned.bestTime ? '<p class="record">Neue Bestzeit!</p>' : '') : '';
    $('#done-detail').innerHTML = `<b>${hits} von ${total}</b> sofort richtig · ${sec(avgMs)} je Note${avgMs <= BLITZ_FAST_MS ? ' ⚡' : ''}`;
    $('#done-weak').innerHTML = weakList.length ? `Noch einmal anschauen: ${weakList.map((m) => {
      const g = fingering(m);
      return `<b>${esc(noteName(m))}</b>${g ? ` (${esc(gripPhrase(g))})` : ''}`;
    }).join(' · ')}` : '';
    $('#done-buttons').innerHTML = `<button class="play" id="d-again" type="button">↺ Nochmal</button>
      ${weakList.length ? '<button class="btn" id="d-weak" type="button">🎯 Diese Töne üben</button>' : ''}
      <a class="btn" href="#/">Andere Übungen</a>`;
    $('#d-again').addEventListener('click', start);
    if ($('#d-weak')) $('#d-weak').addEventListener('click', () => { location.hash = `#/blitz?ton=${weakList.join(',')}${env.sim ? `&sim=${env.sim}` : ''}`; });
    $('#done').hidden = false;
    goBtn.textContent = '▶ Los';
    goFn = start;
    setFinch('normal');
    say('Noch eine Runde?');
    showCheer(cards, pid);
    showLevel();
  }

  let goFn = start;
  goBtn.addEventListener('click', () => { if (goFn) goFn(); });
  skipBtn.addEventListener('click', skip);
  $('#bz-down').addEventListener('click', () => { if (!round && stage > 1) { stage--; showLevel(); } });
  $('#bz-up').addEventListener('click', () => { if (!round && stage < top) { stage++; showLevel(); } });
  // App im Hintergrund → Runde abbrechen (das Mikrofon schließt app.js, die Zeit wäre ohnehin falsch)
  const onHide = () => { if (document.visibilityState === 'hidden' && round) { stopRound(); listener = null; } };
  document.addEventListener('visibilitychange', onHide);

  setFinch('normal');
  say('Ich zeige dir Noten – du spielst sie, so schnell du kannst. 20 Noten, die Uhr läuft mit!');
  showLevel();
  return () => { abort(); round = null; document.removeEventListener('visibilitychange', onHide); };
}
