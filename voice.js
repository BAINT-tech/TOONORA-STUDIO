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
V.profile=id=>{const b=PROF[id]||DEFP,p=PRESET[((typeof P!=='undefined'&&P&&P.voices&&P.voices[id])|0)]||PRESET[0];return{f0:b.f0*p.f,fm:b.fm,sp:b.sp*p.s,jit:b.jit,vib:b.vib}};
const sig=l=>(((typeof P!=='undefined'&&P.voices&&P.voices[l.id])|0))+'|'+(l.exp|0)+'|'+hash(l.text||'');
function score(text,prof,ex){const R=rng(hash(text)),segs=[];let t=.04;const sp=prof.sp*ex.s;
 const add=(d,o)=>{segs.push(Object.assign({t0:t,t1:t+d},o));t+=d};
 function word(w,pm,am){let prevV=false,cons=0,stressed=true;
  for(let i=0;i<w.length;i++){const c=w[i];
   if(isV(c)){if(prevV){segs[segs.length-1].t1+=.03/sp;t+=.03/sp;continue}
    add((stressed?.125:.088)/sp,{kind:'v',F:VOW[c].map(x=>x*prof.fm),amp:am,pm:pm*(1+(R()-.5)*prof.jit*2)});stressed=false;prevV=true;cons=0;continue}
   prevV=false;cons++;if(cons>3)continue;
   if(GL[c])add(.055/sp,{kind:'v',F:GL[c].map(x=>x*prof.fm),amp:.5*am,pm});
   else if(PLO.includes(c)){add(.02/sp,{kind:'s'});add(.014,{kind:'n',amp:.5*am});if('bdg'.includes(c))add(.03/sp,{kind:'v',F:[200,900,2200].map(x=>x*prof.fm),amp:.25*am,pm})}
   else if(FRI.includes(c))add(.07/sp,{kind:'n',amp:.33*am,voiced:'zvj'.includes(c),pm});
   else add(.05/sp,{kind:'v',F:VOW.a.map(x=>x*prof.fm),amp:.5*am,pm})}}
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
 b.copyToChannel(x,0);l.audio=wav(x);l.syn=1;l.vsig=sig(l);BUF.set(l,b);l.dur=b.duration};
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
})();
