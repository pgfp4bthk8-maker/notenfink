// Rhythmus tippen (seit 0.27.0, aus der Marktrecherche 05.12.2026: Rhythm Cat, Klatschen bei SmartMusic).
// Statt zu spielen tippt das Kind auf eine große Fläche und hält den Finger so lange, wie die Note dauert –
// leise üben, z. B. abends. Technisch ein „Mikrofon“ ohne Mikrofon: Es liefert dieselben Messpunkte wie listen.js,
// solange der Finger liegt mit dem Ton der Note, die gerade dran ist (player.js setzt pitchAt). So bewertet der
// Player Einsatz, Länge und Pausen wie beim Spielen; nur die Tonhöhe stimmt beim Tippen immer.

export function createTapListener(pad) {
  const subs = new Set();
  let down = false, midi = null, raf = 0, pressAt = null;
  const api = {
    tap: true,
    sim: null,
    gate: 0.01,
    pitchAt: () => 67,   // wird vom Player ersetzt
    onFrame(fn) { subs.add(fn); return () => subs.delete(fn); },
    setA4() {},
    setNoiseFloor() {},
    startRecording() { return null; },
    close() {
      cancelAnimationFrame(raf);
      subs.clear();
      pad.removeEventListener('pointerdown', press);
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => pad.removeEventListener(t, release));
    },
  };
  const emit = (t) => {
    const f = { t, rms: down ? 0.2 : 0, hz: null, midi: down ? midi : null, pressAt: down ? pressAt : null };
    subs.forEach((fn) => fn(f));
  };
  function press(e) {
    e.preventDefault();
    if (down) return;
    down = true;
    pressAt = performance.now();
    midi = api.pitchAt(pressAt);
    pad.classList.add('on');
    emit(performance.now());
  }
  function release() {
    if (!down) return;
    down = false;
    pad.classList.remove('on');
    emit(performance.now());
  }
  pad.addEventListener('pointerdown', press);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => pad.addEventListener(t, release));
  const loop = () => { emit(performance.now()); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return api;
}
