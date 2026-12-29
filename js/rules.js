// Regelwerk: Würfel, Proben, Helden, Kampf. Rein rechnend, ohne DOM, damit es testbar bleibt.
(function (G) {
  const KL = G.KL = G.KL || {};
  const D = () => KL.data;
  KL.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ---------- Zufall: der Startwert liegt im Spielstand, Rücknahme ändert keine Würfe ---------- */
  function next(g) {
    g.s = (g.s + 0x6D2B79F5) | 0;
    let t = Math.imul(g.s ^ (g.s >>> 15), 1 | g.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const die = (g, n) => 1 + Math.floor(next(g) * n);
  const pick = (g, list) => list[Math.floor(next(g) * list.length)];
  function shuffle(g, list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next(g) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // "2d6+3", "d20", "1w8-1", "2d6+1d4+2"; gibt null zurück, wenn der Ausdruck unlesbar ist
  function parseDice(expr) {
    const s = String(expr).toLowerCase().replace(/\s+/g, '').replace(/w/g, 'd');
    if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s)) return null;
    const parts = s.match(/[+-]?[^+-]+/g).map(p => {
      const sign = p[0] === '-' ? -1 : 1, body = p.replace(/^[+-]/, '');
      if (!body.includes('d')) return { sign, flat: +body };
      const [n, f] = body.split('d');
      return { sign, n: n === '' ? 1 : +n, f: +f };
    });
    if (parts.some(p => p.f !== undefined && (p.f < 2 || p.f > 1000 || p.n < 1 || p.n > 50))) return null;
    return parts;
  }
  function roll(g, expr) {
    const parts = parseDice(expr);
    if (!parts) return { total: 0, dice: [], bad: true };
    let total = 0; const dice = [];
    for (const p of parts) {
      if (p.flat !== undefined) { total += p.sign * p.flat; continue; }
      for (let i = 0; i < p.n; i++) { const v = die(g, p.f); dice.push({ v, f: p.f }); total += p.sign * v; }
    }
    return { total, dice };
  }

  /* ---------- Proben ---------- */
  // Fünf Grade. Bis zu 3 Punkte unter dem Zielwert gelingt es trotzdem, aber es kostet etwas.
  function grade(d, mod, sg) {
    if (d === 20) return 'krit';
    if (d === 1) return 'patzer';
    const diff = d + mod - sg;
    return diff >= 0 ? 'ok' : diff >= -3 ? 'preis' : 'fehl';
  }
  function odds(mod, sg, adv) {
    const o = { ok: 0, preis: 0, fehl: 0 };
    const add = (d, w) => { const r = grade(d, mod, sg); o[r === 'krit' || r === 'ok' ? 'ok' : r === 'preis' ? 'preis' : 'fehl'] += w; };
    for (let a = 1; a <= 20; a++) {
      if (adv) add(a, (2 * a - 1) / 400); else add(a, 1 / 20);
    }
    const ok = Math.round(o.ok * 100), preis = Math.round(o.preis * 100);
    return { ok, preis, fehl: 100 - ok - preis };
  }

  /* ---------- Helden ---------- */
  const prof = h => 2 + Math.floor((h.level - 1) / 3);
  const epFor = level => 60 * level;
  function klasse(h) { return h.klasse === 'eigen' ? h.eigen : D().klassen[h.klasse]; }
  function talisman(h, skill) { const t = h.gear.talisman; return t && t.skill === skill ? t.bonus : 0; }
  function skillMod(h, skill) {
    const s = D().skills[skill];
    return h.attr[s.attr] + (h.skills.includes(skill) ? prof(h) : 0) + talisman(h, skill);
  }
  // Aufschlüsselung einer Probe, inklusive Hilfe durch geübte Mitstreiter
  function checkParts(h, skill, party) {
    const s = D().skills[skill];
    const parts = [{ n: D().attrs[s.attr], v: h.attr[s.attr] }];
    if (h.skills.includes(skill)) parts.push({ n: 'Geübt', v: prof(h) });
    if (talisman(h, skill)) parts.push({ n: h.gear.talisman.name, v: talisman(h, skill) });
    const helpers = (party || []).filter(x => x.id !== h.id && x.skills.includes(skill)).slice(0, 2);
    for (const x of helpers) parts.push({ n: 'Hilfe von ' + x.name.split(' ')[0], v: 1 });
    return { parts, mod: parts.reduce((a, p) => a + p.v, 0) };
  }
  function bestHero(party, skill) {
    return party.reduce((b, h) => checkParts(h, skill, party).mod > checkParts(b, skill, party).mod ? h : b, party[0]);
  }
  function maxHp(h) {
    const k = klasse(h), v = D().voelker[h.volk];
    return Math.max(6, k.tp + h.attr.zae * 2 + (v.tp || 0) + (h.level - 1) * Math.max(3, Math.round(k.tp / 2) + h.attr.zae));
  }
  const maxFunken = h => 3 + Math.floor(h.level / 2);
  const maxGlueck = h => 2 + (D().voelker[h.volk].glueck || 0);
  function defense(h) {
    const a = h.gear.ruestung;
    return 10 + Math.min(h.attr.gew, a && a.maxGew !== undefined ? a.maxGew : 9) + (a ? a.bonus : 0);
  }
  function weapon(h) { return h.gear.waffe || D().items.faust; }
  const attackMod = h => h.attr[weapon(h).attr] + prof(h) + (weapon(h).bonus || 0);
  function damageExpr(h) {
    const w = weapon(h), v = D().voelker[h.volk];
    const flat = h.attr[w.attr] + (w.bonus || 0) + (!w.fern && v.nah ? v.nah : 0);
    return w.die + (flat ? (flat > 0 ? '+' : '') + flat : '');
  }
  function newHero(o) {
    const v = D().voelker[o.volk], attr = {};
    for (const a in D().attrs) attr[a] = (o.attr[a] || 0) + (v.attr[a] || 0);
    const k = o.klasse === 'eigen' ? o.eigen : D().klassen[o.klasse];
    const item = id => id ? { ...D().items[id], id } : null;
    const h = {
      id: o.id, name: o.name, volk: o.volk, klasse: o.klasse, eigen: o.eigen || null, attr,
      skills: [...new Set([...(k.skills || []), ...(v.skill ? [v.skill] : []), ...(o.skills || [])])],
      abilities: k.abilities.slice(0, 2), level: 1, ep: 0, punkte: 0,
      gear: { waffe: item(k.waffe), ruestung: item(k.ruestung), talisman: null },
      look: o.look, bio: o.bio || '', narben: []
    };
    h.hp = maxHp(h); h.funken = maxFunken(h); h.glueck = maxGlueck(h);
    return h;
  }
  function gainEp(h, n) {
    h.ep += Math.max(0, Math.round(n)); let ups = 0;
    while (h.level < 10 && h.ep >= epFor(h.level)) {
      h.ep -= epFor(h.level); const before = maxHp(h);
      h.level++; h.punkte++; ups++; h.hp += maxHp(h) - before; h.funken = maxFunken(h);
    }
    return ups;
  }
  // Was ein Aufstieg anbietet: Eigenschaft, neue Fähigkeit oder neue Übung
  function levelChoices(h) {
    const pool = h.klasse === 'eigen' ? Object.keys(D().abilities) : klasse(h).abilities;
    return {
      attrs: Object.keys(h.attr).filter(a => h.attr[a] < 5),
      abilities: pool.filter(a => !h.abilities.includes(a)),
      skills: Object.keys(D().skills).filter(s => !h.skills.includes(s))
    };
  }
  function applyLevel(h, kind, id) {
    if (h.punkte < 1) return false;
    const c = levelChoices(h), before = maxHp(h);
    if (kind === 'attr' && c.attrs.includes(id)) h.attr[id]++;
    else if (kind === 'ability' && c.abilities.includes(id)) h.abilities.push(id);
    else if (kind === 'skill' && c.skills.includes(id)) h.skills.push(id);
    else return false;
    h.hp += maxHp(h) - before; h.punkte--; return true;
  }
  const heal = (h, n) => { const b = h.hp; h.hp = Math.min(maxHp(h), h.hp + n); return h.hp - b; };
  function rest(h, full) {
    heal(h, full ? 999 : Math.ceil(maxHp(h) / 2));
    h.funken = maxFunken(h); h.glueck = maxGlueck(h);
  }

  /* ---------- Rucksack ---------- */
  function addItem(inv, it, n) {
    const same = inv.find(x => x.name === it.name && x.typ === it.typ);
    if (same) same.n += n || 1; else inv.push({ ...it, n: n || 1 });
  }
  function takeItem(inv, name) {
    const i = inv.findIndex(x => x.name === name);
    if (i < 0) return null;
    const it = { ...inv[i] }; delete it.n;
    if (--inv[i].n <= 0) inv.splice(i, 1);
    return it;
  }
  function equip(h, inv, name) {
    const it = inv.find(x => x.name === name);
    if (!it || !['waffe', 'ruestung', 'talisman'].includes(it.typ)) return false;
    const got = takeItem(inv, name), old = h.gear[it.typ];
    h.gear[it.typ] = got; if (old) addItem(inv, old);
    return true;
  }

  /* ---------- Kampf ---------- */
  const alive = u => u.hp > 0;
  const side = (c, s) => Object.values(c.units).filter(u => u.side === s);
  function scaleEnemies(ids, partySize, level) {
    // Eine kleine Gruppe trifft auf weniger und zähe Gruppen auf mehr Gegner; der Anführer bleibt immer.
    const max = Math.min(6, partySize + 1);
    const sorted = ids.slice().sort((a, b) => (D().bestiarium[b.art || b].boss ? 1 : 0) - (D().bestiarium[a.art || a].boss ? 1 : 0));
    const list = sorted.slice(0, max);
    const f = [0, 0.8, 1.15, 1.4, 1.6, 1.8][Math.min(5, partySize)] * (1 + 0.27 * (level - 1) + 0.15 * Math.max(0, level - 3));
    return list.map(e => {
      const art = e.art || e, b = D().bestiarium[art];
      return {
        art, name: e.name || b.name, max: Math.max(3, Math.round(b.hp * f * (b.boss && partySize === 2 ? 0.7 : 1))), def: b.def + Math.floor((level - 1) / 3),
        att: b.att + (partySize > 2 || (partySize > 1 && !b.boss) ? 1 : 0) + Math.floor(level / 2), die: b.die, plus: Math.floor((level + 1) / 2) - (partySize === 1 ? 1 : 0),
        fern: !!b.fern, ini: b.ini || 0, ep: b.ep, gold: b.gold || 0, boss: !!b.boss, spezial: b.spezial || null
      };
    });
  }
  function startCombat(g, heroes, enemies) {
    const units = {}, order = [];
    for (const h of heroes) {
      units[h.id] = {
        id: h.id, side: 'held', name: h.name.split(' ')[0], hp: Math.max(1, h.hp), max: maxHp(h), def: defense(h),
        funken: h.funken, maxFunken: maxFunken(h), row: weapon(h).fern ? 'hinten' : 'vorn', status: {}, ini: die(g, 20) + h.attr.gew
      };
    }
    if (heroes.length && !heroes.some(h => units[h.id].row === 'vorn')) units[heroes[0].id].row = 'vorn';
    const seen = {};
    enemies.forEach((e, i) => {
      const id = 'g' + i, same = enemies.filter(x => x.name === e.name).length;
      seen[e.name] = (seen[e.name] || 0) + 1;
      units[id] = { ...e, id, side: 'gegner', name: same > 1 ? e.name + ' ' + seen[e.name] : e.name, hp: e.max, row: e.fern ? 'hinten' : 'vorn', status: {}, ini: die(g, 20) + e.ini, cd: 0 };
    });
    // Anführer handeln gegen eine Gruppe zweimal pro Runde
    const zuege = Object.values(units).map(u => ({ id: u.id, ini: u.ini }));
    if (heroes.length > 1) for (const u of Object.values(units)) if (u.boss) zuege.push({ id: u.id, ini: u.ini - 10 });
    order.push(...zuege.sort((a, b) => b.ini - a.ini).map(z => z.id));
    const c = { round: 1, order, i: 0, units, moved: false, stats: { dealt: 0, taken: 0 } };
    planAll(g, c);
    return c;
  }
  const current = c => c.units[c.order[c.i]];
  function reach(c, u, fern) {
    const foes = side(c, u.side === 'held' ? 'gegner' : 'held').filter(x => alive(x) && !x.status.verborgen);
    if (fern) return foes;
    const front = foes.filter(x => x.row === 'vorn');
    return front.length ? front : foes;
  }
  function planAll(g, c) { for (const u of side(c, 'gegner')) if (alive(u)) plan(g, c, u); }
  // Gegner kündigen an, was sie vorhaben. Die Gruppe kann darauf reagieren.
  function plan(g, c, u) {
    const taunt = u.status.gereizt && c.units[u.reiz];
    const targets = taunt && alive(taunt) ? [taunt] : reach(c, u, u.fern);
    const s = u.spezial;
    if (s && !u.cd && next(g) < s.chance && !(s.art === 'heilen' && side(c, 'gegner').every(x => !alive(x) || x.hp > x.max * 0.6))) {
      u.plan = { art: s.art, name: s.name, ziel: ['alle', 'heilen', 'schutz'].includes(s.art) || !targets.length ? null : pick(g, targets).id };
      return;
    }
    u.plan = { art: 'angriff', name: 'Angriff', ziel: targets.length ? pick(g, targets).id : null };
  }
  const defOf = u => u.def + (u.status.geschuetzt ? 3 : 0);
  const attBonus = u => (u.status.gesegnet ? 2 : 0) - (u.status.geschwaecht ? 3 : 0);
  function hitOdds(att, u) { return Math.max(5, Math.min(95, (21 - (defOf(u) - att)) * 5)); }

  function hurt(c, u, n, ev) {
    n = Math.max(1, n); u.hp = Math.max(0, u.hp - n);
    c.stats[u.side === 'gegner' ? 'dealt' : 'taken'] += n;
    ev.push({ k: 'schaden', id: u.id, n });
    if (!u.hp) { u.status = {}; ev.push({ k: 'faellt', id: u.id }); }
  }
  function setStatus(u, st, dauer, ev, by) {
    if (!alive(u)) return;
    if (st === 'betaeubt') {
      if (u.status.standfest || (u.boss && next(by.g) < 0.5)) { ev.push({ k: 'text', id: u.id, t: `${u.name} schüttelt die Betäubung ab.` }); return; }
    }
    if (st === 'gereizt') u.reiz = by.id;
    u.status[st] = Math.max(u.status[st] || 0, dauer);
    ev.push({ k: 'status', id: u.id, st });
  }
  function strike(g, c, u, t, o, ev) {
    const d = die(g, 20), hidden = u.status.verborgen, att = o.att + attBonus(u);
    const crit = d === 20 || (hidden && d > 1), hit = crit || (d !== 1 && d + att >= defOf(t));
    ev.push({ k: 'wurf', id: u.id, ziel: t.id, d, mod: att, gegen: defOf(t), hit, crit, name: o.name });
    if (!hit) return false;
    let n = roll(g, o.die).total;
    if (crit) n += roll(g, o.die.replace(/[+-]\d+$/, '')).total;
    hurt(c, t, n, ev);
    if (o.status) setStatus(t, o.status, o.dauer, ev, { g, id: u.id });
    return true;
  }
  function validTargets(c, h, act) {
    const u = c.units[h.id];
    if (act.typ === 'angriff') return reach(c, u, weapon(h).fern).map(x => x.id);
    if (act.typ === 'idee') return side(c, 'gegner').filter(alive).map(x => x.id);
    if (act.typ === 'trank') return side(c, 'held').map(x => x.id);
    if (act.typ === 'faehigkeit') {
      const a = D().abilities[act.id];
      if (a.ziel === 'feind') return reach(c, u, a.fern || (a.waffe && weapon(h).fern)).map(x => x.id);
      if (a.ziel === 'freund') return side(c, 'held').map(x => x.id);
      return null; // wirkt ohne Zielwahl
    }
    return null;
  }
  function abilityAtt(h, a) { return a.waffe ? attackMod(h) : h.attr[a.attr] + prof(h); }
  function abilityDie(h, a) {
    if (a.waffe) { const e = damageExpr(h), m = e.match(/^(\d*d\d+)(.*)$/); return m[1] + (a.die ? '+' + a.die : '') + m[2]; }
    const m = h.attr[a.attr]; return a.die + (m ? (m > 0 ? '+' : '') + m : '');
  }
  // Führt die Handlung eines Helden aus. Gibt Ereignisse zurück oder null, wenn sie nicht erlaubt ist.
  function heroAct(g, c, h, act) {
    const u = c.units[h.id], ev = [], t = act.ziel && c.units[act.ziel];
    if (outcome(c) || current(c).id !== h.id) return null;
    const valid = validTargets(c, h, act);
    if (valid && !valid.includes(act.ziel)) return null;
    if (act.typ === 'reihe') {
      if (c.moved) return null;
      u.row = u.row === 'vorn' ? 'hinten' : 'vorn'; c.moved = true;
      return [{ k: 'text', id: u.id, t: `${u.name} geht nach ${u.row}.`, frei: true }];
    }
    let reveal = false;
    if (act.typ === 'angriff') {
      strike(g, c, u, t, { att: attackMod(h), die: damageExpr(h), name: weapon(h).name }, ev); reveal = true;
    } else if (act.typ === 'verteidigen') {
      setStatus(u, 'geschuetzt', 2, ev, { g, id: u.id });
      if (u.funken < u.maxFunken) { u.funken++; ev.push({ k: 'text', id: u.id, t: `${u.name} geht in Deckung und sammelt einen Funken.` }); }
      else ev.push({ k: 'text', id: u.id, t: `${u.name} geht in Deckung.` });
    } else if (act.typ === 'trank') {
      const n = roll(g, act.item.heil).total, b = t.hp;
      t.hp = Math.min(t.max, t.hp + n); ev.push({ k: 'heilung', id: t.id, n: t.hp - b, name: act.item.name });
    } else if (act.typ === 'faehigkeit') {
      const a = D().abilities[act.id];
      if (!h.abilities.includes(act.id) || u.funken < a.kosten) return null;
      u.funken -= a.kosten;
      ev.push({ k: 'text', id: u.id, t: `${u.name}: ${a.name}.` });
      const own = side(c, 'held'), foes = side(c, 'gegner').filter(alive);
      if (a.art === 'angriff') {
        const targets = a.ziel === 'feinde' ? foes : [t], o = { att: abilityAtt(h, a), die: abilityDie(h, a), status: a.status, dauer: a.dauer, name: a.name };
        for (const x of targets) for (let i = 0; i < (a.mal || 1); i++) if (alive(x)) strike(g, c, u, x, o, ev);
        reveal = true;
      } else if (a.art === 'heilen') {
        for (const x of a.ziel === 'gruppe' ? own : a.ziel === 'selbst' ? [u] : [t]) {
          const b = x.hp; x.hp = Math.min(x.max, x.hp + Math.max(1, roll(g, abilityDie(h, a)).total));
          ev.push({ k: 'heilung', id: x.id, n: x.hp - b, name: a.name });
        }
      } else {
        const targets = a.ziel === 'gruppe' ? own.filter(alive) : a.ziel === 'selbst' ? [u] : a.ziel === 'feinde' ? foes : [t];
        for (const x of targets) { setStatus(x, a.status, a.dauer, ev, { g, id: u.id }); if (a.status2) setStatus(x, a.status2, a.dauer, ev, { g, id: u.id }); }
        if (a.status === 'gereizt') for (const x of targets) if (alive(x)) plan(g, c, x);
      }
    } else if (act.typ === 'idee') {
      const gr = act.grade; reveal = true;
      if (gr === 'krit' || gr === 'ok' || gr === 'preis') {
        if (act.wirkung === 'schaden') hurt(c, t, roll(g, (gr === 'krit' ? '3d6+' : '2d6+') + h.level).total, ev);
        else if (act.wirkung === 'schutz') for (const x of side(c, 'held').filter(alive)) setStatus(x, 'geschuetzt', 2, ev, { g, id: u.id });
        else setStatus(t, act.wirkung === 'betaeubt' ? 'betaeubt' : 'geschwaecht', gr === 'krit' ? 3 : 2, ev, { g, id: u.id });
      }
      if (gr === 'preis') hurt(c, u, die(g, 4), ev);
      if (gr === 'patzer') setStatus(u, 'geschwaecht', 2, ev, { g, id: u.id });
    } else if (act.typ === 'flucht') {
      if (['krit', 'ok', 'preis'].includes(act.grade)) { c.fled = true; if (act.grade === 'preis') hurt(c, u, die(g, 6), ev); }
      else ev.push({ k: 'text', id: u.id, t: 'Der Weg hinaus ist versperrt.' });
    } else return null;
    if (reveal) delete u.status.verborgen;
    endTurn(g, c, ev);
    return ev;
  }
  function enemyAct(g, c) {
    const u = current(c), ev = [];
    if (u.side !== 'gegner' || outcome(c)) return ev;
    let p = u.plan || {}, s = u.spezial;
    let t = p.ziel && c.units[p.ziel];
    if (p.ziel && (!t || !alive(t) || t.status.verborgen || !(reach(c, u, u.fern).includes(t) || u.reiz === t.id && u.status.gereizt))) {
      const r = reach(c, u, u.fern); t = r.length ? pick(g, r) : null;
    } else if (!p.ziel && p.art === 'angriff') { const r = reach(c, u, u.fern); t = r.length ? pick(g, r) : null; }
    const dmg = e => e + (u.plus ? (u.plus > 0 ? '+' : '') + u.plus : '');
    if (p.art === 'alle') {
      ev.push({ k: 'text', id: u.id, t: `${u.name}: ${p.name}!` });
      for (const x of side(c, 'held').filter(alive)) strike(g, c, u, x, { att: u.att, die: s.die, status: s.status, dauer: s.dauer, name: p.name }, ev);
    } else if (p.art === 'heilen') {
      const w = side(c, 'gegner').filter(alive).sort((a, b) => a.hp / a.max - b.hp / b.max)[0], b = w.hp;
      w.hp = Math.min(w.max, w.hp + roll(g, s.die).total); ev.push({ k: 'heilung', id: w.id, n: w.hp - b, name: p.name });
    } else if (p.art === 'schutz') {
      ev.push({ k: 'text', id: u.id, t: `${u.name}: ${p.name}.` });
      for (const x of side(c, 'gegner').filter(alive)) setStatus(x, 'geschuetzt', 2, ev, { g, id: u.id });
    } else if (!t) ev.push({ k: 'text', id: u.id, t: `${u.name} sucht vergeblich nach einem Ziel.` });
    else if (p.art === 'schwer') strike(g, c, u, t, { att: u.att, die: dmg(s.die), status: s.status, dauer: s.dauer, name: p.name }, ev);
    else strike(g, c, u, t, { att: u.att, die: dmg(u.die), name: 'Angriff' }, ev);
    if (p.art !== 'angriff') u.cd = u.boss ? 3 : 2; else if (u.cd) u.cd--;
    if (c.order.indexOf(u.id, c.i + 1) > 0) plan(g, c, u);
    endTurn(g, c, ev);
    return ev;
  }
  function tick(u) { for (const s in u.status) if (--u.status[s] <= 0) delete u.status[s]; }
  function endTurn(g, c, ev) {
    tick(current(c)); c.moved = false;
    for (let guard = 0; guard < 40 && !outcome(c); guard++) {
      c.i++;
      if (c.i >= c.order.length) { c.i = 0; c.round++; planAll(g, c); }
      const u = current(c);
      if (!alive(u)) continue;
      if (u.status.brennend) { hurt(c, u, die(g, 4), ev); if (!alive(u)) continue; }
      if (u.status.betaeubt) {
        delete u.status.betaeubt; u.status.standfest = 3; tick(u);
        ev.push({ k: 'text', id: u.id, t: `${u.name} ist betäubt und verliert den Zug.` }); continue;
      }
      return;
    }
  }
  function outcome(c) {
    if (c.fled) return 'flucht';
    if (!side(c, 'gegner').some(alive)) return 'sieg';
    if (!side(c, 'held').some(alive)) return 'niederlage';
    return null;
  }
  // Schreibt das Ergebnis zurück auf die Helden
  function finishCombat(g, c, heroes) {
    const res = outcome(c), ep = res === 'sieg' ? side(c, 'gegner').reduce((a, u) => a + u.ep, 0) : 0;
    const gold = res === 'sieg' ? side(c, 'gegner').reduce((a, u) => a + (u.gold ? die(g, u.gold) : 0), 0) : 0;
    const gefallen = [];
    for (const h of heroes) {
      const u = c.units[h.id];
      if (!u.hp) gefallen.push(h.id);
      h.hp = Math.max(1, u.hp); h.funken = u.funken;
    }
    const ups = heroes.filter(h => ep && gainEp(h, ep)).map(h => h.id);
    return { res, ep, gold, gefallen, ups };
  }
  // Einfache Automatik: für "Auto" im Kampf und für die Balance-Tests
  function autoAct(c, h, inv) {
    const u = c.units[h.id], own = side(c, 'held'), foes = side(c, 'gegner').filter(alive);
    const weak = own.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    const can = h.abilities.map(id => ({ id, a: D().abilities[id] })).filter(x => x.a.kosten <= u.funken);
    if (weak.hp < weak.max * 0.4) {
      const x = can.find(x => x.a.art === 'heilen' && (x.a.ziel === 'freund' || (x.a.ziel === 'selbst' && weak.id === h.id)));
      if (x) return { typ: 'faehigkeit', id: x.id, ziel: x.a.ziel === 'freund' ? weak.id : null };
      const p = (inv || []).find(i => i.typ === 'trank');
      if (p) return { typ: 'trank', item: p, ziel: weak.id };
    }
    const area = can.find(x => x.a.art === 'angriff' && x.a.ziel === 'feinde');
    if (area && foes.length >= 3) return { typ: 'faehigkeit', id: area.id, ziel: null };
    const low = ids => ids.map(i => c.units[i]).sort((a, b) => a.hp - b.hp)[0];
    for (const x of can) if (x.a.art === 'angriff' && x.a.ziel === 'feind') {
      const v = validTargets(c, h, { typ: 'faehigkeit', id: x.id });
      if (v.length) return { typ: 'faehigkeit', id: x.id, ziel: low(v).id };
    }
    const v = validTargets(c, h, { typ: 'angriff' });
    return v.length ? { typ: 'angriff', ziel: low(v).id } : { typ: 'verteidigen' };
  }

  KL.rules = {
    next, die, pick, shuffle, parseDice, roll, grade, odds, prof, epFor, klasse, skillMod, checkParts, bestHero, maxHp, maxFunken, maxGlueck,
    defense, weapon, attackMod, damageExpr, newHero, gainEp, levelChoices, applyLevel, heal, rest, addItem, takeItem, equip,
    scaleEnemies, startCombat, current, validTargets, hitOdds, attBonus, abilityAtt, abilityDie, heroAct, enemyAct, outcome, finishCombat, autoAct, side, alive
  };
})(globalThis);
