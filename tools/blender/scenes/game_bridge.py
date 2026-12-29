"""The moss bridge and its six stone friends. Also holds the small outdoor helpers that game_hill and game_stop share.
Contract: three (x, y, z) = Blender (x, -z, y). Arrival: Blender (0, -9) looking +Y."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.dirname(__file__))
from build import *
from yonaka import box, lathe, text, _bm
import green
from green import tube
R = random.uniform
PICS = os.path.join(ROOT, "captures", "tmp", "places-b")

# ================================================= shared helpers
def mats():
    P = painted
    d = {k: P(k, c, scale=s, wear=w, grime=g, stretch=st) for k, c, s, w, g, st in (
        ("stone", "7b8588", 7, .5, .7, (1, 1, .6)), ("sdark", "565f69", 3, .4, .6, (1, 1, .6)), ("pale", "98a09a", 8, .5, .7, (1, 1, .6)),
        ("path", "8b8a80", 2.6, .5, .5, (1, 1, 1)), ("dirt", "6a5846", 1.8, 0, .4, (1, 1, 1)), ("mud", "4b4438", 2, 0, .4, (1, 1, 1)),
        ("grass", "63753f", 1.5, 0, .3, (1, 1, 1)), ("grass2", "546b45", 1.5, 0, .3, (1, 1, 1)), ("moss", "718c3e", 6, 0, .2, (1, 1, 1)),
        ("bark", "5e4535", 5, .4, .6, (1, 1, .15)), ("wood", "wood", 4, .55, .6, (1, 1, .18)), ("dark", "woodDark", 4, .5, .6, (1, 1, .2)),
        ("plank", "woodLight", 4, .5, .6, (.25, 1, 1)), ("verm", "vermilion", 4, .5, .5, (1, 1, .3)), ("red", "a8493c", 6, .3, .5, (1, 1, 1)),
        ("cream", "cream", 3, .3, .5, (1, 1, 1)), ("white", "white", 3, .2, .3, (1, 1, 1)), ("tile", "tile", 4, .45, .5, (1, 1, 1)),
        ("blue", "tileBlue", 4, .4, .5, (1, 1, 1)), ("iron", "iron", 5, .5, .5, (1, 1, 1)), ("rust", "rust", 4, .4, .5, (1, 1, 1)),
        ("copper", "copper", 4, .4, .4, (1, 1, 1)), ("jade", "jade", 3, .4, .4, (1, 1, 1)), ("teal", "teal", 3, .4, .4, (1, 1, 1)),
        ("straw", "c4a25e", 7, .3, .5, (1, 1, .2)), ("gold", "gold", 4, .4, .4, (1, 1, 1)))}
    d["ink"] = P("ink", "221d2c", wear=0, grime=0)
    d["leaf0"] = P("leaf0", "2c5348", dark="leafDark", scale=4, wear=0, grime=.2); d["leaf1"] = P("leaf1", "41704a", scale=5, wear=0, grime=.2)
    d["leaf2"] = P("leaf2", "6f9255", light="a9b86a", scale=5, wear=0, grime=.1); d["bamboo"] = P("bamboo", "6f9452", scale=4, stretch=(1, 1, .2), wear=.3, grime=.3)
    d["dry"] = P("dry", "a2663a", light="gold", scale=7, wear=0, grime=0)
    return d

def aim(v):
    return [math.degrees(a) for a in Vector(v).to_track_quat("-Z", "Y").to_euler()]

def sun(name, travel, energy, color, grp="cool", angle=.08):
    return light(name, "SUN", (0, 0, 20), energy, color, angle, grp, aim(travel))

def mesh(name, verts, faces, mat, smooth=False):
    def f(bm):
        v = [bm.verts.new(p) for p in verts]
        for q in faces:
            fc = bm.faces.new([v[i] for i in q]); fc.smooth = smooth
    return put(_bm(name, f), mat)

def grid(name, x0, x1, y0, y1, step, hfun, pick, mats_):
    """Height field. pick(x, y) returns the index of the material for a face, so paths and banks have ragged painted edges."""
    nx, ny = round((x1 - x0) / step), round((y1 - y0) / step)
    def f(bm):
        v = []
        for j in range(ny + 1):
            row = []
            for i in range(nx + 1):
                x = x0 + (x1 - x0) * i / nx; y = y0 + (y1 - y0) * j / ny
                row.append(bm.verts.new((x, y, hfun(x, y))))
            v.append(row)
        for j in range(ny):
            for i in range(nx):
                fc = bm.faces.new((v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i])); fc.smooth = True
                fc.material_index = pick(x0 + (i + .5) * (x1 - x0) / nx, y0 + (j + .5) * (y1 - y0) / ny)
    me_ob = _bm(name, f); idx = [p.material_index for p in me_ob.data.polygons]
    ob = put(me_ob, mats_[0])                 # put() clears the slots, which resets every face to slot 0
    for m in mats_[1:]: ob.data.materials.append(m)
    ob.data.polygons.foreach_set("material_index", idx)
    return ob

def rock(loc, r, mat, sq=(1, 1, .65), sub=2, rough=.35, smooth=False):
    def f(bm):
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
        o = Vector((R(-9, 9), R(-9, 9), R(-9, 9)))
        for v in bm.verts:
            v.co *= 1 + noise.noise(v.co / r * 1.3 + o) * rough; v.co = Vector((v.co.x * sq[0], v.co.y * sq[1], v.co.z * sq[2]))
        for fc in bm.faces: fc.smooth = smooth or sub > 2
    return put(_bm("rock", f), mat, loc, (R(-8, 8), R(-8, 8), R(0, 360)))

def blades(name, clumps, mat, lean=.45):
    """Grass and reeds. Each blade is a three-sided spike, so it shows from every side. clumps = [(x, y, z, height, count, spread, width)]"""
    V, F = [], []
    for x, y, z, h, n, sp, w in clumps:
        for _ in range(n):
            bx, by = x + R(-sp, sp), y + R(-sp, sp); hh = h * R(.55, 1.15); a = R(0, 6.28); lx, ly = math.cos(a) * hh * R(0, lean), math.sin(a) * hh * R(0, lean)
            k = len(V)
            for t in range(3):
                b = a + t * 2.094; V.append((bx + math.cos(b) * w, by + math.sin(b) * w, z - .02))
            V.append((bx + lx, by + ly, z + hh))
            F += [(k, k + 1, k + 3), (k + 1, k + 2, k + 3), (k + 2, k, k + 3)]
    return mesh(name, V, F, mat)

def litter(name, spots, mat, s=.06):
    """Fallen leaves and petals lying flat. spots = [(x, y, z)]"""
    V, F = [], []
    for x, y, z in spots:
        a = R(0, 6.28); c, d = math.cos(a) * s * R(.6, 1.3), math.sin(a) * s * R(.6, 1.3); k = len(V)
        V += [(x + c, y + d, z + R(0, .008)), (x - d * .5, y + c * .5, z + R(.004, .016)), (x - c, y - d, z), (x + d * .5, y - c * .5, z + R(.004, .016))]
        F.append((k, k + 1, k + 2, k + 3))
    return mesh(name, V, F, mat)

def dabs(name, centre, rad, n, s, mat):
    """Loose little leaves in a squashed ball, each facing out: ivy, moss, flower heads."""
    V, F = [], []
    for _ in range(n):
        d = Vector([random.gauss(0, 1) for _ in range(3)]).normalized(); p = Vector(centre) + Vector((d.x * rad[0], d.y * rad[1], d.z * rad[2])) * R(.75, 1.05)
        t = d.cross(Vector((R(-1, 1), R(-1, 1), 1))).normalized(); b = d.cross(t); q = s * R(.6, 1.4); k = len(V)
        V += [p - t * q, p - b * q * .6, p + t * q, p + b * q * .6]; F.append((k, k + 1, k + 2, k + 3))
    return mesh(name, V, F, mat)

def trunk(base, h, r, mat, lean=(0, 0), roots=6):
    x, y, z = base; lx, ly = lean
    pts = [(x, y, z - .3), (x, y, z + .25), (x + lx * .3 + R(-.1, .1), y + ly * .3, z + h * .4), (x + lx * .7 + R(-.12, .12), y + ly * .7, z + h * .72), (x + lx, y + ly, z + h)]
    tube("trunk", pts, r, mat, radii=[1.7, 1.15, .9, .7, .4], res=20)
    for i in range(roots):
        a = i * 6.28 / roots + R(-.3, .3); l = r * R(2.6, 4.4)
        tube("root", [(x, y, z + r * 1.6), (x + math.cos(a) * r * 1.5, y + math.sin(a) * r * 1.5, z + r * .5), (x + math.cos(a) * l, y + math.sin(a) * l, z - .08)], r * .42, mat, radii=[1.1, .8, .2])
    return (x + lx, y + ly, z + h)

def crown(M, c, r, n, leaf, tones=("leaf0", "leaf1", "leaf2"), sq=.7):
    rock(c, r * .72, M[tones[0]], (1.1, 1.0, sq), rough=.5, smooth=True)
    k = max(18, int(n * .5)); s = min(.27, max(.12, leaf * 1.45))
    leaves(c, (r * 1.12, r * 1.02, r * sq), k, s, M[tones[1]], inner=.78); leaves((c[0], c[1], c[2] + r * .14), (r * 1.02, r * .94, r * sq * .95), k // 2, s, M[tones[2]], inner=.85)
    for _ in range(5):
        a = R(0, 6.28); e = Vector((math.cos(a) * r * 1.05, math.sin(a) * r * .9, R(-.45, .5) * r))
        dabs("spray", Vector(c) + e, (r * .34, r * .34, r * .2), int(14 + n * .018), leaf * .9, M[random.choice(tones[1:])])

def tree(M, base, h, r, crowns, lean=(0, 0), n=620, leaf=.15, tones=("leaf0", "leaf1", "leaf2")):
    """Trunk, roots, limbs and several crowns. crowns = [(dx, dy, dz, radius)] around the trunk top."""
    top = Vector(trunk(base, h, r, M["bark"], lean))
    for dx, dy, dz, cr in crowns:
        c = top + Vector((dx, dy, dz))
        tube("limb", [tuple(top - Vector((lean[0] * .25, lean[1] * .25, h * .24))), tuple(top.lerp(c, .55) + Vector((0, 0, -.12))), tuple(c)], r * .34, M["bark"], radii=[1.2, .8, .3])
        crown(M, tuple(c), cr, int(n * cr * .72), leaf * 1.12, tones, R(.6, .8))

def lettering(name, body, size, mat, loc, rz=0, font="YujiBoku-Regular.ttf", vertical=False, depth=.006):
    with at(*loc, rz=rz): return text(name, list(body) if vertical else body, font, size, mat, (0, 0, 0), vertical=vertical, depth=depth)

def finish(scene, groups, views):
    """--preview renders the views (add --lights warm|cool); otherwise bake every group and export."""
    tris, by = {}, {}
    dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type == "MESH" and (o.get("bake") or o.get("live")):
            g = o.get("bake") or o.name; e = o.evaluated_get(dg); me = e.to_mesh()
            tris[g] = tris.get(g, 0) + sum(len(p.vertices) - 2 for p in me.polygons)
            k = g + ":" + o.name.split(".")[0]; by[k] = by.get(k, 0) + sum(len(p.vertices) - 2 for p in me.polygons); e.to_mesh_clear()
    print("INFO tris", tris, "total", sum(tris.values()), flush=True)
    print("INFO most", sorted(by.items(), key=lambda q: -q[1])[:30], flush=True)
    if "--count" in sys.argv: return
    if "--preview" in sys.argv:
        os.makedirs(PICS, exist_ok=True); bpy.context.view_layer.update()
        ls = (sys.argv[sys.argv.index("--lights") + 1],) if "--lights" in sys.argv else ("cool", "warm")
        for name, cam, target, lens in views:
            if "--only" in sys.argv and name != sys.argv[sys.argv.index("--only") + 1]: continue
            _lights(ls)
            preview(os.path.join(PICS, f"{scene}_{name}{'_' + ls[0] if len(ls) == 1 else ''}.png"), cam, target, lens, (960, 540), 40, ls)
    else:
        green.rooms()
        for g, size, samples in groups:
            green.ROOM[0] = .0009 if size == 4096 else .0016
            ob = bake(scene, g, size, samples, 3 if size > 2048 else 2, margin=.0009 if size == 4096 else .0016); ob["bake"] = g
        export(scene)

def _lights(ls):
    """preview() hides lamps by group but not glowing surfaces or the sky, so do that here."""
    for m in bpy.data.materials:
        if "group" in m:
            for n in m.node_tree.nodes:
                if n.type == "EMISSION": n.inputs[1].default_value = m["strength"] if m["group"] in ls else 0
    w = bpy.context.scene.world; bg = w.node_tree.nodes.get("BG")
    if bg: bg.inputs[1].default_value = w.get("strength", 0) if "cool" in ls else 0

# ================================================= the bridge
def bend(x): return -.045 * max(0, -x - 8.5) ** 2 + .03 * max(0, x - 10) ** 2     # the stream leaves the clearing round a bend at both ends
def bed(x, y):
    fall = max(0, x - 17.5) * .55; y -= bend(x)      # and runs into the sea beyond x = 18
    e = 1.46 + noise.noise(Vector((x * .55, 0, 3))) * .16     # banks meet the water inside the |y| < 1.6 strip
    a = max(0, min(1, (e + .35 - abs(y)) / .55)); z = -.82 * a + noise.noise(Vector((x * 1.6, y * 1.6, 0))) * (.14 if a > .05 else 0)
    if a == 0:
        z = noise.noise(Vector((x * .5, y * .5, 1))) * .02 - .004
        z += min(9, max(0, abs(x) - 6.5)) * .22 * max(0, min(1, (abs(y) - 2) / 3))        # banks rise at the sides
        z += max(0, y + bend(x) - 7.6) * .32 * max(0, min(1, (abs(x) - .9) / 2 + .3))        # the forest floor climbs
    return z - fall
def deck(y): return .5 * math.cos(math.pi * y / 6) if abs(y) < 3 else 0.
def intrados(y): return -.75 + .98 * math.sqrt(max(0, 1 - (y / 1.75) ** 2))

def jizo(M, x, y, H, face, turn):
    """A small round stone friend, eyes shut, head bare. Origin at the ground, front -Y."""
    s = H / .75
    with at(x, y, 0, rz=turn):
        lathe("base", [(.21 * s, -.03), (.22 * s, .025), (.19 * s, .06 * s), (0, .065 * s)], M["sdark"], seg=18, wobble=.008)
        with at(0, 0, .05 * s):
            prof = [(.165, 0), (.175, .05), (.168, .17), (.145, .29), (.128, .36), (.085, .42), (0, .44)]
            lathe("body", [(r * s, z * s) for r, z in prof], M[face], seg=24)
            hz, hr = .545 * s, .137 * s
            head = [(hr * math.sin(math.pi * i / 14) * (1 + .04 * math.sin(math.pi * i / 14)), hz - hr * math.cos(math.pi * i / 14)) for i in range(15)]
            lathe("head", head, M[face], seg=26, wobble=.0015)
            def on(px, pz, lift=.004):     # a point on the face
                return (px * s, -math.sqrt(max(0, hr ** 2 - (px * s) ** 2 - (pz * s - hz) ** 2)) * 1.035 - lift * s, pz * s)
            for e in (-1, 1):
                tube("eye", [on(e * .078 + d, z) for d, z in ((-.03, .556), (-.012, .540), (.012, .540), (.03, .556))], .0062 * s, M["ink"])
                lathe("ear", [(0, -.05 * s), (.016 * s, -.035 * s), (.024 * s, 0), (.02 * s, .03 * s), (0, .042 * s)], M[face], (e * .137 * s, 0, hz - .012 * s), seg=10)
                lathe("cheek", [(0, -.004), (.02 * s, 0), (0, .004)], M["red"], on(e * .083, .507, -.001), (90, 0, e * 36), seg=10)
                tube("arm", [(e * .11 * s, -.04 * s, .35 * s), (e * .15 * s, -.11 * s, .27 * s), (e * .07 * s, -.17 * s, .25 * s), (e * .012 * s, -.19 * s, .27 * s)], .04 * s, M[face], radii=[1.1, 1, .8, .7])
            tube("mouth", [on(d, z) for d, z in ((-.028, .499), (-.01, .486), (.01, .486), (.028, .499))], .0055 * s, M["ink"])
            lathe("nose", [(0, -.012 * s), (.013 * s, 0), (0, .014 * s)], M[face], on(0, .522, .002), seg=8)
            lathe("hands", [(0, -.045 * s), (.028 * s, -.03 * s), (.022 * s, .02 * s), (0, .055 * s)], M["pale"], (0, -.195 * s, .28 * s), seg=10)
            # a faded red bib, tied under the chin
            V, F = [], []; na, nz = 12, 5
            for j in range(nz + 1):
                for i in range(na + 1):
                    u = i / na * 2 - 1; a = u * math.radians(62); t = j / nz
                    z = (.415 - t * (.145 - .07 * u * u)) * s
                    rr = (.085 + .095 * min(1, t * 1.7) + .012 * t) * s
                    V.append((rr * math.sin(a), -rr * math.cos(a) - (.045 * s * max(0, t - .5) * max(0, 1 - 2 * abs(u))), z))
            for j in range(nz):
                for i in range(na):
                    q = j * (na + 1) + i; F.append((q, q + na + 1, q + na + 2, q + 1))
            mesh("bib", V, F, M["red"], True)
            tube("tie", [(.11 * s * math.sin(a), -.11 * s * math.cos(a), (.418 + .012 * (1 - math.cos(a))) * s) for a in [k * .52 - 3.14 for k in range(13)]], .007 * s, M["red"])
        for _ in range(20):                  # moss creeping up from the foot and over one shoulder
            a = R(-3.14, 3.14); z = R(.0, .08) ; rad = .178 * s
            dabs("lichen", (rad * math.sin(a), -rad * math.cos(a), z * s), (.036 * s, .036 * s, .026 * s), 14, .013 * s, M["moss"])
        side = 1 if turn > 0 else -1
        for _ in range(9):
            a = side * R(.9, 2.2); z = R(.24, .37); rad = (.19 - .12 * z) * s
            dabs("lichen", (rad * math.sin(a), -rad * math.cos(a), z * s), (.03 * s, .03 * s, .022 * s), 14, .011 * s, M["moss"])
        for k in range(4):
            a = R(0, 6.28); dabs("moss", (math.cos(a) * .15 * s, math.sin(a) * .1 * s + .03, R(.04, .12) * s), (.05 * s, .05 * s, .04 * s), 40, .014, M["moss"])
        dabs("moss", (R(-.1, .1) * s, .08 * s, .42 * s), (.07 * s, .06 * s, .03 * s), 60, .012, M["moss"])
        dabs("moss", (turn % 2 * .06 - .03, .05 * s, .71 * s), (.05 * s, .06 * s, .012), 24, .01, M["moss"])

def stone_lantern(M, x, y, warm):
    with at(x, y, 0):
        lathe("l0", [(.27, -.05), (.27, .1), (.2, .16), (0, .16)], M["sdark"], seg=6, smooth=False, wobble=.01)
        lathe("l1", [(.12, .14), (.085, .45), (.09, .72), (.13, .76), (0, .76)], M["stone"], seg=14, wobble=.006)
        lathe("l2", [(.1, .74), (.25, .83), (.25, .9), (0, .9)], M["stone"], seg=6, smooth=False, wobble=.006)
        for a in (-1, 1):
            for b in (-1, 1): box("lp", (.055, .055, .25), M["stone"], (a * .135, b * .135, 1.02), bevel=.008)
        box("glow", (.2, .2, .22), warm, (0, 0, 1.015), bevel=.02, wobble=0)
        for a in (-1, 1): box("bar", (.018, .012, .23), M["sdark"], (0, a * .108, 1.015), bevel=0); box("bar", (.012, .018, .23), M["sdark"], (a * .108, 0, 1.015), bevel=0)
        lathe("l3", [(.42, 1.14), (.4, 1.19), (.22, 1.27), (.09, 1.36), (0, 1.37)], M["stone"], seg=6, smooth=False, wobble=.012)
        lathe("l4", [(.05, 1.36), (.09, 1.42), (.075, 1.47), (.02, 1.53), (0, 1.53)], M["stone"], seg=12)
        dabs("moss", (-.12, .05, 1.25), (.2, .18, .07), 150, .02, M["moss"]); dabs("moss", (.08, -.1, .1), (.22, .18, .08), 130, .022, M["moss"])
    for dx, dy in ((0, -.22), (0, .22), (-.22, 0), (.22, 0)): light("ll", "POINT", (x + dx, y + dy, 1.02), 7.5, "ffab4e", .06)

def build():
    reset(31); sky("37629a", "62a6ab", .85, "2b4a5c")
    M = mats(); green.init((-.68, -.3, .55))
    warm = glow("amber", "ffcf7a", 3.2, edge="f08a2e")
    import ground as GR                      # here and not above: it asks this file for bed()
    M["old"] = green.mossy("oldstone", "75828a", "4d5f6b", "a3aca4", moss="5f8a4c"); M["old2"] = green.mossy("oldstone2", "66706f", "465460", "8f978c", moss="55804a")
    M["shore"] = green.mossy("shorestone", "46525a", "323d49", "66716f", moss="4d6f45")      # wet and dark: the moon lies full on them
    river = bed; bed_ = lambda x, y: GR.wood(*GR.from_bridge(x, y)); low = lambda x, y, r=.35: min(bed_(x + a, y + b) for a, b in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r))) - .04
    n_ = lambda X, Z: noise.noise(Vector((X * .35, Z * .35, 77)))
    with group("ground"):
        def lie(x, y, z):
            """What lies on the ground: trodden earth beside the flags, bare earth in front of the statues, mud at the water, moss in the shade. The brush makes the edges, not the faces."""
            n = noise.noise(Vector((x * .6, y * .6, 5))); q = lambda f, s: noise.noise(Vector((x * f, y * f, s)))
            stand = 1.12 - math.hypot(max(0, abs(x + 3.45) - 1.95) / .85, (y + 4.2) / .8) + n * .35
            feet = max(1.0 - max(0, math.hypot(x - a, y - b) - .45) / .8 for a, b in ((-5.1, -2.4), (4.6, -3.6), (6.2, 3.4)))
            return dict(wpath=max(0, 1.1 - abs(x + n * .3) / 1.05) if y < 7.6 else 0, wearth=max(0, stand, q(.31, 40) * 1.2 - .3), wcliff=max(0, 1.5 - max(0, abs(y - bend(x)) - 1.35) / .45), wmoss=max(0, feet, .85 - abs(abs(y - bend(x)) - 2.1) / .9, q(.42, 33) * 1.4 - .1), wdry=max(0, q(.33, 21) * 1.3 - .25))
        # one sheet from the lane to the sea: .32 m where one looks closely, wider on the point in the west, nothing where it would lie under the sea or under the wide sheet of the street
        def shown(x, y, h):
            X, Z = GR.from_bridge(x, y); return max(h) > -2.0 and not (X < -46.4 and Z > 4 and max(h) < GR.far_sheet(X, Z) - .08)
        end = -GR.JOIN_B + GR.BRIDGE[0]; land_ = GR.quilt("land", GR.lines((-21.2, 21, .32), (21, 27.6, .4)), GR.lines((end, 6.2, .32), (6.2, 16, .42), (16, 27, .55)), bed_, M["grass"], shown)
        green.terrain(land_, GR.wood_paint(), lambda x, y, z: GR.wood_w(*GR.from_bridge(x, y), lie(x, y, z)))
        here, there = green.carve(land_, lambda x, y: abs(x) < 7.5 and y < 3.5); green.dense(here, 1.35); green.dense(there, .55)
        # worn flagstones, up to the bridge, on to the torii and up into the trees
        for y0, y1 in ((-10.75, -3.05), (3.1, 7.4)):
            y = y0
            while y < y1:
                d = R(.42, .62); x = -.72 + R(-.06, .06)
                while x < .7:
                    w = R(.42, .7); w = min(w, .78 - x)
                    if w > .2: box("flag", (w - .05, d - .05, .07), M["path" if R(0, 1) < .75 else "pale"], (x + w / 2, y + d / 2, -.012 + R(-.006, .006)), (R(-1, 1), R(-1, 1), R(-5, 5)), bevel=.028, wobble=.022, cuts=1)
                    x += w
                y += d
        for i in range(13):
            y = 7.6 + i * .5; z = i * .17
            box("step", (1.7 + R(-.15, .15), .55, .2), M["path"], (R(-.05, .05), y + .25, z + .02), (0, 0, R(-3, 3)), bevel=.035, wobble=.025, cuts=1)
            for s in (-1, 1): rock((s * R(.98, 1.15), y + .25, z + .05), R(.18, .3), M["sdark"])
        # ---- the arched bridge
        n = 30
        for s in (-1, 1):
            x = s * 1.1; V, F = [], []
            for i in range(n + 1):
                y = -3 + 6 * i / n
                V += [(x, y, intrados(y) if abs(y) < 1.75 else -.12), (x, y, deck(y) + .0)]
            for i in range(n):
                q = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1); F.append(q if s > 0 else q[::-1])
            mesh("span", V, F, M["sdark"])
            for i in range(19):          # arch stones
                a = -1 + (i + .5) / 9.5; y = a * 1.72; z = intrados(y); dy = (intrados(min(1.74, y + .02)) - intrados(max(-1.74, y - .02))) / .04
                box("vous", (.16, .19, .2), M["stone" if i % 3 else "pale"], (x, y, z + .06), (math.degrees(math.atan(max(-2.5, min(2.5, dy)))), 0, 0), bevel=.025, wobble=.012)
            for row, off in enumerate((.11, .25)):    # facing stones
                y = -2.85 + row * .17
                while y < 2.85:
                    w = R(.28, .46); z = deck(y + w / 2) - off
                    if z - .1 > (intrados(y + w / 2) + .12 if abs(y) < 1.75 else -.2):
                        box("face", (.07, w - .025, .13), M[random.choice(("stone", "stone", "pale", "sdark"))], (x + s * .012, y + w / 2, z), bevel=.022, wobble=.012)
                    y += w
            for i in range(20):          # low rail that follows the curve
                y = -2.85 + i * .3; sl = math.degrees(math.atan(-.5 * math.pi / 6 * math.sin(math.pi * y / 6)))
                box("kerb", (.19, .31, .12), M["pale" if i % 4 == 0 else "stone"], (x - s * .03, y, deck(y) + .035), (sl, 0, R(-2, 2)), bevel=.035, wobble=.01)
                box("rail", (.13, .31, .085), M["stone"], (x - s * .03, y, deck(y) + .43), (sl, 0, R(-1.5, 1.5)), bevel=.03, wobble=.008)
            for y in (-2.9, -1.45, 0, 1.45, 2.9):
                z = deck(y)
                box("post", (.16, .16, .55), M["stone"], (x - s * .03, y, z + .24), (0, 0, R(-4, 4)), bevel=.035, wobble=.01, cuts=1)
                lathe("knob", [(.11, 0), (.075, .035), (.1, .09), (.08, .15), (.015, .2), (0, .2)], M["pale"], (x - s * .03, y, z + .515), seg=14, wobble=.004)
                dabs("moss", (x - s * .03, y + .02, z + .5), (.11, .11, .05), 50, .018, M["moss"])
            for k in range(26):          # ivy trailing over the sides
                y = R(-2.8, 2.8); z = deck(y) + R(-.12, .06)
                if k % 2:
                    for j in range(int(R(3, 9))): dabs("ivy", (x + s * .06, y + R(-.07, .07), z - j * .07), (.04, .08, .06), 14, .032, M["leaf1" if j % 3 else "leaf2"])
                else: dabs("moss", (x + s * .02, y, z + .09), (.08, R(.12, .3), .05), 90, .018, M["moss"])
        def under(y): return intrados(y) if abs(y) < 1.75 else -.12
        V, F = [], []
        for i in range(n + 1): y = -3 + 6 * i / n; V += [(-1.1, y, intrados(y) if abs(y) < 1.75 else -.12), (1.1, y, intrados(y) if abs(y) < 1.75 else -.12), (-1.1, y, deck(y) + .0), (-1.0, y, deck(y) - .06), (1.0, y, deck(y) - .06), (1.1, y, deck(y) + .0)]
        for i in range(n):         # its rims lie on those of the two sides, so the stone is closed all round
            k = 6 * i; F += [(k, k + 6, k + 7, k + 1)] + [(k + q, k + q + 1, k + q + 7, k + q + 6) for q in (2, 3, 4)]
        mesh("vault", V, F, M["sdark"])
        y = -3.0
        while y < 2.95:
            d = .36; x = -.96
            sl = math.degrees(math.atan(-.5 * math.pi / 6 * math.sin(math.pi * (y + d / 2) / 6)))
            while x < .93:
                w = min(R(.45, .8), .98 - x)
                if w > .18: box("deckstone", (w - .035, d - .028, .09), M["path" if R(0, 1) < .7 else "pale"], (x + w / 2, y + d / 2, deck(y + d / 2) - .042), (sl, 0, R(-2, 2)), bevel=.022, wobble=.012, cuts=1)
                x += w
            y += d
        # ---- banks: rocks, reeds, grass, leaves
        for _ in range(120):
            x = R(-12, 12); e = 1.62 + noise.noise(Vector((x * .55, 0, 3))) * .22; y = random.choice((-1, 1)) * (e + R(-.25, .22))
            if abs(x) < 1.35: continue
            r = R(.1, .34) if R(0, 1) < .9 else R(.4, .55); rock((x, y, bed_(x, y) + r * .25), r, M[random.choice(("stone", "sdark", "sdark"))])
            if R(0, 1) < .45: dabs("moss", (x, y, bed_(x, y) + r * .75), (r * .8, r * .8, r * .25), int(r * 220), .022, M["moss"])
        for _ in range(16): x = R(-9, 9); y, r = R(-1.1, 1.1), R(.1, .24); lo, hi = river(x, y) - .06, -.46 + .65 * r; rock((x, y, (lo + hi) / 2), r, M["sdark"], (1, 1, max(.65, (hi - lo) / 2 / r)))       # its head where it was, its foot on the bed
        reeds = []
        for _ in range(64):
            x = R(-11, 11); y = random.choice((-1, 1)) * R(1.28, 1.65)
            if abs(x) < 1.7: continue
            reeds.append((x, y, bed_(x, y), R(.45, .95), 14, .14, .012))
        blades("reeds", reeds[::2], M["leaf2"], .35); blades("reeds2", reeds[1::2], M["leaf1"], .35)
        for x, y, z, h, *_ in reeds[::5]:
            if y > 0: tube("cat", [(x, y, z), (x + .05, y, z + h * 1.15)], .009, M["straw"]); lathe("cathead", [(0, 0), (.024, .02), (.024, .12), (0, .14)], M["rust"], (x + .05, y, z + h * 1.13), seg=8)
        tuft = [[], [], []]
        def clear(x, y): return abs(x) > .82 and abs(y) > 1.9 and not (-5.7 < x < -1.35 and -4.6 < y < -3.75)
        for _ in range(1300):
            x, y = R(-11, 11), R(-11.5, 11)
            if not clear(x, y) or noise.noise(Vector((x * .6, y * .6, 9))) < R(-.12, .1): continue        # in groups
            tuft[random.choice((0, 0, 1, 1, 2))].append((x, y, bed_(x, y), R(.07, .2), 7, .07, .014))
        for _ in range(150):                 # thicker along the path edges and round the statues
            y = R(-11, -3.2); x = random.choice((-1, 1)) * R(.8, 1.15)
            if clear(x, y) or x > 0: tuft[random.randrange(3)].append((x, y, 0, R(.08, .17), 10, .06, .012))
            tuft[1].append((R(-5.7, -1.4), R(-3.7, -3.4), 0, R(.1, .22), 12, .09, .013))
        for t, m in zip(tuft, ("leaf1", "leaf2", "moss")): blades("tuft", t, M[m], .55)
        for _ in range(110):                 # cushions of moss, so the lawn is never one green
            x, y = R(-7, 7), R(-11, 7)
            if not clear(x, y): continue
            dabs("cushion", (x, y, bed_(x, y) + .016), (R(.12, .34), R(.12, .3), .022), 90, .024, M[random.choice(("moss", "moss", "leaf1"))])
        litter("fallen", [(x, y, max(bed_(x, y), -.0) + .032) for x, y in [(R(-6, 6), R(-10.5, -1.9)) for _ in range(380)] + [(R(-4, 4), R(2, 7)) for _ in range(160)]], M["dry"], .045)
        litter("fallen2", [(x, y, max(bed_(x, y), -.0) + .03) for x, y in [(R(-5, 5), R(-10.5, -1.9)) for _ in range(220)]], M["gold"], .04)
        for _ in range(230):
            y = R(-10.5, 6.5)
            if abs(y) < 2: continue
            rock((random.choice((-1, 1)) * R(.72, 1.3), y, .0), R(.025, .07), M["stone"], sub=1)
        for _ in range(70):                  # small white and gold flowers
            x, y = random.choice((-1, 1)) * R(1.2, 5), R(-9.5, -5)
            dabs("fl", (x, y, max(0, bed_(x, y)) + R(.1, .16)), (.03, .03, .015), 9, .016, M["white" if R(0, 1) < .6 else "gold"])
        with GR.quiet(63):       # over the join: cushions of moss, tufts and small stones, so that the eye finds no line there
            for i in range(170):
                x = R(-9, 9); y = end + R(-.3, .85)
                if abs(x) < .85: continue
                z = bed_(x, y)
                if i % 2: dabs("cushion", (x, y, z + .012), (R(.14, .34), R(.14, .32), .02), 100, .024, M["moss" if i % 6 else "leaf1"])
                else: blades("tuft", [(x, y, z, R(.08, .2), 9, .11, .013)], M[("leaf1", "leaf2", "moss")[i % 3]], .6)
                if i % 9 == 0: r = R(.09, .2); green.boulder((x, y + R(-.2, .2), z - r * .15), r, M["old" if i % 18 else "old2"], (1, .85, .65), .3, 2, bed_, 6)
        with GR.quiet(64):       # the light of the two sheets cannot be made to agree here (each is baked by itself): a low mossy border of stones lies across the join
            for s_ in (-1, 1):
                x = .95
                while x < 9.5:
                    r = R(.2, .34); X = s_ * (x + r * .8); y = end + R(-.04, .12); z = bed_(X, y)
                    green.boulder((X, y, z - r * .12), r, M["old" if R(0, 1) < .55 else "old2"], (.95, 1.1, .48), .24, 2, bed_, 6)
                    if R(0, 1) < .7: dabs("cushion", (X + R(-.1, .1), y + R(-.15, .15), z + r * .36), (r * .7, r * .7, .025), 60, .022, M["moss"])
                    x += r * 1.6
        # ferns
        for x, y in ((-1.75, -7.4), (1.8, -5.6), (2.6, -2.5), (-2.7, -2.4), (1.6, -8.3), (-6.1, -4.1), (2.3, 3.0), (-2.2, 2.9), (3.4, -4.8), (-1.6, 5.4), (1.7, 6.8)):
            green.fern((x, y, bed_(x, y)), R(.38, .58), 9, R(-.3, .6))
        # stone lanterns and the torii
        stone_lantern(M, -1.62, -3.05, warm); stone_lantern(M, 1.55, -3.35, warm)
        for s in (-1, 1):
            lathe("tp", [(.16, 0), (.135, 2.75), (0, 2.75)], M["verm"], (s * 1.2, 6, 0), (0, -s * 2.2, 0), seg=18, wobble=.006)
            lathe("tf", [(.24, -.03), (.23, .14), (.18, .34), (.165, .36)], M["ink"], (s * 1.2, 6, 0), seg=18)
            dabs("moss", (s * 1.2, 6, .1), (.3, .3, .1), 120, .025, M["moss"])
        for k, (w, d, h, z, m) in enumerate(((3.5, .24, .2, 2.82, "verm"), (3.85, .32, .1, 2.97, "ink"), (2.95, .15, .16, 2.3, "verm"))):
            V, F = [], []; ne = 16; up = (.13, .2, 0)[k]
            for i in range(ne + 1):
                u = i / ne * 2 - 1; x = u * w / 2; lift = up * abs(u) ** 2.6
                V += [(x, 6 - d / 2, z - h / 2 + lift), (x, 6 + d / 2, z - h / 2 + lift), (x, 6 + d / 2, z + h / 2 + lift), (x, 6 - d / 2, z + h / 2 + lift)]
            for i in range(ne):
                q = i * 4
                for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)): F.append((q + a, q + b, q + 4 + b, q + 4 + a))
            F += [(3, 2, 1, 0), (ne * 4, ne * 4 + 1, ne * 4 + 2, ne * 4 + 3)]
            mesh("beam", V, F, M[m])
        box("plaque", (.34, .08, .42), M["ink"], (0, 5.9, 2.55), bevel=.02)
        lettering("pl", "森", .24, M["gold"], (0, 5.855, 2.55))

        with GR.quiet(62):       # the shore: stones along the waterline in groups, big ones where the land runs out, a few that stand off in the sea
            for _ in range(900):
                X, Z = R(-55, -20), R(-14.5, 6); x, y = GR.to_bridge(X, Z); d = GR.coast(X, Z); c = abs(y - .03 * max(0, x - 10) ** 2)
                if not -1.1 < d < 1.8 or c < 2.3 or n_(X, Z) < R(-.35, .25): continue
                r = R(.18, .5) if R(0, 1) < .8 else R(.6, 1.15); green.boulder((x, y, bed_(x, y) - r * .1), r, M["shore" if R(0, 1) < .6 else "old2"], (1, .85, .75), .3, 2, bed_, 6)
            for X, Z, r in ((-52.6, -9.6, 1.5), (-55.2, -4.6, 1.2), (-44.4, -13.2, 1.1), (-36.4, -10.6, 1.3), (-39.4, -11.2, .9), (-26.2, -9.6, 1.0), (-23.4, -10.8, .8)): x, y = GR.to_bridge(X, Z); green.boulder((x, y, max(-1.3, bed_(x, y)) - .1), r, M["shore"], (1, .8, 1.0), .2, 3, lambda a, b: min(-.9, bed_(a, b)), 7)
            reed_ = []
            for _ in range(260):
                X, Z = R(-54, -20), R(-13, 6); x, y = GR.to_bridge(X, Z); d = GR.coast(X, Z)
                if 1.6 < d < 8 and abs(y) > 2.6 and n_(X + 9, Z) > -.1: reed_.append((x, y, bed_(x, y), R(.2, .45), 6, .16, .022))
            blades("tuft", reed_[::2], M["leaf1"], .5); blades("tuft", reed_[1::2], M["straw"], .5)

    with group("statues"):
        for i, x in enumerate((-1.7, -2.45, -3.2, -3.95, -4.7, -5.35)):
            jizo(M, x, -4.2 + (.02 if i % 2 else -.02), .5 if i == 5 else .75, ("stone", "pale", "stone", "stone", "pale", "stone")[i], (6, -4, 2, -7, 5, -9)[i])

    with group("trees"):
        # two big old trunks that frame the view, their crowns closing over the top corners
        T = lambda p, h, r, cr, **k: green.broad(p, h, r, cr, ground=bed_, **k)
        old = set(bpy.data.objects)
        T((-5.1, -2.4, 0), 4.3, .34, [(.9, -.4, .5, 1.25), (-.9, .3, .1, 1.5), (.3, .8, 1.4, 1.2), (1.9, .2, .1, .75)], lean=(.5, .1), hue=.2, seg=36)
        T((4.6, -3.6, 0), 4.5, .38, [(-.9, .1, .6, 1.2), (.7, 0, 0, 1.45), (-.2, .9, 1.6, 1.3), (-1.8, .7, .2, .8)], lean=(-.45, .1), hue=-.3, seg=36)
        for o in set(bpy.data.objects) - old:      # looked at from an arm's length: rounder, and room for the bark
            if o.name.startswith("bole"): green.dense(o, 4.2)
        # by the water: a pine that leans out over it, a slender tree, two broad ones further off
        green.pine((6.2, 3.4, bed_(6.2, 3.4)), 5.4, .27, 2.0, lean=(-1.2, -.7), ground=bed_, pads=7)
        green.upright((-6.8, 3.6, bed_(-6.8, 3.6)), 6.2, .25, 1.7, ground=bed_, hue=.5, size=.22, tiers=6)
        T((-9.5, -4.8, bed_(-9.5, -4.8)), 3.2, .28, [(0, 0, .2, 1.6), (1.2, .3, -.5, 1.0), (-.8, 0, 1.0, 1.1)], size=.26, loose=2, hue=-.5)
        green.pine((9.3, -2.2, bed_(9.3, -2.2)), 4.6, .25, 1.9, lean=(.9, .3), ground=bed_, pads=6, size=.24)
        # the forest behind the torii: cedars, tall and broad trees at uneven steps, a gap over the stairs, never two alike side by side
        for x, y, h, kind in ((-3.5, 8.3, 6.8, "c"), (3.3, 9.0, 4.0, "b"), (-2.3, 11.6, 5.4, "u"), (2.5, 12.4, 7.6, "c"), (-5.9, 9.6, 3.4, "b"), (5.7, 10.4, 5.6, "u"), (-8.8, 7.2, 6.0, "c"), (8.9, 7.9, 3.0, "b"), (-4.9, 13.4, 7.2, "c"), (4.9, 14.4, 6.2, "u"), (-11.6, 2.3, 2.8, "b"), (11.8, 3.6, 5.2, "u"), (-8.2, 13.2, 5.2, "u"), (8.4, 12.8, 7.0, "c"), (12.2, 9.4, 3.2, "b"), (-12.4, 9.8, 6.4, "c")):
            z = low(x, y) + .04; far = y > 11 or abs(x) > 8; h *= R(.92, 1.1)
            if kind == "c": green.cedar((x, y, z), h, R(.2, .27), R(1.15, 1.6), ground=bed_, size=.34, tiers=7, roots=6, seg=18, cover=.85, loose=1)
            elif kind == "u": green.upright((x, y, z), h, R(.15, .2), R(1.1, 1.4), ground=bed_, size=.32, tiers=5, cover=.85, loose=1)
            else: T((x, y, z), h, R(.18, .25), [(R(-.3, .3), R(-.3, .3), .3, R(1.0, 1.35)), (random.choice((-1, 1)) * R(.8, 1.2), R(-.4, .5), R(-.5, .1), R(.7, 1.0))], size=.31, cover=.85, loose=1)
        for x in range(-14, 15, 4): px, py = x + R(-1.2, 1.2), 15.2 + R(-.5, .6); green.far_tree((px, py, low(px, py)), R(1.2, 1.9), h=R(1.4, 3.2), ground=bed_)
        with GR.quiet(61):         # the point in the west: wind-bent pines and scrub that hold the brow of the shore
            for X, Z, r, kind in ((-46.6, -1.4, 1.7, "pine"), (-43.2, -4.0, 1.4, "pine"), (-38.6, -3.4, 1.5, "broad"), (-49.4, 1.6, 1.5, "broad"), (-48.6, -3.4, 1.2, "pine"), (-36.0, -1.8, 1.3, "tall"), (-25.0, -4.6, 1.4, "pine")): x, y = GR.to_bridge(X, Z); green.far_tree((x, y, low(x, y)), r, kind, h=r * R(1.0, 1.4), fine=True, ground=bed_)
            for _ in range(34):
                X, Z = R(-52, -20.5), R(-10.5, 3); x, y = GR.to_bridge(X, Z); d = GR.coast(X, Z)
                if 2.2 < d < 7.5 and abs(y) > 3.6: green.shrub((x, y, bed_(x, y) - .06), R(.35, .75), .2, clumps=3, cover=.85, loose=0)
        for x, y, r in ((-2.6, 7.9, .7), (2.8, 7.5, .55), (-4.4, 7.1, .6), (4.6, 6.3, .8), (-7.2, 6.0, .75), (7.5, 5.5, .6), (-9.8, 3.2, .8), (9.7, 2.8, .6), (-2.8, 10.1, .8), (3.0, 10.4, .6), (-8.8, -8, .85), (8.5, -7.3, .7), (6.7, -9.7, .8), (-7.5, -10, .65), (-3.5, 8.9, .4), (5.4, 6.8, .45), (-8.0, -8.7, .5), (7.5, -9.2, .45)): green.shrub((x, y, bed_(x, y) - .03), r, .17)
        # bamboo, a clump each side
        for cx, cy, k in ((-5.9, -5.9, 9), (4.7, -5.9, 9), (-4.6, 4.6, 8), (4.2, 4.9, 8), (-8.2, -1.9, 6), (7.7, -4.4, 6)):
            for i in range(k):
                x, y = cx + R(-.6, .6), cy + R(-.5, .5); h = R(3.2, 5.2); lx, ly = R(-.35, .35) - cx * .03, R(-.25, .25); r = R(.032, .05)
                foot = min(0, bed_(x, y)) - .12
                pts = [(x + lx * t * t, y + ly * t * t, foot + h * t) for t in (0, .25, .5, .75, 1)]
                tube("cane", pts, r, M["bamboo"], radii=[1.1, 1, .9, .75, .45], res=6, resample=3)
                for j in range(1, 9):
                    t = j / 9.5; p = (x + lx * t * t, y + ly * t * t, foot + h * t); k_ = 1.1 - .6 * t
                    lean = (-math.degrees(math.atan(2 * ly * t / h)), math.degrees(math.atan(2 * lx * t / h)), 0)
                    lathe("node", [(r * k_ * .98, -.014), (r * k_ * 1.2, 0), (r * k_ * .98, .014)], M["leaf2"], p, lean, seg=8, cap=False, wobble=0)
                    if t > .42:
                        a = R(0, 6.28); q = Vector(p) + Vector((math.cos(a) * R(.2, .45), math.sin(a) * R(.2, .45), R(.03, .2)))
                        tube("twig", [p, tuple(q)], .006, M["bamboo"])
                        V, F = [], []
                        for l in range(7):
                            b = a + R(-1.6, 1.6); d = Vector((math.cos(b), math.sin(b), R(-.55, .1))).normalized(); ll = R(.17, .3); side = d.cross(Vector((0, 0, 1))).normalized() * .026
                            o = q + Vector((R(-.08, .08), R(-.08, .08), R(-.06, .08))); n0 = len(V)
                            V += [o, o + d * ll * .4 - side, o + d * ll, o + d * ll * .4 + side]; F.append((n0 + 3, n0 + 2, n0 + 1, n0))       # faces up
                green.cane_leaves("bleaf", lambda t: (x + lx * t * t, y + ly * t * t, foot + h * t), h, M["leaf2" if i % 3 == 0 else "leaf1"], i * 31 + round(cx * 10))

    # the live stream surface: the game gives it its own shimmer
    V, F = [], []; nx, ny = 150, 14
    for j in range(ny + 1):
        for i in range(nx + 1): x = -21 + 42 * i / nx; V.append((x, bend(x) - 1.6 + 3.2 * j / ny, -.35 - max(0, x - 15) * .05))
    for j in range(ny):
        for i in range(nx):
            q = j * (nx + 1) + i; F.append((q, q + 1, q + nx + 2, q + nx + 1))
    w = mesh("water", V, F, painted("water", "24495c", light="4d8a92", scale=2.5, stretch=(.3, 1, 1), wear=0, grime=0)); w.name = "water"; w["live"] = True

    def spot():
        x, y = R(-9.5, 9.5), R(-11.8, -6.4); return (x, y) if R(0, 1) < .15 * smooth(-6.6, -10.2, y) else None
    GR.leaf_shade(spot, (.68, .3, -.55), 7.5, 72)      # the last trees of the lane throw their shade over the edge of the lawn, on flags and grass
    sun("moon", (.68, .3, -.55), 3.2, "9adfe6")
    sun("fill", (-.25, .9, -.35), .55, "6f9be0", angle=.5)
    for dx, dy in ((.2, 0), (-.2, 0), (0, .2), (0, -.2)): light("lanelamp", "POINT", (GR.BRIDGE[1] - 10.9 + dx, GR.BRIDGE[0] + 18.0 + dy, .5), 3.2, "ffab4e", .05)      # the foot lamp at the end of the lane shines over the join
    light("torii", "POINT", (-1.7, 4.6, 2.2), 14, "8fd4d8", .4, "cool")
    light("jizofill", "AREA", (-3.6, -6.6, 2.6), 16, "ffbd72", 2.6, "warm", aim((0, .75, -.6)))

if __name__ == "__main__":
    build()
    finish("game_bridge", (("ground", 4096, 48), ("statues", 2048, 64), ("trees", 2048, 40)),
           (("arrive", (0, -9, 1.55), (-.35, 0, 1.15), 24), ("statues", (-2.4, -6.6, 1.25), (-3.3, -4.2, .42), 30), ("bridge", (2.9, -6.0, 1.55), (-.3, 0, .2), 26)))
