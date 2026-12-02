// Bewertung: War eine Note richtig? Reine Rechnung, ohne Bildschirm und Mikrofon (gut testbar).
//
// Drei Toleranzen je Stufe (siehe CLAUDE.md):
// - cents:   wie weit der Ton daneben liegen darf (50 = Hauptsache der richtige Halbton)
// - onsetMs: wie viel zu früh oder zu spät der Einsatz sein darf
// - cover:   welcher Anteil der Notenlänge der richtige Ton klingen muss (Länge; bei Pausen: Stille)

export const LEVELS = {
  locker: { name: 'locker', cents: 50, onsetMs: 220, cover: 0.5 },
  normal: { name: 'normal', cents: 35, onsetMs: 140, cover: 0.65 },
  streng: { name: 'streng', cents: 25, onsetMs: 90, cover: 0.8 },
};

// Aus den Ereignissen von abcjs (TimingCallbacks.noteTimings, nach visual.setUpAudio()) die Ziele bauen:
// [{ start, end (ms ab Musikbeginn), midi (notiert) | null bei Pause, elements: [SVG-Elemente] }]
// Haltebögen: Die Fortsetzung gehört zur ersten Note (eine Note, ein Ton).
// opts.isTieEnd(e): ist dieses Ereignis das Ende eines Haltebogens? (Der Player fragt dafür abcjs.)
// opts.measureWholes: Taktlänge in ganzen Noten (6/8 → 0.75), für die Dauer der letzten Note.
// opts.durationWholes(e): Dauer eines Ereignisses in ganzen Noten (für die letzte Note/Pause).
export function buildTargets(noteTimings, opts = {}) {
  const ev = noteTimings.filter((e) => e.type === 'event');
  const isTieEnd = opts.isTieEnd || (() => false);
  const out = [];
  ev.forEach((e, i) => {
    const els = (e.elements || []).flat();
    const next = ev[i + 1];
    const pitches = e.midiPitches || [];
    let end;
    if (next) end = next.milliseconds;
    else {
      // letzte Note oder Pause: Dauer in ganzen Noten (von abcjs) → Millisekunden
      const w = opts.durationWholes ? opts.durationWholes(e) : (pitches[0] ? pitches[0].duration : 0);
      end = e.milliseconds + (w && e.millisecondsPerMeasure && opts.measureWholes ? w * e.millisecondsPerMeasure / opts.measureWholes : 1000);
    }
    const prev = out[out.length - 1];
    if (pitches.length) {
      out.push({ start: e.milliseconds, end, midi: pitches[pitches.length - 1].pitch, elements: els });
    } else if (prev && prev.midi != null && isTieEnd(e)) {
      prev.end = end;                              // Haltebogen: vorige Note wird länger
      prev.elements = prev.elements.concat(els);   // und beide Notenköpfe werden gemeinsam gefärbt
    } else {
      out.push({ start: e.milliseconds, end, midi: null, elements: els });
    }
  });
  return out;
}

// Eine Note bewerten.
// frames: Messpunkte mit t bereits auf die Zeitachse der Noten umgerechnet (ms ab Musikbeginn, Verzögerung abgezogen).
// Ergebnis: { ok, reason } – reason: 'ok' | 'nicht-gehoert' | 'zu-hoch' | 'zu-tief' | 'zu-frueh' | 'zu-spaet' | 'zu-kurz' | 'nicht-still'
export function judgeNote(target, frames, level) {
  const L = LEVELS[level] || LEVELS.locker;
  const dur = target.end - target.start;

  if (target.midi == null) {
    // Pause: Stille in der Mitte der Pause (der Ton davor darf noch etwas nachklingen)
    const margin = Math.min(L.onsetMs, dur / 3);
    const inside = frames.filter((f) => f.t >= target.start + margin && f.t <= target.end - margin / 2);
    if (inside.length < 2) return { ok: true, reason: 'ok' };
    const quiet = inside.filter((f) => f.midi == null).length / inside.length;
    return quiet >= L.cover ? { ok: true, reason: 'ok' } : { ok: false, reason: 'nicht-still' };
  }

  const match = (f) => f.midi != null && Math.abs(f.midi - target.midi) * 100 <= L.cents;

  // Einsatz: erster Zeitpunkt im erlaubten Fenster, an dem der richtige Ton zweimal hintereinander klingt
  const win = frames.filter((f) => f.t >= target.start - L.onsetMs && f.t <= target.start + L.onsetMs);
  let onset = null;
  for (let i = 0; i + 1 < win.length; i++) if (match(win[i]) && match(win[i + 1])) { onset = win[i].t; break; }

  if (onset == null) {
    // Warum nicht? Später gekommen, falscher Ton oder gar nichts
    const all = frames.filter((f) => f.t >= target.start - L.onsetMs && f.t <= target.end + L.onsetMs);
    const firstRight = all.find((f, i) => match(f) && all[i + 1] && match(all[i + 1]));
    if (firstRight) return { ok: false, reason: firstRight.t > target.start ? 'zu-spaet' : 'zu-frueh' };
    const voiced = all.filter((f) => f.midi != null && f.t >= target.start && f.t <= target.end);
    if (voiced.length < 2) return { ok: false, reason: 'nicht-gehoert' };
    const dev = median(voiced.map((f) => f.midi - target.midi));
    return { ok: false, reason: dev > 0 ? 'zu-hoch' : 'zu-tief' };
  }

  // Länge: ab dem Einsatz so lange, wie die Note dauert – reicht der richtige Ton lange genug?
  // Am Ende etwas Luft lassen: Vor der nächsten Note setzt man kurz ab (Zunge).
  const from = Math.max(onset, target.start - L.onsetMs);
  const span = frames.filter((f) => f.t >= from && f.t <= from + dur * 0.85);
  if (span.length < 2) return { ok: true, reason: 'ok' };
  const cover = span.filter(match).length / span.length;
  // Sehr kurze Noten (Sechzehntel): Das Messfenster des Mikrofons (≈ 43 ms) verwischt Anfang und Ende,
  // deshalb unter 300 ms weniger Anteil verlangen (höchstens bis zur Hälfte).
  const need = L.cover * Math.min(1, Math.max(0.5, dur / 300));
  if (cover >= need) return { ok: true, reason: 'ok' };
  const voiced = span.filter((f) => f.midi != null);
  if (voiced.length >= span.length * need) {
    const dev = median(voiced.map((f) => f.midi - target.midi));
    if (Math.abs(dev) * 100 > L.cents) return { ok: false, reason: dev > 0 ? 'zu-hoch' : 'zu-tief' };
  }
  return { ok: false, reason: 'zu-kurz' };
}

function median(a) {
  const s = a.slice().sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Kurze Erklärung für die Zusammenfassung
export const REASON_TEXT = {
  'nicht-gehoert': 'nicht gehört',
  'zu-hoch': 'zu hoch',
  'zu-tief': 'zu tief',
  'zu-frueh': 'zu früh',
  'zu-spaet': 'zu spät',
  'zu-kurz': 'zu kurz',
  'nicht-still': 'in der Pause gespielt',
};
