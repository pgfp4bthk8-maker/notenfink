// Zuhören: Mikrofon → Analyser → Tonerkennung, etwa 60-mal pro Sekunde.
// Jeder Messpunkt („Frame“): { t: performance.now(), rms, hz | null, midi | null (notiert, nach Transposition) }.
// Zum Testen ohne Trompete gibt es eine Simulation (sim), die Töne nur in den Analyser schickt – nie in den Lautsprecher.

import { sparkOf, SPARK_FFT } from './strum.js';
import { yin, rms, midiFromHz, windowFor } from './pitch.js';
import { playClick } from './click.js';

const FFT = 2048;   // bei 48 kHz ≈ 43 ms Signal pro Messung
const CHROMA_FFT = 8192;   // Akkord-Erkennung: ≈ 170 ms Signal, Auflösung ≈ 6 Hz

/**
 * Chroma (seit 0.54.0): wie stark jeder der 12 Tonnamen (0 = C … 11 = H) im Klang steckt, aus dem Spektrum in dB.
 * Nur Frequenzen 90–1800 Hz (darunter ist die Auflösung zu grob, darüber kaum Grundtöne); je Bin die Leistung beim
 * nächsten Halbton, wenn der Bin höchstens 0,35 Halbtöne daneben liegt. → Float32Array(12), Summe 1 (oder alles 0).
 */
export function chromaOf(db, sampleRate, fftSize, a4 = 440) {
  const out = new Float32Array(12);
  const binHz = sampleRate / fftSize;
  const lo = Math.ceil(90 / binHz), hi = Math.min(db.length - 1, Math.floor(1800 / binHz));
  let sum = 0;
  for (let k = lo; k <= hi; k++) {
    const v = db[k];
    if (!(v > -100)) continue;
    const p = 69 + 12 * Math.log2((k * binHz) / a4);
    const r = Math.round(p);
    if (Math.abs(p - r) > 0.35) continue;
    const e = Math.pow(10, v / 10);   // Leistung
    out[((r % 12) + 12) % 12] += e;
    sum += e;
  }
  if (sum > 0) for (let i = 0; i < 12; i++) out[i] /= sum;
  return out;
}

// opts: { sim: false | true, a4: 440, transpose: -2, minHz: 100 (tiefster gesuchter Ton, Posaune 65), timbre: 'trompete' | 'posaune' | 'klarinette' | 'cello' | 'gitarre' | 'western' (nur Simulation) }
// Muss nach einem Fingertipp aufgerufen werden (Safari erlaubt Ton und Mikrofon nur dann).
const GATE_MIN = 0.0025;   // kleinste Schwelle „da spielt jemand“ (Effektivwert), siehe setNoiseFloor

// Wege zum Mikrofon (seit 0.78.1, opts.way): Am iPad blieb das Mikrofon mit Kopfhörer stumm, auch frisch geöffnet (30.12.2026).
// way = { session: Ton-Sitzung auf „aufnehmen und abspielen“ stellen, micFirst: erst Mikrofon, dann Ton-Kanal,
//         deviceId: bestimmtes Mikrofon, voice: mit der Sprach-Verarbeitung des Geräts (letzter Ausweg, verfälscht etwas) }
function setSession(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) { /* kennt der Browser nicht */ } }
/** Auf eine Antwort des Geräts höchstens ms warten, sonst Fehler „keine-antwort“ (seit 0.79.1); late = kommt sie doch noch */
export function within(promise, ms, late) {
  return new Promise((resolve, reject) => {
    let over = false;
    const timer = setTimeout(() => { over = true; reject(new Error('keine-antwort')); }, ms);
    promise.then((x) => { if (over) { if (late) late(x); } else { clearTimeout(timer); resolve(x); } }, (e) => { clearTimeout(timer); reject(e); });
  });
}
// Hat das Mikrofon in dieser Sitzung schon einmal geantwortet, fragt das iPad nicht mehr nach der Erlaubnis: kurz warten.
// Sonst muss erst jemand auf „Erlauben“ tippen können.
const ANSWER_MS = 5000, ASK_MS = 30000;
let answered = false;
/** Mikrofone des Geräts (Namen erst nach der Erlaubnis bekannt) → [{ id, label }] */
export async function listMics() {
  try {
    return (await within(navigator.mediaDevices.enumerateDevices(), 2000)).filter((d) => d.kind === 'audioinput' && d.deviceId)
      .map((d) => ({ id: d.deviceId, label: d.label || '?' }));
  } catch (e) { return []; }
}
async function openMic(way) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('kein-mikrofon');
  const on = !!way.voice;
  try {
    // Ohne Echo-Unterdrückung und automatische Lautstärke – die verfälschen Tonhöhe und Einsätze
    const s = await within(navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: on, noiseSuppression: false, autoGainControl: false,
      ...(way.deviceId ? { deviceId: { exact: way.deviceId } } : {}) } }), answered ? ANSWER_MS : ASK_MS,
    (late) => late.getTracks().forEach((t) => t.stop()));   // zu spät: nicht offen liegen lassen
    answered = true;
    return s;
  } catch (e) { throw new Error(e && e.message === 'keine-antwort' ? 'keine-antwort' : 'mikrofon-verweigert'); }
}

export async function createListener(opts = {}) {
  const way = opts.way || {};
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error('kein-audio');
  if (!opts.sim) setSession(way.session ? 'play-and-record' : 'auto');
  const early = !opts.sim && way.micFirst ? await openMic(way) : null;
  const ctx = new AC();
  // Safari kann resume() ohne Fingertipp ewig offen lassen – höchstens eine Sekunde warten
  if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1000))]);
  const analyser = ctx.createAnalyser();
  // Tuba (seit 0.88.0): Für 41 Hz reichen 2048 Punkte nicht – YIN braucht zwei Perioden des tiefsten Tons. Alle anderen wie bisher.
  const need = Math.max(FFT, windowFor(ctx.sampleRate, opts.minHz || 100));
  analyser.fftSize = need > FFT ? FFT * 2 : FFT;
  analyser.smoothingTimeConstant = 0;
  // Eingang: Mikrofon bzw. Simulation → input → Analyser (seit 0.54.0 ein eigener Knoten, damit die Akkord-Erkennung
  // einen zweiten, feineren Analyser anhängen kann)
  const input = ctx.createGain();
  input.connect(analyser);
  // Akkord-Erkennung (seit 0.54.0, opts.chroma): Spektrum mit feiner Auflösung (8192 Punkte ≈ 6 Hz) → Chroma je Messpunkt
  let spec = null, specBuf = null, quick = null, quickBuf = null;
  if (opts.chroma) {
    spec = ctx.createAnalyser();
    spec.fftSize = CHROMA_FFT;
    spec.smoothingTimeConstant = 0;
    input.connect(spec);
    specBuf = new Float32Array(spec.frequencyBinCount);
    // Anschläge (seit 0.89.0, strum.js): kurzes Fenster, hohe Anteile
    quick = ctx.createAnalyser();
    quick.fftSize = SPARK_FFT;
    quick.smoothingTimeConstant = 0;
    input.connect(quick);
    quickBuf = new Float32Array(quick.frequencyBinCount);
  }

  let stream = null;
  let sim = null;
  if (opts.sim) {
    sim = createSim(ctx, input, opts);
    // ?sim=stumm: Mikrofon liefert von Anfang an nichts; ?sim=ausfall: leises Rauschen, nach 12 s ist es weg
    if (opts.simDead === 'stumm') input.disconnect(analyser);
    if (opts.simDead === 'ausfall') { const o = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0003; o.connect(g).connect(input); o.start(); setTimeout(() => { try { input.disconnect(analyser); } catch (e) { /* schon zu */ } }, 12000); }
  } else {
    try { stream = early || await openMic(way); } catch (e) { ctx.close(); throw e; }
    ctx.createMediaStreamSource(stream).connect(input);   // nicht an die Lautsprecher!
  }

  const full = new Float32Array(analyser.fftSize);
  const buf = full.subarray(full.length - Math.min(need, full.length));   // nur die jüngsten Messwerte
  const subs = new Set();
  let raf = 0;
  let a4 = opts.a4 || 440;
  const transpose = opts.transpose || 0;
  const minHz = opts.minHz || 100;
  const maxHz = opts.maxHz || 1400;   // Blockflöte (seit 0.71.0): bis 2800
  let gate = 0.008;
  // Stummes Mikrofon erkennen (seit 0.77.1): Ein echtes Mikrofon rauscht immer ein wenig. Kommt nur glatte Null an, hat das
  // Gerät es stummgeschaltet (z. B. Kopfhörer eingesteckt, Anruf, andere App) – dann darf nichts bewertet werden.
  // Die Simulation schweigt zwischen den Tönen von selbst; ?sim=stumm (opts.simDead) stellt den Ausfall nach.
  const watchSilence = !opts.sim || !!opts.simDead;
  let deadFrom = null, deadFrames = 0, heard = !watchSilence, peak = 0;
  let recDest = null;     // nur Simulation: Ziel, aus dem die Aufnahme liest       // Mindestlautstärke für einen Ton, passt sich dem Raum an (setNoiseFloor)

  function measure() {
    analyser.getFloatTimeDomainData(full);
    const level = rms(buf);
    let hz = null, midi = null;
    if (level >= gate) {
      const r = yin(buf, ctx.sampleRate, { minHz, maxHz });
      // Klarheit ab 0,7 (bis 0.5.0: 0,8): Bei Hall mischt sich der Nachklang des vorigen Tons dazu,
      // der neue Ton ist dann etwas weniger „klar“, aber noch sicher erkennbar
      if (r && r.clarity > 0.7) { hz = r.hz; midi = midiFromHz(hz, a4) - transpose; }
    }
    const f = { t: performance.now(), rms: level, hz, midi };
    if (spec) { spec.getFloatFrequencyData(specBuf); f.chroma = chromaOf(specBuf, ctx.sampleRate, CHROMA_FFT, a4); quick.getFloatFrequencyData(quickBuf); f.spark = sparkOf(quickBuf, ctx.sampleRate); }
    return f;
  }

  function loop() {
    const f = measure();
    if (f.rms > peak) peak = f.rms;
    if (watchSilence) {
      if (f.rms > 1e-6 && ctx.state === 'running') { deadFrom = null; deadFrames = 0; heard = true; }
      else { if (deadFrom === null) deadFrom = f.t; deadFrames++; }
    }
    subs.forEach((fn) => fn(f));
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  const broken = () => !!stream && (ctx.state !== 'running' || stream.getAudioTracks().some((t) => t.readyState !== 'live' || t.muted));
  // Anzahl Messpunkte zählt mit: Rechnet das Gerät gerade (Orchester laden), liegen zwei Messpunkte weit auseinander
  const silentFor = () => (deadFrom === null || deadFrames < 20 ? 0 : performance.now() - deadFrom);
  return {
    sim,
    silentFor,
    /** Technik-Zeile für die Fehlersuche: Name des Mikrofons, Zustand von Spur und Ton-Kanal, lautester Messpunkt */
    info() {
      const t = stream && stream.getAudioTracks()[0];
      return `${t ? `${t.label || '?'}, ${t.readyState}${t.muted ? ', stumm' : ''}` : 'Simulation'}, ${ctx.state} ${Math.round(ctx.sampleRate / 1000)}k, max ${peak ? peak.toExponential(0) : 0}`;
    },
    get deviceId() { const t = stream && stream.getAudioTracks()[0]; return (t && t.getSettings && t.getSettings().deviceId) || ''; },
    /** Kommt wirklich etwas an? Wartet höchstens ms, bis das Mikrofon das erste Mal rauscht → true/false */
    async alive(ms = 1500) {
      if (!watchSilence) return true;
      const end = performance.now() + ms;
      heard = false;
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      while (!heard && performance.now() < end) await new Promise((r) => setTimeout(r, 30));
      return heard && !broken();
    },
    // Rückruf für jeden Messpunkt; gibt eine Abmelde-Funktion zurück
    onFrame(fn) { subs.add(fn); return () => subs.delete(fn); },
    setA4(v) { a4 = v; },
    // Raumgeräusch (Effektivwert) → Schwelle für „da spielt jemand“
    // Untergrenze seit 0.58.1 GATE_MIN 0,0025 (vorher 0,006): Messdaten vom 19.12.2026 (Trompete, iPad mit Kopfhörern)
    // zeigten gehaltene Töne mit 0,004–0,0055 knapp unter der Schwelle – die App hörte sie nicht („zu kurz“, „nicht gehört“).
    // Gitarre (opts.soft, seit 0.92.1): gezupfte Saiten kommen viel leiser an als ein Blasinstrument
    setNoiseFloor(level) { gate = Math.min(0.05, opts.soft ? Math.max(0.0006, level * 2) : Math.max(GATE_MIN, level * 3)); },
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
function createSim(ctx, analyser, opts) {   // analyser = Eingang (input), in den die Simulation spielt
  const a4 = opts.a4 || 440;
  const transpose = opts.transpose || 0;
  // Obertöne: Trompete mit schwachem Grundton, Posaune mit kräftigerem Grundton und weniger hohen Obertönen
  // Klarinette (seit 0.39.0): kräftige ungerade Obertöne, gerade fast weg (zylindrisches Rohr)
  // Cello (seit 0.45.0): gestrichene Saite, alle Obertöne, langsam schwächer (wie ein Sägezahn)
  const amps = ['posaune', 'ventilposaune', 'tenorhorn', 'bariton', 'tuba', 'waldhorn'].includes(opts.timbre) ? [0.6, 1, 0.85, 0.6, 0.4, 0.25, 0.15, 0.1, 0.06, 0.04]
    : opts.timbre === 'cello' ? [1, 0.7, 0.5, 0.4, 0.3, 0.25, 0.2, 0.15, 0.1, 0.08]
    // Gitarre (seit 0.53.0): gezupfte Nylonsaite, kräftiger Grundton, Obertöne fallen schnell ab
    : opts.timbre === 'gitarre' ? [1, 0.6, 0.35, 0.25, 0.15, 0.1, 0.06, 0.04, 0.02, 0.01]
    // Western-Gitarre (seit 0.87.0): Stahlsaite, heller, klingt länger
    : opts.timbre === 'western' ? [1, 0.85, 0.6, 0.5, 0.35, 0.25, 0.18, 0.12, 0.08, 0.05]
    // Blockflöte (seit 0.71.0): fast nur Grundton
    : opts.timbre === 'blockfloete' ? [1, 0.12, 0.18, 0.05, 0.04, 0.02, 0.01, 0, 0, 0]
    // Querflöte und Saxofon (seit 0.96.0)
    : opts.timbre === 'querfloete' ? [1, 0.45, 0.2, 0.1, 0.05, 0.03, 0.01, 0, 0, 0]
    : ['altsaxofon', 'tenorsaxofon'].includes(opts.timbre) ? [0.8, 1, 0.7, 0.55, 0.4, 0.3, 0.2, 0.12, 0.08, 0.05]
    : opts.timbre === 'oboe' ? [0.5, 0.8, 1, 0.8, 0.5, 0.35, 0.25, 0.15, 0.1, 0.06]
    : opts.timbre === 'fagott' ? [0.5, 0.9, 1, 0.8, 0.5, 0.35, 0.2, 0.15, 0.1, 0.06]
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
          gain.gain.linearRampToValueAtTime(0.12 * (opts.simGain || 1), ctx.currentTime + 0.015);
          // gezupft (Cello): klingt von selbst aus
          // Gitarre: klingt langsamer aus als ein gezupftes Cello
          if (n.pizz) gain.gain.setTargetAtTime(0, ctx.currentTime + 0.03, opts.timbre === 'western' ? 0.6 : opts.timbre === 'gitarre' ? 0.45 : 0.18);
        }, Math.max(0, n.at - performance.now()));
        // kurz vor dem Ende absetzen (Zunge), damit wiederholte Töne getrennt sind
        const off = setTimeout(() => gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008), Math.max(0, n.at + n.dur * 0.9 - performance.now()));
        timers.push(on, off);
      });
    },
    // Akkord anschlagen (seit 0.54.0, Gitarre): mehrere Saiten kurz nacheinander (Abschlag von tief nach hoch,
    // je 12 ms), jede klingt aus. list: [{ at, midis: [notiert], dur, up? (Aufschlag: von hoch nach tief) }]
    strum(list) {
      list.forEach((s) => {
        timers.push(setTimeout(() => {
          const ms = s.up ? s.midis.slice().reverse() : s.midis;
          ms.forEach((m, k) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.setPeriodicWave(ctx.createPeriodicWave(real, imag));
            o.frequency.value = hz(m);
            const t = ctx.currentTime + k * 0.012;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(0.05 * (s.vol || 1) * (opts.simGain || 1), t + 0.01);
            g.gain.setTargetAtTime(0, t + 0.03, 0.6);
            o.connect(g).connect(analyser);
            o.start(t);
            const end = t + (s.mute ? 0.04 : Math.max(0.3, (s.dur || 1000) / 1000));
            g.gain.setTargetAtTime(0, end, 0.03);   // weich abdämpfen – ein harter Schnitt knackt und klänge wie ein Anschlag
            o.stop(end + 0.25);
          });
          // Plektrum auf den Saiten: kurzes helles Geräusch (seit 0.89.0)
          const len = Math.round(ctx.sampleRate * 0.04), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.01)) * (s.up ? 0.012 : 0.02) * (opts.simGain || 1);
          const src = ctx.createBufferSource(); src.buffer = b; src.connect(analyser); src.start();
        }, Math.max(0, s.at - performance.now())));
      });
    },
    // Trommelschläge (seit 0.81.0): kurzes, schnell ausklingendes Rauschen. list: [{ at }]
    hit(list) {
      list.forEach((s) => {
        timers.push(setTimeout(() => {
          const len = Math.round(ctx.sampleRate * 0.25), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
          for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.03)) * 0.4;
          const src = ctx.createBufferSource();
          src.buffer = b;
          src.connect(analyser);
          src.start();
        }, Math.max(0, s.at - performance.now())));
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
