// Bewertung: War eine Note richtig? Reine Rechnung, ohne Bildschirm und Mikrofon (gut testbar).
//
// Drei Toleranzen je Stufe (siehe CLAUDE.md):
// - cents:   wie weit der Ton daneben liegen darf (50 = Hauptsache der richtige Halbton)
// - onsetMs: wie viel zu früh oder zu spät der Einsatz sein darf
// - cover:   welcher Anteil der Notenlänge der richtige Ton klingen muss (Länge; bei Pausen: Stille)
// - follow:  mitlaufend bewerten (seit 0.14.0, nur „locker“): Ist das Kind insgesamt etwas hinter dem Ball,
//            rückt die Bewertung mit (siehe followLag). Es zählt, ob der Rhythmus in sich stimmt.

import { inst } from './settings.js';

// Tonhöhen-Toleranz in Cent (seit 0.71.1): auf „locker“ je Instrument größer (softCents: Blockflöte, Klarinette 75)
export const centsFor = (level) => {
  const L = LEVELS[level] || LEVELS.locker;
  return L === LEVELS.locker ? Math.max(L.cents, inst().softCents || 0) : L.cents;
};
/** Gesang (seit 0.81.0): derselbe Ton zählt in jeder Oktave – hier in die Oktave des gesuchten Tons gerückt */
export const nearOctave = (midi, target) => (inst().voice ? midi + 12 * Math.round((target - midi) / 12) : midi);
/** Gilt midi als Ton target? Über 50 Cent hinaus nicht, wenn er näher am vorigen Ton liegt: Beim Halbton-Schritt muss
 *  die App noch merken, ob das Kind den Griff gewechselt hat. */
export const hitsTone = (heard, target, cents, prev = null) => {
  const midi = nearOctave(heard, target);
  const d = Math.abs(midi - target);
  return d * 100 <= cents && (d <= 0.5 || prev == null || prev === target || Math.abs(midi - prev) > d);
};

// Tonwiederholung: So weit muss die Lautstärke einbrechen, damit ein gleicher Ton als neu angestoßen gilt.
export const REPEAT_DIP = 0.4;

// - near:    wie viel eine „fast richtige“ Note zählt (seit 0.62.0, Nutzer-Entscheidung 19.12.2026: locker ganz, sonst halb)
export const LEVELS = {
  locker: { name: 'locker', cents: 50, onsetMs: 220, cover: 0.5, follow: true, near: 1 },
  normal: { name: 'normal', cents: 35, onsetMs: 140, cover: 0.65, near: 0.5 },
  streng: { name: 'streng', cents: 25, onsetMs: 90, cover: 0.8, near: 0.5 },
};

// „Fast richtig“ (seit 0.62.0, Rückmeldung 19.12.2026: Rot für „einmal zu kurz, einmal zu spät“ frustriert).
// Der richtige Ton war da, nur knapp daneben: Einsatz bis NEAR_ONSET × Toleranz, Länge ab NEAR_COVER des Verlangten,
// Tonhöhe bis NEAR_CENTS (also der richtige Halbton), Pause ab NEAR_COVER still. Ergebnis { ok: false, near: true, reason }.
// Rot bleibt für falsche Töne, nicht gespielte Noten und weit daneben liegende Einsätze.
export const NEAR_ONSET = 1.5, NEAR_COVER = 0.6, NEAR_CENTS = 50;

// Aus den Ereignissen von abcjs (TimingCallbacks.noteTimings, nach visual.setUpAudio()) die Ziele bauen:
// [{ start, end (ms ab Musikbeginn), midi (notiert) | null bei Pause, elements: [SVG-Elemente] }]
// Haltebögen: Die Fortsetzung gehört zur ersten Note (eine Note, ein Ton).
// opts.isTieEnd(e): ist dieses Ereignis das Ende eines Haltebogens? (Der Player fragt dafür abcjs.)
// opts.isShort(e): Punkt oder Dach über der Note (Staccato, Marcato; seit 0.109.0) → Ziel mit short, die Länge zählt nicht.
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
      out.push({ start: e.milliseconds, end, midi: pitches[pitches.length - 1].pitch, elements: els,
        prevStart: prev ? prev.start : null, prevMidi: prev ? prev.midi : null, ...(opts.isShort && opts.isShort(e) ? { short: true } : {}) });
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
// Ergebnis: { ok, near?, reason, onset? } – near = fast richtig (siehe oben); onset = Zeitpunkt, an dem der richtige Ton einsetzte (auch bei „zu spät“/„zu früh“);
// reason:'ok' | 'nicht-gehoert' | 'zu-hoch' | 'zu-tief' | 'zu-frueh' | 'zu-spaet' | 'zu-kurz' | 'nicht-still'
export function judgeNote(target, frames, level, cents = centsFor(level)) {
  const L = LEVELS[level] || LEVELS.locker;
  const dur = target.end - target.start;

  if (target.midi == null) {
    // Pause: Stille in der Mitte der Pause (der Ton davor darf noch etwas nachklingen).
    // Hall im Zimmer: Der letzte Ton klingt nach und wird noch erkannt. Als still zählt deshalb auch,
    // was deutlich leiser ist als der Ton kurz vor der Pause (weniger als ein Drittel davon).
    const margin = Math.min(L.onsetMs, dur / 3);
    const inside = frames.filter((f) => f.t >= target.start + margin && f.t <= target.end - margin / 2);
    if (inside.length < 2) return { ok: true, reason: 'ok' };
    const before = frames.filter((f) => f.t >= target.start - 300 && f.t < target.start && f.midi != null && f.rms != null).map((f) => f.rms);
    const ref = before.length ? Math.max(...before) : null;
    const isQuiet = (f) => f.midi == null || (ref != null && f.rms != null && f.rms < ref / 3);
    const quiet = inside.filter(isQuiet).length / inside.length;
    if (quiet >= L.cover) return { ok: true, reason: 'ok' };
    return quiet >= L.cover * NEAR_COVER ? { ok: false, near: true, reason: 'nicht-still' } : { ok: false, reason: 'nicht-still' };
  }

  const match = (f) => f.midi != null && hitsTone(f.midi, target.midi, cents, target.prevMidi);

  // Wie früh darf der Einsatz sein? Höchstens onsetMs – aber nie weiter zurück als bis zur Mitte der vorigen Note.
  // Sonst findet die App bei schnellen Wechseln (G–A–G–A in Sechzehnteln) das vorletzte A als „Einsatz“ (Fehler bis 0.5.0).
  const early = target.prevStart != null ? Math.min(L.onsetMs, (target.start - target.prevStart) / 2) : L.onsetMs;

  // Rhythmus tippen (seit 0.27.0): Messpunkte tragen den Zeitpunkt des Tipps (pressAt). Ein Finger, der von der
  // vorigen Note noch liegt, ist kein neuer Einsatz – sonst wäre bei gleichen Tönen jeder Einsatz „zu früh“.
  const fresh = (f) => f.pressAt == null || f.pressAt >= target.start - early;
  const onsetOf = (f) => (f.pressAt == null ? f.t : f.pressAt);

  // Tonwiederholung (seit 0.36.0): Ist die Note davor derselbe Ton, klingt sie am Anfang des Fensters noch.
  // Ein neuer Einsatz zählt dann erst nach einem Absetzen: ein Messpunkt ohne den Ton oder ein Einbruch der
  // Lautstärke unter REPEAT_DIP des bisher Lautesten. Sonst galt das Ende der vorigen Note als Einsatz – jeder
  // wiederholte Ton war „zu früh“ (Simulation Jingle Bells: „0,2 s vor dem Ball“ trotz 51 von 51).
  // heldStart(list) → Index, ab dem ein Einsatz gesucht wird; −1 = ohne Absetzen durchgehalten.
  // Nicht beim Tippen: Dort zeigt pressAt jeden neuen Tipp (fresh).
  const repeat = target.prevMidi != null && target.prevMidi === target.midi;
  const heldStart = (list) => {
    if (!repeat || !list.length || list[0].pressAt != null || !match(list[0])) return 0;
    let peak = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (!match(f)) return i;
      if (f.rms != null) {
        if (peak && f.rms < peak * REPEAT_DIP) return i;
        peak = Math.max(peak, f.rms);
      }
    }
    return -1;
  };

  // Einsatz: erster Zeitpunkt im erlaubten Fenster, an dem der richtige Ton zweimal hintereinander klingt
  const win = frames.filter((f) => f.t >= target.start - early && f.t <= target.start + L.onsetMs);
  let onset = null;
  let ws = heldStart(win);
  // Ein Absetzen erst in der zweiten Hälfte der Note ist ihr Ende, nicht ihr Anfang: Ist die Note kürzer als das
  // Fenster (Sechzehntel), reicht es bis hinter ihr Ende – vor einer Pause fand die App sonst dort den „Einsatz“
  // und meldete „zu kurz“ (Sau tot, „G G G Pause“, seit 0.44.0 behoben).
  if (ws > 0 && win[ws].t > target.start + dur / 2) ws = -1;
  // Wiederholter Ton ohne messbares Absetzen im Fenster (kurze Achtel, Hall im Zimmer): gilt als pünktlich,
  // die Länge wird unten wie sonst geprüft. (Weiter hinten zu suchen fände das Absetzen vor der NÄCHSTEN Note.)
  if (ws < 0) onset = target.start;
  else for (let i = ws; i + 1 < win.length; i++) if (match(win[i]) && match(win[i + 1]) && fresh(win[i])) { onset = onsetOf(win[i]); break; }

  if (onset == null) {
    // Warum nicht? Später gekommen, falscher Ton oder gar nichts
    const all = frames.filter((f) => f.t >= target.start - early && f.t <= target.end + L.onsetMs);
    const from0 = heldStart(all);
    const firstRight = all.find((f, i) => i >= from0 && match(f) && fresh(f) && all[i + 1] && match(all[i + 1]));
    if (firstRight) {
      const at = onsetOf(firstRight);
      const res = { ok: false, reason: at > target.start ? 'zu-spaet' : 'zu-frueh', onset: at };
      if (Math.abs(at - target.start) <= L.onsetMs * NEAR_ONSET) res.near = true;
      return res;
    }
    const voiced = all.filter((f) => f.midi != null && f.t >= target.start && f.t <= target.end);
    if (voiced.length < 2) return { ok: false, reason: 'nicht-gehoert' };
    const dev = median(voiced.map((f) => nearOctave(f.midi, target.midi) - target.midi));
    // Richtiger Ton, aber kein Einsatz gefunden (z. B. nur das Nachklingen der gleichen Note davor): zu kurz
    // (gilt als fast richtig: Der Ton stimmt, nur der neue Einsatz fehlt – meist eine Tonwiederholung ohne Absetzen)
    if (hitsTone(target.midi + dev, target.midi, cents, target.prevMidi)) return { ok: false, near: true, reason: 'zu-kurz' };
    const off = { ok: false, reason: dev > 0 ? 'zu-hoch' : 'zu-tief' };
    if (Math.abs(dev) * 100 <= NEAR_CENTS) off.near = true;
    return off;
  }

  // Cello gezupft (seit 0.45.0): Der Ton klingt von selbst aus – Einsatz und Tonhöhe reichen, die Länge zählt nicht
  // Ebenso Staccato und Marcato (seit 0.109.0): Kurz ist dort richtig
  if (target.pizz || target.short) return { ok: true, reason: 'ok', onset };

  // Länge: ab dem Einsatz so lange, wie die Note dauert – reicht der richtige Ton lange genug?
  // Am Ende etwas Luft lassen: Vor der nächsten Note setzt man kurz ab (Zunge).
  const from = Math.max(onset, target.start - early);
  const span = frames.filter((f) => f.t >= from && f.t <= from + dur * 0.85);
  if (span.length < 2) return { ok: true, reason: 'ok', onset };
  const cover = span.filter(match).length / span.length;
  // Sehr kurze Noten (Sechzehntel): Das Messfenster des Mikrofons (≈ 43 ms) verwischt Anfang und Ende,
  // deshalb unter 300 ms weniger Anteil verlangen (höchstens bis zur Hälfte).
  const need = L.cover * Math.min(1, Math.max(0.5, dur / 300));
  if (cover >= need) return { ok: true, reason: 'ok', onset };
  const voiced = span.filter((f) => f.midi != null);
  if (voiced.length >= span.length * need) {
    const dev = median(voiced.map((f) => nearOctave(f.midi, target.midi) - target.midi));
    if (!hitsTone(target.midi + dev, target.midi, cents, target.prevMidi)) {
      const off = { ok: false, reason: dev > 0 ? 'zu-hoch' : 'zu-tief', onset };
      if (Math.abs(dev) * 100 <= NEAR_CENTS) off.near = true;
      return off;
    }
  }
  return cover >= need * NEAR_COVER ? { ok: false, near: true, reason: 'zu-kurz', onset } : { ok: false, reason: 'zu-kurz', onset };
}

// Mitlaufende Bewertung („locker“): Um wie viel ms liegt das Kind gerade hinter dem Ball?
// offsets: bisherige Abstände Einsatz − Notenbeginn (ms, positiv = später), lag: bisheriger Wert.
// Neuer Wert = Median der letzten vier Abstände, die zum bisherigen Wert passen (Ausreißer über 400 ms
// zählen nicht – das ist ein falscher Einsatz, kein Hinterherhinken). Begrenzt auf 0 … 800 ms.
// Warum: Messdaten vom 03.12.2026 – Einsätze zuerst ≈ 260 ms spät, später 450–600 ms. Nach der Uhr nur
// 1 von 25 Einsätzen im Fenster, mitlaufend 22 von 25. So zählt, ob der Rhythmus in sich stimmt.
export const FOLLOW_MAX = 800;
export function followLag(offsets, lag) {
  const fit = offsets.filter((o) => Math.abs(o - lag) <= 400).slice(-4);
  if (!fit.length) return lag;
  return Math.max(0, Math.min(FOLLOW_MAX, median(fit)));
}

// Wie weit lag das Kind im Schnitt hinter dem Ball (ms, Median aller Einsätze)? null bei zu wenigen Einsätzen.
export function averageLag(offsets) {
  return offsets.length >= 4 ? Math.round(median(offsets)) : null;
}

// Einsätze finden (zum Einmessen): ein Ton beginnt, wenn ein erkannter Ton deutlich lauter ist als kurz davor
// (Lautstärkesprung) oder nach einer kurzen Stille kommt. Der Sprung funktioniert auch bei Hall im Zimmer,
// wo es zwischen zwei Tönen nie ganz still wird. Zeitpunkt = erster Messpunkt mit erkanntem Ton – genau der
// Moment, den auch die Bewertung als Einsatz sieht. frames: [{ t, rms, midi }], gate: Mindestlautstärke.
export function findOnsets(frames, gate, { rise = 2, lookMs = 250, gapMs = 60, holdMs = 400 } = {}) {
  const onsets = [];
  let lastVoiced = -Infinity;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const voiced = f.midi != null && f.rms >= gate;
    if (!voiced) continue;
    const recent = onsets.length && f.t - onsets[onsets.length - 1] < holdMs;
    let quietest = Infinity;
    for (let j = i - 1; j >= 0 && frames[j].t >= f.t - lookMs; j--) {
      if (frames[j].t <= f.t - 40) quietest = Math.min(quietest, frames[j].rms);
    }
    const jump = quietest < Infinity && f.rms >= quietest * rise;
    const afterGap = f.t - lastVoiced >= gapMs;
    if (!recent && (jump || afterGap)) onsets.push(f.t);
    lastVoiced = f.t;
  }
  return onsets;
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
