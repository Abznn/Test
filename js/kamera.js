// Kartenfläche: zeichnet Ort, Welt oder Kampf, fährt weich zum Geschehen, lässt sich schieben und zoomen.
(function (G) {
  const KB = G.KB, D = KB.D, KA = KB.Karte, F = KA.F, V = KB.Kamera = {}; let svg, inhalt, felder, figuren, texte, beiKlick = () => {}, beiWeg = () => {}, cam = { x: 0, y: 0, b: 400 }, lauf = 0, art = '', grenze = [160, 2000], letzte = null;
  const ruhig = () => G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches, n1 = v => Math.round(v * 10) / 10, esc = KB.esc;
  const mass = () => { const r = svg.getBoundingClientRect(); return [Math.max(1, r.width), Math.max(1, r.height)]; };
  const setz = () => { const [w, h] = mass(), H = cam.b * h / w; svg.setAttribute('viewBox', `${n1(cam.x - cam.b / 2)} ${n1(cam.y - H / 2)} ${n1(cam.b)} ${n1(H)}`); };
  V.init = (el, klick, weg) => {
    svg = el; beiKlick = klick; beiWeg = weg || beiWeg; svg.innerHTML = KA.DEFS + '<g id="k-inhalt"></g><g id="k-felder"></g><g id="k-figuren"></g><g id="k-texte"></g>'; [inhalt, felder, figuren, texte] = ['k-inhalt', 'k-felder', 'k-figuren', 'k-texte'].map(i => svg.querySelector('#' + i));
    const zeiger = new Map(); let start = null, zog = false, abst = 0;
    svg.addEventListener('pointerdown', e => { zeiger.set(e.pointerId, [e.clientX, e.clientY]); if (zeiger.size === 1) { start = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; zog = false; } else abst = weite(zeiger); });
    svg.addEventListener('pointermove', e => {
      if (!zeiger.has(e.pointerId)) { beiWeg(punkt(e), e); return; } zeiger.set(e.pointerId, [e.clientX, e.clientY]); const [w] = mass();
      if (zeiger.size > 1) { const d = weite(zeiger); if (abst) zoome(abst / d); abst = d; zog = true; return; } const dx = e.clientX - start.x, dy = e.clientY - start.y; if (!zog && Math.hypot(dx, dy) < 7) return; if (!zog) { zog = true; cancelAnimationFrame(lauf); try { svg.setPointerCapture(e.pointerId); } catch (x) { /* Zeiger schon weg */ } } cam.x = start.cx - dx / w * cam.b; cam.y = start.cy - dy / w * cam.b; setz();
    });
    const los = e => { const war = zeiger.delete(e.pointerId); if (war && !zog && !zeiger.size && e.type === 'pointerup') beiKlick(punkt(e), e); if (zeiger.size === 1) { const [p] = zeiger.values(); start = { x: p[0], y: p[1], cx: cam.x, cy: cam.y }; } };
    svg.addEventListener('pointerup', los); svg.addEventListener('pointercancel', los); svg.addEventListener('wheel', e => { e.preventDefault(); zoome(e.deltaY > 0 ? 1.12 : 0.89, punkt(e)); }, { passive: false });
    svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const t = e.target.closest('[data-ort],[data-fig]'); if (t) { e.preventDefault(); beiKlick({ x: 0, y: 0, ziel: t }, e); } } });
    if (G.ResizeObserver) new ResizeObserver(() => { if (letzte) { const [w, h] = mass(); if (w > 20 && h > 20) V.fahre(letzte, 0); } }).observe(svg);
  };
  const weite = z => { const [a, b] = [...z.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const punkt = e => { const r = svg.getBoundingClientRect(), [w, h] = mass(); return { x: cam.x + ((e.clientX - r.left) / w - 0.5) * cam.b, y: cam.y + ((e.clientY - r.top) / h - 0.5) * cam.b * h / w, ziel: e.target }; };
  function zoome(f, p) { cancelAnimationFrame(lauf); const b = KB.klemm(cam.b * f, grenze[0], grenze[1]); if (p) { const q = b / cam.b; cam.x = p.x + (cam.x - p.x) * q; cam.y = p.y + (cam.y - p.y) * q; } cam.b = b; setz(); }
  V.zoom = f => zoome(f); V.mitte = () => letzte && V.fahre(letzte, 400);
  // Fährt so, dass der Kasten {x,y,w,h} ganz zu sehen ist
  V.fahre = (k, ms) => {
    letzte = k; const [w, h] = mass(), b = KB.klemm(Math.max(k.w, k.h * w / h), art === 'ort' ? 380 : 240, 4000), z = { x: k.x + k.w / 2, y: k.y + k.h / 2, b }; if (art === 'welt') { const H = b * h / w; z.x = b >= 1000 ? 500 : KB.klemm(z.x, b / 2, 1000 - b / 2); z.y = H >= 700 ? 350 : KB.klemm(z.y, H / 2, 700 - H / 2); } cancelAnimationFrame(lauf); if (!ms || ruhig()) { cam = z; setz(); return; }
    const a = { ...cam }, t0 = performance.now(), geh = t => { const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 4); cam = { x: a.x + (z.x - a.x) * e, y: a.y + (z.y - a.y) * e, b: a.b + (z.b - a.b) * e }; setz(); if (p < 1) lauf = requestAnimationFrame(geh); }; lauf = requestAnimationFrame(geh);
  };
  const kopf = (z, x, y, r, k, extra) => `<g class="fig ${k}" ${extra || ''} style="transform:translate(${n1(x)}px,${n1(y)}px)"><circle class="scheibe" r="${r}"/><svg x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" viewBox="46 26 148 148" clip-path="url(#rund)">${KB.Portrait.mal(z)}</svg><circle class="ring" r="${r}"/></g>`;
  const RUND = '<defs><clipPath id="rund" clipPathUnits="userSpaceOnUse"><circle cx="120" cy="100" r="72"/></clipPath></defs>';

  /* ---------- Ort ---------- */
  V.ort = (S, o) => {
    o = o || {}; const h = S.h, ort = S.orte[h.ort], war = art; art = 'ort'; grenze = [180, 2400]; svg.classList.remove('welt', 'kampf'); felder.innerHTML = texte.innerHTML = ''; if (!ort || !ort.raeume.length) { inhalt.innerHTML = figuren.innerHTML = ''; return; }
    inhalt.innerHTML = KA.malOrt(ort, { hier: h.raum, neu: ruhig() ? null : o.neu }); const r = ort.raeume.find(q => q.id === h.raum) || ort.raeume[0], da = Object.values(S.figuren).filter(f => f.ort === ort.id && f.raum === r.id && !f.tot && !(h.begleiter && h.begleiter.id === f.id)).slice(0, 7), pl = KA.plaetze(r, da.length + 2); let s = RUND; da.forEach((f, i) => { const p = pl[i + (h.begleiter ? 2 : 1)]; if (p) s += kopf(f.zug || {}, p[0] * F, p[1] * F, 15, (f.haltung || 0) < -1 ? 'boese' : '', `data-fig="${esc(f.id)}" tabindex="0" role="button" aria-label="${esc(f.n)}"`); });
    if (h.begleiter && S.figuren[h.begleiter.id] && pl[1]) s += kopf(S.figuren[h.begleiter.id].zug || {}, pl[1][0] * F, pl[1][1] * F, 15, 'freund', `data-fig="${esc(h.begleiter.id)}" tabindex="0" role="button" aria-label="${esc(h.begleiter.n)}, begleitet dich"`); if (pl[0]) s += kopf(zug(h), pl[0][0] * F, pl[0][1] * F, 17, 'held', `aria-label="${esc(h.n)}"`); figuren.innerHTML = s;
    V.fahre(KA.kasten(ort, r.id), war === 'ort' ? 900 : 0); if (o.neu && war !== 'ort') { const k = KA.kasten(ort, r.id, true); V.fahre(k, 0); V.fahre(KA.kasten(ort, r.id), 1200); }
  };
  const zug = h => ({ ...h.zug, volk: h.volk, klasse: h.klasse, form: h.form, linie: h.linie, ahne: h.ahne });
  V.zug = zug;

  /* ---------- Welt ---------- */
  V.welt = (S, o) => {
    o = o || {}; art = 'welt'; grenze = [260, 1500]; svg.classList.add('welt'); svg.classList.remove('kampf'); felder.innerHTML = texte.innerHTML = figuren.innerHTML = ''; if (!S.welt) { inhalt.innerHTML = ''; return; } inhalt.innerHTML = KA.malWelt(S.welt, Object.values(S.orte), { hier: S.h && S.h.ort, neu: o.neu }); svg.classList.toggle('entsteht', !!o.entsteht && !ruhig());
    const [w, h] = mass(), b = Math.min(1000, w * 1.2), q = S.h && S.orte[S.h.ort]; V.fahre(b >= 1000 || !q ? { x: 0, y: 0, w: 1000, h: 700 } : { x: q.x * 10 - b / 2, y: q.y * 10 - 10, w: b, h: 20 }, 0); if (b < 1000 && h / w > 0.7 * 1000 / b) V.fahre({ x: 0, y: 0, w: 1000, h: 700 }, 0);
  };
  V.leer = () => { art = 'leer'; svg.classList.remove('welt', 'kampf'); inhalt.innerHTML = felder.innerHTML = figuren.innerHTML = texte.innerHTML = ''; };

  /* ---------- Kampf ---------- */
  const zu = (K, x, y) => [(K.x0 + x) * F, (K.y0 + y) * F], FARBE = { feuer: '#e8732a', kaelte: '#4fb3e8', blitz: '#7f6ae0', gift: '#5f9a3a', saeure: '#8dae2b', gleissend: '#ffd21f', nekrotisch: '#5a4a6b', psychisch: '#b45aa8', schall: '#5e7f9a', energie: '#7f6ae0', stich: '#5f7f4a', hieb: '#8a6a4a', wucht: '#8a7a6a' };
  const zellen = (K, l, k, st) => (l.length ? `<path class="${k}"${st ? ` style="fill:${st}"` : ''} d="${l.map(c => { const [x, y] = zu(K, c[0], c[1]); return `M${x} ${y}h${F}v${F}h${-F}z`; }).join('')}"/>` : '');
  V.kampf = (S, Z) => { const K = Z.K, ort = S.orte[S.h.ort]; art = 'kampf'; grenze = [140, 900]; svg.classList.remove('welt'); svg.classList.add('kampf'); inhalt.innerHTML = KA.malOrt(ort, { hier: K.raumId, kampf: true }); felder.innerHTML = texte.innerHTML = ''; figuren.innerHTML = RUND; V.figuren(Z, S); V.fahre(KA.kasten(ort, K.raumId, true), 700); };
  V.figuren = (Z, S) => {
    const K = Z.K, am = KB.C.amZug(Z); for (const w of Object.values(K.w)) {
      let g = figuren.querySelector(`[data-id="${w.id}"]`); const [x, y] = zu(K, w.x + w.g / 2, w.y + w.g / 2), r = w.g * F / 2 - 1.2, da = w.tp > 0 && !w.weg; if (!g) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'g'), f = w.fig && S.figuren[w.fig]; t.setAttribute('data-id', w.id); const bild = w.held ? zug(Z.h) : f ? f.zug : null; t.innerHTML = `<circle class="scheibe" r="${r}"/>${bild ? `<svg x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" viewBox="46 26 148 148"><g clip-path="url(#rund)">${KB.Portrait.mal(bild)}</g></svg>` : `<text class="kurz" style="font-size:${w.g > 1 ? 17 : w.kurz.length > 1 ? 9.5 : 12}px">${esc(w.kurz)}</text>`}<circle class="ring" r="${r}"/><circle class="leben" r="${r + 2.2}" pathLength="100" transform="rotate(-90)"/><g class="zeichen"></g>`; figuren.appendChild(t); g = t; }
      g.setAttribute('class', `fig ${w.seite}${w === am && !K.ende ? ' dran' : ''}${da ? '' : ' weg'}${w.form ? ' tier' : ''}`); g.style.transform = `translate(${n1(x)}px,${n1(y)}px)`; const p = Math.max(0, w.tp / w.mtp * 100); g.querySelector('.leben').style.strokeDasharray = `${n1(p)} 100`; const z = w.zust.filter(q => !['versteckt', 'angreifbar', 'ausgelaugt', 'keinereaktion'].includes(q.z)).length; g.querySelector('.zeichen').innerHTML = da && z ? `<circle cx="${n1(r * 0.75)}" cy="${n1(-r * 0.75)}" r="4.6"/><text x="${n1(r * 0.75)}" y="${n1(-r * 0.75)}">${z}</text>` : '';
    }
  };
  // Hinterlegt Felder: Reichweite, Ziele, Flächen und bleibende Zonen
  V.felder = (Z, o) => { const K = Z.K; let s = ''; for (const z of K.zonen) if (!z.leer || z.schwer) s += zellen(K, KB.C.zoneZellen(Z, z), 'zone', FARBE[z.t] || '#5f9a3a'); if (o && o.weg) s += zellen(K, o.weg, 'weg-feld'); if (o && o.pfad) s += zellen(K, o.pfad, 'pfad-feld'); if (o && o.flaeche) s += zellen(K, o.flaeche, 'ziel-feld'); felder.innerHTML = s; for (const g of figuren.querySelectorAll('.fig')) g.classList.toggle('ziel', !!(o && o.ziele && o.ziele.includes(g.dataset.id))); };
  V.feld = (Z, p) => ({ x: Math.floor(p.x / F) - Z.K.x0, y: Math.floor(p.y / F) - Z.K.y0 });
  // Kurze Effekte zu den Ereignissen eines Schritts
  V.effekte = (Z, ev) => { const K = Z.K; for (const e of ev || []) { const w = K.w[e.id || e.ziel]; if (e.e === 'schaden' || e.e === 'heil' || e.e === 'daneben') { if (!w || (e.e !== 'daneben' && !e.n)) continue; const [x, y] = zu(K, w.x + w.g / 2, w.y), t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('x', n1(x + (Math.random() - 0.5) * 12)); t.setAttribute('y', n1(y)); t.setAttribute('class', 'zahl ' + e.e + (e.krit ? ' krit' : '')); t.textContent = e.e === 'daneben' ? 'daneben' : (e.e === 'heil' ? '+' : '−') + e.n; texte.appendChild(t); setTimeout(() => t.remove(), 1300); } if (e.e === 'schaden' && !ruhig()) { const g = figuren.querySelector(`[data-id="${e.id}"]`); if (g) { g.classList.add('getroffen'); setTimeout(() => g.classList.remove('getroffen'), 260); } } if (e.e === 'angriff' && !ruhig()) { const a = K.w[e.von], [x1, y1] = zu(K, a.x + a.g / 2, a.y + a.g / 2), [x2, y2] = zu(K, w.x + w.g / 2, w.y + w.g / 2), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}`); p.setAttribute('class', 'hieb' + (e.fern ? ' fern' : '')); p.setAttribute('pathLength', '1'); texte.appendChild(p); setTimeout(() => p.remove(), 420); } if (e.e === 'flaeche' && e.z) { const d = document.createElementNS('http://www.w3.org/2000/svg', 'g'); d.setAttribute('class', 'knall'); d.innerHTML = zellen(K, e.z, '', FARBE[e.t]); texte.appendChild(d); setTimeout(() => d.remove(), 700); } } };
  V.art = () => art;
})(globalThis);
