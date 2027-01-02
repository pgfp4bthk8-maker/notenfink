# Notenfink

Übe-App für Kinder, die ein Instrument lernen – zuerst für die **Trompete**.
Die App zeigt Noten mit einem Cursor, der im Takt mitläuft, hört über das Mikrofon zu und zeigt, ob Tonhöhe und Timing stimmen.
Maskottchen ist ein kleiner Fink, der Töne vorpfeift und bei Erfolgen zwitschert.

**Version:** 0.16.0

## Was die App kann

- Acht gemeinfreie **Weihnachtslieder** als Noten für die Trompete in B
- **Übungen mit Lernpfad:** 16 Stufen mit Erklärungen; die App erzeugt Übungen selbst (vom Blatt, Rhythmus, Tonleiter, lange Töne und Bindungen) und schaltet die nächste Stufe frei
- **Gehör mit dem Fink:** Der Fink pfeift vor – Töne nachspielen, Hör-Quiz (höher/tiefer, Dur/Moll, Intervalle) und Rhythmus-Echo, jeweils mit eigenen Stufen
- **Einstiegstest** für alle Instrumente: kurze Runden, danach schlägt die App eine Startstufe vor
- **Querflöte, Alt- und Tenorsaxofon** mit Griffen (im Test)
- **Mein Instrument, Musikzeichen und der Dirigent:** Teile, Pflege, Lautstärke, Notenschlüssel, Schlagfiguren
- **Schlagzeug** und **Singen** mit eigenem Lernpfad, beim Singen mit Liedtext
- **Noten importieren** (MusicXML, MIDI, Guitar Pro, TAB) und **zwei Geräte abgleichen**
- **Eigene Noten schreiben:** Editor mit Cursor, Bildschirm-Klaviatur und Kurztasten, Takte kopieren, ab jeder Stelle anhören, Liedtext und Zeichen wie Staccato oder Akzent; Taktstriche setzt die App selbst oder prüft sie – die Stücke bleiben nur auf dem Gerät
- **Profile, Sterne, Übe-Serie** und Wochenauswertung; Sicherung der Daten
- **Aussehen je Profil:** verspielt, jugendlich (dunkel) oder schlicht – die Noten bleiben immer schwarz auf weiß
- **Einzählen** und **visuelles Metronom**: Ein Ball springt im Takt von Zahl zu Zahl, und die ganze Leiste blinkt auf jedem Schlag (die Eins orange); auf Wunsch klickt es beim Einzählen hörbar
- Ein **Cursor** läuft im Takt über die Noten
- **Schläge unter den Noten**: Zählzeiten unter jedem Takt, die im Takt aufleuchten
- **Tempo-Regler** von 40 % bis 100 % des Zieltempos (Start 85 %)
- **Vorspielen** mit Trompetenklang, im eingestellten Tempo
- **Am Klavier begleiten:** große Akkorde, die im Takt mitlaufen; die Melodie spielt die App oder jemand von euch
- **Klavier-Akkorde** über den Noten, in der Tonart der Trompetennoten – das Klavier transponiert selbst (deutsche oder englische Schreibweise)
- **Zuhören:** Das Mikrofon erkennt die gespielten Töne, jede Note wird grün (richtig) oder rot (falsch) – sofort, nach jeder Zeile oder erst am Ende
- **Mitlaufende Bewertung auf „locker“:** Wer insgesamt etwas hinter dem Ball ist, bekommt richtige Töne trotzdem grün, solange der Rhythmus in sich stimmt – mit einem Hinweis, um wie viel man hinterher war
- **Einstellungen:** Strenge (locker / normal / streng), Kammerton 440/442 Hz, Verzögerung einmessen, Mikrofon testen
- Ganz still beim Spielen, Bildschirm bleibt an, läuft offline

## Als Nächstes geplant

- Eigenes Spiel aufnehmen und anhören

## Datenschutz

Profile, Fortschritt und Aufnahmen bleiben **nur auf dem Gerät** (später optional auf einem eigenen Server zu Hause, nie bei einem fremden Cloud-Dienst).
Im Repository liegen nur selbst geschriebene Übungen und gemeinfreie Melodien, keine importierten Noten.

## Technik

- Web-App ohne Installation und ohne Build-Schritt: reines HTML, CSS und JavaScript
- Läuft offline und lässt sich auf dem iPad zum Home-Bildschirm hinzufügen
- Veröffentlicht über GitHub Pages

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg |
| `css/app.css` | Gestaltung |
| `js/app.js` | Oberfläche und Navigation |
| `js/player.js` | Notenansicht mit Vorzähler, Cursor und Färben der Noten |
| `js/metronome.js` | Einzählen und visuelles Metronom |
| `js/click.js` | Klick beim Einzählen |
| `js/beatmarks.js` | Zählzeiten unter den Takten |
| `js/intervals.js` | Intervalle erklären (Klaviatur, Zählen) |
| `js/pieces.js` | Eigene Stücke: Datenmodell und Umwandlung in Noten |
| `js/editor.js`, `js/edit-ops.js` | Noten-Editor für eigene Stücke: Oberfläche und Rechenkern |
| `js/exercises.js` | Lernpfad (Stufen mit Erklärungen) und erzeugte Übungen |
| `js/ear.js` | Gehör-Übungen: Aufgaben, Stufen, Pfiff des Finken, Erkennen und Bewerten |
| `js/ear-view.js` | Ansicht der Gehör-Übungen |
| `js/chords.js` | Klavier-Akkorde: Schreibweise deutsch/englisch, ein-/ausblenden |
| `js/piano-view.js`, `js/piano-sheet.js` | Am Klavier begleiten: Akkord-Blatt und Noten mit großen Akkorden |
| `js/store.js` | Profile, Sterne, Übe-Verlauf, Sicherung (IndexedDB) |
| `js/pitch.js` | Tonhöhen-Erkennung (YIN-Verfahren) |
| `js/listen.js` | Mikrofon und Simulation zum Testen |
| `js/judge.js` | Bewertung: Ton, Einsatz, Länge |
| `js/settings.js` | Einstellungen des Geräts, Instrumente |
| `js/songs.js` | Lieder als ABC-Text |
| `js/finch.js` | Der Fink als Bild |
| `lib/` | abcjs (Noten-Bibliothek, MIT-Lizenz) |
| `sounds/` | Trompetenklang zum Vorspielen (Fluid R3, CC BY 3.0, siehe `sounds/LIZENZ.txt`) ; Stahlsaiten-Gitarre, Glöckchen und Schlittenglocken selbst gerechnet |
| `sw.js` | Offline-Betrieb |
| `tools/server.js` | Testserver für den PC |
| `tools/make-icons.py` | erzeugt die App-Symbole |

## Lokal starten (Windows)

Die App muss über einen kleinen Webserver laufen (ein Doppelklick auf `index.html` reicht nicht). Im Projektordner in Git Bash:

```
node tools/server.js
```

Dann im Browser `http://localhost:8000` öffnen. Beenden mit Strg+C.

## Neue Version veröffentlichen

1. In `js/app.js` `APP_VERSION` und in `sw.js` `CACHE` hochzählen.
2. `CHANGELOG.md` ergänzen.
3. Commit, Tag (z. B. `v0.1.0`) und Push.

## Rechte und Lizenz

© 2026 pgfp4bthk8-maker. **Alle Rechte vorbehalten.**

Der Code von Notenfink liegt öffentlich auf GitHub, damit die App über GitHub Pages kostenlos erreichbar ist. Das ist **keine Open-Source-Lizenz**. Ansehen und die App benutzen ist erlaubt. Kopieren, Verändern, Weitergeben oder Veröffentlichen – ganz oder in Teilen, auch als Grundlage für eine eigene App – nur mit schriftlicher Erlaubnis.

Ausgenommen sind die mitgelieferten Teile anderer, für sie gelten ihre eigenen Lizenzen:
- `lib/` – abcjs, MIT-Lizenz (siehe `lib/abcjs-basic-min.js.LICENSE`)
- `sounds/` – Klänge aus Fluid R3 GM, CC BY 3.0 (siehe `sounds/LIZENZ.txt`); `acoustic_guitar_steel-mp3`, `glockenspiel-mp3` und `percussion-mp3/B5.mp3` sind für Notenfink selbst gerechnet
- Die Melodien der Lieder sind gemeinfrei; die Fassungen in der App sind selbst geschrieben.
