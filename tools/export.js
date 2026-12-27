/* 從這台瀏覽器匯出衣服圖片(唯讀,不啟動遊戲、不碰雲端)。
   在遊戲網址下任何一個不會啟動遊戲的頁面(例如 /K-POP-Idol-Game/version.js)的主控台貼上整份,再執行:
     await galPlan()                     看有幾張、多大、哪些不在這台(會讀全部的圖,很慢,會拖慢瀏覽器,少用)
     await galExport({codes:["LOOK-…"]}) 只匯出這幾套
     await galExport({skip:編號集合,part:1})  匯出還沒進圖庫的,一包約 45 MB,從第 1 包開始
   每一張都重算編號,對不上的不放進去。 */
(()=>{ let DB; const db=async()=>DB||(DB=await new Promise((o,n)=>{ const r=indexedDB.open("kpopGame",1); r.onsuccess=()=>o(r.result); r.onerror=()=>n(r.error) }));
const get=async k=>{ const d=await db(); return new Promise(o=>{ const q=d.transaction("kv").objectStore("kv").get(k); q.onsuccess=()=>o(q.result); q.onerror=()=>o(null) }) };
const refs=o=>[...new Set((JSON.stringify(o||{}).match(/blob:[0-9a-f]{32}/g)||[]).map(x=>x.slice(5)))];
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].slice(0,16).map(x=>x.toString(16).padStart(2,"0")).join("");
const EXT={"image/webp":"webp","image/png":"png","image/jpeg":"jpg"};
const T=(()=>{ const t=new Uint32Array(256); for(let i=0;i<256;i++){ let c=i; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[i]=c>>>0 } return t })();
const crc=u=>{ let c=~0; for(let i=0;i<u.length;i++) c=T[(c^u[i])&255]^(c>>>8); return ~c>>>0 };
function zip(fs){ const out=[], cen=[]; let off=0;
  for(const f of fs){ const n=new TextEncoder().encode(f.name), h=new DataView(new ArrayBuffer(30)), c=new DataView(new ArrayBuffer(46)), k=crc(f.data), L=f.data.length;
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(12,33,true); h.setUint32(14,k,true); h.setUint32(18,L,true); h.setUint32(22,L,true); h.setUint16(26,n.length,true);
    c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(14,33,true); c.setUint32(16,k,true); c.setUint32(20,L,true); c.setUint32(24,L,true); c.setUint16(28,n.length,true); c.setUint32(42,off,true);
    out.push(h,n,f.data); cen.push(c,n); off+=30+n.length+L }
  const cs=cen.reduce((a,x)=>a+x.byteLength,0), e=new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,fs.length,true); e.setUint16(10,fs.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  return new Blob([...out,...cen,e],{type:"application/zip"}) }
const list=async codes=>{ const it=await get("items"); return refs(Object.values(it).filter(l=>l&&!l.deleted&&(!codes||codes.includes(l.code)))).sort() };
window.galPlan=async()=>{ let n=0,b=0; const miss=[], ext={}; const L=await list(); for(const h of L){ const s=await get("blob:"+h); if(!s){ miss.push(h); continue } n++; const m=/^data:([^;,]+);base64,/.exec(s); ext[m?.[1]]=(ext[m?.[1]]||0)+1; b+=(s.length-(m?.[0].length||0))*.75 } return {all:L.length,here:n,MB:Math.round(b/1048576),ext,miss} };
window.galExport=async({codes,skip=new Set(),part=1,max=45e6,name="衣服圖庫"}={})=>{ const L=(await list(codes)).filter(h=>!skip.has(h)); let fs=[], size=0, p=1, bad=[], miss=[];
  for(const h of L){ const s=await get("blob:"+h); if(!s){ miss.push(h); continue } const m=/^data:([^;,]+);base64,/.exec(s), n=Math.round((s.length-(m?.[0].length||0))*.75);
    if(size&&size+n>max){ if(p===part) break; p++; size=0; fs=[] } size+=n; if(p!==part) continue;
    if(!m||!EXT[m[1]]||await hash(s)!==h){ bad.push(h); continue }
    const t=atob(s.slice(m[0].length)), u=new Uint8Array(t.length); for(let i=0;i<t.length;i++) u[i]=t.charCodeAt(i); fs.push({name:h+"."+EXT[m[1]],data:u}) }
  if(p<part||!fs.length) return {done:true,miss,bad};
  const b=zip(fs), a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=`${name}_${String(part).padStart(2,"0")}.zip`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  return {file:a.download,n:fs.length,MB:+(b.size/1048576).toFixed(1),bad,miss} } })();
