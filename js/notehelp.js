// Note antippen → Name und Griff (seit 0.19.0, Wunsch des Nutzers 05.12.2026: Kennt das Kind einen Ton nicht,
// tippt es ihn im Notenblatt an. Ein Kärtchen zeigt Notennamen, Vorzeichen und die Ventile; der Ton klingt
// kurz mit dem Trompetenklang vom Vorspielen).
// Nur wenn gerade nichts läuft – während des Spielens und Vorspielens bleibt die App still (CLAUDE.md, Regel 2).
// Die Note unter dem Finger findet player.noteAt().

import { GRIFF } from './exercises.js';

const DE = ['c', 'd', 'e', 'f', 'g', 'a', 'h'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];   // Halbtöne über C
const FILE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SOUND_RANGE = [52, 79];             // klingend, so weit reichen die MP3 in sounds/trumpet-mp3/
const TONE_GAIN = 2;                      // etwa so laut wie beim Vorspielen (abcjs: × 3 bei Lautstärke ≈ 0,7)
const TONE_SECONDS = 1.4;

// Griffe oberhalb der Tabelle in exercises.js (dort nur, was die Übungen brauchen), bis c''' wie die Klaviatur im Editor
const HIGH = { 77: '1', 78: '2', 79: '0', 80: '2-3', 81: '1-2', 82: '1', 83: '2', 84: '0' };
export const fingering = (midi) => GRIFF[midi] || HIGH[midi] || null;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Deutscher Notenname aus der Notenzeile: step = Stammton als Stufe (abcjs: 0 = c', 1 = d' …, -1 = h),
 * midi = notierte Tonhöhe. Das Vorzeichen ergibt sich aus dem Unterschied (aus der Tonart oder davor geschrieben).
 * → { name: "fis'", base: "f", acc: 1 }
 */
export function spellNote(step, midi) {
  const oct = Math.floor(step / 7);
  const li = ((step % 7) + 7) % 7;
  const acc = midi - (60 + 12 * oct + NATURAL[li]);
  let n = DE[li];
  if (acc === 1) n += 'is';
  else if (acc === 2) n += 'isis';
  else if (acc === -1) n = li === 6 ? 'b' : li === 2 ? 'es' : li === 5 ? 'as' : `${n}es`;
  else if (acc === -2) n = li === 6 ? 'heses' : li === 2 ? 'eses' : li === 5 ? 'asas' : `${n}eses`;
  // Oktave des Stammtons: c' … h' eingestrichen, c … h klein, darunter groß geschrieben
  const name = oct >= 0 ? n + "'".repeat(oct + 1) : oct === -1 ? n : n[0].toUpperCase() + n.slice(1);
  return { name, base: DE[li], acc };
}

// Was das Vorzeichen macht und woher es kommt (das Kind lernt gerade Vorzeichen).
// n: Note aus player.noteAt() mit written, keyAcc, tie. → [Zeile 1, Zeile 2] (leer = nichts anzeigen)
export function accLines(base, acc, n) {
  const what = acc === 1 ? `${base} mit Kreuz ♯ – einen halben Ton höher`
    : acc === -1 ? `${base} mit ♭ – einen halben Ton tiefer`
    : acc === 2 ? `${base} mit Doppelkreuz – zwei halbe Töne höher`
    : acc === -2 ? `${base} mit Doppel-♭ – zwei halbe Töne tiefer`
    : n.written === 'natural' || n.keyAcc ? `das normale ${base}, ohne Vorzeichen` : '';
  if (!what) return ['', ''];
  let why = '';
  if (n.written) why = acc ? 'Das Vorzeichen steht direkt vor der Note.' : 'Das Auflösungszeichen ♮ hebt das Vorzeichen auf.';
  else if (n.tie) why = 'Haltebogen: Der Ton bleibt gleich.';
  else if (acc === n.keyAcc) why = 'Das Vorzeichen steht vorne am Zeilenanfang und gilt für alle diese Noten.';
  else why = acc ? 'Das Vorzeichen steht weiter vorne im Takt und gilt bis zum Taktstrich.'
    : 'Das ♮ steht weiter vorne im Takt und gilt bis zum Taktstrich.';
  return [what, why];
}

// Drei Ventile von oben, Ventil 1 beim Mundstück (links). Gedrückte blau. Feste Farben wie das Notenblatt.
export function valvesSvg(grip) {
  const down = new Set(grip && grip !== '0' ? grip.split('-') : []);
  const circle = (k) => {
    const x = 70 + (k - 1) * 62;
    const on = down.has(String(k));
    return `<g class="nh-valve${on ? ' on' : ''}"><circle cx="${x}" cy="38" r="24"/>
      <text x="${x}" y="46" text-anchor="middle">${k}</text></g>`;
  };
  return `<svg class="nh-valves" viewBox="0 0 230 92" role="img" aria-label="${down.size ? `Ventile ${[...down].join(' und ')} drücken` : 'kein Ventil drücken'}">
    <text class="nh-mouth" x="6" y="44">◀</text>
    ${[1, 2, 3].map(circle).join('')}
    <text class="nh-cap" x="6" y="86">Mundstück</text>
  </svg>`;
}

// Kurzer Trompetenton aus den MP3 von sounds/trumpet-mp3/ (dieselben Klänge wie beim Vorspielen)
export function createTone() {
  let ctx = null, src = null;
  const buffers = new Map();
  function stop() {
    if (src) { try { src.stop(); } catch (e) { /* schon aus */ } src = null; }
  }
  return {
    // Muss im Fingertipp aufgerufen werden (Safari erlaubt Ton nur dann); sounding = klingende MIDI-Tonhöhe
    async play(sounding) {
      stop();
      if (sounding < SOUND_RANGE[0] || sounding > SOUND_RANGE[1]) return false;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      let buf = buffers.get(sounding);
      if (!buf) {
        const url = `./sounds/trumpet-mp3/${FILE_NAMES[sounding % 12]}${Math.floor(sounding / 12) - 1}.mp3`;
        const data = await (await fetch(url)).arrayBuffer();
        buf = await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail));
        buffers.set(sounding, buf);
      }
      if (!ctx) return false;   // inzwischen geschlossen
      stop();
      const s = ctx.createBufferSource();
      const g = ctx.createGain();
      const t = ctx.currentTime + 0.02;
      const end = Math.min(TONE_SECONDS, buf.duration);
      g.gain.setValueAtTime(TONE_GAIN, t);
      g.gain.setValueAtTime(TONE_GAIN, t + end - 0.3);
      g.gain.linearRampToValueAtTime(0, t + end);
      s.buffer = buf;
      s.connect(g);
      g.connect(ctx.destination);
      s.start(t);
      s.stop(t + end + 0.05);
      src = s;
      s.onended = () => { if (src === s) src = null; };
      return true;
    },
    stop,
    close() { stop(); if (ctx) ctx.close(); ctx = null; },
  };
}

/**
 * Antippen im Notenblatt einschalten. sheetEl: Behälter der Noten (#notes), player: aus createPlayer,
 * opts.transpose: Instrument (Trompete in B: -2) für den Klang, opts.canTap(): false, solange etwas läuft.
 * → { hide(), close() } – hide() beim Start einer Übung, close() beim Verlassen der Ansicht.
 */
export function attachNoteHelp(sheetEl, player, opts = {}) {
  const tone = createTone();
  const card = document.createElement('div');
  card.className = 'nh-card';
  card.hidden = true;
  document.body.appendChild(card);
  let marked = [];
  let current = null;

  const unmark = () => { marked.forEach((g) => g.classList.remove('nf-tap')); marked = []; };
  function hide() {
    card.hidden = true;
    current = null;
    unmark();
    tone.stop();
  }
  const sound = (n) => tone.play(n.midi + (opts.transpose || 0)).catch(() => false);

  function show(n) {
    const { name, base, acc } = spellNote(n.step, n.midi);
    const grip = fingering(n.midi);
    const [what, why] = accLines(base, acc, n);
    card.innerHTML = `
      <button class="nh-close" type="button" aria-label="Schließen">×</button>
      <div class="nh-name">${esc(name)}</div>
      ${what ? `<div class="nh-acc"><b>${esc(what)}</b>${why ? `<br>${esc(why)}` : ''}</div>` : ''}
      ${grip ? `${valvesSvg(grip)}
        <div class="nh-grip">${grip === '0' ? '<b>Offen</b> – kein Ventil drücken' : `Griff: <b>${esc(grip.split('-').join(' + '))}</b>`}</div>`
        : '<div class="nh-grip">Diesen Ton gibt es auf der Trompete hier nicht.</div>'}
      <button class="chip nh-again" type="button">🔊 Nochmal hören</button>`;
    card.hidden = false;
    card.querySelector('.nh-close').addEventListener('click', hide);
    card.querySelector('.nh-again').addEventListener('click', () => { if (current && canTap()) sound(current); });
  }

  const canTap = () => !opts.canTap || opts.canTap();
  function onClick(e) {
    if (!canTap()) return;
    const n = player.noteAt(e.clientX, e.clientY);
    if (!n) { hide(); return; }
    unmark();
    current = n;
    marked = n.els;
    marked.forEach((g) => g.classList.add('nf-tap'));
    show(n);
    sound(n);
  }
  sheetEl.addEventListener('click', onClick);

  return {
    hide,
    close() { sheetEl.removeEventListener('click', onClick); hide(); tone.close(); card.remove(); },
  };
}
