# Spielleiterchronik

Eine eigenständige Offline-Windows-App für Kampagnen, Charaktere, Karten und Würfelproben.

## Installation

Den Windows-x64-Installer aus den Releases ausführen. Die Standardinstallation liegt unter `C:\Program Files\Spielleiterchronik`. Im Setup lässt sich ein anderes Ziel wählen. Die App erscheint anschließend unter **Einstellungen → Apps → Installierte Apps**. Die Deinstallation behält Spielstände. Du findest sie unter `%APPDATA%\spielleiterchronik\chronik.json`.

## Bedienung

1. Erstelle eine Kampagne und wähle D&D 5e, Pathfinder 2e, Call of Cthulhu 7, Fate Core oder ein eigenes W20-System.
2. Lege Spielerfiguren und NSCs an. Bearbeite Attribute, Fertigkeiten, Trefferpunkte, Hintergrund, Ausrüstung und E-Mail-Adresse.
3. Lege eine Karte an und lade ein PNG-, JPEG- oder WebP-Bild hoch. Wähle Zeilen und Spalten. Verstecke das Overlay bei Karten mit bereits eingezeichnetem Raster. Ziehe Figuren oder bewege sie mit den Pfeiltasten.
4. Setze die Schwierigkeit im Charakterbogen und klicke eine Fertigkeit an. Das Ergebnis landet im Kampagnenprotokoll. Für Call of Cthulhu ist der Fertigkeitswert das Prozentziel. Das Bonusfeld bei D&D und Pathfinder nimmt die jeweiligen Regelboni auf. Sonderregeln, Ausrüstungseffekte und Charakterentwicklung pflegst du selbst.
5. Exportiere den App-Bogen als PDF. Verlinkte Verlagsvorlagen werden extern geöffnet. Ausfüllbare PDFs können lokal importiert, Feld für Feld ausgefüllt und exportiert werden. Die PDF-Vorlage wird beim Wechsel des Bogens verworfen. Exportiere sie vorher.
6. Speichere einen E-Mail-Entwurf (.eml) mit dem PDF im Anhang. Öffne ihn in einem Mailprogramm mit EML-Unterstützung, prüfe den Empfänger und sende ihn dort. Im Webmail kannst du stattdessen das separat exportierte PDF anhängen.

Die Software ist ein unabhängiges Werkzeug. D&D, Pathfinder, Call of Cthulhu und Fate sind Rollenspiele ihrer jeweiligen Rechteinhaber. Offizielle PDF-Dateien sind nicht im Paket enthalten.

## Entwicklung

Unter Windows mit Node.js 24 und npm:

```powershell
npm install
npm start
npm run build
```

Die .exe erscheint unter `dist`. Die Anwendung benötigt während der Spielrunde keine Internetverbindung.
