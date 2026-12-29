// Textleser: Beschreibung, Änderungen und Kampfbefehle.
const test = require('node:test'), assert = require('node:assert');
const KB = require('./lade')('kern', 'daten', 'monster', 'regeln', 'kampf', 'lesen'), L = KB.Lesen;
test('liest Name, Volk, Klasse und Aussehen aus freiem Text', () => {
  const m = L.figur('Ich heiße Mira Kaltwasser, eine junge Waldelfe mit langen silbernen Haaren und grünen Augen. Sie war Fallenstellerin, ist flink und trägt einen Langbogen. Über dem linken Auge hat sie eine Narbe.');
  assert.equal(m.name, 'Mira Kaltwasser'); assert.equal(m.volk, 'elf'); assert.equal(m.linie, 'waldelf'); assert.equal(m.form, 'w'); assert.equal(m.waffe, 'langbogen');
  assert.deepEqual([m.zug.haar, m.zug.haarart, m.zug.augen, m.zug.extra[0]], ['silber', 'lang', 'gruen', 'narbe']);
  const b = L.figur('Borin Eisenfaust, ein alter Zwerg, Kleriker, mit geflochtenem rotem Bart und Glatze. Mürrisch, aber zäh.');
  assert.equal(b.name, 'Borin Eisenfaust'); assert.deepEqual([b.zug.haar, b.zug.haarart, b.zug.bart, b.zug.alter], ['rot', 'glatze', 'zopfbart', 'alt']); assert.deepEqual([b.stark, b.schwach], [['kon'], ['cha']]);
  const t = L.figur('Ein Tiefling Hexenmeister mit violetter Haut, schwarzen Haaren, gelben Augen und einem Pakt mit etwas unter dem Meer'); assert.equal(t.name, null); assert.deepEqual([t.volk, t.klasse, t.zug.haut, t.zug.haar, t.zug.augen], ['tiefling', 'hexenmeister', 'violett', 'schwarz', 'gelb']);
});
test('erkennt alle Klassen in beiden Formen', () => { for (const k in KB.D.klassen) for (const n of [KB.D.klassen[k].n, KB.D.klassen[k].w]) assert.equal(L.figur('Ein Mensch, ' + n).klasse, k, n); });
test('erkennt alle Völker', () => { for (const [t, v] of [['eine Zwergin', 'zwerg'], ['ein Elf', 'elf'], ['eine Gnomin', 'gnom'], ['ein Goliath', 'goliath'], ['ein Halbling', 'halbling'], ['eine Ork', 'ork'], ['ein Tiefling', 'tiefling'], ['ein Drachenblütiger', 'drachenbluetig'], ['ein Mensch', 'mensch']]) assert.equal(L.figur(t).volk, v, t); });
test('ändert das Aussehen auf Zuruf', () => {
  let z = { haar: 'braun', haarart: 'kurz', extra: ['narbe'] };
  z = L.aendere(z, 'Mach die Haare rot und länger'); assert.deepEqual([z.haar, z.haarart, z.extra], ['rot', 'lang', ['narbe']]);
  z = L.aendere(z, 'gib ihr eine Augenklappe und einen Hut'); assert.deepEqual(z.extra, ['narbe', 'augenklappe', 'hut']);
  z = L.aendere(z, 'Augenklappe weg, keine Narbe'); assert.deepEqual(z.extra, ['hut']);
  z = L.aendere(z, 'ohne Hut, dafür Sommersprossen und graue Augen'); assert.deepEqual([z.extra, z.augen, z.haar], [['sommersprossen'], 'grau', 'rot']);
});
test('versteht Kampfbefehle', () => {
  const h = KB.R.erschaffe({ name: 'T', klasse: 'magier', volk: 'mensch' }), z = []; for (let y = 0; y < 10; y++) z.push(y % 9 ? '#' + '.'.repeat(10) + '#' : '#'.repeat(12));
  let K; do K = KB.C.neu(h, { b: 12, h: 10, z }, [{ art: 'goblin-warrior' }, { art: 'goblin-warrior' }]); while (K.reihe[K.am] !== 'held'); const Z = { K, h }, a = KB.C.aktionen(Z), w = KB.C.alle(Z).map(o => ({ id: o.id, n: o.n, feind: o.seite === 'feind', d: KB.C.abst(o, K.w.held), tp: o.tp }));
  const g2 = w.find(o => / 2$/.test(o.n)).id;
  assert.deepEqual(L.kampf('Ich wirke Magisches Geschoss auf Goblin 2', a, w), { id: 'z:geschoss', ziel: g2 }); assert.equal(L.kampf('Feuerpfeil auf den Goblin!', a, w).id, 'z:feuerpfeil');
  assert.equal(L.kampf('Ich weiche aus', a, w).id, 'ausweichen'); assert.equal(L.kampf('Ich trinke einen Heiltrank', a, w).id.split(':')[0], 'trank'); assert.equal(L.kampf('zug beenden', a, w).id, 'ende'); assert.equal(L.kampf('Ich laufe zum Goblin', a, w).id, 'geh'); assert.match(L.kampf('Ich schlage mit dem Stab zu', a, w).id, /^ang:/);
  assert.equal(L.kampf('Ich kippe den Kronleuchter auf sie', a, w), null);
});
