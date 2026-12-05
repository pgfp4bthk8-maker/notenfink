// Stelle üben mit Tempo-Treppe (seit 0.23.0, aus der Marktrecherche 05.12.2026: SmartMusic, Practice Bird).
// Das Kind tippt erste und letzte Note einer schwierigen Stelle an. Aus dem Lied wird ein Ausschnitt (ganze Takte)
// als eigenes kleines ABC – der läuft in Schleife, nach jedem guten Durchgang 5 % schneller bis zum Zieltempo.
//
// Takte werden im ABC-Text des Lieds gesucht (erste Stimme). Noten zählen wie in player.js (tapNotes.idx):
// jedes Element 'note' der ersten Stimme, Pausen eingeschlossen, in Lesereihenfolge.

export const LADDER_STEP = 5;      // so viel Prozent schneller nach einem guten Durchgang
export const LADDER_SHARE = 0.9;   // ab so viel Richtigen gilt ein Durchgang als gut

/** Takte des Lieds: { header, pickup, measures: [{ from, to, first, last, len }] } – first/last = Noten-Index,
 *  pickup = erster Takt ist ein Auftakt (Musiker zählen ihn nicht mit: der erste volle Takt ist Takt 1) */
export function measureMap(abc) {
  const tune = window.ABCJS.parseOnly(abc)[0];
  const lines = abc.split('\n');
  let hdr = 0, pos = 0;
  for (const l of lines) { pos += l.length + 1; if (/^K:/.test(l)) { hdr = pos; break; } }
  const measures = [];
  let cur = null, k = 0;
  const close = (to) => { if (cur && cur.first != null) { cur.to = to; measures.push(cur); } cur = null; };
  tune.lines.forEach((line) => {
    if (!line.staff || !line.staff[0]) return;
    line.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'bar') { close(e.endChar); return; }
      if (e.el_type !== 'note') return;
      if (!cur) cur = { from: e.startChar, first: null, last: null, len: 0 };
      cur.len += e.duration || 0;
      if (cur.first == null) cur.first = k;
      cur.last = k;
      cur.to = e.endChar;
      k++;
    });
    if (cur) close(cur.to);   // Zeilenende ohne Taktstrich
  });
  const m = tune.getMeterFraction();
  const pickup = measures.length > 1 && measures[0].len < m.num / m.den - 1e-6;
  return { header: abc.slice(0, hdr), pickup, measures };
}

// Taktnummer zum Anzeigen (Index ab 0): mit Auftakt ist der Auftakt „Takt 0“
export function barLabel(map, i) {
  const n = i + (map.pickup ? 0 : 1);
  return n === 0 ? 'Auftakt' : `Takt ${n}`;
}

export const measureOfNote = (map, idx) => map.measures.findIndex((m) => idx >= m.first && idx <= m.last);

/** Ausschnitt Takt a … b (Index ab 0) als eigenes ABC. Wiederholungen und Klammern fallen weg. */
export function excerptAbc(abc, a, b) {
  const map = measureMap(abc);
  const A = map.measures[a], B = map.measures[b];
  if (!A || !B || b < a) return null;
  let body = abc.slice(A.from, B.to)
    .replace(/:\|/g, '|').replace(/\|:/g, '|').replace(/::/g, '|')
    .replace(/\[[12](?=[^\]])/g, '').replace(/\|[12]/g, '|')
    .replace(/^\s+/, '');
  body = body.replace(/\|*\s*$/, '');
  return `${map.header}${body}|]\n`;
}
