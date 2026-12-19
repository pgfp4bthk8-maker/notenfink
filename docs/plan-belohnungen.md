# Plan: Fink-Album, zweite Seite (seit 0.58.0)

Nutzer-Entscheidungen vom 19.12.2026 (Anlass: Die Krone für 100 Sterne war erreicht, danach gab es kein Ziel mehr).

**Ziel:** Nach der Krone gibt es 12 neue Fink-Sachen und danach Federfarben, damit es immer ein nächstes Ziel gibt.

## Entscheidungen

- Mehr Fink-Sachen (statt Ränge, Fink-Zuhause oder echter Belohnungen durch die Eltern).
- 12 neue Sachen auf einer zweiten Album-Seite, Thema gemischt (Musik und Abenteuer).
- Ziele aus allen vier Bereichen: mehr Sterne, Ausdauer, Können, Neues ausprobieren. Ein Ziel ist für ein fleißiges Kind sofort erreicht, einige in Wochen, der Rest in Monaten.
- Zwei neue Stellen am Fink: **Rücken** und **Ort** (Bild hinter dem Fink).
- Danach endlos: **Federfarben** ab 300 Sternen alle 50 Sterne eine neue, frei wählbar.

| Stelle | Sache | Wofür |
|---|---|---|
| Kopf | Piratenhut | 150 Sterne |
| Kopf | Zauberhut | 300 Sterne |
| Nase | Rockstar-Brille | ein Lied mit 3 Sternen auf „normal“ oder „streng“ |
| Nase | Augenklappe | eine Problem-Töne-Übung mit 3 Sternen |
| Hals | Notenkette | beim Gehör Stufe 6 |
| Hals | Freundschafts-Band | ein Duett mit 3 Sternen |
| Hand | Goldene Trompete | 200 Sterne |
| Hand | Dirigentenstab | Lernstufe 12 freischalten |
| Rücken | Noten-Rucksack | an 20 Tagen üben |
| Rücken | Superhelden-Umhang | 14 Tage hintereinander üben |
| Ort | Bühne | 10 Stunden Übe-Zeit |
| Ort | Piratenschiff | 500 Sterne |

## Technik

- `album.js`: `SLOTS` um `ruecken` und `ort`, `ITEMS` mit `page: 2`, `albumContext()` um `strict3`, `problem3`, `duet3`, `minutes`. `FEATHERS` (Farben mit `at` = Sterne), `featherColors(stars)`.
- Speicher: `profile.finch.color` (Federfarbe, darf fehlen; nur freigeschaltete gelten) und `profile.finch.colorsSeen` (für „Neu!“, darf fehlen). Alte Sicherungen bleiben einspielbar.
- `finch.js`: Zeichnungen der 12 Sachen, Rücken teils hinter dem Körper, Ort als Hintergrund. Der Hintergrund erscheint nur, wo der Fink ausdrücklich mit `wear` gezeichnet wird (Album, Startseite) – nicht in kleinen Finken (Ergebnis, Gehör …).

## Bewusst später oder gar nicht

- Echte Belohnungen durch die Eltern, Ränge/Titel, Fink-Zuhause.
