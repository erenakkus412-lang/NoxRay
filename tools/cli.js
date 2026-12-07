// Komut satırından analiz:  node tools/cli.js dosya.exe   (dosya ÇALIŞTIRILMAZ, sadece okunur)
const fs = require('fs'), path = require('path');
const Core = require(path.join(__dirname, '..', 'build', 'core.js'));
(async () => {
  const files = process.argv.slice(2);
  if (!files.length) { console.log('Kullanım: node tools/cli.js <dosya> [dosya2 ...]'); return; }
  for (const f of files) {
    const r = await Core.analyze(new Uint8Array(fs.readFileSync(f)), path.basename(f));
    console.log('\n== ' + f + '\nRisk: ' + r.risk + '/100   Tür: ' + r.family.join(', '));
    for (const x of r.findings.filter(x => !x.dead).sort((a, b) => (b.ew ?? b.w) - (a.ew ?? a.w)).slice(0, 15))
      console.log(' - ' + x.t + (x.ctx ? '  [' + x.ctx.label + ']' : '') + (x.d ? '\n     ' + x.d.slice(0, 200) : ''));
    for (const n of r.notes || []) console.log(' * ' + n.slice(0, 300));
  }
})();
