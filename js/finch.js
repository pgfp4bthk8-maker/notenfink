// Der Fink – Maskottchen von Notenfink, als SVG ohne Bilddatei.
// mood: 'normal' | 'happy' (Augen zu, Note im Schnabel-Umfeld) | 'sing' (Schnabel offen, pfeift – seit 0.13.0)
// wear (seit 0.28.0, Fink-Album): { kopf, augen, hals, hand } → Sachen aus album.js. Fehlt wear, trägt der Fink,
// was das aktuelle Profil gewählt hat (setFinchWear, von app.js bei jedem Ansichtswechsel gesetzt).
// Seit 0.58.0 außerdem ruecken (teils hinter dem Körper: BACK), ort (Bild hinter dem Fink: PLACE) und farbe
// (Federfarbe: FEATHER). Der Ort erscheint nur, wenn wear ausdrücklich übergeben wird (Album, Startseite) –
// in den vielen kleinen Finken (Ergebnis, Gehör, Lernpfad …) wäre ein Bild dahinter zu unruhig.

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
  // ---- Seite 2 (seit 0.58.0) ----
  piratenhut: '<path d="M38 24 Q60 -2 82 24 Q71 17 60 19 Q49 17 38 24 Z" fill="#2b2b2b"/>'
    + '<path d="M38 24 Q49 17 60 19 Q71 17 82 24" stroke="#f2b705" stroke-width="1.8" fill="none"/>'
    + '<circle cx="60" cy="11" r="4.2" fill="#fff"/><circle cx="58.5" cy="10.5" r="1" fill="#2b2b2b"/><circle cx="61.5" cy="10.5" r="1" fill="#2b2b2b"/>'
    + '<path d="M57.6 13.4 h4.8" stroke="#2b2b2b" stroke-width=".9"/>'
    + '<path d="M73 13 Q86 2 92 6 Q84 8 76 17 Z" fill="#e0533d"/>',
  zauberhut: '<path d="M44 23 L66 -4 L76 23 Z" fill="#3b4fb8" stroke="#2a3a8c" stroke-width="1" stroke-linejoin="round"/>'
    + '<ellipse cx="60" cy="23" rx="19" ry="3.6" fill="#2a3a8c"/>'
    + '<path d="M60 9 l1.2 2.5 2.7 .4 -2 1.9 .5 2.7 -2.4 -1.3 -2.4 1.3 .5 -2.7 -2 -1.9 2.7 -.4z" fill="#f2b705"/>'
    + '<circle cx="68" cy="16" r="1.3" fill="#f2b705"/><circle cx="64" cy="3" r="1" fill="#f2b705"/><path d="M53 17 l1 -2.2 1 2.2 -1 2.2z" fill="#fff"/>',
  rockbrille: '<path d="M54 31 l-7 -2 M75 31 l3 0" stroke="#e0533d" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M65 23.5 l2.6 5.3 5.8 .8 -4.2 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.2 -4.1 5.8 -.8z" fill="#ff5fa2" stroke="#c2185b" stroke-width="1.4" stroke-linejoin="round"/>'
    + '<path d="M62 30 l3 -1.4" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>',
  augenklappe: '<path d="M44 24 L76 40 M78 29 L80 28" stroke="#2b2b2b" stroke-width="1.8" stroke-linecap="round"/>'
    + '<ellipse cx="64" cy="33" rx="7" ry="6.2" fill="#2b2b2b"/><path d="M60 30.5 q3 -1.6 6 -.6" stroke="#555" stroke-width="1.2" fill="none" stroke-linecap="round"/>',
  notenkette: '<path d="M46 51 Q60 62 76 50" stroke="#b8860b" stroke-width="1.6" fill="none" stroke-dasharray="2 1.5"/>'
    + '<ellipse cx="59" cy="67" rx="4.4" ry="3.3" transform="rotate(-20 59 67)" fill="#f2b705" stroke="#b8860b" stroke-width="1"/>'
    + '<rect x="62.2" y="55.5" width="2" height="11.5" rx="1" fill="#f2b705" stroke="#b8860b" stroke-width=".6"/>'
    + '<path d="M64.2 55.5 q5 2.5 3 8 q-.8 -3.5 -3 -4.2z" fill="#f2b705" stroke="#b8860b" stroke-width=".6"/>',
  freundband: '<path d="M45 51 Q60 63 77 50" stroke="#8a5a2b" stroke-width="1.2" fill="none"/>'
    + '<g stroke="#fff" stroke-width=".8"><circle cx="48" cy="54" r="2.6" fill="#e0533d"/><circle cx="52.5" cy="57" r="2.6" fill="#f2b705"/>'
    + '<circle cx="57" cy="58.7" r="2.6" fill="#3fa34d"/><circle cx="61.5" cy="59" r="2.6" fill="#3b6fd8"/><circle cx="66" cy="58" r="2.6" fill="#9b59b6"/>'
    + '<circle cx="70.5" cy="56" r="2.6" fill="#ff5fa2"/><circle cx="74.5" cy="53" r="2.6" fill="#f08a24"/></g>'
    + '<path d="M61.5 61.5 l2.4 5 -2.4 -1.2 -2.4 1.2 z" fill="#e0533d"/><path d="M58 65 c0 -3 4 -3 3.5 0 c-.5 2 -3 3 -3.5 4 c-.5 -1 -3 -2 -3.5 -4 c-.5 -3 3.5 -3 3.5 0z" fill="#e0533d"/>',
  goldtrompete: '<g transform="rotate(-14 76 74)"><rect x="54" y="74" width="34" height="4" rx="2" fill="#ffd54a" stroke="#b8860b" stroke-width=".9"/>'
    + '<path d="M86 76 L100 66 L100 86 Z" fill="#ffd54a" stroke="#b8860b" stroke-width=".9" stroke-linejoin="round"/>'
    + '<path d="M88 75 L99 68" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>'
    + '<rect x="52" y="73.4" width="3.2" height="5.2" rx="1" fill="#b8860b"/>'
    + '<rect x="64" y="67" width="3" height="7" fill="#b8860b"/><rect x="69.5" y="67" width="3" height="7" fill="#b8860b"/><rect x="75" y="67" width="3" height="7" fill="#b8860b"/>'
    + '<path d="M60 78 q0 7 7 7 h15 q5 0 5 -7" stroke="#ffd54a" stroke-width="3" fill="none"/></g>'
    + '<g fill="#fff" stroke="#f2b705" stroke-width=".7"><path d="M95 54 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z"/><path d="M84 60 l.8 2 2 .8 -2 .8 -.8 2 -.8 -2 -2 -.8 2 -.8z"/></g>',
  dirigent: '<path d="M70 86 L95 55" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M70 86 L95 55" stroke="#c9c2b0" stroke-width=".7" stroke-linecap="round"/>'
    + '<ellipse cx="72" cy="83.5" rx="3.6" ry="4.6" transform="rotate(40 72 83.5)" fill="#8a5a2b"/>'
    + '<path d="M86 50 q6 -3 11 1 M89 45 q5 -2 9 1" stroke="#3b6fd8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".7"/>'
    + '<g fill="#3b6fd8"><ellipse cx="82" cy="47" rx="2.6" ry="2" transform="rotate(-20 82 47)"/><rect x="83.6" y="39" width="1.2" height="8" rx=".6"/></g>',
  rucksack: '<path d="M18 48 Q30 43 40 50" stroke="#2e7d32" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    + '<rect x="3" y="45" width="17" height="25" rx="5" fill="#4caf50" stroke="#2e7d32" stroke-width="1.3"/>'
    + '<path d="M3.5 53 Q11.5 49 19.5 53" stroke="#2e7d32" stroke-width="1.3" fill="none"/>'
    + '<g fill="#fff"><ellipse cx="10" cy="64" rx="2.3" ry="1.8" transform="rotate(-20 10 64)"/><rect x="11.4" y="57" width="1.1" height="7" rx=".5"/></g>',
  umhang: '<circle cx="50" cy="52" r="3.4" fill="#f2b705" stroke="#b8860b" stroke-width="1"/>',
};
// Teile, die hinter dem Körper liegen (seit 0.58.0)
const BACK = {
  umhang: '<path d="M54 46 C40 24 14 24 2 40 L0 94 Q12 86 20 96 Q30 86 40 96 Q46 90 52 92 Q46 70 56 52 Z" fill="#e0533d" stroke="#b33a26" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<path d="M40 36 Q16 40 8 70 M30 42 Q16 60 14 88" stroke="#b33a26" stroke-width="1.2" fill="none" opacity=".55"/>',
};
// Bilder hinter dem Fink (seit 0.58.0), im Raster 0–100; der Fink steht mit den Füßen bei y ≈ 94
const PLACE = {
  buehne: '<rect x="0" y="0" width="100" height="100" rx="12" fill="#3b2a4f"/>'
    + '<path d="M50 0 L22 92 H78 Z" fill="#fff6c8" opacity=".25"/><path d="M84 0 L58 92 H92 Z" fill="#fff6c8" opacity=".12"/>'
    + '<path d="M0 12 Q10 0 0 0 Z M0 0 H18 Q12 40 18 100 H12 Q0 100 0 88 Z" fill="#c0392b"/>'
    + '<path d="M100 0 H82 Q88 40 82 100 H88 Q100 100 100 88 Z" fill="#c0392b"/>'
    + '<path d="M0 0 H100 V9 Q75 15 50 9 Q25 15 0 9 Z" fill="#a8312a"/>'
    + '<rect x="0" y="92" width="100" height="8" fill="#8a5a2b"/><path d="M0 92 H100" stroke="#6d4520" stroke-width="1.4"/>'
    + '<g fill="#f2b705"><circle cx="30" cy="95.5" r="1.3"/><circle cx="50" cy="95.5" r="1.3"/><circle cx="70" cy="95.5" r="1.3"/></g>',
  piratenschiff: '<rect x="0" y="0" width="100" height="100" rx="12" fill="#bfe4f7"/>'
    + '<circle cx="84" cy="14" r="7" fill="#ffe082"/>'
    + '<path d="M0 74 Q12 70 25 74 T50 74 T75 74 T100 74 V100 H0 Z" fill="#3b8fd8"/>'
    + '<path d="M10 4 V70" stroke="#8a5a2b" stroke-width="2.6"/><path d="M11 8 Q30 22 11 40 Z" fill="#fff" stroke="#d8d0bd" stroke-width=".8"/>'
    + '<path d="M11 6 L24 3 L11 0 Z" fill="#2b2b2b"/>'
    + '<path d="M0 86 H100 V100 H0 Z" fill="#8a5a2b"/><path d="M0 86 H100 M0 93 H100" stroke="#6d4520" stroke-width="1.2"/>'
    + '<path d="M0 82 H100 V86 H0 Z" fill="#6d4520"/><g fill="#8a5a2b"><rect x="4" y="76" width="3" height="7"/><rect x="92" y="76" width="3" height="7"/></g>'
    + '<path d="M0 98 Q25 94 50 98 T100 98" stroke="#7cc0f0" stroke-width="2" fill="none" opacity=".8"/>',
};
// Federfarben (seit 0.58.0; Namen und Sterne-Ziel in album.js FEATHERS): Körper, Bauch, Flügel, Flügel-Linie, Schopf, Schwanz
const FEATHER = {
  gold: { body: '#f2b705', belly: '#fff1b0', wing: '#c98f00', line: '#8a5a2b', crest: '#e0533d', tail: '#b8860b' },
  himmel: { body: '#7ec8f0', belly: '#e8f6fd', wing: '#3b8fd8', line: '#1f5f99', crest: '#f2b705', tail: '#3b6fd8' },
  wald: { body: '#6cc070', belly: '#e6f6df', wing: '#3f8f45', line: '#2e6a33', crest: '#f08a24', tail: '#2e7d32' },
  nacht: { body: '#3a4a8c', belly: '#c9d2f2', wing: '#25306a', line: '#151c45', crest: '#f2b705', tail: '#25306a' },
  flamingo: { body: '#ff9cc2', belly: '#ffe6f0', wing: '#e8619a', line: '#a8325f', crest: '#9b59b6', tail: '#e8619a' },
  lila: { body: '#b48ad8', belly: '#f1e6fa', wing: '#8a5ab8', line: '#5e3585', crest: '#f2b705', tail: '#7a46a8' },
  feuer: { body: '#ef5a3c', belly: '#ffe0d2', wing: '#b83722', line: '#7a2414', crest: '#f2b705', tail: '#b83722' },
  schnee: { body: '#f4f4f0', belly: '#ffffff', wing: '#cfd8dc', line: '#90a4ae', crest: '#7ec8f0', tail: '#b0bec5' },
  tuerkis: { body: '#3cc8be', belly: '#dcf7f4', wing: '#1f9a91', line: '#136660', crest: '#ff5fa2', tail: '#1f9a91' },
  schoko: { body: '#9c6b44', belly: '#f0dcc4', wing: '#6d4520', line: '#4a2e14', crest: '#ff5fa2', tail: '#6d4520' },
  silber: { body: '#c4ccd4', belly: '#f2f5f7', wing: '#8d99a6', line: '#5b6670', crest: '#3b6fd8', tail: '#8d99a6' },
  regenbogen: { body: 'url(#nf-rainbow)', belly: '#fffbe6', wing: '#3b6fd8', line: '#25306a', crest: '#e0533d', tail: '#9b59b6' },
};
const BASE = { body: '#f6c343', belly: '#fff3c4', wing: '#d98a2b', line: '#8a5a2b', crest: '#e0533d', tail: '#8a5a2b' };
const RAINBOW = '<defs><linearGradient id="nf-rainbow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0533d"/>'
  + '<stop offset=".25" stop-color="#f2b705"/><stop offset=".5" stop-color="#6cc070"/><stop offset=".75" stop-color="#3b8fd8"/><stop offset="1" stop-color="#9b59b6"/></linearGradient></defs>';
/** Federfarbe als kleiner Kreis (Album-Auswahl) */
export function featherSwatch(id, size = 40) {
  const c = FEATHER[id] || BASE;
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${id === 'regenbogen' ? RAINBOW : ''}
    <circle cx="20" cy="20" r="18" fill="${c.body}" stroke="${c.wing}" stroke-width="3"/><circle cx="24" cy="25" r="8" fill="${c.belly}"/><path d="M12 10 q8 -6 16 0 q-8 -1.5 -16 0z" fill="${c.crest}"/></svg>`;
}

const ORDER = ['hals', 'augen', 'kopf', 'ruecken', 'hand'];
let defaultWear = {};
/** Was der Fink trägt, wenn finchSvg ohne wear aufgerufen wird ({ kopf, augen, hals, hand, ruecken, farbe }; ort gilt dort nicht) */
export function setFinchWear(wear) { defaultWear = wear && typeof wear === 'object' ? { ...wear } : {}; }
/** Alles, was gerade gewählt ist – mit Ort (für Album und Startseite) */
export const finchWear = () => ({ ...defaultWear });

export function finchSvg(size = 80, mood = 'normal', wear) {
  if (!wear) { wear = { ...defaultWear }; delete wear.ort; }   // Ort nur, wenn ausdrücklich gewünscht
  const extra = ORDER.map((slot) => (wear && WEAR[wear[slot]]) || '').join('');
  const back = (wear && BACK[wear.ruecken]) || '';
  const place = (wear && PLACE[wear.ort]) || '';
  const c = (wear && FEATHER[wear.farbe]) || BASE;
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
  ${wear && wear.farbe === 'regenbogen' ? RAINBOW : ''}${place}${back}
  <path d="M14 66 L2 76 L6 60 Z" fill="${c.tail}"/>
  <ellipse cx="44" cy="60" rx="34" ry="28" fill="${c.body}"/>
  <ellipse cx="50" cy="68" rx="22" ry="16" fill="${c.belly}"/>
  <path d="M22 52 q14 -10 30 4 q-10 16 -30 10 z" fill="${c.wing}"/>
  <path d="M26 56 q10 -4 20 4" stroke="${c.line}" stroke-width="2" fill="none" stroke-linecap="round"/>
  <circle cx="60" cy="36" r="20" fill="${c.body}"/>
  <path d="M46 22 q12 -10 26 0 q-12 -2 -26 0z" fill="${c.crest}"/>
  ${eye}
  <circle cx="58" cy="44" r="4" fill="#f4a3a3" opacity=".7"/>
  ${beak}
  <path d="M38 86 l-3 8 M38 86 l2 8 M54 86 l-2 8 M54 86 l3 8" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/>
  ${extra}
  ${note}
</svg>`;
}
