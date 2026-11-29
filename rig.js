/* Toonora Rig — layered, animated 2D characters (head, hair, face, torso, arms, legs, shoes) drawn as separate moving parts.
   Real walk and run cycles, arm gestures, blinking, eyebrows, expressions and mouth shapes driven by the voice volume.
   Draw with: Rig.draw(ctx, id, {t, act, exp, env}) — origin at the feet, 1 unit = character height. */
(function(){
const R=window.Rig={},OUT='#1b1226',TAU=Math.PI*2;
R.ACTIONS=['Standing','Walking','Running','Talking','Thinking','Pointing','Waving','Excited'];
const SK='#c8793e';
const SPEC={
 max:{skin:SK,shade:'#a05e2d',hair:'#17100d',pants:'#2a2a30',hi:'#43434d',pw:[.15,.14],shoe:['#1f4fe0','#ffffff'],seed:1.3},
 oliver:{skin:SK,shade:'#a05e2d',hair:'#17100d',pants:'#2a2a30',hi:'#43434d',pw:[.15,.14],shoe:['#e11d2e','#ffffff'],seed:2.9},
 mia:{skin:'#cc8c57',shade:'#a56b3b',hair:'#2a1510',pants:'#4d86e0',hi:'#7aa8f0',pw:[.185,.195],shoe:['#7c4dff','#ffffff'],seed:4.4,lip:'#d6336c'}};
const EXPR={Happy:{sm:.9,bi:-.006,bo:-.01,op:.18},Serious:{sm:0,bi:.006,bo:.002,op:0},Surprised:{sm:0,bi:-.03,bo:-.03,op:.8,ew:1.25,o:1},
 Angry:{sm:-.7,bi:.018,bo:-.008,op:.22,es:.78},Confused:{sm:-.25,bi:-.02,bo:.004,op:0,skew:1},Laughing:{sm:1,bi:-.012,bo:-.014,op:.72,closed:1},Normal:{sm:.25,bi:0,bo:0,op:0}};
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k;
/* ---- drawing helpers ---- */
function limbs(g,segs,fill){g.lineCap='round';g.lineJoin='round';g.strokeStyle=OUT;
 segs.forEach(s=>{g.lineWidth=s[2]+.016;g.beginPath();g.moveTo(s[0][0],s[0][1]);g.lineTo(s[1][0],s[1][1]);g.stroke()});
 segs.forEach((s,i)=>{g.strokeStyle=Array.isArray(fill)?fill[i]:fill;g.lineWidth=s[2];g.beginPath();g.moveTo(s[0][0],s[0][1]);g.lineTo(s[1][0],s[1][1]);g.stroke()})}
function poly(g,pts,fill,lw){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();g.lineWidth=lw||.011;g.strokeStyle=OUT;g.lineJoin='round';g.stroke()}
function ell(g,x,y,rx,ry,fill,lw,rot){g.beginPath();g.ellipse(x,y,Math.max(rx,.0001),Math.max(ry,.0001),rot||0,0,TAU);if(fill){g.fillStyle=fill;g.fill()}if(lw!==0){g.lineWidth=lw||.011;g.strokeStyle=OUT;g.stroke()}}
function ik(l1,l2,sx,sy,tx,ty,out){let dx=tx-sx,dy=ty-sy,d=Math.hypot(dx,dy);d=cl(d,Math.abs(l1-l2)+.002,l1+l2-.002);const th=Math.atan2(dy,dx),A=Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
 const c=[[th+A],[th-A]].map(a=>[sx+l1*Math.cos(a[0]),sy+l1*Math.sin(a[0])]);const pick=out(c[0],c[1]);const e=pick;const ux=tx-e[0],uy=ty-e[1],u=Math.hypot(ux,uy)||1;
 return{e,h:[e[0]+ux/u*l2,e[1]+uy/u*l2]}}
/* ---- face ---- */
function eye(g,S,x,ex,blink,dir){const w=.026*(ex.ew||1),h=.031*(ex.ew||1)*(ex.es||1);
 if(ex.closed||blink){g.beginPath();g.lineWidth=.009;g.strokeStyle=OUT;g.lineCap='round';if(ex.closed){g.arc(x,.008,.022,Math.PI*1.12,Math.PI*1.88)}else{g.moveTo(x-.024,.008);g.quadraticCurveTo(x,.018,x+.024,.008)}g.stroke();return}
 ell(g,x,0,w,h,'#fff',.008);ell(g,x+dir*.004,.002,.0165*(ex.ew||1),.02*(ex.ew||1)*(ex.es||1)+.002,S.eyec||'#4a2a17',0);ell(g,x+dir*.004,.003,.009,.011,'#120a08',0);ell(g,x+dir*.004-.006,-.006,.0055,.0055,'#fff',0);
 if(ex.es&&ex.es<.9){g.save();g.beginPath();g.ellipse(x,0,w+.003,h+.003,0,0,TAU);g.clip();g.fillStyle=S.skin;g.beginPath();g.moveTo(x-.05,-.05);g.lineTo(x+.05,-.05);g.lineTo(x+(x>0?-.03:.03),-.001+(1-ex.es)*.0);g.lineTo(x+(x>0?.03:-.03),-.016);g.closePath();g.fill();g.restore()}}
function mouth(g,S,ex,env,t){const sm=ex.sm,sp=env>.02,open=cl((ex.op||0)*(sp?.35:1)+env*1.0,0,1),w=.036*(1+Math.max(0,sm)*.28)*(ex.o?(.62+.2*open):1)*(1+.2*open),y0=-sm*.011*(ex.o?0:1),sk=ex.skew?.016:0;
 g.save();g.translate(0,.058);g.lineCap='round';g.lineJoin='round';
 if(open<.07){g.beginPath();g.moveTo(-w,y0+sk);g.quadraticCurveTo(0,sm*.022+.002,w,y0-sk);g.lineWidth=.007;g.strokeStyle=S.lip||OUT;g.stroke();if(S.lip){g.lineWidth=.003;g.strokeStyle=OUT;g.stroke()}}
 else{const dn=open*.034+.003+Math.max(0,sm)*.008;g.beginPath();g.moveTo(-w,y0+sk);g.quadraticCurveTo(0,-.006-sm*.004,w,y0-sk);g.quadraticCurveTo(0,dn*2+y0,-w,y0+sk);g.closePath();g.fillStyle='#5b0f1e';g.fill();
  g.save();g.clip();if(open>.22){g.fillStyle='#fff';g.fillRect(-w,-.004,w*2,Math.min(.014,open*.022))}if(open>.4){g.fillStyle='#e0647d';g.beginPath();g.ellipse(0,dn*1.5+y0,w*.55,dn*.55,0,0,TAU);g.fill()}g.restore();
  g.lineWidth=S.lip?.0075:.006;g.strokeStyle=S.lip||OUT;g.stroke();if(S.lip){g.lineWidth=.0028;g.strokeStyle=OUT;g.stroke()}}
 g.restore()}
function face(g,id,S,ex,env,t,blink){
 const bi=ex.bi||0,bo=ex.bo||0;[-1,1].forEach(s=>{const asym=ex.skew?(s<0?-.016:.01):0;g.beginPath();g.lineCap='round';g.lineWidth=id==='mia'?.0085:.0115;g.strokeStyle=S.hair;
  g.moveTo(s*.013,-.052+bi+asym);g.quadraticCurveTo(s*.04,-.063+(bi+bo)/2+asym-(ex.ew?.006:0),s*.07,-.05+bo+asym);g.stroke()});
 eye(g,S,-.04,ex,blink,1);eye(g,S,.04,ex,blink,1);
 g.beginPath();g.lineWidth=.005;g.strokeStyle=S.shade;g.lineCap='round';g.moveTo(-.006,.028);g.quadraticCurveTo(0,.036,.008,.03);g.stroke();
 mouth(g,S,ex,env,t)}
/* ---- hair ---- */
function hairBack(g,id,S,t,sway){if(id!=='mia')return;g.save();g.translate(.02,-.93);g.rotate(sway);
 [[-.1,.4,.07],[.0,.46,.085],[.1,.4,.07]].forEach((b,k)=>{g.beginPath();g.moveTo(b[0]-b[2]*.5,0);g.quadraticCurveTo(b[0]-b[2]*.9,b[1]*.5,b[0]-b[2]*.45+Math.sin(sway*3+k)*.01,b[1]);g.lineTo(b[0]+b[2]*.45+Math.sin(sway*3+k)*.01,b[1]);g.quadraticCurveTo(b[0]+b[2]*.9,b[1]*.5,b[0]+b[2]*.5,0);g.closePath();g.fillStyle=S.hair;g.fill();g.lineWidth=.011;g.strokeStyle=OUT;g.stroke();
  g.strokeStyle='#5a3328';g.lineWidth=.004;for(let y=.03;y<b[1]-.01;y+=.028){g.beginPath();g.moveTo(b[0]-b[2]*.35,y);g.lineTo(b[0],y+.016);g.lineTo(b[0]+b[2]*.35,y);g.stroke()}});g.restore()}
function hairFront(g,id,S){
 g.save();g.beginPath();g.ellipse(0,0,.092,.102,0,0,TAU);g.clip();g.fillStyle=S.hair;
 if(id==='max'){g.beginPath();g.moveTo(-.1,-.12);g.lineTo(.1,-.12);g.lineTo(.1,-.03);g.lineTo(.09,-.035);g.quadraticCurveTo(.05,-.082,0,-.078);g.quadraticCurveTo(-.05,-.082,-.09,-.035);g.lineTo(-.1,-.03);g.closePath();g.fill()}
 else if(id==='oliver'){g.beginPath();g.moveTo(-.1,-.12);g.lineTo(.1,-.12);g.lineTo(.1,-.03);g.lineTo(.088,-.04);g.quadraticCurveTo(.05,-.085,.01,-.075);g.quadraticCurveTo(-.04,-.088,-.088,-.04);g.lineTo(-.1,-.03);g.closePath();g.fill()}
 else{g.beginPath();g.moveTo(-.1,-.12);g.lineTo(.1,-.12);g.lineTo(.1,-.02);g.lineTo(.09,-.03);g.quadraticCurveTo(.05,-.088,0,-.082);g.quadraticCurveTo(-.05,-.088,-.09,-.03);g.lineTo(-.1,-.02);g.closePath();g.fill();g.strokeStyle='#5a3328';g.lineWidth=.0035;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*.016,-.08);g.quadraticCurveTo(i*.03+.02,-.1,.05+i*.006,-.112);g.stroke()}}
 g.restore();
 if(id==='max'){g.fillStyle=S.hair;for(let a=-170;a<=-10;a+=15){const r=a*Math.PI/180,x=Math.cos(r)*.088,y=Math.sin(r)*.098;ell(g,x,y,.03+((a/15)%2?0:.006),.03,S.hair,.008)}for(let a=-168;a<=-12;a+=15){const r=a*Math.PI/180;ell(g,Math.cos(r)*.086,Math.sin(r)*.096,.027,.027,S.hair,0)}}
 else if(id==='oliver'){for(let i=0;i<13;i++){const a=(-166+i*12.5)*Math.PI/180,len=.05+((i*7)%5)*.01,x=Math.cos(a)*.085,y=Math.sin(a)*.095,tx=x+Math.cos(a+(i%2?.18:-.18))*len,ty=y+Math.sin(a+(i%2?.18:-.18))*len;
  g.lineCap='round';g.strokeStyle=OUT;g.lineWidth=.03;g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke();g.strokeStyle=S.hair;g.lineWidth=.02;g.beginPath();g.moveTo(x,y);g.lineTo(tx,ty);g.stroke()}
  g.fillStyle=S.hair;g.beginPath();g.ellipse(0,-.075,.084,.03,0,Math.PI,TAU);g.fill()}
 else{ell(g,.045,-.1,.04,.03,S.hair,.008);ell(g,.06,-.108,.02,.018,'#7c4dff',.007)}}
/* ---- clothing ---- */
function torso(g,id,S,t){
 const body=[[-.05,-.782],[-.118,-.738],[-.14,-.69],[-.125,-.6],[-.108,-.455],[.108,-.455],[.125,-.6],[.14,-.69],[.118,-.738],[.05,-.782]];
 if(id==='max'){poly(g,body,'#1f4fe0');poly(g,[[-.04,-.782],[0,-.69],[.04,-.782],[.028,-.72],[0,-.66],[-.028,-.72]].slice(0,3),'#ffffff',.008);poly(g,[[-.108,-.5],[.108,-.5],[.108,-.455],[-.108,-.455]],'#fff',.009);g.fillStyle='#1f4fe0';g.fillRect(-.108,-.482,.216,.01);
  poly(g,[[-.045,-.785],[-.02,-.735],[.02,-.735],[.045,-.785]],'#ffffff',.007);g.fillStyle='#fff';g.font='900 .05px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=.007;g.strokeStyle='#fff';g.fillText('M',.058,-.63);
  g.beginPath();g.moveTo(0,-.72);g.lineTo(0,-.5);g.lineWidth=.006;g.strokeStyle=OUT;g.stroke()}
 else if(id==='oliver'){poly(g,body,'#e11d2e');g.beginPath();g.ellipse(0,-.77,.07,.028,0,0,TAU);g.fillStyle='#b3101f';g.fill();g.lineWidth=.009;g.strokeStyle=OUT;g.stroke();
  poly(g,[[-.07,-.57],[.07,-.57],[.09,-.49],[-.09,-.49]],'#c9141f',.009);
  g.beginPath();g.moveTo(-.025,-.76);g.lineTo(-.03,-.66);g.moveTo(.025,-.76);g.lineTo(.03,-.66);g.lineWidth=.006;g.strokeStyle='#fff';g.stroke();
  poly(g,[[.045,-.675],[.05,-.715],[.065,-.695],[.08,-.715],[.095,-.695],[.108,-.715],[.113,-.675]],'#fff',.004)}
 else{poly(g,[[-.05,-.782],[-.118,-.738],[-.136,-.69],[-.124,-.6],[-.12,-.585],[.12,-.585],[.124,-.6],[.136,-.69],[.118,-.738],[.05,-.782]],'#7c4dff');
  poly(g,[[-.105,-.585],[.105,-.585],[.108,-.455],[-.108,-.455]],S.skin);poly(g,[[-.11,-.5],[.11,-.5],[.112,-.455],[-.112,-.455]],'#1d1d24',.01);g.fillStyle='#c0c4cc';g.fillRect(-.016,-.495,.032,.034);
  g.fillStyle='#fff';ell(g,-.03,-.655,.022,.014,'#fff',.004,-.4);ell(g,.03,-.655,.022,.014,'#fff',.004,.4);ell(g,-.022,-.635,.014,.01,'#fff',.004,.5);ell(g,.022,-.635,.014,.01,'#fff',.004,-.5)}}
function arm(g,id,S,s,hx,hy){const sx=s*.122,sy=-.7,L1=.158,L2=.15,r=ik(L1,L2,sx,sy,hx,hy,(a,b)=>(s*a[0]>s*b[0]?a:b));
 const sleeve=id==='max'?'#ffffff':id==='oliver'?'#e11d2e':S.skin,w=id==='oliver'?.062:.054;
 limbs(g,[[[sx,sy],r.e,w],[r.e,r.h,w*.9]],sleeve);
 if(id==='max'){[[.62,'#1f4fe0'],[.9,'#ffffff']].forEach(([k,c])=>{const px=lerp(r.e[0],r.h[0],k),py=lerp(r.e[1],r.h[1],k);ell(g,px,py,.026,.01,c,.006,Math.atan2(r.h[1]-r.e[1],r.h[0]-r.e[0])+Math.PI/2)})}
 if(id==='oliver'){const px=lerp(r.e[0],r.h[0],.82),py=lerp(r.e[1],r.h[1],.82);ell(g,px,py,.03,.012,'#b3101f',.006,Math.atan2(r.h[1]-r.e[1],r.h[0]-r.e[0])+Math.PI/2)}
 if(id==='mia'){const px=lerp(r.e[0],r.h[0],.82),py=lerp(r.e[1],r.h[1],.82);ell(g,px,py,.026,.01,'#1d1d24',.005,Math.atan2(r.h[1]-r.e[1],r.h[0]-r.e[0])+Math.PI/2)}
 ell(g,r.h[0],r.h[1],.034,.036,S.skin,.009)}
function legDraw(g,id,S,s,hx,hy,ax,ay,w){const r=ik(.235,.225,hx,hy,ax,ay,(a,b)=>(s*a[0]>s*b[0]?a:b));
 limbs(g,[[[hx,hy],r.e,w[0]],[r.e,[ax,ay],w[1]]],S.pants);
 const px=lerp(hx,r.e[0],.42)+s*.036,py=lerp(hy,r.e[1],.42),ang=Math.atan2(r.e[1]-hy,r.e[0]-hx)-Math.PI/2;g.save();g.translate(px,py);g.rotate(ang);
 g.beginPath();g.rect(-.022,-.03,.044,.06);g.fillStyle=S.hi;g.fill();g.lineWidth=.006;g.strokeStyle=OUT;g.stroke();g.restore();
 const sh=S.shoe,cx=ax+s*.016;ell(g,cx,ay+.04,.078,.018,sh[1],.01);ell(g,cx,ay+.02,.076,.036,sh[0],.011);
 ell(g,cx+s*.042,ay+.026,.03,.022,sh[1],.007);g.lineCap='round';g.lineWidth=.006;g.strokeStyle=sh[1];[-.012,.006].forEach(o=>{g.beginPath();g.moveTo(cx-.03+o*s,ay+.006);g.lineTo(cx-.008+o*s,ay+.012);g.stroke()})}
/* ---- main ---- */
R.draw=(g,id,o)=>{const S=SPEC[id];if(!S)return false;const t=o.t||0,act=R.ACTIONS.includes(o.act)?o.act:'Standing',env=cl(o.env||0,0,1),ex=EXPR[o.exp]||EXPR.Normal;
 const walk=act==='Walking'||act==='Running',run=act==='Running',jump=act==='Excited',f=run?3.3:1.9,ph=t*f*TAU+S.seed,breath=Math.sin(t*2.2+S.seed)*.003,jOff=jump?Math.abs(Math.sin(t*5))*.06:0;
 const blink=((t+S.seed*1.7)%3.7)<.12;
 const bodyY=breath-(walk?Math.abs(Math.sin(ph))*(run?.024:.012):0)-jOff,hipY=-.46+bodyY;
 const lean=run?.1:walk?Math.sin(ph)*.018:Math.sin(t*1.1+S.seed)*.008;
 const sway=Math.sin(t*1.8+S.seed)*.07+(walk?Math.sin(ph)*.12:0)+(jump?Math.sin(t*5)*.15:0);
 g.save();g.lineJoin='round';
 hairBack(g,id,S,t,sway);
 /* legs */
 [-1,1].forEach(s=>{const phl=ph+(s>0?Math.PI:0),lift=walk?Math.max(0,Math.sin(phl)):0,str=walk?Math.cos(phl):0;
  const ax=s*(.064+(walk?(run?.035:.016)*str:0)+(jump?.025:0)),ay=-.018-(walk?(run?.13:.065)*lift:0)-jOff*.85;
  legDraw(g,id,S,s,s*.058,hipY,ax,ay,S.pw)});
 /* upper body */
 g.save();g.translate(0,hipY);g.rotate(lean);g.translate(0,-hipY);g.translate(0,bodyY);
 const hood=id==='oliver';if(hood){g.beginPath();g.ellipse(0,-.77,.09,.04,0,0,TAU);g.fillStyle='#b3101f';g.fill();g.lineWidth=.009;g.strokeStyle=OUT;g.stroke()}
 /* neck */
 ell(g,0,-.79,.032,.03,S.skin,.009);
 torso(g,id,S,t);
 if(hood){g.beginPath();g.moveTo(-.1,-.755);g.quadraticCurveTo(0,-.66,.1,-.755);g.lineWidth=.03;g.strokeStyle=OUT;g.lineCap='round';g.stroke();g.lineWidth=.02;g.strokeStyle='#17171c';g.stroke();ell(g,-.115,-.74,.03,.042,'#17171c',.008);ell(g,.115,-.74,.03,.042,'#17171c',.008)}
 /* arms */
 const sp=o.speaking?1:0,e2=env,T=t;
 let L=[-.14,-.5],Rr=[.14,-.5];
 const sw=Math.sin(ph);
 if(act==='Standing'){L=[-.158,-.44+Math.sin(T*1.5)*.004];Rr=[.158,-.44+Math.sin(T*1.5+1)*.004]}
 else if(act==='Walking'){L=[-.16,-.45+sw*.075];Rr=[.16,-.45-sw*.075]}
 else if(act==='Running'){L=[-.17,-.62+sw*.11];Rr=[.17,-.62-sw*.11]}
 else if(act==='Talking'){L=[-.16,-.45];Rr=[.27+Math.sin(T*6)*.02*(.4+e2),-.63+Math.sin(T*7.5)*.05*(.4+e2)-e2*.04]}
 else if(act==='Thinking'){Rr=[.03,-.755];L=[-.03,-.6]}
 else if(act==='Pointing'){Rr=[.4,-.72+Math.sin(T*3)*.01];L=[-.16,-.45]}
 else if(act==='Waving'){Rr=[.225+Math.sin(T*8)*.045,-.94];L=[-.16,-.45]}
 else if(act==='Excited'){L=[-.21,-.99+Math.sin(T*10)*.02];Rr=[.21,-.99+Math.sin(T*10+1)*.02]}
 if(act==='Thinking'){arm(g,id,S,-1,L[0],L[1]);arm(g,id,S,1,Rr[0],Rr[1])}else{arm(g,id,S,-1,L[0],L[1]);arm(g,id,S,1,Rr[0],Rr[1])}
 /* head */
 const nod=env*.012*Math.sin(t*14),tilt=Math.sin(t*1.3+S.seed)*.025+(act==='Thinking'?.07:0)+env*.03*Math.sin(t*9)+(jump?Math.sin(t*5)*.05:0);
 g.save();g.translate(0,-.775);g.rotate(tilt);g.scale(1.16,1.16);g.translate(0,.775+nod*-1);g.translate(0,-.865);
 [-1,1].forEach(s=>ell(g,s*.093,.005,.02,.026,S.skin,.009));
 ell(g,0,0,.09,.1,S.skin,.011);
 hairFront(g,id,S);
 if(id==='mia'){g.fillStyle='#f0c020';[-1,1].forEach(s=>{g.beginPath();g.arc(s*.098,.045,.016,0,TAU);g.lineWidth=.006;g.strokeStyle='#c99500';g.stroke()})}
 face(g,id,S,ex,env,t,blink);
 g.restore();g.restore();g.restore();return true};

/* ---- project integration: unified action list, old-project migration, UI hooks ---- */
const ORIG={max:['Standing','Walking','Talking','Thinking','Pointing'],mia:['Standing','Walking','Talking','Thinking','Pointing','Waving'],oliver:['Standing','Walking','Running','Talking','Thinking','Pointing','Excited']};
(function(){const C=window.CHARS||{};Object.keys(ORIG).forEach(id=>{const d=C[id];if(!d||d.rig)return;d.pn0=ORIG[id].slice();
 d.pm=R.ACTIONS.map(a=>{let i=d.pn0.indexOf(a);if(i<0)i=d.pn0.indexOf({Running:'Walking',Excited:'Talking',Waving:'Talking'}[a]||'Talking');return i<0?0:i});d.pn=R.ACTIONS.slice();d.rig=true})})();
const mp=(id,i)=>{const o=ORIG[id];if(!o)return i;const n=R.ACTIONS.indexOf(o[i|0]);return n<0?0:n};
R.migrate=p=>{if(!p||!Array.isArray(p.scenes)||p.rv>=2)return p;p.scenes.forEach(s=>{(s.chars||[]).forEach(c=>{c.pose=mp(c.id,c.pose)});(s.lines||[]).forEach(l=>{if(l.pose!=null)l.pose=mp(l.id,l.pose)})});p.rv=2;return p};
R.sync=()=>{const a=document.querySelector('#cstyle'),w=document.querySelector('#wmpos');if(a)a.value=P.style==='rig'?'rig':'classic';if(w)w.value=P.wm||(P.aspect==='9:16'?'tr':'br')};
document.addEventListener('DOMContentLoaded',()=>{const q=s=>document.querySelector(s);
 q('#cstyle').onchange=e=>{P.style=e.target.value;ui()};q('#wmpos').onchange=e=>{P.wm=e.target.value;ui()};
 (function loop(){try{if(!run&&!document.hidden&&!drag&&!document.querySelector('.mod:not([hidden])')&&sc().chars.length)redraw()}catch(e){}setTimeout(loop,70)})();
 R.sync()});
})();
