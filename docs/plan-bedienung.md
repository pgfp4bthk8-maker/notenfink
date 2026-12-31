# Plan: Neue Darstellung und Bedienung

Stand 31.12.2026. **Schritt 1 (Übe-Seite und Farben) ist mit 0.82.0 gebaut, Schritt 2 (Leiste, Heute, Lieder) mit 0.83.0; Schritte 3 und 4 noch nicht.** „Lernpfad“ und „Mein Fink“ sind seit Schritt 2 einfache Sammelseiten, der gezeichnete Weg kommt mit Schritt 3. Anklickbarer Entwurf: `docs/entwurf-bedienung.html` (Doppelklick genügt).

## Ziel

Ein Kind am Notenständer findet ohne Lesen und ohne Suchen das Nächste, was es üben soll, und sieht dann vor allem Noten.

## Was heute stört (gemessen an 0.81.0, iPad-Größe, Trompeten-Profil)

| Seite | Heute | Problem |
|---|---|---|
| Startseite | 4 222 Pixel hoch (3,6 Bildschirme), 60 Schaltflächen, 7 Bereiche | Übungen, Gehör, eigene Stücke und Lieder stehen gleichrangig untereinander. Es gibt keinen Vorschlag, womit man anfängt |
| Lied üben | 31 Schaltflächen; Noten beginnen mit eingeschaltetem Kopfhörer erst bei 622 von 1 180 Pixeln (hoch) und 556 von 820 (quer); ohne Kopfhörer quer bei 421 | Im Querformat ist beim Öffnen nur etwa eine Notenzeile zu sehen |
| Einstellungen | 3 552 Pixel, 12 Kästen | Sicherung, Mikrofon und Anzeige gemischt, viel Text |
| Farben | Weiß auf Orange 2,1 : 1, oranger Text 3,1 – 3,4 : 1 (gut lesbar ab 4,5 : 1) | „Los“ und gewählte Knöpfe sind bei Sonne schlecht lesbar; Orange heißt zugleich „drück mich“, „gewählt“ und „neu“ |
| Schrift | Unterzeilen ab 12 Pixel | Am Notenständer aus Armlänge zu klein |

## Grundsätze

1. **Noten zuerst.** Auf der Übe-Seite gehört der Platz den Noten.
2. **Eine Hauptsache je Seite.** Nur sie ist orange.
3. **Vorschlagen statt suchen.** Alles andere bleibt frei wählbar.
4. **Selten Gebrauchtes hinter einen Knopf**, aber nie weiter als einmal tippen.
5. **Kurze Texte**, Schrift ab 15 Pixel, Tippflächen ab 48 Pixel, Kontrast ab 4,5 : 1.

## Aufbau: vier Bereiche in einer Leiste unten

- **Heute:** Wochenziel, „Dein Plan für heute“ (Aufwärmen, eine Übung der Stufe, ein Lied) mit einem Knopf „Weiter“, darunter Schnellzugriffe (Stimmen, Noten-Blitz, Gehör), markierte Stücke und höchstens ein Hinweis (Feuerwerk, Reise, Album).
- **Lernpfad:** Weg mit Stationen. Die aktuelle Stufe ist aufgeklappt: Übungen, Stücke, Erklärung, was bis zur nächsten Stufe fehlt.
- **Lieder:** kompakte Liste mit Filtern (Für dich, Alle, Weihnachten, Klassiker, Volkslieder, Notenfink, Meine).
- **Mein Fink:** Album, Federfarben, Feuerwerk, Reise, Sterne.

Oben rechts: Instrument/Profil wechseln und Einstellungen. Die Leiste verschwindet auf der Übe-Seite.

## Übe-Seite

- Eine Leiste: Zurück, Titel mit gewählter Art („Allein, Stimme A“), Los, Tempo, Vorspielen, Einstellen. Im Entwurf beginnt das Notenblatt bei 158 Pixeln (hoch) und 92 (quer); sechs statt 31 Schaltflächen.
- **Einstellen** öffnet ein Blatt (hoch von unten, quer von rechts, die Noten bleiben daneben sichtbar): Wie spielst du? · Welche Stimme? · Hilfen · Mehr. Hier liegen alle heutigen Schalter, es fällt keiner weg.
- **Beim Spielen** bleiben nur Stopp, Zählleiste und Noten. Passt zu Regel 2 (keine Ablenkung).
- Nichts Wichtiges verstecken: Ist etwas eingeschaltet, das die Bewertung ändert (Warte-Modus, Tippen, Kopfhörer, mit der App), steht es in der Titelzeile.

## So entsteht „Dein Plan für heute“

Rechnung aus vorhandenen Daten, kein neues Speicherfeld:

1. Aufwärmen, wenn heute noch nicht gemacht (nicht bei Gitarre und Schlagzeug).
2. „Vom Blatt“ der höchsten freien Stufe; gibt es Problem-Töne, an jedem zweiten Tag deren Übung.
3. Ein Lied: zuerst markierte Stücke, dann das zuletzt geübte ohne drei Sterne, dann ein neues der aktuellen Stufe.

Erledigtes bekommt einen Haken. Alles geschafft: Der Fink freut sich, kein Druck zu mehr.

## Instrumente mit eigenem Weg

- **Gitarre:** Im Lernpfad zwei Wege zum Umschalten: Melodie und Begleiten. Lieder mit Filter „Begleiten“.
- **Schlagzeug:** Heute und Lernpfad wie oben, „Lieder“ heißt „Stücke“ und zeigt die Trommel-Stücke.
- **Jagdhorn:** Filter „Jagdsignale“ statt der Liedgruppen.
- **Cello, Posaune, Euphonium, Gesang, Blockflöte:** gleicher Aufbau, nur die eigenen Listen.

## Aussehen

- Fink, Cremeton und runde Formen bleiben, ebenso die drei Aussehen (verspielt, jugendlich, schlicht) und das weiße Notenblatt.
- Orange = Hauptknopf, mit dunkler Schrift. Dunkler Rahmen = gewählt. Grün = geschafft. Blau = Taktanzeige.
- Emojis nur noch sparsam; die Leiste unten bekommt eigene gezeichnete Zeichen.

## Einstellungen

Vier Gruppen statt zwölf Kästen: Zuhören und Mikrofon · Noten und Anzeige · Töne · Sicherung und Geräte. Erklärtexte auf einen Satz kürzen.

## Reihenfolge (jeder Schritt eine eigene Version)

1. **Übe-Seite** und Farben: größter Gewinn, betrifft jedes Üben.
2. **Leiste unten, Heute und Lieder.**
3. **Lernpfad als Weg, Mein Fink.**
4. **Einstellungen** und die Seiten für Gitarre und Schlagzeug.

## Risiken

- Die Kinder kennen die jetzigen Plätze. Deshalb schrittweise, mit einem Hinweis unter „Was ist neu?“.
- Alle Adressen (`#/lied/…`, `#/stufe/…`) bleiben gleich; am Speicher ändert sich nichts.
- Nach Schritt 1 am iPad prüfen, bevor es weitergeht: Lesbarkeit am Notenständer, Mitscrollen, Tipp-Fläche.

## Offen

- Vorläufig: Startseite „Heute“ für alle Aussehen gleich.
- Vorläufig: Plan mit drei Teilen, ungefähr 15 Minuten, Länge später am Wochenziel ausrichten.
