// Spieldaten: Völker, Klassen, Fähigkeiten, Gegenstände, Gegner, Welten, Rätsel.
(function (G) {
  const KL = G.KL = G.KL || {};
  const attrs = { kra: 'Kraft', gew: 'Gewandtheit', zae: 'Zähigkeit', ver: 'Verstand', ges: 'Gespür', auf: 'Auftreten' };
  const skills = {
    athletik: { name: 'Athletik', attr: 'kra' }, akrobatik: { name: 'Akrobatik', attr: 'gew' }, schleichen: { name: 'Schleichen', attr: 'gew' },
    finger: { name: 'Fingerfertigkeit', attr: 'gew' }, ausdauer: { name: 'Ausdauer', attr: 'zae' }, wissen: { name: 'Wissen', attr: 'ver' },
    magie: { name: 'Magiekunde', attr: 'ver' }, handwerk: { name: 'Handwerk', attr: 'ver' }, wahrnehmung: { name: 'Wahrnehmung', attr: 'ges' },
    wildnis: { name: 'Wildnis', attr: 'ges' }, heilkunde: { name: 'Heilkunde', attr: 'ges' }, ueberzeugen: { name: 'Überzeugen', attr: 'auf' },
    taeuschen: { name: 'Täuschen', attr: 'auf' }, einschuechtern: { name: 'Einschüchtern', attr: 'auf' }
  };
  const voelker = {
    mensch: { name: 'Mensch', attr: { auf: 1, ver: 1 }, glueck: 1, text: 'Ein Punkt Glück mehr.' },
    zwerg: { name: 'Zwerg', attr: { zae: 1, kra: 1 }, tp: 3, text: 'Drei Trefferpunkte mehr.' },
    elf: { name: 'Elf', attr: { gew: 1, ges: 1 }, skill: 'wahrnehmung', text: 'Geübt in Wahrnehmung.' },
    kobold: { name: 'Kobold', attr: { gew: 1, ver: 1 }, skill: 'schleichen', text: 'Geübt in Schleichen.' },
    moorling: { name: 'Moorling', attr: { ges: 1, zae: 1 }, skill: 'wildnis', text: 'Froschvolk der Sümpfe. Geübt in Wildnis.' },
    halboger: { name: 'Halboger', attr: { kra: 2 }, nah: 1, text: 'Ein Punkt mehr Nahkampfschaden.' }
  };
  // ziel: feind, feinde, freund, gruppe, selbst · art: angriff, heilen, status
  const abilities = {
    wucht: { name: 'Wuchtschlag', kosten: 1, art: 'angriff', ziel: 'feind', waffe: 1, die: '1d8', text: 'Waffenangriff mit 1W8 zusätzlichem Schaden.' },
    fordern: { name: 'Herausfordern', kosten: 1, art: 'status', ziel: 'feinde', status: 'gereizt', dauer: 2, text: 'Alle Gegner greifen zwei Runden lang dich an.' },
    luft: { name: 'Zweite Luft', kosten: 1, art: 'heilen', ziel: 'selbst', attr: 'zae', die: '2d6', text: 'Heilt dich um 2W6 plus Zähigkeit.' },
    schildwall: { name: 'Schildwall', kosten: 2, art: 'status', ziel: 'gruppe', status: 'geschuetzt', dauer: 3, text: 'Die ganze Gruppe erhält +3 Verteidigung.' },
    hinterhalt: { name: 'Hinterhalt', kosten: 1, art: 'angriff', ziel: 'feind', waffe: 1, die: '2d6', text: 'Waffenangriff mit 2W6 zusätzlichem Schaden.' },
    rauch: { name: 'Rauchbombe', kosten: 1, art: 'status', ziel: 'selbst', status: 'verborgen', dauer: 3, text: 'Du bist kein Ziel mehr. Dein nächster Treffer ist kritisch.' },
    gift: { name: 'Giftklinge', kosten: 1, art: 'angriff', ziel: 'feind', waffe: 1, status: 'brennend', dauer: 3, text: 'Waffenangriff. Das Ziel verliert danach drei Runden lang 1W4.' },
    wirbel: { name: 'Klingenwirbel', kosten: 2, art: 'angriff', ziel: 'feinde', waffe: 1, text: 'Ein Waffenangriff gegen jeden Gegner.' },
    lanze: { name: 'Flammenlanze', kosten: 1, art: 'angriff', ziel: 'feind', attr: 'ver', die: '2d8', fern: 1, status: 'brennend', dauer: 2, text: '2W8 Feuerschaden, das Ziel brennt nach.' },
    frost: { name: 'Frostnetz', kosten: 1, art: 'angriff', ziel: 'feind', attr: 'ver', die: '1d6', fern: 1, status: 'betaeubt', dauer: 2, text: '1W6 Schaden. Das Ziel verliert seinen nächsten Zug.' },
    blitz: { name: 'Kettenblitz', kosten: 2, art: 'angriff', ziel: 'feinde', attr: 'ver', die: '2d6', fern: 1, text: '2W6 Schaden gegen jeden Gegner.' },
    runen: { name: 'Runenschild', kosten: 1, art: 'status', ziel: 'freund', status: 'geschuetzt', dauer: 3, text: 'Drei Runden lang +3 Verteidigung für eine Person.' },
    naht: { name: 'Schnelle Naht', kosten: 1, art: 'heilen', ziel: 'freund', attr: 'ges', die: '2d6', text: 'Heilt 2W6 plus Gespür. Hilft auch Gefallenen auf.' },
    segen: { name: 'Segen', kosten: 1, art: 'status', ziel: 'gruppe', status: 'gesegnet', dauer: 3, text: 'Die Gruppe trifft leichter (+2).' },
    licht: { name: 'Bannlicht', kosten: 1, art: 'angriff', ziel: 'feind', attr: 'ges', die: '1d10', fern: 1, status: 'geschwaecht', dauer: 3, text: '1W10 Schaden. Das Ziel trifft schlechter (−3).' },
    quelle: { name: 'Quellsang', kosten: 2, art: 'heilen', ziel: 'gruppe', attr: 'ges', die: '1d8', text: 'Heilt alle um 1W8 plus Gespür.' },
    spott: { name: 'Spottvers', kosten: 1, art: 'angriff', ziel: 'feind', attr: 'auf', die: '1d8', fern: 1, status: 'geschwaecht', dauer: 3, text: '1W8 Schaden durch reine Bosheit. Das Ziel trifft schlechter.' },
    ballade: { name: 'Heldenballade', kosten: 1, art: 'status', ziel: 'gruppe', status: 'gesegnet', dauer: 3, text: 'Die Gruppe trifft leichter (+2).' },
    trost: { name: 'Trostlied', kosten: 1, art: 'heilen', ziel: 'freund', attr: 'auf', die: '2d6', text: 'Heilt 2W6 plus Auftreten. Hilft auch Gefallenen auf.' },
    misston: { name: 'Misston', kosten: 2, art: 'angriff', ziel: 'feinde', attr: 'auf', die: '1d8', fern: 1, status: 'geschwaecht', dauer: 2, text: '1W8 Schaden gegen alle und schwächt sie.' },
    doppel: { name: 'Doppelschuss', kosten: 1, art: 'angriff', ziel: 'feind', waffe: 1, mal: 2, text: 'Zwei Waffenangriffe auf dasselbe Ziel.' },
    dornen: { name: 'Dornenfalle', kosten: 1, art: 'angriff', ziel: 'feind', attr: 'ges', die: '1d6', fern: 1, status: 'betaeubt', dauer: 2, text: '1W6 Schaden. Das Ziel verliert seinen nächsten Zug.' },
    falke: { name: 'Falkenblick', kosten: 1, art: 'status', ziel: 'selbst', status: 'gesegnet', status2: 'verborgen', dauer: 3, text: 'Du bist verborgen und triffst leichter.' },
    herz: { name: 'Herzschuss', kosten: 2, art: 'angriff', ziel: 'feind', waffe: 1, die: '3d6', text: 'Waffenangriff mit 3W6 zusätzlichem Schaden.' }
  };
  const klassen = {
    klinge: { name: 'Klinge', rolle: 'Kampf', tp: 13, haupt: 'kra', skills: ['athletik', 'einschuechtern', 'ausdauer'], waffe: 'langschwert', ruestung: 'kettenhemd', abilities: ['wucht', 'fordern', 'luft', 'schildwall'], text: 'Steht vorn und hält aus.' },
    schatten: { name: 'Schatten', rolle: 'List', tp: 9, haupt: 'gew', skills: ['schleichen', 'finger', 'taeuschen', 'akrobatik'], waffe: 'dolch', ruestung: 'leder', abilities: ['hinterhalt', 'rauch', 'gift', 'wirbel'], text: 'Schlösser, Lügen, ein Messer zur rechten Zeit.' },
    flamme: { name: 'Flammenzunge', rolle: 'Magie', tp: 8, haupt: 'ver', skills: ['magie', 'wissen', 'wahrnehmung'], waffe: 'glutstab', ruestung: 'robe', abilities: ['lanze', 'frost', 'blitz', 'runen'], text: 'Spricht mit dem Feuer, und es hört zu.' },
    naht: { name: 'Wundnaht', rolle: 'Heilung', tp: 10, haupt: 'ges', skills: ['heilkunde', 'wissen', 'ueberzeugen'], waffe: 'laterne', ruestung: 'leder', abilities: ['naht', 'licht', 'segen', 'quelle'], text: 'Flickt Freunde zusammen und vertreibt, was tot sein sollte.' },
    kehle: { name: 'Goldkehle', rolle: 'Barde', tp: 9, haupt: 'auf', skills: ['ueberzeugen', 'taeuschen', 'wissen', 'einschuechtern'], waffe: 'laute', ruestung: 'leder', abilities: ['spott', 'trost', 'ballade', 'misston'], text: 'Kommt mit Worten weiter als andere mit Äxten.' },
    faehrte: { name: 'Fährte', rolle: 'Jagd', tp: 10, haupt: 'gew', skills: ['wildnis', 'wahrnehmung', 'schleichen'], waffe: 'bogen', ruestung: 'leder', abilities: ['doppel', 'dornen', 'falke', 'herz'], text: 'Liest Spuren wie andere Leute Briefe.' }
  };
  const items = {
    faust: { name: 'Fäuste', typ: 'waffe', die: '1d4', attr: 'kra', preis: 0 },
    dolch: { name: 'Dolch', typ: 'waffe', die: '1d6', attr: 'gew', preis: 8 },
    langschwert: { name: 'Langschwert', typ: 'waffe', die: '1d8', attr: 'kra', preis: 15 },
    zweihaender: { name: 'Zweihänder', typ: 'waffe', die: '1d12', attr: 'kra', preis: 35 },
    degen: { name: 'Fechtdegen', typ: 'waffe', die: '1d8', attr: 'gew', preis: 28 },
    bogen: { name: 'Jagdbogen', typ: 'waffe', die: '1d8', attr: 'gew', fern: 1, preis: 18 },
    armbrust: { name: 'Schwere Armbrust', typ: 'waffe', die: '1d10', attr: 'gew', fern: 1, preis: 40 },
    glutstab: { name: 'Glutstab', typ: 'waffe', die: '1d8', attr: 'ver', fern: 1, preis: 18 },
    sternstab: { name: 'Sternholzstab', typ: 'waffe', die: '1d10', attr: 'ver', fern: 1, bonus: 1, preis: 60 },
    laterne: { name: 'Bannlaterne', typ: 'waffe', die: '1d6', attr: 'ges', fern: 1, preis: 14 },
    mondsichel: { name: 'Mondsichel', typ: 'waffe', die: '1d10', attr: 'ges', bonus: 1, preis: 58 },
    laute: { name: 'Scharfe Laute', typ: 'waffe', die: '1d6', attr: 'auf', fern: 1, preis: 14 },
    robe: { name: 'Gefütterte Robe', typ: 'ruestung', bonus: 1, preis: 6 },
    leder: { name: 'Lederrüstung', typ: 'ruestung', bonus: 2, preis: 12 },
    kettenhemd: { name: 'Kettenhemd', typ: 'ruestung', bonus: 5, maxGew: 1, preis: 30 },
    schuppen: { name: 'Wyrmschuppen', typ: 'ruestung', bonus: 4, maxGew: 3, preis: 75 },
    platte: { name: 'Plattenharnisch', typ: 'ruestung', bonus: 7, maxGew: 0, preis: 90 },
    trank: { name: 'Heiltrank', typ: 'trank', heil: '2d6+2', preis: 8 },
    starktrank: { name: 'Starker Heiltrank', typ: 'trank', heil: '4d6+4', preis: 22 },
    hasenpfote: { name: 'Hasenpfote', typ: 'talisman', skill: 'schleichen', bonus: 1, preis: 20 },
    siegelring: { name: 'Falscher Siegelring', typ: 'talisman', skill: 'taeuschen', bonus: 2, preis: 38 },
    brille: { name: 'Eulenbrille', typ: 'talisman', skill: 'wahrnehmung', bonus: 2, preis: 38 },
    dietrich: { name: 'Silberdietrich', typ: 'talisman', skill: 'finger', bonus: 2, preis: 38 },
    ahnenband: { name: 'Ahnenband', typ: 'talisman', skill: 'ueberzeugen', bonus: 2, preis: 38 },
    wanderstab: { name: 'Wanderstab', typ: 'talisman', skill: 'wildnis', bonus: 1, preis: 18 },
    glockensplitter: { name: 'Glockensplitter', typ: 'talisman', skill: 'einschuechtern', bonus: 3, preis: 70 }
  };
  const laden = ['trank', 'starktrank', 'dolch', 'degen', 'langschwert', 'zweihaender', 'bogen', 'armbrust', 'sternstab', 'mondsichel', 'leder', 'kettenhemd', 'schuppen', 'platte', 'hasenpfote', 'wanderstab', 'brille', 'dietrich', 'siegelring', 'ahnenband'];

  // rang: grobe Gefahr, damit eine Begegnung zur Gruppe passt
  const bestiarium = {
    ratte: { name: 'Riesenratte', hp: 7, def: 11, att: 3, die: '1d4', ini: 3, ep: 6, rang: 1 },
    wolf: { name: 'Grauwolf', hp: 11, def: 12, att: 4, die: '1d6', ini: 3, ep: 10, gold: 0, rang: 2 },
    kroete: { name: 'Riesenkröte', hp: 16, def: 10, att: 3, die: '1d6', ini: 0, ep: 11, rang: 2, spezial: { name: 'Zungenschlag', art: 'schwer', die: '1d8', status: 'geschwaecht', dauer: 2, chance: 0.35 } },
    spinne: { name: 'Höhlenspinne', hp: 12, def: 13, att: 4, die: '1d6', ini: 4, ep: 12, rang: 2, spezial: { name: 'Giftbiss', art: 'schwer', die: '1d6', status: 'brennend', dauer: 3, chance: 0.4 } },
    raeuber: { name: 'Wegelagerer', hp: 12, def: 12, att: 4, die: '1d6', ini: 1, ep: 10, gold: 8, rang: 2 },
    schuetze: { name: 'Armbrustschütze', hp: 9, def: 12, att: 4, die: '1d8', fern: 1, ini: 2, ep: 11, gold: 8, rang: 2 },
    moorleiche: { name: 'Moorleiche', hp: 14, def: 10, att: 3, die: '1d6', ini: -2, ep: 10, gold: 3, rang: 2 },
    skelett: { name: 'Gerippe', hp: 10, def: 13, att: 4, die: '1d6', ini: 1, ep: 9, gold: 4, rang: 2 },
    irrlicht: { name: 'Irrlicht', hp: 7, def: 15, att: 4, die: '1d6', fern: 1, ini: 5, ep: 11, rang: 2 },
    schleim: { name: 'Kellerschleim', hp: 20, def: 8, att: 3, die: '1d6', ini: -3, ep: 12, rang: 2, spezial: { name: 'Säurewelle', art: 'alle', die: '1d4', chance: 0.3 } },
    kultist: { name: 'Kultist', hp: 10, def: 11, att: 4, die: '1d6', fern: 1, ini: 1, ep: 12, gold: 6, rang: 2, spezial: { name: 'Dunkle Heilung', art: 'heilen', die: '2d6', chance: 0.4 } },
    geist: { name: 'Klagegeist', hp: 15, def: 13, att: 5, die: '1d8', fern: 1, ini: 3, ep: 17, rang: 3, spezial: { name: 'Klageruf', art: 'alle', die: '1d4', status: 'geschwaecht', dauer: 2, chance: 0.35 } },
    oger: { name: 'Oger', hp: 36, def: 11, att: 6, die: '1d10', ini: -1, ep: 24, gold: 14, rang: 4, spezial: { name: 'Keulenhieb', art: 'schwer', die: '2d8', chance: 0.35 } },
    golem: { name: 'Steinwächter', hp: 34, def: 14, att: 5, die: '1d8', ini: -3, ep: 28, rang: 4, boss: 1, spezial: { name: 'Felsfaust', art: 'schwer', die: '2d6', status: 'betaeubt', dauer: 2, chance: 0.35 } },
    hauptmann: { name: 'Räuberhauptfrau', hp: 32, def: 14, att: 6, die: '1d8', ini: 2, ep: 28, gold: 25, rang: 4, boss: 1, spezial: { name: 'Schildformation', art: 'schutz', chance: 0.35 } },
    hexe: { name: 'Schwarzdornhexe', hp: 28, def: 13, att: 5, die: '1d8', fern: 1, ini: 3, ep: 30, gold: 20, rang: 4, boss: 1, spezial: { name: 'Dornensturm', art: 'alle', die: '1d6', status: 'brennend', dauer: 2, chance: 0.4 } },
    ilse: { name: 'Ilse, die Glöcknerin', hp: 40, def: 13, att: 5, die: '1d8', fern: 1, ini: 4, ep: 45, rang: 5, boss: 1, spezial: { name: 'Glockenschlag', art: 'alle', die: '1d6', status: 'geschwaecht', dauer: 2, chance: 0.45 } },
    wyrm: { name: 'Aschenwyrm', hp: 36, def: 13, att: 5, die: '1d8', ini: 2, ep: 55, gold: 60, rang: 6, boss: 1, spezial: { name: 'Glutatem', art: 'alle', die: '1d8', status: 'brennend', dauer: 2, chance: 0.4 } }
  };
  const statusName = { betaeubt: 'betäubt', geschwaecht: 'geschwächt', gesegnet: 'gesegnet', geschuetzt: 'geschützt', brennend: 'leidet', verborgen: 'verborgen', gereizt: 'gereizt', standfest: 'standfest' };
  const statusHilfe = { betaeubt: 'Verliert den nächsten Zug', geschwaecht: '−3 auf Angriffe', gesegnet: '+2 auf Angriffe', geschuetzt: '+3 Verteidigung', brennend: 'Verliert jede Runde 1W4', verborgen: 'Kein Ziel, nächster Treffer kritisch', gereizt: 'Greift die Person an, die herausgefordert hat', standfest: 'Kann gerade nicht betäubt werden' };

  const welten = [
    { id: 'schlick', name: 'Das Schlickland', kulisse: 'moor', text: 'Nebel, Torf und Dörfer, die ihre Schulden im Moor versenken.', haken: ['Eine Deichgräfin zahlt für jede Nacht, in der das Wasser nicht steigt.', 'Im Torf liegt ein Mann, der seit dreihundert Jahren schläft. Heute Morgen hat er die Augen geöffnet.', 'Alle Hunde des Dorfes sitzen am Ufer und starren auf dieselbe Stelle.'] },
    { id: 'ketten', name: 'Die Hängenden Städte', kulisse: 'himmel', text: 'Städte an Ketten über einem Abgrund. Wer fällt, fällt drei Tage.', haken: ['Eine Kette singt. Das tut sie nur, bevor sie reißt.', 'Von unten ist ein Brief heraufgeworfen worden. Niemand lebt dort unten.', 'Ein Lotse verschwindet, und mit ihm die einzige Karte der Windtreppen.'] },
    { id: 'salz', name: 'Salz und Knochen', kulisse: 'wueste', text: 'Ein ausgetrocknetes Meer voller Schiffswracks und alter Götter.', haken: ['Ein Wrack ist seit gestern zehn Meilen gewandert.', 'Der letzte Brunnen von Karrak spricht und verlangt einen Namen.', 'Eine Karawane kommt vollzählig an, aber ohne Schatten.'] },
    { id: 'nachtmarkt', name: 'Der Nachtmarkt von Vell', kulisse: 'stadt', text: 'Intrigen, Masken und Händler, die mit Erinnerungen bezahlen lassen.', haken: ['Jemand hat eure Gesichter gekauft. Sie werden heute Nacht getragen.', 'Die Zunft der Diebe ist bestohlen worden und bittet um Hilfe.', 'Eine Maske wechselt den Besitzer, und jedes Mal stirbt der vorige.'] },
    { id: 'winter', name: 'Der Winterpass', kulisse: 'gipfel', text: 'Eine Herberge, ein Schneesturm und zu wenig Holz. Überleben zählt.', haken: ['Es klopft an der Tür. Ihr seid seit Tagen eingeschneit.', 'Im Gästebuch steht euer Name. Der Eintrag ist vierzig Jahre alt.', 'Das Feuer brennt nur noch, wenn jemand die Wahrheit sagt.'] },
    { id: 'eigen', name: 'Eigene Welt', kulisse: 'wald', text: 'Beschreibe selbst, worum es gehen soll. Jedes Genre ist erlaubt.', haken: [] }
  ];
  const toene = { ausgewogen: 'Ausgewogen', duester: 'Düster', heiter: 'Heiter', ermittlung: 'Rätsel und Ermittlung', kampf: 'Viel Kampf' };
  const kulissen = ['taverne', 'moor', 'wald', 'hoehle', 'ruine', 'stadt', 'gipfel', 'wueste', 'himmel', 'dorf', 'kueste', 'halle'];

  const raetsel = [
    ['Je mehr du von mir nimmst, desto größer werde ich.', ['loch', 'grube'], 'Man gräbt es.'],
    ['Ich habe Städte ohne Häuser, Wälder ohne Bäume und Flüsse ohne Wasser.', ['karte', 'landkarte'], 'Reisende falten mich falsch zusammen.'],
    ['Wer mich macht, will mich nicht. Wer mich kauft, braucht mich nicht. Wer mich braucht, weiß es nicht.', ['sarg'], 'Holz, sechs Bretter.'],
    ['Ich werde nass, während ich trockne.', ['handtuch', 'tuch', 'lappen'], 'Hängt neben der Waschschüssel.'],
    ['Ich spreche ohne Mund und höre ohne Ohren. Der Berg hat mich, der Hof hat mich, die Wiese nicht.', ['echo', 'widerhall'], 'Ruf einmal laut.'],
    ['Du brichst mich, sobald du meinen Namen sagst.', ['stille', 'schweigen', 'ruhe'], 'Morle wünscht sie sich nach Mitternacht.'],
    ['Am Tag habe ich nichts zu tun, nachts lebe ich vom Sterben des Dochts.', ['kerze'], 'Je länger ich lebe, desto kürzer werde ich.'],
    ['Ich gehe jeden Tag um die ganze Welt und bleibe doch über dem Dach.', ['sonne'], 'Schau mittags nicht hinein.'],
    ['Er folgt dir im Licht und verlässt dich im Dunkeln.', ['schatten'], 'Er liegt gerade unter deinem Stuhl.'],
    ['Zwei Brüder wohnen nebeneinander und sehen sich nie.', ['augen', 'auge'], 'Eine Nase steht im Weg.'],
    ['Ich habe Zähne und beiße nie.', ['kamm', 'saege'], 'Vor dem Spiegel nützlich.'],
    ['Gestern war ich morgen, morgen bin ich gestern.', ['heute'], 'Nicht so weit denken.'],
    ['Fütterst du mich, lebe ich. Tränkst du mich, sterbe ich.', ['feuer', 'flamme'], 'Ich sitze gerade darin.'],
    ['Ich habe einen Hals und keinen Kopf.', ['flasche', 'krug'], 'Steht hinter der Theke.'],
    ['Ich komme jede Nacht ungerufen und bin am Morgen fort, ohne gestohlen zu sein.', ['sterne', 'stern', 'mond', 'traum', 'dunkelheit'], 'Bei Wolken siehst du mich nicht.'],
    ['Was gehört dir, aber andere benutzen es öfter?', ['name', 'mein name', 'dein name'], 'Steht oben auf deinem Heldenbogen.'],
    ['Ich falle oft und verletze mich nie.', ['regen', 'schnee', 'nacht'], 'Klopft ans Fenster.'],
    ['Ich habe Blätter und bin kein Baum, einen Rücken und kein Tier.', ['buch'], 'Spielleitungen besitzen zu viele davon.'],
    ['Ich laufe den ganzen Tag und komme nie aus dem Bett.', ['fluss', 'bach', 'strom'], 'Frag die Fische.'],
    ['Einundzwanzig Augen habe ich und sehe nichts.', ['wuerfel', 'w6', 'sechsseiter'], 'Lotte hat zwei davon.'],
    ['Man wirft mich weg, wenn man mich braucht, und holt mich ein, wenn man mich nicht mehr braucht.', ['anker'], 'Schiffe tragen ihn.'],
    ['Ich trage dich, solange du mich trägst.', ['schuhe', 'schuh', 'stiefel'], 'Schau nach unten.'],
    ['Leichter als eine Feder, und doch hält mich niemand lange.', ['atem', 'luft'], 'Tief einatmen.'],
    ['Ich habe einen Schlüsselbart und nie eine Rasur gesehen.', ['schluessel'], 'Er steckt im Schloss.']
  ].map(r => ({ frage: r[0], antwort: r[1], tipp: r[2] }));

  const geruechte = [
    'Im Schlickland läutet nachts eine Glocke. Es gibt dort seit vierzig Jahren keine mehr.',
    'Bis drei Punkte unter dem Zielwert gelingt dir eine Sache trotzdem. Sie kostet dich dann nur etwas.',
    'Gegner zeigen dir, was sie vorhaben. Wer hinsieht, bekommt weniger ab.',
    'Wer sich verborgen hält und dann zuschlägt, trifft dorthin, wo es zählt.',
    'Pitter verkauft Siegelringe. Echt ist keiner, wirksam sind sie alle.',
    'In Deckung zu gehen ist keine Feigheit. Man findet dabei einen Funken wieder.',
    'Zwei, die dasselbe können, helfen einander. Das gibt einen Punkt mehr auf den Wurf.',
    'Die Baronin hat ihr Auge beim Würfeln verloren. Gewonnen hat sie trotzdem.'
  ];
  const namen = {
    vor: ['Runa', 'Bror', 'Tamsin', 'Quill', 'Hedda', 'Jorin', 'Mirl', 'Osk', 'Fenja', 'Tilo', 'Wenna', 'Garrick', 'Isa', 'Lunt', 'Birke', 'Corvin', 'Dagna', 'Emrik', 'Silke', 'Ruck'],
    nach: ['Aschkettel', 'Dorn', 'vom Schilf', 'Krähenfuß', 'Eisenbrot', 'Nachtweide', 'Halbmond', 'Zwirn', 'Torfstecher', 'Glimm', 'Sieben', 'Wetterhahn', 'Kaltwasser', 'Rabenkiel', 'Ohneland', 'Funkenschlag']
  };
  const fertige = [
    { id: 'h1', name: 'Runa Aschkettel', volk: 'zwerg', klasse: 'klinge', attr: { kra: 3, gew: 0, zae: 2, ver: 0, ges: 1, auf: 1 }, skills: ['handwerk'], look: { haut: 1, haar: 3, farbe: 0, bart: 0, augen: 0 }, bio: 'Hat ihre Schmiede verspielt und will sie zurück.' },
    { id: 'h2', name: 'Tamsin Dorn', volk: 'mensch', klasse: 'flamme', attr: { kra: -1, gew: 2, zae: 1, ver: 3, ges: 1, auf: 0 }, skills: ['finger'], look: { haut: 4, haar: 1, farbe: 2, bart: 0, augen: 1 }, bio: 'Von der Akademie geflogen. Das Dach ist auch geflogen.' },
    { id: 'h3', name: 'Quill vom Schilf', volk: 'moorling', klasse: 'naht', attr: { kra: 0, gew: 1, zae: 1, ver: 1, ges: 3, auf: 1 }, skills: ['wahrnehmung'], look: { haut: 0, haar: 4, farbe: 0, bart: 0, augen: 2 }, bio: 'Heilt alles außer Heimweh.' }
  ];
  KL.data = { attrs, skills, voelker, abilities, klassen, items, laden, bestiarium, statusName, statusHilfe, welten, toene, kulissen, raetsel, geruechte, namen, fertige };
})(globalThis);
