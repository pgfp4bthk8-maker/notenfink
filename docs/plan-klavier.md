# Plan: Klavier

**Ziel:** Ein Erwachsener begleitet Lieder frei nach Akkorden, und ein Kind kann später mit Melodie und Akkordsymbolen Klavier lernen.

**Entscheidungen (Nutzer, 31.12.2026):**
- Klavier für beide: zum Begleiten und für ein Kind, das neu anfängt.
- Die linke Hand bekommt **Akkordsymbole, keine Noten** im Bassschlüssel.
- Die Melodie spielt wahlweise ein Kind oder die App.
- Zwei Ansichten: Noten mit großen Akkorden (ein gemeinsames iPad) und nur Akkorde (eigenes Gerät am Klavier).
- Freies Begleiten wird nicht bewertet.

**Bewusst später oder gar nicht:**
- ausgeschriebene zweihändige Klavierstücke
- automatische Kopplung zweier Geräte (beide tippen gleichzeitig auf „Los“)
- Anschluss per MIDI (Safari am iPad kann es für Web-Apps nicht)
- Aufnahme in der Begleit-Ansicht

**Annahmen:**
- Akkorde stehen so da, wie sie klingen; umschaltbar auf „wie in den Noten“ (Klavier auf „Transpose −2“).
- Für alle Lieder und eigenen Stücke mit Akkorden.
- Die Akkorde laufen im Takt mit, ohne „Los“ bleiben sie als Blatt stehen.

## Schritt 1: Begleit-Ansicht (0.86.0)
Seite `#/klavier/<Lied-Id>`, erreichbar über Lieder → „🎹 Klavier“ und auf der Übe-Seite unter „Einstellen“ → „Mehr“.

## Schritt 2: Testseite (offen)
Wie gut erkennt das iPad einzelne Töne und Akkorde an einem echten Klavier? Grundlage: Akkord-Erkennung der Gitarre (`js/guitar-chords.js`). Ein E-Piano muss dafür über Lautsprecher klingen.

## Schritt 3: Klavier als Instrument (offen)
Eigener Lernpfad: rechte Hand nach Noten mit Fingersätzen → Basstöne und Dreiklänge nach Akkordsymbolen (kleine Klaviatur als Hilfe) → beide Hände. Bewertung: rechte Hand allein wie bei den anderen Instrumenten, Akkorde nur „richtiger Akkord klingt“, egal in welcher Lage. Wie streng, entscheidet der Test aus Schritt 2.
