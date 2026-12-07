// ---------- çalışma akışı: hangi satırlar gerçekten çalışır? ----------
const FLOW=(()=>{
const BRACE=new Set(['ps','js','sh','php','cs','c','hta']);
const CI=new Set(['ps','vbs','bat']);
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function strip(l,lang){ // yorum ve metinleri temizle (yaklaşık)
 let s=l.replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g,m=>m[0]+' '.repeat(Math.max(0,m.length-2))+m[0]);
 if(lang==='ps'||lang==='py'||lang==='sh'||lang==='rb'||lang==='pl')s=s.replace(/(^|\s)#.*$/,'$1');
 else if(lang==='js'||lang==='php'||lang==='cs'||lang==='c')s=s.replace(/(^|[^:])\/\/.*$/,'$1');
 else if(lang==='vbs')s=s.replace(/'.*$/,'').replace(/^\s*rem\b.*$/i,'');
 else if(lang==='bat')s=s.replace(/^\s*(::|rem\b).*$/i,'');
 return s}
function analyze(lines,lang){
 if(!lang||!/^(ps|js|py|sh|vbs|bat|php|c)$/.test(lang)||lines.length>60000)return null;
 const N=lines.length,code=new Array(N+1).fill(''),isCode=new Array(N+1).fill(false),depth=new Array(N+2).fill(0);
 // çok satırlı yorum / metin blokları
 let inBlk=false,inHere=null,inTri=null;
 for(let i=1;i<=N;i++){let l=lines[i-1];
  if(lang==='ps'){if(inHere){if(/^\s*["']@/.test(l))inHere=null;code[i]='';isCode[i]=true;continue}if(inBlk){if(/#>/.test(l)){inBlk=false;l=l.slice(l.indexOf('#>')+2)}else continue}if(/<#/.test(l)&&!/#>/.test(l.slice(l.indexOf('<#')))){inBlk=true;l=l.slice(0,l.indexOf('<#'))}l=l.replace(/<#.*?#>/g,'');if(/@["']\s*$/.test(l))inHere=true}
  if(lang==='c'&&/^\s*#/.test(l)){code[i]='';isCode[i]=false;continue}
  if((lang==='js'||lang==='php'||lang==='c')){if(inBlk){if(/\*\//.test(l)){inBlk=false;l=l.slice(l.indexOf('*/')+2)}else continue}l=l.replace(/\/\*.*?\*\//g,'');if(/\/\*/.test(l)){inBlk=true;l=l.slice(0,l.indexOf('/*'))}}
  if(lang==='py'){if(inTri){if(l.includes(inTri)){inTri=null}code[i]='';isCode[i]=true;continue}const m=l.match(/("""|''')/);if(m&&(l.split(m[1]).length-1)%2===1)inTri=m[1]}
  const s=strip(l,lang);code[i]=s;isCode[i]=s.trim().length>0}
 // parantez derinliği
 if(BRACE.has(lang)){let d=0;for(let i=1;i<=N;i++){depth[i]=d;for(const c of code[i]){if(c==='{')d++;else if(c==='}')d=Math.max(0,d-1)}}depth[N+1]=d}
 const ind=i=>{const m=lines[i-1].match(/^[ \t]*/)[0];return m.replace(/\t/g,'    ').length};
 // fonksiyonlar
 const funcs=[];
 const endBrace=(s)=>{let d=depth[s],seen=false;for(let i=s;i<=N;i++){for(const c of code[i]){if(c==='{'){d++;seen=true}else if(c==='}'){d--;if(seen&&d===depth[s])return i}}}return N};
 for(let i=1;i<=N;i++){const c=code[i];let m,name=null;
  if(lang==='ps'&&(m=c.match(/^\s*(?:function|filter)\s+(?:(?:global|script|private):)?([\w-]+)/i)))name=m[1];
  else if(lang==='js'&&((m=c.match(/^\s*(?:export\s+)?(?:async\s+)?function\s*\*?\s*([\w$]+)\s*\(/))||(m=c.match(/^\s*(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>)/))))name=m[1];
  else if(lang==='sh'&&((m=c.match(/^\s*function\s+([\w-]+)/))||(m=c.match(/^\s*([\w-]+)\s*\(\)\s*\{?/))))name=m[1];
  else if(lang==='php'&&(m=c.match(/^\s*(?:public|private|protected|static|\s)*function\s+(\w+)\s*\(/i)))name=m[1];
  else if(lang==='c'&&depth[i]===0&&!/^\s*(return|else|delete|new|typedef|using|case|goto)\b/.test(c)&&(m=c.match(/^\s*((?:[\w:<>,~]+[\s*&]+)+)([A-Za-z_~]\w*(?:::[~A-Za-z_]\w*)*)\s*\(([^;{}]*)\)\s*(?:const\s*)?(?:noexcept\s*)?(?:override\s*)?\{?\s*$/))&&!/^(if|for|while|switch|sizeof|catch|return)$/.test(m[2])){let nx='';for(let k=i;k<=Math.min(N,i+3);k++){nx+=code[k];if(/[{;]/.test(code[k]))break}if(/\{/.test(nx)&&!/^[^{]*;/.test(nx))name=m[2].split('::').pop()}
  if(name&&BRACE.has(lang)){let e=endBrace(i);if(e===i&&!/\{/.test(code[i])){for(let k=i+1;k<=Math.min(N,i+3);k++)if(/\{/.test(code[k])){e=endBrace(k);break}}funcs.push({name,s:i,e});continue}
  if(lang==='py'&&(m=c.match(/^(\s*)(?:async\s+)?def\s+(\w+)\s*\(/))){const d0=ind(i);let e=i;for(let k=i+1;k<=N;k++){if(!isCode[k])continue;if(ind(k)<=d0)break;e=k}
   let dec=false;for(let k=i-1;k>=1;k--){if(!isCode[k])continue;if(/^\s*@/.test(code[k])){dec=true;continue}break}
   let cls=null;if(d0>0)for(let k=i-1;k>=1;k--){if(!isCode[k])continue;if(ind(k)<d0){const cm=code[k].match(/^\s*class\s+(\w+)/);if(cm)cls=cm[1];break}}
   funcs.push({name:m[2],s:i,e,dec,cls});continue}
  if(lang==='vbs'&&(m=c.match(/^\s*(?:(?:Private|Public)\s+)?(Sub|Function)\s+(\w+)/i))){let e=N;for(let k=i+1;k<=N;k++)if(new RegExp('^\\s*End\\s+'+m[1]+'\\b','i').test(code[k])){e=k;break}funcs.push({name:m[2],s:i,e});continue}}
 // iç içe fonksiyonları dışarıdakilerden ayır
 const owner=new Array(N+1).fill(-1);funcs.forEach((f,fi)=>{for(let k=f.s;k<=f.e;k++)if(owner[k]===-1||funcs[owner[k]].s<f.s)owner[k]=fi});
 // hiç çalışmayan bloklar: if($false) / if False: / If False Then
 const blocks=[];
 for(let i=1;i<=N;i++){const c=code[i];let m;
  if(BRACE.has(lang)&&(m=c.match(/^\s*(?:\}\s*)?(?:if|while|elseif)\s*\(\s*(\$false|false|0|\$null|null|!\s*1|!\s*true|\$true\s*-eq\s*\$false)\s*\)/i))){let k=i;if(!/\{/.test(c))for(let j=i+1;j<=Math.min(N,i+2);j++)if(/\{/.test(code[j])){k=j;break}const e=endBrace(k);blocks.push({s:i,e,why:'"'+lines[i-1].trim().slice(0,40)+'" koşulu hiçbir zaman doğru olmaz'})}
  else if(lang==='py'&&(m=c.match(/^(\s*)(?:if|while)\s+(False|0|None|not\s+True)\s*:/))){const d0=ind(i);let e=i;for(let k=i+1;k<=N;k++){if(!isCode[k])continue;if(ind(k)<=d0)break;e=k}blocks.push({s:i,e,why:'"'+m[2]+'" koşulu hiçbir zaman doğru olmaz'})}
  else if(lang==='vbs'&&/^\s*If\s+(False|0)\s+Then\s*$/i.test(c)){let d=1,e=N;for(let k=i+1;k<=N;k++){if(/^\s*If\b.*\bThen\s*$/i.test(code[k]))d++;else if(/^\s*End\s+If\b/i.test(code[k])){if(--d===0){e=k;break}}}blocks.push({s:i,e,why:'"If False" koşulu hiçbir zaman doğru olmaz'})}
  else if(lang==='sh'&&/^\s*if\s+(false|\[\s*0\s*-eq\s*1\s*\])\s*;\s*then/.test(c)){let d=1,e=N;for(let k=i+1;k<=N;k++){if(/^\s*if\b/.test(code[k]))d++;else if(/^\s*fi\b/.test(code[k])&&--d===0){e=k;break}}blocks.push({s:i,e,why:'"if false" koşulu hiçbir zaman doğru olmaz'})}}
 const inBlock=new Array(N+1).fill(-1);blocks.forEach((b,bi)=>{for(let k=b.s+1;k<=b.e;k++)if(inBlock[k]===-1)inBlock[k]=bi});
 // programı bitiren satırlar
 const TERM={ps:/^\s*(return|exit)\b/i,py:/^(sys\.exit|exit|quit|os\._exit)\s*\(|^raise\s+SystemExit\b/,js:/^\s*(process\.exit\s*\(|return\b|process\.abort\s*\()/,sh:/^\s*(exit|return)\b/,vbs:/^\s*WScript\.Quit\b/i,php:/^\s*(exit|die)\b|^\s*return\b/i,bat:/^\s*(exit(\s+\/b)?\b|goto\s+:?eof\b)/i};
 const topLevel=i=>owner[i]===-1&&inBlock[i]===-1&&(lang==='py'?ind(i)===0:BRACE.has(lang)?depth[i]===0:true);
 const live=new Array(N+1).fill(false),why=new Map(),terms=[];let term=0;
 // dinamik çalıştırma: kesinlik düşer
 const dyn=[];
 if(lang==='bat'){ // etiket bölümleri
  const labels=[];for(let i=1;i<=N;i++){const m=code[i].match(/^\s*:([\w.-]+)\s*$/);if(m&&!/^:/.test(m[1]))labels.push({name:m[1].toLowerCase(),i})}
  const sec=[];let st=1;for(const l of labels){sec.push({s:st,e:l.i-1,name:st===1?null:null});st=l.i}sec.push({s:st,e:N});for(let k=1;k<sec.length;k++)sec[k].name=labels[k-1].name;
  const secOf=new Map(sec.map((s,k)=>[s.name,k]));const doneS=new Set();const q=[0];const reached=new Map();
  while(q.length){const k=q.shift();if(doneS.has(k)||!sec[k])continue;doneS.add(k);let stop=false;
   for(let i=sec[k].s;i<=sec[k].e;i++){if(!isCode[i])continue;live[i]=true;const c=code[i];
    for(const m of c.matchAll(/\b(?:goto|call)\s+:?([\w.-]+)/gi)){const t=secOf.get(m[1].toLowerCase());if(t!==undefined){if(!reached.has(t))reached.set(t,i);q.push(t)}}
    if(/%[\w]+%|!\w+!/.test(c)&&/\b(call|goto)\b/i.test(c))dyn.push(i);
    if(/^\s*(exit(\s+\/b)?\b|goto\s+:?eof\b|goto\s+:?[\w.-]+\s*$)/i.test(c)){terms.push({line:i,text:c.trim()});for(let j=i+1;j<=sec[k].e;j++)if(isCode[j]&&!why.has(j))why.set(j,'Satır '+i+'\'deki "'+c.trim().slice(0,30)+'" komutu akışı burada kesiyor');stop=true;break}}
   if(!stop&&k+1<sec.length&&!doneS.has(k+1)){reached.set(k+1,reached.get(k+1)||'akış');q.push(k+1)}}
  const fl=sec.slice(1).map((s,k)=>({name:':'+s.name,s:s.s,e:s.e,called:doneS.has(k+1),callers:reached.has(k+1)&&reached.get(k+1)!=='akış'?[reached.get(k+1)]:[],fall:reached.get(k+1)==='akış'}));
  for(let k=1;k<sec.length;k++)if(!doneS.has(k))for(let i=sec[k].s;i<=sec[k].e;i++)if(isCode[i]&&!why.has(i))why.set(i,'":'+sec[k].name+'" etiketine hiçbir goto/call gitmiyor ve üstteki kod buraya akmıyor');
  return finish(fl)}
 for(let i=1;i<=N;i++){if(!isCode[i])continue;if(term){if(owner[i]===-1&&inBlock[i]===-1&&!why.has(i))why.set(i,'Satır '+term+'\'deki "'+lines[term-1].trim().slice(0,30)+'" komutu betiği burada bitiriyor; bu satıra hiç gelinmez');continue}
  if(owner[i]!==-1||inBlock[i]!==-1){if(owner[i]===-1&&inBlock[i]!==-1)why.set(i,blocks[inBlock[i]].why);continue}
  if(lang!=='py'&&BRACE.has(lang)&&depth[i]>0){live[i]=true;continue}
  live[i]=true;if(TERM[lang]&&TERM[lang].test(code[i])&&topLevel(i)){term=i;terms.push({line:i,text:lines[i-1].trim()})}}
 // fonksiyon tanımı betik bittikten sonra mı? (PowerShell/Python/Shell tanımı çalıştırılmadan kullanamaz)
 const needDef=lang==='ps'||lang==='py'||lang==='sh';
 const fl=funcs.map(f=>({...f,called:false,callers:[],defDead:!!(needDef&&term&&f.s>term&&!funcs.some(g=>g!==f&&g.s<f.s&&g.e>=f.e))}));
 const scan=(i)=>{const c=code[i];if(/\b(IEX|Invoke-Expression|eval|exec|Execute|ExecuteGlobal|Function\()\b|&\s*\$|\.\s*\$|getattr\(|globals\(\)\[|window\[/i.test(c))dyn.push(i);
  fl.forEach((f,fi)=>{if(f.called&&f.callers.length>4)return;if(i>=f.s&&i<=f.e&&i===f.s)return;const re=new RegExp('(^|[^\\w$-])'+esc(f.name)+'(?![\\w$-])',CI.has(lang)?'i':'');if(re.test(c)){if(!f.callers.includes(i))f.callers.push(i);if(!f.called&&!f.defDead){f.called=true;queue.push(fi)}}})};
 const queue=[];
 const wake=(fi,why,line)=>{const f=fl[fi];if(f.called||f.defDead)return;f.called=true;if(line)f.callers.push(line);f.auto=why;queue.push(fi)};
 const clsRef=new Map();fl.forEach((f,fi)=>{if(f.cls){if(!clsRef.has(f.cls))clsRef.set(f.cls,[]);clsRef.get(f.cls).push(fi)}});
 const scanCls=i=>{for(const [cn,ms] of clsRef){const re=new RegExp('(^|[^\\w])'+esc(cn)+'(?![\\w])');if(re.test(code[i])&&!/^\s*class\s/.test(code[i]))for(const fi of ms)wake(fi,'"'+cn+'" sınıfı kullanılıyor; metotları nesne üzerinden çağrılır',i)}};
 const scan0=scan;
 const scanAll=i=>{scan0(i);if(clsRef.size)scanCls(i)};
 fl.forEach((f,fi)=>{if(f.dec&&!(term&&f.s>term&&owner[f.s]===-1))wake(fi,'dekoratörlü fonksiyon; çerçeve (Qt, Flask vb.) tarafından çağrılır')});
 for(let i=1;i<=N;i++)if(live[i])scanAll(i);
 while(queue.length){const fi=queue.shift();const f=fl[fi];for(let i=f.s;i<=f.e;i++){if(!isCode[i]||owner[i]!==fi)continue;if(inBlock[i]!==-1&&inBlock[i]>=0&&blocks[inBlock[i]].s>f.s){why.set(i,blocks[inBlock[i]].why);continue}live[i]=true;scanAll(i)}}
 const drain=()=>{while(queue.length){const fi=queue.shift();const f=fl[fi];for(let i=f.s;i<=f.e;i++){if(!isCode[i]||owner[i]!==fi)continue;if(inBlock[i]!==-1&&blocks[inBlock[i]].s>f.s){why.set(i,blocks[inBlock[i]].why);continue}live[i]=true;scanAll(i)}}};
 // otomatik çağrılan isimler (olay fonksiyonları)
 const AUTO={vbs:/^(AutoOpen|Auto_Open|AutoExec|AutoClose|Document_Open|Document_Close|Workbook_Open|Workbook_BeforeClose|Window_onload|Window_OnLoad|Class_Initialize|Class_Terminate|\w+_(Click|Change|Load|Open|Initialize|Activate|onclick|onload))$/i,js:/^(onload|onclick|main|init|setup)$/i,py:/^(__\w+__|main|setup|run)$/,c:/^(main|wmain|_tmain|WinMain|wWinMain|_tWinMain|DllMain|ServiceMain|DriverEntry)$/};
 fl.forEach((f,fi)=>{if(!f.called&&!f.defDead&&AUTO[lang]&&AUTO[lang].test(f.name)&&(lang!=='py'||!f.cls))wake(fi,'olay / giriş fonksiyonu; sistem tarafından kendiliğinden çağrılabilir')});drain();
 // kesin olmayan durumlar: dinamik çağrı, kütüphane / modül dosyası
 const full=code.join('\n');const anyCalled=fl.some(f=>f.called&&!f.auto);
 const lib=(lang==='js'&&/module\.exports|exports\.\w+\s*=|^\s*export\s/m.test(full))||(lang==='ps'&&/Export-ModuleMember/i.test(full))||(lang==='php'&&/^\s*(class|namespace)\s/m.test(full)&&!term)||(fl.length>=2&&!anyCalled&&!term);
 const dynLive=dyn.some(i=>live[i]);
 if(lib||dynLive){fl.forEach((f,fi)=>{if(!f.called&&!f.defDead){wake(fi,lib?'çağrıldığı bu dosyada görülmüyor; dosya bir kütüphane/modül gibi, başka koddan çağrılabilir':'çağrıldığı görülmüyor, ama kod dinamik çağrı yapıyor (satır '+dyn.filter(i=>live[i]).slice(0,3).join(', ')+'); gizlice çağrılıyor olabilir');fl[fi].uncertain=true}});drain()}
 fl.forEach((f,fi)=>{if(f.called)return;for(let i=f.s;i<=f.e;i++)if(isCode[i]&&!live[i]&&!why.has(i))why.set(i,f.defDead?'"'+f.name+'" fonksiyonunun tanımına hiç ulaşılmıyor (satır '+term+'\'de betik bitiyor)':'"'+f.name+'" fonksiyonu hiçbir yerden çağrılmıyor')});
 for(const b of blocks)for(let i=b.s+1;i<=b.e;i++)if(isCode[i]){live[i]=false;why.set(i,b.why)}
 return finish(fl);
 function finish(fl){const dead=new Set(),kind=new Map();for(let i=1;i<=N;i++)if(isCode[i]&&!live[i]){dead.add(i);if(!why.has(i))why.set(i,'Bu satıra hiçbir çalışan koddan ulaşılmıyor');const w=why.get(i);kind.set(i,/bitiriyor|kesiyor|tanımına hiç ulaşılmıyor/.test(w)?'term':/koşulu/.test(w)?'block':'uncalled')}
  const codeLines=isCode.filter(Boolean).length;
  return{isCode,dead,why,terms,funcs:fl.map(f=>({name:f.name,s:f.s,e:f.e,called:f.called,callers:f.callers.slice(0,8),defDead:!!f.defDead,fall:!!f.fall,auto:f.auto||'',cls:f.cls||'',uncertain:!!f.uncertain})),kind,blocks,codeLines,liveLines:codeLines-dead.size,dyn:[...new Set(dyn)].slice(0,20),lang}}
}
return{analyze};
})();
