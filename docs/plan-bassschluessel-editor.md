# Plan: Bassschlüssel im Editor (Issue #5)

Abgestimmt mit dem Nutzer am 19.12.2026.

**Ziel:** Cello, Euphonium und Posaune im Bassschlüssel können eigene Stücke im Bassschlüssel abtippen und üben – so gut wie die Trompete im Violinschlüssel.

## Entscheidungen

- Jedes Stück hat einen Schlüssel. Er wird beim Anlegen festgelegt (nach dem Instrument des Profils) und ist danach fest.
- Stücke im Bassschlüssel erscheinen nur bei Cello, Euphonium und Posaune im Bassschlüssel.
- Euphonium und Posaune im Bassschlüssel sehen auch die Stücke im Violinschlüssel – automatisch umgeschrieben, wie die Lieder. Das Cello nicht.
- Neue Tonarten im Editor: As-Dur, Des-Dur, g-Moll, c-Moll.
- Klaviatur im Bassschlüssel: großes C bis g'.
- Cello-Stücke: Schalter „gezupft“ je Stück – beim Anlegen an, solange das Kind bis Stufe 5 übt; „pizz.“ über den Noten, Bewertung nur Einsatz und Tonhöhe.
- Rest von Issue #5 im selben Rutsch: Noten-Blitz, Notenhilfe, Gehör, Erklärtexte (vieles gibt es schon seit 0.45.0/0.46.0 – Lücken schließen).

## Bewusst später oder gar nicht

- Schlüssel nachträglich wechseln oder als Kopie umrechnen.
- Violinschlüssel-Stücke fürs Cello.
- Eigene Fingersätze beim Cello (die App zeigt den Standard-Griff).

## Annahmen

- Bassschlüssel-Stücke speichern die Töne klingend, mit neuem Feld für den Schlüssel; fehlt es, gilt Violinschlüssel (alte Sicherungen bleiben einspielbar).
- „Meine Stücke“ kommt bei Cello, Euphonium und Posaune im Bassschlüssel wieder auf die Startseite.
- Version 0.67.0.

## Schritte

1. Datenmodell: Schlüssel-Feld, „gezupft“, neue Tonarten.
2. Editor im Bassschlüssel: Klaviatur C – g', Vorschau, Taktprüfung, Schalter „gezupft“.
3. Eigene Bassschlüssel-Stücke üben: Bewertung, Vorspielen, Notenhilfe, Griffe unter den Noten.
4. Startseite: „Meine Stücke“ je Schlüssel; Euphonium/Posaune sehen Violinschlüssel-Stücke umgeschrieben.
5. Lücken bei Noten-Blitz, Gehör und Erklärtexten schließen.
6. Prüfen mit Simulation (Cello, Euphonium, Posaune Bass, Trompete unverändert), Version 0.67.0.
