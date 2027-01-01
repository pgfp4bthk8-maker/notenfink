// Begleiten mit der Gitarre (seit 0.55.0, Plan docs/plan-gitarre.md Schritt 3, Nutzer-Entscheidungen 18.12.2026):
// eigener Akkord-Lernpfad neben dem Melodie-Pfad – erst Mini-Akkorde mit Daumen-Abschlag auf jedem Schlag, dann
// volle Griffe, zuletzt Schlagmuster mit Ab- und Aufschlag. Lieder begleiten: Allein (still, bewertet),
// Mitspielen (die App spielt die Melodie, ohne Bewertung), Zusammen (Geschwister spielen die Melodie, still).
//
// Noten zum Begleiten: oben die Melodie (zum Mitsingen oder Mitlesen), darunter eine Zeile mit Schlag-Strichen
// (style=rhythm) und den Akkorden darüber; ↓ = Abschlag, ↑ = Aufschlag. Die Begleitung schreibt Claude Code selbst
// aus den Akkorden der Lieder (Regel 1: keine Sätze aus Büchern).
//
// Seit 0.89.0 (docs/plan-schlagmuster.md) gibt es daneben den Weg „Schlagmuster“ (js/strum.js): geübt auf einem einzigen
// Griff (Em), Übungen sm-<stufe>, Speicher profile.strum = { stage, unlocked } (darf fehlen). Lieder nehmen den
// Griff-Stand und ein wählbares Muster. Pfeile ↓ ↑ statt ⊓ V unter der Schlag-Zeile.
//
// Speicher: profile.acc = { stage, unlocked } (darf fehlen → Stufe 1; seit 0.55.0). Freigeschaltet wird wie im
// Melodie-Pfad: 3 Durchgänge „Akkordwechsel“ der höchsten Stufe mit mindestens 75 %.

import { FLUGELHORN } from './songs.js';
import { shapeById } from './guitar-chords.js';
import { parseChord } from './chords.js';
import { STRUM_STAGES, STRUM_MAX, stageKind, patternBar, patternStrums, patternRests } from './strum.js';
import { rngFrom, pick, isSteel } from './exercises.js';
import { inst } from './settings.js';

export const ACC_STAGES = [
  { title: 'Mini-C', chords: ['mini-c'], pattern: 1,
    explain: ['Ein Akkord sind mehrere Töne zusammen. Den Mini-C greift ein einziger Finger: der 1. Finger im 1. Bund der H-Saite.',
      'Mit dem Daumen über die drei dünnen Saiten (g, h, e) nach unten streichen – das ist ein Abschlag ↓. Auf jeden Schlag einmal, genau wenn der Ball landet.',
      'Die Schräg-Striche in der unteren Zeile zeigen, wann du anschlägst. Darüber steht der Akkord.'],
    steel: ['Ein Akkord sind mehrere Töne zusammen. Den Mini-C greift ein einziger Finger: der 1. Finger im 1. Bund der H-Saite.',
      'Das Plektrum locker zwischen Daumen und Zeigefinger halten und leicht über die drei dünnen Saiten (g, h, e) nach unten streichen – das ist ein Abschlag ↓. Auf jeden Schlag einmal, genau wenn der Ball landet.',
      'Die Schräg-Striche in der unteren Zeile zeigen, wann du anschlägst. Darüber steht der Akkord.',
      'Stahlsaiten drücken am Anfang an den Fingerkuppen. Das ist normal: lieber oft und kurz üben, und wenn es wehtut, eine Pause machen.'] },
  { title: 'Mini-G7 – der erste Wechsel', chords: ['mini-g7'],
    explain: ['Mini-G7: der 1. Finger im 1. Bund der e-Saite. Wieder nur die drei dünnen Saiten anschlagen.',
      'Von C nach G7 rutscht der Finger nur eine Saite weiter. Schon kurz vor dem neuen Takt umgreifen!',
      'Mit C und G7 kannst du schon Lieder begleiten: Kuckuck, Kommt ein Vogel geflogen und Lasst uns froh und munter sein.'] },
  { title: 'Mini-G', chords: ['mini-g'],
    explain: ['Mini-G: der 3. Finger im 3. Bund der e-Saite, die anderen Saiten leer.',
      'C, G und G7 sind die wichtigsten Akkorde in C-Dur – damit geht zum Beispiel Bruder Jakob.'] },
  { title: 'e-Moll', chords: ['em'],
    explain: ['e-Moll (Em) klingt ernster als Dur. Zwei Finger: 2. Finger im 2. Bund der A-Saite, 3. Finger im 2. Bund der D-Saite.',
      'Dafür darfst du alle sechs Saiten anschlagen – mit dem Daumen von der dicken E-Saite bis zur dünnen e-Saite.'],
    steel: ['e-Moll (Em) klingt ernster als Dur. Zwei Finger: 2. Finger im 2. Bund der A-Saite, 3. Finger im 2. Bund der D-Saite.',
      'Dafür darfst du alle sechs Saiten anschlagen – mit dem Plektrum in einem Zug von der dicken E-Saite bis zur dünnen e-Saite.'] },
  { title: 'Das volle C', chords: ['c'], full: ['C'],
    explain: ['Jetzt der große C-Akkord mit drei Fingern: 3. Finger im 3. Bund der A-Saite, 2. Finger im 2. Bund der D-Saite, 1. Finger im 1. Bund der H-Saite.',
      'Angeschlagen wird ab der A-Saite (die tiefe E-Saite bleibt still, × im Griffbild). Die Finger rund aufsetzen, damit die leeren Saiten klingen.'] },
  { title: 'Das volle G und G7', chords: ['g', 'g7'], full: ['G', 'G7'],
    explain: ['Volles G: 2. Finger im 3. Bund der tiefen E-Saite, 1. Finger im 2. Bund der A-Saite, 3. Finger im 3. Bund der e-Saite. Alle sechs Saiten anschlagen.',
      'G7 ist fast gleich – nur auf der e-Saite der 1. Finger im 1. Bund (und die anderen Finger rücken nach: 3 und 2 auf E- und A-Saite).'] },
  { title: 'Das kleine F', chords: ['f'],
    explain: ['F kommt in sehr vielen Liedern vor. Wir nehmen das kleine F ohne Barré: 3. Finger im 3. Bund der D-Saite, 2. Finger im 2. Bund der G-Saite und der 1. Finger flach über H- und e-Saite im 1. Bund.',
      'Nur die vier dünnen Saiten anschlagen. Das ist am Anfang schwer – erst langsam greifen, dann ein paar Mal anschlagen und lauschen, ob alle Saiten klingen.',
      'Mit C, F und G7 kannst du jetzt fast alle Lieder begleiten!'] },
  { title: 'a-Moll', chords: ['am'],
    explain: ['a-Moll (Am) sieht aus wie das volle E, nur eine Saite tiefer: 2. Finger im 2. Bund der D-Saite, 3. Finger im 2. Bund der G-Saite, 1. Finger im 1. Bund der H-Saite.',
      'Ab der A-Saite anschlagen.'] },
  { title: 'D und D7', chords: ['d', 'd7'],
    explain: ['D: 1. Finger im 2. Bund der G-Saite, 3. Finger im 3. Bund der H-Saite, 2. Finger im 2. Bund der e-Saite – ein kleines Dreieck. Nur die vier dünnen Saiten ab der D-Saite.',
      'D7: 2. Finger im 2. Bund der G-Saite, 1. Finger im 1. Bund der H-Saite, 3. Finger im 2. Bund der e-Saite.'] },
  { title: 'd-Moll', chords: ['dm'],
    explain: ['d-Moll (Dm): 2. Finger im 2. Bund der G-Saite, 3. Finger im 3. Bund der H-Saite, 1. Finger im 1. Bund der e-Saite. Ab der D-Saite anschlagen.'] },
  { title: 'Griffwechsel mit Ab-Auf', pattern: 3,
    explain: ['Griffe wechseln und dabei ein Schlagmuster spielen: auf Schlag 1 ein Abschlag ↓, auf Schlag 2 ein Abschlag und gleich danach ein Aufschlag ↑. Dann wieder von vorn.',
      'Zählen: „1 – 2 und – 3 – 4 und“. Die Hand schwingt dabei immer gleichmäßig auf und ab wie ein Pendel – beim Aufschlag nur die dünnen Saiten treffen.'] },
  { title: 'Griffwechsel im 3/4-Takt', meters: ['3/4'],
    explain: ['Im 3/4-Takt (wie beim Walzer): Abschlag auf 1, dann Ab-Auf auf 2 und Ab-Auf auf 3. Zählen: „1 – 2 und 3 und“.',
      'Die Eins ein bisschen kräftiger anschlagen – dann hört man den Walzer.'] },
  { title: 'A und E', chords: ['a', 'e', 'a7', 'e7'],
    explain: ['A: drei Finger nebeneinander im 2. Bund auf D-, G- und H-Saite. Ab der A-Saite anschlagen.',
      'E: 2. und 3. Finger im 2. Bund auf A- und D-Saite, 1. Finger im 1. Bund der G-Saite. Alle sechs Saiten.',
      'A7 und E7 entstehen, wenn du einen Finger weglässt – schau ins Griffbild.'] },
];
// „Normale Griffe“ statt Mini-Akkorde (seit 0.91.0, Nutzer-Wunsch 01.01.2027): gleiche Stufen und Nummern, nur andere Griffe
// und Texte. Speicher: profile.grips = 'voll' (darf fehlen → Mini zum Anfangen). Ab Stufe FULL_FROM gibt es keinen Unterschied mehr.
export const FULL_FROM = 6;
const C_TEXT = ACC_STAGES[4].explain, G_TEXT = ACC_STAGES[5].explain;
const FULL = {
  1: { title: 'Der C-Akkord', chords: ['c'],
    explain: ['Ein Akkord sind mehrere Töne zusammen. C: 3. Finger im 3. Bund der A-Saite, 2. Finger im 2. Bund der D-Saite, 1. Finger im 1. Bund der H-Saite.', C_TEXT[1],
      'Mit dem Daumen von der A-Saite bis zur dünnen e-Saite nach unten streichen – das ist ein Abschlag ↓. Auf jeden Schlag einmal, genau wenn der Ball landet.', ACC_STAGES[0].explain[2]],
    steel: ['Ein Akkord sind mehrere Töne zusammen. C: 3. Finger im 3. Bund der A-Saite, 2. Finger im 2. Bund der D-Saite, 1. Finger im 1. Bund der H-Saite.', C_TEXT[1],
      'Das Plektrum locker zwischen Daumen und Zeigefinger halten und von der A-Saite bis zur dünnen e-Saite nach unten streichen – das ist ein Abschlag ↓. Auf jeden Schlag einmal, genau wenn der Ball landet.', ...ACC_STAGES[0].steel.slice(2)] },
  2: { title: 'G7 – der erste Wechsel', chords: ['g7'],
    explain: ['G7: 3. Finger im 3. Bund der tiefen E-Saite, 2. Finger im 2. Bund der A-Saite, 1. Finger im 1. Bund der e-Saite. Alle sechs Saiten anschlagen.',
      'Von C nach G7 behalten die Finger ihre Form: 2 und 3 rücken eine Saite nach oben zu den dicken, der 1. Finger geht zur e-Saite. Schon kurz vor dem neuen Takt umgreifen!', ACC_STAGES[1].explain[2]] },
  3: { title: 'Der G-Akkord', chords: ['g'], explain: [G_TEXT[0], ACC_STAGES[2].explain[1]] },
  5: { title: 'C sicher wechseln', chords: ['c'],
    explain: ['C, G, G7 und e-Moll kennst du. Jetzt geht es darum, dass der Wechsel zum C rechtzeitig sitzt.', 'Tipp: Erst den 3. Finger auf die A-Saite setzen, die anderen kommen dann fast von selbst.'] },
  6: { title: 'G und G7 sicher wechseln', chords: ['g', 'g7'],
    explain: ['G und G7 kommen jetzt öfter dran. Schau beim Wechsel schon auf den nächsten Griff.', 'Tipp: Übe den Wechsel zuerst ohne Anschlagen, langsam hin und her.'] },
  7: { title: 'Das F', chords: ['f'],
    explain: [...ACC_STAGES[6].explain, 'Kannst du schon Barré greifen (ein Finger über alle Saiten)? Dann nimm ruhig das große F. Die App hört beides als F.'] },
};
const MINI = Object.fromEntries(Object.keys(FULL).map((n) => [n, { steel: undefined, ...ACC_STAGES[n - 1] }]));
let full = false;
export const fullGrips = () => full;
/** Griffart des Profils einschalten (bei jedem Ansichtswechsel aus app.js) */
export function setFullGrips(on) {
  if (full === !!on) return;
  full = !!on;
  Object.keys(FULL).forEach((n) => Object.assign(ACC_STAGES[n - 1], { steel: undefined }, (full ? FULL : MINI)[n]));
}
export const ACC_MAX = ACC_STAGES.length;
/** Erklärung einer Stufe; Western-Gitarre (seit 0.87.0): mit Plektrum statt Daumen */
export const accExplain = (st) => (isSteel() && st.steel) || st.explain;

/** Was in Stufe n bekannt ist: Griffe (je Akkord-Familie der passende Griff), Schlagmuster, Taktarten */
export function accConfig(n) {
  n = Math.max(1, Math.min(ACC_MAX, n));
  const byFamily = {};
  let pattern = 1;   // Schlagmuster-Stufe aus strum.js
  const meters = ['4/4'];
  for (let s = 1; s <= n; s++) {
    const st = ACC_STAGES[s - 1];
    (st.chords || []).forEach((id) => { const sh = shapeById(id); byFamily[sh.family] = sh; });
    if (st.pattern) pattern = st.pattern;
    if (st.meters) meters.push(...st.meters);
  }
  const st = ACC_STAGES[n - 1];
  return { n, byFamily, families: Object.keys(byFamily), pattern, meters, focus: (st.chords || []).map((id) => shapeById(id).family) };
}

// Akkord eines Lieds → Familie im Lernpfad (C7 und F7 gibt es nicht als Griff: C und F reichen zum Begleiten)
const FAMILY_OF = { C7: 'C', F7: 'F', Cmaj7: 'C', Fmaj7: 'F', G9: 'G7', Am7: 'Am', Dm7: 'Dm', Em7: 'Em' };
// Seit 0.93.0 auch Namen aus Akkordblättern: Gsus4 → G, F#m7 → F#m, Bdim → G7 (gleiche Töne), Basston zählt nicht
const ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export function chordFamily(name) {
  if (FAMILY_OF[name]) return FAMILY_OF[name];
  const c = parseChord(name);
  if (!c) return name;
  const s = c.suffix.replace(/[()]/g, '');
  if (/^(dim|°|ø|m7b5|m7\/?-5|min7b5)/.test(s)) return `${ROOTS[(c.semi + 8) % 12]}7`;
  const kind = /^(m(?!aj)|min|-)/.test(s) ? 'm' : /^(7|9|11|13)/.test(s) ? '7' : '', f = ROOTS[c.semi] + kind;
  return FAMILY_OF[f] || f;
}
/** Erste Begleit-Stufe, ab der alle Akkorde (Namen) bekannt sind – null = einer fehlt im Lernpfad */
export function accStageOf(names) {
  for (let n = 1; n <= ACC_MAX; n++) {
    const fam = accConfig(n).families;
    if (names.every((c) => fam.includes(chordFamily(c)))) return n;
  }
  return null;
}

// ---------- Speicher ----------
const posInt = (v) => (Number.isInteger(v) && v >= 1 ? v : 1);
export function accState(p) {
  const a = p && p.acc && typeof p.acc === 'object' ? p.acc : {};
  const unlocked = Math.min(ACC_MAX, Math.max(posInt(a.unlocked), posInt(a.stage)));
  return { stage: Math.min(posInt(a.stage), unlocked), unlocked };
}
export const ACC_UNLOCK_RUNS = 3;
export const ACC_UNLOCK_SHARE = 0.75;
export const accExerciseId = (n) => `ak-${n}`;
export const parseAccExercise = (id) => { const m = /^ak-(\d+)$/.exec(id || ''); const n = m ? Number(m[1]) : 0; return n >= 1 && n <= ACC_MAX ? n : null; };
export const accProgress = (d, pid, n) => d.log.filter((x) => x.p === pid && x.song === accExerciseId(n) && x.total && x.ok / x.total >= ACC_UNLOCK_SHARE).length;
/** Innerhalb von mutate nach einem Durchgang: neu freigeschaltete Begleit-Stufe oder null */
export function accUnlock(d, pid) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return null;
  const s = accState(p);
  if (s.unlocked >= ACC_MAX || accProgress(d, pid, s.unlocked) < ACC_UNLOCK_RUNS) return null;
  p.acc = { stage: s.stage, unlocked: s.unlocked + 1 };
  return s.unlocked + 1;
}
// Schlagmuster (seit 0.89.0). Ohne eigenen Stand: wer im Griffe-Weg schon die Muster-Stufen 11/12 hat, kann Ab – Ab-Auf.
export function strumState(p) {
  const a = p && p.strum && typeof p.strum === 'object' ? p.strum : { unlocked: accState(p).unlocked >= 11 ? 3 : 1 };
  const unlocked = Math.min(STRUM_MAX, Math.max(posInt(a.unlocked), posInt(a.stage)));
  return { stage: a.stage ? Math.min(posInt(a.stage), unlocked) : unlocked, unlocked };
}
export const strumExerciseId = (n) => `sm-${n}`;
export const parseStrumExercise = (id) => { const m = /^sm-(\d+)$/.exec(id || ''), n = m ? Number(m[1]) : 0; return n >= 1 && n <= STRUM_MAX ? n : null; };
export const strumProgress = (d, pid, n) => d.log.filter((x) => x.p === pid && x.song === strumExerciseId(n) && x.total && x.ok / x.total >= ACC_UNLOCK_SHARE).length;
/** Innerhalb von mutate nach einem Durchgang: neu freigeschaltete Muster-Stufe oder null */
export function strumUnlock(d, pid) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return null;
  const s = strumState(p);
  if (s.unlocked >= STRUM_MAX || strumProgress(d, pid, s.unlocked) < ACC_UNLOCK_RUNS) return null;
  p.strum = { stage: s.stage, unlocked: s.unlocked + 1 };
  return s.unlocked + 1;
}
export function setStrumStage(d, pid, n) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return;
  const s = strumState(p);
  p.strum = { stage: Math.max(1, Math.min(s.unlocked, n)), unlocked: s.unlocked };
}
/** Ergebnis des Einstiegstests übernehmen: nur nach oben freischalten, nie etwas wegnehmen */
export function placeGuitar(d, pid, { acc, strum }) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return;
  const a = accState(p), s = strumState(p), lim = (v, max) => Math.max(1, Math.min(max, v));
  if (acc) p.acc = { stage: lim(acc, ACC_MAX), unlocked: Math.max(a.unlocked, lim(acc, ACC_MAX)) };
  if (strum) p.strum = { stage: lim(strum, STRUM_MAX), unlocked: Math.max(s.unlocked, lim(strum, STRUM_MAX)) };
}
/** Innerhalb von mutate: an Stufe n üben (nur bis zur freigeschalteten) */
export function setAccStage(d, pid, n) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return;
  const s = accState(p);
  p.acc = { stage: Math.max(1, Math.min(s.unlocked, n)), unlocked: s.unlocked };
}

// ---------- Schlag-Zeile schreiben ----------
// Schlag-Striche auf der mittleren Linie (h'). Längen intern in Sechzehnteln, geschrieben in der Einheit L: des
// Stücks (lden = Nenner von L:, z. B. 8 für L:1/8) – abcjs übernimmt ein [L:…] mitten in der Zeile nicht.
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function lenText(len16, lden) {
  const num = len16 * lden, den = 16, g = gcd(num, den);
  const n = num / g, d = den / g;
  return d === 1 ? (n === 1 ? '' : String(n)) : `${n === 1 ? '' : n}/${d}`;
}
const strum = (t, lden, marks) => `${!marks ? '' : t.mute ? '"_✕"' : t.up ? '"_↑"' : '"_↓"'}${t.accent ? '!>!' : ''}B${lenText(t.len16, lden)}`;
const restTok = (len, lden) => (len >= 1 ? `z${lenText(len, lden)}` : '');

/**
 * Schläge eines Takts: beats = Anzahl Schläge, beat16 = Länge eines Schlags in Sechzehnteln, pattern = Stufe aus strum.js,
 * first = erster Schlag im Takt (Auftakt), full = Schläge eines vollen Takts, bar = wievielter Takt.
 * → [{ at16 (ab Taktanfang), len16, up, join (Balken zum vorigen), accent?, mute?, rest? }]; rest nur am Anfang eines angeschnittenen Takts
 */
// Taktart → Art des Musters (strum.js) und Länge einer Zelle in Sechzehnteln; null = ein Abschlag je Schlag (3/8 …)
export function patternMeter(beats, beat16) {
  if (beat16 === 4 && beats >= 2 && beats <= 4) return { kind: beats, cell: 2, per: 2 };
  if (beat16 === 6 && beats === 2) return { kind: 6, cell: 2, per: 3 };
  if (beat16 === 8 && beats === 2) return { kind: 4, cell: 4, per: 2, half: true };   // 2/2: ein Muster über zwei Takte
  return null;
}
export function barStrums(beats, beat16, pattern, { first = 0, full = beats, bar = 0 } = {}) {
  const pm = patternMeter(full, beat16), whole = pm && patternBar(pattern, pm.kind, pm.half ? bar >> 1 : bar);
  const pat = whole && (pm.half ? whole.slice((bar & 1) * 4, (bar & 1) * 4 + 4) : whole);
  if (!pat) return Array.from({ length: beats }, (_, b) => ({ at16: b * beat16, len16: beat16, up: false }));
  const out = patternStrums(pat.slice(first * pm.per, (first + beats) * pm.per))
    .map((x) => ({ ...x, at16: x.at * pm.cell, len16: x.len * pm.cell, join: (x.at * pm.cell) % beat16 !== 0 }));
  if (!out.length) return [{ at16: 0, len16: beats * beat16, up: false }];
  return out[0].at16 ? [{ at16: 0, len16: out[0].at16, rest: true }, ...out] : out;
}
/** Eine Zeile Schlag-ABC: tokens = [{ chord?, len16, up, join, accent, mute, rest }] → Text (Achtel-Paare mit Balken) */
export function strumLine(tokens, lden = 16, arrows = false) {
  let out = '';
  const marks = arrows || tokens.some((t) => t.up || t.mute);   // Pfeile nur bei Schlagmustern
  tokens.forEach((t, i) => {
    if (t.bar) { out += t.bar; return; }
    const prev = tokens[i - 1];
    const join = prev && !prev.bar && !prev.rest && !t.rest && prev.len16 < 4 && t.len16 < 4 && t.join;
    if (!join && !/\s$/.test(out)) out += ' ';
    out += (t.chord ? `"${t.chord}"` : '') + (t.rest ? restTok(t.len16, lden) : strum(t, lden, marks));
  });
  return out;
}

// ---------- Übung „Akkordwechsel“ ----------
/**
 * 8 Takte (bei 3/4 auch 8), je Takt ein Akkord; das Neue der Stufe kommt mindestens dreimal vor.
 * → Lied-Objekt { id, title, qpm, abc, strums: [{ pos (Ganze ab Musikbeginn), chord, family, up }], chords: [Familien] }
 */
export function makeAccExercise(n, seed, pattern = 0, fixed = null) {   // fixed = feste Griff-Folge (Einstiegstest)
  const cfg = accConfig(n), pat = pattern || cfg.pattern;
  const rng = rngFrom(seed * 104729 + n * 17);
  const meter = !fixed && cfg.meters.includes('3/4') && rng() < 0.6 ? '3/4' : '4/4';
  const beats = meter === '3/4' ? 3 : 4;
  const fams = cfg.families;
  const focus = cfg.focus.length ? cfg.focus : fams.slice(-1);
  let seq = fixed;
  for (let tries = 0; !fixed && tries < 40; tries++) {
    const q = [fams.includes('C') ? 'C' : pick(rng, fams)];
    for (let k = 1; k < 8; k++) {
      const others = fams.filter((f) => f !== q[k - 1]);
      const pool = others.length ? others : fams;
      const fpool = pool.filter((f) => focus.includes(f));
      q.push(fpool.length && rng() < 0.5 ? pick(rng, fpool) : pick(rng, pool));
    }
    if (fams.includes('C') && q[6] !== 'C') q[7] = 'C';
    seq = q;
    if (fams.length === 1 || seq.filter((x) => focus.includes(x)).length >= 3) break;
  }
  const strums = [];
  const lines = [];
  let line = [];
  seq.forEach((fam, bar) => {
    barStrums(beats, 4, pat, { bar }).forEach((x, k) => {
      line.push({ ...x, chord: k === 0 ? fam : '' });
      strums.push({ pos: (bar * beats * 4 + x.at16) / 16, chord: fam, family: fam, up: x.up });
    });
    line.push({ bar: bar === seq.length - 1 ? ' |]' : ' |' });
    if (bar % 4 === 3) { lines.push(strumLine(line, 16, pat > 1)); line = []; }
  });
  const used = [...new Set(seq)];
  return {
    id: accExerciseId(n), title: `Akkordwechsel · Stufe ${n}`, group: 'begleiten', qpm: pat > 1 ? 72 : 76, beats, cell: 1 / 8, pattern: pat,
    key: 'C-Dur', signs: 'keine', range: '', source: 'Übung von Notenfink – mit „🎲 Neue Akkorde“ jedes Mal anders', check: false,
    abc: `X:1\nM:${meter}\nL:1/16\n%%MIDI chordprog 24\n%%MIDI bassprog 24\nV:S style=rhythm\n%%MIDI program 24\nK:C\n${lines.map((l) => `[V:S] ${l}`).join('\n')}\n`,
    strums, chords: used, acc: { stage: n, exercise: true },
  };
}

// ---------- Übung „Schlagmuster“ (seit 0.89.0) ----------
/** 8 Takte ein Muster auf e-Moll; rests = Luftschläge, in denen nichts klingen darf → Lied-Objekt wie makeAccExercise */
export function makeStrumExercise(n, bars = 8) {
  const st = STRUM_STAGES[n - 1], kind = stageKind(n), six = kind === 6, beats = six ? 2 : kind, beat16 = six ? 6 : 4, strums = [], rests = [], lines = [];
  let line = [];
  for (let bar = 0; bar < bars; bar++) {
    barStrums(beats, beat16, n, { bar }).forEach((x, k) => {
      line.push({ ...x, chord: bar === 0 && k === 0 ? 'Em' : '' });
      strums.push({ pos: (bar * beats * beat16 + x.at16) / 16, chord: 'Em', family: 'Em', up: x.up, accent: x.accent, mute: x.mute });
    });
    patternRests(patternBar(n, kind, bar)).forEach((e) => rests.push({ pos: (bar * beats * beat16 + e * 2) / 16 }));
    line.push({ bar: bar === bars - 1 ? ' |]' : ' |' });
    if (bar % 4 === 3) { lines.push(strumLine(line, 16, true)); line = []; }
  }
  return {
    id: strumExerciseId(n), title: `Schlagmuster · Stufe ${n}`, group: 'begleiten', qpm: six ? 78 : 72, beats: kind, cell: 1 / 8, pattern: n,
    key: 'e-Moll', signs: 'keine', range: '', source: 'Übung von Notenfink', check: false,
    abc: `X:1\nM:${st.meter || '4/4'}\nL:1/16\nV:S style=rhythm\n%%MIDI program 24\nK:C\n${lines.map((l) => `[V:S] ${l}`).join('\n')}\n`,
    strums, rests, chords: ['Em'],
  };
}

// ---------- Lied begleiten ----------
/** Verschiebung der Melodie beim Abspielen: eine Oktave tiefer, wenn sie sonst schrill hoch läge und unten Platz ist (Klänge: MIDI 52–79) */
function melodyDrop(tune) {
  const p = tune.setUpAudio({ chordsOff: true }).tracks.flat().filter((e) => e.cmd === 'note').map((e) => e.pitch);
  return Math.max(...p) > 76 && Math.min(...p) - 12 >= 52 ? -12 : 0;
}

/**
 * Begleitung zu einem Lied (Gitarren-Fassung aus guitar-songs.js, Akkorde in C-Dur): Melodie oben (Stimme M, Akkorde
 * entfernt), Schlag-Zeile unten (Stimme S, Zeile für Zeile). Schläge: je Schlag der Taktart einer (6/8, 2/2: je
 * punktierte Viertel bzw. Halbe) oder das Schlagmuster (pattern = Stufe aus strum.js). Akkord = der zuletzt notierte vor dem Schlag.
 * → { abc, strums, chords } oder null (unlesbar)
 */
export function songAccompaniment(song, pattern = 1) {
  const ABCJS = window.ABCJS;
  let tune;
  try { tune = ABCJS.parseOnly(song.abc)[0]; } catch (e) { return null; }
  const meter = tune.getMeterFraction();
  const barW = meter.num / meter.den;
  const beatW = meter.den === 8 && meter.num % 3 === 0 ? 3 / 8 : meter.num === 2 && meter.den === 2 ? 1 / 2 : 1 / meter.den;
  const beat16 = Math.round(beatW * 16);
  const pm = patternMeter(Math.round(barW / beatW), beat16), patterned = !!pm && pattern > 1;
  const lm = /^L:\s*1\/(\d+)/m.exec(song.abc);
  const lden = lm ? Number(lm[1]) : 8;
  // Zeilen des ABC-Textes nach K: (Musikzeilen); müssen zu den gelesenen Zeilen passen
  const text = song.abc.split('\n');
  const kAt = text.findIndex((l) => /^K:/.test(l));
  const head = text.slice(0, kAt + 1);
  const body = text.slice(kAt + 1).filter((l) => l.trim() && !/^%/.test(l) && !/^[A-Za-z]:/.test(l));
  const musicLines = tune.lines.filter((l) => l.staff);
  if (body.length !== musicLines.length) return null;
  let pos = 0, chord = null, first = true, barNo = 0, pickupLen = 0;
  const strums = [], outLines = [], chords = new Set();
  musicLines.forEach((ml, li) => {
    // Takte dieser Zeile: Länge und Akkordwechsel (Position im Takt, in Ganzen)
    const bars = [];
    let cur = { len: 0, changes: [] };
    ml.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'bar') { if (cur.len > 1e-9 || cur.changes.length) bars.push(cur); cur = { len: 0, changes: [] }; return; }
      if (e.el_type !== 'note') return;
      (e.chord || []).filter((c) => c.position === 'default' && /^[A-H]/.test(c.name)).forEach((c) => cur.changes.push({ at: cur.len, name: c.name }));
      cur.len += (e.duration || 0) * (e.tripletMultiplier || 1);
    });
    if (cur.len > 1e-9) bars.push(cur);
    const toks = [];
    bars.forEach((b, bi) => {
      const pickup = first && b.len < barW - 1e-6;
      if (pickup) pickupLen = b.len;
      const n = Math.floor(b.len / beatW + 1e-6);
      const lead = pickup ? b.len - n * beatW : 0;          // Auftakt: Schläge vom Taktende her
      const tail = pickup ? 0 : b.len - n * beatW;
      if (lead > 1e-6) toks.push({ rest: true, len16: Math.round(lead * 16) });
      const beatsIn = Math.round(barW / beatW);
      barStrums(n, beat16, pattern, { first: pickup ? beatsIn - n : 0, full: beatsIn, bar: pickup ? 0 : barNo++ }).forEach((x) => {
        if (x.rest) { toks.push({ rest: true, len16: x.len16 }); return; }
        const at = lead + x.at16 / 16;
        b.changes.filter((c) => c.at <= at + 1e-6).forEach((c) => { chord = c.name; });
        if (!chord) { toks.push({ rest: true, len16: x.len16 }); return; }
        const show = !toks.some((t) => !t.rest && !t.bar) || toks.filter((t) => !t.bar && !t.rest).slice(-1)[0].name !== chord;
        toks.push({ ...x, chord: show ? chord : '', name: chord });
        strums.push({ pos: pos + at, chord, family: chordFamily(chord), up: x.up, accent: x.accent, mute: x.mute });
        chords.add(chord);
      });
      // Akkordwechsel nach dem letzten Schlag im Takt (z. B. mitten im Schlag) gelten ab dem nächsten
      b.changes.forEach((c) => { chord = c.name; });
      if (tail > 1e-6) toks.push({ rest: true, len16: Math.round(tail * 16) });
      const raw = body[li];
      const end = bi === bars.length - 1 && /\|\]\s*$/.test(raw) ? ' |]' : ' |';
      toks.push({ bar: end });
      pos += b.len;
      first = false;
    });
    outLines.push(strumLine(toks, lden, patterned));
  });
  const strip = (l) => l.replace(/"([^"]*)"/g, (all, t) => (/^[\^_<>@]/.test(t) ? all : ''));
  // Stimmen wie in duets.js: V:-Zeile vor jeder Musikzeile, beim ersten Mal mit Namen und Klang (%%MIDI program).
  // Klang: Melodie immer Flügelhorn (Rückmeldung des Nutzers 01.01.2027: Trompete schrill, die Lieder liegen hier bis zu
  // 9 Halbtöne höher als bei der Trompete), sehr hohe Lieder eine Oktave tiefer; Akkorde beim Vorspielen Gitarre
  const kLine = head[head.length - 1].replace(/\s*clef=\S+/, '');
  const out = [...head.slice(0, -1).filter((l) => !/^V:/.test(l)), `%%MIDI chordprog ${inst().program}`, `%%MIDI bassprog ${inst().program}`, kLine];
  body.forEach((l, i) => {
    if (i === 0) out.push('V:M name="Melodie"', `%%MIDI program ${FLUGELHORN}`, `%%MIDI transpose ${melodyDrop(tune)}`); else out.push('V:M');
    out.push(strip(l));
    if (i === 0) out.push('V:S name="Gitarre" style=rhythm', `%%MIDI program ${inst().program}`, '%%MIDI transpose 0'); else out.push('V:S');
    out.push(outLines[i]);
  });
  const abc = out.join('\n');
  return { abc, strums, chords: [...chords], pickup: pm ? (pickupLen * 16) / pm.cell : 0, beats: pm ? pm.kind : 0, cell: pm ? pm.cell / 16 : 0 };   // beats = Art des Musters (strum.js), 0 = hier passt keins; cell = Länge einer Zelle, pickup = Zellen im Auftakt
}
