# Plan: Euphonium in C (Bassschlüssel)

Abgestimmt am 18.12.2026 im Interview mit dem Nutzer.

**Ziel:** Ein Kind mit ersten Griffen (etwa erstes Bläserklassen-Jahr) übt in Notenfink Euphonium: Noten im Bassschlüssel, die klingen wie notiert, mit demselben Lernpfad, denselben Liedern und Duetten wie die Trompete.

## Entscheidungen

- Neues Instrument „Euphonium in C“ (Test), Bassschlüssel, klingt wie notiert.
- Alle Noten der Trompete werden beim Anzeigen eine None (Oktave + Ganzton) tiefer in den Bassschlüssel umgeschrieben – aus Trompete C-Dur wird Euphonium B-Dur, wie in der Bläserklasse.
- Lernpfad wie bei der Trompete (16 Stufen, B-Dur zuerst); Titel und Erklärungen mit klingenden Namen und Bassschlüssel-Linien.
- Griffe vorläufig mit 3 Ventilen (entsprechen den Trompetengriffen).
- Alle Lieder und alle Duette; in Duetten Stimme A oder B frei wählbar, eine Oktave tiefer, „Mitspielen“ wie bisher.
- Noten-Blitz, Gehör, Problem-Töne, Aufwärmen, Stimmen (Hauptstimmzug) wie bei der Trompete.
- Klavier-Akkorde klingend – kein „Transpose“ am Klavier nötig.
- Posaune bekommt im Profil die Wahl: Violinschlüssel in B (wie bisher) oder Bassschlüssel klingend. Bestehende Profile bleiben im Violinschlüssel.

## Bewusst später

- Eigene Stücke im Bassschlüssel abtippen (zusammen für Euphonium, Posaune und Cello).
- Einstellung für das 4. Ventil.
- Euphonium im Violinschlüssel in B (entspricht der Posaune im Violinschlüssel).

## Offene Punkte und Annahmen

- Vorläufig 3 Ventile – am Instrument nachsehen.
- Vorläufig Posaunen-Klang fürs Vorspielen (General MIDI kennt kein Euphonium).
- Tonumfang klingend E bis g' (aus dem Trompeten-Lernpfad umgerechnet) – mit Kind oder Lehrkraft abgleichen.
- Tonerkennung und tiefe Töne mit echtem Euphonium am iPad prüfen.

## Technik

- Intern bleibt alles in B-Notation (wie die Posaune in B: `transpose: -14`). Neues Feld `shift: -14` am Instrument.
- `js/concert.js`: `showAbc()` schreibt beim Zeichnen mit abcjs `strTranspose` um und setzt `clef=bass`; `shownInfo()` für Tonart, Vorzeichen, Tonumfang.
- `noteName()` zeigt bei verschobenen Instrumenten klingende Namen (`setNameShift` aus `setInstrument`).
- Player rechnet die angezeigten Tonhöhen für Bewertung und Griffe zurück in B-Notation.
