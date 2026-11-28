# stonkgame.py: renders the stonks table's art (a parody of finance meme culture, all original).
# It reuses the helpers in bbgame.py and swaps in a richer finish: a studio environment for reflections,
# rim lights, gold, chrome and gem materials, and a layered playfield print (space and the moon up top,
# a trading terminal in the middle, black marble with gold veins at the bottom).
# Run: EGL_PLATFORM=surfaceless blender -b -P tools/stonkgame.py -- <table|ramps|atlas> stonks/art/geom.json out.png [px_per_unit]
import os, sys, math, random
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'bbgame.py')).read()
exec(compile(_src[:_src.index('\nlights()\nif WHAT')], 'bbgame.py', 'exec'))

# ---------------- palette ----------------
PAL.update({
 'steelrail': ('#cfd4de', .16, 1, 0, 0), 'goldpipe': ('#f0b43c', .24, .7, .6, 0), 'goldbr': ('#d9a23a', .36, .55, .6, .02), 'goldpol': ('#ffc94f', .26, .6, .8, .03),
 'goldhot': ('#ffd86a', .2, 0, 1, 1.6), 'goldtxt': ('#ffc93a', .22, 1, 0, .25), 'chromeP': ('#e8ebf3', .06, 1, 0, 0),
 'board': ('#0b0d12', .25, 0, 1, 0), 'glassblk': ('#05070b', .04, 0, 1, 0), 'ink': ('#07080c', .4, 0, .5, 0),
 'neongreen': ('#39ff88', .3, 0, 0, 2.4), 'neonred': ('#ff3355', .3, 0, 0, 2.6), 'neongold': ('#ffcf3a', .3, 0, 0, 2.2), 'neoncy': ('#3de8ff', .3, 0, 0, 2.4),
 'ledw': ('#f4f8ff', .3, 0, 0, 1.2), 'tickG': ('#3dff9a', .3, 0, 0, 1.6), 'tickR': ('#ff4d6a', .3, 0, 0, 1.6),
 'candleG': ('#14b866', .3, 0, 1, .22), 'candleR': ('#e0263f', .3, 0, 1, .22), 'wick': ('#9aa3b5', .3, .6, .5, 0),
 'insert': ('#123a2c', .08, 0, 1, .08), 'inserttxt': ('#04140e', .3, 0, .5, 0), 'inserthot': ('#ffd84a', .1, 0, 1, 2.2),
 'gem': ('#c8f3ff', .03, 0, 1, .32), 'gemd': ('#5fc8ee', .05, 0, 1, .2), 'gemhot': ('#e8fdff', .05, 0, 1, 3.2), 'gemhotd': ('#9ff0ff', .05, 0, 1, 2.4),
 'buyglass': ('#0fbf6a', .08, 0, 1, .35), 'sellglass': ('#e3283f', .08, 0, 1, .35), 'buyhot': ('#7dffbc', .08, 0, 1, 2.2), 'sellhot': ('#ff8a9a', .08, 0, 1, 2.2),
 'rubberblk': ('#15151a', .5, 0, .2, 0), 'suit': ('#14161f', .35, 0, .8, 0), 'shortred': ('#ff2e4d', .25, 0, 1, .5), 'white': ('#ffffff', .3, 0, .8, .12),
 'moon': ('#e9e4d4', .55, 0, .2, .18), 'moond': ('#b9b29e', .7, 0, 0, .05), 'rocketW': ('#f3f4f8', .2, 0, 1, .05), 'rocketR': ('#e8283c', .25, 0, 1, .05),
 'flameO': ('#ff7a1a', .3, 0, 0, 2.2), 'flameY': ('#ffe14a', .3, 0, 0, 2.8), 'window': ('#3fc8ff', .05, 0, 1, .5),
 'skin': ('#f1c6a6', .55, 0, .2, .05), 'hairgrey': ('#d9d9e2', .6, 0, .2, .04), 'cardigan': ('#a98bd8', .6, 0, .2, .03), 'pearlW': ('#fbf8f2', .1, .2, 1, .06),
 'rose': ('#f4c7cc', .6, 0, .3, 0), 'blush': ('#ff8fa3', .5, 0, .2, 0), 'mouth': ('#8a2a3a', .4, 0, .4, 0), 'cupsleeve': ('#8a5a34', .6, 0, .3, 0), 'cuplid': ('#2a2a30', .4, 0, .5, 0), 'cuppaper': ('#f3ede2', .55, 0, .4, 0), 'callsG': ('#18a35a', .3, 0, .6, .12), 'glassesF': ('#6b4a2a', .3, .4, .6, 0), 'eyewhite': ('#ffffff', .2, 0, .8, .05),
 'storeP': ('#3a1a6e', .35, 0, .8, 0), 'storeT': ('#1ec8b8', .3, 0, .8, .05), 'awnW': ('#f4f1ea', .4, 0, .6, 0), 'caseA': ('#ff5a8a', .3, 0, .8, .1), 'caseB': ('#4fb2ff', .3, 0, .8, .1), 'caseC': ('#ffd23a', .3, 0, .8, .1),
 'printer': ('#183a2c', .35, .2, .8, 0), 'bill': ('#9fe0a8', .6, 0, .2, .05), 'billd': ('#2f7a45', .5, 0, .2, 0), 'ledg': ('#39ff88', .3, 0, 0, 2.2),
 'porcelain': ('#f7f5f0', .12, 0, 1, 0), 'water': ('#2aa8e0', .05, 0, 1, .35), 'hole': ('#030305', .9, 0, 0, 0), 'plunger': ('#e2a93c', .25, 1, 0, 0),
 'ape': ('#3a2a20', .6, 0, .2, 0), 'apeface': ('#c49a7a', .55, 0, .2, 0),
 'hoodgreen': ('#3fd46a', .4, 0, .6, .04), 'hoodgreend': ('#2a9a4a', .45, 0, .5, 0), 'hoodgreenL': ('#5dff8f', .3, 0, 0, 1.2), 'hoodcap': ('#1f6e3a', .5, 0, .4, 0),
 'feather': ('#e8283c', .45, 0, .4, .05), 'graybtn': ('#8a8f99', .4, 0, .6, 0),
})

def gem_mat(name, base, edge, glow):
    """Faceted crystal: base colour shifts toward a deeper blue at grazing facets, a hint of glow so it reads on dark floors."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; L = nt.links; b = n['Principled BSDF']
    fr = n.new('ShaderNodeLayerWeight'); fr.inputs['Blend'].default_value = .45
    col = mix(n, L, fr.outputs['Facing'], base, edge)
    L.new(col, b.inputs['Base Color']); L.new(col, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
    b.inputs['Roughness'].default_value = .03; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .01
    b.inputs['Specular IOR Level'].default_value = 1; return m

def steel_mat():
    """Polished steel ball, faked for a top-down camera: dark rim, a light band, a sharp highlight up and to the left."""
    m = bpy.data.materials.new('steelball'); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; L = nt.links; b = n['Principled BSDF']
    geo = n.new('ShaderNodeNewGeometry'); sx = n.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sx.inputs[0])
    ramp = n.new('ShaderNodeValToRGB'); r = ramp.color_ramp
    stops = [(0, '#07080c'), (.14, '#1c2029'), (.27, '#d8dee8'), (.36, '#59606e'), (.55, '#2a2f3a'), (.82, '#4b5262'), (1, '#7d8596')]
    r.elements[0].position, r.elements[0].color = stops[0][0], rgba(stops[0][1]); r.elements[1].position, r.elements[1].color = stops[-1][0], rgba(stops[-1][1])
    for p, c in stops[1:-1]: e = r.elements.new(p); e.color = rgba(c)
    L.new(sx.outputs[2], ramp.inputs[0])
    dp = n.new('ShaderNodeVectorMath'); dp.operation = 'DOT_PRODUCT'; L.new(geo.outputs['Normal'], dp.inputs[0]); dp.inputs[1].default_value = (-.42, .42, .8)
    spot = mth(n, L, 'POWER', mth(n, L, 'MAXIMUM', dp.outputs['Value'], 0), 60)
    col = mix(n, L, spot, ramp.outputs[0], '#ffffff')
    L.new(col, b.inputs['Base Color']); L.new(col, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .45
    b.inputs['Roughness'].default_value = .25; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02
    return m

# ---------------- lights: warm key, cool fill, two coloured rims, and a studio environment for reflections ----------------
def lights():
    sun(3.6, (-30, -26, 0), (1, .94, .84), 7)        # warm key from the upper left of the screen
    sun(.8, (34, 30, 0), (.62, .78, 1), 18)           # cool fill from the lower right
    for e, rot, col in ((1.6, (0, -78, 0), (1, .78, .45)), (1.2, (0, 78, 0), (.45, .85, 1)), (.8, (78, 0, 0), (1, .55, .9))):
        L = bpy.data.lights.new('rim', 'SUN'); L.energy = e; L.color = col; L.use_shadow = False
        o = bpy.data.objects.new('rim', L); COL.objects.link(o); o.rotation_euler = [R(a) for a in rot]
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; n = nt.nodes; Lk = nt.links; bg = n['Background']
    tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Generated'], sx.inputs[0])
    z = sx.outputs[2]; x = sx.outputs[0]
    def band(v, a, b): return mth(n, Lk, 'MULTIPLY', mth(n, Lk, 'GREATER_THAN', v, a), mth(n, Lk, 'LESS_THAN', v, b))
    # dim overhead (keeps the glossy floor deep), two bright softbox rings for curved chrome, a warm box on the left
    base = mix(n, Lk, mth(n, Lk, 'MAXIMUM', z, 0), '#4a4058', '#2c2838')
    s1 = mth(n, Lk, 'MULTIPLY', band(z, .22, .38), 5.5); s2 = mth(n, Lk, 'MULTIPLY', band(z, .55, .63), 2.5)
    s3 = mth(n, Lk, 'MULTIPLY', mth(n, Lk, 'MULTIPLY', band(z, .05, .5), mth(n, Lk, 'LESS_THAN', x, -.55)), 4)
    col = mix(n, Lk, mth(n, Lk, 'MINIMUM', mth(n, Lk, 'ADD', s1, s2), 1), base, '#fff4e6')
    col = mix(n, Lk, mth(n, Lk, 'MINIMUM', s3, 1), col, '#ffc46a')
    k = mth(n, Lk, 'ADD', 1, mth(n, Lk, 'ADD', s1, mth(n, Lk, 'ADD', s2, s3)))
    Lk.new(col, bg.inputs[0]); Lk.new(mth(n, Lk, 'MULTIPLY', k, .85), bg.inputs[1])
def render(transparent):
    sc.render.engine = 'BLENDER_EEVEE'; e = sc.eevee; e.taa_render_samples = 96
    e.use_gtao = True; e.gtao_distance = 9; e.gtao_factor = 1.35; e.gtao_quality = .5; e.use_gtao_bent_normals = True
    e.use_ssr = True; e.use_ssr_refraction = False; e.ssr_quality = .5
    e.use_bloom = not transparent; e.bloom_intensity = .045; e.bloom_threshold = 1.0; e.bloom_radius = 5; e.bloom_knee = .6
    e.use_soft_shadows = True; e.shadow_cascade_size = '4096'; e.use_shadow_high_bitdepth = True; e.shadow_cube_size = '2048'
    sc.render.film_transparent = transparent; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'
    sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)

# ---------------- the playfield print ----------------
def floor_stonks(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1)
    tc = n.new('ShaderNodeTexCoord')
    def noise(scale, detail=4, rough=.5):
        k = n.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = scale; k.inputs['Detail'].default_value = detail; k.inputs['Roughness'].default_value = rough
        L.new(tc.outputs['Object'], k.inputs['Vector']); return k.outputs['Fac']
    def vor(scale):
        k = n.new('ShaderNodeTexVoronoi'); k.inputs['Scale'].default_value = scale; L.new(tc.outputs['Object'], k.inputs['Vector']); return k.outputs['Distance']
    def sstep(v, a, b):
        t = mth(n, L, 'MINIMUM', mth(n, L, 'MAXIMUM', mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', v, a), b - a), 0), 1)
        return mth(n, L, 'MULTIPLY', mth(n, L, 'MULTIPLY', t, t), mth(n, L, 'SUBTRACT', 3, mth(n, L, 'MULTIPLY', t, 2)))
    # space: deep navy into violet, a nebula haze, and stars of two sizes
    sp = mix(n, L, sstep(wy, -20, 200), '#060a26', '#14113d')
    sp = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', mth(n, L, 'SUBTRACT', noise(.012, 3), .5), 0), 1.6), sp, '#3a1a6a')
    st1 = mth(n, L, 'LESS_THAN', vor(.22), .045); st2 = mth(n, L, 'LESS_THAN', vor(.06), .03)
    sp = mix(n, L, mth(n, L, 'MAXIMUM', st1, st2), sp, '#fff8e8')
    # trading terminal: dark green-teal with a chart grid (minor every 20, major every 100) and a soft glow behind the chart
    tm = mix(n, L, noise(.02, 2), '#04201c', '#083029')
    gx = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', X, 20)), .035); gy = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', wy, 20)), .035)
    Gx = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', X, 100)), .012); Gy = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', wy, 100)), .012)
    tm = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', gx, gy), .35), tm, '#1f6b55')
    tm = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', Gx, Gy), .55), tm, '#3fbf8a')
    dx = mth(n, L, 'SUBTRACT', X, 230); dy = mth(n, L, 'SUBTRACT', wy, 270)
    dist = mth(n, L, 'SQRT', mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', dx, dx), mth(n, L, 'MULTIPLY', dy, dy)))
    tm = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', mth(n, L, 'SUBTRACT', 1, mth(n, L, 'DIVIDE', dist, 210)), 0), .35), tm, '#0f5a45')
    # black marble with gold veins
    v1 = mth(n, L, 'ABSOLUTE', mth(n, L, 'SUBTRACT', noise(.009, 6, .55), .5)); v2 = mth(n, L, 'ABSOLUTE', mth(n, L, 'SUBTRACT', noise(.03, 5, .5), .5))
    mb = mix(n, L, noise(.03, 5), '#08090c', '#1b1d24')
    mb = mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'SUBTRACT', 1, sstep(v2, 0, .02)), .6), mb, '#3a3e4a')
    mb = mix(n, L, mth(n, L, 'SUBTRACT', 1, sstep(v1, 0, .006)), mb, '#e0a83a')
    col = mix(n, L, sstep(wy, 150, 235), sp, tm)
    col = mix(n, L, sstep(wy, 470, 510), col, mb)
    # gold pinstripe where the marble starts
    pin = mth(n, L, 'MULTIPLY', mth(n, L, 'GREATER_THAN', wy, 494), mth(n, L, 'LESS_THAN', wy, 496.2))
    col = mix(n, L, pin, col, '#e8b04a')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .32; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .025
    # gold veins and stars are a bit metallic / glowing
    L.new(mth(n, L, 'MULTIPLY', mth(n, L, 'SUBTRACT', 1, sstep(v1, 0, .006)), sstep(wy, 470, 510)), b.inputs['Metallic'])
    L.new(mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', st1, st2), mth(n, L, 'SUBTRACT', 1, sstep(wy, 150, 235))), b.inputs['Emission Strength'])
    b.inputs['Emission Color'].default_value = rgba('#fff4d8')
def cabinet_stonks(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]
    a = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'ADD', X, Y), 18)), .06)
    c = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', X, Y), 18)), .06)
    L.new(mix(n, L, mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', a, c), .8), '#06170f', '#c9962e'), b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .35; b.inputs['Coat Weight'].default_value = .8
def apron_marble(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]; tc = n.new('ShaderNodeTexCoord')
    k = n.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = .012; k.inputs['Detail'].default_value = 6; k.inputs['Roughness'].default_value = .55; L.new(tc.outputs['Object'], k.inputs['Vector'])
    v = mth(n, L, 'ABSOLUTE', mth(n, L, 'SUBTRACT', k.outputs['Fac'], .5)); vein = mth(n, L, 'LESS_THAN', v, .006)
    st = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'ADD', X, Y), 30)), .07)
    col = mix(n, L, vein, '#0d0e13', '#e0a83a'); col = mix(n, L, mth(n, L, 'MULTIPLY', st, .25), col, '#2a2c36')
    L.new(col, b.inputs['Base Color']); L.new(vein, b.inputs['Metallic']); b.inputs['Roughness'].default_value = .22; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02

def gtext(s, x, y, size, rot=0, z=.1, italic=False, mat='goldtxt', depth=.35):
    return text(s, x, y, z, size, mat, rot=rot, italic=italic, depth=depth, outline='ink', ol=.12)
def neon(s, x, y, size, mat, rot=0, board=None, italic=False):
    o = []
    if board: o.append(rbox(x, y, .05, board[0], board[1], .4, 'board', .2))
    o += text(s, x, y, .5, size, mat, rot=rot, italic=italic, depth=.3)
    return o
def gold_frame_rect(x, y, w, h, z=0, r=1.2, mat='goldpol'):
    pts = [(x - w/2, y - h/2, z), (x + w/2, y - h/2, z), (x + w/2, y + h/2, z), (x - w/2, y + h/2, z)]
    return tube(pts, r, mat, cyclic=True, res=5)

# ---------------- printed props (built at the origin, flattened by grp) ----------------
def moon(r=22):
    o = [sphere(0, 0, 0, r, 'moon', (1, 1, 1), 64)]
    rr = random.Random(5)
    for cx, cy, cr in [(-8, -6, 5), (7, 4, 6.5), (-3, 10, 3.6), (10, -9, 3), (-13, 5, 2.6), (2, -14, 2.4), (14, 9, 2)]:
        h = math.sqrt(max(0, r*r - cx*cx - cy*cy))
        o.append(sphere(cx, cy, h - cr*.35, cr, 'moond', (1, 1, .35), 32))
    # a little flag planted on top
    o.append(tube([(-4, -14, 18), (-4, -30, 18)], .7, 'chrome', res=4))
    o.append(rbox(4, -27, 17.6, 16, 7, .8, 'neongold', .3)); o += text('HODL', 4, -27, 18.6, 4.6, 'ink', depth=.2)
    return o
def rocket():
    o = [sphere(0, 0, 0, 9, 'rocketW', (2.0, 1, .8), 48)]
    o.append(sphere(14, 0, 0, 5.2, 'rocketR', (1.3, .95, .8), 32))
    o.append(disc(2, 0, 6.2, 3.6, 1, 'window', .4, 32)); o.append(tube(ellipse_pts(2, 0, 3.9, 3.9, 7.1, 32), .6, 'goldpol', cyclic=True))
    for s in (-1, 1): o.append(prism([(-10, s*6), (-20, s*14), (-20, s*9), (-14, s*4)], -2, 4, 'rocketR', .8))
    o.append(prism([(-17, -3), (-34, 0), (-17, 3)], 0, 2, 'flameO', .6)); o.append(prism([(-17, -1.8), (-28, 0), (-17, 1.8)], 1.6, 1.6, 'flameY', .5))
    return o
def gem(r=16, h=12, n=16, hot=False):
    """A brilliant-cut gem seen from above: an octagonal table, a crown ring and a girdle, closed by a convex hull."""
    me = bpy.data.meshes.new('gem'); bm = bmesh.new()
    for i in range(8): a = i*math.pi/4 + math.pi/8; bm.verts.new((math.cos(a)*r*.56, math.sin(a)*r*.56, h))
    for i in range(8): a = i*math.pi/4; bm.verts.new((math.cos(a)*r*.84, math.sin(a)*r*.84, h*.74))
    for i in range(n): a = i*2*math.pi/n + math.pi/n; bm.verts.new((math.cos(a)*r, math.sin(a)*r, h*.42))
    bm.verts.new((0, 0, 0))
    bmesh.ops.convex_hull(bm, input=list(bm.verts)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = False
    return link(bpy.data.objects.new('gem', me), gem_mat('gem%d' % hot, '#e6fbff' if hot else '#7fdcff', '#9ff0ff' if hot else '#1546b8', 2.2 if hot else .12))
def grandma():
    """An original cartoon grandma portrait: grey curls and a bun, round glasses, pearls, a lilac cardigan."""
    o = [disc(0, 0, 0, 20, .6, 'rose', .2, 64, 1, 1.25)]
    o.append(sphere(0, 18, .5, 15, 'cardigan', (1.1, .55, .35), 40))
    for i in range(9):
        a = math.pi*.15 + i*math.pi*.7/8; o.append(sphere(math.cos(a)*9.5, 6 + math.sin(a)*4.2, 4.2, 1.35, 'pearlW', (1, 1, 1), 16))
    o.append(sphere(0, -2, 3, 10.5, 'skin', (1, 1.08, .5), 48))
    for (hx, hy, hr) in [(-9, -9, 4.4), (-4, -12.5, 4.4), (2, -13, 4.4), (7.5, -10.5, 4.4), (10.5, -5.5, 3.6), (-10.5, -4, 3.6)]:
        o.append(sphere(hx, hy, 4.6, hr, 'hairgrey', (1, 1, .6), 24))
    o.append(sphere(0, -18.5, 4.6, 4.6, 'hairgrey', (1, 1, .6), 24))
    for s in (-1, 1):
        o.append(disc(s*4.6, -2.6, 8, 2.4, .5, 'eyewhite', .2, 24))
        o.append(tube(ellipse_pts(s*4.6, -2.6, 3.4, 3.4, 9.2, 32), .55, 'glassesF', cyclic=True))
        o.append(disc(s*6.2, 2.8, 7.6, 2, .3, 'blush', .1, 20))
    o.append(tube([(-1.3, -2.6, 9.2), (1.3, -2.6, 9.2)], .45, 'glassesF'))
    # no printed mouth or brows: the game draws them so she can smile, worry and cry
    o.append(sphere(0, 1.2, 8.6, 1.3, 'skin', (1, 1.2, .7), 16))
    return o
def money_printer(w, h):
    o = [rbox(0, 0, 0, w, h, 9, 'printer', 1.6), rbox(0, 0, 8.6, w - 3, h - 3, .5, 'goldbr', .3), rbox(0, 0, 9, w - 6, h - 6, .4, 'board', .2)]
    for i in range(3): o.append(rbox(0, -h/2 + 7 + i*7, 9.2, w - 9, 4.2, .6, 'bill', .3)); o.append(rbox(0, -h/2 + 7 + i*7, 9.8, 4, 2.4, .2, 'billd', .1))
    o.append(rbox(0, h/2 - 5, 9.3, w - 10, 3, .4, 'ledg', .2))
    return o
def gamestock_logo(s=1):
    """Original mark: a rounded gamepad with an up-arrow D-pad."""
    o = [prism([(math.cos(a)*11*s, math.sin(a)*6.5*s) for a in [i*2*math.pi/40 for i in range(40)]], 0, 2.4, 'storeT', 1)]
    o.append(prism([(x*.6*s - 5*s, y*.6*s) for x, y in ARROW], 2.2, 1, 'goldpol', .3))
    for dx, dy, m in ((4.6, -1.6, 'caseA'), (7.4, 1.2, 'caseC')): o.append(disc(dx*s, dy*s, 2.2, 1.5*s, 1, m, .3, 20))
    return o
def bull():
    """A simple gold bull head emblem (horns, ears, nose ring)."""
    o = [sphere(0, 0, 0, 9, 'goldbr', (1, 1.15, .5), 40), sphere(0, 8, 1, 6, 'goldpol', (1.15, .8, .45), 32)]
    for s in (-1, 1):
        o.append(tube([(s*6, -6, 3), (s*12, -9, 3), (s*17, -15, 3), (s*16, -21, 3)], 2.0, 'goldpol', res=6, taper=[1.3, 1.1, .8, .35]))
        o.append(sphere(s*10.5, -1, 1, 3.6, 'goldbr', (1.3, .7, .4), 20)); o.append(disc(s*3.2, 9, 3.6, 1.2, .5, 'ink', .2, 16))
        o.append(disc(s*3.8, -2, 4, 1.5, .5, 'ink', .2, 16))
    o.append(tube(ellipse_pts(0, 13, 3.4, 3.4, 2, 32), .7, 'chromeP', cyclic=True))
    return o

def hood_face(s=1):
    o = [sphere(0, 2, 0, 9*s, 'hoodgreen', (1, 1, .7), 40)]
    o.append(prism([(-10*s, -2*s), (-2*s, -15*s), (4*s, -13*s), (12*s, -3*s), (9*s, 0), (-8*s, 0)], 4*s, 4*s, 'hoodcap', 1.2*s, 4))
    o.append(tube([(4*s, -8*s, 9*s), (10*s, -16*s, 9*s), (15*s, -22*s, 9*s)], 1.4*s, 'feather', res=5, taper=[1, 1.1, .3]))
    for sx in (-1, 1):
        o.append(disc(sx*3.6*s, 2.6*s, 6*s, 2.2*s, .6, 'eyewhite', .2, 24)); o.append(rbox(sx*3.6*s, 1.6*s, 6.7*s, 4.8*s, 2*s, .6, 'hoodgreend', .2))
        o.append(disc(sx*3.6*s + .8*s, 3.2*s, 6.8*s, .9*s, .4, 'ink', .1, 16))
    o.append(tube([(-3*s, 7*s, 6.4*s), (0, 8*s, 6.6*s), (3.5*s, 6.6*s, 6.4*s), (5*s, 5.2*s, 6.2*s)], .6*s, 'mouth'))
    return o
def hood_phone():
    o = [rbox(0, 0, 0, 22, 36, 2.6, 'suit', 2.4), rbox(0, 0, 2.4, 19, 31, .4, 'glassblk', .3)]
    o.append(grp(hood_face(.55), 0, -6, 0, 1, .6))
    o.append(rbox(0, 8, 2.8, 14, 5, .6, 'graybtn', .6)); o += text('BUY', 0, 8, 3.4, 3.4, 'ink', depth=.15)
    o.append(tube([(-6, 5.5, 3.8), (6, 10.5, 3.8)], .55, 'neonred'))
    o += text('RobbingHood', 0, 14.2, 2.8, 2.6, 'hoodgreenL', depth=.12)
    return o
def build_table_stonks():
    g = GEOM; X0, X1, Y0, Y1 = g['X_MIN'], g['X_MAX'], g['Y_MIN'], g['Y_MAX']
    rbox((X0 + X1)/2, (Y0 + Y1)/2, -4, X1 - X0 + 40, Y1 - Y0 + 40, 3, node_mat('cab', cabinet_stonks), 0)
    me = bpy.data.meshes.new('floor'); bm = bmesh.new(); vs = [bm.verts.new(V(x, y, 0)) for x, y in g['PF']]
    f = bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.to_mesh(me); bm.free(); link(bpy.data.objects.new('floor', me), node_mat('floor', floor_stonks))
    # plunger lane: the IPO lane
    rbox((g['XLANE'] + g['XR'])/2, 420, .02, g['XR'] - g['XLANE'] - 2, 560, .1, 'board', 0)
    text('IPO LANE', 436, 470, .12, 9.5, 'neongold', rot=-math.pi/2, depth=.2, outline='ink')
    prism([(436 + x*.8, 380 + y*.8) for x, y in ARROW], .1, .5, 'neongreen', .2)
    # rails: polished steel with a gold pinstripe and gold caps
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
        tube([(x, y, r*.8) for x, y in c], r, 'steelrail', res=6)
        tube([(x, y, r*1.62) for x, y in c], r*.3, 'goldpipe', res=4)
        for p in (c[0], c[-1]): sphere(p[0], p[1], r*.8, r*1.08, 'goldpol')
    for s in g['segs']:
        if s['kind'] == 'post':
            tube([(s['ax'], s['ay'], 3.4), (s['bx'], s['by'], 3.4)], 3.2, 'chromeP', res=6)
            for yy in (s['ay'], s['by']): tube(ellipse_pts(s['ax'], yy, 4.2, 4.2, 3.2, 32), 1.3, 'rubberblk', cyclic=True); sphere(s['ax'], yy, 6.2, 2, 'goldpol')
    # H O D L lane inserts with gold rings
    for i, ch in enumerate('HODL'):
        x = g['LANE_X'][i]; disc(x, g['LANE_Y'], 0, 11, .5, 'insert', .3); tube(ellipse_pts(x, g['LANE_Y'], 11.6, 11.6, .5, 48), .7, 'goldpol', cyclic=True)
        text(ch, x, g['LANE_Y'] + .5, .45, 15, 'goldtxt', depth=.2)
    # aprons: black marble with gold veins, gold-edged plates
    AL = [(X0, 560), (g['XL'], 560), (158, 634), (166, 646), (166, Y1 + 5), (X0, Y1 + 5)]
    AR = [(g['XLANE'], 560), (278, 634), (270, 646), (270, Y1 + 5), (X1 + 5, Y1 + 5), (X1 + 5, 560)]
    am = node_mat('apron', apron_marble)
    for A in (AL, AR): prism(A, 0, 9, am, 2.2, 4); tube([(x, y, 9.4) for x, y in A[1:4]], .9, 'goldpol', res=4)
    for x0 in (30, 298):
        rbox(x0 + 54, 645, 9, 112, 34, 3, 'goldbr', 1.2); rbox(x0 + 54, 645, 11, 106, 28, 2.4, 'board', 1)
    text('BRUHBALL', 84, 645, 13.4, 17, 'neongold', depth=.6, outline='ink', ol=.1)
    text('stonks edition', 352, 645, 13.4, 11, 'neongreen', italic=True, depth=.4)
    # moon, rocket and stars up top
    grp(moon(), 338, 62, 0, 1, .5)
    grp(rocket(), 304, 168, -.75, .95, .5)
    gtext('wen lambo?', 330, 200, 6.4, -.08, italic=True, mat='white')
    for i, (x, y, r) in enumerate([(120, 96, 2.6), (300, 110, 2), (150, 40, 1.6), (395, 150, 2.2), (60, 190, 1.8)]):
        prism(star_pts(x, y, r*2.2, r), .05, .4, 'neongold', .15)
    # the printed chart: candles climbing from the trading floor toward the moon, with a glowing trend line
    rr = random.Random(11); p = 0; closes = []
    xs = list(range(74, 390, 13))
    for i, x in enumerate(xs):
        t = i/(len(xs) - 1)
        drift = .9 if t < .4 else (-2.4 if t < .55 else 2.2)
        o = p; c = o + drift + rr.uniform(-1.8, 1.8); hi = max(o, c) + rr.uniform(.3, 1.4); lo = min(o, c) - rr.uniform(.3, 1.4); p = c
        closes.append((x, c, o, hi, lo))
    pmin = min(v[4] for v in closes); pmax = max(v[3] for v in closes)
    yof = lambda v: 372 - (v - pmin)/(pmax - pmin)*196
    for x, c, o, hi, lo in closes:
        up = c >= o; y0, y1 = yof(max(o, c)), yof(min(o, c))
        tube([(x, yof(hi), .4), (x, yof(lo), .4)], .45, 'wick', res=3)
        rbox(x, (y0 + y1)/2, .05, 7, max(2.5, y1 - y0), .6, 'candleG' if up else 'candleR', .3)
    tl = [(x, yof(c), 1) for x, c, o, hi, lo in closes]
    tube(tl, .8, 'neongreen', res=4)
    ex, ey, _ = tl[-1]; px, py, _ = tl[-2]; a = math.atan2(ey - py, ex - px)
    prism([(ex + math.cos(a)*9, ey + math.sin(a)*9), (ex + math.cos(a + 2.3)*7, ey + math.sin(a + 2.3)*7), (ex + math.cos(a - 2.3)*7, ey + math.sin(a - 2.3)*7)], .1, 1, 'neongreen', .3)
    gtext('number go up', 300, 222, 6, -.32, italic=True, mat='neongreen')
    # the dip, labelled where the chart dips
    di = min(range(len(closes)), key=lambda i: closes[i][1] if .4 < i/(len(closes) - 1) < .6 else 1e9)
    gtext('the dip', closes[di][0], yof(closes[di][4]) + 8, 5.2, 0, italic=True, mat='white')
    # ticker tape band
    tb = 388; rbox((g['XL'] + g['XLANE'])/2, tb, .05, g['XLANE'] - g['XL'], 13, .4, 'board', .2)
    for yy in (tb - 6.8, tb + 6.8): tube([(g['XL'], yy, .5), (g['XLANE'], yy, .5)], .55, 'goldpol', res=3)
    # (the game scrolls the sponsor tape across this band)
    # the chart screen: a dark glass display in a gold bezel (the game draws the live candles in it)
    S = g['SCREEN']; sx0, sy0, sw, sh = S['x'], S['y'], S['w'], S['h']
    rbox(sx0, sy0, 0, sw + 10, sh + 10, 4, 'goldbr', 1.8); rbox(sx0, sy0, 3.6, sw, sh, .6, 'glassblk', .3)
    text('$RUG / AURA', sx0 - sw/2 + 22, sy0 - sh/2 - 9.5, .1, 5, 'goldtxt', depth=.2, outline='ink', ol=.14)
    text('LIVE', sx0 + sw/2 - 10, sy0 - sh/2 - 9.5, .1, 5, 'neonred', depth=.2)
    # diamond hands, sir this is a casino, not financial advice
    grp([gem(8, 6)], 186, 512, 0, 1, .7)
    gtext('DIAMOND HANDS', 242, 512, 8.5, 0)
    gtext('sir, this is a casino', 218, 282, 6.2, 0, italic=True, mat='white')
    text('NOT FINANCIAL ADVICE', 218, 604, .1, 6.4, 'goldtxt', depth=.25, outline='ink', ol=.12)
    prism([(211, 613), (225, 613), (218, 622)], .1, .5, 'neongold', .3)
    # the trading app (a parody): a phone showing a smug mascot and a crossed-out BUY button
    grp(hood_phone(), 140, 548, .12, 1, .5)
    text('commission free*', 140, 572, .1, 3.6, 'white', rot=.12, italic=True, depth=.15)
    # the bell to sell, and grandma's portrait watching over her money
    gtext('ring to sell', 96, 398, 5.6, -.06, italic=True, mat='white')
    P = g['GRAN']; grp(grandma(), P['x'], P['y'], 0, 1, .42)
    tube(ellipse_pts(P['x'], P['y'], 21.5, 26.5, .8, 72), 2.2, 'goldpol', cyclic=True)
    tube(ellipse_pts(P['x'], P['y'], 24.6, 29.6, .6, 72), 1, 'goldbr', cyclic=True)
    for k in range(16):
        a = k*2*math.pi/16; sphere(P['x'] + math.cos(a)*24.6, P['y'] + math.sin(a)*29.6, 1.2, 1.4, 'goldpol', (1, 1, .7), 12)
    text("GRANDMA'S INHERITANCE", P['x'], P['y'] + 36, .1, 4.2, 'goldtxt', depth=.2, outline='ink', ol=.14)
    rbox(P['x'], P['y'] + 45, 0, 58, 10, 2, 'goldbr', .8); rbox(P['x'], P['y'] + 45, 1.8, 54, 7.4, .4, 'glassblk', .2)
    # GameStock: a parody game store with an original logo, its shorts lined up beside it
    st = g['STORE']; cx, cy = st['x'], st['y']
    rbox(cx, cy + 6, 0, 72, 46, 2, 'storeP', 1); gold_frame_rect(cx, cy + 6, 72, 46, 2.2, .9)
    for i in range(6): rbox(cx - 30 + i*12, cy - 19, 2.2, 12, 9, 1.6, 'storeT' if i % 2 == 0 else 'awnW', .4)
    rbox(cx, cy - 7, 2.4, 66, 13, 1.2, 'board', .4); text('GAMESTOCK', cx + 6, cy - 7, 3.8, 8.6, 'neongold', depth=.3)
    grp(gamestock_logo(.55), cx - 26, cy - 7, 0, 1, .7)
    for i, m in enumerate(['caseA', 'caseB', 'caseC', 'caseB', 'caseA']): rbox(cx - 24 + i*12, cy + 11, 2.4, 8.5, 12, 1.2, m, .4)
    rbox(cx, cy + 23, 2.4, 40, 6, .8, 'shortred', .3); text('SHORT SQUEEZE', cx, cy + 23, 3.4, 4.2, 'white', depth=.15)
    text('SHORTS', 397, 250, .1, 7, 'neonred', depth=.2, outline='ink', ol=.14)
    # money printer (the scoop that deep fries the table)
    mw = g['MW']; bx0, bx1, by0, by1 = mw['bx0'], mw['bx1'], mw['by0'], mw['by1']; cxm = (bx0 + bx1)/2
    grp(money_printer(bx1 - bx0, by1 - by0), cxm, (by0 + by1)/2, 0, 1, 1)
    text('BRRR', cxm, by0 - 6, .1, 7, 'neongreen', depth=.2, outline='ink', ol=.14)
    disc(mw['x'], mw['y'], -.5, 8.6, .6, 'hole', .2); tube(ellipse_pts(mw['x'], mw['y'], 9.2, 9.2, .8, 48), 1.3, 'goldpol', cyclic=True)
    # buy the dip: the left orbit
    o = g['ORBIT']; lx = (g['XL'] + o['x'])/2
    text('BUY THE DIP', lx, 300, .1, 10, 'neongreen', rot=-math.pi/2, depth=.25, outline='ink', ol=.12)
    prism([(lx + x*1.1, 420 + y*1.1) for x, y in ARROW], 0, .5, 'insert', .2); tube(ellipse_pts(lx, 420, 11, 11, .4, 40), .5, 'goldpol', cyclic=True)
    grp(bull(), 33, 190, 0, .8, .5)
    # the drain: a gold toilet labelled as your portfolio
    tx, ty = g['TOILET']['x'], g['TOILET']['y']
    disc(tx, ty + 2, -.6, 45, 2, 'porcelain', .8, 72, 1, 19/45)
    disc(tx, ty + 2, 1.3, 36.5, .5, 'water', .2, 72, 1, 13/36.5)
    tube(ellipse_pts(tx, ty + 2, 44, 19, 2.6), 3, 'goldpol', cyclic=True)
    tube(ellipse_pts(tx, ty + 2, 39.5, 15.5, 5.2), 2.6, 'goldbr', cyclic=True)
    rbox(tx, ty + 29, 0, 52, 22, 16, 'porcelain', 2.5); rbox(tx, ty + 29, 15.4, 54, 24, 2, 'goldpol', .8)
    rbox(tx, ty + 27, 17.4, 38, 11, .3, 'board', .2); text('YOUR PORTFOLIO', tx, ty + 27, 17.7, 4.4, 'goldtxt', depth=.15)
    # ramp mouths: gold lip, arrow insert and the shot's name
    for Rr in g.get('RAMPS', []):
        cx = (Rr['mx0'] + Rr['mx1'])/2; rbox(cx, Rr['my'], 0, Rr['mx1'] - Rr['mx0'] - 2, 3, 1.2, 'goldpol', .5)
        prism([(cx + x, Rr['my'] + 44 + y) for x, y in ARROW], 0, .5, 'insert', .2); tube(ellipse_pts(cx, Rr['my'] + 44, 11.5, 11.5, .4, 40), .55, 'goldpol', cyclic=True)
        text(Rr['name'], cx, Rr['my'] + 62, .1, 7.2, 'white', depth=.2, outline='ink', ol=.14)
    for q in g.get('INLANES', []): prism(star_pts(q['x'], q['y'], 6.5, 2.8), 0, .5, 'insert', .2); tube(ellipse_pts(q['x'], q['y'], 8.5, 8.5, .4, 32), .45, 'goldpol', cyclic=True)
    tube(ellipse_pts(g['SPIN']['x'], g['SPIN']['y'], 41, 41, .2), .8, 'goldpol', cyclic=True)
    tube(ellipse_pts(g['SPIN']['x'], g['SPIN']['y'], 38, 38, .2), .35, 'neongold', cyclic=True)

# ---------------- moving parts ----------------
DROP = {'bumper', 'bumperHot', 'spinner', 'sling0', 'sling1', 'sling0Hot', 'sling1Hot', 'npc', 'standW', 'standL', 'standCAM', 'ballPearl', 'plunger'}
SPR[:] = [s for s in SPR if s[0] not in DROP and not s[0].startswith('lane') and not s[0].startswith('sus')]
def diamond_bumper(hot):
    o = [disc(0, 0, 0, 17.4, 3, 'board', 1, 64)]
    o.append(tube(ellipse_pts(0, 0, 16.4, 16.4, 4.4, 64), 1.6, 'goldpol', cyclic=True))
    gm = gem(15.2, 12, 16, hot); gm.location = (0, 0, 3.4); o.append(gm)
    for k in range(6):
        a = k*math.pi/3 + math.pi/6; o.append(sphere(math.cos(a)*15, math.sin(a)*15, 8, 1.6, 'goldpol', (1, 1, 1.3), 16))
    return o
@sprite('bumper', 50, 50, 25, 25)
def s_bumper(): return diamond_bumper(False)
@sprite('bumperHot', 50, 50, 25, 25)
def s_bumper_hot(): return diamond_bumper(True)
@sprite('spinner', 84, 84, 42, 42)
def s_spinner():
    """The wheel of options: three paddles (CALLS, PUTS, YOLO) round a gold coin hub, with a gold tip on each."""
    o = []
    for k, (lab, mat, tmat) in enumerate((('CALLS', 'callsG', 'white'), ('PUTS', 'shortred', 'white'), ('YOLO', 'goldpol', 'ink'))):
        a = k*2*math.pi/3; ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        P = lambda r, w: (ux*r + vx*w, uy*r + vy*w)
        o.append(prism([P(7, -4.6), P(27, -4.6), P(27, 4.6), P(7, 4.6)], 0, 4.4, mat, 1.3, 4))
        o.append(prism([P(26.6, -4.8), P(32, 0), P(26.6, 4.8)], 0, 4.8, 'goldbr', .8, 3))
        o += text(lab, ux*17, uy*17, 4.4, 5.6, tmat, rot=a, depth=.35)
    o.append(disc(0, 0, 0, 10.5, 6.2, 'goldpol', 1.8, 64)); o.append(tube(ellipse_pts(0, 0, 8.4, 8.4, 6.3, 48), .55, 'goldbr', cyclic=True))
    o += text('$', 0, 0, 6.1, 9, 'goldbr', depth=.6)
    return o
for _i in range(2):
    for _hot in (False, True):
        def _mkg(i=_i, hot=_hot):
            s = GEOM['SLING'][i]; pts = [s['A'], s['B'], s['C']]; x0 = min(p[0] for p in pts) - 7; y0 = min(p[1] for p in pts) - 7
            w = max(p[0] for p in pts) + 7 - x0; h = max(p[1] for p in pts) + 7 - y0
            def build():
                cx = sum(p[0] for p in pts)/3; cy = sum(p[1] for p in pts)/3
                inset = [(cx + (x - cx)*.9, cy + (y - cy)*.9) for x, y in pts]
                mat = ('buyhot' if hot else 'buyglass') if i == 0 else ('sellhot' if hot else 'sellglass')
                o = [prism(pts, 0, 3, 'board', 1.2, 3), prism(inset, 2.6, 6, mat, 2.4, 5)]
                o.append(tube([(x, y, 8.6) for x, y in inset], .8, 'goldpol', cyclic=True, res=4))
                A, C = s['A'], s['C']; o.append(tube([(C[0], C[1], 4), (A[0], A[1], 4)], 2.6, 'rubberblk'))
                for P in (A, s['B'], C): o.append(disc(P[0], P[1], 0, 3.4, 9, 'goldpol', .8, 24)); o.append(sphere(P[0], P[1], 9, 1.6, 'chromeP', (1, 1, 1), 16))
                rot = 1.05 if i == 0 else -1.05
                o += text('BUY' if i == 0 else 'SELL', cx, cy, 9, 12, 'white', rot=rot, depth=.6)
                ax_, ay_ = cx, cy + 16
                o.append(prism([(ax_ + x*.55, ay_ + y*.55*(-1 if i == 1 else 1)) for x, y in ARROW], 8.6, .6, 'white', .2))
                return o
            SPR.append(('sling%d%s' % (i, 'Hot' if hot else ''), w, h, -x0, -y0, build))
        _mkg()
@sprite('npc', 16, 28, 8, 14)
def s_short():
    o = [rbox(0, 0, 0, 8, 22, 7, 'suit', 1.6), rbox(0, 0, 6.8, 6, 20, .4, 'goldbr', .2), rbox(0, 0, 7.1, 5, 19, .3, 'suit', .15)]
    o.append(prism([(x*.42, 1 + y*-.62) for x, y in ARROW], 7.3, .6, 'shortred', .2))
    o.append(rbox(0, -7.5, 7.3, 4.4, 1.6, .4, 'white', .2))
    return o
@sprite('standBELL', 18, 32, 9, 14)
def s_bell():
    prof = [(1.2, -9), (2.4, -8.6), (4, -6.5), (4.8, -2), (5.6, 3), (7.4, 6.4), (7.6, 7.6)]
    pts = prof + [(-x, y) for x, y in reversed(prof)]
    o = [prism(pts, 0, 7, 'goldpol', 2.2, 5), tube([(0, -9, 4), (0, -12.5, 4)], 1.1, 'goldbr'), tube(ellipse_pts(0, -13.5, 1.8, 1.8, 4, 20), .6, 'goldbr', cyclic=True)]
    o.append(sphere(0, 9.4, 3.5, 2, 'chromeP', (1, 1, 1), 16)); o.append(tube([(-6, 4, 7.2), (6, 4, 7.2)], .5, 'goldbr'))
    return o
for _ch in 'HODL':
    def _mkl(ch=_ch):
        def build(): return [disc(0, 0, 0, 11, .8, 'inserthot', .3)] + text(ch, 0, .5, .7, 15, 'inserttxt', depth=.25)
        SPR.append(('lane' + ch, 28, 28, 14, 14, build))
    _mkl()
for _ch in 'APE':
    for _hot in (False, True):
        def _mki(ch=_ch, hot=_hot):
            def build():
                o = [prism([(-8.5, -3.5), (8.5, -3.5), (7, 3.5), (-7, 3.5)], 0, 7, 'goldhot' if hot else 'goldpol', 1.4, 4)]
                return o + text(ch, 0, .2, 6.8, 7.6, 'ink', depth=.4)
            SPR.append(('sus' + ch + ('Hot' if hot else ''), 22, 12, 11, 6, build))
        _mki()
@sprite('standGURU', 30, 26, 22, 13)
def s_guru():
    """The money guru's target: a latte with a red no sign (stop buying lattes)."""
    o = [rbox(0, 0, 0, 7, 17, 7, 'goldpol', 1.6)]
    cx = -13
    o.append(prism([(cx - 4.6, -5), (cx + 4.6, -5), (cx + 3.4, 8), (cx - 3.4, 8)], 2, 2.4, 'cuppaper', .5))
    o.append(rbox(cx, -6.4, 2.6, 10.6, 2.8, 2.2, 'cuplid', .6))
    o.append(prism([(cx - 4.2, -.5), (cx + 4.2, -.5), (cx + 3.8, 4), (cx - 3.8, 4)], 4.3, .5, 'cupsleeve', .2))
    o.append(tube(ellipse_pts(cx, 0, 8.6, 8.6, 6, 40), .95, 'shortred', cyclic=True))
    o.append(tube([(cx - 6.1, -6.1, 6), (cx + 6.1, 6.1, 6)], .95, 'shortred'))
    return o
@sprite('hood', 40, 44, 20, 24)
def s_hood(): return hood_face(1)
@sprite('ballSteel', 40, 40, 20, 20)
def s_steel(): return [sphere(0, 0, 16, 16, steel_mat(), (1, 1, 1), 64)]
@sprite('plunger', 26, 12, 13, 4)
def s_plunger(): return [rbox(0, 2.5, 0, 20, 5, 6, 'goldpol', 2), disc(0, 2.5, 5.6, 3, 1, 'chromeP', .3, 24)]

lights()
if WHAT in ('table', 'ramps', 'parts'):
    {'table': build_table_stonks, 'ramps': build_ramps, 'parts': build_parts}[WHAT](); g = GEOM
    camera((g['X_MIN'] + g['X_MAX'])/2, (g['Y_MIN'] + g['Y_MAX'])/2, g['X_MAX'] - g['X_MIN'], g['Y_MAX'] - g['Y_MIN']); render(WHAT != 'table')
else:
    W, H, man = build_atlas(); camera(W/2, H/2, W, H)
    json.dump({'ppu': PPU, 'w': W, 'h': H, 'sprites': man}, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
    render(True)
