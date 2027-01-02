// Seite #/import (seit 0.81.0; MIDI, Guitar Pro und TAB seit 0.103.0): Datei auswählen oder TAB einfügen → Stimme wählen → ansehen → als eigenes Stück übernehmen.
// Umwandlung in js/musicxml.js. Die Datei wird nur auf dem Gerät gelesen, das Stück bleibt in „Meine Stücke“.

import { openScore, listVoices, readVoice, adaptPiece } from './musicxml.js';
import { readTab, scoreDoc } from './score-import.js';
import { putWords } from './lyrics.js';
import { pieceAbc, isBar, keyById, keyRange, trebleKind } from './pieces.js';
import { cleanPiece, addShared } from './share.js';
import { rawNoteName } from './pitch.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * env: { clef: 'treble' | 'bass' (so liest das Instrument eigene Stücke), transpose (notiert → klingend, Bassschlüssel 0),
 *        dative („deiner Trompete“), mutate }
 */
export function viewImport(root, env) {
  let doc = null, voices = [], at = 0, asFile = false, result = null, gone = false, tab = '', tabMeter = '4/4';
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Noten importieren</h1>
    </header>
    <main class="settings">
      <section class="panel">
        <h2>🎼 Datei öffnen</h2>
        <p class="muted">Leg die Datei in „Dateien“ ab und wähle sie hier aus.</p>
        <ul class="muted im-kinds">
          <li><b>MusicXML</b> aus Notenprogrammen wie MuseScore oder Sibelius (.musicxml, .xml, .mxl). Am genauesten.</li>
          <li><b>MIDI</b> (.mid). Die Notenlängen werden gerundet.</li>
          <li><b>Guitar Pro</b> (.gp, .gpx, .gp5, .gp4, .gp3).</li>
        </ul>
        <p class="muted">Fotos und PDFs gehen nicht.</p>
        <div class="btn-row"><label class="btn" for="im-file">Datei auswählen …</label><input id="im-file" type="file" hidden></div>
        <p class="note-msg" id="im-msg" role="status" hidden></p>
        <p class="muted small">Die Noten bleiben nur auf diesem Gerät. Importiere nur Dateien, die du benutzen darfst: selbst geschriebene,
          gemeinfreie oder solche, für die du die Erlaubnis hast.</p>
      </section>
      <section class="panel">
        <h2>🎸 TAB einfügen</h2>
        <p class="muted">Gitarren- oder Bass-Tabulatur als Text: Zeilen mit Strichen und Bundzahlen. Notenlängen stehen in einer TAB nicht, Notenfink schätzt sie aus den Abständen.</p>
        <textarea id="im-tab" class="im-tab" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="TAB als Text" placeholder="e|-----------------|&#10;H|-1---1-3---1-----|&#10;G|-----------------|&#10;D|-----------------|&#10;A|-----------------|&#10;E|-----------------|"></textarea>
        <div class="btn-row"><button class="btn" id="im-tab-go" type="button">TAB lesen</button></div>
        <p class="note-msg" id="im-tab-msg" role="status" hidden></p>
      </section>
      <section class="panel" id="im-box" hidden></section>
    </main>`;
  const $ = (s) => root.querySelector(s);
  const say = (t) => { $('#im-msg').textContent = t; $('#im-msg').hidden = !t; };

  function draw() {
    const box = $('#im-box');
    if (!doc) { box.hidden = true; box.innerHTML = ''; return; }
    const horn = !!trebleKind(env.clef);   // Waldhorn (seit 0.88.0): Violinschlüssel in F, als eigenes Stück gekennzeichnet
    let read = null, error = '';
    try { read = readVoice(doc, voices[at]); } catch (e) { error = e.message || 'Diese Stimme lässt sich nicht lesen.'; }
    const adapted = read && adaptPiece(read.piece, read.transpose, { clef: horn ? 'treble' : env.clef, transpose: env.transpose });
    const wrongClef = read && (read.piece.clef === 'bass' ? 'bass' : 'treble') !== (horn ? 'treble' : env.clef);
    const choice = adapted && !adapted.same;
    const piece = !read ? null : choice && (!asFile || wrongClef) ? adapted.piece : read.piece;
    result = piece && cleanPiece(horn ? { ...piece, clef: env.clef } : piece);
    const warnings = read ? read.warnings.slice() : [];
    if (piece && adapted.off && piece === adapted.piece) warnings.push(`Die genau passende Tonart gibt es in Notenfink nicht. Das Stück klingt ${Math.abs(adapted.off) === 1 ? 'einen Halbton' : 'einen Ganzton'} ${adapted.off > 0 ? 'höher' : 'tiefer'} als das Original.`);
    if (read && !read.qpmFromFile) warnings.push('In der Datei steht kein Tempo. Eingestellt sind 80 Viertel pro Minute, das lässt sich im Editor ändern.');
    let info = '';
    if (result) {
      const ms = result.notes.filter((n) => !isBar(n) && n.m !== null).map((n) => n.m);
      const [lo, hi] = keyRange(result);
      const low = Math.min(...ms), high = Math.max(...ms);
      if (low < lo || high > hi) warnings.push(`Einige Töne liegen außerhalb der Klaviatur im Editor (${rawNoteName(lo)} bis ${rawNoteName(hi)}). Im Editor kannst du eine Kopie in anderer Lage anlegen.`);
      pieceAbc(result).bad.slice(0, 4).forEach((b) => warnings.push(b.text));
      info = `${keyById(result.key).name} · ${result.meter}-Takt · ♩ = ${result.qpm} · ${ms.length} Noten · ${rawNoteName(low)} – ${rawNoteName(high)}`;
    }
    box.hidden = false;
    box.innerHTML = `
      ${tab ? `<div class="im-field">Takt <div class="seg" id="im-meter">${['4/4', '3/4', '2/4', '6/8'].map((m) => `<button type="button" data-m="${m}" class="${m === tabMeter ? 'on' : ''}">${m}</button>`).join('')}</div></div>` : ''}
      ${voices.length > 1 ? `<label class="im-field">Welche Stimme? <select id="im-voice">${voices.map((v, i) => `<option value="${i}"${i === at ? ' selected' : ''}>${esc(v.name)} – ${v.notes} Noten</option>`).join('')}</select></label>` : ''}
      ${error ? `<p class="note-msg">${esc(error)}</p>` : ''}
      ${choice && !wrongClef ? `<div class="seg" id="im-how"><button type="button" data-file="0" class="${asFile ? '' : 'on'}">Für mein Instrument</button><button type="button" data-file="1" class="${asFile ? 'on' : ''}">Noten wie in der Datei</button></div>
        <p class="muted small">Die Stimme ist für ein Instrument mit anderer Stimmung geschrieben. „Für mein Instrument“ schreibt sie so um, dass sie auf ${esc(env.dative)} klingt wie das Original.
          „Noten wie in der Datei“ lässt die Noten stehen, dann klingt alles in einer anderen Tonart.</p>` : ''}
      ${choice && wrongClef ? '<p class="muted small">Die Stimme ist in einen Schlüssel umgeschrieben, den dein Instrument liest.</p>' : ''}
      ${result ? `<label class="im-field">Titel <input id="im-title" type="text" maxlength="60" value="${esc(result.title)}"></label>
        <p class="muted">${esc(info)}</p>
        ${warnings.length ? `<details class="im-warn" open><summary>Bitte beachten (${warnings.length})</summary><ul>${warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul></details>` : ''}
        <div class="sheet"><div id="im-notes"></div></div>
        <div class="btn-row"><button class="play" id="im-take" type="button">Übernehmen</button><button class="btn" id="im-cancel" type="button">Abbrechen</button></div>` : ''}`;
    const out = result && pieceAbc(result);
    if (result) window.ABCJS.renderAbc($('#im-notes'), putWords(out.abc, out.words), { responsive: 'resize', staffwidth: 740,
      wrap: { minSpacing: 1.5, maxSpacing: 2.4, preferredMeasuresPerLine: 4 }, format: { gchordfont: 'Helvetica 14 bold', vocalfont: 'Helvetica 13' } });
  }

  // TAB lesen (auch aus einer Textdatei); scroll = Ergebnis ins Bild holen
  function takeTab(text, out) {
    out.hidden = true; doc = null;
    try { doc = scoreDoc(readTab(text, tabMeter)); voices = listVoices(doc); tab = text; at = 0; asFile = false; } catch (e) { tab = ''; out.textContent = e.message || 'Diese Tabulatur lässt sich nicht lesen.'; out.hidden = false; }
    draw();
    if (doc) $('#im-box').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  $('#im-tab-go').addEventListener('click', () => { say(''); takeTab($('#im-tab').value, $('#im-tab-msg')); });

  $('#im-box').addEventListener('change', (e) => { if (e.target.id === 'im-voice') { at = Number(e.target.value); asFile = false; draw(); } });
  $('#im-box').addEventListener('click', async (e) => {
    const how = e.target.closest('#im-how button');
    if (how) { const t = $('#im-title').value; asFile = how.dataset.file === '1'; draw(); if ($('#im-title')) $('#im-title').value = t; return; }
    const met = e.target.closest('#im-meter button');
    if (met) { tabMeter = met.dataset.m; takeTab(tab, $('#im-tab-msg')); return; }
    if (e.target.id === 'im-cancel') { doc = null; tab = ''; draw(); say(''); return; }
    if (e.target.id !== 'im-take' || !result) return;
    e.target.disabled = true;
    const piece = cleanPiece({ ...result, title: $('#im-title').value });
    let made = null;
    try { await env.mutate((d) => { made = addShared(d, piece); }); } catch (err) { if (!gone) { say('Speichern hat nicht geklappt – es wurde nichts übernommen.'); e.target.disabled = false; } return; }
    if (!gone) location.hash = `#/stueck/${made.id}`;
  });
  $('#im-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    say(''); $('#im-tab-msg').hidden = true; doc = null; tab = ''; draw();
    try {
      const next = await openScore(await f.arrayBuffer());
      if (gone) return;
      if (next.tab) { takeTab(next.tab, $('#im-msg')); e.target.value = ''; return; }
      voices = listVoices(next);
      if (!voices.length) throw new Error('In dieser Datei stehen keine Noten mit Tonhöhe.');
      doc = next; at = 0; asFile = false;
    } catch (err) { if (!gone) say(err.message || 'Die Datei lässt sich nicht lesen.'); }
    e.target.value = '';
    if (!gone) draw();
  });
  return () => { gone = true; };
}
