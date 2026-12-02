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

- GitHub: `https://github.com/pgfp4bthk8-maker/notenfink` (**noch anzulegen**, öffentlich für kostenloses GitHub Pages).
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
- **Klavier-Akkorde** über den Noten ein-/ausschaltbar, für das Klavier **klingend** angezeigt (notiert C-Dur = klingend B-Dur). Spielt das Klavier mit, ist die Bewertung aus oder sehr locker.
- **Profile** von Anfang an im Datenmodell, mit eindeutiger Kennung (für späteren Abgleich zwischen Geräten). Pro Profil: Instrument, Tonumfang, Niveau, Toleranzen, Kammerton, Aussehen (verspielt / jugendlich / schlicht), Sterne, Wochenauswertung.
- **Notenblatt** in jedem Aussehen klar lesbar: schwarze Noten auf hellem Grund, nur die Rückmeldung farbig.
- **Aufnahmen:** nur die letzten je Übung, auf dem Gerät, in der Sicherung abwählbar.

## Geplante Technik

- **Notenanzeige: abcjs** (am 02.12.2026 mit dem Nutzer entschieden). Zeichnet Noten aus ABC-Text, Cursor und Vorspielen sind eingebaut. Übungen und Lieder werden als ABC-Text geschrieben bzw. erzeugt. Spätere MusicXML-Importe werden beim Einlesen in ABC umgewandelt (OpenSheetMusicDisplay wurde damit verworfen). abcjs wird lokal mitgeliefert (Ordner `lib/`), nie über ein CDN geladen: **abcjs 6.7.3** (MIT-Lizenz, Lizenztext liegt daneben), Dateien `abcjs-basic-min.js` und `abcjs-audio.css`, am 02.12.2026 von unpkg.com geladen, Prüfsummen gegen npm geprüft. Beim Aktualisieren genauso vorgehen und den Nutzer vorher fragen. Achtung: Für das Vorspielen lädt abcjs Klänge normalerweise aus dem Internet – für den Offline-Betrieb muss der Trompetenklang lokal liegen (eigener Download, noch offen).
- **Tonerkennung:** Mikrofon über Web Audio, Tonhöhen-Erkenner im Browser, Abgleich mit Note und Zeitpunkt.
- **Aus SoulTape Stage übernehmen** (kopieren und anpassen): Sicherung mit Ampel und Rückweg, Speicherschutz (auf IndexedDB umbauen), Datenversion mit Umwandlung, Service Worker mit stillem Update, Rechenkern des visuellen Metronoms, Transponieren, Wake Lock, Geräte-Erkennung; Profil und Einweisung als Vorlage.

## Architektur

| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg; lädt `lib/abcjs-basic-min.js` als normales Script (setzt `window.ABCJS`), danach `js/app.js` als Modul |
| `css/app.css` | Aussehen „verspielt“; Farben als CSS-Variablen; Notenblatt immer schwarz auf weiß |
| `js/app.js` | `APP_VERSION`, Hash-Router (`#/` Liederliste, `#/lied/<id>` Üben), Tempo-Regler (40–100 %, Schritt 5, Start 60 %, nur im Speicher der Sitzung), Wake Lock, Service-Worker-Anmeldung (stilles Neuladen nur auf `#/` in den ersten 30 s) |
| `js/player.js` | `createPlayer(el, song, hooks)`: zeichnet mit `ABCJS.renderAbc` (`responsive: 'resize'`, `staffwidth` 560 → große Noten), Cursor = `rect.nf-cursor` hinter den Noten, `ABCJS.TimingCallbacks` mit `qpm` = Zieltempo × Prozent. Stiller Vorzähler (ein Takt, `meterBeats()`), Auftakt (`pickupQuarters()`) beginnt noch im Vorzähl-Takt; Zeitplan an `t0` ausgerichtet. Neue Notenzeile → Scrollen. Hooks `onCount(n, total)`, `onState('play'|'stop'|'done')` |
| `js/songs.js` | `SONGS` (id, title, group, qpm = Zieltempo in Vierteln/min, key, signs, range, source, check, abc), `GROUPS`, `songById()`, `meterBeats()` |
| `js/finch.js` | `finchSvg(size, mood)` – der Fink als SVG (`'normal'`, `'happy'`) |
| `sw.js` | Service Worker (aus SoulTape): Cache-first, stilles Update, `CACHE` = `notenfink-v<Version>`, Dateiliste `FILES` |
| `tools/server.js` | Testserver (Node 6), Port 8000 |
| `tools/make-icons.py` | erzeugt `icons/*.png` mit Pillow aus denselben Formen wie `finch.js` |

## Lieder (`js/songs.js`)

- ABC in **notierter** Tonhöhe für die B-Trompete (so wie im Heft), einfache Tonarten, Umfang g bis d''. Zieltempo `qpm` immer in Vierteln pro Minute (6/8: punktierte Viertel × 1,5).
- Quelle der Melodien: Notenquelltexte der deutschen Wikipedia-Artikel (am 02.12.2026 gelesen), von Claude Code selbst in ABC übertragen und transponiert; Stille Nacht in der verbreiteten Fassung. „O du fröhliche“: Wikipedia notiert „Welt ging verloren“ relativ eine Oktave zu hoch – übernommen ist die übliche Lage (Umfang eine Oktave).
- `check: true` = noch nicht von einem Menschen gegengehört. Nach dem Gegenhören auf `false` setzen.
- Prüfung im Browser: Taktlängen und Tonumfang über `ABCJS.parseOnly()` nachrechnen (nur Auftakt + letzter Takt dürfen abweichen).

## Stand und Reihenfolge (am 02.12.2026 mit dem Nutzer festgelegt)

1. **Ohne Mikrofon** – erledigt in 0.1.0: Weihnachtslieder, Vorzähler, Cursor, Tempo-Regler.
2. **Zuhören:** Mikrofon, Tonerkennung, grün-rote Rückmeldung (Kammerton, B-Transposition, Verzögerung einmessen).
3. **Danach:** Vorspielen mit lokalem Trompetenklang, Aufnahme, Profile (IndexedDB) und Sterne, erzeugte Übungen.

## Testen

- Lokal: im Projektordner `node tools/server.js` und `http://localhost:8000` öffnen. Ein Doppelklick auf `index.html` funktioniert wegen ES-Modulen nicht.
- **Node auf dem PC des Nutzers ist Version 6** (keine ES-Module). Hilfsskripte deshalb in altem JavaScript schreiben; App-Code im Browser testen.
- Für Claude Code gibt es `.claude/launch.json` (Name `notenfink`).
- Achtung Service Worker: Er liefert auch lokal zuerst aus dem Cache. Nach **jeder** Code-Änderung im Test-Browser Registrierung und Caches löschen (`navigator.serviceWorker.getRegistrations()` → `unregister()`, `caches.keys()` → `caches.delete()`), dann neu laden – sonst testet man den alten Stand.
- `TimingCallbacks.start` ist keine Prototyp-Methode; Zeitmessungen besser über einen `MutationObserver` auf `.nf-cursor` und `#count`.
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
