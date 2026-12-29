// Abenteuerbuch: ein ausgeschriebenes Abenteuer und ein Generator für Streifzüge.
// Szenen sind reine Daten. opt: t Text, p [Fertigkeit, Zielwert], ok/pr/fe Folgen, z Zielszene, wenn Bedingung.
// Folgen: t, z, f {Merker}, gold, ep, item, heil, schaden, alle (Schaden an allen), uhr, vorteil, merk, rast, kampf
(function (G) {
  const KL = G.KL = G.KL || {};

  const glocke = {
    id: 'glocke', name: 'Die Glocke unter dem Moor', kulisse: 'moor', stufe: 'ab Stufe 1', dauer: 'etwa 45 Minuten',
    text: 'Seit vierzig Jahren hat Schlick keine Glocke mehr. Trotzdem läutet sie, und jedes Mal geht jemand ins Moor.',
    uhr: { name: 'Glockenschläge', max: 6 }, start: 'ankunft',
    auftrag: { titel: 'Die Glocke zum Schweigen bringen', ziel: 'Finde heraus, wer in Schlick läutet und warum die Leute ins Moor gehen.' },
    szenen: {
      ankunft: {
        ort: 'Schlick, am Abend', kulisse: 'dorf',
        text: ['Schlick besteht aus elf Häusern, einem Steg und dem Geruch von nassem Torf. Auf dem Platz steht ein Glockenstuhl aus schwarzem Holz. Er ist leer.', 'Die Krügerin Dörte nagelt gerade ihre eigene Haustür von innen zu. Durch den letzten Spalt mustert sie euch. „Ihr seid die aus der Laterne? Dann beeilt euch. Sie hat gestern den Bäcker geholt. Heute läutet sie wieder.“'],
        opt: [
          { t: 'Dörte überreden, euch alles zu erzählen', p: ['ueberzeugen', 11], ok: { t: 'Dörte zieht einen Nagel wieder heraus. „Die Glocke hing in Altwasser. Das Dorf liegt da draußen, unter dem Moor. Der Damm ist gebrochen, sagt der Vogt. Mein Vater hat ihn anders erzählen hören, wenn er getrunken hatte.“', f: { altwasser: 1 }, merk: 'Altwasser liegt unter dem Moor. Angeblich brach dort vor vierzig Jahren der Damm.', ep: 5 }, fe: { t: 'Der Spalt schließt sich. Dahinter hört ihr den Hammer, schneller als zuvor.' } },
          { t: 'Die Spuren am Ufer untersuchen', p: ['wildnis', 12], ok: { t: 'Neun Spuren führen ins Moor, alle barfuß, alle gleichmäßig wie ein Uhrwerk. Neben der letzten läuft eine zweite her: nass, schmal, und sie kommt aus dem Moor heraus.', f: { spuren: 1 }, merk: 'Jemand kommt aus dem Moor und holt die Leute ab.', ep: 5 }, fe: { t: 'Schlamm, Schilf, noch mehr Schlamm. Während ihr sucht, wird es dunkel.', uhr: 1 } },
          { t: 'Beim Vogt anklopfen', z: 'vogt' },
          { t: 'Auf dem Platz warten, bis es Nacht wird', z: 'nacht' }
        ]
      },
      vogt: {
        ort: 'Haus des Vogts', kulisse: 'halle',
        text: ['Vogt Harm wohnt im einzigen Steinhaus von Schlick. Er ist siebzig, trägt einen Pelzkragen und schwitzt, obwohl kein Feuer brennt.', '„Aberglaube“, sagt er. „Faulgase. Ich zahle euch fünfundzwanzig Goldstücke, wenn ihr den Leuten erzählt, dass da nichts ist.“ Hinter ihm steht eine Kellertür mit drei Schlössern.'],
        opt: [
          { t: 'Ihn fragen, was in Altwasser wirklich geschah', wenn: 'altwasser', p: ['einschuechtern', 13], ok: { t: 'Harm wird grau. „Wir hatten die Wahl. Der Damm hielt entweder für sie oder für uns.“ Dann presst er die Lippen zusammen, als könnte er den Satz wieder einfangen.', f: { gestaendnis: 1 }, merk: 'Vogt Harm hat zugegeben, dass der Damm geöffnet wurde. Schlick hat Altwasser geopfert.', ep: 10 }, fe: { t: '„Raus“, sagt er. Seine Hand zittert, aber die Tür zeigt sie euch trotzdem.' } },
          { t: 'Ihn ablenken und in den Keller schleichen', p: ['schleichen', 13], ok: { t: 'Während Harm nach Gläsern sucht, sind die drei Schlösser offen und wieder zu.', z: 'keller' }, pr: { t: 'Ihr kommt hinunter, aber oben ruft Harm nach seinen Knechten.', z: 'keller', f: { knechte: 1 } }, fe: { t: 'Das dritte Schloss schreit wie eine Katze. Harms Knechte sind schneller, als sie aussehen.', kampf: { gegner: ['raeuber', 'raeuber'], namen: ['Knecht', 'Knecht'], sieg: 'keller', flucht: 'nacht' } } },
          { t: 'Das Gold nehmen und lügen', eff: { t: 'Fünfundzwanzig Goldstücke wechseln den Besitzer. Ihr geht hinaus und erzählt dem leeren Platz, dass da nichts ist. Der leere Glockenstuhl knarrt.', gold: 25, f: { bestochen: 1 }, merk: 'Ihr habt Schweigegeld vom Vogt genommen.', uhr: 1, z: 'nacht' } },
          { t: 'Gehen und die Nacht abwarten', z: 'nacht' }
        ]
      },
      keller: {
        ort: 'Keller des Vogts', kulisse: 'hoehle',
        text: ['Kein Wein, kein Geld. Nur ein Tisch, ein Hocker und eine Wand voller Kreidestriche. Vierzig Jahre in Fünferbündeln.', 'Auf dem Tisch liegt ein Tagebuch, daneben die Kurbel eines Schleusentors.'],
        opt: [
          { t: 'Das Tagebuch einstecken', eff: { t: 'Die letzte Seite ist die älteste: „Ilse hat geläutet, bis das Wasser ihr am Kinn stand. Sie wollte sie alle wecken. Wir haben sie gehört, und wir haben die Schleuse nicht geschlossen.“', f: { tagebuch: 1 }, merk: 'Das Tagebuch des Vogts: Ilse, die Glöcknerin von Altwasser, läutete bis zuletzt. Schlick hörte sie und tat nichts.', ep: 10 } },
          { t: 'Den Raum gründlich durchsuchen', p: ['wahrnehmung', 12], ok: { t: 'Unter dem Hocker klebt ein Beutel. Harm hat für seine Flucht gespart, sie aber nie angetreten.', gold: 18, item: 'trank' }, fe: { t: 'Ihr findet Kreidestaub. Sehr viel Kreidestaub.' } },
          { t: 'Durch die Kohlenklappe nach draußen', z: 'nacht' }
        ]
      },
      nacht: {
        ort: 'Schlick, Mitternacht', kulisse: 'dorf',
        text: ['Dann läutet sie. Tief, langsam, und der Ton kommt aus dem Boden. In den Pfützen stehen Ringe.', 'Eine Tür geht auf. Ein Mädchen, vielleicht acht Jahre alt, geht im Nachthemd an euch vorbei zum Ufer. Ihre Augen sind offen. Hinter ihr schreit jemand ihren Namen: „Mika!“'],
        eff: { uhr: 1 },
        opt: [
          { t: 'Mika festhalten, bis das Läuten aufhört', p: ['athletik', 12], ok: { t: 'Sie zieht wie ein Ochse, aber ihr haltet sie. Beim letzten Schlag sackt sie zusammen und flüstert: „Die Frau im Turm ist so müde.“ Dann ist sie wieder ein Kind.', f: { mika: 1 }, merk: 'Mika ist gerettet. Sie sagt, die Frau im Turm sei müde.', ep: 12, z: 'moorrand' }, fe: { t: 'Sie schleift euch bis ans Ufer und durch die Dornen, dann ist ihre Hand nicht mehr in eurer.', schaden: '1d6', uhr: 1, merk: 'Mika ist im Moor verschwunden.', z: 'moorrand' } },
          { t: 'Ihr leise folgen', p: ['schleichen', 12], ok: { t: 'Ihr folgt ihr mit zehn Schritt Abstand. Am Ufer nimmt eine nasse Frau sie an der Hand, behutsam wie eine Mutter. Sie dreht sich um, sieht euch und nickt, als wärt ihr spät dran.', f: { gesehen: 1 }, merk: 'Eine nasse Frau holt die Schlafwandler ab. Sie wirkte nicht grausam.', ep: 10, z: 'moorrand' }, fe: { t: 'Ein Ast bricht. Das Läuten setzt kurz aus, als hätte jemand den Kopf gehoben. Dann ist Mika fort.', uhr: 1, merk: 'Mika ist im Moor verschwunden.', z: 'moorrand' } },
          { t: 'Gegen das Läuten ansingen', p: ['ueberzeugen', 14], ok: { t: 'Ihr singt das dümmste Trinklied, das ihr kennt. Bei der dritten Strophe blinzelt Mika. Bei der vierten singt sie mit, und zwar die unanständige Fassung.', f: { mika: 1, lied: 1 }, merk: 'Lieder brechen den Bann der Glocke. Mika ist gerettet.', ep: 15, z: 'moorrand' }, fe: { t: 'Die Glocke ist lauter. Sie singt euch einfach nieder.', uhr: 1, merk: 'Mika ist im Moor verschwunden.', z: 'moorrand' } },
          { t: 'Sie gehen lassen und sofort zum Moor aufbrechen', eff: { merk: 'Mika ist im Moor verschwunden.', z: 'moorrand' } }
        ]
      },
      moorrand: {
        ort: 'Am Rand des Moors', kulisse: 'moor',
        text: ['Vor euch liegt das Moor im Mondlicht. Weit draußen ragt etwas Spitzes aus dem Nebel: ein Kirchturm, bis zum Hals versunken.', 'Drei Wege führen hin. Ein alter Knüppeldamm, halb verfault. Eine Reihe kleiner Lichter, die sich freundlich verbeugen. Und ein Kahn, in dem ein Mann ohne Schatten sitzt und raucht.'],
        opt: [
          { t: 'Den Knüppeldamm nehmen', z: 'damm' },
          { t: 'Den Lichtern folgen', z: 'lichter' },
          { t: 'Mit dem Fährmann sprechen', z: 'faehrmann' }
        ]
      },
      damm: {
        ort: 'Auf dem Knüppeldamm', kulisse: 'moor',
        text: ['Die Bohlen geben nach und kommen wieder hoch. Nach hundert Schritt begreift ihr, dass nicht das Wasser sie hebt.', 'Es sind Hände.'],
        opt: [
          { t: 'Losrennen, bevor sie oben sind', p: ['akrobatik', 13], ok: { t: 'Bohle, Bohle, Lücke, Bohle. Hinter euch schließen sich Finger um Luft.', ep: 12, z: 'insel' }, pr: { t: 'Ihr kommt durch, aber nicht ohne Kratzer.', alle: '1d4', ep: 8, z: 'insel' }, fe: { t: 'Eine Bohle dreht sich. Ihr landet zwischen ihnen.', schaden: '1d6', kampf: { gegner: ['moorleiche', 'moorleiche', 'moorleiche'], sieg: 'insel', flucht: 'moorrand' } } },
          { t: 'Einem von ihnen ins Gesicht leuchten', p: ['heilkunde', 13], ok: { t: 'Der Bäcker von Schlick blinzelt. Er atmet. „Ich träume“, sagt er. Die anderen halten inne, als hätten sie das Wort lange nicht gehört, und lassen euch gehen.', f: { lebende: 1 }, merk: 'Die Vermissten im Moor leben noch. Sie träumen.', ep: 15, z: 'insel' }, fe: { t: 'Was ihr anleuchtet, ist seit sehr langer Zeit niemand mehr.', kampf: { gegner: ['moorleiche', 'moorleiche', 'moorleiche'], sieg: 'insel', flucht: 'moorrand' } } },
          { t: 'Die Waffen ziehen', eff: { kampf: { gegner: ['moorleiche', 'moorleiche', 'moorleiche'], sieg: 'insel', flucht: 'moorrand' } } }
        ]
      },
      lichter: {
        ort: 'Zwischen den Irrlichtern', kulisse: 'moor',
        text: ['Die Lichter tanzen voraus und kichern. Dann bilden sie einen Kreis um euch, und eines schwebt bis vor eure Nase.', '„Ein Rätsel oder ein Finger“, piepst es. „Was wird gerufen und kommt nie, wird geläutet und schläft nie ein?“'],
        opt: [
          { t: 'Über die Antwort nachdenken', p: ['wissen', 12], ok: { t: '„Das Gewissen“, sagt ihr. Die Lichter werden still. Dann bilden sie eine gerade Linie zum Turm und verbeugen sich, diesmal ohne zu kichern.', ep: 12, vorteil: 1, z: 'insel' }, fe: { t: '„Falsch! Finger!“', kampf: { gegner: ['irrlicht', 'irrlicht', 'irrlicht'], sieg: 'insel', flucht: 'moorrand' } } },
          { t: 'Behaupten, ihr hättet den Finger schon bezahlt', p: ['taeuschen', 13], ok: { t: 'Die Lichter zählen eure Finger. Dann noch einmal. Während sie streiten, ob zehn viele sind, geht ihr einfach weiter.', ep: 12, z: 'insel' }, fe: { t: 'Sie können zählen.', kampf: { gegner: ['irrlicht', 'irrlicht', 'irrlicht'], sieg: 'insel', flucht: 'moorrand' } } },
          { t: 'Umkehren und einen anderen Weg nehmen', eff: { uhr: 1, z: 'moorrand' } }
        ]
      },
      faehrmann: {
        ort: 'Am Kahn', kulisse: 'moor',
        text: ['„Zehn Gold oder eine Wahrheit, die euch wehtut“, sagt der Fährmann. Sein Rauch steigt nicht auf, er sinkt.', '„Und falls ihr fragt: Ich habe damals auf beiden Seiten kassiert. Darum sitze ich noch hier.“'],
        opt: [
          { t: 'Zehn Gold zahlen', gold: 10, eff: { gold: -10, t: 'Er beißt auf jede Münze. Dann stößt er ab, und das Moor macht Platz.', z: 'insel' } },
          { t: 'Eine schmerzhafte Wahrheit erzählen', p: ['ueberzeugen', 11], ok: { t: 'Es wird still im Kahn. „Das reicht“, sagt er rau und schiebt euch noch etwas zu. „Hab ich mal aus dem Wasser gezogen. Nimm.“', item: 'starktrank', ep: 10, z: 'insel' }, fe: { t: '„Das tut dir nicht weh, das erzählst du auf Festen.“ Er setzt euch über, aber auf halbem Weg schaukelt er den Kahn, bis es wehtut.', schaden: '1d6', z: 'insel' } },
          { t: 'Nach Ilse fragen', wenn: 'tagebuch', eff: { t: 'Die Pfeife geht aus. „Sie will nicht töten. Sie weckt. Sie glaubt, das Wasser steigt noch. Sag ihr, dass alle wach sind, dann hört sie vielleicht auf.“ Er setzt euch umsonst über.', f: { rat: 1 }, merk: 'Der Fährmann sagt: Ilse glaubt, das Wasser steige noch. Sie will die Leute wecken.', ep: 10, z: 'insel' } },
          { t: 'Weitergehen', z: 'moorrand' }
        ]
      },
      insel: {
        ort: 'Die Steininsel', kulisse: 'moor',
        text: ['Fester Boden. Zwischen Birken steht ein Kreis aus Steinen, auf jedem ein Name. Sechsundfünfzig. Alle tragen dasselbe Datum.', 'Der Turm ist jetzt so nah, dass ihr das Moos an der Wetterfahne erkennt. Es ist trocken hier, und für den Moment ist es still.'],
        opt: [
          { t: 'Ein Feuer machen und Wunden versorgen', eff: { t: 'Ihr teilt Brot, Verbände und einen schlechten Witz. Als das Feuer niedergebrannt ist, schlägt irgendwo unter euch die Glocke.', rast: 1, uhr: 1 } },
          { t: 'Die Namen abschreiben', p: ['wissen', 11], ok: { t: 'Sechsundfünfzig Namen, jeder einmal laut gelesen. Als ihr den letzten sprecht, rauscht das Schilf, obwohl kein Wind geht.', f: { namen: 1 }, merk: 'Ihr habt die Namen der 56 Toten von Altwasser.', ep: 12 }, fe: { t: 'Das Moos hat die Hälfte gefressen. Aus dem Rest wird keine Liste, nur ein schlechtes Gefühl.' } },
          { t: 'Weiter zum Turm', z: 'turm' }
        ]
      },
      turm: {
        ort: 'Der versunkene Turm', kulisse: 'ruine',
        text: ['Nur das oberste Stockwerk ragt aus dem Moor. Auf Kniehöhe liegt ein Schallfenster, die Läden hängen schief. Darunter führt ein Riss im Mauerwerk nach unten ins Kirchenschiff.', 'Aus dem Inneren kommt das Tropfen von sehr viel Wasser.'],
        opt: [
          { t: 'Am Efeu hoch und durch das Fenster', p: ['athletik', 13], ok: { t: 'Der Efeu hält. Ihr zieht euch über den Sims, direkt in den Glockenraum.', ep: 10, z: 'stube' }, fe: { t: 'Der Efeu hält nicht. Das Moor ist weich, die Mauer darunter weniger.', schaden: '1d8' } },
          { t: 'Durch den Riss ins Kirchenschiff', z: 'schiff' }
        ]
      },
      schiff: {
        ort: 'Das ertrunkene Kirchenschiff', kulisse: 'halle',
        text: ['Das Wasser steht hüfthoch zwischen den Bänken. In den Bänken sitzt die Gemeinde: Gerippe in Sonntagskleidern, die Köpfe geneigt, als warteten sie auf den Schlusschoral.', 'Vorn führt eine Wendeltreppe nach oben. Links klemmt die Tür zur Sakristei.'],
        opt: [
          { t: 'Lautlos durch den Mittelgang waten', p: ['schleichen', 13], ok: { t: 'Kein Plätschern. Nur ein kleines Gerippe in der letzten Reihe dreht euch den Kopf nach und winkt.', ep: 12, z: 'treppe' }, fe: { t: 'Ein Gesangbuch fällt ins Wasser. Sechs Köpfe heben sich.', kampf: { gegner: ['skelett', 'skelett', 'skelett', 'skelett'], sieg: 'treppe', flucht: 'turm' } } },
          { t: 'Die Namen der Toten vorlesen', wenn: 'namen', eff: { t: 'Bei jedem Namen legt sich ein Gerippe zur Ruhe, wie jemand, der endlich aufgerufen wurde. Bei sechsundfünfzig liegt das Schiff still. Auf dem Altar liegt ein Splitter aus Bronze, der vorher nicht da war.', item: 'glockensplitter', ep: 20, f: { ruhe: 1 }, merk: 'Die Gemeinde von Altwasser ruht. Ihr habt sie beim Namen genannt.', z: 'treppe' } },
          { t: 'Die Sakristei aufbrechen', p: ['handwerk', 12], ok: { t: 'Das Holz gibt nach. In einem trockenen Schrank liegen die Kollekte von vor vierzig Jahren und zwei Fläschchen Messwein, der inzwischen Medizin ist.', gold: 22, item: 'starktrank' }, fe: { t: 'Die Tür gibt nach, das Wasser dahinter auch.', schaden: '1d6', uhr: 1 } },
          { t: 'Sich den Weg freikämpfen', eff: { kampf: { gegner: ['skelett', 'skelett', 'skelett', 'skelett'], sieg: 'treppe', flucht: 'turm' } } }
        ]
      },
      treppe: {
        ort: 'Die Wendeltreppe', kulisse: 'ruine',
        text: ['Zweiundsechzig Stufen. An der Wand hängen Laternen, die noch brennen, obwohl niemand Öl nachgefüllt hat.', 'Oben hört ihr jemanden atmen. Schwer, im Takt, wie bei harter Arbeit.'],
        opt: [
          { t: 'Verschnaufen und sich absprechen', eff: { t: 'Ihr verbindet, was blutet, und beschließt, wer zuerst redet.', heil: '2d6', vorteil: 1 } },
          { t: 'Hinaufgehen', z: 'stube' }
        ]
      },
      stube: {
        ort: 'Die Glockenstube', kulisse: 'ruine',
        text: ['Die Glocke ist größer als der Raum, in dem sie hängt. Unter ihr steht eine Frau, das Haar triefend, die Hände am Seil blutig gerieben. Um sie herum schlafen die Vermissten von Schlick, zugedeckt mit Messgewändern.', '„Das Wasser steigt“, sagt Ilse, ohne aufzuhören. „Sie wachen nicht auf. Helft mir ziehen oder geht aus dem Weg.“'],
        opt: [
          { t: 'Ihr aus dem Tagebuch vorlesen', wenn: 'tagebuch', p: ['ueberzeugen', 11], ok: { t: '„Sie haben mich gehört“, wiederholt Ilse. Lange sagt sie nichts. Das Seil hängt still. „Dann war ich laut genug.“', ep: 40, z: 'frieden' }, fe: { t: '„Sie haben mich gehört?“, fragt sie. Und dann, viel leiser: „Und sind nicht gekommen?“ Die Laternen platzen.', kampf: { gegner: ['ilse', 'moorleiche', 'moorleiche'], sieg: 'bruch', flucht: 'flucht' } } },
          { t: 'Ihr sagen, dass alle wach sind', p: ['ueberzeugen', 15], ok: { t: '„Alle?“, fragt sie. Ihr nickt. Zum ersten Mal seit vierzig Jahren lässt Ilse das Seil los, und ihre Hände wissen nicht, wohin.', ep: 40, z: 'frieden' }, fe: { t: '„Lügner“, sagt Ilse. „Ich höre sie doch noch schlafen.“', kampf: { gegner: ['ilse', 'moorleiche', 'moorleiche'], sieg: 'bruch', flucht: 'flucht' } } },
          { t: 'Mitsingen, im Takt der Glocke, und langsamer werden', wenn: 'lied', p: ['ueberzeugen', 12], ok: { t: 'Ihr nehmt ihren Takt auf und werdet langsamer. Sie folgt euch, ohne es zu merken. Beim letzten Ton lehnt sie die Stirn an die Bronze.', ep: 40, z: 'frieden' }, fe: { t: 'Ein falscher Ton, und sie fährt herum.', kampf: { gegner: ['ilse', 'moorleiche', 'moorleiche'], sieg: 'bruch', flucht: 'flucht' } } },
          { t: 'Ihr anbieten, das Seil zu übernehmen', eff: { t: 'Ilse betrachtet euch, wie man ein Werkzeug betrachtet, das vielleicht hält. Dann reicht sie euch das Seil.', z: 'pakt' } },
          { t: 'Die Glocke zerschlagen', eff: { t: 'Der erste Hieb gegen die Bronze ist lauter als alles, was ihr je gehört habt. Ilse schreit noch lauter.', kampf: { gegner: ['ilse', 'moorleiche', 'moorleiche'], sieg: 'bruch', flucht: 'flucht' } } }
        ]
      },
      frieden: {
        ort: 'Die Glockenstube, vor Sonnenaufgang', kulisse: 'gipfel', ende: 'gut',
        text: ['Ilse geht die Treppe hinunter, Stufe für Stufe, und mit jeder wird sie heller, bis nur noch nasse Fußspuren übrig sind. Hinter euch gähnt der Bäcker von Schlick und fragt, ob es schon Zeit für die Brötchen sei.', 'Am Morgen steht das halbe Dorf am Ufer. Vogt Harm steht hinten, allein, mit einer Schleusenkurbel in der Hand. Diesmal fragt ihn jemand danach.'],
        lohn: { gold: 40, ep: 40, item: 'glockensplitter' }, fazit: 'Ilse hat Ruhe gefunden, und Schlick kennt die Wahrheit.'
      },
      bruch: {
        ort: 'Die Glockenstube, danach', kulisse: 'ruine', ende: 'hart',
        text: ['Die Glocke bricht in zwei Hälften. Ilse sieht sie fallen. „Jetzt hört sie niemand mehr“, sagt sie und ist fort.', 'Die Vermissten wachen auf, frierend und verwirrt. Ihr bringt sie nach Hause. Schlick feiert euch drei Tage lang. Nachts ist es dort sehr still, und niemand spricht darüber, warum ihn das stört.'],
        lohn: { gold: 55, ep: 30, item: 'glockensplitter' }, fazit: 'Die Glocke ist zerstört. Warum sie läutete, will in Schlick niemand wissen.'
      },
      pakt: {
        ort: 'Unter der Glocke', kulisse: 'halle', ende: 'dunkel',
        text: ['Das Seil ist warm. Ilse legt sich zu den Schlafenden, schließt die Augen und ist nach drei Atemzügen fort.', 'Die Vermissten kehren heim. Ihr kehrt heim. Aber manchmal, kurz vor Mitternacht, wachst du auf und deine Hände sind zu Fäusten geschlossen, eine über der anderen. Und irgendwo läutet es.'],
        lohn: { gold: 30, ep: 55, item: 'glockensplitter', narbe: 'Hört um Mitternacht die Glocke von Altwasser' }, fazit: 'Du hast Ilses Seil übernommen. Es lässt sich nicht ganz loslassen.'
      },
      flucht: {
        ort: 'Schlick, im Morgengrauen', kulisse: 'dorf', ende: 'verloren',
        text: ['Ihr rennt, bis die Lungen brennen. Hinter euch läutet es weiter. Auf dem Platz von Schlick steht der leere Glockenstuhl, und zum ersten Mal wirkt er nicht leer, sondern geduldig.', 'Dörte öffnet euch die Tür. Sie fragt nichts. Sie zählt nur, wie viele ihr seid.'],
        lohn: { gold: 0, ep: 20 }, fazit: 'Die Glocke läutet weiter. Ihr kennt jetzt den Weg zu ihr.'
      },
      niederlage: {
        ort: 'Irgendwo im Schilf', kulisse: 'moor', ende: 'verloren',
        text: ['Kaltes Wasser, dann Hände unter den Achseln. Der Fährmann zieht euch in seinen Kahn, einen nach dem anderen.', '„Heute nicht“, sagt er. „Ich hab keine Lust, noch mehr von euch zu fahren.“ Als ihr aufwacht, liegt ihr vor der Krummen Laterne, und eure Börse ist leichter.'],
        lohn: { gold: -15, ep: 15 }, fazit: 'Ihr wurdet besiegt, aber ihr lebt. Das Moor wartet.'
      }
    }
  };

  /* ---------- Streifzüge: zufällig zusammengesetzt, jedes Mal anders ---------- */
  const orte = [
    { id: 'wald', kulisse: 'wald', name: ['Flüsterforst', 'Krähenholz', 'Hexenschlag', 'Dunkeltann'], feinde: ['wolf', 'spinne', 'raeuber'], boss: ['hexe', 'oger'] },
    { id: 'hoehle', kulisse: 'hoehle', name: ['Schwarzschacht', 'Tropfgrund', 'Knochenloch', 'Silberstollen'], feinde: ['spinne', 'schleim', 'ratte', 'skelett'], boss: ['golem', 'oger', 'wyrm'] },
    { id: 'ruine', kulisse: 'ruine', name: ['Feste Graustein', 'Abtei Sankt Morn', 'Turm der Neun', 'Burg Kaltherd'], feinde: ['skelett', 'kultist', 'geist'], boss: ['golem', 'hexe', 'hauptmann'] },
    { id: 'moor', kulisse: 'moor', name: ['Tiefes Schlick', 'Ertrunkene Au', 'Krötenbruch', 'Bleichwasser'], feinde: ['kroete', 'moorleiche', 'irrlicht'], boss: ['hexe', 'oger'] },
    { id: 'stadt', kulisse: 'stadt', name: ['Unterstadt von Vell', 'Gerberviertel', 'Alter Hafen', 'Laternengasse'], feinde: ['raeuber', 'schuetze', 'ratte', 'kultist'], boss: ['hauptmann', 'golem'] },
    { id: 'gipfel', kulisse: 'gipfel', name: ['Eiszahn', 'Rabenscharte', 'Drachensporn', 'Weißer Sattel'], feinde: ['wolf', 'raeuber', 'geist'], boss: ['wyrm', 'oger', 'golem'] }
  ];
  const ziele = [
    { auftrag: 'Hol die Krone der Ameisenkönigin zurück', warum: 'Sie ist so groß wie ein Fingerhut, und der Auftraggeber weint, wenn er davon spricht.', ende: 'Die Krone passt auf einen kleinen Finger. Der Auftraggeber setzt sie einer sehr alten Ameise auf und bezahlt, ohne zu verhandeln.' },
    { auftrag: 'Finde die verschwundene Kartenzeichnerin', warum: 'Ihre letzte Karte zeigt einen Raum, den es noch nicht gab, als sie ihn zeichnete.', ende: 'Die Kartenzeichnerin sitzt im hintersten Raum und zeichnet euch, wie ihr hereinkommt. Die Tinte ist schon trocken.' },
    { auftrag: 'Bring das Buch zurück, bevor die Mahngebühr fällig wird', warum: 'Es ist seit 212 Jahren überfällig. Die Bibliothek hat jetzt Leute dafür.', ende: 'Ihr klappt das Buch zu. Es seufzt erleichtert. Die Bibliothek erlässt die Gebühr und wirkt enttäuscht darüber.' },
    { auftrag: 'Stell den Dieb, der nur linke Schuhe stiehlt', warum: 'Vierzig Schuhe bisher. Einer davon enthielt ein Testament.', ende: 'Hinter der letzten Tür stehen vierzig linke Schuhe im Kreis und tanzen. Ihr nehmt den mit dem Testament und schließt leise die Tür.' },
    { auftrag: 'Lösche das Feuer, das seit Jahren nicht ausgeht', warum: 'Es wächst jede Nacht um eine Handbreit und fragt nach Leuten beim Namen.', ende: 'Das Feuer fragt nach euren Namen. Ihr nennt sie ihm, und es geht aus, zufrieden wie ein Kind nach der Gutenachtgeschichte.' },
    { auftrag: 'Rette den Wetterhahn, der die Zukunft kräht', warum: 'Heute Morgen krähte er, dann wurde er gestohlen. Beides ist kein Zufall.', ende: 'Der Wetterhahn kräht zweimal: einmal für euch und einmal für etwas, das noch kommt. Auf dem Heimweg redet niemand darüber.' }
  ];
  // Jede Begegnung: (o Ort, z nächste Szene, sg Grundschwierigkeit) → Szene
  const begegnungen = [
    (o, z, sg) => ({ text: ['Eine Schlucht, darüber eine Hängebrücke mit mehr Lücken als Brettern. Auf der anderen Seite sitzt eine Ziege und wirkt überlegen.'], opt: [
      { t: 'Hinüberbalancieren', p: ['akrobatik', sg], ok: { t: 'Drei Bretter brechen, aber immer erst hinter euch.', ep: 10, z }, fe: { t: 'Ihr hängt am Seil und klettert den Rest. Die Ziege kaut.', schaden: '1d6', z } },
      { t: 'Die Brücke flicken', p: ['handwerk', sg - 1], ok: { t: 'Eine halbe Stunde später trägt sie wieder. Unter einem losen Brett steckt ein vergessener Beutel.', gold: 12, ep: 10, z }, fe: { t: 'Sie hält. Fast. Und es hat ewig gedauert.', uhr: 1, z } },
      { t: 'Den langen Weg außen herum gehen', eff: { t: 'Es dauert Stunden, aber ihr kommt an.', uhr: 1, z } }] }),
    (o, z, sg) => ({ text: ['Eine Händlerin sitzt auf ihrem umgestürzten Karren und raucht. „Räuber“, sagt sie. „Unhöfliche.“ Ihr Bein steht in einem Winkel, den Beine nicht haben.'], opt: [
      { t: 'Das Bein richten', p: ['heilkunde', sg - 1], ok: { t: 'Sie flucht in vier Sprachen und drückt euch dann eine Flasche in die Hand. „Für das nächste Mal, wenn einer von euch schreit.“', item: 'trank', ep: 12, z }, fe: { t: 'Sie schlägt aus Reflex zu. Das Bein sitzt danach trotzdem.', schaden: '1d4', ep: 5, z } },
      { t: 'Nach den Räubern fragen', p: ['ueberzeugen', sg], ok: { t: 'Sie zeichnet euch ihr Lager in den Staub, mit Ausgängen.', vorteil: 1, ep: 8, z }, fe: { t: '„Groß. Haarig. Weg.“ Mehr kommt nicht.', z } },
      { t: 'Den Karren aufrichten und weiterziehen', eff: { t: 'Sie nickt euch zu. Das ist, wie ihr lernt, sehr viel.', z } }] }),
    (o, z, sg) => ({ text: ['Eine Tür aus schwarzem Stein, mitten im Weg. Sie hat keinen Rahmen und keine Wand, aber außen herum kommt ihr immer wieder davor heraus. Darauf steht: „Nur wer lügt, tritt ein.“'], opt: [
      { t: 'Eine wirklich gute Lüge erzählen', p: ['taeuschen', sg], ok: { t: 'Die Tür lacht so sehr, dass sie sich dabei öffnet.', ep: 12, z }, fe: { t: 'Die Tür öffnet sich aus Mitleid und klemmt euch dabei ein.', schaden: '1d6', z } },
      { t: 'Die Runen entschlüsseln', p: ['magie', sg], ok: { t: 'Die Inschrift ist selbst gelogen. Ihr drückt sie einfach auf. In der Fuge steckt ein Silberstück, dann noch zwölf.', gold: 13, ep: 12, z }, fe: { t: 'Eine Rune blitzt auf. Es riecht nach verbrannten Augenbrauen.', schaden: '1d6', z } },
      { t: 'Behaupten: „Ich trete nicht ein“, und eintreten', eff: { t: 'Die Tür denkt nach. Sie denkt sehr lange nach. Währenddessen seid ihr durch.', uhr: 1, z } }] }),
    (o, z, sg) => ({ text: ['Eine Truhe. Mitten im Raum, gut beleuchtet, frisch abgestaubt. Kein Mensch stellt eine Truhe so hin.'], opt: [
      { t: 'Nach Fallen suchen und öffnen', p: ['finger', sg], ok: { t: 'Eine Nadel, ein Draht, ein Klick. Sie gehört euch.', gold: 24, item: 'trank', ep: 10, z }, pr: { t: 'Die Nadel erwischt einen Finger, der Inhalt entschädigt.', gold: 18, schaden: '1d4', z }, fe: { t: 'Die Truhe schließt sich wieder. Mit Schwung. Über einer Hand.', schaden: '1d8', z } },
      { t: 'Sie mit Gewalt aufbrechen', p: ['athletik', sg + 1], ok: { t: 'Holz splittert, Gold rollt. Subtil war es nicht.', gold: 20, z }, fe: { t: 'Der Lärm hallt lange nach.', uhr: 1, z } },
      { t: 'Der Truhe viel Glück wünschen und weitergehen', eff: { t: 'Hinter euch macht sie ein enttäuschtes Geräusch.', ep: 5, z } }] }),
    (o, z, sg) => ({ text: ['Zwei Kobolde streiten um einen Helm. Beide haben gute Argumente und einen Spieß. Als sie euch bemerken, fragen sie: „Ihr da! Wem gehört er?“'], opt: [
      { t: 'Ein weises Urteil sprechen', p: ['wissen', sg - 1], ok: { t: 'Montag bis Mittwoch der eine, Donnerstag bis Samstag der andere, sonntags darf er sich ausruhen. Beide sind begeistert und zeigen euch eine Abkürzung.', ep: 12, vorteil: 1, z }, fe: { t: 'Jetzt sind sie sich einig. Leider gegen euch.', schaden: '1d6', z } },
      { t: 'Beide anbrüllen, bis Ruhe ist', p: ['einschuechtern', sg], ok: { t: 'Sie salutieren, schenken euch den Helm samt Inhalt und verschwinden. Im Helm liegen Münzen.', gold: 15, ep: 10, z }, fe: { t: 'Sie brüllen zurück. Es hallt.', uhr: 1, z } },
      { t: 'Den Helm für 8 Gold kaufen und verschenken', gold: 8, eff: { gold: -8, t: 'Die Kobolde schauen sich an. Das hat noch nie jemand getan. Einer weint. Der andere drückt euch eine Hasenpfote in die Hand.', item: 'hasenpfote', ep: 8, z } }] }),
    (o, z, sg) => ({ text: ['Nebel zieht auf und bringt Stimmen mit. Sie klingen wie Leute, die ihr kennt, und sie rufen euch in verschiedene Richtungen.'], opt: [
      { t: 'Ohren zu und dem echten Weg folgen', p: ['ausdauer', sg], ok: { t: 'Ihr geht Schulter an Schulter. Die Stimmen werden erst laut, dann beleidigt, dann leise.', ep: 12, z }, fe: { t: 'Eine der Stimmen kennt etwas, das sie nicht kennen dürfte. Das trifft.', alle: '1d4', z } },
      { t: 'Auf den Wind und das Moos achten', p: ['wildnis', sg], ok: { t: 'Moos lügt nicht. Ihr kommt genau dort heraus, wo ihr hinwolltet.', ep: 12, vorteil: 1, z }, fe: { t: 'Dieses Moos lügt.', uhr: 1, z } },
      { t: 'Stehen bleiben, bis der Nebel weg ist', eff: { t: 'Zwei Stunden. Dann ist er weg und mit ihm euer Proviant.', uhr: 1, z } }] }),
    (o, z, sg) => ({ text: ['Eine Statue mit ausgestreckter Hand. In der Handfläche liegt ein Schlüssel, um ihr Handgelenk läuft ein feiner Riss. Am Sockel steht: „Tausch.“'], opt: [
      { t: 'Den Schlüssel blitzschnell greifen', p: ['finger', sg + 1], ok: { t: 'Die Hand schließt sich um Luft. Der Schlüssel passt in ein Fach im Sockel.', gold: 26, ep: 12, z }, fe: { t: 'Die Hand ist schneller. Ihr bekommt eure Finger zurück, etwas flacher.', schaden: '1d8', z } },
      { t: 'Die Statue genau untersuchen', p: ['wahrnehmung', sg - 1], ok: { t: 'In der anderen Hand, hinter dem Rücken, hält sie das eigentlich Wertvolle.', item: 'starktrank', ep: 10, z }, fe: { t: 'Ihr starrt sie an. Sie starrt zurück. Sie blinzelt nicht zuerst.', z } },
      { t: '5 Gold in die Hand legen', gold: 5, eff: { gold: -5, t: 'Die Hand schließt sich sanft, öffnet sich wieder und bietet euch den Schlüssel an. Im Sockel liegt ein Heiltrank.', item: 'trank', ep: 8, z } }] }),
    (o, z, sg) => ({ text: ['Jemand ist hier vor euch gewesen. Ein kaltes Lagerfeuer, drei Schlafrollen, vier Paar Stiefel. Von den Leuten keine Spur.'], opt: [
      { t: 'Die Spuren lesen', p: ['wildnis', sg], ok: { t: 'Sie sind weggegangen, nicht geschleift worden, und zwar rückwärts. Ihr wisst jetzt, wovor. Das hilft.', vorteil: 1, ep: 12, z }, fe: { t: 'Ihr zertretet die eine Spur, die zählt.', z } },
      { t: 'Das Lager durchsuchen', p: ['wahrnehmung', sg], ok: { t: 'In einem Stiefel: Gold. In einem anderen: ein Heiltrank. Im dritten: etwas, das ihr nicht noch einmal anfasst.', gold: 10, item: 'trank', ep: 8, z }, fe: { t: 'Es war der falsche Stiefel zuerst.', schaden: '1d4', z } },
      { t: 'Nichts anfassen', eff: { t: 'Beim Weggehen habt ihr das Gefühl, dass jemand erleichtert ausatmet.', ep: 4, z } }] })
  ];
  function streifzug(g, stufe) {
    const R = KL.rules, o = R.pick(g, orte), ziel = R.pick(g, ziele), name = R.pick(g, o.name), sg = 11 + Math.floor(stufe / 2);
    const ev = R.shuffle(g, begegnungen).slice(0, 4), s = {};
    const fight = n => Array.from({ length: n }, () => R.pick(g, o.feinde));
    const boss = R.pick(g, o.boss.filter(b => b !== 'wyrm' || stufe >= 3)), bname = KL.data.bestiarium[boss].name;
    const ereignis = (i, z) => ({ ort: name, kulisse: o.kulisse, ...ev[i](o, z, sg) });
    s.start = { ort: name, kulisse: o.kulisse, text: [`Der Auftrag hing schief am Brett: „${ziel.auftrag}.“ ${ziel.warum}`, `Die Spur führt hierher. ${name} sieht genau so aus, wie der Name klingt.`], opt: [{ t: 'Aufbrechen', z: 's1' }, { t: 'Erst die Umgebung auskundschaften', p: ['wahrnehmung', sg], ok: { t: 'Ihr findet einen Pfad, den lange niemand benutzt hat. Er spart euch Ärger.', vorteil: 1, ep: 8, z: 's1' }, fe: { t: 'Etwas hat euch auch ausgekundschaftet.', uhr: 1, z: 's1' } }] };
    s.s1 = ereignis(0, 's2');
    const f1 = fight(3), f2 = fight(3).concat(R.pick(g, o.feinde));
    const kampfszene = (f, z, zurueck, txt) => ({ ort: name, kulisse: o.kulisse, text: [txt], opt: [
      { t: 'Vorbeischleichen', p: ['schleichen', sg + 2], ok: { t: 'Atem anhalten, Schatten suchen, weitergehen. Niemand hebt den Kopf.', ep: 14, z }, fe: { t: 'Ein Stein rollt. Natürlich rollt ein Stein.', kampf: { gegner: f, sieg: z, flucht: zurueck } } },
      { t: 'Angreifen', eff: { kampf: { gegner: f, sieg: z, flucht: zurueck } } }] });
    s.s2 = kampfszene(f1, 's3', 's2b', `Vor euch versperrt etwas den Weg: ${aufzaehlen(f1)}. Noch haben sie euch nicht bemerkt.`);
    s.s2b = { ort: name, kulisse: o.kulisse, text: ['Ihr habt sie abgehängt, aber der Umweg kostet Zeit und Nerven.'], eff: { uhr: 1 }, opt: [{ t: 'Weiter', z: 's3' }] };
    s.s3 = ereignis(1, 's4');
    s.s4 = { ort: name + ', ein stiller Winkel', kulisse: o.kulisse, text: ['Windgeschützt, trocken, nur ein Zugang. Besser wird es heute nicht.'], opt: [
      { t: 'Hier rasten', eff: { t: 'Ihr schlaft abwechselnd. Die zweite Wache schwört, dass etwas zugesehen hat.', rast: 1, uhr: 1, z: 's5' } }, { t: 'Weiter, solange die Beine tragen', eff: { ep: 8, z: 's5' } }] };
    s.s5 = ereignis(2, 's6');
    s.s6 = kampfszene(f2, 's7', 's6b', `Wachen, und diesmal sind sie aufmerksam: ${aufzaehlen(f2)}. Dahinter liegt, was ihr sucht.`);
    s.s6b = { ort: name, kulisse: o.kulisse, text: ['Durch einen Spalt, auf dem Bauch, mit angehaltenem Atem. Ihr seid drin, aber nicht unverletzt.'], eff: { alle: '1d4' }, opt: [{ t: 'Weiter', z: 's7' }] };
    s.s7 = { ort: name + ', das Herz', kulisse: o.kulisse, text: [`Am Ende wartet ${bname}. Der Boden ist übersät mit den Sachen derer, die vor euch hier waren.`], opt: [
      { t: 'Verhandeln', p: ['ueberzeugen', sg + 4], ok: { t: 'Ihr redet lange. Am Ende tauscht ihr eine Geschichte gegen freien Weg. Niemand wird euch das glauben.', ep: 45, z: 'ende' }, fe: { t: 'Es hört euch höflich zu. Dann greift es an.', kampf: { gegner: [boss, f1[0], f1[1]], sieg: 'ende', flucht: 'flucht' } } },
      { t: 'Eine Schwachstelle suchen', p: ['wahrnehmung', sg + 1], ok: { t: 'Da. Eine alte Wunde, die nie richtig verheilt ist. Die Wachen sehen gerade woanders hin.', kampf: { gegner: [boss], sieg: 'ende', flucht: 'flucht' } }, fe: { t: 'Es hat eure gefunden.', schaden: '1d6', kampf: { gegner: [boss, f1[0], f1[1]], sieg: 'ende', flucht: 'flucht' } } },
      { t: 'Angreifen', eff: { kampf: { gegner: [boss, f1[0], f1[1]], sieg: 'ende', flucht: 'flucht' } } }] };
    const lohnItem = R.pick(g, ['brille', 'dietrich', 'ahnenband', 'siegelring', 'starktrank', 'starktrank', 'wanderstab']);
    s.ende = { ort: 'Auf dem Heimweg', kulisse: o.kulisse, ende: 'gut', text: [ziel.ende, 'Als die Lichter der Krummen Laterne auftauchen, hat niemand von euch noch trockene Socken.'], lohn: { gold: 35 + stufe * 10, ep: 30, item: lohnItem }, fazit: `Auftrag erfüllt: ${ziel.auftrag}.` };
    s.flucht = { ort: 'Auf dem Rückzug', kulisse: o.kulisse, ende: 'verloren', text: ['Ihr lauft, bis nur noch euer eigener Atem zu hören ist. Der Auftrag bleibt am Brett hängen, jetzt mit eurem Blut daran.'], lohn: { gold: 0, ep: 15 }, fazit: 'Rückzug. Manchmal ist das die klügste Entscheidung des Tages.' };
    s.niederlage = { ort: 'Vor der Taverne', kulisse: 'dorf', ende: 'verloren', text: ['Jemand hat euch gefunden und vor der Tür abgelegt, ordentlich nebeneinander. Morle seufzt und holt die Verbände.'], lohn: { gold: -10, ep: 12 }, fazit: 'Besiegt, aber am Leben.' };
    return { id: 'streif', name: `${name}: ${ziel.auftrag}`, kulisse: o.kulisse, uhr: { name: 'Gefahr', max: 6 }, start: 'start', auftrag: { titel: ziel.auftrag, ziel: ziel.warum }, szenen: s };
  }
  function aufzaehlen(ids) {
    const z = {}; ids.forEach(i => z[i] = (z[i] || 0) + 1);
    const teile = Object.entries(z).map(([i, n]) => `${n}× ${KL.data.bestiarium[i].name}`);
    return teile.length > 1 ? teile.slice(0, -1).join(', ') + ' und ' + teile.at(-1) : teile[0];
  }
  const erfuellt = (wenn, f) => !wenn || (wenn[0] === '!' ? !f[wenn.slice(1)] : !!f[wenn]);

  KL.adventures = { glocke, streifzug, erfuellt, begegnungen };
})(globalThis);
