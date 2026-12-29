// Oberfläche und Spielablauf. Der Spielstand S ist reines JSON, ui hält nur Flüchtiges.
(function (G) {
  const KL = G.KL, R = KL.rules, D = KL.data, A = KL.adventures, art = KL.art, GM = KL.gm, esc = KL.esc, snd = KL.sound;
  const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
  const KEY = 'krumme-laterne-1', ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const ui = { view: 'taverne', tab: 'bogen', sheet: false, busy: false, stream: '', pin: null, act: { typ: 'angriff' }, draft: '', dlg: null, logCamp: null, logN: 0, touched: false };
  const undo = []; let S, timer = null, abort = null, tts = null;

  /* ---------- Spielstand ---------- */
  function fresh() {
    return {
      v: 1, upd: 0, n: 1, rng: { s: (Math.random() * 2 ** 31) | 0 }, heroes: D.fertige.map(o => R.newHero(o)), party: ['h1', 'h2', 'h3'], gold: 40,
      inv: [{ ...D.items.trank, n: 2 }], camp: null, raetsel: { tag: 0, versuche: 0, geloest: false, serie: 0 },
      stat: { wuerfe: 0, summe: 0, krit: 0, patzer: 0, siege: 0 }, set: { ton: true, ki: true, grenzen: '', tempo: 1 }, chronik: []
    };
  }
  const valid = s => s && s.v === 1 && Array.isArray(s.heroes) && s.heroes.length && Array.isArray(s.party) && s.rng;
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (valid(s)) return s; } catch (e) { /* kein Speicher */ } return null; }
  function save() {
    S.upd = Date.now(); if (S.camp && S.camp.log.length > 160) S.camp.log.splice(0, S.camp.log.length - 160);
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* kein Speicher */ }
    cloud.push();
  }
  // Gleicher Stand auf mehreren Geräten, wenn die Seite auf claude.ai läuft
  const cloud = {
    ref: null, t: null, busy: false,
    async init() {
      try {
        const [db, user] = await Promise.all([G.claude.use('db'), G.claude.use('user')]); if (!db || !user) return;
        const id = await user.id(); if (!id) return;
        const ref = db.doc('data/users/' + id + '/stand'), snap = await ref.get();
        if (snap.metadata && snap.metadata.fromCache) return;
        if (snap.exists) {
          const d = snap.data(); let s = null; try { s = JSON.parse(d.json); } catch (e) { /* unlesbar */ }
          if (valid(s) && s.upd > S.upd) {
            if (!ui.touched) { S = s; ui.logCamp = null; ui.view = S.camp ? ui.view : 'taverne'; render(); toast('Spielstand von deinem anderen Gerät geladen.'); }
            else { this.wahl = s; toast('Auf einem anderen Gerät gibt es einen neueren Stand. Du findest ihn im Menü.'); return; }
          }
        }
        this.ref = ref;
      } catch (e) { /* bleibt lokal */ }
    },
    push() { if (!this.ref) return; clearTimeout(this.t); this.t = setTimeout(() => this.flush(), 4000); },
    async flush() { if (this.busy) return this.push(); this.busy = true; try { await this.ref.set({ json: JSON.stringify(S), upd: S.upd }); } catch (e) { this.ref = null; } this.busy = false; }
  };
  const hero = id => S.heroes.find(h => h.id === id);
  const party = () => S.party.map(hero).filter(Boolean);
  const ki = () => GM.available() && S.set.ki;
  const vor = h => h.name.split(' ')[0];
  function mark() { undo.push(JSON.stringify(S)); if (undo.length > 15) undo.shift(); ui.touched = true; }
  function doUndo() {
    if (!undo.length || ui.busy) return;
    clearTimeout(timer); timer = null; S = JSON.parse(undo.pop()); ui.logCamp = null; ui.act = { typ: 'angriff' }; ui.rolling = false; ui.wait = false; if (!S.camp) ui.view = 'taverne';
    save(); render(); toast('Zurückgenommen. Die Würfel fallen beim nächsten Mal genauso.');
  }

  /* ---------- Protokoll und Folgen ---------- */
  const log = e => { S.camp.log.push({ n: S.n++, ...e }); };
  const erz = t => t && log({ k: 'erz', t });
  const info = t => log({ k: 'info', t });
  function epAll(n) {
    if (!n) return; info(`Alle erhalten ${n} Erfahrung.`);
    for (const h of party()) if (R.gainEp(h, n)) { info(`${vor(h)} erreicht Stufe ${h.level}. Der Heldenbogen wartet.`); snd.play('aufstieg'); }
  }
  function gold(n) { if (!n) return; const v = Math.max(-S.gold, n); S.gold += v; if (S.camp && v) info(v > 0 ? `${v} Gold erhalten.` : `${-v} Gold verloren.`); if (v) snd.play('muenze'); }
  function give(it) { R.addItem(S.inv, it); if (S.camp) info(`Im Rucksack: ${it.name}.`); }
  function wound(h, expr) { const n = Math.min(h.hp - 1, R.roll(S.rng, expr).total); h.hp -= n; info(n ? `${vor(h)} verliert ${n} Trefferpunkte.` : `${vor(h)} hält sich nur noch mit Willenskraft auf den Beinen.`); }
  function heil(h, expr) { const n = R.heal(h, R.roll(S.rng, expr).total); if (n) info(`${vor(h)} gewinnt ${n} Trefferpunkte zurück.`); }
  function fakt(t) { const f = S.camp.fakten; if (f.some(x => x.t === t)) return; f.push({ id: S.n++, t }); while (f.length > 60) f.splice(Math.max(0, f.findIndex(x => !x.fest)), 1); }
  function uhr(name, plus, max) {
    const us = S.camp.uhren; let u = us.find(x => x.name === name);
    if (!u) { if (us.length >= 3) us.shift(); us.push(u = { name, stand: 0, max: max || 6 }); }
    const voll = u.stand >= u.max; u.stand = Math.max(0, Math.min(u.max, u.stand + plus));
    if (S.camp.id === 'glocke' && plus > 0) snd.play('glocke');
    if (plus > 0 && !voll) info(u.stand >= u.max ? `${u.name}: ${u.stand} von ${u.max}. Die Uhr ist voll, ab jetzt sind Gegner stärker.` : `${u.name}: ${u.stand} von ${u.max}.`);
  }
  function rast() { for (const h of party()) R.rest(h, false); info('Rast: halbe Trefferpunkte, alle Funken und alles Glück kehren zurück.'); }
  function vorteil() { S.camp.vorteil = true; info('Vorteil: Die nächste Probe würfelt ihr mit zwei W20, der bessere zählt.'); }

  /* ---------- Abenteuer aus dem Buch ---------- */
  const book = () => S.camp.art === 'buch' ? A.glocke : S.camp.buch;
  const scene = () => book().szenen[S.camp.scene];
  const isOpen = (o, i) => !S.camp.used[S.camp.scene + '#' + i] && A.erfuellt(o.wenn, S.camp.flags) && (!o.gold || S.gold >= o.gold);
  const openOpts = () => scene().opt.map((o, i) => ({ o, i })).filter(x => isOpen(x.o, x.i));

  function newCamp(o) {
    if (!party().length) return;
    mark();
    S.camp = { log: [], quests: [], uhren: [], fakten: [], flags: {}, used: {}, vorteil: false, probe: null, kampf: null, ende: null, offen: null, opts: [], seed: R.die(S.rng, 9999), ort: '', ...o };
    ui.view = 'spiel'; ui.logCamp = null; ui.act = { typ: 'angriff' }; ui.pin = null; closeDlg();
  }
  function startBook(b, kind) {
    newCamp({ art: kind, id: b.id, name: b.name, kulisse: b.kulisse, buch: kind === 'streif' ? b : null });
    S.camp.quests.push({ ...b.auftrag, status: 'aktiv' }); S.camp.uhren.push({ name: b.uhr.name, stand: 0, max: b.uhr.max });
    enter(b.start); commit();
  }
  function enter(id) {
    const c = S.camp; c.scene = id; const s = scene();
    if (c.ort !== s.ort) log({ k: 'titel', t: s.ort }); c.ort = s.ort; c.kulisse = s.kulisse; c.seed = R.die(S.rng, 9999);
    erz(s.text.join('\n\n')); if (s.eff) effect(s.eff);
    if (s.ende) finish(s);
  }
  function effect(e, h) {
    if (!e) return; const c = S.camp;
    erz(e.t); Object.assign(c.flags, e.f || {});
    if (e.gold) gold(e.gold); if (e.item) give(D.items[e.item]);
    if (e.schaden) wound(h || R.pick(S.rng, party()), e.schaden); if (e.alle) party().forEach(x => wound(x, e.alle));
    if (e.heil) party().forEach(x => heil(x, e.heil)); if (e.rast) rast();
    if (e.uhr) uhr(book().uhr.name, e.uhr, book().uhr.max); if (e.merk) fakt(e.merk); if (e.vorteil) vorteil(); if (e.ep) epAll(e.ep);
    if (e.kampf) fight(e.kampf); else if (e.z) enter(e.z);
  }
  function finish(s) {
    const c = S.camp, l = s.lohn;
    if (l.gold) gold(l.gold); if (l.item) give(D.items[l.item]); if (l.narbe) { const h = party()[0]; h.narben.push(l.narbe); info(`${vor(h)} trägt etwas mit nach Hause: ${l.narbe}.`); } epAll(l.ep);
    c.quests[0].status = s.ende === 'verloren' ? 'gescheitert' : 'erledigt'; ending(s.ende, s.fazit);
  }
  function ending(art, fazit) { S.camp.ende = { art, fazit }; S.chronik.unshift({ name: S.camp.name, fazit, wann: new Date().toLocaleDateString('de-DE') }); S.chronik.length = Math.min(S.chronik.length, 30); }

  /* ---------- Proben ---------- */
  function propose(p) { S.camp.probe = { roll: null, adv: S.camp.vorteil || !!p.adv, ...p }; }
  function chooseHero(skill) { return ui.pin && hero(ui.pin) && S.party.includes(ui.pin) ? hero(ui.pin) : R.bestHero(party(), skill); }
  function rollProbe(again) {
    const p = S.camp.probe; if (!p || (p.roll && !again)) return;
    const h = hero(p.held), m = R.checkParts(h, p.skill, party());
    if (again) { if (h.glueck < 1) return; h.glueck--; } else mark();
    const a = R.die(S.rng, 20), b = p.adv ? R.die(S.rng, 20) : null, d = Math.max(a, b || 0);
    p.roll = { a, b, d, mod: m.mod, total: d + m.mod, grade: R.grade(d, m.mod, p.sg) };
    S.camp.vorteil = false; S.stat.wuerfe++; S.stat.summe += d; if (d === 20) S.stat.krit++; if (d === 1) S.stat.patzer++;
    snd.play('wurf'); save();
    if (ruhig.matches) { settled(); return; }
    ui.rolling = true; render();
    const t0 = Date.now(), spin = setInterval(() => {
      const el = $('.probe .d20 text'); if (el) el.textContent = 1 + Math.floor(Math.random() * 20);
      if (Date.now() - t0 > 850 || !ui.rolling) { clearInterval(spin); if (ui.rolling) settled(); }
    }, 70);
  }
  function settled() { ui.rolling = false; const p = S.camp && S.camp.probe; render(); if (p && p.roll) snd.play(['krit', 'ok', 'preis'].includes(p.roll.grade) ? 'erfolg' : 'fehl'); const b = $('[data-a=annehmen]'); if (b) b.focus({ preventScroll: true }); }
  function accept() {
    const c = S.camp, p = c.probe; if (!p || !p.roll || ui.rolling) return;
    const h = hero(p.held), r = p.roll, gr = r.grade, good = gr === 'krit' || gr === 'ok'; c.probe = null;
    if (p.text) log({ k: 'held', w: vor(h), id: h.id, t: p.text });
    log({ k: 'wurf', name: vor(h), skill: p.skill, d: r.d, mod: r.mod, total: r.total, sg: p.sg, grade: gr });
    if (gr === 'krit' && h.funken < R.maxFunken(h) && !c.kampf) { h.funken++; info(`Eine 20! ${vor(h)} gewinnt einen Funken.`); }
    const s = p.src;
    if (s.art === 'opt') {
      const o = scene().opt[s.i]; c.used[c.scene + '#' + s.i] = 1;
      const e = good ? o.ok : gr === 'preis' ? (o.pr || { ...o.ok, schaden: o.ok.schaden || '1d4' }) : o.fe;
      effect(gr === 'preis' && !o.pr ? { ...e, t: (e.t || '') + '\n\nGanz ohne Kratzer geht es nicht ab.' } : e, h);
    } else if (s.art === 'frei') {
      const T = GM.FREI; c.used[c.scene + '#frei'] = (c.used[c.scene + '#frei'] || 0) + 1;
      if (good) { erz(s.ok || R.pick(S.rng, T.ok)); vorteil(); }
      else if (gr === 'preis') { erz(s.pr || R.pick(S.rng, T.pr)); wound(h, '1d4'); vorteil(); }
      else { erz(s.fe || R.pick(S.rng, T.fe)); if (gr === 'patzer') wound(h, '1d6'); uhr(book().uhr.name, 1, book().uhr.max); }
    } else if (s.art === 'gm') { gmTurn({ art: 'aktion', heldId: h.id, text: p.text, wurf: { skill: p.skill, total: r.total, sg: p.sg, grade: gr } }); return; }
    else if (s.art === 'idee') { const f = good || gr === 'preis'; if (f ? s.ok : s.fe) log({ k: 'kampf', t: f ? s.ok : s.fe }); act({ typ: 'idee', ziel: s.ziel, wirkung: s.wirkung, grade: gr }, true); return; }
    else if (s.art === 'flucht') { act({ typ: 'flucht', grade: gr }, true); return; }
    commit();
  }

  /* ---------- Handeln ---------- */
  function takeOption(i) {
    if (ui.busy || S.camp.probe) return;
    if (S.camp.art === 'frei') {
      const o = S.camp.opts[i]; if (!o) return;
      if (o.skill) { const h = chooseHero(o.skill); propose({ held: h.id, skill: o.skill, sg: o.sg, text: o.t, src: { art: 'gm' } }); render(); return; }
      mark(); const h = chooseHero('ueberzeugen'); log({ k: 'held', w: vor(h), id: h.id, t: o.t }); gmTurn({ art: 'aktion', heldId: h.id, text: o.t }); return;
    }
    const o = scene().opt[i]; if (!o || !isOpen(o, i)) return;
    if (o.p) { const h = chooseHero(o.p[0]); propose({ held: h.id, skill: o.p[0], sg: o.p[1], text: o.t, src: { art: 'opt', i } }); render(); return; }
    mark(); const h = chooseHero('ueberzeugen'); log({ k: 'held', w: vor(h), id: h.id, t: o.t });
    if (o.eff) { if (!o.eff.z) S.camp.used[S.camp.scene + '#' + i] = 1; effect(o.eff, h); } else enter(o.z);
    commit();
  }
  async function freeText(text) {
    text = text.trim(); if (!text || ui.busy || S.camp.probe) return;
    const c = S.camp;
    if (c.kampf) return stuntText(text);
    if (c.art === 'frei') {
      if (!ki()) return toast('Freies Spiel braucht Claude als Spielleitung.');
      const h = ui.pin && hero(ui.pin) || party()[0], j = await busy('Die Spielleitung wägt ab …', s => GM.judge(S, h, text, s));
      if (j === false || S.camp !== c) return; ui.draft = '';
      if (j && j.probe) { const w = ui.pin ? h : R.bestHero(party(), j.skill); propose({ held: w.id, skill: j.skill, sg: j.sg, adv: j.vorteil, text, grund: j.grund, einsatz: j.einsatz, src: { art: 'gm' } }); return render(); }
      mark(); log({ k: 'held', w: vor(h), id: h.id, t: text }); return gmTurn({ art: 'aktion', heldId: h.id, text });
    }
    const open = openOpts();
    if ((c.used[c.scene + '#frei'] || 0) >= 2) { const m = GM.matchOption(text, open.map(x => x.o.t)); if (m >= 0) { ui.draft = ''; return takeOption(open[m].i); } return toast('Hier habt ihr schon zweimal improvisiert. Jetzt muss eine Entscheidung her.'); }
    let j = null;
    if (ki()) { j = await busy('Die Spielleitung wägt ab …', s => GM.improvise(S, party()[0], text, { text: scene().text.join(' '), opt: open.map(x => x.o) }, s)); if (j === false || S.camp !== c) return; }
    ui.draft = '';
    if (!j) { const m = GM.matchOption(text, open.map(x => x.o.t)), g = GM.guess(text); j = m >= 0 ? { weg: m } : { weg: null, skill: g.skill, sg: 12 }; }
    if (j.weg !== null) return takeOption(open[j.weg].i);
    const h = chooseHero(j.skill); propose({ held: h.id, skill: j.skill, sg: j.sg, text, src: { art: 'frei', ok: j.ok, pr: j.pr, fe: j.fe } }); render();
  }
  async function busy(label, fn) {
    if (ui.busy) return false;
    ui.busy = label; ui.stream = ''; abort = new AbortController(); renderDock();
    try { return await fn(abort.signal); } catch (e) {
      const m = { not_granted: 'Claude ist für diese Seite nicht freigegeben. Buch und Streifzüge funktionieren trotzdem.', rate_limited: 'Claude braucht eine Pause. Versuch es gleich noch einmal.' }[e && e.code];
      if (!(abort && abort.signal.aborted)) toast(m || 'Die Spielleitung hat den Faden verloren. Versuch es noch einmal.'); return false;
    } finally { ui.busy = false; abort = null; render(); }
  }
  // Eine Runde im freien Spiel. „offen“ bleibt gespeichert, bis die Erzählung da ist.
  async function gmTurn(was) {
    const c = S.camp; c.offen = was; c.opts = []; save();
    const arg = was.heldId ? { ...was, held: hero(was.heldId) } : was;
    render();
    const t = await busy('Claude erzählt …', s => GM.narrate(S, arg, txt => { ui.stream = txt; streamView(); }, s));
    ui.stream = '';
    if (S.camp !== c) return;
    if (!t) { if (t === null) toast('Die Antwort war unlesbar. Versuch es noch einmal.'); return render(); }
    c.offen = null;
    if (t.ort && t.ort !== c.ort) { log({ k: 'titel', t: t.ort }); c.ort = t.ort; c.seed = R.die(S.rng, 9999); }
    if (t.kulisse) c.kulisse = t.kulisse;
    erz(t.text);
    const each = (l, f) => l.forEach(x => (x.held === 'alle' ? party() : [hero(x.held)]).forEach(h => f(h, x.wurf)));
    each(t.schaden, wound); each(t.heilung, heil); gold(t.gold); t.gegenstaende.forEach(give);
    t.verliert.forEach(n => { if (R.takeItem(S.inv, n)) info(`Verloren: ${n}.`); });
    if (t.rast) rast(); if (t.uhr) uhr(t.uhr.name, t.uhr.plus, t.uhr.max); t.merken.forEach(fakt); if (t.vorteil) vorteil();
    if (t.auftrag) { const q = c.quests.find(x => x.titel === t.auftrag.titel); if (q) Object.assign(q, t.auftrag, { ziel: t.auftrag.ziel || q.ziel }); else { c.quests.push(t.auftrag); info(`Auftrag: ${t.auftrag.titel}.`); } }
    epAll(t.ep); c.opts = t.optionen.length ? t.optionen : [{ t: 'Sich in Ruhe umsehen', skill: 'wahrnehmung', sg: 11 }, { t: 'Vorsichtig weitergehen', skill: null, sg: 0 }];
    if (t.gegner.length && was.art !== 'kampf') fight({ gegner: t.gegner });
    else if (t.ende) ending(t.ende, c.quests.filter(q => q.status !== 'aktiv').map(q => q.titel).join(', ') || 'Die Geschichte ist erzählt.');
    commit();
  }

  /* ---------- Kampf ---------- */
  function fight(k) {
    const ps = party(), lv = Math.round(ps.reduce((a, h) => a + h.level, 0) / ps.length);
    const e = R.scaleEnemies(k.gegner.map((x, i) => k.namen ? { art: x, name: k.namen[i] } : x), ps.length, lv);
    if (S.camp.uhren.some(u => u.stand >= u.max)) e.forEach(x => { x.max = Math.round(x.max * 1.2); x.att++; });
    S.camp.kampf = { c: R.startCombat(S.rng, ps, e), sieg: k.sieg || null, flucht: k.flucht || null }; ui.act = { typ: 'angriff' };
    log({ k: 'kampf', t: 'Kampf! ' + e.map(x => x.name).join(', ') + '.', kopf: 1 });
  }
  const evText = e => {
    const u = S.camp.kampf.c.units, n = i => u[i].name;
    if (e.k === 'wurf') return `${n(e.id)} ${e.crit ? 'trifft kritisch' : e.hit ? 'trifft' : 'verfehlt'}: ${n(e.ziel)} mit ${e.name} (${e.d}${e.mod < 0 ? '−' : '+'}${Math.abs(e.mod)} gegen ${e.gegen})`;
    if (e.k === 'schaden') return `${n(e.id)} verliert ${e.n} TP`; if (e.k === 'faellt') return u[e.id].side === 'held' ? `${n(e.id)} geht zu Boden` : `${n(e.id)} ist besiegt`;
    if (e.k === 'heilung') return `${n(e.id)} gewinnt ${e.n} TP`; if (e.k === 'status') return `${n(e.id)} ist ${D.statusName[e.st]}`; return e.t.replace(/\.$/, '');
  };
  function act(a, marked) {
    const k = S.camp && S.camp.kampf; if (!k || (ui.busy && !marked)) return;
    const c = k.c, u = R.current(c); if (u.side !== 'held') return;
    const h = hero(u.id); if (!marked) mark();
    if (a.typ === 'trank') { a.item = S.inv.find(i => i.name === a.name); if (!a.item) { undo.pop(); return; } }
    const ev = R.heroAct(S.rng, c, h, a);
    if (!ev) { undo.pop(); return toast('Das geht gerade nicht.'); }
    if (a.typ === 'trank') R.takeItem(S.inv, a.name);
    ui.act = { typ: 'angriff' }; ui.touched = true; after(ev);
  }
  function after(ev) {
    const k = S.camp.kampf, c = k.c, res = R.outcome(c);
    if (ev.length) log({ k: 'kampf', t: ev.map(evText).join('. ') + '.' });
    if (res) { save(); render(); fx(ev); ui.wait = true; timer = setTimeout(() => { timer = null; ui.wait = false; endFight(res); }, ruhig.matches ? 0 : 900); return; }
    save(); render(); fx(ev);
  }
  function endFight(res) {
    const camp = S.camp; if (!camp || !camp.kampf) return; const k = camp.kampf, c = k.c, ps = party(), f = R.finishCombat(S.rng, c, ps); camp.kampf = null;
    const NARBEN = ['Ein Schnitt über der Braue', 'Hinkt, wenn Regen kommt', 'Ein fehlendes Stück Ohr', 'Zuckt bei plötzlichen Geräuschen', 'Eine Brandnarbe am Unterarm', 'Ein Zahn aus Holz'];
    for (const id of f.gefallen) { const h = hero(id); if (h.narben.length < 4 && R.die(S.rng, 3) === 1) { const n = R.pick(S.rng, NARBEN.filter(x => !h.narben.includes(x))); h.narben.push(n); info(`${vor(h)} behält eine Narbe: ${n}.`); } }
    if (res === 'sieg') { S.stat.siege++; info(`Sieg in ${c.round} ${c.round === 1 ? 'Runde' : 'Runden'}. Alle erhalten ${f.ep} Erfahrung.`); gold(f.gold); f.ups.forEach(id => info(`${vor(hero(id))} erreicht Stufe ${hero(id).level}. Der Heldenbogen wartet.`)); snd.play(f.ups.length ? 'aufstieg' : 'erfolg'); }
    if (camp.art !== 'frei') { enter(res === 'sieg' ? k.sieg : res === 'flucht' ? k.flucht : 'niederlage'); return commit(); }
    if (res === 'niederlage') { gold(-Math.ceil(S.gold * .25)); ps.forEach(h => { h.hp = Math.max(1, Math.round(R.maxHp(h) / 3)); }); }
    const t = { sieg: `Sieg der Gruppe nach ${c.round} Runden.`, flucht: 'Die Gruppe ist geflohen, die Gegner leben noch.', niederlage: 'Die Gruppe wurde besiegt, aber niemand ist gestorben. Sie erwacht in einer schlechteren Lage.' }[res] + (f.gefallen.length ? ' Zu Boden gingen: ' + f.gefallen.map(i => vor(hero(i))).join(', ') + '.' : '');
    save(); gmTurn({ art: 'kampf', res, t });
  }
  async function stuntText(text) {
    const c = S.camp.kampf.c, u = R.current(c); if (u.side !== 'held') return;
    const h = hero(u.id), foes = R.side(c, 'gegner').filter(R.alive), low = text.toLowerCase();
    const ziel = foes.find(f => low.includes(f.name.toLowerCase().split(' ')[0].slice(0, 6))) || foes.find(f => f.row === 'vorn') || foes[0];
    let j = null; if (ki()) { j = await busy('Die Spielleitung wägt ab …', s => GM.stunt(S, h, text, ziel.name, s)); if (j === false) return; }
    if (!j) { const g = GM.guess(text); j = { skill: g.known ? g.skill : 'athletik', sg: 13, wirkung: g.wirkung }; }
    ui.draft = ''; propose({ held: h.id, skill: j.skill, sg: j.sg, text, einsatz: 'Wirkung bei Erfolg: ' + { schaden: '2W6 Schaden', betaeubt: ziel.name + ' verliert den nächsten Zug', geschwaecht: ziel.name + ' trifft schlechter', schutz: 'die Gruppe ist schwerer zu treffen' }[j.wirkung] + '.', src: { art: 'idee', ziel: ziel.id, wirkung: j.wirkung, ok: j.ok, fe: j.fe } }); render();
  }
  function flee() {
    const c = S.camp.kampf.c, h = hero(R.current(c).id), foes = R.side(c, 'gegner').filter(R.alive), sk = R.skillMod(h, 'akrobatik') >= R.skillMod(h, 'athletik') ? 'akrobatik' : 'athletik';
    propose({ held: h.id, skill: sk, sg: 9 + foes.length + (foes.some(f => f.boss) ? 2 : 0), text: 'Alle raus hier!', einsatz: 'Bei Erfolg entkommt die ganze Gruppe.', src: { art: 'flucht' } }); render();
  }
  // Gegnerzüge laufen von selbst, auch nach einem Neuladen
  function pump() {
    const k = S.camp && S.camp.kampf; if (!k || timer || ui.view !== 'spiel' || ui.busy) return;
    const res = R.outcome(k.c); if (res) { timer = setTimeout(() => { timer = null; ui.wait = false; endFight(res); }, 300); return; }
    if (R.current(k.c).side !== 'gegner') return;
    timer = setTimeout(() => { timer = null; const ev = R.enemyAct(S.rng, k.c); if (S.camp && S.camp.kampf === k) after(ev); }, (ruhig.matches ? 250 : 1000) / S.set.tempo);
  }
  function fx(ev) {
    let i = 0;
    for (const e of ev) {
      if (e.k === 'wurf' && !e.hit) snd.play('daneben'); if (e.k === 'schaden') snd.play('treffer'); if (e.k === 'heilung') snd.play('heilung');
      const id = e.k === 'wurf' ? (e.hit ? null : e.ziel) : e.id, el = id && document.querySelector(`[data-u="${id}"]`); if (!el || !['wurf', 'schaden', 'heilung', 'status'].includes(e.k)) continue;
      const s = document.createElement('b'); s.className = 'float ' + e.k; s.style.animationDelay = i++ * 110 + 'ms';
      s.textContent = e.k === 'wurf' ? 'daneben' : e.k === 'schaden' ? '−' + e.n : e.k === 'heilung' ? '+' + e.n : D.statusName[e.st]; el.append(s); setTimeout(() => s.remove(), 1500 + i * 110);
      if (e.k === 'schaden') { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 400); }
    }
  }
  function commit() { save(); render(); }

  /* ---------- Darstellung: Bausteine ---------- */
  const sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
  const w = e => String(e).replace(/d(?=\d)/g, 'W');
  const bar = (v, m, cls) => `<span class="bar ${cls || ''}"><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></span>`;
  const btn = (a, label, o) => `<button type="button" data-a="${a}"${o && o.v !== undefined ? ` data-v="${esc(o.v)}"` : ''} class="${(o && o.c) || 'b'}"${o && o.off ? ' disabled' : ''}${o && o.x ? ' ' + o.x : ''}>${label}</button>`;
  const clock = u => { const n = u.max, p = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2, b = (i + 1) / n * 2 * Math.PI - Math.PI / 2, P = (t, r) => `${(16 + r * Math.cos(t)).toFixed(2)} ${(16 + r * Math.sin(t)).toFixed(2)}`; return `<path d="M16 16L${P(a, 14)}A14 14 0 0 1 ${P(b, 14)}Z" class="${i < u.stand ? 'on' : ''}"/>`; }).join(''); return `<span class="uhr" title="Wenn die Uhr voll ist, werden Gegner stärker"><svg viewBox="0 0 32 32" aria-hidden="true">${p}</svg>${esc(u.name)} ${u.stand}/${n}</span>`; };
  function itemText(i) {
    if (i.typ === 'waffe') return `${w(i.die)}${i.bonus ? sign(i.bonus) : ''} Schaden, ${D.attrs[i.attr]}, ${i.fern ? 'Fernkampf' : 'Nahkampf'}`;
    if (i.typ === 'ruestung') return `+${i.bonus} Verteidigung${i.maxGew !== undefined ? `, höchstens ${i.maxGew} Gewandtheit` : ''}`;
    if (i.typ === 'trank') return `Heilt ${w(i.heil)}`; if (i.typ === 'talisman') return `+${i.bonus} auf ${D.skills[i.skill].name}`; return i.text || 'Wer weiß, wozu es gut ist';
  }
  function sheet(h) {
    const k = R.klasse(h), wp = R.weapon(h);
    return `<div class="bogen"><div class="kopf">${art.portrait(h)}<div><h3>${esc(h.name)}</h3><p>${D.voelker[h.volk].name}, ${esc(k.name)}, Stufe ${h.level}</p>
<div class="tp"><span>Trefferpunkte <b>${h.hp}/${R.maxHp(h)}</b></span>${bar(h.hp, R.maxHp(h))}</div><div class="tp"><span>Erfahrung <b>${h.ep}/${R.epFor(h.level)}</b></span>${bar(h.ep, R.epFor(h.level), 'ep')}</div></div></div>
${h.punkte ? btn('aufstieg', `Aufstieg wählen (${h.punkte})`, { v: h.id, c: 'b haupt breit' }) : ''}
<dl class="werte">${Object.keys(D.attrs).map(a => `<div><dt>${D.attrs[a]}</dt><dd>${sign(h.attr[a])}</dd></div>`).join('')}</dl>
<div class="felder"><span>Verteidigung <b>${R.defense(h)}</b></span><span>Funken <b>${h.funken}/${R.maxFunken(h)}</b></span><span>Glück <b>${h.glueck}/${R.maxGlueck(h)}</b></span></div>
<h4>Ausrüstung</h4><ul class="zeilen"><li><b>${esc(wp.name)}</b> Angriff ${sign(R.attackMod(h))}, ${w(R.damageExpr(h))} Schaden</li>${h.gear.ruestung ? `<li><b>${esc(h.gear.ruestung.name)}</b> ${itemText(h.gear.ruestung)}</li>` : ''}${h.gear.talisman ? `<li><b>${esc(h.gear.talisman.name)}</b> ${itemText(h.gear.talisman)}</li>` : ''}</ul>
<h4>Fähigkeiten</h4><ul class="zeilen">${h.abilities.map(a => `<li><b>${D.abilities[a].name}</b> (${D.abilities[a].kosten} ${D.abilities[a].kosten > 1 ? 'Funken' : 'Funke'}) ${D.abilities[a].text}</li>`).join('')}</ul>
<h4>Fertigkeiten</h4><ul class="fert">${Object.keys(D.skills).map(s => `<li class="${h.skills.includes(s) ? 'geuebt' : ''}"><span>${D.skills[s].name}</span><b>${sign(R.skillMod(h, s))}</b></li>`).join('')}</ul>
${h.bio ? `<h4>Vorgeschichte</h4><p>${esc(h.bio)}</p>` : ''}${h.narben.length ? `<h4>Narben</h4><p>${h.narben.map(esc).join('. ')}.</p>` : ''}</div>`;
  }
  function bag(canUse) {
    if (!S.inv.length) return '<p class="leer">Der Rucksack ist leer. Pitter in der Taverne ändert das gern.</p>';
    return `<ul class="sack">${S.inv.map(i => `<li><div><b>${esc(i.name)}${i.n > 1 ? ' ×' + i.n : ''}</b><small>${esc(itemText(i))}</small></div>${canUse && ['waffe', 'ruestung', 'talisman'].includes(i.typ) ? btn('anlegen', 'Anlegen', { v: i.name }) : ''}${canUse && i.typ === 'trank' ? btn('trinken', 'Trinken', { v: i.name }) : ''}</li>`).join('')}</ul>${canUse ? `<p class="leise">Gilt für ${esc(vor(shown()))}. Oben in der Gruppe wechselst du die Person.</p>` : ''}`;
  }
  const shown = () => hero(ui.show) && S.party.includes(ui.show) ? hero(ui.show) : party()[0];

  /* ---------- Darstellung: Taverne ---------- */
  const ORTE = [['kamin', 'Kaminschrat Ruß', 'Rätsel des Tages', 12.5, 20], ['theke', 'Wirtin Morle', 'Rasten und Gerüchte', 47.6, 9], ['brett', 'Schwarzes Brett', 'Abenteuer', 69, 18], ['laden', 'Pitter Siebensack', 'Kaufen und verkaufen', 88, 18], ['tisch', 'Euer Tisch', 'Heldinnen und Helden', 46, 83], ['siebzehn', 'Baronin Lotte', 'Um Gold würfeln', 86.5, 91]];
  function tavernView() {
    const c = S.camp, ps = party();
    return `<div class="szene-rahmen" tabindex="0" aria-label="Schankraum, seitlich verschiebbar"><div class="szene">${art.tavern(ps)}${ORTE.map(([a, n, t, x, y]) => `<button type="button" class="schild" data-a="ort" data-v="${a}" style="left:${x}%;top:${y}%"><b>${n}</b><span>${t}</span></button>`).join('')}</div></div>
<div class="tresen"><div class="runde">${ps.map(h => `<button type="button" class="kopfchip" data-a="ort" data-v="tisch">${art.portrait(h)}<span><b>${esc(vor(h))}</b><small>${esc(R.klasse(h).name)} ${h.level}</small>${bar(h.hp, R.maxHp(h))}</span>${h.punkte ? '<em>Aufstieg</em>' : ''}</button>`).join('')}</div>
<div class="los">${c ? `<p>${c.ende ? 'Abgeschlossen' : 'Euer laufendes Abenteuer'}: <b>${esc(c.name)}</b></p>${btn('weiter', c.ende ? 'Ausgang ansehen' : 'Weiterspielen', { c: 'b haupt gross' })}` : `<p>Morle nickt zum Brett hinüber: „Da hängt Arbeit. In Schlick läutet eine Glocke, die es nicht mehr gibt.“</p>${btn('glocke', 'Zur Glocke aufbrechen', { c: 'b haupt gross' })}`}${btn('ort', 'Andere Abenteuer', { v: 'brett', c: 'b gross' })}</div></div>`;
  }

  /* ---------- Darstellung: Spiel ---------- */
  const GRAD = { krit: 'Glänzender Erfolg', ok: 'Erfolg', preis: 'Erfolg mit Preis', fehl: 'Fehlschlag', patzer: 'Patzer' };
  const absatz = t => esc(t).split(/\n\s*\n|\n/).map(p => `<p>${p}</p>`).join('');
  function entry(e) {
    if (e.k === 'titel') return `<h2 class="ort">${esc(e.t)}</h2>`; if (e.k === 'erz') return `<div class="erz">${absatz(e.t)}</div>`;
    if (e.k === 'held') return `<p class="tat">${hero(e.id) ? art.portrait(hero(e.id), { cls: 'mini' }) : ''}<span><b>${esc(e.w)}</b> ${esc(e.t)}</span></p>`;
    if (e.k === 'wurf') return `<p class="wurf ${e.grade}">${art.d20(e.d)}<span><b>${GRAD[e.grade]}</b> ${esc(e.name)}, ${D.skills[e.skill].name}: ${e.d} ${sign(e.mod)} = ${e.total} gegen ${e.sg}</span></p>`;
    if (e.k === 'kampf') return `<p class="kampfzeile${e.kopf ? ' kopfz' : ''}">${esc(e.t)}</p>`; return `<p class="info">${esc(e.t)}</p>`;
  }
  function playView() {
    return `<div class="spiel${ui.sheet ? ' bogen-auf' : ''}"><section class="buehne" id="buehne"></section><nav class="gruppe" id="gruppe" aria-label="Gruppe"></nav><section class="log" id="log" aria-live="polite" tabindex="0" aria-label="Erzählung"></section><section class="dock" id="dock"></section><aside class="seite" id="seite"></aside></div>`;
  }
  function renderPlay() {
    if (!$('#log')) { app.innerHTML = playView(); ui.logCamp = null; }
    $('.spiel').classList.toggle('bogen-auf', ui.sheet); $('.spiel').classList.toggle('im-kampf', !!S.camp.kampf);
    renderStage(); renderParty(); renderLog(); renderDock(); renderSide(); pump();
  }
  function renderStage() {
    const c = S.camp, key = c.kulisse + c.seed + !!c.kampf, el = $('#buehne');
    if (el.dataset.key !== key || !el.firstChild) { el.dataset.key = key; el.innerHTML = `${art.landscape(c.kulisse, c.seed)}<div class="feld"></div><div class="tafel"></div>`; }
    el.querySelector('.tafel').innerHTML = `<b>${esc(c.ort || c.name)}</b>${c.uhren.map(clock).join('')}${c.vorteil ? '<span class="vort">Vorteil</span>' : ''}`;
    const f = el.querySelector('.feld'); if (!c.kampf) { f.innerHTML = ''; return; }
    const k = c.kampf.c, cur = R.current(k), h = cur.side === 'held' ? hero(cur.id) : null, tg = h && !c.probe && !ui.wait ? R.validTargets(k, h, ui.act) || [] : [];
    const col = (s, r, n) => { const us = R.side(k, s).filter(u => u.row === r); return `<div class="reihe" style="flex:${us.length > 2 ? 2 : us.length ? 1.1 : .45}"><small>${n}</small>${us.map(u => {
      const can = tg.includes(u.id); let ch = '';
      if (can && s === 'gegner') { const a = ui.act.typ === 'faehigkeit' ? D.abilities[ui.act.id] : null; ch = R.hitOdds((a ? R.abilityAtt(h, a) : R.attackMod(h)) + R.attBonus(cur), u) + ' %'; if (cur.status.verborgen) ch = 'kritisch'; }
      const p = u.side === 'gegner' && u.plan && u.hp > 0 && !ui.wait ? `<span class="plan${u.plan.art !== 'angriff' ? ' gross' : ''}">${esc(u.plan.name)}${u.plan.ziel && k.units[u.plan.ziel] ? ' → ' + esc(k.units[u.plan.ziel].name) : u.plan.art === 'alle' ? ' → alle' : ''}</span>` : '';
      return `<button type="button" class="figur ${u.hp ? '' : 'tot'} ${u.id === cur.id ? 'dran' : ''} ${can ? 'ziel' : ''}" data-u="${u.id}" data-a="ziel" data-v="${u.id}"${can ? '' : ' aria-disabled="true"'}>${p}${s === 'held' ? art.portrait(hero(u.id)) : art.monster(u.art, u.name)}<span class="nm">${esc(u.name)}</span>${bar(u.hp, u.max)}<span class="tpz">${u.hp}/${u.max}</span>${ch ? `<span class="ch">${ch}</span>` : ''}<span class="st">${Object.keys(u.status).filter(x => x !== 'standfest').map(x => `<i class="${x}" title="${D.statusHilfe[x]}">${D.statusName[x]}</i>`).join('')}</span></button>`;
    }).join('')}</div>`; };
    f.innerHTML = col('held', 'hinten', 'Hinten') + col('held', 'vorn', 'Vorn') + col('gegner', 'vorn', 'Vorn') + col('gegner', 'hinten', 'Hinten');
  }
  function renderParty() {
    const s = shown();
    $('#gruppe').innerHTML = S.camp.kampf ? '' : party().map(h => `<button type="button" class="kopfchip ${ui.pin === h.id ? 'fest' : ''} ${s.id === h.id ? 'gezeigt' : ''}" data-a="person" data-v="${h.id}" aria-pressed="${ui.pin === h.id}">${art.portrait(h)}<span><b>${esc(vor(h))}</b>${bar(h.hp, R.maxHp(h))}<small>${h.hp}/${R.maxHp(h)}</small></span>${h.punkte ? '<em>Aufstieg</em>' : ''}</button>`).join('') + btn('seite', 'Bogen', { c: 'b seitenknopf' });
  }
  function renderLog() {
    const el = $('#log'), c = S.camp, id = c.name + c.log[0]?.n;
    if (ui.logCamp !== id) { el.innerHTML = c.log.slice(-60).map(entry).join(''); ui.logCamp = id; ui.logN = c.log.at(-1)?.n || 0; el.scrollTop = el.scrollHeight; if (c.log.length < 6) el.scrollTop = 0; return; }
    const neu = c.log.filter(e => e.n > ui.logN); el.querySelector('.strom')?.remove(); if (!neu.length) return;
    const box = document.createElement('div'); box.className = 'neu'; box.innerHTML = neu.map(entry).join(''); el.append(box); ui.logN = neu.at(-1).n;
    if (c.kampf) el.scrollTop = el.scrollHeight; else el.scrollTo({ top: Math.min(el.scrollHeight, box.offsetTop - 10), behavior: ruhig.matches ? 'auto' : 'smooth' });
  }
  function streamView() {
    const el = $('#log'); if (!el || !ui.stream) return; let s = el.querySelector('.strom');
    if (!s) { s = document.createElement('div'); s.className = 'erz strom'; el.append(s); el.scrollTo({ top: s.offsetTop - 10 }); }
    s.innerHTML = absatz(ui.stream);
  }
  function probeCard(p) {
    const h = hero(p.held), m = R.checkParts(h, p.skill, party()), o = R.odds(m.mod, p.sg, p.adv), r = p.roll, done = r && !ui.rolling;
    return `<div class="probe ${done ? r.grade : ''}"><div class="wuerfel ${ui.rolling ? 'rollt' : ''}">${art.d20(done ? r.d : r ? '' : 20)}${done && r.b ? `<small>${r.a} und ${r.b}</small>` : ''}</div><div class="was"><h3>${done ? GRAD[r.grade] : `${esc(vor(h))}: ${D.skills[p.skill].name} gegen ${p.sg}`}</h3>
${done ? `<p>${r.d} ${sign(r.mod)} = <b>${r.total}</b> gegen ${p.sg}</p>` : `<p>„${esc(p.text)}“</p><p class="teile">${m.parts.map(x => `<span>${esc(x.n)} ${sign(x.v)}</span>`).join('')}${p.adv ? '<span class="vort">Vorteil: 2 W20</span>' : ''}</p>${p.grund || p.einsatz ? `<p class="leise">${esc([p.grund, p.einsatz].filter(Boolean).join(' '))}</p>` : ''}
<div class="chance" role="img" aria-label="Erfolg ${o.ok} Prozent, Erfolg mit Preis ${o.preis} Prozent, Fehlschlag ${o.fehl} Prozent"><i class="ok" style="flex:${o.ok}">${o.ok} %</i>${o.preis ? `<i class="pr" style="flex:${o.preis}">${o.preis} %</i>` : ''}<i class="fe" style="flex:${o.fehl}">${o.fehl} %</i></div><p class="legende"><span>gelingt</span>${o.preis ? '<span>gelingt mit Preis</span>' : ''}<span>misslingt</span></p>`}
<div class="knoepfe">${ui.rolling ? '' : done ? btn('annehmen', 'Weiter', { c: 'b haupt gross' }) + (h.glueck && !['krit', 'ok'].includes(r.grade) ? btn('glueck', `Glück einsetzen und neu würfeln (${h.glueck})`, { c: 'b gross' }) : '') : btn('wuerfeln', 'Würfeln', { c: 'b haupt gross' }) + btn('lassen', 'Doch nicht', { c: 'b gross' })}</div></div></div>`;
  }
  const freeForm = (ph, off) => `<form class="frei" data-f="frei"><input id="frei-text" name="t" autocomplete="off" maxlength="400" placeholder="${esc(ph)}" aria-label="Eigene Handlung" value="${esc(ui.draft)}"${off ? ' disabled' : ''}><button class="b haupt"${off ? ' disabled' : ''}>Handeln</button></form>`;
  function renderDock() {
    const el = $('#dock'); if (!el) return; const c = S.camp, focus = document.activeElement && document.activeElement.id === 'frei-text';
    let html;
    if (ui.busy) html = `<div class="warte"><span class="flackern" aria-hidden="true"></span><p>${esc(ui.busy)}</p>${btn('abbrechen', 'Abbrechen')}</div>`;
    else if (c.probe) html = probeCard(c.probe);
    else if (c.kampf) html = fightDock();
    else if (c.ende) html = `<div class="ende"><h3>${{ gut: 'Ein gutes Ende', hart: 'Ein hartes Ende', dunkel: 'Ein dunkles Ende', verloren: 'Diesmal nicht' }[c.ende.art]}</h3><p>${esc(c.ende.fazit)}</p><div class="knoepfe">${btn('heim', 'Zurück in die Laterne', { c: 'b haupt gross' })}${btn('chronik', 'Geschichte kopieren', { c: 'b gross' })}</div></div>`;
    else if (c.offen) html = `<div class="ende"><p>${ki() ? 'Die Erzählung wurde unterbrochen. Eure Handlung und der Wurf sind gesichert.' : 'Freies Spiel braucht Claude als Spielleitung. Eure Handlung ist gesichert.'}</p><div class="knoepfe">${btn('fortsetzen', 'Weitererzählen', { c: 'b haupt gross', off: !ki() })}${btn('undo', 'Zurücknehmen', { c: 'b gross', off: !undo.length })}</div></div>`;
    else {
      const opts = c.art === 'frei' ? c.opts.map((o, i) => ({ t: o.t, p: o.skill ? [o.skill, o.sg] : null, i })) : openOpts().map(x => ({ t: x.o.t, p: x.o.p, i: x.i }));
      html = `<div class="wahl">${opts.map(o => { let s = ''; if (o.p) { const h = chooseHero(o.p[0]), ch = R.odds(R.checkParts(h, o.p[0], party()).mod, o.p[1], c.vorteil); s = `<small>${esc(vor(h))}, ${D.skills[o.p[0]].name} gegen ${o.p[1]}<b>${ch.ok + ch.preis} %</b></small>`; } return `<button type="button" class="opt" data-a="option" data-v="${o.i}"><span>${esc(o.t)}</span>${s}</button>`; }).join('')}</div>${freeForm(ki() ? 'Oder schreib, was ihr tut. Alles ist erlaubt.' : 'Oder eigene Idee, z. B. „Ich lenke ihn mit einem Lied ab“')}<div class="fuss">${btn('undo', 'Zurücknehmen', { off: !undo.length })}${tts ? btn('vorlesen', ui.liest ? 'Stopp' : 'Vorlesen') : ''}<span>${ki() ? 'Spielleitung: Claude' : 'Spielleitung: Abenteuerbuch'}</span></div>`;
    }
    el.innerHTML = html; if (focus) { const f = $('#frei-text'); if (f) { f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); } }
  }
  function fightDock() {
    const k = S.camp.kampf, c = k.c, u = R.current(c), folge = [...c.order.slice(c.i), ...c.order.slice(0, c.i)].filter(i => c.units[i].hp > 0).slice(0, 7);
    const head = `<div class="folge"><b>Runde ${c.round}</b>${folge.map((i, n) => `<span class="${c.units[i].side} ${n ? '' : 'jetzt'}">${esc(c.units[i].name)}</span>`).join('')}</div>`;
    const letzte = S.camp.log.filter(e => e.k === 'kampf').at(-1), zeile = letzte ? `<p class="letzte">${esc(letzte.t)}</p>` : '';
    if (ui.wait || u.side !== 'held') return head + zeile + `<div class="warte"><p>${ui.wait ? 'Der Staub legt sich …' : esc(u.name) + ' ist am Zug.'}</p></div>`;
    const h = hero(u.id), a = ui.act, on = (t, id) => a.typ === t && (id === undefined || a.id === id || a.name === id) ? 'b an' : 'b', tr = S.inv.filter(i => i.typ === 'trank');
    const hint = a.typ === 'faehigkeit' ? D.abilities[a.id].text : a.typ === 'trank' ? 'Wer trinkt? Tippe eine Person an.' : 'Tippe einen Gegner an. Die Zahl zeigt deine Trefferchance.';
    const noTarget = a.typ === 'faehigkeit' && !['feind', 'freund'].includes(D.abilities[a.id].ziel);
    return head + zeile + `<div class="zug"><p><b>${esc(u.name)}</b> ist am Zug. <span class="funken">${Array.from({ length: u.maxFunken }, (_, i) => `<i class="${i < u.funken ? 'an' : ''}"></i>`).join('')} ${u.funken} Funken</span> <span class="leise">${hint}</span></p></div>
<div class="taten">${btn('tat', `${esc(R.weapon(h).name)}<small>${w(R.damageExpr(h))}</small>`, { v: 'angriff', c: on('angriff') })}${h.abilities.map(id => btn('tat', `${D.abilities[id].name}<small>${D.abilities[id].kosten} ${D.abilities[id].kosten > 1 ? 'Funken' : 'Funke'}</small>`, { v: 'faehigkeit:' + id, c: on('faehigkeit', id), off: u.funken < D.abilities[id].kosten })).join('')}${tr.map(i => btn('tat', `${esc(i.name)}<small>×${i.n}</small>`, { v: 'trank:' + i.name, c: on('trank', i.name) })).join('')}${btn('decken', 'Deckung<small>+1 Funke</small>')}${btn('reihe', `Nach ${u.row === 'vorn' ? 'hinten' : 'vorn'}<small>kostet nichts</small>`, { off: c.moved })}${btn('auto', 'Automatisch<small>ein Zug</small>')}${k.flucht || S.camp.art === 'frei' ? btn('fliehen', 'Fliehen<small>Probe</small>') : ''}</div>
${noTarget ? btn('wirken', D.abilities[a.id].name + ' einsetzen', { c: 'b haupt gross breit' }) : ''}${freeForm('Eigene Idee, z. B. „Ich werfe ihm Sand in die Augen“')}<div class="fuss">${btn('undo', 'Zurücknehmen', { off: !undo.length })}</div>`;
  }
  function renderSide() {
    const c = S.camp, t = ui.tab, tab = (id, n) => `<button type="button" role="tab" aria-selected="${t === id}" data-a="tab" data-v="${id}">${n}</button>`; let b;
    if (t === 'bogen') b = sheet(shown()); else if (t === 'sack') b = `<p class="boerse"><b>${S.gold}</b> Gold</p>${bag(!c.kampf)}`;
    else {
      const avg = S.stat.wuerfe ? (S.stat.summe / S.stat.wuerfe).toFixed(1).replace('.', ',') : '–';
      b = `<h4>Aufträge</h4><ul class="zeilen">${c.quests.map(q => `<li class="${q.status}"><b>${esc(q.titel)}</b> ${q.status !== 'aktiv' ? '(' + q.status + ') ' : ''}${esc(q.ziel)}</li>`).join('') || '<li>Noch keine.</li>'}</ul><h4>Gedächtnis der Spielleitung</h4><p class="leise">Was hier steht, gilt. Du kannst alles ändern, löschen oder ergänzen.</p><ul class="fakten">${c.fakten.map(f => `<li><button type="button" data-a="fakt" data-v="${f.id}" title="Bearbeiten">${esc(f.t)}</button>${btn('faktweg', 'Löschen', { v: f.id, c: 'x', x: 'aria-label="Eintrag löschen"' })}</li>`).join('')}</ul><form class="frei" data-f="fakt"><input id="fakt-text" name="t" maxlength="180" autocomplete="off" placeholder="Etwas festhalten" aria-label="Neuer Eintrag"><button class="b">Merken</button></form><h4>Würfelbilanz</h4><p>${S.stat.wuerfe} Proben, Durchschnitt ${avg}, ${S.stat.krit}× die 20, ${S.stat.patzer}× die 1. Erwartbar sind 10,5.</p>`;
    }
    $('#seite').innerHTML = `<div class="reiter" role="tablist">${tab('bogen', 'Bogen')}${tab('sack', 'Rucksack')}${tab('chronik', 'Chronik')}${btn('seite', 'Schließen', { c: 'x zu' })}</div><div class="blatt">${b}</div>`;
  }

  /* ---------- Dialoge ---------- */
  function openDlg(name, x) { ui.dlg = name; ui.dx = x || null; drawDlg(); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  function closeDlg() { ui.dlg = null; if (dlg.open) dlg.close(); }
  function drawDlg() { if (!ui.dlg) return; const [t, b] = DLG[ui.dlg](); dlg.innerHTML = `<header><h2>${t}</h2>${btn('zu', 'Schließen', { c: 'b' })}</header><div class="inhalt">${b}</div>`; }
  const heute = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const norm = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, '').replace(/^(der|die|das|ein|eine|einen|ich bin) /, '').trim();
  const DLG = {
    brett() {
      const f = ui.brett = ui.brett || { welt: 'ketten', ton: 'ausgewogen', eigen: '' }, wl = D.welten.find(x => x.id === f.welt), g = A.glocke;
      return ['Schwarzes Brett', `${S.camp && !S.camp.ende ? `<p class="hinweis">„${esc(S.camp.name)}“ läuft noch. Ein neues Abenteuer beendet es.</p>` : ''}<div class="aushang"><article>${art.landscape('moor', 5)}<div><h3>${g.name}</h3><p>${g.text}</p><p class="leise">Ausgeschriebenes Abenteuer, vier Enden, ${g.dauer}. Läuft auch ohne KI.</p>${btn('glocke', 'Aufbrechen', { c: 'b haupt' })}</div></article><article>${art.landscape('hoehle', 3)}<div><h3>Streifzug</h3><p>Ein Auftrag, ein Ort und ein Ende, jedes Mal neu ausgewürfelt. Gut für zwischendurch.</p><p class="leise">Passt sich eurer Stufe an, etwa 20 Minuten. Läuft auch ohne KI.</p>${btn('streif', 'Zettel abreißen', { c: 'b haupt' })}</div></article></div>
<section class="freispiel"><h3>Freies Spiel mit Claude als Spielleitung</h3><p>Ihr sagt, was ihr tut, und die Welt antwortet. Gewürfelt und gerechnet wird trotzdem nach festen Regeln.</p><div class="welten">${D.welten.map(x => `<button type="button" data-a="welt" data-v="${x.id}" aria-pressed="${x.id === f.welt}">${art.landscape(x.kulisse, 9)}<b>${x.name}</b></button>`).join('')}</div><p>${wl.text}</p>
${f.welt === 'eigen' ? `<label for="welt-eigen">Deine Welt</label><textarea id="welt-eigen" data-i="eigen" rows="3" maxlength="800" placeholder="Eine Raumstation, auf der Magie verboten ist. Wir sind Schmuggler.">${esc(f.eigen)}</textarea>` : ''}<div class="zeile"><label for="welt-ton">Stimmung</label><select id="welt-ton" data-i="ton">${Object.entries(D.toene).map(([k, n]) => `<option value="${k}"${k === f.ton ? ' selected' : ''}>${n}</option>`).join('')}</select>${btn('freistart', 'Abenteuer beginnen', { c: 'b haupt', off: !GM.available() })}</div>${GM.available() ? '<p class="leise">Es kostet kein Geld pro Runde. Die Antworten zählen auf die Nutzung deines Claude-Kontos.</p>' : '<p class="hinweis">Claude ist hier nicht erreichbar. Freies Spiel geht nur, wenn du die Seite auf claude.ai geöffnet hast und angemeldet bist.</p>'}</section>`];
    },
    tisch() {
      const h = hero(ui.dx) || party()[0] || S.heroes[0];
      return ['Euer Tisch', `<p>Bis zu vier Leute gehen gemeinsam los. Ihr könnt sie allein führen oder das Gerät herumreichen.</p><div class="tischrunde">${S.heroes.map(x => `<div class="platz ${S.party.includes(x.id) ? 'dabei' : ''} ${x.id === h.id ? 'gewaehlt' : ''}"><button type="button" class="bild" data-a="zeige" data-v="${x.id}">${art.portrait(x)}<b>${esc(x.name)}</b><small>${esc(R.klasse(x).name)}, Stufe ${x.level}</small></button>${btn('dabei', S.party.includes(x.id) ? 'Am Tisch' : 'Dazuholen', { v: x.id, off: !!S.camp && !S.camp.ende, c: S.party.includes(x.id) ? 'b an' : 'b' })}</div>`).join('')}<button type="button" class="neuheld" data-a="neuheld"><span>+</span><b>Neue Figur</b><small>In zwei Minuten fertig</small></button></div>${S.camp && !S.camp.ende ? '<p class="leise">Während eines Abenteuers bleibt die Gruppe zusammen.</p>' : ''}<div class="papier">${sheet(h)}</div>${S.heroes.length > 1 && !S.party.includes(h.id) ? btn('heldweg', ui.sure === h.id ? `${esc(vor(h))} wirklich löschen` : `${esc(vor(h))} löschen`, { v: h.id }) : ''}`];
    },
    theke() {
      const ps = party(), need = ps.some(h => h.hp < R.maxHp(h) || h.funken < R.maxFunken(h) || h.glueck < R.maxGlueck(h)), run = S.camp && !S.camp.ende;
      return ['Wirtin Morle', `<p>„Suppe, Bett, Bad“, sagt Morle und wischt einen Krug, der schon sauber ist. „In der Reihenfolge, wenn ich bitten darf.“</p><div class="zeile">${btn('rasten', `Über Nacht bleiben (${Math.min(5, S.gold)} Gold)`, { c: 'b haupt', off: !need || run })}${btn('geruecht', 'Nach Gerüchten fragen')}</div><p class="leise">${run ? 'Ihr steckt mitten in einem Abenteuer. Rasten könnt ihr unterwegs.' : need ? 'Heilt alle vollständig und füllt Funken und Glück auf.' : 'Ihr seid ausgeruht.'}</p>${ui.geruecht ? `<blockquote>„${esc(ui.geruecht)}“</blockquote>` : ''}${S.chronik.length ? `<h3>Was man sich über euch erzählt</h3><ul class="zeilen">${S.chronik.map(c => `<li><b>${esc(c.name)}</b> ${esc(c.fazit)} <small>${esc(c.wann)}</small></li>`).join('')}</ul>` : ''}`];
    },
    kamin() {
      const r = S.raetsel, t = heute(); if (r.tag !== t) { if (r.tag !== t - 1 || !r.geloest) r.serie = 0; Object.assign(r, { tag: t, versuche: 0, geloest: false }); }
      const q = D.raetsel[t % D.raetsel.length];
      return ['Kaminschrat Ruß', `<p>Zwei Augen im Feuer. „Du hast mich geweckt. Das kostet eine Antwort.“</p><blockquote>„${q.frage}“</blockquote>${r.geloest ? `<p><b>Richtig.</b> Ruß spuckt dir Gold vor die Füße, noch warm. ${r.serie > 1 ? `Das ist der ${r.serie}. Tag in Folge.` : ''} Morgen brennt ein neues Rätsel.</p>` : `<form class="frei" data-f="raetsel"><input id="raetsel-text" name="t" autocomplete="off" maxlength="60" placeholder="Deine Antwort" aria-label="Deine Antwort"><button class="b haupt">Antworten</button></form><p class="leise">${r.versuche ? `${r.versuche}. Versuch war falsch. ${r.versuche > 1 ? 'Ruß murmelt: „' + q.tipp + '“' : 'Ruß grinst.'}` : 'Lohn: 10 Gold und 2 mehr für jeden Tag in Folge, höchstens 24.'}</p>`}`];
    },
    laden() {
      return ['Pitter Siebensack', `<p>„Alles ehrlich erworben“, sagt Pitter. „Von irgendwem.“ Ihr habt <b>${S.gold} Gold</b>.</p><div class="zweispaltig"><div><h3>Kaufen</h3><ul class="sack">${D.laden.map(id => { const i = D.items[id]; return `<li><div><b>${i.name}</b><small>${itemText(i)}</small></div>${btn('kaufen', i.preis + ' Gold', { v: id, off: S.gold < i.preis })}</li>`; }).join('')}</ul></div><div><h3>Verkaufen</h3>${S.inv.length ? `<ul class="sack">${S.inv.map(i => `<li><div><b>${esc(i.name)}${i.n > 1 ? ' ×' + i.n : ''}</b><small>${esc(itemText(i))}</small></div>${btn('verkaufen', Math.floor((i.preis || 1) / 2) + ' Gold', { v: i.name })}</li>`).join('')}</ul>` : '<p class="leer">Nichts dabei, was Pitter haben will.</p>'}<h3>Anlegen</h3><div class="zeile"><label for="wer">Wer?</label><select id="wer" data-i="wer">${party().map(h => `<option value="${h.id}"${h.id === shown().id ? ' selected' : ''}>${esc(h.name)}</option>`).join('')}</select></div><ul class="sack">${S.inv.filter(i => ['waffe', 'ruestung', 'talisman'].includes(i.typ)).map(i => `<li><div><b>${esc(i.name)}</b><small>statt ${esc((shown().gear[i.typ] || { name: 'nichts' }).name)}</small></div>${btn('anlegen', 'Anlegen', { v: i.name })}</li>`).join('') || '<li class="leer">Keine Ausrüstung im Rucksack.</li>'}</ul></div></div>`];
    },
    siebzehn() {
      const g = ui.spiel; const sum = a => a.reduce((x, y) => x + y, 0), dice = a => `<span class="w6">${a.map(n => `<i>${n}</i>`).join('')}</span>`;
      return ['Krumme Siebzehn', `<p>Baronin Lotte schiebt dir einen Becher hin. „So nah an die Siebzehn wie du dich traust. Drüber ist drüber. Genau siebzehn zahlt doppelt.“ Ihr habt <b>${S.gold} Gold</b>.</p>${!g || g.ende ? `${g ? `<div class="wurfrunde"><p>Du ${dice(g.du)} <b>${sum(g.du)}</b></p>${g.lotte.length ? `<p>Lotte ${dice(g.lotte)} <b>${sum(g.lotte)}</b></p>` : ''}<p class="urteil">${g.ende}</p></div>` : ''}<div class="zeile">${[2, 5, 10].map(n => btn('einsatz', `${n} Gold setzen`, { v: n, c: 'b haupt', off: S.gold < n })).join('')}</div>${S.gold < 2 ? '<p class="leise">„Ohne Gold kein Becher“, sagt Lotte. „Versuch es bei Ruß.“</p>' : ''}` : `<div class="wurfrunde"><p>Du ${dice(g.du)} <b>${sum(g.du)}</b></p><p class="leise">Einsatz: ${g.einsatz} Gold. Noch ein Würfel geht mit ${Math.min(100, Math.round(Math.min(6, 17 - sum(g.du)) / 6 * 100))} % gut.</p></div><div class="zeile">${btn('nochein', 'Noch ein Würfel', { c: 'b haupt' })}${btn('stehen', 'Stehen bleiben')}</div>`}`];
    },
    becher() {
      return ['Würfelbecher', `<p>Für alles, was ihr am eigenen Tisch spielt.</p><div class="zeile">${[4, 6, 8, 10, 12, 20, 100].map(n => btn('w', 'W' + n, { v: '1d' + n, c: 'b gross' })).join('')}</div><form class="frei" data-f="becher"><input id="becher-text" name="t" autocomplete="off" maxlength="60" placeholder="2W6+3" aria-label="Würfelausdruck" value="${esc(ui.becherText || '')}"><button class="b haupt">Würfeln</button></form><ul class="wuerfe">${(ui.becher || []).map(x => `<li><b>${x.total}</b> <span>${esc(x.e)}: ${x.dice.map(d => d.v).join(', ')}</span></li>`).join('')}</ul>`];
    },
    aufstieg() {
      const h = hero(ui.dx), c = R.levelChoices(h);
      return [`${esc(vor(h))} steigt auf`, h.punkte ? `<p>Stufe ${h.level}. Wähle eine Verbesserung${h.punkte > 1 ? ` (noch ${h.punkte})` : ''}.</p>${c.abilities.length ? `<h3>Neue Fähigkeit</h3><div class="karten">${c.abilities.map(a => `<button type="button" data-a="lvl" data-v="ability:${a}"><b>${D.abilities[a].name}</b><small>${D.abilities[a].text}</small></button>`).join('')}</div>` : ''}<h3>Eigenschaft um 1 erhöhen</h3><div class="karten schmal">${c.attrs.map(a => `<button type="button" data-a="lvl" data-v="attr:${a}"><b>${D.attrs[a]}</b><small>${sign(h.attr[a])} wird ${sign(h.attr[a] + 1)}</small></button>`).join('')}</div><h3>Neue Fertigkeit üben</h3><div class="karten schmal">${c.skills.map(s => `<button type="button" data-a="lvl" data-v="skill:${s}"><b>${D.skills[s].name}</b><small>${sign(R.skillMod(h, s))} wird ${sign(R.skillMod(h, s) + R.prof(h))}</small></button>`).join('')}</div>` : `<div class="papier">${sheet(h)}</div>`];
    },
    menue() {
      const s = S.set;
      return ['Menü', `<h3>Spiel</h3><label class="schalter"><input type="checkbox" id="set-ton" data-i="set-ton"${s.ton ? ' checked' : ''}> Geräusche und Kaminknistern</label><label class="schalter"><input type="checkbox" id="set-ki" data-i="set-ki"${s.ki ? ' checked' : ''}${GM.available() ? '' : ' disabled'}> Claude deutet freie Eingaben und leitet das freie Spiel${GM.available() ? '' : ' (hier nicht erreichbar)'}</label><div class="zeile"><label for="set-tempo">Tempo der Gegnerzüge</label><select id="set-tempo" data-i="set-tempo">${[[.6, 'Gemütlich'], [1, 'Normal'], [2, 'Schnell']].map(([v, n]) => `<option value="${v}"${v === s.tempo ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
<h3>Grenzen am Tisch</h3><label for="set-grenzen">Was soll im freien Spiel nicht vorkommen?</label><textarea id="set-grenzen" data-i="set-grenzen" rows="2" maxlength="400" placeholder="Zum Beispiel Spinnen, Gewalt gegen Tiere">${esc(s.grenzen)}</textarea>
<h3>So wird gewürfelt</h3><ul class="zeilen"><li><b>Probe</b> W20 plus Wert gegen eine Zahl, die ihr vorher seht.</li><li><b>Bis 3 darunter</b> Es gelingt, kostet aber etwas.</li><li><b>Glück</b> Einen misslungenen Wurf wiederholen.</li><li><b>Funken</b> Treibstoff für Fähigkeiten. Rast und Deckung füllen sie auf.</li><li><b>Reihen</b> Nahkampf erreicht hinten erst, wenn vorn niemand mehr steht.</li></ul>
<h3>Spielstand</h3><p class="leise">Wird laufend gespeichert${cloud.ref ? ', auch in deinem Claude-Konto für andere Geräte' : ' in diesem Browser'}.</p>${cloud.wahl ? btn('cloudladen', 'Neueren Stand vom anderen Gerät laden', { c: 'b haupt' }) : ''}<div class="zeile">${btn('export', 'Spielstand kopieren')}${btn('neu', ui.sure === 'neu' ? 'Wirklich alles löschen' : 'Von vorn beginnen')}</div><form class="frei" data-f="import"><input id="import-text" name="t" autocomplete="off" placeholder="Spielstand einfügen" aria-label="Spielstand einfügen"><button class="b">Laden</button></form>`];
    }
  };

  /* ---------- Figur erschaffen ---------- */
  const WAFFE = { kra: 'langschwert', gew: 'bogen', ver: 'glutstab', ges: 'laterne', auf: 'laute' };
  const VERT = { klinge: { kra: 3, zae: 2, ges: 1, auf: 1 }, schatten: { gew: 3, ver: 1, ges: 1, auf: 2 }, flamme: { ver: 3, gew: 2, zae: 1, ges: 1 }, naht: { ges: 3, zae: 1, ver: 1, auf: 1, gew: 1 }, kehle: { auf: 3, gew: 2, zae: 1, ver: 1 }, faehrte: { gew: 3, ges: 2, zae: 1, kra: 1 } };
  const spread = o => Object.fromEntries(Object.keys(D.attrs).map(a => [a, o[a] || 0]));
  const zufall = l => l[Math.floor(Math.random() * l.length)];
  const rndName = () => zufall(D.namen.vor) + ' ' + zufall(D.namen.nach);
  function newForm() { return { name: rndName(), volk: 'elf', klasse: 'faehrte', attr: spread(VERT.faehrte), extra: ['heilkunde'], look: { haut: 1, haar: 5, farbe: 2, bart: 0, augen: 3 }, bio: '', eigen: { name: 'Sumpfadvokat', haupt: 'auf', abilities: ['spott', 'frost'] } }; }
  const POINTS = 7, rest = f => POINTS - Object.values(f.attr).reduce((a, b) => a + b, 0), need = f => f.klasse === 'eigen' ? 4 : 1;
  function draft(f) {
    const e = f.klasse === 'eigen' ? { name: f.eigen.name.trim() || 'Eigene Klasse', rolle: 'Eigen', tp: 10, haupt: f.eigen.haupt, skills: [], waffe: WAFFE[f.eigen.haupt], ruestung: 'leder', abilities: f.eigen.abilities.slice() } : null;
    return R.newHero({ id: 'neu', name: f.name.trim() || 'Namenlos', volk: f.volk, klasse: f.klasse, eigen: e, attr: f.attr, skills: f.extra, look: f.look, bio: f.bio.trim() });
  }
  function createView() {
    const f = ui.form, h = draft(f), k = D.klassen[f.klasse], fixed = [...(k ? k.skills : []), D.voelker[f.volk].skill].filter(Boolean), LOOK = [['haut', 'Haut', art.SKIN[f.volk].length], ['haar', 'Frisur', art.HAAR.length], ['farbe', 'Haarfarbe', art.HAIR.length], ['bart', 'Bart', art.BART.length], ['augen', 'Augen', art.EYES.length]];
    const err = rest(f) !== 0 ? (rest(f) > 0 ? `Noch ${rest(f)} Punkte zu verteilen` : `${-rest(f)} Punkte zu viel`) : f.extra.length !== need(f) ? `Noch ${need(f) - f.extra.length} Fertigkeit wählen`.replace(/Fertigkeit/, need(f) - f.extra.length > 1 ? 'Fertigkeiten' : 'Fertigkeit') : f.klasse === 'eigen' && f.eigen.abilities.length !== 2 ? 'Wähle zwei Fähigkeiten' : '';
    return `<div class="schmiede"><div class="spiegel"><div class="rahmen">${art.portrait(h, { cls: 'pt gross' })}</div><div class="look">${LOOK.map(([a, n, m]) => `<div><span>${n}</span>${btn('look', '‹', { v: a + ':-1:' + m, x: `aria-label="${n} zurück"` })}${btn('look', '›', { v: a + ':1:' + m, x: `aria-label="${n} weiter"` })}</div>`).join('')}${btn('lookzufall', 'Zufälliges Aussehen', { c: 'b breit' })}</div></div>
<div class="papier form"><h2>Neue Figur</h2><div class="zeile"><label for="f-name">Name</label><input id="f-name" data-i="f-name" maxlength="30" value="${esc(f.name)}">${btn('nameneu', 'Würfeln')}</div>
<h3>Volk</h3><div class="karten">${Object.entries(D.voelker).map(([id, v]) => `<button type="button" data-a="volk" data-v="${id}" aria-pressed="${id === f.volk}"><b>${v.name}</b><small>${Object.entries(v.attr).map(([a, n]) => D.attrs[a] + ' ' + sign(n)).join(', ')}. ${v.text}</small></button>`).join('')}</div>
<h3>Klasse</h3><div class="karten">${Object.entries(D.klassen).map(([id, c]) => `<button type="button" data-a="klasse" data-v="${id}" aria-pressed="${id === f.klasse}"><b>${c.name}</b><small>${c.rolle}. ${c.text}</small></button>`).join('')}<button type="button" data-a="klasse" data-v="eigen" aria-pressed="${f.klasse === 'eigen'}"><b>Eigene Klasse</b><small>Name, Haupteigenschaft und zwei beliebige Fähigkeiten.</small></button></div>
${f.klasse === 'eigen' ? `<div class="eigen"><div class="zeile"><label for="f-eigen">Name der Klasse</label><input id="f-eigen" data-i="f-eigen" maxlength="24" value="${esc(f.eigen.name)}"><label for="f-haupt">Kämpft mit</label><select id="f-haupt" data-i="f-haupt">${Object.keys(WAFFE).map(a => `<option value="${a}"${a === f.eigen.haupt ? ' selected' : ''}>${D.attrs[a]} (${D.items[WAFFE[a]].name})</option>`).join('')}</select></div><p>Zwei Fähigkeiten, ${f.eigen.abilities.length} gewählt</p><div class="chips">${Object.entries(D.abilities).map(([id, a]) => `<button type="button" data-a="eigenf" data-v="${id}" title="${esc(a.text)}" aria-pressed="${f.eigen.abilities.includes(id)}">${a.name}</button>`).join('')}</div></div>` : `<p class="leise">Beginnt mit ${k.abilities.slice(0, 2).map(a => `<b>${D.abilities[a].name}</b> (${D.abilities[a].text.replace(/\.$/, '')})`).join(' und ')}.</p>`}
<h3>Eigenschaften, ${rest(f)} von ${POINTS} Punkten übrig</h3><div class="regler">${Object.keys(D.attrs).map(a => { const v = D.voelker[f.volk].attr[a] || 0; return `<div><span>${D.attrs[a]}</span>${btn('attr', '−', { v: a + ':-1', off: f.attr[a] <= -1, x: `aria-label="${D.attrs[a]} senken"` })}<b>${sign(f.attr[a] + v)}</b>${btn('attr', '+', { v: a + ':1', off: f.attr[a] >= 3 || rest(f) <= 0, x: `aria-label="${D.attrs[a]} erhöhen"` })}</div>`; }).join('')}</div>${btn('auswuerfeln', 'Punkte auswürfeln')}
<h3>${need(f) > 1 ? need(f) + ' Fertigkeiten' : 'Eine zusätzliche Fertigkeit'}</h3><div class="chips">${Object.entries(D.skills).map(([id, s]) => fixed.includes(id) ? `<span class="fix">${s.name}</span>` : `<button type="button" data-a="extra" data-v="${id}" aria-pressed="${f.extra.includes(id)}">${s.name}</button>`).join('')}</div>
<h3>Vorgeschichte</h3><label for="f-bio">Ein Satz genügt. Claude greift ihn im freien Spiel auf.</label><textarea id="f-bio" data-i="f-bio" rows="2" maxlength="240" placeholder="Schuldet einem Drachen Geld.">${esc(f.bio)}</textarea>
<div class="abschluss"><p>${h.hp} Trefferpunkte, Verteidigung ${R.defense(h)}, ${esc(R.weapon(h).name)} mit ${w(R.damageExpr(h))} Schaden</p>${btn('fertig', err || `${esc(vor(h))} an den Tisch setzen`, { c: 'b haupt gross', off: !!err })}${btn('taverne', 'Abbrechen', { c: 'b gross' })}</div></div></div>`;
  }

  /* ---------- Rendern und Ereignisse ---------- */
  function render() {
    document.body.dataset.view = ui.view;
    $('#gold').textContent = S.gold; $('#heim').hidden = ui.view === 'taverne';
    if (ui.view === 'spiel' && S.camp) renderPlay();
    else if (ui.view === 'held') { const y = app.scrollTop; app.innerHTML = createView(); app.scrollTop = y; }
    else { ui.view = 'taverne'; app.innerHTML = tavernView(); const r = $('.szene-rahmen'); r.scrollLeft = (r.scrollWidth - r.clientWidth) * .52; }
    snd.ambience(ui.view === 'taverne' && ui.touched);
    if (dlg.open && ui.dlg) drawDlg();
  }
  let toastT; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('da'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('da'), 4200); if (dlg.open) dlg.append(el); else document.body.append(el); }
  async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch (e) { toast('Kopieren hat der Browser nicht erlaubt.'); } }
  function story() { const c = S.camp; return `# ${c.name}\n\nMit ${party().map(h => h.name).join(', ')}\n\n` + c.log.filter(e => ['titel', 'erz', 'held', 'wurf'].includes(e.k)).map(e => e.k === 'titel' ? `## ${e.t}` : e.k === 'erz' ? e.t : e.k === 'held' ? `**${e.w}:** ${e.t}` : `*${GRAD[e.grade]}: ${D.skills[e.skill].name} ${e.total} gegen ${e.sg}*`).join('\n\n') + (c.ende ? `\n\n---\n\n${c.ende.fazit}` : ''); }
  const encode = o => btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), b => String.fromCharCode(b)).join(''));

  function tut(a, v) {
    const f = ui.form;
    switch (a) {
      case 'ort': ui.geruecht = null; return openDlg(v);
      case 'zu': return closeDlg();
      case 'taverne': case 'heim': if (S.camp && S.camp.ende && a === 'heim') { S.camp = null; undo.length = 0; save(); } ui.view = 'taverne'; clearTimeout(timer); timer = null; ui.wait = false; return render();
      case 'weiter': ui.view = 'spiel'; ui.logCamp = null; return render();
      case 'glocke': return startBook(A.glocke, 'buch');
      case 'streif': return startBook(A.streifzug(S.rng, Math.round(party().reduce((x, h) => x + h.level, 0) / party().length)), 'streif');
      case 'welt': ui.brett.welt = v; return drawDlg();
      case 'freistart': {
        const b = ui.brett, wl = D.welten.find(x => x.id === b.welt); if (b.welt === 'eigen' && b.eigen.trim().length < 10) return toast('Beschreibe deine Welt in ein, zwei Sätzen.');
        S.set.ki = true; newCamp({ art: 'frei', id: 'frei', name: wl.name, kulisse: wl.kulisse, ton: b.ton, welt: { name: wl.name, text: b.welt === 'eigen' ? b.eigen.trim() : wl.text } });
        return gmTurn({ art: 'start', haken: wl.haken.length ? R.pick(S.rng, wl.haken) : '' });
      }
      case 'fortsetzen': return S.camp.offen && gmTurn(S.camp.offen);
      case 'abbrechen': if (abort) abort.abort(); return;
      case 'option': return takeOption(+v);
      case 'wuerfeln': return rollProbe(); case 'glueck': return rollProbe(true); case 'annehmen': return accept();
      case 'lassen': S.camp.probe = null; save(); return render();
      case 'person': ui.pin = ui.pin === v ? null : v; ui.show = v; save(); renderParty(); renderDock(); renderSide(); return;
      case 'seite': ui.sheet = !ui.sheet; return $('.spiel').classList.toggle('bogen-auf', ui.sheet);
      case 'tab': ui.tab = v; return renderSide();
      case 'undo': return doUndo();
      case 'chronik': return copy(story(), 'Geschichte kopiert, mit allen Würfen.');
      case 'vorlesen': return vorlesen();
      case 'tat': { const [typ, id] = v.split(/:(.*)/); ui.act = typ === 'trank' ? { typ, name: id } : { typ, id }; renderStage(); return renderDock(); }
      case 'ziel': { const k = S.camp.kampf; if (!k || ui.wait || S.camp.probe || ui.busy) return; const u = R.current(k.c); if (u.side !== 'held') return; const t = R.validTargets(k.c, hero(u.id), ui.act); if (!t) return; if (!t.includes(v)) return toast(k.c.units[v].side === 'gegner' && k.c.units[v].hp ? 'Dieser Gegner steht hinten. Dafür brauchst du Fernkampf.' : 'Das ist gerade kein gültiges Ziel.'); return act({ ...ui.act, ziel: v }); }
      case 'wirken': return act({ ...ui.act }); case 'decken': return act({ typ: 'verteidigen' }); case 'reihe': return act({ typ: 'reihe' }); case 'fliehen': return flee();
      case 'auto': { const c = S.camp.kampf.c, x = R.autoAct(c, hero(R.current(c).id), S.inv); return act(x.typ === 'trank' ? { typ: 'trank', name: x.item.name, ziel: x.ziel } : x); }
      case 'anlegen': { const h = shown(), hp = R.maxHp(h); if (R.equip(h, S.inv, v)) { toast(`${vor(h)} trägt jetzt: ${v}.`); h.hp = Math.min(h.hp, hp); } return commit(); }
      case 'trinken': { const h = shown(); if (h.hp >= R.maxHp(h)) return toast(`${vor(h)} ist unverletzt.`); mark(); const it = R.takeItem(S.inv, v), n = R.heal(h, R.roll(S.rng, it.heil).total); info(`${vor(h)} trinkt: ${n} Trefferpunkte zurück.`); snd.play('heilung'); return commit(); }
      case 'faktweg': S.camp.fakten = S.camp.fakten.filter(x => x.id !== +v); save(); return renderSide();
      case 'fakt': { const x = S.camp.fakten.find(y => y.id === +v); S.camp.fakten = S.camp.fakten.filter(y => y !== x); save(); renderSide(); const i = $('#fakt-text'); i.value = x.t; return i.focus(); }
      case 'zeige': ui.dx = v; ui.sure = null; return drawDlg();
      case 'dabei': if (S.party.includes(v)) { if (S.party.length < 2) return toast('Eine Person muss am Tisch bleiben.'); S.party = S.party.filter(x => x !== v); } else if (S.party.length >= 4) return toast('Der Tisch ist voll. Vier Leute sind das Maximum.'); else S.party.push(v); ui.dx = v; return commit();
      case 'heldweg': if (ui.sure !== v) { ui.sure = v; return drawDlg(); } S.heroes = S.heroes.filter(h => h.id !== v); ui.dx = null; ui.sure = null; return commit();
      case 'neuheld': ui.form = newForm(); ui.view = 'held'; closeDlg(); render(); app.scrollTop = 0; return;
      case 'rasten': S.gold -= Math.min(5, S.gold); S.heroes.forEach(h => R.rest(h, true)); snd.play('heilung'); toast('Ausgeschlafen. Morle hat sogar die Stiefel geputzt.'); return commit();
      case 'geruecht': ui.geruecht = zufall(D.geruechte.filter(x => x !== ui.geruecht)); return drawDlg();
      case 'kaufen': { const i = D.items[v]; if (S.gold < i.preis) return; S.gold -= i.preis; R.addItem(S.inv, i); snd.play('muenze'); return commit(); }
      case 'verkaufen': { const i = R.takeItem(S.inv, v); if (i) { S.gold += Math.floor((i.preis || 1) / 2); snd.play('muenze'); } return commit(); }
      case 'einsatz': S.gold -= +v; ui.spiel = { einsatz: +v, du: [R.die(S.rng, 6), R.die(S.rng, 6)], lotte: [] }; snd.play('wurf'); return commit();
      case 'nochein': case 'stehen': {
        const g = ui.spiel, sum = l => l.reduce((x, y) => x + y, 0), zahl = (n, t) => { S.gold += n; g.ende = t; if (n) snd.play('muenze'); }; if (!g || g.ende) return; snd.play('wurf');
        if (a === 'nochein') { g.du.push(R.die(S.rng, 6)); if (sum(g.du) > 17) zahl(0, 'Drüber. Lotte streicht den Einsatz ein, ohne hinzusehen.'); if (sum(g.du) < 17 || g.ende) return commit(); }
        while (sum(g.lotte) < 14) g.lotte.push(R.die(S.rng, 6)); const d = sum(g.du), l = sum(g.lotte);
        if (l > 17 || d > l) d === 17 ? zahl(g.einsatz * 3, `Siebzehn! Lotte zahlt ${g.einsatz * 2} Gold und lächelt dünn.`) : zahl(g.einsatz * 2, `Gewonnen: ${g.einsatz} Gold.`); else if (d === l) zahl(g.einsatz, 'Gleichstand. Jeder behält seins.'); else zahl(0, 'Lotte gewinnt. „Übung“, sagt sie.');
        return commit();
      }
      case 'w': return becher(v);
      case 'aufstieg': return openDlg('aufstieg', v);
      case 'lvl': { const [k, id] = v.split(':'), h = hero(ui.dx); if (S.camp && S.camp.kampf) return toast('Erst der Kampf, dann das Lernen.'); if (R.applyLevel(h, k, id)) snd.play('aufstieg'); return commit(); }
      case 'export': return copy(encode(S), 'Spielstand kopiert. Füge ihn anderswo im Menü wieder ein.');
      case 'cloudladen': S = cloud.wahl; cloud.wahl = null; undo.length = 0; ui.view = 'taverne'; ui.logCamp = null; closeDlg(); commit(); return cloud.init();
      case 'neu': if (ui.sure !== 'neu') { ui.sure = 'neu'; return drawDlg(); } ui.sure = null; S = fresh(); undo.length = 0; ui.view = 'taverne'; closeDlg(); return commit();
      // Figur erschaffen
      case 'volk': f.volk = v; f.look.haut %= art.SKIN[v].length; f.extra = f.extra.filter(x => x !== D.voelker[v].skill); return render();
      case 'klasse': f.klasse = v; f.attr = spread(VERT[v] || { [f.eigen.haupt]: 3, zae: 2, ges: 2 }); f.extra = v === 'eigen' ? [] : f.extra.filter(x => !D.klassen[v].skills.includes(x)).slice(0, 1); return render();
      case 'eigenf': { const l = f.eigen.abilities, i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else { if (l.length >= 2) l.shift(); l.push(v); } return render(); }
      case 'extra': { const l = f.extra, i = l.indexOf(v); if (i >= 0) l.splice(i, 1); else { if (l.length >= need(f)) l.shift(); l.push(v); } return render(); }
      case 'attr': { const [k, n] = v.split(':'); f.attr[k] = Math.max(-1, Math.min(3, f.attr[k] + +n)); return render(); }
      case 'auswuerfeln': { f.attr = spread({}); for (let i = 0; i < POINTS;) { const k = zufall(Object.keys(D.attrs)); if (f.attr[k] < 3) { f.attr[k]++; i++; } } snd.play('wurf'); return render(); }
      case 'look': { const [k, n, m] = v.split(':'); f.look[k] = (f.look[k] + +n + +m) % +m; return render(); }
      case 'lookzufall': f.look = { haut: zufall([0, 1, 2, 3]), haar: zufall([0, 1, 2, 3, 4, 5, 6]), farbe: zufall([0, 1, 2, 3, 4, 5]), bart: zufall([0, 0, 1, 2, 3]), augen: zufall([0, 1, 2, 3]) }; return render();
      case 'nameneu': f.name = rndName(); return render();
      case 'fertig': { const h = draft(f); h.id = 'h' + Date.now().toString(36); S.heroes.push(h); if (S.party.length < 4 && !(S.camp && !S.camp.ende)) S.party.push(h.id); ui.view = 'taverne'; ui.form = null; commit(); return openDlg('tisch', h.id); }
    }
  }
  function becher(e) { const r = R.roll(S.rng, e); if (r.bad) return toast('Das kann ich nicht würfeln. Versuch „2W6+3“.'); ui.becher = [{ e: w(e.toUpperCase().replace(/D(?=\d)/g, 'W')), ...r }, ...(ui.becher || [])].slice(0, 12); snd.play('wurf'); save(); drawDlg(); }
  async function vorlesen() {
    if (ui.liest) { ui.liest = false; tts.stop(); return renderDock(); }
    const e = S.camp.log.filter(x => x.k === 'erz').at(-1); if (!e) return; ui.liest = true; renderDock();
    try { await tts.speak(e.t.slice(0, 1990), { language: 'de' }); } catch (x) { if (x && x.code === 'not_granted') tts = null; } ui.liest = false; renderDock();
  }
  const FORM = {
    frei: t => freeText(t), fakt: t => { if (t.trim()) { fakt(t.trim()); save(); renderSide(); } }, becher: t => { ui.becherText = t; becher(t); },
    raetsel(t) {
      const r = S.raetsel, q = D.raetsel[r.tag % D.raetsel.length], a = norm(t); if (!a) return;
      if (q.antwort.some(x => a === x || a.split(' ').includes(x))) { r.geloest = true; r.serie++; S.gold += Math.min(24, 8 + 2 * r.serie); snd.play('muenze'); } else { r.versuche++; snd.play('fehl'); }
      commit(); const i = $('#raetsel-text'); if (i) i.focus();
    },
    import(t) { try { const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)))); if (!valid(s)) throw 0; S = s; undo.length = 0; ui.view = 'taverne'; ui.logCamp = null; closeDlg(); commit(); toast('Spielstand geladen.'); } catch (e) { toast('Das ist kein gültiger Spielstand.'); } }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const first = !ui.touched; ui.touched = true; if (first) snd.ambience(ui.view === 'taverne');
    const id = b.dataset.a + '|' + (b.dataset.v || ''); tut(b.dataset.a, b.dataset.v);
    if (document.activeElement === document.body || document.activeElement === dlg) { const n = [...document.querySelectorAll('[data-a]')].find(x => x.dataset.a + '|' + (x.dataset.v || '') === id && !x.disabled); if (n) n.focus({ preventScroll: true }); }
  });
  document.addEventListener('submit', e => { const f = e.target.dataset.f; if (!f) return; e.preventDefault(); ui.touched = true; FORM[f](new FormData(e.target).get('t') || ''); });
  document.addEventListener('input', e => {
    const t = e.target, i = t.dataset.i, f = ui.form; if (t.id === 'frei-text') ui.draft = t.value; if (!i) return;
    if (i === 'eigen' || i === 'ton') ui.brett[i] = t.value; else if (i === 'wer') { ui.show = t.value; drawDlg(); }
    else if (i === 'set-ton') { S.set.ton = t.checked; snd.set(t.checked); snd.ambience(ui.view === 'taverne'); save(); } else if (i === 'set-ki') { S.set.ki = t.checked; save(); render(); } else if (i === 'set-tempo') { S.set.tempo = +t.value; save(); } else if (i === 'set-grenzen') { S.set.grenzen = t.value; save(); }
    else if (i === 'f-name') f.name = t.value; else if (i === 'f-bio') f.bio = t.value; else if (i === 'f-eigen') f.eigen.name = t.value; else if (i === 'f-haupt') { f.eigen.haupt = t.value; render(); }
  });
  document.addEventListener('keydown', e => {
    if (ui.view !== 'spiel' || dlg.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-6]$/.test(e.key)) { const b = document.querySelectorAll('.wahl .opt, .taten .b')[e.key - 1]; if (b && !b.disabled) b.click(); }
  });
  dlg.addEventListener('close', () => { ui.dlg = null; ui.sure = null; if (ui.view === 'taverne') render(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });

  function start(d) {
    d = d && d.view ? d : {}; S = load() || fresh(); snd.set(S.set.ton);
    if (d.view) { ui.view = d.view; ui.draft = d.draft || ''; ui.form = d.form || null; if (ui.view === 'held' && !ui.form) ui.view = 'taverne'; }
    render(); $('#lade')?.remove();
    GM.init().then(ok => { if (ok) render(); });
    if (G.claude && G.claude.use) { cloud.init(); G.claude.use('tts').then(t => { if (t) { tts = t; if (ui.view === 'spiel') renderDock(); } }).catch(() => {}); }
  }
  const hot = G.claude && G.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ view: ui.view, draft: ui.draft, form: ui.form }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  KL.debug = { get S() { return S; }, ui, render };
})(globalThis);
