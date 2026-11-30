# TOSMC vNext – DFB-Pokal-K.-o.-Runden ab Achtelfinale

Stand: 30.11.2026 · Ziel ausschließlich `OldSmugglersClub/tosmc-vnext-simulation`.

## Technischer Zusammenhang

- `tippspieltage.json` enthält bereits die vier aktiven Kicktipp-Runden **Achtelfinale, Viertelfinale, Halbfinale, Finale** als dynamische Auswahl über `spielAuswahl: {"wettbewerb":"dfb-pokal", "runde":"..."}`. Diese Datei wird nicht geändert.
- `schedule-timeline.js` und `index.html` wählen bestätigte Termine dynamisch aus dem jeweiligen Spielplan und gruppieren sie nach Spieltagen. Diese Dateien werden nicht geändert.
- Die vormals leere DFB-Pokal-Spielmenge in `spieldaten.json` ist mit acht offiziell ausgelosten und zeitgenau terminierten Achtelfinalpaarungen ergänzt. Die bestehenden 500 Spielobjekte sind unverändert.
- Die DFB-Pokal-Datensätze haben eindeutige IDs, `status=terminiert`, `terminBestaetigt=true`, noch **keine** Tore und keine Tipps/Punkte/Ergebnisse. Punktwertung bleibt dem vNext-Admin und originalen Kicktipp-Exporten vorbehalten.

## Nachhaltiger Folgeprozess nach jeder neuen Auslosung

1. Neue Runde beim DFB offiziell nachsehen, **Paarungen und Heimrecht** bestätigen, terminierte Spielzeiten und Quelle prüfen. Wenn die Uhrzeiten noch nicht festgelegt sind, **keine exakten Anstoßzeiten erfinden**; dann spätere offizielle Ansetzung abwarten.
2. Die neue **vollständige Runde** in ein Quell-JSON gleicher Struktur wie `scripts/fixtures/dfb-pokal-2026-27-achtelfinale.json` eintragen. Dabei sind exakt vier Viertelfinal-, zwei Halbfinal- oder eine Finalpaarung zulässig. Die Sieger dürfen **nicht** aus vorherigen Runden anhand der Tipps oder Spekulation automatisch fortgeschrieben werden. Nur die tatsächliche neue Auslosung ist maßgeblich.
3. Der wiederverwendbare Importer `scripts/dfb-pokal-rundenimport.mjs` prüft Saison, vorhandenen Tippspieltag, Vollständigkeit, unterschiedliche/doppelte Teams, Teamstammdaten, Terminformat, Quellenangaben und ID-Eindeutigkeit. Bereits angelegte Runden können damit **nicht überschrieben** werden. Standard ist ein Dry-Run. Eine spätere Umsetzung benötigt eine erneute konkrete Beauftragung und unabhängige Vorher-/Nachher-Prüfung.
4. Erst dann geprüft in die vNext-Simulation einspielen. Bestehende Spiele, historische Wertungen und andere Wettbewerbe bleiben unangetastet. Der getrennte Terminwächter darf nur Ansetzungen vorhandener Spiele aktualisieren, nicht Paarungen/Ergebnisse erfinden.
5. Im Admin bleiben Ergebnisse, KO-Regelungen bei Verlängerung/Elfmeterschießen, Kicktipp-Wertung und abgeschlossene Blöcke strikt nach den Original-Kicktipp-Exporten zu prüfen; **90-Minuten-Wertung** nicht aus Finalergebnis ableiten.

## Einspielung dieser Lieferung

Verifizierte Ausgangsbasis: GitHub-`main` zum Prüfzeitpunkt, Daten-Blob für `spieldaten.json` `ac3a556e7761f7063d6bda3654fd011ed91db496`, `VERSION.txt` 4.11.12.

Das ZIP enthält ausschließlich geänderte/neue Website- und Entwicklerdateien in Repository-Root-Struktur. Einspielung durch Nutzer mittels GitHub Desktop. Kein KI-Commit/Push oder Workflowstart. Vor Einspielung aktuellen `main` gegen die Ausgangsbasis vergleichen; bei Abweichung neue Prüfung erforderlich. Website-Funktionsbestätigung anschließend separat.

**Grenze:** Die Implementierung kann künftige noch nicht ausgeloste Paarungen nicht selbst kennen. Sie bietet einen geprüften wiederverwendbaren Importprozess für jede neue Auslosung. Automatische externe Ziehungsüberwachung bzw. Workflowänderung wird mit diesem Paket nicht aktiviert.
