const Core=(()=>{
// ---------- yardımcılar ----------
const U=(()=>{
const isP=c=>(c>=0x20&&c<0x7f)||c===9;
function entropy(b,s=0,e=b.length){e=Math.min(e,b.length);s=Math.max(0,s);if(e<=s)return 0;const c=new Uint32Array(256);for(let i=s;i<e;i++)c[b[i]]++;let h=0;const n=e-s;for(let i=0;i<256;i++)if(c[i]){const p=c[i]/n;h-=p*Math.log2(p)}return h}
function latin(b,s,e){let o='';e=Math.min(e,b.length);for(let i=s;i<e;i++)o+=String.fromCharCode(b[i]);return o}
const hex=(n,p=8)=>'0x'+Math.max(0,n).toString(16).toUpperCase().padStart(p,'0');
const utf8=new TextDecoder('utf-8');
function isText(b){const n=Math.min(b.length,65536);if(!n)return false;if(b[0]===0xFF&&b[1]===0xFE)return 'utf16';if(b[0]===0xFE&&b[1]===0xFF)return false;let bad=0;for(let i=0;i<n;i++){const c=b[i];if(c===0)return false;if(c<9||(c>13&&c<32))bad++}return bad/n<0.01}
function decodeText(b){const t=isText(b);if(t==='utf16')return new TextDecoder('utf-16le').decode(b.subarray(2));let s=utf8.decode(b);if(s.charCodeAt(0)===0xFEFF)s=s.slice(1);return s}
// MD5
function md5(b){const K=new Uint32Array(64),S=[7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
 for(let i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296);
 const n=b.length,tot=((n+8>>6)+1)*64,m=new Uint8Array(tot);m.set(b);m[n]=0x80;const bits=n*8;const dv=new DataView(m.buffer);dv.setUint32(tot-8,bits>>>0,true);dv.setUint32(tot-4,Math.floor(bits/4294967296),true);
 let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;const M=new Uint32Array(16);
 for(let o=0;o<tot;o+=64){for(let i=0;i<16;i++)M[i]=dv.getUint32(o+i*4,true);let A=a0,B=b0,C=c0,D=d0;
  for(let i=0;i<64;i++){let F,g;if(i<16){F=(B&C)|(~B&D);g=i}else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)%16}else if(i<48){F=B^C^D;g=(3*i+5)%16}else{F=C^(B|~D);g=(7*i)%16}
   F=(F+A+K[i]+M[g])>>>0;A=D;D=C;C=B;B=(B+((F<<S[i])|(F>>>(32-S[i]))))>>>0}
  a0=(a0+A)>>>0;b0=(b0+B)>>>0;c0=(c0+C)>>>0;d0=(d0+D)>>>0}
 return [a0,b0,c0,d0].map(v=>[0,8,16,24].map(s=>((v>>>s)&255).toString(16).padStart(2,'0')).join('')).join('')}
// sıkıştırma (tarayıcının kendi açıcısı)
async function inflate(data,fmt){if(typeof DecompressionStream==='undefined')return null;try{const st=new Blob([data]).stream().pipeThrough(new DecompressionStream(fmt));const r=new Response(st);const ab=await r.arrayBuffer();return new Uint8Array(ab)}catch(e){return null}}
// gzip/zlib içerikleri tolere ederek aç (sonu bozuk olsa da elde edileni döndür)
async function inflateLoose(data,fmt,max=64e6){if(typeof DecompressionStream==='undefined')return null;const rd=new Blob([data]).stream().pipeThrough(new DecompressionStream(fmt)).getReader();const parts=[];let n=0;try{for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;if(n>max)break}}catch(e){}if(!n)return null;const o=new Uint8Array(n);let k=0;for(const p of parts){o.set(p.subarray(0,n-k),k);k+=p.length;if(k>=n)break}return o}
// ---------- LZMA / LZMA2 / XZ açıcı (saf JS) ----------
function lzmaDecoder(){
 let lc,lp,pb,probs,state=0,r0=0,r1=0,r2=0,r3=0,out,pos=0,rc;
 const P=(n)=>new Uint16Array(n).fill(1024);
 let isMatch,isRep,isRepG0,isRepG1,isRepG2,isRep0Long,posSlot,posDec,align,lenD,repD,lit;
 const mkLen=()=>({c:P(2),low:P(16<<3),mid:P(16<<3),high:P(256)});
 function resetState(){isMatch=P(192);isRep=P(12);isRepG0=P(12);isRepG1=P(12);isRepG2=P(12);isRep0Long=P(192);posSlot=P(256);posDec=P(115);align=P(16);lenD=mkLen();repD=mkLen();lit=P(0x300<<(lc+lp));state=0;r0=r1=r2=r3=0}
 function setProps(d){lc=d%9;d=Math.floor(d/9);lp=d%5;pb=Math.floor(d/5)}
 function RC(b,p){this.b=b;this.p=p+1;this.range=0xFFFFFFFF;this.code=0;for(let i=0;i<4;i++)this.code=this.code*256+b[this.p++]}
 RC.prototype.bit=function(pr,i){const v=pr[i],bound=(this.range>>>11)*v;let r;if(this.code<bound){pr[i]=v+((2048-v)>>5);this.range=bound;r=0}else{pr[i]=v-(v>>5);this.code-=bound;this.range-=bound;r=1}if(this.range<16777216){this.range*=256;this.code=this.code*256+this.b[this.p++]}return r};
 RC.prototype.direct=function(n){let res=0;while(n--){this.range=Math.floor(this.range/2);let bit=0;if(this.code>=this.range){this.code-=this.range;bit=1}res=res*2+bit;if(this.range<16777216){this.range*=256;this.code=this.code*256+this.b[this.p++]}}return res};
 const tree=(pr,base,n)=>{let m=1;for(let i=0;i<n;i++)m=(m<<1)+rc.bit(pr,base+m);return m-(1<<n)};
 const rtree=(pr,base,n)=>{let m=1,s=0;for(let i=0;i<n;i++){const b=rc.bit(pr,base+m);m=(m<<1)+b;s|=b<<i}return s};
 const lenDec=(d,ps)=>rc.bit(d.c,0)===0?tree(d.low,ps<<3,3):rc.bit(d.c,1)===0?8+tree(d.mid,ps<<3,3):16+tree(d.high,0,8);
 function grow(n){if(pos+n<=out.length)return;let s=out.length*2;while(s<pos+n)s*=2;const o=new Uint8Array(s);o.set(out.subarray(0,pos));out=o}
 function decodeChunk(b,p,unpack){rc=new RC(b,p);const end=pos+unpack;grow(unpack);const pbm=(1<<pb)-1,lpm=(1<<lp)-1;
  while(pos<end){const ps=pos&pbm;
   if(rc.bit(isMatch,(state<<4)+ps)===0){const prev=pos>0?out[pos-1]:0;const base=0x300*(((pos&lpm)<<lc)+(prev>>(8-lc)));let sym=1;
    if(state>=7){let mb=out[pos-r0-1];do{const m=(mb>>7)&1;mb<<=1;const bt=rc.bit(lit,base+((1+m)<<8)+sym);sym=(sym<<1)|bt;if(m!==bt)break}while(sym<0x100)}
    while(sym<0x100)sym=(sym<<1)|rc.bit(lit,base+sym);out[pos++]=sym&255;state=state<4?0:state<10?state-3:state-6;continue}
   let len;
   if(rc.bit(isRep,state)){
    if(rc.bit(isRepG0,state)===0){if(rc.bit(isRep0Long,(state<<4)+ps)===0){state=state<7?9:11;out[pos]=out[pos-r0-1];pos++;continue}}
    else{let d;if(rc.bit(isRepG1,state)===0)d=r1;else{if(rc.bit(isRepG2,state)===0)d=r2;else{d=r3;r3=r2}r2=r1}r1=r0;r0=d}
    len=lenDec(repD,ps);state=state<7?8:11}
   else{r3=r2;r2=r1;r1=r0;len=lenDec(lenD,ps);state=state<7?7:10;
    const ls=len<3?len:3;const slot=tree(posSlot,ls<<6,6);let dist;
    if(slot<4)dist=slot;else{const nd=(slot>>1)-1;dist=(2|(slot&1))*Math.pow(2,nd);if(slot<14)dist+=rtree(posDec,dist-slot,nd);else dist+=rc.direct(nd-4)*16+rtree(align,0,4)}
    if(dist===0xFFFFFFFF)break;r0=dist}
   len+=2;if(r0>=pos)throw new Error('lzma: geçersiz mesafe');
   for(let k=0;k<len&&pos<end;k++){out[pos]=out[pos-r0-1];pos++}}
  return rc.p}
 return{
  lzma2(b,p,max){out=new Uint8Array(1<<20);pos=0;
   for(;;){if(p>=b.length)break;const c=b[p++];if(c===0)break;
    if(c===1||c===2){const n=((b[p]<<8)|b[p+1])+1;p+=2;grow(n);out.set(b.subarray(p,p+n),pos);pos+=n;p+=n;continue}
    if(c<0x80)throw new Error('lzma2: bozuk kontrol');
    const un=((c&0x1F)<<16)+(b[p]<<8)+b[p+1]+1,pk=(b[p+2]<<8)+b[p+3]+1;p+=4;const mode=(c>>5)&3;
    if(mode>=2){setProps(b[p++]);resetState()}else if(mode===1)resetState();
    decodeChunk(b,p,un);p+=pk;if(pos>max)break}
   return{data:out.subarray(0,pos),end:p}},
  lzma1(b,p,max){setProps(b[p]);p+=5;let size=0;for(let i=0;i<8;i++)size+=b[p+i]*Math.pow(2,8*i);p+=8;out=new Uint8Array(1<<20);pos=0;resetState();const un=size>=1.8e19||size>max?max:size;try{decodeChunk(b,p,un)}catch(e){}return out.subarray(0,pos)}
 }}
function xz(b,max=256e6){
 if(!(b[0]===0xFD&&b[1]===0x37&&b[2]===0x7A&&b[3]===0x58&&b[4]===0x5A))return null;
 const check=b[7]&0x0F,csz=[0,4,4,4,8,8,8,16,16,16,32,32,32,64,64,64][check];let p=12;const parts=[];let tot=0;
 const vint=()=>{let v=0,s=1;for(let i=0;i<9;i++){const c=b[p++];v+=(c&0x7F)*s;s*=128;if(!(c&0x80))break}return v};
 while(p<b.length&&b[p]!==0){const hs=(b[p]+1)*4,hst=p;p++;const fl=b[p++];if(fl&0x40)vint();if(fl&0x80)vint();const nf=(fl&3)+1;let props=null;
  for(let i=0;i<nf;i++){const id=vint(),ps=vint();if(id===0x21)props=b[p];else if(id!==0x21)throw new Error('xz: desteklenmeyen filtre '+id);p+=ps}
  p=hst+hs;const d=lzmaDecoder().lzma2(b,p,max);parts.push(d.data);tot+=d.data.length;p=d.end;while(p%4)p++;p+=csz;if(tot>max)break}
 const o=new Uint8Array(tot);let k=0;for(const x of parts){o.set(x,k);k+=x.length}return o}
return{isP,entropy,latin,hex,isText,decodeText,md5,inflate,inflateLoose,xz,lzma:(b,max=64e6)=>lzmaDecoder().lzma1(b,0,max),utf8};
})();

// ---------- x86 / x64 decoder (statik, sadece okur) ----------
const X86=(()=>{
const R64=['rax','rcx','rdx','rbx','rsp','rbp','rsi','rdi','r8','r9','r10','r11','r12','r13','r14','r15'];
const R32=['eax','ecx','edx','ebx','esp','ebp','esi','edi','r8d','r9d','r10d','r11d','r12d','r13d','r14d','r15d'];
const R16=['ax','cx','dx','bx','sp','bp','si','di','r8w','r9w','r10w','r11w','r12w','r13w','r14w','r15w'];
const R8X=['al','cl','dl','bl','spl','bpl','sil','dil','r8b','r9b','r10b','r11b','r12b','r13b','r14b','r15b'];
const R8=['al','cl','dl','bl','ah','ch','dh','bh'];
const SR=['es','cs','ss','ds','fs','gs','?','?'];
const CC=['o','no','b','ae','e','ne','be','a','s','ns','p','np','l','ge','le','g'];
const ALU=['add','or','adc','sbb','and','sub','xor','cmp'];
const SH=['rol','ror','rcl','rcr','shl','shr','sal','sar'];
const G3=['test','test','not','neg','mul','imul','div','idiv'];
const SZ={8:'byte',16:'word',32:'dword',64:'qword',80:'tbyte',128:'xmmword',256:'ymmword'};
const SEGP={0x2E:'cs',0x36:'ss',0x3E:'ds',0x26:'es',0x64:'fs',0x65:'gs'};
const hx=n=>n<0?'-0x'+(-n).toString(16):'0x'+n.toString(16);
const SSE={0x10:['movups','movupd','movss','movsd'],0x11:['movups','movupd','movss','movsd'],0x12:['movlps','movlpd','movsldup','movddup'],0x13:['movlps','movlpd'],0x14:['unpcklps','unpcklpd'],0x15:['unpckhps','unpckhpd'],0x16:['movhps','movhpd','movshdup'],0x17:['movhps','movhpd'],
 0x28:['movaps','movapd'],0x29:['movaps','movapd'],0x2A:['cvtpi2ps','cvtpi2pd','cvtsi2ss','cvtsi2sd'],0x2C:['cvttps2pi','cvttpd2pi','cvttss2si','cvttsd2si'],0x2D:['cvtps2pi','cvtpd2pi','cvtss2si','cvtsd2si'],0x2E:['ucomiss','ucomisd'],0x2F:['comiss','comisd'],
 0x51:['sqrtps','sqrtpd','sqrtss','sqrtsd'],0x54:['andps','andpd'],0x55:['andnps','andnpd'],0x56:['orps','orpd'],0x57:['xorps','xorpd'],0x58:['addps','addpd','addss','addsd'],0x59:['mulps','mulpd','mulss','mulsd'],0x5A:['cvtps2pd','cvtpd2ps','cvtss2sd','cvtsd2ss'],0x5B:['cvtdq2ps','cvtps2dq','cvttps2dq'],0x5C:['subps','subpd','subss','subsd'],0x5D:['minps','minpd','minss','minsd'],0x5E:['divps','divpd','divss','divsd'],0x5F:['maxps','maxpd','maxss','maxsd'],
 0x60:['punpcklbw'],0x61:['punpcklwd'],0x62:['punpckldq'],0x63:['packsswb'],0x64:['pcmpgtb'],0x65:['pcmpgtw'],0x66:['pcmpgtd'],0x67:['packuswb'],0x68:['punpckhbw'],0x69:['punpckhwd'],0x6A:['punpckhdq'],0x6B:['packssdw'],0x6C:['','punpcklqdq'],0x6D:['','punpckhqdq'],0x6E:['movd','movd'],0x6F:['movq','movdqa','movdqu'],
 0x70:['pshufw','pshufd','pshufhw','pshuflw'],0x74:['pcmpeqb'],0x75:['pcmpeqw'],0x76:['pcmpeqd'],0x7E:['movd','movd','movq'],0x7F:['movq','movdqa','movdqu'],0xC2:['cmpps','cmppd','cmpss','cmpsd'],0xC6:['shufps','shufpd'],
 0xD4:['paddq'],0xD5:['pmullw'],0xD6:['','movq'],0xD7:['pmovmskb'],0xDB:['pand'],0xDF:['pandn'],0xE7:['movntq','movntdq'],0xEB:['por'],0xEF:['pxor'],0xFA:['psubd'],0xFB:['psubq'],0xFC:['paddb'],0xFD:['paddw'],0xFE:['paddd'],0xF8:['psubb'],0xF9:['psubw']};

function decode(b,off,va,is64){
 const L=b.length,st=off;let p=off;
 let opsz=false,adsz=false,rep=0,seg=0,lock=false,rex=0;
 for(let k=0;k<14&&p<L;k++){const c=b[p];if(c===0x66){opsz=true;p++}else if(c===0x67){adsz=true;p++}else if(c===0xF2||c===0xF3){rep=c;p++}else if(c===0xF0){lock=true;p++}else if(SEGP[c]){seg=c;p++}else break}
 if(is64&&p<L&&(b[p]&0xF0)===0x40){rex=b[p];p++}
 if(p>=L)return{len:1,mn:'db',ops:[hx(b[st])],bad:true};
 const W=!!(rex&8),RR=rex&4?8:0,RX=rex&2?8:0,RB=rex&1?8:0;
 const vsz=W?64:opsz?16:32, ssz=is64?(opsz?16:64):(opsz?16:32), asz=is64?(adsz?32:64):(adsz?16:32);
 const u8=()=>b[p++],s8=()=>{const v=b[p++];return v>127?v-256:v},u16=()=>{const v=b[p]|(b[p+1]<<8);p+=2;return v},s32=()=>{const v=b[p]|(b[p+1]<<8)|(b[p+2]<<16)|(b[p+3]<<24);p+=4;return v};
 const reg=(i,sz)=>sz===8?(rex?R8X[i]:(i<8?R8[i]:R8X[i])):sz===16?R16[i]:sz===32?R32[i]:sz===64?R64[i]:sz===128?'xmm'+i:sz===256?'ymm'+i:'?';
 let o=null,rel=null,mn='',ops=[],note='';
 const MR=()=>{const m=b[p++];const r={mod:m>>6,reg:((m>>3)&7)|RR,ro:(m>>3)&7,rm:(m&7)|RB,isReg:(m>>6)===3};if(r.isReg)return r;
  const rm=m&7;r.disp=0;
  if(asz===16){const T=[['bx','si'],['bx','di'],['bp','si'],['bp','di'],['si'],['di'],['bp'],['bx']];if(r.mod===0&&rm===6){r.disp=u16();r.parts=[];r.abs=true}else r.parts=T[rm];if(r.mod===1)r.disp=s8();else if(r.mod===2){r.disp=u16();if(r.disp>32767)r.disp-=65536}return r}
  const AR=asz===64?R64:R32;r.parts=[];
  if(rm===4){const s=b[p++],sc=1<<(s>>6),ix=((s>>3)&7)|RX,bs=s&7;if(bs===5&&r.mod===0){r.disp=s32();r.abs=true}else r.parts.push(AR[bs|RB]);if(ix!==4)r.parts.push(AR[ix]+(sc>1?'*'+sc:''))}
  else if(rm===5&&r.mod===0){r.disp=s32();if(is64)r.rip=true;else r.abs=true}
  else r.parts.push(AR[rm|RB]);
  if(r.mod===1)r.disp=s8();else if(r.mod===2)r.disp=s32();
  return r};
 const mem=(r,sz)=>{let s=(sz&&SZ[sz]?SZ[sz]+' ptr ':'')+(seg?SEGP[seg]+':':'')+'[';
  if(r.rip)s+='rip'+(r.disp<0?'-':'+')+hx(Math.abs(r.disp));
  else{s+=r.parts.join('+');if(r.disp||!r.parts.length){const d=r.abs&&!r.parts.length?(is64?r.disp:r.disp>>>0):r.disp;s+=(r.parts.length?(d<0?'-':'+')+hx(Math.abs(d)):hx(d))}}
  return s+']'};
 const E=sz=>o.isReg?reg(o.rm,sz):mem(o,sz),G=sz=>reg(o.reg,sz);
 const iz=()=>vsz===16?u16():s32();
 const op=b[p++];
 if(op<0x40&&(op&7)<6&&op!==0x26&&op!==0x2E&&op!==0x36&&op!==0x3E){mn=ALU[op>>3];switch(op&7){case 0:o=MR();ops=[E(8),G(8)];break;case 1:o=MR();ops=[E(vsz),G(vsz)];break;case 2:o=MR();ops=[G(8),E(8)];break;case 3:o=MR();ops=[G(vsz),E(vsz)];break;case 4:ops=['al',hx(u8())];break;case 5:ops=[reg(0,vsz),hx(iz())];break}}
 else if(op===0x0F){
  const o2=b[p++];
  if(o2>=0x80&&o2<=0x8F){mn='j'+CC[o2&15];rel=opsz&&!is64?(()=>{const v=u16();return v>32767?v-65536:v})():s32()}
  else if(o2>=0x40&&o2<=0x4F){mn='cmov'+CC[o2&15];o=MR();ops=[G(vsz),E(vsz)]}
  else if(o2>=0x90&&o2<=0x9F){mn='set'+CC[o2&15];o=MR();ops=[E(8)]}
  else if(o2>=0xC8&&o2<=0xCF){mn='bswap';ops=[reg((o2&7)|RB,W?64:32)]}
  else if(o2===0x38){const o3=b[p++];o=MR();mn=o3===0xF0||o3===0xF1?(rep===0xF2?'crc32':'movbe'):'sse.0f38.'+o3.toString(16);ops=[G(o3>=0xF0?vsz:128),E(o3>=0xF0?vsz:128)]}
  else if(o2===0x3A){const o3=b[p++];o=MR();mn='sse.0f3a.'+o3.toString(16);ops=[G(128),E(128),hx(u8())]}
  else{
   const simple={0x05:'syscall',0x06:'clts',0x07:'sysret',0x08:'invd',0x09:'wbinvd',0x0B:'ud2',0x30:'wrmsr',0x31:'rdtsc',0x32:'rdmsr',0x33:'rdpmc',0x34:'sysenter',0x35:'sysexit',0x77:'emms',0xA2:'cpuid',0xA0:'push fs',0xA1:'pop fs',0xA8:'push gs',0xA9:'pop gs',0xAA:'rsm'};
   if(simple[o2]){mn=simple[o2];if(o2===0x31)note='zaman sayacı okuma';if(o2===0xA2)note='işlemci bilgisi okuma'}
   else if(o2===0x01){o=MR();if(o.isReg){const m=b[p-1];mn={0xD0:'xgetbv',0xD1:'xsetbv',0xF8:'swapgs',0xF9:'rdtscp',0xC1:'vmcall',0xC8:'monitor',0xC9:'mwait',0xCA:'clac',0xCB:'stac',0xD5:'xend',0xD6:'xtest'}[m]||'grp7';if(m===0xF9)note='zaman sayacı okuma'}else{mn=['sgdt','sidt','lgdt','lidt','smsw','rstorssp','lmsw','invlpg'][o.ro];ops=[mem(o,0)];if(o.ro<2)note='sistem tablosu adresi okuma'}}
   else if(o2===0x00){o=MR();mn=['sldt','str','lldt','ltr','verr','verw','?','?'][o.ro];ops=[E(16)];if(o.ro<2)note='sistem bilgisi okuma'}
   else if(o2===0x1E&&rep===0xF3&&(b[p]===0xFA||b[p]===0xFB)){mn=b[p]===0xFA?'endbr64':'endbr32';p++}
   else if(o2===0x0D||(o2>=0x18&&o2<=0x1F)){o=MR();mn=o2===0x1F?'nop':'prefetch';ops=[E(vsz)]}
   else if(o2>=0x20&&o2<=0x23){o=MR();mn='mov';ops=o2&2?[(o2&1?'dr':'cr')+o.ro,reg(o.rm,is64?64:32)]:[reg(o.rm,is64?64:32),(o2&1?'dr':'cr')+o.ro]}
   else if(o2===0xA3||o2===0xAB||o2===0xB3||o2===0xBB){o=MR();mn={0xA3:'bt',0xAB:'bts',0xB3:'btr',0xBB:'btc'}[o2];ops=[E(vsz),G(vsz)]}
   else if(o2===0xA4||o2===0xAC){o=MR();mn=o2===0xA4?'shld':'shrd';ops=[E(vsz),G(vsz),hx(u8())]}
   else if(o2===0xA5||o2===0xAD){o=MR();mn=o2===0xA5?'shld':'shrd';ops=[E(vsz),G(vsz),'cl']}
   else if(o2===0xAF){o=MR();mn='imul';ops=[G(vsz),E(vsz)]}
   else if(o2===0xB0||o2===0xB1){o=MR();mn='cmpxchg';const z=o2&1?vsz:8;ops=[E(z),G(z)]}
   else if(o2===0xC0||o2===0xC1){o=MR();mn='xadd';const z=o2&1?vsz:8;ops=[E(z),G(z)]}
   else if(o2===0xB6||o2===0xB7||o2===0xBE||o2===0xBF){o=MR();mn=o2<0xB8?'movzx':'movsx';ops=[G(vsz),E(o2&1?16:8)]}
   else if(o2===0xBA){o=MR();mn=['?','?','?','?','bt','bts','btr','btc'][o.ro];ops=[E(vsz),hx(u8())]}
   else if(o2===0xBC||o2===0xBD||o2===0xB8){o=MR();mn=rep===0xF3?{0xBC:'tzcnt',0xBD:'lzcnt',0xB8:'popcnt'}[o2]:{0xBC:'bsf',0xBD:'bsr',0xB8:'jmpe'}[o2];ops=[G(vsz),E(vsz)]}
   else if(o2===0xC3){o=MR();mn='movnti';ops=[E(vsz),G(vsz)]}
   else if(o2===0xC7){o=MR();if(o.isReg){mn=['?','?','?','?','?','?','rdrand','rdseed'][o.ro];ops=[E(vsz)]}else{mn=W?'cmpxchg16b':'cmpxchg8b';ops=[mem(o,W?128:64)]}}
   else if(o2===0xAE){o=MR();mn=o.isReg?['rdfsbase','rdgsbase','wrfsbase','wrgsbase','?','lfence','mfence','sfence'][o.ro]:['fxsave','fxrstor','ldmxcsr','stmxcsr','xsave','xrstor','xsaveopt','clflush'][o.ro];ops=o.isReg&&o.ro>4?[]:[E(o.isReg?vsz:0)]}
   else if(o2===0x02||o2===0x03){o=MR();mn=o2===2?'lar':'lsl';ops=[G(vsz),E(16)]}
   else if(o2===0x6E||o2===0x7E&&rep!==0xF3){o=MR();mn=W?'movq':'movd';const x=opsz?128:64;ops=o2===0x6E?[opsz?'xmm'+o.reg:'mm'+o.ro,E(W?64:32)]:[E(W?64:32),opsz?'xmm'+o.reg:'mm'+o.ro]}
   else{ // SSE / MMX genel (ModRM'li)
    o=MR();const pi=rep===0xF3?2:rep===0xF2?3:opsz?1:0;const nm=SSE[o2];mn=(nm&&(nm[pi]||nm[0]))||'sse.0f'+o2.toString(16);
    const xr=i=>(opsz||rep||(o2>=0x10&&o2<0x60)?'xmm':'mm')+i;
    const ea=o.isReg?xr(o.rm):mem(o,0);ops=(o2===0x11||o2===0x13||o2===0x17||o2===0x29||o2===0x7F||o2===0xD6||o2===0xE7)?[ea,xr(o.reg)]:[xr(o.reg),ea];
    if(o2>=0x70&&o2<=0x73||o2===0xC2||o2===0xC4||o2===0xC5||o2===0xC6)ops.push(hx(u8()))}
  }
 }
 else switch(op){
  case 0x06:case 0x0E:case 0x16:case 0x1E:case 0x07:case 0x17:case 0x1F:if(is64)return bad();mn=op&1?'pop':'push';ops=[SR[op>>3]];break;
  case 0x27:case 0x2F:case 0x37:case 0x3F:if(is64)return bad();mn={0x27:'daa',0x2F:'das',0x37:'aaa',0x3F:'aas'}[op];break;
  case 0x60:case 0x61:if(is64)return bad();mn=op===0x60?'pusha':'popa';break;
  case 0x62:if(is64){p+=3;const o3=b[p++];o=MR();mn='evex.'+o3.toString(16);ops=[E(0)];break}o=MR();mn='bound';ops=[G(vsz),E(0)];break;
  case 0x63:o=MR();if(is64){mn='movsxd';ops=[G(vsz),E(32)]}else{mn='arpl';ops=[E(16),G(16)]}break;
  case 0x68:mn='push';ops=[hx(is64?iz():(opsz?u16():s32()>>>0))];break;
  case 0x6A:mn='push';ops=[hx(s8())];break;
  case 0x69:o=MR();mn='imul';ops=[G(vsz),E(vsz),hx(iz())];break;
  case 0x6B:o=MR();mn='imul';ops=[G(vsz),E(vsz),hx(s8())];break;
  case 0x6C:mn='insb';break;case 0x6D:mn='insd';break;case 0x6E:mn='outsb';break;case 0x6F:mn='outsd';break;
  case 0x80:case 0x81:case 0x82:case 0x83:{if(op===0x82&&is64)return bad();o=MR();mn=ALU[o.ro];const z=op&1?vsz:8;ops=[E(z),hx(op===0x81?iz():s8())];break}
  case 0x84:case 0x85:o=MR();mn='test';ops=[E(op&1?vsz:8),G(op&1?vsz:8)];break;
  case 0x86:case 0x87:o=MR();mn='xchg';ops=[E(op&1?vsz:8),G(op&1?vsz:8)];break;
  case 0x88:case 0x89:o=MR();mn='mov';ops=[E(op&1?vsz:8),G(op&1?vsz:8)];break;
  case 0x8A:case 0x8B:o=MR();mn='mov';ops=[G(op&1?vsz:8),E(op&1?vsz:8)];break;
  case 0x8C:o=MR();mn='mov';ops=[E(16),SR[o.ro]];break;
  case 0x8D:o=MR();mn='lea';ops=[G(vsz),E(0)];break;
  case 0x8E:o=MR();mn='mov';ops=[SR[o.ro],E(16)];break;
  case 0x8F:o=MR();mn='pop';ops=[E(ssz)];break;
  case 0x90:if(RB){mn='xchg';ops=[reg(8,vsz),reg(0,vsz)]}else mn=rep===0xF3?'pause':'nop';break;
  case 0x98:mn=W?'cdqe':opsz?'cbw':'cwde';break;case 0x99:mn=W?'cqo':opsz?'cwd':'cdq';break;
  case 0x9A:case 0xEA:if(is64)return bad();p+=opsz?4:6;mn=op===0x9A?'call far':'jmp far';break;
  case 0x9B:mn='fwait';break;case 0x9C:mn='pushf';break;case 0x9D:mn='popf';break;case 0x9E:mn='sahf';break;case 0x9F:mn='lahf';break;
  case 0xA0:case 0xA1:case 0xA2:case 0xA3:{let a;if(asz===64){a=(b[p]|(b[p+1]<<8)|(b[p+2]<<16)|(b[p+3]<<24))>>>0;a+=((b[p+4]|(b[p+5]<<8)|(b[p+6]<<16)|(b[p+7]<<24))>>>0)*4294967296;p+=8}else if(asz===32)a=s32()>>>0;else a=u16();
   const z=op&1?vsz:8,m=(SZ[z]+' ptr ')+(seg?SEGP[seg]+':':'')+'['+hx(a)+']';mn='mov';ops=op<0xA2?[reg(0,z),m]:[m,reg(0,z)];o={abs:true,moff:a};break}
  case 0xA8:mn='test';ops=['al',hx(u8())];break;case 0xA9:mn='test';ops=[reg(0,vsz),hx(iz())];break;
  case 0xA4:case 0xA5:case 0xA6:case 0xA7:case 0xAA:case 0xAB:case 0xAC:case 0xAD:case 0xAE:case 0xAF:{const bn={0xA4:'movs',0xA6:'cmps',0xAA:'stos',0xAC:'lods',0xAE:'scas'}[op&0xFE];mn=(rep===0xF3?(bn==='cmps'||bn==='scas'?'repe ':'rep '):rep===0xF2?'repne ':'')+bn+(op&1?(W?'q':opsz?'w':'d'):'b');break}
  case 0xC0:case 0xC1:o=MR();mn=SH[o.ro];ops=[E(op&1?vsz:8),hx(u8())];break;
  case 0xC2:mn='ret';ops=[hx(u16())];break;case 0xC3:mn='ret';break;
  case 0xC4:case 0xC5:{if(!is64&&b[p]<0xC0){o=MR();mn=op===0xC4?'les':'lds';ops=[G(vsz),E(0)];break}
   let map=1,vl=0;if(op===0xC5){vl=(b[p]>>2)&1;p++}else{map=b[p]&0x1F;vl=(b[p+1]>>2)&1;p+=2}
   const o3=b[p++];if(map===1&&o3===0x77){mn=vl?'vzeroall':'vzeroupper';break}
   o=MR();mn={0x10:'vmovups',0x11:'vmovups',0x28:'vmovaps',0x29:'vmovaps',0x57:'vxorps',0x6F:'vmovdqu',0x7F:'vmovdqu',0xEF:'vpxor',0xD6:'vmovq',0x6E:'vmovd',0x7E:'vmovd'}[o3]||'vex.'+map+'.'+o3.toString(16);
   ops=[(vl?'ymm':'xmm')+o.reg,o.isReg?(vl?'ymm':'xmm')+o.rm:mem(o,0)];if(map===3||(map===1&&(o3>=0x70&&o3<=0x73||o3===0xC2||o3===0xC4||o3===0xC5||o3===0xC6)))ops.push(hx(u8()));break}
  case 0xC6:case 0xC7:o=MR();if(o.ro===7&&o.isReg){mn=op===0xC6?'xabort':'xbegin';if(op===0xC6)ops=[hx(u8())];else rel=s32();break}mn='mov';ops=op===0xC6?[E(8),hx(u8())]:[E(vsz),hx(iz())];break;
  case 0xC8:mn='enter';ops=[hx(u16()),hx(u8())];break;case 0xC9:mn='leave';break;
  case 0xCA:mn='retf';ops=[hx(u16())];break;case 0xCB:mn='retf';break;
  case 0xCC:mn='int3';break;case 0xCD:mn='int';ops=[hx(u8())];if(b[p-1]===0x2E)note='doğrudan sistem çağrısı (int 2Eh)';if(b[p-1]===0x2D)note='debugger tespiti (int 2Dh)';break;case 0xCE:if(is64)return bad();mn='into';break;case 0xCF:mn=W?'iretq':'iretd';break;
  case 0xD0:case 0xD1:case 0xD2:case 0xD3:o=MR();mn=SH[o.ro];ops=[E(op&1?vsz:8),op&2?'cl':'1'];break;
  case 0xD4:case 0xD5:if(is64)return bad();mn=op===0xD4?'aam':'aad';ops=[hx(u8())];break;
  case 0xD6:if(is64)return bad();mn='salc';break;case 0xD7:mn='xlatb';break;
  case 0xD8:case 0xD9:case 0xDA:case 0xDB:case 0xDC:case 0xDD:case 0xDE:case 0xDF:o=MR();mn='fpu.'+op.toString(16)+'/'+o.ro;ops=o.isReg?['st('+(o.rm&7)+')']:[mem(o,0)];break;
  case 0xE0:case 0xE1:case 0xE2:case 0xE3:mn=['loopne','loope','loop',is64?'jrcxz':'jecxz'][op-0xE0];rel=s8();break;
  case 0xE4:case 0xE5:mn='in';ops=[op&1?'eax':'al',hx(u8())];note='donanım portu okuma';break;
  case 0xE6:case 0xE7:mn='out';ops=[hx(u8()),op&1?'eax':'al'];break;
  case 0xEC:case 0xED:mn='in';ops=[op&1?'eax':'al','dx'];note='donanım portu okuma';break;case 0xEE:case 0xEF:mn='out';ops=['dx',op&1?'eax':'al'];break;
  case 0xE8:mn='call';rel=is64||!opsz?s32():(()=>{const v=u16();return v>32767?v-65536:v})();break;
  case 0xE9:mn='jmp';rel=is64||!opsz?s32():(()=>{const v=u16();return v>32767?v-65536:v})();break;
  case 0xEB:mn='jmp';rel=s8();break;
  case 0xF1:mn='int1';break;case 0xF4:mn='hlt';break;case 0xF5:mn='cmc';break;
  case 0xF8:mn='clc';break;case 0xF9:mn='stc';break;case 0xFA:mn='cli';break;case 0xFB:mn='sti';break;case 0xFC:mn='cld';break;case 0xFD:mn='std';break;
  case 0xF6:case 0xF7:{o=MR();mn=G3[o.ro];const z=op&1?vsz:8;ops=[E(z)];if(o.ro<2)ops.push(hx(op&1?iz():u8()));break}
  case 0xFE:o=MR();mn=o.ro===0?'inc':'dec';ops=[E(8)];break;
  case 0xFF:o=MR();{const r=o.ro;if(r===0||r===1){mn=r?'dec':'inc';ops=[E(vsz)]}else if(r===2||r===4){mn=r===2?'call':'jmp';ops=[E(is64?64:(opsz?16:32))]}else if(r===3||r===5){mn=r===3?'call far':'jmp far';ops=[E(0)]}else if(r===6){mn='push';ops=[E(ssz)]}else return bad()}break;
  default:
   if(op>=0x40&&op<=0x4F){if(is64)return bad();mn=op<0x48?'inc':'dec';ops=[reg(op&7,opsz?16:32)]}
   else if(op>=0x50&&op<=0x57){mn='push';ops=[reg((op&7)|RB,ssz)]}
   else if(op>=0x58&&op<=0x5F){mn='pop';ops=[reg((op&7)|RB,ssz)]}
   else if(op>=0x70&&op<=0x7F){mn='j'+CC[op&15];rel=s8()}
   else if(op>=0x91&&op<=0x97){mn='xchg';ops=[reg((op&7)|RB,vsz),reg(0,vsz)]}
   else if(op>=0xB0&&op<=0xB7){mn='mov';ops=[reg((op&7)|RB,8),hx(u8())]}
   else if(op>=0xB8&&op<=0xBF){mn='mov';let v,t;if(W){const lo=s32()>>>0,hi=s32()>>>0;v=hi*4294967296+lo;t=hi?'0x'+hi.toString(16)+lo.toString(16).padStart(8,'0'):hx(lo);mn='movabs'}else{v=opsz?u16():s32()>>>0;t=hx(v)}ops=[reg((op&7)|RB,vsz),t];o={imm:v}}
   else return bad();
 }
 if(p>L)return bad();
 const len=p-st;const r={len,mn,ops,note};
 if(lock)r.mn='lock '+r.mn;
 if(rel!==null){let t=va+len+rel;if(!is64)t=t>>>0;r.tgt=t;r.ops=[hx(t)]}
 if(o&&o.rip){r.mref=va+len+o.disp}else if(o&&o.abs&&o.parts&&!o.parts.length){r.mref=is64?o.disp:o.disp>>>0}else if(o&&o.moff!==undefined)r.mref=o.moff;
 return r;
 function bad(){return{len:1,mn:'db',ops:[hx(b[st])],bad:true}}
}
// sabit değerleri (imm) topla: push imm / mov reg, imm
function imms(ins){const out=[];for(const s of ins.ops){if(/^0x[0-9a-f]+$/.test(s))out.push(parseInt(s,16))}return out}
return{decode,imms,hx};
})();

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

// ---------- .NET (CLR) meta veri + IL kod çözücü ----------
const NET=(()=>{
const T={0:[2,'s','g','g','g'],1:['c:RS','s','s'],2:[4,'s','s','c:TDOR','t:4','t:6'],3:['t:4'],4:[2,'s','b'],5:['t:6'],6:[4,2,2,'s','b','t:8'],7:['t:8'],8:[2,2,'s'],9:['t:2','c:TDOR'],10:['c:MRP','s','b'],11:[2,'c:HC','b'],12:['c:HCA','c:CAT','b'],13:['c:HFM','b'],14:[2,'c:HDS','b'],15:[2,4,'t:2'],16:[4,'t:4'],17:['b'],18:['t:2','t:20'],19:['t:20'],20:[2,'s','c:TDOR'],21:['t:2','t:23'],22:['t:23'],23:[2,'s','b'],24:[2,'t:6','c:HS'],25:['t:2','c:MDOR','c:MDOR'],26:['s'],27:['b'],28:[2,'c:MF','s','t:26'],29:[4,'t:4'],30:[4,4],31:[4],32:[4,2,2,2,2,4,'b','s','s'],33:[4],34:[4,4,4],35:[2,2,2,2,4,'b','s','s','b'],36:[4,'t:35'],37:[4,4,4,'t:35'],38:[4,'s','b'],39:[4,4,'s','s','c:IMPL'],40:[4,4,'s','c:IMPL'],41:['t:2','t:2'],42:[2,2,'c:TOMD','s'],43:['c:MDOR','b'],44:['t:42','c:TDOR']};
const CI={RS:[2,[0,26,35,1]],TDOR:[2,[2,1,27]],HC:[2,[4,8,23]],HCA:[5,[6,4,1,2,8,9,10,0,14,23,20,17,26,27,32,35,38,39,40,42,44,43]],HFM:[1,[4,8]],HDS:[2,[2,6,32]],MRP:[3,[2,1,26,6,27]],HS:[1,[20,23]],MDOR:[1,[6,10]],MF:[1,[4,6]],IMPL:[2,[38,35,39]],CAT:[3,[-1,-1,6,10,-1]],TOMD:[1,[2,6]]};
// IL opcode tablosu: [ad, operand]
const OP1=[],OP2=[];
(()=>{const s=(c,n,t='')=>OP1[c]=[n,t];
 'nop break ldarg.0 ldarg.1 ldarg.2 ldarg.3 ldloc.0 ldloc.1 ldloc.2 ldloc.3 stloc.0 stloc.1 stloc.2 stloc.3'.split(' ').forEach((n,i)=>s(i,n));
 s(0x0E,'ldarg.s','u8');s(0x0F,'ldarga.s','u8');s(0x10,'starg.s','u8');s(0x11,'ldloc.s','u8');s(0x12,'ldloca.s','u8');s(0x13,'stloc.s','u8');s(0x14,'ldnull');s(0x15,'ldc.i4.m1');
 for(let i=0;i<=8;i++)s(0x16+i,'ldc.i4.'+i);s(0x1F,'ldc.i4.s','i8');s(0x20,'ldc.i4','i32');s(0x21,'ldc.i8','i64');s(0x22,'ldc.r4','r4');s(0x23,'ldc.r8','r8');s(0x25,'dup');s(0x26,'pop');s(0x27,'jmp','tok');s(0x28,'call','tok');s(0x29,'calli','tok');s(0x2A,'ret');
 const br='br brfalse brtrue beq bge bgt ble blt bne.un bge.un bgt.un ble.un blt.un'.split(' ');br.forEach((n,i)=>{s(0x2B+i,n+'.s','br8');s(0x38+i,n,'br32')});
 s(0x45,'switch','sw');'ldind.i1 ldind.u1 ldind.i2 ldind.u2 ldind.i4 ldind.u4 ldind.i8 ldind.i ldind.r4 ldind.r8 ldind.ref stind.ref stind.i1 stind.i2 stind.i4 stind.i8 stind.r4 stind.r8 add sub mul div div.un rem rem.un and or xor shl shr shr.un neg not conv.i1 conv.i2 conv.i4 conv.i8 conv.r4 conv.r8 conv.u4 conv.u8'.split(' ').forEach((n,i)=>s(0x46+i,n));
 s(0x6F,'callvirt','tok');s(0x70,'cpobj','tok');s(0x71,'ldobj','tok');s(0x72,'ldstr','tok');s(0x73,'newobj','tok');s(0x74,'castclass','tok');s(0x75,'isinst','tok');s(0x76,'conv.r.un');s(0x79,'unbox','tok');s(0x7A,'throw');
 s(0x7B,'ldfld','tok');s(0x7C,'ldflda','tok');s(0x7D,'stfld','tok');s(0x7E,'ldsfld','tok');s(0x7F,'ldsflda','tok');s(0x80,'stsfld','tok');s(0x81,'stobj','tok');
 'conv.ovf.i1.un conv.ovf.i2.un conv.ovf.i4.un conv.ovf.i8.un conv.ovf.u1.un conv.ovf.u2.un conv.ovf.u4.un conv.ovf.u8.un conv.ovf.i.un conv.ovf.u.un'.split(' ').forEach((n,i)=>s(0x82+i,n));
 s(0x8C,'box','tok');s(0x8D,'newarr','tok');s(0x8E,'ldlen');s(0x8F,'ldelema','tok');'ldelem.i1 ldelem.u1 ldelem.i2 ldelem.u2 ldelem.i4 ldelem.u4 ldelem.i8 ldelem.i ldelem.r4 ldelem.r8 ldelem.ref stelem.i stelem.i1 stelem.i2 stelem.i4 stelem.i8 stelem.r4 stelem.r8 stelem.ref'.split(' ').forEach((n,i)=>s(0x90+i,n));
 s(0xA3,'ldelem','tok');s(0xA4,'stelem','tok');s(0xA5,'unbox.any','tok');'conv.ovf.i1 conv.ovf.u1 conv.ovf.i2 conv.ovf.u2 conv.ovf.i4 conv.ovf.u4 conv.ovf.i8 conv.ovf.u8'.split(' ').forEach((n,i)=>s(0xB3+i,n));
 s(0xC2,'refanyval','tok');s(0xC3,'ckfinite');s(0xC6,'mkrefany','tok');s(0xD0,'ldtoken','tok');'conv.u2 conv.u1 conv.i conv.ovf.i conv.ovf.u add.ovf add.ovf.un mul.ovf mul.ovf.un sub.ovf sub.ovf.un endfinally'.split(' ').forEach((n,i)=>s(0xD1+i,n));
 s(0xDD,'leave','br32');s(0xDE,'leave.s','br8');s(0xDF,'stind.i');s(0xE0,'conv.u');
 const t=(c,n,o='')=>OP2[c]=[n,o];t(0,'arglist');t(1,'ceq');t(2,'cgt');t(3,'cgt.un');t(4,'clt');t(5,'clt.un');t(6,'ldftn','tok');t(7,'ldvirtftn','tok');t(9,'ldarg','u16');t(10,'ldarga','u16');t(11,'starg','u16');t(12,'ldloc','u16');t(13,'ldloca','u16');t(14,'stloc','u16');t(15,'localloc');t(17,'endfilter');t(18,'unaligned.','u8');t(19,'volatile.');t(20,'tail.');t(21,'initobj','tok');t(22,'constrained.','tok');t(23,'cpblk');t(24,'initblk');t(25,'no.','u8');t(26,'rethrow');t(28,'sizeof','tok');t(29,'refanytype');t(30,'readonly.')})();

function parse(b,pe){
 const {u16,u32,cstr}=FMT.rd(b);const r2o=pe.r2o;const clr=r2o(pe.dotnetDir.rva);if(clr<0)return null;
 const md=r2o(u32(clr+8)),flags=u32(clr+16),entryTok=u32(clr+20),resRVA=u32(clr+24),resSize=u32(clr+28);
 if(md<0||u32(md)!==0x424A5342)return{err:'meta veri bulunamadı'};
 const vl=u32(md+12);const version=cstr(md+16,vl);let p=md+16+vl;const ns=u16(p+2);p+=4;const St={};
 for(let i=0;i<ns&&i<16;i++){const off=u32(p),size=u32(p+4);const name=cstr(p+8,32);St[name]={off:md+off,size};p+=8+((name.length+4)&~3)}
 const tb=St['#~']||St['#-'];if(!tb)return{version,err:'tablo akışı yok'};
 const hs=b[tb.off+6];const vlo=u32(tb.off+8),vhi=u32(tb.off+12);const rows=new Array(64).fill(0);p=tb.off+24;
 for(let i=0;i<64;i++){const bit=i<32?(vlo>>>i)&1:(vhi>>>(i-32))&1;if(bit){rows[i]=u32(p);p+=4}}
 if(hs&0x40)p+=4;
 const sI=hs&1?4:2,gI=hs&2?4:2,bI=hs&4?4:2;const tI=n=>rows[n]<65536?2:4;
 const cI=k=>{const [bits,ts]=CI[k];let m=0;for(const t of ts)if(t>=0)m=Math.max(m,rows[t]);return m<(1<<(16-bits))?2:4};
 const colSize=c=>typeof c==='number'?c:c==='s'?sI:c==='g'?gI:c==='b'?bI:c[0]==='t'?tI(+c.slice(2)):cI(c.slice(2));
 const tOff={},rSz={};for(let i=0;i<64;i++){if(!rows[i])continue;if(!T[i]){break}rSz[i]=T[i].reduce((a,c)=>a+colSize(c),0);tOff[i]=p;p+=rSz[i]*rows[i]}
 const rd=(sz,o)=>sz===2?u16(o):u32(o);
 const row=(t,i)=>{if(!tOff[t]||i<1||i>rows[t])return null;let o=tOff[t]+(i-1)*rSz[t];return T[t].map(c=>{const z=colSize(c);const v=rd(z,o);o+=z;return v})};
 const SH=St['#Strings'],US=St['#US'],BL=St['#Blob'];const td=new TextDecoder('utf-8');
 const str=i=>{if(!SH)return'';const o=SH.off+i;let e=o;while(e<b.length&&b[e]&&e-o<1024)e++;return td.decode(b.subarray(o,e))};
 const cu=o=>{const c=b[o];if(!(c&0x80))return[c,o+1];if((c&0xC0)===0x80)return[((c&0x3F)<<8)|b[o+1],o+2];return[((c&0x1F)<<24)|(b[o+1]<<16)|(b[o+2]<<8)|b[o+3],o+4]};
 const us=i=>{if(!US)return'';let [n,o]=cu(US.off+i);n=Math.max(0,n-1);let s='';for(let k=0;k+1<n&&k<20000;k+=2)s+=String.fromCharCode(b[o+k]|(b[o+k+1]<<8));return s};
 const blob=i=>{if(!BL)return null;const [n,o]=cu(BL.off+i);return b.subarray(o,o+n)};
 const dec=(k,v)=>{const [bits,ts]=CI[k];return[ts[v&((1<<bits)-1)],v>>>bits]};
 // tip adları
 const typeRefName=i=>{const r=row(1,i);if(!r)return'?';const [st,si]=dec('RS',r[0]);const n=(r[2]?str(r[2])+'.':'')+str(r[1]);if(st===1&&si)return typeRefName(si)+'/'+str(r[1]);return n};
 const typeDefName=i=>{const r=row(2,i);if(!r)return'?';return(r[2]?str(r[2])+'.':'')+str(r[1])};
 const typeSpecName=i=>{const r=row(27,i);if(!r)return'TypeSpec';const s=blob(r[0]);if(s&&s[0]===0x15&&(s[1]===0x12||s[1]===0x11)){const [v]=cu(s.byteOffset-b.byteOffset+2);const [t,ix]=[[2,1,27][v&3],v>>2];return(t===2?typeDefName(ix):t===1?typeRefName(ix):'?')+'<…>'}if(s&&s[0]===0x1D)return'dizi[]';return'TypeSpec'};
 const tdor=(k,v)=>{const [t,i]=dec(k,v);return t===2?typeDefName(i):t===1?typeRefName(i):t===27?typeSpecName(i):'?'};
 // metot -> tip
 const mType=new Array(rows[6]+2).fill(0),fType=new Array(rows[4]+2).fill(0);
 for(let i=1;i<=rows[2];i++){const r=row(2,i),n=row(2,i+1);const ms=r[5],me=n?n[5]:rows[6]+1,fs=r[4],fe=n?n[4]:rows[4]+1;for(let m=ms;m<me&&m<=rows[6];m++)mType[m]=i;for(let f=fs;f<fe&&f<=rows[4];f++)fType[f]=i}
 const methodName=i=>{const r=row(6,i);return r?typeDefName(mType[i])+'::'+str(r[3]):'?'};
 const fieldName=i=>{const r=row(4,i);return r?typeDefName(fType[i])+'::'+str(r[1]):'?'};
 const memberRefName=i=>{const r=row(10,i);if(!r)return'?';const [t,ix]=dec('MRP',r[0]);const par=t===1?typeRefName(ix):t===2?typeDefName(ix):t===27?typeSpecName(ix):t===6?methodName(ix):t===26?str(row(26,ix)?.[0]||0):'?';return par+'::'+str(r[1])};
 const tok=k=>{const t=k>>>24,i=k&0xFFFFFF;switch(t){case 6:return methodName(i);case 10:return memberRefName(i);case 0x2B:{const r=row(43,i);if(!r)return'?';const [mt,mi]=dec('MDOR',r[0]);return(mt===6?methodName(mi):memberRefName(mi))+'<…>'}case 1:return typeRefName(i);case 2:return typeDefName(i);case 0x1B:return typeSpecName(i);case 4:return fieldName(i);case 0x70:return us(i);case 0x11:return'imza#'+i;default:return'0x'+k.toString(16)}};
 // P/Invoke (yerel API çağrıları)
 const pinvoke=[];for(let i=1;i<=rows[28];i++){const r=row(28,i);const [t,ix]=dec('MF',r[1]);const mod=row(26,r[3]);pinvoke.push({dll:mod?str(mod[0]):'?',fn:str(r[2]),method:t===6?methodName(ix):'?',mi:t===6?ix:0})}
 const asmRefs=[];for(let i=1;i<=rows[35];i++){const r=row(35,i);asmRefs.push(str(r[6])+' '+r[0]+'.'+r[1]+'.'+r[2]+'.'+r[3])}
 const asm=row(32,1);const asmName=asm?str(asm[7])+' '+asm[1]+'.'+asm[2]+'.'+asm[3]+'.'+asm[4]:'';
 // gömülü kaynaklar
 const resources=[];const rbase=resRVA?r2o(resRVA):-1;for(let i=1;i<=rows[40];i++){const r=row(40,i);const name=str(r[2]);const [it]=dec('IMPL',r[3]);if(r[3]===0&&rbase>=0){const o=rbase+r[0];const n=u32(o);if(o+4+n<=b.length)resources.push({name,off:o+4,size:n})}else resources.push({name,size:0,ext:true})}
 const memberRefs=[];for(let i=1;i<=Math.min(rows[10],60000);i++)memberRefs.push(memberRefName(i));
 const types=[];for(let i=1;i<=rows[2];i++)types.push(typeDefName(i));
 // metot gövdeleri + IL
 const methods=[];
 for(let i=1;i<=Math.min(rows[6],60000);i++){const r=row(6,i);const m={i,type:typeDefName(mType[i]),name:str(r[3]),rva:r[0],flags:r[2],il:[],pinv:!!(r[2]&0x2000)};methods.push(m);
  if(!r[0])continue;const o=r2o(r[0]);if(o<0)continue;let cs,code;const h=b[o];if((h&3)===2){cs=h>>2;code=o+1}else if((h&3)===3){cs=u32(o+4);code=o+((u16(o)>>12)*4)}else continue;
  m.size=cs;m.off=code;if(cs>200000)continue;let q=code;const end=code+cs;
  while(q<end&&m.il.length<20000){const at=q-code;let c=b[q++],d;if(c===0xFE){c=b[q++];d=OP2[c]}else d=OP1[c];if(!d){m.il.push({o:at,op:'??',a:'0x'+c.toString(16)});break}
   const [nm,ot]=d;let a='',tk=0,kind='';
   switch(ot){case'u8':a=String(b[q++]);break;case'i8':{const v=b[q++];a=String(v>127?v-256:v);break}case'u16':a=String(u16(q));q+=2;break;case'i32':a=String(u32(q)|0);q+=4;break;case'i64':q+=8;a='(i64)';break;case'r4':a=String(new DataView(b.buffer,b.byteOffset+q,4).getFloat32(0,true));q+=4;break;case'r8':a=String(new DataView(b.buffer,b.byteOffset+q,8).getFloat64(0,true));q+=8;break;
    case'br8':{const v=b[q++];a='IL_'+(q-code+(v>127?v-256:v)).toString(16).padStart(4,'0');break}case'br32':{const v=u32(q)|0;q+=4;a='IL_'+(q-code+v).toString(16).padStart(4,'0');break}
    case'sw':{const n=u32(q);q+=4+n*4;a='('+n+' hedef)';break}
    case'tok':{tk=u32(q);q+=4;a=tok(tk);const tt=tk>>>24;kind=nm==='ldstr'?'str':(tt===6||tt===10||tt===0x2B)&&/call|newobj|ldftn|jmp/.test(nm)?'call':(/fld/.test(nm)?'field':'type');break}}
   m.il.push({o:at,op:nm,a,kind})}}
 const ep=entryTok?tok(entryTok):'';
 const userStrings=[];if(US){let o=US.off+1;const e=US.off+US.size;while(o<e&&userStrings.length<50000){const [n,p2]=cu(o);if(n<=0){o=p2;continue}const s=us(o-US.off);if(s.length>=2)userStrings.push({s,off:o});o=p2+n}}
 return{version,flags,entry:ep,asmName,asmRefs,types,methods,memberRefs,pinvoke,resources,userStrings,rows:{types:rows[2],methods:rows[6],memberRefs:rows[10]},
  vb:asmRefs.some(a=>/Microsoft\.VisualBasic/.test(a)),fs:asmRefs.some(a=>/FSharp\.Core/.test(a)),il2:flags&1?'IL only':'karma (yerel kod içerir)'};
}
return{parse};
})();

// ---------- tespit kuralları, MITRE ATT&CK eşlemesi ----------
const RULESET=(()=>{
const TAC=[['exec','Yürütme','TA0002'],['persist','Kalıcılık','TA0003'],['priv','Yetki yükseltme','TA0004'],['evasion','Savunma atlatma','TA0005'],['cred','Kimlik bilgisi erişimi','TA0006'],['disc','Keşif','TA0007'],['coll','Toplama','TA0009'],['c2','Komuta ve kontrol','TA0011'],['exfil','Sızdırma','TA0010'],['impact','Etki','TA0040']];
const MT={'T1555.003':['Credentials from Web Browsers','cred'],'T1539':['Steal Web Session Cookie','cred'],'T1555':['Credentials from Password Stores','cred'],'T1552.001':['Credentials In Files','cred'],'T1528':['Steal Application Access Token','cred'],'T1003.001':['OS Credential Dumping: LSASS Memory','cred'],'T1056.001':['Input Capture: Keylogging','coll'],'T1113':['Screen Capture','coll'],'T1115':['Clipboard Data','coll'],'T1125':['Video Capture','coll'],'T1123':['Audio Capture','coll'],'T1005':['Data from Local System','coll'],'T1560':['Archive Collected Data','coll'],
 'T1567':['Exfiltration Over Web Service','exfil'],'T1048':['Exfiltration Over Alternative Protocol','exfil'],'T1041':['Exfiltration Over C2 Channel','exfil'],'T1071.001':['Application Layer Protocol: Web','c2'],'T1071':['Application Layer Protocol','c2'],'T1105':['Ingress Tool Transfer','c2'],'T1090.003':['Proxy: Multi-hop Proxy (Tor)','c2'],'T1572':['Protocol Tunneling','c2'],'T1219':['Remote Access Software','c2'],'T1102':['Web Service','c2'],
 'T1059':['Command and Scripting Interpreter','exec'],'T1059.001':['PowerShell','exec'],'T1059.003':['Windows Command Shell','exec'],'T1059.005':['Visual Basic','exec'],'T1059.007':['JavaScript','exec'],'T1059.006':['Python','exec'],'T1059.004':['Unix Shell','exec'],'T1204.002':['User Execution: Malicious File','exec'],'T1218':['System Binary Proxy Execution','evasion'],'T1106':['Native API','exec'],'T1047':['Windows Management Instrumentation','exec'],
 'T1547.001':['Registry Run Keys / Startup Folder','persist'],'T1053.005':['Scheduled Task','persist'],'T1543.003':['Windows Service','persist'],'T1546.003':['WMI Event Subscription','persist'],'T1547.004':['Winlogon Helper DLL','persist'],'T1546.012':['Image File Execution Options Injection','persist'],'T1053.003':['Cron','persist'],'T1543.002':['Systemd Service','persist'],'T1546.004':['Unix Shell Configuration Modification','persist'],'T1543.001':['Launch Agent','persist'],
 'T1055':['Process Injection','evasion'],'T1055.012':['Process Hollowing','evasion'],'T1055.004':['Asynchronous Procedure Call','evasion'],'T1027':['Obfuscated Files or Information','evasion'],'T1027.007':['Dynamic API Resolution','evasion'],'T1564.003':['Hidden Window','evasion'],'T1027.002':['Software Packing','evasion'],'T1027.009':['Embedded Payloads','evasion'],'T1140':['Deobfuscate/Decode Files or Information','evasion'],'T1620':['Reflective Code Loading','evasion'],'T1497':['Virtualization/Sandbox Evasion','evasion'],'T1497.003':['Time Based Evasion','evasion'],'T1622':['Debugger Evasion','evasion'],'T1562.001':['Impair Defenses: Disable or Modify Tools','evasion'],'T1562.004':['Disable or Modify System Firewall','evasion'],'T1070.004':['Indicator Removal: File Deletion','evasion'],'T1564.001':['Hidden Files and Directories','evasion'],'T1112':['Modify Registry','evasion'],'T1036':['Masquerading','evasion'],
 'T1548.002':['Bypass User Account Control','priv'],'T1134':['Access Token Manipulation','priv'],
 'T1490':['Inhibit System Recovery','impact'],'T1486':['Data Encrypted for Impact','impact'],'T1496':['Resource Hijacking','impact'],'T1529':['System Shutdown/Reboot','impact'],'T1489':['Service Stop','impact'],'T1091':['Replication Through Removable Media','exec'],'T1021.002':['SMB/Windows Admin Shares','exec'],'T1534':['Internal Spearphishing','exec'],'T1498':['Network Denial of Service','impact'],'T1499':['Endpoint Denial of Service','impact'],'T1014':['Rootkit','evasion'],'T1574.006':['Dynamic Linker Hijacking','persist'],'T1561':['Disk Wipe','impact'],'T1485':['Data Destruction','impact'],'T1176':['Browser Extensions','persist'],'T1185':['Browser Session Hijacking','coll'],'T1217':['Browser Information Discovery','disc'],'T1135':['Network Share Discovery','disc'],'T1110':['Brute Force','cred'],'T1046':['Network Service Discovery','disc'],'T1548':['Abuse Elevation Control Mechanism','priv'],
 'T1082':['System Information Discovery','disc'],'T1057':['Process Discovery','disc'],'T1016':['System Network Configuration Discovery','disc'],'T1614':['System Location Discovery','disc'],'T1033':['System Owner/User Discovery','disc'],'T1083':['File and Directory Discovery','disc'],'T1012':['Query Registry','disc'],'T1518.001':['Security Software Discovery','disc'],'T1418':['Software Discovery (Mobile)','disc'],'T1426':['System Information Discovery (Mobile)','disc'],
 'T1636.004':['Protected User Data: SMS Messages','coll'],'T1636.003':['Protected User Data: Contact List','coll'],'T1636.002':['Protected User Data: Call Log','coll'],'T1430':['Location Tracking','coll'],'T1407':['Download New Code at Runtime','evasion'],'T1453':['Abuse Accessibility Features','coll'],'T1513':['Screen Capture (Mobile)','coll'],'T1429':['Audio Capture (Mobile)','coll'],'T1512':['Video Capture (Mobile)','coll'],'T1414':['Clipboard Data (Mobile)','coll'],'T1628.001':['Suppress Application Icon','evasion'],'T1517':['Access Notifications','coll'],'T1582':['SMS Control','impact'],'T1417.002':['GUI Input Capture','coll'],'T1624.001':['Broadcast Receivers','persist']};
const CATS={
 steal:['Bilgi hırsızlığı','Şifre, çerez, cüzdan veya oturum dosyalarını hedefliyor.'],
 exfil:['Veriyi dışarı yollama','Topladığını Discord, Telegram veya bir sunucuya gönderiyor.'],
 key:['Tuş kaydı','Klavyede basılan tuşları dinliyor.'],
 screen:['Ekran görüntüsü','Ekranın görüntüsünü alıyor.'],
 clip:['Pano izleme','Kopyalanan metni okuyor ya da değiştiriyor.'],
 inject:['Başka programa sızma','Başka programların belleğine kod yazıp orada çalıştırıyor.'],
 persist:['Kalıcılık','Bilgisayar her açıldığında kendini yeniden başlatıyor.'],
 net:['İnternet / sunucu bağlantısı','İnternete bağlanıyor, dosya veya komut indiriyor.'],
 exec:['Komut çalıştırma','Başka program veya gizli komut çalıştırıyor.'],
 anti:['Analizden kaçma','Sanal makine, debugger veya analiz araçlarını kontrol ediyor.'],
 av:['Güvenliği kapatma','Antivirüs, AMSI veya güvenlik duvarını kapatmaya çalışıyor.'],
 priv:['Yetki yükseltme','Yönetici yetkisi almaya çalışıyor.'],
 ransom:['Fidye / yok etme','Dosya şifreleme, yedek silme veya sistemi bozma izleri.'],
 miner:['Kripto madencilik','Bilgisayarın gücünü gizlice kripto kazmak için kullanıyor.'],
 rat:['Uzaktan kontrol','Uzaktan komut alıp cihazı yönetiyor (kamera, mikrofon, ekran).'],
 recon:['Bilgi toplama','Bilgisayar adı, IP, kullanıcı, çalışan programlar gibi bilgileri topluyor.'],
 obf:['Gizleme / paketleme','Kodunu gizliyor, şifreliyor, paketliyor veya bellekte açıyor.'],
 crypto:['Şifreleme','Şifreleme fonksiyonları kullanıyor.'],
 file:['Dosya işlemleri','Dosya arıyor, siliyor, gizliyor.'],
 worm:['Yayılma (solucan)','Kendini USB belleklere, ağ paylaşımlarına veya e-postayla başka bilgisayarlara kopyalıyor.'],
 ddos:['DDoS / botnet','Başka sistemlere saldırı trafiği göndermek için komut bekliyor.'],
 rootkit:['Rootkit / gizlenme','Sürücü yükleyip veya sistem fonksiyonlarını kancalayıp kendini gizliyor.'],
 wiper:['Veri yok etme (wiper)','Diskteki verileri veya önyükleme kaydını geri dönülmez şekilde siliyor.'],
 adware:['Reklam / tarayıcı ele geçirme','Tarayıcı ayarlarını değiştiriyor, eklenti kuruyor veya reklam tıklatıyor.'],
 debug:['Hata ayıklama / donanım breakpoint’i','Başka bir programı debugger gibi kontrol ediyor veya işlemcinin debug yazmaçlarıyla (Dr0–Dr7) breakpoint kuruyor. Debugger’lar, tersine mühendislik ve hile araçları kullanır; bazı zararlılar da hook için kullanır.'],
 bank:['Bankacılık truvası','Banka sitelerine/uygulamalarına sahte form ekleyip giriş bilgilerini çalıyor.']};
const RULES=[];const R=(c,w,t,re,m,h,st,o)=>RULES.push(Object.assign({id:'r'+RULES.length,c,w,t,re,m,h,st},o||{}));
// --- bilgi hırsızlığı
R('steal',15,'Chrome/Edge şifre veritabanı',/\bLogin Data\b|Login Data For Account/,'T1555.003','Tarayıcının kayıtlı şifrelerini tutan "Login Data" SQLite dosyasına erişiyor; genelde dosyayı kopyalayıp içindeki şifreleri okur.','Tarayıcı şifreleri');
R('steal',15,'Tarayıcı veritabanından şifre/çerez/kart sorgusu',/password_value|username_value|FROM\s+logins|encrypted_value|FROM\s+cookies|card_number_encrypted|FROM\s+credit_cards/i,'T1555.003','SQL sorgusuyla tarayıcı veritabanından kullanıcı adı, şifre, çerez veya kart bilgisi çekiyor.','Tarayıcı şifreleri ve çerezleri');
R('steal',10,'Tarayıcı şifre çözme anahtarı (Local State)',/["'\\\/]Local State["'\\\/]|\bencrypted_key\b|app_bound_encrypted_key/,'T1555.003','"Local State" dosyasındaki encrypted_key alanını okuyor; bu anahtarla Chrome şifrelerinin şifresi çözülür.','Tarayıcı şifre anahtarı');
R('steal',8,'Kayıtlı kart ve form bilgileri (Web Data)',/\bWeb Data\b/,'T1555.003','Tarayıcının otomatik doldurma ve kayıtlı kart veritabanına erişiyor.','Kayıtlı kartlar ve form bilgileri');
R('steal',8,'Tarayıcı çerezleri',/Network\\+Cookies|cookies\.sqlite|\\Cookies\b|\bCookies\.txt/i,'T1539','Oturum çerezlerini alıyor; bu çerezlerle şifre bilmeden hesaba girilebilir.','Tarayıcı çerezleri (oturum çalma)');
R('steal',8,'Tarayıcı profil klasörleri',/Google\\+Chrome\\+User Data|Microsoft\\+Edge\\+User Data|BraveSoftware|Opera Software|YandexBrowser|Vivaldi\\+User Data|Chromium\\+User Data|User Data\\+Default|Google\/Chrome\/Default|\.config\/google-chrome/i,'T1555.003','Tarayıcı profil klasörlerinin yolunu oluşturuyor; buradan şifre, çerez, geçmiş dosyaları alınır.','Tarayıcı verileri',{not:/\\History\b|\\Bookmarks\b|\\Favicons\b/i});
R('steal',15,'Firefox şifre dosyaları',/logins\.json|key[34]\.db|signons\.sqlite|Firefox\\+Profiles|\.mozilla\/firefox/i,'T1555.003','Firefox profilindeki logins.json ve key4.db dosyalarını hedefliyor (şifreler + anahtar).','Firefox şifreleri');
R('steal',15,'Kripto cüzdan dosyaları',/wallet\.dat|\bExodus\b|Electrum|Atomic Wallet|\bArmory\b|Coinomi|Guarda|\bJaxx\b|Ethereum\\+keystore|Bitcoin\\+wallets|Monero\\+wallets|Ledger Live|exodus\.wallet/i,'T1005','Masaüstü kripto cüzdanlarının dosyalarını kopyalıyor.','Kripto cüzdanları');
R('steal',15,'Tarayıcı cüzdan eklentileri (MetaMask vb.)',/nkbihfbeogaeaoehlefnkodbefgpgknn|bfnaelmomeimhlpmgjnjophhpkkoljpa|ibnejdfjmmkpcnlpebklmnkoeoihofec|fhbohimaelbohpjbbldcngcnapndodjp|hnfanknocfeofbddgcijnmhnfnkdnaad|MetaMask|TronLink|Coinbase Wallet|Local Extension Settings/i,'T1005','Tarayıcı cüzdan eklentilerinin (MetaMask vb.) yerel depolama klasörünü kopyalıyor.','Tarayıcı cüzdan eklentileri');
R('steal',15,"Discord hesap token'ı",/discord(canary|ptb)?\\+Local Storage|Local Storage\\+leveldb|discord(app)?\.com\/api\/v\d+\/users\/@me|dQw4w9WgXcQ|discord_token|token[^\n]{0,20}discord|discord[^\n]{0,20}token|\[\\w-\]\{24\}\\\.\[\\w-\]\{6\}/i,'T1528','Discord\'un leveldb klasöründen oturum token\'ını arıyor; token ile şifresiz hesaba girilir.','Discord hesabı (token)');
R('steal',12,'Telegram oturum klasörü (tdata)',/Telegram Desktop[^\n]{0,24}tdata|tdata[^\n]{0,24}(key_datas|D877F783D5D3EF8C)|\bkey_datas\b|D877F783D5D3EF8C/i,'T1528','Telegram Desktop\'ın tdata klasörünü kopyalıyor; bu klasörle hesap başka bilgisayarda açılır.','Telegram oturumu');
R('steal',10,'Steam hesap dosyaları',/loginusers\.vdf|\bssfn|Steam\\+config|config\.vdf/i,'T1528','Steam oturum dosyalarını (ssfn, config.vdf) alıyor.','Steam hesabı');
R('steal',12,'Roblox çerezi',/\.ROBLOSECURITY/,'T1539','Roblox oturum çerezini (.ROBLOSECURITY) arıyor.','Roblox hesabı');
R('steal',6,'Oyun hesap dosyaları',/launcher_profiles\.json|launcher_accounts\.json|lunarclient|\.minecraft\\|essential\\+microsoft_accounts|EpicGamesLauncher|Riot Games\\|Battle\.net\\|Growtopia/i,'T1528','Oyun başlatıcılarının hesap dosyalarını hedefliyor.','Oyun hesapları');
R('steal',10,'FTP / sunucu şifreleri',/recentservers\.xml|sitemanager\.xml|FileZilla[\\\/]+|WinSCP[^\n]{0,30}(Sessions|\.ini)|\.ssh[\\\/]+id_(rsa|ed25519|ecdsa|dsa)\b/i,'T1552.001','FTP/SSH programlarının kayıtlı sunucu şifrelerini veya SSH anahtarlarını okuyor.','FTP / sunucu şifreleri');
R('steal',8,'E-posta programı hesapları',/Thunderbird\\+Profiles|Foxmail|Outlook\\+Profiles/i,'T1555','E-posta programlarının kayıtlı hesaplarını okuyor.','E-posta hesapları');
R('steal',8,'VPN hesapları',/NordVPN|ProtonVPN|OpenVPN\\+config|\.ovpn\b/i,'T1552.001','VPN programlarının yapılandırma ve hesap dosyalarını alıyor.','VPN hesapları');
R('steal',10,'Wi-Fi şifreleri',/wlan\s+show\s+profile[^\n]*key\s*=\s*clear|netsh\s+wlan\s+export|\bkey=clear\b/i,'T1555','"netsh wlan show profile key=clear" ile kayıtlı Wi-Fi şifrelerini düz metin alıyor.','Wi-Fi şifreleri');
R('steal',8,'Cüzdan kelimeleri (seed) arama',/seed ?phrase|recovery phrase|secret recovery phrase|wallet\.dat|\bseed\.txt\b|mnemonic[^\n]{0,30}(wallet|seed|bip39|12 words|24 words)|\bbip39\b/i,'T1552.001','Dosyalarda cüzdan kurtarma kelimeleri veya özel anahtar arıyor.','Cüzdan kelimeleri / özel anahtarlar');
R('steal',6,'Kişisel dosyaları toplama',/(Desktop|Documents|Downloads)\\+\*\.(txt|docx?|pdf|png|jpg)|\*\.(kdbx|rdp|pem)\b/i,'T1005','Masaüstü/Belgeler klasöründe belirli uzantılı dosyaları topluyor.','Kişisel dosyalar');
R('steal',10,'Şifre yöneticisi verileri',/\.kdbx\b|KeePass\.config\.xml|Bitwarden[\\\/]+data\.json|1Password[\\\/][^\n]{0,40}\.sqlite|\.opvault\b|\.1pux\b|Authy Desktop[\\\/]|WinAuth[\\\/]|nkbihfbeogaeaoehlefnkodbefgpgknn|nngceckbapebfimnlniiiahkandclblb/i,'T1555','Şifre yöneticisi veritabanlarını veya 2FA uygulamalarının dosyalarını hedefliyor.','Şifre yöneticisi verileri');
R('steal',12,'LSASS bellek dökümü',/lsass(\.exe)?[^\n]{0,60}(dump|minidump)|comsvcs(\.dll)?[^\n]{0,30}MiniDump|sekurlsa|mimikatz/i,'T1003.001','Windows oturum şifrelerini tutan lsass.exe belleğini döküyor.','Windows oturum şifreleri (LSASS)');
R('steal',12,'SMS okuma izni (Android)',/android\.permission\.(READ|RECEIVE)_SMS/,'T1636.004','SMS okuma izni istiyor; banka doğrulama kodlarını okuyabilir.','SMS mesajları (doğrulama kodları)');
R('steal',8,'Rehber okuma izni (Android)',/android\.permission\.READ_CONTACTS/,'T1636.003','Rehberdeki kişileri okuma izni istiyor.','Telefon rehberi');
R('steal',8,'Arama kaydı izni (Android)',/android\.permission\.READ_CALL_LOG/,'T1636.002','Arama geçmişini okuma izni istiyor.','Arama kayıtları');
R('steal',5,'Konum izni (Android)',/android\.permission\.ACCESS_(FINE|BACKGROUND)_LOCATION/,'T1430','Konumunu takip etme izni istiyor.','Konum');
R('steal',10,'Bildirim okuma (Android)',/BIND_NOTIFICATION_LISTENER_SERVICE/,'T1517','Tüm bildirimleri okuyabiliyor (2FA kodları dahil).','Bildirimler (2FA kodları)');
// --- dışarı yollama
R('exfil',20,'Discord webhook (veri buraya gidiyor)',/discord(app)?\.com\/api\/webhooks\//i,'T1567','Toplanan veriyi Discord webhook adresine HTTP POST ile gönderiyor. Webhook sahibi her şeyi Discord kanalında görür.');
R('exfil',20,'Telegram bot (veri buraya gidiyor)',/api\.telegram\.org\/bot|\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/,'T1567','Telegram Bot API (sendMessage/sendDocument) ile veriyi saldırganın Telegram sohbetine yolluyor.');
R('exfil',12,'Dosya/metin yükleme servisi',/pastebin\.com|hastebin\.com|transfer\.sh|anonfiles\.com|gofile\.io|\bfile\.io\b|catbox\.moe|webhook\.site|requestbin\.|pipedream\.net|\b0x0\.st\b|tmpfiles\.org|bashupload\.com/i,'T1567','Veriyi herkese açık dosya paylaşım servisine yüklüyor veya oradan komut çekiyor.');
R('exfil',10,'Tünel servisi (ngrok vb.)',/ngrok\.io|ngrok-free|trycloudflare|serveo\.net|localtunnel|portmap\.io|playit\.gg/i,'T1572','Tünel servisiyle kendi bilgisayarındaki sunucuya bağlantı açıyor (gizli kontrol paneli).');
R('exfil',4,'E-posta ile veri gönderme',/smtp\.(gmail|yandex|mail|outlook)\.|SmtpClient|smtplib\.SMTP(_SSL)?\(|MAIL FROM:/i,'T1048','SMTP ile e-posta gönderiyor. Normal programlar da e-posta yollar; çalınan veriyle birlikteyse veri kaçırma yoludur.');
R('exfil',4,'Dosya yükleme isteği (form-data)',/multipart\/form-data|form-data; name=|CURLOPT_MIMEPOST|curl_mime_filedata|CURLOPT_HTTPPOST|curl_formadd/i,'T1567','HTTP form-data ile dosya yüklüyor (çalınan zip genelde böyle gider).');
R('exfil',2,'Toplananı zip yapma',/ZipFile|Compress-Archive|make_archive|ZipArchive|zipfile\.ZipFile/i,'T1560','Dosyaları zip arşivinde birleştiriyor (çalınan verilerle birlikteyse göndermeden önce paketleme).');
R('exfil',10,'Gizli SMS gönderme izni (Android)',/android\.permission\.SEND_SMS/,'T1582','Kullanıcıya sormadan SMS gönderme izni istiyor (ücretli SMS / yayılma).');
// --- casusluk
R('key',15,'Tuş kaydı izleri',/\bkey ?logg(er|ing)\b|pynput\.keyboard|from pynput import keyboard|keyboard\.on_press|WH_KEYBOARD_LL|(\[(ENTER|BACKSPACE|BACK|CTRL|SHIFT|TAB|CAPSLOCK|ESC|SPACE|DEL)\][^\n]*){2}/i,'T1056.001','Tuşlara basıldıkça yakalayıp metin olarak kaydediyor ([ENTER] gibi işaretler bunun izi).');
R('screen',10,'Ekran görüntüsü alma',/ImageGrab\.grab|CopyFromScreen|pyautogui\.screenshot|\bmss\(\)|screencapture\s+-|GetDC\(\s*(NULL|0|nullptr|IntPtr\.Zero|HWND_DESKTOP)\s*\)|GetDesktopWindow\(\)[^\n]{0,60}GetDC|\bscrot\b|import\s+-window\s+root|\bSaveScreenshot\b|take_?screenshot\([^\n]{0,40}(desktop|screen)/i,'T1113','Ekranın (masaüstünün) görüntüsünü alıp resim dosyası olarak kaydediyor.');
R('clip',4,'Pano okuma/yazma',/pyperclip|Clipboard\.(GetText|SetText)|Get-Clipboard|Set-Clipboard|clipboard\.(readText|writeText)/i,'T1115','Kopyalanan metni okuyor veya değiştiriyor. Normal programlar da kullanır; cüzdan adresi kalıplarıyla birlikteyse clipper işaretidir.');
R('rat',12,'Kamera / mikrofon kaydı',/capCreateCaptureWindow|avicap32|VideoCaptureDevice|cv2\.VideoCapture\(\s*0|webcam[^\n]{0,30}(capture|snap|record|grab)|(capture|snap|record|grab)[^\n]{0,30}webcam/i,'T1125','Kamerayı veya mikrofonu açıp kayıt alıyor.');
R('rat',20,'Uzaktan kontrol / reverse shell',/bin\/(ba)?sh\s+-i|bash\s+-i\s*>&|nc(at)?\s+-e\s|AsyncRAT|njRAT|Quasar|DcRat|Remcos|NanoCore|DarkComet|meterpreter|Cobalt ?Strike|ReverseShell/i,'T1219','Saldırgana bilgisayarda komut satırı açıyor veya bilinen bir RAT ailesinin izini taşıyor.');
R('rat',6,'Gizli uzak masaüstü / komut alma',/\bhvnc\b|hidden vnc|shell_exec|cmd_exec|RemoteShell/i,'T1219','Gizli masaüstü veya uzaktan komut çalıştırma özelliği var.');
R('rat',12,'Erişilebilirlik servisi (Android)',/BIND_ACCESSIBILITY_SERVICE/,'T1453','Erişilebilirlik servisiyle ekrandaki her şeyi okuyup kullanıcı yerine dokunabiliyor.');
R('rat',8,'Üste çizme / cihaz yöneticisi (Android)',/SYSTEM_ALERT_WINDOW|BIND_DEVICE_ADMIN|DeviceAdminReceiver/,'T1417.002','Diğer uygulamaların üstüne sahte ekran çizebiliyor veya cihaz yöneticisi oluyor (silinmesi zorlaşır).');
R('rat',5,'Kamera/mikrofon izni (Android)',/android\.permission\.(CAMERA|RECORD_AUDIO)/,'T1429','Kamera veya mikrofon izni istiyor.');
// --- sızma, kalıcılık
R('inject',1,'Enjeksiyon tekniğinin adı geçiyor (metin)',/\bRunPE\b|process[ _-]?hollow(ing|er)?\b/i,undefined,'Bir metinde bu tekniğin adı geçiyor; tek başına kullanıldığını göstermez.');
R('inject',12,'Kod enjeksiyonu izleri',/\bRunPE\s*\(|ReflectiveLoader|reflective[ _]?(dll|loader)|(unsigned char|BYTE|byte\[\]|bytes?)\s*\w*shellcode\w*\s*(\[\s*\d*\s*\])?\s*=|shellcode\s*=\s*(b?["']\\x|\[0x|new byte)/i,'T1055','Başka bir programın içine kod yerleştirme (RunPE / hollowing / reflective yükleme) izleri ya da gömülü makine kodu (shellcode) dizisi var.');
R('persist',15,'Açılışta başlama (Run kayıt anahtarı)',/(reg(\.exe)?\s+add|New-ItemProperty|Set-ItemProperty|SetValue|RegSetValue\w*|winreg\.SetValue\w*|CreateSubKey)[^\n]{0,200}CurrentVersion\\+Run(Once)?\b|CurrentVersion\\+Run(Once)?\b[^\n]{0,200}(\/v\s|\/d\s|-Value\b|\.SetValue|SetValueEx)/i,'T1547.001','Kendini HKCU/HKLM\\...\\CurrentVersion\\Run anahtarına yazıyor; Windows her açıldığında otomatik çalışır.');
R('persist',4,'Run kayıt anahtarı adı geçiyor',/CurrentVersion\\+Run(Once)?\b/i,undefined,'Windows açılışında çalışan programların kayıt anahtarının adı geçiyor. Buraya yazıp yazmadığı (kalıcılık) ya da sadece okuyup listelediği bağlam kontrolüyle ayrıca bakılır.');
R('recon',2,'Zamanlanmış görevleri listeleme / çalıştırma',/schtasks(\.exe)?\s+\/(query|run|end)\b|Get-ScheduledTask\b/i,undefined,'Var olan zamanlanmış görevleri listeliyor veya çalıştırıyor; yeni görev oluşturmuyor.');
R('persist',12,'Zamanlanmış görev oluşturma',/schtasks(\.exe)?\s+\/create\b|Register-ScheduledTask|New-ScheduledTask(Action|Trigger|Principal)?\b|\/sc\s+(onlogon|minute|onstart|daily|hourly)/i,'T1053.005','Zamanlanmış görev oluşturuyor; oturum açınca veya belirli aralıklarla kendini çalıştırır.');
R('persist',12,'Başlangıç klasörüne kopyalanma',/Start Menu\\+Programs\\+Startup|shell:startup|\\Startup\\/i,'T1547.001','Kendini Başlangıç klasörüne kopyalıyor.');
R('persist',12,'Windows oturum açma noktaları',/Winlogon\\+(Shell|Userinit)|Image File Execution Options|AppInit_DLLs|Policies\\+Explorer\\+Run/i,'T1547.004','Winlogon / IFEO / AppInit gibi gizli başlangıç noktalarını değiştiriyor.');
R('persist',8,'Servis olarak kurulma',/\bsc(\.exe)?\s+create\b|New-Service/i,'T1543.003','Kendini Windows servisi olarak kuruyor.');
R('persist',8,'Linux kalıcılık (cron / systemd / bashrc)',/>>?\s*["']?[~$\w\/{}.]*\/?\.(bashrc|profile|zshrc|bash_profile)\b|crontab\s+-[^l]|\(crontab -l|\/etc\/cron\.(d|hourly|daily)\/|systemctl\s+enable\s|\/etc\/systemd\/system\/[\w.@-]+\.service|\/etc\/rc\.local|\/etc\/init\.d\/[\w-]+/i,'T1053.003','Linux\'ta cron, systemd servisi veya kabuk başlangıç dosyasıyla kalıcı oluyor.');
R('persist',8,'macOS LaunchAgent',/LaunchAgents|LaunchDaemons/i,'T1543.001','macOS LaunchAgent ile açılışta çalışıyor.');
R('persist',8,'WMI ile gizli kalıcılık',/__EventFilter|CommandLineEventConsumer|__FilterToConsumerBinding/i,'T1546.003','WMI olay aboneliğiyle dosyasız kalıcılık kuruyor.');
R('persist',8,'Açılışta başlama (Android)',/android\.intent\.action\.BOOT_COMPLETED|RECEIVE_BOOT_COMPLETED/,'T1624.001','Telefon açılınca otomatik başlıyor.');
// --- ağ, çalıştırma
R('net',6,'İnternetten veri çekme / gönderme',/DownloadString|DownloadFile|DownloadData|Invoke-WebRequest|Invoke-RestMethod|Net\.WebClient|requests\.(get|post)|urllib\.request|XMLHttpRequest|MSXML2\.XMLHTTP|WinHttpRequest|HttpClient|\bfetch\(|(?:^|[\s;&|(\"'`])(?:curl|wget)(?:\.exe)?\s+(?:-|https?:\/\/|ftp:)/i,'T1105','HTTP ile sunucudan dosya/komut indiriyor veya veri gönderiyor.');
R('net',15,'İndirip doğrudan çalıştırma (curl | sh / iwr | iex)',/(curl|wget)[^\n|]{0,200}\|\s*(sudo\s+)?(ba|z|da)?sh\b|(iwr|Invoke-WebRequest|DownloadString)[^\n|]{0,200}\|\s*(iex|Invoke-Expression)/i,'T1105','İnternetten bir betik indirip diske bile yazmadan doğrudan çalıştırıyor; ne çalışacağı sunucudaki dosyaya bağlı.');
R('net',10,'İndirip çalıştırılabilir yapma (wget/curl + chmod)',/(wget|curl)[^\n]{0,200}(;|&&|\n)\s*chmod\s+(777|\+x|755)/i,'T1105','Linux\'ta dosya indirip çalıştırma izni veriyor; genelde hemen ardından çalıştırır.');
R('net',15,'Windows araçlarıyla gizli indirme',/bitsadmin[^\n]*\/transfer|certutil[^\n]*-urlcache|certutil[^\n]*-decode|Start-BitsTransfer/i,'T1105','certutil/bitsadmin gibi Windows\'un kendi araçlarıyla fark ettirmeden dosya indiriyor.');
R('net',10,'Komuta-kontrol (C2) sunucu adresi',/\(\s*["'](?:[\w-]+\.)+[\w-]+["']\s*,\s*\d{2,5}\s*\)|["'](?:\d{1,3}\.){3}\d{1,3}:\d{2,5}["']|["'](?:[\w-]+\.)+(?:xyz|top|ru|cn|tk|invalid|onion|cc|pw|su|duckdns\.org|ddns\.net|no-ip\.\w+|hopto\.org)["']\s*,\s*\d{2,5}|\b(?:[\w-]+\.)*(?:duckdns\.org|ddns\.net|no-ip\.(?:org|biz|info)|hopto\.org|zapto\.org|ngrok\.io):\d{2,5}\b/i,'T1071','Kodda bir sunucu adresi ve port birlikte duruyor; zararlı buraya bağlanıp komut alıyor veya veri gönderiyor (komuta-kontrol sunucusu).');
R('net',4,'Soket bağlantısı',/socket\.socket|TcpClient|new Socket\(|net\.connect|WebSocket/i,'T1071','Ham TCP/WebSocket bağlantısı açıyor (komuta-kontrol sunucusu).');
R('net',10,'Tor ağı / .onion',/\.onion\b|(?<![\w.-])tor\.exe\b|\btorrc\b|\bTor Browser\b|socks5h?:\/\/(127\.0\.0\.1|localhost):9[01]50\b/i,'T1090.003','Tor ağı üzerinden gizli sunucuya bağlanıyor.');
R('exec',15,'Şifrelenmiş PowerShell komutu',/powershell(\.exe)?[^\n]{0,80}\s-(e|en|enc|enco|encodedcommand)\s+[A-Za-z0-9+\/=]{20,}/i,'T1059.001','PowerShell\'e Base64 kodlu komut veriyor; komutu gizlemek için kullanılır (çözülmüş hali Şifre Çözme menüsünde).');
R('exec',12,'Gizli PowerShell (gizli pencere / politika atlama)',/-w(indowstyle)?\s+hid(den)?|\s-nop\b|-ExecutionPolicy\s+Bypass|-ep\s+bypass/i,'T1059.001','PowerShell\'i görünmez pencerede ve güvenlik politikasını atlayarak çalıştırıyor.');
R('exec',12,'Metni kod olarak çalıştırma (IEX)',/Invoke-Expression|\bIEX\s*[\(\$]|\|\s*iex\b/i,'T1059.001','Bir metni (genelde internetten indirilen veya çözülen) doğrudan kod olarak çalıştırıyor.');
R('exec',8,'Windows Script / Shell nesnesi',/WScript\.Shell|Shell\.Application|ActiveXObject|CreateObject\(\s*"WScript/i,'T1059.005','WScript.Shell nesnesiyle komut çalıştırıyor.');
R('exec',6,'Komut çalıştırma',/subprocess\.|os\.system|os\.popen|child_process|Runtime\.getRuntime\(\)\.exec|ProcessBuilder|Process\.Start|cmd(\.exe)?\s+\/[ck]\s/i,'T1059','İşletim sisteminde komut / program çalıştırıyor.');
R('exec',10,'Windows araçlarıyla gizli çalıştırma (LOLBin)',/mshta(\.exe)?\s|rundll32(\.exe)?\s|regsvr32(\.exe)?\s+\/s|wmic\s+process\s+call\s+create|msiexec\s+\/q/i,'T1218','mshta/rundll32/regsvr32 gibi güvenilir Windows araçlarının arkasına saklanarak kod çalıştırıyor.');
R('exec',5,'Çalışma anında kod üretme (eval/exec)',/(?<![.\w$])(eval|exec)\s*\(|new Function\(/i,'T1059','Metni çalışma anında koda çevirip çalıştırıyor (gizlenmiş kodun açılma noktası).');
R('exec',12,'Belge açılınca çalışan makro',/^\s*(Private\s+|Public\s+)?Sub\s+(AutoOpen|Document_Open|Workbook_Open|Auto_Open|AutoExec|Document_Close|Auto_Close|AutoClose)\b/im,'T1204.002','Belge açıldığı (veya kapandığı) anda kendiliğinden çalışan makro var.');
R('exec',8,'Makro: dosya indirip kaydetme',/ADODB\.Stream|SaveToFile|\.ResponseBody/i,'T1105','Makro internetten dosya indirip diske kaydediyor.');
R('exec',10,'PDF içinde aktif içerik',/\/JavaScript|\/OpenAction|\/Launch\b|\/EmbeddedFile/,'T1204.002','PDF açılınca çalışan JavaScript, eylem veya gömülü dosya var.');
R('exec',6,'Uygulama yükleme izni (Android)',/REQUEST_INSTALL_PACKAGES/,'T1407','Başka APK yükleme izni istiyor (ikinci aşama zararlı indirebilir).');
R('exec',2,'Kabuk (shell) betiği',/^#!\/(usr\/)?bin\/(env\s+)?(ba|da|z)?sh\b/,'T1059.004','Linux kabuk betiği; .deb paketlerinde postinst/preinst betikleri kurulumda root yetkisiyle çalışır.');
// --- kaçma, yetki
R('anti',10,'Sanal makine / sandbox kontrolü',/SbieDll|wine_get_unix_file_name|HARDWARE\\+ACPI\\+DSDT\\+VBOX|vboxservice\.exe|vmtoolsd\.exe|VBoxMouse|VBoxGuest|vmhgfs|VBoxMiniRdr|cuckoomon|joeboxserver|Win32_ComputerSystem[^\n]{0,80}(VMware|VirtualBox)|(VMware|VirtualBox|VBOX|sandbox)[^\n]{0,80}(sys\.exit|ExitProcess|exit\(|Environment\.Exit|os\._exit)/i,'T1497','Sanal makine/sandbox izlerine bakıyor; analiz ortamındaysa zararlı davranışı gizler.');
R('anti',10,'Analiz araçlarını arama',/wireshark|procmon|processhacker|process hacker|x64dbg|x32dbg|ollydbg|ida64|fiddler|httpdebugger|dnspy|ghidra|pestudio|tcpview/i,'T1518.001','Çalışan programlar arasında analiz araçlarını arıyor; bulursa kapanır veya onları kapatır.');
R('anti',6,'Donanım sorgulayıp sanal makine anlama',/Win32_(ComputerSystem|BIOS|DiskDrive|VideoController|CacheMemory)\b|MSAcpi_ThermalZone/i,'T1497','WMI ile donanım modelini sorgulayıp sanal makine olup olmadığını anlıyor.');
R('anti',5,'Bekleyerek analizi atlatma',/Start-Sleep\s+-s(econds)?\s+\d{2,}|time\.sleep\(\s*\d{2,}|Thread\.Sleep\(\s*\d{5,}|timeout\s+\/t\s+\d{2,}/i,'T1497.003','Uzun süre bekleyerek otomatik analiz sistemlerinin süresini dolduruyor.');
R('av',20,"Windows Defender'ı kapatma / istisna ekleme",/Add-MpPreference|Set-MpPreference|DisableRealtimeMonitoring|ExclusionPath|ExclusionProcess|DisableAntiSpyware|DisableBehaviorMonitoring/i,'T1562.001','Defender\'a istisna ekliyor veya gerçek zamanlı korumayı kapatıyor; böylece taranmaz.');
R('av',20,'AMSI atlatma (antivirüsü kör etme)',/AmsiScanBuffer|amsiInitFailed|AmsiUtils|amsiContext/i,'T1562.001','AMSI\'yi bozuyor; antivirüs artık PowerShell/.NET kodunu tarayamaz.');
R('av',12,'Güvenlik araçlarını / güvenlik duvarını kapatma',/taskkill[^\n]{0,40}(msmpeng|avp|mbam|ekrn|avast|norton|bdagent|mcshield)|advfirewall\s+set[^\n]*off|EtwEventWrite|Set-NetFirewallProfile[^\n]*False|ufw\s+disable|setenforce\s+0/i,'T1562.004','Antivirüs işlemlerini veya güvenlik duvarını kapatıyor.');
R('priv',15,'UAC atlatma',/fodhelper|eventvwr\.exe|ms-settings\\+shell|computerdefaults|sdclt\.exe|ConsentPromptBehaviorAdmin|EnableLUA/i,'T1548.002','fodhelper/eventvwr gibi otomatik yükseltilen Windows programlarını kandırıp onay sormadan yönetici oluyor.');
R('debug',6,'Donanım breakpoint’i (debug yazmaçları)',/CONTEXT_DEBUG_REGISTERS|\.Dr[0-7]\b|\bDr7\b/,undefined,'İşlemcinin debug yazmaçlarına (Dr0–Dr3 adres, Dr7 açma/kapama) adres yazıp SetThreadContext / NtSetContextThread ile uyguluyor. Program o adrese gelince durur (donanım breakpoint’i). Debugger’lar ve hile/hook araçlarının yöntemidir; koda yazma yapmaz.');
R('debug',6,'Başka programı debugger olarak çalıştırma',/DEBUG_ONLY_THIS_PROCESS|DEBUG_PROCESS|WaitForDebugEvent|DebugActiveProcess|ContinueDebugEvent/,undefined,'Bir programı kendi denetiminde (debugger olarak) başlatıyor veya ona bağlanıyor; o programın her durma olayını yakalayabilir.');
R('priv',8,'Debug yetkisi alma',/SeDebugPrivilege/,'T1134','SeDebugPrivilege yetkisi alıyor; başka programların belleğine erişebilir.');
R('priv',4,'Yönetici olarak çalışma isteği',/\brunas\b|requireAdministrator|IsUserAnAdmin/i,'T1548.002','Yönetici olarak çalışmak istiyor.');
R('priv',8,'Linux root / sudo kullanımı',/\bsudo\s|chmod\s+(\+s|4755|u\+s)|\/etc\/sudoers|\/etc\/shadow/i,'T1548.002','Linux\'ta sudo, SUID veya şifre dosyalarına erişim izi.');
// --- fidye, madenci
R('ransom',25,'Yedekleri (gölge kopyaları) silme',/vssadmin[^\n]{0,30}delete|shadowcopy\s+delete|wbadmin[^\n]{0,20}delete|bcdedit[^\n]{0,40}recoveryenabled|Win32_ShadowCopy/i,'T1490','Windows yedeklerini ve kurtarma noktalarını siliyor; fidye yazılımının tipik ilk adımı.');
R('ransom',20,'Fidye notu dosya adı',/\b(HOW_TO_(DECRYPT|RECOVER|RESTORE)|README[_-]?(TO[_-])?DECRYPT|DECRYPT[_-](FILES|INSTRUCTIONS)|RESTORE[_-]MY[_-]FILES|_readme_decrypt|!!!_READ_ME)[\w!-]*(\.(txt|html?|hta|rtf))?\b/,'T1486','Fidye notlarına özgü bir dosya adı var (ör. HOW_TO_DECRYPT.txt).');
R('ransom',20,'Fidye notu izleri',/(your|all) (important )?(files|documents|photos|data)[^\n]{0,40}(have been|has been|were) (encrypted|locked)|dosyalar(ınız)?[^\n]{0,30}şifrelendi|decrypt(or|ion tool)?[^\n]{0,60}(bitcoin|\bBTC\b|monero|\bXMR\b|tox ?id|\.onion)|(bitcoin|\bBTC\b|monero)[^\n]{0,60}decrypt|ransom ?(note|amount|payment)|pay (the )?ransom/i,'T1486','Dosyaların şifrelendiğini söyleyen fidye notu metni var.');
R('ransom',6,'Sistemi kapatma / yeniden başlatma',/shutdown(\.exe)?\s+[\/-][srf]|Restart-Computer|Stop-Computer/i,'T1529','Bilgisayarı zorla kapatıyor veya yeniden başlatıyor.');
// --- yeni türler
R('wiper',18,'Diske doğrudan yazma (MBR / fiziksel disk)',/\\\\\.\\PhysicalDrive\d|\\\\\.\\[A-Z]:|bootsect|FSCTL_LOCK_VOLUME|IOCTL_DISK_|dd\s+if=\/dev\/(zero|urandom)\s+of=\/dev\/[sh]d/i,'T1561','Diske dosya sistemi olmadan doğrudan yazıyor; önyükleme kaydı (MBR) veya tüm disk silinebilir, bilgisayar açılmaz hâle gelir.');
R('wiper',12,'Dosyaların üzerine yazıp silme',/\bcipher(\.exe)?\s+\/w|\bsdelete(64)?(\.exe)?\s|\bshred\s+-|rm\s+-rf\s+\/(\s|$|\*)|format(\.com)?\s+[c-z]:\s*\/|del\s+\/[fsq].*\*\.\*|Remove-Item\s+[A-Z]:\\\s*-Recurse/i,'T1485','Dosyaların üzerine yazıp kurtarılamayacak şekilde siliyor.');
R('recon',1,'Çıkarılabilir sürücü kontrolü',/DRIVE_REMOVABLE|DriveType\s*(=|-eq)\s*2|IsRemovable|removable\s*drive/i,undefined,'Takılı USB bellek gibi çıkarılabilir sürücüleri kontrol ediyor. Yedekleme, dosya yöneticisi ve kurulum programları da yapar; kendini USB’ye kopyalamadıkça yayılma değildir.');
R('worm',15,'USB bellek ile yayılma (autorun)',/autorun\.inf|\[autorun\]|^\s*shellexecute\s*=/im,'T1091','Takılan USB belleklere kendini ve autorun dosyası kopyalıyor; bellek başka bilgisayara takılınca bulaşıyor.');
R('worm',12,'Ağ paylaşımlarına yayılma',/\\\\[\w.%-]+\\(C\$|ADMIN\$)\\|net\s+use\s+\\\\[^\n]*\b(C|ADMIN)\$|\bpsexec(\.exe)?\s+\\\\|wmic\s+\/node:|Invoke-WmiMethod.*-ComputerName|smbclient/i,'T1021.002','Ağdaki diğer bilgisayarların paylaşımlarına (C$, ADMIN$) bağlanıp kendini kopyalıyor/çalıştırıyor.');
R('worm',10,'E-posta / mesajla yayılma',/Outlook\.Application|Recipients\.Add|MAPISendMail|GetNameSpace\(\s*"MAPI"|Contacts.*send|AddressLists/i,'T1534','Kurbanın rehberindeki kişilere kendini e-posta/mesaj olarak gönderiyor.');
R('worm',8,'Ağ taraması / kaba kuvvet',/\bport\s*scanner\b|\bnmap\s+-|\bmasscan\b|admin:admin|root:root|root:xc3511|telnet\s+brute|ssh\s+brute/i,'T1046','Ağdaki cihazları tarayıp zayıf şifrelerle girmeye çalışıyor (yayılma için).');
R('ddos',18,'DDoS saldırı komutları',/udp\s*flood|syn\s*flood|http\s*flood|tcp\s*flood|slowloris|\bddos\b|attack_(udp|tcp|http|syn|ack)|\bhping3?\b|\bLOIC\b|\bflooder\b/i,'T1498','Hedef sitelere/sunuculara aşırı trafik gönderip çökertmek için saldırı fonksiyonları içeriyor (botnet parçası).');
R('ddos',4,'Ham soket (sahte paket üretme)',/setsockopt\s*\([^\n]{0,80}IP_HDRINCL|raw\s*socket[^\n]{0,40}(flood|spoof)|(flood|spoof)[^\n]{0,40}raw\s*socket/i,'T1498','Ham soketle kendi ağ paketlerini üretiyor; ping gibi ağ araçları da kullanır, sahte IP ile saldırı trafiği için de kullanılır.');
R('ddos',14,'IoT botnet izleri (Mirai benzeri)',/\/bin\/busybox\s+[A-Z]{4,}|MIRAI|tftp\s+-g\s+-r|ECCHI/i,'T1105','Modem/kamera gibi cihazlara bulaşan botnetlerin tipik komutları (busybox, watchdog kapatma, indir-çalıştır).');
R('rootkit',15,'Sürücü yükleme / çekirdek kodu',/NtLoadDriver|ZwLoadDriver|sc(\.exe)?\s+create\s+\S+\s+type=\s*kernel|SERVICE_KERNEL_DRIVER|IoCreateDevice|DriverEntry|KeServiceDescriptorTable|ObRegisterCallbacks|PsSetCreateProcessNotifyRoutine/i,'T1014','Windows çekirdeğine sürücü yüklüyor; bu seviyede antivirüsten ve görev yöneticisinden gizlenebilir.');
R('rootkit',6,'LD_PRELOAD kullanımı',/\bLD_PRELOAD\b/,'T1574.006','Programlara kendi kütüphanesini zorla yükletiyor; geliştirme araçları da kullanır ama rootkitlerin de yöntemidir.');
R('rootkit',15,'Linux rootkit (ld.so.preload / çekirdek modülü)',/\/etc\/ld\.so\.preload|\binsmod\s+\S+\.ko\b|kallsyms_lookup_name|\bhide_pid\b|sys_call_table\s*\[[^\]]*\]\s*=|\bwrite_cr0\s*\(/i,'T1574.006','Sistem kütüphanelerinin önüne geçip veya çekirdek modülü yükleyip dosya/işlem gizliyor.');
R('rootkit',6,'API kancalama (hook)',/\bDetours\b|MinHook|MH_CreateHook|inline\s*hook|IAT\s*hook|SetWindowsHookEx\w*\(\s*WH_(CBT|GETMESSAGE)/i,'T1014','Sistem fonksiyonlarını kancalayıp sonuçlarını değiştiriyor (gizlenme veya veri yakalama).');
R('adware',8,'Tarayıcı ayarlarını değiştirme',/Start Page|homepage_is_newtabpage|DefaultSearchProvider|search_url|Secure Preferences|ExtensionInstallForcelist|--load-extension|keyword\.URL/i,'T1176','Tarayıcının ana sayfasını, arama motorunu değiştiriyor veya zorla eklenti kuruyor.');
R('adware',8,'Reklam / tıklama sahtekârlığı',/\badclick(er|ing)?\b|click\s*fraud|popunder|traffic\s*exchange|fake\s*clicks?/i,'T1496','Gizlice reklam açıp tıklayarak para kazanıyor.');
R('bank',15,'Web inject (bankaya sahte form ekleme)',/webinjects?\b|web_inject|data_inject|form ?grabb(er|ing)|^\s*set_url\s+\S+\s+[GPL]{1,3}\s*$|^\s*data_before\s*$|(hook|detour)[^\n]{0,40}PR_Write|PR_Write[^\n]{0,40}(hook|detour)/im,'T1185','Tarayıcıda açılan banka sayfalarına sahte alanlar ekleyip girilen şifre/SMS kodunu yakalıyor.');
R('bank',8,'Banka / finans uygulamalarını hedefleme',/com\.(akbank|garanti|ykb|ziraat|isbank|vakifbank|halkbank|denizbank|finansbank|teb|ingbank|kuveytturk|albarakaturk|enpara|papara|paypal|binance|coinbase|revolut)|ziraatbank|isbank\.com\.tr|garantibbva|akbank\.com|online\s*banking/i,'T1417.002','Belirli banka/kripto uygulamalarının adlarını içeriyor; bu uygulamalar açılınca sahte ekran gösterip bilgi çalabilir.');
R('steal',6,'Tarayıcı geçmişi',/\\History\b|places\.sqlite|FROM\s+urls|visit_count/i,'T1217','Tarayıcı geçmişini (ziyaret edilen siteler) okuyor.','Tarayıcı geçmişi');
R('miner',20,'Kripto madenci izleri',/stratum\+(tcp|ssl)|xmrig|nicehash|minexmr|moneroocean|nanopool|cryptonight|randomx|--donate-level/i,'T1496','Madencilik havuzuna bağlanıp işlemci gücünü kripto kazmak için kullanıyor.');
// --- bilgi toplama, gizleme, dosya
R('recon',5,'Sistem bilgisi toplama (komutlar)',/(?<![\w.])(systeminfo|whoami|ipconfig|tasklist)(\.exe)?\b(?!\s*\()|\bnet\s+user\b|Win32_Processor|Win32_OperatingSystem|platform\.node\(|os\.getlogin|getpass\.getuser|Environment\.UserName|Environment\.MachineName|\$env:USERNAME|%COMPUTERNAME%|uname\s+-a/i,'T1082','Bilgisayar adı, kullanıcı, işletim sistemi gibi bilgileri topluyor (çoğu zaman rapora eklenir).');
R('recon',8,'Dış IP adresi / konum öğrenme',/ip-api\.com|ipinfo\.io|api\.ipify|checkip\.|icanhazip|wtfismyip|myexternalip|geoplugin|ipwho\.is|freegeoip/i,'T1614','Kurbanın dış IP adresini ve ülkesini öğreniyor.');
R('recon',4,'Donanım kimliği (HWID)',/\bHWID\b|MachineGuid|csproduct\s+get\s+uuid|Win32_ComputerSystemProduct/i,'T1082','Bilgisayara özel kimlik (HWID) üretiyor; kurbanları ayırt etmek için.');
R('obf',14,'Base64’ten çözüp hemen çalıştırma',/(FromBase64String|b64decode|atob\(|base64\s+-d|Base64\.decode)[^\n]{0,200}(\bIEX\b|Invoke-Expression|(?<![.\w])(exec|eval)\s*\(|Assembly\]?::Load|\.Invoke\(|\|\s*(ba)?sh\b|marshal\.loads)|(\bIEX\b|Invoke-Expression|(?<![.\w])(exec|eval)\s*\(|Assembly\]?::Load)[^\n]{0,80}(FromBase64String|b64decode|atob\(|zlib\.decompress)/i,'T1140','Gizlenmiş (base64) bir metni çözüp hiç diske yazmadan doğrudan kod olarak çalıştırıyor; gizli ikinci aşamanın tipik yöntemi.');
R('obf',3,'Base64 çözme',/FromBase64String|b64decode|atob\(|base64\s+-d|Base64\.decode/i,'T1140','Base64 ile saklanmış veriyi/kodu çalışırken açıyor.');
R('obf',8,'Karakter karakter gizlenmiş metin',/(chr\(\d+\)\s*[\+&\.]\s*){4,}|(\[char\]\s*\d+\s*\+\s*){3,}|(String\.fromCharCode\(\s*\d+(\s*,\s*\d+){6,})/i,'T1027','Metinleri karakter kodlarıyla parçalayarak gizliyor.');
R('steal',18,'Tarayıcı şifre anahtarını tarayıcının belleğinden çalma (App-Bound atlatma)',/OSCrypt\.AppBound|AppBoundProvider|Decrypt\.ResultCode/i,'T1555.003','Chrome/Edge/Brave\'in kendi şifre anahtarını (App-Bound Encryption anahtarı) tarayıcı çalışırken belleğinden ele geçirmeye çalışıyor. Bu metin, anahtarın çözüldüğü kod yerini bulmak için aranıyor. Bu anahtarla kayıtlı şifreler, çerezler ve kartlar çözülür.','Tarayıcı şifre anahtarı (master key)');
R('steal',15,'Chrome Elevation Service ile şifre anahtarını çözdürme (App-Bound atlatma)',/\bIElevator\w*|elevation_service\.exe|708860E0-F641-4611-8895-7D867DD3675B|463ABECF-410D-407F-8AF5-0DF35A005CC8|1FCBE96C-1697-43AF-9140-2897C7C69767|576B31AF-6369-4B6B-8560-E4B203A97A8B/i,'T1555.003','Tarayıcının kendi yetkili servisine (IElevator COM) şifre anahtarını çözdürüyor; App-Bound şifrelemeyi atlatıp tarayıcı şifrelerini açmak için kullanılır.','Tarayıcı şifre anahtarı (master key)');
R('steal',14,'Tarayıcıyı uzaktan hata ayıklama ile açıp çerezleri çekme',/Network\.getAllCookies|Storage\.getCookies/,'T1539','Tarayıcıyı --remote-debugging-port ile açıp DevTools komutuyla tüm çerezleri şifresiz alıyor (App-Bound şifrelemeyi atlatma yolu).','Tarayıcı çerezleri (oturum çalma)');
R('steal',4,'Tarayıcıyı uzaktan hata ayıklama portuyla açma',/--remote-debugging-port|--remote-debugging-pipe/,'T1539','Tarayıcıyı dışarıdan kontrol edilebilir modda açıyor. Test ve otomasyon araçları da kullanır; çerez çalan zararlılar da.');
R('steal',14,'Kayıtlı kredi kartlarını okuma',/\bcredit_cards\b|card_number_encrypted|name_on_card|CreditCards?\.json/i,'T1555.003','Tarayıcının kart tablosundan kart sahibi, kart numarası (şifreli) ve son kullanma tarihini alıyor.','Kayıtlı kredi kartları');
R('anti',12,'Doğrudan / dolaylı sistem çağrısı (antivirüs kancalarını atlatma)',/\bng::syscalls\b|\bSCall\s*\(|GetSyscallNumber\s*\(|\b(HellsGate|HalosGate|TartarusGate|FreshyCalls|RecycledGate)\s*\(|#include\s*["<][^">]*(syscalls|nullgate|SysWhispers)[^">]*[">]|\bsyscalls\.(cpp|c|asm|h|hpp)\b|\bSW[23]_[A-Z]\w+\s*\(|mov\s+r10\s*,\s*rcx|0x0F\s*,\s*0x05\s*,\s*0xC3/i,'T1106','Windows fonksiyonlarını normal yoldan (kernel32 / ntdll) değil, kendi sistem çağrısıyla (syscall) yapıyor. Antivirüs ve EDR ürünleri izlemek için normal yola kanca (hook) taktığından, bu yöntemle izlenmeden çalışmayı amaçlar.',undefined,{code:true});
R('anti',1,'Sistem çağrısı tekniğinin adı geçiyor (metin / yorum)',/SysWhispers|Hell'?s ?Gate|Halo'?s ?Gate|TartarusGate|indirect[_ ]?syscall|direct[_ ]?syscall|\bnullgate\b/i,undefined,'Bir metinde veya mesajda bu tekniğin adı geçiyor. Adın geçmesi, programın bu tekniği kullandığı anlamına gelmez; kullanıldığına dair kod kanıtı ayrıca aranır.');
R('obf',6,'Fonksiyon adlarını hash ile gizleme (API hashing)',/\b(?:fnv1a?(?:Const|Hash|_?32|_?64)?|djb2|ror13\w*|HashApi|ApiHash|API_HASH|hash_api|GetProcAddressByHash|GetProcByHash|GetApiByHash)\s*\(/i,'T1027.007','Çağıracağı fonksiyonların adını kodda açıkça tutmuyor; adların hash değerini hesaplayıp onunla buluyor. Böylece dosyadaki metinlere bakınca hangi fonksiyonu kullandığı görünmez.');
R('obf',3,'Gizleme (obfuscation) kütüphanesi / ifadesi',/obfuscat/i,'T1027','Kodda bir gizleme kütüphanesi ya da adı geçiyor (metinleri veya fonksiyon adlarını gizlemek için). Kodun kendisi okunabildiği sürece asıl mantık şifreli değildir.');
R('exec',4,'Programı askıya alınmış (suspended) başlatma',/\bCREATE_SUSPENDED\b|CreationFlags\.Suspended/,undefined,'Başlattığı programı hiç çalıştırmadan bekletiyor; ardından içine müdahale ediyor (enjeksiyon, hollowing ya da debugger / breakpoint kurma).');
R('anti',4,'Pencereyi gizleyerek program açma',/wShowWindow\s*=\s*SW_HIDE|WindowStyle\s*=\s*ProcessWindowStyle\.Hidden/,'T1564.003','Açtığı programın penceresini gizliyor; kullanıcı bir şeyin açıldığını görmez.');
R('net',2,'HTTP bağlantısı (internet kütüphanesi)',/\bcurl_easy_init\b|\bCURLOPT_URL\b|\bcpr::(Get|Post)\b|httplib::Client/,'T1071.001','Bir web adresine HTTP isteği yapıyor. Veri mi gönderiyor, dosya mı indiriyor, diğer bulgulardan anlaşılır.');
R('steal',25,'Bilinen tarayıcı şifre çalma aracı',/\bchromelevator\b|\bchrome_decrypt\.(dll|cpp|enc|log)\b|\bchrome_inject(\.exe|\.cpp)?\b|ChromeKatz|CookieKatz|HackBrowserData|SharpChrom(e|ium)\b|WebBrowserPassView|\bLaZagne\b|\bSharpWeb\b|BrowserGhost|\bSharpDPAPI\b/i,'T1555.003','Bu ad, bilinen ve açık kaynak bir tarayıcı şifre / çerez çözme aracına ait (ör. ChromElevator: Chrome, Edge ve Brave’in App-Bound korumasını atlatıp kayıtlı şifreleri, çerezleri ve kartları çıkarır). Araç güvenlik araştırması için yayınlanmış olsa da stealer’lar aynı amaçla kullanır.','Tarayıcı şifreleri ve çerezleri');
R('obf',5,'Yükü (payload) şifreleyip gömme',/encrypt(ing|s)?\s+(the\s+)?payload|payload[^\n]{0,20}\.enc\b|payload[^\n]{0,30}(chacha|aes|xor|rc4)|(chacha|aes|xor|rc4)[^\n]{0,30}payload/i,'T1027','Asıl parçayı (genelde bir DLL) şifreleyip programın içine gömüyor; antivirüs dosyada açıkça göremez, program çalışınca bellekte çözülür.');
R('obf',2,'Karakter kodlarından metin üretme',/String\.fromCharCode|(\\x[0-9a-f]{2}){24,}/i,undefined,'Karakter kodlarından metin üretiyor. Kütüphanelerde çok yaygın; tek başına gizleme kanıtı değildir.');
R('anti',2,'Sanal makine adı geçiyor',/\bVBOX\b|VirtualBox|VMware|qemu-ga|Sandboxie/i,undefined,'Kodda sanal makine adı geçiyor; tek başına analizden kaçma kanıtı değildir.');
R('obf',3,'Derlenmiş Python kodu yükleme (marshal)',/marshal\.loads\s*\(\s*(zlib|base64|bz2|lzma|b["'])/i,'T1027','Derlenmiş Python kodunu (marshal) bellekten yüklüyor; gizlenmiş betiklerde ve paketleyicilerde görülür.');
R('obf',10,'Kod gizleme / koruma aracı',/pyarmor|ConfuserEx|Confuser\.Core|SmartAssembly|Dotfuscator|\.NET Reactor|_0x[0-9a-f]{4,6}\[/i,'T1027','Kod gizleme aracıyla korunmuş; gerçek mantık şifreli.');
R('obf',6,'Sıkıştırılmış gizli kod',/zlib\.decompress|gzip\.decompress|GZipStream|DeflateStream|lzma\.decompress/i,'T1140','Sıkıştırılmış gizli kodu açıp çalıştırıyor.');
R('crypto',1,'Şifreleme algoritması',/RijndaelManaged|AesManaged|AesCryptoServiceProvider|Fernet|Cipher\.getInstance|CryptoJS|Crypto\.Cipher|ChaCha20|Salsa20/i,undefined,'Veri şifreleme / şifre çözme kullanıyor. Şifre yöneticileri, güvenli bağlantılar ve normal programlar da kullanır; tek başına zararlı işareti değildir.');
R('file',12,'Kendini silme',/ping\s+(127\.0\.0\.1|localhost)[^\n]{0,40}del\s|choice\s+\/c\s+y\s+\/n\s+\/d\s+y\s+\/t|timeout[^\n]{0,20}&\s*del\s|Remove-Item\s+\$MyInvocation|os\.remove\(\s*(sys\.argv\[0\]|__file__)/i,'T1070.004','İşini bitirince iz bırakmamak için kendi dosyasını siliyor.');
R('file',5,'Toplu dosya silme',/Remove-Item[^\n]{0,80}-Recurse[^\n]{0,80}(\$env:(USERPROFILE|APPDATA|LOCALAPPDATA|TEMP)|C:\\|~[\\\/]|\$HOME)|\bdel\s+(\/[a-z]\s+)*\/s\b[^\n]*(%USERPROFILE%|%APPDATA%|%LOCALAPPDATA%|C:\\|\*\.\*)|\b(rd|rmdir)\s+\/s\s+\/q\s+"?(%USERPROFILE%|%APPDATA%|%LOCALAPPDATA%|%TEMP%|C:\\)|\brm\s+-rf\s+(\/(\s|$|\*)|~|\$HOME|\/home|\/var\/log)|cipher\s+\/w/i,'T1070.004','Kullanıcı veya sistem klasörlerini topluca siliyor (iz silme ya da veri yok etme).');
R('file',8,'Kendini silme',/\bdel\s+[^\n]*("?%~f0"?|"?%0"?)(\s|$)|Remove-Item[^\n]*\$(MyInvocation\.MyCommand\.Path|PSCommandPath)|os\.remove\(\s*(__file__|sys\.argv\[0\])|unlink\(\s*__FILE__|rm\s+-f?\s*"?\$0"?/i,'T1070.004','Çalıştıktan sonra kendi dosyasını siliyor; geride iz bırakmamak için.');
R('file',1,'Dosya / klasör silme',/\bdel\s+\/[fsq]|\b(rd|rmdir)\s+\/s|Remove-Item|rm\s+-rf|shutil\.rmtree/i,undefined,'Dosya veya klasör siliyor. Derleme betikleri ve kurulum araçları da geçici dosyaları böyle temizler; tek başına bir şey göstermez.');
R('file',5,'Dosya gizleme',/attrib\s+\+[hs]|FileAttributes\.Hidden/i,'T1564.001','Dosyalarını gizli/sistem dosyası yapıyor.');

// yerel API (Windows/Linux)
const A=(c,w,d,m,st)=>({c,w,d,m,st});
const API={
 VirtualAllocEx:A('inject',10,'Başka programda bellek ayırır','T1055'),WriteProcessMemory:A('inject',12,'Başka programın belleğine yazar','T1055'),ReadProcessMemory:A('recon',4,'Başka programın belleğini okur. Bellek tarayıcıları, hile araçları ve şifre dökümü araçları kullanır; yazma yapmaz, enjeksiyon değildir'),
 CreateRemoteThread:A('inject',15,'Başka programda kod çalıştırır','T1055'),CreateRemoteThreadEx:A('inject',15,'Başka programda kod çalıştırır','T1055'),NtCreateThreadEx:A('inject',15,'Başka programda gizlice kod çalıştırır','T1055'),RtlCreateUserThread:A('inject',12,'Başka programda kod çalıştırır','T1055'),
 QueueUserAPC:A('inject',10,'Başka iş parçacığına kod sıraya koyar','T1055.004'),NtQueueApcThread:A('inject',10,'Başka iş parçacığına kod sıraya koyar','T1055.004'),SetThreadContext:A('inject',6,'Bir iş parçacığının yazmaçlarını değiştirir. Process hollowing’de de kullanılır, debugger’lar ve donanım breakpoint’i kuran araçlar da kullanır; tek başına enjeksiyon kanıtı değildir'),Wow64SetThreadContext:A('inject',6,'Bir iş parçacığının yazmaçlarını değiştirir. Process hollowing’de de kullanılır, debugger’lar ve donanım breakpoint’i kuran araçlar da kullanır; tek başına enjeksiyon kanıtı değildir'),
 NtUnmapViewOfSection:A('inject',15,'Programı boşaltıp yerine kod koyar (process hollowing)','T1055.012'),ZwUnmapViewOfSection:A('inject',15,'Programı boşaltıp yerine kod koyar (process hollowing)','T1055.012'),NtWriteVirtualMemory:A('inject',12,'Başka programın belleğine yazar','T1055'),VirtualProtectEx:A('inject',8,'Başka programın bellek iznini değiştirir','T1055'),OpenProcess:A('recon',2,'Başka bir programa erişim açar (ne yapılacağı sonraki çağrılara bağlı)'),NtMapViewOfSection:A('inject',10,'Bellek bölümünü başka programa eşler','T1055'),
 VirtualProtect:A('obf',1,'Bellek iznini değiştirir. Çoğu programda olur; tek başına zararlı işareti değildir'),VirtualAlloc:A('obf',1,'Bellek ayırır. Neredeyse her programda olur'),
 SetWindowsHookEx:A('key',12,'Klavye/fare kancası kurar','T1056.001'),GetAsyncKeyState:A('key',12,'Tuşlara basılıp basılmadığını okur','T1056.001'),GetKeyboardState:A('key',6,'Tüm klavye durumunu okur','T1056.001'),GetKeyState:A('key',3,'Tuş durumunu okur','T1056.001'),GetRawInputData:A('key',6,'Ham klavye verisi okur','T1056.001'),RegisterRawInputDevices:A('key',4,'Klavyeyi dinlemeye kaydolur','T1056.001'),
 GetForegroundWindow:A('recon',2,'Aktif pencereyi bulur','T1082'),GetWindowText:A('recon',2,'Pencere başlığını okur','T1082'),
 BitBlt:A('screen',6,'Bir çizim alanından diğerine resim kopyalar (kaynak ekransa ekran görüntüsü olur)','T1113'),CreateCompatibleBitmap:A('screen',3,'Ekran için resim oluşturur','T1113'),GdipSaveImageToFile:A('screen',4,'Resmi dosyaya kaydeder','T1113'),PrintWindow:A('screen',4,'Pencerenin görüntüsünü alır','T1113'),
 GetClipboardData:A('clip',4,'Panodaki metni okur. Normal programlar da kullanır; cüzdan adresi kalıplarıyla birlikteyse clipper işaretidir','T1115'),SetClipboardData:A('clip',3,'Panoya metin yazar ("kopyala" düğmesi olan her program kullanır; cüzdan adresi kalıplarıyla birlikteyse adres değiştirme olabilir)','T1115'),AddClipboardFormatListener:A('clip',8,'Pano değişikliklerini izler','T1115'),
 CryptUnprotectData:A('steal',12,'Windows DPAPI şifresini çözer (tarayıcı şifreleri bununla açılır)','T1555.003','Şifrelenmiş Windows verileri (DPAPI)'),
 CredEnumerate:A('steal',12,'Windows kayıtlı kimlik bilgilerini listeler','T1555','Windows Kimlik Bilgileri'),CredRead:A('steal',8,'Windows kayıtlı kimlik bilgisini okur','T1555','Windows Kimlik Bilgileri'),
 LsaRetrievePrivateData:A('steal',10,'Gizli sistem verisini okur','T1555','Windows gizli verileri'),MiniDumpWriteDump:A('steal',12,'Program belleğini döker (lsass şifre dökümü)','T1003.001','Windows oturum şifreleri (LSASS)'),
 RegSetValueEx:A('persist',4,'Kayıt defterine yazar','T1112'),RegSetValue:A('persist',4,'Kayıt defterine yazar','T1112'),RegCreateKeyEx:A('persist',2,'Kayıt anahtarı oluşturur','T1112'),CreateService:A('persist',8,'Windows servisi oluşturur','T1543.003'),StartService:A('persist',3,'Servis başlatır','T1543.003'),
 RegOpenKeyEx:A('recon',1,'Kayıt defteri okur','T1012'),RegQueryValueEx:A('recon',1,'Kayıt defteri değeri okur','T1012'),
 InternetOpen:A('net',4,'İnternet oturumu açar','T1071.001'),InternetOpenUrl:A('net',6,'URL açar','T1071.001'),InternetConnect:A('net',4,'Sunucuya bağlanır','T1071.001'),InternetReadFile:A('net',4,'İnternetten veri okur','T1105'),HttpSendRequest:A('net',4,'HTTP isteği gönderir','T1071.001'),HttpOpenRequest:A('net',3,'HTTP isteği hazırlar','T1071.001'),
 URLDownloadToFile:A('net',12,'İnternetten dosya indirir','T1105'),URLDownloadToCacheFile:A('net',10,'İnternetten dosya indirir','T1105'),WinHttpOpen:A('net',4,'İnternet oturumu açar','T1071.001'),WinHttpConnect:A('net',3,'Sunucuya bağlanır','T1071.001'),WinHttpSendRequest:A('net',4,'HTTP isteği gönderir','T1071.001'),WinHttpReadData:A('net',3,'Sunucudan veri okur','T1105'),
 WSAStartup:A('net',3,'Ağ soketlerini başlatır','T1071'),WSASocket:A('net',4,'Soket açar','T1071'),connect:A('net',3,'Sunucuya bağlanır','T1071'),socket:A('net',2,'Soket açar','T1071'),send:A('net',2,'Veri gönderir','T1041'),recv:A('net',2,'Veri alır','T1071'),gethostbyname:A('net',3,'Alan adını çözer','T1071'),getaddrinfo:A('net',2,'Alan adını çözer','T1071'),curl_easy_perform:A('net',4,'HTTP isteği yapar (libcurl)','T1071.001'),
 CreateProcess:A('exec',4,'Program başlatır','T1106'),ShellExecute:A('exec',5,'Dosya/komut çalıştırır','T1106'),ShellExecuteEx:A('exec',5,'Dosya/komut çalıştırır','T1106'),WinExec:A('exec',8,'Komut çalıştırır','T1106'),system:A('exec',3,'Komut çalıştırır','T1059'),execve:A('exec',4,'Program çalıştırır','T1059.004'),execl:A('exec',4,'Program çalıştırır','T1059.004'),execvp:A('exec',4,'Program çalıştırır','T1059.004'),popen:A('exec',4,'Komut çalıştırır','T1059.004'),CreateProcessAsUser:A('priv',6,'Başka kullanıcı olarak program açar','T1134'),
 IsDebuggerPresent:A('anti',1,'Debugger bağlı mı diye bakar. C/C++ derleyicileri bunu neredeyse her programa kendiliğinden ekler; tek başına zararlı işareti değildir','T1622'),CheckRemoteDebuggerPresent:A('anti',8,'Debugger var mı bakar','T1622'),NtQueryInformationProcess:A('anti',6,'Debugger tespiti için kullanılır','T1622'),NtSetInformationThread:A('anti',8,"Kendini debugger'dan gizler",'T1622'),ptrace:A('anti',8,'Debugger kontrolü / başka işleme müdahale (Linux)','T1622'),RtlSetProcessIsCritical:A('anti',10,'Kendini kritik yapar (kapatılınca mavi ekran)','T1489'),
 AdjustTokenPrivileges:A('priv',3,'Kendi yetkilerinden birini açar (örneğin bilgisayarı yeniden başlatma yetkisi). Hangi yetki açıldığına bakılmalı','T1134'),ImpersonateLoggedOnUser:A('priv',8,'Başka kullanıcı gibi davranır','T1134'),DuplicateTokenEx:A('priv',8,'Başkasının yetkisini kopyalar','T1134'),setuid:A('priv',5,'Kullanıcı kimliğini değiştirir (root)','T1548'),setgid:A('priv',3,'Grup kimliğini değiştirir','T1548'),
 CryptEncrypt:A('crypto',2,'Veri şifreler (normal programlar da kullanır; tek başına fidye işareti değildir)'),CryptGenKey:A('crypto',1,'Şifre anahtarı üretir'),CryptImportKey:A('crypto',1,'Şifre anahtarı yükler'),BCryptEncrypt:A('crypto',2,'Veri şifreler (normal programlar da kullanır; tek başına fidye işareti değildir)'),BCryptDecrypt:A('crypto',3,'Şifre çözer (Chrome AES-GCM şifreleri)','T1555.003'),CryptStringToBinary:A('obf',4,'Base64/hex metni çözer','T1140'),
 NtReadVirtualMemory:A('recon',4,'Başka programın belleğini okur (ReadProcessMemory’nin alt seviye hali). Bellek tarayıcıları, hile araçları ve şifre dökümü araçları kullanır; yazma yapmaz'),ZwReadVirtualMemory:A('recon',4,'Başka programın belleğini okur (alt seviye)'),
 NtSetContextThread:A('inject',6,'Bir iş parçacığının yazmaçlarını değiştirir (SetThreadContext’in alt seviye hali). Hollowing’de de, donanım breakpoint’i kurmada da kullanılır; tek başına enjeksiyon kanıtı değildir'),
 GetThreadContext:A('debug',1,'Bir iş parçacığının yazmaç (register) değerlerini okur. Debugger’lar kullanır'),NtGetContextThread:A('debug',1,'Bir iş parçacığının yazmaç (register) değerlerini okur (alt seviye). Debugger’lar kullanır'),Wow64GetThreadContext:A('debug',1,'32-bit iş parçacığının yazmaçlarını okur'),
 NtCreateDebugObject:A('debug',3,'Debug nesnesi oluşturur (başka programa debugger olarak bağlanmanın ilk adımı)'),NtDebugActiveProcess:A('debug',4,'Çalışan bir programa debugger olarak bağlanır'),DebugActiveProcess:A('debug',4,'Çalışan bir programa debugger olarak bağlanır'),NtDebugActiveProcessStop:A('debug',1,'Debugger bağlantısını bırakır'),DebugActiveProcessStop:A('debug',1,'Debugger bağlantısını bırakır'),
 NtSuspendThread:A('exec',1,'İş parçacığını durdurur'),SuspendThread:A('exec',1,'İş parçacığını durdurur'),NtResumeThread:A('exec',1,'Durdurulmuş iş parçacığını devam ettirir'),ResumeThread:A('exec',1,'Durdurulmuş iş parçacığını devam ettirir'),
 NtGetNextThread:A('recon',2,'Bir programın iş parçacıklarını tek tek gezer'),NtOpenThread:A('recon',1,'Bir iş parçacığına erişim açar'),OpenThread:A('recon',1,'Bir iş parçacığına erişim açar'),NtOpenProcess:A('recon',2,'Başka bir programa erişim açar (alt seviye)'),
 NtAllocateVirtualMemory:A('obf',1,'Bellek ayırır (alt seviye). Başka programda da ayırabilir; tek başına bir şey göstermez'),NtProtectVirtualMemory:A('obf',1,'Bellek iznini değiştirir (alt seviye)'),
 GetComputerNameEx:A('recon',2,'Bilgisayar adını alır','T1082'),gethostname:A('recon',1,'Bilgisayar adını alır','T1082'),RtlGetVersion:A('recon',1,'Windows sürümünü alır','T1082'),GetVersionEx:A('recon',1,'Windows sürümünü alır','T1082'),GetAdaptersAddresses:A('recon',2,'Ağ kartı / IP bilgisi alır','T1016'),
 Module32First:A('recon',1,'Bir programın yüklü modüllerini (DLL) gezer'),Module32Next:A('recon',1,'Bir programın yüklü modüllerini (DLL) gezer'),
 ShowWindow:A('anti',1,'Pencereyi gösterir / gizler'),
 bind:A('net',2,'Bir porta bağlanır (gelen bağlantı için)'),listen:A('rat',5,'Port açıp dışarıdan gelecek bağlantıyı bekler (sunucu / arka kapı)','T1571'),accept:A('rat',3,'Gelen bağlantıyı kabul eder'),htons:A('net',0.5,'Port numarasını ağ biçimine çevirir'),
 CreateToolhelp32Snapshot:A('recon',4,'Çalışan programları listeler','T1057'),Process32First:A('recon',3,'Çalışan programları gezer','T1057'),Process32Next:A('recon',3,'Çalışan programları gezer','T1057'),EnumProcesses:A('recon',3,'Çalışan programları listeler','T1057'),GetComputerName:A('recon',2,'Bilgisayar adını alır','T1082'),GetSystemInfo:A('recon',1,'İşlemci ve bellek aralığı bilgisini alır (çok yaygın)'),GetUserName:A('recon',2,'Kullanıcı adını alır','T1033'),GetAdaptersInfo:A('recon',2,'Ağ kartı bilgisi alır','T1016'),GetVolumeInformation:A('recon',2,'Disk seri numarası (HWID)','T1082'),
 FindFirstFile:A('file',2,'Dosya arar','T1083'),FindNextFile:A('file',1,'Dosya arar','T1083'),DeleteFile:A('file',2,'Dosya siler','T1070.004'),MoveFileEx:A('file',1,'Dosya taşır / yeniden adlandırır (gerekirse yeniden başlatınca). Kurulum programları güncelleme için kullanır'),SetFileAttributes:A('file',1,'Dosya özelliklerini değiştirir (salt okunur, gizli vb.). Çok yaygın; tek başına gizleme kanıtı değildir'),CopyFile:A('file',1,'Dosya kopyalar'),
 GetProcAddress:A('obf',1,'Fonksiyon adresini çalışırken bulur. Normal programlarda da çok yaygın; tek başına bir şey göstermez'),LdrLoadDll:A('obf',5,'DLL’i alt seviyeden yükler (bazı zararlılar izlenmemek için kullanır)'),LoadLibrary:A('obf',1,'DLL yükler. Her programda olur'),LdrGetProcedureAddress:A('obf',5,'API adresini gizlice bulur','T1106'),dlopen:A('obf',2,'Kütüphane yükler','T1106'),dlsym:A('obf',2,'Fonksiyon adresi bulur','T1106'),
 capCreateCaptureWindow:A('rat',12,'Kamerayı açar','T1125'),waveInOpen:A('rat',8,'Mikrofonu açar','T1123'),NtRaiseHardError:A('ransom',10,'Mavi ekran verdirebilir','T1529'),NtLoadDriver:A('rootkit',15,'Çekirdek sürücüsü yükler','T1014'),ZwLoadDriver:A('rootkit',15,'Çekirdek sürücüsü yükler','T1014'),DeviceIoControl:A('rootkit',2,'Sürücüyle / diskle doğrudan konuşur','T1014'),GetLogicalDrives:A('file',2,'Tüm sürücüleri listeler','T1083'),GetDriveType:A('recon',1,'Sürücü türüne bakar (USB, ağ, sabit disk)','T1091'),NetShareEnum:A('recon',3,'Ağ paylaşımlarını listeler (yönetim araçları da kullanır)','T1135'),WNetOpenEnum:A('recon',2,'Ağ kaynaklarını listeler','T1135'),WNetAddConnection2:A('net',3,'Ağ paylaşımına bağlanır (yönetim / yedekleme araçları da kullanır)','T1021.002'),ExitWindowsEx:A('exec',1,'Bilgisayarı kapatır / yeniden başlatır. Kurulum programları "yeniden başlat" adımı için kullanır','T1529'),
 sqlite3_open:A('steal',6,'SQLite veritabanı açar (tarayıcı veritabanları)','T1555.003'),sqlite3_prepare_v2:A('steal',4,'SQL sorgusu hazırlar','T1555.003')};
// .NET çağrıları (IL kodundaki gerçek çağrılar)
const NETAPI=[
 [/ProtectedData::Unprotect/,'steal',12,'DPAPI ile şifreli veriyi çözer (tarayıcı şifreleri)','T1555.003','Şifrelenmiş Windows verileri (DPAPI)'],
 [/AesGcm::Decrypt|GcmBlockCipher|BCryptDecrypt/,'steal',8,'AES-GCM şifre çözme (Chrome v10/v20 şifreleri bu yöntemle açılır)','T1555.003','Tarayıcı şifreleri'],
 [/SQLite(Connection|Command|DataReader)|SqliteConnection|SQLiteHandler/i,'steal',6,'SQLite veritabanı okur (tarayıcı veritabanları)','T1555.003'],
 [/WebClient::(UploadValues|UploadFile|UploadData|UploadString)|HttpClient::(PostAsync|PutAsync)|MultipartFormDataContent::/,'exfil',10,'Sunucuya veri / dosya yükler','T1567'],
 [/WebClient::(DownloadString|DownloadFile|DownloadData|OpenRead)|HttpClient::(GetAsync|GetStringAsync|GetByteArrayAsync|SendAsync)|WebRequest::Create|HttpWebRequest::/,'net',6,'İnternetten veri çeker / istek gönderir','T1105'],
 [/TcpClient::(Connect|\.ctor)|Sockets\.Socket::Connect|SslStream::/,'net',5,'Ham soket bağlantısı (uzaktan kontrol sunucusu)','T1071'],
 [/SmtpClient::Send/,'exfil',10,'E-posta ile veri gönderir','T1048'],
 [/Diagnostics\.Process::Start|ProcessStartInfo::\.ctor/,'exec',5,'Başka program / komut başlatır','T1059'],
 [/Process::(GetProcesses|GetProcessesByName)/,'recon',4,'Çalışan programları listeler','T1057'],
 [/Process::Kill/,'av',4,'Başka programları kapatır','T1562.001'],
 [/RegistryKey::(SetValue|CreateSubKey)/,'persist',5,'Kayıt defterine yazar','T1112'],
 [/Clipboard::(GetText|GetData|ContainsText)/,'clip',8,'Panodaki metni okur','T1115'],[/Clipboard::SetText/,'clip',10,'Panoya yazar (cüzdan adresi değiştirme)','T1115'],
 [/Graphics::CopyFromScreen|Screen::get_PrimaryScreen|Screen::get_AllScreens/,'screen',8,'Ekran görüntüsü alır','T1113'],
 [/Reflection\.Assembly::(Load|LoadFile|LoadFrom|UnsafeLoadFrom)|AppDomain::Load|MethodBase::Invoke|MethodInfo::Invoke|Assembly::get_EntryPoint|Activator::CreateInstance/,'obf',12,'Başka kodu bellekte yükleyip çalıştırır (gizli ikinci aşama)','T1620'],
 [/Convert::FromBase64String/,'obf',4,'Base64 metni çözer','T1140'],
 [/Environment::(get_UserName|get_MachineName|get_OSVersion|get_UserDomainName)|WindowsIdentity::GetCurrent/,'recon',3,'Kullanıcı / bilgisayar bilgisi alır','T1082'],
 [/Environment::(GetFolderPath|ExpandEnvironmentVariables|GetEnvironmentVariable)/,'recon',2,'Kullanıcı klasörlerini bulur (AppData vb.)','T1083'],
 [/ManagementObjectSearcher|ManagementClass::/,'recon',5,'WMI ile donanım/yazılım sorgular','T1047'],
 [/Directory::(GetFiles|EnumerateFiles|GetDirectories|EnumerateDirectories)/,'file',3,'Dosya / klasör arar','T1083'],
 [/File::(Copy|ReadAllBytes|ReadAllText|ReadAllLines|OpenRead)/,'file',2,'Dosya okur / kopyalar','T1005'],
 [/File::(Delete|WriteAllBytes|WriteAllText)|FileInfo::Delete/,'file',2,'Dosya yazar / siler','T1070.004'],
 [/ZipFile::CreateFromDirectory|ZipArchive::CreateEntry|ZipFileExtensions::/,'exfil',6,'Toplananı zip yapar','T1560'],
 [/Marshal::(GetDelegateForFunctionPointer|AllocHGlobal|Copy)/,'inject',4,'Yerel bellek / fonksiyon işaretçisi kullanır','T1106'],
 [/Debugger::(get_IsAttached|IsLogging|Launch)/,'anti',8,'Debugger bağlı mı bakar','T1622'],
 [/WindowsPrincipal::IsInRole/,'priv',3,'Yönetici mi diye bakar','T1033'],
 [/Cryptography\.(Aes|Rijndael|TripleDES|DES|RC2)[A-Za-z]*::|ICryptoTransform::TransformFinalBlock/,'crypto',3,'Şifreleme / şifre çözme yapar','T1027'],
 [/Dns::GetHostAddresses|NetworkInterface::GetAllNetworkInterfaces/,'recon',2,'Ağ bilgisi alır','T1016'],
 [/Telegram\.Bot|TelegramBotClient/,'exfil',12,'Telegram bot kütüphanesi (veriyi Telegram\'a yollar)','T1567'],[/DSharpPlus|Discord\.(Net|Webhook)/,'exfil',10,'Discord kütüphanesi','T1567'],
 [/VideoCaptureDevice|AForge\.Video/,'rat',12,'Kameradan görüntü alır','T1125'],[/NAudio|WaveInEvent/,'rat',10,'Mikrofondan ses kaydeder','T1123'],
 [/Thread::Sleep/,'anti',1,'Bekler (zamanla analiz atlatma olabilir)','T1497.003']];
// Android (DEX) çağrıları
const DEXAPI=[
 [/SmsManager\.(sendTextMessage|sendMultipartTextMessage|sendDataMessage)/,'exfil',15,'Gizlice SMS gönderir','T1582'],
 [/Telephony\$Sms|SmsMessage\.createFromPdu|SmsMessage\.getMessageBody|getDisplayMessageBody/,'steal',12,'Gelen SMS\'leri okur (doğrulama kodları)','T1636.004','SMS mesajları (doğrulama kodları)'],
 [/TelephonyManager\.(getDeviceId|getImei|getSubscriberId|getLine1Number|getSimSerialNumber)/,'recon',6,'Telefon kimliği / numarası okur','T1426'],
 [/ContactsContract/,'steal',8,'Rehberi okur','T1636.003','Telefon rehberi'],[/CallLog/,'steal',8,'Arama geçmişini okur','T1636.002','Arama kayıtları'],
 [/LocationManager\.(requestLocationUpdates|getLastKnownLocation)|FusedLocationProviderClient/,'steal',5,'Konumu takip eder','T1430','Konum'],
 [/PackageManager\.(getInstalledPackages|getInstalledApplications)/,'recon',4,'Yüklü uygulamaları listeler (banka uygulaması arar)','T1418'],
 [/DexClassLoader|InMemoryDexClassLoader|PathClassLoader\.\<init\>/,'obf',12,'Sonradan dışarıdan kod yükler (gizli ikinci aşama)','T1407'],
 [/Runtime\.exec|ProcessBuilder\.start/,'exec',6,'Kabuk komutu çalıştırır','T1059.004'],
 [/AccessibilityService\.(performGlobalAction|dispatchGesture)|AccessibilityNodeInfo\.performAction/,'rat',12,'Kullanıcı yerine ekrana dokunur / tıklar','T1453'],
 [/MediaProjection|ImageReader\.acquireLatestImage|createVirtualDisplay/,'screen',10,'Ekranı kaydeder','T1513'],
 [/MediaRecorder\.setAudioSource|AudioRecord\.startRecording/,'rat',8,'Mikrofondan kayıt alır','T1429'],[/Camera\.open|CameraManager\.openCamera/,'rat',8,'Kamerayı açar','T1512'],
 [/WindowManager\.addView/,'rat',6,'Ekran üstüne pencere çizer (sahte giriş ekranı olabilir)','T1417.002'],
 [/DevicePolicyManager\.(lockNow|wipeData|resetPassword)/,'ransom',12,'Cihazı kilitler / siler','T1486'],
 [/ClipboardManager\.(getPrimaryClip|setPrimaryClip)/,'clip',8,'Panoyu okur / değiştirir','T1414'],
 [/PackageManager\.setComponentEnabledSetting/,'anti',8,'Uygulama simgesini gizler','T1628.001'],
 [/NotificationListenerService\.getActiveNotifications|StatusBarNotification\.getNotification/,'steal',10,'Bildirimleri okur','T1517','Bildirimler (2FA kodları)'],
 [/okhttp3\.OkHttpClient|HttpURLConnection\.connect|retrofit2/,'net',3,'İnternete bağlanır','T1071.001'],
 [/WebView\.addJavascriptInterface/,'exec',4,'Web sayfasına uygulama fonksiyonu açar','T1059.007'],
 [/android\.util\.Base64\.decode/,'obf',3,'Base64 çözer','T1140'],
 [/javax\.crypto\.Cipher\.(getInstance|doFinal)/,'crypto',2,'Şifreleme / şifre çözme','T1027']];
// dil / derleyici / paketleyici tespiti
const LANG=[
 ['Python (PyInstaller)',/PyInstaller|_MEIPASS|pyi-runtime|PYZ-00\.pyz/i,'PyInstaller ile EXE\'ye çevrilmiş Python. İçindeki betikler bu araçta çıkarıldı; tam kaynak için pycdc kullan.'],
 ['Python',/python3\d{1,2}\.dll|Py_Initialize|libpython3/,'Python yorumlayıcısı gömülü.'],
 ['Python (Nuitka)',/nuitka/i,'Nuitka ile makine koduna çevrilmiş Python.'],
 ['Go',/Go build ID|runtime\.goexit|go\.buildid/,'Go dili. GoReSym ile fonksiyon adları geri alınabilir.'],
 ['Rust',/rustc\/[0-9a-f]{8}|core::panicking|\.cargo\\registry|\.cargo\/registry/,'Rust dili.'],
 ['Delphi / Pascal',/Embarcadero|Borland\\+Delphi|TApplication|SOFTWARE\\Borland/,'Delphi. IDR ile incelenebilir.'],
 ['Visual Basic 6',/MSVBVM60|VB5!/,'Eski Visual Basic 6.'],
 ['AutoIt',/AU3!|AutoIt v3|AutoIt3/,'AutoIt betiği EXE\'ye gömülmüş. AutoIt-Ripper ile çıkarılır.'],
 ['Nim',/\bnimMain|fatal\.nim|nimGC/,'Nim dili.'],
 ['Zig',/\bzig\b.*std|zig_probe_stack/i,'Zig dili.'],
 ['NSIS kurulum',/Nullsoft|NSIS Error/,'NSIS kurulum paketi. 7-Zip ile açılır.'],
 ['Inno Setup kurulum',/Inno Setup/,'Inno Setup paketi. innoextract ile açılır.'],
 ['Electron / Node.js',/app\.asar|Electron Framework|electron\.asar/,'Electron uygulaması. resources/app.asar içindeki JavaScript asıl koddur.'],
 ['Node.js (pkg)',/pkg\/prelude|PAYLOAD_POSITION/,'pkg ile EXE\'ye çevrilmiş Node.js.'],
 ['C / C++ (MSVC)',/VCRUNTIME\d+|MSVCP\d+|MSVCR\d+|\.CRT\$X|Microsoft \(R\) Optimizing/i,'Microsoft Visual C/C++.'],
 ['C / C++ (MinGW / GCC)',/libgcc|mingw|GCC: \(/i,'GCC / MinGW ile derlenmiş C/C++.'],
 ['C / C++ (Clang)',/clang version/i,'Clang ile derlenmiş C/C++.'],
 ['Java',/META-INF\/MANIFEST\.MF|java\/lang\/Object/,'Java. JD-GUI / Recaf ile açılır.'],
 ['Kotlin',/kotlin\/jvm\/internal|Lkotlin\//,'Kotlin.'],
 ['Flutter (Dart)',/libflutter\.so|libapp\.so|flutter_assets/,'Flutter/Dart. Kod libapp.so içinde derlenmiş.'],
 ['React Native',/index\.android\.bundle|com\.facebook\.react/,'React Native: JavaScript kodu assets/index.android.bundle içinde.'],
 ['Xamarin (.NET)',/libmonodroid|Xamarin\./,'Xamarin: C# kodu assemblies/*.dll içinde.'],
 ['Unity',/libil2cpp\.so|libunity\.so|UnityEngine/,'Unity oyun motoru.'],
 ['Cordova (HTML/JS)',/cordova\.js|org\.apache\.cordova/,'Cordova: kod assets/www içinde.'],
 ['B4A (Basic4Android)',/anywheresoftware\.b4a/,'Basic4Android.'],
 ['UPX paketleyici',/UPX!/,'UPX ile paketlenmiş. "upx -d" ile açılır.'],
 ['VMProtect',/VMProtect|\.vmp0/,'VMProtect ile korunmuş: kod sanallaştırılmış.'],
 ['Themida / WinLicense',/Themida|WinLicense/,'Themida ile korunmuş.'],
 ['ConfuserEx (.NET koruma)',/ConfuserEx|Confuser\.Core/,'ConfuserEx: de4dot ile temizlenebilir.'],
 ['PS2EXE (PowerShell → EXE)',/PS2EXE/i,'PowerShell betiği EXE\'ye gömülmüş.'],
 ['Bat → EXE',/bat2exe|BatToExe/i,'Batch betiği EXE\'ye gömülmüş.']];
const PACK={UPX0:'UPX',UPX1:'UPX',UPX2:'UPX','.aspack':'ASPack','.adata':'ASPack','.vmp0':'VMProtect','.vmp1':'VMProtect','.vmp2':'VMProtect','.themida':'Themida','.winlice':'WinLicense','.MPRESS1':'MPRESS','.MPRESS2':'MPRESS','.petite':'Petite','.nsp0':'NsPack','.nsp1':'NsPack','.enigma1':'Enigma','.enigma2':'Enigma','PEC2':'PECompact','.packed':'Bilinmeyen paketleyici','.yP':'Y0da','.taz':'PESpin','.spack':'Simple Pack'};
Object.setPrototypeOf(API,null);Object.setPrototypeOf(MT,null);Object.setPrototypeOf(CATS,null);Object.setPrototypeOf(PACK,null);
return{TAC,MT,CATS,RULES,API,NETAPI,DEXAPI,LANG,PACK};
})();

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

// ---------- zararlı türü profilleri: her tür için ayrı derin inceleme ----------
const PROFILE=(()=>{
const COMMON_EXT=new Set('exe dll txt doc docx xls xlsx ppt pptx pdf jpg jpeg png gif bmp zip rar 7z gz tar mp3 mp4 avi mkv mov wav sql mdb accdb db sqlite csv xml json html htm php js py java cpp c cs h psd ai dwg vmdk vhd vhdx bak odt ods odp rtf msg pst eml key pem pfx cer kdbx wallet dat log ini cfg sys lnk bat cmd ps1 vbs iso img jar apk'.split(' '));
const TYPES=[
 ['ransom','Fidye yazılımı','Dosyaları şifreleyip açmak için para ister.'],
 ['stealer','Bilgi hırsızı (stealer)','Şifre, çerez, cüzdan ve hesapları çalıp saldırgana yollar.'],
 ['rat','Uzaktan erişim truvası (RAT / backdoor)','Saldırgana cihaz üzerinde uzaktan tam kontrol verir.'],
 ['banker','Bankacılık truvası','Banka girişlerini, SMS kodlarını ve kart bilgilerini hedefler.'],
 ['keylogger','Keylogger','Basılan her tuşu kaydeder.'],
 ['spyware','Casus yazılım','Ekran, kamera, mikrofon, pano ve konumu izler.'],
 ['miner','Kripto madenci','İşlemci/ekran kartı gücüyle gizlice kripto kazar.'],
 ['clipper','Clipper','Kopyalanan cüzdan adresini saldırganınkiyle değiştirir.'],
 ['downloader','İndirici / dropper','Asıl zararlıyı indirir veya içinden çıkarıp çalıştırır.'],
 ['injector','Enjektör / loader','Kodunu başka programların içine yerleştirip onların adına çalıştırır.'],
 ['worm','Solucan (worm)','Kendini USB, ağ veya e-postayla başka cihazlara kopyalar.'],
 ['ddos','DDoS botu / botnet','Komut alıp başka sistemlere saldırı trafiği gönderir.'],
 ['rootkit','Rootkit','Çekirdek seviyesinde kendini ve diğer zararlıları gizler.'],
 ['wiper','Wiper (veri yok edici)','Disk ve dosyaları geri dönülmez şekilde siler.'],
 ['adware','Reklam yazılımı / tarayıcı korsanı','Tarayıcıyı ele geçirir, reklam gösterir veya tıklatır.']];
function build(res,findings,S,ioc){
 const live=findings.filter(f=>!f.dead);const W=(pred,arr=live)=>arr.filter(pred).reduce((a,f)=>a+(f.ew??f.w)*(f.api&&f.hits.every(h=>h.src==='imp'||h.src==='str')?0.5:1),0);
 const SYSA={GetUserName:'Kullanıcı adı',GetComputerName:'Bilgisayar adı',GetComputerNameEx:'Bilgisayar adı',gethostname:'Bilgisayar adı',RtlGetVersion:'Windows sürümü',GetVersionEx:'Windows sürümü',GetAdaptersInfo:'IP / ağ bilgisi',GetAdaptersAddresses:'IP / ağ bilgisi',GetSystemMetrics:'Ekran çözünürlüğü',GlobalMemoryStatusEx:'RAM'};
 const has=re=>live.some(f=>re.test(f.key+' '+f.t));
 // metin havuzu
 const pool=[];for(const s of S)pool.push({t:s.s,loc:{off:s.origin?undefined:s.off,origin:s.origin,enc:s.enc}});
 for(const k of res.srcOrder){const src=res.sources[k];if(src.kind==='temizlenmiş')continue;src.lines.forEach((l,i)=>{if(l.trim()&&!(src.flow&&src.flow.dead.has(i+1))&&!src.allDead)pool.push({t:l,loc:{file:k,line:i+1}})})}
 const find=(re,max=60,map)=>{const out=new Map();for(const p of pool){if(out.size>=max)break;re.lastIndex=0;let m;if(re.global){while((m=re.exec(p.t))&&out.size<max){const v=map?map(m):m[0];if(v&&!out.has(v))out.set(v,p.loc);if(!m[0].length)re.lastIndex++}}else if((m=p.t.match(re))){const v=map?map(m):m[0];if(v&&!out.has(v))out.set(v,p.loc)}}return[...out].map(([v,loc])=>({v,loc}))};
 const deadLoc=l=>{if(!l||!l.file)return false;const s=res.sources[l.file];return !!(s&&(s.allDead||s.flow&&s.flow.dead.has(l.line)))};ioc=Object.fromEntries(Object.entries(ioc).map(([k,v])=>[k,v.filter(([,l])=>!deadLoc(l))]));
 const fk=re=>live.filter(f=>re.test(f.key+' '+f.t+' '+f.c));
 const P={};const CORE={stealer:['steal'],ransom:['ransom'],rat:['rat'],miner:['miner'],keylogger:['key'],clipper:['clip'],spyware:['screen','key','clip'],injector:['inject'],worm:['worm'],ddos:['ddos'],rootkit:['rootkit'],wiper:['wiper'],adware:['adware'],banker:['bank']};
 // --- fidye
 {const exts=new Map();for(const p of pool){const m=p.t.match(/\.(?:[a-z0-9]{2,5})\b/gi);if(!m)continue;const ok=m.map(x=>x.slice(1).toLowerCase()).filter(x=>COMMON_EXT.has(x));if(ok.length>=3||(p.t.trim().length<=8&&ok.length===1&&/^\*?\.[a-z0-9]{2,5}$/i.test(p.t.trim())))for(const e of ok)if(!exts.has(e))exts.set(e,p.loc)}
  const appended=find(/^\.(?!(?:exe|dll|txt|log|tmp|dat|ini|cfg|bak|lnk)$)[a-z0-9_-]{4,16}$/i,20).filter(x=>!COMMON_EXT.has(x.v.slice(1).toLowerCase())&&/crypt|lock|enc|ransom|pay|[0-9]/i.test(x.v));
  const RW=/encrypted|decrypt|bitcoin|\bbtc\b|ransom|payment|\bpay\b|tor browser|\.onion|your (files|documents|data)|recover|restore|unique (key|id)|deadline|şifrelendi|ödeme|fidye|kurtarma/gi;const notes=pool.filter(p=>{if(p.t.length<50||/^\s*(#|\/\/|')/.test(p.t))return false;const m=p.t.match(RW);return m&&new Set(m.map(x=>x.toLowerCase())).size>=3&&/bitcoin|\bbtc\b|ransom|payment|\bpay\b|tor browser|\.onion|deadline|şifrelendi|ödeme|fidye|your (files|documents|data)/i.test(p.t)}).slice(0,6).map(p=>({v:p.t.slice(0,1500),loc:p.loc}));
  const noteFiles=find(/\b[\w-]*(README|DECRYPT|RESTORE|HOW_TO|RECOVER|HELP_|_HELP|READ_ME|INSTRUCTION)[\w-]*\.(txt|html?|hta|rtf)\b/gi,15);
  const excl=find(/\b(Windows|Program Files(?: \(x86\))?|ProgramData|\$Recycle\.Bin|System Volume Information|Boot|AppData|Intel|PerfLogs|Tor Browser|Mozilla|Google)\b/g,20);
  const kills=find(/(?:taskkill[^\n]{0,20}\/im\s+|net\s+stop\s+|sc(?:\.exe)?\s+stop\s+|Stop-Service\s+(?:-Name\s+)?)["']?([\w.$-]+)/gi,40,m=>m[1]);
  const crypto=[];for(const [re,n] of [[/\bAES\b|Rijndael|AesManaged|AesGcm|BCRYPT_AES/i,'AES (simetrik)'],[/\bRSA\b|RSACryptoServiceProvider|BEGIN (RSA )?PUBLIC KEY|<RSAKeyValue>/i,'RSA (açık anahtar)'],[/ChaCha|Salsa20/i,'ChaCha20 / Salsa20'],[/Curve25519|ECDH|secp256/i,'Eliptik eğri (ECDH)'],[/CryptEncrypt|BCryptEncrypt/,'Windows CryptoAPI ile şifreleme']]){const m=pool.find(p=>re.test(p.t));if(m)crypto.push({v:n,loc:m.loc})}
  const pay=[...ioc.wallet.map(([v,l])=>({v,loc:l})),...ioc.domain.filter(([v])=>/\.onion$/.test(v)).map(([v,l])=>({v,loc:l})),...ioc.email.map(([v,l])=>({v,loc:l})),...find(/\b[0-9A-F]{76}\b/g,5).map(x=>({v:'Tox ID: '+x.v,loc:x.loc}))];
  const drives=find(/GetLogicalDrives|FindFirstFile|EnumerateFiles|Get-ChildItem[^\n]*-Recurse|os\.walk|Directory\.GetFiles/g,6);
  const rcore=W(f=>f.c==='ransom')+(notes.length?15:0)+(appended.length?6:0);P.ransom={score:(rcore+(exts.size>=12&&(drives.length||crypto.length)?12:0)+(crypto.length&&(exts.size>=8&&drives.length||notes.length)?8:0))*(rcore?1:0.5),
   facts:[['Hedeflediği dosya türleri ('+exts.size+')',[...exts].slice(0,80).map(([v,loc])=>({v:'.'+v,loc})),exts.size?'Bu uzantılardaki dosyaları şifreleyecek.':''],['Dosyalara ekleyeceği uzantı',appended],['Dokunmayacağı klasörler',excl,'Sistem çalışmaya devam etsin diye bu klasörlere dokunmaz.'],['Fidye notu dosyası',noteFiles],['Fidye notu metni',notes],['Ödeme / iletişim bilgisi',pay],['Şifreleme yöntemi',crypto],['Kapatacağı servis / programlar',kills,'Açık dosyaları kilitlemek için veritabanı, yedekleme ve ofis programlarını kapatır.'],['Dosya arama yöntemi',drives]],
   related:fk(/^r\d+.*(ransom|wiper)|yedek|fidye|kapatma|CryptEncrypt|BCryptEncrypt|shadow/i)}}
 // --- stealer
 {const groups={};for(const f of live)if(f.st){const g=/Tarayıcı|Firefox|çerez|kart/i.test(f.st)?'Tarayıcılar':/cüzdan|Cüzdan|kelime/i.test(f.st)?'Kripto cüzdanları':/Discord|Telegram|Steam|Roblox|Oyun/i.test(f.st)?'Uygulama hesapları':/SMS|Rehber|Arama|Konum|Bildirim/i.test(f.st)?'Telefon verileri':'Sistem ve diğer';(groups[g]=groups[g]||new Set()).add(f.st)}
  const browsers=find(/\b(Chrome|Edge|Brave|Opera(?: GX)?|Vivaldi|Yandex|Firefox|Chromium|Epic Privacy|Thorium|Waterfox|Librewolf|Iridium|CentBrowser|Comodo Dragon)\b/g,20);
  const send=[...ioc.webhook.map(([v,l])=>({v,loc:l})),...fk(/exfil/).map(f=>({v:f.t,loc:f.hits[0]}))];
  const SYSL=k=>{k=k.toLowerCase().replace(/\s+/g,' ');return /hwid|machineguid/.test(k)?'Donanım kimliği (HWID)':/computername/.test(k)?'Bilgisayar adı':/username/.test(k)?'Kullanıcı adı':/version/.test(k)?'Windows sürümü':k==='systeminfo'?'Sistem bilgisi (systeminfo)':/ip/.test(k)?'IP / konum':/screen/.test(k)?'Ekran çözünürlüğü':k==='gpu'?'Ekran kartı':k==='cpu'?'İşlemci':k==='ram'?'RAM':/antivirus/.test(k)?'Yüklü antivirüs':'Yüklü programlar'};
  const sysinfo=[];{const seen=new Set();for(const f of live)if(f.api&&SYSA[f.t]&&!seen.has(SYSA[f.t])){seen.add(SYSA[f.t]);sysinfo.push({v:SYSA[f.t],loc:f.hits[0]})}{const g=live.find(f=>f.api&&f.t==='gethostname'),ad=live.find(f=>f.api&&/^(getaddrinfo|gethostbyname)$/.test(f.t));if(g&&ad&&!seen.has('IP adresi')){seen.add('IP adresi');sysinfo.push({v:'IP adresi',loc:ad.hits[0]})}}for(const x of find(/\b(HWID|MachineGuid|ComputerName|UserName|Windows Version|OSVersion|systeminfo|ipinfo|ip-api|Screen ?Resolution|GPU|CPU|RAM|Antivirus|AntiVirusProduct|installed (apps|programs)|Uninstall)\b/gi,20,m=>SYSL(m[0])))if(!seen.has(x.v)){seen.add(x.v);sysinfo.push(x)}}
  P.stealer={score:W(f=>f.c==='steal')+(W(f=>f.c==='exfil')>=10?10:0),facts:[...Object.entries(groups).map(([g,set])=>[g,[...set].map(v=>({v}))]),['Taradığı tarayıcılar',browsers],['Çaldığını gönderdiği yer',send],['Topladığı sistem bilgileri',sysinfo]],related:fk(/^r\d+|api:|net:|dex:/).filter(f=>f.c==='steal'||f.c==='exfil')}}
 // --- RAT
 {const CMDS=['shell','cmd','exec','execute','screenshot','screen','webcam','camera','mic','microphone','keylog','keylogger','upload','download','getfile','sendfile','dir','ls','cd','processlist','proclist','kill','killprocess','reboot','restart','shutdown','uninstall','update','persist','info','sysinfo','getinfo','ping','pong','msgbox','openurl','visit','ddos','stop','clipboard','passwords','cookies','hvnc','rdp','socks','proxy','reverse','elevate','uac','startup'];
  const cmdSet=new Set(CMDS);const cmds=new Map();for(const p of pool){const t=p.t.trim().toLowerCase().replace(/^[\/!.]/,'');if(t.length<=16&&cmdSet.has(t)&&!cmds.has(t))cmds.set(t,p.loc);if(p.loc.file)for(const m of p.t.matchAll(/["'][\/!.]?([a-z_]{2,16})["']/gi)){const v=m[1].toLowerCase();if(cmdSet.has(v)&&!cmds.has(v))cmds.set(v,p.loc)}}
  const c2=[...ioc.ip.map(([v,l])=>({v,loc:l})),...ioc.url.filter(([v])=>!/discord|telegram|github|microsoft|google/i.test(v)).map(([v,l])=>({v,loc:l})),...find(/\b(?:[a-z0-9-]+\.)+[a-z]{2,10}:\d{2,5}\b/g,15),...find(/\(\s*["']((?:[\w-]+\.)+[\w-]+|\d{1,3}(?:\.\d{1,3}){3})["']\s*,\s*(\d{2,5})\s*\)/g,10,m=>m[1]+':'+m[2])];
  const fam=find(/\b(AsyncRAT|njRAT|Quasar|DcRat|Remcos|NanoCore|DarkComet|XWorm|Venom|Warzone|AveMaria|NetWire|Gh0st|PoisonIvy|Orcus|BitRAT|SpyNote|AhMyth|Cerberus|Agent ?Tesla|RedLine|Vidar|Raccoon|Lumma|Formbook|LokiBot|Emotet|QakBot|IcedID|CobaltStrike|Sliver|Mythic|meterpreter)\b/gi,10);
  if(cmds.size>=5&&!live.some(f=>f.key==='ratcmd'))res._ratcmd=[...cmds.keys()];
  P.rat={score:W(f=>f.c==='rat')+(cmds.size>=5?Math.min(20,cmds.size*2):0)+(fam.length?10:0)+(W(f=>f.c==='net')>=8&&W(f=>f.c==='exec')>=8?6:0),facts:[['Bilinen zararlı aile adı',fam],['Uzaktan komut listesi ('+cmds.size+')',[...cmds].map(([v,loc])=>({v,loc})),cmds.size>=5?'Saldırganın gönderebileceği komutların adları kodda duruyor.':''],['Komuta-kontrol sunucusu (C2) adayları',c2.slice(0,30)],['Kalıcılık yöntemi',fk(/./).filter(f=>f.c==='persist').map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>['rat','net','exec','persist'].includes(f.c))}}
 // --- banker
 {const targets=find(/com\.(akbank|garanti\w*|ykb\w*|ziraat\w*|isbank\w*|vakifbank\w*|halkbank\w*|denizbank\w*|finansbank\w*|teb\w*|ingbank\w*|kuveytturk\w*|albarakaturk\w*|enpara\w*|papara\w*|paypal\w*|binance\w*|coinbase\w*|revolut\w*)[\w.]*|\b\w*bank\w*\.com(\.tr)?\b/gi,40);
  P.banker={score:W(f=>f.c==='bank')+(targets.length>=3?12:0)+W(f=>/SMS|Erişilebilirlik|Üste çizme|Bildirim/.test(f.t))*0.6,facts:[['Hedef banka / finans uygulamaları',targets],['Web inject / form yakalama izleri',fk(/./).filter(f=>f.c==='bank').map(f=>({v:f.t,loc:f.hits[0]}))],['SMS / bildirim yakalama',fk(/SMS|Bildirim/).map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>f.c==='bank'||/SMS|Erişilebilirlik|Üste çizme|Bildirim|WindowManager/.test(f.t))}}
 // --- keylogger
 {const logs=find(/[\w%$\\\/.:-]*(key|log|klg)[\w-]*\.(txt|log|dat)\b/gi,10);
  const kh=live.filter(f=>f.c==='key');const khl=new Set(kh.flatMap(f=>f.hits.map(h=>(h.file||'')+(h.line||h.off)))).size;
  P.keylogger={score:W(f=>f.c==='key')+(kh.length&&logs.length?10:0)+(khl>=2?6:0)+(kh.length&&W(f=>f.c==='exfil')?5:0)+(kh.length&&/pynput|keyboard|SetWindowsHook|GetAsyncKeyState/i.test(kh.map(f=>f.t+(f.hits[0]&&f.hits[0].ctx)).join(' '))?6:0),facts:[['Tuşları yakalama yöntemi',fk(/./).filter(f=>f.c==='key').map(f=>({v:f.t+(f.ctx?' ('+f.ctx.label+')':''),loc:f.hits[0]}))],['Kayıt dosyası',logs],['Kayıtları gönderme yolu',fk(/./).filter(f=>f.c==='exfil').map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>f.c==='key'||f.c==='exfil')}}
 // --- spyware
 P.spyware={score:W(f=>f.c==='screen')*(W(f=>['exfil','persist','key','rat'].includes(f.c))?1:0.5)+W(f=>f.c==='clip')*0.5+W(f=>/Kamera|mikrofon|Konum|geçmişi/i.test(f.t))+(W(f=>f.c==='recon')>=8?5:0),facts:[['İzlediği şeyler',live.filter(f=>['screen','clip','key'].includes(f.c)||/Kamera|mikrofon|Konum|geçmişi/i.test(f.t)).map(f=>({v:f.t,loc:f.hits[0]}))],['Topladığı sistem bilgileri',[...new Map(fk(/./).filter(f=>f.c==='recon'&&(!f.api||SYSA[f.t]||/^T10(82|33|16|57)/.test(f.m||''))).map(f=>[(f.api&&SYSA[f.t])||f.t,{v:(f.api&&SYSA[f.t])||f.t,loc:f.hits[0]}])).values()]]],related:live.filter(f=>['screen','clip','recon'].includes(f.c)||/Kamera|mikrofon|Konum/i.test(f.t))};
 // --- miner
 {const pools=[...ioc.url.filter(([v])=>/stratum|pool|nanopool|nicehash|2miners|f2pool|hashvault|herominers/i.test(v)).map(([v,l])=>({v,loc:l})),...find(/\b[\w.-]*(pool|mine|xmr|nanopool|nicehash|2miners|f2pool|hashvault|herominers)[\w.-]*\.(com|org|net|io|fr|me|pro)(:\d{2,5})?\b/gi,10)];
  const algo=find(/(?:-a|--algo)[ =]?(rx\/0|cn\/\w+|kawpow|ethash|etchash|randomx|ghostrider|autolykos)|\b(RandomX|CryptoNight|KawPow|Ethash|Autolykos)\b/gi,6);
  const args=find(/--(?:cpu-max-threads-hint|donate-level|max-cpu-usage|background|cpu-priority|no-color|tls|nicehash|coin)[= ]?[\w.]*/gi,12);
  const wal=ioc.wallet.map(([v,l])=>({v,loc:l}));const hide=find(/\b(Taskmgr\.exe|taskmgr|ProcessHacker|procexp|perfmon|resmon)\b/gi,8);
  P.miner={score:W(f=>f.c==='miner')+(pools.length?10:0)+((algo.length?6:0)+(args.length?6:0))*(W(f=>f.c==='miner')||pools.length?1:0.25),facts:[['Madencilik havuzu',pools],['Ödeme cüzdanı',wal],['Algoritma',algo],['Madenci ayarları',args],['Görev yöneticisi açılınca durma (gizlenme)',hide,'Bu programlar açılınca kazımayı durdurup fark edilmemeye çalışır.']],related:live.filter(f=>f.c==='miner'||f.c==='anti')}}
 // --- clipper
 {const rx=find(/[\^(\[]*(?:bc1|\[13\]|\(bc1\|\[13\]\)|0x\[a-fA-F0-9\]|T\[A-Za-z1-9\]|4\[0-9AB\]|L\[a-km-zA-HJ-NP-Z1-9\]|D\{1\}|X\[1-9A-HJ-NP-Za-km-z\])[^\s"']{4,}/g,20).filter(x=>/[\[\^{\\]/.test(x.v));
  P.clipper={score:W(f=>f.c==='clip')+(rx.length?(W(f=>f.c==='clip')?15:4):0)+(ioc.wallet.length&&W(f=>f.c==='clip')?10:0),facts:[['Cüzdan adresi tanıma kalıpları (regex)',rx,'Kopyalanan metnin cüzdan adresi olup olmadığını bu kalıplarla anlıyor.'],['Yerine koyacağı saldırgan adresleri',ioc.wallet.map(([v,l])=>({v,loc:l}))],['Pano erişimi',fk(/./).filter(f=>f.c==='clip').map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>f.c==='clip')}}
 // --- downloader
 {const dl=ioc.url.filter(([v])=>/\.(exe|dll|ps1|bat|cmd|vbs|js|hta|msi|bin|dat|zip|jar|scr|sh|elf|apk)(\?|$)|\/raw\/|pastebin|cdn\.discordapp|transfer\.sh|github\w*\.com\/.*\/(releases|raw)/i.test(v)).map(([v,l])=>({v,loc:l}));
  const drop=find(/(?:%(?:TEMP|TMP|APPDATA|LOCALAPPDATA|PROGRAMDATA|PUBLIC)%|\$env:(?:TEMP|APPDATA|LOCALAPPDATA|ProgramData)|\\AppData\\(?:Local|Roaming)|\\ProgramData|\/tmp|\/dev\/shm|\/var\/tmp)[\\\/][^\s"'<>|*?]{2,120}\.(?:exe|dll|ps1|bat|vbs|js|scr|bin|sh|elf)\b/gi,20);
  const emb=res.entries.filter(e=>/program|Windows programı|ELF/.test(e.kind)).map(e=>({v:e.path+' ('+Math.round((e.size||0)/1024)+' KB)'}));
  P.downloader={score:W(f=>f.c==='net')*(dl.length||drop.length||emb.length||live.some(f=>f.m==='T1105')?0.7:0.25)+(dl.length?10:0)+(drop.length?8:0)+(emb.length?12:0)+W(f=>/indir|İndirip|b64exe|b64mz|embpe|xormz/.test(f.key+f.t)),facts:[['İndireceği dosyalar',dl],['Diske bırakacağı dosyalar',drop],['İçinde taşıdığı gizli programlar',emb],['Çalıştırma yöntemi',fk(/./).filter(f=>f.c==='exec').map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>f.c==='net'||f.c==='exec'||/embpe|b64exe|b64mz|xormz/.test(f.key))}}
 // --- injector
 {const apis=new Set(live.filter(f=>f.api).map(f=>f.t));const chain=['OpenProcess','VirtualAllocEx','WriteProcessMemory','CreateRemoteThread'].filter(a=>apis.has(a)||apis.has(a+'Ex'));
  const holl=['CreateProcess','NtUnmapViewOfSection','ZwUnmapViewOfSection','SetThreadContext','Wow64SetThreadContext','ResumeThread'].filter(a=>apis.has(a));
  const targets=find(/\b(explorer|svchost|notepad|RegAsm|RegSvcs|vbc|MSBuild|InstallUtil|AppLaunch|aspnet_compiler|cvtres|dllhost|rundll32|werfault|cmd|calc|conhost|lsass|winlogon|chrome|msedge|firefox)\.exe\b/gi,20);
  const has=a=>apis.has(a);const tech=[];if((has('VirtualAllocEx')||has('NtAllocateVirtualMemory'))&&(has('WriteProcessMemory')||has('NtWriteVirtualMemory'))&&['CreateRemoteThread','CreateRemoteThreadEx','NtCreateThreadEx','RtlCreateUserThread','QueueUserAPC','NtQueueApcThread'].some(has))tech.push({v:'Klasik enjeksiyon: '+['OpenProcess','VirtualAllocEx','WriteProcessMemory','CreateRemoteThread','NtCreateThreadEx','QueueUserAPC'].filter(has).join(' → ')});if((has('NtUnmapViewOfSection')||has('ZwUnmapViewOfSection'))&&(has('WriteProcessMemory')||has('NtWriteVirtualMemory'))&&(has('SetThreadContext')||has('Wow64SetThreadContext')||has('NtSetContextThread')))tech.push({v:'Process hollowing: '+holl.concat(['WriteProcessMemory']).filter(has).join(' → ')});if(apis.has('QueueUserAPC')||apis.has('NtQueueApcThread'))tech.push({v:'APC enjeksiyonu (QueueUserAPC)'});if(live.some(f=>/RunPE|Reflective/i.test(f.ctx||'')||/Kod enjeksiyonu izleri/.test(f.t)))tech.push({v:'RunPE / reflective yükleme izi'});if(live.some(f=>/Reflection\.Assembly|bellekte yükleyip/.test((f.d||'')+f.t)))tech.push({v:'.NET bellekte yükleme (Assembly.Load)'});
  P.injector={score:tech.length?W(f=>f.c==='inject')+10+(targets.length?6:0):W(f=>f.c==='inject')*0.4,facts:[['Kullandığı teknik',tech],['Hedef programlar',targets,'Kodunu bu güvenilir programların içine gizleyip onlar gibi çalışır.'],['İlgili API çağrıları',live.filter(f=>f.c==='inject').map(f=>({v:f.t+' — '+(f.d||''),loc:f.hits[0]}))]],related:live.filter(f=>f.c==='inject'||/Assembly|bellekte/.test(f.t+(f.d||'')))}}
 // --- solucan, ddos, rootkit, wiper, adware
 P.worm={score:W(f=>f.c==='worm'),facts:[['Yayılma yöntemleri',live.filter(f=>f.c==='worm').map(f=>({v:f.t,loc:f.hits[0]}))],['Autorun içeriği',find(/^\s*(open|shellexecute|action|icon|label)\s*=.*$/gim,10)],['Kendini kopyalama',find(/Copy-Item[^\n]*\$MyInvocation|shutil\.copy[^\n]*(__file__|sys\.argv)|CopyFile\w*|\bcopy\s+%0\b/gi,8)]],related:live.filter(f=>f.c==='worm')};
 P.ddos={score:W(f=>f.c==='ddos'),facts:[['Saldırı türleri',find(/\b(udp|syn|ack|http|tcp|icmp|dns|gre|vse|std|slowloris|get|post)[ _-]?flood\b|\battack_\w+|\bslowloris\b/gi,20)],['Komut sunucusu adayları',ioc.ip.map(([v,l])=>({v,loc:l})).concat(find(/\b(?:[a-z0-9-]+\.)+[a-z]{2,10}:\d{2,5}\b/g,10))],['İlgili izler',live.filter(f=>f.c==='ddos').map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>f.c==='ddos'||f.c==='net')};
 P.rootkit={score:W(f=>f.c==='rootkit'),facts:[['Sürücü dosyaları',find(/\b[\w-]+\.sys\b/gi,15).filter(x=>!/^(ntoskrnl|hal|win32k|ndis|tcpip|fltmgr)\.sys$/i.test(x.v))],['Gizlenme teknikleri',live.filter(f=>f.c==='rootkit').map(f=>({v:f.t,loc:f.hits[0]}))]],related:live.filter(f=>f.c==='rootkit')};
 P.wiper={score:W(f=>f.c==='wiper')+(W(f=>/Yedekleri/.test(f.t))&&W(f=>f.c==='wiper')?6:0),facts:[['Yok etme yöntemleri',live.filter(f=>f.c==='wiper'||/Yedekleri|kapatma/.test(f.t)).map(f=>({v:f.t,loc:f.hits[0]}))],['Hedef diskler',find(/\\\\\.\\(PhysicalDrive\d+|[A-Z]:)|\/dev\/[sh]d[a-z]\b/g,10)]],related:live.filter(f=>f.c==='wiper'||/Yedekleri/.test(f.t))};
 P.adware={score:W(f=>f.c==='adware'),facts:[['Tarayıcı değişiklikleri / reklam izleri',live.filter(f=>f.c==='adware').map(f=>({v:f.t,loc:f.hits[0]}))],['Eklenti kimlikleri',find(/\b[a-p]{32}\b/g,10)]],related:live.filter(f=>f.c==='adware')};
 const out=TYPES.map(([id,name,desc])=>{const p=P[id]||{score:0,facts:[],related:[]};let sc=Math.round(100*(1-Math.exp(-p.score/24)));const core=CORE[id];if(core&&!live.some(f=>core.includes(f.c)&&(f.ew??f.w)>=(id==='clipper'?4:6)))sc=Math.min(sc,20);if(id==='downloader'&&!live.some(f=>f.m==='T1105'||/b64mz|embpe|xormz|b64exe|indir/i.test(f.key+f.t)))sc=Math.min(sc,20);if((res.risk||0)<20&&sc<60)sc=Math.min(sc,20);
  return{id,name,desc,score:sc,status:sc>=60?'Tespit edildi':sc>=25?'Zayıf iz':'İz yok',facts:p.facts.filter(f=>f[1]&&f[1].length).map(([label,values,note])=>({label,values:values.slice(0,80),note})),related:[...new Set(p.related)].slice(0,12).map(f=>f.key)}}).sort((a,b)=>b.score-a.score);
 return out}
return{build,TYPES};
})();

// ---------- fonksiyon sözlüğü: dillere göre yaygın ve güvenlik açısından önemli fonksiyonlar ----------
// biçim: anahtar|kategori|açıklama   (kategori boşsa normal fonksiyon)
const CATALOG=(()=>{
const RAW={
'Windows API':`
CreateFile|file|Dosya açar veya oluşturur
ReadFile|file|Dosyadan okur
WriteFile|file|Dosyaya yazar
CloseHandle||Açık bir tanıtıcıyı kapatır
DeleteFile|file|Dosya siler
CopyFile|file|Dosya kopyalar
CopyFileEx|file|Dosya kopyalar
MoveFile|file|Dosya taşır / yeniden adlandırır
MoveFileEx|file|Dosya taşır; yeniden başlatınca silmek için de kullanılır
FindFirstFile|file|Klasörde dosya aramaya başlar
FindNextFile|file|Sonraki dosyayı bulur
FindClose||Dosya aramasını bitirir
GetFileSize||Dosya boyutunu alır
GetFileSizeEx||Dosya boyutunu alır
SetFilePointer||Dosyada konum değiştirir
SetFilePointerEx||Dosyada konum değiştirir
GetFileAttributes||Dosya özelliklerini okur
SetFileAttributes|file|Dosya özelliklerini değiştirir (gizli/sistem yapabilir)
CreateDirectory|file|Klasör oluşturur
RemoveDirectory|file|Klasör siler
GetTempPath|file|Geçici klasör yolunu alır
GetTempFileName|file|Geçici dosya adı üretir
GetModuleFileName||Programın kendi dosya yolunu alır
GetModuleHandle||Yüklü bir DLL’in adresini alır
LoadLibrary||DLL yükler
LoadLibraryEx||DLL yükler
FreeLibrary||DLL’i bellekten kaldırır
GetProcAddress||Fonksiyon adresini çalışırken bulur
GetLogicalDrives|file|Tüm sürücüleri listeler
GetLogicalDriveStrings|file|Sürücü harflerini listeler
GetDriveType|worm|Sürücü türüne bakar (USB mi, ağ mı)
GetDiskFreeSpaceEx|recon|Disk boş alanını öğrenir
GetVolumeInformation|recon|Disk seri numarası ve adı (bilgisayar kimliği için)
CreateProcess|exec|Yeni program başlatır
CreateProcessAsUser|priv|Başka kullanıcı olarak program başlatır
CreateProcessWithTokenW|priv|Başka bir yetki belirteciyle program başlatır
WinExec|exec|Komut çalıştırır (eski yöntem)
ShellExecute|exec|Dosya veya komut çalıştırır
ShellExecuteEx|exec|Dosya veya komut çalıştırır
OpenProcess|inject|Başka bir programa erişim açar
TerminateProcess|sys|Başka bir programı kapatır
ExitProcess||Programı kapatır
GetCurrentProcess||Kendi işlemini alır
GetCurrentProcessId||Kendi işlem numarasını alır
CreateThread||Yeni iş parçacığı başlatır
CreateRemoteThread|inject|Başka programın içinde kod çalıştırır
CreateRemoteThreadEx|inject|Başka programın içinde kod çalıştırır
ResumeThread|inject|Durdurulmuş iş parçacığını başlatır (hollowing’de kullanılır)
SuspendThread|inject|İş parçacığını durdurur
GetThreadContext|inject|İş parçacığının yazmaçlarını okur
SetThreadContext|inject|İş parçacığının yönünü değiştirir
Wow64SetThreadContext|inject|32-bit iş parçacığının yönünü değiştirir
QueueUserAPC|inject|Başka iş parçacığına kod sıraya koyar
VirtualAlloc||Bellek ayırır
VirtualAllocEx|inject|Başka programda bellek ayırır
VirtualProtect||Bellek iznini değiştirir
VirtualProtectEx|inject|Başka programın bellek iznini değiştirir
VirtualFree||Belleği serbest bırakır
VirtualQuery||Bellek bölgesi bilgisini okur
VirtualQueryEx|recon|Başka programın belleğini inceler
ReadProcessMemory|inject|Başka programın belleğini okur
WriteProcessMemory|inject|Başka programın belleğine yazar
HeapAlloc||Bellek ayırır
HeapFree||Belleği serbest bırakır
CreateToolhelp32Snapshot|recon|Çalışan programların listesini alır
Process32First|recon|Program listesinde ilkini alır
Process32Next|recon|Program listesinde sonrakini alır
Module32First|recon|DLL listesinde ilkini alır
Thread32First|recon|İş parçacığı listesinde ilkini alır
EnumProcesses|recon|Çalışan programları listeler
EnumProcessModules|recon|Bir programın DLL’lerini listeler
GetComputerName|recon|Bilgisayar adını alır
GetUserName|recon|Kullanıcı adını alır
GetVersionEx|recon|Windows sürümünü alır
GetSystemInfo|recon|İşlemci ve sistem bilgisi alır
GetNativeSystemInfo|recon|İşlemci ve sistem bilgisi alır
GlobalMemoryStatusEx|recon|RAM miktarını öğrenir (sanal makine tespiti için de kullanılır)
GetTickCount||Bilgisayarın açık kalma süresini alır
GetTickCount64||Bilgisayarın açık kalma süresini alır
QueryPerformanceCounter||Hassas zaman ölçer
Sleep||Belirli süre bekler
GetLocalTime||Yerel saati alır
GetSystemTime||Sistem saatini alır
IsDebuggerPresent||Debugger bağlı mı bakar; C/C++ derleyicileri bunu her programa kendiliğinden ekler
CheckRemoteDebuggerPresent|anti|Başka programın debugger’ı var mı bakar
OutputDebugString||Debugger’a mesaj yazar
GetLastError||Son hata kodunu alır
SetUnhandledExceptionFilter||Çökme yakalayıcı kurar
AddVectoredExceptionHandler|anti|Hata yakalayıcı kurar (bazı zararlılar kod akışını gizlemek için kullanır)
GetEnvironmentVariable||Ortam değişkeni okur
ExpandEnvironmentStrings||%APPDATA% gibi yolları açar
GetCommandLine||Program argümanlarını alır
CreateMutex|sys|Tekil işaret oluşturur (zararlılar ikinci kez bulaşmamak için kullanır)
OpenMutex||Var olan işareti açar
CreateEvent||Olay nesnesi oluşturur
WaitForSingleObject||Bir işin bitmesini bekler
CreateNamedPipe|rat|Adlandırılmış boru oluşturur (programlar arası iletişim)
ConnectNamedPipe|rat|Boru bağlantısı bekler
CreatePipe|exec|Komut çıktısını okumak için boru oluşturur
PeekNamedPipe||Borudaki veriye bakar
DeviceIoControl|rootkit|Sürücüyle veya diskle doğrudan konuşur
CreateFileMapping||Dosyayı belleğe eşler
MapViewOfFile||Eşlenen dosyayı görünür yapar
GetStartupInfo||Başlangıç bilgisini alır
SetErrorMode|sys|Hata pencerelerini gizler
FindResource||Programın içindeki kaynağı bulur (gömülü veri)
LoadResource||Gömülü kaynağı yükler
LockResource||Gömülü kaynağa erişir
SizeofResource||Gömülü kaynağın boyutunu alır
UpdateResource|file|Başka programın kaynaklarını değiştirir
GetWindowsDirectory|recon|Windows klasörünü bulur
GetSystemDirectory|recon|System32 klasörünü bulur
SetCurrentDirectory||Çalışma klasörünü değiştirir
Beep||Bip sesi çıkarır
RegOpenKeyEx|recon|Kayıt defteri anahtarı açar
RegQueryValueEx|recon|Kayıt defteri değeri okur
RegSetValueEx|reg|Kayıt defterine yazar
RegCreateKeyEx|reg|Kayıt defteri anahtarı oluşturur
RegDeleteKey|reg|Kayıt defteri anahtarı siler
RegDeleteValue|reg|Kayıt defteri değeri siler
RegEnumKeyEx|recon|Alt anahtarları listeler
RegEnumValue|recon|Değerleri listeler
RegCloseKey||Kayıt defteri anahtarını kapatır
OpenSCManager|sys|Servis yöneticisine bağlanır
CreateService|persist|Yeni Windows servisi oluşturur
OpenService|sys|Servisi açar
StartService|persist|Servis başlatır
ControlService|av|Servisi durdurur / kontrol eder
DeleteService|persist|Servis siler
ChangeServiceConfig|persist|Servis ayarını değiştirir
OpenProcessToken|priv|Programın yetki belirtecini açar
OpenThreadToken|priv|İş parçacığının yetki belirtecini açar
AdjustTokenPrivileges|priv|Programın kendi yetkilerinden birini açar (ör. kapatma yetkisi; SeDebugPrivilege açılırsa diğer programların belleğine erişebilir)
LookupPrivilegeValue|priv|Yetki adını numaraya çevirir
GetTokenInformation|priv|Yetki bilgisi okur
DuplicateToken|priv|Yetki belirtecini kopyalar
DuplicateTokenEx|priv|Yetki belirtecini kopyalar
ImpersonateLoggedOnUser|priv|Başka kullanıcı gibi davranır
SetThreadToken|priv|İş parçacığına başka yetki verir
LogonUser|priv|Kullanıcı adı/şifreyle oturum açar
CryptAcquireContext|crypto|Şifreleme altyapısını açar
CryptGenKey|crypto|Şifre anahtarı üretir
CryptImportKey|crypto|Şifre anahtarı yükler
CryptExportKey|crypto|Şifre anahtarını dışa aktarır
CryptEncrypt|crypto|Veri şifreler
CryptDecrypt|crypto|Şifre çözer
CryptCreateHash|crypto|Özet (hash) hesaplamaya başlar
CryptHashData|crypto|Veriyi özetler
CryptDeriveKey|crypto|Paroladan anahtar türetir
CryptGenRandom|crypto|Rastgele sayı üretir
CryptStringToBinary|obf|Base64/hex metni çözer
CryptBinaryToString|obf|Veriyi base64/hex metne çevirir
CryptUnprotectData|steal|Windows DPAPI şifresini çözer (tarayıcı şifreleri)
CryptProtectData|crypto|Windows DPAPI ile şifreler
BCryptOpenAlgorithmProvider|crypto|Modern şifreleme algoritması açar
BCryptGenerateSymmetricKey|crypto|Simetrik anahtar oluşturur
BCryptEncrypt|crypto|Veri şifreler
BCryptDecrypt|crypto|Şifre çözer (Chrome AES-GCM şifreleri)
BCryptGenRandom|crypto|Rastgele sayı üretir
CredEnumerate|steal|Kayıtlı Windows kimlik bilgilerini listeler
CredRead|steal|Kayıtlı Windows kimlik bilgisini okur
LsaRetrievePrivateData|steal|Gizli sistem verisini okur
LsaOpenPolicy|steal|Güvenlik politikasına erişir
GetUserNameEx|recon|Kullanıcı adını alır
NetUserEnum|recon|Kullanıcı hesaplarını listeler
NetUserAdd|priv|Yeni kullanıcı hesabı ekler
NetLocalGroupAddMembers|priv|Kullanıcıyı gruba (örn. yöneticiler) ekler
NetShareEnum|worm|Ağ paylaşımlarını listeler
NetServerEnum|worm|Ağdaki bilgisayarları listeler
NetWkstaGetInfo|recon|Bilgisayar ve etki alanı bilgisi alır
WNetOpenEnum|worm|Ağ kaynaklarını listeler
WNetAddConnection2|worm|Ağ paylaşımına bağlanır
GetAdaptersInfo|recon|Ağ kartı bilgisi alır
GetAdaptersAddresses|recon|Ağ adreslerini alır
GetIpNetTable|recon|ARP tablosunu okur (ağdaki cihazlar)
GetExtendedTcpTable|recon|Açık bağlantıları listeler
InternetGetConnectedState|recon|İnternet var mı bakar
URLDownloadToFile|net|İnternetten dosya indirir
URLDownloadToCacheFile|net|İnternetten dosya indirir
InternetOpen|net|İnternet oturumu açar
InternetOpenUrl|net|URL açar
InternetConnect|net|Sunucuya bağlanır
InternetReadFile|net|İnternetten veri okur
InternetWriteFile|exfil|İnternete veri yazar
HttpOpenRequest|net|HTTP isteği hazırlar
HttpSendRequest|net|HTTP isteği gönderir
HttpAddRequestHeaders|net|HTTP başlığı ekler
InternetCloseHandle||İnternet tanıtıcısını kapatır
WinHttpOpen|net|İnternet oturumu açar
WinHttpConnect|net|Sunucuya bağlanır
WinHttpOpenRequest|net|HTTP isteği hazırlar
WinHttpSendRequest|net|HTTP isteği gönderir
WinHttpReceiveResponse|net|Sunucu cevabını alır
WinHttpReadData|net|Sunucudan veri okur
WinHttpWriteData|exfil|Sunucuya veri yazar
WSAStartup|net|Ağ soketlerini başlatır
WSASocket|net|Soket açar
socket|net|Soket açar
connect|net|Sunucuya bağlanır
bind|rat|Bir porta bağlanır (dışarıdan bağlantı bekleme)
listen|rat|Bağlantı bekler (arka kapı olabilir)
accept|rat|Gelen bağlantıyı kabul eder
send|net|Veri gönderir
sendto|net|Veri gönderir (UDP)
recv|net|Veri alır
recvfrom|net|Veri alır (UDP)
closesocket||Soketi kapatır
gethostbyname|net|Alan adını IP’ye çevirir
getaddrinfo|net|Alan adını IP’ye çevirir
inet_addr|net|IP metnini sayıya çevirir
htons|net|Port numarasını ağ biçimine çevirir
DnsQuery_A|net|DNS sorgusu yapar
DnsQuery_W|net|DNS sorgusu yapar
FtpPutFile|exfil|FTP sunucusuna dosya yükler
FtpGetFile|net|FTP sunucusundan dosya indirir
SetWindowsHookEx|key|Klavye/fare kancası kurar
UnhookWindowsHookEx||Kancayı kaldırır
CallNextHookEx|key|Kanca zincirini sürdürür
GetAsyncKeyState|key|Tuşa basılıp basılmadığını okur
GetKeyState|key|Tuş durumunu okur
GetKeyboardState|key|Tüm klavye durumunu okur
MapVirtualKey|key|Tuş kodunu karaktere çevirir
ToUnicode|key|Tuşu harfe çevirir
GetKeyNameText|key|Tuş adını alır
RegisterRawInputDevices|key|Ham klavye/fare girişini dinler
GetRawInputData|key|Ham klavye/fare verisi okur
GetForegroundWindow|recon|Aktif pencereyi bulur
GetWindowText|recon|Pencere başlığını okur
FindWindow|sys|Pencereyi adıyla arar (analiz araçlarını aramak için de kullanılır)
FindWindowEx|sys|Alt pencereyi arar
EnumWindows|recon|Tüm pencereleri listeler
ShowWindow||Pencereyi gösterir / gizler
MessageBox||Mesaj kutusu gösterir
GetDC|gfx|Ekran çizim alanını alır
GetWindowDC|gfx|Pencere çizim alanını alır
BitBlt|gfx|Görüntü kopyalar (ekran görüntüsü)
StretchBlt|gfx|Görüntüyü boyutlandırarak kopyalar
CreateCompatibleDC|gfx|Görüntü için bellek alanı oluşturur
CreateCompatibleBitmap|gfx|Boş resim oluşturur
GetDIBits|gfx|Resim piksellerini okur
PrintWindow|screen|Pencerenin görüntüsünü alır
GdipSaveImageToFile|gfx|Resmi dosyaya kaydeder
GetSystemMetrics|recon|Ekran boyutunu öğrenir
OpenClipboard|clip|Panoyu açar
GetClipboardData|clip|Panodaki veriyi okur
SetClipboardData|clip|Panoya veri yazar
EmptyClipboard|clip|Panoyu temizler
AddClipboardFormatListener|clip|Pano değişikliklerini izler
SetClipboardViewer|clip|Pano değişikliklerini izler
SystemParametersInfo|recon|Sistem ayarı okur/yazar (duvar kağıdı değiştirme dahil)
ExitWindowsEx|sys|Bilgisayarı kapatır / yeniden başlatır
InitiateSystemShutdownEx|sys|Bilgisayarı kapatır
LockWorkStation||Ekranı kilitler
BlockInput|ransom|Klavye ve fareyi kilitler
SHGetFolderPath|file|Masaüstü, AppData gibi klasörlerin yolunu bulur
SHGetSpecialFolderPath|file|Özel klasörlerin yolunu bulur
SHGetKnownFolderPath|file|Özel klasörlerin yolunu bulur
SHFileOperation|file|Toplu dosya kopyalama/silme
SHEmptyRecycleBin|wiper|Geri dönüşüm kutusunu boşaltır
CoCreateInstance||COM nesnesi oluşturur
CoInitialize||COM’u başlatır
CoInitializeEx||COM’u başlatır
CoInitializeSecurity|exec|COM güvenliğini ayarlar (WMI kullanımı için)
IsUserAnAdmin|priv|Yönetici mi diye bakar
CheckTokenMembership|priv|Belirli grupta mı diye bakar
GetFileVersionInfo||Dosya sürüm bilgisini okur
MiniDumpWriteDump|steal|Bir programın belleğini döker (lsass)
NtQueryInformationProcess|anti|İşlem bilgisini okur (debugger tespitinde kullanılır)
NtSetInformationThread|anti|İş parçacığını debugger’dan gizleyebilir
NtQuerySystemInformation|recon|Sistem bilgisi okur
NtCreateThreadEx|inject|Başka programda gizlice iş parçacığı açar
NtUnmapViewOfSection|inject|Programın belleğini boşaltır (process hollowing)
ZwUnmapViewOfSection|inject|Programın belleğini boşaltır (process hollowing)
NtMapViewOfSection|inject|Bellek bölümünü başka programa eşler
NtCreateSection|inject|Paylaşılan bellek bölümü oluşturur
NtWriteVirtualMemory|inject|Başka programın belleğine yazar
NtAllocateVirtualMemory|inject|Bellek ayırır (doğrudan sistem çağrısı)
NtProtectVirtualMemory|inject|Bellek iznini değiştirir
NtResumeThread|inject|İş parçacığını sürdürür
NtQueueApcThread|inject|İş parçacığına kod sıraya koyar
RtlCreateUserThread|inject|Başka programda iş parçacığı açar
LdrLoadDll|obf|DLL’i alt seviyeden yükler
LdrGetProcedureAddress|obf|Fonksiyon adresini alt seviyeden bulur
RtlSetProcessIsCritical|anti|Kendini kritik işlem yapar (kapatılırsa mavi ekran)
NtRaiseHardError|ransom|Mavi ekran verdirebilir
RtlAdjustPrivilege|priv|Yetkileri açar (alt seviye)
NtLoadDriver|rootkit|Çekirdek sürücüsü yükler
ZwLoadDriver|rootkit|Çekirdek sürücüsü yükler
NtShutdownSystem|ransom|Sistemi kapatır
capCreateCaptureWindow|rat|Kamerayı açar
waveInOpen|rat|Mikrofonu açar
mciSendString|rat|Ses kaydı / medya kontrolü
CreateDesktop|rat|Gizli masaüstü oluşturur (gizli uzaktan kontrol)
SwitchDesktop|rat|Masaüstü değiştirir
SetWindowsHookExA|key|Klavye/fare kancası kurar
CreateJobObject||İşlem grubu oluşturur
GetModuleBaseName|recon|Programın adını alır
QueryFullProcessImageName|recon|Programın tam yolunu alır
SetFileTime|sys|Dosya tarihlerini değiştirir (iz gizleme)
EncryptFile|crypto|Dosyayı Windows ile şifreler
DecryptFile|crypto|Dosya şifresini çözer
ReplaceFile|file|Dosyanın yerine başkasını koyar
WTSEnumerateSessions|recon|Açık oturumları listeler
WTSQueryUserToken|priv|Oturumdaki kullanıcının yetkisini alır
PathFileExists||Dosya var mı bakar
StrStrI||Metin içinde arar
lstrcpy||Metin kopyalar
lstrcat||Metin birleştirir
lstrlen||Metin uzunluğunu alır
MultiByteToWideChar||Metin kodlamasını çevirir
DecodePointer||Derleyicinin eklediği işaretçi koruması
EncodePointer||Derleyicinin eklediği işaretçi koruması
GetStdHandle||Konsol giriş/çıkışını alır
SetStdHandle||Konsol giriş/çıkışını ayarlar
GetCurrentThreadId||Kendi iş parçacığı numarasını alır
GetCurrentThread||Kendi iş parçacığını alır
InitializeCriticalSection||Kilit oluşturur (çoklu iş parçacığı)
InitializeCriticalSectionAndSpinCount||Kilit oluşturur
EnterCriticalSection||Kilidi alır
LeaveCriticalSection||Kilidi bırakır
DeleteCriticalSection||Kilidi siler
TlsAlloc||İş parçacığına özel bellek ayırır
TlsGetValue||İş parçacığına özel değeri okur
TlsSetValue||İş parçacığına özel değeri yazar
TlsFree||İş parçacığına özel belleği bırakır
FlsAlloc||İş parçacığına özel bellek (derleyici)
FlsGetValue||İş parçacığına özel değer (derleyici)
FlsSetValue||İş parçacığına özel değer (derleyici)
FlsFree||İş parçacığına özel bellek (derleyici)
GetProcessHeap||Programın bellek alanını alır
HeapCreate||Bellek alanı oluşturur
HeapReAlloc||Bellek boyutunu değiştirir
HeapSize||Bellek boyutunu öğrenir
GetACP||Kod sayfasını alır
GetOEMCP||Kod sayfasını alır
GetCPInfo||Kod sayfası bilgisini alır
IsValidCodePage||Kod sayfası geçerli mi bakar
GetStringTypeW||Karakter türünü öğrenir
LCMapStringW||Metni dönüştürür (büyük/küçük harf)
CompareStringW||Metin karşılaştırır
GetLocaleInfoW||Dil/bölge bilgisi alır
GetUserDefaultLCID||Kullanıcı dilini alır
GetFileType||Dosya türünü öğrenir
GetConsoleMode||Konsol ayarını okur
GetConsoleCP||Konsol kod sayfasını alır
WriteConsoleW||Konsola yazar
FlushFileBuffers||Dosya önbelleğini diske yazar
SetEndOfFile||Dosya sonunu ayarlar
GetModuleHandleEx||Yüklü DLL tanıtıcısını alır
GetModuleHandleExW||Yüklü DLL tanıtıcısını alır
RtlUnwind||Hata yakalamada yığın açma (derleyici)
RtlUnwindEx||Hata yakalamada yığın açma (derleyici)
RtlCaptureContext||Yazmaçları kaydeder (derleyici)
RtlLookupFunctionEntry||Fonksiyon bilgisini bulur (derleyici)
RtlVirtualUnwind||Yığın açma (derleyici)
RtlPcToFileHeader||Adresin hangi DLL’de olduğunu bulur (derleyici)
RaiseException||Hata fırlatır
UnhandledExceptionFilter||Çökme yakalayıcı (derleyici)
IsProcessorFeaturePresent||İşlemci özelliği var mı bakar (derleyici)
InitializeSListHead||Liste yapısı başlatır (derleyici)
GetSystemTimeAsFileTime||Saati alır (derleyici)
GetEnvironmentStringsW||Ortam değişkenlerini alır
FreeEnvironmentStringsW||Ortam değişkenlerini bırakır
GetCommandLineW||Program argümanlarını alır
GetCommandLineA||Program argümanlarını alır
ExitThread||İş parçacığını kapatır
GetExitCodeProcess||Programın çıkış kodunu alır
SetLastError||Hata kodunu ayarlar
FormatMessageW||Hata mesajı metni üretir
LocalAlloc||Bellek ayırır
LocalFree||Belleği bırakır
GlobalAlloc||Bellek ayırır
GlobalFree||Belleği bırakır
WaitForMultipleObjects||Birden çok işin bitmesini bekler
SetEvent||Olayı tetikler
ResetEvent||Olayı sıfırlar
ReleaseMutex||Tekil işareti bırakır
InterlockedIncrement||Sayacı güvenle artırır
InterlockedDecrement||Sayacı güvenle azaltır
GetFullPathNameW||Tam dosya yolunu alır
GetCurrentDirectoryW||Çalışma klasörünü alır
SetConsoleCtrlHandler||Ctrl+C yakalayıcı kurar
DispatchMessage||Pencere mesajını işler
GetMessage||Pencere mesajını alır
TranslateMessage||Klavye mesajını çevirir
DefWindowProc||Varsayılan pencere işlemi
RegisterClassEx||Pencere türü kaydeder
CreateWindowEx||Pencere oluşturur
PostQuitMessage||Pencereyi kapatır
WideCharToMultiByte||Metin kodlamasını çevirir
`,
'.NET':`
System.Net.WebClient|net|İnternet istemcisi (indirme/yükleme)
WebClient::DownloadString|net|İnternetten metin indirir
WebClient::DownloadFile|net|İnternetten dosya indirir
WebClient::DownloadData|net|İnternetten veri indirir
WebClient::UploadValues|exfil|Sunucuya form verisi yükler
WebClient::UploadFile|exfil|Sunucuya dosya yükler
WebClient::UploadData|exfil|Sunucuya veri yükler
WebClient::UploadString|exfil|Sunucuya metin yükler
HttpClient::GetAsync|net|HTTP GET isteği
HttpClient::GetStringAsync|net|İnternetten metin indirir
HttpClient::GetByteArrayAsync|net|İnternetten veri indirir
HttpClient::PostAsync|exfil|HTTP POST ile veri gönderir
HttpClient::SendAsync|net|HTTP isteği gönderir
HttpWebRequest::GetResponse|net|HTTP isteği gönderir
WebRequest::Create|net|Web isteği oluşturur
MultipartFormDataContent::.ctor|exfil|Dosya yükleme formu hazırlar
TcpClient::.ctor|net|TCP bağlantısı hazırlar
TcpClient::Connect|net|Sunucuya bağlanır
TcpListener::Start|rat|Port açıp bağlantı bekler
Socket::Connect|net|Sunucuya bağlanır
SslStream::AuthenticateAsClient|net|Şifreli bağlantı kurar
SmtpClient::Send|exfil|E-posta gönderir
Dns::GetHostAddresses|net|Alan adını IP’ye çevirir
Ping::Send|recon|Ping atar
Process::Start|exec|Program / komut başlatır
Process::GetProcesses|recon|Çalışan programları listeler
Process::GetProcessesByName|recon|Programı adıyla arar
Process::Kill|sys|Programı kapatır
Process::GetCurrentProcess||Kendi işlemini alır
ProcessStartInfo::set_FileName|exec|Çalıştırılacak programı ayarlar
ProcessStartInfo::set_Arguments|exec|Komut argümanlarını ayarlar
ProcessStartInfo::set_CreateNoWindow|exec|Pencereyi gizler
ProcessStartInfo::set_WindowStyle|exec|Pencere görünümünü ayarlar (gizli olabilir)
File::ReadAllBytes|file|Dosyanın tamamını okur
File::ReadAllText|file|Metin dosyasını okur
File::ReadAllLines|file|Metin dosyasını satır satır okur
File::WriteAllBytes|file|Dosyaya veri yazar
File::WriteAllText|file|Dosyaya metin yazar
File::Copy|file|Dosya kopyalar
File::Move|file|Dosya taşır
File::Delete|file|Dosya siler
File::Exists||Dosya var mı bakar
File::Encrypt|crypto|Dosyayı Windows ile şifreler
File::SetAttributes|file|Dosya özelliklerini değiştirir
Directory::GetFiles|file|Klasördeki dosyaları listeler
Directory::EnumerateFiles|file|Klasördeki dosyaları listeler
Directory::GetDirectories|file|Alt klasörleri listeler
Directory::CreateDirectory|file|Klasör oluşturur
Directory::Delete|file|Klasör siler
DriveInfo::GetDrives|file|Sürücüleri listeler
Path::GetTempPath|file|Geçici klasörü bulur
Environment::GetFolderPath|file|AppData, Masaüstü gibi klasörleri bulur
Environment::get_UserName|recon|Kullanıcı adını alır
Environment::get_MachineName|recon|Bilgisayar adını alır
Environment::get_OSVersion|recon|Windows sürümünü alır
Environment::GetEnvironmentVariable||Ortam değişkeni okur
Environment::Exit||Programı kapatır
Environment::get_ProcessorCount|recon|İşlemci çekirdek sayısını alır (sanal makine tespiti)
Registry::SetValue|reg|Kayıt defterine yazar
Registry::GetValue|recon|Kayıt defterinden okur
RegistryKey::OpenSubKey|recon|Kayıt defteri anahtarı açar
RegistryKey::SetValue|reg|Kayıt defterine yazar
RegistryKey::CreateSubKey|reg|Kayıt defteri anahtarı oluşturur
RegistryKey::DeleteValue|reg|Kayıt defteri değeri siler
RegistryKey::GetValue|recon|Kayıt defterinden okur
ProtectedData::Unprotect|steal|DPAPI şifresini çözer (tarayıcı şifreleri)
ProtectedData::Protect|crypto|DPAPI ile şifreler
AesGcm::Decrypt|steal|AES-GCM şifre çözer (Chrome şifreleri)
Aes::Create|crypto|AES şifreleme oluşturur
RijndaelManaged::.ctor|crypto|AES/Rijndael şifreleme
AesCryptoServiceProvider::.ctor|crypto|AES şifreleme
RSACryptoServiceProvider::.ctor|crypto|RSA şifreleme (fidye yazılımları anahtarı korumak için kullanır)
RSACryptoServiceProvider::Encrypt|crypto|RSA ile şifreler
ICryptoTransform::TransformFinalBlock|crypto|Şifreleme / şifre çözme
Rfc2898DeriveBytes::.ctor|crypto|Paroladan anahtar türetir
MD5::Create|crypto|MD5 özeti
SHA256::Create|crypto|SHA-256 özeti
RandomNumberGenerator::Create|crypto|Güvenli rastgele sayı
Convert::FromBase64String|obf|Base64 metni çözer
Convert::ToBase64String|obf|Veriyi base64 metne çevirir
Encoding::GetString||Baytları metne çevirir
Encoding::GetBytes||Metni bayta çevirir
GZipStream::.ctor|obf|Sıkıştırma / açma
DeflateStream::.ctor|obf|Sıkıştırma / açma
Assembly::Load|obf|Başka .NET kodunu bellekte yükler
Assembly::LoadFile|obf|Başka .NET dosyasını yükler
Assembly::LoadFrom|obf|Başka .NET dosyasını yükler
Assembly::get_EntryPoint|obf|Yüklenen kodun giriş noktasını bulur
Assembly::GetExecutingAssembly||Kendi kodunu alır
Assembly::GetManifestResourceStream|obf|Gömülü kaynağı okur
MethodBase::Invoke|obf|Fonksiyonu dinamik çağırır
MethodInfo::Invoke|obf|Fonksiyonu dinamik çağırır
Type::GetMethod|obf|Fonksiyonu adıyla bulur (dinamik çağrı)
Type::InvokeMember|obf|Fonksiyonu adıyla çağırır
Activator::CreateInstance|obf|Nesneyi dinamik oluşturur
AppDomain::Load|obf|Kodu bellekte yükler
Marshal::GetDelegateForFunctionPointer|inject|Bellek adresini fonksiyon gibi çağırır
Marshal::AllocHGlobal|inject|Yerel bellek ayırır
Marshal::Copy|inject|Yerel belleğe veri kopyalar
Marshal::ReadByte||Yerel bellekten okur
Clipboard::GetText|clip|Panodaki metni okur
Clipboard::SetText|clip|Panoya metin yazar
Clipboard::ContainsText|clip|Panoda metin var mı bakar
Graphics::CopyFromScreen|screen|Ekran görüntüsü alır
Screen::get_PrimaryScreen|gfx|Ana ekranı alır
Screen::get_AllScreens|gfx|Tüm ekranları alır
Bitmap::Save|gfx|Resmi kaydeder
ManagementObjectSearcher::.ctor|recon|WMI sorgusu hazırlar
ManagementObjectSearcher::Get|recon|WMI sorgusu çalıştırır
ManagementClass::.ctor|exec|WMI sınıfı açar
ZipFile::CreateFromDirectory|exfil|Klasörü zip yapar
ZipFile::ExtractToDirectory|file|Zip açar
ZipArchive::CreateEntry|exfil|Zip’e dosya ekler
Thread::Sleep||Bekler
Thread::Start||İş parçacığı başlatır
Debugger::get_IsAttached|anti|Debugger bağlı mı bakar
Debugger::Launch|anti|Debugger başlatır
WindowsPrincipal::IsInRole|priv|Yönetici mi diye bakar
WindowsIdentity::GetCurrent|recon|Mevcut kullanıcıyı alır
Mutex::.ctor|sys|Tekil işaret oluşturur (ikinci kez çalışmayı önler)
NetworkInterface::GetAllNetworkInterfaces|recon|Ağ kartlarını listeler
ServicePointManager::set_SecurityProtocol|net|HTTPS ayarını değiştirir
SQLiteConnection::.ctor|steal|SQLite veritabanı açar (tarayıcı veritabanları)
SQLiteCommand::ExecuteReader|steal|SQLite sorgusu çalıştırır
Interaction::Shell|exec|Komut çalıştırır (VB.NET)
Interaction::CreateObject|exec|COM nesnesi oluşturur (VB.NET)
Console::WriteLine||Konsola yazar
MessageBox::Show||Mesaj kutusu gösterir
Application::Run||Pencere uygulamasını başlatır
`,
'Python':`
os.system|exec|Kabuk komutu çalıştırır
os.popen|exec|Komut çalıştırıp çıktısını okur
os.startfile|exec|Dosyayı varsayılan programla açar
os.execv|exec|Programı değiştirerek başka program çalıştırır
os.spawnl|exec|Program başlatır
os.remove|file|Dosya siler
os.unlink|file|Dosya siler
os.rmdir|file|Klasör siler
os.rename|file|Dosya yeniden adlandırır (fidye uzantısı ekleme dahil)
os.walk|file|Tüm alt klasörleri gezer
os.listdir|file|Klasörü listeler
os.scandir|file|Klasörü listeler
os.makedirs|file|Klasör oluşturur
os.getenv|recon|Ortam değişkeni okur (APPDATA vb.)
os.environ|recon|Ortam değişkenleri
os.getlogin|recon|Kullanıcı adını alır
os.getcwd||Çalışma klasörünü alır
os.chmod|file|Dosya izinlerini değiştirir
os.kill|sys|Başka programı kapatır
os._exit||Programı hemen kapatır
os.path.expanduser|file|Kullanıcı klasörünü bulur
os.path.exists||Dosya var mı bakar
shutil.copy|file|Dosya kopyalar
shutil.copy2|file|Dosya kopyalar
shutil.copyfile|file|Dosya kopyalar
shutil.copytree|file|Klasör kopyalar
shutil.rmtree|file|Klasörü içindekilerle siler
shutil.make_archive|exfil|Klasörü arşivler (zip)
shutil.move|file|Dosya taşır
subprocess.Popen|exec|Program / komut başlatır
subprocess.run|exec|Komut çalıştırır
subprocess.call|exec|Komut çalıştırır
subprocess.check_output|exec|Komut çalıştırıp çıktısını alır
subprocess.check_call|exec|Komut çalıştırır
socket.socket|net|Ağ soketi açar
socket.create_connection|net|Sunucuya bağlanır
socket.gethostname|recon|Bilgisayar adını alır
socket.gethostbyname|net|Alan adını IP’ye çevirir
requests.get|net|İnternetten veri çeker
requests.post|exfil|Sunucuya veri gönderir
requests.put|exfil|Sunucuya veri gönderir
requests.Session|net|HTTP oturumu
urllib.request.urlopen|net|URL açar
urllib.request.urlretrieve|net|İnternetten dosya indirir
http.client.HTTPSConnection|net|HTTPS bağlantısı
smtplib.SMTP|exfil|E-posta sunucusuna bağlanır
smtplib.SMTP_SSL|exfil|E-posta sunucusuna bağlanır
ftplib.FTP|exfil|FTP sunucusuna bağlanır
paramiko.SSHClient|net|SSH bağlantısı
base64.b64decode|obf|Base64 çözer
base64.b64encode|obf|Base64’e çevirir
base64.b85decode|obf|Base85 çözer
codecs.decode|obf|Kodlama çözer (rot13 dahil)
binascii.unhexlify|obf|Hex metni bayta çevirir
bytes.fromhex|obf|Hex metni bayta çevirir
zlib.decompress|obf|Sıkıştırılmış veriyi açar
gzip.decompress|obf|Sıkıştırılmış veriyi açar
lzma.decompress|obf|Sıkıştırılmış veriyi açar
marshal.loads|obf|Derlenmiş Python kodunu yükler (gizli kod)
pickle.loads|exec|Veri yükler (güvenilmeyen veride kod çalıştırabilir)
exec|exec|Metni Python kodu olarak çalıştırır
eval|exec|Metni Python ifadesi olarak çalıştırır
compile|exec|Metni koda derler
__import__|obf|Modülü dinamik yükler
importlib.import_module|obf|Modülü dinamik yükler
getattr||Nesnenin özelliğini adıyla alır (dinamik çağrıda da kullanılır)
ctypes.windll|inject|Windows API’sini doğrudan çağırır
ctypes.WinDLL|inject|Windows DLL’i yükler
ctypes.CDLL|inject|Yerel kütüphane yükler
ctypes.memmove|inject|Belleğe ham veri kopyalar
ctypes.CFUNCTYPE|inject|Bellek adresini fonksiyon yapar
win32crypt.CryptUnprotectData|steal|DPAPI şifresini çözer (tarayıcı şifreleri)
win32api.GetUserName|recon|Kullanıcı adını alır
win32clipboard.GetClipboardData|clip|Panoyu okur
win32clipboard.SetClipboardData|clip|Panoya yazar
winreg.SetValueEx|reg|Kayıt defterine yazar
winreg.OpenKey|recon|Kayıt defteri anahtarı açar
winreg.CreateKey|reg|Kayıt defteri anahtarı oluşturur
sqlite3.connect|steal|SQLite veritabanı açar (tarayıcı veritabanları)
Crypto.Cipher.AES.new|crypto|AES şifreleme (PyCryptodome)
Cryptodome.Cipher.AES.new|crypto|AES şifreleme
cryptography.fernet.Fernet|crypto|Simetrik şifreleme
AESGCM|steal|AES-GCM şifre çözme (Chrome şifreleri)
pyperclip.paste|clip|Panodaki metni okur
pyperclip.copy|clip|Panoya yazar
pynput.keyboard.Listener|key|Klavyeyi dinler
keyboard.on_press|key|Tuş basımlarını dinler
keyboard.hook|key|Klavye kancası
pyautogui.screenshot|screen|Ekran görüntüsü alır
ImageGrab.grab|screen|Ekran görüntüsü alır
mss.mss|screen|Ekran görüntüsü alır
cv2.VideoCapture|rat|Kamerayı açar
sounddevice.rec|rat|Mikrofondan kayıt alır
pyaudio.PyAudio|rat|Ses kaydı / çalma
platform.node|recon|Bilgisayar adını alır
platform.system|recon|İşletim sistemini öğrenir
platform.uname|recon|Sistem bilgisi alır
getpass.getuser|recon|Kullanıcı adını alır
uuid.getnode|recon|Ağ kartı adresini alır (kimlik için)
psutil.process_iter|recon|Çalışan programları listeler
psutil.cpu_count|recon|İşlemci sayısı (sanal makine tespiti)
psutil.disk_partitions|file|Sürücüleri listeler
zipfile.ZipFile|exfil|Zip dosyası oluşturur / açar
tempfile.gettempdir|file|Geçici klasörü bulur
time.sleep||Bekler
threading.Thread||İş parçacığı başlatır
json.loads||JSON okur
json.dumps||JSON yazar
open|file|Dosya açar
print||Ekrana yazar
discord_webhook.DiscordWebhook|exfil|Discord webhook’una gönderir
telebot.TeleBot|exfil|Telegram botu
telegram.Bot|exfil|Telegram botu
browser_cookie3|steal|Tarayıcı çerezlerini okur
`,
'PowerShell':`
Invoke-Expression|exec|Metni kod olarak çalıştırır
iex|exec|Invoke-Expression kısaltması: metni kod olarak çalıştırır
Invoke-Command|exec|Komut çalıştırır (uzaktaki bilgisayarda da)
Start-Process|exec|Program başlatır
Invoke-Item|exec|Dosyayı açar / çalıştırır
Invoke-WebRequest|net|İnternetten veri çeker
iwr|net|Invoke-WebRequest kısaltması
Invoke-RestMethod|net|İnternete istek gönderir
irm|net|Invoke-RestMethod kısaltması
Start-BitsTransfer|net|Arka planda dosya indirir
New-Object|obf|.NET/COM nesnesi oluşturur
Add-Type|inject|C# kodunu derleyip yükler (Windows API çağırmak için sık kullanılır)
Get-Content|file|Dosya okur
Set-Content|file|Dosyaya yazar
Add-Content|file|Dosyaya ekler
Out-File|file|Dosyaya yazar
Copy-Item|file|Dosya kopyalar
Move-Item|file|Dosya taşır
Remove-Item|file|Dosya / klasör siler
Rename-Item|file|Yeniden adlandırır
New-Item|file|Dosya / klasör / anahtar oluşturur
Get-ChildItem|file|Klasörü listeler
Test-Path||Var mı bakar
Compress-Archive|exfil|Zip oluşturur
Expand-Archive|file|Zip açar
Get-Process|recon|Çalışan programları listeler
Stop-Process|sys|Programı kapatır
Get-Service|recon|Servisleri listeler
Stop-Service|av|Servisi durdurur
Set-Service|persist|Servis ayarını değiştirir
New-Service|persist|Yeni servis oluşturur
Register-ScheduledTask|persist|Zamanlanmış görev oluşturur
New-ScheduledTaskAction|persist|Zamanlanmış görev eylemi hazırlar
New-ScheduledTaskTrigger|persist|Zamanlanmış görev tetiği hazırlar
New-ItemProperty|persist|Kayıt defteri değeri oluşturur
Set-ItemProperty|persist|Kayıt defteri değerini değiştirir
Get-ItemProperty|recon|Kayıt defteri değeri okur
Remove-ItemProperty|persist|Kayıt defteri değeri siler
Set-MpPreference|av|Windows Defender ayarını değiştirir
Add-MpPreference|av|Defender’a istisna ekler
Get-MpComputerStatus|recon|Defender durumunu okur
Set-ExecutionPolicy|av|Betik güvenlik politikasını değiştirir
Get-WmiObject|recon|WMI sorgusu
Get-CimInstance|recon|WMI sorgusu
Invoke-WmiMethod|exec|WMI ile komut çalıştırır
Register-WmiEvent|persist|WMI olayına abone olur
Get-Clipboard|clip|Panoyu okur
Set-Clipboard|clip|Panoya yazar
Start-Sleep||Bekler
Get-NetIPAddress|recon|IP adreslerini alır
Get-NetTCPConnection|recon|Açık bağlantıları listeler
Test-NetConnection|recon|Bağlantı testi
Resolve-DnsName|net|DNS sorgusu
Send-MailMessage|exfil|E-posta gönderir
Get-LocalUser|recon|Yerel kullanıcıları listeler
New-LocalUser|priv|Yeni kullanıcı ekler
Add-LocalGroupMember|priv|Kullanıcıyı gruba ekler
Get-ComputerInfo|recon|Sistem bilgisi alır
Disable-WindowsOptionalFeature|av|Windows özelliğini kapatır
Set-NetFirewallProfile|av|Güvenlik duvarını değiştirir
New-NetFirewallRule|av|Güvenlik duvarı kuralı ekler
Clear-EventLog|anti|Olay günlüklerini siler (iz silme)
Remove-EventLog|anti|Olay günlüğünü siler
Write-Host||Ekrana yazar
Write-Output||Çıktı verir
ConvertTo-SecureString|crypto|Parolayı güvenli metne çevirir
ConvertFrom-SecureString|crypto|Güvenli metni çevirir
Get-Credential|steal|Kullanıcıdan kimlik bilgisi ister
Out-Null||Çıktıyı yok sayar
ForEach-Object||Her öğe için işlem yapar
Where-Object||Filtreler
Select-String|file|Dosyalarda metin arar
Convert::FromBase64String|obf|Base64 çözer
Reflection.Assembly::Load|obf|.NET kodunu bellekte yükler
System.Reflection.Assembly::Load|obf|.NET kodunu bellekte yükler
Text.Encoding::UTF8|obf|Metin kodlaması (çözme ile birlikte)
IO.Compression.GzipStream|obf|Sıkıştırılmış veriyi açar
Net.WebClient|net|İnternet istemcisi
System.Net.WebClient|net|İnternet istemcisi
Runtime.InteropServices.Marshal|inject|Yerel belleğe erişir
Environment::GetFolderPath|file|Özel klasörleri bulur
`,
'JavaScript / Node.js':`
child_process|exec|Komut çalıştırma modülü
child_process.exec|exec|Kabuk komutu çalıştırır
child_process.execSync|exec|Kabuk komutu çalıştırır
child_process.spawn|exec|Program başlatır
child_process.execFile|exec|Program çalıştırır
child_process.fork|exec|Yeni Node işlemi başlatır
fs|file|Dosya sistemi modülü
fs.readFileSync|file|Dosya okur
fs.readFile|file|Dosya okur
fs.writeFileSync|file|Dosyaya yazar
fs.writeFile|file|Dosyaya yazar
fs.unlinkSync|file|Dosya siler
fs.rmSync|file|Dosya/klasör siler
fs.readdirSync|file|Klasörü listeler
fs.copyFileSync|file|Dosya kopyalar
fs.renameSync|file|Yeniden adlandırır
fs.existsSync||Var mı bakar
os.homedir|file|Kullanıcı klasörünü bulur
os.hostname|recon|Bilgisayar adını alır
os.userInfo|recon|Kullanıcı bilgisi alır
os.platform|recon|İşletim sistemini öğrenir
os.networkInterfaces|recon|Ağ kartlarını listeler
os.tmpdir|file|Geçici klasörü bulur
net|net|Ham TCP modülü
net.connect|net|Sunucuya bağlanır
net.createConnection|net|Sunucuya bağlanır
net.Socket|net|TCP soketi
http.request|net|HTTP isteği
https.request|net|HTTPS isteği
https.get|net|HTTPS GET isteği
axios.post|exfil|Sunucuya veri gönderir
axios.get|net|İnternetten veri çeker
node-fetch|net|HTTP isteği kütüphanesi
form-data|exfil|Dosya yükleme formu
dgram.createSocket|net|UDP soketi
crypto.createDecipheriv|crypto|Şifre çözer
crypto.createCipheriv|crypto|Şifreler
crypto.createHash||Özet (hash) hesaplar
zlib.inflateSync|obf|Sıkıştırılmış veriyi açar
zlib.gunzipSync|obf|Sıkıştırılmış veriyi açar
vm.runInNewContext|exec|Metni JavaScript kodu olarak çalıştırır
vm.runInThisContext|exec|Metni JavaScript kodu olarak çalıştırır
Buffer.from|obf|Veriyi bayta çevirir (base64/hex çözme dahil)
process.env|recon|Ortam değişkenleri
process.exit||Programı kapatır
eval|exec|Metni JavaScript kodu olarak çalıştırır
Function|exec|Metinden fonksiyon oluşturur (gizli kod)
setTimeout||Zamanlayıcı
atob|obf|Base64 çözer
btoa|obf|Base64’e çevirir
fetch|net|İnternete istek gönderir
XMLHttpRequest|net|İnternete istek gönderir
WebSocket|net|Sürekli bağlantı açar
document.cookie|steal|Sayfa çerezlerini okur
localStorage|steal|Tarayıcı yerel deposuna erişir
navigator.clipboard|clip|Panoya erişir
document.write|exec|Sayfaya kod/HTML yazar
unescape|obf|% kodlamasını çözer
String.fromCharCode|obf|Karakter kodlarından metin üretir
ActiveXObject|exec|Windows COM nesnesi oluşturur (JScript)
WScript.CreateObject|exec|Windows COM nesnesi oluşturur
WScript.Shell|exec|Komut çalıştırma nesnesi
Scripting.FileSystemObject|file|Dosya sistemi nesnesi
MSXML2.XMLHTTP|net|HTTP isteği nesnesi
ADODB.Stream|file|İkili dosya yazma nesnesi
sqlite3|steal|SQLite veritabanı (tarayıcı veritabanları)
better-sqlite3|steal|SQLite veritabanı
discord.js|exfil|Discord kütüphanesi
node-telegram-bot-api|exfil|Telegram bot kütüphanesi
screenshot-desktop|screen|Ekran görüntüsü alır
clipboardy|clip|Panoya erişir
electron|exec|Electron uygulama çatısı
`,
'Android / Java':`
android.telephony.SmsManager.sendTextMessage|exfil|SMS gönderir
android.telephony.SmsManager.getDefault|exfil|SMS yöneticisini alır
android.telephony.SmsMessage.createFromPdu|steal|Gelen SMS’i okur
android.telephony.SmsMessage.getMessageBody|steal|SMS metnini okur
android.telephony.TelephonyManager.getDeviceId|recon|Cihaz kimliğini (IMEI) okur
android.telephony.TelephonyManager.getLine1Number|recon|Telefon numarasını okur
android.telephony.TelephonyManager.getSimOperator|recon|Operatör bilgisini okur
android.telephony.TelephonyManager.getSubscriberId|recon|SIM kimliğini okur
android.content.ContentResolver.query|steal|Rehber, SMS, arama kaydı gibi verileri sorgular
android.provider.ContactsContract|steal|Rehber
android.provider.CallLog|steal|Arama kayıtları
android.location.LocationManager.getLastKnownLocation|steal|Son konumu alır
android.location.LocationManager.requestLocationUpdates|steal|Konumu sürekli takip eder
android.content.pm.PackageManager.getInstalledPackages|recon|Yüklü uygulamaları listeler
android.content.pm.PackageManager.getInstalledApplications|recon|Yüklü uygulamaları listeler
android.content.pm.PackageManager.setComponentEnabledSetting|anti|Uygulama simgesini gizleyebilir
android.accessibilityservice.AccessibilityService.performGlobalAction|rat|Kullanıcı yerine geri/ana sayfa tuşuna basar
android.accessibilityservice.AccessibilityService.dispatchGesture|rat|Ekrana dokunma hareketi yapar
android.view.accessibility.AccessibilityNodeInfo.performAction|rat|Ekrandaki öğeye tıklar
android.view.accessibility.AccessibilityNodeInfo.getText|steal|Ekrandaki yazıyı okur
android.view.WindowManager.addView|rat|Ekranın üstüne pencere çizer
android.media.projection.MediaProjection|screen|Ekranı kaydeder
android.media.MediaRecorder.setAudioSource|rat|Mikrofondan kayıt alır
android.media.AudioRecord.startRecording|rat|Mikrofondan kayıt alır
android.hardware.Camera.open|rat|Kamerayı açar
android.hardware.camera2.CameraManager.openCamera|rat|Kamerayı açar
android.content.ClipboardManager.getPrimaryClip|clip|Panoyu okur
android.content.ClipboardManager.setPrimaryClip|clip|Panoya yazar
android.app.admin.DevicePolicyManager.lockNow|ransom|Cihazı kilitler
android.app.admin.DevicePolicyManager.wipeData|wiper|Cihazı sıfırlar
android.app.admin.DevicePolicyManager.resetPassword|ransom|Ekran şifresini değiştirir
android.service.notification.NotificationListenerService|steal|Bildirimleri okur
dalvik.system.DexClassLoader|obf|Dışarıdan kod yükler
dalvik.system.InMemoryDexClassLoader|obf|Bellekten kod yükler
dalvik.system.PathClassLoader|obf|Kod yükler
java.lang.Runtime.exec|exec|Kabuk komutu çalıştırır
java.lang.ProcessBuilder.start|exec|Program başlatır
java.lang.reflect.Method.invoke|obf|Fonksiyonu dinamik çağırır
java.lang.Class.forName|obf|Sınıfı adıyla yükler
java.lang.Class.getMethod|obf|Fonksiyonu adıyla bulur
java.lang.System.loadLibrary|exec|Yerel kütüphane (.so) yükler
java.lang.System.load|exec|Yerel kütüphane yükler
java.net.URL.openConnection|net|İnternet bağlantısı açar
java.net.HttpURLConnection.connect|net|HTTP bağlantısı kurar
java.net.Socket.<init>|net|TCP soketi açar
okhttp3.OkHttpClient.newCall|net|HTTP isteği hazırlar
okhttp3.Call.execute|net|HTTP isteği gönderir
javax.crypto.Cipher.getInstance|crypto|Şifreleme algoritması seçer
javax.crypto.Cipher.doFinal|crypto|Şifreler / şifre çözer
android.util.Base64.decode|obf|Base64 çözer
java.util.Base64$Decoder.decode|obf|Base64 çözer
java.io.File.delete|file|Dosya siler
java.io.FileOutputStream.<init>|file|Dosyaya yazar
android.webkit.WebView.addJavascriptInterface|exec|Web sayfasına uygulama fonksiyonu açar
android.webkit.WebView.loadUrl|net|Web sayfası açar
android.content.Context.startService|exec|Arka plan servisi başlatır
android.content.Context.registerReceiver|persist|Sistem olaylarını dinler
android.app.AlarmManager.setRepeating|persist|Tekrarlayan zamanlayıcı kurar
android.os.PowerManager$WakeLock.acquire|persist|Cihazın uyumasını engeller
com.google.firebase.messaging.FirebaseMessagingService|rat|Push mesajıyla komut alabilir
android.provider.Settings$Secure.getString|recon|Sistem ayarı okur (Android ID dahil)
`,
'Linux (komut / libc)':`
curl|net|İnternetten veri çeker / gönderir
wget|net|İnternetten dosya indirir
nc|rat|Ağ bağlantısı aracı (arka kapı için sık kullanılır)
ncat|rat|Ağ bağlantısı aracı
netcat|rat|Ağ bağlantısı aracı
socat|rat|Ağ bağlantısı aracı
ssh|net|Uzak sunucuya bağlanır
scp|exfil|Uzak sunucuya dosya kopyalar
sftp|exfil|Uzak sunucuya dosya aktarır
ftp|exfil|FTP aktarımı
chmod|file|Dosya izinlerini değiştirir
chown|file|Dosya sahibini değiştirir
chattr|anti|Dosyayı silinemez yapar
rm|file|Dosya siler
shred|wiper|Dosyanın üzerine yazıp siler
dd|wiper|Ham disk okuma/yazma
mkfs|wiper|Diski biçimlendirir
crontab|persist|Zamanlanmış görev ekler
systemctl|persist|Servis yönetir
service|persist|Servis yönetir
useradd|priv|Kullanıcı ekler
usermod|priv|Kullanıcıyı değiştirir
passwd|priv|Şifre değiştirir
sudo|priv|Yönetici olarak çalıştırır
su|priv|Kullanıcı değiştirir
iptables|av|Güvenlik duvarını değiştirir
ufw|av|Güvenlik duvarını değiştirir
setenforce|av|SELinux’u kapatır
history|anti|Komut geçmişi (silmek için kullanılır)
pkill|av|Programları adıyla kapatır
kill|av|Program kapatır
killall|av|Programları kapatır
ps|recon|Çalışan programları listeler
uname|recon|Sistem bilgisi alır
whoami|recon|Kullanıcı adını alır
id|recon|Kullanıcı kimliğini alır
hostname|recon|Bilgisayar adını alır
ifconfig|recon|Ağ bilgisi alır
ip|recon|Ağ bilgisi alır
base64|obf|Base64 çözer / kodlar
xxd|obf|Hex dönüşümü
openssl|crypto|Şifreleme aracı
gpg|crypto|Şifreleme aracı
tar|file|Arşiv oluşturur / açar
zip|exfil|Zip oluşturur
python|exec|Python çalıştırır
python3|exec|Python çalıştırır
perl|exec|Perl çalıştırır
bash|exec|Kabuk çalıştırır
sh|exec|Kabuk çalıştırır
eval|exec|Metni komut olarak çalıştırır
nohup|persist|Oturum kapansa da çalışmaya devam ettirir
insmod|rootkit|Çekirdek modülü yükler
modprobe|rootkit|Çekirdek modülü yükler
busybox|exec|Gömülü cihaz araç takımı
tftp|net|Basit dosya aktarımı
mount|file|Disk bağlar
find|file|Dosya arar
grep|file|Metin arar
echo||Ekrana yazar
cat|file|Dosya okur
cp|file|Dosya kopyalar
mv|file|Dosya taşır
mkdir|file|Klasör oluşturur
system|exec|Kabuk komutu çalıştırır (C)
popen|exec|Komut çalıştırıp çıktısını okur (C)
execve|exec|Program çalıştırır (C)
execl|exec|Program çalıştırır (C)
execvp|exec|Program çalıştırır (C)
fork|exec|Kendinin kopyasını oluşturur (C)
daemon|persist|Arka plan işlemine dönüşür (C)
ptrace|anti|Başka işleme müdahale eder / debugger kontrolü (C)
setuid|priv|Kullanıcı kimliğini değiştirir (C)
setgid|priv|Grup kimliğini değiştirir (C)
unlink|file|Dosya siler (C)
fopen|file|Dosya açar (C)
fwrite|file|Dosyaya yazar (C)
fread|file|Dosyadan okur (C)
opendir|file|Klasör açar (C)
readdir|file|Klasörü okur (C)
getenv|recon|Ortam değişkeni okur (C)
dlopen|obf|Kütüphane yükler (C)
dlsym|obf|Fonksiyon adresi bulur (C)
mmap||Bellek eşler (C)
mprotect|obf|Bellek iznini değiştirir (C)
inet_pton|net|IP adresini çevirir (C)
curl_easy_perform|net|HTTP isteği yapar (libcurl)
curl_easy_setopt|net|HTTP isteği ayarlar (libcurl)
SSL_connect|net|Şifreli bağlantı kurar (OpenSSL)
EVP_EncryptUpdate|crypto|Veri şifreler (OpenSSL)
EVP_DecryptUpdate|crypto|Şifre çözer (OpenSSL)
sqlite3_open|steal|SQLite veritabanı açar
sqlite3_prepare_v2|steal|SQL sorgusu hazırlar
printf||Ekrana yazar (C)
malloc||Bellek ayırır (C)
free||Belleği serbest bırakır (C)
strlen||Metin uzunluğu (C)
strcpy||Metin kopyalar (C)
strncpy||Metin kopyalar (C)
strcmp||Metin karşılaştırır (C)
strncmp||Metin karşılaştırır (C)
strdup||Metin kopyalar (C)
strchr||Metinde karakter arar (C)
strstr||Metinde metin arar (C)
memcpy||Bellek kopyalar (C)
memset||Belleği doldurur (C)
memcmp||Bellek karşılaştırır (C)
memmove||Bellek taşır (C)
calloc||Bellek ayırır (C)
realloc||Bellek boyutunu değiştirir (C)
sprintf||Metin biçimlendirir (C)
snprintf||Metin biçimlendirir (C)
fprintf||Dosyaya biçimli yazar (C)
puts||Ekrana yazar (C)
fclose||Dosyayı kapatır (C)
fflush||Dosya önbelleğini yazar (C)
fgets||Dosyadan satır okur (C)
read||Okur (C)
write||Yazar (C)
close||Kapatır (C)
open||Dosya açar (C)
stat||Dosya bilgisi alır (C)
exit||Programı kapatır (C)
abort||Programı zorla kapatır (C)
atoi||Metni sayıya çevirir (C)
strtol||Metni sayıya çevirir (C)
time||Saati alır (C)
gettimeofday||Saati alır (C)
sleep||Bekler (C)
usleep||Bekler (C)
pthread_create||İş parçacığı başlatır (C)
pthread_mutex_lock||Kilidi alır (C)
pthread_mutex_unlock||Kilidi bırakır (C)
__stack_chk_fail||Yığın taşma koruması (derleyici)
__libc_start_main||Programın başlangıcı (derleyici)
__cxa_finalize||Program kapanışı (derleyici)
__errno_location||Hata kodu (C)
setlocale||Dil ayarı (C)
qsort||Sıralar (C)
signal||Sinyal yakalayıcı kurar (C)
sigaction||Sinyal yakalayıcı kurar (C)
`,
'Windows komutları':`
powershell|exec|PowerShell çalıştırır
pwsh|exec|PowerShell çalıştırır
cmd|exec|Komut istemi çalıştırır
reg|persist|Kayıt defterini değiştirir / okur
schtasks|persist|Zamanlanmış görev oluşturur
sc|persist|Servis oluşturur / değiştirir
net|recon|Kullanıcı, paylaşım ve servis yönetir
netsh|av|Ağ ve güvenlik duvarı ayarlarını değiştirir
wmic|exec|WMI komutları (bilgi toplama, komut çalıştırma)
vssadmin|ransom|Gölge kopyaları yönetir (silme)
wbadmin|ransom|Yedekleri yönetir (silme)
bcdedit|ransom|Önyükleme ayarlarını değiştirir
certutil|net|Sertifika aracı (dosya indirme/çözme için kötüye kullanılır)
bitsadmin|net|Arka planda dosya indirir
mshta|exec|HTA/JavaScript çalıştırır
rundll32|exec|DLL içindeki fonksiyonu çalıştırır
regsvr32|exec|DLL kaydeder / uzaktan betik çalıştırabilir
msiexec|exec|Yükleyici çalıştırır
cscript|exec|VBS/JS betiği çalıştırır
wscript|exec|VBS/JS betiği çalıştırır
taskkill|av|Program kapatır
tasklist|recon|Çalışan programları listeler
whoami|recon|Kullanıcı bilgisini alır
systeminfo|recon|Sistem bilgisini alır
ipconfig|recon|Ağ bilgisini alır
nltest|recon|Etki alanı bilgisini alır
attrib|file|Dosya özelliklerini değiştirir (gizleme)
icacls|file|Dosya izinlerini değiştirir
takeown|file|Dosya sahipliğini alır
del|file|Dosya siler
erase|file|Dosya siler
rd|file|Klasör siler
rmdir|file|Klasör siler
copy|file|Dosya kopyalar
xcopy|file|Klasör kopyalar
robocopy|file|Klasör kopyalar
move|file|Dosya taşır
ren|file|Yeniden adlandırır
cipher|wiper|Silinmiş verilerin üzerine yazar
format|wiper|Diski biçimlendirir
shutdown|ransom|Bilgisayarı kapatır
timeout||Bekler
ping|recon|Ağ testi (bekleme için de kullanılır)
start|exec|Program başlatır
curl|net|İnternetten veri çeker
tar|file|Arşiv açar / oluşturur
echo||Ekrana / dosyaya yazar
set||Değişken tanımlar
`,
'VBA / VBScript':`
CreateObject|exec|COM nesnesi oluşturur
GetObject|exec|COM nesnesine bağlanır (WMI dahil)
WScript.Shell|exec|Komut çalıştırma nesnesi
Shell.Application|exec|Windows kabuğu nesnesi
Scripting.FileSystemObject|file|Dosya sistemi nesnesi
MSXML2.XMLHTTP|net|HTTP isteği nesnesi
MSXML2.ServerXMLHTTP|net|HTTP isteği nesnesi
WinHttp.WinHttpRequest.5.1|net|HTTP isteği nesnesi
ADODB.Stream|file|İkili dosya yazma nesnesi
Outlook.Application|worm|Outlook’u kontrol eder (e-posta gönderme)
Excel.Application|exec|Excel’i kontrol eder
Shell|exec|Komut çalıştırır
Run|exec|Komut çalıştırır
Exec|exec|Komut çalıştırıp çıktısını okur
ShellExecute|exec|Dosya / komut çalıştırır
RegWrite|persist|Kayıt defterine yazar
RegRead|recon|Kayıt defterinden okur
CreateTextFile|file|Metin dosyası oluşturur
OpenTextFile|file|Metin dosyası açar
CopyFile|file|Dosya kopyalar
DeleteFile|file|Dosya siler
SaveToFile|file|Veriyi dosyaya kaydeder
Environ|recon|Ortam değişkeni okur
ExpandEnvironmentStrings|recon|%APPDATA% gibi yolları açar
Chr|obf|Karakter kodundan harf üretir
ChrW|obf|Karakter kodundan harf üretir
StrReverse|obf|Metni ters çevirir
Execute|exec|Metni kod olarak çalıştırır
ExecuteGlobal|exec|Metni kod olarak çalıştırır
Eval|exec|Metni ifade olarak çalıştırır
AutoOpen|exec|Belge açılınca otomatik çalışır
Document_Open|exec|Belge açılınca otomatik çalışır
Workbook_Open|exec|Çalışma kitabı açılınca otomatik çalışır
Auto_Open|exec|Belge açılınca otomatik çalışır
Sleep||Bekler
MsgBox||Mesaj kutusu gösterir
`,
'PHP':`
exec|exec|Komut çalıştırır
shell_exec|exec|Komut çalıştırır
system|exec|Komut çalıştırır
passthru|exec|Komut çalıştırır
popen|exec|Komut çalıştırır
proc_open|exec|Program başlatır
eval|exec|Metni PHP kodu olarak çalıştırır
assert|exec|Metni kod olarak çalıştırabilir
create_function|exec|Metinden fonksiyon üretir
preg_replace|exec|Düzenli ifade (eski /e ile kod çalıştırabilir)
base64_decode|obf|Base64 çözer
gzinflate|obf|Sıkıştırılmış veriyi açar
gzuncompress|obf|Sıkıştırılmış veriyi açar
str_rot13|obf|rot13 çözer
file_get_contents|net|Dosya veya URL okur
file_put_contents|file|Dosyaya yazar
fopen|file|Dosya açar
fwrite|file|Dosyaya yazar
unlink|file|Dosya siler
move_uploaded_file|file|Yüklenen dosyayı taşır (web shell yükleme)
curl_exec|net|HTTP isteği yapar
fsockopen|net|Soket açar
mail|exfil|E-posta gönderir
`,
'Go':`
os/exec|exec|Komut çalıştırma paketi
net/http|net|HTTP paketi
net.Dial|net|Sunucuya bağlanır
crypto/aes|crypto|AES şifreleme
crypto/cipher|crypto|Şifreleme modları
crypto/rsa|crypto|RSA şifreleme
golang.org/x/sys/windows|inject|Windows API erişimi
syscall.Syscall|inject|Doğrudan sistem çağrısı
github.com/kbinani/screenshot|screen|Ekran görüntüsü
github.com/atotto/clipboard|clip|Pano erişimi
github.com/go-telegram-bot-api|exfil|Telegram botu
github.com/bwmarrin/discordgo|exfil|Discord kütüphanesi
github.com/mattn/go-sqlite3|steal|SQLite veritabanı
encoding/base64|obf|Base64 paketi
compress/gzip|obf|Sıkıştırma paketi
path/filepath.Walk|file|Tüm klasörleri gezer
`,
'Rust':`
reqwest|net|HTTP kütüphanesi
tokio|net|Ağ / eşzamanlılık kütüphanesi
winapi|inject|Windows API erişimi
windows-sys|inject|Windows API erişimi
sysinfo|recon|Sistem bilgisi kütüphanesi
screenshots|screen|Ekran görüntüsü kütüphanesi
clipboard-win|clip|Pano kütüphanesi
arboard|clip|Pano kütüphanesi
rusqlite|steal|SQLite veritabanı
aes-gcm|crypto|AES-GCM şifreleme
base64|obf|Base64 kütüphanesi
walkdir|file|Tüm klasörleri gezer
`};
const DB={};const bad={steal:1,exfil:1,key:1,screen:1,clip:1,inject:1,persist:1,av:1,priv:1,ransom:1,rat:1,rootkit:1,wiper:1,worm:1,anti:1,miner:1};
for(const [lang,txt] of Object.entries(RAW)){const m=new Map();for(const ln of txt.split('\n')){const p=ln.split('|');if(p.length<3)continue;m.set(p[0].toLowerCase(),{name:p[0],cat:p[1],desc:p[2]})}DB[lang]=m}
const count=Object.values(DB).reduce((a,m)=>a+m.size,0);
function get(lang,key){const m=DB[lang];if(!m)return null;const k=key.toLowerCase();return m.get(k)||m.get(k.replace(/([a-z0-9])[aw]$/,'$1'))||m.get(k.replace(/^system\./,''))||null}
return{DB,get,count,bad};
})();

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

// ---------- bağlam: kritik bir fonksiyon NASIL kullanılmış? ----------
// Bir API'nin adı tek başına bir şey kanıtlamaz. Burada her çağrının argümanlarına bakılır
// (hangi yetki, hangi bellek izni, hangi kayıt anahtarı, hangi dosya, hangi tuş...) ve
// kullanım "normal / belirsiz / şüpheli / tehlikeli" diye değerlendirilir.
const CTX=(()=>{
const K={PAGE_NOACCESS:1,PAGE_READONLY:2,PAGE_READWRITE:4,PAGE_WRITECOPY:8,PAGE_EXECUTE:0x10,PAGE_EXECUTE_READ:0x20,PAGE_EXECUTE_READWRITE:0x40,PAGE_EXECUTE_WRITECOPY:0x80,MEM_COMMIT:0x1000,MEM_RESERVE:0x2000,MEM_RELEASE:0x8000,
 PROCESS_ALL_ACCESS:0x1FFFFF,PROCESS_TERMINATE:1,PROCESS_CREATE_THREAD:2,PROCESS_VM_OPERATION:8,PROCESS_VM_READ:0x10,PROCESS_VM_WRITE:0x20,PROCESS_DUP_HANDLE:0x40,PROCESS_CREATE_PROCESS:0x80,PROCESS_SET_INFORMATION:0x200,PROCESS_QUERY_INFORMATION:0x400,PROCESS_SUSPEND_RESUME:0x800,PROCESS_QUERY_LIMITED_INFORMATION:0x1000,SYNCHRONIZE:0x100000,
 WH_MSGFILTER:-1,WH_JOURNALRECORD:0,WH_JOURNALPLAYBACK:1,WH_KEYBOARD:2,WH_GETMESSAGE:3,WH_CALLWNDPROC:4,WH_CBT:5,WH_SYSMSGFILTER:6,WH_MOUSE:7,WH_DEBUG:9,WH_SHELL:10,WH_FOREGROUNDIDLE:11,WH_CALLWNDPROCRET:12,WH_KEYBOARD_LL:13,WH_MOUSE_LL:14,
 SW_HIDE:0,SW_SHOWNORMAL:1,SW_NORMAL:1,SW_SHOWMINIMIZED:2,SW_SHOWMAXIMIZED:3,SW_MAXIMIZE:3,SW_SHOWNOACTIVATE:4,SW_SHOW:5,SW_MINIMIZE:6,SW_RESTORE:9,SW_SHOWDEFAULT:10,
 FILE_ATTRIBUTE_READONLY:1,FILE_ATTRIBUTE_HIDDEN:2,FILE_ATTRIBUTE_SYSTEM:4,FILE_ATTRIBUTE_DIRECTORY:0x10,FILE_ATTRIBUTE_ARCHIVE:0x20,FILE_ATTRIBUTE_NORMAL:0x80,FILE_ATTRIBUTE_TEMPORARY:0x100,
 CREATE_SUSPENDED:4,CREATE_NO_WINDOW:0x08000000,DEBUG_PROCESS:1,DEBUG_ONLY_THIS_PROCESS:2,CREATE_NEW_CONSOLE:0x10,DETACHED_PROCESS:8,CREATE_UNICODE_ENVIRONMENT:0x400,NORMAL_PRIORITY_CLASS:0x20,
 EWX_LOGOFF:0,EWX_SHUTDOWN:1,EWX_REBOOT:2,EWX_FORCE:4,EWX_POWEROFF:8,EWX_FORCEIFHUNG:0x10,
 MOVEFILE_REPLACE_EXISTING:1,MOVEFILE_COPY_ALLOWED:2,MOVEFILE_DELAY_UNTIL_REBOOT:4,MOVEFILE_WRITE_THROUGH:8,
 NULL:0,nullptr:0,None:0,null:0,FALSE:0,TRUE:1,False:0,True:1,
 SE_DEBUG_NAME:'SeDebugPrivilege',SE_SHUTDOWN_NAME:'SeShutdownPrivilege',SE_LOAD_DRIVER_NAME:'SeLoadDriverPrivilege',SE_BACKUP_NAME:'SeBackupPrivilege',SE_RESTORE_NAME:'SeRestorePrivilege',SE_TAKE_OWNERSHIP_NAME:'SeTakeOwnershipPrivilege',SE_TCB_NAME:'SeTcbPrivilege',SE_IMPERSONATE_NAME:'SeImpersonatePrivilege',SE_SYSTEMTIME_NAME:'SeSystemtimePrivilege',SE_TIME_ZONE_NAME:'SeTimeZonePrivilege',SE_INCREASE_QUOTA_NAME:'SeIncreaseQuotaPrivilege',SE_SECURITY_NAME:'SeSecurityPrivilege',SE_ASSIGNPRIMARYTOKEN_NAME:'SeAssignPrimaryTokenPrivilege',SE_CREATE_TOKEN_NAME:'SeCreateTokenPrivilege',SE_REMOTE_SHUTDOWN_NAME:'SeRemoteShutdownPrivilege',SE_LOCK_MEMORY_NAME:'SeLockMemoryPrivilege',SE_MANAGE_VOLUME_NAME:'SeManageVolumePrivilege',SE_CREATE_SYMBOLIC_LINK_NAME:'SeCreateSymbolicLinkPrivilege',
 HKEY_CLASSES_ROOT:0x80000000,HKEY_CURRENT_USER:0x80000001,HKEY_LOCAL_MACHINE:0x80000002,HKEY_USERS:0x80000003,HKCU:0x80000001,HKLM:0x80000002,HKCR:0x80000000,
 VK_LBUTTON:1,VK_RBUTTON:2,VK_MBUTTON:4,VK_BACK:8,VK_TAB:9,VK_RETURN:13,VK_SHIFT:16,VK_CONTROL:17,VK_MENU:18,VK_PAUSE:19,VK_CAPITAL:20,VK_ESCAPE:27,VK_SPACE:32,VK_PRIOR:33,VK_NEXT:34,VK_END:35,VK_HOME:36,VK_LEFT:37,VK_UP:38,VK_RIGHT:39,VK_DOWN:40,VK_INSERT:45,VK_DELETE:46,VK_LSHIFT:0xA0,VK_RSHIFT:0xA1,VK_LCONTROL:0xA2,VK_RCONTROL:0xA3,VK_LMENU:0xA4,VK_RMENU:0xA5,VK_XBUTTON1:5,VK_XBUTTON2:6,
 KEY_QUERY_VALUE:1,KEY_SET_VALUE:2,KEY_CREATE_SUB_KEY:4,KEY_ENUMERATE_SUB_KEYS:8,KEY_NOTIFY:0x10,KEY_CREATE_LINK:0x20,KEY_WOW64_64KEY:0x100,KEY_WOW64_32KEY:0x200,KEY_READ:0x20019,KEY_EXECUTE:0x20019,KEY_WRITE:0x20006,KEY_ALL_ACCESS:0xF003F,
 STD_INPUT_HANDLE:-10,STD_OUTPUT_HANDLE:-11,STD_ERROR_HANDLE:-12};
for(let i=1;i<=24;i++)K['VK_F'+i]=0x6F+i;for(let i=0;i<10;i++)K['VK_NUMPAD'+i]=0x60+i;
const HK={0x80000000:'HKCR',0x80000001:'HKCU',0x80000002:'HKLM',0x80000003:'HKU'};
const RTLPRIV={2:'SeCreateTokenPrivilege',3:'SeAssignPrimaryTokenPrivilege',4:'SeLockMemoryPrivilege',5:'SeIncreaseQuotaPrivilege',8:'SeSecurityPrivilege',9:'SeTakeOwnershipPrivilege',10:'SeLoadDriverPrivilege',12:'SeSystemtimePrivilege',17:'SeBackupPrivilege',18:'SeRestorePrivilege',19:'SeShutdownPrivilege',20:'SeDebugPrivilege',22:'SeSystemEnvironmentPrivilege',24:'SeRemoteShutdownPrivilege',29:'SeImpersonatePrivilege',34:'SeTimeZonePrivilege',35:'SeCreateSymbolicLinkPrivilege'};
const LV=['normal','belirsiz','şüpheli','tehlikeli'];
const L=(lvl,t)=>({lvl,t});
const num=a=>a&&a.k==='num'?a.v:null;
const str=a=>a&&a.k==='str'?a.v:null;
const isCall=(a,re)=>!!(a&&a.k==='call'&&re.test(a.v));
const isCur=a=>!!(a&&(a.k==='cur'||a.k==='num'&&(a.v===-1||a.v===0xFFFFFFFF)||a.k==='call'&&/^(GetCurrentProcess|NtCurrentProcess)$/.test(a.v)));
const hx=v=>'0x'+(v>>>0).toString(16).toUpperCase();
const vkName=v=>v===1?'sol fare tuşu':v===2?'sağ fare tuşu':v===4?'orta fare tuşu':v===8?'Backspace':v===9?'Tab':v===13?'Enter':v===16||v===0xA0||v===0xA1?'Shift':v===17||v===0xA2||v===0xA3?'Ctrl':v===18||v===0xA4||v===0xA5?'Alt':v===27?'Esc':v===32?'Boşluk':v>=37&&v<=40?['sol','yukarı','sağ','aşağı'][v-37]+' ok':v>=0x30&&v<=0x39?String.fromCharCode(v):v>=0x41&&v<=0x5A?String.fromCharCode(v):v>=0x70&&v<=0x87?'F'+(v-0x6F):hx(v);
const protName=p=>({1:'erişim yok',2:'salt okunur',4:'okuma-yazma',8:'yazınca kopyala',0x10:'sadece çalıştır',0x20:'okuma+çalıştırma',0x40:'okuma+yazma+çalıştırma',0x80:'yazma+çalıştırma'})[p&0xFF]||hx(p);
const SENSF=/Login Data|\\Cookies\b|Network\\Cookies|Web Data|Local State|wallet\.dat|key[34]\.db|logins\.json|cookies\.sqlite|\.kdbx\b|\btdata\b|\\config\\SAM\b|NTDS\.dit|lsass/i;
const RUNK=/\\(Run|RunOnce|RunServices|RunServicesOnce)(\\|$)|\\Winlogon\b|Image File Execution Options|\\Policies\\Microsoft\\Windows Defender|\\Windows Defender\\|AppInit_DLLs|\\Explorer\\(User )?Shell Folders|\\Policies\\System\b|\\Active Setup\\Installed Components/i;

// ---------- kaynak kod: argüman metnini ayır ve değerini bul ----------
function splitArgs(t){const out=[];let d=0,q=null,cur='';for(let i=0;i<t.length;i++){const c=t[i];if(q){cur+=c;if(c==='\\'){cur+=t[++i]||'';continue}if(c===q)q=null;continue}
  if(c==='"'||c==="'"){q=c;cur+=c;continue}if(c==='('||c==='['||c==='{'||c==='<'&&/\w$/.test(cur)&&/^\s*\w/.test(t.slice(i+1))){d++;cur+=c;continue}if(c===')'||c===']'||c==='}'||c==='>'&&d>0&&/<[^>]*$/.test(cur)){if(d===0)break;d--;cur+=c;continue}
  if(c===','&&d===0){out.push(cur.trim());cur='';continue}cur+=c}if(cur.trim())out.push(cur.trim());return out}
function callArgs(lines,ln,name){// lines: 0 tabanlı dizi, ln: 1 tabanlı satır
 const txt=lines.slice(ln-1,ln+5).join('\n');const re=new RegExp('(?<![\\w])'+name.replace(/[.$]/g,'\\$&')+'[AW]?\\s*\\(');const m=re.exec(txt);if(!m)return null;
 let i=m.index+m[0].length,d=1,q=null;const s=i;for(;i<txt.length;i++){const c=txt[i];if(q){if(c==='\\'){i++;continue}if(c===q)q=null;continue}if(c==='"'||c==="'"){q=c;continue}if(c==='(')d++;else if(c===')'){if(--d===0)break}}
 return splitArgs(txt.slice(s,i).replace(/\n/g,' '))}
function unesc(s){return s.replace(/\\(.)/g,(m,c)=>c==='n'?'\n':c==='t'?'\t':c==='r'?'':c==='0'?'':c)}
function defsOf(lines){const D=new Map();for(const l0 of lines){let m;const l=l0.replace(/\bfor\s*\([^;]*;/,'');
  if(m=/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*(\/\/.*)?$/.exec(l)){D.set(m[1],m[2]);continue}
  for(const mm of l.matchAll(/(?:^|[;{(\s])(?:(?:const|constexpr|static|auto|var|let|int|DWORD|UINT|LONG|BOOL|HANDLE|HDC|HWND|HKEY|LPCWSTR|LPCSTR|LPWSTR|LPSTR|PCWSTR|PCSTR|wchar_t\s*\*|char\s*\*|const\s+wchar_t\s*\*|const\s+char\s*\*|std::w?string|string|int32_t|uint32_t|uintptr_t|SIZE_T|ULONG|WORD|BYTE|LPVOID|PVOID|IntPtr|uint|\$)\s*)*\$?([A-Za-z_]\w*)\s*(?:\[\s*\])?\s*=\s*([^;=\n][^;\n]*?)\s*(?:;|$)/g)){const n=mm[1],v=mm[2];if(!/^(if|while|for|return)$/.test(n)&&!D.has(n))D.set(n,v)}}
 return D}
function evalArg(s,D,depth=0){if(s==null)return null;s=String(s).trim();if(!s)return null;
 s=s.replace(/^\((?:const\s+)?[A-Za-z_][\w\s*:<>]*\)\s*(?=[\w"'(&-])/,'').replace(/^(?:reinterpret|static|const)_cast<[^>]*>\s*\((.*)\)$/,'$1').replace(/^&/,'').trim();
 let m;
 if(m=/^(?:L|u8|u|U|@|_T\(|TEXT\(|_TEXT\()?\s*"((?:[^"\\]|\\.)*)"\)?$/.exec(s))return{k:'str',v:/^@/.test(s)?m[1]:unesc(m[1])};
 if(m=/^[rbuRBU]{0,2}'((?:[^'\\]|\\.)*)'$/.exec(s))return m[1].length===1?{k:'num',v:m[1].charCodeAt(0)}:{k:'str',v:unesc(m[1])};
 if(m=/^-?(0x[0-9a-f]+|\d+)[uUlL]*$/i.exec(s))return{k:'num',v:Number(s.replace(/[uUlL]+$/,''))};
 if(/^\(\s*HANDLE\s*\)\s*-1$/.test(s)||/^INVALID_HANDLE_VALUE$/.test(s)&&false)return{k:'cur'};
 if(s.includes('|')&&depth<4){const ps=s.split('|').map(x=>evalArg(x,D,depth+1));if(ps.every(p=>p&&p.k==='num'))return{k:'num',v:ps.reduce((a,p)=>a|p.v,0)}}
 if(m=/^(?:ctypes\.)?(?:windll\.)?(?:\w+\.)*([A-Za-z_]\w*?)(?:[AW])?\s*\((.*)\)$/s.exec(s)){const nm=m[1];return{k:'call',v:nm,args:splitArgs(m[2]).map(x=>evalArg(x,D,depth+1))}}
 const key=s.replace(/^(?:win32con|win32api|\w+::)\./,'').replace(/^\$/,'');if(K[key]!==undefined){const v=K[key];return typeof v==='string'?{k:'str',v}:{k:'num',v}}
 if(D&&depth<4&&/^[A-Za-z_$][\w.$]*$/.test(s)){const v=D.get(s.replace(/^\$/,''));if(v!=null&&v!==s)return evalArg(v,D,depth+1)}
 return{k:'sym',v:s}}

// ---------- ikili dosya: çağrıdan geriye giderek argümanları bul ----------
const R64=[['rcx','ecx','cx','cl'],['rdx','edx','dx','dl'],['r8','r8d','r8w','r8b'],['r9','r9d','r9w','r9b']];
function svMap(code,S){if(code._sv)return code._sv;const m=new Map();for(const s of S)if(s.va!=null&&s.origin===code.origin&&!m.has(s.va))m.set(s.va,s.s);code._sv=m;return m}
function seq(code,va){const b=code.bytes;const fs=funcStart(code,va);let s=fs&&fs.s!=null?fs.s:va-64;if(va-s>0x3000)s=va-0x3000;
 const tryFrom=st=>{const out=[];let cur=st,p=v2o(code,st);if(p<0)return null;for(let k=0;k<12000&&cur<va;k++){const r=X86.decode(b,p,cur,code.is64);if(!r.len)return null;out.push([cur,r]);p+=r.len;cur+=r.len}return cur===va?out:null};
 let out=tryFrom(s);if(!out)for(let d=8;d<=200&&!out;d++)out=tryFrom(va-d);return out||[]}
function opVal(code,S,op,r){const sv=svMap(code,S);if(op==null)return null;op=String(op);let m;
 if(m=/^-?0x[0-9a-f]+$|^-?\d+$/i.exec(op)){const v=Number(op);if(sv.has(v>>>0))return{k:'str',v:sv.get(v>>>0)};return{k:'num',v:v<0?v:v>>>0===v?v:v}}
 if(r&&r.mref!=null&&/\[/.test(op)){if(sv.has(r.mref))return{k:'str',v:sv.get(r.mref)};const nm=code.slots&&code.slots.get(r.mref);if(nm)return{k:'fnptr',v:nm.split('!').pop()};return{k:'mem',v:op}}
 return{k:'reg',v:op}}
function resolveReg(code,S,ins,i,reg,depth=0){// ins[i] öncesinde reg'e son yazılan değer
 const fam=R64.find(f=>f.includes(reg))||[reg,{eax:'rax',ebx:'rbx',ecx:'rcx',edx:'rdx',esi:'rsi',edi:'rdi',ebp:'rbp'}[reg]||reg,{rax:'eax',rbx:'ebx',rcx:'ecx',rdx:'edx',rsi:'esi',rdi:'edi'}[reg]||reg];
 for(let j=i-1;j>=0&&j>=i-40;j--){const [va,r]=ins[j];const o=r.ops||[];
  if(r.mn==='call'){if(fam.some(x=>/^[re]?ax$|^al$/.test(x))){const t=callTarget(code,ins[j]);return{k:'call',v:t||'?',va}}if(/^(rcx|ecx|rdx|edx|r8|r9|r10|r11|r8d|r9d)$/.test(reg)||!code.is64&&/^(ecx|edx)$/.test(reg))return{k:'reg',v:reg};continue}
  if(/^(jmp|ret|retn)$/.test(r.mn))return{k:'reg',v:reg};
  if(!o.length||!fam.includes(o[0]))continue;
  if(r.mn==='xor'&&o[1]===o[0]||r.mn==='sub'&&o[1]===o[0])return{k:'num',v:0};
  if(r.mn==='or'&&/^-?0x[fF]+$|^-1$/.test(o[1]||''))return{k:'num',v:-1};
  if(r.mn==='mov'||r.mn==='movzx'||r.mn==='lea'){const v=opVal(code,S,o[1],r);if(v&&v.k==='reg'&&depth<3)return resolveReg(code,S,ins,j,v.v,depth+1);if(v&&v.k==='mem'&&r.mn==='lea')return{k:'addr',v:o[1]};return v}
  return{k:'reg',v:reg}}
 return{k:'reg',v:reg}}
function callTarget(code,[va,r]){if(r.mref!=null&&code.slots){const nm=code.slots.get(r.mref);if(nm)return nm.split('!').pop()}const o=(r.ops||[])[0]||'';if(/^0x[0-9a-f]+$/i.test(o)){const t=Number(o);if(code.thunks&&code.thunks.get(t))return String(code.thunks.get(t)).split('!').pop();if(code.fnames&&code.fnames.get(t))return code.fnames.get(t);return 'sub_'+t.toString(16)}return null}
function argsAt(code,S,va,n=6){const ins=seq(code,va);if(!ins.length)return null;const args=[];const i=ins.length;
 if(!code.is64){for(let j=i-1;j>=0&&j>=i-60&&args.length<n;j--){const [v,r]=ins[j];if(r.mn==='call'||/^(jmp|ret|retn)$/.test(r.mn))break;
   if(r.mn==='push'){let a=opVal(code,S,r.ops[0],r);if(a&&a.k==='reg')a=resolveReg(code,S,ins,j,a.v);args.push(a)}}
  return args}
 for(let k=0;k<4&&k<n;k++)args.push(resolveReg(code,S,ins,i,R64[k][0]));
 for(let k=4;k<n;k++){const off=0x20+(k-4)*8;let got=null;for(let j=i-1;j>=0&&j>=i-60;j--){const [v,r]=ins[j];if(r.mn==='call')break;const o=r.ops||[];if(r.mn==='mov'&&new RegExp('\\[rsp\\+'+'0x'+off.toString(16)+'\\]$').test(o[0]||'')){got=opVal(code,S,o[1],r);if(got&&got.k==='reg')got=resolveReg(code,S,ins,j,got.v);break}}args.push(got)}
 return args}
function realCall(code,va){// "mov esi,[IAT]" gibi yükleme ise sonraki "call esi" yerini bul
 const b=code.bytes;let p=v2o(code,va);if(p<0)return[va];const r0=X86.decode(b,p,va,code.is64);if(r0.mn==='call'||r0.mn==='jmp')return[va];
 if(r0.mn!=='mov'||!(r0.ops||[])[0])return[];const reg=r0.ops[0];const out=[];let cur=va+r0.len;p+=r0.len;for(let k=0;k<400&&out.length<4;k++){const r=X86.decode(b,p,cur,code.is64);if(!r.len)break;if(r.mn==='call'&&r.ops[0]===reg)out.push(cur);if(/^ret/.test(r.mn)||(r.ops||[])[0]===reg&&r.mn!=='call'&&r.mn!=='push'&&r.mn!=='cmp'&&r.mn!=='test')break;p+=r.len;cur+=r.len}return out}

// ---------- değerlendirme kuralları ----------
function privOne(p){if(!p)return null;
 if(/SeShutdownPrivilege|SeRemoteShutdownPrivilege/i.test(p))return L(0,'Sadece bilgisayarı kapatma / yeniden başlatma yetkisini açıyor ('+p+'); kurulumların "yeniden başlat" adımı böyledir');
 if(/SeDebugPrivilege/i.test(p))return L(2,'SeDebugPrivilege açıyor: diğer programların (sistem programları dahil) belleğine erişebilmek için. Debugger ve hile/sistem araçları da kullanır');
 if(/SeLoadDriverPrivilege/i.test(p))return L(3,'Sürücü (driver) yükleme yetkisi açıyor: çekirdek seviyesine iniş için kullanılır');
 if(/SeBackupPrivilege|SeRestorePrivilege/i.test(p))return L(2,p+': dosya izinlerini aşarak okuma/yazma yetkisi. Yedekleme programları da kullanır');
 if(/SeTakeOwnershipPrivilege/i.test(p))return L(2,'Dosya/kayıt sahipliğini zorla alma yetkisi ('+p+')');
 if(/SeTcbPrivilege|SeCreateTokenPrivilege|SeAssignPrimaryTokenPrivilege|SeImpersonatePrivilege/i.test(p))return L(2,'Başka kullanıcı adına çalışma yetkisi ('+p+')');
 if(/SeSystemtimePrivilege|SeTimeZonePrivilege|SeIncreaseQuotaPrivilege|SeIncreaseWorkingSetPrivilege|SeLockMemoryPrivilege|SeManageVolumePrivilege|SeCreateSymbolicLinkPrivilege|SeChangeNotifyPrivilege|SeUndockPrivilege/i.test(p))return L(0,p+' açıyor: zararsız bir sistem yetkisi');
 return L(1,p+' yetkisini açıyor')}
function protV(p,isProt,where){if(p==null)return null;const w=where?' ('+where+')':'';
 if(p&0x40||p&0x80)return L(2,'Belleği aynı anda yazılabilir ve çalıştırılabilir '+(isProt?'yapıyor':'ayırıyor')+w+': çalışırken kod yükleme/çözme. JIT motorları (oyun motorları, tarayıcılar) ve paketleyiciler de yapar');
 if(p&0x30)return L(1,'Belleği çalıştırılabilir '+(isProt?'yapıyor':'ayırıyor')+' ('+protName(p)+')'+w);
 return L(0,'Normal veri belleği ('+protName(p)+')'+w)}
function accName(a){if(a===0x1FFFFF||a===0x1F0FFF)return'tam yetki (PROCESS_ALL_ACCESS)';const n=[];if(a&2)n.push('iş parçacığı başlatma');if(a&8)n.push('bellek işlemi');if(a&0x10)n.push('bellek okuma');if(a&0x20)n.push('bellek yazma');if(a&1)n.push('kapatma');if(a&0x400||a&0x1000)n.push('bilgi okuma');if(a&0x800)n.push('durdurma/sürdürme');if(a&0x40)n.push('handle kopyalama');if(a&0x200)n.push('bilgi değiştirme');return n.join(', ')||hx(a)}
const regW=a=>{const v=num(a);if(v==null)return null;return !!(v&(0x2|0x4|0x10000|0x40000|0x80000))};
function regKey(root,sub,act,write){if(!sub)return null;const hk=root&&root.k==='num'?HK[root.v>>>0]||'':'';const p=(hk?hk+'\\':'')+sub;
 if(write===false&&RUNK.test(sub)&&/\\Run(Once)?(\\|$)/i.test(sub))return L(1,'Başlangıç programları listesini sadece okuyor (yazmıyor): '+p);
 if(write===false)return L(0,'Sadece okumak için açtığı anahtar: '+p);
 if(RUNK.test(sub)){if(/Windows Defender|Policies\\System/i.test(sub))return L(3,'Güvenlik ayarı anahtarına '+(act||'erişiyor')+': '+p);if(/Image File Execution Options|Winlogon|AppInit_DLLs/i.test(sub))return L(3,'Sistemin program başlatma davranışını değiştiren anahtar: '+p);return L(2,'Başlangıçta otomatik çalışma anahtarına '+(act||'erişiyor')+': '+p+' (bazı normal programlar da "Windows ile başlat" için kullanır)')}
 if(/\\Uninstall\\|CurrentVersion\\App Paths/i.test(sub))return L(0,'Programlar listesine (Program Ekle/Kaldır) kayıt: '+p+'; kurulumların standart işi');
 if(/^Software\\Classes\\|^\.\w+$|^[\w.-]+\\shell\\open/i.test(sub))return L(0,'Dosya türü / uygulama kaydı: '+p);
 if(/\\Services\\/i.test(sub))return L(1,'Windows servis kaydı: '+p);
 return L(0,'Ayar anahtarı: '+p)}
function procV(cmd,flags){const sus=flags!=null&&flags&4;let r=null;
 if(cmd){const c=cmd.slice(0,160);
  if(/powershell[^\n]*(-e(nc|ncodedcommand)?\s|bypass|-w(indowstyle)?\s+h|downloadstring|iex\b|invoke-expression)/i.test(cmd))r=L(3,'PowerShell ile gizli/kodlanmış komut çalıştırıyor: '+c);
  else if(/vssadmin|bcdedit|wevtutil|wbadmin|schtasks|reg(\.exe)?\s+add|netsh|attrib\s+\+h|icacls|takeown|sc\s+(create|config|stop)/i.test(cmd))r=L(2,'Sistem aracı çalıştırıyor: '+c);
  else if(/\\(Temp|AppData)\\|%TEMP%|%APPDATA%/i.test(cmd))r=L(2,'Geçici / AppData klasöründen program çalıştırıyor: '+c);
  else if(/^\s*"?cmd(\.exe)?"?\s+\/[ck]/i.test(cmd))r=L(1,'Komut satırında komut çalıştırıyor: '+c);
  else r=L(0,'Başlattığı program: '+c)}
 if(sus)return L(Math.max(2,r?r.lvl:0),'Programı askıya alınmış (suspended) başlatıyor'+(cmd?': '+cmd.slice(0,120):'')+'; ardından içine müdahale edilebilir');
 return r}
function keyV(a,c){if(!a)return null;if(a.k==='num')return L(0,'Tek bir tuşu kontrol ediyor ('+vkName(a.v)+'): oyun kontrolü veya kısayol tuşu');
 if(c&&c.loop)return L(3,'Tüm tuşları döngüyle tek tek tarıyor ('+c.loop+'): tuş kaydı (keylogger) yöntemi');return null}
const HOOKN={0:'WH_JOURNALRECORD',1:'WH_JOURNALPLAYBACK',2:'WH_KEYBOARD',3:'WH_GETMESSAGE',4:'WH_CALLWNDPROC',5:'WH_CBT',6:'WH_SYSMSGFILTER',7:'WH_MOUSE',9:'WH_DEBUG',10:'WH_SHELL',11:'WH_FOREGROUNDIDLE',12:'WH_CALLWNDPROCRET',13:'WH_KEYBOARD_LL',14:'WH_MOUSE_LL'};
const RULES={
 AdjustTokenPrivileges:(a,E)=>{if(!E.privs.length)return null;const v=E.privs.map(privOne);const mx=Math.max(...v.map(x=>x.lvl));return L(mx,v.map(x=>x.t).filter((x,i,s)=>s.indexOf(x)===i).join(' · '))},
 LookupPrivilegeValue:a=>privOne(str(a[1])),
 RtlAdjustPrivilege:a=>{const n=num(a[0]);return n!=null&&RTLPRIV[n]?privOne(RTLPRIV[n]):null},
 OpenProcess:a=>{const acc=num(a[0]);if(isCall(a[2],/GetCurrentProcessId/))return L(0,'Kendi işlemine erişim açıyor');if(acc==null)return null;
  if(acc===0x1FFFFF||acc===0x1F0FFF||acc&(2|8|0x20))return L(2,'Başka bir programa güçlü erişim açıyor. İstenen yetki: '+accName(acc));if(acc&1)return L(1,'Başka bir programı kapatabilmek için açıyor. İstenen yetki: '+accName(acc));return L(0,'Başka bir programı sadece bilgi almak için açıyor. İstenen yetki: '+accName(acc))},
 VirtualAlloc:a=>protV(num(a[3]),false),
 VirtualAllocEx:a=>{if(isCur(a[0]))return protV(num(a[4]),false,'kendi belleğinde');const p=num(a[4]);if(p==null)return null;return p&0xF0?L(3,'Başka bir programın içinde çalıştırılabilir bellek ayırıyor (kod yerleştirme hazırlığı)'):L(2,'Başka bir programın içinde veri belleği ayırıyor')},
 VirtualProtect:a=>protV(num(a[2]),true),
 VirtualProtectEx:a=>isCur(a[0])?protV(num(a[3]),true,'kendi belleğinde'):(num(a[3])!=null?L(num(a[3])&0xF0?3:2,'Başka programın bellek iznini '+protName(num(a[3]))+' yapıyor'):null),
 WriteProcessMemory:a=>isCur(a[0])?L(0,'Kendi belleğine yazıyor (kendi kodunu yamalama)'):null,
 ReadProcessMemory:a=>isCur(a[0])?L(0,'Kendi belleğini okuyor'):null,
 CreateRemoteThread:(a,E)=>{if(isCur(a[0]))return L(0,'Kendi içinde iş parçacığı başlatıyor');const st=a[3];if(st&&(st.k==='call'&&/GetProcAddress/.test(st.v)&&st.args&&/LoadLibrary/.test(String(str(st.args[1])))||st.k==='fnptr'&&/LoadLibrary/.test(st.v)||st.k==='sym'&&/LoadLibrary/.test(st.v)))return L(3,'Başka programın içinde LoadLibrary çalıştırıyor: klasik DLL enjeksiyonu');return null},
 SetWindowsHookEx:a=>{const id=num(a[0]);if(id==null)return null;const tid=a[3];const glob=tid&&tid.k==='num'&&tid.v===0;const own=isCall(tid,/GetCurrentThreadId/);const nm=HOOKN[id]||String(id);
  if(id===13)return L(3,'Tüm klavyeyi dinleyen düşük seviye kanca (WH_KEYBOARD_LL): her tuş basışını görür. Kısayol programları da kullanır, tuş kaydedicilerin temel yöntemidir');
  if(id===2)return glob?L(3,'Bütün programların klavye girişine kanca takıyor (WH_KEYBOARD)'):L(1,'Klavye kancası (kendi iş parçacığında)');
  if(id===0)return L(3,'Bütün klavye/fare olaylarını kaydeden kanca (WH_JOURNALRECORD)');
  if(id===14)return L(1,'Fare hareketlerini dinleyen kanca (WH_MOUSE_LL)');
  if(own||!glob)return L(0,'Kendi penceresi için '+nm+' kancası (normal arayüz işi)');return L(1,nm+' kancası (tüm programlarda)')},
 GetAsyncKeyState:(a,E,c)=>keyV(a[0],c),GetKeyState:(a,E,c)=>keyV(a[0],c),
 RegCreateKeyEx:a=>regKey(a[0],str(a[1]),'yazmak için açıyor',regW(a[5])===false?false:true),RegOpenKeyEx:a=>regKey(a[0],str(a[1]),'erişiyor',regW(a[3])),RegCreateKey:a=>regKey(a[0],str(a[1])),RegOpenKey:a=>regKey(a[0],str(a[1]),'bakıyor'),RegSetKeyValue:a=>regKey(a[0],str(a[1]),'yazıyor'),RegDeleteKey:a=>regKey(a[0],str(a[1]),'siliyor'),RegDeleteTree:a=>regKey(a[0],str(a[1]),'siliyor'),
 RegSetValueEx:(a,E)=>{const v=E.regKeys.filter(x=>x.write!==false).map(x=>regKey(x.root,x.sub,'yazıyor')).filter(Boolean);const vn=str(a[1]);if(!v.length)return vn?L(1,'Yazdığı değer adı: '+vn):null;const mx=Math.max(...v.map(x=>x.lvl));return L(mx,(vn?'Değer "'+vn+'" · ':'')+v.filter(x=>x.lvl===mx).map(x=>x.t).slice(0,3).join(' · '))},
 CreateProcess:a=>procV(str(a[0])||str(a[1]),num(a[5])),
 CreateProcessAsUser:a=>procV(str(a[1])||str(a[2]),num(a[6])),
 WinExec:a=>procV(str(a[0]),null),
 ShellExecute:a=>{const vb=str(a[1]),f=str(a[2]),pr=str(a[3]);if(vb&&/runas/i.test(vb))return L(2,'Yönetici yetkisi isteyerek çalıştırıyor (UAC penceresi çıkar): '+(f||'?'));if(f&&/^(https?:|mailto:)/i.test(f))return L(0,'Tarayıcıda / e-postada bağlantı açıyor: '+f);if(f)return procV(f+(pr?' '+pr:''),null);return null},
 ExitWindowsEx:a=>{const f=num(a[0]);if(f==null)return null;const z=f&4?' Açık programları zorla kapatıyor.':'';return L(f&4?1:0,(f&2?'Bilgisayarı yeniden başlatıyor (kurulumların "yeniden başlat" adımı da böyledir).':f&9?'Bilgisayarı kapatıyor.':'Kullanıcının oturumunu kapatıyor (log off).')+z)},
 SetFileAttributes:a=>{const v=num(a[1]);const p=str(a[0]);if(v==null)return null;const P=p?': '+p:'';if(v&6)return L(2,'Dosyayı '+[v&2?'gizli':'',v&4?'sistem dosyası':''].filter(Boolean).join(' ve ')+' yapıyor'+P);return L(0,'Dosya özelliğini '+(v&1?'salt okunur':v&0x80?'normal':v&0x20?'arşiv':hx(v))+' yapıyor'+P)},
 SetClipboardData:(a,E)=>E.wallet?L(2,'Panoya yazıyor ve dosyada kripto cüzdan adresi kalıpları var (adres değiştirme olabilir)'):L(0,'Panoya metin yazıyor (kopyala düğmesi gibi); dosyada cüzdan adresi kalıbı yok'),
 GetClipboardData:(a,E)=>E.wallet?L(2,'Panoyu okuyor ve dosyada kripto cüzdan adresi kalıpları var'):L(0,'Panoyu okuyor (yapıştır gibi); dosyada cüzdan adresi kalıbı yok'),
 GetDC:a=>{const v=a[0];if(!v)return null;if(v.k==='num'&&v.v===0||isCall(v,/GetDesktopWindow/))return L(1,'Tüm ekranın çizim alanını alıyor (ekran görüntüsü için de kullanılır)');if(v.k!=='reg')return L(0,'Kendi penceresinin çizim alanını alıyor (normal çizim)');return null},
 BitBlt:(a,E)=>{const s=a[5];if(!s)return null;if(s.k==='call'&&/^(GetDC|GetWindowDC|GetDCEx)$/.test(s.v)){const g=E.argsOf(s);const g0=g&&g[0];if(g0&&(g0.k==='num'&&g0.v===0||isCall(g0,/GetDesktopWindow/)))return L(2,'Ekranın tamamını kopyalıyor (ekran görüntüsü alma)');if(g0&&g0.k!=='reg')return L(0,'Bir pencerenin içeriğini kopyalıyor (normal çizim)')}if(s.k==='call'&&/CreateCompatibleDC/.test(s.v))return L(0,'Bellekteki resmi pencereye çiziyor (normal çizim / çift tamponlama)');return null},
 URLDownloadToFile:a=>{const u=str(a[1]),p=str(a[2]);return L(2,'İnternetten dosya indirip diske kaydediyor'+(u?': '+u:'')+(p?' → '+p:''))},
 InternetOpenUrl:a=>{const u=str(a[1]);return u?L(1,'Bağlandığı adres: '+u):null},
 WinHttpConnect:a=>{const h=str(a[1]);return h?L(1,'Bağlandığı sunucu: '+h):null},
 InternetConnect:a=>{const h=str(a[1]);return h?L(1,'Bağlandığı sunucu: '+h):null},
 CreateFile:a=>{const p=str(a[0]);if(!p)return null;if(SENSF.test(p))return L(3,'Hassas bir dosyayı açıyor: '+p);if(/^\\\\\.\\(PhysicalDrive\d|[A-Z]:$)/i.test(p))return L(3,'Diski doğrudan (dosya sistemini atlayarak) açıyor: '+p);return L(0,'Açtığı dosya: '+p)},
 CopyFile:a=>{const p=str(a[0]);if(!p)return null;return SENSF.test(p)?L(3,'Hassas bir dosyayı kopyalıyor: '+p):L(0,'Kopyaladığı dosya: '+p)},
 DeleteFile:a=>{const p=str(a[0]);return p?L(SENSF.test(p)?1:0,'Sildiği dosya: '+p):null},
 MoveFileEx:a=>{const f=num(a[2]);if(f!=null&&f&4&&a[1]&&a[1].k==='num'&&a[1].v===0)return L(0,'Bir dosyayı "bilgisayar yeniden başlayınca silinsin" diye işaretliyor (kurulum/güncelleme artığı temizliği)');if(f!=null&&f&4)return L(1,'Dosyayı yeniden başlatınca taşıyacak şekilde işaretliyor (güncelleme için kullanılır)');return null},
 ShowWindow:a=>{const c=num(a[1]);if(c===0&&isCall(a[0],/GetConsoleWindow/))return L(2,'Kendi konsol penceresini gizliyor (arka planda görünmeden çalışma)');if(c===0)return L(0,'Bir pencereyi gizliyor (normal arayüz işlemi)');if(c!=null)return L(0,'Pencereyi gösteriyor / küçültüyor');return null},
 LoadLibrary:a=>{const n=str(a[0]);return n?L(0,'Yüklediği DLL: '+n):null},LoadLibraryEx:a=>{const n=str(a[0]);return n?L(0,'Yüklediği DLL: '+n):null},
 GetProcAddress:(a,E)=>{const n=str(a[1]);if(!n)return null;const api=E.API[n.replace(/([a-z0-9])[AW]$/,'$1')];return api&&api.w>=6?L(2,'Adresini isimle bulduğu fonksiyon: '+n+' (içe aktarma listesinde görünmeden kullanmak için olabilir)'):L(0,'Adresini bulduğu fonksiyon: '+n)},
 htons:(a,E)=>{const n=num(a[0]);if(n==null||n<=0||n>65535)return null;E.ports.push(n);return L(1,'Kullandığı ağ portu: '+n)},
 TerminateProcess:a=>isCur(a[0])?L(0,'Kendini kapatıyor'):null,
 CreateMutex:a=>{const n=str(a[2]);return L(0,'Programın iki kez açılmasını engellemek için kilit (mutex)'+(n?': '+n:''))},
 FindWindow:a=>{const c=str(a[0]),t=str(a[1]);const n=c||t;if(!n)return null;if(/OllyDbg|x64dbg|x32dbg|IDA|WinDbg|ProcessHacker|Wireshark|procmon|ImmunityDebugger/i.test(n))return L(2,'Analiz aracı penceresi arıyor: '+n);return L(0,'Aradığı pencere: '+n)},
 CryptUnprotectData:(a,E)=>E.browser?L(3,'Windows DPAPI ile şifre çözüyor ve dosyada tarayıcı/şifre dosyası izleri var'):L(1,'Windows DPAPI ile kendi kaydettiği bir veriyi çözüyor olabilir'),
};

// ---------- ana uygulama ----------
function apply(res,F,S,API,norm){const E={privs:[],regKeys:[],ports:[],wallet:false,browser:false,API,argsOf:null};
 const srcLines=k=>{const s=res.sources&&res.sources[k];return s?s.lines:null};const defsC=new Map();const defs=k=>{if(!defsC.has(k)){const l=srcLines(k);defsC.set(k,l?defsOf(l):new Map())}return defsC.get(k)};
 const codeOf=o=>(res.codes||[]).find(c=>c.origin===(o||''))||null;
 E.argsOf=c=>{if(c.args)return c.args;if(c.va!=null&&c.code)return argsAt(c.code,S,c.va,2);return null};
 // her kritik fonksiyon için çağrı yerleri + argümanlar
 const sites=new Map();// name -> [{args,where,c}]
 const want=new Set(Object.keys(RULES));
 for(const f of F.values()){if(!/^api:/.test(f.key||''))continue;const nm=f.key.slice(4).split('#')[0];if(!want.has(nm))continue;const L0=[];
  for(const h of f.hits.slice(0,40)){if(h.src==='line'){const lines=srcLines(h.file);if(!lines)continue;const raw=callArgs(lines,h.line,nm);if(!raw)continue;const D=defs(h.file);
    const args=raw.map(x=>evalArg(x,D));let c=null;if(/GetAsyncKeyState|GetKeyState/.test(nm)&&args[0]&&args[0].k==='sym'){const v=args[0].v;const ctx=lines.slice(Math.max(0,h.line-8),h.line).join('\n');const re=new RegExp('for\\s*\\(\\s*(?:\\w+\\s+)?'+v+'\\s*=\\s*(\\w+)\\s*;\\s*'+v+'\\s*<=?\\s*(0x[0-9a-f]+|\\d+)|for\\s+'+v+'\\s+in\\s+range\\(\\s*(?:(\\d+)\\s*,\\s*)?(\\d+)\\s*\\)|foreach\\s*\\(\\s*\\w+\\s+'+v+'\\s+in\\s+Enum\\.GetValues\\(()()','i');const m=re.exec(ctx);if(m){const hi=m[0].startsWith('foreach')?255:Number(m[2]||m[4]);if(hi>=90)c={loop:'0…'+hi}}}
    L0.push({args,where:{src:'line',file:h.file,line:h.line},c})}}
  for(const cl of (f.calls||[]).slice(0,12)){const code=codeOf(cl.origin);if(!code)continue;for(const va of realCall(code,cl.va)){const args=argsAt(code,S,va,8);if(!args)continue;for(const a of args)if(a&&a.k==='call'&&a.va!=null)a.code=code;L0.push({args,where:{src:'code',va,origin:cl.origin}})}}
  if(L0.length)sites.set(nm,(sites.get(nm)||[]).concat(L0.map(x=>Object.assign(x,{f}))))}
 // çapraz bilgiler
 for(const s of sites.get('LookupPrivilegeValue')||[]){const p=str(s.args[1]);if(p)E.privs.push(p)}
 for(const s of sites.get('RtlAdjustPrivilege')||[]){const n=num(s.args[0]);if(n!=null&&RTLPRIV[n])E.privs.push(RTLPRIV[n])}
 if(!E.privs.length&&sites.has('AdjustTokenPrivileges')){const seen=new Set();for(const s of S){const m=/^Se[A-Z][A-Za-z]+Privilege$/.exec(s.s);if(m&&!seen.has(m[0])){seen.add(m[0]);E.privs.push(m[0])}if(seen.size>8)break}
  for(const k of res.srcOrder||[]){const l=srcLines(k);if(!l)continue;for(const x of l)for(const m of x.matchAll(/\b(SE_[A-Z_]+_NAME)\b|"(Se[A-Z][A-Za-z]+Privilege)"/g)){const p=m[2]||K[m[1]];if(p&&!E.privs.includes(p))E.privs.push(p)}}}
 E.privs=[...new Set(E.privs)];
 for(const nm of ['RegCreateKeyEx','RegOpenKeyEx','RegCreateKey','RegOpenKey','RegSetKeyValue'])for(const s of sites.get(nm)||[]){const sub=str(s.args[1]);if(sub)E.regKeys.push({root:s.args[0],sub,write:nm==='RegOpenKeyEx'?regW(s.args[3]):nm==='RegCreateKeyEx'?(regW(s.args[5])===false?false:true):nm==='RegOpenKey'?null:true})}
 res.ctxEnv={regKeys:E.regKeys.map(k=>({sub:k.sub,write:k.write})),ports:[]};
 for(const s of S.slice(0,60000)){if(!E.wallet&&/[\^(\[]*(bc1|\[13\]|0x\[a-fA-F0-9\]|T\[A-Za-z1-9\]|4\[0-9AB\])[^\s"']{4,}/.test(s.s)&&/[\[\^{\\]/.test(s.s))E.wallet=true;if(!E.browser&&SENSF.test(s.s))E.browser=true;if(E.wallet&&E.browser)break}
 // değerlendir
 const out=[];
 for(const [nm,L0] of sites){const rule=RULES[nm];const vs=[];for(const s of L0){let v=null;try{v=rule(s.args,E,s.c)}catch(e){v=null}if(v)vs.push(Object.assign(v,{where:s.where,f:s.f}))}
  if(!vs.length)continue;const f=L0[0].f;const mx=Math.max(...vs.map(v=>v.lvl));const all0=vs.every(v=>v.lvl===0);const unk=L0.length-vs.length;
  const txt=[...new Set(vs.sort((a,b)=>b.lvl-a.lvl).map(v=>v.t))].slice(0,4);
  f.ctx={lvl:all0&&unk===0?0:mx,label:LV[all0&&unk===0?0:mx],items:vs.slice(0,8).map(v=>({lvl:v.lvl,t:v.t,where:v.where})),checked:L0.length,unknown:unk,text:txt.join(' · ')};
  const fac=f.ctx.lvl===0?0.15:f.ctx.lvl===1?(all0?0.5:1):f.ctx.lvl===2?1.25:1.6;f.w0=f.w0??f.w;f.w=Math.max(0.1,Math.round(f.w*fac*10)/10);
  if(f.ctx.lvl===3&&f.c&&/^(recon|file|obf|exec)$/.test(f.c))f.w=Math.max(f.w,8);
  const pre=f.ctx.lvl===0?'Bağlam kontrol edildi, normal kullanım: ':f.ctx.lvl===3?'Bağlam kontrol edildi, TEHLİKELİ kullanım: ':f.ctx.lvl===2?'Bağlam kontrol edildi, şüpheli kullanım: ':'Bağlam: ';
  f.d=(f.d?f.d+'. ':'')+pre+txt.join(' · ')+(unk>0?' ('+unk+' çağrının argümanı çözülemedi)':'');
  if(f.ctx.lvl===0&&f.m&&!/^T1(083|012|057|082|033)$/.test(f.m)){f.m0=f.m;f.m=undefined}
  out.push(f)}
 if(res.ctxEnv)res.ctxEnv.ports=[...new Set(E.ports)];else res.ctxEnv={regKeys:[],ports:[...new Set(E.ports)]};res.ctxChecked=out.length;return out}
return{apply,argsAt,evalArg,callArgs,defsOf,RULES,K};
})();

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

})();
;if(typeof module!=="undefined")module.exports=Core;