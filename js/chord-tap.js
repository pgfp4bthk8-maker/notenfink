// Gitarre: Akkord über den Noten antippen → Griffbild mit Fingern und Klang (seit 0.89.0, docs/plan-schlagmuster.md).
// Nur, wenn gerade nichts läuft (Regel 2). Gezeigt wird der Griff, den das Kind auf seiner Griffe-Stufe kennt.

import { chordSvg, createStrummer, STRING_NAMES } from './guitar-chords.js';
import { chordFromInput } from './chords.js';
import { chordFamily } from './accompany.js';
import { shapeFor } from './acc-view.js';
import { namedShape } from './sheet-view.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NEAR_PX = 14;   // Finger sind breiter als ein Akkordname
const FINGER = ['', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'kleiner Finger'];

/** „1 Zeigefinger: 1. Bund, H-Saite“ je Finger */
function fingerLines(sh) {
  const by = {};
  sh.fingers.forEach((f, i) => { if (f) (by[f] = by[f] || []).push(i); });
  return Object.keys(by).sort().map((f) => `<li><b>${f}</b> ${FINGER[f]}: ${sh.frets[by[f][0]]}. Bund, ${by[f].map((i) => (i === 0 ? 'tiefe E' : i === 5 ? 'hohe e' : STRING_NAMES[i])).join('- und ')}-Saite</li>`).join('');
}

// Griffe außerhalb des Lernpfads tragen den Namen, der auf dem Blatt steht
function shapeOf(family, text, stage) {
  const sh = shapeFor(family, stage), kind = /^[A-G][#b]?(.*)$/.exec(family);
  return namedShape(sh, `${/^[A-H][#b]?/.exec(text)[0]}${kind ? kind[1] : ''}`);
}

/**
 * sheetEl: Behälter der Noten, opts: { stage (Griffe-Stufe), notation ('de' | 'en'), canTap(), onOpen() }
 * → { hide(), close() }
 */
export function attachChordTap(sheetEl, { stage, notation = 'de', capo = 0, canTap = () => true, onOpen = () => {} }) {
  const strummer = createStrummer();
  strummer.capo(capo);
  const card = document.createElement('div');
  card.className = 'nh-card ct-card';
  card.hidden = true;
  document.body.appendChild(card);
  const hide = () => { card.hidden = true; strummer.stop(); };
  function chordAt(x, y) {
    let best = null;
    sheetEl.querySelectorAll('.abcjs-chord, .cs-chord').forEach((el) => {
      const r = el.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy);
      if (d <= NEAR_PX && (!best || d < best.d)) best = { el, d };
    });
    return best && best.el.textContent.trim();
  }
  function onClick(e) {
    const text = canTap() ? chordAt(e.clientX, e.clientY) : null;
    if (!text) { if (!card.hidden) hide(); return; }
    e.stopPropagation();
    onOpen();
    const raw = chordFromInput(text.replace(/♭/g, 'b').replace(/♯/g, '#'), notation), sh = raw ? shapeOf(chordFamily(raw.split('/')[0]), text, stage) : null;
    card.innerHTML = `<button class="nh-close" type="button" aria-label="Schließen">×</button>
      ${sh && (sh.name === text || sh.label === text) ? '' : `<div class="nh-name">${esc(text)}</div>`}
      ${sh ? `${chordSvg(sh, 170)}<ul class="ct-fingers">${fingerLines(sh) || '<li>Alle Saiten leer</li>'}</ul>
        <p class="nh-acc">${sh.mini && sh.id !== 'em' ? 'Kleiner Griff für den Anfang. ' : ''}o = leere Saite, × = nicht anschlagen</p>
        <button class="chip nh-again" type="button">🔊 Nochmal hören</button>` : '<p class="nh-acc">Für diesen Akkord hat die App noch kein Griffbild.</p>'}`;
    card.hidden = false;
    card.querySelector('.nh-close').addEventListener('click', hide);
    if (sh) {
      card.querySelector('.nh-again').addEventListener('click', () => { if (canTap()) strummer.play(sh); });
      strummer.play(sh);
    }
  }
  sheetEl.addEventListener('click', onClick, true);   // vor dem Antippen der Noten (notehelp.js)
  return { hide, close() { sheetEl.removeEventListener('click', onClick, true); strummer.close(); card.remove(); } };
}
