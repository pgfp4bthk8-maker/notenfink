// Schlagzeug (seit 0.81.0, Plan docs/plan-schlagzeug.md): eigener Lernpfad, Übungen und Stücke. Ansichten in drum-view.js.
//
// Zuerst kleine Trommel (oder Übungsplatte) mit Handsatz R/L, dann das Set: Bassdrum, Snare, Hi-Hat.
// Die App hört am Mikrofon nur, WANN geschlagen wird, nicht welche Trommel – bewertet wird deshalb der Rhythmus.
// Alle Rhythmen und Stücke sind von Claude Code selbst geschrieben.
//
// Ein Takt ist eine Liste von Zeichen: { len (48tel einer Ganzen: 3 = Sechzehntel, 4 = Triolen-Achtel, 6 = Achtel, 12 = Viertel),
// hit: '' (Pause) | 'S' | 'B' | 'H' | 'BH' | 'SH', tri }.

import { applyLoud, loudPlan } from './exercises.js';

const rngFrom = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = (rng, a) => a[Math.floor(rng() * a.length)];

// Rhythmus-Bausteine für die kleine Trommel: 'x' = Schlag, 'r' = Pause, Zahl = Sechzehntel, 't' = Triole; beats = Viertel
const CELLS = [
  { st: 1, beats: 1, text: 'x4' }, { st: 2, beats: 1, text: 'r4' }, { st: 3, beats: 1, text: 'x2 x2' },
  { st: 4, beats: 2, text: 'x8' }, { st: 6, beats: 1, text: 'r2 x2' }, { st: 6, beats: 1, text: 'x2 r2' },
  { st: 7, beats: 1, text: 'x1 x1 x1 x1' }, { st: 8, beats: 1, text: 'x2 x1 x1' }, { st: 8, beats: 1, text: 'x1 x1 x2' },
  { st: 9, beats: 1, text: 'x3 x1' }, { st: 10, beats: 1, text: 'xt xt xt' },
];
const cellTokens = (text) => text.split(' ').map((t) => (t[1] === 't' ? { len: 4, hit: 'S', tri: true } : { len: Number(t.slice(1)) * 3, hit: t[0] === 'x' ? 'S' : '' }));

// Set-Muster eines Takts (4/4): je Raster-Feld die Trommeln, step = Sechzehntel je Feld
const GROOVES = {
  boden: { step: 4, h: '....', s: '.x.x', b: 'x.x.' },
  viertel: { step: 4, h: 'xxxx', s: '.x.x', b: 'x.x.' },
  rock: { step: 2, h: 'xxxxxxxx', s: '..x...x.', b: 'x...x...' },
  rock2: { step: 2, h: 'xxxxxxxx', s: '..x...x.', b: 'x...xx..' },
  rock3: { step: 2, h: 'xxxxxxxx', s: '..x...x.', b: 'x..xx...' },
  rock4: { step: 2, h: 'xxxxxxxx', s: '..x...x.', b: 'x....x..' },
  fill1: { step: 2, h: 'xxxx....', s: '..x.xxxx', b: 'x...x...' },
};
const grooveBar = (g) => [...g.h].map((_, i) => ({ len: g.step * 3, hit: (g.s[i] === 'x' ? 'S' : g.b[i] === 'x' ? 'B' : '') + (g.h[i] === 'x' ? 'H' : '') }));
const FILL16 = [...grooveBar(GROOVES.rock).slice(0, 4), ...Array.from({ length: 8 }, () => ({ len: 3, hit: 'S' }))];

export const DRUM_STAGES = [
  { title: 'Viertel', explain: ['Jede Viertelnote ist ein Schlag, genau wenn der Ball landet.', 'Rechts und links wechseln sich ab: Unter den Noten steht R für die rechte und L für die linke Hand. Lass den Stock nach dem Schlag von selbst zurückspringen.'] },
  { title: 'Viertelpausen', explain: ['Bei der Viertelpause schlägst du nicht, zählst aber weiter.', 'Die Pause ist genauso lang wie ein Schlag. Denk dir in der Pause ein leises „sch“.'] },
  { title: 'Achtel', explain: ['Zwei Achtel passen in ein Viertel. Zähl „1 und 2 und 3 und 4 und“.', 'Erst langsam und gleichmäßig, dann schneller.'] },
  { title: 'Halbe', explain: ['Eine Halbe dauert zwei Schläge: einmal schlagen, dann einen Schlag abwarten.', 'Die Trommel klingt nicht so lange, deshalb musst du innerlich weiterzählen.', 'Ab jetzt stehen in „Vom Blatt“ auch Lautstärke-Zeichen: p (Piano) heißt leise, f (Forte) heißt laut. Bewertet wird die Lautstärke nicht.'] },
  { title: 'Der 3/4-Takt', meters: ['3/4'], explain: ['Jetzt sind es drei Schläge im Takt, wie beim Walzer.', 'Betone die Eins ein bisschen: EINS – zwei – drei.'] },
  { title: 'Achtelpausen', explain: ['Der Schlag kann auch auf dem „und“ kommen, zwischen zwei Landungen des Balls.', 'Zähl laut mit: „(1) und (2) und“. Wo die Pause steht, bleibt der Stock oben.'] },
  { title: 'Sechzehntel', explain: ['Vier Sechzehntel passen in ein Viertel. Sprich dazu „1 e und e“.', 'R L R L ganz locker aus dem Handgelenk. Stell das Tempo langsam ein.', 'Neu in „Vom Blatt“ sind die Gabeln: < heißt lauter werden, > heißt leiser werden.'] },
  { title: 'Achtel und Sechzehntel gemischt', explain: ['Lang-kurz-kurz und kurz-kurz-lang: Diese zwei Muster kommen in fast jedem Stück vor.', 'Lang-kurz-kurz klingt wie „1 und e“, kurz-kurz-lang wie „1 e und“.'] },
  { title: 'Punktierte Achtel', explain: ['Die punktierte Achtel ist dreimal so lang wie die Sechzehntel danach: laaang-kurz, wie beim Hüpfen.', 'Die kurze Note gehört schon fast zum nächsten Schlag.'] },
  { title: 'Triolen', explain: ['Drei gleich schnelle Schläge auf ein Viertel. Sprich dazu „Tri-o-le“.', 'Achtung Hände: Nach einer Triole beginnt die andere Hand.'] },
  { title: 'Das Set: Bassdrum und Snare', set: ['boden'], explain: ['Jetzt kommt der Fuß dazu. Die Bassdrum steht unten im Notenbild, die Snare (kleine Trommel) weiter oben.', 'Bassdrum auf 1 und 3, Snare auf 2 und 4 – das ist das Grundgerüst fast aller Rock- und Popsongs.'] },
  { title: 'Hi-Hat auf jeden Schlag', set: ['viertel', 'boden'], explain: ['Die Hi-Hat hat ein Kreuz als Notenkopf und steht ganz oben.', 'Die rechte Hand spielt die Hi-Hat, die linke die Snare. Stehen Noten übereinander, schlägst du sie genau gleichzeitig.'] },
  { title: 'Der Rock-Beat', set: ['rock'], explain: ['Die Hi-Hat läuft jetzt in Achteln durch: „1 und 2 und 3 und 4 und“.', 'Bassdrum auf 1 und 3, Snare auf 2 und 4 bleiben gleich. Fang langsam an, bis Hand und Fuß von allein zusammenkommen.'] },
  { title: 'Mehr Bassdrum', set: ['rock2', 'rock3', 'rock4', 'rock'], explain: ['Die Bassdrum spielt zusätzliche Achtel. Hi-Hat und Snare bleiben, wie sie sind.', 'Übe zuerst nur Fuß und Hi-Hat zusammen, dann kommt die Snare dazu.'] },
  { title: 'Beat und Fill', set: ['rock', 'rock2', 'rock3'], fill: true, explain: ['Ein Fill ist ein kleiner Wirbel am Ende von vier Takten. Er führt in den nächsten Teil.', 'Nach dem Fill kommt der Beat genau auf der Eins zurück. Werde im Fill nicht schneller.'] },
];
export const DRUM_MAX = DRUM_STAGES.length;
export const DRUM_TYPES = [
  { id: 'muster', icon: '🔁', title: 'Gleichmäßig', text: 'Ein Takt, immer wieder – so gleichmäßig wie eine Uhr.' },
  { id: 'blatt', icon: '👀', title: 'Vom Blatt', text: 'Acht neue Takte. Erst anschauen, dann spielen.' },
];

// Kleine Vortragsstücke. st = passt ab Stufe; Takte mit | getrennt, 'G:<Name>' = Set-Muster
export const DRUM_PIECES = [
  { id: 'regentropfen', title: 'Regentropfen', st: 3, qpm: 76, meter: '4/4', bars: 'x4 r4 x4 r4|x4 x4 x2 x2 x4|x4 r4 x4 r4|x2 x2 x2 x2 x4 r4|x4 x4 x2 x2 x4|x2 x2 x4 x2 x2 x4|x2 x2 x2 x2 x2 x2 x2 x2|x4 r4 x4 r4' },
  { id: 'baeren-walzer', title: 'Walzer der Tanzbären', st: 5, qpm: 92, meter: '3/4', bars: 'x4 x2 x2 x4|x4 r4 r4|x4 x2 x2 x4|x4 r4 r4|x2 x2 x2 x2 x4|x4 x4 x4|x8 x4|x4 x4 r4' },
  { id: 'zirkus-trommel', title: 'Zirkus-Trommel', st: 8, qpm: 76, meter: '4/4', bars: 'x4 x2 x1 x1 x4 r4|x4 x2 x1 x1 x4 r4|x2 x1 x1 x2 x1 x1 x1 x1 x1 x1 x4|x4 x4 x4 r4|x1 x1 x2 x1 x1 x2 x2 x2 x4|x2 x2 r2 x2 x4 r4|x1 x1 x1 x1 x1 x1 x1 x1 x1 x1 x1 x1 x1 x1 x1 x1|x4 r4 x4 r4' },
  { id: 'finken-parade', title: 'Finken-Parade', st: 10, qpm: 80, meter: '4/4', bars: 'x3 x1 x4 x3 x1 x4|xt xt xt x4 xt xt xt x4|x3 x1 x3 x1 x2 x2 x4|x4 r4 x2 x1 x1 x4|xt xt xt xt xt xt x4 r4|x3 x1 x4 x3 x1 x4|x1 x1 x1 x1 x4 xt xt xt x4|x4 x2 x2 x4 r4' },
  { id: 'erste-band', title: 'Meine erste Band', st: 12, qpm: 84, meter: '4/4', bars: 'G:boden|G:boden|G:viertel|G:viertel|G:boden|G:viertel|G:viertel|B4 S4 B4 r4' },
  { id: 'garagen-rock', title: 'Garagen-Rock', st: 15, qpm: 84, meter: '4/4', bars: 'G:rock|G:rock|G:rock2|G:fill1|G:rock3|G:rock2|G:rock|G:fill16|G:rock|G:rock3|G:rock2|BH4 r4 r8' },
];

// ---------- Speicher (profile.drums, darf fehlen → Stufe 1) ----------
const posInt = (v) => (Number.isInteger(v) && v >= 1 ? v : 1);
export function drumState(p) {
  const a = p && p.drums && typeof p.drums === 'object' ? p.drums : {};
  const unlocked = Math.min(DRUM_MAX, Math.max(posInt(a.unlocked), posInt(a.stage)));
  return { stage: Math.min(posInt(a.stage), unlocked), unlocked };
}
export const DRUM_RUNS = 3, DRUM_SHARE = 0.75;
export const drumExerciseId = (n, type) => `tr-${n}-${type}`;
export const drumProgress = (d, pid, n) => d.log.filter((x) => x.p === pid && x.song === drumExerciseId(n, 'blatt') && x.total && x.ok / x.total >= DRUM_SHARE).length;
/** In mutate nach einem Durchgang: neu freigeschaltete Stufe oder null */
export function drumUnlock(d, pid) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return null;
  const s = drumState(p);
  if (s.unlocked >= DRUM_MAX || drumProgress(d, pid, s.unlocked) < DRUM_RUNS) return null;
  p.drums = { ...(p.drums || {}), stage: s.stage, unlocked: s.unlocked + 1 };
  return s.unlocked + 1;
}
export function setDrumStage(d, pid, n) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return;
  const s = drumState(p);
  p.drums = { ...(p.drums || {}), stage: Math.max(1, Math.min(s.unlocked, n)), unlocked: s.unlocked };
}
/** Titel einer Trommel-Übung oder eines Trommel-Stücks zur Id, sonst null */
export function drumTitle(id) {
  const m = /^tr-(?:(\d+)-(muster|blatt)|st-(.+))$/.exec(id || '');
  if (!m) return null;
  if (m[3]) { const s = DRUM_PIECES.find((x) => x.id === m[3]); return s ? s.title : null; }
  return DRUM_STAGES[m[1] - 1] ? `${DRUM_TYPES.find((t) => t.id === m[2]).title} · Trommel-Stufe ${m[1]}` : null;
}

// ---------- Übungen ----------
const barLen = (meter) => (meter === '3/4' ? 36 : 48);
function randomBar(rng, n, meter, needNew) {
  const beats = meter === '3/4' ? 3 : 4;
  const known = CELLS.filter((c) => c.st <= n), fresh = CELLS.filter((c) => c.st === n);
  for (let tries = 0; tries < 60; tries++) {
    const out = [];
    let left = beats, hasNew = false, hits = 0;
    while (left > 0) {
      const fit = (needNew && !hasNew && fresh.length && (left <= 2 || rng() < 0.6) ? fresh : known).filter((c) => c.beats <= left);
      const c = pick(rng, fit.length ? fit : known.filter((x) => x.beats <= left));
      if (c.st === n) hasNew = true;
      const t = cellTokens(c.text);
      hits += t.filter((x) => x.hit).length;
      out.push(...t); left -= c.beats;
    }
    if (hits >= 2 && (hasNew || !needNew || !fresh.length)) return out;
  }
  return Array.from({ length: beats }, () => ({ len: 12, hit: 'S' }));
}
function makeBars(n, type, rng) {
  const st = DRUM_STAGES[n - 1];
  const meter = st.meters ? st.meters[0] : '4/4';
  if (st.set) {
    const main = grooveBar(GROOVES[type === 'muster' ? st.set[0] : pick(rng, st.set)]);
    const bars = [];
    for (let i = 0; i < 8; i++) {
      if (st.fill && i % 4 === 3) bars.push(type === 'muster' || rng() < 0.5 ? FILL16 : grooveBar(GROOVES.fill1));
      else bars.push(type === 'muster' ? main : grooveBar(GROOVES[i < st.set.length && i > 0 ? st.set[i] : pick(rng, st.set)]));
    }
    // Vom Blatt mit nur einem Muster: hier und da fällt etwas weg, damit man wirklich lesen muss
    if (type === 'blatt' && st.set.length <= 2) {
      [2, 5].forEach((k) => { const q = bars[k].map((x) => ({ ...x })); const cut = pick(rng, [2, 3]) * (12 / q[0].len); for (let i = cut; i < cut + 12 / q[0].len; i++) q[i].hit = ''; bars[k] = q; });
    }
    return { meter, bars };
  }
  if (type === 'muster') { const b = randomBar(rng, n, meter, true); return { meter, bars: Array.from({ length: 8 }, () => b) }; }
  const bars = Array.from({ length: 7 }, (_, i) => randomBar(rng, n, meter, i % 2 === 1 || i === 0));
  bars.push(meter === '3/4' ? cellTokens('x4 x4 x4') : cellTokens('x4 x4 x4').concat(n > 1 ? cellTokens('r4') : cellTokens('x4')));
  return { meter, bars };
}
function pieceBars(p) {
  return p.bars.split('|').map((t) => (t === 'G:fill16' ? FILL16 : t.startsWith('G:') ? grooveBar(GROOVES[t.slice(2)])
    : t.split(' ').flatMap((w) => { const m = /^([A-Z]+)(\d+)$/.exec(w); return m ? [{ len: Number(m[2]) * 3, hit: m[1] }] : cellTokens(w); })));
}

const NOTE = { S: 'c', B: 'F', H: 'g', SH: '[cg]', BH: '[Fg]' };
const LENS = [16, 12, 8, 6, 4, 3, 2, 1];
/** Takte → ABC und Schläge. hits: [{ pos (Ganze ab Musikbeginn), hit, gap (Abstand zum nächsten Nachbarn in Ganzen) }] */
export function drumAbc(bars, meter, title = '', plan = []) {
  const hits = [];
  const set = bars.some((b) => b.some((x) => /[BH]/.test(x.hit)));
  let pos = 0, body = '';
  // Lautstärke-Zeichen (seit 0.100.0) an den Schlägen
  const signs = new Map(), strokes = [];
  bars.forEach((bar, k) => bar.forEach((x, i) => { if (x.hit) strokes.push({ bar: k, set: (t) => signs.set(`${k}/${i}`, (signs.get(`${k}/${i}`) || '') + t) }); }));
  applyLoud(plan, strokes);
  // Lautstärke beim Vorspielen: letztes Zeichen, in einer Gabel gleitend bis zum nächsten
  const LOUD = { p: 0.35, mf: 0.7, f: 1.4 }, marks = plan.filter((x) => LOUD[x[0]]);
  const volAt = (t) => {
    const now = marks.filter((x) => x[1] <= t).pop(), from = now ? LOUD[now[0]] : 1;
    const hair = plan.find((x) => !LOUD[x[0]] && t >= x[1] && t < x[2] + 1);
    if (!hair) { const past = plan.find((x) => !LOUD[x[0]] && t > x[2] && (!now || x[1] > now[1])); return past ? LOUD[past[0] === '<' ? 'f' : 'p'] : from; }
    const next = marks.find((x) => x[1] > hair[2]), to = next ? LOUD[next[0]] : LOUD[hair[0] === '<' ? 'f' : 'p'];
    return from + (to - from) * ((t - hair[1]) / (hair[2] + 1 - hair[1]));
  };
  bars.forEach((bar, k) => {
    let at = 0, hand = 0, prev = null;
    bar.forEach((x, i) => {
      const inBeat = at % 12;
      let tok = '';
      if (x.tri && !(prev && prev.tri && inBeat)) tok += '(3';
      if (x.hit && !set) { tok += `"_${hand % 2 ? 'L' : 'R'}"`; hand++; }
      tok += signs.get(`${k}/${i}`) || '';
      const l = x.tri ? 2 : x.len / 3;
      const parts = LENS.includes(l) ? [l] : [LENS.find((y) => y < l), l - LENS.find((y) => y < l)];
      tok += parts.map((y, j) => (x.hit && !j ? NOTE[x.hit] : 'z') + (y === 1 ? '' : y)).join('');
      const joined = prev && prev.hit && x.hit && prev.len < 12 && x.len < 12 && inBeat;
      body += (i && !joined ? ' ' : '') + tok;
      if (x.hit) hits.push({ pos: (pos + at) / 48, hit: x.hit, vol: volAt(k + at / barLen(meter)) });
      at += x.len; prev = x;
    });
    if (at !== barLen(meter)) throw new Error(`Takt ${k + 1} von „${title}“ hat ${at} statt ${barLen(meter)}`);
    pos += at;
    body += k === bars.length - 1 ? ' |]' : k % 4 === 3 ? ' |\n' : ' | ';
  });
  hits.forEach((h, i) => { h.gap = Math.min(i ? h.pos - hits[i - 1].pos : 9, i < hits.length - 1 ? hits[i + 1].pos - h.pos : 9); });
  return { abc: `X:1\n%%percmap g closed-hi-hat x\nM:${meter}\nL:1/16\nK:C clef=perc\n${body}`, hits, set, length: pos / 48 };
}

/** Übung oder Stück zu einer Id (gleicher seed = gleiche Noten) oder null */
export function makeDrum(id, seed = 1, { loud = true } = {}) {
  const s = /^tr-st-(.+)$/.exec(id || '');
  if (s) {
    const p = DRUM_PIECES.find((x) => x.id === s[1]);
    return p ? { id, title: p.title, qpm: p.qpm, stage: p.st, piece: true, meter: p.meter, ...drumAbc(pieceBars(p), p.meter, p.title) } : null;
  }
  const m = /^tr-(\d+)-(muster|blatt)$/.exec(id || '');
  const n = m ? Number(m[1]) : 0;
  if (!(n >= 1 && n <= DRUM_MAX)) return null;
  const rng = rngFrom(seed * 7919 + n * 31 + (m[2] === 'muster' ? 5 : 0));
  const { meter, bars } = makeBars(n, m[2], rng);
  return { id, title: drumTitle(id), qpm: n >= 7 && n <= 9 ? 66 : 76, stage: n, type: m[2], meter, ...drumAbc(bars, meter, id, loud && m[2] === 'blatt' && n < 11 ? loudPlan(rngFrom(seed * 31 + n), n, 4, 7) : []) };
}

// ---------- Schläge erkennen und bewerten ----------
/** Schläge im Messpunkt-Strom: starker Anstieg gegenüber dem Leisesten seit dem letzten Schlag. → feed(frame, gate) = Zeitpunkt | null */
export function createHitFinder(latencyMs = 0) {
  let armed = true, peak = 0, low = Infinity, last = -1e9;
  return (f, gate) => {
    if (!armed) {
      peak = Math.max(peak, f.rms);
      // wieder scharf, sobald der Schlag deutlich abklingt (Messfenster ≈ 43 ms)
      if (f.t - last > 60 && f.rms < peak * 0.6) { armed = true; low = f.rms; }
      return null;
    }
    low = Math.min(low, f.rms);
    if (f.rms >= gate * 1.5 && f.rms >= low * 1.8) { armed = false; peak = f.rms; last = f.t; return f.t - 12 - latencyMs; }
    return null;
  };
}

/**
 * Alle Schläge bewerten. targets: [{ at (ms), gapMs }], found: [ms], tol: Einsatz-Toleranz der Strenge.
 * → { res: [{ ok, near, reason, off }], extra (überzählige Schläge) }
 * Jeder gehörte Schlag zählt nur einmal; bei schnellen Noten ist das Fenster höchstens 45 % des Abstands zum Nachbarn.
 */
export function judgeHits(targets, found, tol) {
  const pairs = [];
  targets.forEach((t, i) => found.forEach((x, k) => {
    const off = x - t.at, room = Math.min(tol * 1.5, t.gapMs * 0.6);
    if (Math.abs(off) <= room) pairs.push({ i, k, off });
  }));
  pairs.sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
  const byT = new Map(), usedK = new Set();
  pairs.forEach((p) => { if (!byT.has(p.i) && !usedK.has(p.k)) { byT.set(p.i, p); usedK.add(p.k); } });
  const res = targets.map((t, i) => {
    const p = byT.get(i);
    if (!p) return { ok: false, reason: 'nicht gehört' };
    const win = Math.min(tol, t.gapMs * 0.45);
    if (Math.abs(p.off) <= win) return { ok: true, off: p.off };
    return { ok: false, near: true, reason: p.off < 0 ? 'zu früh' : 'zu spät', off: p.off };
  });
  return { res, extra: found.length - usedK.size };
}
