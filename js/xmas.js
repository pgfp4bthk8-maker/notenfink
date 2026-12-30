// Weihnachtsbaum im Fink-Album (seit 0.32.0, Wunsch des Nutzers 06.12.2026: Weihnachts-Special zu den Sternen).
// Für jeden Stern hängt automatisch eine Kugel am Baum. Das Kind darf jede Kugel antippen, ihr eine Farbe geben und
// sie an einen anderen Platz schieben (oder: Kugel antippen, dann eine freie Stelle am Baum antippen).
// Zu sehen vom 1. Dezember bis 6. Januar (Heilige Drei Könige); die Kugeln bleiben gespeichert fürs nächste Jahr.
// Zum Prüfen außerhalb der Zeit: #/album?weihnachten
//
// Speicher je Profil: profile.xmas = { balls: { "<Nummer>": { x, y, c } }, seen } – darf fehlen (ältere Stände,
// Sicherungen). Gespeichert wird nur, was das Kind geändert hat; sonst gelten Platz und Farbe aus SPOTS/COLORS.
// Nimmt die Zahl der Sterne ab (eigenes Stück gelöscht), werden einfach weniger Kugeln gezeigt.

import { finchSvg } from './finch.js';

export const COLORS = [
  { id: 'rot', name: 'Rot', fill: '#e63946', dark: '#8d0f1c' },
  { id: 'gold', name: 'Gold', fill: '#ffd23f', dark: '#a87400' },
  { id: 'blau', name: 'Blau', fill: '#3a86ff', dark: '#123f8c' },
  { id: 'silber', name: 'Silber', fill: '#e3e9ef', dark: '#7d8995' },
  { id: 'lila', name: 'Lila', fill: '#a05ad6', dark: '#4a1c70' },
  { id: 'rosa', name: 'Rosa', fill: '#ff8fc4', dark: '#b02a68' },
  { id: 'orange', name: 'Orange', fill: '#ff9f1c', dark: '#a84a00' },
  { id: 'weiss', name: 'Weiß', fill: '#ffffff', dark: '#aeb8c4' },
];
const colorById = (id) => COLORS.find((c) => c.id === id) || null;

// Baum im Raster 0–100 (Breite) × 0–104 (Höhe): drei Etagen als Dreiecke, Spitze oben
const TIERS = [
  { ay: 10, by: 38, hb: 20 },
  { ay: 24, by: 62, hb: 31 },
  { ay: 44, by: 90, hb: 42 },
];
const R = 3.2;   // Radius einer Kugel

/** Liegt (x, y) so im Baum, dass eine Kugel ganz auf den Zweigen hängt? */
export function inTree(x, y, m = 2) {
  return TIERS.some((t) => y >= t.ay + m * 2 && y <= t.by - m && Math.abs(x - 50) <= (y - t.ay) / (t.by - t.ay) * t.hb - m);
}

// Feste Plätze für die automatischen Kugeln: Raster im Baum, gleichmäßig verteilt in der Reihenfolge
// „immer die Stelle, die am weitesten von allen schon behängten entfernt ist“ – so sieht der Baum bei jeder Zahl voll aus.
function makeSpots() {
  const grid = [];
  let row = 0;
  for (let y = 17; y <= 87; y += 6.2, row++) {
    for (let x = 8 + (row % 2) * 3.7; x <= 92; x += 7.4) if (inTree(x, y, 2.8)) grid.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  }
  const out = [];
  let pick = grid.reduce((b, s) => (Math.hypot(s.x - 50, s.y - 60) < Math.hypot(b.x - 50, b.y - 60) ? s : b), grid[0]);
  while (pick) {
    out.push(pick);
    grid.splice(grid.indexOf(pick), 1);
    let best = null, bestD = -1;
    grid.forEach((s) => {
      const d = Math.min(...out.map((o) => Math.hypot(o.x - s.x, (o.y - s.y) * 1.2)));
      if (d > bestD + 1e-9) { best = s; bestD = d; }
    });
    pick = best;
  }
  return out;
}
export const SPOTS = makeSpots();
export const MAX_BALLS = Math.min(50, SPOTS.length);
const defaultColor = (i) => COLORS[(i * 3) % COLORS.length].id;

/** Weihnachtszeit: 1. bis 26. Dezember; danach kommt das Silvester-Feuerwerk (seit 0.77.0, js/silvester.js) */
export function xmasSeason(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  return m === 12 && d <= 26;
}
/** Nach Weihnachten bleibt der Baum als Erinnerung stehen, so wie er zuletzt war (seit 0.77.0); null = es gab keinen */
export function treeMemory(p) {
  const n = p && isObj(p.xmas) && Number.isInteger(p.xmas.seenAt) ? p.xmas.seenAt : 0;
  return n > 0 ? treeSvg(treeBalls(p, n), { stars: n }) : null;
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const num = (v) => typeof v === 'number' && isFinite(v);

/** Kugeln eines Profils, robust gelesen: [{ i, x, y, c }] – so viele, wie es Sterne gibt (höchstens MAX_BALLS) */
export function treeBalls(p, stars) {
  const saved = p && isObj(p.xmas) && isObj(p.xmas.balls) ? p.xmas.balls : {};
  const n = Math.max(0, Math.min(MAX_BALLS, Math.floor(stars) || 0));
  const list = [];
  for (let i = 0; i < n; i++) {
    const s = isObj(saved[i]) ? saved[i] : {};
    const ok = num(s.x) && num(s.y) && inTree(s.x, s.y, 1);
    list.push({ i, x: ok ? s.x : SPOTS[i].x, y: ok ? s.y : SPOTS[i].y, c: colorById(s.c) ? s.c : defaultColor(i) });
  }
  return list;
}
/** Wie viele Kugeln sind neu (noch nicht im Album angeschaut)? */
export function newBalls(p, stars) {
  const seen = p && isObj(p.xmas) && Number.isInteger(p.xmas.seen) && p.xmas.seen >= 0 ? p.xmas.seen : 0;
  return Math.max(0, Math.min(MAX_BALLS, Math.floor(stars) || 0) - seen);
}
function xmasEntry(d, pid) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return null;
  if (!isObj(p.xmas)) p.xmas = {};
  if (!isObj(p.xmas.balls)) p.xmas.balls = {};
  return p.xmas;
}
/** Alle Kugeln als gesehen markieren (in mutate aufrufen) */
export function markBallsSeen(d, pid, stars) {
  const e = xmasEntry(d, pid);
  if (!e) return;
  e.seen = Math.min(MAX_BALLS, Math.floor(stars) || 0);
  e.seenAt = Math.max(0, Math.floor(stars) || 0);   // Winterwelt (seit 0.33.0): bis wohin schon angeschaut
}
/** Eine Kugel ändern (in mutate aufrufen) */
export function setBall(d, pid, ball) {
  const e = xmasEntry(d, pid);
  if (!e || !inTree(ball.x, ball.y, 1) || !colorById(ball.c)) return;
  e.balls[ball.i] = { x: Math.round(ball.x * 10) / 10, y: Math.round(ball.y * 10) / 10, c: ball.c };
}

// ---------- Zeichnung (seit 0.32.1 aufwendiger, Wunsch des Nutzers: „schöner zeichnen“) ----------
// Nachthimmel mit Mond und Schneeflocken, Schnee mit Geschenken, Tannenzweige mit Spitzen, Licht von links,
// Schatten unter jeder Etage, Nadel-Struktur, goldene Perlenketten, funkelnde Lichterkette, leuchtender Stern.
// Alles im selben Raster wie inTree(), damit die Plätze der Kugeln gleich bleiben (viewBox nur außen erweitert).
const f1 = (v) => String(Math.round(v * 10) / 10);
const P = (pts) => pts.map(([x, y], k) => `${k ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join(' ') + ' Z';
function seeded(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
const halfW = (t, y) => (y - t.ay) / (t.by - t.ay) * t.hb;

// Umriss einer Etage: rechte Seite mit kleinen Zweigspitzen, Unterkante mit hängenden Spitzen, linke Seite gespiegelt
function tierPoints(t) {
  const h = t.by - t.ay, right = [[50, t.ay]];
  const n = 3;
  for (let k = 1; k <= n; k++) {
    const f = k / (n + 0.7), y = t.ay + f * h, x = 50 + f * t.hb;
    right.push([x + 2.4, y + 2], [50 + halfW(t, y + 2.6) - 0.6, y + 2.6]);
  }
  right.push([50 + t.hb + 1.6, t.by + 1.6]);
  const bottom = [];
  const tips = Math.round(t.hb / 5.5);
  const w = (2 * t.hb) / tips;
  for (let k = tips - 1; k >= 0; k--) {
    const xr = 50 - t.hb + (k + 1) * w, xm = xr - w / 2;
    if (k < tips - 1) bottom.push([xr, t.by - 1.1]);
    bottom.push([xm, t.by + 2.6 + (k % 2) * 0.8]);
  }
  const left = right.slice(1).reverse().map(([x, y]) => [100 - x, y]);
  return [...right, ...bottom, ...left];
}

function sky() {
  const r = seeded(11);
  let flakes = '';
  for (let k = 0; k < 56; k++) {
    const x = -41 + r() * 182, y = -5 + r() * 90, s = 0.25 + r() * 0.6;
    flakes += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}" fill="#fff" opacity="${f1(0.35 + r() * 0.55)}"/>`;
  }
  return `<rect x="-42" y="-6" width="184" height="114" rx="5" fill="url(#xm-sky)"/>
    <circle cx="-27" cy="9" r="5.2" fill="#fdf3c4" opacity=".95"/><circle cx="-24.8" cy="7.6" r="4.6" fill="#17244f"/>
    ${flakes}`;
}
function ground() {
  return `<path d="M-42 92 Q -24 86 -6 90 T 34 90 T 72 89 T 108 88 T 142 90 L142 108 L-42 108 Z" fill="url(#xm-snow)"/>
    <ellipse cx="50" cy="96.5" rx="33" ry="2.6" fill="#8fa6c4" opacity=".45"/>`;
}
function trunk() {
  return `<rect x="45.2" y="85" width="9.6" height="12" rx="1.2" fill="url(#xm-bark)"/>
    <path d="M47.5 87 v8 M51 86.5 v9.5 M53.4 88 v6" stroke="#4a2c12" stroke-width=".35" opacity=".6"/>`;
}
// Nadel-Struktur: kleine Winkel, links heller (Licht), rechts dunkler
function needles(t, k) {
  const r = seeded(31 + k * 7);
  let out = '';
  for (let n = 0; n < 16 + k * 6; n++) {
    const y = t.ay + 6 + r() * (t.by - t.ay - 6), hw = halfW(t, y) - 1.5;
    if (hw < 2) continue;
    const x = 50 + (r() * 2 - 1) * hw;
    const light = x < 50 - hw * 0.2;
    out += `<path d="M${f1(x - 1.6)} ${f1(y)} L${f1(x)} ${f1(y + 1.3)} L${f1(x + 1.6)} ${f1(y)}" fill="none"
      stroke="${light ? '#8fdc8a' : '#145a22'}" stroke-width=".45" stroke-linecap="round" opacity="${light ? '.5' : '.45'}"/>`;
  }
  return out;
}
// Goldene Perlenkette quer über die Etage (abwechselnd links bzw. rechts höher, wie um den Baum gewickelt)
function garland(t, a, b, flip) {
  const h = t.by - t.ay;
  const yl = t.ay + (flip ? b : a) * h, yr = t.ay + (flip ? a : b) * h;
  const p0 = [50 - halfW(t, yl) + 0.5, yl], p1 = [50 + halfW(t, yr) - 0.5, yr];
  const c = [50, Math.max(yl, yr) + 5];
  const at = (s) => [(1 - s) * (1 - s) * p0[0] + 2 * (1 - s) * s * c[0] + s * s * p1[0], (1 - s) * (1 - s) * p0[1] + 2 * (1 - s) * s * c[1] + s * s * p1[1]];
  const d = `M${f1(p0[0])} ${f1(p0[1])} Q${f1(c[0])} ${f1(c[1])} ${f1(p1[0])} ${f1(p1[1])}`;
  return { d, at };
}
const LIGHTS = ['#fff3b0', '#ffd166', '#ffadad', '#a0e7ff', '#caffbf'];
function decoration(t, k) {
  const sets = k === 2 ? [[0.32, 0.5], [0.68, 0.9]] : [[0.5, 0.78]];
  let beads = '', lights = '', n = 0;
  sets.forEach(([a, b], j) => {
    const g = garland(t, a, b, (k + j) % 2 === 1);
    beads += `<path d="${g.d}" fill="none" stroke="#b8860b" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="0 2.1" opacity=".9"/>
      <path d="${g.d}" fill="none" stroke="#ffe08a" stroke-width=".8" stroke-linecap="round" stroke-dasharray="0 2.1"/>`;
    // Lichterkette etwas versetzt, damit sie nicht auf den Perlen liegt
    const lg = garland(t, a - 0.14, b - 0.14, (k + j) % 2 === 0);
    for (let s = 0.12; s < 0.95; s += 0.19) {
      const [x, y] = lg.at(s), col = LIGHTS[(n + k) % LIGHTS.length];
      lights += `<g class="xm-light" style="animation-delay:${f1((n * 0.37) % 2.4)}s">
        <circle cx="${f1(x)}" cy="${f1(y)}" r="2.6" fill="${col}" opacity=".45"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.1" fill="${col}"/><circle cx="${f1(x - .3)}" cy="${f1(y - .3)}" r=".4" fill="#fff"/></g>`;
      n++;
    }
  });
  return beads + lights;
}
function tiers() {
  let defs = '', body = '';
  const order = [2, 1, 0];   // unten zuerst, die oberen liegen darüber
  order.forEach((k) => {
    const t = TIERS[k], pts = tierPoints(t);
    defs += `<clipPath id="xm-c${k}"><path d="${P(pts)}"/></clipPath>`;
    const up = TIERS[k - 1];
    // Schatten der Etage darüber
    const shade = up ? `<path d="${P(tierPoints(up).map(([x, y]) => [x, y + 3.2]))}" fill="#0b3d17" opacity=".35"/>` : '';
    body += `<path d="${P(pts)}" fill="url(#xm-leaf)" stroke="#0f4a1b" stroke-width=".5" stroke-linejoin="round"/>
      <g clip-path="url(#xm-c${k})">${shade}${needles(t, k)}${decoration(t, k)}</g>`;
  });
  return { defs, body };
}
function gift(x, y, w, h, col, dark, rib) {
  const cx = x + w / 2;
  return `<g>
    <rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx=".6" fill="${col}"/>
    <rect x="${f1(x + w * 0.55)}" y="${f1(y)}" width="${f1(w * 0.45)}" height="${f1(h)}" fill="${dark}" opacity=".35"/>
    <rect x="${f1(x - 0.6)}" y="${f1(y - 1.6)}" width="${f1(w + 1.2)}" height="2.2" rx=".5" fill="${dark}"/>
    <rect x="${f1(cx - 0.75)}" y="${f1(y - 1.6)}" width="1.5" height="${f1(h + 1.6)}" fill="${rib}"/>
    <ellipse cx="${f1(cx - 1.6)}" cy="${f1(y - 2.3)}" rx="1.8" ry="1" fill="${rib}" transform="rotate(-25 ${f1(cx - 1.6)} ${f1(y - 2.3)})"/>
    <ellipse cx="${f1(cx + 1.6)}" cy="${f1(y - 2.3)}" rx="1.8" ry="1" fill="${rib}" transform="rotate(25 ${f1(cx + 1.6)} ${f1(y - 2.3)})"/>
    <circle cx="${f1(cx)}" cy="${f1(y - 2)}" r=".7" fill="${rib}"/>
  </g>`;
}
function topStar(cx, cy, r, big) {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
    pts.push(`${f1(cx + rr * Math.cos(a))},${f1(cy + rr * Math.sin(a))}`);
  }
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8;
    rays += `<line x1="${f1(cx + Math.cos(a) * r * 0.9)}" y1="${f1(cy + Math.sin(a) * r * 0.9)}" x2="${f1(cx + Math.cos(a) * r * 1.9)}" y2="${f1(cy + Math.sin(a) * r * 1.9)}"/>`;
  }
  return `<circle cx="${cx}" cy="${cy}" r="${f1(r * (big ? 3 : 2.1))}" fill="url(#xm-glow)"${big ? ' class="xm-starglow"' : ''}/>
    <g stroke="#fff3b0" stroke-width=".5" stroke-linecap="round" opacity=".6">${rays}</g>
    <polygon points="${pts.join(' ')}" fill="url(#xm-gold)" stroke="#b97f00" stroke-width=".5" stroke-linejoin="round"/>
    <polygon points="${pts.join(' ')}" fill="#fff" opacity=".25" transform="translate(${f1(cx * 0.35)} ${f1(cy * 0.35)}) scale(.65)"/>`;
}
const ballDefs = () => COLORS.map((c) => `<radialGradient id="xm-b-${c.id}" cx=".36" cy=".3" r=".8">
    <stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${c.fill}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>`).join('');

function ballSvg(b, sel, fresh) {
  const col = colorById(b.c) || COLORS[0];
  return `<g class="xm-ball${sel ? ' sel' : ''}${fresh ? ' xm-new' : ''}" data-i="${b.i}" transform="translate(${b.x} ${b.y})">
    <circle r="5.5" fill="transparent"/>
    ${sel ? `<circle r="${R + 1.6}" fill="none" stroke="#fff" stroke-width="1.1"/><circle r="${R + 1.6}" fill="none" stroke="#ff8a1f" stroke-width=".7" stroke-dasharray="1.4 1"/>` : ''}
    <path d="M0 ${f1(-R - 0.9)} q 0 -1.4 .9 -1.2" fill="none" stroke="#d4b050" stroke-width=".35"/>
    <rect x="-1" y="${f1(-R - 1.2)}" width="2" height="1.5" rx=".35" fill="url(#xm-cap)"/>
    <circle r="${R}" fill="url(#xm-b-${col.id})" stroke="rgba(0,0,0,.25)" stroke-width=".3"/>
    <ellipse cx="-1.2" cy="-1.3" rx="1" ry=".6" fill="#fff" opacity=".75" transform="rotate(-35 -1.2 -1.3)"/>
  </g>`;
}
// ---------- Winterwelt (seit 0.33.0, Wunsch des Nutzers 06.12.2026: „der Baum ist bei 50 Sternen voll –
// eine Erweiterung, damit alle Kinder etwas davon haben, auch die mit vielen Sternen“) ----------
// Ab 50 Sternen wächst die Szene um den Baum herum. Jede Stufe kommt dazu und bleibt.
export const EXTRAS = [
  { id: 'baum', need: MAX_BALLS, icon: '🎄', name: 'Baum voll geschmückt' },
  { id: 'schneemann', need: 55, icon: '⛄', name: 'Schneemann' },
  { id: 'nikolaus', need: 60, icon: '🎅', name: 'Nikolaus mit Geschenkesack' },
  { id: 'schlitten', need: 70, icon: '🦌', name: 'Rentierschlitten am Himmel' },
  { id: 'fink', need: 80, icon: '🐦', name: 'Dein Fink im Winter' },
  { id: 'schnee', need: 90, icon: '❄️', name: 'Es schneit' },
  { id: 'nordlicht', need: 100, icon: '🌌', name: 'Nordlicht und Sternschnuppe' },
  { id: 'geschenke', need: 110, icon: '🎁', name: 'Alle 10 Sterne ein Geschenk mehr (bis 200)' },
];
export const GIFT_MAX = 10;
export const giftCount = (stars) => Math.max(0, Math.min(GIFT_MAX, Math.floor((stars - 100) / 10)));
const has = (stars, id) => stars >= EXTRAS.find((x) => x.id === id).need;
/** Seit dem letzten Blick ins Album dazugekommen (Stufen + zusätzliche Geschenke) */
export function newExtras(p, stars) {
  const x = p && isObj(p.xmas) ? p.xmas : {};
  const seenAt = Number.isInteger(x.seenAt) && x.seenAt >= 0 ? x.seenAt : Number.isInteger(x.seen) ? x.seen : 0;
  const list = EXTRAS.filter((e) => e.id !== 'geschenke' && stars >= e.need && seenAt < e.need);
  const gifts = giftCount(stars) - giftCount(seenAt);
  if (gifts > 0) list.push({ id: 'geschenke', icon: '🎁', name: gifts === 1 ? 'Ein neues Geschenk' : `${gifts} neue Geschenke` });
  return list;
}

function snowman(cx, by) {
  return `<g class="xm-extra">
    <ellipse cx="${cx}" cy="${by - 0.4}" rx="9.5" ry="1.7" fill="#8fa6c4" opacity=".45"/>
    <circle cx="${cx}" cy="${by - 7}" r="7.5" fill="url(#xm-sn)"/>
    <path d="M${cx - 4.6} ${by - 19} L${cx - 12} ${by - 25} M${cx - 9.6} ${by - 22.8} l-1.3 -2.6 M${cx + 4.6} ${by - 19} L${cx + 12} ${by - 24.2} M${cx + 9.8} ${by - 22.6} l1.5 -2.3"
      stroke="#6b4423" stroke-width=".9" stroke-linecap="round" fill="none"/>
    <circle cx="${cx}" cy="${by - 18}" r="5.6" fill="url(#xm-sn)"/>
    <circle cx="${cx}" cy="${by - 26.3}" r="4.3" fill="url(#xm-sn)"/>
    <g fill="#2b2b2b"><circle cx="${cx}" cy="${by - 19.6}" r=".7"/><circle cx="${cx}" cy="${by - 16.8}" r=".7"/>
      <circle cx="${cx}" cy="${by - 9.5}" r=".8"/><circle cx="${cx}" cy="${by - 6.3}" r=".8"/>
      <circle cx="${cx - 1.5}" cy="${by - 27.5}" r=".55"/><circle cx="${cx + 1.5}" cy="${by - 27.5}" r=".55"/>
      <circle cx="${cx - 1.8}" cy="${by - 24.4}" r=".3"/><circle cx="${cx - 0.6}" cy="${by - 23.9}" r=".3"/><circle cx="${cx + 0.6}" cy="${by - 23.9}" r=".3"/><circle cx="${cx + 1.8}" cy="${by - 24.4}" r=".3"/></g>
    <path d="M${cx} ${by - 26.4} L${cx + 5.2} ${by - 25.6} L${cx} ${by - 25.2} Z" fill="#ff8a1f"/>
    <path d="M${cx - 4.7} ${by - 23} Q${cx} ${by - 21.2} ${cx + 4.7} ${by - 23} L${cx + 4.5} ${by - 21.2} Q${cx} ${by - 19.4} ${cx - 4.5} ${by - 21.2} Z" fill="#e63946"/>
    <rect x="${cx + 1.6}" y="${by - 21.8}" width="2.1" height="6" rx=".8" fill="#c1121f" transform="rotate(-14 ${cx + 2.6} ${by - 21.8})"/>
    <rect x="${cx - 5.4}" y="${by - 31}" width="10.8" height="1.4" rx=".6" fill="#1f1f1f"/>
    <rect x="${cx - 3.5}" y="${by - 37.6}" width="7" height="6.8" rx=".6" fill="#2b2b2b"/>
    <rect x="${cx - 3.5}" y="${by - 32.8}" width="7" height="1.3" fill="#e63946"/>
  </g>`;
}
function nikolaus(cx, by) {
  return `<g class="xm-extra">
    <ellipse cx="${cx + 3}" cy="${by - 0.4}" rx="14" ry="1.8" fill="#8fa6c4" opacity=".45"/>
    <path d="M${cx + 8.5} ${by - 0.6} Q${cx + 6.5} ${by - 12} ${cx + 12.4} ${by - 14} Q${cx + 18.6} ${by - 12} ${cx + 17.4} ${by - 0.6} Z" fill="#8b5a2b"/>
    <path d="M${cx + 13} ${by - 13.6} Q${cx + 16} ${by - 9} ${cx + 15.6} ${by - 1.4}" stroke="#6e4420" stroke-width=".5" fill="none"/>
    <rect x="${cx + 10.2}" y="${by - 17.6}" width="3" height="3.4" rx=".3" fill="#3a86ff"/><rect x="${cx + 11.3}" y="${by - 17.6}" width=".7" height="3.4" fill="#fff"/>
    <rect x="${cx + 13.1}" y="${by - 16.6}" width="2.8" height="2.6" rx=".3" fill="#ffd23f"/><rect x="${cx + 14.2}" y="${by - 16.6}" width=".6" height="2.6" fill="#e63946"/>
    <rect x="${cx + 9.8}" y="${by - 14.6}" width="6" height="1.1" rx=".5" fill="#5a3517"/>
    <rect x="${cx - 7.2}" y="${by - 3.8}" width="5.8" height="3.8" rx="1.3" fill="#222"/><rect x="${cx + 1.4}" y="${by - 3.8}" width="5.8" height="3.8" rx="1.3" fill="#222"/>
    <path d="M${cx - 5.6} ${by - 22} L${cx + 5.6} ${by - 22} L${cx + 9.6} ${by - 3.6} L${cx - 9.6} ${by - 3.6} Z" fill="#d62828"/>
    <path d="M${cx + 1} ${by - 22} L${cx + 5.6} ${by - 22} L${cx + 9.6} ${by - 3.6} L${cx + 3} ${by - 3.6} Z" fill="#8f1018" opacity=".35"/>
    <ellipse cx="${cx - 7.2}" cy="${by - 15}" rx="2.4" ry="6" fill="#c81d25" transform="rotate(18 ${cx - 7.2} ${by - 15})"/>
    <ellipse cx="${cx + 7.6}" cy="${by - 16.4}" rx="2.3" ry="5.4" fill="#b5161f" transform="rotate(-38 ${cx + 7.6} ${by - 16.4})"/>
    <circle cx="${cx - 9.2}" cy="${by - 9.8}" r="1.8" fill="#1b4332"/><circle cx="${cx + 10.8}" cy="${by - 13}" r="1.8" fill="#1b4332"/>
    <rect x="${cx - 10.2}" y="${by - 5.8}" width="20.4" height="2.9" rx="1.4" fill="#fff"/>
    <rect x="${cx - 1.2}" y="${by - 22}" width="2.4" height="17" fill="#fff"/>
    <rect x="${cx - 7.8}" y="${by - 13.8}" width="15.6" height="2.3" fill="#222"/>
    <rect x="${cx - 1.7}" y="${by - 14.2}" width="3.4" height="3.1" rx=".4" fill="none" stroke="#ffd23f" stroke-width=".7"/>
    <circle cx="${cx}" cy="${by - 25.6}" r="3.9" fill="#f6c6a0"/>
    <g fill="#fff"><circle cx="${cx - 3.2}" cy="${by - 23.4}" r="2.3"/><circle cx="${cx + 3.2}" cy="${by - 23.4}" r="2.3"/><circle cx="${cx}" cy="${by - 21.6}" r="3.2"/>
      <circle cx="${cx - 1.8}" cy="${by - 19.6}" r="2.2"/><circle cx="${cx + 1.8}" cy="${by - 19.6}" r="2.2"/><circle cx="${cx}" cy="${by - 18.3}" r="1.9"/></g>
    <ellipse cx="${cx - 1.5}" cy="${by - 24.5}" rx="1.7" ry=".85" fill="#fff" stroke="#e4e4e4" stroke-width=".2"/><ellipse cx="${cx + 1.5}" cy="${by - 24.5}" rx="1.7" ry=".85" fill="#fff" stroke="#e4e4e4" stroke-width=".2"/>
    <circle cx="${cx - 2.6}" cy="${by - 25.4}" r=".8" fill="#f29e8e" opacity=".6"/><circle cx="${cx + 2.6}" cy="${by - 25.4}" r=".8" fill="#f29e8e" opacity=".6"/>
    <circle cx="${cx - 1.4}" cy="${by - 26.8}" r=".45" fill="#2b2b2b"/><circle cx="${cx + 1.4}" cy="${by - 26.8}" r=".45" fill="#2b2b2b"/>
    <circle cx="${cx}" cy="${by - 25.5}" r=".8" fill="#e89a7a"/>
    <path d="M${cx - 4} ${by - 29.4} Q${cx - 2} ${by - 36.4} ${cx + 4} ${by - 35.2} Q${cx + 7} ${by - 34.2} ${cx + 7.6} ${by - 31} L${cx + 4} ${by - 29.4} Z" fill="#d62828"/>
    <rect x="${cx - 4.8}" y="${by - 30.2}" width="9.6" height="2.4" rx="1.2" fill="#fff"/>
    <circle cx="${cx + 7.7}" cy="${by - 30.6}" r="1.6" fill="#fff"/>
  </g>`;
}
function reindeer(x, y, nose) {
  return `<g>
    <path d="M${x - 2} ${y + 1} l-1.2 2.6 M${x - 0.6} ${y + 1.2} l.4 2.6 M${x + 1.8} ${y + 1} l-1.4 2.4 M${x + 3} ${y + 0.8} l1.2 2.4" stroke="#6b4423" stroke-width=".55" stroke-linecap="round"/>
    <ellipse cx="${x}" cy="${y}" rx="3.4" ry="1.7" fill="#9a6634"/>
    <path d="M${x - 2.8} ${y - 0.6} L${x - 4} ${y - 2.4}" stroke="#9a6634" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="${x - 4.4}" cy="${y - 2.8}" r="1.2" fill="#9a6634"/>
    <path d="M${x - 4} ${y - 3.8} l.6 -1.8 m-.3 .8 l1 -.4 M${x - 4.9} ${y - 3.8} l-.6 -1.7 m.3 .8 l-1 -.3" stroke="#d9b98a" stroke-width=".4" stroke-linecap="round" fill="none"/>
    <circle cx="${x - 5.5}" cy="${y - 2.6}" r="${nose ? '.6' : '.35'}" fill="${nose ? '#ff2d2d' : '#3b2412'}"/>
    <circle cx="${x + 3.4}" cy="${y - 0.4}" r=".6" fill="#f3e3c8"/>
  </g>`;
}
function sleigh(x, y) {
  return `<g transform="translate(${x} ${y})"><g class="xm-fly">
    <path d="M34 6.4 Q41 1 49 5" fill="none" stroke="#ffe08a" stroke-width=".7" stroke-linecap="round" stroke-dasharray="0 1.6" opacity=".9"/>
    <path d="M3 6 L21 6.2 M13 6 L21 6.4" stroke="#ffd23f" stroke-width=".35"/>
    ${reindeer(4, 6, true)}${reindeer(13, 6.4, false)}
    <rect x="23.6" y="1.6" width="3" height="3" rx=".3" fill="#3a86ff"/><rect x="26.4" y="2.4" width="2.6" height="2.2" rx=".3" fill="#ffd23f"/><rect x="28.6" y="1.2" width="2.2" height="3.4" rx=".3" fill="#a05ad6"/>
    <path d="M21.6 4.4 L33 4.4 Q35.4 4.4 35 1.4 L34 1.2 Q34 3 32.6 3.2 L22.6 3.2 Z" fill="#b5161f"/>
    <path d="M21.4 4.4 L33.2 4.4 Q34.4 8.4 31 8.4 L23.4 8.4 Q21.4 8.4 21.4 4.4 Z" fill="#d62828"/>
    <path d="M20 10 L33.4 10 Q35.6 10 35.4 8" fill="none" stroke="#ffd23f" stroke-width=".6" stroke-linecap="round"/>
    <path d="M24 8.4 L23.4 10 M31 8.4 L31.6 10" stroke="#ffd23f" stroke-width=".5"/>
  </g></g>`;
}
function aurora() {
  return `<g class="xm-aurora">
    <path d="M-42 24 C -10 8, 20 30, 55 14 S 115 6, 142 16 L142 26 C 118 16, 88 30, 58 24 S 0 18, -42 34 Z" fill="url(#xm-aur)" opacity=".55"/>
    <path d="M-42 14 C -8 2, 30 18, 70 6 S 120 0, 142 6 L142 12 C 112 6, 84 16, 66 14 S 6 8, -42 22 Z" fill="url(#xm-aur2)" opacity=".4"/>
  </g>
  <g transform="translate(118 -1)"><g class="xm-shoot"><line x1="0" y1="0" x2="9" y2="-3" stroke="url(#xm-tail)" stroke-width=".7" stroke-linecap="round"/><circle r=".8" fill="#fff"/></g></g>`;
}
function snowfall() {
  const r = seeded(77);
  let out = '';
  for (let k = 0; k < 42; k++) {
    const x = -40 + r() * 180, s = 0.35 + r() * 0.6, dur = 7 + r() * 7;
    out += `<circle cx="${f1(x)}" cy="-8" r="${f1(s)}" fill="#fff" opacity="${f1(0.6 + r() * 0.35)}" style="animation-duration:${f1(dur)}s;animation-delay:-${f1(r() * dur)}s"/>`;
  }
  return `<g class="xm-snowfall" aria-hidden="true">${out}</g>`;
}
const GIFT_SLOTS = [-38, 4, 116, -22, 22, 98, 132, 40, 82, 62];
const GIFT_COLS = [['#e63946', '#9e1b28', '#ffd23f'], ['#3a86ff', '#174fa8', '#fff'], ['#ffd23f', '#c79100', '#e63946'], ['#a05ad6', '#5e2a8c', '#ffd23f'],
  ['#2a9d8f', '#1b6b61', '#fff'], ['#ff8fc4', '#b02a68', '#fff']];
function moreGifts(n) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const [c, d, rib] = GIFT_COLS[k % GIFT_COLS.length];
    out += gift(GIFT_SLOTS[k], 99.5 + (k % 2) * 1.6, 7 + (k % 3), 4.6 + (k % 2), c, d, rib);
  }
  return out;
}

/** Der ganze Baum mit Winterwelt als SVG (stars = Sterne des Kindes, bestimmt, was um den Baum herum dazukommt) */
export function treeSvg(balls, { sel = null, fresh = 0, stars = balls.length } = {}) {
  const firstNew = balls.length - fresh;
  const tr = tiers();
  return `<svg class="xm-tree" viewBox="-42 -6 184 114" role="img" aria-label="Weihnachtsbaum mit ${balls.length} Kugeln">
    <defs>
      <linearGradient id="xm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17244f"/><stop offset=".6" stop-color="#2d4382"/><stop offset="1" stop-color="#5670b5"/></linearGradient>
      <linearGradient id="xm-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e6f5"/></linearGradient>
      <linearGradient id="xm-leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5cbf60"/><stop offset=".45" stop-color="#2e8b3a"/><stop offset="1" stop-color="#17602a"/></linearGradient>
      <linearGradient id="xm-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6634"/><stop offset="1" stop-color="#5a3517"/></linearGradient>
      <linearGradient id="xm-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b0"/><stop offset=".5" stop-color="#ffcc33"/><stop offset="1" stop-color="#e89a00"/></linearGradient>
      <linearGradient id="xm-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3dc8a"/><stop offset="1" stop-color="#a98222"/></linearGradient>
      <radialGradient id="xm-glow"><stop offset="0" stop-color="#fff7c2" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="xm-sn" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d9ee"/></radialGradient>
      <linearGradient id="xm-aur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3ddc97" stop-opacity="0"/><stop offset=".3" stop-color="#3ddc97"/><stop offset=".65" stop-color="#4cc9f0"/><stop offset="1" stop-color="#9d6bff" stop-opacity=".2"/></linearGradient>
      <linearGradient id="xm-aur2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9d6bff" stop-opacity=".1"/><stop offset=".5" stop-color="#3ddc97"/><stop offset="1" stop-color="#3ddc97" stop-opacity="0"/></linearGradient>
      <linearGradient id="xm-tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      ${ballDefs()}${tr.defs}
    </defs>
    ${sky()}
    ${has(stars, 'nordlicht') ? aurora() : ''}
    ${has(stars, 'schlitten') ? sleigh(94, 3) : ''}
    ${ground()}${trunk()}${tr.body}
    ${gift(13, 88.5, 13, 8.5, '#e63946', '#9e1b28', '#ffd23f')}${gift(64, 90.5, 11, 6.5, '#3a86ff', '#174fa8', '#ffffff')}${gift(77.5, 92, 8, 5, '#a05ad6', '#5e2a8c', '#ffd23f')}
    ${has(stars, 'schneemann') ? snowman(-20, 97) : ''}
    ${has(stars, 'nikolaus') ? nikolaus(118, 97) : ''}
    ${has(stars, 'fink') ? `<g transform="translate(-26.5 47.6)">${finchSvg(13, 'happy', { kopf: 'muetze', hals: 'schal' })}</g>` : ''}
    ${moreGifts(giftCount(stars))}
    ${balls.map((b) => ballSvg(b, b.i === sel, b.i >= firstNew)).join('')}
    ${topStar(50, 8.5, 6.5, has(stars, 'nordlicht'))}
    ${has(stars, 'schnee') ? snowfall() : ''}
  </svg>`;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Baum mit Bedienung in `el` aufbauen. env = { pid, getState, mutate, stars, fresh, newExtras } → Aufräum-Funktion.
 * fresh = Zahl der neuen Kugeln (leuchten kurz auf).
 */
export function mountTree(el, env) {
  // fresh: neue Kugeln leuchten, bis das Kind etwas antippt; der Satz dazu bleibt stehen (sonst rutschen die Farben weg)
  const freshText = env.fresh || 0;
  const newList = env.newExtras || [];   // Winterwelt: seit dem letzten Mal dazugekommen
  const newSet = new Set(newList.map((e) => e.id));
  let sel = null, drag = null, fresh = freshText;
  const profile = () => env.getState().profiles.find((x) => x.id === env.pid) || null;
  // Änderungen sofort zeigen; gespeichert wird im Hintergrund (mutate ist asynchron)
  const local = {};
  const balls = () => treeBalls(profile(), env.stars).map((b) => (local[b.i] ? { ...b, ...local[b.i] } : b));
  const change = (b) => {
    local[b.i] = { x: b.x, y: b.y, c: b.c };
    fresh = 0;
    draw();
    env.mutate((d) => setBall(d, env.pid, b)).catch(() => {});
  };

  function draw(msg) {
    const list = balls();
    const s = env.stars;
    const status = !list.length ? 'Noch keine Kugel – hol dir deinen ersten Stern, dann hängt hier die erste!'
      : s >= MAX_BALLS ? `⭐ ${s} Sterne – dein Baum ist voll geschmückt (${MAX_BALLS} Kugeln)!`
      : `⭐ ${s} ${s === 1 ? 'Stern' : 'Sterne'} = ${list.length} ${list.length === 1 ? 'Kugel' : 'Kugeln'}`;
    const cur = sel != null ? list[sel] : null;
    // Winterwelt: nächstes Ziel und Liste aller Stufen
    const gifts = giftCount(s);
    const nextNeed = EXTRAS.find((e) => s < e.need) || (gifts < GIFT_MAX ? { icon: '🎁', name: 'ein Geschenk mehr', need: 100 + 10 * (gifts + 1) } : null);
    const next = nextNeed ? `Nächste Überraschung bei ${nextNeed.need} Sternen: ${nextNeed.icon} ${nextNeed.name} – noch ${nextNeed.need - s}!`
      : 'Deine Winterwelt ist komplett – du bist ein echter Übe-Star!';
    const goals = EXTRAS.map((e) => {
      const done = e.id === 'geschenke' ? gifts > 0 : s >= e.need;
      const isNew = newSet.has(e.id);
      const state = e.id === 'geschenke' && gifts > 0 ? `${gifts} von ${GIFT_MAX}` : done ? '✓ da' : `noch ${e.need - s}`;
      return `<li class="xm-goal${done ? ' xm-ok' : ''}${nextNeed && nextNeed.need === e.need ? ' next' : ''}">
        <span class="xm-goal-icon">${e.icon}</span><span class="xm-goal-name">${esc(e.name)}${isNew ? ' <span class="alb-new">Neu!</span>' : ''}</span>
        <span class="xm-goal-need">ab ${e.need} ⭐ · ${state}</span></li>`;
    }).join('');
    el.innerHTML = `
      <div class="xm-wrap">
        <div class="xm-pic">${treeSvg(list, { sel, fresh, stars: s })}</div>
        <div class="xm-side">
          <p class="lead"><b>${esc(status)}</b></p>
          ${freshText ? `<p class="xm-fresh">✨ ${freshText === 1 ? 'Eine neue Kugel' : `${freshText} neue Kugeln`} seit dem letzten Mal!</p>` : ''}
          ${newList.length ? `<p class="xm-fresh">✨ Neu in deiner Winterwelt: ${esc(newList.map((e) => `${e.icon} ${e.name}`).join(', '))}!</p>` : ''}
          <p class="muted">Für jeden Stern bekommt dein Baum eine Kugel. Tippe eine Kugel an und such ihr eine Farbe aus.
            Hänge sie um: mit dem Finger verschieben – oder danach eine freie Stelle am Baum antippen.</p>
          <div class="xm-colors" role="group" aria-label="Farbe der Kugel">
            ${COLORS.map((c) => `<button type="button" class="xm-color${cur && cur.c === c.id ? ' on' : ''}" data-c="${c.id}" style="--ball:${c.fill}"
              aria-label="${c.name}" aria-pressed="${!!(cur && cur.c === c.id)}" ${list.length ? '' : 'disabled'}><span></span></button>`).join('')}
          </div>
          <p class="xm-msg muted small">${esc(msg || (cur ? `Kugel ${cur.i + 1} ist ausgewählt.` : list.length ? 'Noch keine Kugel ausgewählt.' : ''))}</p>
          <h3 class="xm-world">❄️ Deine Winterwelt</h3>
          <p class="xm-next">${esc(next)}</p>
          <ul class="xm-goals">${goals}</ul>
        </div>
      </div>`;
    wire();
  }

  function toTree(svg, ev) {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const q = pt.matrixTransform(m.inverse());
    return { x: q.x, y: q.y };
  }

  function wire() {
    const svg = el.querySelector('.xm-tree');
    svg.addEventListener('pointerdown', (ev) => {
      const g = ev.target.closest('.xm-ball');
      const at = toTree(svg, ev);
      if (g) {
        const i = Number(g.dataset.i);
        const b = balls()[i];
        if (!b) return;
        // Erst beim Loslassen neu zeichnen – sonst verliert das Verschieben den Finger
        drag = { i, g, b: { ...b }, x0: at ? at.x : b.x, y0: at ? at.y : b.y, moved: false, id: ev.pointerId };
        try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
        sel = i;
        ev.preventDefault();
        return;
      }
      // freie Stelle: ausgewählte Kugel dorthin hängen
      if (sel != null && at) {
        const b = balls()[sel];
        if (b && inTree(at.x, at.y)) { b.x = at.x; b.y = at.y; change(b); return; }
        if (!inTree(at.x, at.y, 0)) { sel = null; draw(); }
        else draw('Da ist kein Platz für eine Kugel – tippe weiter innen auf den Baum.');
      }
    });
    svg.addEventListener('pointermove', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const at = toTree(svg, ev);
      if (!at) return;
      const x = drag.b.x + at.x - drag.x0, y = drag.b.y + at.y - drag.y0;
      if (Math.hypot(at.x - drag.x0, at.y - drag.y0) > 1.5) drag.moved = true;
      if (drag.moved && inTree(x, y) && drag.g) { drag.nx = x; drag.ny = y; drag.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); }
    });
    const end = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (d.moved && d.nx != null) change({ ...d.b, x: d.nx, y: d.ny });
      else { fresh = 0; draw(); }
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    el.querySelectorAll('.xm-color').forEach((btn) => btn.addEventListener('click', () => {
      if (sel == null) { draw('Tippe erst eine Kugel am Baum an – dann bekommt sie die Farbe.'); return; }
      const b = balls()[sel];
      if (!b) return;
      b.c = btn.dataset.c;
      change(b);
    }));
  }

  draw();
  return () => { drag = null; };
}
