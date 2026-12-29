// Spielablauf ohne Oberfläche: Regeln, Prüfung der Antworten und ganze Abenteuer mit der einfachen Spielleitung.
const test = require('node:test'), assert = require('node:assert');
const KB = require('./lade')('kern', 'daten', 'monster', 'regeln', 'kampf', 'karte', 'portrait', 'lesen', 'spielleiter', 'spiel', 'ersatz'), { D, R, C, SL, Spiel, Ersatz, Lesen } = KB;
const held = (o) => { const h = R.erschaffe({ name: 'Mira', volk: 'mensch', klasse: 'kaempfer', ...(o || {}) }); Object.assign(h, { log: [], aufgaben: [], tag: 1, stunde: 9, vorschlaege: [] }); return h; };
const kaempfe = S => { const h = S.h, Z = { K: h.kampf, h, auto: 1 }; let n = 0; while (!h.kampf.ende && n++ < 5000) { if (h.kampf.frage) { C.antwort(Z, C.autoAntwort(Z)); continue; } if (C.schritt(Z)) continue; if (!h.kampf.ende && !h.kampf.frage && !h.kampf.schlange.length && C.amZug(Z).held) C.auto(Z); } assert.ok(n < 5000, 'Kampf endet nicht'); };
const zahlen = o => { for (const k of ['tp', 'ep', 'gold', 'stufe']) assert.ok(Number.isFinite(o[k]) && o[k] >= 0, k + '=' + o[k]); };

test('jede Klasse und jedes Volk ergibt einen gültigen Bogen bis Stufe 10', () => {
  for (const k in D.klassen) for (const v in D.voelker) { const h = held({ klasse: k, volk: v }); assert.ok(R.rk(h) >= 9 && R.mtp(h) >= 6, k + v); for (const z of [...h.zauber, ...h.tricks]) assert.ok(D.zauber[z], z); while (h.stufe < 10) R.steigeAuf(h); assert.ok(Object.values(h.attr).every(x => x <= 20)); assert.ok(R.angriffe(h).length); if (D.klassen[k].vz) assert.equal(h.zauber.length, D.klassen[k].vz[10], k); for (const x of R.vorraete(h)) assert.ok(x.max > 0 && x.frei === x.max, k + x.id); }
});
test('bekannte Werte stimmen mit dem Regelwerk überein', () => {
  const k = held(); assert.deepEqual([k.attr.sta, R.mtp(k), R.rk(k), R.ueb(k)], [17, 12, 16, 2]); const m = held({ klasse: 'magier' }); assert.equal(R.zsg(m), 13); assert.deepEqual(R.plaetzeMax(m), [2]); while (m.stufe < 5) R.steigeAuf(m); assert.deepEqual(R.plaetzeMax(m), [4, 3, 2]); assert.equal(R.ueb(m), 3);
  const x = held({ klasse: 'hexenmeister' }); while (x.stufe < 5) R.steigeAuf(x); assert.deepEqual(R.plaetzeMax(x), [0, 0, 2]); R.nimmPlatz(x, 3); R.kurzeRast(x); assert.equal(R.platzFuer(x, 1), 3); assert.equal(KB.monster.wolf.rk, 12); assert.equal(KB.monster.ogre.tp, 68);
});
test('Rasten geben zurück, was sie sollen', () => { const h = held({ klasse: 'kaempfer' }); h.tp = 1; R.nimm(h, 'schnaufen', 2); const r = R.kurzeRast(h); assert.ok(r.heil > 0 && h.tw === 1); assert.equal(R.frei(h, 'schnaufen'), 1); R.langeRast(h); assert.equal(h.tp, R.mtp(h)); assert.equal(h.tw, 0); });
test('Ausrüstung: Schild und Zweihänder schließen sich aus, Rüstung braucht Übung', () => { const h = held(), s = h.ding.find(x => x.k === 'schild'), z = h.ding.find(x => x.k === 'zweihandschwert'), rk = R.rk(h); assert.equal(R.legeAn(h, s.i), ''); assert.equal(h.trag.haupt, undefined); assert.equal(R.rk(h), rk + 2 + (h.stil === 'verteidigung' ? 1 : 0)); R.legeAn(h, z.i); assert.equal(h.trag.neben, undefined); const m = held({ klasse: 'magier' }); R.gibDing(m, { n: 'Plattenpanzer' }); assert.match(R.legeAn(m, m.ding.find(x => x.k === 'plattenpanzer').i), /keine Übung/); });

test('Antworten der Spielleitung werden begrenzt und repariert', () => {
  const s = SL.saeubere; assert.equal(SL.lies('Hier: ```json\n{"a":1,}\n``` fertig').a, 1); assert.equal(SL.lies('{"erzaehlung":"eins\nzwei"}').erzaehlung, 'eins\nzwei'); assert.equal(SL.halb('{"erzaehlung":"Es reg'), 'Es reg'); assert.equal(SL.halb('{"erzaehlung":"Sie sagt \\"ja\\" und\\'), 'Sie sagt "ja" und');
  const z = s.zug({ erzaehlung: 'Text', gold: 1e9, ep: 99999, schaden: { wurf: '99d99' }, kampf: { gegner: [{ art: 'gibtsnicht' }, { art: 'Wolf', anzahl: 99 }] }, raum: { name: 'X', art: 'quatsch', merkmale: ['altar', 'laser'] }, vorschlaege: [1, 'b', 'c', 'd'], figuren: 'nein' });
  assert.equal(z.gold, 5000); assert.equal(z.ep, 600); assert.equal(z.schaden, null); assert.deepEqual(z.kampf.gegner, [{ art: 'wolf', n: null, anzahl: 8 }]); assert.deepEqual([z.raum.art, z.raum.merkmale], ['raum', ['altar']]); assert.equal(z.vorschlaege.length, 3); assert.deepEqual(z.figuren, []); assert.equal(s.zug({}), null); assert.equal(s.zug(null), null); assert.equal(s.welt({ name: 'x' }), null);
  const c = s.charakter({ name: 'A', volk: 'elf', klasse: 'magier', zug: { haar: 'regenbogen', extra: ['narbe', 'jetpack'] } }, { zug: { haar: 'rot' }, volk: 'zwerg' }); assert.deepEqual([c.volk, c.zug.haar, c.zug.extra], ['zwerg', 'rot', ['narbe']]);
});
test('Begegnungen werden an die Stufe angepasst', () => { const h = held(); for (const art in KB.monster) { const l = C.begegnung(h, [{ art, anzahl: 8 }], 0, 1); assert.ok(l.length >= 1 && l.length <= 6); assert.ok(l.reduce((s, g) => s + KB.monster[g.art].ep, 0) <= 100, art); } });
test('Räume überlappen nicht, sind begehbar und passen in den Speicher', () => {
  for (let v = 0; v < 25; v++) { const o = { id: 'o' + v, raeume: [], gaenge: [] }; let vor = null; for (let i = 0; i < 18; i++) { const r = KB.Karte.fuege(o, { name: 'R' + i, art: KB.wahl(D.raumArten), groesse: KB.wahl(['klein', 'mittel', 'gross']), richtung: KB.wahl(['nord', 'ost', 'Süden', 'links', '?']), merkmale: [KB.wahl(Object.keys(D.merkmale)), KB.wahl(Object.keys(D.merkmale))] }, vor); assert.ok(r.z.join('').split('.').length > 15, r.art); vor = KB.rnd() < 0.7 ? r.id : KB.wahl(o.raeume).id; } for (const a of o.raeume) for (const b of o.raeume) if (a !== b) assert.ok(!(a.x < b.x + b.b && b.x < a.x + a.b && a.y < b.y + b.h && b.y < a.y + a.h), 'Überlappung'); assert.equal(o.gaenge.length, 17); assert.ok(!/NaN|undefined/.test(KB.Karte.malOrt(o, { hier: vor }))); assert.ok(JSON.stringify(o).length < 60000); }
});
test('ganze Abenteuer laufen durch, die Welt merkt sich Heldinnen und Orte', () => {
  let siege = 0, tode = 0; for (let lauf = 0; lauf < 25; lauf++) {
    const S = Spiel.leer(); for (let nr = 0; nr < 2; nr++) {
      const l = Lesen.figur(KB.wahl(['Ich heiße Mira, eine Elfe und Magierin', 'Ein Ork, Barbar', 'Zwergin, Klerikerin', 'Schurke, Halbling'])), c = Ersatz.charakter(l), h = held({ ...c }); S.helden[h.id] = h; S.h = h; let aus;
      if (!S.welt) { Spiel.gruende(S, Ersatz.welt(h)); } else Spiel.wendeAn(S, Ersatz.zug(S, { art: 'ankunft' }));
      for (let i = 0; i < 70 && h.status === 'lebt'; i++) {
        if (h.offen) { const p = h.offen, w = R.probe(h, p); h.offen = null; aus = Spiel.wendeAn(S, Ersatz.zug(S, { art: 'wurf', t: 'x', wurf: w })); } else aus = Spiel.wendeAn(S, Ersatz.zug(S, { art: 'tat', t: KB.wahl(h.vorschlaege.length ? h.vorschlaege : ['Ich sehe mich um']) }));
        if (aus.kampf) { assert.ok(Spiel.kampf(S, aus.kampf)); JSON.parse(JSON.stringify(h.kampf)); kaempfe(S); const b = Spiel.kampfEnde(S); if (b.ende === 'sieg') siege++; if (b.ende === 'gefallen' || b.ende === 'tot') { tode++; if (KB.rnd() < 0.3) { Spiel.stirb(S); break; } h.tp = 1; Spiel.wendeAn(S, Ersatz.zug(S, { art: 'erwachen' })); } else Spiel.wendeAn(S, Ersatz.zug(S, { art: 'kampf', t: b.text })); }
        while (R.bereitFuerStufe(h)) R.steigeAuf(h); zahlen(h); assert.ok(S.orte[h.ort], 'Ort fehlt'); assert.ok(S.orte[h.ort].raeume.some(r => r.id === h.raum), 'Raum fehlt'); assert.ok(h.log.length <= 90);
      }
      const L = SL.lagebild(S, 'Hallo'); assert.ok(L.length < 26000, 'Lagebild ' + L.length); assert.ok(!/undefined|NaN|\[object/.test(L), L.match(/.{40}(undefined|NaN|\[object).{40}/)); if (nr) assert.match(L, /FRÜHERE HELDINNEN/);
    }
    assert.equal(Object.keys(S.helden).length, 2); for (const o of Object.values(S.orte)) assert.ok(JSON.stringify(o).length < 120000);
  }
  assert.ok(siege > 30, 'Siege ' + siege); console.log(`# Siege ${siege}, Niederlagen ${tode}`);
});
