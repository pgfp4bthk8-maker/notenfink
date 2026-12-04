// Intervalle erklären (seit 0.18.0, Wunsch des Nutzers 04.12.2026: erst erklären, dann abfragen – mit Klaviatur
// und wie man zählt). Für das Hör-Quiz ab Stufe 5 (js/ear.js, js/ear-view.js).
//
// Regel für Kinder: Man zählt die Notennamen vom unteren bis zum oberen Ton, beide mitgezählt.
// c – d – e = 3 Töne → Terz. Vorzeichen ändern den Namen nicht: c – es ist auch eine Terz (eine kleine).
// Damit das Zählen immer aufgeht, schreibt spellInterval() den oberen Ton passend zum unteren
// (c – es statt c – dis), und das Quiz nimmt als unteren Ton nur weiße Tasten.

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];   // Halbtöne über C
const DE = ['c', 'd', 'e', 'f', 'g', 'a', 'h'];

export const INTERVALS = {
  sekunde: { num: 2, name: 'Sekunde', semis: 2, ex: 'Zwei Nachbartöne. So fängt „Alle meine Entchen“ an.' },
  terz: { num: 3, name: 'Terz', semis: 4, ex: 'Einen Ton übersprungen – wie „Kuck-uck“ (nur abwärts). Groß (c – e) oder klein (c – es): beides ist eine Terz.' },
  quarte: { num: 4, name: 'Quarte', semis: 5, ex: 'Wie der Anfang von „O Tan-nen-baum“.' },
  quinte: { num: 5, name: 'Quinte', semis: 7, ex: 'Wie „Mor-gen kommt der Weih-nachts-mann“ – vom „Mor“ zum „kommt“.' },
  oktave: { num: 8, name: 'Oktave', semis: 12, ex: 'Derselbe Ton, einmal tief und einmal hoch – acht Töne weit.' },
};

// Weiße Taste? (MIDI)
export const isWhite = (m) => NATURAL.includes(((m % 12) + 12) % 12);
const letterIndex = (m) => NATURAL.indexOf(((m % 12) + 12) % 12);   // nur für weiße Tasten

// Deutscher Name mit Oktav-Strichen: 60 → c', 63 als es → es', 70 als b → b'
function deName(letter, acc, midi) {
  let n = DE[letter];
  if (acc === 1) n += 'is';
  if (acc === -1) n = letter === 6 ? 'b' : letter === 2 ? 'es' : letter === 5 ? 'as' : `${n}es`;
  const o = Math.floor((midi - acc) / 12) - 1;   // Oktave des Stammtons (ces/his kommen hier nicht vor)
  if (o >= 4) return n + "'".repeat(o - 3);
  return o === 3 ? n : n.toUpperCase();
}
function abcOf(letter, acc, midi) {
  const L = LETTERS[letter];
  const o = Math.floor((midi - acc) / 12) - 5;
  const name = o === 0 ? L : o > 0 ? L.toLowerCase() + "'".repeat(o - 1) : L + ','.repeat(-o);
  return (acc === 1 ? '^' : acc === -1 ? '_' : '') + name;
}

/**
 * Intervall ab einer weißen Taste: num = 2 … 8 (Sekunde … Oktave), semis = Halbtöne.
 * → { num, low, high } mit je { midi, letter (0–6 ab C), acc (-1, 0, 1), name (deutsch), abc }
 * und steps = die gezählten Töne [{ midi, letter, n }] (Stammtöne, der letzte mit Vorzeichen).
 */
export function spellInterval(root, num, semis) {
  const li = letterIndex(root);
  const top = root + semis;
  const steps = [];
  for (let k = 0; k < num; k++) {
    const letter = (li + k) % 7;
    const midi = root - NATURAL[li] + NATURAL[letter] + 12 * Math.floor((li + k) / 7);
    steps.push({ midi, letter, n: k + 1 });
  }
  const last = steps[steps.length - 1];
  const acc = top - last.midi;   // -1, 0 oder 1 bei den Intervallen hier
  last.midi = top;
  const note = (midi, letter, a) => ({ midi, letter, acc: a, name: deName(letter, a, midi), abc: abcOf(letter, a, midi) });
  return { num, low: note(root, li, 0), high: note(top, last.letter, acc), steps };
}

/**
 * Klaviatur als SVG. from/to = MIDI (werden auf ganze weiße Tasten erweitert).
 * marks: [{ midi, n?, hl? }] – n = Zählnummer auf der Taste, hl = Taste färben (die beiden Töne des Intervalls).
 */
export function keyboardSvg(from, to, marks = []) {
  while (!isWhite(from)) from--;
  while (!isWhite(to)) to++;
  const W = 40, H = 150, BW = 26, BH = 92;
  const whites = [];
  for (let m = from; m <= to; m++) if (isWhite(m)) whites.push(m);
  const xOf = new Map();
  whites.forEach((m, i) => xOf.set(m, i * W));
  const byMidi = new Map(marks.map((k) => [k.midi, k]));
  const out = [];
  for (const m of whites) {
    const k = byMidi.get(m), x = xOf.get(m);
    out.push(`<rect class="kb-w${k && k.hl ? ' hl' : k && k.n ? ' cnt' : ''}" x="${x + 1}" y="1" width="${W - 2}" height="${H - 2}" rx="5"/>`);
    if (k && k.n) out.push(`<circle class="kb-n${k.hl ? ' hl' : ''}" cx="${x + W / 2}" cy="${H - 22}" r="13"/><text class="kb-t" x="${x + W / 2}" y="${H - 17}" text-anchor="middle">${k.n}</text>`);
    if (m % 12 === 0) out.push(`<text class="kb-c" x="${x + W / 2}" y="${H - 44}" text-anchor="middle">${m === 60 ? "c'" : m === 72 ? "c''" : m === 84 ? "c'''" : 'c'}</text>`);
  }
  for (let m = from + 1; m < to; m++) {
    if (isWhite(m)) continue;
    const x = xOf.get(m - 1) + W - BW / 2, k = byMidi.get(m);
    out.push(`<rect class="kb-b${k && k.hl ? ' hl' : ''}" x="${x}" y="1" width="${BW}" height="${BH}" rx="4"/>`);
    if (k && k.n) out.push(`<circle class="kb-n${k.hl ? ' hl' : ''}" cx="${x + BW / 2}" cy="${BH - 18}" r="12"/><text class="kb-t" x="${x + BW / 2}" y="${BH - 13}" text-anchor="middle">${k.n}</text>`);
  }
  const width = whites.length * W;
  return `<svg class="kb" viewBox="0 0 ${width} ${H}" role="img" aria-label="Klaviatur">${out.join('')}</svg>`;
}

/** Klaviatur für ein Intervall: beide Töne gefärbt, alle gezählten Töne nummeriert. */
export function intervalKeyboard(iv) {
  const marks = iv.steps.map((s, i) => ({ midi: s.midi, n: s.n, hl: i === 0 || i === iv.steps.length - 1 }));
  const lo = Math.min(iv.low.midi, 60), hi = Math.max(iv.high.midi + 2, lo + 16);
  return keyboardSvg(lo, hi, marks);
}

/** Zähl-Zeile zum Mitlesen: „c' – d' – e' = 3 Töne → Terz“ */
export function countLine(iv, name) {
  const names = iv.steps.map((s, i) => (i === iv.steps.length - 1 ? iv.high.name : deName(s.letter, 0, s.midi)));
  return `${names.join(' – ')} = ${iv.num} Töne → ${name}`;
}
