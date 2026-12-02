/* Toonora built-in cartoon voices: an offline formant speech synthesiser (no API, no backend).
   Each character gets its own voice. Lines are rendered to audio, so they play in Preview AND are mixed into the exported video,
   and the same audio drives the talking pulse. The voice is stylised cartoon speech, not clear human speech; captions carry the words. */
(function(){
const V=window.Voice={},RATE=22050;
const PROF={max:{f0:108,fm:.93,sp:1,jit:.04,vib:.012},oliver:{f0:150,fm:1.03,sp:1.12,jit:.11,vib:.02},mia:{f0:214,fm:1.17,sp:1,jit:.06,vib:.016}},DEFP={f0:160,fm:1.05,sp:1,jit:.06,vib:.015};
const PRESET=[{f:1,s:1},{f:1.12,s:1.12},{f:.88,s:.88}];
const EXP={Angry:{f:.93,s:1.08,a:1.15},Surprised:{f:1.1,s:1.04,a:1},Happy:{f:1.06,s:1.05,a:1},Laughing:{f:1.07,s:1.1,a:1},Serious:{f:.97,s:.95,a:1},Confused:{f:1,s:.93,a:1}};
const VOW={a:[730,1090,2440],e:[530,1840,2480],i:[270,2290,3010],o:[570,840,2410],u:[300,870,2240],y:[300,2100,2900]};
const GL={l:[400,1200,2300],r:[350,1100,1650],w:[300,700,2200],m:[250,1000,2200],n:[250,1500,2300]};
const isV=c=>'aeiouy'.includes(c),PLO='bdgpktcq',FRI='fszhxvj';
const rng=seed=>{let s=seed>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)};
const hash=str=>{let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
V.mode=id=>(typeof P!=='undefined'&&P&&P.vtype&&P.vtype[id])||'cartoon';
V.profile=id=>{const b=PROF[id]||DEFP,p=PRESET[((typeof P!=='undefined'&&P&&P.voices&&P.voices[id])|0)]||PRESET[0],vs=(typeof P!=='undefined'&&P&&P.vset&&P.vset[id])||{};return{f0:b.f0*p.f*(vs.p||1),fm:b.fm,sp:b.sp*p.s*(vs.s||1),jit:b.jit,vib:b.vib}};
const sig=l=>(((typeof P!=='undefined'&&P.voices&&P.voices[l.id])|0))+'|'+(l.exp|0)+'|'+hash(l.text||'')+'|'+JSON.stringify((typeof P!=='undefined'&&P.vset&&P.vset[l.id])||{});
function score(text,prof,ex){const R=rng(hash(text)),segs=[];let t=.04;const sp=prof.sp*ex.s;
 const add=(d,o)=>{segs.push(Object.assign({t0:t,t1:t+d},o));t+=d};
 function word(w,pm,am){let prevV=false,cons=0,stressed=true;
  for(let i=0;i<w.length;i++){const c=w[i];
   if(isV(c)){if(prevV){segs[segs.length-1].t1+=.03/sp;t+=.03/sp;continue}
    add((stressed?.125:.088)/sp,{kind:'v',F:VOW[c].map(x=>x*prof.fm),amp:am,pm:pm*(1+(R()-.5)*prof.jit*2),vz:c==='a'?(stressed?'wide':'open'):(c==='o'||c==='u')?'o':'open'});stressed=false;prevV=true;cons=0;continue}
   prevV=false;cons++;if(cons>3)continue;
   if(GL[c])add(.055/sp,{kind:'v',F:GL[c].map(x=>x*prof.fm),amp:.5*am,pm,vz:c==='w'?'o':c==='m'?'closed':'open'});
   else if(PLO.includes(c)){add(.02/sp,{kind:'s',vz:'bp'.includes(c)?'closed':'open'});add(.014,{kind:'n',amp:.5*am,vz:'bp'.includes(c)?'closed':'open'});if('bdg'.includes(c))add(.03/sp,{kind:'v',F:[200,900,2200].map(x=>x*prof.fm),amp:.25*am,pm})}
   else if(FRI.includes(c))add(.07/sp,{kind:'n',amp:.33*am,voiced:'zvj'.includes(c),pm,vz:c==='h'?'open':'teeth'});
   else add(.05/sp,{kind:'v',F:VOW.a.map(x=>x*prof.fm),amp:.5*am,pm,vz:'open'})}}
 const toks=text.match(/[A-Za-z']+|[.,!?…;:]/g)||[],sents=[];let cur=[];
 toks.forEach(k=>{cur.push(k);if(/[.!?…]/.test(k)){sents.push(cur);cur=[]}});if(cur.length)sents.push(cur);
 sents.forEach(se=>{const words=se.filter(k=>/[A-Za-z']/.test(k[0])),end=se[se.length-1],q=end==='?',xc=end==='!';let wi=0;
  se.forEach(k=>{if(!/[A-Za-z']/.test(k[0])){add(/[,;:]/.test(k)?.17:.3,{kind:'s'});return}
   const pos=words.length>1?wi/(words.length-1):0,last=wi===words.length-1;
   let pm=ex.f*(1.07-.14*pos)*(1+((hash(k.toLowerCase())%7)-3)*.012);if(q&&last)pm*=1.18;if(xc)pm*=1.06;
   word(k.toLowerCase().replace(/'/g,''),pm,ex.a*(xc?1.1:1));wi++;add(.055/sp,{kind:'s'})})});
 add(.08,{kind:'s'});return{segs,total:t}}
function synth(segs,total,prof){const N=Math.ceil(total*RATE)+1,out=new Float32Array(N),F=[500,1500,2500],B=[90,120,170],st=[[0,0],[0,0],[0,0]],co=[[0,0,0],[0,0,0],[0,0,0]];
 let ph=0,a=0,si=0,lastN=0,seed=7;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1;
 const setc=()=>{for(let k=0;k<3;k++){const c=-Math.exp(-2*Math.PI*B[k]/RATE),b=2*Math.exp(-Math.PI*B[k]/RATE)*Math.cos(2*Math.PI*Math.min(F[k],RATE*.45)/RATE);co[k]=[1-b-c,b,c]}};
 for(let n=0;n<N;n++){const t=n/RATE;while(si<segs.length&&t>=segs[si].t1)si++;const g=segs[si];let ta=0,na=0,pm=1;
  if(g&&t>=g.t0){if(g.kind==='v'){ta=g.amp;pm=g.pm;for(let k=0;k<3;k++)F[k]+=(g.F[k]-F[k])*.004}else if(g.kind==='n'){na=g.amp;if(g.voiced){ta=.22;pm=g.pm||1}}}
  a+=(ta-a)*.015;if((n&15)===0)setc();
  const f0=prof.f0*pm*(1+prof.vib*Math.sin(6.283*5.5*t));ph+=f0/RATE;if(ph>=1)ph-=1;
  let y=(1-2*ph)*.9+rnd()*.03;for(let k=0;k<3;k++){const s=st[k],o=co[k][0]*y+co[k][1]*s[0]+co[k][2]*s[1];s[1]=s[0];s[0]=o;y=o}
  let nz=0;if(na>0){const r=rnd();nz=(r-lastN)*na*.9;lastN=r}else lastN=0;
  out[n]=y*a*.12+nz*.35}
 let pk=1e-6;for(let n=0;n<N;n++)if(Math.abs(out[n])>pk)pk=Math.abs(out[n]);const k=.85/pk,fd=Math.floor(RATE*.006);
 for(let n=0;n<N;n++){let g=k;if(n<fd)g*=n/fd;if(N-n<fd)g*=(N-n)/fd;out[n]*=g}return out}
function wav(x){const n=x.length,buf=new ArrayBuffer(44+n*2),dv=new DataView(buf),w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
 w(0,'RIFF');dv.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,RATE,true);dv.setUint32(28,RATE*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)dv.setInt16(44+i*2,Math.max(-1,Math.min(1,x[i]))*32767,true);
 const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return 'data:audio/wav;base64,'+btoa(s)}
V.make=l=>{const pr=V.profile(l.id),nm=(D[l.id].exn||[])[l.exp|0],ex=EXP[nm]||{f:1,s:1,a:1},sc=score(l.text,pr,ex),x=synth(sc.segs,sc.total,pr),ac=getCtx(),b=ac.createBuffer(1,x.length,RATE);
 b.copyToChannel(x,0);l.audio=wav(x);l.syn=1;l.vis=sc.segs.filter(s=>s.vz&&s.vz!=='closed').map(s=>[+s.t0.toFixed(3),+s.t1.toFixed(3),s.vz]);l.vsig=sig(l);BUF.set(l,b);l.dur=b.duration};
V.ensure=()=>{if(typeof P==='undefined'||!P)return;let n=0;
 P.scenes.forEach(s=>s.lines.forEach(l=>{const m=V.mode(l.id);
  if(m==='speech'){if(l.syn){l.audio=null;l.syn=0;BUF.delete(l);l.dur=undefined;n++}return}
  if(!l.text)return;if(!l.audio||(l.syn&&l.vsig!==sig(l))){try{V.make(l);n++}catch(e){}}}));
 if(n&&!V.busy){V.busy=1;try{ui()}finally{V.busy=0}}};
V.sync=()=>{const s=document.querySelector('#vtype');if(s){const c=sc().chars[sel];s.value=(c&&P.vtype&&P.vtype[c.id])||'cartoon'}V.ensure()};
document.addEventListener('DOMContentLoaded',()=>{const q=s=>document.querySelector(s);
 q('#vtype').onchange=e=>{const c=sc().chars[sel];if(!c)return;P.vtype=P.vtype||{};P.vtype[c.id]=e.target.value;ui()};
 q('#vplay').onclick=()=>{const c=sc().chars[sel],id=c?c.id:Object.keys(D)[0],text=q('#tx').value.trim()||'I have a perfect plan for this delivery.';
  if(V.mode(id)==='speech'){tts({id,text});return}
  const l={id,text,exp:c?curExp:0};V.make(l);const ac=getCtx();ac.resume().then(()=>{const s=ac.createBufferSource();s.buffer=BUF.get(l);s.connect(ac.destination);s.start()})};
 V.sync()});

/* ---------- Voice Studio: hear and tune every voice ---------- */
window.VS={};const SAMPLES={max:'I have a perfect plan for this delivery.',oliver:'Plans? Where is the fun in that?',mia:'Let us find a better way.'};
const hasSpeech=()=>!!(window.speechSynthesis&&window.SpeechSynthesisUtterance),devVoices=()=>hasSpeech()?speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)):[];
const esc2=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function playBuf(b){const ac=getCtx();return ac.resume().then(()=>new Promise(res=>{const s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.onended=res;s.start();setTimeout(res,b.duration*1000+400)}))}
function hear(id){const text=SAMPLES[id]||'Hello, this is my voice.';
 if(V.mode(id)==='speech'){if(!hasSpeech()){vsMsg('This phone or app has no speech voices. Open the studio in Chrome, or use the built-in cartoon voice.');return Promise.resolve()}
  return new Promise(res=>{try{const u=ttsU({id,text});u.onend=u.onerror=res;speechSynthesis.cancel();speechSynthesis.speak(u);setTimeout(res,12000)}catch(e){res()}})}
 const l={id,text,exp:0};V.make(l);return playBuf(BUF.get(l))}
function vsMsg(t){const e=document.querySelector('#vsmsg');if(e)e.textContent=t}
function vsRender(){const b=document.querySelector('#vsbody');if(!b)return;const dv=devVoices();
 b.innerHTML='<p class="hint">Hear each character and tune the voice. <b>Cartoon voice</b> is built into the app and is recorded into your video. <b>Device speech</b> is clearer, but only plays while you preview; it cannot be recorded into a video.</p><div class="acard"><b id="vsmsg">'+(hasSpeech()?'Device speech voices found on this phone: '+dv.length:'No device speech voices found here. The cartoon voice still works.')+'</b></div><div class="row"><button class="bb" data-a="all">▶ Hear all three</button><button class="chip" data-a="stop">■ Stop</button><button class="chip" data-a="rec">🎙 Record voices</button></div>';
 Object.keys(D).forEach(id=>{const vs=(P.vset||{})[id]||{},m=V.mode(id),d=D[id];const c=document.createElement('div');c.className='acard';c.dataset.id=id;
  c.innerHTML='<div class="who2"><img alt=""><div><b></b><br><small></small></div></div><label>Voice type<select data-k="type"><option value="cartoon"'+(m==='cartoon'?' selected':'')+'>Cartoon voice (built in, recorded in video)</option><option value="speech"'+(m==='speech'?' selected':'')+'>Device speech (preview only)</option></select></label>'
   +'<label>Pitch <small data-o="p">'+(vs.p||1)+'</small><input type="range" data-k="p" min="0.6" max="1.6" step="0.05" value="'+(vs.p||1)+'"></label><label>Speed <small data-o="s">'+(vs.s||1)+'</small><input type="range" data-k="s" min="0.7" max="1.5" step="0.05" value="'+(vs.s||1)+'"></label>'
   +(dv.length?'<label>Device voice<select data-k="v"><option value="">Automatic</option>'+dv.map(v=>'<option value="'+esc2(v.voiceURI)+'"'+(vs.v===v.voiceURI?' selected':'')+'>'+esc2(v.name+' ('+v.lang+')')+'</option>').join('')+'</select></label>':'')
   +'<div class="row" style="margin-top:6px"><button class="bb" data-a="hear">▶ Hear '+esc2(d.name)+'</button><button class="chip" data-a="reset">Reset</button></div>';
  c.querySelector('img').src=d.av||d.exps[0];c.querySelector('b').textContent=d.name;c.querySelector('small').textContent=d.role;b.append(c)})}
VS.open=()=>{document.querySelector('#m-vs').hidden=false;vsRender()};
document.addEventListener('DOMContentLoaded',()=>{const b=document.querySelector('#vsbody');if(!b)return;
 document.addEventListener('pointerdown',()=>{try{getCtx().resume()}catch(e){}},{once:true,capture:true});
 if(hasSpeech())speechSynthesis.onvoiceschanged=()=>{if(!document.querySelector('#m-vs').hidden)vsRender()};
 b.addEventListener('input',e=>{const t=e.target,k=t.dataset.k;if(k==='p'||k==='s'){const o=t.parentNode.querySelector('[data-o]');if(o)o.textContent=t.value}});
 b.addEventListener('change',e=>{const t=e.target,k=t.dataset.k,card=t.closest('[data-id]');if(!k||!card)return;const id=card.dataset.id;P.vset=P.vset||{};const vs=P.vset[id]=P.vset[id]||{};
  if(k==='type'){P.vtype=P.vtype||{};P.vtype[id]=t.value}else if(k==='p'||k==='s')vs[k]=+t.value;else if(k==='v')vs.v=t.value||undefined;ui();vsRender()});
 b.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const a=t.dataset.a,card=t.closest('[data-id]');
  if(a==='hear'&&card){await getCtx().resume();hear(card.dataset.id)}
  else if(a==='reset'&&card){if(P.vset)delete P.vset[card.dataset.id];if(P.vtype)delete P.vtype[card.dataset.id];ui();vsRender()}
  else if(a==='stop'){try{speechSynthesis.cancel()}catch(x){}}
  else if(a==='all'){await getCtx().resume();for(const id of ['max','oliver','mia'].filter(i=>D[i])){vsMsg('Now speaking: '+D[id].name);await hear(id);await new Promise(r=>setTimeout(r,350))}vsMsg('Done.')}})});

/* ---------- Record voices: go line by line and record or import your own voices ---------- */
window.REC={};const R0={i:0,mr:null,timer:null,t0:0};
const qq=x=>document.querySelector(x),recItems=()=>{const o=[];P.scenes.forEach((s,si)=>s.lines.forEach((l,li)=>o.push({l,si,li})));return o},isRec=l=>!!(l.audio&&!l.syn);
function recMsg(t){const e=qq('#recmsg');if(e)e.textContent=t}
function recRender(){const b=qq('#recbody'),L=recItems();if(!b)return;
 if(!L.length){b.innerHTML='<p>There are no dialogue lines yet. Build an episode or add lines first.</p>';return}
 R0.i=Math.max(0,Math.min(R0.i,L.length-1));const it=L[R0.i],l=it.l,d=D[l.id],n=L.filter(x=>isRec(x.l)).length;
 b.innerHTML='<div class="acard"><small>Line '+(R0.i+1)+' of '+L.length+' · Scene '+(it.si+1)+' · '+n+' recorded by you</small><div class="who2" style="margin-top:6px"><img alt=""><div><b></b><br><small></small></div></div><div class="bigline"></div><b id="recmsg" class="hint"></b>'
  +'<div class="row"><button class="bb recbtn'+(R0.mr?' on':'')+'" data-a="rec">'+(R0.mr?'■ Stop <span id="rect">0.0 s</span>':'● Record')+'</button><button class="chip" data-a="play">▶ Play</button><button class="chip" data-a="syn">Use cartoon voice</button></div>'
  +'<div class="row" style="margin-top:8px"><button class="chip" data-a="prev">◀ Previous</button><button class="bb" data-a="next">Next ▶</button></div></div>'
  +'<div class="row" style="margin:6px 0"><button class="chip" data-a="imp">📂 Import voice files…</button></div><small class="hint">Import: pick several audio files named in order (01, 02, 03…). They are matched to the lines from the current one onward.</small><h4>All lines</h4><div id="lls"></div>';
 b.querySelector('img').src=d.av||d.exps[0];b.querySelector('.who2 b').textContent=d.name;b.querySelector('.who2 b').style.color=d.color;b.querySelector('.who2 small').textContent=isRec(l)?'Your recording is saved ✓ ('+(l.dur?l.dur.toFixed(1)+' s':'')+')':(l.audio?'Cartoon voice for now':'No voice yet');b.querySelector('.bigline').textContent=l.text;
 const box=b.querySelector('#lls');L.forEach((x,i)=>{const r=document.createElement('div');r.className='ll'+(i===R0.i?' cur':'');r.dataset.i=i;r.textContent=(isRec(x.l)?'✅ ':x.l.audio?'🗣 ':'⬜ ')+D[x.l.id].name+': '+x.l.text.slice(0,48);box.append(r)})}
async function recToggle(){
 if(R0.mr){R0.mr.stop();return}
 const it=recItems()[R0.i];if(!it)return;const l=it.l;
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){recMsg('This app cannot use the microphone. Open the studio link in Chrome, or record in your phone’s voice recorder and use Import voice files.');return}
 try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),ch=[],mr=new MediaRecorder(st);R0.mr=mr;R0.t0=Date.now();
  mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  mr.onstop=async()=>{clearInterval(R0.timer);st.getTracks().forEach(t=>t.stop());R0.mr=null;recMsg('Saving…');
   try{const blob=new Blob(ch,{type:mr.mimeType||'audio/webm'});if(blob.size<800)throw new Error('empty');l.audio=await rd(blob);l.syn=0;l.vis=undefined;BUF.delete(l);await decodeLine(l);ui();recRender();recMsg('Saved ✓ ('+l.dur.toFixed(1)+' s). Tap Next for the following line.')}
   catch(e){l.audio=null;l.dur=undefined;ui();recRender();recMsg('That recording was empty or could not be read. Check the microphone permission and try again.')}};
  mr.start(250);R0.timer=setInterval(()=>{const e=qq('#rect');if(e)e.textContent=((Date.now()-R0.t0)/1000).toFixed(1)+' s'},200);recRender();recMsg('Recording… speak now, then tap Stop.')}
 catch(e){R0.mr=null;recMsg('The microphone is blocked or unavailable ('+((e&&e.name)||'error')+'). Allow the microphone for this page, or use Import voice files.')}}
REC.open=()=>{R0.i=0;qq('#m-rec').hidden=false;recRender()};
document.addEventListener('DOMContentLoaded',()=>{const b=qq('#recbody');if(!b)return;
 qq('#brec').onclick=()=>{qq('#m-export').hidden=true;REC.open()};
 b.addEventListener('click',async e=>{const row=e.target.closest('.ll');if(row&&!R0.mr){R0.i=+row.dataset.i;recRender();return}
  const t=e.target.closest('button');if(!t)return;const a=t.dataset.a,L=recItems(),it=L[R0.i];if(!it)return;const l=it.l;
  if(a==='rec')recToggle();
  else if(a==='play'){try{await getCtx().resume();if(l.audio){const bf=await decodeLine(l),s=getCtx().createBufferSource();s.buffer=bf;s.connect(getCtx().destination);s.start()}else tts(l)}catch(x){recMsg('Could not play this line.')}}
  else if(a==='syn'){l.audio=null;l.syn=0;BUF.delete(l);Voice.make(l);ui();recRender();recMsg('Cartoon voice restored for this line.')}
  else if(a==='prev'&&!R0.mr){R0.i=Math.max(0,R0.i-1);recRender()}
  else if(a==='next'&&!R0.mr){R0.i=Math.min(L.length-1,R0.i+1);recRender()}
  else if(a==='imp')qq('#frecb').click()});
 qq('#frecb').onchange=async e=>{const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));e.target.value='';const L=recItems();let ok=0,bad=0;
  for(let k=0;k<files.length&&R0.i+k<L.length;k++){const l=L[R0.i+k].l;try{l.audio=await rd(files[k]);l.syn=0;l.vis=undefined;BUF.delete(l);await decodeLine(l);ok++}catch(x){l.audio=null;l.dur=undefined;bad++}}
  ui();R0.i=Math.min(L.length-1,R0.i+ok);recRender();recMsg('Imported '+ok+' voice file'+(ok===1?'':'s')+(bad?' ('+bad+' could not be read)':'')+'.')};
 const vb=qq('#vsbody');if(vb)vb.addEventListener('click',e=>{const t=e.target.closest('button');if(t&&t.dataset.a==='rec'){qq('#m-vs').hidden=true;REC.open()}})});
})();
