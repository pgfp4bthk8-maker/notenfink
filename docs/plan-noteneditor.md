# Plan: Noten-Editor mit Cursor (0.108.0)

**Ziel:** Noten eingeben und ändern wie in einem guten Notenprogramm, mit dem Finger am iPad und mit der Tastatur am PC.

**Wunsch des Nutzers (02.01.2027):** Cursor setzen, mit Pfeiltasten einzelne Noten markieren, „der beste Editor, den es gibt“, und in der App besser erreichbar.

**Entscheidungen (von Claude Code, am Gerät zu prüfen):**
- Zwei Zustände: **Cursor** (blauer Strich zwischen zwei Noten, neue Noten kommen dorthin) oder **Markierung** (eine Note oder ein Bereich). Die frühere Taste „Einfügen“ fällt weg.
- Antippen: Note markiert sie, Lücke setzt den Cursor, die markierte Note nochmal setzt den Cursor dahinter.
- ◀ ▶ gehen Note für Note, ▲ ▼ schieben eine Stufe der Tonart (Vorzeichen wandern mit, gebundene Noten gehen zusammen).
- Eine Taste auf der Klaviatur ändert die markierte Note und bleibt dort stehen. Vorher sprang die Auswahl weiter, der nächste Ton überschrieb dann ungewollt die nächste Note.
- „Takt“ markiert den ganzen Takt, nochmal den nächsten dazu. „Bereich“ erweitert mit Tipp oder Pfeil.
- Kopiertes bleibt beim Wechsel in ein anderes Stück erhalten, bis die App geschlossen wird.
- „Ab hier“ spielt ab dem Takt am Cursor, bei einem Bereich nur diese Takte.
- Zurück und Wieder vor umfassen auch Takt, Tonart und Auftakt.
- Einstieg: Karte oben in „Lieder“ und Kachel bei „Schnell mal“ auf „Heute“.

## Artikulation und Liedtext (0.109.0)

**Nutzer-Ja 02.01.2027.** Entscheidungen von Claude Code, am Gerät zu prüfen:
- Je Note `art` (Liste) und `ly` (Silbe). Die Silbe hängt an ihrer Note und bleibt dort, wenn davor etwas dazukommt oder wegfällt.
- Ein Textfeld für das ganze Stück statt eines Felds je Note. Leerzeichen = nächstes Wort, `-` = nächste Silbe, `_` = Ton weiter halten, `*` = Note ohne Text. Ist der Text länger als das Stück, wartet der Rest (`more`).
- „Silben trennen“ arbeitet nach Regeln ohne Wörterbuch (636 von 646 Wörtern der mitgelieferten Liedtexte richtig).
- „Nochmal“ wiederholt Noten ohne Text, Kopieren und Einfügen nehmen ihn mit.
- Staccato und Marcato: Es zählen nur Einsatz und Tonhöhe. Bei der Fermate wartet der Ball nicht.

**Später möglich:** zweite Strophe, zweite Stimme.
