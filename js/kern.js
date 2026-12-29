// Gemeinsame Helfer. Alle Dateien sind einfache Skripte und teilen sich den Namensraum KB,
// damit index.html auch per Doppelklick läuft.
(function (G) {
  const KB = G.KB = G.KB || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Zufall mit speicherbarem Zustand: z.s wird mitgeführt, damit Tests denselben Verlauf liefern.
  const zufall = { s: (Date.now() ^ (Math.random() * 1e9)) >>> 0 };
  function rnd() { zufall.s = (zufall.s + 0x6D2B79F5) >>> 0; let t = zufall.s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  const wn = n => 1 + Math.floor(rnd() * n);
  const wahl = a => a[Math.floor(rnd() * a.length)];
  // Fester Zufall aus einem Text, für Karten und Gesichter, die bei jedem Zeichnen gleich aussehen müssen.
  function saat(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let s = h >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const klemm = (n, a, b) => Math.max(a, Math.min(b, n));
  const vz = n => (n < 0 ? '−' + Math.abs(n) : '+' + n);
  const id = v => v + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');

  // Würfelausdruck wie „2d8+1d6-1“. Gibt Summe und Einzelwürfe zurück.
  function zerlege(a) {
    const s = String(a || '0').toLowerCase().replace(/w/g, 'd').replace(/[−–]/g, '-').replace(/\s/g, '');
    if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(s)) return null;
    return s.match(/[+-]?[^+-]+/g).map(t => { const v = t[0] === '-' ? -1 : 1; t = t.replace(/^[+-]/, ''); if (!t.includes('d')) return { v, fest: +t }; const [n, f] = t.split('d'); return { v, n: +(n || 1), f: +f }; });
  }
  function wirf(a, o) {
    o = o || {}; const teile = zerlege(a) || []; let summe = 0; const w = [];
    for (const t of teile) {
      if (t.fest != null) { summe += t.v * t.fest; continue; }
      const n = Math.min(60, t.n) * (o.krit ? 2 : 1);
      for (let i = 0; i < n; i++) { let x = wn(t.f); if (o.mind && x < o.mind) x = o.mind; w.push(x); summe += t.v * x; }
    }
    return { summe: Math.max(0, summe), w };
  }
  const schnitt = a => (zerlege(a) || []).reduce((s, t) => s + t.v * (t.fest != null ? t.fest : t.n * (t.f + 1) / 2), 0);
  // Lesbar machen: „2d8+3“ wird „2W8 + 3“, feste Zahlen werden zusammengezählt
  const wText = a => { const t = zerlege(a); if (!t) return roh(a); const w = t.filter(x => x.fest == null).map(x => (x.v < 0 ? '-' : '+') + x.n + 'd' + x.f).join('').replace(/^\+/, ''), f = t.reduce((n, x) => n + (x.fest != null ? x.v * x.fest : 0), 0); return roh(w ? w + (f ? (f < 0 ? '-' : '+') + Math.abs(f) : '') : String(Math.max(0, f))); };
  const roh = a => String(a).replace(/d/g, 'W').replace(/([+-])/g, ' $1 ').replace(/ - /g, ' − ');
  function mischen(...a) { return a.filter(Boolean).join('+').replace(/\+-/g, '-').replace(/\+\+/g, '+'); }
  Object.assign(KB, { esc, zufall, rnd, wn, wahl, saat, klemm, vz, id, zerlege, wirf, schnitt, wText, mischen });
})(globalThis);
