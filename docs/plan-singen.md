# Plan: Singen

**Ziel:** Ein Profil „Gesang“, das Lieder mit Text zeigt und die Tonhöhe hört. Gebaut in 0.81.0.

**Entscheidungen** (von Claude Code in der Nachtschicht am 31.12.2026 getroffen):
- Violinschlüssel, klingt wie notiert. **Jede Oktave zählt**, damit auch tiefe Stimmen mitsingen können (`nearOctave()` in `judge.js`).
- Tonhöhe auf „locker“ großzügig (75 Cent) wie bei Blockflöte und Klarinette.
- Eigener Lernpfad mit 15 Stufen, zuerst g' und e' (Kuckucksruf), Umfang bis f''.
- Lieder in Sing-Lage (c' bis f'', Tabelle `VOICE_SHIFT` in `recorder-songs.js`), Duette ebenso.
- **Liedtext:** erste Strophe von 26 gemeinfreien Liedern in `js/lyrics.js`, eine Silbe je Note. Passt die Silbenzahl nicht zur Notenzahl, bleibt der Text weg statt falsch zu stehen. Neuere Texte kommen nicht hinein.
- „🔔 Anfangston“ spielt den ersten Ton vor dem Start.
- Kein Noten-Blitz und kein Stimmen: Einzelne Töne ohne Bezugston trifft nur, wer ein absolutes Gehör hat.
- Eigenes Aufwärmen: Atmen, Summen, lange Töne, Bindungen.
- Vorgespielt wird mit dem vorhandenen Klarinettenklang, keine neuen Klangdateien.

**Noch zu prüfen:** echte Stimmen am iPad (Kind, Erwachsene), Vibrato, Konsonanten am Tonanfang.
**Bekannt:** Bei manchen Stücken fehlt der Text, zum Beispiel bei Kommet ihr Hirten, bei einigen zweiten Stimmen und bei „Stelle üben“.
