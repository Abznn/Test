# Kartenblau

Pen & Paper für eine Person, im Browser. Du schreibst, wer du bist, und die Spielleitung erfindet die Welt dazu.

## So spielt es sich

1. **Wer bist du?** Name, Volk, Klasse, Aussehen, Vergangenheit: alles als freier Text. Das Porträt entsteht beim Tippen. Was du offen lässt, ergänzt die Spielleitung. Änderungen gehen ebenfalls per Text („Mach die Haare rot“).
2. **Welt betreten.** Beim ersten Charakter entsteht eine Region mit Orten, Göttern, Mächten und Figuren. Alle weiteren Charaktere spielen in derselben Welt und treffen auf das, was vorher geschah.
3. **Was tust du?** Schreib frei. Ist der Ausgang offen, kommt eine Probe mit sichtbarem Schwierigkeitsgrad und Chance. Neue Räume zeichnen sich auf die Karte.
4. **Kampf** läuft auf derselben Karte: Initiative, Aktion, Bonusaktion, Reaktion, Bewegung, Deckung, Flächenzauber, Konzentration, Zustände, Todesrettungswürfe. Tippen, klicken oder Ideen aufschreiben.

12 Klassen, 9 Völker, 96 Zauber, 75 Kreaturen, Stufen 1 bis 10.

## Starten

`index.html` doppelklicken genügt. Als Claude-Artefakt übernimmt Claude die Spielleitung, und die Charaktere liegen in der Datenbank deines Kontos. Ohne Claude leitet eine einfache, tabellengestützte Spielleitung, und gespeichert wird im Browser.

    npm start     # http://localhost:8080
    npm test      # Regeln, Texterkennung, Spielablauf, Datenbank
    node tests/simulation.js 60 magier   # Kämpfe auswürfeln
    bash tests/balance.sh 60             # dasselbe für alle Klassen
    node tests/robo.js 20000             # Oberfläche zufällig bespielen, braucht Playwright

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `js/kern.js` | Würfel, Zufall, Textsicherheit |
| `js/daten.js`, `js/monster.js` | Völker, Klassen, Zauber, Ausrüstung, Kreaturen |
| `js/regeln.js` | Charakterwerte, Proben, Rasten, Aufstieg |
| `js/kampf.js` | Kampf Schritt für Schritt, samt Gegnerverhalten |
| `js/karte.js`, `js/kamera.js` | Räume und Weltkarte erzeugen, zeichnen, bewegen |
| `js/portrait.js` | Gezeichnete Porträts |
| `js/lesen.js` | Erkennt Charakterzüge und Kampfansagen im Text |
| `js/spielleiter.js` | Fragen an Claude und Prüfung jeder Antwort |
| `js/ersatz.js` | Einfache Spielleitung ohne Claude |
| `js/spiel.js` | Welt, Orte, Figuren, Chronik |
| `js/datenbank.js` | Speichern im Browser und im Konto |
| `js/tafeln.js`, `js/app.js`, `css/stil.css` | Oberfläche und Ablauf |

Claude erzählt und schlägt vor. Würfeln, rechnen und buchführen erledigt das Programm; jede Antwort wird gegen feste Listen und Grenzen geprüft, bevor sie das Spiel verändert.

## Lizenzhinweise

This work includes material from the System Reference Document 5.2.1 ("SRD 5.2.1") by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Die Regeltexte sind übersetzt, gekürzt und für das Einzelspiel angepasst. Kartenblau ist kein Produkt von Wizards of the Coast und wird von dort nicht unterstützt.

Schriften: Jost und Vollkorn, SIL Open Font License (siehe `fonts/`).
