// Pulls the table geometry out of index.html so Blender renders the art in exactly the right places.
// Usage: node tools/export-geom.js [index.html] [out.json]
const fs = require('fs');
const src = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
const a = src.indexOf('/* ================= table geometry'), b = src.indexOf('/* ================= game state');
if (a < 0 || b < 0) throw new Error('geometry markers not found');
const body = src.slice(a, b);
global.window = global; (0, eval)(fs.readFileSync(require('path').join(__dirname, '..', 'core', 'kit.js'), 'utf8'));   // the shared flipper kit (BB.STANDARD) the lower playfield is built from
const names = ['segs', 'PF', 'ARC', 'SLING', 'BUMPERS', 'MW', 'SPIN', 'TOILET', 'LANE_X', 'LANE_Y', 'NPCS', 'STANDS', 'FLIP',
  'X_MIN', 'X_MAX', 'Y_MIN', 'Y_MAX', 'XL', 'XLANE', 'XR', 'GEOX'];
const vals = new Function(body + `\nreturn {${names.map(n => `${n}: typeof ${n} === 'undefined' ? undefined : ${n}`).join(',')}};`)();
const out = {
  segs: vals.segs.map(s => ({ ax: s.ax, ay: s.ay, bx: s.bx, by: s.by, t: s.t, kind: s.kind, draw: s.draw })),
  PF: vals.PF, ARC: vals.ARC, SLING: vals.SLING.map(s => ({ A: s.A, B: s.B, C: s.C })),
  BUMPERS: vals.BUMPERS.map(b => ({ x: b.x, y: b.y, r: b.r })), MW: vals.MW, SPIN: { x: vals.SPIN.x, y: vals.SPIN.y, len: vals.SPIN.len, hub: vals.SPIN.hub }, TOILET: vals.TOILET,
  LANE_X: vals.LANE_X, LANE_Y: vals.LANE_Y, NPCS: vals.NPCS.map(n => n.y), STANDS: vals.STANDS.map(s => ({ x: s.x, y: s.y, k: s.k })),
  FLIP: vals.FLIP.map(f => ({ px: f.px, py: f.py })),
  X_MIN: vals.X_MIN, X_MAX: vals.X_MAX, Y_MIN: vals.Y_MIN, Y_MAX: vals.Y_MAX, XL: vals.XL, XLANE: vals.XLANE, XR: vals.XR,
  ...(vals.GEOX || {}),
};
fs.writeFileSync(process.argv[3] || 'art/geom.json', JSON.stringify(out));
console.log(out.segs.length, 'segments written');
