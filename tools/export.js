/* 從這台瀏覽器匯出衣服圖片(唯讀,不啟動遊戲、不碰雲端)。
   在遊戲網址下任何一個不會啟動遊戲的頁面(例如 /K-POP-Idol-Game/version.js)的主控台貼上整份,再執行:
     galRun({codes:["LOOK-…"]})          只匯出這幾套
     galRun({skip:await galSkip()})       匯出還沒進圖庫的(每一站都會看)
     galState                             看進度;每包好了頁面上會出現下載連結
   編號由 tools/add.py 逐張重算,對不上會停下來。 */
(()=>{ let DB; const db=async()=>DB||(DB=await new Promise((o,n)=>{ const r=indexedDB.open("kpopGame",1); r.onsuccess=()=>o(r.result); r.onerror=()=>n(r.error) }));
const get=async k=>{ const d=await db(); return new Promise(o=>{ const q=d.transaction("kv").objectStore("kv").get(k); q.onsuccess=()=>o(q.result); q.onerror=()=>o(null) }) };
const refs=o=>[...new Set((JSON.stringify(o||{}).match(/blob:[0-9a-f]{32}/g)||[]).map(x=>x.slice(5)))];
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
/* 圖庫每一站已經有的編號 */
window.galSkip=async()=>{ const t=async p=>{ const r=await fetch("/"+p,{cache:"reload"}); if(!r.ok) throw new Error(p+" HTTP "+r.status); return (await r.text()).split("\n").map(x=>x.trim()).filter(Boolean) };
  const one="k-pop-idol-wardrobe", s=new Set(); for(const site of [one,...await t(one+"/sites.txt")]) for(const l of await t(site+"/index.txt")) s.add(l.split(" ")[0]); return s };
/* 全部走一遍,每約 max 位元組包成一個 ZIP,頁面上出現下載連結(要用滑鼠點)。進度看 galState */
window.galRun=async({codes,skip=new Set(),max=150e6,name="衣服圖庫",par=6}={})=>{ const L=(await list(codes)).filter(h=>!skip.has(h)), st=window.galState={all:L.length,i:0,n:0,MB:0,parts:[],miss:[],bad:[],done:false};
  let fs=[], size=0;
  const flush=()=>{ if(!fs.length) return; const b=zip(fs), f=`${name}_${String(st.parts.length+1).padStart(2,"0")}.zip`, a=document.createElement("a"); a.href=URL.createObjectURL(b); a.download=f; a.textContent=f;
    a.style.cssText="display:block;font-size:24px;padding:8px"; if(!st.parts.length) document.body.textContent=""; document.body.appendChild(a); st.parts.push([f,fs.length,b.size]); fs=[]; size=0 };
  for(let i=0;i<L.length;i+=par){ const g=L.slice(i,i+par), got=await Promise.all(g.map(h=>get("blob:"+h)));
    got.forEach((s,k)=>{ const h=g[k]; if(!s) return st.miss.push(h); const m=/^data:([^;,]+);base64,/.exec(s); if(!m||!EXT[m[1]]) return st.bad.push(h);
      const t=atob(s.slice(m[0].length)), u=new Uint8Array(t.length); for(let j=0;j<t.length;j++) u[j]=t.charCodeAt(j); fs.push({name:h+"."+EXT[m[1]],data:u}); size+=u.length; st.n++; st.MB+=u.length/1048576 });
    st.i=i+g.length; if(size>max) flush() }
  flush(); st.done=true; return st } })();
