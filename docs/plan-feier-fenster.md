# Plan: Feier-Fenster für Belohnungen (Version 0.68.0)

Nutzer-Wunsch 19.12.2026: Erreicht ein Kind einen Meilenstein, soll das nicht nur als kleine Zeile
im Ergebnis-Fenster stehen, sondern mit einem großen Fenster und Bild gefeiert werden.

**Ziel:** Gleich nach der Übung feiert die App jeden erreichten Meilenstein mit einem großen Fenster,
Fink, Konfetti und Jubel-Pfiff.

## Entscheidungen (Interview 19.12.2026)

- **Was gefeiert wird:** alles, was es heute schon gibt – neue Fink-Sache, neue Lernstufe (auch beim
  Gitarre-Begleiten), neue Federfarbe, Winterwelt-Stufe (Baum voll, Schneemann …), Wochenziel geschafft,
  Weihnachtskugeln bei jeder 10. Kugel („10 neue Kugeln – jetzt schmücken!“). Die Kugeln dazwischen
  bleiben eine kleine Zeile.
- **Wann:** gleich nach der Übung, über dem Ergebnis-Fenster – in Liedern und Übungen, Gehör,
  Noten-Blitz, Aufwärmen und Gitarre-Begleiten. Nie während des Spielens (Regel 2). „Weiter“ → das
  gewohnte Ergebnis.
- **Bild:** großer Fink, der die neue Sache schon trägt bzw. schon umgefärbt ist; bei einer Lernstufe
  ein Schild mit der Stufe. Dazu Konfetti.
- **Ton:** kurzer Jubel-Pfiff des Finks (unter 2 s), nur bei der ersten Karte, in den Einstellungen
  abschaltbar.
- **Mehrere auf einmal:** nacheinander je eine Karte mit „Weiter“, Punkte zeigen die Anzahl.
- **Knöpfe:** „Gleich anziehen“ / „Gleich umfärben“ wirken sofort ohne Seitenwechsel („✓ Angezogen!“),
  daneben „Ins Album ›“. Lernstufe: „Stufe ansehen ›“. Kugeln: „Jetzt schmücken ›“.

## Bewusst später oder gar nicht

- Neue, häufigere Meilensteine (z. B. alle 10 Sterne eine Kleinigkeit).
- Neue Fink-Sachen oder Bilder.

## Umsetzung

- Was neu ist, ergibt der Vergleich vorher/nachher in derselben Speicher-Transaktion – kein neues Feld
  in der Sicherung, alte Sicherungen bleiben einspielbar.
- „Bewegung reduzieren“ (`prefers-reduced-motion`): Konfetti liegt still.
- Gleiches Fenster in allen Aussehen (nur CSS-Variablen).
- Keine Feier ohne Übung (Sicherung einspielen o. ä.): dort bleiben die Hinweise auf der Startseite.
- Der Pfiff braucht einen AudioContext aus einem Fingertipp (Safari) – er wird beim ersten Antippen
  der Seite vorbereitet.

## Schritte

1. `js/cheer.js`: Vorher-Nachher-Stand, Karten, Fenster mit Fink, Konfetti und Punkten, Jubel-Pfiff,
   „Gleich anziehen“.
2. Einbauen: Übe-Ansicht, Gehör, Noten-Blitz, Aufwärmen, Gitarre-Begleiten.
3. Einstellung „Jubel-Pfiff“.
4. Prüfen mit Simulation und erfundenen Daten (10. Stern, 30. Stern mit 30. Kugel, neue Stufe,
   Federfarbe, Wochenziel; iPad-Größe; drei Aussehen).
5. Version 0.68.0: CHANGELOG, CLAUDE.md, Service Worker.
