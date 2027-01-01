// Akkordblätter (seit 0.93.0, Plan docs/plan-akkordblatt.md): Seite #/akkordblatt (Text einfügen oder Datei öffnen) und
// #/akkordblatt/<id> (Takt, Tempo, Kapodaster, Akkorde und Dauer ändern). Gespielt wird unter #/begleiten/ab-<id> (acc-view.js), am Klavier unter #/klavier/ab-<id> (piano-chords.js).
// Lesen und Rechnen stehen in js/chord-sheet.js. Alles bleibt auf diesem Gerät (CLAUDE.md, Regel 1).

import { addSheet, updateSheet, deleteSheet, sheetsOf } from './store.js';
import { parseSheet, readChord, cleanSheet, sheetBars, chordName, familyLabel, allChords, partAt, setChord, clearChord, canJoin, joinBars, addBar, dropBar, sameRows, kindOf, capoChoices, capoChoice, easiestCapo, SHEET_METERS, QPM_MIN, QPM_MAX } from './chord-sheet.js';
import { familyShape, chordSvg } from './guitar-chords.js';
import { patternMeter } from './accompany.js';
import { STRUM_STAGES, patternName } from './strum.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Griffbild mit dem Namen, der auch im Text steht (nur Griffe außerhalb des Lernpfads heißen anders: B7/H7, Ebm/D#m) */
export const namedShape = (sh, label) => (sh && sh.extra ? { ...sh, label } : sh);
let hints = null;   // Hinweise vom Einlesen, einmal auf der Bearbeiten-Seite zeigen: { id, notes }

/**
 * Raster: je Takt ein Feld, darin Akkorde, Schlagpfeile (wenn cells da sind) und Text. view aus sheetBars() oder sheetAccompaniment().
 * opts: { name(c) → Text, strums (Auf- oder Abschlag je Nummer), tap: { label(Schlag ab Zeilenanfang) } = Schläge als Knöpfe (Editor), sel: 'Zeile-Schlag' oder 'hZeile', note(Überschrift) → kleiner Text dahinter }
 */
export function gridHtml(view, { name, strums = null, tap = null, sel = '', note = null }) {
  return view.map((r) => {
    if (r.h != null) return tap ? `<h2 class="cs-head"><button type="button" class="linkish${sel === `h${r.row}` ? ' sel' : ''}" data-head="${r.row}">${esc(r.h)} ✏️</button></h2>` : `<h2 class="cs-head">${esc(r.h)}${note ? ` <small>${esc(note(r.h))}</small>` : ''}</h2>`;
    let at = 0;
    return `<div class="cs-row" data-row="${r.row}">${r.bars.map((bar) => `<div class="cs-bar${bar.segs.length > 2 ? ' tight' : ''}${bar.segs.length > 2 && bar.segs.some((s) => s.b === 1 && name(s.c).length > 3) ? ' wide' : ''}"${bar.no == null ? '' : ` data-bar="${bar.no}"`}>${bar.segs.map((s) => {
      const from = at;
      at += s.b;
      const chord = `<span class="cs-chord${s.held ? ' held' : ''}">${esc(name(s.c))}</span>`;
      const beats = tap ? `<span class="cs-beats">${Array.from({ length: s.b }, (_, i) => `<button type="button" class="cs-beat${!i && !s.held ? ' new' : ''}${sel === `${r.row}-${from + i}` ? ' sel' : ''}" data-at="${r.row}-${from + i}" aria-label="Schlag ${tap.label(from + i)}: ${esc(name(s.c))}${!i && !s.held ? ' beginnt' : ''}">${tap.label(from + i)}</button>`).join('')}</span>` : '';
      const inner = `${chord}${beats}${s.cells ? `<span class="cs-strokes" aria-hidden="true">${s.cells.map((i) => (i == null ? '<i class="air">·</i>' : `<i data-s="${i}"${strums[i].accent ? ' class="acc"' : ''}>${strums[i].mute ? '✕' : strums[i].up ? '↑' : '↓'}</i>`)).join('')}</span>` : ''}<span class="cs-text">${esc(s.t) || '&nbsp;'}</span>`;
      return `<div class="cs-seg${tap ? ' tap' : ''}" style="flex-grow:${s.b}"${tap ? ` data-at="${r.row}-${from}"` : ''}>${inner}</div>`;
    }).join('')}</div>`).join('')}</div>`;
  }).join('');
}

const EXAMPLE = `[Strophe]
G              D
Hier steht der Text,
Em             C
darüber die Akkorde.

{title: ChordPro geht auch}
Hier [G]steht der [D]Text`;

/** env: { id (leer = neu), guitar (Gitarren-Profil: Kapodaster und Griffe), notation, getState, mutate } → Aufräum-Funktion */
export function viewSheet(root, env) {
  return env.id ? editSheet(root, env) : newSheet(root, env);
}

function newSheet(root, env) {
  let gone = false;
  root.innerHTML = `
    <header class="bar"><a class="back" href="#/" aria-label="Zurück">‹ Lieder</a><h1 class="bar-title">Akkordblatt einfügen</h1></header>
    <main class="settings">
      <section class="panel">
        <h2>Text mit Akkorden</h2>
        <p class="muted">Kopiere das ganze Blatt von einer Seite oder aus einer Datei und füge es hier ein. Die Akkorde stehen über dem Text oder in eckigen Klammern.</p>
        <textarea id="cs-in" class="cs-in" rows="14" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="Akkordblatt" placeholder="${esc(EXAMPLE)}"></textarea>
        <div id="cs-ask" hidden></div>
        <p class="note-msg" id="cs-msg" role="status" hidden></p>
        <div class="btn-row"><button class="play" id="cs-go" type="button">Weiter</button>
          <label class="btn" for="cs-file">Datei öffnen …</label><input id="cs-file" type="file" hidden></div>
        <p class="muted small">Dateien: .txt, .cho, .chopro und .pro. PDFs und Fotos gehen nicht. Einzelne Töne (TAB, MIDI, Guitar Pro) liest <a href="#/import">Noten importieren</a>. Das Blatt bleibt nur auf diesem Gerät. Nimm nur Blätter, die du benutzen darfst.</p>
      </section>
    </main>`;
  const $ = (s) => root.querySelector(s);
  const say = (t) => { $('#cs-msg').textContent = t; $('#cs-msg').hidden = !t; };
  async function go(german = null) {
    say('');
    let s;
    try { s = parseSheet($('#cs-in').value, { german }); } catch (e) { $('#cs-ask').hidden = true; say(e.message); return; }
    if (s.askB && german == null) {   // B ist in deutschen Blättern ein anderer Akkord als in englischen
      $('#cs-ask').innerHTML = `<p><b>Im Blatt kommt ein B vor. Was ist gemeint?</b></p><div class="btn-row">
        ${(s.german ? [1, 0] : [0, 1]).map((g, i) => `<button class="btn${i ? '' : ' cs-guess'}" type="button" data-b="${g}">${g ? 'Deutsches B (englisch B♭)' : 'Englisches B (deutsch H)'}</button>`).join('')}</div>
        <p class="muted small">Seiten auf Englisch meinen fast immer das H. Zu den anderen Akkorden passt hier eher das ${s.german ? 'deutsche' : 'englische'} B.</p>`;
      $('#cs-ask').hidden = false;
      $('#cs-ask').querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => go(b.dataset.b === '1')));
      $('#cs-ask').scrollIntoView({ block: 'center' });
      return;
    }
    $('#cs-go').disabled = true;
    let made = null;
    try { await env.mutate((d) => { made = addSheet(d, cleanSheet(s)); }); } catch (e) { if (!gone) { say('Speichern hat nicht geklappt.'); $('#cs-go').disabled = false; } return; }
    hints = { id: made.id, notes: s.notes };
    if (!gone) location.replace(`#/akkordblatt/${made.id}`);
  }
  $('#cs-go').addEventListener('click', () => go());
  $('#cs-in').addEventListener('input', () => { $('#cs-ask').hidden = true; say(''); });
  $('#cs-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 300000) { say('Diese Datei ist zu groß für ein Akkordblatt.'); return; }
    const buf = await f.arrayBuffer().catch(() => null);
    if (gone) return;
    if (!buf) { say('Die Datei lässt sich nicht lesen.'); return; }
    const head = new Uint8Array(buf.slice(0, 4));
    if (head.includes(0) || (head[0] === 0x25 && head[1] === 0x50) || (head[0] === 0x50 && head[1] === 0x4b)) { say('Das ist keine Textdatei. Öffne das Blatt in einem anderen Programm, kopiere den Text und füge ihn hier ein.'); return; }
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (x) { text = new TextDecoder('windows-1252').decode(buf); }   // ältere Dateien mit Umlauten
    $('#cs-in').value = text;
    go();
  });
  return () => { gone = true; };
}

function editSheet(root, env) {
  const stored = sheetsOf(env.getState()).find((x) => x.id === env.id);
  if (!stored) { location.replace('#/lieder'); return () => {}; }
  let s = cleanSheet(stored), sel = '', timer = null, dirty = false, gone = false;
  const seen = () => (env.guitar ? s : { ...s, capo: 0 });   // ohne Gitarre: Akkorde, wie sie klingen
  const undo = [];
  const notes = hints && hints.id === env.id ? hints.notes : [];
  hints = null;
  const beats = () => SHEET_METERS[s.meter].beats;
  const save = async () => {
    clearTimeout(timer); timer = null;
    if (!dirty) return;
    dirty = false;
    const copy = JSON.parse(JSON.stringify(s));
    try { await env.mutate((d) => { updateSheet(d, env.id, copy); }); } catch (e) { dirty = true; if (!gone) { $('#cs-msg').textContent = 'Speichern hat nicht geklappt.'; $('#cs-msg').hidden = false; } }
  };
  const touch = () => { dirty = true; clearTimeout(timer); timer = setTimeout(save, 500); };
  /** Änderung an einer Kopie, rückgängig machbar */
  function change(fn) {
    undo.push(JSON.stringify(s)); if (undo.length > 60) undo.shift();
    fn(s);
    s = cleanSheet(s);
    touch(); draw();
  }
  /** Gewählter Schlag: { r, at (ab Zeilenanfang), row, k, off, x } */
  const part = () => {
    const [r, at] = sel.split('-').map(Number), row = s.rows[r];
    if (sel[0] === 'h' || !sel || !row || !row.p) return null;
    return { r, at, row, ...partAt(row.p, at), get x() { return row.p[this.k]; } };
  };
  const label = (at) => { const i = at % beats(); return s.meter === '6/8' ? i * 3 + 1 : i + 1; };
  let also = true, typing = false, typed = false;   // gleiche Zeilen mitändern; Akkord-Feld offen; Text gerade in Arbeit (ein Schritt für „Zurück“)
  const lenText = (b) => { const n = beats(); return b % n === 0 ? `${b / n} ${b === n ? 'Takt' : 'Takte'}` : b === n / 2 ? '½ Takt' : `${b} ${b === 1 ? 'Schlag' : 'Schläge'}`; };

  root.innerHTML = `
    <header class="bar"><a class="back" href="#/" aria-label="Zurück">‹ Lieder</a><h1 class="bar-title">Akkordblatt</h1>
      <a class="play cs-play" id="cs-play" href="#/${env.guitar ? 'begleiten' : 'klavier'}/ab-${esc(env.id)}">▶ Spielen</a></header>
    <main class="cs-edit">
      <p class="note-msg" id="cs-msg" role="status" hidden></p>
      ${notes.length ? `<div class="im-warn cs-hints"><b>Beim Einlesen</b><ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
      <section class="panel">
        <label class="im-field">Titel <input id="cs-title" type="text" maxlength="80" value="${esc(s.title)}"></label>
        <div class="cs-set"><span>Takt</span><div class="seg" id="cs-meter">${Object.keys(SHEET_METERS).map((m) => `<button type="button" data-m="${m}">${m}</button>`).join('')}</div></div>
        <div class="cs-set"><span>Zieltempo</span><div class="stepper" role="group" aria-label="Tempo"><button id="cs-slow" type="button" aria-label="Langsamer">−</button>
          <span class="stepper-val" id="cs-qpm" aria-live="polite"></span><button id="cs-fast" type="button" aria-label="Schneller">+</button></div></div>
        <div class="cs-set"${env.guitar ? '' : ' hidden'}><span>Kapodaster</span><select id="cs-capo" aria-label="Kapodaster"></select></div>
        <p class="muted small" id="cs-easy"></p>
        <div class="acc-grips" id="cs-grips"${env.guitar ? '' : ' hidden'}></div>
      </section>
      <section class="panel"><h2>Wie lange klingt jeder Akkord?</h2>
        <p class="muted">Auf dem Blatt steht das meistens nicht. Stell zuerst ein, was fast überall stimmt. Dann tippst du unten auf den Schlag, auf dem ein Akkord wechselt.</p>
        <div class="btn-row" id="cs-all"></div></section>
      <div class="cs-grid" id="cs-grid"></div>
      <div class="btn-row cs-end"><button class="btn" id="cs-undo" type="button">↶ Zurück</button><button class="btn" id="cs-del" type="button">Akkordblatt löschen</button></div>
    </main>
    <div class="nh-card cs-panel" id="cs-panel" hidden></div>`;
  const $ = (q) => root.querySelector(q);

  const drawGrid = () => { $('#cs-grid').innerHTML = gridHtml(sheetBars(s), { name: (c) => chordName(seen(), c, env.notation), tap: { label }, sel }); };
  function draw() {
    drawGrid();
    $('#cs-qpm').innerHTML = `<b>${s.qpm}</b><small>${s.meter === '6/8' ? 'Viertel' : 'Schläge'} pro Minute</small>`;
    root.querySelectorAll('[data-m]').forEach((b) => { const on = b.dataset.m === s.meter; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const all = capoChoices(s), now = capoChoice(s, s.capo), list = (c) => c.families.map((f) => familyLabel({ ...s, capo: c.capo }, f, env.notation)).join(' ');
    if (s.capo > 7) all.push(now);
    $('#cs-capo').innerHTML = all.map((c) => `<option value="${c.capo}"${c.capo === s.capo ? ' selected' : ''}>${c.capo ? `${c.capo}. Bund` : 'ohne'}: ${esc(list(c))}</option>`).join('');
    if (!env.guitar) $('#cs-easy').textContent = s.capo0 ? `Der Kapodaster vom Blatt (${s.capo0}. Bund) ist eingerechnet: Die Akkorde stehen so, wie sie klingen.` : '';
    const best = easiestCapo(s), worth = best.capo !== s.capo && now.cost - best.cost > 2;
    if (env.guitar) $('#cs-easy').innerHTML = worth ? `Leichtere Griffe gibt es mit Kapodaster ${best.capo ? `im ${best.capo}. Bund` : 'weg'}: <b>${esc(list(best))}</b>. <button class="linkish" id="cs-best" type="button" data-c="${best.capo}">Übernehmen</button>`
      : s.capo ? 'Ohne Kapodaster passen dieselben Griffe auch, es klingt nur tiefer.' : now.barre ? 'Hier kommen Barré-Griffe vor.' : '';
    $('#cs-grips').innerHTML = now.families.map((f) => chordSvg(namedShape(familyShape(f), familyLabel(s, f, env.notation)), 72)).join('');
    const n = beats(), same = s.rows.flatMap((r) => r.p || []).every((x, i, a) => x.b === a[0].b) && (s.rows.find((r) => r.p) || { p: [{}] }).p[0].b;
    $('#cs-all').innerHTML = [n / 2, n, n * 2].filter(Number.isInteger).map((b) => `<button class="chip${same === b ? ' on' : ''}" type="button" data-all="${b}">${lenText(b)}</button>`).join('');
    $('#cs-undo').disabled = !undo.length;
    drawPanel();
  }
  const chip = (act, text, extra = '') => `<button class="chip" type="button" data-do="${act}"${extra}>${text}</button>`;
  const firstRow = () => s.rows.findIndex((r) => r.p);
  function drawPanel() {
    const box = $('#cs-panel'), q = part(), h = sel[0] === 'h' ? s.rows[Number(sel.slice(1))] : null;
    typed = false;
    if (!(h && h.h != null) && (!q || q.at >= Math.ceil(q.row.p.reduce((a, x) => a + x.b, 0) / beats()) * beats())) sel = '';
    box.hidden = !sel;
    document.body.classList.toggle('cs-open', !!sel);
    if (!sel) return;
    const close = '<button class="nh-close" type="button" aria-label="Schließen">×</button>', undoChip = chip('undo', '↶ Zurück', undo.length ? '' : ' disabled');
    if (h) {
      box.innerHTML = `${close}<label class="cs-line">Überschrift <input id="cs-h" type="text" maxlength="40" autocomplete="off" value="${esc(h.h)}"></label>
        ${env.guitar ? `<label class="cs-line">Schlagmuster <select id="cs-pat"><option value="0">Wie das ganze Lied</option>${STRUM_STAGES.map((x, i) => `<option value="${i + 1}">${esc(patternName(i + 1, patternMeter(beats(), SHEET_METERS[s.meter].beat16).kind))}</option>`).join('')}</select></label>
        <p class="muted small">Gilt für alle Abschnitte dieser Art, zum Beispiel für jeden Refrain.</p>` : ''}
        <div class="cs-lens">${chip('nohead', 'Überschrift weg')}${undoChip}</div>`;
      showPat();
      return;
    }
    const n = beats(), c = soundingAt(q), starts = !q.off && !!q.x.c, same = sameRows(s, q.r).length - 1, count = Math.ceil(q.row.p.reduce((a, x) => a + x.b, 0) / n);
    const bar = s.rows.slice(0, q.r).reduce((a, r) => a + (r.p ? Math.ceil(r.p.reduce((b, x) => b + x.b, 0) / n) : 0), 0) + Math.floor(q.at / n) + 1;
    const list = allChords(s), nm = (x) => esc(chordName(seen(), x, env.notation));
    box.innerHTML = `${close}<div class="cs-where"><b>Takt ${bar}, Schlag ${label(q.at)}</b> · ${starts ? `hier beginnt ${nm(c)}` : `${nm(c)} klingt weiter`}</div>
      <div class="cs-lens" role="group" aria-label="Welcher Akkord beginnt hier?">${list.map((x) => `<button class="chip cs-pick${x === c ? ' on' : ''}" type="button" data-c="${esc(x)}" aria-pressed="${x === c}">${nm(x)}</button>`).join('')}${chip('other', 'Anderer …', ` aria-expanded="${typing}"`)}</div>
      ${typing ? `<form class="ed-other cs-other" id="cs-other" novalidate><input id="cs-other-in" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="z. B. D7" aria-label="Akkord eintippen" aria-describedby="cs-other-msg">
        <button class="chip" type="submit">OK</button><span class="small" id="cs-other-msg" role="status">Zum Beispiel G, Em oder D7</span></form>` : ''}
      <div class="cs-lens">${starts && (q.at || q.r !== firstRow()) ? chip('clear', 'Kein Wechsel hier') : ''}${canJoin(q.row.p, q.at, n) ? chip('join', 'Mit dem nächsten in einen Takt') : ''}${same ? `<button class="chip${also ? ' on' : ''}" type="button" role="switch" aria-checked="${also}" data-do="also">${also ? '✓ ' : ''}Auch in ${same === 1 ? 'der gleichen Zeile' : `${same} gleichen Zeilen`} ändern</button>` : ''}</div>
      <label class="cs-line">Text <input id="cs-t" type="text" maxlength="300" autocomplete="off" value="${esc(q.x.t)}"></label>
      <div class="cs-lens cs-small">${chip('add', '＋ Takt dahinter')}${count > 1 ? chip('drop', 'Takt löschen') : ''}
        ${q.r && s.rows[q.r - 1].h == null || !q.r ? chip('section', 'Neuer Abschnitt') : ''}${chip('copy', 'Zeile doppelt')}${s.rows.filter((r) => r.p).length > 1 ? chip('kill', 'Zeile löschen') : ''}${undoChip}</div>`;
  }
  const showPat = () => { if ($('#cs-pat')) $('#cs-pat').value = String((s.pats || {})[kindOf(s.rows[Number(sel.slice(1))].h)] || 0); };
  /** Akkord, der dort zu hören ist (c leer = der davor klingt weiter) */
  function soundingAt(q) {
    for (let r = q.r, k = q.k; r >= 0; r--, k = 1e9) { const p = s.rows[r].p; if (p) for (let i = Math.min(k, p.length - 1); i >= 0; i--) if (p[i].c) return p[i].c; }
    return allChords(s)[0] || 'C';
  }
  /** Eingabe steht in der gezeigten Lage und Schreibweise → zurück in die Lage des Blatts; null = kein Akkord */
  function typedChord(raw) {
    const c = readChord(raw, env.notation === 'de');
    return c ? chordName({ rows: [{ p: [{ c }] }], capo0: seen().capo, capo: s.capo0 }, c, 'en') : null;
  }
  /** Änderung an dieser und (Schalter) allen gleichen Zeilen */
  function rows(fn) {
    const q = part(), list = also ? sameRows(s, q.r) : [q.r];
    change(() => list.forEach((i) => fn(s.rows[i].p, q.at, beats())));
  }
  const pick = (c) => { typing = false; if (c === soundingAt(part()) && part().x.c) { drawPanel(); return; } rows((p, at, n) => setChord(p, at, c, n)); };
  const ACT = {
    other() { typing = !typing; drawPanel(); if (typing) $('#cs-other-in').focus({ preventScroll: true }); },
    also() { also = !also; drawPanel(); },
    // Am Zeilenanfang hängt „klingt weiter“ von der Zeile davor ab: nur diese Zeile
    clear() { const q = part(); if (q.at) rows(clearChord); else change(() => clearChord(s.rows[q.r].p, 0, beats())); },
    join() { rows(joinBars); },
    add() { rows(addBar); },
    drop() { const q = part(), n = beats(); rows(dropBar); sel = `${q.r}-${Math.max(0, q.at - (q.at % n) - (q.at - (q.at % n) >= s.rows[q.r].p.reduce((a, x) => a + x.b, 0) ? n : 0))}`; draw(); },
    copy() { const q = part(); change(() => s.rows.splice(q.r + 1, 0, JSON.parse(JSON.stringify(q.row)))); },
    kill() { const q = part(); sel = ''; change(() => s.rows.splice(q.r, 1)); },
    section() { const r = part().r; sel = `h${r}`; change(() => s.rows.splice(r, 0, { h: 'Neuer Teil' })); $('#cs-h').focus({ preventScroll: true }); $('#cs-h').select(); },
    nohead() { const r = Number(sel.slice(1)); sel = ''; change(() => s.rows.splice(r, 1)); },
    undo() { back(); },
  };
  function back() {
    if (!undo.length) return;
    const title = s.title;
    s = { ...JSON.parse(undo.pop()), title };
    touch(); draw();
  }
  $('#cs-panel').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.type === 'submit') return;
    if (b.classList.contains('nh-close')) { sel = ''; typing = false; draw(); return; }
    if (b.dataset.c) pick(b.dataset.c); else ACT[b.dataset.do]();
  });
  $('#cs-panel').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#cs-other-in'), raw = input.value.trim();
    if (!raw) { typing = false; drawPanel(); return; }
    const c = typedChord(raw);
    if (c) { pick(c); return; }
    input.setAttribute('aria-invalid', 'true');
    $('#cs-other-msg').textContent = `„${raw}“ kenne ich nicht als Akkord.`;
    $('#cs-other-msg').classList.add('ed-err');
    input.focus();
  });
  // Text und Überschrift: sofort übernehmen, das Feld bleibt stehen (nur das Raster neu zeichnen)
  $('#cs-panel').addEventListener('input', (e) => {
    if (e.target.id !== 'cs-t' && e.target.id !== 'cs-h') return;
    if (!typed) { undo.push(JSON.stringify(s)); typed = true; root.querySelectorAll('[data-do="undo"], #cs-undo').forEach((b) => { b.disabled = false; }); }
    const v = e.target.value.replace(/\s+/g, ' ').trim();
    if (e.target.id === 'cs-t') part().x.t = v; else { s.rows[Number(sel.slice(1))].h = v || 'Teil'; showPat(); }
    touch(); drawGrid();
  });
  $('#cs-panel').addEventListener('change', (e) => {
    if (e.target.id !== 'cs-pat') return;
    const k = Number(e.target.value), kind = kindOf(s.rows[Number(sel.slice(1))].h);
    change(() => { const x = { ...(s.pats || {}) }; if (k) x[kind] = k; else delete x[kind]; s.pats = x; });
  });
  $('#cs-panel').addEventListener('keydown', (e) => { if (e.key === 'Enter' && /^cs-[th]$/.test(e.target.id)) e.target.blur(); });
  $('#cs-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-at]'), h = e.target.closest('[data-head]'), id = h ? `h${h.dataset.head}` : b ? b.dataset.at : '';
    if (!id) return;
    sel = sel === id ? '' : id;
    typing = false;
    draw();
    // Das Feld unten soll den Takt nicht verdecken
    const el = sel && $(h ? `[data-head="${sel.slice(1)}"]` : `.cs-beat[data-at="${sel}"]`), pan = $('#cs-panel').getBoundingClientRect();
    if (el && el.getBoundingClientRect().bottom > pan.top - 80) window.scrollBy({ top: el.getBoundingClientRect().bottom - pan.top + 110, behavior: 'smooth' });
  });
  $('#cs-all').addEventListener('click', (e) => { const b = e.target.closest('[data-all]'); if (b) { sel = ''; change(() => s.rows.forEach((r) => (r.p || []).forEach((x) => { x.b = Number(b.dataset.all); }))); } });
  $('#cs-meter').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]');
    if (!b || b.dataset.m === s.meter) return;
    sel = '';
    change(() => { const old = beats(), nu = SHEET_METERS[b.dataset.m].beats; s.meter = b.dataset.m; s.rows.forEach((r) => (r.p || []).forEach((x) => { x.b = x.b % old === 0 ? (x.b / old) * nu : Math.max(1, Math.round((x.b * nu) / old)); })); });
  });
  const tempo = (k) => change(() => { s.qpm = Math.max(QPM_MIN, Math.min(QPM_MAX, s.qpm + k)); });
  $('#cs-slow').addEventListener('click', () => tempo(-4));
  $('#cs-fast').addEventListener('click', () => tempo(4));
  $('#cs-capo').addEventListener('change', (e) => { const c = Number(e.target.value); change(() => { s.capo = c; }); });
  $('#cs-easy').addEventListener('click', (e) => { if (e.target.id === 'cs-best') { const c = Number(e.target.dataset.c); change(() => { s.capo = c; }); } });
  $('#cs-title').addEventListener('input', (e) => { s.title = e.target.value; touch(); });
  $('#cs-undo').addEventListener('click', back);
  $('#cs-del').addEventListener('click', async () => {
    if (!confirm(`Akkordblatt „${s.title}“ wirklich löschen?\n\nDer Text, die Akkorde und die Sterne dazu werden auf diesem Gerät gelöscht. Zurückholen geht nur aus einer Sicherung.`)) return;
    clearTimeout(timer); dirty = false;
    try { await env.mutate((d) => deleteSheet(d, env.id)); } catch (e) { return; }
    location.replace('#/lieder');
  });
  // „Spielen“ erst, wenn gespeichert ist
  $('#cs-play').addEventListener('click', async (e) => { e.preventDefault(); await save(); location.hash = `#/${env.guitar ? 'begleiten' : 'klavier'}/ab-${env.id}`; });
  const onHide = () => { if (dirty) save(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onHide);
  draw();
  return () => { gone = true; document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', onHide); document.body.classList.remove('cs-open'); save(); };
}
