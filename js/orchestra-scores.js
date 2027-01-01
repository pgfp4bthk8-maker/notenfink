// Weitere Orchester-Partituren (seit 0.76.0, Nutzer-Wahl 30.12.2026): Trumpet Voluntary, Tochter Zion, Paukenschlag,
// Piraten, Zirkusmarsch, Amazing Grace, Auld Lang Syne. Schreibweise wie in js/orchestra.js (dort auch RANGES).
//
// Anders als bei den ersten drei Stücken steht hier zu jedem Abschnitt eine Harmonie-Zeile ('G:4 D:4 | G:8 |' = Akkord
// und Länge in Achteln). Daraus baut play() Begleit-Muster (liegende Akkorde, Nachschläge, Marsch …); Bass-Linien und
// Gegenstimmen sind ausgeschrieben. Die Akkorde passen zu denen über den Noten in duets.js. Alles von Claude Code.

export const PERC = 128;   // Schlagzeug (General MIDI Kanal 10): Tonhöhe = Instrument (36, 38, 49, 57, 81, 83)

// Lautstärke-Zeichen vor die erste Note eines Abschnitts setzen (nicht vor eine Pause)
export const dyn = (mark, music) => music.replace(/\[|[_^=]*[A-Ga-g]/, (x) => `!${mark}!${x}`);
const [p, mp, mf, f, ff] = ['p', 'mp', 'mf', 'f', 'ff'].map((m) => (music) => dyn(m, music));

// ---------- Werkzeuge ----------
// Harmonie-Zeile → Noten: make(Akkord, Länge, Stelle im Takt) liefert die Noten für diesen Akkord
const play = (h, make) => h.split('|').filter((b) => b.trim()).map((bar) => {
  let at = 0;
  return bar.trim().split(/\s+/).map((t) => {
    const [c, n] = t.split(':');
    const out = make(c, Number(n), at);
    at += Number(n);
    return out;
  }).join(' ');
}).join(' | ') + ' |';
const steps = (n, size, fn) => Array.from({ length: n / size }, (_, i) => fn(i)).join(' ');
/** liegende Akkorde */
const hold = (h, V) => play(h, (c, n) => `${V[c]}${n}`);
/** Nachschläge auf „und“ */
const chop = (h, V) => play(h, (c, n) => steps(n, 2, () => `z${V[c]}`));
/** Akkord auf jedem zweiten Viertel */
const pah = (h, V) => play(h, (c, n, at) => steps(n, 2, (i) => ((at / 2 + i) % 2 ? `${V[c]}2` : 'z2')));
/** Fanfaren-Rhythmus: lang – kurz – kurz – lang – lang */
const march = (h, V) => play(h, (c, n) => ({ 2: `${V[c]}2`, 4: `${V[c]}2 ${V[c]}${V[c]}`, 6: `${V[c]}2 ${V[c]}${V[c]} ${V[c]}2`, 8: `${V[c]}2 ${V[c]}${V[c]} ${V[c]}2 ${V[c]}2` }[n]));
/** Vier Töne je zwei Viertel (V[c] = [a, b, c, d]), bei kürzeren Akkorden nur die ersten */
const roll = (h, V) => play(h, (c, n) => steps(n, 1, (i) => V[c][i % V[c].length]));
/** eine Oktave höher */
const up = (s) => s.replace(/([A-Ga-g])([,']*)/g, (x, l, o) => (o[0] === ',' ? l + o.slice(1) : /[A-G]/.test(l) ? l.toLowerCase() : `${l}'${o}`));
/** letzten Takt ersetzen */
const end = (music, bar) => `${music.split('|').slice(0, -2).join('|')}| ${bar} |`;
const x4 = (bar) => `${bar} | `.repeat(4).trim();

// Plätze im Orchester: Programm, links/rechts, Oktave, Verstärkung (Schlagwerk ist in der Sammlung sehr leise)
export const SEATS = {
  'Flöte': { program: 73, pan: -0.2 }, 'Oboe': { program: 68, pan: 0.2 }, 'Klarinette': { program: 71, pan: -0.1 },
  'Fagott': { program: 70, pan: 0.15 }, 'Horn': { program: 60, pan: -0.4 }, 'Trompeten': { program: 56, pan: 0.35 },
  'Posaunen': { program: 57, pan: 0.45 }, 'Tuba': { program: 58, pan: 0.3, octave: -1 }, 'Pauken': { program: 47, pan: 0.1, gain: 4 },
  'Große Trommel': { program: PERC, pan: 0, gain: 4 }, 'Kleine Trommel': { program: PERC, pan: -0.15, gain: 2 },
  'Triangel': { program: PERC, pan: -0.4, gain: 2 }, 'Becken': { program: PERC, pan: 0.2, gain: 4 },
  'Schlittenglocken': { program: PERC, pan: -0.3, gain: 2 },   // Ton 83, selbst gerechnet (tools/make-bells.py, seit 0.107.0)
  'Glöckchen': { program: 9, pan: -0.25 },
  'Harfe': { program: 46, pan: -0.5 }, 'Geigen': { program: 48, pan: -0.35 }, 'Bratschen': { program: 48, pan: 0.05 },
  'Celli': { program: 42, pan: 0.25 }, 'Kontrabass': { program: 43, pan: 0.3, octave: -1 },
};
const seat = (parts) => Object.entries(parts).map(([name, music]) => ({ name, ...SEATS[name], music }));

// ---------- Trumpet Voluntary (Clarke) ----------
// Festlicher Marsch: Streicher und Fagott mit gehendem Bass, im Mittelteil leiser, am Schluss Pauken und Trompeten.
// Abschnitte: Vorspiel, A1, A2, C1, C2, A3, A4. Notiert in G-Dur, 2/2.
const VOLUNTARY = (() => {
  const H = { i: 'G:8 | C:4 G:4 | Am:4 D:4 | D:8 |', a1: 'G:4 D:4 | G:6 D:2 | G:2 D:2 G:4 | D:8 |', a2: 'G:4 D:4 | G:6 D:2 | G:2 Am:2 D:4 | G:8 |',
    c1: 'D:6 G:2 | D:6 G:2 | D:6 G:2 | D:8 |', c2: 'D:6 G:2 | D:6 G:2 | D:2 G:2 A7:4 | D:8 |' };
  const V = { G: '[B,DG]', D: '[A,DF]', C: '[CEG]', Am: '[CEA]', A7: '[^CEG]' };
  const two = { G: '[GB]', D: '[FA]', C: '[Gc]', Am: '[Ac]', A7: '[G^c]' };
  const low = { G: '[G,D]', D: '[F,D]', C: '[G,E]', Am: '[A,E]', A7: '[G,E]' };
  const horn = { G: '[DG]', D: '[DF]', C: '[EG]', Am: '[EA]', A7: '[EG]' };
  const B = { i: 'G,2 D,2 G,2 B,2 | C2 C,2 G,2 B,2 | C2 A,2 D2 D,2 | D,2 D,D, D,2 z2 |', a1: 'G,2 B,2 D2 C2 | B,2 G,2 B,2 D2 | G,2 F,2 G,2 B,2 | D2 D,2 D,2 z2 |',
    a2: 'G,2 B,2 D2 C2 | B,2 G,2 B,2 D2 | G,2 C2 D2 D,2 | G,2 D,2 G,4 |', c1: 'D,4 D,2 B,,2 | D,4 D,2 B,,2 | D,4 D,2 B,,2 | D,4 A,,4 |',
    c2: 'D,4 D,2 G,2 | D,4 D,2 G,2 | F,2 G,2 A,2 A,,2 | D,2 A,2 D2 D,2 |' };
  const topI = 'd4 B2 d2 | e2 c2 d2 B2 | c2 e2 d2 cB | A2 FG A2 z2 |';
  const top1 = 'd4 f4 | g3 a g2 f2 | d2 f2 g4 | f2 d2 d2 z2 |', top2 = 'd4 f4 | g3 a g2 f2 | d2 e2 f3 g | g8 |';
  const mid1 = 'f6 g2 | f6 g2 | f6 g2 | f2 d2 A4 |', mid2 = 'f6 g2 | f6 g2 | f2 g2 e2 ^c2 | d6 z2 |';
  const beat = 'G,2 G,G, D,2 D,D, | G,2 G,G, G,2 D,2 | ';
  return {
    intro: 'z2 z2 z2 z2 | '.repeat(4), bars: 4, rest: 'z8 | z8 | z8 | z8 |',
    voices: seat({
      'Flöte': [null, null, null, null, p(up(mid2)), null, mf(up(top2))],
      'Oboe': [mf(topI), null, p(top2), p(mid1), mp(mid2), mp(top1), mf(top2)],
      'Klarinette': [null, null, null, p(hold(H.c1, horn)), p(hold(H.c2, horn)), mf(roll(H.a1, { G: ['G', 'B', 'G', 'D'], D: ['F', 'A', 'F', 'D'] })), mf(end(roll(H.a2, { G: ['G', 'B', 'G', 'D'], D: ['F', 'A', 'F', 'D'], Am: ['A', 'c'] }), 'G2 D2 G4'))],
      'Fagott': [mf(B.i), mp(B.a1), mp(B.a2), p(B.c1), mp(B.c2), f(B.a1), f(B.a2)],
      'Horn': [mp(hold(H.i, horn)), null, p(hold(H.a2, horn)), null, null, mf(hold(H.a1, horn)), f(hold(H.a2, horn))],
      'Trompeten': [mp(end(march(H.i, two), '[FA]2 [FA][FA] [FA]2 z2')), null, null, null, null, mp(march(H.a1, two)), mp(end(march(H.a2, two), '[GB]2 [GB][GB] [GB]4'))],
      'Posaunen': [null, null, null, null, null, mf(hold(H.a1, low)), f(hold(H.a2, low))],
      'Tuba': [null, null, null, null, null, mf('G,4 D4 | G,6 D,2 | G,2 F,2 G,4 | D4 D,2 z2 |'), f('G,4 D4 | G,6 D,2 | G,2 C2 D4 | G,8 |')],
      'Pauken': [mf('G,2 G,G, G,2 G,2 | z4 G,2 G,2 | z4 D,2 D,2 | D,2 D,D, D,/D,/D,/D,/ D, z |'), mp('G,2 z2 D,2 z2 | G,2 z2 G,2 D,2 | G,2 z2 G,2 z2 | D,2 z2 D,2 z2 |'), mp('G,2 z2 D,2 z2 | G,2 z2 G,2 D,2 | G,2 z2 D,2 D,2 | G,2 D,2 G,2 z2 |'),
        null, p('D,2 z6 | D,2 z6 | D,2 z6 | D,2 z2 D,/D,/D,/D,/ D,/D,/D,/D,/ |'), f(`${beat}G,2 D,2 G,2 G,2 | D,2 D,D, D,2 z2 |`), ff(`${beat}G,2 z2 D,/D,/D,/D,/ D,/D,/D,/D,/ | G,2 D,D, G,4 |`)],
      'Große Trommel': [null, null, null, null, null, mf(x4('C,,2 z2 C,,2 z2')), mf(`${'C,,2 z2 C,,2 z2 | '.repeat(3)}C,,2 z2 C,,4 |`)],
      'Kleine Trommel': [null, null, null, null, p('z8 | z8 | z8 | z4 D,,/D,,/D,,/D,,/ D,,/D,,/D,,/D,,/ |'), mp(x4('D,,2 D,,D,, D,,2 D,,2')), mf(`${'D,,2 D,,D,, D,,2 D,,2 | '.repeat(3)}D,,2 D,,/D,,/D,,/D,,/ D,,4 |`)],
      'Becken': [null, null, null, null, null, mf('^C,2 z6 | z8 | z8 | z8 |'), mf('^C,2 z6 | z8 | z8 | ^C,2 z2 [^C,A,]4 |')],
      'Harfe': [null, mp(pah(H.a1, V)), mp(pah(H.a2, V)), p(pah(H.c1, V)), mp(pah(H.c2, V)), null, null],
      'Geigen': [mf(topI), null, mp(top2), null, mp(mid2), f(top1), f(top2)],
      'Bratschen': [mp(hold(H.i, V)), p(hold(H.a1, V)), p(hold(H.a2, V)), p(hold(H.c1, V)), mp(hold(H.c2, V)), mf(hold(H.a1, V)), mf(hold(H.a2, V))],
      'Celli': [mf(B.i), mp(B.a1), mp(B.a2), p(B.c1), mp(B.c2), f(B.a1), f(B.a2)],
      'Kontrabass': [mf(B.i), mp(B.a1), mp(B.a2), p(B.c1), mp(B.c2), f(B.a1), f(B.a2)],
    }),
  };
})();

// ---------- Tochter Zion (Händel) ----------
// Feierlicher Chorsatz: Bläser und Streicher, Mittelteil nur mit Holzbläsern und Harfe, Schluss mit laufenden Geigen.
// Abschnitte: Vorspiel, A1, A2, B1, B2, A3, A4. Notiert in C-Dur.
const ZION = (() => {
  const H = { i: 'C:8 | F:4 C:4 | D7:4 G:4 | G7:8 |', a1: 'C:8 | C:8 | G7:4 F:2 C:2 | G:8 |', a2: 'C:8 | C:8 | F:2 C:2 G7:4 | C:8 |',
    b1: 'C:8 | G:4 C:4 | F:2 C:2 D7:4 | G:8 |', b2: 'C:8 | D7:8 | G:4 D7:4 | G:8 |' };
  const V = { C: '[G,CE]', G: '[G,B,D]', G7: '[G,B,F]', F: '[A,CF]', D7: '[A,C^F]' };
  const two = { C: '[Gc]', G: '[GB]', G7: '[GB]', F: '[Ac]', D7: '[^Fc]' };
  const low = { C: '[G,C]', G: '[G,B,]', G7: '[G,B,]', F: '[A,C]', D7: '[^F,C]' };
  const horn = { C: '[CE]', G: '[B,D]', G7: '[B,F]', F: '[CF]', D7: '[C^F]' };
  const run = { C: ['c', 'G', 'E', 'G'], G: ['B', 'G', 'D', 'G'], G7: ['B', 'G', 'F', 'G'], F: ['c', 'A', 'F', 'A'] };
  const B = { i: 'C,2 E,2 G,2 C2 | F,2 A,2 C2 C,2 | D,2 ^F,2 G,2 B,,2 | G,2 G,G, G,2 z2 |', a1: 'C,2 E,2 G,2 E,2 | C2 G,2 E,2 C,2 | B,,2 G,,2 A,,2 C,2 | G,,2 B,,2 D,2 G,2 |',
    a2: 'C,2 E,2 G,2 E,2 | C2 G,2 E,2 C,2 | F,2 E,2 G,2 G,,2 | C,2 G,,2 C,4 |', b1: 'C,4 C,4 | B,,4 C,4 | A,,2 C,2 ^F,2 D,2 | G,4 G,,4 |', b2: 'E,4 C,4 | D,4 C,4 | B,,2 G,,2 D,4 | G,,2 B,,2 D,2 G,2 |' };
  const topI = 'e4 c2 e2 | f2 a2 g2 e2 | ^f4 g4 | g2 fe d2 z2 |';
  const top1 = 'e4 g4 | e4 g4 | g2 f2 a2 g2 | g4 d4 |', top2 = 'e4 g4 | g4 e4 | a2 g2 f4 | e8 |';
  const mid1 = 'g4 g4 | g4 e4 | a2 g2 ^f4 | g8 |', mid2 = 'e4 g4 | ^f4 a4 | b2 g2 a2 ^f2 | g6 z2 |';
  return {
    intro: 'z2 z2 z2 z2 | '.repeat(4), bars: 4, rest: 'z8 | z8 | z8 | z8 |',
    voices: seat({
      'Flöte': [null, null, null, p(up(mid1)), p('e\'4 g\'4 | ^f\'4 a\'4 | g\'4 ^f\'4 | g\'6 z2 |'), mf(up(top1)), f(up(top2))],
      'Oboe': [mf(topI), null, mp(top2), mp(mid1), mp(mid2), mf(top1), mf(top2)],
      'Klarinette': [null, null, p(up(hold(H.a2, horn))), p(up(hold(H.b1, horn))), p(up(hold(H.b2, horn))), mf(up(hold(H.a1, horn))), mf(up(hold(H.a2, horn)))],
      'Fagott': [mf(B.i), mp(B.a1), mp(B.a2), mp(B.b1), mp(B.b2), f(B.a1), f(B.a2)],
      'Horn': [mp(hold(H.i, horn)), null, p(hold(H.a2, horn)), null, p(hold(H.b2, horn)), mf(hold(H.a1, horn)), f(hold(H.a2, horn))],
      'Trompeten': [mp(end(march(H.i, two), '[GB]2 [GB][GB] [GB]2 z2')), null, null, null, null, mp(march(H.a1, two)), mp(end(march(H.a2, two), '[Gc]2 [Gc][Gc] [Gc]4'))],
      'Posaunen': [null, null, null, null, null, mf(hold(H.a1, low)), f(hold(H.a2, low))],
      'Tuba': [null, null, null, null, null, mf('C4 G,4 | C4 C,4 | G,4 F,2 C,2 | G,4 G,,4 |'), f('C4 G,4 | C4 C,4 | F,2 C,2 G,4 | C,8 |')],
      'Pauken': [mf('C2 CC C2 C2 | z4 C2 C2 | z4 G,2 G,2 | G,2 G,G, G,2 z2 |'), mp('C2 z2 z4 | C2 z2 C2 z2 | G,2 z6 | G,2 z2 G,2 z2 |'), mp('C2 z2 z4 | C2 z2 C2 z2 | z2 C2 G,2 G,2 | C2 G,2 C2 z2 |'), null, p('z8 | z8 | G,2 z6 | G,2 z2 G,/G,/G,/G,/ G,/G,/G,/G,/ |'),
        f('C2 CC C2 G,2 | C2 CC C2 C2 | G,2 G,G, z2 C2 | G,2 G,G, G,2 G,2 |'), ff('C2 CC C2 G,2 | C2 CC C2 C2 | z2 C2 G,/G,/G,/G,/ G,/G,/G,/G,/ | C2 G,G, C4 |')],
      'Große Trommel': [null, null, null, null, null, mf(x4('C,,2 z2 C,,2 z2')), mf(`${'C,,2 z2 C,,2 z2 | '.repeat(3)}C,,2 z2 C,,4 |`)],
      'Triangel': [null, null, null, p('z8 | z8 | z8 | z4 a4 |'), p('z8 | z8 | z8 | z4 a4 |'), null, null],
      'Becken': [null, null, null, null, null, mf('^C,2 z6 | z8 | z8 | z8 |'), mf('^C,2 z6 | ^C,2 z6 | z8 | ^C,2 z2 [^C,A,]4 |')],
      'Harfe': [null, mp(pah(H.a1, V)), mp(pah(H.a2, V)), mp(chop(H.b1, V)), mp(chop(H.b2, V)), null, null],
      'Geigen': [mf(topI), null, mp(top2), null, p(mid2), f(roll(H.a1, run)), f(end(roll(H.a2, run), 'cGEG [Gc]4'))],
      'Bratschen': [mp(hold(H.i, V)), p(hold(H.a1, V)), p(hold(H.a2, V)), p(hold(H.b1, V)), p(hold(H.b2, V)), mf(hold(H.a1, V)), mf(hold(H.a2, V))],
      'Celli': [mf(B.i), mp(B.a1), mp(B.a2), p(B.b1), mp(B.b2), f(B.a1), f(B.a2)],
      'Kontrabass': [mf(B.i), mp(B.a1), mp(B.a2), p(B.b1), mp(B.b2), f(B.a1), f(B.a2)],
    }),
  };
})();

// ---------- Paukenschlag (Haydn) ----------
// Der Witz des Stücks: Alles wird immer leiser, dann schlägt das ganze Orchester einmal laut zu (T4, letzter Takt, Schlag 2).
// Danach die Variation mit Holzbläser-Echos und ein fröhlicher Schluss. Abschnitte: Vorspiel, T1 – T4, V1, V2, Schluss (je 4 Takte 2/4).
const SURPRISE = (() => {
  const H = { i: 'C:4 | C:4 | G7:4 | G7:4 |', a: 'C:4 | C:4 | G7:4 | G7:4 |', b: 'C:4 | C:4 | D7:4 | G:4 |', z: 'C:4 | F:2 C:2 | G7:4 | C:4 |' };
  const V = { C: '[G,CE]', G: '[G,B,D]', G7: '[G,B,F]', F: '[A,CF]', D7: '[A,C^F]' };
  const horn = { C: '[CE]', G: '[B,D]', G7: '[B,F]', F: '[CF]', D7: '[C^F]' };
  const B = { a: 'C,2 z2 | C,2 z2 | G,2 z2 | G,,2 z2 |', b: 'C,2 z2 | E,2 z2 | D,2 z2 | G,2 z2 |', a2: 'C,2 E,2 | C2 C,2 | B,,2 D,2 | G,2 G,,2 |', b2: 'C,2 E,2 | C2 C,2 | D,2 D,2 | G,2 G,,2 |', z: 'C,2 E,2 | F,2 C,2 | G,2 G,,2 | C,2 z2 |' };
  const bang = (n) => `z4 | z4 | z4 | z2 !ff!${n}2 |`;            // nur der Schlag
  const hush = (music, n) => end(music, `z2 !ff!${n}2`);         // ganz leise, dann der Schlag
  return {
    intro: 'z2 z2 | '.repeat(4), bars: 4, rest: 'z4 | z4 | z4 | z4 |',
    voices: seat({
      'Flöte': [null, null, null, null, bang('g\''), mp('z4 | z2 c\'/d\'/e\'/g\'/ | z4 | z2 d\'/e\'/f\'/g\'/ |'), mp('z4 | z2 c\'/d\'/e\'/g\'/ | z4 | z2 b/a/g/d/ |'), f('g\'2 e\'2 | a\'2 g\'2 | f\'2 d\'2 | c\'2 z2 |')],
      'Oboe': [null, null, p('e2 g2 | e2 c2 | c2 ^f2 | g2 z2 |'), null, bang('b'), p('z4 | z2 e2 | z4 | z2 d2 |'), p('z4 | z2 e2 | z4 | z2 b2 |'), mf('g2 e2 | a2 g2 | f2 d2 | e2 z2 |')],
      'Klarinette': [null, null, null, null, bang('[dg]'), mp(roll(H.a, { C: ['E', 'G', 'c', 'G'], G7: ['D', 'F', 'B', 'F'] })), mp(roll(H.b, { C: ['E', 'G', 'c', 'G'], D7: ['D', '^F', 'c', '^F'], G: ['D', 'G', 'B', 'G'] })), mf(end(roll(H.z, { C: ['E', 'G', 'c', 'G'], F: ['F', 'A'], G7: ['D', 'F', 'B', 'F'] }), 'c2 z2'))],
      'Fagott': [null, null, null, null, bang('G,'), mp(B.a2), mp(B.b2), f(B.z)],
      'Horn': [null, null, p(hold(H.b, horn)), null, bang('[DG]'), null, p(hold(H.b, horn)), mf(end(hold(H.z, horn), '[CE]2 z2'))],
      'Trompeten': [null, null, null, null, bang('[GBd]'), null, null, mp('[Gc]2 [Gc][Gc] | [Ac]2 [Gc]2 | [GB]2 [GB][GB] | [Gc]2 z2 |')],
      'Posaunen': [null, null, null, null, bang('[G,D]'), null, null, mf('[G,C]4 | [A,C]2 [G,C]2 | [G,B,]4 | [G,C]2 z2 |')],
      'Tuba': [null, null, null, null, bang('G,'), null, null, mf(B.z)],
      'Pauken': [null, null, null, null, 'z4 | z4 | z4 | z2 !ff![G,D]2 |', p('C2 z2 | z4 | G,2 z2 | G,2 z2 |'), p('C2 z2 | z4 | z4 | G,2 G,G, |'), f('C2 CC | z2 C2 | G,2 G,/G,/G,/G,/ | C2 z2 |')],
      'Große Trommel': [null, null, null, null, bang('C,,'), null, null, mp('C,,2 z2 | C,,2 z2 | C,,2 z2 | C,,2 z2 |')],
      'Triangel': [null, null, null, null, null, p('z4 | z2 a2 | z4 | z2 a2 |'), p('z4 | z2 a2 | z4 | z2 a2 |'), mp('z2 a2 | z2 a2 | z2 a2 | a2 z2 |')],
      'Becken': [null, null, null, null, bang('[^C,A,]'), null, null, mf('z4 | z4 | z4 | ^C,2 z2 |')],
      'Harfe': [mp('C2 z2 | E2 z2 | F2 z2 | D2 z2 |'), null, mp(chop(H.b, V)), null, null, mp(chop(H.a, V)), mp(chop(H.b, V)), mf(end(chop(H.z, V), '[CEGc]2 z2'))],
      'Geigen': [null, null, null, null, bang('[gbd\']'), mp('g2 g2 | e2 c2 | f2 f2 | d2 B2 |'), mp('g2 g2 | e2 c2 | ^f2 a2 | g2 B2 |'), f('gfec | a2 g2 | f2 dB | [Ec]2 z2 |')],
      'Bratschen': [p(chop(H.i, V)), p(chop(H.a, V)), p(chop(H.b, V)), p(pah(H.a, V)), hush(p(pah(H.b, V)), '[B,DG]'), p(hold(H.a, V)), p(hold(H.b, V)), mf(end(hold(H.z, V), '[G,CE]2 z2'))],
      'Celli': [mp(B.a), mp(B.a), mp(B.b), p(B.a), hush(p(B.b), '[G,D]'), mp(B.a2), mp(B.b2), f(B.z)],
      'Kontrabass': [mp(B.a), mp(B.a), mp(B.b), p(B.a), bang('G,'), mp(B.a2), mp(B.b2), f(B.z)],
    }),
  };
})();

// ---------- Piraten auf dem Trockenen ----------
// Wie Filmmusik: galoppierende Bässe, Hörner als Ruf übers Meer, im F-Dur-Teil Wellen in den Geigen, Schluss mit allen.
// Abschnitte: Vorspiel, P1 – P6 (je 4 Takte 6/8). Notiert in d-Moll.
const PIRATES = (() => {
  const H = { i: 'Dm:6 | Dm:6 | Gm:3 A7:3 | A7:6 |', a: 'Dm:6 | A7:6 | Dm:6 | Gm:3 A7:3 |', b: 'Dm:6 | Gm:6 | A7:6 | Dm:6 |', c: 'F:6 | C:6 | Bb:6 | F:6 |', d: 'Gm:6 | Dm:6 | A7:6 | Dm:6 |' };
  const V = { Dm: '[A,DF]', A7: '[A,^CG]', Gm: '[B,DG]', F: '[A,CF]', C: '[G,CE]', Bb: '[B,DF]' };
  const two = { Dm: '[FA]', A7: '[EA]', Gm: '[GB]', F: '[Ac]', C: '[Gc]', Bb: '[FB]' };
  const low = { Dm: '[A,D]', A7: '[A,E]', Gm: '[B,D]', F: '[A,C]', C: '[G,C]', Bb: '[F,B,]' };
  const root = { Dm: 'D,', A7: 'A,,', Gm: 'G,', F: 'F,', C: 'C,', Bb: 'B,,' };
  const each3 = (n, fn) => steps(n, 3, fn);
  const gallop = (h) => play(h, (c, n) => each3(n, () => `${root[c]}2 ${root[c]}`));
  const stab = (h, X) => play(h, (c, n) => each3(n, () => `z2 ${X[c]}`));              // Akkord kurz vor dem Schlag
  const hit = (h, X) => play(h, (c, n) => (n === 6 ? `${X[c]}2 ${X[c]} ${X[c]}3` : `${X[c]}3`));
  const W = { Dm: 'D/F/A/d/A/F/', A7: 'E/A/^c/e/c/A/', Gm: 'G/B/d/g/d/B/', F: 'F/A/c/f/c/A/', C: 'G/c/e/g/e/c/', Bb: 'F/B/d/f/d/B/' };
  const waves = (h) => play(h, (c, n) => each3(n, () => W[c]));
  const last = (n, m = '') => `${n}2 ${n} ${n}2 z${m}`;
  const top5 = 'f3 a3 | a3 g3 | f3 a3 | b3 a3 |', top6 = 'a3 d\'3 | b3 g3 | a3 g3 | f2 f f2 z |';
  const snare = 'D,,2 D,, D,,D,,D,,';
  return {
    intro: 'z3 z3 | '.repeat(4), bars: 4, rest: 'z6 | z6 | z6 | z6 |',
    voices: seat({
      'Flöte': [null, null, mp('z6 | z6 | z6 | d\'/e\'/f\'/g\'/a\'/g\'/ f\'3 |'), mf('z6 | z3 g/a/b/a/g/e/ | z6 | z3 c\'/d\'/f\'/d\'/c\'/a/ |'), null, mf(up('f3 a3 | a3 g3 | f3 a3 | g3 a3 |')), f('a\'3 d\'3 | g\'3 b3 | a\'3 g\'3 | f\'2 f\' f\'2 z |')],
      'Oboe': [null, null, mp('f3 d3 | d3 g3 | e3 ^c3 | d6 |'), null, mp('d3 g3 | f3 a3 | g3 e3 | f6 |'), mf(top5), mf(top6)],
      'Klarinette': [null, p(stab(H.a, V)), p(stab(H.b, V)), mp(hold(H.c, two)), mp(hold(H.d, two)), mf(up(stab(H.a, V))), mf(end(up(stab(H.b, V)), last('[Ad]')))],
      'Fagott': [mf(gallop(H.i)), mp(gallop(H.a)), mp(gallop(H.b)), mp(gallop(H.c)), mf(gallop(H.d)), f(gallop(H.a)), f(end(gallop(H.b), last('D,')))],
      'Horn': [mf('A,3 D3 | F3 A3 | G3 ^C3 | E6 |'), null, p('A,3 D3 | D3 G3 | E3 ^C3 | D6 |'), mf('F3 A3 | G3 E3 | F3 D3 | C6 |'), mf('D3 G3 | F3 D3 | E3 A,3 | D6 |'), f(hit(H.a, { ...V, A7: '[A,^CE]' })), f(end(hit(H.b, { ...V, A7: '[A,^CE]' }), last('[A,D]')))],
      'Trompeten': [null, null, null, null, null, mp(hit(H.a, two)), mp(end(hit(H.b, two), last('[FA]')))],
      'Posaunen': [mp('z6 | z6 | [B,D]3 [A,E]3 | [A,E]6 |'), null, null, mp('[F,C]6 | [G,C]6 | [F,B,]6 | [F,C]6 |'), mp(hold(H.d, low)), f(hit(H.a, low)), f(end(hit(H.b, low), last('[A,D]')))],
      'Tuba': [null, null, null, mp('F,3 C,3 | C,3 G,3 | B,,3 F,3 | F,3 C,3 |'), mp('G,3 D,3 | D,3 A,,3 | A,,3 E,3 | D,6 |'), f('D,3 A,,3 | A,,3 E,3 | D,3 A,,3 | G,3 A,,3 |'), f('D,3 A,,3 | G,3 D,3 | A,,3 E,3 | D,2 D, D,2 z |')],
      'Pauken': [mf('D,2 D, D,3 | D,2 D, D,3 | z3 A,,3 | A,,/A,,/A,,/A,,/A,,/A,,/ A,,2 z |'), p('D,3 z3 | A,,3 z3 | D,3 z3 | z3 A,,3 |'), p('D,3 z3 | z6 | A,,3 z3 | D,3 A,,3 |'), mp('z6 | C3 C3 | z6 | C3 z3 |'), mp('z6 | D,3 z3 | A,,3 z3 | D,3 A,,/A,,/A,,/A,,/A,,/A,,/ |'),
        f('D,2 D, D,3 | A,,2 A,, A,,3 | D,2 D, D,3 | z3 A,,3 |'), ff('D,2 D, D,3 | D,3 z3 | A,,2 A,, A,,/A,,/A,,/A,,/A,,/A,,/ | D,2 A,, D,2 z |')],
      'Große Trommel': [mp('C,,3 z3 | C,,3 z3 | C,,3 z3 | C,,3 z3 |'), null, mp(x4('C,,3 z3')), mp(x4('C,,3 z3')), mf(x4('C,,3 z3')), mf(x4('C,,3 C,,3')), f(`${'C,,3 C,,3 | '.repeat(3)}C,,2 C,, C,,2 z |`)],
      'Kleine Trommel': [null, p(x4(snare)), p(x4(snare)), null, mp(x4(snare)), mf(x4(snare)), mf(`${`${snare} | `.repeat(2)}${snare} | D,,2 D,, D,,2 z |`)],
      'Triangel': [null, null, null, mp(x4('a3 z3')), null, null, null],
      'Becken': [mp('z6 | z6 | z6 | ^C,3 z3 |'), null, null, mf('^C,3 z3 | z6 | z6 | z6 |'), null, mf('^C,3 z3 | z6 | ^C,3 z3 | z6 |'), f('^C,3 z3 | ^C,3 z3 | z6 | [^C,A,]3 z3 |')],
      'Harfe': [null, mp(stab(H.a, V)), mp(stab(H.b, V)), mf(waves(H.c)), mf(waves(H.d)), null, null],
      'Geigen': [null, null, p(stab(H.b, two)), mf(waves(H.c)), mf(waves(H.d)), f(top5), f(top6)],
      'Bratschen': [p(hold(H.i, V)), p(stab(H.a, V)), p(stab(H.b, V)), mp(hold(H.c, V)), mp(hold(H.d, V)), mf(waves(H.a)), mf(end(waves(H.b), last('[A,DF]')))],
      'Celli': [mf(gallop(H.i)), mp(gallop(H.a)), mp(gallop(H.b)), mf(gallop(H.c)), mf(gallop(H.d)), f(gallop(H.a)), f(end(gallop(H.b), last('D,')))],
      'Kontrabass': [mf(gallop(H.i)), mp(gallop(H.a)), mp(gallop(H.b)), mf(gallop(H.c)), mf(gallop(H.d)), f(gallop(H.a)), f(end(gallop(H.b), last('D,')))],
    }),
  };
})();

// ---------- Zirkusmarsch ----------
// Zirkuskapelle: Bass auf dem Schlag, Nachschläge auf „und“, Trommeln und Becken; im Mittelteil (Trio) trillert die Flöte.
// Abschnitte: Vorspiel, A1, A2, B1, B2, C1, C2, A3, A4 (je 4 Takte 2/4, Auftakt ein Achtel). Notiert in B-Dur.
const CIRCUS = (() => {
  const H = { i: 'Bb:4 | Eb:4 | C7:4 | F7:4 |', a1: 'Bb:4 | Bb:4 | Eb:4 | F7:4 |', a2: 'Bb:4 | Bb:4 | F7:4 | F7:4 |', b2: 'Bb:4 | Eb:4 | F7:4 | Bb:4 |',
    c1: 'Eb:4 | Bb:4 | F7:4 | Bb:4 |', c2: 'Eb:4 | Bb:4 | C7:4 | F7:4 |', a4: 'Bb:4 | Gm:4 | F7:4 | Bb:4 |' };
  const V = { Bb: '[B,DF]', Eb: '[B,EG]', F7: '[A,CE]', Gm: '[B,DG]', C7: '[G,B,=E]' };
  const two = { Bb: '[FB]', Eb: '[GB]', F7: '[Fc]', Gm: '[GB]', C7: '[Gc]' };
  const low = { Bb: '[F,D]', Eb: '[G,E]', F7: '[A,E]', Gm: '[G,D]', C7: '[G,=E]' };
  const root = { Bb: ['B,,', 'F,'], Eb: ['E,', 'B,,'], F7: ['F,', 'C,'], Gm: ['G,', 'D,'], C7: ['C,', 'G,'] };
  const oom = (h) => play(h, (c) => `${root[c][0]}z ${root[c][1]}z`);
  const T = { Eb: 'e/g/b/g/ e/g/b/g/', Bb: 'd/f/b/f/ d/f/b/f/', F7: 'c/e/a/e/ c/e/a/e/', C7: '=e/g/b/g/ e/g/b/g/' };
  const trill = (h) => play(h, (c) => T[c]);
  const high = (h) => up(trill(h)).replace(/b'/g, 'b');         // b''' liegt über dem Umfang der Flöte
  const fan = (X) => `${X.Bb}>${X.Bb} ${X.Bb}${X.Bb} | ${X.Eb}>${X.Eb} ${X.Eb}2 | ${X.C7}>${X.C7} ${X.C7}${X.C7} | ${X.F7}2 z2 |`;
  const fin = (n) => `${n} z ${n}`;                              // letzter Takt: drei Achtel (das Stück beginnt mit Auftakt)
  const top3 = 'd\'2 b2 | f2 b2 | g2 b2 | a2 c\'2 |', top4 = 'd\'2 b2 | b2 g2 | a2 c\'2 | b z b |';
  const drum = 'zD,, zD,,', drum2 = 'D,,D,,/D,,/ D,,D,,';
  return {
    intro: 'z2 z2 | z2 z2 | z2 z2 | z2 z', bars: 4, rest: 'z4 | z4 | z4 | z4 |',
    voices: seat({
      'Flöte': [f('z4 | z4 | z4 | z f/=e/ f/g/ z |'), null, mp('z4 | z2 f/d/B/d/ | z4 | z2 f/e/c/A/ |'), null, null, mf(high(H.c1)), mf(high(H.c2)), mf(top3), f(top4)],
      'Oboe': [mf(fan({ Bb: 'd', Eb: 'e', C7: '=e', F7: 'f' })), null, null, mp('f2 d2 | B2 d2 | c2 e2 | e2 c2 |'), mp('f2 d2 | e2 g2 | c2 e2 | d4 |'), null, null, mf('f2 d2 | d2 f2 | e2 g2 | c2 e2 |'), mf('f2 d2 | d2 g2 | e2 c2 | d z d |')],
      'Klarinette': [mf(fan(two)), null, null, p(chop(H.a2, V)), p(chop(H.b2, V)), mp(trill(H.c1)), mp(trill(H.c2)), mf(chop(H.a1, two)), mf(end(chop(H.a4, two), fin('[FB]')))],
      'Fagott': [mf(fan({ Bb: 'B,', Eb: 'E,', C7: 'C,', F7: 'F,' })), mp(oom(H.a1)), mp(oom(H.a2)), mp(oom(H.a2)), mp(oom(H.b2)), null, null, mf(oom(H.a1)), mf(end(oom(H.a4), fin('B,')))],
      'Horn': [mf(fan(V)), p(chop(H.a1, V)), p(chop(H.a2, V)), null, null, mf('B2 G2 | F2 D2 | C2 E2 | D4 |'), mf('B2 E2 | D2 F2 | =E2 G2 | F2 E2 |'), mf(chop(H.a1, V)), mf(end(chop(H.a4, V), fin('[DF]')))],
      'Trompeten': [mf(fan(two)), null, null, null, null, null, null, mp(chop(H.a1, two)), mf(end(chop(H.a4, two), fin('[FB]')))],
      'Posaunen': [mf(fan(low)), null, p(chop(H.a2, low)), null, p(chop(H.b2, low)), p(hold(H.c1, low)), mp(hold(H.c2, low)), mf('[F,D]4 | [F,D]4 | [G,E]4 | [A,E]4 |'), f('[F,D]4 | [G,D]4 | [A,E]4 | [F,D] z [F,D] |')],
      'Tuba': [f(fan({ Bb: 'B,,', Eb: 'E,', C7: 'C,', F7: 'F,' })), mp(oom(H.a1)), mp(oom(H.a2)), p(oom(H.a2)), mp(oom(H.b2)), mp(oom(H.c1)), mp(oom(H.c2)), f(oom(H.a1)), f(end(oom(H.a4), fin('B,,')))],
      'Pauken': [f('B,,>B,, B,,B,, | B,,2 B,,2 | C>C CC | F,/F,/F,/F,/ F, z |'), null, null, null, null, null, null, mf('B,,2 F,2 | B,,2 F,2 | B,,2 z2 | F,2 F,F, |'), f('B,,2 F,2 | z4 | F,2 F,/F,/F,/F,/ | B,, z B,, |')],
      'Große Trommel': [f('C,,2 z2 | C,,2 z2 | C,,2 z2 | C,,2 z2 |'), mf(x4('C,,2 C,,2')), mf(x4('C,,2 C,,2')), mp(x4('C,,2 z2')), mp(x4('C,,2 z2')), mp(x4('C,,2 z2')), mp(x4('C,,2 z2')), f(x4('C,,2 C,,2')), f(`${'C,,2 C,,2 | '.repeat(3)}C,, z C,, |`)],
      'Kleine Trommel': [mf('D,,/D,,/D,,/D,,/ D,,D,, | D,,2 D,,2 | D,,/D,,/D,,/D,,/ D,,D,, | D,,/D,,/D,,/D,,/ D,, z |'), mp(x4(drum)), mp(x4(drum)), p(x4(drum)), p(`${`${drum} | `.repeat(3)}D,,D,,/D,,/ D,,/D,,/D,,/D,,/ |`), null, p(`z4 | z4 | z4 | D,,/D,,/D,,/D,,/ D,,/D,,/D,,/D,,/ |`), mf(x4(drum2)), mf(`${`${drum2} | `.repeat(3)}D,, z D,, |`)],
      'Triangel': [null, null, null, mp(x4('z2 a2')), mp(x4('z2 a2')), mp(x4('a2 a2')), mp(x4('a2 a2')), null, null],
      'Becken': [mf('^C,2 z2 | ^C,2 z2 | ^C,2 z2 | ^C,2 z2 |'), mp('^C,2 z2 | z4 | z4 | z4 |'), mp('z4 | z4 | z4 | z2 ^C,2 |'), null, null, null, null, mf('^C,2 z2 | ^C,2 z2 | ^C,2 z2 | ^C,2 z2 |'), f('^C,2 z2 | ^C,2 z2 | ^C,2 z2 | A, z [^C,A,] |')],
      'Harfe': [null, null, null, mp(chop(H.a2, V)), mp(chop(H.b2, V)), mp(chop(H.c1, V)), mp(chop(H.c2, V)), null, null],
      'Geigen': [mf(fan({ Bb: '[df]', Eb: '[eg]', C7: '[=eg]', F7: '[cf]' })), p(chop(H.a1, two)), p(chop(H.a2, two)), mp('f2 d2 | B2 d2 | c2 e2 | e2 c2 |'), mp('f2 d2 | e2 g2 | c2 e2 | d4 |'), p('g4 | f4 | e2 c2 | d4 |'), mp('g2 b2 | f2 d2 | =e2 g2 | a2 c2 |'), f(top3), f(top4)],
      'Bratschen': [mf(fan(V)), mp(chop(H.a1, V)), mp(chop(H.a2, V)), mp(chop(H.a2, V)), mp(chop(H.b2, V)), p(hold(H.c1, V)), mp(hold(H.c2, V)), mf(chop(H.a1, V)), mf(end(chop(H.a4, V), fin('[B,DF]')))],
      'Celli': [f(fan({ Bb: 'B,', Eb: 'E,', C7: 'C,', F7: 'F,' })), mp(oom(H.a1)), mp(oom(H.a2)), mp(oom(H.a2)), mp(oom(H.b2)), mf('B,2 G,2 | F,2 D,2 | C,2 E,2 | D,4 |'), mf('B,2 E,2 | D,2 F,2 | =E,2 G,2 | F,2 E,2 |'), f(oom(H.a1)), f(end(oom(H.a4), fin('B,')))],
      'Kontrabass': [f(fan({ Bb: 'B,,', Eb: 'E,', C7: 'C,', F7: 'F,' })), mf(oom(H.a1)), mf(oom(H.a2)), mp(oom(H.a2)), mp(oom(H.b2)), mp(oom(H.c1)), mp(oom(H.c2)), f(oom(H.a1)), f(end(oom(H.a4), fin('B,,')))],
    }),
  };
})();

// ---------- Amazing Grace ----------
// Ruhig: Harfe und weiche Streicher, beim zweiten Mal (twice) Hörner, hohe Geigen und ein großer Schluss.
// Abschnitte: Vorspiel, a b c d, a b c d (je 4 Takte 3/4, Auftakt ein Viertel; ganz am Ende nur zwei Viertel). Notiert in G-Dur.
const GRACE = (() => {
  const H = { i: 'G:6 | C:6 | G:6 | D7:6 |', a: 'G:6 | G7:6 | C:6 | G:6 |', b: 'G:6 | Em:6 | D:6 | D7:4 D:2 |', d: 'Em:6 | G:4 D7:2 | G:6 | G:6 |' };
  const V = { G: '[B,DG]', G7: '[B,D=F]', C: '[CEG]', Em: '[B,EG]', D: '[A,DF]', D7: '[A,CF]' };
  const horn = { G: '[DG]', G7: '[D=F]', C: '[EG]', Em: '[EG]', D: '[DF]', D7: '[CF]' };
  const low = { G: '[G,D]', G7: '[G,=F]', C: '[G,E]', Em: '[G,E]', D: '[F,D]', D7: '[F,C]' };
  const A = { G: 'G,DGBGD', G7: 'G,D=FBFD', C: 'C,G,CECG,', Em: 'E,B,EGEB,', D: 'D,A,DFDA,', D7: 'D,A,CFCA,' };
  const harp = (h) => play(h, (c, n) => (c === 'G' && n === 4 ? 'D,B,DG' : A[c].match(/=?[A-G],*/g).slice(0, n).join('')));
  const B = { i: 'G,6 | C,6 | D,6 | D,6 |', a: 'G,6 | =F,6 | E,6 | D,6 |', b: 'G,6 | E,6 | D,6 | D,2 E,2 F,2 |', c: 'G,6 | B,,6 | C,6 | G,,6 |', d: 'E,6 | D,6 | G,,4 D,2 | G,6 |' };
  const bye = (n) => `${n}4`;
  const Hd = 'Em:6 | G:4 D7:2 | G:6 | G:4 |';
  const top = { a: 'd4 g2 | g4 =f2 | e4 g2 | g4 d2 |', b: 'd4 g2 | g4 e2 | f4 a2 | c\'4 a2 |', c: 'b4 g2 | =f4 g2 | e4 g2 | g4 b2 |', d: 'b4 g2 | g4 f2 | g6 | g4 |' };
  return {
    intro: 'z2 z2 z2 | z2 z2 z2 | z2 z2 z2 | z2 z2', bars: 4, twice: true, rest: 'z6 | z6 | z6 | z6 |', restEnd: 'z6 | z6 | z6 | z4 |',
    voices: seat({
      'Flöte': [null, null, null, null, p('z6 | z6 | z2 b2 d\'2 | g\'4 z2 |'), null, mp(up('d4 g2 | g4 e2 | f4 a2 | a4 f2 |')), mp(up('d4 B2 | d4 =f2 | e4 g2 | g4 d2 |')), mf('b4 g2 | g4 f2 | g2 b2 d\'2 | g\'4 |')],
      'Oboe': [null, null, p('z6 | z6 | z2 F2 A2 | c4 A2 |'), null, p('z6 | z6 | z2 B2 d2 | g4 z2 |'), null, mp('z6 | z6 | z2 F2 A2 | c4 A2 |'), mp('B4 d2 | =f4 d2 | c4 e2 | d4 B2 |'), mp('g4 e2 | d4 c2 | d6 | d4 |')],
      'Klarinette': [null, null, p(hold(H.b, horn)), null, p(hold(H.d, horn)), p(hold(H.a, horn)), mp(hold(H.b, horn)), mp(hold(H.a, horn)), mf(hold(Hd, horn))],
      'Fagott': [null, null, null, null, p(B.d), p(B.a), mp(B.b), mp(B.c), mf(end(B.d, bye('G,')))],
      'Horn': [mp('D4 G2 | E4 G2 | B4 G2 | A4 z2 |'), null, null, p('G4 D2 | D4 =F2 | E4 C2 | D6 |'), null, mp('G4 D2 | D4 =F2 | E4 C2 | D6 |'), mp('G4 D2 | E4 G2 | F4 A2 | A4 F2 |'), mf(hold(H.a, horn)), mf(hold(Hd, horn))],
      'Trompeten': [null, null, null, null, null, null, null, null, mp('z6 | z6 | [GB]6 | [GB]4 |')],
      'Posaunen': [null, null, null, null, null, null, p(hold(H.b, low)), mp(hold(H.a, low)), mf(hold(Hd, low))],
      'Tuba': [null, null, null, null, null, null, p(B.b), mp(B.c), mf(end(B.d, bye('G,')))],
      'Pauken': [null, null, null, null, null, p('G,2 z4 | z6 | z6 | D,2 z4 |'), p('G,2 z4 | z6 | D,2 z4 | D,2 D,2 D,/D,/D,/D,/ |'), mp('G,2 z4 | z6 | z6 | G,2 z4 |'), mf('z6 | D,2 z2 D,/D,/D,/D,/ | G,/G,/G,/G,/ G,/G,/G,/G,/ G,/G,/G,/G,/ | G,4 |')],
      'Triangel': [null, null, null, null, p('z6 | z6 | z6 | a2 z4 |'), null, null, null, p('z6 | z6 | a2 z4 | a4 |')],
      'Becken': [null, null, null, null, null, null, null, mp('^C,2 z4 | z6 | z6 | z6 |'), mp('z6 | z6 | ^C,2 z4 | z4 |')],
      'Harfe': [mf(harp(H.i)), mp(harp(H.a)), mp(harp(H.b)), mp(harp(H.a)), mp(harp(H.d)), mf(harp(H.a)), mf(harp(H.b)), mf(harp(H.a)), mf(end(harp(H.d), '[G,DGB]4'))],
      'Geigen': [null, null, null, p('d6 | d6 | c6 | B6 |'), p('B6 | d4 c2 | B6 | B6 |'), mp(top.a), mf(top.b), f(top.c), f(top.d)],
      'Bratschen': [p(hold(H.i, V)), p(hold(H.a, V)), p(hold(H.b, V)), p(hold(H.a, V)), p(hold(H.d, V)), mp(hold(H.a, V)), mp(hold(H.b, V)), mf(hold(H.a, V)), mf(hold(Hd, V))],
      'Celli': [p(B.i), p(B.a), p(B.b), mp(B.c), mp(B.d), mp(B.a), mf(B.b), mf(B.c), mf(end(B.d, bye('G,')))],
      'Kontrabass': [null, null, p(B.b), p(B.c), p(B.d), mp(B.a), mp(B.b), mf(B.c), mf(end(B.d, bye('G,')))],
    }),
  };
})();

// ---------- Auld Lang Syne (Nehmt Abschied, Brüder) ----------
// Feierlicher Abschied: Harfe und Streicher, Hörner als zweite Stimme, im Refrain das ganze Orchester.
// Abschnitte: Vorspiel, S1, S2, R1, R2 (je 4 Takte, Auftakt ein Viertel, letzter Takt drei Viertel). Notiert in F-Dur.
const AULD = (() => {
  const H = { i: 'F:8 | Bb:8 | Gm:4 C7:4 | C7:8 |', s1: 'F:8 | C7:8 | F:4 F7:4 | Bb:8 |', s2: 'F:8 | C7:8 | Dm:4 Gm:2 C7:2 | F:8 |', r2: 'F:8 | C7:8 | Dm:4 Gm:2 C7:2 | F:6 |' };
  const V = { F: '[A,CF]', C7: '[G,CE]', F7: '[A,C_E]', Bb: '[B,DF]', Dm: '[A,DF]', Gm: '[B,DG]' };
  const horn = { F: '[CF]', C7: '[CE]', F7: '[C_E]', Bb: '[DF]', Dm: '[DF]', Gm: '[DG]' };
  const low = { F: '[A,C]', C7: '[G,E]', F7: '[A,_E]', Bb: '[B,D]', Dm: '[A,D]', Gm: '[B,D]' };
  const two = { F: '[Ac]', C7: '[Gc]', F7: '[Ac]', Bb: '[FB]', Dm: '[FA]', Gm: '[GB]' };
  const A = { F: ['F,', 'C', 'F', 'A', 'c', 'A', 'F', 'C'], C7: ['C,', 'G,', 'C', 'E', 'G', 'E', 'C', 'G,'], F7: ['F,', 'C', '_E', 'A'], Bb: ['B,,', 'F,', 'B,', 'D', 'F', 'D', 'B,', 'F,'], Dm: ['D,', 'A,', 'D', 'F'], Gm: ['G,', 'D', 'G', 'B'] };
  const B = { i: 'F,4 C,4 | B,,4 D,4 | G,4 C,4 | C,4 C,2 z2 |', s1: 'F,2 C,2 F,2 A,2 | C2 G,2 E,2 C,2 | F,2 A,2 _E,2 C,2 | B,,2 D,2 F,2 B,2 |', s2: 'F,2 C,2 F,2 A,2 | C2 G,2 E,2 C,2 | D,4 G,2 C,2 | F,2 C,2 F,2 A,2 |' };
  B.r2 = end(B.s2, 'F,2 C,2 F,2');
  const topI = 'c4 A4 | d4 B4 | d2 B2 c2 G2 | c4 z4 |';
  const top3 = 'a4 c\'4 | b4 g4 | a4 c\'2 a2 | b4 f4 |', top4 = 'a4 f4 | g4 b2 a2 | a4 g2 e2 | f6 |';
  const second = 'A4 F4 | G4 E4 | F4 D2 E2 | F6 z2 |';
  return {
    intro: 'z2 z2 z2 z2 | z2 z2 z2 z2 | z2 z2 z2 z2 | z2 z2 z2', bars: 4, rest: 'z8 | z8 | z8 | z8 |',
    voices: seat({
      'Flöte': [p(up(topI)), null, p('z8 | z8 | z8 | z2 a2 c\'2 f\'2 |'), mf(up('f4 a4 | g4 e4 | f4 _e4 | d4 f4 |')), mf(up('f4 a4 | g4 e4 | f4 d2 c2 | f6 |'))],
      'Oboe': [mp(topI), null, p('z8 | z8 | z8 | z2 c2 f2 z2 |'), mf('f4 a4 | g4 e4 | f4 _e4 | d4 f4 |'), mf(top4)],
      'Klarinette': [null, null, p(hold(H.s2, horn)), mp(roll(H.s1, { F: ['F', 'A', 'c', 'A'], C7: ['E', 'G', 'c', 'G'], F7: ['F', 'A', 'c', 'A'], Bb: ['F', 'B', 'd', 'B'] })), mp(end(roll(H.r2, { F: ['F', 'A', 'c', 'A'], C7: ['E', 'G', 'c', 'G'], Dm: ['F', 'A', 'd', 'A'], Gm: ['G', 'B'] }), 'FAcA F2'))],
      'Fagott': [null, null, p(B.s2), mf(B.s1), mf(B.r2)],
      'Horn': [p(hold(H.i, horn)), null, mp(second), mf(hold(H.s1, horn)), f(hold(H.r2, horn))],
      'Trompeten': [null, null, null, mp(hold(H.s1, two)), mp(hold(H.r2, two))],
      'Posaunen': [null, null, null, mp(hold(H.s1, low)), mf(hold(H.r2, low))],
      'Tuba': [null, null, null, mf('F,4 F,4 | C4 C,4 | F,4 _E,4 | B,,4 B,4 |'), mf('F,4 F,4 | C4 C,4 | D,4 G,2 C,2 | F,6 |')],
      'Pauken': [null, null, p('F,2 z6 | C2 z6 | z8 | F,2 z2 F,/F,/F,/F,/ F,/F,/F,/F,/ |'), mf('F,2 z2 F,2 F,2 | C2 z2 C2 C2 | F,2 z2 F,2 z2 | B,,2 z2 B,,2 z2 |'), f('F,2 z2 F,2 F,2 | C2 z2 C2 C2 | z6 C/C/C/C/ | F,2 C2 F,2 |')],
      'Große Trommel': [null, null, null, mf(x4('C,,2 z6')), mf('C,,2 z6 | C,,2 z6 | C,,2 z6 | C,,2 z4 |')],
      'Triangel': [null, null, null, p(x4('z4 a4')), p('z4 a4 | z4 a4 | z4 a4 | a2 z4 |')],
      'Becken': [null, null, null, mf('^C,2 z6 | z8 | z8 | ^C,2 z6 |'), mf('^C,2 z6 | z8 | z8 | [^C,A,]2 z4 |')],
      'Harfe': [mf(end(roll(H.i, { ...A, C7: ['C,', 'G,', 'C', 'E'] }), 'C,G,CE [Gc]2 z2')), mf(roll(H.s1, A)), mf(roll(H.s2, A)), mf(roll(H.s1, A)), mf(end(roll(H.r2, A), 'F,CFA [cf]2'))],
      'Geigen': [null, null, p('c4 A4 | B4 G4 | A4 B2 G2 | A6 z2 |'), f(top3), f(top4)],
      'Bratschen': [p(hold(H.i, V)), p(hold(H.s1, V)), p(hold(H.s2, V)), mf(hold(H.s1, V)), mf(hold(H.r2, V))],
      'Celli': [p(B.i), p(B.s1), mp(B.s2), mf(B.s1), f(B.r2)],
      'Kontrabass': [p(B.i), p(B.s1), mp(B.s2), mf(B.s1), f(B.r2)],
    }),
  };
})();
// Bei Stücken mit Auftakt fehlt dem letzten Takt der Auftakt: Pausen-Abschnitt am Schluss entsprechend kürzer
CIRCUS.restEnd = 'z4 | z4 | z4 | z3 |';
AULD.restEnd = 'z8 | z8 | z8 | z6 |';

export const MORE = {
  'zw-prince-of-denmark': VOLUNTARY, 'zw-tochter-zion': ZION, 'zw-paukenschlag': SURPRISE, 'zw-piratenlied': PIRATES,
  'zw-zirkusmarsch': CIRCUS, 'zw-amazing-grace': GRACE, 'zw-auld-lang-syne': AULD,
};
