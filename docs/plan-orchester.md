# Plan: Orchester-Begleitung

**Ziel:** Bei ausgewählten Stücken ist das Kind Solist, und die App spielt ein ganzes Orchester dazu. Angezeigt wird nur die eigene Stimme.

**Entscheidungen (29.12.2026):**
- Start mit drei Stücken: Ode an die Freude, In der Halle des Bergkönigs, Te Deum.
- Großes Orchester: zu den vorhandenen Klängen kommen Streicher, Horn, Flöte, Pauken, Oboe, Fagott, Tuba, Kontrabass, Harfe und Becken.
- Vorspiel von 2 bis 4 Takten. Das Kind sieht Pausentakte, der Ball zählt mit.
- Zuerst für Trompete, Klarinette, Posaune, Euphonium und Tenorhorn.
- Das Orchester spielt die Melodie nicht mit. „Meine Stimme leise“ bleibt als Hilfe.
- Nach der Hörprobe (30.12.2026): Pauken und Becken kräftiger, dazu Trommeln und Triangel; kleiner Konzertsaal-Hall.
- Seit 0.76.0 (Nutzer-Wahl 30.12.2026) sieben weitere Stücke: Trumpet Voluntary, Tochter Zion, Paukenschlag, Piraten, Zirkusmarsch, Amazing Grace, Auld Lang Syne. Weihnachtslieder bewusst noch nicht.
- Das Te Deum ist kurz und läuft deshalb zweimal: erst kleine, dann volle Besetzung.
- Seit 0.80.0 (Nutzer-Entscheidung 30.12.2026) auch für Cello, Gitarre und Blockflöte: Das Orchester wandert in die Tonart, die das Kind liest. Keine neuen Klänge; Töne außerhalb des Klangbereichs rücken eine Oktave.
- Seit 0.107.0 (Nutzer-Wunsch 01.01.2027) alle 14 Weihnachtslieder: Die Partituren rechnet `js/orchestra-xmas.js` aus Melodie, zweiter Stimme und Akkorden. Neu sind Glöckchen und Schlittenglocken, beide selbst gerechnet.

**Bewusst später oder gar nicht:**
- Schalter für das Vorspiel, weitere Stücke, Anzeige der Orchesterstimmen

**Annahmen:**
- Mit Kabel-Kopfhörer hört die App zu und gibt Sterne, ohne spielt das Orchester über den Lautsprecher ohne Bewertung (wie „Mit der App“).
- Der Knopf „Mit Orchester“ erscheint nur bei diesen Stücken.
- Orchesterstimmen selbst geschrieben, auf Grundlage der gemeinfreien Melodien; der Nutzer hört sie gegen.
- Klänge werden nicht bei jedem Update neu geladen (eigener Zwischenspeicher).

**Schritte:**
1. Neue Klänge laden, Lizenz und Quelle eintragen
2. Orchester und Vorspiel einbauen, zuerst nur mit dem Bergkönig
3. Hörprobe durch den Nutzer
4. Ode an die Freude und Te Deum ergänzen
5. Alle fünf Instrumente testen, neue Version vorbereiten
