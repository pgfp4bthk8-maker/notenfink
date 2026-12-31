# Plan: Abgleich zwischen Geräten

**Ziel:** Ein Kind übt auf zwei Geräten, und Sterne, Übe-Zeiten und eigene Stücke kommen zusammen.

## Schritt 1: über eine Datei (gebaut in 0.81.0)

Seite `#/abgleich` (Link in den Einstellungen unter „Sicherung“). Die Datei ist eine normale Sicherung ohne Aufnahmen. Sie wird nicht eingespielt, sondern **zusammengeführt** (`js/merge.js`):

- **Profile:** gleiche Kennung, sonst Vorschlag über den Namen. Vor dem Zusammenführen lässt sich die Zuordnung ändern, auch „als neues Profil“ und „nicht übernehmen“.
- **Übe-Verlauf:** beide zusammen, jeder Durchgang einmal (Profil, Zeitpunkt, Stück). Es bleiben die neuesten 3000 Einträge.
- **Sterne:** je Stück das bessere Ergebnis. **Stufen:** die höhere Freischaltung.
- **Fink-Album, Weihnachtsbaum, Feuerwerk, Reise:** alles Verdiente bleibt. Kilometer werden aus dem gemeinsamen Verlauf neu gerechnet und fallen nie unter den größeren der beiden Stände.
- **Eigene Stücke:** gleiche Kennung → der zuletzt geänderte Stand.
- **Einstellungen des Profils** (Name, Instrument, Strenge, Aussehen, Wochenziel) bleiben wie auf dem eigenen Gerät.
- **Problem-Töne:** Es gilt das Gerät, auf dem zuletzt geübt wurde. Addieren ginge beim zweiten Einlesen schief.

Der bisherige Stand liegt danach unter „Sicherung“ zum Zurückholen bereit.

**Grenzen:** Gelöschtes kann zurückkommen, wenn es auf dem anderen Gerät noch da ist. Wurde dasselbe Stück auf beiden Geräten geändert, gewinnt die spätere Änderung. Aufnahmen bleiben auf ihrem Gerät.

## Schritt 2: von allein über den Heim-Server (nicht gebaut)

Am Server wurde nichts geändert. Was dafür nötig wäre:

- **HTTPS mit gültigem Zertifikat:** Die App kommt von GitHub Pages über HTTPS, der Browser verbietet von dort aus Anfragen an eine Adresse mit `http://`.
- **Kleiner Dienst** mit zwei Aufgaben: Stand liefern und Stand annehmen, mit Freigabe für die Adresse der App (CORS) und Versionszähler, damit zwei Geräte sich nicht überschreiben.
- **Schlüssel je Familie**, in der App von Hand eingetragen, nie im Repository.
- **Ablauf:** Stand holen, mit `mergeStates()` zusammenführen, zurückschicken. Nie während einer Übung.
- **Tägliche Sicherung** der Dateien am Server.

**Offene Entscheidungen für den Nutzer:** nur zu Hause im WLAN oder auch unterwegs? Welche Adresse, welches Zertifikat?
