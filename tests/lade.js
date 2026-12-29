// Lädt die Browser-Skripte in Node. Reihenfolge wie in index.html.
const fs = require('fs'), path = require('path');
module.exports = (...namen) => { for (const n of namen) { const p = path.join(__dirname, '..', 'js', n + '.js'); if (fs.existsSync(p)) require(p); } return globalThis.KB; };
