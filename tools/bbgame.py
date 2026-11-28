# bbgame.py: renders every Bruhball 3D game asset from code, in Blender's EEVEE "soft" finish.
#   table: the static playfield (floor art, rails, aprons, microwave, toilet drain, printed meme props)
#          seen straight down by an orthographic camera that matches the game's world units exactly
#   atlas: every moving part (cushion bumpers, hot dog flippers, ball, spinner, slings, targets...)
#          laid out on one sheet with a transparent background, plus a JSON map of where each sprite is
#   ramps: the wire ramps that float above the playfield, on a transparent layer the same size as the table
#          (env RAIL=real is the game's ramp look, RAMP_LAYER=lo|hi renders one height; the rest were mock-up options)
#   parts: mock-up layer with bumpers, slings and spinner in place (env BUMP=cushion|donut|jelly|sub, SLING=jelly|clean|candy)
# Run: EGL_PLATFORM=surfaceless blender -b -P bbgame.py -- <table|ramps|atlas> <geom.json> <out.png> [px_per_unit]
# World units: x right, y down (the game's). Blender: (x, -y, z), so the camera's top is the game's top.
import bpy, sys, math, json, bmesh, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--')+1:]
WHAT, GEOM, OUT = argv[0], json.load(open(argv[1])), argv[2]
PPU = float(argv[3]) if len(argv) > 3 else 4
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; COL = sc.collection
FONT = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/Inter-Black.otf')
FONTI = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/Inter-BlackItalic.otf')
R = math.radians

# ---------------- materials ----------------
def lin(h): h = h.lstrip('#'); return tuple((int(h[i:i+2], 16)/255)**2.2 for i in (0, 2, 4))
def rgba(h): return lin(h) + (1,)
PAL = {  # base, roughness, metallic, coat, glow
 'rail': ('#ff3d9a', .28, 0, 1, 0), 'railhi': ('#ffe14a', .25, 0, 1, 0), 'chrome': ('#dfe2f0', .12, 1, 0, 0), 'rubber': ('#fff4fb', .5, 0, 0, 0),
 'porcelain': ('#f6f3ee', .16, 0, .8, 0), 'gold': ('#f2b33a', .24, 1, 0, 0), 'water': ('#2aa8e0', .05, 0, 1, .35), 'seatgold': ('#ffcc33', .2, .6, 1, 0),
 'mwbody': ('#e9e9f2', .3, .2, .6, 0), 'glass': ('#14101e', .06, 0, 1, 0), 'btn': ('#3a3550', .3, 0, .5, 0), 'btnhot': ('#ff4f4f', .25, 0, .5, .8),
 'hole': ('#06030a', .9, 0, 0, 0), 'plate': ('#1d0b2e', .2, 0, 1, 0),
 'yolk': ('#ffd21a', .3, 0, .8, .25), 'pinktxt': ('#ff8fd0', .3, 0, .8, .3), 'ice': ('#3fe3ff', .3, 0, .8, .35), 'slime': ('#5bff3a', .3, 0, .8, .3), 'white': ('#ffffff', .3, 0, .8, .15),
 'ink': ('#120814', .4, 0, .5, 0), 'grey': ('#b9b9c6', .35, 0, .6, 0), 'greyd': ('#8a8a99', .4, 0, .5, 0),
 'emoji': ('#ffc61a', .3, 0, 1, 0), 'emojid': ('#e08a00', .4, 0, .8, 0), 'tear': ('#4cc3ff', .1, 0, 1, .2), 'mouth': ('#6b1020', .4, 0, .6, 0), 'blush': ('#ff6b8a', .4, 0, .5, 0),
 'red': ('#ff2a2a', .25, 0, 1, .15), 'bone': ('#f3ecdc', .35, 0, .6, 0), 'stone': ('#8d8a9e', .7, 0, 0, 0), 'stoned': ('#5e5a72', .75, 0, 0, 0),
 'capred': ('#e8303a', .55, 0, .2, 0), 'capblue': ('#2b3fe0', .5, 0, .2, 0), 'flame': ('#ff5a10', .35, 0, .6, 1.2), 'flamey': ('#ffd21a', .3, 0, .6, 1.6),
 'cushion': ('#ff5aa8', .42, 0, .35, 0), 'cushionhot': ('#ffd84a', .3, 0, .6, 1.4), 'cushiond': ('#d22f7e', .5, 0, .2, 0), 'eye': ('#0d0710', .15, 0, 1, 0),
 'ball': ('#ffcf1f', .18, 0, 1, .06), 'eyewhite': ('#ffffff', .15, 0, 1, .05),
 'bun': ('#e8a24a', .62, 0, 0, 0), 'bunlight': ('#f6c675', .6, 0, 0, 0), 'sausage': ('#c4402a', .26, 0, .8, 0), 'mustard': ('#ffd21a', .3, 0, .9, .15),
 'spinbody': ('#f4f4fa', .2, 0, 1, 0), 'lobeg': ('#39e64a', .25, 0, 1, .1), 'lobep': ('#ff4f9b', .25, 0, 1, .1), 'lobec': ('#26d6ff', .25, 0, 1, .1),
 'jelly': ('#58e03a', .18, 0, 1, .05), 'jellyhot': ('#b6ff4a', .15, 0, 1, 1.1), 'jellytxt': ('#14401a', .4, 0, .3, 0),
 'wtile': ('#39e64a', .25, 0, 1, .1), 'ltile': ('#ff3b3b', .25, 0, 1, .1), 'ctile': ('#26d6ff', .25, 0, 1, .1), 'camblack': ('#1b1a22', .3, .3, .6, 0),
 'sustile': ('#b05cff', .22, 0, 1, .05), 'sustilehot': ('#ffb3f0', .15, 0, 1, 1.3), 'flipwhite': ('#fbf7ff', .2, 0, 1, 0), 'fliprubber': ('#ff3d9a', .45, 0, .3, 0),
 'pearl': ('#ffffff', .1, .3, 1, .14), 'wire': ('#e8ecf8', .1, 1, 0, 0),
 'neonpink': ('#ff3da8', .3, 0, 0, 4), 'neoncyan': ('#3de8ff', .3, 0, 0, 4), 'smoke': ('#2a1f3a', .2, 0, 1, 0),
 'toypink': ('#ffb0d8', .35, 0, .8, 0), 'toymint': ('#8ff0d4', .35, 0, .8, 0), 'toylip': ('#ffffff', .3, 0, .8, .05),
 'dough': ('#e0a35c', .6, 0, 0, 0), 'glaze': ('#ff7fbf', .12, 0, 1, .05), 'glazehot': ('#ffe14a', .12, 0, 1, 1.3),
 'sprY': ('#ffe14a', .3, 0, .6, .2), 'sprB': ('#3fd0ff', .3, 0, .6, .2), 'sprW': ('#ffffff', .3, 0, .6, .2), 'sprG': ('#5bff3a', .3, 0, .6, .2),
 'mint': ('#6ff0b0', .1, 0, 1, .08), 'cone': ('#3a3946', .55, 0, .2, 0), 'surround': ('#16151d', .6, 0, .2, 0),
 'lav': ('#c9a8ff', .25, 0, 1, .05), 'candyrub': ('#ffe14a', .4, 0, .3, 0),
 'cablew': ('#f7f5f2', .42, 0, .35, .04), 'battred': ('#ff3b3b', .3, 0, .8, .9), 'battbody': ('#2b2440', .4, 0, .6, 0),
 'copper': ('#e08a52', .26, 1, 0, 0), 'copperhi': ('#f4b07a', .22, 1, 0, 0), 'insred': ('#e8323c', .35, 0, .7, 0), 'insblue': ('#2f7bff', .35, 0, .7, 0),
 'tag': ('#f6ead0', .7, 0, 0, 0),
 'cat6': ('#3d7bea', .45, 0, .4, .03), 'pOr': ('#ff8a1f', .35, 0, .6, .05), 'pGr': ('#2fc35a', .35, 0, .6, .05), 'pBl': ('#2f66ff', .35, 0, .6, .05),
 'pBr': ('#9a6236', .4, 0, .5, 0), 'pWh': ('#f4f0e6', .4, 0, .5, 0), 'jackblk': ('#26232e', .45, 0, .4, 0), 'wRed': ('#ff3b3b', .35, 0, .6, .05),
 'shield': ('#c9ccd8', .3, .9, 0, 0),
 'pasta': ('#f2cf74', .42, 0, .5, .04), 'sauce': ('#c8261a', .12, 0, 1, .05), 'parsley': ('#2f8a2a', .5, 0, .2, 0),
 'meat': ('#7b3c22', .55, 0, .3, 0), 'meatd': ('#5a2a17', .6, 0, .2, 0), 'meatl': ('#9a5233', .5, 0, .3, 0),
 'milktea': ('#d9b08a', .3, 0, .9, .03), 'film': ('#fff8ef', .15, 0, 1, .05), 'straw': ('#ff5fae', .25, 0, .8, .05), 'pearl2': ('#2a1610', .15, 0, 1, 0),
 'ringlit': ('#fffaf0', .2, 0, 0, 3.2), 'ringhot': ('#ffffff', .2, 0, 0, 14), 'rlhouse': ('#1c1a22', .45, .2, .3, 0), 'flashw': ('#ffffff', .2, 0, 0, 6), 'phone': ('#141218', .2, 0, 1, 0), 'screen': ('#5fe6ff', .2, 0, 1, 1.4),
 'popR': ('#ff4d6d', .35, 0, .6, .05), 'popO': ('#ff9f1c', .35, 0, .6, .05), 'popY': ('#ffe14a', .35, 0, .6, .05),
 'popG': ('#4ce06a', .35, 0, .6, .05), 'popB': ('#3fa8ff', .35, 0, .6, .05), 'popP': ('#b46bff', .35, 0, .6, .05), 'bud': ('#fbfbfb', .2, 0, 1, .03), 'string': ('#d9cdb0', .8, 0, 0, 0),
 'insert': ('#3b2466', .1, 0, 1, .05), 'inserttxt': ('#1a0d33', .3, 0, .5, 0), 'inserthot': ('#ffe14a', .1, 0, 1, 2.2), 'plunger': ('#ff2f8f', .25, 0, 1, .1),
}
_M = {}
def M(name):
    if isinstance(name, bpy.types.Material): return name
    if name in _M: return _M[name]
    base, rough, metal, coat, glow = PAL[name]; m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgba(base); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .04
    if glow: b.inputs['Emission Color'].default_value = rgba(base); b.inputs['Emission Strength'].default_value = glow
    _M[name] = m; return m
def node_mat(name, build):
    """A material whose base colour comes from a node graph built by build(nodes, links, coords, bsdf)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; L = nt.links; b = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord'); sx = n.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sx.inputs[0])
    build(n, L, sx, b); return m
def mth(n, L, op, a, b=None):
    k = n.new('ShaderNodeMath'); k.operation = op
    for i, x in enumerate([a, b]):
        if x is None: continue
        if isinstance(x, (int, float)): k.inputs[i].default_value = x
        else: L.new(x, k.inputs[i])
    return k.outputs[0]
def mix(n, L, fac, a, b):
    k = n.new('ShaderNodeMix'); k.data_type = 'RGBA'
    if isinstance(fac, (int, float)): k.inputs['Factor'].default_value = fac
    else: L.new(fac, k.inputs['Factor'])
    for slot, c in ((6, a), (7, b)):
        if isinstance(c, str): k.inputs[slot].default_value = rgba(c)
        else: L.new(c, k.inputs[slot])
    return k.outputs[2]

# ---------------- object helpers (all positions in game units, y down) ----------------
def V(x, y, z=0): return Vector((x, -y, z))
def link(o, mats):
    COL.objects.link(o)
    if mats is not None and hasattr(o.data, 'materials'):
        for mm in (mats if isinstance(mats, list) else [mats]): o.data.materials.append(M(mm))
    return o
def smooth(o):
    if o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o
def sphere(x, y, z, r, mat, sc=(1, 1, 1), seg=40):
    me = bpy.data.meshes.new('s'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2, radius=r)
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new('s', me), mat); o.location = V(x, y, z); o.scale = sc; return smooth(o)
def prism(pts, z0, h, mat, bevel=0, seg=4, name='p'):
    """Extrude a 2D outline (game units) from z0 up by h, with an optional rounded bevel."""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); vs = [bm.verts.new(V(x, y, z0)) for x, y in pts]
    f = bm.faces.new(vs); f.normal_update()
    if f.normal.z < 0: f.normal_flip()
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), mat)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = False
        smooth(o); o.data.use_auto_smooth = True; o.data.auto_smooth_angle = R(70)
    return o
def rbox(x, y, z0, w, h, d, mat, bevel=1, seg=4):
    return prism([(x - w/2, y - h/2), (x + w/2, y - h/2), (x + w/2, y + h/2), (x - w/2, y + h/2)], z0, d, mat, min(bevel, d*.49, w*.49, h*.49), seg)
def disc(x, y, z0, r, d, mat, bevel=.6, n=48, sx=1, sy=1):
    return prism([(x + math.cos(a)*r*sx, y + math.sin(a)*r*sy) for a in [i*2*math.pi/n for i in range(n)]], z0, d, mat, min(bevel, d*.49), 3)
def tube(pts, r, mat, cyclic=False, res=4, taper=None):
    """A round rail through game-space points (x, y, z)."""
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, y, z) in zip(sp.points, pts): p.co = (x, -y, z, 1)
    if taper:
        for p, rr in zip(sp.points, taper): p.radius = rr
    sp.use_cyclic_u = cyclic; return smooth(link(bpy.data.objects.new('t', cu), mat))
def ellipse_pts(cx, cy, rx, ry, z, n=72): return [(cx + math.cos(a)*rx, cy + math.sin(a)*ry, z) for a in [i*2*math.pi/n for i in range(n)]]
def text(s, x, y, z, size, mat, rot=0, italic=False, depth=.25, outline=None, ol=.09):
    """3D lettering, centred; rot is the canvas rotation (radians, clockwise on screen)."""
    objs = []
    # the outline is a dark copy pushed down-right, like a printed drop shadow (an offset outline spikes at corners)
    for mm, dx, dz in [(mat, 0, 0)] + ([(outline, size*ol*.7, -.06)] if outline else []):
        cu = bpy.data.curves.new('txt', 'FONT'); cu.body = s; cu.font = FONTI if italic else FONT; cu.size = size*.82
        cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = depth; cu.bevel_depth = min(.12, depth*.45)
        o = link(bpy.data.objects.new('txt', cu), mm); o.location = V(x + dx, y + dx, z + depth + dz); o.rotation_euler = (0, 0, -rot); objs.append(o)
    return objs

# ---------------- lights, camera, render ----------------
def sun(energy, rot, col, angle):
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = energy; L.color = col; L.angle = R(angle)
    L.shadow_cascade_max_distance = 2000; L.shadow_cascade_count = 4; L.shadow_cascade_fade = .1
    o = bpy.data.objects.new('sun', L); COL.objects.link(o); o.rotation_euler = [R(a) for a in rot]; return o
def lights():
    sun(3.4, (-30, -26, 0), (1, .95, .88), 9)      # warm key from the upper left of the screen
    sun(.9, (34, 30, 0), (.65, .78, 1), 20)         # cool fill from the lower right
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (.42, .36, .55, 1); bg.inputs[1].default_value = .7
def camera(cx, cy, wu, hu):
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = max(wu, hu); cam.clip_start = 1; cam.clip_end = 600
    co = bpy.data.objects.new('cam', cam); COL.objects.link(co); co.location = V(cx, cy, 300); sc.camera = co
    sc.render.resolution_x = round(wu*PPU); sc.render.resolution_y = round(hu*PPU); sc.render.resolution_percentage = 100
def render(transparent):
    sc.render.engine = 'BLENDER_EEVEE'; e = sc.eevee; e.taa_render_samples = 64
    e.use_gtao = True; e.gtao_distance = 5; e.gtao_factor = 1.2; e.use_ssr = True; e.use_bloom = not transparent; e.bloom_intensity = .03; e.bloom_threshold = 1.2; e.bloom_radius = 4
    e.use_soft_shadows = True; e.shadow_cascade_size = '4096'; e.use_shadow_high_bitdepth = True; e.shadow_cube_size = '2048'
    sc.render.film_transparent = transparent; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)

# ---------------- printed meme props (flattened 3D, under the playfield's clear coat) ----------------
FLAT = .32
def grp(objs, cx, cy, rot=0, s=1, flat=FLAT):
    """Rotate/scale a set of objects built around (0,0) and move them to (cx, cy); squash them flat like a printed sticker."""
    e = bpy.data.objects.new('g', None); COL.objects.link(e)
    for o in objs: o.parent = e
    e.location = V(cx, cy, .05); e.rotation_euler = (0, 0, -rot); e.scale = (s, s, s*flat); return e
def emoji_face(kind, r=10):
    o = [sphere(0, 0, 0, r, 'emoji', (1, 1, .55))]
    ztop = r*.55
    if kind == 'laugh':
        for s in (-1, 1):
            o.append(tube([(s*r*.38 + math.cos(a)*r*.2, -r*.2 - math.sin(a)*r*.16, ztop) for a in [math.pi*i/10 for i in range(11)]], r*.07, 'ink'))
            o.append(sphere(s*r*.78, r*.02, ztop*.6, r*.2, 'tear', (1, 1.5, .6)))
        o.append(prism([(math.cos(a)*r*.5, r*.12 + math.sin(a)*r*.42) for a in [math.pi*i/20 for i in range(21)]], ztop - .6, 1.2, 'mouth', .3))
    elif kind == 'flushed':
        for s in (-1, 1):
            o.append(sphere(s*r*.36, -r*.15, ztop*.9, r*.24, 'white', (1, 1.15, .5)))
            o.append(sphere(s*r*.36, -r*.12, ztop*1.05, r*.11, 'eye', (1, 1, .5)))
            o.append(sphere(s*r*.6, r*.25, ztop*.85, r*.18, 'blush', (1, .7, .25)))
        o.append(sphere(0, r*.48, ztop*.85, r*.1, 'mouth', (1, 1, .4)))
    elif kind == 'money':
        for s in (-1, 1): o.append(text('$', s*r*.36, -r*.12, ztop - .3, r*.62, 'slime', depth=.5)[0])
        o.append(prism([(math.cos(a)*r*.5, r*.18 + math.sin(a)*r*.36) for a in [math.pi*i/20 for i in range(21)]], ztop - .6, 1.2, 'mouth', .3))
        o.append(rbox(0, r*.5, ztop - .4, r*.5, r*.22, 1.2, 'slime', .3))
    return o
def skull(r=9):
    o = [sphere(0, -r*.12, 0, r, 'bone', (1, .92, .55)), rbox(0, r*.72, 0, r*1.0, r*.55, r*.38, 'bone', 1.4)]
    for s in (-1, 1): o.append(sphere(s*r*.38, -r*.08, r*.42, r*.27, 'ink', (1, 1, .35)))
    o.append(prism([(-r*.12, r*.36), (r*.12, r*.36), (0, r*.16)], r*.42, .6, 'ink'))
    for i in range(-2, 3): o.append(rbox(i*r*.2, r*.82, r*.38, r*.06, r*.3, .6, 'ink', .1))
    return o
def moai(s=1):
    o = [rbox(0, 0, 0, 13*s, 26*s, 7*s, 'stone', 3*s)]
    o += [rbox(0, -6*s, 6*s, 14*s, 3.4*s, 2.6*s, 'stoned', 1.2*s)]                      # heavy brow
    o += [prism([(-2.2*s, -5*s), (2.2*s, -5*s), (3.6*s, 4*s), (-3.6*s, 4*s)], 6*s, 3.4*s, 'stone', 1.2*s)]   # long nose
    o += [rbox(0, 7.5*s, 6*s, 9*s, 1.8*s, 1.4*s, 'stoned', .6*s), rbox(0, 10.5*s, 5.6*s, 10*s, 3.2*s, 1.6*s, 'stone', 1*s)]   # pout + chin
    for sx in (-1, 1): o.append(rbox(sx*7.4*s, 0, 1*s, 2.6*s, 12*s, 5*s, 'stoned', 1*s))  # ears
    return o
def hundred():
    o = text('100', 0, -2, 0, 17, 'red', rot=-.12, italic=True, depth=1.2, outline='ink', ol=.07)
    o += [rbox(-1, 9, 0, 26, 2.4, 1.2, 'red', .5), rbox(-1.5, 13, 0, 22, 2.4, 1.2, 'red', .5)]
    return o
def bolt(s=1):
    pts = [(-3, -12), (5, -12), (1, -3), (7, -3), (-5, 13), (-1, 1), (-7, 1)]
    return [prism([(x*s, y*s) for x, y in pts], 0, 2.2*s, 'gold', .5*s)]
def cap():
    o = [sphere(0, -2, 0, 9, 'capred', (1, 1, .75)), prism([(math.cos(a)*9, 4 + math.sin(a)*7) for a in [math.pi*i/24 for i in range(25)]], 0, 1.4, 'capblue', .5)]
    o.append(sphere(0, -2, 6.6, 1.4, 'capblue', (1, 1, .6)))
    return o
def shades():
    o = []; px = 2.2
    rows = ['XXXXXXXXXXXXXXX', '.XXXXX.XXXXXX..', '.XWXXX.XWXXX...', '..XXX...XXX....']
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': o.append(rbox((i - 7)*px, (j - 1.5)*px, 0, px, px, 1.6, 'white' if ch == 'W' else 'ink', .15))
    return o
def flame(h=26, w=10):
    pts = []
    for t in [i/16 for i in range(17)]:
        y = -h*t; ww = w*(1 - t)**.7*(1 + .25*math.sin(t*9))
        pts.append((ww, y))
    pts = pts + [(-x*.9, y) for x, y in reversed(pts[1:-1])]
    inner = [(x*.5, y*.62 - 1) for x, y in pts]
    return [prism(pts, 0, 1.4, 'flame', .4), prism(inner, 1.2, .6, 'flamey', .2)]

ARROW = [(0, -10), (8.5, 1), (3.2, 1), (3.2, 9), (-3.2, 9), (-3.2, 1), (-8.5, 1)]
def star_pts(cx, cy, r0, r1): return [(cx + math.cos(-math.pi/2 + i*math.pi/5)*(r0 if i % 2 == 0 else r1), cy + math.sin(-math.pi/2 + i*math.pi/5)*(r0 if i % 2 == 0 else r1)) for i in range(10)]

# ---------------- the table ----------------
def floor_art(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]; wy = mth(n, L, 'MULTIPLY', Y, -1)
    ramp = n.new('ShaderNodeValToRGB'); r = ramp.color_ramp
    stops = [(0, '#1a0a5c'), (.3, '#45129f'), (.58, '#8f1584'), (.82, '#c8352e'), (1, '#ec8a1c')]
    r.elements[0].position, r.elements[0].color = stops[0][0], rgba(stops[0][1]); r.elements[1].position, r.elements[1].color = stops[-1][0], rgba(stops[-1][1])
    for p, c in stops[1:-1]: e = r.elements.new(p); e.color = rgba(c)
    L.new(mth(n, L, 'DIVIDE', wy, 700), ramp.inputs[0]); col = ramp.outputs[0]
    # sunburst behind the spinner
    dx = mth(n, L, 'SUBTRACT', X, GEOM['SPIN']['x']); dy = mth(n, L, 'SUBTRACT', wy, GEOM['SPIN']['y'])
    ang = mth(n, L, 'ARCTAN2', dy, dx); ray = mth(n, L, 'GREATER_THAN', mth(n, L, 'SINE', mth(n, L, 'MULTIPLY', ang, 14)), 0)
    dist = mth(n, L, 'SQRT', mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', dx, dx), mth(n, L, 'MULTIPLY', dy, dy)))
    fade = mth(n, L, 'MULTIPLY', ray, mth(n, L, 'MAXIMUM', mth(n, L, 'SUBTRACT', 1, mth(n, L, 'DIVIDE', dist, 330)), 0))
    col = mix(n, L, mth(n, L, 'MULTIPLY', fade, .16), col, '#ffe9a0')
    # printed halftone dots that grow toward the bottom
    gx = mth(n, L, 'SUBTRACT', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', X, 9)), .5); gy = mth(n, L, 'SUBTRACT', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', wy, 9)), .5)
    dd = mth(n, L, 'SQRT', mth(n, L, 'ADD', mth(n, L, 'MULTIPLY', gx, gx), mth(n, L, 'MULTIPLY', gy, gy)))
    dot = mth(n, L, 'LESS_THAN', dd, mth(n, L, 'MULTIPLY', mth(n, L, 'DIVIDE', wy, 700), .32))
    col = mix(n, L, mth(n, L, 'MULTIPLY', dot, .18), col, '#000000')
    L.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .38; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
    # glitter under the clear coat
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = .9; tc = n.new('ShaderNodeTexCoord'); L.new(tc.outputs['Object'], vo.inputs['Vector'])
    gl = mth(n, L, 'MULTIPLY', mth(n, L, 'LESS_THAN', vo.outputs['Distance'], .05), 1.4)
    b.inputs['Emission Color'].default_value = rgba('#ffd6f4'); L.new(gl, b.inputs['Emission Strength'])
def cabinet_art(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]
    st = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'SUBTRACT', X, Y), 24)), .22)
    L.new(mix(n, L, mth(n, L, 'MULTIPLY', st, .5), '#1a0a24', '#ff1f8f'), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .35
    b.inputs['Coat Weight'].default_value = .8
def hazard(n, L, sx, b):
    X, Y = sx.outputs[0], sx.outputs[1]
    st = mth(n, L, 'LESS_THAN', mth(n, L, 'FRACT', mth(n, L, 'DIVIDE', mth(n, L, 'ADD', X, Y), 22)), .5)
    L.new(mix(n, L, st, '#ffd21a', '#16101c'), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .3; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .05

def build_table():
    g = GEOM; X0, X1, Y0, Y1 = g['X_MIN'], g['X_MAX'], g['Y_MIN'], g['Y_MAX']
    # cabinet underneath everything, then the playfield floor cut to the table outline
    cab = rbox((X0 + X1)/2, (Y0 + Y1)/2, -4, X1 - X0 + 40, Y1 - Y0 + 40, 3, node_mat('cab', cabinet_art), 0)
    me = bpy.data.meshes.new('floor'); bm = bmesh.new(); vs = [bm.verts.new(V(x, y, 0)) for x, y in g['PF']]
    f = bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.to_mesh(me); bm.free(); link(bpy.data.objects.new('floor', me), node_mat('floor', floor_art))
    # plunger lane floor, darker
    rbox((g['XLANE'] + g['XR'])/2, 420, .02, g['XR'] - g['XLANE'] - 2, 560, .1, 'plate', 0)
    text('YEET LANE', 436, 445, .12, 12, 'yolk', rot=-math.pi/2, depth=.2, outline='ink')
    # rails: chain wall segments into polylines (skipping the slingshot edges, which are sprites)
    sl = set()
    for s in g['SLING']:
        for a, b in ((s['A'], s['B']), (s['B'], s['C']), (s['C'], s['A'])): sl.add((tuple(a), tuple(b))); sl.add((tuple(b), tuple(a)))
    walls = [s for s in g['segs'] if s['draw'] and s['kind'] == 'wall' and ((s['ax'], s['ay']), (s['bx'], s['by'])) not in sl]
    chains = []
    for s in walls:
        a, b = (s['ax'], s['ay']), (s['bx'], s['by'])
        if chains and chains[-1][-1] == a and chains[-1][0] is not None: chains[-1].append(b)
        else: chains.append([a, b])
    for c in chains:
        th = next(s['t'] for s in walls if (s['ax'], s['ay']) == c[0]); r = th + 1.4
        tube([(x, y, r*.8) for x, y in c], r, 'rail')
        tube([(x, y, r*1.55) for x, y in c], r*.32, 'railhi')                       # glossy yellow piping on top
        for p in (c[0], c[-1]): sphere(p[0], p[1], r*.8, r*1.05, 'chrome')        # chrome end caps
    # lane guide posts with rubber rings
    for s in g['segs']:
        if s['kind'] == 'post':
            tube([(s['ax'], s['ay'], 3.4), (s['bx'], s['by'], 3.4)], 3.2, 'chrome')
            for yy in (s['ay'], s['by']): tube(ellipse_pts(s['ax'], yy, 4.2, 4.2, 3.2, 32), 1.3, 'rubber', cyclic=True)
    # B R U H rollover inserts (unlit)
    for i, ch in enumerate('BRUH'):
        x = g['LANE_X'][i]; disc(x, g['LANE_Y'], 0, 11, .5, 'insert', .3); text(ch, x, g['LANE_Y'] + .5, .45, 15, 'inserttxt', depth=.2)
    # aprons: raised hazard-striped thumb rests, with name plates
    AL = [(X0, 560), (g['XL'], 560), (158, 634), (166, 646), (166, Y1 + 5), (X0, Y1 + 5)]
    AR = [(g['XLANE'], 560), (278, 634), (270, 646), (270, Y1 + 5), (X1 + 5, Y1 + 5), (X1 + 5, 560)]
    hz = node_mat('hazard', hazard)
    for A in (AL, AR): prism(A, 0, 9, hz, 2.2, 4)
    for x0 in (30, 298):
        rbox(x0 + 54, 645, 9, 112, 34, 3, 'railhi', 1.2); rbox(x0 + 54, 645, 11, 106, 28, 2.4, 'plate', 1)
    text('BRUHBALL', 84, 645, 13.4, 17, 'yolk', depth=.6, outline='ink', ol=.1)
    text('deep fry edition', 352, 645, 13.4, 11, 'pinktxt', italic=True, depth=.4)
    # microwave on the left wall: lying on its back, door up, so you see the window and buttons
    mw = g['MW']; bx0, bx1, by0, by1 = mw['bx0'], mw['bx1'], mw['by0'], mw['by1']
    rbox((bx0 + bx1)/2, (by0 + by1)/2, 0, bx1 - bx0, by1 - by0, 12, 'mwbody', 2)
    rbox(bx0 + 9.5, (by0 + by1)/2, 11.4, 16, by1 - by0 - 5, 1, 'glass', .5)
    rbox(bx0 + 18.6, (by0 + by1)/2, 11.6, 1.2, by1 - by0 - 10, 1.4, 'chrome', .5)
    for i in range(4): disc(bx0 + 21.2, by0 + 6 + i*6, 11.4, 1.5, 1.2, 'btnhot' if i == 0 else 'btn', .4, 20)
    text('NUKE IT', 34, 334, .1, 9, 'white', italic=True, depth=.2, outline='ink', ol=.14)
    # saucer hole at the microwave door
    disc(mw['x'], mw['y'], -.5, 8.6, .6, 'hole', .2); tube(ellipse_pts(mw['x'], mw['y'], 9.2, 9.2, .8, 48), 1.3, 'chrome', cyclic=True)
    # toilet drain between the flippers: porcelain bowl, gold seat, blue water, tank at the bottom
    tx, ty = g['TOILET']['x'], g['TOILET']['y']
    disc(tx, ty + 2, -.6, 45, 2, 'porcelain', .8, 72, 1, 19/45)
    disc(tx, ty + 2, 1.3, 36.5, .5, 'water', .2, 72, 1, 13/36.5)
    tube(ellipse_pts(tx, ty + 2, 44, 19, 2.6), 3, 'porcelain', cyclic=True)
    tube(ellipse_pts(tx, ty + 2, 39.5, 15.5, 5.2), 2.6, 'seatgold', cyclic=True)
    rbox(tx, ty + 29, 0, 52, 22, 16, 'porcelain', 2.5); rbox(tx, ty + 29, 15.4, 54, 24, 2, 'seatgold', .8)
    rbox(tx + 17, ty + 22, 17, 9, 2.2, 1.6, 'gold', .6)
    # printed playfield art: lettering
    text('DEEP FRIED', 218, 440, .1, 26, 'yolk', rot=-.1, depth=.35, outline='ink', ol=.08)
    text("it's giving pinball", 218, 548, .1, 11, 'white', rot=.04, italic=True, depth=.25, outline='ink', ol=.13)
    text('aura farming', 218, 392, .1, 11, 'white', rot=-.05, italic=True, depth=.25, outline='ink', ol=.13)
    text('NO CAP', 316, 492, .1, 15, 'slime', rot=.22, depth=.3, outline='ink', ol=.1)
    text('SKILL ISSUE ZONE', 218, 604, .1, 13, 'yolk', depth=.3, outline='ink', ol=.11)
    prism([(211, 615), (225, 615), (218, 625)], .1, .5, 'yolk', .3)
    # printed playfield art: 3D meme props, flattened under the clear coat
    grp(emoji_face('laugh', 13), 84, 226, -.3); grp(hundred(), 360, 206, .25, 1.15); grp(flame(34, 13), 128, 456, .1)
    grp(moai(1.25), 332, 418, -.15); grp(skull(12), 152, 486, .2); grp(shades(), 352, 352, -.25, 1.05); grp(cap(), 66, 352, .3, 1.25)
    grp(emoji_face('flushed', 12), 106, 516, -.2); grp(emoji_face('money', 12), 330, 516, .3)
    grp(flame(22, 8), 270, 318, .4); grp(flame(20, 7), 166, 318, -.3)
    for (x, y, s, r) in [(150, 372, .9, -.5), (288, 372, .9, .5)]: grp(bolt(s), x, y, r, 1, .5)
    # ramp mouths: a chrome lip on the floor, and an arrow insert that lights when the ramp is lit
    for R in g.get('RAMPS', []):
        cx = (R['mx0'] + R['mx1'])/2; rbox(cx, R['my'], 0, R['mx1'] - R['mx0'] - 2, 3, 1.2, 'chrome', .5)
        prism([(cx + x, R['my'] + 44 + y) for x, y in ARROW], 0, .5, 'insert', .2)
    for q in g.get('INLANES', []): prism(star_pts(q['x'], q['y'], 6.5, 2.8), 0, .5, 'insert', .2)
    # a printed ring under the fidget spinner
    tube(ellipse_pts(g['SPIN']['x'], g['SPIN']['y'], 41, 41, .2), .7, 'yolk', cyclic=True)

# ---------------- wire ramps, on their own transparent layer ----------------
def plastic(name, hexcol):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgba(hexcol); b.inputs['Roughness'].default_value = .06; b.inputs['Alpha'].default_value = .5
    b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02
    b.inputs['Emission Color'].default_value = rgba(hexcol); b.inputs['Emission Strength'].default_value = .3
    m.blend_method = 'BLEND'; m.show_transparent_back = False; return m
def ribbon(pts, nrm, o0, o1, dz0, dz1, mat, thick=.7):
    """A strip along a 3D path: each point gives an edge at offset o0 (height dz0) and o1 (height dz1) along its side normal."""
    me = bpy.data.meshes.new('rib'); bm = bmesh.new(); prev = None
    for (x, y, z), (nx, ny) in zip(pts, nrm):
        a = bm.verts.new(V(x + nx*o0, y + ny*o0, z + dz0)); b = bm.verts.new(V(x + nx*o1, y + ny*o1, z + dz1))
        if prev: bm.faces.new([prev[0], prev[1], b, a])
        prev = (a, b)
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new('rib', me), mat)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 0; return smooth(o)
def ramp_frame(R):
    P = R['pts']; S = [0]
    for i in range(1, len(P)): S.append(S[-1] + math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]))
    N = []
    for i in range(len(P)):
        a, b = P[max(0, i-1)], P[min(len(P)-1, i+1)]; tx, ty = b[0] - a[0], b[1] - a[1]; l = math.hypot(tx, ty) or 1
        N.append((-ty/l, tx/l))
    return P, S, N
def along(P, N, idx, off, dz): return [(P[i][0] + N[i][0]*off, P[i][1] + N[i][1]*off, P[i][2] + dz) for i in idx]
def ramp_label(R, P, S, N, z_up=.6):
    j = min(range(len(S)), key=lambda i: abs(S[i] - 48)); x, y, z = P[j]; tx, ty = -N[j][1], N[j][0]
    text(R['name'], x, y, z + z_up, 9.5, 'white', rot=math.atan2(-ty, -tx) - math.pi, italic=True, depth=.3, outline='ink', ol=.1)
def rot_rect(cx, cy, w, h, a):
    c, s_ = math.cos(a), math.sin(a)
    return [(cx + x*c - y*s_, cy + x*s_ + y*c) for x, y in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))]
def at_s(S, target): return min(range(len(S)), key=lambda i: abs(S[i] - target))
def battery(x, y, z, a):
    """A phone battery icon on 2%, lying flat on the ramp floor, pointing along angle a."""
    prism(rot_rect(x, y, 26, 12, a), z, .6, 'battbody', .3)
    tube([(px, py, z + .7) for px, py in rot_rect(x, y, 26, 12, a)], .9, 'cablew', cyclic=True)
    nx, ny = x + math.cos(a)*15, y + math.sin(a)*15; prism(rot_rect(nx, ny, 3, 6, a), z, 1.2, 'cablew', .3)
    fx, fy = x - math.cos(a)*9.5, y - math.sin(a)*9.5; prism(rot_rect(fx, fy, 3.2, 7.4, a), z + .5, .5, 'battred', .2)
def smooth01(a, b, x): t = min(1, max(0, (x - a)/(b - a))); return t*t*(3 - 2*t)
def path_line(P, N, idx, fo, fz):
    """Points along the ramp for indices idx, at side offset fo(i) and height fz(i) (functions of the index)."""
    return [(P[i][0] + N[i][0]*fo(i), P[i][1] + N[i][1]*fo(i), P[i][2] + fz(i)) for i in idx]
def twisted_pair(P, N, S, idx, fo, fz, c1, c2, rad=.85, period=9, r=.75):
    for ph, c in ((0, c1), (math.pi, c2)):
        tube(path_line(P, N, idx, lambda i: fo(i) + math.cos(S[i]*2*math.pi/period + ph)*rad,
                       lambda i: fz(i) + math.sin(S[i]*2*math.pi/period + ph)*rad), r, c, res=5)
def clear_channel(P, N, idx, col, k, w=12, h=5):
    q, n = [P[i] for i in idx], [N[i] for i in idx]; m = plastic('chan%d' % k, col)
    ribbon(q, n, -w, w, -2, -2, m, .6); ribbon(q, n, -w, -w, -2, h, m, .8); ribbon(q, n, w, w, -2, h, m, .8)
def turn_split(P):
    """Index where the ramp, past its highest point on the table, turns to run back down the screen."""
    imin = min(range(len(P)), key=lambda i: P[i][1])
    for i in range(imin, len(P) - 1):
        dx, dy = P[i+1][0] - P[i][0], P[i+1][1] - P[i][1]
        if dy > .85*math.hypot(dx, dy): return i
    return len(P) - 1
def build_ramps():
    style = os.environ.get('RAIL', 'real'); only = os.environ.get('RAMP_LAYER')
    for k, R in enumerate(GEOM['RAMPS']):
        if only and R.get('layer') != only: continue
        P, S, N = ramp_frame(R); allI = list(range(len(P)))
        col = ['#ff6fc4', '#5fe6ff'][k % 2]; pm = plastic('plastic%d' % k, col)
        ip = [i for i in allI if S[i] <= 104]; iw = [i for i in allI if S[i] >= 92]
        pp, pn = [P[i] for i in ip], [N[i] for i in ip]
        if style == 'real':
            # like a real machine: a clear plastic ramp from the mouth through the turnaround, then a steel wireform
            # return; posts hold it up, and a small sticker on the plastic is the only joke
            sp = turn_split(P); s0 = S[sp]
            ipl = [i for i in allI if S[i] <= s0 + 10]; iwf = [i for i in allI if S[i] >= s0 - 4]
            qp, qn = [P[i] for i in ipl], [N[i] for i in ipl]
            clearm = plastic('clear%d' % k, ['#ff9fd6', '#8fe6ff'][k % 2])
            ribbon(qp, qn, -11, 11, -1.2, -1.2, clearm, .6)
            ribbon(qp, qn, -11.5, -11.5, -1.2, 7.5, clearm, .9); ribbon(qp, qn, 11.5, 11.5, -1.2, 7.5, clearm, .9)
            for side in (-11.5, 11.5): tube(along(P, N, ipl, side, 7.6), .55, 'chrome', res=5)
            # steel entrance flap
            fl = [i for i in allI if S[i] <= 9]; ribbon([P[i] for i in fl], [N[i] for i in fl], -10.5, 10.5, -.4, -.4, 'chrome', .5)
            ramp_label(R, P, S, N, -.4)
            j = at_s(S, s0*.62); x, y, z = P[j]; tx, ty = -N[j][1], N[j][0]
            text(['NO BRAKES', 'MICROWAVE SAFE?'][k % 2], x, y, z - .3, 6.2, 'yolk', rot=math.atan2(-ty, -tx) - math.pi, italic=True, depth=.2)
            for off, dz in ((-4.8, -2.2), (4.8, -2.2), (-9.5, 3.6), (9.5, 3.6)): tube(along(P, N, iwf, off, dz), .85, 'wire', res=6)
            last = -99
            for i in iwf:
                if S[i] - last < 30: continue
                last = S[i]; x, y, z = P[i]
                tube([(x + N[i][0]*o, y + N[i][1]*o, z + dz) for o, dz in ((-9.5, 3.6), (-6.8, -1.4), (-4.8, -2.2), (4.8, -2.2), (6.8, -1.4), (9.5, 3.6))], .6, 'wire', res=5)
            # support posts down to the playfield, more of them on the high ramp
            step = 70 if R.get('layer') == 'hi' else 110
            for sv in [S[-1]*f for f in (.3, .55, .8)] + [s0 + step*n for n in range(1, 9) if s0 + step*n < S[-1] - 30]:
                i = at_s(S, sv); x, y, z = P[i]
                if z < 6: continue
                o = 11.5 if i in ipl else 9.5
                for sd in (-o, o): tube([(x + N[i][0]*sd, y + N[i][1]*sd, z - 1), (x + N[i][0]*sd, y + N[i][1]*sd, 0)], .9, 'chrome', res=6)
        elif style == 'wire':
            # clear plastic entrance, then a wireform: two rails underneath, two at the sides, U-shaped ties, support posts
            ribbon(pp, pn, -14, 14, .3, .3, pm); ribbon(pp, pn, -14, -14, .3, 8, pm, .9); ribbon(pp, pn, 14, 14, .3, 8, pm, .9)
            for side in (-14, 14): tube(along(P, N, ip, side, 8), .9, 'wire')
            ramp_label(R, P, S, N)
            for off, dz in ((-5.5, -1.5), (5.5, -1.5), (-10.5, 3.5), (10.5, 3.5)): tube(along(P, N, iw, off, dz), 1, 'wire')
            last = -99
            for i in iw:
                if S[i] - last < 15: continue
                last = S[i]; tube([(P[i][0] + N[i][0]*o, P[i][1] + N[i][1]*o, P[i][2] + dz) for o, dz in ((-10.5, 3.5), (-7.5, -2.5), (0, -3.4), (7.5, -2.5), (10.5, 3.5))], .75, 'wire')
            for i in iw[::40][1:]:
                for o in (-10.5, 10.5): x, y, z = P[i]; tube([(x + N[i][0]*o, y + N[i][1]*o, z + 3.5), (x + N[i][0]*o, y + N[i][1]*o, 0)], 1.2, 'wire')
        elif style == 'clean':
            # same entrance, then just three smooth rails and a few slim ties: far fewer lines
            ribbon(pp, pn, -12, 12, .3, .3, pm); ribbon(pp, pn, -12, -12, .3, 7, pm, .9); ribbon(pp, pn, 12, 12, .3, 7, pm, .9)
            ramp_label(R, P, S, N)
            for off, dz in ((-9, 2.5), (9, 2.5), (0, -2.5)): tube(along(P, N, iw, off, dz), 1.3, 'wire', res=6)
            last = -99
            for i in iw:
                if S[i] - last < 34: continue
                last = S[i]; x, y, z = P[i]
                tube([(x + N[i][0]*o, y + N[i][1]*o, z + dz) for o, dz in ((-9, 2.5), (-5, -1.8), (0, -2.5), (5, -1.8), (9, 2.5))], .55, 'wire')
        elif style == 'cable':
            # a charging cable: USB plug at the mouth, two white cable rails, a clear floor, a tip at the far end, phone on 2%
            col2 = ['pinktxt', 'ice'][k % 2]
            ribbon(P, N, -12, 12, -2, -2, plastic('cfloor%d' % k, col), .6)
            for side in (-11.5, 11.5): tube(along(P, N, allI, side, 3.5), 2.4, 'cablew', res=8)
            i0 = [i for i in allI if S[i] <= 16]; i1 = [i for i in allI if 12 <= S[i] <= 34]; i2 = [i for i in allI if 30 <= S[i] <= 36]
            q0, n0 = [P[i] for i in i0], [N[i] for i in i0]
            ribbon(q0, n0, -13.5, 13.5, .2, .2, 'chrome', .8); ribbon(q0, n0, -13.5, -13.5, .2, 6, 'chrome', 1.4); ribbon(q0, n0, 13.5, 13.5, .2, 6, 'chrome', 1.4)
            for a_, b_ in ((i1, 'cablew'), (i2, col2)):
                q, n = [P[i] for i in a_], [N[i] for i in a_]
                ribbon(q, n, -14.5, -14.5, .2, 9, b_, 3); ribbon(q, n, 14.5, 14.5, .2, 9, b_, 3)
            ramp_label(R, P, S, N, -1.2)
            j = at_s(S, 92); x, y, z = P[j]; a = math.atan2(P[min(j + 2, len(P) - 1)][1] - P[j - 2][1], P[min(j + 2, len(P) - 1)][0] - P[j - 2][0])
            battery(x, y, z - 1.4, a); tx, ty = -N[j][1], N[j][0]
            j2 = at_s(S, 116); x2, y2, z2 = P[j2]; text('2%', x2, y2, z2 - 1.2, 13, 'battred', rot=math.atan2(-ty, -tx) - math.pi, italic=True, depth=.3, outline='ink', ol=.12)
            ie = [i for i in allI if S[i] >= S[-1] - 12]; q, n = [P[i] for i in ie], [N[i] for i in ie]
            ribbon(q, n, -12.5, -12.5, -2, 5, 'chrome', 1.4); ribbon(q, n, 12.5, 12.5, -2, 5, 'chrome', 1.4)
            ie = [i for i in allI if S[-1] - 22 <= S[i] <= S[-1] - 11]; q, n = [P[i] for i in ie], [N[i] for i in ie]
            ribbon(q, n, -13.5, -13.5, -2, 7, 'cablew', 2.6); ribbon(q, n, 13.5, 13.5, -2, 7, 'cablew', 2.6)
        elif style == 'copper':
            # copper wire: insulated rails at the mouth, stripped back to bare twisted copper the rest of the way, and a tag
            ins = ['insred', 'insblue'][k % 2]
            ribbon(pp, pn, -12, 12, .3, .3, pm); ribbon(pp, pn, -12, -12, .3, 7, pm, .9); ribbon(pp, pn, 12, 12, .3, 7, pm, .9)
            for side in (-12, 12): tube(along(P, N, ip, side, 7), 1.9, ins, res=6)
            ramp_label(R, P, S, N)
            rails = ((-9, 2.5), (9, 2.5), (0, -2.5))
            for off, dz in rails:
                for st in range(3):
                    pts = []
                    for i in iw:
                        ang = S[i]*2*math.pi/10 + st*2*math.pi/3; x, y, z = P[i]; o = off + math.cos(ang)*.95
                        pts.append((x + N[i][0]*o, y + N[i][1]*o, z + dz + math.sin(ang)*.95))
                    tube(pts, .72, 'copperhi' if st == 0 else 'copper', res=5)
            # where the insulation stops: a little flare of loose strands
            j = at_s(S, 98); x, y, z = P[j]; tx, ty = -N[j][1], N[j][0]
            for side in (-12, 12):
                bx, by = x + N[j][0]*side, y + N[j][1]*side
                for f in (-1.6, 0, 1.6): tube([(bx, by, z + 7), (bx + tx*5 + N[j][0]*f, by + ty*5 + N[j][1]*f, z + 7 + f*.4)], .4, 'copper')
            last = -99
            for i in iw:
                if S[i] - last < 40: continue
                last = S[i]; x, y, z = P[i]
                tube([(x + N[i][0]*o, y + N[i][1]*o, z + dz) for o, dz in ((-9, 2.5), (-5, -1.8), (0, -2.5), (5, -1.8), (9, 2.5))], .55, 'copper')
            # one paper tag, hung off the SEND IT rail on its way down the right side, in a clear spot
            if k == 0:
                j = min((i for i in allI if S[i] > S[-1]*.5), key=lambda i: abs(P[i][1] - 302)); x, y, z = P[j]
                sd = 1 if (218 - x)*N[j][0] > 0 else -1; hx, hy = x + N[j][0]*9*sd, y + N[j][1]*9*sd
                cx_, cy_ = hx - 22, y + 8
                tube([(hx, hy, z + 2.5), (hx - 6, hy + 3, z - 1), (cx_ + 15, cy_ - 2, z - 2.5)], .45, 'string')
                prism(rot_rect(cx_, cy_, 32, 15, -.12), z - 4, .6, 'tag', .5); disc(cx_ + 12.5, cy_ - 1.5, z - 3.3, 1.4, .3, 'ink', .1, 16)
                text('STOLEN', cx_ - 2, cy_ + .4, z - 3.3, 7.4, 'ink', rot=.12, depth=.2)
        elif style == 'wrap':
            # a charging cable coiled around a clear tube ramp, plug at the mouth, split open into bare wires at the end
            clear_channel(P, N, allI, col, k)
            Lend = S[-1] - 34
            iw2 = [i for i in allI if 14 <= S[i] <= Lend]
            tube(path_line(P, N, iw2, lambda i: math.cos(S[i]*2*math.pi/26)*13.5, lambda i: 1.5 + math.sin(S[i]*2*math.pi/26)*7), 2.3, 'cablew', res=8)
            i0 = [i for i in allI if S[i] <= 14]; q0, n0 = [P[i] for i in i0], [N[i] for i in i0]
            ribbon(q0, n0, -14, 14, .2, .2, 'chrome', .8); ribbon(q0, n0, -14, -14, .2, 6.5, 'chrome', 1.4); ribbon(q0, n0, 14, 14, .2, 6.5, 'chrome', 1.4)
            ramp_label(R, P, S, N, -1.2)
            # the split: the white jacket stops, three coloured wires and the foil shield fan out along the channel
            j = at_s(S, Lend); a0 = Lend*2*math.pi/26; o0, z0 = math.cos(a0)*13.5, 1.5 + math.sin(a0)*7
            ie = [i for i in allI if S[i] >= Lend]
            for c, to, tz in (('wRed', -8, 3), ('pGr', 0, -2.6), ('pWh', 8, 3), ('shield', 13, 5.5)):
                tube(path_line(P, N, ie, lambda i, to=to, tz=tz: o0 + (to - o0)*smooth01(Lend, Lend + 16, S[i]), lambda i, tz=tz: z0 + (tz - z0)*smooth01(Lend, Lend + 16, S[i])), .95 if c != 'shield' else 1.2, c, res=5)
            x, y, z = P[j]; tube([(x + N[j][0]*o0, y + N[j][1]*o0, z + z0 - .01), (x + N[j][0]*o0 + .01, y + N[j][1]*o0, z + z0)], 3, 'cablew')
        elif style == 'cat6':
            # a Cat 6 cable: blue jacket at the mouth, cut back so the four coloured twisted pairs fan out into the rails,
            # and a clear RJ45 plug at the far end
            clear_channel(P, N, allI, '#9fc6ff', k, 11.5, 2)
            ij = [i for i in allI if S[i] <= 58]; qj, nj = [P[i] for i in ij], [N[i] for i in ij]
            ribbon(qj, nj, -14, 14, -.2, -.2, 'cat6', 1.2); ribbon(qj, nj, -14, -14, -.2, 9, 'cat6', 3); ribbon(qj, nj, 14, 14, -.2, 9, 'cat6', 3)
            ramp_label(R, P, S, N, .4)
            pairs = (('pOr', -10, 3.5), ('pGr', 10, 3.5), ('pBl', -4.5, -2.6), ('pBr', 4.5, -2.6))
            ip2 = [i for i in allI if S[i] >= 50]
            for c, to, tz in pairs:
                st = (to*.25, 6)
                twisted_pair(P, N, S, ip2, lambda i, to=to, st=st: st[0] + (to - st[0])*smooth01(52, 78, S[i]),
                             lambda i, tz=tz, st=st: st[1] + (tz - st[1])*smooth01(52, 78, S[i]), c, 'pWh', 1.45, 14, 1.3)
            # the cut jacket edge, and the plug at the end
            j = at_s(S, 58); x, y, z = P[j]
            tube([(x + N[j][0]*o, y + N[j][1]*o, z + dz) for o, dz in ((-14, 9), (-14, -.2), (14, -.2), (14, 9))], 1, 'cat6')
            ie = [i for i in allI if S[i] >= S[-1] - 16]; q, n = [P[i] for i in ie], [N[i] for i in ie]
            pl = plastic('rj%d' % k, '#e8f4ff'); ribbon(q, n, -12, 12, -2.5, -2.5, pl, 1.6); ribbon(q, n, -12, -12, -2.5, 6, pl, 2.4); ribbon(q, n, 12, 12, -2.5, 6, pl, 2.4)
            for g8 in range(8): tube(path_line(P, N, ie[-8:], lambda i, g8=g8: -7 + g8*2, lambda i: -1.6), .45, 'gold')
        elif style == 'earbuds':
            # an earbud cable: two thin white rails, one tangled knot on the way, and a Y split into two earbuds at the end
            clear_channel(P, N, allI, col, k, 11, 3)
            Ly = S[-1] - 40; im = [i for i in allI if S[i] <= Ly + 1]
            for side in (-1, 1): tube(path_line(P, N, im, lambda i, side=side: side*11, lambda i: 3), 1.6, 'bud', res=6)
            ramp_label(R, P, S, N, -1.4)
            # the knot: a few loose loops wrapped round the left rail near the middle
            j = at_s(S, S[-1]*.36); x, y, z = P[j]; tx, ty = -N[j][1], N[j][0]
            for lp in range(3):
                pts = []
                for t in range(25):
                    a = t/24*2*math.pi; along_ = (t/24 - .5)*7 + (lp - 1)*4.5
                    pts.append((x + tx*along_ + N[j][0]*(-11 + math.cos(a)*3.6), y + ty*along_ + N[j][1]*(-11 + math.cos(a)*3.6), z + 3 + math.sin(a)*3.6))
                tube(pts, .9, 'bud', res=5)
            # the Y: both rails pull together, then split into the two earbud leads
            iy = [i for i in allI if S[i] >= Ly]
            for side in (-1, 1):
                tube(path_line(P, N, iy, lambda i, side=side: side*(11 - 6*smooth01(Ly, Ly + 12, S[i]) + 9*smooth01(Ly + 18, S[-1], S[i])), lambda i: 3), 1.6, 'bud', res=6)
                j = len(P) - 1; x, y, z = P[j]; bx, by = x + N[j][0]*side*18, y + N[j][1]*side*18
                sphere(bx, by, z + 5, 9, 'bud', (1, 1, .8), 40); disc(bx, by, z + 11.4, 5, .6, 'grey', .3, 32)
                sphere(bx + N[j][0]*side*6, by + N[j][1]*side*6, z + 3, 4, 'bud', (1, 1, .8), 20)
            j = at_s(S, Ly + 14); x, y, z = P[j]; disc(x, y, z + 2, 3, 3, 'bud', .8, 24)
        elif style == 'splitcable':
            # a fat black cable you ride inside: whole at the mouth, then split open lengthways so the jacket peels back
            # into the walls and the coloured wires inside become the floor; a USB-C plug at the far end
            ij = [i for i in allI if S[i] <= 44]
            tube(path_line(P, N, ij, lambda i: 0, lambda i: 1), 13.5, 'jackblk', res=10)
            io = [i for i in allI if S[i] >= 36]; q, n = [P[i] for i in io], [N[i] for i in io]
            ribbon(q, n, -13, -13, -3, 7, 'jackblk', 2.6); ribbon(q, n, 13, 13, -3, 7, 'jackblk', 2.6)
            ribbon(q, n, -11.4, -11.4, -2, 5.5, 'shield', .6); ribbon(q, n, 11.4, 11.4, -2, 5.5, 'shield', .6)
            for c, o in (('wRed', -6), ('pWh', -2), ('pGr', 2), ('jackblk', 6)):
                tube(path_line(P, N, io, lambda i, o=o: o*smooth01(36, 60, S[i]), lambda i: -3.2), 1.9, c, res=6)
            for side in (-13, 13): tube(along(P, N, io, side, 7.2), 1.6, 'jackblk', res=6)
            j = at_s(S, 46); x, y, z = P[j]
            text('5V 3A', P[at_s(S, 20)][0], P[at_s(S, 20)][1], P[at_s(S, 20)][2] + 14.6, 8, 'white', rot=0, italic=True, depth=.2)
            ie = [i for i in allI if S[i] >= S[-1] - 14]; q, n = [P[i] for i in ie], [N[i] for i in ie]
            ribbon(q, n, -11, 11, -2.5, -2.5, 'chrome', 1); ribbon(q, n, -11, -11, -2.5, 4, 'chrome', 1.6); ribbon(q, n, 11, 11, -2.5, 4, 'chrome', 1.6)
        elif style == 'spaghetti':
            # spaghetti: each rail is a loose twist of noodles, with sauce dripped on, and a fork twirl at the end
            ribbon(pp, pn, -12, 12, .3, .3, pm); ribbon(pp, pn, -12, -12, .3, 7, pm, .9); ribbon(pp, pn, 12, 12, .3, 7, pm, .9)
            ramp_label(R, P, S, N)
            iw3 = [i for i in allI if 92 <= S[i] <= S[-1] - 6]
            for off, dz in ((-9.5, 3), (9.5, 3), (0, -2.5)):
                for st in range(3):
                    tube(path_line(P, N, iw3, lambda i, st=st, off=off: off + math.cos(S[i]*2*math.pi/28 + st*2.09)*1.3,
                                   lambda i, st=st, dz=dz: dz + math.sin(S[i]*2*math.pi/28 + st*2.09)*1.3), .85, 'pasta', res=5)
            n_ = 0
            for i in iw3[::1]:
                if int(S[i]) % 57 != 0: continue
                n_ += 1; x, y, z = P[i]; side = -9.5 if n_ % 2 else 9.5
                sphere(x + N[i][0]*side, y + N[i][1]*side, z + 4.2, 3.2, 'sauce', (1.3, 1.3, .45), 24)
                sphere(x + N[i][0]*(side + 1.5), y + N[i][1]*(side + 1.5), z + 5.2, .7, 'parsley', (1.4, 1, .4), 8)
            # fork twirl at the exit: a nest of noodles round a fork
            x, y, z = P[-1]; tx, ty = P[-1][0] - P[-6][0], P[-1][1] - P[-6][1]; l = math.hypot(tx, ty) or 1; tx, ty = tx/l, ty/l
            cx, cy = x + tx*10, y + ty*10
            for lp in range(5):
                rr = 6 - lp*.6
                tube([(cx + math.cos(a/30*2*math.pi)*rr, cy + math.sin(a/30*2*math.pi)*rr, z + 2 + lp*1.4) for a in range(31)], .9, 'pasta', cyclic=True, res=5)
            tube([(cx, cy, z + 10), (cx + tx*26, cy + ty*26, z + 12)], 1.3, 'chrome', res=6)
            for t4 in (-1.5, -.5, .5, 1.5): tube([(cx - ty*t4*1.6, cy + tx*t4*1.6, z + 9), (cx - ty*t4*1.6 - tx*8, cy + tx*t4*1.6 - ty*8, z + 7)], .45, 'chrome')
            sphere(cx, cy, z + 9.5, 2.6, 'sauce', (1.2, 1.2, .5), 20)
        elif style == 'channel':
            # one tinted clear half-pipe the whole way, with chrome lips
            ribbon(P, N, -12, 12, -2, -2, pm); ribbon(P, N, -12, -12, -2, 6, pm, .9); ribbon(P, N, 12, 12, -2, 6, pm, .9)
            for side in (-12, 12): tube(along(P, N, allI, side, 6), 1.1, 'chrome', res=6)
            ramp_label(R, P, S, N, -1.4)
        elif style == 'neon':
            # two glowing rails over a dark smoked floor
            neon = ['neonpink', 'neoncyan'][k % 2]
            ribbon(P, N, -10, 10, -2.5, -2.5, plastic('smoke%d' % k, '#2a1f3a'))
            for side in (-9, 9): tube(along(P, N, allI, side, 2), 1.3, neon, res=6)
            ramp_label(R, P, S, N, -2)
        elif style == 'toy':
            # an opaque rounded toy track, pastel with white lips
            body = ['toypink', 'toymint'][k % 2]
            ribbon(P, N, -12, 12, -2.5, -2.5, body, 2); ribbon(P, N, -12, -12, -2.5, 5, body, 2.4); ribbon(P, N, 12, 12, -2.5, 5, body, 2.4)
            for side in (-12, 12): tube(along(P, N, allI, side, 5.2), 1.6, 'toylip', res=6)
            ramp_label(R, P, S, N, -1.4)
        x, y, z = P[-1]
        if R['out'] == 'mw': tube(ellipse_pts(x, y, 10, 10, z - 1, 40), 1.1, 'chrome' if style == 'real' else 'neonpink' if style == 'neon' else 'toylip' if style == 'toy' else 'copper' if style == 'copper' else 'chrome' if style == 'cable' else 'wire', cyclic=True)

# ---------------- mock-up parts: alternative bumpers and slings, in place ----------------
def bumper_alt(style, hot=False):
    r = 17
    if style == 'cushion': return bumper(hot)  # now the ring light
    if style == 'donut':
        bpy.ops.mesh.primitive_torus_add(major_radius=11.5, minor_radius=6.5, major_segments=64, minor_segments=24, location=(0, 0, 6.5))
        d = bpy.context.active_object; d.scale = (1, 1, .75); d.data.materials.append(M('dough')); smooth(d)
        bpy.ops.mesh.primitive_torus_add(major_radius=11.5, minor_radius=6.2, major_segments=64, minor_segments=24, location=(0, 0, 7.6))
        gz = bpy.context.active_object; gz.scale = (1.01, 1.01, .7); gz.data.materials.append(M('glazehot' if hot else 'glaze')); smooth(gz)
        o = [disc(0, 0, 0, r + 2.6, 2.4, 'chrome', 1, 64), d, gz]
        for n in range(22):
            a = n * 2.399; rad = 8 + (n * 37 % 9); x, y = math.cos(a)*rad, math.sin(a)*rad; b = n * 1.3
            o.append(tube([(x - math.cos(b)*1.6, y - math.sin(b)*1.6, 12.2), (x + math.cos(b)*1.6, y + math.sin(b)*1.6, 12.2)], .7, ['sprY', 'sprB', 'sprW', 'sprG'][n % 4]))
        return o
    if style == 'boba':
        o = [disc(0, 0, 0, r + 2.6, 3, 'chrome', 1, 64), disc(0, 0, 2.5, r - .5, 11, 'milktea', 2.5, 64)]
        for rad, cnt in ((5, 6), (10.2, 12)):
            for n in range(cnt): a = n*2*math.pi/cnt + rad; o.append(sphere(math.cos(a)*rad, math.sin(a)*rad, 13.4, 2.7, 'pearl2', (1, 1, .6), 20))
        o.append(sphere(0, 0, 13.4, 2.7, 'pearl2', (1, 1, .6), 20))
        o.append(tube(ellipse_pts(0, 0, r - .8, r - .8, 14), 1.1, 'chrome', cyclic=True))
        o.append(tube([(-2, 2, 12), (7, -8, 26)], 3.2, 'glazehot' if hot else 'straw', res=8))
        return o
    if style == 'ringlight': return ring_light(hot)
    if style == 'ringlight_old':
        o = [disc(0, 0, 0, r + 2.6, 3, 'chrome', 1, 64)]
        bpy.ops.mesh.primitive_torus_add(major_radius=r - 2.5, minor_radius=3, major_segments=64, minor_segments=20, location=(0, 0, 6))
        t = bpy.context.active_object; t.data.materials.append(M('glazehot' if hot else 'ringlit')); smooth(t); o.append(t)
        o.append(rbox(0, 0, 3, 3, 4, 3, 'chrome', .5))
        o.append(rbox(0, 0, 5.5, 9.5, 17, 1.6, 'phone', 1.2)); o.append(rbox(0, .4, 6.9, 8, 14.2, .4, 'screen', .4))
        return o
    if style == 'popit':
        o = [disc(0, 0, 0, r + 2.6, 2.5, 'chrome', 1, 64), disc(0, 0, 2, r + .5, 2.5, 'popB', 1.2, 64)]
        rings = [(0, 1, 'popR'), (4.7, 6, 'popO'), (9.2, 11, 'popY'), (13.6, 16, 'popG')]
        for rad, cnt, mat in rings:
            for n in range(cnt):
                a = n*2*math.pi/cnt; o.append(sphere(math.cos(a)*rad, math.sin(a)*rad, 4.3, 2.15, 'glazehot' if hot else mat, (1, 1, .7), 20))
        return o
    if style == 'jelly':
        o = [disc(0, 0, 0, r + 2.6, 3, 'chrome', 1, 64), sphere(0, 0, 3, r - .5, 'jellyhot' if hot else 'mint', (1, 1, .62), 56)]
        o.append(prism(star_pts(0, 0, 6, 2.6), 3 + (r - .5)*.62 - .4, .8, 'white', .3))
        return o
    if style == 'sub':
        o = [disc(0, 0, 0, r + 2.6, 4, 'chrome', 1, 64), disc(0, 0, 3.8, r, 1.6, 'surround', .8, 64)]
        o.append(sphere(0, 0, 2, r - 3.2, 'cone', (1, 1, .25), 48))
        o.append(sphere(0, 0, 5, 5.2, 'glazehot' if hot else 'chrome', (1, 1, .6), 40))
        for n in range(6): a = n * math.pi / 3; o.append(sphere(math.cos(a)*(r + .8), math.sin(a)*(r + .8), 4, 1.1, 'grey', (1, 1, .6), 16))
        return o
def sling_alt(i, style):
    s = GEOM['SLING'][i]; pts = [s['A'], s['B'], s['C']]; A, C = s['A'], s['C']
    cx = sum(p[0] for p in pts)/3; cy = sum(p[1] for p in pts)/3
    inset = [(cx + (x - cx)*.93, cy + (y - cy)*.93) for x, y in pts]
    body, rub, txt = {'jelly': ('jelly', 'rubber', 'jellytxt'), 'clean': ('flipwhite', 'fliprubber', None), 'candy': ('lav', 'candyrub', 'white')}[style]
    o = [prism(inset, 0, 8, body, 3, 5), tube([(C[0], C[1], 4), (A[0], A[1], 4)], 2.6, rub)]
    if style == 'clean': o.append(tube([(P[0], P[1], 4) for P in (A, s['B'], C)], 2.2, rub))
    for P in (A, s['B'], C): o.append(disc(P[0], P[1], 0, 3.4, 9, 'chrome', .8, 24))
    if txt: o += text('YEET', cx, cy, 8, 9, txt, rot=(1.05 if i == 0 else -1.05), depth=.4)
    return o
def meatball(r=16):
    o = [sphere(0, 0, r, r, 'meat', (1, 1, 1), 48)]
    for n in range(46):
        u = (n + .5)/46; th = math.acos(1 - 2*u); ph = n*2.39996
        if math.cos(th) < -.2: continue
        x, y, z = math.sin(th)*math.cos(ph)*r*.93, math.sin(th)*math.sin(ph)*r*.93, r + math.cos(th)*r*.93
        o.append(sphere(x, y, z, r*(.17 + (n*7 % 5)*.025), ['meatd', 'meatl', 'meat'][n % 3], (1, 1, 1), 12))
    o.append(sphere(-r*.12, -r*.1, r*1.55, r*.62, 'sauce', (1.15, 1, .42), 32))
    for n in range(7):
        a = n*.9 + .4; o.append(sphere(math.cos(a)*r*.45, math.sin(a)*r*.4, r*1.83, r*.07, 'parsley', (1.6, 1, .4), 8))
    return o
def build_parts():
    bs, ss = os.environ.get('BUMP', 'cushion'), os.environ.get('SLING', 'jelly')
    if os.environ.get('BALL') == 'meatball':
        e = place(meatball(), 218, 470); e.scale = (2, 2, 2)
        for x, y in ((150, 600), (286, 560)): e = place(meatball(), x, y); k = 8/16; e.scale = (k, k, k)
        if bs == 'none': return
    for b in GEOM['BUMPERS']:
        e = place(bumper_alt(bs), b['x'], b['y']); k = b['r']/17; e.scale = (k, k, k)
    for i in range(2): sling_alt(i, ss)
    sp = GEOM['SPIN']; place(s_spinner(), sp['x'], sp['y'])

# ---------------- moving parts, on one sprite sheet ----------------
SPR = []   # (name, w, h, ax, ay, builder)  cell in game units, (ax, ay) = anchor inside the cell
def sprite(name, w, h, ax, ay):
    def deco(f): SPR.append((name, w, h, ax, ay, f)); return f
    return deco
def place(objs, x, y):
    e = bpy.data.objects.new('g', None); COL.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = V(x, y, 0); return e
def ring_light(hot):
    """A ring light seen from the front: thin LED ring in a dark housing, a bracket up the middle holding a phone."""
    r = 17; o = [tube(ellipse_pts(0, 0, 17.6, 17.6, 1.6, 72), 1.8, 'chrome', cyclic=True)]                # chrome skirt, hollow middle
    for maj, mnr, z, mat, sz in ((14.2, 2.5, 6.5, 'rlhouse', .7), (14.2, 1.75, 8, 'ringhot' if hot else 'ringlit', .55)):
        bpy.ops.mesh.primitive_torus_add(major_radius=maj, minor_radius=mnr, major_segments=72, minor_segments=20, location=(0, 0, z))
        t = bpy.context.active_object; t.scale = (1, 1, sz); t.data.materials.append(M(mat)); smooth(t); o.append(t)
    o.append(rbox(0, 8.2, 5.2, 2.2, 11.6, 1.4, 'chrome', .5))                       # bracket from the ring to the phone
    o.append(rbox(0, 0, 6.2, 7.6, 12.8, 1.4, 'phone', 1.1)); o.append(rbox(0, .3, 7.6, 6.2, 10.6, .3, 'flashw' if hot else 'screen', .5))
    for y in (-6.7, 6.7): o.append(rbox(0, y, 7.4, 9.4, 1.6, 1.8, 'chrome', .6))      # the clamp jaws
    o.append(sphere(0, 15.6, 6.5, 1.6, 'chrome', (1, 1, .8), 16))                      # tilt knob at the bottom
    return o
def bumper(hot): return ring_light(hot)
@sprite('bumper', 50, 50, 25, 25)
def s_bumper(): return bumper(False)
@sprite('bumperHot', 50, 50, 25, 25)
def s_bumper_hot(): return bumper(True)
def hotdog(sign):
    """Floppy hot dog flipper, pivot at (0,0), pointing along +x (sign 1) or -x (sign -1)."""
    o = []; L = 44
    xs = [i*L/10 for i in range(11)]
    for side in (-1, 1):
        o.append(tube([(sign*(x - 3), side*(3.7 - x*.03), 3.4 - x*.02) for x in xs], 3.6, 'bun', taper=[1 - x/L*.36 for x in xs]))
    o.append(tube([(sign*(x - 4.5), 0, 5.2 - x*.03) for x in [i*(L + 2)/10 for i in range(11)]], 4.4, 'sausage', taper=[1 - i*.033 for i in range(11)]))
    zz = [(sign*(2 + i*3.6), (1.7 if i % 2 else -1.7)*(1 - i*.03), 9.3 - i*.12) for i in range(11)]
    o.append(tube(zz, .85, 'mustard'))
    o.append(disc(0, 0, 9.2, 2.3, 1.2, 'chrome', .4, 24))
    return o
@sprite('flipL', 66, 26, 12, 13)
def s_flipL(): return hotdog(1)
@sprite('flipR', 66, 26, 54, 13)
def s_flipR(): return hotdog(-1)
@sprite('ball', 40, 40, 20, 20)
def s_ball(): return [sphere(0, 0, 16, 16, 'ball', (1, 1, 1), 64)]       # modelled at radius 16 (2x), drawn at the ball's radius
@sprite('eye', 20, 20, 10, 10)
def s_eye(): return [sphere(0, 0, 0, 8, 'eyewhite', (1, 1, .7), 40)]
@sprite('spinner', 84, 84, 42, 42)
def s_spinner():
    o = []
    for k, lob in enumerate(['lobeg', 'lobep', 'lobec']):
        a = k*2*math.pi/3; cx, cy = math.cos(a)*27, math.sin(a)*27
        o.append(tube([(math.cos(a)*6, math.sin(a)*6, 3), (math.cos(a)*22, math.sin(a)*22, 3)], 4.4, 'spinbody'))
        o.append(disc(cx, cy, 0, 8.4, 5.6, lob, 1.6, 48)); o.append(disc(cx, cy, 5, 3.6, 1.4, 'chrome', .5, 32))
    o.append(disc(0, 0, 0, 10, 7, 'seatgold', 2, 48)); o.append(disc(0, 0, 6.6, 3.4, 1.4, 'chrome', .5, 32))
    return o
for _i in range(2):
    for _hot in (False, True):
        def _mk(i=_i, hot=_hot):
            s = GEOM['SLING'][i]; pts = [s['A'], s['B'], s['C']]; x0 = min(p[0] for p in pts) - 7; y0 = min(p[1] for p in pts) - 7
            w = max(p[0] for p in pts) + 7 - x0; h = max(p[1] for p in pts) + 7 - y0
            def build():
                cx = sum(p[0] for p in pts)/3; cy = sum(p[1] for p in pts)/3
                inset = [(cx + (x - cx)*.93, cy + (y - cy)*.93) for x, y in pts]
                o = [prism(inset, 0, 8, 'jellyhot' if hot else 'jelly', 3, 5)]
                A, C = s['A'], s['C']; o.append(tube([(C[0], C[1], 4), (A[0], A[1], 4)], 2.6, 'rubber'))
                for P in (A, s['B'], C): o.append(disc(P[0], P[1], 0, 3.4, 9, 'chrome', .8, 24))
                o += text('YEET', cx, cy, 8, 9, 'jellytxt', rot=(1.05 if i == 0 else -1.05), depth=.4)
                return o
            SPR.append(('sling%d%s' % (i, 'Hot' if hot else ''), w, h, -x0, -y0, build))
        _mk()
@sprite('npc', 16, 28, 8, 14)
def s_npc():
    o = [rbox(0, 0, 0, 7, 22, 7, 'greyd', 1.6)]
    o.append(sphere(0, -4.5, 7, 2.6, 'grey', (1, 1, .5))); o.append(sphere(0, 3, 6.6, 3.2, 'grey', (1, 1.2, .35)))
    return o
for _k, _mat, _txt in (('W', 'wtile', 'W'), ('L', 'ltile', 'L')):
    def _mk2(k=_k, mat=_mat, txt=_txt):
        def build(): return [rbox(0, 0, 0, 7, 17, 7, mat, 1.6)] + text(txt, 0, 0, 6.8, 9, 'ink', rot=math.pi/2, depth=.4)
        SPR.append(('stand' + k, 14, 24, 7, 12, build))
    _mk2()
@sprite('standCAM', 30, 26, 22, 13)
def s_cam():
    o = [rbox(0, 0, 0, 7, 17, 7, 'ctile', 1.6)]
    o += [rbox(-13, 0, 0, 12, 18, 7, 'camblack', 1.8), disc(-13, 0, 6.6, 5, 2.4, 'camblack', .8, 40), disc(-13, 0, 8.6, 3.4, .8, 'glass', .3, 40)]
    o += [rbox(-13, -10, 3, 5, 3, 3, 'camblack', .8), disc(-17.4, 6.4, 6.6, 1.2, 1, 'btnhot', .3, 16)]
    return o
for _i, _ch in enumerate('BRUH'):
    def _mk3(ch=_ch):
        def build(): return [disc(0, 0, 0, 11, .8, 'inserthot', .3)] + text(ch, 0, .5, .7, 15, 'inserttxt', depth=.25)
        SPR.append(('lane' + ch, 28, 28, 14, 14, build))
    _mk3()
for _ch in 'SU':
    for _hot in (False, True):
        def _mk4(ch=_ch, hot=_hot):
            def build(): return [rbox(0, 0, 0, 17, 7, 7, 'sustilehot' if hot else 'sustile', 1.6)] + text(ch, 0, .2, 6.8, 8, 'ink', depth=.4)
            SPR.append(('sus' + ch + ('Hot' if hot else ''), 22, 12, 11, 6, build))
        _mk4()
@sprite('arrowLit', 22, 24, 11, 12)
def s_arrow(): return [prism(ARROW, 0, .8, 'inserthot', .3)]
@sprite('starLit', 18, 18, 9, 9)
def s_star(): return [prism(star_pts(0, 0, 6.5, 2.8), 0, .8, 'inserthot', .3)]
def classic_flipper(sign):
    """Plain glossy flipper: tapered white body with a pink rubber edge, pivot at (0,0), pointing along +x or -x."""
    r1, r2, L = 7, 4, 42; pts = []
    for i in range(13): a = math.pi/2 + i*math.pi/12; pts.append((math.cos(a)*r1, math.sin(a)*r1))
    for i in range(13): a = -math.pi/2 + i*math.pi/12; pts.append((L + math.cos(a)*r2, math.sin(a)*r2))
    pts = [(sign*x, y) for x, y in pts]
    ring = [(x, y, 3.4) for x, y in pts]
    return [prism([(x*.92 + sign*L*.04, y*.86) for x, y in pts], 0, 6.4, 'flipwhite', 2.4, 5), tube(ring, 1.7, 'fliprubber', cyclic=True),
            disc(0, 0, 6.2, 2.4, 1.2, 'chrome', .4, 24)]
@sprite('flipCleanL', 66, 26, 12, 13)
def s_fcl(): return classic_flipper(1)
@sprite('flipCleanR', 66, 26, 54, 13)
def s_fcr(): return classic_flipper(-1)
@sprite('ballPearl', 40, 40, 20, 20)
def s_pearl(): return [sphere(0, 0, 16, 16, 'pearl', (1, 1, 1), 64)]
@sprite('plunger', 26, 12, 13, 4)
def s_plunger(): return [rbox(0, 2.5, 0, 20, 5, 6, 'plunger', 2), disc(0, 2.5, 5.6, 3, 1, 'chrome', .3, 24)]

def build_atlas():
    W = 300; x = y = rowh = 0; out = {}
    for name, w, h, ax, ay, f in SPR:
        if x + w > W: x = 0; y += rowh + 2; rowh = 0
        objs = f(); place([o for o in objs if o.parent is None], x + ax, y + ay)
        out[name] = {'x': x, 'y': y, 'w': w, 'h': h, 'ax': ax, 'ay': ay}; x += w + 2; rowh = max(rowh, h)
    H = y + rowh
    return W, H, out

lights()
if WHAT in ('table', 'ramps', 'parts'):
    {'table': build_table, 'ramps': build_ramps, 'parts': build_parts}[WHAT](); g = GEOM
    camera((g['X_MIN'] + g['X_MAX'])/2, (g['Y_MIN'] + g['Y_MAX'])/2, g['X_MAX'] - g['X_MIN'], g['Y_MAX'] - g['Y_MIN']); render(WHAT != 'table')
else:
    W, H, man = build_atlas(); camera(W/2, H/2, W, H)
    json.dump({'ppu': PPU, 'w': W, 'h': H, 'sprites': man}, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
    render(True)
