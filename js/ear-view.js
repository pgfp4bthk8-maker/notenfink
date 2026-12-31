// Ansicht der Gehör-Übungen (seit 0.13.0). Aufgaben, Erkennen, Bewerten und der Pfiff stehen in js/ear.js.
//
// Ablauf: „▶ Los“ startet eine Runde (5 Aufgaben, beim Quiz 8). Je Aufgabe pfeift der Fink, dann antwortet das
// Kind – mit Knöpfen (Quiz) oder auf der Trompete (Nachspielen, Rhythmus-Echo). Nur der erste Versuch zählt,
// „Nochmal versuchen“ ist Übung. Am Ende gibt es Sterne, ab 80 % ist die nächste Stufe frei; das Kind wählt selbst,
// wann es weitergeht. Still während das Kind spielt (Regel 2): Solange das Mikrofon zuhört, pfeift niemand.

import { starsHtml as starsBig } from './stars.js';
import {
  earType, earMax, earLevel, earLevelText, earSongId, makeEarTask, createWhistle, segmentTones, compareTones, judgeRhythm,
  ANSWERS, EAR_SHARE,
} from './ear.js';
import { finchSvg } from './finch.js';
import { getState, mutate, recordPlay, earState, setEarLevel, earUnlock } from './store.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { startMetro } from './metronome.js';
import { findOnsets, LEVELS, centsFor } from './judge.js';
import { loadSettings, inst } from './settings.js';
// Texte nennen das Instrument des Profils (Trompete und Posaune sind beide weiblich: „auf der …“)
// Jagdhorn (seit 0.43.0) ist sächlich: „auf dem Jagdhorn“, „als das Jagdhorn“
// Gesang (seit 0.81.0): singen statt spielen
const forInst = (t) => (inst().voice ? t.replace(/spiel sie dann auf der Trompete nach/g, 'sing sie dann nach').replace(/spiel die Töne in deiner Lage/g, 'sing die Töne in deiner Lage')
  .replace(/auf der Trompete/g, 'mit deiner Stimme').replace(/als die Trompete/g, 'als deine Stimme').replace(/Trompete/g, 'Stimme') : inst().neuter
  ? t.replace(/der Trompete/g, `dem ${inst().short}`).replace(/die Trompete/g, `das ${inst().short}`)
  : t).replace(/Trompete/g, inst().short);
import { noteName } from './pitch.js';
import { gripPhrase } from './notehelp.js';
import { INTERVALS, spellInterval, intervalKeyboard, countLine } from './intervals.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const starsHtml = (n) => starsBig(n, true);
const SHEET = { add_classes: true, responsive: 'resize', staffwidth: 420, paddingtop: 6, paddingbottom: 6, paddingleft: 10, paddingright: 10 };
const INTRO = {
  get nach() { return forInst('Ich pfeife dir ein paar Töne vor. Hör gut zu – und spiel sie dann auf der Trompete nach!'); },
  quiz: 'Ich pfeife dir etwas vor – und du rätst!',
  rhythmus: 'Ich pfeife dir einen Rhythmus vor. Danach bist du dran!',
};

// root: Behälter (#app). env: { profile, prefs: { level, a4 }, transpose, stage (Lernpfad-Stufe),
// getListener(), sim ('ok' | 'fehler' | 'hall' | null), micError(e) }. Gibt eine Aufräum-Funktion zurück.
export function viewEar(root, typeId, env) {
  const type = earType(typeId);
  if (!type || !env.profile) { location.hash = '#/'; return () => {}; }
  const max = earMax(type.id);
  const pid = env.profile.id;
  const me = () => getState().profiles.find((p) => p.id === pid);
  let level = earState(me(), type.id, max).level;

  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">${type.icon} ${esc(type.title)}</h1>
    </header>
    <main class="ear">
      <section class="panel ear-stage">
        <div class="ear-finch" id="ear-finch"></div>
        <p class="ear-say" id="ear-say" aria-live="polite"></p>
      </section>
      <div class="ear-level">
        <button class="step" id="ear-down" type="button" aria-label="Leichter">−</button>
        <span id="ear-lvl"></span>
        <button class="step" id="ear-up" type="button" aria-label="Schwerer">+</button>
      </div>
      <p class="ear-dots" id="ear-dots"></p>
      <section class="panel iv-explain" id="ear-explain" hidden></section>
      <div class="metro" id="metro" hidden></div>
      <div class="sheet ear-sheet" id="ear-sheet" hidden><div id="ear-notes"></div></div>
      <div class="iv-answer" id="ear-kb" hidden></div>
      <p class="ear-msg" id="ear-msg"></p>
      <div class="ear-answers" id="ear-answers" hidden></div>
      <div class="ear-actions">
        <button class="play" id="ear-go" type="button">▶ Los</button>
        <button class="demo" id="ear-again" type="button" hidden></button>
      </div>
      <p class="ex-tip">💡 ${esc(forInst(inst().whistle ? type.tip : type.tip.replace('pfeift höher als die Trompete – spiel die Töne in deiner Lage', 'pfeift so hoch, wie deine Blockflöte klingt')))}</p>
      <p class="info hint">Kein Pfiff zu hören? Am iPad die Stummschaltung ausschalten und lauter stellen.</p>
      ${env.sim ? '<p class="info"><b>Simulation</b> – die App spielt die Antworten selbst.</p>' : ''}
      <div class="done" id="done" hidden>
        <div class="done-box">
          <div id="done-finch"></div>
          <p class="done-text" id="done-text"></p>
          <div id="done-stars"></div>
          <p class="done-detail" id="done-detail"></p>
          <p class="unlock" id="done-unlock" hidden></p>
          <div class="done-buttons" id="done-buttons"></div>
        </div>
      </div>
    </main>`;

  const $ = (s) => root.querySelector(s);
  const finchEl = $('#ear-finch'), sayEl = $('#ear-say'), msgEl = $('#ear-msg'), dotsEl = $('#ear-dots');
  const sheetBox = $('#ear-sheet'), notesEl = $('#ear-notes'), answersEl = $('#ear-answers');
  const goBtn = $('#ear-go'), againBtn = $('#ear-again'), metroEl = $('#metro'), doneEl = $('#done');

  let whistle = null, listener = null;
  let round = null;            // { results: [bool], seed, started }
  let task = null, taskIdx = 0, counted = false;
  let timers = [], offFrame = null, checkTimer = null, stopMetro = null;
  let run = 0;                 // zählt hoch bei jedem Abbruch – alte Rückrufe tun dann nichts mehr
  let goFn = null, againFn = null;

  const later = (fn, ms) => { const r = run; timers.push(setTimeout(() => { if (r === run) fn(); }, Math.max(0, ms))); };
  const setFinch = (mood) => { finchEl.innerHTML = finchSvg(110, mood); finchEl.classList.toggle('singing', mood === 'sing'); };
  const say = (html) => { sayEl.innerHTML = html; };
  const setGo = (label, fn) => { goBtn.textContent = label; goFn = fn; goBtn.disabled = !fn; };
  const setAgain = (label, fn) => { againBtn.hidden = !label; againBtn.textContent = label || ''; againFn = fn; };

  // Laufendes anhalten: Pfiff, Zuhören, Metronom, Zeitgeber
  function abort() {
    run++;
    timers.forEach(clearTimeout); timers = [];
    if (checkTimer) { clearInterval(checkTimer); checkTimer = null; }
    if (offFrame) { offFrame(); offFrame = null; }
    if (stopMetro) { stopMetro(); stopMetro = null; }
    if (whistle) whistle.stop();
    if (listener && listener.sim) listener.sim.cancel();
  }

  // Intervalle (Hör-Quiz ab Stufe 5): vor dem Start erklären – mit Klaviatur, Zählen und Anhören (seit 0.18.0)
  const explainEl = $('#ear-explain'), kbEl = $('#ear-kb');
  let explainedLevel = null;
  function showExplain() {
    const lv = earLevel(type.id, level);
    const want = !!(lv && lv.explain);
    explainEl.hidden = !want || !!round;
    if (!want || explainedLevel === level) return;
    explainedLevel = level;
    const cards = lv.opts.map((id) => {
      const info = INTERVALS[id];
      const iv = spellInterval(60, info.num, info.semis);
      return `<div class="iv-card">
        <h3>${esc(info.name)} <span class="iv-num">= ${info.num} Töne</span></h3>
        ${intervalKeyboard(iv)}
        <p class="iv-count">${esc(countLine(iv, info.name))}</p>
        <p class="muted">${esc(info.ex)}</p>
        <button class="btn iv-play" type="button" data-iv="${id}">🔊 ${esc(info.name)} anhören</button>
      </div>`;
    }).join('');
    explainEl.innerHTML = `
      <h2>Was ist ein Intervall?</h2>
      <p>Ein <b>Intervall</b> ist der Abstand zwischen zwei Tönen. So findest du heraus, wie er heißt:</p>
      <ol class="iv-rules">
        <li>Fang beim unteren Ton an – das ist die <b>1</b>.</li>
        <li>Zähl jeden Notennamen bis zum oberen Ton mit: c, d, e, f, g … (auf dem Klavier die weißen Tasten).</li>
        <li>Die Zahl beim oberen Ton sagt den Namen: 2 = Sekunde, 3 = Terz, 4 = Quarte, 5 = Quinte, 8 = Oktave.</li>
      </ol>
      <p class="muted">Ein ♯ oder ♭ ändert nichts am Zählen: c – es ist auch eine Terz.</p>
      <div class="iv-cards">${cards}</div>
      <p class="iv-go">Hör dir alle einmal an – dann <b>▶ Los</b>!</p>`;
    explainEl.querySelectorAll('.iv-play').forEach((b) => b.addEventListener('click', async () => {
      if (round) return;
      try { await ensureAudio(); } catch (e) { msgEl.textContent = 'Der Ton ließ sich nicht starten. Bitte die Seite neu laden.'; return; }
      abort();
      const info = INTERVALS[b.dataset.iv];
      const iv = spellInterval(60, info.num, info.semis);
      const ms = [iv.low.midi, iv.high.midi];
      setFinch('sing');
      const { end } = whistle.play([{ m: ms[0], at: 0, dur: 700 }, { m: ms[1], at: 900, dur: 700 }]
        .concat(ms.map((m) => ({ m, at: 1900, dur: 1000, vol: 0.55 }))), 100);
      later(() => setFinch('normal'), end - performance.now() + 100);
    }));
  }

  function showLevel() {
    showExplain();
    const st = earState(me(), type.id, max);
    $('#ear-lvl').innerHTML = `<b>Stufe ${level}</b> von ${max} · ${esc(earLevelText(type.id, level))}`;
    $('#ear-down').disabled = level <= 1 || !!round;
    $('#ear-up').disabled = level >= st.top || !!round;
  }
  function showDots() {
    if (!round) { dotsEl.innerHTML = ''; return; }
    const r = round.results;
    dotsEl.innerHTML = Array.from({ length: type.round }, (_, i) => (i < r.length
      ? `<span class="edot ${r[i] ? 'ok' : 'bad'}">●</span>` : `<span class="edot${i === r.length ? ' now' : ''}">○</span>`)).join('');
  }

  // Noten zeigen; flags (je Note/Pause der Reihe nach): true = grün, false = rot, null/undefined = schwarz
  function showSheet(abc, flags) {
    sheetBox.hidden = false;
    const visual = window.ABCJS.renderAbc(notesEl, abc, SHEET)[0];
    if (!flags || !visual) return;
    const els = [];
    visual.lines.forEach((l) => l.staff && l.staff[0].voices[0].forEach((e) => { if (e.el_type === 'note') els.push(e); }));
    els.forEach((e, i) => {
      const set = e.abselem && e.abselem.elemset;
      if (set && flags[i] != null) set.forEach((g) => g.classList.add(flags[i] ? 'nf-ok' : 'nf-bad'));
    });
  }
  const hideSheet = () => { sheetBox.hidden = true; notesEl.innerHTML = ''; kbEl.hidden = true; };

  // Ton und Mikrofon holen – muss direkt im Fingertipp passieren (Safari), deshalb beide gleichzeitig
  async function ensureAudio() {
    const [w, l] = await Promise.all([
      whistle ? whistle.resume().then(() => whistle) : createWhistle({ a4: env.prefs.a4, transpose: env.transpose, shift: inst().whistle }),
      type.mic ? env.getListener() : null,
    ]);
    whistle = w;
    listener = l;
    if (l) l.setA4(env.prefs.a4);
  }

  function scoreTask(ok) {
    if (counted || !round) return;
    counted = true;
    round.results.push(ok);
    showDots();
  }
  // Nach einer Aufgabe: weiter oder Ergebnis
  function afterTask(againLabel, againAction) {
    const last = round && round.results.length >= type.round;
    setGo(last ? 'Ergebnis ›' : 'Weiter ›', last ? finishRound : nextTask);
    setAgain(againLabel, againAction);
  }

  // ---------- Runde ----------
  async function start() {
    abort();
    msgEl.textContent = '';
    try { await ensureAudio(); } catch (e) {
      msgEl.textContent = type.mic ? env.micError(e) : 'Der Ton ließ sich nicht starten. Bitte die Seite neu laden.';
      return;
    }
    doneEl.hidden = true;
    if (!round) { round = { results: [], seed: Math.floor(Math.random() * 1e9), started: performance.now() }; taskIdx = 0; }
    showLevel(); showDots();
    present(true);
  }
  function nextTask() { taskIdx++; present(true); }

  function present(fresh) {
    abort();
    if (fresh) { task = makeEarTask(type.id, level, env.stage, round.seed + taskIdx); counted = false; }
    msgEl.textContent = '';
    answersEl.hidden = true;
    setFinch('normal');
    if (type.id === 'nach') presentNach();
    else if (type.id === 'quiz') presentQuiz();
    else presentRhythm();
  }

  // ---------- Nachspielen ----------
  function presentNach() {
    showSheet(task.firstAbc);
    say(`Hör gut zu! Der erste Ton ist <b>${esc(noteName(task.first.m))}</b>${gripPhrase(task.first.griff) ? ` (${esc(gripPhrase(task.first.griff))})` : ''}.`);
    playNach();
  }
  function playNach() {
    abort();
    setFinch('sing');
    setGo('…', null);
    setAgain(null);
    // Raumgeräusch kurz vor dem Pfiff messen (da spielt noch niemand)
    const quiet = [];
    const off = listener.onFrame((f) => quiet.push(f.rms));
    const { end } = whistle.play(task.notes, 350);
    later(() => {
      off();
      quiet.sort((a, b) => a - b);
      if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
    }, 330);
    // erst zuhören, wenn der Pfiff samt Nachhall im Zimmer vorbei ist
    later(() => { setFinch('normal'); listenNach(); }, end - performance.now() + 450);
  }
  function listenNach() {
    say('Jetzt du! Spiel die Töne nach. 🎺');
    const frames = [];
    const t0 = performance.now();
    // Tonhöhen-Toleranz (seit 0.71.1): etwas daneben zählt als der nächste gesuchte Ton (in jeder Oktave)
    const tol = centsFor(env.prefs.level) / 100;
    const snap = (m) => {
      let best = m, d = tol;
      task.want.forEach((w) => { const x = w + 12 * Math.round((m - w) / 12); if (Math.abs(m - x) <= d) { best = x; d = Math.abs(m - x); } });
      return best;
    };
    offFrame = listener.onFrame((f) => frames.push(f.midi == null || tol <= 0.5 ? f : { ...f, midi: snap(f.midi) }));
    if (listener.sim) listener.sim.play(simNach(t0));
    let segs = [];
    const finish = () => {
      if (checkTimer) { clearInterval(checkTimer); checkTimer = null; }
      if (offFrame) { offFrame(); offFrame = null; }
      resultNach(segmentTones(frames, listener.gate));
    };
    setGo('✓ Fertig', finish);
    setAgain('↺ Nochmal anhören', playNach);
    const n = task.want.length;
    checkTimer = setInterval(() => {
      segs = segmentTones(frames, listener.gate);
      const now = performance.now();
      let lastVoiced = t0;
      for (let i = frames.length - 1; i >= 0; i--) if (frames[i].midi != null && frames[i].rms >= listener.gate) { lastVoiced = frames[i].t; break; }
      msgEl.innerHTML = `Gehört: ${Array.from({ length: n }, (_, i) => (i < segs.length ? '●' : '○')).join(' ')}`;
      const quietFor = now - lastVoiced;
      if ((segs.length >= n && quietFor > 700) || (segs.length && quietFor > 2500)
        || (!segs.length && now - t0 > 9000) || now - t0 > 5000 + n * 1500) finish();
    }, 120);
  }
  function simNach(t0) {
    const ms = task.want.slice();
    if (env.sim === 'fehler' && taskIdx % 2 === 1) ms[1] += 1;          // falscher Ton
    if (env.sim === 'fehler' && taskIdx % 3 === 2) ms[0] += 12;         // richtiger Ton, Oktave höher
    return ms.map((m, k) => ({ at: t0 + 400 + k * 700, dur: 560, midi: m }));
  }
  function resultNach(segs) {
    if (!segs.length) {
      msgEl.textContent = 'Ich habe nichts gehört. Spiel etwas lauter – oder hör es dir nochmal an.';
      setGo(inst().voice ? '🎤 Nochmal singen' : '🎺 Nochmal spielen', () => { abort(); listenNach(); });
      setAgain('↺ Nochmal anhören', playNach);
      return;
    }
    const cmp = compareTones(task.want, segs.map((s) => s.m));
    scoreTask(cmp.ok);
    showSheet(task.abc, cmp.notes.map((x) => x.ok));
    setFinch(cmp.ok ? 'happy' : 'normal');
    const wrong = cmp.notes.map((x, i) => (x.ok ? '' : `${i + 1}. Ton: ${esc(noteName(x.want))} – ${x.got == null ? 'nicht gehört' : `du: ${esc(noteName(x.got))}`}`)).filter(Boolean);
    const octs = cmp.notes.filter((x) => x.ok && x.oct).length;
    say(cmp.ok ? 'Super – alle Töne richtig! 🎉' : `${cmp.right} von ${task.want.length} Tönen richtig.`);
    msgEl.innerHTML = [wrong.join('<br>'), octs ? `${octs === 1 ? 'Ein Ton war' : `${octs} Töne waren`} in einer anderen Oktave – das zählt trotzdem.` : '']
      .filter(Boolean).join('<br>');
    afterTask('↺ Nochmal versuchen', () => { present(false); });
  }

  // ---------- Hör-Quiz ----------
  function presentQuiz() {
    hideSheet();
    kbEl.hidden = true;
    say(esc(task.ask));
    answersEl.innerHTML = task.opts.map((o) => `<button class="btn ans" type="button" data-a="${o}">${esc(ANSWERS[o].label)}</button>`).join('');
    answersEl.hidden = false;
    answersEl.querySelectorAll('.ans').forEach((b) => { b.disabled = true; b.addEventListener('click', () => answerQuiz(b.dataset.a)); });
    playQuiz();
  }
  function playQuiz() {
    abort();
    setFinch('sing');
    setGo('…', null);
    setAgain(null);
    const { end } = whistle.play(task.notes, 150);
    later(() => {
      setFinch('normal');
      if (!counted) answersEl.querySelectorAll('.ans').forEach((b) => { b.disabled = false; });
      setAgain('↺ Nochmal anhören', playQuiz);
      if (counted) afterTask('↺ Nochmal anhören', playQuiz);
    }, end - performance.now() + 100);
  }
  function answerQuiz(a) {
    if (counted) return;
    const ok = a === task.answer;
    scoreTask(ok);
    answersEl.querySelectorAll('.ans').forEach((b) => {
      b.disabled = true;
      b.classList.toggle('right', b.dataset.a === task.answer);
      b.classList.toggle('wrong', b.dataset.a === a && !ok);
    });
    setFinch(ok ? 'happy' : 'normal');
    say(`${ok ? 'Richtig! ' : 'Nicht ganz. '}${esc(ANSWERS[task.answer].say)}`);
    showSheet(task.abc);
    // Intervall nachzählen: dieselbe Klaviatur wie in der Erklärung, mit den Tönen dieser Aufgabe
    if (task.iv) {
      const name = ANSWERS[task.answer].label;
      kbEl.innerHTML = `${intervalKeyboard(task.iv)}<p class="iv-count">Zähl mit: ${esc(countLine(task.iv, name))}</p>`;
      kbEl.hidden = false;
    }
    afterTask('↺ Nochmal anhören', playQuiz);
  }

  // ---------- Rhythmus-Echo ----------
  function presentRhythm() {
    hideSheet();
    runRhythm();
  }
  function runRhythm() {
    abort();
    hideSheet();
    msgEl.textContent = '';
    const beatMs = task.beatMs, B = task.bars, now = performance.now();
    const t0 = now + 700;
    stopMetro = startMetro(metroEl, { t0, beatMs, count: 4, countIn: 4 }, { keepRunning: true });
    const finkStart = t0 + 4 * beatMs, finkEnd = finkStart + 4 * B * beatMs;
    const childStart = finkEnd + 4 * beatMs, childEnd = childStart + 4 * B * beatMs;
    // Zeitpunkte der Noten (ab Taktbeginn)
    let pos = 0;
    const rel = task.events.map((e) => { const x = { at: pos, len: e.d * beatMs / 4, rest: e.rest }; pos += x.len; return x; });
    whistle.play(rel.filter((x) => !x.rest).map((x) => ({ m: 72, at: x.at, dur: Math.min(x.len * 0.8, x.len - 60) })), finkStart - performance.now());
    const targets = rel.map((x) => ({ at: childStart + x.at, rest: x.rest, len: x.len }));
    const frames = [];
    offFrame = listener.onFrame((f) => frames.push(f));
    if (listener.sim) {
      const shift = env.sim === 'fehler' && taskIdx % 2 === 1;
      let k = 0;
      listener.sim.play(targets.filter((x) => !x.rest).map((x) => ({ at: x.at + (shift && k++ === 1 ? 300 : 0), dur: Math.min(x.len * 0.8, x.len - 60), midi: 67 })));
    }
    setAgain(null);
    say('Hör zu – der Ball zählt ein, dann pfeift der Fink.');
    setGo('■ Stopp', () => { abort(); setFinch('normal'); say('Angehalten.'); setGo('▶ Start', runRhythm); });
    later(() => { setFinch('sing'); say('Der Fink pfeift … gut zuhören!'); }, finkStart - now);
    later(() => { setFinch('normal'); say('Gleich du! Der Ball zählt: 1 – 2 – 3 – 4'); }, finkEnd - now);
    later(() => { say('Jetzt du! 🎺'); }, childStart - now);
    const tol = LEVELS[env.prefs.level].onsetMs;
    const lastAt = Math.max(...targets.filter((x) => !x.rest).map((x) => x.at));
    later(() => {
      if (offFrame) { offFrame(); offFrame = null; }
      if (stopMetro) { stopMetro(); stopMetro = null; }
      // Raumgeräusch aus den ersten Zählschlägen
      const quiet = frames.filter((f) => f.t >= t0 && f.t < t0 + 3 * beatMs).map((f) => f.rms).sort((a, b) => a - b);
      if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      const lat = loadSettings().latencyMs || 0;
      const onsets = findOnsets(frames.filter((f) => f.t >= childStart - 700), listener.gate)
        .map((o) => o - lat).filter((o) => o >= childStart - tol && o <= Math.min(childEnd, lastAt + tol));
      resultRhythm(targets, onsets, tol);
    }, childEnd - now + 350);
  }
  function resultRhythm(targets, onsets, tol) {
    if (!onsets.length) {
      say('Ich habe nichts gehört.');
      msgEl.textContent = 'Spiel etwas lauter – und fang an, wenn der Ball zum zweiten Mal auf der 1 landet.';
      setGo('▶ Nochmal', runRhythm);
      return;
    }
    const res = judgeRhythm(targets, onsets, tol);
    scoreTask(res.ok);
    showSheet(task.abc, res.flags);
    setFinch(res.ok ? 'happy' : 'normal');
    say(res.ok ? 'Genau getroffen! 🎉' : `${res.hit} von ${res.notes} Einsätzen getroffen.`);
    msgEl.textContent = res.extra ? `${res.extra === 1 ? 'Ein Ton' : `${res.extra} Töne`} zu viel.` : '';
    afterTask('↺ Nochmal versuchen', runRhythm);
  }

  // ---------- Ende der Runde ----------
  async function finishRound() {
    abort();
    const ok = round.results.filter(Boolean).length, total = round.results.length;
    const ms = performance.now() - round.started;
    let earned = null, unlocked = null, cards = [];
    try {
      await mutate((d) => {
        const before = cheerBefore(d, pid);   // Feier-Fenster (seit 0.68.0)
        earned = recordPlay(d, pid, { song: earSongId(type.id, level), tempo: 100, ms, ok, total, level: env.prefs.level });
        unlocked = ok / total >= EAR_SHARE ? earUnlock(d, pid, type.id, level, max) : null;
        cards = cheerAfter(before, d, pid, { stage: unlocked ? { label: `Stufe ${unlocked}`, title: `${type.title}: ${earLevelText(type.id, unlocked)}` } : null });
      });
    } catch (e) { earned = null; }
    round = null;
    const share = ok / total;
    $('#done-finch').innerHTML = finchSvg(120, share >= 0.7 ? 'happy' : 'normal');
    $('#done-text').textContent = share >= 0.9 ? 'Super gehört!' : share >= 0.7 ? 'Gut gemacht!' : 'Weiter üben!';
    $('#done-stars').innerHTML = earned ? starsHtml(earned.stars) + (earned.record ? '<p class="record">Neuer Rekord!</p>' : '') : '';
    $('#done-detail').innerHTML = `<b>${ok} von ${total}</b> richtig`;
    const un = $('#done-unlock');
    un.hidden = !unlocked;
    if (unlocked) un.innerHTML = `✨ <b>Stufe ${unlocked} ist frei:</b> ${esc(earLevelText(type.id, unlocked))}`;
    const buttons = [];
    if (unlocked) buttons.push(`<button class="play" id="d-next" type="button">Weiter mit Stufe ${unlocked} ›</button>`);
    buttons.push(`<button class="${unlocked ? 'btn' : 'play'}" id="d-again" type="button">↺ Nochmal Stufe ${level}</button>`);
    if (!unlocked && share < 0.5 && level > 1) buttons.push(`<button class="btn" id="d-easier" type="button">Stufe ${level - 1} (leichter)</button>`);
    buttons.push('<a class="btn" href="#/">Andere Übungen</a>');
    $('#done-buttons').innerHTML = buttons.join('');
    const to = (n) => async () => { await changeLevel(n); start(); };
    if (unlocked) $('#d-next').addEventListener('click', to(unlocked));
    $('#d-again').addEventListener('click', start);
    if ($('#d-easier')) $('#d-easier').addEventListener('click', to(level - 1));
    doneEl.hidden = false;
    showLevel(); showDots();
    setFinch('normal');
    say(INTRO[type.id]);
    msgEl.textContent = '';
    hideSheet();
    answersEl.hidden = true;
    setGo('▶ Los', start);
    setAgain(null);
    showCheer(cards, pid);
  }

  async function changeLevel(n) {
    try { await mutate((d) => setEarLevel(d, pid, type.id, n, max)); } catch (e) { /* Banner auf der Startseite zeigt den Grund */ }
    level = earState(me(), type.id, max).level;
    showLevel();
  }

  // ---------- Eingaben ----------
  goBtn.addEventListener('click', () => { if (goFn) goFn(); });
  againBtn.addEventListener('click', () => { if (againFn) againFn(); });
  $('#ear-down').addEventListener('click', () => changeLevel(level - 1));
  $('#ear-up').addEventListener('click', () => changeLevel(level + 1));
  // App im Hintergrund: anhalten (das Mikrofon schließt app.js); weiter geht es mit einem Fingertipp
  const onHide = () => {
    if (document.visibilityState !== 'hidden' || !round) return;
    abort();
    listener = null;
    setFinch('normal');
    say('Pause. Weiter geht es mit einem Tipp auf „▶ Weiter“.');
    setGo('▶ Weiter', async () => {
      try { await ensureAudio(); } catch (e) { msgEl.textContent = env.micError(e); return; }
      if (!counted) present(false);
      else if (round.results.length >= type.round) finishRound();
      else nextTask();
    });
    setAgain(null);
  };
  document.addEventListener('visibilitychange', onHide);

  setFinch('normal');
  say(INTRO[type.id]);
  showLevel();
  setGo('▶ Los', start);
  return () => {
    abort();
    document.removeEventListener('visibilitychange', onHide);
    if (whistle) whistle.close();
  };
}
