// Stücke im Lernpfad (seit 0.81.0): Jedes Stück bekommt eine Stufe. Kommen Töne darin vor, die kein Teil des Lernpfads sind
// (z. B. gis beim Bergkönig), gehört es zur letzten Stufe, und die Karte nennt die neuen Töne mit Griff.

import { inst, instShift, germanFingers } from './settings.js';
import { showAbc } from './concert.js';
import { STAGES, MAX_STAGE, stageConfig, midiOf, isCello, isGuitar, celloPitchStage, guitarPitchStage } from './exercises.js';
import { spellNote, fingering, gripPhrase } from './notehelp.js';

// Welche Töne (intern, wie die Bewertung rechnet) kennt man am Ende des Lernpfads?
function knowsPitch() {
  if (isCello()) return (m) => !!celloPitchStage(m);
  if (isGuitar()) return (m) => !!guitarPitchStage(m);
  const cfg = stageConfig(MAX_STAGE), set = new Set();
  for (let i = cfg.range[0]; i <= cfg.range[1]; i++) {
    if (!cfg.allowed || cfg.allowed.includes(i)) cfg.keys.forEach((k) => set.add(midiOf(i, k)));
  }
  return (m) => set.has(m) && (!cfg.okMidi || cfg.okMidi(m));
}
const cache = new Map();
/** Töne eines Stücks, die im Lernpfad nicht vorkommen: [{ name, grip }] vom tiefsten an (Name wie angezeigt) */
export function newTones(song) {
  const key = `${inst().name}|${instShift()}|${germanFingers()}|${STAGES[0].title}|${song.id}`;
  if (cache.has(key)) return cache.get(key);
  const found = new Map();
  try {
    const known = knowsPitch(), tune = window.ABCJS.parseOnly(showAbc(song.abc))[0];
    tune.setUpAudio({ chordsOff: true });
    tune.lines.forEach((l) => (l.staff || []).slice(0, 1).forEach((s) => s.voices[0].forEach((e) => {
      if (!e.midiPitches || !e.midiPitches.length || !e.pitches) return;
      const shown = e.midiPitches[0].pitch, m = shown - instShift();
      if (!known(m) && !found.has(m)) found.set(m, { m, name: spellNote(e.pitches[0].pitch, shown).name, grip: gripPhrase(fingering(m)) });
    })));
  } catch (e) { /* unlesbar → nichts zu nennen */ }
  const list = [...found.values()].sort((a, b) => a.m - b.m);
  cache.set(key, list);
  return list;
}
/** Platz im Lernpfad: st = berechnete Stufe oder null → { st, neu: Text für die Karte ('' = nichts Neues) } */
export function placeSong(song, st) {
  if (st) return { st, neu: '' };
  const t = newTones(song);
  if (!t.length) return { st: MAX_STAGE, neu: 'neuer Rhythmus' };
  // Lange Listen (z. B. tiefe zweite Stimmen beim Singen) nur zählen
  return { st: MAX_STAGE, neu: t.length > 3 ? `neu: ${t.length} Töne` : `neu: ${t.map((x) => x.name).join(', ')}` };
}
