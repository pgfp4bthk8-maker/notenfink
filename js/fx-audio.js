// Ton-Kanal für Feuerwerk und Reise (seit 0.84.1, Rückmeldung 31.12.2026: am iPad kein Ton beim Feuerwerk).
// Klingt nur auf diesen Seiten, nie beim Üben. Das iPad bremst selbst erzeugte Töne auf zwei Arten:
// 1. Es gibt sie erst beim Loslassen des Fingers frei (touchend, click), nicht schon beim Aufsetzen (pointerdown).
//    Deshalb hört der Kanal selbst auf diese Ereignisse; was kurz vorher klingen sollte, wird nachgeholt.
// 2. Im Stumm-Modus bleiben sie weg, solange die Ton-Sitzung nicht „playback“ heißt. Beim Verlassen wieder „auto“,
//    denn mit „playback“ gäbe es kein Mikrofon.

const LATE_MS = 600;       // so alt darf ein wartender Ton höchstens sein
const STUCK_MS = 1000;     // so lange nach dem Freigeben noch stumm → Kanal neu anlegen
const GESTURES = ['touchend', 'pointerup', 'click', 'keydown'];
const setSession = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* kennt der Browser nicht */ } };

/** wanted() = Ton eingeschaltet?; gain = Verstärkung vor dem Begrenzer → { unlock, play(fn(ctx, out)), close } */
export function createFxAudio(wanted, gain = 1) {
  let ctx = null, out = null, asked = 0, waiting = [];
  const drop = () => { if (ctx) { ctx.onstatechange = null; try { ctx.close().catch(() => {}); } catch (e) { /* schon zu */ } } ctx = null; out = null; };
  const flush = () => {
    if (!ctx || ctx.state !== 'running') return;
    const now = performance.now(), list = waiting;
    waiting = [];
    list.forEach((w) => { if (now - w.t < LATE_MS) w.fn(ctx, out); });
  };
  const open = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain();
    out.gain.value = gain;
    const limit = ctx.createDynamicsCompressor();   // viele Raketen auf einmal: nicht übersteuern
    limit.threshold.value = -10; limit.ratio.value = 12; limit.attack.value = 0.002; limit.release.value = 0.15;
    out.connect(limit); limit.connect(ctx.destination);
    ctx.onstatechange = flush;
    asked = 0;
  };
  const unlock = () => {
    if (!wanted()) return;
    try {
      setSession('playback');
      if (ctx && ctx.state !== 'running' && asked && performance.now() - asked > STUCK_MS) drop();
      if (!ctx) open();
      if (ctx.state === 'running') return;
      if (!asked) asked = performance.now();
      const s = ctx.createBufferSource();   // ein stiller Ton in der Berührung öffnet ältere iPads
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(out); s.start();
      ctx.resume().then(flush, () => {});
    } catch (e) { drop(); }
  };
  GESTURES.forEach((n) => document.addEventListener(n, unlock, true));
  return {
    unlock,
    play(fn) {
      if (!wanted()) return;
      if (ctx && ctx.state === 'running') fn(ctx, out);
      else waiting = waiting.slice(-11).concat({ fn, t: performance.now() });
    },
    close() {
      GESTURES.forEach((n) => document.removeEventListener(n, unlock, true));
      waiting = []; drop(); setSession('auto');
    },
  };
}
