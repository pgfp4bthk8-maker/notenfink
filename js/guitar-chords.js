// Gitarren-Akkorde (seit 0.54.0): Griffe, Griffbilder und die Akkord-Erkennung (Plan docs/plan-gitarre.md).
//
// Griffe: frets je Saite von der tiefen E- zur hohen e-Saite (E A D G H e), -1 = Saite nicht anschlagen (x),
// 0 = leer, n = n. Bund; fingers = welcher Finger (für das Griffbild). Mini-Akkorde (Nutzer-Entscheidung 18.12.2026):
// 1–2 Finger auf den hohen 3–4 Saiten, für den Anfang. family = der Akkord, den sie vertreten (Mini-G zählt als G).
//
// Erkennung: Aus dem Spektrum kommt je Messpunkt ein Chroma (listen.js: Stärke der 12 Tonnamen). Jeder Griff hat eine
// Vorlage aus den Tönen seiner Saiten (Grundton 1, dazu der 3. Oberton = Quinte darüber schwächer, so wie eine Saite
// klingt). Verglichen wird mit dem Kosinus (1 = gleich). Erkennt Akkorde, nicht ob eine einzelne Saite schnarrt oder fehlt.

import { GUITAR_STRINGS } from './exercises.js';
import { inst } from './settings.js';

const OPEN = GUITAR_STRINGS.map(([, m]) => m).reverse();   // notiert: E 52, A 57, D 62, G 67, H 71, e 76
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'H', 'e'];

export const SHAPES = [
  { id: 'mini-c', name: 'C', label: 'Mini-C', family: 'C', mini: true, frets: [-1, -1, -1, 0, 1, 0], fingers: [0, 0, 0, 0, 1, 0] },
  { id: 'mini-g', name: 'G', label: 'Mini-G', family: 'G', mini: true, frets: [-1, -1, -1, 0, 0, 3], fingers: [0, 0, 0, 0, 0, 3] },
  { id: 'mini-g7', name: 'G7', label: 'Mini-G7', family: 'G7', mini: true, frets: [-1, -1, -1, 0, 0, 1], fingers: [0, 0, 0, 0, 0, 1] },
  { id: 'em', name: 'Em', label: 'Em', family: 'Em', mini: true, frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
  { id: 'c', name: 'C', label: 'C', family: 'C', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
  { id: 'g', name: 'G', label: 'G', family: 'G', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
  { id: 'g7', name: 'G7', label: 'G7', family: 'G7', frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1] },
  { id: 'd', name: 'D', label: 'D', family: 'D', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  { id: 'd7', name: 'D7', label: 'D7', family: 'D7', frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3] },
  { id: 'am', name: 'Am', label: 'Am', family: 'Am', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
  { id: 'dm', name: 'Dm', label: 'Dm', family: 'Dm', frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
  { id: 'a', name: 'A', label: 'A', family: 'A', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
  { id: 'a7', name: 'A7', label: 'A7', family: 'A7', frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0] },
  { id: 'e', name: 'E', label: 'E', family: 'E', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
  { id: 'e7', name: 'E7', label: 'E7', family: 'E7', frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0] },
  // F nur als kleiner Griff (ohne Barré, Plan: Barré später): 4 Saiten
  { id: 'f', name: 'F', label: 'F (klein)', family: 'F', frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1] },
];
export const shapeById = (id) => SHAPES.find((s) => s.id === id) || null;

// Griffe für Akkordblätter (seit 0.93.0), die es im Lernpfad nicht gibt: H7 und ein kleines h-Moll, sonst Barré in E- oder A-Form.
// Nicht in SHAPES, damit die Erkennung der Lernpfad-Akkorde unverändert bleibt.
const EXTRA = [
  { id: 'b7', name: 'B7', label: 'B7', family: 'B7', extra: true, frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4] },
  { id: 'bm', name: 'Bm', label: 'Bm', family: 'Bm', extra: true, frets: [-1, -1, 0, 4, 3, 2], fingers: [0, 0, 0, 3, 2, 1] },
];
const BARRE = {   // Abstand zum Barré-Bund je Saite, Finger
  E: { '': [[0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1]], m: [[0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1]], 7: [[0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1]] },
  A: { '': [[-1, 0, 2, 2, 2, 0], [0, 1, 2, 3, 4, 1]], m: [[-1, 0, 2, 2, 1, 0], [0, 1, 3, 4, 2, 1]], 7: [[-1, 0, 2, 0, 2, 0], [0, 1, 3, 1, 4, 1]] },
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const extraShapes = new Map(EXTRA.map((s) => [s.family, s]));
/** Griff zu jeder Familie aus chordFamily() (accompany.js): Lernpfad-Griff, sonst H7/Hm, sonst Barré; null bei unbekanntem Namen */
export function familyShape(family) {
  const own = SHAPES.find((s) => s.family === family && !s.mini) || SHAPES.find((s) => s.family === family) || extraShapes.get(family);
  if (own) return own;
  const m = /^([A-G])([#b]?)(m|7|)$/.exec(family);
  if (!m) return null;
  const semi = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), e = (semi + 8) % 12 || 12, a = (semi + 3) % 12 || 12;   // Bund auf der E- bzw. A-Saite
  const form = e <= a ? 'E' : 'A', fret = Math.min(e, a), [off, fingers] = BARRE[form][m[3]];
  const sh = { id: `barre-${family}`, name: family, label: family, family, extra: true, barre: fret, frets: off.map((o) => (o < 0 ? -1 : fret + o)), fingers };
  extraShapes.set(family, sh);
  return sh;
}
/** Notierte Töne eines Griffs (tief → hoch); klingen eine Oktave tiefer */
export const shapeMidis = (sh) => sh.frets.map((f, i) => (f < 0 ? null : OPEN[i] + f)).filter((m) => m != null);

// Vorlage: Chroma, wie es der Griff ungefähr erzeugt
const templates = new Map();
export function shapeTemplate(sh) {
  if (templates.has(sh.id)) return templates.get(sh.id);
  const t = new Float32Array(12);
  shapeMidis(sh).forEach((m) => { t[m % 12] += 1; t[(m + 7) % 12] += 0.3; });
  templates.set(sh.id, t);
  return t;
}
function cosine(a, b) {
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < 12; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

/**
 * Welcher Akkord klingt? chroma: Float32Array(12). shapes: Griffe zur Auswahl (Standard: alle).
 * → [{ family, shape, score }] je Akkord-Familie, bester zuerst (score 0 … 1, Kosinus mit der besten Vorlage der Familie)
 */
export function rankChords(chroma, shapes = SHAPES) {
  const best = new Map();
  shapes.forEach((sh) => {
    const sc = cosine(chroma, shapeTemplate(sh));
    const b = best.get(sh.family);
    if (!b || sc > b.score) best.set(sh.family, { family: sh.family, shape: sh, score: sc });
  });
  return [...best.values()].sort((x, y) => y.score - x.score);
}

/** Sicherheit der Erkennung (0 … 1): Ähnlichkeit, abgewertet, wenn der Zweitbeste fast gleich gut passt */
export function confidence(rank) {
  if (!rank.length) return 0;
  const gap = rank.length > 1 ? rank[0].score - rank[1].score : rank[0].score;
  return Math.max(0, Math.min(1, (rank[0].score - 0.6) / 0.35)) * Math.min(1, gap / 0.08);
}

/** Durchschnitt mehrerer Chroma-Messungen (Float32Array(12)), z. B. nach einem Anschlag */
export function meanChroma(list) {
  const out = new Float32Array(12);
  list.forEach((c) => { for (let i = 0; i < 12; i++) out[i] += c[i]; });
  const s = out.reduce((a, b) => a + b, 0);
  if (s > 0) for (let i = 0; i < 12; i++) out[i] /= s;
  return out;
}

/**
 * Chroma eines Anschlags ohne den Nachklang davor (seit 0.55.0): Beim Akkordwechsel klingt der alte Akkord noch,
 * besonders leere Saiten. post/pre = Listen [chroma, rms] nach bzw. kurz vor dem Anschlag. Abgezogen wird der
 * Vorher-Klang mit seiner Energie × 0,6 (er klingt weiter aus); bleibt zu wenig übrig, gilt das Nachher-Mittel.
 */
export function strumChroma(post, pre) {
  const energy = (l) => (l.length ? l.reduce((a, [, r]) => a + r * r, 0) / l.length : 0);
  const a = meanChroma(post.map(([c]) => c)), ea = energy(post);
  if (!pre.length || !ea) return a;
  const b = meanChroma(pre.map(([c]) => c)), eb = energy(pre) * 0.6;
  const out = new Float32Array(12);
  let sum = 0;
  for (let i = 0; i < 12; i++) { out[i] = Math.max(0, a[i] * ea - b[i] * eb); sum += out[i]; }
  if (sum < ea * 0.25) return a;
  for (let i = 0; i < 12; i++) out[i] /= sum;
  return out;
}

/**
 * Anschläge finden (Abschlag oder Aufschlag). Nach einem Anschlag steigt die Lautstärke bis zu einer Spitze und
 * klingt dann aus. Erst wenn sie unter 75 % der Spitze gefallen ist, ist der Finder wieder bereit; ein neuer Anschlag
 * ist dann ein Sprung auf mindestens das 1,4-Fache des Leisesten seitdem (und über die Schwelle). So zählt das
 * Anschlagen mehrerer Saiten nacheinander nur einmal, und gleiche Akkorde hintereinander werden trotzdem getrennt.
 * Zeitpunkt = Messpunkt − halbes Messfenster (≈ 20 ms) − Verzögerung des Mikrofons (eingemessen, latencyMs).
 * Rückgabe: Funktion feed(frame, gate) → Zeitpunkt des Anschlags oder null.
 */
export function createStrumFinder(latencyMs = 0) {
  let ready = true, peak = 0, low = Infinity, last = -1e9;
  return function feed(f, gate) {
    if (!ready) {
      peak = Math.max(peak, f.rms);
      if (f.rms < peak * 0.75 || f.t - last > 1500) { ready = true; low = f.rms; }
      return null;
    }
    low = Math.min(low, f.rms);
    if (f.rms >= gate * 1.5 && f.rms >= low * 1.4 && f.t - last > 120) {
      ready = false; peak = f.rms; last = f.t;
      return f.t - 20 - latencyMs;
    }
    return null;
  };
}

// ---------- Griffbild ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/**
 * Akkord-Diagramm wie in Gitarrenschulen: senkrecht sechs Saiten (links die tiefe E-Saite), oben der Sattel,
 * Punkte mit Fingernummer, über dem Sattel o = leer anschlagen, × = nicht anschlagen. Feste Farben wie das Notenblatt.
 */
export function chordSvg(sh, size = 96) {
  if (!sh) return '';
  const low = Math.max(...sh.frets) > 4 ? Math.min(...sh.frets.filter((f) => f > 0)) : 1;   // oberster gezeichneter Bund (Barré weiter oben)
  const x = (i) => 14 + i * 12, y = (b) => 26 + b * 16;
  const strings = [0, 1, 2, 3, 4, 5].map((i) => `<line x1="${x(i)}" y1="${y(0)}" x2="${x(i)}" y2="${y(4)}" stroke="#2b2b2b" stroke-width="${i < 3 ? 1.4 : 1}"/>`).join('');
  const frets = [1, 2, 3, 4].map((b) => `<line x1="${x(0)}" y1="${y(b)}" x2="${x(5)}" y2="${y(b)}" stroke="#2b2b2b" stroke-width="1"/>`).join('');
  const marks = sh.frets.map((f, i) => (f < 0
    ? `<path d="M${x(i) - 3.5} ${y(0) - 11.5} l7 7 m0 -7 l-7 7" stroke="#2b2b2b" stroke-width="1.6"/>`
    : f === 0 ? `<circle cx="${x(i)}" cy="${y(0) - 8}" r="3.6" fill="none" stroke="#2b2b2b" stroke-width="1.4"/>`
    : `<circle cx="${x(i)}" cy="${y(f - low + 1) - 8}" r="5.4" fill="#2b2b2b"/><text x="${x(i)}" y="${y(f - low + 1) - 5}" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" font-family="Helvetica, Arial, sans-serif">${sh.fingers[i] || ''}</text>`)).join('');
  return `<svg class="chord-svg" width="${size}" height="${Math.round(size * 1.15)}" viewBox="0 -12 88 101" role="img" aria-label="Griffbild ${esc(sh.label)}">
    <text x="44" y="0" text-anchor="middle" font-size="13" font-weight="800" fill="#2b2b2b" font-family="Helvetica, Arial, sans-serif">${esc(sh.label)}</text>
    ${low === 1 ? `<rect x="${x(0) - 1}" y="${y(0) - 2.5}" width="${x(5) - x(0) + 2}" height="3.5" fill="#2b2b2b"/>`
    : `<line x1="${x(0)}" y1="${y(0)}" x2="${x(5)}" y2="${y(0)}" stroke="#2b2b2b"/><text x="8" y="${y(1) - 5}" text-anchor="end" font-size="9" font-weight="700" fill="#2b2b2b" font-family="Helvetica, Arial, sans-serif">${low}.</text>`}
    ${strings}${frets}${sh.barre ? `<rect x="${x(sh.frets.findIndex((f) => f > 0)) - 5}" y="${y(sh.barre - low + 1) - 12}" width="${x(5) - x(sh.frets.findIndex((f) => f > 0)) + 10}" height="8" rx="4" fill="#2b2b2b"/>` : ''}${marks}
  </svg>`;
}

// ---------- Akkord anhören ----------
const FILE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/**
 * Akkord mit den Gitarrenklängen anschlagen (nur auf Fingertipp – nie während das Kind spielt, Regel 2).
 * → { play(shape), prepare(shapes), pattern(list), stop(), close() }; play und prepare müssen im Fingertipp aufgerufen werden (Safari).
 */
const AHEAD_S = 2.5;   // mehr als eine Sekunde: so selten laufen Zeitgeber im Hintergrund

export function createStrummer() {
  let ctx = null;
  const buffers = new Map();
  let nodes = [], rate = 1, feed = 0;
  // Ton merken, solange er klingt; danach abhängen, damit sich bei langen Stücken nichts ansammelt
  const keep = (s, last) => { nodes.push(s); s.onended = () => { nodes = nodes.filter((n) => n !== s); last.disconnect(); }; };
  const stop = () => { clearInterval(feed); nodes.forEach((n) => { try { n.stop(); } catch (e) { /* schon aus */ } }); nodes = []; };
  async function load(sounding) {
    if (buffers.has(sounding)) return buffers.get(sounding);
    const url = `./sounds/${inst().sounds}/${FILE_NAMES[sounding % 12]}${Math.floor(sounding / 12) - 1}.mp3`;
    const data = await (await fetch(url)).arrayBuffer();
    const buf = await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail));
    buffers.set(sounding, buf);
    return buf;
  }
  const open = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ctx) ctx = new AC();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  };
  // Dämpfschlag (seit 0.103.0): kurzes „tschk“ vom Plektrum auf stillen Saiten
  const chk = (t) => {
    const len = Math.round(ctx.sampleRate * 0.07), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.014));
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.6; g.gain.value = 0.5;
    s.buffer = b; s.connect(f).connect(g).connect(ctx.destination); s.start(t);
    keep(s, g);
  };
  const sounding = (sh) => shapeMidis(sh).map((m) => m - 12).filter((m) => m >= 40 && m <= 79);
  return {
    /** Kapodaster im n. Bund: alles klingt n Halbtöne höher (Akkordblätter, seit 0.93.0) */
    capo(n) { rate = 2 ** (n / 12); },
    /** Klänge laden, bevor ein Muster läuft (seit 0.89.0) */
    async prepare(shapes) { if (open()) await Promise.all(shapes.flatMap(sounding).map(load)); },
    /** Anschläge einplanen: [{ at (performance.now()), shape, up, accent, mute }] – ein neuer Anschlag dämpft den vorigen.
     * Immer nur AHEAD_S voraus (seit 0.104.1): ein ganzes Lied auf einmal waren bis 2000 Töne, damit stotterte das iPad. */
    pattern(list) {
      if (!ctx) return;
      stop();
      const accents = list.some((x) => x.accent);
      const off = ctx.currentTime - performance.now() / 1000 - Math.min(0.15, (ctx.outputLatency || 0) + (ctx.baseLatency || 0));
      const plan = (x, n) => {
        const t = x.at / 1000 + off, next = list[n + 1] ? list[n + 1].at / 1000 + off : t + 2.2;
        if (t < ctx.currentTime) return;
        const ms = x.up ? sounding(x.shape).slice(-4).reverse() : sounding(x.shape);
        const vol = (x.up ? 0.5 : 0.8) * (x.accent ? 1.25 : accents ? 0.6 : 1);
        if (x.mute) chk(t);
        ms.forEach((m, k) => {
          const b = buffers.get(m);
          if (!b) return;
          const s = ctx.createBufferSource(), g = ctx.createGain(), on = t + k * (x.up ? 0.008 : 0.014), end = x.mute ? on + 0.03 : Math.min(next + k * 0.008, on + b.duration / rate - 0.06);
          s.playbackRate.value = rate;
          g.gain.setValueAtTime(vol, on);
          g.gain.setValueAtTime(vol, end);
          g.gain.linearRampToValueAtTime(0, end + 0.05);
          s.buffer = b;
          s.connect(g).connect(ctx.destination);
          s.start(on);
          s.stop(end + 0.06);
          keep(s, g);
        });
      };
      let n = 0;
      const more = () => {
        while (ctx && n < list.length && list[n].at / 1000 + off < ctx.currentTime + AHEAD_S) { plan(list[n], n); n++; }
        if (!ctx || n >= list.length) clearInterval(feed);
      };
      feed = setInterval(more, 250);
      more();
    },
    async play(sh) {
      if (!sh || !open()) return;
      stop();
      const ms = sounding(sh);
      const bufs = await Promise.all(ms.map(load));
      if (!ctx) return;
      const t = ctx.currentTime + 0.03;
      bufs.forEach((b, k) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        g.gain.value = 0.9;
        s.playbackRate.value = rate;
        s.buffer = b;
        s.connect(g).connect(ctx.destination);
        s.start(t + k * 0.03);
        s.stop(t + k * 0.03 + Math.min(2.2, b.duration / rate));
        keep(s, g);
      });
    },
    stop,
    close() { stop(); if (ctx) ctx.close(); ctx = null; },
  };
}
