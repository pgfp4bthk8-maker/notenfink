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

export const DUETS = [
  {
    id: 'zw-bruder-jakob',
    title: 'Bruder Jakob (Kanon)',
    qpm: 100,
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
    qpm: 80,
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
    qpm: 60,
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
"G"D>ED B,3 | D>ED B,3 | "D7"A2 A F3 | "G"G2 G D3 |
V:B
B,>CB, G,3 | B,>CB, G,3 | F2 F D3 | B,2 B, B,3 |
V:A
"C"E2 E G>FE | "G"D>ED B,3 | "C"E2 E G>FE | "G"D>ED B,3 |
V:B
C2 C E>DC | B,>CB, G,3 | C2 C E>DC | B,>CB, G,3 |
V:A
"D7"A2 A c>AF | "G"G3 B3 | G>DB, "D7"D>CA, | "G"G,6 |]
V:B
F2 F A>FD | B,3 D3 | B,>B,G, A,3 | G,6 |]`,
  },
  {
    id: 'zw-ode-an-die-freude',
    title: 'Ode an die Freude',
    qpm: 104,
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
    qpm: 80,   // ruhig wie O Tannenbaum: die kurze Tonwiederholung (Sechzehntel) braucht Zeit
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
];

export const VOICES = ['A', 'B'];
const SUFFIX = { A: '-a', B: '-b' };

/** Stück und Stimme aus einer Lied-Kennung wie 'zw-o-tannenbaum-b' → { duet, voice } oder null */
export function duetOf(id) {
  const m = /^(zw-.+)-(a|b)$/.exec(id || '');
  if (!m) return null;
  const duet = DUETS.find((d) => d.id === m[1]);
  return duet ? { duet, voice: m[2].toUpperCase() } : null;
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

/** Beide Stimmen untereinander, mit Namen am Zeilenanfang und Klang je Stimme */
export function duetAbc(abc) {
  const { head, body } = splitAbc(abc);
  const out = [...head];
  const first = { A: true, B: true };
  const lines = { A: body.A.slice(), B: body.B.slice() };
  // Zeile für Zeile abwechselnd, so wie im Stück geschrieben
  while (lines.A.length || lines.B.length) {
    VOICES.forEach((v) => {
      if (!lines[v].length) return;
      if (first[v]) {
        out.push(`V:${v} name="${v}" subname="${v}"`, `%%MIDI program ${VOICE_PROGRAM[v]}`);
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
  const { duet, voice } = x;
  return {
    id, title: `${duet.title} · Stimme ${voice}`, group: 'zweistimmig', qpm: duet.qpm,
    key: duet.key, signs: duet.signs, range: duet.voices[voice].range, source: duet.source, check: duet.check,
    abc: voiceAbc(duet.abc, voice),
    duet: { id: duet.id, voice, title: duet.title, abc: duetAbc(duet.abc), index: VOICES.indexOf(voice), voiceText: duet.voices[voice].text },
  };
}

/** Titel für Berichte und Listen */
export function duetTitle(id) {
  const x = duetOf(id);
  return x ? `${x.duet.title} · Stimme ${x.voice}` : '';
}
