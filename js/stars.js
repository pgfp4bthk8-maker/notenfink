// Sterne erklären (seit 0.31.0, Wunsch des Nutzers: „wie du die Sterne zählst, können wir nicht nachvollziehen“).
// Die Regeln selbst stehen in store.js (starsFor: ½ 40 / 1 50 / 1½ 65 / 2 75 / 2½ 90 %, 3. Stern nur im Zieltempo); hier nur die Texte:
// was zum nächsten Stern fehlt (Ergebnis-Fenster) und die Seite #/sterne mit Regeln und „Woher kommen deine Sterne?“.

import { totalStars } from './store.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x) => `${Math.round(x * 100)} %`;
/** Sternzahl als Text mit halben Sternen (seit 0.62.0): 2.5 → „2½“, 0.5 → „½“, 226 → „226“ */
export function starNum(n) {
  const v = Number.isFinite(n) ? n : 0;
  const w = Math.floor(v + 1e-9), half = v - w >= 0.5 - 1e-9;
  return half ? (w ? `${w}½` : '½') : String(w);
}
/** „1 Stern“, „2½ Sterne“, „½ Stern“ */
export const starWord = (n) => `${starNum(n)} ${n > 0 && n <= 1 ? 'Stern' : 'Sterne'}`;

/** Drei Sterne, an, halb (seit 0.62.0) oder aus. Für alle Ansichten (vorher je Datei eine eigene Fassung). */
export function starsHtml(n, big) {
  const v = Number.isFinite(n) ? n : 0;
  return `<span class="stars${big ? ' big' : ''}" aria-label="${starNum(v)} von 3 Sternen">${[0, 1, 2].map((i) =>
    `<span class="${v >= i + 1 - 1e-9 ? 'on' : v >= i + 0.5 - 1e-9 ? 'half' : ''}">★</span>`).join('')}</span>`;
}

/** Was fehlt zum nächsten Stern? share = Anteil richtig (0…1), tempo in %. → Text oder '' (3 Sterne) */
export function nextStarText(share, tempo, help = false) {
  const s = share + 1e-9;
  if (s < 0.4) return 'Ab 40 % richtig gibt es den ersten halben Stern.';
  if (s < 0.5) return 'Ab 50 % richtig gibt es einen ganzen Stern.';
  if (s < 0.65) return 'Ab 65 % richtig gibt es 1½ Sterne.';
  if (s < 0.75) return 'Ab 75 % richtig gibt es 2 Sterne.';
  if (help) return 'Mit „🎵 Meine Stimme leise“ gibt es höchstens 2 Sterne. Ohne diese Hilfe: 2½ ab 90 % richtig, 3 im Zieltempo.';
  if (s < 0.9) return `Ab 90 % richtig gibt es 2½ Sterne${tempo >= 100 ? ' – im Zieltempo sogar 3' : ', im Zieltempo (100 %) 3'}.`;
  if (tempo < 100) return 'Den 3. Stern gibt es im Zieltempo (100 %). Schieb das Tempo nach und nach hoch.';
  return '';
}

/** Zeile fürs Ergebnis-Fenster: „44 von 46 = 96 % richtig · Tempo 85 %“ + nächster Stern + bester Durchgang */
export function starHintHtml(ok, total, tempo, earned, help = false) {
  const share = total ? ok / total : 0;
  const next = earned && earned.stars < 3 ? nextStarText(share, tempo, help) : '';
  const best = earned && earned.best > earned.stars
    ? `<br>Dein bester Durchgang hat ${starWord(earned.best)} – ${earned.best <= 1 ? 'der bleibt' : 'die bleiben'}.` : '';
  return `<p class="star-hint">${pct(share)} richtig · Tempo ${tempo} %${next ? `<br>${esc(next)}` : ''}${best}
    <br><a href="#/sterne">Wie gibt es Sterne? ›</a></p>`;
}

const RULES = `
  <table class="star-rules">
    <thead><tr><th>Noten richtig</th><th>Sterne</th></tr></thead>
    <tbody>
      <tr><td>unter 40 %</td><td>${starsHtml(0)}</td></tr>
      <tr><td>ab 40 %</td><td>${starsHtml(0.5)}</td></tr>
      <tr><td>ab 50 %</td><td>${starsHtml(1)}</td></tr>
      <tr><td>ab 65 %</td><td>${starsHtml(1.5)}</td></tr>
      <tr><td>ab 75 %</td><td>${starsHtml(2)}</td></tr>
      <tr><td>ab 90 %</td><td>${starsHtml(2.5)}</td></tr>
      <tr><td>ab 90 % <b>und</b> Tempo 100 %</td><td>${starsHtml(3)}</td></tr>
    </tbody>
  </table>
  <ul class="star-list">
    <li><b>Jedes Lied und jede Übung</b> bringt höchstens 3 Sterne. Es zählt immer dein <b>bester Durchgang</b> – nochmal spielen bringt nur mehr Sterne, wenn es besser klappt. Schlechtere Durchgänge nehmen dir nichts weg.</li>
    <li><b>Halbe Sterne</b> zeigen, dass du auf dem Weg zum nächsten ganzen bist. Im Fink-Album und am Weihnachtsbaum zählen nur ganze Sterne.</li>
    <li><b>Fast richtig</b> (gelbgrüne Noten): Der Ton stimmt, nur Einsatz, Länge oder Stimmung sind knapp daneben. Auf „locker“ zählen sie ganz, auf „normal“ und „streng“ halb.</li>
    <li><b>Der 3. Stern gibt es nur im Zieltempo.</b> Der Tempo-Regler fängt bei 85 % an – schieb ihn nach und nach auf 100 %.</li>
    <li><b>Mit Hilfe höchstens 2 Sterne:</b> Läuft im 🎧 Kopfhörer-Modus „🎵 Meine Stimme leise“ mit, hilft dir die App – dann gibt es bis zu 2 Sterne. Den 3. Stern gibt es ohne diese Hilfe.</li>
    <li><b>Die App muss zuhören</b> (Mikrofon an, Einstellungen → Zuhören). Im Warte-Modus, beim Tippen, bei „Stelle üben“ und beim Aufwärmen gibt es keine Sterne – da zählt nur die Übe-Zeit.</li>
    <li><b>Wie streng gezählt wird</b> (locker, normal, streng), steht unter Einstellungen → „Wie streng?“ – für jedes Kind extra.</li>
    <li><b>Gehör mit dem Fink</b>: gleiche Prozent-Stufen, gezählt werden die richtigen Antworten. Jede Gehör-Stufe hat ihre eigenen Sterne.</li>
    <li><b>Noten-Blitz</b>: gleiche Prozent-Stufen; den 3. Stern gibt es, wenn du im Schnitt höchstens 3 Sekunden pro Note brauchst.</li>
    <li>Die Zahl bei „Heute“ ist die <b>Summe</b> aus allen Liedern, Übungen, Gehör-Stufen und Blitz-Runden.</li>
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
      const plain = /^(ohr|blitz|quiz|inst|dirigent)-/.test(id);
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
        <h2>Deine ${starWord(total)}</h2>
        ${rows ? `<table class="star-table"><thead><tr><th>Wofür</th><th>Sterne</th><th>Bester Durchgang</th></tr></thead><tbody>${rows}</tbody></table>`
          : '<p class="muted">Noch keine Sterne – spiel ein Lied mit ▶ Los, dann geht es los.</p>'}
      </section>` : ''}
    </main>`;
  return () => {};
}
