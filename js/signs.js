// Musikzeichen und Notenschlüssel (seit 0.91.0, Nutzer-Wunsch 01.01.2027): #/zeichen (Laut und leise),
// #/zeichen/schluessel (Notenschlüssel), #/zeichen/quiz (acht Fragen, Ergebnis unter der Id quiz-zeichen).
// #/zeichen/betonung (kurz, betont, gehalten; seit 0.109.0).
// Alles zum Ansehen und Antippen, das Mikrofon bleibt aus. Töne: Klang des eigenen Instruments, bei den Schlüsseln Klavier.

import { createFxAudio } from './fx-audio.js';
import { inst, instShift, readsBass } from './settings.js';
import { showAbc } from './concert.js';
import { isCello, isGuitar, isRecorder, isReed, isVoice, isNatural } from './exercises.js';
import { finchSvg } from './finch.js';
import { getState, mutate, recordPlay, songResult } from './store.js';
import { starsHtml } from './stars.js';
import { ARTS } from './pieces.js';
import { cheerBefore, cheerAfter, showCheer } from './cheer.js';

export const SIGN_QUIZ = 'quiz-zeichen';
export const signTitle = (id) => (id === SIGN_QUIZ ? 'Musikzeichen-Quiz' : '');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FILES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_S = 0.5, LAST_S = 1.3;

// ---------- Zeichen ----------
// vol: Lautstärke am Anfang und am Ende
const VOL = { pp: 0.2, p: 0.4, mp: 0.75, mf: 1.2, f: 1.9, ff: 2.9 };
export const SIGNS = [
  { id: 'p', name: 'Piano', say: 'leise', text: 'Spiel leise, als würde nebenan jemand schlafen.', vol: ['p', 'p'] },
  { id: 'f', name: 'Forte', say: 'laut', text: 'Spiel laut und kräftig, damit dich auch die letzte Reihe hört.', vol: ['f', 'f'] },
  { id: 'cresc', name: 'Crescendo', speak: 'kre-schen-do', say: 'lauter werden', text: 'Die Gabel geht auf: Fang leise an und werde Ton für Ton lauter.', vol: ['p', 'f'] },
  { id: 'decresc', name: 'Decrescendo', speak: 'de-kre-schen-do', say: 'leiser werden', text: 'Die Gabel geht zu: Fang laut an und werde Ton für Ton leiser. Manchmal steht dafür auch „dim.“ (Diminuendo).', vol: ['f', 'p'] },
];
export const STEPS = [
  { id: 'pp', name: 'Pianissimo', say: 'sehr leise' }, { id: 'p', name: 'Piano', say: 'leise' }, { id: 'mp', name: 'Mezzopiano', say: 'halb leise' },
  { id: 'mf', name: 'Mezzoforte', say: 'halb laut' }, { id: 'f', name: 'Forte', say: 'laut' }, { id: 'ff', name: 'Fortissimo', say: 'sehr laut' },
];
/** Zeile über den Noten (seit 0.92.0): welche Lautstärke-Zeichen im Stück stehen und was sie heißen */
export function loudTip(abc) {
  const has = (t) => abc.includes(`!${t}!`);
  const list = STEPS.filter((s) => has(s.id)).map((s) => `<i class="dyn-sign">${s.id}</i> ${s.say}`);
  if (has('crescendo(')) list.push('<b>&lt;</b> lauter werden');
  if (has('diminuendo(')) list.push('<b>&gt;</b> leiser werden');
  return list.length ? `<p class="ex-tip loud-tip">🔊 ${list.join(' · ')}. Die Lautstärke wird nicht bewertet. <a href="#/zeichen">Zeichen anhören</a></p>` : '';
}
// Kurz, betont, gehalten (seit 0.109.0): on = Noten der kleinen Melodie, die das Zeichen tragen
const ART_INFO = {
  stacc: { text: 'Ein Punkt am Notenkopf: Spiel die Note nur etwa halb so lang. Danach ist eine kleine Lücke, das Tempo bleibt gleich.', on: [0, 1, 2, 3] },
  tenuto: { text: 'Ein Strich am Notenkopf: Halte die Note breit und bis ganz zum Schluss aus, ohne Lücke zur nächsten.', on: [0, 1, 2, 3] },
  accent: { text: 'Ein liegendes Dach: Stoß diese Note kräftiger an als die anderen.', on: [0, 2] },
  marcato: { text: 'Ein stehendes Dach: noch kräftiger als der Akzent und dabei etwas kürzer.', on: [0, 2] },
  fermata: { text: 'Ein Bogen mit Punkt: Halte den Ton länger aus, bis der Dirigent weitergeht. Beim Üben in der App läuft der Ball hier normal weiter.', on: [4] },
  breath: { text: 'Ein Komma über den Noten: Hol nach dieser Note kurz Luft. Dafür darf sie ein kleines bisschen kürzer sein.', on: [3] },
};
const ART_PATH = {
  stacc: '<circle cx="10" cy="10" r="2.6" fill="currentColor"/>', tenuto: '<path d="M4 10h12"/>', accent: '<path d="M3 5.5 17 10 3 14.5"/>', marcato: '<path d="M5.5 16 10 4l4.5 12"/>',
  fermata: '<path d="M2.5 14a7.5 7.5 0 0 1 15 0"/><circle cx="10" cy="13" r="1.8" fill="currentColor" stroke="none"/>',
  breath: '<path d="M11.5 4.5c2.6 3 1.4 7.5-2.5 10"/><circle cx="10" cy="6" r="2.4" fill="currentColor" stroke="none"/>',
};
export const artIcon = (id) => `<svg class="art-icon" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART_PATH[id]}</svg>`;
/** Zeile über den Noten: welche Artikulation im Stück steht (arts aus pieceSong) */
export function artTip(arts) {
  const list = ARTS.filter((a) => (arts || []).includes(a.id));
  if (!list.length) return '';
  const short = list.some((a) => a.short), hold = list.some((a) => a.id === 'fermata');
  return `<p class="ex-tip loud-tip">🎯 ${list.map((a) => `<b>${artIcon(a.id)}</b> ${a.say}`).join(' · ')}.${short ? ' Kurze Noten darfst du auch kurz spielen, die Länge zählt dort nicht.' : ''}${hold ? ' Der Ball wartet bei der Fermate nicht.' : ''} <a href="#/zeichen/betonung">Zeichen anhören</a></p>`;
}
export function artAbc(id) {
  const { key, abc } = melody(), a = ARTS.find((x) => x.id === id), n = abc.map((t, i) => (ART_INFO[id].on.includes(i) ? a.abc + t : t));
  const out = `X:1\nM:4/4\nL:1/8\n${key}\n${n.slice(0, 4).join(' ')} | ${n[4]} |]`;
  return instShift() ? showAbc(out) : out;
}
// So klingt es: Längen und Betonung der fünf Töne
const artNotes = (id) => {
  const on = ART_INFO[id].on, len = { stacc: 0.45, marcato: 0.7, breath: 0.6 }[id] || 1, v = { accent: 1.9, marcato: 2.3 }[id] || 1;
  return [0, 1, 2, 3, 4].map((i) => {
    const full = i === 4 ? (id === 'fermata' ? 2.4 : LAST_S) : NOTE_S;
    return { at: i * NOTE_S, len: on.includes(i) ? full * len : full, v: on.includes(i) ? v : 1 };
  });
};

const howTo = () => (inst().drums ? 'Leise heißt: kleine Bewegung, Stöcke nah am Fell. Laut heißt: weiter ausholen. Das Tempo bleibt gleich.'
  : isVoice() ? 'Leise heißt nicht hauchen: Stütze den Ton mit viel Atem. Laut heißt nicht schreien: Mach den Mund weit auf.'
    : isRecorder() ? 'Die Blockflöte kann nur wenig lauter und leiser werden: Bläst du zu stark, wird der Ton zu hoch. Spiel Leises deshalb weich und Lautes breit und klar.'
      : isCello() ? 'Laut heißt: mehr Bogen und mehr Gewicht aus dem Arm. Leise heißt: weniger Bogen. Beim Zupfen zupfst du stärker oder sanfter.'
        : isGuitar() ? 'Leise heißt: die Saiten nur streicheln. Laut heißt: kräftiger anschlagen, aber so, dass nichts schnarrt.'
          : isReed() ? 'Laut heißt: mehr Luft, nicht fester zudrücken. Auch leise Töne brauchen schnelle Luft, sonst werden sie wackelig.'
          : 'Laut heißt: mehr Luft, nicht mehr Druck auf die Lippen. Auch leise Töne brauchen schnelle Luft, sonst werden sie wackelig.');

// Kleine Melodie im Notenbild des Instruments: Notentext und notierte Tonhöhen
function melody() {
  if (inst().drums) return { key: 'K:C clef=perc', abc: ['c2', 'c2', 'c2', 'c2', 'c8'], midi: [38, 38, 38, 38, 38] };
  if (isCello()) return { key: 'K:D clef=bass', abc: ['D,2', 'E,2', 'F,2', 'G,2', 'D,8'], midi: [50, 52, 54, 55, 50] };
  if (isNatural()) return { key: 'K:C', abc: ['G2', 'c2', 'e2', 'g2', 'c8'], midi: [67, 72, 76, 79, 72] };
  return { key: 'K:C', abc: ['G2', 'A2', 'B2', 'c2', 'G8'], midi: [67, 69, 71, 72, 67] };
}
export function signAbc(id) {
  const { key, abc } = melody(), n = [...abc];
  if (id === 'cresc') { n[0] = `!p!${n[0]}`; n[1] = `!crescendo(!${n[1]}`; n[3] = `!crescendo)!${n[3]}`; n[4] = `!f!${n[4]}`; }
  else if (id === 'decresc') { n[0] = `!f!${n[0]}`; n[1] = `!diminuendo(!${n[1]}`; n[3] = `!diminuendo)!${n[3]}`; n[4] = `!p!${n[4]}`; }
  else n[0] = `!${id}!${n[0]}`;
  const out = `X:1\nM:4/4\nL:1/8\n${key}\n${n.slice(0, 4).join(' ')} | ${n[4]} |]`;
  return instShift() ? showAbc(out) : out;
}

// ---------- Notenschlüssel ----------
export const CLEFS = [
  { id: 'treble', name: 'Violinschlüssel', alias: 'G-Schlüssel', ref: "g'", note: 'G', midi: 67,
    text: 'Seine Schnecke kringelt sich um die zweite Linie von unten. Dort wohnt das g\'.', who: 'Trompete, Klarinette, Flöte, Geige, Gitarre, Gesang und die rechte Hand am Klavier',
    lines: [['E', "e'"], ['G', "g'"], ['B', "h'"], ['d', "d''"], ['f', "f''"]], spaces: [['F', "f'"], ['A', "a'"], ['c', "c''"], ['e', "e''"]],
    rhyme: ['Es geht hurtig durch Fleiß', 'Fritz aß Citronen-Eis'] },
  { id: 'bass', name: 'Bassschlüssel', alias: 'F-Schlüssel', ref: 'f', note: 'F,', midi: 53,
    text: 'Seine zwei Punkte stehen über und unter der zweiten Linie von oben. Dort wohnt das f.', who: 'Cello, Kontrabass, Posaune, Euphonium, Tuba, Fagott und die linke Hand am Klavier',
    lines: [['G,,', 'G'], ['B,,', 'H'], ['D,', 'd'], ['F,', 'f'], ['A,', 'a']], spaces: [['A,,', 'A'], ['C,', 'c'], ['E,', 'e'], ['G,', 'g']],
    rhyme: ['Große Hunde dürfen fast alles', 'Alle Cellisten essen gern'] },
  { id: 'alto', name: 'Altschlüssel', alias: 'C-Schlüssel', ref: "c'", note: 'C', midi: 60,
    text: 'Seine Mitte zeigt auf die mittlere Linie. Dort wohnt das c\'.', who: 'die Bratsche (sie ist etwas größer und tiefer als die Geige)' },
  { id: 'tenor', name: 'Tenorschlüssel', alias: 'auch ein C-Schlüssel', ref: "c'", note: 'C', midi: 60,
    text: 'Er sieht aus wie der Altschlüssel, sitzt aber eine Linie höher. So passen hohe Töne besser ins Notenbild.', who: 'Cello, Posaune und Fagott, wenn sie hoch spielen' },
  { id: 'perc', name: 'Schlagzeugschlüssel', alias: 'ohne Tonhöhe',
    text: 'Zwei dicke Striche. Hier zeigt die Linie keinen Ton, sondern welche Trommel oder welches Becken dran ist.', who: 'Schlagzeug und Trommeln' },
];
const ownClef = () => (inst().drums ? 'perc' : readsBass() ? 'bass' : 'treble');
const staff = (clef, body, len = 1) => `X:1\nM:none\nL:${len}\nK:C clef=${clef}\n${body} |]`;
export const clefAbcOf = (c) => staff(c.id, c.id === 'perc' ? '"_Bass"F2 "_Trommel"c2' : c.note, c.id === 'perc' ? '1/4' : 1);
const rowAbc = (c, list) => staff(c.id, list.map(([n, name]) => `"_${name}"${n}`).join(' '));

// ---------- Ton ----------
function createSound() {
  const fx = createFxAudio(() => true, 1, 3000);
  const buffers = new Map();
  let nodes = [], timers = [], run = 0, closed = false;
  const stop = () => { run++; nodes.forEach((n) => { try { n.stop(); } catch (e) { /* schon aus */ } }); nodes = []; timers.forEach(clearTimeout); timers = []; };
  async function load(folder, m) {
    const url = `./sounds/${folder}/${FILES[m % 12]}${Math.floor(m / 12) - 1}.mp3`;
    if (!buffers.has(url)) {
      const data = await (await fetch(url)).arrayBuffer(), ctx = fx.context();
      if (!ctx) throw new Error('kein Ton-Kanal');
      buffers.set(url, await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail)));
    }
    return buffers.get(url);
  }
  // notes: [{ m (klingend), at, len }] in Sekunden; from, to = Lautstärke am Anfang und Ende
  async function play(folder, notes, from, to, onEnd) {
    stop();
    const me = run;
    fx.unlock();
    let bufs;
    try { bufs = await Promise.all(notes.map((n) => load(folder, n.m))); } catch (e) { if (me === run && onEnd) onEnd(); return; }
    if (me !== run || closed) return;
    const last = notes[notes.length - 1], end = last.at + last.len;
    fx.play((ctx, out) => {
      if (me !== run) return;
      const t = ctx.currentTime + 0.05, g = ctx.createGain(), soft = ctx.createBiquadFilter();
      // Leise Töne sind auch dunkler, laute heller
      const bright = (v) => Math.min(12000, 1400 + 5200 * v);
      soft.type = 'lowpass'; soft.Q.value = 0.3;
      g.gain.setValueAtTime(from, t); g.gain.linearRampToValueAtTime(to, t + end - 0.3);
      soft.frequency.setValueAtTime(bright(from), t); soft.frequency.linearRampToValueAtTime(bright(to), t + end - 0.3);
      soft.connect(g); g.connect(out);
      notes.forEach((n, i) => {
        const s = ctx.createBufferSource(), e = ctx.createGain(), a = t + n.at, z = a + Math.min(n.len, bufs[i].duration);
        e.gain.setValueAtTime(n.v || 1, a); e.gain.setValueAtTime(n.v || 1, Math.max(a, z - 0.07)); e.gain.linearRampToValueAtTime(0, z);
        s.buffer = bufs[i]; s.connect(e); e.connect(soft); s.start(a); s.stop(z + 0.02);
        nodes.push(s);
      });
    });
    if (onEnd) timers.push(setTimeout(() => { if (me === run) onEnd(); }, end * 1000 + 150));
  }
  return {
    stop,
    /** Die kleine Melodie mit Lautstärke von → bis (Namen aus VOL) */
    melody(from, to, onEnd) {
      const ins = inst(), boost = ins.drums ? 1.9 : 1;
      play(ins.sounds, melody().midi.map((m, i) => ({ m: m + ins.transpose, at: i * NOTE_S, len: i === 4 ? LAST_S : NOTE_S })), VOL[from] * boost, VOL[to] * boost, onEnd);
    },
    /** Dieselbe Melodie mit Punkten, Akzenten … (seit 0.109.0) */
    art(id, onEnd) {
      const ins = inst(), boost = ins.drums ? 1.9 : 1, q = artNotes(id);
      play(ins.sounds, melody().midi.map((m, i) => ({ m: m + ins.transpose, ...q[i] })), 0.9 * boost, 0.9 * boost, onEnd);
    },
    piano(m, onEnd) { play('acoustic_grand_piano-mp3', [{ m, at: 0, len: 1.8 }], 1.4, 1.4, onEnd); },
    close() { closed = true; stop(); fx.close(); },
  };
}

// ---------- Ansicht ----------
const TABS = [['', 'Laut und leise'], ['betonung', 'Kurz und betont'], ['schluessel', 'Notenschlüssel'], ['quiz', 'Quiz']];
const draw = (el, abc, width) => window.ABCJS.renderAbc(el, abc, { add_classes: true, responsive: 'resize', staffwidth: width, paddingtop: 4, paddingbottom: 4, paddingleft: 6, paddingright: 6,
  format: { annotationfont: 'Arial 13 bold' } });

// env: { profile, tab }
export function viewSigns(root, env) {
  if (!env.profile) { location.hash = '#/'; return () => {}; }
  const tab = TABS.some(([k]) => k === env.tab) ? env.tab : '';
  const sound = createSound();
  root.innerHTML = `
    <header class="bar">
      <a class="back" href="#/" aria-label="Zurück zur Startseite">‹ Lernpfad</a>
      <h1 class="bar-title">🎼 Musikzeichen</h1>
    </header>
    <main class="signs">
      <nav class="seg sn-tabs" aria-label="Themen">${TABS.map(([k, n]) => `<button type="button" data-tab="${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
      <div id="sn-body"></div>
    </main>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => location.replace(`#/zeichen${b.dataset.tab ? `/${b.dataset.tab}` : ''}`)));
  const body = root.querySelector('#sn-body');
  let quit = () => {};
  if (tab === 'quiz') quit = quizView(body, env, sound); else if (tab === 'betonung') artView(body, sound); else if (tab) clefView(body, sound); else loudView(body, sound);
  return () => { quit(); sound.close(); };
}

// Knöpfe „Anhören“: Nochmal tippen hält an
function hearButtons(root, sound, play) {
  let on = null;
  const off = () => { if (on) on.classList.remove('hearing'); on = null; };
  root.querySelectorAll('[data-hear]').forEach((b) => b.addEventListener('click', () => {
    const same = on === b;
    off(); sound.stop();
    if (same) return;
    on = b; b.classList.add('hearing');
    play(b.dataset.hear, () => { if (on === b) off(); });
  }));
}

function loudView(el, sound) {
  el.innerHTML = `
    <section class="panel sn-intro">${finchSvg(64, 'sing')}<p>Diese Zeichen stehen unter den Noten und sagen dir, wie laut du spielst. Die Namen sind Italienisch. Tippe auf „Anhören“: Es ist immer dieselbe Melodie, nur die Lautstärke ändert sich.</p></section>
    <div class="sn-grid">${SIGNS.map((s) => `<section class="panel sn-card">
      <h2>${s.name} <span>= ${s.say}</span></h2>${s.speak ? `<p class="muted sn-speak">gesprochen: ${s.speak}</p>` : ''}
      <div class="sheet"><div data-abc="${s.id}"></div></div>
      <p>${esc(s.text)}</p>
      <button class="demo" type="button" data-hear="${s.id}">🔊 Anhören</button></section>`).join('')}</div>
    <section class="panel"><h2>Von ganz leise bis ganz laut</h2>
      <p>Ein zweiter Buchstabe macht es stärker, ein <b>m</b> (Mezzo = halb) schwächt es ab. Tippe die Stufen an:</p>
      <div class="sn-steps">${STEPS.map((s, i) => `<button type="button" data-hear="${s.id}"><i style="height:${18 + i * 15}px"></i><b>${s.id}</b><span>${s.name}</span><small>${s.say}</small></button>`).join('')}</div></section>
    <p class="ex-tip">💡 <b>So geht es bei dir:</b> ${howTo()}</p>
    <p><a class="play" href="#/zeichen/quiz">▶ Zum Quiz</a></p>`;
  el.querySelectorAll('[data-abc]').forEach((x) => draw(x, signAbc(x.dataset.abc), 260));
  hearButtons(el, sound, (id, end) => { const s = SIGNS.find((x) => x.id === id); sound.melody(s ? s.vol[0] : id, s ? s.vol[1] : id, end); });
}

function artView(el, sound) {
  const list = ARTS.filter((a) => !inst().drums || ['accent', 'marcato', 'fermata'].includes(a.id));
  el.innerHTML = `
    <section class="panel sn-intro">${finchSvg(64, 'sing')}<p>Diese Zeichen stehen direkt über oder unter einer Note und sagen dir, wie du sie spielst. Tippe auf „Anhören“: Es ist immer dieselbe Melodie.</p></section>
    <div class="sn-grid">${list.map((a) => `<section class="panel sn-card">
      <h2>${artIcon(a.id)} ${a.name} <span>= ${a.say}</span></h2>
      <div class="sheet"><div data-art="${a.id}"></div></div>
      <p>${esc(ART_INFO[a.id].text)}</p>
      <button class="demo" type="button" data-hear="${a.id}">🔊 Anhören</button></section>`).join('')}</div>`;
  el.querySelectorAll('[data-art]').forEach((x) => draw(x, artAbc(x.dataset.art), 260));
  hearButtons(el, sound, (id, end) => sound.art(id, end));
}

function clefView(el, sound) {
  const own = ownClef(), list = [...CLEFS].sort((a, b) => (b.id === own) - (a.id === own));
  el.innerHTML = `
    <section class="panel sn-intro">${finchSvg(64, 'normal')}<p>Der Schlüssel steht ganz vorn in jeder Zeile. Er schließt die Noten auf: Erst durch ihn weißt du, welche Linie welcher Ton ist. Die orange Note zeigt, wo sein Ton wohnt.</p></section>
    <div class="sn-grid">${list.map((c) => `<section class="panel sn-card${c.id === own ? ' own' : ''}">
      <h2>${c.name}${c.id === own ? ' <span class="sn-own">deiner</span>' : ''}</h2><p class="muted sn-speak">${c.alias}</p>
      <div class="sheet small"><div data-clef="${c.id}"></div></div>
      <p>${esc(c.text)}</p>
      ${c.midi ? `<button class="demo" type="button" data-hear="${c.midi}">🔊 ${c.ref} am Klavier</button>` : ''}
      <p class="muted">Den lesen: ${c.who}.</p>
      ${c.rhyme ? `<h3>Auf den Linien</h3><div class="sheet"><div data-row="${c.id}:lines"></div></div><p class="sn-rhyme">${rhyme(c.rhyme[0])}</p>
        <h3>In den Zwischenräumen</h3><div class="sheet"><div data-row="${c.id}:spaces"></div></div><p class="sn-rhyme">${rhyme(c.rhyme[1])}</p>` : ''}</section>`).join('')}</div>
    <section class="panel"><h2>Derselbe Ton, drei Plätze</h2>
      <p>Hier steht dreimal das c' (am Klavier das C in der Mitte). Es klingt immer gleich und sieht doch jedes Mal anders aus.</p>
      <div class="sn-three">${['treble', 'alto', 'bass'].map((c) => `<div class="sheet small"><div data-same="${c}"></div></div>`).join('')}</div>
      <button class="demo" type="button" data-hear="60">🔊 c' am Klavier</button></section>
    <p><a class="play" href="#/zeichen/quiz">▶ Zum Quiz</a></p>`;
  const by = (id) => CLEFS.find((c) => c.id === id);
  el.querySelectorAll('[data-clef]').forEach((x) => { draw(x, clefAbcOf(by(x.dataset.clef)), by(x.dataset.clef).midi ? 130 : 200); if (by(x.dataset.clef).midi) x.classList.add('sn-ref'); });
  el.querySelectorAll('[data-row]').forEach((x) => { const [c, k] = x.dataset.row.split(':'); draw(x, rowAbc(by(c), by(c)[k]), 260); });
  el.querySelectorAll('[data-same]').forEach((x) => { draw(x, staff(x.dataset.same, 'C'), 110); x.classList.add('sn-ref'); });
  hearButtons(el, sound, (m, end) => sound.piano(Number(m), end));
}
const rhyme = (t) => t.split(/(\s|-)/).map((w) => (/\w|ß/.test(w) ? `<b>${esc(w[0])}</b>${esc(w.slice(1))}` : w)).join('');

// ---------- Quiz ----------
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; };
const withOthers = (right, all, n = 3) => shuffle([right, ...shuffle(all.filter((x) => x !== right)).slice(0, n - 1)]);
/** Acht Fragen: { ask, abc?, width?, hear?: [von, bis][], options, right, why } */
export function makeQuiz() {
  const means = [...SIGNS.map((s) => ({ id: s.id, say: s.say, name: s.name })), ...STEPS.filter((s) => !SIGNS.some((x) => x.id === s.id))];
  const signs = [...shuffle(means.slice(0, 4)).slice(0, 2), ...shuffle(means.slice(4)).slice(0, 1)].map((s) => ({
    ask: 'Wie spielst du hier?', abc: signAbc(s.id), width: 260, right: s.say, options: withOthers(s.say, means.map((x) => x.say)), why: `${s.name} heißt ${s.say}.` }));
  const [a, b] = shuffle([['p', 'f'], ['f', 'p']])[0];
  const hearTwo = { ask: 'Hör zweimal zu: Wie ist das zweite Mal?', hear: [[a, a], [b, b]], right: b === 'f' ? 'lauter' : 'leiser', options: ['lauter', 'leiser'], why: `Erst ${a === 'p' ? 'Piano' : 'Forte'}, dann ${b === 'p' ? 'Piano' : 'Forte'}.` };
  const grow = shuffle([['p', 'f', 'Crescendo'], ['f', 'p', 'Decrescendo'], ['mf', 'mf', 'keins von beiden']])[0];
  const hearGrow = { ask: 'Hör zu: Was ist das?', hear: [[grow[0], grow[1]]], right: grow[2], options: ['Crescendo', 'Decrescendo', 'keins von beiden'],
    why: grow[2] === 'Crescendo' ? 'Es wurde lauter, das ist ein Crescendo.' : grow[2] === 'Decrescendo' ? 'Es wurde leiser, das ist ein Decrescendo.' : 'Die Lautstärke blieb gleich.' };
  // Alt- und Tenorschlüssel unterscheidet nur die Linie: nie zusammen zur Wahl
  const clefs = shuffle(CLEFS.filter((c) => c.id !== 'tenor'));
  const clefQ = clefs.slice(0, 2).map((c) => ({ ask: 'Welcher Schlüssel ist das?', abc: clefAbcOf(c).replace(/"[^"]*"/g, ''), width: 130, right: c.name, options: withOthers(c.name, clefs.map((x) => x.name)), why: `${c.name}: ${c.text}` }));
  const r = shuffle(CLEFS.filter((c) => c.id === 'treble' || c.id === 'bass'))[0];
  const refQ = { ask: `Welcher Ton wohnt beim ${r.name} auf der orangen Linie?`, abc: clefAbcOf(r), width: 130, ref: true, right: r.ref, options: shuffle(["g'", 'f', "c'"]), why: r.text };
  return [signs[0], clefQ[0], hearTwo, signs[1], refQ, hearGrow, clefQ[1], signs[2]];
}

function quizView(el, env, sound) {
  const pid = env.profile.id;
  let list = [], k = 0, ok = 0, first = true, began = 0, timer = 0, gone = false;
  const start = () => { list = makeQuiz(); k = 0; ok = 0; began = Date.now(); ask(); };
  function intro() {
    const best = songResult(getState(), pid, SIGN_QUIZ).stars || 0;
    el.innerHTML = `<section class="panel sn-intro">${finchSvg(64, 'normal')}<p>Acht kurze Fragen zu Lautstärke und Notenschlüsseln, zwei davon zum Hören. Ab sechs richtigen gibt es zwei Sterne.</p></section>
      <p class="sn-best">${starsHtml(best, true)}</p><p class="ear-actions"><button class="play" type="button" id="sn-go">▶ Los</button></p>`;
    el.querySelector('#sn-go').addEventListener('click', start);
  }
  function hear() {
    const q = list[k], b = el.querySelector('#sn-hear');
    b.classList.add('hearing');
    sound.melody(...q.hear[0], () => {
      if (!q.hear[1]) { b.classList.remove('hearing'); return; }
      timer = setTimeout(() => sound.melody(...q.hear[1], () => b.classList.remove('hearing')), 500);
    });
  }
  function ask() {
    const q = list[k];
    first = true;
    el.innerHTML = `<p class="ear-dots" aria-label="Frage ${k + 1} von ${list.length}">${list.map((x, i) => (i < k ? (x.ok ? '🟢' : '🔴') : i === k ? '🔵' : '⚪')).join('')}</p>
      <section class="panel sn-q"><h2>${esc(q.ask)}</h2>
        ${q.abc ? `<div class="sheet${q.width < 200 ? ' small' : ''}"><div id="sn-abc"></div></div>` : '<p><button class="demo" type="button" id="sn-hear">🔊 Anhören</button></p>'}</section>
      <div class="ear-answers">${q.options.map((o) => `<button class="btn ans" type="button">${esc(o)}</button>`).join('')}</div>
      <p class="ear-msg" aria-live="polite"></p><p class="ear-actions"><button class="play" type="button" id="sn-next" hidden>Weiter ›</button></p>`;
    if (q.abc) { const x = el.querySelector('#sn-abc'); draw(x, q.abc, q.width); if (q.ref) x.classList.add('sn-ref'); }
    else { el.querySelector('#sn-hear').addEventListener('click', () => { clearTimeout(timer); hear(); }); hear(); }
    el.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => {
      const good = b.textContent === q.right;
      if (first) { q.ok = good; if (good) ok++; first = false; }
      b.classList.add(good ? 'right' : 'wrong');
      b.disabled = true;
      el.querySelector('.ear-msg').textContent = good ? `Richtig! ${q.why}` : 'Noch nicht – probier eine andere Antwort.';
      if (!good) return;
      el.querySelectorAll('.ans').forEach((x) => { x.disabled = true; });
      const next = el.querySelector('#sn-next');
      next.hidden = false;
      next.textContent = k + 1 < list.length ? 'Weiter ›' : 'Ergebnis ›';
      next.focus({ preventScroll: true });
    }));
    el.querySelector('#sn-next').addEventListener('click', () => { clearTimeout(timer); sound.stop(); if (++k < list.length) ask(); else finish(); });
  }
  async function finish() {
    let res = { stars: 0 }, cards = [];
    const ms = Math.min(Date.now() - began, 10 * 60000);
    try {
      await mutate((d) => {
        const before = cheerBefore(d, pid);
        res = recordPlay(d, pid, { song: SIGN_QUIZ, tempo: 100, ms, ok, total: list.length, level: env.level });
        cards = cheerAfter(before, d, pid);
      });
    } catch (e) { /* Banner zeigt den Grund */ }
    if (gone) return;
    el.innerHTML = `<section class="panel sn-q">${finchSvg(96, ok >= 6 ? 'happy' : 'normal')}<h2>${ok} von ${list.length} auf Anhieb richtig</h2><p class="sn-best">${starsHtml(res.stars, true)}</p>
      ${ok < 6 ? '<p>Schau dir die Zeichen noch einmal in Ruhe an, dann klappt es.</p>' : ''}
      <p class="ear-actions"><button class="play" type="button" id="sn-go">↺ Nochmal</button><a class="btn" href="#/zeichen">Zeichen ansehen</a></p></section>`;
    el.querySelector('#sn-go').addEventListener('click', start);
    showCheer(cards, pid);
  }
  intro();
  return () => { gone = true; clearTimeout(timer); };
}
