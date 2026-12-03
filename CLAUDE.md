# CLAUDE.md – Übergabe für Claude Code

Dieses Dokument fasst alles zusammen, was beim Entwickeln von **Notenfink** wichtig ist.
Es entstand am 02.12.2026 aus einem Brainstorming auf claude.ai.
**Persönliches** (Namen, Familie, Pfade, Links, Git-Identität) steht in **`CLAUDE.local.md`** – git-ignoriert, nur auf dem PC des Nutzers.

## Nutzer (kurz)

- Kommuniziert auf **Deutsch**, oft per Sprache. Tippfehler und Wortverwechsler kommen vor – im Zweifel nachfragen.
- **Git-Einsteiger:** Befehle Schritt für Schritt erklären, einen Befehl pro Zeile, auf Leerzeichen hinweisen (z. B. `cd ~`, `git push --tags`).
- Mag den Interview-Stil: lieber eine Frage nach der anderen als lange Fragelisten.
- Musik-Fachbegriffe kurz erklären.
- Windows-PC (Git Bash); die App läuft auf dem **iPad** als Web-App vom Home-Bildschirm, das iPad steht am Notenständer.

## Worum es geht

Übe-App für Kinder, zuerst für die **Trompete** (in B gestimmt). Sie zeigt Noten mit einem Cursor, der im Takt mitläuft, hört über das Mikrofon zu und markiert jede Note grün (richtig) oder rot (falsch).
Leitbild: Kinder zu kleinen Musikern ausbilden – Instrument üben, Noten verstehen, Rhythmus und Gehör schulen.
Maskottchen: ein kleiner Fink, der Töne vorsingt und **nur zwischen den Übungen** zwitschert.

## Projekt-Infrastruktur

- GitHub: `https://github.com/pgfp4bthk8-maker/notenfink` (**öffentlich**, nötig für kostenloses GitHub Pages; angelegt am 02.12.2026).
- Live-App: `https://pgfp4bthk8-maker.github.io/notenfink/` (GitHub Pages, Branch `main`, Ordner `/`).
- Anmeldung bei GitHub über den Git Credential Manager (bereits eingerichtet).
- Commits nur über die GitHub-noreply-Adresse (lokale Git-Einstellung dieses Projekts).
- Versionen werden mit Git-Tags markiert (`v0.0.1` … ). Commit, Tag und Push nur, wenn der Nutzer es sagt.
- Schwesterprojekt **SoulTape Stage** (Band-App des Nutzers, gleiche Arbeitsweise). Bausteine von dort werden kopiert und angepasst, nicht gemeinsam verknüpft. Ablageort in `CLAUDE.local.md`.

## Harte Regeln

1. **Keine geschützten Noten im Repository.** Das Repo ist öffentlich. Erlaubt sind nur selbst geschriebene Übungen und gemeinfreie Melodien (alte Volks- und Weihnachtslieder), von Claude Code selbst im ABC-Format geschrieben – nur die Melodie, nie Sätze oder Arrangements aus Büchern. Nicht erlaubt: Stücke aus Lehrwerken (z. B. Bläserklassen-Hefte), neuere Lieder, importierte oder abgetippte Noten. Solche Noten gibt der Nutzer in der App ein, sie bleiben auf dem Gerät.
2. **Still während des Spielens.** Keine Töne, Klicks oder Zwitschern, solange das Kind spielt – das stört das Kind und das Mikrofon hört es mit. Den Takt gibt der mitlaufende Cursor vor, die Rückmeldung ist nur sichtbar. Keine Pop-ups oder Dialoge während einer Übung.
3. **Fortschritt der Kinder darf nie verloren gehen.** Unlesbare Daten nie überschreiben, Rettungskopie behalten, Schutz bei mehreren offenen Fenstern (Prinzipien aus SoulTape). Speicher ist **IndexedDB** (Aufnahmen sprengen die ca. 5 MB von `localStorage`); die App bittet den Browser, die Daten dauerhaft zu behalten.
4. **Alte Sicherungen müssen immer einspielbar bleiben.** Neue Felder nur ergänzen und so auslesen, dass sie fehlen dürfen. Bei grundlegenden Änderungen eine Datenversion hochzählen und einen Umwandlungsschritt für ältere Stände einbauen.
5. **Kein Build-Schritt.** Reines HTML/CSS/JavaScript mit ES-Modulen, keine Frameworks, keine CDN-Abhängigkeiten. Fremde Bibliotheken (z. B. abcjs) und Klänge werden lokal mitgeliefert, damit die App offline läuft.
6. **Keine privaten Daten im Repository:** keine Namen (auch nicht der Kinder), Mail-Adressen, Konten, lokalen Pfade, Fotos, Aufnahmen, Sicherungsdateien oder Doc-Links in Code, Kommentaren, `CLAUDE.md`, `README.md`, `CHANGELOG.md` oder Commit-Nachrichten. Solches gehört in `CLAUDE.local.md`. Profilnamen gibt es nur auf dem Gerät. Vor jedem Commit den Diff darauf prüfen.
7. **Bei jeder neuen Version:** Versionsnummer hochzählen (sobald es sie gibt: `APP_VERSION` und `CACHE` im Service Worker), neue Dateien in die Dateiliste des Service Workers eintragen, `CHANGELOG.md` ergänzen (deutsch, für Nutzer verständlich), Git-Tag `vX.Y.Z` setzen.

## Fachliche Eckpunkte

- **Transposition:** Die Trompete ist in B gestimmt, notierte Töne klingen einen Ganzton tiefer. Erkannte (klingende) Töne werden vor dem Vergleich umgerechnet. Pro Instrument wird hinterlegt, wie es transponiert (Trompete/Klarinette in B, Altsaxofon in Es, Horn in F, Flöte/Gesang in C) und welchen Tonumfang es hat.
- **Kammerton** 440 oder 442 Hz einstellbar, **eine** Einstellung pro Profil – sie gilt für Stimmgerät und Bewertung.
- **Bewertung** mit drei Toleranzen, die mit dem Niveau wachsen (Stufen locker / normal / streng): Einsatz (zu früh/spät), Notenlänge und Pausen, Tonhöhe.
- **Verzögerung des Mikrofons** einmal einmessen, sonst wirkt jeder Einsatz zu spät.
- **Klavier-Akkorde** über den Noten ein-/ausschaltbar, in **notierter** Tonart wie die Trompetennoten (seit 0.7.1, Wunsch des Nutzers: klingende Akkorde über B-Noten verwirren beim Mitlesen). Der Klavierspieler stellt am Instrument „Transpose −2“ ein; Hinweis in der App (`pianoTransposeText()`). Spielt das Klavier mit, ist die Bewertung aus oder sehr locker.
- **Profile** von Anfang an im Datenmodell, mit eindeutiger Kennung (für späteren Abgleich zwischen Geräten). Pro Profil: Instrument, Tonumfang, Niveau, Toleranzen, Kammerton, Aussehen (verspielt / jugendlich / schlicht), Sterne, Wochenauswertung.
- **Notenblatt** in jedem Aussehen klar lesbar: schwarze Noten auf hellem Grund, nur die Rückmeldung farbig.
- **Aufnahmen:** nur die letzten je Übung, auf dem Gerät, in der Sicherung abwählbar.

## Geplante Technik

- **Notenanzeige: abcjs** (am 02.12.2026 mit dem Nutzer entschieden). Zeichnet Noten aus ABC-Text, Cursor und Vorspielen sind eingebaut. Übungen und Lieder werden als ABC-Text geschrieben bzw. erzeugt. Spätere MusicXML-Importe werden beim Einlesen in ABC umgewandelt (OpenSheetMusicDisplay wurde damit verworfen). abcjs wird lokal mitgeliefert (Ordner `lib/`), nie über ein CDN geladen: **abcjs 6.7.3** (MIT-Lizenz, Lizenztext liegt daneben), Dateien `abcjs-basic-min.js` und `abcjs-audio.css`, am 02.12.2026 von unpkg.com geladen, Prüfsummen gegen npm geprüft. Beim Aktualisieren genauso vorgehen und den Nutzer vorher fragen. Für das Vorspielen würde abcjs Klänge aus dem Internet laden – deshalb liegt der Trompetenklang lokal in `sounds/` (seit 0.4.0).
- **Tonerkennung:** Mikrofon über Web Audio, Tonhöhen-Erkenner im Browser, Abgleich mit Note und Zeitpunkt.
- **Aus SoulTape Stage übernehmen** (kopieren und anpassen): Sicherung mit Ampel und Rückweg, Speicherschutz (auf IndexedDB umbauen), Datenversion mit Umwandlung, Service Worker mit stillem Update, Rechenkern des visuellen Metronoms, Transponieren, Wake Lock, Geräte-Erkennung; Profil und Einweisung als Vorlage.

## Architektur

| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg; lädt `lib/abcjs-basic-min.js` als normales Script (setzt `window.ABCJS`), danach `js/app.js` als Modul |
| `css/app.css` | Aussehen „verspielt“ als Standard; alle Farben als CSS-Variablen (`--card`, `--line`, `--soft`, `--well`, `--star` …), „jugendlich“ (dunkel) und „schlicht“ überschreiben nur die Variablen über `body[data-look=…]` (seit 0.10.0). Neue Regeln deshalb nie mit festen Farben schreiben, außer fürs Notenblatt (`.sheet` immer `#fff` / `#2b2b2b`) und die Klaviatur |
| `js/app.js` | `APP_VERSION`, Hash-Router (`#/` Liederliste mit Übungen der aktuellen Stufe, `#/lied/<id>` Üben – auch erzeugte Übungen `ue-<stufe>-<art>` über `songFor()`, Seed je Sitzung in `seedOf`, „🎲 Neue Noten“ –, `#/stufe/<n>` Lernpfad-Seite (Erklärung, Beispiel zum Anhören, Übungen, alle Stufen; Öffnen einer freigeschalteten Stufe = an ihr üben), `#/profile` inkl. Lernstufe als Startwert, `#/stueck/neu` + `#/stueck/<id>` (eigenes Stück abtippen, js/editor.js; üben unter `#/lied/st-<id>`), `#/einstellungen`; alles hinter `?` im Hash sind Zusätze wie `?sim`), Tempo-Regler (40–100 %, Schritt 5, Start 60 %, nur im Speicher der Sitzung), Mikrofon-Lebensdauer (`getListener()` beim ersten „Los“ = Fingertipp, `closeListener()` bei jedem Ansichtswechsel und wenn die App in den Hintergrund geht), Mikrofon-Anzeige, Ergebnis-Fenster, Einstellungen inkl. Einmessen und Mikrofon-Test, Wake Lock, Service-Worker-Anmeldung (stilles Neuladen nur auf `#/` in den ersten 30 s) |
| `js/player.js` | `createPlayer(el, song, hooks)`: zeichnet mit `ABCJS.renderAbc` (`responsive: 'resize'`, `staffwidth` 560 → große Noten), `visual.setUpAudio()` nur für `midiPitches` (spielt nichts). Cursor = `rect.nf-cursor` hinter den Noten. **Tempo:** `song.qpm` zählt Viertel, abcjs' Option `qpm` zählt aber Schläge der Taktart (6/8 punktierte Viertel, 2/2 Halbe) → `bpm = qpm × Prozent / beats.len` (Fehler bis 0.1.0). Stiller Vorzähler (ein Takt, `meterBeats()`), Auftakt (`pickupQuarters()`) beginnt im Vorzähl-Takt; Zeitplan an `t0` ausgerichtet. `start(percent, listen)` mit `listen = { listener, level, latencyMs, simErrors }`: sammelt Messpunkte, bewertet jede Note kurz nach ihrem Ende (`evaluateDue`), färbt `.nf-ok`/`.nf-bad`, misst das Raumgeräusch in den ersten Vorzähl-Schlägen. Hooks `onGrid({ t0, beatMs, count, countIn } | null)` (Taktraster: Schlag n bei `t0 + n × beatMs`, Eins von Takt 1 bei n = count; null = Metronom aus), `onState('play'|'stop'|'done')`, `onResult({ total, ok, reasons })`. Die Musik startet per `setTimeout` mit Nachfassen genau zu `musicAt` |
| Vorspielen (`js/player.js`, seit 0.4.0) | `startDemo(percent)`: `ABCJS.synth.CreateSynth` mit eigenem `AudioContext` (nach Fingertipp), `millisecondsPerMeasure = beatMs × count`, Optionen `SYNTH_OPTIONS` (`soundFontUrl: './sounds/'`, `soundFontVolumeMultiplier: 3` wie abcjs' Standard für Fluid R3, `program: 56` Trompete, `chordsOff`) + `midiTranspose` = Instrument (−2). Erst `prime()` (Zustand `'loading'`), dann normal einzählen; `demo.start()` zusammen mit `timer.start()` zu `musicAt`. Kein Zuhören, keine Färbung, am Ende `onState('stop', 'demo')` statt „Geschafft“. `onState(s, mode)` mit `mode` `'play'`/`'demo'`. `destroy()` schließt den AudioContext beim Ansichtswechsel. Geprüft: Klänge kommen nur vom eigenen Server; Puffer durch `yin()` geschickt → notiert c' e' g' c'' richtig (klingend 233/294/349/467 Hz) |
| `sounds/trumpet-mp3/` | 28 MP3 (Fluid R3 GM Trompete, klingend E3–G5 = MIDI 52–79, Namen wie abcjs: `C4`, `Db4` …), CC BY 3.0, Quelle und Namensnennung in `sounds/LIZENZ.txt`. Fluid R3 ist auch abcjs' Standard-Klangsatz. Werden in `sw.js` per Schleife in `FILES` eingetragen. Mehr Tonumfang → weitere Töne laden (Nutzer vorher fragen) und die Schleife anpassen |
| `js/store.js` (seit 0.5.0) | IndexedDB `notenfink`, Store `daten`, Schlüssel `stand` / `vorher` / `unlesbar`. `SCHEMA` 1 + `migrate()`. Jede Änderung über `mutate(fn)` = lesen–ändern–schreiben in einer Transaktion (mehrere Fenster sicher). Beschädigt/neuere Version → nichts schreiben (`storageProblem()`), `rescueText()`, `startOver()`. Eigene Stücke seit 0.9.0 in `pieces` (darf fehlen → `[]`; `addPiece`, `updatePiece`, `deletePiece` löscht auch die Sterne; Fingerabdruck der Sicherung zählt `pieces` nur mit, wenn es welche gibt). Profile (`level`, `a4` je Profil; Lernpfad seit 0.8.0: `stage`, `unlocked` – dürfen fehlen, dann 1; `currentStage()`, `unlockedStage()`, `stageProgress()`, `checkUnlock()` = 3× `ue-<höchste Stufe>-blatt` mit ≥ 75 % aus dem Übe-Verlauf), `recordPlay()`, Sterne `starsFor()` (50/75/90 %, 3. Stern nur bei 100 % Tempo – Nutzer-Entscheidung 02.12.2026), `streak()`, `weekSummary()`, Sicherung mit Ampel (`notenfink-sicherung` in localStorage), `importBackup()` legt vorher `vorher` an. Getestet 02.12.2026 auf 127.0.0.1: Rundweg, Rückweg, 2 gleichzeitige Änderungen, beschädigte Daten |
| `js/pieces.js` (seit 0.9.0) | Eigene Stücke (vom Nutzer abgetippt, nur auf dem Gerät). Modell `{ title, meter, key, qpm, pickup, notes: [{ m (notiert, MIDI; null = Pause), d (Sechzehntel), tie?, sp?, ch? }] }`, `normalizePiece()` (alles darf fehlen), `PIECE_KEYS` (C F B Es G D A, a d e Moll), `spell()` (Buchstabe + Vorzeichen je Tonart; schwarze Tasten: b-Tonarten ♭ außer fis, sonst ♯ außer es/b; `sp` überschreibt), `pieceAbc()` → `{ abc, map, bars, open }`: Taktstriche automatisch (erster Takt = Auftakt), Noten über den Taktstrich mit Haltebogen, Vorzeichen je Takt nachgeführt (übergebundene im neuen Takt erneut), Balken je Viertel (6/8: je punktierte Viertel), `map` = Zeichenbereich je Note (abcjs zählt den Leerraum davor mit → Klick-Zuordnung „erste Note mit Anfang ≥ startChar“). Triolen seit 0.11.0: Note mit `tri: true`, `d` = geschriebene Länge (1, 2, 4, 8), klingt 2/3; `tripletGroups()` fasst Folgen zusammen, bis die geschriebenen Längen 3, 6 oder 12 ergeben, ABC `(3:2:n`; Positionen intern in 48teln; Triolen werden nie über den Taktstrich geteilt (`long` = zu lange Takte, `loose` = unvollständige Triole mitten im Stück). Geprüft: Achtel-, Viertel-, Viertel+Achtel-, 16tel-Triolen, Simulation 17/17. Taktstriche vom Nutzer seit 0.12.0: Eintrag `{ bar: true }` in `notes` (`isBar()`; ältere Versionen filtern ihn weg). Gibt es einen, prüft `barSegments()` jeden Abschnitt: erster = Auftakt bzw. ganzer Takt, mittlere = Vielfaches eines Takts (dann fehlten nur Striche → automatisch geteilt), geschlossener letzter darf kürzer sein, offener (wird getippt) immer ok. Falsche Abschnitte werden ungeteilt als ein Takt gezeichnet; Rückgabe zusätzlich `manual`, `bad` = `[{ label, text, notes }]` (Meldung in Vierteln, 6/8 in Achteln, Brüche ½ ⅓ …). Alle Nutzer von `notes` müssen `isBar()` beachten. `pieceSong()` → Lied-Objekt `st-<id>` mit `own`, `empty` |
| `js/editor.js` (seit 0.9.0) | `viewEditor(root, id)` → Aufräum-Funktion. Klaviatur notiert f–c''' (`KEY_RANGE`, `pointerdown`), Längen-Knöpfe, Punkt, Pause, Bogen, ♯/♭, Akkord (`prompt`, Eingabe in eingestellter Schreibweise → `chordFromInput()` in chords.js), Einfügen, Löschen, Zurück (Verlauf), „Taktstrich |“ (seit 0.12.0: nur hinter einer Note, nie doppelt; falsche Takte → Noten `.nf-barerr` rot + Meldungen; Taktstriche antippbar über `selectTypes: ['note', 'bar']`, ausgewählter Strich: Tasten fügen davor ein; Längen/Bogen/Akkord wirken nie auf Striche). Auswahl per Klick in der Vorschau (`clickListener`), markiert mit `.nf-sel`. Speichert 0,5 s nach jeder Änderung über `mutate` und sofort beim Verlassen (`visibilitychange`, `pagehide`, Aufräumen). Löschen nur nach Rückfrage. Geprüft 03.12.2026 in iPad-Größe: Eingabe, Auswahl, Einfügen, Akkord, Auftakt, Speichern nach Neuladen, Simulation 18/18 |
| `js/exercises.js` (seit 0.8.0) | Lernpfad + erzeugte Übungen. `STAGES` (16 Stufen, je eine neue Sache: `range` als Stufen-Index 0 = c', `keys`, `meters`; `explain`, `example`), `stageConfig(n)` (bekannt + `focus` = neu), `TYPES` (`blatt`, `rhythmus`, `tonleiter`, `ton`), `CELLS` (Rhythmus-Bausteine je Schlag, `st` = ab Stufe), `makeExercise(id, seed)` → Lied-Objekt mit `exercise: { stage, type, tip }` (Id `ue-<stufe>-<art>`, gleicher Seed = gleiche Noten, L:1/16, Takte über einen Schreiber mit Haltebögen). Vom Blatt/Rhythmus: 7 gewürfelte Takte + Schlusston, das Neue der Stufe kommt mehrfach vor (sonst neu würfeln). Tonleiter: Oktave oder ganzer Tonumfang, ab Stufe 3 mit Dreiklang. Lange Töne & Bindungen: K:C mit eigenen Vorzeichen, Griffe als Beschriftung (`GRIFF`), Lippenbindungen nur zwischen Naturtönen mit gleichem Standardgriff (`HARMONICS`). `stageExample(n)` für die Erklär-Seite. Geprüft 03.12.2026: 16 × 4 × 25 Übungen fehlerfrei geparst, alle Takte voll; Simulation fehlerfrei (Blatt 34/34, Sechzehntel 64/64, Bindungen 18/18) |
| `js/chords.js` (seit 0.7.0) | Klavier-Akkorde. Kern aus SoulTape `js/chordpro.js` (`parseChord`, `formatChord`, `prefersFlats`), gekürzt. `abcKey(abc)` (Tonart aus `K:`), `chordsForDisplay(abc, { show, steps, notation })`: schreibt ABC-Akkordsymbole um (`steps` transponiert – die App übergibt seit 0.7.1 `0`, also notiert; Schreibweise `de` B/H oder `en`), `show: false` entfernt sie; Beschriftungen (`"^…"`, `"_…"` usw.) bleiben. Der Player bekommt das angezeigte ABC als `opts.abc`; `setUpAudio({ chordsOff: true })`, damit Akkorde nie in die Bewertung rutschen (geprüft: gleiche Notenzahl, 48/48 und 46/46 mit Akkorden). Akkordschrift über `format.gchordfont`. Einstellungen `chords` (Standard aus) und `notation` (Standard `de`, wie SoulTape) gehören zum Gerät |
| `js/metronome.js` | Einzählen + visuelles Metronom (seit 0.3.0, Wunsch des Nutzers: Kind hält das Tempo schwer). `beatAt(t, t0, beatMs, count)` (reine Rechnung, Prinzip aus SoulTape: Position in jedem Bild aus der Uhrzeit), `startMetro(el, grid, { keepRunning })` → `stop()`. Ball springt im Bogen von Zahl zu Zahl und landet auf dem Schlag (Sprung zurück zur Eins höher); Zahl leuchtet in den ersten 28 % des Schlags. Leiste `#metro` ist `position: sticky` über den Noten; Bogenhöhe (26 px × 1,25) muss in `padding-top` der Leiste passen. Gemessen: Schläge auf 8–17 ms genau (ein Bild), Cursor von abcjs bis ≈ 40 ms später |
| `js/pitch.js` | `yin(buf, sampleRate)` → `{ hz, clarity }` (YIN, Schwelle 0,15, 100–1400 Hz), `rms()`, `midiFromHz(hz, a4)`, `hzFromMidi()`, `noteName(midi)` (Helmholtz: c', b = B, h = H) |
| `js/listen.js` | `createListener({ sim, a4, transpose })`: Mikrofon ohne Echo-Unterdrückung/automatische Lautstärke → `AnalyserNode` (fftSize 2048), Messung je `requestAnimationFrame` → Frames `{ t, rms, hz, midi }` (midi = **notiert**, nach Transposition). Nie an die Lautsprecher angeschlossen. `onFrame(fn)`, `setA4()`, `setNoiseFloor()` (Schwelle = 3 × Raumgeräusch, 0,006–0,05), `close()` stoppt die Mikrofon-Spuren. `sim`: trompetenähnlicher Ton (Obertöne) nur in den Analyser, `play([{ at, dur, midi }])`, `cancel()` |
| `js/judge.js` | `LEVELS` (locker 50 Cent / 220 ms / 50 %, normal 35 / 140 / 65 %, streng 25 / 90 / 80 %), `buildTargets(noteTimings, opts)` (Haltebögen zu einer Note zusammengefasst, Pausen mit `midi: null`), `judgeNote(target, frames, level)` → `{ ok, reason }`: Einsatz = erster Zeitpunkt im Fenster ± `onsetMs` mit zwei passenden Messpunkten; Länge = Anteil passender Messpunkte ab Einsatz über 85 % der Notenlänge (unter 300 ms Notenlänge weniger verlangt, mind. halb – das Messfenster verwischt); Pause = Anteil Stille in der Pausenmitte. `REASON_TEXT` |
| `js/settings.js` | Geräte-Einstellungen in `localStorage` (Schlüssel `notenfink-geraet`: `listen`, `metro`, `latencyMs`, `calibrated`, `profileId`; `level`/`a4` nur noch Startwert fürs erste Profil), robust gelesen mit Standardwerten. `INSTRUMENTS` (Trompete in B: `transpose: -2`) |
| `js/songs.js` | `SONGS` (id, title, group, qpm = Zieltempo in Vierteln/min, key, signs, range, source, check, abc), `GROUPS`, `songById()`, `meterBeats()` |
| `js/finch.js` | `finchSvg(size, mood)` – der Fink als SVG (`'normal'`, `'happy'`) |
| `sw.js` | Service Worker (aus SoulTape): Cache-first, stilles Update, `CACHE` = `notenfink-v<Version>`, Dateiliste `FILES` |
| `tools/server.js` | Testserver (Node 6), Port 8000 |
| `tools/make-icons.py` | erzeugt `icons/*.png` mit Pillow aus denselben Formen wie `finch.js` |

## Lieder (`js/songs.js`)

- ABC in **notierter** Tonhöhe für die B-Trompete (so wie im Heft), einfache Tonarten, Umfang g bis d''. Zieltempo `qpm` immer in Vierteln pro Minute (6/8: punktierte Viertel × 1,5).
- Quelle der Melodien: Notenquelltexte der deutschen Wikipedia-Artikel (am 02.12.2026 gelesen), von Claude Code selbst in ABC übertragen und transponiert; Stille Nacht in der verbreiteten Fassung. „O du fröhliche“: Wikipedia notiert „Welt ging verloren“ relativ eine Oktave zu hoch – übernommen ist die übliche Lage (Umfang eine Oktave).
- `check: true` = noch nicht von einem Menschen gegengehört. Nach dem Gegenhören auf `false` setzen.
- Akkorde (seit 0.7.0) stehen als ABC-Akkordsymbole in **notierter** Tonart im Lied. Einfache Begleitakkorde (I–IV–V, wenige Nebenstufen), von Claude Code geschrieben, noch nicht am Klavier geprüft – der Nutzer ist Keyboarder und kann sie prüfen.
- Prüfung im Browser: Taktlängen und Tonumfang über `ABCJS.parseOnly()` nachrechnen (nur Auftakt + letzter Takt dürfen abweichen).

## Stand und Reihenfolge (am 02.12.2026 mit dem Nutzer festgelegt)

1. **Ohne Mikrofon** – erledigt in 0.1.0: Weihnachtslieder, Vorzähler, Cursor, Tempo-Regler.
2. **Zuhören** – erledigt in 0.2.0: Mikrofon, Tonerkennung, grün-rote Rückmeldung, Strenge, Kammerton, Einmessen, Mikrofon-Test. **Noch nicht mit echter Trompete am iPad geprüft** – Toleranzen und Lautstärke-Schwelle danach nachjustieren.
3. **Vorspielen** – erledigt in 0.4.0 (Nutzer wählte es am 02.12.2026 als Nächstes).
4. **Einzählen + visuelles Metronom** – erledigt in 0.3.0 (Wunsch des Nutzers).
5. **Profile, Sterne, Übe-Serie, Wochenauswertung, Sicherung** – erledigt in 0.5.0 (IndexedDB; Kammerton und Strenge gehören jetzt zum Profil).
6. **Einmessen neu, robuster gegen Hall, Messdaten** – erledigt in 0.6.0 (nach erstem Test mit Trompete, 03.12.2026). Neuer Test mit Trompete steht noch aus.
7. **Klavier-Akkorde** – erledigt in 0.7.0 (vom Nutzer gewählt, während das Kind keine Zeit zum Testen hatte); seit 0.7.1 in notierter Tonart, Klavier transponiert selbst.
8. **Übungen mit Lernpfad** – erledigt in 0.8.0 (Nutzer-Wunsch 03.12.2026: Übungen sollen das Kind weiterbringen, mit Erklärungen; Startwert im Profil, App schaltet frei, Kind wählt selbst). Stufen und Erklärungen von Claude Code, mit dem Nutzer noch abzustimmen.
9. **Eigene Stücke abtippen** – erledigt in 0.9.0. Der Nutzer wünschte zuerst Foto-Erkennung; abgelehnt, weil geschützte Noten nicht fotografiert/gescannt werden dürfen (§ 53 Abs. 4 a UrhG, nur Abschreiben) und es offline keine zuverlässige Notenerkennung gibt. Stattdessen schnelles Abtippen mit Klaviatur (Nutzer-Entscheidung 03.12.2026).
10. **Aussehen je Profil** – erledigt in 0.10.0 (`profile.look`, `LOOKS` in store.js, `applyLook()` in app.js bei jedem Ansichtswechsel, setzt auch `theme-color`; Auswahl unter Wer übt? → Profil ändern).
11. **Takte prüfen** – erledigt in 0.12.0 (Wunsch des Nutzers, nachdem eine Viertel-Triole statt einer Achtel-Triole unbemerkt blieb: die automatischen Taktstriche verdeckten den Fehler). Freiwillige Taste „Taktstrich |“, falsche Takte rot mit Erklärung.
12. **Offen:** Aufnahme; nach dem nächsten Trompeten-Test Messdaten auswerten und nachjustieren.

Einmessen (`viewSettings`, seit 0.6.0): Metronom-Ball (`startMetro` in `#cal-metro`) zählt 4 Schläge à 1200 ms ein, danach 6 kurze Töne genau mit dem Ball. Einsätze über `findOnsets()` (judge.js): erkannter Ton, der ≥ 2× lauter ist als das Leiseste der letzten 250 ms, oder nach ≥ 60 ms ohne Ton; 400 ms Sperre danach. Treffer im Fenster −250 … +500 ms um den Schlag, Median aus mind. 4, begrenzt auf 0–400 ms. **Warum so:** Erster Test am iPad (03.12.2026) ergab mit der alten Version (Aufleuchten, 750 ms) 240 ms und 5 von 6 – Reaktionszeit statt Mitspielen, und Hall im Zimmer verhinderte die Stille zwischen den Tönen. Simulation mit Hall jetzt: 6 von 6, 31 ms.

Hall im Zimmer (Rückmeldung des Nutzers 03.12.2026): Pausen gelten als still, wenn ein Messpunkt keinen Ton hat **oder** leiser als ein Drittel des lautesten Tons in den 300 ms vor der Pause ist; YIN-Klarheit ab 0,7 (vorher 0,8). Simulation `?sim=hall` (Faltungshall ≈ 1,2 s, `listen.js`) zum Prüfen.

Messdaten (seit 0.6.0): `onResult`-Ergebnis enthält `diag` (`type: 'messdaten'`, Lied, Stufe, Verzögerung, Schwelle, Tempo, `notes` [start, end, midi, ok, reason], `frames` [t, midi, rms]); Knopf „Messdaten speichern“ im Ergebnis-Fenster lädt `notenfink-messung-<lied>-<datum>.json` herunter (git-ignoriert). Damit Fehler nachrechnen: `judgeNote()` mit denselben Frames aufrufen (`prevStart` = Start der vorigen Note). So wurde der Fehler mit dem zu weiten Einsatz-Fenster gefunden: Das Fenster für zu frühe Einsätze reicht jetzt höchstens bis zur Mitte der vorigen Note zurück (`target.prevStart` aus `buildTargets`).

## Testen

- Lokal: im Projektordner `node tools/server.js` und `http://localhost:8000` öffnen. Ein Doppelklick auf `index.html` funktioniert wegen ES-Modulen nicht.
- **Node auf dem PC des Nutzers ist Version 6** (keine ES-Module). Hilfsskripte deshalb in altem JavaScript schreiben; App-Code im Browser testen.
- Für Claude Code gibt es `.claude/launch.json` (Name `notenfink`).
- Achtung Service Worker: Er liefert auch lokal zuerst aus dem Cache. Nach **jeder** Code-Änderung im Test-Browser Registrierung und Caches löschen (`navigator.serviceWorker.getRegistrations()` → `unregister()`, `caches.keys()` → `caches.delete()`), dann neu laden – sonst testet man den alten Stand.
- `TimingCallbacks.start` ist keine Prototyp-Methode; Zeitmessungen besser über einen `MutationObserver` auf `.nf-cursor` und `#count`.
- **Ohne Trompete testen:** `?sim` an den Hash hängen (`#/lied/kling-gloeckchen?sim`, `#/einstellungen?sim`). Dann spielt eine Simulation die Noten fehlerfrei in den Analyser (nicht hörbar); `?sim=fehler` baut Fehler ein (jede 5. Note einen Halbton zu hoch, jede 7. 300 ms zu spät, jede 11. fehlt). Der Browser braucht vorher einen echten Klick auf die Seite (sonst bleibt der AudioContext stumm). Stand 02.12.2026 (Verzögerung 46 ms eingemessen): alle 8 Lieder auf „streng“ fehlerfrei grün; Fehler-Modus erkennt die Fehler (Lasst uns froh: 30 von 45, „zu spät“, „zu hoch“, „nicht gehört“).
- Ein Lied dauert länger als die 45 s, die ein Skript im Test-Browser laufen darf: im Hintergrund starten (`(async () => …)()`), Ergebnis in `window` ablegen und danach abfragen.
- Tonerkennung allein prüfen: `yin()` mit künstlichem Ton (Grundton schwächer als Obertöne) – Stand: e bis g'' auf < 1 Cent, ≈ 2 ms je Messung.
- Tests, die den Speicher verändern: auf `http://127.0.0.1:8000` statt `localhost` (eigener Speicher), mit erfundenen Daten.
- Oberfläche in iPad-Größe (820 × 1180) prüfen, im Hoch- und Querformat.

## Veröffentlichen (Ablauf für den Nutzer)

```
cd ~/Projekte/notenfink
git add .
git commit -m "Kurze Beschreibung"
git tag v0.x.y
git push
git push --tags
```

Vor `git add .` prüfen, dass `CLAUDE.local.md` in `.gitignore` steht. GitHub Pages aktualisiert sich danach automatisch nach 1–2 Minuten.
