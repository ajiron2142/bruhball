// Gym greybox G test: boots gym-greybox-g/index.html headless, takes screenshots, checks every shot on map G
// (crossing ramps back to their own flipper, REPS and SUPERSET, both orbits and the SPIN BIKE, the SHAKER and its pop
// nest, plates and LUNK via the SHAKER, PUMP PARTY multiball start to finish, speed bag, spotter, skill shot), sweeps real
// flipper shots per feel preset, hunts for traps, and checks the fixed step.
// Setup once: cd tools && npm install @napi-rs/canvas
// Usage: node tools/test-greybox-g.js gym-greybox-g [width] [height] [screenshot prefix]
const fs=require('fs'),path=require('path');const {createCanvas,DOMMatrix:NDM}=require('@napi-rs/canvas');
const dir=process.argv[2]||'gym-greybox-g', W=+process.argv[3]||1920, H=+process.argv[4]||1080, outp=process.argv[5]||'gb';
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const js=/<script>([\s\S]*?)<\/script>/.exec(html)[1];
const errs=[];
function el(id){return {id,hidden:false,style:{},textContent:'',listeners:{},addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f)},focus(){},click(){for(const f of this.listeners.click||[])f({})}};}
const els={};const cv=createCanvas(W,H);cv.style={};cv.addEventListener=()=>{};els['#cv']=cv;
global.window=global;global.innerWidth=W/2;global.innerHeight=H/2;global.devicePixelRatio=2;
global.matchMedia=()=>({matches:false});global.getComputedStyle=()=>({paddingTop:'0px',paddingLeft:'0px',paddingRight:'0px'});
global.DOMMatrix=NDM;global.addEventListener=()=>{};
global.document={createElement:t=>createCanvas(1,1),querySelector:q=>els[q]||(els[q]=el(q)),querySelectorAll:q=>[el(q)],addEventListener(){},fonts:{load:()=>Promise.resolve()},fullscreenEnabled:false};
global.navigator={vibrate:()=>true,userAgent:'node'};global.screen={};
let rafCb=null;global.requestAnimationFrame=f=>{rafCb=f;};global.performance={now:()=>0};
console.warn=(...a)=>errs.push(a.join(' '));
try{eval(js.replace("'use strict';",""));}catch(e){console.log('BOOT ERR',e.stack);process.exit(1);}
const B=window.__BB, F=1/120;
const shot=n=>{B.render();fs.writeFileSync(outp+'-'+n+'.png',cv.toBuffer('image/png'));};
const put=(x,y,vx,vy)=>{B.startGame();B.launch(1);for(let i=0;i<30;i++)B.update(F);const b=B.balls[0];b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.ramp=null;b.hold=0;B.G.saveT=0;B.G.saveUsed=true;return b;};
const run=(sec,f)=>{for(let i=0;i<sec*120;i++){B.update(F);const b=B.balls[0];if(!b||B.G.mode!=='play')return 'gone';if(f){const r=f(b,i);if(r)return r;}}return null;};
const r0=v=>Math.round(v);
const what=process.argv[6]||'all';
try{
 B.applyPreset('bruh');
 shot('title');
 B.startGame();for(let i=0;i<60;i++)B.update(F);shot('start');
 if(what==='all'||what==='shots'){
 // ramps: each one ends on its inlane
 for(const R of B.RAMPS){const b=put((R.mx0+R.mx1)/2,R.my+14,0,-1000);let rode=false,inl=-1,t=null;run(4,(b,i)=>{if(b.ramp)rode=true;if(rode&&!b.ramp&&t===null)t=i/120;for(let k=0;k<2;k++)if(b.inl[k])inl=k;if(inl>=0)return 1;});console.log('ramp',R.name,'rode',rode,'took',t&&t.toFixed(2)+'s','inlane',['left','right'][inl]||'none','lit next',B.RAMPS.map(q=>q.name+':'+(q.lit>0)).join(' '));}
 for(const R of B.RAMPS){let s='';for(const v of [350,400,450,500,600]){const b=put((R.mx0+R.mx1)/2,R.my+10,0,-v);let res='-';run(3,b=>{if(b.ramp&&b.ramp.back)res='back';if(b.ramp&&!b.ramp.back&&b.ramp.s>R.crest)res='over';if(res!=='-'&&!b.ramp)return 1;});s+=v+':'+res+' ';}console.log(R.name,'entry speeds',s);}
 // orbits: up one lane, round the top, down the other; weak ones roll back
 for(const O of B.ORBITS){let s='';for(const v of [500,600,700,800,1000,1200]){const x=(O.mx0+O.mx1)/2;const b=put(x,330,0,-v);const o0=B.G.orbits;let res='-';run(4,b=>{if(B.G.orbits>o0){res='round';return 1;}if(b.ramp&&b.ramp.back)res='back';if(res==='back'&&!b.ramp)return 1;});s+=v+':'+res+' ';}console.log('orbit',O.name,s);}
 {const b=put(44,330,0,-1000);let spun=0;run(4,b=>{});console.log('SLED orbit -> spin turns',B.SPIN.turns,'bench reps',B.BENCH.reps,'bag hits',B.SB.hits,'ball',r0(b.x),r0(b.y));}
 {const b=put(392,330,0,-1000);run(4);console.log('SPIN CLASS orbit -> spin turns',B.SPIN.turns,'bag hits',B.SB.hits,'ball',r0(b.x),r0(b.y));}
 // SHAKER: a straight-up centre shot sinks it, then it fires the ball into the pop nest
 for(const x of [210,218,226]){const b=put(x,420,0,-800);const c0=B.POPS.map(()=>0);let sunk=false;run(2.5,b=>{if(b.hold>0)sunk=true;B.POPS.forEach((p,i)=>{if(p.flash>.2)c0[i]=1;});});console.log('centre shot at x',x,'shaker sank',sunk,'pops hit after',c0.join(''));}
 // REPS: same ramp twice in a row; SUPERSET: one then the other
 {const ride=R=>{const b=B.balls[0];b.x=(R.mx0+R.mx1)/2;b.y=R.my+14;b.vx=0;b.vy=-1000;b.ramp=null;b.hold=0;let on=false;run(3,q=>{if(q.ramp)on=true;else if(on)return 1;});};
  put(100,300,0,0);ride(B.RAMPS[0]);ride(B.RAMPS[0]);console.log('LEG DAY twice -> reps',B.G.reps);
  const s0=B.G.score;ride(B.RAMPS[1]);console.log('then BULK -> superset pays',B.G.score-s0>=20000);}
 // plates and LUNK ALARM: hit each plate face-on along its normal
 {const PN=[.447,.894];for(let k=0;k<3;k++){const p=B.PLATES[k];put(p.x+PN[0]*30,p.y+PN[1]*30,-PN[0]*600,-PN[1]*600);B.PLATES.slice(0,k).forEach(q=>{q.s.on=false;q.fall=1;});run(.3);}
  console.log('plates down',B.PLATES.filter(p=>!p.s.on).length,'LUNK lit',B.LUNK.lit);
  const lit=B.LUNK.lit;const b=put(218,420,0,-800);B.LUNK.lit=lit;B.PLATES.forEach(p=>{p.s.on=false;});run(1);console.log('lit LUNK then SHAKER -> LUNK ALARM lunkT',B.G.lunkT.toFixed(1),'plates reset',B.PLATES.every(p=>p.s.on));}
 {const p=B.PLATES[1];put(p.x-10,p.y-40,0,300);run(.6);console.log('plate hit from behind stays up',B.PLATES.every(q=>q.s.on));}
 // dropped plates are open: with all three down, balls dropped from behind cross the row without bouncing
 {let pass=0;const P=B.PLATES;for(let k=0;k<3;k++){const p=P[k];put(p.x-.447*30,p.y-.894*30,0,250);P.forEach(q=>{q.s.on=false;q.fall=1;});B.LUNK.lit=true;let ok=null;run(.6,b=>{const d=(b.x-p.x)*.447+(b.y-p.y)*.894,vn=b.vx*.447+b.vy*.894;if(vn<0&&d>-20){ok=false;return 1;}if(d>12){ok=true;return 1;}});if(ok)pass++;}console.log('all down: balls from behind pass through',pass+'/3');}
 // PUMP PARTY: three rides light it, the SHAKER starts 3-ball multiball, rides pay jackpots, it ends at one ball
 {const R0=B.RAMPS[0];put(100,300,0,0);const shoot=R=>{const b=B.balls[0];b.x=(R.mx0+R.mx1)/2;b.y=R.my+14;b.vx=0;b.vy=-1000;b.ramp=null;b.hold=0;let on=false;run(3,q=>{if(q.ramp)on=true;else if(on)return 1;});};
  shoot(B.RAMPS[0]);shoot(B.RAMPS[1]);shoot(B.RAMPS[0]);console.log('3 ramps -> pump lit',B.G.pumpLit);
  const b=B.balls[0];b.x=218;b.y=420;b.vx=0;b.vy=-800;b.ramp=null;let most=0,j0=0;
  let mbOn=false,ended=false,i=0;for(;i<60*120;i++){B.update(F);if(B.G.mb)mbOn=true;most=Math.max(most,B.balls.length);
   if(i===4*120&&B.balls.length){const q=B.balls.find(q=>!q.ramp&&!(q.hold>0))||B.balls[0];j0=B.G.jacks;q.x=(R0.mx0+R0.mx1)/2;q.y=R0.my+14;q.vx=0;q.vy=-1000;q.ramp=null;}
   if(mbOn&&!B.G.mb){ended=true;break;}if(B.G.mode!=='play')break;}
  console.log('multiball started',mbOn,'most balls',most,'jackpots',B.G.jacks,'ended',ended,'after',(i/120).toFixed(1)+'s','balls left',B.balls.length,'mode',B.G.mode);}
 // speed bag flurry doubles the spin bike
 {const S=B.SB;B.startGame();B.launch(1);B.update(F);S.flurry=3;S.flurryT=B.G.time;const b2=B.balls[0];b2.x=S.x+30;b2.y=S.y;b2.vx=-500;b2.vy=0;b2.ramp=null;run(.4);console.log('4th quick hit doubles spin',B.G.spinBoostT>0);}
 // spotter: fire the save 60 times per feel, from all over the outlane, and check the ball always comes back into play
 {for(const pr of Object.keys(B.PRESETS)){B.applyPreset(pr);let back=0,kicks=0,again=0;
  for(let k=0;k<60;k++){put(15+(k%12)*2,520,((k*7)%9-4)*25,150+(k%5)*80);B.SPOT.lit=true;let kicked=false,ok=false;
   run(6,(q,i)=>{if(!kicked&&!B.SPOT.lit)kicked=true;if(kicked&&!q.ramp&&q.x>80&&q.y<560){ok=true;return 1;}});
   if(kicked)kicks++;if(ok){back++;if(run(1,q=>q.x<40&&q.y>560?1:null)===1)again++;}}
  console.log('spotter',pr,'saves',kicks,'back in play',back,'fell straight back down the outlane',again);}B.applyPreset('bruh');
  const b2=put(26,560,0,200);B.SPOT.lit=false;const r=run(2);console.log('unlit spotter: ball',r);}
 // skill shot
 {let s='';for(let p=.5;p<=1.001;p+=.05){B.startGame();B.update(F);B.launch(p);const b=B.balls[0];let lane=-1;for(let i=0;i<4*120;i++){B.update(F);for(let k=0;k<4;k++)if(b.laneIn&&b.laneIn[k])lane=k;if(lane>=0)break;}s+=p.toFixed(2)+':'+(lane<0?'-':'GAIN'[lane])+' ';}console.log('plunge -> lane',s);}
 }
 if(what==='all'||what==='sweep'){
 // real flipper shots per preset: feed from each inlane, flip after a delay, record where it goes
 for(const pre of Object.keys(B.PRESETS)){B.applyPreset(pre);
 const feeds=[['left',58,570,.892,.452,'L'],['right',380,568,-.892,.452,'R']];
 for(const [nm,x,y,ux,uy,side] of feeds){const res={};
  for(let d=.30;d<=.80;d+=.005){const b=put(x,y,ux*260,uy*260);B.keys.L=B.keys.R=false;let out='drain/none',flipped=false,t0=-1;
   B.PLATES.forEach(p=>{p.s.on=true;p.fall=0;});const sb0=B.SB.hits,bn0=B.BENCH.hits;
   const r=run(2.5,(b,i)=>{if(i/120>=d&&!flipped){B.keys[side]=true;flipped=true;t0=i;}if(flipped&&i-t0>18)B.keys[side]=false;
     if(b.ramp)return b.ramp.R.name;if(b.hold>0)return 'SHAKER';if(B.POPS.some(p=>p.flash>.2))return 'pop';
     if(B.PLATES.some(p=>!p.s.on))return 'plate';if(B.SB.hits>sb0)return 'bag';if(B.BENCH.hits>bn0)return 'bench';return null;});
   B.keys.L=B.keys.R=false;out=r||out;res[out]=(res[out]||0)+1;}
  console.log(pre,nm,JSON.stringify(res));}}
 B.applyPreset('bruh');
 }
 if(what==='all'||what==='trap'){
 // trap hunt: drop balls all over with random speed, tap flippers now and then, look for a ball that stops moving
 const inPlay=(x,y)=>{if(x>B.XLANE-8)return false;let c=false;const P=B.PF;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}if(!c)return false;for(const q of B.circs)if(Math.hypot(x-q.x,y-q.y)<q.r+10)return false;for(const s of B.segs){const dx=s.bx-s.ax,dy=s.by-s.ay,L=dx*dx+dy*dy||1;let t=((x-s.ax)*dx+(y-s.ay)*dy)/L;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-s.ax-dx*t,y-s.ay-dy*t)<12)return false;}for(const T of [B.SB,B.BENCH])if(Math.hypot(x-T.x,y-T.y)<T.r+10)return false;return true;};
 let traps=0,unstuck=0,drops=0;const N=+(process.env.DROPS||800);
 for(const sd of [7,11,23]){let seed=sd;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let k=0;k<N;k++){let x,y;do{x=20+R()*400;y=30+R()*560;}while(!inPlay(x,y));const b=put(x,y,(R()-.5)*500,(R()-.5)*500);drops++;const hist=[];
  for(let i=0;i<12*120;i++){B.keys.L=B.keys.R=(i%144)<10&&b.y>560;B.update(F);if(B.G.mode!=='play'||!B.balls.includes(b))break;if(b.ramp||b.hold>0){hist.length=0;continue;}
   hist.push([b.x,b.y]);if(hist.length>360)hist.shift();
   if(hist.length===360){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [px,py] of hist){x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}
    if(x1-x0<24&&y1-y0<24){traps++;console.log('TRAP seed',sd,'k',k,'start',r0(x),r0(y),'box',r0(x0),r0(x1),r0(y0),r0(y1));break;}}}
  B.keys.L=B.keys.R=false;}}
 console.log('trap hunt: drops',drops,'traps',traps);
 }
 if(what==='all'||what==='rate'){
 const script=s=>{const t=s/120;B.keys.L=(t%1.7)<.15;B.keys.R=((t+.8)%2.3)<.15;};
 const at=(hz,N)=>{B.tick=null;B.frame(1000);B.startGame();let now=1000;B.frame(now);B.G.steps=0;let snap=null;B.tick=s=>{script(s);if(s===N){const b=B.balls[0];snap=b?[B.G.score,b.x.toFixed(6),b.y.toFixed(6)].join('|'):'none '+B.G.score+' '+B.G.ballNo;}};B.launch(.8);while(B.G.steps<=N){now+=1000/hz;B.frame(now);}B.tick=null;B.keys.L=B.keys.R=false;return snap;};
 const N=20*120,s30=at(30,N),s60=at(60,N),s144=at(144,N);console.log('step',N,'30:',s30,'60:',s60,'144:',s144,'identical',s30===s60&&s60===s144);
 }
 B.startGame();B.launch(.9);for(let i=0;i<1.2*120;i++)B.update(F);B.cam.y=0;shot('top');B.cam.y=250;shot('mid');B.cam.y=480;shot('low');
 console.log('warnings',errs.length,errs.slice(0,5));
}catch(e){console.log('RUN ERR',e.stack);}
process.exit(0);
