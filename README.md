# Rollenspiel by Maximilian

Eine eigenständige Offline-Windows-App für Kampagnen, Charaktere, Karten und Würfelproben.

## Installation

Den Windows-x64-Installer aus den Releases ausführen. Die Standardinstallation pro Benutzer liegt unter `C:\Users\<Benutzer>\AppData\Local\Programs\Rollenspiel by Maximilian`. Im Setup lässt sich ein anderes Ziel wählen. Die App erscheint anschließend unter **Einstellungen → Apps → Installierte Apps**. Die Deinstallation behält Spielstände. Du findest sie unter `%APPDATA%\spielleiterchronik\chronik.json`.

## Bedienung

1. Erstelle eine Kampagne und wähle D&D 5e, Pathfinder 2e, Call of Cthulhu 7, Fate Core oder ein eigenes W20-System.
2. Lege Spielerfiguren und NSCs an. Bearbeite Attribute, Fertigkeiten, Trefferpunkte, Hintergrund, Ausrüstung und E-Mail-Adresse.
3. Lege eine Karte an und lade ein PNG-, JPEG- oder WebP-Bild hoch. Wähle Zeilen und Spalten. Verstecke das Overlay bei Karten mit bereits eingezeichnetem Raster. Ziehe Figuren oder bewege sie mit den Pfeiltasten.
4. Setze die Schwierigkeit im Charakterbogen und klicke eine Fertigkeit an. Das Ergebnis landet im Kampagnenprotokoll. Für Call of Cthulhu ist der Fertigkeitswert das Prozentziel. Das Bonusfeld bei D&D und Pathfinder nimmt die jeweiligen Regelboni auf. Sonderregeln, Ausrüstungseffekte und Charakterentwicklung pflegst du selbst.
5. Exportiere den App-Bogen als PDF. Verlinkte Verlagsvorlagen werden extern geöffnet. PDFs können lokal importiert und exportiert werden. Bei Formularen kannst du die Felder ausfüllen. Bei flachen PDFs klickst du auf eine Vorschau, um Text direkt auf der Seite zu platzieren. Die offiziellen Vorlagen für D&D, Pathfinder, Cthulhu und Fate kannst du direkt öffnen. Sie werden bei der ersten Benutzung von der Verlagsseite geladen und stehen danach lokal bereit. Änderungen am Originalbogen werden pro Figur gespeichert und sind getrennt von den Werten für Würfelproben. Exportiere bei selbst importierten Vorlagen vor dem Figurenwechsel.
6. Speichere einen E-Mail-Entwurf (.eml) mit dem PDF im Anhang. Öffne ihn in einem Mailprogramm mit EML-Unterstützung, prüfe den Empfänger und sende ihn dort. Im Webmail kannst du stattdessen das separat exportierte PDF anhängen.

Die Software ist ein unabhängiges Werkzeug. D&D, Pathfinder, Call of Cthulhu und Fate sind Rollenspiele ihrer jeweiligen Rechteinhaber. Offizielle PDF-Dateien sind nicht im Paket enthalten.

## Entwicklung

Unter Windows mit Node.js 24 und npm:

```powershell
npm install
npm start
npm run build
```

Die .exe erscheint unter `dist-rollenspiel`. Die Anwendung benötigt während der Spielrunde keine Internetverbindung.

## Automatische Updates

Ab 1.1 prüft die installierte App beim Start und stündlich auf GitHub. Ein neues Release wird heruntergeladen und nach einer kurzen Bedienpause installiert. Die App startet anschließend neu. Spielstände bleiben gespeichert. Version 1.0 benötigt einmal das neue Setup.

Releases verwenden SemVer: 1.1.0 bis 1.9.0, danach 2.0.0. Die App zeigt bei Patchstand 0 nur Major und Minor an. Zu jedem öffentlichen Windows-Release gehören Setup, Blockmap und die beim selben Build erzeugte latest.yml.

## Spielleitung in 1.2

- In D&D-Kampagnen setzt der PDF-Export die Figurendaten im offiziellen Bogen ein. Der reguläre Export verwendet das deutsche Original. Über den Vorlagenbereich lässt sich auch die englische 2024-Vorlage öffnen und exportieren. Setze Übung und Expertise in den Fertigkeiten sowie Übung in den Rettungswürfen. Die App nutzt für den Bogen und die Proben dieselben Fertigkeitswerte.
- Im Sitzungsbuch stehen Sitzungen, Quests, Orte, NSC-Einträge und Handouts. Für Begegnungen kannst du mehrere Instanzen einer Figur hinzufügen und Initiative, Trefferpunkte, Zustände und Runden verfolgen.
- Im Kartenbereich lässt sich eine separate Spieleransicht öffnen. Nutze die Nebelwerkzeuge zum Verdecken und Aufdecken und den Rechtsklick zum Verbergen einzelner Figuren. Das Spielerfenster kann auf einen zweiten Bildschirm gezogen oder über Bildschirmfreigabe geteilt werden.

## Spielzentrale in 1.3

Neue D&D-Spielerfiguren starten im geführten Charakterassistenten mit Stufe 1 und den Grundregeln von 2024. Enthalten sind die Klassenpakete für Kämpfer, Schurke, Kleriker und Magier, ein eigener Klasseneintrag und die vier SRD-Hintergründe. Attributsverteilung, Klassenfertigkeiten und Expertise werden bei der Eingabe geprüft. Speziesmerkmale, weitere Ausrüstung, höhere Stufen und weitere Zauber lassen sich nach dem Erstellen von Hand pflegen. Die App übernimmt die ausgewählten Zauber als Zeilen auf Seite zwei des Originalbogens.

Im Spielleiterbereich gibt es einen freien Würfelroller (z. B. `2W6+3`), Gruppeninitiative für die unterstützten W20-Systeme und einen Kartenzoom von 50 bis 250 Prozent. Die lokale Spieleransicht kann auf dem Zweitmonitor angezeigt oder in einem Videoanruf geteilt werden. Die Lizenzhinweise zum Regelmaterial stehen in [SRD-LIZENZ.md](SRD-LIZENZ.md).

## Rechtsklick-Menüs in 1.4

Rechtsklick auf eine Figur in der Besetzung oder auf einen Kartennamen öffnet **Umbenennen** und **Entfernen**. Der Menüaufruf geht auch per Umschalt+F10. Wird eine Figur aus der Besetzung entfernt, werden ihre Spielsteine und Begegnungseinträge ebenfalls entfernt. Ein Rechtsklick direkt auf dem Spielstein bietet zusätzlich das Ein- und Ausblenden für Spieler und das Entfernen nur von dieser Karte.
