// Wann färben sich die Noten? (seit 0.94.0, Nutzer-Entscheidung 01.01.2027)
// Die Bewertung rechnet wie immer gleich nach jeder Note. Nur die Farbe wartet, damit das Kind nach vorn schaut statt auf
// Fehler: 'sofort' = gleich, 'zeile' = wenn die erste Note der nächsten Zeile bewertet ist, 'ende' = nach dem Stück.
// Im Profil als p.colors (darf fehlen → 'zeile'). Warte-Modus, Noten-Blitz und Gehör färben immer sofort.

export const COLOR_TIMES = [['sofort', 'Sofort'], ['zeile', 'Nach jeder Zeile'], ['ende', 'Erst am Ende']];
export const COLOR_HELP = {
  sofort: 'Jede Note färbt sich, sobald sie vorbei ist.',
  zeile: 'Die Zeile bleibt schwarz, bis du in der nächsten bist. So schaust du nach vorn.',
  ende: 'Die Farben kommen erst, wenn das Stück fertig ist. Wie bei einem Vorspiel.',
};
export const colorTime = (p) => (p && COLOR_TIMES.some(([k]) => k === p.colors) ? p.colors : 'zeile');

/** add(zeile, malen): malen() läuft sofort oder später; flush() = alles jetzt, clear() = Wartendes vergessen */
export function createReveal(when) {
  let list = [], line;
  const flush = () => { const l = list; list = []; l.forEach((fn) => fn()); };
  return {
    add(at, paint) {
      if (when === 'sofort') { paint(); return; }
      if (when === 'zeile' && at !== line) flush();
      line = at;
      list.push(paint);
    },
    flush,
    clear() { list = []; line = undefined; },
  };
}

/** Notenzeile eines gezeichneten Zeichens (abcjs schreibt sie als Klasse abcjs-l0, abcjs-l1 … dazu) */
export const lineOf = (el) => { const m = el && /\babcjs-l(\d+)\b/.exec(el.getAttribute('class') || ''); return m ? Number(m[1]) : 0; };
