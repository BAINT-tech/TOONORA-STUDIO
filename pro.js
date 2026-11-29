/* Toonora Pro Mode — character motion, camera moves, synthesized sound effects, voice-reactive talking.
   Pure browser code, no backend. app.js calls Pro.motion / Pro.cam / Pro.talk / Pro.sfx while rendering and exporting. */
(function(){
const Pr=window.Pro={},q=s=>document.querySelector(s),cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MO=[['none','None'],['walk-in','Walk in'],['in-left','Slide in from left'],['in-right','Slide in from right'],['walk-across','Walk across'],['jump','Jump'],['shake','Shake'],['float','Float'],['pop','Pop in']];
const CAM=[['none','None'],['zoom-in','Slow zoom in'],['zoom-out','Slow zoom out'],['pan-left','Pan left'],['pan-right','Pan right'],['focus','Focus on speaker']];
const SFX=[['pop','Pop'],['whoosh','Whoosh'],['ding','Ding'],['boing','Boing'],['buzzer','Buzzer'],['sparkle','Sparkle']];
/* ---------- rendering helpers ---------- */
Pr.motion=(c,o,W,H)=>{const st=o.st||0,r={dx:0,dy:0,sx:1,sy:1,rot:0},ph=(c.x||0)*.13;
 r.sy=1+.007*Math.sin(st*2.4+ph);r.rot=.004*Math.sin(st*1.3+ph);
 if(o.line&&o.line.id===c.id){const lt=o.lt||0,te=Pr.talk(o.line,lt);r.dy-=Math.sin(Math.min(1,lt/.25)*Math.PI)*H*.012;r.rot+=Math.sin(lt*9)*.022*(.35+te);r.sx*=1+te*.015}
 const mo=c.mo;if(!mo||mo.t==='none'||!mo.t)return r;const dl=+mo.delay||0,d=Math.max(.2,+mo.d||1),p=cl((st-dl)/d,0,1),e=1-Math.pow(1-p,3);
 const step=()=>(p>0&&p<1?-Math.abs(Math.sin(st*11))*H*.018:0);
 switch(mo.t){
 case 'in-left':r.dx=(-18-c.x)*(1-e);break;case 'in-right':r.dx=(118-c.x)*(1-e);break;
 case 'walk-in':r.dx=((c.x<=50?-18:118)-c.x)*(1-e);r.walk=p>0&&p<1;r.dy=P.style==='classic'?step():0;break;
 case 'walk-across':r.dx=-15+30*cl(st/Math.max(1,o.sd||5),0,1);r.walk=true;r.dy=P.style==='classic'?-Math.abs(Math.sin(st*10))*H*.012:0;break;
 case 'jump':if(st>dl&&st<dl+d)r.dy=-Math.abs(Math.sin((st-dl)/d*Math.PI*2))*H*.12;break;
 case 'shake':if(st>dl&&st<dl+d)r.dx=Math.sin(st*45)*.8;break;
 case 'float':r.dy=Math.sin(st*2.2)*H*.015;break;
 case 'pop':r.sx=r.sy=p<=0?.001:(p<1?e*(1+.2*Math.sin(p*Math.PI)):1);break}
 return r};
Pr.cam=(g,W,H,s,o)=>{const k=s.cam,zp=cl(o.zp||0,0,1);if(!k||k==='none')return;let z=1,tx=0;
 if(k==='zoom-in')z=1+.18*zp;else if(k==='zoom-out')z=1.18-.18*zp;else if(k==='pan-left'){z=1.12;tx=W*.05*(1-2*zp)}else if(k==='pan-right'){z=1.12;tx=-W*.05*(1-2*zp)}
 else if(k==='focus'){const c=o.line&&s.chars.find(c=>c.id===o.line.id),k2=Math.min(1,zp*3);z=1+.22*k2;tx=c?-(c.x/100*W-W/2)*.7*k2:0}
 g.translate(W/2+tx,H/2);g.scale(z,z);g.translate(-W/2,-H/2)};
const ENV=new WeakMap();
Pr.talk=(l,lt)=>{if(typeof P!=='undefined'&&P.talk===false)return 0;const b=typeof BUF!=='undefined'?BUF.get(l):null;if(!b)return 0;let e=ENV.get(b);
 if(!e){const d=b.getChannelData(0),w=Math.max(1,Math.floor(b.sampleRate*.05)),n=Math.ceil(d.length/w);e=new Float32Array(n);let mx=1e-6;
  for(let i=0;i<n;i++){let s=0,c=0;for(let j=i*w;j<Math.min(d.length,(i+1)*w);j+=4){s+=d[j]*d[j];c++}e[i]=Math.sqrt(s/Math.max(1,c));if(e[i]>mx)mx=e[i]}
  for(let i=0;i<n;i++){const v=e[i]/mx;e[i]=v<.12?0:v}ENV.set(b,e)}
 return e[Math.floor((lt||0)/.05)]||0};
/* ---------- synthesized sound effects ---------- */
Pr.sfx=(ac,dest,name,when,nodes)=>{
 const osc=(type,f0,f1,t0,dur,pk)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f1,t0+dur);
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(pk,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+.01+dur);o.connect(g);g.connect(dest);o.start(t0);o.stop(t0+dur+.05);if(nodes)nodes.push(o)};
 if(name==='pop')osc('sine',700,140,when,.14,.6);
 else if(name==='ding'){osc('sine',988,988,when,.9,.4);osc('sine',1976,1976,when,.6,.2)}
 else if(name==='boing'){osc('triangle',180,520,when,.18,.5);osc('triangle',520,160,when+.18,.35,.5)}
 else if(name==='buzzer')osc('sawtooth',120,110,when,.45,.3);
 else if(name==='sparkle')[1200,1600,2000,2600].forEach((f,i)=>osc('sine',f,f*1.02,when+i*.07,.15,.3));
 else if(name==='whoosh'){const n=ac.createBuffer(1,Math.floor(ac.sampleRate*.7),ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(300,when);f.frequency.exponentialRampToValueAtTime(3500,when+.6);
  g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(.5,when+.25);g.gain.exponentialRampToValueAtTime(.0001,when+.65);s.connect(f);f.connect(g);g.connect(dest);s.start(when);s.stop(when+.7);if(nodes)nodes.push(s)}};
/* ---------- Pro panel ---------- */
Pr.tab='motion';
Pr.open=t=>{if(t)Pr.tab=t;q('#m-pro').hidden=false;rend()};
function rend(){const b=q('#pbody');if(!b)return;const s=P.scenes[cur];document.querySelectorAll('#ptabs button').forEach(x=>x.classList.toggle('on',x.dataset.pt===Pr.tab));
 const head='<div class="row" style="margin-bottom:8px"><label class="chip">Scene <select id="psc">'+P.scenes.map((_,i)=>'<option value="'+i+'"'+(i===cur?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label><button class="bb" data-a="prev">▶ Preview this scene</button></div>';
 let h='';
 if(Pr.tab==='motion'){h=s.chars.length?s.chars.map((c,i)=>{const m=c.mo||{t:'none',delay:0,d:1};return '<div class="acard"><b>'+esc(D[c.id].name)+'</b><div class="row"><select data-k="mt" data-i="'+i+'" aria-label="Motion">'+MO.map(x=>'<option value="'+x[0]+'"'+(m.t===x[0]?' selected':'')+'>'+x[1]+'</option>').join('')+'</select></div><div class="row"><label>Start after (s)<input type="number" min="0" max="20" step="0.1" data-k="mdl" data-i="'+i+'" value="'+(+m.delay||0)+'"></label><label>Length (s)<input type="number" min="0.2" max="10" step="0.1" data-k="md" data-i="'+i+'" value="'+(+m.d||1)+'"></label></div></div>'}).join(''):'<p class="hint">Add characters to this scene first.</p>';h+='<small class="hint">Motion plays in Preview and in the rendered video. Characters keep their set positions in the editor.</small>'}
 else if(Pr.tab==='cam'){h='<div class="row">'+CAM.map(x=>'<button class="chip'+((s.cam||'none')===x[0]?' on':'')+'" data-cam="'+x[0]+'">'+x[1]+'</button>').join('')+'</div><small class="hint">The camera move runs across the whole scene. Speech bubbles and captions stay fixed.</small>'}
 else if(Pr.tab==='sfx'){const L=s.sfx||[];h='<div class="row"><select id="psn">'+SFX.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('')+'</select><label>At (s)<input type="number" id="psa" min="0" max="60" step="0.1" value="0"></label><button class="bb" data-a="sadd">Add</button></div>'
  +(L.length?L.map((f,i)=>'<div class="acard row"><b>'+esc((SFX.find(x=>x[0]===f.n)||[0,f.n])[1])+'</b><small>at '+(+f.at||0)+' s</small><div class="sp"></div><button class="chip" data-a="stest" data-n="'+esc(f.n)+'">▶</button><button class="chip rd" data-a="sdel" data-i="'+i+'">✕</button></div>').join(''):'<p class="hint">No sound effects in this scene yet.</p>')
  +'<div class="row" style="margin-top:8px">'+SFX.map(x=>'<button class="chip" data-a="stest" data-n="'+x[0]+'">▶ '+x[1]+'</button>').join('')+'</div><small class="hint">Sounds are generated in your browser and are included in the rendered video.</small>'}
 else{h='<label class="chk"><input type="checkbox" data-k="talk"'+(P.talk===false?'':' checked')+'> Mouth and talking motion follow the voice volume</label><small class="hint">With your original art, the speaking character switches between your real pose frames and the face in the speech bubble opens and closes with the voice. With the cartoon rig, the mouth itself opens and closes with the voice volume. It follows volume, not exact vowel shapes.</small>'}
 b.innerHTML=head+h}
function commit(){ui();rend()}
document.addEventListener('DOMContentLoaded',()=>{const b=q('#pbody');if(!b)return;
 q('#ptabs').onclick=e=>{const t=e.target.closest('button');if(t){Pr.tab=t.dataset.pt;rend()}};
 b.addEventListener('change',e=>{const t=e.target;if(t.id==='psc'){cur=+t.value;sel=-1;selI=-1;ui();rend();return}const k=t.dataset.k,s=P.scenes[cur];if(!k)return;
  if(k==='talk'){P.talk=t.checked;ui();return}
  const c=s.chars[+t.dataset.i];if(!c)return;c.mo=c.mo||{t:'none',delay:0,d:1};
  if(k==='mt')c.mo.t=t.value;else if(k==='mdl')c.mo.delay=cl(parseFloat(t.value)||0,0,20);else if(k==='md')c.mo.d=cl(parseFloat(t.value)||1,.2,10);
  if(c.mo.t==='none')delete c.mo;ui()});
 b.addEventListener('input',e=>{if(/^(mdl|md)$/.test(e.target.dataset.k||''))e.target.dispatchEvent(new Event('change',{bubbles:true}))});
 b.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset,s=P.scenes[cur];
  if(d.cam!=null){s.cam=d.cam;commit();return}
  if(d.a==='prev'){q('#m-pro').hidden=true;play(false,cur);return}
  if(d.a==='sadd'){(s.sfx=s.sfx||[]).push({n:q('#psn').value,at:cl(parseFloat(q('#psa').value)||0,0,60)});commit();return}
  if(d.a==='sdel'){s.sfx.splice(+d.i,1);commit();return}
  if(d.a==='stest'){const ac=getCtx();ac.resume().then(()=>Pr.sfx(ac,ac.destination,d.n,ac.currentTime+.02))}})});
})();
