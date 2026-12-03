// Der Fink – Maskottchen von Notenfink, als SVG ohne Bilddatei.
// mood: 'normal' | 'happy' (Augen zu, Note im Schnabel-Umfeld) | 'sing' (Schnabel offen, pfeift – seit 0.13.0)

export function finchSvg(size = 80, mood = 'normal') {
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
  ${note}
</svg>`;
}
