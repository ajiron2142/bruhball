// Gym greybox E test: boots gym-greybox-e/index.html headless, takes screenshots, checks every shot on map E
// (SLED and the loft, LEG DAY wrap, BULK and the scoop, treadmill with and without PACER, plates and LUNK, speed bag,
// bench, spotter, skill shot), sweeps real flipper shots per feel preset, hunts for traps, and checks the fixed step.
// Setup once: cd tools && npm install @napi-rs/canvas
// Usage: node tools/test-greybox-e.js gym-greybox-e [width] [height] [screenshot prefix]
const fs=require('fs'),path=require('path');const {createCanvas,DOMMatrix:NDM}=require('@napi-rs/canvas');
const dir=process.argv[2]||'gym-greybox-e', W=+process.argv[3]||1920, H=+process.argv[4]||1080, outp=process.argv[5]||'gb';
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
 // ramps
 for(const R of B.RAMPS){const b=put((R.mx0+R.mx1)/2,R.my+14,0,-1000);let rode=false,held=false,popT=null;run(4,(b,i)=>{if(b.ramp)rode=true;if(b.hold>0)held=true;if(rode&&!b.ramp&&!(b.hold>0)&&R.name==='LEG DAY')return 1;if(held&&!(b.hold>0)&&B.POPS.some(p=>p.flash>0)){popT=i/120;return 1;}});console.log('ramp',R.name,'rode',rode,'end',r0(b.x),r0(b.y),R.name==='BULK'?'scoop held '+held+', pop at '+(popT&&popT.toFixed(2))+'s':'');}
 {const b=put(114,340,0,-420);let back=false;run(2,b=>{if(b.ramp&&b.ramp.back)back=true;return back&&!b.ramp;});console.log('weak LEG DAY rolls back',back);}
 {let s='';for(const v of [350,400,450,500]){const b=put(322,340,0,-v);let res='-';run(2,b=>{if(b.hold>0){res='scoop';return 1;}if(b.ramp&&b.ramp.back){res='back';}if(res==='back'&&!b.ramp)return 1;});s+=v+':'+res+' ';}console.log('BULK speeds',s);}
 // SLED up into the loft, PR BELL, chute to the pops
 for(const v of [500,700,900,1100]){const b=put(44,320,0,-v);const r0b=B.BELL.rings;let up=false,chute=false,pop=null;run(6,(b,i)=>{if(b.y<190&&b.x<150)up=true;if(b.ramp&&b.ramp.R===B.CHUTE)chute=true;if(chute&&!b.ramp&&B.POPS.some(p=>p.flash>0)){pop=i/120;return 1;}});console.log('SLED at',v,'loft',up,'bell',B.BELL.rings>r0b,'chute',chute,'pops at',pop&&pop.toFixed(2)+'s');}
 // loft drains to the chute from anywhere in it
 for(const [x,y] of [[30,100],[60,60],[100,150],[140,80],[30,180],[120,190]]){const b=put(x,y,0,0);let t=null;run(8,(b,i)=>{if(b.ramp&&b.ramp.R===B.CHUTE){t=i/120;return 1;}});console.log('loft',x,y,'-> chute in',t&&t.toFixed(2)+'s');}
 // treadmill: belt against you, then PACER
 for(const pace of [0,1]){let line='';for(const v of [600,800,1000,1200,1400,1600]){const b=put(392,345,0,-v);B.G.pacerT=pace?20:0;const l0=B.G.laps;let top=999;run(2,b=>{top=Math.min(top,b.y);});line+=v+':'+(B.G.laps>l0?'LAP':'no('+r0(top)+')')+' ';}console.log('treadmill',pace?'PACER':'against',line);}
 // plates and LUNK ALARM
 {for(let k=0;k<3;k++){const p=B.PLATES[k];put(p.x,p.y+40,0,-600);B.PLATES.slice(0,k).forEach(q=>{q.s.on=false;q.fall=1;});run(.3);}
  console.log('plates down',B.PLATES.filter(p=>!p.s.on).length,'LUNK lit',B.LUNK.lit);
  const lit=B.LUNK.lit;const b=put(218,360,0,-700);B.LUNK.lit=lit;B.PLATES.forEach(p=>{p.s.on=false;});run(.6);console.log('LUNK ALARM lunkT',B.G.lunkT.toFixed(1),'plates reset',B.PLATES.every(p=>p.s.on));}
 // speed bag flurry lights PACER
 {const S=B.SB;const b=put(44,300,0,200);let fl=false;run(3,b=>{if(B.G.pacerT>0)fl=true;});console.log('speed bag from SLED fallback: hits',S.hits,'rattles',S.rattles);
  B.startGame();B.launch(1);B.update(F);S.flurry=3;S.flurryT=B.G.time;const b2=B.balls[0];b2.x=S.x+30;b2.y=S.y;b2.vx=-500;b2.vy=0;b2.ramp=null;run(.4);console.log('4th quick hit lights PACER',B.G.pacerT>0);}
 // bench reps from failed treadmill runs
 {const b=put(395,330,0,100);run(2);console.log('bench from a failed run: reps',B.BENCH.reps,'ball at',r0(b.x),r0(b.y));}
 // spotter
 {const b=put(26,560,0,200);let up=false;run(1.5,b=>{if(b.vy<-500)up=true;});console.log('spotter kicked',up,'lit after',B.SPOT.lit);const b2=put(26,560,0,200);B.SPOT.lit=false;const r=run(2);console.log('unlit spotter: ball',r);}
 // skill shot
 {let s='';for(let p=.5;p<=1.001;p+=.05){B.startGame();B.update(F);B.launch(p);const b=B.balls[0];let lane=-1;for(let i=0;i<4*120;i++){B.update(F);for(let k=0;k<4;k++)if(b.laneIn&&b.laneIn[k])lane=k;if(lane>=0)break;}s+=p.toFixed(2)+':'+(lane<0?'-':'GAIN'[lane])+' ';}console.log('plunge -> lane',s);}
 }
 if(what==='all'||what==='sweep'){
 // real flipper shots per preset: feed from each inlane, flip after a delay, record where it goes
 for(const pre of Object.keys(B.PRESETS)){B.applyPreset(pre);
 const feeds=[['left',58,570,.892,.452,'L'],['right',380,568,-.892,.452,'R']];
 for(const [nm,x,y,ux,uy,side] of feeds){const res={};
  for(let d=.30;d<=.80;d+=.005){const b=put(x,y,ux*260,uy*260);B.keys.L=B.keys.R=false;let out='drain/none',flipped=false,t0=-1;
   B.PLATES.forEach(p=>{p.s.on=true;p.fall=0;});const sb0=B.SB.hits,bn0=B.BENCH.hits,l0=B.G.laps;
   const r=run(2.5,(b,i)=>{if(i/120>=d&&!flipped){B.keys[side]=true;flipped=true;t0=i;}if(flipped&&i-t0>18)B.keys[side]=false;
     if(b.ramp)return b.ramp.R.name;if(B.LUNK.flash>0)return 'LUNK';if(b.y<330&&b.x<48)return 'SLED';if(B.G.laps>l0)return 'TREAD lap';if(b.y<330&&b.x>362)return 'tread (in)';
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
