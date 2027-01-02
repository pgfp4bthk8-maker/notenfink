// Klavier begleiten (seit 0.86.0, Plan docs/plan-klavier.md): Seite #/klavier/<Lied-Id>. Rechnung in js/piano-sheet.js.
// Zwei Ansichten: „Nur Akkorde“ (eigenes Gerät am Klavier) und „Noten + Akkorde“ (ein gemeinsames iPad, Noten des
// Kindes mit großen Akkorden). Die Melodie spielt die App oder ein Kind. Keine Bewertung, kein Mikrofon: Wer frei
// begleitet, spielt Umkehrungen, Durchgänge und eigene Rhythmen. „App spielt“ ist wie „Mit der App“ bei den Duetten
// die bewusste Ausnahme von Regel 2; „Ein Kind spielt“ bleibt still (nur auf Wunsch der Klick beim Einzählen).

import { trebleKind } from './pieces.js';
import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { createClicker, countInClicks } from './click.js';
import { saveSettings, songTempo } from './settings.js';
import { chordsForDisplay, formatChord, prefersFlats, abcKey } from './chords.js';
import { practiceHtml, choiceHtml, switchHtml, wirePractice } from './practice-bar.js';
import { pianoAbc } from './piano-accomp.js';
import { unrollAbc } from './jumps.js';
import { excerptAbc } from './loop.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';
import { chordSheet, stepAt, nextChange, keyName, melodyPitches, keyRange, concertMelody } from './piano-sheet.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TEMPO_START = 85;
const PER_ROW = 4;
const PIANO_VOL = 0.8;                       // Klavier beim Anhören etwas leiser als die Melodie
const VIEWS = [{ id: 'akkorde', label: '🎹 Nur Akkorde', sub: 'groß, für ein eigenes Gerät am Klavier' },
  { id: 'noten', label: '🎼 Noten + Akkorde', sub: 'für alle an einem Bildschirm' }];
const WHO = [{ id: 'app', label: '🔊 Die App', sub: 'spielt die Melodie, du begleitest' },
  { id: 'kind', label: '👫 Jemand von euch', sub: 'die App bleibt still und zeigt den Takt' }];
const shiftOf = new Map();                   // Lied → Halbtöne höher/tiefer, nur für diese Sitzung

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
/** Verschiebung ohne Oktaven, auf dem kürzesten Weg (−14 → −2) */
const near = (n) => { const x = ((n % 12) + 12) % 12; return x > 6 ? x - 12 : x; };

function sheetHtml(sheet, text) {
  const rows = [];
  let k = 0;
  while (k < sheet.measures.length) { const n = !k && sheet.measures[0].pickup ? PER_ROW + 1 : PER_ROW; rows.push([k, Math.min(sheet.measures.length, k + n)]); k += n; }
  const cell = (c, mi, ci) => `<span class="pc-chord${c.held ? ' held' : ''}" data-step="${mi}-${ci}" style="flex-grow:${Math.max(1, Math.round(c.len * 16))}">${c.chord ? esc(text(c.chord)) : '–'}</span>`;
  return { rows, html: rows.map(([a, b], ri) => `<div class="pc-row" data-row="${ri}">
      <div class="pc-melody" data-melody="${ri}" hidden></div>
      <div class="pc-bars">${sheet.measures.slice(a, b).map((m, i) => `<div class="pc-bar${m.pickup ? ' pickup' : ''}${m.repStart ? ' rep-start' : ''}${m.repEnd ? ' rep-end' : ''}">
        ${m.volta || m.marks.length ? `<small class="pc-mark">${[m.volta ? `${m.volta.join('.')}.` : '', ...m.marks].filter(Boolean).map(esc).join(' · ')}</small>` : ''}
        ${m.cells.map((c, ci) => cell(c, a + i, ci)).join('')}</div>`).join('')}${'<div class="pc-bar empty"></div>'.repeat(Math.max(0, PER_ROW - (b - a)))}</div>
    </div>`).join('') };
}

// env: { id, title, song, abc (Noten-Ansicht, evtl. mit Liedtext), inst, shift (Anzeige-Verschiebung), profile, own (Profil spielt
//        selbst dieses Instrument), settings, marks, pickerHtml, wirePicker, mutate, recordPlay, reroute }
export function viewPiano(root, env) {
  const { song, inst, settings, profile } = env;
  const key = `kl-${env.id}`;
  const view = settings.pianoView, who = settings.pianoWho;
  const chordsOnly = view === 'akkorde';
  const bassPiece = song.clef === 'bass';            // eigenes Stück im Bassschlüssel: steht schon klingend
  const tr = bassPiece ? 0 : trebleKind(song.clef) ? trebleKind(song.clef).tr : inst.transpose;         // Klang − Schrift der Melodie
  const pitches = melodyPitches(song.abc, tr);
  const [down, up] = keyRange(pitches, inst.soundRange);
  const k = chordsOnly ? Math.max(down, Math.min(up, shiftOf.get(env.id) || 0)) : 0;
  const child = near(tr);                            // Akkorde der Noten → klingend (Trompete in B: −2)
  const asWritten = !!child && settings.pianoWritten && !k;   // Klavier transponiert selbst
  const steps = (asWritten ? 0 : child) + k;
  const flats = prefersFlats(abcKey(song.abc), steps);
  const text = (c) => formatChord(c, steps, settings.notation, flats);
  const sheet = chordSheet(song.abc);
  const chordView = sheetHtml(sheet, text);
  const sounding = keyName(song, child + k);

  root.innerHTML = `
    ${practiceHtml({
    back: ['#/', 'Lieder'], title: env.title,
    how: ['Klavier', `klingt in ${sounding}`, who === 'app' ? 'die App spielt die Melodie' : 'jemand spielt die Melodie', asWritten ? `Transpose ${signed(child)}` : ''].filter(Boolean).join(' · '),
    tempo: songTempo(profile ? profile.id : '', key, TEMPO_START),
    sheet: `<h3>Wer spielt die Melodie?</h3>${choiceHtml(WHO, who, 'who')}
      <h3>Was willst du sehen?</h3>${choiceHtml(VIEWS, view, 'view')}
      ${chordsOnly ? `<div class="sw-list opts-gap">${switchHtml('pc-melody', settings.pianoMelody, '🎵 Melodie dazu', 'Kleine Noten über den Akkorden, so wie sie klingen')}</div>
      <h3>Tonart</h3>
      <div class="pc-key"><div class="stepper" role="group" aria-label="Tonart">
          <button id="key-down" type="button" aria-label="Einen Halbton tiefer"${k <= down ? ' disabled' : ''}>−</button>
          <span class="stepper-val"><b>${esc(sounding)}</b><small>${k ? `${signed(k)} Halbton${Math.abs(k) > 1 ? 'e' : ''}`.replace('Halbtone', 'Halbtöne') : `passt ${inst.neuter ? 'zum' : 'zur'} ${esc(inst.short)}`}</small></span>
          <button id="key-up" type="button" aria-label="Einen Halbton höher"${k >= up ? ' disabled' : ''}>+</button></div>
        <p class="muted small">${k ? `Verschoben passt es nicht mehr zu den Noten ${inst.neuter ? 'vom' : 'von der'} ${esc(inst.short)}.` : 'Zum Singen darf es höher oder tiefer sein.'}</p></div>` : ''}
      ${child ? `<div class="sw-list opts-gap">${switchHtml('pc-written', settings.pianoWritten, `Klavier steht auf „Transpose ${signed(child)}“`, k ? 'Gilt nur in der Tonart der Noten' : 'Dann stehen die Akkorde in der Tonart der Noten')}</div>` : ''}
      <h3>Melodie-Instrument</h3>
      <p class="muted small">Danach richten sich Tonart, Noten und Klang.</p>
      ${env.pickerHtml}`,
  })}
    <div class="song-tips"><p class="ex-tip">${who === 'app' ? '🔊 Die App zählt ein und spielt die Melodie, du begleitest, wie du magst. Bewertet wird nichts.'
      : '👫 Der Ball zählt ein, die App bleibt still. Mit zwei Geräten: gleiches Tempo einstellen und gleichzeitig auf „Los“ tippen.'}</p></div>
    ${chordsOnly ? `<main class="pc-sheet${settings.pianoMelody ? ' with-melody' : ''}" id="chords" aria-label="Akkorde">${chordView.html}</main>
      <div class="pc-hidden" aria-hidden="true"><div id="notes"></div></div>`
    : '<main class="sheet pc-notes"><div id="notes"></div></main>'}
    <p class="info hint">${asWritten ? `Die Akkorde stehen in der Tonart der Noten. Am Klavier „Transpose ${signed(child)}“ einstellen, dann passt es ${inst.neuter ? 'zum' : 'zur'} ${esc(inst.short)}.`
      : 'Die Akkorde stehen so da, wie sie klingen: Klavier ohne Transponieren spielen.'}
      „Vorspielen“ spielt die Melodie mit einfachen Klavier-Akkorden.</p>
    <p class="info"><span class="src">${esc(song.source || '')}</span></p>`;

  const $ = (s) => root.querySelector(s);
  const cleanup = [];
  const clicker = createClicker();
  cleanup.push(() => clicker.close());
  let stopMetro = null, raf = 0, startedAt = null, player = null, marked = [];
  const idle = () => !player || (player.state !== 'play' && player.state !== 'loading');
  const bar = wirePractice(root, { pid: profile ? profile.id : '', id: key, idle, reroute: env.reroute });
  cleanup.push(() => bar.close());

  // ---------- Mitlaufende Akkorde ----------
  let symEls = [];
  const elOf = (s) => {
    if (!s) return null;
    if (chordsOnly) return $(`[data-step="${s.m}-${s.c}"]`);
    // Noten-Ansicht: das Akkordsymbol über der Note; klingt ein Akkord weiter, bleibt sein Symbol markiert
    const c = sheet.measures[s.m].cells[s.c];
    return c.sym == null ? null : symEls[c.sym] || null;
  };
  const unmark = () => { marked.forEach((e) => e.classList.remove('pc-on', 'pc-next')); marked = []; };
  let shownStep = null, row = -1;
  function showStep(i) {
    if (i === shownStep) return;
    shownStep = i;
    const old = marked.filter((e) => e.classList.contains('pc-on'));
    const now = elOf(sheet.steps[i]), next = elOf(sheet.steps[nextChange(sheet, i)]);
    unmark();
    const on = now || (i >= 0 && !chordsOnly ? old[0] : null);
    if (on) { on.classList.add('pc-on'); marked.push(on); }
    if (next && next !== on) { next.classList.add('pc-next'); marked.push(next); }
  }
  // Nur Akkorde: die Zeile des nächsten Takts im Bild halten (ein Takt voraus)
  function followRow(i) {
    const s = sheet.steps[Math.min(sheet.steps.length - 1, Math.max(0, i) + 1)];
    if (!s) return;
    const r = chordView.rows.findIndex(([a, b]) => s.m >= a && s.m < b);
    if (r === row) return;
    row = r;
    const box = $(`[data-row="${r}"]`).getBoundingClientRect();
    const upper = $('#song-top').offsetHeight + 8, h = box.height + 12;
    if (box.top >= upper && box.bottom + h <= window.innerHeight) return;   // diese und die nächste Zeile sind zu sehen
    window.scrollTo({ top: window.scrollY + box.top - upper - (r ? h : 0), behavior: 'smooth' });
  }
  function run(grid) {
    const wholeMs = grid.beatMs * 4 / player.beats.len;
    row = -1; shownStep = null;
    const frame = () => {
      const i = stepAt(sheet.steps, (performance.now() - grid.musicAt) / wholeMs);
      showStep(i);
      if (chordsOnly) followRow(i);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  const halt = () => { cancelAnimationFrame(raf); raf = 0; unmark(); shownStep = null; if (stopMetro) { stopMetro(); stopMetro = null; } clicker.cancel(); $('#metro').hidden = true; };

  // ---------- Noten und Klang ----------
  player = createPlayer($('#notes'), song, {
    onGrid(g) {
      halt();
      if (!g) return;
      // Nur Akkorde: ohne Noten-Cursor ist der Ball der einzige Taktgeber – deshalb läuft er dort immer
      stopMetro = startMetro($('#metro'), g, { keepRunning: chordsOnly || settings.metro });
      if (settings.countClick) clicker.schedule(countInClicks(g));
      run(g);
    },
    onState(s, mode) {
      const busy = s === 'play' || s === 'loading', demo = mode === 'demo';
      bar.setBusy(busy);
      $('#play').textContent = busy && !demo ? (s === 'loading' ? '⏳ Lädt …' : '■ Stopp') : '▶ Los';
      $('#play').classList.toggle('stop', busy && !demo);
      $('#play').disabled = busy && demo;
      $('#demo').textContent = busy && demo ? (s === 'loading' ? '⏳ Lädt …' : '■ Stopp') : '🔊 Vorspielen';
      $('#demo').classList.toggle('stop', busy && demo);
      $('#demo').disabled = busy && !demo;
      if (!busy) finish(s === 'done');
    },
  }, chordsOnly ? { abc: chordsForDisplay(song.abc, { show: false }), transpose: inst.transpose + k, follow: false }
    : { abc: chordsForDisplay(env.abc, { show: true, steps, notation: settings.notation }), transpose: inst.transpose, words: settings.words ? song.words : null, beatMarks: settings.beatMarks, marks: env.marks, chordFont: 'Helvetica 25 bold' });
  if (!player) return () => {};
  env.onPlayer(player);
  if (!chordsOnly) symEls = [...$('#notes').querySelectorAll('.abcjs-chord')];

  // Übe-Zeit zählt nur, wenn das Kind des Profils von diesem Bildschirm spielt
  async function finish(done) {
    halt();
    const ms = startedAt ? performance.now() - startedAt : 0;
    startedAt = null;
    if (!done && ms < 20000) return;
    if (!profile || !env.own || who !== 'kind' || chordsOnly || ms < 3000) return;
    let cards = [];
    try {
      await env.mutate((d) => {
        const before = cheerBefore(d, profile.id);
        env.recordPlay(d, profile.id, { song: env.id, tempo: bar.tempo(), ms });
        cards = cheerAfter(before, d, profile.id, {});
      });
    } catch (e) { return; }
    if (!root.isConnected || !$('#msg')) return;
    $('#msg').textContent = `Die Übe-Zeit zählt für ${profile.name}.`;
    $('#msg').hidden = false;
    showCheer(cards, profile.id);
  }

  // Eigene Stücke können außerhalb des Tonumfangs liegen, für den es Klänge gibt (dann bricht abcjs ab)
  const outside = pitches.some((p) => p + k < inst.soundRange[0] || p + k > inst.soundRange[1]);
  const fail = () => {
    $('#msg').textContent = outside ? `Einige Töne liegen zu hoch oder zu tief ${inst.neuter ? 'für dieses Instrument' : `für die ${inst.short}`}. Wähle unter „Einstellen“ ein anderes Melodie-Instrument.`
      : 'Der Klang ließ sich nicht starten. Bitte noch einmal versuchen.';
    $('#msg').hidden = false;
  };
  $('#play').addEventListener('click', async () => {
    if (!idle()) { player.stop(); return; }
    $('#msg').hidden = true;
    if (settings.countClick) clicker.unlock();
    startedAt = performance.now();
    if (who === 'kind') { player.start(bar.tempo(), null); return; }
    try { await player.startDemo(bar.tempo(), { accomp: true }); } catch (e) { startedAt = null; fail(); }
  });
  $('#demo').addEventListener('click', async () => {
    if (!idle()) { player.stop(); return; }
    $('#msg').hidden = true;
    if (settings.countClick) clicker.unlock();
    const abc = pianoAbc(unrollAbc(song.abc), tr + k);
    try { await player.startDemo(bar.tempo(), abc ? { abc, voicesOff: [0], midiTranspose: tr + k, volume: PIANO_VOL, own: 1 } : {}); } catch (e) { fail(); }
  });

  // ---------- Blatt „Einstellen“ ----------
  const set = (patch) => { if (idle()) { saveSettings(patch); bar.again(); } };
  root.querySelectorAll('[data-who]').forEach((b) => b.addEventListener('click', () => set({ pianoWho: b.dataset.who })));
  root.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => set({ pianoView: b.dataset.view })));
  if ($('#pc-melody')) $('#pc-melody').addEventListener('click', () => set({ pianoMelody: !settings.pianoMelody }));
  if ($('#pc-written')) $('#pc-written').addEventListener('click', () => set({ pianoWritten: !settings.pianoWritten }));
  [['#key-down', -1], ['#key-up', 1]].forEach(([s, d]) => { if ($(s)) $(s).addEventListener('click', () => { if (idle()) { shiftOf.set(env.id, k + d); bar.again(); } }); });
  env.wirePicker(root, (choice) => { if (!idle()) return false; set({ pianoInst: choice }); return true; });

  // Kleine Melodie über jeder Akkord-Zeile
  if (chordsOnly && settings.pianoMelody) {
    const conc = concertMelody(chordsForDisplay(song.abc, { show: false }), tr + k);
    chordView.rows.forEach(([a, b], ri) => {
      const part = excerptAbc(conc, a, b - 1);
      if (!part) return;
      const el = $(`[data-melody="${ri}"]`);
      el.hidden = false;
      // Taktart nur in der ersten Zeile, Schlussstrich nur in der letzten
      const tidy = (ri ? part.replace(/^M:.*$/m, 'M:none') : part).replace(/\|\]\s*$/, ri < chordView.rows.length - 1 ? '|\n' : '|]\n');
      window.ABCJS.renderAbc(el, tidy, { responsive: 'resize', staffwidth: 860, add_classes: true, paddingtop: 0, paddingbottom: 0, paddingleft: 4, paddingright: 4, format: { stretchlast: 1 } });
    });
  }

  const onHide = () => { if (document.visibilityState === 'hidden' && !idle()) player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  cleanup.push(() => document.removeEventListener('visibilitychange', onHide));
  cleanup.push(halt);
  return () => cleanup.forEach((f) => f());
}
