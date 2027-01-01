// Problem-Töne (seit 0.24.0, aus der Marktrecherche 05.12.2026: Auswertungen wie bei SmartMusic/TonalEnergy).
// Die App merkt sich je Profil, welche Töne oft rot werden (store.js: recordNotes, problemNotes), und baut daraus
// eine kleine Übung: jeden Ton lange halten, dann mit den Nachbartönen. Selbst geschrieben, keine Noten aus Büchern.

import { abcMidi, isNatural, isReed, isCello, isGuitar, isRecorder, isVoice, NATURAL, midiOf } from './exercises.js';
import { fingering, gripShort, usesSlide } from './notehelp.js';
import { rawNoteName } from './pitch.js';

// Was bei einem Grund hilft (kindgerecht, kurz). Posaune (seit 0.38.0): Zug statt Griff, siehe problemTip().
export const PROBLEM_TIPS = {
  'zu-hoch': 'Oft zu hoch: Lippen etwas lockerer lassen und den Griff prüfen.',
  'zu-tief': 'Oft zu tief: schneller blasen, Mundwinkel fest – und den Griff prüfen.',
  'zu-spaet': 'Oft zu spät: Griff schon vorher drücken und rechtzeitig einatmen.',
  'zu-frueh': 'Oft zu früh: auf den Ball schauen und bis zum Schlag warten.',
  'zu-kurz': 'Oft zu kurz: den Ton mit viel Luft bis zum Ende halten.',
  'nicht-gehoert': 'Oft nicht gehört: kräftiger spielen und den Ton gerade halten.',
  falsch: 'Im Noten-Blitz verwechselt: Notenname und Griff noch einmal anschauen.',
  hilfe: 'Im Noten-Blitz erst mit Hilfe gefunden: Notenname und Griff noch einmal anschauen.',
};

// Jagdhorn (seit 0.43.0): keine Griffe – falscher Ton heißt fast immer: der Nachbar-Naturton kam
const TIPS_NATUR = {
  'zu-hoch': 'Oft zu hoch: Lippen etwas lockerer lassen, langsamer blasen. Vorher kurz hören, wie der Ton klingen soll.',
  'zu-tief': 'Oft zu tief: schneller blasen, Mundwinkel fest. Vorher kurz hören, wie der Ton klingen soll.',
  'zu-spaet': 'Oft zu spät: rechtzeitig einatmen und den Ton im Kopf schon hören, bevor du anstößt.',
  falsch: 'Im Noten-Blitz verwechselt: Notenname noch einmal anschauen – welcher Naturton ist es?',
  hilfe: 'Im Noten-Blitz erst mit Hilfe gefunden: Notenname noch einmal anschauen – welcher Naturton ist es?',
};
const TIPS_ZUG = {
  'zu-hoch': 'Oft zu hoch: Lippen etwas lockerer lassen und prüfen, ob der Zug weit genug draußen ist.',
  'zu-tief': 'Oft zu tief: schneller blasen, Mundwinkel fest – und prüfen, ob der Zug zu weit draußen ist.',
  'zu-spaet': 'Oft zu spät: Zug schon vorher hinbewegen und rechtzeitig einatmen.',
  falsch: 'Im Noten-Blitz verwechselt: Notenname und Zug noch einmal anschauen.',
  hilfe: 'Im Noten-Blitz erst mit Hilfe gefunden: Notenname und Zug noch einmal anschauen.',
};
// Cello (seit 0.45.0): Finger und Bogen statt Lippen und Luft
const TIPS_CELLO = {
  'zu-hoch': 'Oft zu hoch: den Finger ein kleines Stück weiter nach oben (Richtung Schnecke) setzen und genau hinhören.',
  'zu-tief': 'Oft zu tief: den Finger ein kleines Stück weiter nach unten (Richtung Steg) setzen und genau hinhören.',
  'zu-spaet': 'Oft zu spät: den Finger schon vorher aufsetzen und Bogen oder Zupffinger bereithalten.',
  'zu-kurz': 'Oft zu kurz: den Bogen bis zum Ende der Note weiterziehen.',
  'nicht-gehoert': 'Oft nicht gehört: kräftiger zupfen oder mehr Gewicht auf den Bogen – und das iPad nah ans Cello stellen.',
  falsch: 'Im Noten-Blitz verwechselt: Notenname, Saite und Finger noch einmal anschauen.',
  hilfe: 'Im Noten-Blitz erst mit Hilfe gefunden: Notenname, Saite und Finger noch einmal anschauen.',
};
// Gitarre (seit 0.87.0, vorher standen hier die Bläser-Tipps)
const TIPS_GITARRE = {
  'zu-hoch': 'Oft zu hoch: den Bund noch einmal abzählen und die Saite nicht zur Seite ziehen. Sind alle Töne zu hoch, die Gitarre neu stimmen.',
  'zu-tief': 'Oft zu tief: den Bund noch einmal abzählen und den Finger kurz hinter das Bundstäbchen setzen. Sind alle Töne zu tief, die Gitarre neu stimmen.',
  'zu-spaet': 'Oft zu spät: den Finger der linken Hand schon vorher bereithalten und genau mit dem Ball anschlagen.',
  'zu-kurz': 'Oft zu kurz: den Finger liegen lassen, bis die Note vorbei ist.',
  'nicht-gehoert': 'Oft nicht gehört: kräftiger anschlagen, den Finger fest aufsetzen und das iPad näher an die Gitarre stellen.',
  falsch: 'Im Noten-Blitz verwechselt: Notenname, Saite und Bund noch einmal anschauen.',
  hilfe: 'Im Noten-Blitz erst mit Hilfe gefunden: Notenname, Saite und Bund noch einmal anschauen.',
};
// Blockflöte (seit 0.71.0)
const TIPS_FLOETE = {
  'zu-hoch': 'Oft zu hoch: sanfter pusten und prüfen, ob alle Löcher ganz dicht zu sind.',
  'zu-tief': 'Oft zu tief: etwas schneller pusten und den Griff prüfen. Bei hohen Tönen das Daumenloch nur einen kleinen Spalt öffnen.',
  'zu-spaet': 'Oft zu spät: Finger schon vorher bereithalten und rechtzeitig einatmen.',
  'zu-kurz': 'Oft zu kurz: gleichmäßig bis zum Ende der Note weiterpusten.',
  'nicht-gehoert': 'Oft nicht gehört: ruhig und gleichmäßig pusten und prüfen, ob alle Löcher ganz dicht zu sind.',
};
// Holzbläser mit Klappen und Klarinette (seit 0.96.0, vorher standen bei der Klarinette die Blechbläser-Tipps)
const TIPS_HOLZ = {
  'zu-hoch': 'Oft zu hoch: den Mund etwas lockerer lassen und den Griff prüfen.',
  'zu-tief': 'Oft zu tief: schneller blasen und den Griff prüfen. Sind alle Klappen und Löcher ganz zu?',
  'zu-spaet': 'Oft zu spät: Finger schon vorher bereithalten und rechtzeitig einatmen.',
};
// Gesang (seit 0.81.0)
const TIPS_STIMME = {
  'zu-hoch': 'Oft zu hoch: Hör dir den Ton vorher an (Note antippen) und summe ihn erst leise nach.',
  'zu-tief': 'Oft zu tief: aufrecht stehen, Mund weiter auf und beim Singen an einen höheren Ton denken.',
  'zu-spaet': 'Oft zu spät: rechtzeitig einatmen und den Ton im Kopf schon hören, bevor er dran ist.',
  'zu-kurz': 'Oft zu kurz: tief einatmen und den Ton bis zum Ende halten.',
  'nicht-gehoert': 'Oft nicht gehört: etwas lauter singen, auf „nu“ oder „la“ – und näher ans Mikrofon gehen.',
  falsch: 'Im Noten-Blitz verwechselt: Note antippen, anhören und noch einmal nachsingen.',
  hilfe: 'Im Noten-Blitz erst mit Hilfe gefunden: Notenname noch einmal anschauen.',
};
export const problemTip = (reason) => (isVoice() && TIPS_STIMME[reason]) || (isRecorder() && TIPS_FLOETE[reason]) || (isCello() && TIPS_CELLO[reason]) || (isGuitar() && TIPS_GITARRE[reason]) || (isReed() && TIPS_HOLZ[reason]) || (isNatural() && TIPS_NATUR[reason]) || (usesSlide() && TIPS_ZUG[reason]) || PROBLEM_TIPS[reason] || '';

export const problemId = (midis) => `pt-${midis.join('-')}`;
export function parseProblemId(id) {
  const m = /^pt-(\d+(?:-\d+)*)$/.exec(id || '');
  if (!m) return null;
  const list = m[1].split('-').map(Number).filter((x) => x >= 36 && x <= 86);   // ab 0.45.0 auch Cello-Töne (ab C), seit 0.71.0 Blockflöte bis d'''
  return list.length ? list.slice(0, 6) : null;
}
export const problemTitle = (id) => (parseProblemId(id) ? 'Problem-Töne üben' : '');

// Nachbarton mit Griff: zwei Halbtöne weg, sonst einer
function neighbor(m, dir) {
  if (isNatural()) {   // Jagdhorn: der nächste Naturton darüber bzw. darunter
    const nat = NATURAL.map((i) => midiOf(i, 'C'));
    const k = nat.indexOf(m);
    return k >= 0 && nat[k + dir] != null ? nat[k + dir] : m;
  }
  if (isVoice()) return m + dir * 2;
  for (const d of [2, 1]) if (fingering(m + dir * d)) return m + dir * d;
  return m;
}

// Takt in K:C mit eigenen Vorzeichen. Ein Vorzeichen gilt bis zum Taktstrich (gleicher Ton, gleiche Oktave):
// nur schreiben, wenn es sich ändert – zurück zum Stammton mit ♮ (=)
function barAbc(midis, len) {
  const cur = {};
  return midis.map((m) => {
    const a = abcMidi(m);
    const acc = /^[\^_]/.test(a) ? a[0] : '';
    const note = acc ? a.slice(1) : a;
    const was = cur[note] || '';
    cur[note] = acc;
    return `${acc !== was ? (acc || '=') : ''}${note}${len}`;
  }).join(' ');
}

/** Lied-Objekt für die Übe-Ansicht: je Ton ein langer Ton (mit Griff darüber) und ein Takt mit Nachbartönen. */
export function problemSong(id) {
  const midis = parseProblemId(id);
  if (!midis) return null;
  const bars = [];
  midis.forEach((m) => {
    const g = fingering(m);
    bars.push(`${g && gripShort(g) ? `"^${gripShort(g)}"` : ''}${barAbc([m], 4)}`);
    bars.push(barAbc([neighbor(m, -1), m, neighbor(m, 1), m], ''));
  });
  const lines = [];
  for (let i = 0; i < bars.length; i += 4) lines.push(bars.slice(i, i + 4).join(' | '));
  const lo = Math.min(...midis.map((m) => neighbor(m, -1))), hi = Math.max(...midis.map((m) => neighbor(m, 1)));
  return {
    id, title: 'Problem-Töne üben', group: 'uebung', qpm: 72, key: 'C-Dur (Vorzeichen stehen an den Noten)', signs: 'an den Noten',
    range: `${rawNoteName(lo)} – ${rawNoteName(hi)}`, source: 'Übung von Notenfink aus deinen schwierigen Tönen', check: false,
    abc: `X:1\nM:4/4\nL:1/4\nK:C\n${lines.join(' |\n')} |]\n`,
    problem: midis,
  };
}
