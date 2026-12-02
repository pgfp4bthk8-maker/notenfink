// Lieder und Übungen als ABC-Text (https://abcnotation.com/wiki/abc:standard).
//
// Regeln (siehe CLAUDE.md):
// - Nur gemeinfreie Melodien und selbst geschriebene Übungen. Nur die Melodie, keine Sätze oder Arrangements.
// - Notiert für die B-Trompete: Das hier ist der Ton, der im Heft steht (klingt einen Ganzton tiefer).
// - Tonarten so gewählt, dass die Lieder etwa zwischen g (unter dem eingestrichenen c) und d'' liegen.
// - qpm = Zieltempo in Vierteln pro Minute. Der Tempo-Regler der App rechnet davon Prozent.
// - check: Melodie wurde noch nicht von einem Menschen gegengehört.
//
// ABC kurz: C = c' (eingestrichenes c), c = c'', G, = g (eine Oktave tiefer), ^ = Kreuz, _ = b,
// Zahl hinter der Note = Länge in Einheiten von L:, > = punktiert + kurz, z = Pause, | = Taktstrich.

export const SONGS = [
  {
    id: 'stille-nacht',
    title: 'Stille Nacht, heilige Nacht',
    group: 'weihnachten',
    qpm: 75,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'g – c\'\'',
    source: 'Melodie: Franz Xaver Gruber, 1818 (gemeinfrei), verbreitete Fassung',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:G
D>ED B,3 | D>ED B,3 | A2 A F3 | G2 G D3 |
E2 E G>FE | D>ED B,3 | E2 E G>FE | D>ED B,3 |
A2 A c>AF | G3 B3 | G>DB, D>CA, | G,6 |]`,
  },
  {
    id: 'o-tannenbaum',
    title: 'O Tannenbaum',
    group: 'weihnachten',
    qpm: 96,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'c\' – d\'\'',
    source: 'Volksweise (gemeinfrei)',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:F
C | F>F F2 G2 | A>A A3 A | G A B2 E2 | G2 F2 z c |
c A d3 c | c B B3 B | B G c3 B | B A A2 z C |
F>F F2 G2 | A>A A3 A | G A B2 E2 | G2 F2 z |]`,
  },
  {
    id: 'alle-jahre-wieder',
    title: 'Alle Jahre wieder',
    group: 'weihnachten',
    qpm: 100,
    key: 'C-Dur', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Melodie: Friedrich Silcher, 1842 (gemeinfrei)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
G3 A G2 F2 | E4 D4 | C2 D E F2 E2 | D6 z2 |
E2 G2 A2 G2 | c4 B2 A2 | G2 F E F2 G2 | E6 z2 |]`,
  },
  {
    id: 'leise-rieselt',
    title: 'Leise rieselt der Schnee',
    group: 'weihnachten',
    qpm: 90,
    key: 'C-Dur', signs: 'keine (einmal cis)', range: 'g – c\'\'',
    source: 'Text und Melodie: Eduard Ebel, 1895 (gemeinfrei)',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:C
E2 E D E D | C3- C2 z | C2 A, C B, A, | G,3- G,2 z |
D ^C D F E D | C3- C2 z | D>A A B A B | c3- c2 z |]`,
  },
  {
    id: 'o-du-froehliche',
    title: 'O du fröhliche',
    group: 'weihnachten',
    qpm: 120,
    key: 'C-Dur', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Melodie: „O sanctissima“, Sizilien, 18. Jh. (gemeinfrei)',
    check: true,
    abc: `X:1
M:C|
L:1/8
K:C
G4 A4 | G3 F (E2 F2) | G4 A4 | G3 F (E2 F2) |
G4 G4 | A4 B2 c2 | B4 A4 | G8 |
(D3 E) D2 E2 | (F3 G) F4 | (E3 F) E2 F2 | (G3 A) G4 |
(c2 B2) (A2 G2) | c2 A2 G2 F2 | E4 D4 | C8 |]`,
  },
  {
    id: 'kling-gloeckchen',
    title: 'Kling, Glöckchen, klingelingeling',
    group: 'weihnachten',
    qpm: 80,
    key: 'C-Dur', signs: 'keine (manchmal fis)', range: 'c\' – a\'',
    source: 'Volksweise, 1854 (gemeinfrei)',
    check: true,
    abc: `X:1
M:2/4
L:1/16
K:C
G4 E2 F2 | GAGA G4 | F4 D2 G2 | E8 |
D2D2 E2C2 | E4 D4 | F2F2 G2D2 | F4 E4 |
D2D2 E2^F2 | G4 D4 | E2A2 G2^F2 | A4 G4 |
G4 E2 F2 | GAGA G4 | F4 D2 G2 | E8 |]`,
  },
  {
    id: 'lasst-uns-froh',
    title: 'Lasst uns froh und munter sein',
    group: 'weihnachten',
    qpm: 120,
    key: 'C-Dur', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Volksweise aus dem Hunsrück (gemeinfrei)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
G2 G2 GA GF | E2 E2 E2 z2 | F2 F2 FG FE | D2 D2 D2 z2 |
C2 D2 E2 F2 | GA GA G2 z2 | c2 G2 GA GF | E2 D2 G2 z2 |
c2 G2 GA GF | E2 D2 C2 z2 |]`,
  },
  {
    id: 'ihr-kinderlein',
    title: 'Ihr Kinderlein, kommet',
    group: 'weihnachten',
    qpm: 88,
    key: 'C-Dur', signs: 'keine', range: 'h – c\'\'',
    source: 'Melodie: Johann Abraham Peter Schulz, 1794 (gemeinfrei)',
    check: true,
    abc: `X:1
M:2/4
L:1/8
K:C
G | G2 E G | G2 E G | F2 D F | E2 z G |
G2 E G | G2 E G | F2 D F | E2 z E |
D2 D D | F2 F F | E2 E E | A2 z A |
G2 G G | c2 G E | F2 D B, | C3 |]`,
  },
];

export const GROUPS = [
  { id: 'weihnachten', title: 'Weihnachtslieder' },
];

export const songById = (id) => SONGS.find((s) => s.id === id);

// Schläge für den Vorzähler aus der Taktart: wie viele Schläge pro Takt und wie lang einer ist (in Vierteln).
// 6/8 wird in zwei punktierten Vierteln gezählt, 2/2 (C|) in zwei Halben.
export function meterBeats(abc) {
  const m = /^M:\s*(\S+)/m.exec(abc);
  const v = m ? m[1] : '4/4';
  if (v === 'C') return { count: 4, len: 1 };
  if (v === 'C|') return { count: 2, len: 2 };
  const [num, den] = v.split('/').map(Number);
  if (!num || !den) return { count: 4, len: 1 };
  if (den === 8 && num % 3 === 0 && num > 3) return { count: num / 3, len: 1.5 };
  return { count: num, len: 4 / den };
}
