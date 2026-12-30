// Feier-Fenster (seit 0.68.0, Plan docs/plan-feier-fenster.md, Nutzer-Entscheidungen 19.12.2026)
//
// Erreicht das Kind einen Meilenstein, feiert die App ihn gleich nach der Übung mit einem großen Fenster:
// Fink mit der neuen Sache, Konfetti, Jubel-Pfiff (abschaltbar, Einstellung cheerSound), je Meilenstein eine Karte
// mit „Weiter“. Nie während des Spielens (Regel 2) – die Ansichten rufen showCheer() erst, wenn das Ergebnis steht.
//
// Was neu ist, ergibt der Vergleich vorher/nachher in derselben Speicher-Transaktion (kein neues Feld im Speicher):
//   mutate((d) => { const b = cheerBefore(d, pid); …eintragen…; cards = cheerAfter(b, d, pid, { stage }); })
// cheerAfter() trägt dabei auch die neu verdienten Album-Sachen ein (earnItems).

import { wholeStars, goalProgress, mutate, getState } from './store.js';
import { earnItems, finchLook, toggleWear, setFeather, featherColors, finchState } from './album.js';
import { xmasSeason, treeBalls, treeSvg, MAX_BALLS, EXTRAS, giftCount } from './xmas.js';
import { silvesterSeason, eventStars, silvesterCrossed } from './silvester.js';
import { reiseAfter, ortSvg } from './reise.js';
import { finchSvg, setFinchWear } from './finch.js';
import { createWhistle } from './ear.js';
import { loadSettings } from './settings.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BALL_STEP = 10;   // Weihnachtskugeln: bei jeder 10. Kugel groß feiern (Nutzer-Entscheidung)

/** Stand vor dem Eintragen (in mutate aufrufen) */
export function cheerBefore(d, pid) {
  const p = d.profiles.find((x) => x.id === pid);
  const g = p ? goalProgress(d, p) : null;
  return { stars: wholeStars(d, pid), goal: !!(g && g.done), event: silvesterSeason() ? eventStars(d, pid) : null };
}

/**
 * Nach dem Eintragen (in mutate aufrufen): Album-Sachen verdienen und die Karten fürs Feier-Fenster bauen.
 * stage = { label (z. B. „Stufe 4“), title, href, link } – neue Stufe, kennt nur die Ansicht.
 * → Karten [{ kicker, title, text, pic, action?, link? }]
 */
export function cheerAfter(before, d, pid, { stage = null } = {}) {
  const items = earnItems(d, pid);
  const p = d.profiles.find((x) => x.id === pid);
  if (!p || !before) return [];
  const stars = wholeStars(d, pid);
  const look = finchLook(p, stars);
  const cards = [];
  if (stage) {
    cards.push({ kicker: '✨ Neue Stufe!', title: `${stage.label} ist frei`, text: stage.title || '',
      pic: `<div class="ch-signed">${finchSvg(230, 'happy', look)}<span class="ch-sign">${esc(stage.label)}</span></div>`,
      link: stage.href ? { href: stage.href, label: stage.link || 'Stufe ansehen ›' } : null });
  }
  items.forEach((it) => {
    cards.push({ kicker: '🎁 Neu für deinen Fink!', title: it.name, text: `Geschafft: ${it.text}`,
      pic: finchSvg(250, 'happy', { ...look, [it.slot]: it.id }),
      action: { label: it.slot === 'ort' ? 'Gleich aufstellen' : 'Gleich anziehen', done: it.slot === 'ort' ? '✓ Steht schon!' : '✓ Angezogen!',
        run: (dd) => { const f = finchState(dd.profiles.find((x) => x.id === pid)); if (f.wear[it.slot] !== it.id) toggleWear(dd, pid, it.id); } },
      link: { href: '#/album', label: 'Ins Album ›' } });
  });
  const had = featherColors(before.stars).length;
  featherColors(stars).slice(had).forEach((f) => {
    cards.push({ kicker: '🎨 Neue Federfarbe!', title: f.name, text: `Für ${f.at} Sterne – so sieht dein Fink darin aus.`,
      pic: finchSvg(250, 'happy', { ...look, farbe: f.id }),
      action: { label: 'Gleich umfärben', done: '✓ Umgefärbt!', run: (dd) => setFeather(dd, pid, f.id) },
      link: { href: '#/album', label: 'Ins Album ›' } });
  });
  const g = goalProgress(d, p);
  if (g && g.done && !before.goal) {
    const parts = [g.goal.minutes ? `${g.w.minutes} Minuten` : '', g.goal.days ? `an ${g.w.days} Tagen` : ''].filter(Boolean).join(' ');
    cards.push({ kicker: '🏁 Wochenziel geschafft!', title: 'Super geübt diese Woche!', text: parts ? `Du hast ${parts} geübt.` : '',
      pic: `<div class="ch-signed">${finchSvg(230, 'happy', look)}<span class="ch-sign">🏁</span></div>` });
  }
  // Silvester-Feuerwerk (seit 0.77.0): neue Raketen-Formen und Überraschungen
  if (before.event != null && silvesterSeason()) {
    silvesterCrossed(before.event, eventStars(d, pid)).forEach((u) => cards.push({ kicker: '🎆 Neu für dein Feuerwerk!', title: u.name,
      text: `Für ${u.need} neue Sterne seit Weihnachten.`, pic: `<div class="ch-signed">${finchSvg(230, 'happy', look)}<span class="ch-sign">${u.icon}</span></div>`,
      link: { href: '#/silvester', label: 'Zum Feuerwerk ›' } }));
  }
  // Finken-Reise (seit 0.78.0): Ankunft an einem neuen Ort, goldener Stempel, Glücksfeder
  const trip = reiseAfter(d, pid);
  trip.gold.forEach((o) => cards.push({ kicker: '🏅 Goldener Stempel!', title: o.name, text: `${o.friend} klatscht für dich!`,
    pic: `<div class="ch-tree">${ortSvg(o)}</div>`, link: { href: '#/reise', label: 'Zur Landkarte ›' } }));
  trip.arrived.forEach((o) => cards.push({ kicker: '🗺️ Dein Fink ist angekommen!', title: o.name, text: `${o.friend} wartet schon. Auf der Karte liegt eine Postkarte für dich.`,
    pic: `<div class="ch-tree">${ortSvg(o)}</div>`, link: { href: '#/reise', label: 'Zur Postkarte ›' } }));
  if (trip.feathers) cards.push({ kicker: '🪶 Glücksfeder gefunden!', title: trip.feathers === 1 ? 'Eine Glücksfeder vom Mond' : `${trip.feathers} Glücksfedern vom Mond`, text: 'Dein Fink fliegt immer weiter.',
    pic: `<div class="ch-signed">${finchSvg(230, 'happy', look)}<span class="ch-sign">🪶</span></div>`, link: { href: '#/reise', label: 'Zur Landkarte ›' } });
  if (xmasSeason()) {
    const tree = () => `<div class="ch-tree">${treeBallsSvg(p, stars, before.stars)}</div>`;
    // Winterwelt-Stufen (Baum voll, Schneemann …) und Geschenke ab 110 Sternen
    const extras = EXTRAS.filter((e) => e.id !== 'geschenke' && before.stars < e.need && stars >= e.need);
    const ballsBefore = Math.min(MAX_BALLS, before.stars), ballsNow = Math.min(MAX_BALLS, stars);
    const tens = Math.floor(ballsNow / BALL_STEP) - Math.floor(ballsBefore / BALL_STEP);
    if (tens > 0 && !extras.some((e) => e.id === 'baum')) {
      cards.push({ kicker: '🎄 Neue Kugeln!', title: `${Math.floor(ballsNow / BALL_STEP) * BALL_STEP} Kugeln für deinen Baum`,
        text: 'Such dir aus, wo sie hängen sollen, und gib ihnen Farben.', pic: tree(), link: { href: '#/album', label: 'Jetzt schmücken ›' } });
    }
    extras.forEach((e) => cards.push({ kicker: '❄️ Neu in deiner Winterwelt!', title: `${e.icon} ${e.name}`, text: `Für ${e.need} Sterne.`,
      pic: tree(), link: { href: '#/album', label: 'Ansehen ›' } }));
    const gifts = giftCount(stars) - giftCount(before.stars);
    if (gifts > 0) {
      cards.push({ kicker: '❄️ Neu in deiner Winterwelt!', title: gifts === 1 ? '🎁 Ein neues Geschenk' : `🎁 ${gifts} neue Geschenke`,
        text: 'Unter deinem Baum liegt etwas mehr.', pic: tree(), link: { href: '#/album', label: 'Ansehen ›' } });
    }
  }
  return cards;
}

// Baum mit den Kugeln seit vorher leuchtend
function treeBallsSvg(p, stars, before) {
  const balls = treeBalls(p, stars);
  return treeSvg(balls, { fresh: Math.max(0, balls.length - Math.min(MAX_BALLS, before)), stars });
}

// ---------- Jubel-Pfiff ----------
// Safari gibt Töne nur frei, wenn der AudioContext in einem Fingertipp entsteht. Deshalb wird er beim ersten Antippen
// irgendwo in der App angelegt (primeCheer, in app.js angemeldet) und läuft danach still weiter.
let whistle = null;
export function primeCheer() {
  if (whistle || !loadSettings().cheerSound) return;
  whistle = createWhistle({ transpose: 0, shift: 0 }).catch(() => { whistle = null; return null; });
}
/** Ton-Kanal des Pfiffs schließen (seit 0.78.1, wenn das Mikrofon stumm bleibt); der nächste Fingertipp legt ihn neu an */
export function quietCheer() {
  const w = whistle;
  whistle = null;
  if (w) w.then((x) => { if (x) x.close(); }).catch(() => {});
}
// Kurzes Jubeln aufwärts: g'' c''' e''' g''' (Vogel, unter 1 s), notiert = klingend
const JUBEL = [{ m: 79, at: 0, dur: 110 }, { m: 84, at: 120, dur: 110 }, { m: 88, at: 240, dur: 110 }, { m: 91, at: 360, dur: 420 },
  { m: 88, at: 800, dur: 90, vol: 0.7 }, { m: 91, at: 900, dur: 380 }];
async function jubel() {
  if (!whistle || !loadSettings().cheerSound) return;
  try { const w = await whistle; if (!w) return; await w.resume(); w.play(JUBEL, 60); } catch (e) { /* ohne Ton weiter */ }
}

// ---------- Fenster ----------
const CONFETTI = ['#f2a33a', '#3b6fd8', '#1f9d4c', '#e8505b', '#f2d03a', '#9b59b6', '#2bb3c0'];
function confettiHtml(n = 44) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const left = (i * 37 + 11) % 100, delay = ((i * 53) % 90) / 100, dur = 2.2 + ((i * 29) % 12) / 10;
    const rot = (i * 67) % 360, w = 8 + (i % 3) * 3, round = i % 4 === 0;
    out += `<i style="left:${left}%;--y:${(i * 41) % 90}%;--d:${delay}s;--t:${dur}s;--r:${rot}deg;width:${w}px;height:${round ? w : w * 1.8}px;`
      + `background:${CONFETTI[i % CONFETTI.length]};${round ? 'border-radius:50%;' : ''}"></i>`;
  }
  return out;
}

let open = null;   // nur ein Feier-Fenster gleichzeitig
/**
 * Karten nacheinander zeigen. pid = Profil (für „Gleich anziehen“). → Promise, wenn alle weg sind.
 * Schließt sich beim Ansichtswechsel von selbst.
 */
export function showCheer(cards, pid) {
  if (!cards || !cards.length) return Promise.resolve();
  if (open) { open.add(cards); return open.promise; }
  const list = cards.slice();
  let idx = 0, resolve;
  const promise = new Promise((r) => { resolve = r; });
  const el = document.createElement('div');
  el.className = 'cheer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  document.body.appendChild(el);
  const close = () => {
    if (!open) return;
    open = null;
    window.removeEventListener('hashchange', close);
    el.remove();
    resolve();
  };
  window.addEventListener('hashchange', close);
  open = { add: (more) => { list.push(...more); draw(); }, promise };

  function draw() {
    const c = list[idx];
    const dots = list.length > 1 ? `<div class="ch-dots" aria-label="Karte ${idx + 1} von ${list.length}">${list.map((_, i) => `<span class="${i === idx ? 'on' : ''}"></span>`).join('')}</div>` : '';
    el.innerHTML = `<div class="ch-confetti" aria-hidden="true">${confettiHtml()}</div>
      <div class="ch-box">
        ${dots}
        <p class="ch-kicker">${esc(c.kicker)}</p>
        <h2 class="ch-title">${esc(c.title)}</h2>
        <div class="ch-pic">${c.pic || ''}</div>
        ${c.text ? `<p class="ch-text">${esc(c.text)}</p>` : ''}
        ${c.action || c.link ? `<div class="ch-actions">
          ${c.action ? `<button class="btn ch-do" type="button">${esc(c.action.label)}</button>` : ''}
          ${c.link ? `<a class="${c.action ? 'linkish' : 'btn'} ch-link" href="${esc(c.link.href)}">${esc(c.link.label)}</a>` : ''}
        </div>` : ''}
        <button class="play ch-next" type="button">${idx + 1 < list.length ? 'Weiter ›' : 'Weiter'}</button>
      </div>`;
    const doBtn = el.querySelector('.ch-do');
    if (doBtn) doBtn.addEventListener('click', async () => {
      doBtn.disabled = true;
      try {
        await mutate((d) => c.action.run(d, pid));
        const d = getState(), p = d.profiles.find((x) => x.id === pid);
        if (p) setFinchWear(finchLook(p, wholeStars(d, pid)));
        doBtn.textContent = c.action.done;
        doBtn.classList.add('ok');
      } catch (e) { doBtn.disabled = false; }
    });
    // Link in derselben Ansicht (z. B. #/album aus dem Album) → hashchange schließt; sonst schließt der Link selbst
    const link = el.querySelector('.ch-link');
    if (link) link.addEventListener('click', () => setTimeout(close, 0));
    const next = el.querySelector('.ch-next');
    next.addEventListener('click', () => { if (++idx < list.length) draw(); else close(); });
    next.focus({ preventScroll: true });
  }
  draw();
  jubel();
  return promise;
}

