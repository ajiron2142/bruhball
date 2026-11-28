# gymmezz.py: the art for the gym table's MEZZANINE layout (tools/gym-layout.js), on top of gymgame.py's parts.
# Two floors: a raised wooden deck across the back, the rubber gym floor below it. Everything is built in game
# units and then sheared, Y += z * TILT, so the table reads with a slight tilt: the deck's front face, the
# stairs, the power rack and the ramps show their height. The game draws the ball with the same shift
# (floorZ() in gym-layout.js mirrors floor_z() here), so the art and the physics stay lined up.
# Run: EGL_PLATFORM=surfaceless blender -b -P tools/gymmezz.py -- <table|ramps|atlas> gym/art/geom.json out.png [px_per_unit]
import os, sys, math
_here = os.path.dirname(os.path.abspath(__file__))
_g = open(os.path.join(_here, 'gymgame.py')).read()
_g = _g.replace("_here = os.path.dirname(os.path.abspath(__file__))", "_here = %r" % _here)
os.environ.setdefault('GYM_THEME', 'commercial'); os.environ.setdefault('GYM_LAYOUT', 'A')   # commercial gym base, less neon, red accent
exec(compile(_g[:_g.index('\nlights()\nif WHAT')], 'gymgame.py', 'exec'))

g = GEOM; DZ = g['DECK_Z']; K = g['TILT']; XL, XLANE, XR = g['XL'], g['XLANE'], g['XR']
PAL.update({'cable': ('#0e0f12', .55, 0, .3, 0), 'outlet': ('#dcdde2', .35, .2, .3, 0), 'led': ('#ff2a1a', .3, 0, 0, 3), 'bench': ('#1a1b20', .7, 0, .1, 0),
            'deckface': ('#18191e', .55, 0, .3, 0), 'nosing': ('#ffc21a', .4, 0, .5, .05),
            'porcelainD': ('#e9e2cf', .3, 0, .5, 0), 'murk': ('#8a8a2e', .08, 0, 1, .2), 'grime': ('#5e4220', .8, 0, 0, 0), 'seatblk': ('#141416', .35, 0, .6, 0),
            'tape': ('#b8bcc4', .5, .3, 0, 0), 'paper': ('#f4f1e6', .8, 0, 0, 0), 'lidRed': ('#e8232e', .3, 0, .7, .04)})
def sm(t): t = min(1, max(0, t)); return t*t*(3 - 2*t)
def rail_y(x):
    if x <= 196: return 206 + (x - 54)*16/142
    if x <= 240: return 222
    if x <= 386: return 222 + (x - 240)*16/146
    return 238
def floor_z(x, y):
    """Height of the floor under (x, y): the same function as floorZ() in tools/gym-layout.js."""
    if x > XLANE: return 0 if y > 320 else DZ*sm((320 - y)/180)
    if x < 54: return DZ*sm((430 - y)/224)
    ry = rail_y(x)
    if 196 < x < 240 and y > ry: return DZ*max(0, 1 - (y - ry)/30)
    return DZ if y < ry else 0

# ---------------- helpers ----------------
def lifted(dz, fn, *a, **k):
    """Run a builder and raise everything it made by dz (onto the deck)."""
    before = set(bpy.data.objects); r = fn(*a, **k)
    for o in bpy.data.objects:
        if o not in before and o.parent is None: o.location.z += dz
    return r
def slope_slab(x0, x1, y0, y1, mat, n=40):
    """A lane floor whose top follows floor_z along y (the turf lane and the plunger lane climb to the deck)."""
    me = bpy.data.meshes.new('slab'); bm = bmesh.new(); top, bot = [], []
    xm = (x0 + x1)/2
    for i in range(n + 1):
        y = y0 + (y1 - y0)*i/n; z = floor_z(xm, y)
        top.append((bm.verts.new(V(x0, y, z)), bm.verts.new(V(x1, y, z)))); bot.append((bm.verts.new(V(x0, y, -.2)), bm.verts.new(V(x1, y, -.2))))
    for i in range(n):
        (a, b), (c, d) = top[i], top[i + 1]; bm.faces.new((a, b, d, c))
        (e, f), (h, k) = bot[i], bot[i + 1]
        bm.faces.new((a, c, h, e)); bm.faces.new((b, f, k, d))
    bm.faces.new((top[0][0], bot[0][0], bot[0][1], top[0][1])); bm.faces.new((top[-1][0], top[-1][1], bot[-1][1], bot[-1][0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new('slab', me), mat)
GEOTYPES = ('MESH', 'CURVE', 'FONT', 'SURFACE', 'META')
def shear_objs(objs):
    """Bake each object (and its children) to a world-space mesh and shear it: Y += z * K. Returns the new objects."""
    dg = bpy.context.evaluated_depsgraph_get(); todo = []; seen = set()
    for o in objs:
        for q in [o] + list(o.children_recursive):
            if q.name in seen: continue
            seen.add(q.name); todo.append(q)
    out = []
    for o in todo:
        if o.type not in GEOTYPES: continue
        oe = o.evaluated_get(dg)
        try: me = bpy.data.meshes.new_from_object(oe, preserve_all_data_layers=True, depsgraph=dg)
        except RuntimeError: continue
        if not len(me.vertices): continue
        me.transform(o.matrix_world)
        co = [0.0]*(len(me.vertices)*3); me.vertices.foreach_get('co', co)
        for i in range(1, len(co), 3): co[i] += co[i + 1]*K
        me.vertices.foreach_set('co', co); me.update()
        no = bpy.data.objects.new(o.name + 's', me); COL.objects.link(no); out.append(no)
    for o in todo: bpy.data.objects.remove(o, do_unlink=True)
    return out
def shear_scene(): shear_objs([o for o in list(COL.objects) if o.parent is None and o.type in GEOTYPES + ('EMPTY',)])

# ---------------- the table ----------------
def deck_poly():
    arc = [tuple(p) for p in g['ARC']]
    return [(XL, 206), (XL, 110)] + arc + [(XR, 110), (XR, 140), (XLANE, 140), (XLANE, 240), (386, 240), (386, 238), (240, 222), (196, 222), (54, 206)]
def wall_rails():
    """Chrome rails on every drawn wall, lifted to the higher floor beside it, with chrome ends and red collars."""
    sl = set()
    for s in g['SLING']:
        for a, b in ((s['A'], s['B']), (s['B'], s['C']), (s['C'], s['A'])): sl.add((tuple(a), tuple(b))); sl.add((tuple(b), tuple(a)))
    mouths = {(R['mx0'], R['my']) for R in g['RAMPS']} | {(R['mx1'], R['my']) for R in g['RAMPS']}
    walls = [s for s in g['segs'] if s['draw'] and s['kind'] == 'wall' and ((s['ax'], s['ay']), (s['bx'], s['by'])) not in sl and (s['ax'], s['ay']) not in mouths]
    chains = []
    for s in walls:
        a, b = (s['ax'], s['ay']), (s['bx'], s['by'])
        if chains and chains[-1][-1] == a: chains[-1].append(b)
        else: chains.append([a, b])
    km = knurl_steel()
    def zat(x, y): return max(floor_z(x + dx, y + dy) for dx, dy in ((0, 0), (4, 0), (-4, 0), (0, 4), (0, -4)))
    for c in chains:
        th = next(s['t'] for s in walls if (s['ax'], s['ay']) == c[0]); rr = th + 1.4
        pts = []
        for p, q in zip(c, c[1:]):
            n = max(1, int(math.dist(p, q)/8))
            for k in range(n): pts.append((p[0] + (q[0] - p[0])*k/n, p[1] + (q[1] - p[1])*k/n))
        pts.append(c[-1])
        tube([(x, y, zat(x, y) + rr*.8) for x, y in pts], rr, km, res=6)
        for p, q in ((c[0], c[1]), (c[-1], c[-2])):
            dx, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dy) or 1; ux, uy = dx/l, dy/l; z = zat(*p) + rr*.8
            tube([(p[0], p[1], z), (p[0] + ux*3, p[1] + uy*3, z)], rr*1.45, 'chromeP', res=5)
            tube([(p[0] + ux*3, p[1] + uy*3, z), (p[0] + ux*4.6, p[1] + uy*4.6, z)], rr*1.7, 'collar', res=5)
def deck():
    """The mezzanine: a wooden platform across the back with a dark front face, a red stripe and chrome posts on the rail."""
    P = deck_poly()
    prism(P, 0, DZ - .4, 'deckface', .6)
    prism(P, DZ - .4, .4, node_mat('deckwood', floor_hardwood), .2)
    R = g['RAIL']
    for (ax, ay), (bx, by) in (R['l'][0], R['l'][1]), (R['r'][0], R['r'][1]):
        dx, dy = bx - ax, by - ay; l = math.hypot(dx, dy); nx, ny = -dy/l, dx/l     # front normal (down the screen)
        if ny < 0: nx, ny = -nx, -ny
        quad = [(ax + nx*.2, ay + ny*.2), (bx + nx*.2, by + ny*.2), (bx + nx*.9, by + ny*.9), (ax + nx*.9, ay + ny*.9)]
        prism(quad, DZ - 9, 4, 'pRed', .2)
        n = int(l/22)
        for k in range(1, n):
            x, y = ax + dx*k/n, ay + dy*k/n; disc(x, y, DZ, 1.6, 4.4, 'chromeP', .4, 16)
    # stairs: five rubber treads with yellow nosing, chrome handrails down both sides
    x0, x1 = g['RAIL']['stairs']; w = x1 - x0
    for k in range(5):
        y = 222 + 6*k; h = DZ*(5 - k)/5
        rbox((x0 + x1)/2, y + 3, 0, w, 6, h - 3, 'rubberblk', .4); rbox((x0 + x1)/2, y + .8, h - 3.4, w, 1.6, .5, 'nosing', .2)
    for x in (x0 + 2, x1 - 2):
        tube([(x, 214, DZ + 9), (x, 222, DZ + 9), (x, 252, 9), (x, 256, 9)], 1.3, 'chromeP', res=5)
        for y, z in ((222, DZ), (252, 0)): rbox(x, y, z, 2.4, 2.4, 9, 'chromeP', .5)
    label('UPSTAIRS', (x0 + x1)/2, 266, 4.4, 'white', z=.15)
def turf_and_lane():
    slope_slab(XL + .5, 53.5, 206, 430, node_mat('turf', turf_mat), 48)
    for y0 in (418, 396, 374):
        prism([(33 + x*.55, y0 + y*.55) for x, y in ARROW], floor_z(33, y0) + .6, .4, 'pWht', .1)
    for word, y in (('PUSH', 340), ('SLED', 286)):
        label(word, 33, y, 7.4, 'white', z=floor_z(33, y - 14) + .3, rot=-math.pi/2)
    # the plunger lane climbs up to the deck: the warm-up set
    slope_slab(XLANE + .5, XR - .5, 112, 672, 'board', 60)
    text('WARM UP SET', 436, 470, .12, 8.5, 'pYel', rot=-math.pi/2, depth=.2, outline='ink')
    prism([(436 + x*.8, 400 + y*.8) for x, y in ARROW], .1, .5, 'pWht', .2)
def upstairs():
    # G A I N S: dumbbell lane guides and plate inserts on the deck
    km = knurl_steel()
    for s in g['segs']:
        if s['kind'] == 'post':
            tube([(s['ax'], s['ay'] + 4, DZ + 3.4), (s['bx'], s['by'] - 4, DZ + 3.4)], 1.9, km, res=6)
            for yy in (s['ay'] + 2, s['by'] - 2): prism([(s['ax'] + x, yy + y*.55) for x, y in hexagon(5)], DZ, 7, 'rubberblk', 1.6, 4); disc(s['ax'], yy, DZ + 7, 2, .5, 'chromeP', .2, 24)
    for i, ch in enumerate('GAINS'):
        x = g['LANE_X'][i]; mat = ['pRed', 'pBlue', 'pYel', 'pGrn', 'pWht'][i]
        lathe(plate_prof(11.5, 1.4), x, g['LANE_Y'], DZ, mat, 64)
        text(ch, x, g['LANE_Y'] + .5, DZ + 1.6, 9.5, 'white' if mat != 'pWht' else 'ink', depth=.2)
    label('we go jim', 218, 30, 4.2, 'white', italic=True, z=DZ + .1)
    lifted(DZ, lunk_alarm, g['LUNK']['x'], g['LUNK']['y'])
    # pre-workout scoop: a red tub behind a U of rubber walls, open to the left
    mw = g['MW']; bx0, bx1, by0, by1 = mw['bx0'], mw['bx1'], mw['by0'], mw['by1']
    for pts in ([(bx0, by0 - 2), (bx1 + 2, by0 - 2), (bx1 + 2, by0 + 2), (bx0, by0 + 2)], [(bx1 - 2, by0), (bx1 + 2, by0), (bx1 + 2, by1), (bx1 - 2, by1)],
                [(bx0, by1 - 2), (bx1 + 2, by1 - 2), (bx1 + 2, by1 + 2), (bx0, by1 + 2)]):
        prism(pts, DZ, 7, 'rubberblk', .8)
    disc(mw['x'], mw['y'], DZ - .3, 8.5, .5, 'hole', .2)
    lathe([(0, 0), (12, 0), (12.6, 1), (12.6, 19), (11.6, 20), (0, 20)], 388, 128, DZ, 'pRed', 64)
    lathe([(0, 0), (12.8, 0), (12.8, 3), (0, 3)], 388, 128, DZ + 20, 'blk', 64)
    rbox(388, 140, DZ + 5, 18, 2, 10, 'white', .4); text('PRE', 388, 141, DZ + 15.4, 5.4, 'ink', depth=.15)
    label('PRE-WORKOUT', mw['x'] - 4, by1 + 9, 3.6, 'white', italic=True, z=DZ + .2)
    # where the COOL DOWN rail starts: an arrow on the deck
    prism([(405 + x*.9, 214 + y*.9) for x, y in ARROW], DZ, .4, 'pWht', .1)
def flywheel_base():
    """Under the spin bike flywheel: a round rubber mat with a red ring and the SPIN CLASS label. The wheel itself is a sprite."""
    S = g['SPIN']; x, y = S['x'], S['y']; r = S['len'] + 9
    disc(x, y, 0, r, .5, 'rubberblk', .2, 72)
    tube(ellipse_pts(x, y, r - 1.6, r - 1.6, .6, 72), .7, 'pRed', cyclic=True)
    for k in range(12):
        a = k*math.pi/6; tube([(x + math.cos(a)*(r - 6), y + math.sin(a)*(r - 6), .55), (x + math.cos(a)*(r - 3.6), y + math.sin(a)*(r - 3.6), .55)], .35, 'pWht', res=3)
    label('SPIN CLASS', x, y + r + 8, 4.6, 'white', italic=True, z=.15)
def squat_rack():
    """The squat rack in the middle: the bar sits racked high on J-hooks, so the ball rolls under it and only the
    plates hanging off each end are in play. Everything is drawn back by barZ*TILT so the sheared plates land over
    their hit circles."""
    B = g['BENCH']; bz = B['barZ']; yo = B['y'] - bz*K; pr = B['pr']
    for x in (189, 247):                                    # two uprights with J-hooks and safety pins
        rbox(x, yo - 3, 0, 3.6, 3.6, bz + 8, 'blk', .5)
        rbox(x, yo - 3, 0, 9, 9, .8, 'blk', .3)
        rbox(x, yo - 1.2, bz - 3.2, 3.2, 3.2, 2.4, 'chromeP', .4)
        for hz in range(4): disc(x, yo - 1, 8 + hz*4.5, .7, .5, 'chromeP', .15, 10)
    tube([(189, yo - 3, bz + 8), (247, yo - 3, bz + 8)], 1.3, 'blk', res=4)
    tube([(150, yo, bz), (286, yo, bz)], 1.3, knurl_steel(), res=6)
    for sxn, (px, _) in zip((-1, 1), B['plates']):          # three plates per side, over the rep targets
        for k, (r, mat) in enumerate(((pr, 'pRed'), (pr, 'pRed'), (pr*.82, 'pBlue'))):
            lathe(plate_prof(r, 3.4), px - sxn*6 + sxn*k*3.8 - (3.4 if sxn < 0 else 0), yo, bz, mat, 56, rot=(0, math.pi/2, 0))
        tube([(px + sxn*6, yo, bz), (px + sxn*8.6, yo, bz)], 2.2, 'chromeP', res=5)
    cx = B['x']
    label('SQUAT RACK', cx, B['y'] + 24, 5.2, 'white', z=.15); text('10 REPS = PR', cx, B['y'] + 32, .12, 3.4, 'pYel', depth=.1)
    text('NO CURLS IN THE SQUAT RACK', cx, B['y'] + 39, .12, 2.6, 'pWht', italic=True, depth=.1)
def ramp_entry(R):
    """A clean entry for a ramp: a steel plate between two smooth blade walls that flare out from the ramp rails
    along the guide walls, with no knobs or collars on them."""
    mx0, mx1, my = R['mx0'], R['mx1'], R['my']; cx = (mx0 + mx1)/2
    def blade(sx):
        bx, by = (mx0 - 6, my + 26) if sx < 0 else (mx1 + 6, my + 26)
        mx_ = mx0 if sx < 0 else mx1; tx = cx + sx*9.5
        pts = [(bx + (mx_ - bx)*k/6, by + (my - by)*k/6) for k in range(6)]
        for k in range(9):                                  # bend into the ramp's side rail
            t = k/8; c = (mx_, my - 3)
            pts.append(((1 - t)**2*mx_ + 2*(1 - t)*t*c[0] + t*t*tx, (1 - t)**2*my + 2*(1 - t)*t*c[1] + t*t*(my - 5)))
        L, Rr = [], []
        for i, (x, y) in enumerate(pts):
            p0 = pts[max(0, i - 1)]; p1 = pts[min(len(pts) - 1, i + 1)]; dx, dy = p1[0] - p0[0], p1[1] - p0[1]; l = math.hypot(dx, dy) or 1
            nx, ny = -dy/l, dx/l; L.append((x + nx*1.3, y + ny*1.3)); Rr.append((x - nx*1.3, y - ny*1.3))
        prism(L + Rr[::-1], 0, 3.4, 'blk', .5)
        tube([(x, y, 3.9) for x, y in pts], 1.25, 'chromeP', res=6)
        return pts
    lp, rp = blade(-1), blade(1)
    plate = [(x, y) for x, y in lp[:6]] + [(mx0, my), (cx - 9, my - 4), (cx + 9, my - 4), (mx1, my)] + [(x, y) for x, y in rp[:6][::-1]]
    prism(plate, 0, .35, 'steelD', .15)
    for k in range(3):                                      # three small painted chevrons pointing up the ramp
        yy = my + 20 - k*7
        prism([(cx - 6, yy + 3), (cx, yy - 1), (cx + 6, yy + 3), (cx + 6, yy + 5), (cx, yy + 1), (cx - 6, yy + 5)], .35, .12, 'pRed', 0)
def deadlift_left():
    """The deadlift corner on the left: a platform with a loaded bar, and a plate rack holding the three drop-target plates."""
    rbox(102, 290, 0, 56, 84, .4, 'rubberblk', .3)
    prism([(90, 250), (114, 250), (114, 330), (90, 330)], 0, .6, node_mat('woodDL', wood_mat), .2)
    tube([(102, 252, 10), (102, 328, 10)], 1.2, knurl_steel(), res=6)
    for y0, sy in ((262, -1), (318, 1)):
        for k, (r, mat) in enumerate(((10, 'pRed'), (10, 'pRed'), (8.6, 'pBlue'))):
            lathe(plate_prof(r, 2.4), 102, y0 + sy*k*2.8, 10, mat, 40, rot=(math.pi/2, 0, 0))
    rbox(70, 290, 0, 6, 76, 1.6, 'blk', .5); rbox(70, 254, 0, 6, 3, 14, 'blk', .5); rbox(70, 326, 0, 6, 3, 14, 'blk', .5)
    label('DEADLIFT', 102, 342, 5.6, 'white', italic=True, z=.2)
def tv_and_start():
    T = g['TV']; x, y, w, h = T['x'], T['y'], T['w'], T['h']
    rbox(x, y + 2, 0, w + 26, h + 26, .6, 'rubberblk', .3)
    rbox(x, y + 2, 0, w + 14, h + 20, 1.8, 'tvframe', .8)
    rbox(x, y, 1.6, w + 2.4, h + 2.4, .3, 'chromeP', .3); rbox(x, y, 1.75, w, h, .25, 'glassblk', .1)
    text('IRONVISION', x - w/2 + 16, y + h/2 + 5.4, 1.9, 3.4, 'steelD', depth=.1); disc(x + w/2 - 4, y + h/2 + 5.4, 1.8, 1.1, .4, 'led', .2, 16)
    ox, oy = x + w/2 + 22, y + h/2 + 14                     # short cable into a floor outlet
    rbox(ox, oy, 0, 12, 16, 1.2, 'outlet', .5); disc(ox, oy - 3, 1.1, 1.6, .4, 'hole', .1, 16); disc(ox, oy + 3, 1.1, 1.6, .4, 'hole', .1, 16)
    tube([(x + w/2 + 7, y + h/2 - 2, 1.4), (x + w/2 + 13, y + h/2 + 3, 1.5), (ox - 3, oy - 9, 1.5), (ox, oy - 3, 2.2)], 1.2, 'cable', res=8)
    rbox(ox, oy - 3, 1.2, 4.4, 5.4, 2.6, 'blk', .8)
    S = g['START']; lathe(plate_prof(10.5, 1.2), S['x'], S['y'], 0, 'pYel', 56); text('START', S['x'], S['y'] + .5, 1.3, 4.4, 'ink', depth=.15)
    for k, (dx, dy) in enumerate(((-30, 4), (30, 4))): prism([(S['x'] + dx + px*.6, S['y'] + dy + py*.6) for px, py in ARROW], 0, .4, 'pWht', .1)
def bottom_and_mouths():
    for q in g.get('INLANES', []): prism(star_pts(q['x'], q['y'], 6.5, 2.8), 0, .5, 'insert', .2); tube(ellipse_pts(q['x'], q['y'], 8.5, 8.5, .4, 32), .45, 'collar', cyclic=True)
    for Rr in g['RAMPS']:
        if Rr['name'] == 'COOL DOWN': continue
        cx = (Rr['mx0'] + Rr['mx1'])/2; ramp_entry(Rr)
        prism([(cx + x, Rr['my'] + 40 + y) for x, y in ARROW], 0, .5, 'insert', .2); tube(ellipse_pts(cx, Rr['my'] + 40, 11.5, 11.5, .4, 40), .55, 'collar', cyclic=True)
        label(Rr['name'], cx, Rr['my'] + 58, 6.6, 'white', z=.1)
    X0, X1, Y1 = g['X_MIN'], g['X_MAX'], g['Y_MAX']
    AL = [(X0, 560), (XL, 560), (158, 634), (166, 646), (166, Y1 + 5), (X0, Y1 + 5)]
    AR = [(XLANE, 560), (278, 634), (270, 646), (270, Y1 + 5), (X1 + 5, Y1 + 5), (X1 + 5, 560)]
    am = node_mat('apron', tread_mat)
    for A in (AL, AR): prism(A, 0, 9, am, 2.2, 4); tube([(x, y, 9.6) for x, y in A[1:4]], .9, 'pRed', res=4)
    for x0 in (30, 298):
        rbox(x0 + 54, 645, 9, 112, 34, 3, 'chromeP', 1.2); rbox(x0 + 54, 645, 11, 106, 28, 2.4, 'board', 1)
    text('BRUHBALL', 84, 645, 13.4, 17, 'pRed', depth=.6, outline='ink', ol=.1)
    text('gym edition', 352, 645, 13.4, 11, 'white', italic=True, depth=.4)
    text('DO YOU EVEN LIFT?', 218, 604, .1, 6.4, 'white', depth=.25, outline='ink', ol=.12)
    prism([(211, 613), (225, 613), (218, 622)], .1, .5, 'pYel', .3)
    label('NEVER SKIP LEG DAY', 218, 560, 5.4, 'white', italic=True, z=.15)
    # the drain: the gym's dirty toilet. White porcelain gone dingy, murky water with a grime ring, a cracked
    # black seat held together with duct tape, and a tank at the bottom with a hand-written sign
    tx, ty = g['TOILET']['x'], g['TOILET']['y']
    disc(tx, ty + 2, -.6, 45, 2, 'porcelainD', .8, 72, 1, 19/45)
    disc(tx, ty + 2, 1.3, 36.5, .5, 'murk', .2, 72, 1, 13/36.5)
    tube(ellipse_pts(tx, ty + 2, 35.6, 12.4, 1.9), .9, 'grime', cyclic=True)
    tube(ellipse_pts(tx, ty + 2, 44, 19, 2.6), 3, 'porcelainD', cyclic=True)
    tube(ellipse_pts(tx, ty + 2, 39.5, 15.5, 5.2), 2.6, 'seatblk', cyclic=True)
    for ang in (2.3, 2.45):                                  # duct tape over the crack in the seat
        cx_, cy_ = tx + math.cos(ang)*39.5, ty + 2 + math.sin(ang)*15.5
        rbox(cx_ + (ang - 2.37)*30, cy_, 7.4, 4.2, 6.4, .5, 'tape', .2)
    for dx, dy, r in ((-30, -10, 2.4), (25, -12, 1.8), (36, 4, 2.2), (-40, 6, 1.6)):   # stains on the rim
        disc(tx + dx, ty + 2 + dy, 5.4, r, .3, 'grime', .1, 20, 1, .7)
    rbox(tx, ty + 29, 0, 52, 22, 16, 'porcelainD', 2.5); rbox(tx, ty + 29, 15.4, 54, 24, 2, 'porcelainD', .8)
    rbox(tx + 17, ty + 22, 17, 9, 2.2, 1.6, 'chromeP', .6)
    rbox(tx - 4, ty + 28, 17.4, 30, 12, .3, 'paper', .1); text('FLUSH TWICE', tx - 4, ty + 28, 17.7, 4.4, 'ink', depth=.15)
def build_table_mezz():
    X0, X1, Y0, Y1 = g['X_MIN'], g['X_MAX'], g['Y_MIN'], g['Y_MAX']
    rbox((X0 + X1)/2, (Y0 + Y1)/2, -4, X1 - X0 + 40, Y1 - Y0 + 40, 3, node_mat('cab', tread_mat), 0)
    me = bpy.data.meshes.new('floor'); bm = bmesh.new(); vs = [bm.verts.new(V(x, y, 0)) for x, y in g['PF']]
    f = bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.to_mesh(me); bm.free(); link(bpy.data.objects.new('floor', me), node_mat('floor', floor_gym))
    deck(); turf_and_lane(); wall_rails(); upstairs(); flywheel_base(); squat_rack(); deadlift_left()
    chalk_bucket(g['CHALK']['x'], g['CHALK']['y']); tv_and_start(); bottom_and_mouths()
    shear_scene()

# ---------------- ramps: barbell wireforms, posts down to the floor below ----------------
def build_ramps_mezz():
    only = os.environ.get('RAMP_LAYER'); km = knurl_steel()
    for k, R in enumerate(g['RAMPS']):
        if only and R.get('layer') != only: continue
        P, S, N = ramp_frame(R); allI = list(range(len(P)))
        if R['name'] != 'COOL DOWN':
            fl = [i for i in allI if S[i] <= 9]; ribbon([P[i] for i in fl], [N[i] for i in fl], -10.5, 10.5, -.4, -.4, 'chromeP', .5)
        for off, dz in ((-4.8, -2.2), (4.8, -2.2)): tube(along(P, N, allI, off, dz), .95, 'wire', res=6)
        for off, dz in ((-9.5, 3.6), (9.5, 3.6)): tube(along(P, N, allI, off, dz), 1.25, km, res=6)
        last = -99
        for i in allI:
            if S[i] - last < 26: continue
            last = S[i]; x, y, z = P[i]
            tube([(x + N[i][0]*o, y + N[i][1]*o, z + dz) for o, dz in ((-9.5, 3.6), (-6.8, -1.4), (-4.8, -2.2), (4.8, -2.2), (6.8, -1.4), (9.5, 3.6))], .65, 'wire', res=5)
            for o in (-9.5, 9.5):
                tx_, ty_ = -N[i][1], N[i][0]; px_, py_ = x + N[i][0]*o, y + N[i][1]*o
                tube([(px_ - tx_*1.4, py_ - ty_*1.4, z + 3.6), (px_ + tx_*1.4, py_ + ty_*1.4, z + 3.6)], 1.9, ['pRed', 'pBlue', 'pRed'][k % 3], res=5)
        step = 70 if R.get('layer') == 'hi' else 110
        for sv in range(int(step*.8), int(S[-1]) - 20, step):
            i = at_s(S, sv); x, y, z = P[i]
            for sd in (-9.5, 9.5):
                px_, py_ = x + N[i][0]*sd, y + N[i][1]*sd; base = floor_z(px_, py_)
                if z - base > 6: rbox(px_, py_, base, 2.6, 2.6, z + 3 - base, 'blk', .5)
        ramp_label(R, P, S, N)
    shear_scene()

# ---------------- sprites: plate-stack bumpers, and the tilt on the standing parts ----------------
def plate_stack(hot):
    """A pop bumper as a stack of bumper plates lying flat on a black rubber skirt, the top one numbered."""
    o = [disc(0, 0, 0, 18.2, 2.2, 'rubberblk', .8, 64)]
    z = 2.2
    for r, mat in ((16.4, 'pRedH' if hot else 'pRed'), (13.6, 'pBlueH' if hot else 'pBlue'), (11, 'pYelH' if hot else 'pYel')):
        o.append(lathe(plate_prof(r, 4.2), 0, 0, z, mat, 64)); z += 4.2
    o.append(disc(0, 0, z, 3.6, 1.6, 'chromeP', .5, 24))
    o += text('45', 0, 6.4, z + .1, 5.4, 'white' if not hot else 'ink', depth=.3)
    return o
def flywheel():
    """The spin bike flywheel as the spinner: three chrome spokes out to red weighted ends, on a black hub. The
    arms sit where the game's three spinner arms are (angle 0, 120, 240 degrees, length SPIN.len)."""
    S = g['SPIN']; L = S['len']; o = []
    for k in range(3):
        a = k*2*math.pi/3; c, sn = math.cos(a), math.sin(a)
        o.append(tube([(c*6, sn*6, 4), (c*(L - 3), sn*(L - 3), 4)], 2.6, 'chromeP', res=6))
        o.append(lathe(plate_prof(6.4, 4.6), c*L, sn*L, 1.4, 'pRed', 40))
        o.append(disc(c*L, sn*L, 6, 2.2, 1, 'chromeP', .4, 20))
    o.append(disc(0, 0, 0, S['hub'] + 1, 6.4, 'blk', 1.6, 48)); o.append(disc(0, 0, 6, 4.2, 1.6, 'chromeP', .6, 32))
    return o
SPR.append(('flywheel', 72, 72, 36, 36, flywheel))
def ball_shaker():
    """The ball as a shaker bottle seen from the top: a red screw lid with a white rim, a black flip cap with a
    white spout, and GAINZ on the lid. Modelled at radius 16 like the other balls; the game still treats it as a sphere."""
    o = [lathe([(0, 0), (15.3, 0), (15.5, 1.2), (15.3, 4.6), (14.4, 6), (0, 6)], 0, 0, 0, 'lidRed', 64)]
    o.append(tube(ellipse_pts(0, 0, 14.6, 14.6, 5.6), 1.2, 'pWht', cyclic=True))
    for k in range(18):                                     # grip ribs round the lid
        a = k*2*math.pi/18; o.append(tube([(math.cos(a)*15.3, math.sin(a)*15.3, 1.4), (math.cos(a)*15.3, math.sin(a)*15.3, 4.4)], .5, 'lidRed', res=3))
    o.append(rbox(0, -4.5, 6, 11, 9, 2.4, 'blk', 1.2)); o.append(disc(0, -6.4, 8.2, 2.1, 1, 'pWht', .4, 20))
    o.append(rbox(0, .6, 6.4, 6, 1.6, 1.4, 'blk', .5))
    o += text('GAINZ', 0, 7.2, 6.1, 4.2, 'pWht', depth=.3)
    return o
SPR.append(('ballShaker', 40, 40, 20, 20, ball_shaker))
TILT_SPR = ('bumper', 'bumperHot', 'npc', 'standSTARE', 'standMIRROR', 'sling0', 'sling1', 'sling0Hot', 'sling1Hot')
SPR[:] = [s for s in SPR if s[0] not in ('bumper', 'bumperHot', 'npc')]
SPR.append(('bumper', 50, 64, 25, 39, lambda: plate_stack(False)))
SPR.append(('bumperHot', 50, 64, 25, 39, lambda: plate_stack(True)))
SPR.append(('npc', 16, 34, 8, 20, s_plate))
for _i, _s in enumerate(SPR):
    if _s[0] in TILT_SPR or _s[0].startswith('sus'):
        SPR[_i] = _s[:5] + ((lambda f=_s[5]: shear_objs([o for o in f() if o.parent is None])),)

lights()
if WHAT in ('table', 'ramps'):
    {'table': build_table_mezz, 'ramps': build_ramps_mezz}[WHAT]()
    camera((g['X_MIN'] + g['X_MAX'])/2, (g['Y_MIN'] + g['Y_MAX'])/2, g['X_MAX'] - g['X_MIN'], g['Y_MAX'] - g['Y_MIN']); render(WHAT != 'table')
else:
    W, H, man = build_atlas(); camera(W/2, H/2, W, H)
    json.dump({'ppu': PPU, 'w': W, 'h': H, 'sprites': man}, open(OUT.rsplit('.', 1)[0] + '.json', 'w'))
    render(True)
