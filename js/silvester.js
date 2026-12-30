// Silvester-Feuerwerk (seit 0.77.0, Nutzer-Wunsch 30.12.2026, Plan docs/plan-silvester.md): löst nach Weihnachten den
// Weihnachtsbaum ab, 27. Dezember bis 6. Januar. Seite #/silvester, zum Prüfen außerhalb der Zeit: #/silvester?test
//
// Raketen = Startgeschenk (je 10 gesammelte Sterne eine, mindestens START_MIN) + Event-Sterne. Event-Sterne zählen bei
// JEDEM Durchgang in der Event-Zeit (nicht nur beim besten Ergebnis je Lied) – sonst hätten Kinder mit vielen Sternen
// kaum noch etwas zu gewinnen. Dasselbe Stück zählt höchstens DAY_MAX-mal am Tag. Alles wird aus dem Übe-Verlauf
// gerechnet; gespeichert wird nur, was das Kind schon gesehen hat (profile.silvester, darf fehlen).
// Raketen werden nie verbraucht: In der großen Show steigen alle, einzelne darf das Kind beliebig oft starten.

import { finchSvg, finchWear } from './finch.js';
import { starsFor, dayKey, wholeStars } from './store.js';
import { loadSettings, saveSettings } from './settings.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const START_MIN = 3, DAY_MAX = 3, PLAIN_MS = 30000;
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Läuft das Event gerade? 27. Dezember bis 6. Januar */
export function silvesterSeason(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  return (m === 12 && d >= 27) || (m === 1 && d <= 6);
}
/** Neues Jahr, um das es geht (im Dezember ab dem 27. schon das nächste) */
export const silvesterYear = (date = new Date()) => date.getFullYear() + (date.getMonth() === 11 && date.getDate() >= 27 ? 1 : 0);

/**
 * Sterne aller Durchgänge von Tag from bis Tag to (nur Tage nach after): die besten DAY_MAX Durchgänge je Stück und Tag;
 * ohne Zuhören ab 30 s ein Stern. Auch für die Finken-Reise (js/reise.js). Kann auf .5 enden.
 */
export function playStars(d, pid, from, to, after = '') {
  const by = {};
  d.log.forEach((e) => {
    if (e.p !== pid || !(e.day >= from && e.day <= to && e.day > after)) return;
    const s = e.total ? starsFor(e.ok, e.total, e.tempo, !!e.help) : (e.ms >= PLAIN_MS ? 1 : 0);
    if (s) (by[`${e.day}|${e.song}`] = by[`${e.day}|${e.song}`] || []).push(s);
  });
  return Object.values(by).reduce((sum, l) => sum + l.sort((a, b) => b - a).slice(0, DAY_MAX).reduce((a, b) => a + b, 0), 0);
}
/** Event-Sterne des Feuerwerks */
export function eventStars(d, pid, date = new Date()) {
  const y = silvesterYear(date);
  return Math.floor(playStars(d, pid, `${y - 1}-12-27`, `${y}-01-06`));
}

// Freischaltungen nach Event-Sternen: für alle Kinder gleich, egal wie viele Sterne sie vorher hatten
export const UNLOCKS = [
  { id: 'wunderkerze', need: 3, icon: '✨', name: 'Wunderkerze für deinen Fink' },
  { id: 'ring', need: 6, icon: '⭕', name: 'Ring-Raketen', shape: true },
  { id: 'igel', need: 9, icon: '🦔', name: 'Der Igel kommt zum Zuschauen' },
  { id: 'schwein', need: 12, icon: '🐷', name: 'Glücksschwein' },
  { id: 'herz', need: 18, icon: '❤️', name: 'Herz-Raketen', shape: true },
  { id: 'regen', need: 25, icon: '🌠', name: 'Goldregen-Raketen', shape: true },
  { id: 'hase', need: 30, icon: '🐰', name: 'Das Häschen kommt dazu' },
  { id: 'klee', need: 35, icon: '🍀', name: 'Glücksklee' },
  { id: 'stern', need: 45, icon: '⭐', name: 'Stern-Raketen', shape: true },
  { id: 'laternen', need: 60, icon: '🏮', name: 'Himmelslaternen' },
  { id: 'note', need: 75, icon: '🎵', name: 'Noten-Raketen', shape: true },
  { id: 'fest', need: 90, icon: '🏘️', name: 'Die ganze Stadt feiert' },
  { id: 'fink', need: 110, icon: '🐦', name: 'Finken-Raketen', shape: true },
  { id: 'finale', need: 130, icon: '🎇', name: 'Riesen-Finale' },
];
const GOLD_FROM = UNLOCKS[UNLOCKS.length - 1].need, GOLD_STEP = 20;
export const goldRockets = (e) => Math.max(0, Math.floor((e - GOLD_FROM) / GOLD_STEP));

/** Stand eines Profils: { gift, stars (Event), rockets, got: Set, gold } */
export function silvesterState(d, pid, date = new Date()) {
  const total = wholeStars(d, pid), stars = eventStars(d, pid, date);
  const gift = Math.max(START_MIN, Math.floor(total / 10));
  return { total, gift, stars, rockets: gift + stars, gold: goldRockets(stars), got: new Set(UNLOCKS.filter((u) => stars >= u.need).map((u) => u.id)) };
}
const seenOf = (p, date) => (p && isObj(p.silvester) && p.silvester.year === silvesterYear(date) ? p.silvester : {});
/** Neu seit dem letzten Besuch: { rockets, unlocks } */
export function silvesterNews(p, st, date = new Date()) {
  const s = seenOf(p, date), r = Number.isInteger(s.rockets) ? s.rockets : 0, e = Number.isInteger(s.stars) ? s.stars : 0;
  return { first: !s.year, rockets: Math.max(0, st.rockets - r), unlocks: UNLOCKS.filter((u) => st.stars >= u.need && e < u.need) };
}
/** Als gesehen merken (in mutate aufrufen) */
export function markSilvesterSeen(d, pid, st, date = new Date()) {
  const p = d.profiles.find((x) => x.id === pid);
  if (p) p.silvester = { ...(isObj(p.silvester) ? p.silvester : {}), year: silvesterYear(date), rockets: st.rockets, stars: st.stars };
}
// Selbst zusammengestellte Show: profile.silvester.show = [[Form, Farbe], …], darf fehlen
const OWN_MAX = 16;
const ownShow = (p, okShape) => (p && isObj(p.silvester) && Array.isArray(p.silvester.show) ? p.silvester.show : [])
  .filter((x) => Array.isArray(x) && okShape(x[0]) && COLORS.some((c) => c[0] === x[1])).slice(0, OWN_MAX);
function saveOwn(d, pid, list) {
  const p = d.profiles.find((x) => x.id === pid);
  if (p) p.silvester = { ...(isObj(p.silvester) ? p.silvester : {}), show: list };
}
/** Neu erreichte Freischaltungen zwischen zwei Event-Ständen, für das Feier-Fenster */
export function silvesterCrossed(before, now) {
  const list = UNLOCKS.filter((u) => before < u.need && now >= u.need).map((u) => ({ icon: u.icon, name: u.name, need: u.need }));
  if (goldRockets(now) > goldRockets(before)) list.push({ icon: '🏆', name: 'Eine goldene Rakete', need: GOLD_FROM + GOLD_STEP * goldRockets(now) });
  return list;
}

// ---------- Bild: Winternacht über der Stadt (viewBox 160 × 116, vorn ein zugefrorener See) ----------
// Wer sich antippen lässt, steckt in who(): äußeres g = Platz, inneres g = Bewegung (CSS-Transform würde den Platz überschreiben)
const who = (id, x, y, art) => `<g transform="translate(${x} ${y})"><g class="sv-who" data-who="${id}">${art}</g></g>`;
const f1 = (v) => String(Math.round(v * 10) / 10);
function rnd(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function house(x, y, w, h, roof, col, lit, r) {
  let win = '';
  for (let i = 0; i < Math.floor(w / 5); i++) for (let k = 0; k < Math.floor(h / 6); k++) {
    const on = lit || r() > 0.55;
    win += `<rect x="${f1(x + 1.8 + i * 5)}" y="${f1(y - h + 2 + k * 6)}" width="2.2" height="2.8" rx=".3" fill="${on ? '#ffd97a' : '#26335a'}"/>`;
  }
  return `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${col}"/>
    <path d="M${x - 1.2} ${y - h} L${f1(x + w / 2)} ${y - h - roof} L${x + w + 1.2} ${y - h} Z" fill="#3b4a78"/>
    <path d="M${x - 1.2} ${y - h} L${f1(x + w / 2)} ${y - h - roof} L${x + w + 1.2} ${y - h} L${f1(x + w / 2)} ${f1(y - h - roof + 2)} Z" fill="#e9f1ff"/>${win}`;
}
const PIG = `<ellipse cx="0" cy="8.4" rx="8" ry="1.2" fill="#0b1433" opacity=".25"/>
  <path d="M7 1.5 q3 -1.6 2 -3.4 q-1.6 -.4 -1 1.4" fill="none" stroke="#e58aa5" stroke-width=".9" stroke-linecap="round"/>
  <rect x="-4.6" y="4.6" width="2.3" height="3.8" rx=".9" fill="#e58aa5"/><rect x="3" y="4.6" width="2.3" height="3.8" rx=".9" fill="#e58aa5"/>
  <ellipse cx="1" cy="1.6" rx="7" ry="5.2" fill="#f7a8bd"/><circle cx="-5" cy="-.4" r="4.1" fill="#f9b6c8"/>
  <path d="M-8 -3 l-.6 -2.9 2.9 1.2 Z M-3.6 -4 l2 -2.2 .7 3 Z" fill="#e58aa5"/>
  <ellipse cx="-7.2" cy=".6" rx="1.9" ry="1.5" fill="#e58aa5"/><circle cx="-7.8" cy=".6" r=".35" fill="#7a3048"/><circle cx="-6.6" cy=".6" r=".35" fill="#7a3048"/>
  <circle cx="-6" cy="-1.8" r=".55" fill="#2b2b2b"/><circle cx="-3.3" cy="-1.6" r=".55" fill="#2b2b2b"/>
  <path d="M-3.6 3.2 q2.6 1.6 5 .2" fill="none" stroke="#3bb273" stroke-width="1.3" stroke-linecap="round"/>`;
const IGEL = `<ellipse cy="5.6" rx="6.4" ry="1" fill="#0b1433" opacity=".25"/><path d="M-6.4 5 L-7 1.6 L-5.6 1.6 L-5.8 -1.4 L-3.8 -.6 L-3 -3.4 L-1.2 -1.8 L.6 -4 L1.8 -1.8 L3.8 -2.6 L3.9 0 L5.6 1 L4 5 Z" fill="#7a5638"/>
  <path d="M1.6 5 Q1 .2 4 .4 Q6.6 1 8.6 3.6 Q8 5 5.8 5 Z" fill="#e9c79f"/><circle cx="8.6" cy="3.5" r=".75" fill="#2b2b2b"/><circle cx="5" cy="2.3" r=".55" fill="#2b2b2b"/><circle cx="4" cy="3.7" r=".7" fill="#f2a08a" opacity=".7"/>
  <path d="M1.2 3.6 q1.6 1.4 1.2 2.2" stroke="#e8505b" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
const HASE = `<ellipse cy="9.4" rx="5" ry="1" fill="#0b1433" opacity=".25"/><ellipse cx="-1.7" cy="-8" rx="1.3" ry="4.2" fill="#e6ddd3" transform="rotate(-8 -1.7 -5)"/><ellipse cx="1.9" cy="-8" rx="1.3" ry="4.2" fill="#e6ddd3" transform="rotate(12 1.9 -5)"/>
  <ellipse cx="-1.7" cy="-8" rx=".55" ry="2.8" fill="#f4b6c2" transform="rotate(-8 -1.7 -5)"/><ellipse cx="1.9" cy="-8" rx=".55" ry="2.8" fill="#f4b6c2" transform="rotate(12 1.9 -5)"/>
  <ellipse cy="4.4" rx="4" ry="5" fill="#e6ddd3"/><ellipse cy="5.2" rx="2.3" ry="3.4" fill="#fff"/><circle cy="-2" r="3.7" fill="#efe7de"/><circle cx="-1.4" cy="-2.6" r=".55" fill="#2b2b2b"/><circle cx="1.4" cy="-2.6" r=".55" fill="#2b2b2b"/>
  <path d="M-.5 -1.3 h1 l-.5 .6 Z" fill="#e58aa5"/><path d="M-3.2 1.3 Q0 2.8 3.2 1.3" stroke="#4a90d9" stroke-width="1.5" fill="none" stroke-linecap="round"/><ellipse cx="-1.8" cy="9" rx="1.7" ry=".9" fill="#efe7de"/><ellipse cx="1.8" cy="9" rx="1.7" ry=".9" fill="#efe7de"/>`;
// Der Schneemann ist noch von Weihnachten übrig – mit Partyhut
const SCHNEEMANN = `<ellipse cy="9.6" rx="6" ry="1.1" fill="#0b1433" opacity=".22"/><circle cy="5" r="5" fill="#fff"/><circle cy="-2.2" r="3.5" fill="#fff"/><path d="M-4.6 6.6 A5 5 0 0 0 4.6 6.6 A6 6 0 0 1 -4.6 6.6" fill="#c9d8f2"/>
  <path d="M-4 3 L-7.4 .4 M4 3 L7.4 .2" stroke="#7a5638" stroke-width=".7" stroke-linecap="round"/><circle cx="-1.1" cy="-2.8" r=".45" fill="#2b2b2b"/><circle cx="1.1" cy="-2.8" r=".45" fill="#2b2b2b"/><path d="M0 -2 L3.2 -1.4 L0 -1.1 Z" fill="#f28a2e"/>
  <path d="M-2.2 -5 L.4 -10 L2.4 -4.7 Z" fill="#c77dff"/><path d="M-1.4 -6.6 L1.7 -6.3" stroke="#ffd23f" stroke-width=".7"/><circle cx=".4" cy="-10" r=".8" fill="#ffd23f"/><circle cy="3.6" r=".45" fill="#2b2b2b"/><circle cy="5.8" r=".45" fill="#2b2b2b"/>`;
const HUT = `<g transform="translate(13.9 4.9) rotate(-8)"><path d="M-2.7 0 L0 -7 L2.7 0 Q0 1 -2.7 0 Z" fill="#3a86ff"/><path d="M-1.8 -2.3 L1.8 -2.3 M-1 -4.5 L1 -4.5" stroke="#ffd23f" stroke-width=".8"/><circle cy="-7" r="1" fill="#e8505b"/></g>`;
const leaf = (a) => `<path transform="rotate(${a})" d="M0 0 C-3.4 -1.6 -3.2 -5.4 -1 -5 Q0 -4.8 0 -3.8 Q0 -4.8 1 -5 C3.2 -5.4 3.4 -1.6 0 0 Z" fill="#37a35a" stroke="#1f7a3f" stroke-width=".3"/>`;
const KLEE = `<path d="M-3.6 3 h7.2 l-1 6 h-5.2 Z" fill="#c4623f"/><rect x="-4.2" y="2" width="8.4" height="2" rx=".6" fill="#dc7a55"/>
  <path d="M0 2.4 q.5 -2.6 0 -5" stroke="#1f7a3f" stroke-width=".8" fill="none"/><g transform="translate(0 -2.6)">${[0, 90, 180, 270].map(leaf).join('')}</g>`;
const lantern = (x, y, s, d) => `<g class="sv-lantern" style="animation-delay:-${d}s"><g transform="translate(${x} ${y}) scale(${s})"><circle cy="1" r="7" fill="#ffb347" opacity=".18"/>
  <path d="M-3 4 Q-4.6 -4 0 -4.4 Q4.6 -4 3 4 Z" fill="#ffb14a"/><path d="M-1.4 4 Q-2 -2 0 -3 Q2 -2 1.4 4 Z" fill="#ffe29a"/><rect x="-2.4" y="3.8" width="4.8" height=".9" fill="#a85a1c"/></g></g>`;
const sparkler = `<g transform="translate(23.5 2)"><path d="M-6 8 L0 0" stroke="#b9bfce" stroke-width=".7"/><g class="sv-spark">${[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
  .map((a, i) => `<path transform="rotate(${a})" d="M0 -1.2 V-${i % 2 ? 4.2 : 6}" stroke="${i % 2 ? '#fff3b0' : '#ffd23f'}" stroke-width=".6" stroke-linecap="round"/>`).join('')}<circle r="1.2" fill="#fff"/></g></g>`;

export function sceneSvg(got) {
  const r = rnd(11), q = rnd(29), fest = got.has('fest');
  let stars = '';
  for (let i = 0; i < 70; i++) stars += `<circle ${i % 5 ? '' : `class="sv-twinkle" style="animation-delay:-${i % 7}s" `}cx="${f1(r() * 160)}" cy="${f1(r() * 58)}" r="${f1(0.2 + r() * 0.4)}" fill="#fff" opacity="${f1(0.3 + r() * 0.6)}"/>`;
  const H = [[4, 76, 15, 14, 7, '#4a5a8c'], [21, 76, 11, 20, 6, '#56669a'], [34, 76, 16, 12, 7, '#445385'], [66, 75, 12, 16, 7, '#56669a'], [80, 75, 16, 11, 6, '#4a5a8c'], [98, 76, 11, 19, 7, '#445385'], [124, 76, 16, 13, 7, '#56669a'], [142, 76, 12, 18, 6, '#4a5a8c']];
  const town = H.map((h) => house(...h, fest, r)).join('');
  const church = `<rect x="53" y="52" width="9" height="24" fill="#3f4d7d"/><path d="M52 52 L57.5 36 L63 52 Z" fill="#33406d"/><path d="M52 52 L57.5 36 L63 52 L57.5 49 Z" fill="#e9f1ff"/>
    <circle cx="57.5" cy="58" r="2.6" fill="#fff6d8"/><g stroke="#33406d" stroke-linecap="round"><path id="sv-hour" d="M57.5 58 V56.7" stroke-width=".6" transform="rotate(-30 57.5 58)"/><path id="sv-min" d="M57.5 58 V55.9" stroke-width=".4" transform="rotate(-60 57.5 58)"/></g>`;
  const flags = fest ? Array.from({ length: 20 }, (_, i) => { const x = 3 + i * 8, y = 69 + Math.sin(i / 19 * Math.PI * 4) * 1.6; return `<path d="M${x} ${f1(y)} h5 l-2.5 4.2 Z" fill="${['#e8505b', '#ffd23f', '#3bb273', '#3a86ff', '#c77dff'][i % 5]}"/>`; }).join('') : '';
  return `<svg class="sv-scene" viewBox="0 0 160 116" role="img" aria-label="Winternacht über einer kleinen Stadt, dein Fink schaut in den Himmel">
    <defs><linearGradient id="svg-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1130"/><stop offset=".6" stop-color="#1c2a5e"/><stop offset="1" stop-color="#3a4a86"/></linearGradient>
    <linearGradient id="svg-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22326b"/><stop offset="1" stop-color="#5b76b8"/></linearGradient>
    <linearGradient id="svg-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f7ff"/><stop offset="1" stop-color="#c3d2f0"/></linearGradient></defs>
    <rect y="-400" width="160" height="401" fill="#0a1130"/>${Array.from({ length: 110 }, (_, i) => `<circle ${i % 6 ? '' : `class="sv-twinkle" style="animation-delay:-${i % 7}s" `}cx="${f1(q() * 160)}" cy="${f1(-q() * 240)}" r="${f1(0.2 + (i % 4) * 0.12)}" fill="#fff" opacity="${f1(0.4 + (i % 5) * 0.12)}"/>`).join('')}
    <rect width="160" height="116" fill="url(#svg-night)"/>${stars}
    <circle cx="141" cy="15" r="12" fill="#fff4cf" opacity=".08"/><circle cx="141" cy="15" r="7" fill="#fff4cf"/><circle cx="139" cy="13" r="1.3" fill="#e8d9a4" opacity=".6"/><circle cx="143.5" cy="17.5" r="1.8" fill="#e8d9a4" opacity=".6"/><circle cx="144" cy="12" r=".8" fill="#e8d9a4" opacity=".6"/>
    ${got.has('laternen') ? [[18, 34, 1, 0], [38, 22, .7, 2], [82, 30, .8, 4], [118, 38, 1, 1], [104, 16, .6, 3]].map((a) => lantern(...a)).join('') : ''}
    <path d="M0 72 Q30 60 62 70 T122 68 T160 70 V116 H0 Z" fill="#8fa3d3"/><g class="sv-who" data-who="kirche">${church}</g>${town}${flags}
    <path d="M0 80 Q40 74 80 80 T160 78 V116 H0 Z" fill="url(#svg-snow)"/>
    <ellipse cx="98" cy="108" rx="42" ry="6.6" fill="#fff"/><ellipse cx="98" cy="108.4" rx="40.5" ry="5.8" fill="url(#svg-ice)"/><path d="M72 107 l9 -1.6 M112 111 l12 -2 M88 111.5 l5 -.8" stroke="#cfe0ff" stroke-width=".35" opacity=".6"/>
    ${who('schneemann', 13, 91, SCHNEEMANN)}
    <ellipse cx="46" cy="99.6" rx="10" ry="1.4" fill="#0b1433" opacity=".22"/>
    ${who('fink', 34, 76, finchSvg(24, 'happy') + (finchWear().kopf ? '' : HUT) + (got.has('wunderkerze') ? sparkler : ''))}
    ${got.has('hase') ? who('hase', 90, 90, HASE) : ''}${got.has('igel') ? who('igel', 73, 94, IGEL) : ''}${got.has('schwein') ? who('schwein', 114, 91, PIG) : ''}${got.has('klee') ? who('klee', 143, 91, KLEE) : ''}
  </svg>`;
}

// ---------- Raketen ----------
const COLORS = [['rot', 'Rot', ['#ff5a5f', '#ff9a8b']], ['gold', 'Gold', ['#ffd23f', '#fff0a8']], ['gruen', 'Grün', ['#4be08a', '#c4ffd2']], ['blau', 'Blau', ['#4aa8ff', '#bfe2ff']],
  ['lila', 'Lila', ['#c77dff', '#ecd1ff']], ['pink', 'Pink', ['#ff6fb5', '#ffd0e6']], ['weiss', 'Silber', ['#ffffff', '#cfd8ea']], ['bunt', 'Bunt', null]];
const colorOf = (id) => { const c = COLORS.find((x) => x[0] === id); return (c && c[2]) || COLORS[Math.floor(Math.random() * 7)][2]; };
const SHAPES = [['kugel', '🎆', 'Kugel'], ...UNLOCKS.filter((u) => u.shape).map((u) => [u.id, u.icon, u.name.replace('-Raketen', '')])];

const cache = {};
// Punkte einer Zeichnung (−1 … 1), die ein kleines unsichtbares Bild vorgibt
function pointsFrom(key, w, h, draw, want, edge = false) {   // edge = nur der Umriss (Fink, Note)
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.strokeStyle = '#000';
  draw(g, w, h);
  const data = g.getImageData(0, 0, w, h).data, all = [];
  const full = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 120;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (full(x, y) && !(edge && full(x - 2, y) && full(x + 2, y) && full(x, y - 2) && full(x, y + 2))) all.push([(x - w / 2) / (h / 2), (y - h / 2) / (h / 2)]);
  const step = Math.max(1, all.length / want), out = [];
  for (let i = 0; i < all.length; i += step) out.push(all[Math.floor(i)]);
  return (cache[key] = out);
}
const textPoints = (text, want) => pointsFrom(`t${text}`, 60 * text.length + 20, 100, (g, w, h) => { g.font = '900 96px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); }, want);
const SHAPE_POINTS = {
  ring: () => Array.from({ length: 56 }, (_, i) => { const a = i / 56 * 2 * Math.PI; return [Math.cos(a), Math.sin(a) * 0.45 + Math.cos(a) * 0.25]; }).concat(Array.from({ length: 18 }, () => { const a = Math.random() * 6.3, q = Math.random() * 0.35; return [Math.cos(a) * q, Math.sin(a) * q]; })),
  herz: () => Array.from({ length: 70 }, (_, i) => { const t = i / 70 * 2 * Math.PI; return [Math.pow(Math.sin(t), 3), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }),
  stern: () => Array.from({ length: 80 }, (_, i) => { const k = Math.floor(i / 8), u = (i % 8) / 8, P = (n) => { const a = n * Math.PI / 5 - Math.PI / 2, q = n % 2 ? 0.42 : 1; return [Math.cos(a) * q, Math.sin(a) * q]; }; const [a, b] = [P(k), P(k + 1)]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }),
  // Achtelnote und Fink selbst gezeichnet (Schriftzeichen sehen auf jedem Gerät anders aus)
  note: () => pointsFrom('note', 100, 100, (g) => { g.beginPath(); g.ellipse(36, 78, 19, 14, -0.35, 0, 7); g.fill(); g.fillRect(48, 10, 8, 68); g.beginPath(); g.moveTo(54, 10); g.quadraticCurveTo(62, 32, 84, 40); g.quadraticCurveTo(78, 28, 54, 34); g.fill(); }, 120, true),
  fink: () => pointsFrom('fink', 120, 100, (g) => { g.beginPath(); g.ellipse(58, 58, 30, 24, -0.2, 0, 7); g.fill(); g.beginPath(); g.arc(80, 32, 18, 0, 7); g.fill(); g.beginPath(); g.moveTo(96, 26); g.lineTo(116, 34); g.lineTo(96, 40); g.fill(); g.beginPath(); g.moveTo(34, 58); g.lineTo(4, 74); g.lineTo(12, 88); g.lineTo(44, 74); g.fill(); g.clearRect(83, 25, 7, 7); g.fillRect(50, 78, 5, 18); g.fillRect(66, 78, 5, 18); }, 170, true),
};

// ---------- Ton: Zischen und Knall, selbst erzeugt; nur auf dieser Seite, nie beim Üben ----------
function createSound() {
  let ctx = null, noise = null, live = 0;
  const unlock = () => {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume();
    } catch (e) { ctx = null; }
  };
  const burst = (type, f0, f1hz, dur, vol, q) => {
    if (!ctx || ctx.state !== 'running' || live > 9 || !loadSettings().fireSound) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1hz, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (type === 'bandpass' ? dur * 0.6 : 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(ctx.destination);
    live++;
    s.onended = () => { live--; };
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  };
  const ready = () => ctx && ctx.state === 'running' && loadSettings().fireSound;
  const tone = (hz, vol, dur, { type = 'sine', to = hz, delay = 0 } = {}) => {
    if (!ready()) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  };
  const hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  return { unlock,
    // Glockenspiel fürs Melodie-Feuerwerk, Kirchenglocke, Tierstimmen
    chime: (m) => { const f = hzOf(m); tone(f, 0.2, 1.5); tone(f * 2.76, 0.05, 0.5); tone(f * 2, 0.05, 0.9); },
    bell: () => { [[1, 0.2, 2.6], [2, 0.12, 2], [2.4, 0.08, 1.5], [3, 0.05, 1.1], [4.2, 0.03, 0.7]].forEach(([k, v, d]) => tone(196 * k, v, d)); },
    voice: { fink: () => { [[2300, 3300, 0], [2800, 3600, 0.13], [3300, 2500, 0.26]].forEach(([a, b, d]) => tone(a, 0.12, 0.11, { to: b, delay: d })); },
      schwein: () => { tone(170, 0.1, 0.14, { type: 'sawtooth', to: 330 }); tone(260, 0.1, 0.18, { type: 'sawtooth', to: 140, delay: 0.16 }); },
      igel: () => { [0, 0.09, 0.18].forEach((d) => burst('bandpass', 1500, 2600, 0.08 + d, 0.08, 4)); },
      hase: () => { tone(900, 0.08, 0.09, { to: 1500 }); tone(900, 0.08, 0.09, { to: 1600, delay: 0.14 }); },
      schneemann: () => { [72, 76, 79].forEach((m, i) => tone(hzOf(m), 0.08, 0.5, { delay: i * 0.09 })); },
      klee: () => { [84, 88, 91, 96].forEach((m, i) => tone(hzOf(m), 0.06, 0.5, { delay: i * 0.07 })); } },
    whoosh: () => burst('bandpass', 500, 1900, 0.7, 0.05, 3), pop: (big) => burst('lowpass', big ? 900 : 1500, 90, big ? 0.9 : 0.5, big ? 0.4 : 0.22, 0.6),
    crackle: () => { for (let i = 0; i < 5; i++) setTimeout(() => burst('highpass', 3000, 5000, 0.05, 0.05, 0.5), 250 + i * 110 + Math.random() * 60); },
    close() { if (ctx) { try { ctx.close(); } catch (e) { /* schon zu */ } ctx = null; } } };
}

// ---------- Feuerwerk auf der Zeichenfläche über dem Bild ----------
function createSky(canvas, sound) {
  const g = canvas.getContext('2d');
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Das Bild (160 × 116) steht immer unten in voller Breite: R = seine Höhe, Y0 = sein oberer Rand auf der Fläche. Im Vollbild
  // (seit 0.79.0) ist darüber mehr Himmel (Y0 > 0) oder etwas weniger (Y0 < 0). SKY = Maß für Höhen am Himmel, S = für Größen.
  // Auf der Seite ist Y0 = 0 und R = SKY = S = H.
  let W = 1, H = 1, R = 1, Y0 = 0, SKY = 1, S = 1, raf = 0, items = [], timers = [];
  let onBurst = () => {};
  const fit = () => {
    const b = canvas.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(1.7e6 / Math.max(1, b.width * b.height)));   // große Fläche: gröber, damit es flüssig bleibt
    if (!b.width) return;
    W = canvas.width = Math.round(b.width * dpr); H = canvas.height = Math.round(b.height * dpr);
    R = W * 116 / 160; Y0 = H - R;
    if (Math.abs(Y0) < 3) { R = H; Y0 = 0; }
    SKY = (Y0 + R * 0.66) / 0.66; S = Math.min(SKY, W * 0.85);
  };
  const dots = () => items.reduce((n, x) => n + (x.pts ? x.pts.length : 1), 0);
  function explode(x, y, o) {
    let base = SHAPE_POINTS[o.shape] ? SHAPE_POINTS[o.shape]() : null;
    if (o.text) base = textPoints(o.text, 330);
    const busy = dots() > 1500;   // viele auf einmal: weniger Funken, damit es flüssig bleibt
    const n = busy ? 34 : o.big ? 130 : 74;
    const pts = (base || Array.from({ length: n }, () => { const a = Math.random() * 6.2832, q = Math.sqrt(Math.random()) * 0.55 + 0.45; return [Math.cos(a) * q, Math.sin(a) * q]; }))
      .map(([px, py], i) => ({ x: px, y: py, c: base ? o.colors[i % 4 ? 0 : 1] : o.colors[i % o.colors.length], tw: Math.random() * 6 }));
    const rain = o.shape === 'regen';
    items.push({ kind: 'burst', x, y, pts, t0: performance.now(), life: o.life ? o.life : o.text ? 4200 : rain ? 2900 : base ? 2300 : 1700, r: S * (o.r || (o.big ? 0.34 : base ? 0.18 : 0.2)), g: S * (o.text ? 0.02 : rain ? 0.34 : base ? 0.05 : 0.12), size: Math.max(1.6, S / 330) * (o.big || o.text ? 1.35 : 1) });
    items.push({ kind: 'glow', x, y, c: o.colors[0], t0: performance.now(), life: 420, r: S * (o.big || o.text ? 0.6 : 0.36) });
    if (!o.soft) sound.pop(o.big || o.text);
    onBurst(o);
    if (rain) sound.crackle();
  }
  // x = Anteil der Breite, y = Höhe am Himmel (0 oben, 0,66 am Horizont)
  function launch(x, y, o) {
    const go = () => { explode(x * W, y * SKY, o); run(); };
    if (calm) { go(); return; }
    if (!o.soft) sound.whoosh();
    items.push({ kind: 'rocket', x0: (x + (0.5 - x) * 0.25) * W, y0: Y0 + R * 0.72, x1: x * W, y1: y * SKY, t0: performance.now(), life: o.rise || 650 + 350 * (0.8 - y), c: o.colors[0], done: go });
    run();
  }
  function frame(now) {
    raf = 0;
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = calm ? '#000' : 'rgba(0,0,0,.2)';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';   // nicht 'lighter': dichte Formen würden sonst weiß
    const ended = [];
    items = items.filter((it) => {
      const t = (now - it.t0) / it.life;
      if (t < 0) return true;
      if (it.kind === 'rocket') {
        if (t >= 1) { ended.push(it.done); return false; }
        const e = 1 - (1 - t) * (1 - t);
        g.globalAlpha = 1; g.fillStyle = '#ffe9b0';
        g.fillRect(it.x0 + (it.x1 - it.x0) * e - 1.5, it.y0 + (it.y1 - it.y0) * e, 3, S / 60);
        return true;
      }
      if (t >= 1) return false;
      if (it.kind === 'glow') {   // der Himmel und der Schnee leuchten kurz auf
        const s = g.createRadialGradient(it.x, it.y, 0, it.x, it.y, it.r);
        s.addColorStop(0, it.c); s.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = (1 - t) * 0.1; g.fillStyle = s; g.fillRect(it.x - it.r, it.y - it.r, it.r * 2, it.r * 2);
        g.globalAlpha = (1 - t) * 0.03; g.fillStyle = it.c; g.fillRect(0, Y0 + R * 0.69, W, R * 0.31);
        return true;
      }
      const e = calm ? 1 : 1 - Math.exp(-4.2 * t), fall = it.g * t * t, fade = t < 0.55 ? 1 : (1 - t) / 0.45;
      it.pts.forEach((q) => {
        g.globalAlpha = fade * (t > 0.4 && !calm ? 0.65 + 0.35 * Math.sin(now / 45 + q.tw) : 1);
        g.fillStyle = q.c;
        const s = it.size * (1.25 - 0.5 * t);
        g.fillRect(it.x + q.x * it.r * e - s, it.y + q.y * it.r * e + fall - s, s * 2, s * 2);
      });
      return true;
    });
    // Spiegelung im See: der Himmel auf dem Kopf, flach gedrückt
    g.save();
    g.beginPath(); g.ellipse(W * 98 / 160, Y0 + R * 108.4 / 116, W * 40 / 160, R * 5.6 / 116, 0, 0, 7); g.clip();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, Y0 + R * 0.88, W, R * 0.12);
    g.globalAlpha = 0.55; g.translate(0, Y0 + R * 114.2 / 116); g.scale(1, -1);
    g.drawImage(canvas, W * 0.2, 0, W * 0.7, SKY * 0.64, W * 0.36, 0, W * 0.5, R * 11.6 / 116);
    g.restore();
    g.globalAlpha = 1;
    ended.forEach((fn) => fn());
    if (items.length) run(); else { g.globalCompositeOperation = 'source-over'; setTimeout(() => { if (!items.length) g.clearRect(0, 0, W, H); }, 60); }
  }
  function run() { if (!raf) raf = requestAnimationFrame(frame); }
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  fit();
  window.addEventListener('resize', fit);
  return { launch, fit, yAt: (part) => part * H / SKY, explode: (x, y, o) => { explode(x * W, y * SKY, o); run(); }, later: (ms, fn) => timers.push(setTimeout(fn, ms)), stop, onBurst: (fn) => { onBurst = fn; }, running: () => items.length,
    destroy() { stop(); items = []; if (raf) cancelAnimationFrame(raf); raf = 0; window.removeEventListener('resize', fit); } };
}

// Melodie-Feuerwerk: [Ton (MIDI), Schläge]; je Ton eine Rakete, hoher Ton = hoch am Himmel. Beides gemeinfrei
const TUNES = [
  { id: 'auld', name: 'Auld Lang Syne', beat: 560, notes: [[60, 1], [65, 1.5], [65, 0.5], [65, 1], [69, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [65, 0.5], [69, 1], [72, 1], [74, 3], [74, 1],
    [72, 1.5], [69, 0.5], [69, 1], [65, 1], [67, 1.5], [65, 0.5], [67, 1], [69, 1], [65, 1.5], [62, 0.5], [62, 1], [60, 1], [65, 3]] },
  { id: 'ode', name: 'Ode an die Freude', beat: 480, notes: [[69, 1], [69, 1], [70, 1], [72, 1], [72, 1], [70, 1], [69, 1], [67, 1], [65, 1], [65, 1], [67, 1], [69, 1], [69, 1.5], [67, 0.5], [67, 2],
    [69, 1], [69, 1], [70, 1], [72, 1], [72, 1], [70, 1], [69, 1], [67, 1], [65, 1], [65, 1], [67, 1], [69, 1], [67, 1.5], [65, 0.5], [65, 3]] },
];
// Was die Zuschauer sagen, wenn man sie antippt
const SAY = { fink: ['Piep! Noch eine!', 'Ooooh!', 'Die war schön!', 'Ich liebe Feuerwerk!'], schwein: ['Oink! Viel Glück!', 'Grunz! Bunt!'], igel: ['Schnüff! Toll!', 'Huch, so laut!'],
  hase: ['Hopp, hopp, hurra!', 'Noch höher!'], schneemann: ['Mir wird ganz warm ums Herz!', 'Schön kühl heute!'], klee: ['Vier Blätter bringen Glück!'], kirche: ['Dong!'] };

/** Seite #/silvester. env = { profile, mutate, getState } → Aufräum-Funktion */
export function viewSilvester(root, env) {
  const p = env.profile;
  if (!p) { root.innerHTML = '<main class="ear"><p><a href="#/">‹ Lieder</a></p><p>Erst ein Profil anlegen.</p></main>'; return () => {}; }
  const st = silvesterState(env.getState(), p.id), news = silvesterNews(p, st);
  const year = silvesterYear(), on = silvesterSeason();
  const fresh = new Set(news.unlocks.map((u) => u.id));
  env.mutate((d) => markSilvesterSeen(d, p.id, st)).catch(() => {});
  const shapes = SHAPES.filter(([id]) => id === 'kugel' || st.got.has(id));
  let shape = 'kugel', color = 'bunt', show = false;
  let own = ownShow(p, (s) => shapes.some((x) => x[0] === s));
  const next = UNLOCKS.find((u) => st.stars < u.need);
  const nextGold = GOLD_FROM + GOLD_STEP * (st.gold + 1);
  const many = (n, one, more) => (n === 1 ? one : more.replace('#', n));
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">🎆 Silvester-Feuerwerk</h1>
    </header>
    <main class="ear sv">
      <div class="sv-sky" id="sv-sky">${sceneSvg(st.got)}<div class="sv-snowfall" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37 + 5) % 100}%;animation-duration:${9 + (i * 7) % 8}s;animation-delay:-${(i * 5) % 16}s;--s:${2 + i % 3}px"></i>`).join('')}</div><canvas id="sv-canvas" aria-hidden="true"></canvas><div class="sv-bubble" id="sv-bubble" aria-live="polite" hidden></div>
        <div class="sv-title" id="sv-title" hidden></div>
        <div class="sv-bar"><button type="button" id="sv-again" hidden>🎆 Nochmal</button><button type="button" id="sv-close">✕ Zurück</button></div></div>
      <p class="sv-tip muted">Tippe in den Himmel – dort platzt deine Rakete. Tippe auch mal deinen Fink und seine Freunde an!</p>
      <div class="sv-row">
        <button class="play" id="sv-show" type="button">🎆 Große Show starten</button>
        <button class="chip" id="sv-sound" type="button"></button>
      </div>
      <h2 class="sv-h">🎵 Melodie-Feuerwerk</h2>
      <div class="sv-row">${TUNES.map((t) => `<button class="chip" type="button" data-tune="${t.id}">▶ ${t.name}</button>`).join('')}<span class="muted">Hoher Ton – hohe Rakete!</span></div>
      <h2 class="sv-h">Deine nächste Rakete</h2>
      <div class="sv-row" role="group" aria-label="Form">${shapes.map(([id, icon, name]) => `<button class="chip" type="button" data-shape="${id}">${icon} ${name}</button>`).join('')}</div>
      <div class="sv-row" role="group" aria-label="Farbe">${COLORS.map(([id, name, c]) => `<button class="sv-color" type="button" data-color="${id}" aria-label="${name}" title="${name}"><span style="background:${c ? c[0] : 'conic-gradient(#ff5a5f,#ffd23f,#4be08a,#4aa8ff,#c77dff,#ff5a5f)'}"></span></button>`).join('')}</div>
      <h2 class="sv-h">🎬 Meine eigene Show</h2>
      <div class="sv-own" id="sv-own"></div>
      <div class="sv-row"><button class="chip" id="sv-add" type="button">＋ Diese Rakete dazu</button><button class="chip" id="sv-play" type="button">▶ Meine Show</button><button class="chip" id="sv-clear" type="button">Leeren</button></div>
      <section class="sv-box">
        <p class="lead"><b>🚀 ${many(st.rockets, 'Eine Rakete', '# Raketen')}</b> für deine große Show${st.gold ? ` und <b>🏆 ${many(st.gold, 'eine goldene', '# goldene')}</b>` : ''}</p>
        <p class="muted">${many(st.gift, 'Eine', '#')} geschenkt${st.total >= START_MIN * 10 + 10 ? ` für deine ${st.total} Sterne` : ' zum Start'}, ${st.stars} neu erspielt${on ? '. Jeder Stern, den du jetzt spielst, wird eine Rakete' : ''}${st.stars < 1 && on ? ' – auch bei Stücken, die du schon kannst' : ''}.</p>
        ${next ? `<p class="xm-next">${on ? `Als Nächstes: ${next.icon} ${next.name} – noch ${next.need - st.stars} ${next.need - st.stars === 1 ? 'Stern' : 'Sterne'}!` : 'Das Feuerwerk ist für dieses Jahr zu Ende. Deine Show bleibt dir!'}</p>`
          : `<p class="xm-next">Alles freigeschaltet – super!${on ? ` Nächste goldene Rakete: noch ${nextGold - st.stars} Sterne.` : ''}</p>`}
        <ul class="xm-goals">${UNLOCKS.map((u) => { const has = st.got.has(u.id); return `<li class="xm-goal${has ? ' xm-ok' : ''}${u === next ? ' next' : ''}"><span class="xm-goal-icon">${u.icon}</span>
          <span class="xm-goal-name">${u.name}${fresh.has(u.id) ? ' <span class="alb-new">Neu!</span>' : ''}</span><span class="xm-goal-need">${has ? '✓ da' : `ab ${u.need} neuen Sternen`}</span></li>`; }).join('')}
          <li class="xm-goal${st.gold ? ' xm-ok' : ''}${next ? '' : ' next'}"><span class="xm-goal-icon">🏆</span><span class="xm-goal-name">Goldene Raketen</span><span class="xm-goal-need">danach alle ${GOLD_STEP} Sterne eine${st.gold ? ` · du hast ${st.gold}` : ''}</span></li></ul>
        <p class="muted sv-rule">So zählt es: Jeder Durchgang vom 27. Dezember bis 6. Januar bringt seine Sterne noch einmal als Raketen, dasselbe Stück bis zu ${DAY_MAX}-mal am Tag. Hört die App nicht zu, gibt es ab einer halben Minute einen Stern. Und denk dran: Echte Raketen zünden nur die Großen!</p>
        <p class="sv-rule">🗺️ <b>Und danach?</b> Ab dem 7. Januar geht dein Fink auf große Reise – jeder Stern bringt ihn weiter!</p>
      </section>
    </main>`;
  const $ = (s) => root.querySelector(s);
  const sound = createSound(), sky = createSky($('#sv-canvas'), sound);
  const showBtn = $('#sv-show');
  const paint = () => {
    root.querySelectorAll('[data-shape]').forEach((b) => { b.classList.toggle('on', b.dataset.shape === shape); b.setAttribute('aria-pressed', b.dataset.shape === shape); });
    root.querySelectorAll('[data-color]').forEach((b) => { b.classList.toggle('on', b.dataset.color === color); b.setAttribute('aria-pressed', b.dataset.color === color); });
    const s = loadSettings().fireSound;
    $('#sv-sound').textContent = s ? '🔊 Ton an' : '🔇 Ton aus';
    $('#sv-sound').setAttribute('aria-pressed', s);
    showBtn.textContent = show ? '■ Stopp' : '🎆 Große Show starten';
    root.querySelectorAll('[data-tune], #sv-play').forEach((b) => { b.disabled = show; });
    $('#sv-own').innerHTML = own.length ? own.map(([s, c], i) => { const f = SHAPES.find((x) => x[0] === s), k = COLORS.find((x) => x[0] === c);
      return `<button class="sv-slot" type="button" data-i="${i}" aria-label="${i + 1}. Rakete: ${f[2]}, ${k[1]} – entfernen" style="--c:${k[2] ? k[2][0] : '#c77dff'}">${f[1]}</button>`; }).join('')
      : '<p class="muted">Such dir oben Form und Farbe aus und stell deine Raketen der Reihe nach auf.</p>';
    $('#sv-add').disabled = show || own.length >= OWN_MAX;
    $('#sv-play').disabled = show || !own.length;
    $('#sv-clear').hidden = !own.length;
    $('#sv-again').hidden = show;
  };
  // Sprechblase über einer Figur, Hüpfen
  let bubbleTimer = 0, cheerAt = 0;
  const hop = (el) => { el.classList.remove('sv-hop'); el.getBoundingClientRect(); el.classList.add('sv-hop'); };
  const say = (id, text, ms = 1800) => {
    const el = root.querySelector(`[data-who="${id}"]`), b = $('#sv-bubble'), box = $('#sv-sky').getBoundingClientRect();
    if (!el || !box.width) return;
    const r = el.getBoundingClientRect();
    b.textContent = text; b.hidden = false;
    b.style.left = `${Math.min(80, Math.max(20, ((r.left + r.width / 2 - box.left) / box.width) * 100))}%`;
    b.style.top = `${((r.top - box.top) / box.height) * 100}%`;
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.hidden = true; }, ms);
  };
  // Alle freuen sich über die Raketen: mal hüpft der eine, mal der andere
  sky.onBurst((o) => {
    const now = performance.now();
    if (now - cheerAt < 700 && !o.text) return;
    cheerAt = now;
    const all = [...root.querySelectorAll('.sv-who')].filter((x) => !['kirche', 'klee'].includes(x.dataset.who));
    (o.text || o.big ? all : [all[Math.floor(Math.random() * all.length)]]).forEach(hop);
  });
  const clock = (h, m) => { $('#sv-hour').setAttribute('transform', `rotate(${h} 57.5 58)`); $('#sv-min').setAttribute('transform', `rotate(${m} 57.5 58)`); };
  root.querySelectorAll('[data-shape]').forEach((b) => b.addEventListener('click', () => { shape = b.dataset.shape; paint(); }));
  root.querySelectorAll('[data-color]').forEach((b) => b.addEventListener('click', () => { color = b.dataset.color; paint(); }));
  $('#sv-sound').addEventListener('click', () => { saveSettings({ fireSound: !loadSettings().fireSound }); sound.unlock(); paint(); });
  const setOwn = (list) => { own = list; env.mutate((d) => saveOwn(d, p.id, list)).catch(() => {}); paint(); };
  $('#sv-add').addEventListener('click', () => { if (own.length < OWN_MAX) setOwn(own.concat([[shape, color]])); });
  $('#sv-clear').addEventListener('click', () => setOwn([]));
  $('#sv-own').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && !show) setOwn(own.filter((_, i) => i !== Number(b.dataset.i))); });
  // Vollbild für die große Show (seit 0.79.0): Das Bild füllt den ganzen Bildschirm, unten die Stadt, darüber so viel
  // Himmel, wie Platz ist. Liegt als feste Fläche über der Seite – das geht auch in der Web-App vom Home-Bildschirm.
  let full = false;
  const box = $('#sv-sky'), scene = box.querySelector('.sv-scene');
  const layout = () => {
    const b = box.getBoundingClientRect(), h = full && b.width ? 160 * b.height / b.width : 116;
    scene.setAttribute('viewBox', `0 ${(116 - h).toFixed(2)} 160 ${h.toFixed(2)}`);
    sky.fit();
  };
  const setFull = (on) => {
    if (full === on) return;
    full = on;
    box.classList.toggle('sv-full', on);
    document.documentElement.classList.toggle('sv-noscroll', on);
    $('#sv-bubble').hidden = true;
    layout();
    if (on) $('#sv-close').focus({ preventScroll: true }); else { $('#sv-title').hidden = true; showBtn.focus({ preventScroll: true }); }
  };
  window.addEventListener('resize', layout);
  const leave = () => { if (show) endShow(); setFull(false); };
  const onKey = (e) => { if (e.key === 'Escape' && full) leave(); };
  document.addEventListener('keydown', onKey);
  $('#sv-close').addEventListener('click', leave);
  $('#sv-again').addEventListener('click', () => { if (!show) bigShow(); });
  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('button')) return;
    sound.unlock();
    const w = e.target.closest && e.target.closest('[data-who]');
    if (w) {
      const id = w.dataset.who, list = SAY[id];
      if (id === 'kirche') sound.bell(); else { hop(w); sound.voice[id](); }
      say(id, list[Math.floor(Math.random() * list.length)]);
      return;
    }
    if (sky.running() > 24) return;
    const b = $('#sv-canvas').getBoundingClientRect();
    sky.launch(Math.min(0.96, Math.max(0.04, (e.clientX - b.left) / b.width)), Math.min(0.56, Math.max(0.08, sky.yAt((e.clientY - b.top) / b.height))), { shape, colors: colorOf(color) });
  });

  // Große Show: alle Raketen, je mehr, desto dichter; die goldenen und die Jahreszahl zum Schluss
  const endShow = () => { show = false; sky.stop(); clock(-30, -60); $('#sv-title').hidden = true; paint(); };
  const begin = () => { sound.unlock(); show = true; paint(); if (!full) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  root.querySelectorAll('[data-tune]').forEach((b) => b.addEventListener('click', () => {
    const t = TUNES.find((x) => x.id === b.dataset.tune), sum = t.notes.reduce((a, n) => a + n[1], 0), RISE = 600;
    const low = Math.min(...t.notes.map((n) => n[0])), high = Math.max(...t.notes.map((n) => n[0]));
    begin();
    let at = 0;
    t.notes.forEach(([m, len], i) => {
      const x = 0.08 + 0.84 * (at / sum), y = 0.5 - 0.38 * ((m - low) / (high - low)), ms = 300 + at * t.beat;
      sky.later(ms, () => sky.launch(x, y, { soft: true, rise: RISE, shape: len >= 2 && shapes.length > 1 ? shapes[shapes.length - 1][0] : 'kugel', colors: COLORS[(m + i) % 7][2] }));
      sky.later(ms + RISE, () => sound.chime(m + 12));
      at += len;
    });
    sky.later(300 + at * t.beat + RISE + 900, () => { say('fink', 'Kannst du das auch spielen?', 3500); endShow(); });
  }));
  $('#sv-play').addEventListener('click', () => {
    begin();
    own.forEach(([s, c], i) => sky.later(300 + i * 850, () => sky.launch(0.14 + 0.72 * ((i * 0.382 + 0.3) % 1), 0.14 + 0.28 * ((i * 0.618) % 1), { shape: s, colors: colorOf(c) })));
    sky.later(300 + own.length * 850 + 1400, () => { say('fink', 'Bravo! Deine Show war super!', 3000); endShow(); });
  });
  showBtn.addEventListener('click', () => {
    if (show) { endShow(); return; }
    bigShow();
  });
  function bigShow() {
    setFull(true);
    begin();
    // Vorhang auf: kurz dunkel mit dem Titel, dann wird es hell über der Stadt
    const title = $('#sv-title'), OPEN = 2600;
    title.innerHTML = `<span>🎆</span><b>Das große Feuerwerk</b><i>von ${esc(p.name)}</i>`;
    title.hidden = false;
    sky.later(OPEN - 100, () => { title.hidden = true; });
    // Countdown: Die Kirchturmuhr läuft auf Mitternacht zu, bei jeder Zahl schlägt die Glocke
    const COUNT = OPEN + 5000;
    [5, 4, 3, 2, 1].forEach((k, i) => sky.later(OPEN + i * 1000, () => { clock(-6 * (k - 1), -12 * (k - 1)); sound.bell(); sky.explode(0.5, 0.3, { text: String(k), r: 0.15, life: 950, soft: true, colors: ['#ffffff', '#bfe2ff'] }); }));
    sky.later(COUNT - 100, () => say('fink', 'Los geht’s!'));
    const n = Math.min(160, st.rockets), len = Math.min(38000, 1500 + n * 620), pool = shapes.map((x) => x[0]);
    for (let i = 0; i < n; i++) {
      // gegen Ende schneller hintereinander
      sky.later(COUNT + len * Math.pow(i / n, 0.8), () => sky.launch(0.08 + Math.random() * 0.84, 0.1 + Math.random() * 0.42, { shape: Math.random() < 0.4 ? 'kugel' : pool[Math.floor(Math.random() * pool.length)], colors: colorOf('bunt') }));
    }
    let at = COUNT + len + 900;
    for (let i = 0; i < Math.min(12, st.gold); i++, at += 500) sky.later(at, () => sky.launch(0.15 + Math.random() * 0.7, 0.16 + Math.random() * 0.2, { shape: 'regen', big: true, colors: ['#ffd23f', '#fff0a8'] }));
    if (st.got.has('finale')) { for (let i = 0; i < 14; i++) sky.later(at + i * 140, () => sky.launch(0.05 + (i % 7) * 0.15, 0.12 + (i % 3) * 0.12, { big: i % 3 === 0, colors: colorOf('bunt') })); at += 2600; }
    sky.later(at + 700, () => sky.explode(0.5, 0.3, { text: String(year), r: 0.19, colors: ['#ffd23f', '#fff6cf', '#ffffff'] }));
    sky.later(at + 1500, () => say('fink', `Frohes neues Jahr, ${p.name}!`, 4500));
    sky.later(at + 5200, () => { endShow(); say('fink', 'Tippe in den Himmel – jetzt bist du dran!', 4000); });
  }
  const hide = () => { if (document.hidden && show) endShow(); };
  document.addEventListener('visibilitychange', hide);
  paint();
  return () => { clearTimeout(bubbleTimer); document.removeEventListener('visibilitychange', hide); document.removeEventListener('keydown', onKey); window.removeEventListener('resize', layout); document.documentElement.classList.remove('sv-noscroll'); sky.destroy(); sound.close(); };
}
