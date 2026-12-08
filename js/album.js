// Fink-Sammelalbum (seit 0.28.0, aus der Marktrecherche 05.12.2026: Belohnungen wie bei Yousician/Simply –
// hier ohne Punkte-Shop, ohne Werbung, ohne Zeitdruck). Das Kind verdient Sachen für den Fink (Mütze, Brille,
// Mini-Trompete …) und darf ihn damit anziehen. Verdient wird aus Daten, die es schon gibt: Sterne, Übe-Tage,
// Lernstufe, Gehör, Noten-Blitz, Aufwärmen. Einmal verdient bleibt es (auch wenn der Übe-Verlauf gekürzt wird).
//
// Speicher je Profil: profile.finch = { got: { <id>: { at, seen } }, wear: { <Platz>: <id> } } – darf fehlen
// (ältere Stände, Sicherungen) und wird nur ergänzt, nie umgebaut.

import { totalStars, unlockedStage, streak } from './store.js';
import { finchSvg } from './finch.js';
import { xmasSeason, newBalls, newExtras, markBallsSeen, mountTree } from './xmas.js';

export const SLOTS = [
  { id: 'kopf', name: 'Auf dem Kopf' },
  { id: 'augen', name: 'Auf der Nase' },
  { id: 'hals', name: 'Um den Hals' },
  { id: 'hand', name: 'Zum Festhalten' },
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
];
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
    songs3: ids.filter((k) => !/^(ohr-|blitz-)/.test(k) && res[k].stars >= 3).length,
    ear,
    warmups: log.filter((e) => e.song === 'aufwaermen').length,
  };
}

/** Fink-Daten eines Profils, robust gelesen */
export function finchState(p) {
  const f = p && isObj(p.finch) ? p.finch : {};
  const got = isObj(f.got) ? f.got : {};
  const wear = {};
  if (isObj(f.wear)) SLOTS.forEach((s) => { const id = f.wear[s.id]; const it = itemById(id); if (it && it.slot === s.id && got[id]) wear[s.id] = id; });
  return { got, wear };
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
}
/** Anziehen oder (gleiche Sache nochmal) ausziehen */
export function toggleWear(d, pid, id) {
  const it = itemById(id), e = finchEntry(d, pid);
  if (!it || !e || !e.got[id]) return;
  if (e.wear[it.slot] === id) delete e.wear[it.slot];
  else e.wear[it.slot] = id;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Seite #/album. env = { profile, mutate, getState } → Aufräum-Funktion */
export function viewAlbum(root, env) {
  let p = env.profile;
  if (!p) { root.innerHTML = '<main class="ear"><p><a href="#/">‹ Lieder</a></p><p>Erst ein Profil anlegen.</p></main>'; return () => {}; }
  const newOnes = new Set(unseenItems(p).map((x) => x.id));
  // Weihnachtsbaum (seit 0.32.0, js/xmas.js): 1. Dezember bis 6. Januar, zum Prüfen #/album?weihnachten
  const xmas = xmasSeason() || /[?&]weihnachten/.test(location.hash);
  const stars = totalStars(env.getState(), p.id);
  let fresh = xmas ? newBalls(p, stars) : 0;
  let freshExtras = xmas ? newExtras(p, stars) : [];
  let treeOff = null;
  env.mutate((d) => { markSeen(d, p.id); if (xmas) markBallsSeen(d, p.id, stars); }).catch(() => {});
  const draw = () => {
    const st = finchState(p), c = albumContext(env.getState(), p.id);
    const count = ITEMS.filter((it) => st.got[it.id]).length;
    const slots = SLOTS.map((s) => {
      const cards = ITEMS.filter((it) => it.slot === s.id).map((it) => {
        const has = !!st.got[it.id], on = st.wear[s.id] === it.id;
        const [a, b] = it.need(c);
        const prog = has ? (on ? 'Trägt er gerade – nochmal tippen zum Ausziehen' : 'Antippen zum Anziehen')
          : `${it.text} · ${it.progress ? it.progress(c) : `${Math.min(a, b)} von ${b}`}`;
        return `<button type="button" class="alb-item${has ? '' : ' locked'}${on ? ' on' : ''}" data-id="${it.id}" ${has ? '' : 'disabled'}
            aria-pressed="${on}" title="${esc(has ? it.name : it.text)}">
          ${newOnes.has(it.id) ? '<span class="alb-new">Neu!</span>' : ''}
          <span class="alb-pic">${finchSvg(72, has ? 'happy' : 'normal', { [s.id]: it.id })}</span>
          <span class="alb-name">${has ? '' : '🔒 '}${esc(it.name)}</span>
          <span class="alb-meta">${esc(prog)}</span>
          ${has ? '' : `<span class="alb-bar"><i style="width:${Math.round(100 * Math.min(1, a / b))}%"></i></span>`}
        </button>`;
      }).join('');
      return `<section><h2>${esc(s.name)}</h2><div class="alb-grid">${cards}</div></section>`;
    }).join('');
    root.innerHTML = `
      <header class="bar">
        <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
        <h1 class="bar-title">🐦 Fink-Album</h1>
      </header>
      <main class="ear album">
        <div class="alb-head">
          <div class="alb-big">${finchSvg(150, 'happy', st.wear)}</div>
          <div><p class="lead"><b>${count} von ${ITEMS.length}</b> Sachen gesammelt.</p>
          <p class="muted">Üben, Sterne sammeln und dranbleiben – dann bekommt dein Fink neue Sachen. Tippe auf eine Sache, die du schon hast, und er zieht sie an.</p></div>
        </div>
        ${xmas ? '<h2>🎄 Dein Weihnachtsbaum</h2><section class="xm" id="xm-box"></section>' : ''}
        ${slots}
      </main>`;
    if (treeOff) treeOff();
    if (xmas) { treeOff = mountTree(root.querySelector('#xm-box'), { pid: p.id, getState: env.getState, mutate: env.mutate, stars, fresh, newExtras: freshExtras }); fresh = 0; freshExtras = []; }
    root.querySelectorAll('.alb-item:not(.locked)').forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.id;
      try {
        await env.mutate((d) => toggleWear(d, p.id, id));
        p = env.getState().profiles.find((x) => x.id === p.id) || p;
        env.onWear(finchState(p).wear);
      } catch (e) { /* Speicher-Problem: Hinweis steht auf der Startseite */ }
      draw();
    }));
  };
  draw();
  return () => { if (treeOff) treeOff(); };
}
