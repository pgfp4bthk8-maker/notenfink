# Plan: Blechbläser der Musikkapelle

**Ziel:** Kinder aus einer Musikkapelle finden ihr Blechblas-Instrument in der App. Stand: gebaut in 0.88.0, noch nicht mit echten Instrumenten geprüft.

## Entscheidungen (01.01.2027)

- **Vom Nutzer:** Waldhorn mit drei Ventilen in F, Tuba, Flügelhorn und Bariton; Instrumente mit gleichen Griffen teilen sich einen Lernpfad; in der Auswahl zuerst das Instrument, dann die Notenschrift.
- **Von Claude Code ergänzt:** Ventilposaune („Tastenposaune“), weil sie nur Ventilgriffe statt Zugpositionen braucht.
- **Tuba in B**, Bassschlüssel klingend als Standard (so üblich in deutschen Kapellen), Violinschlüssel wählbar. Drei Ventile, das vierte kommt später.
- **Waldhorn** beginnt im Lernpfad mit notiert f' bis c''. Es klingt dabei gleich hoch wie die Trompete, deshalb passen Duette, Orchester und Klavier ohne Umbau. Folge: Manche Lied-Melodien reichen bis g'' oder a'' und sind für Anfänger hoch. Die App weist dort auf Stimme B hin.
- **Keine neuen Klänge geladen:** Waldhorn und Tuba nutzen die Orchesterklänge, Flügelhorn den gerechneten Klang, Bariton und Ventilposaune die Posaune.

## Mit echten Instrumenten prüfen

- Tuba: Erkennung der tiefen Töne am iPad-Mikrofon
- Waldhorn: Griffe und Tonlage mit einer Lehrkraft abgleichen
- Stimm-Hinweise (wo der Stimmzug sitzt)

## Später

- Holzbläser: Querflöte, Alt- und Tenorsaxofon
- Waldhorn: eigene, tiefere Liedlagen; Doppelhorn und B-Horn
- viertes Ventil bei Tuba und Euphonium, Tuba in F und Es
