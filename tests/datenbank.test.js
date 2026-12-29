const test = require('node:test'), assert = require('node:assert');
// Nachgebaute Datenbank des Artefakts: gerade Pfade sind Dokumente, ungerade Sammlungen
function wolke() {
  const m = {}; return { m, collection: pf => { assert.equal(pf.split('/').length % 2, 1, pf); return { doc: id => ({ set: async d => { m[pf + '/' + id] = structuredClone(d); } }), get: async () => ({ docs: Object.keys(m).filter(k => k.startsWith(pf + '/')).map(k => ({ id: k.slice(pf.length + 1), exists: true, data: () => Object.freeze(structuredClone(m[k])) })) }) }; } };
}
function geraet() {
  const l = new Map(); globalThis.localStorage = { get length() { return l.size; }, key: i => [...l.keys()][i], getItem: k => (l.has(k) ? l.get(k) : null), setItem: (k, v) => l.set(k, String(v)), removeItem: k => l.delete(k) };
  for (const n of ['kern', 'daten', 'regeln', 'datenbank']) delete require.cache[require.resolve('../js/' + n + '.js')]; delete globalThis.KB; const KB = require('./lade')('kern', 'daten', 'regeln', 'datenbank'); KB.DB.lade(); return KB;
}
const held = (KB, n) => KB.R.erschaffe({ name: n, volk: 'elf', klasse: 'magier', form: 'w' });

test('Charaktere erscheinen auf einem zweiten Gerät', async () => {
  const w = wolke(), A = geraet(), h = held(A, 'Mira'); A.DB.sichere('held', h.id, h); A.DB.sichere('welt', 'haupt', { n: 'Falkmark' }); await A.DB.verbinde(w, 'u1'); await A.DB.spuele();
  assert.equal(w.m['data/users/u1/kartenblau/held/' + h.id]?.name ?? w.m[Object.keys(w.m)[0]].name, 'Mira');
  const B = geraet(); assert.equal(Object.keys(B.DB.alles().helden).length, 0); assert.equal(await B.DB.verbinde(w, 'u1'), true); assert.equal(B.DB.alles().helden[h.id].n, 'Mira'); assert.equal(B.DB.alles().welt.n, 'Falkmark');
});
test('Der jüngere Stand gewinnt, Gelöschtes kehrt nicht zurück', async () => {
  const w = wolke(), A = geraet(), h = held(A, 'Borin'); A.DB.sichere('held', h.id, h); await A.DB.verbinde(w, 'u1'); await A.DB.spuele();
  const B = geraet(); await B.DB.verbinde(w, 'u1'); await new Promise(r => setTimeout(r, 3)); B.DB.sichere('held', h.id, { ...h, gold: 99 }); await B.DB.spuele(); await new Promise(r => setTimeout(r, 3));
  const C = geraet(); await C.DB.verbinde(w, 'u1'); assert.equal(C.DB.alles().helden[h.id].gold, 99); C.DB.loesche('held', h.id); await C.DB.spuele();
  const E = geraet(); await E.DB.verbinde(w, 'u1'); assert.equal(E.DB.alles().helden[h.id], undefined);
});
test('Ein anderes Konto sieht fremde Charaktere nicht', async () => {
  const w = wolke(), A = geraet(), h = held(A, 'Runa'); A.DB.sichere('held', h.id, h); await A.DB.verbinde(w, 'u1'); await A.DB.spuele(); await A.DB.verbinde(w, 'u2'); assert.equal(Object.keys(A.DB.alles().helden).length, 0); assert.ok(!Object.keys(w.m).some(k => k.includes('/u2/')));
});
