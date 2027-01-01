// Visuelles Metronom: Ein Ball springt im Takt von Zahl zu Zahl (1 – 2 – 3 – 4) und landet genau auf dem Schlag.
// Die Eins ist hervorgehoben. Das Einzählen läuft in derselben Leiste und geht ohne Pause ins Metronom über.
// Still: kein Klick (CLAUDE.md, Regel 2).
//
// Rechenkern wie in SoulTape Stage (js/metronome.js): Die Position wird in jedem Bild aus der Uhrzeit
// (performance.now) berechnet, nicht Bild für Bild weitergezählt. Ein langsames Gerät zeigt weniger
// Zwischenbilder, aber nie ein falsches Tempo.

/**
 * Wo im Takt sind wir zum Zeitpunkt t? Reine Rechnung, ohne Bildschirm – dadurch testbar.
 * t0 = erster Zählschlag, beatMs = Länge eines Schlags, count = Schläge pro Takt.
 * → { n: Schlag-Nummer seit t0 (0 = erster Zählschlag), f: 0 … 1 Anteil bis zum nächsten Schlag, beat: 0 = Eins }
 */
export function beatAt(t, t0, beatMs, count) {
  const b = (t - t0) / beatMs;
  const n = Math.floor(b);
  return { n, f: b - n, beat: ((n % count) + count) % count };
}

/** HTML der Leiste: eine Zahl pro Schlag und der Ball. */
export function metroHtml(count) {
  const slots = Array.from({ length: count }, (_, i) => `<span class="mt-slot${i === 0 ? ' one' : ''}" data-b="${i}">${i + 1}</span>`).join('');
  return `<div class="mt-label" aria-live="polite"></div><div class="mt-track">${slots}<span class="mt-ball"></span></div>`;
}

/**
 * Startet das Metronom in el (Leiste aus metroHtml).
 * grid: { t0, beatMs, count, countIn } – countIn = Anzahl der Zählschläge vor der Musik.
 * opts.keepRunning = false → nach dem Einzählen ausblenden (Metronom in den Einstellungen aus).
 * Rückgabe: stop()
 */
export function startMetro(el, grid, opts = {}) {
  const { t0, beatMs, count, countIn } = grid;
  el.innerHTML = metroHtml(count);
  el.hidden = false;
  const track = el.querySelector('.mt-track');
  const ball = el.querySelector('.mt-ball');
  const label = el.querySelector('.mt-label');
  const slots = [...el.querySelectorAll('.mt-slot')];
  let centers = [];
  let raf = 0;
  let lastBeat = -1;
  let lastN = null;

  const measure = () => {
    const tb = track.getBoundingClientRect();
    centers = slots.map((s) => { const r = s.getBoundingClientRect(); return r.left - tb.left + r.width / 2; });
  };
  measure();
  // Auch wenn die Leiste erst nach dem Start schmaler wird (Schlagmuster, Mikrofon-Anzeige) – sonst springt der Ball daneben
  const sizes = new ResizeObserver(measure);
  sizes.observe(track);

  const frame = () => {
    const now = performance.now();
    const { n, f, beat } = beatAt(now, t0, beatMs, count);
    const counting = n < countIn;
    if (!counting && !opts.keepRunning) { el.hidden = true; stop(); return; }
    el.classList.toggle('counting', counting);
    if (n !== lastN) {
      lastN = n;
      label.textContent = n < 0 ? '' : counting ? 'Einzählen …' : '';
    }
    if (n >= 0) {
      // Ball: von der Zahl dieses Schlags zur nächsten, im Bogen; landet genau auf dem nächsten Schlag
      const from = centers[beat], to = centers[(beat + 1) % count];
      const x = from + (to - from) * f;
      const hop = to < from ? 1.25 : 1;   // zurück zur Eins: höherer Bogen
      const y = -4 * f * (1 - f) * 26 * hop;   // Bogenhöhe in px – muss in den oberen Rand der Leiste passen (CSS)
      ball.style.transform = `translate(${x}px, ${y}px)`;
      ball.style.opacity = '1';
      // Die Zahl leuchtet kurz auf, wenn der Ball landet – und die ganze Leiste blinkt mit
      // (seit 0.15.0, Wunsch des Nutzers: das Metronom muss deutlicher sein). Eins orange, sonst blau.
      const flash = f < 0.28;
      if (beat !== lastBeat || !flash) {
        slots.forEach((s, i) => s.classList.toggle('hit', flash && i === beat));
        el.classList.toggle('mt-flash', flash);
        el.classList.toggle('mt-flash-one', flash && beat === 0);
        lastBeat = flash ? beat : -1;
      }
    } else {
      ball.style.opacity = '0';
      el.classList.remove('mt-flash', 'mt-flash-one');
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  function stop() {
    cancelAnimationFrame(raf);
    sizes.disconnect();
  }
  return () => { stop(); el.hidden = true; };
}
