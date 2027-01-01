# Plan: Noten-Import (MusicXML)

**Ziel:** Noten aus einem Notenprogramm übernehmen, statt sie abzutippen. Gebaut in 0.81.0, Seite `#/import`, Code in `js/musicxml.js` und `js/import-view.js`.

**Entscheidungen** (von Claude Code in der Nachtschicht am 31.12.2026 getroffen):
- Gelesen werden `.musicxml`, `.xml` (score-partwise) und `.mxl` (gepackt). PDF und Fotos nicht.
- Alles passiert auf dem Gerät. Importierte Noten kommen nie ins Repository; die Dateien sind git-ignoriert.
- Ein eigenes Stück ist einstimmig, deshalb wird **eine** Stimme ausgewählt.
- Noten für ein anderes Instrument werden auf Wunsch so umgeschrieben, dass sie gleich klingen.
- Was Notenfink nicht kennt (zum Beispiel Vorschläge, Taktwechsel, sehr kurze Noten), wird vereinfacht oder weggelassen und immer als Hinweis mit Taktnummer genannt.
- Hinweis zum Urheberrecht steht auf der Seite.

**Noch zu prüfen:** echte Dateien aus MuseScore und Sibelius, Datei-Auswahl am iPad, gepackte `.mxl` am iPad.

## Ergänzt in 0.103.0

- MIDI, eingefügte TABs und Guitar Pro (`js/score-import.js`). Geprüft mit selbst erzeugten Dateien, echte Dateien aus den Programmen stehen noch aus.
- Grenze: Frei eingespieltes MIDI ergibt vereinzelt falsche Notenlängen.
