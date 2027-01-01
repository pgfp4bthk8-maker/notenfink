# Plan: Western-Gitarre

**Ziel:** Jemand möchte auf einer Western-Gitarre (Stahlsaiten) anfangen. Stand: gebaut in 0.87.0, noch nicht mit echter Gitarre geprüft.

## Entscheidungen (01.01.2027, von Claude Code, der Nutzer war unterwegs)

- Eigenes Instrument `western` neben der Konzertgitarre. Stimmung, Noten und Griffe sind gleich und werden gemeinsam genutzt (`isGuitar()`); der Unterschied hängt allein an `steel: true` (`isSteel()`).
- **Akkorde zuerst:** Begleiten steht im Tagesplan, im Lernpfad und in der Liederliste vorne, die Melodie bleibt wählbar.
- **Plektrum** in allen Erklärungen: Abschlag bei Vierteln, Wechselschlag ab den Achteln (Stufe 10), Hinweis auf drückende Saiten.
- **Klang selbst gerechnet** statt geladen: keine fremde Lizenz (Ziel App Store), 1,5 MB. Gemessen: höchstens 1,2 Cent neben dem Ton (ab G#2, darunter misst der Erkenner nicht), Lautstärke wie der Nylon-Klang.

## Bewusst später

- Kapodaster, Zupfmuster, Barré-Griffe, Bewertung der Aufschläge
- aufgenommener Stahlsaiten-Klang, falls der gerechnete nicht gefällt (vorher fragen, Lizenz prüfen)

## Am iPad mit echter Gitarre prüfen

- Stimmen aller sechs Saiten, vor allem der tiefen
- Akkord-Test: Stahlsaiten haben mehr Obertöne als die Simulation
- Anschlag mit Plektrum: werden Einsätze doppelt oder zu früh erkannt?
- langes Nachklingen beim Akkordwechsel

## Gemessen: Akkorde mit Stahlsaiten (01.01.2027)

Stahlsaiten haben stärkere Obertöne, der fünfte klingt wie die Dur-Terz. Im Akkord-Test (Simulation) kam deshalb einmal A7 statt Am, Em war unsicher. Durchgerechnet mit 16 Griffen × 60 zufälligen Lautstärken und fünf verschieden hellen Klängen: In der Bewertung zählen 98,8 bis 100 % der richtig gegriffenen Akkorde. Eine Terz in der Vorlage (`shapeTemplate`) hilft nur bei sehr hellem Klang und schadet bei dumpfem – deshalb nicht geändert. Erst mit echten Messdaten wieder anfassen.
