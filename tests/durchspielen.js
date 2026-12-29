// Zufallsspieler im echten Browser: node tests/durchspielen.js [Anzahl] [Glocke|Streifzug|Frei]
// Braucht Playwright und einen Server auf Port 8080 (npm start).
const { chromium } = require('playwright');
let runden = 0;
const antwort = p => {
  const n = Math.random(); runden++;
  if (p.includes('Entscheide, ob dafür eine Probe')) return JSON.stringify({ probe: n < .7, fertigkeit: 'schleichen', sg: 12, vorteil: n < .2, grund: 'Es ist eng.', einsatz: 'Lärm.' });
  if (p.includes('SZENE AUS DEM ABENTEUERBUCH')) return JSON.stringify({ weg: n < .3 ? 0 : null, fertigkeit: 'taeuschen', sg: 11, erfolg: 'Es klappt.', preis: 'Fast.', fehlschlag: 'Nein.' });
  if (p.includes('Mitten im Kampf')) return JSON.stringify({ fertigkeit: 'athletik', sg: 12, wirkung: ['schaden', 'betaeubt', 'geschwaecht', 'schutz'][n * 4 | 0], erfolg: 'Treffer.', fehlschlag: 'Daneben.' });
  if (n < .05) return 'Kein JSON, nur Text.';
  return JSON.stringify({ text: 'Der Nebel <img src=x onerror="window.XSS=1"> steigt.\n\nEtwas knarrt.', ort: n < .3 ? 'Steg <b>' : '', kulisse: n < .5 ? 'moor' : 'halle', optionen: [{ text: 'Warten', fertigkeit: null }, { text: 'Klettern', fertigkeit: 'athletik', sg: 13 }, { text: 'Reden', fertigkeit: 'ueberzeugen', sg: 9 }], effekte: { gold: 5, ep: 20, schaden: n < .3 ? [{ held: 'alle', wurf: '1d6' }] : [], gegenstaende: n < .2 ? [{ name: 'Rostschwert', typ: 'waffe', eigenschaft: 'kra', wuerfel: '1d8', bonus: 1 }] : [], rast: n > .85 }, gegner: n > .7 && n < .85 ? [{ art: 'wolf', name: 'Nebelwolf' }, { art: 'ratte' }] : [], merken: ['Fakt ' + (n * 99 | 0)], auftrag: { titel: 'Den Steg finden', ziel: 'Such ihn', status: n > .95 ? 'erledigt' : 'aktiv' }, uhr: n < .4 ? { name: 'Flut', plus: 1, max: 6 } : null, ende: n > .96 || runden % 60 === 0 ? 'gut' : null });
};
(async () => {
  const b = await chromium.launch(), errs = [];
  async function spiel(name, claude, start, saat) {
    const p = await b.newPage({ viewport: { width: 1100, height: 800 }, reducedMotion: 'reduce' }); let calls = 0;
    p.on('pageerror', e => errs.push(name + ': ' + e.stack)); p.on('console', m => m.type() === 'error' && !/ERR_FAILED|404/.test(m.text()) && errs.push(name + ': ' + m.text()));
    if (claude) {
      await p.exposeFunction('__a', x => { calls++; return antwort(x); });
      await p.addInitScript(() => { window.claude = { use: async n => n === 'sample' ? async (i, o) => { const t = await window.__a(i[0].content); if (o.onText) for (let k = 40; k < t.length; k += 60) o.onText({ text: t.slice(0, k), delta: '' }); if (Math.random() < .04) throw { code: 'rate_limited' }; return { text: t }; } : null }; });
    }
    await p.goto('http://localhost:8080/'); await p.waitForTimeout(150); await p.evaluate(s => { KL.debug.S.rng.s = s; KL.debug.S.set.tempo = 50; KL.debug.S.set.ton = false; }, saat); await p.evaluate(start);
    const seen = new Set(); let ende = null, i = 0;
    for (; i < 900 && !ende; i++) {
      ende = await p.evaluate(() => {
        const S = KL.debug.S, c = S.camp; if (!c) return 'kein Abenteuer'; if (c.ende && !c.probe) return c.ende.art + ': ' + c.ende.fazit;
        if (Math.random() < .12) { const t = document.querySelector('#frei-text'); if (t && !t.disabled) { t.value = ['Ich werfe Sand in die Augen', 'Ich klettere hoch', 'Ich rede mit ihm', 'Ich tanze'][Math.random() * 4 | 0]; t.form.requestSubmit(); return null; } }
        if (Math.random() < .03) { const u = document.querySelector('[data-a=undo]:not(:disabled)'); if (u) { u.click(); return null; } }
        const z = [...document.querySelectorAll('.figur.ziel')], l = [...document.querySelectorAll('#dock [data-a]:not(:disabled)')].filter(x => !['undo', 'lassen', 'fliehen', 'abbrechen', 'vorlesen'].includes(x.dataset.a));
        if (c.kampf && !c.probe && Math.random() < .5) { const a = document.querySelector('[data-a=auto]'); if (a) { a.click(); return null; } }
        const all = z.length && Math.random() < .5 ? z : l; if (all.length) all[Math.random() * all.length | 0].click();
        const bad = S.heroes.find(h => h.hp < 1 || h.hp > KL.rules.maxHp(h) || h.funken < 0 || h.glueck < 0); if (bad && !S.camp?.kampf) throw new Error('ungültiger Held ' + JSON.stringify(bad)); if (S.gold < 0) throw new Error('Gold negativ'); return null;
      });
      seen.add(await p.evaluate(() => KL.debug.S.camp?.scene)); await p.waitForTimeout(claude ? 25 : 12);
      if (i === 40) { await p.reload(); await p.waitForTimeout(100); await p.evaluate(() => { const w = document.querySelector('[data-a=weiter]'); if (w) w.click(); }); }
    }
    if (!ende) errs.push(name + ' hängt: ' + await p.evaluate(() => { const c = KL.debug.S.camp, u = KL.debug.ui, k = c.kampf; return JSON.stringify({ scene: c.scene, busy: u.busy, wait: u.wait, rolling: u.rolling, probe: c.probe, offen: !!c.offen, kampf: k && { r: k.c.round, dran: k.c.order[k.c.i], tp: Object.values(k.c.units).map(x => x.name + ' ' + x.hp) }, dock: document.querySelector('#dock').innerText.slice(0, 300) }); }));
    if (await p.evaluate(() => window.XSS)) errs.push(name + ': HTML aus Antwort ausgeführt');
    console.log(`${name}: ${[...seen].length} Szenen, ${ende || 'läuft noch nach ' + i + ' Schritten'}${claude ? ', ' + calls + ' Aufrufe' : ''}`); await p.close();
  }
  const glocke = () => document.querySelector('[data-a=glocke]').click();
  const brett = a => `document.querySelector('.schild[data-v=brett]').click(); document.querySelector('dialog [data-a=${a}]').click()`;
  const n = +process.argv[2] || 3, nur = process.argv[3] || ''; let alle = [];
  for (let s = 1; s <= n; s++) alle.push(['Glocke ' + s, s % 3 === 0, glocke, s * 1234], ['Streifzug ' + s, false, brett('streif'), s * 777], ['Frei ' + s, true, brett('freistart'), s * 55]);
  alle = alle.filter(x => x[0].startsWith(nur));
  // Vier Partien gleichzeitig
  await Promise.all([0, 1, 2, 3].map(async () => { for (let x; (x = alle.shift());) await spiel(...x); }));
  console.log(errs.length ? [...new Set(errs)].slice(0, 6).join('\n\n') : 'keine Fehler'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
