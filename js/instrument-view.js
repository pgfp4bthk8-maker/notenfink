// „Mein Instrument“ (seit 0.99.0, Nutzer-Wunsch 01.01.2027): #/instrument (Teile antippen, Suchspiel),
// #/instrument/bauen (Zusammenbauen in der richtigen Reihenfolge), #/instrument/pflege (was wann zu tun ist).
// Texte in instrument-data.js, Bild = Zeichnung aus inst-icons.js. Kein Mikrofon, kein Ton.
// Speicher: profile.care = { '<instrument>-<Aufgabe>': 'JJJJ-MM-TT' } (darf fehlen).

import { inst } from './settings.js';
import { instIcon } from './inst-icons.js';
import { INFO } from './instrument-data.js';
import { finchSvg } from './finch.js';
import { starsHtml } from './stars.js';
import { dayKey, getState, mutate, recordPlay, songResult } from './store.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';

const PREFIX = 'inst-';   // Ergebnisse: inst-teile-<instrument>, inst-bauen-<instrument>
const KINDS = { teile: 'Teile finden', bauen: 'Zusammenbauen' };
export const partsId = () => `${PREFIX}teile-${inst().id}`;
const buildId = () => `${PREFIX}bauen-${inst().id}`;
const kindOf = (id) => (String(id).startsWith(PREFIX) ? KINDS[String(id).split('-')[1]] : '');
export const instGameTitle = (id) => (kindOf(id) ? `Mein Instrument: ${kindOf(id)}` : '');
export const instGameHref = (id) => (kindOf(id) ? `#/instrument${id.split('-')[1] === 'bauen' ? '/bauen' : ''}` : '');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; };
const info = () => INFO[inst().id] || INFO.trompete;
const voice = () => !!inst().voice;
export const aboutTitle = () => (voice() ? 'Meine Stimme' : 'Mein Instrument');

// ---------- Pflege ----------
const WHEN = { mal: ['Jedes Mal nach dem Üben', 0], woche: ['Jede Woche', 7], monat: ['Jeden Monat', 30], halb: ['Alle paar Monate', 120], jahr: ['Einmal im Jahr', 365] };
const careKey = (id) => `${inst().id}-${id}`;
const careOf = (p) => (p && p.care && typeof p.care === 'object' && !Array.isArray(p.care) ? p.care : {});
/** Tage seit dem letzten Mal, null = noch nie (oder unlesbar) */
export function careAge(p, id, today = dayKey()) {
  const at = careOf(p)[careKey(id)];
  if (typeof at !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(at)) return null;
  const days = Math.round((Date.parse(today) - Date.parse(at)) / 86400000);
  return Number.isFinite(days) ? Math.max(0, days) : null;
}
const ago = (n) => (n === 0 ? 'heute' : n === 1 ? 'gestern' : n < 14 ? `vor ${n} Tagen` : n < 60 ? `vor ${Math.round(n / 7)} Wochen` : n < 700 ? `vor ${Math.round(n / 30)} Monaten` : 'vor über zwei Jahren');

// env: { profile, tab, level }
export function viewInstrument(root, env) {
  if (!env.profile) { location.hash = '#/'; return () => {}; }
  const tabs = [['', voice() ? 'So entsteht der Ton' : 'Teile'], ['bauen', voice() ? 'Vorbereiten' : 'Zusammenbauen'], ['pflege', 'Pflege']];
  const tab = tabs.some(([k]) => k === env.tab) ? env.tab : '';
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lernpfad</a>
      <h1 class="bar-title">${aboutTitle()}</h1>
    </header>
    <main class="signs">
      <nav class="seg sn-tabs" aria-label="Themen">${tabs.map(([k, n]) => `<button type="button" data-tab="${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
      <div id="in-body"></div>
    </main>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => location.replace(`#/instrument${b.dataset.tab ? `/${b.dataset.tab}` : ''}`)));
  const body = root.querySelector('#in-body'), life = { gone: false, timers: [] };
  (tab === 'pflege' ? careView : tab === 'bauen' ? buildView : partsView)(body, env, life);
  return () => { life.gone = true; life.timers.forEach(clearTimeout); };
}

// Ergebnis eines Spiels eintragen und feiern
async function save(env, life, id, ok, total, began) {
  let stars = 0, cards = [];
  const pid = env.profile.id, ms = Math.min(Date.now() - began, 10 * 60000);
  try {
    await mutate((d) => {
      const before = cheerBefore(d, pid);
      stars = recordPlay(d, pid, { song: id, tempo: 100, ms, ok, total, level: env.level }).stars;
      cards = cheerAfter(before, d, pid);
    });
  } catch (e) { /* Banner zeigt den Grund */ }
  if (!life.gone) showCheer(cards, pid);
  return stars;
}

// ---------- Teile ----------
function partsView(el, env, life) {
  const { parts } = info();
  let game = null;   // { order, k, ok, first, began }
  el.innerHTML = `
    <div class="in-parts">
      <div class="in-pic" id="in-pic">${instIcon(inst().id, 400)}${parts.map(([name, x, y], i) => `<button type="button" class="in-spot" data-part="${i}" style="left:${x}%;top:${y}%" aria-label="${esc(name)}">${i + 1}</button>`).join('')}</div>
      <div class="in-side"><section class="panel in-text" id="in-text" aria-live="polite"></section>
        <ol class="in-list">${parts.map(([name], i) => `<li><button type="button" data-name="${i}">${esc(name)}</button></li>`).join('')}</ol></div>
    </div>
    <p class="in-start"><button class="play" type="button" id="in-go">▶ Suchspiel</button> ${starsHtml(songResult(getState(), env.profile.id, partsId()).stars || 0, true)}</p>`;
  const text = el.querySelector('#in-text'), spots = [...el.querySelectorAll('.in-spot')], names = [...el.querySelectorAll('[data-name]')], list = el.querySelector('.in-list'), start = el.querySelector('.in-start');
  const show = (i) => {
    spots.forEach((b, k) => b.classList.toggle('on', k === i));
    names.forEach((b, k) => b.classList.toggle('on', k === i));
    text.innerHTML = `<h2>${esc(parts[i][0])}</h2><p>${esc(parts[i][3])}</p>`;
  };
  text.innerHTML = `<div class="sn-intro">${finchSvg(64, 'normal')}<p>${voice() ? 'Dein Instrument bist du selbst.' : 'Tippe auf eine Zahl im Bild.'} ${voice() ? 'Tippe auf eine Zahl im Bild.' : 'Dann erfährst du, wie das Teil heißt und wofür es da ist.'}</p></div>`;
  const ask = () => {
    game.first = true;
    spots.forEach((b) => b.classList.remove('on', 'good', 'bad'));
    text.innerHTML = `<p class="muted">${game.k + 1} von ${game.order.length}</p><h2>Wo ist das? ${esc(parts[game.order[game.k]][0])}</h2><p id="in-msg">Tippe auf das Teil im Bild.</p>`;
  };
  const end = async () => {
    const g = game;
    game = null;
    const stars = await save(env, life, partsId(), g.ok, g.order.length, g.began);
    if (life.gone) return;
    el.classList.remove('in-game'); list.hidden = false; start.hidden = false;
    spots.forEach((b) => b.classList.remove('on', 'good', 'bad'));
    start.innerHTML = '<button class="play" type="button" id="in-go">↺ Nochmal suchen</button> <a class="btn" href="#/instrument/bauen">Weiter: '.concat(voice() ? 'Vorbereiten' : 'Zusammenbauen', ' ›</a>');
    start.querySelector('#in-go').addEventListener('click', begin);
    text.innerHTML = `<h2>${g.ok} von ${g.order.length} sofort gefunden</h2><p class="sn-best">${starsHtml(stars, true)}</p>`;
  };
  function begin() {
    game = { order: shuffle(parts.map((_, i) => i)), k: 0, ok: 0, first: true, began: Date.now() };
    el.classList.add('in-game'); list.hidden = true; start.hidden = true;
    ask();
    el.querySelector('.in-parts').scrollIntoView({ block: 'nearest' });
  }
  const tapped = (i) => {
    if (!game) { show(i); return; }
    if (game.wait) return;
    const want = game.order[game.k], msg = text.querySelector('#in-msg');
    if (i !== want) {
      spots[i].classList.add('bad');
      msg.textContent = `Das ist ${parts[i][0]}. Such weiter!`;
      game.first = false;
      return;
    }
    if (game.first) game.ok++;
    spots[i].classList.add('good');
    msg.textContent = `Richtig! ${parts[i][3]}`;
    game.wait = true;
    text.insertAdjacentHTML('beforeend', `<p><button class="play" type="button" id="in-next">${game.k + 1 < game.order.length ? 'Weiter ›' : 'Ergebnis ›'}</button></p>`);
    const next = text.querySelector('#in-next');
    next.focus({ preventScroll: true });
    next.addEventListener('click', () => { game.wait = false; if (++game.k < game.order.length) ask(); else end(); });
  };
  spots.forEach((b, i) => b.addEventListener('click', () => tapped(i)));
  names.forEach((b, i) => b.addEventListener('click', () => show(i)));
  start.querySelector('#in-go').addEventListener('click', begin);
}

// ---------- Zusammenbauen ----------
function buildView(el, env, life) {
  const { build } = info();
  let k = 0, ok = 0, first = true, began = Date.now(), left = [];
  function begin() {
    k = 0; ok = 0; first = true; began = Date.now();
    do { left = shuffle(build.map((_, i) => i)); } while (left[0] === 0);
    el.innerHTML = `<section class="panel sn-intro">${finchSvg(64, 'normal')}<p>${voice() ? 'Was kommt vor dem Singen zuerst?' : 'Was kommt zuerst, was danach?'} Tippe die Schritte in der richtigen Reihenfolge an.</p></section>
      <ol class="in-done" aria-live="polite"></ol><div class="in-steps"></div><p class="ear-msg" aria-live="polite"></p>
      <p class="in-start"><button class="btn" type="button" id="in-show">Reihenfolge zeigen</button></p>`;
    el.querySelector('#in-show').addEventListener('click', () => {
      el.querySelector('.in-done').innerHTML = build.map(row).join('');
      el.querySelector('.in-steps').innerHTML = '';
      el.querySelector('.ear-msg').textContent = '';
      again('▶ Jetzt selbst ordnen');
    });
    draw();
  }
  const row = ([name, why]) => `<li><b>${esc(name)}</b><small>${esc(why)}</small></li>`;
  const again = (name) => {
    const p = el.querySelector('.in-start');
    p.innerHTML = `<button class="play" type="button">${name}</button> <a class="btn" href="#/instrument/pflege">Zur Pflege ›</a>`;
    p.querySelector('button').addEventListener('click', begin);
  };
  function draw() {
    el.querySelector('.in-steps').innerHTML = left.map((i) => `<button type="button" class="btn" data-step="${i}">${esc(build[i][0])}</button>`).join('');
    el.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => pick(b, Number(b.dataset.step))));
  }
  async function pick(b, i) {
    const msg = el.querySelector('.ear-msg');
    if (i !== k) { first = false; b.classList.add('wrong'); msg.textContent = 'Noch nicht. Davor fehlt etwas.'; return; }
    if (first) ok++;
    first = true;
    msg.textContent = '';
    el.querySelector('.in-done').insertAdjacentHTML('beforeend', row(build[i]));
    left = left.filter((x) => x !== i);
    k++;
    draw();
    if (k < build.length) return;
    const stars = await save(env, life, buildId(), ok, build.length, began);
    if (life.gone) return;
    msg.innerHTML = `Geschafft! ${ok} von ${build.length} auf Anhieb richtig. ${starsHtml(stars, true)}`;
    again('↺ Nochmal');
  }
  begin();
}

// ---------- Pflege ----------
function careView(el, env) {
  const { care, never } = info(), pid = env.profile.id;
  const draw = () => {
    const p = getState().profiles.find((x) => x.id === pid) || env.profile;
    el.innerHTML = `<section class="panel sn-intro">${finchSvg(64, 'happy')}<p>${voice() ? 'So bleibt deine Stimme gesund und klar.' : 'Gut gepflegt klingt dein Instrument besser und hält viele Jahre.'} Tippe auf „Erledigt“, dann merkt sich die App den Tag.</p></section>
      ${Object.entries(WHEN).map(([w, [title, days]]) => {
    const list = care.filter((c) => c[1] === w);
    if (!list.length) return '';
    return `<section class="in-care"><h2>${title}</h2>${list.map(([id, , name, how, adult]) => {
      const age = careAge(p, id), due = age != null && days > 0 && age >= days, today = age === 0;
      return `<div class="in-task${today ? ' ok' : ''}"><div><b>${esc(name)}</b>${adult ? '<span class="in-adult">mit Erwachsenen</span>' : ''}<p>${esc(how)}</p>
        <small${due ? ' class="due"' : ''}>${age == null ? '' : due ? `zuletzt ${ago(age)} – wieder dran` : `zuletzt ${ago(age)}`}</small></div>
        <button type="button" class="${today ? 'chip on' : 'chip'}" data-care="${id}" aria-pressed="${today}" aria-label="${esc(name)}: ${today ? 'heute erledigt, zurücknehmen' : 'erledigt'}">${today ? '✓ Heute' : 'Erledigt'}</button></div>`;
    }).join('')}</section>`;
  }).join('')}
      <p class="ex-tip">⚠️ ${esc(never)}</p>`;
    el.querySelectorAll('[data-care]').forEach((b) => b.addEventListener('click', async () => {
      const key = careKey(b.dataset.care), y = window.scrollY;
      try {
        await mutate((d) => {
          const q = d.profiles.find((x) => x.id === pid), c = { ...careOf(q) };
          // Versehentlich getippt: nochmal tippen stellt den alten Tag wieder her
          if (c[key] === dayKey()) { if (undo[key]) c[key] = undo[key]; else delete c[key]; } else { undo[key] = c[key]; c[key] = dayKey(); }
          q.care = c;
        });
      } catch (e) { return; /* Banner zeigt den Grund */ }
      draw();
      window.scrollTo(0, y);
      const same = el.querySelector(`[data-care="${b.dataset.care}"]`);
      if (same) same.focus({ preventScroll: true });
    }));
  };
  const undo = {};
  draw();
}
