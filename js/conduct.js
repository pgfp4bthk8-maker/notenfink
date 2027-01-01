// Dirigieren (seit 0.102.0, Nutzer-Wunsch 01.01.2027): reine Rechnung zu Schlagfiguren und Dirigier-Aufgaben.
// Ansicht: js/conductor.js.
// Koordinaten: Feld 0–100 aus der Sicht des Dirigenten (rechte Hand). Wer zuschaut, sieht alles spiegelverkehrt.

// Je Zählzeit: [x, y] = Schlagpunkt, dann die beiden Stützpunkte des Bogens zum nächsten Schlagpunkt.
// Die Eins geht immer senkrecht nach unten, die letzte Zählzeit führt wieder nach oben.
export const FIGURES = {
  2: { name: '2/4-Takt', say: 'ab, auf', tip: 'Die Eins geht nach unten, die Zwei federt zur Seite und wieder nach oben.',
    points: [[[50, 82], [70, 56], [78, 42]], [[64, 68], [70, -14], [50, -14]]] },
  3: { name: '3/4-Takt', say: 'ab, außen, auf', tip: 'Nach unten, nach außen, nach oben: fast ein Dreieck.',
    points: [[[50, 82], [50, 50], [70, 42]], [[78, 72], [86, 42], [64, 42]], [[57, 64], [68, -14], [50, -14]]] },
  4: { name: '4/4-Takt', say: 'ab, innen, außen, auf', tip: 'Nach unten, zum Körper hin, weit nach außen, nach oben.',
    points: [[[50, 82], [50, 50], [32, 48]], [[25, 73], [22, 40], [68, 36]], [[78, 73], [86, 44], [64, 42]], [[57, 64], [68, -14], [50, -14]]] },
  6: { name: '6/8-Takt', say: 'ab, innen, innen, außen, außen, auf', tip: 'Langsam zeigt der Dirigent alle sechs Achtel. Ist es schnell, schlägt er nur zwei große Schläge: auf 1 und 4.',
    points: [[[50, 84], [50, 60], [40, 54]], [[36, 76], [35, 56], [24, 52]], [[20, 72], [18, 34], [60, 30]], [[66, 76], [67, 54], [80, 52]], [[83, 72], [90, 42], [66, 40]], [[57, 60], [68, -14], [50, -14]]] },
};
export const METERS = [2, 3, 4, 6];

const MIDDLE = [52, 62];   // um diesen Punkt werden große und kleine Bewegungen skaliert
const bez = (a, b, c, d, s) => { const r = 1 - s; return r * r * r * a + 3 * r * r * s * b + 3 * r * s * s * c + s * s * s * d; };
/** Ort der Hand: Zählzeit b (0 = Eins), Weg s 0…1 zum nächsten Schlag, amp = Größe (1 = normal) */
export function handAt(count, b, s, amp = 1) {
  const P = FIGURES[count].points, p = P[b], q = P[(b + 1) % count][0];
  return [0, 1].map((k) => MIDDLE[k] + (bez(p[0][k], p[1][k], p[2][k], q[k], s) - MIDDLE[k]) * amp);
}
/** Die Hand fällt schnell in den Schlag und federt langsam aus: f = Zeit-Anteil → Weg-Anteil */
export const swing = (f) => f + (0.72 * Math.sin(2 * Math.PI * f)) / (2 * Math.PI);
export const figurePath = (count, mirror) => {
  const x = (v) => (mirror ? 100 - v : v), P = FIGURES[count].points;
  return P.map((p, i) => { const q = P[(i + 1) % count][0]; return `${i ? '' : `M${x(p[0][0])} ${p[0][1]} `}C${x(p[1][0])} ${p[1][1]} ${x(p[2][0])} ${p[2][1]} ${x(q[0])} ${q[1]}`; }).join(' ');
};

// ---------- Aufgaben: einem Dirigenten folgen ----------
// path = Linie und Zahlen sichtbar, bars = Takte
export const TASKS = [
  { title: 'Ruhig im Viererschlag', text: 'Immer gleich schnell. Linie und Zahlen helfen dir.', path: true },
  { title: 'Zweier oder Dreier', text: 'Schau auf die Eins: Sie geht immer gerade nach unten.', path: true },
  { title: 'Langsamer und schneller', text: 'Der Dirigent zieht das Tempo an und bremst wieder ab.', path: true },
  { title: 'Ohne Linien', text: 'Jetzt siehst du nur noch den Dirigenten.' },
  { title: 'Mit Fermate', text: 'Bleibt die Hand stehen, tippst du nicht weiter. Warte, bis sie dich abholt.' },
  { title: 'Wie im Konzert', text: 'Andere Taktart, Tempowechsel und Fermate: alles gemischt.' },
];
const COUNT_IN = 2;   // Aufgaben 1 und 2: ganzer Takt zum Einzählen, danach nur noch der Auftakt

/** Ablauf einer Aufgabe: { count, beats: [{ t, ms, b, hold? }], first (erster Schlag zum Mittippen), end } – Zeiten in ms ab Beginn */
export function makeTask(n, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const count = n === 1 || n === 5 ? 4 : n === 2 ? pick([2, 3]) : n === 6 ? pick([3, 4, 6]) : pick([3, 4]);
  const bars = count === 2 ? 12 : count === 6 ? 5 : count === 3 ? 8 : 7;
  const bpm = (count === 6 ? 104 : n === 1 ? 72 : 76) + Math.round(rnd() * 12);
  // Tempo je Takt als Faktor; innerhalb des Takts gleitend zum nächsten
  let speed = Array(bars + 1).fill(1);
  if (n === 3 || n === 4) { const up = 1.28 + rnd() * 0.12, down = 0.72 + rnd() * 0.06, a = rnd() < 0.5 ? [up, down] : [down, up];
    speed = speed.map((_, i) => (i < 2 ? 1 : i < bars / 2 + 1 ? a[0] : i < bars - 1 ? a[1] : 1)); }
  if (n >= 5) speed = speed.map((_, i) => (i < 2 ? 1 : i >= bars - 1 ? 0.72 : pick(n === 6 ? [0.82, 1, 1.22] : [0.92, 1, 1.08])));
  const holdBar = n >= 5 ? Math.floor(bars / 2) - (rnd() < 0.5 ? 0 : 1) : -1, holdBeat = n >= 5 ? count - 1 - (count > 3 && rnd() < 0.5 ? 1 : 0) : -1;
  const lead = n <= COUNT_IN ? count : 1;
  const beats = [];
  let t = 0;
  for (let k = -lead; k < bars * count; k++) {
    const b = ((k % count) + count) % count, bar = Math.floor(k / count), at = Math.max(0, k) / count;
    const i = Math.floor(at), f = at - i, v = speed[i] + ((speed[i + 1] ?? speed[i]) - speed[i]) * f;
    const beat = 60000 / (bpm * v), hold = bar === holdBar && b === holdBeat;
    beats.push({ t, ms: hold ? beat * 3.4 : beat, b, ...(hold ? { hold: beat } : {}) });
    t += beats[beats.length - 1].ms;
  }
  beats[beats.length - 1].last = true;
  return { count, beats, first: lead, end: t };
}
/** Wo ist die Hand zur Zeit t? → { i (Schlag), b, s, tip: [x, y] } */
export function taskAt(task, t, amp = 1) {
  const B = task.beats;
  let i = 0;
  while (i < B.length - 1 && B[i + 1].t <= t) i++;
  const x = B[i], past = Math.max(0, t - x.t);
  let f = Math.min(1, past / x.ms);
  if (x.last) f = Math.min(0.45, f);                       // Schluss: Hand federt aus und bleibt stehen
  else if (x.hold) {                                       // Fermate: ausfedern, stehen bleiben, dann abholen
    const up = x.hold * 0.45, go = x.ms - x.hold * 0.55;
    f = past < up ? past / x.hold : past < go ? 0.45 : 0.45 + (past - go) / x.hold;
  }
  const s = swing(Math.min(1, f));
  return { i, b: x.b, s, tip: handAt(task.count, x.b, s, amp) };
}
/** taps (ms ab Beginn) gegen die Schläge → { total, ok, extra, marks: [Abstand in ms | null] } */
export function judgeTaps(task, taps, tolMs) {
  const want = task.beats.slice(task.first), free = taps.slice().sort((a, b) => a - b), used = new Set();
  const marks = want.map((w, k) => {
    const prev = k ? want[k - 1].ms : w.ms, tol = Math.min(tolMs, w.hold ? w.hold * 0.4 : w.ms * 0.4, (k && want[k - 1].hold ? want[k - 1].hold : prev) * 0.4);
    let best = -1;
    free.forEach((x, i) => { if (!used.has(i) && Math.abs(x - w.t) <= tol && (best < 0 || Math.abs(x - w.t) < Math.abs(free[best] - w.t))) best = i; });
    if (best < 0) return null;
    used.add(best);
    return free[best] - w.t;
  });
  const hit = marks.filter((m) => m !== null).length, extra = free.length - used.size, missed = want.length - hit;
  // Ein Tipp daneben gehört meist zu einem verpassten Schlag; nur was darüber hinausgeht, zieht ab
  return { total: want.length, ok: Math.max(0, hit - Math.max(0, extra - missed)), extra, marks };
}

// ---------- Ein Lied nach dem Dirigenten spielen (seit 0.103.0) ----------
// Der Player rechnet jede Zeit des Lieds (gleichmäßiges Tempo) über diese Karte um: Cursor, Bewertung und Zählzeiten folgen dann
// dem Dirigenten. Schläge zählen ab dem ersten Zählschlag; der Zähl-Takt (mit Auftakt) bleibt im Grundtempo.
export const CONDUCT_MODES = [['', 'Aus'], ['ruhig', 'Ruhig'], ['lebendig', 'Lebendig']];
/**
 * count = Schläge je Takt, beatMs = Schlag im Grundtempo, lead = Schläge bis zum ersten Ton (Auftakt: weniger als count),
 * notes = [{ start, end }] der klingenden Töne in ms ab dem ersten Ton (Grundtempo), endMs = Ende des Lieds.
 * → { beats: [{ t, ms, b, hold?, last? }] (ms ab dem ersten Zählschlag), at(ms ab erstem Ton) → ms ab erstem Ton, beatOf(ms) → Schläge seit dem ersten Ton }
 */
export function conductSong({ count, beatMs, lead, notes, endMs, mode }, rnd = Math.random) {
  const wild = mode === 'lebendig', total = Math.max(count + 1, Math.ceil(lead + endMs / beatMs - 0.02)), bars = Math.ceil((total - count) / count);
  // alle vier Takte ein neues Tempo, dazwischen gleitend; im letzten Takt langsamer
  const choice = wild ? [0.82, 0.94, 1.1, 1.2] : [0.93, 1, 1.07];
  let now = 1;
  const speed = Array.from({ length: bars + 1 }, (_, i) => {
    if (i && i % 4 === 0) { const other = choice.filter((x) => Math.abs(x - now) > 0.04); now = other[Math.floor(rnd() * other.length)]; }
    return bars > 2 && i >= bars - 1 ? now * (wild ? 0.74 : 0.86) : now;
  });
  // Fermate nur auf einem Ton, der bis zum Ende seines letzten Schlags klingt und keinen Nachbarn in diesem Schlag hat
  let holdAt = -1;
  if (wild && bars >= 5) {
    const near = (x) => Math.abs(x - Math.round(x)) < 0.02;
    const can = notes.map((n) => ({ a: lead + n.start / beatMs, z: lead + n.end / beatMs })).filter((n) => near(n.z) && Math.round(n.z) - 1 >= n.a - 0.02)
      .map((n) => ({ k: Math.round(n.z) - 1, len: n.z - n.a, bar: (Math.round(n.z) - 1 - count) / count })).filter((n) => n.bar >= 2 && n.bar < bars - 1.5);
    const most = Math.max(0, ...can.map((n) => n.len)), best = can.filter((n) => n.len >= most - 0.1);
    if (best.length) holdAt = best[Math.floor(rnd() * best.length)].k;
  }
  const beats = [];
  let t = 0;
  for (let k = 0; k < total; k++) {
    const at = (k - count) / count, i = Math.max(0, Math.floor(at)), f = Math.max(0, at - i);
    const ms = k < count ? beatMs : beatMs / (speed[i] + ((speed[i + 1] ?? speed[i]) - speed[i]) * f);
    beats.push({ t, ms: k === holdAt ? ms * 2.8 : ms, b: k % count, ...(k === holdAt ? { hold: ms } : {}) });
    t += beats[k].ms;
  }
  beats[total - 1].last = true;
  const time = (x) => { const k = Math.max(0, Math.min(total - 1, Math.floor(x + 1e-6))); return beats[k].t + (x - k) * beats[k].ms; };
  const zero = time(lead);
  return {
    beats, at: (ms) => time(lead + ms / beatMs) - zero,
    beatOf(ms) { const x = ms + zero; let k = 0; while (k < total - 1 && beats[k + 1].t <= x) k++; return k + (x - beats[k].t) / beats[k].ms - lead; },
  };
}
