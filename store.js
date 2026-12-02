/* Toonora Store — keeps your whole project (voices, recordings, imported backgrounds, music) safe in this browser, and your own background library. */
(function(){
const S=window.Store={ready:false};let db=null,timer=null;
const open=()=>new Promise(res=>{try{const r=indexedDB.open('toonora',2);r.onupgradeneeded=()=>{const d=r.result;['videos','project','mybgs'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'})})};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}});
window.TDB={get:async()=>db||(db=await open())};
const tx=async(n,m)=>{const d=await window.TDB.get();return d?d.transaction(n,m).objectStore(n):null};
const rq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
S.save=p=>{if(!S.ready)return;clearTimeout(timer);timer=setTimeout(async()=>{try{const s=await tx('project','readwrite');if(s)s.put({id:'current',saved:Date.now(),data:p})}catch(e){}},1200)};
S.load=async()=>{try{const s=await tx('project','readonly');if(!s)return null;const r=await rq(s.get('current'));return r?r.data:null}catch(e){return null}};
S.bgList=async()=>{try{const s=await tx('mybgs','readonly');return s?(await rq(s.getAll())).filter(x=>x.id!=='selftest').sort((a,b)=>b.created-a.created):[]}catch(e){return[]}};
S.bgAdd=async(name,data)=>{const rec={id:Date.now().toString(36)+Math.random().toString(36).slice(2,4),name:String(name||'Background'),data,created:Date.now()};try{const s=await tx('mybgs','readwrite');if(s)s.put(rec)}catch(e){}return rec};
S.bgDel=async id=>{try{const s=await tx('mybgs','readwrite');if(s)s.delete(id)}catch(e){}};
S.test=async()=>{try{const s=await tx('mybgs','readwrite');if(!s)return false;const v='ok'+Date.now();s.put({id:'selftest',data:v,created:0});await new Promise(r=>setTimeout(r,60));const s2=await tx('mybgs','readonly'),r=await rq(s2.get('selftest'));const s3=await tx('mybgs','readwrite');s3.delete('selftest');return !!r&&r.data===v}catch(e){return false}};
/* shrink big phone photos before keeping them */
S.shrink=file=>new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('image'))};im.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,1280/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.86))};im.src=u});
/* background library panel */
window.Gal={render:async()=>{const box=document.querySelector('#bglist');if(!box)return;const L=await S.bgList();box.innerHTML='';
 if(!L.length){box.innerHTML='<p class="hint">Backgrounds you import are kept here so you can use them again in any scene.</p>';return}
 L.forEach(b=>{const d=document.createElement('div');d.className='bgt';d.innerHTML='<img alt=""><div class="row"><button class="chip" data-a="use">Use</button><button class="chip rd" data-a="del">✕</button></div>';d.querySelector('img').src=b.data;
  d.querySelector('[data-a=use]').onclick=()=>{sc().bgImg=b.data;document.querySelector('#m-bg').hidden=true;ui()};
  d.querySelector('[data-a=del]').onclick=async()=>{await S.bgDel(b.id);Gal.render()};box.append(d)})}};
})();
