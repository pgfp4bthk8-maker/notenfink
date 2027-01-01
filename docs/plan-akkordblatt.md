# Plan: Akkordblätter einfügen und begleiten (0.93.0)

Nutzer-Wunsch 01.01.2027: Akkorde und Texte, die es im Internet zum Herunterladen gibt, in Notenfink nutzen.

## Entscheidungen
- **Was geht:** Text mit Akkorden über den Zeilen und ChordPro (`.cho`, `.pro`, `.txt`), eingefügt oder als Datei. TAB-Zeilen werden
  weggelassen und gemeldet. Nicht: PDF, Fotos, Guitar Pro.
- **Dauer der Akkorde:** Akkordblätter verraten sie meist nicht. Ohne Taktstriche gilt ein Takt je Akkord, mit `|` zählt der Takt.
  Alles lässt sich antippen und ändern. Jede Zeile beginnt mit einem neuen Takt, der letzte Akkord füllt auf – so geht der Takt immer auf.
- **Griffe:** Gezeigt wird der Name aus dem Blatt, gegriffen und gehört der einfache Akkord dahinter (Gsus4 → G, Am7 → Am).
  Was es nicht offen gibt, bekommt einen Barré-Griff. Der Kapodaster-Vorschlag sucht die Lage mit den leichtesten Griffen.
- **Kapodaster:** Gehört wird mit und ohne Kapodaster. Was über den ganzen Durchgang besser passt, gilt. Beides gleichzeitig anzunehmen
  ließ in der Simulation jeden vierten falschen Akkord durch.
- **Ansicht:** eigenes Raster (Akkord, Schlagpfeile, Text) statt Notenzeile; der Player läuft wie beim Klavier außerhalb des Bilds.
- **Speicher:** `sheets` neben `pieces` (darf fehlen). Gehört dem Gerät, geht mit in Sicherung und Abgleich, nicht ins Teilen.
- **Rechte:** Liedtexte sind meist geschützt. Nichts davon ins Repository, Tests nur mit erfundenen Texten.

- **Wechsel auf Schlägen (0.105.0):** Der Editor zeigt die Schläge jedes Takts. Angetippt wird der Schlag, auf dem ein Akkord beginnt, statt
  Längen einzustellen: So verrutschen die Akkorde dahinter nicht.

## Später möglich
(Gebaut, seit 0.106.0: eigenes Muster je Art von Abschnitt, alle Refrains zusammen.) (Guitar Pro, MIDI und TAB als Noten sowie Akkordblätter am Klavier: seit 0.103.0.)
