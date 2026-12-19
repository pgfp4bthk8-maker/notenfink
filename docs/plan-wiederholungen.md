# Plan: Wiederholungen, Klammern und Sprungmarken im Editor

Abgestimmt mit dem Nutzer am 19.12.2026.

**Ziel:** Eigene Stücke lassen sich so abtippen, wie sie im Heft stehen – mit Wiederholungen, 1./2. Klammer und Sprüngen. Beim Üben springt der Cursor wie beim Lesen im Orchester.

## Entscheidungen

- **Zeichen:** Wiederholungszeichen `|:`, `:|`, `:|:`; Klammern 1. und 2.; Doppelstrich, Schlussstrich; 𝄋 Segno, 𝄌 Coda, „zur Coda“, Fine; D.C. al Fine, D.S. al Fine, D.C. al Coda, D.S. al Coda.
- **Anzeige wie im Heft:** Die Noten bleiben kompakt, der Cursor springt zurück; Bewertung, Zählzeiten und Vorspielen folgen.
- **Eingabe über den Taktstrich:** Taktstrich setzen, antippen → Leiste mit Art des Strichs und Zeichen.
- **Nach D.C./D.S.:** ohne Wiederholungen, gleich die letzte Klammer; Schalter „mit Wiederholung“ am Sprung.
- **Stelle üben** folgt Wiederholungen und Sprüngen innerhalb der gewählten Takte. Liegt das Sprungziel außerhalb, endet die Stelle am Sprung.

## Bewusst später oder gar nicht

- 3. Klammer, Angaben wie „3×“.
- Die mitgelieferten Lieder bleiben ausgeschrieben.

## Annahmen

- `|:` darf ganz am Anfang stehen (vor der ersten Note).
- Sterne: Jede gespielte Note zählt (Wiederholtes doppelt).
- Alte Sicherungen bleiben einspielbar: Die neuen Angaben hängen am Taktstrich-Eintrag und dürfen fehlen.
- Fehler zeigt der Editor wie bei falschen Takten an (z. B. „:| ohne passendes |:“, „D.S. ohne 𝄋“).

## Technik

- abcjs 6.7.3 spielt `|: :|` und `[1 [2` selbst richtig ab (Cursor und Klang). D.C./D.S./Fine/Coda zeichnet es nur, springt aber nicht (geprüft 19.12.2026).
- Sprünge: Die App rechnet die Spielreihenfolge selbst aus und verlängert den Zeitplan von abcjs (`noteTimings`) um die Sprünge; Vorspielen aus einer unsichtbar ausgeschriebenen Fassung.

## Schritte

1. Datenmodell und ABC (`pieces.js`).
2. Sprünge im Player.
3. Editor: Leiste am Taktstrich, Fehlermeldungen.
4. Stelle üben mit Wiederholungen und Sprüngen.
5. Prüfen mit der Simulation (Wiederholung, Klammern, vier Sprünge, mit/ohne „mit Wiederholung“, Stelle üben, alte Daten).
6. Version 0.64.0.
