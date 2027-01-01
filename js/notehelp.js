// Note antippen → Name und Griff (seit 0.19.0, Wunsch des Nutzers 05.12.2026: Kennt das Kind einen Ton nicht,
// tippt es ihn im Notenblatt an. Ein Kärtchen zeigt Notennamen, Vorzeichen und die Ventile (Posaune: Zugposition);
// der Ton klingt kurz mit dem Klang vom Vorspielen).
// Nur wenn gerade nichts läuft – während des Spielens und Vorspielens bleibt die App still (CLAUDE.md, Regel 2).
// Die Note unter dem Finger findet player.noteAt().

import { valveGrip, ZUG, usesSlide, gripShort, hasGrips, isCello, celloGrip, CELLO_STRINGS, isGuitar, guitarGrip, GUITAR_STRINGS, isRecorder, recorderGrip, isKeyed, keyGrip, keyParts, keyNames, KEY_TOPS } from './exercises.js';
import { inst } from './settings.js';

const DE = ['c', 'd', 'e', 'f', 'g', 'a', 'h'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];   // Halbtöne über C
const FILE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const TONE_GAIN = 2;                      // etwa so laut wie beim Vorspielen (abcjs: × 3 bei Lautstärke ≈ 0,7)
const TONE_SECONDS = 1.4;

// Gesang und Jagdhorn: keine Griffe → null, dann zeigen alle Stellen nur den Notennamen
// Cello (seit 0.45.0): 'D-1' = D-Saite, 1. Finger (celloGrip in exercises.js)
// Gitarre (seit 0.53.0): 'H-1' = H-Saite, 1. Bund (guitarGrip in exercises.js)
export const fingering = (midi) => (!hasGrips() ? null : isCello() ? celloGrip(midi) : isGuitar() ? guitarGrip(midi) : isRecorder() ? recorderGrip(midi) : isKeyed() ? keyGrip(midi) : valveGrip(midi) || null);
// Cello und Gitarre: Griff zerlegen → { string: 'D', finger: '1', extra: 'zurück' | 'weit' | '' }
// (Gitarre: finger = Bund, in der 1. Lage greift derselbe Finger; die hohe e-Saite klein)
export function celloParts(grip) {
  const m = /^([ACDGEHe])-(\d)([zw]?)$/.exec(grip || '');
  return m ? { string: m[1], finger: m[2], extra: m[3] === 'z' ? 'zurück' : m[3] === 'w' ? 'weit' : '' } : null;
}
const fingerText = (c) => (isGuitar() ? (c.finger === '0' ? `leere ${c.string}-Saite` : `${c.string}-Saite, ${c.finger}. Bund`)
  : c.finger === '0' ? `leere ${c.string}-Saite` : `${c.string}-Saite, ${c.finger}. Finger${c.extra === 'zurück' ? ' (etwas zurück)' : c.extra === 'weit' ? ' (weit gestreckt)' : ''}`);

// Posaune (seit 0.38.0): Zugposition aus dem Trompetengriff (Tabelle ZUG in exercises.js).
// Alle Stellen, die einen Griff zeigen, nehmen die Hilfen unten – die richten sich nach dem Instrument (inst()).
export { usesSlide, gripShort, hasGrips };
export const slidePos = (grip) => ZUG[grip] || 0;
// Blockflöte (seit 0.71.0): Löcher in Worten, z. B. „Daumen, links 1 2 3, rechts 4 5“
function holesText(grip) {
  const side = (a, b) => [...grip].slice(a, b).map((c, k) => (c === '1' ? `${a + k}` : c === 'h' ? `${a + k} halb` : '')).filter(Boolean).join(' ');
  const l = side(1, 4), r = side(4, 8), t = grip[0];
  return [t === '1' ? 'Daumen' : t === 'h' ? 'Daumen mit Spalt' : 'ohne Daumen', l && `links ${l}`, r && `rechts ${r}`].filter(Boolean).join(', ');
}
// Querflöte und Saxofon (seit 0.96.0): Klappen in Worten, z. B. „Oktavklappe, links 1 2 3, rechts 4 5“
function keysText(grip) {
  const k = keyParts(grip);
  if (!k) return '';
  const wood = inst().wood, tops = KEY_TOPS[wood].filter(([c]) => (wood === 'oboe' ? k.top === c : k.top.includes(c))).map(([, t]) => t), names = keyNames(k.extra);
  const list = [(wood === 'floete' || wood === 'klarinette') && !k.top.includes('D') ? 'ohne Daumen' : '', ...tops, k.left && `links ${[...k.left].join(' ').replace('h', '1 halb')}`, k.right && `rechts ${[...k.right].join(' ')}`,
    ...names, !names.length && k.extra && `${/ /.test(k.extra.replace('tiefes ', '').replace('hohes ', '')) ? 'Klappen' : 'Klappe'} ${k.extra}`].filter(Boolean);
  return list.join(', ') || 'alles offen';
}
/** Für Sätze: Trompete „Griff 1 + 3“ / „offen“, Posaune „Zug 6“ */
export const gripPhrase = (grip) => (!grip || !hasGrips() ? '' : isRecorder() ? holesText(grip) : isKeyed() ? keysText(grip) : isCello() || isGuitar() ? (celloParts(grip) ? fingerText(celloParts(grip)) : '')
  : usesSlide() ? `Zug ${slidePos(grip)}`
  : grip === '0' ? 'offen' : `Griff ${grip.split('-').join(' + ')}`);
/** Zeile im Kärtchen (HTML) */
export function gripHtml(grip) {
  if (isRecorder()) return `Löcher zu: <b>${esc(holesText(grip))}</b>`;
  if (isKeyed()) return `Griff: <b>${esc(keysText(grip))}</b>`;
  if (isGuitar()) {
    const c = celloParts(grip);
    if (!c) return '';
    return c.finger === '0' ? `<b>Leere ${c.string}-Saite</b> – kein Finger` : `<b>${c.string}-Saite, ${c.finger}. Bund</b> – mit dem ${c.finger}. Finger`;
  }
  if (isCello()) {
    const c = celloParts(grip);
    if (!c) return '';
    return c.finger === '0' ? `<b>Leere ${c.string}-Saite</b> – kein Finger` : `<b>${c.string}-Saite, ${c.finger}. Finger</b>${c.extra === 'zurück' ? ' – etwas zurückgesetzt' : c.extra === 'weit' ? ' – weit gestreckt' : ''}`;
  }
  if (usesSlide()) {
    const z = slidePos(grip);
    return `Zug <b>${z}</b>${z === 1 ? ' – ganz drin' : z === 7 ? ' – ganz draußen' : ''}`;
  }
  return grip === '0' ? '<b>Offen</b> – kein Ventil drücken' : `Griff: <b>${esc(grip.split('-').join(' + '))}</b>`;
}
/** Zeichnung: Ventile oder Zug */
export const gripSvg = (grip) => (isRecorder() ? holesSvg(grip) : isKeyed() ? keysSvg(grip) : isGuitar() ? fretsSvg(grip) : isCello() ? stringsSvg(grip) : usesSlide() ? slideSvg(slidePos(grip)) : valvesSvg(grip));
/** „Griff“/„Griffe“ oder „Zug“/„Zugpositionen“ */
export const gripWord = (plural) => (usesSlide() ? (plural ? 'Zugpositionen' : 'Zug') : (plural ? 'Griffe' : 'Griff'));

// Cello-Griffbrett von vorn (seit 0.45.0): vier Saiten C G D A von links nach rechts, oben der Sattel,
// darunter die Fingerplätze 1–4. Die gegriffene Saite blau, der Finger als Punkt mit Zahl. Feste Farben wie die Ventile.
export function stringsSvg(grip) {
  const c = celloParts(grip);
  const order = ['C', 'G', 'D', 'A'];
  const x = (k) => 50 + k * 44;
  const y = (f) => 22 + f * 15;   // Finger 1 … 4 (0 = am Sattel)
  const lines = order.map((n, k) => `<g class="nh-str${c && c.string === n ? ' on' : ''}">
      <line x1="${x(k)}" y1="14" x2="${x(k)}" y2="92"/>
      <text x="${x(k)}" y="108" text-anchor="middle">${n}</text></g>`).join('');
  const f = c && c.finger !== '0' ? Number(c.finger) : 0;
  const k = c ? order.indexOf(c.string) : -1;
  const dot = f ? `<g class="nh-valve on"><circle cx="${x(k)}" cy="${y(f) + (c.extra === 'zurück' ? -6 : c.extra === 'weit' ? 6 : 0)}" r="11"/>
      <text x="${x(k)}" y="${y(f) + (c.extra === 'zurück' ? -6 : c.extra === 'weit' ? 6 : 0) + 6}" text-anchor="middle" style="font-size:15px">${f}</text></g>`
    : c ? `<g class="nh-valve on"><circle cx="${x(k)}" cy="24" r="9"/></g>` : '';
  return `<svg class="nh-valves nh-cello" viewBox="0 0 230 112" role="img" aria-label="${c ? esc(fingerText(c)) : ''}">
    <line class="nh-nut" x1="34" y1="14" x2="198" y2="14"/>
    ${lines}${dot}
  </svg>`;
}
export { CELLO_STRINGS };

// Blockflöte von vorn (seit 0.71.0): Löcher 1–7, das Daumenloch (hinten) links daneben. Zu = blau. Loch 6 und 7 sind
// Doppellöcher; „halb“ = nur eins davon zu. Daumen „mit Spalt“ = oben ein Stück offen.
export function holesSvg(grip) {
  const g = /^[01h]{8}$/.test(grip || '') ? grip : '00000000';
  const Y = [0, 40, 62, 84, 112, 134, 156, 180];
  const hole = (x, y, r, on) => `<g class="nh-valve${on ? ' on' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/></g>`;
  const front = [1, 2, 3, 4, 5, 6, 7].map((k) => {
    const c = g[k];
    const h = k < 6 ? hole(115, Y[k], 8, c === '1') : hole(109, Y[k], 6, c !== '0') + hole(122, Y[k], 4.5, c === '1');
    return `${h}<text class="nh-cap" x="143" y="${Y[k] + 5}">${k}</text>`;
  }).join('');
  const thumb = `<g class="nh-valve${g[0] !== '0' ? ' on' : ''}"><circle cx="66" cy="40" r="10"/></g>`
    + (g[0] === 'h' ? '<path class="nh-gap" d="M57.5 36 A10 10 0 0 1 74.5 36 Q66 31.5 57.5 36 Z"/>' : '');
  return `<svg class="nh-valves nh-flute" viewBox="0 0 230 212" role="img" aria-label="${esc(holesText(g))}">
    <path class="nh-body" d="M99 4 H131 L133 168 H136 V194 H132 L136 208 H94 L98 194 H94 V168 H97 Z"/>
    ${thumb}<text class="nh-cap" x="66" y="66" text-anchor="middle">Daumen</text>
    ${front}
    <text class="nh-cap" x="162" y="67">links</text><text class="nh-cap" x="162" y="146">rechts</text>
  </svg>`;
}

// Querflöte und Saxofon (seit 0.96.0): sechs Klappen von oben nach unten, links daneben Daumen (Flöte) bzw. Oktavklappe (Saxofon),
// darunter die weiteren Klappen als Text. Gedrückt = blau.
export function keysSvg(grip) {
  const k = keyParts(grip) || { top: '', left: '', right: '', extra: '' };
  const down = k.left + k.right, wood = inst().wood, names = keyNames(k.extra), lines = names.length ? names : k.extra ? [`Klappe ${k.extra}`] : [];
  const tops = KEY_TOPS[wood].map(([c, t]) => [wood === 'oboe' ? k.top === c : k.top.includes(c), { Oktavklappe: 'Oktave', '1. Oktavklappe': '1. Oktave', '2. Oktavklappe': '2. Oktave', Überblasklappe: 'Überblasen', Pianoklappe: 'Piano' }[t] || t]);
  const Y = [0, 30, 56, 82, 116, 142, 168];
  const front = [1, 2, 3, 4, 5, 6].map((n) => `<g class="nh-valve${down.includes(String(n)) ? ' on' : ''}"><circle cx="115" cy="${Y[n]}" r="11"/>${n === 1 && down[0] === 'h' ? `<path class="nh-half" d="M104 ${Y[n]} A11 11 0 0 0 126 ${Y[n]} Z"/>` : ''}</g>
    <text class="nh-cap" x="140" y="${Y[n] + 5}">${n}</text>`).join('');
  return `<svg class="nh-valves nh-flute" viewBox="0 0 230 ${200 + Math.max(1, lines.length) * 18}" role="img" aria-label="${esc(keysText(grip))}">
    <path class="nh-body" d="M98 6 H132 V190 H98 Z"/>
    ${tops.map(([on, t], i) => `<g class="nh-valve${on ? ' on' : ''}"><circle cx="52" cy="${30 + i * 58}" r="10"/></g><text class="nh-cap" x="52" y="${56 + i * 58}" text-anchor="middle">${t}</text>`).join('')}
    ${front}
    <text class="nh-cap" x="162" y="61">links</text><text class="nh-cap" x="162" y="147">rechts</text>
    ${lines.map((t, i) => { const x = Math.max(8, 100 - t.length * 3.2); return `<g class="nh-valve on"><circle cx="${x}" cy="${204 + i * 18}" r="6"/></g><text class="nh-cap nh-plus" x="${x + 11}" y="${208 + i * 18}">${esc(t)}</text>`; }).join('')}
  </svg>`;
}

// Gitarren-Griffbrett (seit 0.53.0): sechs Saiten E A D G H e von links nach rechts (wie auf Griffbildern),
// oben der Sattel, darunter die Bünde 1–4. Die gegriffene Saite blau, der Finger als Punkt mit Zahl im Bund;
// leere Saite: kleiner Kreis über dem Sattel. Feste Farben wie die Ventile.
export function fretsSvg(grip) {
  const c = celloParts(grip);
  const order = GUITAR_STRINGS.map(([n]) => n).reverse();   // E A D G H e
  const x = (k) => 40 + k * 30;
  const fretY = (f) => 20 + f * 18;   // Bundstäbchen f (0 = Sattel)
  const k = c ? order.indexOf(c.string) : -1;
  const f = c ? Number(c.finger) : 0;
  const frets = [1, 2, 3, 4].map((b) => `<line class="nh-fret" x1="${x(0)}" y1="${fretY(b)}" x2="${x(5)}" y2="${fretY(b)}"/>`).join('');
  const lines = order.map((n, i) => `<g class="nh-str${i === k ? ' on' : ''}">
      <line x1="${x(i)}" y1="20" x2="${x(i)}" y2="${fretY(4) + 6}"/>
      <text x="${x(i)}" y="${fretY(4) + 24}" text-anchor="middle">${n}</text></g>`).join('');
  const dot = !c ? '' : f ? `<g class="nh-valve on"><circle cx="${x(k)}" cy="${fretY(f) - 9}" r="10"/>
      <text x="${x(k)}" y="${fretY(f) - 4}" text-anchor="middle" style="font-size:14px">${f}</text></g>`
    : `<g class="nh-valve on"><circle cx="${x(k)}" cy="10" r="6" style="fill:none;stroke-width:3"/></g>`;
  return `<svg class="nh-valves nh-cello nh-guitar" viewBox="0 0 230 120" role="img" aria-label="${c ? esc(fingerText(c)) : ''}">
    <line class="nh-nut" x1="${x(0) - 4}" y1="20" x2="${x(5) + 4}" y2="20"/>
    ${frets}${lines}${dot}
  </svg>`;
}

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

// Posaunenzug von der Seite: links das Mundstück, der Zug (U-Bogen) steht bei Position z (1 = ganz drin).
// Sieben Markierungen, die richtige blau. Feste Farben wie die Ventile.
export function slideSvg(z) {
  const x = (k) => 44 + (k - 1) * 28;   // Position 1 … 7
  const end = x(z || 1) + 10;
  const ticks = [1, 2, 3, 4, 5, 6, 7].map((k) => `<g class="nh-valve${k === z ? ' on' : ''}">
      <circle cx="${x(k)}" cy="72" r="${k === z ? 13 : 10}"/><text x="${x(k)}" y="${k === z ? 80 : 79}" text-anchor="middle" style="font-size:${k === z ? 19 : 15}px">${k}</text></g>`).join('');
  return `<svg class="nh-valves" viewBox="0 0 230 98" role="img" aria-label="Zug ${z}${z === 1 ? ', ganz drin' : ''}">
    <text class="nh-mouth" x="2" y="28">◀</text>
    <g class="nh-slide"><path d="M18 16 H${end} a12 12 0 0 1 0 24 H18"/></g>
    <line class="nh-slide-in" x1="18" y1="16" x2="44" y2="16"/><line class="nh-slide-in" x1="18" y1="40" x2="44" y2="40"/>
    ${ticks}
    <text class="nh-cap" x="2" y="96">Mundstück</text>
  </svg>`;
}

// Kurzer Ton aus den MP3 des Instruments (sounds/trumpet-mp3/ bzw. trombone-mp3/, dieselben Klänge wie beim Vorspielen)
// fx (darf fehlen): Ton-Kanal aus fx-audio.js – nötig, wenn play() schon beim Aufsetzen des Fingers läuft (pointerdown, Editor)
export function createTone(fx = null) {
  let ctx = null, src = null, closed = false;
  const buffers = new Map();
  function stop() {
    if (src) { try { src.stop(); } catch (e) { /* schon aus */ } src = null; }
  }
  return {
    // Muss im Fingertipp aufgerufen werden (Safari erlaubt Ton nur dann); sounding = klingende MIDI-Tonhöhe
    async play(sounding) {
      stop();
      const ins = inst();
      if (sounding < ins.soundRange[0] || sounding > ins.soundRange[1]) return false;
      if (fx) { fx.unlock(); ctx = fx.context(); if (!ctx) return false; }
      else {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!ctx) ctx = new AC();
        if (ctx.state !== 'running') ctx.resume();
      }
      const key = `${ins.sounds}/${sounding}`;
      let buf = buffers.get(key);
      if (!buf) {
        const url = `./sounds/${ins.sounds}/${FILE_NAMES[sounding % 12]}${Math.floor(sounding / 12) - 1}.mp3`;
        const data = await (await fetch(url)).arrayBuffer();
        buf = await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail));
        buffers.set(key, buf);
      }
      if (closed) return false;
      if (fx) fx.play((c, out) => start(c, out, buf)); else start(ctx, ctx.destination, buf);
      return true;
    },
    stop,
    close() { closed = true; stop(); if (fx) fx.close(); else if (ctx) ctx.close(); ctx = null; },
  };
  function start(c, out, buf) {
    stop();
    const s = c.createBufferSource();
    const g = c.createGain();
    const t = c.currentTime + 0.02;
    const end = Math.min(TONE_SECONDS, buf.duration);
    g.gain.setValueAtTime(TONE_GAIN, t);
    g.gain.setValueAtTime(TONE_GAIN, t + end - 0.3);
    g.gain.linearRampToValueAtTime(0, t + end);
    s.buffer = buf;
    s.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + end + 0.05);
    src = s;
    s.onended = () => { if (src === s) src = null; };
  }
}

/**
 * Antippen im Notenblatt einschalten. sheetEl: Behälter der Noten (#notes), player: aus createPlayer,
 * opts.transpose: Instrument (Trompete in B: -2, Posaune in B: -14) für den Klang, opts.canTap(): false, solange etwas läuft.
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
    const { name, base, acc } = spellNote(n.step, n.shown != null ? n.shown : n.midi);
    const grip = fingering(n.midi);
    const [what, why] = accLines(base, acc, n);
    card.innerHTML = `
      <button class="nh-close" type="button" aria-label="Schließen">×</button>
      <div class="nh-name">${esc(name)}</div>
      ${what ? `<div class="nh-acc"><b>${esc(what)}</b>${why ? `<br>${esc(why)}` : ''}</div>` : ''}
      ${grip ? `${gripSvg(grip)}
        <div class="nh-grip">${gripHtml(grip)}</div>`
        : hasGrips() ? `<div class="nh-grip">Für diesen Ton zeigt die App keinen ${esc(gripWord())}.</div>` : ''}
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
