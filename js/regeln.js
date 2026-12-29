// Charakterbogen: erschaffen, ausrechnen, Proben, Rast, Aufstieg, Ausrüstung.
(function (G) {
  const KB = G.KB, D = KB.D, R = KB.R = {};
  const { wn, wirf, klemm, rnd } = KB;
  const kl = h => D.klassen[h.klasse];
  const hat = (h, m) => !!kl(h) && kl(h).m.some(x => x.id === m && x.st <= h.stufe);
  const mod = (h, a) => Math.floor((h.attr[a] - 10) / 2);
  const ueb = h => 2 + Math.floor((h.stufe - 1) / 4);
  const eff = (h, z) => (h.effekte || []).find(e => e.z === z);
  const klasseName = h => (h.form === 'w' && kl(h).w) || kl(h).n;
  const volkName = h => { const v = D.voelker[h.volk]; const l = h.linie && v.linien && v.linien[h.linie]; return l && l !== 'Drow' ? l + (h.form === 'w' && /elf$/.test(l) ? 'e' : '') : l || (h.form === 'w' && v.w) || v.n; };

  /* ---------- Werte ---------- */
  function mtp(h) {
    const k = mod(h, 'kon'), t = kl(h).tw; let n = t + k + (h.stufe - 1) * (t / 2 + 1 + k);
    if (h.volk === 'zwerg') n += h.stufe;
    if (hat(h, 'drachenblut')) n += h.stufe;
    return Math.max(h.stufe, n + (h.tpBonus || 0) - (h.tpVerlust || 0));
  }
  const finde = (h, i) => h.ding.find(x => x.i === i);
  const kat = x => (x && x.k && D.ding[x.k]) || x || {};
  const getragen = (h, p) => { const x = finde(h, h.trag[p]); return x ? kat(x) : null; };
  const bonusVon = (h, p) => { const x = finde(h, h.trag[p]); return x && x.b || 0; };
  function rk(h) {
    const g = mod(h, 'ges'), r = getragen(h, 'ruestung'), s = getragen(h, 'neben'); let n;
    if (r) n = r.rk + bonusVon(h, 'ruestung') + (r.kl === 'leicht' ? g : r.kl === 'mittel' ? Math.min(2, g) : 0) + (h.stil === 'verteidigung' ? 1 : 0);
    else {
      n = 10 + g;
      if (h.klasse === 'barbar') n = Math.max(n, 10 + g + mod(h, 'kon'));
      if (h.klasse === 'moench' && !(s && s.art === 'schild')) n = Math.max(n, 10 + g + mod(h, 'wei'));
      if (hat(h, 'drachenblut')) n = Math.max(n, 10 + g + mod(h, 'cha'));
      if (eff(h, 'magierruestung')) n = Math.max(n, 13 + g);
    }
    if (s && s.art === 'schild') n += 2 + bonusVon(h, 'neben');
    return n;
  }
  const tempo = h => {
    let t = D.voelker[h.volk].tempo + (h.linie === 'waldelf' ? 1 : 0); const r = getragen(h, 'ruestung');
    if (hat(h, 'schnell') && !(r && (h.klasse === 'moench' || r.kl === 'schwer'))) t += h.klasse === 'moench' ? (h.stufe >= 10 ? 4 : h.stufe >= 6 ? 3 : 2) : 2;
    if (r && r.sta && h.attr.sta < r.sta) t -= 2;
    return t;
  };
  const fertBonus = (h, f) => { const [, a] = D.fert[f]; const g = h.fert.includes(f), e = h.exp.includes(f); return mod(h, a) + (e ? 2 * ueb(h) : g ? ueb(h) : hat(h, 'alleskoenner') ? Math.floor(ueb(h) / 2) : 0) + (hat(h, 'ordnung') && (f === 'arkane' || f === 'natur') ? Math.max(1, mod(h, 'wei')) : 0); };
  const rettBonus = (h, a) => mod(h, a) + (kl(h).rett.includes(a) ? ueb(h) : 0) + (hat(h, 'aura') ? Math.max(1, mod(h, 'cha')) : 0);
  const zmod = h => kl(h).za ? mod(h, kl(h).za) : 0;
  const zsg = h => 8 + ueb(h) + zmod(h);
  const zab = h => ueb(h) + zmod(h);
  const initiative = h => mod(h, 'ges') + (h.talente.includes('wachsam') ? ueb(h) : 0);
  const passiv = (h, f) => 10 + fertBonus(h, f);

  /* ---------- Zauberplätze und Vorräte ---------- */
  const plaetzeMax = h => (kl(h).slots ? kl(h).slots[h.stufe] : []).slice();
  const plaetzeFrei = h => plaetzeMax(h).map((n, i) => n - (h.plaetze[i] || 0));
  const maxGrad = h => { const p = plaetzeMax(h); return p.length; };
  function platzFuer(h, g) { const f = plaetzeFrei(h); for (let i = g - 1; i < f.length; i++) if (f[i] > 0) return i + 1; return 0; }
  const nimmPlatz = (h, g) => { h.plaetze[g - 1] = (h.plaetze[g - 1] || 0) + 1; };
  const VORRAT = {
    rausch: h => ['Kampfrausch', [0, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4][h.stufe], 'eins'], inspiration: h => ['Bardische Inspiration', Math.max(1, mod(h, 'cha')), hat(h, 'quell') ? 'kurz' : 'lang'],
    tiergestalt: h => ['Tiergestalt', h.stufe >= 6 ? 3 : 2, 'eins'], gerissen: () => ['Magische Gerissenheit', 1, 'lang'], schnaufen: h => ['Durchschnaufen', h.stufe >= 10 ? 4 : h.stufe >= 4 ? 3 : 2, 'eins'],
    tatendrang: () => ['Tatendrang', 1, 'kurz'], unbeugsam: () => ['Unbeugsam', 1, 'lang'], funke: h => ['Göttliche Macht', h.stufe >= 6 ? 3 : 2, 'eins'], erholung: () => ['Arkane Erholung', 1, 'lang'],
    fokus: h => ['Fokuspunkte', h.stufe, 'kurz'], handauflegen: h => ['Handauflegen', 5 * h.stufe, 'lang'], smite: () => ['Freies Niederstrecken', 1, 'lang'], heiligewaffe: () => ['Göttliche Macht', 2, 'eins'],
    erzfeind: h => ['Freies Zeichen des Jägers', h.stufe >= 9 ? 4 : h.stufe >= 5 ? 3 : 2, 'lang'], angeboren: () => ['Angeborene Zauberei', 2, 'lang'], punkte: h => ['Zauberpunkte', h.stufe, 'lang'], zauberpause: () => ['Zauberische Erholung', 1, 'lang']
  };
  function vorraete(h) {
    const v = []; for (const m of kl(h).m) if (m.st <= h.stufe && VORRAT[m.id]) { const [n, max, wie] = VORRAT[m.id](h); v.push({ id: m.id, n, max, wie, frei: Math.max(0, max - (h.res[m.id] || 0)) }); }
    const p = ueb(h);
    if (h.volk === 'ork') v.push({ id: 'adrenalin', n: 'Adrenalinschub', max: p, wie: 'kurz', frei: p - (h.res.adrenalin || 0) }, { id: 'unerbittlich', n: 'Unerbittliche Ausdauer', max: 1, wie: 'lang', frei: 1 - (h.res.unerbittlich || 0) });
    if (h.volk === 'goliath') v.push({ id: 'stein', n: 'Steinausdauer', max: p, wie: 'lang', frei: p - (h.res.stein || 0) });
    if (h.volk === 'drachenbluetig') v.push({ id: 'odem', n: 'Odemangriff', max: p, wie: 'lang', frei: p - (h.res.odem || 0) });
    return v;
  }
  const frei = (h, id) => { const v = vorraete(h).find(x => x.id === id); return v ? v.frei : 0; };
  const nimm = (h, id, n) => { h.res[id] = (h.res[id] || 0) + (n || 1); };
  const inspW = h => (h.stufe >= 10 ? '1d10' : h.stufe >= 5 ? '1d8' : '1d6');
  const rauschBonus = h => (h.stufe >= 9 ? 3 : 2);

  /* ---------- Waffenangriffe ---------- */
  const darfWaffe = (h, w) => !w.krieg || kl(h).krieg || (h.klasse === 'moench' && w.l) || (kl(h).leichtkrieg && (w.f || w.l));
  function waffe(h, x, o) {
    o = o || {}; const w = kat(x), b = x.b || 0, fern = !!w.fern, mk = h.klasse === 'moench' && !fern && (!w.krieg || w.l) && !w.s;
    let a = fern ? 'ges' : (w.f || mk) && mod(h, 'ges') > mod(h, 'sta') ? 'ges' : 'sta'; let wurf = w.w;
    const shil = o.shillelagh && (w.stab || w.n === 'Knüppel');
    if (shil) { a = 'wei'; wurf = h.stufe >= 5 ? '1d10' : '1d8'; } else if (w.v && !o.nebenBelegt) wurf = w.v;
    if (mk && KB.schnitt(wurf) < (h.stufe >= 5 ? 4.5 : 3.5)) wurf = h.stufe >= 5 ? '1d8' : '1d6';
    const m = mod(h, a), geuebt = darfWaffe(h, w);
    const tb = m + (geuebt ? ueb(h) : 0) + b + (fern && h.stil === 'bogen' ? 2 : 0), plus = (o.neben && h.stil !== 'zweiwaffen' ? Math.min(0, m) : m) + b;
    const r = { i: x.i, n: x.n || w.n, w: KB.mischen(wurf, plus ? String(plus) : ''), t: w.t, tb, attr: a, waffe: 1, l: w.l, f: w.f, zh: w.zh, s: w.s, meister: geuebt && ['kaempfer', 'barbar', 'paladin', 'schurke', 'waldlaeufer'].includes(h.klasse) ? w.m : null, magisch: b > 0 };
    if (h.stil === 'gross' && (w.zh || (w.v && !o.nebenBelegt)) && !fern) r.mind = 3;
    if (fern) r.fern = w.fern; else { r.nah = w.rw || 1; if (w.wurf) r.fern = w.wurf; }
    return r;
  }
  const faust = h => { const a = h.klasse === 'moench' ? (mod(h, 'ges') >= mod(h, 'sta') ? 'ges' : 'sta') : 'sta', m = mod(h, a), w = h.klasse === 'moench' ? (h.stufe >= 5 ? '1d8' : '1d6') : '1'; return { i: 'faust', n: h.klasse === 'moench' ? 'Unbewaffneter Schlag' : 'Faustschlag', w: KB.mischen(w, m ? String(m) : ''), t: 'wucht', tb: m + ueb(h), attr: a, nah: 1, faust: 1, f: 1 }; };
  const schildHand = h => { const s = getragen(h, 'neben'); return !!s; };
  // Alle Angriffe, die gerade möglich sind. grund: warum einer gesperrt ist.
  function angriffe(h, o) {
    o = o || {}; const nb = schildHand(h), schild = nb && getragen(h, 'neben').art === 'schild', aus = [];
    for (const x of h.ding) if (kat(x).art === 'waffe' && x.z > 0) {
      const a = waffe(h, x, { nebenBelegt: nb, shillelagh: o.shillelagh }); if (a.zh && schild) a.grund = 'Braucht beide Hände, du trägst einen Schild'; a.fuehrt = x.i === h.trag.haupt; a.vorrat = x.z; aus.push(a);
    }
    aus.sort((p, q) => (q.fuehrt ? 1 : 0) - (p.fuehrt ? 1 : 0)); aus.push(faust(h));
    if (h.klasse === 'moench') aus.unshift(aus.pop());
    return aus;
  }

  /* ---------- Würfe ---------- */
  function d20(vor, h) { const a = wn(20), b = wn(20); let w = vor > 0 ? [a, b] : vor < 0 ? [a, b] : [a]; let d = vor > 0 ? Math.max(a, b) : vor < 0 ? Math.min(a, b) : a; if (h && h.volk === 'halbling' && d === 1) { d = wn(20); w = w.concat(d); } return { d, w }; }
  // p: {fert|attr, sg, vorteil:-1..1, extra:'1d4'}
  function probe(h, p) {
    const f = p.fert && D.fert[p.fert] ? p.fert : null, a = f ? D.fert[f][1] : p.attr || 'wei'; let vor = p.vorteil || 0;
    const r = getragen(h, 'ruestung'); if (f === 'heimlichkeit' && r && r.laut) vor -= 1;
    if (f === 'athletik' && hat(h, 'athlet')) vor += 1;
    vor = Math.sign(vor); const w = d20(vor, h); let d = w.d; if (f && hat(h, 'zuverlaessig') && (h.fert.includes(f) || h.exp.includes(f))) d = Math.max(10, d);
    const m = (f ? fertBonus(h, f) : mod(h, a)) - 2 * (h.erschoepft || 0), x = p.extra ? wirf(p.extra).summe : 0, summe = d + m + x;
    return { art: 'probe', fert: f, attr: a, sg: p.sg, vor, d, w: w.w, mod: m, extra: x, summe, ok: summe >= p.sg, grund: p.grund || '' };
  }
  const chance = (h, p) => { let vor = p.vorteil || 0; const f = p.fert, r = getragen(h, 'ruestung'); if (f === 'heimlichkeit' && r && r.laut) vor--; if (f === 'athletik' && hat(h, 'athlet')) vor++; vor = Math.sign(vor); const m = (f ? fertBonus(h, f) : mod(h, p.attr)) - 2 * (h.erschoepft || 0); let q = klemm((21 + m - p.sg) / 20, 0, 1); if (f && hat(h, 'zuverlaessig') && h.fert.includes(f) && 10 + m >= p.sg) q = 1; return Math.round(100 * (vor > 0 ? 1 - (1 - q) ** 2 : vor < 0 ? q * q : q)); };

  /* ---------- Erschaffen ---------- */
  const STD = [15, 14, 13, 12, 10, 8];
  // s: {name, volk, klasse, form, linie, ahne, hintergrund, stark:[], schwach:[], fert:[], fern, stil, aussehen, zug, wesen, vorgeschichte, ideal, bindung, makel}
  function erschaffe(s) {
    const klasse = D.klassen[s.klasse] ? s.klasse : 'kaempfer', volk = D.voelker[s.volk] ? s.volk : 'mensch', K = D.klassen[klasse];
    let pr = K.pr.slice(); const fern = !!s.fern && !!K.fern;
    if (fern) pr = ['ges', 'kon', 'sta', 'wei', 'cha', 'int'];
    const stark = (s.stark || []).filter(a => D.attr[a]), schwach = (s.schwach || []).filter(a => D.attr[a] && !stark.includes(a) && a !== pr[0]);
    const haupt = pr[0]; pr = [haupt, ...stark.filter(a => a !== haupt), ...pr.filter(a => a !== haupt && !stark.includes(a) && !schwach.includes(a)), ...schwach];
    const attr = {}; pr.forEach((a, i) => attr[a] = STD[i]); attr[pr[0]] += 2; attr[pr[1]] += 1;
    const h = { id: s.id || KB.id('h'), art: 'held', n: s.name || 'Namenlos', volk, klasse, form: s.form || 'm', linie: null, ahne: null, hg: s.hintergrund || 'Reisender', attr, stufe: 1, ep: 0, tp: 0, ttp: 0, fert: [], exp: [], talente: [], tricks: [], zauber: [], plaetze: [], res: {}, tw: 0, gold: K.gold, ding: [], trag: {}, insp: volk === 'mensch', erschoepft: 0, effekte: [], stil: null, aussehen: s.aussehen || '', zug: s.zug || {}, wesen: s.wesen || '', vorgeschichte: s.vorgeschichte || '', ideal: s.ideal || '', bindung: s.bindung || '', makel: s.makel || '', chronik: [], status: 'lebt', zeit: Date.now() };
    const V = D.voelker[volk]; if (V.linien) h.linie = V.linien[s.linie] ? s.linie : Object.keys(V.linien)[klasse === 'waldlaeufer' || klasse === 'druide' ? 1 : 0]; if (V.ahnen) h.ahne = V.ahnen[s.ahne] ? s.ahne : 'rot';
    h.talente = ['kleriker', 'magier', 'zauberer', 'druide', 'hexenmeister', 'barde'].includes(klasse) ? ['magie'] : klasse === 'schurke' || klasse === 'moench' ? ['wachsam'] : ['wild'];
    if (volk === 'mensch') h.talente.push(h.talente[0] === 'wachsam' ? 'geschickt' : 'wachsam');
    // Fertigkeiten: Wünsche zuerst, dann typische der Klasse. Zwei kommen aus dem Hintergrund.
    let n = K.fz + 2 + (volk === 'mensch' ? 1 : 0) + (h.talente.includes('geschickt') ? 3 : 0); if (volk === 'elf') h.fert.push('wahrnehmung'), n++;
    for (const f of [...(s.fert || []), ...K.f, 'wahrnehmung', 'athletik', 'motiv', 'ueberleben', 'heimlichkeit', 'geschichte', 'natur']) { if (h.fert.length >= n) break; if (D.fert[f] && !h.fert.includes(f)) h.fert.push(f); }
    if (hat(h, 'expertise')) h.exp = h.fert.slice(0, 2);
    for (const t of fern ? K.fern : K.start) { const [k, z] = t.split('*'); h.ding.push({ i: KB.id('d') + h.ding.length, k, n: D.ding[k].n, z: +(z || 1) }); }
    h.ding.push({ i: KB.id('d') + 'h', k: 'heiltrank', n: 'Heiltrank', z: 2 });
    if (s.waffe && D.ding[s.waffe] && D.ding[s.waffe].art === 'waffe' && !h.ding.some(x => x.k === s.waffe) && darfWaffe(h, D.ding[s.waffe])) h.ding.unshift({ i: KB.id('d') + 'w', k: s.waffe, n: D.ding[s.waffe].n, z: 1 });
    ruesteAus(h, s.waffe); waehleStil(h); lerne(h); h.tp = mtp(h);
    return h;
  }
  function ruesteAus(h, wunsch) {
    const wo = f => h.ding.find(f), K = kl(h); h.trag = {};
    const r = wo(x => kat(x).art === 'ruestung' && K.ru.includes(kat(x).kl)); if (r) h.trag.ruestung = r.i;
    const w = (wunsch && wo(x => x.k === wunsch)) || wo(x => kat(x).art === 'waffe'); if (w) h.trag.haupt = w.i; const wk = w && kat(w);
    if (wk && !wk.zh) { const s = K.ru.includes('schild') && wo(x => kat(x).art === 'schild'); if (s) h.trag.neben = s.i; else if (wk.l) { const z = wo(x => x !== w && kat(x).art === 'waffe' && kat(x).l && !kat(x).fern); if (z) h.trag.neben = z.i; } }
  }
  function waehleStil(h) { if (!hat(h, 'stil')) { h.stil = null; return; } const w = getragen(h, 'haupt') || {}, n = getragen(h, 'neben'); h.stil = w.fern ? 'bogen' : w.zh ? 'gross' : n && n.art === 'waffe' ? 'zweiwaffen' : 'verteidigung'; }
  D.stile = { bogen: 'Bogenschießen (+2 auf Fernkampfangriffe)', gross: 'Kampf mit großen Waffen (1 und 2 zählen als 3)', zweiwaffen: 'Kampf mit zwei Waffen (Attribut auch auf den Zweitangriff)', verteidigung: 'Verteidigung (+1 RK in Rüstung)' };
  // Füllt Zaubertricks und vorbereitete Zauber bis zur erlaubten Zahl auf. Bestehende Wahl bleibt.
  function lerne(h) {
    const K = kl(h), V = D.voelker[h.volk]; const immer = (V.trick || []).concat(h.linie === 'hochelf' ? ['taschenspiel'] : []);
    for (const t of immer) if (!h.tricks.includes(t)) h.tricks.push(t);
    if (!K.za) { if (h.talente.includes('magie')) h.tricks.push('licht'); return; }
    const zt = (K.zt ? K.zt[h.stufe] : 0) + (h.talente.includes('magie') ? 1 : 0) + immer.length, vz = K.vz[h.stufe], mg = maxGrad(h);
    for (const z of [...K.zl, ...K.liste]) { const x = D.zauber[z]; if (x.g === 0) { if (h.tricks.length < zt && !h.tricks.includes(z)) h.tricks.push(z); } }
    // Höhere Grade zuerst berücksichtigen, damit neue Plätze auch neue Zauber bekommen
    const kand = [...K.zl, ...K.liste].filter((z, i, a) => a.indexOf(z) === i && D.zauber[z].g > 0 && D.zauber[z].g <= mg && !h.zauber.includes(z));
    for (let g = mg; g >= 1; g--) for (const z of kand) if (D.zauber[z].g === g && h.zauber.length < vz && h.zauber.filter(q => D.zauber[q].g === g).length < (g === 1 ? 11 : 2)) h.zauber.push(z);
    for (const z of kand) if (h.zauber.length < vz && !h.zauber.includes(z)) h.zauber.push(z);
  }
  const immerBereit = h => [].concat(hat(h, 'erzfeind') ? ['markieren'] : [], hat(h, 'schattenruestung') ? ['magierruestung'] : []);
  const bereit = h => [...new Set([...h.zauber, ...immerBereit(h)])];
  function tauscheZauber(h, raus, rein) { const K = kl(h), x = D.zauber[rein]; if (!x || !K.liste.includes(rein) || h.zauber.includes(rein) || h.tricks.includes(rein)) return false; const l = x.g ? h.zauber : h.tricks; if (x.g > maxGrad(h)) return false; const i = l.indexOf(raus); if (i < 0) return false; l[i] = rein; return true; }

  /* ---------- Rast und Aufstieg ---------- */
  function kurzeRast(h, wuerfel) {
    let heil = 0, n = 0; const max = h.stufe - h.tw; const k = mod(h, 'kon');
    while (n < (wuerfel == null ? max : Math.min(max, wuerfel)) && h.tp + heil < mtp(h) - (wuerfel == null ? 3 : 0)) { heil += Math.max(1, wn(kl(h).tw) + k); n++; }
    h.tw += n; const vor = h.tp; h.tp = Math.min(mtp(h), Math.max(1, h.tp + heil));
    if (hat(h, 'zauberpause') && frei(h, 'zauberpause') && h.res.punkte) { nimm(h, 'zauberpause'); h.res.punkte = Math.max(0, h.res.punkte - Math.floor(h.stufe / 2)); }
    for (const v of vorraete(h)) if (v.wie === 'kurz') h.res[v.id] = 0; else if (v.wie === 'eins') h.res[v.id] = Math.max(0, (h.res[v.id] || 0) - 1);
    if (kl(h).kurz) h.plaetze = [];
    let zurueck = 0;
    if (hat(h, 'erholung') && frei(h, 'erholung') && h.plaetze.some(x => x)) { let b = Math.ceil(h.stufe / 2); for (let g = Math.min(5, h.plaetze.length); g >= 1; g--) while (b >= g && (h.plaetze[g - 1] || 0) > 0) { h.plaetze[g - 1]--; b -= g; zurueck++; } if (zurueck) nimm(h, 'erholung'); }
    return { wuerfel: n, heil: h.tp - vor, plaetze: zurueck };
  }
  function langeRast(h) {
    h.tpBonus = 0; h.tpVerlust = 0; h.tw = 0; h.plaetze = []; h.res = {}; h.effekte = []; h.ttp = 0; h.erschoepft = Math.max(0, (h.erschoepft || 0) - 1);
    if (h.volk === 'mensch') h.insp = true; h.tp = mtp(h);
  }
  const bereitFuerStufe = h => h.stufe < D.maxStufe && h.ep >= D.xpStufe[h.stufe + 1];
  // wahl: Attribute für die Werterhöhung, z. B. ['sta','sta'] oder ['ges','kon']
  function steigeAuf(h, wahl) {
    const vorher = mtp(h); h.stufe++; const neu = kl(h).m.filter(m => m.st === h.stufe);
    if (neu.some(m => /^asi/.test(m.id))) for (const a of standardWahl(h, wahl)) h.attr[a] = Math.min(20, h.attr[a] + 1);
    if (h.stufe === 2 && h.klasse === 'barde') h.exp = h.fert.slice(0, 2);
    if (h.stufe === 2 && h.klasse === 'magier') { if (!h.fert.includes('arkane')) h.fert.push('arkane'); h.exp.push('arkane'); }
    if (h.stufe === 2 && h.klasse === 'waldlaeufer') h.exp.push(h.fert.find(f => !h.exp.includes(f)));
    if (h.stufe === 3 && (h.klasse === 'barde' || h.klasse === 'barbar')) for (const f of kl(h).f) if (!h.fert.includes(f)) { h.fert.push(f); if (h.klasse === 'barbar' || h.fert.length >= 8) break; }
    if (h.stufe === 6 && h.klasse === 'schurke') h.exp = h.fert.slice(0, 4);
    const zv = h.zauber.length, tv = h.tricks.length; waehleStil(h); lerne(h); const plus = mtp(h) - vorher; h.tp += plus;
    return { stufe: h.stufe, tp: plus, neu, zauber: h.zauber.slice(zv).concat(h.tricks.slice(tv)) };
  }
  function standardWahl(h, w) { const ok = (w || []).filter(a => D.attr[a] && h.attr[a] < 20); if (ok.length === 2) return ok; const p = kl(h).pr.filter(a => h.attr[a] < 20); const [a, b] = p; return h.attr[a] % 2 || h.attr[a] === 19 ? [a, h.attr[b] % 2 ? b : p.find(x => h.attr[x] % 2 && x !== a) || b] : [a, a]; }

  /* ---------- Gegenstände ---------- */
  const norm = s => String(s).toLowerCase().replace(/[^a-zäöüß0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim();
  function sucheDing(name) {
    const s = norm(name).replace(/\+\s*\d/, '').trim(); if (!s) return null; let b = null;
    for (const k in D.ding) { const n = norm(D.ding[k].n); if (s === n || s === n + 'e' || s === n + 's' || s === n + 'en' || s === n.replace(/trank$/, 'tränke')) return k; if (s.includes(n) && n.length > 4 && (!b || n.length > norm(D.ding[b].n).length)) b = k; }
    return b;
  }
  function gibDing(h, x) {
    const name = String(x.n || x.name || '').trim().slice(0, 60); if (!name) return null; const z = klemm(Math.round(x.z || x.anzahl || 1) || 1, 1, 50), k = sucheDing(name);
    const m = name.match(/\+\s*([1-3])/), b = k && ['waffe', 'ruestung', 'schild'].includes(D.ding[k].art) && m ? Math.min(+m[1], h.stufe >= 9 ? 2 : 1) : 0;
    const alt = h.ding.find(y => norm(y.n) === norm(name) && (y.b || 0) === b); if (alt) { alt.z += z; return alt; }
    const n = { i: KB.id('d') + h.ding.length, k, n: m && k && m[1] != b ? name.replace(/\+\s*\d/, '+' + b) : name, z }; if (b) n.b = b; if (x.tx || x.text) n.tx = String(x.tx || x.text).slice(0, 160); h.ding.push(n); return n;
  }
  function nimmDing(h, name, z) { const s = norm(name), x = h.ding.find(y => norm(y.n) === s) || h.ding.find(y => norm(y.n).includes(s) || s.includes(norm(y.n))); if (!x) return null; x.z -= z || 1; if (x.z <= 0) { h.ding = h.ding.filter(y => y !== x); for (const p in h.trag) if (h.trag[p] === x.i) delete h.trag[p]; } return x; }
  // Legt an oder ab. Gibt einen Satz zurück, wenn es nicht geht.
  function legeAn(h, i) {
    const x = finde(h, i), w = kat(x), K = kl(h); if (!x) return 'Den Gegenstand hast du nicht mehr.';
    for (const p of ['haupt', 'neben', 'ruestung']) if (h.trag[p] === i) { delete h.trag[p]; return ''; }
    if (w.art === 'ruestung') { if (!K.ru.includes(w.kl)) return `${klasseName(h)}: keine Übung mit ${w.kl === 'schwer' ? 'schwerer' : w.kl === 'mittel' ? 'mittlerer' : 'leichter'} Rüstung.`; h.trag.ruestung = i; h.effekte = h.effekte.filter(e => e.z !== 'magierruestung'); }
    else if (w.art === 'schild') { if (!K.ru.includes('schild')) return `${klasseName(h)}: keine Übung mit Schilden.`; const m = getragen(h, 'haupt'); if (m && m.zh) delete h.trag.haupt; h.trag.neben = i; }
    else if (w.art === 'waffe') { const m = getragen(h, 'haupt'); if (m && m.l && w.l && !w.fern && !h.trag.neben) h.trag.neben = i; else { h.trag.haupt = i; const n = getragen(h, 'neben'); if (w.zh || (n && n.art === 'waffe' && !w.l)) delete h.trag.neben; } }
    else return 'Das lässt sich nicht anlegen.';
    waehleStil(h); return '';
  }
  function trinke(h, x) { const w = kat(x); if (w.art !== 'trank') return null; let heil = 0; if (w.heil) { heil = wirf(w.heil).summe; const v = h.tp; h.tp = Math.min(mtp(h), h.tp + heil); heil = h.tp - v; } nimmDing(h, x.n, 1); return { heil, n: x.n }; }

  // Kurzbeschreibung des Charakters für die Spielleitung
  function steckbrief(h) {
    const K = kl(h); return `${h.n}, ${volkName(h)}, ${klasseName(h)} Stufe ${h.stufe}, Hintergrund: ${h.hg}. Anrede in der dritten Person: ${h.form === 'w' ? 'sie' : h.form === 'n' ? 'dey, geschlechtsneutral' : 'er'}.
Attribute: ${D.reihe.map(a => D.attrKurz[a] + ' ' + h.attr[a]).join(', ')}. TP ${h.tp}/${mtp(h)}, RK ${rk(h)}, passive Wahrnehmung ${passiv(h, 'wahrnehmung')}.
Geübt: ${h.fert.map(f => D.fert[f][0]).join(', ')}.${K.za ? ` Zauber: ${[...h.tricks, ...bereit(h)].map(z => D.zauber[z].n).join(', ')}. Freie Plätze: ${plaetzeFrei(h).map((n, i) => n ? `Grad ${i + 1}: ${n}` : '').filter(Boolean).join(', ') || 'keine'}.` : ''}
Trägt: ${h.ding.map(x => (x.z > 1 ? x.z + ' ' : '') + x.n).join(', ')}. Gold: ${h.gold} GM.
Aussehen: ${h.aussehen || 'unbeschrieben'} Wesen: ${h.wesen || '–'} Vorgeschichte: ${h.vorgeschichte || '–'} Ideal: ${h.ideal || '–'} Bindung: ${h.bindung || '–'} Makel: ${h.makel || '–'}`;
  }
  Object.assign(R, { kl, hat, mod, ueb, eff, klasseName, volkName, mtp, rk, tempo, fertBonus, rettBonus, zmod, zsg, zab, initiative, passiv, plaetzeMax, plaetzeFrei, maxGrad, platzFuer, nimmPlatz, vorraete, frei, nimm, inspW, rauschBonus, kat, finde, getragen, angriffe, faust, waffe, schildHand, d20, probe, chance, erschaffe, ruesteAus, waehleStil, lerne, bereit, tauscheZauber, kurzeRast, langeRast, bereitFuerStufe, steigeAuf, standardWahl, sucheDing, gibDing, nimmDing, legeAn, trinke, steckbrief, norm });
})(globalThis);
