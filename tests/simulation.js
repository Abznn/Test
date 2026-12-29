// Balance: wie oft gewinnt ein einzelner Held je Klasse, Stufe und Schwierigkeit?
const KB = require('./lade')('kern', 'daten', 'monster', 'regeln', 'kampf'), { D, R, C } = KB;
const N = +process.argv[2] || 60, keys = Object.keys(KB.monster);
function gruppe(h, s, freunde) {
  const max = D.budget[h.stufe][s] * (0.7 + 0.7 * (freunde || 0)), p = keys.filter(k => KB.monster[k].ep <= max * 1.05 && KB.monster[k].ep >= max / 6 && KB.monster[k].cr > 0), art = KB.wahl(p.length ? p : ['goblin-minion']);
  return C.begegnung(h, [{ art, anzahl: Math.max(1, Math.round(max / KB.monster[art].ep)) }], freunde, s);
}
function kampf(h, s) {
  const z = []; for (let y = 0; y < 12; y++) z.push(y === 0 || y === 11 ? '#'.repeat(14) : '#' + [...'............'].map((c, x) => ((x === 3 || x === 8) && (y === 4 || y === 7) ? 'o' : '.')).join('') + '#');
  const K = C.neu(h, { b: 14, h: 12, z }, gruppe(h, s), { lage: 'normal' }), Z = { K, h, auto: 1 }; let n = 0;
  while (!K.ende && n++ < 4000) {
    if (K.frage) { C.antwort(Z, C.autoAntwort(Z)); continue; } if (C.schritt(Z)) continue; if (K.ende || K.frage) continue;
    if (!K.schlange.length && C.amZug(Z).held) { const f = C.auto(Z); if (f) { K.fehler = f; C.beendeZug(Z); } }
  }
  if (n >= 4000) { console.log('HÄNGT', h.klasse, h.stufe, K.runde, K.log.slice(-8).map(l => l.t)); process.exitCode = 1; }
  return { K, b: C.abschluss(Z) };
}
let fehler = 0; const stufen = [1, 3, 5, 7, 10];
const nur = process.argv[3];
if (!nur) console.log('klasse'.padEnd(14) + stufen.map(s => `S${s} l/m/s`.padEnd(16)).join(''));
for (const k in D.klassen) {
  if (nur && !nur.split(',').includes(k)) continue;
  let zeile = k.padEnd(14);
  for (const st of stufen) {
    const w = [];
    for (const s of [0, 1, 2]) { let sieg = 0; for (let i = 0; i < N; i++) { const h = R.erschaffe({ name: 'T', klasse: k, volk: KB.wahl(Object.keys(D.voelker)) }); while (h.stufe < st) R.steigeAuf(h); R.langeRast(h); if (R.bereit(h).includes('magierruestung')) { h.effekte.push({ z: 'magierruestung', tag: 1 }); if (!R.hat(h, 'schattenruestung')) R.nimmPlatz(h, 1); } const { K, b } = kampf(h, s); if (b.ende === 'sieg') sieg++; if (K.fehler && fehler++ < 8) console.log(' !', k, st, K.fehler); } w.push(Math.round(100 * sieg / N)); }
    zeile += w.join('/').padEnd(16);
  }
  console.log(zeile);
}
if (fehler) console.log('Abgelehnte Züge:', fehler);
module.exports = { kampf };
