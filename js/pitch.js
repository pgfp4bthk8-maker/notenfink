// Tonhöhen-Erkennung mit dem YIN-Verfahren (de Cheveigné & Kawahara, 2002) – reine Rechnung, ohne Bibliothek.
// Eingabe: ein Stück Mikrofon-Signal (Float32Array, Werte -1 … 1). Ausgabe: Frequenz in Hz oder null (kein Ton).

// Lautstärke (Effektivwert) eines Signalstücks
export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

// YIN: sucht die Periodendauer, bei der sich das Signal am besten wiederholt.
// threshold: je kleiner, desto strenger (0.1–0.2 üblich). minHz/maxHz: Suchbereich.
// Ergebnis: { hz, clarity } (clarity 0 … 1, 1 = sehr klarer Ton) oder null.
export function yin(buf, sampleRate, { threshold = 0.15, minHz = 100, maxHz = 1400 } = {}) {
  const W = Math.floor(buf.length / 2);
  const tauMin = Math.max(2, Math.floor(sampleRate / maxHz));
  const tauMax = Math.min(W - 1, Math.ceil(sampleRate / minHz));
  if (tauMax <= tauMin) return null;
  const d = new Float32Array(tauMax + 1);
  // Differenzfunktion
  for (let tau = 1; tau <= tauMax; tau++) {
    let s = 0;
    for (let j = 0; j < W; j++) { const x = buf[j] - buf[j + tau]; s += x * x; }
    d[tau] = s;
  }
  // kumulativ normierte Differenz
  const c = new Float32Array(tauMax + 1);
  c[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= tauMax; tau++) { run += d[tau]; c[tau] = run > 0 ? d[tau] * tau / run : 1; }
  // erstes Minimum unter der Schwelle
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (c[t] < threshold) {
      while (t + 1 <= tauMax && c[t + 1] < c[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;
  // Feinabstimmung zwischen den Abtastpunkten (Parabel durch drei Punkte)
  let better = tau;
  if (tau > 1 && tau < tauMax) {
    const a = c[tau - 1], b = c[tau], e = c[tau + 1];
    const den = a + e - 2 * b;
    if (den !== 0) better = tau + (a - e) / (2 * den);
  }
  return { hz: sampleRate / better, clarity: 1 - c[tau] };
}

/** So viele Messwerte braucht yin() für den tiefsten Ton minHz (zwei Perioden) */
export const windowFor = (sampleRate, minHz) => 2 * (Math.ceil(sampleRate / minHz) + 2);

// Frequenz → MIDI-Tonhöhe als Kommazahl (69 = Kammerton a'). a4 = Kammerton in Hz (440 oder 442).
export const midiFromHz = (hz, a4 = 440) => 69 + 12 * Math.log2(hz / a4);
export const hzFromMidi = (midi, a4 = 440) => a4 * Math.pow(2, (midi - 69) / 12);

// Deutscher Notenname in Helmholtz-Schreibweise: 60 → c', 71 → h', 70 → b', 55 → g
// Euphonium in C und Posaune im Bassschlüssel (seit 0.46.0): Intern steht alles in B-Notation wie bei der Trompete,
// angezeigt wird klingend, eine None tiefer. setNameShift(-14) (aus setInstrument) → noteName(60) = 'B' statt c'.
const NAMES = ['c', 'cis', 'd', 'es', 'e', 'f', 'fis', 'g', 'gis', 'a', 'b', 'h'];
let nameShift = 0;
export function setNameShift(n) { nameShift = n || 0; }
/** Name in B-Notation, ohne Verschiebung (für Texte, die später selbst umgerechnet werden, z. B. Tonumfang) */
export const rawNoteName = (midi) => noteName(midi - nameShift);
export function noteName(midi) {
  const m = Math.round(midi) + nameShift;
  const name = NAMES[((m % 12) + 12) % 12];
  const octave = Math.floor(m / 12) - 1;   // 60 → 4
  if (octave >= 4) return name + "'".repeat(octave - 3);
  if (octave === 3) return name;
  return name.charAt(0).toUpperCase() + name.slice(1) + ','.repeat(Math.max(0, 2 - octave));
}
