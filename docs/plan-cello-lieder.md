# Plan: Lieder fürs Cello

Abgestimmt am 18.12.2026 im Interview mit dem Nutzer.

**Ziel:** Das Cello-Kind bekommt die Lieder der App im Bassschlüssel, in Tonarten, die zu seinem Lernpfad passen.

## Entscheidungen

- Alle Lieder (Weihnachten, Volks- und Kinderlieder, Klassiker) kommen aufs Cello.
- Jedes Lied steht in D-, G- oder C-Dur – den Tonarten des Cello-Lernpfads – und in der Lage, in der es am frühesten spielbar ist (1. Lage, leere Saiten).
- Startseite: passende Lieder oben („Lieder für deine Stufe“), die übrigen darunter mit „ab Stufe …“ oder „noch nicht im Lernpfad“. Probieren darf das Kind alle.
- Bewertung, Sterne, Warte-Modus, Stelle üben, Vorspielen mit Celloklang und Griffe wie bei jedem Lied.
- Akkorde wandern in die Cello-Tonart mit – am Klavier ohne Transponieren.
- Auf den Zupf-Stufen (1–5) steht „pizz.“ über dem Lied; bewertet werden nur Einsatz und Tonhöhe.

## Bewusst später

- Dritte Stimme „Cello“ in den Duetten (dann in der Tonart der anderen Instrumente).
- Eigene Stücke im Bassschlüssel abtippen.

## Annahmen

- Ein Lied mit einem Ton außerhalb der Griffe des Lernpfads (z. B. zurückgesetzter 1. Finger, erweiterte Hand) gilt als „noch nicht im Lernpfad“.
- Spielbar heißt: alle Töne greifbar. Rhythmus (Sechzehntel, 6/8) zählt dabei nicht.

## Technik

- `js/cello-songs.js`: `CELLO_SHIFT` (Halbtöne vom Trompeten-Notenbild zum Cello-Ton je Lied), `celloSong()` (Noten und Akkorde mit abcjs `strTranspose` umgeschrieben, Bassschlüssel), `celloStage()` (erste Stufe, deren Griffe alle Töne abdecken).
