// Sterne erklären (seit 0.31.0, Wunsch des Nutzers: „wie du die Sterne zählst, können wir nicht nachvollziehen“).
// Die Regeln selbst stehen in store.js (starsFor: 50 / 75 / 90 %, 3. Stern nur im Zieltempo); hier nur die Texte:
// was zum nächsten Stern fehlt (Ergebnis-Fenster) und die Seite #/sterne mit Regeln und „Woher kommen deine Sterne?“.

import { totalStars } from './store.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x) => `${Math.round(x * 100)} %`;
const starsHtml = (n) => `<span class="stars" aria-label="${n} von 3 Sternen">${[0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('')}</span>`;

/** Was fehlt zum nächsten Stern? share = Anteil richtig (0…1), tempo in %. → Text oder '' (3 Sterne) */
export function nextStarText(share, tempo, help = false) {
  if (share < 0.5) return 'Ab 50 % richtig gibt es den 1. Stern.';
  if (share < 0.75) return 'Ab 75 % richtig gibt es 2 Sterne.';
  if (help) return 'Den 3. Stern gibt es ohne „🎵 Meine Stimme leise“ – ab 90 % richtig im Zieltempo.';
  if (share < 0.9) return `Ab 90 % richtig gibt es 3 Sterne${tempo < 100 ? ' – im Zieltempo (100 %)' : ''}.`;
  if (tempo < 100) return 'Den 3. Stern gibt es im Zieltempo (100 %). Schieb das Tempo nach und nach hoch.';
  return '';
}

/** Zeile fürs Ergebnis-Fenster: „44 von 46 = 96 % richtig · Tempo 85 %“ + nächster Stern + bester Durchgang */
export function starHintHtml(ok, total, tempo, earned, help = false) {
  const share = total ? ok / total : 0;
  const next = earned && earned.stars < 3 ? nextStarText(share, tempo, help) : '';
  const best = earned && earned.best > earned.stars
    ? `<br>Dein bester Durchgang hat ${earned.best} ${earned.best === 1 ? 'Stern' : 'Sterne'} – ${earned.best === 1 ? 'der bleibt' : 'die bleiben'}.` : '';
  return `<p class="star-hint">${pct(share)} richtig · Tempo ${tempo} %${next ? `<br>${esc(next)}` : ''}${best}
    <br><a href="#/sterne">Wie gibt es Sterne? ›</a></p>`;
}

const RULES = `
  <table class="star-rules">
    <thead><tr><th>Noten richtig</th><th>Sterne</th></tr></thead>
    <tbody>
      <tr><td>unter 50 %</td><td>${starsHtml(0)}</td></tr>
      <tr><td>ab 50 %</td><td>${starsHtml(1)}</td></tr>
      <tr><td>ab 75 %</td><td>${starsHtml(2)}</td></tr>
      <tr><td>ab 90 % <b>und</b> Tempo 100 %</td><td>${starsHtml(3)}</td></tr>
    </tbody>
  </table>
  <ul class="star-list">
    <li><b>Jedes Lied und jede Übung</b> bringt höchstens 3 Sterne. Es zählt immer dein <b>bester Durchgang</b> – nochmal spielen bringt nur mehr Sterne, wenn es besser klappt. Schlechtere Durchgänge nehmen dir nichts weg.</li>
    <li><b>Der 3. Stern gibt es nur im Zieltempo.</b> Der Tempo-Regler fängt bei 85 % an – schieb ihn nach und nach auf 100 %.</li>
    <li><b>Mit Hilfe höchstens 2 Sterne:</b> Läuft im 🎧 Kopfhörer-Modus „🎵 Meine Stimme leise“ mit, hilft dir die App – dann gibt es bis zu 2 Sterne. Den 3. Stern gibt es ohne diese Hilfe.</li>
    <li><b>Die App muss zuhören</b> (Mikrofon an, Einstellungen → Zuhören). Im Warte-Modus, beim Tippen, bei „Stelle üben“ und beim Aufwärmen gibt es keine Sterne – da zählt nur die Übe-Zeit.</li>
    <li><b>Wie streng gezählt wird</b> (locker, normal, streng), steht unter Einstellungen → „Wie streng?“ – für jedes Kind extra.</li>
    <li><b>Gehör mit dem Fink</b>: gleiche Prozent-Stufen, gezählt werden die richtigen Antworten. Jede Gehör-Stufe hat ihre eigenen Sterne.</li>
    <li><b>Noten-Blitz</b>: gleiche Prozent-Stufen; den 3. Stern gibt es, wenn du im Schnitt höchstens 3 Sekunden pro Note brauchst.</li>
    <li>Die Zahl auf der Startseite ist die <b>Summe</b> aus allen Liedern, Übungen, Gehör-Stufen und Blitz-Runden.</li>
  </ul>`;

/** Seite #/sterne. env = { profile, getState, titleOf } → Aufräum-Funktion */
export function viewStars(root, env) {
  const p = env.profile;
  const d = env.getState();
  const res = p && d.results && d.results[p.id] ? d.results[p.id] : {};
  const rows = Object.keys(res).filter((id) => res[id] && res[id].stars > 0)
    .sort((a, b) => res[b].stars - res[a].stars || String(res[b].at || '').localeCompare(String(res[a].at || '')))
    .map((id) => {
      const r = res[id];
      const plain = /^(ohr|blitz)-/.test(id);
      const how = `${typeof r.share === 'number' ? `${pct(r.share)} richtig` : ''}${!plain && r.tempo ? ` · Tempo ${r.tempo} %` : ''}`;
      const next = !plain && r.stars < 3 && typeof r.share === 'number' ? nextStarText(r.share, r.tempo || 0, !!r.help) : '';
      return `<tr><td>${esc(env.titleOf(id))}${next ? `<br><span class="muted small">${esc(next)}</span>` : ''}</td><td>${starsHtml(r.stars)}</td><td class="muted">${esc(how)}</td></tr>`;
    }).join('');
  const total = p ? totalStars(d, p.id) : 0;
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">⭐ So gibt es Sterne</h1>
    </header>
    <main class="ear stars-page">
      <section class="panel">${RULES}</section>
      ${p ? `<section class="panel">
        <h2>Deine ${total} ${total === 1 ? 'Stern' : 'Sterne'}</h2>
        ${rows ? `<table class="star-table"><thead><tr><th>Wofür</th><th>Sterne</th><th>Bester Durchgang</th></tr></thead><tbody>${rows}</tbody></table>`
          : '<p class="muted">Noch keine Sterne – spiel ein Lied mit ▶ Los, dann geht es los.</p>'}
      </section>` : ''}
    </main>`;
  return () => {};
}
