// Übe-Leiste und Blatt „Einstellen“ für Begleiten und Schlagzeug (seit 0.84.0, docs/plan-bedienung.md Schritt 4):
// gleicher Aufbau und gleiche Klassen wie die Übe-Seite der Lieder (viewSong in app.js, dort mit viel mehr Schaltern).

import { TEMPO_MIN, TEMPO_MAX, TEMPO_STEP, songTempo, saveSongTempo } from './settings.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let keepOpen = null;   // Rollstelle des Blatts, das nach einem Schalter offen bleiben soll

/** Schalter An/Aus; attr = weitere Attribute (z. B. data-set) */
export const switchHtml = (id, on, name, sub, { hide = false, attr = '' } = {}) => `<button class="sw${on ? ' on' : ''}" ${id ? `id="${id}" ` : ''}type="button" role="switch" aria-checked="${!!on}"${attr ? ` ${attr}` : ''}${hide ? ' hidden' : ''}><span><b>${name}</b><small>${sub}</small></span><i></i></button>`;
/** Große Auswahlfelder: options = [{ id, label, sub }], attr = Name des data-Attributs */
export const choiceHtml = (options, now, attr) => `<div class="opt-grid">${options.map((o) => `<button class="opt${o.id === now ? ' on' : ''}" type="button" data-${attr}="${esc(o.id)}" aria-pressed="${o.id === now}">${o.label}<small>${esc(o.sub)}</small></button>`).join('')}</div>`;

/** back = [href, Text]; how = Unterzeile (was die Bewertung ändert, muss dort stehen); tools, sheet = HTML */
export function practiceHtml({ back, title, how, tools = '', sheet = '', tempo }) {
  return `<div class="song-top" id="song-top">
      <div class="song-head"><a class="back" href="${back[0]}" aria-label="Zurück">‹ ${esc(back[1])}</a>
        <div><h1 class="bar-title">${esc(title)}</h1><p class="song-how">${esc(how)}</p></div></div>
      <div class="song-tools">
        <button class="play" id="play" type="button">▶ Los</button>
        <div class="stepper" role="group" aria-label="Tempo">
          <button id="slower" type="button" aria-label="Langsamer">−</button>
          <span class="stepper-val" id="tempo-label" aria-live="polite"></span>
          <button id="faster" type="button" aria-label="Schneller">+</button></div>
        <button class="demo" id="demo" type="button">🔊 Vorspielen</button>
        ${tools}
        <button class="chip opts-btn" id="opts-open" type="button" aria-haspopup="dialog">Einstellen</button>
      </div>
      <div class="metro" id="metro" hidden></div>
      <p class="note-msg" id="msg" hidden></p>
    </div>
    <div class="opts-dim" id="opts-dim" hidden></div>
    <section class="opts" id="opts" role="dialog" aria-label="Einstellen" hidden>
      <div class="opts-head"><h2>Einstellen</h2><button class="chip" id="opts-close" type="button">Fertig</button></div>
      ${sheet}
      <h3>Tempo</h3>
      <div class="opts-tempo"><input id="tempo" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}" step="${TEMPO_STEP}" value="${tempo}" aria-label="Tempo"><span id="tempo-long"></span></div>
    </section>`;
}

/** Leiste und Blatt verdrahten → { tempo(), setBusy(an), again(neu aufbauen), close() } */
export function wirePractice(root, { pid, id, idle, reroute }) {
  const $ = (s) => root.querySelector(s), range = $('#tempo'), opts = $('#opts');
  const show = (save) => {
    const v = Number(range.value);
    if (save) saveSongTempo(pid, id, v);   // nur Verstellen merkt sich das Tempo
    $('#tempo-label').innerHTML = `<b>${v} %</b><small>Tempo</small>`;
    $('#tempo-long').innerHTML = `<b>${v} %</b>${v === TEMPO_MAX ? ' · Zieltempo' : ''}`;
    $('#slower').disabled = v <= TEMPO_MIN; $('#faster').disabled = v >= TEMPO_MAX;
  };
  const step = (k) => { range.value = String(Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Number(range.value) + k * TEMPO_STEP))); show(true); };
  show(false);
  range.addEventListener('input', () => show(true));
  $('#slower').addEventListener('click', () => step(-1));
  $('#faster').addEventListener('click', () => step(1));
  const sheet = (on, focus = true) => {
    if (opts.hidden === !on) return;
    opts.hidden = !on; $('#opts-dim').hidden = !on;
    if (focus) $(on ? '#opts-close' : '#opts-open').focus({ preventScroll: true });
  };
  $('#opts-open').addEventListener('click', () => { if (idle()) sheet(true); });
  $('#opts-close').addEventListener('click', () => sheet(false));
  $('#opts-dim').addEventListener('click', () => sheet(false));
  const onKey = (e) => { if (e.key === 'Escape') sheet(false); };
  document.addEventListener('keydown', onKey);
  if (keepOpen) { sheet(true, false); opts.scrollTop = keepOpen.y; keepOpen = null; }
  const setBusy = (on) => { document.body.classList.toggle('nf-playing', on); if (on) sheet(false, false); };
  return {
    tempo: () => Number(range.value),
    setBusy,
    again() { keepOpen = { y: opts.scrollTop }; reroute(); },
    close() { document.removeEventListener('keydown', onKey); setBusy(false); },
  };
}
