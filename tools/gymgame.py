# gymgame.py: renders the gym table's art (a parody of internet gym culture, all original characters and brands).
# The upgraded pipeline, on top of bbgame.py's helpers:
#   - lathe(): turned parts (kettlebells, weight plates, the shaker, dumbbell heads) revolved from a profile, so they
#     are round and smooth instead of stacked discs
#   - meta(): metaball characters, so muscles blend into each other like a sculpt (the Aesthetic Prince statue,
#     Sir Lightweight in his muscle armour, Chicken Legs Chad)
#   - surface detail from bump maps: knurled bars, flecked rubber flooring, diamond tread plate, wood grain, turf
#   - lighting: a softbox studio environment for reflections, overhead area lights for pools of gym light,
#     AgX colour with a punchy look, and more samples
# Run: EGL_PLATFORM=surfaceless blender -b -P tools/gymgame.py -- <table|ramps|atlas> gym/art/geom.json out.png [px_per_unit]
import os, sys, math, random
from mathutils import Quaternion
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, 'bbgame.py')).read()
exec(compile(_src[:_src.index('\nlights()\nif WHAT')], 'bbgame.py', 'exec'))

# ---------------- palette ----------------
PAL.update({
 'chromeP': ('#eef0f6', .07, 1, 0, 0), 'steelD': ('#8d93a0', .3, 1, 0, 0), 'iron': ('#2a2b30', .55, .7, 0, 0), 'ironhot': ('#ff7a1a', .3, .2, .4, 2.6),
 'blk': ('#121216', .5, 0, .3, 0), 'board': ('#0b0c10', .25, 0, 1, 0), 'glassblk': ('#05070b', .04, 0, 1, 0), 'ink': ('#07080c', .4, 0, .5, 0),
 'rubberblk': ('#17171b', .62, 0, .15, 0), 'white': ('#ffffff', .3, 0, .8, .14), 'chalk': ('#f4f2ec', .9, 0, 0, .05),
 'kbody': ('#ff3dae', .32, 0, 1, .06), 'pRed': ('#e0262e', .45, 0, .5, .05), 'pBlue': ('#1f5fe0', .45, 0, .5, .05), 'pYel': ('#ffc21a', .45, 0, .5, .05), 'pGrn': ('#1fb04a', .45, 0, .5, .05), 'pWht': ('#ecebe6', .45, 0, .5, .05),
 'pRedH': ('#ff5a5f', .3, 0, .5, 2), 'pBlueH': ('#5f95ff', .3, 0, .5, 2), 'pYelH': ('#ffe14a', .3, 0, .5, 2), 'pGrnH': ('#5fff8a', .3, 0, .5, 2), 'pWhtH': ('#ffffff', .3, 0, .5, 2),
 'neonpink': ('#ff3dc8', .3, 0, 0, 3.2), 'neoncy': ('#3de8ff', .3, 0, 0, 3.2), 'neongreen': ('#4dff6a', .3, 0, 0, 2.8), 'neonred': ('#ff3a30', .3, 0, 0, 3.4), 'neonyel': ('#ffd83a', .3, 0, 0, 2.6),
 'insert': ('#16302a', .08, 0, 1, .08), 'inserttxt': ('#04140e', .3, 0, .5, 0), 'inserthot': ('#a8ff6a', .1, 0, 1, 2.2),
 'marble': ('#ddd6ca', .3, 0, .6, 0), 'laurel': ('#c9a23a', .25, .8, 0, .02), 'armor': ('#c9ceda', .18, 1, 0, 0), 'armord': ('#6e7584', .3, 1, 0, 0), 'plume': ('#e8263a', .5, 0, .3, .05),
 'feather': ('#f6f3ee', .55, 0, .3, .06), 'comb': ('#e3262f', .4, 0, .5, .05), 'beak': ('#ffb21a', .35, 0, .6, .05), 'leg': ('#ff9f1a', .4, 0, .5, .05), 'eyewhite': ('#ffffff', .15, 0, 1, .05), 'eye': ('#0d0710', .15, 0, 1, 0),
 'skin': ('#e9b48c', .5, 0, .2, .06), 'band': ('#ff3dc8', .45, 0, .3, .05), 'tank': ('#1f2025', .6, 0, .2, 0),
 'mat': ('#1d4fd6', .35, 0, .6, .04), 'matHot': ('#6fa0ff', .25, 0, .6, 1.6), 'stitch': ('#e8ecf6', .6, 0, 0, .1),
 'shake': ('#5a3420', .14, 0, 1, .03), 'shakeL': ('#8a5634', .2, 0, 1, .03), 'shaker': ('#1b1c22', .22, 0, 1, 0), 'shakerP': ('#ff3dc8', .3, 0, .8, .1),
 'powder': ('#ff7fe0', .85, 0, 0, .1), 'tubP': ('#ff2fb8', .3, 0, 1, .06), 'tubB': ('#111216', .3, 0, 1, 0),
 'belt': ('#16171b', .7, 0, 0, 0), 'alu': ('#b9bfca', .28, 1, 0, 0), 'ledred': ('#ff2a1a', .3, 0, 0, 2.8), 'console': ('#1a1c24', .3, .2, .7, 0),
 'tvframe': ('#15161c', .3, .4, .6, 0), 'siren': ('#ff2a20', .08, 0, 1, 1.4), 'flipwhite': ('#f9f9fb', .2, 0, 1, 0), 'fliprubber': ('#e8303a', .45, 0, .3, 0),
 'plunger': ('#e8303a', .25, 0, 1, .1), 'pearl': ('#ffffff', .1, .3, 1, .16), 'wire': ('#e8ecf8', .1, 1, 0, 0), 'collar': ('#e8303a', .35, .2, .6, .05),
 'yel': ('#ffd21a', .3, 0, .8, .15), 'phone': ('#141218', .2, 0, 1, 0), 'screen': ('#7fd8ff', .2, 0, 1, .9), 'mirror': ('#dfe8f2', .02, 1, 0, 0),
})

def bump_into(n, L, b, h, strength=.4, dist=.3):
    k = n.new('ShaderNodeBump'); k.inputs['Strength'].default_value = strength; k.inputs['Distance'].default_value = dist
    L.new(h, k.inputs['Height']); L.new(k.outputs['Normal'], b.inputs['Normal'])
def noise_of(n, L, vec, scale, detail=4, rough=.5):
    k = n.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = scale; k.inputs['Detail'].default_value = detail; k.inputs['Roughness'].default_value = rough
    L.new(vec, k.inputs['Vector']); return k.outputs['Fac']
def sstep(n, L, v, a, b):
    t = mth(n, L, 'MINIMUM', mth(n, L, 'MAXIMUM', mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', v, a), b - a), 0), 1)
    return mth(n, L, 'MULTIPLY', mth(n, L, 'MULTIPLY', t, t), mth(n, L, 'SUBTRACT', 3, mth(n, L, 'MULTIPLY', t, 2)))
def stripes(n, L, v, period, width): return mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', v, period)), width)

# ---------------- materials with surface detail ----------------
def knurl_steel():
    """Chrome bar with a knurled diamond grip: two crossing fine grooves as a bump map, a little darker in the grooves."""
    def build(n, L, sx, b):
        X, Y, Z = sx.outputs[0], sx.outputs[1], sx.outputs[2]
        a = mth(n, L, 'SINE', mth(n, L, 'MULTIPLY', mth(n, L, 'ADD', mth(n, L, 'ADD', X, Y), Z), 4.2))
        c = mth(n, L, 'SINE', mth(n, L, 'MULTIPLY', mth(n, L, 'SUBTRACT', mth(n, L, 'SUBTRACT', X, Y), Z), 4.2))
        h = mth(n, L, 'MULTIPLY', mth(n, L, 'MAXIMUM', a, 0), mth(n, L, 'MAXIMUM', c, 0))
        L.new(mix(n, L, h, '#8e94a2', '#f2f4f8'), b.inputs['Base Color']); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .16
        bump_into(n, L, b, h, .55, .25)
    return node_mat('knurl', build)
def iron_mat(hot=False):
    """Cast iron with a faint hammered texture."""
    def build(n, L, sx, b):
        tc = n.new('ShaderNodeTexCoord'); h = noise_of(n, L, tc.outputs['Object'], .6, 6, .6)
        if hot:
            L.new(mix(n, L, h, '#ff5a10', '#ffb84a'), b.inputs['Base Color']); L.new(mix(n, L, h, '#ff5a10', '#ffd06a'), b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 2.4; b.inputs['Roughness'].default_value = .3
        else:
            L.new(mix(n, L, h, '#1c1d22', '#34363e'), b.inputs['Base Color']); b.inputs['Metallic'].default_value = .55; b.inputs['Roughness'].default_value = .42
            b.inputs['Coat Weight'].default_value = .4; b.inputs['Coat Roughness'].default_value = .15
        bump_into(n, L, b, h, .5, .4)
    return node_mat('ironhot' if hot else 'iron', build)
def floor_gym(n, L, sx, b):
    """Commercial gym rubber: charcoal tiles with grey and blue EPDM flecks, dark seams, a clear coat over it all."""
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1); tc = n.new('ShaderNodeTexCoord')
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = .62; L.new(tc.outputs['Object'], vo.inputs['Vector'])
    sep = n.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'], sep.inputs[0])
    fleck = mth(n, L, 'MULTIPLY', mth(n, L, 'LESS_THAN', vo.outputs['Distance'], .3), mth(n, L, 'GREATER_THAN', sep.outputs[0], .45))
    grain = noise_of(n, L, tc.outputs['Object'], .9, 6, .65)
    col = mix(n, L, grain, '#17181c', '#25262c')
    tiles = mth(n, L, 'MULTIPLY', mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', X, 64)), 7.31)
    tiles = mth(n, L, 'FRACT', mth(n, L, 'ADD', tiles, mth(n, L, 'MULTIPLY', mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', wy, 64)), 3.17)))
    col = mix(n, L, mth(n, L, 'MULTIPLY', tiles, .35), col, '#2c2e36')
    fc = mix(n, L, mth(n, L, 'GREATER_THAN', sep.outputs[1], .7), '#646a78', '#2f68d8')
    col = mix(n, L, fleck, col, fc)
    seam = mth(n, L, 'MAXIMUM', stripes(n, L, X, 64, .012), stripes(n, L, wy, 64, .012))
    col = mix(n, L, seam, col, '#08080a')
    # pools of light from the overhead lamps are lit for real; here a soft vignette darkens the edges a touch
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .55; b.inputs['Coat Weight'].default_value = .7; b.inputs['Coat Roughness'].default_value = .06
    h = mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', fleck, .35), mth(n, L, 'SUBTRACT', mth(n, L, 'MULTIPLY', grain, .5), mth(n, L, 'MULTIPLY', seam, 1.2)))
    bump_into(n, L, b, h, .35, .3)
def turf_mat(n, L, sx, b):
    """Sled-push turf: green blades streaked along the lane, white yard lines across it."""
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1); tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3.2, .25, 1); L.new(tc.outputs['Object'], mp.inputs['Vector'])
    bl = noise_of(n, L, mp.outputs[0], 2.4, 3, .6); fine = noise_of(n, L, tc.outputs['Object'], 3, 4, .7)
    col = mix(n, L, bl, '#0f5a26', '#2fae4a'); col = mix(n, L, mth(n, L, 'MULTIPLY', fine, .4), col, '#0a3a18')
    yl = stripes(n, L, mth(n, L, 'ADD', wy, 1.5), 30, .07)
    col = mix(n, L, yl, col, '#f2f4ee')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .1
    bump_into(n, L, b, mth(n, L, 'ADD', bl, mth(n, L, 'MULTIPLY', fine, .5)), .6, .4)
def box_mat(n, L, sx, b):
    """CrushFit box floor: raw concrete with chalk smears and a hazard edge."""
    X, Y = sx.outputs[0], sx.outputs[1]; tc = n.new('ShaderNodeTexCoord')
    c1 = noise_of(n, L, tc.outputs['Object'], .08, 6, .6); c2 = noise_of(n, L, tc.outputs['Object'], .5, 4, .6)
    col = mix(n, L, c2, '#3a3b40', '#56575c')
    chalk = sstep(n, L, c1, .58, .7); col = mix(n, L, mth(n, L, 'MULTIPLY', chalk, .7), col, '#e8e6e0')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7; b.inputs['Coat Weight'].default_value = .4
    bump_into(n, L, b, c2, .4, .4)
def wood_mat(n, L, sx, b):
    """Lifting platform: oak boards running up the table with grain and a varnish coat."""
    X, Y = sx.outputs[0], sx.outputs[1]; tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, .08, 1); L.new(tc.outputs['Object'], mp.inputs['Vector'])
    gr = noise_of(n, L, mp.outputs[0], 3.2, 6, .55)
    ring = mth(n, L, 'FRACT', mth(n, L, 'MULTIPLY', gr, 6))
    plank = mth(n, L, 'FRACT', mth(n, L, 'MULTIPLY', mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', X, 12.6)), .618))
    col = mix(n, L, ring, '#b07a44', '#d6a46a'); col = mix(n, L, mth(n, L, 'MULTIPLY', plank, .35), col, '#8a5a30')
    seam = stripes(n, L, X, 12.6, .03); col = mix(n, L, seam, col, '#3a2410')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .35; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .04
    bump_into(n, L, b, mth(n, L, 'SUBTRACT', mth(n, L, 'MULTIPLY', ring, .3), seam), .3, .3)
def tread_mat(n, L, sx, b):
    """Diamond tread plate for the aprons: raised diagonal lozenges on brushed aluminium."""
    X, Y = sx.outputs[0], sx.outputs[1]; tc = n.new('ShaderNodeTexCoord')
    u = mth(n, L, 'MULTIPLY', mth(n, L, 'ADD', X, Y), .7071); v = mth(n, L, 'MULTIPLY', mth(n, L, 'SUBTRACT', X, Y), .7071)
    cu = mth(n, L, 'ABSOLUTE', mth(n, L, 'SUBTRACT', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', u, 9)), .5))
    cv = mth(n, L, 'ABSOLUTE', mth(n, L, 'SUBTRACT', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', v, 9)), .5))
    odd = mth(n, L, 'MODULO', mth(n, L, 'ADD', mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', u, 9)), mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', v, 9))), 2)
    a = mth(n, L, 'LESS_THAN', mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', cu, .35), cv), .2)
    c = mth(n, L, 'LESS_THAN', mth(n, L, 'ADD', cu, mth(n, L, 'MULTIPLY', cv, .35)), .2)
    lz = mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', a, odd), mth(n, L, 'MULTIPLY', c, mth(n, L, 'SUBTRACT', 1, odd)))
    br = noise_of(n, L, tc.outputs['Object'], .9, 2, .5)
    col = mix(n, L, br, '#7d838f', '#a9afba'); col = mix(n, L, mth(n, L, 'MULTIPLY', lz, .5), col, '#d9dde6')
    L.new(col, b.inputs['Base Color']); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = .3
    bump_into(n, L, b, lz, .8, .5)
def belt_mat(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]; r = stripes(n, L, X, 2.2, .4)
    L.new(mix(n, L, mth(n, L, 'MULTIPLY', r, .5), '#141519', '#22242a'), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8
    bump_into(n, L, b, r, .5, .3)

# ---------------- new modelling helpers ----------------
def lathe(prof, x, y, z, mat, n=64, sx=1, sy=1, rot=None, name='lathe'):
    """Revolve a profile [(radius, height), ...] (bottom to top) about a vertical axis; radius 0 closes the shape."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for r, h in prof:
        if r <= 1e-4: rings.append([bm.verts.new((0, 0, h))])
        else: rings.append([bm.verts.new((math.cos(a)*r*sx, math.sin(a)*r*sy, h)) for a in [i*2*math.pi/n for i in range(n)]])
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1: continue
        for i in range(n):
            j = (i + 1) % n
            if len(A) == 1: bm.faces.new([A[0], B[i], B[j]])
            elif len(B) == 1: bm.faces.new([A[i], A[j], B[0]])
            else: bm.faces.new([A[i], A[j], B[j], B[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me), mat); o.location = V(x, y, z)
    if rot: o.rotation_euler = rot
    return smooth(o)
def plate_prof(R, t, hub=.22, lip=.1):
    """Bumper plate: a rounded rim, a recessed face, a raised chrome-free hub ring and the bar hole."""
    return [(R*hub*.55, 0), (R, 0), (R + t*.12, t*.25), (R + t*.12, t*.75), (R, t), (R*(1 - lip), t), (R*(1 - lip*1.4), t*.82),
            (R*hub*1.4, t*.82), (R*hub*1.15, t*1.02), (R*hub*.75, t*1.02), (R*hub*.55, t*.7), (0, t*.7)]
def meta(name, mat, elems, res=.5):
    """Metaball sculpt: elems are ('b', x, y, z, r) balls, ('c', x1, y1, x2, y2, z, r) capsules and ('e', x, y, z, rx, ry, rz, ang) ellipsoids,
    sizes given as the visible radius of the element on its own; neighbours melt into each other."""
    K = 1.74
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.render_resolution = res*.6; mb.threshold = .6
    for e in elems:
        el = mb.elements.new()
        if e[0] == 'b': el.type = 'BALL'; el.co = V(e[1], e[2], e[3]); el.radius = e[4]*K
        elif e[0] == 'c':
            _, x1, y1, x2, y2, z, r = e; el.type = 'CAPSULE'; el.co = V((x1 + x2)/2, (y1 + y2)/2, z); el.radius = r*K
            el.size_x = math.hypot(x2 - x1, y2 - y1)/2/K
            el.rotation = Quaternion((0, 0, 1), math.atan2(-(y2 - y1), x2 - x1))
        else:
            _, x, y, z, rx, ry, rz, ang = e; r = max(rx, ry, rz); el.type = 'ELLIPSOID'; el.co = V(x, y, z); el.radius = r*K
            el.size_x, el.size_y, el.size_z = rx/r, ry/r, rz/r; el.rotation = Quaternion((0, 0, 1), -ang)
    o = link(bpy.data.objects.new(name, mb), mat); return o
def hexagon(r): return [(math.cos(a)*r, math.sin(a)*r) for a in [i*math.pi/3 + math.pi/6 for i in range(6)]]
def label(s, x, y, size, mat='white', rot=0, z=.1, italic=False, depth=.25, ol=.12):
    return text(s, x, y, z, size, mat, rot=rot, italic=italic, depth=depth, outline='ink', ol=ol)

# ---------------- lights and render ----------------
def lights():
    sun(2.6, (-30, -26, 0), (1, .95, .88), 7)          # warm key from the upper left of the screen
    sun(.7, (34, 30, 0), (.62, .78, 1), 18)             # cool fill from the lower right
    for e, rot, col in ((1.4, (0, -78, 0), (1, .62, .9)), (1.2, (0, 78, 0), (.45, .85, 1)), (.7, (78, 0, 0), (1, .85, .6))):
        Lt = bpy.data.lights.new('rim', 'SUN'); Lt.energy = e; Lt.color = col; Lt.use_shadow = False
        o = bpy.data.objects.new('rim', Lt); COL.objects.link(o); o.rotation_euler = [R(a) for a in rot]
    if WHAT == 'table':
        # overhead gym lights: three long softboxes, so the floor has pools of light and the chrome picks up long highlights
        for y in (60, 330, 600):
            A = bpy.data.lights.new('lamp', 'AREA'); A.shape = 'RECTANGLE'; A.size = 300; A.size_y = 40; A.energy = 1.2e6; A.color = (1, .97, .92); A.specular_factor = 0
            A.use_contact_shadow = True
            o = bpy.data.objects.new('lamp', A); COL.objects.link(o); o.location = V(230, y, 260)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; n = nt.nodes; Lk = nt.links; bg = n['Background']
    tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Generated'], sx.inputs[0])
    z = sx.outputs[2]; x = sx.outputs[0]
    def band(v, a, b): return mth(n, Lk, 'MULTIPLY', mth(n, Lk, 'GREATER_THAN', v, a), mth(n, Lk, 'LESS_THAN', v, b))
    base = mix(n, Lk, mth(n, Lk, 'MAXIMUM', z, 0), '#3a3c48', '#24252e')
    s1 = mth(n, Lk, 'MULTIPLY', band(z, .22, .36), 5.5); s2 = mth(n, Lk, 'MULTIPLY', band(z, .55, .62), 2.6)
    s3 = mth(n, Lk, 'MULTIPLY', mth(n, Lk, 'MULTIPLY', band(z, .05, .5), mth(n, Lk, 'LESS_THAN', x, -.55)), 3.4)
    s4 = mth(n, Lk, 'MULTIPLY', mth(n, Lk, 'MULTIPLY', band(z, .05, .5), mth(n, Lk, 'GREATER_THAN', x, .6)), 2.6)
    col = mix(n, Lk, mth(n, Lk, 'MINIMUM', mth(n, Lk, 'ADD', s1, s2), 1), base, '#f6f8ff')
    col = mix(n, Lk, mth(n, Lk, 'MINIMUM', s3, 1), col, '#ff7ad8'); col = mix(n, Lk, mth(n, Lk, 'MINIMUM', s4, 1), col, '#6ae8ff')
    k = mth(n, Lk, 'ADD', 1, mth(n, Lk, 'ADD', s1, mth(n, Lk, 'ADD', s2, mth(n, Lk, 'ADD', s3, s4))))
    Lk.new(col, bg.inputs[0]); Lk.new(mth(n, Lk, 'MULTIPLY', k, .8), bg.inputs[1])
def render(transparent):
    sc.render.engine = 'BLENDER_EEVEE'; e = sc.eevee; e.taa_render_samples = int(os.environ.get('SAMPLES', 128))
    e.use_gtao = True; e.gtao_distance = 8; e.gtao_factor = 1.4; e.gtao_quality = .6; e.use_gtao_bent_normals = True
    e.use_ssr = True; e.use_ssr_refraction = False; e.ssr_quality = .6; e.ssr_max_roughness = .6
    e.use_bloom = not transparent; e.bloom_intensity = .04; e.bloom_threshold = 1.1; e.bloom_radius = 5; e.bloom_knee = .6
    e.use_soft_shadows = True; e.shadow_cascade_size = '4096'; e.use_shadow_high_bitdepth = True; e.shadow_cube_size = '2048'
    sc.render.film_transparent = transparent
    try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
    except TypeError: sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'
    sc.view_settings.exposure = float(os.environ.get('EXPOSURE', .25))
    sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)

# ---------------- characters (sculpted reliefs lying on the playfield, front view) ----------------
def aesthetic_prince():
    """An original marble statue in the arms-out aesthetic pose: V-taper, wide shoulders, laurel crown."""
    E = [('e', 0, -2, 6, 13, 15, 7, 0),                                    # chest / ribcage
         ('e', 0, 13, 5, 8.5, 9, 5.5, 0),                                   # waist
         ('e', -6, -5, 8.5, 6.6, 5, 3.5, .15), ('e', 6, -5, 8.5, 6.6, 5, 3.5, -.15),   # pecs
         ('b', -15.5, -11, 7, 5.8), ('b', 15.5, -11, 7, 5.8),              # delts
         ('e', 0, -15, 5, 7, 5, 4, 0),                                      # traps
         ('c', -16, -10, -29, -2, 6, 4.4), ('c', 16, -10, 29, -2, 6, 4.4),  # upper arms out and down
         ('b', -24, -6.5, 7.5, 4.2), ('b', 24, -6.5, 7.5, 4.2),            # biceps peaks
         ('c', -29, -2, -37, -13, 5.5, 3.2), ('c', 29, -2, 37, -13, 5.5, 3.2),  # forearms up, palms open
         ('b', -38, -15, 5, 3.2), ('b', 38, -15, 5, 3.2),
         ('c', 0, -18, 0, -22, 5, 3.6), ('b', 0, -28, 6, 6.6),            # neck, head
         ('e', -4.5, 8, 7.5, 3.4, 2.6, 2, 0), ('e', 4.5, 8, 7.5, 3.4, 2.6, 2, 0), ('e', -4.5, 13, 7, 3.3, 2.4, 1.8, 0), ('e', 4.5, 13, 7, 3.3, 2.4, 1.8, 0),  # abs
         ('e', 0, 22, 4.5, 9, 4, 4, 0),                                     # hips
         ('c', -5, 24, -8, 40, 5, 5.2), ('c', 5, 24, 8, 40, 5, 5.2),        # legs (he does not skip leg day)
         ('c', -8, 40, -8, 52, 4.5, 3.4), ('c', 8, 40, 8, 52, 4.5, 3.4)]
    o = [meta('mbPrince', 'marble', E, .45)]
    for k in range(7):                                                      # laurel crown
        a = math.pi + .3 + k*(math.pi - .6)/6; o.append(sphere(math.cos(a)*7, -28 + math.sin(a)*7, 9, 1.9, 'laurel', (1.5, .8, .5), 16))
    for sx in (-2.4, 2.4): o.append(sphere(sx, -28.5, 11.8, .9, 'ink', (1, .7, .3), 12))
    o.append(rbox(0, 56, 0, 30, 6, 4, 'marble', 1.2))                       # plinth
    return o
def sir_lightweight():
    """An original knight in muscle armour pressing a loaded barbell overhead."""
    E = [('e', 0, 0, 6, 14, 14, 7, 0), ('e', 0, 14, 5, 9, 8, 5, 0),
         ('e', -6.5, -3, 9, 7, 5.5, 3.5, .1), ('e', 6.5, -3, 9, 7, 5.5, 3.5, -.1),
         ('b', -17, -9, 7.5, 6.6), ('b', 17, -9, 7.5, 6.6),
         ('c', -18, -10, -25, -24, 7, 5), ('c', 18, -10, 25, -24, 7, 5),     # upper arms up
         ('b', -23, -17, 9, 4.6), ('b', 23, -17, 9, 4.6),
         ('c', -25, -24, -24, -38, 6.5, 3.8), ('c', 25, -24, 24, -38, 6.5, 3.8),
         ('e', 0, 24, 4.5, 10, 4.5, 4, 0),
         ('c', -6, 26, -11, 44, 5, 6), ('c', 6, 26, 11, 44, 5, 6)]
    o = [meta('mbKnight', 'armor', E, .45)]
    o.append(lathe([(0, 0), (6.4, 0), (7.2, 3), (7, 7), (5, 9.6), (0, 10.2)], 0, -20, 3, 'armord', 48, 1, 1.15))   # helmet
    o.append(rbox(0, -20.5, 12.8, 9.6, 1.5, .6, 'ink', .3))                                                          # visor slit
    o.append(tube([(0, -30, 13), (2, -35, 13.5), (6, -38, 12)], 2.2, 'plume', taper=[1, .8, .3]))
    o.append(tube([(-46, -40, 9), (46, -40, 9)], 1.3, knurl_steel(), res=6))                                         # the bar
    for sxn in (-1, 1):
        for k, (r, mat) in enumerate(((11, 'pRed'), (9, 'pBlue'))):
            o.append(lathe(plate_prof(r, 3), sxn*(36 + k*3.4), -40, 9, mat, 48, rot=(0, math.pi/2, 0)))
        o.append(tube([(sxn*42.6, -40, 9), (sxn*46, -40, 9)], 1.8, 'chromeP', res=6))
    for sxn in (-1, 1): o.append(sphere(sxn*24, -40, 10, 3.2, 'armord', (1, 1.2, .6), 16))   # gauntlets on the bar
    return o
def chicken_legs_chad():
    """An original rooster bro: a huge chest and arms, and the skinniest legs in the gym."""
    E = [('e', 0, 0, 7, 16, 14, 8, 0), ('e', 0, 12, 6, 11, 8, 6, 0),
         ('e', -7, -2, 10, 8, 6.5, 4, .1), ('e', 7, -2, 10, 8, 6.5, 4, -.1),
         ('b', -18, -6, 8, 7.4), ('b', 18, -6, 8, 7.4),
         ('c', -19, -6, -28, 4, 7.5, 5.4), ('c', 19, -6, 28, 4, 7.5, 5.4),     # wing-arms flexing
         ('b', -26, -2, 9.5, 5.8), ('b', 26, -2, 9.5, 5.8),
         ('c', -28, 4, -26, -12, 7, 4.2), ('c', 28, 4, 26, -12, 7, 4.2),
         ('b', 0, -19, 7, 7.5)]
    o = [meta('mbChad', 'feather', E, .45)]
    for k, (x, y, r) in enumerate(((-3, -28, 3), (1, -30, 3.4), (5, -28, 2.8))): o.append(sphere(x, y, 9, r, 'comb', (1, 1, .6), 20))
    o.append(prism([(-2, -17), (5, -16), (-2, -13)], 9, 3, 'beak', .6))
    o.append(sphere(-1, -14, 8, 2.2, 'comb', (1, 1.4, .5), 16))
    for sxn in (-1, 1):
        o.append(sphere(sxn*3, -21, 13.5, 2, 'eyewhite', (1, 1, .5), 16)); o.append(sphere(sxn*3.4, -21, 14.6, .9, 'eye', (1, 1, .4), 12))
    o.append(tube([(-6, -24.5, 15), (-1, -23.5, 15)], .55, 'ink')); o.append(tube([(1, -23.5, 15), (6, -24.5, 15)], .55, 'ink'))   # determined brows
    for sxn in (-1, 1):
        o.append(tube([(sxn*4, 18, 6), (sxn*4.6, 32, 5), (sxn*4.2, 44, 4)], .75, 'leg', res=4))        # the legs. that's it. that's the joke.
        for d in (-1, 0, 1): o.append(tube([(sxn*4.2, 44, 4), (sxn*4.2 + d*3.4, 48.5, 3.5)], .6, 'leg', res=3))
    o.append(rbox(0, 5, 14.2, 12, 4, .6, 'band', .5)); o += text('PECS', 0, 5, 14.6, 3.2, 'white', depth=.2)
    return o

# ---------------- the table: an "aesthetic" vaporwave gym poster ----------------
def floor_vapor(n, L, sx, b):
    """The playfield is one big vaporwave poster: a night sky with stars above the horizon, a glowing grid floor below it
    whose lines get further apart toward the player, like a floor in perspective."""
    H = GEOM['POSTER']['horizon']
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1); tc = n.new('ShaderNodeTexCoord')
    d = mth(n, L, 'SUBTRACT', wy, H); below = mth(n, L, 'GREATER_THAN', d, 0); dp = mth(n, L, 'MAXIMUM', d, 0)
    t = mth(n, L, 'MINIMUM', mth(n, L, 'MAXIMUM', mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', wy, 30), H - 30), 0), 1)
    sky = mix(n, L, t, '#120726', '#3a1258'); sky = mix(n, L, sstep(n, L, t, .55, 1), sky, '#a8307e')
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = .16; L.new(tc.outputs['Object'], vo.inputs['Vector'])
    star = mth(n, L, 'MULTIPLY', mth(n, L, 'LESS_THAN', vo.outputs['Distance'], .045), mth(n, L, 'SUBTRACT', 1, below))
    grain = noise_of(n, L, tc.outputs['Object'], .7, 4, .6)
    ground = mix(n, L, grain, '#0c0820', '#170d32')
    hl = mth(n, L, 'MULTIPLY', stripes(n, L, mth(n, L, 'ADD', mth(n, L, 'POWER', dp, .5), 1.5), 1.9, .045), below)
    u = mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', X, 218), mth(n, L, 'ADD', dp, 36))
    vl = mth(n, L, 'MULTIPLY', stripes(n, L, mth(n, L, 'ADD', u, 50.01), .32, .018), below)
    col = mix(n, L, below, sky, ground)
    col = mix(n, L, star, col, '#ffffff'); col = mix(n, L, hl, col, '#ff4fd0'); col = mix(n, L, vl, col, '#43e6ff')
    em = mix(n, L, below, mix(n, L, t, '#05020c', '#3a0e34'), '#000000')
    em = mix(n, L, star, em, '#ffffff'); em = mix(n, L, hl, em, '#ff3dc8'); em = mix(n, L, vl, em, '#2fd8ff')
    L.new(col, b.inputs['Base Color']); L.new(em, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0
    b.inputs['Roughness'].default_value = .4; b.inputs['Coat Weight'].default_value = .8; b.inputs['Coat Roughness'].default_value = .05
    bump_into(n, L, b, mth(n, L, 'MULTIPLY', grain, .4), .2, .3)
def track_mat(n, L, sx, b):
    """CARDIO: a red running track with white lane lines along it."""
    X, Y = sx.outputs[0], sx.outputs[1]; tc = n.new('ShaderNodeTexCoord')
    gr = noise_of(n, L, tc.outputs['Object'], 2.6, 4, .7)
    col = mix(n, L, gr, '#9a2a1e', '#c8402a')
    ln = stripes(n, L, mth(n, L, 'SUBTRACT', X, GEOM['XL'] + .5), 11.8, .07)
    col = mix(n, L, ln, col, '#f2f0ea')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8; b.inputs['Coat Weight'].default_value = .3
    bump_into(n, L, b, gr, .5, .3)
def box_vapor(n, L, sx, b):
    """CRUSHFIT: a chalky box floor washed purple by the neon."""
    tc = n.new('ShaderNodeTexCoord')
    c1 = noise_of(n, L, tc.outputs['Object'], .08, 6, .6); c2 = noise_of(n, L, tc.outputs['Object'], .5, 4, .6)
    col = mix(n, L, c2, '#2a1f3e', '#40325a'); col = mix(n, L, mth(n, L, 'MULTIPLY', sstep(n, L, c1, .58, .7), .6), col, '#e6dcf0')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7; b.inputs['Coat Weight'].default_value = .4
    bump_into(n, L, b, c2, .4, .4)
PAL.update({'sun0': ('#ffb02a', .3, 0, .6, .45), 'sun1': ('#ff8a2a', .3, 0, .6, .45), 'sun2': ('#ff5a3a', .3, 0, .6, .45), 'sun3': ('#ff3a6a', .3, 0, .6, .45),
            'sun4': ('#f02a90', .3, 0, .6, .45), 'sun5': ('#c41aa8', .3, 0, .6, .45),
            'palm': ('#1a0b2a', .5, 0, .3, 0), 'plateY': ('#ffc21a', .35, 0, .6, .35), 'plinth': ('#e8e0f2', .3, 0, .7, .02), 'collar': ('#ff3dc8', .35, .2, .6, .3)})
def vapor_sun(cx, cy, r):
    """A striped synthwave sun sitting on the horizon: slices of the top half, the gaps growing toward the horizon."""
    bands = [(0, .30), (.34, .52), (.56, .68), (.73, .82), (.87, .93), (.96, 1.0)]
    for k, (a, b) in enumerate(bands):
        ya, yb = cy - r + a*r, cy - r + b*r; pts = []
        for i in range(17):
            y = ya + (yb - ya)*i/16; pts.append((cx + math.sqrt(max(r*r - (cy - y)**2, 0)), y))
        pts += [(2*cx - x, y) for x, y in reversed(pts)]
        prism(pts, .02, .3, 'sun%d' % k, .1)
def palm(x, y, s=1, lean=0):
    """A palm tree silhouette: a curved trunk and drooping fronds."""
    tr = [(x + s*(lean*i*i*.03), y - s*i*5.2, .3) for i in range(9)]; tube(tr, 1.6*s, 'palm', taper=[1 - i*.07 for i in range(9)])
    tx, ty = tr[-1][0], tr[-1][1]
    for k in range(7):
        a = -math.pi/2 + (k - 3)*.52; pts = []
        for j in range(8):
            r_ = j*3.4*s; droop = j*j*.16*s
            pts.append((tx + math.cos(a)*r_, ty + math.sin(a)*r_ + droop, .5))
        tube(pts, 1.5*s, 'palm', taper=[1, 1.15, 1.1, .95, .8, .6, .4, .2])
THEME = os.environ.get('GYM_THEME', 'vapor')
ACC = {'vapor': 'neonpink', 'commercial': 'neoncy', 'dungeon': 'neonred', 'box': 'neonyel', 'temple': 'laurel'}[THEME]
if THEME != 'vapor': PAL['collar'] = (PAL[ACC][0], .35, .2, .6, .05)
def floor_concrete(n, L, sx, b):
    """Powerlifting dungeon: raw concrete, chalk smears, a few oil stains."""
    tc = n.new('ShaderNodeTexCoord'); c1 = noise_of(n, L, tc.outputs['Object'], .05, 6, .6); c2 = noise_of(n, L, tc.outputs['Object'], .35, 5, .65)
    c3 = noise_of(n, L, tc.outputs['Object'], .02, 3, .5)
    col = mix(n, L, c2, '#3c3d42', '#5e5f64'); col = mix(n, L, mth(n, L, 'MULTIPLY', sstep(n, L, c3, .62, .7), .6), col, '#1c1c20')
    col = mix(n, L, mth(n, L, 'MULTIPLY', sstep(n, L, c1, .6, .7), .75), col, '#ecebe6')
    X, Y = sx.outputs[0], sx.outputs[1]; seam = mth(n, L, 'MAXIMUM', stripes(n, L, X, 120, .006), stripes(n, L, mth(n, L, 'MULTIPLY', Y, -1), 120, .006))
    col = mix(n, L, seam, col, '#202024')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .75; b.inputs['Coat Weight'].default_value = .2
    bump_into(n, L, b, mth(n, L, 'SUBTRACT', c2, seam), .45, .4)
def floor_turf(n, L, sx, b): turf_mat(n, L, sx, b)
def floor_hardwood(n, L, sx, b):
    """Old-school iron temple: honey maple boards running across the table."""
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1); tc = n.new('ShaderNodeTexCoord')
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.08, 1.6, 1); L.new(tc.outputs['Object'], mp.inputs['Vector'])
    gr = noise_of(n, L, mp.outputs[0], 3.2, 6, .55); ring = mth(n, L, 'FRACT', mth(n, L, 'MULTIPLY', gr, 6))
    plank = mth(n, L, 'FRACT', mth(n, L, 'MULTIPLY', mth(n, L, 'FLOOR', mth(n, L, 'DIVIDE', wy, 10)), .618))
    col = mix(n, L, ring, '#c48a4e', '#e2b27a'); col = mix(n, L, mth(n, L, 'MULTIPLY', plank, .4), col, '#9a6232')
    seam = stripes(n, L, wy, 10, .05); col = mix(n, L, seam, col, '#4a2c14')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .3; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
    bump_into(n, L, b, mth(n, L, 'SUBTRACT', mth(n, L, 'MULTIPLY', ring, .3), seam), .3, .3)
def stage_mat(n, L, sx, b): L.new(mix(n, L, .5, '#8a1a1a', '#b8262a'), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
FLOORS = {'vapor': floor_vapor, 'commercial': floor_gym, 'dungeon': floor_concrete, 'box': floor_turf, 'temple': floor_hardwood}
def dumbbell(x, y, r=4.2, L=14, mat='rubberblk', rot=0):
    c, s_ = math.cos(rot), math.sin(rot); P = lambda u: (x + c*u, y + s_*u)
    tube([(*P(-L/2), r), (*P(L/2), r)], 1.1, 'chromeP', res=5)
    for u in (-L/2, L/2): px, py = P(u); prism([(px + xx*.55, py + yy) for xx, yy in hexagon(r)], 0, r*2, mat, 1.2, 3)
def chalk_print(x, y, s=1, rot=0):
    pts = [(-2.6, 1), (-3.6, -5), (-1.6, -6.6), (0, -7.2), (1.6, -6.4), (3.4, -4.4), (3, 2), (0, 4)]
    c, sn = math.cos(rot), math.sin(rot)
    prism([(x + (px*c - py*sn)*s, y + (px*sn + py*c)*s) for px, py in pts], .05, .2, 'chalk', .3)
def hazard(x0, y0, x1, y1, w=5):
    """Black and yellow hazard tape from (x0,y0) to (x1,y1)."""
    L_ = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0)/L_, (y1 - y0)/L_; nx, ny = -uy*w/2, ux*w/2; n_ = int(L_/5)
    for i in range(n_):
        a, b2 = i*L_/n_, (i + 1)*L_/n_; sk = 2.5
        pts = [(x0 + ux*a + nx, y0 + uy*a + ny), (x0 + ux*b2 + nx, y0 + uy*b2 + ny), (x0 + ux*(b2 - sk) - nx, y0 + uy*(b2 - sk) - ny), (x0 + ux*(a - sk) - nx, y0 + uy*(a - sk) - ny)]
        prism(pts, .05, .25, 'yel' if i % 2 else 'blk', 0)
def decor_vapor(g, P, H, O, OR):
    vapor_sun(*P['sun']); tube([(O['x'] + 1, H, .4), (OR['x'] - 1, H, .4)], .7, 'neonpink', res=3)
    palm(100, H - 2, 1.05, -1); palm(374, H - 2, .95, 1)
    label('A E S T H E T I C', 218, 112, 5.2, 'neoncy', italic=True, z=.2, ol=.1)
def decor_commercial(g, P, H, O, OR):
    # a green sled-turf lane up the middle, a dumbbell rack under the top lanes, mirrors on the walls
    if not FLOW: rbox(218, 108, 0, 150, 12, 2.4, 'blk', .8)
    for k in range(0 if FLOW else 8): dumbbell(152 + k*19, 108, 3.6, 10, ['pRed', 'pBlue', 'pYel', 'pGrn', 'pWht', 'rubberblk', 'pRed', 'pBlue'][k], math.pi/2)
    for x0 in (62, 376): rbox(x0, 196, 0, 6, 70, 2, 'chromeP', .8); rbox(x0, 196, 1.8, 4, 66, .3, 'mirror', .2)
    if not FLOW: label('PLANET CHILLNESS', 218, 228, 6.4, 'neoncy', italic=True, z=.2)
    sx_, sy_ = P['statue']; rbox(sx_, sy_ + 30, 0, 34, 8, 3, 'plinth', 1)
def decor_dungeon(g, P, H, O, OR):
    # an oak lifting platform in the middle, chalk everywhere, hazard tape, iron plates stacked on the floor, a chain
    px0, px1, py0, py1 = 146, 290, 236, 330
    prism([(176, py0), (260, py0), (260, py1), (176, py1)], 0, .4, node_mat('wood', wood_mat), .2)
    for a0, a1 in ((px0, 176), (260, px1)): rbox((a0 + a1)/2, (py0 + py1)/2, 0, a1 - a0, py1 - py0, .35, 'rubberblk', .2)
    tube([(px0, py0, .6), (px1, py0, .6), (px1, py1, .6), (px0, py1, .6)], .7, 'steelD', cyclic=True, res=3)
    for (x0, y0, x1, y1) in ((70, 380, 140, 380), (296, 380, 366, 380), (150, 600, 286, 600)): hazard(x0, y0, x1, y1)
    rnd = random.Random(7)
    for k in range(22): chalk_print(rnd.uniform(70, 370), rnd.uniform(130, 590), rnd.uniform(.6, 1.1), rnd.uniform(0, 6.3))
    for x, y in ((80, 150), (360, 150)):
        for k in range(4): lathe(plate_prof(13 - k*.4, 2.4), x, y, k*2.5, iron_mat(), 48)
    for k in range(9): tube(ellipse_pts(92 + k*6.2, 548 - k*1, 3.2, 2, 1.2, 16), .8, 'steelD', cyclic=True)
    label('NO EGO LIFTING', 218, 228, 7, 'neonred', italic=True, z=.2)
    label('CHALK IS MANDATORY', 218, 346, 4.6, 'white', z=.2)
def decor_box(g, P, H, O, OR):
    # CrushFit box: the whole floor is turf; a whiteboard WOD, plyo boxes, wall balls, rings, painted lanes
    rbox(96, 176, 0, 56, 70, 2.6, 'chromeP', .8); rbox(96, 176, 2.4, 52, 66, .3, 'white', .2)
    for i, ln in enumerate(['WOD: "BRUHGAN"', '21-15-9', 'burpees', 'wall balls', 'flipper flips', 'for time']):
        text(ln, 96, 150 + i*10, 2.8, 4.6 if i else 4.2, 'neonred' if i == 0 else 'ink', depth=.1)
    for k, (x, y, h) in enumerate(((330, 140, 9), (352, 160, 7), (322, 168, 5))): rbox(x, y, 0, 18, 14, h, node_mat('ply%d' % k, wood_mat), .6)
    for x, y, m in ((352, 214, 'pRed'), (334, 222, 'pBlue'), (360, 232, 'pYel')): sphere(x, y, 5, 6, m, (1, 1, .8), 32)
    for x in (200, 236): tube(ellipse_pts(x, 236, 6, 6, 1, 32), 1.3, 'steelD', cyclic=True)
    for yy in range(140, 600, 60): rbox(218, yy, .1, 150, 1.6, .2, 'white', .1)
    label('CRUSHFIT', 218, 330, 12, 'yel', italic=True, z=.2); text('3, 2, 1, GO', 218, 344, .2, 4, 'white', depth=.1)
def decor_temple(g, P, H, O, OR):
    # old-school iron temple: a posing stage with gold trim, red rubber mats, gold trophies
    disc(218, 300, 0, 72, 2.4, 'board', 1, 96, 1, .62); disc(218, 300, 2.4, 66, .3, node_mat('stage', stage_mat), .2, 96, 1, .56)
    tube(ellipse_pts(218, 300, 72, 44.6, 2.6, 96), 1.2, 'laurel', cyclic=True)
    label('MR. BRUHNIVERSE', 218, 300, 8.6, 'laurel', italic=True, z=3)
    for x0, x1 in ((64, 136), (300, 372)): rbox((x0 + x1)/2, 470, 0, x1 - x0, 64, .3, 'pRed', .2)
    for x, y, s_ in ((78, 160, 1), (360, 160, .85)):
        lathe([(0, 0), (8*s_, 0), (8*s_, 3*s_), (3*s_, 4*s_), (2*s_, 10*s_), (7*s_, 16*s_), (7*s_, 22*s_), (0, 22*s_)], x, y, 0, 'laurel', 48)
    text('since 1977', 218, 330, 2.8, 4, 'laurel', italic=True, depth=.1)
DECOR = {'vapor': decor_vapor, 'commercial': decor_commercial, 'dungeon': decor_dungeon, 'box': decor_box, 'temple': decor_temple}
LAYOUT = os.environ.get('GYM_LAYOUT', '')
def stepper(cx, y0, y1, w=34):
    """A stair stepper standing up the table: frame, a stack of moving steps, handrails, console at the top."""
    rbox(cx, (y0 + y1)/2, 0, w + 8, y1 - y0 + 6, 1.6, 'blk', .8)
    n = 7; hstep = (y1 - y0)/n
    for k in range(n):
        yy = y0 + hstep*(k + .5); rbox(cx, yy, 1.6, w, hstep - 1.4, 1.2 + k*.55, 'rubberblk', .4)
        rbox(cx, yy - hstep/2 + 1.4, 1.6 + 1.2 + k*.55, w, 1.2, .3, 'yel', .1)
    for sx_ in (-1, 1):
        x = cx + sx_*(w/2 + 6); tube([(x, y1 + 2, 1), (x, y0 + 8, 14), (x, y0 - 4, 14)], 1.4, 'chromeP', res=5)
    rbox(cx, y0 - 8, 0, w + 12, 12, 8, 'console', 1.4); rbox(cx, y0 - 9, 8, w, 7, .3, 'glassblk', .2)
    text('FLOOR 12', cx, y0 - 9, 8.4, 3.4, 'ledred', depth=.1)
    for yy in (y0 + 20, y0 + 44, y0 + 68):
        for sx_ in (-1, 1): prism([(cx + sx_*(w/2 + 16) + x*.5, yy + y*.5) for x, y in ARROW], .2, .4, 'neoncy', .1)
def treadmill_v(cx, y0, y1, w=30):
    """A treadmill turned to run up the table: belt, side rails, rollers, console at the bottom with a big SPEED button."""
    rbox(cx, (y0 + y1)/2, 0, w, y1 - y0, .3, node_mat('beltV', belt_mat), .1)
    for xx in (cx - w/2 - 3, cx + w/2 + 3): rbox(xx, (y0 + y1)/2, 0, 5, y1 - y0 + 10, 1.6, 'alu', .7)
    for yy in (y0 - 1.5, y1 + 1.5): tube([(cx - w/2, yy, 1), (cx + w/2, yy, 1)], 1.6, 'chromeP', res=5)
    for yy in range(int(y0) + 14, int(y1) - 6, 22): prism([(cx + x*.7, yy + y*.7) for x, y in ARROW], .4, .4, 'neoncy', .1)
    rbox(cx, y1 + 13, 0, w + 14, 16, 3, 'console', 1.4); rbox(cx - 6, y1 + 13, 3, 14, 8, .3, 'glassblk', .2)
    text('12.0', cx - 6, y1 + 13, 3.4, 4, 'ledred', depth=.1); disc(cx + 11, y1 + 13, 3, 4, 1.2, 'neonred', .3)
    text('SPEED', cx + 11, y1 + 24, .2, 2.8, 'white', depth=.1)
def tv(x, y, w, h, msg=None):
    rbox(x, y, 0, w + 8, h + 8, 2.4, 'tvframe', 1.2); rbox(x, y, 2.2, w, h, .4, 'glassblk', .2)
    tube([(x - w/2 - 4, y - h/2 - 4, 2.8), (x + w/2 + 4, y - h/2 - 4, 2.8), (x + w/2 + 4, y + h/2 + 4, 2.8), (x - w/2 - 4, y + h/2 + 4, 2.8)], .8, ACC, cyclic=True, res=3)
    if msg: text(msg, x, y, 2.7, 5, 'neonyel', depth=.1)
def pr_bay(cx, cy, w=120, h=56, title='PR CHALLENGE', marks=('135', '225', '315')):
    """The challenge section: an oak platform with a loaded bar on J-hooks and three weight lights to climb."""
    rbox(cx, cy, 0, w + 6, h + 6, .3, 'rubberblk', .3); prism([(cx - w/4, cy - h/2), (cx + w/4, cy - h/2), (cx + w/4, cy + h/2), (cx - w/4, cy + h/2)], 0, .45, node_mat('woodPR', wood_mat), .2)
    for x0, x1 in ((cx - w/2, cx + w/2), ): hazard(x0, cy - h/2 - 4, x1, cy - h/2 - 4)
    tube([(cx - w/2 + 10, cy - 6, 10), (cx + w/2 - 10, cy - 6, 10)], 1.2, knurl_steel(), res=6)
    for sxn in (-1, 1):
        for k, (r, mat) in enumerate(((11, 'pRed'), (10, 'pRed'), (8.5, 'pBlue'))): lathe(plate_prof(r, 2.4), cx + sxn*(w/2 - 18 + k*2.6), cy - 6, 10, mat, 40, rot=(0, math.pi/2, 0))
        rbox(cx + sxn*(w/2 - 30), cy - 6, 0, 5, 5, 11, 'blk', .6)
    for i, m in enumerate(marks):
        x = cx - 30 + i*30; disc(x, cy + 14, 0, 6.5, .8, 'insert', .2); tube(ellipse_pts(x, cy + 14, 8, 8, .6, 32), .5, ACC, cyclic=True)
        text(m, x, cy + 14, .9, 3.4, 'white', depth=.1)
    label(title, cx, cy - h/2 - 13, 6.6, 'neonred', italic=True, z=.2)
def centre_stepper(g):
    stepper(218, 300, 392); label("WE'RE ALL GONNA", 150, 330, 4.6, 'white', italic=True, z=.2, rot=-math.pi/2); label('MAKE IT BRUH', 286, 340, 5.4, 'neonyel', italic=True, z=.2, rot=math.pi/2)
    pr_bay(218, 448, 124, 52)
def centre_tread_up(g):
    treadmill_v(218, 300, 386); tv(218, 456, 110, 30, 'TODAY: LEG DAY')
    label("WE'RE ALL GONNA", 218, 486, 6, 'white', italic=True, z=.2)
    # the challenge section: a lit ring of five challenge stars on the floor either side of the treadmill
    for side in (-1, 1):
        x = 218 + side*52; rbox(x, 344, 0, 34, 70, .3, 'rubberblk', .3)
        for k in range(3): prism(star_pts(x, 316 + k*22, 6.5, 2.8), 0, .5, 'insert', .2); tube(ellipse_pts(x, 316 + k*22, 8.5, 8.5, .4, 32), .45, ACC, cyclic=True)
    label('CHALLENGE', 166, 300, 4.4, 'neonred', italic=True, z=.2); label('MODE', 270, 300, 4.4, 'neonred', italic=True, z=.2)
def centre_tread_rev(g):
    TR = g['TREAD']; tx0, tx1, ty0, ty1 = TR['x0'], TR['x1'], TR['y0'], TR['y1']
    rbox((tx0 + tx1)/2, (ty0 + ty1)/2, 0, tx1 - tx0, ty1 - ty0, .3, node_mat('belt', belt_mat), .1)
    for yy in (ty0 - 3, ty1 + 3): rbox((tx0 + tx1)/2, yy, 0, tx1 - tx0 + 10, 5, 1.6, 'alu', .7)
    rbox(tx0 - 12, (ty0 + ty1)/2, 0, 14, ty1 - ty0 + 10, 3, 'console', 1.4)
    for k, m in enumerate(('pGrn', 'neonred')): disc(tx0 - 12, (ty0 + ty1)/2 - 6 + k*12, 3, 3.2, 1.2, m, .3)
    text('+  SPEED  -', tx0 - 12, ty0 - 12, .2, 2.8, 'white', depth=.1)
    for xx in range(int(tx0) + 10, int(tx1) - 14, 30): prism([(xx + 5, ty0 - 3 - 2), (xx - 3, ty0 - 3), (xx + 5, ty0 - 3 + 2)], 1.6, .4, 'neoncy', .1)
    label("WE'RE ALL GONNA MAKE IT BRUH", 218, 390, 5.8, 'neonyel', italic=True, z=.2)
    pr_bay(218, 446, 124, 52, 'DEADLIFT CHALLENGE', ('1', '2', '3'))
CENTRE = {'stepper': centre_stepper, 'up': centre_tread_up, 'rev': centre_tread_rev}
FLOW = LAYOUT in ('A', 'B')
if FLOW:
    # less neon: dim every glowing neon colour, accents become red rubber
    for _k in list(PAL):
        if _k.startswith('neon'): PAL[_k] = PAL[_k][:4] + (PAL[_k][4]*.18,)
    ACC = 'pRed'; PAL['collar'] = (PAL['pRed'][0], .35, .2, .6, .05)
def lunk_alarm(x, y):
    """The lunk alarm on the back wall: a red siren dome on a black box, LUNK ALARM on a plate under it."""
    rbox(x, y, 0, 58, 16, 4, 'blk', 1.2); sphere(x, y - 1, 4, 6.4, 'siren', (1, 1, .9), 32); disc(x, y - 1, 3.6, 7.6, 1, 'chromeP', .4, 32)
    for sx_ in (-1, 1): rbox(x + sx_*19, y, 4, 14, 8, .3, 'glassblk', .2)
    text('LUNK', x - 19, y, 4.4, 3.6, 'neonred', depth=.1); text('ALARM', x + 19, y, 4.4, 3.4, 'neonred', depth=.1)
def deadlift(cx, cy, w=116, h=34, title='DEADLIFT'):
    """The deadlift platform at the back: oak centre, rubber sides, a loaded bar you hit to pull."""
    rbox(cx, cy, 0, w + 6, h + 6, .3, 'rubberblk', .3)
    prism([(cx - w*.22, cy - h/2), (cx + w*.22, cy - h/2), (cx + w*.22, cy + h/2), (cx - w*.22, cy + h/2)], 0, .45, node_mat('woodDL', wood_mat), .2)
    tube([(cx - w/2 + 4, cy + 4, 10), (cx + w/2 - 4, cy + 4, 10)], 1.2, knurl_steel(), res=6)
    for sxn in (-1, 1):
        for k, (r, mat) in enumerate(((11, 'pRed'), (11, 'pRed'), (10, 'pBlue'))): lathe(plate_prof(r, 2.4), cx + sxn*(w/2 - 14 + k*2.6), cy + 4, 10, mat, 40, rot=(0, math.pi/2, 0))
    label(title, cx, cy - h/2 - 8, 7.4, 'white', italic=True, z=.2)
def chalk_bucket(x, y):
    lathe([(0, 0), (11, 0), (13, 11), (12, 11.6), (10.4, 2), (0, 2)], x, y, 0, 'pRed', 48)
    lathe([(0, 0), (10.6, 0), (10.8, .6), (0, 1.4)], x, y, 8.6, 'chalk', 48)
    label('CHALK', x, y + 19, 4.4, 'white', z=.2)
def kettle_scoop(x, y):
    """The TV's start target: a kettlebell lying in a scoop; hit it to spin up a game on the TV."""
    disc(x, y, -.4, 10, .5, 'hole', .2); tube(ellipse_pts(x, y, 12, 12, .5, 40), .9, 'chromeP', cyclic=True)
    lathe([(0, 0), (8, 0), (10.5, 3), (10, 7), (6, 10), (0, 10.4)], x, y - 1, 0, iron_mat(), 48)
    tube([(x - 6, y - 7, 9), (x - 4, y - 13, 9), (x + 4, y - 13, 9), (x + 6, y - 7, 9)], 1.6, iron_mat(), res=6)
    label('START', x, y + 17, 3.8, 'white', z=.2)
def big_tv(x, y, w, h):
    rbox(x, y, 0, w + 10, h + 10, 3, 'tvframe', 1.6); rbox(x, y, 2.8, w, h, .4, 'glassblk', .2)
    for sx_ in (-1, 1): disc(x + sx_*(w/2 + 1), y + h/2 + 1, 3, 2.2, .6, 'chromeP', .3, 16)
def arrows(pts, letters, ang):
    for (x, y), ch in zip(pts, letters):
        c, s_ = math.cos(ang), math.sin(ang)
        prism([(x + px*c*1.25 - py*s_*1.25, y + px*s_*1.25 + py*c*1.25) for px, py in ARROW], 0, .5, 'pRed', .2)
        text(ch, x, y + 2, .7, 5.6, 'white', depth=.1)
def treadmill_h(tx0, tx1, ty0, ty1):
    """The original sideways treadmill, belt pushing left, console on the right with SPEED and STOP buttons you can hit."""
    rbox((tx0 + tx1)/2, (ty0 + ty1)/2, 0, tx1 - tx0, ty1 - ty0, .3, node_mat('belt', belt_mat), .1)
    for yy in (ty0 - 3, ty1 + 3): rbox((tx0 + tx1)/2, yy, 0, tx1 - tx0 + 10, 5, 1.6, 'alu', .7)
    for xx in (tx0 - 1.5, tx1 + 1.5): tube([(xx, ty0, 1), (xx, ty1, 1)], 1.6, 'chromeP', res=5)
    rbox(tx1 + 12, (ty0 + ty1)/2, 0, 14, ty1 - ty0 + 10, 3, 'console', 1.4); rbox(tx1 + 12, (ty0 + ty1)/2 - 6, 3, 10, 6, .3, 'glassblk', .2)
    text('6.0', tx1 + 12, (ty0 + ty1)/2 - 6, 3.4, 3.4, 'ledred', depth=.1)
    disc(tx1 + 9, (ty0 + ty1)/2 + 6, 3, 2.4, .9, 'pGrn', .3, 16); disc(tx1 + 15, (ty0 + ty1)/2 + 6, 3, 2.4, .9, 'pRed', .3, 16)
    for xx in range(int(tx0) + 18, int(tx1) - 8, 30): prism([(xx - 5, ty0 - 3 - 2), (xx + 3, ty0 - 3), (xx - 5, ty0 - 3 + 2)], 1.6, .4, 'pWht', .1)
def centre_A(g):
    lunk_alarm(218, 28); deadlift(218, 104)
    tube(ellipse_pts(218, 180, 60, 46, .6, 64), 1.6, 'pRed', cyclic=True); label('PLATE PIT', 218, 232, 4.4, 'white', z=.2)
    treadmill_h(160, 276, 346, 372); chalk_bucket(316, 418); kettle_scoop(218, 414); big_tv(218, 466, 96, 56)
    arrows([(140, 468), (152, 446), (164, 424)], 'REP', .55); arrows([(296, 468), (284, 446), (272, 424)], 'SET', -.55)
    label("WE'RE ALL GONNA MAKE IT BRUH", 218, 390, 5.2, 'white', italic=True, z=.2)
def centre_B(g):
    lunk_alarm(218, 28); deadlift(112, 132, 84, 30, 'PULL')
    tube(ellipse_pts(300, 146, 54, 48, .6, 64), 1.6, 'pRed', cyclic=True); label('PLATE PIT', 300, 200, 4.4, 'white', z=.2)
    treadmill_h(160, 276, 346, 372); chalk_bucket(180, 226); kettle_scoop(218, 408); big_tv(218, 470, 112, 64)
    arrows([(140, 468), (152, 446), (164, 424)], 'REP', .55); arrows([(296, 468), (284, 446), (272, 424)], 'SET', -.55)
    label("WE'RE ALL GONNA MAKE IT BRUH", 218, 390, 5.2, 'white', italic=True, z=.2)
CENTRE.update({'A': centre_A, 'B': centre_B})
def build_table_gym():
    g = GEOM; X0, X1, Y0, Y1 = g['X_MIN'], g['X_MAX'], g['Y_MIN'], g['Y_MAX']; P = g['POSTER']; H = P['horizon']
    rbox((X0 + X1)/2, (Y0 + Y1)/2, -4, X1 - X0 + 40, Y1 - Y0 + 40, 3, node_mat('cab', tread_mat), 0)
    me = bpy.data.meshes.new('floor'); bm = bmesh.new(); vs = [bm.verts.new(V(x, y, 0)) for x, y in g['PF']]
    f = bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.to_mesh(me); bm.free(); link(bpy.data.objects.new('floor', me), node_mat('floor', FLOORS[THEME]))
    O, OR = g['ORBIT'], g['ORBIT_R']
    # the theme's own floor dressing (GYM_THEME picks it)
    DECOR[THEME](g, P, H, O, OR)
    # CARDIO: the left orbit lane is a running track
    prism([(g['XL'] + .5, 100), (O['x'] - .5, 100), (O['x'] - .5, 470), (g['XL'] + .5, 470)], 0, .08, node_mat('track', track_mat if THEME == 'vapor' else turf_mat), 0)
    label('CARDIO', 42, 300, 9.5, 'white', rot=-math.pi/2, z=.2)
    text('never heard of her', 42, 192, .2, 3.6, 'white', rot=-math.pi/2, italic=True, depth=.1)
    for yy in (410, 425, 440): prism([(42 + x*.55, yy + y*.55) for x, y in ARROW], .2, .4, 'neonyel', .1)
    # CRUSHFIT: the right orbit lane is a purple-washed box floor
    prism([(OR['x'] + .5, 150), (g['XLANE'] - .5, 150), (g['XLANE'] - .5, 480), (OR['x'] + .5, 480)], 0, .08, node_mat('box', box_vapor if THEME == 'vapor' else box_mat), 0)
    label('CRUSHFIT', 402, 330, 9, 'yel', rot=-math.pi/2, z=.2, italic=True)
    text("they'll tell you", 402, 226, .2, 3.4, 'white', rot=-math.pi/2, italic=True, depth=.1)
    for yy in (430, 445, 460): rbox(402, yy, .1, 14, 4.5, .2, 'yel', .2)
    # the statue on his plinth, the two bros on theirs
    sx_, sy_ = P['statue']; grp(aesthetic_prince(), sx_, sy_ - 6, 0, .62, .42)
    label('u mirin brah?', sx_, sy_ + 38, 4.4, 'neoncy', italic=True, z=.2)
    for (cx, cy), fn, sc_, cap_, mat_ in () if LAYOUT in ('A', 'B') else ((P['chad'], chicken_legs_chad, .58, 'CHICKEN LEGS CHAD', 'white'), (P['knight'], sir_lightweight, .5, 'LIGHT WEIGHT BABY!', 'yel')):
        rbox(cx, cy + 22, 0, 40, 7, 3, 'plinth', 1); tube([(cx - 20, cy + 26, 1.6), (cx + 20, cy + 26, 1.6)], .5, ACC, res=3)
        grp(fn(), cx, cy - 6, 0, sc_, .42); text(cap_, cx, cy + 22, 3.1, 3, 'ink', depth=.1)
    # squat rack behind the L-E-G standups: two uprights, J-hooks and a loaded bar
    sy = g['SUS'][0]['y'] + 10; xa, xb = g['SUS'][0]['x'] - 20, g['SUS'][-1]['x'] + 20
    for ux in (xa, xb):
        rbox(ux, sy, 0, 6, 6, 22, 'blk', .8)
        for hy in range(4): sphere(ux, sy, 2 + hy*5, .9, 'steelD', (1, 1, 1), 10)
    tube([(xa - 16, sy, 17), (xb + 16, sy, 17)], 1.2, knurl_steel(), res=6)
    for sxn, cx in ((-1, xa - 8), (1, xb + 8)):
        for k, (r, mat) in enumerate(((10, 'pBlue'), (8.2, 'pYel'))):
            lathe(plate_prof(r, 2.6), cx + sxn*k*2.8, sy, 17, mat, 48, rot=(0, math.pi/2, 0))
    # the pre-workout tub lying on its side against the cardio wall, open to the right: the scoop
    mw = g['MW']; bx0, bx1, by0, by1 = mw['bx0'], mw['bx1'], mw['by0'], mw['by1']; cy = (by0 + by1)/2; r = (by1 - by0)/2; Lt = bx1 - bx0
    tub = lathe([(0, 0), (r - 1, 0), (r, 1), (r, Lt - 1), (r - 1.4, Lt), (r - 3, Lt), (r - 3, 2), (0, 2)], bx0, cy, 0, 'tubB', 64, rot=(0, math.pi/2, 0))
    tub.location = V(bx0, cy, r*.55); tub.scale = (.55, 1, 1)
    bd = lathe([(r + .25, 6), (r + .25, 17)], bx0, cy, 0, 'tubP', 64, rot=(0, math.pi/2, 0)); bd.location = V(bx0, cy, r*.55); bd.scale = (.55, 1, 1)
    label('PRE', bx0 + 11.5, cy, 6.4, 'white', z=r*1.05, depth=.4, rot=-math.pi/2)
    disc(mw['x'], mw['y'], -.4, 9, .5, 'hole', .2)
    lathe([(0, 0), (8, 0), (9, .8), (7, 1.6), (0, 1.8)], mw['x'] + 8, by1 + 8, 0, 'powder', 32, 1.2, .8)   # spilled powder
    label('DRY SCOOP', mw['x'] + 6, by0 - 9, 3.6, ACC, italic=True, z=.2, ol=.16)
    if LAYOUT: CENTRE[LAYOUT](g)
    else:
        # treadmill: aluminium rails, rollers, the belt, and its console at the right end
        TR = g['TREAD']; tx0, tx1, ty0, ty1 = TR['x0'], TR['x1'], TR['y0'], TR['y1']
        rbox((tx0 + tx1)/2, (ty0 + ty1)/2, 0, tx1 - tx0, ty1 - ty0, .3, node_mat('belt', belt_mat), .1)
        for yy in (ty0 - 3, ty1 + 3): rbox((tx0 + tx1)/2, yy, 0, tx1 - tx0 + 10, 5, 1.6, 'alu', .7)
        for xx in (tx0 - 1.5, tx1 + 1.5): tube([(xx, ty0, 1), (xx, ty1, 1)], 1.6, 'chromeP', res=5)
        rbox(tx1 + 12, (ty0 + ty1)/2, 0, 14, ty1 - ty0 + 10, 3, 'console', 1.4); rbox(tx1 + 12, (ty0 + ty1)/2 - 4, 3, 10, 7, .3, 'glassblk', .2)
        text('6.0', tx1 + 12, (ty0 + ty1)/2 - 4, 3.4, 4, 'ledred', depth=.1); disc(tx1 + 12, (ty0 + ty1)/2 + 7, 3, 2.4, .8, 'neonred', .3)
        for xx in range(int(tx0) + 18, int(tx1) - 8, 30): prism([(xx - 5, ty0 - 3 - 2), (xx + 3, ty0 - 3), (xx - 5, ty0 - 3 + 2)], 1.6, .4, 'neoncy', .1)
        label("WE'RE ALL GONNA", 218, 392, 8, 'white', italic=True, z=.2); label('MAKE IT BRUH', 218, 409, 10, 'neonyel', italic=True, z=.2)
        # gym TV: the game scrolls the announcements across it; a neon frame around it
        T = g['TV']; rbox(T['x'], T['y'], 0, T['w'] + 8, T['h'] + 8, 2.4, 'tvframe', 1.2); rbox(T['x'], T['y'], 2.2, T['w'], T['h'], .4, 'glassblk', .2)
        tube([(T['x'] - T['w']/2 - 4, T['y'] - T['h']/2 - 4, 2.8), (T['x'] + T['w']/2 + 4, T['y'] - T['h']/2 - 4, 2.8), (T['x'] + T['w']/2 + 4, T['y'] + T['h']/2 + 4, 2.8), (T['x'] - T['w']/2 - 4, T['y'] + T['h']/2 + 4, 2.8)], .8, ACC, cyclic=True, res=3)
        text('judgement free zone*', T['x'], T['y'] + T['h']/2 + 9, .1, 3.2, 'white', italic=True, depth=.1)
    # rails: chrome bars with a knurled grip and pink collars
    sl = set()
    for s in g['SLING']:
        for a, b in ((s['A'], s['B']), (s['B'], s['C']), (s['C'], s['A'])): sl.add((tuple(a), tuple(b))); sl.add((tuple(b), tuple(a)))
    walls = [s for s in g['segs'] if s['draw'] and s['kind'] == 'wall' and ((s['ax'], s['ay']), (s['bx'], s['by'])) not in sl]
    chains = []
    for s in walls:
        a, b = (s['ax'], s['ay']), (s['bx'], s['by'])
        if chains and chains[-1][-1] == a: chains[-1].append(b)
        else: chains.append([a, b])
    km = knurl_steel()
    for c in chains:
        th = next(s['t'] for s in walls if (s['ax'], s['ay']) == c[0]); rr = th + 1.4
        tube([(x, y, rr*.8) for x, y in c], rr, km, res=6)
        for p, q in ((c[0], c[1]), (c[-1], c[-2])):
            dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy) or 1; ux, uy = dx/l, dy/l
            tube([(p[0], p[1], rr*.8), (p[0] + ux*3, p[1] + uy*3, rr*.8)], rr*1.45, 'chromeP', res=5)
            tube([(p[0] + ux*3, p[1] + uy*3, rr*.8), (p[0] + ux*4.6, p[1] + uy*4.6, rr*.8)], rr*1.7, 'collar', res=5)
    # lane guides: little dumbbells (knurled handle, hex heads)
    for s in g['segs']:
        if s['kind'] == 'post':
            tube([(s['ax'], s['ay'] + 4, 3.4), (s['bx'], s['by'] - 4, 3.4)], 1.9, km, res=6)
            for yy in (s['ay'] + 2, s['by'] - 2): prism([(s['ax'] + x, yy + y*.55) for x, y in hexagon(5)], 0, 7, 'rubberblk', 1.6, 4); disc(s['ax'], yy, 7, 2, .5, 'chromeP', .2, 24)
    # G A I N S lane inserts: bumper plates in competition colours
    for i, ch in enumerate('GAINS'):
        x = g['LANE_X'][i]; mat = ['pRed', 'pBlue', 'pYel', 'pGrn', 'pWht'][i]
        lathe(plate_prof(11.5, 1.4), x, g['LANE_Y'], 0, mat, 64)
        text(ch, x, g['LANE_Y'] + .5, 1.6, 9.5, 'white' if mat != 'pWht' else 'ink', depth=.2)
    label('we go jim', g['LANE_X'][2], 30, 4.2, 'white', italic=True, z=.1)
    # aprons: diamond tread plate with a pink neon edge and chrome-edged name plates
    AL = [(X0, 560), (g['XL'], 560), (158, 634), (166, 646), (166, Y1 + 5), (X0, Y1 + 5)]
    AR = [(g['XLANE'], 560), (278, 634), (270, 646), (270, Y1 + 5), (X1 + 5, Y1 + 5), (X1 + 5, 560)]
    am = node_mat('apron', tread_mat)
    for A in (AL, AR): prism(A, 0, 9, am, 2.2, 4); tube([(x, y, 9.6) for x, y in A[1:4]], .9, ACC, res=4)
    for x0 in (30, 298):
        rbox(x0 + 54, 645, 9, 112, 34, 3, 'chromeP', 1.2); rbox(x0 + 54, 645, 11, 106, 28, 2.4, 'board', 1)
    text('BRUHBALL', 84, 645, 13.4, 17, ACC if THEME != 'temple' else 'neonred', depth=.6, outline='ink', ol=.1)
    text('gym edition', 352, 645, 13.4, 11, 'neoncy', italic=True, depth=.4)
    # plunger lane: the warm-up set
    rbox((g['XLANE'] + g['XR'])/2, 420, .02, g['XR'] - g['XLANE'] - 2, 560, .1, 'board', 0)
    text('WARM UP SET', 436, 470, .12, 8.5, 'neonyel', rot=-math.pi/2, depth=.2, outline='ink')
    prism([(436 + x*.8, 380 + y*.8) for x, y in ARROW], .1, .5, 'neongreen', .2)
    # slogans between the slings
    label('NEVER SKIP', 218, 504, 11, 'neongreen', z=.2); label('LEG DAY', 218, 527, 17, 'neongreen', z=.2)
    text('DO YOU EVEN LIFT?', 218, 604, .1, 6.4, 'yel', depth=.25, outline='ink', ol=.12)
    prism([(211, 613), (225, 613), (218, 622)], .1, .5, 'neonyel', .3)
    # the drain: a protein shaker seen from above, chocolate shake and a whisk ball, the flip lid open behind it
    tx, ty = g['TOILET']['x'], g['TOILET']['y']
    disc(tx, ty + 2, -.6, 45, 2, 'shaker', .8, 72, 1, 19/45)
    disc(tx, ty + 2, 1.3, 36.5, .5, 'shake', .2, 72, 1, 13/36.5)
    tube(ellipse_pts(tx, ty + 2, 44, 19, 2.6), 3, 'shakerP', cyclic=True)
    tube(ellipse_pts(tx, ty + 2, 39.5, 15.5, 4.2), 1.8, 'shaker', cyclic=True)
    for k in range(3): tube(ellipse_pts(tx + 12, ty + 2, 6.5, 6.5*[1, .5, .2][k], 4), .45, 'wire', cyclic=True)
    for k in range(5): a = k*1.3; tube([(tx - 20 + math.cos(a)*6, ty + 2 + math.sin(a)*2.5, 2), (tx - 20 + math.cos(a + .9)*9, ty + 2 + math.sin(a + .9)*4, 2)], .7, 'shakeL')
    rbox(tx, ty + 29, 0, 52, 22, 14, 'shaker', 2.5); rbox(tx, ty + 29, 13.4, 54, 24, 2, 'shakerP', .8)
    rbox(tx, ty + 27, 15.4, 38, 11, .3, 'board', .2); text('GAINZ SHAKER', tx, ty + 27, 15.7, 4.2, 'white', depth=.15)
    # ramp mouths: steel lip, arrow insert and the shot's name
    for Rr in g.get('RAMPS', []):
        cx = (Rr['mx0'] + Rr['mx1'])/2; rbox(cx, Rr['my'], 0, Rr['mx1'] - Rr['mx0'] - 2, 3, 1.2, 'chromeP', .5)
        prism([(cx + x, Rr['my'] + 40 + y) for x, y in ARROW], 0, .5, 'insert', .2); tube(ellipse_pts(cx, Rr['my'] + 40, 11.5, 11.5, .4, 40), .55, 'collar', cyclic=True)
        label(Rr['name'], cx, Rr['my'] + 58, 6.6, 'white', z=.1)
    for q in g.get('INLANES', []): prism(star_pts(q['x'], q['y'], 6.5, 2.8), 0, .5, 'insert', .2); tube(ellipse_pts(q['x'], q['y'], 8.5, 8.5, .4, 32), .45, 'collar', cyclic=True)

# ---------------- ramps: barbell wireforms ----------------
def build_ramps_gym():
    only = os.environ.get('RAMP_LAYER'); km = knurl_steel()
    for k, R in enumerate(GEOM['RAMPS']):
        if only and R.get('layer') != only: continue
        P, S, N = ramp_frame(R); allI = list(range(len(P)))
        fl = [i for i in allI if S[i] <= 9]; ribbon([P[i] for i in fl], [N[i] for i in fl], -10.5, 10.5, -.4, -.4, 'chromeP', .5)
        for off, dz in ((-4.8, -2.2), (4.8, -2.2)): tube(along(P, N, allI, off, dz), .95, 'wire', res=6)
        for off, dz in ((-9.5, 3.6), (9.5, 3.6)): tube(along(P, N, allI, off, dz), 1.25, km, res=6)
        last = -99; ci = 0
        for i in allI:
            if S[i] - last < 26: continue
            last = S[i]; x, y, z = P[i]; ci += 1
            tube([(x + N[i][0]*o, y + N[i][1]*o, z + dz) for o, dz in ((-9.5, 3.6), (-6.8, -1.4), (-4.8, -2.2), (4.8, -2.2), (6.8, -1.4), (9.5, 3.6))], .65, 'wire', res=5)
            for o in (-9.5, 9.5):                  # coloured collars on the top bars
                tx_, ty_ = -N[i][1], N[i][0]; px_, py_ = x + N[i][0]*o, y + N[i][1]*o
                tube([(px_ - tx_*1.4, py_ - ty_*1.4, z + 3.6), (px_ + tx_*1.4, py_ + ty_*1.4, z + 3.6)], 1.9, ['pRed', 'pBlue'][k % 2], res=5)
        step = 70 if R.get('layer') == 'hi' else 110
        for sv in range(int(step*.8), int(S[-1]) - 20, step):
            i = at_s(S, sv); x, y, z = P[i]
            if z < 6: continue
            for sd in (-9.5, 9.5): rbox(x + N[i][0]*sd, y + N[i][1]*sd, 0, 2.6, 2.6, z + 3, 'blk', .5)
        ramp_label(R, P, S, N)

# ---------------- moving parts ----------------
DROP = {'bumper', 'bumperHot', 'spinner', 'sling0', 'sling1', 'sling0Hot', 'sling1Hot', 'npc', 'standW', 'standL', 'standCAM', 'plunger'}
SPR[:] = [s for s in SPR if s[0] not in DROP and not s[0].startswith('lane') and not s[0].startswith('sus')]
def kettlebell(hot):
    o = [disc(0, 0, 0, 17.4, 2.4, 'board', .8, 64), tube(ellipse_pts(0, 0, 16.6, 16.6, 2.8, 64), 1.2, 'neonyel' if hot else 'neoncy', cyclic=True)]
    o.append(lathe([(0, 0), (8, 0), (12.5, 2), (14.6, 7), (14.2, 12), (11, 16.6), (6, 18.6), (0, 19)], 0, 3, 2, iron_mat(True) if hot else 'kbody', 64))
    o.append(tube([(-8.6, 4, 16), (-10.4, -3, 21), (-8.4, -10, 24.5), (0, -13, 26), (8.4, -10, 24.5), (10.4, -3, 21), (8.6, 4, 16)], 2.6, 'chromeP', res=6))
    o += text('24', 0, 8, 19.4, 6.4, 'white' if not hot else 'ink', depth=.3)
    return o
@sprite('bumper', 50, 50, 25, 25)
def s_bumper(): return kettlebell(False)
@sprite('bumperHot', 50, 50, 25, 25)
def s_bumper_hot(): return kettlebell(True)
for _i in range(2):
    for _hot in (False, True):
        def _mkg(i=_i, hot=_hot):
            s = GEOM['SLING'][i]; pts = [s['A'], s['B'], s['C']]; x0 = min(p[0] for p in pts) - 7; y0 = min(p[1] for p in pts) - 7
            w = max(p[0] for p in pts) + 7 - x0; h = max(p[1] for p in pts) + 7 - y0
            def build():
                cx = sum(p[0] for p in pts)/3; cy = sum(p[1] for p in pts)/3
                inset = [(cx + (x - cx)*.88, cy + (y - cy)*.88) for x, y in pts]; inner = [(cx + (x - cx)*.74, cy + (y - cy)*.74) for x, y in pts]
                o = [prism(pts, 0, 3, 'board', 1.2, 3), prism(inset, 2.6, 6.4, 'matHot' if hot else 'mat', 3, 6)]
                o.append(tube([(x, y, 9.3) for x, y in inner], .32, 'stitch', cyclic=True, res=3))     # stitched seam on the foam pad
                A, C = s['A'], s['C']; o.append(tube([(C[0], C[1], 4), (A[0], A[1], 4)], 2.6, 'rubberblk'))
                for P in (A, s['B'], C): o.append(disc(P[0], P[1], 0, 3.4, 9, 'chromeP', .8, 24)); o.append(sphere(P[0], P[1], 9, 1.6, 'collar', (1, 1, 1), 16))
                rot = 1.05 if i == 0 else -1.05
                o += text('ALL' if i == 0 else 'YOU', cx, cy, 9.4, 11, 'white', rot=rot, depth=.6)
                return o
            SPR.append(('sling%d%s' % (i, 'Hot' if hot else ''), w, h, -x0, -y0, build))
        _mkg()
@sprite('npc', 16, 28, 8, 14)
def s_plate():
    """A 45 plate standing on edge (seen from above: its rubber rim), the drop target."""
    o = [rbox(0, 0, 0, 7, 24, 9, 'rubberblk', 2.4), rbox(0, 0, 8.6, 4.6, 20, .5, 'pBlue', .3)]
    o += text('45', 0, 0, 9, 6.4, 'white', rot=-math.pi/2, depth=.3)
    return o
@sprite('standSTARE', 30, 26, 22, 13)
def s_stare():
    """The guy who stares too long: a target with a wide-eyed face beside it."""
    o = [rbox(0, 0, 0, 7, 17, 7, 'pYel', 1.6)]
    cx = -13
    o.append(lathe([(0, 0), (8, 0), (8.6, 2.5), (7.4, 5.4), (0, 6.4)], cx, 0, 0, 'skin', 48, 1, 1.08))
    for sxn in (-1, 1):
        o.append(sphere(cx + sxn*3.2, -1.4, 6, 2.6, 'eyewhite', (1, 1, .5), 20)); o.append(sphere(cx + sxn*3.2 + 1, -1.4, 7.2, 1.1, 'eye', (1, 1, .4), 12))
    o.append(rbox(cx, -6.4, 4.6, 14, 2.4, 2, 'band', .8))
    o.append(rbox(cx, 4, 6, 4, 1, .6, 'ink', .3))
    return o
@sprite('standMIRROR', 30, 26, 22, 13)
def s_mirror():
    """The mirror: a chrome-framed mirror with a flexing arm painted on it, for mirror selfies."""
    o = [rbox(0, 0, 0, 7, 17, 7, 'pWht', 1.6)]
    cx = -13
    o.append(rbox(cx, 0, 0, 15, 21, 3, 'chromeP', 1.2)); o.append(rbox(cx, 0, 2.8, 12, 18, .3, 'mirror', .2))
    o.append(tube([(cx - 4, 6, 3.4), (cx - 1, 1, 3.4), (cx + 3, 3.5, 3.4)], 1.1, 'skin')); o.append(sphere(cx - 1, 1.6, 3.6, 1.8, 'skin', (1, 1, .4), 12))
    o.append(rbox(cx + 4, -5, 3.3, 3.2, 5.4, .6, 'phone', .4))
    return o
for _i, _ch in enumerate('GAINS'):
    def _mkl(ch=_ch, mat=['pRedH', 'pBlueH', 'pYelH', 'pGrnH', 'pWhtH'][_i]):
        def build(): return [lathe(plate_prof(11.5, 1.6), 0, 0, 0, mat, 64)] + text(ch, 0, .5, 1.8, 10, 'ink', depth=.25)
        SPR.append(('lane' + ch, 28, 28, 14, 14, build))
    _mkl()
for _ch in 'LEG':
    for _hot in (False, True):
        def _mki(ch=_ch, hot=_hot):
            def build():
                o = [prism([(-8.5, -3.5), (8.5, -3.5), (7, 3.5), (-7, 3.5)], 0, 7, 'pGrnH' if hot else 'pGrn', 1.4, 4)]
                return o + text(ch, 0, .2, 6.8, 7.6, 'ink' if hot else 'white', depth=.4)
            SPR.append(('sus' + ch + ('Hot' if hot else ''), 22, 12, 11, 6, build))
        _mki()
def leg_flipper(sign):
    """A leg as a flipper, pivot at the hip (0,0), pointing along +x or -x: shorts, a thick quad, a knee, a calf, a sock and a sneaker at the tip."""
    sx = lambda x: sign*x
    E = [('c', sx(-1), 0, sx(17), 0, 4, 6.6), ('e', sx(9), -.5, 5, 8, 6.6, 4.6, 0),          # thigh and the quad
         ('b', sx(19), 0, 4, 4.6),                                                          # knee
         ('e', sx(26), -.6, 4, 6.4, 5.2, 4, 0), ('c', sx(19), 0, sx(35), 0, 3.6, 3.4)]        # calf and shin
    o = [meta('mbLeg', 'skin', E, .35)]
    o.append(rbox(sx(-1), 0, 1, 13, 15.5, 8.6, 'tank', 2.4)); o.append(rbox(sx(5.6), 0, 1.6, 1.4, 15.8, 8.4, 'band', .5))   # shorts with a pink hem
    o.append(tube([(sx(33), 0, 3.6), (sx(37.5), 0, 3.6)], 3.7, 'white', res=6))                                          # sock
    o.append(tube([(sx(34.4), 0, 3.6), (sx(35.4), 0, 3.6)], 3.85, 'band', res=6))
    o.append(sphere(sx(42.5), 0, 3.4, 5.6, 'kbody', (1.05, .82, .62), 32)); o.append(sphere(sx(43), 0, 1.4, 5.8, 'white', (1.02, .84, .32), 32))   # sneaker and sole
    o.append(tube([(sx(39), -2.2, 6.4), (sx(41), 2.2, 6.4)], .45, 'white')); o.append(tube([(sx(41), -2.2, 6.6), (sx(43), 2.2, 6.6)], .45, 'white'))  # laces
    o.append(disc(0, 0, 9.4, 2.3, 1.2, 'chromeP', .4, 24))
    return o
@sprite('flipLegL', 66, 26, 12, 13)
def s_legL(): return leg_flipper(1)
@sprite('flipLegR', 66, 26, 54, 13)
def s_legR(): return leg_flipper(-1)
@sprite('ballPlate', 40, 40, 20, 20)
def s_ball_plate():
    """The ball as a 45 lb plate seen face on, modelled at radius 16 like the other balls: a yellow rubber rim, a chrome face and hub."""
    o = [lathe(plate_prof(15.2, 7, .2, .16), 0, 0, 0, 'plateY', 64)]
    o.append(lathe([(10.4, 0), (12.4, 0), (12.4, .6), (10.4, .6)], 0, 0, 6.2, 'chromeP', 64))
    o.append(lathe([(0, 0), (4.4, 0), (4.4, 1.4), (0, 1.4)], 0, 0, 6, 'chromeP', 48)); o.append(disc(0, 0, 7.2, 1.8, .4, 'hole', .1, 24))
    o += text('45', 0, -7.6, 6.4, 6.4, 'ink', depth=.4); o += text('LB', 0, 7.6, 6.4, 4.4, 'ink', depth=.4)
    return o
def leg_flipper2(sign):
    """Leg flipper, take two: one clean tapered leg (no lumps), black gym shorts with a white stripe at the hip,
    a tall white crew sock with two black stripes, and a black high-top whose white toe cap is the flipper's tip."""
    sx = lambda x: sign*x
    E = [('c', sx(2), 0, sx(30), 0, 4.8, 3.7), ('e', sx(11), -.3, 6, 9, 6.4, 4.4, 0), ('e', sx(25), 0, 5, 6.5, 4.6, 3.6, 0)]
    o = [meta('mbLeg2', 'skin', E, .3)]
    o.append(rbox(sx(1), 0, .8, 14, 16.5, 9, 'blk', 3)); o.append(rbox(sx(1), 0, 9.6, 14, 1.4, .3, 'white', .2))
    o.append(tube([(sx(29), 0, 3.6), (sx(37), 0, 3.6)], 3.9, 'white', res=6))
    for u in (31, 33.2): o.append(tube([(sx(u), 0, 3.6), (sx(u + .9), 0, 3.6)], 4.05, 'blk', res=6))
    o.append(sphere(sx(42), 0, 3.6, 6.2, 'blk', (1.05, .84, .64), 32)); o.append(sphere(sx(42.4), 0, 1.3, 6.4, 'white', (1.03, .86, .3), 32))
    o.append(sphere(sx(46.2), 0, 2.6, 3.4, 'white', (1, 1.25, .7), 24))
    o.append(tube([(sx(38.5), -2.4, 7.4), (sx(40.5), 2.4, 7.4)], .5, 'white')); o.append(tube([(sx(40.5), -2.4, 7.5), (sx(42.5), 2.4, 7.5)], .5, 'white'))
    o.append(disc(0, 0, 10, 2.3, 1.2, 'chromeP', .4, 24))
    return o
@sprite('flipLeg2L', 66, 26, 12, 13)
def s_leg2L(): return leg_flipper2(1)
@sprite('flipLeg2R', 66, 26, 54, 13)
def s_leg2R(): return leg_flipper2(-1)
@sprite('ballBlack', 40, 40, 20, 20)
def s_ball_black():
    """A black bumper plate with a thick white ring and a white 45: the ring outlines the ball on any floor."""
    o = [lathe(plate_prof(15.2, 7, .2, .16), 0, 0, 0, 'rubberblk', 64)]
    o.append(lathe([(9.2, 0), (15.4, 0), (15.4, .6), (9.2, .6)], 0, 0, 6.6, 'pWht', 64))
    o.append(lathe([(0, 0), (4.4, 0), (4.4, 1.4), (0, 1.4)], 0, 0, 6, 'chromeP', 48)); o.append(disc(0, 0, 7.2, 1.8, .4, 'hole', .1, 24))
    o += text('45', 0, -7.4, 6.4, 5.4, 'pWht', depth=.4)
    return o
@sprite('ballIron', 40, 40, 20, 20)
def s_ball_iron():
    """An old cast iron plate: machined bright rim, dark face, white painted 45."""
    o = [lathe(plate_prof(15.2, 7, .2, .16), 0, 0, 0, iron_mat(), 64)]
    o.append(lathe([(13, 0), (15.4, 0), (15.4, 1.2), (13, 1.2)], 0, 0, 5.8, 'chromeP', 64))
    o.append(lathe([(0, 0), (4.4, 0), (4.4, 1.4), (0, 1.4)], 0, 0, 6, 'chromeP', 48)); o.append(disc(0, 0, 7.2, 1.8, .4, 'hole', .1, 24))
    o += text('45', 0, -7.4, 6.4, 5.4, 'pWht', depth=.4)
    return o
@sprite('plunger', 26, 12, 13, 4)
def s_plunger(): return [rbox(0, 2.5, 0, 20, 5, 6, 'plunger', 2), disc(0, 2.5, 5.6, 3, 1, 'chromeP', .3, 24)]

lights()
if WHAT in ('table', 'ramps', 'parts'):
    {'table': build_table_gym, 'ramps': build_ramps_gym, 'parts': build_parts}[WHAT](); g = GEOM
    camera((g['X_MIN'] + g['X_MAX'])/2, (g['Y_MIN'] + g['Y_MAX'])/2, g['X_MAX'] - g['X_MIN'], g['Y_MAX'] - g['Y_MIN']); render(WHAT != 'table')
else:
    W, H, man = build_atlas(); camera(W/2, H/2, W, H)
    json.dump({'ppu': PPU, 'w': W, 'h': H, 'sprites': man}, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
    render(True)
