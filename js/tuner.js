// Trompete stimmen (seit 0.37.0, Wunsch des Nutzers 08.12.2026: alle Töne eines Lieds rot, beim nächsten Versuch
// alles gut – vermutlich war die Trompete verstimmt, z. B. kalt).
//
// - mountTuner(): Stimmgerät zum Einbauen (Seite #/stimmen und Schritt im Aufwärmen). Zeigt den gespielten Ton
//   (notiert), eine Nadel (± 50 Cent, grüner Bereich ± TUNE_OK) und sagt, ob der Stimmzug rein oder raus muss.
//   Bleibt der Ton TUNED_MS im grünen Bereich: „Gestimmt“. Freies Stimmen – jeder Ton zählt, vorgeschlagen wird g'.
// - tuneOffset(diag): Wie weit lag die Trompete in einem Lied im Schnitt daneben? (Messdaten aus player.js)
//   tuneTip(): Hinweis im Ergebnis-Fenster, ab TUNE_TIP Cent.
// Still (Regel 2): Die App macht nur auf Fingertipp einen Ton („Anhören“), und solange der klingt, misst sie nicht.

import { noteName } from './pitch.js';
import { createTone, gripWord, usesSlide, hasGrips } from './notehelp.js';
import { inst, instDie, instDeine, instSie } from './settings.js';
import { isReed, isNatural, isCello, isGuitar, isRecorder, CELLO_STRINGS, GUITAR_STRINGS } from './exercises.js';
// Jagdhorn (seit 0.43.0): Viele Fürst-Pless-Hörner haben einen kleinen Stimmzug; ohne ihn lässt sich nur wenig über das Mundstück ausgleichen.
// Posaune (seit 0.38.0): Der Stimmzug sitzt am Schallstück (bei manchen Posaunen im Zug), beim Stimmen bleibt der Zug ganz drin.
// Klarinette (seit 0.39.0): gestimmt wird an der Birne (zwischen Mundstück und Oberstück), Richtung wie beim Stimmzug.
// Cello (seit 0.45.0): jede Saite einzeln, mit dem Feinstimmer (kleine Schraube unten am Saitenhalter).
// Gitarre (seit 0.53.0): jede der sechs Saiten einzeln, mit dem Stimmwirbel (Mechanik am Kopf der Gitarre).
// Blockflöte (seit 0.71.0): gestimmt wird am Kopfstück, Richtung wie beim Stimmzug; dazu macht stärkeres Pusten höher.
// Querflöte und Saxofon (seit 0.96.0): Kopfstück bzw. Mundstück auf dem Kork, Richtung wie beim Stimmzug
const WOOD_TUNE = {
  floete: { name: 'Kopfstück', where: 'Das <b>Kopfstück</b> ist das obere Teil mit der Mundplatte. Beim Schieben leicht drehen und nicht an der Mundplatte ziehen. Danach wieder gerade ausrichten.' },
  sax: { name: 'Mundstück', where: 'Das <b>Mundstück</b> steckt auf dem Kork am S-Bogen. Beim Schieben leicht drehen, das Blatt dabei nicht verrutschen lassen.' },
  oboe: { name: 'Rohr', where: 'Das <b>Rohr</b> steckt mit seinem Kork oben in der Oboe. Zieh es nur ein ganz kleines Stück heraus, meistens sitzt es ganz drin. Viel mehr macht der Ansatz: locker bleiben, nicht beißen.' },
  fagott: { name: 'Rohr', where: 'Das <b>Rohr</b> steckt auf dem S-Bogen. Nur ein ganz kleines Stück schieben. Reicht das nicht, hilft ein längerer oder kürzerer S-Bogen: Frag deine Lehrkraft.' },
};
const woodTune = () => WOOD_TUNE[inst().wood] || null;
/** Vorgeschlagener Ton (B-Notation): g', bei der Querflöte angezeigt b', beim Altsaxofon h', beim Tenorsaxofon g' */
export const tuneNote = () => ({ querfloete: 60, altsaxofon: 64, tenorsaxofon: 55, oboe: 59 }[inst().id] || TUNE_NOTE);
export const slideName = () => (woodTune() ? woodTune().name : isRecorder() ? 'Kopfstück' : isGuitar() ? 'Stimmwirbel' : isCello() ? 'Feinstimmer' : isReed() ? 'Birne' : usesSlide() || isNatural() ? 'Stimmzug' : inst().id === 'fluegelhorn' ? 'Mundrohr' : 'Hauptstimmzug');
// Seit 0.88.0: wo bei den übrigen Blechbläsern gestimmt wird
const TUNE_WHERE = {
  fluegelhorn: 'Beim Flügelhorn verschiebst du das <b>Mundrohr</b>: das gerade Rohr, in dem das Mundstück steckt. Oft hält es eine kleine Schraube fest – erst lösen, nach dem Stimmen wieder anziehen.',
  waldhorn: 'Der <b>Hauptstimmzug</b> ist der große Bogen gleich hinter dem Mundrohr, nicht die kleinen Bögen an den Ventilen. Die rechte Hand liegt beim Stimmen so im Schallbecher wie beim Spielen.',
};
/** Artikel dazu: „der Stimmzug“, „das Mundrohr“ */
export const slideDer = () => (woodTune() || isRecorder() || inst().id === 'fluegelhorn' ? 'das' : isReed() ? 'die' : 'der');
const slideWhere = () => (woodTune() ? woodTune().where : isRecorder()
  ? 'Das <b>Kopfstück</b> ist das obere Teil mit dem Schnabel. Beim Schieben leicht drehen, nie knicken.'
  : isReed()
  ? 'Die <b>Birne</b> ist das kurze Stück zwischen Mundstück und Oberstück.'
  : isNatural()
  ? 'Der <b>Stimmzug</b> ist das kurze Rohr am Horn, das sich herausziehen lässt. Hat dein Jagdhorn keinen, das Mundstück höchstens ein kleines Stück herausziehen (macht tiefer) – oder einfach so spielen.'
  : usesSlide()
  ? 'Der <b>Stimmzug</b> ist der Bogen hinten am Schallstück (bei manchen Posaunen sitzt er im Zug). Den Zug beim Stimmen ganz drin lassen (Zug 1).'
  : TUNE_WHERE[inst().id] ? TUNE_WHERE[inst().id]
  : inst().id !== 'trompete'   // Euphonium, Tenorhorn (seit 0.74.0; vorher stand hier auch bei ihnen „vorne an der Trompete“)
  ? 'Der <b>Hauptstimmzug</b> ist der größte Bogen, den man herausziehen kann – nicht die kleinen Bögen an den Ventilen.'
  : 'Der <b>Hauptstimmzug</b> ist der große Bogen vorne an der Trompete.');
import { finchSvg } from './finch.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const TUNE_OK = 10;        // Cent: so nah heißt „gestimmt“
export const TUNE_TIP = 20;       // Cent: ab so viel im Schnitt rät das Ergebnis-Fenster zum Stimmen
export const TUNE_NOTE = 67;      // vorgeschlagener Ton: g' (notiert)
const TUNED_MS = 2000;            // so lange ruhig im grünen Bereich
const GAP_MS = 300;               // kurze Aussetzer zählen nicht
const SMOOTH_MS = 350;            // Anzeige = Median der letzten Messpunkte (die Nadel zappelt sonst)
const QUIET_MS = 600;             // Raumgeräusch messen vor dem Zuhören
const LISTEN_PAUSE_MS = 1700;     // nach „Anhören“ so lange nicht messen (Ton 1,4 s + Nachklang)

const CELLO_HELLO = 'Saite antippen, dann die Saite lang streichen oder zupfen – die Nadel zeigt, ob sie stimmt.';
const GUITAR_HELLO = 'Saite antippen, dann die leere Saite kräftig zupfen und klingen lassen – die Nadel zeigt, ob sie stimmt.';
// Saiten-Instrumente: Saiten zum Antippen (notierte MIDI-Tonhöhe), null = Bläser (freies Stimmen)
const tuneStrings = () => (isGuitar() ? GUITAR_STRINGS : isCello() ? CELLO_STRINGS : null);
const stringHello = () => (isGuitar() ? GUITAR_HELLO : CELLO_HELLO);
const stringName = (m) => ((tuneStrings() || []).find(([, o]) => o === m) || ['?'])[0];
// Gitarre: hohe und tiefe E-Saite unterscheiden
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const stringLabel = (m) => (isGuitar() && m === 76 ? 'hohe e-Saite' : isGuitar() && m === 52 ? 'tiefe E-Saite' : `${stringName(m)}-Saite`);
const HELLO = () => `Spiel ein <b>${esc(noteName(tuneNote()))}</b> (oder einen anderen bequemen Ton) – ${isRecorder() ? 'ganz gleichmäßig pusten, nicht fester und nicht schwächer werden' : `locker und gerade, nicht mit ${isReed() ? 'dem Mund' : 'den Lippen'} nachdrücken`}.`;
const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };

// ---------- Auswertung eines Lieds ----------
/**
 * Mittlere Verstimmung eines Durchgangs aus den Messdaten (summary.diag des Players).
 * Je Note: Messpunkte im ruhigen Teil (ab Einsatz + 100 ms bis kurz vor Schluss), deren Ton höchstens
 * 60 Cent vom Notenton entfernt ist (richtiger Notenname) → Median der Abweichung. Dann Median über alle Noten.
 * → { cents, notes } oder null (unter 6 Noten zu unsicher).
 */
export function tuneOffset(diag) {
  if (!diag || !diag.notes || !diag.frames) return null;
  const per = [];
  let fi = 0;
  const frames = diag.frames;   // [t, midi, rms], nach Zeit sortiert
  for (const n of diag.notes) {
    if (n.midi == null) continue;
    const lag = n.lag || 0;
    const from = (n.onset != null ? n.onset : n.start + lag) + 100;
    const to = n.end + lag - 60;
    if (to - from < 120) continue;
    while (fi < frames.length && frames[fi][0] < from) fi++;
    const dev = [];
    for (let i = fi; i < frames.length && frames[i][0] <= to; i++) {
      const m = frames[i][1];
      if (m != null && Math.abs(m - n.midi) <= 0.6) dev.push((m - n.midi) * 100);
    }
    if (dev.length >= 4) per.push(median(dev));
  }
  if (per.length < 6) return null;
  return { cents: Math.round(median(per)), notes: per.length };
}

/** Hinweis fürs Ergebnis-Fenster (HTML) oder '' */
export function tuneTip(off) {
  if (!off || Math.abs(off.cents) < TUNE_TIP) return '';
  const low = off.cents < 0;
  if (isCello() || isGuitar()) {
    return `<span class="lag-tip tune-tip">🎚️ ${instDeine()} ${esc(inst().short)} klang im Schnitt <b>${Math.abs(off.cents)} Cent zu ${low ? 'tief' : 'hoch'}</b>
      – deshalb können Töne rot werden, obwohl die Finger richtig stehen. Die Saiten nachstimmen.
      <a href="#/stimmen">Jetzt stimmen ›</a></span>`;
  }
  return `<span class="lag-tip tune-tip">🎚️ ${instDeine()} ${esc(inst().short)} klang im Schnitt <b>${Math.abs(off.cents)} Cent zu ${low ? 'tief' : 'hoch'}</b>
    – deshalb können Töne rot werden, obwohl die ${esc(hasGrips() ? gripWord(true) : 'Töne')} stimmen. ${slideName()} ein Stück <b>${low ? 'reinschieben' : 'rausziehen'}</b>.
    <a href="#/stimmen">Jetzt stimmen ›</a></span>`;
}

// ---------- Anzeige ----------
// Stimmzug als einfache Zeichnung: Bogen (Trompete vorne, Posaune am Schallstück), Pfeil rein oder raus
function slideSvg(dir) {
  if (isReed() || isRecorder() || tuneStrings()) return '';   // Klarinette, Blockflöte, Cello, Gitarre: keine Zeichnung, der Text reicht
  const arrow = dir === 'rein'
    ? '<path class="tu-arrow" d="M196 60 H150 M162 48 L150 60 L162 72"/>'
    : dir === 'raus' ? '<path class="tu-arrow" d="M150 60 H196 M184 48 L196 60 L184 72"/>' : '';
  return `<svg class="tu-slide" viewBox="0 0 210 104" role="img" aria-label="Stimmzug ${dir || ''}">
    <path class="tu-tube" d="M6 40 H80 M6 80 H80"/>
    <path class="tu-tube tu-move" d="M70 40 H120 A20 20 0 0 1 120 80 H70" transform="translate(${dir === 'raus' ? 10 : dir === 'rein' ? -10 : 0} 0)"/>
    ${arrow}
    <text class="tu-cap" x="6" y="100">${slideName()}</text>
  </svg>`;
}

/**
 * Stimmgerät in el einbauen.
 * env: { getListener, a4, transpose, sim, micError, onTuned(cents), say?, setFinch? } – onTuned einmal, wenn gestimmt.
 * Mit say/setFinch (Aufwärmen) spricht der Fink der umgebenden Seite, sonst ein eigener.
 * → { stop(), destroy() }
 */
export function mountTuner(el, env) {
  el.innerHTML = `
    <div class="tuner-box">
      ${env.say ? '' : `<div class="tu-top">
        <div class="tu-finch" id="tu-finch">${finchSvg(80, 'normal')}</div>
        <p class="tu-say" id="tu-say" aria-live="polite">${tuneStrings() ? stringHello() : HELLO()}</p>
      </div>`}
      ${tuneStrings() ? `<div class="tu-strings" id="tu-strings" role="group" aria-label="Saite">${tuneStrings().slice().reverse().map(([n, m]) =>
        `<button class="chip" type="button" data-m="${m}">${esc(stringLabel(m))}</button>`).join('')}</div>` : ''}
      <div class="tu-read">
        <div class="tu-note" id="tu-note">–</div>
        <div class="tu-scale" aria-hidden="true">
          <span class="tu-band"></span><span class="tu-mid"></span><span class="tu-needle" id="tu-needle"></span>
          <span class="tu-lbl tu-l">zu tief</span><span class="tu-lbl tu-r">zu hoch</span>
        </div>
        <div class="tu-cents" id="tu-cents">&nbsp;</div>
        <div class="tu-hold"><span id="tu-hold"></span></div>
      </div>
      <div class="tu-advice" id="tu-advice">${slideSvg(null)}<p id="tu-adv-text">${isGuitar()
        ? 'Die <b>Stimmwirbel</b> sitzen oben am Kopf der Gitarre, einer für jede Saite. Saite straffer drehen macht höher, lockerer macht tiefer.'
        : isCello()
        ? 'Der <b>Feinstimmer</b> ist die kleine Schraube unten am Saitenhalter. Nach rechts drehen macht höher, nach links tiefer.'
        : `${slideWhere()} Rausziehen macht tiefer, reinschieben macht höher.`}</p></div>
      <p class="note-msg" id="tu-msg" hidden></p>
      <div class="tu-buttons">
        <button class="play" id="tu-go" type="button">▶ Stimmen</button>
        <button class="demo" id="tu-hear" type="button">🔊 ${isGuitar() ? esc(stringLabel(76)) : isCello() ? 'A-Saite' : esc(noteName(tuneNote()))} anhören</button>
      </div>
    </div>`;
  const $ = (s) => el.querySelector(s);
  const tone = createTone();
  let listener = null, off = null, raf = 0, timers = [], run = 0;
  let pts = [];                        // [t, midi] der letzten SMOOTH_MS
  let quietUntil = 0;
  let okSince = null, lastOk = null, tuned = false, shown = null, latest = null, hold = 0;
  // Cello, Gitarre: gewählte Saite (notierte MIDI-Tonhöhe; Cello klingt wie notiert), gestimmte Saiten
  let target = isGuitar() ? 76 : isCello() ? 57 : null;
  const done = new Set();
  const markStrings = () => el.querySelectorAll('#tu-strings [data-m]').forEach((b) => {
    const m = Number(b.dataset.m);
    b.classList.toggle('on', m === target);
    b.textContent = `${done.has(m) ? '✓ ' : ''}${stringLabel(m)}`;
  });
  // Abstand in Cent: zur gewählten Saite (Cello) oder zum nächsten Halbton
  const centsOf = (m) => Math.round((target != null ? m - target : m - Math.round(m)) * 100);
  const near = (m) => target == null || Math.abs(m - target) <= 1.5;

  const say = env.say || ((h) => { $('#tu-say').innerHTML = h; });
  const setFinch = env.setFinch || ((mood) => { $('#tu-finch').innerHTML = finchSvg(80, mood); });

  function stop() {
    run++;
    if (off) { off(); off = null; }
    cancelAnimationFrame(raf); raf = 0;
    timers.forEach(clearTimeout); timers = [];
    if (listener && listener.sim) listener.sim.cancel();
    $('#tu-go').textContent = '▶ Stimmen';
    $('#tu-go').classList.remove('stop');
  }

  function show(midi) {
    const needle = $('#tu-needle'), note = $('#tu-note'), cents = $('#tu-cents'), adv = $('#tu-advice');
    if (midi == null) {
      note.textContent = '–'; cents.innerHTML = '&nbsp;'; needle.style.left = '50%'; needle.classList.remove('ok');
      return;
    }
    if (!near(midi)) {   // Cello: ganz anderer Ton als die gewählte Saite
      note.textContent = noteName(Math.round(midi));
      cents.textContent = `Das ist nicht die ${stringLabel(target)}`;
      needle.style.left = '50%'; needle.classList.remove('ok');
      if (shown !== 'far') { shown = 'far'; adv.innerHTML = `<p id="tu-adv-text">Andere Saite gemeint? Oben die Saite antippen, die du spielst. Klingt sie ganz anders als beim Anhören, stimmt sie besser jemand Erwachsenes oder deine Lehrkraft am Wirbel.</p>`; }
      return;
    }
    const c = centsOf(midi);
    note.textContent = target != null ? stringLabel(target) : noteName(Math.round(midi));
    needle.style.left = `${50 + Math.max(-50, Math.min(50, c))}%`;
    const ok = Math.abs(c) <= TUNE_OK;
    needle.classList.toggle('ok', ok);
    cents.textContent = ok ? (c === 0 ? 'genau richtig' : `${c > 0 ? '+' : '−'}${Math.abs(c)} Cent – passt`) : `${Math.abs(c)} Cent zu ${c < 0 ? 'tief' : 'hoch'}`;
    const dir = ok ? 'ok' : c < 0 ? 'rein' : 'raus';
    if (dir !== shown) {
      shown = dir;
      const how = Math.abs(c) > 30 ? 'ein gutes Stück' : 'ein kleines Stück';
      adv.innerHTML = slideSvg(ok ? null : dir) + `<p id="tu-adv-text">${isGuitar()
        ? (ok ? '✓ Die Saite stimmt. Noch kurz weiter klingen lassen …'
          : Math.abs(c) > 45 ? `Zu ${c < 0 ? 'tief' : 'hoch'} – ganz schön weit daneben. Am besten hilft dir jemand Erwachsenes oder deine Lehrkraft: Zu straff gedreht kann eine Saite reißen.`
          : `Zu ${c < 0 ? 'tief' : 'hoch'}: Stimmwirbel ${how} drehen, so dass die Saite <b>${c < 0 ? 'straffer' : 'lockerer'}</b> wird, dann neu zupfen.`)
        : isCello()
        ? (ok ? '✓ Die Saite stimmt. Noch kurz weiter klingen lassen …'
          : Math.abs(c) > 45 ? `Zu ${c < 0 ? 'tief' : 'hoch'} – so weit, dass besser jemand Erwachsenes oder deine Lehrkraft am Wirbel stimmt. Bis dahin: Feinstimmer nach ${c < 0 ? 'rechts' : 'links'} drehen.`
          : `Zu ${c < 0 ? 'tief' : 'hoch'}: Feinstimmer ${how} nach <b>${c < 0 ? 'rechts' : 'links'}</b> drehen, dann neu spielen.`)
        : ok
        ? `✓ ${slideDer().replace('d', 'D')} ${slideName()} passt. Ton ruhig weiter halten …`
        : `Zu ${c < 0 ? 'tief' : 'hoch'}: Absetzen, ${slideName()} ${how} <b>${dir === 'rein' ? 'reinschieben' : 'rausziehen'}</b>, dann neu anblasen.${isRecorder() ? (dir === 'rein' ? ' Ist es schon ganz drin, die Flöte in den Händen wärmen und etwas kräftiger pusten.' : ' Oder etwas sanfter pusten.') : ''}`}</p>`;
    }
  }

  function onFrame(f) {
    if (f.t < quietUntil) { pts = []; latest = null; okSince = null; hold = 0; return; }
    const voiced = f.midi != null && f.rms >= listener.gate;
    if (voiced) pts.push([f.t, f.midi]);
    while (pts.length && pts[0][0] < f.t - SMOOTH_MS) pts.shift();
    const m = pts.length >= 4 ? median(pts.map((p) => p[1])) : null;
    // nur zählen, wenn die letzten Messpunkte zu einem Ton gehören (nicht beim Wechsel)
    const ok = m != null && voiced && near(m) && Math.abs(centsOf(m)) <= TUNE_OK;
    if (ok) {
      if (okSince == null || (lastOk != null && f.t - lastOk > GAP_MS)) okSince = f.t;
      lastOk = f.t;
    } else if (lastOk != null && f.t - lastOk > GAP_MS) okSince = null;
    latest = m;
    hold = okSince == null ? 0 : (f.t - okSince) / TUNED_MS;
    if (!tuned && hold >= 1) {
      tuned = true;
      setFinch('happy');
      if (target != null) {
        done.add(target);
        markStrings();
        const next = tuneStrings().map(([, o]) => o).find((o) => !done.has(o));
        say(next ? `🎉 <b>${cap(stringLabel(target))} gestimmt!</b> Jetzt die ${stringLabel(next)} antippen.`
          : `🎉 <b>Alle ${isGuitar() ? 'sechs' : 'vier'} Saiten gestimmt!</b> Wenn du an einer gedreht hast, die anderen noch einmal kurz prüfen.`);
        if (env.onTuned) env.onTuned(centsOf(m));
        return;
      }
      say(`🎉 <b>Gestimmt!</b> ${instDie() === 'das' ? 'Das' : 'Die'} ${esc(inst().short)} passt. Nach ein paar Minuten Spielen wird ${instSie()} wärmer und etwas höher – dann ruhig nochmal prüfen.`);
      if (env.onTuned) env.onTuned(Math.round((m - Math.round(m)) * 100));
    }
  }

  async function start() {
    stop();
    const r = run;
    $('#tu-msg').hidden = true;
    try {
      listener = await env.getListener();
      listener.setA4(env.a4);
    } catch (e) {
      $('#tu-msg').textContent = env.micError ? env.micError(e).replace(' Die Übung läuft ohne Zuhören.', '') : 'Das Mikrofon ließ sich nicht starten.';
      $('#tu-msg').hidden = false;
      return;
    }
    if (r !== run) return;
    $('#tu-go').textContent = '■ Stopp';
    $('#tu-go').classList.add('stop');
    tuned = false; okSince = null; lastOk = null; pts = []; shown = null; latest = null; hold = 0;
    setFinch('normal');
    say('Einen Moment still … ich höre, wie laut es im Zimmer ist.');
    const quiet = [];
    off = listener.onFrame((f) => quiet.push(f.rms));
    timers.push(setTimeout(() => {
      if (r !== run) return;
      off(); off = null;
      quiet.sort((a, b) => a - b);
      if (quiet.length > 5) listener.setNoiseFloor(quiet[Math.floor(quiet.length * 0.3)]);
      say(target != null ? `Jetzt die <b>${stringLabel(target)}</b> ${isGuitar() ? 'zupfen und klingen lassen' : 'lang streichen oder zupfen'}.` : `Jetzt spielen: am besten <b>${esc(noteName(tuneNote()))}</b>, lang und gerade.`);
      if (listener.sim) {
        // Simulation: erst 30 Cent zu tief, dann (wie nach dem Reinschieben) fast genau
        const t = performance.now();
        const want = env.sim === 'hoch' ? 0.35 : -0.3;
        const base = target != null ? target : tuneNote();   // notiert (Cello: gleich klingend)
        listener.sim.play([{ at: t + 400, dur: 2600, midi: base + want }, { at: t + 3800, dur: 3500, midi: base + 0.04 }]);
      }
      off = listener.onFrame(onFrame);
      const frame = () => {
        if (r !== run) return;
        show(latest);
        $('#tu-hold').style.width = `${Math.min(100, hold * 100)}%`;
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }, QUIET_MS));
  }

  $('#tu-go').addEventListener('click', () => { if (off || timers.length) stop(); else start(); });
  $('#tu-hear').addEventListener('click', () => {
    quietUntil = performance.now() + LISTEN_PAUSE_MS;   // den eigenen Ton nicht messen
    tone.play((target != null ? target : tuneNote()) + (env.transpose || 0));
  });
  // Cello: Saite wählen (läuft das Stimmen, geht es mit der neuen Saite weiter)
  el.querySelectorAll('#tu-strings [data-m]').forEach((b) => b.addEventListener('click', () => {
    target = Number(b.dataset.m);
    tuned = false; okSince = null; lastOk = null; pts = []; shown = null; hold = 0;
    markStrings();
    el.querySelector('#tu-hear').textContent = `🔊 ${stringLabel(target)} anhören`;
    if (!off) say(stringHello());
    else say(`Jetzt die <b>${stringLabel(target)}</b> ${isGuitar() ? 'zupfen und klingen lassen' : 'lang streichen oder zupfen'}.`);
  }));
  markStrings();
  const onHide = () => { if (document.visibilityState === 'hidden') { stop(); listener = null; } };
  document.addEventListener('visibilitychange', onHide);

  return {
    stop,
    destroy() { stop(); tone.close(); document.removeEventListener('visibilitychange', onHide); },
  };
}

// ---------- Seite #/stimmen ----------
export function viewTuner(root, env) {
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lieder</a>
      <h1 class="bar-title">🎚️ ${esc(inst().short)} stimmen</h1>
    </header>
    <main class="ear tune-page">
      <div id="tu-box"></div>
      <section class="panel tu-tips">
        <h2>So geht's</h2>
        ${isGuitar() ? `<ol>
          <li><b>Saite antippen</b> (E, A, D, G, H oder e) und mit „anhören“ hören, wie sie klingen soll.</li>
          <li><b>Leere Saite kräftig zupfen</b> und klingen lassen – die anderen Saiten mit der Hand abdämpfen.</li>
          <li><b>Nadel links (zu tief):</b> Stimmwirbel so drehen, dass die Saite straffer wird. <b>Nadel rechts (zu hoch):</b> lockerer. Immer nur ein kleines Stück, dann neu zupfen.</li>
          <li><b>Sehr weit daneben?</b> Dann hilft besser jemand Erwachsenes oder deine Lehrkraft – zu straff gedreht kann eine Saite reißen.</li>
          <li><b>Grün und still:</b> gestimmt! 🎉 Dann die nächste Saite.</li>
        </ol>` : isCello() ? `<ol>
          <li><b>Saite antippen</b> (A, D, G oder C) und mit „anhören“ hören, wie sie klingen soll.</li>
          <li><b>Saite lang streichen oder zupfen</b> und klingen lassen.</li>
          <li><b>Nadel links (zu tief):</b> Feinstimmer nach rechts drehen. <b>Nadel rechts (zu hoch):</b> nach links drehen. Immer nur ein kleines Stück.</li>
          <li><b>Sehr weit daneben?</b> Dann stimmt besser jemand Erwachsenes oder deine Lehrkraft mit dem Wirbel oben am Cello – Saiten können reißen.</li>
          <li><b>Grün und still:</b> gestimmt! 🎉 Dann die nächste Saite.</li>
        </ol>` : `<ol>
          <li><b>Erst einspielen:</b> ${inst().neuter ? 'Ein kaltes' : 'Eine kalte'} ${esc(inst().short)} klingt tiefer. Ein, zwei Minuten spielen (oder das Aufwärmen), dann stimmen.</li>
          <li><b>Ton lang und gerade spielen</b> – am besten ${esc(noteName(tuneNote()))}. ${isRecorder() ? 'Immer gleich stark pusten: Fester pusten macht höher, schwächer macht tiefer.' : `Nicht mit ${!isReed() ? 'den Lippen' : 'dem Mund'} nach oben oder unten drücken.`}${usesSlide() ? ' Den Zug ganz drin lassen (Zug 1).' : ''}</li>
          <li><b>Nadel links (zu tief):</b> ${slideName()} reinschieben. <b>Nadel rechts (zu hoch):</b> ${slideName()} rausziehen. Immer nur ein kleines Stück, dann neu anblasen.</li>
          <li><b>Grün und still:</b> gestimmt! 🎉</li>
        </ol>`}
        <p class="muted">Kammerton: a' = ${env.a4} Hz (ändern unter Einstellungen). Die Töne werden so angezeigt, wie sie in deinen Noten stehen (${esc(inst().name)}).</p>
      </section>
      ${env.sim ? '<p class="info"><b>Simulation</b> – die App spielt erst zu tief, dann richtig.</p>' : ''}
    </main>`;
  const t = mountTuner(root.querySelector('#tu-box'), env);
  return () => t.destroy();
}
