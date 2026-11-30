// Headless play test: loads the page with real canvas drawing, plays a minute of random flipping, saves screenshots.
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
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g))(0,eval)(fs.readFileSync(path.join(dir,m[1].split('?')[0]),'utf8'));   // the shared core scripts first (physics, kit, camera)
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
  // no fry cap: microwave the ball over and over and keep going past level 5, as the joke
  {B.startGame();B.launch(.9);for(let i=0;i<240;i++)B.update(1/120);
    for(let k=0;k<11;k++){const b=B.balls[0];if(!b)break;B.mwCatch(b);for(let i=0;i<1.5*120;i++){B.keys.L=B.keys.R=false;B.update(1/120);}if(B.G.fry===7||B.G.fry===12){const bb=B.balls[0];if(bb){B.cam.y=Math.max(-40,Math.min(720-B.viewH,bb.y-B.viewH/2));}B.render();fs.writeFileSync(outp+'-fry'+B.G.fry+'.png',cv.toBuffer('image/png'));}}
    console.log('fry levels',B.G.fry,'max',B.G.maxFry,'ppu',B.ppu.toFixed(2),'filter',cv.style.filter);B.G.fry=1;B.applyFry();}
  // ramp check: shoot one ball up each ramp mouth and see where it comes out
  for(const R of B.RAMPS){B.startGame();B.launch(1);for(let i=0;i<60;i++)B.update(1/120);const b=B.balls[0];if(!b)continue;b.x=(R.mx0+R.mx1)/2;b.y=R.my+10;b.vx=0;b.vy=-1100;
    let rode=false,mid=false;for(let i=0;i<4*120;i++){B.update(1/120);if(b.ramp)rode=true;if(b.ramp&&!mid&&b.ramp.s>R.L*.45){mid=true;B.cam.y=Math.max(-40,b.y-200);B.render();fs.writeFileSync(outp+'-ramp-'+R.name.replace(' ','')+'.png',cv.toBuffer('image/png'));}if(rode&&!b.ramp)break;}
    console.log('ramp',R.name,'rode',rode,'end',Math.round(b.x),Math.round(b.y),'held',!!B.G.held,'score',B.G.score);}
  // skins: the hot dog unlock fires after 3 ramps (counted above, so it may already be open), then draw both looks
  console.log('unlocked after ramps',JSON.stringify(B.unlocked));
  B.unlock('googly');B.unlock('hotdog');B.startGame();B.launch(1);for(let i=0;i<200;i++)B.update(1/120);
  for(const [f,b] of [['clean','pearl'],['hotdog','googly']]){B.skinPick.flip=f;B.skinPick.ball=b;B.cam.y=720-B.viewH;B.render();fs.writeFileSync(outp+'-skin-'+f+'-'+b+'.png',cv.toBuffer('image/png'));console.log('skin',B.skin('flip').id,B.skin('ball').id);}
  // the two ramp heights: put a ball on NUKE right where it passes under SEND IT, and draw the top of the table
  {const N=B.RAMPS.find(R=>R.layer==='lo'),b=B.balls[0];if(b&&N){let s=0,best=1e9;for(let i=0;i<N.pts.length;i++){const d=Math.hypot(N.pts[i][0]-118,N.pts[i][1]-112);if(d<best){best=d;s=N.s[i];}}
    b.ramp={R:N,s,v:600,back:false};b.x=118;b.y=112;}
  B.cam.y=-40;B.render();fs.writeFileSync(outp+'-top.png',cv.toBuffer('image/png'));if(b)b.ramp=null;}
  console.log('frames',frames,'score',B.G.score,'mode',B.G.mode);console.log('warnings',errs.length,errs.slice(0,5));
 }catch(e){console.log('RUN ERR',e.stack);console.log('warnings',errs.length,errs.slice(0,5));}
},1500);
