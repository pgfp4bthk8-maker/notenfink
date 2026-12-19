# Plan: Taktstriche im Editor leichter erreichen

Abgestimmt mit dem Nutzer am 19.12.2026. Rückmeldung zu 0.64.0: Am iPad wird beim Antippen eines Taktstrichs die Note daneben ausgewählt – die Leiste für Wiederholungen, Klammern und Sprünge erscheint nicht.

**Ziel:** Die Leiste lässt sich am iPad zuverlässig öffnen.

## Entscheidungen

- Größere Trefferfläche: Ein Tipp nahe an einem Taktstrich (etwa fingerbreit) wählt den Taktstrich statt der Note daneben.
- Neuer Knopf „‖ Zeichen am Taktstrich“ neben „Taktstrich |“: öffnet die Leiste für den Taktstrich nach der ausgewählten Note.
- Automatisch gezeichnete Taktstriche: Wird einer angetippt oder fehlt nach der Note ein eigener Taktstrich, legt die App am Ende dieses Takts einen eigenen an (wie „Taktstrich |“) und öffnet die Leiste.

## Bewusst später

- Cello-Stimme (umbenennen, schaltbar, allein aufrufen), Bassschlüssel im Editor.

## Schritte

1. Antippen untersuchen, Trefferfläche bauen.
2. Knopf und automatisches Anlegen.
3. In iPad-Größe prüfen (Tippen neben den Strich, Knopf, automatische Striche, Rückgängig).
4. Version 0.65.1.
