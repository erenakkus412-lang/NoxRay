// ---------- dil desteği (Türkçe / English) ----------
// Arayüzde gösterilen her metin ekrana basıldıktan sonra sözlükten çevrilir.
// Dosyanın kendi içeriği (kod, metinler, hex, yollar) hiçbir zaman çevrilmez.
const I18N=(()=>{
const EN=/*EN*/{};
let lang='tr';
try{const s=localStorage.getItem('rt-lang');lang=s||((navigator.language||'').toLowerCase().startsWith('tr')?'tr':'en')}catch(e){lang=((navigator.language||'').toLowerCase().startsWith('tr')?'tr':'en')}
const isL=c=>/[\p{L}\p{N}]/u.test(c);
const IDX=new Map();
const tok=(s,i)=>{if(!isL(s[i]))return s[i];let j=i;while(j<s.length&&isL(s[j]))j++;return s.slice(i,j)};
for(const k of Object.keys(EN)){if(!k)continue;const t=tok(k,0);if(!IDX.has(t))IDX.set(t,[]);IDX.get(t).push(k)}
for(const v of IDX.values())v.sort((a,b)=>b.length-a.length);
function tr(s){if(lang!=='en'||!s)return s;const ex=EN[s.trim()];if(ex!==undefined)return s.replace(s.trim(),ex);
 let out='',i=0,last=0;const n=s.length;
 while(i<n){const c=s[i];if(c===' '||c==='\n'||c==='\t'){i++;continue}
  const word=isL(c);if(word&&i>0&&isL(s[i-1])){i++;continue}
  const cand=IDX.get(tok(s,i));let hit=null;
  if(cand)for(const k of cand){if(s.startsWith(k,i)){const e=i+k.length;if(isL(k[k.length-1])&&e<n&&isL(s[e]))continue;hit=k;break}}
  if(hit){out+=s.slice(last,i)+EN[hit];i+=hit.length;last=i}else i++}
 return last?out+s.slice(last):s}
const SKIP='script,style,textarea,pre,code,.hex,.code,[data-notr],.mono';
const skip=p=>{const k=p.closest(SKIP);return !!k&&!(k.classList.contains('mono')&&(k.classList.contains('report')||k.closest('.fvb')))};
function node(t){const p=t.parentElement;if(!p||skip(p))return;if(t.__o===undefined||t.nodeValue!==t.__t)t.__o=t.nodeValue;const v=lang==='en'?tr(t.__o):t.__o;t.__t=v;if(t.nodeValue!==v)t.nodeValue=v}
function attrs(el){for(const a of ['placeholder','aria-label','title']){if(!el.hasAttribute||!el.hasAttribute(a))continue;const k='__a_'+a;if(el[k]===undefined||el.getAttribute(a)!==el[k+'t'])el[k]=el.getAttribute(a);const v=lang==='en'?tr(el[k]):el[k];el[k+'t']=v;if(el.getAttribute(a)!==v)el.setAttribute(a,v)}}
function apply(root){root=root||document.body;if(!root)return;busy=true;try{
 if(root.nodeType===3){node(root);return}
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode())node(t);
 if(root.querySelectorAll){attrs(root);root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(attrs)}}finally{busy=false}}
let busy=false;
const mo=typeof MutationObserver!=='undefined'?new MutationObserver(ms=>{if(busy||lang!=='en')return;for(const m of ms){if(m.type==='characterData')apply(m.target);else for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)apply(n)}}):null;
function start(){if(mo&&document.body)mo.observe(document.body,{childList:true,subtree:true,characterData:true});document.documentElement.lang=lang;apply()}
function set(l){lang=l;try{localStorage.setItem('rt-lang',l)}catch(e){}document.documentElement.lang=l;apply()}
return{tr,apply,start,set,get lang(){return lang},EN};
})();
