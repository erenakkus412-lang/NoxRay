// ---------- ana analiz hattı (dosya asla çalıştırılmaz) ----------
const {TAC,MT,CATS,RULES,API,NETAPI,DEXAPI,LANG,PACK}=RULESET;
const norm=n=>n.replace(/([a-z0-9])[AW]$/,'$1');
const hex=U.hex;
const IOCRE={
 url:/\b(?:https?|ftp|wss?|tcp|stratum\+tcp):\/\/[^\s"'<>\\^`{|}]{4,200}/gi,
 ip:/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?::\d{2,5})?\b/g,
 domain:/\b[a-z0-9][a-z0-9-]{1,62}(?:\.[a-z0-9-]{1,62})*\.(?:com|net|org|io|ru|cn|xyz|top|info|biz|tk|gg|me|cc|onion|su|pw|club|site|online|live|app|dev|tr|ga|ml|cf|ws|link|shop|icu|buzz|cyou|lol|to|vip|pro|fun|space|website|store)\b/g,
 email:/\b[A-Za-z0-9._%+-]{2,40}@[A-Za-z0-9.-]{2,60}\.[A-Za-z]{2,10}\b/g,
 btc:/\bbc1[a-z0-9]{25,59}\b/g,eth:/\b0x[a-fA-F0-9]{40}\b/g,xmr:/\b4[0-9AB][1-9A-HJ-NP-Za-km-z]{93}\b/g,
 reg:/\b(?:HKEY_[A-Z_]+|HKLM|HKCU|HKCR)(?::)?\\[^\s"'<>]{3,200}|\bSOFTWARE\\+(?:Microsoft|Wow6432Node|Classes|Policies)\\+[^\s"'<>]{3,200}/gi,
 path:/\b[A-Za-z]:\\[^\s"*?<>|]{3,200}|%(?:APPDATA|LOCALAPPDATA|TEMP|TMP|USERPROFILE|PROGRAMDATA|WINDIR|PUBLIC)%\\[^\s"*?<>|]{2,200}|(?:^|\s)\/(?:etc|tmp|var|usr|home|root|dev\/shm|lib\/systemd)\/[^\s"'<>]{2,200}/gi};
const BENIGN=/^(?:www\.)?(microsoft|windows|google|apple|mozilla|w3|xml|schemas|openxmlformats|adobe|python|github|digicert|verisign|globalsign|sectigo|symantec|thawte|usertrust|comodoca|android|gnu|apache|oracle|java|sun|jquery|ietf|unicode|nuget|msdn|debian|ubuntu|gstatic|googleapis)\./;

function magic(b,name){const m=(...a)=>a.every((v,i)=>b[i]===v);const ext=(name.split('.').pop()||'').toLowerCase();
 if(m(0x4D,0x5A))return['pe','Windows programı'];if(m(0x7F,0x45,0x4C,0x46))return['elf','Linux / Android yerel program (ELF)'];
 if(m(0x50,0x4B,0x03,0x04)||m(0x50,0x4B,0x05,0x06))return['zip','ZIP tabanlı arşiv'];if(U.latin(b,0,8)==='!<arch>\n')return['ar',ext==='deb'?'Debian paketi (.deb)':'ar arşivi'];
 if(m(4,0,0,0)&&U.latin(b,16,24)==='{"files"')return['asar','Electron uygulama paketi (.asar)'];if(m(0x25,0x50,0x44,0x46))return['pdf','PDF belgesi'];if(m(0xD0,0xCF,0x11,0xE0))return['ole',ext==='msi'?'Windows Installer (MSI)':'Eski Office belgesi (OLE)'];
 if(m(0xCF,0xFA,0xED,0xFE)||m(0xCE,0xFA,0xED,0xFE)||m(0xCA,0xFE,0xBA,0xBE)&&b[7]<20)return['macho','macOS programı (Mach-O)'];if(m(0xCA,0xFE,0xBA,0xBE))return['class','Java sınıf dosyası'];
 if(m(0x64,0x65,0x78,0x0A))return['dex','Android DEX kodu'];if(m(0x4C,0,0,0,1,0x14,2,0))return['lnk','Windows kısayolu (.lnk)'];
 if(m(0x52,0x61,0x72,0x21))return['rar','RAR arşivi'];if(m(0x37,0x7A,0xBC,0xAF))return['7z','7z arşivi'];if(m(0x1F,0x8B))return['gz','GZIP arşivi'];if(m(0xFD,0x37,0x7A,0x58,0x5A))return['xz','XZ arşivi'];
 if(b.length>262&&U.latin(b,257,262)==='ustar')return['tar','TAR arşivi'];if(m(0x7B,0x5C,0x72,0x74))return['rtf','RTF belgesi'];if(m(0x03,0,0x08,0))return['axml','Android ikili XML'];
 if(b.length>0x8006&&U.latin(b,0x8001,0x8006)==='CD001')return['iso','ISO disk görüntüsü'];
 const t=U.isText(b);if(t){const L={ps1:['ps','PowerShell betiği'],psm1:['ps','PowerShell modülü'],bat:['bat','Batch betiği'],cmd:['bat','Batch betiği'],vbs:['vbs','VBScript'],vbe:['vbs','VBScript'],js:['js','JavaScript'],jse:['js','JScript'],mjs:['js','JavaScript'],py:['py','Python betiği'],pyw:['py','Python betiği'],sh:['sh','Shell betiği'],hta:['hta','HTA uygulaması'],html:['html','HTML sayfası'],htm:['html','HTML sayfası'],php:['php','PHP betiği'],lua:['lua','Lua betiği'],rb:['rb','Ruby betiği'],pl:['pl','Perl betiği'],cs:['cs','C# kaynak kodu'],c:['c','C kaynak kodu'],cpp:['c','C++ kaynak kodu'],cc:['c','C++ kaynak kodu'],cxx:['c','C++ kaynak kodu'],h:['c','C/C++ başlık dosyası'],hpp:['c','C++ başlık dosyası'],au3:['au3','AutoIt betiği'],reg:['reg','Kayıt defteri dosyası'],ahk:['ahk','AutoHotkey betiği'],json:['json','JSON'],xml:['xml','XML'],txt:['txt','Metin']};
  const s=U.decodeText(b.subarray(0,4000));let g=L[ext];
  if(!g){if(/^#!.*python/m.test(s)||/^\s*(import|from)\s+\w+/m.test(s)&&/\bdef\s+\w+\(/.test(s))g=['py','Python betiği'];else if(/^#!.*(ba|z|da)?sh\b/m.test(s))g=['sh','Shell betiği'];else if(/^\s*@?echo\s+off/im.test(s))g=['bat','Batch betiği'];else if(/\$[A-Za-z_]+\s*=|Get-[A-Z]\w+|New-Object|Invoke-/i.test(s)&&/\$/.test(s))g=['ps','PowerShell betiği'];else if(/\b(Dim|Set)\s+\w+|CreateObject\(|WScript\./i.test(s))g=['vbs','VBScript'];else if(/\b(function|var|let|const)\s|=>|require\(/.test(s))g=['js','JavaScript'];else if(/<\?php/.test(s))g=['php','PHP betiği'];else if(/<html|<script/i.test(s))g=['html','HTML sayfası'];else g=['txt','Metin / betik']}
  return['text',g[1]+(t==='utf16'?' (UTF-16)':''),g[0]]}
 return['bin','Bilinmeyen ikili dosya']}

// yorumları çıkar (metinler korunur): yorumdaki kelimeler kod değildir
function noComments(lines,lang){const out=new Array(lines.length);let blk=false,tri=null;
 const HASH=/^(py|ps|sh|rb|pl|php)$/.test(lang),SL=/^(js|php|cs|c|hta|html)$/.test(lang),VB=lang==='vbs',BAT=lang==='bat';
 const TQ=['"""',"'''"];
 for(let i=0;i<lines.length;i++){let l=lines[i];
  if(lang==='py'){if(tri){if(l.includes(tri))tri=null;out[i]='';continue}const t=l.trimStart().replace(/^[rRbBuU]/,'');const q3=TQ.find(x=>t.startsWith(x));if(q3){const rest=t.slice(3);if(!rest.includes(q3))tri=q3;out[i]='';continue}}
  if(lang==='ps'){if(blk){if(l.includes('#>')){blk=false;l=l.slice(l.indexOf('#>')+2)}else{out[i]='';continue}}if(/<#/.test(l)&&!/#>/.test(l)){blk=true;l=l.slice(0,l.indexOf('<#'))}l=l.replace(/<#.*?#>/g,'')}
  if(SL){if(blk){if(l.includes('*/')){blk=false;l=l.slice(l.indexOf('*/')+2)}else{out[i]='';continue}}l=l.replace(/\/\*.*?\*\//g,'');if(/\/\*/.test(l)&&!/\*\//.test(l.slice(l.indexOf('/*')))){blk=true;l=l.slice(0,l.indexOf('/*'))}}
  if(BAT&&/^\s*(@?rem\b|::)/i.test(l)){out[i]='';continue}if(VB&&/^\s*rem\b/i.test(l)){out[i]='';continue}
  let q=null,res='';
  for(let j=0;j<l.length;j++){const c=l[j];
   if(q){res+=c;if(c==='\\'&&!VB&&lang!=='ps'&&lang!=='bat'){res+=l[++j]||'';continue}if(c===q)q=null;continue}
   if(c==='"'||(c==="'"&&!VB&&!BAT)||(c==='`'&&lang==='js')){q=c;res+=c;continue}
   if(HASH&&c==='#'&&(lang!=='sh'||j===0||/\s/.test(l[j-1]))&&!(lang==='php'&&l[j+1]==='['))break;
   if(SL&&c==='/'&&l[j+1]==='/'&&l[j-1]!==':')break;
   if(VB&&c==="'")break;
   res+=c}
  out[i]=res}
 return out}
function extractStrings(b,base,origin,out,max,skip){const L=b.length;let s=-1;const sk=skip||[];const inSkip=o=>sk.some(r=>o>=r[0]&&o<r[1]);
 for(let i=0;i<=L;i++){const c=i<L?b[i]:0;if(U.isP(c)){if(s<0)s=i}else{if(s>=0&&i-s>=5&&!inSkip(s)){out.push({off:base+s,s:U.latin(b,s,Math.min(i,s+1500)),enc:'ASCII',origin});if(out.length>=max)return}s=-1}}
 let i=0;while(i+1<L){if(U.isP(b[i])&&b[i+1]===0){let j=i,t='';while(j+1<L&&U.isP(b[j])&&b[j+1]===0){if(t.length<1500)t+=String.fromCharCode(b[j]);j+=2}if((j-i)/2>=5&&!inSkip(i)){out.push({off:base+i,s:t,enc:'UTF-16',origin});if(out.length>=max)return}i=j}else i++}}

async function analyze(bytes,name,prog=()=>{}){
 const tick=()=>new Promise(r=>setTimeout(r,0));const t0=Date.now();
 const res={name,size:bytes.length,bytes,sources:{},srcOrder:[],entries:[],decoded:[],nets:[],dexes:[],notes:[],S:[]};
 prog('Parmak izleri hesaplanıyor');await tick();
 try{const h=a=>crypto.subtle.digest(a,bytes).then(x=>[...new Uint8Array(x)].map(v=>v.toString(16).padStart(2,'0')).join(''));res.sha256=await h('SHA-256');res.sha1=await h('SHA-1')}catch(e){res.sha256=res.sha1='-'}
 res.md5=bytes.length<300e6?U.md5(bytes):'-';
 res.entropy=U.entropy(bytes);[res.type,res.typeName,res.lang0]=magic(bytes,name);
 const F=new Map();
 const hit=(key,o,h)=>{let f=F.get(key);if(!f){f=Object.assign({key,hits:[]},o);F.set(key,f)}if(h&&h.src==='line'&&f.hits.some(x=>x.src==='line'&&String(x.file).replace(/^clean:/,'')===String(h.file).replace(/^clean:/,'')&&x.line===h.line))return f;if(f.hits.length<40)f.hits.push(h);else f.more=(f.more||0)+1;return f};
 const S=res.S;const MAXS=300000;
 const addSource=(key,name,text,kind,lang,meta)=>{if(res.sources[key])return key;const lines=text.split(/\r?\n/);res.sources[key]=Object.assign({key,name,lines,kind,lang},meta||{});res.srcOrder.push(key);return key};
 const lang=new Map();const addLang=(n,ev,tip)=>{if(!lang.has(n))lang.set(n,{n,ev,tip})};
 // ---------- tek bir içeriği (ana dosya ya da arşivdeki dosya) içeri al ----------
 async function ingest(b,path,depth,top){
  const [ty,tn,lg]=top?[res.type,res.typeName,res.lang0]:magic(b,path);
  const ent=top?null:{path,size:b.length,kind:tn,type:ty,notes:[],ent:U.entropy(b,0,Math.min(b.length,4e6))};
  if(ent){res.entries.push(ent);if(b.length<=64e6)ent.data=b;const ln=path.toLowerCase();
   if(/\.(pdf|docx?|xlsx?|jpe?g|png|txt|mp4|mp3)\s*\.(exe|scr|com|bat|cmd|vbs|js|lnk|ps1|hta|jar|msi)$/.test(ln)){ent.notes.push('sahte çift uzantı');hit('dblext',{c:'exec',w:15,t:'Sahte çift uzantı (örn. belge.pdf.exe)',m:'T1036',h:'Dosya adı belge gibi görünsün diye iki uzantı kullanılmış; gerçek uzantı sondaki.'},{src:'entry',path,ctx:path})}
   if(depth>3)return}
  const origin=top?'':path;
  if(ty==='text'){const txt=U.decodeText(b);const k=addSource(top?'main':'f:'+path,top?name:path,txt,top?'orijinal':'arşivdeki dosya',lg);if(ent)ent.src=k;return}
  if(ty==='pe'){const pe=FMT.parsePE(b);if(!pe){extractStrings(b,0,origin,S,MAXS);return}
   if(top)res.pe=pe;else{ent.notes.push('Windows programı');ent.pe={imports:pe.imports.length,is64:pe.is64,dll:pe.dll}}
   for(const im of pe.imports)addImp(im.dll,im.fn,origin);
   let skip=[];
   if(pe.dotnetDir){try{const net=NET.parse(b,pe);if(net&&!net.err){net.origin=origin;const ni=res.nets.push(net)-1;if(top)res.net=net;addLang(net.vb?'VB.NET':net.fs?'F#':'C# (.NET)','.NET meta verisi ('+net.version+')','dnSpy / ILSpy ile neredeyse orijinal kaynak kod görülür. IL kodu Kod Gezgini menüsünde.');
     for(const pi of net.pinvoke)addImp(pi.dll,pi.fn,origin,{ni,mi:pi.mi,pinv:true});
     const usR=net.userStrings.length?[net.userStrings[0].off-4,net.userStrings[net.userStrings.length-1].off+2000]:null;if(usR)skip.push(usR);
     const used=new Map();net.methods.forEach((m,mi)=>m.il.forEach((x,k)=>{if(x.kind==='str'){if(!used.has(x.a))used.set(x.a,[]);used.get(x.a).push({mi,k})}}));net.used=used;
     for(const u of net.userStrings)if(u.s.length>=3&&S.length<MAXS)S.push({off:u.off,s:u.s.slice(0,2000),enc:'.NET metni',origin,ni,il:used.get(u.s)});
     for(const r of net.resources)if(r.size&&r.off){const d=b.subarray(r.off,r.off+r.size);await ingest(d,(origin?origin+' → ':'')+'.NET kaynak: '+r.name,depth+1,false)}}else if(net)res.notes.push('.NET: '+net.err)}catch(e){res.notes.push('.NET çözümlenemedi: '+e.message)}}
   extractStrings(b,0,origin,S,MAXS,skip);
   // PyInstaller
   const pyi=FMT.pyinstaller(b);if(pyi){if(top)res.pyi=pyi;addLang('Python (PyInstaller)','PyInstaller arşivi, Python '+pyi.pyver,'Betikler bu araçta çıkarıldı. Tam kaynak için pyinstxtractor + pycdc.');
    for(const e of pyi.entries){if(!(e.type==='s'||e.type==='m'&&!/^(pyimod|pyi_|struct|_pyi)/.test(e.name)))continue;if(/^(pyiboot|pyi_rth_|pyimod)/.test(e.name))continue;const raw=b.subarray(e.off,e.off+e.cl);let d=e.zip?await U.inflateLoose(raw,'deflate'):raw;if(!d)continue;
     const strs=FMT.marshalStrings(d);const k=addSource('py:'+(origin)+e.name,(origin?origin+' → ':'')+'Python betiği: '+e.name+'.py',['# PyInstaller içinden çıkarıldı (derlenmiş bayt kodundaki isimler ve metinler, sırasıyla)'].concat(strs.map(s=>s.replace(/\r?\n/g,'⏎'))).join('\n'),'çıkarılan betik','py',{note:'Derlenmiş Python bayt kodundan çıkarılan isimler ve metinler. Fonksiyon/değişken isimleri ve sabit metinler sırayla görünür.'});
     res.entries.push({path:(origin?origin+' → ':'')+'[PyInstaller] '+e.name,size:e.ul,kind:'Python betiği (bayt kodu)',notes:['ana betik'],src:k,data:d})}
    for(const e of pyi.entries.filter(x=>x.type!=='s'&&x.type!=='m').slice(0,4000))res.entries.push({path:(origin?origin+' → ':'')+'[PyInstaller] '+e.name,size:e.ul,kind:{b:'kütüphane / ikili',x:'eklenti',z:'PYZ kütüphane arşivi',d:'bağımlılık',o:'ayar',l:'splash'}[e.type]||e.type,notes:[]})}
   // kaynaklar ve overlay
   for(const r of pe.res){if(r.off<0||r.size<512)continue;if((r.type==='RCDATA'||/^\d+$/.test(r.type)&&+r.type>24||r.type==='HTML')&&r.size>=512){const d=b.subarray(r.off,r.off+r.size);const it=(d[0]===0x4D&&d[1]===0x5A)||(d[0]===0x50&&d[1]===0x4B)||U.isText(d);if(it||r.ent>7.2){if(r.ent>7.2&&!it)hit('rsrc-enc',{c:'obf',w:8,t:'Kaynak bölümünde şifreli veri',m:'T1027.009',h:'Programın kaynak bölümünde rastgele görünen (şifreli) büyük bir veri var; çalışınca çözülüp yüklenen gizli bir aşama olabilir.'},{src:'hdr',off:r.off,origin,ctx:r.type+'/'+r.name+' · '+(r.size/1024).toFixed(1)+' KB · entropi '+r.ent.toFixed(2)});await ingest(d,(origin?origin+' → ':'')+'kaynak '+r.type+'/'+r.name,depth+1,false)}}}
   if(depth===0){res.noise=res.noise||[];if(pe.overlay&&pe.overlay.ent>7.5)res.noise.push([pe.overlay.off,pe.overlay.off+pe.overlay.size]);for(const s of pe.secs)if(s.ent>7.5&&!s.x)res.noise.push([s.rptr,s.rptr+s.rsize]);
    const ov=pe.overlay?b.subarray(pe.overlay.off,pe.overlay.off+Math.min(pe.overlay.size,1<<20)):null;let inst=null;
    if(ov){for(let i=0;i+16<ov.length;i+=(i<4096?4:1))if(ov[i]===0xEF&&ov[i+1]===0xBE&&ov[i+2]===0xAD&&ov[i+3]===0xDE&&String.fromCharCode(...ov.subarray(i+4,i+16))==='NullsoftInst'){inst='NSIS';break}}
    if(!inst){const tx=U.latin(b,0,3e6);if(/Inno Setup Setup Data \(/.test(tx))inst='Inno Setup';else if(/InstallShield/.test(tx)&&/ISSetupStream|_IsRes/.test(tx))inst='InstallShield';else if(/7zS\.sfx|7-Zip SFX|;!@Install@!UTF-8!/.test(tx))inst='7-Zip SFX';else if(/WinRAR SFX|RarSFX/.test(tx))inst='WinRAR SFX';else if(/WixBundle|WixBurn|\.wixburn/.test(tx))inst='WiX (MSI) kurulum';else if(/SquirrelSetup|Squirrel\.Windows/.test(tx))inst='Squirrel (Electron) kurulum'}
    if(inst){res.installer=inst;if(/electron-builder|app-64\.7z|app-32\.7z|resources\\app\.asar|\$PLUGINSDIR/.test(U.latin(b,0,2e6)))res.installerApp='Electron'}}
   if(pe.overlay&&pe.overlay.size>64){const d=b.subarray(pe.overlay.off,pe.overlay.off+pe.overlay.size);const z=(d[0]===0x50&&d[1]===0x4B)||(d[0]===0x4D&&d[1]===0x5A)||(d[0]===0x37&&d[1]===0x7A)||U.isText(d.subarray(0,4096));if(z&&!pyi)await ingest(d,(origin?origin+' → ':'')+'dosya sonu eki (overlay)',depth+1,false)}
   peHeur(pe,b,origin);
   if(top||depth<=1)codeScan(b,pe,null,origin,top);
   return}
  if(ty==='elf'){const el=FMT.parseELF(b);if(top)res.elf=el;else if(ent)ent.notes.push('ELF program');if(el){for(const im of el.imports)addImp(el.needed.join(', ')||'libc',im.fn,origin);if(el.comment&&/GCC/.test(el.comment))addLang('C / C++ (GCC)',el.comment.slice(0,80),'Ghidra ile incelenebilir.');if(el.comment&&/clang/i.test(el.comment))addLang('C / C++ (Clang)',el.comment.slice(0,80),'Ghidra ile incelenebilir.')}
   extractStrings(b,0,origin,S,MAXS);if(el&&(top||depth<=1))codeScan(b,null,el,origin,top);return}
  if(ty==='zip'){const zs=FMT.zipEntries(b);if(top)res.zip=zs;const names=zs.map(z=>z.name.toLowerCase());
   if(names.includes('androidmanifest.xml')||names.some(n=>/^classes\d*\.dex$/.test(n))){if(top)res.typeName='Android uygulaması (APK)';addLang(names.some(n=>/kotlin\//.test(n))?'Kotlin / Java (Android)':'Java / Kotlin (Android)','classes.dex','jadx-gui ile Java koduna çok yakın görülür.')}
   else if(names.some(n=>n.startsWith('word/'))){if(top)res.typeName='Word belgesi (.docx/.docm)'}else if(names.some(n=>n.startsWith('xl/'))){if(top)res.typeName='Excel belgesi (.xlsx/.xlsm)'}else if(names.some(n=>n.startsWith('ppt/'))){if(top)res.typeName='PowerPoint (.pptx)'}else if(names.includes('meta-inf/manifest.mf')){if(top)res.typeName='Java arşivi (JAR)';addLang('Java','JAR arşivi','JD-GUI / Recaf ile açılır.')}
   const langHints=names.join('\n');for(const [n,re,tip] of LANG)if(re.test(langHints))addLang(n,'arşivdeki dosya adları',tip);
   let total=0;
   for(const z of zs){if(z.name.endsWith('/'))continue;const p=(origin?origin+' → ':'')+z.name;if(z.enc){res.entries.push({path:p,size:z.us,kind:'şifreli dosya',notes:['şifreli (parola korumalı)']});hit('zipenc',{c:'obf',w:5,t:'Parola korumalı dosya',m:'T1027',h:'Arşivde parola korumalı dosya var; antivirüs taramasından kaçmak için sık kullanılır.'},{src:'entry',path:p,ctx:z.name});continue}
    if(z.us>80e6||total>400e6){res.entries.push({path:p,size:z.us,kind:'çok büyük (atlandı)',notes:[]});continue}
    let d=null;try{d=await FMT.zipData(b,z)}catch(e){}if(!d){res.entries.push({path:p,size:z.us,kind:'açılamadı (yöntem '+z.meth+')',notes:[]});continue}total+=d.length;
    if(/\.(png|jpe?g|gif|webp|ttf|otf|woff2?|mp3|ogg|wav|9\.png)$/i.test(z.name)&&!(d[0]===0x4D&&d[1]===0x5A)){res.entries.push({path:p,size:d.length,kind:'medya',notes:[]});continue}
    if(/androidmanifest\.xml$/i.test(z.name)&&d[0]===3){const ax=FMT.parseAXML(d);if(ax){res.manifest=ax;const xml=['<manifest package="'+ax.pkg+'" version="'+(ax.version||'')+'">'].concat(ax.perms.map(x=>'  <uses-permission name="'+x+'"/>'),['  <application'+Object.entries(ax.app).slice(0,8).map(([k,v])=>' '+k+'="'+v+'"').join('')+'>'],ax.comps.map(c=>'    <'+c.kind+' name="'+c.name+'"'+(c.exported?' exported="'+c.exported+'"':'')+(c.perm?' permission="'+c.perm+'"':'')+'>'+(c.actions.length?' <!-- '+c.actions.join(', ')+' -->':'')),['  </application>','</manifest>']).join('\n');const k=addSource('manifest:'+p,p+' (çözülmüş)',xml,'çözülmüş manifest','xml');res.entries.push({path:p,size:d.length,kind:'Android manifest',notes:['izinler: '+ax.perms.length],src:k,data:d});continue}}
    if(/\.dex$/i.test(z.name)&&d[0]===0x64){const dx=FMT.parseDEX(d,p);if(dx){dexIn(dx,p);res.entries.push({path:p,size:d.length,kind:'Android DEX kodu',notes:[dx.methods.length+' metot'],data:d});continue}}
    if(/vbaproject\.bin$/i.test(z.name)){hit('macro',{c:'exec',w:12,t:'Belgede makro (VBA kodu) var',m:'T1059.005',h:'Office belgesinin içinde VBA makro kodu var; makro izni verilirse çalışır.'},{src:'entry',path:p,ctx:z.name});const mods=FMT.vbaModules(d);for(const md of mods){const k=addSource('vba:'+p+md.name,'VBA makro: '+md.name,md.code,'çıkarılan makro','vbs');res.entries.push({path:p+' → '+md.name,size:md.code.length,kind:'VBA makro kaynak kodu',notes:['makro'],src:k})}res.entries.push({path:p,size:d.length,kind:'VBA proje dosyası',notes:['makro'],data:d});continue}
    await ingest(d,p,depth+1,false)}
   return}
  if(ty==='ar'){const ar=FMT.arEntries(b);if(top)res.ar=ar;for(const a of ar){const d=b.subarray(a.off,a.off+a.size);const p=(origin?origin+' → ':'')+a.name;
    if(/^(control|data)\.tar/.test(a.name)){const u=await FMT.unpackStream(a.name,d);if(!u.data){res.entries.push({path:p,size:a.size,kind:'açılamadı',notes:[u.err||u.how]});res.notes.push(a.name+': '+(u.err||'açılamadı'));continue}
     const tf=FMT.tarEntries(u.data);res.entries.push({path:p,size:a.size,kind:'tar ('+u.how+')',notes:[tf.length+' dosya']});
     if(a.name.startsWith('data'))addSource('deb-files','Paketin kuracağı dosyalar (liste)',tf.map(x=>'/'+x.name+(x.link?' -> '+x.link:'')+(x.exec?'   [çalıştırılabilir]':'')).join('\n'),'dosya listesi','txt');
     for(const f of tf){if(!f.size)continue;const fd=u.data.subarray(f.off,f.off+f.size);const fp=p+' → '+f.name;
      if(a.name.startsWith('control')&&/(^|\/)(pre|post)(inst|rm)$|config$|triggers$/.test(f.name)){const k=addSource('f:'+fp,'Kurulum betiği: '+f.name.replace(/^\.\//,''),U.decodeText(fd),'kurulum betiği (root)','sh');res.entries.push({path:fp,size:f.size,kind:'kurulum betiği (root ile çalışır)',notes:['kurulumda çalışır'],src:k,data:fd});
       if(/(pre|post)inst/.test(f.name))hit('debscript',{c:'exec',w:3,t:'Kurulumda çalışan betik ('+f.name.replace(/^.*\//,'')+')',m:'T1059.004',h:'.deb paketi kurulurken bu betik root yetkisiyle otomatik çalışır; zararlı paketler işini genelde burada yapar.'},{src:'line',file:k,line:1,ctx:(U.decodeText(fd).split('\n')[0]||'').slice(0,200)});continue}
      if(/\.(png|svg|jpg|gif|mo|gz|ttf|ico)$/i.test(f.name)){res.entries.push({path:fp,size:f.size,kind:'medya/veri',notes:[]});continue}
      await ingest(fd,fp,depth+1,false)}}
    else if(a.name==='debian-binary')res.entries.push({path:p,size:a.size,kind:'paket sürümü',notes:[U.latin(d,0,8).trim()]});else await ingest(d,p,depth+1,false)}
   return}
  if(ty==='asar'){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);const hs=dv.getUint32(4,true),jl=dv.getUint32(12,true);let H=null;try{H=JSON.parse(U.utf8.decode(b.subarray(16,16+jl)))}catch(e){}
   if(!H){res.notes.push('asar paketi okunamadı');return}const base=8+hs;addLang('JavaScript (Electron)','app.asar paketi','Electron uygulaması; kodu düz JavaScript olarak okunabilir.');if(top)res.installerApp='Electron';
   const list=[];const walk=(o,p)=>{for(const [n,v] of Object.entries(o.files||{})){const q=p?p+'/'+n:n;if(v.files)walk(v,q);else list.push([q,v])}};walk(H,'');let lib=0,total=0;
   for(const [q,v] of list){const pp=(origin?origin+' → ':'')+q;if(/(^|\/)node_modules\//.test(q)){lib++;continue}if(v.unpacked){res.entries.push({path:pp,size:v.size,kind:'paket dışında (app.asar.unpacked)',notes:[]});continue}
    const off=base+Number(v.offset||0),sz=v.size||0;if(!sz||off+sz>b.length){continue}if(/\.(png|jpe?g|gif|webp|ico|ttf|otf|woff2?|mp3|ogg|wav|mp4|webm|map)$/i.test(q)){res.entries.push({path:pp,size:sz,kind:'medya',notes:[]});continue}
    if(total>300e6)break;total+=sz;await ingest(b.subarray(off,off+sz),pp,depth+1,false)}
   if(lib)res.notes.push('Paketteki '+lib+' kütüphane dosyası (node_modules) atlandı; bunlar uygulamanın kendi kodu değil, hazır açık kaynak kütüphaneler.');return}
  if(ty==='tar'){const tf=FMT.tarEntries(b);for(const f of tf){if(!f.size)continue;await ingest(b.subarray(f.off,f.off+f.size),(origin?origin+' → ':'')+f.name,depth+1,false)}return}
  if(ty==='gz'||ty==='xz'){const u=await FMT.unpackStream(path,b);if(u.data){const inner=path.replace(/\.(gz|xz|tgz)$/i,'')||'içerik';const tf=U.latin(u.data,257,262)==='ustar'?FMT.tarEntries(u.data):null;if(tf){for(const f of tf)if(f.size)await ingest(u.data.subarray(f.off,f.off+f.size),(origin?origin+' → ':'')+f.name,depth+1,false)}else await ingest(u.data,inner+' (açıldı)',depth+1,false)}return}
  if(ty==='pdf'){const P=await FMT.pdfStreams(b);extractStrings(b,0,origin,S,MAXS);for(const j of P.js){const k=addSource('pdfjs:'+origin+j.off,'PDF JavaScript @'+hex(j.off),j.code,'PDF içindeki JavaScript','js')}
   let n=0;for(const s of P.streams){if(n>150)break;if(U.isText(s.data)&&/\b(function|var|eval|app\.|this\.|util\.|unescape)\b/.test(U.latin(s.data,0,4000))){n++;addSource('pdfs:'+origin+s.off,'PDF akışı @'+hex(s.off)+' ('+s.how+')',U.decodeText(s.data),'PDF akışı (açıldı)','js')}else if(s.data[0]===0x4D&&s.data[1]===0x5A||s.data[0]===0x50&&s.data[1]===0x4B)await ingest(s.data,(origin?origin+' → ':'')+'PDF gömülü dosya @'+hex(s.off),depth+1,false);else extractStrings(s.data,s.off,origin||'PDF akışları',S,MAXS)}
   return}
  if(ty==='ole'){extractStrings(b,0,origin,S,MAXS);const mods=FMT.vbaModules(b);if(mods.length)hit('macro',{c:'exec',w:12,t:'Belgede makro (VBA kodu) var',m:'T1059.005',h:'Belgenin içinde VBA makro kodu var; makro izni verilirse çalışır.'},{src:'hdr',origin,ctx:mods.length+' makro modülü'});for(const md of mods){const k=addSource('vba:'+origin+md.name,'VBA makro: '+md.name,md.code,'çıkarılan makro','vbs')}return}
  if(ty==='lnk'){const l=FMT.parseLNK(b);if(l){const txt=['Hedef: '+(l.path||l.rel||'?'),'Çalışma klasörü: '+(l.workdir||''),'Argümanlar: '+(l.args||''),'Simge: '+(l.icon||''),'Açıklama: '+(l.desc||'')].join('\n');addSource(top?'main':'lnk:'+path,(top?name:path)+' (kısayol içeriği)',txt,'çözülmüş kısayol','bat');if(l.args&&l.args.length>200)hit('lnkargs',{c:'exec',w:10,t:'Kısayol uzun gizli komut içeriyor',m:'T1204.002',h:'Kısayol açılınca belge açmak yerine uzun bir komut (genelde PowerShell) çalıştırıyor.'},{src:'hdr',origin,ctx:l.args.slice(0,240)})}extractStrings(b,0,origin,S,MAXS);return}
  if(ty==='dex'){const dx=FMT.parseDEX(b,path);if(dx)dexIn(dx,origin||path);return}
  if(ty==='axml'){const ax=FMT.parseAXML(b);if(ax&&top)res.manifest=ax;extractStrings(b,0,origin,S,MAXS);return}
  if(ty==='rar'||ty==='7z'){res.notes.push((ty==='rar'?'RAR':'7z')+' arşivinin içi tarayıcıda açılamıyor; önce çıkarıp dosyaları tek tek analiz et.');extractStrings(b,0,origin,S,MAXS);return}
  extractStrings(b,0,origin,S,MAXS);
 }
 function addImp(dll,fn,origin,extra){const n=norm(fn),a=API[n];(res.imps=res.imps||[]).push(Object.assign({dll,fn,origin,cat:a?a.c:null},extra||{}));
  if(a)hit('api:'+n,{c:a.c,w:a.w,t:n,d:a.d,m:a.m,st:a.st,api:true},Object.assign({src:'imp',dll,fn,origin,ctx:dll+' ! '+fn},extra||{}))}
 function dexIn(dx,label){const di=res.dexes.push(dx)-1;
  dx.methods.forEach((m,mi)=>m.ops.forEach((o,oi)=>{if(o.t==='call'||o.t==='new'||o.t==='field'){for(const [re,c,w,d,mm,st] of DEXAPI)if(re.test(o.v)){hit('dex:'+re.source,{c,w,t:o.v.replace(/^.*\.(\w+\.\w+)$/,'$1'),d,m:mm,st},{src:'dex',di,mi,oi,origin:label,ctx:m.cls+'.'+m.name+'  →  '+o.v});break}}
   else if(o.t==='str'&&o.v&&o.v.length>=4)S.push({off:0,s:o.v.slice(0,1500),enc:'DEX metni',origin:label,dex:{di,mi,oi}})}));
  const used=new Set(dx.methods.flatMap(m=>m.ops.filter(o=>o.t==='str').map(o=>o.v)));
  if(used.size<20)for(const s of dx.strings)if(s&&s.length>=5&&S.length<MAXS)S.push({off:0,s:s.slice(0,1500),enc:'DEX metni',origin:label})}
 function peHeur(pe,b,origin){const ox={origin};
  {let n=0,ind=0,first=-1;const ex=(pe.exports||[]).length;if(ex<300)for(const s of pe.secs){if(!s.x)continue;const e=Math.min(b.length,s.rptr+s.rsize)-40;for(let i=s.rptr;i<e&&n<500;i++){if(b[i]===0x4C&&b[i+1]===0x8B&&b[i+2]===0xD1&&b[i+3]===0xB8&&b[i+7]===0){for(let j=i+8;j<i+36;j++){if(b[j]===0x0F&&b[j+1]===0x05){n++;if(first<0)first=i;break}if(b[j]===0x41&&b[j+1]===0xFF&&(b[j+2]&0xF8)===0xE0||b[j]===0xFF&&b[j+1]===0x25){ind++;if(first<0)first=i;break}}}}}
   if(n+ind)hit('stub:syscall',{c:'anti',w:12,t:'Doğrudan / dolaylı sistem çağrısı (antivirüs kancalarını atlatma)',m:'T1106',h:'Programın kendi kodunda '+(n?n+' doğrudan syscall kalıbı':'')+(n&&ind?' ve ':'')+(ind?ind+' dolaylı syscall kalıbı':'')+' var (mov r10,rcx; mov eax,numara; syscall/jmp). Normal programlar Windows fonksiyonlarını ntdll üzerinden çağırır; bu yöntem antivirüs/EDR kancalarını atlamak için kullanılır.'},{src:'hdr',off:first,...ox,ctx:'Dosya ofseti 0x'+first.toString(16)+': 4C 8B D1 B8 … (syscall kalıbı)'})}
  for(const s of pe.secs){const p=PACK[s.name];if(p){addLang(p+' paketleyici','bölüm adı '+s.name,p==='UPX'?'"upx -d dosya.exe" ile paketi açıp tekrar analiz et.':'Gerçek kod çalışınca açılır; statik analiz kısıtlı.');hit('pack:'+p,{c:'obf',w:12,t:p+' ile paketlenmiş (gerçek kod gizli)',m:'T1027.002',h:'Program sıkıştırılmış/şifrelenmiş; gerçek kod ancak çalışınca bellekte açılıyor. Statik analizde görünen API ve metinler eksik olabilir.'},{src:'hdr',off:s.rptr,sec:s.name,...ox,ctx:'Bölüm adı: '+s.name})}
   const imgRes=s.name==='.rsrc'&&pe.res.filter(r=>/ICON|BITMAP|PNG|GROUP_ICON|CURSOR/i.test(r.type)||(r.off>=0&&b[r.off]===0x89&&b[r.off+1]===0x50)).reduce((a,r)=>a+r.size,0)>=s.rsize*0.5;
   if(s.ent>7.2&&s.rsize>1024&&!imgRes)hit('ent:'+s.name,{c:'obf',w:8,t:'Şifreli / sıkıştırılmış bölüm: '+s.name,m:'T1027.002',h:'Bu bölümün içeriği rastgele görünüyor (entropi 7.2 üstü); şifreli veya paketlenmiş kod/veri taşıyor.'},{src:'hdr',off:s.rptr,sec:s.name,...ox,ctx:'Entropi '+s.ent.toFixed(2)+' / 8'});
   if(s.w&&s.x)hit('rwx:'+s.name,{c:'obf',w:8,t:'Hem yazılabilir hem çalıştırılabilir bölüm: '+s.name,m:'T1027.002',h:'Çalışırken kendi kodunu değiştiren (kendini açan) programlarda görülür.'},{src:'hdr',off:s.rptr,sec:s.name,...ox,ctx:'İzinler: R'+(s.w?'W':'-')+'X'})}
  if(pe.epLast||pe.epNotX)hit('ep',{c:'obf',w:8,t:'Başlangıç noktası olağan dışı bölümde',m:'T1027.002',h:'Program kodu normalde ilk kod bölümünden başlar; burada son/veri bölümünden başlıyor (paketleyici belirtisi).'},{src:'hdr',off:pe.epOff,sec:pe.epSec,...ox,ctx:'Giriş: '+pe.epSec});
  if(!pe.dotnetDir&&pe.imports.length<12&&!pe.dll)hit('fewimp',{c:'obf',w:8,t:'Çok az import: API’lerini gizliyor olabilir',m:'T1027',h:'Normal programlar onlarca API kullanır; çok az görünmesi API’lerin çalışırken gizlice bulunduğunu (GetProcAddress) gösterir.'},{src:'hdr',...ox,ctx:pe.imports.length+' fonksiyon içe aktarılmış'});
  if(pe.tls.length)hit('tls',{c:'anti',w:1,t:'TLS callback var',m:'T1622',h:'Programda ana koddan önce çalışan TLS fonksiyonları var. MSVC, Rust ve MinGW derleyicileri bunu normal programlara da ekler; tek başına zararlı işareti değildir. Bazı zararlılar ise bunu debugger fark etmeden önce çalışmak için kullanır.'},{src:'hdr',...ox,ctx:pe.tls.map(v=>hex(v)).join(', '),va:pe.tls[0]});
  if(pe.overlay&&pe.overlay.size>b.length*0.1&&pe.overlay.ent>7&&!pe.signed)hit('ovl',{c:'obf',w:5,t:'Dosya sonuna eklenmiş şifreli veri (overlay)',m:'T1027.009',h:'Programın sonuna büyük, şifreli bir veri eklenmiş; çalışınca okunup açılan gizli yük olabilir.'},{src:'hdr',off:pe.overlay.off,sec:'overlay',...ox,ctx:(pe.overlay.size/1024).toFixed(0)+' KB, entropi '+pe.overlay.ent.toFixed(2)});
  const now=Date.now()/1000;if(pe.ts===0||pe.ts>now+86400)hit('ts',{c:'anti',w:2,t:'Derleme tarihi sahte',m:'T1036',h:'Derleme zamanı sıfırlanmış veya gelecekte; iz gizleme.'},{src:'hdr',...ox,ctx:pe.ts?new Date(pe.ts*1000).toISOString().slice(0,10):'0'});
  if(/requireAdministrator/.test(pe.manifest))hit('uacman',{c:'priv',w:4,t:'Yönetici yetkisi istiyor (manifest)',m:'T1548.002',h:'Program açılırken yönetici izni istiyor (UAC penceresi).'},{src:'hdr',...ox,ctx:'requestedExecutionLevel = requireAdministrator'})}
 // ---------- makine kodu taraması: API çağrıları ve metin referansları ----------
 function codeScan(b,pe,el,origin,top){
  const is64=pe?pe.is64:el&&el.is64;const mach=pe?pe.machine:el?el.mcode:0;if(!(mach===0x14c||mach===0x8664||mach===3||mach===62))return;
  const secs=(pe?pe.secs:el.secs).filter(s=>s.x&&s.rsize);const base=pe?pe.imageBase:0;
  const o2v=o=>{for(const s of (pe?pe.secs:el.secs))if(s.rsize&&(pe||s.r)&&o>=s.rptr&&o<s.rptr+s.rsize)return base+s.va+(o-s.rptr);return null};
  const slots=pe?pe.slots:el.slots;const thunks=new Map();const apiRefs=[],strRefs=[];
  const smap=new Map();for(let i=0;i<S.length;i++){const s=S[i];if(s.origin!==origin||s.enc==='.NET metni')continue;const v=o2v(s.off);if(v!=null){s.va=v;smap.set(v,i)}}
  const i32=o=>b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24),u32=o=>i32(o)>>>0;
  for(const s of secs){const st=s.rptr,en=s.rptr+s.rsize,va0=base+s.va;
   for(let o=st;o<en-6;o++){if(b[o]===0xFF&&b[o+1]===0x25){const t=is64?va0+(o-st)+6+i32(o+2):u32(o+2);const nm=slots.get(t);if(nm){let a=o;if(b[a-1]===0xF2)a--;if(b[a-4]===0xF3&&b[a-3]===0x0F&&b[a-2]===0x1E&&b[a-1]===0xFA)a-=4;thunks.set(va0+(a-st),nm)}}}}
  for(const s of secs){const st=s.rptr,en=s.rptr+s.rsize,va0=base+s.va;
   for(let o=st;o<en-6;o++){const c=b[o],va=va0+(o-st);let t=null,k='';
    if(c===0xFF&&(b[o+1]===0x15||b[o+1]===0x25)){t=is64?va+6+i32(o+2):u32(o+2);k=b[o+1]===0x15?'call':'jmp';const nm=slots.get(t);if(nm&&k==='call')apiRefs.push({va,name:nm,k});continue}
    if(is64&&(c===0x48||c===0x4C)){const c1=b[o+1],m=b[o+2];if((c1===0x8B||c1===0x8D)&&(m&0xC7)===0x05){t=va+7+i32(o+3);if(c1===0x8B){const nm=slots.get(t);if(nm)apiRefs.push({va,name:nm,k:'load'})}else{const si=smap.get(t);if(si!==undefined)strRefs.push({va,si})}continue}}
    if(!is64&&c===0x8B&&(b[o+1]&0xC7)===0x05){const nm=slots.get(u32(o+2));if(nm){apiRefs.push({va,name:nm,k:'load'});continue}}
    if(!is64&&c===0xA1){const nm=slots.get(u32(o+1));if(nm){apiRefs.push({va,name:nm,k:'load'});continue}}
    if(c===0xE8||c===0xE9){const tv=va+5+i32(o+1);const nm=thunks.get(is64?tv:tv>>>0);if(nm){apiRefs.push({va,name:nm,k:c===0xE8?'call':'jmp'});continue}}
    if(c===0x68&&!is64||(c>=0xB8&&c<=0xBF)){const v=u32(o+1);const si=smap.get(v);if(si!==undefined){strRefs.push({va,si});continue}}
    if(!is64&&c===0xC7&&(b[o+1]===0x04&&b[o+2]===0x24||b[o+1]===0x44&&b[o+2]===0x24)){const v=u32(o+(b[o+1]===0x04?3:4));const si=smap.get(v);if(si!==undefined){strRefs.push({va,si});continue}}
    if(!is64&&c===0x8D&&(b[o+1]&0xC7)===0x05){const si=smap.get(u32(o+2));if(si!==undefined){strRefs.push({va,si});continue}}}}
  const funcs=pe?pe.funcs:el.funcs;const fnames=new Map(el?el.fnames:[]);if(pe)for(const e of pe.exports)if(e.rva)fnames.set(pe.imageBase+e.rva,e.name);
  const code={is64,base,slots,thunks,apiRefs,strRefs,funcs,fnames,o2v,secs:pe?pe.secs:el.secs,origin,bytes:b,ep:pe?pe.epVA:el.entry};
  for(const r of strRefs){const s=S[r.si];(s.xr=s.xr||[]).push(r.va)}
  const byApi=new Map();for(const r of apiRefs){const fn=r.name.split('!').pop();(byApi.get(fn)||byApi.set(fn,[]).get(fn)).push(r.va)}code.byApi=byApi;
  if(top)res.code=code;(res.codes=res.codes||[]).push(code);
  // XOR & yığın metinleri
  for(const s of secs){const ss=DEOB.stackStrings(b,s.rptr,s.rptr+s.rsize);for(const x of ss){const va=o2v(x.off);res.decoded.push({how:'yığın metni (harf harf kurulmuş)',kind:'text',text:x.s,off:x.off,va,origin});S.push({off:x.off,s:x.s,enc:'yığın metni',origin,stack:true,xr:va!=null?[va]:[]})}}
 }
 // ---------- çalıştır ----------
 prog('Dosya yapısı çözülüyor');await tick();
 await ingest(bytes,name,0,true);
 if(res.type!=='text'&&res.type!=='zip'&&res.type!=='ar'){prog('XOR ile gizlenmiş metinler aranıyor');await tick();for(const x of DEOB.xorScan(bytes)){res.decoded.push({how:'XOR anahtarı 0x'+x.key.toString(16).toUpperCase()+' kırıldı',kind:'text',text:x.s,off:x.off,origin:''});S.push({off:x.off,s:x.s,enc:'XOR çözüldü (0x'+x.key.toString(16)+')',origin:'',xor:true});
   if(x.mz)hit('xormz',{c:'obf',w:20,t:'XOR ile şifrelenmiş gizli program',m:'T1027.009',h:'Dosyanın içinde XOR ile şifrelenmiş başka bir Windows programı var; çalışınca çözülüp başlatılır.'},{src:'dec',off:x.off,origin:'',ctx:'anahtar 0x'+x.key.toString(16)+': '+x.s.slice(0,100)})}
  // gömülü PE
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let ne=0;
  for(let i=1;i<bytes.length-0x40&&ne<15;i++){if(bytes[i]!==0x4D||bytes[i+1]!==0x5A)continue;const e=dv.getUint32(i+0x3C,true);if(e>0&&e<0x1000&&i+e+4<=bytes.length&&dv.getUint32(i+e,true)===0x4550){if(res.entries.some(x=>x.carved===i))continue;ne++;hit('embpe',{c:'obf',w:15,t:'İçinde gizli başka bir program (EXE/DLL) var',m:'T1027.009',h:'Dosyanın içine tam bir Windows programı gömülü; çalışınca diske yazılıp ya da bellekte çalıştırılıyor olabilir (dropper).'},{src:'hdr',off:i,origin:'',ctx:'MZ…PE başlığı, ofset '+hex(i)});
    const pe2=FMT.parsePE(bytes.subarray(i));let sz=bytes.length-i;if(pe2){let end=0;for(const s of pe2.secs)end=Math.max(end,s.rptr+s.rsize);if(end)sz=Math.min(sz,end)}res.entries.push({path:'gömülü program @'+hex(i),size:sz,kind:'Windows programı (oyulup çıkarıldı)',notes:['gizli'],carved:i,data:bytes.subarray(i,i+sz)})}}}
 // ---------- metin kaynaklarını temizle (şifre çözme) ----------
 prog('Gizlenmiş kod çözülüyor');await tick();
 for(const k of [...res.srcOrder]){const src=res.sources[k];if(src.kind==='temizlenmiş'||src.kind==='çözülen katman'||src.lines.length>200000)continue;
  const d=await DEOB.script(src.lines.join('\n'),src.lang);src.steps=d.steps;
  if(d.clean!==src.lines.join('\n')&&d.steps.length){const ck=addSource('clean:'+k,src.name+' — temizlenmiş',d.clean,'temizlenmiş',src.lang,{parent:k});src.clean=ck}
  let n=0;for(const p of d.payloads){n++;const rec={how:p.how,kind:p.kind,text:p.text,bytes:p.bytes,label:p.label,line:p.line,src:k,from:p.from};res.decoded.push(rec);
   if(p.kind==='text'&&p.text){const pk=addSource('layer:'+k+':'+n,src.name+' — çözülen katman '+n+' ('+p.how+', satır '+p.line+')',p.text,'çözülen katman',src.lang,{parent:k,pline:p.line});rec.layer=pk;
    const dd=await DEOB.script(p.text,src.lang);if(dd.payloads.length)for(const q of dd.payloads.slice(0,20)){n++;const r2={how:q.how+' (2. kat)',kind:q.kind,text:q.text,bytes:q.bytes,line:q.line,src:pk,from:q.from};res.decoded.push(r2);if(q.kind==='text'&&q.text)r2.layer=addSource('layer:'+k+':'+n,src.name+' — çözülen katman '+n+' (iç içe)',q.text,'çözülen katman',src.lang,{parent:pk,pline:q.line})}}
   if(p.kind==='exe'){hit('b64exe',{c:'obf',w:20,t:'Kodun içine gizlenmiş program (base64/hex)',m:'T1027.009',h:'Betiğin içinde base64/hex ile saklanmış bir program var; betik çalışınca bunu diske yazıp veya bellekte çalıştırıyor.'},{src:'line',file:k,line:p.line,ctx:p.label+' · '+p.bytes.length+' bayt'});await ingest(p.bytes,'betikten çıkan program (satır '+p.line+')',2,false)}}
  const strong=d.steps.filter(x=>!/parçalı metinler|replace|base64|hex metin|sayı dizisi|normal kullanım/.test(x.k)&&!(/chr\(\)|Chr\(\)/.test(x.k)&&x.n<4));const _bt=src.lines.join('\n');const bundle=_bt.length>60000&&(_bt.length/Math.max(1,src.lines.length)>250||/__webpack_require__|webpackBootstrap|sourceMappingURL=|typeof exports==.object.&&typeof module|^\s*\/\*!|@license|\(function\s*\(\s*(global|root)\s*,\s*factory\s*\)/.test(_bt.slice(0,400000))||(_bt.match(/\bfunction\b/g)||[]).length>600);if(strong.reduce((a,x)=>a+x.n,0)>=3)hit('obf-steps',{c:'obf',w:bundle?2:Math.min(12,4+strong.length*2),t:'Kod gizlenmiş (karartılmış)',m:'T1027',h:'Kod okunmasın diye gizlenmiş. Kullanılan yöntemler: '+d.steps.map(x=>x.k).join(', ')+'. Hepsi çözüldü; temizlenmiş hali Şifre Çözme menüsünde.'},{src:'line',file:k,line:1,agg:true,ctx:d.steps.map(x=>x.k+' ×'+x.n).join(' · ')})}
 // ikili metinlerdeki base64
 prog('Base64 / hex ile saklanmış metinler çözülüyor');await tick();
 const B64=/[A-Za-z0-9+\/]{40,}={0,2}/g;let dec=0;const N0=S.length;
 for(let i=0;i<N0&&dec<800;i++){const m=S[i].s.match(B64);if(!m)continue;for(const t of m){if(dec>=800)break;const by=DEOB.b64bytes(t);if(!by)continue;const r=await DEOB.interpret(by);if(!r)continue;dec++;const s=S[i];
   res.decoded.push({how:'base64'+(r.via?' → '+r.via:''),kind:r.kind,text:r.text,bytes:r.bytes,label:r.label,off:s.off,origin:s.origin,from:t.slice(0,80),parent:i});
   if(r.kind==='text')S.push({off:s.off,s:r.text.slice(0,4000),enc:'base64 → çözüldü',origin:s.origin,b64:true,parent:i,il:s.il,dex:s.dex,xr:s.xr});
   else if(r.kind==='exe'){hit('b64mz',{c:'obf',w:20,t:'Base64 içine gizlenmiş program',m:'T1027.009',h:'Metin olarak saklanmış (base64) tam bir program var; çalışınca çözülüp yüklenir.'},{src:'str',si:i,off:s.off,origin:s.origin,ctx:t.slice(0,120)+'…'});await ingest(r.bytes,'base64’ten çıkan program',2,false)}}}
 // ---------- çalışma akışı (hangi satır gerçekten çalışır) ----------
 prog('Çalışma akışı çıkarılıyor');await tick();
 for(const k of res.srcOrder){const src=res.sources[k];if(src.kind==='temizlenmiş'||src.kind==='çözülen katman')continue;
  const c=src.clean&&res.sources[src.clean];let fl=null;
  try{fl=c&&c.lines.length===src.lines.length?FLOW.analyze(c.lines,src.lang):FLOW.analyze(src.lines,src.lang)}catch(e){fl=null}
  if(fl){src.flow=fl;if(c&&c.lines.length===src.lines.length)c.flow=fl;else if(c){try{c.flow=FLOW.analyze(c.lines,src.lang)}catch(e){}}}}
 const layerDead=(k,d=0)=>{const s=res.sources[k];if(!s||d>6)return null;if(s.kind!=='çözülen katman')return null;const p=res.sources[s.parent];if(!p)return null;
  const pd=layerDead(s.parent,d+1);if(pd)return pd;if(p.flow&&p.flow.dead.has(s.pline))return'Bu katman satır '+s.pline+'\'den çözüldü ama o satır hiç çalışmıyor ('+p.flow.why.get(s.pline)+')';return null};
 for(const k of res.srcOrder){const w=layerDead(k);if(w)res.sources[k].allDead=w}
 // ---------- kurallar ----------
 prog('Davranış kuralları uygulanıyor');await tick();
 const ioc={url:new Map(),ip:new Map(),domain:new Map(),email:new Map(),wallet:new Map(),webhook:new Map(),reg:new Map(),path:new Map()};
 const impSet=new Set((res.imps||[]).map(i=>(i.origin||'')+'|'+i.fn));const addIoc=(k,v,loc)=>{if(ioc[k].size<500&&!ioc[k].has(v))ioc[k].set(v,loc)};
 const scanText=(t,loc)=>{const cx=loc.ctxFull||t;const lg=loc.lang;if(loc.ctxFull||loc.lang){loc=Object.assign({},loc);delete loc.ctxFull;delete loc.lang}const ctx=cx.length>300?cx.slice(0,300)+'…':cx;
  const codeOnly=loc.src==='line'&&!/^\s*#\s*include/.test(t)&&/^(c|cs|js|py|ps|php|vbs)$/.test(lg||'')?t.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g,'""'):null;
  for(const r of RULES){if(r.not&&r.not.test(t))continue;if(r.code){if(loc.src!=='line')continue;if(codeOnly!=null&&!r.re.test(codeOnly))continue}if(r.re.test(t))hit(r.id,{c:r.c,w:r.w,t:r.t,m:r.m,h:r.h,st:r.st},Object.assign({ctx},loc))}
  const strictSrc=lg==='c'||lg==='cs';if(strictSrc){for(const m of t.matchAll(/"([A-Za-z_][A-Za-z0-9_]{4,40})"/g)){const n=norm(m[1]);if(!API[n])continue;const pre=t.slice(0,m.index).replace(/L$/,'');const cm=/([A-Za-z_][\w:]*)\s*\(\s*$/.exec(pre);const caller=cm?cm[1].replace(/^.*::/,''):'';const after=t.slice(m.index+m[0].length).trimStart()[0];
   if(caller&&after===','&&!/^(GetProcAddress|GetModuleHandle\w*|LoadLibrary\w*|LdrGetProcedureAddress|\w*printf\w*|\w*str\w*cmp\w*|\w*cmp|strstr|wcsstr|\w*cpy\w*|\w*cat\w*|Log\w*|\w*Message\w*|OutputDebugString\w*|puts|find\w*|compare|equals?|contains|insert|push_back|emplace\w*|map|pair|make_pair|string|wstring)$/i.test(caller)){const a=API[n];hit('api:'+n,{c:a.c,w:a.w,t:n,d:a.d,m:a.m,st:a.st,api:true},Object.assign({ctx,dyn:true,via:caller},loc));continue}
   if(/^(GetProcAddress|LdrGetProcedureAddress)$/i.test(caller)){hit('apistr:'+n,{c:'obf',w:1,t:'Fonksiyon adresi isimle aranıyor: '+m[1],h:'Bu fonksiyon burada doğrudan çağrılmıyor; adresi GetProcAddress ile isminden bulunuyor. Sonra bu adres üzerinden çağrılabilir ya da başka bir programdaki yerini hesaplamak için kullanılabilir.'},Object.assign({ctx},loc));continue}
   if(API[n])hit('apistr:'+n,{c:'obf',w:1,t:'Fonksiyon adı metin olarak geçiyor: '+m[1],h:'Bu fonksiyon burada çağrılmıyor; sadece adı metin olarak kullanılıyor. Genelde GetProcAddress ile adresini bulmak için yapılır (örneğin başka bir programda o fonksiyonun yerini hesaplamak).'},Object.assign({ctx},loc))}}
  const tAPI=strictSrc?t.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g,m=>' '.repeat(m.length)):t;
  if(tAPI.length<600){const tk=strictSrc?[...tAPI.matchAll(/([A-Za-z_][A-Za-z0-9_]{4,40})\s*\(/g)].map(m=>m[1]):tAPI.match(/[A-Za-z_][A-Za-z0-9_]{4,40}/g);if(tk)for(const k of tk){if(!strictSrc&&!/[A-Z]/.test(k))continue;if(loc.src!=='line'&&impSet.has((loc.origin||'')+'|'+k))continue;const n=norm(k),a=API[n];if(!a)continue;if(n==='CreateToolhelp32Snapshot'&&/SNAP(MODULE|THREAD)/.test(cx)&&!/SNAP(PROCESS|ALL)/.test(cx)){const mod=/SNAPMODULE/.test(cx);hit('api:'+n+(mod?'#mod':'#thr'),{c:'recon',w:2,t:n,d:mod?'Bir programın yüklü DLL / modüllerini listeler':'Programların iş parçacıklarını listeler',api:true},Object.assign({ctx,dyn:true},loc));continue}hit('api:'+n,{c:a.c,w:a.w,t:n,d:a.d,m:a.m,st:a.st,api:true},Object.assign({ctx,dyn:true},loc))}}
  if(/[\.:\/@\\]/.test(t)){for(const k of ['url','ip','domain','email','reg','path']){IOCRE[k].lastIndex=0;const m=t.match(IOCRE[k]);if(m)for(let v of m){v=v.trim().replace(/[.,;)\]]+$/,'');
    if(k==='ip'){const o=v.split(':')[0].split('.').map(Number);if(o.every(x=>x<10)||/^(0\.0\.0\.0|255\.255\.255\.255|127\.0\.0\.1)/.test(v)||/Version=|\bv?\d+\.\d+\.\d+\.\d+\s*$/.test(t)&&o[0]<10)continue}
    if(k==='path'){v=v.replace(/\\\\/g,'\\');const qf=[...t.matchAll(/"((?:[A-Za-z]:|%\w+%)\\[^"\n]*)"/g)].map(x=>x[1].replace(/\\\\/g,'\\')).find(x=>x.length>v.length&&x.startsWith(v));if(qf)v=qf;if(/^[A-Za-z]:\\(Program|Program Files( \(x86\))?|Users|Documents and)$/i.test(v))continue;if(/\\(rustc|projects\\rust|mingw[\w.-]*|vctools|msvc|cargo\\registry|go\\src|vcpkg|a\\_work)\\|\\libcore\\|\\libstd\\|i686-w64-mingw32|x86_64-w64-mingw32/i.test(v))continue;if(/^[A-Za-z]:\\(Windows\\(System32|SysWOW64|explorer\.exe|notepad\.exe|Microsoft\.NET)|Program Files)/i.test(v)&&!/\\(Tasks|Temp|Startup|drivers\\etc)\\/i.test(v))continue}
    const TOOLD=/(^|[\/.])(gcc\.gnu\.org|gnu\.org|sourceware\.org|mingw-w64\.org|mingw\.org|llvm\.org|sqlite\.org|zlib\.net|openssl\.org|curl\.se|golang\.org|go\.dev|rust-lang\.org|nsis\.sf\.net|nsis\.sourceforge\.net|qt\.io|qt-project\.org|digicert\.com|verisign\.com|sectigo\.com|globalsign\.com|usertrust\.com|letsencrypt\.org|electronjs\.org)(\/|$|:)/i;if((k==='domain'||k==='url')&&TOOLD.test(v+'/'))continue;if(k==='reg'&&!/\\(Run|RunOnce|RunServices|Winlogon|Image File Execution Options|Policies|Windows Defender|AppInit_DLLs|Services\\[^\\]+$|Shell Folders|Active Setup|Environment$|exefile|ms-settings|mscfile|Terminal Server|Lsa)\b/i.test(v))continue;if(k==='domain'&&BENIGN.test(v))continue;if(k==='url'&&/^https?:\/\/(www\.)?(w3\.org|schemas\.|microsoft\.com\/|go\.microsoft|ns\.adobe|purl\.org|openxmlformats)/.test(v))continue;addIoc(k,v,loc)}}
   const wh=t.match(/https?:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+|\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/g);if(wh)wh.forEach(v=>addIoc('webhook',v,loc))}
  for(const k of ['btc','eth','xmr']){IOCRE[k].lastIndex=0;const m=t.match(IOCRE[k]);if(m)m.forEach(v=>addIoc('wallet',v+' ('+k.toUpperCase()+')',loc))}
  const tm=t.trim();if(tm.length<=36&&/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(tm))addIoc('wallet',tm+' (BTC)',loc);if(/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(tm))addIoc('wallet',tm+' (TRX)',loc);
  if(loc.src!=='line')for(const [n,re,tip] of LANG)if(!lang.has(n)&&re.test(t))addLang(n,'metin izi: '+t.slice(0,60),tip)};
 for(const k of res.srcOrder){const src=res.sources[k];const orig=src.parent&&src.kind==='temizlenmiş'?new Set(res.sources[src.parent].lines):null;const cl=noComments(src.lines,src.lang);
  src.lines.forEach((l,i)=>{if(!l.trim()||orig&&orig.has(l))return;const t=cl[i];if(!t||!t.trim())return;scanText(t.slice(0,3000),{src:'line',file:k,line:i+1,ctxFull:l,lang:src.lang})});await tick()}
 const NZ=res.noise||[];for(let i=0;i<S.length;i++){const s=S[i];if(NZ.length&&!s.origin&&(!s.enc||/^(ASCII|UTF-?16)/i.test(s.enc))&&s.s.length<64&&NZ.some(([a,b])=>s.off>=a&&s.off<b))continue;const loc={src:s.il?'il':s.dex?'dex':'str',si:i,off:s.off,origin:s.origin,enc:s.enc};if(s.il)loc.il=s.il.slice(0,6);if(s.dex)Object.assign(loc,s.dex);if(s.ni!==undefined)loc.ni=s.ni;scanText(s.s,loc);if(i%5000===0){prog('Davranış kuralları uygulanıyor ('+Math.round(i/S.length*100)+'%)');await tick()}}
 // .NET IL çağrıları
 res.nets.forEach((net,ni)=>{net.methods.forEach((m,mi)=>m.il.forEach((x,k)=>{if(x.kind!=='call')return;
   for(const [re,c,w,d,mm,st] of NETAPI)if(re.test(x.a)){hit('net:'+re.source,{c,w,t:x.a.replace(/^.*\.([^.]+::[^:]+)$/,'$1'),d,m:mm,st},{src:'il',ni,mi,k,origin:net.origin,ctx:m.type+'::'+m.name+'  →  '+x.op+' '+x.a});break}
   const pm=/::(\w+)$/.exec(x.a);if(pm){const pi=net.pinvoke.find(p=>p.method===x.a);if(pi){const n=norm(pi.fn),a=API[n];if(a)hit('api:'+n,{c:a.c,w:a.w,t:n,d:a.d,m:a.m,st:a.st,api:true},{src:'il',ni,mi,k,origin:net.origin,ctx:m.type+'::'+m.name+'  →  '+pi.dll+'!'+pi.fn+' (P/Invoke)'})}}}))});
 // yerel çağrı noktalarını API bulgularına bağla
 for(const code of res.codes||[])for(const [fn,vas] of code.byApi){const f=F.get('api:'+norm(fn));if(f){f.calls=(f.calls||[]).concat(vas.slice(0,20).map(va=>({va,origin:code.origin})))}}
 try{CTX.apply(res,F,S,API,norm)}catch(e){res.notes.push('Bağlam analizi hatası: '+e.message)}
 // Run anahtarı: yazıyor mu, sadece okuyor mu?
 {const fm=[...F.values()].find(f=>f.t==='Run kayıt anahtarı adı geçiyor');const RK=/\\Run(Once)?(\\|$)/i;const ks=((res.ctxEnv||{}).regKeys||[]).filter(k=>RK.test(k.sub));
  if(fm&&ks.length){if(ks.some(k=>k.write)&&F.has('api:RegSetValueEx')){fm.c='persist';fm.w=15;fm.m='T1547.001';fm.t='Açılışta başlama (Run kayıt anahtarı)';fm.h='Run anahtarını yazmak için açıp değer yazıyor (bağlam kontrolüyle doğrulandı); Windows her açıldığında otomatik çalışır.'}
   else if(ks.every(k=>k.write===false)){fm.c='recon';fm.w=1;fm.m=undefined;fm.t='Başlangıç programlarını listeleme (Run anahtarını okuma)';fm.h='Run anahtarını sadece okuma yetkisiyle açıyor: Windows ile başlayan programları listeliyor, kendini eklemiyor.'}}}
 // derleyici / çalışma zamanı kütüphanesi kodu (programın kendi kodu değil)
 {const lg=(res.langs||[]).map(l=>l.n).join(' ');if(/MinGW/i.test(lg)){const mark=(f,why)=>{f.runtime=true;f.d=(f.d?f.d+' ':'')+'('+why+')'};
   if(S.some(s=>/Mingw-w64 runtime failure|VirtualProtect failed with code/.test(s.s))){const f=F.get('api:VirtualProtect');if(f&&(f.calls||[]).length<=3)mark(f,'MinGW çalışma zamanının kendi kodu (pseudo-relocation); programın yazdığı kod değil')}
   const T=['api:SuspendThread','api:GetThreadContext','api:SetThreadContext','api:ResumeThread'].map(k=>F.get(k)).filter(Boolean);
   if(T.length>=3){const vas=T.flatMap(f=>(f.calls||[]).map(c=>c.va));if(vas.length&&Math.max(...vas)-Math.min(...vas)<0x1000&&T.every(f=>(f.calls||[]).length<=4))T.forEach(f=>mark(f,'MinGW winpthreads kütüphanesinin iş parçacığı iptal kodu; programın kendi kodu bunu kullanmıyor olabilir'))}}}
 for(const f of F.values())for(const h of f.hits)if(h.si!==undefined&&S[h.si].xr)h.xr=S[h.si].xr.slice(0,8);

 // ---------- derleme (build) betiği mi? ----------
 if(res.type==='text'){const CC=/^\s*(@?\s*"?[\w.%\\-]*\b(cl|link|lib|rc|ml64?|nasm|msbuild|csc|vbc|nmake|cmake|ninja|gcc|g\+\+|clang(\+\+|-cl)?|cc|ld|go|cargo|dotnet|javac|mvn|gradlew?|make|tsc|pyinstaller|nuitka)(\.exe)?"?)\s+(\/|-|build\b|"|%|[\w.\\]+\.(c|cc|cpp|cxx|asm|cs|rc|go|rs|java|sln|vcxproj|csproj|py|ts)\b)/i;
  let n=0;const outs=new Set();for(const k of res.srcOrder){const s=res.sources[k];if(!s||s.kind==='çözülen katman')continue;for(const l of s.lines){if(CC.test(l))n++;for(const m of l.matchAll(/\/Fe:?"?([^"\s]+\.(exe|dll|sys))|\/OUT:"?([^"\s]+\.(exe|dll|sys))|\s-o\s+"?([^"\s]+)|\bset\s+"?\w*(EXE|DLL|OUT|TARGET)\w*=([^"\s]+\.(exe|dll|sys))/gi)){const v=(m[1]||m[3]||m[5]||m[7]||'').split(/[\\/]/).pop();if(v&&!/%/.test(v))outs.add(v)}}}
  if(n>=2){res.build={n,outs:[...outs].slice(0,12)};res.notes.push('Bu bir derleme (build) betiği: kendisi bilgisayarda veri çalmaz veya bir şey değiştirmez, kaynak kodlardan program üretir'+(res.build.outs.length?' ('+res.build.outs.join(', ')+')':'')+'. Asıl davranış ürettiği programda; o programı veya kaynak kodunu NoxRay’e atarsan ne yaptığını görürsün.')}}
 // ---------- birleşik teknikler (birden çok bulgu birlikte) ----------
 {const mc0=(res.codes||[]).find(c=>!c.origin);const xrOK0=!!(mc0&&mc0.strRefs&&mc0.strRefs.length>=15);const byT=t=>[...F.values()].find(f=>f.t===t);const fh=(...ks)=>{for(const k of ks){const f=F.get(k)||byT(k);if(f&&f.hits.length)return f}return null};
  const allLines=[];for(const k of res.srcOrder){const s=res.sources[k];if(s&&s.kind!=='temizlenmiş'&&s.kind!=='çözülen katman')s.lines.forEach((l,i)=>allLines.push([l,k,i+1]))}
  const lineOf=re=>{for(const [l,k,n] of allLines)if(re.test(l))return{src:'line',file:k,line:n,ctx:l.trim().slice(0,300)};for(let i=0;i<Math.min(S.length,50000);i++)if(re.test(S[i].s))return{src:'str',si:i,off:S[i].off,origin:S[i].origin,ctx:S[i].s.slice(0,200)};return null};
  const BR=/\b(chrome|msedge|brave|opera|vivaldi|yandex|chromium)\.(exe|dll)\b|Google\\+Chrome|Microsoft\\+Edge|BraveSoftware/i;
  const mem=fh('api:ReadProcessMemory','api:NtReadVirtualMemory','api:ZwReadVirtualMemory');
  const dbg=fh('api:NtDebugActiveProcess','api:DebugActiveProcess','Başka programı debugger olarak çalıştırma');
  const hwbp=fh('Donanım breakpoint’i (debug yazmaçları)');const susp=fh('Programı askıya alınmış (suspended) başlatma');const hid=fh('Pencereyi gizleyerek program açma');
  const brw=lineOf(BR);const stealBr=[...F.values()].some(f=>f.c==='steal'&&/Tarayıcı/.test(f.st||f.t));const keyStr=fh('Tarayıcı şifre anahtarını tarayıcının belleğinden çalma (App-Bound atlatma)');
  {const CMDW=/^(shell|cmd|exec|execute|run|screenshot|screen|webcam|cam|mic|keylog|keylogger|upload|download|getfile|sendfile|ls|dir|cd|pwd|ps|processlist|kill|reboot|shutdown|persist|uninstall|update|sysinfo|info|passwords|cookies|clipboard|rdp|hvnc|socks|elevate)$/i;const cmds=new Map();
   for(const [l,k,n] of allLines)for(const m of l.matchAll(/(?:==|===|\bcase|\bequals\(|\bin\s*\(|\bstartswith\()\s*\(?\s*['"]([\w-]{2,15})['"]|['"]([\w-]{2,15})['"]\s*(?:==|===|:\s*(?:self\.)?[A-Za-z_]+\s*[,}])/gi)){const w=(m[1]||m[2]||'').toLowerCase();if(CMDW.test(w)&&!cmds.has(w))cmds.set(w,{src:'line',file:k,line:n,ctx:l.trim().slice(0,300)})}
   const sock=fh('Soket bağlantısı','Komuta-kontrol (C2) sunucu adresi','api:connect','api:WSAConnect','api:recv','net:'+'TcpClient');const ex=[...F.values()].some(f=>f.c==='exec'&&f.w>=4);const rcv=allLines.some(([l])=>/\.recv\(|\brecv\s*\(|ReadLine\(|readline\(|\.read\(\d+\)|GetStream\(\)|on\(\s*['"]data['"]|onmessage/.test(l));
   if(cmds.size>=4&&(sock||rcv)&&ex){const first=[...cmds.values()][0];hit('combo:rat',{c:'rat',w:Math.min(24,10+cmds.size*2),t:'Uzaktan komut alıp çalıştırma (arka kapı)',m:'T1059',h:'Bir sunucuya bağlanıp oradan gelen komutları bekliyor ve çalıştırıyor. Kodda tanıdığı komut adları: '+[...cmds.keys()].join(', ')+'. Saldırgan bu komutlarla bilgisayarı uzaktan yönetir.'},first)}}
  if(!F.has('combo:rat')){const VOC=/^(shell|exec|cmd|command|run|fs|file|files|dir|ls|cd|upload|download|ps|proc|process|kill|svc|service|reg|registry|screen|screenshot|webcam|cam|mic|audio|keylog|keylogger|key|clipboard|clip|wifi|port|scan|ping|sweep|power|shutdown|reboot|restart|logoff|lock|msgbox|message|wallpaper|sysinfo|info|netinfo|net|browser|history|startup|task|event|arp|route|hosts|installed|user|users|window|windows|uac|elevate|persist|uninstall|update|remote|rdp|socks|proxy|stealer|password|passwords|cookies|token|tokens|desktop|mouse|input|chat|beep|open|url|sleep|exit|quit|ping|whoami|env|drive|drives|zip|unzip|copy|move|delete|rename|mkdir|read|write|get|set|list|start|stop|enum)$/;
   const STRONGV=/^(shell|exec|cmd|keylog|keylogger|screenshot|screen|webcam|cam|mic|audio|wifi|svc|service|ps|proc|process|fs|upload|download|kill|reg|registry|clipboard|clip|scan|sweep|power|shutdown|reboot|logoff|msgbox|wallpaper|uac|elevate|persist|stealer|password|passwords|cookies|token|tokens|desktop|mouse|input|hosts|arp|route|startup|history|browser|socks|rdp|remote)$/;
   const SYM=new Set((res.imps||[]).map(x=>String(x.fn||'')));for(const e of (res.exports||[]))SYM.add(String(e.name||e));const isLib=/paylaşımlı kütüphane|DLL/i.test(String(res.typeName||''))&&(res.exports||[]).length>20;
   const cmds=new Map();for(let i=0;i<S.length&&i<200000&&!isLib;i++){const s=S[i];if(s.origin||!/^[a-z][a-z0-9]{1,11}(_[a-z0-9]{2,12}){1,2}$/.test(s.s)||SYM.has(s.s))continue;const parts=s.s.split('_');if(parts.filter(p=>VOC.test(p)).length<Math.min(2,parts.length))continue;if(!parts.some(p=>STRONGV.test(p)))continue;if(!cmds.has(s.s))cmds.set(s.s,{src:'str',si:i,off:s.off,origin:s.origin,ctx:s.s})}
   const has=k=>F.has(k);const net=has('api:recv')||has('api:WSARecv')||has('api:accept')||has('api:InternetReadFile')||has('api:WinHttpReadData');const ex=[...F.values()].some(f=>f.c==='exec'&&f.w>=4)||has('api:CreateProcess')||has('api:ShellExecute')||has('api:WinExec');
   if(cmds.size>=10&&net&&ex){const srv=has('api:listen')||has('api:accept');const ports=((res.ctxEnv||{}).ports||[]);const first=[...cmds.values()][0];
    hit('combo:rat',{c:'rat',w:Math.min(26,12+Math.floor(cmds.size/3)),t:'Uzaktan komut alıp çalıştırma (arka kapı / uzaktan yönetim)',m:'T1219',h:(srv?'Bir port açıp ('+(ports.length?'port '+ports.join(', '):'port numarası çözülemedi')+') dışarıdan gelen bağlantıyı bekliyor':'Bir sunucuya bağlanıp'+(ports.length?' (port '+ports.join(', ')+')':''))+', gelen komutları çalıştırıyor. Kodda '+cmds.size+' komut adı var: '+[...cmds.keys()].slice(0,30).join(', ')+(cmds.size>30?' …':'')+'. Bu komutlarla bilgisayar uzaktan tamamen yönetilebilir. Uzaktan yönetim programları da bu yapıdadır; kullanıcının bilgisi ve izni olmadan çalışıyorsa RAT (uzaktan erişim truvası) demektir.'},first)}}
  if(brw&&(mem||dbg)&&(dbg||hwbp)&&(stealBr||keyStr)){const L=f=>f?f.hits[0]:null;const step=(f,txt)=>f&&L(f).line?txt+' (satır '+L(f).line+')':f?txt:null;
   const tg=[...new Set(allLines.map(x=>(x[0].match(/\b(chrome|msedge|brave|opera|vivaldi|yandex)\.(exe|dll)\b/i)||[])[1]).filter(Boolean).map(x=>({chrome:'Chrome',msedge:'Edge',brave:'Brave',opera:'Opera',vivaldi:'Vivaldi',yandex:'Yandex'})[x.toLowerCase()]))];const ev=(mem&&mem.hits.find(h=>/key|Key|ctx\.|\bR1[0-5]\b|Rcx|Rdx/.test(h.ctx||'')))||L(mem)||L(hwbp)||L(dbg);
   const steps=['hedef tarayıcı: '+(tg.join(', ')||'tarayıcı'),step(susp,'tarayıcıyı askıda'+(hid?' ve gizli':'')+' başlatıyor'),step(dbg,'ona debugger olarak bağlanıyor'),step(hwbp,'tarayıcının içinde donanım breakpoint’i kuruyor'),(mem?'anahtarı tarayıcının belleğinden okuyor'+(ev&&ev.line?' (satır '+ev.line+')':''):null)].filter(Boolean);
   hit('combo:browserkey',{c:'steal',w:keyStr?8:14,t:'Tarayıcıyı debugger ile kontrol edip şifre anahtarını bellekten alma',m:'T1555.003',st:'Tarayıcı şifre anahtarı (master key)',h:'Yöntem: '+steps.map((x,i)=>(i+1)+') '+x).join(' → ')+'. Tarayıcı kendi şifre anahtarını çözdüğü anda program o anahtarı kopyalıyor; sonra bu anahtarla kayıtlı şifreleri, çerezleri ve kartları çözüyor. Chrome’un App-Bound şifrelemesini atlatmak için kullanılır.'},Object.assign({},ev,{agg:false}))}
 }
 // dil
 if(res.type==='text')addLang(res.typeName.replace(/ betiği| \(UTF-16\)/g,''),'dosya içeriği / uzantı','Kaynak kodu doğrudan okunabilir.');
 if(res.pe&&!res.net&&!lang.size)addLang('C / C++ (yerel kod)','PE başlığı, linker '+res.pe.linker,'Ghidra / IDA / x64dbg ile incelenebilir.');
 if(res.elf&&!lang.size)addLang('C / C++ (yerel kod)','ELF',  'Ghidra ile incelenebilir.');
 res.langs=[...lang.values()];
 // ---------- puan ve özet ----------
 const deadOf=h=>{if(h.src!=='line')return null;const s=res.sources[h.file];if(!s)return null;if(s.allDead)return[s.allDead,'term'];if(s.flow&&s.flow.dead.has(h.line))return[s.flow.why.get(h.line),s.flow.kind.get(h.line)||'uncalled'];return null};
 for(const f of F.values())for(const h of f.hits){const d=deadOf(h);if(d){h.dead=d[0];h.deadType=d[1]}}
 for(const f of F.values())for(const h of f.hits)if(h.agg){const others=[...F.values()].flatMap(g=>g===f?[]:g.hits.filter(x=>x.src==='line'&&x.file===h.file));if(others.length&&others.every(x=>x.dead))h.dead='Gizlenmiş kodun tamamı çalışmayan satırlarda'}
 for(const f of F.values())f.dead=f.hits.length>0&&f.hits.every(h=>h.dead)&&!f.calls;
 const findings=[...F.values()];const cs={},csPot={};let sum=0,sumPot=0;const big=S.length>20000;const manyImp=(res.imps||[]).length>150;const mainCode=(res.codes||[]).find(c=>!c.origin);const xrOK=mainCode&&mainCode.strRefs&&mainCode.strRefs.length>=15;
 for(const f of findings){const onlyStr=f.hits.every(h=>h.src==='str')&&!f.calls;if(xrOK&&onlyStr&&!f.api&&f.hits.every(h=>!h.origin&&h.si!=null)){const refd=f.hits.filter(h=>S[h.si]&&S[h.si].xr&&S[h.si].xr.length);if(refd.length){f.xref=refd.slice(0,4).map(h=>S[h.si].xr[0]);f.d=(f.d?f.d+' ':'')+'(Bu metin programın kodunda kullanılıyor: 0x'+f.xref.map(v=>v.toString(16).toUpperCase()).join(', 0x')+')'}else{f.noref=true;f.h=(f.h?f.h+' ':'')+'(Not: Bu metin programın kodunda hiçbir yerden kullanılmıyor; kütüphane artığı, hata mesajı veya kullanılmayan veri olabilir. Bu yüzden düşük sayıldı.)'}}const onlyImp=f.api&&f.hits.every(h=>h.src==='imp'||h.src==='str');const impOnly=f.api&&f.hits.every(h=>h.src==='imp');const pw=(big&&onlyStr)||(onlyImp&&manyImp)?f.w*0.5:impOnly?f.w*0.6:f.w;if(res.installer&&(impOnly||(f.api&&f.hits.every(h=>!h.origin&&(h.src==='imp'||h.src==='str')))||/^(ovl|ent:|rsrc-enc)/.test(f.key))){f.inst=true;f.ew0=pw;}const pw2=(f.inst?pw*0.15:pw)*(f.noref?0.4:1)*(f.runtime?0.1:1);f.deadSure=f.dead&&f.hits.every(h=>h.deadType!=='uncalled');f.ew=f.dead?pw2*(f.deadSure?0.05:0.35):pw2;cs[f.c]=(cs[f.c]||0)+f.ew;sum+=f.ew;csPot[f.c]=(csPot[f.c]||0)+pw2;sumPot+=pw2}
 if(res.installer){res.notes.unshift('Bu dosya bir '+res.installer+' kurulum / taşınabilir (portable) paketi'+(res.installerApp?' (içinde '+res.installerApp+' uygulaması var)':'')+'. Listelenen Windows fonksiyonlarının çoğu '+res.installer+' motorunun kendi standart parçası; her '+res.installer+' paketinde aynıları bulunur (pano, yeniden başlatma, kayıt defteri, dosya kopyalama). Sondaki büyük şifreli görünen veri de sıkıştırılmış program dosyalarıdır. Bu yüzden risk puanında bunlar düşük sayıldı. Asıl programın kodu paketin içinde sıkıştırılmış durumda; NoxRay bu sıkıştırmayı şimdilik açamıyor. Bu, dosyanın kesin güvenli olduğu anlamına gelmez: zararlılar da kurulum paketiyle dağıtılabilir. Emin olmak için paketi 7-Zip ile açıp içindeki dosyaları (ör. Electron oyunlarında resources\\app.asar) NoxRay’e at.');for(const f of findings)if(f.inst){f.h=(f.h?f.h+' ':'')+'('+res.installer+' kurulum motorunun standart parçası.)';f.d=f.d?f.d+' — '+res.installer+' kurulum motorunun standart parçası':f.d}}
 res.findings=findings.sort((a,b)=>(a.dead-b.dead)||(b.w-a.w));res.cs=cs;res.risk=Math.round(100*(1-Math.exp(-sum/75)));res.riskPot=Math.round(100*(1-Math.exp(-sumPot/75)));res.deadN=findings.filter(f=>f.dead).length;
 res.label=res.risk<20?'Düşük risk':res.risk<45?'Şüpheli':res.risk<70?'Yüksek risk':'Kritik';
 const g=k=>cs[k]||0;const fam=[];
 if(g('ransom')>=20)fam.push('Fidye yazılımı (ransomware)');
 const exReal=findings.some(f=>f.c==='exfil'&&f.w>=10);if(g('steal')>=25||(g('steal')>=10&&exReal))fam.push('Bilgi hırsızı (stealer)');
 if(g('rat')>=18)fam.push('Uzaktan erişim truvası (RAT)');if(g('miner')>=20)fam.push('Kripto madenci');if(g('key')>=15)fam.push('Keylogger');
 if(g('clip')>=8&&ioc.wallet.size)fam.push('Clipper (cüzdan adresi değiştirici)');if(g('inject')>=25)fam.push('Enjektör / yükleyici (loader)');
 if(!fam.length&&g('net')>=10&&g('exec')>=10)fam.push('İndirici (downloader / dropper)');
 if(!fam.length&&g('debug')>=6&&g('debug')>=Math.max(g('steal'),g('exfil'),g('ransom'),g('rat'),g('miner'))){fam.push('Debugger / tersine mühendislik aracı (bilinen bir zararlı türüne benzemiyor)')}
 if(res.build){const tool=fam.slice();fam.length=0;fam.push(tool.length?'Derleme betiği → '+tool.join(', ')+' aracı üretiyor':'Derleme (build) betiği')}
 if(!fam.length)fam.push(res.risk<20?'Belirgin zararlı davranış yok':'Genel şüpheli program');res.family=fam;
 {const gp=k=>csPot[k]||0;const pf=[];if(gp('ransom')>=20)pf.push('Fidye yazılımı');if(gp('steal')>=25||(gp('steal')>=10&&findings.some(f=>f.c==='exfil'&&f.w>=10)))pf.push('Bilgi hırsızı (stealer)');if(gp('rat')>=18)pf.push('RAT');if(gp('miner')>=20)pf.push('Kripto madenci');if(gp('key')>=15)pf.push('Keylogger');if(!pf.length&&gp('net')>=10&&gp('exec')>=10)pf.push('İndirici');res.potFamily=pf;
  res.riskPot=Math.max(res.riskPot,res.risk);res.inert=res.deadN>0&&res.riskPot>=45&&res.risk<20;res.partDead=res.deadN>0&&!res.inert;if(res.inert)res.family=['Etkisiz zararlı kod (çalışmıyor)'].concat(pf.length?['Kod çalışsaydı: '+pf.join(', ')]:[])}
 res.ioc={};for(const k in ioc)res.ioc[k]=[...ioc[k].entries()];
 res.stolen=[...new Set(findings.filter(f=>f.st).map(f=>f.st))];
 const tech=new Map();for(const f of findings)if(f.m&&MT[f.m]){if(!tech.has(f.m))tech.set(f.m,{id:f.m,name:MT[f.m][0],tac:MT[f.m][1],w:0,fs:[]});const t=tech.get(f.m);t.w+=f.w;t.fs.push(f)}res.tech=[...tech.values()];
 try{res.types=PROFILE.build(res,findings,S,res.ioc)}catch(e){res.types=[];res.notes.push('Tür profili çıkarılamadı: '+e.message)}
 {const PRI={rat:3,stealer:2,ransom:3,wiper:3,rootkit:2,banker:2,injector:1};const det=res.types.filter(t=>t.score>=60).sort((a,b)=>(PRI[b.id]||0)-(PRI[a.id]||0)||b.score-a.score).map(t=>t.name);if(det.length&&!res.inert){res.family=res.build?['Derleme betiği → '+det.slice(0,4).join(', ')+' aracı üretiyor']:det.slice(0,8);res.risk=Math.max(res.risk,Math.round(res.types[0].score*0.85));res.riskPot=Math.max(res.riskPot,res.risk);res.label=res.risk<20?'Düşük risk':res.risk<45?'Şüpheli':res.risk<70?'Yüksek risk':'Kritik'}}
 res.platform=res.pe?'Windows':res.elf?(res.elf.machine.startsWith('ARM')?'Linux / Android (ARM)':'Linux'):res.typeName.includes('APK')?'Android':res.type==='ar'?'Linux (Debian/Ubuntu)':res.type==='macho'?'macOS':res.type==='text'?'Betik ('+res.typeName+')':res.typeName;
 try{res.funcs=FUNCS.collect(res)}catch(e){res.funcs=[];res.notes.push('Fonksiyon listesi çıkarılamadı: '+e.message)}
 res.time=Date.now()-t0;res.TAC=TAC;res.MT=MT;res.CATS=CATS;
 return res;
}
// ---------- disassembly (kullanıcı istediğinde) ----------
function funcStart(code,va){const f=code.funcs;if(f&&f.length){let lo=0,hi=f.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(f[m][0]<=va){if(va<f[m][1])return{s:f[m][0],e:f[m][1]};lo=m+1}else hi=m-1}}
 const off=v2o(code,va);if(off<0)return{s:va-64};const b=code.bytes;
 for(let o=off-1;o>Math.max(0,off-6000);o--){const p=b[o-1];if(!(p===0xCC||p===0xC3||p===0x90||p===0xC2))continue;const c=b[o],c1=b[o+1],c2=b[o+2];
  if(c===0x55&&(c1===0x8B&&c2===0xEC||c1===0x48&&c2===0x89)||c===0x48&&(c1===0x89&&(c2===0x5C||c2===0x4C||c2===0x54||c2===0x74)||c1===0x83&&c2===0xEC||c1===0x81&&c2===0xEC||c1===0x8B&&c2===0xC4)||c===0x40&&c1>=0x53&&c1<=0x57||c===0x4C&&c1===0x8B&&c2===0xDC||c===0x8B&&c1===0xFF&&c2===0x55||c===0xF3&&c1===0x0F&&c2===0x1E||c===0x41&&c1>=0x54&&c1<=0x57||c===0x53&&c1===0x48)return{s:va-(off-o)}}
 // çağrı hedefleri: programda "call" ile çağrılan adresler gerçek fonksiyon başlangıcıdır
 if(!code._ct){const T=new Map();for(const sec of code.secs){if(!sec.x)continue;const a=sec.rptr,e=Math.min(b.length,sec.rptr+sec.rsize)-5;for(let o=a;o<e;o++){if(b[o]!==0xE8)continue;const rel=b[o+1]|b[o+2]<<8|b[o+3]<<16|b[o+4]<<24;const t=code.base+sec.va+(o-a)+5+rel;const to=v2o(code,t);if(to<0||to>=b.length)continue;const pv=b[to-1],c=b[to];if(!(pv===0xCC||pv===0xC3||pv===0xC2||pv===0x90||pv===0x00)||c===0x00||c===0xCC)continue;T.set(t,(T.get(t)||0)+1)}}
  code._ct=[...T.entries()].filter(([t,n])=>n>=1).map(x=>x[0]).sort((x,y)=>x-y)}
 {const C=code._ct;let lo=0,hi=C.length-1,best=-1;while(lo<=hi){const m=(lo+hi)>>1;if(C[m]<=va){best=C[m];lo=m+1}else hi=m-1}
  if(best>=0&&va-best<0x8000){let cur=best,p=v2o(code,best),ok=false;for(let k=0;k<20000&&cur<=va;k++){if(cur===va){ok=true;break}const r=X86.decode(b,p,cur,code.is64);if(!r.len)break;p+=r.len;cur+=r.len}if(ok)return{s:best,fromCall:true}}}
 // son çare: çağrı yerinden geriye doğru, komut sınırı tam oturan ve en az garip komut içeren başlangıcı seç
 {const RARE=/^(retf|iret\w*|in|out|ins\w*|outs\w*|hlt|arpl|bound|into|aaa|aas|daa|das|aam|aad|les|lds|sahf|lahf|salc|fwait|wait|cli|sti|db|\(bad\))$/;let pick=null;
  for(let d=16;d<=240;d++){let cur=va-d,p=v2o(code,cur);if(p<0)continue;let bad=b[p]===0x00?5:0,bnd=-1,prevU=false,n=0;while(cur<va){const r=X86.decode(b,p,cur,code.is64);if(!r.len)break;if(r.bad||RARE.test(r.mn))bad+=3;else if(r.mn==='add'&&b[p]===0x00)bad+=2;if(prevU&&bnd<0&&cur>va-120)bnd=cur;prevU=/^(jmp|ret|retn)$/.test(r.mn);p+=r.len;cur+=r.len;n++}
   if(cur!==va)continue;const sc=bad*10-(bnd>=0?3:0)-Math.min(n,12)*0.1;if(!pick||sc<pick.sc)pick={s:bad>0&&bnd>=0?bnd:(bnd>=0&&va-bnd>=12?bnd:va-d),sc,bad}}
  if(pick)return{s:pick.s,guess:true}}
 return{s:va-48,guess:true}}
function v2o(code,va){for(const s of code.secs)if(s.rsize&&va>=code.base+s.va&&va<code.base+s.va+s.rsize)return s.rptr+(va-code.base-s.va);return-1}
function disasm(code,va,opt={}){const S=opt.S||[];const smap=new Map();for(const s of S)if(s.va!=null&&s.origin===code.origin)smap.set(s.va,s.s);
 const fs=opt.fromStart?{s:va}:funcStart(code,va);let p=v2o(code,fs.s);if(p<0)return{lines:[],start:fs.s};const out=[];let cur=fs.s;let hi=-1;const max=opt.max||400;
 while(out.length<max){const r=X86.decode(code.bytes,p,cur,code.is64);let ann='';
  if(r.mref!=null){const nm=code.slots.get(r.mref);if(nm)ann='→ '+nm;else if(smap.has(r.mref))ann='"'+smap.get(r.mref).slice(0,80)+'"'}
  if(r.tgt!=null){const nm=code.thunks.get(r.tgt)||code.fnames.get(r.tgt);if(nm)ann='→ '+nm;else if(r.mn==='call')ann='sub_'+r.tgt.toString(16)}
  if(!ann)for(const v of X86.imms(r)){if(smap.has(v)){ann='"'+smap.get(v).slice(0,80)+'"';break}const nm=code.slots.get(v);if(nm){ann='→ '+nm;break}}
  const bh=[];for(let i=0;i<Math.min(r.len,10);i++)bh.push(code.bytes[p+i].toString(16).padStart(2,'0'));
  out.push({va:cur,bytes:bh.join(' '),mn:r.mn,ops:r.ops.join(', '),ann,note:r.note||'',bad:r.bad});if(cur===va)hi=out.length-1;
  p+=r.len;cur+=r.len;if(fs.e&&cur>=fs.e)break;if(!fs.e&&hi>=0&&out.length-hi>14&&!opt.fromStart)break;if(opt.fromStart&&(r.mn==='ret'||r.mn==='jmp'&&r.tgt==null)&&out.length>8&&!opt.max)break;if(p>=code.bytes.length)break}
 let lines=out;if(hi>40&&!opt.full){lines=out.slice(hi-30);hi=30}if(hi>=0&&lines.length-hi>16&&!opt.full)lines=lines.slice(0,hi+16);
 return{lines,hi,start:fs.s,name:code.fnames.get(fs.s)||((fs.guess?'loc_':'sub_')+fs.s.toString(16)),guess:fs.guess,fromCall:fs.fromCall,trunc:lines.length<out.length}}
return{analyze,disasm,v2o,funcStart,U,X86,FMT,RULESET,DEOB,NET,CATALOG};
