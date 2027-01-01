// Fink-Sammelalbum (seit 0.28.0, aus der Marktrecherche 05.12.2026: Belohnungen wie bei Yousician/Simply –
// hier ohne Punkte-Shop, ohne Werbung, ohne Zeitdruck). Das Kind verdient Sachen für den Fink (Mütze, Brille,
// Mini-Trompete …) und darf ihn damit anziehen. Verdient wird aus Daten, die es schon gibt: Sterne, Übe-Tage,
// Lernstufe, Gehör, Noten-Blitz, Aufwärmen. Einmal verdient bleibt es (auch wenn der Übe-Verlauf gekürzt wird).
//
// Speicher je Profil: profile.finch = { got: { <id>: { at, seen } }, wear: { <Platz>: <id> } } – darf fehlen
// (ältere Stände, Sicherungen) und wird nur ergänzt, nie umgebaut.
// Zweite Seite (seit 0.58.0, Plan docs/plan-belohnungen.md): 12 weitere Sachen (page: 2), neue Plätze Rücken und Ort,
// Federfarben ab 300 Sternen (FEATHERS). Dazu profile.finch.color (gewählte Farbe) und colorsSeen (Anzahl gesehener
// Farben, für „Neu!“) – beide dürfen fehlen.

import { wholeStars as totalStars, unlockedStage, streak } from './store.js';
import { finchSvg, featherSwatch } from './finch.js';
import { inst } from './settings.js';
import { silvesterSeason, eventStars } from './silvester.js';
import { reiseSeason } from './reise.js';
import { xmasSeason, treeMemory, newBalls, newExtras, markBallsSeen, mountTree } from './xmas.js';

export const SLOTS = [
  { id: 'kopf', name: 'Auf dem Kopf' },
  { id: 'augen', name: 'Auf der Nase' },
  { id: 'hals', name: 'Um den Hals' },
  { id: 'hand', name: 'Zum Festhalten' },
  { id: 'ruecken', name: 'Auf dem Rücken' },   // seit 0.58.0
  { id: 'ort', name: 'Wo dein Fink steht' },   // seit 0.58.0: Bild hinter dem Fink
];

// need(c) → [erreicht, Ziel]; c aus albumContext(). progress(c) (darf fehlen): eigener Text für den Fortschritt.
export const ITEMS = [
  { id: 'muetze', slot: 'kopf', name: 'Pudelmütze', text: 'Deinen ersten Stern bekommen', need: (c) => [c.stars, 1] },
  { id: 'fliege', slot: 'hals', name: 'Fliege', text: '10 Sterne sammeln', need: (c) => [c.stars, 10] },
  { id: 'trompete', slot: 'hand', name: 'Mini-Trompete', text: 'Lernstufe 3 freischalten', need: (c) => [c.stage, 3] },
  { id: 'schal', slot: 'hals', name: 'Schal', text: 'An 10 verschiedenen Tagen üben', need: (c) => [c.days, 10] },
  { id: 'brille', slot: 'augen', name: 'Brille', text: 'Im Noten-Blitz 3 Sterne holen', need: (c) => [c.blitz3, 1] },
  { id: 'zauberstab', slot: 'hand', name: 'Sternen-Stab', text: '30 Sterne sammeln', need: (c) => [c.stars, 30] },
  { id: 'kopfhoerer', slot: 'kopf', name: 'Kopfhörer', text: 'Beim Gehör eine Stufe 3 erreichen', need: (c) => [c.ear, 3] },
  { id: 'medaille', slot: 'hals', name: 'Medaille', text: 'Ein Lied mit 3 Sternen spielen', need: (c) => [c.songs3, 1] },
  { id: 'sonnenbrille', slot: 'augen', name: 'Sonnenbrille', text: '5-mal aufwärmen', need: (c) => [c.warmups, 5] },
  { id: 'zylinder', slot: 'kopf', name: 'Zylinder', text: '7 Tage hintereinander üben', need: (c) => [c.bestStreak, 7],
    // Seit 0.37.1: laufende Serie zeigen. Vorher stand die längste Serie da – riss sie, blieb die Anzeige
    // tagelang bei „4 von 7“ stehen, obwohl das Kind wieder übte.
    progress: (c) => `${Math.min(c.streak, 7)} von 7 Tagen${c.bestStreak > c.streak ? ` · Rekord bisher: ${c.bestStreak}` : ''}` },
  { id: 'pokal', slot: 'hand', name: 'Pokal', text: '5 Lieder mit 3 Sternen spielen', need: (c) => [c.songs3, 5] },
  { id: 'krone', slot: 'kopf', name: 'Krone', text: '100 Sterne sammeln', need: (c) => [c.stars, 100] },
  // Seite 2 (seit 0.58.0): mehr Sterne, Ausdauer, Können, Neues ausprobieren
  { id: 'notenkette', page: 2, slot: 'hals', name: 'Notenkette', text: 'Beim Gehör eine Stufe 6 erreichen', need: (c) => [c.ear, 6] },
  { id: 'piratenhut', page: 2, slot: 'kopf', name: 'Piratenhut', text: '150 Sterne sammeln', need: (c) => [c.stars, 150] },
  { id: 'rucksack', page: 2, slot: 'ruecken', name: 'Noten-Rucksack', text: 'An 20 verschiedenen Tagen üben', need: (c) => [c.days, 20] },
  { id: 'rockbrille', page: 2, slot: 'augen', name: 'Rockstar-Brille', text: 'Ein Lied auf „normal“ oder „streng“ mit 3 Sternen spielen', need: (c) => [c.strict3, 1] },
  { id: 'augenklappe', page: 2, slot: 'augen', name: 'Augenklappe', text: 'Eine Problem-Töne-Übung mit 3 Sternen spielen', need: (c) => [c.problem3, 1] },
  { id: 'freundband', page: 2, slot: 'hals', name: 'Freundschafts-Band', text: 'Ein zweistimmiges Stück mit 3 Sternen spielen', need: (c) => [c.duet3, 1] },
  { id: 'goldtrompete', page: 2, slot: 'hand', name: 'Goldene Trompete', text: '200 Sterne sammeln', need: (c) => [c.stars, 200] },
  { id: 'umhang', page: 2, slot: 'ruecken', name: 'Superhelden-Umhang', text: '14 Tage hintereinander üben', need: (c) => [c.bestStreak, 14],
    progress: (c) => `${Math.min(c.streak, 14)} von 14 Tagen${c.bestStreak > c.streak ? ` · Rekord bisher: ${c.bestStreak}` : ''}` },
  { id: 'buehne', page: 2, slot: 'ort', name: 'Bühne', text: '10 Stunden üben', need: (c) => [c.minutes, 600],
    progress: (c) => `${Math.floor(Math.min(c.minutes, 600) / 60)} Std. ${Math.min(c.minutes, 600) % 60} Min. von 10 Stunden` },
  { id: 'dirigent', page: 2, slot: 'hand', name: 'Dirigentenstab', text: 'Lernstufe 12 freischalten', need: (c) => [c.stage, 12] },
  { id: 'zauberhut', page: 2, slot: 'kopf', name: 'Zauberhut', text: '300 Sterne sammeln', need: (c) => [c.stars, 300] },
  { id: 'piratenschiff', page: 2, slot: 'ort', name: 'Piratenschiff', text: '500 Sterne sammeln', need: (c) => [c.stars, 500] },
];
// Schlagzeug und Gesang (seit 0.81.0): kein Noten-Blitz, das Schlagzeug auch kein Aufwärmen, keine Problem-Töne und Duette –
// dort gilt für dieselbe Sache ein anderes Ziel. Einmal verdient bleibt verdient.
const QUIZ = { text: 'Im Hör-Quiz 3 Sterne holen', need: (c) => [c.quiz3, 1] };
const ALT = {
  gesang: { brille: QUIZ },
  schlagzeug: {
    brille: QUIZ,
    sonnenbrille: { text: '5-mal „Gleichmäßig“ trommeln', need: (c) => [c.steady, 5] },
    augenklappe: { text: '„Vom Blatt“ mit 3 Sternen trommeln', need: (c) => [c.drumSight3, 1] },
    freundband: { text: 'Ein Trommel-Stück mit 3 Sternen spielen', need: (c) => [c.drumPiece3, 1] },
  },
};
ITEMS.forEach((it) => {
  const own = { text: it.text, need: it.need };
  const now = () => (ALT[inst().id] || {})[it.id] || own;
  Object.defineProperty(it, 'text', { get: () => now().text });
  Object.defineProperty(it, 'need', { get: () => now().need });
});
export const pageOf = (it) => it.page || 1;

// Federfarben (seit 0.58.0): ab 300 Sternen alle 50 Sterne eine neue, frei wählbar. Die Farben selbst stehen in finch.js.
export const FEATHERS = [
  { id: 'gold', name: 'Gold', at: 300 }, { id: 'himmel', name: 'Himmelblau', at: 350 }, { id: 'wald', name: 'Waldgrün', at: 400 },
  { id: 'nacht', name: 'Nachtblau', at: 450 }, { id: 'flamingo', name: 'Flamingo', at: 500 }, { id: 'lila', name: 'Lila', at: 550 },
  { id: 'feuer', name: 'Feuerrot', at: 600 }, { id: 'schnee', name: 'Schneeweiß', at: 650 }, { id: 'tuerkis', name: 'Türkis', at: 700 },
  { id: 'schoko', name: 'Schoko', at: 750 }, { id: 'silber', name: 'Silber', at: 800 }, { id: 'regenbogen', name: 'Regenbogen', at: 850 },
];
export const featherColors = (stars) => FEATHERS.filter((f) => stars >= f.at);
const nextFeather = (stars) => FEATHERS.find((f) => stars < f.at) || null;
export const itemById = (id) => ITEMS.find((x) => x.id === id) || null;

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const posInt = (x) => (Number.isInteger(x) && x > 0 ? x : 0);

// Längste Folge von Übe-Tagen im Verlauf (Tage als JJJJ-MM-TT)
function longestRun(days) {
  const list = [...days].sort();
  let best = 0, run = 0, prev = null;
  list.forEach((k) => {
    const t = Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
    run = prev !== null && t - prev === 86400000 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  });
  return best;
}

/** Zahlen, aus denen verdient wird */
export function albumContext(d, pid) {
  const p = d.profiles.find((x) => x.id === pid) || null;
  const res = (isObj(d.results) && d.results[pid]) || {};
  const log = (Array.isArray(d.log) ? d.log : []).filter((e) => e && e.p === pid);
  const days = new Set(log.map((e) => e.day).filter((k) => typeof k === 'string' && k.length === 10));
  const ids = Object.keys(res);
  const ear = p && isObj(p.ear) ? Math.max(0, ...Object.keys(p.ear).map((k) => (isObj(p.ear[k]) ? Math.max(posInt(p.ear[k].top), posInt(p.ear[k].level)) : 0))) : 0;
  return {
    stars: totalStars(d, pid),
    stage: unlockedStage(p),
    days: days.size,
    bestStreak: longestRun(days),
    streak: streak({ log }, pid).days,   // laufende Serie (heute noch nicht geübt → bis gestern)
    blitz3: ids.filter((k) => k.startsWith('blitz-') && res[k].stars >= 3).length,
    // „Lied“ = alles, was kein Gehör-, Blitz- oder Aufwärm-Ergebnis ist (auch Übungen und eigene Stücke)
    songs3: ids.filter((k) => !/^(ohr-|blitz-|quiz-|inst-|dirigent-)/.test(k) && res[k].stars >= 3).length,
    ear,
    warmups: log.filter((e) => e.song === 'aufwaermen').length,
    // seit 0.58.0
    strict3: ids.filter((k) => !/^(ohr-|blitz-|quiz-|inst-|dirigent-)/.test(k) && res[k].stars >= 3 && (res[k].level === 'normal' || res[k].level === 'streng')).length,
    problem3: ids.filter((k) => k.startsWith('pt-') && res[k].stars >= 3).length,
    duet3: ids.filter((k) => k.startsWith('zw-') && res[k].stars >= 3).length,
    // seit 0.81.0 (Schlagzeug, Gesang)
    quiz3: ids.filter((k) => k.startsWith('ohr-quiz-') && res[k].stars >= 3).length,
    steady: log.filter((e) => /^tr-\d+-muster$/.test(e.song)).length,
    drumSight3: ids.filter((k) => /^tr-\d+-blatt$/.test(k) && res[k].stars >= 3).length,
    drumPiece3: ids.filter((k) => k.startsWith('tr-st-') && res[k].stars >= 3).length,
    minutes: Math.floor(log.reduce((sum, e) => sum + (Number.isFinite(e.ms) && e.ms > 0 ? e.ms : 0), 0) / 60000),
  };
}

/** Fink-Daten eines Profils, robust gelesen */
export function finchState(p) {
  const f = p && isObj(p.finch) ? p.finch : {};
  const got = isObj(f.got) ? f.got : {};
  const wear = {};
  if (isObj(f.wear)) SLOTS.forEach((s) => { const id = f.wear[s.id]; const it = itemById(id); if (it && it.slot === s.id && got[id]) wear[s.id] = id; });
  // Federfarbe: gilt nur, wenn sie zu den Sternen passt (stars fehlt → ungeprüft, z. B. beim Zeichnen ohne Daten)
  return { got, wear, color: typeof f.color === 'string' && FEATHERS.some((x) => x.id === f.color) ? f.color : '',
    colorsSeen: posInt(f.colorsSeen) };
}
/** Was der Fink trägt, mit gültiger Federfarbe (farbe) – für finchSvg/setFinchWear */
export function finchLook(p, stars) {
  const st = finchState(p);
  const ok = st.color && featherColors(stars).some((x) => x.id === st.color);
  return ok ? { ...st.wear, farbe: st.color } : { ...st.wear };
}
/** Neue Federfarben seit dem letzten Album-Besuch */
export const newFeathers = (p, stars) => Math.max(0, featherColors(stars).length - finchState(p).colorsSeen);
export function setFeather(d, pid, id) {
  const e = finchEntry(d, pid);
  if (!e) return;
  if (id && FEATHERS.some((x) => x.id === id)) e.color = id; else delete e.color;
}
function finchEntry(d, pid) {
  const p = d.profiles.find((x) => x.id === pid);
  if (!p) return null;
  if (!isObj(p.finch)) p.finch = {};
  if (!isObj(p.finch.got)) p.finch.got = {};
  if (!isObj(p.finch.wear)) p.finch.wear = {};
  return p.finch;
}

/** Neu Verdientes eintragen (in mutate aufrufen). → Liste der neuen Sachen */
export function earnItems(d, pid) {
  const c = albumContext(d, pid);
  const f = d.profiles.find((x) => x.id === pid);
  if (!f) return [];
  const got = finchState(f).got;
  const fresh = ITEMS.filter((it) => !got[it.id] && (() => { const [a, b] = it.need(c); return a >= b; })());
  if (!fresh.length) return [];
  const e = finchEntry(d, pid);
  const at = new Date().toISOString();
  fresh.forEach((it) => { e.got[it.id] = { at, seen: false }; });
  return fresh;
}
/** Verdiente, aber im Album noch nicht angeschaute Sachen */
export const unseenItems = (p) => { const got = finchState(p).got; return ITEMS.filter((it) => got[it.id] && !got[it.id].seen); };
export function markSeen(d, pid) {
  const e = finchEntry(d, pid);
  if (e) Object.keys(e.got).forEach((k) => { if (isObj(e.got[k])) e.got[k].seen = true; });
  if (e) { const n = featherColors(totalStars(d, pid)).length; if (n > posInt(e.colorsSeen)) e.colorsSeen = n; }
}
/** Was der Fink als Nächstes bekommt: die Sache, die am nächsten am Ziel ist (Seite 1 zuerst) → { item, percent, progress } | null */
export function nextGoal(d, p) {
  const got = finchState(p).got, c = albumContext(d, p.id);
  const list = ITEMS.filter((it) => !got[it.id]).map((item) => {
    const [a, b] = item.need(c);
    return { item, share: Math.min(1, a / b), percent: Math.round(100 * Math.min(1, a / b)), progress: item.progress ? item.progress(c) : `${Math.min(a, b)} von ${b}` };
  });
  return list.sort((x, y) => pageOf(x.item) - pageOf(y.item) || y.share - x.share)[0] || null;
}
/** Anziehen oder (gleiche Sache nochmal) ausziehen */
export function toggleWear(d, pid, id) {
  const it = itemById(id), e = finchEntry(d, pid);
  if (!it || !e || !e.got[id]) return;
  if (e.wear[it.slot] === id) delete e.wear[it.slot];
  else e.wear[it.slot] = id;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Seite #/album. env = { profile, mutate, getState, onWear } → Aufräum-Funktion */
export function viewAlbum(root, env) {
  let p = env.profile;
  if (!p) { root.innerHTML = '<main class="ear"><p><a href="#/">‹ Lieder</a></p><p>Erst ein Profil anlegen.</p></main>'; return () => {}; }
  const newOnes = new Set(unseenItems(p).map((x) => x.id));
  const featherNew = newFeathers(p, totalStars(env.getState(), p.id));
  const colorsSeen0 = finchState(p).colorsSeen;   // vor markSeen gemerkt, für „Neu!“ bei den Farben
  // Seite 1, 2 oder Federfarben (seit 0.58.0). Start: wo es Neues gibt, sonst die erste nicht volle Seite
  const got0 = finchState(p).got;
  const full1 = ITEMS.filter((it) => pageOf(it) === 1).every((it) => got0[it.id]);
  let page = [...newOnes].some((id) => pageOf(itemById(id)) === 2) ? 2 : newOnes.size ? 1 : featherNew ? 3 : full1 ? 2 : 1;
  if (/[?&]farben/.test(location.hash)) page = 3;   // Link „Federfarben“ von „Mein Fink“ (seit 0.84.0)
  // Weihnachtsbaum (seit 0.32.0, js/xmas.js): 1. bis 26. Dezember, zum Prüfen #/album?weihnachten
  const xmas = xmasSeason() || /[?&]weihnachten/.test(location.hash);
  const stars = totalStars(env.getState(), p.id);
  let fresh = xmas ? newBalls(p, stars) : 0;
  let freshExtras = xmas ? newExtras(p, stars) : [];
  const memory = xmas ? null : treeMemory(p);
  let treeOff = null;
  env.mutate((d) => { markSeen(d, p.id); if (xmas) markBallsSeen(d, p.id, stars); }).catch(() => {});
  const draw = () => {
    const st = finchState(p), c = albumContext(env.getState(), p.id);
    const look = finchLook(p, c.stars);
    const count = ITEMS.filter((it) => st.got[it.id]).length;
    const onPage = (n) => ITEMS.filter((it) => pageOf(it) === n);
    const pageCount = (n) => `${onPage(n).filter((it) => st.got[it.id]).length}/${onPage(n).length}`;
    const colors = featherColors(c.stars), next = nextFeather(c.stars);
    const slots = page === 3 ? '' : SLOTS.map((s) => {
      const cards = onPage(page).filter((it) => it.slot === s.id).map((it) => {
        const has = !!st.got[it.id], on = st.wear[s.id] === it.id;
        const [a, b] = it.need(c);
        const place = s.id === 'ort';
        const prog = has ? (on ? (place ? 'Hier steht er gerade – nochmal tippen zum Wegräumen' : 'Trägt er gerade – nochmal tippen zum Ausziehen')
          : (place ? 'Antippen – dann steht er hier' : 'Antippen zum Anziehen'))
          : `${it.text} · ${it.progress ? it.progress(c) : `${Math.min(a, b)} von ${b}`}`;
        return `<button type="button" class="alb-item${has ? '' : ' locked'}${on ? ' on' : ''}" data-id="${it.id}" ${has ? '' : 'disabled'}
            aria-pressed="${on}" title="${esc(has ? it.name : it.text)}">
          ${newOnes.has(it.id) ? '<span class="alb-new">Neu!</span>' : ''}
          <span class="alb-pic">${finchSvg(72, has ? 'happy' : 'normal', { farbe: look.farbe, [s.id]: it.id })}</span>
          <span class="alb-name">${has ? '' : '🔒 '}${esc(it.name)}</span>
          <span class="alb-meta">${esc(prog)}</span>
          ${has ? '' : `<span class="alb-bar"><i style="width:${Math.round(100 * Math.min(1, a / b))}%"></i></span>`}
        </button>`;
      }).join('');
      return cards ? `<section><h2>${esc(s.name)}</h2><div class="alb-grid">${cards}</div></section>` : '';
    }).join('');
    // Federfarben (seit 0.58.0): ab 300 Sternen alle 50 Sterne eine neue
    const feathers = page !== 3 ? '' : `<section><h2>🎨 Federfarben</h2>
      <p class="muted">${colors.length
        ? `Tippe eine Farbe an – dein Fink bekommt sie sofort. ${next ? `Nächste Farbe bei ${next.at} Sternen (noch ${next.at - c.stars}).` : 'Du hast alle Farben!'}`
        : `Ab ${FEATHERS[0].at} Sternen bekommt dein Fink alle 50 Sterne eine neue Federfarbe. Du hast ${c.stars} – noch ${FEATHERS[0].at - c.stars}.`}</p>
      <div class="alb-grid">
        <button type="button" class="alb-item alb-feather${look.farbe ? '' : ' on'}" data-color="" aria-pressed="${!look.farbe}">
          <span class="alb-pic">${featherSwatch('', 48)}</span><span class="alb-name">Wie immer</span><span class="alb-meta">Gelb</span></button>
        ${FEATHERS.map((f, i) => {
          const has = c.stars >= f.at, on = look.farbe === f.id;
          return `<button type="button" class="alb-item alb-feather${has ? '' : ' locked'}${on ? ' on' : ''}" data-color="${f.id}" ${has ? '' : 'disabled'} aria-pressed="${on}">
            ${has && i >= colorsSeen0 ? '<span class="alb-new">Neu!</span>' : ''}
            <span class="alb-pic">${featherSwatch(f.id, 48)}</span>
            <span class="alb-name">${has ? '' : '🔒 '}${esc(f.name)}</span>
            <span class="alb-meta">${has ? (on ? 'Trägt er gerade' : 'Antippen zum Färben') : `${f.at} Sterne · ${Math.min(c.stars, f.at)} von ${f.at}`}</span>
            ${has ? '' : `<span class="alb-bar"><i style="width:${Math.round(100 * Math.min(1, c.stars / f.at))}%"></i></span>`}
          </button>`;
        }).join('')}
      </div></section>`;
    const dot = (n) => (n === 3 ? featherNew : onPage(n).some((it) => newOnes.has(it.id))) ? ' <span class="alb-dot">Neu</span>' : '';
    const tabs = `<div class="alb-tabs" role="tablist">
      ${[1, 2].map((n) => `<button type="button" role="tab" class="chip${page === n ? ' on' : ''}" data-page="${n}" aria-selected="${page === n}">Seite ${n} · ${pageCount(n)}${dot(n)}</button>`).join('')}
      <button type="button" role="tab" class="chip${page === 3 ? ' on' : ''}" data-page="3" aria-selected="${page === 3}">🎨 Federfarben · ${colors.length}/${FEATHERS.length}${dot(3)}</button>
    </div>`;
    root.innerHTML = `
      <header class="bar">
        <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
        <h1 class="bar-title">🐦 Fink-Album</h1>
      </header>
      <main class="ear album">
        <div class="alb-head">
          <div class="alb-big">${finchSvg(150, 'happy', look)}</div>
          <div><p class="lead"><b>${count} von ${ITEMS.length}</b> Sachen gesammelt.</p>
          <p class="muted">Üben, Sterne sammeln und dranbleiben – dann bekommt dein Fink neue Sachen. Tippe auf eine Sache, die du schon hast, und er zieht sie an.</p></div>
        </div>
        ${tabs}
        ${slots}${feathers}
        ${reiseSeason() || p.reise ? '<h2>🗺️ Die große Reise</h2><p><a class="btn" href="#/reise">Zur Landkarte ›</a></p>' : ''}
        ${silvesterSeason() || eventStars(env.getState(), p.id) ? '<h2>🎆 Dein Silvester-Feuerwerk</h2><p><a class="btn" href="#/silvester">Zum Feuerwerk ›</a></p>' : ''}
        ${xmas ? '<h2>🎄 Dein Weihnachtsbaum</h2><section class="xm" id="xm-box"></section>'
          : memory ? `<h2>🎄 Dein Weihnachtsbaum</h2><section class="xm"><p class="muted">Eine schöne Erinnerung: So sah dein Baum an Weihnachten aus.</p><div class="xm-pic">${memory}</div></section>` : ''}
      </main>`;
    if (treeOff) treeOff();
    if (xmas) { treeOff = mountTree(root.querySelector('#xm-box'), { pid: p.id, getState: env.getState, mutate: env.mutate, stars, fresh, newExtras: freshExtras }); fresh = 0; freshExtras = []; }
    root.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => { page = Number(b.dataset.page); draw(); }));
    root.querySelectorAll('.alb-item:not(.locked)').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.id, color = b.dataset.color;
      try {
        await env.mutate((d) => (color !== undefined ? setFeather(d, p.id, color) : toggleWear(d, p.id, id)));
        p = env.getState().profiles.find((x) => x.id === p.id) || p;
        env.onWear(finchLook(p, totalStars(env.getState(), p.id)));
      } catch (e) { /* Speicher-Problem: Hinweis steht auf der Startseite */ }
      draw();
    }));
  };
  draw();
  return () => { if (treeOff) treeOff(); };
}
