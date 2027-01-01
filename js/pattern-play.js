// Schlagmuster antippen → das Muster wird vorgespielt (seit 0.91.0, Nutzer-Wunsch 01.01.2027).
// Gilt für jede Pfeil-Zeile (.sm-pat) einer Seite: Lernpfad, Stufen-Seite, Üben. Nie, während etwas läuft (Regel 2).

const LEAD_MS = 250, E8_MS = 420;

/**
 * root: Seite, strummer: createStrummer() (guitar-chords.js, gehört der Seite), shape: Griff
 * opts: { e8 (ms je Achtel oder Funktion), canPlay(), onState(läuft) } → { play(el), stop(), running(), close() }
 */
export function attachPatternPlay(root, strummer, shape, { e8 = E8_MS, canPlay = () => true, onState = () => {} } = {}) {
  const rows = [...root.querySelectorAll('.sm-pat')].filter((el) => !el.closest('.sm-live'));
  let run = 0, on = null;
  rows.forEach((el) => {
    el.classList.add('tap');
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.setAttribute('aria-label', `${el.getAttribute('aria-label')} – anhören`);
    el.insertAdjacentHTML('beforeend', '<span class="sm-ear" aria-hidden="true">🔊</span>');
    el.addEventListener('click', () => (on === el ? stop() : play(el)));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
  });
  const mark = (el, text) => { const ear = el && el.querySelector('.sm-ear'); if (ear) ear.textContent = text; };
  function stop() {
    run++;
    if (!on) return;
    strummer.stop();
    on.querySelectorAll('.sm-cell').forEach((c) => c.classList.remove('now'));
    mark(on, '🔊');
    on = null;
    onState(false);
  }
  async function play(el = rows[0]) {
    if (!el || !canPlay()) return;
    stop();
    const me = ++run, cells = [...el.querySelectorAll('.sm-cell')], len = typeof e8 === 'function' ? e8() : e8;
    on = el;
    mark(el, '■');
    onState(true);
    try { await strummer.prepare([shape]); } catch (e) { if (me === run) stop(); return; }
    if (me !== run) return;
    if (!canPlay()) { stop(); return; }
    const t0 = performance.now() + LEAD_MS, rounds = cells.length > 8 ? 2 : 3, hits = cells.map((c, i) => ({ i, c })).filter((x) => !x.c.classList.contains('air'));
    strummer.pattern(Array.from({ length: rounds }, (_, r) => hits.map((x) => ({ at: t0 + (r * cells.length + x.i) * len, shape, up: x.c.classList.contains('up'), accent: x.c.classList.contains('acc'), mute: x.c.classList.contains('mute') }))).flat());
    const tick = () => {
      if (me !== run) return;
      if (!canPlay() || !el.isConnected) { stop(); return; }
      const k = Math.floor((performance.now() - t0) / len);
      if (k >= cells.length * rounds) { stop(); return; }
      cells.forEach((c, i) => c.classList.toggle('now', k >= 0 && i === k % cells.length));
      requestAnimationFrame(tick);
    };
    tick();
  }
  return { play, stop, running: () => !!on, close: stop };
}
