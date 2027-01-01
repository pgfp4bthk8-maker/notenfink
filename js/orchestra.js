// Orchester-Begleitung (seit 0.75.0, Plan docs/plan-orchester.md, Nutzer-Entscheidungen 29.12.2026): Das Kind ist
// Solist (Stimme A eines Duetts), die App spielt das Orchester. Angezeigt wird nur die eigene Stimme, davor ein
// Vorspiel aus Pausentakten. Die Orchesterstimmen hat Claude Code selbst geschrieben (nur gemeinfreie Melodien).
//
// Schreibweise: ABC in derselben Tonart wie das Lied (B-Noten), klingt einen Ganzton tiefer (%%MIDI transpose -2).
// octave: Stimme klingt so viele Oktaven höher/tiefer als geschrieben (Kontrabass, Tuba).
// gain: Schlagwerk klingt in der Sammlung etwa fünfmal leiser als Bläser – die Stimme spielt deshalb mehrfach übereinander.
// Jede Stimme hat je Abschnitt des Stücks einen Eintrag (4 Takte, null = Pause). Lautstärke über p, mf, f …
// Klangbereiche der MP3 (klingend, MIDI): RANGES – jede Note muss darin liegen, sonst bricht abcjs das Laden ab.

import { PERC, dyn, MORE } from './orchestra-scores.js';   // sieben weitere Stücke (seit 0.76.0)
import { xmasOrchestra } from './orchestra-xmas.js';   // Weihnachtslieder (seit 0.107.0)
import { walkNotes } from './concert.js';

const T = -2;   // B-Noten → klingend

/** Klänge des Orchesters: General-MIDI-Programm → [Ordner, tiefster, höchster Ton] (auch für sw.js und Prüfungen) */
export const RANGES = {
  9: ['glockenspiel', 72, 108],   // selbst gerechnet (tools/make-bells.py)
  42: ['cello', 36, 69], 43: ['contrabass', 28, 55], 46: ['orchestral_harp', 36, 88], 47: ['timpani', 36, 60],
  48: ['string_ensemble_1', 43, 88], 56: ['trumpet', 52, 79], 57: ['trombone', 40, 67], 58: ['tuba', 28, 55],
  60: ['french_horn', 41, 77], 68: ['oboe', 58, 86], 70: ['bassoon', 34, 67], 71: ['clarinet', 50, 82],
  73: ['flute', 60, 91], [PERC]: ['percussion', 36, 83],
};

// ---------- In der Halle des Bergkönigs ----------
// Aufbau wie bei Grieg: leise im Bass beginnen, bei jeder Wiederholung kommen Instrumente dazu, am Ende spielen alle.
// Abschnitte: Vorspiel, A1, A2, B1, B2, A3, A4 (je 4 Takte). A = a-Moll (Takt 2 rückt H-Dur und B-Dur dazwischen), B = E-Dur.
const BK = (() => {
  const end = 'C,2 E,2 A,,2 z2 |';                     // Schluss im letzten Takt
  const bassA = 'A,,2 E,2 A,,2 E,2 | B,,2 ^F,2 _B,,2 =F,2 | A,,2 E,2 A,,2 E,2 | ';
  const bass = { A: `${bassA}C,2 G,2 C,2 G,2 |`, B: 'E,2 B,,2 E,2 B,,2 | E,2 B,,2 E,2 B,,2 | E,2 B,,2 E,2 B,,2 | E,2 B,,2 E,2 z2 |', end: bassA + end };
  const pump = 'A,,2 E,2 A,,2 E,2 | A,,2 E,2 A,,2 E,2 | A,,2 E,2 A,,2 E,2 | A,,2 E,2 A,,2 E,2 |';
  // Nachschläge: Akkord auf „und“
  const off = (c, n) => Array(n).fill(`z${c}`).join(' ');
  const Am = '[A,CE]', H = '[B,^D^F]', Bb = '[_B,=D=F]', C = '[CEG]', E = '[^G,B,E]', E5 = '[^G,CE]';
  const offA = `${off(Am, 4)} | ${off(H, 2)} ${off(Bb, 2)} | ${off(Am, 4)} | `;
  const chop = { A: `${offA}${off(C, 4)} |`, B: `${off(E, 4)} | ${off(E5, 2)} ${off(E, 2)} | ${off(E, 4)} | ${off(E5, 2)} ${E}2 z2 |`,
    end: `${offA}z${C} z${Am} ${Am}2 z2 |` };
  // dieselben Nachschläge für die Posaunen, tiefer und nur zwei Töne
  const lowA = `${off('[A,,E,]', 4)} | ${off('[B,,^F,]', 2)} ${off('[_B,,=F,]', 2)} | ${off('[A,,E,]', 4)} | `;
  const low = { B: `${off('[B,,E,]', 4)} | ${off('[C,E,]', 2)} ${off('[B,,E,]', 2)} | ${off('[B,,E,]', 4)} | ${off('[C,E,]', 2)} [B,,E,]2 z2 |`,
    A: `${lowA}${off('[C,G,]', 4)} |`, end: `${lowA}z[C,G,] z[A,,E,] [A,,E,]2 z2 |` };
  // Gegenstimme: sinkt in Halbtönen, während die Melodie steigt
  const sink = 'e4 e4 | ^d4 =d4 | c4 c4 | e4 g2 z2 |', sinkEnd = 'e4 e4 | ^d4 =d4 | c4 c4 | e2 e2 e2 z2 |';
  const sinkLow = 'E4 E4 | ^D4 =D4 | C4 C4 | E4 G2 z2 |';
  const high = 'e\'4 e\'4 | ^d\'4 =d\'4 | c\'4 c\'4 | e\'4 g\'2 z2 |';
  const trem = (n) => `${n}${n}${n}${n}`;
  const tremUp = `${trem('[ce]')} ${trem('[ce]')} | ${trem('[B^d]')} ${trem('[_B=d]')} | ${trem('[Ac]')} ${trem('[Ac]')} | [ce]2 [ce]2 [ce]2 z2 |`;
  const hornA = '[A,E]4 [A,E]4 | [B,^F]4 [_B,=F]4 | [A,E]4 [CE]4 | ';
  const harp = (a, b) => `${a} ${a} | ${b[0]} ${b[1]} | ${a} ${a} | `;
  const arp = harp('A,/C/E/A/ c/A/E/C/', ['B,/^D/^F/B/ ^d/B/F/D/', '_B,/=D/=F/_B/ =d/B/F/D/']);
  // Bläser-Tupfer im E-Dur-Teil
  const stab = 'b2 z2 b2 z2 | c\'2 z2 b2 z2 | b2 z2 b2 z2 | c\'2 z2 b2 z2 |';
  const stabLow = '^g2 z2 ^g2 z2 | ^g2 z2 ^g2 z2 | ^g2 z2 ^g2 z2 | ^g2 z2 ^g2 z2 |';
  const boom = (n) => `${n}2 z2 ${n}2 z2 | `;
  const p = 'p', mp = 'mp', mf = 'mf', f = 'f', ff = 'ff';
  return {
    intro: 'z2 z2 z2 z2 | '.repeat(4), bars: 4, rest: 'z8 | z8 | z8 | z8 |',   // Viertelpausen: Das Kind kann jeden Schlag mitzählen
    voices: [
      { name: 'Flöte', program: 73, pan: -0.2, music: [null, null, `z8 | z8 | z8 | !${mp}!z6 b/^d'/e'/^g'/ |`, null, dyn(mf, stab), dyn(f, high), dyn(ff, high.replace('e\'4 g\'2 z2', 'e\'2 e\'2 e\'2 z2'))] },
      { name: 'Oboe', program: 68, pan: 0.2, music: [null, null, null, dyn(mp, stabLow), dyn(mf, stabLow), dyn(mf, sink), dyn(f, sinkEnd)] },
      { name: 'Klarinette', program: 71, pan: -0.1, music: [null, null, dyn(p, sinkLow), null, dyn(mp, chop.B), dyn(mf, sinkLow), dyn(f, sink.replace('e4 g2 z2', 'e2 c2 c2 z2'))] },
      { name: 'Fagott', program: 70, pan: 0.15, music: [dyn(p, pump), dyn(p, bass.A), dyn(p, bass.A), dyn(mp, bass.B), dyn(mf, bass.B), dyn(f, bass.A), dyn(f, bass.end)] },
      { name: 'Horn', program: 60, pan: -0.4, music: [null, null, null, dyn(p, '[B,E]4 [B,E]4 | [CE]4 [B,E]4 | [B,E]4 [B,E]4 | [CE]4 [B,E]2 z2 |'), dyn(mp, '[B,E]4 [B,E]4 | [CE]4 [B,E]4 | [B,E]4 [B,E]4 | [CE]4 [B,E]2 z2 |'),
        dyn(mf, `${hornA}[CG]4 [CG]4 |`), dyn(f, `${hornA}[CG]2 [CE]2 [CE]2 z2 |`)] },
      { name: 'Trompeten', program: 56, pan: 0.35, music: [null, null, null, null, null, null, dyn(mp, `${off('[ce]', 4)} | ${off('[B^d]', 2)} ${off('[_B=d]', 2)} | ${off('[Ac]', 4)} | z[ce] z[ce] [ce]2 z2 |`)] },
      { name: 'Posaunen', program: 57, pan: 0.45, music: [null, null, null, null, dyn(mp, low.B), dyn(mf, low.A), dyn(f, low.end)] },
      { name: 'Tuba', program: 58, octave: -1, pan: 0.3, music: [null, null, null, null, null, dyn(mf, bass.A), dyn(f, bass.end)] },
      { name: 'Pauken', program: 47, pan: 0.1, gain: 4, music: [dyn(p, `${boom('A,,')}z8 | ${boom('A,,')}z8 |`), dyn(p, 'A,,2 z6 | z8 | A,,2 z6 | C,2 z2 C,2 z2 |'), dyn(p, `${boom('A,,')}B,,2 z6 | ${boom('A,,')}C,2 z2 C,2 z2 |`),
        dyn(mp, boom('E,').repeat(4)), dyn(mf, `${boom('E,').repeat(3)}E,2 z2 E,/E,/E,/E,/ E,/E,/E,/E,/ |`),
        dyn(f, `${boom('A,,')}B,,2 z2 _B,,2 z2 | ${boom('A,,')}C,2 z2 C,/C,/C,/C,/ C,/C,/C,/C,/ |`), dyn(ff, `${boom('A,,')}B,,2 z2 _B,,2 z2 | ${boom('A,,')}C,2 E,/E,/E,/E,/ A,,2 z2 |`)] },
      // Schlagzeug: C,, = große Trommel, D,, = kleine Trommel, ^C, und A, = zwei Becken, a = Triangel
      { name: 'Große Trommel', program: PERC, pan: 0, gain: 4, music: [null, null, null, dyn(mp, 'C,,2 z6 | '.repeat(4)), dyn(mf, 'C,,2 z2 C,,2 z2 | '.repeat(4)), dyn(f, 'C,,2 z2 C,,2 z2 | '.repeat(4)), dyn(ff, `${'C,,2 z2 C,,2 z2 | '.repeat(3)}C,,2 C,,2 C,,2 z2 |`)] },
      { name: 'Kleine Trommel', program: PERC, pan: -0.15, gain: 2, music: [null, null, null, null, dyn(p, `${'z2 D,,2 z2 D,,2 | '.repeat(3)}z2 D,,2 z2 D,,/D,,/D,,/D,,/ |`),
        dyn(mf, `${'z2 D,,2 z2 D,,D,, | '.repeat(3)}z2 D,,2 D,,/D,,/D,,/D,,/ D,,/D,,/D,,/D,,/ |`), dyn(f, `${'D,,D,,/D,,/ D,,2 D,,D,,/D,,/ D,,2 | '.repeat(3)}D,,/D,,/D,,/D,,/ D,,/D,,/D,,/D,,/ D,,2 z2 |`)] },
      { name: 'Triangel', program: PERC, pan: -0.4, gain: 2, music: [null, null, dyn(p, 'z8 | z8 | z8 | z6 a2 |'), null, dyn(mp, 'z2 a2 z2 a2 | '.repeat(4)), null, null] },
      { name: 'Becken', program: PERC, pan: 0.2, gain: 4, music: [null, null, null, null, dyn(p, 'z8 | z8 | z8 | z6 ^C,2 |'), dyn(mf, '^C,2 z6 | z8 | ^C,2 z6 | z8 |'), dyn(f, '^C,2 z6 | ^C,2 z2 ^C,2 z2 | ^C,2 z6 | ^C,2 z2 [^C,A,]2 z2 |')] },
      { name: 'Harfe', program: 46, pan: -0.5, music: [dyn(p, `z8 | z8 | ${off(Am, 4)} | ${off(Am, 4)} |`), dyn(mp, chop.A), dyn(mp, chop.A), dyn(mf, chop.B), dyn(mf, chop.B),
        dyn(f, `${arp}C/E/G/c/ e/c/G/E/ C/E/G/c/ e/c/G/E/ |`), dyn(f, `${arp}C/E/G/c/ e/c/A/E/ A,2 z2 |`)] },
      { name: 'Geigen', program: 48, pan: -0.35, music: [null, null, null, dyn(p, chop.B), dyn(mp, chop.B), dyn(f, sink), dyn(f, tremUp)] },
      { name: 'Bratschen', program: 48, pan: 0.05, music: [null, null, dyn(p, chop.A), null, dyn(mp, chop.B), dyn(mp, chop.A), dyn(mf, chop.end)] },
      { name: 'Celli', program: 42, pan: 0.25, music: [dyn(p, pump), dyn(p, bass.A), dyn(mp, bass.A), dyn(mp, bass.B), dyn(mf, bass.B), dyn(f, bass.A), dyn(ff, bass.end)] },
      { name: 'Kontrabass', program: 43, octave: -1, pan: 0.3, music: [dyn(mp, pump), dyn(mp, bass.A), dyn(mp, bass.A), dyn(mf, bass.B), dyn(mf, bass.B), dyn(f, bass.A), dyn(ff, bass.end)] },
    ],
  };
})();

// ---------- Ode an die Freude ----------
// Wie bei Beethoven: leise mit tiefen Streichern beginnen, dann Gegenstimme (Fagott, Geigen), am Schluss das volle Orchester
// mit großer Trommel, Becken und Triangel. Abschnitte: Vorspiel, A1, A2, B, A3 (je 4 Takte), notiert in F-Dur.
const ODE = (() => {
  const p = 'p', mp = 'mp', mf = 'mf', f = 'f', ff = 'ff';
  const pad = {
    intro: '[A,CF]8 | [B,DF]8 | [G,CE]8 | [B,CE]8 |',
    A1: '[A,CF]8 | [G,CE]8 | [A,CF]8 | [G,CE]8 |',
    A2: '[A,CF]8 | [G,CE]8 | [A,CF]8 | [G,CE]4 [A,CF]4 |',
    B: '[G,CE]4 [A,CF]4 | [G,CE]4 [A,CF]4 | [G,CE]4 [A,CF]2 [G,CE]2 | [A,CF]2 [G,=B,F]2 [G,CE]2 [_B,CE]2 |',
  };
  const bass = {
    intro: 'F,8 | B,,8 | C,8 | C,8 |',
    A1: 'F,8 | C4 C,4 | F,4 A,4 | C,4 C,4 |',
    A2: 'F,2 C2 F,2 A,2 | C2 G,2 E,2 C,2 | F,2 C2 A,2 F,2 | C,2 C,2 F,4 |',
    B: 'C,2 E,2 F,4 | C,2 E,2 F,4 | C,2 E,2 F,2 C,2 | F,2 G,2 C,2 B,2 |',
    A3: 'F,2 C2 F,2 A,2 | C,2 E,2 G,2 C2 | F,2 C2 A,2 F,2 | C,2 C,2 F,4 |',
  };
  const counter = 'F2 E2 D2 C2 | C2 D2 C2 B,2 | A,2 D2 C2 F,2 | C2 B,2 A,4 |';
  const above = 'f2 f2 g2 a2 | a2 g2 f2 e2 | c2 c2 e2 f2 | e3 c c4 |';
  const high = 'f\'2 f\'2 g\'2 a\'2 | a\'2 g\'2 f\'2 e\'2 | c\'2 c\'2 e\'2 f\'2 | e\'3 c\' c\'4 |';
  const run = 'fcAc fcAc | ecGc ecGc | fcAc fcAc | ecGc f4 |';
  const harp = { A: 'F,CFA cAFC | G,CEG cGEC | F,CFA cAFC | G,CEG cGEC |', end: 'F,CFA cAFC | G,CEG cGEC | F,CFA cAFC | G,CEG [FAcf]4 |' };
  return {
    intro: 'z2 z2 z2 z2 | '.repeat(4), bars: 4, rest: 'z8 | z8 | z8 | z8 |',
    voices: [
      { name: 'Flöte', program: 73, pan: -0.2, music: [null, null, null, dyn(mp, 'z4 c\'4 | z4 c\'4 | z4 c\'2 c\'2 | c\'2 =b2 c\'4 |'), dyn(f, high)] },
      { name: 'Oboe', program: 68, pan: 0.2, music: [null, null, null, dyn(mp, 'e4 f4 | e4 f4 | e4 f2 e2 | f2 f2 e4 |'), dyn(mf, above)] },
      { name: 'Klarinette', program: 71, pan: -0.1, music: [dyn(p, 'z8 | z8 | z8 | c2 B2 G2 E2 |'), null, dyn(p, 'C4 F4 | E4 C4 | C4 F4 | E4 F4 |'), dyn(mp, 'EGEG FAFA | EGEG FAFA | EGEG FAEG | F2 =B,2 C2 E2 |'), dyn(mf, 'FAFA FAFA | EGEG EGEG | FAFA FAFA | EGEG F4 |')] },
      { name: 'Fagott', program: 70, pan: 0.15, music: [null, null, dyn(mp, counter), dyn(mp, bass.B), dyn(f, bass.A3)] },
      { name: 'Horn', program: 60, pan: -0.4, music: [dyn(p, 'z4 F2 C2 | D4 F4 | E2 F2 G4 | z8 |'), null, dyn(p, '[CF]8 | [CE]8 | [CF]8 | [CE]4 [CF]4 |'), dyn(mp, '[CE]4 [CF]4 | [CE]4 [CF]4 | [CE]4 [CF]2 [CE]2 | [CF]2 [DF]2 [CE]4 |'), dyn(f, '[FA]4 [FA]2 [FA]2 | [EG]4 [EG]2 [EG]2 | [FA]4 [FA]2 [FA]2 | [EG]4 [FA]4 |')] },
      { name: 'Trompeten', program: 56, pan: 0.35, music: [null, null, null, null, dyn(mp, 'c2 cc c2 c2 | c2 cc c2 c2 | c2 cc c2 c2 | c2 cc c4 |')] },
      { name: 'Posaunen', program: 57, pan: 0.45, music: [null, null, null, dyn(p, '[G,C]4 [A,C]4 | [G,C]4 [A,C]4 | [G,C]4 [A,C]2 [G,C]2 | [A,C]2 [G,D]2 [G,C]4 |'), dyn(mf, '[F,C]4 [F,C]4 | [G,C]4 [G,C]4 | [F,C]4 [A,C]4 | [G,C]4 [F,C]4 |')] },
      { name: 'Tuba', program: 58, pan: 0.3, octave: -1, music: [null, null, null, null, dyn(mf, 'F,4 F,4 | C,4 G,4 | F,4 A,4 | C,4 F,4 |')] },
      { name: 'Pauken', program: 47, pan: 0.1, gain: 4, music: [dyn(p, 'F,2 z6 | z8 | C,2 z6 | C,2 z2 C,2 C,2 |'), null, dyn(p, 'F,2 z6 | C,2 z6 | F,2 z6 | C,2 z2 F,2 z2 |'), dyn(mp, 'C,2 z2 F,2 z2 | C,2 z2 F,2 z2 | C,2 z2 F,2 C,2 | F,2 z2 C,/C,/C,/C,/ C,/C,/C,/C,/ |'),
        dyn(f, 'F,2 z2 F,2 F,2 | C,2 z2 C,2 C,2 | F,2 z2 F,2 F,2 | C,2 C,/C,/C,/C,/ F,4 |')] },
      { name: 'Große Trommel', program: PERC, pan: 0, gain: 4, music: [null, null, null, null, dyn(mf, 'C,,2 z2 C,,2 z2 | C,,2 z2 C,,2 z2 | C,,2 z2 C,,2 z2 | C,,2 z2 C,,4 |')] },
      { name: 'Triangel', program: PERC, pan: -0.4, gain: 2, music: [null, null, null, dyn(p, 'z8 | z8 | z8 | z4 a2 z2 |'), dyn(mp, 'z2 a2 z2 a2 | z2 a2 z2 a2 | z2 a2 z2 a2 | z2 a2 a4 |')] },
      { name: 'Becken', program: PERC, pan: 0.2, gain: 4, music: [null, null, null, null, dyn(mf, '^C,2 z6 | z8 | ^C,2 z6 | z4 ^C,4 |')] },
      { name: 'Harfe', program: 46, pan: -0.5, music: [null, dyn(p, harp.A), dyn(mp, harp.end), null, dyn(mf, harp.end)] },
      { name: 'Geigen', program: 48, pan: -0.35, music: [null, null, dyn(mp, 'f4 f4 | e4 g4 | f4 c4 | e4 f4 |'), dyn(mp, 'g4 f4 | g4 f4 | g4 a2 g2 | f2 g2 g4 |'), dyn(f, run)] },
      { name: 'Bratschen', program: 48, pan: 0.05, music: [dyn(p, pad.intro), dyn(p, pad.A1), dyn(p, pad.A2), dyn(mp, pad.B), dyn(mf, pad.A2)] },
      { name: 'Celli', program: 42, pan: 0.25, music: [dyn(mp, bass.intro), dyn(mp, bass.A1), dyn(mp, bass.A2), dyn(mf, bass.B), dyn(f, bass.A3)] },
      { name: 'Kontrabass', program: 43, pan: 0.3, octave: -1, music: [dyn(mp, bass.intro), dyn(p, bass.A1), dyn(mp, bass.A2), dyn(mf, bass.B), dyn(f, bass.A3)] },
    ],
  };
})();

// ---------- Te Deum ----------
// Festlich mit Pauken und Trompeten: Die Pauken eröffnen allein. Das Stück ist kurz (8 Takte), deshalb spielt das Kind es
// zweimal hintereinander (twice): erst mit kleiner, dann mit voller Besetzung. Notiert in G-Dur, 2/2 mit Auftakt.
// Abschnitte: Vorspiel, a, b, a mit allen, b mit allen (letzter Takt nur drei Viertel, weil das Stück mit Auftakt beginnt).
const TE_DEUM = (() => {
  const p = 'p', mp = 'mp', mf = 'mf', f = 'f', ff = 'ff';
  const bassA = 'G,2 G,2 G,2 B,2 | D2 D,2 G,2 G,2 | C2 A,2 G,2 B,2 | D2 C2 D2 D,2 |';
  const bassB = 'G,2 G,2 G,2 B,2 | D2 D,2 G,2 G,2 | C2 G,2 D2 D,2 | ';
  const padA = '[B,DG]4 [B,DG]4 | [A,DF]4 [B,DG]4 | [CEG]4 [B,DG]4 | [A,DF]4 [A,DF]4 |';
  const padB = '[B,DG]4 [B,DG]4 | [A,DF]4 [B,DG]4 | [CEG]2 [B,DG]2 [A,DF]4 | ';
  const topA = 'b2 ba g2 b2 | a4 g3 g | e2 fe de g2 | f2 ef f2 z2 |';
  const topB = 'b2 ba g2 b2 | a4 g3 g | ef de f4 | ';
  const lowA = '[G,D]4 [G,D]4 | [A,D]4 [G,D]4 | [G,C]4 [G,D]4 | [A,D]4 [A,D]2 z2 |';
  const lowB = '[G,D]4 [G,D]4 | [A,D]4 [G,D]4 | [G,C]2 [G,D]2 [A,D]4 | [G,D]4 [G,D]2 |';
  const beat = 'G,2 G,G, G,2 D,2 | ';
  const introBass = 'z8 | z8 | G,2 G,G, G,2 B,2 | D2 D,D, G,2 z2 |';
  return {
    intro: 'z4 z4 | z4 z4 | z4 z4 | z4 z2', bars: 4, twice: true, rest: 'z8 | z8 | z8 | z8 |',
    voices: [
      { name: 'Flöte', program: 73, pan: -0.2, music: [null, null, null, dyn(f, 'd\'2 d\'c\' b2 d\'2 | d\'4 b3 d\' | e\'2 c\'2 b2 d\'2 | d\'2 c\'2 a2 z2 |'), dyn(f, 'd\'2 d\'c\' b2 d\'2 | d\'4 b3 d\' | e\'2 d\'2 d\'2 c\'2 | b2 d\'2 b2 |')] },
      { name: 'Oboe', program: 68, pan: 0.2, music: [null, dyn(mp, topA), dyn(mp, `${topB}g4 g2 z2 |`), dyn(mf, topA), dyn(f, `${topB}g4 g2 |`)] },
      { name: 'Klarinette', program: 71, pan: -0.1, music: [null, null, dyn(mp, 'G4 G4 | F4 G4 | G2 G2 F4 | G6 z2 |'), dyn(mf, 'GBGD GBGD | FAFD GBGD | EGEC DGDB, | DFDA, D2 z2 |'), dyn(mf, 'GBGD GBGD | FAFD GBGD | EG DG FAFD | G2 B2 G2 |')] },
      { name: 'Fagott', program: 70, pan: 0.15, music: [dyn(mf, introBass), dyn(mp, bassA), dyn(mp, `${bassB}G,2 D,2 G,2 z2 |`), dyn(f, bassA), dyn(f, `${bassB}G,2 D,2 G,2 |`)] },
      { name: 'Horn', program: 60, pan: -0.4, music: [dyn(mp, 'z8 | z8 | [DG]4 [DG]4 | [DF]4 [DG]2 z2 |'), null, null, dyn(mf, '[DG]4 [DG]4 | [DF]4 [DG]4 | [EG]4 [DG]4 | [DF]4 [DF]2 z2 |'), dyn(f, '[DG]4 [DG]4 | [DF]4 [DG]4 | [EG]2 [DG]2 [DF]4 | [DG]4 [DG]2 |')] },
      { name: 'Trompeten', program: 56, pan: 0.35, music: [dyn(mf, 'z8 | z8 | [GB]2 [GB][GB] [Bd]2 [GB]2 | [FA]2 [FA][FA] [GB]2 z2 |'), null, null, dyn(mp, '[GB]2 [GB][GB] [GB]2 [GB]2 | [FA]2 [FA][FA] [GB]2 [GB]2 | [EG]2 [EG][EG] [DG]2 [DG]2 | [FA]2 [FA][FA] [FA]2 z2 |'),
        dyn(mp, '[GB]2 [GB][GB] [GB]2 [GB]2 | [FA]2 [FA][FA] [GB]2 [GB]2 | [EG]2 [DG]2 [FA]2 [FA][FA] | [GB]2 [GB]2 [GB]2 |')] },
      { name: 'Posaunen', program: 57, pan: 0.45, music: [null, null, null, dyn(mf, lowA), dyn(f, lowB)] },
      { name: 'Tuba', program: 58, pan: 0.3, octave: -1, music: [null, null, null, dyn(mf, 'G,4 G,4 | D4 G,4 | C4 G,4 | D4 D,2 z2 |'), dyn(f, 'G,4 G,4 | D4 G,4 | C2 G,2 D4 | G,4 G,2 |')] },
      { name: 'Pauken', program: 47, pan: 0.1, gain: 4, music: [dyn(f, `${beat}${beat}G,2 G,G, G,2 G,2 | D,2 D,/D,/D,/D,/ G,2 z2 |`), dyn(mp, 'G,2 z2 G,2 z2 | D,2 z2 G,2 z2 | z8 | D,2 z2 D,2 z2 |'), dyn(mp, 'G,2 z2 G,2 z2 | D,2 z2 G,2 z2 | z4 D,2 D,2 | G,2 G,G, G,2 D,/D,/D,/D,/ |'),
        dyn(f, `${beat}D,2 D,D, G,2 G,2 | z4 G,2 G,2 | D,2 D,D, D,2 D,2 |`), dyn(ff, `${beat}D,2 D,D, G,2 G,2 | z4 D,/D,/D,/D,/ D,/D,/D,/D,/ | G,2 D,/D,/D,/D,/ G,2 |`)] },
      { name: 'Große Trommel', program: PERC, pan: 0, gain: 3, music: [null, null, null, dyn(mf, 'C,,2 z2 C,,2 z2 | '.repeat(4)), dyn(mf, `${'C,,2 z2 C,,2 z2 | '.repeat(3)}C,,2 z2 C,,2 |`)] },
      { name: 'Kleine Trommel', program: PERC, pan: -0.15, gain: 2, music: [null, null, dyn(p, 'z8 | z8 | z8 | z4 z2 D,,/D,,/D,,/D,,/ |'), dyn(mp, 'D,,2 D,,D,, D,,2 D,,2 | '.repeat(4)), dyn(mf, `${'D,,2 D,,D,, D,,2 D,,2 | '.repeat(3)}D,,2 D,,/D,,/D,,/D,,/ D,,2 |`)] },
      { name: 'Becken', program: PERC, pan: 0.2, gain: 4, music: [null, null, null, dyn(mf, '^C,2 z6 | z8 | z8 | z8 |'), dyn(mf, '^C,2 z6 | z8 | z8 | ^C,2 z2 [^C,A,]2 |')] },
      { name: 'Harfe', program: 46, pan: -0.5, music: [null, dyn(mp, 'z2 [B,DG]2 z2 [B,DG]2 | z2 [A,DF]2 z2 [B,DG]2 | z2 [CEG]2 z2 [B,DG]2 | z2 [A,DF]2 [A,DF]2 z2 |'), dyn(mp, 'z2 [B,DG]2 z2 [B,DG]2 | z2 [A,DF]2 z2 [B,DG]2 | [CEG]2 [B,DG]2 z2 [A,DF]2 | G,B,DG B2 z2 |'), dyn(mf, padA), dyn(mf, `${padB}[B,DG]4 [B,DG]2 |`)] },
      { name: 'Geigen', program: 48, pan: -0.35, music: [dyn(mf, 'z8 | z8 | [Bg]2 [Bg][Bg] [Bg]2 [dg]2 | [df]2 [df][df] [dg]2 z2 |'), dyn(mp, topA), dyn(mp, `${topB}g4 g2 z2 |`), dyn(f, topA), dyn(f, `${topB}g4 g2 |`)] },
      { name: 'Bratschen', program: 48, pan: 0.05, music: [dyn(mp, 'z8 | z8 | [B,DG]4 [B,DG]4 | [A,DF]4 [B,DG]2 z2 |'), dyn(p, padA), dyn(p, `${padB}[B,DG]6 z2 |`), dyn(mf, padA), dyn(mf, `${padB}[B,DG]6 |`)] },
      { name: 'Celli', program: 42, pan: 0.25, music: [dyn(mf, introBass), dyn(mp, bassA), dyn(mp, `${bassB}G,2 D,2 G,2 z2 |`), dyn(f, bassA), dyn(f, `${bassB}G,2 D,2 G,2 |`)] },
      { name: 'Kontrabass', program: 43, pan: 0.3, octave: -1, music: [dyn(mf, introBass), dyn(mp, bassA), dyn(mp, `${bassB}G,2 D,2 G,2 z2 |`), dyn(f, bassA), dyn(f, `${bassB}G,2 D,2 G,2 |`)] },
    ],
  };
})();

const ORCHESTRAS = { 'zw-bergkoenig': BK, 'zw-ode-an-die-freude': ODE, 'zw-te-deum': TE_DEUM, ...MORE };

/** Orchester zu einem Duett (Id 'zw-…') oder null */
export const orchestraFor = (duetId) => ORCHESTRAS[duetId] || xmasOrchestra(duetId);

// Kopf (bis zur K:-Zeile) und Noten eines einstimmigen Lieds
function split(abc) {
  const lines = abc.split('\n');
  const k = lines.findIndex((l) => /^K:/.test(l));
  return { head: lines.slice(0, k), key: lines[k], music: lines.slice(k + 1).filter((l) => l.trim()) };
}
// Kleiner Konzertsaal (Nutzer-Wunsch 30.12.2026): Der Hall wird einmal vor dem Start eingerechnet, beim Spielen kostet er
// nichts. Geht das auf einem Gerät nicht, klingt es ohne Hall. ROOM: Nachhallzeit (s), Verzögerung (s), Anteil.
const ROOM = { time: 1.7, delay: 0.022, wet: 0.5 };
function roomImpulse(ctx) {
  const sr = ctx.sampleRate, n = Math.floor(sr * ROOM.time);
  const buf = ctx.createBuffer(2, n, sr);
  let seed = 7;   // fester Zufall: klingt jedes Mal gleich
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      low += (0.55 - 0.42 * t) * (rnd() - low);   // Höhen verklingen schneller als Tiefen
      d[i] = low * Math.pow(10, -3 * t) * Math.min(1, i / (sr * 0.004));
    }
  }
  return buf;
}
/** Hall einrechnen und Spitzen begrenzen; gibt neue, etwas längere Klangdaten zurück */
export async function concertHall(buffer) {
  let out = buffer;
  try {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new OC(2, buffer.length + Math.floor(buffer.sampleRate * ROOM.time), buffer.sampleRate);
    const src = ctx.createBufferSource(), conv = ctx.createConvolver(), cut = ctx.createBiquadFilter(), pre = ctx.createDelay(0.1), wet = ctx.createGain();
    src.buffer = buffer;
    conv.buffer = roomImpulse(ctx);
    cut.type = 'highpass'; cut.frequency.value = 180;   // tiefe Töne kaum verhallen, sonst dröhnt es
    pre.delayTime.value = ROOM.delay;
    wet.gain.value = ROOM.wet;
    src.connect(ctx.destination);
    src.connect(cut); cut.connect(pre); pre.connect(conv); conv.connect(wet); wet.connect(ctx.destination);
    src.start(0);
    out = await ctx.startRendering();
  } catch (e) { out = buffer; }
  softLimit(out);
  return out;
}

// Laute Spitzen (Becken, Trommeln, alle zusammen) weich begrenzen, damit nichts übersteuert: unter KNEE unverändert,
// darüber immer flacher bis höchstens LIMIT. Ändert die fertigen Klangdaten von abcjs direkt.
const KNEE = 0.45, LIMIT = 0.7;
function softLimit(buffer) {
  if (!buffer) return;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      const x = Math.abs(d[i]);
      if (x > KNEE) d[i] = Math.sign(d[i]) * (KNEE + (LIMIT - KNEE) * Math.tanh((x - KNEE) / (LIMIT - KNEE)));
    }
  }
}
const parts = (o) => o.voices.flatMap((v) => Array(v.gain || 1).fill(v));
// Noten des Kindes; twice: zweimal hintereinander, ausgeschrieben (der Auftakt füllt den letzten Takt; joinBar: kein Auftakt)
function solo(music, o) {
  if (!o.twice) return music;
  const last = music[music.length - 1].replace(/\s*\|\]\s*$/, '');
  return [...music.slice(0, -1), `${last} ${o.joinBar ? '| ' : ''}${music[0]}`, ...music.slice(1)];
}

// ---------- Orchester in einer anderen Tonart (seit 0.80.0: Cello, Gitarre, Blockflöte) ----------
// Diese Instrumente lesen die Lieder in eigenen Tonarten, das Orchester zieht mit. from = { key: K:-Zeile, in der die
// Partitur geschrieben ist, shift: Halbtöne vom Notenbild der Trompete zum klingenden Ton des Kindes }.
/** Verschiebung des Orchesters auf dem kürzesten Weg (-5 … +6 Halbtöne); shift -2 = wie bei der Trompete → 0 */
export const orchestraShift = (shift) => ((((shift - T + 5) % 12) + 12) % 12) - 5;
const SIGN = { '-2': '__', '-1': '_', 0: '=', 1: '^', 2: '^^' };
// Ein Abschnitt einer Stimme: Töne außerhalb des Klangbereichs eine Oktave umlegen. Zu hoch → möglichst der ganze
// Abschnitt (Melodien bleiben in einem Stück), zu tief → nur der einzelne Ton (wie Bass-Spieler es auch machen).
// Jeder Ton bekommt sein Vorzeichen ausdrücklich, dann ist die Tonart der Zeile gleichgültig.
function fit(music, key, shift, [, lo, hi]) {
  const pre = `${key}\n`, notes = [];
  walkNotes(pre + music, (n) => { notes.push({ ...n, at: n.at - pre.length, p: n.base + n.acc + shift }); });
  const down = notes.some((n) => n.p > hi) && notes.every((n) => n.p - 12 >= lo) ? -12 : 0;
  return notes.reduceRight((abc, n) => {
    const p = n.p + down, move = down + (p > hi ? -12 : p < lo ? 12 : 0);
    const old = /^[A-Ga-g][,']*/.exec(abc.slice(n.at + n.len))[0];
    const oct = Math.floor((n.base + move) / 12) - 5, L = old[0].toUpperCase();
    const txt = `${SIGN[n.acc]}${oct > 0 ? L.toLowerCase() + "'".repeat(oct - 1) : L + ','.repeat(-oct)}`;
    return abc.slice(0, n.at) + txt + abc.slice(n.at + n.len + old.length);
  }, music);
}

/** Das Lied mit Vorspiel: Pausentakte vor der ersten Note; ownLine: in eigener Zeile (Tabulatur wird nicht neu umbrochen) */
export function introAbc(abc, o, ownLine = false) {
  const { head, key, music } = split(abc);
  const notes = solo(music, o);
  // Zeilenwechsel nur am Taktstrich: Beim Auftakt bleibt der letzte, unvollständige Pausentakt bei den Noten
  const rests = ownLine ? o.intro.trim().replace(/^(.*\|)/, '$1\n') : `${o.intro.trim()} `;
  return [...head, key, `"^Vorspiel: ${o.bars} Takte Pause"${rests}${ownLine ? ' ' : ''}${notes[0]}`, ...notes.slice(1)].join('\n');
}

/**
 * Partitur zum Abspielen (nicht angezeigt): Stimme 0 = Melodie des Kindes (immer stumm, voicesOff [0]: beim
 * Vorspielen kommt sie lauter aus den angezeigten Noten dazu),
 * danach das Orchester. inst: Instrument des Kindes (Klang und Transposition der Melodie). midiTranspose im Player: 0.
 * from: Tonart des Orchesters, wenn das Kind in einer anderen liest (siehe oben), sonst null.
 */
export function orchestraAbc(abc, o, inst, from = null) {
  const { head, key, music } = split(abc);
  const tune = solo(music, o).join(' ').replace(/"[^"]*"/g, '');
  const out = [...head, key, 'V:0', `%%MIDI program ${inst.program}`, `%%MIDI transpose ${inst.transpose}`, `${o.intro.trim()} !f!${tune.trim()}`];
  const d = from ? orchestraShift(from.shift) : 0;
  parts(o).forEach((v, i) => {
    const drum = v.program === PERC, tr = drum ? 0 : T + d + 12 * (v.octave || 0);
    const line = (m) => (from ? fit(m, from.key, tr, drum ? ['', 0, 127] : RANGES[v.program]) : m);
    out.push(`V:${i + 1}${drum ? ' clef=perc' : ''}`);
    out.push(`%%MIDI program ${v.program}`, `%%MIDI transpose ${tr}`);
    out.push(v.music.map((m, k) => (m && line(m)) || (o.restEnd && k === v.music.length - 1 ? o.restEnd : o.rest)).join(' ').replace(/\s+/g, ' ').trim());
  });
  return out.join('\n');
}
/** Verteilung zwischen links (-1) und rechts (1), Melodie in der Mitte */
export const orchestraPan = (o) => [0, ...parts(o).map((v) => v.pan)];
