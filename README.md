# Die Krumme Laterne

Ein Pen-and-Paper-Simulator im Browser, auf Deutsch. Vorbild ist Old Greg's Tavern. Taverne, Welt, Figuren und Regeln sind eigenständig.

## Was anders ist als beim Vorbild

| Vorbild | Hier |
| --- | --- |
| Bezahlung pro Runde | Keine. Abenteuerbuch und Streifzüge laufen komplett ohne KI |
| Lockere Regeln, KI entscheidet | Würfel, Schaden, Gold und Beute rechnet der Code. Die KI schlägt vor, Grenzen prüft `js/gm.js` |
| Schwierigkeit sichtbar | Dazu die genaue Erfolgschance, die Aufschlüsselung und die Wahl, doch nicht zu würfeln |
| Kampf als Text | Rundenkampf mit Reihen, Fähigkeiten, Zuständen und angekündigten Gegnerzügen. Freie Ideen bleiben möglich |
| Gedächtnis im Hintergrund | Chronik zum Lesen, Ändern und Löschen |

Nicht enthalten: Online-Mehrspieler. Bis zu vier Figuren spielen gemeinsam an einem Gerät.

## Starten

`index.html` im Browser öffnen oder `npm start` und dann http://localhost:8080. Freies Spiel mit Claude als Spielleitung funktioniert nur als Artefakt auf claude.ai, weil die Seite dort Claude über das Konto der spielenden Person anspricht.

## Aufbau

- `js/rules.js` Würfel, Proben, Aufstieg, Kampf. Ohne DOM
- `js/data.js` Völker, Klassen, Gegenstände, Gegner, Welten, Rätsel
- `js/adventures.js` „Die Glocke unter dem Moor“ und der Streifzug-Generator
- `js/gm.js` Anweisungen an Claude, Prüfung der Antworten, Wortdeutung ohne KI
- `js/art.js` alle Zeichnungen als SVG
- `js/app.js` Ablauf und Oberfläche

## Tests

- `npm test` prüft Regeln, Balance (simulierte Kämpfe), Sackgassen in Abenteuern und die Grenzen für KI-Antworten
- `node tests/durchspielen.js` lässt einen Zufallsspieler im echten Browser durch alle Modi klicken. Braucht Playwright und einen laufenden Server
