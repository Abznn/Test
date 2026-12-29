// Datenbank im Hintergrund: Heldinnen, Welt, Orte und Bewohner, je ein Eintrag.
// Jeder Eintrag liegt sofort im Browser und, im Claude-Konto, zusätzlich in der Datenbank des Artefakts.
// Der jüngere Stand gewinnt. Gelöschtes bleibt als Vermerk stehen, damit es nicht zurückkehrt.
(function (G) {
  const KB = G.KB, DB = KB.DB = {}, VOR = 'kartenblau:', ARTEN = ['welt', 'held', 'ort', 'figur'];
  let laden = null, wolke = null, warten = new Map(), laeuft = false, uhr = 0, melde = () => {};
  const satz = new Map(); // "art/id" -> {zeit, weg, d}
  DB.stand = 'lokal';
  try { const l = G.localStorage; l.setItem(VOR + 'probe', '1'); l.removeItem(VOR + 'probe'); laden = l; } catch (e) { laden = null; }
  const lokal = (k, e) => { if (!laden) return; try { laden.setItem(VOR + k, JSON.stringify(e)); } catch (x) { DB.voll = true; } };
  const setze = s => { if (DB.stand !== s) { DB.stand = s; melde(s); } };

  DB.lade = () => { if (laden) for (let i = 0; i < laden.length; i++) { const k = laden.key(i); if (!k || !k.startsWith(VOR) || !k.includes('/')) continue; try { const e = JSON.parse(laden.getItem(k)); if (e && e.zeit) satz.set(k.slice(VOR.length), e); } catch (x) { /* unlesbarer Eintrag */ } } return DB.alles(); };
  DB.alles = () => { const S = { welt: null, orte: {}, figuren: {}, helden: {} }; for (const [k, e] of satz) { if (e.weg || !e.d) continue; const [art, id] = k.split('/'), d = JSON.parse(e.d); if (art === 'welt') S.welt = d; else S[{ held: 'helden', ort: 'orte', figur: 'figuren' }[art]][id] = d; } return S; };
  // Kurzangaben stehen offen im Eintrag, damit die Datenbank auch ohne das Spiel lesbar ist
  const kopf = (art, d) => art === 'held' ? { name: d.n, volk: KB.R.volkName(d), klasse: KB.R.klasseName(d), stufe: d.stufe, status: d.status, aussehen: d.aussehen } : { name: d.n };
  DB.sichere = (art, id, d) => { const k = art + '/' + id, neu = JSON.stringify(d), alt = satz.get(k); if (alt && alt.d === neu && !alt.weg) return; const e = { zeit: Date.now(), d: neu }; satz.set(k, e); lokal(k, e); schreibe(k, { ...kopf(art, d), ...e }); };
  DB.loesche = (art, id) => { const k = art + '/' + id, e = { zeit: Date.now(), weg: true }; satz.set(k, e); lokal(k, e); schreibe(k, e); };
  function schreibe(k, e) { if (!wolke) return; warten.set(k, e); clearTimeout(uhr); uhr = setTimeout(DB.spuele, 900); }
  // Schreibt nacheinander, nie zwei Aufträge zugleich für denselben Eintrag
  DB.spuele = async () => {
    if (laeuft || !wolke) return; laeuft = true; let pause = 0;
    while (warten.size) { const [k, e] = warten.entries().next().value; warten.delete(k); const [art, id] = k.split('/'); setze('speichert'); try { await wolke.collection(DB.pfad + '/' + art).doc(id).set(JSON.parse(JSON.stringify(e))); } catch (x) { if (!warten.has(k)) warten.set(k, e); pause = pause ? pause * 2 : 4000; if (pause > 60000) { setze('fehler'); break; } setze('fehler'); await new Promise(r => setTimeout(r, pause)); } }
    laeuft = false; if (!warten.size) setze('gesichert');
  };
  const frist = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('Zeit abgelaufen')), ms))]);
  // Verbindet mit der Datenbank des Kontos und gleicht ab. true, wenn sich dadurch etwas geändert hat.
  DB.verbinde = async (db, uid) => {
    DB.pfad = 'data/users/' + uid + '/kartenblau'; let neu = false; const wer = laden && laden.getItem(VOR + 'konto');
    if (wer && wer !== uid) { for (const k of [...satz.keys()]) { satz.delete(k); laden.removeItem(VOR + k); } neu = true; } if (laden) try { laden.setItem(VOR + 'konto', uid); } catch (e) { /* nur Komfort */ }
    const fern = new Map(); for (const art of ARTEN) { const q = await frist(db.collection(DB.pfad + '/' + art).get(), 10000); for (const s of q.docs) { const d = s.data(); if (d && d.zeit) fern.set(art + '/' + s.id, { zeit: d.zeit, d: d.d, weg: d.weg }); } }
    wolke = db; for (const [k, e] of fern) { const l = satz.get(k); if (!l || l.zeit < e.zeit) { satz.set(k, e); lokal(k, e); neu = true; } }
    for (const [k, e] of satz) { const f = fern.get(k); if (!f || f.zeit < e.zeit) { const [art] = k.split('/'); warten.set(k, e.d ? { ...kopf(art, JSON.parse(e.d)), ...e } : e); } }
    setze('gesichert'); DB.spuele(); return neu;
  };
  DB.hoere = f => { melde = f; };
})(globalThis);
