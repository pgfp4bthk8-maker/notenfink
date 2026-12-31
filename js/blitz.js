// Noten-Blitz (seit 0.20.0): Notenlese-Spiel mit der Trompete. Eine Note erscheint, das Kind spielt sie,
// sobald der Ton stimmt, kommt die nächste. 20 Noten je Runde, die Zeit zählt (Nutzer-Entscheidung 05.12.2026).
// Hier stehen die Regeln ohne Oberfläche: Noten würfeln, Ton fangen, Sterne. Die Ansicht steht in js/blitz-view.js.

import { STAGES, MAX_STAGE, KEYS, stageConfig, midiOf, abcName, rngFrom, pickWeighted, withClef } from './exercises.js';
import { hitsTone, nearOctave } from './judge.js';
import { starsFor } from './store.js';
import { showAbc } from './concert.js';

export const BLITZ_NOTES = 20;
export const BLITZ_FAST_MS = 3000;   // dritter Stern: im Schnitt schneller als 3 s je Note
export const BLITZ_HELP_MS = 6000;   // so lange ohne Treffer → Griff-Hilfe einblenden (Note zählt dann nicht als Treffer)
export const HIT_FRAMES = 5;         // ≈ 80 ms derselbe richtige Ton
export const MISS_FRAMES = 9;        // ≈ 150 ms derselbe falsche Ton
export const blitzId = (stage) => `blitz-${stage}`;
export function blitzTitle(id) {
  const m = /^blitz-(\d+)$/.exec(id || '');
  return m ? `Noten-Blitz (Stufe ${m[1]})` : '';
}

const mod7 = (i) => ((i % 7) + 7) % 7;

// Alle Noten, die in Stufe n vorkommen dürfen: Stufen-Index i (0 = c') in einer bekannten Tonart
export function blitzPool(stage) {
  const cfg = stageConfig(stage);
  const pool = [];
  // Jagdhorn (seit 0.43.0): nur die Naturtöne der Stufe
  if (cfg.allowed) {
    cfg.allowed.forEach((i) => pool.push({ i, key: 'C', midi: midiOf(i, 'C'), affected: false }));
    return { cfg, pool };
  }
  cfg.keys.forEach((key) => {
    for (let i = cfg.range[0]; i <= cfg.range[1]; i++) {
      const affected = !!KEYS[key].acc[mod7(i)];
      if (cfg.okMidi && !cfg.okMidi(midiOf(i, key))) continue;   // Cello: nur schon bekannte Griffe
      // Ohne Vorzeichen klingt die Note in jeder Tonart gleich – die C-Dur-Fassung reicht dann
      if (key !== 'C' && !affected && cfg.keys.includes('C')) continue;
      pool.push({ i, key, midi: midiOf(i, key), affected });
    }
  });
  return { cfg, pool };
}

/**
 * Eine Runde würfeln (gleicher Startwert = gleiche Runde). opts.prefer: notierte MIDI-Töne, die öfter kommen
 * sollen (Problem-Töne). → [{ i, key, midi, abc }]
 */
export function makeBlitzRound(stage, seed, opts = {}) {
  stage = Math.max(1, Math.min(MAX_STAGE, stage));
  const { cfg, pool } = blitzPool(stage);
  const prefer = new Set(opts.prefer || []);
  const focusPitches = new Set(cfg.focus.pitches);
  const weight = (x) => (focusPitches.has(x.i) ? 3 : 1) * (cfg.focus.key && x.key === cfg.focus.key ? 1.5 : 1)
    * (x.affected ? 1.5 : 1) * (prefer.has(x.midi) ? 4 : 1);
  const want = focusPitches.size ? 4 : 0;   // das Neue der Stufe kommt mindestens so oft
  let best = null;
  for (let tries = 0; tries < 30; tries++) {
    const rng = rngFrom(seed + tries * 7919);
    const out = [];
    while (out.length < (opts.count || BLITZ_NOTES)) {
      const last = out[out.length - 1];
      const x = pickWeighted(rng, pool.filter((p) => !last || p.midi !== last.midi), weight);
      out.push({ i: x.i, key: x.key, midi: x.midi, abc: blitzAbc(x) });
    }
    best = out;
    if (out.filter((x) => focusPitches.has(x.i)).length >= Math.min(want, out.length)) break;
  }
  return best;
}

// Eine einzelne Note als ganze Note mit Tonart, ohne Taktart
export function blitzAbc(x) {
  return showAbc(withClef(`X:1\nM:none\nL:1/1\nK:${KEYS[x.key].abc}\n${abcName(x.i)}|]\n`));
}

export const stageTitle = (n) => (STAGES[n - 1] || {}).title || '';

/**
 * Ton fangen: bekommt jeden Messpunkt des Mikrofons und meldet { hit: true } oder einmal je falschem Ton
 * { hit: false, midi }. prev = vorige Note: klingt sie beim Erscheinen der neuen noch nach, zählt das nicht.
 */
// cents (seit 0.71.1): Tonhöhen-Toleranz; mindestens der richtige Halbton
export function createCatcher(target, prev, cents = 50) {
  let pitch = null, n = 0, start = 0, first = null, reported = false, peak = 0, dip = false;
  // Derselbe Ton wie eben (Warte-Modus, Tonwiederholung): erst nach einem neuen Einsatz zählen –
  // Pause, anderer Ton oder die Lautstärke sackt ab und steigt wieder (Zungenstoß)
  let armed = target !== prev;
  return function feed(f, gate) {
    if (first == null) first = f.t;
    const m = f.midi != null && f.rms >= gate
      ? (hitsTone(f.midi, target, Math.max(50, cents), prev) ? target : Math.round(nearOctave(f.midi, prev != null ? prev : target))) : null;
    if (m !== pitch) { pitch = m; n = 0; start = f.t; reported = false; peak = 0; dip = false; if (m !== target) armed = true; }
    if (m == null) return null;
    if (m === target && !armed) {
      peak = Math.max(peak, f.rms);
      if (f.rms < peak * 0.4) dip = true;
      else if (dip && f.rms > peak * 0.7) { armed = true; n = 0; start = f.t; }
      if (!armed) return null;
    }
    n++;
    if (m === target) return n >= HIT_FRAMES ? { hit: true, t: start } : null;
    if (reported || n < MISS_FRAMES) return null;
    if (m === prev && start < first + 200) return null;   // der alte Ton klingt noch
    reported = true;
    return { hit: false, midi: m };
  };
}

// Sterne wie bei den Liedern (50/75/90 % Treffer), der dritte nur, wenn es schnell genug ging
export function blitzStars(hits, total, avgMs) {
  return starsFor(hits, total, avgMs <= BLITZ_FAST_MS ? 100 : 90);
}
