// Strict-audio crash check for gym greybox H: boots a table headless with a fake Web Audio that throws on a non-finite value,
// the way Safari and Chrome do, then plays rower strokes, ramps and random balls. A sound called with a bad
// number used to throw inside the game loop and freeze the table.
// Usage: node tools/test-audio-strict.js gym-rust
const fs=require('fs'),path=require('path');const {createCanvas,DOMMatrix:NDM}=require('@napi-rs/canvas');
const dir=process.argv[2]||'gym-rust',W=1920,H=1080;
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const js=/<script>([\s\S]*?)<\/script>/.exec(html)[1];
function el(id){return {id,hidden:false,style:{},textContent:'',listeners:{},addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f)},focus(){},click(){for(const f of this.listeners.click||[])f({})}};}
const els={};const cv=createCanvas(W,H);cv.style={};cv.addEventListener=()=>{};els['#cv']=cv;
global.window=global;global.innerWidth=W/2;global.innerHeight=H/2;global.devicePixelRatio=2;
global.matchMedia=()=>({matches:false});global.getComputedStyle=()=>({paddingTop:'0px',paddingLeft:'0px',paddingRight:'0px'});
global.DOMMatrix=NDM;global.addEventListener=()=>{};
global.document={createElement:t=>createCanvas(1,1),querySelector:q=>els[q]||(els[q]=el(q)),querySelectorAll:q=>[el(q)],addEventListener(){},fonts:{load:()=>Promise.resolve()},fullscreenEnabled:false};
global.navigator={vibrate:()=>true,userAgent:'node'};global.screen={};
let rafCb=null;global.requestAnimationFrame=f=>{rafCb=f;};global.performance={now:()=>0};
const bad=[];const chk=(n,v)=>{if(!Number.isFinite(v)){bad.push(n);throw new TypeError(n+': value is not finite');}};
const P=()=>({value:1,setValueAtTime(v){chk('setValueAtTime',v)},exponentialRampToValueAtTime(v){chk('exponentialRamp',v);if(v<=0)throw new RangeError('ramp to 0')},linearRampToValueAtTime(v){chk('linearRamp',v)}});
const N=()=>({connect(){},start(){},stop(){},frequency:P(),gain:P(),Q:P(),threshold:P(),ratio:P(),attack:P(),release:P(),type:''});
global.AudioContext=function(){return {state:'running',currentTime:0,sampleRate:8000,destination:{},resume(){},createGain:N,createOscillator:N,createBiquadFilter:N,createDynamicsCompressor:N,createBufferSource:N,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})};};
global.BB_CORE_WASM=fs.readFileSync(path.join(__dirname,'..','core','bruhcore.wasm'));   // the Rust core, at once
for(const m of html.matchAll(/<script src="([^"]+)"><\/script>/g))(0,eval)(fs.readFileSync(path.join(dir,m[1].split('?')[0]),'utf8'));   // the shared core scripts first (physics, kit, camera)
eval(js.replace("'use strict';",""));
audioOn();   // the same unlock a first tap does
const B=window.__BB,F=1/120;
// drive the real loop so a throw stops it the way it would on a device
let t=0,frames=0,crash=null;const tick=s=>{for(let i=0;i<s*60;i++){const f=rafCb;rafCb=null;t+=1000/60;try{f(t);}catch(e){crash=crash||e.message;}if(!rafCb){return false;}frames++;}return true;};
global.dispatch=null;B.startGame();B.launch(1);tick(1);
let strokes=0;for(let k=0;k<6&&!crash;k++){const b=B.balls[0];if(!b)break;b.x=B.ROW.px-B.ROW.ax*24;b.y=B.ROW.py-B.ROW.ay*24;b.vx=B.ROW.ax*900;b.vy=B.ROW.ay*900;b.ramp=null;B.G.saveT=0;if(!tick(1.2))break;strokes=B.ROW.strokes;}
const alive=!!rafCb;console.log('rower strokes',strokes,'loop alive',alive,'error',crash||'none');
// then a minute of random balls and ramps
let R=7;const rnd=()=>(R=(R*16807)%2147483647)/2147483647;
for(let k=0;k<120&&rafCb;k++){if(B.G.mode!=='play'){B.startGame();B.launch(1);}const b=B.balls[0];if(!b){tick(.5);continue;}if(k%3===0){const Rm=B.RAMPS[k%B.RAMPS.length];b.x=(Rm.mx0+Rm.mx1)/2;b.y=Rm.my+14;b.vx=0;b.vy=-1000;}else{b.x=90+rnd()*260;b.y=60+rnd()*400;b.vx=(rnd()-.5)*1400;b.vy=(rnd()-.5)*1400;}b.ramp=null;tick(.5);}
console.log('random play loop alive',!!rafCb,'error',crash||'none','bad audio calls',bad.length);
process.exit(crash||bad.length?1:0);
