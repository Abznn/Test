// Porträts aus Merkmalen: eine Tuschezeichnung mit flacher Farbe, für Helden wie für Bewohner.
(function (G) {
  const KB = G.KB, P = KB.Portrait = {};
  const T = '#0c2f4d';
  const HAUT = { hell: '#f6d9c2', rosig: '#f3c6ae', oliv: '#d9b184', gebraeunt: '#c98f62', braun: '#9a6240', dunkel: '#6a4029', grau: '#a9b3ba', gruen: '#8fae6e', rot: '#c4584c', violett: '#8f78b4', blau: '#7ba3c9', bleich: '#e8ecef', gold: '#d9ab4a', schwarz: '#4b4f59', weiss: '#e6edf1', bronze: '#b27a45', silber: '#b9c4cc', kupfer: '#b9683f', messing: '#cfa85a' };
  const HAAR = { schwarz: '#2a2c36', braun: '#6b432a', blond: '#e3bd63', rot: '#c2492a', grau: '#a3abb1', weiss: '#f2f4f5', silber: '#ccd6dd', blau: '#3f74b5', gruen: '#4c8a57', violett: '#7a5aa8', rosa: '#d98aa6', kupfer: '#b4603a' };
  const AUGE = { blau: '#3c8fd0', gruen: '#4b9a55', braun: '#7a4d2c', grau: '#8696a3', gelb: '#e5b91f', rot: '#d0342c', schwarz: '#22242c', violett: '#8a5cc0', gold: '#d9a520', bernstein: '#cf8428', weiss: '#ffffff' };
  const VOLKHAUT = { mensch: 'rosig', elf: 'hell', zwerg: 'rosig', halbling: 'rosig', gnom: 'oliv', goliath: 'grau', ork: 'gruen', tiefling: 'rot', drachenbluetig: 'rot', goblin: 'gruen', drow: 'violett' };
  const TUCH = { barbar: '#9b5a3c', barde: '#a43f5c', druide: '#5b7f4b', hexenmeister: '#4a3f6b', kaempfer: '#7d8d99', kleriker: '#e6e0cf', magier: '#2f5f96', moench: '#c98a3c', paladin: '#c9d3da', schurke: '#3c4650', waldlaeufer: '#4d6b45', zauberer: '#a8372f' };
  P.farben = { haut: Object.keys(HAUT), haar: Object.keys(HAAR), augen: Object.keys(AUGE) };
  P.werte = { haarart: ['glatze', 'kurz', 'mittel', 'lang', 'zopf', 'locken', 'wild', 'dutt', 'iro', 'geflochten', 'zurueck'], bart: ['kein', 'stoppeln', 'schnurrbart', 'ziegenbart', 'vollbart', 'langbart', 'zopfbart'], alter: ['jung', 'mittel', 'alt'], statur: ['schmal', 'normal', 'breit'], extra: ['narbe', 'augenklappe', 'tattoo', 'hoerner', 'hauer', 'ohrring', 'kapuze', 'hut', 'helm', 'brille', 'stirnband', 'krone', 'sommersprossen', 'maske', 'schal'] };
  const dunkler = (h, f) => { const n = parseInt(h.slice(1), 16), c = s => Math.round(((n >> s) & 255) * f); return `rgb(${c(16)},${c(8)},${c(0)})`; };

  // z: {volk, klasse, form, haut, haar, haarart, bart, augen, alter, statur, extra:[], ahne, linie}
  function mal(z, o) {
    o = o || {}; z = z || {}; const v = z.volk || 'mensch', ex = z.extra || [], hat = e => ex.includes(e), W = z.form === 'w', alt = z.alter === 'alt', jung = z.alter === 'jung';
    const haut = HAUT[z.haut] || HAUT[v === 'drachenbluetig' ? { weiss: 'weiss', schwarz: 'schwarz', gruen: 'gruen', blau: 'blau', gold: 'gold', silber: 'silber', bronze: 'bronze', kupfer: 'kupfer', messing: 'messing', rot: 'rot' }[z.ahne] || 'rot' : VOLKHAUT[z.linie === 'drow' ? 'drow' : v] || 'rosig'], sch = dunkler(haut, 0.82);
    const haar = HAAR[z.haar] || (alt ? HAAR.grau : HAAR[{ elf: 'blond', zwerg: 'kupfer', halbling: 'braun', gnom: 'weiss', ork: 'schwarz', tiefling: 'schwarz', goliath: 'schwarz' }[v] || 'braun']), auge = AUGE[z.augen] || AUGE[{ tiefling: 'gelb', ork: 'rot', drachenbluetig: 'gelb', elf: 'gruen', goblin: 'gelb' }[v] || 'braun'], tuch = z.tuch || TUCH[z.klasse] || '#8a7a62', tuch2 = dunkler(tuch, 0.8);
    const l = [], b = [], L = (d, w) => `<path d="${d}" fill="none" stroke="${T}" stroke-width="${w || 2.2}" stroke-linecap="round" stroke-linejoin="round"/>`, A = (d, f, w) => `<path d="${d}" fill="${f}" stroke="${T}" stroke-width="${w == null ? 2.4 : w}" stroke-linejoin="round" stroke-linecap="round"/>`, FL = (d, f) => `<path d="${d}" fill="${f}"/>`;
    const breit = z.statur === 'breit' || (!z.statur && ['zwerg', 'ork', 'goliath'].includes(v)) ? 1 : z.statur === 'schmal' || (!z.statur && v === 'elf') ? -1 : 0;
    // Schultern und Kleidung
    const sw = 74 + breit * 13 - (W ? 7 : 0), nk = 17 + breit * 4 - (W ? 3 : 0), ha = z.haarart || (v === 'goliath' ? 'glatze' : W ? 'lang' : 'kurz'), glatze = ha === 'glatze';
    const koerper = `M${120 - sw} 262C${120 - sw} 218 ${120 - sw + 16} 206 ${120 - nk - 10} 196L${120 + nk + 10} 196C${120 + sw - 16} 206 ${120 + sw} 218 ${120 + sw} 262Z`;
    if (v === 'drachenbluetig') return drache();
    // Kopfform: Breite von Schläfe, Wange, Kiefer, Kinnhöhe
    const f = { mensch: [45, 44, 32, 164], elf: [42, 39, 22, 168], zwerg: [49, 51, 42, 160], halbling: [47, 49, 33, 158], gnom: [48, 45, 26, 160], goliath: [48, 48, 42, 170], ork: [47, 51, 44, 168], tiefling: [44, 42, 25, 167], goblin: [50, 44, 20, 156] }[v] || [45, 44, 32, 164], ki = f[3], jw = f[2] - (W ? 6 : 0) + breit * 2, wa = f[1] + breit * 2 - (W ? 2 : 0), st = f[0];
    const kopf = `M${120 - st} 96C${120 - st} 62 ${120 - 26} 48 120 48C${120 + 26} 48 ${120 + st} 62 ${120 + st} 96C${120 + st + 1} 116 ${120 + wa} 128 ${120 + wa - 4} 138C${120 + jw + 4} ${ki - 12} ${120 + jw * 0.55} ${ki} 120 ${ki + 1}C${120 - jw * 0.55} ${ki} ${120 - jw - 4} ${ki - 12} ${120 - wa + 4} 138C${120 - wa} 128 ${120 - st - 1} 116 ${120 - st} 96Z`;
    // Hinteres Haar
    if (!hat('kapuze') && !hat('helm')) {
      if (ha === 'lang') b.push(A(`M${120 - st - 6} 84C${120 - st - 22} 130 ${120 - st - 16} 190 ${120 - st - 20} 222C${120 - 40} 236 ${120 + 40} 236 ${120 + st + 20} 222C${120 + st + 16} 190 ${120 + st + 22} 130 ${120 + st + 6} 84Z`, haar));
      if (ha === 'mittel') b.push(A(`M${120 - st - 7} 82C${120 - st - 18} 118 ${120 - st - 16} 156 ${120 - st - 6} 172L${120 + st + 6} 172C${120 + st + 16} 156 ${120 + st + 18} 118 ${120 + st + 7} 82Z`, haar));
      if (ha === 'locken') { let d = ''; const n = 13; for (let i = 0; i <= n; i++) { const w = 2.5 + (i / n) * 4.42, r = st + 15, x = 120 + Math.cos(w) * r, y = 98 + Math.sin(w) * r * 1.02; d += (i ? `A13 13 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`); } b.push(A(d + 'Z', haar)); }
      if (ha === 'wild') b.push(A(`M${120 - st - 4} 130L${120 - st - 26} 134L${120 - st - 12} 112L${120 - st - 30} 98L${120 - st - 12} 84L${120 - st - 18} 58L${120 - 34} 58L${120 - 30} 30L${120 - 8} 42L128 20L${120 + 24} 42L${120 + 46} 32L${120 + 42} 58L${120 + st + 20} 62L${120 + st + 10} 86L${120 + st + 28} 104L${120 + st + 10} 114L${120 + st + 20} 138L${120 + st + 2} 130Z`, haar));
      if (ha === 'zopf') b.push(A(`M${120 + 30} 64C${120 + st + 34} 70 ${120 + st + 26} 130 ${120 + st + 12} 168C${120 + st + 8} 186 ${120 + st - 6} 184 ${120 + st - 4} 168C${120 + st + 6} 130 ${120 + st + 2} 100 ${120 + 26} 84Z`, haar));
      if (ha === 'dutt') b.push(`<circle cx="120" cy="36" r="17" fill="${haar}" stroke="${T}" stroke-width="2.4"/>` + L('M110 32q10-8 20 0M112 40q8 5 16 0', 1.6));
      if (ha === 'geflochten') for (const s of [-1, 1]) { const x = 120 + s * (st + 5); let d = ''; for (let i = 0; i < 6; i++) d += `<path d="M${x} ${118 + i * 16}q${11 * s} 6 ${2 * s} 16q${-11 * s}-6 ${-2 * s}-16z" fill="${haar}" stroke="${T}" stroke-width="2"/>`; b.push(d); }
    }
    if (hat('kapuze')) b.push(A(`M${120 - st - 24} 208C${120 - st - 34} 120 ${120 - st - 16} 30 120 22C${120 + st + 16} 30 ${120 + st + 34} 120 ${120 + st + 24} 208Z`, tuch2));
    // Hals
    b.push(A(`M${120 - nk} 146L${120 - nk - 3} 204Q120 222 ${120 + nk + 3} 204L${120 + nk} 146Z`, haut)); b.push(FL(`M${120 - nk + 1} 160Q120 184 ${120 + nk - 1} 160L${120 + nk - 1} 172Q120 194 ${120 - nk + 1} 172Z`, sch));
    b.push('<g transform="translate(0 -11)">'); kleid(); b.push('</g>');
    // Ohren
    const oh = { elf: [34, -26], tiefling: [24, -16], ork: [18, -14], gnom: [24, -8], halbling: [13, -8], goblin: [44, -12] }[v];
    for (const s of [-1, 1]) { const x = 120 + s * (st - 2); if (oh) l.push(A(`M${x} 96C${x + s * 8} 88 ${x + s * oh[0] * 0.7} ${98 + oh[1] * 0.8} ${x + s * oh[0]} ${98 + oh[1]}C${x + s * oh[0] * 0.8} ${112 + oh[1] * 0.3} ${x + s * 10} 126 ${x - s} 122Z`, haut) + L(`M${x + s * 5} 104Q${x + s * oh[0] * 0.5} ${102 + oh[1] * 0.4} ${x + s * oh[0] * 0.75} ${100 + oh[1] * 0.8}`, 1.4)); else l.push(A(`M${x} 98C${x + s * 12} 90 ${x + s * 13} 112 ${x + s * 7} 120C${x + s * 4} 125 ${x} 124 ${x - s} 120Z`, haut)); }
    if (hat('ohrring')) l.push(`<circle cx="${120 + st + 4}" cy="129" r="4.4" fill="none" stroke="#c99a1e" stroke-width="2.6"/>`);
    l.push(A(kopf, haut)); l.push(FL(`M${120 + wa - 4} 138C${120 + jw + 4} ${ki - 12} ${120 + jw * 0.55} ${ki} 120 ${ki + 1}C${120 + 8} ${ki - 6} ${120 + jw * 0.6} ${ki - 18} ${120 + wa - 14} 134C${120 + wa - 8} 112 ${120 + st - 9} 92 ${120 + st - 8} 78Q${120 + st + 1} 100 ${120 + wa - 4} 138Z`, sch));
    if (v === 'goliath' || hat('tattoo')) l.push(L(v === 'goliath' ? `M104 52Q100 74 86 82M120 50V74M136 52Q140 74 154 82` : `M${120 + 20} 120q12 2 14 12M${120 + 18} 127q9 2 11 10M${120 + 24} 113q12 1 16 9`, 2.6));
    if (hat('sommersprossen')) l.push([[96, 122], [102, 126], [91, 127], [142, 122], [148, 127], [138, 127]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.4" fill="${dunkler(haut, 0.6)}"/>`).join(''));
    gesicht(); bart(); haarVorn(); extras();
    return b.concat(l).join('');

    function kleid() {
      b.push(A(koerper, tuch)); const k = z.klasse;
      if (['kaempfer', 'paladin'].includes(k)) { for (const s of [-1, 1]) b.push(A(`M${120 + s * (sw - 34)} 206Q${120 + s * (sw + 4)} 204 ${120 + s * (sw + 8)} 244Q${120 + s * (sw - 14)} 236 ${120 + s * (sw - 36)} 240Z`, dunkler(tuch, 1.0)) + L(`M${120 + s * (sw - 32)} 222Q${120 + s * (sw - 10)} 216 ${120 + s * (sw + 5)} 228`, 1.8)); b.push(A(`M${120 - nk - 13} 192Q120 226 ${120 + nk + 13} 192L${120 + nk + 9} 210Q120 240 ${120 - nk - 9} 210Z`, dunkler(tuch, 0.88))); if (k === 'paladin') b.push(A('M120 236l9 11-9 11-9-11z', '#ffe14a', 2)); }
      else if (k === 'barbar') { let d = `M${120 - sw + 4} 238`; for (let i = 0; i <= 12; i++) d += `L${120 - sw + 4 + i * (2 * sw - 8) / 12} ${(i % 2 ? 214 : 196) + Math.abs(i - 6) * 3}`; b.push(A(d + `L${120 + sw - 6} 240Q120 214 ${120 - sw + 4} 238Z`, '#c4a57e')); }
      else if (['magier', 'zauberer', 'hexenmeister'].includes(k)) b.push(A(`M${120 - nk - 9} 197L${120 - nk - 22} 186L120 250L${120 + nk + 22} 186L${120 + nk + 9} 197L120 238Z`, tuch2) + `<circle cx="120" cy="243" r="6" fill="#ffe14a" stroke="${T}" stroke-width="2"/>`);
      else if (k === 'kleriker') b.push(A(`M${120 - nk - 9} 196L${120 - 16} 262H${120 + 16}L${120 + nk + 9} 196L120 214Z`, '#ffffff') + `<circle cx="120" cy="238" r="8" fill="#ffe14a" stroke="${T}" stroke-width="2"/>`);
      else if (k === 'moench') b.push(A(`M${120 - nk - 10} 196L132 262H150L${120 + nk + 10} 196L120 232Z`, '#f3ead6') + L(`M${120 - nk - 10} 196L134 262`));
      else if (k === 'barde') b.push(A(`M${120 - nk - 14} 198q8 12 14 6q6 12 12 4q6 10 12 0q6 8 12-4q6 6 14-6l-6-10Q120 214 ${120 - nk - 8} 188Z`, '#ffffff'));
      else if (['schurke', 'waldlaeufer', 'druide'].includes(k)) b.push(A(`M${120 - nk - 18} 206Q120 176 ${120 + nk + 18} 206Q${120 + 24} 232 120 236Q${120 - 24} 232 ${120 - nk - 18} 206Z`, tuch2) + L(`M${120 - 20} 214Q120 224 ${120 + 22} 212`, 1.6));
      else b.push(L(`M${120 - nk - 10} 197L120 226L${120 + nk + 10} 197`) + L('M120 226V262', 1.8));
      if (hat('schal')) b.push(A(`M${120 - nk - 12} 186Q120 210 ${120 + nk + 12} 186L${120 + nk + 10} 206Q120 230 ${120 - nk - 10} 206ZM${120 + 14} 214l12 40 14-4-12-40z`, '#d9283c'));
    }
    function gesicht() {
      const ey = v === 'zwerg' ? 104 : 107, ab = 19 + (v === 'goblin' ? 2 : 0), gr = v === 'gnom' || v === 'halbling' || jung ? 1.12 : v === 'ork' ? 0.88 : 1, br = W ? 2.4 : v === 'ork' || v === 'zwerg' ? 5 : 3.6;
      for (const s of [-1, 1]) {
        const x = 120 + s * ab, w = 10.5 * gr, h = (W ? 6.6 : 5.6) * gr;
        l.push(`<path d="M${x - w} ${ey}Q${x} ${ey - h * 1.5} ${x + w} ${ey}Q${x} ${ey + h * 1.25} ${x - w} ${ey}Z" fill="${v === 'tiefling' && !z.augen ? auge : '#fff'}" stroke="${T}" stroke-width="1.6"/><circle cx="${x + 0.6}" cy="${ey - 0.6}" r="${4.6 * gr}" fill="${auge}"/><circle cx="${x + 0.6}" cy="${ey - 0.6}" r="${2.1 * gr}" fill="${T}"/><circle cx="${x + 2}" cy="${ey - 2.2}" r="1.1" fill="#fff"/>`);
        l.push(L(`M${x - s * w - s} ${ey + 0.5}Q${x} ${ey - h * 1.75} ${x + s * w + s * 2} ${ey - (W ? 3 : 1)}`, W ? 3 : 2.4));
        const by = ey - 15 * gr + (v === 'ork' ? 4 : 0); l.push(`<path d="M${x - s * 11} ${by + (v === 'ork' || v === 'goblin' ? 6 : 2)}Q${x} ${by - 6} ${x + s * 14} ${by + 1}" fill="none" stroke="${glatze && v !== 'zwerg' ? T : dunkler(haar === HAAR.weiss ? '#c9d2d8' : haar, 0.8)}" stroke-width="${br}" stroke-linecap="round"/>`);
        if (alt) l.push(L(`M${x - s * 7} ${ey + 11}Q${x + s * 2} ${ey + 14} ${x + s * 9} ${ey + 9}M${x + s * 14} ${ey + 2}l${s * 6} 3M${x + s * 14} ${ey - 2}l${s * 7}-2`, 1.3));
      }
      if (alt) l.push(L('M100 74q20-5 40 0M104 66q16-4 32 0', 1.3));
      const nl = { zwerg: 12, gnom: 13, goblin: 12, ork: 9, elf: 6 }[v] || 8; const ny = ey + 24;
      l.push(v === 'ork' ? L(`M112 ${ny}q3-6 8-5q5-1 8 5M108 ${ny + 1}q4 6 12 4q8 2 12-4`, 2.2) : ['zwerg', 'gnom', 'goblin'].includes(v) ? A(`M116 ${ey + 4}Q${120 - nl} ${ny} ${120 - nl + 1} ${ny + 3}Q120 ${ny + 12} ${120 + nl} ${ny + 2}Q${120 + nl} ${ny - 6} 124 ${ey + 4}`, haut, 2) : L(`M${118} ${ey + 3}Q${114} ${ny - 4} ${120 - nl} ${ny + 1}Q${120 - 3} ${ny + 7} ${120 + 6} ${ny + 2}`, 2));
      const my = ki - 21 + (v === 'gnom' ? 2 : 0); if (!hat('maske')) { if (W) l.push(`<path d="M107 ${my}Q114 ${my - 4} 120 ${my - 2}Q126 ${my - 4} 133 ${my}Q120 ${my + 8} 107 ${my}Z" fill="${dunkler('#d98078', v === 'mensch' || v === 'elf' || v === 'halbling' ? 1 : 0.8)}" stroke="${T}" stroke-width="1.4"/>` + L(`M106 ${my}Q120 ${my + 3} 134 ${my}`, 1.6)); else l.push(L(`M105 ${my}Q120 ${my + (jung || v === 'halbling' || v === 'gnom' ? 7 : 3)} 135 ${my - 1}`, 2.4) + L(`M114 ${my + 8}h12`, 1.4)); }
      if (v === 'ork' || hat('hauer')) for (const s of [-1, 1]) l.push(A(`M${120 + s * 17} ${my + 3}L${120 + s * 15} ${my - 12}L${120 + s * 9} ${my + 3}Z`, '#fffbe8', 1.8));
      if (v === 'goliath' && !W) l.push(L('M88 128q4 8 2 14M152 128q-4 8-2 14', 1.6));
    }
    function bart() {
      const a = z.bart || (v === 'zwerg' && !W ? 'vollbart' : 'kein'), my = ki - 21; if (a === 'kein' || hat('maske')) return; const mund = L(`M108 ${my + 1}Q120 ${my + 5} 132 ${my + 1}`, 2.2);
      if (a === 'stoppeln') { const r = KB.saat ? KB.saat('bart') : Math.random; let s = ''; for (let i = 0; i < 46; i++) { const w = r() * 3.14, q = 0.74 + r() * 0.2, x = 120 + Math.cos(w) * jw * 1.12 * q, y = my - 2 + Math.sin(w) * 21 * q; s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l.8 2.4" stroke="${T}" stroke-width="1.2" opacity=".75"/>`; } l.push(s); return; }
      const schn = `M120 ${my - 8}C112 ${my - 13} 100 ${my - 6} 95 ${my + 4}C104 ${my + 3} 114 ${my} 120 ${my - 3}C126 ${my} 136 ${my + 3} 145 ${my + 4}C140 ${my - 6} 128 ${my - 13} 120 ${my - 8}Z`;
      if (a === 'schnurrbart') { l.push(A(schn, haar, 2)); return; } if (a === 'ziegenbart') { l.push(A(schn, haar, 2) + A(`M110 ${my + 7}Q120 ${my + 3} 130 ${my + 7}Q130 ${ki + 8} 120 ${ki + 20}Q110 ${ki + 8} 110 ${my + 7}Z`, haar, 2)); return; }
      const lang = a === 'langbart' || a === 'zopfbart' ? 62 : v === 'zwerg' ? 34 : 14, u = ki + lang;
      l.push(A(`M${120 - st + 1} 106C${120 - wa - 4} 128 ${120 - jw - 14} ${ki - 6} ${120 - jw * 0.85} ${ki + lang * 0.55}Q${120 - 14} ${u} 120 ${u + 4}Q${120 + 14} ${u} ${120 + jw * 0.85} ${ki + lang * 0.55}C${120 + jw + 14} ${ki - 6} ${120 + wa + 4} 128 ${120 + st - 1} 106C${120 + wa - 8} 128 ${120 + 28} ${my - 6} 120 ${my - 8}C${120 - 28} ${my - 6} ${120 - wa + 8} 128 ${120 - st + 1} 106Z`, haar)); l.push(FL(`M108 ${my + 1}Q120 ${my + 9} 132 ${my + 1}Q120 ${my - 3} 108 ${my + 1}Z`, dunkler(haut, 0.6)) + mund + A(schn, haar, 2));
      l.push(L([-22, -11, 0, 11, 22].map(x => `M${120 + x} ${ki - 2 + Math.abs(x) * -0.3}q${x * 0.1} ${lang * 0.35} ${-x * 0.25} ${lang * 0.62}`).join(''), 1.4)); if (a === 'zopfbart') l.push(`<rect x="110" y="${u - 14}" width="20" height="9" rx="2" fill="#ffe14a" stroke="${T}" stroke-width="2"/>`);
    }
    function haarVorn() {
      if (hat('kapuze') || hat('helm') || glatze) return; const s = st + 2, o1 = `M${120 - s} 104C${120 - s - 7} 60 ${120 - 34} 36 120 36C${120 + 34} 36 ${120 + s + 7} 60 ${120 + s} 104`;
      const strich = d => l.push(L(d, 1.4));
      if (ha === 'iro') { l.push(A('M108 66L102 24L112 34L114 10L122 28L132 8L132 32L142 22L134 66Q121 58 108 66Z', haar)); return; }
      if (ha === 'kurz') { l.push(A(`${o1}C${120 + s - 4} 92 ${120 + 38} 82 ${120 + 36} 74Q${120 + 10} 82 ${120 - 14} 68Q${120 - 30} 76 ${120 - s + 5} 88Z`, haar)); strich(`M100 44q-14 8-18 22M122 42q-8 8-10 20M140 46q2 10 0 24`); return; }
      if (ha === 'zurueck' || ha === 'dutt' || ha === 'zopf' || ha === 'geflochten') { l.push(A(`${o1}C${120 + s - 2} 88 ${120 + 34} 66 120 64C${120 - 34} 66 ${120 - s + 2} 88 ${120 - s} 104Z`, haar)); strich('M120 38V62M104 41Q98 52 97 68M136 41Q142 52 143 68M90 50Q84 62 83 78M150 50Q156 62 157 78'); return; }
      if (ha === 'locken' || ha === 'wild') { l.push(A(ha === 'locken' ? `M${120 - s} 98q-6-14 5-22q-2-16 14-20q6-14 22-10q10-10 24 0q16-4 20 12q14 4 11 20q8 8 2 20q-10-2-10-14q-12 0-13-11q-10 6-18-2q-8 8-19 2q-6 9-17 5q0 14-21 20z` : `M${120 - s} 100L${120 - s - 4} 66L92 44L120 36L150 42L${120 + s + 4} 68L${120 + s} 100L150 80L146 92L132 76L124 90L112 74L102 90L96 78L84 94Z`, haar)); return; }
      // Mittel und lang: Scheitel, seitlich herab
      l.push(A(`M${120 - s - 1} 128C${120 - s - 10} 70 ${120 - 36} 36 ${120 + 4} 36C${120 + 40} 36 ${120 + s + 10} 70 ${120 + s + 1} 128C${120 + s - 6} 104 ${120 + 32} 88 ${108} 60C${104} 84 ${120 - s + 9} 96 ${120 - s - 1} 128Z`, haar)); strich('M112 40Q92 50 84 84M128 40Q150 52 158 92M118 42Q136 62 150 86');
    }
    function extras() {
      const my = ki - 21, ey = v === 'zwerg' ? 104 : 107;
      if (v === 'tiefling' || hat('hoerner')) for (const s of [-1, 1]) l.push(A(`M${120 + s * 20} 58C${120 + s * 26} 30 ${120 + s * 48} 14 ${120 + s * 62} 26C${120 + s * 70} 34 ${120 + s * 66} 46 ${120 + s * 60} 50C${120 + s * 62} 38 ${120 + s * 52} 34 ${120 + s * 46} 44C${120 + s * 42} 52 ${120 + s * 40} 60 ${120 + s * 38} 68Z`, '#5a4a4e') + L(`M${120 + s * 28} 42q${s * 8} 2 ${s * 11} 9M${120 + s * 40} 28q${s * 5} 4 ${s * 6} 12`, 1.5));
      if (hat('stirnband')) l.push(A(`M${120 - st} 84Q120 70 ${120 + st} 84L${120 + st} 74Q120 60 ${120 - st} 74Z`, '#d9283c', 2)); if (hat('krone')) l.push(A(`M${120 - 38} 62L${120 - 42} 30L${120 - 22} 46L120 22L${120 + 22} 46L${120 + 42} 30L${120 + 38} 62Q120 50 ${120 - 38} 62Z`, '#ffe14a'));
      if (hat('narbe')) l.push(L(`M${120 + 26} 88L${120 + 13} 134M${120 + 18} 96l9 4M${120 + 13} 112l9 4M${120 + 11} 124l7 3`, 2)); if (hat('augenklappe')) l.push(L(`M${120 - st + 2} 90L${120 + st - 4} 74M${120 - st + 1} 112L108 114`, 2.6) + `<path d="M86 96Q101 90 114 98Q114 118 100 121Q87 118 86 96Z" fill="${T}"/>`);
      if (hat('brille')) l.push(`<circle cx="101" cy="${ey}" r="14" fill="#fff" fill-opacity=".35" stroke="${T}" stroke-width="2.6"/><circle cx="139" cy="${ey}" r="14" fill="#fff" fill-opacity=".35" stroke="${T}" stroke-width="2.6"/>` + L(`M115 ${ey}h10`, 2.6)); if (hat('maske')) l.push(A(`M${120 - wa + 1} 118Q120 132 ${120 + wa - 1} 118L${120 + jw + 2} ${ki - 6}Q120 ${ki + 16} ${120 - jw - 2} ${ki - 6}Z`, tuch2) + L(`M98 ${my + 2}q22 8 44 0`, 1.4));
      if (hat('helm')) l.push(A(`M${120 - st - 5} 108C${120 - st - 8} 50 ${120 - 30} 30 120 30C${120 + 30} 30 ${120 + st + 8} 50 ${120 + st + 5} 108L${120 + st - 10} 108Q${120 + st - 10} 88 ${120 + 34} 86L126 86V120H114V86L${120 - 34} 86Q${120 - st + 10} 88 ${120 - st + 10} 108Z`, '#b9c4cc') + L('M120 32V84', 1.8));
      if (hat('hut')) l.push(A(`M${120 - 88} 80Q120 52 ${120 + 88} 80Q${120 + 60} 92 120 78Q${120 - 60} 92 ${120 - 88} 80Z`, tuch2) + A(`M${120 - 44} 70Q${120 - 30} 24 ${120 + 26} 6Q${120 + 18} 22 ${120 + 44} 70Q120 56 ${120 - 44} 70Z`, tuch2) + L(`M${120 - 41} 62Q120 48 ${120 + 41} 62`, 4)); if (hat('kapuze')) l.push(A(`M${120 - st - 24} 208C${120 - st - 34} 120 ${120 - st - 16} 30 120 22C${120 + st + 16} 30 ${120 + st + 34} 120 ${120 + st + 24} 208C${120 + st - 2} 176 ${120 + st + 6} 150 ${120 + st + 3} 112C${120 + st + 2} 76 ${120 + 28} 58 120 54C${120 - 28} 58 ${120 - st - 2} 76 ${120 - st - 3} 112C${120 - st - 6} 150 ${120 - st + 2} 176 ${120 - st - 24} 208Z`, tuch));
    }
    function drache() {
      const h2 = dunkler(haut, 0.75), bl = '#f4e6c4'; b.push(A(`M${120 - 30} 130L${120 - 36} 206Q120 226 ${120 + 36} 206L${120 + 30} 130Z`, haut) + A(`M104 150L100 214Q120 222 140 214L136 150Z`, bl, 2) + L('M103 166h34M102 180h36M101 194h38', 1.6)); b.push('<g transform="translate(0 -8)">'); kleid(); b.push('</g>');
      for (const s of [-1, 1]) l.push(A(`M${120 + s * 28} 74C${120 + s * 44} 52 ${120 + s * 66} 40 ${120 + s * 84} 44C${120 + s * 72} 56 ${120 + s * 62} 72 ${120 + s * 46} 92Z`, '#e9dfc6') + A(`M${120 + s * 42} 96L${120 + s * 72} 92L${120 + s * 54} 108L${120 + s * 72} 118L${120 + s * 46} 124Z`, h2));
      l.push(A(`M${120 - 46} 98C${120 - 48} 66 ${120 - 26} 50 120 48C${120 + 26} 50 ${120 + 48} 66 ${120 + 46} 98C${120 + 46} 116 ${120 + 34} 126 ${120 + 31} 142C${120 + 30} 166 ${120 + 18} 178 120 178C${120 - 18} 178 ${120 - 30} 166 ${120 - 31} 142C${120 - 34} 126 ${120 - 46} 116 ${120 - 46} 98Z`, haut));
      l.push(FL(`M${120 + 46} 98C${120 + 46} 116 ${120 + 34} 126 ${120 + 31} 142C${120 + 30} 166 ${120 + 18} 178 120 178C${120 + 16} 168 ${120 + 18} 150 ${120 + 20} 134C${120 + 24} 118 ${120 + 36} 108 ${120 + 34} 74Q${120 + 46} 82 ${120 + 46} 98Z`, h2)); l.push(L('M112 52L110 70L120 62L130 70L128 52M104 78l8 6 8-7 8 7 8-6M120 84V116', 1.8));
      for (const s of [-1, 1]) l.push(`<path d="M${120 + s * 14} 108Q${120 + s * 24} 92 ${120 + s * 40} 96Q${120 + s * 32} 110 ${120 + s * 14} 108Z" fill="${auge}" stroke="${T}" stroke-width="2"/><path d="M${120 + s * 27} 96v12" stroke="${T}" stroke-width="3.4" stroke-linecap="round"/>` + L(`M${120 + s * 10} 104Q${120 + s * 24} 84 ${120 + s * 44} 88`, 4) + `<path d="M${120 + s * 9} 146q${s * 6}-5 ${s * 9} 2" fill="none" stroke="${T}" stroke-width="3.4" stroke-linecap="round"/>` + A(`M${120 + s * 24} 160l${-s * 3} 9 ${-s * 5}-7z`, '#fffbe8', 1.4) + L(`M${120 + s * 34} 128l${-s * 8} 4M${120 + s * 32} 136l${-s * 8} 3`, 1.4));
      l.push(L(`M${120 - 30} 156Q${120 - 10} 166 120 160Q${120 + 10} 166 ${120 + 30} 156`, 2.4)); if (hat('narbe')) l.push(L('M150 84L138 124M144 94l8 4M140 108l8 4', 2)); if (hat('augenklappe')) l.push(`<path d="M76 90Q94 84 108 98Q104 118 90 116Q78 112 76 90Z" fill="${T}"/>` + L('M74 92L70 88M106 98L160 72', 2.6)); if (hat('krone')) l.push(A('M88 56L84 24L104 40L120 16L136 40L156 24L152 56Q120 44 88 56Z', '#ffe14a')); if (hat('kapuze')) b.unshift(A('M50 210C40 110 70 30 120 24C170 30 200 110 190 210Z', tuch2));
      return b.concat(l).join('');
    }
  }
  // Fertiges SVG. eng: Ausschnitt nur mit dem Gesicht
  P.svg = (z, o) => { o = o || {}; const a = o.eng ? '46 22 148 148' : '12 2 216 244'; return `<svg class="portrait" viewBox="${a}" role="img" aria-label="${KB.esc(o.titel || 'Porträt')}" preserveAspectRatio="xMidYMax slice">${mal(z)}</svg>`; };
  P.mal = mal;
})(globalThis);
