// Akkordblätter (seit 0.93.0, Plan docs/plan-akkordblatt.md): Text mit Akkorden über den Zeilen oder ChordPro lesen und daraus eine
// Begleitung bauen. Reine Rechnung ohne Oberfläche. Einige Regeln (deutsche Namen, Überschriften) stammen aus SoulTape (js/chordpro.js).
//
// Gespeichert (store.js, d.sheets): { id, title, meter, qpm, capo0, capo, rows, pats? }
//   rows = { h: 'Refrain' } oder { p: [{ c: Akkord (englisch; '' = der vorige klingt weiter), b: Schläge, t: Text ab hier }] }
//   pats = Schlagmuster (Stufe aus strum.js) je Art von Abschnitt: { '': ganzes Lied, refrain: 7, … }, darf fehlen (seit 0.106.0)
//   capo0 = Kapodaster, für den die Akkorde geschrieben sind; capo = gewählter Bund. Griffe = Akkord + capo0 − capo.
// Jede Zeile beginnt mit einem neuen Takt; der letzte Akkord einer Zeile füllt den Takt auf.

import { parseChord, formatChord, prefersFlats } from './chords.js';
import { chordFamily, barStrums, patternMeter, strumLine, accStageOf } from './accompany.js';
import { familyShape } from './guitar-chords.js';
import { STRUM_MAX } from './strum.js';

export const SHEET_METERS = { '4/4': { beats: 4, beat16: 4 }, '3/4': { beats: 3, beat16: 4 }, '2/4': { beats: 2, beat16: 4 }, '6/8': { beats: 2, beat16: 6 } };
export const QPM_MIN = 40, QPM_MAX = 200, CAPO_MAX = 9;
const MAX_ROWS = 400, MAX_PARTS = 40, MAX_BARS = 400;

// ---------- Akkordnamen lesen ----------
const GERMAN = /^([A-H])(is|es|s)(?=$|[m\d/(]|maj|dim|aug|sus|add)/;
const note = (s) => { const g = GERMAN.exec(s); return !g || (g[2] === 's' && !/[AE]/.test(g[1])) ? s : g[1] + (g[2] === 'is' ? '#' : 'b') + s.slice(g[0].length); };
/** Akkord aus dem Blatt → englisch geschrieben oder null. german: B = Bb. Kleinbuchstabe = Moll (deutsche Liederbücher) */
export function readChord(raw, german = false) {
  let s = String(raw).trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/^\((.+)\)$/, '$1').replace(/[*,;:!]+$/, '').replace(/Δ/g, 'maj7');
  if (!/^[A-Ha-h]/.test(s) || s.length > 14) return null;
  const minor = /^[a-h]/.test(s);
  s = note(s[0].toUpperCase() + s.slice(1)).replace(/\/([A-Ha-h].*)$/, (all, b) => `/${note(b[0].toUpperCase() + b.slice(1))}`).replace(/^([A-H][#b]?)(mi|MI|Mi)(?=$|[^n])/, '$1m').replace(/^([A-H][#b]?)MAJ/, '$1maj');
  if (minor && !/^[A-H][#b]?m(?!aj)/.test(s)) s = s.replace(/^([A-H][#b]?)/, '$1m');
  // H gibt es nur deutsch; ein deutsches B ist das englische Bb
  s = s.replace(/(^|\/)([BH])(b?)/g, (all, pre, r, b) => pre + (r === 'H' ? 'B' : german || b ? 'Bb' : 'B') + (r === 'H' ? b : ''));
  return parseChord(s) ? s : null;
}
const FILLER = /^(?:[-–—~/%*.|:]+|\(?(?:x\s*\d{1,2}|\d{1,2}\s*x)\)?|n\.?c\.?)$/i;
const multi = (t) => { const p = t.split(/[-–]/); return p.length > 1 && p.every((x) => x && readChord(x)) ? p : null; };
/** Nur Akkorde (und Füllzeichen) in der Zeile? */
function isChordLine(line) {
  const toks = line.replace(/[|[\]]/g, ' ').split(/\s+/).filter(Boolean);
  let big = 0, small = 0;
  for (const t of toks) {
    if (FILLER.test(t)) continue;
    if (!readChord(t) && !multi(t)) return false;
    if (/^\(?[A-H]/.test(t)) big++; else small++;
  }
  // nur kleine Buchstaben („a e“): erst ab zwei Akkorden, ein einzelnes „am“ ist eher Text
  return big > 0 || small > 1;
}

// ---------- Überschriften und Kopfzeilen ----------
const WORDS = ['pre-?\\s*chorus', 'post-?\\s*chorus', 'chorus', 'vor-?refrain', 'refrain', 'ref\\.?', 'kehrvers', 'verse?', 'strophe', 'str\\.?', 'bridge', 'brücke', 'middle\\s*8', 'hook',
  'intro', 'einleitung', 'vorspiel', 'nachspiel', 'outro', 'coda', 'ending', 'ende', 'schluss', '(?:(?:guitar|gitarren|piano)\\s*-?\\s*)?solo', 'instrumental', 'interlude', 'zwischenspiel', 'break', 'tag'].join('|');
const TIMES = '(?:\\d{1,2}\\s*x|x\\s*\\d{1,2})';
const HEAD = `(?:\\d{1,2}\\s*\\.?\\s*)?(?:${WORDS})(?:\\s*\\d{1,2}\\.?)?(?:\\s*\\(?${TIMES}\\)?)?`;
const HEAD_ONLY = new RegExp(`^${HEAD}\\s*:?$`, 'i');
const HEAD_START = new RegExp(`^(\\s*(?:\\[\\s*${HEAD}\\s*\\]\\s*:?|${HEAD}\\s*:))(\\s*\\S.*)$`, 'i');
const headName = (s) => s.replace(/[[\]]/g, '').replace(/\s*:\s*$/, '').trim().slice(0, 40);
const isHead = (s) => { const t = s.trim(); return t.length <= 42 && (HEAD_ONLY.test(headName(t)) || (/^\[[^\]]{2,40}\]:?$/.test(t) && !readChord(headName(t)) && !isChordLine(t))); };
const META = /^\s*(titel|title|song|artist|interpret|künstler|band|capo|kapo|kapodaster|key|tonart|tempo|bpm|tuning|stimmung|takt|time|time signature)\b\s*[:=]\s*(.*)$/i;
const CAPO = /^\s*\(?(?:capo|kapo(?:daster)?)\D{0,12}(\d{1,2})\b.{0,14}$/i;
const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7 };
const TAB = (l) => (/-{3,}/.test(l) && /\|/.test(l)) || /^\s*[A-Ha-h]?[#b]?\s*\|?[-\d]{2,}-{2,}[-\d|hpbr~/\\xX()\s]*$/.test(l);

// ---------- Zeilen ----------
/** Text an den Akkord-Stellen teilen; mitten im Wort rückt der Akkord an den näheren Wortanfang */
function cut(text, marks) {
  let last = -1;
  const at = marks.map(({ col }) => {
    let c = Math.min(col, text.length);
    if (c > 0 && c < text.length && /\S/.test(text[c]) && /\S/.test(text[c - 1])) {
      let a = c, z = c;
      while (a > 0 && /\S/.test(text[a - 1])) a--;
      while (z < text.length && /\S/.test(text[z])) z++;
      c = a !== last && (c - a <= z - c || !text.slice(z).trim()) ? a : z;   // zwei Akkorde auf einem Wort: Es bleibt beim ersten
    }
    last = c;
    return c;
  });
  for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1]);
  const tidy = (s) => s.replace(/\s+/g, ' ').trim();
  return marks.map((m, i) => ({ ...m, t: tidy(text.slice(i ? at[i] : 0, i + 1 < at.length ? at[i + 1] : undefined)) }));
}
/** Schläge eines Takts auf n Akkorde verteilen (4 auf 3 → 2, 1, 1) */
const spread = (beats, n) => Array.from({ length: n }, (_, i) => Math.max(1, Math.floor(beats / n) + (i < beats % n ? 1 : 0)));

/** Akkordzeile → [{ c, b (Schläge, 0 = ein Takt), col }] und Wiederholung „x2“ */
function readChordLine(line, beats, german) {
  const out = [], bars = /\|/.test(line), times = /(?:^|[\s(])(?:x\s*(\d)|(\d)\s*x)\)?\s*$/i.exec(line);
  const toks = (from, to) => { const list = [], re = /[^\s|[\]]+/g, s = line.slice(0, to); re.lastIndex = from; let m; while ((m = re.exec(s))) list.push({ s: m[0], col: m.index }); return list; };
  const chordsOf = (t) => (readChord(t.s, german) ? [t.s] : multi(t.s) || []).map((x, k) => ({ c: readChord(x, german), col: t.col + k }));
  if (!bars) { toks(0, line.length).forEach((t) => out.push(...chordsOf(t).map((x) => ({ ...x, b: 0 })))); return { list: out, times: times ? Number(times[1] || times[2]) : 1 }; }
  let from = 0, last = null;
  line.split('|').forEach((part, k, all) => {
    const list = toks(from, from + part.length);
    from += part.length + 1;
    const real = list.filter((t) => chordsOf(t).length), slots = list.filter((t) => chordsOf(t).length || /^[/.%-]$/.test(t.s));
    if (!real.length) { if (k > 0 && k < all.length - 1 && slots.length) (last || [{ c: '', b: beats }]).forEach((x) => out.push({ ...x, col: list[0].col })); return; }   // | % | = Takt davor nochmal
    const start = out.length;
    // „| G / D / |“: jedes Zeichen ein Schlag, sonst gleichmäßig verteilt
    if (slots.length === beats && slots.length > real.length && chordsOf(slots[0]).length) { slots.forEach((t) => { const c = chordsOf(t)[0]; if (c) out.push({ ...c, b: 1 }); else out[out.length - 1].b++; }); last = out.slice(start); return; }
    const cs = real.flatMap(chordsOf), len = spread(beats, cs.length);
    cs.forEach((c, i) => out.push({ ...c, b: len[i] }));
    last = out.slice(start);
  });
  return { list: out, times: times ? Number(times[1] || times[2]) : 1 };
}
const clean = (s) => s.replace(/[{}|<>]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Text eines Akkordblatts lesen. opts.german: true/false = Bedeutung von B festlegen (sonst geraten).
 * → { title, meter, qpm, capo0, rows, notes: [Hinweise], askB (B ist nicht eindeutig), german }; Error, wenn keine Akkorde drin sind
 */
export function parseSheet(raw, { german = null } = {}) {
  const text = String(raw || '').slice(0, 60000).replace(/\r\n?/g, '\n').replace(/[\u200b\ufeff]/g, '').replace(/\u00a0/g, ' ').replace(/♯/g, '#').replace(/♭/g, 'b');
  const lines = text.split('\n').map((l) => { let o = ''; for (const ch of l) o += ch === '\t' ? ' '.repeat(8 - (o.length % 8)) : ch; return o.replace(/\s+$/, ''); });
  // Was heißt B? Mit H deutsch, mit Bb englisch, sonst nach den Nachbarn: F, Dm, Gm passen zu B♭, E, A, F#m zu H
  const names = [];
  lines.forEach((l) => { if (isChordLine(l)) l.replace(/[|[\]]/g, ' ').split(/\s+/).forEach((t) => (multi(t) || [t]).forEach((x) => { if (readChord(x)) names.push(x); })); else l.replace(/\[([^\]]+)\]/g, (all, c) => { if (readChord(c)) names.push(c.trim()); return all; }); });
  const hasB = names.some((c) => /^b(?![b#])/i.test(c) || /\/b$/i.test(c)), hasH = names.some((c) => /^h/i.test(c) || /\/h/i.test(c)), hasBb = names.some((c) => /^bb/i.test(c) || /\/bb/i.test(c));
  const cnt = (re) => names.filter((c) => re.test(c)).length;
  const guess = hasH || (!hasBb && hasB && cnt(/^(F(?!#|is)|Dm|d$|Gm|g$|Eb|Es|C7|Cm)/) > cnt(/^(E(?!b|s)|e|A(?!b|s)|F#|Fis|D(?!m|b|es)|G(?!m|b|es)|C#|Cis)/));
  const de = german == null ? guess : german;

  const meta = { title: '', artist: '', capo: 0, qpm: 0, meter: '' }, notes = [], out = [];
  const setMeter = (v) => { const m = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(v), s = m && `${m[1]}/${m[2]}`; if (s && SHEET_METERS[s]) meta.meter = meta.meter || s; else if (s && s !== '2/2' && !meta.meter) notes.push(`Den ${s}-Takt gibt es hier noch nicht, eingestellt ist 4/4.`); };
  const setMeta = (k, v) => {
    k = k.toLowerCase(); v = v.trim();
    if (/^(titel|title|t|song)$/.test(k)) meta.title = meta.title || clean(v);
    else if (/^(artist|interpret|künstler|band|subtitle|st)$/.test(k)) meta.artist = meta.artist || clean(v);
    else if (/^(capo|kapo)/.test(k)) { const m = /\d+/.exec(v), r = ROMAN[v.toLowerCase().replace(/[^iv].*$/, '')]; meta.capo = Math.min(CAPO_MAX, m ? Number(m[0]) : r || 0); }
    else if (/^(tempo|bpm)$/.test(k)) { const m = /\d{2,3}/.exec(v); if (m) meta.qpm = Number(m[0]); }
    else if (/^(takt|time)/.test(k)) setMeter(v);
  };
  // Takt zuerst suchen: Taktstriche werden beim Lesen verteilt
  lines.forEach((l) => { const d = /^\s*\{\s*(time|tempo)\s*:\s*([^}]*)\}/i.exec(l), m = META.exec(l); if (d) setMeta(d[1], d[2]); else if (m && /^(takt|time)/i.test(m[1])) setMeta(m[1], m[2]); });
  const beats = SHEET_METERS[meta.meter || '4/4'].beats;

  let tabs = 0, inTab = false, pending = null;
  const head = (h) => { flush(); out.push({ h: headName(h) || 'Teil' }); };
  const rowOf = (marks, txt) => {
    const parts = cut(txt, marks).map((x) => ({ c: x.c, b: x.b || beats, t: x.t }));
    return { p: parts.slice(0, MAX_PARTS) };
  };
  const push = (r, times = 1) => { for (let i = 0; i < Math.min(8, Math.max(1, times)); i++) out.push({ p: r.p.map((x) => ({ ...x })) }); };
  const flush = () => { if (pending) { push(rowOf(pending.list, ''), pending.times); pending = null; } };
  for (const line0 of lines) {
    let line = line0;
    const d = /^\s*\{\s*([a-z_]+)\s*(?:[:\s]\s*([^}]*))?\}\s*$/i.exec(line);
    if (d) {
      const k = d[1].toLowerCase(), v = (/label\s*=\s*"([^"]*)"/.exec(d[2] || '') || [0, d[2] || ''])[1].trim();
      if (/^(sot|start_of_tab|start_of_abc|start_of_ly|start_of_svg|start_of_grid|sog)$/.test(k)) { inTab = true; tabs++; }
      else if (/^(eot|end_of_(tab|abc|ly|svg|grid)|eog)$/.test(k)) inTab = false;
      else if (/^(soc|start_of_chorus)$/.test(k)) head(v || 'Refrain');
      else if (/^(sov|start_of_verse)$/.test(k)) head(v || 'Strophe');
      else if (/^(sob|start_of_bridge)$/.test(k)) head(v || 'Bridge');
      else if (/^start_of_/.test(k)) head(v || 'Teil');
      else if (k === 'chorus') { flush(); out.push({ h: v || 'Refrain', again: true }); }
      else if (/^(c|ci|cb|comment|comment_italic|comment_box|highlight)$/.test(k)) { if (isHead(v)) head(v); }
      else if (/^(eoc|eov|eob|end_of_)/.test(k)) { flush(); out.push({ gap: true, end: true }); }
      else setMeta(k, v);
      continue;
    }
    if (inTab) continue;
    if (line.trim() && line.trim().split(/\s+/).every((t) => FILLER.test(t))) continue;   // „N.C.“, „(2x)“, „---“
    if (!line.trim()) { flush(); if (out.length && !out[out.length - 1].gap) out.push({ gap: true }); continue; }
    if (/^\s*#(?!\w)/.test(line)) continue;
    if (TAB(line) && !isChordLine(line)) { flush(); tabs++; continue; }
    const m = META.exec(line), cp = CAPO.exec(line);
    if (cp) { meta.capo = Math.min(CAPO_MAX, Number(cp[1])); continue; }
    if (m && !isChordLine(line)) { setMeta(m[1], m[2]); continue; }
    if (isHead(line)) { head(line); continue; }
    const hs = HEAD_START.exec(line);
    if (hs) { head(hs[1]); line = ' '.repeat(hs[1].length) + hs[2]; }   // „Intro: G D“, Spalten bleiben gleich
    if (isChordLine(line)) { flush(); pending = readChordLine(line, beats, de); if (!pending.list.length) pending = null; continue; }
    // ChordPro: [G] im Text
    if (/\[[^\]]+\]/.test(line)) {
      let plain = '', last = 0;
      const marks = [], re = /\[([^\]]*)\]/g;
      let b;
      while ((b = re.exec(line))) {
        plain += line.slice(last, b.index);
        last = b.index + b[0].length;
        const c = readChord(b[1], de), more = c ? [c] : (multi(b[1].trim()) || []).map((x) => readChord(x, de));
        more.forEach((x) => marks.push({ c: x, b: 0, col: plain.length }));
      }
      plain += line.slice(last);
      if (marks.length) { flush(); push(rowOf(marks, plain.replace(/[{}|<>]/g, ' '))); continue; }
      line = plain;
      if (!line.trim()) continue;
    }
    const words = line.replace(/[{}|<>]/g, ' ');
    if (pending) { push(rowOf(pending.list, words), pending.times); pending = null; }
    else out.push({ p: [{ c: '', b: beats, t: clean(words) }], bare: true });
  }
  flush();

  // Vorspann vor dem ersten Akkord: erste Zeile = Titel, der Rest (Urheber, Hinweise) fällt weg
  const first = out.findIndex((r) => r.h || (r.p && !r.bare));
  if (!out.some((r) => r.p && !r.bare)) throw new Error(tabs ? 'Hier stehen nur TAB-Zeilen. Notenfink braucht Akkorde wie G, Em oder C.' : 'In diesem Text finde ich keine Akkorde. Sie müssen über den Textzeilen stehen oder in eckigen Klammern wie [G].');
  const intro = out.slice(0, first).filter((r) => r.bare).map((r) => r.p[0].t);
  if (intro.length && !meta.title) meta.title = intro.shift().replace(/\s*(?:[-–(]\s*)?(?:chords?|akkorde|lyrics|tabs?)\)?\s*$/i, '');
  if (intro.length) notes.push(`${intro.length === 1 ? 'Eine Zeile' : `${intro.length} Zeilen`} vor dem ersten Akkord ${intro.length === 1 ? 'ist' : 'sind'} weggelassen.`);
  if (tabs) notes.push('TAB-Zeilen sind weggelassen, Notenfink nutzt nur die Akkorde.');
  const { rows, filled } = fillSections(out.slice(Math.max(0, first)));
  if (filled) notes.push(`${filled === 1 ? 'Ein Abschnitt hatte' : `${filled} Abschnitte hatten`} keine Akkorde und ${filled === 1 ? 'hat' : 'haben'} sie vom passenden Abschnitt davor bekommen. Schau kurz, ob es stimmt.`);
  if (rows.length > MAX_ROWS) notes.push('Das Blatt ist sehr lang, das Ende ist abgeschnitten.');
  const title = (meta.title || 'Mein Akkordblatt') + (meta.artist ? ` – ${meta.artist}` : '');
  const sheet = cleanSheet({ title, meter: meta.meter || '4/4', qpm: meta.qpm || 80, capo0: meta.capo, capo: meta.capo, rows });
  return { ...sheet, notes, askB: hasB && !hasH && !hasBb, german: de };
}

// Abschnitte ohne Akkorde (2. Strophe nur als Text, „Refrain“ nur als Überschrift) bekommen die vom gleichen Abschnitt davor
export const kindOf = (h) => { const t = (h || '').toLowerCase(); return /(pre|vor)-?\s*(chorus|refrain)/.test(t) ? 'vor' : /chorus|refrain|ref\b|kehrvers|hook/.test(t) ? 'refrain' : /vers|strophe|str\b/.test(t) ? 'strophe' : t.replace(/[\d.\s:x()]/g, '') || 'strophe'; };
function fillSections(list) {
  const secs = [];
  let cur = null, closed = false;
  list.forEach((r) => {
    if (r.h != null) { closed = false; cur = { h: r.h, kind: kindOf(r.h), rows: [] }; secs.push(cur); }
    else if (r.gap) { if (cur && cur.rows.length) cur = null; if (r.end) closed = true; }
    else { if (!cur) { cur = { h: null, kind: closed ? 'strophe' : null, rows: [] }; closed = false; secs.push(cur); } cur.rows.push(r); }
  });
  let filled = 0;
  const done = [];
  secs.forEach((s, i) => {
    // Leerzeile mitten im Abschnitt: gleiche Art wie die Überschrift davor
    if (!s.kind) s.kind = (done.length && done[done.length - 1].kind) || 'strophe';
    const withChords = (x) => x.src && x.rows.length;
    const from = (ok) => done.slice().reverse().find((x) => withChords(x) && ok(x));
    if (!s.rows.length && s.h != null) {
      const a = from((x) => x.kind === s.kind && x.h != null) || from((x) => x.kind === s.kind);
      if (a && !(secs[i + 1] && secs[i + 1].h == null)) { s.rows = a.rows.map((r) => ({ p: r.p.map((x) => ({ ...x })) })); filled++; }
    } else if (s.rows.length && s.rows.every((r) => r.bare)) {
      const a = from((x) => x.kind === s.kind && x.rows.length === s.rows.length) || from((x) => x.rows.length === s.rows.length);
      if (a) { s.rows = s.rows.map((r, k) => ({ p: deal(r.p[0].t, a.rows[k].p) })); filled++; }
    } else s.src = s.rows.length > 0;
    done.push(s);
  });
  return { rows: secs.flatMap((s) => (s.h != null ? [{ h: s.h }] : []).concat(s.rows)), filled };
}
/** Text nach der Länge der Vorlage auf deren Akkorde verteilen */
function deal(text, parts) {
  const words = text.split(/\s+/).filter(Boolean), len = parts.map((x) => Math.max(1, x.t.length)), sum = len.reduce((a, b) => a + b, 0), total = words.join(' ').length || 1;
  const out = parts.map((x) => ({ c: x.c, b: x.b, t: '' }));
  let pos = 0;
  words.forEach((w) => {
    let k = 0, acc = len[0];
    while (k < parts.length - 1 && (pos / total) * sum >= acc - 0.5) acc += len[++k];
    out[k].t += (out[k].t ? ' ' : '') + w;
    pos += w.length + 1;
  });
  return out;
}

// ---------- Gespeichertes Blatt robust lesen ----------
const int = (v, lo, hi, def) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : def);
export function cleanSheet(s) {
  const meter = s && SHEET_METERS[s.meter] ? s.meter : '4/4';
  const rows = (s && Array.isArray(s.rows) ? s.rows : []).slice(0, MAX_ROWS).map((r) => {
    if (r && typeof r.h === 'string') return { h: r.h.slice(0, 40) };
    const p = (r && Array.isArray(r.p) ? r.p : []).slice(0, MAX_PARTS).filter((x) => x && typeof x === 'object')
      .map((x) => ({ c: typeof x.c === 'string' && parseChord(x.c) ? x.c : '', b: int(x.b, 1, 32, SHEET_METERS[meter].beats), t: typeof x.t === 'string' ? x.t.slice(0, 300) : '' }));
    return p.length ? { p } : null;
  }).filter(Boolean);
  const capo0 = int(s && s.capo0, 0, CAPO_MAX, 0);
  const pats = Object.entries(s && s.pats && typeof s.pats === 'object' && !Array.isArray(s.pats) ? s.pats : {}).filter(([k, v]) => k.length <= 40 && Number.isInteger(v) && v >= 1 && v <= STRUM_MAX).slice(0, 60);
  return { title: (s && typeof s.title === 'string' && s.title.trim().slice(0, 80)) || 'Mein Akkordblatt', meter, qpm: int(s && s.qpm, QPM_MIN, QPM_MAX, 80), capo0, capo: int(s && s.capo, 0, CAPO_MAX, capo0), rows, ...(pats.length ? { pats: Object.fromEntries(pats) } : {}) };
}

// ---------- Akkorde und Kapodaster ----------
const firstChord = (sheet) => { for (const r of sheet.rows) for (const x of r.p || []) if (x.c) return x.c; return 'C'; };
/** Name, wie er auf dem Blatt steht (mit Kapodaster-Verschiebung, deutsch oder englisch) */
export function chordName(sheet, c, notation = 'de') {
  const steps = sheet.capo0 - sheet.capo, p = parseChord(c);
  if (!steps || !p) return formatChord(c, 0, notation, /b/.test(c.replace(p ? p.suffix : '', '')));
  // Verschoben wie in Gitarrenbüchern üblich: Es und B mit b, Fis und Cis mit #, As/Gis nach der Tonart
  const black = [p.semi, p.bassSemi].filter((x) => x != null).map((x) => (x + steps + 24) % 12).find((x) => [1, 3, 6, 8, 10].includes(x));
  return formatChord(c, steps, notation, black === 3 || black === 10 || (black === 8 && prefersFlats(firstChord(sheet), steps)));
}
/** Name der Griff-Familie, geschrieben wie der Akkord im Blatt (Dis-Moll im Text → auch im Griffbild, nicht Es-Moll) */
export function familyLabel(sheet, f, notation = 'de') {
  const c = allChords(sheet).find((x) => grip(sheet, x) === f), root = c && /^[A-H][#b]?/.exec(chordName(sheet, c, notation))[0], own = formatChord(f, 0, notation, true);
  const same = c && parseChord(formatChord(c, sheet.capo0 - sheet.capo, 'en')).semi === parseChord(f).semi;   // Bdim → G7: anderer Grundton
  return same ? root + /^[A-H][#b]?(.*)$/.exec(own)[1] : own;
}
const grip = (sheet, c) => chordFamily(formatChord(c, sheet.capo0 - sheet.capo, 'en', true).split('/')[0]);
export const allChords = (sheet) => [...new Set(sheet.rows.flatMap((r) => (r.p || []).map((x) => x.c)).filter(Boolean))];
/** Wie schwer sind die Griffe mit diesem Kapodaster? → { capo, families, barre (Anzahl), cost } */
export function capoChoice(sheet, capo) {
  const families = [...new Set(allChords(sheet).map((c) => grip({ ...sheet, capo }, c)))];
  const barre = families.filter((f) => familyShape(f).barre).length, extra = families.filter((f) => familyShape(f).extra && !familyShape(f).barre).length, f = families.includes('F') ? 1 : 0;
  return { capo, families, barre, cost: barre * 10 + extra * 3 + f * 2 + (accStageOf(families) || 0) * 0.1 + capo * 0.15 };
}
export const capoChoices = (sheet) => Array.from({ length: 8 }, (_, c) => capoChoice(sheet, c));
export const easiestCapo = (sheet) => capoChoices(sheet).reduce((a, b) => (b.cost < a.cost - 1e-9 ? b : a));

// ---------- Ändern auf Schlägen (Editor, seit 0.105.0) ----------
// p = Akkorde einer Zeile, beat = Schlag ab Zeilenanfang, n = Schläge je Takt. Alle ändern p selbst und geben false, wenn nichts geht.
// Bei setChord und clearChord bleibt die Zeile gleich lang: Kein anderer Akkord verrutscht.
const MAX_LEN = 32, joinText = (a, b) => [a, b].filter(Boolean).join(' ');
const len = (p) => p.reduce((a, x) => a + x.b, 0);
/** Der letzte Akkord füllt seinen Takt auf, wie in sheetBars() */
const fill = (p, n) => { p[p.length - 1].b += (n - (len(p) % n)) % n; };
/** Welcher Akkord klingt auf diesem Schlag? → { k, off (Schläge seit seinem Beginn) } */
export function partAt(p, beat) {
  let from = 0;
  for (let k = 0; k < p.length; k++) { if (beat < from + p[k].b || k === p.length - 1) return { k, off: beat - from }; from += p[k].b; }
  return null;
}
/** Akkord k ab Schlag off in zwei teilen; die Wörter teilen sich wie in der Anzeige */
function split(p, k, off) {
  const x = p[k], words = x.t.split(' ').filter(Boolean), cutAt = Math.round((words.length * off) / x.b);
  p.splice(k + 1, 0, { c: x.c, b: x.b - off, t: words.slice(cutAt).join(' ') });
  x.b = off; x.t = words.slice(0, cutAt).join(' ');
}
/** Ab diesem Schlag klingt c, bis zum nächsten Wechsel */
export function setChord(p, beat, c, n) {
  fill(p, n);
  const { k, off } = partAt(p, beat);
  if (p[k].c === c || (off && p.length >= MAX_PARTS)) return false;
  if (off) split(p, k, off);
  p[off ? k + 1 : k].c = c;
  return true;
}
/** Kein Wechsel auf diesem Schlag: Der Akkord davor klingt weiter */
export function clearChord(p, beat, n) {
  fill(p, n);
  const { k, off } = partAt(p, beat);
  if (off) return false;
  if (!k) p[0].c = '';
  else if (p[k - 1].b + p[k].b > MAX_LEN) p[k].c = p[k - 1].c;
  else { p[k - 1].b += p[k].b; p[k - 1].t = joinText(p[k - 1].t, p[k].t); p.splice(k, 1); }
  return true;
}
/** Zwei ganze Takte mit je einem Akkord → ein Takt mit beiden */
export function canJoin(p, beat, n) {
  const at = beat - (beat % n), { k, off } = partAt(p, at), last = k === p.length - 2;
  return !off && p[k].b === n && !!p[k + 1] && (p[k + 1].b === n || (last && p[k + 1].b < n));
}
export function joinBars(p, beat, n) {
  if (!canJoin(p, beat, n)) return false;
  const { k } = partAt(p, beat - (beat % n));
  p[k].b = Math.ceil(n / 2); p[k + 1].b = Math.floor(n / 2);
  return true;
}
/** Ein Takt mehr: Was am Ende dieses Takts klingt, klingt einen Takt länger */
export function addBar(p, beat, n) {
  fill(p, n);
  const end = beat - (beat % n) + n, { k, off } = partAt(p, end - 1);
  if (p[k].b + n <= MAX_LEN) { p[k].b += n; return true; }
  if (p.length + 1 >= MAX_PARTS) return false;
  if (off + 1 < p[k].b) split(p, k, off + 1);
  p.splice(k + 1, 0, { c: p[k].c, b: n, t: '' });
  return true;
}
/** Takt weg; sein Text wandert zum Nachbarn, damit nichts verschwindet */
export function dropBar(p, beat, n) {
  fill(p, n);
  if (len(p) <= n) return false;
  const a = beat - (beat % n), z = a + n;
  let from = 0;
  p.forEach((x) => { const to = from + x.b; x.b -= Math.max(0, Math.min(z, to) - Math.max(a, from)); from = to; });
  for (let k = p.length - 1; k >= 0; k--) {
    if (p[k].b) continue;
    if (k) p[k - 1].t = joinText(p[k - 1].t, p[k].t); else p[1].t = joinText(p[0].t, p[1].t);
    p.splice(k, 1);
  }
  return true;
}
/** Zeilen mit derselben Akkordfolge und denselben Längen (auch r selbst) */
export function sameRows(sheet, r) {
  const n = SHEET_METERS[sheet.meter].beats, sig = (row) => { const p = row.p.map((x) => ({ ...x })); fill(p, n); return p.map((x) => `${x.c}:${x.b}`).join(' '); }, me = sig(sheet.rows[r]);
  return sheet.rows.map((row, i) => i).filter((i) => sheet.rows[i].p && sig(sheet.rows[i]) === me);
}

// ---------- Takte und Schläge ----------
/** Zeilen in Takte teilen → [{ h } | { row, bars: [{ segs: [{ row, part, c, held, t, b }] }] }] */
export function sheetBars(sheet) {
  const { beats } = SHEET_METERS[sheet.meter];
  let held = '', count = 0;
  const next = firstChord(sheet);
  return sheet.rows.map((r, row) => {
    if (r.h != null) return { h: r.h, row };
    const bars = [];
    let room = 0;
    r.p.forEach((x, part) => {
      const c = x.c || held || next;
      let left = x.b, k = 0;
      if (part === r.p.length - 1) left += (beats - ((r.p.reduce((a, y) => a + y.b, 0)) % beats)) % beats;   // letzter Akkord füllt auf
      const total = left, words = x.t.split(' ').filter(Boolean), n = Math.ceil(Math.max(0, total - (room || beats)) / beats) + 1;
      let used = 0, seen = 0;
      while (left > 0) {
        if (!room) { bars.push({ segs: [] }); room = beats; }
        const b = Math.min(room, left);
        seen += b; k++;
        // langer Akkord über mehrere Takte: Wörter mitverteilen
        const upto = k === n ? words.length : Math.round(words.length * seen / total);
        bars[bars.length - 1].segs.push({ row, part, c, held: k > 1 || !x.c, t: words.slice(used, upto).join(' '), b });
        used = Math.max(used, upto);
        room -= b; left -= b;
      }
      held = c;
    });
    count += bars.length;
    return count > MAX_BARS + bars.length ? null : { row, bars };
  }).filter(Boolean);
}
/** Abschnitte mit eigenem Muster: gleiche Art (alle Strophen, alle Refrains) gehört zusammen → [{ kind, name, pattern (0 = wie das ganze Lied) }] */
export function sheetSections(sheet) {
  const out = [];
  sheet.rows.forEach((r, i) => {
    if (r.h == null || !sheet.rows[i + 1] || !sheet.rows[i + 1].p) return;
    const kind = kindOf(r.h);
    if (!out.some((x) => x.kind === kind)) out.push({ kind, name: r.h.replace(/[\d.:]+/g, ' ').replace(/\s+/g, ' ').trim() || r.h, pattern: (sheet.pats && sheet.pats[kind]) || 0 });
  });
  return out;
}
/**
 * Begleitung: Aufbau wie songAccompaniment() → { abc (nur Schlag-Zeile), strums, chords, pickup, beats, view };
 * view wie sheetBars, jeder Abschnitt dazu mit cells = [Nummer des Schlags | null] (Achtel bzw. Schläge)
 */
export function sheetAccompaniment(sheet, pattern = 1, program = 25) {
  const { beats, beat16 } = SHEET_METERS[sheet.meter], barLen = beats * beat16, pm = patternMeter(beats, beat16);
  // Muster je Abschnitt (seit 0.106.0); ein Muster über zwei Takte beginnt mit jedem Abschnitt neu
  const own = (h) => (sheet.pats && sheet.pats[kindOf(h)]) || pattern, used = new Set(), barPats = [];
  const view = sheetBars(sheet), strums = [], lines = [];
  let barNo = 0, line = [];
  const all = view.reduce((a, r) => a + (r.bars ? r.bars.length : 0), 0);
  let cur = pattern, inPart = 0;
  view.forEach((r) => { if (r.h != null) cur = own(r.h); else if (r.bars.length) used.add(cur); });
  const patterned = [...used].some((x) => x > 1), step = patterned ? 2 : beat16;
  cur = pattern;
  view.forEach((r) => (r.h != null ? (cur = own(r.h), inPart = 0, []) : r.bars).forEach((bar) => {
    let at = 0;
    bar.segs.forEach((s) => { s.from = at; at += s.b * beat16; s.cells = Array.from({ length: (s.b * beat16) / step }, () => null); s.family = grip(sheet, s.c); });
    bar.no = barNo;
    barPats.push({ pattern: cur, bar: inPart });
    barStrums(beats, beat16, cur, { bar: inPart++ }).forEach((x) => {
      line.push({ ...x });
      if (x.rest) return;
      const s = bar.segs.filter((y) => y.from <= x.at16).pop();
      s.cells[(x.at16 - s.from) / step] = strums.length;
      strums.push({ pos: (barNo * barLen + x.at16) / 16, chord: s.c, family: s.family, up: !!x.up, accent: x.accent, mute: x.mute });
    });
    barNo++;
    line.push({ bar: barNo === all ? ' |]' : ' |' });
    if (barNo % 4 === 0 || barNo === all) { lines.push(strumLine(line, 16, patterned)); line = []; }
  }));
  if (!strums.length) return null;
  return { abc: `X:1\nM:${sheet.meter}\nL:1/16\nV:S style=rhythm\n%%MIDI program ${program}\nK:C\n${lines.map((l) => `[V:S] ${l}`).join('\n')}\n`,
    strums, chords: [...new Set(strums.map((x) => x.family))], pickup: 0, beats: pm.kind, cell: pm.cell / 16, barLen: barLen / 16, bars: barNo, view, patterned, barPats, patterns: [...used] };
}
