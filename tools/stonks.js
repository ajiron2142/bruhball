// ---------- stonks: the price of $RUG and its live chart, grandma's inheritance, the GameStock squeeze, RobbingHood ----------
function stonksReset() {
  G.price = 1; G.hist = []; G.candle = { o: 1, h: 1, l: 1, c: 1 }; G.candleT = 0; G.inh = GRAN.full; G.inhShow = GRAN.full; G.inhDone = false;
  G.squeezeT = 0; G.buyOffT = 0; G.lockT = 0; G.hoodT = 0; G.dips = 0;
  G.yolo = 0; G.yoloT = 0; G.mood = 0; G.moodK = 0; G.ph = []; G.phT = 0; G.rentals = 0;
  for (const t of STOCKS) { if (t.id !== 'RUG') t.p = t.p0; t.n = 0; t.cost = 0; t.open = t.id === 'RUG' ? 1 : t.p0; }
  G.newsT = 9;
}
// ---------- the portfolio meta game: shots buy shares, the bell sells, prices live their own lives ----------
// every ticker is made up. $RUG is the price on the big chart; the rest drift, trend and get news
const STOCKS = [
  { id: 'RUG', name: 'RugCoin', p0: 1, how: 'PUMP ramp, BUY sling' },
  { id: 'WOOF', name: 'Doggocoin', p0: .69, vol: .1, drift: -.01, moon: .02, how: 'TO THE MOON ramp' },
  { id: 'GSTK', name: 'GameStock', p0: 20, vol: .05, how: 'SHORT targets' },
  { id: 'COPE', name: 'AMCope', p0: 6.9, vol: .04, drift: -.004, how: 'gem bumpers' },
  { id: 'BBB', name: 'Bed Bath & Bankrupt', p0: 4.2, vol: .05, drift: -.035, how: 'buy the dip orbit' },
  { id: 'GREED', name: 'NGreedia', p0: 420, vol: .03, drift: .015, how: 'money printer' },
  { id: 'LOST', name: 'WeLost', p0: 47, vol: .04, drift: -.012, how: 'latte guru' },
  { id: 'LUNA', name: 'LUNAtic', p0: 1, vol: .002, crash: .01, how: 'A-P-E' },
  { id: 'EXIT', name: 'FTXit', p0: 22, vol: .015, drift: .008, crash: .008, how: 'wheel YOLO paddle' },
  { id: 'OFF', name: 'Enroff', p0: 90, vol: .006, drift: .02, crash: .006, how: 'H-O-D-L lanes' },
];
STOCKS.forEach(t => { t.p = t.p0; t.n = 0; t.cost = 0; t.open = t.p0; });
const stk = id => STOCKS.find(t => t.id === id);
const px = t => t.id === 'RUG' ? G.price : t.p;
const AURA_PER_USD = 100;
// a buy is about $100 of shares (a bumper buys one share); buying pushes that ticker up a little
function buy(id, x, y, usd = 100, quiet = false) {
  if (G.mode !== 'play' || !G.hist) return;
  const t = stk(id), p = px(t), q = Math.max(1, Math.round(usd / p)); t.n += q; t.cost += q * p;
  if (t.id !== 'RUG') t.p *= 1.015;
  if (!quiet && x !== undefined) float(x, y - 34, '+' + q + ' $' + t.id, '#8fe3ff');
}
function holdings() { let v = 0, c = 0; for (const t of STOCKS) { v += t.n * px(t); c += t.cost; } return { v, c, pl: v - c }; }
// sell everything at once. haircut < 1 is a forced sale (a margin call on a drain)
function sellAll(x, y, haircut = 1, why = 'SOLD THE PORTFOLIO') {
  const h = holdings(); if (h.c <= 0) return 0;
  const pl = h.v * haircut - h.c, aura = Math.round(pl * AURA_PER_USD);
  for (const t of STOCKS) { t.n = 0; t.cost = 0; }
  if (aura >= 0) { addScore(aura, x, y); SFX.cash(); emojiPuff(x, y, '💵', Math.min(8, 2 + Math.floor(pl / 60)), 90); moodKick(Math.min(1.5, .4 + pl / 300)); }
  else { const lose = Math.min(G.score, -aura); G.score -= lose; float(x, y - 10, '-' + lose.toLocaleString('en-US') + ' aura', '#ff4d6a'); SFX.lose(); moodKick(-1); }
  cap(why + ' · ' + (pl >= 0 ? '+$' : '-$') + Math.abs(Math.round(pl)).toLocaleString('en-US'), pl >= 0 ? '📈' : '📉', pl >= 0 ? '#39ff88' : '#ff4d6a', 1, 1.8);
  return pl;
}
// the SELL sling panic sells your $RUG
function sellRug(x, y) {
  const t = stk('RUG'); if (!t.n) return;
  const pl = t.n * G.price - t.cost; t.n = 0; t.cost = 0;
  if (pl >= 0) addScore(Math.round(pl * AURA_PER_USD), x, y); else { G.score -= Math.min(G.score, Math.round(-pl * AURA_PER_USD)); float(x, y - 10, 'sold the bottom', '#ff4d6a'); }
}
const NEWS = [
  ['WOOF', 1.6, 'a celebrity posted a dog picture'], ['GSTK', 1.25, 'short squeeze rumors'], ['GSTK', .8, 'hedge funds doubled their shorts'],
  ['COPE', 1.4, 'apes bought more tickets'], ['COPE', .8, 'another share offering'], ['BBB', 1.5, 'dead cat bounce'], ['BBB', .6, 'still bankrupt'],
  ['GREED', 1.15, 'AI in the earnings call 400 times'], ['GREED', .9, 'one analyst said bubble'], ['LOST', .7, 'they leased another office'], ['LOST', 1.3, 'renamed itself an AI company'],
  ['OFF', 1.1, 'record profits (trust us)'], ['EXIT', 1.1, 'your coins are safe'],
];
const CRASH = { LUNA: 'the stablecoin was not stable', EXIT: 'withdrawals paused', OFF: 'the auditors showed up' };
function stocksTick(dt) {
  if (G.mode !== 'play') return;
  for (const t of STOCKS) if (t.vol) {
    if (t.id === 'GSTK' && G.squeezeT > 0) t.p *= 1 + dt * (G.buyOffT > 0 ? -.05 : .12);
    const back = t.id === 'BBB' ? 0 : (t.p0 / t.p - 1) * .004;   // everything but BBB drifts slowly back toward where it started
    t.p = clamp(t.p * Math.exp((Math.random() - .5) * 2 * t.vol * Math.sqrt(dt) + ((t.drift || 0) + back) * dt), t.p0 * .001, t.p0 * 1000);
    if (t.moon && Math.random() < t.moon * dt) { const k = rnd(2, 4); t.p *= k; news(t.id, k, 'to the moon for no reason'); }
    if (t.crash && t.p > t.p0 * .3 && Math.random() < t.crash * dt) { t.p *= rnd(.02, .08); news(t.id, t.p / t.p0, CRASH[t.id]); }
  }
  G.newsT -= dt;
  if (G.newsT <= 0) { G.newsT = rnd(8, 14); const [id, k, why] = pick(NEWS); stk(id).p *= k; news(id, k, why); }
}
function news(id, k, why) { float(SCREEN.x, SCREEN.y - 44, '📰 $' + id + (k > 1 ? ' +' : ' ') + Math.round((k - 1) * 100) + '% · ' + why, k > 1 ? '#39ff88' : '#ff4d6a'); }
function drawPortfolio(L, T) {
  const all = STOCKS.filter(t => t.n > 0).sort((a, b) => b.n * px(b) - a.n * px(a)); if (!all.length) return; const rows = all.slice(0, 4);
  const h = holdings(), s = 10 * u; let y = T + 62 * u;
  cg.fillStyle = 'rgba(8,10,16,.6)'; cg.fillRect(L - 5 * u, y - 8 * u, 132 * u, (rows.length + 1 + (all.length > 4 ? 1 : 0)) * 12 * u + 6 * u);
  outlined(cg, 'PORTFOLIO ' + (h.pl >= 0 ? '+$' : '-$') + Math.abs(Math.round(h.pl)).toLocaleString('en-US'), L, y, s, h.pl >= 0 ? '#39ff88' : '#ff4d6a', 'left', FONT, .25);
  for (const t of rows) {
    y += 12 * u; const v = t.n * px(t), pct = t.cost ? (v / t.cost - 1) * 100 : 0;
    outlined(cg, '$' + t.id + ' ' + t.n + ' sh ' + (pct >= 0 ? '+' : '') + pct.toFixed(0) + '%', L, y, s * .92, pct >= 0 ? '#c8ffd8' : '#ffc0c8', 'left', FONT, .25);
  }
  if (all.length > 4) outlined(cg, '+' + (all.length - 4) + ' more', L, y + 12 * u, s * .85, '#bbb', 'left', FONT, .25);
}
// grandma's mood: a kick from big moments, on top of where the price went over the last few seconds
function moodKick(k) { G.moodK = clamp((G.moodK || 0) + k, -2, 2); }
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
  if (G.inh > 0 && !G.inhDone) G.inh = Math.floor(G.inh / 2);
  moodKick(-1.8); if (G.yolo) yoloLose('RUGGED WHILE LEVERAGED');
}
// the bell sells: profit is the price, and selling at 4 or more keeps grandma's money
function ringBell(st) {
  if (G.yolo) yoloCash(st);
  if (holdings().c > 0) sellAll(st.x + 40, st.y - 20);
  if (G.price < 2) { addScore(500, st.x + 20, st.y); SFX.bell(); float(st.x + 34, st.y - 10, pick(['sell for what?', 'HODL', 'paper hands?', 'not yet']), '#ffcf3a'); return; }
  const gain = Math.round(G.price * 800); addScore(gain, st.x + 40, st.y); SFX.bell(); SFX.cash(); shake(4); flash(.2); vibrate(24);
  cap('TOOK PROFITS AT $' + G.price.toFixed(2), '🔔', '#ffcf3a', 1.05, 1.8); emojiPuff(st.x + 20, st.y, '💵', 5, 80);
  moodKick(.8);
  if (G.price >= 4 && G.inh > 0 && !G.inhDone) { addScore(G.inh, st.x + 40, st.y - 16); G.inhDone = true; G.inh = 0; SFX.airhorn(); moodKick(2); emojiPuff(GRAN.x, GRAN.y, '💖', 3, 50); }
  setPrice(1); G.candle = { o: 1, h: 1, l: 1, c: 1 };
}
function buyDip(b) {
  moodKick(.3); buy('BBB', 60, 200); G.dips = (G.dips || 0) + 1; const big = G.dips % 3 === 0; addScore(big ? 6000 : 1500, 60, 180); pump(1.1, 60, 200); SFX.cash(); vibrate(12);
  burst(33, 200, 12, ['#39ff88', '#ffcf3a', '#fff'], 70, -40, .8); emojiPuff(40, 190, '📉', 1, 50);
  if (big) { cap('DIP BOUGHT. WEN LAMBO?', '🏎️', '#39ff88', 1, 1.6); SFX.airhorn(); } else float(70, 170, pick(['buy the dip', 'dip bought', 'averaging down', 'this is fine']), '#39ff88');
}
function startSqueeze() {
  stk('GSTK').p *= 1.5; G.squeezeT = 20; G.hoodT = 6.5; addScore(15000, STORE.x, STORE.y); cap('SHORT SQUEEZE', '🩳🚀', '#39ff88', 1.15, 2.2); cap('GAMESTOCK TO THE MOON', '🎮', '#ffcf3a', 1, 2);
  SFX.airhorn(); say('to the moon', .4, .9); moodKick(1.2); shake(6); flash(.3); chromaT = .3; RAMPS.forEach(R => { R.lit = 20; }); emojiPuff(STORE.x, STORE.y, '🚀', 4, 120);
}
// partway into the squeeze the trading app switches buying off: the BUY sling goes dead and the left flipper sticks for a moment
function hoodStrikes() {
  G.buyOffT = 4.5; G.lockT = .9; setPrice(G.price * .6); moodKick(-1); SFX.lose(); shake(5); glitch(.3); vibrate(40);
  cap('BUY BUTTON DISABLED', '🏹🚫', '#cfd3db', 1.1, 2.2); float(110, 470, 'for your protection 😏', '#cfd3db'); float(SCREEN.x, SCREEN.y - 40, 'RobbingHood paused buying', '#cfd3db');
}
// YOLO: finishing A-P-E bets a fifth of your aura on 0DTE calls. Every ramp is double or nothing, gem bumpers add a little,
// the bell cashes out, and a drain, a rug pull or the timer running out loses the lot. Points only.
function yoloStart() {
  if (G.mode !== 'play') return;
  const add = Math.max(5000, Math.floor(G.score * .2 / 1000) * 1000); G.score -= Math.min(G.score, add);
  const again = G.yolo > 0; G.yolo += add; G.yoloT = again ? Math.max(G.yoloT, 20) : 30;
  cap(again ? 'AVERAGING UP · ' + fmtK(G.yolo) : 'YOLO · ' + fmtK(add) + ' ON 0DTE CALLS', '🎰', '#ffcf3a', 1.05, 2);
  SFX.cash(); emojiPuff(218, 250, '💸', 3, 70); moodKick(-.5);
}
function yoloRoll(x, y) {
  if (!G.yolo) return;
  const odds = G.squeezeT > 0 ? .85 : .7;
  if (Math.random() < odds) {
    G.yolo *= 2; G.yoloT = Math.min(30, G.yoloT + 4); SFX.cash(); moodKick(.7); emojiPuff(x, y, '💵', 3, 90);
    burst(x, y, 14, ['#39ff88', '#ffcf3a', '#fff'], 110, -60, .7); cap('DOUBLED · ' + fmtK(G.yolo), '📈', '#39ff88', 1, 1.5);
  } else yoloLose('LIQUIDATED');
}
function yoloBump() { if (G.yolo) G.yolo = Math.round(G.yolo * 1.03); }
function yoloCash(st) {
  const v = G.yolo; G.yolo = 0; G.yoloT = 0; G.score += v; float(st.x + 40, st.y - 30, '+' + v.toLocaleString('en-US') + ' aura', '#ffcf3a');
  cap('CASHED OUT · ' + fmtK(v), '🤑', '#ffcf3a', 1.15, 2.2); SFX.win(); SFX.airhorn(); flash(.25); moodKick(1.6);
  emojiPuff(st.x + 20, st.y, '💵', 8, 120); burst(st.x + 20, st.y, 24, ['#39ff88', '#ffcf3a', '#fff'], 140, -80, .9);
}
function yoloLose(why) {
  if (!G.yolo) return;
  const v = G.yolo; G.yolo = 0; G.yoloT = 0; cap(why + ' · -' + fmtK(v), '💸', '#ff4d6a', 1.1, 2); SFX.lose(); shake(5); moodKick(-1.4);
  emojiPuff(SCREEN.x, SCREEN.y, '💸', 4, 90);
}
function fmtK(v) { return v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : String(v); }
// the money guru standup: skip a latte, buy a rental. Five rentals is the landlord arc
const GURU_LINES = ['skip the latte, buy a duplex', '110% mortgaged', 'passive income', 'my course is $997', 'rent is a subscription', 'I wake up at 4am', 'your 9-5 is a scam', 'tenants pay it off', 'the bank owns it but', 'avocado toast is why'];
function guruHit(st) {
  buy('LOST', st.x - 30, st.y);
  G.rentals = (G.rentals || 0) + 1; addScore(1500 * G.rentals, st.x - 30, st.y); SFX.cash(); vibrate(14);
  emojiPuff(st.x - 16, st.y, G.rentals % 2 ? '☕' : '🏠', 1, 60);
  float(st.x - 46, st.y - 18, G.rentals < 5 ? '+1 RENTAL (' + G.rentals + '/5)' : '+1 RENTAL', '#ffcf3a'); float(st.x - 46, st.y - 4, pick(GURU_LINES), '#e8e2d0');
  if (G.rentals === 1) cap('STOP BUYING LATTES', '☕🚫', '#e8e2d0', 1, 1.5);
  if (G.rentals >= 5) { G.rentals = 0; addScore(25000, st.x - 30, st.y - 30); cap('LANDLORD ARC UNLOCKED', '🏘️', '#ffcf3a', 1.1, 2); cap('NOW SELLING A COURSE', '🎓', '#e8e2d0', .9, 2); SFX.airhorn(); }
}
// the rolling sponsor tape: tickers, fake sponsor reads and guru tips (all made up)
const TAPE = [
  ['$RUG', 0], ['$WOOF', 5], ['$GSTK', 5], ['$COPE', 5], ['$BBB', 5], ['$GREED', 5], ['SPONSORED BY NerdVPN', 2, 'hide your trades from your family'], ['$LOST', 5], ['$LUNA', 5],
  ['GURU TIP', 3, 'skip one latte, buy 12 rental properties'], ['$EXIT', 5], ['$OFF', 5], ['SPONSORED BY HelloFrash', 2, 'ramen kits for bagholders'],
  ['SPONSORED BY BetterHelpless', 2, 'therapy for paper hands'], ['$NGMI -100%', -1],
  ['GURU TIP', 3, 'I was broke at 19. now I sell a course about it'], ['SPONSORED BY Raid: Shadow Loans', 2, 'download now, repay forever'],
  ['$LATTE -4.50', -1], ['SPONSORED BY AG-Zero', 2, 'one scoop of pure copium'], ['SPONSORED BY SquareSpaced', 2, 'a website for your coin in 5 minutes'],
  ['GURU TIP', 3, 'rent is a tenant-funded subscription'], ['$WAGMI +0.01%', 1], ['SPONSORED BY Skillshareholder', 2, 'learn day trading in 1 hour, lose it in 1 minute'],
  ['SPONSORED BY Lambo Academy', 2, 'only $997, lambo not included'], ['GURU TIP', 3, 'stop buying coffee. start buying apartment blocks'],
  ['SPONSORED BY Passive Income University', 2, 'tuition is passive, the income is not'],
];
let tapeW = 0, tapeOff = 0, tapeT = 0;
// the tape moves by time at a steady reading pace. Its offset is kept and wrapped, not worked out from the clock with
// % W: the prices change the tape's width every frame, and (time * speed) % W then jumped further the longer you played
const TAPE_SPEED = 16;
function drawTape() {
  const y = 388, x0 = XL, x1 = XLANE, sp = 9, f1 = `6.4px ${FONT}`;
  g.save(); g.beginPath(); g.rect(x0, y - 6, x1 - x0, 12); g.clip(); g.font = f1; g.textBaseline = 'middle'; g.textAlign = 'left';
  const parts = TAPE.map(([a, k, b]) => {
    if (k === 0) { const last = G.hist && G.hist.length ? G.hist[G.hist.length - 1].c : 1; return [['$RUG ' + G.price.toFixed(2) + (G.price >= last ? ' ▲' : ' ▼'), G.price >= last ? '#39ff88' : '#ff4d6a']]; }
    if (k === 5) { const t = stk(a.slice(1)), ch = t.p / t.open - 1; return [[a + ' ' + t.p.toFixed(2) + (ch >= 0 ? ' ▲' : ' ▼'), ch >= 0 ? '#39ff88' : '#ff4d6a']]; }
    if (k === 1 || k === -1) return [[a + (k > 0 ? ' ▲' : ' ▼'), k > 0 ? '#39ff88' : '#ff4d6a']];
    return [[a, k === 2 ? '#ffcf3a' : '#8fe3ff'], [' · ' + b, '#e8e2d0']];
  });
  if (G.yolo) parts.unshift([['YOLO POSITION ' + fmtK(G.yolo), '#ffcf3a'], [' · ring the bell to cash out', '#e8e2d0']]);
  const ws = parts.map(p => p.reduce((s, [t]) => s + g.measureText(t).width, 0) + sp * 2);
  const W = ws.reduce((a, b) => a + b, 0); tapeW = W;
  const dt = Math.min(.1, Math.max(0, G.time - tapeT)); tapeT = G.time;
  tapeOff += dt * TAPE_SPEED; if (tapeOff >= W) tapeOff -= W;
  let x = x0 - tapeOff;
  for (let rep = 0; rep < 3 && x < x1; rep++) parts.forEach((p, i) => {
    if (x < x1 && x + ws[i] > x0) { let xx = x; for (const [t, c] of p) { g.fillStyle = c; g.fillText(t, xx, y + .3); xx += g.measureText(t).width; } g.fillStyle = '#d9a23a'; g.fillText('◆', xx + sp * .55, y + .3); }
    x += ws[i];
  });
  g.restore();
}
// grandma's face: brows, mouth, tears and hearts follow her mood
function drawGranFace() {
  const m = clamp(G.mood || 0, -1, 1), X = GRAN.x, Y = GRAN.y;
  g.save(); g.lineCap = 'round'; g.strokeStyle = '#8c8a94'; g.lineWidth = .8;
  for (const s of [-1, 1]) {   // brows: worried tilts the inner ends up
    const xi = X + s * 2.6, xo = X + s * 6.6, by = Y - 7.4;
    const yi = by + (m < 0 ? m * 1.5 : -m * .5), yo = by + (m < 0 ? -m * .5 : -m * .3);
    g.beginPath(); g.moveTo(xi, yi); g.quadraticCurveTo((xi + xo) / 2, Math.min(yi, yo) - .7 - Math.max(0, m) * .5, xo, yo); g.stroke();
  }
  const my = Y + 5.2;
  if (m > .55) {   // big open smile
    g.fillStyle = '#6b1f2e'; g.beginPath(); g.moveTo(X - 3.3, my - .6); g.quadraticCurveTo(X, my + .2, X + 3.3, my - .6); g.quadraticCurveTo(X, my + 4.2 * m, X - 3.3, my - .6); g.fill();
    g.fillStyle = '#ff8fa3'; g.beginPath(); g.ellipse(X, my + 2.2 * m, 1.3, .7, 0, 0, 6.29); g.fill();
  } else {
    g.strokeStyle = '#6b1f2e'; g.lineWidth = .8; g.beginPath(); g.moveTo(X - 3, my - m * 1.2); g.quadraticCurveTo(X, my + m * 3, X + 3, my - m * 1.2); g.stroke();
    if (m < -.6) { g.lineWidth = .5; g.beginPath(); g.moveTo(X - 1, my + 1.3); g.lineTo(X + 1, my + 1.3); g.stroke(); }   // wobbly lip
  }
  if (m < -.35) {   // tears
    g.fillStyle = 'rgba(130,210,255,.9)';
    const n = m < -.75 ? 2 : 1;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = (G.time * .9 + i * .5 + (s > 0 ? .25 : 0)) % 1, tx = X + s * (6.6 + t * .8), ty = Y + .6 + t * 9;
      g.globalAlpha = 1 - t * .7; g.beginPath(); g.moveTo(tx, ty - 1.3); g.quadraticCurveTo(tx + .9, ty + .2, tx, ty + .8); g.quadraticCurveTo(tx - .9, ty + .2, tx, ty - 1.3); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (m > .6) {   // hearts drift up around her
    g.font = `5px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 3; i++) { const t = (G.time * .5 + i / 3) % 1; g.globalAlpha = Math.sin(t * Math.PI) * (m - .5) * 2; g.fillText('💖', X + [-15, 15, 0][i] + Math.sin(G.time * 2 + i) * 2, Y - 6 - t * 18); }
    g.globalAlpha = 1;
  }
  g.restore();
}
// the wheel of options (it replaces the fidget spinner): a hard hit sets it going, and when it settles the paddle under the
// pointer pays out. CALLS pumps the price, PUTS dumps it, YOLO doubles a running YOLO (or opens a small one)
const WHEEL = ['CALLS', 'PUTS', 'YOLO'];
function wheelArm() { if (G.mode === 'play' && !(G.wheelT > 0)) G.wheelT = 1.3; }
function wheelLand() {
  let k = 0, best = 9;
  for (let i = 0; i < 3; i++) { const d = Math.abs(Math.atan2(Math.sin(SPIN.a + i * 2.0944 + Math.PI / 2), Math.cos(SPIN.a + i * 2.0944 + Math.PI / 2))); if (d < best) { best = d; k = i; } }
  G.wheelHit = k; G.wheelGlow = .8; const x = SPIN.x, y = SPIN.y - 40;
  if (k === 0) { pump(1.12, x, y + 10); float(x, y, 'CALLS PRINTED', '#39ff88'); SFX.cash(); addScore(1500, x, y + 10); emojiPuff(x, y + 10, '📈', 1, 50); }
  else if (k === 1) { if (G.mode === 'play') setPrice(G.price * .88, x, y + 10); float(x, y, 'PUTS PRINTED', '#ff4d6a'); addScore(1500, x, y + 10); SFX.lose(); emojiPuff(x, y + 10, '📉', 1, 50); }
  else if (G.yolo) yoloRoll(x, y + 10);
  else { float(x, y, 'LOTTO TICKET', '#ffcf3a'); buy('EXIT', x, y + 30); addScore(5000, x, y + 10); SFX.cash(); emojiPuff(x, y + 10, '🎰', 1, 50); }
}
function drawWheel() {
  // the pointer above the wheel, and a glow on the paddle that just paid
  const px = SPIN.x, py = SPIN.y - SPIN.len - 9;
  g.fillStyle = '#ffcf3a'; g.strokeStyle = '#5a3a10'; g.lineWidth = .7; g.beginPath(); g.moveTo(px - 3.6, py - 3); g.lineTo(px + 3.6, py - 3); g.lineTo(px, py + 3.2); g.closePath(); g.fill(); g.stroke();
  if (G.wheelGlow > 0) {
    const a = SPIN.a + G.wheelHit * 2.0944, gx = SPIN.x + Math.cos(a) * 19, gy = SPIN.y + Math.sin(a) * 19;
    glow(gx, gy, 22, ['rgba(60,255,140,', 'rgba(255,70,100,', 'rgba(255,200,60,'][G.wheelHit] + (.7 * G.wheelGlow).toFixed(2) + ')');
  }
}
function stonksTick(dt) {
  if (!G.ph) stonksReset();   // the title screen runs the tick before the first game starts
  stocksTick(dt);
  if (G.wheelT > 0) { G.wheelT -= dt; if (G.wheelT <= 0) wheelLand(); }
  if (G.wheelGlow > 0) G.wheelGlow -= dt;
  if (G.lockT > 0) G.lockT -= dt;
  if (G.buyOffT > 0) { G.buyOffT -= dt; if (G.buyOffT <= 0) float(110, 470, 'buying is back (kinda)', '#39ff88'); }
  if (G.squeezeT > 0) {
    G.squeezeT -= dt;
    if (G.hoodT > 0) { G.hoodT -= dt; if (G.hoodT <= 0) hoodStrikes(); }
    if (G.mode === 'play' && G.buyOffT <= 0) setPrice(G.price * (1 + dt * .06));
    if (G.squeezeT <= 0) { addScore(Math.round(G.price * 400), STORE.x, STORE.y); cap('SHORTS COVERED', '🩳', '#39ff88', 1, 1.8); SFX.win(); }
  }
  if (G.yolo && G.mode === 'play') { G.yoloT -= dt; if (G.yoloT <= 0) yoloLose('OPTIONS EXPIRED WORTHLESS'); }
  // grandma's mood follows the last three seconds of price action, plus any big moment
  G.phT += dt; if (G.phT > .25) { G.phT = 0; G.ph.push(G.price); if (G.ph.length > 12) G.ph.shift(); }
  const trend = G.ph.length ? Math.log(G.price / G.ph[0]) : 0, base = G.inhDone ? .55 : G.inh <= 0 ? -.55 : 0;
  G.moodK *= Math.exp(-dt * .5); const want = clamp(base + clamp(trend * 1.8, -.9, .9) + G.moodK, -1, 1);
  G.mood += (want - G.mood) * Math.min(1, dt * 3);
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
  if (G.yolo) {
    g.textAlign = 'left'; g.fillStyle = 'rgba(14,16,22,.7)'; g.fillRect(L0 + 3, T0 + S.h - 12, 86, 10);
    g.fillStyle = G.yoloT < 6 && Math.sin(G.time * 14) > 0 ? '#ff4d6a' : '#ffcf3a'; g.fillText('🎰 YOLO ' + fmtK(G.yolo) + ' · ' + Math.ceil(G.yoloT) + 's', L0 + 5, T0 + S.h - 7);
  }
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
  drawGranFace();
  // the plate under her portrait: what's left, or how it went
  g.font = `8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = G.inhDone ? '#39ff88' : G.inh > 0 ? '#ffcf3a' : '#d9b8ff';
  g.fillText(G.inhDone ? 'SHE IS PROUD' : G.inh > 0 ? '$' + Math.round(G.inhShow).toLocaleString('en-US') : 'SORRY GRANDMA', GRAN.x, GRAN.y + 45.5);
  if (G.inhDone) glow(GRAN.x, GRAN.y, 30, 'rgba(255,200,80,.12)'); else if (G.inh <= 0) glow(GRAN.x, GRAN.y, 30, 'rgba(120,140,255,.12)');
  drawTape();
}
// the trading app's smug mascot sits on the dead BUY sling while buying is off
function drawHood() {
  const s = SLING[0], cx = (s.A[0] + s.B[0] + s.C[0]) / 3, cy = (s.A[1] + s.B[1] + s.C[1]) / 3;
  g.fillStyle = 'rgba(20,22,30,.6)'; g.beginPath(); g.moveTo(...s.A); g.lineTo(...s.B); g.lineTo(...s.C); g.closePath(); g.fill();
  const bob = Math.sin(G.time * 5) * 1.5; sprS('hood', cx + 4, cy - 2 + bob, 0, 1, 1, .8); spr('hood', cx + 4, cy - 2 + bob);
}
