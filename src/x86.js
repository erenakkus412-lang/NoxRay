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
