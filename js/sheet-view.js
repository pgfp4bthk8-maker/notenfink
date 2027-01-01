// Akkordblätter (seit 0.93.0, Plan docs/plan-akkordblatt.md): Seite #/akkordblatt (Text einfügen oder Datei öffnen) und
// #/akkordblatt/<id> (Takt, Tempo, Kapodaster, Akkorde und Dauer ändern). Gespielt wird unter #/begleiten/ab-<id> (acc-view.js), am Klavier unter #/klavier/ab-<id> (piano-chords.js).
// Lesen und Rechnen stehen in js/chord-sheet.js. Alles bleibt auf diesem Gerät (CLAUDE.md, Regel 1).

import { addSheet, updateSheet, deleteSheet, sheetsOf } from './store.js';
import { parseSheet, readChord, cleanSheet, sheetBars, chordName, familyLabel, capoChoices, capoChoice, easiestCapo, SHEET_METERS, QPM_MIN, QPM_MAX } from './chord-sheet.js';
import { familyShape, chordSvg } from './guitar-chords.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Griffbild mit dem Namen, der auch im Text steht (nur Griffe außerhalb des Lernpfads heißen anders: B7/H7, Ebm/D#m) */
export const namedShape = (sh, label) => (sh && sh.extra ? { ...sh, label } : sh);
let hints = null;   // Hinweise vom Einlesen, einmal auf der Bearbeiten-Seite zeigen: { id, notes }

/**
 * Raster: je Takt ein Feld, darin Akkorde, Schlagpfeile (wenn cells da sind) und Text. view aus sheetBars() oder sheetAccompaniment().
 * opts: { name(c) → Text, strums (Auf- oder Abschlag je Nummer), tap: Akkorde als Knöpfe, sel: 'Zeile-Teil' }
 */
export function gridHtml(view, { name, strums = null, tap = false, sel = '' }) {
  return view.map((r) => {
    if (r.h != null) return `<h2 class="cs-head"${tap ? ` data-head="${r.row}"` : ''}>${esc(r.h)}</h2>`;
    return `<div class="cs-row" data-row="${r.row}">${r.bars.map((bar) => `<div class="cs-bar"${bar.no == null ? '' : ` data-bar="${bar.no}"`}>${bar.segs.map((s) => {
      const chord = `<span class="cs-chord${s.held ? ' held' : ''}">${esc(name(s.c))}</span>`;
      const inner = `${chord}${s.cells ? `<span class="cs-strokes" aria-hidden="true">${s.cells.map((i) => (i == null ? '<i class="air">·</i>' : `<i data-s="${i}"${strums[i].accent ? ' class="acc"' : ''}>${strums[i].mute ? '✕' : strums[i].up ? '↑' : '↓'}</i>`)).join('')}</span>` : ''}<span class="cs-text">${esc(s.t) || '&nbsp;'}</span>`;
      const id = `${s.row}-${s.part}`;
      return tap ? `<button type="button" class="cs-seg${sel === id ? ' sel' : ''}" style="flex-grow:${s.b}" data-part="${id}">${inner}</button>` : `<div class="cs-seg" style="flex-grow:${s.b}">${inner}</div>`;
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
  const part = () => { const [r, k] = sel.split('-').map(Number); return sel && s.rows[r] && s.rows[r].p && s.rows[r].p[k] ? { r, k, row: s.rows[r], x: s.rows[r].p[k] } : null; };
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
        <p class="muted">Auf dem Blatt steht das meistens nicht. Stell es für alle ein, dann einzelne Akkorde antippen und ändern.</p>
        <div class="btn-row" id="cs-all"></div></section>
      <div class="cs-grid" id="cs-grid"></div>
      <div class="btn-row cs-end"><button class="btn" id="cs-undo" type="button">↶ Zurück</button><button class="btn" id="cs-del" type="button">Akkordblatt löschen</button></div>
    </main>
    <div class="nh-card cs-panel" id="cs-panel" hidden></div>`;
  const $ = (q) => root.querySelector(q);

  function draw() {
    const name = (c) => chordName(seen(), c, env.notation);
    $('#cs-grid').innerHTML = gridHtml(sheetBars(s), { name, tap: true, sel });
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
  function drawPanel() {
    const box = $('#cs-panel'), q = part();
    box.hidden = !q;
    document.body.classList.toggle('cs-open', !!q);
    if (!q) { sel = ''; return; }
    const n = beats(), lens = [...new Set([...Array.from({ length: n }, (_, i) => i + 1), n * 2, n * 4, q.x.b])].sort((a, b) => a - b);
    box.innerHTML = `<button class="nh-close" type="button" aria-label="Schließen">×</button>
      <div class="nh-name">${q.x.c ? esc(chordName(seen(), q.x.c, env.notation)) : 'Akkord klingt weiter'}</div>
      <div class="cs-lens" role="group" aria-label="Dauer">${lens.map((b) => `<button class="chip${b === q.x.b ? ' on' : ''}" type="button" data-len="${b}">${lenText(b)}</button>`).join('')}</div>
      <div class="cs-lens"><button class="chip" type="button" data-do="chord">Akkord ändern</button><button class="chip" type="button" data-do="text">Text ändern</button>
        <button class="chip" type="button" data-do="after">＋ Akkord dahinter</button>${q.row.p.length > 1 ? '<button class="chip" type="button" data-do="drop">Akkord weg</button>' : ''}
        <button class="chip" type="button" data-do="copy">Zeile doppelt</button><button class="chip" type="button" data-do="kill">Zeile löschen</button></div>`;
  }
  /** Eingabe steht in der gezeigten Lage und Schreibweise → zurück in die Lage des Blatts; null = abgebrochen oder kein Akkord */
  function askChord(def) {
    const raw = prompt('Akkord, zum Beispiel G, Em oder D7:', def);
    if (raw == null || !raw.trim()) return null;
    const c = readChord(raw, env.notation === 'de');
    if (!c) { alert(`„${raw.trim().slice(0, 20)}“ kenne ich nicht als Akkord.`); return null; }
    return chordName({ rows: [{ p: [{ c }] }], capo0: seen().capo, capo: s.capo0 }, c, 'en');
  }
  const ACT = {
    chord(q) { const c = askChord(q.x.c ? chordName(seen(), q.x.c, env.notation) : ''); if (c) change(() => { part().x.c = c; }); },
    text(q) { const t = prompt('Text unter diesem Akkord:', q.x.t); if (t != null) change(() => { part().x.t = t.replace(/\s+/g, ' ').trim(); }); },
    after(q) { const c = askChord(''); if (c) change(() => { q = part(); q.row.p.splice(q.k + 1, 0, { c, b: beats(), t: '' }); sel = `${q.r}-${q.k + 1}`; }); },
    // Text und Dauer wandern zum Nachbarn, damit nichts verschwindet
    drop() { change(() => { const q = part(), to = q.row.p[q.k ? q.k - 1 : 1]; to.t = (q.k ? [to.t, q.x.t] : [q.x.t, to.t]).filter(Boolean).join(' '); to.b = Math.min(32, to.b + q.x.b); q.row.p.splice(q.k, 1); sel = `${q.r}-${Math.max(0, q.k - 1)}`; }); },
    copy() { change(() => { const q = part(); s.rows.splice(q.r + 1, 0, JSON.parse(JSON.stringify(q.row))); }); },
    kill() { if (s.rows.filter((r) => r.p).length < 2) return; change(() => { s.rows.splice(part().r, 1); sel = ''; }); },
  };
  $('#cs-panel').addEventListener('click', (e) => {
    const b = e.target.closest('button'), q = part();
    if (!b || !q) return;
    if (b.classList.contains('nh-close')) { sel = ''; draw(); return; }
    if (b.dataset.len) change(() => { part().x.b = Number(b.dataset.len); });
    else ACT[b.dataset.do](q);
  });
  $('#cs-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-part]'), h = e.target.closest('[data-head]');
    if (h) {
      const r = s.rows[Number(h.dataset.head)], t = prompt('Überschrift (leer = löschen):', r.h);
      if (t != null) change(() => { if (t.trim()) r.h = t.trim(); else s.rows.splice(s.rows.indexOf(r), 1); sel = ''; });
      return;
    }
    if (!b) return;
    sel = sel === b.dataset.part ? '' : b.dataset.part;
    draw();
    // Das Feld unten soll den Akkord nicht verdecken
    const el = sel && $(`[data-part="${sel}"]`), pan = $('#cs-panel').getBoundingClientRect();
    if (el && el.getBoundingClientRect().bottom > pan.top - 10) window.scrollBy({ top: el.getBoundingClientRect().bottom - pan.top + 30, behavior: 'smooth' });
  });
  $('#cs-all').addEventListener('click', (e) => { const b = e.target.closest('[data-all]'); if (b) change(() => s.rows.forEach((r) => (r.p || []).forEach((x) => { x.b = Number(b.dataset.all); }))); });
  $('#cs-meter').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]');
    if (!b || b.dataset.m === s.meter) return;
    change(() => { const old = beats(), nu = SHEET_METERS[b.dataset.m].beats; s.meter = b.dataset.m; s.rows.forEach((r) => (r.p || []).forEach((x) => { x.b = x.b % old === 0 ? (x.b / old) * nu : Math.max(1, Math.round((x.b * nu) / old)); })); });
  });
  const tempo = (k) => change(() => { s.qpm = Math.max(QPM_MIN, Math.min(QPM_MAX, s.qpm + k)); });
  $('#cs-slow').addEventListener('click', () => tempo(-4));
  $('#cs-fast').addEventListener('click', () => tempo(4));
  $('#cs-capo').addEventListener('change', (e) => { const c = Number(e.target.value); change(() => { s.capo = c; }); });
  $('#cs-easy').addEventListener('click', (e) => { if (e.target.id === 'cs-best') { const c = Number(e.target.dataset.c); change(() => { s.capo = c; }); } });
  $('#cs-title').addEventListener('input', (e) => { s.title = e.target.value; touch(); });
  $('#cs-undo').addEventListener('click', () => { if (!undo.length) return; const title = s.title; s = { ...JSON.parse(undo.pop()), title }; sel = ''; touch(); draw(); });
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
