// Lieder und Übungen als ABC-Text (https://abcnotation.com/wiki/abc:standard).
//
// Regeln (siehe CLAUDE.md):
// - Nur gemeinfreie Melodien und selbst geschriebene Übungen. Nur die Melodie, keine Sätze oder Arrangements.
// - Notiert für die B-Trompete: Das hier ist der Ton, der im Heft steht (klingt einen Ganzton tiefer).
// - Tonarten so gewählt, dass die Lieder etwa zwischen g (unter dem eingestrichenen c) und d'' liegen.
// - qpm = Zieltempo in Vierteln pro Minute. Der Tempo-Regler der App rechnet davon Prozent.
//   Seit 0.62.0 alle Zieltempi × 0,85 (Nutzer-Entscheidung 19.12.2026: 100 % war meist zu schnell, das alte 85 % ist das neue 100 %).
// - check: Melodie wurde noch nicht von einem Menschen gegengehört.
// - Akkorde ("C", "G7" …) für die Klavierbegleitung stehen in NOTIERTER Tonart, passend zu den Trompetennoten.
//   Die App zeigt sie ebenso notiert an, das Klavier transponiert selbst (seit 0.7.1). Einfache Begleitakkorde von Claude Code,
//   keine Sätze aus Büchern (Stand 03.12.2026: noch nicht am Klavier geprüft).
//
// ABC kurz: C = c' (eingestrichenes c), c = c'', G, = g (eine Oktave tiefer), ^ = Kreuz, _ = b,
// Zahl hinter der Note = Länge in Einheiten von L:, > = punktiert + kurz, z = Pause, | = Taktstrich.

// Ruhige Stücke klingen beim Vorspielen weicher (seit 0.85.0, Nutzer-Wunsch 31.12.2026: die Trompete klang manchmal
// schrill): Flügelhorn-Klang sounds/flugelhorn-mp3 statt der Trompete. Neue ruhige Lieder hier eintragen.
const SOFT_SONGS = ['stille-nacht', 'alle-jahre-wieder', 'leise-rieselt', 'suesser-die-glocken', 'es-ist-ein-ros', 'ihr-kinderlein',
  'der-mond', 'kommt-ein-vogel', 'muss-i-denn', 'amazing-grace', 'auld-lang-syne', 'fink-blues'];
export const FLUGELHORN = 59;   // freier Platz in der Klang-Liste von abcjs, siehe player.js
/** Klang-Nummer (General MIDI) für ein Lied: Trompete 56 wird bei ruhigen Stücken zum Flügelhorn. id auch 'zw-…' und 'zw-…-a' */
export function songProgram(program, id) {
  return program === 56 && SOFT_SONGS.includes(String(id || '').replace(/^zw-/, '').replace(/-[abc]$/, '')) ? FLUGELHORN : program;
}

export const SONGS = [
  {
    id: 'stille-nacht',
    title: 'Stille Nacht, heilige Nacht',
    group: 'weihnachten',
    qpm: 51,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'g – c\'\'',
    source: 'Melodie: Franz Xaver Gruber, 1818 (gemeinfrei), verbreitete Fassung',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:G
"G"!p!D>ED B,3 | D>ED B,3 | "D7"A2 A F3 | "G"G2 G D3 |
"C"!mp!E2 E G>FE | "G"D>ED B,3 | "C"!p!E2 E G>FE | "G"D>ED B,3 |
"D7"!crescendo(!A2 A c>A!crescendo)!F | "G"!mf!G3 B3 | !diminuendo(!G>DB, "D7"D>C!diminuendo)!A, | "G"!p!G,6 |]`,
  },
  {
    id: 'o-tannenbaum',
    title: 'O Tannenbaum',
    group: 'weihnachten',
    qpm: 68,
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
    qpm: 71,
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
    qpm: 65,
    key: 'C-Dur', signs: 'keine (einmal cis)', range: 'g – c\'\'',
    source: 'Text und Melodie: Eduard Ebel, 1895 (gemeinfrei)',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:C
"C"!p!E2 E D E D | C3- C2 z | "Am"C2 A, C B, A, | "G"G,3- G,2 z |
"G7"D ^C D F E D | "C"C3- C2 z | "Dm"!crescendo(!D>A A "G7"B A !crescendo)!B | "C"!mf!c3- c2 z |]`,
  },
  {
    id: 'o-du-froehliche',
    title: 'O du fröhliche',
    group: 'weihnachten',
    qpm: 85,
    key: 'C-Dur', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Melodie: „O sanctissima“, Sizilien, 18. Jh. (gemeinfrei)',
    check: true,
    abc: `X:1
M:C|
L:1/8
K:C
"C"!mf!G4 "F"A4 | "C"G3 F (E2 "G7"F2) | "C"G4 "F"A4 | "C"G3 F (E2 "G7"F2) |
"C"!f!G4 G4 | "F"A4 "G"B2 "C"c2 | "G"B4 "D7"A4 | "G"G8 |
"G"(!p!D3 E) D2 E2 | "G7"(F3 G) F4 | "C"(!crescendo(!E3 F) E2 F2 | (G3 A) !crescendo)!G4 |
"C"(!f!c2 B2) "F"(A2 "C"G2) | "F"c2 A2 "C"G2 "G7"F2 | "C"E4 "G7"D4 | "C"C8 |]`,
  },
  {
    id: 'kling-gloeckchen',
    title: 'Kling, Glöckchen, klingelingeling',
    group: 'weihnachten',
    qpm: 68,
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
    qpm: 85,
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
    qpm: 68,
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
  // Weitere Weihnachtslieder (seit 0.36.0): Notenquelltexte der deutschen Wikipedia (07.12.2026) von Claude Code selbst
  // nachgerechnet (LilyPond relativ). Jingle Bells ohne Quelltext dort – nur der allbekannte Refrain, aus dem Gedächtnis.
  {
    id: 'morgen-weihnachtsmann',
    title: 'Morgen kommt der Weihnachtsmann',
    group: 'weihnachten',
    qpm: 75,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'f\' – d\'\'',
    source: 'Melodie: „Ah ! vous dirai-je, maman“, Frankreich, 18. Jahrhundert (gemeinfrei), Original D-Dur; Text: Hoffmann von Fallersleben, 1835',
    check: true,
    abc: `X:1
M:4/4
L:1/4
K:F
"F"F F c c | "Bb"d d "F"c2 | "Bb"B B "F"A A | "C7"G2 "F"F2 |
"F"c c "Bb"B B | "F"A A "C"G2 | "F"c c "Bb"B B | "F"A A "C"G2 |
"F"F F c c | "Bb"d d "F"c2 | "Bb"B B "F"A A | "C7"G2 "F"F2 |]`,
  },
  {
    id: 'jingle-bells',
    title: 'Jingle Bells (Refrain)',
    group: 'weihnachten',
    qpm: 85,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'g\' – d\'\'',
    source: 'James Lord Pierpont, 1857 (gemeinfrei), nur der Refrain',
    check: true,
    abc: `X:1
M:4/4
L:1/4
K:G
"G"B B B2 | B B B2 | B d G A | B4 |
"C"c c c c | "G"c B B B/B/ | "A7"B A A B | "D7"A2 d2 |
"G"B B B2 | B B B2 | B d G A | B4 |
"C"c c c c | "G"c B B B/B/ | "D7"d d c A | "G"G4 |]`,
  },
  {
    id: 'kommet-ihr-hirten',
    title: 'Kommet, ihr Hirten',
    group: 'weihnachten',
    qpm: 78,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'c\' – d\'\'',
    source: 'Volksweise aus Böhmen, vor 1847 (gemeinfrei); Text: Carl Riedel, 1870',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:F
"F"c2 cA "Bb"dB | "F"c2 cA "Bb"dB | "F"c2 Ac "C7"GA | "F"F6 |
"F"c2 cA "Bb"dB | "F"c2 cA "Bb"dB | "F"c2 Ac "C7"GA | "F"F6 |
"F"F2 AF Ac | "Bb"F2 "F"AF "C"GC | "Dm"F2 AF "F"Ac | "Dm"F2 AF "C7"GC |
"F"c2 Ac "C7"GA | "F"F4 z2 |]`,
  },
  {
    id: 'suesser-die-glocken',
    title: 'Süßer die Glocken nie klingen',
    group: 'weihnachten',
    qpm: 61,
    key: 'C-Dur', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Volksweise aus Thüringen, seit 1841 überliefert (gemeinfrei), Original F-Dur; Text: Friedrich Wilhelm Kritzinger',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:C
"C"E>E E E D E | "G7"G2 F D3 | D>D D D C D | "C"E3- E2 z |
"C"G>G G G E C | "F"c2 A A3 | "C"G>A G "G7"G F D | "C"C3- C2 z |
"G7"D>D F "C"E E G | G>F E "G"D3 | "G7"D>D F "C"E E G | G>F E "G"D3 |
"C"G>F E E D C | "F"c3 A3 | "C"G>A G "G7"G F D | "C"C3- C2 z |]`,
  },
  {
    id: 'es-ist-ein-ros',
    title: 'Es ist ein Ros entsprungen',
    group: 'weihnachten',
    qpm: 65,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'c\' – d\'\'',
    source: 'Melodie: Speyerer Gesangbuch, 1599, Satz Michael Praetorius 1609 (gemeinfrei), nur die Melodie',
    check: true,
    abc: `X:1
M:4/4
L:1/4
K:F
"F"c2 | "F"c c "Bb"d "F"c | "C"c2 "Dm"A2 | "Bb"B2 "F"A "C"G- | "Dm"G F2 "C"E | "F"F2 c2 |
"F"c c "Bb"d "F"c | "C"c2 "Dm"A2 | "Bb"B2 "F"A "C"G- | "Dm"G F2 "C"E | "F"F2 z A |
"Gm"G "C"E "F"F "Gm"D | "C"C2 z c | "C"c "F"c "Bb"d "F"c | "C"c2 "Dm"A2 | "Gm"B2 "F"A "Bb"G- | "C"G F2 E | "F"F2 |]`,
  },
  {
    id: 'morgen-kinder',
    title: 'Morgen, Kinder, wird’s was geben',
    group: 'weihnachten',
    qpm: 71,
    key: 'D-Dur', signs: '2 ♯ (fis, cis)', range: 'a – d\'\'',
    source: 'Melodie: Berlin, um 1811 (gemeinfrei), die heute meist gesungene Fassung, Original G-Dur; Text: Karl Friedrich Splittegarb',
    check: true,
    abc: `X:1
M:2/4
L:1/8
K:D
"D"D D D A, | F F F D | "A7"A A G G | "D"F F "A7"E2 |
"D"D D D A, | F F F D | "A7"A A G G | "D"F F "A7"E2 |
"D"A A F D | "G"B B "D"A2 | d>A F D | "A7"A A "D"D2 |]`,
  },
  // Trompeten-Klassiker (seit 0.34.0): berühmte, gemeinfreie Melodien der Barockzeit und Klassik, nur die Melodie,
  // ohne Triller und Verzierungen, in eine bequeme Lage für die B-Trompete gesetzt (Original-Tonart steht in source).
  {
    id: 'ode-an-die-freude',
    title: 'Ode an die Freude',
    group: 'klassiker',
    qpm: 75,   // seit 0.59.1 88 (vorher 104 – zu schnell, Rückmeldung des Nutzers 19.12.2026), seit 0.62.0 × 0,85
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'f\' – c\'\'',
    source: 'Melodie: Ludwig van Beethoven, 9. Sinfonie, 1824 (gemeinfrei), Thema ohne Synkope, der tiefe Ton in Takt 12 eine Oktave höher (Wunsch des Nutzers)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:F
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"A3 G G4 |
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"G3 F "F"F4 |
"C"G2 G2 "F"A2 F2 | "C"G2 AB "F"A2 F2 | "C"G2 AB "F"A2 "C"G2 | "F"F2 "G7"G2 "C"c4 |
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"G3 F "F"F4 |]`,
  },
  {
    id: 'te-deum',
    title: 'Te Deum – Eurovisions-Fanfare',
    group: 'klassiker',
    qpm: 99,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'd\' – d\'\'',
    source: 'Marc-Antoine Charpentier, Te Deum H. 146, um 1690 (gemeinfrei), Anfang des Präludiums (Original D-Dur), ohne Verzierungen',
    check: true,
    // Bis 0.34.0 lag hier ab Takt 2 alles eine Oktave zu tief (der Sprung nach oben fehlte) – Hinweis des Nutzers.
    abc: `X:1
M:2/2
L:1/8
K:G
"G"D2 | "G"G2 GA B2 G2 | "D"d4 "G"B3 B | "C"c2 dc Bc d2 | "D"AG AB A2 D2 |
"G"G2 GA B2 G2 | "D"d4 "G"B3 B | "C"cd "G"Bc "D"A3 G | "G"G6 |]`,
  },
  {
    id: 'prince-of-denmark',
    title: 'Trumpet Voluntary (Clarke)',
    group: 'klassiker',
    qpm: 88,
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
    qpm: 85,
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
  // Volks- und Kinderlieder (seit 0.35.0): Melodien aus den Notenquelltexten der deutschen Wikipedia-Artikel
  // (07.12.2026 gelesen), alle gemeinfrei, von Claude Code in ABC übertragen; Original-Tonart steht in source, wenn sie abweicht.
  {
    id: 'kuckuck',
    title: 'Kuckuck, Kuckuck, ruft’s aus dem Wald',
    group: 'volkslieder',
    qpm: 102,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'g\' – d\'\'',
    source: 'Volksweise aus Österreich und Bayern, um 1817 (gemeinfrei); Text: Hoffmann von Fallersleben',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:G
"G"!f!d2 B2 z2 | !p!d2 B2 z2 | "D7"!mf!A2 G2 A2 | "G"G6 |
"D7"A2 A2 B2 | c4 A2 | "G"B2 B2 c2 | d4 B2 |
!f!d4 B2 | !p!d4 B2 | "D7"!mf!c2 B2 A2 | "G"G6 |]`,
  },
  {
    id: 'bruder-jakob',
    title: 'Bruder Jakob (Kanon)',
    group: 'volkslieder',
    qpm: 85,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'c\' – d\'\'',
    source: 'Französischer Kanon, 18. Jahrhundert (gemeinfrei), Original D-Dur. Als Kanon: die zweite Stimme (z. B. Klavier) setzt nach zwei Takten ein',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:F
"F"F2 G2 A2 F2 | F2 G2 A2 F2 | A2 B2 c4 | A2 B2 c4 |
c>d cB A2 F2 | c>d cB A2 F2 | F2 "C"C2 "F"F4 | F2 "C"C2 "F"F4 |]`,
  },
  {
    id: 'alle-voegel',
    title: 'Alle Vögel sind schon da',
    group: 'volkslieder',
    qpm: 88,
    key: 'C-Dur', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Volksweise, gedruckt 1844 (gemeinfrei), Original D-Dur; Text: Hoffmann von Fallersleben',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
"C"C3 E G2 c2 | "F"A2 cA "C"G4 | "G7"F3 G "C"E2 C2 | "G7"D4 "C"C2 z2 |
"C"G2 G2 "G7"F2 F2 | "C"E2 GE "G"D4 | "C"G2 G2 "G7"F2 F2 | "C"E2 GE "G"D4 |
"C"C3 E G2 c2 | "F"A2 cA "C"G4 | "G7"F3 G "C"E2 C2 | "G7"D4 "C"C2 z2 |]`,
  },
  {
    id: 'fuchs-gans',
    title: 'Fuchs, du hast die Gans gestohlen',
    group: 'volkslieder',
    qpm: 102,
    key: 'D-Dur', signs: '2 ♯ (fis, cis)', range: 'd\' – d\'\'',
    source: 'Volksweise (gemeinfrei); Text: Ernst Anschütz, 1824',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:D
"D"D2 E2 F2 G2 | A2 A2 A2 A2 | "G"B2 G2 d2 B2 | "D"A8 |
"G"B2 G2 d2 B2 | "D"A8 | "A7"A2 G2 G2 G2 | G2 "D"F2 F2 F2 |
"A7"F2 E2 F2 E2 | "D"D2 F2 A4 | "A7"A2 G2 G2 G2 | G2 "D"F2 F2 F2 |
"A7"F2 E2 F2 E2 | "D"D8 |]`,
  },
  {
    id: 'kommt-ein-vogel',
    title: 'Kommt ein Vogel geflogen',
    group: 'volkslieder',
    qpm: 92,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'e\' – d\'\'',
    source: 'Volksweise aus Österreich, um 1824 (gemeinfrei)',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:F
AB | "F"c2 A2 A2 | A2 "C7"G2 GA | B2 G2 Gd | "F"c2 z2 AB |
"F"c2 A2 A2 | A2 "C7"G2 GA | B2 E2 E2 | "F"F2 z2 |]`,
  },
  {
    id: 'der-mond',
    title: 'Der Mond ist aufgegangen',
    group: 'volkslieder',
    qpm: 68,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'f\' – d\'\'',
    source: 'Melodie: Johann Abraham Peter Schulz, 1790 (gemeinfrei); Text: Matthias Claudius',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:F
!p!F2 | "C"G2 "F"F2 "Bb"B2 "F"A2 | "C"G4 "F"F2 A2 | A2 A2 "Bb"d2 "F"c2 | "Bb"B4 "F"A2 !mp!A2 |
A2 A2 "Bb"B2 "F"A2 | "C"G6 "F"F2 | "C"G2 "F"F2 "Bb"B2 "F"A2 | "C"G4 "F"F2 A2 |
A2 A2 "Bb"d2 "F"c2 | "Bb"B4 "F"A2 A2 | !diminuendo(!A2 A2 "Bb"B2 "F"!diminuendo)!A2 | "C7"!p!G2 G2 "F"F2 |]`,
  },
  {
    id: 'gedanken-frei',
    title: 'Die Gedanken sind frei',
    group: 'volkslieder',
    qpm: 95,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'g – h\'',
    source: 'Volksweise, um 1810–1820, gedruckt 1842 (gemeinfrei), Original C-Dur',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:G
DD | "G"G2 G2 BG | D4 D2 | "D7"C2 A,2 D2 | "G"B,2 G,2 D2 |
G2 G2 BG | D4 D2 | "D7"C2 A,2 D2 | "G"B,2 G,2 G2 |
"D"F2 A2 A2 | "G"G2 B2 B2 | "D"F2 A2 A2 | "G"G2 B2 G2 |
"C"E2 E2 GE | "G"D4 DB | BA G2 "D7"F2 | "G"G4 |]`,
  },
  {
    id: 'muss-i-denn',
    title: 'Muss i denn',
    group: 'volkslieder',
    qpm: 95,
    key: 'B-Dur', signs: '2 ♭ (b, es)', range: 'b – b\'',
    source: 'Altwürttembergische Volksweise, Satz von Friedrich Silcher 1827 (gemeinfrei), nur die Melodie, Original Es-Dur',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:Bb
B,C | "Bb"D2 DF "F7"E2 EG | F2 FE "Bb"D2 D2 | F2 FE DD DF | "F7"E2 E2 C2 F2 |
"Bb"D4 z2 B,C | D2 DF "F7"E2 EG | F2 FE "Bb"D2 D2 | F2 FE DD DF | "F7"E2 E2 C2 F2 |
"Bb"D4 z2 B,D | "F7"C3 D E2 C2 | "Bb"D3 E F2 FF | "Eb"G2 G2 B2 "F7"AG | "Bb"F4 z2 B,D |
F2 FG F2 FB | "F7"F2 FE "Bb"D4 | F2 FE D2 DF | "F7"E2 E2 C2 F2 | "Bb"D4 z2 |]`,
  },
  // Neue Lieder seit 0.72.0 (Nutzer-Wunsch 28.12.2026): fünf alte Melodien, fünf selbst geschriebene Stücke.
  // minor: Moll-Stück; K: nennt die Dur-Tonart mit denselben Vorzeichen (siehe minorName)
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    group: 'volkslieder',
    qpm: 76,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'd\' – d\'\'',
    source: 'Melodie „New Britain“, USA 1829 (gemeinfrei)',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:G
D2 | "G"G4 BG | "G7"B4 A2 | "C"G4 E2 | "G"D4 D2 |
"G"G4 BG | "Em"B4 A2 | "D"d6- | "D7"d4 B2 |
"G"d3 B dB | "G7"G4 D2 | "C"E3 G GE | "G"D4 D2 |
"Em"G4 BG | "D7"B4 A2 | "G"G6- | G4 |]`,
  },
  {
    id: 'auld-lang-syne',
    title: 'Auld Lang Syne (Nehmt Abschied, Brüder)',
    group: 'volkslieder',
    qpm: 84,
    key: 'F-Dur', signs: '1 ♭ (b)', range: 'c\' – d\'\'',
    source: 'Schottische Volksweise, 18. Jahrhundert (gemeinfrei)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:F
C2 | "F"F3 F F2 A2 | "C7"G3 F G2 A2 | "F"F3 F "F7"A2 c2 | "Bb"d6 d2 |
"F"c3 A A2 F2 | "C7"G3 F G2 A2 | "Dm"F3 D "Gm"D2 "C7"C2 | "F"F6 d2 |
"F"c3 A A2 F2 | "C7"G3 F G2 d2 | "F"c3 A "F7"A2 c2 | "Bb"d6 d2 |
"F"c3 A A2 F2 | "C7"G3 F G2 A2 | "Dm"F3 D "Gm"D2 "C7"C2 | "F"F6 |]`,
  },
  {
    id: 'kuckuck-esel',
    title: 'Der Kuckuck und der Esel',
    group: 'volkslieder',
    qpm: 108,
    key: 'C-Dur', signs: 'keine', range: 'c\' – a\'',
    source: 'Melodie: Carl Friedrich Zelter, 1810 (gemeinfrei), Original F-Dur',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
G2 | "C"E2 G2 E2 G2 | "Dm"F2 F2 z2 F2 | "G7"D2 F2 D2 F2 | "C"E4 z2 GF |
E2 E2 E2 E2 | "Dm"F2 F2 z2 FE | "G7"D2 D2 D2 D2 | "C"E2 E2 z2 C2 |
C2 D2 "Am"E2 F2 | "A7"G3 A "Dm"G2 F2 | "C"E2 E2 "G7"D2 D2 | "C"C4 z2 |]`,
  },
  {
    id: 'paukenschlag',
    title: 'Paukenschlag-Sinfonie (Haydn)',
    group: 'klassiker',
    qpm: 60,
    key: 'C-Dur', signs: 'keine', range: 'g – c\'\'',
    source: 'Joseph Haydn, Sinfonie Nr. 94, 2. Satz, 1791 (gemeinfrei), Anfang des Themas; Variation und Schluss von Notenfink',
    check: true,
    abc: `X:1
M:2/4
L:1/8
K:C
"C"!p!C C E E | G G E2 | "G7"F F D D | B, B, G,2 |
"C"C C E E | G G E2 | "D7"c c ^F F | "G"G2 z2 |
"C"!pp!C C E E | G G E2 | "G7"F F D D | B, B, G,2 |
"C"C C E E | G G E2 | "D7"c c ^F F | "G"G z "^Bumm!"!ff!G2 |
"C"!mf!CC/C/ EE/E/ | GG/G/ E2 | "G7"FF/F/ DD/D/ | B,B,/B,/ G,2 |
"C"CC/C/ EE/E/ | GG/G/ E2 | "D7"cB/A/ ^FA | "G"G2 z G |
"C"!f!EE/G/ c G | "F"A/G/F "C"E2 | "G7"D/E/F D B, | "C"C2 z2 |]`,
  },
  {
    id: 'bergkoenig',
    title: 'In der Halle des Bergkönigs (Grieg)',
    group: 'klassiker',
    qpm: 100,
    key: 'a-Moll', signs: 'keine', minor: true, range: 'a – c\'\'',
    source: 'Edvard Grieg, Peer Gynt, 1875 (gemeinfrei), Thema mit vereinfachtem Schluss, Original h-Moll',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
"Am"!p!A,B, CD EC E2 | _EB, E2 D_B, D2 | A,B, CD EC EA | "C"GE CE G2 z2 |
"Am"A,B, CD EC E2 | _EB, E2 D_B, D2 | A,B, CD EC EA | "C"GE CE G2 z2 |
"E"!mp!E^F ^GA B^G B2 | c^G c2 B^G B2 | E^F ^GA B^G B2 | c^G c2 B2 z2 |
"E"E^F ^GA B^G B2 | c^G c2 B^G B2 | E^F ^GA B^G B2 | c^G c2 B2 z2 |
"Am"!mf!A,B, CD EC E2 | _EB, E2 D_B, D2 | !crescendo(!A,B, CD EC EA | "C"GE CE !crescendo)!G2 z2 |
"Am"!f!A,B, CD EC E2 | _EB, E2 D_B, D2 | A,B, CD EC EA | "C"GE CE "Am"!ff!A,2 z2 |]`,
  },
  {
    id: 'fink-fanfare',
    title: 'Finken-Fanfare',
    group: 'eigene',
    qpm: 92,
    key: 'C-Dur', signs: 'keine', range: 'h – d\'\'',
    source: 'Selbst geschrieben für Notenfink, 2026',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
"C"!f!G3 G G2 c2 | G2 E2 C4 | "F"A3 A A2 c2 | "G"G6 z2 |
"C"G3 G G2 c2 | G2 E2 E4 | "Dm"F3 E "G7"D2 G2 | "C"C6 z2 |
"F"!mp!A3 G F2 A2 | "C"G3 F E2 C2 | "G7"D3 E D2 B,2 | "C"C2 E2 G4 |
"F"A3 G F2 A2 | "C"G2 c2 G2 E2 | "D7"!crescendo(!^F3 E F2 A2 | "G"G4 z2 !crescendo)!G2 |
"C"!f!G3 G G2 c2 | G2 E2 C4 | "F"A3 A A2 c2 | "G"B2 A2 G4 |
"C"G3 G c2 G2 | "F"A2 c2 "G7"B2 d2 | "C"c3 G E2 G2 | c6 z2 |]`,
  },
  {
    id: 'piratenlied',
    title: 'Piraten auf dem Trockenen',
    group: 'eigene',
    qpm: 100,
    key: 'd-Moll', signs: '1 ♭ (b)', minor: true, range: 'cis\' – d\'\'',
    source: 'Selbst geschrieben für Notenfink, 2026',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:F
"Dm"!p!D2 D DEF | "A7"E2 E E3 | "Dm"F2 F FGA | "Gm"G3 "A7"E3 |
"Dm"A2 A AGF | "Gm"B2 A G3 | "A7"A2 G E^CE | "Dm"D6 |
"F"!f!c2 c cBA | "C"G2 G G3 | "Bb"B2 B BAG | "F"F2 F F3 |
"Gm"G2 A B2 G | "Dm"A2 G F2 D | "A7"E2 F E2 ^C | "Dm"D3 A3 |
"Dm"!p!D2 D DEF | "A7"E2 E E3 | "Dm"!crescendo(!F2 F FGA | "Gm"B3 "A7"!crescendo)!A3 |
"Dm"!f!d2 A F2 A | "Gm"B2 A G2 F | "A7"E2 F E2 ^C | "Dm"D6 |]`,
  },
  {
    id: 'raketen-rock',
    title: 'Raketen-Rock',
    group: 'eigene',
    qpm: 104,
    key: 'G-Dur', signs: '1 ♯ (fis)', range: 'd\' – d\'\'',
    source: 'Selbst geschrieben für Notenfink, 2026',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:G
"G"G2 G2 zG Bd | d2 B2 G4 | "F"=F2 F2 zF Ac | "C"c2 G2 E4 |
"G"G2 G2 zG Bd | d2 B2 G4 | "D7"A2 A2 zA FA | "G"G6 z2 |
"C"E2 G2 z2 G2 | E2 G2 c4 | "G"D2 G2 z2 G2 | D2 G2 B4 |
"C"E2 G2 z2 G2 | "A7"E2 A2 ^c4 | "D7"d2 c2 A2 F2 | D4 z4 |
"G"G2 G2 zG Bd | d2 B2 G4 | "F"=F2 F2 zF Ac | "C"c2 G2 E4 |
"G"G2 G2 zG Bd | d2 B2 G4 | "D7"dc AF DE FA | "G"G2 z2 G2 z2 |]`,
  },
  {
    id: 'fink-blues',
    title: 'Der Fink hat den Blues',
    group: 'eigene',
    qpm: 88,
    key: 'C-Dur', signs: 'keine', range: 'h – c\'\'',
    source: 'Selbst geschrieben für Notenfink, 2026 (zwei Blues-Runden zu je zwölf Takten)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
"C7"C>E G>A _B2 A2 | G>A G>E C2 z2 | C>E G>A _B2 A2 | G4 z4 |
"F7"F>F A>F _E2 F2 | A>F c>F A2 z2 | "C7"G>A G>E C2 D2 | E4 z4 |
"G7"D>D F>D B,2 D2 | "F7"C>C F>C _E2 C2 | "C7"E>G A>G E2 D2 | "C"C4 z4 |
"C7"c2 z2 c>A G2 | _B>A G>E G4 | c2 z2 c>A G2 | _B>A G>E C4 |
"F7"A2 z2 A>F _E2 | F>F A>F c4 | "C7"c2 z2 c>A G2 | E>G A>G E2 z2 |
"G7"B>A G>F D2 F2 | "F7"A>G F>_E C2 E2 | "C7"E>G A>G _B>A G>E | "C"C2 G2 c2 z2 |]`,
  },
  {
    id: 'zirkusmarsch',
    title: 'Zirkusmarsch',
    group: 'eigene',
    qpm: 92,
    key: 'B-Dur', signs: '2 ♭ (b, es)', range: 'c\' – d\'\'',
    source: 'Selbst geschrieben für Notenfink, 2026',
    check: true,
    abc: `X:1
M:2/4
L:1/8
K:Bb
F | "Bb"B>A B>c | d2 B>F | "Eb"G>A B>G | "F7"F3 F |
"Bb"B>A B>c | d2 B2 | "F7"c>B A>G | F3 F |
"Bb"D>E F>G | F2 D2 | "F7"E>F G>A | G2 E2 |
"Bb"D>E F>B | "Eb"B2 G2 | "F7"F>G A>c | "Bb"B4 |
"Eb"G4 | "Bb"F4 | "F7"E>D C>D | "Bb"D4 |
"Eb"G2 B2 | "Bb"F2 d2 | "C7"c>B G>=E | "F7"F3 F |
"Bb"B>A B>c | d2 B>F | "Eb"G>A B>G | "F7"F3 F |
"Bb"B>A B>c | "Gm"d2 B2 | "F7"c>d c>A | "Bb"B3 |]`,
  },
  // Jagdsignale (seit 0.44.0): aus J. Rosner, „Jagd-Signale und Fanfaren“, 17. Auflage, Pless 1898 – gemeinfrei
  // (Rosner sammelte die Signale für Fürst Hans Heinrich XI. von Pless, † 1907; erste Ausgabe 1878). Nur die 1. Stimme,
  // von Claude Code aus einem Bibliotheks-Scan Note für Note selbst in ABC abgeschrieben (18.12.2026). Vorschläge
  // (kleine Ziernoten) weggelassen, Wiederholungen ausgeschrieben. Heutige Fassungen (DJV) können leicht abweichen.
  // Jüngere Signale (Redslob 1930, Frevert/Clewing 1936, nach 1945) bewusst nicht – teils noch geschützt.
  {
    id: 'js-begruessung',
    title: 'Begrüßung',
    group: 'jagdsignale',
    qpm: 92,
    key: 'C (Naturtöne)', signs: 'keine', range: 'g\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben; Vorschlag weggelassen; bei der Fermate am Ende des ersten Teils um eine Achtel verlängert',
    check: true,
    abc: `X:1
M:4/4
L:1/16
K:C
c4 | G8 (3G2c2e2 (3g2e2c2 | HG12 z4 ||
[M:6/8] G2 | c2ccc2 c4G2 | c4e2 g2e2g2 | c2ccc2 c4G2 | c4e2 g2e2c2 | g2e2c2 Hg6 ||
G2GGG2 G4e2 | c4g2 e4c2 | g2e2c2 g2e2c2 | G2GGG2 G4z2 |
G2GGG2 G4e2 | c4g2 e4c2 | g2e2c2 g2e2c2 | G2GGG2 G6 |
G2GGG2 G4e2 | c4g2 e4c2 | g2e2c2 g2e2c2 | G2GGG2 G4z2 |
G2GGG2 G4e2 | c4g2 e4c2 | g2e2c2 g2e2c2 | G2GGG2 G6 |
Hc8 z2 |]`,
  },
  {
    id: 'js-aufbruch',
    title: 'Aufbruch zur Jagd',
    group: 'jagdsignale',
    qpm: 78,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – c\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben',
    check: true,
    abc: `X:1
M:3/4
L:1/16
K:C
CG3C | G7 CG3C | G7 CG3C | G4 Hc3 CG3C |
G7 CG3C | G7 CG3C | G4 Hc3 CG3C |
G7 CG3C | G7 CG3C | G4 Hc3 |]`,
  },
  {
    id: 'js-sautod',
    title: 'Sau tot',
    group: 'jagdsignale',
    qpm: 61,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben; Vorschlag am Schluss weggelassen',
    check: true,
    abc: `X:1
M:2/4
L:1/16
K:C
c3e c2G2 | cGec GGGz | c3e c2G2 | cGec G4 |
e3g e2c2 | ecge cccz | e3g e2c2 | ecge c4 |
G4 He2 zC | G4 Hc2 z2 |]`,
  },
  {
    id: 'js-hirschtod',
    title: 'Hirsch tot',
    group: 'jagdsignale',
    qpm: 61,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben; Wiederholung ausgeschrieben, Vorschlag weggelassen',
    check: true,
    abc: `X:1
M:3/8
L:1/16
K:C
g6 | e6 | c2e2c2 | G6 | c2e2c2 | G6 | c2e2c2 |
G2GGG2 | c2e2c2 | G6 |
g6 | e6 | c2e2c2 | G6 | c2e2c2 | G6 | c2e2c2 |
G2GGG2 | c2e2c2 | G6 |
G6 | He2 z3C | G6 | Hc2 z4 |]`,
  },
  {
    id: 'js-rehtod',
    title: 'Reh tot',
    group: 'jagdsignale',
    qpm: 68,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben; Wiederholung ausgeschrieben',
    check: true,
    abc: `X:1
M:2/4
L:1/16
K:C
c3G G4 | e3G G4 | c2G2 e2G2 | c3G G4 |
c3G G4 | e3G G4 | c2G2 e2G2 | c3G G4 |
G2ce g2ec | G2 zC G4 | He2 zC G4 | Hc4 z4 |]`,
  },
  {
    id: 'js-fuchstod',
    title: 'Fuchs tot',
    group: 'jagdsignale',
    qpm: 61,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben; Vorschlag weggelassen',
    check: true,
    abc: `X:1
M:2/4
L:1/16
K:C
g2e2 c2Ge | c2Ge c2Ge | ceGe c2Ge | c2Ge c2Ge |
ceGe c2HG2 | g4 e4 | c4 HG4 | G4 He2 zC | G4 Hc2 z2 |]`,
  },
  {
    id: 'js-hasentod',
    title: 'Hase tot',
    group: 'jagdsignale',
    qpm: 82,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – e\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben',
    check: true,
    abc: `X:1
M:6/8
L:1/16
K:C
G2 | c4c2 c4G2 | c4e2 c4G2 | c4c2 c4G2 |
c4e2 c4G2 | c4c2 He4-e C | G4G2 Hc4 |]`,
  },
  {
    id: 'js-halali',
    title: 'Halali',
    group: 'jagdsignale',
    qpm: 82,
    key: 'C (Naturtöne)', signs: 'keine', range: 'g\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben',
    check: true,
    abc: `X:1
M:6/8
L:1/16
K:C
c2 | c2G2c2 c2G2c2 | c6 G4e2 | e2c2e2 e2c2e2 | e6 c4g2 |
g2e2g2 g2e2g2 | g2e2g2 g2e2g2 | g12- | g12- | g6 Hg4 |]`,
  },
  {
    id: 'js-jagdvorbei',
    title: 'Jagd vorbei',
    group: 'jagdsignale',
    qpm: 68,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – e\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben',
    check: true,
    abc: `X:1
M:4/4
L:1/16
K:C
c8 e4 z2G2 | c8 e4 z2G2 | [M:2/4] c2G2 c2G2 | [M:4/4] c8 e4 z2C2 | G8 Hc8 |]`,
  },
  {
    id: 'js-zumessen',
    title: 'Zum Essen',
    group: 'jagdsignale',
    qpm: 61,
    key: 'C (Naturtöne)', signs: 'keine', range: 'g\' – g\'\'',
    source: 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. Stimme, von Notenfink abgeschrieben; Wiederholungen ausgeschrieben',
    check: true,
    abc: `X:1
M:3/8
L:1/16
K:C
G2GGG2 | G2GGG2 | c4e2 | c4e2 | G2GGG2 | G2GGG2 | c2G2e2 | c6 |
G2GGG2 | G2GGG2 | c4e2 | c4e2 | G2GGG2 | G2GGG2 | c2G2e2 | c6 |
c4G2 | e4c2 | G2GGG2 | c2e2g2 | c4G2 | e4c2 | G2GGG2 | c4z2 |
c4G2 | e4c2 | G2GGG2 | c2e2g2 | c4G2 | e4c2 | G2GGG2 | c4z2 |]`,
  },
  // Jagdhorn-Stücke (seit 0.43.0, für das Fürst-Pless-Horn in B): von Claude Code selbst geschrieben, nur die
  // Naturtöne c' g' c'' e'' g'' – bewusst keine echten Jagdsignale, deren Alter und Herkunft sich nicht sicher belegen
  // ließ (Regel 1). Echte Signale tippt man unter „Eigenes Stück“ ab, sie bleiben auf dem Gerät.
  {
    id: 'jh-hoernerruf',
    title: 'Hörnerruf',
    group: 'jagdhorn',
    qpm: 68,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – g\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
C4 G4 | G4 C4 | C2 C2 G4 | G8 |
G4 C4 | G4 G4 | C2 G2 C4 | C8 |]`,
  },
  {
    id: 'jh-morgenruf',
    title: 'Morgenruf',
    group: 'jagdhorn',
    qpm: 71,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – c\'\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
G2 c2 c4 | G2 c2 c4 | cG cG c2 G2 | C8 |
C2 G2 c4 | c2 G2 G4 | GG cc G2 C2 | C8 |]`,
  },
  {
    id: 'jh-waldgruss',
    title: 'Waldgruß',
    group: 'jagdhorn',
    qpm: 82,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – e\'\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:C
C2 G2 c2 | e4 c2 | G2 c2 e2 | c6 |
e2 e2 c2 | G4 c2 | e2 c2 G2 | c6 |
c2 e2 c2 | G4 G2 | C2 G2 c2 | e6 |
e2 c2 G2 | c2 G2 C2 | G2 G2 G2 | C6 |]`,
  },
  {
    id: 'jh-lichtung',
    title: 'Über die Lichtung',
    group: 'jagdhorn',
    qpm: 76,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – e\'\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:6/8
L:1/8
K:C
C2 G c2 e | G3 G3 | c2 e c2 G | c6 |
e2 e e2 c | G3 c3 | e2 c G2 G | C6 |
c2 c e2 e | c3 G3 | c2 G G2 G | C6 |]`,
  },
  {
    id: 'jh-fanfare',
    title: 'Hörner-Fanfare',
    group: 'jagdhorn',
    qpm: 75,
    key: 'C (Naturtöne)', signs: 'keine', range: 'g\' – g\'\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:4/4
L:1/8
K:C
c3 c e2 g2 | e3 c G4 | c3 c e2 g2 | g8 |
g3 e c2 e2 | g3 e c4 | e2 c2 G2 e2 | c8 |]`,
  },
  {
    id: 'jh-abendruf',
    title: 'Abendruf',
    group: 'jagdhorn',
    qpm: 61,
    key: 'C (Naturtöne)', signs: 'keine', range: 'c\' – g\'\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:3/4
L:1/8
K:C
C4 G2 | c6 | e4 c2 | G6 |
c4 e2 | g6 | e4 c2 | e6 |
g4 e2 | c4 G2 | c4 e2 | c6 |
G4 c2 | e4 c2 | G4 G2 | C6 |]`,
  },
  {
    id: 'jh-rasch',
    title: 'Rasch durchs Revier',
    group: 'jagdhorn',
    qpm: 61,
    key: 'C (Naturtöne)', signs: 'keine', range: 'g\' – g\'\'',
    source: 'Von Notenfink geschrieben, im Stil von Jagdsignalen – nur Naturtöne (keine echten Jagdsignale)',
    check: true,
    abc: `X:1
M:4/4
L:1/16
K:C
c2c2 e2e2 g4 g4 | e2c2 e2g2 c8 | cGcG cGcG c4 e4 | G16 |
c2c2 e2e2 g4 g4 | g2e2 c2e2 g8 | e2c2 G2c2 e2c2 G4 | c16 |]`,
  },
];

export const GROUPS = [
  { id: 'eigene', title: 'Notenfink-Stücke' },   // selbst geschrieben (seit 0.72.0)
  { id: 'weihnachten', title: 'Weihnachtslieder' },
  { id: 'klassiker', title: 'Trompeten-Klassiker' },
  { id: 'volkslieder', title: 'Volks- und Kinderlieder' },
  { id: 'jagdsignale', title: 'Jagdsignale (Pless 1898)', natural: true },   // nur beim Jagdhorn sichtbar (seit 0.44.0)
  { id: 'jagdhorn', title: 'Jagdhorn-Stücke (nur Naturtöne)', natural: true },   // nur beim Jagdhorn sichtbar (seit 0.43.0)
];

// Moll-Tonart mit denselben Vorzeichen (seit 0.72.0, für Lieder mit minor: true)
const MINOR = { 'C-Dur': 'a-Moll', 'G-Dur': 'e-Moll', 'D-Dur': 'h-Moll', 'A-Dur': 'fis-Moll', 'F-Dur': 'd-Moll', 'B-Dur': 'g-Moll', 'Es-Dur': 'c-Moll', 'As-Dur': 'f-Moll' };
export const minorName = (song, key) => (song && song.minor && MINOR[key]) || key;

export const songById = (id) => SONGS.find((s) => s.id === id);

// Schläge für den Vorzähler aus der Taktart: wie viele Schläge pro Takt und wie lang einer ist (in Vierteln).
// 6/8 wird in zwei punktierten Vierteln gezählt, 2/2 (C|) in zwei Halben.
// tick = Schlag, in dem abcjs das Tempo (qpm) zählt, in Vierteln. Meist gleich len – aber abcjs zählt 3/8 in einer
// punktierten Viertel je Takt, wir zählen drei Achtel (seit 0.44.0; vorher lief 3/8 dreimal zu schnell).
export function meterBeats(abc) {
  const m = /^M:\s*(\S+)/m.exec(abc);
  const v = m ? m[1] : '4/4';
  if (v === 'C') return { count: 4, len: 1, tick: 1 };
  if (v === 'C|') return { count: 2, len: 2, tick: 2 };
  const [num, den] = v.split('/').map(Number);
  if (!num || !den) return { count: 4, len: 1, tick: 1 };
  if (den === 8 && num % 3 === 0 && num > 3) return { count: num / 3, len: 1.5, tick: 1.5 };
  return { count: num, len: 4 / den, tick: den === 8 && num === 3 ? 1.5 : 4 / den };
}
