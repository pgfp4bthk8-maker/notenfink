// Einstiegstest „Was kannst du schon?“ (seit 0.89.0, docs/plan-schlagmuster.md), Seite #/einstieg.
// Kurze Runden, die schwerer werden; der erste Teil, der auch beim zweiten Versuch nicht klappt, ist zu Ende. Am Ende steht
// je Teil eine vorgeschlagene Startstufe, die man noch ändern kann. Keine Sterne, kein Eintrag im Verlauf, nichts geht verloren.
// Seit 0.95.0 für alle Instrumente: Gitarre beim Schlagen wie bisher (Schlagmuster, Griffe), Schlagzeug mit Trommel-Übungen,
// alle anderen (auch Gitarre beim Zupfen) mit „Vom Blatt“-Übungen aus dem Lernpfad. testsFor(p) = Teile mit Runden.

import { viewAccompany } from './acc-view.js';
import { ACC_STAGES, accState, strumState, makeAccExercise, makeStrumExercise, placeGuitar } from './accompany.js';
import { STRUM_STAGES } from './strum.js';
import { finchSvg } from './finch.js';
import { createPlayer } from './player.js';
import { createClicker, countInClicks } from './click.js';
import { startMetro } from './metronome.js';
import { practiceHtml } from './practice-bar.js';
import { colorTime } from './reveal.js';
import { viewDrum } from './drum-view.js';
import { DRUM_STAGES, DRUM_MAX, drumState, drumExerciseId } from './drums.js';
import { STAGES, MAX_STAGE, exerciseId, makeExercise, isGuitar, isSteel, isVoice } from './exercises.js';
import { inst } from './settings.js';
import { currentStage, unlockedStage } from './store.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PASS = 0.75;   // so viel muss stimmen, damit die Runde geschafft ist
// to = Startstufe, wenn diese Runde geschafft ist
const GUITAR_TESTS = [
  { id: 'strum', name: 'Schlagmuster', stages: STRUM_STAGES, now: strumState,
    intro: 'Immer derselbe Griff (Em), es geht nur um die Schlaghand.',
    rounds: [1, 3, 4, 7, 9].map((n, i) => ({ title: STRUM_STAGES[n - 1].title, to: [3, 4, 6, 8, 10][i], song: () => makeStrumExercise(n, 4) })) },
  { id: 'acc', name: 'Griffe', stages: ACC_STAGES, now: accState,
    intro: 'Ein Abschlag je Schlag, nach jedem Takt ein neuer Griff. Ob kleiner oder voller Griff, ist egal.',
    rounds: [{ seq: ['C', 'G7', 'C', 'G'], to: 5 }, { seq: ['G', 'Em', 'C', 'G7'], to: 7 }, { seq: ['C', 'F', 'G', 'Am'], to: 9 }, { seq: ['D', 'G', 'Dm', 'D7'], to: 11 }, { seq: ['A', 'D', 'E', 'A'], to: 13 }]
      .map((r) => ({ title: r.seq.join(' – '), to: r.to, song: () => makeAccExercise(13, 1, 1, r.seq) })) },
];
const TEST_TEMPO = 85;   // wie das Starttempo der Lieder
// Runden in größeren Schritten: wer eine schafft, fängt eine Stufe dahinter an
const climb = (max) => (max > 12 ? [2, 4, 7, 10, 13, max] : [2, 4, 6, 8, 10].filter((n) => n <= max)).map((n) => ({ n, to: Math.min(max, n + 1) }));
const melodyTest = () => ({ id: 'noten', name: isVoice() ? 'Singen' : 'Noten spielen', stages: STAGES, now: (p) => ({ stage: currentStage(p) }), blatt: true,
  intro: `Acht Takte, die du noch nicht kennst. Der Ball gibt das Tempo vor, ${isVoice() ? 'sing einfach mit „la“' : 'spiel einfach mit'}. Ein paar Fehler sind erlaubt.`,
  rounds: climb(MAX_STAGE).map((r) => ({ ...r, title: STAGES[r.n - 1].title, song: () => makeExercise(exerciseId(r.n, 'blatt'), 4, { loud: false }) })) });
const drumTest = () => ({ id: 'trommeln', name: 'Trommeln', stages: DRUM_STAGES, now: drumState, drum: true,
  intro: 'Acht Takte, die du noch nicht kennst. Schlag genau dann, wenn der Ball landet. Ein paar Fehler sind erlaubt.',
  rounds: climb(DRUM_MAX).map((r) => ({ ...r, title: DRUM_STAGES[r.n - 1].title })) });
const strums = (p) => isGuitar() && (p.way ? p.way === 'schlagen' : isSteel());
export const testsFor = (p) => (strums(p) ? GUITAR_TESTS : [inst().drums ? drumTest() : melodyTest()]);
/** Innerhalb von mutate: Startstufen eintragen. Freie Stufen und alles Erreichte bleiben. */
function place(d, pid, got) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return;
  if (got.acc || got.strum) placeGuitar(d, pid, got);
  if (got.trommeln) p.drums = { ...(p.drums || {}), stage: got.trommeln, unlocked: Math.max(drumState(p).unlocked, got.trommeln) };
  if (got.noten) { p.unlocked = Math.max(unlockedStage(p), got.noten); p.stage = got.noten; }
}
/** Karte „Was kannst du schon?“ zeigen? Nur solange auf diesem Weg noch nichts geübt und nichts gewählt wurde */
export function wantsPlacement(p, d) {
  const none = (re) => !d.log.some((e) => e.p === p.id && re.test(e.song));
  if (strums(p)) return !p.acc && !p.strum && none(/^(ak|sm|bg)-/);
  return inst().drums ? !p.drums && none(/^tr-/) : !p.stage && !p.unlocked && none(/^(?!(ak|sm|bg|tr)-)/);
}

/** Eine Runde „Vom Blatt“: Noten, Los, Vorspielen. Speichert nichts. test = { song, title, done(ok, total) } */
function playBlatt(root, env) {
  const { song, title, done } = env.test, clicker = createClicker();
  root.innerHTML = `${practiceHtml({ back: ['#/pfad', 'Lernpfad'], title, how: 'Einstiegstest, ohne Sterne', tempo: TEST_TEMPO })}
    <main class="sheet"><div id="notes"></div></main>
    ${env.sim ? '<p class="info"><b>Simulation</b></p>' : ''}`;
  const $ = (s) => root.querySelector(s), say = (t) => { $('#msg').textContent = t; $('#msg').hidden = !t; };
  let stopMetro = null, busy = false, gone = false, mic = null;
  const player = createPlayer($('#notes'), song, {
    onGrid(g) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      clicker.cancel();
      $('#metro').hidden = !g;
      if (!g) return;
      stopMetro = startMetro($('#metro'), g, { keepRunning: env.settings.metro });
      if (env.settings.countClick) {
        const clicks = countInClicks(g);
        clicker.schedule(clicks);
        if (mic && mic.sim && player.mode === 'play') clicks.forEach((c) => mic.sim.click(c.at, c.one));
      }
    },
    onState(s, mode) {
      const on = s === 'play' || s === 'loading', demo = mode === 'demo';
      document.body.classList.toggle('nf-playing', on);
      $('#play').textContent = on && !demo ? '■ Stopp' : '▶ Los';
      $('#play').classList.toggle('stop', on && !demo);
      $('#play').disabled = on && demo;
      $('#demo').textContent = on && demo ? (s === 'loading' ? '⏳ Lädt …' : '■ Stopp') : '🔊 Vorspielen';
      $('#demo').disabled = on && !demo;
    },
    onResult(r) { if (!gone) done(r.ok, r.total); },
  }, { transpose: inst().transpose, beatMarks: env.settings.beatMarks, colors: colorTime(env.profile) });
  $('#play').addEventListener('click', async () => {
    if (busy || !player) return;
    if (player.state === 'play') { player.stop(); return; }
    if (env.settings.countClick) clicker.unlock();
    busy = true; say('');
    const slow = setTimeout(() => say('🎤 Ich prüfe das Mikrofon … Fragt das Gerät nach dem Mikrofon, bitte erlauben.'), 700);
    try { mic = await env.getListener(); } catch (e) { mic = null; clearTimeout(slow); say(env.micError(e)); }
    clearTimeout(slow); busy = false;
    if (gone || !mic) return;
    say('');
    mic.setA4(env.prefs.a4);
    window.scrollTo(0, 0);
    player.start(TEST_TEMPO, { listener: mic, level: 'locker', latencyMs: env.settings.latencyMs, simErrors: env.sim === 'fehler' ? 'fehler' : false });
  });
  $('#demo').addEventListener('click', async () => {
    if (busy || !player) return;
    if (player.state === 'play') { player.stop(); return; }
    if (env.settings.countClick) clicker.unlock();
    try { await player.startDemo(TEST_TEMPO); } catch (e) { if (!gone) say('Vorspielen geht gerade nicht. Bitte noch einmal versuchen.'); }
  });
  return () => { gone = true; if (stopMetro) stopMetro(); if (player) player.destroy(); clicker.close(); document.body.classList.remove('nf-playing'); };
}

/** env: wie viewAccompany, dazu { onPlaced() } */
export function viewPlacement(root, env) {
  const p = env.profile, got = {}, TESTS = testsFor(p), guitar = TESTS === GUITAR_TESTS;
  let inner = null, part = 0, round = 0, tries = 0;
  const leave = () => { if (inner) { inner(); inner = null; } root.classList.remove('placing'); };
  const page = (html) => {
    leave();
    root.innerHTML = `<header class="bar"><a class="back" href="#/pfad" aria-label="Zurück zum Lernpfad">‹ Lernpfad</a><h1 class="bar-title">Was kannst du schon?</h1></header>
      <main class="stage-page"><section class="panel place">${html}</section></main>`;
    window.scrollTo(0, 0);
  };
  const on = (sel, fn) => { const el = root.querySelector(sel); if (el) el.addEventListener('click', fn); };
  const T = () => TESTS[part];

  function intro() {
    page(`${finchSvg(110, 'happy')}
      <h2>Finde deine Startstufe</h2>
      <p>${guitar ? 'Du spielst kurze Runden zu etwa 15 Sekunden, erst Schlagmuster, dann Griffwechsel.' : `Du ${isVoice() ? 'singst' : 'spielst'} kurze Runden zu etwa 30 Sekunden.`} Sie werden immer schwerer. Wenn ${guitar ? 'etwas nicht klappt, ist der Teil' : 'eine Runde zweimal nicht klappt, ist der Test'} zu Ende. Zusammen dauert das höchstens etwa fünf Minuten.</p>
      <p class="muted">Es gibt keine Sterne, und was du schon geschafft hast, bleibt. Du kannst den Test jederzeit wiederholen.${isVoice() || inst().drums ? '' : ' Stimme vorher dein Instrument.'}</p>
      ${env.settings.listen ? '<p><button class="play" id="pl-go" type="button">▶ Test starten</button></p>'
    : '<p><b>Dafür muss die App zuhören.</b> Schalte zuerst unter <a href="#/einstellungen">Einstellungen</a> „Zuhören“ ein.</p>'}
      <p><button class="btn" id="pl-new" type="button">Ich fange ganz neu an</button> <button class="btn" id="pl-self" type="button">${guitar ? 'Stufen' : 'Stufe'} selbst wählen</button></p>`);
    on('#pl-go', () => { part = 0; round = 0; tries = 0; before(); });
    on('#pl-new', () => { TESTS.forEach((t) => { got[t.id] = 1; }); result(true); });
    on('#pl-self', () => { TESTS.forEach((t) => { got[t.id] = t.now(p).stage; }); result(true); });
  }
  const passed = () => (round ? T().rounds[round - 1].to : 1);
  const nextPart = () => { got[T().id] = passed(); part++; round = 0; tries = 0; if (part < TESTS.length) before(); else result(false); };

  function before() {
    const t = T(), r = t.rounds[round];
    page(`<p class="muted">${TESTS.length > 1 ? `Teil ${part + 1} von ${TESTS.length}: ${t.name} · ` : ''}Runde ${round + 1}${TESTS.length > 1 ? '' : ` von höchstens ${t.rounds.length}`}</p>
      <h2>${esc(r.title)}</h2>
      ${round ? '' : `<p>${t.intro}</p>`}
      <p>Schau dir die Runde an und hör sie dir vorher an, wenn du magst. Dann „Los“.</p>
      <p><button class="play" id="pl-next" type="button">Zur Runde ›</button></p>
      <p><button class="btn" id="pl-skip" type="button">Das kann ich noch nicht</button></p>`);
    on('#pl-next', play);
    on('#pl-skip', nextPart);
  }
  function play() {
    leave();
    root.classList.add('placing');
    const t = T(), r = t.rounds[round], test = { song: t.drum ? null : r.song(), title: `${t.name} · Runde ${round + 1}`, done: after };
    window.scrollTo(0, 0);
    inner = t.drum ? viewDrum(root, { ...env, id: drumExerciseId(r.n, 'blatt'), test })
      : t.blatt ? playBlatt(root, { ...env, test })
        : viewAccompany(root, { ...env, id: `test-${t.id}`, test });
  }
  function after(ok, total) {
    const r = T().rounds[round], share = total ? ok / total : 0;
    if (!total) {
      page('<h2>Die App hat nicht zugehört</h2><p>Ohne Mikrofon geht der Test nicht. Prüfe unter Einstellungen das Mikrofon und versuch es noch einmal.</p><p><button class="play" id="pl-again" type="button">Nochmal</button></p>');
      on('#pl-again', play);
      return;
    }
    const num = `${ok} von ${total} richtig.`;
    if (share >= PASS) {
      round++; tries = 0;
      const last = round >= T().rounds.length;
      page(`${finchSvg(110, 'happy')}<h2>Geschafft!</h2><p>${num}</p><p><button class="play" id="pl-next" type="button">${last ? 'Weiter' : 'Nächste Runde ›'}</button></p>`);
      on('#pl-next', last ? nextPart : before);
    } else {
      tries++;
      page(`${finchSvg(110, 'normal')}<h2>${tries < 2 ? 'Noch nicht ganz' : 'Hier lernst du weiter'}</h2><p>${num} Für diese Runde brauchst du ${Math.ceil(total * PASS)}.</p>
        <p>${tries < 2 ? '<button class="play" id="pl-again" type="button">Nochmal versuchen</button> ' : ''}<button class="${tries < 2 ? 'btn' : 'play'}" id="pl-next" type="button">Weiter</button></p>`);
      on('#pl-again', play);
      on('#pl-next', nextPart);
    }
  }
  function result(own) {
    page(`${finchSvg(110, 'happy')}<h2>${own ? (guitar ? 'Deine Startstufen' : 'Deine Startstufe') : 'Hier geht es für dich los'}</h2>
      <p>${own ? 'So fängst du an. Mit − und + kannst du es ändern.' : 'Das ist ein Vorschlag. Mit − und + kannst du ihn ändern.'}</p>
      ${TESTS.map((t) => `<div class="place-row"><span><b>${t.name}</b><small id="pl-t-${t.id}"></small></span>
        <span class="stepper" role="group" aria-label="${t.name}"><button type="button" data-step="${t.id}:-1" aria-label="Stufe tiefer">−</button><span class="stepper-val" id="pl-n-${t.id}" aria-live="polite"></span><button type="button" data-step="${t.id}:1" aria-label="Stufe höher">+</button></span></div>`).join('')}
      <p class="muted">Alle Stufen davor sind dann frei. Schon freie Stufen bleiben frei.</p>
      <p><button class="play" id="pl-save" type="button">So starten</button> <button class="btn" id="pl-test" type="button">${own ? 'Doch lieber testen' : 'Test wiederholen'}</button></p>`);
    const draw = () => TESTS.forEach((t) => {
      root.querySelector(`#pl-n-${t.id}`).innerHTML = `<b>${got[t.id]}</b><small>Stufe</small>`;
      root.querySelector(`#pl-t-${t.id}`).textContent = t.stages[got[t.id] - 1].title;
      root.querySelector(`[data-step="${t.id}:-1"]`).disabled = got[t.id] <= 1;
      root.querySelector(`[data-step="${t.id}:1"]`).disabled = got[t.id] >= t.stages.length;
    });
    root.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
      const [id, k] = b.dataset.step.split(':'), max = TESTS.find((t) => t.id === id).stages.length;
      got[id] = Math.max(1, Math.min(max, got[id] + Number(k)));
      draw();
    }));
    draw();
    on('#pl-test', intro);
    on('#pl-save', async () => { try { await env.mutate((d) => place(d, p.id, got)); env.onPlaced(); } catch (e) { /* Banner zeigt den Grund */ } });
  }
  intro();
  return leave;
}
