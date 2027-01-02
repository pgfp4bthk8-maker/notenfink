// Eigene Stücke teilen (seit 0.69.0, Wunsch des Nutzers 22.12.2026, Vorbild: Paket aus SoulTape Stage).
// Datei mit einem oder mehreren Stücken → Teilen-Menü des Geräts (AirDrop, Mail, Dateien …) oder Speichern;
// Einlesen mit Vorschau. Eingelesenes kommt immer als neues Stück dazu, nie wird etwas überschrieben.
// Die Datei enthält nur die Noten: keine Profile, Namen, Sterne oder Aufnahmen.

import { getState, mutate, addPiece } from './store.js';
import { METERS, PIECE_KEYS, normalizePiece, isBar, cleanDyn, cleanArt, cleanLy, trebleKind } from './pieces.js';
import { parseChord } from './chords.js';

// Eigenes Kennzeichen statt 'notenfink': sonst hielten ältere Versionen die Datei beim Einspielen für eine Sicherung
export const SHARE_APP = 'notenfink-stuecke';
export const SHARE_FORMAT = 1;
const MAX_BYTES = 2e6, MAX_PIECES = 200, MAX_NOTES = 4000;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const count = (n) => (n === 1 ? '1 Stück' : `${n} Stücke`);
const cleanTitle = (t) => (typeof t === 'string' ? t : '').replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const noteCount = (p) => p.notes.filter((x) => !isBar(x) && x.m !== null).length;

// Eine Note: nur bekannte Angaben mit erlaubten Werten. undefined = unbrauchbar
function cleanNote(x) {
  if (isBar(x)) return x;   // normalizePiece hat Taktstriche schon bereinigt
  if (!Number.isInteger(x.d) || x.d < 1 || x.d > 24) return undefined;
  if (x.m !== null && (!Number.isInteger(x.m) || x.m < 21 || x.m > 108)) return undefined;
  const n = { m: x.m, d: x.d };
  if (x.tri) n.tri = true;
  if (x.m !== null && x.tie === true) n.tie = true;
  if (x.m !== null && (x.sp === 'sharp' || x.sp === 'flat')) n.sp = x.sp;
  if (typeof x.ch === 'string' && x.ch.length <= 16 && parseChord(x.ch)) n.ch = x.ch;
  return { ...n, ...cleanDyn(x), ...cleanArt(x), ...cleanLy(x) };   // Lautstärke (seit 0.92.0), Artikulation und Liedtext (seit 0.109.0)
}

/** Nur die Noten eines Stücks, streng geprüft (die Datei kann von jedem kommen). null = nicht lesbar */
export function cleanPiece(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.notes) || raw.notes.length > MAX_NOTES) return null;
  // Unbekannte Takt- oder Tonart nicht still ersetzen – das Stück wäre dann falsch
  if (!METERS.includes(raw.meter) || !PIECE_KEYS.some((k) => k.id === raw.key)) return null;
  const p = normalizePiece(raw);
  if (p.notes.length !== raw.notes.length) return null;
  // Fehlt die Tonhöhe ganz, macht normalizePiece daraus eine Pause – hier lieber ablehnen
  if (raw.notes.some((x) => !isBar(x) && x.m !== null && !Number.isInteger(x.m))) return null;
  const notes = p.notes.map(cleanNote);
  if (notes.includes(undefined)) return null;
  const out = { title: cleanTitle(p.title) || 'Ohne Titel', meter: p.meter, key: p.key, qpm: p.qpm, pickup: p.pickup, notes };
  if (p.clef) out.clef = p.clef;
  if (p.pizz) out.pizz = true;
  if (p.more) out.more = p.more.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028-\u202e]/g, ' ');
  return out;
}

/** Inhalt der Datei zum Weitergeben */
export function exportPieces(pieces) {
  return JSON.stringify({ app: SHARE_APP, format: SHARE_FORMAT, pieces: pieces.map(cleanPiece).filter(Boolean) });
}

export function shareFileName(pieces) {
  const base = pieces.length === 1 ? cleanTitle(pieces[0].title).toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) : '';
  return `notenfink-${base || (pieces.length === 1 ? 'stueck' : `${pieces.length}-stuecke`)}.json`;
}

/** Datei lesen → { pieces, bad } (bad = Anzahl unlesbarer Stücke). Falsche Datei → Error mit Erklärung */
export function readPieces(text) {
  const wrong = 'Das ist keine Datei mit Notenfink-Stücken.';
  if (text.length > MAX_BYTES) throw new Error(wrong);
  let raw;
  try { raw = JSON.parse(text); } catch (e) { throw new Error(wrong); }
  if (raw && raw.app === 'notenfink') throw new Error('Das ist eine Sicherung, kein geteiltes Stück. Sicherungen spielst du unter Einstellungen ein.');
  if (!raw || raw.app !== SHARE_APP || !Array.isArray(raw.pieces)) throw new Error(wrong);
  if (!(raw.format <= SHARE_FORMAT)) throw new Error('Diese Datei stammt aus einer neueren Notenfink-Version. Bitte zuerst die App aktualisieren.');
  const list = raw.pieces.slice(0, MAX_PIECES).map(cleanPiece);
  const pieces = list.filter(Boolean);
  if (!pieces.length) throw new Error('In dieser Datei ist kein lesbares Stück.');
  return { pieces, bad: raw.pieces.length - pieces.length };
}

const same = (a, b) => JSON.stringify(cleanPiece(a)) === JSON.stringify(cleanPiece(b));

/** Stück als neues dazulegen; gibt es den Titel schon, bekommt es eine Nummer dahinter */
export function addShared(d, piece) {
  const taken = new Set(d.pieces.map((x) => x.title));
  let title = piece.title;
  for (let i = 2; taken.has(title); i++) title = `${piece.title.slice(0, 54)} (${i})`;
  return addPiece(d, { ...piece, title, instrument: 'trompete' });
}

/**
 * Seite #/teilen (?stueck=<id>: nur dieses vorausgewählt).
 * env: { only, visible(piece), download(name, text), canShare }
 */
export function viewShare(root, env) {
  const own = getState().pieces.map((x) => ({ id: x.id, piece: normalizePiece(x) })).filter((x) => noteCount(x.piece));
  const picked = new Set(own.filter((x) => (env.only ? x.id === env.only : own.length === 1)).map((x) => x.id));
  let incoming = null;   // { pieces, bad, on: Set }
  let gone = false;

  const row = (p, on, attr, extra = '') => `<label class="sh-row"><input type="checkbox" ${attr}${on ? ' checked' : ''}>
      <span><b>${esc(cleanTitle(p.title) || 'Ohne Titel')}</b>
      <span class="muted small">${esc(p.meter)}-Takt · ${noteCount(p) === 1 ? '1 Note' : `${noteCount(p)} Noten`}${p.clef === 'bass' ? ' · Bassschlüssel' : trebleKind(p.clef) ? ` · ${trebleKind(p.clef).label}` : ''}${extra}</span></span></label>`;

  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Stücke teilen</h1>
    </header>
    <main class="settings">
      <section class="panel">
        <h2>📥 Stück einlesen</h2>
        <p class="muted">Du hast eine Datei mit Stücken bekommen? Leg sie zuerst in „Dateien“ ab und wähle sie dann hier aus.
          Deine eigenen Stücke bleiben, wie sie sind.</p>
        <div class="btn-row">
          <label class="btn" for="sh-file">Datei auswählen …</label>
          <input id="sh-file" type="file" accept=".json,application/json" hidden>
        </div>
        <p class="note-msg" id="sh-in-msg" role="status" hidden></p>
        <div id="sh-preview"></div>
      </section>
      <section class="panel">
        <h2>📤 Eigene Stücke weitergeben</h2>
        ${own.length ? `<p class="muted">Wähle aus, was in die Datei soll. Darin stehen nur die Noten – keine Namen, Sterne oder Aufnahmen.</p>
        <div id="sh-list">${own.map((x) => row(x.piece, picked.has(x.id), `data-id="${esc(x.id)}"`)).join('')}</div>
        <div class="btn-row">
          ${env.canShare ? '<button class="btn" id="sh-share" type="button">📤 Teilen …</button>' : ''}
          <button class="btn" id="sh-save" type="button">💾 Als Datei speichern</button>
        </div>
        <p class="note-msg" id="sh-out-msg" role="status" hidden></p>
        <p class="muted small">${env.canShare ? '„Teilen …“ öffnet das Menü deines Geräts, z. B. AirDrop, Mail oder „In Dateien sichern“. ' : 'Die gespeicherte Datei kannst du z. B. an eine Mail anhängen. '}
          Bitte gib nur weiter, was du selbst geschrieben hast oder was gemeinfrei ist, zum Beispiel alte Volkslieder.
          Abgetippte Noten aus gekauften Heften sind meist geschützt.</p>`
    : '<p class="muted">Du hast noch kein eigenes Stück mit Noten. Unter „Lieder“ → „Meine“ kannst du eines eingeben.</p>'}
      </section>
    </main>`;

  const $ = (s) => root.querySelector(s);
  const say = (sel, text) => { const el = $(sel); if (el) { el.textContent = text; el.hidden = !text; } };

  if (own.length) {
    const buttons = [$('#sh-share'), $('#sh-save')].filter(Boolean);
    const sync = () => buttons.forEach((b) => { b.disabled = !picked.size; });
    sync();
    $('#sh-list').addEventListener('change', (e) => {
      if (e.target.checked) picked.add(e.target.dataset.id); else picked.delete(e.target.dataset.id);
      say('#sh-out-msg', '');
      sync();
    });
    const pack = () => {
      const list = own.filter((x) => picked.has(x.id)).map((x) => x.piece);
      return { name: shareFileName(list), text: exportPieces(list), n: list.length };
    };
    const save = (f, before = '') => { env.download(f.name, f.text); say('#sh-out-msg', `${before}${count(f.n)} gespeichert: ${f.name}`); };
    $('#sh-save').addEventListener('click', () => save(pack()));
    if ($('#sh-share')) $('#sh-share').addEventListener('click', async () => {
      const f = pack();
      // Direkt im Fingertipp teilen (vorher kein await), sonst lehnt Safari ab
      try {
        await navigator.share({ files: [new File([f.text], f.name, { type: 'application/json' })] });
        if (!gone) say('#sh-out-msg', `${count(f.n)} weitergegeben.`);
      } catch (e) {
        if (gone || (e && e.name === 'AbortError')) return;   // abgebrochen
        save(f, 'Teilen ging nicht. Stattdessen ');
      }
    });
  }

  function preview() {
    const box = $('#sh-preview');
    if (!incoming) { box.innerHTML = ''; return; }
    box.innerHTML = `${incoming.bad ? `<p class="muted">${count(incoming.bad)} in der Datei ${incoming.bad === 1 ? 'ist' : 'sind'} nicht lesbar und ${incoming.bad === 1 ? 'fehlt' : 'fehlen'} hier.</p>` : ''}
      ${incoming.pieces.map((p, i) => row(p, incoming.on.has(i), `data-i="${i}"`,
    `${incoming.have.has(i) ? ' · hast du schon' : ''}${env.visible(p) ? '' : ` · erscheint nur ${trebleKind(p.clef) ? trebleKind(p.clef).at : `bei Instrumenten mit ${p.clef === 'bass' ? 'Bassschlüssel' : 'Violinschlüssel'}`}`}`)).join('')}
      <div class="btn-row"><button class="play" id="sh-take" type="button"${incoming.on.size ? '' : ' disabled'}>Übernehmen</button>
      <button class="btn" id="sh-cancel" type="button">Abbrechen</button></div>`;
    $('#sh-cancel').addEventListener('click', () => { incoming = null; preview(); });
    $('#sh-take').addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;   // Doppeltipp legt nichts doppelt an
      const list = incoming.pieces.filter((_, i) => incoming.on.has(i));
      const added = [];
      try { await mutate((d) => { added.length = 0; list.forEach((p) => added.push(addShared(d, p))); }); } catch (err) {
        if (!gone) { say('#sh-in-msg', 'Speichern hat nicht geklappt – es wurde nichts übernommen.'); preview(); }
        return;
      }
      if (gone) return;
      incoming = null;
      const text = `${count(added.length)} übernommen: ${added.map((p) => `„${p.title}“`).join(', ')}. Du findest ${added.length === 1 ? 'es' : 'sie'} unter „Lieder“ → „Meine“.`;
      cleanup = viewShare(root, { ...env, only: null });   // Liste unten neu aufbauen
      say('#sh-in-msg', text);
    });
  }
  $('#sh-preview').addEventListener('change', (e) => {
    const i = Number(e.target.dataset.i);
    if (e.target.checked) incoming.on.add(i); else incoming.on.delete(i);
    $('#sh-take').disabled = !incoming.on.size;
  });
  $('#sh-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    say('#sh-in-msg', '');
    incoming = null;
    try {
      if (f.size > MAX_BYTES) throw new Error('Das ist keine Datei mit Notenfink-Stücken.');
      const text = await f.text();
      if (gone) return;
      const r = readPieces(text);
      const have = new Set(r.pieces.map((p, i) => (getState().pieces.some((x) => same(x, p)) ? i : -1)).filter((i) => i >= 0));
      incoming = { ...r, have, on: new Set(r.pieces.map((_, i) => i).filter((i) => !have.has(i))) };
    } catch (err) { if (!gone) say('#sh-in-msg', err.message || 'Die Datei lässt sich nicht lesen.'); }
    e.target.value = '';
    if (!gone) preview();
  });

  let cleanup = null;
  return () => { gone = true; if (cleanup) cleanup(); };
}
