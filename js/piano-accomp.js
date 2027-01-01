// Klavier-Begleitung im Kopfhörer-Modus (seit 0.56.0, Nutzer-Entscheidungen 19.12.2026, Plan docs/plan-kopfhoerer.md):
// liegende Akkorde – je Akkordwechsel ein Akkord, zu Beginn jedes Takts neu angeschlagen (ein Klavierton verklingt
// sonst über mehrere Takte), dazu der Grundton (bei „C/E“ der Basston) eine Oktave tiefer.
//
// Die Akkorde kommen aus den Akkordsymbolen über den Noten (von Claude Code geschrieben, Regel 1). Das Ergebnis wird nie
// angezeigt: Es ist ein zweistimmiges ABC – Stimme 1 = das Lied selbst (klingt nicht, voicesOff), Stimme 2 = Klavier.
// So stimmen Takte, Auftakt und Tempo mit dem Lied genau überein. Tonhöhen in derselben Schreibweise wie das Lied
// (B-Trompete: notiert); der Klang wird beim Abspielen um die Transposition des Instruments verschoben.

import { parseChord } from './chords.js';

const NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// Tonhöhenklasse → Buchstabe + Vorzeichen (nur für den Klang – angezeigt wird es nie)
const SPELL = [['C', 0], ['C', 1], ['D', 0], ['E', -1], ['E', 0], ['F', 0], ['F', 1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0]];
// Lage (klingend, MIDI): rechte Hand F3–E4, Bass F2–E3
const RH_LO = 53, BASS_LO = 41;
export const PIANO_PROGRAM = 0;   // GM „Acoustic Grand Piano“ (sounds/acoustic_grand_piano-mp3)

/** Töne des Akkords als Abstände zum Grundton (Dur, Moll, 7, maj7, m7, dim, aug, sus, 6) */
function intervals(suffix) {
  const s = suffix || '';
  const minor = /^m(?!aj)/.test(s);
  const out = [0, /sus4/.test(s) ? 5 : /sus2/.test(s) ? 2 : minor ? 3 : 4, /dim|°|b5/.test(s) ? 6 : /aug|\+|#5/.test(s) ? 8 : 7];
  if (/maj7|j7/.test(s)) out.push(11);
  else if (/dim7|°7/.test(s)) out.push(9);
  else if (/7/.test(s)) out.push(10);
  else if (/6/.test(s)) out.push(9);
  return out;
}

// MIDI → ABC mit ausdrücklichem Vorzeichen (= ^ _), damit die Tonart des Lieds nichts verändert
function abcNote(m) {
  const [L, acc] = SPELL[((m % 12) + 12) % 12];
  const o = Math.floor((m - acc - NAT[L]) / 12) - 5;
  const name = o >= 0 ? (o === 0 ? L : L.toLowerCase() + "'".repeat(o - 1)) : L + ','.repeat(-o);
  return (acc === 1 ? '^' : acc === -1 ? '_' : '=') + name;
}

// Länge in Sechzehnteln → übliche Notenwerte; Text relativ zur L:-Einheit
const PIECES = [16, 12, 8, 6, 4, 3, 2, 1];
const split16 = (n) => { const out = []; for (const p of PIECES) while (n >= p) { out.push(p); n -= p; } return out; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function lenText(n16, unit16) {
  const g = gcd(n16, unit16), num = n16 / g, den = unit16 / g;
  return den === 1 ? (num === 1 ? '' : String(num)) : `${num === 1 ? '' : num}/${den}`;
}

/** Akkord (notiert) → Töne in Schreibweise des Lieds; transpose = Klang − Schrift (B-Trompete −2) */
function chordNotes(ch, transpose) {
  const c = parseChord(ch);
  if (!c) return null;
  const rh = intervals(c.suffix).map((iv) => {
    const pc = (c.semi + iv) % 12;
    let m = RH_LO - transpose;
    while (((m % 12) + 12) % 12 !== pc) m++;
    return m;
  }).sort((a, b) => a - b);
  const bpc = (c.bassSemi != null ? c.bassSemi : c.semi) % 12;
  let b = BASS_LO - transpose;
  while (((b % 12) + 12) % 12 !== bpc) b++;
  return [b, ...rh];
}

/**
 * Zweistimmiges ABC (Lied stumm + Klavier) oder null, wenn das Lied keine Akkorde hat oder nicht passt.
 * abc: das Lied (ohne V:-Zeilen); transpose: Transposition des Instruments (Halbtöne Klang − Schrift).
 */
export function pianoAbc(abc, transpose = 0) {
  const ABCJS = window.ABCJS;
  if (!ABCJS || !(abc.match(/"[^"\n]*"/g) || []).some((s) => /^"[A-H]/.test(s)) || /^V:/m.test(abc)) return null;
  const all = abc.split('\n');
  const k = all.findIndex((l) => /^K:/.test(l));
  if (k < 0) return null;
  const head = all.slice(0, k + 1);
  const lm = /^L:\s*1\/(\d+)/m.exec(head.join('\n'));
  const unit16 = 16 / Number(lm ? lm[1] : 8);
  if (!(unit16 >= 1)) return null;
  // Notenzeilen; einzelne Feld-Zeilen dazwischen (z. B. M:2/4) kommen als [M:2/4] vor die nächste Zeile beider Stimmen
  const music = [];
  let pre = '';
  for (const l of all.slice(k + 1)) {
    if (!l.trim() || /^%/.test(l) || /^[wW]:/.test(l)) continue;
    if (/^[A-Za-z]:/.test(l)) { pre += `[${l.trim()}]`; continue; }
    music.push({ pre, text: l });
    pre = '';
  }
  const tune = ABCJS.parseOnly([...head, ...music.map((x) => x.pre + x.text)].join('\n'))[0];
  const staffLines = (tune.lines || []).filter((l) => l.staff);
  if (staffLines.length !== music.length) return null;

  let cur = null, any = false, mult = 1;
  const piano = staffLines.map((line, li) => {
    // Takte mit Akkordwechseln (Positionen in 48steln einer Ganzen)
    const measures = [];
    let m = { len: 0, events: [] };
    line.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'bar') { if (m.len) measures.push(m); m = { len: 0, events: [] }; return; }
      if (e.el_type !== 'note') return;
      if (e.startTriplet) mult = e.tripletMultiplier || 1;
      // abcjs schreibt ♯ und ♭ in die Namen; ohne Zurückschreiben fehlten Fis, Cis, B … (bis 0.102.0)
      const ch = (e.chord || []).filter((c) => c.position === 'default').map((c) => c.name.replace(/♯/g, '#').replace(/♭/g, 'b')).find((c) => parseChord(c));
      if (ch && m.len % 3 === 0) m.events.push({ at: m.len, chord: ch });
      m.len += Math.round((e.duration || 0) * 48 * mult);
      if (e.endTriplet) mult = 1;
    });
    if (m.len) measures.push(m);
    const last = li === staffLines.length - 1;
    return measures.map((mm, mi) => {
      const cuts = [];
      if (!mm.events.length || mm.events[0].at > 0) cuts.push({ at: 0, chord: cur });
      mm.events.forEach((ev) => { cuts.push(ev); cur = ev.chord; });
      const txt = cuts.map((c, i) => {
        const n16 = Math.round(((i + 1 < cuts.length ? cuts[i + 1].at : mm.len) - c.at) / 3);
        const pieces = split16(n16);
        const notes = c.chord ? chordNotes(c.chord, transpose) : null;
        if (!notes) return pieces.map((p) => `z${lenText(p, unit16)}`).join(' ');
        any = true;
        // längere Abschnitte (z. B. 10 Sechzehntel) mit Haltebogen, damit der Akkord liegen bleibt
        return pieces.map((p, j) => `[${notes.map((n) => abcNote(n) + (j < pieces.length - 1 ? '-' : '')).join('')}]${lenText(p, unit16)}`).join(' ');
      }).join(' ');
      return txt + (last && mi === measures.length - 1 ? ' |]' : ' |');
    }).join(' ');
  });
  if (!any) return null;
  const out = [...head];
  music.forEach((x, i) => {
    out.push('V:1', x.pre + x.text);
    out.push(i ? 'V:2' : `V:2\n%%MIDI program ${PIANO_PROGRAM}`, x.pre + piano[i]);
  });
  return out.join('\n');
}
