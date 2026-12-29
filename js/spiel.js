// Spielzustand: wendet die geprüften Antworten der Spielleitung auf Welt, Orte, Figuren und Bogen an.
// S = {welt, orte:{}, figuren:{}, helden:{}, h}. Geänderte Einträge landen in S.neu und werden gespeichert.
(function (G) {
  const KB = G.KB, D = KB.D, R = KB.R, KA = KB.Karte, C = KB.C, SP = KB.Spiel = {};
  const { klemm } = KB, norm = s => String(s || '').toLowerCase().replace(/^(der|die|das) /, '').replace(/[^a-zäöüß0-9 ]/g, '').trim();
  const merke = (S, art, id) => { (S.neu = S.neu || new Set()).add(art + '/' + id); };
  const log = (S, a, t, x) => { const e = { a, t, ...(x || {}) }; S.h.log.push(e); if (S.h.log.length > 90) S.h.log.splice(0, S.h.log.length - 90); return e; };
  const finde = (obj, n) => { const s = norm(n); if (!s) return null; const l = Object.values(obj); return l.find(o => norm(o.n) === s) || (s.length > 4 && l.find(o => { const q = norm(o.n); return q.length > 4 && (q.startsWith(s + ' ') || s.startsWith(q + ' ') || q.endsWith(' ' + s) || s.endsWith(' ' + q)); })) || null; };
  SP.leer = () => ({ welt: null, orte: {}, figuren: {}, helden: {}, h: null, neu: new Set() });

  function legeOrt(S, o) {
    const alt = finde(S.orte, o.name); if (alt) { if (o.kurz && !alt.kurz) alt.kurz = o.kurz; return alt; }
    let { x, y } = o; const r = KB.saat(o.name), von = S.h && S.orte[S.h.ort]; if (x == null || y == null) { x = von ? von.x + (r() - 0.5) * 50 : 50; y = von ? von.y + (r() - 0.5) * 34 : 35; }
    for (let i = 0; i < 40; i++) { x = klemm(Math.round(x), 8, 92); y = klemm(Math.round(y), 9, 61); if (Object.values(S.orte).every(q => Math.hypot(q.x - x, (q.y - y) * 1.3) >= 13)) break; x += (r() - 0.5) * 26; y += (r() - 0.5) * 20; }
    const n = { id: KB.id('o'), n: o.name, art: o.art, x, y, kurz: o.kurz || '', besucht: false, raeume: [], gaenge: [], zeit: Date.now() }; S.orte[n.id] = n; merke(S, 'ort', n.id); return n;
  }
  function legeFigur(S, f) {
    const h = S.h; if (h && norm(f.name) === norm(h.n)) return null; const held = finde(S.helden, f.name); let q = finde(S.figuren, f.name);
    if (!q) { if (held && held !== h) { if (f.notiz) { held.chronik.push({ tag: h.tag, t: f.notiz }); merke(S, 'held', held.id); } return null; } q = { id: KB.id('f'), n: f.name, rolle: '', volk: '', aussehen: '', wesen: '', geheimnis: '', haltung: 0, ort: null, raum: null, notiz: [], tot: false, zeit: Date.now() }; S.figuren[q.id] = q; }
    for (const k of ['rolle', 'volk', 'aussehen', 'wesen', 'geheimnis']) if (f[k] && (!q[k] || k !== 'geheimnis')) q[k] = f[k]; if (f.haltung != null) q.haltung = f.haltung; if (f.tot) q.tot = true;
    if (f.notiz && q.notiz[q.notiz.length - 1] !== f.notiz) q.notiz = q.notiz.concat(f.notiz).slice(-12); const l = KB.Lesen.figur([q.volk, q.rolle, q.aussehen].join('. ')); q.zug = { ...KB.Lesen.aussehen(q.aussehen), volk: /goblin/i.test(q.volk + q.rolle) ? 'goblin' : l.volk || 'mensch', klasse: l.klasse, form: KB.Lesen.form(q.rolle + '. ' + q.aussehen + ' ' + q.wesen, q.n) };
    if (h && f.hier && !f.ort) { q.ort = h.ort; q.raum = h.raum; } else if (f.ort) { const o = finde(S.orte, f.ort); if (o) { q.ort = o.id; if (!f.hier) q.raum = null; else if (h && o.id === h.ort) q.raum = h.raum; } } else if (h && !f.hier && q.ort === h.ort && q.raum === h.raum) q.raum = null;
    q.zeit = Date.now(); merke(S, 'figur', q.id); return q;
  }
  function tritt(S, ort, spec, neuNur) {
    const h = S.h; const war = h.ort === ort.id ? h.raum : null; let r = spec && (ort.raeume || []).find(q => norm(q.n) === norm(spec.name)); let neu = false; if (!r && spec) { r = KA.fuege(ort, spec, war || (ort.raeume.length ? ort.raeume[ort.raeume.length - 1].id : null)); neu = true; } if (!r) r = ort.raeume[0]; if (!r) { r = KA.fuege(ort, { name: ort.n, art: ({ wald: 'wald', hoehle: 'hoehle', mine: 'hoehle', sumpf: 'sumpf', gruft: 'gewoelbe', turm: 'turm', berg: 'huegel' })[ort.art] || 'platz', groesse: 'gross', merkmale: [] }, null); neu = true; }
    h.ort = ort.id; h.raum = r.id; if (!ort.besucht) ort.besucht = true; ort.zeit = Date.now(); merke(S, 'ort', ort.id); if (h.begleiter && S.figuren[h.begleiter.id]) { const b = S.figuren[h.begleiter.id]; b.ort = ort.id; b.raum = r.id; merke(S, 'figur', b.id); } return { r, neu };
  }

  /* ---------- Welt gründen ---------- */
  SP.gruende = (S, w) => {
    const h = S.h; S.welt = { id: 'haupt', n: w.n, saat: w.n + Math.floor(KB.rnd() * 1e6), vorspann: w.vorspann, konflikt: w.konflikt, geheimnis: w.geheimnis, goetter: w.goetter, maechte: w.maechte, land: w.land, chronik: [], einfach: !!w.einfach, zeit: Date.now() }; merke(S, 'welt', 'haupt');
    for (const o of w.orte) legeOrt(S, o); const st = finde(S.orte, w.start.ort) || Object.values(S.orte)[0]; h.ort = st.id; const { r } = tritt(S, st, w.start.raum); for (const f of w.figuren) legeFigur(S, f);
    if (w.aufgabe) aufgabe(S, w.aufgabe); h.vorschlaege = w.vorschlaege; h.tag = 1; h.stunde = 9; log(S, 'raum', r.n, { nr: r.nr, ort: st.n }); log(S, 'gm', w.start.szene); chronik(S, `${h.n} beginnt in ${st.n}.`); return { raum: r };
  };
  const chronik = (S, t) => { if (!t) return; const e = { tag: S.h.tag || 1, t, h: S.h.id }; S.welt.chronik = (S.welt.chronik || []).concat(e).slice(-200); S.h.chronik = (S.h.chronik || []).concat({ tag: e.tag, t }).slice(-80); S.welt.zeit = Date.now(); merke(S, 'welt', 'haupt'); };
  function aufgabe(S, a) { const l = S.h.aufgaben = S.h.aufgaben || []; const q = l.find(x => norm(x.titel) === norm(a.titel)); if (q) { const vor = q.stand; q.stand = a.stand === 'neu' ? q.stand : a.stand; if (a.text) q.text = a.text; return vor !== q.stand; } l.push({ ...a }); if (l.length > 24) l.splice(0, l.length - 24); return true; }

  /* ---------- Spielzug anwenden ---------- */
  // Schreibt Erzählung und Folgen ins Protokoll. Rückgabe: was die Oberfläche zeigen soll.
  SP.wendeAn = (S, t) => {
    const h = S.h, aus = { raum: null, ortNeu: null, kampf: null, stufe: false }; const probe = t.probe && !t.kampf;
    if (!probe) {
      for (const o of t.orte) { const n = Object.keys(S.orte).length, q = legeOrt(S, o); if (Object.keys(S.orte).length > n) { aus.ortNeu = q.id; log(S, 'info', `Neu auf der Karte: ${q.n}`); } }
      let ziel = null; if (t.ort) { const o = legeOrt(S, t.ort); if (o.id !== h.ort) ziel = tritt(S, o, t.ort.raum || t.raum); else if (t.raum || t.ort.raum) ziel = tritt(S, o, t.raum || t.ort.raum); } else if (t.raum && S.orte[h.ort]) ziel = tritt(S, S.orte[h.ort], t.raum); else if (t.gehe && S.orte[h.ort]) { const s = norm(t.gehe).replace(/^r?\d+ /, ''), r = S.orte[h.ort].raeume.find(q => norm(q.n) === s || 'r' + q.nr === t.gehe || String(q.nr) === t.gehe); if (r) { ziel = { r, neu: false }; h.raum = r.id; if (h.begleiter && S.figuren[h.begleiter.id]) S.figuren[h.begleiter.id].raum = r.id; } }
      if (ziel) { aus.raum = ziel.r.id; aus.neu = ziel.neu; log(S, 'raum', ziel.r.n, { nr: ziel.r.nr, ort: S.orte[h.ort].n }); }
    }
    log(S, 'gm', t.erzaehlung); for (const f of t.figuren) legeFigur(S, f); h.vorschlaege = t.vorschlaege; h.offen = null;
    if (probe) { h.offen = t.probe; return aus; }
    const info = [];
    if (t.stunden) { h.stunde = (h.stunde == null ? 9 : h.stunde) + t.stunden; while (h.stunde >= 24) { h.stunde -= 24; h.tag = (h.tag || 1) + 1; } }
    for (const b of t.beute) { const x = R.gibDing(h, b); if (x) info.push(`Erhalten: ${b.z > 1 ? b.z + ' × ' : ''}${x.n}`); } for (const v of t.verliert) { const x = R.nimmDing(h, v, 1); if (x) info.push(`Abgegeben: ${x.n}`); }
    if (t.gold) { const vor = h.gold; h.gold = Math.max(0, h.gold + t.gold); if (h.gold !== vor) info.push(`${h.gold > vor ? '+' : '−'}${Math.abs(h.gold - vor)} GM`); }
    if (t.schaden) { const s = t.schaden; let n = KB.wirf(s.w).summe, zu = ''; if (s.rett) { const d = R.d20(0, h).d + R.rettBonus(h, s.rett), ok = d >= s.sg; if (ok) n = Math.floor(n / 2); zu = `, Rettungswurf ${D.attrKurz[s.rett]} ${d} gegen SG ${s.sg} ${ok ? 'halbiert' : 'misslungen'}`; } const vor = h.tp; h.tp = Math.max(1, h.tp - n); info.push(`−${vor - h.tp} TP, ${D.schaden[s.t]}${zu}`); }
    if (t.heilung) { const vor = h.tp; h.tp = Math.min(R.mtp(h), h.tp + KB.wirf(t.heilung).summe); if (h.tp > vor) info.push(`+${h.tp - vor} TP`); }
    if (t.rast) info.push(SP.raste(S, t.rast)); if (t.inspiration && !h.insp) { h.insp = true; info.push('Heroische Inspiration erhalten'); }
    if (t.ep) { h.ep += Math.min(t.ep, 120 * h.stufe); info.push(`+${Math.min(t.ep, 120 * h.stufe)} EP`); }
    if (t.begleiter) { const b = t.begleiter; if (b.geht) { if (h.begleiter) { info.push(`${h.begleiter.n} geht eigene Wege`); h.begleiter = null; } } else { const f = legeFigur(S, { name: b.name, hier: true, notiz: `Reist mit ${h.n}.` }), m = KB.monster[b.art]; if (f) { const art = m.ep > D.budget[h.stufe][1] ? 'guard' : b.art; h.begleiter = { id: f.id, n: f.n, art, tp: KB.monster[art].tp }; info.push(`${f.n} schließt sich dir an`); } } }
    for (const a of t.aufgaben) if (aufgabe(S, a)) info.push(`${{ neu: 'Neue Aufgabe', weiter: 'Aufgabe', erfuellt: 'Erfüllt', gescheitert: 'Gescheitert' }[a.stand]}: ${a.titel}`);
    if (info.length) log(S, 'info', info.join(' · ')); chronik(S, t.kurz);
    if (t.kampf) aus.kampf = t.kampf; aus.stufe = R.bereitFuerStufe(h); return aus;
  };
  SP.raste = (S, art) => { const h = S.h; if (art === 'lang') { R.langeRast(h); h.stunde = 7; h.tag = (h.tag || 1) + 1; if (h.begleiter) h.begleiter.tp = KB.monster[h.begleiter.art].tp; return 'Lange Rast: TP, Zauberplätze und Kräfte sind zurück'; } const r = R.kurzeRast(h); h.stunde = (h.stunde == null ? 9 : h.stunde) + 1; if (h.begleiter) h.begleiter.tp = Math.min(KB.monster[h.begleiter.art].tp, h.begleiter.tp + Math.ceil(KB.monster[h.begleiter.art].tp / 3)); return `Kurze Rast: +${r.heil} TP${r.wuerfel ? ` mit ${r.wuerfel} Trefferwürfel${r.wuerfel > 1 ? 'n' : ''}` : ''}`; };

  /* ---------- Kampf ---------- */
  SP.kampf = (S, k) => {
    const h = S.h, o = S.orte[h.ort], r = o.raeume.find(q => q.id === h.raum) || o.raeume[0], fr = h.begleiter ? [{ id: h.begleiter.id, n: h.begleiter.n, art: h.begleiter.art, tp: Math.max(1, h.begleiter.tp) }] : []; const l = C.begegnung(h, k.gegner, fr.length, k.schwere); if (!l.length) return null;
    h.kampf = C.neu(h, { b: r.b, h: r.h, z: r.z }, l, { lage: k.lage, freunde: fr }); h.kampf.raumId = r.id; h.kampf.x0 = r.x; h.kampf.y0 = r.y; log(S, 'kampf', `Kampf: ${zaehle(l.map(g => g.n || KB.monster[g.art].n))}`); return h.kampf;
  };
  const zaehle = l => { const z = {}; for (const n of l) z[n] = (z[n] || 0) + 1; return Object.keys(z).map(n => (z[n] > 1 ? z[n] + ' × ' + n : n)).join(', '); };
  SP.kampfEnde = S => {
    const h = S.h, K = h.kampf, b = C.abschluss({ K, h }); h.kampf = null; if (h.begleiter) { const f = b.freunde.find(q => q.id === h.begleiter.id); if (f) { h.begleiter.tp = f.tp; if (f.tp <= 0) { if (KB.rnd() < 0.5) { const q = S.figuren[f.id]; if (q) { q.tot = true; q.notiz.push(`Fiel im Kampf an der Seite von ${h.n}.`); merke(S, 'figur', q.id); } b.freundTot = h.begleiter.n; h.begleiter = null; } else { h.begleiter.tp = 1; b.freundVerletzt = h.begleiter.n; } } } }
    const namen = zaehle(b.gegner.map(n => n.replace(/ \d$/, ''))), rest = Object.values(K.w).filter(w => w.seite === 'feind' && w.tp > 0 && !w.weg).map(w => w.n);
    b.text = { sieg: `${h.n} hat gesiegt über: ${namen}.${b.ergeben.length ? ` Ergeben hat sich: ${b.ergeben.join(', ')}.` : ''}`, flucht: `${h.n} ist entkommen. Noch da: ${rest.join(', ')}.${namen ? ' Gefallen: ' + namen + '.' : ''}`, gefallen: `${h.n} ist im Kampf gegen ${rest.join(', ')} zu Boden gegangen.`, tot: `${h.n} ist gefallen.` }[b.ende] + (b.freundTot ? ` ${b.freundTot} ist dabei gestorben.` : '') + (b.freundVerletzt ? ` ${b.freundVerletzt} ist schwer verletzt.` : '') + ` Zustand der Hauptfigur: ${h.tp} von ${R.mtp(h)} TP.`;
    const zeile = b.ende === 'sieg' ? `Sieg nach ${b.runden} ${b.runden === 1 ? 'Runde' : 'Runden'}` : b.ende === 'flucht' ? 'Entkommen' : 'Du gehst zu Boden'; log(S, 'ergebnis', `${zeile}${b.ep ? ` · +${b.ep} EP` : ''}${b.gold ? ` · +${b.gold} GM` : ''}`); b.stufe = R.bereitFuerStufe(h); return b;
  };
  // Der Held ist gefallen und bleibt als Erinnerung in der Welt
  SP.stirb = S => { const h = S.h; h.status = 'gefallen'; h.tp = 0; h.kampf = null; h.offen = null; h.sterben = null; chronik(S, `${h.n} ist in ${(S.orte[h.ort] || {}).n || 'der Fremde'} gefallen.`); log(S, 'info', `${h.n} ist gefallen. Die Welt erinnert sich.`); };
  Object.assign(SP, { log, chronik, finde, norm, legeOrt, legeFigur, tritt, merke, zaehle });
})(globalThis);
