// Aufnahme mit Begleitung anhören und als Datei speichern (seit 0.61.0, Plan in docs/plan-aufnahme-mix.md).
// Die Aufnahme bleibt, wie sie ist (nur das Mikrofon). Die Begleitung (andere Stimme, Cello-Bass, Klavier) wird beim
// Anhören frisch erzeugt – mit abcjs im Tempo der Aufnahme als AudioBuffer – und auf derselben Audio-Uhr wie die
// Aufnahme abgespielt. Gleichlauf: entry.sync = { clock, first, gate, qpm } (aus app.js, viewSong):
//   clock = Stelle des Musikbeginns in der Aufnahme nach den Uhren (ms),
//   first = Notenzeit des ersten erkannten Tons (ms), gate = Lautstärke-Schwelle dabei.
// findStart() sucht den ersten Ton in der Aufnahme mit derselben Erkennung und rechnet daraus den Musikbeginn.
// Nicht während des Spielens (Regel 2): pauseMixers() hält alles an.

import { yin, rms, windowFor } from './pitch.js';
import { SYNTH_OPTIONS } from './player.js';
import { meterBeats } from './songs.js';
import { concertHall } from './orchestra.js';

const WIN = 2048;           // Fenster wie beim Zuhören (listen.js, fftSize 2048)
const HOP = 256;
const SEARCH_BEFORE = 350;  // ms vor der erwarteten Stelle suchen (vorher kann sich das Kind einspielen)
const SEARCH_AFTER = 700;
const MAX_SHIFT = 400;      // weicht die Fundstelle mehr ab, gilt die Uhr
const REC_PEAK = 0.6;       // Aufnahme beim Abspielen auf diese Spitze anheben (höchstens × 12)
const ACC_PEAK = 0.4;
const SILENT = 0.002;       // leiser ist die ganze Datei nicht: dann gilt sie als leer (seit 0.75.1)
const WAV_RATE = 32000;     // Ersatz-Datei, wenn der Browser beim Mischen nichts aufnimmt

const NOTHING = 'In dieser Aufnahme ist nichts zu hören. Bitte noch einmal spielen und dabei prüfen, ob oben neben dem 🎤 der Balken ausschlägt.';

const mixers = new Set();
/** Alle Wiedergaben anhalten (beim Üben still, Regel 2) */
export const pauseMixers = () => mixers.forEach((m) => m.pause());

let shared = null;
function audioCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!shared || shared.state === 'closed') shared = new AC();
  return shared;
}

const decode = (ctx, ab) => new Promise((res, rej) => {
  const p = ctx.decodeAudioData(ab, res, rej);
  if (p && p.then) p.then(res, rej);
});

function mono(buf) {
  if (buf.numberOfChannels === 1) return buf.getChannelData(0);
  const out = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) out[i] += d[i] / buf.numberOfChannels;
  }
  return out;
}
function peak(buf) {
  let p = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > p) p = v; }
  }
  return p;
}

// AudioBuffer → WAV (16 Bit)
function wavBlob(buf) {
  const ch = buf.numberOfChannels, n = buf.length, bytes = n * ch * 2;
  const v = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at, s) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, bytes, true);
  const data = [];
  for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  let at = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { v.setInt16(at, Math.max(-1, Math.min(1, data[c][i])) * 32767, true); at += 2; }
  return new Blob([v], { type: 'audio/wav' });
}

/** Stelle des Musikbeginns in der Aufnahme (ms) – erster erkannter Ton, sonst nach den Uhren */
export function findStart(buf, sync, minHz, maxHz) {
  if (!sync || sync.first == null || !sync.gate) return sync ? sync.clock : 0;
  const sr = buf.sampleRate, data = mono(buf);
  const size = Math.max(WIN, windowFor(sr, minHz || 100));   // Tuba: längeres Fenster (seit 0.88.0)
  const expect = sync.clock + sync.first;
  const from = Math.max(size, Math.round((expect - SEARCH_BEFORE) * sr / 1000));
  const to = Math.min(data.length, Math.round((expect + SEARCH_AFTER) * sr / 1000));
  for (let end = from; end <= to; end += HOP) {
    const win = data.subarray(end - size, end);
    if (rms(win) < sync.gate) continue;
    const r = yin(win, sr, { minHz: minHz || 100, maxHz: maxHz || 1400 });
    if (r && r.clarity > 0.7) {
      const start = end / sr * 1000 - sync.first;
      return Math.abs(start - sync.clock) <= MAX_SHIFT ? start : sync.clock;
    }
  }
  return sync.clock;
}

/** Begleitung als AudioBuffer. plan = { abc, voicesOff, midiTranspose, program }, qpm = gespieltes Tempo (Viertel/min) */
export async function renderAccompaniment(ctx, plan, qpm) {
  const visualObj = ABCJS.renderAbc('*', plan.abc)[0];
  const beats = meterBeats(plan.abc);
  const beatMs = 60000 / (qpm / beats.len);
  const synth = new ABCJS.synth.CreateSynth();
  await synth.init({ visualObj, audioContext: ctx, millisecondsPerMeasure: beatMs * beats.count,
    options: { ...SYNTH_OPTIONS, program: plan.program != null ? plan.program : SYNTH_OPTIONS.program,
      midiTranspose: plan.midiTranspose || 0, ...(plan.volume != null ? { soundFontVolumeMultiplier: SYNTH_OPTIONS.soundFontVolumeMultiplier * plan.volume } : {}),
      ...(plan.pan ? { pan: plan.pan } : {}), ...(plan.voicesOff ? { voicesOff: plan.voicesOff } : {}) } });
  await synth.prime();
  const buf = synth.getAudioBuffer();
  return plan.hall && buf ? concertHall(buf) : buf;
}

const fmtTime = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const slug = (t) => String(t || 'aufnahme').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'aufnahme';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * Abspieler mit Begleitung in el aufbauen.
 * opts = { entry (Aufnahme mit blob und sync), choices: [{ id, label, on }], planFor(sel) → plan | null,
 *          title (für den Dateinamen), minHz, program }
 * Ohne choices (seit 0.63.0: Aufnahme „Zu zweit“/„Mit der App“, die Begleitung ist schon drin) gibt es keinen Regler,
 * und „Als Datei speichern“ bietet die Aufnahme selbst zum Teilen an – ohne Mischen.
 * → { pause(), destroy() }
 */
export function mountMixer(el, opts) {
  const plain = !opts.choices.length;
  const sel = {};
  opts.choices.forEach((c) => { sel[c.id] = !!c.on; });
  el.innerHTML = `<div class="mix">
      <div class="mix-row">
        <button class="mix-play" type="button" aria-label="Abspielen">▶</button>
        <input class="mix-seek" type="range" min="0" max="1000" value="0" aria-label="Stelle">
        <span class="mix-time">0:00</span>
      </div>
      <div class="mix-row mix-chips"${plain ? ' hidden' : ''}>${opts.choices.map((c) => `<button class="chip${sel[c.id] ? ' on' : ''}" type="button" data-mix="${esc(c.id)}" aria-pressed="${sel[c.id]}">${esc(c.label)}</button>`).join('')}</div>
      <label class="mix-bal"${plain ? ' hidden' : ''}><span>Ich</span><input class="mix-balance" type="range" min="0" max="100" step="5" value="50" aria-label="Lautstärke: ich oder Begleitung"><span>Begleitung</span></label>
      <div class="mix-row"><button class="chip mix-save" type="button">${plain ? '💾 Als Datei speichern' : '💾 Gemischt speichern'}</button><span class="mix-msg muted"></span></div>
      <div class="mix-row mix-out" hidden></div>
    </div>`;
  const $ = (s) => el.querySelector(s);
  const playBtn = $('.mix-play'), seek = $('.mix-seek'), time = $('.mix-time'), bal = $('.mix-balance'), msg = $('.mix-msg');
  let ctx = null, recBuf = null, start = 0, recNorm = 1;
  const accCache = new Map();   // Auswahl → { buf, norm }
  let acc = null;               // aktuelle Begleitung
  let playing = null;           // { srcs, gains, at (ctx-Zeit), from (ms) }
  let pos = 0, raf = 0, busy = false, exporting = null, outUrl = null;

  const duration = () => Math.max(recBuf ? recBuf.duration * 1000 : 0, acc ? start + acc.buf.duration * 1000 : 0);
  const gains = () => {
    const b = Number(bal.value);
    return { rec: recNorm * Math.min(1, (100 - b) / 50), acc: acc ? acc.norm * Math.min(1, b / 50) : 0 };
  };

  async function load() {
    if (!ctx) ctx = audioCtx();
    if (ctx.state !== 'running') await ctx.resume();   // auch 'interrupted' (Safari)
    if (!recBuf) {
      recBuf = await decode(ctx, await opts.entry.blob.arrayBuffer());
      start = findStart(recBuf, opts.entry.sync, opts.minHz, opts.maxHz);
      recNorm = Math.min(12, REC_PEAK / Math.max(1e-4, peak(recBuf)));
    }
    const key = JSON.stringify(sel);
    if (!accCache.has(key)) {
      const plan = opts.planFor({ ...sel });
      let val = null;
      if (plan) {
        const buf = await renderAccompaniment(ctx, { program: opts.program, ...plan }, opts.entry.sync.qpm);
        val = { buf, norm: Math.min(4, ACC_PEAK / Math.max(1e-4, peak(buf))) };
      }
      accCache.set(key, val);
    }
    acc = accCache.get(key);
  }

  // Graph: Aufnahme und Begleitung → Lautstärke → Kompressor → dest. Begleitung startet bei „start“ ms der Aufnahme.
  function graph(dest, from, at, ctx = dest.context) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -8; comp.ratio.value = 6;
    comp.connect(dest);
    const g = gains();
    const recG = ctx.createGain(); recG.gain.value = g.rec; recG.connect(comp);
    const accG = ctx.createGain(); accG.gain.value = g.acc; accG.connect(comp);
    const srcs = [];
    const r = ctx.createBufferSource(); r.buffer = recBuf; r.connect(recG);
    if (from < recBuf.duration * 1000) { r.start(at, from / 1000); srcs.push(r); }
    if (acc) {
      const a = ctx.createBufferSource(); a.buffer = acc.buf; a.connect(accG);
      const off = from - start;   // ms in der Begleitung
      if (off < acc.buf.duration * 1000) { if (off >= 0) a.start(at, off / 1000); else a.start(at - off / 1000, 0); srcs.push(a); }
    }
    return { srcs, recG, accG, comp };
  }
  const stopGraph = (g) => { if (!g) return; g.srcs.forEach((s) => { try { s.stop(); } catch (e) { /* schon aus */ } }); g.comp.disconnect(); };

  function showPos() {
    const d = duration();
    seek.value = d ? String(Math.round(1000 * pos / d)) : '0';
    time.textContent = `${fmtTime(pos)} / ${fmtTime(d)}`;
  }
  function tick() {
    if (!playing) return;
    pos = playing.from + (ctx.currentTime - playing.at) * 1000;
    if (pos >= duration()) { pause(); pos = 0; showPos(); return; }
    showPos();
    raf = requestAnimationFrame(tick);
  }
  async function play() {
    if (busy || exporting) return;
    mixers.forEach((m) => { if (m !== api) m.pause(); });
    busy = true;
    playBtn.textContent = '⏳';
    try { await load(); } catch (e) { busy = false; playBtn.textContent = '▶'; msg.textContent = 'Die Aufnahme ließ sich nicht abspielen.'; return; }
    busy = false;
    const at = ctx.currentTime + 0.05;
    playing = { ...graph(ctx.destination, pos, at), at, from: pos };
    playBtn.textContent = '⏸';
    playBtn.setAttribute('aria-label', 'Anhalten');
    raf = requestAnimationFrame(tick);
  }
  function pause() {
    cancelAnimationFrame(raf);
    if (playing) { pos = playing.from + Math.max(0, ctx.currentTime - playing.at) * 1000; stopGraph(playing); playing = null; }
    playBtn.textContent = busy ? '⏳' : '▶';
    playBtn.setAttribute('aria-label', 'Abspielen');
  }

  playBtn.addEventListener('click', () => (playing ? pause() : play()));
  seek.addEventListener('input', () => {
    const was = !!playing;
    if (was) pause();
    pos = duration() * Number(seek.value) / 1000;
    showPos();
    if (was) play();
  });
  bal.addEventListener('input', () => {
    if (!playing) return;
    const g = gains();
    playing.recG.gain.setTargetAtTime(g.rec, ctx.currentTime, 0.03);
    playing.accG.gain.setTargetAtTime(g.acc, ctx.currentTime, 0.03);
  });
  el.querySelectorAll('[data-mix]').forEach((b) => b.addEventListener('click', async () => {
    if (busy || exporting) return;
    sel[b.dataset.mix] = !sel[b.dataset.mix];
    b.classList.toggle('on', sel[b.dataset.mix]);
    b.setAttribute('aria-pressed', String(sel[b.dataset.mix]));
    const was = !!playing;
    if (was) pause();
    if (recBuf) { busy = true; try { await load(); } catch (e) { /* Begleitung fehlt dann */ } busy = false; showPos(); }
    if (was) play();
  }));

  // Ist in der Datei wirklich etwas zu hören? → { ms, peak } oder null (nicht lesbar)
  async function inspect(blob) {
    if (!blob || !blob.size) return null;
    if (!ctx) ctx = audioCtx();
    try { const b = await decode(ctx, await blob.arrayBuffer()); return { ms: b.duration * 1000, peak: peak(b) }; } catch (e) { return null; }
  }
  // Mischen ohne MediaRecorder: ausrechnen statt mitlaufen lassen, Ergebnis als WAV (größer, geht aber überall)
  async function mixWav() {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil((duration() / 1000 + 0.3) * WAV_RATE), WAV_RATE);
    graph(off.destination, 0, 0);
    return wavBlob(await off.startRendering());
  }

  // Fertige Datei zum Teilen oder Herunterladen anbieten
  function offer(blob, type, ms) {
    const ext = /wav/.test(type) ? 'wav' : /mp4|m4a|aac/.test(type) ? 'm4a' : /webm/.test(type) ? 'webm' : 'audio';
    const d = new Date();
    const name = `${slug(opts.title)}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.${ext}`;
    const file = window.File ? new File([blob], name, { type }) : blob;
    if (outUrl) URL.revokeObjectURL(outUrl);
    outUrl = URL.createObjectURL(blob);
    const canShare = !!(navigator.canShare && window.File && navigator.canShare({ files: [file] }));
    const out = $('.mix-out');
    // In der App vom Home-Bildschirm geht „Herunterladen“ in Safari nicht zuverlässig – dort nur „Teilen“ (→ „In Dateien sichern“)
    const link = !(canShare && navigator.standalone);
    out.innerHTML = `${canShare ? '<button class="chip on mix-share" type="button">📤 Teilen</button>' : ''}${link ? `<a class="chip" href="${outUrl}" download="${esc(name)}">⬇️ Herunterladen</a>` : ''}`;
    out.hidden = false;
    msg.textContent = `Fertig: ${name} (${ms ? `${fmtTime(ms)}, ` : ''}${(blob.size / 1048576).toFixed(1)} MB)`;
    if (canShare) out.querySelector('.mix-share').addEventListener('click', () => {
      navigator.share({ files: [file], title: opts.title }).catch((e) => { if (!e || e.name !== 'AbortError') msg.textContent = 'Das Teilen hat nicht geklappt. Bitte noch einmal versuchen.'; });
    });
  }

  // Gemischt speichern: einmal stumm in Echtzeit durchspielen und mit MediaRecorder aufnehmen (m4a, Chrome: webm)
  $('.mix-save').addEventListener('click', async () => {
    if (exporting) { exporting.cancel(); return; }
    if (plain) {
      if (busy) return;
      pause();
      busy = true;
      msg.textContent = '⏳ Prüfe die Aufnahme …';
      const info = await inspect(opts.entry.blob);
      busy = false;
      if (!info || info.peak < SILENT) { msg.textContent = NOTHING; return; }
      offer(opts.entry.blob, opts.entry.mime || opts.entry.blob.type || 'audio/mp4', info.ms);
      return;
    }
    if (busy || !window.MediaRecorder) { if (!window.MediaRecorder) msg.textContent = 'Dieser Browser kann keine Datei mischen.'; return; }
    pause();
    busy = true;
    msg.textContent = '⏳ Bereite vor …';
    try { await load(); } catch (e) { busy = false; msg.textContent = 'Die Aufnahme ließ sich nicht öffnen.'; return; }
    busy = false;
    if (peak(recBuf) < SILENT) { msg.textContent = NOTHING; return; }
    const md = ctx.createMediaStreamDestination();
    const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
    let recorder;
    try { recorder = mime ? new MediaRecorder(md.stream, { mimeType: mime, audioBitsPerSecond: 128000 }) : new MediaRecorder(md.stream); } catch (e) { msg.textContent = 'Mischen geht in diesem Browser leider nicht.'; return; }
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const total = duration();
    const at = ctx.currentTime + 0.15;
    // stumm mitlaufen lassen (manche Browser rechnen nur, was am Ausgang hängt)
    const mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
    const g = graph(md, 0, at);
    g.comp.connect(mute);
    let timer = 0, uiTimer = 0, cancelled = false;
    const saveBtn = $('.mix-save');
    saveBtn.textContent = '■ Abbrechen';
    const finish = () => { clearTimeout(timer); clearInterval(uiTimer); stopGraph(g); mute.disconnect(); exporting = null; saveBtn.textContent = '💾 Gemischt speichern'; };
    exporting = { cancel() { cancelled = true; try { recorder.stop(); } catch (e) { /* schon aus */ } finish(); msg.textContent = 'Abgebrochen.'; } };
    recorder.onstop = async () => {
      if (cancelled) return;
      finish();
      const type = recorder.mimeType || mime || 'audio/mp4';
      busy = true;
      msg.textContent = '⏳ Prüfe die Datei …';
      const blob = new Blob(chunks, { type });
      const info = await inspect(blob);
      try {
        // leer, stumm oder abgeschnitten (seit 0.75.1): dann ausrechnen statt mitschneiden
        if (info && info.peak >= SILENT && info.ms >= total * 0.95) offer(blob, type, info.ms);
        else offer(await mixWav(), 'audio/wav', total);
      } catch (e) { msg.textContent = 'Das Mischen hat nicht geklappt. Bitte noch einmal versuchen.'; }
      busy = false;
    };
    recorder.start();
    uiTimer = setInterval(() => { msg.textContent = `🎚️ Mische … ${fmtTime((ctx.currentTime - at) * 1000)} / ${fmtTime(total)}`; }, 250);
    timer = setTimeout(() => { try { recorder.stop(); } catch (e) { finish(); } }, (at - ctx.currentTime) * 1000 + total + 300);
  });

  const api = {
    pause,
    destroy() {
      pause();
      if (exporting) exporting.cancel();
      if (outUrl) URL.revokeObjectURL(outUrl);
      mixers.delete(api);
    },
  };
  mixers.add(api);
  time.textContent = '0:00';
  return api;
}
