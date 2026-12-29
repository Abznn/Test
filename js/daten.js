// Regeldaten nach dem System Reference Document 5.2.1 (CC-BY-4.0), ins Deutsche übertragen.
// Reichweiten und Flächen stehen in Feldern: 1 Feld = 1,5 m.
(function (G) {
  const KB = G.KB = G.KB || {};
  const D = KB.D = {};
  D.attr = { sta: 'Stärke', ges: 'Geschicklichkeit', kon: 'Konstitution', int: 'Intelligenz', wei: 'Weisheit', cha: 'Charisma' };
  D.attrKurz = { sta: 'STÄ', ges: 'GES', kon: 'KON', int: 'INT', wei: 'WEI', cha: 'CHA' };
  D.reihe = ['sta', 'ges', 'kon', 'int', 'wei', 'cha'];
  D.fert = {
    akrobatik: ['Akrobatik', 'ges'], arkane: ['Arkane Kunde', 'int'], athletik: ['Athletik', 'sta'], auftreten: ['Auftreten', 'cha'],
    einschuechtern: ['Einschüchtern', 'cha'], finger: ['Fingerfertigkeit', 'ges'], geschichte: ['Geschichte', 'int'], heilkunde: ['Heilkunde', 'wei'],
    heimlichkeit: ['Heimlichkeit', 'ges'], tiere: ['Mit Tieren umgehen', 'wei'], motiv: ['Motiv erkennen', 'wei'], nachforschen: ['Nachforschungen', 'int'],
    natur: ['Naturkunde', 'int'], religion: ['Religion', 'int'], taeuschen: ['Täuschen', 'cha'], ueberleben: ['Überlebenskunst', 'wei'],
    ueberzeugen: ['Überzeugen', 'cha'], wahrnehmung: ['Wahrnehmung', 'wei']
  };
  D.schaden = { hieb: 'Hiebschaden', stich: 'Stichschaden', wucht: 'Wuchtschaden', feuer: 'Feuerschaden', kaelte: 'Kälteschaden', blitz: 'Blitzschaden', schall: 'Schallschaden', saeure: 'Säureschaden', gift: 'Giftschaden', nekrotisch: 'nekrotischer Schaden', gleissend: 'gleißender Schaden', energie: 'Energieschaden', psychisch: 'psychischer Schaden' };
  // Zustände. ks: kampfunfähig, kein Zug.
  D.zust = {
    blind: ['Blind', 'Angriffe mit Nachteil, Gegner haben Vorteil.'], bezaubert: ['Bezaubert', 'Kann die Quelle nicht angreifen.'], gelaehmt: ['Gelähmt', 'Kein Zug, Nahkampftreffer sind kritisch.', 1],
    veraengstigt: ['Verängstigt', 'Nachteil, solange die Quelle zu sehen ist.'], gepackt: ['Gepackt', 'Bewegung 0. Befreien kostet eine Aktion.'], liegend: ['Liegend', 'Aufstehen kostet halbe Bewegung.'],
    vergiftet: ['Vergiftet', 'Nachteil auf Angriffe und Proben.'], festgesetzt: ['Festgesetzt', 'Bewegung 0, Angriffe mit Nachteil.'], betaeubt: ['Betäubt', 'Kein Zug, Gegner haben Vorteil.', 1],
    bewusstlos: ['Bewusstlos', 'Kein Zug, Nahkampftreffer sind kritisch.', 1], kampfunfaehig: ['Kampfunfähig', 'Keine Aktionen.', 1], unsichtbar: ['Unsichtbar', 'Eigene Angriffe mit Vorteil, fremde mit Nachteil.'],
    versteinert: ['Versteinert', 'Zu Stein geworden.', 1], taub: ['Taub', 'Hört nichts.'],
    versteckt: ['Versteckt', 'Der nächste Angriff hat Vorteil.'], ausweichen: ['Ausweichen', 'Angriffe gegen dich mit Nachteil.'], segen: ['Gesegnet', '+1W4 auf Angriffe und Rettungswürfe.'],
    fluch: ['Verderben', '−1W4 auf Angriffe und Rettungswürfe.'], glaubensschild: ['Schild des Glaubens', '+2 RK.'], schild: ['Schild', '+5 RK bis zu deinem nächsten Zug.'],
    verhext: ['Verhext', '+1W6 nekrotischer Schaden durch dich.'], markiert: ['Zeichen des Jägers', '+1W6 Energieschaden durch dich.'], feenfeuer: ['Feenfeuer', 'Angriffe dagegen mit Vorteil.'],
    angreifbar: ['Bloßgestellt', 'Der nächste Angriff dagegen hat Vorteil.'], ausgelaugt: ['Ausgelaugt', 'Nachteil beim nächsten Angriff.'], verlangsamt: ['Verlangsamt', 'Weniger Bewegung.'],
    hast: ['Hast', '+2 RK, doppelte Bewegung, eine Aktion mehr.'], verschwommen: ['Verschwommen', 'Angriffe gegen dich mit Nachteil.'], spiegelbilder: ['Spiegelbilder', 'Trugbilder fangen Treffer ab.'],
    rausch: ['Kampfrausch', 'Mehr Schaden, Resistenz gegen Hieb, Stich und Wucht.'], gunst: ['Göttliche Gunst', '+1W4 gleißender Schaden mit Waffen.'], heldenmut: ['Heldenmut', 'Temporäre TP je Zug, keine Angst.'],
    magierruestung: ['Magierrüstung', 'RK 13 + GES.'], rinde: ['Rindenhaut', 'RK mindestens 17.'], shillelagh: ['Shillelagh', 'Der Stab schlägt mit deiner Zauberkraft.'], tiergestalt: ['Tiergestalt', 'Du trägst die Gestalt eines Tieres.'],
    heiligewaffe: ['Heilige Waffe', 'Charisma auf Angriffswürfe.'], angeboren: ['Angeborene Zauberei', '+1 Zauber-SG, Vorteil bei Zauberangriffen.'], brennt: ['Brennt', 'Feuerschaden zu Zugbeginn.'],
    keinereaktion: ['Überrumpelt', 'Keine Reaktion.'], verbannt: ['Verbannt', 'Nicht auf dieser Ebene.', 1], steinhaut: ['Steinhaut', 'Resistenz gegen Hieb, Stich und Wucht.'], todesschutz: ['Todesschutz', 'Fällt einmal auf 1 TP statt auf 0.'],
    feuerschild: ['Feuerschild', 'Wer dich im Nahkampf trifft, verbrennt sich.'], vertrieben: ['Vertrieben', 'Flieht vor dir.'], fliegen: ['Fliegen', 'Bewegung 12 Felder in der Luft.'], geschaerft: ['Magische Waffe', '+1 auf Angriff und Schaden.'],
    geisterwaffe: ['Waffe des Glaubens', 'Bonusaktion: Angriff mit der Geisterwaffe.'], ruecksichtslos: ['Rücksichtslos', 'Du greifst mit Vorteil an und wirst mit Vorteil angegriffen.'], schrumm: ['Erschöpft', 'Geschwächt.'], inspiriert: ['Bardische Inspiration', 'Ein Würfel für den nächsten Angriff oder Rettungswurf.'],
    unverwundbar: ['Schutz vor Gut und Böse', 'Übernatürliche Wesen greifen dich mit Nachteil an.'], zielen: ['Ruhiges Zielen', 'Vorteil beim nächsten Angriff.'], todesblick: ['Verkühlt', 'Kann keine TP zurückgewinnen.']
  };
  D.xpStufe = [0, 0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000];
  D.maxStufe = 10;
  // EP-Budget je Figur und Stufe: leicht, mittel, schwer
  D.budget = [null, [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100]];

  D.voelker = {
    mensch: { n: 'Mensch', tempo: 6, zuege: ['Findig: nach jeder langen Rast heroische Inspiration', 'Geschickt: eine Fertigkeit mehr', 'Vielseitig: ein Herkunftstalent mehr'] },
    elf: { n: 'Elf', w: 'Elfe', tempo: 6, dunkel: 12, zuege: ['Dunkelsicht 18 m', 'Feenblut: Vorteil gegen Bezauberung', 'Geschärfte Sinne: geübt in Wahrnehmung', 'Trance: vier Stunden Rast genügen'], linien: { hochelf: 'Hochelf', waldelf: 'Waldelf', drow: 'Drow' } },
    zwerg: { n: 'Zwerg', w: 'Zwergin', tempo: 6, dunkel: 24, res: ['gift'], zuege: ['Dunkelsicht 36 m', 'Zwergische Unverwüstlichkeit: Resistenz gegen Gift, Vorteil gegen Vergiftung', 'Zwergische Zähigkeit: 1 TP mehr je Stufe', 'Steingespür'] },
    halbling: { n: 'Halbling', tempo: 6, zuege: ['Tapfer: Vorteil gegen Angst', 'Halblingsglück: eine gewürfelte 1 auf dem W20 wird wiederholt', 'Flink: bewegt sich durch Felder größerer Wesen'] },
    gnom: { n: 'Gnom', w: 'Gnomin', tempo: 6, dunkel: 12, zuege: ['Dunkelsicht 18 m', 'Gnomische Gerissenheit: Vorteil auf INT-, WEI- und CHA-Rettungswürfe'] },
    goliath: { n: 'Goliath', tempo: 7, zuege: ['Riesenerbe: Steinausdauer senkt erlittenen Schaden um 1W12 + KON', 'Kräftiger Körperbau: Vorteil beim Befreien', 'Tempo 10,5 m'] },
    ork: { n: 'Ork', tempo: 6, dunkel: 24, zuege: ['Dunkelsicht 36 m', 'Adrenalinschub: Spurt als Bonusaktion und temporäre TP', 'Unerbittliche Ausdauer: einmal je langer Rast 1 TP statt 0'] },
    tiefling: { n: 'Tiefling', tempo: 6, dunkel: 12, res: ['feuer'], zuege: ['Dunkelsicht 18 m', 'Infernalisches Erbe: Resistenz gegen Feuer, Zaubertrick Feuerpfeil', 'Jenseitige Präsenz: Zaubertrick Thaumaturgie'], trick: ['feuerpfeil', 'thaumaturgie'] },
    drachenbluetig: { n: 'Drachenblütiger', w: 'Drachenblütige', tempo: 6, dunkel: 12, zuege: ['Odemangriff: 4,5-m-Kegel statt eines Angriffs', 'Schadensresistenz nach Ahnenlinie', 'Dunkelsicht 18 m'], ahnen: { rot: 'feuer', gold: 'feuer', messing: 'feuer', blau: 'blitz', bronze: 'blitz', schwarz: 'saeure', kupfer: 'saeure', gruen: 'gift', weiss: 'kaelte', silber: 'kaelte' } }
  };
  D.talente = {
    wachsam: ['Wachsam', 'Übungsbonus auf Initiative'], wild: ['Wilder Angreifer', 'Einmal je Zug Waffenschaden zweimal würfeln, besseren Wurf nehmen'],
    magie: ['Magiekundiger', 'Zwei Zaubertricks mehr'], geschickt: ['Geschickt', 'Drei Fertigkeiten mehr']
  };

  // Meisterschaft: was ein Treffer (oder Fehlschlag) mit dieser Waffe zusätzlich bewirkt
  D.meister = { auslaugen: ['Auslaugen', 'Ziel hat Nachteil beim nächsten Angriff'], einkerben: ['Einkerben', 'Zweiter leichter Angriff kostet keine Bonusaktion'], plagen: ['Plagen', 'Vorteil beim nächsten Angriff auf das Ziel'], spalten: ['Spalten', 'Trifft ein zweites Ziel daneben'], stossen: ['Stoßen', 'Ziel wird 3 m weggestoßen'], streifen: ['Streifen', 'Auch ein Fehlschlag macht Schaden'], umstossen: ['Umstoßen', 'Ziel kann umfallen'], verlangsamen: ['Verlangsamen', 'Ziel ist 3 m langsamer'] };
  const W = (n, w, t, m, preis, o) => Object.assign({ n, art: 'waffe', w, t, m, preis }, o || {});
  // l leicht, f Finesse, zh zweihändig, v vielseitig (Schaden mit zwei Händen), wurf/fern Reichweite, s schwer, krieg Kriegswaffe, rw Reichweite im Nahkampf
  D.ding = {
    dolch: W('Dolch', '1d4', 'stich', 'einkerben', 2, { l: 1, f: 1, wurf: [4, 12] }), keule: W('Knüppel', '1d4', 'wucht', 'verlangsamen', 0, { l: 1 }), kampfstab: W('Kampfstab', '1d6', 'wucht', 'umstossen', 0, { v: '1d8', stab: 1 }),
    handaxt: W('Handaxt', '1d6', 'hieb', 'plagen', 5, { l: 1, wurf: [4, 12] }), wurfspeer: W('Wurfspeer', '1d6', 'stich', 'verlangsamen', 1, { wurf: [6, 24] }), speer: W('Speer', '1d6', 'stich', 'auslaugen', 1, { v: '1d8', wurf: [4, 12] }),
    streitkolben: W('Streitkolben', '1d6', 'wucht', 'auslaugen', 5), sichel: W('Sichel', '1d4', 'hieb', 'einkerben', 1, { l: 1 }), leichterhammer: W('Leichter Hammer', '1d4', 'wucht', 'einkerben', 2, { l: 1, wurf: [4, 12] }),
    kurzbogen: W('Kurzbogen', '1d6', 'stich', 'plagen', 25, { zh: 1, fern: [16, 64] }), leichtearmbrust: W('Leichte Armbrust', '1d8', 'stich', 'verlangsamen', 25, { zh: 1, fern: [16, 64], laden: 1 }), schleuder: W('Schleuder', '1d4', 'wucht', 'verlangsamen', 0, { fern: [6, 24] }),
    langschwert: W('Langschwert', '1d8', 'hieb', 'auslaugen', 15, { v: '1d10', krieg: 1 }), kurzschwert: W('Kurzschwert', '1d6', 'stich', 'plagen', 10, { l: 1, f: 1, krieg: 1 }), krummsaebel: W('Krummsäbel', '1d6', 'hieb', 'einkerben', 25, { l: 1, f: 1, krieg: 1 }),
    rapier: W('Rapier', '1d8', 'stich', 'plagen', 25, { f: 1, krieg: 1 }), zweihandschwert: W('Zweihandschwert', '2d6', 'hieb', 'streifen', 50, { zh: 1, s: 1, krieg: 1 }), zweihandaxt: W('Zweihandaxt', '1d12', 'hieb', 'spalten', 30, { zh: 1, s: 1, krieg: 1 }),
    streitaxt: W('Streitaxt', '1d8', 'hieb', 'umstossen', 10, { v: '1d10', krieg: 1 }), kriegshammer: W('Kriegshammer', '1d8', 'wucht', 'stossen', 15, { v: '1d10', krieg: 1 }), schlaegel: W('Schlägel', '2d6', 'wucht', 'umstossen', 10, { zh: 1, s: 1, krieg: 1 }),
    morgenstern: W('Morgenstern', '1d8', 'stich', 'auslaugen', 15, { krieg: 1 }), flegel: W('Flegel', '1d8', 'wucht', 'auslaugen', 10, { krieg: 1 }), hellebarde: W('Hellebarde', '1d10', 'hieb', 'spalten', 20, { zh: 1, s: 1, krieg: 1, rw: 2 }), gleve: W('Gleve', '1d10', 'hieb', 'streifen', 20, { zh: 1, s: 1, krieg: 1, rw: 2 }),
    langbogen: W('Langbogen', '1d8', 'stich', 'verlangsamen', 50, { zh: 1, s: 1, krieg: 1, fern: [30, 120] }), schwerearmbrust: W('Schwere Armbrust', '1d10', 'stich', 'stossen', 50, { zh: 1, s: 1, krieg: 1, fern: [20, 80], laden: 1 }),
    lederruestung: { n: 'Lederrüstung', art: 'ruestung', rk: 11, kl: 'leicht', preis: 10 }, beschlagen: { n: 'Beschlagene Lederrüstung', art: 'ruestung', rk: 12, kl: 'leicht', preis: 45 }, fell: { n: 'Fellrüstung', art: 'ruestung', rk: 12, kl: 'mittel', preis: 10 },
    kettenhemd: { n: 'Kettenhemd', art: 'ruestung', rk: 13, kl: 'mittel', preis: 50 }, schuppen: { n: 'Schuppenpanzer', art: 'ruestung', rk: 14, kl: 'mittel', laut: 1, preis: 50 }, brustplatte: { n: 'Brustplatte', art: 'ruestung', rk: 14, kl: 'mittel', preis: 400 }, halbplatte: { n: 'Halbplattenrüstung', art: 'ruestung', rk: 15, kl: 'mittel', laut: 1, preis: 750 },
    kettenpanzer: { n: 'Kettenpanzer', art: 'ruestung', rk: 16, kl: 'schwer', laut: 1, sta: 13, preis: 75 }, schienenpanzer: { n: 'Schienenpanzer', art: 'ruestung', rk: 17, kl: 'schwer', laut: 1, sta: 15, preis: 200 }, plattenpanzer: { n: 'Plattenpanzer', art: 'ruestung', rk: 18, kl: 'schwer', laut: 1, sta: 15, preis: 1500 },
    schild: { n: 'Schild', art: 'schild', rk: 2, preis: 10 },
    heiltrank: { n: 'Heiltrank', art: 'trank', heil: '2d4+2', preis: 50, tx: 'Heilt 2W4 + 2 TP, Bonusaktion.' }, gheiltrank: { n: 'Großer Heiltrank', art: 'trank', heil: '4d4+4', preis: 200, tx: 'Heilt 4W4 + 4 TP, Bonusaktion.' }, gegengift: { n: 'Gegengift', art: 'trank', gegengift: 1, preis: 50, tx: 'Beendet eine Vergiftung.' },
    alchemistenfeuer: { n: 'Alchemistenfeuer', art: 'wurf', w: '1d4', t: 'feuer', brennt: 1, preis: 50, tx: 'Wurf 6 m, setzt das Ziel in Brand.' }, saeure: { n: 'Säurefläschchen', art: 'wurf', w: '2d6', t: 'saeure', preis: 25, tx: 'Wurf 6 m, 2W6 Säureschaden.' }, weihwasser: { n: 'Weihwasser', art: 'wurf', w: '2d8', t: 'gleissend', heilig: 1, preis: 25, tx: 'Wurf 6 m, 2W8 gegen Untote und Unholde.' },
    seil: { n: 'Seil', art: 'kram', preis: 1 }, fackel: { n: 'Fackel', art: 'kram', preis: 0 }, dietriche: { n: 'Diebeswerkzeug', art: 'kram', preis: 25 }, heilertasche: { n: 'Heilertasche', art: 'kram', preis: 5 }, rationen: { n: 'Rationen', art: 'kram', preis: 0 }, zauberbuch: { n: 'Zauberbuch', art: 'kram', preis: 50 }, fokus: { n: 'Zauberfokus', art: 'kram', preis: 10 }, symbol: { n: 'Heiliges Symbol', art: 'kram', preis: 5 }, instrument: { n: 'Laute', art: 'kram', preis: 35 }, brecheisen: { n: 'Brecheisen', art: 'kram', preis: 2 }, laterne: { n: 'Laterne', art: 'kram', preis: 5 }
  };

  const voll = [null, [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2]];
  const halb = [null, [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2]];
  const pakt = [null, [1], [2], [0, 2], [0, 2], [0, 0, 2], [0, 0, 2], [0, 0, 0, 2], [0, 0, 0, 2], [0, 0, 0, 0, 2], [0, 0, 0, 0, 2]];
  const prep = [0, 4, 5, 6, 7, 9, 10, 11, 12, 14, 15], prepH = [0, 2, 3, 4, 5, 6, 6, 7, 7, 9, 9];
  const ALLE = Object.keys(D.fert);
  const M = (st, id, n, tx) => ({ st, id, n, tx });
  const ASI = st => M(st, 'asi' + st, 'Attributswerterhöhung', '+2 auf ein Attribut oder +1 auf zwei.');
  // pr: Reihenfolge der Attribute. zt: Zaubertricks je Stufe. vz: vorbereitete Zauber je Stufe.
  D.klassen = {
    barbar: {
      n: 'Barbar', w: 'Barbarin', tw: 12, rett: ['sta', 'kon'], pr: ['sta', 'kon', 'ges', 'wei', 'cha', 'int'], fz: 2, f: ['athletik', 'wahrnehmung', 'ueberleben', 'einschuechtern', 'natur', 'tiere'], ru: ['leicht', 'mittel', 'schild'], krieg: 1,
      start: ['zweihandaxt', 'handaxt*4', 'seil', 'rationen*5'], gold: 15,
      m: [M(1, 'rausch', 'Kampfrausch', 'Bonusaktion: mehr Schaden mit Stärke, Resistenz gegen Hieb, Stich und Wucht, Vorteil auf Stärkewürfe.'), M(1, 'ungeruestet', 'Ungerüstete Verteidigung', 'Ohne Rüstung RK 10 + GES + KON.'), M(2, 'gefahr', 'Gefahrengespür', 'Vorteil auf GES-Rettungswürfe.'), M(2, 'ruecksichtslos', 'Rücksichtsloser Angriff', 'Vorteil auf Stärkeangriffe, dafür haben Gegner Vorteil gegen dich.'), M(3, 'raserei', 'Pfad des Berserkers: Raserei', 'Im Rausch und rücksichtslos: der erste Treffer je Zug macht 2W6 mehr Schaden.'), ASI(4), M(5, 'zusatz', 'Zusätzlicher Angriff', 'Zwei Angriffe je Angriffsaktion.'), M(5, 'schnell', 'Schnelle Bewegung', '3 m mehr Tempo.'), M(6, 'blindwut', 'Blindwütige Raserei', 'Im Rausch weder bezaubert noch verängstigt.'), M(7, 'instinkt', 'Wilder Instinkt', 'Vorteil auf Initiative.'), ASI(8)]
    },
    barde: {
      n: 'Barde', w: 'Bardin', tw: 8, rett: ['ges', 'cha'], pr: ['cha', 'ges', 'kon', 'int', 'wei', 'sta'], fz: 3, f: ['auftreten', 'ueberzeugen', 'taeuschen', 'motiv', 'akrobatik'].concat(ALLE), ru: ['leicht'], za: 'cha', slots: voll, zt: [0, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4], vz: prep,
      start: ['lederruestung', 'dolch*2', 'leichtearmbrust', 'instrument', 'rationen*3'], gold: 19,
      zl: ['spott', 'sternenlicht', 'taschenspiel', 'illusion', 'heilwort', 'fluestern', 'feenfeuer', 'gelaechter', 'bezaubern', 'schlaf', 'donnerwoge', 'wundenheilen', 'unsichtbar', 'personhalten', 'spiegelbilder', 'zerbersten', 'hypno', 'furcht', 'magiebannen', 'guntn', 'verwirrung', 'monsterhalten', 'massenheilung', 'genesung', 'hilfe'],
      m: [M(1, 'inspiration', 'Bardische Inspiration', 'Bonusaktion: ein Würfel auf den nächsten Angriff oder Rettungswurf. Im Einzelspiel auch für dich selbst.'), M(2, 'expertise', 'Expertise', 'Doppelter Übungsbonus auf zwei Fertigkeiten.'), M(2, 'alleskoenner', 'Alleskönner', 'Halber Übungsbonus auf ungeübte Fertigkeiten.'), M(3, 'worte', 'Kolleg des Wissens: Schneidende Worte', 'Reaktion: zieht einen Inspirationswürfel vom Angriffswurf eines Gegners ab.'), ASI(4), M(5, 'quell', 'Quell der Inspiration', 'Inspiration kommt schon nach kurzer Rast zurück.'), ASI(8)]
    },
    druide: {
      n: 'Druide', w: 'Druidin', tw: 8, rett: ['int', 'wei'], pr: ['wei', 'kon', 'ges', 'int', 'cha', 'sta'], fz: 2, f: ['natur', 'wahrnehmung', 'ueberleben', 'tiere', 'heilkunde', 'motiv', 'arkane', 'religion'], ru: ['leicht', 'schild'], za: 'wei', slots: voll, zt: [0, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5], vz: prep,
      start: ['lederruestung', 'schild', 'kampfstab', 'sichel', 'fokus', 'rationen*3'], gold: 9,
      zl: ['shillelagh', 'flamme', 'sternenlicht', 'druidenkunst', 'fuehrung', 'wundenheilen', 'verstricken', 'feenfeuer', 'heilwort', 'donnerwoge', 'eismesser', 'guteberen', 'mondstrahl', 'flammenkugel', 'rindenhaut', 'dornen', 'metall', 'blitzeruf', 'tiere', 'magiebannen', 'eissturm', 'feuerwand', 'steinhaut', 'massenheilung', 'kaeltekegel', 'insekten', 'genesung', 'personhalten'],
      m: [M(1, 'ordnung', 'Urtümliche Ordnung: Magier', 'Ein Zaubertrick mehr, WEI auf Arkane Kunde und Naturkunde.'), M(2, 'tiergestalt', 'Tiergestalt', 'Bonusaktion: Du wirst Wolf, Panther oder Bär und erhältst temporäre TP.'), M(3, 'landhilfe', 'Zirkel des Landes: Hilfe des Landes', 'Eine Tiergestalt opfern: 2W6 Schaden in 3 m Umkreis und 2W6 TP für dich.'), ASI(4), M(7, 'zorn', 'Elementarer Zorn', 'WEI auf den Schaden deiner Zaubertricks.'), ASI(8)]
    },
    hexenmeister: {
      n: 'Hexenmeister', w: 'Hexenmeisterin', tw: 8, rett: ['wei', 'cha'], pr: ['cha', 'kon', 'ges', 'wei', 'int', 'sta'], fz: 2, f: ['arkane', 'taeuschen', 'einschuechtern', 'geschichte', 'nachforschen', 'natur', 'religion'], ru: ['leicht'], za: 'cha', slots: pakt, kurz: 1, zt: [0, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4], vz: [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10],
      start: ['lederruestung', 'dolch*2', 'sichel', 'fokus', 'rationen*3'], gold: 15,
      zl: ['schaurig', 'kaltehand', 'taschenspiel', 'illusion', 'verhexen', 'tadel', 'verderben', 'bezaubern', 'schutzgutboese', 'unsichtbar', 'nebelschritt', 'personhalten', 'spiegelbilder', 'gegenzauber', 'vampirgriff', 'furcht', 'hypno', 'verdorren', 'verbannung', 'dimensionstuer', 'monsterhalten'],
      m: [M(1, 'paktmagie', 'Paktmagie', 'Wenige Zauberplätze, aber alle kommen nach kurzer Rast zurück.'), M(1, 'schattenruestung', 'Anrufung: Rüstung der Schatten', 'Magierrüstung auf dich, so oft du willst.'), M(2, 'schmerzstrahl', 'Anrufung: Schmerzhafter Strahl', 'CHA auf jeden Treffer mit Schauriger Strahl.'), M(2, 'stossstrahl', 'Anrufung: Abstoßender Strahl', 'Schauriger Strahl stößt das Ziel 3 m weg.'), M(2, 'gerissen', 'Magische Gerissenheit', 'Einmal je langer Rast die Hälfte der Paktplätze zurückholen.'), M(3, 'segendunkel', 'Schutzherr Unhold: Segen des Dunklen', 'Fällt ein Gegner, erhältst du CHA + Stufe temporäre TP.'), ASI(4), ASI(8)]
    },
    kaempfer: {
      n: 'Kämpfer', w: 'Kämpferin', tw: 10, rett: ['sta', 'kon'], pr: ['sta', 'kon', 'ges', 'wei', 'cha', 'int'], fz: 2, f: ['athletik', 'wahrnehmung', 'einschuechtern', 'akrobatik', 'ueberleben', 'motiv', 'geschichte', 'ueberzeugen', 'tiere'], ru: ['leicht', 'mittel', 'schwer', 'schild'], krieg: 1,
      start: ['kettenpanzer', 'zweihandschwert', 'flegel', 'schild', 'wurfspeer*8', 'rationen*5'], fern: ['beschlagen', 'langbogen', 'krummsaebel', 'kurzschwert', 'rationen*5'], gold: 8,
      m: [M(1, 'stil', 'Kampfstil', 'Bonus passend zu deiner Bewaffnung.'), M(1, 'schnaufen', 'Durchschnaufen', 'Bonusaktion: 1W10 + Stufe TP zurück.'), M(2, 'tatendrang', 'Tatendrang', 'Einmal je Rast eine zweite Aktion im selben Zug.'), M(3, 'champion', 'Champion: Verbesserter kritischer Treffer', 'Kritisch schon bei 19.'), M(3, 'athlet', 'Champion: Bemerkenswerter Athlet', 'Vorteil auf Initiative und Athletik.'), ASI(4), M(5, 'zusatz', 'Zusätzlicher Angriff', 'Zwei Angriffe je Angriffsaktion.'), ASI(6), ASI(8), M(9, 'unbeugsam', 'Unbeugsam', 'Einmal je langer Rast einen misslungenen Rettungswurf wiederholen.')]
    },
    kleriker: {
      n: 'Kleriker', w: 'Klerikerin', tw: 8, rett: ['wei', 'cha'], pr: ['wei', 'kon', 'sta', 'cha', 'ges', 'int'], fz: 2, f: ['religion', 'heilkunde', 'motiv', 'geschichte', 'ueberzeugen'], ru: ['leicht', 'mittel', 'schwer', 'schild'], krieg: 1, za: 'wei', slots: voll, zt: [0, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5], vz: prep,
      start: ['kettenhemd', 'schild', 'streitkolben', 'symbol', 'rationen*3'], gold: 7,
      zl: ['heiligeflamme', 'licht', 'fuehrung', 'thaumaturgie', 'wundenheilen', 'geschoss_licht', 'segnen', 'heilwort', 'glaubensschild', 'wundenschlagen', 'befehl', 'waffeglaube', 'hilfe', 'personhalten', 'genesung', 'geisterwaechter', 'massenheilwort', 'wiederbeleben', 'magiebannen', 'verbannung', 'todesschutz', 'flammenschlag', 'massenheilung', 'insekten', 'verderben'],
      m: [M(1, 'beschuetzer', 'Göttliche Ordnung: Beschützer', 'Geübt mit Kriegswaffen und schwerer Rüstung.'), M(2, 'funke', 'Göttliche Macht: Göttlicher Funke', 'Aktion: 1W8 + WEI heilen oder schaden, 9 m.'), M(2, 'vertreiben', 'Göttliche Macht: Untote vertreiben', 'Untote in 9 m fliehen bei misslungenem WEI-Rettungswurf.'), M(3, 'leben', 'Domäne des Lebens', 'Heilzauber mit Zauberplatz heilen 2 + Grad TP mehr.'), ASI(4), M(5, 'verbrennen', 'Untote verbrennen', 'Vertriebene Untote nehmen gleißenden Schaden.'), M(7, 'gesegnet', 'Gesegnete Schläge', 'Einmal je Zug 1W8 gleißender Schaden mehr mit Waffe oder Zaubertrick.'), ASI(8)]
    },
    magier: {
      n: 'Magier', w: 'Magierin', tw: 6, rett: ['int', 'wei'], pr: ['int', 'kon', 'ges', 'wei', 'cha', 'sta'], fz: 2, f: ['arkane', 'nachforschen', 'geschichte', 'motiv', 'heilkunde', 'natur', 'religion'], ru: [], za: 'int', slots: voll, zt: [0, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5], vz: prep,
      start: ['kampfstab', 'dolch*2', 'zauberbuch', 'fokus', 'rationen*3'], gold: 5,
      zl: ['feuerpfeil', 'licht', 'magierhand', 'kaeltestrahl', 'illusion', 'geschoss', 'magierruestung', 'schild_z', 'schlaf', 'donnerwoge', 'brennendehaende', 'sengstrahl', 'nebelschritt', 'spinnennetz', 'spiegelbilder', 'feuerball', 'gegenzauber', 'hast', 'fliegen', 'hypno', 'eissturm', 'feuerwand', 'verbannung', 'dimensionstuer', 'kaeltekegel', 'monsterhalten', 'todeswolke', 'magieentdecken'],
      m: [M(1, 'erholung', 'Arkane Erholung', 'Einmal am Tag nach kurzer Rast Zauberplätze zurückholen.'), M(2, 'gelehrt', 'Gelehrt', 'Expertise in Arkaner Kunde.'), M(3, 'potent', 'Hervorrufer: Potenter Zaubertrick', 'Zaubertricks machen auch bei Fehlschlag halben Schaden.'), ASI(4), M(6, 'formen', 'Zauber formen', 'Verbündete nehmen durch deine Flächenzauber keinen Schaden.'), ASI(8), M(10, 'hervorrufung', 'Machtvolle Hervorrufung', 'INT auf den Schaden deiner Schadenszauber.')]
    },
    moench: {
      n: 'Mönch', w: 'Mönchin', tw: 8, rett: ['sta', 'ges'], pr: ['ges', 'wei', 'kon', 'sta', 'int', 'cha'], fz: 2, f: ['akrobatik', 'heimlichkeit', 'athletik', 'motiv', 'geschichte', 'religion'], ru: [],
      start: ['speer', 'dolch*5', 'seil', 'rationen*5'], gold: 11,
      m: [M(1, 'kampfkunst', 'Kampfkunst', 'Unbewaffnet 1W6 mit GES, dazu ein Schlag als Bonusaktion.'), M(1, 'ungeruestet', 'Ungerüstete Verteidigung', 'Ohne Rüstung RK 10 + GES + WEI.'), M(2, 'fokus', 'Fokus', 'Fokuspunkte für Schlaghagel, Geduldige Verteidigung und Schritt des Windes.'), M(2, 'schnell', 'Ungerüstete Bewegung', '3 m mehr Tempo, später mehr.'), M(3, 'ablenken', 'Angriffe ablenken', 'Reaktion: senkt Schaden um 1W10 + GES + Stufe.'), M(3, 'offenehand', 'Krieger der offenen Hand', 'Treffer aus dem Schlaghagel werfen das Ziel um.'), ASI(4), M(5, 'zusatz', 'Zusätzlicher Angriff', 'Zwei Angriffe je Angriffsaktion.'), M(5, 'betaeuben', 'Betäubender Schlag', 'Einmal je Zug, 1 Fokus: Das Ziel kann betäubt werden.'), M(7, 'entrinnen', 'Entrinnen', 'Kein Schaden bei gelungenem GES-Rettungswurf gegen Flächen.'), ASI(8)]
    },
    paladin: {
      n: 'Paladin', w: 'Paladinin', tw: 10, rett: ['wei', 'cha'], pr: ['sta', 'cha', 'kon', 'wei', 'ges', 'int'], fz: 2, f: ['ueberzeugen', 'religion', 'athletik', 'motiv', 'einschuechtern', 'heilkunde'], ru: ['leicht', 'mittel', 'schwer', 'schild'], krieg: 1, za: 'cha', slots: halb, vz: prepH,
      start: ['kettenpanzer', 'schild', 'langschwert', 'wurfspeer*6', 'symbol', 'rationen*3'], gold: 9,
      zl: ['glaubensschild', 'gunst', 'segnen', 'wundenheilen', 'heldenmut', 'sengendesmite', 'hilfe', 'magischewaffe', 'leuchtendesmite', 'genesung', 'wiederbeleben', 'magiebannen', 'schutzgutboese'],
      m: [M(1, 'handauflegen', 'Handauflegen', 'Bonusaktion: heilt aus einem Vorrat von 5 TP je Stufe.'), M(2, 'stil', 'Kampfstil', 'Bonus passend zu deiner Bewaffnung.'), M(2, 'smite', 'Göttliches Niederstrecken', 'Nach einem Treffer: 2W8 gleißender Schaden mehr, einmal je langer Rast kostenlos.'), M(3, 'heiligewaffe', 'Eid der Hingabe: Heilige Waffe', 'Göttliche Macht: CHA auf Angriffswürfe, 10 Minuten.'), ASI(4), M(5, 'zusatz', 'Zusätzlicher Angriff', 'Zwei Angriffe je Angriffsaktion.'), M(6, 'aura', 'Aura des Schutzes', 'CHA auf alle Rettungswürfe, auch für Verbündete in 3 m.'), M(7, 'auraeid', 'Aura der Hingabe', 'Du kannst nicht bezaubert werden.'), ASI(8), M(10, 'auramut', 'Aura des Mutes', 'Du kannst nicht verängstigt werden.')]
    },
    schurke: {
      n: 'Schurke', w: 'Schurkin', tw: 8, rett: ['ges', 'int'], pr: ['ges', 'kon', 'int', 'wei', 'cha', 'sta'], fz: 4, f: ['heimlichkeit', 'finger', 'wahrnehmung', 'taeuschen', 'akrobatik', 'nachforschen', 'motiv', 'ueberzeugen', 'einschuechtern', 'athletik'], ru: ['leicht'], leichtkrieg: 1,
      start: ['lederruestung', 'kurzschwert', 'dolch*2', 'kurzbogen', 'dietriche', 'rationen*3'], gold: 8,
      m: [M(1, 'expertise', 'Expertise', 'Doppelter Übungsbonus auf zwei Fertigkeiten.'), M(1, 'hinterhalt', 'Hinterhältiger Angriff', 'Einmal je Zug Zusatzschaden, wenn du Vorteil hast oder ein Verbündeter neben dem Ziel steht.'), M(2, 'raffiniert', 'Raffinierte Aktion', 'Spurten, Lösen oder Verstecken als Bonusaktion.'), M(3, 'zielen', 'Ruhiges Zielen', 'Bonusaktion: Vorteil beim nächsten Angriff, dafür keine Bewegung.'), M(3, 'flinkehaende', 'Dieb: Flinke Hände', 'Gegenstände benutzen als Bonusaktion.'), ASI(4), M(5, 'unglaublich', 'Unglaubliches Ausweichen', 'Reaktion: halbiert den Schaden eines Treffers.'), M(6, 'expertise2', 'Expertise', 'Zwei weitere Fertigkeiten.'), M(7, 'entrinnen', 'Entrinnen', 'Kein Schaden bei gelungenem GES-Rettungswurf gegen Flächen.'), M(7, 'zuverlaessig', 'Zuverlässiges Talent', 'Geübte Proben würfeln mindestens 10.'), ASI(8), ASI(10)]
    },
    waldlaeufer: {
      n: 'Waldläufer', w: 'Waldläuferin', tw: 10, rett: ['sta', 'ges'], pr: ['ges', 'wei', 'kon', 'sta', 'int', 'cha'], fz: 3, f: ['ueberleben', 'wahrnehmung', 'heimlichkeit', 'natur', 'tiere', 'athletik', 'motiv', 'nachforschen'], ru: ['leicht', 'mittel', 'schild'], krieg: 1, za: 'wei', slots: halb, vz: prepH,
      start: ['beschlagen', 'langbogen', 'krummsaebel', 'kurzschwert', 'rationen*5', 'seil'], gold: 7,
      zl: ['markieren', 'wundenheilen', 'fesselschlag', 'verstricken', 'guteberen', 'dornen', 'rindenhaut', 'hilfe', 'genesung', 'tiere', 'magiebannen', 'wiederbeleben'],
      m: [M(1, 'erzfeind', 'Erzfeind', 'Zeichen des Jägers ist immer vorbereitet und mehrmals je langer Rast kostenlos.'), M(2, 'stil', 'Kampfstil', 'Bonus passend zu deiner Bewaffnung.'), M(2, 'erforscher', 'Gewandter Erforscher', 'Expertise in einer Fertigkeit.'), M(3, 'koloss', 'Jäger: Kolossschlächter', 'Einmal je Zug 1W8 mehr gegen verwundete Ziele.'), ASI(4), M(5, 'zusatz', 'Zusätzlicher Angriff', 'Zwei Angriffe je Angriffsaktion.'), M(6, 'schnell', 'Umherstreifend', '3 m mehr Tempo.'), ASI(8)]
    },
    zauberer: {
      n: 'Zauberer', w: 'Zauberin', tw: 6, rett: ['kon', 'cha'], pr: ['cha', 'kon', 'ges', 'int', 'wei', 'sta'], fz: 2, f: ['arkane', 'taeuschen', 'einschuechtern', 'ueberzeugen', 'motiv', 'religion'], ru: [], za: 'cha', slots: voll, zt: [0, 4, 4, 4, 5, 5, 5, 5, 5, 5, 6], vz: [0, 2, 4, 6, 7, 9, 10, 11, 12, 14, 15],
      start: ['speer', 'dolch*2', 'fokus', 'rationen*3'], gold: 28,
      zl: ['feuerpfeil', 'schockgriff', 'kaeltestrahl', 'licht', 'taschenspiel', 'magierhand', 'geschoss', 'schild_z', 'chromkugel', 'magierruestung', 'brennendehaende', 'schlaf', 'sengstrahl', 'nebelschritt', 'spiegelbilder', 'verschwimmen', 'feuerball', 'hast', 'gegenzauber', 'fliegen', 'blitz', 'eissturm', 'feuerwand', 'verbannung', 'verdorren', 'kaeltekegel', 'monsterhalten', 'insekten'],
      m: [M(1, 'angeboren', 'Angeborene Zauberei', 'Bonusaktion, zweimal je langer Rast: +1 Zauber-SG und Vorteil bei Zauberangriffen.'), M(2, 'punkte', 'Quell der Magie', 'Zauberpunkte für Metamagie.'), M(2, 'beschleunigen', 'Metamagie: Beschleunigter Zauber', '2 Punkte: Ein Aktionszauber kostet nur die Bonusaktion.'), M(3, 'drachenblut', 'Drakonische Widerstandsfähigkeit', '1 TP mehr je Stufe, ohne Rüstung RK 10 + GES + CHA.'), ASI(4), M(5, 'zauberpause', 'Zauberische Erholung', 'Einmal je langer Rast bei kurzer Rast halbe Zauberpunkte zurück.'), M(6, 'affinitaet', 'Elementare Affinität', 'CHA auf Feuerschaden deiner Zauber, Resistenz gegen Feuer.'), ASI(8)]
    }
  };
  D.tier = { wolf: { st: 2, m: 'wolf' }, panther: { st: 2, m: 'panther' }, schwarzbaer: { st: 4, m: 'black-bear' }, braunbaer: { st: 8, m: 'brown-bear' } };

  /* Zauber. z: A Aktion, B Bonusaktion, R Reaktion, L länger als ein Zug.
     art: angriff, rett, geschosse, heil, buff, zone, spezial, erz (wirkt über die Erzählung). */
  const Z = (n, g, z, rw, art, o) => Object.assign({ n, g, z, rw, art }, o);
  const kugel = r => ({ f: 'kugel', r }), kegel = r => ({ f: 'kegel', r }), quader = r => ({ f: 'quader', r }), linie = r => ({ f: 'linie', r });
  D.zauber = {
    feuerpfeil: Z('Feuerpfeil', 0, 'A', 24, 'angriff', { w: '1d10', t: 'feuer', tx: 'Ein Geschoss aus Flammen.' }),
    kaeltestrahl: Z('Kältestrahl', 0, 'A', 12, 'angriff', { w: '1d8', t: 'kaelte', zust: { z: 'verlangsamt', wert: 2, kurz: 1 }, tx: 'Verlangsamt das Ziel um 3 m.' }),
    spott: Z('Gehässiger Spott', 0, 'A', 12, 'rett', { rett: 'wei', w: '1d6', t: 'psychisch', zust: { z: 'ausgelaugt', kurz: 1 }, tx: 'Beleidigung mit Nachwirkung: Nachteil beim nächsten Angriff.' }),
    schaurig: Z('Schauriger Strahl', 0, 'A', 24, 'angriff', { w: '1d10', t: 'energie', strahlen: 1, tx: 'Knisternde Energie, ab Stufe 5 zwei Strahlen.' }),
    heiligeflamme: Z('Heilige Flamme', 0, 'A', 12, 'rett', { rett: 'ges', w: '1d8', t: 'gleissend', tx: 'Flammengleicher Glanz fährt herab.' }),
    kaltehand: Z('Kalte Hand', 0, 'A', 1, 'angriff', { nah: 1, w: '1d10', t: 'nekrotisch', zust: { z: 'todesblick', kurz: 1 }, tx: 'Grabeskälte, das Ziel kann nicht heilen.' }),
    schockgriff: Z('Schockgriff', 0, 'A', 1, 'angriff', { nah: 1, w: '1d8', t: 'blitz', zust: { z: 'keinereaktion', kurz: 1 }, tx: 'Blitz aus der Hand, das Ziel verliert seine Reaktion.' }),
    flamme: Z('Flamme erzeugen', 0, 'A', 12, 'angriff', { w: '1d8', t: 'feuer', tx: 'Eine Flamme in der Hand, zum Leuchten und Werfen.' }),
    sternenlicht: Z('Sternenfunke', 0, 'A', 12, 'angriff', { w: '1d8', t: 'gleissend', tx: 'Ein Funke Sternenlicht.' }),
    shillelagh: Z('Shillelagh', 0, 'B', 0, 'buff', { buff: { z: 'shillelagh' }, tx: 'Stab oder Knüppel schlägt mit 1W8 und deiner Weisheit.' }),
    fuehrung: Z('Göttliche Führung', 0, 'A', 1, 'erz', { konz: 1, tx: '+1W4 auf eine Fertigkeitsprobe.' }),
    licht: Z('Licht', 0, 'A', 1, 'erz', { tx: 'Ein Gegenstand leuchtet hell.' }), magierhand: Z('Magierhand', 0, 'A', 6, 'erz', { tx: 'Eine geisterhafte Hand greift auf 9 m.' }), illusion: Z('Einfache Illusion', 0, 'A', 6, 'erz', { tx: 'Ein Geräusch oder ein Trugbild.' }),
    taschenspiel: Z('Taschenspielerei', 0, 'A', 2, 'erz', { tx: 'Kleine magische Tricks.' }), thaumaturgie: Z('Thaumaturgie', 0, 'A', 6, 'erz', { tx: 'Donnernde Stimme, bebender Boden, flackerndes Licht.' }), druidenkunst: Z('Druidenkunst', 0, 'A', 6, 'erz', { tx: 'Kleine Zeichen der Natur.' }),

    geschoss: Z('Magisches Geschoss', 1, 'A', 24, 'geschosse', { n1: 3, w: '1d4+1', t: 'energie', tx: 'Drei Pfeile, die immer treffen.' }),
    brennendehaende: Z('Brennende Hände', 1, 'A', 0, 'rett', { rett: 'ges', w: '3d6', plus: '1d6', t: 'feuer', halb: 1, fl: kegel(3), tx: 'Flammenfächer, 4,5-m-Kegel.' }),
    schlaf: Z('Schlaf', 1, 'A', 12, 'rett', { konz: 1, rett: 'wei', fl: kugel(1), feind: 1, zust: { z: 'kampfunfaehig', schlaf: 1, rettEnde: 1 }, tx: 'Müdigkeit, die in Bewusstlosigkeit kippt.' }),
    schild_z: Z('Schild', 1, 'R', 0, 'reaktion', { tx: '+5 RK gegen den auslösenden Angriff, bis zu deinem nächsten Zug.' }),
    magierruestung: Z('Magierrüstung', 1, 'A', 1, 'buff', { buff: { z: 'magierruestung', tag: 1 }, tx: 'RK 13 + GES ohne Rüstung, 8 Stunden.' }),
    donnerwoge: Z('Donnerwoge', 1, 'A', 0, 'rett', { rett: 'kon', w: '2d8', plus: '1d8', t: 'schall', halb: 1, fl: { f: 'wuerfel', r: 3 }, stoss: 2, tx: 'Druckwelle, die alles 3 m wegschleudert.' }),
    wundenheilen: Z('Wunden heilen', 1, 'A', 1, 'heil', { w: '2d8', plus: '2d8', tx: 'Berührung heilt 2W8 + Zauberattribut.' }),
    heilwort: Z('Heilendes Wort', 1, 'B', 12, 'heil', { w: '2d4', plus: '2d4', tx: 'Ein Wort heilt auf Entfernung, als Bonusaktion.' }),
    segnen: Z('Segnen', 1, 'A', 6, 'buff', { konz: 1, ziele: 3, buff: { z: 'segen' }, tx: 'Bis zu drei Verbündete: +1W4 auf Angriffe und Rettungswürfe.' }),
    verderben: Z('Verderben', 1, 'A', 6, 'rett', { konz: 1, rett: 'cha', ziele: 3, zust: { z: 'fluch' }, tx: 'Bis zu drei Gegner: −1W4 auf Angriffe und Rettungswürfe.' }),
    geschoss_licht: Z('Lenkendes Geschoss', 1, 'A', 24, 'angriff', { w: '4d6', plus: '1d6', t: 'gleissend', zust: { z: 'angreifbar', kurz: 1 }, tx: 'Lichtblitz, der nächste Angriff aufs Ziel hat Vorteil.' }),
    befehl: Z('Befehl', 1, 'A', 12, 'rett', { rett: 'wei', zust: { z: 'liegend' }, zust2: { z: 'kampfunfaehig', kurz: 1 }, tx: 'Ein Wort: „Nieder!“ Das Ziel verliert seinen Zug.' }),
    glaubensschild: Z('Schild des Glaubens', 1, 'B', 12, 'buff', { konz: 1, buff: { z: 'glaubensschild' }, tx: '+2 RK.' }),
    verhexen: Z('Verhexen', 1, 'B', 18, 'marke', { konz: 1, zust: { z: 'verhext' }, tx: 'Jeder deiner Treffer gegen das Ziel macht 1W6 mehr.' }),
    markieren: Z('Zeichen des Jägers', 1, 'B', 18, 'marke', { konz: 1, zust: { z: 'markiert' }, tx: 'Jeder deiner Treffer gegen das Ziel macht 1W6 mehr.' }),
    gunst: Z('Göttliche Gunst', 1, 'B', 0, 'buff', { buff: { z: 'gunst' }, tx: 'Deine Waffentreffer machen 1W4 gleißenden Schaden mehr.' }),
    sengendesmite: Z('Sengendes Niederstrecken', 1, 'T', 0, 'smite', { w: '1d6', plus: '1d6', t: 'feuer', zust: { z: 'brennt', w: '1d6', rettAnfang: 'kon' }, tx: 'Nach einem Treffer: Feuer, das weiterbrennt.' }),
    fesselschlag: Z('Fesselnder Schlag', 1, 'T', 0, 'smite', { konz: 1, rett: 'sta', zust: { z: 'festgesetzt', w: '1d6', t: 'stich', probe: 1 }, tx: 'Nach einem Treffer: Ranken halten das Ziel fest.' }),
    feenfeuer: Z('Feenfeuer', 1, 'A', 12, 'rett', { konz: 1, rett: 'ges', fl: quader(4), feind: 1, zust: { z: 'feenfeuer' }, tx: 'Umrisse leuchten, Angriffe gegen die Ziele haben Vorteil.' }),
    verstricken: Z('Verstricken', 1, 'A', 18, 'rett', { konz: 1, rett: 'sta', fl: quader(4), zust: { z: 'festgesetzt', probe: 1 }, zone: { schwer: 1 }, tx: 'Ranken schießen aus dem Boden.' }),
    fluestern: Z('Dissonantes Flüstern', 1, 'A', 12, 'rett', { rett: 'wei', w: '3d6', plus: '1d6', t: 'psychisch', halb: 1, flucht: 1, tx: 'Eine Melodie, die nur das Ziel hört. Es rennt davon.' }),
    chromkugel: Z('Chromatische Kugel', 1, 'A', 18, 'angriff', { w: '3d8', plus: '1d8', t: 'feuer', wahlT: ['feuer', 'kaelte', 'blitz', 'saeure', 'gift', 'schall'], tx: 'Eine Kugel aus einem Element deiner Wahl. Trifft das Ziel dort, wo es am schwächsten ist.' }),
    eismesser: Z('Eismesser', 1, 'A', 12, 'angriff', { w: '1d10', t: 'stich', knall: { rett: 'ges', w: '2d6', plus: '1d6', t: 'kaelte', r: 1 }, tx: 'Ein Eissplitter, der am Ziel zerplatzt.' }),
    tadel: Z('Höllischer Tadel', 1, 'R', 12, 'reaktion', { rett: 'ges', w: '2d10', plus: '1d10', t: 'feuer', halb: 1, tx: 'Reaktion auf Schaden: Der Angreifer brennt.' }),
    bezaubern: Z('Person bezaubern', 1, 'A', 6, 'rett', { rett: 'wei', nur: 'Humanoider', zust: { z: 'bezaubert', befriedet: 1 }, tx: 'Ein Humanoider hält dich für einen Freund.' }),
    wundenschlagen: Z('Wunden verursachen', 1, 'A', 1, 'rett', { rett: 'kon', w: '2d10', plus: '1d10', t: 'nekrotisch', halb: 1, tx: 'Berührung, die Fleisch verdorren lässt.' }),
    gelaechter: Z('Fürchterliches Gelächter', 1, 'A', 6, 'rett', { konz: 1, rett: 'wei', zust: { z: 'kampfunfaehig', liegt: 1, rettEnde: 1, rettSchaden: 1 }, tx: 'Das Ziel fällt lachend um.' }),
    guteberen: Z('Gute Beeren', 1, 'A', 0, 'spezial', { tx: 'Zehn Beeren, jede heilt 1 TP. Hier als Heilung von 10 TP außerhalb des Kampfes.' }),
    heldenmut: Z('Heldenmut', 1, 'A', 1, 'buff', { konz: 1, buff: { z: 'heldenmut' }, tx: 'Keine Angst, jeden Zug temporäre TP.' }),
    schutzgutboese: Z('Schutz vor Gut und Böse', 1, 'A', 1, 'buff', { konz: 1, buff: { z: 'unverwundbar' }, tx: 'Untote, Unholde, Feen und Elementare greifen mit Nachteil an.' }),
    magieentdecken: Z('Magie entdecken', 1, 'A', 0, 'erz', { konz: 1, rit: 1, tx: 'Du siehst die Aura von Magie in 9 m Umkreis.' }),

    nebelschritt: Z('Nebelschritt', 2, 'B', 6, 'teleport', { tx: 'Teleport bis 9 m.' }),
    sengstrahl: Z('Sengender Strahl', 2, 'A', 24, 'angriff', { w: '2d6', t: 'feuer', strahlen: 3, strahlplus: 1, tx: 'Drei Feuerstrahlen, einzeln zielbar.' }),
    personhalten: Z('Person festhalten', 2, 'A', 12, 'rett', { konz: 1, rett: 'wei', nur: 'Humanoider', zust: { z: 'gelaehmt', rettEnde: 1 }, tx: 'Ein Humanoider erstarrt. Nahkampftreffer sind kritisch.' }),
    spiegelbilder: Z('Spiegelbilder', 2, 'A', 0, 'buff', { buff: { z: 'spiegelbilder', wert: 3 }, tx: 'Drei Trugbilder fangen Treffer ab.' }),
    verschwimmen: Z('Verschwimmen', 2, 'A', 0, 'buff', { konz: 1, buff: { z: 'verschwommen' }, tx: 'Angriffe gegen dich haben Nachteil.' }),
    unsichtbar: Z('Unsichtbarkeit', 2, 'A', 1, 'buff', { konz: 1, buff: { z: 'unsichtbar', bricht: 1 }, tx: 'Unsichtbar bis zum ersten Angriff.' }),
    waffeglaube: Z('Waffe des Glaubens', 2, 'B', 12, 'geisterwaffe', { konz: 1, w: '1d8', plus: '1d8', t: 'energie', tx: 'Eine Geisterwaffe, die jeden Zug als Bonusaktion zuschlägt.' }),
    mondstrahl: Z('Mondstrahl', 2, 'A', 24, 'zone', { konz: 1, fl: kugel(1), rett: 'kon', w: '2d10', plus: '1d10', t: 'gleissend', halb: 1, tx: 'Fahles Licht verbrennt, was darin steht.' }),
    flammenkugel: Z('Flammende Sphäre', 2, 'A', 12, 'zone', { konz: 1, fl: kugel(1), rett: 'ges', w: '2d6', plus: '1d6', t: 'feuer', halb: 1, rammen: 1, tx: 'Eine rollende Feuerkugel, die du als Bonusaktion lenkst.' }),
    zerbersten: Z('Zerbersten', 2, 'A', 12, 'rett', { rett: 'kon', w: '3d8', plus: '1d8', t: 'schall', halb: 1, fl: kugel(2), tx: 'Ohrenbetäubender Knall, 3 m Radius.' }),
    spinnennetz: Z('Spinnennetz', 2, 'A', 12, 'zone', { konz: 1, fl: quader(4), rett: 'ges', zust: { z: 'festgesetzt', probe: 1 }, schwer: 1, tx: 'Klebrige Fäden füllen 6 × 6 m.' }),
    genesung: Z('Schwache Genesung', 2, 'B', 1, 'spezial', { tx: 'Beendet Blindheit, Taubheit, Lähmung oder Vergiftung.' }),
    hilfe: Z('Hilfe', 2, 'A', 6, 'spezial', { tx: 'Bis zu drei Verbündete erhalten 5 TP Maximum und 5 TP, 8 Stunden.' }),
    rindenhaut: Z('Rindenhaut', 2, 'B', 1, 'buff', { buff: { z: 'rinde' }, tx: 'RK mindestens 17.' }),
    metall: Z('Metall erhitzen', 2, 'A', 12, 'auto', { konz: 1, w: '2d8', plus: '1d8', t: 'feuer', wieder: 1, tx: 'Rüstung oder Waffe glüht. Jeden Zug Bonusaktion: erneut 2W8.' }),
    dornen: Z('Dornenwuchs', 2, 'A', 30, 'zone', { konz: 1, fl: kugel(4), jeFeld: '2d4', t: 'stich', schwer: 1, tx: 'Dornen: 2W4 Schaden je durchquertem Feld.' }),
    magischewaffe: Z('Magische Waffe', 2, 'B', 1, 'buff', { buff: { z: 'geschaerft', wert: 1 }, tx: 'Deine Waffe hat +1 auf Angriff und Schaden.' }),
    leuchtendesmite: Z('Leuchtendes Niederstrecken', 2, 'T', 0, 'smite', { konz: 1, w: '2d6', plus: '1d6', t: 'gleissend', zust: { z: 'feenfeuer' }, tx: 'Nach einem Treffer: Das Ziel leuchtet, Angriffe haben Vorteil.' }),

    feuerball: Z('Feuerball', 3, 'A', 30, 'rett', { rett: 'ges', w: '8d6', plus: '1d6', t: 'feuer', halb: 1, fl: kugel(4), tx: 'Explosion mit 6 m Radius.' }),
    blitz: Z('Blitz', 3, 'A', 0, 'rett', { rett: 'ges', w: '8d6', plus: '1d6', t: 'blitz', halb: 1, fl: linie(20), tx: 'Eine Linie aus Blitz, 30 m lang.' }),
    gegenzauber: Z('Gegenzauber', 3, 'R', 12, 'reaktion', { tx: 'Reaktion: bricht einen gegnerischen Zauber oder magischen Angriff ab.' }),
    hast: Z('Hast', 3, 'A', 6, 'buff', { konz: 1, buff: { z: 'hast' }, tx: '+2 RK, doppeltes Tempo, eine zusätzliche Angriffsaktion.' }),
    fliegen: Z('Fliegen', 3, 'A', 1, 'buff', { konz: 1, buff: { z: 'fliegen' }, tx: 'Flugtempo 18 m, Hindernisse zählen nicht.' }),
    magiebannen: Z('Magie bannen', 3, 'A', 24, 'spezial', { tx: 'Beendet Zauber auf einem Ziel.' }),
    geisterwaechter: Z('Geisterhafte Wächter', 3, 'A', 0, 'zone', { konz: 1, fl: kugel(3), mit: 1, feind: 1, rett: 'wei', w: '3d8', plus: '1d8', t: 'gleissend', halb: 1, schwer: 1, tx: 'Geister umkreisen dich und verletzen Gegner in 4,5 m.' }),
    massenheilwort: Z('Massen-Heilwort', 3, 'B', 12, 'heil', { w: '2d4', plus: '1d4', ziele: 6, tx: 'Heilt bis zu sechs Verbündete.' }),
    wiederbeleben: Z('Wiederbeleben', 3, 'A', 1, 'erz', { tx: 'Holt jemanden zurück, der höchstens eine Minute tot ist.' }),
    blitzeruf: Z('Blitze herbeirufen', 3, 'A', 24, 'rett', { konz: 1, rett: 'ges', w: '3d10', plus: '1d10', t: 'blitz', halb: 1, fl: kugel(1), wieder: 1, tx: 'Gewitterwolke: jeden Zug ein neuer Blitz.' }),
    vampirgriff: Z('Vampirgriff', 3, 'A', 1, 'angriff', { konz: 1, nah: 1, w: '3d6', plus: '1d6', t: 'nekrotisch', saugt: 1, wieder: 1, tx: 'Heilt dich um den halben Schaden.' }),
    furcht: Z('Furcht', 3, 'A', 0, 'rett', { konz: 1, rett: 'wei', fl: kegel(6), zust: { z: 'veraengstigt', flieht: 1, rettEnde: 1 }, tx: 'Gegner im 9-m-Kegel fliehen.' }),
    hypno: Z('Hypnotisches Muster', 3, 'A', 24, 'rett', { konz: 1, rett: 'wei', fl: quader(6), feind: 1, zust: { z: 'kampfunfaehig', weckt: 1 }, tx: 'Farbwirbel, die Gegner erstarren lassen, bis sie Schaden nehmen.' }),
    tiere: Z('Tiere beschwören', 3, 'A', 12, 'zone', { konz: 1, fl: kugel(2), feind: 1, rett: 'ges', w: '3d10', plus: '1d10', t: 'hieb', rammen: 1, tx: 'Ein Rudel Geistertiere, das du bewegst.' }),

    eissturm: Z('Eissturm', 4, 'A', 60, 'rett', { rett: 'ges', w: '2d10', plus: '1d10', t: 'wucht', w2: '4d6', t2: 'kaelte', halb: 1, fl: kugel(4), tx: 'Hagel mit 6 m Radius.' }),
    feuerwand: Z('Feuerwand', 4, 'A', 24, 'zone', { konz: 1, fl: { f: 'wand', r: 6 }, rett: 'ges', w: '5d8', plus: '1d8', t: 'feuer', halb: 1, tx: 'Eine Wand aus Flammen.' }),
    verbannung: Z('Verbannung', 4, 'A', 6, 'rett', { konz: 1, rett: 'cha', zust: { z: 'verbannt', rettEnde: 1 }, tx: 'Das Ziel verschwindet auf eine andere Ebene.' }),
    guntn: Z('Größere Unsichtbarkeit', 4, 'A', 1, 'buff', { konz: 1, buff: { z: 'unsichtbar' }, tx: 'Unsichtbar, auch beim Angreifen.' }),
    verdorren: Z('Verdorren', 4, 'A', 6, 'rett', { rett: 'kon', w: '8d8', plus: '1d8', t: 'nekrotisch', halb: 1, tx: 'Entzieht einem Wesen alle Feuchtigkeit.' }),
    dimensionstuer: Z('Dimensionstür', 4, 'A', 100, 'teleport', { tx: 'Teleport an jeden Punkt des Kampffelds.' }),
    feuerschild: Z('Feuerschild', 4, 'A', 0, 'buff', { buff: { z: 'feuerschild' }, tx: 'Wer dich im Nahkampf trifft, nimmt 2W8 Feuerschaden.' }),
    steinhaut: Z('Steinhaut', 4, 'A', 1, 'buff', { konz: 1, buff: { z: 'steinhaut' }, tx: 'Resistenz gegen Hieb, Stich und Wucht.' }),
    todesschutz: Z('Todesschutz', 4, 'A', 1, 'buff', { buff: { z: 'todesschutz', tag: 1 }, tx: 'Einmal 1 TP statt 0.' }),
    verwirrung: Z('Verwirrung', 4, 'A', 18, 'rett', { konz: 1, rett: 'wei', fl: kugel(2), zust: { z: 'kampfunfaehig', rettEnde: 1 }, tx: 'Gegner verlieren die Orientierung.' }),

    kaeltekegel: Z('Kältekegel', 5, 'A', 0, 'rett', { rett: 'kon', w: '8d8', plus: '1d8', t: 'kaelte', halb: 1, fl: kegel(12), tx: 'Eisiger Hauch, 18-m-Kegel.' }),
    flammenschlag: Z('Flammenschlag', 5, 'A', 12, 'rett', { rett: 'ges', w: '5d6', plus: '1d6', t: 'feuer', w2: '5d6', t2: 'gleissend', halb: 1, fl: kugel(2), tx: 'Eine Säule göttlichen Feuers.' }),
    massenheilung: Z('Massen-Wunden heilen', 5, 'A', 12, 'heil', { w: '5d8', plus: '1d8', ziele: 6, tx: 'Heilt bis zu sechs Verbündete.' }),
    monsterhalten: Z('Monster festhalten', 5, 'A', 18, 'rett', { konz: 1, rett: 'wei', zust: { z: 'gelaehmt', rettEnde: 1 }, tx: 'Ein beliebiges Wesen erstarrt.' }),
    todeswolke: Z('Todeswolke', 5, 'A', 24, 'zone', { konz: 1, fl: kugel(4), rett: 'kon', w: '5d8', plus: '1d8', t: 'gift', halb: 1, tx: 'Gelbgrüner Giftnebel.' }),
    insekten: Z('Insektenplage', 5, 'A', 60, 'zone', { konz: 1, fl: kugel(4), rett: 'kon', w: '4d10', plus: '1d10', t: 'stich', halb: 1, schwer: 1, tx: 'Ein Schwarm Heuschrecken.' })
  };
  // Klassenlisten: welche Klasse welche dieser Zauber lernen darf (nach SRD)
  const L = {
    barde: 'spott sternenlicht licht magierhand illusion taschenspiel bezaubern wundenheilen verderben befehl feenfeuer fluestern gelaechter heilwort heldenmut magieentdecken schlaf donnerwoge hilfe unsichtbar personhalten spiegelbilder zerbersten genesung metall furcht hypno massenheilwort magiebannen verwirrung dimensionstuer guntn monsterhalten massenheilung',
    druide: 'shillelagh flamme sternenlicht druidenkunst fuehrung bezaubern wundenheilen verstricken feenfeuer guteberen heilwort eismesser donnerwoge magieentdecken schutzgutboese hilfe rindenhaut flammenkugel metall personhalten genesung mondstrahl dornen blitzeruf tiere magiebannen wiederbeleben verdorren verwirrung feuerschild eissturm steinhaut feuerwand kaeltekegel insekten massenheilung',
    hexenmeister: 'schaurig kaltehand magierhand illusion taschenspiel verderben bezaubern verhexen tadel gelaechter magieentdecken schutzgutboese unsichtbar personhalten spiegelbilder nebelschritt gegenzauber magiebannen furcht fliegen hypno vampirgriff verbannung verdorren dimensionstuer monsterhalten',
    kleriker: 'heiligeflamme fuehrung licht thaumaturgie verderben segnen befehl wundenheilen geschoss_licht heilwort wundenschlagen glaubensschild magieentdecken schutzgutboese hilfe personhalten genesung waffeglaube massenheilwort magiebannen wiederbeleben geisterwaechter verbannung todesschutz flammenschlag insekten massenheilung',
    magier: 'feuerpfeil kaeltestrahl kaltehand schockgriff licht magierhand illusion taschenspiel brennendehaende bezaubern chromkugel eismesser magierruestung geschoss schild_z schlaf gelaechter donnerwoge magieentdecken schutzgutboese verschwimmen flammenkugel personhalten unsichtbar magischewaffe spiegelbilder nebelschritt sengstrahl zerbersten spinnennetz gegenzauber furcht feuerball fliegen hast hypno blitz magiebannen vampirgriff verbannung verdorren verwirrung dimensionstuer feuerschild guntn eissturm steinhaut feuerwand todeswolke kaeltekegel monsterhalten',
    paladin: 'segnen befehl wundenheilen gunst heldenmut sengendesmite glaubensschild magieentdecken schutzgutboese hilfe genesung magischewaffe leuchtendesmite magiebannen wiederbeleben',
    waldlaeufer: 'markieren wundenheilen fesselschlag verstricken guteberen magieentdecken hilfe rindenhaut genesung magischewaffe dornen tiere magiebannen wiederbeleben',
    zauberer: 'feuerpfeil kaeltestrahl kaltehand schockgriff licht magierhand illusion taschenspiel brennendehaende bezaubern chromkugel eismesser magierruestung geschoss schild_z schlaf donnerwoge magieentdecken verschwimmen flammenkugel personhalten unsichtbar magischewaffe spiegelbilder nebelschritt sengstrahl zerbersten spinnennetz gegenzauber furcht feuerball fliegen hast hypno blitz magiebannen vampirgriff verbannung verdorren verwirrung dimensionstuer feuerschild guntn eissturm steinhaut feuerwand kaeltekegel monsterhalten insekten todeswolke'
  };
  for (const k in L) D.klassen[k].liste = L[k].split(' ');

  D.raumArten = ['raum', 'halle', 'gewoelbe', 'turm', 'hoehle', 'gang', 'platz', 'strasse', 'hof', 'lichtung', 'wald', 'sumpf', 'ufer', 'schiff', 'huegel'];
  D.organisch = ['hoehle', 'lichtung', 'wald', 'sumpf', 'ufer', 'huegel'];
  D.merkmale = { saeulen: 'Säulen', altar: 'Altar', brunnen: 'Brunnen', tisch: 'Tisch', truhe: 'Truhe', treppe: 'Treppe', statue: 'Statue', feuer: 'Feuerstelle', wasser: 'Wasser', geroell: 'Geröll', sarg: 'Sarkophag', baum: 'Baum', regal: 'Regale', bett: 'Bett', fass: 'Fässer', spalte: 'Spalte', karren: 'Karren', theke: 'Theke' };
  D.ortArten = { dorf: 'Dorf', stadt: 'Stadt', burg: 'Burg', ruine: 'Ruine', gruft: 'Gruft', hoehle: 'Höhle', tempel: 'Tempel', turm: 'Turm', wald: 'Wald', hafen: 'Hafen', mine: 'Mine', sumpf: 'Sumpf', lager: 'Lager', gasthaus: 'Gasthaus', berg: 'Berg', schloss: 'Schloss' };
  D.landArten = ['gebirge', 'huegel', 'wald', 'sumpf', 'see', 'meer', 'wueste', 'fluss'];
})(globalThis);
