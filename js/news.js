// „Was ist neu?“ (seit 0.50.0, Wunsch des Nutzers 18.12.2026; Nutzer-Entscheidungen: einmal nach jedem Update,
// Inhalt direkt aus CHANGELOG.md, für alle Profile gleich). Das Fenster zeigt die Einträge der letzten 7 Tage
// (mindestens den neuesten), die Seite #/neu alle Versionen. CHANGELOG.md steht in der Dateiliste des Service Workers,
// deshalb geht es auch offline. Format: „## 0.49.0 – 18.12.2026“, darunter Punkte „- …“ und eingerückt „  - …“.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Markdown in einer Zeile: **fett** und `Code`, sonst reiner Text
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');

/** CHANGELOG-Text → [{ version, date (Date oder null), dateText, items: [{ text, sub: [text] }] }], neueste zuerst */
export function parseChangelog(text) {
  const out = [];
  let cur = null;
  String(text || '').split(/\r?\n/).forEach((line) => {
    const h = /^##\s+(\S+)\s*[–-]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/.exec(line);
    if (h) {
      cur = { version: h[1], date: new Date(Number(h[4]), Number(h[3]) - 1, Number(h[2])), dateText: `${h[2]}.${h[3]}.${h[4]}`, items: [] };
      out.push(cur);
      return;
    }
    if (/^#/.test(line)) { cur = null; return; }
    if (!cur) return;
    const sub = /^\s{2,}-\s+(.*)$/.exec(line);
    const top = /^-\s+(.*)$/.exec(line);
    if (top) cur.items.push({ text: top[1], sub: [] });
    else if (sub && cur.items.length) cur.items[cur.items.length - 1].sub.push(sub[1]);
  });
  return out;
}

/** Einträge der letzten `days` Tage bis heute (mindestens der neueste) */
export function recentNews(list, today = new Date(), days = 7) {
  const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
  const recent = list.filter((e) => e.date && e.date >= from);
  return recent.length ? recent : list.slice(0, 1);
}

export function newsHtml(list) {
  return list.map((e) => `
    <section class="news-entry">
      <h3>Version ${esc(e.version)} <span class="muted">· ${esc(e.dateText)}</span></h3>
      <ul>${e.items.map((it) => `<li>${inline(it.text)}${it.sub.length ? `<ul>${it.sub.map((s) => `<li>${inline(s)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>
    </section>`).join('');
}

let cache = null;
/** CHANGELOG.md laden (über den Service Worker auch offline) – bei Fehler leere Liste */
export async function loadNews() {
  if (cache) return cache;
  try {
    const r = await fetch('./CHANGELOG.md');
    if (!r.ok) return [];
    cache = parseChangelog(await r.text());
  } catch (e) { return []; }
  return cache;
}
