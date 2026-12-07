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
