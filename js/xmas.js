// Weihnachtsbaum im Fink-Album (seit 0.32.0, Wunsch des Nutzers 06.12.2026: Weihnachts-Special zu den Sternen).
// Für jeden Stern hängt automatisch eine Kugel am Baum. Das Kind darf jede Kugel antippen, ihr eine Farbe geben und
// sie an einen anderen Platz schieben (oder: Kugel antippen, dann eine freie Stelle am Baum antippen).
// Zu sehen vom 1. Dezember bis 6. Januar (Heilige Drei Könige); die Kugeln bleiben gespeichert fürs nächste Jahr.
// Zum Prüfen außerhalb der Zeit: #/album?weihnachten
//
// Speicher je Profil: profile.xmas = { balls: { "<Nummer>": { x, y, c } }, seen } – darf fehlen (ältere Stände,
// Sicherungen). Gespeichert wird nur, was das Kind geändert hat; sonst gelten Platz und Farbe aus SPOTS/COLORS.
// Nimmt die Zahl der Sterne ab (eigenes Stück gelöscht), werden einfach weniger Kugeln gezeigt.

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

/** Weihnachtszeit: 1. Dezember bis 6. Januar */
export function xmasSeason(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  return m === 12 || (m === 1 && d <= 6);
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
  if (e) e.seen = Math.min(MAX_BALLS, Math.floor(stars) || 0);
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
  for (let k = 0; k < 34; k++) {
    const x = -5 + r() * 110, y = -5 + r() * 92, s = 0.25 + r() * 0.6;
    flakes += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}" fill="#fff" opacity="${f1(0.35 + r() * 0.55)}"/>`;
  }
  return `<rect x="-6" y="-6" width="112" height="114" rx="5" fill="url(#xm-sky)"/>
    <circle cx="9" cy="8" r="5.2" fill="#fdf3c4" opacity=".95"/><circle cx="11.2" cy="6.6" r="4.6" fill="#17244f"/>
    ${flakes}`;
}
function ground() {
  return `<path d="M-6 91 Q 14 85 34 90 T 72 89 T 106 88 L106 108 L-6 108 Z" fill="url(#xm-snow)"/>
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
function topStar(cx, cy, r) {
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
  return `<circle cx="${cx}" cy="${cy}" r="${f1(r * 2.1)}" fill="url(#xm-glow)"/>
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
/** Der ganze Baum als SVG */
export function treeSvg(balls, { sel = null, fresh = 0 } = {}) {
  const firstNew = balls.length - fresh;
  const tr = tiers();
  return `<svg class="xm-tree" viewBox="-6 -6 112 114" role="img" aria-label="Weihnachtsbaum mit ${balls.length} Kugeln">
    <defs>
      <linearGradient id="xm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17244f"/><stop offset=".6" stop-color="#2d4382"/><stop offset="1" stop-color="#5670b5"/></linearGradient>
      <linearGradient id="xm-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9e6f5"/></linearGradient>
      <linearGradient id="xm-leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5cbf60"/><stop offset=".45" stop-color="#2e8b3a"/><stop offset="1" stop-color="#17602a"/></linearGradient>
      <linearGradient id="xm-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6634"/><stop offset="1" stop-color="#5a3517"/></linearGradient>
      <linearGradient id="xm-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b0"/><stop offset=".5" stop-color="#ffcc33"/><stop offset="1" stop-color="#e89a00"/></linearGradient>
      <linearGradient id="xm-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3dc8a"/><stop offset="1" stop-color="#a98222"/></linearGradient>
      <radialGradient id="xm-glow"><stop offset="0" stop-color="#fff7c2" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe27a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
      ${ballDefs()}${tr.defs}
    </defs>
    ${sky()}${ground()}${trunk()}${tr.body}
    ${gift(13, 88.5, 13, 8.5, '#e63946', '#9e1b28', '#ffd23f')}${gift(64, 90.5, 11, 6.5, '#3a86ff', '#174fa8', '#ffffff')}${gift(77.5, 92, 8, 5, '#a05ad6', '#5e2a8c', '#ffd23f')}
    ${balls.map((b) => ballSvg(b, b.i === sel, b.i >= firstNew)).join('')}
    ${topStar(50, 8.5, 6.5)}
  </svg>`;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Baum mit Bedienung in `el` aufbauen. env = { pid, getState, mutate, stars, fresh } → Aufräum-Funktion.
 * fresh = Zahl der neuen Kugeln (leuchten kurz auf).
 */
export function mountTree(el, env) {
  // fresh: neue Kugeln leuchten, bis das Kind etwas antippt; der Satz dazu bleibt stehen (sonst rutschen die Farben weg)
  const freshText = env.fresh || 0;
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
      : s > MAX_BALLS ? `Dein Baum ist voll geschmückt – ${MAX_BALLS} Kugeln! Du hast sogar ${s} Sterne.`
      : `⭐ ${s} ${s === 1 ? 'Stern' : 'Sterne'} = ${list.length} ${list.length === 1 ? 'Kugel' : 'Kugeln'}`;
    const cur = sel != null ? list[sel] : null;
    el.innerHTML = `
      <div class="xm-wrap">
        <div class="xm-pic">${treeSvg(list, { sel, fresh })}</div>
        <div class="xm-side">
          <p class="lead"><b>${esc(status)}</b></p>
          ${freshText ? `<p class="xm-fresh">✨ ${freshText === 1 ? 'Eine neue Kugel' : `${freshText} neue Kugeln`} seit dem letzten Mal!</p>` : ''}
          <p class="muted">Für jeden Stern bekommt dein Baum eine Kugel. Tippe eine Kugel an und such ihr eine Farbe aus.
            Hänge sie um: mit dem Finger verschieben – oder danach eine freie Stelle am Baum antippen.</p>
          <div class="xm-colors" role="group" aria-label="Farbe der Kugel">
            ${COLORS.map((c) => `<button type="button" class="xm-color${cur && cur.c === c.id ? ' on' : ''}" data-c="${c.id}" style="--ball:${c.fill}"
              aria-label="${c.name}" aria-pressed="${!!(cur && cur.c === c.id)}" ${list.length ? '' : 'disabled'}><span></span></button>`).join('')}
          </div>
          <p class="xm-msg muted small">${esc(msg || (cur ? `Kugel ${cur.i + 1} ist ausgewählt.` : list.length ? 'Noch keine Kugel ausgewählt.' : ''))}</p>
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
