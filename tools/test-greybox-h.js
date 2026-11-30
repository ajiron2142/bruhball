// Gym greybox H test: boots gym-greybox-h/index.html headless, takes screenshots, checks every shot on map H
// (three ramps that all finish on the CARDIO DECK, REPS and SUPERSET, both orbits and the SPIN BIKE, the CHALK BUCKET into
// the plates, DEADLIFT and LUNK ALARM with its power set, the PUMP PARTY circuit and multiball start to finish, the GYM
// PULL-UP BAR and its skill shot, the DUMBBELLS and DROP SET, a full ROWER stroke, speed bag, spotter, a floor lamp for every
// TV shot), sweeps real flipper shots per feel preset, hunts for traps, and checks the fixed step.
// Setup once: cd tools && npm install @napi-rs/canvas
// Usage: node tools/test-greybox-h.js gym-greybox-h [width] [height] [screenshot prefix]
const fs=require('fs'),path=require('path');const {createCanvas,DOMMatrix:NDM}=require('@napi-rs/canvas');
const dir=process.argv[2]||'gym-greybox-h', W=+process.argv[3]||1920, H=+process.argv[4]||1080, outp=process.argv[5]||'gb';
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
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g))(0,eval)(fs.readFileSync(path.join(dir,m[1].split('?')[0]),'utf8'));   // the shared core scripts first (physics, kit, camera)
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
 const nm=R=>R.name, ride=R=>{const b=B.balls[0];b.x=(R.mx0+R.mx1)/2;b.y=R.my+14;b.vx=0;b.vy=-1000;b.ramp=null;b.hold=0;let on=false;run(3,q=>{if(q.ramp)on=true;else if(on)return 1;});};
 // ramps: every one finishes upstairs; where it lands, what it hits first, how long until the ball is back on the floor
 for(const R of B.RAMPS){const b=put((R.mx0+R.mx1)/2,R.my+14,0,-1000);const sc0=(B.PULL.reps+(B.PULL.ball?1:0)),rw0=B.ROW.hits;let rode=false,up=null,hit='',t0=0,down=null;
  run(6,(b,i)=>{if(b.ramp){rode=true;return;}if(rode&&!up){up=[r0(b.x),r0(b.y)];t0=i;}if(up&&!hit){if((B.PULL.reps+(B.PULL.ball?1:0))>sc0)hit='pull-up';else if(B.DBS.some(d=>d.flash>.15))hit='dumbbell '+(B.DBS.findIndex(d=>d.flash>.15)+1);else if(B.ROW.hits>rw0)hit='rower';}if(up&&b.y>232){down=((i-t0)/120).toFixed(2);return 1;}});
  console.log('ramp',R.name,'rode',rode,'lands upstairs at',up&&up.join(','),'first hits',hit||'nothing','back on the floor after',down+'s');}
 for(const R of B.RAMPS){let s='';for(const v of [350,400,450,500,600]){const b=put((R.mx0+R.mx1)/2,R.my+10,0,-v);let res='-';run(3,b=>{if(b.ramp&&b.ramp.back)res='back';if(b.ramp&&!b.ramp.back&&b.ramp.s>R.crest)res='over';if(res!=='-'&&!b.ramp)return 1;});s+=v+':'+res+' ';}console.log(R.name,'entry speeds',s);}
 // orbits: up one lane, round the top, down the other; weak ones roll back
 for(const O of B.ORBITS){let s='';for(const v of [500,600,700,800,1000,1200]){const x=(O.mx0+O.mx1)/2;const b=put(x,330,0,-v);const o0=B.G.orbits;let res='-';run(4,b=>{if(B.G.orbits>o0){res='round';return 1;}if(b.ramp&&b.ramp.back)res='back';if(res==='back'&&!b.ramp)return 1;});s+=v+':'+res+' ';}console.log('orbit',O.name,s);}
 {const b=put(44,330,0,-1000);run(4);console.log('SLED orbit -> spin turns',B.SPIN.turns,'bench reps',B.BENCH.reps,'ball',r0(b.x),r0(b.y));}
 // SHAKER: shots up the left flipper's line sink it, then it fires the ball sideways into the pops
 for(const x of [282,290,298]){const b=put(x-30,400,30/110*900,-900);const c0=B.POPS.map(()=>0);let sunk=false,out=null;run(3,b=>{if(b.hold>0)sunk=true;else if(sunk&&!out)out=[r0(b.vx),r0(b.vy)];B.POPS.forEach((p,i)=>{if(sunk&&p.flash>.2)c0[i]=1;});});console.log('chalk bucket shot at x',x,'sank',sunk,'eject',out&&out.join(','),'pops hit after',c0.join(''));}
 {let all=0,some=0;for(let k=0;k<20;k++){const b=put(276,370,243,-867);const c0=B.POPS.map(()=>0);let sunk=false;run(3,b=>{if(b.hold>0)sunk=true;B.POPS.forEach((p,i)=>{if(sunk&&p.flash>.2)c0[i]=1;});});const n=c0.reduce((a,c)=>a+c,0);if(n===3)all++;if(n>0)some++;}console.log('20 chalk bucket ejects: hit a plate',some,'hit all three',all);}
 // REPS: same ramp twice in a row; SUPERSET: then a different one
 {put(100,300,0,0);ride(B.RAMPS[0]);ride(B.RAMPS[0]);console.log('LEG DAY twice -> reps',B.G.reps);
  const s0=B.G.score;ride(B.RAMPS[1]);console.log('then CALF RAISE -> superset pays',B.G.score-s0>=20000);}
 // plates and LUNK ALARM: hit each plate face-on along its normal
 {const PN=B.PN;for(let k=0;k<3;k++){const p=B.PLATES[k];put(p.x+PN[0]*30,p.y+PN[1]*30,-PN[0]*600,-PN[1]*600);B.PLATES.slice(0,k).forEach(q=>{q.s.on=false;q.fall=1;});run(.3);}
  console.log('plates down',B.PLATES.filter(p=>!p.s.on).length,'LUNK lit',B.LUNK.lit);
  const lit=B.LUNK.lit;const b=put(276,370,243,-867);B.LUNK.lit=lit;B.PLATES.forEach(p=>{p.s.on=false;});const s0=B.G.score;let pw=0,ph=0;run(3,q=>{if(B.SHAKER.powerT>0)pw=1;if(B.SHAKER.powerT>0)B.POPS.forEach(p=>{if(p.flash>.3)ph++;});});
  console.log('lit LUNK then CHALK BUCKET -> LUNK ALARM lunkT',B.G.lunkT.toFixed(1),'power set',!!pw,'plates reset',B.PLATES.every(p=>p.s.on),'aura in 3s',B.G.score-s0);}
 {const p=B.PLATES[1];put(p.x-B.PN[0]*30,p.y-B.PN[1]*30,0,300);run(.6);console.log('plate hit from behind stays up',B.PLATES.every(q=>q.s.on));}
 {let pass=0;const P=B.PLATES;for(let k=0;k<3;k++){const p=P[k];put(p.x-B.PN[0]*30,p.y-B.PN[1]*30,0,250);P.forEach(q=>{q.s.on=false;q.fall=1;});B.LUNK.lit=true;let ok=null;run(.6,b=>{const d=(b.x-p.x)*B.PN[0]+(b.y-p.y)*B.PN[1],vn=b.vx*B.PN[0]+b.vy*B.PN[1];if(vn<0&&d>-20){ok=false;return 1;}if(d>12){ok=true;return 1;}});if(ok)pass++;}console.log('all down: balls from behind pass through',pass+'/3');}
 // PUMP PARTY: the circuit (three ramps and an orbit) lights it, the SHAKER starts 3-ball multiball, rides pay jackpots, it ends at one ball
 {const R0=B.RAMPS[0];put(100,300,0,0);ride(B.RAMPS[0]);ride(B.RAMPS[0]);ride(B.RAMPS[1]);console.log('LEG, LEG, CALF -> circuit',B.G.pump+'/4','lit',B.G.pumpLit);ride(B.RAMPS[2]);ride(B.ORBITS[0]);console.log('then BULK and an orbit -> circuit',B.G.pump+'/4','pump lit',B.G.pumpLit);
  const b=B.balls[0];b.x=276;b.y=370;b.vx=243;b.vy=-867;b.ramp=null;let most=0;
  let mbOn=false,ended=false,i=0;for(;i<60*120;i++){B.update(F);if(B.G.mb)mbOn=true;most=Math.max(most,B.balls.length);
   if(i===4*120&&B.balls.length){const q=B.balls.find(q=>!q.ramp&&!(q.hold>0))||B.balls[0];q.x=(R0.mx0+R0.mx1)/2;q.y=R0.my+14;q.vx=0;q.vy=-1000;q.ramp=null;}
   if(mbOn&&!B.G.mb){ended=true;break;}if(B.G.mode!=='play')break;}
  console.log('multiball started',mbOn,'most balls',most,'jackpots',B.G.jacks,'ended',ended,'after',(i/120).toFixed(1)+'s','balls left',B.balls.length,'mode',B.G.mode);}
 // PULL-UP BAR: the belt holds the ball for a rep then drops it; every 5 reps sets off LUNK ALARM and a weight class
 {put(218,200,0,0);const m0=B.G.mult;let held=0,out=0,lunks=0,lk=false;for(let k=0;k<10;k++){const b=B.balls[0];b.x=150;b.y=92;b.vx=500;b.vy=-40;b.ramp=null;b.onPull=false;b.pull=0;B.PULL.cool=0;
   let got=false,t=0;run(2,(q,i)=>{if(q.pull>0){got=true;t++;}if(B.G.lunkT>0&&!lk){lk=true;lunks++;}if(B.G.lunkT<=0)lk=false;if(got&&!(q.pull>0))return 1;});if(got)held++;if(got&&!(b.pull>0)&&b.y>B.PULL.y0-20)out++;
   if(k===4||k===9){console.log('  after',k+1,'reps -> held for',(t/120).toFixed(2)+'s','lunk',B.G.lunkT>0,'mult',B.G.mult);B.G.lunkT=0;lk=false;}}
  console.log('10 balls into the belt -> caught',held,'dropped back out',out,'reps',B.PULL.reps,'lunk alarms',lunks,'mult',m0,'->',B.G.mult);}
 // DUMBBELLS: knock all three for a DROP SET, then the rack resets
 {put(218,200,0,0);const s0=B.G.score;for(const d of B.DBS){const b=B.balls[0];b.x=d.x;b.y=d.y+30;b.vx=0;b.vy=-500;b.ramp=null;run(.3);}const lit=B.DBS.filter(d=>d.lit).length;run(1.5);console.log('3 dumbbell shots -> drop sets',B.G.dropSets,'lit before reset',lit,'rack reset',B.DBS.every(d=>!d.lit),'paid',B.G.score-s0);}
 // ROWER: knock the seat back along its rail hard and it is a full stroke; every third stroke lights the spotter
 {put(300,500,0,0);B.SPOT.lit=false;let s='';for(let k=0;k<3;k++){const b=B.balls[0];b.x=B.ROW.px-B.ROW.ax*24;b.y=B.ROW.py-B.ROW.ay*24;b.vx=B.ROW.ax*900;b.vy=B.ROW.ay*900;b.ramp=null;run(1.2);s+=B.ROW.strokes+' ';}console.log('3 rower shots -> strokes',s,'spotter lit',B.SPOT.lit);
  const b=B.balls[0];b.x=B.ROW.px-B.ROW.ax*24;b.y=B.ROW.py-B.ROW.ay*24;b.vx=B.ROW.ax*250;b.vy=B.ROW.ay*250;const s0=B.ROW.strokes;run(1);console.log('soft rower shot strokes',B.ROW.strokes>s0);}
 // UPSTAIRS: balls dropped all over the deck come back down through the gaps; balls shot up at a gap from below bounce off it
 {let seed=5;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;let n=0,back=0,tsum=0,tmax=0;const via={};
  for(let k=0;k<200;k++){const x=90+R()*260,y=60+R()*120;if(B.circs.some(c=>Math.hypot(x-c.x,y-c.y)<c.r+10)||Math.hypot(x-B.ROW.x,y-B.ROW.y)<24)continue;{const M=B.ROW,a=(x-M.px)*M.ax+(y-M.py)*M.ay,nn=Math.abs((x-M.px)*M.ay-(y-M.py)*M.ax);if(a>-12&&a<M.hi+16&&nn<16)continue;}
   const b=put(x,y,(R()-.5)*300,(R()-.5)*300);n++;const r=run(10,(b,i)=>{if(!b.ramp&&b.y>232){back++;tsum+=i/120;tmax=Math.max(tmax,i/120);const k2=b.x<186?'left gap':b.x<244?'stairs':b.x<300?'right gap':'side';via[k2]=(via[k2]||0)+1;return 1;}});if(r!==1)console.log('  upstairs ball not back:',r0(x),r0(y),'->',r,B.balls[0]&&[r0(B.balls[0].x),r0(B.balls[0].y),!!B.balls[0].ramp].join(','));}
  console.log('upstairs drops',n,'back on the floor',back,'avg',(tsum/Math.max(1,back)).toFixed(2)+'s','slowest',tmax.toFixed(2)+'s',JSON.stringify(via));
  let solid=0;for(const D of B.DECK_GAPS){const mx=(D.a[0]+D.b[0])/2,my=(D.a[1]+D.b[1])/2;const b=put(mx,my+40,0,-700);let up=false;run(.4,b=>{if(b.y<my-12)up=true;});if(!up)solid++;}console.log('gaps solid from below',solid+'/'+B.DECK_GAPS.length);}
 // TV: START loads a PR attempt; three named shots on one clock is a GOOD LIFT, the clock running out is NO LIFT
 {const b=put(B.START.x,B.START.y-30,0,200);run(.3);const A=B.G.att;console.log('START -> PR attempt',!!A,A&&A.lb+' lb','first shot',A&&A.shot[0]);
  if(A){const s0=B.G.score,lb0=A.lb,t0=A.t;B.attShot(A.shot[0]);const t1=B.G.att.t;B.attShot(B.G.att.shot[0]);B.attShot(B.G.att.shot[0]);console.log('starts at',lb0,'lb · a shot adds time',t1>t0,'· three shots made -> lights',B.G.att.lights.join(''),'good lift',B.G.liftsGood===1,'paid',B.G.score-s0,'next PR',B.G.prLb);
   for(let i=0;i<3.5*120;i++){B.update(F);const q=B.balls[0];if(q){q.x=400;q.y=300;q.vx=q.vy=0;q.ramp=null;}}const pb=B.balls[0];pb.x=B.START.x;pb.y=B.START.y-30;pb.vx=0;pb.vy=200;pb.ramp=null;run(.3);const A2=B.G.att;let reds=0;for(let i=0;i<34*120&&B.G.att&&!B.G.att.done;i++){B.update(F);const q=B.balls[0];if(q){q.x=400;q.y=300;q.vx=q.vy=0;q.ramp=null;}}
   console.log('second attempt',!!A2,A2&&A2.lb+' lb','left alone -> lights',A2&&A2.lights.join(''),'no lift',A2&&A2.done===1&&A2.lights.filter(x=>x).length<3,'bar stays',B.G.prLb);
   B.startGame();console.log('new game starts the bar at',B.G.prLb,'lb');}
  let ok=0;for(const [k] of B.PR_SHOTS){put(400,300,0,0);B.G.att={lb:315,lights:[],shot:[k,''],t:14,done:0,last:k};B.G.attCool=0;
   if(k==='CHALK'){const b=B.balls[0];b.x=276;b.y=370;b.vx=243;b.vy=-867;}
   else if(k==='DEADLIFT'){const p=B.PLATES[1],b=B.balls[0];b.x=p.x+B.PN[0]*30;b.y=p.y+B.PN[1]*30;b.vx=-B.PN[0]*600;b.vy=-B.PN[1]*600;}
   else if(k==='BENCH'){const T=B.BENCH,b=B.balls[0];b.x=T.x-T.ax*40;b.y=T.y-T.ay*40;b.vx=T.ax*500;b.vy=T.ay*500;}
   else if(k==='SPEED'){const T=B.SB,b=B.balls[0];b.x=T.x-T.ax*40;b.y=T.y-T.ay*40;b.vx=T.ax*500;b.vy=T.ay*500;}
   else if(k==='ORBIT'){const b=B.balls[0];b.x=44;b.y=330;b.vx=0;b.vy=-1000;}
   else if(k==='ROW'){const R=B.RAMPS[2],b=B.balls[0];b.x=(R.mx0+R.mx1)/2;b.y=R.my+14;b.vx=0;b.vy=-1000;}
   else{const R=B.RAMPS.find(r=>r.name===k),b=B.balls[0];b.x=(R.mx0+R.mx1)/2;b.y=R.my+14;b.vx=0;b.vy=-1000;}
   B.balls[0].ramp=null;run(4,()=>B.G.att.lights.length?1:null);if(B.G.att.lights[0]===1)ok++;else console.log('  PR shot not counted:',k);}
  console.log('PR shots that count',ok+'/'+B.PR_SHOTS.length,'every one has a floor lamp',B.PR_SHOTS.every(([k])=>B.LAMPS.some(L=>L.keys.includes(k))));}
 // speed bag flurry doubles the spin bike
 {const S=B.SB;B.startGame();B.launch(1);B.update(F);S.flurry=3;S.flurryT=B.G.time;const b2=B.balls[0];b2.x=S.x-S.ax*40;b2.y=S.y-S.ay*40;b2.vx=S.ax*500;b2.vy=S.ay*500;b2.ramp=null;run(.4);console.log('4th quick hit doubles spin',B.G.spinBoostT>0);}
 // spotter: fire the save 60 times per feel, from all over the outlane, and check the ball always comes back into play
 {for(const pr of Object.keys(B.PRESETS)){B.applyPreset(pr);let back=0,kicks=0,again=0;
  for(let k=0;k<60;k++){put(15+(k%12)*2,520,((k*7)%9-4)*25,150+(k%5)*80);B.SPOT.lit=true;let kicked=false,ok=false;
   run(6,(q,i)=>{if(!kicked&&!B.SPOT.lit)kicked=true;if(kicked&&!q.ramp&&q.x>80&&q.y<560){ok=true;return 1;}});
   if(kicked)kicks++;if(ok){back++;if(run(1,q=>q.x<40&&q.y>560?1:null)===1)again++;}}
  console.log('spotter',pr,'saves',kicks,'back in play',back,'fell straight back down the outlane',again);}B.applyPreset('bruh');
  const b2=put(26,560,0,200);B.SPOT.lit=false;const r=run(2);console.log('unlit spotter: ball',r);}
 // skill shot: which plunges drop into the belt
 {for(const pr of Object.keys(B.PRESETS)){B.applyPreset(pr);let s='';for(let p=0;p<=1.001;p+=.05){B.startGame();B.update(F);B.launch(p);const sc=B.G.score;let hit=false;for(let i=0;i<4*120;i++){B.update(F);if(B.G.score>=sc+25000){hit=true;break;}if(B.G.skillT<=0)break;}s+=hit?'*':'.';}console.log('plunge 0..1 skill shot',pr,s);}B.applyPreset('bruh');}
 }
 if(what==='all'||what==='sweep'){
 // real flipper shots per preset: feed from each inlane, flip after a delay, record where it goes
 for(const pre of Object.keys(B.PRESETS)){B.applyPreset(pre);
 const feeds=[['left',58,570,.892,.452,'L'],['right',380,568,-.892,.452,'R']];
 for(const [nm,x,y,ux,uy,side] of feeds){const res={};
  for(let d=.30;d<=.80;d+=.005){const b=put(x,y,ux*260,uy*260);B.keys.L=B.keys.R=false;let out='drain/none',flipped=false,t0=-1;
   B.PLATES.forEach(p=>{p.s.on=true;p.fall=0;});const sb0=B.SB.hits,bn0=B.BENCH.hits,md0=B.ROW.hits;
   const r=run(2.5,(b,i)=>{if(i/120>=d&&!flipped){B.keys[side]=true;flipped=true;t0=i;}if(flipped&&i-t0>18)B.keys[side]=false;
     if(b.ramp)return b.ramp.R.name;if(b.hold>0)return 'CHALK';if(B.POPS.some(p=>p.flash>.2))return 'pop';
     if(B.PLATES.some(p=>!p.s.on))return 'plate';if(B.SB.hits>sb0)return 'bag';if(B.BENCH.hits>bn0)return 'bench';if(B.ROW.hits>md0)return 'row';return null;});
   B.keys.L=B.keys.R=false;out=r||out;res[out]=(res[out]||0)+1;}
  console.log(pre,nm,JSON.stringify(res));}}
 B.applyPreset('bruh');
 }
 if(what==='all'||what==='trap'){
 // trap hunt: drop balls all over with random speed, tap flippers now and then, look for a ball that stops moving
 const inPlay=(x,y)=>{if(x>B.XLANE-8)return false;let c=false;const P=B.PF;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}if(!c)return false;for(const q of B.circs)if(Math.hypot(x-q.x,y-q.y)<q.r+10)return false;for(const s of B.segs){const dx=s.bx-s.ax,dy=s.by-s.ay,L=dx*dx+dy*dy||1;let t=((x-s.ax)*dx+(y-s.ay)*dy)/L;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-s.ax-dx*t,y-s.ay-dy*t)<12)return false;}for(const T of [B.SB,B.BENCH,B.ROW])if(Math.hypot(x-T.x,y-T.y)<T.r+10)return false;return true;};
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
