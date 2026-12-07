// NoxRay builder: merges the src/ files into a single build/index.html.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), src = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
// Order matters: later files use earlier ones.
const CORE = ['util.js','x86.js','formats.js','dotnet.js','rules.js','deob.js','flow.js','profile.js','catalog.js','funcs.js','context.js','analyze.js'];
const core = 'const Core=(()=>{\n' + CORE.map(src).join('\n') + '\n})();';
// English dictionary (Turkish text -> English)
const EN = {};
for (const f of ['en.json', 'en2.json']) {
  const p = path.join(root, 'i18n', f);
  if (!fs.existsSync(p)) continue;
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(p, 'utf8')))) {
    const k2 = k.replace(/^>/, '').trim(), v2 = v.replace(/^>/, '').trim();
    if (k2 && k2 !== v2) EN[k2] = v2;
  }
}
const i18n = src('i18n.js').replace('/*EN*/{}', () => JSON.stringify(EN));
const ui = i18n + '\n' + src('ui.js');
if (/<\/script/i.test(core + ui)) throw new Error('Code contains </script; the HTML would break.');
const out = src('page.html').replace('/*CORE*/', () => core).replace('/*UI*/', () => ui);
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'index.html'), out);
fs.writeFileSync(path.join(root, 'build', 'core.js'), core + '\n;if(typeof module!=="undefined")module.exports=Core;');
console.log('Built: build/index.html (' + (out.length / 1024).toFixed(0) + ' KB, ' + Object.keys(EN).length + ' English phrases)');
