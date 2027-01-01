// Instrumenten-Icons (seit 0.52.0, Wunsch des Nutzers 18.12.2026: bunt im Stil des Finks). Eigene SVG-Zeichnungen,
// Raster 0–100 wie finch.js, feste Farben (gleich in allen drei Aussehen), pastellfarbener Kreis dahinter.
// instIcon(choice, size): choice = Auswahl aus INST_CHOICES ('trompete', 'posaune', 'posaune:bass', 'klarinette',
// 'jagdhorn', 'cello', 'euphonium', 'tenorhorn', 'gitarre', 'blockfloete', 'querfloete', 'altsaxofon' …); Unbekanntes → Trompete.

const B = '#f2b705', BD = '#8a6200', BR = '#d99a06', BH = '#ffe27a';   // Messing: Fläche, Umriss, Rand, Glanz
const tube = (d, w) => `<path d="${d}" stroke="${BD}" stroke-width="${w + 3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="${d}" stroke="${B}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const brass = (d) => `<path d="${d}" fill="${B}" stroke="${BD}" stroke-width="1.6" stroke-linejoin="round"/>`;
const mouthpiece = (x, y) => `<path d="M${x} ${y - 3} L${x + 10} ${y - 1} L${x + 10} ${y + 1} L${x} ${y + 3} Z" fill="${B}" stroke="${BD}" stroke-width="1.2" stroke-linejoin="round"/>`
  + `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="4" fill="${BR}" stroke="${BD}" stroke-width="1.2"/>`;
const valve = (x, top, h) => `<rect x="${x - 1}" y="${top - 7}" width="2" height="7" fill="${BD}"/>`
  + `<ellipse cx="${x}" cy="${top - 7}" rx="4.2" ry="2" fill="#fff" stroke="${BD}" stroke-width="1.2"/>`
  + `<rect x="${x - 4.5}" y="${top - 1}" width="9" height="4" rx="1" fill="${BR}" stroke="${BD}" stroke-width="1.2"/>`
  + `<rect x="${x - 3.5}" y="${top + 3}" width="7" height="${h}" rx="2" fill="${B}" stroke="${BD}" stroke-width="1.4"/>`
  + `<rect x="${x - 1.8}" y="${top + 5}" width="1.6" height="${h - 4}" rx=".8" fill="${BH}"/>`;

const DRAW = {
  trompete: {
    bg: '#dceafd',
    svg: `<g transform="rotate(-12 50 50)">
      ${tube('M30 50 L30 60 Q30 68 38 68 L60 68 Q66 68 66 62 L66 50', 4)}
      ${tube('M18 46 L70 46', 5)}
      ${mouthpiece(8, 46)}
      ${valve(38, 36, 22)}${valve(47, 36, 22)}${valve(56, 36, 22)}
      ${brass('M66 42 L72 42 Q84 40 94 28 L94 64 Q84 52 72 50 L66 50 Z')}
      <path d="M72 44 Q84 42 91 35" stroke="${BH}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse cx="94" cy="46" rx="3" ry="18" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
    </g>`,
  },
  posaune: {
    bg: '#ffe2dc',
    svg: `<g transform="rotate(-10 50 50)">
      ${tube('M30 60 L88 60 Q94 60 94 66 Q94 72 88 72 L24 72', 4)}
      ${tube('M30 60 L14 60 Q8 60 8 54 L8 42 Q8 36 14 36 L52 36', 4)}
      ${mouthpiece(14, 72)}
      <rect x="39.5" y="37" width="2.6" height="23" rx="1" fill="${BD}"/>
      <rect x="27" y="57" width="3.4" height="18" rx="1.5" fill="${BD}"/>
      ${brass('M50 32 L56 32 Q70 30 84 16 L84 56 Q70 42 56 40 L50 40 Z')}
      <path d="M56 34 Q70 32 81 22" stroke="${BH}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse cx="84" cy="36" rx="3" ry="20" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
    </g>`,
  },
  // Flügelhorn (seit 0.88.0): wie die Trompete, aber kürzer, weiteres Rohr und großer Schallbecher
  fluegelhorn: {
    bg: '#fbe3ee',
    svg: `<g transform="rotate(-12 50 50)">
      ${tube('M26 50 L26 62 Q26 74 38 74 L56 74 Q66 74 66 64 L66 52', 6)}
      ${tube('M16 44 L64 44', 5)}
      ${mouthpiece(6, 44)}
      ${valve(34, 36, 26)}${valve(44, 36, 26)}${valve(54, 36, 26)}
      ${brass('M58 39 L66 38 Q82 34 92 18 L92 76 Q82 58 68 53 L58 51 Z')}
      <path d="M67 41 Q81 37 89 26" stroke="${BH}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <ellipse cx="92" cy="47" rx="4" ry="29" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
    </g>`,
  },
  // Waldhorn (seit 0.88.0): kreisrund gewunden, drei Drehventile mit Hebeln in der Mitte, großer Schallbecher unten rechts
  waldhorn: {
    bg: '#ffeccc',
    svg: `${tube('M62 74 A30 30 0 1 1 74 50', 6.5)}
      ${tube('M58 62 A19 19 0 1 1 64 50', 4.2)}
      ${tube('M22 32 L10 20', 3)}
      <g transform="rotate(45 7 17)">${mouthpiece(1, 17)}</g>
      ${[36, 45, 54].map((x) => `<path d="M${x} 50 L${x - 3} 35" stroke="${BD}" stroke-width="2" stroke-linecap="round"/><ellipse cx="${x - 3}" cy="34" rx="3.8" ry="2.2" fill="#fff" stroke="${BD}" stroke-width="1.1"/>
        <circle cx="${x}" cy="51" r="4.6" fill="${BR}" stroke="${BD}" stroke-width="1.4"/><circle cx="${x}" cy="51" r="1.6" fill="${BH}"/>`).join('')}
      ${brass('M40 77 Q56 80 64 70 Q72 60 90 50 L96 90 Q80 84 68 86 Q52 90 40 84 Z')}
      <path d="M48 80.4 Q60 80 67 72" stroke="${BH}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse cx="92.5" cy="70" rx="5" ry="20" transform="rotate(-8 92.5 70)" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
      <ellipse cx="93" cy="70" rx="2.4" ry="13" transform="rotate(-8 93 70)" fill="${BD}" opacity=".45"/>`,
  },
  // Tuba (seit 0.88.0): groß und breit, weiter Schallbecher nach oben, dickes Rohr
  tuba: {
    bg: '#dfe9d2',
    svg: `${tube('M68 44 L68 70 Q68 91 47 91 Q25 91 25 70 L25 46 Q25 36 33 36', 11)}
      ${tube('M56 60 L56 72 Q56 80 47 80 Q38 80 38 72 L38 68', 5)}
      ${tube('M34 44 L17 32', 3.2)}
      <g transform="rotate(32 12 29)">${mouthpiece(6, 29)}</g>
      ${brass('M38 7 L96 7 Q81 17 76 32 L74 60 L62 60 L60 32 Q54 17 38 7 Z')}
      <path d="M62.5 32 Q58 19 46 11" stroke="${BH}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <ellipse cx="67" cy="7" rx="29" ry="5" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
      ${valve(36, 46, 20)}${valve(45, 46, 20)}${valve(54, 46, 20)}`,
  },
  // Ventilposaune (seit 0.88.0): Posaunen-Form, statt des Zugs drei Ventile
  ventilposaune: {
    bg: '#ffe2dc',
    svg: `<g transform="rotate(-10 50 50)">
      ${tube('M24 72 L88 72 Q94 72 94 66 Q94 60 88 60 L14 60 Q8 60 8 54 L8 42 Q8 36 14 36 L52 36', 4)}
      ${mouthpiece(14, 72)}
      ${valve(36, 54, 24)}${valve(45, 54, 24)}${valve(54, 54, 24)}
      ${brass('M50 32 L56 32 Q70 30 84 16 L84 56 Q70 42 56 40 L50 40 Z')}
      <path d="M56 34 Q70 32 81 22" stroke="${BH}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse cx="84" cy="36" rx="3" ry="20" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
    </g>`,
  },
  klarinette: {
    bg: '#fde6d2',
    svg: `<g transform="rotate(38 50 50)">
      <path d="M4 48 L18 46 L18 54 L4 52 Z" fill="#2b2b2b" stroke="#111" stroke-width="1"/>
      <rect x="10.5" y="45.2" width="4" height="9.6" rx="1" fill="#c9ced6" stroke="#7d848e" stroke-width=".8"/>
      <rect x="18" y="44" width="9" height="12" rx="3" fill="#3a3a3a" stroke="#111" stroke-width="1"/>
      <rect x="26" y="45" width="54" height="10" rx="2" fill="#2b2b2b" stroke="#111" stroke-width="1"/>
      <rect x="17" y="43.5" width="2.2" height="13" rx="1" fill="#c9ced6"/><rect x="25.5" y="43.5" width="2.2" height="13" rx="1" fill="#c9ced6"/>
      <rect x="52" y="44" width="2.6" height="12" rx="1" fill="#c9ced6"/>
      <path d="M78 45 L84 45 Q90 44 96 37 L96 63 Q90 56 84 55 L78 55 Z" fill="#2b2b2b" stroke="#111" stroke-width="1"/>
      <ellipse cx="96" cy="50" rx="2.2" ry="13" fill="#c9ced6" stroke="#7d848e" stroke-width=".8"/>
      <rect x="77" y="44" width="2.4" height="12" rx="1" fill="#c9ced6"/>
      ${[33, 40, 47, 60, 67, 74].map((x) => `<circle cx="${x}" cy="50" r="2.3" fill="#555" stroke="#c9ced6" stroke-width="1.3"/>`).join('')}
      <path d="M35 47 L45 47 M62 47 L72 47 M42 53.5 L56 53.5" stroke="#c9ced6" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M29 47.5 L50 47.5" stroke="#555" stroke-width="1" stroke-linecap="round"/>
    </g>`,
  },
  jagdhorn: {
    bg: '#dcefdd',
    // Fürst-Pless-Horn: oval gewundenes Rohr (zwei Windungen, leicht versetzt), Schallstück wächst unten aus dem Rohr
    svg: `<path d="M20 30 Q44 6 70 26" stroke="#2e7d32" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M44 15 l-2.6 8 h5.2 z" fill="#2e7d32"/>
      ${tube('M44 74 C20 74 12 60 12 48 C12 34 26 24 44 24 C62 24 74 34 74 48 C74 58 68 66 60 70', 4.6)}
      ${tube('M46 68 C30 68 22 59 22 49 C22 38 32 31 45 31 C58 31 66 39 66 49', 3.6)}
      <path d="M17 40 C20 31 30 26 40 25.5" stroke="${BH}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <path d="M9.4 46 h5.4 M9.4 50 h5.4 M9.6 54 h5.4 M10 58 h5.4" stroke="#5e3311" stroke-width="2" stroke-linecap="round"/>
      ${tube('M66 49 L66 40 Q66 34 72 32 L80 29', 3.4)}
      <g transform="rotate(-20 80 29)">${mouthpiece(80, 29).replace(/M80 26 L90/, 'M80 26 L90')}</g>
      ${brass('M42 71 Q60 73 70 66 Q80 58 92 54 L94 88 Q82 80 70 80 Q56 80 42 76.5 Z')}
      <path d="M48 72.6 Q60 73.5 68 68.5" stroke="${BH}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <ellipse cx="93" cy="71" rx="4" ry="17" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
      <ellipse cx="93.5" cy="71" rx="1.8" ry="11" fill="${BD}" opacity=".45"/>`,
  },
  cello: {
    bg: '#f9ecd2',
    svg: `<path d="M14 24 L86 90" stroke="#6b3a14" stroke-width="3" stroke-linecap="round"/>
      <path d="M17 29 L84 90" stroke="#f4ead2" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="78" y="84" width="9" height="6" rx="1.5" transform="rotate(42 82 87)" fill="#2b2b2b"/>
      <path d="M50 92 L50 98" stroke="#555" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M50 34 C30 34 25 44 30 52 C33 57 33 60 30 64 C22 75 28 92 50 92 C72 92 78 75 70 64 C67 60 67 57 70 52 C75 44 70 34 50 34 Z"
        fill="#c0732a" stroke="#5e3311" stroke-width="2"/>
      <path d="M50 38 C35 38 31 46 35 52" stroke="#e09a52" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M39 62 q-3 4 0 7 q3 3 0 7 M61 62 q3 4 0 7 q-3 3 0 7" stroke="#2b1607" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <rect x="46" y="12" width="8" height="26" rx="2" fill="#8a4f1d" stroke="#5e3311" stroke-width="1.4"/>
      <circle cx="50" cy="9" r="5.5" fill="#8a4f1d" stroke="#5e3311" stroke-width="1.4"/><circle cx="50" cy="9" r="2" fill="#5e3311"/>
      <path d="M44 16 h-4 M56 16 h4 M44 22 h-4 M56 22 h4" stroke="#2b2b2b" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M46.5 16 L45.5 66 L54.5 66 L53.5 16 Z" fill="#2b2b2b"/>
      <path d="M44 72 L56 72 L55 75 L45 75 Z" fill="#f1d8a8" stroke="#5e3311" stroke-width=".8"/>
      <path d="M46 78 L54 78 L52.5 88 L47.5 88 Z" fill="#2b2b2b"/>
      <path d="M48.2 16 V86 M49.4 16 V86 M50.6 16 V86 M51.8 16 V86" stroke="#e8e8e8" stroke-width=".55"/>`,
  },
  euphonium: {
    bg: '#e8e0f8',
    // großer Bogen unten, Ventile vorn, runder Stimmzug-Bogen links, Schallstück nach oben
    svg: `${tube('M66 56 L66 74 Q66 91 50 91 Q36 91 36 77 L36 66', 8)}
      ${tube('M28 50 Q12 50 12 62 Q12 74 28 74 L34 74', 4.4)}
      ${tube('M28 56 Q20 56 20 62 Q20 68 28 68', 3.4)}
      ${tube('M38 40 L26 26', 3.2)}
      <g transform="rotate(-130 22 22)">${mouthpiece(14, 22)}</g>
      ${brass('M48 8 L84 8 Q74 16 71.5 32 L70.5 60 L61.5 60 L60.5 32 Q58 16 48 8 Z')}
      <path d="M63.5 32 Q62 18 55 12" stroke="${BH}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="66" cy="8" rx="18" ry="4.4" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
      <rect x="26" y="58" width="32" height="6" rx="2" fill="${B}" stroke="${BD}" stroke-width="1.4"/>
      <rect x="26" y="40" width="32" height="5" rx="2" fill="${B}" stroke="${BD}" stroke-width="1.4"/>
      ${valve(33, 38, 22)}${valve(42, 38, 22)}${valve(51, 38, 22)}
      ${tube('M57 50 L61 50', 3)}`,
  },
  // Tenorhorn (seit 0.74.0): ovale Form mit Drehventilen (Hebel statt Drücker), Schallstück schräg nach oben rechts
  tenorhorn: {
    bg: '#d8f0ee',
    svg: `<g transform="rotate(14 50 50)">
      ${tube('M64 44 L64 64 Q64 91 45 91 Q25 91 25 64 L25 48 Q25 32 38 32', 7.5)}
      ${tube('M56 74 Q56 82 46 82 Q35 82 35 72 L35 66', 4)}
      ${tube('M38 32 Q46 32 46 40 L46 46', 4.4)}
      ${tube('M36 42 Q18 40 13 27', 3.2)}
      <g transform="rotate(62 11 22)">${mouthpiece(5, 22)}</g>
      ${brass('M47 7 L85 7 Q74 15 70 30 L68 56 L60 56 L60 30 Q58 15 47 7 Z')}
      <path d="M62.5 30 Q61.5 17 54 11" stroke="${BH}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <ellipse cx="66" cy="7" rx="19" ry="4.4" fill="${BR}" stroke="${BD}" stroke-width="1.4"/>
      ${[47, 56, 65].map((y) => `<path d="M42 ${y} L23 ${y - 5}" stroke="${BD}" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="21" cy="${y - 5.5}" rx="4.6" ry="2.6" fill="#fff" stroke="${BD}" stroke-width="1.2"/>
        <circle cx="46" cy="${y}" r="5.2" fill="${BR}" stroke="${BD}" stroke-width="1.5"/><circle cx="46" cy="${y}" r="1.8" fill="${BH}"/>`).join('')}
    </g>`,
  },
  // Gitarre (seit 0.53.0): Konzertgitarre, schräg gestellt – heller Boden aus Fichte, Schallloch mit Rosette, sechs Saiten
  gitarre: {
    bg: '#fde2d6',
    svg: `<g transform="rotate(35 50 54) translate(0 2)">
      <rect x="44" y="-2" width="12" height="13" rx="2.5" fill="#8a4f1d" stroke="#5e3311" stroke-width="1.4"/>
      <circle cx="41.2" cy="2" r="2.2" fill="#f4f4f4" stroke="#5e3311" stroke-width=".9"/><circle cx="41.2" cy="6.5" r="2.2" fill="#f4f4f4" stroke="#5e3311" stroke-width=".9"/>
      <circle cx="58.8" cy="2" r="2.2" fill="#f4f4f4" stroke="#5e3311" stroke-width=".9"/><circle cx="58.8" cy="6.5" r="2.2" fill="#f4f4f4" stroke="#5e3311" stroke-width=".9"/>
      <rect x="46" y="10" width="8" height="40" fill="#3b2414" stroke="#2b1607" stroke-width="1"/>
      <path d="M46 16 H54 M46 22 H54 M46 28 H54 M46 34 H54 M46 40 H54" stroke="#d9d9d9" stroke-width=".9"/>
      <path d="M50 40 C35 40 32 48 35.5 55 C37.5 59 37.5 61 34.5 65 C26 74 30 94 50 94 C70 94 74 74 65.5 65 C62.5 61 62.5 59 64.5 55 C68 48 65 40 50 40 Z"
        fill="#f0c27a" stroke="#7a4a1a" stroke-width="2"/>
      <path d="M50 43.5 C38 43.5 35.5 49.5 38.5 55" stroke="#fbe2b3" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <rect x="46" y="40" width="8" height="15" fill="#3b2414"/>
      <circle cx="50" cy="61" r="8" fill="none" stroke="#c0732a" stroke-width="2.4"/>
      <circle cx="50" cy="61" r="5.6" fill="#3a2410"/>
      <rect x="42" y="80" width="16" height="4.5" rx="1.5" fill="#6b3a14"/>
      <path d="M47.5 8 V82 M48.5 8 V82 M49.5 8 V82 M50.5 8 V82 M51.5 8 V82 M52.5 8 V82" stroke="#f1f1f1" stroke-width=".5"/>
    </g>`,
  },
  // Western-Gitarre (seit 0.87.0): breiter Korpus mit flacher Taille, dunkler Rand, Schlagbrett, Plektrum
  western: {
    bg: '#dcebf7',
    svg: `<g transform="rotate(35 50 54) translate(0 2)">
      <path d="M44.5 -3 H55.5 L56.5 11 H43.5 Z" fill="#2f2018" stroke="#1d120c" stroke-width="1.4"/>
      ${[0, 4, 8].map((y) => `<circle cx="41.4" cy="${y}" r="1.8" fill="#e9e9e9" stroke="#555" stroke-width=".8"/><circle cx="58.6" cy="${y}" r="1.8" fill="#e9e9e9" stroke="#555" stroke-width=".8"/>`).join('')}
      <rect x="46.6" y="10" width="6.8" height="40" fill="#4a2c18" stroke="#2b1607" stroke-width="1"/>
      <path d="M46.6 16 H53.4 M46.6 22 H53.4 M46.6 28 H53.4 M46.6 34 H53.4 M46.6 40 H53.4" stroke="#e3e3e3" stroke-width=".9"/>
      <circle cx="50" cy="25" r="1" fill="#fff"/><circle cx="50" cy="31" r="1" fill="#fff"/><circle cx="50" cy="37" r="1" fill="#fff"/>
      <path d="M50 40 C34 39 29.5 46 31 54 C32 59 32 61 29.5 66 C24 78 28 95 50 95 C72 95 76 78 70.5 66 C68 61 68 59 69 54 C70.5 46 66 39 50 40 Z"
        fill="#9a4a1c" stroke="#5a2509" stroke-width="2"/>
      <path d="M50 43.5 C38 43 34.5 48 35.5 54 C36.5 59.5 36 62 34 67 C30 78 33 91 50 91 C67 91 70 78 66 67 C64 62 63.5 59.5 64.5 54 C65.5 48 62 43 50 43.5 Z" fill="#e9a04a"/>
      <rect x="46.6" y="40" width="6.8" height="14" fill="#4a2c18"/>
      <circle cx="50" cy="61" r="7.2" fill="none" stroke="#5a2509" stroke-width="1.4"/><circle cx="50" cy="61" r="5.6" fill="#2b170a"/>
      <path d="M56 65.5 C62 64 65 70 62.5 77 C58 80 53.5 75 54 68.5 Z" fill="#3a1a0a"/>
      <rect x="42.5" y="80" width="15" height="4.4" rx="1.4" fill="#2f1a0c"/>
      <path d="M47.9 6 V82 M48.7 6 V82 M49.6 6 V82 M50.4 6 V82 M51.3 6 V82 M52.1 6 V82" stroke="#fafafa" stroke-width=".45"/>
    </g>
    <path d="M73 77 C77 74.5 85 74.5 89 77 C89.5 83 85 89.5 81 92 C77 89.5 72.5 83 73 77 Z" fill="#2f7fd1" stroke="#1d5591" stroke-width="1.6"/>`,
  },
  // Sopranblockflöte (seit 0.71.0): helles Holz, Schnabel oben links
  blockfloete: {
    bg: '#e4f3d8',
    svg: `<g transform="rotate(42 50 50)">
      <path d="M3 48 L17 43.5 L17 56.5 L7 56 Q3 54 3 50 Z" fill="#d99a55" stroke="#7a4a1a" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="16" y="43" width="17" height="14" rx="2" fill="#e8b774" stroke="#7a4a1a" stroke-width="1.5"/>
      <path d="M20 47 H26 L29 50 L26 53 H20 Z" fill="#5a3310"/>
      <rect x="32" y="41.5" width="5" height="17" rx="2" fill="#f7efe0" stroke="#7a4a1a" stroke-width="1.4"/>
      <path d="M37 43.5 L80 44.5 L80 55.5 L37 56.5 Z" fill="#e8b774" stroke="#7a4a1a" stroke-width="1.5"/>
      <path d="M39 46 H78" stroke="#fbe2b3" stroke-width="1.8" stroke-linecap="round"/>
      <rect x="79" y="42" width="4.5" height="16" rx="2" fill="#f7efe0" stroke="#7a4a1a" stroke-width="1.4"/>
      <path d="M83.5 45 L91 45 L97 42 L97 58 L91 55 L83.5 55 Z" fill="#d99a55" stroke="#7a4a1a" stroke-width="1.5" stroke-linejoin="round"/>
      ${[43, 49, 55, 62, 68, 74].map((x) => `<circle cx="${x}" cy="50.5" r="2.1" fill="#5a3310"/>`).join('')}
      <circle cx="87.5" cy="50.5" r="1.7" fill="#5a3310"/>
    </g>`,
  },
  // Gesang (seit 0.81.0): singendes Gesicht mit Noten
  gesang: {
    bg: '#ffe9b8',
    svg: `<g>
      <path d="M20 47 Q18 18 46 18 Q74 18 71 48 Q70 60 68 64 L24 64 Q21 56 20 47 Z" fill="#8a4f1d"/>
      <ellipse cx="46" cy="52" rx="23" ry="26" fill="#ffd9b3" stroke="#b97a4a" stroke-width="1.6"/>
      <path d="M23 46 Q26 25 46 26 Q66 25 69 46 Q58 40 50 32 Q42 42 23 46 Z" fill="#8a4f1d"/>
      <path d="M34 50 Q37.5 46.5 41 50 M51 50 Q54.5 46.5 58 50" stroke="#3a2410" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="31.5" cy="57.5" r="3.6" fill="#f9a58f" opacity=".75"/><circle cx="60.5" cy="57.5" r="3.6" fill="#f9a58f" opacity=".75"/>
      <ellipse cx="46" cy="65" rx="7" ry="8" fill="#8f2417"/><ellipse cx="46" cy="69.5" rx="4.6" ry="3" fill="#f2856f"/>
      <g fill="#1e6fd9"><ellipse cx="77" cy="46" rx="5" ry="3.8" transform="rotate(-18 77 46)"/><path d="M80.2 45 V25 Q88 27 88 35 L85.8 35 Q86 31 82.6 30 V45 Z"/>
        <ellipse cx="78" cy="75" rx="4.2" ry="3.2" transform="rotate(-18 78 75)"/><path d="M80.6 74 V58 H82.6 V74 Z"/></g>
    </g>`,
  },
  // Schlagzeug (seit 0.81.0): kleine Trommel mit zwei Stöcken
  schlagzeug: {
    bg: '#fbd9e4',
    svg: `<g>
      <path d="M18 44 V70 Q18 84 50 84 Q82 84 82 70 V44 Z" fill="#d8432f" stroke="#8f2417" stroke-width="2"/>
      <path d="M22 54 L32 80 L42 58 L50 83 L58 58 L68 80 L78 54" fill="none" stroke="#ffe08a" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M18 66 Q18 84 50 84 Q82 84 82 66" fill="none" stroke="#f4f4f4" stroke-width="5"/>
      <ellipse cx="50" cy="44" rx="33" ry="13" fill="#f4f4f4" stroke="#9a9a9a" stroke-width="2"/>
      <ellipse cx="50" cy="43.5" rx="27.5" ry="9.6" fill="#fffdf5"/>
      <g stroke="#7a4a1a" stroke-width="1.2" fill="#e0a55a">
        <path d="M12 13 L15 10.5 L46 38 L44 40.5 Z"/><ellipse cx="46" cy="40" rx="4.4" ry="3.2" transform="rotate(42 46 40)"/>
        <path d="M88 13 L85 10.5 L55 38 L57 40.5 Z"/><ellipse cx="55" cy="40" rx="4.4" ry="3.2" transform="rotate(-42 55 40)"/>
      </g>
    </g>`,
  },
};
// Posaune im Bassschlüssel: Posaune mit Bassschlüssel-Abzeichen
const BASS_BADGE = `<circle cx="79" cy="80" r="15.5" fill="#fff" stroke="#2b2b2b" stroke-width="2"/>
  <path d="M72.4 76.6 C72.6 72.3 75.6 69.8 79.6 69.8 C84.6 69.8 87.4 73.4 87.4 77.8 C87.4 85.4 80.4 90.6 70.8 93.6
    C78.2 89.6 83.4 85 83.5 77.9 C83.6 74.1 82 71.6 79.2 71.6 C76.9 71.6 75.4 73 75.5 74.9 Z" fill="#2b2b2b"/>
  <circle cx="73.9" cy="77.6" r="3.5" fill="#2b2b2b"/>
  <circle cx="91" cy="74.4" r="1.7" fill="#2b2b2b"/><circle cx="91" cy="81.4" r="1.7" fill="#2b2b2b"/>`;

// Bariton (seit 0.88.0): gebaut wie das Tenorhorn, nur weiter – dieselbe Zeichnung, etwas größer, anderer Kreis
DRAW.bariton = { bg: '#e3e6fb', svg: `<g transform="translate(51 50) scale(1.07) translate(-51 -51)">${DRAW.tenorhorn.svg}</g>` };

// Holzbläser (seit 0.96.0): silberne Querflöte, Saxofone mit dem typischen Bogen (Tenor größer, mit geschwungenem Hals)
const SI = '#d5dbe4', SD = '#6f7885', SH = '#f6f9fc';
DRAW.querfloete = { bg: '#dbe9f8', svg: `<g transform="rotate(-32 50 50)">
  <rect x="3" y="46.5" width="94" height="7" rx="3" fill="${SI}" stroke="${SD}" stroke-width="1.4"/>
  <path d="M6 48.6 H94" stroke="${SH}" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="31" y="45" width="4" height="10" rx="1.2" fill="#b9c2ce" stroke="${SD}" stroke-width="1.1"/><rect x="78" y="45" width="3.4" height="10" rx="1.2" fill="#b9c2ce" stroke="${SD}" stroke-width="1.1"/>
  <ellipse cx="17" cy="47.5" rx="7" ry="4.2" fill="${SH}" stroke="${SD}" stroke-width="1.3"/><ellipse cx="17" cy="47.3" rx="2.8" ry="1.7" fill="#46505d"/>
  <path d="M38 44.2 H90" stroke="${SD}" stroke-width="1.2"/>
  ${[41, 47, 53, 60, 66, 72, 85, 91].map((x) => `<circle cx="${x}" cy="48.6" r="2.7" fill="${SH}" stroke="${SD}" stroke-width="1.2"/>`).join('')}</g>` };
const sax = (neck) => `${neck}
  <path d="M40 24 L46 24 L52 68 Q54 79 62 78 Q69 77 69 66 L67 50 L90 43 L83 68 Q79 92 61 92 Q43 92 41 72 Z" fill="${B}" stroke="${BD}" stroke-width="1.7" stroke-linejoin="round"/>
  <ellipse cx="78.5" cy="46.5" rx="12.5" ry="4.2" transform="rotate(-17 78.5 46.5)" fill="${BR}" stroke="${BD}" stroke-width="1.5"/>
  <path d="M43 29 L47 68" stroke="${BH}" stroke-width="1.8" stroke-linecap="round"/>
  ${[[44, 34], [45, 42], [46, 50], [47, 60], [48.5, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${SH}" stroke="${BD}" stroke-width="1.2"/>`).join('')}
  <circle cx="62" cy="85" r="3.2" fill="${SH}" stroke="${BD}" stroke-width="1.2"/><circle cx="75" cy="70" r="3.4" fill="${BR}" stroke="${BD}" stroke-width="1.2"/>`;
const reedTip = (x, y, r) => `<path d="M-9 -3.2 L2 -3.6 L2 3.6 L-9 1.6 Z" transform="translate(${x} ${y}) rotate(${r})" fill="#2b2b2b" stroke="#111" stroke-width="1" stroke-linejoin="round"/>`;
DRAW.altsaxofon = { bg: '#fde9cf', svg: sax(`${tube('M43 25 Q42 15 32 15 L24 18', 3.4)}${reedTip(23, 18.5, -20)}`) };
DRAW.tenorsaxofon = { bg: '#e6e0f7', svg: `<g transform="translate(2 1)">${sax(`${tube('M43 25 Q44 9 35 9 Q29 9 27 15 Q25 20 18 19', 3.6)}${reedTip(17, 19, 6)}`)}</g>` };

// Oboe und Fagott (seit 0.103.0)
DRAW.oboe = { bg: '#e2f1e4', svg: `<g transform="rotate(38 50 50)">
  <path d="M1 49 L9 48 L9 52 L1 51 Z" fill="#e0b56a" stroke="#8a5a1e" stroke-width=".9"/><rect x="8" y="48.4" width="9" height="3.2" fill="#c9ced6" stroke="#7d848e" stroke-width=".8"/>
  <path d="M16 46.5 L82 44.5 L82 55.5 L16 53.5 Z" fill="#2b2b2b" stroke="#111" stroke-width="1"/><path d="M80 44 Q86 41 90 41 Q95 41 95 45 L95 55 Q95 59 90 59 Q86 59 80 56 Z" fill="#2b2b2b" stroke="#111" stroke-width="1"/>
  <rect x="16" y="45.6" width="2.4" height="8.8" rx="1" fill="#c9ced6"/><rect x="49" y="44.6" width="2.6" height="10.8" rx="1" fill="#c9ced6"/><rect x="79" y="43" width="2.4" height="14" rx="1" fill="#c9ced6"/>
  ${[27, 34, 41, 57, 64, 71].map((x) => `<circle cx="${x}" cy="50" r="2.9" fill="#c9ced6" stroke="#7d848e" stroke-width="1"/>`).join('')}
  <path d="M22 46 H46 M54 45.4 H76 M60 55.4 H84" stroke="#c9ced6" stroke-width="1.3" stroke-linecap="round"/></g>` };
DRAW.fagott = { bg: '#f7e0d6', svg: `<path d="M47 41 Q30 35 24 23 L19 25" fill="none" stroke="#7d848e" stroke-width="3.4" stroke-linecap="round"/><path d="M47 41 Q30 35 24 23 L19 25" fill="none" stroke="#dfe4ea" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M21 22.5 L10 26 L11 30 L21 26.5 Z" fill="#e0b56a" stroke="#8a5a1e" stroke-width=".9"/>
  <rect x="53" y="7" width="8.5" height="72" rx="2" fill="#8c3f22" stroke="#4e2010" stroke-width="1.3"/><rect x="44.5" y="40" width="8" height="40" rx="2" fill="#a24d2b" stroke="#4e2010" stroke-width="1.3"/>
  <path d="M43.5 66 H62.5 V87 Q62.5 92 53 92 Q43.5 92 43.5 87 Z" fill="#8c3f22" stroke="#4e2010" stroke-width="1.3"/>
  <rect x="52" y="5" width="10.5" height="5" rx="1.5" fill="#fffdf5" stroke="#b9ab8b" stroke-width="1"/><rect x="52.4" y="34" width="9.7" height="3" fill="#c9ced6"/><rect x="43" y="65" width="20" height="3" fill="#c9ced6"/><path d="M45 88 H61" stroke="#c9ced6" stroke-width="2.4"/>
  ${[[57.2, 18], [57.2, 27], [57.2, 45], [57.2, 55], [48.5, 48], [48.5, 57], [49, 76], [57, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" fill="#d5dbe4" stroke="#6f7885" stroke-width="1"/>`).join('')}
  <path d="M61.5 14 V60" stroke="#c9ced6" stroke-width="1.3"/>` };

export const INST_ICON_IDS = ['oboe', 'fagott', 'querfloete', 'altsaxofon', 'tenorsaxofon', 'trompete', 'posaune', 'posaune:bass', 'klarinette', 'jagdhorn', 'cello', 'euphonium', 'tenorhorn', 'bariton', 'ventilposaune', 'fluegelhorn', 'waldhorn', 'tuba', 'gitarre', 'western', 'blockfloete', 'gesang', 'schlagzeug'];

export function instIcon(choice, size = 64) {
  // 'posaune:bass' → Posaune mit Bassschlüssel-Schild; 'euphonium:violin' ohne Schild
  const [id, notes] = String(choice || '').split(':'), bass = notes === 'bass';
  const d = DRAW[id] || DRAW.trompete;
  return `<svg class="inst-icon" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="${d.bg}"/>${d.svg}${bass ? BASS_BADGE : ''}</svg>`;
}
