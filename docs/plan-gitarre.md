# Plan: Gitarre in Notenfink

Entstanden am 18.12.2026 aus einem Interview mit dem Nutzer. Stand: noch nicht gebaut.

**Ziel:** Die Gitarre (Konzertgitarre) bekommt zwei Lernpfade nebeneinander, **Melodie** und **Begleitung**. Die App bewertet Einzeltöne und Akkorde, so wie die Kinder es von Trompete und Cello kennen.

## Entscheidungen (Nutzer, 18.12.2026)

- **Zwei Lernpfade, gleich wichtig.** Auf der Startseite des Gitarren-Profils gibt es zwei Bereiche „🎵 Melodie“ und „🎸 Begleiten“, jeder mit eigener Stufe. Die Stufe der Begleitung ist ein neues Profil-Feld, das fehlen darf (alte Sicherungen bleiben einspielbar, Regel 4).
- **Melodie:**
  - Noten im Violinschlüssel. Die Gitarre klingt wie üblich eine Oktave tiefer als notiert (`transpose: -12`).
  - Die **Tabulatur** (sechs Linien = sechs Saiten, die Zahl sagt den Bund) lässt sich per Knopf unter den Noten einblenden, ähnlich wie der Knopf „Griffe“. abcjs 6.7.3 kann Tabulatur zeichnen (Render-Option `tablature`).
  - Lernpfad ab den hohen leeren Saiten, wie viele Kinder-Gitarrenschulen:
    1. e, h, g als leere Saiten mit Wechselschlag (Zeige- und Mittelfinger).
    2. Töne der 1. Lage auf diesen Saiten: f, g auf e; c, d auf h; a auf g.
    3. Basssaiten mit dem Daumen.
    4. Danach Achtel, G-Dur, 3/4-Takt, Punktierungen, a-Moll.
  - Griffe als Saite und Bund (1. Lage: Finger = Bund), beim Antippen einer Note mit kleinem Griffbrett-Bild.
- **Bewertung der Melodie:** Ein Gitarrenton klingt aus und lässt sich nicht halten. Deshalb zählen wie beim gezupften Cello nur Einsatz und Tonhöhe (`target.pizz`-Weg in `judgeNote`).
- **Begleitung:**
  - Zuerst **Mini-Akkorde** mit 1–2 Fingern auf 3–4 Saiten: Mini-C, Mini-G, Mini-G7, Em. Daumen-Abschlag auf jedem Schlag.
  - Danach die vollen Griffe C, G, D, Am, Em, A, E, Dm.
  - Zuletzt Schlagmuster mit Ab- und Aufschlag.
  - Griffbilder (Akkord-Diagramme) über den Noten.
- **Bewertung der Akkorde:** Je Schlag wird geprüft, ob im Takt angeschlagen wurde, und je Akkord, ob das Klangbild passt (z. B. G statt C). Dafür braucht es eine neue Akkord-Erkennung, die das Klangspektrum mit dem erwarteten Akkord vergleicht. Ob eine einzelne Saite schnarrt oder fehlt, erkennt sie nicht.
- **Begleiten eines Liedes** in drei Arten wie bei den Duetten:
  - **Allein:** Die App ist still und bewertet, das Kind kann dazu singen.
  - **Mitspielen:** Die App spielt die Melodie, das Kind begleitet, ohne Bewertung, nur Übe-Zeit (Ausnahme von Regel 2 wie bei „Mitspielen“ in den Duetten).
  - **Zusammen:** Ein Geschwisterkind spielt die Melodie (z. B. Trompete), die Gitarre begleitet.
- **Lieder:**
  - Alle Lieder in gitarrenfreundlichen Tonarten (C, G, D, a- und e-Moll), ausgerechnet wie beim Cello (`cello-songs.js` als Vorbild).
  - Startseite mit „Lieder für deine Stufe“ und „Lieder für später“, getrennt für Melodie und Begleitung.
- **Dazu:**
  - Stimmgerät mit sechs Saiten (E A D G H E), Tipps für die Stimmwirbel.
  - Gitarren-Icon in `inst-icons.js`.
  - Noten-Blitz, Gehör und Simulation (Gitarrenklang, der ausklingt) funktionieren wie gewohnt.
- **Instrument:** Konzertgitarre (Nylonsaiten).

## Bewusst später oder gar nicht

- Aufwärmen für die Gitarre.
- Gitarre als Stimme in den Duetten.
- Barré-Griffe, höhere Lagen, Zupfmuster (Picking).
- Erkennen, ob eine einzelne Saite schnarrt oder fehlt.
- Eigene Stücke im Editor (der Bassschlüssel-Umbau des Editors kommt zuerst).

## Offene Punkte und Annahmen

- **Klang:** Etwa 37 Töne „Acoustic Guitar (nylon)“ (GM-Programm 25) aus Fluid R3, zusammen etwa 1 MB. Quelle wie bei Trompete und Cello (midi-js-soundfonts, Kopie von abcjs), Lizenz CC BY 3.0, Eintrag in `sounds/LIZENZ.txt`. **Laden nur nach Ja des Nutzers.**
- **Akkord-Erkennung:** Ob sie am iPad zuverlässig funktioniert, zeigt erst die Testseite mit echter Gitarre. Taugt sie nicht, bleibt vorläufig die Bewertung „nur Takt“.
- **Tabulatur:** Annahme, dass die eingebaute Tabulatur von abcjs die Lieder sauber zeigt – im Test bestätigen.
- **Lernpfad:** Stufen schreibt Claude Code selbst (vorläufig), später mit der Lehrkraft abgleichen.

## Vorgeschlagene Schritte

1. **Version 0.53.0 – Gitarre mit Melodie:**
   - Instrument, Klang und Icon.
   - Melodie-Lernpfad, Lieder, Tabulatur-Knopf, Griffe.
   - Stimmgerät, Bewertung für ausklingende Töne.
   - Im Browser mit Simulation prüfen.
2. **Version 0.54.0 – Testseite Akkord-Erkennung:** Der Nutzer schlägt Akkorde an, die App zeigt, welchen sie hört und wie sicher sie ist, dazu die Anschläge im Takt. Test mit echter Gitarre.
3. **Version 0.55.0 – Begleitung:**
   - Akkord-Lernpfad mit Mini-Akkorden, Griffbildern und Schlagmustern.
   - Lieder begleiten mit Allein, Mitspielen und Zusammen, Bewertung nach dem Ergebnis der Testseite.
