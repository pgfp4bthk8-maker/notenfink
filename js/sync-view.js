// Abgleich zwischen zwei Geräten, Seite #/abgleich (seit 0.81.0, Plan docs/plan-abgleich.md). Die Datei ist eine normale Sicherung;
// hier wird sie aber mit dem Stand auf diesem Gerät zusammengeführt (js/merge.js), nichts wird ersetzt.

import { getState, readBackup, mergeBackup, exportBackup, backupFileName, storageProblem, markBackupDone } from './store.js';
import { mergeStates, matchProfile } from './merge.js';
import { instIcon } from './inst-icons.js';
import { choiceOf } from './settings.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** env: { download(name, text), canShare, onMerged() } → Aufräum-Funktion */
export function viewSync(root, env) {
  let gone = false, incoming = null, map = {};
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/einstellungen" aria-label="Zurück zu den Einstellungen">‹ Einstellungen</a>
      <h1 class="bar-title">Geräte abgleichen</h1>
    </header>
    <main class="settings">
      <section class="panel">
        <h2>So geht es</h2>
        <p>Ihr übt auf zwei Geräten, zum Beispiel auf dem iPad und am PC? Hier kommen Sterne, Übe-Zeiten und eigene Stücke zusammen. Nichts wird überschrieben:</p>
        <ol>
          <li><b>Auf dem ersten Gerät:</b> hier unten den Stand weitergeben – die Datei in iCloud Drive ablegen oder per AirDrop schicken.</li>
          <li><b>Auf dem zweiten Gerät:</b> diese Seite öffnen, „Datei auswählen“ und „Zusammenführen“ tippen.</li>
          <li><b>Zurück:</b> Damit beide gleich sind, vom zweiten Gerät noch einmal „Stand weitergeben“ und auf dem ersten einlesen.</li>
        </ol>
      </section>
      <section class="panel">
        <h2>📤 Stand weitergeben</h2>
        <p class="muted">Die Datei enthält alle Profile mit Namen, Sternen und Übe-Verlauf und deine eigenen Stücke, aber keine Aufnahmen. Gib sie nur an eigene Geräte weiter.</p>
        <div class="btn-row">
          ${env.canShare ? '<button class="btn" id="sy-share" type="button">📤 Teilen …</button>' : ''}
          <button class="btn" id="sy-save" type="button">💾 Als Datei speichern</button>
        </div>
        <p class="note-msg" id="sy-out" role="status" hidden></p>
      </section>
      <section class="panel">
        <h2>📥 Stand vom anderen Gerät holen</h2>
        <div class="btn-row">
          <label class="btn" for="sy-file">Datei auswählen …</label>
          <input id="sy-file" type="file" accept=".json,application/json" hidden>
        </div>
        <p class="note-msg" id="sy-in" role="status" hidden></p>
        <div id="sy-preview"></div>
      </section>
    </main>`;
  const $ = (s) => root.querySelector(s);
  const say = (sel, text) => { const el = $(sel); if (el) { el.textContent = text; el.hidden = !text; } };
  if (storageProblem()) {   // unlesbarer oder neuerer Stand: nichts anfassen
    root.querySelectorAll('.btn').forEach((b) => { b.hidden = true; });
    say('#sy-in', 'Der Speicher auf diesem Gerät lässt sich gerade nicht lesen. Bitte zuerst in den Einstellungen unter „Sicherung“ nachsehen.');
    return () => { gone = true; };
  }

  const save = (before = '') => {
    const name = backupFileName();
    env.download(name, exportBackup(null));
    markBackupDone();
    say('#sy-out', `${before}Gespeichert: ${name}. Das ist zugleich eine Sicherung.`);
  };
  $('#sy-save').addEventListener('click', () => save());
  if ($('#sy-share')) $('#sy-share').addEventListener('click', async () => {
    try {   // direkt im Fingertipp (Safari)
      await navigator.share({ files: [new File([exportBackup(null)], backupFileName(), { type: 'application/json' })] });
      markBackupDone();
      if (!gone) say('#sy-out', 'Weitergegeben.');
    } catch (e) { if (!gone && !(e && e.name === 'AbortError')) save('Teilen ging nicht. '); }
  });

  function preview() {
    const box = $('#sy-preview');
    if (!incoming) { box.innerHTML = ''; return; }
    const mine = getState().profiles;
    const { info } = mergeStates(getState(), incoming, map);
    const parts = [info.runs && count(info.runs, 'neuer Durchgang', 'neue Durchgänge'), info.results && count(info.results, 'besseres Ergebnis', 'bessere Ergebnisse'),
      info.pieces && count(info.pieces, 'neues oder neueres Stück', 'neue oder neuere Stücke'), info.profiles && count(info.profiles, 'neues Profil', 'neue Profile')].filter(Boolean);
    box.innerHTML = `<p><b>Wer ist wer?</b> Links das Kind in der Datei, rechts, wohin es auf diesem Gerät gehört.</p>
      ${incoming.profiles.map((p) => `<label class="im-field"><span>${instIcon(choiceOf(p), 32)} ${esc(p.name)}</span>
        <select data-p="${esc(p.id)}">${mine.map((x) => `<option value="${esc(x.id)}"${map[p.id] === x.id ? ' selected' : ''}>gehört zu „${esc(x.name)}“</option>`).join('')}
          <option value="neu"${map[p.id] === 'neu' ? ' selected' : ''}>als neues Profil anlegen</option>
          <option value="nicht"${map[p.id] === 'nicht' ? ' selected' : ''}>nicht übernehmen</option></select></label>`).join('')}
      <p class="info">${parts.length ? `Dazu kommen: ${parts.join(', ')}.` : 'Hier gibt es nichts Neues, dieses Gerät hat schon alles.'}</p>
      <div class="btn-row"><button class="play" id="sy-take" type="button">Zusammenführen</button>
      <button class="btn" id="sy-cancel" type="button">Abbrechen</button></div>
      <p class="muted small">Der jetzige Stand wird vorher beiseitegelegt. Zurückholen lässt er sich in den Einstellungen unter „Sicherung“.</p>`;
    box.querySelectorAll('[data-p]').forEach((s) => s.addEventListener('change', () => { map[s.dataset.p] = s.value; preview(); }));
    const twice = incoming.profiles.map((p) => map[p.id]).filter((x) => x !== 'neu' && x !== 'nicht');
    if (new Set(twice).size !== twice.length) {
      $('#sy-take').disabled = true;
      box.querySelector('.info').textContent = 'Zwei Kinder aus der Datei gehören gerade zum selben Profil. Bitte jedes nur einmal zuordnen.';
    }
    $('#sy-cancel').addEventListener('click', () => { incoming = null; preview(); });
    $('#sy-take').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      try { await mergeBackup(incoming, map); } catch (err) {
        if (!gone) { say('#sy-in', 'Zusammenführen hat nicht geklappt, es wurde nichts geändert.'); preview(); }
        return;
      }
      env.onMerged();
      if (gone) return;
      incoming = null;
      preview();
      say('#sy-in', `Fertig! ${parts.length ? `Dazugekommen: ${parts.join(', ')}.` : 'Es gab nichts Neues.'} Gib jetzt oben den Stand zurück an das andere Gerät, dann sind beide gleich.`);
    });
  }
  $('#sy-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    say('#sy-in', '');
    incoming = null;
    try {
      const text = await f.text();
      if (gone) return;
      incoming = readBackup(text).data;
      map = {};
      // Vorschlag: gleiche Kennung oder gleicher Name; jedes Profil hier nur einmal vergeben
      const used = new Set();
      incoming.profiles.forEach((p) => { const m = matchProfile(getState(), p); map[p.id] = m && !used.has(m) ? m : 'neu'; if (m) used.add(m); });
    } catch (err) { if (!gone) say('#sy-in', err.message || 'Die Datei lässt sich nicht lesen.'); }
    if (!gone) preview();
  });
  return () => { gone = true; };
}
