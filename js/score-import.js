// Import aus MIDI, Gitarren-TAB (Text) und Guitar Pro (seit 0.103.0, Plan docs/plan-noten-import.md).
// Jedes Format wird in einen gemeinsamen Zwischenstand gelesen und daraus eine MusicXML-Partitur gebaut; Stimmen-Auswahl,
// Vereinfachungen und Hinweise macht danach js/musicxml.js wie bei Dateien aus Notenprogrammen. Alles auf dem Gerät.
//
// Zwischenstand: { title, qpm, notes: [Hinweise], tracks: [{ name, bass (Bassschlüssel), tr (klingend − geschrieben), bars:
//   [{ num, den, fifths, minor, open, close (Anzahl), volta, voices: [[{ len, ms: [klingend MIDI], tri, tie, ch, grace? }]] }] }] }
// Längen in 48teln einer Ganzen: Viertel 12, Sechzehntel 3, Achteltriole 4.

import { parseChord } from './chords.js';

const MAX_BARS = 2000, MAX_EVENTS = 200000;
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const MIXED = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const mod = (x, n) => ((x % n) + n) % n;

// ---------- Zwischenstand → MusicXML ----------
const KINDS = { '': 'major', m: 'minor', 7: 'dominant', maj7: 'major-seventh', m7: 'minor-seventh', dim: 'diminished', aug: 'augmented', dim7: 'diminished-seventh',
  m7b5: 'half-diminished', 6: 'major-sixth', m6: 'minor-sixth', 9: 'dominant-ninth', sus2: 'suspended-second', sus4: 'suspended-fourth', 5: 'power' };
function harmonyXml(name) {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(String(name || '').trim());
  if (!m || !parseChord(name) || !(m[3] in KINDS)) return '';
  const alt = (tag, a) => (a ? `<${tag}-alter>${a === '#' ? 1 : -1}</${tag}-alter>` : '');
  return `<harmony><root><root-step>${m[1]}</root-step>${alt('root', m[2])}</root><kind>${KINDS[m[3]]}</kind>${m[4] ? `<bass><bass-step>${m[4]}</bass-step>${alt('bass', m[5])}</bass>` : ''}</harmony>`;
}
const DIV = 40, per = (len) => Math.round((len * DIV) / 12 * 1000) / 1000;
function noteXml(x, voice, tr, fifths) {
  const table = fifths > 0 ? SHARP : fifths < 0 ? FLAT : MIXED, ms = [...new Set(x.ms || [])].sort((a, b) => b - a);
  const tail = `<duration>${per(x.len)}</duration>${x.tie ? '<tie type="start"/>' : ''}<voice>${voice}</voice>${x.tri ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : ''}`;
  if (!ms.length) return `<note><rest/>${tail}</note>`;
  return ms.map((m, i) => {
    const w = m - tr, n = table[mod(w, 12)];
    return `<note>${x.grace ? '<grace/>' : ''}${i ? '<chord/>' : ''}<pitch><step>${n[0]}</step>${n[1] ? `<alter>${n[1] === '#' ? 1 : -1}</alter>` : ''}<octave>${Math.floor(w / 12) - 1}</octave></pitch>${x.grace ? `<voice>${voice}</voice>` : tail}</note>`;
  }).join('');
}
/** Zwischenstand → MusicXML-Dokument für listVoices()/readVoice(); doc.importNotes = Hinweise des Imports */
export function scoreDoc(score) {
  const tracks = score.tracks.filter((t) => t.bars.length);
  if (!tracks.length) throw new Error('In dieser Datei stehen keine Noten mit Tonhöhe.');
  const part = (t, pi) => {
    let meter = '', key = '';
    return `<part id="P${pi}">${t.bars.slice(0, MAX_BARS).map((b, i) => {
      const m = `${b.num}/${b.den}`, k = `${b.fifths || 0}${b.minor ? 'm' : ''}`;
      let attr = i ? '' : `<divisions>${DIV}</divisions>`;
      if (k !== key) { attr += `<key><fifths>${b.fifths || 0}</fifths><mode>${b.minor ? 'minor' : 'major'}</mode></key>`; key = k; }
      if (m !== meter) { attr += `<time><beats>${b.num}</beats><beat-type>${b.den}</beat-type></time>`; meter = m; }
      if (!i) attr += `<clef><sign>${t.bass ? 'F' : 'G'}</sign><line>${t.bass ? 4 : 2}</line></clef>${t.tr ? `<transpose><chromatic>${t.tr % 12}</chromatic><octave-change>${Math.trunc(t.tr / 12)}</octave-change></transpose>` : ''}`;
      const left = b.open || b.volta ? `<barline location="left">${b.volta ? `<ending number="${b.volta}" type="start"/>` : ''}${b.open ? '<repeat direction="forward"/>' : ''}</barline>` : '';
      const right = b.close ? `<barline location="right"><repeat direction="backward" times="${b.close}"/></barline>` : '';
      let out = '';
      b.voices.forEach((v, vi) => {
        if (vi && !v.some((x) => x.ms && x.ms.length)) return;
        if (vi) out += `<backup><duration>${per(b.voices[0].reduce((a, x) => a + (x.grace ? 0 : x.len), 0))}</duration></backup>`;
        out += v.map((x) => (x.ch ? harmonyXml(x.ch) : '') + noteXml(x, vi + 1, t.tr || 0, b.fifths || 0)).join('');
      });
      return `<measure number="${i + 1}">${attr ? `<attributes>${attr}</attributes>` : ''}${left}${!i && !pi && score.qpm ? `<sound tempo="${score.qpm}"/>` : ''}${out}${right}</measure>`;
    }).join('')}</part>`;
  };
  // Das Tempo steht in jeder Stimme, weil immer nur eine gelesen wird
  const xml = `<score-partwise><work><work-title>${esc(score.title || '')}</work-title></work><part-list>${tracks.map((t, i) => `<score-part id="P${i}"><part-name>${esc(t.name || `Spur ${i + 1}`)}</part-name></score-part>`).join('')}</part-list>${
    tracks.map((t, i) => part(t, i).replace('<measure number="1">', `<measure number="1">${i && score.qpm ? `<sound tempo="${score.qpm}"/>` : ''}`)).join('')}</score-partwise>`;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Diese Datei lässt sich nicht lesen.');
  doc.importNotes = score.notes || [];
  return doc;
}

// ---------- Freie Zeitpunkte → Takte ----------
const PLAIN = [16, 12, 8, 6, 4, 3, 2, 1];
// Sechzehntel ab Stelle at so aufteilen, dass man die Schläge noch sieht
function splitPlain(at, len, beat) {
  const out = [];
  while (len > 0) {
    const off = at % beat;
    let d = off && len > beat - off && !(beat === 4 && off === 2 && len === 4) ? beat - off : PLAIN.find((x) => x <= len && (beat !== 6 || x !== 16));
    if (!PLAIN.includes(d)) d = PLAIN.find((x) => x < d);
    out.push(d); at += d; len -= d;
  }
  return out;
}
/**
 * list = [{ at, end, ms }] einstimmig, sortiert, in 48teln; meters = [{ at, num, den, fifths, minor }]; tri = Menge der Viertel mit Triolen
 * → bars für den Zwischenstand
 */
export function toBars(list, meters, tri = new Set()) {
  const total = Math.max(1, ...list.map((x) => x.end)), bars = [];
  let at = 0, mi = 0;
  while (at < total - 0.01 && bars.length < MAX_BARS) {
    while (mi + 1 < meters.length && meters[mi + 1].at <= at + 0.01) mi++;
    const m = meters[mi], len = Math.max(3, (48 * m.num) / m.den);
    bars.push({ from: at, to: at + len, num: m.num, den: m.den, fifths: m.fifths || 0, minor: !!m.minor, voices: [[]] });
    at += len;
  }
  // lückenlos machen
  const segs = [];
  let pos = 0;
  list.forEach((x) => { if (x.at > pos) segs.push({ at: pos, end: x.at, ms: [] }); segs.push(x); pos = x.end; });
  if (pos < at) segs.push({ at: pos, end: at, ms: [] });
  let si = 0;
  bars.forEach((b) => {
    const out = b.voices[0], beat = b.den === 8 && b.num % 3 === 0 ? 6 : 4;
    while (si < segs.length && segs[si].end <= b.from) si++;
    for (let i = si; i < segs.length && segs[i].at < b.to; i++) {
      const s = segs[i], to = Math.min(s.end, b.to);
      let p = Math.max(s.at, b.from);
      while (p < to - 0.01) {
        const rel = p - b.from, q = Math.floor(rel / 12);
        let end;
        if (tri.has((b.from + q * 12) / 12)) {
          end = Math.min(to, b.from + (q + 1) * 12);
          const whole = end - p === 12;
          out.push({ len: end - p, ms: s.ms, tri: !whole, more: end < s.end - 0.01, ch: p === s.at ? s.ch : undefined });
        } else {
          end = to;
          for (let k = q + 1; b.from + k * 12 < to; k++) if (tri.has((b.from + k * 12) / 12)) { end = b.from + k * 12; break; }
          let a = Math.round(rel / 3);
          splitPlain(a, Math.round((end - p) / 3), beat).forEach((d) => { out.push({ len: d * 3, ms: s.ms, more: b.from + (a + d) * 3 < s.end - 0.01, ch: b.from + a * 3 === s.at ? s.ch : undefined }); a += d; });
        }
        p = end;
      }
    }
    out.forEach((x) => { x.tie = x.more && x.ms.length > 0; });
  });
  return bars;
}
/** Tonart mit den wenigsten Vorzeichen außerhalb der Leiter (Dur), counts = Häufigkeit je Tonname */
export function guessFifths(counts) {
  let best = 0, score = -1;
  [0, 1, -1, 2, -2, 3, -3, -4].forEach((f) => {
    const s = MAJOR.reduce((a, x) => a + counts[mod(x + f * 7, 12)], 0);
    if (s > score + 1e-9) { score = s; best = f; }
  });
  return best;
}
const countsOf = (ms) => { const c = new Array(12).fill(0); ms.forEach((m) => { c[mod(m, 12)]++; }); return c; };

// ---------- MIDI ----------
export function readMidi(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), broken = () => new Error('Diese MIDI-Datei ist beschädigt.');
  const text = (a, n) => new TextDecoder().decode(bytes.subarray(a, a + n)).replace(/\ufffd/g, '').trim();
  if (bytes.length < 22) throw broken();
  const division = v.getUint16(12);
  if (division & 0x8000 || !division) throw new Error('Diese MIDI-Datei zählt in Filmbildern statt in Schlägen. Daraus lassen sich keine Noten machen.');
  const unit = (t) => (t * 12) / division;   // Ticks → 48tel
  const meters = [], keys = [], chans = new Map();
  let qpm = 0, title = '', at = 8 + v.getUint32(4), count = 0, tracks = 0;
  while (at + 8 <= bytes.length) {
    const id = text(at, 4), size = v.getUint32(at + 4), end = Math.min(bytes.length, at + 8 + size);
    let p = at + 8;
    at = end;
    if (id !== 'MTrk') continue;
    const no = tracks++;
    let t = 0, status = 0, name = '';
    const open = new Map();
    const vlq = () => { let x = 0; for (let i = 0; i < 4; i++) { const b = bytes[p++]; x = x * 128 + (b & 127); if (!(b & 128)) return x; } throw broken(); };
    while (p < end) {
      t += vlq();
      if (++count > MAX_EVENTS) throw new Error('Die Datei ist zu groß.');
      if (bytes[p] & 0x80) status = bytes[p++]; else if (!(status & 0x80) || status >= 0xf0) throw broken();
      if (status === 0xff) {
        const type = bytes[p++], n = vlq();
        if (type === 0x2f) break;
        if (type === 3) { name = text(p, n); if (!no && !title) title = name; }
        if (type === 0x51 && !qpm && n === 3) qpm = 6e7 / ((bytes[p] << 16) | (bytes[p + 1] << 8) | bytes[p + 2]);
        if (type === 0x58 && n >= 2 && bytes[p] && bytes[p + 1] <= 5) meters.push({ at: unit(t), num: bytes[p], den: 2 ** bytes[p + 1] });
        if (type === 0x59 && n >= 2) keys.push({ at: unit(t), fifths: v.getInt8(p), minor: bytes[p + 1] === 1 });
        p += n;
      } else if (status === 0xf0 || status === 0xf7) p += vlq();
      else {
        const kind = status >> 4, ch = status & 15, a = bytes[p], b = kind === 12 || kind === 13 ? 0 : bytes[p + 1];
        p += kind === 12 || kind === 13 ? 1 : 2;
        if (ch === 9) continue;   // Schlagzeug
        const id2 = `${no}|${ch}`;
        if (kind === 9 && b > 0) {
          if (!chans.has(id2)) chans.set(id2, { no, ch, name: () => name, list: [] });
          const x = { on: unit(t), off: null, m: a };
          const k = ch * 128 + a;
          if (open.has(k)) open.get(k).off = x.on;
          open.set(k, x);
          chans.get(id2).list.push(x);
        } else if (kind === 8 || kind === 9) { const k = ch * 128 + a, x = open.get(k); if (x) { x.off = unit(t); open.delete(k); } }
      }
    }
    open.forEach((x) => { x.off = unit(t); });
  }
  if (!chans.size) throw new Error('In dieser MIDI-Datei stehen keine Noten mit Tonhöhe.');
  if (!meters.length || meters[0].at > 0) meters.unshift({ at: 0, num: 4, den: 4 });
  meters.sort((a, b) => a.at - b.at);
  const all = [...chans.values()], notes = ['MIDI speichert nur, wann welche Taste klingt. Notenlängen und Pausen sind deshalb gerundet. Bitte einmal anhören.'];
  let fifths = 0, minor = false;
  if (keys.length) ({ fifths, minor } = keys.sort((a, b) => a.at - b.at)[0]);
  else { fifths = guessFifths(countsOf(all.flatMap((c) => c.list.map((x) => x.m)))); notes.push('In der Datei steht keine Tonart. Sie ist aus den Tönen geschätzt.'); }
  const many = (no) => all.filter((c) => c.no === no).length > 1;
  const out = all.map((c, i) => {
    const { list, tri } = melodyOf(c.list), ms = list.flatMap((x) => x.ms), mid = ms.reduce((a, x) => a + x, 0) / ms.length;
    const named = c.name() && !(all.length > 1 && c.name() === title && c.no === 0) ? c.name() : `Spur ${i + 1}`;
    return { name: named + (many(c.no) ? ` (Kanal ${c.ch + 1})` : ''), bass: mid < 55, tr: 0, bars: toBars(list, meters.map((m) => ({ ...m, fifths, minor })), tri) };
  });
  return { title, qpm: Math.round(qpm) || 120, tracks: out, notes };   // ohne Angabe gilt bei MIDI 120
}
/** Töne eines Kanals → einstimmige Linie (oberster Ton) auf dem Notenraster: { list: [{ at, end, ms }], tri } */
function melodyOf(raw) {
  const src = raw.filter((x) => x.off > x.on).sort((a, b) => a.on - b.on || b.m - a.m);
  // Triolen erkennen: je Viertel, was besser passt
  const beats = new Map();
  src.forEach((x) => { const q = Math.floor((x.on + 1) / 12); if (!beats.has(q)) beats.set(q, []); beats.get(q).push(x.on - q * 12); });
  const tri = new Set(), dist = (o, g) => Math.abs(o - Math.round(o / g) * g);
  beats.forEach((all, q) => {
    const o = all.filter((x) => x > 1.5 && x < 10.8);   // Töne auf dem Schlag sagen nichts aus
    const a = o.reduce((s, x) => s + dist(x, 3), 0), b = o.reduce((s, x) => s + dist(x, 4), 0);
    if (b < a * (o.length > 1 ? 0.9 : 0.5)) tri.add(q);
  });
  const snap = (t) => { const q = Math.floor((t + 1) / 12), g = tri.has(q) ? 4 : 3; return q * 12 + Math.round((t - q * 12) / g) * g; };
  const list = [];
  let high = [];   // Töne, die gerade noch klingen
  src.forEach((x) => {
    high = high.filter((y) => y.off - Math.min(1.5, (y.off - y.on) * 0.15) > x.on);
    const covered = high.some((y) => y.m > x.m && x.on - y.on > 1);   // darunter liegende Begleitung
    high.push(x);
    if (covered) return;
    const at = snap(x.on), last = list[list.length - 1];
    if (last && last.at === at) { if (!last.ms.includes(x.m)) last.ms.push(x.m); last.off = Math.max(last.off, x.off); return; }
    if (last && last.at > at) return;
    list.push({ at, off: x.off, on: x.on, ms: [x.m] });
  });
  list.forEach((x, i) => {
    const next = list[i + 1] ? list[i + 1].at : Infinity, q = Math.floor(x.at / 12), g = tri.has(q) ? 4 : 3;
    const end = Math.max(x.at + g, snap(x.off));
    // Gespielte Töne sind etwas kürzer als geschrieben: kleine Lücken schließen
    if (next < Infinity && (end >= next || x.off - x.on >= (next - x.at) * 0.6 || next - end < 1)) x.end = next;
    else if (next === Infinity) { const long = x.off - x.on; x.end = x.at + Math.max(g, [6, 12, 18, 24, 36, 48].find((d) => long <= d * 1.05 && long >= d * 0.7) || end - x.at); } else x.end = end;
  });
  return { list: list.filter((x) => x.end > x.at).map(({ at, end, ms }) => ({ at, end, ms })), tri };
}

// ---------- TAB als Text ----------
const TAB_LINE = /^\s*([A-Ha-h][#b♯♭]?)?\s*[|:‖]?[-–—\d|hHpPbBrRsStTvVxX/\\~()<>.=*^ ‖:]*$/;
const isTab = (l) => TAB_LINE.test(l) && (l.match(/[-–—]/g) || []).length >= 4 && /[-–—]{2}/.test(l);
const TUNE = { 4: [43, 38, 33, 28], 5: [43, 38, 33, 28, 23], 6: [64, 59, 55, 50, 45, 40], 7: [64, 59, 55, 50, 45, 40, 35] };
const NAME_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
export const looksLikeTab = (text) => String(text).split(/\r?\n/).filter(isTab).length >= 4;
/** Text mit TAB-Zeilen → Zwischenstand. meter = '4/4' …; Längen sind aus den Abständen geschätzt */
export function readTab(text, meter = '4/4') {
  const rows = String(text).slice(0, 400000).replace(/\t/g, '    ').split(/\r?\n/), blocks = [];
  let cur = [], title = '';
  const close = () => { if (TUNE[cur.length]) blocks.push(cur); cur = []; };
  rows.forEach((l) => {
    if (isTab(l)) { cur.push(l); if (cur.length === 7) close(); return; }
    close();
    if (!title && !blocks.length && l.trim() && l.length < 60 && !/capo|kapo|tuning|stimmung|tempo|bpm|https?:/i.test(l)) title = l.replace(/^(title|titel|song)\s*:\s*/i, '').trim();
  });
  close();
  if (!blocks.length) throw new Error('Darin steht keine Tabulatur. Gebraucht werden sechs Zeilen untereinander (beim Bass vier) mit Strichen und Bundzahlen.');
  const strings = blocks[0].length, notes = ['In einer TAB stehen keine Notenlängen. Sie sind aus den Abständen der Zahlen geschätzt. Bitte anhören und im Editor verbessern.'];
  const [num, den] = meter.split('/').map(Number), slots = (16 * num) / den;
  const list = [], capo = /(?:capo|kapo\w*)\D{0,12}(\d{1,2})/i.exec(text), cap = capo ? Math.min(12, Number(capo[1])) : 0;
  let bar = 0, x0 = null;
  blocks.filter((b) => b.length === strings).forEach((b) => {
    const open = b.map((l, i) => {
      const n = /^\s*([A-Ha-h])([#b♯♭]?)/.exec(l), base = TUNE[strings][i];
      if (!n) return base;
      const pc = mod(NAME_PC[n[1].toUpperCase()] + (/[#♯]/.test(n[2]) ? 1 : n[2] ? -1 : 0), 12), d = mod(pc - base + 6, 12) - 6;
      return base + d;
    });
    const cut = b.map((l) => l.replace(/^(\s*)([A-Ha-h][#b♯♭]?)/, (a, s, n) => s + ' '.repeat(n.length))), width = Math.max(...cut.map((l) => l.trimEnd().length));
    const lines = cut.map((l) => l.trimEnd().padEnd(width, ' '));
    const isBarCol = (c) => lines.filter((l) => /[|‖]/.test(l[c])).length >= strings / 2;
    const first = Math.min(...lines.map((l) => { const k = l.search(/[-–—]/); return k < 0 ? 0 : k; }));
    const spans = [];
    let from = first;
    for (let c = first; c <= width; c++) if (c === width || isBarCol(c)) { if (c - from >= 3 && lines.some((l) => /[-–—]{2}/.test(l.slice(from, c)))) spans.push([from, c]); from = c + 1; }
    const inner = spans.length > 1 || [...Array(Math.max(0, width - 3 - first)).keys()].some((c) => isBarCol(first + 1 + c));
    const parts = inner ? spans : spans.flatMap(([a, z]) => Array.from({ length: Math.ceil((z - a) / 16) }, (_, k) => [a + k * 16, Math.min(z, a + k * 16 + 16)]));
    parts.forEach(([a, z]) => {
      const found = new Map();
      lines.forEach((l, s) => {
        for (const m of l.slice(a, z).matchAll(/\d+/g)) {
          const digits = m[0].length > 2 || Number(m[0]) > 24 ? [...m[0]].map((d, k) => [m.index + k, Number(d)]) : [[m.index, Number(m[0])]];
          digits.forEach(([c, fret]) => { if (!found.has(c)) found.set(c, []); found.get(c).push(open[s] + fret + cap); });
        }
      });
      const cols = [...found.keys()].sort((p, q) => p - q);
      if (cols.length) {
        const lead = cols[0] <= 2 ? cols[0] : 1, w = Math.max(1, z - a - lead - (cols[0] <= 2 && (z - a - lead) % 2 ? (lead ? 0 : 1) : 0));
        // Raster: das gröbste, auf dem alle Zahlen einen eigenen Platz haben
        let grid = null;
        for (const n of [slots / 2, slots]) {
          const at = cols.map((c) => Math.min(n - 1, Math.round(((c - lead) / w) * n)));
          if (at.every((x, i) => !i || x > at[i - 1]) && (n === slots || cols.every((c, i) => Math.abs(((c - lead) / w) * n - at[i]) < 0.3))) { grid = at.map((x) => (x * slots) / n); break; }
        }
        if (!grid) { grid = cols.map((c, i) => Math.round((i * slots) / cols.length)); }
        grid.forEach((g, i) => { if (!list.length || list[list.length - 1].at < bar * slots * 3 + g * 3) list.push({ at: (bar * slots + g) * 3, ms: found.get(cols[i]) }); else list[list.length - 1].ms.push(...found.get(cols[i])); });
      }
      bar++;
      if (x0 === null) x0 = a;
    });
  });
  if (!list.length) throw new Error('In dieser Tabulatur stehen keine Bundzahlen.');
  list.forEach((x, i) => { x.end = i + 1 < list.length ? list[i + 1].at : bar * slots * 3; });
  const bass = strings < 6, fifths = guessFifths(countsOf(list.flatMap((x) => x.ms)));
  if (cap) notes.push(`Mit Kapodaster im ${cap}. Bund gerechnet: Die Noten stehen so, wie sie klingen.`);
  return { title, qpm: 0, notes, tracks: [{ name: bass ? 'Bass' : 'Gitarre', bass, tr: -12, bars: toBars(list, [{ at: 0, num, den, fifths }]) }] };
}

// ---------- Guitar Pro 6 bis 8: Partitur als XML (score.gpif) ----------
const kids = (el, n) => Array.from(el ? el.children : []).filter((c) => c.localName === n);
const kid = (el, n) => kids(el, n)[0] || null;
const txt = (el, n) => { const k = kid(el, n); return k ? k.textContent.trim() : ''; };
const ids = (s) => s.split(/\s+/).filter(Boolean);
const VALUES = { Long: 192, DoubleWhole: 96, Whole: 48, Half: 24, Quarter: 12, Eighth: 6, '16th': 3, '32nd': 1.5, '64th': 0.75, '128th': 0.375, '256th': 0.1875 };
const dotted = (len, n) => (n === 1 ? len * 1.5 : n >= 2 ? len * 1.75 : len);
export function readGpif(doc) {
  const top = doc.documentElement, map = (list, item) => new Map(kids(kid(top, list), item).map((x) => [x.getAttribute('id'), x]));
  const bars = map('Bars', 'Bar'), voices = map('Voices', 'Voice'), beats = map('Beats', 'Beat'), notes = map('Notes', 'Note'), rhythms = map('Rhythms', 'Rhythm');
  const masters = kids(kid(top, 'MasterBars'), 'MasterBar').slice(0, MAX_BARS);
  const prop = (el, n) => kids(kid(el, 'Properties'), 'Property').find((x) => x.getAttribute('name') === n);
  let col = 0;
  const staves = [];
  kids(kid(top, 'Tracks'), 'Track').forEach((t) => {
    const own = kids(kid(t, 'Staves'), 'Staff'), list = own.length ? own : [t];
    const drum = /drum|percussion/i.test(txt(kid(t, 'InstrumentSet'), 'Type')) || kid(t, 'GeneralMidi') && kid(t, 'GeneralMidi').getAttribute('table') === 'Percussion';
    const chords = new Map();
    Array.from(t.getElementsByTagName('Item')).forEach((x) => { if (x.hasAttribute('name')) chords.set(x.getAttribute('id'), x.getAttribute('name')); });
    list.forEach((s, i) => {
      const tune = prop(s, 'Tuning') || prop(t, 'Tuning'), cap = prop(s, 'CapoFret') || prop(t, 'CapoFret');
      const open = tune ? ids(txt(tune, 'Pitches')).map(Number) : [];
      staves.push({ col: col++, drum, open, capo: cap ? Number(txt(cap, 'Fret')) || 0 : 0, chords, name: (txt(t, 'Name') || 'Spur') + (list.length > 1 ? (i ? ' (untere Zeile)' : ' (obere Zeile)') : '') });
    });
  });
  const pitch = (n, s) => {
    const midi = prop(n, 'Midi'), str = prop(n, 'String'), fret = prop(n, 'Fret');
    if (str && fret && s.open.length) return s.open[Number(txt(str, 'String'))] + Number(txt(fret, 'Fret')) + s.capo;
    if (midi) return Number(txt(midi, 'Number'));
    const tone = prop(n, 'Tone'), oct = prop(n, 'Octave');
    return tone && oct ? MAJOR[Number(txt(tone, 'Step'))] + 12 * Number(txt(oct, 'Number')) : NaN;
  };
  const beatOf = (b, s) => {
    const ref = kid(b, 'Rhythm'), r = ref && rhythms.get(ref.getAttribute('ref'));
    if (!r) return null;
    const dot = kid(r, 'AugmentationDot'), tu = kid(r, 'PrimaryTuplet');
    let len = dotted(VALUES[txt(r, 'NoteValue')] || 12, dot ? Number(dot.getAttribute('count')) || 1 : 0), tri = false;
    if (tu) {
      const a = Number(tu.getAttribute('num') || txt(tu, 'Num')), c = Number(tu.getAttribute('den') || txt(tu, 'Den'));
      if (a > 0 && c > 0) { len = (len * c) / a; tri = a * 2 === c * 3; }
    }
    const list = ids(txt(b, 'Notes')).map((x) => notes.get(x)).filter(Boolean);
    const tied = list.some((n) => { const t = kid(n, 'Tie'); return t && t.getAttribute('destination') === 'true'; });
    const ch = txt(b, 'Chord');
    return { len, tri, ms: list.map((n) => pitch(n, s)).filter((m) => m > 0 && m < 128), tied, ch: ch ? s.chords.get(ch) : undefined, grace: !!kid(b, 'GraceNotes') };
  };
  const tracks = staves.filter((s) => !s.drum).map((s) => ({ name: s.name, ...look(s.open), bars: masters.map((m) => {
    const [num, den] = (txt(m, 'Time') || '4/4').split('/').map(Number), key = kid(m, 'Key'), rep = kid(m, 'Repeat'), alt = ids(txt(m, 'AlternateEndings'));
    const bar = bars.get(ids(txt(m, 'Bars'))[s.col]);
    const vs = bar ? ids(txt(bar, 'Voices')).filter((x) => x !== '-1').map((x) => ids(txt(voices.get(x), 'Beats')).map((y) => beats.get(y)).filter(Boolean).map((y) => beatOf(y, s)).filter(Boolean)) : [];
    return { num, den, fifths: key ? Number(txt(key, 'AccidentalCount')) || 0 : 0, minor: /minor/i.test(txt(key, 'Mode')), open: !!rep && rep.getAttribute('start') === 'true',
      close: rep && rep.getAttribute('end') === 'true' ? Number(rep.getAttribute('count')) || 2 : 0, volta: alt.length ? alt.join(',') : '', voices: fillBar(vs, num, den) };
  }) }));
  const tempo = Array.from(top.getElementsByTagName('Automation')).find((a) => txt(a, 'Type') === 'Tempo'), [bpm, unit] = tempo ? ids(txt(tempo, 'Value')).map(Number) : [0, 2];
  return finish({ title: txt(kid(top, 'Score'), 'Title'), qpm: Math.round((bpm || 0) * ({ 1: 0.5, 2: 1, 3: 1.5, 4: 2, 5: 3 }[unit] || 1)), tracks, notes: [] });
}
// Gitarre steht eine Oktave höher als sie klingt, Bass ebenso und im Bassschlüssel; ohne Saiten: wie es klingt
const look = (open) => (open.length ? { tr: -12, bass: Math.min(...open) < 34 && open.length < 7 } : { tr: 0, bass: false });
// leere Takte mit Pausen füllen, damit die Taktzahlen passen
function fillBar(vs, num, den) {
  const rest = () => splitPlain(0, Math.max(1, Math.round((16 * num) / den)), 4).map((d) => ({ len: d * 3, ms: [] }));
  const list = vs.filter((v) => v.some((x) => !x.grace));
  return list.length ? list : [rest()];
}
function finish(score) {
  // Haltebogen: Das Ziel kennt ihn, geschrieben wird er am Anfang
  score.tracks.forEach((t) => {
    const last = [];
    t.bars.forEach((b) => b.voices.forEach((v, vi) => v.forEach((x) => {
      if (x.grace) return;
      if (x.tied && last[vi] && last[vi].ms.length) { if (!x.ms.length) x.ms = last[vi].ms.slice(); last[vi].tie = true; }
      last[vi] = x;
    })));
  });
  score.tracks = score.tracks.filter((t) => t.bars.some((b) => b.voices.some((v) => v.some((x) => x.ms.length))));
  if (score.tracks.some((t) => t.tr)) score.notes.push('Auf welcher Saite gespielt wird, merkt sich Notenfink nicht. Die Tabulatur zeigt die Töne in der ersten Lage.');
  return score;
}

// Guitar Pro 6 (.gpx): eigener Behälter, meist gepackt → Inhalt von score.gpif
export function unpackGpx(bytes) {
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  let data = bytes.subarray(4);
  if (magic === 'BCFZ') {
    const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(4, true);
    if (size > 50e6) throw new Error('Die Datei ist zu groß.');
    const out = new Uint8Array(size + 4);
    let n = 0, bit = 64;
    const one = () => { const b = bytes[bit >> 3]; if (b === undefined) throw new RangeError('Ende'); const x = (b >> (7 - (bit & 7))) & 1; bit++; return x; };
    const bits = (c) => { let x = 0; while (c--) x = (x << 1) | one(); return x; };
    const back = (c) => { let x = 0; for (let i = 0; i < c; i++) x |= one() << i; return x; };
    try {
      while (n < size) {
        if (one()) {
          const w = bits(4), off = back(w), len = Math.min(off, back(w)), from = n - off;
          if (from < 0) throw new Error('kaputt');
          for (let i = 0; i < len && n < size; i++) out[n++] = out[from + i];
        } else for (let c = back(2); c > 0 && n < size; c--) out[n++] = bits(8);
      }
    } catch (e) { if (!(e instanceof RangeError)) throw e; }
    data = out.subarray(4, n);
  }
  const SECTOR = 0x1000, v = new DataView(data.buffer, data.byteOffset, data.byteLength), int = (a) => (a + 4 <= data.length ? v.getInt32(a, true) : 0);
  for (let at = SECTOR; at + 0x98 < data.length; at += SECTOR) {
    if (int(at) !== 2) continue;
    const raw = data.subarray(at + 4, at + 131), zero = raw.indexOf(0), name = new TextDecoder().decode(raw.subarray(0, zero < 0 ? raw.length : zero));
    if (!/score\.gpif$/i.test(name)) continue;
    const size = int(at + 0x8c), parts = [];
    for (let k = 0, s; (s = int(at + 0x94 + 4 * k)) > 0 && k < 20000; k++) parts.push(data.subarray(s * SECTOR, (s + 1) * SECTOR));
    const out = new Uint8Array(parts.reduce((a, x) => a + x.length, 0));
    parts.reduce((a, x) => { out.set(x, a); return a + x.length; }, 0);
    return out.subarray(0, size);
  }
  throw new Error('leer');
}

// ---------- Guitar Pro 3 bis 5: Binärdatei ----------
export const isGp345 = (bytes) => /^FICHIER GUITAR PRO/.test(String.fromCharCode(...bytes.subarray(1, 24)));
export function readGp345(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), latin = new TextDecoder('windows-1252');
  let p = 0;
  const u8 = () => v.getUint8(p++), s8 = () => v.getInt8(p++), i16 = () => { p += 2; return v.getInt16(p - 2, true); }, i32 = () => { p += 4; return v.getInt32(p - 4, true); };
  const skip = (n) => { if (n < 0 || p + n > bytes.length) throw new RangeError('Ende'); p += n; };
  const str = (n, room = n) => { const a = p; skip(room); return latin.decode(bytes.subarray(a, a + Math.min(n, room))).trim(); };
  const iss = (room) => { const n = u8(); return str(n, room); };
  const ibs = () => { const n = i32(), k = u8(); return str(k, Math.max(0, n - 1)); };
  const few = (n, max) => { if (n < 0 || n > max) throw new RangeError('unmöglich'); return n; };

  const ver = /v(\d)\.(\d+)/.exec(iss(30));
  if (!ver || ver[1] < 3 || ver[1] > 5) throw new Error('Diese alte Guitar-Pro-Version kann Notenfink nicht lesen. In Guitar Pro öffnen und neu speichern hilft.');
  const gp = Number(ver[1]), new5 = gp === 5 && Number(ver[2]) > 0;
  const title = ibs();
  for (let i = 0; i < (gp === 5 ? 8 : 7); i++) ibs();
  for (let n = few(i32(), 1000); n > 0; n--) ibs();
  if (gp < 5) u8();                                         // Swing
  if (gp >= 4) { i32(); for (let i = 0; i < 5; i++) { i32(); skip(i32()); } }   // Text
  if (new5) skip(19);
  if (gp === 5) { skip(30); for (let i = 0; i < 10; i++) ibs(); ibs(); }
  const qpm = i32();
  if (new5) u8();
  if (gp === 3) i32(); else skip(5);                       // Tonart, Oktave
  skip(768);
  if (gp === 5) skip(42);
  const nBars = few(i32(), MAX_BARS), nTracks = few(i32(), 200);

  const heads = [];
  let taken = [];
  for (let i = 0; i < nBars; i++) {
    if (gp === 5 && i) u8();
    const f = u8(), b = { ...(heads[i - 1] || { num: 4, den: 4, fifths: 0, minor: false }), open: !!(f & 4), close: 0, volta: '' };
    if (f & 1) b.num = few(s8(), 32);
    if (f & 2) b.den = few(s8(), 32);
    if (f & 8) { const n = s8(); b.close = Math.max(2, gp === 5 ? n : n + 1); }
    if (b.open) taken = [];
    if (gp < 5 && f & 16) { const n = u8(), all = Array.from({ length: Math.min(8, n) }, (_, k) => k + 1).filter((k) => !taken.includes(k)); taken.push(...all); b.volta = all.join(','); }
    if (f & 32) { ibs(); skip(4); }
    if (f & 64) { b.fifths = s8(); b.minor = s8() === 1; }
    if (gp === 5) {
      if (f & 16) { const m = u8(); b.volta = Array.from({ length: 8 }, (_, k) => k + 1).filter((k) => m & (1 << (k - 1))).join(','); }
      if (f & 3) skip(4);
      if (!(f & 16)) u8();
      u8();
    }
    if (!b.num || !b.den) throw new RangeError('unmöglich');
    heads.push(b);
  }
  const tracks = [];
  for (let i = 0; i < nTracks; i++) {
    if (gp === 5 && (!new5 || !i)) u8();
    const f = u8(), name = iss(40), n = few(i32(), 7), tune = Array.from({ length: 7 }, i32).slice(0, n);
    skip(16);
    const capo = i32();
    skip(4);
    if (gp === 5) { skip(2 + 3 + 12 + 12 + 12 + (new5 ? 4 : 3)); if (new5) { skip(4); ibs(); ibs(); } }
    tracks.push({ drum: !!(f & 1), name, tune, capo: capo > 0 && capo < 20 ? capo : 0, bars: [], last: [[], []] });
  }
  if (gp === 5) skip(new5 ? 1 : 2);

  const bend = () => { skip(5); skip(few(i32(), 1000) * 9); };
  const chord = () => {
    if (!u8()) { const name = ibs(); if (i32() !== 0) skip(24); return name; }
    if (gp === 3) { skip(4 + 20 + 1); const name = iss(22); skip(12 + 4 + 24 + 4 + 24 + 7 + 1); return name; }
    skip(4 + 3 + 8 + 1);
    const name = iss(22);
    skip(3 + 4 + 28 + 1 + 15 + 7 + 1 + 7 + 1);
    return name;
  };
  const beatFx = () => {
    const a = u8();
    if (gp === 3) { if (a & 32) skip(5); if (a & 64) skip(2); return; }
    const b = u8();
    if (a & 32) u8();
    if (b & 4) bend();
    if (a & 64) skip(2);
    if (b & 2) u8();
  };
  const mix = () => {
    s8();
    if (gp === 5) skip(new5 ? 16 : 16);                    // Klang; 5.00: 15 und ein leeres Byte
    let n = 0;
    for (let i = 0; i < 6; i++) if (s8() >= 0) n++;
    if (gp === 5) ibs();
    const t = i32();
    skip(n);
    if (t >= 0) skip(new5 ? 2 : 1);
    if (gp >= 4) u8();
    if (gp === 5) { u8(); if (new5) { ibs(); ibs(); } }
  };
  const noteFx = () => {
    const a = u8(), b = gp === 3 ? 0 : u8();
    if (a & 1) bend();
    if (a & 16) skip(gp === 5 ? 5 : 4);
    if (b & 4) u8();
    if (b & 8) u8();
    if (b & 16) { const t = s8(); if (gp === 5) skip(t === 2 ? 3 : t === 3 ? 1 : 0); }
    if (b & 32) skip(2);
  };
  const TUP = { 3: 2, 5: 4, 6: 4, 7: 4, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
  const beat = (t, last) => {
    const f = u8(), x = { ms: [], tied: false };
    const state = f & 64 ? u8() : 1, d = few(s8() + 2, 8);
    x.len = dotted(48 / 2 ** d, f & 1);
    if (f & 32) { const n = i32(); if (TUP[n]) { x.len = (x.len * TUP[n]) / n; x.tri = n === 3 || n === 6 || n === 12; } }
    if (f & 2) x.ch = chord();
    if (f & 4) ibs();
    if (f & 8) beatFx();
    if (f & 16) mix();
    const mask = u8();
    for (let s = 0; s < 7; s++) {
      if (!(mask & (64 >> s))) continue;
      const g = u8();
      let type = 1, fret = -1;
      if (g & 32) type = u8();
      if (gp < 5 && g & 1) skip(2);
      if (g & 16) s8();
      if (g & 32) fret = s8();
      if (g & 128) skip(2);
      if (gp === 5) { if (g & 1) skip(8); u8(); }
      if (g & 8) noteFx();
      if (type === 2) { fret = last[s] === undefined ? -1 : last[s]; x.tied = true; } else if (type === 1) last[s] = fret;
      if (type !== 3 && fret >= 0 && s < t.tune.length) x.ms.push(t.tune[s] + fret + t.capo);   // 3 = abgedämpft, ohne Tonhöhe
    }
    if (gp === 5 && i16() & 0x800) u8();
    x.empty = state === 0;
    return x;
  };
  heads.forEach((h) => tracks.forEach((t) => {
    const vs = [];
    for (let k = 0; k < (gp === 5 ? 2 : 1); k++) { const list = []; for (let n = few(i32(), 500); n > 0; n--) list.push(beat(t, t.last[k])); vs.push(list.filter((x) => !x.empty)); }
    if (gp === 5 && p < bytes.length) u8();
    t.bars.push({ ...h, voices: fillBar(vs, h.num, h.den) });
  }));
  return finish({ title, qpm: qpm > 0 && qpm < 1000 ? qpm : 0, notes: [], tracks: tracks.filter((t) => !t.drum).map((t) => ({ name: t.name || 'Spur', ...look(t.tune), bars: t.bars })) });
}
