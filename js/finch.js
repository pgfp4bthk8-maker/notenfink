// Der Fink – Maskottchen von Notenfink, als SVG ohne Bilddatei.
// mood: 'normal' | 'happy' (Augen zu, Note im Schnabel-Umfeld) | 'sing' (Schnabel offen, pfeift – seit 0.13.0)
// wear (seit 0.28.0, Fink-Album): { kopf, augen, hals, hand } → Sachen aus album.js. Fehlt wear, trägt der Fink,
// was das aktuelle Profil gewählt hat (setFinchWear, von app.js bei jedem Ansichtswechsel gesetzt).

// Formen im selben Raster wie der Fink (viewBox 0 0 100 100, Kopf um 60/36, Auge 64/33, Bauch bis x 72)
const WEAR = {
  muetze: '<path d="M41 25 C41 4 79 4 79 25 Z" fill="#e0533d"/><path d="M51 11 l3 11 M60 9 v13 M69 11 l-3 11" stroke="#c13f2c" stroke-width="2"/>'
    + '<rect x="39" y="21" width="42" height="7" rx="3.5" fill="#fff" stroke="#e3d6bb" stroke-width="1"/><circle cx="60" cy="6.5" r="5.5" fill="#fff" stroke="#e3d6bb" stroke-width="1"/>',
  zylinder: '<rect x="49" y="1" width="22" height="18" rx="1.5" fill="#2b2b2b"/><rect x="49" y="13" width="22" height="4" fill="#e0533d"/>'
    + '<ellipse cx="60" cy="19" rx="17" ry="3.4" fill="#2b2b2b"/>',
  krone: '<path d="M44 21 L45 5 L52.5 13 L60 2 L67.5 13 L75 5 L76 21 Z" fill="#f2b705" stroke="#b8860b" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<circle cx="60" cy="16" r="2.4" fill="#e0533d"/><circle cx="51" cy="17" r="1.8" fill="#3b6fd8"/><circle cx="69" cy="17" r="1.8" fill="#3b6fd8"/>',
  kopfhoerer: '<path d="M46 40 Q42 10 64 12 Q78 13 79 24" stroke="#3b6fd8" stroke-width="4" fill="none" stroke-linecap="round"/>'
    + '<ellipse cx="47" cy="40" rx="6.5" ry="8.5" fill="#3b6fd8"/><ellipse cx="47" cy="40" rx="3.5" ry="5.5" fill="#7da0ec"/>',
  brille: '<path d="M71 32 l6 -1 M57 31 l-9 -2" stroke="#2b2b2b" stroke-width="1.8" stroke-linecap="round"/>'
    + '<circle cx="64" cy="33" r="7" fill="#fff" fill-opacity=".25" stroke="#2b2b2b" stroke-width="2"/>',
  sonnenbrille: '<path d="M55 30 l-8 -3 M75 30 l4 1" stroke="#e0533d" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M55 28 h20 q1 0 1 2 q-1 9 -9 9 h-2 q-8 0 -10 -9 q0 -2 0 -2z" fill="#25303f" stroke="#e0533d" stroke-width="2" stroke-linejoin="round"/>'
    + '<path d="M59 31 l5 -1.6 M61 34.5 l7 -2.2" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>',
  fliege: '<path d="M62 56 L51 50 L52 62 Z M62 56 L73 50 L72 62 Z" fill="#e0533d"/><circle cx="62" cy="56" r="3" fill="#c13f2c"/>',
  schal: '<path d="M43 51 Q60 60 78 49 L79 56 Q60 67 43 58 Z" fill="#3b6fd8"/><path d="M49 55 L44 75 L52 76 L55 58 Z" fill="#3b6fd8"/>'
    + '<path d="M54 56 l-1 5 M62 57 l0 6 M70 55 l1 5 M45 71 l7 1" stroke="#fff" stroke-width="2"/>',
  medaille: '<path d="M52 51 L60 66 L68 51" stroke="#3b6fd8" stroke-width="4" fill="none" stroke-linejoin="round"/>'
    + '<circle cx="60" cy="69" r="7" fill="#f2b705" stroke="#b8860b" stroke-width="1.2"/><path d="M60 64.6 l1.3 2.8 3 .3 -2.3 2 .7 3 -2.7 -1.6 -2.7 1.6 .7 -3 -2.3 -2 3 -.3z" fill="#fff"/>',
  trompete: '<g transform="rotate(-8 78 78)"><rect x="58" y="76" width="30" height="3.2" rx="1.6" fill="#f2b705" stroke="#b8860b" stroke-width=".8"/>'
    + '<path d="M86 77.6 L98 70 L98 85.2 Z" fill="#f2b705" stroke="#b8860b" stroke-width=".8" stroke-linejoin="round"/>'
    + '<rect x="56" y="75.5" width="3" height="4.2" rx="1" fill="#b8860b"/>'
    + '<rect x="66" y="70" width="2.6" height="6" fill="#b8860b"/><rect x="71" y="70" width="2.6" height="6" fill="#b8860b"/><rect x="76" y="70" width="2.6" height="6" fill="#b8860b"/>'
    + '<path d="M62 79 q0 6 6 6 h14 q4 0 4 -6" stroke="#f2b705" stroke-width="2.6" fill="none"/></g>',
  zauberstab: '<path d="M72 92 L86 64" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M87 52 l3.2 6.6 7.2 .9 -5.3 5 1.4 7.1 -6.5 -3.5 -6.5 3.5 1.4 -7.1 -5.3 -5 7.2 -.9z" fill="#f2b705" stroke="#b8860b" stroke-width="1" stroke-linejoin="round"/>',
  pokal: '<path d="M74 62 h20 q0 14 -10 16 q-10 -2 -10 -16z" fill="#f2b705" stroke="#b8860b" stroke-width="1.2"/>'
    + '<path d="M74 65 q-5 0 -4 5 q1 3 6 4 M94 65 q5 0 4 5 q-1 3 -6 4" stroke="#b8860b" stroke-width="1.6" fill="none"/>'
    + '<rect x="82" y="78" width="4" height="6" fill="#b8860b"/><rect x="77" y="84" width="14" height="4" rx="1.5" fill="#b8860b"/>',
};
const ORDER = ['hals', 'augen', 'kopf', 'hand'];
let defaultWear = {};
/** Was der Fink trägt, wenn finchSvg ohne wear aufgerufen wird ({ kopf, augen, hals, hand }) */
export function setFinchWear(wear) { defaultWear = wear && typeof wear === 'object' ? { ...wear } : {}; }

export function finchSvg(size = 80, mood = 'normal', wear = defaultWear) {
  const extra = ORDER.map((slot) => (wear && WEAR[wear[slot]]) || '').join('');
  const eye = mood === 'happy' || mood === 'sing'
    ? '<path d="M60 33 q4 -4 8 0" stroke="#2b2b2b" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    : '<circle cx="64" cy="33" r="4.2" fill="#2b2b2b"/><circle cx="65.4" cy="31.6" r="1.4" fill="#fff"/>';
  const note = mood === 'happy'
    ? '<g fill="#3b6fd8"><ellipse cx="90" cy="20" rx="4.5" ry="3.4" transform="rotate(-20 90 20)"/><rect x="93.2" y="3" width="2" height="16" rx="1"/><path d="M95 3 q6 3 4 9 q-1 -4 -4 -5z"/></g>'
    : mood === 'sing'
      ? '<g class="finch-notes" fill="#3b6fd8"><ellipse cx="88" cy="22" rx="3.6" ry="2.7" transform="rotate(-20 88 22)"/><rect x="90.6" y="9" width="1.6" height="13" rx=".8"/>'
        + '<ellipse cx="97" cy="12" rx="2.8" ry="2.1" transform="rotate(-20 97 12)"/><rect x="99" y="2" width="1.3" height="10" rx=".6"/></g>'
      : '';
  const beak = mood === 'sing'
    ? '<path d="M78 33 L93 31 L79 37 Z" fill="#f08a24"/><path d="M78 39 L90 45 L78 42 Z" fill="#d9731a"/>'
    : '<path d="M78 34 L92 38 L78 42 Z" fill="#f08a24"/>';
  return `<svg class="finch" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
  <path d="M14 66 L2 76 L6 60 Z" fill="#8a5a2b"/>
  <ellipse cx="44" cy="60" rx="34" ry="28" fill="#f6c343"/>
  <ellipse cx="50" cy="68" rx="22" ry="16" fill="#fff3c4"/>
  <path d="M22 52 q14 -10 30 4 q-10 16 -30 10 z" fill="#d98a2b"/>
  <path d="M26 56 q10 -4 20 4" stroke="#8a5a2b" stroke-width="2" fill="none" stroke-linecap="round"/>
  <circle cx="60" cy="36" r="20" fill="#f6c343"/>
  <path d="M46 22 q12 -10 26 0 q-12 -2 -26 0z" fill="#e0533d"/>
  ${eye}
  <circle cx="58" cy="44" r="4" fill="#f4a3a3" opacity=".7"/>
  ${beak}
  <path d="M38 86 l-3 8 M38 86 l2 8 M54 86 l-2 8 M54 86 l3 8" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/>
  ${extra}
  ${note}
</svg>`;
}
