// Karten: Räume auf dem Raster erzeugen, aneinanderfügen und als blaue Modulkarte zeichnen.
(function (G) {
  const KB = G.KB, D = KB.D, KA = KB.Karte = {};
  const { esc, saat, klemm } = KB;
  const F = KA.F = 20; // Kantenlänge eines Feldes in Zeicheneinheiten
  // Merkmal: [Breite, Höhe, Zeichen im Raster]. o versperrt und gibt Deckung, ',' ist schwieriges Gelände.
  const MERK = { saeulen: [1, 1, 'o'], altar: [3, 1, 'o'], brunnen: [2, 2, 'o'], tisch: [2, 1, 'o'], truhe: [1, 1, 'o'], treppe: [2, 2, '.'], statue: [1, 1, 'o'], feuer: [1, 1, 'o'], wasser: [4, 3, ','], geroell: [2, 2, ','], sarg: [1, 2, 'o'], baum: [2, 2, 'o'], regal: [3, 1, 'o'], bett: [1, 2, 'o'], fass: [1, 1, 'o'], spalte: [4, 1, 'o'], karren: [2, 1, 'o'], theke: [4, 1, 'o'] };
  const GR = { klein: [9, 8], mittel: [12, 10], gross: [16, 12], riesig: [20, 14] };
  const VOR = { wald: ['baum', 'baum', 'baum', 'baum'], lichtung: ['baum', 'baum'], sumpf: ['wasser', 'baum'], ufer: ['wasser', 'wasser'], halle: ['saeulen'], gruft: ['sarg'], huegel: ['geroell'], hoehle: ['geroell'] };
  const organisch = a => D.organisch.includes(a);

  /* ---------- Raum erzeugen ---------- */
  function baue(s, text) {
    const r = saat(text), art = D.raumArten.includes(s.art) ? s.art : 'raum'; let [b, h] = GR[s.groesse] || GR.mittel;
    if (art === 'gang' || art === 'strasse') { b = Math.max(14, b + 2); h = art === 'gang' ? 5 : 8; } else if (art === 'turm') h = b = Math.max(9, Math.min(b, 13)) | 1; else if (art === 'schiff') { b = 17; h = 8; } else { if (organisch(art) && b < 11) { b = 12; h = 10; } b += Math.floor(r() * 3) - 1; h += Math.floor(r() * 3) - 1; }
    const g = [], org = organisch(art), cx = (b - 1) / 2, cy = (h - 1) / 2, ph = [r() * 6, r() * 6, r() * 6];
    for (let y = 0; y < h; y++) { g[y] = []; for (let x = 0; x < b; x++) {
      const rand = x === 0 || y === 0 || x === b - 1 || y === h - 1; let frei = !rand; const dx = (x - cx) / (cx - 0.4), dy = (y - cy) / (cy - 0.4), q = Math.hypot(dx, dy), w = Math.atan2(dy, dx);
      if (org) frei = !rand && q < 0.97 + 0.12 * Math.sin(2 * w + ph[0]) + 0.1 * Math.sin(3 * w + ph[1]) + 0.07 * Math.sin(5 * w + ph[2]); else if (art === 'turm') frei = !rand && q < 1.02; else if (art === 'schiff') frei = !rand && Math.abs(dy) < 1.05 - Math.max(0, (dx - 0.45) * 1.7);
      else if (art === 'gewoelbe' || art === 'platz') { const e = art === 'platz' ? 2 : 1; frei = !rand && !(Math.min(x - 1, b - 2 - x) + Math.min(y - 1, h - 2 - y) < e); }
      g[y][x] = frei ? '.' : '#';
    } }
    const merk = [], belegt = (x, y, w, hh, luft) => { for (let j = -luft; j < hh + luft; j++) for (let i = -luft; i < w + luft; i++) { const c = (g[y + j] || [])[x + i]; if (j >= 0 && i >= 0 && j < hh && i < w) { if (c !== '.') return true; } else if (c === 'o' || c === ',') return true; } return false; };
    const setz = (t, x, y, w, hh) => { const c = MERK[t][2]; for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) if (c !== '.') g[y + j][x + i] = c; merk.push({ t, x, y, w, h: hh }); };
    const wunsch = [...new Set((s.merkmale || []).filter(m => MERK[m]))].slice(0, 5), liste = wunsch.concat(wunsch.length ? (VOR[art] || []).slice(0, 2) : VOR[art] || []);
    const boden = () => g.reduce((n, q) => n + q.filter(c => c === '.').length, 0);
    for (const t of liste) {
      if (MERK[t][2] !== '.' && boden() - MERK[t][0] * MERK[t][1] < 24) continue;
      if (t === 'saeulen') { const xs = b > 13 ? [3, Math.floor(b / 2), b - 4] : [3, b - 4]; for (const x of xs) for (const y of [Math.max(2, Math.floor(h / 4)), h - 1 - Math.max(2, Math.floor(h / 4))]) if (!belegt(x, y, 1, 1, 0)) setz(t, x, y, 1, 1); continue; }
      let [w, hh] = MERK[t]; if (t === 'wasser' && b < 11) { w = 3; hh = 2; } const wand = ['regal', 'truhe', 'bett', 'altar', 'fass', 'theke', 'treppe'].includes(t) && art !== 'turm';
      for (let v = 0; v < 60; v++) { let x = 1 + Math.floor(r() * (b - w - 1)), y = 1 + Math.floor(r() * (h - hh - 1)); if (wand && v < 40) { if (t === 'altar') { x = Math.round(cx - 1); y = 1 + Math.floor(v / 8); } else if (r() < 0.6) y = 1; else x = r() < 0.5 ? 1 : b - 1 - w; } else if (t === 'brunnen' || t === 'feuer') { x = Math.round(cx) + Math.floor(r() * 3) - 1; y = Math.round(cy) + Math.floor(r() * 3) - 1; } if (y > 0 && x > 0 && !belegt(x, y, w, hh, wand ? 0 : 1)) { setz(t, x, y, w, hh); break; } }
    }
    // Nur zusammenhängenden Boden behalten
    const start = suche(g, Math.round(cx), Math.round(cy)), gesehen = new Set(), st = [start]; while (st.length) { const [x, y] = st.pop(), k = y * 100 + x; if (gesehen.has(k) || !g[y] || !g[y][x] || g[y][x] === '#') continue; gesehen.add(k); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (g[y][x] !== '#' && !gesehen.has(y * 100 + x)) g[y][x] = '#';
    return { b, h, z: g.map(q => q.join('')), merk };
  }
  function suche(g, x, y) { for (let r = 0; r < 20; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if ((g[y + j] || [])[x + i] === '.') return [x + i, y + j]; return [x, y]; }

  /* ---------- Räume aneinanderfügen ---------- */
  const RI = { nord: [0, -1], ost: [1, 0], sued: [0, 1], west: [-1, 0] };
  const KURZ = { nordost: 'ost', nordwest: 'west', suedost: 'ost', suedwest: 'west', oben: 'nord', hoch: 'nord', unten: 'sued', runter: 'sued', rechts: 'ost', links: 'west', süd: 'sued', norden: 'nord', osten: 'ost', süden: 'sued', westen: 'west' };
  const ueberlappt = (a, b, m) => a.x < b.x + b.b + m && b.x < a.x + a.b + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  // Hängt einen neuen Raum an den Ort. von: Id des Raums, aus dem die Figur kommt.
  function fuege(ort, s, von) {
    ort.raeume = ort.raeume || []; ort.gaenge = ort.gaenge || []; const nr = ort.raeume.length + 1, id = 'r' + nr, R = { id, nr, n: String(s.name || 'Raum ' + nr).slice(0, 48), art: D.raumArten.includes(s.art) ? s.art : 'raum', ...baue(s, ort.id + id + (s.name || '')) };
    const A = ort.raeume.find(q => q.id === von); if (!A) { R.x = 0; R.y = 0; ort.raeume.push(R); return R; }
    let ri = String(s.richtung || '').toLowerCase(); ri = KURZ[ri] || ri; const r = saat(ort.id + id), ids = Object.keys(RI); if (!RI[ri]) ri = ids[Math.floor(r() * 4)]; const folge = [ri, ...ids.filter(q => q !== ri).sort(() => r() - 0.5)];
    for (let d = 3; d < 60; d += 2) for (const q of folge) {
      const [dx, dy] = RI[q], vers = dx ? [0, 2, -2, 3, -3] : [0, 3, -3, 4, -4];
      for (const v of vers) {
        R.x = dx ? (dx > 0 ? A.x + A.b + d - 1 : A.x - R.b - d + 1) : A.x + Math.round((A.b - R.b) / 2) + v; R.y = dy ? (dy > 0 ? A.y + A.h + d - 1 : A.y - R.h - d + 1) : A.y + Math.round((A.h - R.h) / 2) + v;
        if (ort.raeume.some(o => ueberlappt(o, R, 1))) continue; const g = gang(A, R, dx, dy); if (!g) continue;
        if (ort.raeume.some(o => o !== A && g.some(([x, y]) => x >= o.x - 1 && x <= o.x + o.b && y >= o.y - 1 && y <= o.y + o.h))) continue;
        R.ri = q; ort.raeume.push(R); ort.gaenge.push({ a: A.id, b: R.id, z: g, tuer: !organisch(A.art) && !organisch(R.art), pfad: ['lichtung', 'wald', 'sumpf', 'ufer', 'huegel', 'strasse', 'platz'].includes(R.art) && ['lichtung', 'wald', 'sumpf', 'ufer', 'huegel', 'strasse', 'platz', 'hof'].includes(A.art) }); return R;
      }
    }
    // Kein gerader Weg frei: nächster freier Platz, verbunden durch eine gestrichelte Treppe
    for (let d = 6; d < 200; d += 3) for (let i = 0; i < 16; i++) { R.x = Math.round(A.x + Math.cos(i / 8 * Math.PI) * d * 1.3); R.y = Math.round(A.y + Math.sin(i / 8 * Math.PI) * d); if (!ort.raeume.some(o => ueberlappt(o, R, 2)) && !ort.gaenge.some(g => g.z.some(([x, y]) => x >= R.x - 1 && x <= R.x + R.b && y >= R.y - 1 && y <= R.y + R.h))) { ort.raeume.push(R); ort.gaenge.push({ a: A.id, b: R.id, z: [], fern: true }); return R; } }
    ort.raeume.push(R); return R;
  }
  // Gerader Gang zwischen zwei Räumen: die Felder außerhalb beider Böden.
  function gang(A, B, dx, dy) {
    const boden = (R, x, y) => { const c = (R.z[y - R.y] || '')[x - R.x]; return c && c !== '#'; }; let best = null; const lo = dx ? Math.max(A.y, B.y) : Math.max(A.x, B.x), hi = dx ? Math.min(A.y + A.h, B.y + B.h) : Math.min(A.x + A.b, B.x + B.b), m = (lo + hi - 1) / 2;
    for (let s = lo; s < hi; s++) { const p = []; let innen = 0, fertig = 0; let x = dx ? (dx > 0 ? A.x : A.x + A.b - 1) : s, y = dy ? (dy > 0 ? A.y : A.y + A.h - 1) : s; for (let i = 0; i < 140; i++) { if (boden(A, x, y)) { innen = 1; p.length = 0; } else if (boden(B, x, y)) { fertig = innen; break; } else if (innen) p.push([x, y]); x += dx; y += dy; } if (fertig && p.length && (!best || Math.abs(s - m) < best.d)) best = { p, d: Math.abs(s - m) }; }
    return best && best.p;
  }

  /* ---------- Umriss ---------- */
  // Verfolgt den Rand einer Feldmenge. Liefert Punktfolgen in Feldkoordinaten.
  function umriss(z, x0, y0) {
    const frei = (x, y) => { const c = (z[y] || '')[x]; return c && c !== '#'; }, kanten = new Map(), k = (x, y) => x + ',' + y;
    const add = (a, b, c, d) => { const q = k(a, b); if (!kanten.has(q)) kanten.set(q, []); kanten.get(q).push([c, d]); };
    for (let y = 0; y < z.length; y++) for (let x = 0; x < z[y].length; x++) if (frei(x, y)) { if (!frei(x, y - 1)) add(x, y, x + 1, y); if (!frei(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (!frei(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!frei(x - 1, y)) add(x, y + 1, x, y); }
    const aus = []; while (kanten.size) { const [s] = kanten.keys(); let [x, y] = s.split(',').map(Number); const p = []; for (let i = 0; i < 4000; i++) { const q = k(x, y), l = kanten.get(q); if (!l) break; p.push([x + x0, y + y0]); [x, y] = l.pop(); if (!l.length) kanten.delete(q); if (k(x, y) === s) break; } aus.push(p); }
    return aus.map(p => p.filter((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return !((a[0] === q[0] && q[0] === b[0]) || (a[1] === q[1] && q[1] === b[1])); }));
  }
  const n1 = v => Math.round(v * 10) / 10;
  function weich(p, r) { let q = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let j = 0; j < n; j++) q.push([a[0] + (b[0] - a[0]) * j / n + (r() - 0.5) * 0.3, a[1] + (b[1] - a[1]) * j / n + (r() - 0.5) * 0.3]); } for (let i = 0; i < 2; i++) { const s = []; q.forEach((a, j) => { const b = q[(j + 1) % q.length]; s.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }); q = s; } return q; }
  const pfad = (p, zu) => 'M' + p.map(q => n1(q[0] * F) + ' ' + n1(q[1] * F)).join('L') + (zu === false ? '' : 'Z');
  function raumPfad(R) { if (R.art === 'turm') { const r = (R.b / 2 - 1) * F, cx = (R.x + R.b / 2) * F, cy = (R.y + R.h / 2) * F; return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; } const u = umriss(R.z, R.x, R.y); return u.map(p => pfad(organisch(R.art) ? weich(p, saat(R.id + R.n)) : p)).join(''); }

  /* ---------- Merkmale zeichnen ---------- */
  function malMerkmal(m, R, r) {
    const x = (R.x + m.x) * F, y = (R.y + m.y) * F, w = m.w * F, h = m.h * F, cx = x + w / 2, cy = y + h / 2, re = (a, b, c, d, k) => `<rect class="${k || 'mk'}" x="${n1(a)}" y="${n1(b)}" width="${n1(c)}" height="${n1(d)}"/>`, ci = (a, b, c, k) => `<circle class="${k || 'mk'}" cx="${n1(a)}" cy="${n1(b)}" r="${n1(c)}"/>`, li = d => `<path class="ml" d="${d}"/>`;
    switch (m.t) {
      case 'saeulen': return ci(cx, cy, 7, 'mv'); case 'statue': return re(x + 3, y + 3, 14, 14) + `<path class="mv" d="M${cx} ${cy - 6}l1.8 4h4.2l-3.4 2.7 1.3 4.3-3.9-2.6-3.9 2.6 1.3-4.3-3.4-2.7h4.2z"/>`;
      case 'altar': return re(x + 4, y + 3, w - 8, h - 6) + li(`M${x + 9} ${y + 6}v8M${x + w - 9} ${y + 6}v8M${cx - 5} ${y + 8}q5 9 10 0z`); case 'brunnen': return ci(cx, cy, 17) + ci(cx, cy, 11, 'mw'); case 'tisch': return re(x + 3, y + 4, w - 6, h - 8);
      case 'truhe': return re(x + 3, y + 5, 14, 10) + li(`M${x + 3} ${y + 9}h14M${cx} ${y + 8}v3`); case 'treppe': { let d = ''; for (let i = 0; i <= 5; i++) d += `M${x + 4 + i * 1.5} ${y + 4 + i * 6.2}h${w - 8 - i * 3}`; return li(d); }
      case 'feuer': return ci(cx, cy, 8) + `<path class="mr" d="M${cx} ${cy - 6}c5 4 4 10 0 11c-4-1-5-7 0-11z"/>`; case 'sarg': return `<path class="mk" d="M${x + 5} ${y + 3}h10l3 9-3 ${h - 15}h-10l-3-${h - 15}z"/>`;
      case 'baum': { let d = ''; const n = 9; for (let i = 0; i <= n; i++) { const w1 = i / n * 6.283, q = 17 + r() * 3; d += (i ? 'Q' + n1(cx + Math.cos(w1 - 0.35) * (q + 7)) + ' ' + n1(cy + Math.sin(w1 - 0.35) * (q + 7)) + ' ' : 'M') + n1(cx + Math.cos(w1) * 16) + ' ' + n1(cy + Math.sin(w1) * 16); } return `<path class="mk" d="${d}Z"/>` + ci(cx, cy, 3, 'mv'); }
      case 'regal': { let d = ''; for (let i = 1; i < m.w * 4; i++) d += `M${n1(x + 3 + i * (w - 6) / (m.w * 4))} ${y + 4}v9`; return re(x + 3, y + 3, w - 6, 11) + li(d); } case 'bett': return re(x + 3, y + 3, w - 6, h - 6) + li(`M${x + 3} ${y + 13}h${w - 6}`); case 'fass': return ci(cx - 2, cy - 2, 6) + ci(cx + 4, cy + 4, 5);
      case 'theke': return re(x + 2, y + 5, w - 4, 10); case 'karren': return re(x + 5, y + 4, w - 10, h - 8) + ci(x + 10, y + h - 2, 4) + ci(x + w - 10, y + h - 2, 4);
      case 'spalte': return `<path class="mv" d="M${x} ${cy}l${w * 0.2}-6 ${w * 0.25} 4 ${w * 0.25}-6 ${w * 0.3} 7-${w * 0.25} 6-${w * 0.3}-3-${w * 0.2} 5z"/>`;
      case 'wasser': { let d = ''; for (let j = 0; j < m.h * 2; j++) { const e = Math.abs(j - m.h + 0.5) * 7; d += `M${n1(x + 6 + e)} ${y + 6 + j * 10}q5-4 10 0t10 0` + (w - 2 * e > 50 ? 't10 0t10 0' : ''); } return `<path class="mw" d="${pfad(weich([[m.x + R.x, m.y + R.y], [m.x + R.x + m.w, m.y + R.y], [m.x + R.x + m.w, m.y + R.y + m.h], [m.x + R.x, m.y + R.y + m.h]], r))}"/>` + `<path class="ml mwl" d="${d}"/>`; }
      case 'geroell': { let s = ''; for (let i = 0; i < 9; i++) s += ci(x + 4 + r() * (w - 8), y + 4 + r() * (h - 8), 1.6 + r() * 3.4); return s; }
    } return '';
  }

  /* ---------- Ortskarte ---------- */
  const mitte = R => { let sx = 0, sy = 0, n = 0; R.z.forEach((q, y) => [...q].forEach((c, x) => { if (c !== '#') { sx += x; sy += y; n++; } })); return [R.x + sx / n + 0.5, R.y + sy / n + 0.5]; };
  // o: {hier: Raum-Id, neu: Raum-Id (wird gezeichnet), kampf: bool, koepfe: SVG}
  function malOrt(ort, o) {
    o = o || {}; const raeume = ort.raeume || [], kante = [], boden = [], deko = [], nr = [];
    for (const g of ort.gaenge || []) { if (g.fern) { const p = mitte(raeume.find(q => q.id === g.a)), q = mitte(raeume.find(q => q.id === g.b)); kante.push(`<path class="weg${g.b === o.neu ? ' neu' : ''}" d="M${n1(p[0] * F)} ${n1(p[1] * F)}L${n1(q[0] * F)} ${n1(q[1] * F)}"/>`); continue; } const [a, b] = [g.z[0], g.z[g.z.length - 1]], x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]) + 1, h = Math.abs(a[1] - b[1]) + 1, quer = a[1] === b[1] && (g.z.length > 1 || (raeume.find(q => q.id === g.b) || {}).ri === 'ost' || (raeume.find(q => q.id === g.b) || {}).ri === 'west'); const neu = g.b === o.neu ? ' neu' : '';
      if (g.pfad) { const e = 0.9; deko.push(`<path class="weg${neu}" d="M${n1((quer ? x - e : x + 0.5) * F)} ${n1((quer ? y + 0.5 : y - e) * F)}${quer ? 'h' + n1((w + 2 * e) * F) : 'v' + n1((h + 2 * e) * F)}"/>`); continue; }
      const u = 0.12, d = quer ? `M${n1((x - u) * F)} ${y * F}h${n1((w + 2 * u) * F)}v${F}h${n1(-(w + 2 * u) * F)}z` : `M${x * F} ${n1((y - u) * F)}h${F}v${n1((h + 2 * u) * F)}h${-F}z`; kante.push(`<path class="kante${neu}" d="${d}"/>`); boden.push(`<path class="boden${neu}" d="${d}"/><path class="raster${neu}" d="${d}"/>`);
      if (g.tuer) deko.push(`<rect class="tuer${neu}" x="${n1((quer ? a[0] + 0.3 : a[0] + 0.08) * F)}" y="${n1((quer ? a[1] + 0.08 : a[1] + 0.3) * F)}" width="${quer ? 8 : 17}" height="${quer ? 17 : 8}"/>`);
    }
    for (const R of raeume) { const d = raumPfad(R), neu = R.id === o.neu ? ' neu' : '', hier = R.id === o.hier ? ' hier' : ''; kante.push(`<path class="kante${neu}${hier}" pathLength="1" d="${d}"/>`); boden.push(`<path class="boden${neu}${hier}" data-raum="${R.id}" d="${d}"/><path class="raster${neu}" d="${d}"/>`); const r = saat(R.id + 'm'); deko.push(`<g class="merk${neu}">${R.merk.map(m => malMerkmal(m, R, r)).join('')}</g>`); if (!o.kampf) { const [x, y] = nummerPlatz(R); nr.push(`<text class="nr${neu}" x="${n1(x * F)}" y="${n1(y * F)}">${R.nr}</text>`); } }
    return `<g class="kanten">${kante.join('')}</g><g class="boeden">${boden.join('')}</g><g class="dekor">${deko.join('')}</g><g class="nummern" aria-hidden="true">${nr.join('')}</g>`;
  }
  // Freie Stelle für die Raumnummer: links oben im Raum, wo nichts steht
  function nummerPlatz(R) { for (let y = 1; y < R.h - 1; y++) for (let x = 1; x < R.b - 2; x++) if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([i, j]) => (R.z[y + j] || '')[x + i] === '.') && !R.merk.some(m => m.t === 'treppe' && x < m.x + m.w && x + 2 > m.x && y < m.y + m.h && y + 2 > m.y)) return [R.x + x + 1, R.y + y + 1]; return mitte(R); }
  // Freie Felder für Köpfe der Anwesenden, um die Raummitte herum
  function plaetze(R, n) { const [mx, my] = mitte(R), l = []; for (let y = 0; y < R.h; y++) for (let x = 0; x < R.b; x++) if (R.z[y][x] === '.') { let eng = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if ('#o'.includes((R.z[y + j] || '')[x + i] || '#')) eng += i && j ? 0.6 : 1.6; l.push([x + R.x + 0.5, y + R.y + 0.5, Math.hypot(x + R.x + 0.5 - mx, (y + R.y + 0.5 - my) * 1.2) + eng]); } l.sort((a, b) => a[2] - b[2]); const aus = []; for (const p of l) { if (aus.length >= n) break; if (aus.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= 2)) aus.push(p); } return aus; }
  function kasten(ort, hier, eng) { const R = (ort.raeume || []).find(q => q.id === hier) || (ort.raeume || [])[0]; if (!R) return { x: 0, y: 0, w: 400, h: 300 }; let x = R.x, y = R.y, u = R.x + R.b, v = R.y + R.h; if (!eng) for (const g of ort.gaenge || []) if (g.a === R.id || g.b === R.id) { const o = ort.raeume.find(q => q.id === (g.a === R.id ? g.b : g.a)); if (o) { x = Math.min(x, Math.max(o.x, R.x - 9)); y = Math.min(y, Math.max(o.y, R.y - 7)); u = Math.max(u, Math.min(o.x + o.b, R.x + R.b + 9)); v = Math.max(v, Math.min(o.y + o.h, R.y + R.h + 7)); } } const m = eng ? 0.4 : 2; return { x: (x - m) * F, y: (y - m) * F, w: (u - x + 2 * m) * F, h: (v - y + 2 * m) * F }; }

  /* ---------- Weltkarte ---------- */
  // Koordinaten 0–100 mal 0–70, gezeichnet mal 10. Alles in weißer Tusche auf Blau.
  const S = 10;
  function malLand(l, r, orte) {
    const x = l.x * S, y = l.y * S, R = klemm(l.r || 12, 5, 30) * S; let s = ''; const streu = (n, f) => { const p = []; for (let i = 0; i < n * 6 && p.length < n; i++) { const w = r() * 6.283, q = Math.sqrt(r()) * R, a = x + Math.cos(w) * q * 1.25, b = y + Math.sin(w) * q * 0.72; if (a > 16 && a < 984 && b > 22 && b < 684 && p.every(c => Math.hypot(c[0] - a, (c[1] - b) * 1.4) > f) && orte.every(o => Math.abs(o.x * S - a) > Math.max(38, o.n.length * 5.6 + 12) || b < o.y * S - 30 || b > o.y * S + 62)) p.push([a, b]); } return p.sort((a, b) => a[1] - b[1]); };
    const P = d => `<path class="li" d="${d}"/>`, V = d => `<path class="li fl" d="${d}"/>`;
    if (l.art === 'gebirge') for (const [a, b] of streu(Math.round(R / 8), 31)) { const h = 24 + r() * 22, w = h * 0.72; s += V(`M${n1(a - w)} ${n1(b)}L${n1(a - w * 0.15)} ${n1(b - h)}L${n1(a + w * 0.2)} ${n1(b - h * 0.62)}L${n1(a + w * 0.4)} ${n1(b - h * 0.74)}L${n1(a + w)} ${n1(b)}`) + P(`M${n1(a - w * 0.15)} ${n1(b - h)}l${n1(w * 0.1)} ${n1(h * 0.4)}l-${n1(w * 0.12)} ${n1(h * 0.28)}M${n1(a + w * 0.4)} ${n1(b - h * 0.74)}l${n1(w * 0.05)} ${n1(h * 0.34)}`); }
    if (l.art === 'huegel') for (const [a, b] of streu(Math.round(R / 12), 34)) { const w = 15 + r() * 9; s += V(`M${n1(a - w)} ${n1(b)}q${n1(w)}-${n1(w * 1.15)} ${n1(2 * w)} 0`); }
    if (l.art === 'wald') for (const [a, b] of streu(Math.round(R / 5), 17)) { const h = 11 + r() * 6; s += r() < 0.5 ? V(`M${n1(a)} ${n1(b - h - 5)}l${n1(h * 0.42)} ${n1(h)}h-${n1(h * 0.84)}z`) + P(`M${n1(a)} ${n1(b - 5)}v5`) : `<circle class="li fl" cx="${n1(a)}" cy="${n1(b - h * 0.8)}" r="${n1(h * 0.45)}"/>` + P(`M${n1(a)} ${n1(b - h * 0.35)}v${n1(h * 0.4)}`); }
    if (l.art === 'sumpf') for (const [a, b] of streu(Math.round(R / 8), 24)) s += P(`M${n1(a - 9)} ${n1(b)}h18M${n1(a)} ${n1(b)}v-9M${n1(a - 4)} ${n1(b)}l-3-7M${n1(a + 4)} ${n1(b)}l3-7`);
    if (l.art === 'wueste') for (const [a, b] of streu(Math.round(R / 7), 26)) s += P(`M${n1(a - 10)} ${n1(b)}q5-5 10 0t10 0`);
    if (l.art === 'see') { const u = f => { const p = [], q = saat(l.x + 'see' + l.y); for (let i = 0; i < 14; i++) { const w = i / 14 * 6.283, d = R * f * (0.75 + q() * 0.3); p.push([(x + Math.cos(w) * d * 1.2) / F, (y + Math.sin(w) * d * 0.7) / F]); } return pfad(weich(p, () => 0.5)); }; s += `<path class="see" d="${u(0.7)}"/><path class="li duenn" d="${u(0.55)}"/><path class="li duenn" d="${u(0.38)}"/>`; }
    if (l.art === 'fluss') { const a = [x, y], b = [(l.x2 == null ? l.x + 30 : l.x2) * S, (l.y2 == null ? l.y + 20 : l.y2) * S], n = 7; let d = `M${n1(a[0])} ${n1(a[1])}`; for (let i = 1; i <= n; i++) { const t = i / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, o = (i % 2 ? 1 : -1) * (14 + r() * 16) * (i === n ? 0 : 1); d += `Q${n1(px - (b[0] - a[0]) / n / 2 + o)} ${n1(py - (b[1] - a[1]) / n / 2 - o)} ${n1(px)} ${n1(py)}`; } s += `<path class="fluss" d="${d}"/><path class="flussin" d="${d}"/>`; }
    if (l.art === 'meer') { const se = l.seite || (l.x < 25 ? 'west' : l.x > 75 ? 'ost' : l.y < 35 ? 'nord' : 'sued'), t = klemm(l.tiefe || 16, 8, 26) * S, q = saat('kueste' + l.x + l.y), p = []; for (let i = 0; i <= 26; i++) p.push(t + Math.sin(i * 0.7 + q() * 0.6) * 24 + (q() - 0.5) * 26); const lang = se === 'nord' || se === 'sued' ? 1000 : 700, pt = (i, v) => { const a = i / 26 * lang; return se === 'nord' ? [a, v] : se === 'sued' ? [a, 700 - v] : se === 'west' ? [v, a] : [1000 - v, a]; }, zug = f => p.map((v, i) => pt(i, v - f)), D1 = z => 'M' + z.map(c => n1(c[0]) + ' ' + n1(c[1])).join('L'); const weit = f => [pt(-40, p[0] - f), ...zug(f), pt(66, p[26] - f)], rand = [pt(66, -900), pt(-40, -900)]; s += `<path class="see" d="${D1(weit(0).concat(rand))}Z"/>` + [12, 26, 44].map(f => `<path class="li duenn" d="${D1(weit(f))}"/>`).join(''); }
    return s;
  }
  const ORT = {
    dorf: 'M-13 6v-9l6-6 6 6v9zM1 6v-6l5-5 6 5v6z', stadt: 'M-17 7v-12h5v-5h6v5h4v-10l5-5 5 5v10h4v-4h5v16z', burg: 'M-14 8v-18h5v4h5v-4h8v4h5v-4h5v18zM-3 8v-7h6v7', schloss: 'M-14 8v-18l4-6 4 6v5h12v-5l4-6 4 6v18zM-3 8v-7h6v7', ruine: 'M-14 8v-14h5v5l5 3v-10h5v7l5 3v6M11 8v-6', gruft: 'M-9 8v-12a9 9 0 0 1 18 0v12zM0-6v8M-4-3h8',
    hoehle: 'M-14 8q2-20 14-20t14 20zM-6 8q0-9 6-9t6 9', tempel: 'M-13 8h26M-12-4l12-9 12 9zM-9-4v12M-3-4v12M3-4v12M9-4v12', turm: 'M-6 8v-18l-2-2v-5h4v3h3v-3h3v3h3v-3h3v5l-2 2v18z', wald: 'M-6 8v-5M-6-13l7 16h-14zM7 8v-4M7-7l5 11h-10z', hafen: 'M0-13v20M-5-8h10M-11 0q1 9 11 9t11-9', mine: 'M-13 8l13-20 13 20zM-4 8v-7h8v7', sumpf: 'M-12 7h24M0 7v-15M-6 7l-4-11M6 7l4-11', lager: 'M-13 8l11-18 11 18zM-2-10v18', gasthaus: 'M-11 8v-11l11-9 11 9v11zM-3 8v-7h6v7', berg: 'M-15 8l11-20 6 9 4-5 9 16z'
  };
  // o: {hier: Ort-Id, bekannt: alle Orte mit x,y,n,art,besucht}
  function malWelt(w, orte, o) {
    o = o || {}; const r = saat(w.saat || w.n || 'welt'); let s = '';
    const land = (w.land || []).slice().sort((a, b) => ({ meer: 0, see: 1, fluss: 2 }[a.art] ?? 3) - ({ meer: 0, see: 1, fluss: 2 }[b.art] ?? 3) || a.y - b.y); for (const l of land) s += `<g class="land">${malLand(l, r, orte.filter(q => q.x != null))}</g>`;
    // Wege: kürzester Baum über alle bekannten Orte
    const l = orte.filter(q => q.x != null); let wege = ''; if (l.length > 1) { const drin = [l[0]], rest = l.slice(1); while (rest.length) { let b = null; for (const a of drin) for (const c of rest) { const d = Math.hypot(a.x - c.x, a.y - c.y); if (!b || d < b.d) b = { a, c, d }; } drin.push(b.c); rest.splice(rest.indexOf(b.c), 1); const mx = (b.a.x + b.c.x) / 2 * S + (r() - 0.5) * 60, my = (b.a.y + b.c.y) / 2 * S + (r() - 0.5) * 50; wege += `<path class="strasse${b.a.besucht && b.c.besucht ? ' begangen' : ''}" d="M${n1(b.a.x * S)} ${n1(b.a.y * S)}Q${n1(mx)} ${n1(my)} ${n1(b.c.x * S)} ${n1(b.c.y * S)}"/>`; } }
    const kasten = l.map(q => [q.x * S - 20, q.y * S - 22, 40, 34]); let namen = '', orts = '';
    for (const g of land) if (g.name) { const br = g.name.length * 9.5, y = g.art === 'meer' ? { nord: 60, sued: 655, west: 330, ost: 330 }[g.seite] || klemm(g.y * S, 40, 660) : g.y * S + (g.art === 'fluss' ? 22 : klemm(g.r || 12, 5, 30) * 7.2 + 20), x = klemm(g.art === 'meer' && g.seite ? { nord: 500, sued: 500, west: 0, ost: 1000 }[g.seite] : g.x * S, br / 2 + 12, 988 - br / 2); const b = [x - br / 2, y - 16, br, 22]; if (!kasten.some(k => stoesst(k, b))) { kasten.push(b); namen += `<text class="landname" x="${n1(x)}" y="${n1(klemm(y, 26, 688))}">${esc(g.name)}</text>`; } }
    for (const q of l) {
      const x = q.x * S, y = q.y * S, br = q.n.length * 10.4 + 8, ab = q.id === o.hier ? 9 : 0, opt = [[x, y + 32 + ab, 'middle', x - br / 2], [x, y - 24 - ab, 'middle', x - br / 2], [x + 25, y + 6, 'start', x + 25], [x - 25, y + 6, 'end', x - 25 - br]]; let w1 = opt[0]; for (const c of opt) { const b = [c[3], c[1] - 16, br, 22]; if (b[0] < 6 || b[0] + br > 994 || b[1] < 6 || b[1] > 676) continue; if (!kasten.some(k => stoesst(k, b))) { w1 = c; break; } } kasten.push([w1[3], w1[1] - 16, br, 22]);
      const hier = q.id === o.hier; orts += `<g class="ortm${q.besucht ? ' besucht' : ''}${hier ? ' hier' : ''}${q.id === o.neu ? ' neu' : ''}" data-ort="${esc(q.id)}" tabindex="0" role="button" aria-label="${esc(q.n)}${hier ? ', du bist hier' : ''}"><rect class="treffer" x="${n1(x - 26)}" y="${n1(y - 26)}" width="52" height="52"/>${hier ? `<circle class="hierkreis" cx="${n1(x)}" cy="${n1(y - 2)}" r="25"/>` : ''}<path class="ortz" transform="translate(${n1(x)} ${n1(y)})" d="${ORT[q.art] || ORT.dorf}"/><text class="ortn" x="${n1(w1[0])}" y="${n1(w1[1])}" text-anchor="${w1[2]}">${esc(q.n)}</text></g>`;
    }
    return s + `<g class="strassen">${wege}</g><g class="namen" aria-hidden="true">${namen}</g>${orts}`;
  }
  const stoesst = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const DEFS = `<defs><pattern id="ras" width="${F}" height="${F}" patternUnits="userSpaceOnUse"><path d="M${F} 0H0V${F}" class="rl"/></pattern></defs>`;
  Object.assign(KA, { baue, fuege, malOrt, malWelt, kasten, mitte, plaetze, raumPfad, organisch, umriss, DEFS, ORT, MERK });
})(globalThis);
