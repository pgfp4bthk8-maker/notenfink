// Zuhören: Mikrofon → Analyser → Tonerkennung, etwa 60-mal pro Sekunde.
// Jeder Messpunkt („Frame“): { t: performance.now(), rms, hz | null, midi | null (notiert, nach Transposition) }.
// Zum Testen ohne Trompete gibt es eine Simulation (sim), die Töne nur in den Analyser schickt – nie in den Lautsprecher.

import { yin, rms, midiFromHz } from './pitch.js';
import { playClick } from './click.js';

const FFT = 2048;   // bei 48 kHz ≈ 43 ms Signal pro Messung

// opts: { sim: false | true, a4: 440, transpose: -2, minHz: 100 (tiefster gesuchter Ton, Posaune 65), timbre: 'trompete' | 'posaune' | 'klarinette' | 'cello' | 'gitarre' (nur Simulation) }
// Muss nach einem Fingertipp aufgerufen werden (Safari erlaubt Ton und Mikrofon nur dann).
export async function createListener(opts = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error('kein-audio');
  const ctx = new AC();
  if (ctx.state === 'suspended') await ctx.resume();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = FFT;
  analyser.smoothingTimeConstant = 0;

  let stream = null;
  let sim = null;
  if (opts.sim) {
    sim = createSim(ctx, analyser, opts);
  } else {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { ctx.close(); throw new Error('kein-mikrofon'); }
    try {
      // Ohne Echo-Unterdrückung und automatische Lautstärke – die verfälschen Tonhöhe und Einsätze
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) { ctx.close(); throw new Error('mikrofon-verweigert'); }
    ctx.createMediaStreamSource(stream).connect(analyser);   // nicht an die Lautsprecher!
  }

  const buf = new Float32Array(FFT);
  const subs = new Set();
  let raf = 0;
  let a4 = opts.a4 || 440;
  const transpose = opts.transpose || 0;
  const minHz = opts.minHz || 100;
  let gate = 0.008;
  let recDest = null;     // nur Simulation: Ziel, aus dem die Aufnahme liest       // Mindestlautstärke für einen Ton, passt sich dem Raum an (setNoiseFloor)

  function measure() {
    analyser.getFloatTimeDomainData(buf);
    const level = rms(buf);
    let hz = null, midi = null;
    if (level >= gate) {
      const r = yin(buf, ctx.sampleRate, { minHz });
      // Klarheit ab 0,7 (bis 0.5.0: 0,8): Bei Hall mischt sich der Nachklang des vorigen Tons dazu,
      // der neue Ton ist dann etwas weniger „klar“, aber noch sicher erkennbar
      if (r && r.clarity > 0.7) { hz = r.hz; midi = midiFromHz(hz, a4) - transpose; }
    }
    return { t: performance.now(), rms: level, hz, midi };
  }

  function loop() {
    const f = measure();
    subs.forEach((fn) => fn(f));
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    sim,
    // Rückruf für jeden Messpunkt; gibt eine Abmelde-Funktion zurück
    onFrame(fn) { subs.add(fn); return () => subs.delete(fn); },
    setA4(v) { a4 = v; },
    // Raumgeräusch (Effektivwert) → Schwelle für „da spielt jemand“
    setNoiseFloor(level) { gate = Math.min(0.05, Math.max(0.006, level * 3)); },
    get gate() { return gate; },
    // Aufnahme (seit 0.25.0): nimmt auf, was das Mikrofon hört (Simulation: den simulierten Ton).
    // → { stop(): Promise<{ blob, mime } | null> } oder null, wenn der Browser nicht aufnehmen kann
    startRecording() {
      if (!window.MediaRecorder) return null;
      let src = stream;
      if (!src) {
        if (!recDest) { recDest = ctx.createMediaStreamDestination(); analyser.connect(recDest); }
        src = recDest.stream;
      }
      const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      let rec;
      try { rec = mime ? new MediaRecorder(src, { mimeType: mime }) : new MediaRecorder(src); } catch (e) { return null; }
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      try { rec.start(); } catch (e) { return null; }
      return {
        stop() {
          return new Promise((resolve) => {
            if (rec.state === 'inactive') { resolve(null); return; }
            rec.onstop = () => {
              const type = rec.mimeType || mime || 'audio/mp4';
              resolve(chunks.length ? { blob: new Blob(chunks, { type }), mime: type } : null);
            };
            try { rec.stop(); } catch (e) { resolve(null); }
          });
        },
        cancel() { try { if (rec.state !== 'inactive') rec.stop(); } catch (e) { /* egal */ } },
      };
    },
    close() {
      cancelAnimationFrame(raf);
      subs.clear();
      if (sim) sim.stop();
      if (stream) stream.getTracks().forEach((t) => t.stop());   // Mikrofon wirklich aus (Anzeige in Safari verschwindet)
      ctx.close().catch(() => {});
    },
  };
}

// ---------- Simulation (nur zum Testen) ----------
// Erzeugt einen trompetenähnlichen Ton (Posaune: tiefer, dunkler) direkt im Analyser. play(list): [{ at: performance.now()-Zeit, dur, midi (notiert) | null }]
function createSim(ctx, analyser, opts) {
  const a4 = opts.a4 || 440;
  const transpose = opts.transpose || 0;
  // Obertöne: Trompete mit schwachem Grundton, Posaune mit kräftigerem Grundton und weniger hohen Obertönen
  // Klarinette (seit 0.39.0): kräftige ungerade Obertöne, gerade fast weg (zylindrisches Rohr)
  // Cello (seit 0.45.0): gestrichene Saite, alle Obertöne, langsam schwächer (wie ein Sägezahn)
  const amps = opts.timbre === 'posaune' ? [0.6, 1, 0.85, 0.6, 0.4, 0.25, 0.15, 0.1, 0.06, 0.04]
    : opts.timbre === 'cello' ? [1, 0.7, 0.5, 0.4, 0.3, 0.25, 0.2, 0.15, 0.1, 0.08]
    // Gitarre (seit 0.53.0): gezupfte Nylonsaite, kräftiger Grundton, Obertöne fallen schnell ab
    : opts.timbre === 'gitarre' ? [1, 0.6, 0.35, 0.25, 0.15, 0.1, 0.06, 0.04, 0.02, 0.01]
    : opts.timbre === 'klarinette' ? [1, 0.06, 0.75, 0.05, 0.5, 0.04, 0.3, 0.03, 0.15, 0.02]
    : [0.5, 0.9, 1, 0.8, 0.6, 0.45, 0.3, 0.2, 0.12, 0.08];
  const real = new Float32Array(amps.length + 1), imag = new Float32Array(amps.length + 1);
  amps.forEach((a, k) => { imag[k + 1] = a; });
  const osc = ctx.createOscillator();
  osc.setPeriodicWave(ctx.createPeriodicWave(real, imag));
  const gain = ctx.createGain();
  gain.gain.value = 0;
  osc.connect(gain).connect(analyser);
  // ?sim=hall: zusätzlich künstlicher Raumhall (≈ 1,2 s Nachklang), wie in einem halligen Zimmer
  if (opts.reverb) {
    const len = Math.round(ctx.sampleRate * 1.6);
    const ir = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = ir.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * Math.exp(-i / (ctx.sampleRate * 0.25));
    const conv = ctx.createConvolver();
    conv.normalize = true;
    conv.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.8;
    gain.connect(conv).connect(wet).connect(analyser);
  }
  osc.start();
  const timers = [];
  const hz = (m) => a4 * Math.pow(2, (m + transpose - 69) / 12);
  return {
    play(list) {
      list.forEach((n) => {
        const on = setTimeout(() => {
          if (n.midi == null) { gain.gain.setTargetAtTime(0, ctx.currentTime, 0.01); return; }
          osc.frequency.setValueAtTime(hz(n.midi), ctx.currentTime);
          gain.gain.cancelScheduledValues(ctx.currentTime);
          gain.gain.setValueAtTime(0, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.015);
          // gezupft (Cello): klingt von selbst aus
          // Gitarre: klingt langsamer aus als ein gezupftes Cello
          if (n.pizz) gain.gain.setTargetAtTime(0, ctx.currentTime + 0.03, opts.timbre === 'gitarre' ? 0.45 : 0.18);
        }, Math.max(0, n.at - performance.now()));
        // kurz vor dem Ende absetzen (Zunge), damit wiederholte Töne getrennt sind
        const off = setTimeout(() => gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008), Math.max(0, n.at + n.dur * 0.9 - performance.now()));
        timers.push(on, off);
      });
    },
    // Klick beim Einzählen, wie ihn das Mikrofon im Zimmer hören würde (zum Prüfen, dass er nicht stört)
    click(at, one) {
      timers.push(setTimeout(() => playClick(ctx, analyser, ctx.currentTime, one), Math.max(0, at - performance.now())));
    },
    cancel() { timers.forEach(clearTimeout); timers.length = 0; gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(0, ctx.currentTime); },
    stop() { this.cancel(); try { osc.stop(); } catch (e) { /* schon aus */ } },
  };
}
