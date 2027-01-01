// Schlagmuster (seit 0.89.0, Plan docs/plan-schlagmuster.md): Muster und das Hören von Ab- und Aufschlägen.
// Reine Rechnung ohne Oberfläche; Übungen und Speicher stehen in accompany.js, die Ansicht in acc-view.js.
//
// Ein Muster ist eine Zeile aus Achteln: D = Abschlag ↓, U = Aufschlag ↑, . = nicht anschlagen (die Hand schwingt weiter).
// '4' = im 4/4-Takt (8 Zeichen, 16 = zwei Takte im Wechsel), '3' = im 3/4-Takt. 2/4 nimmt die erste Hälfte von '4'.
// Seit 0.103.0: '6' = im 6/8-Takt (6 Zeichen), im 2/2-Takt läuft '4' halb so schnell (Viertel statt Achtel, über zwei Takte);
// A = betonter Abschlag, B = betonter Aufschlag, X = Dämpfschlag (nach unten, die Hand liegt auf den Saiten).

export const STRUM_STAGES = [
  { title: 'Vier Abschläge', 4: 'D.D.D.D.', 3: 'D.D.D.', 6: 'D..D..',
    explain: ['Auf jeden Schlag einmal nach unten über die Saiten streichen: ↓. Das Handgelenk bleibt locker, der Arm schwingt mit.',
      'Zum Üben reicht ein Griff: e-Moll (Em). Zwei Finger, und alle sechs Saiten dürfen klingen.',
      'Auch zwischen den Schlägen geht die Hand gleichmäßig zurück nach oben. Dabei berührt sie die Saiten noch nicht.'] },
  { title: 'Lang und kurz', 4: 'D...D.D.', 3: 'D...D.', 6: 'D.....D..D..',
    explain: ['Der erste Schlag klingt zwei Schläge lang, dann kommen zwei kurze: „1 – (2) – 3 – 4“.',
      'Bei der 2 nicht anschlagen, aber die Hand trotzdem weiter schwingen lassen. Diesen Luftschlag brauchst du später ständig.'] },
  { title: 'Ab – Ab-Auf', 4: 'D.DUD.DU', 3: 'D.D.DU', 6: 'D..D.U',
    explain: ['Jetzt kommt der Aufschlag ↑ dazu: auf dem Rückweg nach oben die dünnen Saiten mitnehmen. Drei Saiten reichen.',
      'Zählen: „1 – 2 und – 3 – 4 und“. Bei jeder Zahl geht die Hand nach unten, bei jedem „und“ nach oben.'] },
  { title: 'Durchgehend Ab-Auf', 4: 'DUDUDUDU', 3: 'DUDUDU', 6: 'DDUDDU',
    explain: ['Auf jeden Schlag ab, auf jedes „und“ auf: „1 und 2 und 3 und 4 und“.',
      'Alle Schläge gleich weit auseinander, wie ein Pendel. Lieber langsam und gleichmäßig als schnell.'] },
  { title: 'Der Walzer', title4: 'Ab – dann Ab-Auf', title6: 'Wiegen', 4: 'D.DUDUDU', 3: 'D.DUDU', 6: 'D.UD.U', meter: '3/4',
    explain: ['Im 3/4-Takt: „1 – 2 und 3 und“. Die Eins etwas kräftiger anschlagen.',
      'In Liedern im 4/4-Takt wird daraus „1 – 2 und 3 und 4 und“.'] },
  { title: 'Ab-Auf – Ab', 4: 'DUD.DUD.', 3: 'DUD.D.', 6: 'DDUD..',
    explain: ['Diesmal kommt das Ab-Auf zuerst: „1 und 2 – 3 und 4“.',
      'Nach dem zweiten Abschlag eine kleine Lücke lassen. Die Hand geht leer nach oben.'] },
  { title: 'Das Lagerfeuer-Muster', 4: 'D.DU.UDU', 3: 'D.DU.U', 6: 'D.UDDU',
    explain: ['Das bekannteste Muster für Lieder: „1 – 2 und – (3) und 4 und“, also ab, ab-auf, auf-ab-auf.',
      'Auf der 3 geht die Hand nach unten, ohne die Saiten zu berühren. Dadurch kommen zwei Aufschläge nacheinander. Genau das gibt den Schwung.'] },
  { title: 'Lagerfeuer mit Pause', 4: 'D.DU.UD.', 3: 'D..UD.', 6: 'D.UD..',
    explain: ['Wie das Lagerfeuer-Muster, aber am Ende bleibt das letzte „und“ leer: „1 – 2 und – (3) und 4“.',
      'In der Lücke ist Zeit für den nächsten Griff. Gut für Lieder mit vielen Akkordwechseln.'] },
  { title: 'Der Pop-Schlag', 4: 'D..UDUDU', 3: 'D..UDU', 6: 'D..DDU',
    explain: ['Nach der Eins eine lange Lücke, dann kommt der Aufschlag auf „2 und“: „1 – (2) und 3 und 4 und“.',
      'Die Hand schwingt auf der 2 als Luftschlag mit. Wer stehen bleibt, kommt zu spät.'] },
  { title: 'Zwei Takte im Wechsel', 4: 'D.DU.UDUD.DUDUDU', 3: 'D.DUDUDUDUDU', 6: 'D..D.UD.UD.U',
    explain: ['Zwei verschiedene Takte hintereinander: erst Lagerfeuer, dann „1 – 2 und 3 und 4 und“.',
      'So klingt eine Begleitung nicht immer gleich. Hör es dir zuerst ein paar Mal an.'] },
  { title: 'Der 6/8-Takt schaukelt', title3: 'Mit Aufschlag-Kette', title4: 'Drei – drei – zwei', 4: 'D..U..D.', 3: 'D..U.U', 6: 'D.UD.U', meter: '6/8',
    explain: ['Im 6/8-Takt zählst du bis sechs, es fühlt sich aber an wie zwei große Schwünge: „EINS 2 3 VIER 5 6“.',
      'Ab auf 1, auf bei 3, ab auf 4, auf bei 6. Immer lang und kurz, wie auf einer Schaukel.',
      'In Liedern im 4/4-Takt wird daraus „drei – drei – zwei“, ein Muster mit viel Schwung.'] },
  { title: 'Betonen', 4: 'DUAUDUAU', 3: 'AUDUDU', 6: 'ADUADU',
    explain: ['Die Hand macht dasselbe wie bei „Durchgehend Ab-Auf“. Neu ist: Die Schläge mit › spielst du kräftiger, hier auf 2 und 4.',
      'Nicht die lauten Schläge lauter machen, sondern die anderen leiser. Dann reicht die Kraft, und es klingt trotzdem nach etwas.'] },
  { title: 'Der Dämpfschlag', 4: 'D.X.D.X.', 3: 'D.X.X.', 6: 'D..X..',
    explain: ['Bei ✕ soll es nur „tschk“ machen: Die Handkante oder die Finger der Schlaghand landen auf den Saiten, genau in dem Moment, in dem du anschlägst.',
      'Zuerst ohne Anschlagen üben: Akkord klingen lassen, dann die flache Hand auf die Saiten legen. Ist es sofort still, stimmt es.',
      'Der Dämpfschlag ersetzt das Schlagzeug: auf 2 und 4 klingt er wie die kleine Trommel.'] },
  { title: 'Lagerfeuer mit Dämpfschlag', 4: 'D.XU.UXU', 3: 'D.XUXU', 6: 'D.UX.U',
    explain: ['Das Lagerfeuer-Muster, aber auf 2 und 4 wird gedämpft: „1 – tschk und – (3) und tschk und“.',
      'Die Hand schwingt durch wie immer. Nach dem Dämpfen gleich wieder locker lassen, damit der Aufschlag klingt.'] },
];
export const STRUM_MAX = STRUM_STAGES.length;
// Ein Muster gehört zu einer Art: 3, 4 (auch 2/4 und 2/2) oder 6 (6/8). len = Zeichen je Takt
const kindOf = (kind) => (kind === 3 || kind === 6 ? kind : 4);
const lenOf = (kind) => (kindOf(kind) === 4 ? 8 : 6);
/** Art der Übung einer Stufe (3, 4 oder 6) */
export const stageKind = (n) => ({ '3/4': 3, '6/8': 6 }[STRUM_STAGES[n - 1].meter] || 4);
/** Name des Musters, passend zur Taktart („Der Walzer“ nur im 3/4-Takt) */
export const patternName = (n, kind) => { const s = STRUM_STAGES[n - 1]; return s[`title${kindOf(kind)}`] && kindOf(kind) !== stageKind(n) ? s[`title${kindOf(kind)}`] : s.title; };

/** Muster einer Stufe für einen Takt: kind = 2, 3, 4 (Viertel im Takt) oder 6 (6/8), bar = wievielter Takt → Zeichenkette oder null */
export function patternBar(stage, kind, bar = 0) {
  const st = STRUM_STAGES[stage - 1];
  if (!st || ![2, 3, 4, 6].includes(kind)) return null;
  const all = st[kindOf(kind)], len = lenOf(kind), k = (bar % (all.length / len)) * len;
  return all.slice(k, k + (kind === 2 ? 4 : len));
}
const isUp = (c) => c === 'U' || c === 'B', hasUp = (pat) => /[UB]/.test(pat);
/** Anschläge eines Musters → [{ at (Achtel), len, up, accent, mute }]; len bis zum nächsten Anschlag */
export function patternStrums(pat) {
  const on = [...pat].map((c, i) => ({ c, i })).filter((x) => x.c !== '.');
  return on.map((x, k) => ({ at: x.i, len: (k + 1 < on.length ? on[k + 1].i : pat.length) - x.i, up: isUp(x.c),
    ...(x.c === 'A' || x.c === 'B' ? { accent: true } : {}), ...(x.c === 'X' ? { mute: true } : {}) }));
}
/** Stellen, an denen nicht angeschlagen werden darf (Achtel); ohne Aufschläge im Muster zählen nur ganze Schläge */
export const patternRests = (pat) => [...pat].map((c, i) => (c === '.' && (hasUp(pat) || i % 2 === 0) ? i : -1)).filter((i) => i >= 0);

const WORD = { D: 'ab', U: 'auf', A: 'betont ab', B: 'betont auf', X: 'gedämpft' };
/** Muster als Pfeile mit Zählzeiten; Luftschläge blass. Jede Zelle trägt data-e = Achtel ab dem ersten Takt */
export function patternHtml(stage, kind) {
  const st = STRUM_STAGES[stage - 1], six = kind === 6, len = kind === 2 ? 4 : lenOf(kind), full = st[kindOf(kind)];
  const all = kind === 2 ? Array.from({ length: full.length / 8 }, (_, b) => patternBar(stage, 2, b)).join('') : full;   // 2/4: was wirklich gespielt wird
  const text = [...all].map((c) => WORD[c] || 'Luft').join(', ');
  const cls = (c) => (c === '.' ? ' air' : `${isUp(c) ? ' up' : ''}${c === 'A' || c === 'B' ? ' acc' : ''}${c === 'X' ? ' mute' : ''}`);
  const sign = (c, i) => (c === 'X' ? '✕' : c === '.' ? (six ? '·' : i % 2 ? '↑' : '↓') : isUp(c) ? '↑' : '↓');
  let out = '';
  for (let b = 0; b < all.length; b += len) {
    out += `<span class="sm-bar">${[...all.slice(b, b + len)].map((c, i) => `<span class="sm-cell${cls(c)}" data-e="${b + i}"><i>${sign(c, i)}</i><small>${six ? i + 1 : i % 2 ? '+' : i / 2 + 1}</small></span>`).join('')}</span>`;
  }
  return `<div class="sm-pat" role="img" aria-label="Schlagmuster: ${text}">${out}</div>`;
}
/** Kurz in Pfeilen: „↓ ↓↑ ↓ ↓↑“ */
export function patternArrows(stage, kind = 4) {
  const pat = patternBar(stage, kind) || '', g = kind === 6 ? 3 : 2, out = [];
  for (let i = 0; i < pat.length; i += g) out.push([...pat.slice(i, i + g)].map((c, k) => (c === 'X' ? '✕' : c === '.' ? (k ? '' : '·') : `${isUp(c) ? '↑' : '↓'}${c === 'A' || c === 'B' ? '›' : ''}`)).join(''));
  return out.join(' ');
}

// ---------- Betonung und Dämpfen (seit 0.103.0) ----------
// Nur ein Hinweis nach dem Durchgang, keine Bewertung: mit echter Gitarre noch nicht geprüft.
const median = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0);
/** list = [{ accent, mute, up, peak (lauteste Stelle gleich nach dem Schlag), tail (Lautstärke etwas später, null = zu dicht) }] → { accent: [gut, alle], mute: [gut, alle] } */
export function touchOf(list) {
  const plain = median(list.filter((x) => !x.accent && !x.mute && !x.up && x.peak).map((x) => x.peak)), acc = list.filter((x) => x.accent && x.peak);
  const rest = list.filter((x) => !x.mute && x.peak && x.tail != null).map((x) => x.tail / x.peak), mute = list.filter((x) => x.mute && x.peak && x.tail != null);
  const ring = Math.min(0.6, (median(rest) || 1) * 0.6);
  return { accent: [plain ? acc.filter((x) => x.peak > plain * 1.15).length : 0, plain ? acc.length : 0], mute: [mute.filter((x) => x.tail / x.peak < ring).length, mute.length] };
}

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
