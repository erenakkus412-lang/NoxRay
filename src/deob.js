// ---------- şifre çözme / gizleme kaldırma ----------
const DEOB=(()=>{
const pr=s=>{if(!s)return 0;let ok=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);if((c>=32&&c<127)||c===9||c===10||c===13||c>=0xA0)ok++}return ok/s.length};
const bytesToLatin=b=>{let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return s};
function b64bytes(t){t=t.replace(/\\n|\s/g,'').replace(/-/g,'+').replace(/_/g,'/');if(t.length%4===1||!/^[A-Za-z0-9+\/]+=*$/.test(t))return null;try{const d=atob(t.length%4?t+'='.repeat(4-t.length%4):t);const o=new Uint8Array(d.length);for(let i=0;i<d.length;i++)o[i]=d.charCodeAt(i);return o}catch(e){return null}}
function hexbytes(t){if(t.length%2||!/^[0-9a-fA-F]+$/.test(t))return null;const o=new Uint8Array(t.length/2);for(let i=0;i<o.length;i++)o[i]=parseInt(t.substr(i*2,2),16);return o}
// bayt dizisini anlamlı bir şeye çevir: metin / UTF-16 metin / sıkıştırılmış / program
async function interpret(b,depth=0){
 if(!b||!b.length)return null;
 if(b[0]===0x4D&&b[1]===0x5A)return{kind:'exe',bytes:b,label:'Windows programı (MZ)'};
 if(b[0]===0x7F&&b[1]===0x45&&b[2]===0x4C)return{kind:'exe',bytes:b,label:'Linux programı (ELF)'};
 if(b[0]===0x50&&b[1]===0x4B&&b[2]===3)return{kind:'bin',bytes:b,label:'ZIP arşivi'};
 if(depth<3){if(b[0]===0x1F&&b[1]===0x8B){const d=await U.inflateLoose(b,'gzip');if(d)return Object.assign(await interpret(d,depth+1)||{kind:'bin',bytes:d},{via:'gzip'})}
  if(b[0]===0x78&&(b[1]===0x9C||b[1]===0xDA||b[1]===0x01||b[1]===0x5E)){const d=await U.inflateLoose(b,'deflate');if(d)return Object.assign(await interpret(d,depth+1)||{kind:'bin',bytes:d},{via:'zlib'})}}
 // UTF-16LE?
 if(b.length>=8){let z=0;for(let i=1;i<Math.min(b.length,400);i+=2)if(b[i]===0)z++;if(z>=Math.min(b.length,400)/2*0.9){let s='';for(let i=0;i+1<b.length;i+=2)s+=String.fromCharCode(b[i]|(b[i+1]<<8));if(pr(s)>0.95)return{kind:'text',text:s,label:'UTF-16 metin'}}}
 let s=U.utf8.decode(b);if(pr(s)>0.93&&/[A-Za-z]{3}/.test(s))return{kind:'text',text:s,label:'metin'};
 s=bytesToLatin(b);{let a=0;for(let i=0;i<b.length;i++){const c=b[i];if(c>=32&&c<127||c===9||c===10||c===13)a++}if(a/b.length>0.9&&pr(s)>0.93&&/[A-Za-z]{3}/.test(s))return{kind:'text',text:s,label:'metin'}}
 if(depth<1&&b.length>=16){const d=await U.inflateLoose(b,'deflate-raw',8e6);if(d&&d.length>b.length*0.8){const r=await interpret(d,depth+1);if(r&&r.kind!=='bin')return Object.assign(r,{via:'deflate'})}}
 return null}
function xorTry(nums){let best=null;for(let k=1;k<256;k++){let s='';for(const n of nums)s+=String.fromCharCode((n^k)&255);const p=pr(s);if(p>0.97&&/[A-Za-z]{4}/.test(s)&&(!best||p>best.p))best={k,s,p}}return best}
const OBF_ALPHA='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';const STD='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
function obfB64(s){let t='';for(const c of s){const i=OBF_ALPHA.indexOf(c);if(i<0)return null;t+=STD[i]}try{let d=atob(t.replace(/=+$/,'')+'='.repeat((4-t.replace(/=+$/,'').length%4)%4));try{d=decodeURIComponent(escape(d))}catch(e){}return pr(d)>0.9?d:null}catch(e){return null}}
const rot13=s=>s.replace(/[a-z]/gi,c=>String.fromCharCode((c<='Z'?90:122)>=(c=c.charCodeAt(0)+13)?c:c-26));

// metin betiğini temizle
async function script(text,lang){
 const steps={};const pay=[];const st=(k,n=1)=>{steps[k]=(steps[k]||0)+n};
 let t=text;const L=t.length;if(L>3e6)return{clean:t,steps:[],payloads:[]};
 const q=s=>JSON.stringify(s).slice(1,-1).replace(/'/g,"\\'");
 for(let round=0;round<6;round++){const before=t;
  // PowerShell ters tırnak
  t=t.replace(/([A-Za-z])`([A-Za-z])/g,(m,a,b)=>{if('0abefnrtv'.includes(b)&&!/[A-Za-z]/.test(b+'x'))return m;st('PowerShell ` işaretleri kaldırıldı');return a+b});
  // [char]NN
  t=t.replace(/\[char\][ \t]*\(?[ \t]*(0x[0-9a-f]+|\d{1,5})[ \t]*\)?/gi,(m,n)=>{const c=Number(n);if(c<32||c>126)return m;st('[char] kodları çözüldü');return"'"+(c===39?"''":String.fromCharCode(c))+"'"});
  t=t.replace(/\[char\[\]\]\s*\(\s*((?:\d{1,3}\s*,\s*)+\d{1,3})\s*\)\s*-join\s*(['"])\2/gi,(m,l)=>{st('[char[]] dizisi çözüldü');return"'"+l.split(',').map(x=>String.fromCharCode(+x)).join('').replace(/'/g,"''")+"'"});
  t=t.replace(/\(\s*((?:\d{1,3}\s*,\s*){3,}\d{1,3})\s*\)\s*\|\s*(?:%|foreach(?:-object)?)\s*\{\s*\[char\]\s*\$_\s*\}/gi,(m,l)=>{st('karakter kodu dizisi çözüldü');return"'"+l.split(',').map(x=>String.fromCharCode(+x)).join('')+"'"});
  // String.fromCharCode / chr() / Chr()
  t=t.replace(/String\.fromCharCode\(\s*((?:(?:0x[0-9a-f]+|\d+)\s*,\s*)*(?:0x[0-9a-f]+|\d+))\s*\)/gi,(m,l)=>{const s=l.split(',').map(x=>String.fromCharCode(Number(x.trim()))).join('');if(pr(s)<0.9)return m;st('String.fromCharCode çözüldü');return JSON.stringify(s)});
  t=t.replace(/\bChrW?\(\s*(\d{1,5})\s*\)/g,(m,n)=>{const c=+n;if(c<32||c>126)return m;st('VBS Chr() çözüldü');return'"'+(c===34?'""':String.fromCharCode(c))+'"'});
  t=t.replace(/\bchr\(\s*(0x[0-9a-f]+|\d{1,5})\s*\)/gi,(m,n)=>{const c=Number(n);if(c<32||c>126)return m;st('Python chr() çözüldü');return"'"+(c===39?"\\'":c===92?'\\\\':String.fromCharCode(c))+"'"});
  t=t.replace(/(['"])\1\.join\(\s*(?:map\(\s*chr\s*,|\(?\s*chr\(\w+\)\s*for\s+\w+\s+in)\s*\[\s*((?:\d{1,3}\s*,\s*)+\d{1,3})\s*\]\s*\)?\s*\)/g,(m,qq,l)=>{st('Python karakter listesi çözüldü');return JSON.stringify(l.split(',').map(x=>String.fromCharCode(+x)).join(''))});
  t=t.replace(/bytes\(\s*\[\s*((?:\d{1,3}\s*,\s*)+\d{1,3})\s*\]\s*\)(?:\.decode\(\s*\))?/g,(m,l)=>{const s=l.split(',').map(x=>String.fromCharCode(+x)).join('');if(pr(s)<0.9)return m;st('bytes([...]) çözüldü');return JSON.stringify(s)});
  // \x41 \u0041 kaçışları
  t=t.replace(/(?:\\x[0-9a-fA-F]{2}){3,}|(?:\\u[0-9a-fA-F]{4}){3,}/g,m=>{const s=m.replace(/\\x([0-9a-f]{2})|\\u([0-9a-f]{4})/gi,(x,a,b)=>String.fromCharCode(parseInt(a||b,16)));if(pr(s)<0.9||/["'\\]/.test(s))return m;st('\\x / \\u kaçışları çözüldü');return s});
  // %41 URL kodlama
  t=t.replace(/(?:unescape|decodeURIComponent|decodeURI)\(\s*(['"])((?:%[0-9a-fA-F]{2}|[^'"%\n]){6,})\1\s*\)/g,(m,qq,s)=>{try{const d=decodeURIComponent(s);st('URL kodlaması çözüldü');return JSON.stringify(d)}catch(e){return m}});
  // format operatörü  ("{1}{0}" -f 'b','a')
  t=t.replace(/\(\s*["']((?:\{\d+\}|[^"'{}\n])+)["']\s*-f\s*((?:'[^'\n]*'\s*,\s*)*'[^'\n]*')\s*\)/gi,(m,f,args)=>{const a=[...args.matchAll(/'([^'\n]*)'/g)].map(x=>x[1]);const r=f.replace(/\{(\d+)\}/g,(x,i)=>a[+i]??x);st('PowerShell -f formatı çözüldü');return"'"+r.replace(/'/g,"''")+"'"});
  // ters çevirme
  t=t.replace(/StrReverse\(\s*"([^"\n]*)"\s*\)/gi,(m,s)=>{st('StrReverse çözüldü');return'"'+[...s].reverse().join('')+'"'});
  t=t.replace(/(['"])([^'"\n]{4,})\1\s*\[\s*::\s*-1\s*\]/g,(m,qq,s)=>{st('[::-1] ters çevirme çözüldü');return qq+[...s].reverse().join('')+qq});
  t=t.replace(/(['"])([^'"\n]{4,})\1\s*\.split\(\s*(['"])\3\s*\)\s*\.reverse\(\s*\)\s*\.join\(\s*(['"])\4\s*\)/g,(m,qq,s)=>{st('reverse() çözüldü');return qq+[...s].reverse().join('')+qq});
  // .replace('x','') ve -replace
  t=t.replace(/(['"])([^'"\n]*)\1\s*\)?\s*\.(?:replace|Replace)\(\s*(['"])([^'"\n]+)\3\s*,\s*(['"])([^'"\n]*)\5\s*\)/g,(m,q1,s,q2,a,q3,b)=>{st('.replace() çözüldü');return q1+s.split(a).join(b)+q1});
  t=t.replace(/(['"])([^'"\n]*)\1\s*-c?replace\s*(['"])([^'"\n]+)\3\s*,\s*(['"])([^'"\n]*)\5/gi,(m,q1,s,q2,a,q3,b)=>{try{st('-replace çözüldü');return q1+s.replace(new RegExp(a,'gi'),b)+q1}catch(e){return m}});
  // rot13
  t=t.replace(/codecs\.decode\(\s*(['"])([^'"\n]+)\1\s*,\s*(['"])rot_?13\3\s*\)/g,(m,qq,s)=>{st('rot13 çözüldü');return JSON.stringify(rot13(s))});
  // metin birleştirme 'a'+'b'  "a" & "b"
  for(let k=0;k<50;k++){const b=t;t=t.replace(/'([^'\n\\]*)'\s*\+\s*'([^'\n\\]*)'/g,(m,a,c)=>{st('parçalı metinler birleştirildi');return"'"+a+c+"'"}).replace(/"([^"\n\\$`]*)"\s*\+\s*"([^"\n\\$`]*)"/g,(m,a,c)=>{st('parçalı metinler birleştirildi');return'"'+a+c+'"'}).replace(/"([^"\n]*)"\s*&\s*"([^"\n]*)"/g,(m,a,c)=>{st('parçalı metinler birleştirildi');return'"'+a+c+'"'});if(b===t)break}
  // gereksiz parantez ('abc') -> 'abc'
  t=t.replace(/(^|[=,;\s+])\([ \t]*('[^'\n]*')[ \t]*\)/g,'$1$2');
  if(t===before)break}
 // Batch: değişken genişletme
 if(lang==='bat'||/^\s*@?echo\s+off/im.test(t)||/%[a-z0-9_]+:~\-?\d+,\-?\d+%/i.test(t)){
  const V={};const lines=t.split(/\r?\n/);let changed=0,obfC=0;
  const exp=s=>s.replace(/%([A-Za-z0-9_#$@]+)(?::~(-?\d+)(?:,(-?\d+))?)?%/g,(m,n,a,b)=>{const v=V[n.toLowerCase()];if(v===undefined)return m;changed++;if(a!==undefined)obfC++;if(a===undefined)return v;let s0=+a,len=b===undefined?undefined:+b;if(s0<0)s0=Math.max(0,v.length+s0);let r=v.slice(s0);if(len!==undefined)r=len<0?r.slice(0,len):r.slice(0,len);return r});
  const out=lines.map(l=>{for(const mm of l.matchAll(/(?:%[A-Za-z0-9_#$@]+%){2,}/g)){const ns=mm[0].split('%').filter(Boolean);if(ns.every(n=>V[n.toLowerCase()]!==undefined&&V[n.toLowerCase()].length<=6))obfC+=ns.length}let x=exp(l);const m=x.match(/^\s*set\s+(?:\/a\s+)?"?([^=\s"]+)=([^"\r\n]*)"?\s*$/i);if(m)V[m[1].toLowerCase()]=m[2];return x.replace(/\^(?=[^\^])/g,'')});
  if(changed){if(obfC>=3)st('Batch değişken gizlemesi çözüldü',obfC);else st('Batch değişkenleri yerine kondu (normal kullanım)',changed);t=out.join('\n')}}
 // Base64 / hex metinler
 let n=0;const seen=new Set();
 const lit=/(['"])([A-Za-z0-9+\/=_\-\s\\n]{24,})\1|\b([A-Za-z0-9+\/]{40,}={0,2})\b/g;let m;const reps=[];
 while((m=lit.exec(t))&&n<400){if(m[2]&&/[A-Za-z]{2,} +[A-Za-z]{2,}/.test(m[2]))continue;const raw=(m[2]||m[3]).replace(/\\n|\s/g,'');if(raw.length<20||seen.has(raw))continue;seen.add(raw);if(!/^[0-9a-fA-F]+$/.test(raw)&&!/[0-9+\/=]/.test(raw)&&raw.length<64)continue;if(/^[A-Za-z]+(_[A-Za-z]+)+$/.test(raw))continue;
  let by=null,how='';if(/^[0-9a-fA-F]+$/.test(raw)&&raw.length%2===0&&raw.length>=20){by=hexbytes(raw);how='hex'}else{by=b64bytes(raw);how='base64'}
  if(!by||by.length<6)continue;const r=await interpret(by);if(!r)continue;n++;
  const line=t.slice(0,m.index).split('\n').length;const rec={how:how+(r.via?' → '+r.via:''),line,from:raw.slice(0,80),kind:r.kind,label:r.label};
  if(r.kind==='text'){rec.text=r.text;if(r.text.length<400&&!/[\r\n]/.test(r.text)&&m[1])reps.push([m[0],m[1]+r.text.replace(new RegExp(m[1],'g'),'\\'+m[1])+m[1]])}else rec.bytes=r.bytes;
  pay.push(rec);st(how+' metin çözüldü')}
 for(const [a,b] of reps)t=t.split(a).join(b);
 // sayı dizileri (XOR anahtarını kır)
 const ar=/\[\s*((?:(?:0x[0-9a-f]+|\d{1,3})\s*,\s*){11,}(?:0x[0-9a-f]+|\d{1,3}))\s*\]/gi;while((m=ar.exec(t))&&pay.length<500){const nums=m[1].split(',').map(x=>Number(x.trim())&255);const s=String.fromCharCode(...nums);const line=t.slice(0,m.index).split('\n').length;
  if(pr(s)>0.95&&/[A-Za-z]{3}/.test(s)){pay.push({how:'sayı dizisi → metin',line,from:m[1].slice(0,60),kind:'text',text:s});st('sayı dizisi çözüldü');continue}
  const x=xorTry(nums);if(x){pay.push({how:'XOR anahtarı 0x'+x.k.toString(16)+' kırıldı',line,from:m[1].slice(0,60),kind:'text',text:x.s});st('XOR şifresi kırıldı')}}
 // javascript-obfuscator metin dizileri
 const arr=/\[\s*((?:'[^'\n]{2,}'\s*,\s*){9,}'[^'\n]*')\s*\]/g;while((m=arr.exec(t))&&pay.length<500){const items=[...m[1].matchAll(/'([^'\n]*)'/g)].map(x=>x[1]);const dec=items.map(s=>obfB64(s)).filter(Boolean);
  if(dec.length>items.length*0.6){pay.push({how:'gizli metin dizisi (javascript-obfuscator) çözüldü',line:t.slice(0,m.index).split('\n').length,from:items.slice(0,3).join(', '),kind:'text',text:dec.join('\n')});st('JS gizli metin dizisi çözüldü')}}
 return{clean:t,steps:Object.entries(steps).map(([k,v])=>({k,n:v})),payloads:pay}}

// İkili dosyada XOR ile gizlenmiş metinleri bul (tek baytlık anahtar)
function xorScan(b,limit=48e6){const T=['http://','https://','This program','Login Data','discord','webhook','powershell','cmd.exe /c','kernel32','User-Agent','\\Microsoft\\Windows','CurrentVersion\\Run','wallet','password'].map(s=>[...s].map(c=>c.charCodeAt(0)));
 const out=[],seen=new Set();const n=Math.min(b.length,limit);
 for(let i=0;i<n&&out.length<200;i++){const c=b[i];for(const t of T){const k=c^t[0];if(k===0||k===0x20)continue;if(i+t.length>n)continue;let ok=true;for(let j=1;j<t.length;j++)if((b[i+j]^k)!==t[j]){ok=false;break}if(!ok)continue;
   let s=i,e=i+t.length;while(s>0&&i-s<120&&U.isP(b[s-1]^k))s--;while(e<n&&e-i<400&&U.isP(b[e]^k))e++;const key=k+':'+s;if(seen.has(key))continue;seen.add(key);
   let str='';for(let q=s;q<e;q++)str+=String.fromCharCode(b[q]^k);out.push({off:s,key:k,s:str,mz:t.length===12&&t[0]===84});break}}
 return out}
// Yığın üstünde harf harf kurulan metinler (stack strings)
function stackStrings(b,start,end){const out=[];let run=[],runStart=0;
 const close=()=>{if(run.length>=4){let mn=Infinity,mx=-Infinity;for(const r of run){mn=Math.min(mn,r.d);mx=Math.max(mx,r.d+r.v.length)}if(mx-mn<4096){const buf=new Uint8Array(mx-mn);for(const r of run)buf.set(r.v,r.d-mn);
   let seg='';const flush=()=>{if(seg.length>=5)out.push({off:runStart,s:seg});seg=''};
   let wide=true;for(let i=1;i<buf.length;i+=2)if(buf[i]!==0){wide=false;break}
   if(wide&&buf.length>=10){for(let i=0;i<buf.length;i+=2){const c=buf[i];if(U.isP(c))seg+=String.fromCharCode(c);else flush()}flush()}else{for(const c of buf){if(U.isP(c))seg+=String.fromCharCode(c);else flush()}flush()}}}run=[]};
 for(let p=start;p<end-8;){let m=null;const c0=b[p],c1=b[p+1],c2=b[p+2];
  if(c0===0xC6&&c1===0x45)m={d:(b[p+2]<<24)>>24,v:[b[p+3]],l:4};
  else if(c0===0xC6&&c1===0x44&&c2===0x24)m={d:b[p+3],v:[b[p+4]],l:5};
  else if(c0===0xC6&&c1===0x85)m={d:b[p+2]|(b[p+3]<<8)|(b[p+4]<<16)|(b[p+5]<<24),v:[b[p+6]],l:7};
  else if(c0===0xC6&&c1===0x84&&c2===0x24)m={d:b[p+3]|(b[p+4]<<8)|(b[p+5]<<16)|(b[p+6]<<24),v:[b[p+7]],l:8};
  else if(c0===0xC7&&c1===0x45)m={d:(b[p+2]<<24)>>24,v:[b[p+3],b[p+4],b[p+5],b[p+6]],l:7};
  else if(c0===0xC7&&c1===0x44&&c2===0x24)m={d:b[p+3],v:[b[p+4],b[p+5],b[p+6],b[p+7]],l:8};
  else if(c0===0xC7&&c1===0x85)m={d:b[p+2]|(b[p+3]<<8)|(b[p+4]<<16)|(b[p+5]<<24),v:[b[p+6],b[p+7],b[p+8],b[p+9]],l:10};
  if(m&&m.v.some(x=>U.isP(x))&&m.v.every(x=>U.isP(x)||x===0)){if(!run.length)runStart=p;run.push(m);p+=m.l;continue}
  if(run.length)close();p++}
 close();return out.filter((x,i,a)=>!a.slice(0,i).some(y=>y.s===x.s)).slice(0,300)}
return{script,xorScan,stackStrings,interpret,b64bytes,hexbytes,pr,marshal:null};
})();
