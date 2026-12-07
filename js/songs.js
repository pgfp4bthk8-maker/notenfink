// Lieder und Übungen als ABC-Text (https://abcnotation.com/wiki/abc:standard).
//
// Regeln (siehe CLAUDE.md):
// - Nur gemeinfreie Melodien und selbst geschriebene Übungen. Nur die Melodie, keine Sätze oder Arrangements.
// - Notiert für die B-Trompete: Das hier ist der Ton, der im Heft steht (klingt einen Ganzton tiefer).
// - Tonarten so gewählt, dass die Lieder etwa zwischen g (unter dem eingestrichenen c) und d'' liegen.
// - qpm = Zieltempo in Vierteln pro Minute. Der Tempo-Regler der App rechnet davon Prozent.
// - check: Melodie wurde noch nicht von einem Menschen gegengehört.
// - Akkorde ("C", "G7" …) für die Klavierbegleitung stehen in NOTIERTER Tonart, passend zu den Trompetennoten.
//   Die App zeigt sie ebenso notiert an, das Klavier transponiert selbst (seit 0.7.1). Einfache Begleitakkorde von Claude Code,
//   keine Sätze aus Büchern (Stand 03.12.2026: noch nicht am Klavier geprüft).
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
"G"D>ED B,3 | D>ED B,3 | "D7"A2 A F3 | "G"G2 G D3 |
"C"E2 E G>FE | "G"D>ED B,3 | "C"E2 E G>FE | "G"D>ED B,3 |
"D7"A2 A c>AF | "G"G3 B3 | G>DB, "D7"D>CA, | "G"G,6 |]`,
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
C | "F"F>F F2 "C"G2 | "F"A>A A3 A | "Gm"G A B2 "C7"E2 | G2 "F"F2 z c |
"F7"c A "Bb"d3 c | "C7"c B B3 B | B G c3 B | "F"B A A2 z C |
"F"F>F F2 "C"G2 | "F"A>A A3 A | "Gm"G A B2 "C7"E2 | G2 "F"F2 z |]`,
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
"C"G3 A G2 F2 | E4 "G"D4 | "C"C2 D E F2 E2 | "G"D6 z2 |
"C"E2 G2 "F"A2 "C"G2 | "F"c4 "G7"B2 A2 | "C"G2 F E "G7"F2 G2 | "C"E6 z2 |]`,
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
"C"E2 E D E D | C3- C2 z | "Am"C2 A, C B, A, | "G"G,3- G,2 z |
"G7"D ^C D F E D | "C"C3- C2 z | "Dm"D>A A "G7"B A B | "C"c3- c2 z |]`,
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
"C"G4 "F"A4 | "C"G3 F (E2 "G7"F2) | "C"G4 "F"A4 | "C"G3 F (E2 "G7"F2) |
"C"G4 G4 | "F"A4 "G"B2 "C"c2 | "G"B4 "D7"A4 | "G"G8 |
"G"(D3 E) D2 E2 | "G7"(F3 G) F4 | "C"(E3 F) E2 F2 | (G3 A) G4 |
"C"(c2 B2) "F"(A2 "C"G2) | "F"c2 A2 "C"G2 "G7"F2 | "C"E4 "G7"D4 | "C"C8 |]`,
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
"C"G4 E2 F2 | GAGA G4 | "G7"F4 D2 G2 | "C"E8 |
"G7"D2D2 "C"E2C2 | E4 "G7"D4 | F2F2 G2D2 | F4 "C"E4 |
"D7"D2D2 E2^F2 | "G"G4 D4 | "Am"E2A2 "D7"G2^F2 | A4 "G"G4 |
"C"G4 E2 F2 | GAGA G4 | "G7"F4 D2 G2 | "C"E8 |]`,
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
"C"G2 G2 GA GF | E2 E2 E2 z2 | "G7"F2 F2 FG FE | D2 D2 D2 z2 |
"C"C2 D2 E2 F2 | GA GA G2 z2 | c2 G2 GA GF | E2 "G7"D2 G2 z2 |
"C"c2 G2 GA GF | E2 "G7"D2 "C"C2 z2 |]`,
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
G | "C"G2 E G | G2 E G | "G7"F2 D F | "C"E2 z G |
G2 E G | G2 E G | "G7"F2 D F | "C"E2 z E |
"G"D2 D D | "G7"F2 F F | "C"E2 E E | "F"A2 z A |
"C"G2 G G | c2 G E | "G7"F2 D B, | "C"C3 |]`,
  },
  // Trompeten-Klassiker (seit 0.34.0): berühmte, gemeinfreie Melodien der Barockzeit und Klassik, nur die Melodie,
  // ohne Triller und Verzierungen, in eine bequeme Lage für die B-Trompete gesetzt (Original-Tonart steht in source).
  {
    id: 'ode-an-die-freude',
    title: 'Ode an die Freude',
    group: 'klassiker',
    qpm: 104,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'c\' – c\'\'',
    source: 'Melodie: Ludwig van Beethoven, 9. Sinfonie, 1824 (gemeinfrei), Thema ohne Synkope',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:F
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"A3 G G4 |
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"G3 F "F"F4 |
"C"G2 G2 "F"A2 F2 | "C"G2 AB "F"A2 F2 | "C"G2 AB "F"A2 "C"G2 | "F"F2 "G7"G2 "C"C4 |
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"G3 F "F"F4 |]`,
  },
  {
    id: 'te-deum',
    title: 'Te Deum – Eurovisions-Fanfare',
    group: 'klassiker',
    qpm: 116,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'g – h\'',
    source: 'Marc-Antoine Charpentier, Te Deum H. 146, um 1690 (gemeinfrei), Anfang des Präludiums (Original D-Dur), ohne Verzierungen',
    check: true,
    abc: `X:1
M:2/2
L:1/8
K:G
"G"D2 | "G"G2 GA B2 G2 | "D"D4 "G"B,3 B, | "C"C2 DC B,C D2 | "D"AG AB A2 D2 |
"G"G2 GA B2 G2 | "D"D4 "G"B,3 B, | "C"CD "G"B,C "D"A,3 G, | "G"G,6 |]`,
  },
  {
    id: 'prince-of-denmark',
    title: 'Trumpet Voluntary (Clarke)',
    group: 'klassiker',
    qpm: 104,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'h – c\'\'',
    source: 'Jeremiah Clarke, „Prince of Denmark\'s March“, um 1700 (gemeinfrei), Teile A – C – A (Original D-Dur), ohne Triller',
    check: true,
    abc: `X:1
M:2/2
L:1/8
K:G
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 A2 B2 G2 | "D"A2 D2 D2 D2 |
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 "C"A2 "D"A3 G | "G"G8 ||
"D"D2 B,C D2 G2 | D2 B,C D2 G2 | D2 B,C D2 G2 | F6 D2 |
A2 FG A2 B2 | A2 FG A2 B2 | A2 "G"GF "A7"E3 D | "D"D8 ||
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 A2 B2 G2 | "D"A2 D2 D2 D2 |
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 "C"A2 "D"A3 G | "G"G8 |]`,
  },
  {
    id: 'tochter-zion',
    title: 'Tochter Zion (Händel)',
    group: 'klassiker',
    qpm: 100,
    key: 'C-Dur', signs: 'keine, im Mittelteil fis', range: 'h – c\'\'',
    source: 'Melodie: Georg Friedrich Händel, 1747 (gemeinfrei), Teile A – B – A (Original G-Dur)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
"C"G4 E3 F | G4 C4 | "G7"DE FG "C"F2 E2 | "G"D8 |
"C"GF GA G2 G2 | c4 G4 | "F"F2 "C"E2 "G7"D2 D2 | "C"C8 ||
"C"ED EF E2 E2 | "G"D4 "C"C4 | "F"F2 "C"E2 "D7"D2 C2 | "G"B,8 |
"C"CB, CD C2 C2 | "D7"A4 ^F4 | "G"G2 AG "D7"^F3 G | "G"G8 ||
"C"G4 E3 F | G4 C4 | "G7"DE FG "C"F2 E2 | "G"D8 |
"C"GF GA G2 G2 | c4 G4 | "F"F2 "C"E2 "G7"D2 D2 | "C"C8 |]`,
  },
];

export const GROUPS = [
  { id: 'weihnachten', title: 'Weihnachtslieder' },
  { id: 'klassiker', title: 'Trompeten-Klassiker' },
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
