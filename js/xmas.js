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
  { id: 'rot', name: 'Rot', fill: '#d7263d' },
  { id: 'gold', name: 'Gold', fill: '#f5b700' },
  { id: 'blau', name: 'Blau', fill: '#2b6fe0' },
  { id: 'silber', name: 'Silber', fill: '#c8d0d8' },
  { id: 'lila', name: 'Lila', fill: '#8e44ad' },
  { id: 'rosa', name: 'Rosa', fill: '#ff6fae' },
  { id: 'orange', name: 'Orange', fill: '#ff8a1f' },
  { id: 'weiss', name: 'Weiß', fill: '#ffffff' },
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

const star = (cx, cy, r) => {
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="#ffd23f" stroke="#e0a800" stroke-width=".6" stroke-linejoin="round"/>`;
};
const tierPath = (t) => {
  const l = 50 - t.hb, r = 50 + t.hb;
  // leicht gewellte Unterkante, damit es nach Zweigen aussieht
  const waves = 4, w = (r - l) / waves;
  let base = `L${r} ${t.by}`;
  for (let k = waves - 1; k >= 0; k--) base += ` Q${(l + w * (k + 0.5)).toFixed(1)} ${t.by + 3} ${(l + w * k).toFixed(1)} ${t.by}`;
  return `<path d="M50 ${t.ay} ${base} Z" fill="#2e7d32" stroke="#1b5e20" stroke-width=".8" stroke-linejoin="round"/>`;
};
function ballSvg(b, sel, fresh) {
  const col = colorById(b.c) || COLORS[0];
  return `<g class="xm-ball${sel ? ' sel' : ''}${fresh ? ' xm-new' : ''}" data-i="${b.i}" transform="translate(${b.x} ${b.y})">
    <circle r="5.5" fill="transparent"/>
    ${sel ? `<circle r="${R + 1.6}" fill="none" stroke="#fff" stroke-width="1.1"/><circle r="${R + 1.6}" fill="none" stroke="#ff8a1f" stroke-width=".7" stroke-dasharray="1.4 1"/>` : ''}
    <rect x="-.9" y="${-R - 1}" width="1.8" height="1.3" rx=".3" fill="#b08d2f"/>
    <circle r="${R}" fill="${col.fill}" stroke="rgba(0,0,0,.28)" stroke-width=".4"/>
    <circle cx="-1.1" cy="-1.1" r="1" fill="#fff" opacity=".6"/>
  </g>`;
}
/** Der ganze Baum als SVG */
export function treeSvg(balls, { sel = null, fresh = 0 } = {}) {
  const firstNew = balls.length - fresh;
  return `<svg class="xm-tree" viewBox="0 0 100 104" role="img" aria-label="Weihnachtsbaum mit ${balls.length} Kugeln">
    <ellipse cx="50" cy="98" rx="40" ry="4.5" fill="#eef4fb"/>
    <rect x="45" y="86" width="10" height="12" rx="1.5" fill="#7a4a24"/>
    ${[...TIERS].reverse().map(tierPath).join('')}
    ${balls.map((b) => ballSvg(b, b.i === sel, b.i >= firstNew)).join('')}
    ${star(50, 8.5, 6.5)}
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
