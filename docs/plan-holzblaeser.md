# Plan: Holzbläser der Musikkapelle

**Ziel:** Kinder mit Querflöte oder Saxofon finden ihr Instrument in der App. Stand: gebaut in 0.96.0, geprüft nur mit Simulation, noch nicht mit echten Instrumenten.

## Entscheidungen (01.01.2027, von Claude Code, mit dem Nutzer noch abzustimmen)

- **Querflöte in C, Altsaxofon in Es, Tenorsaxofon in B**, jeweils mit Griffen.
- **Ein gemeinsamer Lernpfad** wie bei den Blechbläsern: intern stehen alle Noten in B-Notation, angezeigt wird in der Schreibweise des Instruments. So passen Duette, Orchester und Klavier.
- **Folge:** Der Anfang liegt nicht überall bei den leichtesten Griffen. Querflöte beginnt mit b', c'', d''; Altsaxofon mit g', a', h'; Tenorsaxofon mit c'', d'', e'' und braucht deshalb früh die Oktavklappe.
- **Keine neuen Klänge geladen:** Die Querflöte nutzt die Flöte aus dem Orchester. Das Altsaxofon klingt beim Vorspielen vorerst wie eine Klarinette, das Tenorsaxofon wie ein Waldhorn (die Klarinette reicht dafür nicht tief genug).
- **Griffe:** je Ton der übliche Griff, keine Nebengriffe. Einzelne Töne wurden mit Grifftabellen verglichen (Querflöte d'', es'', c''', d''', es'''; Saxofon d'' bis e''), die übrigen nicht.

## Mit echten Instrumenten prüfen

- alle Griffe mit einer Lehrkraft durchgehen
- Erkennung am iPad: hohe Töne der Querflöte, tiefe Töne des Tenorsaxofons, Luftrauschen
- Hinweise zum Stimmen

## Später

- echte Saxofon-Klänge (gleiche Sammlung, vorher fragen)
- eigener Anfang fürs Tenorsaxofon mit h', a', g'
- Griffe für die Klarinette, Oboe, Fagott
