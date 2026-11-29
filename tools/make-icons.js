// make-icons.js: draws the Home Screen icons (icon-512.png, icon-192.png, apple-touch-icon.png) into the folder given.
// Usage: node tools/make-icons.js .   (needs @napi-rs/canvas)
const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
function icon(N){const c=createCanvas(N,N),g=c.getContext('2d');const u=N/512;
 g.fillStyle='#16001a';g.fillRect(0,0,N,N);
 const rg=g.createRadialGradient(256*u,236*u,40*u,256*u,256*u,300*u);rg.addColorStop(0,'#ff4d00');rg.addColorStop(.45,'#ff1f8f');rg.addColorStop(1,'#16001a');g.fillStyle=rg;g.fillRect(0,0,N,N);
 // the ball
 const bx=256*u,by=230*u,br=128*u;const bg=g.createRadialGradient(bx-45*u,by-50*u,10*u,bx,by,br);bg.addColorStop(0,'#ffffff');bg.addColorStop(.35,'#d8d8e0');bg.addColorStop(1,'#4a4a58');
 g.beginPath();g.arc(bx,by,br,0,6.29);g.fillStyle=bg;g.fill();g.lineWidth=10*u;g.strokeStyle='#0d0010';g.stroke();
 g.beginPath();g.arc(bx-48*u,by-52*u,26*u,0,6.29);g.fillStyle='rgba(255,255,255,.9)';g.fill();
 // BRUH
 g.font=`900 ${118*u}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 g.lineWidth=22*u;g.strokeStyle='#0d0010';g.strokeText('BRUH',256*u,430*u);g.fillStyle='#ffe100';g.fillText('BRUH',256*u,430*u);
 return c.toBuffer('image/png');}
const out=process.argv[2];fs.writeFileSync(out+'/icon-512.png',icon(512));fs.writeFileSync(out+'/icon-192.png',icon(192));fs.writeFileSync(out+'/apple-touch-icon.png',icon(180));
