# Plan: Jedes Lied nur einmal, zweistimmig

Abgestimmt mit dem Nutzer am 19.12.2026 (Rückmeldung: Lieder wie „Muss i denn“ standen einstimmig in ihrer Gruppe und noch einmal unter „Zweistimmig: A + B“ – das verwirrt).

**Ziel:** Keine doppelten Lieder mehr. Die zweistimmige Fassung ersetzt die einstimmige, sortiert nach Schwierigkeit.

## Befund

- 36 zweistimmige Stücke; bei 34 ist Stimme A Note für Note das Lied aus `songs.js` (gleiches Tempo).
- Anders: „Zum Geburtstag“ (nur zweistimmig), „Bruder Jakob“ (zweistimmig ein Kanon in C, einstimmig in F).
- Sterne wurden getrennt gezählt (`muss-i-denn` und `zw-muss-i-denn-a`).

## Entscheidungen

- Gilt für Trompete, Posaune, Klarinette und Euphonium.
- Die Gruppen (Weihnachtslieder, Volks- und Kinderlieder, Klassiker) zeigen die zweistimmigen Fassungen: Karte öffnet Stimme A, Sterne für A und B auf der Karte. Der Bereich „Zweistimmig: A + B“ fällt weg.
- Sortierung je Gruppe nach Schwierigkeit (Lernpfad-Stufe), bei gleicher Stufe alphabetisch; „ab Stufe …“ auf der Karte. Schwerere Lieder bleiben spielbar.
- „Zum Geburtstag“ in die Volks- und Kinderlieder; der Kanon „Bruder Jakob“ ersetzt die F-Dur-Fassung.
- Bisheriger Fortschritt bleibt: Sterne, Verlauf, „Zum Üben“, gemerktes Tempo der einstimmigen Lieder zählen für Stimme A (der bessere Wert gewinnt). Alte Links leiten auf Stimme A um.
- Cello und Gitarre bleiben, wie sie sind (eigene Fassungen). Jagdhorn: Signale mit 2. Stimme nur zweistimmig; „Aufbruch zur Jagd“ und die Jagdhorn-Stücke bleiben einstimmig.

## Annahmen

- Die Stufe richtet sich nach Stimme A (Töne, Tonart, Taktart, Rhythmus).
- Alte Aufnahmen bleiben gespeichert und erscheinen bei Stimme A, solange es dort keine neue gibt.

## Schritte

1. Startseite umbauen.
2. Schwierigkeit berechnen.
3. Alten Fortschritt zuordnen (beim Lesen, ohne gespeicherte Daten umzuschreiben).
4. Prüfen mit Simulation und alten Testdaten.
5. Version 0.65.0.
