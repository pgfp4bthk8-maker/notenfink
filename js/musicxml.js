// Noten-Import (seit 0.81.0, Plan docs/plan-noten-import.md): MusicXML-Dateien aus Notenprogrammen (MuseScore, Sibelius,
// Finale, Dorico …) in ein eigenes Stück (js/pieces.js) umwandeln. Alles passiert auf dem Gerät, nichts wird hochgeladen.
// Gelesen werden .musicxml und .xml (score-partwise) sowie .mxl (gepackt); MIDI, Guitar Pro und TAB über js/score-import.js.
//
// Ein eigenes Stück ist einstimmig: Aus der Datei wird EINE Stimme gewählt. Was das Stück-Modell nicht kennt
// (Vorschläge, Taktwechsel, 32tel …), fällt weg oder wird vereinfacht – und steht dann in warnings, nie still.
// Rechnen in 48teln einer Ganzen: Viertel = 12, Sechzehntel = 3 (Triolen gehen damit auf).

import { PIECE_KEYS, METERS, barLength, pickupChoices, keyById, spell, cleanDyn, cleanArt, cleanLy } from './pieces.js';
import { parseChord } from './chords.js';
import { transposePiece } from './transpose.js';
import { scoreDoc, readMidi, readGp345, isGp345, readGpif, unpackGpx, looksLikeTab } from './score-import.js';

const MAX_BYTES = 20e6, MAX_NOTES = 4000;
const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const mod = (x, n) => ((x % n) + n) % n;
const kids = (el, name) => Array.from(el ? el.children : []).filter((c) => c.localName === name);
const kid = (el, name) => kids(el, name)[0] || null;
const text = (el, name) => { const k = kid(el, name); return k ? k.textContent.trim() : ''; };
const num = (el, name, fallback = 0) => { const v = parseFloat(text(el, name)); return Number.isFinite(v) ? v : fallback; };

// ---------- Datei öffnen ----------
function decode(bytes) {
  const enc = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be'
    : /encoding=["']iso-8859-1/i.test(new TextDecoder('latin1').decode(bytes.subarray(0, 200))) ? 'latin1' : 'utf-8';
  return new TextDecoder(enc).decode(bytes);
}

// Entpacken mit Obergrenze: eine winzige Datei kann sonst beliebig groß werden
async function inflate(bytes) {
  let ds;
  try { ds = new DecompressionStream('deflate-raw'); } catch (e) {
    throw new Error('Dieses Gerät kann gepackte Dateien (.mxl) nicht öffnen. Bitte im Notenprogramm als „.musicxml“ (unkomprimiert) speichern.');
  }
  const reader = new Blob([bytes]).stream().pipeThrough(ds).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) { reader.cancel().catch(() => {}); throw new Error('Die Datei ist zu groß.'); }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

// Kleiner ZIP-Leser für .mxl: Inhaltsverzeichnis am Ende der Datei
async function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('kein Verzeichnis');
  const files = new Map();
  let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    if (v.getUint32(at, true) !== 0x02014b50) break;
    const nameLen = v.getUint16(at + 28, true);
    files.set(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen)),
      { method: v.getUint16(at + 10, true), size: v.getUint32(at + 20, true), at: v.getUint32(at + 42, true) });
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return {
    names: [...files.keys()],
    async read(name) {
      const f = files.get(name);
      if (!f) return null;
      const from = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true);
      const raw = bytes.subarray(from, from + f.size);
      if (f.method === 0) return raw;
      if (f.method !== 8) throw new Error('unbekannte Packung');
      return inflate(raw);
    },
  };
}

const parseXml = (t) => {
  const doc = new DOMParser().parseFromString(t, 'application/xml');
  return doc.getElementsByTagName('parsererror').length ? null : doc;
};
const WRONG = 'Diese Datei kann Notenfink nicht lesen. Es gehen MusicXML (aus Notenprogrammen), MIDI, Guitar Pro und TAB als Text.';
const WRONG_GP = 'Diese Guitar-Pro-Datei lässt sich nicht lesen. In Guitar Pro kannst du sie auch als MusicXML oder MIDI exportieren.';
const gpif = (raw) => { const d = parseXml(decode(raw)); if (!d || d.documentElement.localName !== 'GPIF') throw new Error(''); return d; };
// Eigene Meldungen durchlassen, technische Fehler (Datei bricht ab, Unsinn) verständlich machen
function tidy(read, wrong) {
  try { return read(); } catch (e) {
    const err = new Error(/^(Diese|In dieser|Die Datei)/.test(e.message) ? e.message : wrong);
    err.plain = true;
    throw err;
  }
}

/** Bytes der Datei → XML-Dokument (Error mit Erklärung, wenn es nicht geht) */
export async function openScore(buffer) {
  let bytes = new Uint8Array(buffer);
  if (bytes.length > MAX_BYTES) throw new Error('Die Datei ist zu groß.');
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic === '%PDF') throw new Error('Das ist ein PDF, also ein Bild der Noten. Das kann Notenfink nicht lesen.');
  // MIDI und Guitar Pro (seit 0.103.0, js/score-import.js)
  if (magic === 'MThd') return tidy(() => scoreDoc(readMidi(bytes)), 'Diese MIDI-Datei ist beschädigt.');
  if (isGp345(bytes)) return tidy(() => scoreDoc(readGp345(bytes)), WRONG_GP);
  if (magic === 'BCFZ' || magic === 'BCFS') return tidy(() => scoreDoc(readGpif(gpif(unpackGpx(bytes)))), WRONG_GP);
  if (magic.startsWith('PK')) {
    try {
      const zip = await unzip(bytes), gp = zip.names.find((n) => /(^|\/)score\.gpif$/i.test(n));
      if (gp) { const raw = await zip.read(gp); return tidy(() => scoreDoc(readGpif(gpif(raw))), WRONG_GP); }
      const box = await zip.read('META-INF/container.xml');
      const root = box && parseXml(decode(box));
      const file = root && root.getElementsByTagName('rootfile')[0];
      const name = (file && file.getAttribute('full-path')) || zip.names.find((n) => !n.startsWith('META-INF/') && /\.(musicxml|xml)$/i.test(n));
      const inner = name && await zip.read(name);
      if (!inner) throw new Error('leer');
      bytes = inner;
    } catch (e) { throw e.plain || /gepackte Dateien|zu groß/.test(e.message) ? e : new Error(WRONG); }
  }
  const plain = decode(bytes), doc = parseXml(plain);
  if (!doc && looksLikeTab(plain)) return { tab: plain };   // TAB als Textdatei: Die Taktart fragt die Seite
  const top = doc && doc.documentElement;
  if (top && top.localName === 'score-timewise') throw new Error('Diese Datei ist taktweise gespeichert (score-timewise). Bitte im Notenprogramm neu als MusicXML exportieren.');
  if (!top || top.localName !== 'score-partwise') throw new Error(WRONG);
  return doc;
}

// ---------- Stimmen zur Auswahl ----------
const voiceOf = (n) => text(n, 'voice') || '1';
const staffOf = (n) => Number(text(n, 'staff')) || 1;

/** Alle Stimmen mit Noten: [{ part, staff, voice, name, notes }] – je Notenzeile die mit den meisten Noten zuerst */
export function listVoices(doc) {
  const names = new Map();
  kids(kid(doc.documentElement, 'part-list'), 'score-part').forEach((p) => names.set(p.getAttribute('id'), text(p, 'part-name')));
  const out = [];
  kids(doc.documentElement, 'part').forEach((part, i) => {
    const seen = new Map();
    kids(part, 'measure').forEach((m) => kids(m, 'note').forEach((n) => {
      if (!kid(n, 'pitch') || kid(n, 'chord') || kid(n, 'grace') || kid(n, 'cue')) return;
      const k = `${staffOf(n)}|${voiceOf(n)}`;
      seen.set(k, (seen.get(k) || 0) + 1);
    }));
    const base = names.get(part.getAttribute('id')) || `Instrument ${i + 1}`;
    const staves = new Set([...seen.keys()].map((k) => k.split('|')[0]));
    [...seen.entries()].sort((a, b) => parseInt(a[0], 10) - parseInt(b[0], 10) || b[1] - a[1]).forEach(([k, notes]) => {
      const [staff, voice] = k.split('|');
      const same = [...seen.keys()].filter((x) => x.split('|')[0] === staff).map((x) => x.split('|')[1]).sort((a, b) => a - b);
      const extra = [staves.size > 1 ? (staves.size === 2 ? (staff === '1' ? 'obere Zeile' : 'untere Zeile') : `Zeile ${staff}`) : '',
        same.length > 1 ? `Stimme ${same.indexOf(voice) + 1}` : ''].filter(Boolean).join(', ');
      out.push({ part: i, staff: Number(staff), voice, name: base + (extra ? ` (${extra})` : ''), notes });
    });
  });
  return out;
}

/** Titel aus der Datei (darf leer sein) */
export function scoreTitle(doc) {
  const top = doc.documentElement;
  const t = text(kid(top, 'work'), 'work-title') || text(top, 'movement-title')
    || kids(top, 'credit').filter((c) => text(c, 'credit-type') === 'title').map((c) => text(c, 'credit-words'))[0] || '';
  return t.replace(/\s+/g, ' ').trim().slice(0, 60);
}

// ---------- Eine Stimme umwandeln ----------
const MAJOR = { 0: 'C', 1: 'G', 2: 'D', 3: 'A', '-1': 'F', '-2': 'Bb', '-3': 'Eb', '-4': 'Ab', '-5': 'Db' };
const MINOR = { 0: 'Am', 1: 'Em', '-1': 'Dm', '-2': 'Gm', '-3': 'Cm' };
function keyFor(fifths, mode) {
  if (mode === 'minor' && MINOR[fifths]) return { id: MINOR[fifths], exact: true };
  if (MAJOR[fifths]) return { id: MAJOR[fifths], exact: true };
  return { id: fifths > 0 ? 'A' : 'Db', exact: false };   // zu viele Vorzeichen: der Rest steht an den Noten
}
const KIND = {
  major: '', minor: 'm', dominant: '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7', diminished: 'dim', augmented: 'aug',
  'diminished-seventh': 'dim7', 'half-diminished': 'm7b5', 'major-minor': 'mmaj7', 'major-sixth': '6', 'minor-sixth': 'm6', 'dominant-ninth': '9',
  'major-ninth': 'maj9', 'minor-ninth': 'm9', 'suspended-second': 'sus2', 'suspended-fourth': 'sus4', power: '5',
};
const alterText = (a) => (a > 0 ? '#' : a < 0 ? 'b' : '');
function chordName(h) {
  const root = kid(h, 'root');
  if (!root) return null;
  const kind = text(h, 'kind');
  if (!(kind in KIND)) return null;
  const bass = kid(h, 'bass');
  const name = text(root, 'root-step') + alterText(num(root, 'root-alter')) + KIND[kind]
    + (bass ? `/${text(bass, 'bass-step')}${alterText(num(bass, 'bass-alter'))}` : '');
  return parseChord(name) ? name : null;
}
function readMeter(time) {
  if (!time) return null;
  const m = `${text(time, 'beats')}/${text(time, 'beat-type')}`;
  return m;
}
const pitchOf = (n, octShift) => {
  const p = kid(n, 'pitch');
  if (!p) return null;
  const alter = Math.round(num(p, 'alter'));
  return { m: (num(p, 'octave', 4) + 1) * 12 + (STEP_PC[text(p, 'step')] || 0) + alter - 12 * octShift, alter };
};
const tempoOf = (dir) => {
  const s = kid(dir, 'sound') || (dir.localName === 'sound' ? dir : null);
  const t = s && parseFloat(s.getAttribute('tempo'));
  if (t > 0) return t;
  const met = kids(dir, 'direction-type').map((d) => kid(d, 'metronome')).find(Boolean);
  const unit = met && { whole: 4, half: 2, quarter: 1, eighth: 0.5 }[text(met, 'beat-unit')];
  const v = met && parseFloat(text(met, 'per-minute').replace(',', '.').replace(/[^\d.]/g, ''));
  return unit && v > 0 ? v * unit * (kid(met, 'beat-unit-dot') ? 1.5 : 1) : 0;
};

/**
 * Eine Stimme (aus listVoices) → { piece, transpose, warnings }
 * transpose = Halbtöne vom notierten zum klingenden Ton laut Datei (B-Trompete: -2)
 */
export function readVoice(doc, choice) {
  const part = kids(doc.documentElement, 'part')[choice.part];
  const warn = new Map();   // Text → Takte
  const note = (t, bar) => { if (!warn.has(t)) warn.set(t, new Set()); if (bar != null) warn.get(t).add(bar); };
  let div = 1, meter = null, key = null, clef = null, octShift = 0, transpose = 0, qpm = 0;
  let events = 0;
  const bars = [];     // { items: [{ at, len, m, alter, tie, tri, written, ch }], len, implicit, … }
  const measures = kids(part, 'measure');

  measures.forEach((me, mi) => {
    const nr = mi + 1;
    const bar = { items: [], len: 0, start: {}, end: {}, nr };
    let pos = 0, lastNote = null;
    const chords = [], loud = [];
    const units = (el) => (num(el, 'duration') * 12) / div;
    Array.from(me.children).forEach((el) => {
      switch (el.localName) {
        case 'attributes': {
          const d = num(el, 'divisions');
          if (d > 0) div = d;
          const t = readMeter(kid(el, 'time'));
          if (t) { if (meter && meter !== t) note(`Taktwechsel: Notenfink kennt nur eine Taktart je Stück (${meter}). Der Teil im ${t}-Takt ist im Editor rot markiert.`, nr); else meter = t; }
          const k = kid(el, 'key');
          if (k && kid(k, 'fifths')) {
            const now = keyFor(num(k, 'fifths'), text(k, 'mode'));
            if (key && key.id !== now.id) note('Tonartwechsel: Die Töne stimmen, die neuen Vorzeichen stehen aber direkt an den Noten.', nr); else if (!key) key = now;
          }
          const c = kids(el, 'clef').find((x) => (Number(x.getAttribute('number')) || 1) === choice.staff);
          if (c) {
            const sign = text(c, 'sign'), shift = num(c, 'clef-octave-change');
            const kind = sign === 'F' ? 'bass' : 'treble';
            if (clef && clef !== kind) note('Schlüsselwechsel: Die Töne stimmen, alles steht aber im ersten Schlüssel.', nr);
            if (!clef) { clef = kind; octShift = shift; if (sign === 'C') note('Der C-Schlüssel wird als Violinschlüssel geschrieben.'); }
          }
          const tr = kids(el, 'transpose').find((x) => !x.getAttribute('number') || Number(x.getAttribute('number')) === choice.staff);
          if (tr) transpose = num(tr, 'chromatic') + 12 * num(tr, 'octave-change');
          break;
        }
        case 'backup': pos -= units(el); break;
        case 'forward': pos += units(el); bar.len = Math.max(bar.len, pos); break;
        case 'direction': case 'sound': {
          if (!qpm) qpm = tempoOf(el);
          const s = el.localName === 'sound' ? el : kid(el, 'sound');
          const types = kids(el, 'direction-type');
          const words = types.map((d) => kids(d, 'words').map((w) => w.textContent).join(' ')).join(' ');
          const has = (n) => types.some((d) => kid(d, n));
          // Lautstärke-Zeichen (seit 0.92.0)
          const here = pos + (num(el, 'offset') * 12) / div, staffNo = Number(text(el, 'staff') || 0);
          if (!staffNo || staffNo === choice.staff) types.forEach((d) => {
            const dy = kid(d, 'dynamics'), w = kid(d, 'wedge');
            const level = dy && dy.firstElementChild && dy.firstElementChild.localName;
            if (level) loud.push({ at: here, dyn: { ppp: 'pp', fff: 'ff' }[level] || level });
            const type = w && w.getAttribute('type');
            if (type) loud.push({ at: here, ...(type === 'stop' ? { hpEnd: true } : { hp: type === 'crescendo' ? '<' : '>' }) });
          });
          const attr = (n) => !!(s && s.hasAttribute(n));
          const dc = /\bD\.?\s*C\b|da\s*capo/i.test(words) || attr('dacapo');
          const ds = /\bD\.?\s*S\b|dal\s*segno/i.test(words) || attr('dalsegno');
          if (dc || ds) { bar.end.back = ds ? 'S' : 'C'; bar.end.words = words; }
          else if (/\bto\s*coda|zur\s*coda|al\s*coda/i.test(words) || attr('tocoda')) bar.end.toCoda = true;
          else if (has('coda') || attr('coda')) { if (pos <= 0) bar.start.coda = true; else bar.end.toCoda = true; }   // Zeichen am Ende = „zur Coda“
          if (/\bfine\b/i.test(words) && !dc && !ds) bar.end.fine = true;
          if (attr('fine')) bar.end.fine = true;
          if (has('segno') || attr('segno')) bar.start.segno = true;
          break;
        }
        case 'harmony': {
          const name = chordName(el);
          const none = text(el, 'kind') === 'none';
          if (name) chords.push({ at: pos + (num(el, 'offset') * 12) / div, name }); else if (!none) note('Ein Akkord ließ sich nicht lesen und fehlt.', nr);
          break;
        }
        case 'barline': {
          const right = el.getAttribute('location') !== 'left';
          const side = right ? bar.end : bar.start;
          const rep = kid(el, 'repeat');
          if (rep) {
            if (rep.getAttribute('direction') === 'forward') bar.start.rep = true; else bar.end.rep = true;
            if (Number(rep.getAttribute('times')) > 2) note('Eine Wiederholung steht mehr als zweimal da – Notenfink spielt sie zweimal.', nr);
          }
          const en = kid(el, 'ending');
          if (en && right && en.getAttribute('type') !== 'start' && /2/.test(en.getAttribute('number') || '')) bar.end.closed = true;   // Ende der 2. Klammer
          if (en && en.getAttribute('type') === 'start') {
            const v = (en.getAttribute('number') || '').split(/[,\s]+/).filter(Boolean).map(Number);
            if (v.length === 1 && (v[0] === 1 || v[0] === 2)) bar.start.volta = v[0];
            else note('Klammern gibt es nur für die 1. und 2. Wiederholung.', nr);
          }
          const style = text(el, 'bar-style');
          if (style === 'light-light') side.double = true;
          break;
        }
        case 'note': {
          if (kid(el, 'grace')) { if (voiceOf(el) === choice.voice && staffOf(el) === choice.staff) note('Vorschläge (kleine Noten) fallen weg.', nr); break; }
          const len = units(el);
          const mine = voiceOf(el) === choice.voice && staffOf(el) === choice.staff && !kid(el, 'cue');
          const p = pitchOf(el, 0);
          if (kid(el, 'chord')) {   // Mehrklang: der oberste Ton zählt
            if (mine && lastNote && p) { note('Mehrklänge: Übernommen ist nur der oberste Ton.', nr); if (p.m > lastNote.m) { lastNote.m = p.m; lastNote.alter = p.alter; lastNote.tie = tieStart(el); } }
            break;
          }
          if (mine) {
            const tm = kid(el, 'time-modification');
            lastNote = { at: pos, len, m: p ? p.m : null, alter: p ? p.alter : 0, tie: tieStart(el),
              ...marksOf(el), tri: !!tm && num(tm, 'actual-notes') === 3 && num(tm, 'normal-notes') === 2 };
            if (kid(el, 'unpitched')) note('Schlagzeug-Noten ohne Tonhöhe stehen als Pausen da.', nr);
            if (len > 0) { bar.items.push(lastNote); events++; }
          }
          pos += len;
          bar.len = Math.max(bar.len, pos);
          break;
        }
        default:
      }
    });
    // Lücken (die Stimme pausiert, während andere spielen) mit Pausen füllen
    const full = [];
    let at = 0;
    bar.items.sort((a, b) => a.at - b.at).forEach((x) => {
      if (x.at > at + 0.01) full.push({ at, len: x.at - at, m: null });
      if (x.at < at - 0.01) { note('Überlappende Töne sind gekürzt.', nr); x.len -= at - x.at; x.at = at; if (x.len <= 0.01) return; }
      full.push(x); at = x.at + x.len;
    });
    if (bar.len > at + 0.01) full.push({ at, len: bar.len - at, m: null });
    bar.items = full;
    chords.forEach((c) => {
      const x = full.find((y) => Math.abs(y.at - c.at) < 0.02);
      if (x) x.ch = c.name; else note('Akkorde, die mitten in einem Ton wechseln, fehlen.', nr);
    });
    const sound = full.filter((y) => y.m != null);
    loud.forEach(({ at: t, ...mark }) => {
      // Anfang: erster Ton ab der Stelle; Ende der Gabel: letzter Ton davor (notfalls im Takt vorher)
      const prev = bars.length ? bars[bars.length - 1].items.filter((y) => y.m != null).pop() : null;
      const x = mark.hpEnd ? sound.filter((y) => y.at < t - 0.02).pop() || prev : sound.find((y) => y.at >= t - 0.02) || sound[sound.length - 1];
      if (x) Object.assign(x, mark);
    });
    bars.push(bar);
  });
  if (!events) throw new Error('In dieser Stimme stehen keine Noten.');

  // Taktart
  let useMeter = meter || '4/4';
  if (!METERS.includes(useMeter)) {
    const [n, d] = useMeter.split('/').map(Number);
    const fit = METERS.find((m) => barLength(m) === (n * 16) / d);
    note(fit ? `Die Taktart ${useMeter} ist als ${fit} übernommen.` : `Die Taktart ${useMeter} kennt Notenfink nicht. Das Stück steht im 4/4-Takt und passt nicht zu den Taktstrichen.`);
    useMeter = fit || '4/4';
  }
  if (!key) key = keyFor(0, '');
  if (!key.exact) note(`So viele Vorzeichen kennt Notenfink nicht. Das Stück steht in ${keyById(key.id).name}, die übrigen Vorzeichen stehen an den Noten.`);

  // Taktende ohne Takt: Notenprogramme teilen einen Takt manchmal (Wiederholung mitten im Takt)
  const full = barLength(useMeter) * 3;
  const notes = [];
  let pickup = 0;
  const startBar = bars[0].len < full - 0.01 && bars.length > 1 ? bars[0] : null;
  if (startBar) {
    const want = pickupChoices(useMeter).map((c) => c.d).filter((d) => d && d * 3 >= startBar.len - 0.01)[0];
    const goal = (want || barLength(useMeter)) * 3;
    if (goal > startBar.len + 0.01) startBar.items.unshift({ at: 0, len: goal - startBar.len, m: null });
    pickup = want || 0;
  }

  // Längen: [d, tri] oder gerundet
  const push = (x, bar) => {
    const base = { m: x.m == null ? null : x.m - 12 * octShift };
    if (x.m != null && x.alter) {
      const sp = x.alter > 0 ? 'sharp' : 'flat';
      const want = Math.abs(x.alter) === 1 ? sp : null;
      if (want) {
        const a = spell(base.m, key.id).a, b = spell(base.m, key.id, want).a;
        if (a !== b) base.sp = want;
      }
    }
    if (x.ch) base.ch = x.ch;
    Object.assign(base, cleanDyn(x), cleanArt(x), cleanLy(x));
    const tri = x.len / 2, plain = x.len / 3;
    const whole = (v) => Math.abs(v - Math.round(v)) < 0.01;
    if (x.tri && whole(tri) && [1, 2, 4, 8].includes(Math.round(tri))) notes.push({ ...base, d: Math.round(tri), tri: true, ...(x.tie ? { tie: true } : {}) });
    else if (whole(plain) && plain > 0.5) {
      let left = Math.round(plain), first = true;
      while (left > 0) {   // sehr lange Töne (mehrtaktige Taktarten) in Teilen von höchstens 24
        const d = Math.min(24, left);
        const n = { ...base, d };
        if (!first) ['ch', 'dyn', 'hp', 'hpEnd', 'art', 'ly'].forEach((k) => delete n[k]);
        if (n.m !== null && (left > d || x.tie)) n.tie = true;
        notes.push(n); left -= d; first = false;
      }
    } else {
      const d = Math.max(1, Math.min(24, Math.round(plain)));
      notes.push({ ...base, d, ...(x.tie ? { tie: true } : {}) });
      note('Sehr kurze Noten (32tel) oder besondere Teilungen sind auf Sechzehntel gerundet. Diese Takte bitte im Editor ansehen.', bar.nr);
    }
  };
  bars.forEach((bar, i) => {
    const next = bars[i + 1];
    if (i === 0 && (bar.start.rep || bar.start.segno || bar.start.coda)) {
      notes.push({ bar: true, ...(bar.start.rep ? { kind: '|:' } : {}), ...(bar.start.segno ? { segno: true } : {}), ...(bar.start.coda ? { coda: true } : {}) });
    }
    bar.items.forEach((x) => push(x, bar));
    const b = { bar: true };
    const open = !!next && next.start.rep, close = bar.end.rep;
    if (open && close) b.kind = ':|:'; else if (open) b.kind = '|:'; else if (close) b.kind = ':|';
    else if (next && (bar.end.double || next.start.double || bar.end.closed)) b.kind = '||';
    if (next && next.start.volta) b.volta = next.start.volta;
    if (next && next.start.segno) b.segno = true;
    if (next && next.start.coda) b.coda = true;
    if (bar.end.toCoda) b.toCoda = true;
    if (bar.end.fine) b.fine = true;
    if (bar.end.back) {
      const coda = /coda/i.test(bar.end.words || '') || (!/fine/i.test(bar.end.words || '') && bars.some((y) => y.end.toCoda));
      const fine = /fine/i.test(bar.end.words || '') || bars.some((y) => y.end.fine);
      if (coda || fine) { b.jump = `D.${bar.end.back}.al${coda ? 'coda' : 'fine'}`; if (!b.kind) b.kind = next ? '||' : '|]'; }
      else note(`„${bar.end.back === 'S' ? 'D.S.' : 'D.C.'}“ ohne „al Fine“ oder „al Coda“ kennt Notenfink nicht – es fehlt.`, bar.nr);
    }
    if (next || Object.keys(b).length > 1) notes.push(b);
  });
  // Haltebogen nur, wenn danach wirklich derselbe Ton kommt
  const real = notes.filter((n) => !n.bar);
  real.forEach((n, i) => { if (n.tie && !(real[i + 1] && real[i + 1].m === n.m)) delete n.tie; });
  // Erste und letzte Pausen-Takte bleiben, damit die Taktzahlen zum Heft passen
  if (notes.length > MAX_NOTES) throw new Error('Dieses Stück ist zu lang für Notenfink.');

  const piece = { title: scoreTitle(doc) || 'Importiertes Stück', meter: useMeter, key: key.id,
    qpm: Math.round(Math.min(200, Math.max(30, qpm || 80))), pickup, notes };
  if (clef === 'bass') piece.clef = 'bass';
  return { piece, transpose, qpmFromFile: qpm > 0,
    warnings: (doc.importNotes || []).concat([...warn.entries()].map(([t, s]) => { const list = [...s]; return list.length ? `${t} (Takt ${list.slice(0, 6).join(', ')}${list.length > 6 ? ' …' : ''})` : t; })) };
}
// Artikulation und Liedtext (erste Strophe) einer Note (seit 0.109.0)
const ART_TAGS = { staccato: 'stacc', staccatissimo: 'stacc', tenuto: 'tenuto', accent: 'accent', 'strong-accent': 'marcato', 'breath-mark': 'breath' };
function marksOf(el) {
  const art = [], out = {};
  kids(el, 'notations').forEach((n) => {
    kids(n, 'articulations').forEach((a) => Array.from(a.children).forEach((c) => {
      if (c.localName === 'detached-legato') art.push('stacc', 'tenuto'); else if (ART_TAGS[c.localName]) art.push(ART_TAGS[c.localName]);
    }));
    if (kid(n, 'fermata')) art.push('fermata');
  });
  if (art.length) out.art = art;
  const ly = kids(el, 'lyric'), one = ly.find((x) => x.getAttribute('number') === '1') || ly[0];
  const word = one && kids(one, 'text').map((t) => t.textContent).join('~').trim();
  if (word) out.ly = word.replace(/-+$/, '') + (/^(begin|middle)$/.test(text(one, 'syllabic')) ? '-' : '');
  return out;
}
function tieStart(el) { return kids(el, 'tie').some((t) => t.getAttribute('type') === 'start'); }

// ---------- Für das eigene Instrument umschreiben ----------
/**
 * So umschreiben, dass es auf dem Instrument klingt wie in der Datei (bis auf die Oktave).
 * to = { clef: 'treble' | 'bass', transpose } – transpose des Ziels: notiert → klingend (Bassschlüssel-Stücke: 0)
 * → { piece, fits, same (nichts zu tun), off (Halbtöne daneben, weil es die genaue Tonart in Notenfink nicht gibt) }
 */
export function adaptPiece(piece, fileTranspose, to) {
  const from = piece.clef === 'bass' ? 'bass' : 'treble';
  const up = mod(fileTranspose - to.transpose, 12);
  if (from === to.clef && up === 0) return { piece, fits: true, same: true, off: 0 };
  const minor = /m$/.test(piece.key);
  const tonic = mod(STEP_PC[piece.key[0]] + (piece.key[1] === 'b' ? -1 : 0) + up, 12);
  const choices = PIECE_KEYS.filter((k) => /m$/.test(k.id) === minor);
  const pc = (id) => mod(STEP_PC[id[0]] + (id[1] === 'b' ? -1 : 0), 12);
  const off = [0, -1, 1, -2, 2].find((o) => choices.some((k) => pc(k.id) === mod(tonic + o, 12)));
  const target = choices.find((k) => pc(k.id) === mod(tonic + off, 12));
  let best = null;
  for (const octave of [0, 1, -1, 2, -2]) {
    const r = transposePiece(piece, { key: target.id, clef: to.clef, octave });
    if (!best) best = r;
    if (r.fits) { best = r; break; }
  }
  const { instrument, ...rest } = best.piece;
  return { piece: rest, fits: best.fits, same: false, off };
}
