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
