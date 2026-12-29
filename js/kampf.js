// Kampf auf dem Raster nach den 5e-Regeln: Initiative, Aktion, Bonusaktion, Reaktion, Bewegung,
// Reichweiten, Deckung, Zustände, Konzentration, Flächen. Der Zustand K ist reines JSON.
// Alles läuft in kleinen Schritten (schritt), damit die Oberfläche jeden einzeln zeigen
// und zwischendurch nach Reaktionen fragen kann (K.frage).
(function (G) {
  const KB = G.KB, D = KB.D, R = KB.R, C = KB.C = {};
  const { wn, wirf, klemm, rnd, wahl } = KB;
  const kopie = o => JSON.parse(JSON.stringify(o));
  const GROSS = ['sta', 'ges', 'kon', 'int', 'wei', 'cha'];

  /* ---------- Wesen ---------- */
  const hatZ = (w, z) => w.zust.find(x => x.z === z);
  const ks = w => w.tp <= 0 || w.zust.some(x => (D.zust[x.z] || [])[2]);
  const lebt = w => w.tp > 0 && !w.weg;
  const gegner = (a, b) => (a.seite === 'feind') !== (b.seite === 'feind');
  const alle = Z => Object.values(Z.K.w);
  const Held = Z => Z.K.w.held;
  const eig = (w, e) => (w.eig || []).includes(e);
  const wunde = w => w.tp <= w.mtp / 2;
  const wmod = (Z, w, a) => w.held && !(w.form && ['sta', 'ges', 'kon'].includes(a)) ? R.mod(Z.h, a) : Math.floor(((w.form ? KB.monster[w.form] : w).attr[GROSS.indexOf(a)] - 10) / 2);
  const pb = w => (w.cr < 5 ? 2 : w.cr < 9 ? 3 : w.cr < 13 ? 4 : 5);
  function rk(Z, w) {
    let n = w.held ? (w.form ? KB.monster[w.form].rk : R.rk(Z.h)) : w.rk;
    if (hatZ(w, 'rinde')) n = Math.max(17, n); if (hatZ(w, 'glaubensschild')) n += 2; if (hatZ(w, 'schild')) n += 5; if (hatZ(w, 'hast')) n += 2;
    return n;
  }
  function tempo(Z, w) {
    if (['gepackt', 'festgesetzt'].some(z => hatZ(w, z)) || ks(w)) return 0;
    let t = w.held ? (w.form ? KB.monster[w.form].tempo : R.tempo(Z.h)) : w.tempo;
    if (hatZ(w, 'fliegen')) t = Math.max(12, t); if (hatZ(w, 'hast')) t *= 2; const v = hatZ(w, 'verlangsamt'); if (v) t = Math.max(1, t - (v.wert || 2)); if (hatZ(w, 'zielen')) t = 0;
    return t;
  }
  function ausMonster(key, id, o) {
    const m = kopie(KB.monster[key]); delete m.wo;
    return Object.assign({ id, m: key, seite: 'feind', x: 0, y: 0, mtp: m.tp, ttp: 0, zust: [], eco: {} }, m, o || {});
  }
  function ausHeld(h) {
    return { id: 'held', held: 1, n: h.n, kurz: h.n[0], seite: 'held', x: 0, y: 0, g: 1, tp: h.tp, mtp: R.mtp(h), ttp: h.ttp || 0, typ: 'Humanoider', res: resistenzen(h), zust: (h.effekte || []).filter(e => D.zust[e.z]).map(e => ({ ...e })), eco: {}, tod: [0, 0] };
  }
  function resistenzen(h) { const v = D.voelker[h.volk], r = (v.res || []).slice(); if (v.ahnen) r.push(v.ahnen[h.ahne]); if (R.hat(h, 'affinitaet')) r.push('feuer'); return r; }

  /* ---------- Raster ---------- */
  const zelle = (K, x, y) => (K.raum.z[y] || '')[x] || '#';
  const fuss = (w, x, y) => { const f = []; x = x == null ? w.x : x; y = y == null ? w.y : y; for (let j = 0; j < w.g; j++) for (let i = 0; i < w.g; i++) f.push([x + i, y + j]); return f; };
  const mitte = w => [w.x + (w.g - 1) / 2, w.y + (w.g - 1) / 2];
  function abst(a, b) { const dx = Math.max(b.x - (a.x + a.g - 1), a.x - (b.x + b.g - 1), 0), dy = Math.max(b.y - (a.y + a.g - 1), a.y - (b.y + b.g - 1), 0); return Math.max(dx, dy); }
  const flieger = w => eig(w, 'flug') || eig(w, 'koerperlos') || hatZ(w, 'fliegen');
  function belegt(Z, x, y, ausser) { return alle(Z).find(w => w.id !== ausser && lebt(w) && !hatZ(w, 'verbannt') && x >= w.x && x < w.x + w.g && y >= w.y && y < w.y + w.g) || (Z.K.w.held.tp <= 0 && ausser !== 'held' && Z.K.w.held.x === x && Z.K.w.held.y === y ? Z.K.w.held : null); }
  function passt(Z, w, x, y, durch) { return fuss(w, x, y).every(([a, b]) => { const c = zelle(Z.K, a, b); if (c === '#' || (c === 'o' && !flieger(w))) return false; const o = belegt(Z, a, b, w.id); return !o || (durch && (!gegner(w, o) || (w.held && Z.h.volk === 'halbling' && o.g > 1))); }); }
  const schwer = (Z, x, y) => zelle(Z.K, x, y) === ',' || Z.K.zonen.some(z => z.schwer && inZone(Z, z, x, y));
  const RICHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // Dijkstra über das Raster. Liefert Kosten und Vorgänger für jedes erreichbare Feld.
  function wege(Z, w, max) {
    const K = Z.K, k = (x, y) => y * 100 + x, dist = new Map([[k(w.x, w.y), 0]]), vor = new Map(), offen = [[0, w.x, w.y]];
    while (offen.length) {
      let bi = 0; for (let i = 1; i < offen.length; i++) if (offen[i][0] < offen[bi][0]) bi = i; const [d, x, y] = offen.splice(bi, 1)[0];
      if (d > dist.get(k(x, y))) continue;
      for (const [dx, dy] of RICHT) {
        const nx = x + dx, ny = y + dy; if (!passt(Z, w, nx, ny, true)) continue;
        if (dx && dy && (zelle(K, x + dx, y) === '#' || zelle(K, x, y + dy) === '#')) continue;
        const c = d + (schwer(Z, nx, ny) && !flieger(w) ? 2 : 1); if (c > max || (dist.has(k(nx, ny)) && dist.get(k(nx, ny)) <= c)) continue;
        dist.set(k(nx, ny), c); vor.set(k(nx, ny), [x, y]); offen.push([c, nx, ny]);
      }
    }
    const frei = []; for (const [q, c] of dist) { const x = q % 100, y = Math.floor(q / 100); if (c > 0 && passt(Z, w, x, y, false)) frei.push({ x, y, c }); }
    return { frei, pfad(x, y) { const p = []; let c = [x, y]; while (c && !(c[0] === w.x && c[1] === w.y)) { p.unshift(c); c = vor.get(k(c[0], c[1])); if (p.length > 200) return []; } return p; }, kosten: (x, y) => dist.get(k(x, y)) };
  }
  function linieZellen(x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2)), p = []; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (!p.length || p[p.length - 1][0] !== x || p[p.length - 1][1] !== y) p.push([x, y]); } return p; }
  function sichtlinie(K, x0, y0, x1, y1) { let deckung = 0; const p = linieZellen(x0, y0, x1, y1); for (let i = 1; i < p.length - 1; i++) { const c = zelle(K, p[i][0], p[i][1]); if (c === '#') return { frei: false, deckung: 0 }; if (c === 'o') deckung = 2; } return { frei: true, deckung }; }
  const sicht = (Z, a, b) => { const [x, y] = mitte(a), [u, v] = mitte(b); return sichtlinie(Z.K, x, y, u, v); };

  /* ---------- Flächen ---------- */
  function flaeche(Z, w, fl, p) {
    const K = Z.K, [cx, cy] = w ? mitte(w) : [p.x, p.y], aus = [], add = (x, y) => { if (zelle(K, x, y) !== '#') aus.push([x, y]); }, r = fl.r;
    if (fl.f === 'kugel' || fl.f === 'aura') { const [mx, my] = fl.f === 'aura' ? [cx, cy] : [p.x, p.y]; for (let y = Math.floor(my - r - 1); y <= my + r + 1; y++) for (let x = Math.floor(mx - r - 1); x <= mx + r + 1; x++) if (Math.hypot(x - mx, y - my) <= r + 0.45 && sichtlinie(K, mx, my, x, y).frei) add(x, y); }
    else if (fl.f === 'quader') { const a = Math.floor((r - 1) / 2); for (let y = 0; y < r; y++) for (let x = 0; x < r; x++) add(p.x - a + x, p.y - a + y); }
    else if (fl.f === 'kegel') { const wi = Math.atan2(p.y - cy, p.x - cx); for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const d = Math.hypot(x - cx, y - cy); if (d < 0.6 || d > r + 0.5) continue; let dw = Math.abs(Math.atan2(y - cy, x - cx) - wi); if (dw > Math.PI) dw = 2 * Math.PI - dw; if (dw <= 0.52 && sichtlinie(K, cx, cy, x, y).frei) add(x, y); } }
    else if (fl.f === 'linie') { const wi = Math.atan2(p.y - cy, p.x - cx); for (const [x, y] of linieZellen(cx, cy, cx + Math.cos(wi) * r, cy + Math.sin(wi) * r).slice(1)) { if (zelle(K, x, y) === '#') break; add(x, y); } }
    else if (fl.f === 'wuerfel') { const dx = p.x - cx, dy = p.y - cy, wa = Math.abs(dx) >= Math.abs(dy), s = Math.sign(wa ? dx : dy) || 1; for (let i = 1; i <= r; i++) for (let j = -1; j <= r - 2; j++) add(Math.round(wa ? cx + s * i : cx + j), Math.round(wa ? cy + j : cy + s * i)); }
    else if (fl.f === 'wand') { const dx = p.x - cx, dy = p.y - cy, quer = Math.abs(dx) >= Math.abs(dy); for (let i = 0; i < r; i++) { const o = i - Math.floor(r / 2); add(quer ? p.x : p.x + o, quer ? p.y + o : p.y); } }
    return aus;
  }
  const inFlaeche = (z, w) => z.some(([x, y]) => x >= w.x && x < w.x + w.g && y >= w.y && y < w.y + w.g);
  function zoneZellen(Z, z) { if (z.mit) { const w = Z.K.w[z.von]; return flaeche(Z, w, { f: 'aura', r: z.r }, null); } return z.z; }
  function inZone(Z, z, x, y) { return zoneZellen(Z, z).some(c => c[0] === x && c[1] === y); }

  /* ---------- Protokoll ---------- */
  const sag = (Z, t, art) => { Z.K.log.push({ t, a: art || '' }); if (Z.K.log.length > 90) Z.K.log.shift(); };
  const zeig = (Z, e) => { (Z.ev = Z.ev || []).push(e); };
  const wT = KB.wText;

  /* ---------- Zustände ---------- */
  function gib(Z, w, z, o) {
    if (!lebt(w) && !w.held) return false; if ((w.zimm || []).includes(z.z)) { sag(Z, `${w.n} ist immun: ${D.zust[z.z][0]}.`); return false; }
    if (w.held && z.z === 'bezaubert' && R.hat(Z.h, 'auraeid')) return false; if (w.held && z.z === 'veraengstigt' && (R.hat(Z.h, 'auramut') || hatZ(w, 'heldenmut'))) return false;
    if (w.held && hatZ(w, 'rausch') && R.hat(Z.h, 'blindwut') && ['bezaubert', 'veraengstigt'].includes(z.z)) return false;
    w.zust = w.zust.filter(x => x.z !== z.z || (x.z === 'angreifbar')); w.zust.push(Object.assign({}, z, o || {}));
    if (D.zust[z.z][2] && w.konz) endeKonz(Z, w); return true;
  }
  const nimmZ = (w, z) => { w.zust = w.zust.filter(x => x.z !== z); };
  function endeKonz(Z, w) {
    if (!w.konz) return; const k = w.konz; w.konz = null; for (const o of alle(Z)) { if (o.held && k.z === 'hast' && hatZ(o, 'hast')) gib(Z, o, { z: 'kampfunfaehig', bis: { an: o.id, wann: 'ende', n: 1 } }); o.zust = o.zust.filter(x => x.konz !== w.id); }
    Z.K.zonen = Z.K.zonen.filter(z => !(z.konz && z.von === w.id)); sag(Z, `${w.held ? 'Deine Konzentration' : 'Die Konzentration von ' + w.n} auf ${k.n} endet.`);
  }
  function ablauf(Z, w, wann) { for (const o of alle(Z)) o.zust = o.zust.filter(x => { if (!x.bis || x.bis.an !== w.id || x.bis.wann !== wann) return true; x.bis.n--; return x.bis.n > 0; }); }

  /* ---------- Würfe ---------- */
  function wuerfelBonus(w) { let b = 0; if (hatZ(w, 'segen')) b += wn(4); if (hatZ(w, 'fluch')) b -= wn(4); return b; }
  function rettung(Z, w, a, sg, o) {
    o = o || {}; let vor = o.vorteil || 0; const g = w.zust; let b;
    if (['sta', 'ges'].includes(a) && ['gelaehmt', 'bewusstlos', 'betaeubt', 'versteinert'].some(z => hatZ(w, z))) return { ok: false, summe: 0, d: 0 };
    if (w.held) {
      const h = Z.h; b = w.form && ['sta', 'ges', 'kon'].includes(a) ? Math.max(wmod(Z, w, a), R.rettBonus(h, a)) : R.rettBonus(h, a);
      if (h.volk === 'gnom' && ['int', 'wei', 'cha'].includes(a)) vor++; if (a === 'ges' && R.hat(h, 'gefahr')) vor++; if (a === 'sta' && hatZ(w, 'rausch')) vor++;
      if (o.z === 'bezaubert' && h.volk === 'elf') vor++; if (o.z === 'veraengstigt' && h.volk === 'halbling') vor++; if (o.z === 'vergiftet' && h.volk === 'zwerg') vor++;
    } else { b = wmod(Z, w, a) + ((w.rett || []).includes(a) ? pb(w) : 0); if (o.magie && eig(w, 'magieresistenz')) vor++; if (eig(w, 'raserei') && w.m === 'berserker' && wunde(w)) vor++; if (w.seite !== 'feind' && R.hat(Z.h, 'aura') && abst(w, Held(Z)) <= 2) b += Math.max(1, R.mod(Z.h, 'cha')); }
    if (a === 'ges' && hatZ(w, 'festgesetzt')) vor--; if (a === 'ges' && hatZ(w, 'hast')) vor++; if (a === 'ges' && hatZ(w, 'ausweichen')) vor++;
    const { d } = R.d20(Math.sign(vor), w.held ? Z.h : null); let s = d + b + wuerfelBonus(w);
    if (w.held && s < sg) { const i = hatZ(w, 'inspiriert'); if (i) { const x = wirf(i.w).summe; s += x; nimmZ(w, 'inspiriert'); } if (s < sg && R.hat(Z.h, 'unbeugsam') && R.frei(Z.h, 'unbeugsam')) { R.nimm(Z.h, 'unbeugsam'); const e = R.d20(0, Z.h).d + b + Z.h.stufe; sag(Z, `Unbeugsam: Du würfelst neu, ${e}.`); s = Math.max(s, e); } }
    return { ok: s >= sg, summe: s, d };
  }
  const ruehrt = (z, w) => !z.von_id || z.von_id === w.id;
  function vorteil(Z, von, ziel, a) {
    const plus = [], minus = [], d = abst(von, ziel), nah = d <= 1;
    if (hatZ(von, 'versteckt')) plus.push('versteckt'); if (hatZ(von, 'unsichtbar') && !hatZ(von, 'feenfeuer')) plus.push('unsichtbar'); if (hatZ(von, 'zielen')) plus.push('gezielt');
    if (hatZ(von, 'ruecksichtslos') && a.nah && a.attr === 'sta') plus.push('rücksichtslos'); if (hatZ(ziel, 'ruecksichtslos')) plus.push('Ziel ist rücksichtslos');
    if (hatZ(von, 'angeboren') && a.zauber) plus.push('Angeborene Zauberei');
    for (const z of ['blind', 'gelaehmt', 'betaeubt', 'bewusstlos', 'festgesetzt', 'feenfeuer', 'versteinert']) if (hatZ(ziel, z)) plus.push(D.zust[z][0].toLowerCase());
    if (ziel.zust.some(x => x.z === 'angreifbar' && ruehrt(x, von))) plus.push('bloßgestellt');
    if (hatZ(ziel, 'liegend')) (nah ? plus : minus).push('liegend');
    if (eig(von, 'rudel') && alle(Z).some(o => o !== von && o.id !== ziel.id && lebt(o) && !ks(o) && !gegner(o, von) && abst(o, ziel) <= 1)) plus.push('Rudeltaktik');
    if (eig(von, 'raserei') && wunde(von)) plus.push('Raserei'); if (von.seite === 'feind' && alle(Z).some(o => lebt(o) && eig(o, 'befehl') && !ks(o) && abst(o, von) <= 2)) plus.push('Aura der Autorität');
    for (const z of ['blind', 'vergiftet', 'festgesetzt', 'veraengstigt', 'liegend', 'ausgelaugt']) if (hatZ(von, z)) minus.push(D.zust[z][0].toLowerCase());
    if (hatZ(ziel, 'ausweichen') && !ks(ziel)) minus.push('weicht aus'); if (hatZ(ziel, 'unsichtbar') && !hatZ(ziel, 'feenfeuer')) minus.push('Ziel unsichtbar'); if (hatZ(ziel, 'verschwommen')) minus.push('verschwommen');
    if (hatZ(ziel, 'unverwundbar') && ['Untoter', 'Unhold', 'Feenwesen', 'Elementar'].includes(von.typ)) minus.push('Schutz');
    if (a.fernjetzt) { if (alle(Z).some(o => lebt(o) && gegner(o, von) && !ks(o) && abst(o, von) <= 1)) minus.push('Gegner im Nahkampf'); if (a.fern && d > a.fern[0]) minus.push('weite Entfernung'); }
    return { v: Math.sign((plus.length ? 1 : 0) - (minus.length ? 1 : 0)), plus, minus };
  }
  const kannTreffen = (Z, von, ziel, a) => { const d = abst(von, ziel); if (a.nah && d <= a.nah) return { ...a, fernjetzt: 0 }; if (a.fern && d <= a.fern[1]) return { ...a, fernjetzt: 1 }; return null; };
  // Trefferchance in Prozent für die Anzeige am Ziel
  function trefferchance(Z, von, ziel, a) { const j = kannTreffen(Z, von, ziel, a); if (!j) return null; const s = sicht(Z, von, ziel); if (!s.frei) return null; const v = vorteil(Z, von, ziel, j).v, tb = a.tb + (hatZ(von, 'segen') ? 2.5 : 0) - (hatZ(von, 'fluch') ? 2.5 : 0) + (hatZ(von, 'heiligewaffe') && a.waffe ? Math.max(1, R.mod(Z.h, 'cha')) : 0); const q = klemm((21 + tb - rk(Z, ziel) - s.deckung) / 20, 0.05, 0.95); return Math.round(100 * (v > 0 ? 1 - (1 - q) ** 2 : v < 0 ? q * q : q)); }

  /* ---------- Schaden und Heilung ---------- */
  function schade(Z, w, n, typ, o) {
    o = o || {}; if (!lebt(w)) return 0; n = Math.floor(n); if (n <= 0) return 0;
    const hsw = ['hieb', 'stich', 'wucht'].includes(typ);
    if ((w.imm || []).includes(typ)) { sag(Z, `${w.n} ist immun gegen ${D.schaden[typ]}.`); return 0; }
    if ((w.res || []).includes(typ) || (hsw && (hatZ(w, 'rausch') || hatZ(w, 'steinhaut')))) n = Math.floor(n / 2); if ((w.schw || []).includes(typ)) n *= 2;
    let rest = n; const t = Math.min(w.ttp, rest); w.ttp -= t; rest -= t; const vor = w.tp; w.tp = Math.max(0, w.tp - rest);
    zeig(Z, { e: 'schaden', id: w.id, n, krit: !!o.krit }); if (w.held && n) Z.K.erlitten = (Z.K.erlitten || 0) + n;
    w.schadenZug = (w.schadenZug || []).concat(typ);
    for (const x of w.zust.slice()) { if (x.weckt || x.schlaf || x.befriedet) w.zust = w.zust.filter(y => y !== x); if (x.rettSchaden && x.sg && rettung(Z, w, x.rett || 'wei', x.sg, { vorteil: 1 }).ok) { w.zust = w.zust.filter(y => y !== x); sag(Z, `${w.n} kommt wieder zu sich.`); } }
    if (w.tp <= 0) faellt(Z, w, vor, rest, typ, o);
    else if (w.konz && n) { const sg = Math.max(10, Math.floor(n / 2)), r = rettung(Z, w, 'kon', sg); if (!r.ok) endeKonz(Z, w); }
    return n;
  }
  function faellt(Z, w, vor, rest, typ, o) {
    if (eig(w, 'zaeh') && typ !== 'gleissend' && !o.krit) { const r = rettung(Z, w, 'kon', 5 + rest); if (r.ok) { w.tp = 1; sag(Z, `${w.n} fällt nicht: Untote Zähigkeit, 1 TP.`, 'warn'); return; } }
    if (w.held) {
      const h = Z.h; if (w.form) { w.form = null; nimmZ(w, 'tiergestalt'); }
      if (hatZ(w, 'todesschutz')) { nimmZ(w, 'todesschutz'); h.effekte = h.effekte.filter(e => e.z !== 'todesschutz'); w.tp = 1; sag(Z, 'Todesschutz: Du bleibst mit 1 TP stehen.', 'gut'); return; }
      if (h.volk === 'ork' && R.frei(h, 'unerbittlich') && rest - vor < w.mtp) { R.nimm(h, 'unerbittlich'); w.tp = 1; sag(Z, 'Unerbittliche Ausdauer: Du bleibst mit 1 TP stehen.', 'gut'); return; }
      w.tod = [0, 0]; endeKonz(Z, w); nimmZ(w, 'rausch'); if (rest - vor >= w.mtp) w.tod = [0, 3];
      sag(Z, 'Du gehst zu Boden.', 'schlimm'); Z.K.schlange = Z.K.schlange.filter(s => s.id !== 'held' && s.von !== 'held');
    } else {
      endeKonz(Z, w); sag(Z, `${w.n} ${w.typ === 'Untoter' || w.typ === 'Konstrukt' ? 'zerfällt' : 'fällt'}.`, w.seite === 'feind' ? 'gut' : 'schlimm');
      if (w.seite === 'feind' && Z.h && R.hat(Z.h, 'segendunkel') && lebt(Held(Z))) { const n = Math.max(1, R.mod(Z.h, 'cha') + Z.h.stufe); if (n > Held(Z).ttp) { Held(Z).ttp = n; sag(Z, `Segen des Dunklen: ${n} temporäre TP.`, 'gut'); } }
      for (const x of alle(Z)) x.zust = x.zust.filter(q => !(q.z === 'gepackt' || q.gegriffen) || q.von_id !== w.id);
    }
    zeig(Z, { e: 'faellt', id: w.id }); pruefeEnde(Z);
  }
  function heile(Z, w, n) { if (hatZ(w, 'todesblick')) { sag(Z, `${w.held ? 'Du kannst' : w.n + ' kann'} gerade nicht heilen.`); return 0; } const vor = w.tp; w.tp = Math.min(w.mtp, w.tp + Math.floor(n)); if (vor <= 0 && w.tp > 0) { w.tod = [0, 0]; if (w.held) gib(Z, w, { z: 'liegend' }); } zeig(Z, { e: 'heil', id: w.id, n: w.tp - vor }); return w.tp - vor; }
  function pruefeEnde(Z) {
    const K = Z.K, f = alle(Z).some(w => w.seite === 'feind' && lebt(w)), wir = alle(Z).some(w => w.seite !== 'feind' && lebt(w));
    if (!f) K.ende = 'sieg'; else if (!wir) K.ende = 'gefallen'; if (K.ende) { K.schlange = []; K.frage = null; }
    return K.ende;
  }

  /* ---------- Angriff ---------- */
  // Ablauf: wurf -> (Reaktion oder Inspiration?) -> treffer -> (Niederstrecken?) -> schaden
  function angriff(Z, von, ziel, a, o) {
    if (!lebt(von) || ks(von) || !lebt(ziel)) return; o = o || {};
    const j = kannTreffen(Z, von, ziel, a); if (!j) return; const s = sicht(Z, von, ziel); if (!s.frei) return;
    if (hatZ(ziel, 'heiligtum')) return;
    const vt = vorteil(Z, von, ziel, j), w = R.d20(vt.v, von.held ? Z.h : null);
    let b = a.tb + wuerfelBonus(von); if (von.held && a.waffe && hatZ(von, 'heiligewaffe')) b += Math.max(1, R.mod(Z.h, 'cha')); if (von.held && a.waffe && hatZ(von, 'geschaerft')) b += hatZ(von, 'geschaerft').wert || 1; if (von.held) b -= 2 * (Z.h.erschoepft || 0);
    nimmZ(von, 'versteckt'); nimmZ(von, 'ausgelaugt'); nimmZ(von, 'zielen'); const u = hatZ(von, 'unsichtbar'); if (u && u.bricht) { nimmZ(von, 'unsichtbar'); if (von.konz && von.konz.z === 'unsichtbar') endeKonz(Z, von); }
    ziel.zust = ziel.zust.filter(x => !(x.z === 'angreifbar' && ruehrt(x, von)));
    const c = { von: von.id, ziel: ziel.id, a: j, d: w.d, w: w.w, b, rk: rk(Z, ziel) + s.deckung, vor: vt.v, gr: vt.v > 0 ? vt.plus : vt.v < 0 ? vt.minus : [], o };
    if (o.og) sag(Z, `Gelegenheitsangriff ${von.held ? 'von dir' : 'von ' + von.n}!`); zeig(Z, { e: 'angriff', von: von.id, ziel: ziel.id, fern: j.fernjetzt });
    pruefeTreffer(Z, c);
  }
  function pruefeTreffer(Z, c) {
    const von = Z.K.w[c.von], ziel = Z.K.w[c.ziel], grenze = von.held && c.a.waffe && R.hat(Z.h, 'champion') ? 19 : 20;
    c.summe = c.d + c.b; c.krit = c.d >= grenze; c.hit = c.d !== 1 && (c.d === 20 || c.krit || c.summe >= c.rk);
    if (!c.hit && von.held && hatZ(von, 'inspiriert') && c.d !== 1) { const x = wirf(hatZ(von, 'inspiriert').w).summe; nimmZ(von, 'inspiriert'); c.b += x; c.summe += x; c.hit = c.summe >= c.rk; sag(Z, `Bardische Inspiration: +${x}.`); }
    if (c.hit && abst(von, ziel) <= 1 && ['gelaehmt', 'bewusstlos'].some(z => hatZ(ziel, z))) c.krit = true;
    if (!c.hit && von.held && Z.h.insp && !c.inspGefragt) { c.inspGefragt = 1; Z.K.frage = { art: 'insp', c, t: `Daneben: ${c.summe} gegen RK ${c.rk}. Heroische Inspiration für einen neuen Wurf ausgeben?`, wahl: [{ id: 'ja', n: 'Neu würfeln' }, { id: 'nein', n: 'Hinnehmen' }] }; return; }
    if (c.hit && ziel.held && !c.reagiert && ziel.eco.r && !ks(ziel) && !hatZ(ziel, 'keinereaktion')) { const w = abwehr(Z, c, ziel); if (w.length) { c.reagiert = 1; Z.K.frage = { art: 'treffer', c, t: `${von.n} trifft dich mit ${c.a.n}: ${c.summe} gegen RK ${c.rk}${c.krit ? ', kritisch' : ''}. Reagieren?`, wahl: w.concat({ id: 'nein', n: 'Hinnehmen' }) }; return; } }
    fertigWurf(Z, c);
  }
  function abwehr(Z, c, w) {
    const h = Z.h, l = []; if (w.form) return l;
    if (h.zauber.includes('schild_z') && R.platzFuer(h, 1) && !c.krit && c.summe < c.rk + 5) l.push({ id: 'schild', n: 'Schild wirken', tx: '+5 RK, der Angriff geht daneben' });
    if (R.hat(h, 'worte') && R.frei(h, 'inspiration') && !c.krit && c.summe - KB.zerlege(R.inspW(h))[0].f < c.rk) l.push({ id: 'worte', n: 'Schneidende Worte', tx: `${wT(R.inspW(h))} vom Wurf abziehen` });
    if (R.hat(h, 'unglaublich')) l.push({ id: 'halb', n: 'Unglaubliches Ausweichen', tx: 'Schaden halbieren' });
    if (R.hat(h, 'ablenken')) l.push({ id: 'ablenken', n: 'Angriff ablenken', tx: 'Schaden um 1W10 + GES + Stufe senken' });
    if (h.volk === 'goliath' && R.frei(h, 'stein')) l.push({ id: 'stein', n: 'Steinausdauer', tx: 'Schaden um 1W12 + KON senken' });
    return l;
  }
  function fertigWurf(Z, c) {
    const von = Z.K.w[c.von], ziel = Z.K.w[c.ziel], wer = von.held ? 'Du' : von.n;
    // Spiegelbilder fangen Treffer ab
    const sb = hatZ(ziel, 'spiegelbilder'); if (c.hit && sb && sb.wert > 0) { let weg = 0; for (let i = 0; i < sb.wert; i++) if (wn(6) >= 3) weg = 1; if (weg) { sb.wert--; if (!sb.wert) nimmZ(ziel, 'spiegelbilder'); sag(Z, `${wer} ${von.held ? 'triffst' : 'trifft'} nur ein Trugbild.`); zeig(Z, { e: 'daneben', id: ziel.id }); return; } }
    if (c.hit && !c.krit && eig(ziel, 'parade') && c.a.nah && !c.a.fernjetzt && ziel.eco.r && c.summe < c.rk + 2) { ziel.eco.r = 0; c.hit = false; sag(Z, `${ziel.n} pariert.`); zeig(Z, { e: 'daneben', id: ziel.id }); return; }
    const w = c.w.length > 1 ? `${c.w.join(' und ')} (${c.vor > 0 ? 'Vorteil' : 'Nachteil'}${c.gr.length ? ': ' + c.gr[0] : ''})` : c.d;
    c.zeile = `${wer} ${von.held ? 'greifst' : 'greift'} ${ziel.held ? 'dich' : ziel.n} an, ${c.a.n}: ${w} ${KB.vz(c.b)} = ${c.summe} gegen RK ${c.rk}`;
    if (!c.hit) {
      sag(Z, c.zeile + (c.d === 1 ? ', Patzer.' : ', daneben.'), 'fehl'); zeig(Z, { e: 'daneben', id: ziel.id });
      if (von.held && c.a.meister === 'streifen' && !c.o.og) { const n = R.mod(Z.h, c.a.attr); if (n > 0) { sag(Z, `Streifen: trotzdem ${schade(Z, ziel, n, c.a.t)} Schaden.`); } }
      if (von.held && c.a.zauber && c.a.trick && R.hat(Z.h, 'potent')) { const n = Math.floor(wirf(c.a.w).summe / 2); if (n) sag(Z, `Potenter Zaubertrick: ${schade(Z, ziel, n, c.a.t)} Schaden.`); }
      if (c.a.knall) knall(Z, von, ziel, c.a.knall, c.a.sg); return;
    }
    // Nach einem Treffer des Helden: Niederstrecken und Betäubender Schlag
    if (von.held && !c.nachgefragt && (c.a.nah && !c.a.fernjetzt || c.a.waffe)) { const l = nachTreffer(Z, c); if (l.length) { c.nachgefragt = 1; Z.K.frage = { art: 'danach', c, t: `${c.krit ? 'Kritischer Treffer' : 'Treffer'} gegen ${ziel.n} (${c.summe}). Nachlegen?`, wahl: l.concat({ id: 'nein', n: 'Nur der Treffer' }) }; return; } }
    landeTreffer(Z, c);
  }
  function nachTreffer(Z, c) {
    const h = Z.h, w = Held(Z), l = []; if (w.form) return l; const nah = c.a.nah && !c.a.fernjetzt;
    if (w.eco.b && !w.eco.platz) {
      if (R.hat(h, 'smite') && nah) { if (R.frei(h, 'smite')) l.push({ id: 'smite:0', n: 'Niederstrecken, kostenlos', tx: '2W8 gleißend' }); R.plaetzeFrei(h).forEach((n, i) => { if (n) l.push({ id: 'smite:' + (i + 1), n: `Niederstrecken, Grad ${i + 1}`, tx: `${2 + i}W8 gleißend` }); }); }
      for (const z of R.bereit(h)) { const s = D.zauber[z]; if (s.art === 'smite') { const g = R.platzFuer(h, s.g); if (g && !(s.konz && w.konz)) l.push({ id: 's:' + z + ':' + g, n: s.n, tx: s.tx.replace('Nach einem Treffer: ', '') }); } }
    }
    if (R.hat(h, 'betaeuben') && !w.eco.betaeubt && R.frei(h, 'fokus') && (c.a.faust || c.a.waffe) && nah) l.push({ id: 'betaeuben', n: 'Betäubender Schlag', tx: `1 Fokus, KON-Rettungswurf SG ${8 + R.ueb(h) + R.mod(h, 'wei')}` });
    return l;
  }
  function landeTreffer(Z, c) {
    const K = Z.K, von = K.w[c.von], ziel = K.w[c.ziel], a = c.a, h = Z.h, teile = [], add = (n, t) => { if (n > 0) teile.push([n, t]); };
    const wuerfel = x => wirf(x, { krit: c.krit, mind: a.mind }).summe; let n = wuerfel(a.w);
    if (von.held && a.waffe && h.talente.includes('wild') && !von.eco.wild) { von.eco.wild = 1; n = Math.max(n, wuerfel(a.w)); }
    if (von.held && !von.form) {
      if (a.waffe && hatZ(von, 'geschaerft')) n += hatZ(von, 'geschaerft').wert || 1;
      if (hatZ(von, 'rausch') && a.attr === 'sta' && !a.zauber) { n += R.rauschBonus(h); if (R.hat(h, 'raserei') && hatZ(von, 'ruecksichtslos') && !von.eco.raserei) { von.eco.raserei = 1; n += wuerfel(R.rauschBonus(h) + 'd6'); } }
      if (R.hat(h, 'hinterhalt') && a.waffe && (a.f || a.fern && !a.nah) && !von.eco.hinterhalt && c.vor >= 0 && (c.vor > 0 || alle(Z).some(o => o !== von && lebt(o) && !ks(o) && gegner(o, ziel) && abst(o, ziel) <= 1))) { von.eco.hinterhalt = 1; n += wuerfel(Math.ceil(h.stufe / 2) + 'd6'); c.zusatz = 'Hinterhältiger Angriff'; }
      if (R.hat(h, 'koloss') && a.waffe && !von.eco.koloss && ziel.tp < ziel.mtp) { von.eco.koloss = 1; n += wuerfel('1d8'); }
      if (hatZ(von, 'gunst') && a.waffe) add(wuerfel('1d4'), 'gleissend');
      if (R.hat(h, 'gesegnet') && a.waffe && !von.eco.gesegnet) { von.eco.gesegnet = 1; add(wuerfel('1d8'), 'gleissend'); }
      if (c.smite) add(wuerfel(c.smite.w), c.smite.t);
    }
    if (von.held) for (const x of ziel.zust) if (x.von_id === 'held' && (x.z === 'verhext' || x.z === 'markiert')) add(wuerfel('1d6'), x.z === 'verhext' ? 'nekrotisch' : 'energie');
    if (a.w2) add(wuerfel(a.w2), a.t2); if (a.extra && c.vor > 0) n += wuerfel(a.extra); if (a.sturm && von.anlauf >= 2) { n += wuerfel(a.sturm); gib(Z, ziel, { z: 'liegend' }); }
    if (eig(von, 'schwarm') && wunde(von)) n = Math.ceil(n / 2);
    if (c.minus) n = Math.max(0, n - c.minus); if (c.halb) n = Math.floor(n / 2);
    let ges = schade(Z, ziel, n, a.t, { krit: c.krit }); for (const [m, t] of teile) if (lebt(ziel) || ziel.held) ges += schade(Z, ziel, c.halb ? Math.floor(m / 2) : m, t, { krit: c.krit });
    sag(Z, `${c.zeile}, ${c.krit ? 'kritischer Treffer' : 'Treffer'}. ${ges} Schaden${c.zusatz ? ' mit ' + c.zusatz : ''}.`, von.seite === 'feind' ? 'schlimm' : 'gut');
    if (!lebt(ziel)) { nachKill(Z, von, a, ziel, c); return; }
    // Folgen des Treffers
    if (a.zust) wirkeZust(Z, von, ziel, a.zust, a.sg);
    if (a.marke) gib(Z, ziel, { z: 'angreifbar', bis: { an: von.id, wann: 'anfang', n: 1 } });
    if (a.raub) { if (ziel.held) h.tpVerlust = (h.tpVerlust || 0) + Math.min(ges, ziel.mtp - 1); ziel.mtp = Math.max(1, ziel.mtp - ges); ziel.tp = Math.min(ziel.tp, ziel.mtp); }
    if (a.saugt) { const g = heile(Z, von, Math.floor(ges / 2)); if (g) sag(Z, `Du saugst ${g} TP.`, 'gut'); }
    if (a.stoss) stosse(Z, von, ziel, a.stoss);
    if (a.knall) knall(Z, von, ziel, a.knall, a.sg);
    if (c.smite && c.smite.zust) c.smite.rett ? rettungGegen(Z, von, ziel, c.smite.rett, c.smite.sg, c.smite.zust) : gib(Z, ziel, { ...c.smite.zust, sg: c.smite.sg, von_id: 'held', konz: c.smite.konz ? 'held' : undefined });
    if (c.betaeuben) { const sg = 8 + R.ueb(h) + R.mod(h, 'wei'), r = rettung(Z, ziel, 'kon', sg); if (!r.ok) { gib(Z, ziel, { z: 'betaeubt', bis: { an: 'held', wann: 'anfang', n: 1 } }); sag(Z, `${ziel.n} ist betäubt.`, 'gut'); } else { gib(Z, ziel, { z: 'angreifbar', bis: { an: 'held', wann: 'anfang', n: 1 } }); sag(Z, `${ziel.n} schüttelt den Betäubenden Schlag ab, ist aber offen für den nächsten Angriff.`); } }
    if (von.held && a.hagel && R.hat(h, 'offenehand')) { if (!rettung(Z, ziel, 'ges', 8 + R.ueb(h) + R.mod(h, 'wei')).ok && gib(Z, ziel, { z: 'liegend' })) sag(Z, `${ziel.n} geht zu Boden.`, 'gut'); }
    if (von.held && a.meister && !von.form) meister(Z, von, ziel, a);
    if (ziel.held && hatZ(ziel, 'feuerschild') && a.nah && !a.fernjetzt && abst(von, ziel) <= 1) sag(Z, `Der Feuerschild verbrennt ${von.n}: ${schade(Z, von, wirf('2d8').summe, 'feuer')} Schaden.`, 'gut');
    // Höllischer Tadel als Reaktion auf Schaden
    if (ziel.held && lebt(ziel) && lebt(von) && !ziel.form && ziel.eco.r && h.zauber.includes('tadel') && !hatZ(ziel, 'keinereaktion') && R.platzFuer(h, 1) && abst(von, ziel) <= 12) K.frage = { art: 'tadel', von: von.id, t: `${von.n} hat dich verletzt. Mit Höllischem Tadel antworten?`, wahl: [{ id: 'ja', n: 'Höllischer Tadel', tx: '2W10 Feuer, GES-Rettungswurf halbiert' }, { id: 'nein', n: 'Reaktion sparen' }] };
  }
  function nachKill(Z, von, a, ziel) { if (von.held && a.meister === 'spalten') spalte(Z, von, ziel, a); }
  function spalte(Z, von, ziel, a) { if (von.eco.spalten) return; const z2 = alle(Z).find(o => o !== ziel && lebt(o) && gegner(o, von) && abst(o, von) <= (a.nah || 1) && abst(o, ziel) <= 1); if (!z2) return; von.eco.spalten = 1; const r = R.d20(0).d + a.tb; if (r >= rk(Z, z2)) { const m = R.mod(Z.h, a.attr), n = Math.max(1, wirf(a.w).summe - Math.max(0, m)); sag(Z, `Spalten trifft auch ${z2.n}: ${schade(Z, z2, n, a.t)} Schaden.`, 'gut'); } }
  function meister(Z, von, ziel, a) {
    const m = a.meister, h = Z.h; if (m === 'plagen') gib(Z, ziel, { z: 'angreifbar', von_id: 'held', bis: { an: 'held', wann: 'ende', n: 2 } }); else if (m === 'auslaugen') gib(Z, ziel, { z: 'ausgelaugt', bis: { an: 'held', wann: 'anfang', n: 1 } });
    else if (m === 'verlangsamen') gib(Z, ziel, { z: 'verlangsamt', wert: 2, bis: { an: 'held', wann: 'anfang', n: 1 } }); else if (m === 'stossen') stosse(Z, von, ziel, 2);
    else if (m === 'umstossen' && !hatZ(ziel, 'liegend')) { if (!rettung(Z, ziel, 'kon', 8 + R.ueb(h) + R.mod(h, a.attr)).ok && gib(Z, ziel, { z: 'liegend' })) sag(Z, `${ziel.n} wird umgestoßen.`, 'gut'); } else if (m === 'spalten') spalte(Z, von, ziel, a);
  }
  function stosse(Z, von, ziel, n) { if (ziel.g > 2) return; const [a, b] = mitte(von), [c, d] = mitte(ziel), dx = Math.sign(Math.round(c - a)), dy = Math.sign(Math.round(d - b)); let k = 0; for (; k < n; k++) { if (!passt(Z, ziel, ziel.x + dx, ziel.y + dy, false)) break; ziel.x += dx; ziel.y += dy; } if (k) { zeig(Z, { e: 'bew', id: ziel.id }); betritt(Z, ziel); } }
  function knall(Z, von, ziel, k, sg) { for (const [x, y] of flaeche(Z, null, { f: 'kugel', r: k.r }, { x: ziel.x, y: ziel.y })) { const o = belegt(Z, x, y); if (o && lebt(o) && gegner(o, von) && !(k.schon = k.schon || []).includes(o.id)) { k.schon.push(o.id); if (!rettung(Z, o, k.rett, sg, { magie: 1 }).ok) sag(Z, `Splitter treffen ${o.n}: ${schade(Z, o, wirf(k.w).summe, k.t)} Schaden.`, 'gut'); } } k.schon = null; }
  function wirkeZust(Z, von, ziel, z, sg) {
    const q = { z: z.z, von_id: von.id }; if (z.wert) q.wert = z.wert; if (z.z === 'gelaehmt' && z.rett) { if (rettung(Z, ziel, z.rett, z.sg, { z: z.z }).ok) return; q.bis = { an: ziel.id, wann: 'ende', n: 1 }; }
    else if (z.kurz) q.bis = { an: von.id, wann: z.z === 'angreifbar' || von.held ? 'ende' : 'anfang', n: z.z === 'angreifbar' || z.z === 'todesblick' ? 2 : von.held ? 2 : 1 };
    else if (z.rett) { if (rettung(Z, ziel, z.rett, z.sg, { z: z.z }).ok) return; }
    if (z.sg) q.sg = z.sg; if (z.z === 'liegend' && ziel.g > 2) return; if (z.z === 'festgesetzt' || z.z === 'gepackt') q.probe = 1;
    if (gib(Z, ziel, q)) { sag(Z, `${ziel.held ? 'Du bist' : ziel.n + ' ist'} ${D.zust[z.z][0].toLowerCase()}.`, ziel.held ? 'schlimm' : 'gut'); if (z.fest) gib(Z, ziel, { z: 'festgesetzt', von_id: von.id, sg: z.sg, probe: 1, gegriffen: 1 }); }
  }
  // Rettungswurf gegen einen Zustand, der bei Misslingen haften bleibt
  function rettungGegen(Z, von, ziel, a, sg, z, o) { o = o || {}; const r = rettung(Z, ziel, a, sg, { magie: 1, z: z.z, vorteil: o.vorteil }); if (r.ok) { sag(Z, `${ziel.held ? 'Du widerstehst' : ziel.n + ' widersteht'} (${r.summe} gegen SG ${sg}).`, ziel.held ? 'gut' : 'fehl'); return false; }
    const q = { ...z, von_id: von.id, sg, rett: a }; delete q.kurz; if (o.konz) q.konz = von.id; if (z.kurz) q.bis = { an: ziel.id, wann: 'ende', n: 1 }; const g = gib(Z, ziel, q); if (g) { sag(Z, `${ziel.held ? 'Du bist' : ziel.n + ' ist'} ${D.zust[z.z][0].toLowerCase()} (${r.summe} gegen SG ${sg}).`, ziel.held ? 'schlimm' : 'gut'); if (z.liegt) gib(Z, ziel, { z: 'liegend' }); } return g; }

  /* ---------- Zonen ---------- */
  function zoneWirkt(Z, z, w) {
    if (!lebt(w) || w.id === z.von || (z.feind && !gegner(w, Z.K.w[z.von]))) return; z.traf = z.traf || {}; const m = Z.K.runde + ':' + Z.K.am; if (z.traf[w.id] === m) return; z.traf[w.id] = m;
    const r = z.rett ? rettung(Z, w, z.rett, z.sg, { magie: 1 }) : { ok: false };
    if (z.w) { let n = wirf(z.w).summe; if (r.ok) n = z.halb ? Math.floor(n / 2) : 0; if (n) sag(Z, `${z.n} trifft ${w.held ? 'dich' : w.n}: ${schade(Z, w, n, z.t)} Schaden.`, w.held ? 'schlimm' : 'gut'); }
    if (z.zust && !r.ok) { if (gib(Z, w, { ...z.zust, von_id: z.von, sg: z.sg, konz: z.konz ? z.von : undefined })) sag(Z, `${w.held ? 'Du hängst' : w.n + ' hängt'} fest: ${z.n}.`, w.held ? 'schlimm' : 'gut'); }
  }
  function betritt(Z, w) { for (const z of Z.K.zonen.slice()) { const f = zoneZellen(Z, z); if (!inFlaeche(f, w)) continue; if (z.jeFeld) { if (!flieger(w)) sag(Z, `${z.n}: ${w.held ? 'du nimmst' : w.n + ' nimmt'} ${schade(Z, w, wirf(z.jeFeld).summe, z.t)} Schaden.`); } else zoneWirkt(Z, z, w); if (!lebt(w)) break; } }

  /* ---------- Zugfolge ---------- */
  function beginne(Z) {
    const K = Z.K; for (const w of alle(Z)) { let v = 0; if (w.held) { if (R.hat(Z.h, 'instinkt') || R.hat(Z.h, 'athlet')) v++; } if (K.lage === 'hinterhalt' && w.seite !== 'feind') v--; if (K.lage === 'ueberraschung' && w.seite === 'feind') v--; w.i = R.d20(Math.sign(v)).d + (w.held ? R.initiative(Z.h) : w.ini) + rnd() / 10; w.eco = { r: 1 }; }
    K.reihe = alle(Z).sort((a, b) => b.i - a.i).map(w => w.id); K.runde = 1; K.am = -1; sag(Z, `Initiative: ${K.reihe.map(i => `${K.w[i].held ? 'du' : K.w[i].n} (${Math.floor(K.w[i].i)})`).join(', ')}.`); naechster(Z);
  }
  const amZug = Z => Z.K.w[Z.K.reihe[Z.K.am]];
  function naechster(Z) {
    const K = Z.K; for (let s = 0; s < 60; s++) { K.am++; if (K.am >= K.reihe.length) { K.am = 0; K.runde++; } const w = amZug(Z); if (!w || w.weg) continue; if (!lebt(w) && !w.held) continue; if (w.held && w.tp <= 0 && w.stabil) continue; zugBeginn(Z, w); return; }
  }
  function zugBeginn(Z, w) {
    const K = Z.K; ablauf(Z, w, 'anfang'); w.schadenVor = w.schadenZug || []; w.schadenZug = []; w.anlauf = 0; zeig(Z, { e: 'zug', id: w.id });
    w.eco = { a: 1, b: 1, r: 1, ang: 0, w: 0 };
    if (w.held && w.tp <= 0) { K.frage = { art: 'tod', t: `Du liegst im Sterben. Erfolge ${w.tod[0]} von 3, Fehlschläge ${w.tod[1]} von 3.`, wahl: [{ id: 'wurf', n: 'Todesrettungswurf würfeln' }] }; return; }
    for (const x of w.zust.slice()) if (x.w && ['brennt', 'festgesetzt'].includes(x.z)) { sag(Z, `${w.held ? 'Du nimmst' : w.n + ' nimmt'} ${schade(Z, w, wirf(x.w).summe, x.t || 'feuer')} Schaden (${D.zust[x.z][0]}).`); if (x.rettAnfang && rettung(Z, w, x.rettAnfang, x.sg).ok) w.zust = w.zust.filter(y => y !== x); if (!lebt(w)) { if (!K.ende) naechster(Z); return; } }
    if (hatZ(w, 'heldenmut')) w.ttp = Math.max(w.ttp, Math.max(1, R.zmod(Z.h)));
    if (eig(w, 'regeneration') && !w.schadenVor.some(t => t === 'feuer' || t === 'saeure')) { const n = heile(Z, w, 15); if (n) sag(Z, `${w.n} regeneriert ${n} TP.`, 'schlimm'); }
    for (const o of alle(Z)) if (eig(o, 'gestank') && lebt(o) && gegner(o, w) && abst(o, w) <= 1 && !(w.stinkfrei)) { if (rettung(Z, w, 'kon', 10, { z: 'vergiftet' }).ok) w.stinkfrei = 1; else { gib(Z, w, { z: 'vergiftet', bis: { an: w.id, wann: 'ende', n: 1 } }); sag(Z, `Der Gestank von ${o.n} würgt ${w.held ? 'dich' : w.n}.`, 'schlimm'); } }
    for (const s of w.sp || []) if (s.aus && s.lade && wn(6) >= s.lade) s.aus = 0;
    w.eco.w = tempo(Z, w); if (hatZ(w, 'hast')) w.eco.hast = 1; if (hatZ(w, 'verwirrt')) w.eco.b = 0;
    if (ks(w)) { sag(Z, `${w.held ? 'Du kannst' : w.n + ' kann'} nicht handeln: ${w.zust.filter(x => D.zust[x.z][2]).map(x => D.zust[x.z][0].toLowerCase()).join(', ')}.`); K.schlange.push({ t: 'ende' }); return; }
    if (!w.held) K.schlange.push({ t: 'ki' });
  }
  function zugEnde(Z, w) {
    for (const x of w.zust.slice()) if (x.rettEnde && x.sg) { const r = rettung(Z, w, x.rett || 'wei', x.sg, { magie: 1, z: x.z }); if (r.ok) { w.zust = w.zust.filter(y => y !== x); if (x.liegt) { /* bleibt liegen */ } sag(Z, `${w.held ? 'Du schüttelst' : w.n + ' schüttelt'} ab: ${x.schlaf ? 'Schlaf' : D.zust[x.z][0]}.`); } else if (x.schlaf && x.z !== 'bewusstlos') { x.z = 'bewusstlos'; x.rettEnde = 0; x.weckt = 1; gib(Z, w, { z: 'liegend' }); sag(Z, `${w.n} sinkt in Schlaf.`, 'gut'); } }
    if (lebt(w)) for (const z of Z.K.zonen.slice()) if (!z.jeFeld && inFlaeche(zoneZellen(Z, z), w)) zoneWirkt(Z, z, w);
    ablauf(Z, w, 'ende'); nimmZ(w, 'geloest'); w.geloest = 0; if (w.held) { nimmZ(w, 'zielen'); }
  }
  // Ein sichtbarer Schritt. true, solange noch etwas von selbst passiert.
  function schritt(Z) {
    const K = Z.K; Z.ev = []; if (K.ende || K.frage) return false; if (!K.schlange.length) { const w = amZug(Z); if (w && !w.held) { K.schlange.push({ t: 'ende' }); return true; } return false; }
    const s = K.schlange.shift(), w = K.w[s.id || s.von];
    if (s.t === 'ende') { const a = amZug(Z); if (a) zugEnde(Z, a); if (!pruefeEnde(Z)) naechster(Z); }
    else if (s.t === 'ki') ki(Z, amZug(Z));
    else if (s.t === 'geh') geh(Z, w, s);
    else if (s.t === 'ang') { const z = K.w[s.ziel]; if (w && lebt(w) && z && lebt(z)) angriff(Z, w, z, s.a, s.o); else if (w && s.neu && lebt(w)) { const n = naechstes(Z, w); const j = n && kannTreffen(Z, w, n, s.a); if (j) angriff(Z, w, n, s.a, s.o); } }
    else if (s.t === 'sp') spezial(Z, w, w.sp[s.i], K.w[s.ziel]);
    else if (s.t === 'og') { const z = K.w[s.ziel]; if (lebt(w) && lebt(z) && w.eco.r && !ks(w)) { w.eco.r = 0; angriff(Z, w, z, s.a, { og: 1 }); } }
    else if (s.t === 'text') sag(Z, s.x, s.a);
    if (!K.ende) pruefeEnde(Z); return !K.ende && !K.frage;
  }
  function geh(Z, w, s) {
    const K = Z.K; if (!w || !lebt(w) || ks(w) || tempo(Z, w) === 0) { K.schlange = K.schlange.filter(q => !(q.t === 'geh' && q.id === w.id)); return; }
    const ko = schwer(Z, s.x, s.y) && !flieger(w) ? 2 : 1; if (w.eco.w < ko) { K.schlange = K.schlange.filter(q => !(q.t === 'geh' && q.id === w.id)); return; }
    if (!s.geprueft && !w.geloest && !eig(w, 'vorbeiflug') && !eig(w, 'koerperlos')) {
      const neu = { x: s.x, y: s.y, g: w.g }, og = [];
      for (const o of alle(Z)) if (gegner(o, w) && lebt(o) && !ks(o) && o.eco.r && !hatZ(o, 'keinereaktion') && !hatZ(w, 'unsichtbar')) { const a = nahAngriff(Z, o); if (a && abst(o, w) <= a.nah && abst(o, neu) > a.nah && sicht(Z, o, w).frei) og.push([o, a]); }
      if (og.length) {
        s.geprueft = 1; K.schlange.unshift(s); const held = og.find(([o]) => o.held); for (const [o, a] of og) if (!o.held) K.schlange.unshift({ t: 'og', von: o.id, ziel: w.id, a });
        if (held) { if (Z.auto) K.schlange.unshift({ t: 'og', von: 'held', ziel: w.id, a: held[1] }); else K.frage = { art: 'og', ziel: w.id, a: held[1], t: `${w.n} will sich aus deiner Reichweite entfernen. Gelegenheitsangriff mit ${held[1].n}?`, wahl: [{ id: 'ja', n: 'Zuschlagen' }, { id: 'nein', n: 'Ziehen lassen' }] }; }
        return;
      }
    }
    if (!passt(Z, w, s.x, s.y, K.schlange.some(q => q.t === 'geh' && q.id === w.id))) { K.schlange = K.schlange.filter(q => !(q.t === 'geh' && q.id === w.id)); return; }
    w.x = s.x; w.y = s.y; w.eco.w -= ko; w.anlauf = (w.anlauf || 0) + 1; zeig(Z, { e: 'bew', id: w.id }); if (w.held) nimmZ(w, 'versteckt'); betritt(Z, w);
    for (const z of K.zonen) if (z.mit && z.von === w.id) for (const o of alle(Z)) if (gegner(o, w) && lebt(o) && inFlaeche(zoneZellen(Z, z), o)) zoneWirkt(Z, z, o);
  }
  const nahAngriff = (Z, w) => (w.held ? heldAngriffe(Z).find(a => a.nah && !a.grund) : (w.ang || []).find(a => a.nah));

  /* ---------- Gegner und Verbündete ---------- */
  function naechstes(Z, w) { let b = null, d = 99; for (const o of alle(Z)) if (gegner(o, w) && lebt(o) && !hatZ(o, 'verbannt')) { const q = abst(w, o) + (hatZ(o, 'unsichtbar') ? 4 : 0) + (sicht(Z, w, o).frei ? 0 : 3); if (q < d) { d = q; b = o; } } return b; }
  function ki(Z, w) {
    const K = Z.K, S = K.schlange, ende = () => S.push({ t: 'ende' }); if (!w || !lebt(w)) { ende(); return; }
    const z = naechstes(Z, w); if (!z) { ende(); return; }
    const bez = hatZ(w, 'bezaubert'); if (bez && bez.von_id === z.id) { sag(Z, `${w.n} zögert und greift dich nicht an.`); ende(); return; }
    // Der letzte schwer verwundete Humanoide gibt auf
    if (w.seite === 'feind' && w.typ === 'Humanoider' && w.tp <= w.mtp / 4 && w.mtp > 8 && alle(Z).filter(o => o.seite === 'feind' && lebt(o)).length === 1 && rnd() < 0.5) { w.weg = 1; K.ergeben = (K.ergeben || []).concat(w.n); sag(Z, `${w.n} wirft die Waffe weg und ergibt sich.`, 'gut'); zeig(Z, { e: 'faellt', id: w.id }); pruefeEnde(Z); return; }
    const flieh = w.zust.find(x => x.flieht || x.z === 'vertrieben');
    if (hatZ(w, 'liegend') && tempo(Z, w) > 0) { nimmZ(w, 'liegend'); w.eco.w = Math.floor(w.eco.w / 2); sag(Z, `${w.n} steht auf.`); }
    if (flieh) { w.eco.w += tempo(Z, w); w.eco.a = 0; const v = wege(Z, w, w.eco.w); let b = null, d = abst(w, z); for (const f of v.frei) { const q = abst({ x: f.x, y: f.y, g: w.g }, z); if (q > d) { d = q; b = f; } } if (b) for (const [x, y] of v.pfad(b.x, b.y)) S.push({ t: 'geh', id: w.id, x, y }); sag(Z, `${w.n} flieht.`, 'gut'); ende(); return; }
    // Festgehalten: erst losreißen, wenn niemand in Reichweite ist
    const fest = w.zust.find(x => x.probe && (x.z === 'festgesetzt' || x.z === 'gepackt')); const hatNah = (w.ang || []).some(a => a.nah && abst(w, z) <= a.nah), hatFern = (w.ang || []).some(a => a.fern);
    if (fest && !hatNah && !hatFern) { const r = R.d20(0).d + Math.max(wmod(Z, w, 'sta'), wmod(Z, w, 'ges')); if (r >= fest.sg) { w.zust = w.zust.filter(x => x !== fest); sag(Z, `${w.n} reißt sich los.`); } else sag(Z, `${w.n} zerrt vergeblich an den Fesseln.`, 'gut'); ende(); return; }
    // Besondere Angriffe
    const si = (w.sp || []).findIndex(s => !s.aus && !(s.zust && !s.w && z.zust.some(x => x.z === s.zust)) && !(s.nur && z.typ !== s.nur));
    if (si >= 0) { const s = w.sp[si], rw = s.fl && s.fl.f !== 'kugel' ? Math.max(1, s.fl.r - 1) : s.rw || 12; const ok = q => abst(q, z) <= rw && sichtlinie(K, q.x, q.y, z.x, z.y).frei; if (ok(w)) { S.push({ t: 'sp', id: w.id, i: si, ziel: z.id }); ende(); return; } const v = wege(Z, w, w.eco.w), f = v.frei.filter(q => ok({ ...q, g: w.g })).sort((a, b) => a.c - b.c)[0]; if (f) { for (const [x, y] of v.pfad(f.x, f.y)) S.push({ t: 'geh', id: w.id, x, y }); S.push({ t: 'sp', id: w.id, i: si, ziel: z.id }); ende(); return; } }
    const nah = (w.ang || []).filter(a => a.nah), fern = (w.ang || []).filter(a => a.fern), rwN = Math.max(0, ...nah.map(a => a.nah));
    const liste = art => { const l = art === 'nah' ? nah : fern; let f = Array.isArray(w.mf) ? w.mf.map(i => w.ang[i]).filter(a => (art === 'nah' ? a.nah : a.fern)) : []; if (!f.length) { const n = Array.isArray(w.mf) ? w.mf.length : w.mf || 1; const b = l.slice().sort((a, b) => KB.schnitt(b.w) + KB.schnitt(b.w2 || '0') - KB.schnitt(a.w) - KB.schnitt(a.w2 || '0')); const g = l.find(a => a.zust && !hatZ(z, a.zust.z)); f = Array(n).fill(b[0]); if (g && n === 1 && rnd() < 0.4) f = [g]; } return f; };
    const schlag = art => { for (const a of liste(art)) if (a) S.push({ t: 'ang', von: w.id, ziel: z.id, a, neu: 1 }); };
    const d = abst(w, z);
    if (nah.length && d <= rwN && sicht(Z, w, z).frei) { schlag('nah'); if (eig(w, 'flink') && wunde(w) && fern.length) rueckzug(Z, w, z); ende(); return; }
    const v = wege(Z, w, w.eco.w), kannNah = nah.length && v.frei.filter(q => abst({ ...q, g: w.g }, z) <= rwN && sichtlinie(K, q.x, q.y, z.x, z.y).frei).sort((a, b) => a.c - b.c)[0];
    const kannFern = fern.length && d <= fern[0].fern[1] && sicht(Z, w, z).frei; const lieberFern = kannFern && KB.schnitt(fern[0].w) + KB.schnitt(fern[0].w2 || '0') >= KB.schnitt((nah[0] || {}).w || '0') + KB.schnitt((nah[0] || {}).w2 || '0') - 1 && d <= fern[0].fern[0];
    if (kannNah && !(lieberFern && d > 2)) { for (const [x, y] of v.pfad(kannNah.x, kannNah.y)) S.push({ t: 'geh', id: w.id, x, y }); schlag('nah'); ende(); return; }
    if (kannFern) { schlag('fern'); if (eig(w, 'flink') && rnd() < 0.5) S.push({ t: 'text', x: `${w.n} duckt sich weg.` }), gib(Z, w, { z: 'versteckt' }); ende(); return; }
    // Näher heran, zur Not mit Spurt
    if (!v.frei.length && !w.eco.w) { ende(); return; }
    w.eco.w += tempo(Z, w); w.eco.a = 0; const v2 = wege(Z, w, w.eco.w), ziel2 = v2.frei.map(q => ({ ...q, d: abst({ ...q, g: w.g }, z), s: sichtlinie(K, q.x, q.y, z.x, z.y).frei })).sort((a, b) => a.d - b.d || (b.s - a.s) || a.c - b.c)[0];
    if (ziel2 && (ziel2.d < d || !sicht(Z, w, z).frei)) { sag(Z, `${w.n} rückt vor.`); for (const [x, y] of v2.pfad(ziel2.x, ziel2.y)) S.push({ t: 'geh', id: w.id, x, y }); } else if (w.eco.w) gib(Z, w, { z: 'ausweichen', bis: { an: w.id, wann: 'anfang', n: 1 } });
    ende();
  }
  function rueckzug(Z, w, z) { const v = wege(Z, w, w.eco.w), f = v.frei.map(q => ({ ...q, d: abst({ ...q, g: w.g }, z) })).sort((a, b) => b.d - a.d)[0]; if (f && f.d > 1) { w.geloest = 1; for (const [x, y] of v.pfad(f.x, f.y)) Z.K.schlange.push({ t: 'geh', id: w.id, x, y }); } }
  function spezial(Z, w, s, ziel) {
    if (!w || !lebt(w) || ks(w) || !ziel) return; s.aus = 1; if (s.nutz) { s.nutz--; if (s.nutz > 0) s.aus = 0; }
    const held = Held(Z);
    if (s.mag && !s.gefragt && w.seite === 'feind' && held.eco.r && lebt(held) && !ks(held) && !held.form && Z.h.zauber.includes('gegenzauber') && R.platzFuer(Z.h, 3) && abst(w, held) <= 12) { s.aus = 0; if (s.nutz != null) s.nutz++; s.gefragt = 1; Z.K.frage = { art: 'gegenzauber', von: w.id, i: w.sp.indexOf(s), ziel: ziel.id, t: `${w.n} wirkt ${s.n}. Gegenzauber?`, wahl: [{ id: 'ja', n: 'Gegenzauber', tx: 'Zauberplatz Grad 3, KON-Rettungswurf' }, { id: 'nein', n: 'Geschehen lassen' }] }; return; }
    s.gefragt = 0; sag(Z, `${w.n}: ${s.n}!`, w.seite === 'feind' ? 'warn' : ''); const f = s.fl ? flaeche(Z, w, s.fl, { x: ziel.x, y: ziel.y }) : null; if (f) zeig(Z, { e: 'flaeche', z: f, t: s.t || 'psychisch' });
    for (const o of alle(Z)) {
      if (!lebt(o) || (f ? !inFlaeche(f, o) || !gegner(o, w) : o !== ziel)) continue; const r = rettung(Z, o, s.rett, s.sg, { magie: s.mag, z: s.zust });
      if (s.w) { let n = wirf(s.w).summe; if (r.ok) n = R.hat(Z.h, 'entrinnen') && o.held && s.rett === 'ges' ? 0 : Math.floor(n / 2); else if (o.held && R.hat(Z.h, 'entrinnen') && s.rett === 'ges') n = Math.floor(n / 2); sag(Z, `${o.held ? 'Du' : o.n}: Rettungswurf ${r.summe} gegen SG ${s.sg}, ${schade(Z, o, n, s.t)} Schaden.`, o.held ? 'schlimm' : 'gut'); }
      if (s.zust && lebt(o)) { if (!r.ok) { gib(Z, o, { z: s.zust, von_id: w.id, sg: s.sg, rett: s.rett, rettEnde: s.zust === 'festgesetzt' && s.n === 'Netz' ? 0 : 1, probe: s.zust === 'festgesetzt' ? 1 : 0 }); sag(Z, `${o.held ? 'Du bist' : o.n + ' ist'} ${D.zust[s.zust][0].toLowerCase()} (${r.summe} gegen SG ${s.sg}).`, o.held ? 'schlimm' : 'gut'); } else sag(Z, `${o.held ? 'Du widerstehst' : o.n + ' widersteht'} (${r.summe} gegen SG ${s.sg}).`); }
    }
  }

  /* ---------- Antworten auf Rückfragen ---------- */
  function antwort(Z, w) {
    const K = Z.K, f = K.frage, h = Z.h, held = Held(Z); if (!f) return; K.frage = null; Z.ev = [];
    if (f.art === 'tod') { const d = wn(20); zeig(Z, { e: 'w20', d }); if (d === 20) { held.tp = 1; held.tod = [0, 0]; sag(Z, 'Eine 20. Du schlägst die Augen auf, 1 TP.', 'gut'); held.eco = { a: 1, b: 1, r: 1, ang: 0, w: tempo(Z, held) }; gib(Z, held, { z: 'liegend' }); return; } if (d === 1) held.tod[1] += 2; else held.tod[d >= 10 ? 0 : 1]++; sag(Z, `Todesrettungswurf ${d}: ${d >= 10 ? 'Erfolg' : 'Fehlschlag'} (${held.tod[0]} zu ${held.tod[1]}).`, d >= 10 ? 'gut' : 'schlimm'); if (held.tod[1] >= 3) { K.ende = 'tot'; return; } if (held.tod[0] >= 3) { held.stabil = 1; sag(Z, 'Du bist stabil, aber bewusstlos.', 'gut'); } K.schlange.push({ t: 'ende' }); return; }
    if (f.art === 'insp') { const c = f.c; if (w === 'ja') { h.insp = false; const r = R.d20(0, h); c.d = r.d; c.w = r.w; c.vor = 0; sag(Z, `Heroische Inspiration: neuer Wurf ${r.d}.`); } pruefeTreffer(Z, c); return; }
    if (f.art === 'treffer') {
      const c = f.c; if (w !== 'nein') held.eco.r = 0;
      if (w === 'schild') { R.nimmPlatz(h, R.platzFuer(h, 1)); gib(Z, held, { z: 'schild', bis: { an: 'held', wann: 'anfang', n: 1 } }); c.rk += 5; c.hit = c.d === 20 || c.summe >= c.rk; sag(Z, 'Du wirkst Schild: +5 RK bis zu deinem nächsten Zug.', 'gut'); }
      if (w === 'worte') { const x = wirf(R.inspW(h)).summe; R.nimm(h, 'inspiration'); c.summe -= x; c.b -= x; c.hit = c.summe >= c.rk; sag(Z, `Schneidende Worte: −${x} auf den Angriff.`, 'gut'); }
      if (w === 'halb') { c.halb = 1; sag(Z, 'Unglaubliches Ausweichen halbiert den Schaden.', 'gut'); }
      if (w === 'ablenken') { c.minus = wn(10) + R.mod(h, 'ges') + h.stufe; sag(Z, `Du lenkst den Angriff ab: ${c.minus} Schaden weniger.`, 'gut'); }
      if (w === 'stein') { R.nimm(h, 'stein'); c.minus = wn(12) + R.mod(h, 'kon'); sag(Z, `Steinausdauer: ${c.minus} Schaden weniger.`, 'gut'); }
      fertigWurf(Z, c); return;
    }
    if (f.art === 'danach') {
      const c = f.c, [was, x, y] = String(w).split(':'), ziel = K.w[c.ziel];
      if (was === 'smite') { const g = +x; if (g) R.nimmPlatz(h, g); else R.nimm(h, 'smite'); held.eco.b = 0; held.eco.platz = 1; c.smite = { w: (2 + Math.max(0, g - 1) + (['Untoter', 'Unhold'].includes(ziel.typ) ? 1 : 0)) + 'd8', t: 'gleissend' }; c.zusatz = 'Göttlichem Niederstrecken'; }
      if (was === 's') { const s = D.zauber[x], g = +y; R.nimmPlatz(h, g); held.eco.b = 0; held.eco.platz = 1; if (s.konz) { endeKonz(Z, held); held.konz = { z: x, n: s.n, g }; } c.smite = { w: s.w ? KB.mischen(s.w, ...Array(g - s.g).fill(s.plus)) : '0', t: s.t, zust: s.zust, rett: s.rett, sg: R.zsg(h), konz: s.konz }; c.zusatz = s.n; }
      if (was === 'betaeuben') { R.nimm(h, 'fokus'); held.eco.betaeubt = 1; c.betaeuben = 1; }
      landeTreffer(Z, c); if (!K.ende) pruefeEnde(Z); return;
    }
    if (f.art === 'og') { if (w === 'ja') K.schlange.unshift({ t: 'og', von: 'held', ziel: f.ziel, a: f.a }); return; }
    if (f.art === 'tadel') { if (w === 'ja') { const g = R.platzFuer(h, 1), o = K.w[f.von]; R.nimmPlatz(h, g); held.eco.r = 0; const r = rettung(Z, o, 'ges', R.zsg(h), { magie: 1 }); let n = wirf(1 + g + 'd10').summe; if (r.ok) n = Math.floor(n / 2); sag(Z, `Höllischer Tadel: ${o.n} nimmt ${schade(Z, o, n, 'feuer')} Feuerschaden.`, 'gut'); pruefeEnde(Z); } return; }
    if (f.art === 'gegenzauber') { const o = K.w[f.von], s = o.sp[f.i]; if (w === 'ja') { R.nimmPlatz(h, R.platzFuer(h, 3)); held.eco.r = 0; const r = rettung(Z, o, 'kon', R.zsg(h)); if (!r.ok) { s.aus = 1; s.gefragt = 0; if (s.nutz) s.nutz--; if (s.nutz) s.aus = 0; sag(Z, `Gegenzauber: ${s.n} verpufft.`, 'gut'); return; } sag(Z, `${o.n} hält gegen deinen Gegenzauber stand.`, 'schlimm'); } spezial(Z, o, s, K.w[f.ziel]); }
  }
  // Was die automatische Reaktion wählen würde
  function autoAntwort(Z) { const f = Z.K.frage; if (!f) return null; const w = f.wahl.map(x => x.id); if (f.art === 'danach') { const z = Z.K.w[f.c.ziel], s = w.filter(x => /^smite/.test(x)); if (s.length && (f.c.krit || z.tp > 8)) return s[0] === 'smite:0' ? s[0] : s[0]; if (w.includes('betaeuben') && z.tp > 15) return 'betaeuben'; const q = w.find(x => /^s:/.test(x)); return q && z.tp > 10 ? q : 'nein'; } if (f.art === 'treffer') return w[0]; return w[0]; }

  /* ---------- Aktionen des Helden ---------- */
  function heldAngriffe(Z) {
    const w = Held(Z), h = Z.h;
    if (w.form) return kopie(KB.monster[w.form].ang).map((a, i) => ({ ...a, i: 'tier' + i, attr: 'sta', tier: 1 }));
    return R.angriffe(h, { shillelagh: !!hatZ(w, 'shillelagh') });
  }
  const anzahlAngriffe = (Z) => (Held(Z).form ? (KB.monster[Held(Z).form].mf ? 2 : 1) : R.hat(Z.h, 'zusatz') ? 2 : 1);
  function zauberAngriff(Z, z, g) {
    const s = D.zauber[z], h = Z.h; let w = s.w; if (s.g === 0) { const n = h.stufe >= 5 && !s.strahlen ? 2 : 1; if (n > 1) w = w.replace(/^1d/, '2d'); } else if (s.plus) w = KB.mischen(w, ...Array(Math.max(0, g - s.g)).fill(s.plus));
    let plus = 0; if (z === 'schaurig' && R.hat(h, 'schmerzstrahl')) plus += R.mod(h, 'cha'); if (s.g === 0 && R.hat(h, 'zorn')) plus += R.mod(h, 'wei'); if (s.t === 'feuer' && R.hat(h, 'affinitaet')) plus += R.mod(h, 'cha'); if (s.g > 0 && R.hat(h, 'hervorrufung')) plus += R.mod(h, 'int');
    if (w && plus > 0) w = KB.mischen(w, String(plus)); const sg = R.zsg(h) + (hatZ(Held(Z), 'angeboren') ? 1 : 0);
    const a = { n: s.n, w, t: s.t, tb: R.zab(h), zauber: 1, trick: s.g === 0, sg, zust: s.zust, saugt: s.saugt, attr: 'z' }; if (s.nah) a.nah = 1; else a.fern = [s.rw, s.rw]; if (z === 'schaurig' && R.hat(h, 'stossstrahl')) a.stoss = 2;
    if (s.knall) a.knall = { ...s.knall, w: KB.mischen(s.knall.w, ...Array(Math.max(0, g - s.g)).fill(s.knall.plus)) }; return a;
  }
  const M = m => KB.vz ? String(m * 1.5).replace('.', ',') + ' m' : m;
  // Liste aller Aktionen. grund steht drin, wenn etwas gerade nicht geht.
  function aktionen(Z) {
    const K = Z.K, h = Z.h, w = Held(Z), e = w.eco, l = []; if (!w || amZug(Z) !== w || w.tp <= 0) return l; const P = (o) => l.push(o);
    const a0 = e.a > 0, ang = e.ang > 0, kA = a0 ? '' : 'Aktion verbraucht', kB = e.b ? '' : 'Bonusaktion verbraucht';
    if (hatZ(w, 'liegend')) P({ id: 'aufstehen', gr: 'zug', n: 'Aufstehen', k: 'w', tx: 'Kostet die halbe Bewegung', grund: e.w >= Math.floor(tempo(Z, w) / 2) && tempo(Z, w) > 0 ? '' : 'Zu wenig Bewegung' });
    const fest = w.zust.find(x => x.probe && x.sg);
    for (const a of heldAngriffe(Z)) P({ id: 'ang:' + a.i, gr: 'angriff', n: a.n, k: 'a', ziel: 'feind', nah: a.nah, fern: a.fern, a, tx: `${KB.vz(a.tb)}, ${wT(a.w)} ${D.schaden[a.t].replace('schaden', '')}${a.w2 ? ' + ' + wT(a.w2) : ''}${a.meister ? ', ' + D.meister[a.meister][0] : ''}`, rest: e.ang, grund: a.grund || (a0 || ang || e.hast ? '' : kA) });
    const nb = !w.form && R.finde(h, h.trag.neben), nw = nb && R.kat(nb).art === 'waffe'; if (nw && !w.form) { const a = R.waffe(h, nb, { nebenBelegt: 1, neben: 1 }); const kerbe = a.meister === 'einkerben' || (R.finde(h, h.trag.haupt) && R.kat(R.finde(h, h.trag.haupt)).m === 'einkerben' && a.meister); P({ id: 'neben', gr: 'angriff', n: a.n + ' (Zweithand)', k: kerbe && !e.kerbe ? 'f' : 'b', ziel: 'feind', nah: a.nah, fern: a.fern, a, tx: `${KB.vz(a.tb)}, ${wT(a.w)}`, grund: !e.leicht ? 'Erst mit einer leichten Waffe angreifen' : e.neben ? 'Schon benutzt' : kerbe ? '' : kB }); }
    if (!w.form) {
      if (h.klasse === 'moench') { const f = R.faust(h); P({ id: 'bonusschlag', gr: 'klasse', n: 'Bonusschlag', k: 'b', ziel: 'feind', nah: 1, a: f, tx: 'Unbewaffneter Schlag', grund: kB }); if (R.hat(h, 'fokus')) { const n = R.frei(h, 'fokus'), kf = n ? '' : 'Keine Fokuspunkte'; P({ id: 'hagel', gr: 'klasse', n: 'Schlaghagel', k: 'b', ziel: 'feind', nah: 1, a: f, tx: `Zwei Schläge, 1 Fokus (${n} frei)`, grund: kB || kf }); P({ id: 'geduld', gr: 'klasse', n: 'Geduldige Verteidigung', k: 'b', tx: 'Ausweichen und Lösen, 1 Fokus', grund: kB || kf }); P({ id: 'wind', gr: 'klasse', n: 'Schritt des Windes', k: 'b', tx: 'Spurt und Lösen, 1 Fokus', grund: kB || kf }); } }
      if (h.klasse === 'barbar') { if (!hatZ(w, 'rausch')) P({ id: 'rausch', gr: 'klasse', n: 'Kampfrausch', k: 'b', tx: `+${R.rauschBonus(h)} Schaden, Resistenz (${R.frei(h, 'rausch')} frei)`, grund: kB || (R.frei(h, 'rausch') ? '' : 'Kein Kampfrausch mehr bis zur Rast') }); if (R.hat(h, 'ruecksichtslos') && !hatZ(w, 'ruecksichtslos')) P({ id: 'ruecksicht', gr: 'klasse', n: 'Rücksichtslos angreifen', k: 'f', tx: 'Vorteil für dich, Vorteil für Gegner', grund: e.angegriffen ? 'Nur vor dem ersten Angriff' : '' }); }
      if (R.hat(h, 'schnaufen')) P({ id: 'schnaufen', gr: 'klasse', n: 'Durchschnaufen', k: 'b', tx: `Heilt 1W10 + ${h.stufe} (${R.frei(h, 'schnaufen')} frei)`, grund: kB || (R.frei(h, 'schnaufen') ? '' : 'Verbraucht') });
      if (R.hat(h, 'tatendrang')) P({ id: 'tatendrang', gr: 'klasse', n: 'Tatendrang', k: 'f', tx: 'Eine weitere Aktion', grund: R.frei(h, 'tatendrang') ? (a0 ? 'Erst die Aktion nutzen' : '') : 'Verbraucht bis zur Rast' });
      if (R.hat(h, 'inspiration')) P({ id: 'inspiration', gr: 'klasse', n: 'Bardische Inspiration', k: 'b', tx: `${wT(R.inspW(h))} auf deinen nächsten knappen Wurf (${R.frei(h, 'inspiration')} frei)`, grund: kB || (R.frei(h, 'inspiration') ? '' : 'Verbraucht') });
      if (R.hat(h, 'handauflegen')) P({ id: 'handauflegen', gr: 'klasse', n: 'Handauflegen', k: 'b', ziel: 'freund', rw: 1, tx: `Heilt aus dem Vorrat (${R.frei(h, 'handauflegen')} TP)`, grund: kB || (R.frei(h, 'handauflegen') ? '' : 'Vorrat leer') });
      if (R.hat(h, 'heiligewaffe') && !hatZ(w, 'heiligewaffe')) P({ id: 'heiligewaffe', gr: 'klasse', n: 'Heilige Waffe', k: 'f', tx: `${KB.vz(Math.max(1, R.mod(h, 'cha')))} auf Angriffswürfe (${R.frei(h, 'heiligewaffe')} frei)`, grund: R.frei(h, 'heiligewaffe') ? '' : 'Verbraucht' });
      if (R.hat(h, 'funke')) { const g = kA || (R.frei(h, 'funke') ? '' : 'Göttliche Macht verbraucht'), n = h.stufe >= 7 ? 2 : 1; P({ id: 'funke', gr: 'klasse', n: 'Göttlicher Funke', k: 'a', ziel: 'feind', rw: 6, tx: `${n}W8 ${KB.vz(R.mod(h, 'wei'))} gleißend, KON halbiert (${R.frei(h, 'funke')} frei)`, grund: g }); P({ id: 'funkeheil', gr: 'klasse', n: 'Göttlicher Funke: heilen', k: 'a', ziel: 'freund', rw: 6, tx: `${n}W8 ${KB.vz(R.mod(h, 'wei'))} TP`, grund: g }); if (alle(Z).some(o => o.typ === 'Untoter' && lebt(o) && gegner(o, w))) P({ id: 'vertreiben', gr: 'klasse', n: 'Untote vertreiben', k: 'a', tx: 'Untote in 9 m fliehen', grund: g }); }
      if (R.hat(h, 'tiergestalt')) for (const t in D.tier) if (D.tier[t].st <= h.stufe) P({ id: 'tier:' + t, gr: 'klasse', n: 'Tiergestalt: ' + KB.monster[D.tier[t].m].n, k: 'b', tx: `${h.stufe} temporäre TP (${R.frei(h, 'tiergestalt')} frei)`, grund: kB || (R.frei(h, 'tiergestalt') ? '' : 'Verbraucht') });
      if (R.hat(h, 'landhilfe')) P({ id: 'landhilfe', gr: 'klasse', n: 'Hilfe des Landes', k: 'a', ziel: 'punkt', rw: 12, fl: { f: 'kugel', r: 2 }, tx: '2W6 Schaden, heilt dich 2W6', grund: kA || (R.frei(h, 'tiergestalt') ? '' : 'Tiergestalt verbraucht') });
      if (R.hat(h, 'raffiniert')) { P({ id: 'bspurt', gr: 'klasse', n: 'Spurt (Raffiniert)', k: 'b', tx: 'Bewegung verdoppeln', grund: kB }); P({ id: 'bloesen', gr: 'klasse', n: 'Lösen (Raffiniert)', k: 'b', tx: 'Keine Gelegenheitsangriffe', grund: kB }); P({ id: 'bverstecken', gr: 'klasse', n: 'Verstecken (Raffiniert)', k: 'b', tx: 'Heimlichkeit gegen SG 15', grund: kB }); }
      if (R.hat(h, 'zielen')) P({ id: 'zielen', gr: 'klasse', n: 'Ruhiges Zielen', k: 'b', tx: 'Vorteil beim nächsten Angriff, Bewegung 0', grund: kB || (e.bewegt ? 'Nur ohne vorherige Bewegung' : '') });
      if (R.hat(h, 'angeboren') && !hatZ(w, 'angeboren')) P({ id: 'angeboren', gr: 'klasse', n: 'Angeborene Zauberei', k: 'b', tx: `+1 SG, Vorteil bei Zauberangriffen (${R.frei(h, 'angeboren')} frei)`, grund: kB || (R.frei(h, 'angeboren') ? '' : 'Verbraucht') });
      if (h.volk === 'drachenbluetig') P({ id: 'odem', gr: 'klasse', n: 'Odemangriff', k: 'a', ziel: 'punkt', fl: { f: 'kegel', r: 3 }, rw: 3, tx: `${h.stufe >= 5 ? 2 : 1}W10 ${D.schaden[D.voelker.drachenbluetig.ahnen[h.ahne]]} (${R.frei(h, 'odem')} frei)`, grund: (a0 || ang ? '' : kA) || (R.frei(h, 'odem') ? '' : 'Verbraucht') });
      if (h.volk === 'ork') P({ id: 'adrenalin', gr: 'klasse', n: 'Adrenalinschub', k: 'b', tx: `Spurt und ${R.ueb(h)} temporäre TP (${R.frei(h, 'adrenalin')} frei)`, grund: kB || (R.frei(h, 'adrenalin') ? '' : 'Verbraucht') });
      // Zauber
      const kz = [...h.tricks, ...R.bereit(h)];
      for (const z of kz) { const s = D.zauber[z]; if (['erz', 'reaktion', 'smite'].includes(s.art) || (s.art === 'spezial' && !['genesung', 'hilfe', 'magiebannen'].includes(z))) continue; const gratis = (z === 'markieren' && R.frei(h, 'erzfeind') > 0) || (z === 'magierruestung' && R.hat(h, 'schattenruestung')); const g = s.g ? R.platzFuer(h, s.g) : 0; const grade = s.g ? R.plaetzeFrei(h).map((n, i) => (n && i + 1 >= s.g ? i + 1 : 0)).filter(Boolean) : []; let gr = s.z === 'B' ? kB : kA; if (s.z === 'A' && gr && R.hat(h, 'beschleunigen') && R.frei(h, 'punkte') >= 2 && e.b) gr = ''; if (s.g && !g && !gratis) gr = 'Kein freier Zauberplatz'; else if (s.g && e.platz && !gratis) gr = 'Nur ein Zauberplatz je Zug'; const zi = s.art === 'heil' && !s.ziele ? 'freund' : s.art === 'buff' ? (s.rw ? 'freund' : null) : s.art === 'teleport' ? 'feld' : s.fl && !s.mit ? 'punkt' : s.art === 'geschosse' || s.art === 'angriff' || s.art === 'marke' || s.art === 'geisterwaffe' || s.art === 'auto' || (s.art === 'rett' && !s.fl) || z === 'magiebannen' ? 'feind' : null; const a = s.art === 'angriff' ? zauberAngriff(Z, z, g || s.g) : null; P({ id: 'z:' + z, gr: 'zauber', g: s.g, grade: gratis ? [0, ...grade] : grade, gratis, n: s.n, k: s.z === 'B' ? 'b' : 'a', ziel: zi, rw: s.rw || (s.fl ? s.fl.r : 1), nah: a && a.nah, fern: a && a.fern, a, fl: s.fl, konz: s.konz, nur: s.nur, tx: s.tx, grund: gr }); }
      const sch = hatZ(w, 'geisterwaffe'); if (sch) P({ id: 'geisterwaffe', gr: 'zauber', n: 'Geisterwaffe schlägt zu', k: 'b', ziel: 'feind', rw: 12, tx: `${wT(sch.w)} Energieschaden`, grund: kB });
      if (w.konz && w.konz.wieder) { const s = D.zauber[w.konz.z]; P({ id: 'wieder', gr: 'zauber', n: s.n + ': erneut', k: w.konz.z === 'metall' ? 'b' : 'a', ziel: s.fl ? 'punkt' : 'feind', rw: s.rw, nah: s.nah, fl: s.fl, a: s.art === 'angriff' ? zauberAngriff(Z, w.konz.z, w.konz.g) : null, tx: 'Ohne neuen Zauberplatz', grund: w.konz.z === 'metall' ? kB : kA }); }
      const zo = K.zonen.find(z => z.von === 'held' && z.lenkbar); if (zo) P({ id: 'zone', gr: 'zauber', n: zo.n + ' bewegen', k: zo.lenkbar, ziel: 'punkt', rw: 30, fl: zo.fl, tx: 'Verschiebt den Zauber', grund: zo.lenkbar === 'b' ? kB : kA });
    } else P({ id: 'rueckgestalt', gr: 'klasse', n: 'Tiergestalt beenden', k: 'b', tx: 'Zurück in deine Gestalt', grund: kB });
    // Gegenstände und Standardaktionen
    for (const x of h.ding) { const q = R.kat(x); if (q.art === 'trank' && q.heil) P({ id: 'trank:' + x.i, gr: 'ding', n: `${x.n}${x.z > 1 ? ' ×' + x.z : ''}`, k: 'b', tx: q.tx, grund: w.form ? 'Nicht in Tiergestalt' : kB }); if (q.art === 'wurf' && !w.form) P({ id: 'wurf:' + x.i, gr: 'ding', n: `${x.n}${x.z > 1 ? ' ×' + x.z : ''}`, k: R.hat(h, 'flinkehaende') ? 'b' : 'a', ziel: 'feind', rw: 4, tx: q.tx, grund: R.hat(h, 'flinkehaende') ? kB : kA }); }
    if (fest) P({ id: 'befreien', gr: 'zug', n: 'Befreien', k: 'a', tx: `Athletik oder Akrobatik gegen SG ${fest.sg}`, grund: kA });
    P({ id: 'spurt', gr: 'zug', n: 'Spurt', k: 'a', tx: 'Bewegung verdoppeln', grund: a0 || e.hast ? '' : kA }); P({ id: 'loesen', gr: 'zug', n: 'Lösen', k: 'a', tx: 'Keine Gelegenheitsangriffe', grund: a0 || e.hast ? '' : kA }); P({ id: 'ausweichen', gr: 'zug', n: 'Ausweichen', k: 'a', tx: 'Angriffe gegen dich mit Nachteil', grund: kA }); P({ id: 'verstecken', gr: 'zug', n: 'Verstecken', k: 'a', tx: 'Heimlichkeit gegen SG 15', grund: a0 || e.hast ? '' : kA });
    P({ id: 'flucht', gr: 'zug', n: 'Fliehen', k: 'a', tx: 'Athletik oder Akrobatik, Gegner setzen nach', grund: kA }); return l;
  }
  // Mögliche Ziele einer Aktion mit Trefferchance
  function ziele(Z, a) {
    const w = Held(Z), aus = []; for (const o of alle(Z)) {
      if (hatZ(o, 'verbannt') || (!lebt(o) && !o.held)) continue; if (a.ziel === 'feind' ? !gegner(o, w) || !lebt(o) : gegner(o, w)) continue; if (a.nur && o.typ !== a.nur) continue;
      const d = abst(w, o), s = sicht(Z, w, o); let c = null; if (a.a) { c = trefferchance(Z, w, o, a.a); if (c == null) continue; } else if (d > (a.rw || 1) || !s.frei) continue; aus.push({ id: o.id, c, d });
    } return aus;
  }
  function verbrauche(w, k) { if (k === 'a') { if (w.eco.a > 0) w.eco.a--; else if (w.eco.hast) w.eco.hast = 0; } else if (k === 'b') w.eco.b = 0; }
  const auren = Z => { const w = Held(Z); w.eco.angegriffen = 1; };
  // Führt eine Aktion aus. p: Wesen-Id oder {x,y}. o.grad: Zauberplatz.
  function tue(Z, id, p, o) {
    o = o || {}; const K = Z.K, h = Z.h, w = Held(Z), e = w.eco, S = K.schlange; Z.ev = []; const a = aktionen(Z).find(x => x.id === id); if (!a) return 'Das geht gerade nicht.'; if (a.grund) return a.grund + '.';
    const z = typeof p === 'string' ? K.w[p] : null; if (a.ziel === 'feind' || a.ziel === 'freund') { if (!z) return 'Wähle ein Ziel.'; if (!ziele(Z, a).some(q => q.id === z.id)) return `${z.held ? 'Du bist' : z.n + ' ist'} außer Reichweite oder verdeckt.`; }
    const sprint = () => { e.w += tempo(Z, w); }, heim = () => { const vor = getarnt(Z); const r = R.probe(h, { fert: 'heimlichkeit', sg: 15, vorteil: vor }); if (alle(Z).some(q => gegner(q, w) && lebt(q) && abst(q, w) <= 1)) { sag(Z, 'Direkt neben einem Gegner kannst du dich nicht verstecken.', 'fehl'); return; } if (r.ok) { gib(Z, w, { z: 'versteckt' }); sag(Z, `Du verschwindest aus dem Blick (${r.summe} gegen SG 15).`, 'gut'); } else sag(Z, `Du wirst entdeckt (${r.summe} gegen SG 15).`, 'fehl'); };
    const [art, i] = id.split(':');
    switch (art) {
      case 'ang': { if (e.ang > 0) e.ang--; else if (e.a > 0) { e.a--; e.ang = anzahlAngriffe(Z) - 1; } else e.hast = 0; if (a.a.l) e.leicht = 1; auren(Z); if (a.a.fern && !kannTreffen(Z, w, z, { ...a.a, fern: null }) && R.kat(R.finde(h, a.a.i)).wurf) { S.push({ t: 'ang', von: 'held', ziel: z.id, a: a.a }); const x = R.finde(h, a.a.i); if (!K.geworfen) K.geworfen = {}; K.geworfen[x.n] = (K.geworfen[x.n] || 0) + 1; R.nimmDing(h, x.n, 1); } else S.push({ t: 'ang', von: 'held', ziel: z.id, a: a.a }); break; }
      case 'neben': e.neben = 1; if (a.k === 'f') e.kerbe = 1; else e.b = 0; S.push({ t: 'ang', von: 'held', ziel: z.id, a: a.a }); break;
      case 'bonusschlag': e.b = 0; S.push({ t: 'ang', von: 'held', ziel: z.id, a: a.a }); break;
      case 'hagel': e.b = 0; R.nimm(h, 'fokus'); for (let q = 0; q < 2; q++) S.push({ t: 'ang', von: 'held', ziel: z.id, a: { ...a.a, hagel: 1 }, neu: 1 }); break;
      case 'geduld': e.b = 0; R.nimm(h, 'fokus'); w.geloest = 1; gib(Z, w, { z: 'ausweichen', bis: { an: 'held', wann: 'anfang', n: 1 } }); sag(Z, 'Geduldige Verteidigung: Du weichst aus.'); break;
      case 'wind': e.b = 0; R.nimm(h, 'fokus'); w.geloest = 1; sprint(); sag(Z, 'Schritt des Windes: schneller und frei.'); break;
      case 'rausch': e.b = 0; R.nimm(h, 'rausch'); gib(Z, w, { z: 'rausch' }); endeKonz(Z, w); sag(Z, 'Kampfrausch!', 'gut'); break;
      case 'ruecksicht': gib(Z, w, { z: 'ruecksichtslos', bis: { an: 'held', wann: 'anfang', n: 1 } }); sag(Z, 'Du lässt jede Deckung fallen.'); break;
      case 'schnaufen': { e.b = 0; R.nimm(h, 'schnaufen'); const n = heile(Z, w, wn(10) + h.stufe); sag(Z, `Durchschnaufen: ${n} TP zurück.`, 'gut'); break; }
      case 'tatendrang': R.nimm(h, 'tatendrang'); e.a++; sag(Z, 'Tatendrang: eine weitere Aktion.', 'gut'); break;
      case 'inspiration': e.b = 0; R.nimm(h, 'inspiration'); gib(Z, w, { z: 'inspiriert', w: R.inspW(h) }); sag(Z, 'Ein Reim auf den eigenen Mut: Inspiration.', 'gut'); break;
      case 'handauflegen': { e.b = 0; const n = Math.min(R.frei(h, 'handauflegen'), z.mtp - z.tp); if (!n) { if (hatZ(z, 'vergiftet')) { nimmZ(z, 'vergiftet'); R.nimm(h, 'handauflegen', Math.min(5, R.frei(h, 'handauflegen'))); } } else { R.nimm(h, 'handauflegen', n); heile(Z, z, n); } sag(Z, `Handauflegen heilt ${z.held ? 'dich' : z.n} um ${n} TP.`, 'gut'); break; }
      case 'heiligewaffe': R.nimm(h, 'heiligewaffe'); gib(Z, w, { z: 'heiligewaffe' }); sag(Z, 'Deine Waffe strahlt.', 'gut'); break;
      case 'funke': case 'funkeheil': { e.a--; R.nimm(h, 'funke'); const n = Math.max(1, wirf((h.stufe >= 7 ? 2 : 1) + 'd8').summe + R.mod(h, 'wei')); if (art === 'funkeheil') sag(Z, `Göttlicher Funke heilt ${z.held ? 'dich' : z.n} um ${heile(Z, z, n)} TP.`, 'gut'); else { const r = rettung(Z, z, 'kon', R.zsg(h)); sag(Z, `Göttlicher Funke: ${z.n} nimmt ${schade(Z, z, r.ok ? Math.floor(n / 2) : n, 'gleissend')} Schaden.`, 'gut'); } break; }
      case 'vertreiben': e.a--; R.nimm(h, 'funke'); for (const q of alle(Z)) if (q.typ === 'Untoter' && lebt(q) && gegner(q, w) && abst(q, w) <= 6) { if (R.hat(h, 'verbrennen')) sag(Z, `${q.n} brennt: ${schade(Z, q, wirf(Math.max(1, R.mod(h, 'wei')) + 'd8').summe, 'gleissend')} Schaden.`, 'gut'); if (lebt(q)) rettungGegen(Z, w, q, 'wei', R.zsg(h), { z: 'vertrieben', weckt: 1 }); } break;
      case 'tier': e.b = 0; R.nimm(h, 'tiergestalt'); endeForm(w); w.form = D.tier[i].m; w.ttp = Math.max(w.ttp, h.stufe); gib(Z, w, { z: 'tiergestalt' }); e.w = Math.max(e.w, tempo(Z, w)); sag(Z, `Du wirst zum Tier: ${KB.monster[w.form].n}.`, 'gut'); break;
      case 'rueckgestalt': e.b = 0; endeForm(w); sag(Z, 'Du nimmst deine Gestalt wieder an.'); break;
      case 'landhilfe': { e.a--; R.nimm(h, 'tiergestalt'); const f = flaeche(Z, w, a.fl, p); zeig(Z, { e: 'flaeche', z: f, t: 'nekrotisch' }); for (const q of alle(Z)) if (lebt(q) && gegner(q, w) && inFlaeche(f, q)) { const r = rettung(Z, q, 'kon', R.zsg(h), { magie: 1 }), n = wirf('2d6').summe; sag(Z, `Hilfe des Landes: ${q.n} nimmt ${schade(Z, q, r.ok ? Math.floor(n / 2) : n, 'nekrotisch')} Schaden.`, 'gut'); } sag(Z, `Du heilst ${heile(Z, w, wirf('2d6').summe)} TP.`, 'gut'); break; }
      case 'bspurt': e.b = 0; sprint(); sag(Z, 'Du sprintest.'); break; case 'bloesen': e.b = 0; w.geloest = 1; sag(Z, 'Du löst dich aus dem Nahkampf.'); break; case 'bverstecken': e.b = 0; heim(); break;
      case 'zielen': e.b = 0; gib(Z, w, { z: 'zielen' }); e.w = 0; sag(Z, 'Du hältst den Atem an und zielst.'); break;
      case 'angeboren': e.b = 0; R.nimm(h, 'angeboren'); gib(Z, w, { z: 'angeboren', bis: { an: 'held', wann: 'ende', n: 11 } }); sag(Z, 'Deine angeborene Magie lodert auf.', 'gut'); break;
      case 'odem': { if (e.ang > 0) e.ang--; else { e.a--; e.ang = anzahlAngriffe(Z) - 1; } R.nimm(h, 'odem'); const t = D.voelker.drachenbluetig.ahnen[h.ahne], f = flaeche(Z, w, a.fl, p), n = wirf((h.stufe >= 5 ? 2 : 1) + 'd10').summe; zeig(Z, { e: 'flaeche', z: f, t }); for (const q of alle(Z)) if (lebt(q) && gegner(q, w) && inFlaeche(f, q)) { const r = rettung(Z, q, 'ges', 8 + R.ueb(h) + R.mod(h, 'kon')); sag(Z, `Odem: ${q.n} nimmt ${schade(Z, q, r.ok ? Math.floor(n / 2) : n, t)} Schaden.`, 'gut'); } break; }
      case 'adrenalin': e.b = 0; R.nimm(h, 'adrenalin'); sprint(); w.ttp = Math.max(w.ttp, R.ueb(h)); sag(Z, 'Adrenalinschub!'); break;
      case 'trank': { e.b = 0; const x = R.finde(h, i), q = R.kat(x); const n = heile(Z, w, wirf(q.heil).summe); R.nimmDing(h, x.n, 1); sag(Z, `${x.n}: ${n} TP zurück.`, 'gut'); break; }
      case 'wurf': { verbrauche(w, a.k); const x = R.finde(h, i), q = R.kat(x); R.nimmDing(h, x.n, 1); const r = rettung(Z, z, 'ges', 8 + R.ueb(h) + R.mod(h, 'ges')); if (r.ok || (q.heilig && !['Untoter', 'Unhold'].includes(z.typ))) sag(Z, `${x.n} zerschellt neben ${z.n}.`, 'fehl'); else { sag(Z, `${x.n} trifft ${z.n}: ${schade(Z, z, wirf(q.w).summe, q.t)} Schaden.`, 'gut'); if (q.brennt && lebt(z)) gib(Z, z, { z: 'brennt', w: '1d4', rettAnfang: 'ges', sg: 10 }); } break; }
      case 'geisterwaffe': { e.b = 0; const g = hatZ(w, 'geisterwaffe'); angriff(Z, w, z, { n: 'Geisterwaffe', w: g.w, t: 'energie', tb: R.zab(h), fern: [40, 40], zauber: 1, attr: 'z' }); break; }
      case 'wieder': { verbrauche(w, a.k); const k = w.konz, s = D.zauber[k.z]; if (s.art === 'angriff') angriff(Z, w, z, zauberAngriff(Z, k.z, k.g)); else wirke(Z, k.z, k.g, p, { wieder: 1 }); break; }
      case 'zone': { verbrauche(w, a.k); const q = K.zonen.find(y => y.von === 'held' && y.lenkbar); q.z = flaeche(Z, w, q.fl, p); zeig(Z, { e: 'flaeche', z: q.z, t: q.t }); for (const y of alle(Z)) if (lebt(y) && inFlaeche(q.z, y)) zoneWirkt(Z, q, y); break; }
      case 'aufstehen': e.w -= Math.floor(tempo(Z, w) / 2); nimmZ(w, 'liegend'); sag(Z, 'Du stehst auf.'); break;
      case 'befreien': { e.a--; const f = w.zust.find(x => x.probe && x.sg), k = R.fertBonus(h, 'athletik') >= R.fertBonus(h, 'akrobatik') ? 'athletik' : 'akrobatik', r = R.probe(h, { fert: k, sg: f.sg, vorteil: h.volk === 'goliath' ? 1 : 0 }); if (r.ok) { w.zust = w.zust.filter(x => x !== f && x.von_id !== f.von_id); e.w = tempo(Z, w); } sag(Z, `${D.fert[k][0]} ${r.summe} gegen SG ${f.sg}: ${r.ok ? 'Du kommst frei.' : 'Du steckst fest.'}`, r.ok ? 'gut' : 'fehl'); break; }
      case 'spurt': verbrauche(w, 'a'); sprint(); sag(Z, 'Du sprintest.'); break; case 'loesen': verbrauche(w, 'a'); w.geloest = 1; sag(Z, 'Du löst dich aus dem Nahkampf.'); break; case 'verstecken': verbrauche(w, 'a'); heim(); break;
      case 'ausweichen': e.a--; gib(Z, w, { z: 'ausweichen', bis: { an: 'held', wann: 'anfang', n: 1 } }); sag(Z, 'Du konzentrierst dich ganz aufs Ausweichen.'); break;
      case 'flucht': { e.a--; const n = alle(Z).filter(q => q.seite === 'feind' && lebt(q)), dicht = n.filter(q => abst(q, w) <= 1 && !ks(q)).length, sg = 10 + 2 * dicht, k = R.fertBonus(h, 'athletik') >= R.fertBonus(h, 'akrobatik') ? 'athletik' : 'akrobatik', r = R.probe(h, { fert: k, sg, vorteil: tempo(Z, w) > Math.max(...n.map(q => q.tempo)) || w.geloest ? 1 : 0 }); sag(Z, `Flucht, ${D.fert[k][0]} ${r.summe} gegen SG ${sg}: ${r.ok ? 'Du entkommst.' : 'Sie schneiden dir den Weg ab.'}`, r.ok ? 'gut' : 'schlimm'); if (r.ok) K.ende = 'flucht'; break; }
      case 'z': { const s = D.zauber[i]; let g = s.g ? (o.grad || R.platzFuer(h, s.g)) : 0; const gratis = a.gratis && (o.grad === 0 || o.grad == null); if (s.g && !gratis && !(R.plaetzeFrei(h)[g - 1] > 0 && g >= s.g)) g = R.platzFuer(h, s.g); if (s.z === 'B') e.b = 0; else if (e.a > 0) e.a--; else { e.b = 0; R.nimm(h, 'punkte', 2); sag(Z, 'Beschleunigter Zauber: 2 Zauberpunkte.'); } if (s.g) { if (gratis) { if (i === 'markieren') R.nimm(h, 'erzfeind'); g = s.g; } else { R.nimmPlatz(h, g); e.platz = 1; } } wirke(Z, i, g, p, {}); break; }
      default: return 'Das kenne ich nicht.';
    }
    if (!K.ende) pruefeEnde(Z); return '';
  }
  const getarnt = Z => (alle(Z).some(o => gegner(o, Held(Z)) && lebt(o) && sicht(Z, o, Held(Z)).frei && !sicht(Z, o, Held(Z)).deckung) ? -1 : 0);
  const endeForm = w => { if (w.form) { w.form = null; nimmZ(w, 'tiergestalt'); } };

  /* ---------- Zauberwirkung ---------- */
  function wirke(Z, z, g, p, o) {
    const K = Z.K, h = Z.h, w = Held(Z), s = D.zauber[z], ziel = typeof p === 'string' ? K.w[p] : null, sg = R.zsg(h) + (hatZ(w, 'angeboren') ? 1 : 0), mehr = Math.max(0, g - s.g);
    const wu = s.g === 0 ? (h.stufe >= 5 && s.w ? s.w.replace(/^1d/, '2d') : s.w) : s.w && KB.mischen(s.w, ...Array(s.plus ? mehr : 0).fill(s.plus));
    if (!o.wieder) { sag(Z, `Du wirkst ${s.n}${s.g ? ` (Grad ${g})` : ''}.`); if (s.konz) { endeKonz(Z, w); w.konz = { z, n: s.n, g, wieder: s.wieder }; } const u = hatZ(w, 'unsichtbar'); if (u && u.bricht && s.art !== 'buff') nimmZ(w, 'unsichtbar'); }
    const K1 = s.konz ? 'held' : undefined; let zu = 0; if (s.t === 'feuer' && R.hat(h, 'affinitaet')) zu += R.mod(h, 'cha'); if (s.g && R.hat(h, 'hervorrufung')) zu += R.mod(h, 'int'); if (!s.g && R.hat(h, 'zorn')) zu += R.mod(h, 'wei'); zu = Math.max(0, zu);
    if (s.art === 'angriff') { const a = zauberAngriff(Z, z, g); if (s.wahlT) a.t = s.wahlT.slice().sort((x, y) => ((ziel.schw || []).includes(y) - (ziel.schw || []).includes(x)) * 4 + ((ziel.imm || []).concat(ziel.res || []).includes(x) - (ziel.imm || []).concat(ziel.res || []).includes(y)))[0]; const n = z === 'schaurig' ? (h.stufe >= 5 ? 2 : 1) : s.strahlen ? s.strahlen + mehr * (s.strahlplus || 0) : 1; for (let i = 0; i < n; i++) K.schlange.push({ t: 'ang', von: 'held', ziel: ziel.id, a, neu: 1 }); return; }
    if (s.art === 'geschosse') { const n = s.n1 + mehr; let q = ziel; zeig(Z, { e: 'angriff', von: 'held', ziel: ziel.id, fern: 1 }); for (let i = 0; i < n; i++) { if (!lebt(q)) q = naechstes(Z, w); if (!q || !sicht(Z, w, q).frei) break; sag(Z, `Ein Geschoss trifft ${q.n}: ${schade(Z, q, wirf(s.w).summe + (i ? 0 : zu), s.t)} Schaden.`, 'gut'); } return; }
    if (s.art === 'heil') { const l = s.ziele ? alle(Z).filter(q => !gegner(q, w) && !q.weg && (q.tp > 0 || q.held)) : [ziel]; for (const q of l) { const n = heile(Z, q, Math.max(1, wirf(wu).summe + R.zmod(h) + (R.hat(h, 'leben') ? 2 + g : 0))); sag(Z, `${q.held ? 'Du erhältst' : q.n + ' erhält'} ${n} TP zurück.`, 'gut'); } return; }
    if (s.art === 'buff') { const l = s.ziele ? alle(Z).filter(q => !gegner(q, w) && lebt(q)).slice(0, s.ziele + mehr) : [ziel || w]; for (const q of l) { gib(Z, q, { ...s.buff, von_id: 'held', konz: K1 }); if (q.held && s.buff.tag) h.effekte = h.effekte.filter(x => x.z !== s.buff.z).concat({ ...s.buff }); } if (z === 'hast') w.eco.hast = 1; if (z === 'fliegen' || z === 'hast') w.eco.w = Math.max(w.eco.w, tempo(Z, w)); if (z === 'heldenmut') l[0].ttp = Math.max(l[0].ttp, R.zmod(h)); return; }
    if (s.art === 'marke') { gib(Z, ziel, { ...s.zust, von_id: 'held', konz: 'held' }); return; }
    if (s.art === 'teleport') { if (p && passt(Z, w, p.x, p.y, false) && Math.max(Math.abs(p.x - w.x), Math.abs(p.y - w.y)) <= s.rw && (z !== 'nebelschritt' || sichtlinie(K, w.x, w.y, p.x, p.y).frei)) { w.x = p.x; w.y = p.y; zeig(Z, { e: 'bew', id: 'held', sprung: 1 }); w.zust = w.zust.filter(x => !(x.z === 'gepackt' || x.gegriffen)); } else sag(Z, 'Der Zauber findet dort keinen Platz.', 'fehl'); return; }
    if (s.art === 'geisterwaffe') { gib(Z, w, { z: 'geisterwaffe', konz: 'held', w: KB.mischen(wu, String(R.zmod(h))) }); angriff(Z, w, ziel, { n: 'Geisterwaffe', w: KB.mischen(wu, String(R.zmod(h))), t: 'energie', tb: R.zab(h), fern: [40, 40], zauber: 1, attr: 'z' }); return; }
    if (s.art === 'auto') { sag(Z, `${s.n}: ${ziel.n} nimmt ${schade(Z, ziel, wirf(wu).summe, s.t)} Schaden.`, 'gut'); if (lebt(ziel) && !rettung(Z, ziel, 'kon', sg, { magie: 1 }).ok) gib(Z, ziel, { z: 'ausgelaugt', bis: { an: 'held', wann: 'anfang', n: 1 } }); return; }
    if (s.art === 'spezial') { if (z === 'genesung') { for (const x of ['vergiftet', 'gelaehmt', 'blind', 'taub']) if (hatZ(w, x)) { nimmZ(w, x); sag(Z, `${D.zust[x][0]} endet.`, 'gut'); break; } } if (z === 'hilfe') for (const q of alle(Z).filter(q => !gegner(q, w) && lebt(q)).slice(0, 3)) { const n = 5 * (1 + mehr); q.mtp += n; q.tp += n; if (q.held) h.tpBonus = n; sag(Z, `${q.held ? 'Du erhältst' : q.n + ' erhält'} ${n} TP und ${n} TP Maximum.`, 'gut'); } if (z === 'magiebannen') { if (ziel.konz) endeKonz(Z, ziel); ziel.zust = ziel.zust.filter(x => !['hast', 'schild', 'unsichtbar', 'segen'].includes(x.z)); } return; }
    if (s.art === 'zone') { const f = s.mit ? null : flaeche(Z, w, s.fl, p); const q = { id: 'zo' + K.runde + K.zonen.length, n: s.n, z: f, r: s.fl.r, fl: s.fl, mit: s.mit, feind: s.feind, von: 'held', konz: s.konz, w: s.w ? KB.mischen(wu, zu ? String(zu) : '') : null, t: s.t, rett: s.rett, sg, halb: s.halb, zust: s.zust, schwer: s.schwer, jeFeld: s.jeFeld, lenkbar: z === 'mondstrahl' ? 'a' : s.rammen ? 'b' : null }; K.zonen.push(q); zeig(Z, { e: 'flaeche', z: f || zoneZellen(Z, q), t: s.t || 'gift' }); if (!s.jeFeld) for (const y of alle(Z)) if (lebt(y) && inFlaeche(zoneZellen(Z, q), y)) zoneWirkt(Z, q, y); return; }
    if (s.art === 'rett') {
      const f = s.fl ? flaeche(Z, w, s.fl, p) : null; let l; if (f) { zeig(Z, { e: 'flaeche', z: f, t: s.t || 'psychisch' }); l = alle(Z).filter(q => lebt(q) && !q.held && inFlaeche(f, q) && (gegner(q, w) || !(s.feind || R.hat(h, 'formen')))); if (s.zone) K.zonen.push({ id: 'zo' + K.runde + K.zonen.length, n: s.n, z: f, von: 'held', konz: s.konz, schwer: 1, sg, fl: s.fl, leer: 1, jeFeld: null, t: 'gift' }); } else l = s.ziele ? [ziel].concat(alle(Z).filter(q => q !== ziel && lebt(q) && gegner(q, w) && abst(q, w) <= s.rw).slice(0, s.ziele - 1 + mehr)) : [ziel];
      const n = s.w ? wirf(wu).summe + zu : 0, n2 = s.w2 ? wirf(KB.mischen(s.w2)).summe : 0;
      for (const q of l) {
        const vor = z === 'bezaubern' ? 1 : 0, r = rettung(Z, q, s.rett, sg, { magie: 1, z: s.zust && s.zust.z, vorteil: vor }), ok = r.ok; let ges = 0;
        if (s.w) { const f1 = ok ? (s.halb || (s.g === 0 && R.hat(h, 'potent')) ? 0.5 : 0) : 1; ges = schade(Z, q, n * f1, s.t); if (n2 && lebt(q)) ges += schade(Z, q, n2 * f1, s.t2); sag(Z, `${q.n}: Rettungswurf ${r.summe} gegen SG ${sg}, ${ges} Schaden.`, ges ? 'gut' : 'fehl'); }
        if (!lebt(q) || ok) { if (!s.w) sag(Z, `${q.n} widersteht (${r.summe} gegen SG ${sg}).`, 'fehl'); continue; }
        if (s.zust) { const x = { ...s.zust, von_id: 'held', sg, rett: s.rett, konz: K1 }; if (s.zust.kurz) x.bis = { an: q.id, wann: 'ende', n: 1 }; if (gib(Z, q, x)) { sag(Z, `${q.n}: ${s.zust.schlaf ? 'schläfrig' : D.zust[s.zust.z][0].toLowerCase()}.`, 'gut'); if (s.zust.liegt) gib(Z, q, { z: 'liegend' }); } } if (s.zust2) gib(Z, q, { z: s.zust2.z, bis: { an: q.id, wann: 'ende', n: 1 } });
        if (s.stoss) stosse(Z, w, q, s.stoss); if (s.flucht && q.eco.r) { q.eco.r = 0; const v = wege(Z, q, tempo(Z, q)), b = v.frei.map(y => ({ ...y, d: abst({ ...y, g: q.g }, w) })).sort((a, b) => b.d - a.d)[0]; if (b) { q.x = b.x; q.y = b.y; zeig(Z, { e: 'bew', id: q.id }); } }
      }
      // Ein Bann ohne Betroffene hält nicht
      if (s.konz && s.zust && !s.zone && !s.wieder && !alle(Z).some(q => q.zust.some(x => x.konz === 'held')) && w.konz && w.konz.z === z) w.konz = null;
    }
  }
  // Freie Idee im Kampf. s kommt geprüft von der Spielleitung.
  function stunt(Z, s) {
    const w = Held(Z), e = w.eco, k = s.k === 'bonus' ? 'b' : s.k === 'frei' ? 'f' : 'a'; Z.ev = []; if (k === 'a' && !e.a) return 'Deine Aktion ist verbraucht.'; if (k === 'b' && !e.b) return 'Deine Bonusaktion ist verbraucht.'; if (k === 'a') e.a--; else if (k === 'b') e.b = 0;
    const p = s.probe || { fert: 'athletik', attr: 'sta', sg: 13, vorteil: 0 }, r = R.probe(Z.h, p), l = s.alle ? alle(Z).filter(o => gegner(o, w) && lebt(o)).slice(0, 4) : [Z.K.w[s.ziel]].filter(o => o && lebt(o)); sag(Z, `${p.fert ? D.fert[p.fert][0] : D.attr[p.attr]} ${r.summe} gegen SG ${p.sg}: ${r.ok ? 'gelungen.' : 'misslungen.'} ${r.ok ? s.ja : s.nein}`, r.ok ? 'gut' : 'fehl');
    if (r.ok) for (const o of l) { if (s.w) sag(Z, `${o.n} nimmt ${schade(Z, o, wirf(s.w).summe, s.t)} Schaden.`, 'gut'); if (!lebt(o)) continue; if (s.z) gib(Z, o, { z: s.z, von_id: 'held', sg: R.zsg(Z.h) || 13, probe: s.z === 'gepackt' || s.z === 'festgesetzt' ? 1 : 0, bis: s.z === 'liegend' ? undefined : { an: o.id, wann: 'ende', n: 1 } }); if (s.stoss) stosse(Z, w, o, s.stoss); }
    pruefeEnde(Z); return '';
  }
  function bewege(Z, x, y) { const w = Held(Z), v = wege(Z, w, w.eco.w), k = v.kosten(x, y); if (k == null || !v.frei.some(f => f.x === x && f.y === y)) return 'Dorthin reicht deine Bewegung nicht.'; if (hatZ(w, 'liegend')) return 'Steh erst auf.'; w.eco.bewegt = 1; for (const [a, b] of v.pfad(x, y)) Z.K.schlange.push({ t: 'geh', id: 'held', x: a, y: b }); return ''; }
  const beendeZug = Z => { if (amZug(Z).held && !Z.K.frage) Z.K.schlange.push({ t: 'ende' }); };

  /* ---------- Aufbau und Abschluss ---------- */
  // Die Budgets der Regeln rechnen mit einer Gruppe. Wer allein kämpft, bekommt weniger ab.
  const SOLO = 0.7;
  // Passt die Bedrohung an Stufe und Begleitung an. liste: [{art, n, anzahl}]
  function begegnung(h, liste, freunde, schwere) {
    const b = D.budget[klemm(h.stufe, 1, 10)], kopf = SOLO + 0.7 * (freunde || 0), grenze = b[klemm(schwere == null ? 1 : schwere, 0, 2)] * kopf * 1.05; const aus = []; let ep = 0;
    const flach = []; for (const g of liste) if (KB.monster[g.art]) for (let i = 0; i < klemm(g.anzahl || 1, 1, 8); i++) flach.push(g);
    for (const g of flach) { const m = KB.monster[g.art]; if (aus.length && (ep + m.ep > grenze || aus.length >= 6)) continue; if (!aus.length && m.ep > Math.max(b[2] * kopf * 1.05, 50)) { const e = ersatz(g.art, b[2] * kopf); aus.push({ art: e, n: g.n && KB.monster[e].n !== KB.monster[g.art].n ? g.n : null }); ep += KB.monster[e].ep; continue; } aus.push({ art: g.art, n: g.n }); ep += m.ep; }
    return aus;
  }
  function ersatz(art, max) { const m = KB.monster[art]; let b = null; for (const k in KB.monster) { const q = KB.monster[k]; if (q.ep <= max && (q.typ === m.typ || q.wo.some(x => m.wo.includes(x))) && (!b || (q.typ === m.typ) - (KB.monster[b].typ === m.typ) > 0 || ((q.typ === m.typ) === (KB.monster[b].typ === m.typ) && q.ep > KB.monster[b].ep))) b = k; } return b || 'goblin-minion'; }
  // raum: {b,h,z}. start: Feld des Helden. freunde: [{art,n,tp}]
  function neu(h, raum, gegnerListe, o) {
    o = o || {}; const K = { raum: { b: raum.b, h: raum.h, z: raum.z }, w: {}, reihe: [], am: -1, runde: 0, log: [], schlange: [], frage: null, zonen: [], ende: null, lage: o.lage || 'normal' }, Z = { K, h };
    const held = ausHeld(h), s = o.start || { x: Math.floor(raum.b / 2), y: raum.h - 2 }; K.w.held = held; setze(Z, held, s.x, s.y, 0);
    (o.freunde || []).slice(0, 2).forEach((f, i) => { const w = ausMonster(f.art, 'f' + i, { seite: 'freund', n: f.n, kurz: f.n[0] }); w.fig = f.id; if (f.tp != null) w.tp = klemm(f.tp, 1, w.mtp); K.w[w.id] = w; setze(Z, w, s.x + (i ? -1 : 1), s.y, 0); });
    const zahl = {}, viele = {}; for (const g of gegnerListe) { const n = g.n || KB.monster[g.art].n; viele[n] = (viele[n] || 0) + 1; }
    const fern = o.lage === 'hinterhalt' ? 3 : 6, winkel = Math.atan2(raum.h / 2 - s.y, raum.b / 2 - s.x) || -Math.PI / 2;
    gegnerListe.forEach((g, i) => { const n = g.n || KB.monster[g.art].n; zahl[n] = (zahl[n] || 0) + 1; const w = ausMonster(g.art, 'g' + i, { n: viele[n] > 1 ? n + ' ' + zahl[n] : n, kurz: n[0].toUpperCase() + (viele[n] > 1 ? zahl[n] : '') }); K.w[w.id] = w; const a = winkel + (i - (gegnerListe.length - 1) / 2) * 0.45; setze(Z, w, Math.round(s.x + Math.cos(a) * fern), Math.round(s.y + Math.sin(a) * fern), 2); });
    beginne(Z); return K;
  }
  function setze(Z, w, x, y, mind) { let b = null, bd = 1e9; const K = Z.K, h = K.w.held; for (let j = 0; j < K.raum.h; j++) for (let i = 0; i < K.raum.b; i++) if (passt(Z, w, i, j, false) && !(w.held ? false : mind && abst({ x: i, y: j, g: w.g }, h) < mind)) { const d = Math.hypot(i - x, j - y); if (d < bd) { bd = d; b = [i, j]; } } if (b) { w.x = b[0]; w.y = b[1]; } else if (mind) setze(Z, w, x, y, 0); }
  // Überträgt das Ergebnis auf den Bogen und liefert die Bilanz.
  function abschluss(Z) {
    const K = Z.K, h = Z.h, w = Held(Z); h.tp = klemm(w.tp, 0, R.mtp(h)); h.ttp = 0; h.effekte = (h.effekte || []).filter(e => e.tag); for (const n in K.geworfen || {}) R.gibDing(h, { n, z: K.geworfen[n] });
    const tot = alle(Z).filter(q => q.seite === 'feind' && (q.tp <= 0 || q.weg)), ep = K.ende === 'sieg' || K.ende === 'gefallen' ? tot.reduce((s, q) => s + q.ep, 0) : tot.reduce((s, q) => s + q.ep, 0); let gold = 0; if (K.ende === 'sieg') for (const q of tot) if (['Humanoider', 'Feenwesen', 'Riese', 'Unhold', 'Drache'].includes(q.typ)) gold += q.cr >= 5 ? wirf('2d8').summe * 10 : q.cr >= 0.5 ? wirf('3d6').summe : wirf('1d6').summe;
    h.ep += ep; h.gold += gold; return { ende: K.ende, ep, gold, runden: K.runde, gegner: tot.map(q => q.n), ergeben: K.ergeben || [], freunde: alle(Z).filter(q => q.fig).map(q => ({ id: q.fig, tp: q.tp })) };
  }

  /* ---------- Selbstspieler für Tests und die Auswahl „automatisch“ ---------- */
  function auto(Z) {
    const K = Z.K, h = Z.h, w = Held(Z), l = aktionen(Z).filter(a => !a.grund), hat = id => l.find(a => a.id === id), z = naechstes(Z, w); if (!z) return beendeZug(Z);
    if (hat('aufstehen')) return tue(Z, 'aufstehen'); const wenig = w.tp < w.mtp * 0.4;
    if (wenig) for (const id of ['schnaufen', 'handauflegen', 'z:heilwort', ...l.filter(a => /^trank/.test(a.id)).map(a => a.id), 'z:wundenheilen']) if (hat(id)) return tue(Z, id, 'held');
    for (const id of ['rausch', 'ruecksicht', 'angeboren', 'heiligewaffe', 'tatendrang']) if (hat(id)) return tue(Z, id);
    const feinde = alle(Z).filter(o => gegner(o, w) && lebt(o)); if (!w.konz) for (const id of ['z:geisterwaechter', 'z:tiere', 'z:hypno', 'z:waffeglaube', 'z:mondstrahl', 'z:markieren', 'z:verhexen', 'z:schlaf', 'z:feenfeuer', 'z:segnen']) { const a = hat(id); if (a && z.tp > 6) { if (a.ziel === 'punkt') { if (abst(w, z) <= a.rw && sicht(Z, w, z).frei) return tue(Z, id, { x: z.x, y: z.y }); } else if (a.ziel === 'feind') { const q = ziele(Z, a); if (q.length) return tue(Z, id, q[0].id); } else return tue(Z, id, 'held'); } }
    if (hat('tier:schwarzbaer') && !w.form && h.stufe < 6) return tue(Z, 'tier:schwarzbaer'); if (hat('tier:wolf') && !w.form && !w.konz && h.stufe < 4) return tue(Z, 'tier:wolf');
    // Fernkämpfer halten Abstand, Nahkämpfer gehen heran
    const an = l.filter(a => a.ziel === 'feind' && a.a && (a.k === 'a' || a.k === 'f')).concat(l.filter(a => ['z:geschoss', 'z:heiligeflamme', 'z:spott', 'z:fluestern', 'z:wundenschlagen', 'z:personhalten', 'funke'].includes(a.id)));
    const fl = l.filter(a => a.gr === 'zauber' && a.fl && a.ziel === 'punkt' && D.zauber[a.id.slice(2)] && D.zauber[a.id.slice(2)].w && a.k === 'a'); let best = null, bw = 0;
    for (const a of fl) { const s = D.zauber[a.id.slice(2)]; for (const f of feinde) { if (abst(w, f) > Math.max(a.rw, a.fl.r)) continue; const c = flaeche(Z, w, a.fl, { x: f.x, y: f.y }); if (inFlaeche(c, w) && a.fl.f === 'kugel') continue; const n = feinde.filter(o => inFlaeche(c, o)).length, wert = n * KB.schnitt(s.w) * 0.75; if (wert > bw && (n > 1 || z.tp > 12)) { bw = wert; best = () => tue(Z, a.id, { x: f.x, y: f.y }); } } }
    for (const a of an) for (const q of ziele(Z, a)) { const s = a.a || {}, id = a.id.slice(2), mult = id === 'geschoss' ? 3 : id === 'sengstrahl' ? 3 : id === 'schaurig' && h.stufe >= 5 ? 2 : /^ang/.test(a.id) ? anzahlAngriffe(Z) : 1; const sw = s.w || (D.zauber[id] && D.zauber[id].w) || '1d8'; let wert = KB.schnitt(sw) * mult * (q.c == null ? (id === 'geschoss' ? 1 : 0.6) : q.c / 100); if (a.g && R.plaetzeFrei(h).reduce((x, y) => x + y, 0) <= 1 && z.tp < 8) wert *= 0.6; if (R.hat(h, 'hinterhalt') && s.f) wert += 2; if (K.w[q.id].tp < 8) wert *= 1.15; if (((K.w[q.id].imm || []).includes(s.t || (D.zauber[id] || {}).t))) wert = 0; else if ((K.w[q.id].res || []).includes(s.t || (D.zauber[id] || {}).t)) wert *= 0.5; if (wert > bw) { bw = wert; best = () => tue(Z, a.id, q.id); } }
    const nahHeld = ['barbar', 'kaempfer', 'paladin', 'moench', 'schurke', 'kleriker'].includes(h.klasse) || w.form, d = abst(w, z);
    if (w.eco.a > 0 || w.eco.ang > 0) {
      if (nahHeld && d > 1 && w.eco.w > 0 && !w.eco.versucht) { w.eco.versucht = 1; const v = wege(Z, w, w.eco.w), f = v.frei.filter(q => abst({ ...q, g: 1 }, z) <= 1).sort((a, b) => a.c - b.c)[0]; if (f) return bewege(Z, f.x, f.y); if (!best) { const n = v.frei.map(q => ({ ...q, d: abst({ ...q, g: 1 }, z) })).sort((a, b) => a.d - b.d || a.c - b.c)[0]; if (n && n.d < d) return bewege(Z, n.x, n.y); } }
      if (best) return best(); if (!nahHeld && w.eco.w > 0 && !w.eco.versucht) { w.eco.versucht = 1; const v = wege(Z, w, w.eco.w), n = v.frei.map(q => ({ ...q, d: abst({ ...q, g: 1 }, z), s: sichtlinie(K, q.x, q.y, z.x, z.y).frei })).filter(q => q.s).sort((a, b) => a.d - b.d)[0]; if (n) return bewege(Z, n.x, n.y); }
      if (hat('befreien')) return tue(Z, 'befreien'); if (hat('ausweichen')) return tue(Z, 'ausweichen');
    }
    for (const id of ['neben', 'hagel', 'bonusschlag', 'geisterwaffe']) { const a = hat(id), q = a && ziele(Z, a); if (q && q.length) return tue(Z, id, q[0].id); }
    beendeZug(Z);
  }
  Object.assign(C, { neu, schritt, antwort, autoAntwort, aktionen, ziele, tue, bewege, beendeZug, wege, flaeche, zoneZellen, abst, sicht, amZug, hatZ, ks, lebt, gegner, alle, rk, tempo, stunt, abschluss, begegnung, auto, trefferchance, schade, heile, gib, sag, rettung, pruefeEnde, endeKonz, inFlaeche, belegt, zelle, vorteil });
})(globalThis);
