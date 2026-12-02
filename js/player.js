// Notenansicht: zeichnet ein Lied mit abcjs, lässt einen Cursor im Takt mitlaufen
// und färbt – wenn das Mikrofon zuhört – jede Note grün (richtig) oder rot (falsch).
// Still: Die App macht dabei keinen Ton (CLAUDE.md, Regel 2). Den Takt zeigen Vorzähler und Cursor.

import { meterBeats } from './songs.js';
import { buildTargets, judgeNote, LEVELS } from './judge.js';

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
};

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

// el: Behälter für die Noten. hooks: onCount(n, total) während des Vorzählens (n = 0 → vorbei),
// onState('play' | 'stop' | 'done'), onResult({ total, ok, reasons }) nach dem Ende, wenn zugehört wurde.
export function createPlayer(el, song, hooks = {}) {
  const ABCJS = window.ABCJS;
  if (!ABCJS) { el.textContent = 'Die Noten-Bibliothek fehlt (lib/abcjs-basic-min.js).'; return null; }

  const visual = ABCJS.renderAbc(el, song.abc, RENDER)[0];
  visual.setUpAudio();   // nur Berechnung: liefert die Tonhöhen (midiPitches) für die Bewertung, spielt nichts ab
  const svg = el.querySelector('svg');
  const beats = meterBeats(song.abc);
  const pickup = pickupQuarters(visual);
  const meter = visual.getMeterFraction();
  const elemAt = (e) => visual.getElementFromChar(e.startChar);
  const targetOpts = {
    measureWholes: meter.num / meter.den,
    isTieEnd: (e) => { const a = elemAt(e); return !!(a && a.pitches && a.pitches.some((p) => p.endTie)); },
    durationWholes: (e) => { const a = elemAt(e); return a ? a.duration : 0; },
  };

  // Cursor: ein halbdurchsichtiger Balken hinter den Noten, damit sie lesbar bleiben
  const cursor = document.createElementNS(SVGNS, 'rect');
  cursor.setAttribute('class', 'nf-cursor');
  cursor.setAttribute('rx', '6');
  cursor.setAttribute('width', '22');
  cursor.style.display = 'none';
  svg.insertBefore(cursor, svg.firstChild);

  let timer = null;
  let countTimeout = null;
  let state = 'stop';
  let lastTop = null;
  let run = null;   // Zuhören in diesem Durchgang: { listener, level, latency, targets, frames, next, results, musicStart, unsub }

  const setState = (s) => { state = s; if (hooks.onState) hooks.onState(s); };

  function onEvent(ev) {
    if (!ev) { endOfMusic(); return; }
    cursor.setAttribute('x', String(ev.left - 6));
    cursor.setAttribute('y', String(ev.top - 4));
    cursor.setAttribute('height', String(ev.height + 8));
    cursor.style.display = '';
    if (ev.top !== lastTop) { lastTop = ev.top; followLine(ev.top, ev.height); }
  }

  // Neue Notenzeile: so weit scrollen, dass die Zeile gut sichtbar im oberen Drittel steht
  function followLine(top, height) {
    const box = svg.getBoundingClientRect();
    const vb = svg.viewBox && svg.viewBox.baseVal;
    const scale = vb && vb.width ? box.width / vb.width : 1;
    const lineTop = box.top + top * scale;
    const lineBottom = lineTop + height * scale;
    const view = window.innerHeight;
    if (lineTop < view * 0.15 || lineBottom > view * 0.85) {
      window.scrollTo({ top: window.scrollY + lineTop - view * 0.3, behavior: 'smooth' });
    }
  }

  // ---------- Bewertung ----------
  const clearMarks = () => svg.querySelectorAll('.nf-ok, .nf-bad').forEach((n) => n.classList.remove('nf-ok', 'nf-bad'));

  // Zeitpunkt eines Messpunkts auf der Zeitachse der Noten (ms ab Musikbeginn, Mikrofon-Verzögerung abgezogen)
  const scoreTime = (t) => t - run.latency - run.musicStart;

  function evaluate(i) {
    const tg = run.targets[i];
    const L = LEVELS[run.level];
    const lo = tg.start - L.onsetMs - 60, hi = tg.end + L.onsetMs + 60;
    const frames = [];
    for (const f of run.frames) { const t = scoreTime(f.t); if (t >= lo && t <= hi) frames.push({ t, midi: f.midi }); }
    const r = judgeNote(tg, frames, run.level);
    run.results[i] = r;
    tg.elements.forEach((n) => n.classList.add(r.ok ? 'nf-ok' : 'nf-bad'));
  }

  function evaluateDue(final) {
    if (!run || run.musicStart == null) return;
    const now = scoreTime(performance.now());
    const L = LEVELS[run.level];
    while (run.next < run.targets.length && (final || now > run.targets[run.next].end + L.onsetMs + 40)) evaluate(run.next++);
  }

  function endOfMusic() {
    cursor.style.display = 'none';
    if (!run) { stopTimer(); setState('done'); return; }
    // noch kurz weiter zuhören, damit die letzte Note fertig bewertet werden kann
    const L = LEVELS[run.level];
    setTimeout(() => {
      if (!run) return;
      evaluateDue(true);
      const results = run.results.filter(Boolean);
      const notes = run.targets.map((t, i) => ({ t, r: run.results[i] })).filter((x) => x.r && x.t.midi != null);
      const reasons = {};
      run.results.forEach((r) => { if (r && !r.ok) reasons[r.reason] = (reasons[r.reason] || 0) + 1; });
      const summary = { total: notes.length, ok: notes.filter((x) => x.r.ok).length, all: results.length, allOk: results.filter((r) => r.ok).length, reasons };
      stopTimer(true);
      setState('done');
      if (hooks.onResult) hooks.onResult(summary);
    }, run.latency + L.onsetMs + 120);
  }

  function stopTimer(keepMarks) {
    clearTimeout(countTimeout);
    countTimeout = null;
    if (timer) { timer.stop(); timer = null; }
    if (run) { if (run.unsub) run.unsub(); if (run.listener.sim) run.listener.sim.cancel(); run = null; }
    cursor.style.display = 'none';
    lastTop = null;
    if (!keepMarks) clearMarks();
    if (hooks.onCount) hooks.onCount(0, beats.count);
  }

  // Startet mit einem stillen Vorzähler (ein Takt), danach läuft der Cursor.
  // Hat das Lied einen Auftakt, beginnt er noch im Vorzähl-Takt – wie beim echten Einzählen.
  // percent: Tempo in Prozent vom Zieltempo des Lieds.
  // listen: null (nicht zuhören) oder { listener, level, latencyMs, simErrors }
  function start(percent, listen) {
    stopTimer();
    // song.qpm zählt Viertel. abcjs zählt in Schlägen der Taktart (6/8: punktierte Viertel, 2/2: Halbe).
    const bpm = song.qpm * percent / 100 / beats.len;
    const beatMs = 60000 / bpm;
    const quarterMs = beatMs / beats.len;
    timer = new ABCJS.TimingCallbacks(visual, { qpm: bpm, eventCallback: onEvent });
    setState('play');

    // Zeitplan am Startzeitpunkt ausrichten, damit sich kleine Verzögerungen nicht aufsummieren
    const t0 = performance.now();
    const musicAt = t0 + beats.count * beatMs - pickup * quarterMs;

    if (listen && listen.listener) {
      run = {
        listener: listen.listener, level: LEVELS[listen.level] ? listen.level : 'locker', latency: listen.latencyMs || 0,
        targets: buildTargets(timer.noteTimings, targetOpts), frames: [], next: 0, results: [], musicStart: null,
      };
      const r = run;
      r.unsub = r.listener.onFrame((f) => { r.frames.push(f); evaluateDue(false); });
      // Raumgeräusch während der ersten Vorzähl-Schläge messen (da spielt noch niemand)
      setTimeout(() => {
        if (run !== r) return;
        const quiet = r.frames.filter((f) => f.t < t0 + beatMs * Math.max(1, beats.count - 1) - 50).map((f) => f.rms).sort((a, b) => a - b);
        if (quiet.length > 5) r.listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      }, Math.max(0, beatMs * Math.max(1, beats.count - 1) - 40));
      if (r.listener.sim) r.listener.sim.play(simPlan(r.targets, musicAt, listen.simErrors));
    }

    let n = 0;
    let started = false;
    const tick = () => {
      if (state !== 'play') return;
      const now = performance.now();
      if (!started && now >= musicAt - 2) {
        started = true;
        if (run) run.musicStart = performance.now();
        timer.start();
      }
      const due = t0 + n * beatMs;   // Zeitpunkt des nächsten Zählschlags (n = 0 … count, count = Ende)
      if (now >= due - 2) {
        if (n < beats.count) { n += 1; if (hooks.onCount) hooks.onCount(n, beats.count); }
        else { if (hooks.onCount) hooks.onCount(0, beats.count); return; }
      }
      const next = Math.min(started ? Infinity : musicAt, t0 + n * beatMs);
      countTimeout = setTimeout(tick, Math.max(0, next - performance.now()));
    };
    tick();
  }

  function stop() {
    stopTimer();
    setState('stop');
  }

  return { start, stop, get state() { return state; }, beats };
}

// Simulation zum Testen: spielt die Noten genau nach Plan. simErrors = true baut absichtlich Fehler ein
// (jede 5. Note einen Halbton zu hoch, jede 7. Note 300 ms zu spät, jede 11. gar nicht).
function simPlan(targets, musicAt, simErrors) {
  return targets.map((tg, i) => {
    const n = { at: musicAt + tg.start, dur: tg.end - tg.start, midi: tg.midi };
    if (simErrors && tg.midi != null) {
      if (i % 5 === 4) n.midi = tg.midi + 1;
      else if (i % 7 === 6) { n.at += 300; n.dur -= 300; }
      else if (i % 11 === 10) n.midi = null;
    }
    return n;
  });
}
