# gasgame.py: renders the gas station table's art. It reuses every helper in bbgame.py (materials, shapes, ramps,
# atlas packing) and swaps in a midnight gas station floor, props and moving parts.
# Run: EGL_PLATFORM=surfaceless blender -b -P tools/gasgame.py -- <table|ramps|atlas> gas/art/geom.json out.png [px_per_unit]
import os, sys, math
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'bbgame.py')).read()
exec(compile(_src[:_src.index('\nlights()\nif WHAT')], 'bbgame.py', 'exec'))

# ---------------- gas station palette ----------------
PAL.update({
 'steelrail': ('#c3c8d4', .22, .95, 0, 0), 'redpipe': ('#e2231a', .3, 0, 1, .05), 'insert': ('#4a161c', .1, 0, 1, .05), 'inserttxt': ('#1a0608', .3, 0, .5, 0),
 'neonred': ('#ff2e4a', .3, 0, 0, 3.2), 'neonyel': ('#ffd21a', .3, 0, 0, 2.6), 'neoncy': ('#3de8ff', .3, 0, 0, 2.6), 'board': ('#121019', .4, 0, .6, 0),
 'ledw': ('#fff6d8', .3, 0, 0, 1.6), 'ledy': ('#ffc61a', .3, 0, 0, 1.8), 'signred': ('#d81e24', .35, 0, .8, 0),
 'cupbase': ('#1c2a48', .35, 0, .8, 0), 'cupwhite': ('#f4f7fb', .25, 0, 1, .05), 'slushB': ('#0f6dff', .18, 0, 1, .45), 'slushR': ('#ff1646', .18, 0, 1, .45),
 'slushBhot': ('#7fe0ff', .15, 0, 1, 2.2), 'slushRhot': ('#ff7fa0', .15, 0, 1, 2.2), 'strawW': ('#ffffff', .3, 0, .8, 0), 'strawR': ('#e8202a', .3, 0, .8, 0),
 'signyel': ('#ffc400', .22, 0, 1, .05), 'signyelhot': ('#ffd21a', .2, 0, 1, .7), 'rubberblk': ('#1c1b20', .5, 0, .2, 0),
 'ticket': ('#f4efe0', .4, 0, .6, 0), 'scratch': ('#c9ccd6', .25, .9, 0, 0), 'keytag': ('#ff7a1a', .3, 0, 1, .05),
 'icetile': ('#9fe6ff', .15, 0, 1, .15), 'icetilehot': ('#a8f0ff', .12, 0, 1, .8), 'lens': ('#0a0a12', .05, 0, 1, 0),
 'frameP': ('#ff3da8', .25, 0, 1, .1), 'frameL': ('#9cff2e', .25, 0, 1, .1), 'frameC': ('#26d6ff', .25, 0, 1, .1), 'rackhub': ('#1b1b22', .35, .3, .6, 0),
 'grill': ('#b9bec9', .3, .9, 0, 0), 'roller': ('#e6e9f0', .15, 1, 0, 0), 'heat': ('#ff4a1a', .3, 0, 0, 1.2), 'paper': ('#fbf8ef', .7, 0, 0, .05),
 'pumpred': ('#d81e24', .3, 0, 1, 0), 'pumpwhite': ('#f2f2f4', .3, 0, 1, 0), 'hose': ('#1a1a20', .5, 0, .3, 0), 'screenG': ('#53ff7a', .2, 0, 1, 1.2),
 'bubble': ('#dff6ff', .05, 0, 1, .3), 'plunger': ('#e2231a', .25, 0, 1, .1),
})

def steel_mat():
    """Polished steel ball, faked for a top-down camera: bright centre, a light band, dark rim, a sharp highlight up and to the left."""
    m = bpy.data.materials.new('steelball'); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; L = nt.links; b = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry'); sx = n.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sx.inputs[0])
    nz = sx.outputs[2]
    ramp = n.new('ShaderNodeValToRGB'); r = ramp.color_ramp
    stops = [(0, '#07080c'), (.14, '#1c2029'), (.27, '#d8dee8'), (.36, '#59606e'), (.55, '#2a2f3a'), (.82, '#4b5262'), (1, '#7d8596')]
    r.elements[0].position, r.elements[0].color = stops[0][0], rgba(stops[0][1]); r.elements[1].position, r.elements[1].color = stops[-1][0], rgba(stops[-1][1])
    for p, c in stops[1:-1]: e = r.elements.new(p); e.color = rgba(c)
    L.new(nz, ramp.inputs[0])
    # a hot spot where the normal faces the key light (upper left of the screen)
    dp = n.new('ShaderNodeVectorMath'); dp.operation = 'DOT_PRODUCT'; L.new(geo.outputs['Normal'], dp.inputs[0]); dp.inputs[1].default_value = (-.42, .42, .8)
    spot = mth(n, L, 'POWER', mth(n, L, 'MAXIMUM', dp.outputs['Value'], 0), 60)
    col = mix(n, L, spot, ramp.outputs[0], '#ffffff')
    L.new(col, b.inputs['Base Color']); L.new(col, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .45
    b.inputs['Roughness'].default_value = .25; b.inputs['Metallic'].default_value = 0; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02
    return m

# ---------------- the floor: store tiles up top, the forecourt at night below ----------------
SPLIT = 384
def floor_gas(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1)
    tc = n.new('ShaderNodeTexCoord')
    def noise(scale, detail=4):
        k = n.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = scale; k.inputs['Detail'].default_value = detail; L.new(tc.outputs['Object'], k.inputs['Vector']); return k.outputs['Fac']
    # store floor: big checker tiles with grout and a bit of grime
    tx = mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', X, 20)); ty = mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', wy, 20))
    chk = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'ADD', tx, ty), 2)), .25)
    tile = mix(n, L, chk, '#d3cdb9', '#a9b8c6')
    gx = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', X, 20)), .04); gy = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', wy, 20)), .04)
    tile = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', gx, gy), .45), tile, '#4a4a55')
    tile = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', mth(n, L, 'SUBTRACT', noise(.05), .55), 0), 1.2), tile, '#6b5f48')
    # forecourt: asphalt grain, a pool of canopy light, painted parking lines, oil stains
    asp = mix(n, L, noise(1.4, 6), '#22252f', '#3b4050')
    dx = mth(n, L, 'SUBTRACT', X, 218); dy = mth(n, L, 'SUBTRACT', wy, 520)
    dist = mth(n, L, 'SQRT', mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', dx, dx), mth(n, L, 'MULTIPLY', dy, dy)))
    pool = mth(n, L, 'MAXIMUM', mth(n, L, 'SUBTRACT', 1, mth(n, L, 'DIVIDE', dist, 250)), 0)
    asp = mix(n, L, mth(n, L, 'MULTIPLY', pool, .6), asp, '#6d7386')
    oil = mth(n, L, 'GREATER_THAN', noise(.045, 2), .64); asp = mix(n, L, mth(n, L, 'MULTIPLY', oil, .55), asp, '#0d0e14')
    st = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'ADD', X, mth(n, L, 'MULTIPLY', wy, .45)), 62)), .065)
    band = mth(n, L, 'MULTIPLY', mth(n, L, 'GREATER_THAN', wy, 420), mth(n, L, 'LESS_THAN', wy, 640))
    asp = mix(n, L, mth(n, L, 'MULTIPLY', st, mth(n, L, 'MULTIPLY', band, .7)), asp, '#f2c218')
    low = mth(n, L, 'GREATER_THAN', wy, SPLIT); col = mix(n, L, low, tile, asp)
    # the curb between the store and the lot
    curb = mth(n, L, 'MULTIPLY', mth(n, L, 'GREATER_THAN', wy, SPLIT - 7), mth(n, L, 'LESS_THAN', wy, SPLIT + 1))
    cst = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', X, 24)), .5)
    col = mix(n, L, curb, col, mix(n, L, cst, '#f2c218', '#1a1a20'))
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .4; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
def cabinet_gas(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]
    st = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', X, Y), 26)), .2)
    L.new(mix(n, L, mth(n, L, 'MULTIPLY', st, .7), '#0e1430', '#c4161c'), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .35; b.inputs['Coat Weight'].default_value = .8

def neon(s, x, y, size, mat, rot=0, board=None, italic=False):
    o = []
    if board: o.append(rbox(x, y, .05, board[0], board[1], .4, 'board', .2))
    o += text(s, x, y, .5, size, mat, rot=rot, italic=italic, depth=.3)
    return o
def bubbles(cx, cy, n, R0, seed=3):
    import random; rr = random.Random(seed)
    for _ in range(n):
        x, y, r = cx + rr.uniform(-R0, R0), cy + rr.uniform(-R0*2.4, R0*2.4), rr.uniform(1.6, 4.2)
        sphere(x, y, .2, r, 'bubble', (1, 1, .25), 20)
def fuel_pump():
    o = [rbox(0, 0, 0, 22, 34, 8, 'pumpred', 2), rbox(0, -9, 8, 16, 9, .6, 'board', .3), rbox(0, -9, 8.6, 13, 6, .3, 'screenG', .2)]
    o += [rbox(0, 5, 8, 16, 3, .6, 'pumpwhite', .3), rbox(0, 10, 8, 16, 3, .6, 'pumpwhite', .3)]
    o += text('GAS', 0, 1, 8.2, 5, 'pumpwhite', depth=.2)
    o.append(tube([(11, -2, 5), (19, 4, 3), (21, 16, 2), (14, 24, 2), (6, 26, 3)], 1.4, 'hose'))
    o.append(rbox(4, 27, 2, 8, 4, 3, 'chrome', 1))
    return o

def build_table_gas():
    g = GEOM; X0, X1, Y0, Y1 = g['X_MIN'], g['X_MAX'], g['Y_MIN'], g['Y_MAX']
    rbox((X0 + X1)/2, (Y0 + Y1)/2, -4, X1 - X0 + 40, Y1 - Y0 + 40, 3, node_mat('cab', cabinet_gas), 0)
    me = bpy.data.meshes.new('floor'); bm = bmesh.new(); vs = [bm.verts.new(V(x, y, 0)) for x, y in g['PF']]
    f = bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.to_mesh(me); bm.free(); link(bpy.data.objects.new('floor', me), node_mat('floor', floor_gas))
    # plunger lane: a pump island
    rbox((g['XLANE'] + g['XR'])/2, 420, .02, g['XR'] - g['XLANE'] - 2, 560, .1, 'board', 0)
    text('PUMP 4', 436, 445, .12, 12, 'ledy', rot=-math.pi/2, depth=.2, outline='ink')
    # rails: steel with red piping
    sl = set()
    for s in g['SLING']:
        for a, b in ((s['A'], s['B']), (s['B'], s['C']), (s['C'], s['A'])): sl.add((tuple(a), tuple(b))); sl.add((tuple(b), tuple(a)))
    walls = [s for s in g['segs'] if s['draw'] and s['kind'] == 'wall' and ((s['ax'], s['ay']), (s['bx'], s['by'])) not in sl]
    chains = []
    for s in walls:
        a, b = (s['ax'], s['ay']), (s['bx'], s['by'])
        if chains and chains[-1][-1] == a: chains[-1].append(b)
        else: chains.append([a, b])
    for c in chains:
        th = next(s['t'] for s in walls if (s['ax'], s['ay']) == c[0]); r = th + 1.4
        tube([(x, y, r*.8) for x, y in c], r, 'steelrail')
        tube([(x, y, r*1.55) for x, y in c], r*.32, 'redpipe')
        for p in (c[0], c[-1]): sphere(p[0], p[1], r*.8, r*1.05, 'chrome')
    for s in g['segs']:
        if s['kind'] == 'post':
            tube([(s['ax'], s['ay'], 3.4), (s['bx'], s['by'], 3.4)], 3.2, 'chrome')
            for yy in (s['ay'], s['by']): tube(ellipse_pts(s['ax'], yy, 4.2, 4.2, 3.2, 32), 1.3, 'rubberblk', cyclic=True)
    for i, ch in enumerate('PUMP'):
        x = g['LANE_X'][i]; disc(x, g['LANE_Y'], 0, 11, .5, 'insert', .3); text(ch, x, g['LANE_Y'] + .5, .45, 15, 'inserttxt', depth=.2)
    # aprons: curb-striped thumb rests with name plates
    AL = [(X0, 560), (g['XL'], 560), (158, 634), (166, 646), (166, Y1 + 5), (X0, Y1 + 5)]
    AR = [(g['XLANE'], 560), (278, 634), (270, 646), (270, Y1 + 5), (X1 + 5, Y1 + 5), (X1 + 5, 560)]
    hz = node_mat('hazard', hazard)
    for A in (AL, AR): prism(A, 0, 9, hz, 2.2, 4)
    for x0 in (30, 298):
        rbox(x0 + 54, 645, 9, 112, 34, 3, 'redpipe', 1.2); rbox(x0 + 54, 645, 11, 106, 28, 2.4, 'board', 1)
    text('BRUHBALL', 84, 645, 13.4, 17, 'neonyel', depth=.6, outline='ink', ol=.1)
    text('gas station edition', 352, 645, 13.4, 10.5, 'neonred', italic=True, depth=.4)
    # hot dog grill against the orbit wall: steel tray, rollers, a few hot dogs, a heat strip
    mw = g['MW']; bx0, bx1, by0, by1 = mw['bx0'], mw['bx1'], mw['by0'], mw['by1']; cx = (bx0 + bx1)/2
    rbox(cx, (by0 + by1)/2, 0, bx1 - bx0, by1 - by0, 9, 'grill', 1.5)
    rbox(cx, (by0 + by1)/2, 8.6, bx1 - bx0 - 4, by1 - by0 - 5, .6, 'board', .3)
    for i in range(5):
        y = by0 + 5 + i*5.6; tube([(bx0 + 3, y, 9.6), (bx1 - 3, y, 9.6)], 1.7, 'roller', res=6)
    for i, (x0, y) in enumerate([(bx0 + 4, by0 + 7.8), (bx0 + 7, by0 + 13.4), (bx0 + 3.5, by0 + 24.6)]):
        tube([(x0, y, 11.4), (x0 + 14, y, 11.4)], 2.2, 'sausage', res=6)
    rbox(cx, by0 + 1.2, 9.4, bx1 - bx0 - 2, 1.4, 1, 'heat', .3)
    text('HOT DOG', cx, by0 - 6, .1, 6, 'neonyel', depth=.2, outline='ink', ol=.14)
    disc(mw['x'], mw['y'], -.5, 8.6, .6, 'hole', .2); tube(ellipse_pts(mw['x'], mw['y'], 9.2, 9.2, .8, 48), 1.3, 'chrome', cyclic=True)
    # the toilet drain, out of order
    tx, ty = g['TOILET']['x'], g['TOILET']['y']
    disc(tx, ty + 2, -.6, 45, 2, 'porcelain', .8, 72, 1, 19/45)
    disc(tx, ty + 2, 1.3, 36.5, .5, 'water', .2, 72, 1, 13/36.5)
    tube(ellipse_pts(tx, ty + 2, 44, 19, 2.6), 3, 'porcelain', cyclic=True)
    tube(ellipse_pts(tx, ty + 2, 39.5, 15.5, 5.2), 2.6, 'grey', cyclic=True)
    rbox(tx, ty + 29, 0, 52, 22, 16, 'porcelain', 2.5); rbox(tx, ty + 29, 15.4, 54, 24, 2, 'grey', .8)
    rbox(tx, ty + 27, 17.4, 34, 11, .3, 'paper', .2); text('OUT OF ORDER', tx, ty + 27, 17.7, 4.8, 'signred', depth=.15)
    # car wash: the left orbit lane
    o = g['ORBIT']; lx = (g['XL'] + o['x'])/2
    text('CAR WASH', lx, 300, .1, 11, 'neoncy', rot=-math.pi/2, depth=.25, outline='ink', ol=.12)
    bubbles(lx, 220, 9, 9, 3); bubbles(lx, 372, 5, 9, 7)
    prism([(lx + x*1.1, 410 + y*1.1) for x, y in ARROW], 0, .5, 'insert', .2)
    # signs and printed art
    neon('OPEN 24/7', 218, 440, 22, 'neonred', -.05, (148, 34))
    text('NO LOITERING', 218, 604, .1, 12, 'ledy', depth=.3, outline='ink', ol=.11)
    prism([(211, 615), (225, 615), (218, 625)], .1, .5, 'ledy', .3)
    text('pay inside', 218, 552, .1, 11, 'white', rot=.04, italic=True, depth=.25, outline='ink', ol=.13)
    # gas price sign
    sx0, sy0 = 330, 410
    rbox(sx0, sy0, .05, 74, 56, .5, 'board', .4); rbox(sx0, sy0 - 21, .5, 70, 11, .3, 'signred', .3)
    text('GAS', sx0, sy0 - 21, .8, 8, 'pumpwhite', depth=.2)
    for i, (k, v) in enumerate([('REG', '9.99'), ('VIBES', '69.69'), ('AURA', 'FREE')]):
        text(k, sx0 - 20, sy0 - 5 + i*11.5, .55, 6.4, 'ledw', depth=.15); text(v, sx0 + 15, sy0 - 5 + i*11.5, .55, 7.6, 'ledy', depth=.15)
    neon('HOT DOGS', 104, 452, 13, 'neonyel', .08, None, True); neon('2 FOR $3', 106, 469, 9, 'neonred', .08)
    text('ask for key', 104, 398, .1, 8, 'white', rot=-.06, italic=True, depth=.2, outline='ink', ol=.14)
    text('SCRATCH', 397, 252, .1, 7.4, 'ledw', depth=.2, outline='ink', ol=.14)
    grp(fuel_pump(), 218, 492, -.08, 1.15, .45)
    # ramp mouths: chrome lip, arrow insert and the shot's name
    for R in g.get('RAMPS', []):
        cx = (R['mx0'] + R['mx1'])/2; rbox(cx, R['my'], 0, R['mx1'] - R['mx0'] - 2, 3, 1.2, 'chrome', .5)
        prism([(cx + x, R['my'] + 44 + y) for x, y in ARROW], 0, .5, 'insert', .2)
        text(R['name'], cx, R['my'] + 62, .1, 7.6, 'white', depth=.2, outline='ink', ol=.14)
    for q in g.get('INLANES', []): prism(star_pts(q['x'], q['y'], 6.5, 2.8), 0, .5, 'insert', .2)
    tube(ellipse_pts(g['SPIN']['x'], g['SPIN']['y'], 41, 41, .2), .7, 'ledy', cyclic=True)

# ---------------- moving parts ----------------
DROP = {'bumper', 'bumperHot', 'spinner', 'sling0', 'sling1', 'sling0Hot', 'sling1Hot', 'npc', 'standW', 'standL', 'ballPearl'}
SPR[:] = [s for s in SPR if s[0] not in DROP and not s[0].startswith('lane') and not s[0].startswith('sus')]
def slushie(hot):
    """A frozen slush cup seen from above: dark base skirt, white cup rim, red and blue slush, a clear dome lid and a striped straw."""
    o = [disc(0, 0, 0, 16.6, 3.2, 'cupbase', 1, 64)]
    bpy.ops.mesh.primitive_torus_add(major_radius=13.8, minor_radius=2.2, major_segments=64, minor_segments=16, location=(0, 0, 7.6))
    t = bpy.context.active_object; t.data.materials.append(M('cupwhite')); smooth(t); o.append(t)
    o.append(disc(0, 0, 3, 13.6, 4, 'cupwhite', 1, 64))
    # blue slush with a red swirl on top, under a thin clear dome lid
    o.append(sphere(0, 0, 6.8, 12.2, 'slushBhot' if hot else 'slushB', (1, 1, .32), 40))
    for k in range(7):
        a = -2.2 + k*.62; rr = 8.6 - k*.9
        o.append(sphere(math.cos(a)*rr*.8, math.sin(a)*rr*.8, 9.4 + k*.15, 3.6 - k*.22, 'slushRhot' if hot else 'slushR', (1, 1, .45), 20))
    lid = plastic('lid%d' % hot, '#eef8ff'); lb = lid.node_tree.nodes['Principled BSDF']; lb.inputs['Alpha'].default_value = .16; lb.inputs['Emission Strength'].default_value = 0
    sp = sphere(0, 0, 8.4, 12.8, 'cupwhite', (1, 1, .46), 48); sp.data.materials[0] = lid; o.append(sp)
    pts = [(.5 + 1.9*i, -.5 - 2.0*i, 9.5 + 2.1*i) for i in range(10)]
    for i in range(9): o.append(tube([pts[i], pts[i+1]], 1.5, 'strawR' if i % 2 else 'strawW', res=6))
    return o
@sprite('bumper', 50, 50, 25, 25)
def g_bumper(): return slushie(False)
@sprite('bumperHot', 50, 50, 25, 25)
def g_bumperhot(): return slushie(True)
@sprite('spinner', 84, 84, 42, 42)
def g_spinner():
    o = []
    for k, fr in enumerate(['frameP', 'frameL', 'frameC']):
        a = k*2*math.pi/3; ux, uy = math.cos(a), math.sin(a); px, py = -uy, ux
        o.append(tube([(ux*6, uy*6, 3), (ux*24, uy*24, 3)], 3.6, 'chrome'))
        ex, ey = ux*28, uy*28
        for sd in (-1, 1):
            lx, ly = ex + px*sd*5.2, ey + py*sd*5.2
            o.append(prism([(lx + math.cos(t)*4.4*ux - math.sin(t)*3.4*px, ly + math.cos(t)*4.4*uy - math.sin(t)*3.4*py) for t in [i*2*math.pi/32 for i in range(32)]], 3.4, 1.6, 'lens', .5))
            o.append(tube([(lx + math.cos(t)*5*ux - math.sin(t)*4*px, ly + math.cos(t)*5*uy - math.sin(t)*4*py, 4.6) for t in [i*2*math.pi/32 for i in range(32)]], .9, fr, cyclic=True))
        o.append(tube([(ex + px*1.4, ey + py*1.4, 4.8), (ex - px*1.4, ey - py*1.4, 4.8)], .9, fr))
    o.append(disc(0, 0, 0, 10, 7, 'rackhub', 2, 48)); o.append(disc(0, 0, 6.6, 3.4, 1.4, 'chrome', .5, 32))
    return o
for _i in range(2):
    for _hot in (False, True):
        def _mkg(i=_i, hot=_hot):
            s = GEOM['SLING'][i]; pts = [s['A'], s['B'], s['C']]; x0 = min(p[0] for p in pts) - 7; y0 = min(p[1] for p in pts) - 7
            w = max(p[0] for p in pts) + 7 - x0; h = max(p[1] for p in pts) + 7 - y0
            def build():
                cx = sum(p[0] for p in pts)/3; cy = sum(p[1] for p in pts)/3
                inset = [(cx + (x - cx)*.93, cy + (y - cy)*.93) for x, y in pts]
                o = [prism(inset, 0, 8, 'signyelhot' if hot else 'signyel', 3, 5)]
                A, C = s['A'], s['C']; o.append(tube([(C[0], C[1], 4), (A[0], A[1], 4)], 2.6, 'rubberblk'))
                for P in (A, s['B'], C): o.append(disc(P[0], P[1], 0, 3.4, 9, 'chrome', .8, 24))
                rot = 1.05 if i == 0 else -1.05; ox, oy = math.cos(rot)*0, math.sin(rot)*0
                o += text('WET', cx - math.sin(rot)*-5.6, cy + math.cos(rot)*-5.6, 8, 10.5, 'ink', rot=rot, depth=.5)
                o += text('FLOOR', cx - math.sin(rot)*5.6, cy + math.cos(rot)*5.6, 8, 10.5, 'ink', rot=rot, depth=.5)
                return o
            SPR.append(('sling%d%s' % (i, 'Hot' if hot else ''), w, h, -x0, -y0, build))
        _mkg()
@sprite('npc', 16, 28, 8, 14)
def g_ticket():
    return [rbox(0, 0, 0, 7, 22, 7, 'ticket', 1.4), rbox(0, 2, 6.8, 4.6, 12, .5, 'scratch', .3), disc(0, -7, 6.8, 1.7, .5, 'gold', .2, 20)]
@sprite('standKEY', 18, 32, 9, 14)
def g_key():
    o = [rbox(0, 0, 0, 7, 20, 7, 'keytag', 1.6)] + text('WC', 0, 1, 6.8, 6.4, 'ink', rot=math.pi/2, depth=.4)
    o.append(tube(ellipse_pts(0, 12.2, 2.4, 2.4, 3.4, 24), .7, 'chrome', cyclic=True))
    o += [rbox(0, 15.6, 2.4, 1.6, 5, 1.4, 'gold', .4), rbox(1.2, 17, 2.4, 1.6, 1, 1.4, 'gold', .3)]
    return o
for _i, _ch in enumerate('PUM'):
    def _mkl(ch=_ch):
        def build(): return [disc(0, 0, 0, 11, .8, 'inserthot', .3)] + text(ch, 0, .5, .7, 15, 'inserttxt', depth=.25)
        SPR.append(('lane' + ch, 28, 28, 14, 14, build))
    _mkl()
for _ch in 'ICE':
    for _hot in (False, True):
        def _mki(ch=_ch, hot=_hot):
            def build(): return [rbox(0, 0, 0, 17, 7, 7, 'icetilehot' if hot else 'icetile', 1.6)] + text(ch, 0, .2, 6.8, 8, 'ink', depth=.4)
            SPR.append(('sus' + ch + ('Hot' if hot else ''), 22, 12, 11, 6, build))
        _mki()
@sprite('ballSteel', 40, 40, 20, 20)
def g_steel(): return [sphere(0, 0, 16, 16, steel_mat(), (1, 1, 1), 64)]

lights()
if WHAT in ('table', 'ramps', 'parts'):
    {'table': build_table_gas, 'ramps': build_ramps, 'parts': build_parts}[WHAT](); g = GEOM
    camera((g['X_MIN'] + g['X_MAX'])/2, (g['Y_MIN'] + g['Y_MAX'])/2, g['X_MAX'] - g['X_MIN'], g['Y_MAX'] - g['Y_MIN']); render(WHAT != 'table')
else:
    W, H, man = build_atlas(); camera(W/2, H/2, W, H)
    json.dump({'ppu': PPU, 'w': W, 'h': H, 'sprites': man}, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
    render(True)
