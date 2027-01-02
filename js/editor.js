// Eingabe eigener Stücke (seit 0.9.0): Noten am iPad abtippen – Notenlänge wählen, Ton auf der Klaviatur antippen.
// Taktstriche, Haltebögen über den Taktstrich und Vorzeichen setzt die App selbst (js/pieces.js).
// Seit 0.12.0 kann man Taktstriche auch selbst tippen („|“) – dann prüft die App jeden Takt und markiert falsche rot.
// Seit 0.64.0: Ein angetippter Taktstrich bekommt eine Leiste für Wiederholungen, Klammern und Sprünge (wie im Heft).
// Seit 0.108.0 (docs/plan-noteneditor.md): Cursor zwischen den Noten, Markieren mit ◀ ▶, Bereiche, Kopieren, „Ab hier“, Kurztasten.
// Gespeichert wird automatisch (kurz nach jeder Änderung und beim Verlassen), nur auf diesem Gerät.

import { getState, mutate, updatePiece, deletePiece, addPiece } from './store.js';
import {
  PIECE_KEYS, METERS, DURATIONS, keyRange, keyById, pickupChoices, normalizePiece, pieceAbc, pieceTranspose, pieceSong, durName, isBar, BAR_KINDS, jumpProblems, DYN_LEVELS, hairpins, ARTS, artsOf, cleanLy,
  TREBLE_KINDS, trebleKind,
} from './pieces.js';
import { JUMPS } from './jumps.js';
import { STEPS as LOUD_STEPS, artIcon } from './signs.js';
import { putWords, wordShift, splitWords, joinWords, hyphenate } from './lyrics.js';
// Im Editor stehen die Namen so, wie geschrieben (rawNoteName): beim Euphonium-Profil verschiebt noteName() sonst
import { rawNoteName as noteName } from './pitch.js';
import { formatChord, chordFromInput, keyChords, sameChord, prefersFlats } from './chords.js';
import { loadSettings, saveSettings, inst } from './settings.js';
import { createTone } from './notehelp.js';
import { createFxAudio } from './fx-audio.js';
import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { transposePiece, targetKeys, suggestedKey, copyTitle } from './transpose.js';
import { noteFrom, tieChain, shiftNotes, lengthOf, changeLength, cutOut, putIn, takeOut, letterNote, sungNotes, readWords, writeWords, toggleArt } from './edit-ops.js';
import { measureMap, excerptAbc, excerptWords } from './loop.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BLACK = new Set([1, 3, 6, 8, 10]);
const NATURAL_MIDI = new Set([60, 67, 72, 76, 79]);   // Naturtöne des Jagdhorns (notiert)

let clip = null;   // zuletzt Kopiertes (Sitzung) – bleibt beim Wechsel in ein anderes Stück erhalten

// Leiste am Taktstrich (seit 0.64.0): Beschriftung der Knöpfe
const KIND_LABEL = { '|': '|', '|:': '‖:', ':|': ':‖', ':|:': ':‖:', '||': '‖', '|]': 'Schluss' };
const FLAGS = [
  { k: 'segno', label: 'Segno', title: 'Segno-Zeichen am Anfang des nächsten Takts – dorthin springt D.S.' },
  { k: 'coda', label: 'Coda ⊕', title: 'Coda (Schlussteil) beginnt im nächsten Takt' },
  { k: 'toCoda', label: 'zur Coda', title: 'Nach dem Sprung hier zur Coda springen' },
  { k: 'fine', label: 'Fine', title: 'Nach dem Sprung endet das Stück hier' },
];

function barOpsHtml(b) {
  const btn = (attr, on, label, title) => `<button type="button" ${attr}${on ? ' class="on"' : ''}${title ? ` title="${esc(title)}"` : ''}>${esc(label)}</button>`;
  return `
    <div class="ed-row"><span class="ed-lbl">Strich</span><div class="seg">${BAR_KINDS.map((k) => btn(`data-kind="${esc(k.kind)}"`, (b.kind || '|') === k.kind, KIND_LABEL[k.kind], k.name)).join('')}</div></div>
    <div class="ed-row"><span class="ed-lbl">Klammer danach</span><div class="seg">${[0, 1, 2].map((v) => btn(`data-volta="${v}"`, (b.volta || 0) === v, v ? `${v}.` : 'keine', v ? `Klammer ${v}. beginnt hinter diesem Strich` : '')).join('')}</div></div>
    <div class="ed-row"><span class="ed-lbl">Zeichen</span><div class="seg">${FLAGS.map((f) => btn(`data-flag="${f.k}"`, !!b[f.k], f.label, f.title)).join('')}</div></div>
    <div class="ed-row"><span class="ed-lbl">Sprung</span><div class="seg">${btn('data-jump=""', !b.jump, 'keiner')}${Object.keys(JUMPS).map((j) => btn(`data-jump="${j}"`, b.jump === j, JUMPS[j].text)).join('')}</div>
      ${b.jump ? `<button type="button" class="tool${b.withRep ? ' on' : ''}" id="ed-withrep" title="Nach dem Sprung die Wiederholungen nochmal spielen (sonst gleich die letzte Klammer)">mit Wiederholung</button>` : ''}</div>
    <p class="muted small">Die 2. Klammer reicht bis zum nächsten ‖, :‖ oder Schluss. Ein :‖ ohne ‖: davor wiederholt von vorn.</p>`;
}

const RENDER = {
  add_classes: true, responsive: 'resize', staffwidth: 560,
  paddingtop: 10, paddingbottom: 10, paddingleft: 10, paddingright: 10,
  wrap: { minSpacing: 1.6, maxSpacing: 2.6, preferredMeasuresPerLine: 4 },
  format: { gchordfont: 'Helvetica 15 bold', vocalfont: 'Helvetica 14' },
  selectTypes: false,   // Antippen erkennt der Editor selbst (seit 0.108.0), sonst färbt abcjs die Note dauerhaft
};

// Klaviatur von range[0] bis range[1]: weiße Tasten nebeneinander, schwarze darüber
// (Violinschlüssel notiert f – c''', Bassschlüssel seit 0.67.0 klingend C – g')
function keyboardHtml(range) {
  const KEY_RANGE = range;
  const whites = [];
  for (let m = KEY_RANGE[0]; m <= KEY_RANGE[1]; m++) if (!BLACK.has(m % 12)) whites.push(m);
  const w = 100 / whites.length;
  let html = whites.map((m) => {
    const name = noteName(m);
    const label = m % 12 === 0 ? name : name.replace(/['’,]/g, '');
    // Jagdhorn (seit 0.43.0): die Naturtöne c' g' c'' e'' g'' sind markiert
    const nat = inst().natural && KEY_RANGE[0] > 40 && NATURAL_MIDI.has(m) ? ' nat' : '';
    return `<button class="key white${m % 12 === 0 ? ' c' : ''}${nat}" data-m="${m}" type="button" aria-label="${esc(name)}"><span>${esc(label)}</span></button>`;
  }).join('');
  whites.forEach((m, i) => {
    if (m + 1 <= KEY_RANGE[1] && BLACK.has((m + 1) % 12)) {
      html += `<button class="key black" data-m="${m + 1}" type="button" aria-label="${esc(noteName(m + 1))}" style="left:${(i + 1) * w - w * 0.32}%;width:${w * 0.64}%"></button>`;
    }
  });
  return html;
}

// root: Behälter (#app), id: Stück-Id. Gibt eine Aufräum-Funktion zurück (speichert Ungespeichertes).
export function viewEditor(root, id) {
  const stored = getState().pieces.find((x) => x.id === id);
  if (!stored) { location.hash = '#/'; return () => {}; }
  const piece = normalizePiece(stored);
  const notation = loadSettings().notation;
  // Entweder ist etwas markiert (sel = Eintrag, mit anchor ein Bereich von anchor bis sel), oder der Cursor steht
  // vor dem Eintrag pos (sel = null). Im Bereich-Modus (ranging) erweitern Tipp und Pfeile den Bereich.
  let sel = null, anchor = null, ranging = false;
  let pos = piece.notes.length;
  let otherOpen = false;   // Feld zum Eintippen eines anderen Akkords (seit 0.104.0)
  let chordsOpen = false;  // Akkord-Knöpfe über der Klaviatur (seit 0.70.0)
  let dynOpen = false;     // Lautstärke-Knöpfe über der Klaviatur (seit 0.92.0)
  let artOpen = false;     // Artikulation über der Klaviatur (seit 0.109.0)
  let wordsOpen = false;   // Liedtext statt der Klaviatur (seit 0.109.0)
  let wordNote = null;     // Note, deren Silbe gerade im Textfeld bearbeitet wird
  let dur = 4, dotted = false, tri = false;   // tri: Triole (drei Noten in der Zeit von zwei)
  const history = [], future = [];   // Zurück und Wieder vor
  let saveTimer = null, dirty = false;
  const hadMore = !!piece.more;

  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Noten schreiben${piece.clef === 'bass' ? ' · Bassschlüssel' : trebleKind(piece.clef) ? ` · ${trebleKind(piece.clef).label}` : ''}</h1>
    </header>
    <main class="editor">
      <section class="panel ed-meta">
        <input id="ed-title" type="text" maxlength="60" value="${esc(piece.title)}" aria-label="Titel" placeholder="Titel">
        <label>Takt <select id="ed-meter">${METERS.map((m) => `<option${m === piece.meter ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
        <label>Tonart <select id="ed-key">${PIECE_KEYS.map((k) => `<option value="${k.id}"${k.id === piece.key ? ' selected' : ''}>${esc(k.name)} · ${esc(k.signs)}</option>`).join('')}</select></label>
        <label>Auftakt <select id="ed-pickup"></select></label>
        <label>Tempo ♩ = <input id="ed-qpm" type="number" min="30" max="200" step="1" value="${piece.qpm}" inputmode="numeric"></label>
        ${piece.clef === 'bass' && inst().id === 'cello' ? `<button class="chip${piece.pizz ? ' on' : ''}" id="ed-pizz" type="button" aria-pressed="${!!piece.pizz}" title="Gezupft (pizzicato): „pizz.“ über den Noten, die App bewertet nur Einsatz und Tonhöhe">✋ gezupft</button>` : ''}
      </section>
      <div class="ed-listen">
        <button class="demo" id="ed-hear" type="button">🔊 Anhören</button>
        <button class="chip" id="ed-sound" type="button" title="Beim Antippen einer Taste klingt der Ton kurz"></button>
      </div>
      <div class="metro" id="ed-metro" hidden></div>
      <div class="sheet ed-sheet"><div id="ed-notes"></div><div id="ed-playing" hidden></div></div>
      <div class="ed-pad">
        <p class="ed-status" id="ed-status"></p>
        <div class="ed-barops" id="ed-barops" hidden></div>
        <div class="ed-tools ed-nav" role="group" aria-label="Cursor und Markierung">
          <span class="ed-arrows"><button class="tool" id="ed-left" type="button" aria-label="Eine Note zurück" title="Eine Note zurück (Taste ←)">◀</button>
            <button class="tool" id="ed-right" type="button" aria-label="Eine Note weiter" title="Eine Note weiter (Taste →)">▶</button></span>
          <span class="ed-arrows"><button class="tool" id="ed-up" type="button" aria-label="Ton höher" title="Eine Stufe höher (Taste ↑)">▲</button>
            <button class="tool" id="ed-down" type="button" aria-label="Ton tiefer" title="Eine Stufe tiefer (Taste ↓)">▼</button></span>
          <button class="tool" id="ed-measure" type="button" title="Den ganzen Takt markieren, nochmal: den nächsten dazu">Takt</button>
          <button class="tool" id="ed-range" type="button" title="Mehrere Noten markieren: mit Tipp oder Pfeil erweitern">Bereich</button>
          <button class="tool" id="ed-copyr" type="button" title="Markierte Noten kopieren">Kopieren</button>
          <button class="tool" id="ed-paste" type="button" title="Kopierte Noten hier einfügen">Einfügen</button>
          <button class="tool" id="ed-from" type="button" title="Ab diesem Takt anhören, bei einem Bereich nur diese Takte">🔊 Ab hier</button>
        </div>
        <div class="ed-tools ed-selrow" id="ed-selrow" role="group" aria-label="Mit der Markierung" hidden>
          <button class="tool" id="ed-before" type="button" title="Cursor vor die Markierung setzen">Cursor davor</button>
          <button class="tool" id="ed-after" type="button" title="Cursor hinter die Markierung setzen">dahinter</button>
          <button class="tool" id="ed-again" type="button" title="Die markierten Noten gleich dahinter noch einmal">Nochmal</button>
          <button class="tool" id="ed-cut" type="button">Ausschneiden</button>
          <button class="tool" id="ed-octup" type="button" aria-label="Oktave höher">Oktave ▲</button>
          <button class="tool" id="ed-octdown" type="button" aria-label="Oktave tiefer">Oktave ▼</button>
        </div>
        <div class="ed-tools">
          <div class="seg" id="ed-dur">${DURATIONS.map((x) => `<button type="button" data-d="${x.d}">${x.name}</button>`).join('')}</div>
          <button class="tool" id="ed-dot" type="button" title="Punktiert: Note wird um die Hälfte länger">Punkt</button>
          <button class="tool" id="ed-tri" type="button" title="Triole: drei Noten in der Zeit von zwei">Triole ³</button>
          <button class="tool" id="ed-rest" type="button">Pause</button>
          <button class="tool" id="ed-tie" type="button" title="Bogen zur nächsten Note: gleicher Ton = Haltebogen, anderer Ton = Bindebogen">Bogen</button>
          <button class="tool" id="ed-enh" type="button" title="Schwarze Taste als ♯ oder ♭ schreiben">♯/♭</button>
          <button class="tool" id="ed-bar" type="button" title="Taktstrich wie im Heft – die App prüft dann, ob jeder Takt stimmt">Taktstrich |</button>
          <button class="tool" id="ed-barsel" type="button" title="Wiederholung, Klammer oder Sprung am Taktstrich nach der ausgewählten Note">‖ Zeichen am Taktstrich</button>
          <button class="tool" id="ed-chord" type="button" title="Akkord-Namen über die Note schreiben, zum Begleiten mit Klavier oder Gitarre">${inst().grip === 'gitarre' ? '🎸' : '🎹'} Akkord</button>
          <button class="tool" id="ed-loud" type="button" title="Lautstärke-Zeichen: leise, laut, lauter werden, leiser werden">Laut / leise <small><i class="dyn-sign">p f</i></small></button>
          <button class="tool" id="ed-art" type="button" title="Artikulation: Staccato, Akzent, Tenuto, Marcato, Fermate, Atemzeichen">Kurz / betont</button>
          <button class="tool" id="ed-words" type="button" title="Liedtext: eine Silbe unter jede Note">Liedtext</button>
          <span class="ed-arrows ed-right"><button class="tool" id="ed-del" type="button" aria-label="Löschen" title="Löschen">⌫</button>
            <button class="tool" id="ed-undo" type="button" aria-label="Zurück, letzte Änderung rückgängig" title="Rückgängig">↶</button>
            <button class="tool" id="ed-redo" type="button" aria-label="Wieder vor" title="Wieder vor">↷</button></span>
        </div>
        <div class="ed-chords" id="ed-chords" role="group" aria-label="Akkord" hidden></div>
        <div class="ed-chords ed-dyn" id="ed-dyn" role="group" aria-label="Lautstärke" hidden></div>
        <div class="ed-chords ed-arts" id="ed-arts" role="group" aria-label="Artikulation" hidden></div>
        <div class="ed-chords ed-wordbox" id="ed-wordbox" role="group" aria-label="Liedtext" hidden>
          <label class="ed-lbl" for="ed-wordin" id="ed-wordlbl"></label>
          <textarea id="ed-wordin" rows="2" maxlength="6000" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Al-le mei-ne Ent-chen"></textarea>
          <button class="tool" type="button" id="ed-hyph" title="Wörter ohne Striche in Silben zerlegen">Silben trennen</button>
          <button class="tool" type="button" id="ed-wordstart">Text beginnt hier</button>
          <button class="tool" type="button" id="ed-wordclear">Text löschen</button>
          <button class="tool" type="button" id="ed-wordundo">↶ Zurück</button>
          <button class="tool on" type="button" id="ed-wordok">Fertig</button>
          <p class="ed-dynhint" id="ed-wordinfo" role="status"></p>
          <p class="muted small ed-dynhint">Leerzeichen = nächstes Wort · <b>-</b> = nächste Silbe · <b>_</b> = Ton weiter halten · <b>*</b> = Note ohne Text</p>
        </div>
        <div class="keys" id="ed-keys">${keyboardHtml(keyRange(piece))}</div>
      </div>
      <div class="ed-foot">
        <a class="play" id="ed-play" href="#/lied/st-${esc(id)}">▶ Üben</a>
        <a class="btn" href="#/teilen?stueck=${esc(id)}">📤 Teilen …</a>
        <button class="btn" id="ed-copy" type="button" aria-expanded="false">📄 Kopie, andere Tonart …</button>
        <a class="btn" id="ed-print" href="#/noten/st-${esc(id)}">🖨 Drucken …</a>
        <button class="btn danger" id="ed-delete" type="button">Stück löschen …</button>
      </div>
      <section class="panel ed-copybox" id="ed-copybox" hidden></section>
      <p class="muted small ed-note">Wird automatisch gespeichert – nur auf diesem Gerät und in der Sicherung, nirgends sonst.
        Bitte Noten aus Heften nur abtippen, nicht fotografieren oder scannen.
        Wer am Ende jedes Takts „Taktstrich |“ tippt, bekommt jeden Takt geprüft: Falsche Takte werden rot.</p>
      <details class="panel ed-help"><summary>So geht es schneller</summary>
        <ul>
          <li><b>Cursor setzen:</b> zwischen zwei Noten tippen. Neue Noten kommen an den blauen Strich.</li>
          <li><b>Note ändern:</b> Note antippen, dann eine Taste der Klaviatur, eine Länge oder ▲ ▼.</li>
          <li><b>Takt wiederholen:</b> „Takt“, dann „Nochmal“. Oder „Kopieren“ und an einer anderen Stelle „Einfügen“, auch in einem anderen Stück.</li>
          <li><b>Mehrere Noten:</b> erste Note antippen, „Bereich“, letzte Note antippen.</li>
          <li><b>Liedtext:</b> „Liedtext“ antippen und schreiben. Oder den ganzen Text einfügen und „Silben trennen“ antippen.</li>
          <li><b>Mehrere Noten staccato:</b> Bereich markieren, „Kurz / betont“, Staccato.</li>
          <li><b>Akkorde:</b> Note antippen, dann „Akkord“.</li>
          <li><b>Wiederholung, Klammer, D.C., Fine, Coda:</b> Taktstrich antippen oder die Note davor und „‖ Zeichen am Taktstrich“.</li>
        </ul>
        <h3>Mit Tastatur</h3>
        <dl class="ed-keyhelp">${[['← →', 'Note für Note, mit Umschalt einen Bereich'], ['↑ ↓', 'eine Stufe höher oder tiefer, mit Strg eine Oktave'],
    [notation === 'en' ? 'A – G' : 'C – H', notation === 'en' ? 'Ton eingeben' : 'Ton eingeben (B ist b, H ist h)'], ['0', 'Pause'], ['1 2 4 8 6', 'Ganze, Halbe, Viertel, Achtel, Sechzehntel'], ['.  T  L  #', 'Punkt, Triole, Haltebogen, ♯/♭'],
    ['S  V  -', 'Staccato, Akzent, Tenuto'], ['Enter', 'Taktstrich'], ['M  R', 'Takt markieren, nochmal dahinter'], ['Leertaste', 'ab hier anhören, Stopp'], ['Esc', 'Markierung aufheben'], ['Pos1 Ende', 'an den Anfang, ans Ende'],
    ['Strg + C X V', 'kopieren, ausschneiden, einfügen'], ['Strg + Z Y', 'zurück, wieder vor']].map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl>
      </details>
    </main>`;

  const $ = (s) => root.querySelector(s);
  const notesEl = $('#ed-notes'), status = $('#ed-status');
  let map = [];
  let drawn = [], drawnKey = '';   // gezeichnete Noten und Taktstriche: [{ el, g, li (Zeile), i (Eintrag, -1 = Taktstrich der App), first }]
  let barMsg = '';           // einmaliger Hinweis, wenn etwas nicht geht

  const curDur = () => (dotted && dur > 1 && !tri ? dur * 1.5 : dur);
  // Länge und Triole auf eine Note übertragen
  const applyDur = (x) => { x.d = curDur(); if (tri && dur <= 8) x.tri = true; else delete x.tri; };
  // Markierung [erster, letzter Eintrag] oder null (Cursor)
  const span = () => (sel === null ? null : anchor === null ? [sel, sel] : [Math.min(sel, anchor), Math.max(sel, anchor)]);
  const isRange = () => anchor !== null && anchor !== sel;
  const caret = (i) => { sel = null; anchor = null; ranging = false; pos = Math.max(0, Math.min(piece.notes.length, i)); };
  const pick = (i, extend = ranging) => {
    if (extend && sel !== null && !selBar()) { if (anchor === null) anchor = sel; } else anchor = null;
    sel = i;
  };
  // Note, auf die Bogen, ♯/♭ und Akkord wirken: die markierte, sonst die vor dem Cursor (Taktstriche zählen nicht)
  const target = () => {
    if (sel !== null) return isBar(piece.notes[sel]) ? null : sel;
    const i = noteFrom(piece.notes, pos - 1, -1);
    return i < 0 ? null : i;
  };
  // Akkord anzeigen: eingestellte Schreibweise (H/B), ♭ oder ♯ passend zur Tonart
  const showChord = (ch) => formatChord(ch, 0, notation, prefersFlats(piece.key, 0));
  const selBar = () => sel !== null && isBar(piece.notes[sel]);
  const say = (txt) => { barMsg = txt; render(); };
  // Nummer einer Note ohne Taktstriche (für Anzeigen)
  const noteNo = (i) => piece.notes.slice(0, i + 1).filter((x) => !isBar(x)).length;

  function save() {
    dirty = false;
    clearTimeout(saveTimer); saveTimer = null;
    const data = { title: piece.title, meter: piece.meter, key: piece.key, qpm: piece.qpm, pickup: piece.pickup, notes: piece.notes,
      ...(piece.more || hadMore ? { more: piece.more || '' } : {}),
      ...(piece.clef === 'bass' ? { clef: 'bass', pizz: !!piece.pizz } : piece.clef ? { clef: piece.clef } : {}) };
    return mutate((d) => { updatePiece(d, id, JSON.parse(JSON.stringify(data))); }).catch(() => {
      status.innerHTML = '<b>Speichern hat nicht geklappt.</b> Bitte die App schließen und neu öffnen.';
    });
  }
  function changed() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 500);
    render();
  }
  // Jede Änderung läuft über edit(fn): merkt den Stand davor für „Zurück“, aber nur, wenn sich etwas geändert hat
  const content = () => JSON.stringify([piece.notes, piece.key, piece.meter, piece.pickup, piece.more || '']);
  const state = () => JSON.stringify({ notes: piece.notes, key: piece.key, meter: piece.meter, pickup: piece.pickup, more: piece.more || '', sel, anchor, pos });
  function edit(fn, { join = false } = {}) {   // join: gehört zur vorigen Änderung (Tippen im Textfeld = ein „Zurück“)
    const before = state(), was = content();
    fn();
    if (content() === was) { render(); return; }
    if (!join || !typing) history.push(before);
    typing = join;
    if (history.length > 200) history.shift();
    future.length = 0;
    changed();
    if (!join) reveal();
  }
  let typing = false;
  function load(txt) {
    const o = JSON.parse(txt);
    ['notes', 'key', 'meter', 'pickup', 'more'].forEach((k) => { piece[k] = o[k]; });
    typing = false;
    sel = o.sel; anchor = o.anchor; pos = o.pos; ranging = false;
    $('#ed-meter').value = piece.meter; $('#ed-key').value = piece.key;
    fillPickup();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(state());
    load(from.pop());
    changed();
    reveal();
  }

  function fillPickup() {
    $('#ed-pickup').innerHTML = pickupChoices(piece.meter).map((c) => `<option value="${c.d}"${c.d === piece.pickup ? ' selected' : ''}>${c.label}</option>`).join('');
  }

  function render() {
    stopHear();
    const out = pieceAbc(piece, { chordText: showChord });
    // Liedtext (seit 0.109.0): eigene Zeilen im ABC, deshalb rücken die Textstellen der Noten nach hinten
    if (out.words) {
      const abc = putWords(out.abc, out.words), to = wordShift(out.abc, abc);
      out.abc = abc;
      out.map = out.map.map((q) => q.map(to));
    }
    map = out.map;
    // Auch bei gleichem Text neu zeichnen, wenn die Einträge anders liegen (automatischer Taktstrich wird ein eigener)
    const look = JSON.stringify([out.abc, out.map, out.bad]);
    if (look !== drawnKey) { draw(out); drawnKey = look; }
    showMarks();
    // Knöpfe: Länge der markierten Noten, sonst die für die nächste Note
    const r = span(), marked = r ? piece.notes.slice(r[0], r[1] + 1).filter((x) => !isBar(x)).map(lengthOf) : [];
    const all = (f) => (marked.length ? marked.every(f) : null);
    const or = (x, y) => (x === null ? y : x);
    root.querySelectorAll('#ed-dur button').forEach((b) => { const d = Number(b.dataset.d); b.classList.toggle('on', or(all((l) => l.d === d), d === dur)); });
    $('#ed-dot').classList.toggle('on', or(all((l) => l.dotted), dotted));
    $('#ed-tri').classList.toggle('on', or(all((l) => l.tri), tri));
    const any = piece.notes.length > 0;
    $('#ed-range').classList.toggle('on', ranging);
    $('#ed-range').setAttribute('aria-pressed', String(ranging));
    $('#ed-selrow').hidden = !marked.length;
    $('#ed-copyr').disabled = !marked.length;
    $('#ed-paste').disabled = !clip;
    $('#ed-left').disabled = !any || (sel === null && noteFrom(piece.notes, pos - 1, -1) < 0);
    $('#ed-right').disabled = !any || (sel === null && pos >= piece.notes.length);
    ['#ed-range', '#ed-measure'].forEach((s) => { $(s).disabled = noteFrom(piece.notes, 0, 1) < 0; });
    $('#ed-del').disabled = sel === null && !pos;
    $('#ed-redo').disabled = !future.length;
    const t = target();
    $('#ed-tie').classList.toggle('on', t !== null && !!piece.notes[t].tie);
    $('#ed-bar').disabled = !canBar();
    $('#ed-barsel').disabled = t === null;
    ['#ed-up', '#ed-down'].forEach((s) => { $(s).disabled = t === null; });
    $('#ed-undo').disabled = !history.length;
    // Zeile unter den Noten
    const n = piece.notes.filter((x) => !isBar(x)).length;
    let txt;
    if (selBar()) {
      txt = `<b>Taktstrich ausgewählt.</b> Unten Wiederholung, Klammer oder Sprung wählen. ⌫ Löschen entfernt ihn.
        <button class="linkish" id="ed-end" type="button">Am Ende weiterschreiben</button>`;
    } else if (isRange()) {
      const a = barName(r[0]), b = barName(r[1]);
      txt = `<b>${marked.length} ${marked.length === 1 ? 'Note' : 'Noten'} markiert</b> (${a === b ? a : `${a} bis ${b}`}).
        ${ranging ? 'Antippen oder ◀ ▶ ändert das Ende des Bereichs.' : ''} <button class="linkish" id="ed-end" type="button">Am Ende weiterschreiben</button>`;
    } else if (sel !== null) {
      const x = piece.notes[sel];
      txt = `<b>Note ${noteNo(sel)} markiert</b> (${x.m === null ? 'Pause' : esc(noteName(x.m))}, ${esc(durName(x.d, x.tri))}, ${barName(sel)}${x.ch ? `, Akkord ${esc(showChord(x.ch))}` : ''}).
        ${ranging ? '<b>Bereich:</b> jetzt die letzte Note antippen oder mit ▶ weitergehen.' : 'Klaviatur und ▲ ▼ ändern den Ton, die Längen-Knöpfe die Länge.'}
        <button class="linkish" id="ed-end" type="button">Am Ende weiterschreiben</button>`;
    } else if (pos < piece.notes.length) {
      txt = `<b>Cursor ${pos ? `in ${barName(pos - 1)}` : 'am Anfang'}:</b> Neue Noten kommen an den blauen Strich.
        <button class="linkish" id="ed-end" type="button">Am Ende weiterschreiben</button>`;
    } else {
      txt = n ? `${n} ${n === 1 ? 'Note' : 'Noten'} · ${out.bars} ${out.bars === 1 ? 'Takt' : 'Takte'}` : 'Noch leer: Länge wählen, dann Töne auf der Klaviatur antippen.';
      if (out.open) txt += Number.isInteger(out.open) ? ` · im letzten Takt fehlen noch ${esc(fmtLen(out.open))}` : ' · der letzte Takt ist noch nicht voll';
      if (tri) txt += ' · <b>Triole an:</b> jeweils drei Noten antippen';
      if (out.manual && !out.bad.length && n) txt += ' · alle Takte stimmen ✓';
    }
    if (out.bad.length) {
      const shown = out.bad.slice(0, 3).map((b) => `<br><span class="ed-err">${esc(b.text)}</span>`).join('');
      txt += shown + (out.bad.length > 3 ? `<br><span class="ed-err">… und ${out.bad.length - 3} weitere rote Takte.</span>` : '');
    }
    jumpProblems(piece).forEach((t) => { txt += `<br><span class="ed-err">${esc(t)}</span>`; });
    if (barMsg) { txt += `<br><span class="ed-err">${esc(barMsg)}</span>`; barMsg = ''; }
    if (out.long.length) txt += `<br><b>Achtung:</b> ${esc(out.long.join(', '))} ${out.long.length === 1 ? 'ist' : 'sind'} zu lang – eine Triole geht über den Taktstrich.`;
    if (out.loose) txt += '<br><b>Achtung:</b> Eine Triole ist noch nicht vollständig (meist fehlen Noten, z. B. drei Achtel).';
    status.innerHTML = txt;
    const ops = $('#ed-barops');
    ops.hidden = !selBar();
    $('#ed-keys').hidden = selBar() || wordsOpen;   // Platz für die Leiste: Klaviatur aus, solange ein Taktstrich ausgewählt ist
    ops.innerHTML = selBar() ? barOpsHtml(piece.notes[sel]) : '';
    renderChords();
    renderDyn();
    renderArts();
    renderWords();
    const end = $('#ed-end');
    if (end) end.addEventListener('click', () => { caret(piece.notes.length); render(); reveal(); });
    const empty = !hasTones();
    ['#ed-play', '#ed-print'].forEach((s) => $(s).classList.toggle('disabled', empty));
    ['#ed-hear', '#ed-from', '#ed-copy'].forEach((s) => { $(s).disabled = empty; });
    if (!$('#ed-copybox').hidden) { if (empty) closeCopy(); else drawCopy(); }
  }
  const CHORD_EX = () => (notation === 'de' ? 'C, G7, Am, B (= B-Dur), F/A' : 'C, G7, Am, Bb, F/A');
  // Akkord-Knöpfe (seit 0.70.0): übliche Akkorde der Tonart, dazu andere, die im Stück schon vorkommen
  function renderChords() {
    const open = chordsOpen && !selBar();
    const box = $('#ed-chords'), b = $('#ed-chord');
    b.classList.toggle('on', open);
    b.setAttribute('aria-expanded', String(open));
    b.disabled = selBar();
    box.hidden = !open;
    if (!open) { box.innerHTML = ''; otherOpen = false; return; }
    const t = target();
    if (t === null) otherOpen = false;
    const x = t === null ? null : piece.notes[t];
    const list = keyChords(piece.key);
    piece.notes.forEach((n) => { if (n.ch && list.length < 15 && !list.some((c) => sameChord(c, n.ch))) list.push(n.ch); });
    const btn = (attr, label, on) => `<button class="tool${on ? ' on' : ''}" type="button" ${attr} aria-pressed="${on}"${x ? '' : ' disabled'}>${esc(label)}</button>`;
    box.innerHTML = `<span class="ed-lbl">${x ? `Akkord über Note ${noteNo(t)} (${x.m === null ? 'Pause' : esc(noteName(x.m))})` : 'Erst eine Note eingeben, dann den Akkord.'}</span>
      ${list.map((c) => btn(`data-ch="${esc(c)}"`, showChord(c), !!x && sameChord(c, x.ch))).join('')}
      ${btn('data-ch=""', 'Kein Akkord', !!x && !x.ch)}
      <button class="tool" type="button" id="ed-chord-other" aria-expanded="${otherOpen}"${x ? '' : ' disabled'}>Anderer …</button>
      ${otherOpen ? `<form class="ed-other" id="ed-other" novalidate>
        <input id="ed-other-in" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"
          value="${esc(x.ch ? showChord(x.ch) : '')}" placeholder="z. B. F/A" aria-label="Akkord eintippen" aria-describedby="ed-other-msg">
        <button class="tool" type="submit">OK</button>
        <span class="small" id="ed-other-msg" role="status">Wie im Heft, zum Beispiel ${CHORD_EX()}</span></form>` : ''}
      <span class="muted small ed-dynhint">Beim Üben siehst du die Akkorde, wenn unter „Einstellen“ der Schalter „Akkorde“ an ist.</span>`;
  }
  // Lautstärke-Zeichen (seit 0.92.0): stehen an der ausgewählten, sonst an der letzten Note; Pausen haben keine
  function renderDyn() {
    const open = dynOpen && !selBar();
    const box = $('#ed-dyn'), b = $('#ed-loud');
    b.classList.toggle('on', open);
    b.setAttribute('aria-expanded', String(open));
    b.disabled = selBar();
    box.hidden = !open;
    if (!open) { box.innerHTML = ''; return; }
    const t = target(), x = t === null ? null : piece.notes[t], ok = !!x && x.m !== null;
    const btn = (attr, label, on, title, off) => `<button class="tool${on ? ' on' : ''}" type="button" ${attr} aria-pressed="${!!on}" title="${esc(title)}"${ok && !off ? '' : ' disabled'}>${label}</button>`;
    const inside = ok && (x.hpEnd || hairpins(piece.notes).some((h) => h.from < t && h.to >= t));
    const lonely = ok && x.hp && !hairpins(piece.notes).some((h) => h.from === t);
    box.innerHTML = `<span class="ed-lbl">${ok ? `Lautstärke ab Note ${noteNo(t)} (${esc(noteName(x.m))})` : x ? 'An einer Pause steht kein Lautstärke-Zeichen. Tippe eine Note an.' : 'Erst eine Note eingeben, dann das Zeichen.'}</span>
      ${DYN_LEVELS.map((d) => { const s = LOUD_STEPS.find((q) => q.id === d); return btn(`data-dyn="${d}"`, `<i class="dyn-sign">${d}</i>`, ok && x.dyn === d, `${s.name}: ${s.say}`); }).join('')}
      ${btn('data-hp="&lt;"', '&lt; lauter werden', ok && x.hp === '<', 'Crescendo beginnt an dieser Note')}
      ${btn('data-hp="&gt;"', '&gt; leiser werden', ok && x.hp === '>', 'Decrescendo beginnt an dieser Note')}
      ${btn('data-hpend="1"', 'Gabel endet hier', ok && x.hpEnd, 'Letzte Note der Gabel', !inside)}
      <span class="muted small ed-dynhint">${lonely ? 'Die Gabel erscheint, sobald die nächste Note da ist.' : ok && x.dyn ? `<b>${x.dyn}</b> heißt ${esc(LOUD_STEPS.find((q) => q.id === x.dyn).say)}. Nochmal antippen nimmt es weg.` : 'Eine Gabel geht bis zum nächsten Zeichen oder bis „Gabel endet hier“.'}</span>`;
  }
  // Artikulation (seit 0.109.0): an der Markierung (auch ein Bereich), sonst an der Note vor dem Cursor
  const artSpan = () => { const t = target(); return isRange() ? span() : t === null ? null : [t, t]; };
  function renderArts() {
    const open = artOpen && !selBar(), box = $('#ed-arts'), b = $('#ed-art');
    b.classList.toggle('on', open);
    b.setAttribute('aria-expanded', String(open));
    b.disabled = selBar();
    box.hidden = !open;
    if (!open) { box.innerHTML = ''; return; }
    const r = artSpan(), list = r ? piece.notes.slice(r[0], r[1] + 1).filter((x) => !isBar(x) && x.m !== null) : [];
    const on = (id) => list.length > 0 && list.every((x) => artsOf(x).includes(id)), first = ARTS.find((a) => on(a.id));
    box.innerHTML = `<span class="ed-lbl">${list.length > 1 ? `Zeichen für ${list.length} markierte Noten` : list.length ? `Zeichen für Note ${noteNo(piece.notes.indexOf(list[0]))} (${esc(noteName(list[0].m))})` : r ? 'An einer Pause steht kein solches Zeichen. Tippe eine Note an.' : 'Erst eine Note eingeben, dann das Zeichen.'}</span>
      ${ARTS.map((a) => `<button class="tool${on(a.id) ? ' on' : ''}" type="button" data-art="${a.id}" aria-pressed="${on(a.id)}"${list.length ? '' : ' disabled'}>${artIcon(a.id)} ${a.name}</button>`).join('')}
      <span class="muted small ed-dynhint">${first ? `<b>${first.name}</b> heißt ${first.say}. Nochmal antippen nimmt es weg.` : 'Mit „Takt“ oder „Bereich“ bekommen mehrere Noten das Zeichen auf einmal.'}${on('fermata') ? ' Beim Üben wartet der Ball hier nicht.' : ''}</span>`;
  }
  // Liedtext (seit 0.109.0): ein Textfeld für das ganze Stück, die Silben stehen sofort unter den Noten.
  // Gespeichert wird je Note (ly) – so bleibt die Silbe bei ihrer Note, wenn davor etwas dazukommt. Was noch keine Note hat: piece.more
  let wordStart = 0;   // Note (Stelle in sungNotes), zu der die erste Silbe im Textfeld gehört; beim Tippen fest
  const field = $('#ed-wordin');
  const startOf = () => wordStart;
  const fullText = () => [joinWords(readWords(piece.notes).list), piece.more || ''].filter(Boolean).join(' ');
  function renderWords() {
    const open = wordsOpen && !selBar(), b = $('#ed-words');
    b.classList.toggle('on', open);
    b.setAttribute('aria-expanded', String(open));
    b.disabled = selBar();
    $('#ed-wordbox').hidden = !open;
    $('.ed-pad').classList.toggle('words-open', open);   // die Werkzeuge machen Platz, sonst bliebe über der Tastatur nichts von den Noten
    $('#ed-wordundo').disabled = !history.length;
    if (!open) { wordNote = null; return; }
    const at = sungNotes(piece.notes), r = readWords(piece.notes);
    if (!typing) wordStart = r.list.length ? r.start : Math.min(wordStart, Math.max(0, at.length - 1));
    const from = wordStart;
    if (document.activeElement !== field || !typing) { const t = fullText(); if (joinWords(splitWords(field.value)) !== t) field.value = t; }
    field.disabled = !at.length;
    const here = target() === null ? -1 : at.indexOf(target());
    $('#ed-wordlbl').textContent = !at.length ? 'Erst Noten eingeben, dann den Text.' : from < at.length ? `Liedtext ab Note ${noteNo(at[from])} (${noteName(piece.notes[at[from]].m)}, ${barName(at[from])})` : 'Liedtext';
    const move = $('#ed-wordstart');
    move.hidden = sel === null || here < 0 || here === from;
    if (!move.hidden) move.textContent = `Text beginnt bei Note ${noteNo(target())}`;
    const has = !!fullText();
    $('#ed-wordclear').disabled = !has;
    $('#ed-hyph').disabled = !has;
    const left = at.length - r.start - r.list.length, over = splitWords(piece.more || '').length;
    $('#ed-wordinfo').innerHTML = !has ? '' : over ? `<b>${over} ${over === 1 ? 'Silbe hat' : 'Silben haben'} noch keine Note.</b> Der Text bleibt gespeichert und wartet auf die nächsten Noten.`
      : left > 0 ? `Unter ${left === 1 ? 'der letzten Note' : `den letzten ${left} Noten`} steht noch kein Text.` : '✓ Jede Note hat ihre Silbe.';
  }
  // Silben aus dem Textfeld unter die Noten schreiben
  function takeWords(text, start, join) {
    const list = splitWords(text);
    edit(() => { const more = writeWords(piece.notes, start, list); while (more.length && !more[more.length - 1]) more.pop(); piece.more = joinWords(more); }, { join });
  }
  // Silbe an der Schreibmarke: ihre Note im Notenbild zeigen
  function markWord() {
    const before = wordNote, text = field.value.slice(0, field.selectionStart), n = splitWords(text).length - (/[\s-]$/.test(text) || !text ? 0 : 1);
    const at = sungNotes(piece.notes), i = at[startOf() + n];
    wordNote = document.activeElement === field && i !== undefined ? i : null;
    if (wordNote === before) return;
    showMarks();
    if (wordNote !== null) reveal();
  }
  // Angetippte Note: ihre Silbe im Textfeld markieren
  function findWord(i) {
    const k = sungNotes(piece.notes).indexOf(i) - startOf();
    if (k < 0) return;
    let n = -1;
    for (const m of field.value.matchAll(/[^\s\-_*]+-?|[_*]/g)) {
      if (splitWords(m[0]).length) n++;
      if (n === k) { field.focus({ preventScroll: true }); field.setSelectionRange(m.index, m.index + m[0].replace(/-$/, '').length); return; }
    }
  }
  // Taktstrich geht hinter einer Note, nie doppelt. Seit 0.64.0 auch ganz am Anfang (vor der ersten Note, für ‖:).
  function barPos() {
    if (sel !== null) return selBar() ? -1 : span()[1] + 1;   // hinter der Markierung
    return pos;                                                // am Cursor
  }
  function canBar() {
    const at = barPos();
    if (at === 0) return piece.notes.length > 0 && !isBar(piece.notes[0]);
    return at > 0 && !isBar(piece.notes[at - 1]) && !isBar(piece.notes[at]);
  }
  const fmtLen = (d) => (d % 4 === 0 ? `${d / 4} Viertel` : d % 2 === 0 ? `${d / 2} Achtel` : `${d} Sechzehntel`);

  // ---------- Taktstriche erreichen (seit 0.65.1, docs/plan-taktstrich-tippen.md) ----------
  // Am iPad traf der Finger fast immer die Note neben dem dünnen Strich. Deshalb: eigene Trefferfläche, Knopf
  // „‖ Zeichen am Taktstrich“, und automatisch gezeichnete Taktstriche werden beim Antippen zu eigenen.
  const BAR_TOUCH = 24;   // so weit (Bildschirm-Pixel) neben dem Strich zählt ein Tipp noch als Taktstrich
  function draw(out) {
    const visual = window.ABCJS.renderAbc(notesEl, out.abc, RENDER)[0];
    drawn = [];
    const seen = new Set();
    let li = -1;
    ((visual && visual.lines) || []).forEach((line) => {
      if (!line.staff || !line.staff[0]) return;
      li++;
      (line.staff[0].voices[0] || []).forEach((el) => {
        const g = el.abselem && el.abselem.elemset && el.abselem.elemset[0];
        if (!g || (el.el_type !== 'bar' && el.el_type !== 'note')) return;
        const c = el.startChar, bar = el.el_type === 'bar';
        // abcjs zählt den Leerraum vor einer Note mit; eine Note über den Taktstrich ist mehrmals gezeichnet
        const i = piece.notes.findIndex((x, k) => map[k] && isBar(x) === bar && (bar ? c >= map[k][0] && c <= map[k][1] : c < map[k][1] && el.endChar > map[k][0]));
        drawn.push({ el, g, li, i, bar, first: i < 0 || !seen.has(i) });
        seen.add(i);
      });
    });
    out.bad.forEach((b) => drawn.forEach((d) => { if (!d.bar && b.notes.includes(d.i)) d.g.classList.add('nf-barerr'); }));   // falsche Takte rot
  }
  const headOf = (d) => (!d.bar && d.g.querySelector('.abcjs-notehead')) || d.g;
  const SVG = 'http://www.w3.org/2000/svg';
  // Platz eines Zeichens im Notenbild ohne Texte (Akkord-Namen sind breit)
  function inkBox(d) {
    let l = Infinity, r = -Infinity;
    [...d.g.children].filter((e) => e.tagName !== 'text').forEach((e) => { const b = e.getBBox(); l = Math.min(l, b.x); r = Math.max(r, b.x + b.width); });
    if (l === Infinity) { const b = d.g.getBBox(); l = b.x; r = b.x + b.width; }
    return { l, r };
  }
  // Markierung blau mit hellem Band dahinter, Cursor als Strich
  function showMarks() {
    const svg = notesEl.querySelector('svg');
    if (!svg) return;
    svg.querySelectorAll('.nf-sel').forEach((g) => g.classList.remove('nf-sel'));
    svg.querySelectorAll('.ed-caret, .ed-band').forEach((g) => g.remove());
    if (notesEl.hidden) return;
    const staffs = svg.querySelectorAll('.abcjs-staff');
    const put = (cls, x, w, li, pad) => {
      const b = staffs[li] && staffs[li].getBBox();
      if (!b) return;
      const e = document.createElementNS(SVG, 'rect');
      Object.entries({ class: cls, x, y: b.y - pad, width: w, height: b.height + 2 * pad, rx: cls === 'ed-caret' ? 2 : 6 }).forEach(([k, v]) => e.setAttribute(k, v));
      if (cls === 'ed-band') svg.insertBefore(e, svg.firstChild); else svg.appendChild(e);
    };
    const r = wordNote !== null && wordsOpen && piece.notes[wordNote] ? [wordNote, wordNote] : span();
    if (r) {
      const list = drawn.filter((d) => d.i >= r[0] && d.i <= r[1]);
      list.forEach((d) => d.g.classList.add('nf-sel'));
      [...new Set(list.map((d) => d.li))].forEach((li) => {
        const on = list.filter((d) => d.li === li), a = inkBox(on[0]).l, b = inkBox(on[on.length - 1]).r;
        put('ed-band', a - 5, b - a + 10, li, 16);
      });
      return;
    }
    const k = drawn.map((d) => d.i).lastIndexOf(pos - 1), before = pos > 0 ? drawn[k] : null;
    if (before) {
      const a = inkBox(before).r, next = drawn[k + 1];
      put('ed-caret', (next && next.li === before.li ? Math.max(a + 2, Math.min(a + 9, (a + inkBox(next).l) / 2 - 1.5)) : a + 7), 3, before.li, 11);
    } else if (drawn.length && drawn[0].i >= 0) put('ed-caret', inkBox(drawn[0]).l - 9, 3, 0, 11);
    else {
      const head = svg.querySelector('.abcjs-time-signature') || svg.querySelector('.abcjs-clef');
      if (head) { const b = head.getBBox(); put('ed-caret', b.x + b.width + 12, 3, 0, 11); }
    }
  }
  // Nach Pfeil oder Eingabe: Cursor oder Markierung ins Bild holen (über die Leiste unten)
  function reveal() {
    const r = span(), word = wordsOpen && wordNote !== null, e = word || r ? (drawn.find((d) => d.i === (word ? wordNote : sel)) || {}).g : notesEl.querySelector('.ed-caret');
    if (!e || notesEl.hidden || (wordsOpen && !word && !r)) return;
    const b = e.getBoundingClientRect(), low = Math.min(window.innerHeight, $('.ed-pad').getBoundingClientRect().top);
    const high = vv ? Math.max(0, vv.offsetTop) : 0, foot = b.bottom + (word ? 34 : 0);   // unter der Note steht noch die Silbe
    if (b.top >= high + 8 && foot <= low - 8) return;
    window.scrollBy(0, (b.top + foot) / 2 - (low + high) / 2);
  }
  // Bildschirm-Tastatur am iPad (seit 0.109.0): Sie schiebt sich über die Seite, ohne sie kleiner zu machen.
  // Die feste Leiste mit dem Textfeld rückt deshalb um genau diese Höhe nach oben.
  const vv = window.visualViewport || null;
  const liftPad = () => {
    const pad = $('.ed-pad');
    if (!pad || !vv) return;
    const under = wordsOpen && vv.scale < 1.05 ? document.documentElement.clientHeight - vv.height - vv.offsetTop : 0;
    pad.style.bottom = under > 60 ? `${Math.round(under)}px` : '';
    if (under > 60 && wordNote !== null) reveal();
  };
  if (vv) vv.addEventListener('resize', liftPad);
  // Takt eines Eintrags (gezählt an den gezeichneten Strichen; ein Strich ganz am Anfang zählt nicht)
  function barNo(i) {
    let n = 0, notes = false;
    for (const d of drawn) {
      if (d.i === i) return n;
      if (!d.bar) notes = true; else if (notes) n++;
    }
    return n;
  }
  const barName = (i) => { const n = barNo(i) + (piece.pickup ? 0 : 1); return n ? `Takt ${n}` : 'Auftakt'; };
  // Was liegt unter dem Finger? { bar: Zeichen } | { note: Index } | { at: Cursor-Stelle } | null
  function hit(x, y) {
    const boxes = [...notesEl.querySelectorAll('.abcjs-staff')].map((s) => s.getBoundingClientRect());
    const away = (b) => Math.max(b.top - y, y - b.bottom, 0);
    const li = boxes.reduce((best, b, k) => (best < 0 || away(b) < away(boxes[best]) ? k : best), -1);
    if (li < 0 || away(boxes[li]) > 80) return null;
    const row = drawn.filter((d) => d.li === li).map((d) => { const b = headOf(d).getBoundingClientRect(); return { d, x: (b.left + b.right) / 2 }; });
    if (!row.length) return { at: 0 };
    const near = row.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)), dx = Math.abs(near.x - x);
    const k = row.indexOf(near), side = row[x < near.x ? k - 1 : k + 1];
    if (near.d.bar ? dx <= BAR_TOUCH : dx <= Math.max(14, Math.min(26, side ? Math.abs(side.x - near.x) * 0.33 : 26))) return near.d.bar ? { bar: near.d.el, x } : { note: near.d.i };
    // Lücke: Stelle hinter dem linken Nachbarn, am Zeilenanfang vor der ersten Note
    const from = drawn.indexOf(near.d) - (x < near.x ? 1 : 0);
    for (let j = from; j >= 0; j--) if (drawn[j].i >= 0) return { at: drawn[j].i + 1 };
    return { at: 0 };
  }
  const noteNear = (x, y) => {
    const list = drawn.filter((d) => !d.bar && d.i >= 0).map((d) => { const b = headOf(d).getBoundingClientRect(); return { i: d.i, q: Math.hypot((b.left + b.right) / 2 - x, ((b.top + b.bottom) / 2 - y) * 2) }; });
    return list.length ? list.reduce((a, b) => (b.q < a.q ? b : a)).i : null;
  };
  // Taktstrich an Textstelle c auswählen. Ist es ein automatisch gezeichneter, wird daraus ein eigener (wie „Taktstrich |“).
  function openBar(c) {
    const own = piece.notes.findIndex((x, i) => isBar(x) && map[i] && c >= map[i][0] && c <= map[i][1]);
    if (own >= 0) { if (sel === own) caret(own + 1); else { anchor = null; ranging = false; sel = own; } render(); return; }
    let j = -1;
    piece.notes.forEach((x, i) => { if (!isBar(x) && map[i] && map[i][0] < c) j = i; });
    if (j < 0) return;
    anchor = null; ranging = false;
    if (map[j][1] > c) {   // die Note geht über diesen Taktstrich (mit Haltebogen geteilt)
      sel = j;
      say('An diesem Taktstrich geht eine Note in den nächsten Takt – dort kann kein Zeichen stehen.');
      return;
    }
    if (isBar(piece.notes[j + 1])) { sel = j + 1; render(); return; }
    const badBefore = pieceAbc(piece).bad.length, before = state();
    const notes = piece.notes.slice();
    notes.splice(j + 1, 0, { bar: true });
    let at = j + 1;
    // Mit eigenen Taktstrichen prüft der Editor die Takte abschnittsweise. Ein kurzer Schlusstakt zusammen mit den
    // Takten davor gälte dann als falsch – deshalb auch den automatischen Strich davor zu einem eigenen machen.
    if (pieceAbc({ ...piece, notes }).bad.length > badBefore) {
      const prev = drawn.filter((d) => d.bar && d.el.startChar < c).map((d) => d.el).pop();
      let k = -1;
      if (prev) piece.notes.forEach((x, i) => { if (i <= j && !isBar(x) && map[i] && map[i][0] < prev.startChar) k = i; });
      if (k >= 0 && map[k][1] <= prev.startChar && !isBar(piece.notes[k + 1])) { notes.splice(k + 1, 0, { bar: true }); at += 1; }
      if (pieceAbc({ ...piece, notes }).bad.length > badBefore) {   // geht nicht ohne falschen Takt: nichts ändern, erklären
        load(before);
        caret(piece.notes.length);
        say(j === noteFrom(piece.notes, piece.notes.length - 1, -1)
          ? 'Der letzte Takt ist noch nicht voll – schreib ihn erst fertig, dann geht der Strich am Schluss.'
          : 'Diesen Taktstrich kann die App nicht festsetzen, ohne dass ein Takt falsch wird. Setz die Taktstriche davor mit „Taktstrich |“.');
        return;
      }
    }
    edit(() => { piece.notes = notes; sel = at; });
  }
  let down = null;   // nur ein Tipp zählt, kein Wischen zum Blättern
  notesEl.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, true);
  notesEl.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
    down = null;
    const extend = ranging || e.shiftKey;
    let h = hit(e.clientX, e.clientY);
    if (!h) return;
    if (extend) { const i = noteNear(e.clientX, e.clientY); if (i === null) return; h = { note: i }; }
    if (h.bar) { openBar(h.bar.startChar); return; }
    if (h.note !== undefined && h.note >= 0) {
      if (!extend && sel === h.note && !isRange()) caret(h.note + 1);   // nochmal antippen: Cursor dahinter
      else { pick(h.note, extend); playNote(h.note); }
    } else caret(h.at || 0);
    wordNote = null;
    render();
    if (wordsOpen && sel !== null && !selBar() && !isRange()) findWord(sel);
  }, true);

  // ---------- Hören (seit 0.73.0, Issue #48) ----------
  // Einzelton beim Antippen einer Taste (Geräte-Einstellung editorSound) und das ganze Stück mit „Anhören“.
  // Im Editor übt niemand und das Mikrofon ist aus – Regel 2 (still beim Spielen) ist nicht berührt.
  const hasTones = () => piece.notes.some((x) => !isBar(x) && x.m !== null);
  const tone = createTone(createFxAudio(() => loadSettings().editorSound, 1, 1500));   // Tasten klingen beim Aufsetzen des Fingers (seit 0.84.2)
  // Bassschlüssel-Stücke stehen klingend, Violinschlüssel-Stücke verschiebt das Instrument
  const playTone = (m) => {
    if (!loadSettings().editorSound) return;
    tone.play(m + pieceTranspose(piece)).catch(() => false);
  };
  const playNote = (i) => { const x = piece.notes[i]; if (x && !isBar(x) && x.m !== null) playTone(x.m); };
  function showSound() {
    const on = loadSettings().editorSound, b = $('#ed-sound');
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? '🎵 Tasten klingen' : '🎵 Tasten stumm';
  }
  $('#ed-sound').addEventListener('click', () => { saveSettings({ editorSound: !loadSettings().editorSound }); tone.stop(); showSound(); });
  let hear = null, hearMetro = null;   // Player zum Anhören (eigenes Notenbild mit Cursor statt der Vorschau)
  function stopHear() {
    if (hearMetro) { hearMetro(); hearMetro = null; }
    if (!hear) return;
    const h = hear;
    hear = null;
    h.destroy();
    $('#ed-playing').innerHTML = '';
    $('#ed-playing').hidden = true;
    notesEl.hidden = false;
    $('#ed-metro').hidden = true;
    hearText('stop');
    showMarks();
  }
  function hearText(s) {
    $('#ed-hear').textContent = s === 'loading' ? '⏳ Lädt …' : s === 'play' ? '■ Stopp' : '🔊 Anhören';
    $('#ed-from').textContent = s === 'loading' ? '⏳ Lädt …' : s === 'play' ? '■ Stopp' : '🔊 Ab hier';
  }
  // Ab hier (seit 0.108.0): ab dem Takt am Cursor bis zum Schluss, bei einem Bereich nur seine Takte; Cursor am Ende: letzte zwei Takte
  function hearPart() {
    if (!hasTones()) return;
    const r = span(), { abc, map: at, words } = pieceAbc(piece), mm = measureMap(abc), m = mm.measures;
    const barOf = (i) => { const k = m.findIndex((q) => q.to > at[i][0]); return k < 0 ? m.length - 1 : k; };
    const next = noteFrom(piece.notes, r ? r[0] : pos, 1);
    const a = next < 0 ? Math.max(0, m.length - 2) : barOf(next);
    const b = isRange() ? barOf(noteFrom(piece.notes, r[1], -1)) : m.length - 1;
    startHear(excerptAbc(abc, a, b), excerptWords(words, mm, a, b));
  }
  $('#ed-hear').addEventListener('click', () => startHear());
  $('#ed-from').addEventListener('click', () => (hear ? stopHear() : hearPart()));
  async function startHear(part = null, partWords = null) {
    if (hear) { stopHear(); return; }
    if (!hasTones()) return;
    tone.stop();
    $('#ed-playing').hidden = false;
    notesEl.hidden = true;
    let me = null;
    const song = pieceSong({ ...piece, id }, { cello: inst().id === 'cello' });
    me = createPlayer($('#ed-playing'), part ? { ...song, abc: part } : song, {
      onGrid(grid) {
        if (hear !== me) return;
        if (hearMetro) { hearMetro(); hearMetro = null; }
        $('#ed-metro').hidden = !grid;
        if (grid) hearMetro = startMetro($('#ed-metro'), grid, { keepRunning: true });
      },
      onState(s) {
        if (hear !== me) return;
        hearText(s);
        // Ende: erst nach dem laufenden Aufruf des Players abbauen
        if (s === 'stop' || s === 'done') setTimeout(() => { if (hear === me) stopHear(); }, 0);
      },
    }, { transpose: inst().transpose, words: part ? partWords : song.words });
    hear = me;
    if (!me) { stopHear(); $('#ed-playing').hidden = true; notesEl.hidden = false; return; }
    try { await me.startDemo(100); } catch (e) {
      if (hear !== me) return;
      stopHear();
      // Für jeden Ton braucht es eine Klangdatei – sehr tiefe und sehr hohe Töne haben keine
      const up = pieceTranspose(piece), [lo, hi] = inst().soundRange;
      const far = [...new Set(piece.notes.filter((x) => !isBar(x) && x.m !== null && (x.m + up < lo || x.m + up > hi)).map((x) => noteName(x.m)))];
      status.innerHTML = far.length
        ? `<b>Anhören geht hier nicht:</b> Für ${esc(far.join(', '))} hat die App keinen Klang (${esc(inst().short)}). Üben kannst du das Stück trotzdem.`
        : '<b>Anhören hat nicht geklappt.</b> Versuche es noch einmal.';
    }
  }

  // ---------- Kopie, auf Wunsch in anderer Tonart, Lage oder anderem Schlüssel (seit 0.73.0, Issue #49) ----------
  let copy = null;   // { clef, key, octave }
  function closeCopy() {
    copy = null;
    $('#ed-copybox').hidden = true;
    $('#ed-copybox').innerHTML = '';
    $('#ed-copy').setAttribute('aria-expanded', 'false');
  }
  function drawCopy() {
    const box = $('#ed-copybox');
    if (!targetKeys(piece).some((k) => k.id === copy.key)) copy.key = suggestedKey(piece, copy.clef);   // Tonart des Stücks wurde geändert
    const r = transposePiece(piece, copy);
    const opt = (v, label, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
    const own = piece.clef || 'treble';
    box.innerHTML = `
      <h2>Kopie anlegen</h2>
      <p class="muted">Das Stück hier bleibt, wie es ist. Die Kopie ist ein neues Stück ohne Sterne und Aufnahmen.</p>
      <div class="ed-meta">
        <label>Schlüssel <select id="cp-clef">${opt('treble', 'Violinschlüssel', copy.clef === 'treble')}${opt('bass', 'Bassschlüssel', copy.clef === 'bass')}${Object.entries(TREBLE_KINDS).map(([k, x]) => opt(k, x.label, copy.clef === k)).join('')}</select></label>
        <label>Tonart <select id="cp-key">${targetKeys(piece).map((k) => opt(k.id, `${k.name} · ${k.signs}`, k.id === copy.key)).join('')}</select></label>
        <label>Lage <select id="cp-oct">${opt('1', 'eine Oktave höher', copy.octave === 1)}${opt('0', 'normal', copy.octave === 0)}${opt('-1', 'eine Oktave tiefer', copy.octave === -1)}</select></label>
      </div>
      <p>Tonumfang der Kopie: <b>${esc(noteName(r.low))} – ${esc(noteName(r.high))}</b>${r.fits ? '' : ' <span class="ed-err">Das passt nicht auf die Klaviatur. Wähle eine andere Lage oder Tonart.</span>'}</p>
      ${copy.clef !== own ? `<p class="muted small">${copy.clef === 'bass' ? 'Die Kopie hat klingende Noten im Bassschlüssel. Solche Stücke siehst du nur mit Instrumenten im Bassschlüssel (Cello, Euphonium, Tuba, Posaune).'
    : trebleKind(copy.clef) ? `Die Kopie steht ${trebleKind(copy.clef).reads}. Du siehst sie nur ${trebleKind(copy.clef).at}.`
    : 'Die Kopie steht in B, für Trompete oder Klarinette.'} Mit der vorgeschlagenen Tonart passen beide Fassungen zusammen.</p>` : ''}
      <div class="btn-row"><button class="play" id="cp-go" type="button"${r.fits ? '' : ' disabled'}>Kopie anlegen</button>
        <button class="btn" id="cp-no" type="button">Abbrechen</button></div>`;
    $('#cp-clef').addEventListener('change', (e) => { copy.clef = e.target.value; copy.key = suggestedKey(piece, copy.clef); copy.octave = 0; drawCopy(); });
    $('#cp-key').addEventListener('change', (e) => { copy.key = e.target.value; drawCopy(); });
    $('#cp-oct').addEventListener('change', (e) => { copy.octave = Number(e.target.value); drawCopy(); });
    $('#cp-no').addEventListener('click', closeCopy);
    $('#cp-go').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;   // Doppeltipp legt sonst zwei Kopien an
      if (dirty) await save();
      const label = r.shift ? keyById(copy.key).name : 'Kopie';
      let made = null;
      try {
        await mutate((d) => { made = addPiece(d, JSON.parse(JSON.stringify({ ...r.piece, title: copyTitle(piece.title, label, d.pieces.map((x) => x.title)) }))); });
      } catch (err) { status.innerHTML = '<b>Speichern hat nicht geklappt.</b> Bitte die App schließen und neu öffnen.'; closeCopy(); return; }
      location.hash = `#/stueck/${made.id}`;
    });
  }
  $('#ed-copy').addEventListener('click', () => {
    if (copy) { closeCopy(); return; }
    copy = { clef: piece.clef || 'treble', key: piece.key, octave: 0 };
    $('#ed-copybox').hidden = false;
    $('#ed-copy').setAttribute('aria-expanded', 'true');
    drawCopy();
    $('#ed-copybox').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  // Ton oder Pause eingeben: m = MIDI oder null, sp = Schreibweise (nur bei getippten Buchstaben)
  function enter(m, sp) {
    if (isRange()) { say('Es sind mehrere Noten markiert. Tippe eine einzelne Note an – oder setz den Cursor mit „Cursor davor“ oder „dahinter“.'); return; }
    edit(() => {
      const fresh = () => { const x = { m }; if (sp) x.sp = sp; applyDur(x); return x; };
      if (selBar()) { piece.notes.splice(sel, 0, fresh()); sel += 1; return; }
      if (sel === null) { piece.notes.splice(pos, 0, fresh()); pos += 1; return; }
      const x = piece.notes[sel], back = noteFrom(piece.notes, sel - 1, -1);
      if (m === null) {
        ['tie', 'sp', 'dyn', 'hp', 'hpEnd', 'art', 'ly'].forEach((k) => delete x[k]);
        x.m = null;
        if (back >= 0) delete piece.notes[back].tie;
        return;
      }
      const [lo, hi] = x.m === null ? [sel, sel] : tieChain(piece.notes, sel);   // gebundene Noten bleiben derselbe Ton
      piece.notes.slice(lo, hi + 1).filter((n) => !isBar(n)).forEach((n) => { n.m = m; delete n.sp; if (sp) n.sp = sp; });
    });
    ranging = false;
  }
  // Pfeile: Note für Note markieren; extend = Bereich erweitern (Umschalt oder „Bereich“)
  function go(dir, extend = ranging) {
    const r = span(), n = piece.notes;
    const i = extend && r ? noteFrom(n, sel + dir, dir) : noteFrom(n, r ? (dir > 0 ? r[1] + 1 : r[0] - 1) : dir > 0 ? pos : pos - 1, dir);
    if (i >= 0) { pick(i, extend); playNote(i); } else if (!extend) caret(dir > 0 ? n.length : 0);
    render();
    reveal();
  }
  // Töne schieben: die Markierung, sonst die Note vor dem Cursor
  function shift(dir, octave) {
    const t = target(), r = isRange() ? span() : t === null ? null : [t, t];
    if (!r) return;
    const notes = shiftNotes(piece.notes, r[0], r[1], { dir, octave }, piece.key, keyRange(piece));
    if (!notes) { say(`${dir > 0 ? 'Höher' : 'Tiefer'} geht es nicht, die Klaviatur ist dort zu Ende.`); return; }
    edit(() => { piece.notes = notes; });
    playNote(isRange() ? r[0] : t);
  }
  function setLength(what) {
    const r = span();
    if (r && !selBar()) { edit(() => changeLength(piece.notes, r[0], r[1], what)); return; }
    if (what === 'dot') { if (dur > 1) { dotted = !dotted; if (dotted) tri = false; } }
    else if (what === 'tri') { tri = !tri; if (tri) { dotted = false; if (dur === 16) dur = 2; } }
    else { dur = what.d; if (dur === 1) dotted = false; if (dur === 16) tri = false; }
    render();
  }
  // Ganzen Takt markieren; ist er es schon, kommt der nächste dazu
  function markMeasure() {
    const n = piece.notes, i0 = sel !== null && !selBar() ? span()[0] : target() === null ? noteFrom(n, 0, 1) : target();
    if (i0 < 0) return;
    const nos = n.map((x, i) => (isBar(x) ? -1 : barNo(i)));
    const r = span(), lo = nos.indexOf(nos[i0]);
    let hi = nos.lastIndexOf(nos[r ? noteFrom(n, r[1], -1) : i0]);
    if (r && r[0] === lo && r[1] === hi) { const k = noteFrom(n, hi + 1, 1); if (k >= 0) hi = nos.lastIndexOf(nos[k]); }
    anchor = lo; sel = hi; ranging = false;
    render();
    reveal();
  }
  function copyNotes() {
    const r = span();
    if (!r || selBar()) return false;
    clip = cutOut(piece, r[0], r[1]);
    return true;
  }
  const spanText = () => { const k = clip.items.filter((x) => !isBar(x)).length; return `${k} ${k === 1 ? 'Note' : 'Noten'}`; };
  function paste() {
    if (!clip) return;
    const r = isRange() ? span() : null;
    const base = r ? takeOut(piece.notes, r[0], r[1]) : { notes: piece.notes, at: sel === null ? pos : sel + 1 };
    const out = putIn({ ...piece, notes: base.notes }, base.at, clip, keyRange(piece));
    if (!out) { say('Die kopierten Töne passen nicht auf diese Klaviatur (anderer Schlüssel oder anderes Instrument).'); return; }
    edit(() => { piece.notes = out.notes; caret(out.to); });
  }
  // Nochmal dahinter: Markierung, sonst die Note vor dem Cursor; die neue Stelle ist danach markiert
  function again() {
    const t = target(), r = isRange() ? span() : t === null ? null : [t, t];
    if (!r) return;
    const wasCaret = sel === null, many = isRange();
    const more = cutOut(piece, r[0], r[1]);
    more.items.forEach((x) => { delete x.ly; });   // der Liedtext geht weiter, er wiederholt sich nicht
    const out = putIn(piece, r[1] + 1, more, keyRange(piece));
    if (!out) return;
    edit(() => {
      piece.notes = out.notes;
      const a = noteFrom(out.notes, out.from, 1), b = noteFrom(out.notes, out.to - 1, -1);
      if (wasCaret) caret(out.to); else { sel = b; anchor = many ? a : null; ranging = false; }
    });
  }
  function remove(forward = false) {
    const r = span();
    if (!r && (forward ? pos >= piece.notes.length : !pos)) return;
    const [lo, hi] = r || (forward ? [pos, pos] : [pos - 1, pos - 1]);
    edit(() => { const out = takeOut(piece.notes, lo, hi); piece.notes = out.notes; caret(out.at); });
  }

  // ---------- Eingaben ----------
  $('#ed-keys').addEventListener('pointerdown', (e) => {
    const k = e.target.closest('.key');
    if (!k) return;
    e.preventDefault();
    k.classList.add('down');
    setTimeout(() => k.classList.remove('down'), 150);
    playTone(Number(k.dataset.m));
    enter(Number(k.dataset.m));
  });
  root.querySelectorAll('#ed-dur button').forEach((b) => b.addEventListener('click', () => setLength({ d: Number(b.dataset.d) })));
  const tap = (id, fn) => $(id).addEventListener('click', fn);
  tap('#ed-dot', () => setLength('dot'));
  tap('#ed-tri', () => setLength('tri'));
  tap('#ed-left', () => go(-1));
  tap('#ed-right', () => go(1));
  tap('#ed-up', () => shift(1));
  tap('#ed-down', () => shift(-1));
  tap('#ed-octup', () => shift(1, true));
  tap('#ed-octdown', () => shift(-1, true));
  tap('#ed-measure', markMeasure);
  const toggleRange = () => {
    if (ranging) ranging = false;
    else { if (sel === null || selBar()) { const t = target(); pick(t === null ? noteFrom(piece.notes, 0, 1) : t, false); } ranging = true; }
    render();
  };
  tap('#ed-range', toggleRange);
  tap('#ed-copyr', () => { if (copyNotes()) { ranging = false; render(); status.insertAdjacentHTML('afterbegin', `<b>✓ ${spanText()} kopiert.</b> Setz den Cursor und tippe auf „Einfügen“.<br>`); } });
  tap('#ed-paste', paste);
  tap('#ed-cut', () => { if (copyNotes()) remove(); });
  tap('#ed-again', again);
  tap('#ed-before', () => { caret(span()[0]); render(); });
  tap('#ed-after', () => { caret(span()[1] + 1); render(); });
  $('#ed-rest').addEventListener('click', () => enter(null));
  $('#ed-tie').addEventListener('click', () => {
    const t = target();
    if (t === null || piece.notes[t].m === null) return;
    edit(() => { if (piece.notes[t].tie) delete piece.notes[t].tie; else piece.notes[t].tie = true; });
  });
  $('#ed-enh').addEventListener('click', () => {
    const t = target();
    if (t === null) return;
    const x = piece.notes[t];
    if (x.m === null || !BLACK.has(x.m % 12)) return;
    const flatNow = pieceAbc({ ...piece, notes: [x] }).abc.includes('_');
    edit(() => { x.sp = flatNow ? 'sharp' : 'flat'; });
  });
  function setChord(t, ch) {
    const x = piece.notes[t];
    if ((x.ch || '') === ch) return;
    edit(() => { if (ch) x.ch = ch; else delete x.ch; });
  }
  // Von den vier Leisten (Akkord, Laut/leise, Kurz/betont, Liedtext) ist immer höchstens eine offen
  const openBox = (k) => {
    const now = { chords: chordsOpen, dyn: dynOpen, art: artOpen, words: wordsOpen }[k];
    chordsOpen = k === 'chords' && !now; dynOpen = k === 'dyn' && !now; artOpen = k === 'art' && !now; wordsOpen = k === 'words' && !now;
    wordNote = null;
    // Wartet noch Text auf Noten und sind inzwischen welche dazugekommen, kommt er jetzt darunter
    const r = readWords(piece.notes);
    if (wordsOpen && r.list.length) wordStart = r.start;
    if (wordsOpen && piece.more && wordStart + r.list.length < sungNotes(piece.notes).length) takeWords(fullText(), wordStart, false);
    render();
  };
  $('#ed-chord').addEventListener('click', () => openBox('chords'));
  $('#ed-loud').addEventListener('click', () => openBox('dyn'));
  $('#ed-art').addEventListener('click', () => openBox('art'));
  $('#ed-words').addEventListener('click', () => {
    const t = sel === null ? null : target();
    wordStart = t === null ? 0 : Math.max(0, sungNotes(piece.notes).indexOf(t));   // leerer Text beginnt bei der markierten Note
    openBox('words');
    if (wordsOpen && !field.disabled) { field.focus({ preventScroll: true }); field.setSelectionRange(field.value.length, field.value.length); markWord(); }
  });
  const setArt = (artId) => { const r = artSpan(); if (r) edit(() => toggleArt(piece.notes, r[0], r[1], artId)); };
  $('#ed-arts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setArt(b.dataset.art); });
  field.addEventListener('input', (e) => { if (!e.isComposing) { takeWords(field.value, startOf(), true); markWord(); } });
  field.addEventListener('compositionend', () => { takeWords(field.value, startOf(), true); markWord(); });
  ['keyup', 'click', 'focus'].forEach((k) => field.addEventListener(k, markWord));
  field.addEventListener('blur', () => { typing = false; wordNote = null; showMarks(); });
  field.addEventListener('keydown', (e) => { if (e.key === 'Escape') field.blur(); });
  tap('#ed-hyph', () => { field.value = hyphenate(field.value); typing = false; takeWords(field.value, startOf(), false); });
  tap('#ed-wordclear', () => { wordStart = startOf(); typing = false; takeWords('', 0, false); field.value = ''; render(); });
  tap('#ed-wordstart', () => { const k = sungNotes(piece.notes).indexOf(target()); if (k < 0) return; wordStart = k; typing = false; takeWords(fullText(), k, false); render(); });
  tap('#ed-wordundo', () => { typing = false; $('#ed-undo').click(); });
  tap('#ed-wordok', () => { openBox('words'); liftPad(); });
  $('#ed-dyn').addEventListener('click', (e) => {
    const b = e.target.closest('button'), t = target();
    if (!b || t === null || piece.notes[t].m === null) return;
    const x = piece.notes[t];
    const [k, v] = b.dataset.dyn ? ['dyn', b.dataset.dyn] : b.dataset.hp ? ['hp', b.dataset.hp] : ['hpEnd', true];
    edit(() => { if (x[k] === v) delete x[k]; else x[k] = v; });
  });
  $('#ed-chords').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const t = target();
    if (!b || t === null || b.type === 'submit') return;
    if (b.id !== 'ed-chord-other') { const same = (piece.notes[t].ch || '') === b.dataset.ch; otherOpen = false; setChord(t, b.dataset.ch); if (same) renderChords(); return; }
    // Seltene Akkorde (z. B. F/A) weiter über die Tastatur
    otherOpen = !otherOpen;
    renderChords();
    const input = $('#ed-other-in');
    if (input) { input.focus({ preventScroll: true }); input.select(); $('#ed-other').scrollIntoView({ block: 'nearest' }); }
  });
  // Eingetippter Akkord (seit 0.104.0, vorher Browser-Fenster): leer = kein Akkord, Fehler steht neben dem Feld
  $('#ed-chords').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#ed-other-in'), t = target();
    if (!input || t === null) return;
    const ch = chordFromInput(input.value, notation);
    if (ch === null) {
      const msg = $('#ed-other-msg');
      msg.textContent = `„${input.value.trim()}“ kenne ich nicht als Akkord. Der erste Buchstabe ist groß, zum Beispiel ${CHORD_EX()}`;
      msg.classList.add('ed-err');
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    input.blur();   // Bildschirmtastatur schließen
    otherOpen = false;
    setChord(t, ch);
    renderChords();
  });
  $('#ed-bar').addEventListener('click', () => {
    if (!canBar()) return;
    edit(() => {
      const at = barPos();
      piece.notes.splice(at, 0, at === 0 ? { bar: true, kind: '|:' } : { bar: true });   // am Anfang: Wiederholung ab hier
      if (sel === null) pos = at + 1;
    });
  });
  // Knopf „‖ Zeichen am Taktstrich“ (seit 0.65.1): Taktstrich nach der ausgewählten Note (ohne Auswahl: nach der letzten)
  $('#ed-barsel').addEventListener('click', () => {
    const t = target();
    if (t === null || selBar() || !map[t]) return;
    const after = drawn.find((d) => d.bar && d.el.startChar >= map[t][1]);
    if (after) openBar(after.el.startChar);
  });
  // Leiste am Taktstrich (seit 0.64.0)
  $('#ed-barops').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !selBar()) return;
    const b = piece.notes[sel];
    edit(() => {
    if (t.dataset.kind !== undefined) { if (t.dataset.kind === '|') delete b.kind; else b.kind = t.dataset.kind; }
    else if (t.dataset.volta !== undefined) { const v = Number(t.dataset.volta); if (v) b.volta = v; else delete b.volta; }
    else if (t.dataset.flag) { const k = t.dataset.flag; if (b[k]) delete b[k]; else b[k] = true; }
    else if (t.dataset.jump !== undefined) {
      if (t.dataset.jump) b.jump = t.dataset.jump; else { delete b.jump; delete b.withRep; }
      // Sprung steht meist am Ende eines Teils: Doppelstrich, wenn bisher ein einfacher Strich
      if (b.jump && !b.kind && sel < piece.notes.length - 1) b.kind = '||';
    } else if (t.id === 'ed-withrep') { if (b.withRep) delete b.withRep; else b.withRep = true; }
    });
  });
  tap('#ed-del', () => remove());
  tap('#ed-undo', () => travel(history, future));
  tap('#ed-redo', () => travel(future, history));

  // ---------- Tastatur am PC oder am iPad (seit 0.108.0) ----------
  const BY_KEY = {
    ArrowLeft: (e) => go(-1, e.shiftKey || ranging), ArrowRight: (e) => go(1, e.shiftKey || ranging), ArrowUp: () => shift(1), ArrowDown: () => shift(-1),
    Home: () => { caret(0); render(); reveal(); }, End: () => { caret(piece.notes.length); render(); reveal(); },
    Backspace: () => remove(), Delete: () => remove(true), Enter: () => $('#ed-bar').click(), ' ': () => $('#ed-from').click(),
    Escape: () => { if (hear) stopHear(); else if (sel !== null) { caret(span()[1] + 1); render(); } },
    0: () => enter(null), 1: () => setLength({ d: 16 }), 2: () => setLength({ d: 8 }), 4: () => setLength({ d: 4 }), 8: () => setLength({ d: 2 }), 6: () => setLength({ d: 1 }),
    '.': () => setLength('dot'), t: () => setLength('tri'), l: () => $('#ed-tie').click(), s: () => setArt('stacc'), v: () => setArt('accent'), '-': () => setArt('tenuto'), '#': () => $('#ed-enh').click(), m: markMeasure, r: again,
  };
  const BY_CTRL = {
    c: () => $('#ed-copyr').click(), x: () => $('#ed-cut').click(), v: paste, y: () => travel(future, history), z: (e) => (e.shiftKey ? travel(future, history) : travel(history, future)),
    a: () => { const n = piece.notes, a = noteFrom(n, 0, 1); if (a >= 0) { anchor = a; sel = noteFrom(n, n.length - 1, -1); render(); } },
    ArrowUp: () => shift(1, true), ArrowDown: () => shift(-1, true),
  };
  const onKey = (e) => {
    const el = e.target.closest ? e.target : document.body;
    if (e.defaultPrevented || e.altKey || e.isComposing || el.closest('input, select, textarea, .ed-copybox')) return;
    if ((e.key === 'Enter' || e.key === ' ') && el.closest('button, a, summary')) return;   // mit Tab angesteuerte Knöpfe bleiben bedienbar
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && k === 'c' && String(window.getSelection())) return;   // markierter Text auf der Seite
    // Beim Liedtext gehören Buchstaben ins Textfeld, nicht als Noten ins Stück
    if (wordsOpen && !ctrl && e.key.length === 1) { field.focus({ preventScroll: true }); return; }
    const fn = (ctrl ? BY_CTRL : BY_KEY)[k];
    const letter = !ctrl && !fn && /^[a-h]$/.test(k);
    if (!fn && !letter) return;
    e.preventDefault();
    if (e.repeat && !/^Arrow|^Backspace|^Delete/.test(e.key)) return;
    if (fn) { fn(e); return; }
    const range = keyRange(piece), back = piece.notes.slice(0, sel === null ? pos : sel + 1).filter((x) => !isBar(x) && x.m !== null).pop();
    const x = letterNote(k, back ? back.m : Math.round((range[0] + range[1]) / 2), piece.key, notation, range);
    if (x) { playTone(x.m); enter(x.m, x.sp); }
  };
  document.addEventListener('keydown', onKey);
  // Nach Maus oder Finger behält ein Knopf den Fokus nicht – sonst lösten Leertaste und Enter ihn nochmal aus
  root.querySelector('.editor').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && e.detail > 0) b.blur(); });
  $('#ed-title').addEventListener('input', (e) => { piece.title = e.target.value.slice(0, 60); dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(save, 800); });
  $('#ed-meter').addEventListener('change', (e) => { edit(() => { piece.meter = e.target.value; if (!pickupChoices(piece.meter).some((c) => c.d === piece.pickup)) piece.pickup = 0; }); fillPickup(); });
  $('#ed-key').addEventListener('change', (e) => edit(() => { piece.key = e.target.value; }));
  // Cello: gezupft an/aus (seit 0.67.0)
  if ($('#ed-pizz')) $('#ed-pizz').addEventListener('click', (e) => {
    piece.pizz = !piece.pizz;
    e.currentTarget.classList.toggle('on', piece.pizz);
    e.currentTarget.setAttribute('aria-pressed', String(piece.pizz));
    changed();
  });
  $('#ed-pickup').addEventListener('change', (e) => edit(() => { piece.pickup = Number(e.target.value); }));
  $('#ed-qpm').addEventListener('change', (e) => {
    const v = Math.round(Number(e.target.value));
    piece.qpm = Number.isFinite(v) ? Math.min(200, Math.max(30, v)) : piece.qpm;
    e.target.value = piece.qpm;
    changed();
  });
  ['#ed-play', '#ed-print'].forEach((s) => $(s).addEventListener('click', (e) => {
    if (!hasTones()) { e.preventDefault(); return; }
    if (dirty) save();
  }));
  // Löschen nur nach Rückfrage – die Noten sind danach weg (außer in einer Sicherung)
  $('#ed-delete').addEventListener('click', async () => {
    const name = piece.title.trim() || 'Ohne Titel';
    if (!confirm(`Stück „${name}“ wirklich löschen?\n\nDie Noten und die Sterne dazu werden auf diesem Gerät gelöscht. Zurückholen geht nur aus einer Sicherung, die vorher gespeichert wurde.`)) return;
    clearTimeout(saveTimer); dirty = false;
    try { await mutate((d) => deletePiece(d, id)); } catch (err) { /* Banner auf der Startseite zeigt den Grund */ }
    location.hash = '#/lieder';
  });

  // Beim Verlassen der App (iPad: Home-Taste) sofort speichern
  const onHide = () => { if (dirty) save(); if (document.hidden) stopHear(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onHide);

  fillPickup();
  showSound();
  render();
  return () => {
    stopHear();
    tone.close();
    if (vv) vv.removeEventListener('resize', liftPad);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onHide);
    if (dirty) save();
  };
}
