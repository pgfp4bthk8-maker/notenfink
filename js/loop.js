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
  let cur = null, k = 0, open = null;
  const close = (to) => { if (cur && cur.first != null) { cur.to = to; measures.push(cur); } cur = null; };
  tune.lines.forEach((line) => {
    if (!line.staff || !line.staff[0]) return;
    line.staff[0].voices[0].forEach((e) => {
      if (e.el_type === 'bar') { close(e.endChar); open = abc.slice(e.startChar, e.endChar); return; }
      if (e.el_type !== 'note') return;
      // open: Taktstrich davor (seit 0.64.0 für Stelle üben: |: am Anfang der Stelle behalten)
      if (!cur) { cur = { from: e.startChar, first: null, last: null, len: 0, open }; open = null; }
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

/** Liedtext (Silbe je geschriebener Note, null = Pause) für Takt a … b (Index ab 0, seit 0.109.0) */
export const excerptWords = (words, map, a, b) => (words && map.measures[a] && map.measures[b] ? words.slice(map.measures[a].first, map.measures[b].last + 1) : null);

export const measureOfNote = (map, idx) => map.measures.findIndex((m) => idx >= m.first && idx <= m.last);

/** Ausschnitt Takt a … b (Index ab 0) als eigenes ABC.
 *  Seit 0.64.0 (Nutzer-Entscheidung 19.12.2026) bleiben Wiederholungen, Klammern und Sprünge in der Stelle erhalten.
 *  Ein Sprung, dessen Ziel außerhalb liegt (D.C. in einer Stelle, die nicht am Anfang beginnt; D.S. ohne 𝄋 in der
 *  Stelle), fällt weg – die Stelle endet dann dort. */
export function excerptAbc(abc, a, b) {
  const map = measureMap(abc);
  const A = map.measures[a], B = map.measures[b];
  if (!A || !B || b < a) return null;
  let body = abc.slice(A.from, B.to).replace(/^\s+/, '');
  // Anfang: nur ein |: behalten (Ende einer Wiederholung davor, Klammern und Zeichen gehören nicht zur Stelle)
  const open = (A.open || '').replace(/![^!]*!/g, '').replace(/\[\d.,-]*$/, '').replace(/^:+/, '').trim();
  if (/^\|:/.test(open)) body = `|: ${body}`;
  if (a > 0) body = body.replace(/!D\.C\.al(fine|coda)!/g, '');
  if (!/!segno!/.test(body)) body = body.replace(/!D\.S\.al(fine|coda)!/g, '');
  // Lautstärke (seit 0.92.0): Das Zeichen von davor gilt in der Stelle weiter; ein Gabel-Ende ohne Anfang fällt weg
  const before = (abc.slice(map.header.length, A.from).match(/!(?:pp|p|mp|mf|f|ff)!/g) || []).pop();
  if (before && !/^[^A-Ga-g]*!(?:pp|p|mp|mf|f|ff)!/.test(body.replace(/"[^"]*"/g, ''))) body = body.replace(/^(\|:\s*)?((?:"[^"]*"\s*)*)/, (all, r, c) => `${r || ''}${c || ''}${before}`);
  const shut = body.search(/!(?:crescendo|diminuendo)\)!/), openAt = body.search(/!(?:crescendo|diminuendo)\(!/);
  if (shut >= 0 && (openAt < 0 || openAt > shut)) body = body.replace(/!(?:crescendo|diminuendo)\)!/, '');
  if (body.lastIndexOf('o(!') > body.lastIndexOf('o)!')) body = body.replace(/!(?:crescendo|diminuendo)\(!(?![\s\S]*!(?:crescendo|diminuendo)\(!)/, '');
  // Ende: Wiederholungs-Ende behalten, sonst Schlussstrich; eine Klammer dahinter gehört zum nächsten Takt
  body = body.replace(/\[[\d.,-]*\s*$/, '').replace(/\s+$/, '');
  if (/(:\|:?|::)$/.test(body)) body = body.replace(/(:\|:?|::)$/, ':|');
  else body = `${body.replace(/[|\]\s]+$/, '')} |]`;
  return `${map.header}${body}\n`;
}
