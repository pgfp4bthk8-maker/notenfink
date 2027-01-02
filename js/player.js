// Notenansicht: zeichnet ein Lied mit abcjs, lässt einen Cursor im Takt mitlaufen
// und färbt – wenn das Mikrofon zuhört – jede Note grün (richtig) oder rot (falsch).
// Still: Die App macht dabei keinen Ton (CLAUDE.md, Regel 2). Den Takt zeigen Vorzähler und Cursor.

import { conductSong } from './conduct.js';
import { createReveal, lineOf } from './reveal.js';
import { meterBeats, songProgram, FLUGELHORN } from './songs.js';
import { inst, instShift } from './settings.js';
import { showAbc } from './concert.js';
import { buildTargets, judgeNote, followLag, averageLag, LEVELS, centsFor } from './judge.js';
import { createBeatMarks, withBeatSpace, beatSpaceMissing, BEAT_PADDING } from './beatmarks.js';
import { putWords } from './lyrics.js';
import { withNoteMarks, smallMarks, HOLES_FONT } from './notemarks.js';
import { createCatcher } from './blitz.js';
import { concertHall } from './orchestra.js';
import { jumpPlan, patchTimer, unrollAbc } from './jumps.js';

const SVGNS = 'http://www.w3.org/2000/svg';

// Darstellung der Noten. responsive 'resize' passt die Noten an die Breite des Bildschirms an.
const RENDER = {
  add_classes: true,
  responsive: 'resize',
  staffwidth: 560,   // kleiner = größere Noten, weil sie auf die Bildschirmbreite gestreckt werden
  paddingtop: 10,
  paddingbottom: 10,
  paddingleft: 10,
  paddingright: 10,
  wrap: { minSpacing: 1.6, maxSpacing: 2.6, preferredMeasuresPerLine: 4 },
  format: { gchordfont: 'Helvetica 15 bold', annotationfont: 'Helvetica 13 bold', vocalfont: 'Helvetica 14' },   // Klavier-Akkorde und Griffe gut lesbar
};

// Mehrere Notensysteme übereinander (Duett, Trio, Begleiten): kleiner zeichnen, damit mehr Zeilen auf den Bildschirm
// passen (seit 0.60.0, Rückmeldung des Nutzers 19.12.2026: beim Mitspielen kam die nächste Doppelzeile zu spät ins Bild).
// 740 statt 560 → Noten etwa ein Viertel kleiner.
const COMPACT_STAFFWIDTH = 740;
const voiceCount = (abc) => new Set((abc.match(/(?:^|\[)V:\s*[^\s\]]+/gm) || []).map((m) => m.replace(/^\[?V:\s*/, ''))).size;

// Gitarren-Tabulatur: sechs Linien = sechs Saiten (oben die hohe e-Saite), Zahl = Bund
const TAB = { instrument: 'guitar', label: '', tuning: ['E,', 'A,', 'D', 'G', 'B', 'e'], highestNote: "c'''" };

// Länge des Auftakts in Vierteln (0 = kein Auftakt): Dauer bis zum ersten Taktstrich, wenn sie kürzer als ein Takt ist.
function pickupQuarters(visual) {
  const m = visual.getMeterFraction();
  const bar = m.num / m.den;
  let sum = 0;
  for (const line of visual.lines) {
    if (!line.staff) continue;
    for (const el of line.staff[0].voices[0]) {
      if (el.el_type === 'bar') return sum > 0 && sum < bar - 1e-6 ? sum * 4 : 0;
      if (el.el_type === 'note') sum += el.duration;
    }
  }
  return 0;
}

// el: Behälter für die Noten. hooks: onGrid({ t0, beatMs, count, countIn } | null) beim Start (Taktraster für
// Einzählen und Metronom; null = aus), onState('play' | 'stop' | 'done'),
// onResult({ total, ok, reasons }) nach dem Ende, wenn zugehört wurde.
// Vorspielen: Klang lokal aus sounds/ (Fluid R3, wie der Standardklang von abcjs, siehe sounds/LIZENZ.txt).
// abcjs spielt Fluid R3 mit dreifacher Lautstärke ab – hier genauso. program 56 = Trompete (General MIDI).
// Flügelhorn (seit 0.85.0): General MIDI hat keins – es nimmt den Platz der gedämpften Trompete, die App nutzt sie nicht.
if (window.ABCJS && ABCJS.synth) ABCJS.synth.instrumentIndexToName[FLUGELHORN] = 'flugelhorn';
export const SYNTH_OPTIONS = { soundFontUrl: './sounds/', soundFontVolumeMultiplier: 3, program: 56, chordsOff: true };

// opts.transpose: Instrument (Trompete in B: -2) – beim Vorspielen klingt jede Note so, wie die echte Trompete sie spielt.
// opts.beatMarks: Zählzeiten unter jedem Takt, die im Takt aufleuchten (js/beatmarks.js, seit 0.17.0).
export function createPlayer(el, song, hooks = {}, opts = {}) {
  const ABCJS = window.ABCJS;
  if (!ABCJS) { el.textContent = 'Die Noten-Bibliothek fehlt (lib/abcjs-basic-min.js).'; return null; }

  // opts.abc: das Lied so, wie es angezeigt wird (z. B. mit klingenden Klavier-Akkorden, js/chords.js)
  // opts.marks: Griffe/Namen unter den Noten ('griff' | 'name' | 'beide', js/notemarks.js, seit 0.21.0)
  // Cello (seit 0.45.0): Bassschlüssel in jede K:-Zeile (die Tonhöhen im ABC bleiben, wie sie sind).
  // Euphonium/Posaune im Bassschlüssel (seit 0.46.0): angezeigt wird klingend, um shift verschoben (showAbc).
  // Intern (Bewertung, Griffe, Antippen) bleibt alles in B-Notation – deshalb rechnet audioSetup() die Tonhöhen zurück.
  // opts.mixed (seit 0.47.0): zwei Instrumente im Duett – das ABC bringt Schlüssel und Klang je Stimme schon mit
  const shift = opts.mixed ? 0 : instShift();
  // opts.words (seit 0.109.0): Liedtext eines eigenen Stücks, eine Silbe je geschriebener Note
  const shown = putWords(opts.mixed ? opts.abc : showAbc(opts.abc || song.abc), opts.words);
  const abc = opts.marks ? withNoteMarks(shown, opts.marks, shift) : shown;
  // Mit Zählzeiten: mehr Platz zwischen den Zeilen; reicht er unter sehr tiefen Tönen nicht, einmal neu zeichnen
  // Gitarre (seit 0.53.0): opts.tab = Tabulatur unter den Noten (abcjs zeichnet sie selbst; notierte Tonhöhen,
  // Standardstimmung). Die Tab-Zeile hat keine eigenen Töne – Bewertung, Cursor und Antippen bleiben bei den Noten.
  // abcjs 6.7.3 verliert die Tabulatur, wenn es selbst umbricht (wrap) – dann gelten die Zeilen aus dem ABC.
  const base = voiceCount(abc) >= 2 ? { ...RENDER, staffwidth: COMPACT_STAFFWIDTH } : RENDER;
  const { wrap, ...noWrap } = base;
  const render = { ...(opts.tab ? { ...noWrap, tablature: [TAB] } : base) };
  if (opts.chordFont) render.format = { ...RENDER.format, gchordfont: opts.chordFont };   // Klavier begleiten (seit 0.86.0): große Akkorde
  if (smallMarks(opts.marks)) render.format = { ...(render.format || RENDER.format), annotationfont: HOLES_FONT };   // Blockflöte (seit 0.71.0)
  let drawnAbc = abc;   // genau der gezeichnete Text (Zeichen-Stellen für die Sprünge)
  const draw = (extra) => { drawnAbc = withBeatSpace(abc, extra); return ABCJS.renderAbc(el, drawnAbc, { ...render, paddingbottom: BEAT_PADDING })[0]; };
  let visual;
  if (opts.beatMarks) {
    visual = draw(0);
    let miss = beatSpaceMissing(el.querySelector('svg'));
    if (miss > 0) visual = draw(miss);
    // Hohe Beschriftung (Blockflöte, seit 0.71.0): abcjs rückt die Zeilen schon selbst auseinander, der Zuschlag wirkt
    // erst, wenn er größer ist als das – deshalb schrittweise mehr, bis es passt (seit 0.92.0 für alle: Liedtext, Namen + Griffe)
    for (let extra = miss, k = 0; voiceCount(abc) < 2 && miss > 0 && k < 12; k++) {
      miss = beatSpaceMissing(el.querySelector('svg'));
      if (miss > 0) visual = draw(extra += Math.max(miss, 12));
    }
  } else visual = ABCJS.renderAbc(el, abc, render)[0];
  // Sprungmarken (seit 0.64.0, js/jumps.js): abcjs springt bei D.C./D.S. nicht. Cursor, Bewertung und Zählzeiten
  // laufen deshalb nach einem umsortierten Zeitplan (timing()), Vorspielen nach einer ausgeschriebenen Fassung.
  let jplan = null;
  try { jplan = jumpPlan(drawnAbc); } catch (e) { jplan = null; }
  const timing = (tc) => (jplan ? patchTimer(tc, jplan) : tc);
  let unrolled = null;
  const playVisual = () => {
    // Marcato kennt abcjs beim Abspielen nicht: klingt als Akzent und kurz (seit 0.109.0)
    const strong = /!marcato!/.test(drawnAbc);
    if (!jplan && !strong) return visual;
    if (!unrolled) unrolled = ABCJS.renderAbc('*', unrollAbc(drawnAbc.replace(/\.?((?:![^!\n]*!)*)!marcato!/g, '.$1!accent!')))[0];
    return unrolled;
  };
  // nur Berechnung: liefert die Tonhöhen (midiPitches) für die Bewertung, spielt nichts ab.
  // chordsOff: Akkorde dürfen nicht als Töne in die Bewertung rutschen.
  // shift: angezeigte (klingende) Tonhöhen zurück in B-Notation, wie sie das Mikrofon liefert (transpose -14)
  function audioSetup() {
    visual.setUpAudio({ chordsOff: true });
    if (shift) visual.lines.forEach((l) => (l.staff || []).forEach((st) => st.voices.forEach((v) => v.forEach((e) => {
      if (e.midiPitches) e.midiPitches.forEach((p) => { p.pitch -= shift; });
    }))));
  }
  audioSetup();
  const svg = el.querySelector('svg');

  // Noten zum Antippen (js/notehelp.js): Stammton (abcjs-Stufe, 0 = c'), notierte Tonhöhe und SVG-Gruppen.
  // Jetzt sammeln – synth.init beim Vorspielen verschiebt midiPitches später um die Transposition.
  // Übergebundene Noten haben keine eigenen midiPitches: Tonhöhe der Note davor auf derselben Linie.
  // Dazu, woher ein Vorzeichen kommt: written = direkt vor der Note ('sharp', 'flat', 'natural' …),
  // keyAcc = Vorzeichen der Tonart für diesen Stammton (+1 ♯, -1 ♭, 0), tie = Ende eines Haltebogens.
  const tapNotes = [];
  const tiedFrom = new Map();
  const LETTERS = 'cdefgab';
  let noteIdx = 0;   // Zähler wie in js/loop.js: jede Note und Pause der ersten Stimme (für „Stelle üben“)
  visual.lines.forEach((line) => (line.staff || []).forEach((st, si) => st.voices.forEach((voice, vi) => {
    let key = st.key;
    voice.forEach((e) => {
      if (e.el_type === 'keySignature') key = e;   // Tonartwechsel mitten in der Zeile
      const idx = si === 0 && vi === 0 && e.el_type === 'note' ? noteIdx++ : null;
      if (e.el_type !== 'note' || e.rest || !e.pitches || !e.pitches.length || !e.abselem) return;
      const p = e.pitches[0];
      const step = p.pitch;
      const midi = e.midiPitches && e.midiPitches.length ? e.midiPitches[0].pitch : tiedFrom.get(step);
      if (midi === undefined) return;
      tiedFrom.set(step, midi);
      const letter = LETTERS[((step % 7) + 7) % 7];
      const ka = ((key && key.accidentals) || []).find((a) => a.note.toLowerCase() === letter);
      const keyAcc = !ka ? 0 : ka.acc === 'sharp' ? 1 : ka.acc === 'flat' ? -1 : 0;
      // midi = B-Notation (Griff, Klang), shown = angezeigte Tonhöhe (Name mit Vorzeichen)
      tapNotes.push({ step, midi, shown: midi + shift, written: p.accidental || null, keyAcc, tie: !!p.endTie, els: e.abselem.elemset || [], idx });
    });
  })));
  // Note unter dem Finger (Bildschirm-Koordinaten); nimmt die nächste bis maxDist Pixel Abstand – Finger sind breit
  function noteAt(x, y, maxDist = 30) {
    let best = null, bestD = Infinity, bestC = Infinity;
    tapNotes.forEach((n) => n.els.forEach((g) => {
      const r = g.getBoundingClientRect();
      if (!r.width && !r.height) return;
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      const c = Math.hypot((r.left + r.right) / 2 - x, (r.top + r.bottom) / 2 - y);
      if (d < bestD || (d === bestD && c < bestC)) { best = n; bestD = d; bestC = c; }
    }));
    return best && bestD <= maxDist ? best : null;
  }
  const beats = meterBeats(abc);
  const pickup = pickupQuarters(visual);
  const meter = visual.getMeterFraction();
  const elemAt = (e) => visual.getElementFromChar(e.startChar);
  const targetOpts = {
    measureWholes: meter.num / meter.den,
    isTieEnd: (e) => { const a = elemAt(e); return !!(a && a.pitches && a.pitches.some((p) => p.endTie)); },
    isShort: (e) => { const a = elemAt(e); return !!(a && a.decoration && a.decoration.some((d) => d === 'staccato' || d === 'marcato')); },   // seit 0.109.0
    durationWholes: (e) => { const a = elemAt(e); return a ? a.duration : 0; },
  };

  // Cursor: ein halbdurchsichtiger Balken hinter den Noten, damit sie lesbar bleiben
  const cursor = document.createElementNS(SVGNS, 'rect');
  cursor.setAttribute('class', 'nf-cursor');
  cursor.setAttribute('rx', '6');
  cursor.setAttribute('width', '22');
  cursor.style.display = 'none';
  svg.insertBefore(cursor, svg.firstChild);

  // Zählzeiten unter den Takten; leuchten beim Spielen und Vorspielen im Takt (Position aus der Uhr, wie das Metronom)
  const beatMarks = opts.beatMarks ? createBeatMarks(svg, visual, beats, timing) : null;
  let beatRaf = 0;
  const stopBeats = () => { cancelAnimationFrame(beatRaf); beatRaf = 0; if (beatMarks) beatMarks.clear(); };
  const runBeats = (musicAt, beatMs, flex) => {
    if (!beatMarks) return;
    const frame = () => { const t = performance.now() - musicAt; beatMarks.show(flex ? flex.beatOf(t) : t / beatMs); beatRaf = requestAnimationFrame(frame); };
    beatRaf = requestAnimationFrame(frame);
  };

  let timer = null;
  let countTimeout = null;
  let state = 'stop';
  let lastTop = null;
  let aheadTimer = null, aheadMs = 0, leftTop = null;   // früher scrollen (followAhead)
  let run = null;   // Zuhören in diesem Durchgang: { listener, level, latency, targets, frames, next, results, musicStart, unsub }
  let demo = null;  // Vorspielen in diesem Durchgang: abcjs-Synth, der zu musicAt startet
  let ringing = null;   // Hall des letzten Durchgangs, klingt noch aus
  let accomp = false;   // Mitspielen (seit 0.39.0): Die App spielt die andere Stimme, das Kind spielt dazu – ohne Bewertung
  let phones = false;   // Kopfhörer-Modus (seit 0.56.0): Die App spielt in den Kopfhörer UND hört zu
  let wait = null;  // Warte-Modus (seit 0.22.0): { listener, targets, idx, catcher, unsub, results, timers }
  let audioCtx = null;

  // mode: 'play' (Kind spielt) oder 'demo' (App spielt vor)
  const setState = (s) => { state = s; if (hooks.onState) hooks.onState(s, mode); };
  let mode = 'play';

  // Vorspielen vorbereiten: Klänge laden und das Lied im gewählten Tempo vorrechnen (dauert beim ersten Mal kurz).
  // Muss nach einem Fingertipp laufen – Safari erlaubt Ton nur dann.
  // extra.voicesOff: Stimmen (Nummern ab 0), die nicht klingen – beim Mitspielen die eigene Stimme (seit 0.39.0).
  // Zweistimmige Stücke bringen ihren Klang je Stimme selbst mit (%%MIDI program, js/duets.js).
  // Kopfhörer-Modus (seit 0.56.0): extra.visualObj = anderes (unsichtbares) Notenbild, z. B. die anderen Duett-Stimmen,
  // extra.midiTranspose = Verschiebung dafür, extra.volume = Lautstärke-Faktor (1 = wie beim Vorspielen).
  async function prepareDemo(percent, extra = {}) {
    if (!ABCJS.synth || !ABCJS.synth.supportsAudio()) throw new Error('kein-audio');
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx) audioCtx = new AC();
    // Nach einem Anruf o. Ä. ist der Ton-Kanal „interrupted“ und resume() antwortet manchmal nie: höchstens 4 s warten (seit 0.79.1)
    if (audioCtx.state !== 'running') {
      await Promise.race([audioCtx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
      if (audioCtx.state !== 'running') { audioCtx.close().catch(() => {}); audioCtx = null; throw new Error('kein-ton'); }
    }
    const beatMs = 60000 / (song.qpm * percent / 100 / beats.len);
    const synth = new ABCJS.synth.CreateSynth();
    await synth.init({
      visualObj: extra.visualObj || playVisual(), audioContext: audioCtx,
      millisecondsPerMeasure: beatMs * beats.count,
      // Klingend angezeigte Noten (Euphonium) brauchen keine Verschiebung mehr: transpose -14, shift -14 → 0
      options: { ...SYNTH_OPTIONS, program: songProgram(inst().program, song.id),   // Posaune: 57 (seit 0.38.0)
        midiTranspose: extra.midiTranspose != null ? extra.midiTranspose : opts.mixed ? 0 : (opts.transpose || 0) - shift,
        ...(extra.volume != null ? { soundFontVolumeMultiplier: SYNTH_OPTIONS.soundFontVolumeMultiplier * extra.volume } : {}),
        ...(extra.voicesOff ? { voicesOff: extra.voicesOff } : {}),
        ...(extra.pan ? { pan: extra.pan } : {}),   // Orchester (seit 0.75.0): Instrumente links und rechts verteilt
        // Gitarre begleiten (seit 0.55.0): beim Vorspielen die Akkorde mitspielen (Klang aus %%MIDI chordprog im ABC)
        ...(extra.chords ? { chordsOff: false } : {}) },
    });
    await synth.prime();
    // Orchester (seit 0.75.0): Konzertsaal-Hall einrechnen; tail = darf nach dem letzten Ton ausklingen
    if (extra.hall && synth.audioBuffers[0]) { synth.audioBuffers = [await concertHall(synth.audioBuffers[0])]; synth.tail = true; }
    return synth;
  }

  function onEvent(ev) {
    if (!ev) { endOfMusic(); return; }
    cursor.setAttribute('width', '22');
    cursor.setAttribute('x', String(ev.left - 6));
    cursor.setAttribute('y', String(ev.top - 4));
    cursor.setAttribute('height', String(ev.height + 8));
    cursor.style.display = '';
    // leftTop: Zeile, die followAhead schon verlassen hat – ihre letzten Noten holen das Blatt nicht zurück
    if (ev.top === lastTop) leftTop = null;
    else if (ev.top !== leftTop) { lastTop = ev.top; leftTop = null; followLine(ev.top, ev.height); }
    followAhead(ev);
  }

  // Einen Schlag vor dem Zeilenwechsel schon zur nächsten Zeile scrollen (seit 0.60.0, Wunsch des Nutzers 19.12.2026):
  // Wer vorausliest, braucht die nächste Zeile, bevor der Ball dort ist – bisher wurde erst auf ihrer ersten Note
  // gescrollt. Kommt der Ball dann an, steht die Zeile schon da (lastTop), es wird nicht noch einmal gescrollt.
  function followAhead(ev) {
    clearTimeout(aheadTimer);
    aheadTimer = null;
    if (!timer || ev.milliseconds == null) return;
    const next = timer.noteTimings.find((e) => e.type === 'event' && e.milliseconds > ev.milliseconds && e.top != null
      && (e.line != null && ev.line != null ? e.line !== ev.line : e.top !== ev.top));
    if (!next) return;
    const go = () => { aheadTimer = null; if (next.top !== lastTop) { leftTop = ev.top; lastTop = next.top; followLine(next.top, next.height); } };
    const wait = next.milliseconds - ev.milliseconds - aheadMs;
    if (wait <= 0) go(); else aheadTimer = setTimeout(go, wait);
  }

  // Neue Notenzeile: mitscrollen, sodass die Zeile in der Mitte des freien Bereichs steht (seit 0.31.0, Wunsch des
  // Nutzers; vorher erst am Rand, dann ins obere Drittel). Frei = unter der Metronom-Leiste (klebt oben, sobald
  // gescrollt wird) und über der Tipp-Fläche. Damit auch die letzte Zeile in die Mitte kann, bekommt die Seite
  // beim Spielen unten Platz (body.nf-follow).
  function followLine(top, height) {
    if (opts.follow === false) return;   // Noten nicht zu sehen (Klavier begleiten, nur Akkorde)
    document.body.classList.add('nf-follow');
    const box = svg.getBoundingClientRect();
    const vb = svg.viewBox && svg.viewBox.baseVal;
    const scale = vb && vb.width ? box.width / vb.width : 1;
    const lineTop = box.top + top * scale;
    const lineH = height * scale;
    const metro = document.querySelector('.metro:not([hidden])');
    const pad = document.querySelector('.tap-pad:not([hidden])');
    const bar = document.querySelector('body.nf-playing .song-top');   // Übe-Seite (seit 0.82.0): Stopp und Metronom in einer festen Leiste
    const upper = bar ? bar.offsetHeight : metro ? metro.offsetHeight : 0;
    const lower = pad ? Math.min(window.innerHeight, pad.getBoundingClientRect().top) : window.innerHeight;
    const free = Math.max(lower - upper, lineH);
    // Zeile höher als der freie Bereich: oben bündig, sonst mittig
    const want = lineH >= free - 16 ? upper + 8 : upper + (free - lineH) / 2;
    const dy = lineTop - want;
    if (Math.abs(dy) > 4) window.scrollTo({ top: window.scrollY + dy, behavior: 'smooth' });
  }
  // Erste Zeile schon beim Einzählen in die Mitte holen
  function followFirst(timings) {
    const ev = timings.find((e) => e.type === 'event' && e.top != null && e.height);
    if (ev) { lastTop = ev.top; followLine(ev.top, ev.height); }
  }

  // ---------- Bewertung ----------
  const reveal = createReveal(opts.colors || 'sofort');   // Farbe gleich, nach der Zeile oder am Ende (js/reveal.js)
  const clearMarks = () => svg.querySelectorAll('.nf-ok, .nf-bad, .nf-near').forEach((n) => n.classList.remove('nf-ok', 'nf-bad', 'nf-near'));

  // Zeitpunkt eines Messpunkts auf der Zeitachse der Noten (ms ab Musikbeginn, Mikrofon-Verzögerung abgezogen)
  const scoreTime = (t) => t - run.latency - run.musicStart;

  function evaluate(i) {
    const orig = run.targets[i];
    const L = LEVELS[run.level];
    // Mitlaufend („locker“): die Note um den Abstand verschoben bewerten, den das Kind gerade hinter dem Ball liegt
    const lag = L.follow ? run.lag : 0;
    const tg = lag ? { ...orig, start: orig.start + lag, end: orig.end + lag, prevStart: orig.prevStart == null ? null : orig.prevStart + lag } : orig;
    const lo = tg.start - L.onsetMs - 60, hi = tg.end + L.onsetMs + 60;
    const frames = [];
    for (const f of run.frames) {
      const t = scoreTime(f.t);
      if (t >= lo - 300 && t <= hi) frames.push(f.pressAt == null ? { t, midi: f.midi, rms: f.rms } : { t, midi: f.midi, rms: f.rms, pressAt: scoreTime(f.pressAt) });
    }
    const r = judgeNote(tg, frames, run.level);
    r.lag = lag;
    run.results[i] = r;
    // Abstand Einsatz − Notenbeginn nach der Uhr merken (für das Mitlaufen und den Hinweis im Ergebnis)
    if (orig.midi != null && r.onset != null) {
      run.offsets.push(r.onset - orig.start);
      if (L.follow) run.lag = followLag(run.offsets, run.lag);
    }
    // grün = richtig, gelbgrün = fast richtig (seit 0.62.0), rot = daneben
    reveal.add(lineOf(orig.elements[0]), () => orig.elements.forEach((n) => n.classList.add(r.ok ? 'nf-ok' : r.near ? 'nf-near' : 'nf-bad')));
  }

  function evaluateDue(final) {
    if (!run || run.musicStart == null) return;
    const now = scoreTime(performance.now());
    const L = LEVELS[run.level];
    while (run.next < run.targets.length && (final || now > run.targets[run.next].end + (L.follow ? run.lag : 0) + L.onsetMs + 40)) evaluate(run.next++);
  }

  function endOfMusic() {
    cursor.style.display = 'none';
    stopBeats();
    // Ton ausklingen lassen; Mitspielen endet wie ein Durchgang („Geschafft“), Vorspielen nur mit Stopp
    if (demo && !run) { const s = demo, acc = accomp; setTimeout(() => { if (demo === s) { stopTimer(false, true); setState(acc ? 'done' : 'stop'); } }, 600); return; }
    if (!run) { stopTimer(); setState('done'); return; }
    // noch kurz weiter zuhören, damit die letzte Note fertig bewertet werden kann
    const L = LEVELS[run.level];
    setTimeout(() => {
      if (!run) return;
      evaluateDue(true);
      reveal.flush();
      const results = run.results.filter(Boolean);
      const notes = run.targets.map((t, i) => ({ t, r: run.results[i] })).filter((x) => x.r && x.t.midi != null);
      const reasons = {};
      run.results.forEach((r) => { if (r && !r.ok && !r.near) reasons[r.reason] = (reasons[r.reason] || 0) + 1; });
      // lagMs: wie weit das Kind im Schnitt hinter dem Ball lag (Median, ms; negativ = davor; null = zu wenig gehört)
      // ok = gezählte Noten: richtige + fast richtige × L.near (locker ganz, normal/streng halb – seit 0.62.0, kann .5 sein);
      // okStrict = nur die grünen, near = Anzahl fast richtiger, nearWeight = wie sie zählen
      const strict = notes.filter((x) => x.r.ok).length, near = notes.filter((x) => !x.r.ok && x.r.near).length;
      const w = L.near == null ? 0 : L.near;
      const summary = { total: notes.length, ok: strict + near * w, okStrict: strict, near, nearWeight: w, all: results.length, allOk: results.filter((r) => r.ok).length, reasons, lagMs: averageLag(run.offsets), follow: !!L.follow };
      // Messdaten zur Fehlersuche (z. B. Hall im Zimmer): was das Mikrofon wann gehört hat und wie jede Note bewertet wurde.
      // Zeiten in ms ab Musikbeginn, Verzögerung schon abgezogen; Tonhöhe notiert (MIDI, 60 = c').
      const r2 = (x, n) => (x == null ? null : Math.round(x * n) / n);
      summary.diag = {
        app: 'notenfink', type: 'messdaten', song: song.id, level: run.level, cents: centsFor(run.level), latencyMs: run.latency,
        gate: r2(run.listener.gate, 10000), tempo: run.percent, lagMs: summary.lagMs,
        notes: run.targets.map((t, i) => {
          const r = run.results[i];
          return { start: Math.round(t.start), end: Math.round(t.end), midi: t.midi, ok: r ? r.ok : null, ...(r && r.near ? { near: true } : {}), reason: r ? r.reason : null,
            onset: r && r.onset != null ? Math.round(r.onset) : null, lag: r ? Math.round(r.lag || 0) : null };
        }),
        frames: run.frames.map((f) => [Math.round(scoreTime(f.t)), r2(f.midi, 100), r2(f.rms, 10000)]),
      };
      stopTimer(true, true);
      setState('done');
      if (hooks.onResult) hooks.onResult(summary);
    }, run.latency + (L.follow ? run.lag : 0) + L.onsetMs + 120);
  }

  // ring: am Ende des Stücks – ein Klang mit Hall darf ausklingen, bis etwas Neues startet
  function stopTimer(keepMarks, ring) {
    if (ringing) { try { ringing.stop(); } catch (e) { /* schon aus */ } ringing = null; }
    clearTimeout(countTimeout);
    countTimeout = null;
    if (timer) { timer.stop(); timer = null; }
    if (run) { if (run.unsub) run.unsub(); if (run.listener.sim) run.listener.sim.cancel(); run = null; }
    if (demo && ring && demo.tail) { ringing = demo; demo = null; }
    if (demo) { try { demo.stop(); } catch (e) { /* schon aus */ } demo = null; }
    if (wait) { wait.unsub(); wait.timers.forEach(clearTimeout); if (wait.listener.sim) wait.listener.sim.cancel(); wait = null; }
    cursor.style.display = 'none';
    stopBeats();
    lastTop = null;
    leftTop = null;
    clearTimeout(aheadTimer);
    aheadTimer = null;
    reveal.clear();
    if (!keepMarks) clearMarks();
    if (hooks.onGrid) hooks.onGrid(null);   // Metronom aus
  }

  // Startet mit einem stillen Vorzähler (ein Takt), danach läuft der Cursor.
  // Hat das Lied einen Auftakt, beginnt er noch im Vorzähl-Takt – wie beim echten Einzählen.
  // percent: Tempo in Prozent vom Zieltempo des Lieds.
  // listen: null (nicht zuhören) oder { listener, level, latencyMs, simErrors }
  // synth: zum Vorspielen (aus prepareDemo) – dann wird nicht zugehört und nichts gefärbt
  // phonesOn (seit 0.56.0): Kopfhörer-Modus – synth klingt im Kopfhörer, trotzdem wird zugehört und bewertet
  // conduct (seit 0.103.0): 'ruhig' | 'lebendig' = Ein Dirigent gibt das Tempo vor (js/conduct.js), nur ohne Klang der App
  function start(percent, listen, synth, withKid, phonesOn, conduct) {
    stopTimer();
    accomp = !!(synth && withKid);
    phones = !!(synth && phonesOn);
    mode = synth && !accomp ? 'demo' : 'play';
    if (synth) { demo = synth; if (!phones) listen = null; }
    // song.qpm zählt Viertel. abcjs zählt in Schlägen der Taktart (6/8: punktierte Viertel, 2/2: Halbe).
    const bpm = song.qpm * percent / 100 / beats.len;
    const beatMs = 60000 / bpm;
    const quarterMs = beatMs / beats.len;
    aheadMs = beatMs;   // so viel früher zur nächsten Zeile scrollen
    // Tonhöhen für die Bewertung immer frisch aus den Noten rechnen: Das Vorspielen (synth.init mit midiTranspose)
    // schreibt seine Verschiebung in die Noten hinein – danach stand jede erwartete Note einen Ganzton zu tief
    // (Fehler von 0.4.0 bis 0.13.0, gefunden mit Messdaten am 03.12.2026).
    if (!synth || phones) audioSetup();
    // abcjs zählt das Tempo in seinem eigenen Schlag (beats.tick) – bei 3/8 eine punktierte Viertel statt einer Achtel
    const qpm = song.qpm * percent / 100 / (beats.tick || beats.len);
    timer = new ABCJS.TimingCallbacks(visual, { qpm, eventCallback: onEvent });
    // abcjs 6.7.3 schneidet qpm auf eine ganze Zahl ab (parseInt: 43,35 → 43). Cursor und Bewertung liefen dadurch
    // langsamer als Ball und Begleitung (Stille Nacht bei 85 %: am Ende 1,6 s, bis 0.73.1). Deshalb das genaue Tempo
    // einsetzen und den Zeitplan neu rechnen lassen – vor timing(), das ihn für Sprünge umsortiert.
    timer.qpm = qpm;
    timer.replaceTarget(visual);
    timer = timing(timer);
    let flex = null;
    if (conduct && !synth) {
      const plain = buildTargets(timer.noteTimings, targetOpts);
      flex = conductSong({ count: beats.count, beatMs, lead: beats.count - pickup * quarterMs / beatMs, mode: conduct,
        notes: plain.filter((x) => x.midi != null), endMs: plain.length ? plain[plain.length - 1].end : 0 });
      // Ereignisse auf die Zeiten des Dirigenten legen; die Länge der letzten Note rechnet buildTargets aus millisecondsPerMeasure
      const evs = timer.noteTimings.filter((e) => e.type === 'event'), lastEv = evs[evs.length - 1], lastEnd = plain.length ? plain[plain.length - 1].end : 0;
      timer.noteTimings = timer.noteTimings.map((e) => {
        const ms = flex.at(e.milliseconds);
        const stretch = e === lastEv && lastEnd > e.milliseconds ? (flex.at(lastEnd) - ms) / (lastEnd - e.milliseconds) : 1;
        return { ...e, milliseconds: ms, ...(e.millisecondsPerMeasure ? { millisecondsPerMeasure: e.millisecondsPerMeasure * stretch } : {}) };
      });
      timer.lastMoment = timer.noteTimings[timer.noteTimings.length - 1].milliseconds;
    }
    setState('play');

    // Zeitplan am Startzeitpunkt ausrichten, damit sich kleine Verzögerungen nicht aufsummieren
    const t0 = performance.now();
    const musicAt = t0 + beats.count * beatMs - pickup * quarterMs;

    if (listen && listen.listener) {
      run = {
        listener: listen.listener, level: LEVELS[listen.level] ? listen.level : 'locker', latency: listen.latencyMs || 0,
        targets: buildTargets(timer.noteTimings, targetOpts).map((t) => (song.pizz ? Object.assign(t, { pizz: true }) : t)),
        frames: [], next: 0, results: [], musicStart: null, percent,
        lag: 0, offsets: [],   // mitlaufende Bewertung („locker“): Abstand hinter dem Ball
      };
      const r = run;
      // Rhythmus tippen (js/tap.js, seit 0.27.0): Der Finger „spielt“ den Ton der Note, die am nächsten liegt
      if (r.listener.tap) {
        const pitched = r.targets.filter((t) => t.midi != null);
        r.listener.pitchAt = (t) => {
          const st = t - musicAt;
          let best = null, bd = Infinity;
          pitched.forEach((tg) => { const d = Math.abs(st - tg.start); if (d < bd) { bd = d; best = tg; } });
          return best ? best.midi : null;
        };
      }
      r.unsub = r.listener.onFrame((f) => { r.frames.push(f); evaluateDue(false); });
      // Raumgeräusch während der ersten Vorzähl-Schläge messen (da spielt noch niemand).
      // Kurz nach jedem Schlag nicht messen: Dort kann der Klick beim Einzählen klingen (seit 0.16.0).
      const skip = Math.min(beatMs * 0.6, 180 + r.latency);
      const nearBeat = (t) => (((t - t0) % beatMs) + beatMs) % beatMs < skip;
      setTimeout(() => {
        if (run !== r) return;
        const quiet = r.frames.filter((f) => f.t < t0 + beatMs * Math.max(1, beats.count - 1) - 50 && !nearBeat(f.t)).map((f) => f.rms).sort((a, b) => a - b);
        if (quiet.length > 5) r.listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      }, Math.max(0, beatMs * Math.max(1, beats.count - 1) - 40));
      if (r.listener.sim) r.listener.sim.play(simPlan(r.targets, musicAt, listen.simErrors));
    }

    // Taktraster für Einzählen und Metronom: Schlag n liegt bei t0 + n × beatMs, die Eins von Takt 1 bei n = count.
    // musicAt = erster Ton (bei Auftakt noch im Zähl-Takt) – bis dahin darf beim Einzählen geklickt werden.
    // endAt (seit 0.56.0): Ende der Musik – bis dahin klickt der Kopfhörer-Modus durch
    const all = buildTargets(timer.noteTimings, targetOpts);
    const endAt = musicAt + (all.length ? all[all.length - 1].end : 0);
    if (hooks.onGrid) hooks.onGrid({ t0, beatMs, count: beats.count, countIn: beats.count, musicAt, endAt, ...(flex ? { beats: flex.beats } : {}) });
    runBeats(musicAt, beatMs, flex);
    followFirst(timer.noteTimings);

    // Musik (Cursor, Bewertung) genau zu musicAt starten; setTimeout kommt manchmal etwas früh → nachfassen
    // Kopfhörer: Der Ton kommt um die Ausgabe-Verzögerung später an – so viel früher starten, damit er zum Ball passt
    const lead = phones && audioCtx ? Math.min(150, ((audioCtx.outputLatency || 0) + (audioCtx.baseLatency || 0)) * 1000) : 0;
    let demoGone = false;
    const go = () => {
      if (state !== 'play') return;
      const now = performance.now();
      if (demo && !demoGone && musicAt - lead - now <= 1) { demoGone = true; demo.start(); }
      const wait = musicAt - now;
      if (wait > 1) { countTimeout = setTimeout(go, demoGone || !demo ? wait : Math.max(1, wait - lead)); return; }
      if (run) run.musicStart = performance.now();
      if (demo && !demoGone) { demoGone = true; demo.start(); }
      timer.start();
    };
    go();
  }

  // mehrere Klänge gemeinsam starten und anhalten
  const together = (parts) => ({ tail: parts.some((p) => p.tail), start() { parts.forEach((p) => p.start()); }, stop() { parts.forEach((p) => { try { p.stop(); } catch (e) { /* schon aus */ } }); } });

  // Vorspielen: erst Klänge laden, dann wie beim Üben einzählen und mit Cursor und Metronom abspielen
  // extra: { voicesOff, accomp } – accomp = Mitspielen: zählt als Durchgang des Kindes (Zustand 'play', am Ende 'done')
  async function startDemo(percent, extra = {}) {
    stopTimer();
    mode = extra.accomp ? 'play' : 'demo';
    setState('loading');
    let synth;
    // extra.abc + extra.own (seit 0.75.0): Orchester (nicht angezeigt) und dazu deutlich hörbar die angezeigte Melodie
    try {
      synth = extra.abc ? together([await prepareDemo(percent, { ...extra, visualObj: ABCJS.renderAbc('*', extra.abc)[0] }), await prepareDemo(percent, { volume: extra.own, hall: extra.hall })])
        : await prepareDemo(percent, extra);
    } catch (e) { setState('stop'); throw e; }
    if (state !== 'loading') return;   // inzwischen abgebrochen
    start(percent, null, synth, !!extra.accomp);
  }

  // Kopfhörer-Modus (seit 0.56.0): Begleitung in den Kopfhörer und gleichzeitig zuhören wie bei „Los“.
  // listen: wie bei start(); plan: { abc (Begleitung, ABC wie im Lied – nicht angezeigt), voicesOff, midiTranspose,
  //   volume (0–1), own (eigene Stimme leise dazu: Lautstärke-Faktor oder 0), pan (Verteilung links/rechts) }
  // listen = null (Orchester über den Lautsprecher, seit 0.75.0): spielt genauso, hört aber nicht zu
  async function startPhones(percent, listen, plan) {
    stopTimer();
    mode = 'play';
    setState('loading');
    const parts = [];
    try {
      if (plan.abc) {
        const other = ABCJS.renderAbc('*', plan.abc)[0];
        parts.push(await prepareDemo(percent, { visualObj: other, midiTranspose: plan.midiTranspose, volume: plan.volume, ...(plan.pan ? { pan: plan.pan } : {}), hall: plan.hall,
          ...(plan.voicesOff ? { voicesOff: plan.voicesOff } : {}), ...(plan.chords ? { chords: true } : {}) }));
      }
      if (plan.own) parts.push(await prepareDemo(percent, { volume: plan.own }));
    } catch (e) { setState('stop'); throw e; }
    if (state !== 'loading') return;   // inzwischen abgebrochen
    if (!parts.length) { start(percent, listen); return; }
    start(percent, listen, together(parts), true, true);
  }

  // ---------- Warte-Modus (seit 0.22.0, aus der Marktrecherche: Tomplay/flowkey) ----------
  // Der Cursor bleibt auf jeder Note stehen, bis der richtige Ton kommt – ohne Uhr, ohne Metronom.
  // Pausen werden übersprungen. Gezählt wird, welche Noten gleich beim ersten Versuch stimmten.
  // listen: { listener, simErrors, cents (Tonhöhen-Toleranz, seit 0.71.1) }. hooks.onWait({ idx, total, wrong }) meldet den Stand (wrong = falscher Ton, MIDI).
  function startWait(listen) {
    stopTimer();
    mode = 'wait';
    audioSetup();
    const tc = timing(new ABCJS.TimingCallbacks(visual, { qpm: 60 }));
    const evOf = new Map();
    tc.noteTimings.forEach((e) => { if (e.type === 'event') (e.elements || []).flat().forEach((g) => evOf.set(g, e)); });
    const targets = buildTargets(tc.noteTimings, targetOpts).filter((t) => t.midi != null && t.elements.length);
    if (!targets.length) return;
    const w = { listener: listen.listener, targets, idx: -1, catcher: null, results: [], timers: [], wrong: false, sim: listen.simErrors };
    wait = w;
    setState('play');
    const later = (fn, ms) => w.timers.push(setTimeout(() => { if (wait === w) fn(); }, ms));
    const report = (wrong) => { if (hooks.onWait) hooks.onWait({ idx: w.idx, total: targets.length, wrong: wrong == null ? null : wrong }); };
    function show() {
      const t = targets[w.idx];
      const ev = evOf.get(t.elements[0]);
      const b = t.elements[0].getBBox();
      cursor.setAttribute('x', String(b.x - 6));
      cursor.setAttribute('width', String(Math.max(22, b.width + 12)));
      cursor.setAttribute('y', String((ev ? ev.top : b.y) - 4));
      cursor.setAttribute('height', String((ev ? ev.height : b.height) + 8));
      cursor.style.display = '';
      const top = ev ? ev.top : b.y;
      if (top !== lastTop) { lastTop = top; followLine(top, ev ? ev.height : b.height); }
    }
    function next() {
      const prev = w.idx >= 0 ? targets[w.idx].midi : null;
      w.idx++;
      if (w.idx >= targets.length) { finishWait(); return; }
      w.catcher = createCatcher(targets[w.idx].midi, prev, listen.cents);
      w.wrong = false;
      show();
      report(null);
      if (w.listener.sim) {
        const now = performance.now(), m = targets[w.idx].midi;
        const plan = w.sim && w.idx % 5 === 3 ? [{ at: now + 400, dur: 350, midi: m + 1 }, { at: now + 1000, dur: 500, midi: m }]
          : [{ at: now + 350, dur: 450, midi: m }];
        w.listener.sim.play(plan);
      }
    }
    function finishWait() {
      const ok = w.results.filter(Boolean).length, total = w.results.length;
      cursor.style.display = 'none';
      const res = { total, ok, all: total, allOk: ok, reasons: total - ok ? { 'erst-falsch': total - ok } : {}, lagMs: null, follow: false, wait: true };
      stopTimer(true);
      setState('done');
      if (hooks.onResult) hooks.onResult(res);
    }
    w.skip = () => { if (!w.catcher) return; w.catcher = null; w.results.push(false); next(); };
    // kurz still sein lassen und das Raumgeräusch messen, dann geht es los
    const quiet = [];
    const offQuiet = w.listener.onFrame((f) => quiet.push(f.rms));
    w.unsub = () => offQuiet();
    if (hooks.onGrid) hooks.onGrid(null);
    later(() => {
      offQuiet();
      quiet.sort((a, b) => a - b);
      if (quiet.length > 5) w.listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      w.unsub = w.listener.onFrame((f) => {
        if (!w.catcher) return;
        const r = w.catcher(f, w.listener.gate);
        if (!r) return;
        const t = targets[w.idx];
        if (r.hit) {
          w.catcher = null;
          w.results.push(!w.wrong);
          t.elements.forEach((g) => { g.classList.remove('nf-bad'); g.classList.add('nf-ok'); });
          later(next, 120);
        } else {
          w.wrong = true;
          t.elements.forEach((g) => g.classList.add('nf-bad'));
          report(r.midi);
        }
      });
      next();
    }, 600);
  }
  // Warte-Modus: aktuelle Note auslassen (z. B. wenn das Mikrofon sie nicht erkennt) – zählt als nicht getroffen
  function skipWait() { if (wait && wait.skip) wait.skip(); }

  // Beim Verlassen der Ansicht: alles anhalten und den Ton-Kanal schließen
  function destroy() {
    stopTimer();
    document.body.classList.remove('nf-follow');
    if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
  }

  function stop() {
    stopTimer();
    setState('stop');
  }

  return { start, startDemo, startPhones, startWait, skipWait, stop, destroy, noteAt, get state() { return state; }, get mode() { return mode; }, beats };
}

// Simulation zum Testen: spielt die Noten genau nach Plan. simErrors = true baut absichtlich Fehler ein
// (jede 5. Note einen Halbton zu hoch, jede 7. Note 300 ms zu spät, jede 11. gar nicht).
// simErrors = 'spaet': hinkt hinterher wie in den Messdaten vom 03.12.2026 – zuerst 260 ms, am Ende 560 ms,
// dazu ± 40 ms Schwankung; Töne und Rhythmus in sich richtig.
// simErrors = 'tief' (seit 0.37.0): alles richtig, aber die Trompete ist 40 Cent zu tief gestimmt.
function simPlan(targets, musicAt, simErrors) {
  const last = targets.length ? targets[targets.length - 1].end : 1;
  return targets.map((tg, i) => {
    const n = { at: musicAt + tg.start, dur: tg.end - tg.start, midi: tg.midi, pizz: !!tg.pizz };
    if (tg.short) n.dur *= 0.5;   // Staccato (seit 0.109.0)
    if (simErrors === 'tief') { if (n.midi != null) n.midi -= 0.4; }
    else if (simErrors === 'schief') { if (n.midi != null) n.midi += i % 2 ? 0.65 : -0.65; }   // Anfänger auf der Flöte (seit 0.71.1)
    else if (simErrors === 'spaet') { n.at += 260 + 300 * tg.start / last + (i % 3 - 1) * 40; n.dur = Math.max(60, n.dur - 60); }
    else if (simErrors && tg.midi != null) {
      if (i % 5 === 4) n.midi = tg.midi + 1;
      else if (i % 7 === 6) { n.at += 300; n.dur -= 300; }
      else if (i % 11 === 10) n.midi = null;
    }
    return n;
  });
}
