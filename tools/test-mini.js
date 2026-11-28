// Headless check for a mini-game page: boots it with real canvas drawing, runs a scripted session, saves screenshots.
// Usage: node tools/test-mini.js minigames/slots.html out-prefix [width] [height]
// The page exposes a test hook (window.__SLOTS, __RUNNER or __FEED) with update(dt) and draw().
const fs = require('fs'), path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const file = process.argv[2], outp = process.argv[3] || 'mini', W = +process.argv[4] || 390, H = +process.argv[5] || 844;
const html = fs.readFileSync(file, 'utf8');
const js = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
const errs = [];
function el(id) { return { id, hidden: false, disabled: false, style: {}, textContent: '', innerHTML: '', dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, listeners: {}, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, getBoundingClientRect() { return { left: 0, top: 0, width: W, height: H }; }, focus() {}, setAttribute() {} }; }
const els = {}, cvs = createCanvas(1, 1);
global.window = global; global.innerWidth = W; global.innerHeight = H; global.devicePixelRatio = 2; global.parent = global;
global.matchMedia = () => ({ matches: false, addEventListener() {} });
global.addEventListener = () => {}; global.performance = { now: () => Date.now() };
global.document = { activeElement: null, createElement: t => createCanvas(1, 1), querySelector: q => { if (!els[q]) { if (q === '#cv') { const c = createCanvas(1, 1); Object.assign(c, el(q)); els[q] = c; } else els[q] = el(q); } return els[q]; }, querySelectorAll: () => [], addEventListener() {}, body: el('body') };
const { Image: NImage } = require('@napi-rs/canvas');
global.Image = class { set src(v) { this._s = v; fs.readFile(path.join(path.dirname(file), v), (e, b) => { if (e) { this.onerror && this.onerror(e); return; } const im = new NImage(); im.onload = () => { this._im = im; this.width = im.width; this.height = im.height; this.onload && this.onload(); }; im.src = b; }); } get src() { return this._s; } };
const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')), origDraw = proto.drawImage;
proto.drawImage = function (im, ...a) { return origDraw.call(this, im && im._im ? im._im : im, ...a); };
global.navigator = { vibrate: () => true }; global.requestAnimationFrame = () => {};
console.warn = (...a) => errs.push(a.join(' '));
try { eval(js.replace("'use strict';", '')); } catch (e) { console.log('BOOT ERR', e.stack); process.exit(1); }
const cv = els['#cv'];
const shot = n => { fs.writeFileSync(outp + '-' + n + '.png', cv.toBuffer('image/png')); };
const run = (hook, secs, every) => { for (let i = 0; i < secs * 60; i++) { hook.update(1 / 60); if (every) every(i); } hook.draw(); };
module.exports = { run, shot, errs, els, cv };
const script = process.argv[6];
setTimeout(() => {
  if (script) { try { require(path.resolve(script))({ run, shot, errs, els, cv }); } catch (e) { console.log('RUN ERR', e.stack); } }
  console.log('canvas', cv.width, 'x', cv.height, 'warnings', errs.length, errs.slice(0, 3));
}, 400);
