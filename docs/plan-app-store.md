# Plan: Notenfink im App Store

Stand 01.01.2027. Das ist ein Plan, gebaut ist davon noch nichts. Mit „offen“ markierte Punkte sind nicht nachgeprüft oder müssen entschieden werden.

## Ziel

Notenfink als App für iPad und iPhone im App Store, **einmaliger einstelliger Preis**, kein Abo, keine Werbung, kein Konto, keine laufenden Kosten durch Server.

## Zuerst klären: Hört die App im Store überhaupt zu?

Im App Store läuft eine Web-App in einem Rahmen (WKWebView, die Browser-Ansicht innerhalb einer App). Das Mikrofon geht dort grundsätzlich seit iOS 14.3. Es gibt aber Berichte von Entwicklern, bei denen es **nur Stille** lieferte, und Notenfink hatte am iPad schon ein ähnliches Problem. Ohne Zuhören ist die App nur halb so viel wert.

Deshalb ist der erste Schritt ein **kleiner Versuch**: die jetzige App ungeändert einpacken und auf einem echten iPad prüfen:

- Mikrofon: Ton kommt an, auch mit Kopfhörer, auch nach dem Wechsel in eine andere App und zurück
- Erlaubnis-Frage erscheint nur einmal
- Aufnahme, Vorspielen und Orchester laufen flüssig
- Daten bleiben nach Neustart und Update erhalten
- Datei sichern, einlesen und teilen

Bleibt das Mikrofon stumm, gibt es einen Ausweg: Das Zuhören übernimmt ein kleiner Teil in Apples eigener Sprache (Swift) und reicht die Messwerte an die App weiter. Das ist deutlich mehr Arbeit und gehört vor alle anderen Ausgaben.

## Was man dafür braucht

| Sache | Stand |
|---|---|
| Mitgliedschaft im Apple-Entwicklerprogramm | kostet jährlich, Betrag vor dem Anmelden bei Apple nachsehen (offen). Das ist der einzige feste Posten. |
| Mac mit Xcode zum Bauen und Hochladen | nicht vorhanden. Leihen, gebraucht kaufen oder einen Mac in der Cloud mieten (offen) |
| Provision | 15 % im Programm für kleine Anbieter, dafür muss man sich anmelden |
| Anbieter-Angaben | Wer in der EU etwas verkauft, muss voraussichtlich Anschrift und Kontakt zeigen (offen) |
| Gewerbe und Steuer | Verkaufen heißt Einnahmen: vorher mit Steuerberatung oder Gewerbeamt klären (offen) |

## Was sich an der App ändern muss

1. **Klänge:** Die meisten Töne in `sounds/` stehen unter CC BY 3.0. Ob diese Lizenz mit dem Kopierschutz des App Store zusammenpasst, ist umstritten. Das Original (Fluid R3 von Frank Wen) steht unter der MIT-Lizenz, die damit kein Problem hat. Sicherer Weg: alle Töne einmal aus dem Original neu erzeugen und `sounds/LIZENZ.txt` anpassen. Großer Download, vorher fragen.
2. **Lizenzen in der App zeigen:** eine Seite mit abcjs und den Klängen.
3. **Eltern-Sperre** (eine Aufgabe, die kleine Kinder nicht lösen) vor allem, was aus der App hinausführt: Teilen, Datei speichern, QR-Code. Links ins Internet gibt es in der App sonst keine.
4. **Update:** Der Service Worker entfällt in der Store-Fassung, Updates kommen über den Store. „Was ist neu?“ bleibt.
5. **Umzug der Kinder:** Die Store-App hat einen eigenen Speicher. Fortschritt aus der Web-App kommt über „Sicherung“ hinüber. Das gehört als Erklärung auf die Begrüßungsseite, sonst glaubt ein Kind, seine Sterne seien weg.
6. **Aufnahme-Anzeige:** Beim Aufnehmen muss sichtbar sein, dass aufgenommen wird, und beim ersten Mal muss die App fragen.
7. **Bilder:** App-Symbol in 1024 × 1024 (`tools/make-icons.py` erweitern).
8. **Ohne „(Test)“:** Instrumente, die noch niemand mit dem echten Instrument geprüft hat, sollten nicht verkauft werden. Entweder geprüft oder in der ersten Store-Fassung ausgeblendet.

Der Ordner mit der Web-App bleibt, wie er ist: kein Build-Schritt. Der Rahmen bekommt ein eigenes Repository und holt sich eine fertige Version.

## Kategorie: „Kinder“ oder „Musik/Bildung“?

- **Kinder-Kategorie:** passt am besten, Apple prüft strenger (Eltern-Sperre, keine Auswertung durch Dritte, Datenschutzerklärung). Notenfink erfüllt das Meiste schon, weil nichts gesendet wird.
- **Bildung oder Musik:** weniger Auflagen. Dann darf aber „für Kinder“ nicht im Namen oder in der Beschreibung stehen.

Empfehlung: Kinder-Kategorie. Genau das ist die App, und der Verzicht auf Datensammlung ist ihr bestes Argument.

Apple lehnt Apps ab, die nur eine verpackte Webseite sind. Dagegen spricht bei Notenfink: läuft komplett ohne Internet, hört zu, bewertet, nimmt auf und hat eigene Inhalte. Das gehört in die Nachricht an die Prüfer.

## Preis

Einmalig, einstellig, alles enthalten. Zwei Wege:

- **Bezahl-App:** ehrlich und einfach, aber niemand kann vorher ausprobieren.
- **Kostenlos laden, einmal freischalten:** Familien testen erst, ob ihr Instrument erkannt wird. Der Kauf braucht die Eltern-Sperre und eine Anbindung an Apples Kauf-Funktion.

Empfehlung: **kostenlos laden, einmal freischalten.** Frei sind die ersten Stufen und ein paar Lieder je Instrument. Ob das Mikrofon im eigenen Wohnzimmer funktioniert, muss man vor dem Bezahlen sehen können. Familienfreigabe einschalten. Die Web-App: offen, ob sie danach kostenlos bleibt.

## Datenschutztext (Entwurf)

> **Datenschutz bei Notenfink**
>
> Notenfink sammelt keine Daten. Es gibt kein Konto, keine Werbung und keine Auswertung durch uns oder andere.
>
> **Mikrofon:** Die App hört beim Üben zu, um Töne und Rhythmus zu erkennen. Das geschieht nur auf deinem Gerät. Nichts davon wird übertragen.
>
> **Aufnahmen:** Ist die Aufnahme eingeschaltet, speichert die App je Lied den letzten und den besten Durchgang auf dem Gerät. In den Einstellungen kann man das abschalten.
>
> **Gespeichert auf dem Gerät:** der eingegebene Name oder Spitzname, Instrument, Fortschritt, Sterne, eigene Stücke und Einstellungen. Diese Daten verlassen das Gerät nur, wenn jemand selbst eine Sicherung speichert oder etwas teilt.
>
> **Löschen:** Mit der App werden alle Daten gelöscht.
>
> Verantwortlich: *(Name, Anschrift und E-Mail vor der Veröffentlichung eintragen, nicht in dieses Repository)*

Vor der Veröffentlichung fachlich prüfen lassen. Liegt die Web-App bei GitHub Pages, speichert GitHub beim Aufruf technische Daten wie die IP-Adresse. Das betrifft die Store-App nicht, muss bei der Web-App aber dazugeschrieben werden.

## Text für den Store (Entwurf)

**Name:** Notenfink
**Untertitel:** Instrument üben mit Spaß

> Der kleine Fink hört dir beim Üben zu. Jede Note wird grün, wenn sie stimmt.
>
> • Noten mit einem Cursor, der im Takt mitläuft
> • Lernpfad vom ersten Ton an: jede Stufe bringt genau eine neue Sache
> • Lieder zum Mitspielen, auch zu zweit und mit Orchester
> • Gehör, Rhythmus, Musikzeichen und Dirigieren
> • Blechbläser, Holzbläser, Cello, Gitarre, Schlagzeug und Gesang
>
> Läuft ohne Internet. Keine Werbung, kein Abo, keine Datensammlung.

**Bilder** (iPad quer und hoch, iPhone): Üben mit grünen Noten, Lernpfad-Landschaft, Lieder, „Mein Instrument“, Fink-Album, Orchester. Nur erfundene Namen zeigen.

## Test mit anderen Familien

1. Musikverein: je Instrument mindestens ein Kind oder eine Lehrkraft, 15 Minuten, mit dem echten Instrument.
2. Beobachten statt erklären: Gerät hinlegen und schauen, wo das Kind hängen bleibt.
3. Fragen: Hat es richtig zugehört? Was war verwirrend? Würdest du morgen wieder üben?
4. „Messdaten speichern“ nach einem Lied, damit sich falsche Bewertungen nachrechnen lassen.
5. Danach über TestFlight (Apples Vorab-Verteilung) fünf bis zehn Familien für zwei Wochen.

Keine Namen, Aufnahmen oder Messdaten der Kinder in dieses Repository.

## Reihenfolge

1. Instrumente mit dem Musikverein prüfen, Fehler beheben
2. Versuch mit der eingepackten App: Hört sie am iPad zu?
3. Klänge aus dem MIT-Original neu erzeugen, Lizenz-Seite
4. Eltern-Sperre, Umzugs-Erklärung, Aufnahme-Anzeige, Symbol
5. Datenschutztext prüfen lassen, Gewerbe klären, bei Apple anmelden
6. TestFlight mit Familien
7. Einreichen

**Später:** Google Play. Auch dort gelten eigene Familien-Regeln, und reine Webseiten-Hüllen sind nicht erwünscht.

## Quellen

- Apple, App Review Guidelines: <https://developer.apple.com/app-store/review/guidelines/>
- Apple, Eltern-Sperre: <https://developer.apple.com/app-store/parental-gates/>
- Apple, Programm für kleine Anbieter: <https://developer.apple.com/app-store/small-business-program/>
- Stilles Mikrofon in einer eingepackten App: <https://dev.to/felix_zeller_6f3c43a7513f/how-we-solved-ios-audio-analysis-for-breathwork-biofeedback-5lo>
- Google Play, Familien-Regeln: <https://support.google.com/googleplay/android-developer/answer/9893335>
