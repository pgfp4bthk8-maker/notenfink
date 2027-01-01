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
import { loadSettings, saveSettings, songTempo, inst } from './settings.js';
import { practiceHtml, choiceHtml, switchHtml, wirePractice } from './practice-bar.js';
import { SHAPES, familyShape, shapeMidis, rankChords, strumChroma, createStrumFinder, chordSvg, createStrummer } from './guitar-chords.js';
import { createReveal, lineOf, colorTime } from './reveal.js';
import { attachChordTap } from './chord-tap.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { ACC_STAGES, accExplain, accConfig, accState, accExerciseId, parseAccExercise, accProgress, accUnlock, strumState, strumExerciseId, parseStrumExercise,
  strumProgress, strumUnlock, makeAccExercise, makeStrumExercise, songAccompaniment, accStageOf, ACC_UNLOCK_RUNS, FULL_FROM, fullGrips } from './accompany.js';
import { attachPatternPlay } from './pattern-play.js';
import { getState, sheetsOf, updateSheet } from './store.js';
import { cleanSheet, sheetAccompaniment, sheetSections, kindOf, chordName, familyLabel, capoChoice, easiestCapo } from './chord-sheet.js';
import { gridHtml, namedShape } from './sheet-view.js';
import { STRUM_STAGES, stageKind, touchOf, patternName, patternHtml, patternArrows, createStrumTrack, judgeStroke, hitInRest, strumGate, easeGate } from './strum.js';
import { keepRecording, keepPlainRecording, showRecordings, pauseAll } from './recordings.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHORD_FROM = 60, CHORD_TO = 320;   // Akkord nach dem Anschlag messen (ms)
const NEAR = 0.03;                       // erwarteter Akkord zählt, wenn er höchstens so viel schlechter passt als der beste
const TEMPO_START = 85;                  // Tempo je Stück: seit 0.57.0 je Profil auf dem Gerät gemerkt (settings.js)
const seedOf = new Map();
const modeOf = new Map();                // Lied: 'allein' | 'mit' | 'zusammen'
const patternOf = new Map();             // gewähltes Schlagmuster je Stück (Sitzung)
let patternHear = null;   // gerade im Blatt ausgesucht → nach dem Neuaufbau vorspielen: { key, n }
const partOf = new Map();                // Akkordblatt: Abschnitt, dessen Muster gerade gewählt wird ('' = ganzes Lied)
const MODES = [{ id: 'allein', label: '🎯 Allein', sub: 'nur du, mit Sternen' }, { id: 'mit', label: '🎶 Mit der App', sub: 'die App spielt die Melodie' },
  { id: 'zusammen', label: '👫 Zu zweit', sub: 'jemand spielt oder singt dazu' }];
export const ACC_SONG_PREFIX = 'bg-';
const sheetById = (id) => (/^ab-/.test(id || '') ? sheetsOf(getState()).find((x) => x.id === id.slice(3)) : null);   // Akkordblätter (seit 0.93.0)

/** Griff, mit dem das Kind einen Akkord (Familie) auf seiner Stufe spielt; noch unbekannte: der Mini-Griff, wenn es einen gibt, bei „Normale Griffe“ der ganze */
export function shapeFor(family, n) {
  const cfg = accConfig(n);
  return cfg.byFamily[family] || SHAPES.find((s) => s.family === family && !!s.mini !== fullGrips()) || familyShape(family);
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
  if (id && id.startsWith(`${ACC_SONG_PREFIX}ab-`)) { const s = sheetById(id.slice(ACC_SONG_PREFIX.length)); return s ? cleanSheet(s).title : 'Akkordblatt (gelöscht)'; }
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
  const beats = stageKind(n), em = SHAPES.find((s) => s.id === 'em');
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
        <p class="muted">↓ = nach unten schlagen, ↑ = nach oben schlagen. Blass = Luftschlag: Die Hand schwingt mit, berührt aber keine Saite.${/[AB]/.test(stage[beats]) ? ' › = kräftiger.' : ''}${/X/.test(stage[beats]) ? ' ✕ = gedämpft.' : ''}</p>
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
  const own = exN ? null : sheetById(env.id), sheet = own ? cleanSheet(own) : null;   // eigenes Akkordblatt: Text und Akkorde statt Noten
  const base = exN ? null : sheet ? { id: env.id } : SONGS.find((s) => s.id === env.id && hasGuitarVersion(s));
  if (!exN && !base) { location.hash = '#/'; return () => {}; }
  const n = akN || Math.max(st.stage, smN ? 4 : 1);   // Em kommt in Griff-Stufe 4
  const sm = strumState(p);
  const cfg = accConfig(n);
  const key = smN ? strumExerciseId(smN) : akN ? accExerciseId(akN) : ACC_SONG_PREFIX + base.id;
  if (akN && !seedOf.has(key)) seedOf.set(key, Math.floor(Math.random() * 1e9));
  // Muster: Griffwechsel wie auf der Stufe vorgesehen; Lieder das höchste Muster, das sicher sitzt. Beides ist wählbar.
  // Beim Akkordblatt steht die Wahl im Blatt (pats), auch je Abschnitt (seit 0.106.0).
  const pattern = test ? test.song.pattern : smN || (sheet ? (sheet.pats || {})[''] : patternOf.get(key)) || (akN ? cfg.pattern : Math.max(1, sm.unlocked - 1));
  const song = test ? test.song : smN ? makeStrumExercise(smN) : akN ? makeAccExercise(akN, seedOf.get(key), pattern)
    : sheet ? { id: key, title: sheet.title, qpm: sheet.qpm, source: 'Dein Akkordblatt, nur auf diesem Gerät' } : guitarSong(base);
  const acc = exN ? song : sheet ? sheetAccompaniment(sheet, pattern, inst().program) : songAccompaniment(song, pattern);
  if (!acc) { root.innerHTML = '<p class="info">Dieses Lied lässt sich noch nicht begleiten.</p>'; return () => {}; }
  const families = [...new Set(acc.strums.map((x) => x.family))];
  const needStage = akN || (smN ? 0 : accStageOf(acc.chords));
  const pats = sheet ? acc.patterns : [pattern], sections = sheet ? sheetSections(sheet) : [], patOfHead = (h) => (sheet.pats || {})[kindOf(h)] || pattern;
  const part = sections.some((x) => x.kind === partOf.get(key)) ? partOf.get(key) : '', partPattern = part ? sections.find((x) => x.kind === part).pattern : pattern;
  const patBeats = acc.beats && (smN || (sheet ? acc.patterned : pattern > 1)) ? acc.beats : 0;   // Pfeil-Zeile zeigen (Schläge im Takt)
  const mode = exN ? 'allein' : modeOf.get(key) || 'allein';
  const notation = sheet ? env.settings.notation : 'en', capo = sheet ? sheet.capo : 0, show = (f) => (sheet ? familyLabel(sheet, f, notation) : f);
  const modes = sheet ? MODES.filter((m) => m.id !== 'mit') : MODES;   // ein Akkordblatt hat keine Melodie
  const shapes = families.map((f) => shapeFor(f, n)).filter(Boolean);
  const pool = SHAPES.concat(shapes.filter((s) => s.extra));           // Auswahl für die Erkennung
  // Kopfhörer-Modus (seit 0.56.0): „Mitspielen“ mit 🎧 = die Melodie im Kopfhörer, die App hört trotzdem zu und bewertet
  const phonesMit = mode === 'mit' && env.settings.phones;
  const slashVoice = exN || sheet ? 0 : 1, touch = acc.strums.some((x) => x.accent || x.mute);
  const level = test ? 'locker' : (env.prefs && env.prefs.level) || 'locker';
  const tol = LEVELS[level].onsetMs;

  const patsName = pats.length > 1 ? `${pats.length} Schlagmuster` : patternName(pats[0], patBeats);
  // Mehrere Muster: je Muster eine Zeile, davor die Abschnitte, für die es gilt
  const patRows = () => pats.map((x) => `<div class="sm-part" data-pat="${x}"><b>${esc(sections.filter((s) => (s.pattern || pattern) === x).map((s) => s.name).join(', ') || 'Anfang')}</b>${patternHtml(x, patBeats)}</div>`).join('');
  root.innerHTML = `
    ${practiceHtml({
    back: test ? ['#/pfad', 'Lernpfad'] : smN ? ['#/schlagmuster', 'Schlagmuster'] : exN ? ['#/begleiten', 'Griffe'] : ['#/', 'Lieder'], title: test ? test.title : song.title,
    how: smN ? STRUM_STAGES[smN - 1].title : exN ? (pattern > 1 ? `Muster: ${patternName(pattern, patBeats)}` : 'Jeden Strich einmal anschlagen') : `Begleiten · ${MODES.find((m) => m.id === mode).label.replace(/^\S+ /, '')}${phonesMit ? ' · 🎧 Kopfhörer' : ''}${patBeats ? ` · ${patsName}` : ''}`,
    tools: akN ? '<button class="chip" id="newnotes" type="button">🎲 Neue Akkorde</button>' : '',
    sheet: (exN ? '' : `${sheet ? `<p><a class="chip" href="#/akkordblatt/${esc(own.id)}">✏️ Akkordblatt bearbeiten</a></p>` : ''}<h3>Wie spielst du?</h3>${choiceHtml(modes, mode, 'mode')}
      ${mode === 'mit' ? `<div class="sw-list opts-gap">${switchHtml('phones', env.settings.phones, '🎧 Kopfhörer', 'Melodie im Kopfhörer, die App hört dir zu')}</div>` : ''}`)
      + (test || smN || !gripSeg(p) ? '' : `<h3>Griffe</h3>${gripSeg(p)}`)
      + (smN ? '' : acc.beats ? `<h3>Schlagmuster</h3>${sections.length ? `<div class="seg part-seg" role="group" aria-label="Für welchen Abschnitt?">${[{ kind: '', name: 'Ganzes Lied' }, ...sections].map((x) => `<button type="button" class="${x.kind === part ? 'on' : ''}" data-part="${esc(x.kind)}" aria-pressed="${x.kind === part}">${esc(x.name)}</button>`).join('')}</div>`
        : sheet ? '<p class="muted small">Eigene Muster für Strophe und Refrain: Lege beim Bearbeiten des Akkordblatts Abschnitte an.</p>' : ''}${choiceHtml((part ? [{ id: '0', label: 'Wie das ganze Lied', sub: patternName(pattern, acc.beats) }] : []).concat(STRUM_STAGES.map((s, i) => ({ id: String(i + 1), label: esc(patternName(i + 1, acc.beats)), sub: `${patternArrows(i + 1, acc.beats)}${i + 1 > sm.unlocked ? ` · Stufe ${i + 1}` : ''}` }))), String(partPattern), 'pattern')}`
      : '<h3>Schlagmuster</h3><p class="muted">In dieser Taktart gibt es einen Abschlag je Schlag.</p>'),
    tempo: test ? 100 : songTempo(p.id, key, TEMPO_START),
  })}
    <div class="song-tips">${exN ? '' : sheet ? '' : `<div class="seg way-seg" role="group" aria-label="Wie spielst du das Lied?"><button type="button" class="on" aria-pressed="true">🎸 Schlagen</button><button type="button" id="way-pick" aria-pressed="false">🎵 Zupfen</button></div>`}
      ${patBeats ? (pats.length > 1 ? patRows() : patternHtml(pats[0], patBeats)) : ''}<p class="ex-tip">${phonesMit ? '🎧 Die App spielt die Melodie in den Kopfhörer und hört dir zu, mit Sternen.'
      : mode === 'mit' ? '🎶 Die App spielt die Melodie, du begleitest. Ohne Kopfhörer hört sie nicht zu, deshalb gibt es keine Sterne.'
      : sheet && mode === 'zusammen' ? '👫 Jemand singt oder spielt dazu. Der Ball zählt ein, die App bleibt still und bewertet nichts.'
      : mode === 'zusammen' ? '👫 Jemand spielt oder singt die Melodie (obere Zeile, in C-Dur wie Klavier, Flöte oder Gesang). Der Ball zählt ein, die App bleibt still.'
      : smN ? `🎯 Immer derselbe Griff, du achtest nur auf die Hand. ${STRUM_STAGES[smN - 1].explain[1]}` : exN ? '🎯 Schlag an, genau wenn der Ball landet. Kurz vor dem neuen Takt schon umgreifen!' : '🎯 Du begleitest und kannst dazu singen. Die App hört, ob Takt und Akkord stimmen.'}
      ${capo ? ` <b>Kapodaster im ${capo}. Bund.</b> Ohne klingt es tiefer, die Griffe bleiben gleich.` : ''}${sheet && shapes.some((s) => s.barre) ? ` <span class="muted">Hier kommen Barré-Griffe vor.${capoChoice(sheet, capo).cost - easiestCapo(sheet).cost > 2 ? ' Mit einem anderen Kapodaster wird es leichter: „Einstellen“ → „Akkordblatt bearbeiten“.' : ''}</span>` : ''}
      ${test || (sheet && !needStage) ? '' : needStage && needStage > st.unlocked ? ` <span class="muted">Hier kommen Akkorde ab Stufe ${needStage} vor. Probieren darfst du trotzdem.</span>` : needStage || smN ? '' : ' <span class="muted">Ein Akkord hier ist noch nicht im Lernpfad.</span>'}</p></div>
    <div class="acc-grips" id="grips">${sheet ? shapes.map((sh) => `<button class="acc-grip" type="button" data-shape="${esc(sh.id)}" title="${esc(show(sh.family))} anhören">${chordSvg(namedShape(sh, show(sh.family)), 84)}</button>`).join('') : griffRow(families, n)}</div>
    ${sheet ? `<main class="cs-grid" id="cs-grid" aria-label="Akkorde und Text">${gridHtml(acc.view, { name: (c) => chordName(sheet, c, notation), strums: acc.strums, note: pats.length > 1 ? (h) => patternName(patOfHead(h), patBeats) : null })}</main>
      <div class="pc-hidden" aria-hidden="true"><div id="notes"></div></div>` : '<main class="sheet acc-sheet"><div id="notes"></div></main>'}
    <section class="panel recs" id="recs" hidden></section>
    <p class="info hint">Kein Ton beim Vorspielen? Am iPad die Stummschaltung ausschalten und lauter stellen. Ein Griffbild antippen spielt den Akkord vor, ein Akkord ${sheet ? 'im Text' : 'über den Strichen'} zeigt den Griff.</p>
    <p class="info">${sheet ? '' : `${esc(song.key || 'C-Dur')} · `}Akkorde: ${families.map((f) => esc(show(f))).join(' · ')} · ${patBeats ? (pats.length > 1 ? esc(patsName) : `Schlagmuster „${esc(patsName)}“`) : 'ein Abschlag je Schlag'}
      · Zuhören: ${(mode === 'allein' || phonesMit) && env.settings.listen ? `an (${esc(LEVELS[level].name)})` : 'aus'}${env.sim ? ' · <b>Simulation</b>' : ''}<br>
      <span class="src">${esc(exN || sheet ? song.source : `${song.source || ''} · Begleitung: Notenfink`)}</span></p>
    <div class="done" id="done" hidden>
      <div class="done-box">
        <div id="done-finch"></div>
        <p class="done-text" id="done-text">Geschafft!</p>
        <div id="done-stars"></div>
        <p class="done-detail" id="done-detail"></p>
        <p class="unlock" id="done-unlock" hidden></p>
        <div class="recs rec-done" id="done-rec" hidden></div>
        <div class="done-buttons">
          <button class="play" id="again" type="button">↺ Nochmal</button>
          ${akN ? '<button class="btn" id="again-new" type="button">🎲 Neue Akkorde</button>' : ''}
          <a class="btn" href="${smN ? '#/schlagmuster' : exN ? '#/begleiten' : '#/'}">${exN ? 'Zur Stufe' : 'Andere Lieder'}</a>
        </div>
        <p class="diag-row"><button class="linkish" id="diag" type="button" hidden>Messdaten speichern (für die Fehlersuche)</button></p>
      </div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const strummer = createStrummer();
  if (capo) strummer.capo(capo);
  const cleanup = [() => strummer.close()];
  let listener = null, unsub = null, stopMetro = null, grid = null, startedAt = null;
  const lat = env.settings.latencyMs || 0;
  let targets = [], found = [], finder = null, track = null, gate = 0.01, countFrames = [], judged = 0, live = 0, cellMs = 300;
  let slashEls = [], capoFit = [0, 0];
  const reveal = createReveal(colorTime(p));   // Farbe gleich, nach der Zeile oder am Ende
  const rowOf = (el) => (sheet ? el.closest('.cs-row') : lineOf(el));
  let loud = [];          // Lautstärke der deutlich gehörten Schläge (Schwelle nachziehen, strum.js)
  // Aufnahme und Messdaten (seit 0.92.1): wie auf der Übe-Seite. „Mit der App“ ohne Kopfhörer und „Zu zweit“ ohne Bewertung
  let rec = null, recAt = 0, diag = null, diagBlob = null, recOff = [], gone = false;
  const plainRun = !test && !exN && (mode === 'zusammen' || (mode === 'mit' && !phonesMit));
  const recId = plainRun ? `${key}-${mode === 'zusammen' ? 'zu-zweit' : 'mit-app'}` : key;
  const startRec = () => { if (!test && env.settings.record && listener) { rec = listener.startRecording(); recAt = performance.now(); } };
  const mixOf = (entry) => (entry && entry.blob ? { entry, choices: [], planFor: () => null, title: song.title, minHz: inst().minHz, program: inst().program } : null);
  async function showRecs() {
    recOff.forEach((f) => f()); recOff = [];
    if (test || gone) return;
    try {
      for (const q of ['#recs', '#done-rec']) recOff.push(await showRecordings($(q), p.id, recId, mixOf, plainRun ? `${mode === 'zusammen' ? '👫 Zu zweit' : '🎶 Mit der App'} – letzte Aufnahme` : ''));
      if (gone) { recOff.forEach((f) => f()); recOff = []; }
      else if (!idle()) $('#recs').hidden = true;
    } catch (e) { /* ohne Aufnahmen weiter */ }
  }
  cleanup.push(() => { gone = true; recOff.forEach((f) => f()); if (rec) rec.cancel(); });

  const idle = () => !player || (player.state !== 'play' && player.state !== 'loading');
  const bar = wirePractice(root, { pid: p.id, id: key, idle, reroute: env.reroute });
  cleanup.push(() => bar.close());
  // Pfeil-Zeile antippen → Muster im Tempo des Stücks hören; ein neu ausgesuchtes Muster klingt gleich (seit 0.91.0)
  const patPlay = attachPatternPlay(root, strummer, shapeFor(families[0], n) || SHAPES.find((s) => s.id === 'em'), { canPlay: idle,
    e8: () => Math.min(600, Math.max(170, 30000 / ((song.qpm || 72) * (test ? 100 : bar.tempo()) / 100))) });
  cleanup.unshift(() => patPlay.close());
  ['#play', '#demo'].forEach((q) => $(q).addEventListener('click', () => patPlay.stop(), true));   // still, schon während das Mikrofon geöffnet wird (Regel 2)
  const hear = patternHear && patternHear.key === key ? patternHear.n : 0;
  if (hear) Promise.resolve().then(() => patPlay.play($(`[data-pat="${hear}"] .sm-pat`) || undefined));   // erst, wenn die Seite fertig aufgebaut ist
  patternHear = null;
  root.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => {
    if (player && (player.state === 'play' || player.state === 'loading')) return;   // still während des Spielens
    patPlay.stop();
    strummer.play(pool.find((s) => s.id === b.dataset.shape));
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
  root.querySelectorAll('[data-pattern]').forEach((b) => b.addEventListener('click', () => { if (idle()) pickPattern(Number(b.dataset.pattern)); }));
  root.querySelectorAll('[data-part]').forEach((b) => b.addEventListener('click', () => { if (idle()) { partOf.set(key, b.dataset.part); bar.again(); } }));
  async function pickPattern(k) {
    if (!sheet) patternOf.set(key, k);
    else {
      try { await env.mutate((d) => { const x = { ...((cleanSheet(sheetsOf(d).find((y) => y.id === own.id)) || {}).pats || {}) }; if (k) x[part] = k; else delete x[part]; updateSheet(d, own.id, { pats: x }); }); } catch (e) { return; }
      if (gone) return;
    }
    patternHear = { key, n: k || pattern };
    bar.again();
  }
  if (!test) wireGrips(root, p.id, env.mutate, () => bar.again(), idle);
  if ($('#way-pick')) $('#way-pick').addEventListener('click', () => { location.hash = `#/lied/${encodeURIComponent(base.id)}`; });
  // Pfeil-Zeile, die beim Spielen in der Leiste mitläuft: Das Plektrum pendelt, auf der Zahl nach unten, auf „und“ nach oben
  if (patBeats) {
    $('#metro').insertAdjacentHTML('afterend', `<div class="sm-live${pats.length > 1 ? ' multi' : ''}" id="sm-live" hidden>${pats.map((x) => patternHtml(x, patBeats)).join('')}<i class="sm-plek" aria-hidden="true"></i></div>`);
    cleanup.push(() => { cancelAnimationFrame(live); if (liveSize) liveSize.disconnect(); });
  }
  let liveSize = null;
  function runLive(g) {
    const el = $('#sm-live');
    if (!el) return;
    cancelAnimationFrame(live);
    el.hidden = !g;
    if (!g) return;
    const strips = [...el.querySelectorAll('.sm-pat')].map((s) => ({ s, cells: [...s.querySelectorAll('.sm-cell')], at: [] })), mod = (a, b) => ((a % b) + b) % b, plek = el.querySelector('.sm-plek'), e8 = (acc.cell * 4 * g.beatMs) / player.beats.len, six = patBeats === 6;
    const first = acc.pickup || 0;   // Zellen im Auftakt: das Muster zählt ab dem ersten vollen Takt
    const perBar = acc.barPats ? Math.round(acc.barLen / acc.cell) : 0;
    // Welche Zeile und welche Zelle ist dran? Beim Akkordblatt wechselt das Muster mit dem Abschnitt
    const where = (q) => {
      if (!perBar) return [strips[0], mod(q, strips[0].cells.length)];
      const b = acc.barPats[Math.max(0, Math.min(acc.barPats.length - 1, Math.floor(q / perBar)))], x = strips[pats.indexOf(b.pattern)];
      return [x, (b.bar * perBar + mod(q, perBar)) % x.cells.length];
    };
    let last = null, lastK = -1;
    const measure = () => strips.forEach((x) => { x.at = x.cells.map((c) => [c.offsetLeft + c.offsetWidth / 2 - 9, c.offsetTop - x.cells[0].offsetTop]); });
    if (liveSize) liveSize.disconnect();
    liveSize = new ResizeObserver(measure);
    liveSize.observe(el);
    measure();
    const tick = () => {
      if (!grid) return;
      const e = (performance.now() - g.musicAt) / e8 - first, [x, k] = where(Math.floor(e + 0.25));
      if (x !== last) { strips.forEach((y) => { y.s.classList.toggle('on', y === x); y.cells.forEach((c) => c.classList.remove('now')); }); last = x; lastK = -1; }
      if (k !== lastK) { x.cells.forEach((c, i) => c.classList.toggle('now', i === k)); lastK = k; }
      const c = x.cells[k], at = x.at;
      plek.style.transform = `translate(${at[k][0]}px, ${(at[k][1] + (six ? Math.sin(Math.PI * (e - Math.floor(e))) * (c.classList.contains('up') ? -9 : c.classList.contains('air') ? 0 : 9) : Math.sin(Math.PI * e) * 9)).toFixed(1)}px)`;
      live = requestAnimationFrame(tick);
    };
    tick();
  }
  // Akkordblatt: Takt und Schlag mitlaufen lassen, die nächste Zeile rechtzeitig ins Bild holen
  let csRaf = 0;
  const csBars = sheet ? [...root.querySelectorAll('[data-bar]')] : [], csRows = csBars.map((b) => b.closest('.cs-row'));
  function runSheet(g) {
    cancelAnimationFrame(csRaf);
    root.querySelectorAll('.cs-bar.on, .cs-strokes .now').forEach((e) => e.classList.remove('on', 'now'));
    if (!g) return;
    let bar = -1, hit = -1, row = null;
    const whole = g.beatMs * 4 / player.beats.len;
    const tick = () => {
      if (!grid) return;
      const pos = (performance.now() - g.musicAt) / whole, b = Math.floor(pos / acc.barLen + 1e-3);
      let h = Math.max(0, hit);
      while (h + 1 < acc.strums.length && acc.strums[h + 1].pos <= pos + 1e-3) h++;
      if (pos < 0) h = -1;
      if (h !== hit) { if (slashEls[hit]) slashEls[hit].classList.remove('now'); if (slashEls[h]) slashEls[h].classList.add('now'); hit = h; }
      if (b !== bar) { if (csBars[bar]) csBars[bar].classList.remove('on'); if (csBars[b]) csBars[b].classList.add('on'); bar = b; }
      // einen Schlag voraus
      const r = csRows[Math.max(0, Math.min(csRows.length - 1, Math.floor((pos + g.beatMs / whole) / acc.barLen)))];
      if (r !== row) {
        row = r;
        const box = r.getBoundingClientRect(), upper = $('#song-top').getBoundingClientRect().bottom + 12;
        if (box.top < upper || box.bottom + box.height > window.innerHeight) window.scrollTo({ top: window.scrollY + box.top - upper - 30, behavior: 'smooth' });
      }
      csRaf = requestAnimationFrame(tick);
    };
    tick();
  }
  cleanup.push(() => cancelAnimationFrame(csRaf));
  if ($('#newnotes')) $('#newnotes').addEventListener('click', () => { seedOf.set(key, seedOf.get(key) + 1); env.reroute(); });

  const player = createPlayer($('#notes'), { ...song, abc: acc.abc }, {
    onGrid(g) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      grid = g;
      if (g) cellMs = ((acc.cell || 1 / 8) * 4 * g.beatMs) / player.beats.len;
      if (g) stopMetro = startMetro($('#metro'), g, { keepRunning: env.settings.metro });
      else $('#metro').hidden = true;
      runLive(g);
      if (sheet) runSheet(g);
      if (g && listening()) planTargets(g);
      if (g && player.mode === 'demo') strummer.pattern(timed(g, acc.strums).map((t) => ({ at: t.at, up: t.up, accent: t.accent, mute: t.mute, shape: shapeFor(t.family, n) || shapeFor('C', n) })));
      if (!g) strummer.stop();
    },
    onState(s) {
      $('#play').textContent = s === 'play' ? '■ Stopp' : s === 'loading' ? '⏳ Lädt …' : '▶ Los';
      const busy = s === 'play' || s === 'loading';
      $('#play').classList.toggle('stop', busy);
      bar.setBusy(busy);
      if (busy) { pauseAll(root); $('#recs').hidden = true; } else $('#recs').hidden = !$('#recs').innerHTML;
      if (busy) patPlay.stop();
      if (busy && chordTap) chordTap.hide();
      $('#demo').disabled = s === 'play' || s === 'loading';
      if (s === 'done') finish(true);
      if (s === 'stop') finish(false);
    },
  }, { abc: acc.abc, mixed: true, ...(sheet ? { follow: false } : {}) });
  if (!player) return () => {};
  cleanup.push(() => player.destroy());
  // Akkord über den Strichen antippen → Griffbild (seit 0.89.0)
  const chordTap = attachChordTap(sheet ? $('#cs-grid') : $('#notes'), { stage: n, notation, capo, canTap: idle });
  cleanup.push(() => chordTap.close());
  slashEls = sheet ? [...$('#cs-grid').querySelectorAll('[data-s]')] : [...$('#notes').querySelectorAll(`.abcjs-note.abcjs-v${slashVoice}`)].filter((e) => !e.classList.contains('abcjs-rest'));
  if (slashEls.length !== acc.strums.length) slashEls = [];

  const listening = () => (mode === 'allein' || phonesMit) && env.settings.listen && !!listener && player.mode !== 'demo';

  const timed = (g, list) => list.map((x, i) => ({ ...x, i, at: g.musicAt + x.pos * g.beatMs * 4 / player.beats.len }));   // Ganze ab Musikbeginn → ms
  // Ziele: jeder Schlag-Strich; beim Schlagmuster dazu die Luftschläge (dort darf nichts klingen)
  function planTargets(g) {
    const hits = timed(g, acc.strums);
    hits.forEach((t, k) => { t.gap = Math.min(k ? t.at - hits[k - 1].at : 1e9, k + 1 < hits.length ? hits[k + 1].at - t.at : 1e9); t.next = k + 1 < hits.length ? hits[k + 1].at - t.at : 1e9; });
    targets = hits.concat(timed(g, acc.rests || []).map((t) => ({ ...t, rest: true }))).sort((a, b) => a.at - b.at);
    found = []; judged = 0; countFrames = []; sparks.length = 0; capoFit = [0, 0];
    finder = createStrumFinder(lat);
    track = createStrumTrack(lat);
    gate = 0.01; loud = [];
    diag = { app: 'notenfink', type: 'messdaten-schlagen', song: key, pattern, ...(pats.length > 1 ? { patterns: pats } : {}), mode, level, latencyMs: lat, tempo: bar.tempo(), beatMs: Math.round(g.beatMs),
      musicAt: g.musicAt, frames: [] };
    reveal.clear();
    slashEls.forEach((e) => e.classList.remove('acc-ok', 'acc-bad'));
    if (listener.sim) simulate();
  }

  function simulate() {
    const errs = env.sim === 'fehler', midisOf = (sh) => shapeMidis(sh).map((m) => m + (env.sim === 'ohnekapo' ? 0 : capo));
    const list = [];
    targets.filter((t) => t.rest).forEach((t, k) => { if (errs && k % 3 === 2) list.push({ at: t.at + lat, midis: shapeMidis(shapeFor('Em', n)), dur: 500 }); });
    targets.filter((t) => !t.rest).forEach((t, k) => {
      if (errs && k % 11 === 10) return;   // vergessen
      let fam = t.family;
      if (errs && !smN && k % 5 === 4) { const others = families.filter((f) => f !== fam); fam = others[0] || (fam === 'C' ? 'G7' : 'C'); }
      const sh = shapeFor(fam, n) || shapeFor('C', n);
      list.push({ at: t.at + lat + (errs && k % 7 === 6 ? 320 : ((k * 37) % 41) - 20), midis: t.up ? midisOf(sh).slice(-3) : midisOf(sh), dur: t.mute ? 60 : 700, up: t.up, mute: t.mute, vol: t.accent && !errs ? 1.6 : 1 });
    });
    listener.sim.strum(list);
  }

  function onFrame(f) {
    if (!grid || !targets.length) return;
    if (diag && diag.frames.length < 30000) diag.frames.push([Math.round(f.t - grid.musicAt), Math.round(f.rms * 1e6) / 1e6]);
    // Raumgeräusch: Einzählen bis kurz vor dem ersten Ton
    if (f.t < grid.musicAt - 120) { countFrames.push(f.rms); return; }
    if (countFrames) {
      gate = strumGate(countFrames);   // eigene, empfindlichere Schwelle als bei den Bläsern (seit 0.92.1)
      if (diag) diag.gate = gate;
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
      t.res = hitInRest(track, t.at, cellMs, gate, usual) ? { ok: false, reason: 'Luftschlag berührt' } : { ok: true, reason: 'ok' };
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
    if (j.ok && j.sure) { loud.push(j.rms); gate = easeGate(gate, loud); }
    t.r = Math.round(j.r * 100) / 100;
    const at = best ? best.t : j.ok ? j.t : null;
    if (at == null) {
      const near = found.find((x) => !x.used && Math.abs(x.t - t.at) <= Math.min(tol * 2.2, t.gap * 0.6));
      if (near) near.used = true;
      t.res = { ok: false, reason: near ? (near.t < t.at ? 'zu früh' : 'zu spät') : j.reason || 'nicht gehört' };
      if (t.up && t.res.reason === 'nicht gehört') t.res.reason = 'Aufschlag nicht gehört';
    } else {
      if (touch) {   // Betonung und Dämpfen: nur messen, Hinweis am Ende
        const tail = track.between(at + 150, at + Math.min(280, t.next - 15)).map((f) => f.rms).sort((a, b) => a - b);
        t.peak = Math.max(0, ...track.between(at, at + 110).map((f) => f.rms));
        t.tail = tail.length > 2 ? tail[tail.length >> 1] : null;
      }
      // Akkord: beim Schlagmuster und bei Aufschlägen (nur ein paar Saiten) zählt nur der Zeitpunkt
      const after = smN || t.up || t.mute ? [] : track.between(at + CHORD_FROM, at + Math.min(CHORD_TO, t.next - 20)).filter((f) => f.rms >= gate && f.chroma).map((f) => [f.chroma, f.rms]);
      if (!after.length) t.res = { ok: true, reason: 'ok' };
      else {
        const pre = track.between(at - 200, at - 50).filter((f) => f.rms >= gate && f.chroma).map((f) => [f.chroma, f.rms]);
        // Kapodaster (Akkordblatt): gleicher Griff, alles klingt höher. Gespielt werden darf mit und ohne
        const turned = (c) => c.map((x, i) => c[(i + capo) % 12]);
        const ranksOf = (c) => (capo ? [rankChords(turned(c), pool), rankChords(c, pool)] : [rankChords(c, pool)]);
        const ranks = ranksOf(strumChroma(after, pre));
        // Mit oder ohne: was über den ganzen Durchgang besser passt, gilt. Beides gleichzeitig gelten zu lassen nähme zu viele falsche Akkorde an
        ranks.forEach((r, i) => { capoFit[i] += (r.find((x) => x.family === t.family) || { score: 0 }).score; });
        const way = capo && capoFit[1] > capoFit[0] ? 1 : 0, rank = ranks[way];
        // G und G7 (D/D7, A/A7, E/E7, C/C7) unterscheiden sich nur in einem Ton – das zählt als richtig (seit 0.55.0)
        const plain = (f) => f.replace(/7$/, '');
        const fits = (list) => { const mine = list.find((r) => r.family === t.family); return !!mine && (plain(list[0].family) === plain(t.family) || mine.score >= list[0].score - NEAR); };
        // Derselbe Akkord klingt bei schnellen Mustern noch nach: Ihn abzuziehen löscht ihn mit aus, dann zählt auch der ganze Klang
        const before = targets.filter((x) => !x.rest && x.at < t.at).pop();
        const ok = fits(rank) || (!!before && before.family === t.family && fits(ranksOf(strumChroma(after, []))[way]));
        t.res = ok ? { ok: true, reason: 'ok' } : { ok: false, reason: 'anderer Akkord', heard: rank[0].family };
      }
    }
    const el = slashEls[t.i];
    if (el) { const cls = t.res.ok ? 'acc-ok' : 'acc-bad'; reveal.add(rowOf(el), () => el.classList.add(cls)); }
  }

  const nextName = (k) => `${smN ? 'Schlagmuster' : 'Griffe'} Stufe ${k}`, nextStage = (k) => (smN ? STRUM_STAGES : ACC_STAGES)[k - 1];
  async function finish(done) {
    if (stopMetro) { stopMetro(); stopMetro = null; }
    $('#metro').hidden = true;
    const ms = startedAt ? performance.now() - startedAt : 0;
    startedAt = null;
    if (unsub) { unsub(); unsub = null; }
    const recDone = rec ? (done ? rec.stop() : (rec.cancel(), null)) : null;
    rec = null;
    if (!done) { reveal.flush(); targets = []; grid = null; return; }
    const evalNow = targets.length > 0 && listening();
    if (evalNow) { while (judged < targets.length) { judge(targets[judged]); judged++; } }
    reveal.flush();
    const res = evalNow ? targets.map((t) => t.res) : null, hand = evalNow && touch ? touchOf(targets.filter((t) => !t.rest && t.res.ok)) : null;
    if (diag && evalNow) {
      const zero = diag.musicAt;
      diag.targets = targets.map((t) => ({ at: Math.round(t.at - zero), ...(t.rest ? { rest: true } : { family: t.family, up: !!t.up, r: t.r }), ...t.res }));
      diag.recordingAt = recDone ? Math.round(recAt - zero) : null;   // Beginn der Aufnahme, gerechnet ab dem ersten Schlag
      delete diag.musicAt;
    } else diag = null;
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
    showDone(res, ok, total, earned, unlocked, hand);
    $('#diag').hidden = !diag;
    diagBlob = null;
    if (recDone) (async () => {
      const got = await recDone;
      if (!got) return;
      diagBlob = got.blob;
      try { await (plainRun ? keepPlainRecording(p.id, recId, got, { ms, tempo: bar.tempo(), mode }) : keepRecording(p.id, recId, got, { ms, ok, total, tempo: bar.tempo() })); } catch (e) { /* Speicher voll o. ä. */ }
      await showRecs();
    })();
    if (p) showCheer(cards, p.id);
  }

  function showDone(res, ok, total, earned, unlocked, hand) {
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
        + (hand && hand.accent[1] > 3 ? `<br><span class="muted">› Betont: ${hand.accent[0]} von ${hand.accent[1]} waren deutlich kräftiger.${hand.accent[0] < hand.accent[1] * 0.6 ? ' Tipp: die anderen Schläge leiser spielen.' : ''}</span>` : '')
        + (hand && hand.mute[1] > 3 ? `<br><span class="muted">✕ Gedämpft: ${hand.mute[0]} von ${hand.mute[1]} waren gleich still.${hand.mute[0] < hand.mute[1] * 0.6 ? ' Tipp: die Hand beim Anschlagen auf die Saiten legen und kurz liegen lassen.' : ''}</span>` : '')
        + (top ? `<br><span class="muted">Statt des richtigen Akkords klang es meist wie <b>${esc(show(top[0]))}</b> – Griffbild oben antippen und vergleichen.</span>` : '')
        + (((why['nicht gehört'] || 0) + (why['Aufschlag nicht gehört'] || 0)) > Math.max(3, total * 0.25) ? '<br><span class="muted">Viele Schläge kamen nicht an. Tipp: Gerät etwa eine Armlänge vor die Gitarre stellen, und beim Einzählen die Saiten still halten.</span>' : '')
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
    if (rec) { rec.cancel(); rec = null; }
    diag = null;
    // Ohne Bewertung (Mit der App, Zu zweit): das Mikrofon nur für die Aufnahme öffnen; klappt es nicht, wird trotzdem gespielt
    if (plainRun && env.settings.record) { try { listener = await env.getListener(); startRec(); } catch (e) { listener = null; } if (gone) return; }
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
      if (phonesMit && env.settings.listen && listener) startRec();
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
    if (mode === 'allein' && env.settings.listen && listener) startRec();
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
  $('#diag').addEventListener('click', async () => {
    if (!diag) return;
    const d = new Date(), z = (x) => String(x).padStart(2, '0');
    // Mit dem Klang in einer Datei lässt sich die Erkennung genau nachrechnen
    const audio = diagBlob ? await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(diagBlob); }) : null;
    env.download(`notenfink-messung-${key}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`,
      JSON.stringify({ ...diag, saved: d.toISOString(), version: env.version, audio }));
  });
  showRecs();
  const onHide = () => { if (document.visibilityState === 'hidden') player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  cleanup.push(() => document.removeEventListener('visibilitychange', onHide));
  cleanup.push(() => { if (unsub) unsub(); if (stopMetro) stopMetro(); });
  return () => cleanup.forEach((f) => f());
}
