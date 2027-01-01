# Plan: Holzbläser der Musikkapelle

**Ziel:** Kinder mit Querflöte oder Saxofon finden ihr Instrument in der App. Stand: gebaut in 0.96.0, geprüft nur mit Simulation, noch nicht mit echten Instrumenten.

## Entscheidungen (01.01.2027, von Claude Code, mit dem Nutzer noch abzustimmen)

- **Querflöte in C, Altsaxofon in Es, Tenorsaxofon in B**, jeweils mit Griffen.
- **Ein gemeinsamer Lernpfad** wie bei den Blechbläsern: intern stehen alle Noten in B-Notation, angezeigt wird in der Schreibweise des Instruments. So passen Duette, Orchester und Klavier.
- **Folge:** Der Anfang liegt nicht überall bei den leichtesten Griffen. Querflöte beginnt mit b', c'', d''; Altsaxofon mit g', a', h'; Tenorsaxofon seit 0.101.0 mit eigenem Anfang: h', a', g', die Oktavklappe erst in Stufe 3 (`tenorStages()`).
- **Klänge:** Die Querflöte nutzt die Flöte aus dem Orchester. Die Saxofone haben seit 0.97.0 eigene Klänge aus derselben Sammlung (Nutzer-Entscheidung 01.01.2027); in 0.96.0 sprangen Klarinette und Waldhorn ein.
- **Griffe:** je Ton der übliche Griff, keine Nebengriffe. Einzelne Töne wurden mit Grifftabellen verglichen (Querflöte d'', es'', c''', d''', es'''; Saxofon d'' bis e''), die übrigen nicht.

## Mit echten Instrumenten prüfen

- alle Griffe mit einer Lehrkraft durchgehen
- Erkennung am iPad: hohe Töne der Querflöte, tiefe Töne des Tenorsaxofons, Luftrauschen
- Hinweise zum Stimmen

## Später

- Nebengriffe (zum Beispiel Gabelgriffe bei Oboe und Klarinette)

## Klarinette, Oboe und Fagott (0.103.0, 01.01.2027)

- **Klarinette:** deutsches System als Grundeinstellung, Böhm umschaltbar. Lernpfad und Noten bleiben.
- **Oboe:** Noten in C wie die Querflöte, eigener Anfang mit g', a', b'.
- **Fagott:** Bassschlüssel klingend, Lage wie das Euphonium.
- **Griffe:** alle Töne verglichen mit dem Woodwind Fingering Guide, je Ton der zuerst genannte Griff. Mit Lehrkräften durchgehen.
