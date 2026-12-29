const test = require('node:test'), assert = require('node:assert/strict');
const KL = require('./load.js'), R = KL.rules, D = KL.data, GM = KL.gm, A = KL.adventures;
const party = n => D.fertige.slice(0, n).map(o => R.newHero(o));

function fight(seed, n, level, foes) {
  const g = { s: seed }, heroes = party(n), inv = [{ ...D.items.trank, n: 2 }];
  for (const h of heroes) { while (h.level < level) R.gainEp(h, 60 * h.level); 
    while (h.punkte) R.applyLevel(h, 'ability', R.levelChoices(h).abilities[0]) || R.applyLevel(h, 'attr', D.klassen[h.klasse].haupt) || R.applyLevel(h, 'attr', 'zae');
    R.rest(h, true);
  }
  const c = R.startCombat(g, heroes, R.scaleEnemies(foes, n, level));
  for (let i = 0; i < 400 && !R.outcome(c); i++) {
    const u = R.current(c);
    if (u.side === 'gegner') { R.enemyAct(g, c); continue; }
    const h = heroes.find(x => x.id === u.id), act = R.autoAct(c, h, inv);
    if (act.typ === 'trank') act.item = R.takeItem(inv, act.item.name);
    assert.ok(R.heroAct(g, c, h, act), 'Automatik wählt nur erlaubte Handlungen: ' + JSON.stringify(act));
  }
  return { res: R.outcome(c), c, heroes, g };
}
const winRate = (n, level, foes, runs = 300) => { let w = 0, tp = 0, rd = 0; for (let i = 0; i < runs; i++) { const f = fight(i * 97 + 5, n, level, foes); if (f.res === 'sieg') w++; const hs = R.side(f.c, 'held'); tp += hs.reduce((a, u) => a + u.hp, 0) / hs.reduce((a, u) => a + u.max, 0) / runs; rd += f.c.round / runs; } return [w / runs, tp, rd]; };

test('Würfelausdrücke', () => {
  const g = { s: 1 };
  for (let i = 0; i < 500; i++) { const r = R.roll(g, '2w6+3').total; assert.ok(r >= 5 && r <= 15); }
  assert.equal(R.roll(g, '1d8-1+2d4').dice.length, 3);
  for (const bad of ['', 'abc', '2d', '0d6', '99999d6', '2d6;alert(1)']) assert.equal(R.parseDice(bad), null, bad);
});
test('gleicher Startwert, gleiche Würfe', () => {
  const a = { s: 42 }, b = { s: 42 };
  assert.deepEqual(Array.from({ length: 50 }, () => R.die(a, 20)), Array.from({ length: 50 }, () => R.die(b, 20)));
});
test('W20 ist gleichverteilt', () => {
  const g = { s: 7 }, n = Array(21).fill(0); for (let i = 0; i < 40000; i++) n[R.die(g, 20)]++;
  for (let i = 1; i <= 20; i++) assert.ok(Math.abs(n[i] - 2000) < 220, i + ': ' + n[i]);
});
test('angezeigte Chancen stimmen mit den Würfen überein', () => {
  for (const adv of [false, true]) {
    const g = { s: 3 }, o = R.odds(3, 13, adv), c = { ok: 0, preis: 0, fehl: 0 }, N = 40000;
    for (let i = 0; i < N; i++) { const d = adv ? Math.max(R.die(g, 20), R.die(g, 20)) : R.die(g, 20), r = R.grade(d, 3, 13); c[r === 'krit' ? 'ok' : r === 'patzer' ? 'fehl' : r]++; }
    for (const k in c) assert.ok(Math.abs(c[k] / N * 100 - o[k]) < 1.2, k);
  }
});
test('Aufstieg vergibt Punkte und bucht die Wahl', () => {
  const h = party(1)[0], hp = R.maxHp(h);
  assert.equal(R.gainEp(h, 60 + 120), 2); assert.equal(h.level, 3); assert.ok(R.maxHp(h) > hp);
  assert.ok(R.applyLevel(h, 'ability', 'luft')); assert.ok(!R.applyLevel(h, 'ability', 'luft')); assert.ok(R.applyLevel(h, 'attr', 'kra')); assert.ok(!R.applyLevel(h, 'attr', 'kra'));
});
test('Ausrüsten tauscht mit dem Rucksack', () => {
  const h = party(1)[0], inv = []; R.addItem(inv, D.items.zweihaender);
  assert.ok(R.equip(h, inv, 'Zweihänder')); assert.equal(h.gear.waffe.name, 'Zweihänder'); assert.deepEqual(inv.map(i => i.name), ['Langschwert']);
});
test('Nahkampf erreicht erst die vordere Reihe', () => {
  const g = { s: 5 }, hs = party(3), c = R.startCombat(g, hs, R.scaleEnemies(['raeuber', 'schuetze'], 3, 1));
  const ids = R.validTargets(c, hs[0], { typ: 'angriff' }); assert.deepEqual(ids.map(i => c.units[i].row), ['vorn']);
  assert.equal(R.validTargets(c, hs[1], { typ: 'angriff' }).length, 2);
});
test('Balance: Kämpfe des Abenteuers sind fordernd, aber gewinnbar', () => {
  const rows = [];
  for (const [name, foes, lv] of [['Knechte', ['raeuber', 'raeuber'], 1], ['Damm', ['moorleiche', 'moorleiche', 'moorleiche'], 1], ['Lichter', ['irrlicht', 'irrlicht', 'irrlicht'], 1], ['Schiff', ['skelett', 'skelett', 'skelett', 'skelett'], 1], ['Ilse', ['ilse', 'moorleiche', 'moorleiche'], 2]])
    for (const n of [1, 2, 3]) rows.push([name, n, ...winRate(n, lv, foes)]);
  for (const b of ['hexe', 'oger', 'golem', 'hauptmann', 'wyrm']) for (const lv of b === 'wyrm' ? [3, 6] : [1, 3, 6]) rows.push([b + ' St. ' + lv, 3, ...winRate(3, lv, [b, 'wolf', 'raeuber'])]);
  console.log(rows.map(r => `${r[0]} x${r[1]}: ${(r[2] * 100).toFixed(0)} % Siege, ${(r[3] * 100).toFixed(0)} % TP übrig, ${r[4].toFixed(1)} Runden`).join('\n'));
  for (const [name, n, w] of rows) assert.ok(w >= (n === 1 ? .5 : .6), `${name} mit ${n}: ${w}`);
});
function checkAdventure(a) {
  const seen = new Set(), todo = [a.start, 'niederlage'];
  const go = z => { if (z) { assert.ok(a.szenen[z], 'Ziel fehlt: ' + z); todo.push(z); } };
  const eff = (e, wo) => { if (!e) return; go(e.z); if (e.item) assert.ok(D.items[e.item], wo + e.item); if (e.kampf) { go(e.kampf.sieg); go(e.kampf.flucht); assert.ok(e.kampf.sieg); e.kampf.gegner.forEach(x => assert.ok(D.bestiarium[x], x)); } };
  while (todo.length) {
    const id = todo.pop(); if (seen.has(id)) continue; seen.add(id);
    const s = a.szenen[id]; assert.ok(D.kulissen.includes(s.kulisse), s.kulisse); eff(s.eff, id);
    if (s.ende) { assert.ok(s.fazit && s.lohn); if (s.lohn.item) assert.ok(D.items[s.lohn.item]); continue; }
    for (const o of s.opt) {
      eff(o.eff, id); eff(o.ok, id); eff(o.pr, id); eff(o.fe, id); go(o.z);
      if (o.p) { assert.ok(D.skills[o.p[0]], o.p[0]); assert.ok(o.ok && o.fe, id + ': ' + o.t); }
    }
    assert.ok(s.opt.some(o => !o.wenn && !o.gold && (o.z || (o.eff && (o.eff.z || o.eff.kampf)) || (o.p && (o.ok.z || o.ok.kampf) && (o.fe.z || o.fe.kampf)))), 'Sackgasse in ' + id);
  }
  return seen;
}
test('Die Glocke: alle Szenen erreichbar, keine Sackgassen', () => {
  const seen = checkAdventure(A.glocke); assert.deepEqual(Object.keys(A.glocke.szenen).filter(k => !seen.has(k)), []);
});
test('500 Streifzüge sind spielbar und bleiben speicherbar', () => {
  for (let i = 0; i < 500; i++) { const a = A.streifzug({ s: i }, 1 + i % 8); checkAdventure(a); assert.deepEqual(JSON.parse(JSON.stringify(a)), a); }
});
test('Spielleitung: Vorschläge werden begrenzt', () => {
  const p = party(3), t = GM.cleanTurn({ text: 'Hallo', optionen: [{ text: 'Los', fertigkeit: 'Schleichen', sg: 99 }, { text: '' }], effekte: { gold: 99999, ep: 5000, schaden: [{ held: 'Runa', wurf: '50d100' }, { held: 'Niemand', wurf: '1d6' }], gegenstaende: [{ name: 'Weltenspalter', typ: 'waffe', wuerfel: '9d12', bonus: 50 }] }, gegner: [{ art: 'wyrm' }, { art: 'wyrm' }, { art: 'einhorn' }], kulisse: 'mond' }, { party: p, stufe: 1, grade: 'ok' });
  assert.deepEqual(t.optionen, [{ t: 'Los', skill: 'schleichen', sg: 22 }]); assert.equal(t.gold, 40); assert.equal(t.ep, 25);
  assert.deepEqual(t.schaden, [{ held: 'h1', wurf: '1d6' }]); assert.equal(t.gegenstaende[0].bonus, 2); assert.equal(t.gegenstaende[0].die, '1d8');
  assert.equal(t.gegner.length, 1); assert.equal(t.kulisse, null);
});
test('Spielleitung: ein Fehlschlag bringt keine Beute', () => {
  const t = GM.cleanTurn({ text: 'x', effekte: { gold: 50, vorteil: true, gegenstaende: [{ name: 'Ring' }], heilung: [{ held: 'alle', wurf: '1d6' }] } }, { party: party(1), grade: 'fehl' });
  assert.equal(t.gold, 0); assert.equal(t.vorteil, false); assert.deepEqual(t.gegenstaende, []); assert.deepEqual(t.heilung, []);
});
test('Antworten lesen, auch halbe und unsaubere', () => {
  assert.equal(GM.partialText('{"text":"Es ist \\"still\\".\\nDann'), 'Es ist "still".\nDann');
  assert.equal(GM.partialText('Thinking...'), '');
  assert.deepEqual(GM.parseJson('```json\n{"a":[1,2,],}\n```'), { a: [1, 2] }); assert.equal(GM.parseJson('nichts'), null);
});
test('Deutung freier Eingaben ohne Claude', () => {
  const t = { 'Ich klettere die Mauer hoch': 'athletik', 'Ich schleiche mich an': 'schleichen', 'ich lüge ihn an': 'taeuschen', 'Ich rede mit dem Vogt': 'ueberzeugen', 'Ich knacke das Schloss': 'finger', 'Ich durchsuche den Raum': 'wahrnehmung', 'Ich verbinde die Wunde': 'heilkunde' };
  for (const k in t) assert.equal(GM.guess(k).skill, t[k], k);
  assert.equal(GM.guess('Ich werfe ihm Sand in die Augen').wirkung, 'betaeubt');
  const o = A.glocke.szenen.ankunft.opt.map(x => x.t);
  assert.equal(GM.matchOption('Ich klopfe beim Vogt an', o), 2); assert.equal(GM.matchOption('Ich tanze', o), -1);
});
test('Zeichnungen entstehen für alle Varianten', () => {
  const h = party(1)[0];
  for (const volk in D.voelker) for (const klasse of [...Object.keys(D.klassen), 'eigen']) for (let haar = 0; haar < 7; haar++) for (let bart = 0; bart < 4; bart++) assert.ok(!/undefined|NaN/.test(KL.art.portrait({ ...h, volk, klasse, look: { haut: 3, haar, bart, farbe: 1, augen: 1 } })));
  for (const m in D.bestiarium) assert.ok(!/undefined|NaN/.test(KL.art.monster(m)));
  for (const k of D.kulissen) assert.ok(!/undefined|NaN/.test(KL.art.landscape(k, 4)), k);
});
