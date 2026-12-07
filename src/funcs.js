// ---------- dosyanın kullandığı her fonksiyonu topla ve sözlükle açıkla ----------
const FUNCS=(()=>{
const SEVC={steal:9,exfil:9,inject:8,ransom:8,wiper:8,rootkit:8,key:8,rat:7,av:7,priv:6,persist:6,clip:6,screen:6,worm:6,anti:5,exec:5,obf:4,net:4,crypto:3,recon:2,file:1,'':0};
function collect(res){
 const out=new Map();
 const add=(lang,lib,name,key,loc,known)=>{const e=CATALOG.get(lang,key||name)||(known===false?null:null);const id=lang+'|'+lib+'|'+name;let r=out.get(id);
  if(!r){r={lang,lib,name,desc:e?e.desc:'',cat:e?e.cat:'',known:!!e,n:0,locs:[]};out.set(id,r)}r.n++;if(loc&&r.locs.length<20)r.locs.push(loc)};
 // 1) içe aktarılan yerel fonksiyonlar (EXE/DLL/ELF/.NET P/Invoke)
 for(const i of res.imps||[]){const win=/\.(dll|drv|ocx|sys|exe)$/i.test(i.dll)||i.pinv;const lang=win?'Windows API':'Linux (komut / libc)';
  const code=(res.codes||[]).find(c=>c.origin===(i.origin||''));const calls=code&&code.byApi&&code.byApi.get(i.fn);
  const loc=calls&&calls.length?{va:calls[0],origin:i.origin||'',calls:calls.length}:{imp:true,origin:i.origin||''};
  add(lang,(i.origin?i.origin+' → ':'')+i.dll,i.fn,i.fn,loc);const r=out.get(lang+'|'+(i.origin?i.origin+' → ':'')+i.dll+'|'+i.fn);if(r&&calls)r.n=Math.max(1,calls.length)}
 // 2) .NET: IL kodundaki dış çağrılar
 (res.nets||[]).forEach((net,ni)=>{const own=new Set(net.types);net.methods.forEach((m,mi)=>m.il.forEach((x,k)=>{if(x.kind!=='call'&&!(x.kind==='type'&&x.op==='newobj'))return;const full=x.a.replace(/<…>$/,'');const mm=full.match(/^(.*)::([^:]+)$/);if(!mm)return;if(own.has(mm[1]))return;
   const short=mm[1].split(/[./]/).pop()+'::'+mm[2];const lib=mm[1].replace(/\.[^.]+$/,'')||'(genel)';
   const e=CATALOG.get('.NET',short)||CATALOG.get('.NET',mm[1]+'::'+mm[2])||(mm[2]==='.ctor'?CATALOG.get('.NET',mm[1]):null);
   const id='.NET|'+lib+'|'+full;let r=out.get(id);if(!r){r={lang:'.NET',lib,name:full,desc:e?e.desc:'',cat:e?e.cat:'',known:!!e,n:0,locs:[]};out.set(id,r)}r.n++;if(r.locs.length<20)r.locs.push({ni,mi,k,where:m.type+'::'+m.name})}))});
 // 3) Android: DEX çağrıları
 (res.dexes||[]).forEach((d,di)=>d.methods.forEach((m,mi)=>m.ops.forEach((o,oi)=>{if(o.t!=='call')return;if(!/^(android|androidx|java|javax|dalvik|okhttp3|retrofit2|com\.google|kotlin|org\.json|org\.apache)\./.test(o.v))return;
   const cls=o.v.replace(/\.[^.]+$/,'');const e=CATALOG.get('Android / Java',o.v)||CATALOG.get('Android / Java',cls);const id='A|'+o.v;let r=out.get(id);
   if(!r){r={lang:'Android / Java',lib:cls.replace(/\.[^.]+$/,''),name:o.v,desc:e?e.desc:'',cat:e?e.cat:'',known:!!e,n:0,locs:[]};out.set(id,r)}r.n++;if(r.locs.length<20)r.locs.push({di,mi,oi,where:m.cls+'.'+m.name})})));
 // 4) betik kaynakları
 for(const key of res.srcOrder||[]){const src=res.sources[key];if(!src||src.kind==='dosya listesi')continue;const lang=src.lang;const L=noComments(src.lines,lang);
  const loc=i=>({file:key,line:i+1});
  if(lang==='py'){const alias={},from={};
   L.forEach(l=>{let m;if((m=l.match(/^\s*import\s+(.+)$/)))for(const p of m[1].split(',')){const q=p.trim().split(/\s+as\s+/);alias[(q[1]||q[0].split('.')[0]).trim()]=q[1]?q[0].trim():q[0].split('.')[0].trim()}
    if((m=l.match(/^\s*from\s+([\w.]+)\s+import\s+(.+)$/)))for(const p of m[2].replace(/[()]/g,'').split(',')){const q=p.trim().split(/\s+as\s+/);if(q[0])from[(q[1]||q[0]).trim()]=m[1]+'.'+q[0].trim()}});
   L.forEach((l,i)=>{for(const m of l.matchAll(/^\s*(?:import\s+([\w.]+)|from\s+([\w.]+)\s+import)/g)){const mod=m[1]||m[2];const e=CATALOG.get('Python',mod);if(e)add('Python','modül',mod,mod,loc(i))}
    for(const m of l.matchAll(/(?<![\w.])([A-Za-z_][\w]*(?:\.[A-Za-z_]\w*)*)\s*\(/g)){let n=m[1];const first=n.split('.')[0];let full=n;if(from[first])full=from[first]+n.slice(first.length);else if(alias[first])full=alias[first]+n.slice(first.length);
     if(/^(if|for|while|def|class|return|elif|and|or|not|in|print|len|range|str|int|float|list|dict|set|tuple|isinstance|super|type)$/.test(full))continue;
     let e=CATALOG.get('Python',full),k=full;if(!e){const parts=full.split('.');for(let j=parts.length-1;j>=1&&!e;j--){k=parts.slice(0,j).join('.')+'.'+parts[parts.length-1];e=CATALOG.get('Python',k)}}
     if(!e&&full.includes('.')){const tail=full.split('.').slice(-2).join('.');e=CATALOG.get('Python',tail);if(e)k=tail}
     if(e)add('Python',k.split('.').slice(0,-1).join('.')||'yerleşik',k,k,loc(i))}})}
  else if(lang==='ps'){L.forEach((l,i)=>{for(const m of l.matchAll(/(?<![\w$-])([A-Za-z]+-[A-Za-z]+)(?![\w-])/g)){const e=CATALOG.get('PowerShell',m[1]);if(e)add('PowerShell','cmdlet',e.name,e.name,loc(i))}
    for(const m of l.matchAll(/(?:^|[|;({\s])(iex|iwr|irm)(?=[\s(;|]|$)/gi)){const e=CATALOG.get('PowerShell',m[1]);if(e)add('PowerShell','kısaltma',e.name,e.name,loc(i))}
    for(const m of l.matchAll(/\[([\w.]+)\]::(\w+)/g)){const t=m[1].replace(/^System\./i,'');const k1=t+'::'+m[2],k2=t.split('.').pop()+'::'+m[2];const e=CATALOG.get('PowerShell',k1)||CATALOG.get('PowerShell',k2)||CATALOG.get('.NET',k2);add('PowerShell','.NET',m[1]+'::'+m[2],e?(CATALOG.get('PowerShell',k1)?k1:k2):k1,loc(i));const r=out.get('PowerShell|.NET|'+m[1]+'::'+m[2]);if(r&&!r.known&&e){r.known=true;r.desc=e.desc;r.cat=e.cat}}
    for(const m of l.matchAll(/New-Object\s+(?:-TypeName\s+)?(?:-ComObject\s+)?['"]?([\w.]+)/gi)){const e=CATALOG.get('PowerShell',m[1])||CATALOG.get('VBA / VBScript',m[1])||CATALOG.get('.NET',m[1]);add('PowerShell','nesne',m[1],m[1],loc(i));const r=out.get('PowerShell|nesne|'+m[1]);if(r&&e&&!r.known){r.known=true;r.desc=e.desc;r.cat=e.cat}}})}
  else if(lang==='js'||lang==='hta'||lang==='html'){const alias={},dest={};
   L.forEach(l=>{let m;for(m of l.matchAll(/(?:const|let|var)\s+([\w$]+)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)/g))alias[m[1]]=m[2];for(m of l.matchAll(/(?:const|let|var)\s*\{([^}]+)\}\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)/g))for(const p of m[1].split(',')){const q=p.trim().split(/\s*:\s*/);if(q[0])dest[(q[1]||q[0]).trim()]=m[2]+'.'+q[0].trim()}for(m of l.matchAll(/import\s+([\w$]+)\s+from\s+['"]([^'"]+)['"]/g))alias[m[1]]=m[2]});
   L.forEach((l,i)=>{for(const m of l.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)|from\s+['"]([^'"]+)['"]/g)){const mod=(m[1]||m[2]).replace(/^node:/,'');add('JavaScript / Node.js','modül',mod,mod,loc(i))}
    for(const m of l.matchAll(/(?<![\w$.])([\w$]+(?:\.[\w$]+)*)\s*\(/g)){const n=m[1],first=n.split('.')[0];let full=dest[first]?dest[first]+n.slice(first.length):alias[first]?alias[first].replace(/^node:/,'')+n.slice(first.length):n;
     const e=CATALOG.get('JavaScript / Node.js',full);if(e)add('JavaScript / Node.js',full.includes('.')?full.split('.')[0]:'yerleşik',e.name,full,loc(i))}
    for(const k of ['document.cookie','localStorage','navigator.clipboard','process.env','XMLHttpRequest','WebSocket','ActiveXObject'])if(l.includes(k))add('JavaScript / Node.js','tarayıcı / ortam',k,k,loc(i));
    for(const m of l.matchAll(/['"](WScript\.Shell|Scripting\.FileSystemObject|MSXML2\.XMLHTTP|ADODB\.Stream|Shell\.Application)['"]/gi))add('JavaScript / Node.js','COM nesnesi',m[1],m[1],loc(i))})}
  else if(lang==='sh'||lang==='bat'){const cat=lang==='sh'?'Linux (komut / libc)':'Windows komutları';
   L.forEach((l,i)=>{const segs=l.split(/&&|\|\||[;|&]|\$\(|`/);for(let sg of segs){sg=sg.trim().replace(/^[@({\s]+/,'');if(lang==='bat'&&/^(call|start)\s+/i.test(sg)){sg=sg.replace(/^(call|start)\s+("[^"]*"\s+)?/i,'')}
     let w=sg.split(/\s+/);while(w.length&&(/^(sudo|nohup|exec|env|then|do|else|time|nice)$/i.test(w[0])||/^\w+=/.test(w[0])))w.shift();if(!w.length)continue;let c=w[0].replace(/^.*[\\\/]/,'').replace(/\.(exe|com)$/i,'').replace(/["']/g,'');if(!c)continue;
     const e=CATALOG.get(cat,c);if(e)add(cat,'komut',c.toLowerCase(),c,loc(i))}})}
  else if(lang==='vbs'){L.forEach((l,i)=>{for(const m of l.matchAll(/(?:CreateObject|GetObject)\(\s*"([^"]+)"/gi)){add('VBA / VBScript','COM nesnesi',m[1],m[1],loc(i))}
    for(const m of l.matchAll(/\.(Run|Exec|ShellExecute|RegWrite|RegRead|CreateTextFile|OpenTextFile|CopyFile|DeleteFile|SaveToFile|ExpandEnvironmentStrings|Send|Open)\b/gi)){const e=CATALOG.get('VBA / VBScript',m[1]);if(e)add('VBA / VBScript','metot',e.name,e.name,loc(i))}
    for(const m of l.matchAll(/(?<![\w.])(CreateObject|GetObject|Shell|Chr|ChrW|StrReverse|Execute|ExecuteGlobal|Eval|Environ|MsgBox)\s*[\("]/gi)){const e=CATALOG.get('VBA / VBScript',m[1]);if(e)add('VBA / VBScript','fonksiyon',e.name,e.name,loc(i))}
    const s=l.match(/^\s*(?:Private\s+|Public\s+)?Sub\s+(\w+)/i);if(s){const e=CATALOG.get('VBA / VBScript',s[1]);if(e)add('VBA / VBScript','otomatik makro',e.name,e.name,loc(i))}})}
  else if(lang==='c'){L.forEach((l,i)=>{for(const m of l.matchAll(/(?<![\w.>:])([A-Za-z_][A-Za-z0-9_]{2,})\s*\(|\(\s*L?"((?:Nt|Zw|Rtl|Ldr)[A-Z][A-Za-z]+)"\s*,/g)){const raw=m[1]||m[2];const n=raw.replace(/([a-z0-9])[AW]$/,'$1');const e=CATALOG.get('Windows API',n)||CATALOG.get('Windows API',raw)||CATALOG.get('Linux (komut / libc)',raw);if(e)add(e.lang||(CATALOG.get('Windows API',n)||CATALOG.get('Windows API',raw)?'Windows API':'Linux (komut / libc)'),m[2]?'dolaylı çağrı (isimle)':'fonksiyon',e.name,raw,loc(i))}})}
  else if(lang==='cs'){L.forEach((l,i)=>{for(const m of l.matchAll(/(?<![\w])([A-Z][A-Za-z0-9_]*)\.([A-Z][A-Za-z0-9_]*)\s*\(/g)){const e=CATALOG.get('.NET',m[1]+'::'+m[2]);if(e)add('.NET','metot',e.name,m[1]+'.'+m[2],loc(i))}for(const m of l.matchAll(/\bnew\s+([A-Z][A-Za-z0-9_]*)\s*\(/g)){const e=CATALOG.get('.NET',m[1]+'::.ctor');if(e)add('.NET','nesne',e.name,'new '+m[1],loc(i))}})}
  else if(lang==='php'){L.forEach((l,i)=>{for(const m of l.matchAll(/(?<![\w$>:])([a-z_][a-z0-9_]*)\s*\(/gi)){const e=CATALOG.get('PHP',m[1]);if(e)add('PHP','fonksiyon',e.name,e.name,loc(i))}})}}
 // 5) Go / Rust paketleri (derlenmiş programın içindeki paket adları)
 const langs=(res.langs||[]).map(l=>l.n).join(' ');
 if(/Go/.test(langs)||/Rust/.test(langs)){const S=res.S||[];const pick=(lang,keys,re)=>{for(const k of keys){const rx=re(k);const s=S.find(x=>rx.test(x.s));if(s)add(lang,'paket',k,k,{off:s.off,origin:s.origin||'',str:s.s.slice(0,120)})}};
  if(/Go/.test(langs))pick('Go',[...CATALOG.DB['Go'].values()].map(e=>e.name),k=>new RegExp('(^|[\\s(*])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\.|\\b)'));
  if(/Rust/.test(langs))pick('Rust',[...CATALOG.DB['Rust'].values()].map(e=>e.name),k=>new RegExp('[\\\\/]'+k.replace(/[.*+?^${}()|[\]\\-]/g,'\\$&')+'-\\d'))}
 return[...out.values()].sort((a,b)=>(SEVC[b.cat]||0)-(SEVC[a.cat]||0)||b.n-a.n||a.name.localeCompare(b.name))}
return{collect,SEVC};
})();
