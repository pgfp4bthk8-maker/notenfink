// Notenblatt drucken oder als PDF sichern (seit 0.73.0, Issue #43): #/noten/<Lied-Id>.
// Zeigt die Noten so, wie das Instrument des Profils sie liest, schwarz auf weiß, ohne Cursor und Zählzeiten.
// Eine SVG je Notenzeile (oneSvgPerLine), damit der Seitenumbruch nie durch eine Zeile geht.
// Mitgelieferte Lieder sind gemeinfrei oder selbst geschrieben; bei eigenen Stücken steht der Hinweis wie beim Teilen.

import { showAbc, shownInfo } from './concert.js';
import { putWords } from './lyrics.js';
import { chordsForDisplay } from './chords.js';
import { instShift, loadSettings } from './settings.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** env: { id, song, hasChords, instrumentName } → Aufräum-Funktion */
export function viewPrint(root, env) {
  const { song } = env;
  const duet = song.duet && song.duet.voice !== 'C' ? song.duet : null;
  const settings = loadSettings();
  let both = false, chords = settings.chords, words = settings.words;
  const info = shownInfo(song);
  const meter = (/^M:\s*(\S+)/m.exec(song.abc) || [])[1] || '';

  root.innerHTML = `
    <header class="bar no-print">
      <a class="back" href="#/lied/${esc(encodeURIComponent(env.id))}" aria-label="Zurück zum Stück">‹ Stück</a>
      <h1 class="bar-title">🖨 Noten drucken</h1>
    </header>
    <div class="panel no-print rp-tools">
      ${duet ? `<div class="seg" id="pr-voice"><button type="button" data-both="0" class="on">Nur Stimme ${esc(duet.voice)}</button><button type="button" data-both="1">Beide Stimmen</button></div>` : ''}
      ${env.hasChords ? `<button class="chip${chords ? ' on' : ''}" id="pr-chords" type="button" aria-pressed="${chords}">🎹 Akkorde</button>` : ''}
      ${song.words ? `<button class="chip${words ? ' on' : ''}" id="pr-words" type="button" aria-pressed="${words}">💬 Liedtext</button>` : ''}
      <button class="btn" id="pr-print" type="button">🖨 Drucken / als PDF sichern</button>
      <p class="muted small">Am iPad: Drucken öffnet die Druckvorschau – dort über „Teilen“ als PDF sichern oder verschicken.</p>
      ${song.own ? '<p class="muted small">Hast du das Stück aus einem Heft abgetippt? Dann ist das Blatt nur für dich zum Üben gedacht. Gib nur weiter, was du selbst erfunden hast oder was nicht mehr geschützt ist.</p>' : ''}
    </div>
    <main class="report print-sheet">
      <h1 id="pr-title"></h1>
      <p class="rp-sub">${esc(env.instrumentName)} · ${esc(info.key)} · ${esc(meter)}-Takt · ♩ = ${Math.round(song.qpm)}</p>
      <div id="pr-notes"></div>
      <p class="pr-src">${esc(song.own ? 'Notiert mit Notenfink' : `${song.source}. Notiert mit Notenfink`)}</p>
    </main>`;
  const $ = (s) => root.querySelector(s);

  function draw() {
    $('#pr-title').textContent = both ? duet.title : song.title;
    const abc = putWords(showAbc(chordsForDisplay(both ? duet.abc : song.abc,
      { show: chords, steps: song.clef ? 0 : instShift(), notation: settings.notation })), words ? song.words : null);
    const el = $('#pr-notes');
    el.innerHTML = '';
    window.ABCJS.renderAbc(el, abc, {
      responsive: 'resize', oneSvgPerLine: true, staffwidth: 740,
      paddingtop: 6, paddingbottom: 6, paddingleft: 0, paddingright: 0,
      wrap: { minSpacing: 1.5, maxSpacing: 2.4, preferredMeasuresPerLine: 4 },
      format: { gchordfont: 'Helvetica 14 bold', annotationfont: 'Helvetica 13 bold', vocalfont: 'Helvetica 13' },
    });
  }
  if ($('#pr-voice')) $('#pr-voice').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    both = b.dataset.both === '1';
    root.querySelectorAll('#pr-voice button').forEach((x) => x.classList.toggle('on', x === b));
    draw();
  });
  if ($('#pr-chords')) $('#pr-chords').addEventListener('click', (e) => {
    chords = !chords;   // nur für dieses Blatt, die Einstellung bleibt
    e.currentTarget.classList.toggle('on', chords);
    e.currentTarget.setAttribute('aria-pressed', String(chords));
    draw();
  });
  if ($('#pr-words')) $('#pr-words').addEventListener('click', (e) => {   // nur für dieses Blatt (seit 0.109.0)
    words = !words;
    e.currentTarget.classList.toggle('on', words);
    e.currentTarget.setAttribute('aria-pressed', String(words));
    draw();
  });
  $('#pr-print').addEventListener('click', () => window.print());
  draw();
  document.body.classList.add('printing-report');
  return () => document.body.classList.remove('printing-report');
}
