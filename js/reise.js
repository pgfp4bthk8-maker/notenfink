// Die große Reise des Finken (seit 0.78.0, Nutzer-Wunsch 30.12.2026, Plan docs/plan-finken-reise.md): Event nach Silvester,
// 7. Januar bis 30. November. Jeder Stern bringt den Finken einen Kilometer weiter über die Landkarte (Seite #/reise).
// Ansehen ohne zu speichern, auch vor dem Start: #/reise?test=<Kilometer>
//
// Kilometer = Rückenwind (einmalig je 10 gesammelte Sterne einer, 3 bis 30) + Reise-Sterne. Reise-Sterne zählen wie beim
// Silvester-Feuerwerk bei jedem Durchgang, dasselbe Stück höchstens 3-mal am Tag (playStars in silvester.js).
// Der Übe-Verlauf behält nur die letzten 3000 Einträge – über ein ganzes Jahr zu wenig. Deshalb werden abgeschlossene Tage
// in profile.reise[Jahr].sum fest zusammengezählt (settle), nur die Tage danach kommen aus dem Verlauf. So kann der Fink
// nie zurückfallen (harte Regel 3).
//
// Speicher: profile.reise = { '2027': { sum, day, gift, at: { ort: ISO }, gold: { ort: ISO }, seen, fed } } – alles darf fehlen.

import { ORTE } from './reise-orte.js';
import { finchSvg } from './finch.js';
import { starsFor, dayKey, wholeStars } from './store.js';
import { playStars } from './silvester.js';
import { loadSettings, saveSettings } from './settings.js';

export { ORTE };
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const num = (v) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const END = ORTE[ORTE.length - 1].need, FEATHER_STEP = 50, GOLD_STARS = 2;
const fromOf = (y) => `${y}-01-07`, toOf = (y) => `${y}-11-30`;

/** Läuft die Reise gerade? 7. Januar bis 30. November */
export function reiseSeason(date = new Date()) {
  const y = date.getFullYear(), k = dayKey(date);
  return k >= fromOf(y) && k <= toOf(y);
}
const entryOf = (p, y) => {
  const r = p && isObj(p.reise) && isObj(p.reise[y]) ? p.reise[y] : {};
  return { sum: num(r.sum), day: typeof r.day === 'string' ? r.day : '', gift: Number.isInteger(r.gift) && r.gift >= 0 ? r.gift : null,
    at: isObj(r.at) ? r.at : {}, gold: isObj(r.gold) ? r.gold : {}, seen: Number.isFinite(r.seen) ? r.seen : null, fed: num(r.fed) };
};
const giftOf = (d, pid) => Math.min(30, Math.max(3, Math.floor(wholeStars(d, pid) / 10)));
const feathersAt = (km) => Math.max(0, Math.floor((km - END) / FEATHER_STEP));

/** Stand der Reise: { km, gift, stars, reached, next, at, gold, seen, feathers } */
export function reiseState(d, pid, date = new Date()) {
  const y = date.getFullYear(), p = d.profiles.find((x) => x.id === pid), r = entryOf(p, y);
  const gift = r.gift === null ? giftOf(d, pid) : r.gift;
  const stars = Math.floor(r.sum + playStars(d, pid, fromOf(y), toOf(y), r.day));
  return stateOf(gift + stars, { gift, stars, at: r.at, gold: r.gold, seen: r.seen });
}
function stateOf(km, extra) {
  return { km, reached: ORTE.filter((o) => km >= o.need).length, next: ORTE.find((o) => km < o.need) || null, feathers: feathersAt(km), ...extra };
}

/**
 * Tage abschließen, Rückenwind festhalten, neue Ankünfte und Glücksfedern eintragen (in mutate aufrufen, nur in der Reisezeit).
 * → { arrived: [Ort], feathers: Anzahl neuer }
 */
export function settleReise(d, pid, date = new Date()) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p || !reiseSeason(date)) return { arrived: [], feathers: 0 };
  const y = date.getFullYear(), r = entryOf(p, y);
  if (r.gift === null) r.gift = giftOf(d, pid);
  const y0 = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1), yesterday = dayKey(y0);
  if (yesterday > r.day) { r.sum += playStars(d, pid, fromOf(y), yesterday, r.day); r.day = yesterday; }
  const km = r.gift + Math.floor(r.sum + playStars(d, pid, fromOf(y), toOf(y), r.day));
  const at = { ...r.at }, arrived = ORTE.filter((o) => km >= o.need && !at[o.id]);
  arrived.forEach((o) => { at[o.id] = date.toISOString(); });
  const fed = feathersAt(km), feathers = Math.max(0, fed - r.fed);
  p.reise = { ...(isObj(p.reise) ? p.reise : {}), [y]: { sum: r.sum, day: r.day, gift: r.gift, at, gold: r.gold, ...(r.seen === null ? {} : { seen: r.seen }), fed: Math.max(fed, r.fed) } };
  return { arrived, feathers };
}
// Lied-Id ohne Stimme und Art: zw-bergkoenig-a, zw-bergkoenig-c, bg-bergkoenig, bergkoenig → bergkoenig
const baseSong = (id) => String(id || '').replace(/^(zw|bg)-/, '').replace(/^(.+)-[abc]$/, '$1');
/** Nach einem Durchgang (in mutate, nach dem Eintragen): Ankünfte, goldener Stempel, Federn → fürs Feier-Fenster */
export function reiseAfter(d, pid, date = new Date()) {
  if (!reiseSeason(date)) return { arrived: [], gold: [], feathers: 0 };
  const p = d.profiles.find((x) => x.id === pid), y = date.getFullYear();
  const before = entryOf(p, y), e = [...d.log].reverse().find((x) => x.p === pid);
  const news = settleReise(d, pid, date);
  const gold = [];
  if (p && e && e.total) {
    const s = starsFor(e.ok, e.total, e.tempo, !!e.help), song = baseSong(e.song);
    const open = ORTE.filter((o) => before.at[o.id] && !before.gold[o.id]);
    // Das Jagdhorn kann nur Naturtöne: Dort zählt irgendein Signal oder Jagdhorn-Stück für den nächsten offenen Ort
    // Schlagzeug (seit 0.81.0): dort zählt jede Trommel-Übung und jedes Trommel-Stück
    const hit = p.instrument === 'schlagzeug' ? (/^tr-/.test(song) ? open[0] : null) : p.instrument === 'jagdhorn' ? (/^j[sh]-/.test(song) ? open[0] : null) : open.find((o) => o.song === song);
    if (hit && s >= GOLD_STARS) { p.reise[y].gold = { ...p.reise[y].gold, [hit.id]: date.toISOString() }; gold.push(hit); }
  }
  return { ...news, gold };
}
/** Karte vom letzten Besuch bis jetzt abgeflogen (in mutate aufrufen) */
export function markReiseSeen(d, pid, km, date = new Date()) {
  const p = d.profiles.find((x) => x.id === pid), y = date.getFullYear();
  if (p && isObj(p.reise) && isObj(p.reise[y])) p.reise[y] = { ...p.reise[y], seen: km };
}

// ---------- Bilder ----------
const friendAt = (o, x = 112, y = 66) => `<g transform="translate(${x} ${y})"><g class="sv-who" data-who="friend">${o.art}</g></g>`;
/** Szene eines Orts mit Freund und Fink */
export const ortSvg = (o, finch = true) => `<svg class="rs-scene" viewBox="0 0 160 100" role="img" aria-label="${esc(`${o.name}: dein Fink besucht ${o.friend}`)}">${o.scene}
  ${finch ? `<ellipse cx="47" cy="84.6" rx="9" ry="1.6" fill="#0b1433" opacity=".22"/><g transform="translate(33 57)"><g class="sv-who" data-who="fink">${finchSvg(28, 'happy')}</g></g>` : ''}${friendAt(o)}</svg>`;

// Landkarte: unten Zuhause, oben der Mond. Wege-Punkte abwechselnd links und rechts, dazwischen weiche Bögen
const MW = 160, MH = 484, STEP = 37;
const spot = (i) => (i < 0 ? { x: 80, y: 462 } : { x: i % 2 ? 114 : 46, y: 462 - STEP * (i + 1) });
const curve = (i) => { const a = spot(i - 1), b = spot(i); return [a, { x: a.x, y: a.y - STEP * 0.55 }, { x: b.x, y: b.y + STEP * 0.55 }, b]; };
const bez = ([a, b, c, e], t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: a.x * k[0] + b.x * k[1] + c.x * k[2] + e.x * k[3], y: a.y * k[0] + b.y * k[1] + c.y * k[2] + e.y * k[3] }; };
/** Platz des Finken auf der Karte bei km Kilometern */
export function placeOf(km) {
  const i = ORTE.findIndex((o) => km < o.need);
  const from = i > 0 ? ORTE[i - 1].need : 0;
  const f = i < 0 ? spot(ORTE.length - 1) : bez(curve(i), Math.max(0, km - from) / (ORTE[i].need - from));
  // Nicht auf dem Freund landen, sondern daneben (zur Kartenmitte hin)
  ORTE.forEach((o, n) => { const s = spot(n), d = Math.hypot(f.x - s.x, f.y - s.y); if (d < 24) f.x += (s.x > 80 ? -1 : 1) * (24 - d); });
  return f;
}
const pathD = (i) => { const [a, b, c, e] = curve(i); return `M${a.x} ${a.y} C${b.x} ${b.y} ${c.x} ${c.y} ${e.x} ${e.y}`; };
const tree = (x, y, s, c = '#3f8f55') => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1" y="-2" width="2" height="5" fill="#7a5638"/><circle cy="-6" r="5.4" fill="${c}"/><circle cx="-3" cy="-3.6" r="3.6" fill="${c}"/><circle cx="3" cy="-3.6" r="3.6" fill="${c}"/></g>`;
const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1" y="-1" width="2" height="4" fill="#7a5638"/><path d="M-6 0 L0 -9 L6 0 Z M-4.6 -5 L0 -13 L4.6 -5 Z" fill="#3b7f5a"/><path d="M-2 -9.6 L0 -13 L2 -9.6 Z" fill="#fff"/></g>`;
const cloud = (x, y, s, o = 0.9) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><ellipse rx="10" ry="4"/><circle cx="-3" cy="-3" r="4.4"/><circle cx="4" cy="-4" r="5.4"/></g>`;
const wave = (x, y) => `<path d="M${x} ${y} q3 -2.4 6 0 t6 0" stroke="#d3f0fb" stroke-width="1" fill="none" stroke-linecap="round"/>`;
const mapStars = Array.from({ length: 60 }, (_, i) => `<circle ${i % 4 ? '' : `class="sv-twinkle" style="animation-delay:-${i % 7}s" `}cx="${(i * 61 + 7) % 160}" cy="${(i * 37 + 3) % 71}" r="${0.35 + (i % 3) * 0.2}" fill="#fff"/>`).join('');

function mapSvg(st, shownKm) {
  const medal = ORTE.map((o, i) => {
    const s = spot(i), has = st.km >= o.need, gold = !!st.gold[o.id];
    return `<g class="rs-stop${has ? '' : ' rs-locked'}" ${has ? `data-ort="${i}" role="button" tabindex="0"` : ''} aria-label="${esc(has ? `${o.name} – Postkarte ansehen` : `${o.name}, noch ${o.need - st.km} Kilometer`)}">
      <circle cx="${s.x}" cy="${s.y}" r="15.4" fill="${gold ? '#ffd23f' : '#fff'}"/><circle cx="${s.x}" cy="${s.y}" r="15.4" fill="none" stroke="${gold ? '#c98a12' : has ? o.color : '#9aa3b5'}" stroke-width="1.2"/>
      <clipPath id="rs-clip-${i}"><circle cx="${s.x}" cy="${s.y}" r="13.4"/></clipPath>
      <g clip-path="url(#rs-clip-${i})"><svg x="${s.x - 14}" y="${s.y - 14}" width="28" height="28" viewBox="80 26 64 64" preserveAspectRatio="xMidYMid slice">${o.scene}${friendAt(o)}</svg>
      ${has ? '' : `<circle cx="${s.x}" cy="${s.y}" r="14" fill="#2b3550" opacity=".5"/>`}</g>
      ${has ? '' : `<text x="${s.x}" y="${s.y + 4.6}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">?</text>`}
      ${gold ? `<text x="${s.x + 11}" y="${s.y - 8}" text-anchor="middle" font-size="9">🏅</text>` : ''}
      <g transform="translate(${s.x} ${s.y + 18.6})"><rect x="${-(o.name.length * 1.45 + 4)}" y="-3.6" width="${o.name.length * 2.9 + 8}" height="7.4" rx="3.7" fill="#fff" opacity=".94"/><text y="1.7" text-anchor="middle" font-size="4.8" font-weight="700" fill="#2b2b2b">${esc(o.name)}</text></g></g>`;
  }).join('');
  const roads = ORTE.map((o, i) => {
    const from = i ? ORTE[i - 1].need : 0, share = Math.min(1, Math.max(0, (st.km - from) / (o.need - from)));
    return `<path d="${pathD(i)}" stroke="#fff" stroke-width="3.4" stroke-dasharray=".1 5.4" opacity=".85"/>${share ? `<path d="${pathD(i)}" stroke="#ff9d2e" stroke-width="2.6" pathLength="100" stroke-dasharray="${share * 100} 200"/>` : ''}`;
  }).join('');
  const f = placeOf(shownKm);
  return `<svg class="rs-map" viewBox="0 0 ${MW} ${MH}" role="group" aria-label="Landkarte der Finken-Reise">
    <defs><linearGradient id="rs-land" x1="0" y1="1" x2="0" y2="0">
      ${[[0, '#e4eefc'], [0.13, '#dbe8fa'], [0.2, '#c6d9e6'], [0.25, '#a9dc93'], [0.42, '#8fd07f'], [0.5, '#8cc9a8'], [0.545, '#59b1dc'], [0.62, '#3f9fd6'], [0.655, '#f3d794'], [0.72, '#eeb95f'], [0.755, '#7cc57c'], [0.8, '#4fae69'], [0.845, '#7a86c8'], [0.9, '#2a2560'], [1, '#0e0c26']].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    <rect width="${MW}" height="${MH}" fill="url(#rs-land)"/>${mapStars}
    <circle cx="140" cy="62" r="6" fill="#e9a35c"/><ellipse cx="140" cy="62" rx="11" ry="2.4" fill="none" stroke="#f6d7ae" stroke-width="1.2" transform="rotate(-16 140 62)"/>
    ${[[14, 470, 1], [148, 466, 1.2], [22, 440, 0.8], [130, 446, 0.9], [92, 424, 1], [138, 404, 0.8], [12, 408, 1.1], [150, 432, 0.7]].map((a) => pine(...a)).join('')}
    ${[[20, 352, 1], [142, 330, 1.1], [84, 330, 0.8], [12, 300, 0.9], [150, 288, 0.8], [88, 290, 0.9]].map((a) => tree(...a)).join('')}
    ${[[12, 320, '#ff6fb5'], [96, 345, '#fff'], [148, 352, '#ffd23f'], [70, 312, '#c77dff'], [30, 330, '#fff'], [130, 300, '#ff6fb5']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${c}"/><circle cx="${x}" cy="${y}" r=".7" fill="#f2a33a"/>`).join('')}
    ${[[10, 208], [84, 214], [140, 196], [20, 188], [70, 192], [100, 200], [138, 216], [8, 226]].map((a) => wave(...a)).join('')}
    <g transform="translate(86 226)"><path d="M-6 0 H6 L4 4 H-4 Z" fill="#8a5a3a"/><path d="M0 0 V-9 L6 -2 Z" fill="#fff" stroke="#8a5a3a" stroke-width=".6"/></g>
    ${[[14, 142], [90, 134], [146, 152]].map(([x, y]) => `<g transform="translate(${x} ${y})" stroke="#4c9e4a" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M0 4 V-8 M0 -1 H-4 V-5 M0 1 H4 V-3"/></g>`).join('')}
    ${[[16, 100, 1, '#2c7d48'], [86, 104, 0.9, '#2c7d48'], [148, 96, 1.1, '#2c7d48']].map((a) => tree(...a)).join('')}
    ${cloud(84, 384, 0.9)}${cloud(134, 366, 0.7)}${cloud(20, 270, 0.9)}${cloud(134, 250, 0.8)}${cloud(24, 160, 0.7, 0.7)}
    <g fill="none" stroke-linecap="round">${roads}</g>
    <g transform="translate(80 470)"><rect x="-9" y="-6" width="18" height="12" fill="#f7d9a8"/><path d="M-12 -5 L0 -15 L12 -5 Z" fill="#c9443e"/><path d="M-7 -9.2 L0 -15 L7 -9.2 L0 -11.4 Z" fill="#fff"/><rect x="-2.4" y="-1" width="4.8" height="7" rx="1" fill="#7a5638"/><circle cy="-7" r="1.6" fill="#fff6d0"/></g>
    ${medal}
    <g id="rs-finch" transform="translate(${f.x.toFixed(2)} ${f.y.toFixed(2)})"><g class="rs-bob"><ellipse cy="7" rx="6" ry="1.2" fill="#0b1433" opacity=".25"/><g transform="translate(-10 -13)">${finchSvg(20, 'happy')}</g></g></g>
  </svg>`;
}

// ---------- Ton (Einstellung wie beim Feuerwerk: fireSound); klingt nur auf dieser Seite, nie beim Üben ----------
function createVoice() {
  let ctx = null;
  const unlock = () => { try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch (e) { ctx = null; } };
  const tone = (hz, to, delay, dur, type, vol) => {
    if (!ctx || !loadSettings().fireSound) return;
    const t = ctx.currentTime + 0.03 + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  };
  const LOUD = { sine: 0.2, triangle: 0.18, square: 0.05, sawtooth: 0.06 };
  return { unlock, tone,
    friend: (o) => o.voice.forEach(([a, b, at, dur, type]) => tone(a, b, at, dur, type, LOUD[type])),
    chirp: () => [[2300, 3300, 0], [2800, 3600, 0.13], [3300, 2500, 0.26]].forEach(([a, b, at]) => tone(a, b, at, 0.11, 'sine', 0.12)),
    // Anfang eines Lieds als Glockenspiel: notes = [{ m, at, dur }] in Sekunden
    tune: (notes) => notes.forEach((n) => { const f = 440 * Math.pow(2, (n.m - 69) / 12); tone(f, f, n.at, Math.max(0.5, n.dur * 1.3), 'sine', 0.2); tone(f * 2.76, f * 2.76, n.at, 0.3, 'sine', 0.04); }),
    close() { if (ctx) { try { ctx.close(); } catch (e) { /* schon zu */ } ctx = null; } } };
}
// Die ersten Töne eines Lieds aus seinem Notentext (abcjs), eine angenehme Lage höher
function firstNotes(abc, qpm, want = 12) {
  try {
    const v = window.ABCJS.renderAbc('*', abc)[0], tr = v.setUpAudio({ chordsOff: true }).tracks[0].filter((x) => x.cmd === 'note').slice(0, want);
    if (!tr.length) return [];
    const mean = tr.reduce((s, n) => s + n.pitch, 0) / tr.length, up = 12 * Math.round((76 - mean) / 12), sec = 240 / qpm, t0 = tr[0].start;
    return tr.map((n) => ({ m: n.pitch + up, at: (n.start - t0) * sec, dur: n.duration * sec }));
  } catch (e) { return []; }
}

/** Seite #/reise. env = { profile, mutate, getState, songId(id) → Id für dieses Instrument oder null, songFor(id), test: km | null } → Aufräum-Funktion */
export function viewReise(root, env) {
  const p = env.profile;
  const bar = '<header class="bar"><a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a><h1 class="bar-title">🗺️ Die große Reise des Finken</h1></header>';
  if (!p) { root.innerHTML = `${bar}<main class="ear"><p>Erst ein Profil anlegen.</p></main>`; return () => {}; }
  const test = env.test, on = reiseSeason();
  let st = test !== null ? stateOf(test, { gift: 3, stars: Math.max(0, test - 3), at: {}, gold: test > 100 ? { winterwald: 'x', faschingsstadt: 'x' } : {}, seen: Math.max(0, test - 25) }) : reiseState(env.getState(), p.id);
  if (test === null && !on && !(p.reise && isObj(p.reise) && isObj(p.reise[new Date().getFullYear()]))) {
    root.innerHTML = `${bar}<main class="ear rs"><section class="sv-box rs-wait">${finchSvg(150, 'happy')}<p class="lead">Dein Fink packt schon seinen Koffer!</p>
      <p>Am <b>7. Januar</b> geht es los: vom Winterwald über das Meer bis zum Mond. Jeder Stern bringt ihn einen Kilometer weiter.</p></section></main>`;
    return () => {};
  }
  const start = st.seen === null ? 0 : Math.min(st.seen, st.km);
  const fresh = ORTE.map((o, i) => i).filter((i) => ORTE[i].need > start && ORTE[i].need <= st.km);
  if (test === null) env.mutate((d) => { settleReise(d, p.id); markReiseSeen(d, p.id, st.km); }).catch(() => {});
  const golds = ORTE.filter((o) => st.gold[o.id]).length;
  const from = st.next ? (st.reached ? ORTE[st.reached - 1].need : 0) : 0;
  const km = (n) => `${n} Kilometer`;
  root.innerHTML = `${bar}
    <main class="ear rs">
      <section class="sv-box rs-head">
        <p class="lead"><b>${km(st.km)}</b> geflogen · <b>${st.reached} von ${ORTE.length}</b> Orten · 🏅 ${golds}${st.feathers ? ` · 🪶 ${st.feathers}` : ''}</p>
        ${st.next ? `<p class="xm-next">${on || test !== null ? `Noch ${km(st.next.need - st.km)} bis zum nächsten Ort: ${esc(st.next.name)}!` : `Der Fink macht Winterpause. Nächster Ort wäre: ${esc(st.next.name)}.`}</p>
          <span class="goal-bar rs-bar"><i style="width:${Math.round(100 * (st.km - from) / (st.next.need - from))}%"></i></span>`
          : `<p class="xm-next">Dein Fink ist auf dem Mond! 🌙 Noch ${km(END + FEATHER_STEP * (st.feathers + 1) - st.km)} bis zur nächsten Glücksfeder 🪶.</p>`}
        <div class="rs-stamps" role="group" aria-label="Stempelheft">${ORTE.map((o, i) => (st.km >= o.need
          ? `<button type="button" class="rs-stamp${st.gold[o.id] ? ' gold' : ''}" data-ort="${i}" style="--c:${o.color}" aria-label="${esc(o.name)}: Postkarte ansehen"><svg viewBox="80 26 64 64" aria-hidden="true">${o.scene}${friendAt(o)}</svg></button>`
          : '<span class="rs-stamp empty" aria-hidden="true">?</span>')).join('')}</div>
        <div class="sv-row rs-tools"><button class="chip" type="button" id="rs-find">🐦 Zu meinem Finken</button><button class="chip" type="button" id="rs-sound"></button></div>
      </section>
      <div class="rs-mapbox" id="rs-mapbox">${mapSvg(st, start)}</div>
      <p class="muted sv-rule">So geht es: Jeder Stern ist ein Kilometer – bei jedem Durchgang, auch bei Stücken, die du schon kannst, dasselbe Stück bis zu 3-mal am Tag.
        ${st.gift} Kilometer hat dir der Rückenwind zum Start geschenkt${st.gift > 3 ? ' – für die Sterne, die du schon gesammelt hattest' : ''}. An jedem Ort wartet eine Postkarte. Für den goldenen Stempel 🏅 spielst du das Lied des Orts mit mindestens 2 Sternen.</p>
    </main>
    <div class="rs-post" id="rs-post" role="dialog" aria-modal="true" hidden></div>`;
  const $ = (s) => root.querySelector(s), voice = createVoice(), post = $('#rs-post'), finch = $('#rs-finch');
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let raf = 0, bubble = 0, queue = [], gone = false;
  const put = (k) => { const f = placeOf(k); finch.setAttribute('transform', `translate(${f.x.toFixed(2)} ${f.y.toFixed(2)})`); };
  const showFinch = (behavior = 'smooth') => { const b = finch.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + b.top + b.height / 2 - window.innerHeight / 2, behavior }); };
  const paintSound = () => { const s = loadSettings().fireSound; $('#rs-sound').textContent = s ? '🔊 Ton an' : '🔇 Ton aus'; $('#rs-sound').setAttribute('aria-pressed', s); };
  const closePost = () => { post.hidden = true; post.innerHTML = ''; clearTimeout(bubble); if (queue.length) openPost(queue.shift(), true); };

  function openPost(i, isNew = false) {
    const o = ORTE[i], id = env.songId(o.song), song = id && env.songFor(id), gold = !!st.gold[o.id];
    post.innerHTML = `<div class="rs-paper">
      <button class="rs-close" type="button" aria-label="Schließen">✕</button>
      ${isNew ? '<p class="ch-kicker">🗺️ Angekommen!</p>' : ''}
      <h2>${esc(o.name)}</h2>
      <div class="rs-pic">${ortSvg(o)}<div class="sv-bubble" hidden aria-live="polite"></div></div>
      <div class="rs-text"><p class="rs-letter">Hallo ${esc(p.name)},<br>${esc(o.card)}<br><b>Dein Fink</b></p>
        <span class="rs-mark${gold ? ' gold' : ''}" style="--c:${o.color}" aria-label="${gold ? 'Goldener Stempel' : 'Stempel'}">${gold ? '🏅' : '🐦'}<small>${esc(o.name)}</small></span></div>
      <p class="rs-fact">💡 ${esc(o.fact)}</p>
      <p class="muted">Tippe ${esc(o.friend)} und deinen Finken an!</p>
      <div class="sv-row rs-act">
        ${song ? `<button class="chip" type="button" id="rs-tune">🔔 Lied anhören</button><a class="btn" href="#/lied/${esc(id)}">🎵 ${esc(song.title.replace(/ · Stimme A$/, ''))} spielen ›</a>` : '<a class="btn" href="#/">🎵 Etwas spielen ›</a>'}
      </div>
      <p class="muted">${gold ? '🏅 Goldener Stempel – das Lied kannst du!' : song ? `Für den goldenen Stempel 🏅: Spiel das Lied mit mindestens ${GOLD_STARS} Sternen.` : `Für den goldenen Stempel 🏅: Spiel ein ${p.instrument === 'schlagzeug' ? 'Trommel' : 'Jagdhorn'}-Stück mit mindestens ${GOLD_STARS} Sternen.`}</p>
      <button class="play" type="button" id="rs-ok">${queue.length ? 'Nächste Postkarte ›' : 'Weiter'}</button></div>`;
    post.hidden = false;
    post.scrollTop = 0;
    const bub = post.querySelector('.sv-bubble'), pic = post.querySelector('.rs-pic');
    const say = (el, text) => {
      const r = el.getBoundingClientRect(), b = pic.getBoundingClientRect();
      bub.textContent = text; bub.hidden = false;
      bub.style.left = `${Math.min(70, Math.max(30, ((r.left + r.width / 2 - b.left) / b.width) * 100))}%`;
      bub.style.top = `${Math.max(18, ((r.top - b.top) / b.height) * 100)}%`;
      clearTimeout(bubble); bubble = setTimeout(() => { bub.hidden = true; }, 2200);
    };
    let n = 0;
    pic.addEventListener('pointerdown', (e) => {
      const w = e.target.closest && e.target.closest('[data-who]');
      if (!w) return;
      voice.unlock();
      w.classList.remove('sv-hop'); w.getBoundingClientRect(); w.classList.add('sv-hop');
      if (w.dataset.who === 'fink') { voice.chirp(); say(w, ['Piep! Schön hier!', 'Wohin fliegen wir als Nächstes?', 'Danke für jeden Stern!'][n++ % 3]); }
      else { voice.friend(o); say(w, o.say[n++ % o.say.length]); }
    });
    if (song) post.querySelector('#rs-tune').addEventListener('click', (e) => {
      voice.unlock();
      const notes = firstNotes(song.abc, song.qpm);
      voice.tune(notes);
      const last = notes[notes.length - 1], b = e.currentTarget;
      if (last) { b.disabled = true; setTimeout(() => { b.disabled = false; }, (last.at + last.dur) * 1000); }
    });
    post.querySelector('#rs-ok').addEventListener('click', closePost);
    post.querySelector('.rs-close').addEventListener('click', () => { queue = []; closePost(); });
    post.querySelector('#rs-ok').focus({ preventScroll: true });
  }

  const openFrom = (e) => { const b = e.target.closest && e.target.closest('[data-ort]'); if (b) { voice.unlock(); openPost(Number(b.dataset.ort)); } };
  $('.rs-stamps').addEventListener('click', openFrom);
  $('#rs-mapbox').addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('#rs-finch')) { voice.unlock(); voice.chirp(); const b = finch.firstElementChild; b.classList.remove('sv-hop'); b.getBoundingClientRect(); b.classList.add('sv-hop'); return; }
    openFrom(e);
  });
  $('#rs-mapbox').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFrom(e); } });
  $('#rs-find').addEventListener('click', () => showFinch());
  $('#rs-sound').addEventListener('click', () => { saveSettings({ fireSound: !loadSettings().fireSound }); voice.unlock(); paintSound(); });
  const onKey = (e) => { if (e.key === 'Escape' && !post.hidden) { queue = []; closePost(); } };
  document.addEventListener('keydown', onKey);
  paintSound();

  // Vom letzten Besuch bis heute fliegen, danach die neuen Postkarten zeigen
  const arrive = () => { if (gone) return; put(st.km); queue = fresh.slice(); if (queue.length && post.hidden) openPost(queue.shift(), true); };
  const fly = () => {
    if (gone) return;
    if (st.km <= start || calm) { arrive(); showFinch(); return; }
    showFinch();
    const ms = Math.min(7000, 1500 + (st.km - start) * 45), t0 = performance.now() + 900;
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms)), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2;
      put(start + (st.km - start) * e);
      if (t > 0 && post.hidden) showFinch('instant');
      if (t < 1) raf = requestAnimationFrame(step); else arrive();
    };
    raf = requestAnimationFrame(step);
  };
  const timer = setTimeout(fly, 500);
  // Wer selbst scrollt, dem reißt die Karte nicht aus der Hand: Flug sofort beenden
  const grab = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; put(st.km); } };
  $('#rs-mapbox').addEventListener('touchmove', grab, { passive: true });
  window.addEventListener('wheel', grab, { passive: true });
  return () => { gone = true; clearTimeout(timer); clearTimeout(bubble); if (raf) cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); window.removeEventListener('wheel', grab); voice.close(); };
}
