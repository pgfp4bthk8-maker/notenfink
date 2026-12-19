// Aufnahme & Anhören (seit 0.25.0, CLAUDE.md: „nur die letzten je Übung, auf dem Gerät, in der Sicherung abwählbar“;
// aus der Marktrecherche 05.12.2026: Modacity/SmartMusic – sich selbst anhören, alt gegen neu vergleichen).
// Jeder Durchgang mit Mikrofon wird aufgenommen. Behalten werden je Übung die letzte und die beste Aufnahme.
// Abspielen nur, wenn gerade nicht geübt wird (Regel 2) – mit dem Abspielknopf des Browsers.

import { starNum } from './stars.js';
import { saveRecording, loadRecording, recKey, starsFor } from './store.js';
import { mountMixer, pauseMixers } from './mixdown.js';

const rank = (r) => [starsFor(r.ok || 0, r.total || 0, r.tempo || 0, !!r.help), r.total ? r.ok / r.total : 0, r.tempo || 0];
const better = (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return true; };

/** Aufnahme behalten: immer als 'letzte', als 'beste', wenn sie mindestens so gut ist. → true = neue beste */
export async function keepRecording(pid, song, got, info) {
  const entry = { blob: got.blob, mime: got.mime, at: new Date().toISOString(), ms: Math.round(info.ms || 0),
    ok: info.ok || 0, total: info.total || 0, tempo: info.tempo || 0, ...(info.help ? { help: true } : {}),
    ...(info.sync ? { sync: info.sync } : {}) };   // Gleichlauf mit der Begleitung (seit 0.61.0, darf fehlen)
  await saveRecording(recKey(pid, song, 'letzte'), entry);
  const best = await loadRecording(recKey(pid, song, 'beste'));
  if (best && !better(entry, best)) return false;
  await saveRecording(recKey(pid, song, 'beste'), entry);
  return true;
}

/** Aufnahme ohne Bewertung (seit 0.63.0: Duett „Zu zweit“ oder „Mit der App“ ohne Kopfhörer) – nur als 'letzte' */
export async function keepPlainRecording(pid, song, got, info) {
  await saveRecording(recKey(pid, song, 'letzte'), { blob: got.blob, mime: got.mime, at: new Date().toISOString(),
    ms: Math.round(info.ms || 0), ok: 0, total: 0, tempo: info.tempo || 0, ...(info.mode ? { mode: info.mode } : {}) });
}

const fmt = (iso) => { const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}. ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

/**
 * Die beiden Aufnahmen einer Übung in box zeigen (leer, wenn es keine gibt).
 * mixFor(entry) (seit 0.61.0): Angaben für den Abspieler mit Begleitung (js/mixdown.js) oder null = Abspieler des Browsers.
 * title (seit 0.63.0): eigene Überschrift, z. B. für die Zusammen-Aufnahme eines Duetts (nur 'letzte').
 * → Aufräum-Funktion (gibt die Objekt-URLs frei und hält die Wiedergabe an).
 */
// oldSong (seit 0.65.0): alte Id desselben Stücks (einstimmige Fassung) – ihre Aufnahmen erscheinen, solange es unter
// der neuen Id noch keine gibt.
export async function showRecordings(box, pid, song, mixFor, title, oldSong) {
  const urls = [], mixes = [];
  const load = (s) => Promise.all([loadRecording(recKey(pid, s, 'letzte')), loadRecording(recKey(pid, s, 'beste'))]);
  let [last, best] = await load(song);
  if (!last && !best && oldSong) [last, best] = await load(oldSong);
  const item = (r, label) => {
    if (!r || !(r.blob instanceof Blob)) return '';
    const url = URL.createObjectURL(r.blob);
    urls.push(url);
    const score = r.total ? ` · ${starNum(r.ok)} von ${r.total} richtig` : '';
    const mix = mixFor ? mixFor(r) : null;
    if (mix) mixes.push(mix);
    return `<div class="rec-item"><div class="rec-label"><b>${label}</b> <span class="muted">${fmt(r.at)} · ${r.tempo} %${score}</span></div>
      ${mix ? `<div class="rec-mix" data-mix-n="${mixes.length - 1}"></div>` : `<audio controls preload="metadata" src="${url}"></audio>`}</div>`;
  };
  const same = last && best && last.at === best.at;
  const html = title ? item(last, title)
    : item(last, same ? '🎧 Letzte und beste Aufnahme' : '🎧 Letzte Aufnahme') + (same ? '' : item(best, '⭐ Beste Aufnahme'));
  box.innerHTML = html ? `${html}<p class="muted small">${title ? 'Nur auf diesem Gerät. Mit „💾 Als Datei speichern“ kannst du sie verschicken.'
    : 'Nur auf diesem Gerät. Hör dir an, wie es klingt – und vergleiche mit der besten.'}</p>` : '';
  box.hidden = !html;
  const mounted = [...box.querySelectorAll('.rec-mix')].map((el) => mountMixer(el, mixes[Number(el.dataset.mixN)]));
  return () => {
    mounted.forEach((m) => m.destroy());
    box.querySelectorAll('audio').forEach((a) => { try { a.pause(); } catch (e) { /* egal */ } });
    urls.forEach((u) => URL.revokeObjectURL(u));
  };
}

// Alle Wiedergaben in el anhalten (vor dem Spielen: still, Regel 2)
export const pauseAll = (el) => {
  el.querySelectorAll('audio').forEach((a) => { try { a.pause(); } catch (e) { /* egal */ } });
  pauseMixers();
};
