// Eigenes Akkordblatt am Klavier (seit 0.103.0, Plan docs/plan-akkordblatt.md): Seite #/klavier/ab-<id>. Akkorde und Text groß,
// der Akkord läuft im Takt mit. Bewertet wird nichts und es ist kein Mikrofon offen (wie js/piano-view.js). Die Akkorde stehen so,
// wie sie klingen; ein Kapodaster vom Gitarrenblatt ist eingerechnet. „Los“ bleibt still, „Vorspielen“ spielt Klavier-Akkorde.

import { createPlayer } from './player.js';
import { startMetro } from './metronome.js';
import { createClicker, countInClicks } from './click.js';
import { songTempo } from './settings.js';
import { practiceHtml, wirePractice } from './practice-bar.js';
import { pianoAbc } from './piano-accomp.js';
import { sheetBars, chordName, SHEET_METERS } from './chord-sheet.js';
import { gridHtml } from './sheet-view.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY_MAX = 6;
const shiftOf = new Map();   // Blatt → Halbtöne höher/tiefer, nur für diese Sitzung

/** Blatt → { view (Zeilen für gridHtml), steps: [{ at, end (in Ganzen), id, c, bar, row }], abc (Klavier, Stimme 0 stumm) }; k = Halbtöne */
export function pianoSheet(sheet, k = 0) {
  const { beat16 } = SHEET_METERS[sheet.meter], view = sheetBars(sheet), steps = [], bars = [], low = { ...sheet, capo: -k };
  let at = 0, no = 0;
  view.forEach((r) => (r.bars || []).forEach((bar) => {
    bar.no = no++;
    bars.push(bar.segs.map((s) => {
      const len = s.b * beat16;
      steps.push({ at: at / 16, end: (at + len) / 16, seg: s, c: s.c, held: s.held, bar: bar.no, row: r.row });
      at += len;
      return `"${chordName(low, s.c, 'en')}"B${len}`;
    }).join(' '));
  }));
  if (!steps.length) return null;
  const lines = [];
  for (let i = 0; i < bars.length; i += 4) lines.push(`${bars.slice(i, i + 4).join(' | ')} |${i + 4 >= bars.length ? ']' : ''}`);
  return { view, steps, abc: pianoAbc(`X:1\nM:${sheet.meter}\nL:1/16\nK:C\n${lines.join('\n')}\n`, 0) };
}

/** env: { id, sheet (cleanSheet), profile, settings, onPlayer, reroute } → Aufräum-Funktion */
export function viewPianoSheet(root, env) {
  const { sheet, settings, profile } = env, key = `kl-ab-${env.id}`;
  const k = shiftOf.get(env.id) || 0, made = pianoSheet(sheet, k), low = { ...sheet, capo: -k };
  if (!made || !made.abc) { location.replace(`#/akkordblatt/${env.id}`); return () => {}; }
  const name = (c) => chordName(low, c, settings.notation), signed = k > 0 ? `+${k}` : `−${-k}`;
  root.innerHTML = `
    ${practiceHtml({
    back: ['#/', 'Lieder'], title: sheet.title,
    how: ['Klavier', `${sheet.meter}-Takt`, k ? `${signed} ${Math.abs(k) === 1 ? 'Halbton' : 'Halbtöne'}` : ''].filter(Boolean).join(' · '),
    tempo: songTempo(profile ? profile.id : '', key, 85),
    sheet: `<h3>Tonart</h3><div class="pc-key"><div class="stepper" role="group" aria-label="Tonart">
        <button id="key-down" type="button" aria-label="Einen Halbton tiefer"${k <= -KEY_MAX ? ' disabled' : ''}>−</button>
        <span class="stepper-val"><b>${k ? signed : 'Original'}</b><small>beginnt mit ${esc(name(made.steps[0].c))}</small></span>
        <button id="key-up" type="button" aria-label="Einen Halbton höher"${k >= KEY_MAX ? ' disabled' : ''}>+</button></div>
        <p class="muted small">Zum Singen darf es höher oder tiefer sein.</p></div>
      <h3>Mehr</h3><div class="btn-row"><a class="chip" href="#/akkordblatt/${esc(env.id)}">✏️ Akkordblatt bearbeiten</a></div>`,
  })}
    <div class="song-tips"><p class="ex-tip">🎹 „Los“ zählt ein und zeigt dir den Akkord, der gerade dran ist. Die App bleibt dabei still, bewertet wird nichts.</p></div>
    <main class="cs-grid pk-grid" id="grid" aria-label="Akkorde">${gridHtml(made.view, { name })}</main>
    <div class="pc-hidden" aria-hidden="true"><div id="notes"></div></div>
    <p class="info hint">Die Akkorde stehen so da, wie sie klingen: Klavier ohne Transponieren spielen.${sheet.capo0 ? ` Der Kapodaster vom Blatt (${sheet.capo0}. Bund) ist schon eingerechnet.` : ''}</p>`;

  const $ = (s) => root.querySelector(s), cells = [...root.querySelectorAll('#grid .cs-seg')];   // gleiche Reihenfolge wie steps
  const clicker = createClicker();
  let stopMetro = null, raf = 0, player = null, now = null, row = null;
  const idle = () => !player || (player.state !== 'play' && player.state !== 'loading');
  const bar = wirePractice(root, { pid: profile ? profile.id : '', id: key, idle, reroute: env.reroute });
  const unmark = () => cells.forEach((e) => e.classList.remove('pc-on', 'pc-next'));
  function show(i) {
    if (i === now) return;
    now = i;
    unmark();
    if (cells[i]) cells[i].classList.add('pc-on');
    const next = made.steps.findIndex((s, j) => j > i && (i < 0 || s.c !== made.steps[i].c));
    if (cells[next]) cells[next].classList.add('pc-next');
    // Die Zeile des nächsten Takts im Bild halten
    const cur = made.steps[Math.max(0, i)], s = made.steps.find((x) => x.bar > cur.bar && i >= 0) || cur;
    if (s.row === row) return;
    row = s.row;
    const box = $(`[data-row="${row}"]`).getBoundingClientRect(), upper = $('#song-top').offsetHeight + 8;
    if (box.top >= upper && box.bottom + box.height + 12 <= window.innerHeight) return;
    window.scrollTo({ top: window.scrollY + box.top - upper - (i < 0 ? 0 : box.height + 12), behavior: 'smooth' });
  }
  const halt = () => { cancelAnimationFrame(raf); unmark(); now = row = null; if (stopMetro) { stopMetro(); stopMetro = null; } clicker.cancel(); $('#metro').hidden = true; };
  player = createPlayer($('#notes'), { id: key, title: sheet.title, qpm: sheet.qpm, abc: made.abc }, {
    onGrid(g) {
      halt();
      if (!g) return;
      stopMetro = startMetro($('#metro'), g, { keepRunning: true });   // ohne Noten-Cursor ist der Ball der Taktgeber
      if (settings.countClick) clicker.schedule(countInClicks(g));
      const wholeMs = (g.beatMs * 4) / player.beats.len;
      const frame = () => {
        const pos = (performance.now() - g.musicAt) / wholeMs + 1e-6;
        show(pos < 0 ? -1 : made.steps.findIndex((s) => pos < s.end));
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    },
    onState(s, mode) {
      const busy = s === 'play' || s === 'loading', demo = mode === 'demo';
      bar.setBusy(busy);
      $('#play').textContent = busy && !demo ? '■ Stopp' : '▶ Los';
      $('#play').classList.toggle('stop', busy && !demo);
      $('#play').disabled = busy && demo;
      $('#demo').textContent = busy && demo ? (s === 'loading' ? '⏳ Lädt …' : '■ Stopp') : '🔊 Vorspielen';
      $('#demo').classList.toggle('stop', busy && demo);
      $('#demo').disabled = busy && !demo;
      if (!busy) halt();
    },
  }, { abc: made.abc, transpose: 0, follow: false, mixed: true });
  if (!player) return () => {};
  env.onPlayer(player);
  const begin = (fn) => async () => {
    if (!idle()) { player.stop(); return; }
    $('#msg').hidden = true;
    if (settings.countClick) clicker.unlock();
    try { await fn(); } catch (e) { $('#msg').textContent = 'Der Klang ließ sich nicht starten. Bitte noch einmal versuchen.'; $('#msg').hidden = false; }
  };
  $('#play').addEventListener('click', begin(() => player.start(bar.tempo(), null)));
  $('#demo').addEventListener('click', begin(() => player.startDemo(bar.tempo(), { voicesOff: [0], midiTranspose: 0 })));
  [['#key-down', -1], ['#key-up', 1]].forEach(([s, d]) => $(s).addEventListener('click', () => { if (idle()) { shiftOf.set(env.id, k + d); bar.again(); } }));
  const onHide = () => { if (document.visibilityState === 'hidden' && !idle()) player.stop(); };
  document.addEventListener('visibilitychange', onHide);
  return () => { document.removeEventListener('visibilitychange', onHide); halt(); clicker.close(); bar.close(); };
}
