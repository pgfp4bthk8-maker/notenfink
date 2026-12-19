# Plan: Aufnahme mit Begleitung

Wunsch des Nutzers (19.12.2026): Beim Anhören der eigenen Aufnahme sollen die zweite und dritte Stimme
(bzw. das Klavier) mitklingen, „damit sich das Ganze schön anhört“. Entscheidungen im Gespräch:
gleich auch als Datei zum Verschicken, Format m4a (klein, Mischen dauert so lange wie das Stück).

## Ziel

Beim Anhören einer Aufnahme spielen die anderen Stimmen genau im Takt mit; die Mischung lässt sich als
kleine Datei über das Teilen-Menü verschicken.

## Entscheidungen

- Die Aufnahme bleibt unverändert (nur das Mikrofon). Die Begleitung wird beim Anhören frisch erzeugt –
  im Tempo der Aufnahme. Kein zusätzlicher Speicher, Begleitung an/aus und Lautstärke frei wählbar,
  funktioniert auch für „Allein“-Aufnahmen.
- Was dazukommen kann: bei Duetten die andere Stimme (beim Cello-Profil A + B) und, wo es ihn gibt, der
  Cello-Bass; bei Liedern mit Akkorden das Klavier (wie im Kopfhörer-Modus, `pianoAbc`).
- Eigener Abspieler im Aufnahme-Kasten: ▶/⏸, Spulen, Zeit, Schalter je Begleitung, Regler „Ich ↔ Begleitung“.
  Leise Aufnahmen werden beim Abspielen angehoben (Spitze → 0,6), ein Kompressor verhindert Übersteuern.
- „💾 Gemischt speichern“: Die Mischung läuft einmal stumm in Echtzeit durch und wird mit `MediaRecorder` als
  m4a aufgenommen (Chrome am PC: webm). Danach „📤 Teilen“ (Web Share mit Datei, braucht einen neuen
  Fingertipp) oder Herunterladen. Die Datei wird nicht auf dem Gerät gespeichert.
- Nicht während des Spielens (Regel 2): „Los“ hält jede Wiedergabe an.

## Gleichlauf

Beim Aufnehmen merkt sich die App in der Aufnahme `sync`:

- `clock`: Stelle in der Aufnahme (ms), an der Takt 1 (bzw. der Auftakt) beginnt – aus den Uhren:
  Musikbeginn + eingemessene Verzögerung − Aufnahmebeginn.
- `first`: Zeitpunkt (Notenzeit, ms) des ersten erkannten Tons laut Bewertung, `gate`: Schwelle dabei.
- `qpm`: gespieltes Tempo in Vierteln/min (das Zieltempo eines Lieds kann sich später ändern).

Beim Anhören sucht die App in der Aufnahme den ersten Ton mit derselben Erkennung (Lautstärke ≥ `gate`,
YIN-Klarheit > 0,7) und rechnet: Beginn = Fundstelle − `first`. Weicht das mehr als 0,5 s von `clock` ab,
gilt `clock`. Aufnahme und Begleitung laufen in einem AudioContext mit gemeinsamer Uhr.

## Daten

Neues Feld `sync` in der Aufnahme (darf fehlen). Ältere Aufnahmen ohne `sync` spielen wie bisher mit dem
Abspieler des Browsers. Die Sicherung übernimmt das Feld ohne Änderung (Meta-Felder werden kopiert).

## Bewusst später oder gar nicht

- Mischen für ältere Aufnahmen (ohne `sync`).
- Gitarre begleiten (eigene Ansicht) und Gehör-Übungen.

## Offene Punkte

- Am iPad prüfen: Safari dekodiert die mp4-Aufnahme (`decodeAudioData`) und nimmt die Mischung als m4a auf.
- Gleichlauf mit echter Trompete anhören.
