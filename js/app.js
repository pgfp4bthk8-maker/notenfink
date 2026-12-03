// Notenfink – Oberfläche und Navigation.
// Ansichten über den Hash: #/ (Liederliste), #/lied/<id> (Üben), #/einstellungen, #/profile (Wer übt?).
// Ohne Profil zeigt die App zuerst die Begrüßung (Profil anlegen).
// Zum Testen ohne Trompete: an die Adresse ?sim (richtig gespielt) oder ?sim=fehler anhängen, z. B. #/lied/stille-nacht?sim

import { SONGS, GROUPS, songById } from './songs.js';
import { createPlayer } from './player.js';
import { finchSvg } from './finch.js';
import { createListener } from './listen.js';
import { loadSettings, saveSettings, INSTRUMENTS } from './settings.js';
import { LEVELS, REASON_TEXT, findOnsets } from './judge.js';
import { noteName } from './pitch.js';
import { startMetro } from './metronome.js';
import { chordsForDisplay } from './chords.js';
import {
  initStore, refresh, getState, mutate, storageProblem, profileById, addProfile, recordPlay, songResult, totalStars,
  streak, weekSummary, backupStatus, markBackupDone, exportBackup, backupFileName, importBackup, previousInfo,
  restorePrevious, rescueText, startOver, BACKUP_DUE_DAYS,
} from './store.js';

export const APP_VERSION = '0.7.1';

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const instrument = INSTRUMENTS.trompete;

// Akkorde stehen in der Tonart der Trompetennoten (notiert). Damit das Klavier passt,
// stellt der Klavierspieler am Instrument „Transpose“ ein – das sagt dieser Hinweis.
function pianoTransposeText() {
  const t = instrument.transpose;
  if (!t) return 'Das Klavier spielt ohne Transponieren mit.';
  const how = { '-2': 'einen Ganzton tiefer', '2': 'einen Ganzton höher', '-1': 'einen Halbton tiefer', '1': 'einen Halbton höher' }[t]
    || `${Math.abs(t)} Halbtöne ${t < 0 ? 'tiefer' : 'höher'}`;
  return `Am Klavier „Transpose ${t > 0 ? '+' : '−'}${Math.abs(t)}“ einstellen (${how}), dann passt es zur ${instrument.name}.`;
}

// ---------- Profil ----------
// Die App öffnet im zuletzt benutzten Profil (am 02.12.2026 so entschieden), Wechsel über „Wer übt?“.
function currentProfile() {
  const s = getState();
  return profileById(loadSettings().profileId) || s.profiles[0] || null;
}
// Strenge und Kammerton gehören zum Profil; ohne Profil gelten die Geräte-Werte
function prefs() {
  const p = currentProfile(), s = loadSettings();
  return { level: p ? p.level : s.level, a4: p ? p.a4 : s.a4 };
}
async function updateProfile(patch) {
  const p = currentProfile();
  if (!p) return;
  await mutate((d) => { const q = d.profiles.find((x) => x.id === p.id); if (q) Object.assign(q, patch); });
}
const starsHtml = (n, big) => `<span class="stars${big ? ' big' : ''}" aria-label="${n} von 3 Sternen">${[0, 1, 2].map((i) => `<span class="${i < n ? 'on' : ''}">★</span>`).join('')}</span>`;
const fmtDate = (iso) => { const d = new Date(iso); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };

// Hinweis, wenn der Speicher nicht in Ordnung ist (dann wird nichts gespeichert – geübt werden kann trotzdem)
function storageBanner() {
  const p = storageProblem();
  if (!p) return '';
  const text = {
    broken: 'Die gespeicherten Daten sind beschädigt und werden nicht überschrieben. Unter Einstellungen → Sicherung lassen sie sich als Rettungsdatei speichern.',
    newer: 'Die gespeicherten Daten stammen aus einer neueren Version von Notenfink. Bitte die App schließen und neu öffnen, damit sie sich aktualisiert. Bis dahin wird nichts gespeichert.',
    access: 'Der Speicher ist gerade nicht erreichbar. Sterne werden nicht gespeichert. Bitte die App schließen und neu öffnen.',
  }[p];
  return `<p class="note-msg">${esc(text)}</p>`;
}

// Datei zum Herunterladen anbieten (am iPad: Safari fragt, wohin)
function downloadText(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.json', { type: 'application/json' })] })); } catch (e) { return false; } };

// Tempo je Lied in Prozent, nur für diese Sitzung (dauerhaftes Speichern kommt mit den Profilen)
const TEMPO_MIN = 40, TEMPO_MAX = 100, TEMPO_STEP = 5, TEMPO_START = 60;
const tempoOf = new Map();

let player = null;
let listener = null;     // Mikrofon (oder Simulation), lebt so lange wie die aktuelle Ansicht
let cleanup = [];        // was beim Verlassen der Ansicht aufgeräumt werden muss

// ---------- Bildschirm anlassen (Wake Lock), wie in SoulTape ----------
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* nicht unterstützt → iPad: Automatische Sperre auf „Nie“ */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && location.hash.startsWith('#/lied/')) keepAwake(true);
  if (document.visibilityState === 'hidden') {
    if (player) player.stop();   // App verlassen → anhalten
    closeListener();             // und Mikrofon aus
  }
});

// ---------- Mikrofon ----------
const simMode = () => { const q = (location.hash.split('?')[1] || ''); const m = /(?:^|&)sim(?:=([^&]*))?/.exec(q); return m ? (m[1] || 'ok') : null; };

async function getListener() {
  if (listener) return listener;
  listener = await createListener({ sim: !!simMode(), reverb: simMode() === 'hall', a4: prefs().a4, transpose: instrument.transpose });
  return listener;
}
function closeListener() { if (listener) { listener.close(); listener = null; } }

const MIC_ERRORS = {
  'mikrofon-verweigert': 'Das Mikrofon ist nicht erlaubt. Auf dem iPad: in Safari links in der Adresszeile auf „aA“ → Website-Einstellungen → Mikrofon → Erlauben. Bis dahin läuft die Übung ohne Zuhören.',
  'kein-mikrofon': 'Dieses Gerät oder dieser Browser gibt kein Mikrofon frei. Die Übung läuft ohne Zuhören.',
  'kein-audio': 'Dieser Browser kann keinen Ton verarbeiten. Die Übung läuft ohne Zuhören.',
};
const micError = (e) => MIC_ERRORS[e && e.message] || 'Das Mikrofon ließ sich nicht starten. Die Übung läuft ohne Zuhören.';

// Kleine Anzeige: welcher Ton gerade erkannt wird (notiert) und wie laut
function mountMicBadge(box, l) {
  box.hidden = false;
  let last = 0;
  const off = l.onFrame((f) => {
    if (f.t - last < 70) return;
    last = f.t;
    const lvl = Math.min(1, f.rms / 0.15);
    box.innerHTML = `<span class="mic-icon">🎤</span><span class="mic-note">${f.midi != null ? esc(noteName(f.midi)) : '–'}</span><span class="mic-level"><span style="width:${Math.round(lvl * 100)}%"></span></span>`;
  });
  cleanup.push(off);
}

// ---------- Liederliste ----------
function viewHome() {
  const p = currentProfile();
  const d = getState();
  const groups = GROUPS.map((g) => {
    const cards = SONGS.filter((s) => s.group === g.id).map((s) => `
      <a class="card" href="#/lied/${esc(s.id)}">
        <span class="card-title">${esc(s.title)}</span>
        <span class="card-meta">${esc(s.key)} · ${esc(timeSig(s.abc))}</span>
        ${p ? starsHtml(songResult(d, p.id, s.id).stars || 0) : ''}
      </a>`).join('');
    return `<section><h2>${esc(g.title)}</h2><div class="cards">${cards}</div></section>`;
  }).join('');
  const st = p ? streak(d, p.id) : null;
  const b = backupStatus();
  app.innerHTML = `
    <header class="home-head">
      ${finchSvg(96)}
      <div class="home-titles">
        <h1>${p ? `Hallo ${esc(p.name)}!` : 'Notenfink'}</h1>
        <p class="lead">Was möchtest du heute spielen?</p>
        ${p ? `<p class="badges">
          <span class="badge">⭐ ${totalStars(d, p.id)} Sterne</span>
          <span class="badge${st.today ? ' hot' : ''}">${st.days ? `🗓 ${st.days} ${st.days === 1 ? 'Tag' : 'Tage'} in Folge` : '🗓 Heute schon geübt?'}</span>
          <a class="badge link" href="#/profile">👤 Wechseln</a>
        </p>` : ''}
      </div>
      <a class="gear" href="#/einstellungen" aria-label="Einstellungen">⚙</a>
    </header>
    ${storageBanner()}
    <main class="home">${groups}</main>
    ${b.level === 'alert' ? `<p class="backup-due"><a href="#/einstellungen">${b.at ? `Seit ${b.days} Tagen nicht gesichert` : 'Noch nie gesichert'} – jetzt unter Einstellungen eine Sicherung speichern.</a></p>` : ''}
    <footer class="foot">Notenfink ${APP_VERSION} · Noten für ${esc(instrument.name)}</footer>`;
}

// ---------- Begrüßung: erstes Profil anlegen ----------
function viewWelcome() {
  app.innerHTML = `
    <main class="welcome">
      ${finchSvg(140, 'happy')}
      <h1>Willkommen bei Notenfink!</h1>
      <p class="lead">Wie heißt du?</p>
      ${storageBanner()}
      <form id="new" class="new-profile">
        <input id="name" type="text" maxlength="40" autocomplete="off" placeholder="Dein Name" aria-label="Name" required>
        <button class="play" type="submit">Los geht's</button>
      </form>
      <p class="muted small">Der Name bleibt nur auf diesem Gerät. Weitere Kinder lassen sich später unter „Wechseln“ dazunehmen.</p>
    </main>`;
  const form = app.querySelector('#new');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = app.querySelector('#name').value.trim();
    if (!name) return;
    const s = loadSettings();
    try {
      let created = null;
      await mutate((d) => { created = addProfile(d, { name, level: s.level, a4: s.a4 }); });
      saveSettings({ profileId: created.id });
      location.hash = '#/';
      route();
    } catch (err) { form.insertAdjacentHTML('afterend', storageBanner() || '<p class="note-msg">Speichern hat nicht geklappt. Bitte noch einmal versuchen.</p>'); }
  });
}

// ---------- Wer übt? (Profile, Wochenauswertung) ----------
function viewProfiles() {
  const d = getState();
  const cur = currentProfile();
  const cards = d.profiles.map((p) => {
    const st = streak(d, p.id);
    return `<button class="card profile${cur && p.id === cur.id ? ' current' : ''}" data-pick="${esc(p.id)}" type="button">
      <span class="card-title">${esc(p.name)}</span>
      <span class="card-meta">⭐ ${totalStars(d, p.id)} · 🗓 ${st.days} ${st.days === 1 ? 'Tag' : 'Tage'} in Folge</span>
    </button>`;
  }).join('');
  const w = cur ? weekSummary(d, cur.id) : null;
  const weekSongs = w ? Object.entries(w.songs).sort((a, b) => b[1] - a[1])
    .map(([id, n]) => `${esc((songById(id) || { title: id }).title)} (${n}×)`).join(', ') : '';
  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Wer übt?</h1>
    </header>
    ${storageBanner()}
    <main class="settings">
      <div class="cards">${cards}</div>
      <section class="panel">
        <h2>Neues Profil</h2>
        <form id="new" class="new-profile">
          <input id="name" type="text" maxlength="40" autocomplete="off" placeholder="Name" aria-label="Name" required>
          <button class="btn" type="submit">Anlegen</button>
        </form>
      </section>
      ${cur ? `<section class="panel">
        <h2>Diese Woche: ${esc(cur.name)}</h2>
        <p class="muted">Seit Montag (${esc(fmtDate(w.from))}) – für die Eltern.</p>
        <div class="week">
          <div><b>${w.days}</b><span>Tage geübt</span></div>
          <div><b>${w.minutes}</b><span>Minuten</span></div>
          <div><b>${w.runs}</b><span>Durchgänge</span></div>
        </div>
        ${weekSongs ? `<p>Geübt: ${weekSongs}</p>` : '<p class="muted">Diese Woche noch nichts geübt.</p>'}
      </section>
      <section class="panel">
        <h2>Profil ändern</h2>
        <form id="rename" class="new-profile">
          <input id="rename-name" type="text" maxlength="40" value="${esc(cur.name)}" aria-label="Neuer Name" required>
          <button class="btn" type="submit">Umbenennen</button>
        </form>
        <p><button class="btn danger" id="delete" type="button">Profil „${esc(cur.name)}“ löschen …</button></p>
      </section>` : ''}
    </main>`;

  app.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => {
    saveSettings({ profileId: b.dataset.pick });
    location.hash = '#/';
  }));
  app.querySelector('#new').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = app.querySelector('#name').value.trim();
    if (!name) return;
    const s = loadSettings();
    let created = null;
    try { await mutate((dd) => { created = addProfile(dd, { name, level: s.level, a4: s.a4 }); }); } catch (err) { route(); return; }
    saveSettings({ profileId: created.id });
    location.hash = '#/';
  });
  if (!cur) return;
  app.querySelector('#rename').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = app.querySelector('#rename-name').value.trim();
    if (!name) return;
    try { await updateProfile({ name: name.slice(0, 40) }); } catch (err) { /* Banner zeigt den Grund */ }
    route();
  });
  // Löschen nur nach Rückfrage: Sterne und Übe-Verlauf dieses Profils sind danach weg (außer in einer Sicherung)
  app.querySelector('#delete').addEventListener('click', async () => {
    if (!confirm(`Profil „${cur.name}“ wirklich löschen?\n\nAlle Sterne und der Übe-Verlauf von ${cur.name} werden auf diesem Gerät gelöscht. Zurückholen geht nur aus einer Sicherung, die vorher gespeichert wurde.`)) return;
    try {
      await mutate((dd) => {
        dd.profiles = dd.profiles.filter((p) => p.id !== cur.id);
        delete dd.results[cur.id];
        dd.log = dd.log.filter((x) => x.p !== cur.id);
      });
    } catch (err) { /* Banner zeigt den Grund */ }
    const next = getState().profiles[0];
    saveSettings({ profileId: next ? next.id : null });
    route();
  });
}

const timeSig = (abc) => {
  const m = /^M:\s*(\S+)/m.exec(abc);
  const v = m ? m[1] : '4/4';
  return (v === 'C|' ? '2/2' : v === 'C' ? '4/4' : v) + '-Takt';
};

// Tempo-Anzeige im Schlag der Taktart: ♩ (Viertel), ♩. (punktierte Viertel bei 6/8), Halbe (2/2)
const beatLabel = (len) => (len === 1.5 ? '♩.' : len === 2 ? 'Halbe' : len === 0.5 ? '♪' : '♩');

// ---------- Üben ----------
function viewSong(id) {
  const song = songById(id);
  if (!song) { location.hash = '#/'; return; }
  if (!tempoOf.has(id)) tempoOf.set(id, TEMPO_START);
  const settings = loadSettings();
  const pr = prefs();
  const profile = currentProfile();

  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">${esc(song.title)}</h1>
    </header>
    <div class="controls">
      <button class="play" id="play" type="button">▶ Los</button>
      <button class="demo" id="demo" type="button">🔊 Vorspielen</button>
      <button class="chip${settings.chords ? ' on' : ''}" id="chords" type="button" aria-pressed="${settings.chords}" title="Akkorde fürs Klavier">🎹 Akkorde</button>
      <div class="tempo">
        <div class="tempo-row">
          <button class="step" id="slower" type="button" aria-label="Langsamer">−</button>
          <input id="tempo" type="range" min="${TEMPO_MIN}" max="${TEMPO_MAX}" step="${TEMPO_STEP}" value="${tempoOf.get(id)}" aria-label="Tempo">
          <button class="step" id="faster" type="button" aria-label="Schneller">+</button>
        </div>
        <div class="tempo-label" id="tempo-label"></div>
      </div>
      <div class="mic" id="mic" hidden></div>
    </div>
    <p class="note-msg" id="msg" hidden></p>
    <div class="metro" id="metro" hidden></div>
    <main class="sheet"><div id="notes"></div></main>
    ${settings.chords ? `<p class="info hint">🎹 Die Akkorde stehen in der Tonart der Trompetennoten. ${esc(pianoTransposeText())}${settings.listen ? ' Spielt das Klavier mit, hört das Mikrofon beide Instrumente – dann besser unter Einstellungen „Zuhören“ ausschalten.' : ''}</p>` : ''}
    <p class="info hint">Kein Ton beim Vorspielen? Am iPad die Stummschaltung ausschalten und lauter stellen.</p>
    <p class="info">${esc(song.key)} · Vorzeichen: ${esc(song.signs)} · Tonumfang ${esc(song.range)}
      · Zuhören: ${settings.listen ? `an (${esc(LEVELS[pr.level].name)})` : 'aus'}${simMode() ? ' · <b>Simulation</b>' : ''}<br>
      <span class="src">${esc(song.source)}</span></p>
    <div class="done" id="done" hidden>
      <div class="done-box">
        <div id="done-finch"></div>
        <p class="done-text" id="done-text">Geschafft!</p>
        <div id="done-stars"></div>
        <p class="done-detail" id="done-detail"></p>
        <div class="done-buttons">
          <button class="play" id="again" type="button">↺ Nochmal</button>
          <a class="btn" href="#/">Andere Lieder</a>
        </div>
        <p class="diag-row"><button class="linkish" id="diag" type="button" hidden>Messdaten speichern (für die Fehlersuche)</button></p>
      </div>
    </div>`;

  const $ = (s) => app.querySelector(s);
  const playBtn = $('#play'), tempo = $('#tempo'), label = $('#tempo-label'), done = $('#done');
  const msg = $('#msg'), metroEl = $('#metro');
  let result = null;
  let earned = null;          // { stars, best, record } nach dem Eintragen
  let stopMetro = null;
  let playStart = null;       // Beginn des laufenden Durchgangs (zum Zählen der Übe-Minuten)
  let expectResult = false;   // hört das Mikrofon in diesem Durchgang zu? Dann kommt am Ende ein Ergebnis
  cleanup.push(() => { if (stopMetro) stopMetro(); });

  // Durchgang eintragen: Übe-Zeit, Serie und – wenn zugehört wurde – Sterne
  async function record(r) {
    if (!profile || playStart === null) return;
    const ms = performance.now() - playStart;
    playStart = null;
    const entry = { song: song.id, tempo: Number(tempo.value), ms };
    if (r && r.total) Object.assign(entry, { ok: r.ok, total: r.total, level: pr.level });
    try {
      await mutate((d) => { earned = recordPlay(d, profile.id, entry); });
    } catch (e) { earned = null; }
  }

  const showTempo = () => {
    const p = Number(tempo.value);
    tempoOf.set(id, p);
    const len = player ? player.beats.len : 1;
    const bpm = Math.round(song.qpm * p / 100 / len);
    label.innerHTML = `Tempo <b>${p} %</b> <span class="muted">· ${beatLabel(len)} = ${bpm}${p === TEMPO_MAX ? ' · Zieltempo' : ''}</span>`;
  };
  const setTempo = (p) => { tempo.value = String(Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, p))); showTempo(); };

  const showDone = () => {
    const finch = $('#done-finch'), text = $('#done-text'), detail = $('#done-detail'), stars = $('#done-stars');
    stars.innerHTML = '';
    $('#diag').hidden = !(result && result.diag);
    if (!result || !result.total) {
      finch.innerHTML = finchSvg(120, 'happy'); text.textContent = 'Geschafft!'; detail.textContent = '';
      return;
    }
    if (earned) {
      const tip = earned.stars === 2 && Number(tempo.value) < 100 && result.ok / result.total >= 0.9
        ? 'Den 3. Stern gibt es im Zieltempo (100 %).' : '';
      stars.innerHTML = `${starsHtml(earned.stars, true)}${earned.record ? '<p class="record">Neuer Rekord!</p>' : ''}${tip ? `<p class="muted small">${tip}</p>` : ''}`;
    }
    const share = result.ok / result.total;
    finch.innerHTML = finchSvg(120, share >= 0.7 ? 'happy' : 'normal');
    text.textContent = share >= 0.9 ? 'Super!' : share >= 0.7 ? 'Gut gemacht!' : 'Weiter üben!';
    const top = Object.entries(result.reasons).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([k, n]) => `${n}× ${REASON_TEXT[k] || k}`).join(', ');
    detail.innerHTML = `<b>${result.ok} von ${result.total}</b> Noten richtig${top ? `<br><span class="muted">${esc(top)}</span>` : ''}`;
  };

  player = createPlayer($('#notes'), song, {
    // Einzählen und Metronom in einer Leiste über den Noten (bleibt beim Scrollen oben stehen)
    onGrid(grid) {
      if (stopMetro) { stopMetro(); stopMetro = null; }
      if (grid) stopMetro = startMetro(metroEl, grid, { keepRunning: loadSettings().metro });
    },
    onState(s, mode) {
      const busy = s === 'play' || s === 'loading';
      const demoing = busy && mode === 'demo';
      const playing = busy && mode !== 'demo';
      playBtn.textContent = playing ? '■ Stopp' : '▶ Los';
      playBtn.classList.toggle('stop', playing);
      playBtn.disabled = demoing;
      demoBtn.textContent = s === 'loading' ? '⏳ Lädt …' : demoing ? '■ Stopp' : '🔊 Vorspielen';
      demoBtn.classList.toggle('stop', demoing);
      demoBtn.disabled = playing;
      [tempo, $('#slower'), $('#faster')].forEach((b) => { b.disabled = busy; });
      if (s === 'play' && mode !== 'demo') { result = null; earned = null; playStart = performance.now(); }
      // Abgebrochen: Übe-Zeit zählt trotzdem, wenn schon eine Weile gespielt wurde (ohne Sterne)
      if (s === 'stop' && mode !== 'demo' && playStart !== null) {
        if (performance.now() - playStart >= 20000) record(null); else playStart = null;
      }
      if (s === 'done') { showDone(); if (!expectResult) record(null); }
      done.hidden = s !== 'done';
    },
    async onResult(r) { result = r; await record(r); showDone(); },
  }, {
    transpose: instrument.transpose,
    // Klavier-Akkorde in notierter Tonart (wie die Trompetennoten) – transponieren macht das Klavier selbst
    // (Wunsch des Nutzers 03.12.2026: klingende Akkorde über B-Trompeten-Noten verwirren beim Mitlesen)
    abc: chordsForDisplay(song.abc, { show: settings.chords, steps: 0, notation: settings.notation }),
  });
  if (!player) return;
  const demoBtn = $('#demo');
  // Akkorde schnell ein- und ausschalten (Papa am Klavier): Einstellung merken, Ansicht neu zeichnen
  $('#chords').addEventListener('click', () => {
    if (player.state === 'play' || player.state === 'loading') return;
    saveSettings({ chords: !loadSettings().chords });
    route();
  });

  async function go() {
    done.hidden = true;
    window.scrollTo({ top: 0 });
    const s = loadSettings();
    let listen = null;
    if (s.listen) {
      try {
        const first = !listener;
        const l = await getListener();
        l.setA4(pr.a4);
        if (first) mountMicBadge($('#mic'), l);
        listen = { listener: l, level: pr.level, latencyMs: s.latencyMs, simErrors: simMode() === 'fehler' };
        msg.hidden = true;
      } catch (e) {
        msg.textContent = micError(e);
        msg.hidden = false;
      }
    }
    expectResult = !!listen;
    player.start(Number(tempo.value), listen);
  }

  showTempo();
  tempo.addEventListener('input', showTempo);
  $('#slower').addEventListener('click', () => setTempo(Number(tempo.value) - TEMPO_STEP));
  $('#faster').addEventListener('click', () => setTempo(Number(tempo.value) + TEMPO_STEP));
  playBtn.addEventListener('click', () => { if (player.state === 'play') player.stop(); else go(); });
  // Vorspielen: Die App spielt das Lied mit Trompetenklang vor, Cursor und Metronom laufen mit. Bewertet wird nicht.
  demoBtn.addEventListener('click', async () => {
    if (player.state === 'play' || player.state === 'loading') { player.stop(); return; }
    done.hidden = true;
    msg.hidden = true;
    window.scrollTo({ top: 0 });
    try { await player.startDemo(Number(tempo.value)); } catch (e) {
      msg.textContent = 'Vorspielen geht gerade nicht: Der Ton ließ sich nicht starten. Bitte die Seite neu laden und noch einmal versuchen.';
      msg.hidden = false;
    }
  });
  $('#again').addEventListener('click', go);
  // Messdaten des letzten Durchgangs als Datei – für die Eltern, um sie zur Fehlersuche weiterzugeben
  $('#diag').addEventListener('click', () => {
    if (!result || !result.diag) return;
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    downloadText(`notenfink-messung-${song.id}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`,
      JSON.stringify({ ...result.diag, saved: d.toISOString(), version: APP_VERSION }));
  });
  keepAwake(true);
}

// ---------- Einstellungen ----------
function viewSettings() {
  const s = loadSettings();
  const pr = prefs();
  const prof = currentProfile();
  const seg = (name, value, options) => `<div class="seg" role="group">${options.map(([v, text]) =>
    `<button type="button" data-set="${name}" data-val="${esc(v)}" class="${String(v) === String(value) ? 'on' : ''}">${esc(text)}</button>`).join('')}</div>`;

  app.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Liederliste">‹ Lieder</a>
      <h1 class="bar-title">Einstellungen</h1>
    </header>
    ${storageBanner()}
    <main class="settings">
      <section class="panel">
        <h2>Sicherung</h2>
        <p class="backup-state" id="backup-state"></p>
        <p class="muted">Profile, Sterne und Übe-Verlauf stehen nur auf diesem Gerät. Eine Sicherung ist eine Datei, die du z. B. in iCloud Drive
          ablegst. Mit ihr lässt sich alles zurückholen oder auf ein anderes Gerät bringen. Am iPad legst du einmal unter
          Einstellungen → Safari → Downloads fest, wohin heruntergeladene Dateien kommen.</p>
        <div class="btn-row">
          <button class="btn" id="bk-save" type="button">Sicherung speichern</button>
          ${canShareFiles() ? '<button class="btn" id="bk-share" type="button">Teilen …</button>' : ''}
          <label class="btn" for="bk-file">Sicherung einspielen …</label>
          <input id="bk-file" type="file" accept=".json,application/json" hidden>
        </div>
        <p id="bk-prev"></p>
        ${storageProblem() === 'broken' ? `<div class="btn-row">
          <button class="btn" id="bk-rescue" type="button">Rettungsdatei speichern</button>
          <button class="btn danger" id="bk-over" type="button">Neu beginnen …</button></div>` : ''}
        <p class="note-msg" id="bk-msg" hidden></p>
      </section>
      <section class="panel">
        <h2>Zuhören</h2>
        <p class="muted">Das Mikrofon hört beim Üben zu und färbt jede Note grün oder rot.</p>
        ${seg('listen', s.listen, [[true, 'An'], [false, 'Aus']])}
      </section>
      <section class="panel">
        <h2>Metronom beim Spielen</h2>
        <p class="muted">Ein Ball springt im Takt von Zahl zu Zahl und landet genau auf dem Schlag – hilft, das Tempo zu halten.
          Eingezählt wird immer, auch wenn das Metronom aus ist.</p>
        ${seg('metro', s.metro, [[true, 'An'], [false, 'Aus']])}
      </section>
      <section class="panel">
        <h2>Klavier-Akkorde</h2>
        <p class="muted">Akkordsymbole über den Noten für die Begleitung am Klavier. Sie stehen in <b>derselben Tonart wie die
          Trompetennoten</b> und passen so zu dem, was man liest. ${esc(pianoTransposeText())}
          Schnell umschalten geht auch beim Lied mit „🎹 Akkorde“.
          Spielt das Klavier mit, hört das Mikrofon beide Instrumente – dann „Zuhören“ ausschalten.</p>
        ${seg('chords', s.chords, [[true, 'An'], [false, 'Aus']])}
        <p class="muted">Schreibweise:</p>
        ${seg('notation', s.notation, [['de', 'Deutsch (B, H)'], ['en', 'Englisch (Bb, B)']])}
      </section>
      <section class="panel">
        <h2>Wie streng?${prof ? ` <span class="muted small">(für ${esc(prof.name)})</span>` : ''}</h2>
        ${seg('level', pr.level, [['locker', 'Locker'], ['normal', 'Normal'], ['streng', 'Streng']])}
        <p class="muted" id="level-help"></p>
      </section>
      <section class="panel">
        <h2>Kammerton${prof ? ` <span class="muted small">(für ${esc(prof.name)})</span>` : ''}</h2>
        <p class="muted">Auf welchen Ton das a' gestimmt ist. Meist 440 Hz, manche Orchester stimmen auf 442 Hz.</p>
        ${seg('a4', pr.a4, [[440, '440 Hz'], [442, '442 Hz']])}
      </section>
      <section class="panel">
        <h2>Verzögerung einmessen</h2>
        <p class="muted">Das Mikrofon hört mit einer kleinen Verzögerung. Einmal einmessen, sonst wirkt jeder Einsatz zu spät.
          So geht es: Auf „Einmessen“ tippen. Der Ball zählt langsam einen Takt ein, danach bei <b>jeder Landung des Balls</b>
          einen kurzen, kräftigen Ton spielen – 6-mal, genau mit dem Ball (nicht auf ihn warten).</p>
        <p>Jetzt: <b id="lat">${s.latencyMs} ms</b> <span class="muted">${s.calibrated ? '(eingemessen)' : '(Standardwert)'}</span></p>
        <div class="metro" id="cal-metro" hidden></div>
        <p class="note-msg" id="cal-msg" hidden></p>
        <button class="btn" id="cal" type="button">Einmessen</button>
      </section>
      <section class="panel">
        <h2>Mikrofon testen</h2>
        <p class="muted">Zeigt den Ton, den das Mikrofon gerade hört – so, wie er in den Noten steht (${esc(instrument.name)}).</p>
        <div class="tuner" id="tuner" hidden>
          <div class="tuner-note" id="tuner-note">–</div>
          <div class="tuner-scale"><span class="tuner-mid"></span><span class="tuner-needle" id="tuner-needle"></span></div>
          <div class="muted" id="tuner-cents">&nbsp;</div>
        </div>
        <p class="note-msg" id="tuner-msg" hidden></p>
        <button class="btn" id="tuner-btn" type="button">Mikrofon testen</button>
      </section>
      <p class="foot">Strenge und Kammerton gehören zum Profil, alles andere gilt für dieses Gerät.${simMode() ? ' <b>Simulation an.</b>' : ''}</p>
    </main>`;

  const $ = (q) => app.querySelector(q);
  const levelHelp = (level) => {
    const L = LEVELS[level];
    $('#level-help').textContent = `Ton bis ${L.cents} Cent daneben, Einsatz bis ${L.onsetMs} ms zu früh oder zu spät, Ton mindestens ${Math.round(L.cover * 100)} % der Notenlänge.`;
  };
  levelHelp(pr.level);

  app.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', async () => {
    const key = b.dataset.set;
    let val = b.dataset.val;
    if (key === 'listen' || key === 'metro' || key === 'chords') val = val === 'true';
    if (key === 'a4') { val = Number(val); if (listener) listener.setA4(val); }
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    if (key === 'level') levelHelp(val);
    // Strenge und Kammerton gehören zum Profil, der Rest zum Gerät
    if ((key === 'level' || key === 'a4') && currentProfile()) {
      try { await updateProfile({ [key]: val }); } catch (e) { route(); }
    } else saveSettings({ [key]: val });
  }));

  // ---------- Sicherung ----------
  const bkMsg = (text) => { $('#bk-msg').textContent = text; $('#bk-msg').hidden = !text; };
  const showBackup = async () => {
    const b = backupStatus();
    const el = $('#backup-state');
    el.className = `backup-state ${b.level}`;
    el.textContent = b.level === 'ok' ? `Alles gesichert – letzte Sicherung am ${fmtDate(b.at)}.`
      : b.level === 'empty' ? 'Noch nichts zu sichern.'
      : !b.at ? 'Noch nie gesichert.'
      : b.level === 'alert' ? `Seit ${b.days} Tagen nicht gesichert – bitte jetzt sichern (empfohlen: spätestens alle ${BACKUP_DUE_DAYS} Tage).`
      : `Neue Übe-Ergebnisse seit der letzten Sicherung am ${fmtDate(b.at)}.`;
    const prev = await previousInfo();
    $('#bk-prev').innerHTML = prev ? `<button class="btn" id="bk-restore" type="button">Stand von vor dem Einspielen zurückholen (${esc(fmtDate(prev.saved))}, ${prev.profiles} ${prev.profiles === 1 ? 'Profil' : 'Profile'}) …</button>` : '';
    const r = $('#bk-restore');
    if (r) r.addEventListener('click', async () => {
      if (!confirm('Den Stand von vor dem letzten Einspielen zurückholen?\n\nDer jetzige Stand wird dabei selbst beiseitegelegt – du kannst also wieder zurücktauschen.')) return;
      try { await restorePrevious(); bkMsg('Der vorherige Stand ist zurück.'); } catch (e) { bkMsg('Zurückholen hat nicht geklappt.'); }
      showBackup();
    });
  };
  showBackup();

  $('#bk-save').addEventListener('click', () => {
    downloadText(backupFileName(), exportBackup());
    markBackupDone();
    bkMsg('Sicherung gespeichert. Am iPad liegt sie im Download-Ordner, den du in Safari eingestellt hast.');
    showBackup();
  });
  const share = $('#bk-share');
  if (share) share.addEventListener('click', async () => {
    const file = new File([exportBackup()], backupFileName(), { type: 'application/json' });
    try {
      await navigator.share({ files: [file], title: 'Notenfink-Sicherung' });
      markBackupDone();
      bkMsg('Sicherung weitergegeben.');
    } catch (e) {
      if (e && e.name === 'AbortError') return;   // abgebrochen: zählt nicht als gesichert
      downloadText(file.name, exportBackup());
      markBackupDone();
      bkMsg('Teilen ging nicht – die Sicherung wurde stattdessen gespeichert.');
    }
    showBackup();
  });
  $('#bk-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!confirm(`Sicherung „${f.name}“ einspielen?\n\nAlle Profile, Sterne und der Übe-Verlauf auf diesem Gerät werden durch die Sicherung ersetzt. Der bisherige Stand wird beiseitegelegt und lässt sich hier wieder zurückholen.`)) return;
    try {
      const r = await importBackup(await f.text());
      const cur = getState().profiles.find((p) => p.id === loadSettings().profileId) || getState().profiles[0];
      saveSettings({ profileId: cur ? cur.id : null });
      bkMsg(`Sicherung eingespielt: ${r.profiles} ${r.profiles === 1 ? 'Profil' : 'Profile'}.`);
    } catch (err) { bkMsg(err.message || 'Einspielen hat nicht geklappt.'); }
    showBackup();
  });
  const rescue = $('#bk-rescue');
  if (rescue) rescue.addEventListener('click', () => {
    const t = rescueText();
    if (t) downloadText(`notenfink-backup-rettung-${Date.now()}.json`, t);
  });
  const over = $('#bk-over');
  if (over) over.addEventListener('click', async () => {
    if (!confirm('Mit leeren Daten neu beginnen?\n\nDie beschädigten Daten werden vorher in der App beiseitegelegt. Am sichersten: vorher „Rettungsdatei speichern“.')) return;
    try { await startOver(); } catch (e) { /* bleibt beim Hinweis */ }
    route();
  });

  // Mikrofon testen (einfaches Stimmgerät)
  let tunerOff = null;
  $('#tuner-btn').addEventListener('click', async () => {
    if (tunerOff) { tunerOff(); tunerOff = null; closeListener(); $('#tuner').hidden = true; $('#tuner-btn').textContent = 'Mikrofon testen'; return; }
    try {
      const l = await getListener();
      l.setA4(prefs().a4);
      $('#tuner').hidden = false; $('#tuner-msg').hidden = true;
      $('#tuner-btn').textContent = 'Test beenden';
      if (l.sim) l.sim.play([{ at: performance.now() + 200, dur: 4000, midi: 67.1 }]);
      let last = 0;
      tunerOff = l.onFrame((f) => {
        if (f.t - last < 80) return;
        last = f.t;
        if (f.midi == null) { $('#tuner-note').textContent = '–'; $('#tuner-cents').innerHTML = '&nbsp;'; $('#tuner-needle').style.left = '50%'; return; }
        const cents = Math.round((f.midi - Math.round(f.midi)) * 100);
        $('#tuner-note').textContent = noteName(f.midi);
        $('#tuner-cents').textContent = cents === 0 ? 'genau' : `${cents > 0 ? '+' : ''}${cents} Cent ${cents > 0 ? '(zu hoch)' : '(zu tief)'}`;
        $('#tuner-needle').style.left = `${50 + cents}%`;
      });
      cleanup.push(() => { if (tunerOff) tunerOff(); });
    } catch (e) { $('#tuner-msg').textContent = micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); $('#tuner-msg').hidden = false; }
  });

  // Einmessen (seit 0.6.0): Der Metronom-Ball zählt langsam einen Takt ein (4 × 1,2 s), danach spielt das Kind
  // 6 kurze Töne genau mit dem Ball. Mit dem Ball sieht es den Schlag kommen und spielt mit, statt auf ein
  // Aufleuchten zu reagieren (Reaktionszeit ≈ 200 ms hätte die Messung verfälscht). Lange Pausen wegen Hall im Zimmer.
  $('#cal').addEventListener('click', async () => {
    const btn = $('#cal'), out = $('#cal-msg'), metro = $('#cal-metro');
    let l;
    try { l = await getListener(); } catch (e) { out.textContent = micError(e).replace(' Die Übung läuft ohne Zuhören.', ''); out.hidden = false; return; }
    btn.disabled = true;
    const COUNT = 4, TONES = 6, MS = 1200, t0 = performance.now() + 600;
    const frames = [];
    const off = l.onFrame((f) => frames.push(f));
    if (l.sim) l.sim.play(Array.from({ length: TONES }, (_, i) => ({ at: t0 + (COUNT + i) * MS, dur: 300, midi: 67 })));
    const stopMetro = startMetro(metro, { t0, beatMs: MS, count: COUNT, countIn: COUNT }, { keepRunning: true });
    cleanup.push(stopMetro);
    out.textContent = 'Erst einzählen, dann bei jeder Landung des Balls einen kurzen Ton spielen.';
    out.hidden = false;
    setTimeout(() => { out.textContent = 'Jetzt mitspielen: 6 kurze Töne, genau mit dem Ball.'; }, t0 + (COUNT - 0.5) * MS - performance.now());
    setTimeout(() => {
      off();
      stopMetro();
      // Raumgeräusch aus den ersten Zählschlägen (da spielt noch niemand)
      const quiet = frames.filter((f) => f.t < t0 + (COUNT - 1) * MS).map((f) => f.rms).sort((a, b) => a - b);
      if (quiet.length > 5) l.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      const onsets = findOnsets(frames, l.gate);
      const offs = [];
      for (let i = 0; i < TONES; i++) {
        const beat = t0 + (COUNT + i) * MS;
        const hit = onsets.find((t) => t >= beat - 250 && t <= beat + 500);
        if (hit != null) offs.push(hit - beat);
      }
      btn.disabled = false;
      if (offs.length < 4) {
        out.textContent = `Hat nicht geklappt: nur ${offs.length} von ${TONES} Tönen gehört. Bitte noch einmal – kurze, kräftige Töne, genau mit dem Ball.`;
        out.hidden = false;
        return;
      }
      offs.sort((a, b) => a - b);
      const ms = Math.max(0, Math.min(400, Math.round(offs[Math.floor(offs.length / 2)])));
      saveSettings({ latencyMs: ms, calibrated: true });
      $('#lat').textContent = `${ms} ms`;
      $('#lat').nextElementSibling.textContent = '(eingemessen)';
      out.textContent = `Fertig: ${offs.length} von ${TONES} Tönen gehört, Verzögerung ${ms} ms.`;
      out.hidden = false;
    }, t0 + (COUNT + TONES) * MS + 500 - performance.now());
  });
}

// ---------- Navigation ----------
let routeSeq = 0;
async function route() {
  const seq = ++routeSeq;
  if (player) { player.destroy(); player = null; }
  cleanup.forEach((fn) => { try { fn(); } catch (e) { /* egal */ } });
  cleanup = [];
  closeListener();   // Mikrofon nur an, solange eine Ansicht es braucht
  await refresh();   // hat ein anderes Fenster inzwischen gespeichert?
  if (seq !== routeSeq) return;   // inzwischen weiternavigiert
  const path = (location.hash || '#/').slice(2).split('?')[0];
  const parts = path.split('/');
  window.scrollTo({ top: 0 });
  const noProfile = !getState().profiles.length && !storageProblem();
  if (parts[0] === 'einstellungen') { keepAwake(false); viewSettings(); }
  else if (noProfile) { keepAwake(false); viewWelcome(); }
  else if (parts[0] === 'lied' && parts[1]) viewSong(decodeURIComponent(parts[1]));
  else if (parts[0] === 'profile') { keepAwake(false); viewProfiles(); }
  else { keepAwake(false); viewHome(); }
}
window.addEventListener('hashchange', route);
initStore().then(route, route);

// ---------- Offline-Betrieb ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Ist kurz nach dem Start eine neue Version fertig geladen, lädt sich die App einmal neu –
  // aber nur auf der Liederliste und in den ersten 30 Sekunden, nie mitten im Üben.
  const hadWorker = !!navigator.serviceWorker.controller;
  const startedAt = Date.now();
  let reloaded = false;
  try { reloaded = sessionStorage.getItem('nf-reloaded') === '1'; sessionStorage.removeItem('nf-reloaded'); } catch (e) { /* egal */ }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker || reloaded) return;
    if (Date.now() - startedAt > 30000 || document.visibilityState !== 'visible') return;
    if ((location.hash || '#/') !== '#/') return;
    reloaded = true;
    try { sessionStorage.setItem('nf-reloaded', '1'); } catch (e) { return; }
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
