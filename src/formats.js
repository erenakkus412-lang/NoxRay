// ---------- dosya biçimleri (sadece okuma) ----------
const FMT=(()=>{
const {latin,entropy,isP}=U;
function rd(b){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),L=b.length;return{dv,L,u8:o=>o<L?b[o]:0,u16:o=>o>=0&&o+2<=L?dv.getUint16(o,true):0,u32:o=>o>=0&&o+4<=L?dv.getUint32(o,true):0,u64:o=>o>=0&&o+8<=L?dv.getUint32(o,true)+dv.getUint32(o+4,true)*4294967296:0,i32:o=>o>=0&&o+4<=L?dv.getInt32(o,true):0,cstr:(o,max=256)=>{if(o<0)return'';let s='';for(let i=o;i<L&&i<o+max&&b[i];i++)s+=String.fromCharCode(b[i]);return s}}}

// ---------------- PE ----------------
function parsePE(b){try{
 const {u16,u32,u64,cstr,L}=rd(b);
 if(L<64||u16(0)!==0x5A4D)return null;const pe=u32(0x3C);if(pe+24>L||u32(pe)!==0x4550)return null;
 const machine=u16(pe+4),nsec=u16(pe+6),ts=u32(pe+8),optSize=u16(pe+20),ch=u16(pe+22),opt=pe+24,is64=u16(opt)===0x20b;
 const ep=u32(opt+16),imageBase=is64?u64(opt+24):u32(opt+28),sizeHdr=u32(opt+60),subsys=u16(opt+68),dllch=u16(opt+70),linker=b[opt+2]+'.'+b[opt+3],osver=u16(opt+40)+'.'+u16(opt+42),checksum=u32(opt+64);
 const nDD=Math.min(16,u32(opt+(is64?108:92))),ddOff=opt+(is64?112:96),dd=[];for(let i=0;i<16;i++)dd.push(i<nDD?{rva:u32(ddOff+i*8),size:u32(ddOff+i*8+4)}:{rva:0,size:0});
 const secs=[];const so=opt+optSize;
 for(let i=0;i<Math.min(nsec,96);i++){const o=so+i*40;if(o+40>L)break;let nm='';for(let j=0;j<8&&b[o+j];j++)nm+=String.fromCharCode(b[o+j]);
  const s={name:nm,vsize:u32(o+8),va:u32(o+12),rsize:u32(o+16),rptr:u32(o+20),ch:u32(o+36)};if(s.rptr>=L)s.rsize=0;else s.rsize=Math.min(s.rsize,L-s.rptr);s.ent=entropy(b,s.rptr,s.rptr+s.rsize);s.r=!!(s.ch&0x40000000);s.w=!!(s.ch&0x80000000);s.x=!!(s.ch&0x20000000)||!!(s.ch&0x20);secs.push(s)}
 const r2o=rva=>{for(const s of secs){const sz=Math.max(s.vsize,s.rsize);if(rva>=s.va&&rva<s.va+sz){const o=rva-s.va+s.rptr;return o<s.rptr+s.rsize&&o<L?o:-1}}return rva<sizeHdr&&rva<L?rva:-1};
 const ps=is64?8:4;const rdp=o=>is64?u64(o):u32(o);
 const imports=[],slots=new Map();
 const readThunks=(dll,intR,iatR,delay)=>{let t=r2o(intR||iatR);if(t<0)return;for(let j=0;j<8000&&t+ps<=L;j++){const lo=u32(t),hi=is64?u32(t+4):(lo&0x80000000);if(!lo&&!hi)break;
  const ord=is64?(hi&0x80000000):(lo&0x80000000);const fn=ord?'#'+(lo&0xffff):cstr(r2o(lo)+2);if(fn){imports.push({dll,fn,delay});if(iatR)slots.set(imageBase+iatR+j*ps,dll+'!'+fn)}t+=ps}};
 if(dd[1].rva){let d=r2o(dd[1].rva);for(let k=0;k<1024&&d>=0&&d+20<=L;k++,d+=20){const oft=u32(d),nmr=u32(d+12),ft=u32(d+16);if(!oft&&!nmr&&!ft)break;readThunks(cstr(r2o(nmr)),oft,ft,false)}}
 if(dd[13].rva){let d=r2o(dd[13].rva);for(let k=0;k<256&&d>=0&&d+32<=L;k++,d+=32){const at=u32(d),nmr=u32(d+4),iat=u32(d+12),int=u32(d+16);if(!nmr)break;const adj=at&1?0:imageBase;readThunks(cstr(r2o(nmr-adj)),int?int-adj:0,iat-adj,true)}}
 const exports=[];let expName='';
 if(dd[0].rva){const e=r2o(dd[0].rva);if(e>=0){expName=cstr(r2o(u32(e+12)));const nf=u32(e+20),n=Math.min(u32(e+24),20000),fa=r2o(u32(e+28)),na=r2o(u32(e+32)),oa=r2o(u32(e+36)),base=u32(e+16);
  const named=new Set();if(na>=0&&oa>=0)for(let i=0;i<n;i++){const nm=cstr(r2o(u32(na+i*4)));const oi=u16(oa+i*2);named.add(oi);if(nm)exports.push({name:nm,ord:base+oi,rva:fa>=0?u32(fa+oi*4):0})}
  if(fa>=0)for(let i=0;i<Math.min(nf,20000);i++)if(!named.has(i)){const r=u32(fa+i*4);if(r)exports.push({name:'#'+(base+i),ord:base+i,rva:r})}}}
 // fonksiyon sınırları (x64 .pdata)
 const funcs=[];if(is64&&dd[3].rva){const o=r2o(dd[3].rva);if(o>=0)for(let i=0;i<Math.min(dd[3].size/12,500000);i++){const bb=u32(o+i*12),ee=u32(o+i*12+4);if(!bb)break;if(ee>bb)funcs.push([imageBase+bb,imageBase+ee])}funcs.sort((a,b)=>a[0]-b[0])}
 // TLS callback
 const tls=[];if(dd[9].rva){const o=r2o(dd[9].rva);if(o>=0){const cbVA=rdp(o+ps*3);let c=r2o(cbVA-imageBase);for(let i=0;i<32&&c>=0&&c+ps<=L;i++,c+=ps){const v=rdp(c);if(!v)break;tls.push(v)}}}
 // kaynaklar
 const res=[];const RT={1:'Cursor',2:'Bitmap',3:'Icon',4:'Menu',5:'Dialog',6:'String',9:'Accelerator',10:'RCDATA',11:'MessageTable',12:'GroupCursor',14:'GroupIcon',16:'Version',23:'HTML',24:'Manifest'};
 if(dd[2].rva){const base=r2o(dd[2].rva);const nm=(o,id)=>{if(id&0x80000000){const so=base+(id&0x7FFFFFFF);const n=u16(so);let s='';for(let i=0;i<n&&i<128;i++)s+=String.fromCharCode(u16(so+2+i*2));return s}return String(id)};
  const walk=(o,lvl,path)=>{if(o<0||lvl>2||res.length>2000)return;const ne=u16(o+12)+u16(o+14);for(let i=0;i<Math.min(ne,4096);i++){const e=o+16+i*8;const id=u32(e),off=u32(e+4);const name=lvl===0&&!(id&0x80000000)?(RT[id]||String(id)):nm(o,id);
   if(off&0x80000000)walk(base+(off&0x7FFFFFFF),lvl+1,path.concat(name));else{const de=base+off;const rva=u32(de),size=u32(de+4),fo=r2o(rva);res.push({type:path[0]||name,name:path[1]||name,lang:name,rva,size,off:fo,ent:fo>=0?entropy(b,fo,fo+size):0})}}};
  if(base>=0)walk(base,0,[])}
 // sürüm bilgisi
 const ver={};const vr=res.find(r=>r.type==='Version');if(vr&&vr.off>=0){const t=new TextDecoder('utf-16le').decode(b.subarray(vr.off,vr.off+Math.min(vr.size,8192)-((vr.size)&1)));
  for(const k of ['CompanyName','FileDescription','FileVersion','InternalName','LegalCopyright','OriginalFilename','ProductName','ProductVersion']){const i=t.indexOf(k+'\0');if(i>=0){const v=t.slice(i+k.length+1).replace(/^\0+/,'').split('\0')[0];if(v)ver[k]=v.slice(0,200)}}}
 const man=res.find(r=>r.type==='Manifest');const manifest=man&&man.off>=0?latin(b,man.off,man.off+Math.min(man.size,20000)):'';
 let end=0;for(const s of secs)end=Math.max(end,s.rptr+s.rsize);
 const cert=dd[4].rva?{off:dd[4].rva,size:dd[4].size}:null;
 const epS=secs.find(s=>ep>=s.va&&ep<s.va+Math.max(s.vsize,s.rsize));
 let imphash='';try{imphash=U.md5(new TextEncoder().encode(imports.filter(i=>!i.delay).map(i=>i.dll.toLowerCase().replace(/\.(dll|ocx|sys)$/,'')+'.'+(i.fn.startsWith('#')?'ord'+i.fn.slice(1):i.fn.toLowerCase())).join(',')))}catch(e){}
 const ovEnd=cert&&cert.off>=end?cert.off:L;
 return{machine,is64,ts,ch,ep,epOff:r2o(ep),epVA:imageBase+ep,epSec:epS?epS.name:'(hiçbiri)',epLast:epS&&epS===secs[secs.length-1]&&secs.length>1,epNotX:epS&&!epS.x,imageBase,subsys,dllch,linker,osver,checksum,dll:!!(ch&0x2000),secs,imports,slots,exports,expName,funcs,tls,res,ver,manifest,dd,
  dotnetDir:dd[14].rva?dd[14]:null,signed:!!cert,cert,overlay:end&&end<ovEnd?{off:end,size:ovEnd-end,ent:entropy(b,end,Math.min(ovEnd,end+4194304))}:null,sizeHdr,r2o,imphash,
  aslr:!!(dllch&0x40),dep:!!(dllch&0x100),cfg:!!(dllch&0x4000)};
}catch(e){return null}}

// ---------------- ELF ----------------
function parseELF(b){try{
 const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),is64=b[4]===2,le=b[5]===1,L=b.length;
 const u16=o=>o+2<=L?dv.getUint16(o,le):0,u32=o=>o+4<=L?dv.getUint32(o,le):0,u64=o=>u32(o+(le?0:4))+u32(o+(le?4:0))*4294967296,ad=o=>is64?u64(o):u32(o);
 const type=u16(16),machine=u16(18),entry=ad(24),shoff=is64?u64(40):u32(32),shes=u16(is64?58:46),shn=u16(is64?60:48),shstr=u16(is64?62:50);
 const cs=(o,max=300)=>{let s='';for(let i=o;i<L&&b[i]&&s.length<max;i++)s+=String.fromCharCode(b[i]);return s};
 const sh=[];for(let i=0;i<Math.min(shn,512);i++){const o=shoff+i*shes;if(o+shes>L)break;sh.push({nm:u32(o),type:u32(o+4),flags:ad(o+8),addr:ad(is64?o+16:o+12),off:ad(is64?o+24:o+16),size:ad(is64?o+32:o+20),link:u32(is64?o+40:o+24),info:u32(is64?o+44:o+28),es:ad(is64?o+56:o+36)})}
 const st=sh[shstr];for(const s of sh){s.name=st?cs(st.off+s.nm):'';const nob=s.type===8;s.rptr=s.off;s.rsize=nob?0:Math.min(s.size,Math.max(0,L-s.off));s.va=s.addr;s.vsize=s.size;s.ent=entropy(b,s.off,s.off+s.rsize);s.w=!!(s.flags&1);s.x=!!(s.flags&4);s.r=!!(s.flags&2)}
 const symAt=(sec,i)=>{const es=is64?24:16,o=sec.off+i*es,str=sh[sec.link];return{name:str?cs(str.off+u32(o)):'',info:b[o+(is64?4:12)],shndx:u16(o+(is64?6:14)),value:ad(is64?o+8:o+4),size:ad(is64?o+16:o+8)}};
 const imports=[],slots=new Map(),funcs=[],fnames=new Map();
 const ds=sh.find(s=>s.type===11);
 if(ds){const n=Math.min(ds.size/(is64?24:16),20000);for(let i=1;i<n;i++){const y=symAt(ds,i);if(y.name&&!y.shndx&&((y.info&0xf)===2||(y.info&0xf)===0))imports.push({dll:'(paylaşımlı kütüphane)',fn:y.name.split('@')[0]});else if(y.name&&(y.info&0xf)===2&&y.value){fnames.set(y.value,y.name);funcs.push([y.value,y.value+(y.size||1)])}}}
 for(const r of sh.filter(s=>s.type===4||s.type===9)){const sym=sh[r.link];if(!sym||(sym.type!==11&&sym.type!==2))continue;const es=r.type===4?(is64?24:12):(is64?16:8);
  for(let o=r.off;o+es<=r.off+r.size&&o<L;o+=es){const off=ad(o);const info=is64?u64(o+8):u32(o+4);const si=is64?Math.floor(info/4294967296):(info>>>8),ty=is64?(info%4294967296):(info&0xff);if(si&&(ty===7||ty===6||ty===1)){const y=symAt(sym,si);if(y.name)slots.set(off,y.name.split('@')[0])}}}
 const sy=sh.find(s=>s.type===2);if(sy){const n=Math.min(sy.size/(is64?24:16),200000);for(let i=1;i<n;i++){const y=symAt(sy,i);if((y.info&0xf)===2&&y.value&&y.name){fnames.set(y.value,y.name);funcs.push([y.value,y.value+(y.size||1)])}}}
 funcs.sort((a,b)=>a[0]-b[0]);
 const needed=[];const dyn=sh.find(s=>s.type===6),dstr=sh.find(s=>s.name==='.dynstr');if(dyn&&dstr){const es=is64?16:8;for(let o=dyn.off;o+es<=dyn.off+dyn.size;o+=es){const tag=ad(o);if(tag===0)break;if(tag===1)needed.push(cs(dstr.off+ad(o+(is64?8:4))))}}
 const cm=sh.find(s=>s.name==='.comment');const comment=cm?latin(b,cm.off,cm.off+Math.min(cm.size,400)).replace(/\0+/g,' | ').trim():'';
 const M={3:'x86',62:'x64',40:'ARM',183:'ARM64',8:'MIPS',243:'RISC-V',20:'PowerPC',21:'PowerPC64',2:'SPARC'};
 const interp=sh.find(s=>s.name==='.interp');
 return{is64,le,typeN:{1:'Nesne dosyası',2:'Program',3:'Paylaşımlı kütüphane / PIE',4:'Core dump'}[type]||type,machine:M[machine]||String(machine),mcode:machine,entry,secs:sh.filter(s=>s.name&&s.type!==0),imports,slots,funcs,fnames,needed,comment,interp:interp?cs(interp.off):'',stripped:!sy};
}catch(e){return null}}

// ---------------- ZIP ----------------
function zipEntries(b){const out=[];try{const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),L=b.length;let e=-1;
 for(let i=L-22;i>=Math.max(0,L-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0){ // merkez dizin yok: yerel başlıkları tara
  for(let p=0;p+30<L&&out.length<5000;){if(dv.getUint32(p,true)!==0x04034b50){p++;continue}const fl=dv.getUint16(p+6,true),meth=dv.getUint16(p+8,true),cs=dv.getUint32(p+18,true),us=dv.getUint32(p+22,true),nl=dv.getUint16(p+26,true),xl=dv.getUint16(p+28,true);out.push({name:U.utf8.decode(b.subarray(p+30,p+30+nl)),meth,cs,us,lh:p,enc:!!(fl&1)});p+=30+nl+xl+(cs||0);if(!cs)p++}return out}
 let p=dv.getUint32(e+16,true);const n=dv.getUint16(e+10,true);
 for(let k=0;k<65535&&k<Math.max(n,1)*2&&p+46<=L;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const fl=dv.getUint16(p+8,true),meth=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),us=dv.getUint32(p+24,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lh=dv.getUint32(p+42,true);
  out.push({name:U.utf8.decode(b.subarray(p+46,p+46+nl)),meth,cs,us,lh,enc:!!(fl&1)});p+=46+nl+xl+cl}}catch(e){}return out}
async function zipData(b,z){const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);if(z.lh+30>b.length||dv.getUint32(z.lh,true)!==0x04034b50)return null;
 const s=z.lh+30+dv.getUint16(z.lh+26,true)+dv.getUint16(z.lh+28,true),raw=b.subarray(s,s+z.cs);
 if(z.meth===0)return raw;if(z.meth===8)return U.inflateLoose(raw,'deflate-raw');if(z.meth===14){try{return U.lzma(raw.subarray(4))}catch(e){return null}}return null}

// ---------------- AR (.deb) / TAR ----------------
function arEntries(b){const out=[];if(latin(b,0,8)!=='!<arch>\n')return out;let p=8;while(p+60<=b.length&&out.length<1000){const name=latin(b,p,p+16).trim().replace(/\/$/,'');const size=parseInt(latin(b,p+48,p+58).trim(),10)||0;out.push({name,off:p+60,size});p+=60+size;if(p&1)p++}return out}
function tarEntries(b){const out=[];let p=0,longName=null;while(p+512<=b.length&&out.length<20000){if(b[p]===0&&b[p+1]===0)break;let name=U.latin(b,p,p+100).split('\0')[0];const size=parseInt(latin(b,p+124,p+136).replace(/\0/g,'').trim()||'0',8)||0;const tf=String.fromCharCode(b[p+156]||48);const mode=parseInt(latin(b,p+100,p+108).replace(/\0/g,'').trim()||'0',8);
 const magic=latin(b,p+257,p+262);if(magic==='ustar'){const pre=latin(b,p+345,p+500).split('\0')[0];if(pre)name=pre+'/'+name}
 if(longName){name=longName;longName=null}
 if(tf==='L'){longName=latin(b,p+512,p+512+size).split('\0')[0];p+=512+Math.ceil(size/512)*512;continue}
 if(tf==='0'||tf==='\0'||tf==='7')out.push({name:name.replace(/^\.\//,''),off:p+512,size,mode,exec:!!(mode&0o111)});else if(tf==='2')out.push({name:name.replace(/^\.\//,''),off:p+512,size:0,link:latin(b,p+157,p+257).split('\0')[0],mode});
 p+=512+Math.ceil(size/512)*512}return out}
async function unpackStream(name,data){ // .gz .xz .lzma .zst .bz2
 if(data[0]===0x1F&&data[1]===0x8B)return{data:await U.inflateLoose(data,'gzip',300e6),how:'gzip'};
 if(data[0]===0xFD&&data[1]===0x37&&data[2]===0x7A)return{data:U.xz(data,300e6),how:'xz (LZMA2)'};
 if(data[0]===0x28&&data[1]===0xB5&&data[2]===0x2F&&data[3]===0xFD)return{data:null,how:'zstd',err:'zstd sıkıştırması bu tarayıcıda açılamıyor'};
 if(data[0]===0x42&&data[1]===0x5A&&data[2]===0x68)return{data:null,how:'bzip2',err:'bzip2 açılamıyor'};
 if(/\.lzma$/.test(name))return{data:U.lzma(data,300e6),how:'lzma'};
 return{data,how:'yok'}}

// ---------------- DEX ----------------
function uleb(b,p){let r=0,s=0,c;do{c=b[p++];r|=(c&0x7F)<<s;s+=7}while(c&0x80&&s<35);return[r>>>0,p]}
const DEXLEN=(()=>{const t=new Uint8Array(256).fill(1);const set=(a,z,n)=>{for(let i=a;i<=z;i++)t[i]=n};
 set(0x02,0x02,2);set(0x03,0x03,3);set(0x05,0x05,2);set(0x06,0x06,3);set(0x08,0x08,2);set(0x09,0x09,3);set(0x13,0x13,2);set(0x14,0x14,3);set(0x15,0x16,2);set(0x17,0x17,3);set(0x18,0x18,5);set(0x19,0x19,2);set(0x1a,0x1a,2);set(0x1b,0x1b,3);set(0x1c,0x1c,2);set(0x1f,0x20,2);set(0x22,0x23,2);set(0x24,0x26,3);set(0x29,0x29,2);set(0x2a,0x2c,3);set(0x2d,0x3d,2);set(0x44,0x6d,2);set(0x6e,0x72,3);set(0x74,0x78,3);set(0x90,0xaf,2);set(0xd0,0xe2,2);set(0xfa,0xfb,4);set(0xfc,0xfd,3);set(0xfe,0xff,2);return t})();
const DEXOP={0x1a:'const-string',0x1b:'const-string/jumbo',0x1c:'const-class',0x22:'new-instance',0x6e:'invoke-virtual',0x6f:'invoke-super',0x70:'invoke-direct',0x71:'invoke-static',0x72:'invoke-interface',0x74:'invoke-virtual/range',0x75:'invoke-super/range',0x76:'invoke-direct/range',0x77:'invoke-static/range',0x78:'invoke-interface/range',0x60:'sget',0x62:'sget-object',0x52:'iget',0x54:'iget-object',0x0e:'return-void',0x11:'return-object'};
function parseDEX(b,label){try{
 const {u16,u32}=rd(b);if(latin(b,0,4)!=='dex\n')return null;
 const ns=u32(0x38),so=u32(0x3C),nt=u32(0x40),to=u32(0x44),nm=u32(0x58),mo=u32(0x5C),nc=u32(0x60),co=u32(0x64),nf=u32(0x50),fo=u32(0x54);
 const S=new Array(Math.min(ns,500000));const td=new TextDecoder('utf-8',{fatal:false});
 for(let i=0;i<S.length;i++){let p=u32(so+i*4);let n;[n,p]=uleb(b,p);let e=p;while(e<b.length&&b[e])e++;S[i]=td.decode(b.subarray(p,e))}
 const T=[];for(let i=0;i<Math.min(nt,200000);i++)T.push(S[u32(to+i*4)]||'?');
 const nice=t=>{if(!t)return'?';let a='';while(t[0]==='['){a+='[]';t=t.slice(1)}if(t[0]==='L')t=t.slice(1,-1).replace(/\//g,'.');else t={V:'void',Z:'boolean',B:'byte',S:'short',C:'char',I:'int',J:'long',F:'float',D:'double'}[t]||t;return t+a};
 const Mth=[];for(let i=0;i<Math.min(nm,300000);i++){const o=mo+i*8;Mth.push({cls:nice(T[u16(o)]),name:S[u32(o+4)]||'?'})}
 const F=[];for(let i=0;i<Math.min(nf,300000);i++){const o=fo+i*8;F.push({cls:nice(T[u16(o)]),name:S[u32(o+4)]||'?'})}
 const methods=[];// kod içeren metotlar ve içlerindeki çağrılar
 for(let c=0;c<Math.min(nc,60000);c++){const cd=co+c*32;const cls=nice(T[u32(cd)]);const data=u32(cd+24);if(!data)continue;let p=data;let a,sf,inf,dm,vm;[sf,p]=uleb(b,p);[inf,p]=uleb(b,p);[dm,p]=uleb(b,p);[vm,p]=uleb(b,p);
  for(let i=0;i<sf+inf;i++){[a,p]=uleb(b,p);[a,p]=uleb(b,p)}
  for(const cnt of [dm,vm]){let idx=0;for(let i=0;i<cnt;i++){let d,acc,off;[d,p]=uleb(b,p);[acc,p]=uleb(b,p);[off,p]=uleb(b,p);idx+=d;if(!off)continue;
   const m=Mth[idx]||{name:'?'};const n=u32(off+12),ins=off+16;const ops=[];let k=0,guard=0;
   while(k<n&&guard++<100000){const w=u16(ins+k*2),op=w&0xff;let len=DEXLEN[op];
    if(op===0){if(w===0x100)len=u16(ins+k*2+2)*2+4;else if(w===0x200)len=u16(ins+k*2+2)*4+2;else if(w===0x300){const ew=u16(ins+k*2+2),sz=u32(ins+k*2+4);len=Math.ceil(ew*sz/2)+4}}
    if(op===0x1a)ops.push({o:k,t:'str',v:S[u16(ins+k*2+2)]});else if(op===0x1b)ops.push({o:k,t:'str',v:S[u32(ins+k*2+2)]});
    else if((op>=0x6e&&op<=0x72)||(op>=0x74&&op<=0x78)){const mm=Mth[u16(ins+k*2+2)];if(mm)ops.push({o:k,t:'call',op:DEXOP[op],v:mm.cls+'.'+mm.name})}
    else if(op===0x22||op===0x1c){ops.push({o:k,t:op===0x22?'new':'class',op:DEXOP[op],v:nice(T[u16(ins+k*2+2)])})}
    else if((op>=0x60&&op<=0x6d)||(op>=0x52&&op<=0x5f)){const f=F[u16(ins+k*2+2)];if(f&&/^android\.|^java\./.test(f.cls))ops.push({o:k,t:'field',op:op<0x60?'iget/iput':'sget/sput',v:f.cls+'.'+f.name})}
    k+=Math.max(1,len)}
   methods.push({cls,name:m.name,ops,size:n,dex:label})}}}
 return{strings:S,methods,mrefs:Mth.map(m=>m.cls+'.'+m.name),classes:nc,label}}catch(e){return{err:e.message,strings:[],methods:[],mrefs:[]}}}

// ---------------- Android ikili XML (AndroidManifest) ----------------
function parseAXML(b){try{
 const {u16,u32}=rd(b);if(u16(0)!==3)return null;let p=8;let S=[];const els=[];const stack=[];
 while(p+8<=b.length){const t=u16(p),hs=u16(p+2),sz=u32(p+4);if(!sz)break;
  if(t===1){const n=u32(p+8),fl=u32(p+16),ss=u32(p+20);const utf8=!!(fl&0x100);S=new Array(n);
   for(let i=0;i<n;i++){let o=p+ss+u32(p+28+i*4);if(utf8){let l=b[o++];if(l&0x80)o++;let l2=b[o++];if(l2&0x80){l2=((l2&0x7F)<<8)|b[o++]}S[i]=U.utf8.decode(b.subarray(o,o+l2))}else{let l=u16(o);o+=2;if(l&0x8000){l=((l&0x7FFF)<<16)|u16(o);o+=2}let s='';for(let j=0;j<l;j++)s+=String.fromCharCode(u16(o+j*2));S[i]=s}}}
  else if(t===0x102){const e=p+16;const name=S[u32(e+4)];const as=u16(e+8),asz=u16(e+10),ac=u16(e+12);const at={};
   for(let i=0;i<ac;i++){const a=e+as+i*asz;const an=S[u32(a+4)]||'';const raw=u32(a+8),dt=b[a+15],data=u32(a+16);let v;if(raw!==0xFFFFFFFF)v=S[raw];else if(dt===3)v=S[data];else if(dt===0x12)v=data?'true':'false';else if(dt===0x10)v=String(data|0);else if(dt===1)v='@0x'+data.toString(16);else v='0x'+data.toString(16);at[an]=v}
   const el={name,at,parent:stack[stack.length-1]};els.push(el);stack.push(el)}
  else if(t===0x103)stack.pop();
  p+=sz}
 const man=els.find(e=>e.name==='manifest')||{at:{}};
 const perms=els.filter(e=>/uses-permission/.test(e.name)).map(e=>e.at.name).filter(Boolean);
 const comps=els.filter(e=>/^(activity|activity-alias|service|receiver|provider)$/.test(e.name)).map(e=>({kind:e.name,name:e.at.name,exported:e.at.exported,perm:e.at.permission,actions:els.filter(x=>x.name==='action'&&x.parent&&x.parent.parent===e).map(x=>x.at.name)}));
 const app=els.find(e=>e.name==='application')||{at:{}};
 return{pkg:man.at.package,version:man.at.versionName,minSdk:(els.find(e=>e.name==='uses-sdk')||{at:{}}).at.minSdkVersion,target:(els.find(e=>e.name==='uses-sdk')||{at:{}}).at.targetSdkVersion,perms,comps,app:app.at,els:els.length}}catch(e){return null}}

// ---------------- PyInstaller ----------------
function pyinstaller(b){try{const L=b.length;const MAG=[0x4D,0x45,0x49,0x0C,0x0B,0x0A,0x0B,0x0E];let c=-1;
 for(let i=L-8;i>=Math.max(0,L-8*1024*1024);i--){if(b[i]===0x4D&&b[i+1]===0x45&&b[i+2]===0x49&&b[i+3]===0x0C&&b[i+4]===0x0B&&b[i+5]===0x0A&&b[i+6]===0x0B&&b[i+7]===0x0E){c=i;break}}
 if(c<0)return null;const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);const be=o=>dv.getUint32(o,false);
 const pkgLen=be(c+8),toc=be(c+12),tocLen=be(c+16),pyv=be(c+20);const newer=/python/i.test(latin(b,c+24,c+88));const cs=newer?88:24;const start=c+cs-pkgLen;
 const out=[];let p=start+toc;const end=p+tocLen;while(p<end&&out.length<20000){const es=be(p);if(es<18||p+es>L)break;const pos=be(p+4),cl=be(p+8),ul=be(p+12),cf=b[p+16],ty=String.fromCharCode(b[p+17]);const name=latin(b,p+18,p+es).replace(/\0+$/,'');out.push({name,off:start+pos,cl,ul,zip:!!cf,type:ty});p+=es}
 return{pyver:pyv>=100?Math.floor(pyv/100)+'.'+(pyv%100):Math.floor(pyv/10)+'.'+(pyv%10),pylib:newer?latin(b,c+24,c+88).split('\0')[0]:'',entries:out}}catch(e){return null}}
// marshal (pyc) içindeki metinleri sırayla çıkar
function marshalStrings(b){const out=[];const L=b.length;let i=0;
 while(i<L&&out.length<20000){const t=b[i]&0x7F;
  if((t===0x7A||t===0x5A)&&i+2<=L){const n=b[i+1];if(n>=1&&i+2+n<=L){let ok=true;for(let k=i+2;k<i+2+n;k++)if(!isP(b[k])){ok=false;break}if(ok){out.push(latin(b,i+2,i+2+n));i+=2+n;continue}}}
  else if((t===0x61||t===0x41||t===0x75||t===0x74)&&i+5<=L){const n=b[i+1]|(b[i+2]<<8)|(b[i+3]<<16)|(b[i+4]<<24);if(n>=1&&n<2e6&&i+5+n<=L){const s=U.utf8.decode(b.subarray(i+5,i+5+n));let bad=0;for(let k=0;k<s.length;k++){const c=s.charCodeAt(k);if(c<9||(c>13&&c<32))bad++}if(bad<=s.length*0.02){out.push(s);i+=5+n;continue}}}
  i++}
 return out}

// ---------------- VBA makro (MS-OVBA) ----------------
function ovba(b,p){if(b[p]!==1)return null;p++;const out=[];const L=b.length;
 while(p+2<=L){const h=b[p]|(b[p+1]<<8);const size=(h&0x0FFF)+3,flag=h>>15;if(((h>>12)&7)!==3)break;const cend=Math.min(L,p+size);p+=2;const ds=out.length;
  if(!flag){for(let i=0;i<4096&&p<L;i++)out.push(b[p++]);continue}
  while(p<cend){const fb=b[p++];for(let bit=0;bit<8&&p<cend;bit++){if(!((fb>>bit)&1))out.push(b[p++]);else{const tk=b[p]|(b[p+1]<<8);p+=2;const d=out.length-ds;let bc=4;while((1<<bc)<d)bc++;if(bc>12)bc=12;const lm=0xFFFF>>bc;const len=(tk&lm)+3,off=(tk>>(16-bc))+1;const src=out.length-off;if(src<0)return null;for(let k=0;k<len;k++)out.push(out[src+k])}}}
  if(out.length>4e6)break}
 return new Uint8Array(out)}
function vbaModules(b){const mods=[];const pat=[0x00,0x41,0x74,0x74,0x72,0x69,0x62,0x75,0x74];
 for(let i=3;i<b.length-pat.length&&mods.length<200;i++){let ok=true;for(let k=0;k<pat.length;k++)if(b[i+k]!==pat[k]){ok=false;break}if(!ok)continue;
  if(b[i-3]!==1)continue;let d=null;try{d=ovba(b,i-3)}catch(e){}if(!d||d.length<20)continue;const t=latin(d,0,d.length);if(!/^Attribute VB_/.test(t))continue;
  const nm=(t.match(/Attribute VB_Name = "([^"]+)"/)||[])[1]||'Modül'+(mods.length+1);if(!mods.some(m=>m.name===nm&&m.code===t))mods.push({name:nm,code:t,off:i-3})}
 return mods}

// ---------------- PDF akışları ----------------
async function pdfStreams(b){const out=[];const t=latin(b,0,Math.min(b.length,64e6));const re=/stream\r?\n/g;let m;
 while((m=re.exec(t))&&out.length<300){const s=m.index+m[0].length;const e=t.indexOf('endstream',s);if(e<0)break;const dict=t.slice(Math.max(0,m.index-400),m.index);const raw=b.subarray(s,e);let d=null,how='ham';
  if(/FlateDecode/.test(dict.slice(dict.lastIndexOf('<<')))){d=await U.inflateLoose(raw,'deflate',32e6);how='FlateDecode';if(!d){d=await U.inflateLoose(raw,'deflate-raw',32e6)}}else d=raw;
  if(d&&d.length)out.push({off:s,data:d,how,dict:dict.slice(dict.lastIndexOf('<<')).slice(0,200)});re.lastIndex=e}
 const js=[];const jr=/\/JS\s*\(((?:\\.|[^\\)])*)\)/g;while((m=jr.exec(t))&&js.length<50)js.push({off:m.index,code:m[1].replace(/\\([nrt()\\])/g,(x,c)=>({n:'\n',r:'\r',t:'\t'}[c]||c))});
 return{streams:out,js}}

// ---------------- LNK kısayol ----------------
function parseLNK(b){try{const {u16,u32}=rd(b);if(u32(0)!==0x4C)return null;const fl=u32(0x14);let p=0x4C;const r={};if(fl&1){p+=2+u16(p)}
 if(fl&2){const li=p;const sz=u32(li);const lbo=u32(li+16);if(lbo)r.path=rd(b).cstr(li+lbo,400);p+=sz}
 const uni=!!(fl&0x80);const rs=()=>{const n=u16(p);p+=2;let s='';if(uni){for(let i=0;i<n;i++)s+=String.fromCharCode(u16(p+i*2));p+=n*2}else{s=latin(b,p,p+n);p+=n}return s};
 if(fl&4)r.desc=rs();if(fl&8)r.rel=rs();if(fl&0x10)r.workdir=rs();if(fl&0x20)r.args=rs();if(fl&0x40)r.icon=rs();return r}catch(e){return null}}

return{rd,parsePE,parseELF,zipEntries,zipData,arEntries,tarEntries,unpackStream,parseDEX,parseAXML,pyinstaller,marshalStrings,vbaModules,ovba,pdfStreams,parseLNK,uleb};
})();
