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
