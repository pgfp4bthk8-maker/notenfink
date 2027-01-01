// Bericht für die Lehrkraft (seit 0.30.0, aus der Marktrecherche 05.12.2026: Übe-Protokolle wie bei SmartMusic,
// hier ohne Konto und ohne Cloud). Eine Seite zum Drucken oder „Als PDF sichern“ (iPad: Teilen → Drucken):
// Übe-Zeit je Woche, geübte Stücke mit dem besten Ergebnis im Zeitraum, schwierige Töne, Lernstand.
// Alles wird nur aus den Daten auf dem Gerät gebaut und nirgends hingeschickt. Die Notiz wird nicht gespeichert.

import { weekSummary, problemNotes, unlockedStage, currentStage, earState, songResult, dayKey } from './store.js';
import { STAGES } from './exercises.js';
import { EAR_TYPES, earMax, earLevelText } from './ear.js';
import { REASON_TEXT, LEVELS } from './judge.js';
import { noteName } from './pitch.js';

export const REPORT_WEEKS = [1, 2, 4, 8];
const BLITZ_REASON = { falsch: 'im Noten-Blitz verwechselt', hilfe: 'im Noten-Blitz erst mit Hilfe' };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (k) => `${Number(k.slice(8, 10))}.${Number(k.slice(5, 7))}.`;
const dayLong = (k) => `${day(k)}${k.slice(0, 4)}`;
const pct = (x) => `${Math.round(x * 100)} %`;
const LEVEL_NAME = { locker: 'locker', normal: 'normal', streng: 'streng' };

/** Daten des Berichts: die letzten `weeks` Wochen (Montag bis Sonntag), die laufende eingeschlossen */
export function reportData(d, p, weeks, titleOf, today = new Date()) {
  const list = [];
  for (let k = weeks - 1; k >= 0; k--) { const t = new Date(today); t.setDate(t.getDate() - 7 * k); list.push(weekSummary(d, p.id, t)); }
  const from = list[0].from, to = dayKey(today);
  const log = d.log.filter((e) => e.p === p.id && e.day >= from && e.day <= to);
  const bySong = {};
  log.forEach((e) => {
    const s = bySong[e.song] || (bySong[e.song] = { id: e.song, runs: 0, ms: 0, best: null, last: e.day });
    s.runs++;
    s.ms += e.ms || 0;
    if (e.day > s.last) s.last = e.day;
    if (e.total) {
      const share = e.ok / e.total;
      if (!s.best || share > s.best.share + 1e-9 || (Math.abs(share - s.best.share) < 1e-9 && e.tempo > s.best.tempo)) s.best = { share, tempo: e.tempo, level: e.level };
    }
  });
  const songs = Object.values(bySong).sort((a, b) => b.ms - a.ms)
    .map((s) => ({ ...s, title: titleOf(s.id), minutes: Math.round(s.ms / 60000), stars: songResult(d, p.id, s.id).stars || 0 }));
  return {
    weeks: list,
    from,
    to,
    days: new Set(log.map((e) => e.day)).size,
    minutes: Math.round(log.reduce((s, e) => s + (e.ms || 0), 0) / 60000),
    runs: log.length,
    songs,
    problems: problemNotes(d, p.id),
  };
}

/** Seite #/bericht. env = { profile, getState, titleOf, instrumentName } → Aufräum-Funktion */
export function viewReport(root, env) {
  const p = env.profile;
  if (!p) { root.innerHTML = '<main class="ear"><p><a href="#/">‹ Lieder</a></p><p>Erst ein Profil anlegen.</p></main>'; return () => {}; }
  let weeks = 4, note = '';
  const draw = () => {
    const d = env.getState();
    const r = reportData(d, p, weeks, env.titleOf);
    const stage = currentStage(p), top = unlockedStage(p);
    const perWeek = r.weeks.map((w) => `<tr><td>${day(w.from)} – ${day(w.to)}</td><td>${w.minutes} Min.</td><td>${w.days}</td><td>${w.runs}</td></tr>`).join('');
    const songs = r.songs.length ? `<table class="rp-table">
        <thead><tr><th>Stück / Übung</th><th>Durchgänge</th><th>Minuten</th><th>Bestes Ergebnis im Zeitraum</th><th>Zuletzt</th></tr></thead>
        <tbody>${r.songs.map((s) => `<tr><td>${esc(s.title)}</td><td>${s.runs}</td><td>${s.minutes}</td>
          <td>${s.best ? `${pct(s.best.share)} richtig${/^(blitz|ohr|quiz|inst|dirigent)-/.test(s.id) ? '' : ` · Tempo ${s.best.tempo} %`}${s.best.level ? ` · ${esc(LEVEL_NAME[s.best.level] || s.best.level)}` : ''}` : '<span class="muted">ohne Bewertung</span>'}</td>
          <td>${day(s.last)}</td></tr>`).join('')}</tbody></table>`
      : '<p class="muted">In diesem Zeitraum wurde nichts geübt.</p>';
    const probs = r.problems.length ? `<ul class="rp-list">${r.problems.map((x) => `<li><b>${esc(noteName(x.midi))}</b> – ${pct(x.share)} daneben
        (${Math.round(x.n)}× gespielt)${x.reason ? `, meist ${esc(REASON_TEXT[x.reason] || BLITZ_REASON[x.reason] || x.reason)}` : ''}</li>`).join('')}</ul>`
      : '<p class="muted">Keine Töne, die auffällig oft danebengehen.</p>';
    const ear = EAR_TYPES.map((t) => { const e = earState(p, t.id, earMax(t.id)); return `<li>${esc(t.title)}: Stufe ${e.top} von ${earMax(t.id)} – ${esc(earLevelText(t.id, e.top))}</li>`; }).join('');
    const lv = LEVELS[p.level] ? p.level : 'locker';
    root.innerHTML = `
      <header class="bar no-print">
        <a class="back" href="#/profile" aria-label="Zurück zu Wer übt?">‹ Wer übt?</a>
        <h1 class="bar-title">📄 Bericht für die Lehrkraft</h1>
      </header>
      <div class="panel no-print rp-tools">
        <label>Zeitraum <select id="rp-weeks">${REPORT_WEEKS.map((n) => `<option value="${n}"${n === weeks ? ' selected' : ''}>${n === 1 ? 'diese Woche' : `letzte ${n} Wochen`}</option>`).join('')}</select></label>
        <button class="btn" id="rp-print" type="button">🖨 Drucken / als PDF sichern</button>
        <p class="muted small">Am iPad: Drucken öffnet die Druckvorschau – dort über „Teilen“ als PDF sichern oder per Mail schicken. Der Bericht bleibt sonst nur auf diesem Gerät.</p>
      </div>
      <main class="report">
        <h1>Übe-Bericht: ${esc(p.name)}</h1>
        <p class="rp-sub">${esc(env.instrumentName)} · ${dayLong(r.from)} bis ${dayLong(r.to)} · erstellt mit Notenfink</p>
        <section>
          <h2>Übe-Zeit</h2>
          <div class="rp-sum"><div><b>${r.minutes}</b> Minuten</div><div><b>${r.days}</b> Tage geübt</div><div><b>${r.runs}</b> Durchgänge</div>
            <div><b>${Math.round(r.minutes / weeks)}</b> Min. pro Woche</div></div>
          <table class="rp-table"><thead><tr><th>Woche</th><th>Zeit</th><th>Tage</th><th>Durchgänge</th></tr></thead><tbody>${perWeek}</tbody></table>
          <p class="muted small">Gezählt wird die Zeit, in der in der App gespielt wurde (Lieder, Übungen, Gehör, Noten-Blitz, Aufwärmen) – Üben ohne App fehlt.</p>
        </section>
        <section>
          <h2>Geübte Stücke und Übungen</h2>
          ${songs}
          <p class="muted small">„richtig“ = Anteil der Noten, die die App beim Zuhören als richtig erkannt hat (Tonhöhe, Einsatz, Länge),
            Strenge der Bewertung: ${esc(LEVEL_NAME[lv])}. Tempo in Prozent des Zieltempos.</p>
        </section>
        <section>
          <h2>Schwierige Töne</h2>
          ${probs}
        </section>
        <section>
          <h2>Lernstand in der App</h2>
          <ul class="rp-list">
            <li>Lernpfad: übt an Stufe ${stage} (${esc(STAGES[stage - 1] ? STAGES[stage - 1].title : '')}), freigeschaltet bis Stufe ${top}</li>
            ${ear}
          </ul>
        </section>
        <section>
          <h2>Notiz</h2>
          <textarea id="rp-note" class="no-print" rows="4" placeholder="Fragen oder Beobachtungen für die Lehrkraft (wird mitgedruckt, aber nicht gespeichert)">${esc(note)}</textarea>
          <p class="rp-note-print">${esc(note) || '&nbsp;'}</p>
        </section>
      </main>`;
    root.querySelector('#rp-weeks').addEventListener('change', (e) => { weeks = Number(e.target.value) || 4; draw(); });
    root.querySelector('#rp-note').addEventListener('input', (e) => { note = e.target.value; root.querySelector('.rp-note-print').textContent = note; });
    root.querySelector('#rp-print').addEventListener('click', () => window.print());
  };
  draw();
  document.body.classList.add('printing-report');
  return () => document.body.classList.remove('printing-report');
}
