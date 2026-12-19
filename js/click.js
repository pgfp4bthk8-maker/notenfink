// Klick beim Einzählen (seit 0.16.0, Wunsch des Nutzers: Einzählen hörbar machen).
// Nur vor dem ersten Ton – sobald das Kind spielt, bleibt die App still (CLAUDE.md, Regel 2), den Takt zeigen dann
// Ball und Blinken. Klang: kurzes, gefiltertes Rauschen wie ein Holzblock. Es hat keine Tonhöhe, deshalb hält die
// Tonerkennung es nicht für einen Ton. Die Eins klingt heller.

// Einen Klick zum Zeitpunkt when (Sekunden, Uhr des AudioContext) an dest schicken. Gibt die Quelle zurück (zum Abbrechen).
export function playClick(ctx, dest, when, one, vol = 1) {
  const len = Math.round(ctx.sampleRate * 0.04);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  const decay = ctx.sampleRate * 0.008;   // klingt in etwa 30 ms ab
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / decay);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = one ? 3200 : 2200;
  bp.Q.value = 2.5;
  const g = ctx.createGain();
  g.gain.value = CLICK_GAIN * vol;
  src.connect(bp).connect(g).connect(dest);
  src.start(when);
  return src;
}
const CLICK_GAIN = 2.2;   // der Filter nimmt viel Energie weg – so erreicht der Klick etwa 0,7 Spitze

// Klick-Geber mit eigenem AudioContext. unlock() muss in einem Fingertipp laufen (Safari).
export function createClicker() {
  let ctx = null;
  let srcs = [];
  let gen = 0;   // zählt hoch bei cancel(), damit ein verspätetes resume() nichts mehr plant
  return {
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    // list: [{ at: Zeitpunkt in performance.now()-Zeit (ms), one: Eins? }] – Klicks in der Vergangenheit fallen weg
    // vol: Lautstärke (Kopfhörer-Modus, seit 0.56.0), Standard 1
    schedule(list, vol = 1) {
      if (!ctx) return;
      this.cancel();
      const my = gen;
      if (ctx.state !== 'running') { ctx.resume().then(() => { if (my === gen) this.schedule(list, vol); }).catch(() => {}); return; }
      // Uhr des Ton-Kanals ↔ Bildschirm-Uhr: mit getOutputTimestamp ist die Ausgabe-Verzögerung schon drin
      const ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
      const lat = ctx.outputLatency || ctx.baseLatency || 0;
      const toCtx = ts && ts.performanceTime > 0
        ? (at) => ts.contextTime + (at - ts.performanceTime) / 1000
        : (at) => ctx.currentTime + (at - performance.now()) / 1000 - lat;
      for (const c of list) {
        const w = toCtx(c.at);
        if (w < ctx.currentTime - 0.03) continue;   // schon vorbei
        srcs.push(playClick(ctx, ctx.destination, Math.max(ctx.currentTime, w), c.one, vol));
      }
    },
    cancel() {
      gen++;
      srcs.forEach((s) => { try { s.stop(); } catch (e) { /* schon aus */ } });
      srcs = [];
    },
    close() {
      this.cancel();
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
    },
  };
}

// Die Klicks eines Einzähl-Takts: Schlag n bei t0 + n × beatMs, nur vor dem ersten Ton (musicAt, mit 80 ms Abstand –
// bei einem Auftakt fallen die letzten Zählschläge weg, dort spielt das Kind schon).
// Kopfhörer-Modus (seit 0.56.0): Klick auf jedem Schlag vom Einzählen bis zum Ende der Musik (grid.endAt).
// Im Kopfhörer stört er das Mikrofon nicht – deshalb darf er hier durchlaufen (Ausnahme von Regel 2).
export function allClicks(grid) {
  const out = [];
  const end = grid.endAt != null ? grid.endAt - 20 : grid.t0 + grid.countIn * grid.beatMs;
  for (let n = 0; grid.t0 + n * grid.beatMs < end; n++) out.push({ at: grid.t0 + n * grid.beatMs, one: n % grid.count === 0 });
  return out;
}

export function countInClicks(grid) {
  const out = [];
  const end = grid.musicAt != null ? grid.musicAt - 80 : grid.t0 + grid.countIn * grid.beatMs;
  for (let n = 0; n < grid.countIn; n++) {
    const at = grid.t0 + n * grid.beatMs;
    if (at < end) out.push({ at, one: n % grid.count === 0 });
  }
  return out;
}
