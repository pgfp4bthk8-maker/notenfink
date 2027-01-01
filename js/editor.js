// Eingabe eigener Stücke (seit 0.9.0): Noten am iPad abtippen – Notenlänge wählen, Ton auf der Klaviatur antippen.
// Taktstriche, Haltebögen über den Taktstrich und Vorzeichen setzt die App selbst (js/pieces.js).
// Seit 0.12.0 kann man Taktstriche auch selbst tippen („|“) – dann prüft die App jeden Takt und markiert falsche rot.
// Seit 0.64.0: Ein angetippter Taktstrich bekommt eine Leiste für Wiederholungen, Klammern und Sprünge (wie im Heft).
// Gespeichert wird automatisch (kurz nach jeder Änderung und beim Verlassen), nur auf diesem Gerät.

import { getState, mutate, updatePiece, deletePiece, addPiece } from './store.js';
import {
  PIECE_KEYS, METERS, DURATIONS, keyRange, keyById, pickupChoices, normalizePiece, pieceAbc, pieceTranspose, pieceSong, durName, isBar, BAR_KINDS, jumpProblems, DYN_LEVELS, hairpins,
  TREBLE_KINDS, trebleKind,
} from './pieces.js';
import { JUMPS } from './jumps.js';
import { STEPS as LOUD_STEPS } from './signs.js';
// Im Editor stehen die Namen so, wie geschrieben (rawNoteName): beim Euphonium-Profil verschiebt noteName() sonst
import { rawNoteName as noteName } from './pitch.js';
import { formatChord, chordFromInput, keyChords, sameChord, prefersFlats } from './chords.js';
import { loadSettings, saveSettings, inst } from './settings.js';
import { createTone } from './notehelp.js';
import { createFxAudio } from './fx-audio.js';
import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { transposePiece, targetKeys, suggestedKey, copyTitle } from './transpose.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BLACK = new Set([1, 3, 6, 8, 10]);
const NATURAL_MIDI = new Set([60, 67, 72, 76, 79]);   // Naturtöne des Jagdhorns (notiert)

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
  format: { gchordfont: 'Helvetica 15 bold' },
  selectionColor: '#3b6fd8',
  selectTypes: ['note', 'bar'],   // auch Taktstriche antippbar (seit 0.12.0)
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
  let sel = null;          // ausgewählte Note (Index) oder null = am Ende anfügen
  let otherOpen = false;   // Feld zum Eintippen eines anderen Akkords (seit 0.104.0)
  let chordsOpen = false;  // Akkord-Knöpfe über der Klaviatur (seit 0.70.0)
  let dynOpen = false;     // Lautstärke-Knöpfe über der Klaviatur (seit 0.92.0)
  let insert = false;      // Einfügen vor der ausgewählten Note statt überschreiben
  let dur = 4, dotted = false, tri = false;   // tri: Triole (drei Noten in der Zeit von zwei)
  const history = [];
  let saveTimer = null, dirty = false;

  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Stück abtippen${piece.clef === 'bass' ? ' · Bassschlüssel' : trebleKind(piece.clef) ? ` · ${trebleKind(piece.clef).label}` : ''}</h1>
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
      <p class="ed-status" id="ed-status"></p>
      <div class="ed-pad">
        <div class="ed-barops" id="ed-barops" hidden></div>
        <div class="ed-tools">
          <div class="seg" id="ed-dur">${DURATIONS.map((x) => `<button type="button" data-d="${x.d}">${x.name}</button>`).join('')}</div>
          <button class="tool" id="ed-dot" type="button" title="Punktiert: Note wird um die Hälfte länger">Punkt</button>
          <button class="tool" id="ed-tri" type="button" title="Triole: drei Noten in der Zeit von zwei">Triole ³</button>
          <button class="tool" id="ed-rest" type="button">Pause</button>
          <button class="tool" id="ed-tie" type="button" title="Haltebogen zur nächsten Note">Bogen</button>
          <button class="tool" id="ed-bar" type="button" title="Taktstrich wie im Heft – die App prüft dann, ob jeder Takt stimmt">Taktstrich |</button>
          <button class="tool" id="ed-barsel" type="button" title="Wiederholung, Klammer oder Sprung am Taktstrich nach der ausgewählten Note">‖ Zeichen am Taktstrich</button>
          <button class="tool" id="ed-enh" type="button" title="Schwarze Taste als ♯ oder ♭ schreiben">♯/♭</button>
          <button class="tool" id="ed-insert" type="button" title="Neue Noten vor der ausgewählten einfügen">Einfügen</button>
          <button class="tool" id="ed-del" type="button">⌫ Löschen</button>
          <button class="tool" id="ed-undo" type="button">↶ Zurück</button>
        </div>
        <div class="ed-tools ed-over"><span class="ed-lbl">Zur Note dazu:</span>
          <button class="tool" id="ed-chord" type="button" title="Akkord-Namen über die Note schreiben, zum Begleiten mit Klavier oder Gitarre">${inst().grip === 'gitarre' ? '🎸' : '🎹'} Akkord <small>C, G7 …</small></button>
          <button class="tool" id="ed-loud" type="button" title="Lautstärke-Zeichen: leise, laut, lauter werden, leiser werden">🔊 Laut / leise <small><i class="dyn-sign">p f</i></small></button>
        </div>
        <div class="ed-chords" id="ed-chords" role="group" aria-label="Akkord" hidden></div>
        <div class="ed-chords ed-dyn" id="ed-dyn" role="group" aria-label="Lautstärke" hidden></div>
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
        Tipp: Eine Note in der Vorschau antippen, um sie zu ändern.
        Akkorde für die Begleitung: Note antippen, dann „Akkord“.
        Wer am Ende jedes Takts „Taktstrich |“ tippt, bekommt jeden Takt geprüft: Falsche Takte werden rot.
        Wiederholungen, Klammern und Sprünge (D.C., D.S., Fine, Coda): Taktstrich antippen – oder die Note davor antippen und „‖ Zeichen am Taktstrich“.</p>
    </main>`;

  const $ = (s) => root.querySelector(s);
  const notesEl = $('#ed-notes'), status = $('#ed-status');
  let map = [];
  let lastVisual = null;     // zuletzt gezeichnetes Notenbild (für die Taktstrich-Trefferfläche)
  let ignoreClickUntil = 0;  // nach einem selbst erkannten Tipp auf einen Taktstrich den Klick von abcjs überspringen
  let barMsg = '';           // Hinweis, wenn an einem Taktstrich nichts geht (eine Note reicht darüber)

  const curDur = () => (dotted && dur > 1 && !tri ? dur * 1.5 : dur);
  // Länge und Triole auf eine Note übertragen
  const applyDur = (x) => { x.d = curDur(); if (tri && dur <= 8) x.tri = true; else delete x.tri; };
  // Note, auf die Bogen, ♯/♭ und Akkord wirken: die ausgewählte, sonst die letzte (Taktstriche zählen nicht)
  const target = () => {
    if (sel !== null) return isBar(piece.notes[sel]) ? null : sel;
    for (let i = piece.notes.length - 1; i >= 0; i--) if (!isBar(piece.notes[i])) return i;
    return null;
  };
  // Akkord anzeigen: eingestellte Schreibweise (H/B), ♭ oder ♯ passend zur Tonart
  const showChord = (ch) => formatChord(ch, 0, notation, prefersFlats(piece.key, 0));
  const selBar = () => sel !== null && isBar(piece.notes[sel]);
  // Nummer einer Note ohne Taktstriche (für Anzeigen)
  const noteNo = (i) => piece.notes.slice(0, i + 1).filter((x) => !isBar(x)).length;

  function save() {
    dirty = false;
    clearTimeout(saveTimer); saveTimer = null;
    const data = { title: piece.title, meter: piece.meter, key: piece.key, qpm: piece.qpm, pickup: piece.pickup, notes: piece.notes,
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
  function snapshot() {
    history.push(JSON.stringify({ notes: piece.notes, sel }));
    if (history.length > 200) history.shift();
  }

  function fillPickup() {
    $('#ed-pickup').innerHTML = pickupChoices(piece.meter).map((c) => `<option value="${c.d}"${c.d === piece.pickup ? ' selected' : ''}>${c.label}</option>`).join('');
  }

  function render() {
    stopHear();
    const out = pieceAbc(piece, { chordText: showChord });
    map = out.map;
    const visual = window.ABCJS.renderAbc(notesEl, out.abc, {
      ...RENDER,
      clickListener(abcElem) {
        if (performance.now() < ignoreClickUntil) return;
        const c = abcElem && abcElem.startChar;
        if (c === undefined) return;
        if (abcElem.el_type === 'bar') { openBar(c); return; }   // auch automatisch gezeichnete Taktstriche (seit 0.65.1)
        // abcjs zählt den Leerraum vor einer Note mit – also die erste Note, die bei oder nach c beginnt
        const i = map.findIndex((r) => r && r[0] >= c);
        if (i < 0) return;
        sel = sel === i ? null : i;
        insert = false;
        render();
      },
    })[0];
    lastVisual = visual;
    const mark = (i, cls) => {
      if (!map[i] || !visual) return;
      const el = visual.getElementFromChar(map[i][0]);
      const set = el && el.abselem && el.abselem.elemset;
      if (set) set.forEach((g) => g.classList.add(cls));
    };
    // Noten in falschen Takten rot, ausgewählte Note blau
    out.bad.forEach((b) => b.notes.forEach((i) => mark(i, 'nf-barerr')));
    if (sel !== null) mark(sel, 'nf-sel');
    // Knöpfe
    root.querySelectorAll('#ed-dur button').forEach((b) => b.classList.toggle('on', Number(b.dataset.d) === dur));
    $('#ed-dot').classList.toggle('on', dotted);
    $('#ed-tri').classList.toggle('on', tri);
    $('#ed-insert').classList.toggle('on', insert);
    $('#ed-insert').disabled = sel === null;
    const t = target();
    $('#ed-tie').classList.toggle('on', t !== null && !!piece.notes[t].tie);
    $('#ed-bar').disabled = !canBar();
    $('#ed-barsel').disabled = selBar() || !piece.notes.some((x) => !isBar(x));
    $('#ed-undo').disabled = !history.length;
    // Zeile unter den Noten
    const n = piece.notes.filter((x) => !isBar(x)).length;
    let txt;
    if (selBar()) {
      txt = `<b>Taktstrich ausgewählt.</b> Unten Wiederholung, Klammer oder Sprung wählen. ⌫ Löschen entfernt ihn.
        <button class="linkish" id="ed-end" type="button">Fertig – am Ende weiterschreiben</button>`;
    } else if (sel !== null) {
      const x = piece.notes[sel];
      txt = `<b>Note ${noteNo(sel)} ausgewählt</b> (${x.m === null ? 'Pause' : esc(noteName(x.m))}, ${esc(durName(x.d, x.tri))}${x.ch ? `, Akkord ${esc(showChord(x.ch))}` : ''}).
        ${insert ? 'Tasten fügen davor ein.' : 'Tasten ändern den Ton, Längen-Knöpfe die Länge.'}
        <button class="linkish" id="ed-end" type="button">Fertig – am Ende weiterschreiben</button>`;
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
    $('#ed-keys').hidden = selBar();   // Platz für die Leiste: Klaviatur aus, solange ein Taktstrich ausgewählt ist
    ops.innerHTML = selBar() ? barOpsHtml(piece.notes[sel]) : '';
    renderChords();
    renderDyn();
    const end = $('#ed-end');
    if (end) end.addEventListener('click', () => { sel = null; insert = false; render(); });
    const empty = !hasTones();
    ['#ed-play', '#ed-print'].forEach((s) => $(s).classList.toggle('disabled', empty));
    ['#ed-hear', '#ed-copy'].forEach((s) => { $(s).disabled = empty; });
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
  // Taktstrich geht hinter einer Note, nie doppelt. Seit 0.64.0 auch ganz am Anfang (vor der ersten Note, für ‖:).
  function barPos() {
    if (sel !== null && insert) return sel;                 // vor der ausgewählten Note
    if (sel !== null) return selBar() ? -1 : sel + 1;       // hinter der ausgewählten Note
    return piece.notes.length;                               // am Ende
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
  function drawnElements() {
    const out = [];
    ((lastVisual && lastVisual.lines) || []).forEach((line, li) => {
      if (!line.staff || !line.staff[0]) return;
      (line.staff[0].voices[0] || []).forEach((el) => {
        const g = el.abselem && el.abselem.elemset && el.abselem.elemset[0];
        if (!g || (el.el_type !== 'bar' && el.el_type !== 'note')) return;
        const r = g.getBoundingClientRect();
        out.push({ el, li, x: (r.left + r.right) / 2, top: r.top, bottom: r.bottom });
      });
    });
    return out;
  }
  // Taktstrich unter dem Finger: nächstes Zeichen derselben Zeile (waagerecht gemessen) ist ein Strich, höchstens BAR_TOUCH weg
  function barAt(x, y) {
    const all = drawnElements();
    const bars = all.filter((d) => d.el.el_type === 'bar' && y >= d.top - 40 && y <= d.bottom + 40);
    if (!bars.length) return null;
    const li = bars.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).li;
    const near = all.filter((d) => d.li === li).reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
    return near.el.el_type === 'bar' && Math.abs(near.x - x) <= BAR_TOUCH ? near.el : null;
  }
  // Taktstrich an Textstelle c auswählen. Ist es ein automatisch gezeichneter, wird daraus ein eigener (wie „Taktstrich |“).
  function openBar(c) {
    const own = piece.notes.findIndex((x, i) => isBar(x) && map[i] && c >= map[i][0] && c <= map[i][1]);
    if (own >= 0) { sel = sel === own ? null : own; insert = false; render(); return; }
    let j = -1;
    piece.notes.forEach((x, i) => { if (!isBar(x) && map[i] && map[i][0] < c) j = i; });
    if (j < 0) return;
    if (map[j][1] > c) {   // die Note geht über diesen Taktstrich (mit Haltebogen geteilt)
      barMsg = 'An diesem Taktstrich geht eine Note in den nächsten Takt – dort kann kein Zeichen stehen.';
      sel = j; insert = false; render(); return;
    }
    if (isBar(piece.notes[j + 1])) { sel = j + 1; insert = false; render(); return; }
    const badBefore = pieceAbc(piece).bad.length;
    snapshot();
    piece.notes.splice(j + 1, 0, { bar: true });
    sel = j + 1; insert = false;
    // Mit eigenen Taktstrichen prüft der Editor die Takte abschnittsweise. Ein kurzer Schlusstakt zusammen mit den
    // Takten davor gälte dann als falsch – deshalb auch den automatischen Strich davor zu einem eigenen machen.
    if (pieceAbc(piece).bad.length > badBefore) {
      const prev = drawnElements().map((d) => d.el).filter((el) => el.el_type === 'bar' && el.startChar < c)
        .sort((a, b) => b.startChar - a.startChar)[0];
      let k = -1;
      if (prev) piece.notes.forEach((x, i) => { if (i <= j && !isBar(x) && map[i] && map[i][0] < prev.startChar) k = i; });
      if (k >= 0 && map[k][1] <= prev.startChar && !isBar(piece.notes[k + 1])) { piece.notes.splice(k + 1, 0, { bar: true }); sel += 1; }
      if (pieceAbc(piece).bad.length > badBefore) {   // geht nicht ohne falschen Takt: nichts ändern, erklären
        piece.notes = JSON.parse(history.pop()).notes;
        sel = null;
        barMsg = j === piece.notes.map((x, i) => (isBar(x) ? -1 : i)).reduce((a, b) => Math.max(a, b), -1)
          ? 'Der letzte Takt ist noch nicht voll – schreib ihn erst fertig, dann geht der Strich am Schluss.'
          : 'Diesen Taktstrich kann die App nicht festsetzen, ohne dass ein Takt falsch wird. Setz die Taktstriche davor mit „Taktstrich |“.';
        render();
        return;
      }
    }
    changed();
  }
  let down = null;   // nur ein Tipp zählt, kein Wischen zum Blättern
  notesEl.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; }, true);
  notesEl.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) return;
    down = null;
    const bar = barAt(e.clientX, e.clientY);
    if (!bar) return;
    ignoreClickUntil = performance.now() + 700;
    openBar(bar.startChar);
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
    $('#ed-hear').textContent = '🔊 Anhören';
  }
  $('#ed-hear').addEventListener('click', async () => {
    if (hear) { stopHear(); return; }
    if (!hasTones()) return;
    tone.stop();
    $('#ed-playing').hidden = false;
    notesEl.hidden = true;
    let me = null;
    me = createPlayer($('#ed-playing'), pieceSong({ ...piece, id }, { cello: inst().id === 'cello' }), {
      onGrid(grid) {
        if (hear !== me) return;
        if (hearMetro) { hearMetro(); hearMetro = null; }
        $('#ed-metro').hidden = !grid;
        if (grid) hearMetro = startMetro($('#ed-metro'), grid, { keepRunning: true });
      },
      onState(s) {
        if (hear !== me) return;
        $('#ed-hear').textContent = s === 'loading' ? '⏳ Lädt …' : s === 'play' ? '■ Stopp' : '🔊 Anhören';
        // Ende: erst nach dem laufenden Aufruf des Players abbauen
        if (s === 'stop' || s === 'done') setTimeout(() => { if (hear === me) stopHear(); }, 0);
      },
    }, { transpose: inst().transpose });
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
  });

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

  // Ton oder Pause eingeben: m = MIDI oder null
  function enter(m) {
    snapshot();
    if (selBar() || (sel !== null && insert)) {
      const x = { m }; applyDur(x);
      piece.notes.splice(sel, 0, x);
      sel += 1;
    } else if (sel !== null) {
      const x = piece.notes[sel];
      x.m = m;
      if (m === null) ['tie', 'sp', 'dyn', 'hp', 'hpEnd'].forEach((k) => delete x[k]);
      sel = sel + 1 < piece.notes.length ? sel + 1 : null;
    } else {
      const x = { m }; applyDur(x);
      piece.notes.push(x);
    }
    changed();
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
  root.querySelectorAll('#ed-dur button').forEach((b) => b.addEventListener('click', () => {
    dur = Number(b.dataset.d);
    if (dur === 1) dotted = false;
    if (dur === 16) tri = false;
    if (sel !== null && !selBar()) { snapshot(); applyDur(piece.notes[sel]); changed(); } else render();
  }));
  $('#ed-dot').addEventListener('click', () => {
    if (dur === 1) return;
    dotted = !dotted;
    if (dotted) tri = false;
    if (sel !== null && !selBar()) { snapshot(); applyDur(piece.notes[sel]); changed(); } else render();
  });
  $('#ed-tri').addEventListener('click', () => {
    tri = !tri;
    if (tri) { dotted = false; if (dur === 16) dur = 2; }
    if (sel !== null && !selBar()) { snapshot(); applyDur(piece.notes[sel]); changed(); } else render();
  });
  $('#ed-rest').addEventListener('click', () => enter(null));
  $('#ed-tie').addEventListener('click', () => {
    const t = target();
    if (t === null || piece.notes[t].m === null) return;
    snapshot();
    piece.notes[t].tie = !piece.notes[t].tie;
    if (!piece.notes[t].tie) delete piece.notes[t].tie;
    changed();
  });
  $('#ed-enh').addEventListener('click', () => {
    const t = target();
    if (t === null) return;
    const x = piece.notes[t];
    if (x.m === null || !BLACK.has(x.m % 12)) return;
    snapshot();
    const flatNow = pieceAbc({ ...piece, notes: [x] }).abc.includes('_');
    x.sp = flatNow ? 'sharp' : 'flat';
    changed();
  });
  function setChord(t, ch) {
    const x = piece.notes[t];
    if ((x.ch || '') === ch) return;
    snapshot();
    if (ch) x.ch = ch; else delete x.ch;
    changed();
  }
  $('#ed-chord').addEventListener('click', () => { chordsOpen = !chordsOpen; dynOpen = false; render(); });
  $('#ed-loud').addEventListener('click', () => { dynOpen = !dynOpen; chordsOpen = false; render(); });
  $('#ed-dyn').addEventListener('click', (e) => {
    const b = e.target.closest('button'), t = target();
    if (!b || t === null || piece.notes[t].m === null) return;
    const x = piece.notes[t];
    const [k, v] = b.dataset.dyn ? ['dyn', b.dataset.dyn] : b.dataset.hp ? ['hp', b.dataset.hp] : ['hpEnd', true];
    snapshot();
    if (x[k] === v) delete x[k]; else x[k] = v;
    changed();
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
    snapshot();
    const at = barPos();
    piece.notes.splice(at, 0, at === 0 ? { bar: true, kind: '|:' } : { bar: true });   // am Anfang: Wiederholung ab hier
    if (sel !== null && insert) sel += 1;
    else if (sel !== null) sel = at + 1 < piece.notes.length ? at + 1 : null;   // weiter mit der Note danach
    changed();
  });
  // Knopf „‖ Zeichen am Taktstrich“ (seit 0.65.1): Taktstrich nach der ausgewählten Note (ohne Auswahl: nach der letzten)
  $('#ed-barsel').addEventListener('click', () => {
    const t = target();
    if (t === null || selBar() || !map[t]) return;
    const after = drawnElements().map((d) => d.el).filter((el) => el.el_type === 'bar' && el.startChar >= map[t][1])
      .sort((a, b) => a.startChar - b.startChar)[0];
    if (after) openBar(after.startChar);
  });
  // Leiste am Taktstrich (seit 0.64.0)
  $('#ed-barops').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !selBar()) return;
    const b = piece.notes[sel];
    snapshot();
    if (t.dataset.kind !== undefined) { if (t.dataset.kind === '|') delete b.kind; else b.kind = t.dataset.kind; }
    else if (t.dataset.volta !== undefined) { const v = Number(t.dataset.volta); if (v) b.volta = v; else delete b.volta; }
    else if (t.dataset.flag) { const k = t.dataset.flag; if (b[k]) delete b[k]; else b[k] = true; }
    else if (t.dataset.jump !== undefined) {
      if (t.dataset.jump) b.jump = t.dataset.jump; else { delete b.jump; delete b.withRep; }
      // Sprung steht meist am Ende eines Teils: Doppelstrich, wenn bisher ein einfacher Strich
      if (b.jump && !b.kind && sel < piece.notes.length - 1) b.kind = '||';
    } else if (t.id === 'ed-withrep') { if (b.withRep) delete b.withRep; else b.withRep = true; }
    else { history.pop(); return; }
    changed();
  });
  $('#ed-insert').addEventListener('click', () => { if (sel !== null) { insert = !insert; render(); } });
  $('#ed-del').addEventListener('click', () => {
    if (!piece.notes.length) return;
    snapshot();
    if (sel !== null) {
      piece.notes.splice(sel, 1);
      if (sel >= piece.notes.length) sel = null;
      insert = insert && sel !== null;
    } else piece.notes.pop();
    changed();
  });
  $('#ed-undo').addEventListener('click', () => {
    const h = history.pop();
    if (!h) return;
    const o = JSON.parse(h);
    piece.notes = o.notes;
    sel = o.sel !== null && o.sel < piece.notes.length ? o.sel : null;
    changed();
  });
  $('#ed-title').addEventListener('input', (e) => { piece.title = e.target.value.slice(0, 60); dirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(save, 800); });
  $('#ed-meter').addEventListener('change', (e) => { piece.meter = e.target.value; if (!pickupChoices(piece.meter).some((c) => c.d === piece.pickup)) piece.pickup = 0; fillPickup(); changed(); });
  $('#ed-key').addEventListener('change', (e) => { piece.key = e.target.value; changed(); });
  // Cello: gezupft an/aus (seit 0.67.0)
  if ($('#ed-pizz')) $('#ed-pizz').addEventListener('click', (e) => {
    piece.pizz = !piece.pizz;
    e.currentTarget.classList.toggle('on', piece.pizz);
    e.currentTarget.setAttribute('aria-pressed', String(piece.pizz));
    changed();
  });
  $('#ed-pickup').addEventListener('change', (e) => { piece.pickup = Number(e.target.value); changed(); });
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
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onHide);
    if (dirty) save();
  };
}
