// Notenansicht: zeichnet ein Lied mit abcjs und lässt einen Cursor im Takt mitlaufen.
// Still: Die App macht dabei keinen Ton (CLAUDE.md, Regel 2). Den Takt zeigen Vorzähler und Cursor.

import { meterBeats } from './songs.js';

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
// onState('play' | 'stop' | 'done') wenn sich der Zustand ändert.
export function createPlayer(el, song, hooks = {}) {
  const ABCJS = window.ABCJS;
  if (!ABCJS) { el.textContent = 'Die Noten-Bibliothek fehlt (lib/abcjs-basic-min.js).'; return null; }

  const visual = ABCJS.renderAbc(el, song.abc, RENDER)[0];
  const svg = el.querySelector('svg');
  const beats = meterBeats(song.abc);
  const pickup = pickupQuarters(visual);

  // Cursor: ein halbdurchsichtiger Balken über dem gesamten System
  const cursor = document.createElementNS(SVGNS, 'rect');
  cursor.setAttribute('class', 'nf-cursor');
  cursor.setAttribute('rx', '6');
  cursor.setAttribute('width', '22');
  cursor.style.display = 'none';
  svg.insertBefore(cursor, svg.firstChild);   // hinter die Noten, damit sie lesbar bleiben

  let timer = null;
  let countTimeout = null;
  let state = 'stop';
  let lastTop = null;
  let marked = [];

  const setState = (s) => { state = s; if (hooks.onState) hooks.onState(s); };

  function unmark() { marked.forEach((n) => n.classList.remove('nf-now')); marked = []; }

  function onEvent(ev) {
    if (!ev) { finish(); return; }
    const x = ev.left - 6;
    cursor.setAttribute('x', String(x));
    cursor.setAttribute('y', String(ev.top - 4));
    cursor.setAttribute('height', String(ev.height + 8));
    cursor.style.display = '';
    unmark();
    (ev.elements || []).forEach((group) => group.forEach((n) => { n.classList.add('nf-now'); marked.push(n); }));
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

  function finish() {
    stopTimer();
    setState('done');
  }

  function stopTimer() {
    clearTimeout(countTimeout);
    countTimeout = null;
    if (timer) { timer.stop(); timer = null; }
    cursor.style.display = 'none';
    unmark();
    lastTop = null;
    if (hooks.onCount) hooks.onCount(0, beats.count);
  }

  // Startet mit einem stillen Vorzähler (ein Takt), danach läuft der Cursor.
  // Hat das Lied einen Auftakt, beginnt er noch im Vorzähl-Takt – wie beim echten Einzählen.
  // percent: Tempo in Prozent vom Zieltempo des Lieds.
  function start(percent) {
    stopTimer();
    const qpm = song.qpm * percent / 100;
    const quarterMs = 60000 / qpm;
    const beatMs = quarterMs * beats.len;
    timer = new ABCJS.TimingCallbacks(visual, { qpm, eventCallback: onEvent });
    setState('play');
    // Zeitplan am Startzeitpunkt ausrichten, damit sich kleine Verzögerungen nicht aufsummieren
    const t0 = performance.now();
    const musicAt = t0 + beats.count * beatMs - pickup * quarterMs;
    let n = 0;
    let started = false;
    const tick = () => {
      if (state !== 'play') return;
      const now = performance.now();
      if (!started && now >= musicAt - 2) { started = true; timer.start(); }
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
