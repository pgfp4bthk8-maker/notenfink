// Zweistimmige Stücke (seit 0.39.0, Wunsch des Nutzers 18.12.2026: A- und B-Stimme, allein üben,
// zur anderen Stimme aus der App mitspielen, mit Freunden zusammen spielen – z. B. Trompete und Klarinette in B).
//
// Regeln wie in songs.js (CLAUDE.md, Regel 1): nur gemeinfreie Melodien. Die A-Stimme ist die Melodie,
// die B-Stimme hat Claude Code selbst dazu geschrieben (Terzen und Sexten darunter) – keine Sätze aus Büchern.
// Die B-Stimmen liegen tiefer und bleiben unter dem Registerwechsel der Klarinette (höchstens notiert a').
// Notiert für Instrumente in B (Trompete und Klarinette lesen dieselben Noten).
//
// ABC: zwei Stimmen V:A und V:B, Zeile für Zeile abwechselnd (gleiche Takte pro Zeile).
// Akkorde (für das Klavier) nur in der A-Stimme.
// Jede Stimme ist für Sterne und Verlauf ein eigenes Lied: Kennung <Stück>-a bzw. <Stück>-b.
// check: B-Stimme noch nicht von einem Menschen gegengehört.

import { songById, minorName, songProgram, FLUGELHORN } from './songs.js';
import { instShift, inst, readsBass } from './settings.js';
import { transposeAbc } from './concert.js';
import { isRecorder, isVoice } from './exercises.js';
import { recorderDuet, hasRecorderDuet } from './recorder-songs.js';
import { celloBass, BASS_KEY } from './cello-bass.js';

export const DUETS = [
  {
    id: 'zw-bruder-jakob',
    title: 'Bruder Jakob (Kanon)',
    qpm: 85,
    key: 'C-Dur', signs: 'keine',
    source: 'Französischer Kanon, 18. Jahrhundert (gemeinfrei). Als Kanon: Stimme B setzt nach zwei Takten mit derselben Melodie ein, am Schluss spielen beide gemeinsam',
    check: true,
    voices: {
      A: { range: 'g – a\'', text: 'Fängt an' },
      B: { range: 'g – a\'', text: 'Setzt nach zwei Takten ein' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C"C2 D2 E2 C2 | C2 D2 E2 C2 | E2 F2 G4 | E2 F2 G4 | G>A GF E2 C2 |
V:B
z2 z2 z2 z2 | z2 z2 z2 z2 | C2 D2 E2 C2 | C2 D2 E2 C2 | E2 F2 G4 |
V:A
G>A GF E2 C2 | C2 G,2 C4 | C2 G,2 C4 | C2 G,2 C4 | C2 G,2 C4 |]
V:B
E2 F2 G4 | G>A GF E2 C2 | G>A GF E2 C2 | C2 G,2 C4 | C2 G,2 C4 |]`,
  },
  {
    id: 'zw-o-tannenbaum',
    title: 'O Tannenbaum',
    qpm: 68,
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Volksweise (gemeinfrei), zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:3/4
L:1/8
K:F
V:A
C | "F"F>F F2 "C"G2 | "F"A>A A3 A | "Gm"G A B2 "C7"E2 | G2 "F"F2 z c |
V:B
A, | A,>A, A,2 B,2 | C>C C3 C | B, C D2 C2 | E2 C2 z A |
V:A
"F7"c A "Bb"d3 c | "C7"c B B3 B | B G c3 B | "F"B A A2 z C |
V:B
A F F3 F | E G G3 G | G E E3 G | G F F2 z A, |
V:A
"F"F>F F2 "C"G2 | "F"A>A A3 A | "Gm"G A B2 "C7"E2 | G2 "F"F2 z |]
V:B
A,>A, A,2 B,2 | C>C C3 C | B, C D2 C2 | E2 F2 z |]`,
  },
  {
    id: 'zw-stille-nacht',
    title: 'Stille Nacht, heilige Nacht',
    qpm: 51,
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Melodie: Franz Xaver Gruber, 1818 (gemeinfrei), verbreitete Fassung; zweite Stimme in Terzen von Notenfink',
    check: true,
    voices: {
      A: { range: 'g – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:6/8
L:1/8
K:G
V:A
"G"!p!D>ED B,3 | D>ED B,3 | "D7"A2 A F3 | "G"G2 G D3 |
V:B
!p!B,>CB, G,3 | B,>CB, G,3 | F2 F D3 | B,2 B, B,3 |
V:A
"C"!mp!E2 E G>FE | "G"D>ED B,3 | "C"!p!E2 E G>FE | "G"D>ED B,3 |
V:B
!mp!C2 C E>DC | B,>CB, G,3 | !p!C2 C E>DC | B,>CB, G,3 |
V:A
"D7"!crescendo(!A2 A c>A!crescendo)!F | "G"!mf!G3 B3 | !diminuendo(!G>DB, "D7"D>C!diminuendo)!A, | "G"!p!G,6 |]
V:B
!crescendo(!F2 F A>F!crescendo)!D | !mf!B,3 D3 | !diminuendo(!B,>B,G, !diminuendo)!A,3 | !p!G,6 |]`,
  },
  {
    id: 'zw-ode-an-die-freude',
    title: 'Ode an die Freude',
    qpm: 75,   // wie das Lied
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Melodie: Ludwig van Beethoven, 9. Sinfonie, 1824 (gemeinfrei), Thema ohne Synkope; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'f\' – c\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:F
V:A
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"A3 G G4 |
V:B
F2 F2 G2 A2 | A2 G2 F2 E2 | A,2 A,2 B,2 C2 | C3 E E4 |
V:A
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"G3 F "F"F4 |
V:B
F2 F2 G2 A2 | A2 G2 F2 E2 | A,2 A,2 B,2 C2 | B,3 A, A,4 |
V:A
"C"G2 G2 "F"A2 F2 | "C"G2 AB "F"A2 F2 | "C"G2 AB "F"A2 "C"G2 | "F"F2 "G7"G2 "C"c4 |
V:B
E2 E2 C2 A,2 | E2 CD C2 A,2 | E2 CD C2 E2 | A,2 D2 E4 |
V:A
"F"A2 A2 B2 c2 | "C"c2 B2 A2 G2 | "F"F2 F2 G2 A2 | "C"G3 F "F"F4 |]
V:B
F2 F2 G2 A2 | A2 G2 F2 E2 | A,2 A,2 B,2 C2 | E3 F F4 |]`,
  },
  {
    id: 'zw-geburtstag',
    title: 'Zum Geburtstag viel Glück',
    qpm: 68,   // ruhig wie O Tannenbaum: die kurze Tonwiederholung (Sechzehntel) braucht Zeit
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Melodie: Mildred J. Hill, 1893 („Good Morning to All“, gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:3/4
L:1/8
K:F
V:A
C>C | "F"D2 C2 F2 | "C7"E4 C>C | D2 C2 G2 | "F"F4 C>C |
V:B
A,>A, | B,2 A,2 A,2 | C4 G,>G, | B,2 A,2 E2 | A,4 A,>A, |
V:A
"F7"c2 A2 F2 | "Bb"E2 D2 B>B | "F"A2 F2 "C7"G2 | "F"F4 |]
V:B
A2 F2 D2 | C2 B,2 D>D | C2 A,2 B,2 | A,4 |]`,
  },
  // Weitere Weihnachtslieder (seit 0.40.0, Wunsch des Nutzers 18.12.2026): A-Stimme = Melodie wie in songs.js,
  // B-Stimme von Claude Code (meist Terzen darunter; wo die Melodie schon unten liegt, Halteton oder Einklang)
  {
    id: 'zw-alle-jahre-wieder',
    title: 'Alle Jahre wieder',
    qpm: 71,
    key: 'C-Dur', signs: 'keine',
    source: 'Melodie: Friedrich Silcher, 1842 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C"G3 A G2 F2 | E4 "G"D4 | "C"C2 D E F2 E2 | "G"D6 z2 |
V:B
E3 F E2 D2 | C4 B,4 | G,2 B, C D2 C2 | B,6 z2 |
V:A
"C"E2 G2 "F"A2 "C"G2 | "F"c4 "G7"B2 A2 | "C"G2 F E "G7"F2 G2 | "C"E6 z2 |]
V:B
C2 E2 F2 E2 | A4 G2 F2 | E2 D C D2 B,2 | C6 z2 |]`,
  },
  {
    id: 'zw-leise-rieselt',
    title: 'Leise rieselt der Schnee',
    qpm: 65,
    key: 'C-Dur', signs: 'keine (einmal cis in Stimme A)',
    source: 'Text und Melodie: Eduard Ebel, 1895 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'g – c\'\'', text: 'Melodie' },
      B: { range: 'g – g\'', text: 'Zweite Stimme, meist tiefer, zweimal kurz darüber' },
    },
    abc: `X:1
M:6/8
L:1/8
K:C
V:A
"C"!p!E2 E D E D | C3- C2 z | "Am"C2 A, C B, A, | "G"G,3- G,2 z |
V:B
!p!C2 C B, C B, | G,3- G,2 z | A,3 A,3 | B,3- B,2 z |
V:A
"G7"D ^C D F E D | "C"C3- C2 z | "Dm"!crescendo(!D>A A "G7"B A !crescendo)!B | "C"!mf!c3- c2 z |]
V:B
B,2 B, D C B, | G,3- G,2 z | !crescendo(!A,>F F G F !crescendo)!G | !mf!E3- E2 z |]`,
  },
  {
    id: 'zw-o-du-froehliche',
    title: 'O du fröhliche',
    qpm: 85,
    key: 'C-Dur', signs: 'keine (einmal fis in Stimme B)',
    source: 'Melodie: „O sanctissima“, Sizilien, 18. Jh. (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – c\'\'', text: 'Melodie' },
      B: { range: 'h – a\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:C|
L:1/8
K:C
V:A
"C"!mf!G4 "F"A4 | "C"G3 F (E2 "G7"F2) | "C"G4 "F"A4 | "C"G3 F (E2 "G7"F2) |
V:B
!mf!E4 F4 | E3 D (C2 D2) | E4 F4 | E3 D (C2 D2) |
V:A
"C"!f!G4 G4 | "F"A4 "G"B2 "C"c2 | "G"B4 "D7"A4 | "G"G8 |
V:B
!f!E4 E4 | F4 D2 E2 | G4 ^F4 | B,8 |
V:A
"G"(!p!D3 E) D2 E2 | "G7"(F3 G) F4 | "C"(!crescendo(!E3 F) E2 F2 | (G3 A) !crescendo)!G4 |
V:B
(!p!B,3 C) B,2 C2 | (D3 E) D4 | (!crescendo(!C3 D) C2 D2 | (E3 F) !crescendo)!E4 |
V:A
"C"(!f!c2 B2) "F"(A2 "C"G2) | "F"c2 A2 "C"G2 "G7"F2 | "C"E4 "G7"D4 | "C"C8 |]
V:B
(!f!E2 D2) (F2 E2) | A2 F2 E2 D2 | C4 B,4 | C8 |]`,
  },
  {
    id: 'zw-kling-gloeckchen',
    title: 'Kling, Glöckchen, klingelingeling',
    qpm: 68,
    key: 'C-Dur', signs: 'keine (fis nur in Stimme A)',
    source: 'Volksweise, 1854 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – a\'', text: 'Melodie' },
      B: { range: 'g – f\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:2/4
L:1/16
K:C
V:A
"C"G4 E2 F2 | GAGA G4 | "G7"F4 D2 G2 | "C"E8 |
V:B
E4 C2 D2 | EFEF E4 | D4 B,2 B,2 | C8 |
V:A
"G7"D2D2 "C"E2C2 | E4 "G7"D4 | F2F2 G2D2 | F4 "C"E4 |
V:B
B,2B,2 C2G,2 | C4 B,4 | D2D2 B,2B,2 | D4 C4 |
V:A
"D7"D2D2 E2^F2 | "G"G4 D4 | "Am"E2A2 "D7"G2^F2 | A4 "G"G4 |
V:B
A,2A,2 C2D2 | B,4 B,4 | C2C2 B,2A,2 | C4 B,4 |
V:A
"C"G4 E2 F2 | GAGA G4 | "G7"F4 D2 G2 | "C"E8 |]
V:B
E4 C2 D2 | EFEF E4 | D4 B,2 B,2 | C8 |]`,
  },
  {
    id: 'zw-ihr-kinderlein',
    title: 'Ihr Kinderlein, kommet',
    qpm: 68,
    key: 'C-Dur', signs: 'keine',
    source: 'Melodie: Johann Abraham Peter Schulz, 1794 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'h – c\'\'', text: 'Melodie' },
      B: { range: 'g – f\'', text: 'Zweite Stimme, eine Terz tiefer' },
    },
    abc: `X:1
M:2/4
L:1/8
K:C
V:A
G | "C"G2 E G | G2 E G | "G7"F2 D F | "C"E2 z G |
V:B
E | E2 C E | E2 C E | D2 B, D | C2 z E |
V:A
G2 E G | G2 E G | "G7"F2 D F | "C"E2 z E |
V:B
E2 C E | E2 C E | D2 B, D | C2 z C |
V:A
"G"D2 D D | "G7"F2 F F | "C"E2 E E | "F"A2 z A |
V:B
B,2 B, B, | D2 D D | C2 C C | F2 z F |
V:A
"C"G2 G G | c2 G E | "G7"F2 D B, | "C"C3 |]
V:B
E2 E E | E2 E C | D2 B, G, | C3 |]`,
  },
  {
    id: 'zw-lasst-uns-froh',
    title: 'Lasst uns froh und munter sein',
    qpm: 85,
    key: 'C-Dur', signs: 'keine',
    source: 'Volksweise aus dem Hunsrück (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – c\'\'', text: 'Melodie' },
      B: { range: 'g – f\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C"G2 G2 GA GF | E2 E2 E2 z2 | "G7"F2 F2 FG FE | D2 D2 D2 z2 |
V:B
E2 E2 EF ED | C2 C2 C2 z2 | D2 D2 DE DC | B,2 B,2 B,2 z2 |
V:A
"C"C2 D2 E2 F2 | GA GA G2 z2 | c2 G2 GA GF | E2 "G7"D2 G2 z2 |
V:B
G,2 B,2 C2 D2 | EF EF E2 z2 | E2 E2 EF ED | C2 B,2 B,2 z2 |
V:A
"C"c2 G2 GA GF | E2 "G7"D2 "C"C2 z2 |]
V:B
E2 E2 EF ED | C2 B,2 C2 z2 |]`,
  },
  // Volks- und Kinderlieder (seit 0.41.0, Wunsch des Nutzers 18.12.2026): A-Stimme wie in songs.js,
  // B-Stimme von Claude Code. Wo die Melodie ganz unten liegt (Die Gedanken sind frei), hält B einen tiefen Ton.
  {
    id: 'zw-kuckuck',
    title: 'Kuckuck, Kuckuck, ruft’s aus dem Wald',
    qpm: 102,
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Volksweise aus Österreich und Bayern, um 1817 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'g\' – d\'\'', text: 'Melodie' },
      B: { range: 'h – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:3/4
L:1/8
K:G
V:A
"G"!f!d2 B2 z2 | !p!d2 B2 z2 | "D7"!mf!A2 G2 A2 | "G"G6 |
V:B
!f!G2 D2 z2 | !p!G2 D2 z2 | !mf!F2 E2 F2 | B,6 |
V:A
"D7"A2 A2 B2 | c4 A2 | "G"B2 B2 c2 | d4 B2 |
V:B
F2 F2 G2 | A4 F2 | G2 G2 A2 | G4 G2 |
V:A
!f!d4 B2 | !p!d4 B2 | "D7"!mf!c2 B2 A2 | "G"G6 |]
V:B
!f!G4 G2 | !p!G4 D2 | !mf!A2 G2 F2 | B,6 |]`,
  },
  {
    id: 'zw-alle-voegel',
    title: 'Alle Vögel sind schon da',
    qpm: 88,
    key: 'C-Dur', signs: 'keine',
    source: 'Volksweise, gedruckt 1844 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C"C3 E G2 c2 | "F"A2 cA "C"G4 | "G7"F3 G "C"E2 C2 | "G7"D4 "C"C2 z2 |
V:B
G,3 C E2 E2 | F2 AF E4 | D3 B, C2 G,2 | B,4 C2 z2 |
V:A
"C"G2 G2 "G7"F2 F2 | "C"E2 GE "G"D4 | "C"G2 G2 "G7"F2 F2 | "C"E2 GE "G"D4 |
V:B
E2 E2 D2 D2 | C2 EC B,4 | E2 E2 D2 D2 | C2 EC B,4 |
V:A
"C"C3 E G2 c2 | "F"A2 cA "C"G4 | "G7"F3 G "C"E2 C2 | "G7"D4 "C"C2 z2 |]
V:B
G,3 C E2 E2 | F2 AF E4 | D3 B, C2 G,2 | B,4 C2 z2 |]`,
  },
  {
    id: 'zw-kommt-ein-vogel',
    title: 'Kommt ein Vogel geflogen',
    qpm: 92,
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Volksweise aus Österreich, um 1824 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'e\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:3/4
L:1/8
K:F
V:A
AB | "F"c2 A2 A2 | A2 "C7"G2 GA | B2 G2 Gd | "F"c2 z2 AB |
V:B
FG | A2 F2 F2 | F2 E2 EF | G2 E2 EF | A2 z2 FG |
V:A
"F"c2 A2 A2 | A2 "C7"G2 GA | B2 E2 E2 | "F"F2 z2 |]
V:B
A2 F2 F2 | F2 E2 EF | G2 C2 C2 | A,2 z2 |]`,
  },
  {
    id: 'zw-der-mond',
    title: 'Der Mond ist aufgegangen',
    qpm: 68,
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Melodie: Johann Abraham Peter Schulz, 1790 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'f\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:F
V:A
!p!F2 | "C"G2 "F"F2 "Bb"B2 "F"A2 | "C"G4 "F"F2 A2 | A2 A2 "Bb"d2 "F"c2 | "Bb"B4 "F"A2 !mp!A2 |
V:B
!p!C2 | E2 D2 G2 F2 | E4 C2 F2 | F2 F2 F2 A2 | D4 F2 !mp!F2 |
V:A
A2 A2 "Bb"B2 "F"A2 | "C"G6 "F"F2 | "C"G2 "F"F2 "Bb"B2 "F"A2 | "C"G4 "F"F2 A2 |
V:B
F2 F2 D2 F2 | E6 C2 | E2 D2 G2 F2 | E4 C2 F2 |
V:A
A2 A2 "Bb"d2 "F"c2 | "Bb"B4 "F"A2 A2 | !diminuendo(!A2 A2 "Bb"B2 "F"!diminuendo)!A2 | "C7"!p!G2 G2 "F"F2 |]
V:B
F2 F2 F2 A2 | D4 F2 F2 | !diminuendo(!F2 F2 D2 !diminuendo)!F2 | !p!E2 E2 A,2 |]`,
  },
  {
    id: 'zw-gedanken-frei',
    title: 'Die Gedanken sind frei',
    qpm: 95,
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Volksweise, um 1810–1820, gedruckt 1842 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'g – h\'', text: 'Melodie' },
      B: { range: 'g – g\'', text: 'Zweite Stimme, tiefer; wo die Melodie ganz unten ist, ein Halteton' },
    },
    abc: `X:1
M:3/4
L:1/8
K:G
V:A
DD | "G"G2 G2 BG | D4 D2 | "D7"C2 A,2 D2 | "G"B,2 G,2 D2 |
V:B
B,B, | D2 D2 GD | B,4 B,2 | A,4 A,2 | G,4 B,2 |
V:A
G2 G2 BG | D4 D2 | "D7"C2 A,2 D2 | "G"B,2 G,2 G2 |
V:B
D2 D2 GD | B,4 B,2 | A,4 A,2 | G,4 B,2 |
V:A
"D"F2 A2 A2 | "G"G2 B2 B2 | "D"F2 A2 A2 | "G"G2 B2 G2 |
V:B
D2 F2 F2 | B,2 G2 G2 | D2 F2 F2 | B,2 G2 D2 |
V:A
"C"E2 E2 GE | "G"D4 DB | BA G2 "D7"F2 | "G"G4 |]
V:B
C2 C2 EC | B,4 B,G | D2 E2 D2 | B,4 |]`,
  },
  // Alle übrigen Lieder (seit 0.42.0, Wunsch des Nutzers 18.12.2026): A-Stimme wie in songs.js, B-Stimme von Claude Code
  {
    id: 'zw-morgen-weihnachtsmann',
    title: 'Morgen kommt der Weihnachtsmann',
    qpm: 75,
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Melodie: „Ah ! vous dirai-je, maman“, Frankreich, 18. Jahrhundert (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'f\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/4
K:F
V:A
"F"F F c c | "Bb"d d "F"c2 | "Bb"B B "F"A A | "C7"G2 "F"F2 |
V:B
C C A A | F F A2 | D D C C | B,2 A,2 |
V:A
"F"c c "Bb"B B | "F"A A "C"G2 | "F"c c "Bb"B B | "F"A A "C"G2 |
V:B
A A G G | F F E2 | A A G G | F F E2 |
V:A
"F"F F c c | "Bb"d d "F"c2 | "Bb"B B "F"A A | "C7"G2 "F"F2 |]
V:B
C C A A | F F A2 | D D C C | B,2 A,2 |]`,
  },
  {
    id: 'zw-jingle-bells',
    title: 'Jingle Bells (Refrain)',
    qpm: 85,
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'James Lord Pierpont, 1857 (gemeinfrei), nur der Refrain; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'g\' – d\'\'', text: 'Melodie' },
      B: { range: 'h – a\'', text: 'Zweite Stimme, tiefer, ohne die schnellen Achtel' },
    },
    abc: `X:1
M:4/4
L:1/4
K:G
V:A
"G"B B B2 | B B B2 | B d G A | B4 |
V:B
G G G2 | G G G2 | G G D F | G4 |
V:A
"C"c c c c | "G"c B B B/B/ | "A7"B A A B | "D7"A2 d2 |
V:B
E E E E | E D D D | G E E G | F2 F2 |
V:A
"G"B B B2 | B B B2 | B d G A | B4 |
V:B
G G G2 | G G G2 | G G D F | G4 |
V:A
"C"c c c c | "G"c B B B/B/ | "D7"d d c A | "G"G4 |]
V:B
E E E E | E D D D | F F A F | B,4 |]`,
  },
  {
    id: 'zw-kommet-ihr-hirten',
    title: 'Kommet, ihr Hirten',
    qpm: 78,
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Volksweise aus Böhmen, vor 1847 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – d\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, meist eine Terz oder Sexte tiefer' },
    },
    abc: `X:1
M:3/4
L:1/8
K:F
V:A
"F"c2 cA "Bb"dB | "F"c2 cA "Bb"dB | "F"c2 Ac "C7"GA | "F"F6 |
V:B
A2 AF FD | A2 AF FD | A2 FA EF | A,6 |
V:A
"F"c2 cA "Bb"dB | "F"c2 cA "Bb"dB | "F"c2 Ac "C7"GA | "F"F6 |
V:B
A2 AF FD | A2 AF FD | A2 FA EF | A,6 |
V:A
"F"F2 AF Ac | "Bb"F2 "F"AF "C"GC | "Dm"F2 AF "F"Ac | "Dm"F2 AF "C7"GC |
V:B
C2 FC FA | D2 FC EG, | D2 FD FA | D2 FD EG, |
V:A
"F"c2 Ac "C7"GA | "F"F4 z2 |]
V:B
A2 FA EF | A,4 z2 |]`,
  },
  {
    id: 'zw-suesser-die-glocken',
    title: 'Süßer die Glocken nie klingen',
    qpm: 61,
    key: 'C-Dur', signs: 'keine',
    source: 'Volksweise aus Thüringen, seit 1841 überliefert (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:6/8
L:1/8
K:C
V:A
"C"E>E E E D E | "G7"G2 F D3 | D>D D D C D | "C"E3- E2 z |
V:B
C>C C C B, C | B,2 D B,3 | B,>B, B, B, A, B, | C3- C2 z |
V:A
"C"G>G G G E C | "F"c2 A A3 | "C"G>A G "G7"G F D | "C"C3- C2 z |
V:B
E>E E E C G, | A2 F F3 | E>F E B, D B, | G,3- G,2 z |
V:A
"G7"D>D F "C"E E G | G>F E "G"D3 | "G7"D>D F "C"E E G | G>F E "G"D3 |
V:B
B,>B, D C C E | E>D C B,3 | B,>B, D C C E | E>D C B,3 |
V:A
"C"G>F E E D C | "F"c3 A3 | "C"G>A G "G7"G F D | "C"C3- C2 z |]
V:B
E>D C C B, G, | A3 F3 | E>F E B, D B, | C3- C2 z |]`,
  },
  {
    id: 'zw-es-ist-ein-ros',
    title: 'Es ist ein Ros entsprungen',
    qpm: 65,
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Melodie: Speyerer Gesangbuch, 1599 (gemeinfrei), nur die Melodie; zweite Stimme von Notenfink (nicht der Satz von Praetorius)',
    check: true,
    voices: {
      A: { range: 'c\' – d\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, meist eine Sexte tiefer' },
    },
    abc: `X:1
M:4/4
L:1/4
K:F
V:A
"F"c2 | "F"c c "Bb"d "F"c | "C"c2 "Dm"A2 | "Bb"B2 "F"A "C"G- | "Dm"G F2 "C"E | "F"F2 c2 |
V:B
A2 | A A F A | E2 F2 | D2 C C- | C D2 C | C2 F2 |
V:A
"F"c c "Bb"d "F"c | "C"c2 "Dm"A2 | "Bb"B2 "F"A "C"G- | "Dm"G F2 "C"E | "F"F2 z A |
V:B
A A F A | E2 F2 | D2 C C- | C D2 C | A,2 z F |
V:A
"Gm"G "C"E "F"F "Gm"D | "C"C2 z c | "C"c "F"c "Bb"d "F"c | "C"c2 "Dm"A2 | "Gm"B2 "F"A "Bb"G- | "C"G F2 E | "F"F2 |]
V:B
B, C A, B, | G,2 z E | E A F A | E2 F2 | D2 C D- | D C2 C | A,2 |]`,
  },
  {
    id: 'zw-morgen-kinder',
    title: 'Morgen, Kinder, wird’s was geben',
    qpm: 71,
    key: 'D-Dur', signs: '2 ♯ (fis, cis)',
    source: 'Melodie: Berlin, um 1811 (gemeinfrei), die heute meist gesungene Fassung; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'a – d\'\'', text: 'Melodie' },
      B: { range: 'a – g\'', text: 'Zweite Stimme, tiefer; am Anfang ein Halteton' },
    },
    abc: `X:1
M:2/4
L:1/8
K:D
V:A
"D"D D D A, | F F F D | "A7"A A G G | "D"F F "A7"E2 |
V:B
A, A, A, A, | D D D A, | F F E E | D D C2 |
V:A
"D"D D D A, | F F F D | "A7"A A G G | "D"F F "A7"E2 |
V:B
A, A, A, A, | D D D A, | F F E E | D D C2 |
V:A
"D"A A F D | "G"B B "D"A2 | d>A F D | "A7"A A "D"D2 |]
V:B
F F D A, | G G F2 | F2 D A, | C C D2 |]`,
  },
  {
    id: 'zw-te-deum',
    title: 'Te Deum – Eurovisions-Fanfare',
    qpm: 99,
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Marc-Antoine Charpentier, Te Deum H. 146, um 1690 (gemeinfrei), Anfang des Präludiums, ohne Verzierungen; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'd\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – g\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:2/2
L:1/8
K:G
V:A
"G"D2 | "G"G2 GA B2 G2 | "D"d4 "G"B3 B | "C"c2 dc Bc d2 | "D"AG AB A2 D2 |
V:B
B,2 | D2 DF G2 D2 | F4 G3 G | E2 FE DE F2 | FE FG F2 A,2 |
V:A
"G"G2 GA B2 G2 | "D"d4 "G"B3 B | "C"cd "G"Bc "D"A3 G | "G"G6 |]
V:B
D2 DF G2 D2 | F4 G3 G | EF DE F3 D | B,6 |]`,
  },
  {
    id: 'zw-prince-of-denmark',
    title: 'Trumpet Voluntary (Clarke)',
    qpm: 88,
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Jeremiah Clarke, „Prince of Denmark\'s March“, um 1700 (gemeinfrei), Teile A – C – A, ohne Triller; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'h – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:2/2
L:1/8
K:G
V:A
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 A2 B2 G2 | "D"A2 D2 D2 D2 |
V:B
D4 F4 | G3 A G2 F2 | D2 F2 G2 D2 | F2 A,2 A,2 A,2 |
V:A
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 "C"A2 "D"A3 G | "G"G8 ||
V:B
D4 F4 | G3 A G2 F2 | B,2 C2 D3 B, | B,8 ||
V:A
"D"D2 B,C D2 G2 | D2 B,C D2 G2 | D2 B,C D2 G2 | F6 D2 |
V:B
A,2 G,A, A,2 B,2 | A,2 G,A, A,2 B,2 | A,2 G,A, A,2 B,2 | D6 A,2 |
V:A
A2 FG A2 B2 | A2 FG A2 B2 | A2 "G"GF "A7"E3 D | "D"D8 ||
V:B
F2 DE F2 G2 | F2 DE F2 G2 | F2 ED A,4 | D8 ||
V:A
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 A2 B2 G2 | "D"A2 D2 D2 D2 |
V:B
D4 F4 | G3 A G2 F2 | D2 F2 G2 D2 | F2 A,2 A,2 A,2 |
V:A
"G"G4 "D"A4 | "G"B3 c B2 "D"A2 | "G"G2 "C"A2 "D"A3 G | "G"G8 |]
V:B
D4 F4 | G3 A G2 F2 | B,2 C2 D3 B, | B,8 |]`,
  },
  {
    id: 'zw-tochter-zion',
    title: 'Tochter Zion (Händel)',
    qpm: 85,
    key: 'C-Dur', signs: 'keine, im Mittelteil fis',
    source: 'Melodie: Georg Friedrich Händel, 1747 (gemeinfrei), Teile A – B – A; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'h – c\'\'', text: 'Melodie' },
      B: { range: 'g – fis\'', text: 'Zweite Stimme, meist eine Terz oder Sexte tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C"G4 E3 F | G4 C4 | "G7"DE FG "C"F2 E2 | "G"D8 |
V:B
E4 C3 D | C4 G,4 | B,C DE D2 C2 | B,8 |
V:A
"C"GF GA G2 G2 | c4 G4 | "F"F2 "C"E2 "G7"D2 D2 | "C"C8 ||
V:B
ED EF E2 E2 | E8 | A,2 C2 B,2 B,2 | C8 ||
V:A
"C"ED EF E2 E2 | "G"D4 "C"C4 | "F"F2 "C"E2 "D7"D2 C2 | "G"B,8 |
V:B
CB, CD C2 C2 | B,4 G,4 | A,2 G,2 A,2 A,2 | G,8 |
V:A
"C"CB, CD C2 C2 | "D7"A4 ^F4 | "G"G2 AG "D7"^F3 G | "G"G8 ||
V:B
A,G, A,B, A,2 A,2 | ^F4 D4 | B,2 CB, A,3 B, | B,8 ||
V:A
"C"G4 E3 F | G4 C4 | "G7"DE FG "C"F2 E2 | "G"D8 |
V:B
E4 C3 D | C4 G,4 | B,C DE D2 C2 | B,8 |
V:A
"C"GF GA G2 G2 | c4 G4 | "F"F2 "C"E2 "G7"D2 D2 | "C"C8 |]
V:B
ED EF E2 E2 | E8 | A,2 C2 B,2 B,2 | C8 |]`,
  },
  {
    id: 'zw-fuchs-gans',
    title: 'Fuchs, du hast die Gans gestohlen',
    qpm: 102,
    key: 'D-Dur', signs: '2 ♯ (fis, cis)',
    source: 'Volksweise (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'd\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – g\'', text: 'Zweite Stimme, meist eine Terz tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:D
V:A
"D"D2 E2 F2 G2 | A2 A2 A2 A2 | "G"B2 G2 d2 B2 | "D"A8 |
V:B
A,2 C2 D2 E2 | F2 F2 F2 F2 | G2 D2 G2 G2 | F8 |
V:A
"G"B2 G2 d2 B2 | "D"A8 | "A7"A2 G2 G2 G2 | G2 "D"F2 F2 F2 |
V:B
G2 D2 G2 G2 | F8 | C2 E2 E2 E2 | E2 D2 D2 D2 |
V:A
"A7"F2 E2 F2 E2 | "D"D2 F2 A4 | "A7"A2 G2 G2 G2 | G2 "D"F2 F2 F2 |
V:B
D2 C2 D2 C2 | A,2 D2 F4 | C2 E2 E2 E2 | E2 D2 D2 D2 |
V:A
"A7"F2 E2 F2 E2 | "D"D8 |]
V:B
D2 C2 D2 C2 | D8 |]`,
  },
  {
    id: 'zw-muss-i-denn',
    title: 'Muss i denn',
    qpm: 95,
    key: 'B-Dur', signs: '2 ♭ (b, es)',
    source: 'Altwürttembergische Volksweise (gemeinfrei), nur die Melodie; zweite Stimme von Notenfink (nicht der Satz von Silcher)',
    check: true,
    voices: {
      A: { range: 'b – b\'', text: 'Melodie' },
      B: { range: 'g – g\'', text: 'Zweite Stimme, eine Terz tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:Bb
V:A
B,C | "Bb"D2 DF "F7"E2 EG | F2 FE "Bb"D2 D2 | F2 FE DD DF | "F7"E2 E2 C2 F2 |
V:B
G,A, | B,2 B,D C2 CE | D2 DC B,2 B,2 | D2 DC B,B, B,D | C2 C2 A,2 A,2 |
V:A
"Bb"D4 z2 B,C | D2 DF "F7"E2 EG | F2 FE "Bb"D2 D2 | F2 FE DD DF | "F7"E2 E2 C2 F2 |
V:B
B,4 z2 G,A, | B,2 B,D C2 CE | D2 DC B,2 B,2 | D2 DC B,B, B,D | C2 C2 A,2 A,2 |
V:A
"Bb"D4 z2 B,D | "F7"C3 D E2 C2 | "Bb"D3 E F2 FF | "Eb"G2 G2 B2 "F7"AG | "Bb"F4 z2 B,D |
V:B
B,4 z2 G,B, | A,3 B, C2 A,2 | B,3 C D2 DD | E2 E2 G2 FE | D4 z2 G,B, |
V:A
F2 FG F2 FB | "F7"F2 FE "Bb"D4 | F2 FE D2 DF | "F7"E2 E2 C2 F2 | "Bb"D4 z2 |]
V:B
D2 DE D2 DG | A,2 A,C B,4 | D2 DC B,2 B,D | C2 C2 A,2 A,2 | B,4 z2 |]`,
  },
  // Zweite Stimmen zu den neuen Liedern (seit 0.72.0)
  {
    id: 'zw-amazing-grace',
    title: 'Amazing Grace',
    qpm: 76,   // wie das Lied
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Melodie „New Britain“, USA 1829 (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'd\' – d\'\'', text: 'Melodie' },
      B: { range: 'h – g\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:3/4
L:1/8
K:G
V:A
D2 | "G"G4 BG | "G7"B4 A2 | "C"G4 E2 | "G"D4 D2 |
V:B
B,2 | B,4 DB, | D4 D2 | C4 C2 | B,4 B,2 |
V:A
"G"G4 BG | "Em"B4 A2 | "D"d6- | "D7"d4 B2 |
V:B
B,4 DB, | G4 E2 | F6- | F4 D2 |
V:A
"G"d3 B dB | "G7"G4 D2 | "C"E3 G GE | "G"D4 D2 |
V:B
G3 D GD | D4 B,2 | C3 E EC | B,4 B,2 |
V:A
"Em"G4 BG | "D7"B4 A2 | "G"G6- | G4 |]
V:B
B,4 DB, | F4 F2 | D6- | D4 |]`,
  },
  {
    id: 'zw-auld-lang-syne',
    title: 'Auld Lang Syne (Nehmt Abschied, Brüder)',
    qpm: 84,   // wie das Lied
    key: 'F-Dur', signs: '1 ♭ (b)',
    source: 'Schottische Volksweise, 18. Jahrhundert (gemeinfrei); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – d\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:F
V:A
C2 | "F"F3 F F2 A2 | "C7"G3 F G2 A2 | "F"F3 F "F7"A2 c2 | "Bb"d6 d2 |
V:B
A,2 | A,3 A, A,2 C2 | B,3 A, B,2 C2 | A,3 A, C2 F2 | F6 F2 |
V:A
"F"c3 A A2 F2 | "C7"G3 F G2 A2 | "Dm"F3 D "Gm"D2 "C7"C2 | "F"F6 d2 |
V:B
A3 F F2 C2 | E3 D E2 F2 | D3 B, B,2 G,2 | A,6 F2 |
V:A
"F"c3 A A2 F2 | "C7"G3 F G2 d2 | "F"c3 A "F7"A2 c2 | "Bb"d6 d2 |
V:B
A3 F F2 C2 | E3 D E2 F2 | A3 F F2 F2 | F6 F2 |
V:A
"F"c3 A A2 F2 | "C7"G3 F G2 A2 | "Dm"F3 D "Gm"D2 "C7"C2 | "F"F6 |]
V:B
A3 F F2 C2 | E3 D E2 F2 | D3 B, B,2 G,2 | A,6 |]`,
  },
  {
    id: 'zw-kuckuck-esel',
    title: 'Der Kuckuck und der Esel',
    qpm: 108,   // wie das Lied
    key: 'C-Dur', signs: 'keine',
    source: 'Melodie: Carl Friedrich Zelter, 1810 (gemeinfrei), Original F-Dur; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – a\'', text: 'Melodie' },
      B: { range: 'h – f\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
G2 | "C"E2 G2 E2 G2 | "Dm"F2 F2 z2 F2 | "G7"D2 F2 D2 F2 | "C"E4 z2 GF |
V:B
E2 | C2 E2 C2 E2 | D2 D2 z2 D2 | B,2 D2 B,2 D2 | C4 z2 ED |
V:A
E2 E2 E2 E2 | "Dm"F2 F2 z2 FE | "G7"D2 D2 D2 D2 | "C"E2 E2 z2 C2 |
V:B
C2 C2 C2 C2 | D2 D2 z2 DC | B,2 B,2 B,2 B,2 | C2 C2 z2 C2 |
V:A
C2 D2 "Am"E2 F2 | "A7"G3 A "Dm"G2 F2 | "C"E2 E2 "G7"D2 D2 | "C"C4 z2 |]
V:B
C2 B,2 C2 D2 | E3 F E2 D2 | C2 C2 B,2 B,2 | C4 z2 |]`,
  },
  {
    id: 'zw-paukenschlag',
    title: 'Paukenschlag-Sinfonie (Haydn)',
    qpm: 60,   // wie das Lied
    key: 'C-Dur', signs: 'keine',
    source: 'Joseph Haydn, Sinfonie Nr. 94, 2. Satz, 1791 (gemeinfrei), Anfang des Themas; Variation und Schluss von Notenfink; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'g – c\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:2/4
L:1/8
K:C
V:A
"C"!p!C C E E | G G E2 | "G7"F F D D | B, B, G,2 |
V:B
!p!G, G, C C | E E C2 | D D B, B, | G, G, G,2 |
V:A
"C"C C E E | G G E2 | "D7"c c ^F F | "G"G2 z2 |
V:B
G, G, C C | E E C2 | A A D D | B,2 z2 |
V:A
"C"!pp!C C E E | G G E2 | "G7"F F D D | B, B, G,2 |
V:B
!pp!G, G, C C | E E C2 | D D B, B, | G, G, G,2 |
V:A
"C"C C E E | G G E2 | "D7"c c ^F F | "G"G z "^Bumm!"!ff!G2 |
V:B
G, G, C C | E E C2 | A A D D | B, z !ff!D2 |
V:A
"C"!mf!CC/C/ EE/E/ | GG/G/ E2 | "G7"FF/F/ DD/D/ | B,B,/B,/ G,2 |
V:B
!mf!G,G,/G,/ CC/C/ | EE/E/ C2 | DD/D/ B,B,/B,/ | G,G,/G,/ G,2 |
V:A
"C"CC/C/ EE/E/ | GG/G/ E2 | "D7"cB/A/ ^FA | "G"G2 z G |
V:B
G,G,/G,/ CC/C/ | EE/E/ C2 | AG/^F/ DF | B,2 z B, |
V:A
"C"!f!EE/G/ c G | "F"A/G/F "C"E2 | "G7"D/E/F D B, | "C"C2 z2 |]
V:B
!f!CC/E/ G E | F/E/D C2 | B,/C/D B, G, | C2 z2 |]`,
  },
  {
    id: 'zw-bergkoenig',
    title: 'In der Halle des Bergkönigs (Grieg)',
    qpm: 100,   // wie das Lied
    key: 'a-Moll', signs: 'keine', minor: true,
    source: 'Edvard Grieg, Peer Gynt, 1875 (gemeinfrei), Thema mit vereinfachtem Schluss, Original h-Moll; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'a – c\'\'', text: 'Melodie' },
      B: { range: 'a – g\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"Am"!p!A,B, CD EC E2 | _EB, E2 D_B, D2 | A,B, CD EC EA | "C"GE CE G2 z2 |
V:B
!p!A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | C2 G2 C2 z2 |
V:A
"Am"A,B, CD EC E2 | _EB, E2 D_B, D2 | A,B, CD EC EA | "C"GE CE G2 z2 |
V:B
A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | C2 G2 C2 z2 |
V:A
"E"!mp!E^F ^GA B^G B2 | c^G c2 B^G B2 | E^F ^GA B^G B2 | c^G c2 B2 z2 |
V:B
!mp!E2 B,2 E2 B,2 | E2 B,2 E2 B,2 | E2 B,2 E2 B,2 | E2 B,2 E2 z2 |
V:A
"E"E^F ^GA B^G B2 | c^G c2 B^G B2 | E^F ^GA B^G B2 | c^G c2 B2 z2 |
V:B
E2 B,2 E2 B,2 | E2 B,2 E2 B,2 | E2 B,2 E2 B,2 | E2 B,2 E2 z2 |
V:A
"Am"!mf!A,B, CD EC E2 | _EB, E2 D_B, D2 | !crescendo(!A,B, CD EC EA | "C"GE CE !crescendo)!G2 z2 |
V:B
!mf!A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | !crescendo(!A,2 E2 A,2 E2 | C2 G2 !crescendo)!C2 z2 |
V:A
"Am"!f!A,B, CD EC E2 | _EB, E2 D_B, D2 | A,B, CD EC EA | "C"GE CE "Am"!ff!A,2 z2 |]
V:B
!f!A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | A,2 E2 A,2 E2 | C2 G2 !ff!A,2 z2 |]`,
  },
  {
    id: 'zw-fink-fanfare',
    title: 'Finken-Fanfare',
    qpm: 92,   // wie das Lied
    key: 'C-Dur', signs: 'keine',
    source: 'Selbst geschrieben für Notenfink, 2026; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'h – d\'\'', text: 'Melodie' },
      B: { range: 'g – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C"!f!G3 G G2 c2 | G2 E2 C4 | "F"A3 A A2 c2 | "G"G6 z2 |
V:B
!f!E3 E E2 G2 | E2 C2 G,4 | F3 F F2 A2 | D6 z2 |
V:A
"C"G3 G G2 c2 | G2 E2 E4 | "Dm"F3 E "G7"D2 G2 | "C"C6 z2 |
V:B
E3 E E2 G2 | E2 C2 C4 | D3 C B,2 B,2 | C6 z2 |
V:A
"F"!mp!A3 G F2 A2 | "C"G3 F E2 C2 | "G7"D3 E D2 B,2 | "C"C2 E2 G4 |
V:B
!mp!F3 E C2 F2 | E3 D C2 G,2 | B,3 C B,2 G,2 | G,2 C2 E4 |
V:A
"F"A3 G F2 A2 | "C"G2 c2 G2 E2 | "D7"!crescendo(!^F3 E F2 A2 | "G"G4 z2 !crescendo)!G2 |
V:B
F3 E C2 F2 | E2 G2 E2 C2 | !crescendo(!D3 C D2 ^F2 | D4 z2 !crescendo)!D2 |
V:A
"C"!f!G3 G G2 c2 | G2 E2 C4 | "F"A3 A A2 c2 | "G"B2 A2 G4 |
V:B
!f!E3 E E2 G2 | E2 C2 G,4 | F3 F F2 A2 | G2 F2 D4 |
V:A
"C"G3 G c2 G2 | "F"A2 c2 "G7"B2 d2 | "C"c3 G E2 G2 | c6 z2 |]
V:B
E3 E G2 E2 | F2 A2 G2 F2 | E3 E C2 E2 | E6 z2 |]`,
  },
  {
    id: 'zw-piratenlied',
    title: 'Piraten auf dem Trockenen',
    qpm: 100,   // wie das Lied
    key: 'd-Moll', signs: '1 ♭ (b)', minor: true,
    source: 'Selbst geschrieben für Notenfink, 2026; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'cis\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:6/8
L:1/8
K:F
V:A
"Dm"!p!D2 D DEF | "A7"E2 E E3 | "Dm"F2 F FGA | "Gm"G3 "A7"E3 |
V:B
!p!A,2 A, A,CD | ^C2 C C3 | D2 D DEF | D3 ^C3 |
V:A
"Dm"A2 A AGF | "Gm"B2 A G3 | "A7"A2 G E^CE | "Dm"D6 |
V:B
F2 F FED | G2 F D3 | ^C2 C CA,C | A,6 |
V:A
"F"!f!c2 c cBA | "C"G2 G G3 | "Bb"B2 B BAG | "F"F2 F F3 |
V:B
!f!A2 A AGF | E2 E E3 | D2 D DCB, | A,2 A, A,3 |
V:A
"Gm"G2 A B2 G | "Dm"A2 G F2 D | "A7"E2 F E2 ^C | "Dm"D3 A3 |
V:B
B,2 C D2 B, | F2 E D2 A, | ^C2 D C2 A, | A,3 F3 |
V:A
"Dm"!p!D2 D DEF | "A7"E2 E E3 | "Dm"!crescendo(!F2 F FGA | "Gm"B3 "A7"!crescendo)!A3 |
V:B
!p!A,2 A, A,CD | ^C2 C C3 | !crescendo(!D2 D DEF | G3 !crescendo)!E3 |
V:A
"Dm"!f!d2 A F2 A | "Gm"B2 A G2 F | "A7"E2 F E2 ^C | "Dm"D6 |]
V:B
!f!F2 F D2 F | G2 F D2 D | ^C2 D C2 A, | D6 |]`,
  },
  {
    id: 'zw-raketen-rock',
    title: 'Raketen-Rock',
    qpm: 104,   // wie das Lied
    key: 'G-Dur', signs: '1 ♯ (fis)',
    source: 'Selbst geschrieben für Notenfink, 2026; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'd\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:G
V:A
"G"G2 G2 zG Bd | d2 B2 G4 | "F"=F2 F2 zF Ac | "C"c2 G2 E4 |
V:B
D2 D2 zD DG | G2 G2 D4 | C2 C2 zC C=F | E2 E2 C4 |
V:A
"G"G2 G2 zG Bd | d2 B2 G4 | "D7"A2 A2 zA FA | "G"G6 z2 |
V:B
D2 D2 zD DG | G2 G2 D4 | F2 F2 zF DF | D6 z2 |
V:A
"C"E2 G2 z2 G2 | E2 G2 c4 | "G"D2 G2 z2 G2 | D2 G2 B4 |
V:B
C2 E2 z2 E2 | C2 E2 G4 | B,2 D2 z2 D2 | B,2 D2 G4 |
V:A
"C"E2 G2 z2 G2 | "A7"E2 A2 ^c4 | "D7"d2 c2 A2 F2 | D4 z4 |
V:B
C2 E2 z2 E2 | ^C2 E2 A4 | F2 A2 F2 D2 | A,4 z4 |
V:A
"G"G2 G2 zG Bd | d2 B2 G4 | "F"=F2 F2 zF Ac | "C"c2 G2 E4 |
V:B
D2 D2 zD DG | G2 G2 D4 | C2 C2 zC C=F | E2 E2 C4 |
V:A
"G"G2 G2 zG Bd | d2 B2 G4 | "D7"dc AF DE FA | "G"G2 z2 G2 z2 |]
V:B
D2 D2 zD DG | G2 G2 D4 | FA FD A,C DF | D2 z2 D2 z2 |]`,
  },
  {
    id: 'zw-fink-blues',
    title: 'Der Fink hat den Blues',
    qpm: 88,   // wie das Lied
    key: 'C-Dur', signs: 'keine',
    source: 'Selbst geschrieben für Notenfink, 2026 (zwei Blues-Runden zu je zwölf Takten); zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'h – c\'\'', text: 'Melodie' },
      B: { range: 'g – g\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:4/4
L:1/8
K:C
V:A
"C7"C>E G>A _B2 A2 | G>A G>E C2 z2 | C>E G>A _B2 A2 | G4 z4 |
V:B
G,>C E>E G2 E2 | E>F E>C G,2 z2 | G,>C E>E G2 E2 | E4 z4 |
V:A
"F7"F>F A>F _E2 F2 | A>F c>F A2 z2 | "C7"G>A G>E C2 D2 | E4 z4 |
V:B
C>C F>C A,2 C2 | F>C A,>C F2 z2 | E>F E>C G,2 _B,2 | C4 z4 |
V:A
"G7"D>D F>D B,2 D2 | "F7"C>C F>C _E2 C2 | "C7"E>G A>G E2 D2 | "C"C4 z4 |
V:B
B,>B, D>B, G,2 B,2 | A,>A, C>A, C2 A,2 | C>E F>E C2 B,2 | G,4 z4 |
V:A
"C7"c2 z2 c>A G2 | _B>A G>E G4 | c2 z2 c>A G2 | _B>A G>E C4 |
V:B
E2 z2 E>F E2 | G>F E>C E4 | E2 z2 E>F E2 | G>F E>C G,4 |
V:A
"F7"A2 z2 A>F _E2 | F>F A>F c4 | "C7"c2 z2 c>A G2 | E>G A>G E2 z2 |
V:B
F2 z2 F>C A,2 | C>C F>C F4 | E2 z2 E>F E2 | C>E F>E C2 z2 |
V:A
"G7"B>A G>F D2 F2 | "F7"A>G F>_E C2 E2 | "C7"E>G A>G _B>A G>E | "C"C2 G2 c2 z2 |]
V:B
G>F D>D B,2 D2 | F>_E C>C A,2 C2 | C>E F>E G>F E>C | G,2 E2 E2 z2 |]`,
  },
  {
    id: 'zw-zirkusmarsch',
    title: 'Zirkusmarsch',
    qpm: 92,   // wie das Lied
    key: 'B-Dur', signs: '2 ♭ (b, es)',
    source: 'Selbst geschrieben für Notenfink, 2026; zweite Stimme von Notenfink',
    check: true,
    voices: {
      A: { range: 'c\' – d\'\'', text: 'Melodie' },
      B: { range: 'a – a\'', text: 'Zweite Stimme, tiefer' },
    },
    abc: `X:1
M:2/4
L:1/8
K:Bb
V:A
F | "Bb"B>A B>c | d2 B>F | "Eb"G>A B>G | "F7"F3 F |
V:B
D | D>D D>E | F2 D>D | E>F G>E | C3 C |
V:A
"Bb"B>A B>c | d2 B2 | "F7"c>B A>G | F3 F |
V:B
D>D D>E | F2 D2 | A>G F>E | C3 C |
V:A
"Bb"D>E F>G | F2 D2 | "F7"E>F G>A | G2 E2 |
V:B
B,>C D>E | D2 B,2 | C>D E>F | E2 C2 |
V:A
"Bb"D>E F>B | "Eb"B2 G2 | "F7"F>G A>c | "Bb"B4 |
V:B
B,>C D>F | E2 E2 | C>E F>E | D4 |
V:A
"Eb"G4 | "Bb"F4 | "F7"E>D C>D | "Bb"D4 |
V:B
E4 | D4 | C>B, A,>B, | B,4 |
V:A
"Eb"G2 B2 | "Bb"F2 d2 | "C7"c>B G>=E | "F7"F3 F |
V:B
E2 G2 | D2 F2 | G>G E>C | A,3 C |
V:A
"Bb"B>A B>c | d2 B>F | "Eb"G>A B>G | "F7"F3 F |
V:B
D>D D>E | F2 D>D | E>F G>E | C3 C |
V:A
"Bb"B>A B>c | "Gm"d2 B2 | "F7"c>d c>A | "Bb"B3 |]
V:B
D>D D>E | F2 D2 | E>F E>E | D3 |]`,
  },
];

// ---------- Jagdsignale zweistimmig (seit 0.45.0, nur beim Jagdhorn) ----------
// Quelle wie in songs.js: J. Rosner, „Jagd-Signale und Fanfaren“, 17. Auflage, Pless 1898 (gemeinfrei).
// Stimme A = die 1. Stimme, genau wie das einstimmige Signal in songs.js (wird von dort übernommen, damit beide
// gleich bleiben). Stimme B = Rosners 2. Stimme, von Claude Code aus dem Scan Note für Note abgeschrieben
// (Vorschläge weggelassen, Wiederholungen ausgeschrieben, wie bei der 1. Stimme). Je Zeile von A eine Zeile B
// mit gleich vielen Takten. „Aufbruch zur Jagd“ ist bei Rosner einstimmig.
const JAGD_SOURCE = 'J. Rosner: Jagd-Signale und Fanfaren, 17. Auflage, Pless 1898 (gemeinfrei) – 1. und 2. Stimme, von Notenfink abgeschrieben; Vorschläge weggelassen, Wiederholungen ausgeschrieben';

function jagdDuet(songId, range, bLines) {
  const song = songById(songId);
  const lines = song.abc.split('\n');
  const k = lines.findIndex((l) => /^K:/.test(l));
  const head = lines.slice(0, k + 1), body = lines.slice(k + 1);
  if (body.length !== bLines.length) throw new Error(`${songId}: ${body.length} Zeilen A, ${bLines.length} Zeilen B`);
  const out = [...head];
  body.forEach((a, i) => { out.push('V:A', a, 'V:B', bLines[i]); });
  return {
    id: 'zw-' + songId, title: song.title, qpm: song.qpm, key: song.key, signs: song.signs,
    source: JAGD_SOURCE, check: true, natural: true, programs: { A: 56, B: 56 }, sounds: { A: 'Trompete', B: 'Trompete' },
    voices: {
      A: { range: song.range, text: '1. Stimme, oben' },
      B: { range, text: '2. Stimme, meist tiefer' },
    },
    abc: out.join('\n'),
  };
}

const BEG_B = ['G2GGG2 G4e2 | c4e2 c4c2 | e2c2c2 e2c2c2 | G2GGG2 G4z2 |', 'G2GGG2 G4e2 | c4e2 c4c2 | e2c2c2 e2c2c2 | G2GGG2 G6 |'];
const HIRSCH_B = ['e6 | c6 | G2c2G2 | G6 | G2c2G2 | G6 | G2c2G2 |', 'G2GGG2 | G2c2G2 | G6 |'];
const REH_B = 'C3C C4 | c3G G4 | C2G2 c2G2 | c3G G4 |';
const ESSEN_B1 = 'G2GGG2 | G2GGG2 | C4C2 | C4C2 | G2GGG2 | G2GGG2 | C2G2c2 | C6 |';
const ESSEN_B2 = 'C4C2 | C4C2 | G2GGG2 | C2c2e2 | C4C2 | C4C2 | G2GGG2 | C4z2 |';

DUETS.push(
  jagdDuet('js-begruessung', "g' – g''", [
    'c4 | G8 (3G2c2e2 (3g2e2c2 | HG12 z4 ||',
    '[M:6/8] G2 | c2ccc2 c4G2 | c4c2 e2c2e2 | c2ccc2 c4G2 | c4c2 e2c2c2 | e2c2c2 HG6 ||',
    ...BEG_B, ...BEG_B,
    'HG8 z2 |]',
  ]),
  jagdDuet('js-sautod', "c' – e''", [
    'C3C C2G2 | cGec G4 | C3C C2G2 | cGec G4 |',
    'c3e c2G2 | cGec GGGz | c3e c2G2 | cGec G4 |',
    'G4 Hc2 zC | G4 HC2 z2 |]',
  ]),
  jagdDuet('js-hirschtod', "c' – e''", [
    ...HIRSCH_B, ...HIRSCH_B,
    'G6 | Hc2 z3C | G6 | HC2 z4 |]',
  ]),
  jagdDuet('js-rehtod', "c' – g''", [
    REH_B, REH_B,
    'G2ce g2ec | G2 zC G4 | Hc2 zC G4 | HC2 z6 |]',
  ]),
  jagdDuet('js-fuchstod', "c' – c''", [
    'c2c2 c2Gc | G2Gc G2Gc | GcGc G2Gc | G2Gc G2Gc |',
    'GcGc G2HG2 | C4 C4 | c4 HG4 | G4 Hc2 zC | G4 HC2 z2 |]',
  ]),
  jagdDuet('js-hasentod', "c' – c''", [
    'G2 | C4C2 C4G2 | G4c2 G4G2 | C4C2 C4G2 |',
    'G4c2 G4G2 | G4G2 Hc4-c C | G4G2 HC4 |]',
  ]),
  jagdDuet('js-halali', "g' – e''", [
    'z2 | z12 | z6 z4c2 | c2G2c2 c2G2c2 | c6 G4e2 |',
    'e2c2e2 e2c2e2 | e2c2e2 e2c2e2 | e12- | e12- | e6 He4 |]',
  ]),
  jagdDuet('js-jagdvorbei', "c' – c''", [
    'C8 c4 z2G2 | C8 c4 z2G2 | [M:2/4] C4 C4 | [M:4/4] C8 c4 z2C2 | G8 HC8 |]',
  ]),
  jagdDuet('js-zumessen', "c' – e''", [
    ESSEN_B1, ESSEN_B1, ESSEN_B2, ESSEN_B2.replace(/\|$/, '|]'),
  ]),
);

export const VOICES = ['A', 'B'];
const SUFFIX = { A: '-a', B: '-b', C: '-c' };
// Dritte Stimme „C“ fürs Cello (seit 0.49.0): einfacher Bass aus den Akkorden (cello-bass.js), nur Lied-Duette
export const TRIO = ['A', 'B', 'C'];
const bassCache = new Map();
// Seit 0.66.0 heißt Stimme C „Bass“ (docs/plan-bass-stimme.md). Spielen können sie Cello, Euphonium und Posaune im
// Bassschlüssel (alle lesen klingend im Bassschlüssel); die anderen sehen und hören sie nur.
export const playsBass = () => readsBass();
// Lage: 'brass' = Euphonium/Posaune im Bassschlüssel (ab dem tiefen E), sonst die Cello-Lage (ab dem tiefen C)
// 'tuba' (seit 0.88.0) = eine Oktave unter 'brass'
export const bassKind = () => (!readsBass() || !instShift() ? 'cello' : inst().id === 'tuba' ? 'tuba' : 'brass');
/** Bass eines Duetts (einmal erzeugt je Lage) – null bei Jagdsignalen oder ohne Akkorde */
export function duetBass(duet, kind = bassKind()) {
  if (duet.natural) return null;
  const ck = `${duet.id}|${kind}`;
  if (!bassCache.has(ck)) {
    let b = null;
    try { b = celloBass(duet.abc, kind); } catch (e) { b = null; }
    bassCache.set(ck, b);
  }
  return bassCache.get(ck);
}
/** Name der Bass-Stimme: in Klammern, wer ihn spielt – das eigene Instrument, wenn es ihn spielen kann, sonst das Cello */
export const bassName = (player) => `Bass (${player || (playsBass() ? inst().short : 'Cello')})`;

/** Stück und Stimme aus einer Lied-Kennung wie 'zw-o-tannenbaum-b' → { duet, voice } oder null */
export function duetOf(id) {
  const m = /^(zw-.+)-(a|b|c)$/.exec(id || '');
  if (!m) return null;
  const duet = DUETS.find((d) => d.id === m[1]);
  if (!duet || (m[2] === 'c' && duet.natural)) return null;
  return { duet, voice: m[2].toUpperCase() };
}
export const voiceId = (duet, voice) => duet.id + SUFFIX[voice];
export const otherVoice = (voice) => (voice === 'A' ? 'B' : 'A');

// Kopf (bis zur ersten V:-Zeile) und die Zeilen jeder Stimme
function splitAbc(abc) {
  const head = [], body = { A: [], B: [] };
  let cur = null;
  abc.split('\n').forEach((line) => {
    const v = /^V:\s*([AB])\b/.exec(line);
    if (v) { cur = v[1]; return; }
    if (!cur) head.push(line); else body[cur].push(line);
  });
  return { head, body };
}

/** Nur eine Stimme als gewöhnliches Lied (für „Allein“ – Bewertung, Sterne, Stelle üben wie bei jedem Lied) */
export function voiceAbc(abc, voice) {
  const { head, body } = splitAbc(abc);
  return [...head, ...body[voice]].join('\n');
}

// Klang je Stimme beim Anhören und Mitspielen (General MIDI): A Trompete, B Klarinette
export const VOICE_PROGRAM = { A: 56, B: 71 };
export const VOICE_SOUND = { A: 'Trompete', B: 'Klarinette' };

/**
 * Zusammen mit zwei verschiedenen Instrumenten (seit 0.47.0, Wunsch des Nutzers 18.12.2026: Trompete + Euphonium auf
 * einem iPad). insts = { A: Instrument, B: Instrument } (aus settings.js). Jede Stimme steht so, wie ihr Spieler liest:
 * B-Instrumente im Violinschlüssel in B (wie im Stück), Euphonium/Posaune im Bassschlüssel klingend (shift -14).
 * Klang je Stimme: %%MIDI program + %%MIDI transpose (B-Noten klingen um transpose tiefer, klingend notierte gar nicht).
 * Jede Zeile bringt Schlüssel (V:) und Tonart ([K:]) selbst mit – sonst „wandern“ sie in abcjs in die andere Stimme.
 * Akkorde stehen in Stimme A und werden mit ihr umgeschrieben (vorher chordsForDisplay mit steps = shift von A).
 * Der Player bekommt dazu opts.mixed: keine weitere Verschiebung, Vorspielen ohne midiTranspose.
 */
// opts.programs: Klang je Stimme statt dem des Instruments (ohne gewählten Partner: seit 0.57.1 beide wie das eigene Instrument).
// opts.id: Id des Stücks – ruhige klingen mit Flügelhorn statt Trompete (seit 0.85.0).
// opts.bass (seit 0.49.0): Cello-Bass aus duetBass() als dritte Stimme C (klingend, Bassschlüssel, Cello-Klang).
export function pairAbc(abc, insts, opts = {}) {
  const { head, body } = splitAbc(abc);
  const per = {};
  VOICES.forEach((v) => {
    const i = insts[v], s = i.shift || 0, clef = i.clef || 'treble';
    let one = [...head, ...body[v]].join('\n');
    if (s) one = transposeAbc(one, s, clef);
    const lines = one.split('\n');
    const k = lines.findIndex((l) => /^K:/.test(l));
    const key = lines[k].replace(/^K:\s*/, '').replace(/\s*clef=\S+/, '').trim();
    per[v] = { key, clef, lines: lines.slice(k + 1).filter((l) => l.trim()),
      program: songProgram(opts.programs ? opts.programs[v] : i.program, opts.id), tr: i.transpose - s };
  });
  const voices = opts.bass ? TRIO : VOICES;
  if (opts.bass) per.C = { key: opts.bass.key, clef: 'bass', lines: opts.bass.lines.slice(), program: 42, tr: 0 };
  const out = head.filter((l) => !/^K:/.test(l)).concat(`K:${per.A.key} clef=${per.A.clef}`);
  const cur = {}, first = {};
  voices.forEach((v) => { cur[v] = per[v].key; first[v] = true; });
  while (voices.some((v) => per[v].lines.length)) {
    voices.forEach((v) => {
      const p = per[v];
      if (!p.lines.length) return;
      if (first[v]) {
        out.push(`V:${v} name="${v}" subname="${v}" clef=${p.clef}`, `%%MIDI program ${p.program}`, `%%MIDI transpose ${p.tr}`);
        first[v] = false;
      } else out.push(`V:${v} clef=${p.clef}`);
      const line = p.lines.shift();
      out.push(`[K:${cur[v]}] ${line}`);
      const ks = line.match(/\[K:([^\]]*)\]/g);   // Tonartwechsel in der Zeile gilt ab der nächsten
      if (ks) cur[v] = ks[ks.length - 1].slice(3, -1).replace(/\s*clef=\S+/, '').trim();
    });
  }
  return out.join('\n');
}

/** Beide Stimmen untereinander, mit Namen am Zeilenanfang und Klang je Stimme (programs: je Stück, sonst VOICE_PROGRAM) */
export function duetAbc(abc, programs = VOICE_PROGRAM) {
  const { head, body } = splitAbc(abc);
  const out = [...head];
  const first = { A: true, B: true };
  const lines = { A: body.A.slice(), B: body.B.slice() };
  // Zeile für Zeile abwechselnd, so wie im Stück geschrieben
  while (lines.A.length || lines.B.length) {
    VOICES.forEach((v) => {
      if (!lines[v].length) return;
      if (first[v]) {
        out.push(`V:${v} name="${v}" subname="${v}"`, `%%MIDI program ${programs[v]}`);
        first[v] = false;
      } else out.push(`V:${v}`);
      out.push(lines[v].shift());
    });
  }
  return out.join('\n');
}

/** Lied-Objekt für eine Stimme (wie in songs.js), mit duet = { id, voice, title } */
export function duetSong(id) {
  const x = duetOf(id);
  if (!x) return null;
  const { voice } = x;
  // Blockflöte (seit 0.71.0): beide Stimmen in Flöten-Lage, nur für zwei Blockflöten – ohne Bass
  const flute = (isRecorder() || isVoice()) && hasRecorderDuet(x.duet);   // Gesang (seit 0.81.0): in bequemer Singlage
  const duet = flute ? recorderDuet(x.duet, voiceAbc) : x.duet;
  const bass = flute ? null : duetBass(duet);
  if (voice === 'C' && !bass) return null;
  // Euphonium/Posaune im Bassschlüssel (seit 0.46.0): beide Stimmen werden eine None tiefer angezeigt und gespielt –
  // dort reichen die Trompeten- und Klarinettenklänge nicht hinunter, deshalb klingen beide wie eine Posaune.
  // Wer den Bass spielt (Stimme C), hört A und B wie im Stück (Trompete und Klarinette) – auch Euphonium/Posaune (seit 0.66.0)
  const low = readsBass() && !!instShift() && voice !== 'C';
  // Partner „wie ich“ (seit 0.57.1, Rückmeldung des Nutzers: „Trompete (wie ich)“ klang trotzdem nach Klarinette):
  // beide Stimmen im Klang des eigenen Instruments. Nicht bei Jagdsignalen (eigene Klänge) und beim Cello
  // (spielt Stimme C, A und B klingen wie im Stück: Trompete und Klarinette).
  const me = inst();
  const own = !low && !duet.natural && me.id !== 'cello' && voice !== 'C' && me.program != null;
  const pick = low ? { A: inst().program, B: inst().program } : own ? { A: me.program, B: me.program } : duet.programs || VOICE_PROGRAM;
  const programs = { A: songProgram(pick.A, duet.id), B: songProgram(pick.B, duet.id) };
  const sounds = low ? (inst().program === 57 ? { A: 'Posaune', B: 'Posaune' } : { A: inst().short, B: inst().short }) : own ? { A: me.short, B: me.short } : { ...(duet.sounds || VOICE_SOUND) };
  VOICES.forEach((v) => { if (programs[v] === FLUGELHORN) sounds[v] = 'Flügelhorn'; });
  // Stimme C (Cello, seit 0.49.0): klingend im Bassschlüssel, Tonart der Bläser (einen Ganzton unter den B-Noten)
  const cello = voice === 'C';
  const head = voiceAbc(duet.abc, 'A').split('\n');
  const k = head.findIndex((l) => /^K:/.test(l));
  const bk = bass ? BASS_KEY[bass.key] || [bass.key, ''] : null;
  return {
    id, title: `${duet.title} · ${cello ? bassName() : `Stimme ${voice}`}`, group: 'zweistimmig', qpm: duet.qpm,
    key: cello ? minorName(duet, bk[0]) : duet.key, signs: cello ? bk[1] : duet.signs,
    range: cello ? bass.range : duet.voices[voice].range, source: duet.source + (cello ? '. Bass aus den Akkorden, von Notenfink erzeugt' : ''), check: duet.check,
    abc: cello ? [...head.slice(0, k), `K:${bass.key} clef=bass`, ...bass.lines].join('\n') : voiceAbc(duet.abc, voice),
    duet: { id: duet.id, voice, title: duet.title, abc: duetAbc(duet.abc, programs), raw: duet.abc, index: TRIO.indexOf(voice),
      voiceText: cello ? 'der Bass – der Grundton jedes Akkords, lange Töne' : duet.voices[voice].text,
      sounds, programs, natural: !!duet.natural, bass },
  };
}

/** Titel für Berichte und Listen */
export function duetTitle(id) {
  const x = duetOf(id);
  return x ? `${x.duet.title} · ${x.voice === 'C' ? 'Bass' : `Stimme ${x.voice}`}` : '';
}
