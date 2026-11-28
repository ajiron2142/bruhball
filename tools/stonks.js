// ---------- stonks: the price of $RUG and its live chart, grandma's inheritance, the GameStock squeeze, RobbingHood ----------
function stonksReset() {
  G.price = 1; G.hist = []; G.candle = { o: 1, h: 1, l: 1, c: 1 }; G.candleT = 0; G.inh = GRAN.full; G.inhShow = GRAN.full; G.inhDone = false;
  G.squeezeT = 0; G.buyOffT = 0; G.lockT = 0; G.hoodT = 0; G.dips = 0;
}
function setPrice(p, x, y) {
  const before = G.price; G.price = clamp(p, .01, 99999); const c = G.candle; c.c = G.price; c.h = Math.max(c.h, G.price); c.l = Math.min(c.l, G.price);
  if (x !== undefined && Math.abs(G.price / before - 1) > .05) float(x, y - 22, (G.price >= before ? '▲ $' : '▼ $') + G.price.toFixed(2), G.price >= before ? '#39ff88' : '#ff4d6a');
}
// anything that buys pushes the price up; past 40 the devs might rug it (not during a squeeze)
function pump(k, x, y) {
  if (G.mode !== 'play') return;
  if (G.buyOffT > 0) { if (x !== undefined) float(x, y - 30, 'buying is disabled 😏', '#bbb'); return; }
  if (G.squeezeT > 0) k = 1 + (k - 1) * 3;
  setPrice(G.price * k, x, y);
  if (G.squeezeT <= 0 && G.price > 40 && Math.random() < Math.min(.6, (G.price - 30) / 120)) rugPull();
}
function rugPull() {
  setPrice(G.price * .05); SFX.flush(); shake(7); glitch(.3); chromaT = .3; vibrate(60);
  cap('RUG PULL', '🧶', '#ff4d6a', 1.2, 2); float(SCREEN.x, SCREEN.y - 40, 'the devs sold. lol.', '#ff4d6a');
  if (G.inh > 0 && !G.inhDone) { G.inh = Math.floor(G.inh / 2); cap('SORRY GRANDMA', '👵💸', '#d9b8ff', 1, 1.8); }
}
// the bell sells: profit is the price, and selling at 4 or more keeps grandma's money
function ringBell(st) {
  if (G.price < 2) { addScore(500, st.x + 20, st.y); SFX.bell(); float(st.x + 34, st.y - 10, pick(['sell for what?', 'HODL', 'paper hands?', 'not yet']), '#ffcf3a'); return; }
  const gain = Math.round(G.price * 800); addScore(gain, st.x + 40, st.y); SFX.bell(); SFX.cash(); shake(4); flash(.2); vibrate(24);
  cap('TOOK PROFITS AT $' + G.price.toFixed(2), '🔔', '#ffcf3a', 1.05, 1.8); emojiPuff(st.x + 20, st.y, '💵', 5, 80);
  if (G.price >= 4 && G.inh > 0 && !G.inhDone) { addScore(G.inh, GRAN.x, GRAN.y); cap('GRANDMA IS PROUD', '👵💖', '#ffcf3a', 1.1, 2.2); G.inhDone = true; G.inh = 0; SFX.airhorn(); }
  setPrice(1); G.candle = { o: 1, h: 1, l: 1, c: 1 };
}
function buyDip(b) {
  G.dips = (G.dips || 0) + 1; const big = G.dips % 3 === 0; addScore(big ? 6000 : 1500, 60, 180); pump(1.1, 60, 200); SFX.cash(); vibrate(12);
  burst(33, 200, 12, ['#39ff88', '#ffcf3a', '#fff'], 70, -40, .8); emojiPuff(40, 190, '📉', 1, 50);
  if (big) { cap('DIP BOUGHT. WEN LAMBO?', '🏎️', '#39ff88', 1, 1.6); SFX.airhorn(); } else float(70, 170, pick(['buy the dip', 'dip bought', 'averaging down', 'this is fine']), '#39ff88');
}
function startSqueeze() {
  G.squeezeT = 20; G.hoodT = 6.5; addScore(15000, STORE.x, STORE.y); cap('SHORT SQUEEZE', '🩳🚀', '#39ff88', 1.15, 2.2); cap('GAMESTOCK TO THE MOON', '🎮', '#ffcf3a', 1, 2);
  SFX.airhorn(); say('to the moon', .4, .9); shake(6); flash(.3); chromaT = .3; RAMPS.forEach(R => { R.lit = 20; }); emojiPuff(STORE.x, STORE.y, '🚀', 4, 120);
}
// partway into the squeeze the trading app switches buying off: the BUY sling goes dead and the left flipper sticks for a moment
function hoodStrikes() {
  G.buyOffT = 4.5; G.lockT = .9; setPrice(G.price * .6); SFX.lose(); shake(5); glitch(.3); vibrate(40);
  cap('BUY BUTTON DISABLED', '🏹🚫', '#cfd3db', 1.1, 2.2); float(110, 470, 'for your protection 😏', '#cfd3db'); float(SCREEN.x, SCREEN.y - 40, 'RobbingHood paused buying', '#cfd3db');
}
function stonksTick(dt) {
  if (G.lockT > 0) G.lockT -= dt;
  if (G.buyOffT > 0) { G.buyOffT -= dt; if (G.buyOffT <= 0) float(110, 470, 'buying is back (kinda)', '#39ff88'); }
  if (G.squeezeT > 0) {
    G.squeezeT -= dt;
    if (G.hoodT > 0) { G.hoodT -= dt; if (G.hoodT <= 0) hoodStrikes(); }
    if (G.mode === 'play' && G.buyOffT <= 0) setPrice(G.price * (1 + dt * .06));
    if (G.squeezeT <= 0) { addScore(Math.round(G.price * 400), STORE.x, STORE.y); cap('SHORTS COVERED', '🩳', '#39ff88', 1, 1.8); SFX.win(); }
  }
  // the inheritance readout counts to what's left
  G.inhShow += (G.inh - G.inhShow) * Math.min(1, dt * 2.5); if (Math.abs(G.inh - G.inhShow) < 1) G.inhShow = G.inh;
  if (G.mode === 'play') {
    if (Math.random() < dt * 4) setPrice(G.price * (1 + rnd(-.012, .012)));
    G.candleT += dt; if (G.candleT > 1.5) { G.candleT = 0; G.hist.push(G.candle); if (G.hist.length > 23) G.hist.shift(); G.candle = { o: G.price, h: G.price, l: G.price, c: G.price }; }
  }
}
function drawStonks() {
  if (!G.hist) stonksReset();
  const S = SCREEN, L0 = S.x - S.w / 2, T0 = S.y - S.h / 2, x0 = L0 + 5, y0 = T0 + 13, w = S.w - 10, h = S.h - 18;
  const cs = [...G.hist, G.candle], n = 24, cw = w / n, off = G.buyOffT > 0;
  let lo = Infinity, hi = -Infinity; for (const c of cs) { lo = Math.min(lo, c.l); hi = Math.max(hi, c.h); }
  lo = Math.log(lo); hi = Math.log(hi); if (hi - lo < .25) { const m = (hi + lo) / 2; lo = m - .125; hi = m + .125; }
  const Y = v => y0 + h - (Math.log(v) - lo) / (hi - lo) * h;
  g.save(); g.beginPath(); g.rect(L0, T0, S.w, S.h); g.clip();
  g.strokeStyle = 'rgba(80,255,170,.13)'; g.lineWidth = .5;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x0, y0 + h * i / 4); g.lineTo(x0 + w, y0 + h * i / 4); g.stroke(); }
  g.globalCompositeOperation = 'lighter';
  cs.forEach((c, i) => {
    const x = x0 + (n - cs.length + i + .5) * cw, up = c.c >= c.o, col = off ? '#6d727c' : up ? '#2fe07f' : '#ff3d5c';
    g.strokeStyle = col; g.lineWidth = .7; g.beginPath(); g.moveTo(x, Y(c.h)); g.lineTo(x, Y(c.l)); g.stroke();
    const a = Y(Math.max(c.o, c.c)), b = Y(Math.min(c.o, c.c)); g.fillStyle = col; g.fillRect(x - cw * .32, a, cw * .64, Math.max(1, b - a));
  });
  g.globalCompositeOperation = 'source-over';
  const last = G.hist.length ? G.hist[G.hist.length - 1].c : 1, up = G.price >= last;
  g.font = `8px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = off ? '#9aa0aa' : up ? '#39ff88' : '#ff4d6a';
  g.fillText('$RUG ' + G.price.toFixed(2) + (up ? ' ▲' : ' ▼'), L0 + 5, T0 + 6.5);
  if (G.squeezeT > 0) { g.textAlign = 'right'; g.fillStyle = '#ffcf3a'; g.fillText('SQUEEZE ' + Math.ceil(G.squeezeT) + 's', L0 + S.w - 5, T0 + 6.5); }
  if (off) { g.fillStyle = 'rgba(14,16,22,.62)'; g.fillRect(L0, T0, S.w, S.h); g.textAlign = 'center'; g.fillStyle = '#d6dae2'; g.font = `11px ${FONT}`; g.fillText('BUYING DISABLED', S.x, S.y + 3); }
  g.restore();
  glow(S.x, S.y, S.w * .5, off ? 'rgba(150,150,160,.08)' : up ? 'rgba(60,255,150,.09)' : 'rgba(255,60,90,.09)');
  // grandma's eyes follow the ball
  const b = balls.find(q => q !== G.held) || balls[0], tx = b ? b.x : GRAN.x, ty = b ? b.y : GRAN.y + 120;
  for (const [ex, ey] of GRAN.eyes) {
    const cx = GRAN.x + ex, cy = GRAN.y + ey, a = Math.atan2(ty - cy, tx - cx), d = Math.min(1, Math.hypot(tx - cx, ty - cy) / 40) * GRAN.er * .42;
    g.fillStyle = '#2a1f2e'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, GRAN.er * .56, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(cx + Math.cos(a) * d - .45, cy + Math.sin(a) * d - .5, .42, 0, 6.29); g.fill();
  }
  g.font = `8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = G.inhDone ? '#39ff88' : G.inh > 0 ? '#ffcf3a' : '#ff4d6a';
  g.fillText(G.inhDone ? 'SHE IS PROUD' : '$' + Math.round(G.inhShow).toLocaleString('en-US'), GRAN.x, GRAN.y + 45.5);
  if (G.inh <= 0 && !G.inhDone) glow(GRAN.x, GRAN.y, 30, 'rgba(120,140,255,.12)');
}
// the trading app's smug mascot sits on the dead BUY sling while buying is off
function drawHood() {
  const s = SLING[0], cx = (s.A[0] + s.B[0] + s.C[0]) / 3, cy = (s.A[1] + s.B[1] + s.C[1]) / 3;
  g.fillStyle = 'rgba(20,22,30,.6)'; g.beginPath(); g.moveTo(...s.A); g.lineTo(...s.B); g.lineTo(...s.C); g.closePath(); g.fill();
  const bob = Math.sin(G.time * 5) * 1.5; sprS('hood', cx + 4, cy - 2 + bob, 0, 1, 1, .8); spr('hood', cx + 4, cy - 2 + bob);
}
