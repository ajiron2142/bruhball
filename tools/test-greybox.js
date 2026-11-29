// Gym greybox test: boots gym-greybox/index.html headless, takes screenshots, checks every shot on map B
// (ramps, lanes, treadmill and LUNK, plates, speed bag, deck drainage, skill shot), sweeps real flipper shots,
// and proves the physics is frame-rate independent (same result at 30, 60 and 144 Hz).
// Setup once: cd tools && npm install @napi-rs/canvas
// Usage: node tools/test-greybox.js gym-greybox [width] [height] [screenshot prefix]
const fs=require('fs'),path=require('path');const {createCanvas,DOMMatrix:NDM}=require('@napi-rs/canvas');
const dir=process.argv[2]||'gym-greybox', W=+process.argv[3]||1920, H=+process.argv[4]||1080, outp=process.argv[5]||'gb';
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
const put=(x,y,vx,vy)=>{B.startGame();B.launch(1);for(let i=0;i<30;i++)B.update(F);const b=B.balls[0];b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.ramp=null;B.G.saveT=0;B.G.saveUsed=true;return b;};
const run=(sec,f)=>{for(let i=0;i<sec*120;i++){B.update(F);const b=B.balls[0];if(!b||B.G.mode!=='play')return 'gone';if(f){const r=f(b,i);if(r)return r;}}return null;};
const r0=v=>Math.round(v);
try{
 // screenshots
 shot('title');
 B.startGame();for(let i=0;i<60;i++)B.update(F);shot('start');
 // ramps
 for(const R of B.RAMPS){const b=put((R.mx0+R.mx1)/2,R.my+14,0,-1000);let rode=false;run(3,b=>{if(b.ramp)rode=true;return rode&&!b.ramp;});console.log('ramp',R.name,'rode',rode,'end',r0(b.x),r0(b.y));}
 {const b=put(116,340,0,-420);let back=false;run(2,b=>{if(b.ramp&&b.ramp.back)back=true;return back&&!b.ramp;});console.log('weak LEG DAY rolls back',back);}
 // lanes
 for(const v of [600,800,1000]){const b=put(30,560,0,-v);const s0=B.G.score;let up=false;run(2,b=>{if(b.y<180)up=true;});console.log('SLED at',v,'reached deck',up);}
 for(const v of [600,800,1000]){const b=put(401,420,0,-v);let up=false;run(2,b=>{if(b.y<200)up=true;});console.log('R LANE at',v,'reached deck',up);}
 // treadmill threshold
 let line='';for(const v of [700,800,900,1000,1100,1200,1300]){const b=put(220,372,0,-v);let hit=false,minY=999;run(1.5,b=>{minY=Math.min(minY,b.y);if(B.LUNK.flash>0)hit=true;});line+=v+':'+(hit?'LUNK':'no('+r0(minY)+')')+' ';}
 console.log('treadmill',line);
 // plates and LUNK ALARM
 {let down=0;for(const p of B.PLATES){const b=put(p.x+[.447][0]*30,p.y+.894*30,-.447*500,-.894*500);if(B.PLATES.indexOf(p)>0)B.PLATES.slice(0,B.PLATES.indexOf(p)).forEach(q=>{q.s.on=false;q.fall=1;});run(.3);}
  console.log('plates down',B.PLATES.filter(p=>!p.s.on).length,'LUNK lit',B.LUNK.lit);
  const lit=B.LUNK.lit;const b=put(220,372,0,-1300);B.LUNK.lit=lit;B.PLATES.forEach(p=>{p.s.on=false;});run(.6);console.log('LUNK ALARM lunkT',B.G.lunkT.toFixed(1),'plates reset',B.PLATES.every(p=>p.s.on));
  B.cam.y=0;shot('deck');B.cam.y=250;shot('mid');
  const t0=B.G.lunkT;b.x=116;b.y=340;b.vx=0;b.vy=-1000;b.ramp=null;run(1.5,b=>!b.ramp&&b.y<200);console.log('ramp during LUNK: lunkT',t0.toFixed(1),'->',B.G.lunkT.toFixed(1),'pot',B.G.lunkPot);}
 // speed bag
 {const S=B.SB,h0=S.hits;const b=put(S.px-60,S.py+20,0,0);const dx=60,dy=-20,L=Math.hypot(dx,dy);b.vx=dx/L*520;b.vy=dy/L*520;run(1);console.log('speed bag hits',S.hits-h0,'rattles',S.rattles);}
 // deck drains through COOL DOWN to the left inlane
 for(const [x,y] of [[60,150],[160,100],[230,180],[300,200],[410,215],[120,60],[380,60]]){const b=put(x,y,0,0);let cool=false,t=null;run(12,(b,i)=>{if(b.ramp&&b.ramp.R===B.COOL)cool=true;if(cool&&!b.ramp){t=i/120;return 1;}});console.log('deck',x,y,'-> cool down',cool,'in',t&&t.toFixed(1)+'s','lands',r0(b.x),r0(b.y));}
 // skill shot: which lane does each plunge strength reach
 {let s='';for(let p=.5;p<=1.001;p+=.05){B.startGame();B.update(F);B.launch(p);const b=B.balls[0];let lane=-1;for(let i=0;i<4*120;i++){B.update(F);for(let k=0;k<4;k++)if(b.laneIn&&b.laneIn[k])lane=k;if(lane>=0)break;}s+=p.toFixed(2)+':'+(lane<0?'-':'GAIN'[lane])+' ';}console.log('plunge -> lane',s);}
 // real flipper shots: feed from each inlane, flip after a delay, record where it goes
 const feeds=[['left flipper (left inlane)',58,570,.892,.452,'L'],['right flipper (right inlane)',380,568,-.892,.452,'R']];
 for(const [nm,x,y,ux,uy,side] of feeds){const res={};
  for(let d=.36;d<=.76;d+=.005){const b=put(x,y,ux*260,uy*260);B.keys.L=B.keys.R=false;let out='drain/none',flipped=false,t0=-1;
   B.PLATES.forEach(p=>{p.s.on=true;p.fall=0;});const sb0=B.SB.hits,lf0=B.LUNK.flash;
   const r=run(2.5,(b,i)=>{if(i/120>=d&&!flipped){B.keys[side]=true;flipped=true;t0=i;}if(flipped&&i-t0>18)B.keys[side]=false;
     if(b.ramp)return b.ramp.R.name;if(B.LUNK.flash>0)return 'LUNK';if(b.y<330&&b.x<48)return 'SLED';if(b.y<330&&b.x>378)return 'R LANE';
     if(B.PLATES.some(p=>!p.s.on))return 'plate';if(B.SB.hits>sb0)return 'bag';if(b.y<360&&b.x>196&&b.x<244)return 'treadmill (short)';return null;});
   B.keys.L=B.keys.R=false;out=r||out;res[out]=(res[out]||0)+1;}
  console.log(nm,JSON.stringify(res));}
 // frame-rate independence: the same 20 s of play with the same flips, driven at 30, 60 and 144 Hz
 const script=s=>{const t=s/120;B.keys.L=(t%1.7)<.15;B.keys.R=((t+.8)%2.3)<.15;};
 const sim=hz=>{B.startGame();B.tick=null;let now=1000;B.frame(now);B.G.steps=0;B.tick=script;B.launch(.8);const log=[];
   while(B.G.steps<20*120){now+=1000/hz;B.frame(now);}
   B.tick=null;B.keys.L=B.keys.R=false;const b=B.balls[0]||{x:NaN,y:NaN};return {steps:B.G.steps,score:B.G.score,x:b.x,y:b.y,ball:B.G.ballNo};};
 const a=sim(30),c=sim(60),d=sim(144);
 const keyOf=o=>[o.score,o.ball,o.x&&o.x.toFixed(6),o.y&&o.y.toFixed(6)].join('|');
 console.log('30 Hz',JSON.stringify(a));console.log('60 Hz',JSON.stringify(c));console.log('144 Hz',JSON.stringify(d));
 console.log('fixed step: same result at every rate (compared at equal steps)?');
 // compare at exactly the same step count, since a frame can end a step or two past 2400
 const at=(hz,N)=>{B.startGame();B.tick=null;let now=1000;B.frame(now);B.G.steps=0;let snap=null;B.tick=s=>{script(s);if(s===N){const b=B.balls[0];snap=b?[B.G.score,b.x.toFixed(6),b.y.toFixed(6)].join('|'):'none '+B.G.score+' '+B.G.ballNo;}};B.launch(.8);while(B.G.steps<=N){now+=1000/hz;B.frame(now);}B.tick=null;B.keys.L=B.keys.R=false;return snap;};
 const N=20*120,s30=at(30,N),s60=at(60,N),s144=at(144,N);console.log('step',N,'30:',s30,'60:',s60,'144:',s144,'identical',s30===s60&&s60===s144);
 B.startGame();B.launch(.9);for(let i=0;i<1.2*120;i++)B.update(F);shot('play');
 console.log('warnings',errs.length,errs.slice(0,5));
}catch(e){console.log('RUN ERR',e.stack);}
process.exit(0);
