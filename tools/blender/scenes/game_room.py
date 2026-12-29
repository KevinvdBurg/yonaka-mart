"""The small room upstairs. In ROOM coordinates.

Positions are written in three.js space (x, y up, z); T() turns them into Blender's.
Flags: --quick, --prepare (kit), --preview (eye-height renders, no bake).
"""
import sys, os; sys.path[:0] = [os.path.join(os.path.dirname(__file__), ".."), os.path.dirname(__file__)]
from build import *
from yonaka import box, lathe, tube, _bm
import build, tight, brush, potplant
from potplant import instead, own_dice, potted
reset(52); potplant.init(); sky("indigo", "teal", .5, "night")
R = random.uniform; P = painted; V = Vector

M = {k: P(k, c, scale=s, stretch=st) for k, c, s, st in (
    ("wood", "wood", 4, (1, 1, .18)), ("dark", "woodDark", 4, (1, 1, .2)), ("pale", "woodLight", 4, (.25, 1, 1)),
    ("cream", "cream", 2.4, (1, 1, .4)), ("tatami", "a9a064", 9, (.12, 1, 1)), ("tatami2", "b7a96e", 9, (1, .12, 1)),
    ("patch", "8f9460", 10, (1, .2, 1)), ("edge", "2f5548", 5, (1, 1, 1)), ("teal", "teal", 3, (1, 1, .4)), ("jade", "jade", 3, (1, 1, .4)), ("gold", "gold", 4, (1, 1, .4)),
    ("verm", "vermilion", 4, (1, 1, .4)), ("coral", "coral", 4, (1, 1, .4)), ("white", "white", 3, (1, 1, .4)), ("copper", "copper", 4, (1, 1, .4)),
    ("navy", "3a4d78", 4, (1, 1, .3)), ("iron", "iron", 5, (1, 1, .4)), ("plum", "7a5070", 4, (1, 1, .4)), ("paper", "paper", 5, (1, 1, 1)), ("stone", "stoneDark", 6, (1, 1, 1)))}
M["plaster"] = brush.coat(P("plaster", "bfa98a", dark="937656", scale=2.0, stretch=(1, 1, .5), contrast=.8), seed=9.)
M["ink"] = P("ink", "ink", wear=0, grime=0)
M["leaf0"] = P("leaf0", "35665a", dark="leafDark", scale=5, wear=0); M["leaf1"] = P("leaf1", "leaf", scale=6, wear=0); M["leaf2"] = P("leaf2", "7f9a52", light="gold", scale=6, wear=0)

import interior_kit as K
K.MATS.update(M); from interior_kit import soft, prism, cull
import shop_goods as G
G.setup(); K.MATS["straw"] = P("straw", "c9a45e", scale=9, stretch=(1, .3, 1)); M = K.MATS
andon = glow("andon", "ffc474", 1.1, edge="d4702a")

def T(x, y, z): return (x, -z, y)
def B(mat, x, y, z, sx, sy, sz, rot=(0, 0, 0), **kw):
    """Box by three.js centre and size (sx wide, sy tall, sz deep)."""
    return box(kw.pop("n", "b"), (sx, sz, sy), M[mat] if isinstance(mat, str) else mat, T(x, y, z), rot, **kw)
FACE = {"+z": 0, "-z": 180, "+x": 90, "-x": -90}
def unit(x, z, face="+z", y=0): return at(x, -z, y, rz=FACE[face])
def lb(mat, x, y, z, sx, sy, sz, rot=(0, 0, 0), **kw):
    """Box in a unit's local Blender frame (x right, y back, z up)."""
    return box(kw.pop("n", "b"), (sx, sy, sz), M[mat] if isinstance(mat, str) else mat, (x, y, z), rot, **kw)
def cyl(mat, x, y, z, r, h, seg=12, rot=(0, 0, 0)):
    return lathe("cy", [(0, 0), (r, 0), (r, h), (0, h)], M[mat], (x, y, z), rot, seg=seg, smooth=False, wobble=0)
def disc(mat, x, y, z, r, t=.006, seg=18): return cyl(mat, x, y, z, r, t, seg, (90, 0, 0))

def text(name, body, font, size, mat, loc, rot=(90, 0, 0), vertical=False):
    cu = bpy.data.curves.new(name, "FONT"); cu.font = bpy.data.fonts.load(os.path.join(build.Y.FONTS, font), check_existing=True)
    cu.body = "\n".join(body) if vertical else body
    cu.size = size; cu.align_x = cu.align_y = "CENTER"; cu.space_line = .95; cu.resolution_u = 3
    tmp = bpy.data.objects.new(name + "_c", cu); bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    return put(bpy.data.objects.new(name, me), mat, loc, rot)

def slab(name, pts, mat, thick, out):
    """A crooked panel from corner points (three.js), thickened towards `out`."""
    def f(bm):
        a = [bm.verts.new(T(*p)) for p in pts]; b = [bm.verts.new(V(T(*p)) + V(T(*out)) * thick) for p in pts]; n = len(pts)
        bm.faces.new(a); bm.faces.new(b[::-1])
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return put(_bm(name, f), M[mat] if isinstance(mat, str) else mat)

W, D = 2.2, 1.8
KNEE_Y, LOW_Y, HIGH_Y = 2.5, 1.92, 2.5        # ceiling: flat from the door to z=-0.2, then slopes to the window
def ceil_y(z): return HIGH_Y if z >= -.2 else HIGH_Y + (z + .2) / (D - .2) * (HIGH_Y - LOW_Y)

def quilt():
    """One puffed patchwork sheet in the futon's frame (local +Y to the pillow), draping over the sides."""
    cols = [M[c] for c in ("navy", "coral", "teal", "gold", "plum", "jade", "cream", "verm")]
    nx, ny, k = 4, 5, 8; w, y0, d = 1.14, -1.0, 1.38
    def f(bm):
        g = []
        for j in range(ny * k + 1):
            row = []
            for i in range(nx * k + 1):
                x = -w / 2 + i * w / (nx * k); y = y0 + j * d / (ny * k)
                pu = abs(math.sin(math.pi * i / k)) ** .45 * abs(math.sin(math.pi * j / k)) ** .45
                z = .145 + pu * .05 + noise.noise(Vector((x * 4, y * 4, 1))) * .016
                over = max(0, abs(x) - .505); z -= min(.11, over * 1.9)
                end = max(0, y0 + .055 - y); z -= min(.11, end * 2.0)
                row.append(bm.verts.new((x + noise.noise(Vector((y * 3, x, 4))) * .02, y, z)))
            g.append(row)
        for j in range(ny * k):
            for i in range(nx * k):
                q = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])); q.smooth = True
                q.material_index = ((i // k) * 3 + (j // k) * 5 + (i // k) * (j // k)) % len(cols)
    ob = put(_bm("quilt", f), None)
    for m in cols: ob.data.materials.append(m)
    for i in range(nx):
        for j in range(ny):
            x = -w / 2 + (i + .5) * w / nx; y = y0 + (j + .5) * d / ny
            if i in (0, nx - 1): continue
            if (i + j) % 2 == 0:
                for a in (45, -45): lb("paper", x, y, .202, .085, .014, .006, (0, 0, a), bevel=0, wobble=.001)

def curtain(x0, x1, top, bottom, pinch, z):
    """Gathered cloth facing the room, drawn in towards x0 (or x1 when pinch < 0) at the tie."""
    def f(bm):
        nu, nv = 24, 14; g = []
        for j in range(nv + 1):
            v = j / nv; y = top + (bottom - top) * v
            tie = math.exp(-((v - .62) / .2) ** 2) * abs(pinch); row = []
            for i in range(nu + 1):
                u = i / nu; anchor = x0 if pinch >= 0 else x1
                x = x0 + (x1 - x0) * u; x = x + (anchor - x) * tie
                row.append(bm.verts.new(T(x, y + math.sin(u * 17) * .008 * v, z + math.sin(u * math.pi * 7) * .022 * (1 - tie * .5))))
            g.append(row)
        for j in range(nv):
            for i in range(nu):
                q = bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1])); q.smooth = True
        bm.normal_update()
        if sum(q.normal.y for q in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    put(_bm("curtain", f), M["navy"])

def tatami():
    B("dark", 0, -.06, 0, 4.5, .08, 3.7, bevel=0, wobble=0)
    def mat(x0, z0, x1, z1, m="tatami"):
        cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
        B(m, cx, -.012, cz, w - .006, .03, d - .006, bevel=.008, wobble=.0015, cuts=2)
        if w > d:
            for s in (-1, 1): B("edge", cx, .0045, cz + s * (d / 2 - .025), w - .012, .006, .042, bevel=0, wobble=.001, cuts=4)
        else:
            for s in (-1, 1): B("edge", cx + s * (w / 2 - .025), .0045, cz, .042, .006, d - .012, bevel=0, wobble=.001, cuts=4)
    mat(-2.2, -1.8, -1.3, 0, "tatami2"); mat(-1.3, -1.8, .5, -.9); mat(-1.3, -.9, .5, 0); mat(.5, -1.8, 1.4, 0, "tatami2"); mat(1.4, -1.8, 2.2, 0, "tatami2")
    mat(-2.2, 0, -.4, .9); mat(-.4, 0, 1.4, .9); mat(1.4, 0, 2.2, 1.8, "tatami2"); mat(-2.2, .9, -.4, 1.8); mat(-.4, .9, 1.4, 1.8)

def walls():
    t = .12
    # side walls follow the ceiling
    for s in (-1, 1):
        x = s * W
        slab("side", [(x, 0, -D), (x, 0, D), (x, HIGH_Y, D), (x, HIGH_Y, -.2), (x, LOW_Y, -D)], "plaster", t, (s, 0, 0))
    # window wall: opening x -0.25..1.25, y 0.78..1.66
    for x0, x1, y0, y1 in ((-W, -.25, 0, LOW_Y), (1.25, W, 0, LOW_Y), (-.25, 1.25, 0, .78), (-.25, 1.25, 1.66, LOW_Y)):
        B("plaster", (x0 + x1) / 2, (y0 + y1) / 2, -D - t / 2, x1 - x0, y1 - y0, t, bevel=0, cuts=2, wobble=0)
    for x0, x1, y0, y1 in ((-W - .12, -.505, -.05, HIGH_Y + .05), (.505, W + .12, -.05, HIGH_Y + .05), (-.505, .505, 2.02, HIGH_Y + .05)): B("plaster", (x0 + x1) / 2, (y0 + y1) / 2, D + t / 2, x1 - x0, y1 - y0, t, bevel=0, cuts=3, wobble=.002)
    # ceiling boards, flat then sloping
    n = 8
    for i in range(n):
        z0 = -.2 + i * 2.0 / n; z1 = z0 + 2.0 / n
        B("wood" if i % 2 else "dark", 0, HIGH_Y + .028, (z0 + z1) / 2, 2 * W + .16, .055, z1 - z0 - .01, bevel=.007, cuts=3, wobble=.005)
    m = 7
    for i in range(m):
        z0 = -D + i * (D - .2) / m; z1 = z0 + (D - .2) / m - .01
        slab("cb", [(-W - .08, ceil_y(z0), z0), (W + .08, ceil_y(z0), z0), (W + .08, ceil_y(z1), z1), (-W - .08, ceil_y(z1), z1)], "wood" if i % 2 else "pale", .04, (0, 1, 0))
    # closed from above: the street shone through the cracks. (The door posts stand 2.5 cm in front of the ends of the wall: on one plane the two flickered.)
    B("dark", 0, HIGH_Y + .068, .8, 2 * W + .2, .012, 2.04, bevel=0, wobble=0)
    slab("cc", [(-W - .1, ceil_y(z) + .052, z) for z in (-D - .02, -.17)] + [(W + .1, ceil_y(z) + .052, z) for z in (-.17, -D - .02)], "dark", .012, (0, 1, 0))
    # the big sloping beam and its companions
    a = math.degrees(math.atan2(HIGH_Y - LOW_Y, D - .2))
    for x, s in ((-.75, .15), (1.65, .1), (-2.13, .1), (2.13, .1)):
        L = math.hypot(D - .2, HIGH_Y - LOW_Y)
        B("dark", x, (LOW_Y + HIGH_Y) / 2 - s / 2, -(D + .2) / 2, s, s, L + .06, rot=(-a, 0, 0), bevel=.02, cuts=8, wobble=.01)
        B("dark", x, HIGH_Y - s / 2, (D - .2) / 2, s, s, D + .2, bevel=.02, cuts=6, wobble=.008)
    B("dark", 0, HIGH_Y - .09, -.2, 2 * W, .17, .17, bevel=.025, cuts=10, wobble=.012)
    B("dark", 0, LOW_Y - .06, -D + .06, 2 * W, .13, .12, bevel=.02, cuts=8, wobble=.008)
    # corner posts and rails
    for x in (-2.15, 2.15):
        for z in (-1.75, 1.75): B("dark", x, (LOW_Y if z < 0 else HIGH_Y) / 2, z, .11, LOW_Y if z < 0 else HIGH_Y, .11, bevel=.016, cuts=2, wobble=.006)
    for s in (-1, 1):
        B("wood", s * 2.19, 1.82, .1, .03, .06, 3.4, cuts=5)
        B("dark", s * 2.19, .09, 0, .03, .18, 3.6, cuts=5)
    [B("dark", s * 1.36, .09, D - .01, 1.6, .18, .03, cuts=4) for s in (-1, 1)]; B("dark", 0, .09, -D + .01, 4.4, .18, .03, cuts=6)

def door():
    """A real opening, x -.48..48, y 0..2.02, with one paper leaf slid aside along the wall."""
    with unit(0, 1.79, "-z"):
        with at(-.8, -.062, 0):          # the open leaf hangs on its rail on the room side, clear of the opening
            lb("paper", 0, .004, 1.02, .8, .006, 1.86, bevel=0, wobble=.001, cuts=4)
            for x in (-.42, .42): soft("wood", x, 0, 1.0, .045, .03, 1.98, r=.006)
            for z, h in ((.04, .07), (1.97, .05), (.42, .035)): soft("wood", 0, 0, z, .8, .028, h, r=.006)
            soft("pale", 0, .002, .235, .8, .014, .35, r=.004, cuts=1)
            for x in (-.2, 0, .2): soft("wood", x, -.004, 1.19, .014, .014, 1.52, r=.003)
            for k in range(1, 6): soft("wood", 0, -.003, .43 + k * .255, .8, .012, .014, r=.003)
            G.turn("dark", [(.03, 0), (.03, .004), (.022, .005), (.02, .001), (0, .001)], .42 - .0, -.0155, 1.0, .001, 20, (90, 0, 0)) if False else soft("ink", .42, -.0145, .98, .02, .004, .12, r=.004)
            lb("paper", -.1, -.0065, 1.56, .11, .002, .13, (0, 11, 0), bevel=0, wobble=.002)      # a mended tear, cut like a flower
        for z, h in ((2.055, .07), (.012, .024)): soft("dark", -.42, -.06, z, 1.72, .07, h, r=.008, cuts=3)
        for s in (-1, 1): soft("wood", s * .525, .0, 1.03, .09, .16, 2.08, r=.012, cuts=2, wobble=.003)
        soft("wood", 0, .0, 2.09, 1.24, .17, .13, r=.014, cuts=2); soft("pale", 0, .055, .002, .96, .16, .022, r=.006)
        # a child's ink drawing pinned beside the door
        with at(1.02, -.012, 1.4, ry=4):
            tight.dens(lb(P("walk", "paper", scale=5, wear=.2, grime=.4, image=brush.rainwalk().save("walk")), 0, 0, 0, .34, .008, .42, bevel=0, wobble=.003, cuts=2), 2.2); disc("verm", 0, -.007, .185, .012, .006, 10)
        with at(-1.62, -.012, 1.5):
            soft("dteal" if "dteal" in M else "navy", 0, .003, 0, .27, .006, .86, r=.002); lb("paper", 0, -.004, 0, .21, .006, .7, bevel=0, wobble=.0008, cuts=3)      # flat: a wavy sheet touched the ink
            text("sc", "雨宿り", "YujiBoku-Regular.ttf", .145, M["ink"], (0, -.0085, .03), vertical=True); lb("verm", .05, -.0085, -.27, .035, .002, .035, bevel=0, wobble=.001)
            for z in (.43, -.43): tube("rd", [(-.155, -.008, z), (.155, -.008, z)], .012, M["dark"], res=10)
            tube("sg", [(-.1, -.005, .44), (0, -.005, .52), (.1, -.005, .44)], .0025, M["verm"], res=4)

def window_wall():
    zf = -D + .02
    B("pale", .5, .76, zf + .06, 1.78, .045, .22, cuts=5, wobble=.004)           # ledge
    B("dark", .5, 1.685, zf, 1.66, .07, .06, cuts=4)
    for x in (-.28, 1.28): B("dark", x, 1.22, zf, .07, .9, .06, cuts=2)
    for x in (.25, .75): B("wood", x, 1.22, -D - .06, .035, .9, .04)
    B("wood", .5, 1.22, -D - .06, 1.5, .03, .04, cuts=4)
    # short curtain tied to one side
    tube("cr", [T(-.42, 1.8, -1.71), T(1.42, 1.8, -1.71)], .014, M["pale"])
    curtain(-.42, .04, 1.79, .86, .55, -1.69)
    tube("tie", [T(-.43, 1.225, -1.69), T(-.33, 1.2, -1.65), T(-.2, 1.225, -1.69)], .018, M["gold"])
    curtain(1.02, 1.42, 1.79, 1.5, 0, -1.69)
    # ledge plant and little keepsakes
    x, z = 1.05, -1.71
    G.turn("copper", [(0, 0), (.045, 0), (.062, .072), (.07, .074), (.071, .09), (.06, .09), (.055, .08), (0, .08)], *T(x, .785, z), .004, 28)
    with instead(): foliage(.078, (M["leaf0"], M["leaf1"], M["leaf2"]), 240, .03, T(x, .93, z))
    with own_dice(5): potted(T(x, .864, z), .062)
    lathe("st", [(0, 0), (.045, 0), (.05, .016), (.028, .034), (0, .036)], M["stone"], T(-.08, .785, -1.7), seg=10, smooth=False, wobble=.006)
    lathe("st2", [(0, 0), (.028, 0), (.03, .012), (0, .024)], M["jade"], T(.04, .785, -1.68), seg=9, smooth=False, wobble=.004)
    # a paper teru-teru doll hanging by the window
    tube("tz", [T(.72, 1.68, -1.7), T(.72, 1.55, -1.7)], .002, M["ink"])
    lathe("th", [(0, -.035), (.028, -.022), (.036, .002), (.026, .028), (0, .036)], M["white"], T(.72, 1.52, -1.7), seg=14)
    lathe("tb", [(.065, 0), (.04, .045), (.012, .09), (0, .095)], M["white"], T(.72, 1.4, -1.7), seg=12, wobble=.006, cap=False)
    for s in (-1, 1): disc("ink", .72 + s * .012, 1.7 - .037, 1.525, .0045, .002, 6)
    tube("tn", [T(.695, 1.487, -1.69), T(.72, 1.482, -1.665), T(.745, 1.487, -1.69)], .004, M["verm"])

def desk():
    x, z = .5, -1.2
    soft("wood", *T(x, .3175, z), 1.0, .52, .04, r=.012, cuts=3); soft("dark", *T(x, .275, z), .9, .42, .05, r=.008)
    for sx in (-1, 1):
        for sz in (-1, 1): soft("dark", *T(x + sx * .43, .148, z + sz * .2), .056, .056, .296, r=.012, taper=(1.15, 1.15))
        soft("dark", *T(x + sx * .43, .09, z), .034, .36, .03, r=.008)
    soft("pale", *T(x + .12, .272, z + .212), .34, .012, .044, r=.004); G.turn("brass", [(.006, 0), (.006, .006), (.011, .009), (.009, .016), (0, .018)], *T(x + .12, .272, z + .218), .002, 14, (90, 0, 0))
    y = .338
    soft("navy", *T(x - .06, y + .003, z + .02), .52, .38, .006, r=.002)
    with at(x - .06, -(z + .03), y + .0065, rz=5):
        lb("paper", 0, 0, 0, .3, .36, .0015, bevel=0, wobble=.001, cuts=3); text("yo", "夜中", "YujiBoku-Regular.ttf", .12, M["ink"], (0, .01, .0025), (0, 0, 0), vertical=True); lb("verm", .1, -.13, .0018, .024, .024, .001, bevel=0, wobble=0)
        soft("iron", 0, .172, .01, .2, .022, .016, r=.006)                       # paperweight
    # ink stone with its pool, the stick lying on the rim
    with at(x + .3, -(z + .03), y):
        soft("stone", 0, 0, .012, .135, .2, .024, r=.008); soft("ink", 0, -.02, .0235, .1, .12, .004, r=.002); soft("ink", 0, .066, .0225, .1, .04, .006, r=.003); lb("lidglass", .01, .066, .0262, .05, .012, .0004, (0, 0, 8), bevel=0, wobble=0)
        soft("black", .074, -.0, .03, .022, .075, .013, r=.003, rot=(0, 0, 16)); lb("gold", .074, 0, .037, .01, .04, .0006, (0, 0, 16), bevel=0, wobble=0)
    # brushes on a rest
    soft("jade", *T(x + .15, y + .009, z - .055), .13, .018, .018, r=.007)
    for i in range(3):
        bx = x + .115 + i * .034
        tube("bs", [T(bx, y + .008, z + .17 - i * .015), T(bx + .008, y + .0235, z - .06 - i * .012)], .0055, M["pale" if i != 1 else "enamel"], res=10); tube("bf", [T(bx + .008, y + .0235, z - .06 - i * .012), T(bx + .0095, y + .0245, z - .078 - i * .012)], .0066, M["brass"], res=10)
        tube("bh", [T(bx + .0095, y + .0245, z - .078 - i * .012), T(bx + .0105, y + .024, z - .1 - i * .012), T(bx + .012, y + .021, z - .128 - i * .012)], .0085, M["ink"], res=10, radii=[.8, 1, .05])
    with at(x - .38, -(z - .14), y):
        G.turn("jade", [(0, 0), (.04, 0), (.047, .012), (.043, .06), (.045, .125), (.038, .125), (.036, .02), (0, .018)], 0, 0, 0, .005, 28); G.band("cream", .0462, .034, .0455, .04, 0, 0, 0, 28)
        for i in range(5): a = i * 1.3; tube("bb", [(.018 * math.cos(a), .018 * math.sin(a), .02), (.04 * math.cos(a), .04 * math.sin(a), .2 + (i % 3) * .02)], .0042, M["pale" if i % 2 else "dark"], res=8); tube("bk", [(.04 * math.cos(a), .04 * math.sin(a), .2 + (i % 3) * .02), (.047 * math.cos(a), .047 * math.sin(a), .245 + (i % 3) * .02)], .0068, M["ink"], res=8, radii=[1, .15])
    with at(x + .41, -(z + .18), y): G.turn("white", [(0, 0), (.021, 0), (.022, .006), (.035, .03), (.037, .06), (.033, .06), (.028, .02), (0, .014)], 0, 0, 0, .004, 26); G.band("teal", .0366, .046, .0372, .05, 0, 0, 0, 26); G.turn("moss" if "moss" in M else "jade", [(0, .046), (.0325, .046)], 0, 0, 0, 0, 20)
    # floor cushion with tassels
    with at(x - .05, .66, 0, rz=8):
        soft("plum", 0, 0, .045, .53, .53, .085, r=.04, seg=5, cuts=5, wobble=.006); G.turn("gold", [(0, 0), (.02, 0), (.014, .008), (0, .01)], 0, 0, .084, .003, 12)
        for sx in (-1, 1):
            for sy in (-1, 1): tube("ts", [(sx * .245, sy * .245, .045), (sx * .285, sy * .285, .02), (sx * .3, sy * .3, .008)], .008, M["gold"], res=8, radii=[.5, 1, 1.3])

def lamp_andon():
    x, z = 1.38, -1.38
    B("dark", x, .02, z, .28, .04, .28, bevel=.01)
    for sx in (-1, 1):
        for sz in (-1, 1): B("dark", x + sx * .11, .26, z + sz * .11, .022, .48, .022, bevel=.004)
    for y in (.11, .47):
        for s in (-1, 1): B("dark", x, y, z + s * .11, .24, .022, .022, bevel=.004); B("dark", x + s * .11, y, z, .022, .022, .24, bevel=.004)
    B(andon, x, .29, z, .2, .34, .2, bevel=.008, wobble=.002)
    tube("hd", [T(x - .11, .5, z), T(x - .06, .58, z), T(x + .06, .58, z), T(x + .11, .5, z)], .008, M["dark"])
    light("andon", "POINT", T(x - .04, .68, z + .08), 15, "ffac55", .09); light("andon2", "POINT", T(x - .5, 1.15, z + .5), 6, "ffb566", .25)

def bed_before():
    """What lay here first. Built only to use up its random numbers, so the books and the shelf stay as they are."""
    lb("white", 0, .6, .128, .9, .5, .03, bevel=.012, wobble=.006, cuts=5); quilt()
    lb("white", 0, .39, .2, 1.02, .17, .055, bevel=.026, wobble=.014, cuts=8)

def bed():
    """As somebody left it this evening: a dent in the pillow, the sheet folded over the quilt, one corner thrown open towards the room. Local +Y is the head end."""
    cols = [M[c] for c in ("navy", "coral", "teal", "gold", "plum", "jade", "cream", "verm")]
    w, y0, d, nx, ny, k = 1.14, -1.0, 1.38, 4, 5, 8
    def n(x, y, z=0): return noise.noise(Vector((x, y, z)))
    def side(x): return min(.115, max(0, abs(x) - .5) ** 1.15 * 2.5)                      # hangs over the edge of the bed, rounder than a corner
    def lie(x, y):                                                                        # height of the quilt
        u, v = (x + w / 2) / w * nx, (y - y0) / d * ny
        pu = abs(math.sin(math.pi * u)) ** .45 * abs(math.sin(math.pi * v)) ** .45 if v < ny else 0
        return .147 + pu * .05 + n(x * 4, y * 4, 1) * .016 - side(x) - min(.11, max(0, y0 + .055 - y) * 2)
    # the corner is folded back over the line from A to B
    A, B_ = Vector((.03, .46)), Vector((.57, -.15)); al = (B_ - A).normalized(); out = Vector((-al.y, al.x)); L = (B_ - A).length
    if out.dot(Vector((1, 1))) < 0: out = -out
    def beyond(x, y): return (Vector((x, y)) - A).dot(out)
    def grid(bm, xs, ys, at_, mat=None):
        g = [[bm.verts.new((x, y, 0)) for x in xs] for y in ys]
        for j in range(len(ys) - 1):
            for i in range(len(xs) - 1):
                q = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])); q.smooth = True
                if mat: q.material_index = mat(i, j)
        return g
    def cut(bm, keep, at_=0.):
        geo = bm.verts[:] + bm.edges[:] + bm.faces[:]; c = A + out * at_
        bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(c.x, c.y, 0), plane_no=(out.x, out.y, 0), clear_outer=keep < 0, clear_inner=keep > 0)
    # the sheet one lies on, seen where the quilt is open
    def under(bm):
        grid(bm, [-.46 + .92 * i / 26 for i in range(27)], [-.45 + 1.33 * j / 36 for j in range(37)], None)
        for v in bm.verts:
            x, y = v.co.x, v.co.y; crease = max(0, math.sin((x * .8 + y) * 19 + n(x * 5, y * 5) * 4)) ** 4 * .006
            rim = min(1, max(0, (.46 - abs(x)) / .08)); v.co.z = .1185 + .003 * rim + .016 * min(1, max(0, (y - .2) / .3)) + (max(0, n(x * 7, y * 7, 3)) * .006 + crease) * rim; v.co.x += n(y * 4, 3) * .012 * (1 if abs(x) > .4 else 0)      # its rim lies on the mattress, nowhere in it
    put(_bm("sheet", under), M["white"])
    def cover(bm):
        step = lambda a, b, m: [a + (b - a) * i / m for i in range(m + 1)]
        grid(bm, step(-w / 2, w / 2, nx * k), step(y0, y0 + d, ny * k), None, lambda i, j: ((i // k) * 3 + (j // k) * 5 + (i // k) * (j // k)) % len(cols)); cut(bm, -1)
        for v in bm.verts: x, y = v.co.x, v.co.y; v.co = Vector((x + n(y * 3, x, 4) * .02, y, lie(x, y)))
    q = put(_bm("quilt", cover), None); [q.data.materials.append(m) for m in cols]
    for i in (1, 2):
        for j in range(ny):
            if (i + j) % 2 == 0 and (i, j) != (2, 4):
                for a in (45, -45): lb("paper", -w / 2 + (i + .5) * w / nx, y0 + (j + .5) * d / ny, .202, .085, .014, .006, (0, 0, a), bevel=0, wobble=.001)
    # the sheet comes out from under the quilt, over its edge, and lies on it with a soft uneven hem
    prof = ((.53, .143), (.49, .152), (.455, .184), (.425, .222), (.385, .237), (.33, .226), (.27, .0), (.215, .0), (.19, .0), (.186, -.012), (.2, -.014))
    def cuff(bm):
        m = 46; xs = [-.59 + .84 * i / m for i in range(m + 1)]; g = []
        for r, (py, pz) in enumerate(prof):
            row = []
            for x in xs:
                hem = max(0, (r - 4) / 6); y = py + hem * (n(x * 3.1, 2) * .05 + n(x * 8, 5) * .02) - .012 * max(0, abs(x) - .42) / .15
                on = lie(x, min(y, .37)) + .017 + n(x * 6, y * 6, 8) * .006
                z = pz - side(x) + n(x * 5, r * .3, 6) * .012 if r < 5 else (.5 * (pz - side(x)) + .5 * on if r == 5 else on + pz)
                row.append(bm.verts.new((x, y, z)))
            g.append(row)
        for a, b in zip(g, g[1:]):
            for i in range(m): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1])).smooth = True
        cut(bm, -1, .012)
    put(_bm("cuff", cuff), M["white"])
    # the open corner: over a soft roll and flat on the quilt, its white side up
    roll = .03
    def flap(bm):
        grid(bm, [-.3 + .87 * i / 34 for i in range(35)], [-.5 + .96 * j / 38 for j in range(39)], None); cut(bm, 1)
        for q in range(1, 9):          # straight rows over the roll, or its edge gets teeth
            c = A + out * (.0125 * q); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(c.x, c.y, 0), plane_no=(out.x, out.y, 0))
        for v in bm.verts:
            p = Vector((v.co.x, v.co.y)); s = beyond(p.x, p.y); foot = p - out * s; t = (foot - A).dot(al) / L; r = roll * (1 + .3 * n(t * 4, 9)); a = min(math.pi, s / r); rest = max(0, s - math.pi * r)
            here = foot + out * (r * math.sin(a) - rest); z0 = lie(foot.x, min(foot.y, .37)) + .012 * max(0, 1 - t * 2)
            low = lie(here.x, min(here.y, .37)) + .02 + n(here.x * 5, here.y * 5, 11) * .012 + (.016 if here.y > .2 else 0) + .012 * max(0, math.sin((t * 2.2 + rest * 3) * 6)) ** 2
            f = min(1, rest / .12); up = z0 + r * (1 - math.cos(a)); v.co = Vector((here.x, here.y, up * (1 - f) + low * f if rest else up))
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.normal_update()
    put(_bm("flap", flap), M["white"])
    def dent(x, y): return .046 * math.exp(-((x - .03) / .115) ** 2 - ((y + .015) / .085) ** 2)
    def pil(bm):
        bmesh.ops.create_uvsphere(bm, u_segments=52, v_segments=30, radius=1)
        for v in bm.verts:
            sq = lambda c, e: math.copysign(abs(c) ** e, c)
            x, y, z = sq(v.co.x, .6) * .28, sq(v.co.y, .7) * .165, v.co.z * .072 * (1 - .3 * v.co.x ** 8)
            if z > 0: a = math.atan2(y + .015, (x - .03) * .75); z += -dent(x, y) + .005 * math.sin(a * 9 + n(x * 6, y * 6) * 3) * min(1, z / .04) * math.exp(-((math.hypot((x - .03) * .75, y + .015) - .1) / .05) ** 2)
            v.co = Vector((x * (1 + .03 * n(y * 9, z * 9, 2)), y * (1 + .05 * n(x * 6, 1, 7)), z + n(x * 7, y * 7, 5) * .006))
        for q in bm.faces: q.smooth = True
    put(_bm("pillow", pil), M["cream"], (.01, .69, .2), (0, 0, 5))

def futon():
    cx, cz = -1.3, -.4
    with at(cx, -cz, 0, rz=-3):
        # local +Y is towards the window (head end)
        lb("cream", 0, 0, .06, .98, 1.86, .11, bevel=.045, wobble=.008, cuts=8)
        with instead(): bed_before()
        with own_dice(14): bed()
    # water cup on a small tray by the pillow
    soft("dark", *T(-.6, .012, -1.42), .27, .2, .018, r=.006); alarm(-.62, -1.12)
    with at(-.665, 1.42, .021): G.turn("teal", [(0, 0), (.027, 0), (.036, .08), (.032, .08), (.026, .012), (0, .01)], 0, 0, 0, .004, 24)
    with at(-.555, 1.43, .021): G.turn("navy", [(0, 0), (.038, 0), (.055, .035), (.05, .065), (.02, .09), (.016, .115), (.022, .124), (0, .124)], 0, 0, 0, .008, 28, n=3); G.band("cream", .0555, .038, .0553, .043, 0, 0, 0, 28)

def alarm(x, z):
    """Twin-bell alarm clock, stopped at two."""
    with at(x, -z, .012, rz=-152):
        for s in (-1, 1): tube("al", [(s * .022, 0, .02), (s * .036, .0, 0)], .0045, M["brass"], res=8); G.turn("brass", [(.024, 0), (.02, .014), (0, .02)], s * .028, 0, .108, .005, 18, (0, s * 28, 0)); tube("ap", [(s * .012, 0, .1), (s * .028, 0, .112)], .003, M["brass"], res=6)
        G.turn("enamel", [(.045, -.02), (.05, -.017), (.05, .017), (.045, .02), (0, .02)], 0, 0, .06, .004, 32, (90, 0, 0)); G.oval("paper", 0, .06, .042, .042, -.0212, 26)
        for i in range(12): a = i * math.pi / 6; G.oval("ink", .034 * math.sin(a), .06 + .034 * math.cos(a), .0022, .0022, -.0216, 6)
        tube("h1", [(0, -.0222, .06), (.0135, -.0222, .0678)], .0016, M["ink"], res=4); tube("h2", [(0, -.0222, .06), (0, -.0222, .088)], .0012, M["ink"], res=4); tube("hd", [(-.02, 0, .125), (0, 0, .138), (.02, 0, .125)], .003, M["brass"], res=6)

def books():
    def stack(x, z, n, y=0):
        for i in range(n):
            w, d, h = R(.17, .25), R(.22, .3), R(.028, .05); a = R(-22, 22); m = random.choice(("navy", "verm", "teal", "plum", "jade", "gold", "wood"))
            with at(x + R(-.008, .008), -z, y, rz=a + (180 if i % 3 == 1 else 0)):
                for zz in (.002, h - .002): soft(m, 0, 0, zz, w, d, .004, r=.0015, seg=1)
                soft(m, -w / 2 + .003, 0, h / 2, .007, d, h, r=.003); lb("paper", .003, 0, h / 2, w - .014, d - .012, h - .008, bevel=0, wobble=0)
                for q in (-.3, .28): lb("gold", -w / 2 - .0008, d * q, h / 2, .001, .008, h * .8, bevel=0, wobble=0)
            y += h
        return y
    stack(1.88, -1.48, 7); stack(1.93, -1.13, 3); stack(-1.98, -1.55, 5)
    # a round paper fan left on the floor
    with at(1.2, -1.02, .012, rz=34):
        cyl("cream", 0, 0, 0, .13, .006, 26); cyl("teal", .02, .03, .006, .05, .002, 16)
        lb("pale", 0, -.19, .004, .018, .16, .008)

def mirror_wall():
    x, z = 2.15, .2
    with unit(x, z, "-x"):
        for s in (-1, 1): lb("wood", s * .29, 0, 1.05, .08, .06, 1.46, bevel=.022, cuts=3, wobble=.005)
        for zz in (.36, 1.74): lb("wood", 0, 0, zz, .66, .065, .09, bevel=.022, cuts=3, wobble=.005)
        lb("dark", 0, .03, 1.05, .54, .012, 1.34, bevel=0)
        for s in (-1, 1): disc("copper", s * .29, -.036, 1.74, .022, .01)
        for zz in (.62, 1.05, 1.48):
            for s in (-1, 1): soft("dark", s * .29, -.031, zz, .05, .006, .012, r=.002)
        lathe("cr", [(.06, 0), (.035, .05), (0, .07)], M["wood"], (0, 0, 1.77), seg=12)
        disc("gold", 0, -.035, 1.79, .024, .008)
    # coat hook, left empty for the scarf
    with unit(2.18, 1.0, "-x"):
        soft("wood", 0, 0, 1.55, .36, .032, .095, r=.012, cuts=1); soft("pale", 0, -.018, 1.55, .31, .006, .05, r=.003)
        for s in (-1, 1):
            G.turn("brass", [(.017, 0), (.017, .004), (0, .007)], s * .09, -.02, 1.55, .002, 18, (90, 0, 0)); tube("hk", [(s * .09, -.022, 1.552), (s * .09, -.07, 1.54), (s * .09, -.105, 1.545), (s * .09, -.115, 1.585)], .008, M["brass"], res=12, resample=8)
            lathe("hkk", [(0, -.013), (.009, -.009), (.013, 0), (.009, .009), (0, .013)], M["brass"], (s * .09, -.115, 1.592), seg=16)
            for q in (-1, 1): G.turn("iron", [(.005, 0), (0, .002)], s * .155 if q > 0 else s * .155, -.0215, 1.55 + q * .014, 0, 8, (90, 0, 0))

def shelf():
    x, z = -2.04, 1.2
    with unit(x, z, "+x"):
        for zz in (.78, 1.18):
            soft("pale", 0, 0, zz, .76, .26, .028, r=.009, cuts=3, wobble=.003)
            for s in (-1, 1): soft("dark", s * .3, .115, zz - .085, .024, .024, .15, r=.005); tube("br", [(s * .3, -.1, zz - .02), (s * .3, .02, zz - .09), (s * .3, .11, zz - .15)], .01, M["dark"], res=8)
        for i in range(7):       # books with bands on their spines
            h = R(.165, .225); m = ("verm", "teal", "gold", "navy", "jade", "plum", "coral")[i]; w = R(.028, .042); X = -.325 + i * .043; ry = 9 if i == 6 else 0
            with at(X, -.01 + R(-.01, .01), .794, ry=ry): soft(m, 0, 0, h / 2, w, .155, h, r=.004); lb("paper", 0, .004, h / 2 + .001, w - .009, .149, h, bevel=0, wobble=0); lb("gold", 0, -.0782, h * .78, w * .94, .001, .005, bevel=0, wobble=0); lb("cream", 0, -.0782, h * .5, w * .55, .001, h * .28, bevel=0, wobble=0)
        with at(.09, 0, .794): G.turn("copper", [(0, 0), (.045, 0), (.072, .045), (.055, .09), (.02, .12), (.018, .14), (.028, .152), (.022, .152), (0, .13)], 0, 0, 0, .012, 32, n=4); G.band("cream", .0725, .044, .072, .05, 0, 0, 0, 32)
        with at(.27, .02, .794, rz=-8):       # a photograph of the shop, years ago
            soft("wood", 0, 0, .085, .15, .016, .17, r=.005, rot=(-8, 0, 0))
            with at(0, -.0095, .085, rx=-8): lb("cream", 0, 0, 0, .12, .002, .14, bevel=0, wobble=0); lb("grout" if "grout" in M else "stone", 0, -.0013, .012, .1, .001, .085, bevel=0, wobble=0); lb("dark", 0, -.002, -.004, .06, .001, .045, bevel=0, wobble=0); lb("gold", -.012, -.0026, -.008, .012, .001, .014, bevel=0, wobble=0); lb("gold", .014, -.0026, -.008, .012, .001, .014, bevel=0, wobble=0); [G.oval("paper", q, -.026, .004, .005, -.0032, 8) for q in (-.028, -.036, .034)]
        # round wishing doll: one eye painted in, the other still open
        with at(-.2, .0, 1.194):
            G.turn("enamel", [(0, 0), (.05, 0), (.08, .035), (.085, .085), (.068, .14), (.035, .165), (0, .17)], 0, 0, 0, .02, 36, n=5)
            prof = [(0, 0), (.05, 0), (.08, .035), (.085, .085), (.068, .14), (.035, .165), (0, .17)]
            def skin(x, z, off):       # the face is painted on the round body: every point lies `off` before it
                k = next(k for k in range(1, len(prof) - 1) if z <= prof[k + 1][1]); (r0, z0), (r1, z1) = prof[k], prof[k + 1]; r = r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0); return (x, -math.sqrt(max(0, r * r - x * x)) - off, z)
            def on(mat, x, z, rx, rz, off, n=24, rings=5):
                def f(bm):
                    c = bm.verts.new(skin(x, z, off)); R_ = [[bm.verts.new(skin(x + rx * q / rings * math.cos(2 * math.pi * k / n), z + rz * q / rings * math.sin(2 * math.pi * k / n), off)) for k in range(n)] for q in range(1, rings + 1)]
                    for k in range(n):
                        l = (k + 1) % n; bm.faces.new((c, R_[0][k], R_[0][l]))
                        for a, b in zip(R_, R_[1:]): bm.faces.new((a[k], b[k], b[l], a[l]))
                put(_bm("of", f), G.m_(mat))
            on("cream", 0, .1, .047, .038, .0012)
            for q in (-1, 1): on("white", q * .017, .105, .0115, .0115, .0024, 14, 2); tube("bw", [skin(q * .032, .124, .002), skin(q * .018, .129, .003), skin(q * .006, .122, .003)], .0035, M["ink"], res=6, radii=[.5, 1.2, .8])
            on("ink", -.017, .105, .006, .006, .0034, 12, 1); tube("mt", [skin(-.012, .078, .0018), skin(0, .074, .0018), skin(.012, .078, .0018)], .0022, M["ink"], res=4); [tube("gl", [skin(q * .055, .055, .001), skin(q * .038, .043, .001), skin(q * .02, .035, .001)], .0035, M["gold"], res=6) for q in (-1, 1)]
        with at(.03, 0, 1.194): G.turn("jade", [(0, 0), (.055, 0), (.055, .09), (.057, .092), (.057, .118), (.05, .124), (0, .124)], 0, 0, 0, .004, 30); G.band("cream", .0556, .025, .0556, .07, 0, 0, 0, 30); G.word("茶", .036, "verm", 0, -.0562, .048, "YujiBoku-Regular.ttf")
        with at(.24, 0, 1.194):
            G.turn("navy", [(0, 0), (.035, 0), (.05, .035), (.03, .085), (.022, .1), (.028, .11), (.022, .11), (0, .09)], 0, 0, 0, .01, 28, n=4)
            for k in range(7): a = k * .9; tube("dry", [(0, 0, .09), (.03 * math.cos(a), .03 * math.sin(a), .2), (.075 * math.cos(a), .06 * math.sin(a), .29 + .03 * (k % 3))], .0022, M["pale"], res=4); lathe("fl", [(0, -.012), (.011, -.002), (.008, .01), (0, .012)], M[("coral", "gold", "cream")[k % 3]], (.075 * math.cos(a), .06 * math.sin(a), .295 + .03 * (k % 3)), seg=8, wobble=.001)
    with unit(-1.98, 1.22, "+x"):       # chest of drawers under it
        soft("wood", 0, 0, .275, .8, .38, .47, r=.01, cuts=1, wobble=0); soft("pale", 0, -.004, .518, .84, .41, .026, r=.008, cuts=2); soft("dark", 0, .01, .025, .76, .34, .05, r=.006)
        for zz in (.155, .385):
            lb("ink", 0, -.1914, zz, .735, .002, .205, bevel=0, wobble=0); soft("pale", 0, -.196, zz, .72, .014, .19, r=.005, cuts=1)
            for s in (-1, 1):
                for q in (-1, 1): G.turn("iron", [(.011, 0), (.011, .003), (0, .006)], s * .18 + q * .04, -.203, zz + .012, .001, 12, (90, 0, 0))
                tube("pl", [(s * .18 - .04, -.21, zz + .012), (s * .18 - .034, -.222, zz - .016), (s * .18 + .034, -.222, zz - .016), (s * .18 + .04, -.21, zz + .012)], .0045, M["iron"], res=8)
        for i, m in enumerate(("cream", "teal")): soft(m, .2, .0, .552 + i * .042, .3, .26, .042, r=.019, wobble=.004, cuts=3)

def haori():
    """A clerk's jacket on a pole, on the long wall over the bed: sleeves out, moon crest."""
    with unit(-2.185, -.55, "+x"):
        tube("po", [(-.66, -.07, 1.62), (.66, -.07, 1.62)], .013, M["dark"], res=10); [tube("pk", [(s * .52, .0, 1.65), (s * .52, -.05, 1.6), (s * .52, -.085, 1.605), (s * .52, -.09, 1.635)], .007, M["iron"], res=8) for s in (-1, 1)]
        def sheet(name, m, fn, nx, nz_, thick=.007):
            """Cloth from fn(u, v) -> (x, y, z), u across, v down."""
            def f(bm):
                g = [[bm.verts.new(fn(i / nx, j / nz_)) for i in range(nx + 1)] for j in range(nz_ + 1)]
                for j in range(nz_):
                    for i in range(nx): bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1])).smooth = True
                bm.loops.layers.uv.new("UVMap"); bm.normal_update()
                if sum(q.normal.y for q in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
            o = put(_bm(name, f), M[m]); q = o.modifiers.new("s", "SOLIDIFY"); q.thickness = thick; q.offset = -1; return o
        def over(v): return -.026 * (1 - min(1, v * 14)) ** 2              # laid over the pole
        def fold(x, v, k, a): return a * v ** .8 * (math.sin(x * k + .7 * math.sin(v * 3 + x * 9)) + .45 * math.sin(x * k * 2.3 + 1.7 + v * 2))
        top = 1.643
        def back(u, v): x = (u - .5) * .5; return (x, -.046, top - .03 - v * .73)
        sheet("hb", "plum", back, 6, 6)
        for s in (-1, 1):
            def front_(u, v, s=s):         # u 0 at the open edge, 1 at the side seam; the open edge swings aside at the hem
                x = s * (.05 + .035 * v ** 1.5 + u * (.265 + .035 * v)); return (x, -.082 + over(v) * -1 - .010 * math.sin(math.pi * u) - fold(x + s * .3, v, 34, .013), top - v * .775 - .012 * math.sin(math.pi * u) * v)
            sheet("hf", "navy", front_, 22, 16)
            def hem(u, v, s=s): p = front_(u, .955 + v * .012); return (p[0], p[1] - .0055, p[2])
            sheet("hm", "cream", hem, 22, 1, .001)
            def sleeve(u, v, s=s):         # a wide bag: hangs from the pole, bellies out below, its lower corners round
                x = s * (.318 + u * .315); rnd = .045 * (max(0, abs(u - .5) * 2 - .72) / .28) ** 2 * v; return (x * (1 - .012 * v), -.074 - over(v) - .02 * math.sin(math.pi * u) * v - fold(x, v, 27, .010) - .010 * math.sin(math.pi * v), top - .012 * u - v * .5 + rnd - .02 * v * u)
            sheet("hs", "navy", sleeve, 20, 14)
            def lining(u, v, s=s): p = sleeve(.985 + .03 * u, .2 + .78 * v); return (p[0], p[1] + .002, p[2])
            sheet("hl", "coral", lining, 1, 10, .012)
            def collar(u, v, s=s):         # one band from the neck down the open edge, folded over the cloth
                e = front_(0, .985 * v); return (e[0] + s * (.046 * u - .012), e[1] - .006 - .010 * math.sin(math.pi * u), e[2] + .012 * (1 - v))
            sheet("hc", "cream", collar, 4, 18, .006)
        sheet("hn", "cream", lambda u, v: ((u - .5) * .12, -.058 - .026 * math.sin(math.pi * u), top + .016 - v * .05), 8, 2, .006)      # the band behind the neck
        def crest(m, x, z, r, y): lathe("mo", [(0, 0), (r, 0), (r, .003), (0, .003)], M[m], (x, y, z), (90, 0, 0), seg=24, wobble=0)
        crest("gold", .205, 1.47, .04, -.112); crest("navy", .221, 1.479, .034, -.1145)
    # a string of paper cranes in the corner by the window
    for k in range(6):
        y = 1.72 - k * .1; m = ("verm", "gold", "teal", "coral", "cream", "jade")[k]
        with at(1.93, 1.5, y, rz=k * 47):
            for s in (-1, 1): put(_bm("cw", lambda bm: [bm.faces.new([bm.verts.new(v) for v in q]) for q in (((0, -.02, 0), (0, .02, 0), (s * .055, .004, .035)), ((s * .055, .004, .035), (0, .02, 0), (0, -.02, 0)))]), M[m])
            put(_bm("cb", lambda bm: [bm.faces.new([bm.verts.new(v) for v in q]) for q in (((-.007, 0, 0), (.007, 0, 0), (0, -.05, .03)), ((.007, 0, 0), (-.007, 0, 0), (0, .055, .034)), ((0, -.05, .03), (.007, 0, 0), (-.007, 0, 0)), ((0, .055, .034), (-.007, 0, 0), (.007, 0, 0)))]), M[m])
    tube("cs", [(1.93, 1.5, 1.86), (1.93, 1.5, 1.2)], .0015, M["ink"], res=4)

def hanging():
    # a small paper lantern, unlit, and dried flowers from the sloping beam
    with at(-.75, 1.1, 0):
        lantern(.11, .22, M["paper"], M["ink"], (0, 0, 1.78), "宿", M["ink"], ceil_y(-1.1) - 1.78 - .22 - .1)
    for k in range(8): tube("hb", [T(1.65, 2.05, -1.1), T(1.65 + R(-.07, .07), 1.75 + R(-.04, .08), -1.1 + R(-.06, .06))], .005, M["leaf2" if k % 2 else "coral"], radii=[.5, 2.6])
    tube("hs", [T(1.65, 2.05, -1.1), T(1.65, ceil_y(-1.1) - .08, -1.1)], .003, M["ink"])

# ====================================================================== live mirror
def live_mirror():
    me = bpy.data.meshes.new("m_mirror")
    w, h = .25, .65
    me.from_pydata([(-w, 0, -h), (w, 0, -h), (w, 0, h), (-w, 0, h)], [], [(0, 1, 2, 3)])   # faces local -Y (three +z)
    me.uv_layers.new(name="UVMap")
    for l, uv in zip(me.uv_layers[0].data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = uv
    m = bpy.data.materials.new("pv"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    d = nt.nodes.new("ShaderNodeBsdfGlossy"); d.inputs[0].default_value = col("9fb8bc"); d.inputs["Roughness"].default_value = .03
    nt.links.new(d.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0]); me.materials.append(m)
    o = bpy.data.objects.new("mirror", me); bpy.context.scene.collection.objects.link(o)
    o.location = T(2.15, 1.05, .2); o.rotation_euler = (0, 0, math.radians(-90)); o["live"] = True; o.hide_render = True

# ====================================================================== build
with group("room"):
    tatami(); walls(); door(); window_wall(); desk(); lamp_andon(); futon(); books(); mirror_wall(); shelf(); hanging(); haori()
live_mirror()
# the lit passage behind the open door, only for its light; never exported
for x, y, z, sx, sy, sz in ((0, 1.2, 3.4, 1.4, 2.6, .05), (-.58, 1.2, 2.7, .05, 2.6, 1.5), (.58, 1.2, 2.7, .05, 2.6, 1.5), (0, 2.4, 2.7, 1.4, .05, 1.5), (0, -.04, 2.7, 1.4, .05, 1.5)): B("plaster", x, y, z, sx, sy, sz, bevel=0).pop("bake", None)
light("passl", "POINT", T(0, 1.95, 2.65), 9, "ffae5c", .1)
# warm: the paper lamp carries the room, with a breath of light from the stair door
light("stair", "AREA", T(.1, 2.3, 1.2), 8, "ffbf80", .6)
light("soft", "AREA", T(-.7, 2.35, .3), 9, "ffb070", 1.6)
# cool: moon through the window only
light("moon", "AREA", T(.5, 1.45, -2.15), 30, "7da4e6", 1.5, "cool", (-90, 0, 0), .9)
light("moonbeam", "AREA", T(.9, 2.2, -2.6), 45, "9cbcf0", .5, "cool", (-60, 0, -12))

def stats():
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for o in bpy.data.objects:
        if o.type == "MESH": n += sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).to_mesh().polygons)
    print("INFO tris", n, flush=True)

VIEWS = {"door": ((.15, 1.5, 1.55), (-.1, .7, -1.2)), "desk": ((-1.5, 1.35, 1.2), (1.3, .7, -.7)), "back": ((1.2, 1.4, -1.1), (-1.0, .8, 1.0)), "table": ((.35, 1.3, -.3), (.5, .35, -1.2)), "shelf": ((-1.0, 1.3, .8), (-2.05, .95, 1.2)), "bed": ((-.2, 1.5, .9), (-1.6, .7, -.7)), "bed2": ((-.35, 1.35, -.1), (-1.35, .15, -.75)), "coat": ((-.6, 1.4, -.5), (-2.2, 1.35, -.55)), "draw": ((.8, 1.45, .7), (1.0, 1.4, 1.8)), "beam": ((-1.0, 1.55, 1.2), (1.2, 2.2, -1.2)), "right": ((-.6, 1.5, .5), (2.2, 1.2, .3))}
if "--preview" in sys.argv:
    stats()
    d = os.path.join(ROOT, "captures", "tmp", "w1-interior", "prev")
    for o in bpy.data.objects:
        if o.get("live"): o.hide_render = False
    only = [a[7:].split(",") for a in sys.argv if a.startswith("--only=")]
    for k, (c, t) in VIEWS.items():
        if only and k not in only[0]: continue
        preview(os.path.join(d, f"room_{k}.png"), T(*c), T(*t), 20, (1000, 562), 40)
else:
    stats()
    tight.start([T(x, y, z) for x in (-1.95, -1.0, 0, 1.0, 1.9) for z in (-1.5, -.6, .4, 1.5) for y in (.9, 1.55)] + [T(-1.3, .35, -1.0), T(-1.3, .5, .2), T(0, 1.5, 2.4), T(-.3, 1.5, 3.2), T(.3, 1.0, 3.2)])
    ob = bake("game_room", "room", 4096, 56, 3, margin=.0014); ob["bake"] = "room"; ob.data.name = "m_room"
    export("game_room")
