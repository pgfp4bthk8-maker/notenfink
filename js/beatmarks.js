// Schläge unter den Takten (seit 0.17.0, Wunsch des Nutzers: das Kind hält das Tempo schwer).
// Unter jedem Takt stehen die Zählzeiten 1 2 3 4 genau dort, wo der Schlag in den Noten liegt. Beim Spielen leuchtet
// die Zahl, bei der Ball und Cursor gerade sind – so sieht das Kind, dass eine halbe Note zwei Schläge dauert.
// Nur sichtbar, kein Ton (CLAUDE.md, Regel 2). Farben fest wie das Notenblatt (immer weiß, CSS .nf-beat).
//
// Zeitrechnung wie abcjs: TimingCallbacks mit qpm 60 liefert für jede Note den Beginn in ms, die Taktnummer
// (measureNumber, über alle Zeilen gezählt), die Zeile und die Lage (left, width, endX). Wiederholungen tauchen
// dort mehrfach auf – die Zahlen kommen vom ersten Durchgang, das Aufleuchten folgt jedem Durchgang.

const SVGNS = 'http://www.w3.org/2000/svg';

// Platz zwischen den Notenzeilen für die Zahlen (abcjs-Anweisung %%staffsep, Standard ergibt ≈ 35 Einheiten Abstand)
const STAFFSEP = 64;
export const BEAT_PADDING = 38;   // Rand unten für die Zahlen unter der letzten Zeile

const MARK_BELOW = 15, MARK_R = 9, MARK_GAP = 22;   // Mitte der Zahl unter der Zeile, Radius, kleinster Abstand

/** ABC mit mehr Abstand zwischen den Zeilen (Anweisung direkt nach X:). extra = zusätzlicher Abstand. */
export function withBeatSpace(abc, extra = 0) {
  const line = `%%staffsep ${STAFFSEP + Math.ceil(extra)}`;
  return /^X:/.test(abc) ? abc.replace(/^(X:[^\n]*\n)/, `$1${line}\n`) : `${line}\n${abc}`;
}

/**
 * Wie viel Platz fehlt unter der engsten Zeile? abcjs rechnet den Abstand ab den Notenlinien – sehr tiefe Töne
 * (Hilfslinien) und Akkorde der nächsten Zeile können die Zahlen sonst berühren. > 0 → mit withBeatSpace(abc, Wert)
 * neu zeichnen (alle Zeilen bekommen gleich viel mehr Abstand).
 */
export function beatSpaceMissing(svg) {
  const boxes = [...svg.querySelectorAll('.abcjs-staff-wrapper')].map((w) => w.getBBox());
  let miss = 0;
  for (let i = 0; i + 1 < boxes.length; i++) {
    const need = boxes[i].y + boxes[i].height + MARK_BELOW + MARK_R + 6;
    miss = Math.max(miss, need - boxes[i + 1].y);
  }
  return miss;
}

/**
 * Zeichnet die Zahlen in das SVG der Noten. beats = meterBeats() ({ count, len }).
 * Rückgabe { show(p), clear() } oder null – p = Schläge seit dem ersten Ton (negativ im Einzählen).
 */
export function createBeatMarks(svg, visual, beats, timing = (tc) => tc) {
  const ABCJS = window.ABCJS;
  let timings;
  // timing: Sprungmarken (seit 0.64.0) – Zeitplan in Spielreihenfolge (js/jumps.js)
  try { timings = timing(new ABCJS.TimingCallbacks(visual, { qpm: 60 })).noteTimings; } catch (e) { return null; }
  const notes = timings.filter((e) => e.type === 'event');
  const endEv = timings.find((e) => e.type === 'end');
  if (!notes.length || !endEv) return null;
  const measureMs = notes[0].millisecondsPerMeasure;
  const unit = measureMs / beats.count;   // ms je Schlag in dieser Rechnung

  // Takt-Durchgänge in der Reihenfolge des Spielens
  const occ = [];
  for (const e of notes) {
    const last = occ[occ.length - 1];
    if (!last || last.m !== e.measureNumber || e.measureStart) occ.push({ m: e.measureNumber, line: e.line, first: e.milliseconds, events: [] });
    occ[occ.length - 1].events.push(e);
  }
  occ.forEach((o, i) => {
    o.end = i + 1 < occ.length ? occ[i + 1].first : endEv.milliseconds;
    // Auftakt (auch beim Wiederholen): Takt endet regulär, beginnt also vor dem ersten Ton.
    // Kurzer letzter Takt: beginnt mit dem ersten Ton (Zählung ab 1).
    o.start = o.m === occ[0].m ? o.end - measureMs : o.first;
  });

  const group = document.createElementNS(SVGNS, 'g');
  group.setAttribute('class', 'nf-beats');
  const marks = new Map();   // Taktnummer → [Element je Schlag oder undefined]
  const lineY = new Map();
  const yOf = (line) => {
    if (!lineY.has(line)) {
      const w = svg.querySelector(`.abcjs-staff-wrapper.abcjs-l${line}`);
      const b = w ? w.getBBox() : null;
      lineY.set(line, b ? b.y + b.height + MARK_BELOW : null);
    }
    return lineY.get(line);
  };

  for (const o of occ) {
    if (marks.has(o.m)) continue;
    const y = yOf(o.line);
    if (y == null) continue;
    // Stützpunkte: Mitte jedes Notenkopfs zu seiner Zeit, am Ende kurz vor dem Taktstrich
    const pts = o.events.map((e) => ({ t: e.milliseconds, x: e.left + Math.min(e.width || 10, 10) / 2 }));
    const lastEv = o.events[o.events.length - 1];
    pts.push({ t: o.end, x: Math.max(pts[pts.length - 1].x + 8, (lastEv.endX || lastEv.left + 20) - 6) });
    const pos = [];   // [{ k, x }]
    for (let k = 0; k < beats.count; k++) {
      const t = o.start + k * unit;
      if (t < o.first - 1 || t > o.end - 1) continue;
      let j = 0;
      while (j < pts.length - 2 && pts[j + 1].t <= t) j++;
      const a = pts[j], b = pts[j + 1];
      pos.push({ k, x: b.t > a.t ? a.x + (b.x - a.x) * Math.min(1, (t - a.t) / (b.t - a.t)) : a.x });
    }
    // Lange Noten bekommen von abcjs wenig Platz – die Zahlen dort auseinanderschieben (Mindestabstand),
    // ohne über den Taktstrich zu rutschen
    const lo = o.events[0].left - 6, hi = pts[pts.length - 1].x + 4;
    for (let i = 1; i < pos.length; i++) pos[i].x = Math.max(pos[i].x, pos[i - 1].x + MARK_GAP);
    if (pos.length) pos[pos.length - 1].x = Math.min(pos[pos.length - 1].x, hi);
    for (let i = pos.length - 2; i >= 0; i--) pos[i].x = Math.min(pos[i].x, pos[i + 1].x - MARK_GAP);
    if (pos.length && pos[0].x < lo) {   // Takt zu schmal: gleichmäßig verteilen
      const step = pos.length > 1 ? (hi - lo) / (pos.length - 1) : 0;
      pos.forEach((p, i) => { p.x = lo + i * step; });
    }
    const row = [];
    for (const { k, x } of pos) {
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', k === 0 ? 'nf-beat one' : 'nf-beat');
      g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      const inner = document.createElementNS(SVGNS, 'g');   // eigenes Element zum Vergrößern (transform bleibt frei)
      inner.setAttribute('class', 'nf-beat-in');
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('r', String(MARK_R));
      const tx = document.createElementNS(SVGNS, 'text');
      tx.setAttribute('text-anchor', 'middle');
      tx.setAttribute('y', '4.5');
      tx.textContent = String(k + 1);
      inner.append(c, tx);
      g.appendChild(inner);
      group.appendChild(g);
      row[k] = g;
    }
    marks.set(o.m, row);
  }
  svg.appendChild(group);

  let lit = null;
  const setLit = (el, hit) => {
    if (lit && lit !== el) lit.classList.remove('on', 'hit');
    lit = el;
    if (el) { el.classList.add('on'); el.classList.toggle('hit', hit); }
  };

  return {
    // p: Schläge seit dem ersten Ton. Leuchtet die Zahl des laufenden Schlags; vorne „hit“ (wie das Blinken des Metronoms)
    show(p) {
      const t = p * unit;
      let o = null;
      for (let i = occ.length - 1; i >= 0; i--) if (t >= occ[i].start && t < occ[i].end) { o = occ[i]; break; }
      // Auftakt: im Einzählen liegt der Takt schon „offen“, Zahlen gibt es nur, wo Noten stehen
      if (!o || t < o.first - unit) { setLit(null); return; }
      const b = (t - o.start) / unit;
      const k = Math.floor(b + 1e-6);
      const row = marks.get(o.m);
      setLit(row && row[k] ? row[k] : null, b - k < 0.28);
    },
    clear() { setLit(null); },
  };
}
