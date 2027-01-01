# Plan: Schlagmuster und Akkorde zuerst (Gitarre)

**Ziel:** Anfänger an der Western-Gitarre lernen zuerst Akkorde und Schlagmuster, und die App hört dabei zu. Stand: 01.01.2027, gebaut in 0.89.0 (Nutzer: „Ja, bauen“). Mit echter Gitarre noch zu prüfen. Später gewünscht: Einstiegstest für alle Instrumente.

## Wünsche des Nutzers (01.01.2027)

- Schwerpunkt Schlagmuster und Akkordspiel von Anfang an, von der App überwacht
- Umschalten zwischen Begleiten mit Schlagmustern und Zupfen der Melodie, damit man beides lernt
- Auf einen Akkord über den Noten tippen → Griffbild für die Gitarre (bisher nur als Hilfe fürs Klavier gedacht)
- Jemand mit Vorkenntnissen (kann Schlagmuster gut) soll passend in den Lernpfad eingestuft werden

## Heute

- Schlagmuster kommen erst in Begleit-Stufe 11, es gibt nur eines (Ab – Ab-Auf).
- Aufschläge werden nicht bewertet.
- Höhere Begleit-Stufen werden nur durch Üben frei, ein Einstieg weiter oben geht nicht.

## Messung (Stahlsaiten-Klänge der App, gerechnet mit Anschlag-Schwankungen, Hall und ausgelassenen Schlägen, 60 und 84 Schläge)

- Abschläge: bisheriges Verfahren findet praktisch alle.
- Aufschläge frei suchen: bisheriges Verfahren findet je nach Muster 0 bis etwa 60 % (bei Mini-Griffen mehr) – unbrauchbar.
- Aufschläge gezielt prüfen (an der erwarteten Stelle ± 80 ms messen, wie viel über etwa 1900 Hz neu dazukommt): 95 bis 100 % gefunden, 0 bis 3 % Fehlalarm, auch bei leisen Aufschlägen und Hall. 85 bis 92 gespielte und 52 bis 59 leere Stellen je Fall, Schwelle an denselben Daten gewählt.
- Richtung (ab oder auf) ist nicht zuverlässig hörbar. Die App prüft also Zeitpunkt, Akkord und ausgelassene Schläge, nicht die Handbewegung.
- Mit echter Gitarre noch zu prüfen.

## Vorschlag

1. **Zwei Fähigkeiten getrennt führen:** Griffe (wie bisher) und Schlagmuster (neu, etwa zehn Stufen: Viertel, Ab – Ab-Auf, durchgehende Achtel, Pausen, „Ab Ab-Auf Auf-Ab-Auf“, Betonung, 3/4, 6/8, Dämpfschlag, Wechsel im Muster). Muster übt man zuerst auf einem einzigen Griff (Em). Lieder nehmen den Griff-Stand und ein wählbares Muster.
2. **Umschalter** „Schlagen / Zupfen“ auf der Übe-Seite, im Lernpfad und im Tagesplan. Western startet mit Schlagen, Konzertgitarre mit Zupfen.
3. **Muster-Hilfe:** Pfeile ↓ ↑ unter den Noten, Pendelhand, Vorspielen des Musters allein. Rückmeldung je Schlag.
4. **Akkord antippen** → Griffbild mit Fingern und Klang (nur, wenn gerade nichts läuft). Klavier-Erklärung bei der Gitarre weglassen.
5. **Einstiegstest „Was kannst du schon?“** (etwa drei Minuten, freiwillig, wiederholbar): kurze Runden für Griffwechsel und Muster, jeweils schwerer, Schluss bei der ersten, die nicht klappt. Ergebnis: je eine Startstufe für Griffe und Muster als Vorschlag, selbst änderbar. Keine Sterne, nichts geht verloren.

**Speicher:** nur neue Felder im Profil (Muster-Stufe), dürfen fehlen; `profile.acc` bleibt.

**Reihenfolge:** erst Hören und Muster-Weg (1 bis 3), dann Akkord antippen, dann Einstiegstest. Der Test braucht das neue Hören.

## Gebaut in 0.89.0

- Zehn Muster in `js/strum.js`. Anders als im Vorschlag noch nicht dabei: Betonung, Dämpfschlag und Muster im 6/8-Takt (diese Lieder: ein Abschlag je Schlag).
- Nachgemessen mit dem Code der App, noch mit einem Messfenster von 20 statt jetzt 32 ms (Muster 1, 3, 4, 7, 9 bei 56, 76 und 96 Schlägen, alle drei Strengen): Abschläge alle gefunden, Aufschläge normal laut 100 %, leise 94 bis 99 %, sehr leise 72 bis 88 %, mit Hall 92 bis 94 %. Ausgelassene Schläge trotzdem „gehört“: 0 bis 10 %. Lücken fälschlich bemängelt: keine von 72 je Fall.

## Leise Gitarre (0.92.1)

Rückmeldung 01.01.2027: Schlagmuster mit der Western-Gitarre am iPad nicht richtig erkannt. Nachgerechnet mit den Stahlsaiten-Klängen der App und Rauschen dazu (Muster 1, 3, 7 bei 60 und 84 Schlägen, Strenge normal; Lautstärke = Effektivwert der Gitarre, Raumgeräusch 0,0003):

| Fall | vorher: ab / auf | jetzt: ab / auf |
|---|---|---|
| Lautstärke 0,005 | 72 von 72 / 33 von 33 | nicht einzeln gemessen |
| Lautstärke 0,0025 | 72 von 72 / 14 von 33 | 72 von 72 / 33 von 33 |
| Lautstärke 0,0012 | 26 von 72 / 0 von 33 | 72 von 72 / 33 von 33 |
| Lautstärke 0,0006 | 0 von 72 / 0 von 33 | 72 von 72 / 33 von 33 |
| 0,02, beim Einzählen durchgehend mitgeschlagen | 28 von 80 / 2 von 37 | 80 von 80 / 37 von 37 |

Ohne Gitarre meldet die App in gleichmäßigem Rauschen weiter keinen Schlag. Mehr Raumgeräusch (0,001) kostet bei leiser Gitarre Aufschläge (0,0012: 25 von 33). Die Messdaten vom echten iPad stehen noch aus.

## Ergänzt in 0.103.0

- Muster im 6/8-Takt, betonte Schläge und Dämpfschlag, jetzt 14 Stufen. Muster gelten auch für Lieder im 6/8- und 2/2-Takt.
