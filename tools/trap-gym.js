// Gym table trap finder (balls dropped all over, flippers tapped; reports spots where a ball idles in a small box for 3 s).
// Usage: node tools/trap-gym.js gym 1920 1080 x <tries>
// (shares its headless setup with tools/test-gym.js)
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
global.BB_CORE_WASM=fs.readFileSync(path.join(__dirname,'..','core','bruhcore.wasm'));   // the Rust core, at once
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g))(0,eval)(fs.readFileSync(path.join(dir,m[1].split('?')[0]),'utf8'));   // the shared core scripts first (physics, kit, camera)
try{eval(js.replace("'use strict';",""));}catch(e){console.log('BOOT ERR',e.stack);process.exit(1);}
setTimeout(()=>{
 const B=window.__BB;
 B.inPlay=(x,y)=>{if(x>B.XLANE-8)return false;let c=false;const P=B.PF;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}if(!c)return false;for(const q of B.circs)if(Math.hypot(x-q.x,y-q.y)<q.r+10)return false;for(const s of B.segs){const dx=s.bx-s.ax,dy=s.by-s.ay,L=dx*dx+dy*dy||1;let t=((x-s.ax)*dx+(y-s.ay)*dy)/L;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-s.ax-dx*t,y-s.ay-dy*t)<12)return false;}return true;};
 const put=(x,y,vx,vy)=>{B.startGame();B.launch(1);for(let i=0;i<30;i++)B.update(1/120);const b=B.balls[0];b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.ramp=null;b.air=null;B.G.held=null;return b;};
 // drop balls all over the playfield and flip now and then; report any place a ball idles in a small box for 3 s
 const N=+process.argv[6]||300, traps={};let seed=+process.env.SEED||7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
 let tried=0;
 for(let k=0;k<N;k++){
  let x,y;do{x=20+R()*400;y=30+R()*560;}while(!B.inPlay||!B.inPlay(x,y));
  const b=put(x,y,(R()-.5)*500,(R()-.5)*500);tried++;
  const hist=[];
  for(let i=0;i<12*120;i++){
   B.keys.L=B.keys.R=(i%144)<10&&b.y>560;
   B.update(1/120);
   if(B.G.mode!=='play'||!B.balls.includes(b))break;
   if(b.ramp||B.G.held||b.air){hist.length=0;continue;}
   hist.push([b.x,b.y]);if(hist.length>360)hist.shift();
   if(hist.length===360){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const [px,py] of hist){x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);}
     if(x1-x0<24&&y1-y0<24){const key=Math.round((x0+x1)/20)*10+','+Math.round((y0+y1)/20)*10;traps[key]=(traps[key]||0)+1;break;}}
  }
 }
 console.log('tried',tried,'traps',JSON.stringify(Object.entries(traps).sort((a,b)=>b[1]-a[1])));
 process.exit(0);
},300);
