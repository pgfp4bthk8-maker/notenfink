// Schlagmuster (seit 0.89.0, Plan docs/plan-schlagmuster.md): Muster und das Hören von Ab- und Aufschlägen.
// Reine Rechnung ohne Oberfläche; Übungen und Speicher stehen in accompany.js, die Ansicht in acc-view.js.
//
// Ein Muster ist eine Zeile aus Achteln: D = Abschlag ↓, U = Aufschlag ↑, . = nicht anschlagen (die Hand schwingt weiter).
// '4' = im 4/4-Takt (8 Zeichen, 16 = zwei Takte im Wechsel), '3' = im 3/4-Takt. 2/4 nimmt die erste Hälfte von '4'.

export const STRUM_STAGES = [
  { title: 'Vier Abschläge', 4: 'D.D.D.D.', 3: 'D.D.D.',
    explain: ['Auf jeden Schlag einmal nach unten über die Saiten streichen: ↓. Das Handgelenk bleibt locker, der Arm schwingt mit.',
      'Zum Üben reicht ein Griff: e-Moll (Em). Zwei Finger, und alle sechs Saiten dürfen klingen.',
      'Auch zwischen den Schlägen geht die Hand gleichmäßig zurück nach oben. Dabei berührt sie die Saiten noch nicht.'] },
  { title: 'Lang und kurz', 4: 'D...D.D.', 3: 'D...D.',
    explain: ['Der erste Schlag klingt zwei Schläge lang, dann kommen zwei kurze: „1 – (2) – 3 – 4“.',
      'Bei der 2 nicht anschlagen, aber die Hand trotzdem weiter schwingen lassen. Diesen Luftschlag brauchst du später ständig.'] },
  { title: 'Ab – Ab-Auf', 4: 'D.DUD.DU', 3: 'D.D.DU',
    explain: ['Jetzt kommt der Aufschlag ↑ dazu: auf dem Rückweg nach oben die dünnen Saiten mitnehmen. Drei Saiten reichen.',
      'Zählen: „1 – 2 und – 3 – 4 und“. Bei jeder Zahl geht die Hand nach unten, bei jedem „und“ nach oben.'] },
  { title: 'Durchgehend Ab-Auf', 4: 'DUDUDUDU', 3: 'DUDUDU',
    explain: ['Auf jeden Schlag ab, auf jedes „und“ auf: „1 und 2 und 3 und 4 und“.',
      'Alle Schläge gleich weit auseinander, wie ein Pendel. Lieber langsam und gleichmäßig als schnell.'] },
  { title: 'Der Walzer', title4: 'Ab – dann Ab-Auf', 4: 'D.DUDUDU', 3: 'D.DUDU', meter: '3/4',
    explain: ['Im 3/4-Takt: „1 – 2 und 3 und“. Die Eins etwas kräftiger anschlagen.',
      'In Liedern im 4/4-Takt wird daraus „1 – 2 und 3 und 4 und“.'] },
  { title: 'Ab-Auf – Ab', 4: 'DUD.DUD.', 3: 'DUD.D.',
    explain: ['Diesmal kommt das Ab-Auf zuerst: „1 und 2 – 3 und 4“.',
      'Nach dem zweiten Abschlag eine kleine Lücke lassen. Die Hand geht leer nach oben.'] },
  { title: 'Das Lagerfeuer-Muster', 4: 'D.DU.UDU', 3: 'D.DU.U',
    explain: ['Das bekannteste Muster für Lieder: „1 – 2 und – (3) und 4 und“, also ab, ab-auf, auf-ab-auf.',
      'Auf der 3 geht die Hand nach unten, ohne die Saiten zu berühren. Dadurch kommen zwei Aufschläge nacheinander. Genau das gibt den Schwung.'] },
  { title: 'Lagerfeuer mit Pause', 4: 'D.DU.UD.', 3: 'D..UD.',
    explain: ['Wie das Lagerfeuer-Muster, aber am Ende bleibt das letzte „und“ leer: „1 – 2 und – (3) und 4“.',
      'In der Lücke ist Zeit für den nächsten Griff. Gut für Lieder mit vielen Akkordwechseln.'] },
  { title: 'Der Pop-Schlag', 4: 'D..UDUDU', 3: 'D..UDU',
    explain: ['Nach der Eins eine lange Lücke, dann kommt der Aufschlag auf „2 und“: „1 – (2) und 3 und 4 und“.',
      'Die Hand schwingt auf der 2 als Luftschlag mit. Wer stehen bleibt, kommt zu spät.'] },
  { title: 'Zwei Takte im Wechsel', 4: 'D.DU.UDUD.DUDUDU', 3: 'D.DUDUDUDUDU',
    explain: ['Zwei verschiedene Takte hintereinander: erst Lagerfeuer, dann „1 – 2 und 3 und 4 und“.',
      'So klingt eine Begleitung nicht immer gleich. Hör es dir zuerst ein paar Mal an.'] },
];
export const STRUM_MAX = STRUM_STAGES.length;
/** Name des Musters, passend zur Taktart („Der Walzer“ nur im 3/4-Takt) */
export const patternName = (n, beats) => { const s = STRUM_STAGES[n - 1]; return beats !== 3 && s.title4 ? s.title4 : s.title; };

/** Muster einer Stufe für einen Takt: beats = Schläge im Takt (Viertel), bar = wievielter Takt → Zeichenkette oder null */
export function patternBar(stage, beats, bar = 0) {
  const st = STRUM_STAGES[stage - 1];
  if (!st || beats < 2 || beats > 4) return null;
  const all = beats === 3 ? st[3] : st[4], len = beats === 3 ? 6 : 8, k = (bar % (all.length / len)) * len;
  return all.slice(k, k + beats * 2);
}
/** Anschläge eines Musters → [{ at (Achtel), len, up }]; len bis zum nächsten Anschlag */
export function patternStrums(pat) {
  const on = [...pat].map((c, i) => ({ c, i })).filter((x) => x.c !== '.');
  return on.map((x, k) => ({ at: x.i, len: (k + 1 < on.length ? on[k + 1].i : pat.length) - x.i, up: x.c === 'U' }));
}
/** Stellen, an denen nicht angeschlagen werden darf (Achtel); ohne Aufschläge im Muster zählen nur ganze Schläge */
export const patternRests = (pat) => [...pat].map((c, i) => (c === '.' && (pat.includes('U') || i % 2 === 0) ? i : -1)).filter((i) => i >= 0);

/** Muster als Pfeile mit Zählzeiten; Luftschläge blass. Jede Zelle trägt data-e = Achtel ab dem ersten Takt */
export function patternHtml(stage, beats) {
  const st = STRUM_STAGES[stage - 1], all = beats === 3 ? st[3] : st[4], len = beats === 3 ? 6 : 8;
  const text = [...all].map((c, i) => (c === 'D' ? 'ab' : c === 'U' ? 'auf' : 'Luft')).join(', ');
  let out = '';
  for (let b = 0; b < all.length; b += len) {
    out += `<span class="sm-bar">${[...all.slice(b, b + len)].map((c, i) => `<span class="sm-cell${c === '.' ? ' air' : c === 'U' ? ' up' : ''}" data-e="${b + i}"><i>${i % 2 ? '↑' : '↓'}</i><small>${i % 2 ? '+' : i / 2 + 1}</small></span>`).join('')}</span>`;
  }
  return `<div class="sm-pat" role="img" aria-label="Schlagmuster: ${text}">${out}</div>`;
}
/** Kurz in Pfeilen: „↓ ↓↑ ↓ ↓↑“ */
export const patternArrows = (stage, beats = 4) => (patternBar(stage, beats) || '').replace(/(.)(.)/g, (all, a, b) => `${a === 'D' ? '↓' : '·'}${b === 'U' ? '↑' : ''} `).trim();

// ---------- Hören ----------
// Aufschläge sind leise und gehen in der Lautstärke unter, weil der vorige Akkord noch klingt. Aber jeder Anschlag bringt
// neue hohe Anteile (Plektrum, frische Saite). Gemessen wird deshalb, wie viel zwischen 1900 und 11000 Hz in etwa 30 ms
// dazukommt – und zwar nur dort, wo ein Schlag erwartet wird, verglichen mit der Zeit kurz davor.
// Ob die Hand nach unten oder oben schlägt, ist so nicht zu hören (gemessen 01.01.2027).
export const SPARK_FFT = 1024;
const LO_HZ = 1900, HI_HZ = 11000;
/** Spektrum (dB je Linie, AnalyserNode) → Stärke der Linien von 1900 bis 11000 Hz */
export function sparkOf(db, sampleRate) {
  const w = sampleRate / SPARK_FFT, lo = Math.ceil(LO_HZ / w), hi = Math.min(db.length, Math.floor(HI_HZ / w)), out = new Float32Array(hi - lo);
  for (let k = lo; k < hi; k++) out[k - lo] = db[k] > -140 ? Math.pow(10, db[k] / 20) : 0;
  return out;
}
/**
 * Ab welcher Lautstärke (Effektivwert) zählt ein Messpunkt bei der Gitarre? quiet = Messpunkte vor dem ersten Schlag.
 * Seit 0.92.1 (Rückmeldung 01.01.2027, Western-Gitarre am iPad: Schlagmuster nicht erkannt). Die feste Untergrenze der
 * Trompete (0,0025, dreifaches Raumgeräusch) verschluckte leise Gitarren. Und wer beim Einzählen schon mitschlug, hob die
 * Schwelle auf das Dreifache der klingenden Saiten. Deshalb: leisestes Zehntel statt mittlerer Wert, kleiner Abstand, und
 * wenn es in der Zeit deutlich lautere Stellen gab (da spielt jemand), höchstens ein Drittel davon.
 */
export function strumGate(quiet) {
  const q = quiet.slice().sort((a, b) => a - b);
  if (q.length < 6) return 0.0025;
  const low = q[Math.floor(q.length * 0.1)], max = q[q.length - 1];
  return Math.min(0.05, Math.max(0.0003, max > low * 2.5 ? Math.min(low * 1.6, max * 0.35) : low * 1.6));
}
const SPARK_TH = 1.15;        // ab hier gilt der Zuwachs als Anschlag, wenn es auch laut genug ist
const SPARK_SURE = 2.5;       // ab hier ist es sicher ein Anschlag, egal wie laut (Raumrauschen kam in der Messung bis 1,9)
const clear = (x, th, gate) => x.t != null && x.r > th && (x.rms >= gate || (x.r > SPARK_SURE && x.rms >= 0.0003));
const SPARK_GAIN = 84;        // Verstärkung vor dem Logarithmus, bezogen auf die lauteste Stelle der letzten Sekunden
const WINDOW_MS = 32;         // das Messfenster endet am Messpunkt, der Anschlag liegt etwas davor

/** Messpunkte der letzten Sekunden sammeln und gezielt befragen */
export function createStrumTrack(latencyMs = 0) {
  let fr = [];
  const flux = (i, a) => {
    let j = i - 1;
    while (j > 0 && fr[i].t - fr[j].t < 28) j--;
    if (j < 0 || fr[i].t - fr[j].t > 140) return 0;
    const x = fr[i].spark, y = fr[j].spark;
    let s = 0;
    for (let k = 0; k < x.length; k++) { const d = Math.log((1 + a * x[k]) / (1 + a * y[k])); if (d > 0) s += d; }
    return (s / x.length) * 200;
  };
  return {
    push(f) { if (f.spark) { fr.push(f); if (fr[0].t < f.t - 4000) fr = fr.filter((x) => x.t > f.t - 3000); } },
    /** Stärkster Zuwachs im Fenster at ± half → { r (Vielfaches des Üblichen davor), t (Zeitpunkt), rms } */
    spark(at, half) {
      const c = at + latencyMs + WINDOW_MS, ref = Math.max(1e-4, ...fr.filter((f) => f.t > c - 2500 && f.t < c + half + 60).map((f) => f.rms)), a = SPARK_GAIN / ref;
      let m = 0, t = null, rms = 0;
      const before = [];
      fr.forEach((f, i) => {
        const d = f.t - c;
        if (d < -half - 190 || d > half) return;
        const v = flux(i, a);
        if (d < -half) before.push(v); else if (v > m) { m = v; t = f.t; rms = Math.max(f.rms, (fr[i + 1] || f).rms, (fr[i + 2] || f).rms); }
      });
      before.sort((x, y) => x - y);
      return { r: m / ((before[Math.floor(before.length * 0.3)] || 0) + 1), t: t == null ? null : t - latencyMs - WINDOW_MS, rms };
    },
    /** Messpunkte von … bis (Zeit ohne Verzögerung) */
    between(from, to) { return fr.filter((f) => f.t >= from + latencyMs && f.t <= to + latencyMs); },
  };
}
/**
 * Ein erwarteter Schlag: gap = Abstand zum nächsten Nachbarn (ms), tol = Toleranz der Strenge.
 * → { ok, off, r, t } | { ok: false, reason }
 */
export function judgeStroke(track, at, gap, tol, gate) {
  const half = Math.min(tol, gap * 0.45), x = track.spark(at, half);
  if (clear(x, SPARK_TH, gate)) return { ok: true, off: x.t - at, r: x.r, t: x.t, rms: x.rms, sure: x.r > SPARK_SURE };
  const wide = Math.min(tol * 1.8, gap * 0.6);
  const y = wide > half + 20 ? track.spark(at, wide) : x;
  if (clear(y, SPARK_TH * 1.2, gate)) return { ok: false, reason: y.t < at ? 'zu früh' : 'zu spät', off: y.t - at };
  return { ok: false, reason: 'nicht gehört' };
}
/** Schwelle nachziehen: Sind schon deutliche Schläge gehört (loud = ihre Lautstärken), reicht die Hälfte des Üblichen */
export function easeGate(gate, loud) {
  if (loud.length < 3) return gate;
  return Math.min(gate, Math.max(0.0003, loud.slice().sort((a, b) => a - b)[loud.length >> 1] * 0.5));
}
/** In eine Lücke geschlagen? usual = übliche Stärke der gehörten Schläge; leichtes Streifen beim Luftschlag zählt nicht */
export function hitInRest(track, at, eighthMs, gate, usual) {
  const x = track.spark(at, Math.min(80, eighthMs * 0.3));
  return x.t != null && x.rms >= gate && x.r > Math.max(SPARK_TH * 1.5, usual * 0.55);
}
