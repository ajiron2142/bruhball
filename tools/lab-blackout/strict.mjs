// A stand-in screen and speaker, at least as strict as a real browser's. A real one throws on a missing number,
// a negative radius or an empty picture, and one throw freezes the game. This one also throws where a browser would quietly draw nothing.
const fail = why => { throw new Error('a browser would choke on ' + why); };
const nums = (what, a, from = 0) => { for (let i = from; i < a.length; i++) if (typeof a[i] !== 'number' || !Number.isFinite(a[i])) fail(`${what}(${a.map(String).join(', ')})`); };
const color = (what, v) => { if (typeof v !== 'string' || !v || /NaN|undefined|null|Infinity/.test(v)) fail(`${what} = ${v}`); };
const gradient = () => ({ gradient: true, addColorStop(at, col) { nums('addColorStop', [at]); if (at < 0 || at > 1) fail('a color stop at ' + at); color('addColorStop', col); } });

const COUNT = { moveTo: 2, lineTo: 2, quadraticCurveTo: 4, bezierCurveTo: 6, arc: 5, ellipse: 7, rect: 4, fillRect: 4, translate: 2, scale: 2, rotate: 1, setTransform: 6 };
export function pen() {
  const c = { depth: 0, calls: 0 }, held = {};
  for (const [k, n] of Object.entries(COUNT)) c[k] = (...a) => { c.calls++; if (a.length < n) fail(`${k} with ${a.length} numbers`); nums(k, a.slice(0, n)); if (k === 'arc' && a[2] < 0 || k === 'ellipse' && (a[2] < 0 || a[3] < 0)) fail(`${k} with a negative radius`); };
  for (const k of ['beginPath', 'closePath', 'fill', 'stroke', 'clip']) c[k] = () => { c.calls++; };
  c.save = () => { c.depth++; }; c.restore = () => { if (--c.depth < 0) fail('a restore without a save'); };
  c.roundRect = (...a) => { nums('roundRect', a.flat()); if (a.length < 5 || a.slice(4).flat().some(r => r < 0)) fail(`roundRect(${a})`); };
  c.createLinearGradient = (...a) => { nums('createLinearGradient', a); if (a.length !== 4) fail('createLinearGradient'); return gradient(); };
  c.createRadialGradient = (...a) => { nums('createRadialGradient', a); if (a.length !== 6 || a[2] < 0 || a[5] < 0) fail(`createRadialGradient(${a})`); return gradient(); };
  c.drawImage = (pic, ...a) => { if (!pic?.getContext) fail('drawing a picture that is not there'); if (!(pic.width >= 1 && pic.height >= 1)) fail('an empty picture'); nums('drawImage', a); if (![2, 4, 8].includes(a.length)) fail('drawImage'); };
  c.fillText = (s, ...a) => { if (typeof s !== 'string' && typeof s !== 'number' || /NaN|undefined/.test(s)) fail(`the text "${s}"`); nums('fillText', a); };
  c.measureText = s => ({ width: String(s).length * 12 });
  const set = (k, ok) => Object.defineProperty(c, k, { get: () => held[k], set: v => { ok(v); held[k] = v; } });
  for (const k of ['fillStyle', 'strokeStyle']) set(k, v => v?.gradient || color(k, v));
  set('globalAlpha', v => { nums('globalAlpha', [v]); if (v < 0 || v > 1) fail('globalAlpha = ' + v); }); set('lineWidth', v => { nums('lineWidth', [v]); if (v <= 0) fail('lineWidth = ' + v); });
  for (const k of ['font', 'textAlign', 'textBaseline', 'lineCap', 'lineJoin']) set(k, v => color(k, v));
  return Object.seal(c);                                      // a name no browser knows throws too
}

const knob = what => { const k = { set: [] }, to = (...a) => { nums(what, a); k.set.push(a[0]); }; return Object.assign(k, { setValueAtTime: to, linearRampToValueAtTime: to, exponentialRampToValueAtTime(...a) { if (a[0] === 0) fail(what + ' fading to 0'); to(...a); }, setTargetAtTime(...a) { if (a.length !== 3 || a[2] <= 0) fail(what); to(...a); } }); };
const node = more => ({ connect(to) { return this.to = to ?? fail('a sound going nowhere'); }, ...more });
export class AudioContext {                                   // silent until a finger has come up, as on a phone
  static touched = false; static last = null; loops = []; notes = [];
  state = 'suspended'; currentTime = 1; sampleRate = 48000; destination = node({}); constructor() { AudioContext.last = this; }
  resume() { if (AudioContext.touched) this.state = 'running'; } suspend() { this.state = 'suspended'; }
  createOscillator() { const { notes } = this, o = node({ frequency: knob('pitch'), start(t) { nums('start', [t]); this.began = t; }, stop(t) { nums('stop', [t]); this.long = t - this.began; notes.push(this); if (notes.length > 40) notes.shift(); } }); return o; }
  createBuffer(...a) { nums('createBuffer', a); const d = new Float32Array(a[1]); if (a[2] < 8000 || a[2] > 96000) fail('sample rate ' + a[2]); return { rate: a[2], getChannelData: () => d, copyToChannel(x, c) { if (!(x instanceof Float32Array) || c !== 0) fail('copyToChannel'); for (const v of x) if (!Number.isFinite(v)) fail('a broken sound'); d.set(x); } }; }
  createBufferSource() { const { loops } = this; return node({ buffer: null, loop: false, start(t) { nums('start', [t]); if (!this.buffer) fail('an empty sound'); this.on = true; loops.push(this); }, stop() { this.on = false; } }); }
  createBiquadFilter() { return node({ type: 'lowpass', frequency: knob('filter'), Q: knob('Q') }); }
  createGain() { return node({ gain: knob('loudness') }); }
  music() {                                                   // what the loops are sending to the speaker right now, or null
    if (this.state !== 'running') return null; const on = this.loops.filter(n => n.on && n.loop).map(n => { let at = n.to, level = 1; while (at?.gain) { level *= at.gain.set.at(-1) ?? 1; at = at.to; } return at === this.destination && level > 0 ? { d: n.buffer.getChannelData(0).map(x => x * level), rate: n.buffer.rate } : null; }).filter(Boolean);
    if (on.length > 1) fail('the music playing twice'); return on[0] ?? null;
  }
}
