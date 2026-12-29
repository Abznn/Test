---
name: Kartenblau
description: Weiße Räume im blauen Fels
colors:
  blau: "#1d6fa5"
  tief: "#155a89"
  tinte: "#0c2f4d"
  matt: "#42647f"
  linie: "#8cc3e0"
  papier: "#fbfdff"
  nebel: "#e4f0f8"
  gelb: "#ffe14a"
  rot: "#d0243a"
  gruen: "#1f7a4d"
typography:
  display: { fontFamily: Jost, fontWeight: 600, letterSpacing: -0.02em, lineHeight: 1.12 }
  body: { fontFamily: Vollkorn, fontSize: 1.0625-1.1875rem, lineHeight: 1.62 }
  label: { fontFamily: Jost, fontSize: 0.875-1.125rem }
rounded: { control: 2px }
---

# Design

## Overview
Die Oberfläche ist eine Dungeonkarte. Weiß ist, was man betreten oder lesen kann. Alles andere ist blauer Fels mit feinem Rechenpapier. Unerforschtes erscheint nur als Kreideumriss. Eine feste Palette gilt in heller wie dunkler Umgebung.

## Colors
- **Kartenblau** trägt die Fläche, **Tiefblau** nur Wasser.
- **Tinte** zeichnet Wände, Schrift und Umrisse. Sekundärtext ist **Matt**, nie Grau.
- **Gelb** heißt: du, oder von dir wählbar. Hauptknopf, eigene Figur, erreichbare Felder, Hauptattribut, angelegte Ausrüstung.
- **Rot** heißt: feindlich oder gefährlich. **Grün** steht nur für Trefferpunkte und Gelungenes.

## Typography
Jost für alles Bedienbare, Überschriften und Zahlen (tabellarisch). Vollkorn für alles Erzählte und Selbstgeschriebene, höchstens 66 Zeichen je Zeile. Nichts unter 13 px.

## Elevation
Keine Schatten. Tiefe entsteht durch Wandstärke: 6 px für Haupträume, 4 px für Blätter, 2 px für Bedienelemente, 1 px in Linienblau für Trennlinien.

## Components
- **Raum:** weiße Fläche mit Tuschewand, rechtwinklig. Räume werden durch Gänge verbunden (Startseite: Textraum und Turm).
- **Raumnummer:** dieselbe Zahl auf der Karte und im Kasten vor der Überschrift im Text.
- **Schriftfeld:** Ort, Raum und Maßstab unten links auf der Karte, wie auf einer technischen Zeichnung.
- **Figur:** Porträt in runder Scheibe mit Tuschering; im Kampf zeigt ein Außenring die Trefferpunkte.
- **Knopf:** 2 px Tuscherand, mindestens 44 px hoch. Gelb für die eine Haupthandlung, beim Überfahren Tinte mit gelber Schrift. Nebenhandlung als unterstrichener Text.
- **W20:** Umriss mit Facetten; vor dem Wurf 20, danach das Ergebnis. Im Verlauf gelb für gelungen, hellrot für misslungen.
- **Zeichen:** eigene Linienzeichen, 2 px Strich. Keine Emoji, keine Schriftsymbole.

## Motion
Eine Bewegung gehört der Welt: Neue Räume ziehen ihre Wand, dann füllt sich der Boden. Beim ersten Betreten entsteht die Weltkarte Stück für Stück. Im Kampf gleiten Figuren, Zahlen steigen auf. Bei reduzierter Bewegung steht alles sofort.

## Do's and Don'ts
- Karte und Text zeigen immer denselben Ort.
- Kein Pergament, kein Goldrand, keine Frakturschrift, kein dunkles Chatfenster.
- Gelb nie als Zierde.
- Auf schmalen Schirmen Karte oben, Text darunter; der Text behält immer den größeren Teil.
