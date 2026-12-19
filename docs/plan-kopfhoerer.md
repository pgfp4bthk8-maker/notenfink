# Plan: Kopfhörer-Modus

Entstanden am 19.12.2026 aus einem Interview mit dem Nutzer. Gebaut in Version 0.56.0 (die zwei geplanten Schritte wurden in einer Version zusammengefasst).

**Ziel:** Mit Kabel-Kopfhörern spielt die App andere Stimmen, Begleitung und Klick ins Ohr des Kindes. Gleichzeitig hört sie über das Mikrofon zu und bewertet wie bei „Los“.

## Entscheidungen (Nutzer, 19.12.2026)

- **Kopfhörer mit Kabel** (am iPad über USB-C- bzw. Lightning-Adapter).
- **Knopf „🎧 Kopfhörer“ auf der Übe-Seite**, das Gerät merkt ihn sich. Beim ersten Einschalten fragt die App einmal, ob Kopfhörer eingesteckt sind – nur vor dem Spielen, nie währenddessen.
- **Bewertung wie bei „Los“:** Grün/Rot, Sterne, Problem-Töne, Aufnahme. Läuft die **eigene Stimme leise** im Ohr mit, gibt es **höchstens 2 Sterne** – den 3. Stern gibt es nur ohne diese Hilfe (zuerst „keine Sterne“, am selben Tag auf Wunsch des Nutzers geändert).
- **Was im Kopfhörer klingt:**
  - **Duette und Trios:** die anderen Stimmen bei „Mitspielen“, auch mit Partner-Besetzung und „🎻 + Cello“. Angezeigt wird nur die eigene Stimme.
  - **Lieder:** Klavier mit **liegenden Akkorden** aus den Akkordsymbolen.
  - **Gitarre beim Begleiten:** die Melodie, die Akkorde des Kindes werden bewertet.
  - **Übungen:** nur Klick und auf Wunsch die eigene Stimme.
- **Zuschaltbar:** durchgehender Klick, eigene Stimme leise, Lautstärke-Regler.
- **Regel 2** (still während des Spielens) bekommt eine dritte Ausnahme: nur mit eingeschaltetem Kopfhörer-Modus.

## Beim Bauen entschieden (bitte bestätigen)

- Die liegenden Akkorde werden **zu Beginn jedes Takts neu angeschlagen** – ein Klavierton verklingt sonst über mehrere Takte. Dazu der Grundton eine Oktave tiefer.
- Bei „Zusammen“ (mehrere Spieler) gibt es keinen Kopfhörer-Modus; im Warte-Modus spielt die App nichts mit.
- Der Klick ist beim ersten Einschalten an (Standard), weil man bei liegenden Akkorden den Takt kaum hört.
- Lautstärke startet bei 60 %.

## Bewusst später oder gar nicht

- Bluetooth-Kopfhörer (Verzögerung und Mikrofon-Umschaltung erst testen).
- Klavier-Begleitung mit Rhythmus (Bass + Akkord).
- Automatisches Erkennen, ob Kopfhörer eingesteckt sind (der Browser kann das nicht).
- Kopfhörer-Modus im Gehör-Training, beim Noten-Blitz und im Aufwärmen.

## Am iPad geprüft

- **19.12.2026, erster Test** (Trompete, Duett O Tannenbaum Stimme A, „Mitspielen“ + 🎧, Kabel-Kopfhörer ohne Mikrofon, Stufe locker, 85 %, Stand 0.56.0): Das Mikrofon hat die Begleitung **nicht** mitgehört – beim Einzählen und in den Pausen praktisch Stille (Lautstärke ≤ 0,0006, kein Ton erkannt). 38 von 49 richtig, alle roten Noten waren echte Spielfehler. Im Schnitt 0,14 s hinter dem Ball (mitlaufende Bewertung). Auffällig: Das Trompetensignal war nur halb so laut wie bei den Messungen vom 03.12.2026 (Median 0,009 statt 0,013–0,016), die leisesten Töne lagen genau an der Schwelle 0,006 – Ursache unklar (Abstand/Richtung zum iPad?). Die Lautstärke der Begleitung ist in dieser Messung nicht bekannt; seit 0.57.2 speichern die Messdaten `mode`, `phones` (`click`, `own`, `vol`, `plays`) und `help` mit.

## Offen – am iPad mit echten Kopfhörern prüfen

- Hört das Mikrofon die Begleitung auch bei **hoher** Lautstärke nicht? (Erster Test unauffällig, Lautstärke unbekannt.)
- Passt die Begleitung zeitlich zum Ball (Ausgabe-Verzögerung wird ausgeglichen)?
- Ist die Lautstärke der eigenen Stimme (45 % der Begleitung) passend?
