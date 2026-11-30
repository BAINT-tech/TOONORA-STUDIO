/* Toonora My Videos — keeps every rendered episode in this browser (IndexedDB) so you can play and download it any time. */
(function(){
const V=window.Vid={mem:[]},q=s=>document.querySelector(s);let db=null,urls=[];
const open=()=>new Promise(res=>{try{const r=indexedDB.open('toonora',1);r.onupgradeneeded=()=>r.result.createObjectStore('videos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});
const store=async m=>{db=db||await open();return db?db.transaction('videos',m).objectStore('videos'):null};
V.add=async(blob,name,ext,sec)=>{const rec={id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:String(name||'Episode'),ext,size:blob.size,created:Date.now(),dur:sec,blob};V.mem.unshift(rec);
 try{const s=await store('readwrite');if(s)s.put(rec)}catch(e){}if(q('#m-vid')&&!q('#m-vid').hidden)render();return rec.id};
V.list=async()=>{try{const s=await store('readonly');if(s)return await new Promise(res=>{const r=s.getAll();r.onsuccess=()=>res(r.result.sort((a,b)=>b.created-a.created));r.onerror=()=>res(V.mem)})}catch(e){}return V.mem};
V.del=async id=>{V.mem=V.mem.filter(x=>x.id!==id);try{const s=await store('readwrite');if(s)s.delete(id)}catch(e){}};
const fname=v=>(v.name.replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'toonora-episode')+'.'+v.ext;
async function render(){const box=q('#vlist');urls.forEach(u=>URL.revokeObjectURL(u));urls=[];const L=await V.list();box.innerHTML='';
 if(!L.length){box.innerHTML='<p class="hint">No videos yet. Press Render Video to make one. Every finished video is saved here.</p>';return}
 L.forEach(v=>{const u=URL.createObjectURL(v.blob);urls.push(u);const d=document.createElement('div');d.className='acard';
  d.innerHTML='<video controls playsinline preload="metadata" style="width:100%;max-height:260px;border-radius:10px;background:#000"></video><b></b><br><small></small><div class="row" style="margin-top:6px"><button class="bb" data-a="dl">⬇ Download</button><button class="chip" data-a="sh">📤 Share</button><button class="chip rd" data-a="rm">🗑 Delete</button></div>';
  d.querySelector('video').src=u;d.querySelector('b').textContent=v.name;
  d.querySelector('small').textContent=new Date(v.created).toLocaleString()+' · '+(v.size/1048576).toFixed(1)+' MB · '+v.ext.toUpperCase()+(v.dur?' · '+Math.round(v.dur)+' s':'');
  d.querySelector('[data-a=dl]').onclick=()=>saveFile(fname(v),v.blob);d.querySelector('[data-a=sh]').onclick=async()=>{const f=new File([v.blob],fname(v),{type:v.blob.type||'video/mp4'});try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:v.name});return}}catch(e){if(e&&e.name==='AbortError')return}alert('Sharing is not available here. Use Download.')};d.querySelector('[data-a=rm]').onclick=async()=>{await V.del(v.id);render()};box.append(d)})}
V.open=async()=>{q('#m-vid').hidden=false;await render()};
document.addEventListener('DOMContentLoaded',()=>{q('#rvids').onclick=()=>{q('#res').hidden=true;V.open()};
 q('#m-vid').addEventListener('click',e=>{if(e.target.closest('[data-close]')){urls.forEach(u=>URL.revokeObjectURL(u));urls=[]}})});
})();
