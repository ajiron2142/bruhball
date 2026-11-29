// Gym table test: the headless play test plus checks of the two floors (stairs, rails, turf lane, ramps, COOL DOWN onto the floor by the right speed bag, the PR attempt's referee lights, reps, the treadmill, both speed bags, LUNK ALARM).
// Setup once: cd tools && npm install @napi-rs/canvas
// Usage: node tools/test.js <folder with index.html> [width] [height] [screenshot prefix]
const fs=require('fs'),path=require('path');const {createCanvas,Image:NImage,DOMMatrix:NDM}=require('@napi-rs/canvas');
const dir=process.argv[2], W=+process.argv[3]||1920, H=+process.argv[4]||1080, outp=process.argv[5]||'bb3';
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const js=/<script>([\s\S]*?)<\/script>/.exec(html)[1];
const errs=[];
function el(id){return {id,hidden:false,style:{},textContent:'',listeners:{},addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f)},focus(){},click(){for(const f of this.listeners.click||[])f({})}};}
const els={};const cv=createCanvas(W,H);cv.style={};cv.listeners={};cv.addEventListener=(t,f)=>{cv.listeners[t]=f};
els['#cv']=cv;
global.window=global;global.innerWidth=W/2;global.innerHeight=H/2;global.devicePixelRatio=2;
global.matchMedia=()=>({matches:false});global.getComputedStyle=()=>({paddingTop:'0px',paddingLeft:'0px',paddingRight:'0px'});
global.DOMMatrix=NDM;global.addEventListener=()=>{};
global.document={createElement:t=>createCanvas(1,1),querySelector:q=>els[q]||(els[q]=el(q)),querySelectorAll:q=>[el(q)],addEventListener(){},fonts:{load:()=>Promise.resolve()},fullscreenEnabled:false};
global.navigator={vibrate:()=>true,userAgent:'node'};global.screen={};global.speechSynthesis={cancel(){},speak(){}};
global.requestAnimationFrame=()=>{};
global.Image=class{set src(s){this._s=s;fs.readFile(path.join(dir,s),(e,b)=>{if(e){this.onerror&&this.onerror(e);return;}const im=new NImage();im.onload=()=>{this._im=im;this.width=im.width;this.height=im.height;this.onload&&this.onload();};im.onerror=er=>{errs.push('img '+s+' '+er);this.onerror&&this.onerror(er)};im.src=b;});}};
const origDraw=Object.getPrototypeOf(createCanvas(1,1).getContext('2d')).drawImage;
Object.getPrototypeOf(createCanvas(1,1).getContext('2d')).drawImage=function(im,...a){return origDraw.call(this,im&&im._im?im._im:im,...a)};
const ce=console.error;console.warn=(...a)=>errs.push(a.join(' '));
try{eval(js.replace("'use strict';",""));}catch(e){console.log('BOOT ERR',e.stack);process.exit(1);}
setTimeout(()=>{
 const B=window.__BB;console.log('ART.ok',B.ART.ok,'ppu',B.ppu,'viewH',B.viewH);
 try{
  B.render();fs.writeFileSync(outp+'-title.png',cv.toBuffer('image/png'));
  B.startGame();for(let i=0;i<120;i++)B.update(1/120);B.render();fs.writeFileSync(outp+'-start.png',cv.toBuffer('image/png'));
  B.launch(.9);let t=0;for(;t<1.4*120;t++)B.update(1/120);B.render();fs.writeFileSync(outp+'-play.png',cv.toBuffer('image/png'));
  // long run with random flipping and chaos events, fry up
  let frames=0;for(let s=0;s<60*120;s++){B.keys.L=B.keys.R=(s%90)<10;if(B.G.mode==='plunger')B.launch(Math.random());if(B.G.mode==='over')B.startGame();B.update(1/120);if(s%12===0){B.render();frames++;}
    if(s===20*120){B.G.fry=4;B.applyFry();}if(s===30*120)B.startEvent&&B.startEvent();}
  B.cam.y=300;B.render();fs.writeFileSync(outp+'-fry4.png',cv.toBuffer('image/png'));
  B.G.fry=1;B.applyFry();B.cam.y=B.viewH>0?720-B.viewH:400;B.render();fs.writeFileSync(outp+'-bottom.png',cv.toBuffer('image/png'));

  const put=(x,y,vx,vy)=>{B.startGame();B.launch(1);for(let i=0;i<30;i++)B.update(1/120);const b=B.balls[0];b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.ramp=null;b.air=null;B.G.held=null;return b;};
  const run=(b,sec,f)=>{for(let i=0;i<sec*120;i++){B.update(1/120);if(f&&f(b,i))return i;}return -1;};
  for(const R of B.RAMPS){const b=put((R.mx0+R.mx1)/2,R.my+10,0,-1100);let rode=false;run(b,4,b=>{if(b.ramp)rode=true;return rode&&!b.ramp;});
    console.log('ramp',R.name,'rode',rode,'end',Math.round(b.x),Math.round(b.y),'held',!!B.G.held,'deck?',b.y<B.railY(b.x));}
  {const h0=B.SB2.hits;const b=put(404,224,20,60);let cool=false,near=0,i=run(b,4,b=>{if(b.ramp&&b.ramp.R===B.COOL)cool=true;if(!b.ramp&&cool&&Math.hypot(b.x-B.SB2.px,b.y-B.SB2.py)<44)near=1;return cool&&!b.ramp&&b.y>380;});
    console.log('cool',cool,'off the rail on the floor at',Math.round(b.x),Math.round(b.y),'near right speed bag',!!near,'right bag hits',B.SB2.hits-h0,'z',b.z|0,'frames',i);}
  {const b=put(218,340,0,-700);let minY=999;run(b,.6,b=>{minY=Math.min(minY,b.y)});console.log('under the racked bar: minY',Math.round(minY),'(want <270)');}
  {const b=put(218,210,0,80);run(b,.6);console.log('stairs down: y',Math.round(b.y),'(want >240)');}
  {const b=put(218,262,0,-900);let minY=999;run(b,.5,b=>{minY=Math.min(minY,b.y)});console.log('stairs from below: minY',Math.round(minY),'(want >222)');}
  {const b=put(405,262,0,-900);let minY=999;run(b,.5,b=>{minY=Math.min(minY,b.y)});console.log('cool gap from below: minY',Math.round(minY),'(want >250)');}
  {const b=put(100,262,0,-900);let minY=999;run(b,.5,b=>{minY=Math.min(minY,b.y)});console.log('rail from below: minY',Math.round(minY),'(want >210)');}
  {const c0=B.G.cardio;const b=put(33,420,0,-1000);let minY=999;run(b,1.2,b=>{minY=Math.min(minY,b.y)});console.log('turf lane up: minY',Math.round(minY),'cardio',B.G.cardio-c0);}
  {const b=put(30,150,0,100);let maxY=0;run(b,2,b=>{maxY=Math.max(maxY,b.y)});console.log('turf lane down: maxY',Math.round(maxY),'(want >430)');}
  {const b=put(218,470,0,-500);let s=false;run(b,.4,()=>{if(B.G.att)s=true});const A=B.G.att;console.log('START PR attempt',s,A&&A.lb,'lb, first shot',A&&A.shot[0]);
    if(A){B.attShot(A.shot[0]);B.attShot(A.shot[0]);const p0=B.G.prs;console.log('lights',A.lights.join(''),'done',!!A.done,'prs',p0);
      for(let i=0;i<400&&B.G.att;i++)B.update(1/120);B.G.attCool=0;const b2=put(218,470,0,-500);run(b2,.4);const A2=B.G.att;console.log('second attempt lb',A2&&A2.lb);
      if(A2){A2.t=.001;B.update(1/120);if(!A2.done){A2.t=.001;B.update(1/120);}console.log('timeouts: lights',A2.lights.join(''),'done',!!A2.done);}}}
  {const b=put(218,401,0,-40);const r0=B.TREAD.rides;let vx=0;run(b,.25,b=>{vx=b.vx});console.log('treadmill: vx',Math.round(vx),'dir',B.TREAD.dir,'rides',B.TREAD.rides-r0);}
  {const b=put(218,360,0,260);let out=0;run(b,.6,b=>{if(b.y>B.TREAD.y1+8){out=b.vx;return 1;}});console.log('treadmill crossing at 260: vx after',Math.round(out),'(want |vx|>60)');}
  {const S=B.SB,h0=S.hits,r0=S.rattles,b=put(120,500,0,0),dx=S.px-120,dy=S.py-500,L=Math.hypot(dx,dy);b.vx=dx/L*320;b.vy=dy/L*320;let back=0;
    run(b,1.2,()=>{if(b.vx>40)back=1;});console.log('speed bag hits',S.hits-h0,'rattles',S.rattles-r0,'ball knocked back',!!back,'bag d',S.d.toFixed(1));}
  {const b=put(21,420,0,60);run(b,2.5,()=>b.y>485);console.log('wall gap past the speed bag: y',Math.round(b.y),'(want >485)');}
  {const S=B.SB2,h0=S.hits,r0=S.rattles,b=put(S.px-70,S.py+30,0,0),dx=70,dy=-30-24,L=Math.hypot(dx,dy);b.vx=dx/L*520;b.vy=dy/L*520;let back=0;
    run(b,1.2,()=>{if(b.vx<-40)back=1;});console.log('right speed bag hits',S.hits-h0,'rattles',S.rattles-r0,'ball knocked back',!!back,'bag d',S.d.toFixed(1));}
  {const b=put(410,330,0,60);run(b,2.5,()=>b.y>395);console.log('right wall gap past the speed bag: y',Math.round(b.y),'(want >395)');}
  {const b=put(336,110,0,-700);run(b,.4);console.log('LUNK target: lunkT',B.G.lunkT.toFixed(1),'target up',B.LUNKT.s.on);run(b,1.2);B.cam.y=0;B.render();fs.writeFileSync(outp+'-lunk.png',cv.toBuffer('image/png'));B.cam.y=450;B.render();fs.writeFileSync(outp+'-lunk2.png',cv.toBuffer('image/png'));
    for(let i=0;i<25*120&&B.G.lunkT>0;i++){B.update(1/120);if(B.G.mode!=='play')break;}console.log('lunk after: lunkT',B.G.lunkT.toFixed(1),'mode',B.G.mode);}
  {const r0=B.G.reps;const b=put(174,340,0,-700);run(b,.3);console.log('reps',B.G.reps-r0);}
  {const b=put(104,400,0,-600);run(b,.2);console.log('chalk parts');}
  {const b=put(300,200,-30,40);let held=false;run(b,3,()=>{if(B.G.held)held=true});console.log('deck roll: final',Math.round(b.x),Math.round(b.y),'scooped',held);}
  {const b=put(352-30,152,250,0);let held=false;run(b,.5,()=>{if(B.G.held)held=true});console.log('scoop direct',held);}
  {const b=put(436,650,0,0);B.G.mode='plunger';B.launch(1);let minY=999,maxDeck=0;run(b,3,b=>{minY=Math.min(minY,b.y)});console.log('plunger full: minY',Math.round(minY),'end',Math.round(b.x),Math.round(b.y));}
  console.log('frames',frames,'score',B.G.score,'mode',B.G.mode);console.log('warnings',errs.length,errs.slice(0,5));
 }catch(e){console.log('RUN ERR',e.stack);console.log('warnings',errs.length,errs.slice(0,5));}
},1500);
