// Lernpfad als gemalte Landschaft (seit 0.98.0, Nutzer-Wunsch 01.01.2027): ein breites Bild zum Wischen.
// Der Weg führt vom Nest über Bach, Wald und See in die Berge und endet auf der großen Bühne. Der Fink steht
// auf der Stufe, an der das Kind übt. Was noch kommt, liegt im Nebel.
// Eigene SVG-Zeichnung, alle Farben als CSS-Variablen (--m-…, css/app.css), damit sie zu den drei Aussehen passt.

import { finchSvg, finchWear } from './finch.js';

const H = 340, STEP = 132, X0 = 96, END = 210;   // Höhe, Abstand der Stufen, erste Stufe, Platz für die Bühne
const px = (i) => X0 + i * STEP, py = (i) => Math.round(222 + 34 * Math.sin(i * 1.3 + 0.6));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const mapWidth = (n) => px(n - 1) + END;
const f = (name) => `style="fill:var(--m-${name})"`;
const s = (name, w) => `style="fill:none;stroke:var(--m-${name});stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"`;

/** Weg von Stufe a bis b (Index ab 0) als weiche Linie */
function road(a, b) {
  let d = `M${px(a)} ${py(a)}`;
  for (let i = a; i < b; i++) d += ` C${px(i) + STEP / 2} ${py(i)} ${px(i + 1) - STEP / 2} ${py(i + 1)} ${px(i + 1)} ${py(i + 1)}`;
  return d;
}

// ---------- Dinge in der Landschaft: x = Mitte, y = Boden, k = Größe ----------
const at = (x, y, k, body) => `<g transform="translate(${Math.round(x)} ${Math.round(y)}) scale(${k})">${body}</g>`;
const THINGS = {
  tree: `<rect x="-4" y="-22" width="8" height="22" ${f('trunk')}/><circle cx="0" cy="-40" r="22" ${f('leaf')}/><circle cx="-14" cy="-30" r="14" ${f('leaf')}/><circle cx="15" cy="-31" r="14" ${f('leaf2')}/><circle cx="5" cy="-48" r="11" ${f('leaf2')}/>`,
  pine: `<rect x="-3" y="-12" width="6" height="12" ${f('trunk')}/><path d="M0 -70 L16 -44 H-16Z M0 -54 L21 -26 H-21Z M0 -38 L25 -9 H-25Z" ${f('pine')}/>`,
  snowpine: `<rect x="-3" y="-12" width="6" height="12" ${f('trunk')}/><path d="M0 -70 L16 -44 H-16Z M0 -54 L21 -26 H-21Z M0 -38 L25 -9 H-25Z" ${f('pine')}/><path d="M0 -70 L9 -55 L3 -58 L-2 -54 L-9 -55Z M-15 -33 L-21 -26 H-9Z M16 -33 L21 -26 H10Z M-20 -15 L-25 -9 H-12Z M20 -15 L25 -9 H12Z" ${f('snow')}/>`,
  bush: `<circle cx="-11" cy="-8" r="10" ${f('leaf2')}/><circle cx="10" cy="-8" r="11" ${f('leaf')}/><circle cx="0" cy="-14" r="11" ${f('leaf')}/>`,
  flowers: [[-16, 0, 'red'], [-4, 5, 'yellow'], [9, -1, 'blue'], [20, 4, 'red']].map(([x, y, c]) => `<path d="M${x} ${y} v-9" ${s('leaf2', 2)}/><circle cx="${x}" cy="${y - 11}" r="4" ${f(c)}/><circle cx="${x}" cy="${y - 11}" r="1.5" ${f('snow')}/>`).join(''),
  rock: `<path d="M-20 0 L-13 -15 L2 -20 L17 -10 L21 0Z" ${f('rock')}/><path d="M2 -20 L17 -10 L21 0 H6Z" ${f('rock2')}/>`,
  nest: `<rect x="-6" y="-44" width="12" height="44" ${f('trunk')}/><path d="M0 -36 L32 -50" ${s('trunk', 7)}/><circle cx="-12" cy="-64" r="26" ${f('leaf')}/><circle cx="12" cy="-78" r="24" ${f('leaf2')}/><circle cx="-4" cy="-88" r="18" ${f('leaf')}/><path d="M20 -56 Q36 -36 52 -56Z" ${f('nest')}/><path d="M22 -52 H50 M25 -47 H46" ${s('trunk', 1.5)}/><ellipse cx="31" cy="-58" rx="5" ry="6" ${f('snow')}/><ellipse cx="41" cy="-58" rx="5" ry="6" ${f('snow')}/>`,
  house: `<rect x="-24" y="-28" width="48" height="28" ${f('wall')}/><path d="M-30 -27 L0 -52 L30 -27Z" ${f('roof')}/><rect x="-6" y="-17" width="12" height="17" ${f('trunk')}/><rect x="-19" y="-20" width="9" height="9" ${f('light')}/><rect x="11" y="-20" width="9" height="9" ${f('light')}/>`,
  mill: `<path d="M-15 0 L-10 -48 H10 L15 0Z" ${f('wall')}/><path d="M-13 -47 L0 -62 L13 -47Z" ${f('roof')}/><rect x="-5" y="-15" width="10" height="15" ${f('trunk')}/><path d="M0 -48 L24 -72 M0 -48 L-24 -24 M0 -48 L-24 -72 M0 -48 L24 -24" ${s('trunk', 3)}/><path d="M6 -54 L24 -72 L29 -66 L12 -49Z M-6 -42 L-24 -24 L-29 -30 L-12 -47Z M-6 -54 L-24 -72 L-18 -77 L-1 -60Z M6 -42 L24 -24 L18 -19 L1 -36Z" ${f('snow')}/>`,
  boat: `<path d="M-22 -8 H22 L14 3 H-14Z" ${f('roof')}/><path d="M0 -9 V-42" ${s('trunk', 3)}/><path d="M3 -40 L21 -13 H3Z" ${f('snow')}/><path d="M-3 -34 L-15 -13 H-3Z" ${f('yellow')}/>`,
  tent: `<path d="M-28 0 L0 -38 L28 0Z" ${f('yellow')}/><path d="M-9 0 L0 -38 L9 0Z" ${f('trunk')}/><path d="M0 -38 V-48" ${s('trunk', 2)}/><path d="M0 -49 L13 -44 L0 -40Z" ${f('red')}/>`,
  mushroom: `<rect x="-4" y="-13" width="8" height="13" rx="3" ${f('snow')}/><path d="M-14 -11 Q0 -33 14 -11Z" ${f('red')}/><circle cx="-4" cy="-17" r="2.2" ${f('snow')}/><circle cx="5" cy="-15" r="2" ${f('snow')}/>`,
  snowman: `<circle cx="0" cy="-13" r="14" ${f('snow')}/><circle cx="0" cy="-35" r="10" ${f('snow')}/><path d="M0 -35 L12 -33 L0 -31Z" ${f('yellow')}/><circle cx="-3" cy="-38" r="1.6" ${f('trunk')}/><circle cx="4" cy="-38" r="1.6" ${f('trunk')}/><path d="M-9 -27 Q0 -22 9 -27" ${s('red', 4)}/><path d="M-8 -43 H8 M-5 -43 V-52 H5 V-43" ${s('trunk', 3)}/>`,
  sign: `<path d="M0 0 V-30" ${s('trunk', 4)}/><path d="M-16 -36 H12 L20 -28 L12 -20 H-16Z" ${f('nest')}/><path d="M-4 -24 v-8 l6 -1.5 v7" ${s('trunk', 1.6)}/><circle cx="-5.5" cy="-24" r="2" ${f('trunk')}/><circle cx=".5" cy="-26" r="2" ${f('trunk')}/>`,
  stage: `<path d="M-66 0 V-16 H66 V0Z" ${f('trunk')}/><path d="M-60 -16 V-70 Q0 -126 60 -70 V-16Z" ${f('roof')}/><path d="M-48 -16 V-66 Q0 -108 48 -66 V-16Z" ${f('wall')}/><path d="M-48 -16 V-66 Q-38 -76 -28 -83 Q-26 -44 -40 -16Z M48 -16 V-66 Q38 -76 28 -83 Q26 -44 40 -16Z" ${f('red')}/>`
    + [-44, -22, 0, 22, 44].map((x) => `<circle cx="${x}" cy="${Math.round(-103 + Math.abs(x) * 0.52)}" r="4" ${f('light')}/>`).join('')
    + `<path d="M0 -50 V-18 M-8 -17 H8" ${s('trunk', 2.5)}/><circle cx="0" cy="-52" r="4.5" ${f('rock')}/><path d="M-66 -122 v-22 l18 6 -18 7 M66 -72 v-34 l18 6 -18 7" ${s('yellow', 3)}/>`,
};

// Gegenden von links nach rechts: Anteil des Wegs und was hinten (am Horizont) bzw. vorn (am unteren Rand) steht
const LANDS = [
  { to: 0.2, back: ['house', 'tree', 'bush', 'mill', 'tree'], front: ['flowers', 'bush', 'flowers', 'sign'] },
  { to: 0.45, back: ['pine', 'tree', 'pine', 'pine', 'tree'], front: ['mushroom', 'bush', 'mushroom', 'flowers'] },
  { to: 0.65, back: ['tree', 'pine', 'house', 'bush', 'pine'], front: ['bush', 'flowers', 'tent', 'rock'] },
  { to: 0.85, back: ['pine', 'rock', 'pine', 'pine', 'rock'], front: ['rock', 'flowers', 'rock', 'bush'] },
  { to: 1.01, back: ['snowpine', 'snowpine', 'rock', 'snowpine', 'snowpine'], front: ['rock', 'snowpine', 'snowman', 'rock'] },
];
const SMALL = { snowpine: 0.62 };

/** Das Bild ohne Stufen-Knöpfe. total = Anzahl Stufen, u = höchste freie Stufe */
export function landscapeSvg(total, u) {
  const W = mapWidth(total), way = px(total - 1), share = (x) => x / way;
  let hills = `M0 ${H} V128`, near = `M0 ${H} V160`, tops = '', peaks = '';
  for (let x = 0; x <= W + 60; x += 60) {
    hills += ` Q${x + 30} ${Math.round(100 + 16 * Math.sin(x / 97))} ${x + 60} ${Math.round(128 + 8 * Math.sin(x / 71))}`;
    near += ` Q${x + 30} ${Math.round(146 + 9 * Math.sin(x / 83 + 1))} ${x + 60} ${Math.round(158 + 5 * Math.sin(x / 59))}`;
  }
  // Berge ab der Hälfte, nach rechts immer höher
  for (let x = way * 0.5, k = 0; x < W + 60; x += 92, k++) {
    const h = 44 + 74 * Math.min(1, (share(x) - 0.5) * 2) + (k % 2 ? 0 : 14), t = 150 - h, b = 74;
    peaks += `M${Math.round(x - b)} 160 L${Math.round(x)} ${Math.round(t)} L${Math.round(x + b)} 160Z `;
    if (h > 62) tops += `M${Math.round(x)} ${Math.round(t)} l${Math.round(b * 0.3)} ${Math.round(h * 0.33)} l-9 -5 l-8 8 l-9 -7 l-8 6 l-${Math.round(b * 0.6) - 34 > 0 ? Math.round(b * 0.6) - 34 : 10} -2Z `;
  }
  // Bach mit Brücke zwischen zwei Stufen, See zwischen Wald und Bergen, Schnee am Ende
  const b = Math.max(1, Math.round(total * 0.2)) - 1, bx = (px(b) + px(b + 1)) / 2, by = (py(b) + py(b + 1)) / 2;
  const lake = Math.round(way * 0.56), snow = Math.round(way * 0.83);
  const river = `M${bx - 26} 160 C${bx - 20} 190 ${bx - 2} ${by - 30} ${bx} ${by} C${bx + 2} ${by + 34} ${bx + 26} 296 ${bx + 8} ${H + 8}`;
  const busy = [[bx, 46], [lake, 104], [X0 - 40, 50]], free = (x, w) => busy.every(([c, r]) => Math.abs(x - c) > r + w);
  const things = [];
  const land = (x) => LANDS.find((l) => share(x) < l.to) || LANDS[LANDS.length - 1];
  for (let x = 150, k = 0; x < way + 10; x += 67, k++) {
    const t = land(x).back[k % 5];
    if (Math.abs(x - bx) > 44) things.push([166 + (k % 3) * 5, at(x, 166 + (k % 3) * 5, (k % 2 ? 0.62 : 0.74) * (SMALL[t] ? 0.95 : 1), THINGS[t])]);
  }
  for (let x = 205, k = 0; x < way + 60; x += 94, k++) {
    const t = land(x).front[k % 4], tall = t === 'tent' || t === 'snowpine' || t === 'snowman' || t === 'sign';
    // Hohe Dinge nur dort, wo der Weg darüber genug Platz lässt
    const i = Math.round((x - X0) / STEP), room = Math.min(...[i - 1, i, i + 1].filter((j) => j >= 0 && j < total && Math.abs(px(j) - x) < 84).map((j) => 330 - py(j) - 34).concat(99));
    if (free(x, 18)) things.push([328, at(x, 328, tall && room < 52 ? 0.7 : 0.9, THINGS[t])]);
  }
  things.sort((a, c) => a[0] - c[0]);
  const clouds = Array.from({ length: Math.ceil(W / 330) }, (_, i) => at(190 + i * 330, 44 + (i % 3) * 13, 0.8 + (i % 2) * 0.25,
    `<path d="M-34 10 Q-40 -6 -22 -8 Q-16 -24 2 -18 Q20 -24 24 -8 Q42 -6 36 10Z" ${f('cloud')}/>`)).join('');
  const fog = u < total ? px(u - 1) + STEP * 0.6 : W;
  return `<svg class="map-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <defs><linearGradient id="map-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--m-sky)"/><stop offset="1" style="stop-color:var(--m-sky2)"/></linearGradient>
      <linearGradient id="map-fog" gradientUnits="userSpaceOnUse" x1="${fog}" y1="0" x2="${fog + 190}" y2="0"><stop offset="0" style="stop-color:var(--m-fog);stop-opacity:0"/><stop offset="1" style="stop-color:var(--m-fog);stop-opacity:.56"/></linearGradient>
      <linearGradient id="map-snow" gradientUnits="userSpaceOnUse" x1="${snow}" y1="0" x2="${snow + 150}" y2="0"><stop offset="0" style="stop-color:var(--m-snow);stop-opacity:0"/><stop offset="1" style="stop-color:var(--m-snow);stop-opacity:.9"/></linearGradient></defs>
    <rect width="${W}" height="180" fill="url(#map-sky)"/><circle cx="70" cy="52" r="24" ${f('sun')}/>${clouds}
    <path d="${peaks}" ${f('peak')}/><path d="${tops}" ${f('snow')}/>
    <path d="${hills} V${H}Z" ${f('hill')}/><path d="${near} V${H}Z" ${f('ground')}/>
    <path d="${near} V${H}Z" fill="url(#map-snow)"/>
    <ellipse cx="${lake}" cy="306" rx="104" ry="25" ${f('water')}/><path d="M${lake - 62} 312 h30 M${lake + 24} 300 h34" ${s('water2', 3)}/>${at(lake - 8, 306, 0.78, THINGS.boat)}
    <path d="${river}" ${s('water', 26)}/><path d="${river}" ${s('water2', 2.5)} stroke-dasharray="16 26"/>
    ${at(46, 190, 1.02, THINGS.nest)}${things.filter((t) => t[0] < 300).map((t) => t[1]).join('')}
    <path d="${road(0, total - 1)} q60 -6 92 -16" ${s('road2', 30)}/><path d="${road(0, total - 1)} q60 -6 92 -16" ${s('road', 23)}/>
    ${u > 1 ? `<path d="${road(0, Math.min(u, total) - 1)}" ${s('done', 9)}/>` : ''}
    <path d="M${bx - 26} ${by - 22} q26 -12 52 0 M${bx - 26} ${by + 17} q26 -12 52 0 M${bx - 25} ${by - 22} v10 M${bx} ${by - 28} v10 M${bx + 25} ${by - 22} v10" ${s('trunk', 4)}/>
    ${at(way + 128, py(total - 1) - 10, 1, THINGS.stage)}
    ${things.filter((t) => t[0] >= 300).map((t) => t[1]).join('')}
    ${u < total ? `<rect x="${fog}" width="${W - fog}" height="${H}" fill="url(#map-fog)"/>` : ''}
  </svg>`;
}

/** Karte mit Knöpfen. stages: [{ title }], n = hier übt das Kind, u = höchste freie Stufe, sel = gewählte Stufe */
export function mapHtml({ stages, n, u, sel }) {
  const total = stages.length;
  return `<div class="map" role="group" aria-label="Lernpfad mit ${total} Stufen"><div class="map-in" style="width:${mapWidth(total)}px">
    ${landscapeSvg(total, u)}
    ${stages.map((x, i) => {
    const m = i + 1, state = m < u || (m === u && u === total && m !== n) ? 'ok' : m === u ? 'free' : 'later';
    return `<button type="button" class="map-dot ${m === n ? 'cur ' : ''}${state}${m === sel ? ' sel' : ''}" data-map="${m}" style="left:${px(i)}px;top:${py(i)}px" aria-pressed="${m === sel}"
      aria-label="Stufe ${m}: ${esc(x.title)}, ${m === n ? 'hier bist du' : state === 'ok' ? 'geschafft' : state === 'free' ? 'frei' : 'kommt später'}">${m}</button>`;
  }).join('')}
    <div class="map-finch" style="left:${px(n - 1)}px;top:${py(n - 1)}px" aria-hidden="true">${finchSvg(62, 'normal', { ...(finchWear() || {}), ort: null })}</div>
  </div></div>`;
}

/**
 * Karte bedienen: antippen wählt eine Stufe (onPick). from = Stufe, auf der der Fink beim letzten Mal stand:
 * Er hüpft dann zur neuen Stufe. Gibt die Rollstelle über keep() weiter.
 */
export function wireMap(root, { n, from, scroll, onPick }) {
  const box = root.querySelector('.map'), finch = root.querySelector('.map-finch');
  const center = (m) => px(m - 1) - box.clientWidth / 2;
  box.scrollLeft = scroll != null ? scroll : center(n);
  if (from && from !== n && from >= 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finch.style.transition = 'none';
    finch.style.left = `${px(from - 1)}px`; finch.style.top = `${py(from - 1)}px`;
    finch.getBoundingClientRect();   // erst dort zeichnen, dann losgehen
    finch.style.transition = '';
    finch.classList.add('hop');
    finch.style.left = `${px(n - 1)}px`; finch.style.top = `${py(n - 1)}px`;
    finch.addEventListener('transitionend', () => finch.classList.remove('hop'), { once: true });
  }
  root.querySelectorAll('[data-map]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-map]').forEach((x) => { x.classList.toggle('sel', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    onPick(Number(b.dataset.map));
  }));
  let last = box.scrollLeft;   // beim Verlassen ist die Karte schon weg, deshalb mitschreiben
  box.addEventListener('scroll', () => { last = box.scrollLeft; }, { passive: true });
  return { scroll: () => last, center: (m) => box.scrollTo({ left: center(m), behavior: 'smooth' }) };
}
