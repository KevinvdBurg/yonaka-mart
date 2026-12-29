"""The inside of Yonaka Mart. In SHOP coordinates.

Positions are written in three.js space (x, y up, z); T() turns them into Blender's.
Units built with unit() have local X = width, -Y = front, Z = up.
Flags: --quick, --prepare (kit), --preview (three eye-height renders, no bake).
"""
import sys, os; sys.path[:0] = [os.path.join(os.path.dirname(__file__), ".."), os.path.dirname(__file__)]
from build import *
from yonaka import box, lathe, tube, _bm
import build
reset(41); sky("teal", "indigo", .55, "night")
R = random.uniform; P = painted; V = Vector

M = {k: P(k, c, scale=s, stretch=st) for k, c, s, st in (
    ("wood", "wood", 4, (1, 1, .18)), ("dark", "woodDark", 4, (1, 1, .2)), ("pale", "woodLight", 4, (.25, 1, 1)),
    ("floorw", "b98455", 3, (1, .3, 1)), ("cream", "cream", 2.4, (1, 1, .4)), ("plaster", "plaster", 1.8, (1, 1, .5)),
    ("teal", "teal", 3, (1, 1, .4)), ("dteal", "2f6470", 3, (1, 1, .4)), ("jade", "jade", 3, (1, 1, .4)), ("gold", "gold", 4, (1, 1, .4)),
    ("verm", "vermilion", 4, (1, 1, .4)), ("coral", "coral", 4, (1, 1, .4)), ("white", "white", 3, (1, 1, .4)), ("copper", "copper", 4, (1, 1, .4)),
    ("navy", "3a4d78", 4, (1, 1, .3)), ("iron", "iron", 5, (1, 1, .4)), ("moss", "moss", 4, (1, 1, .4)), ("plum", "7a5070", 4, (1, 1, .4)),
    ("paper", "paper", 5, (1, 1, 1)), ("ta", "c9ad86", 2.5, (1, 1, 1)), ("tb", "6f8f84", 2.5, (1, 1, 1)), ("grout", "6b5548", 3, (1, 1, 1)),
    ("faded", "e6d3ab", 2, (1, 1, 1)), ("rope", "d8bd7c", 9, (1, 1, .4)), ("brown", "8a5a34", 4, (1, 1, .4)), ("fried", "b97a35", 14, (1, 1, 1)), ("rice", "f3eee0", 18, (1, 1, 1)), ("nori", "nori", 8, (1, 1, 1)))}
M["ink"] = P("ink", "ink", wear=0, grime=0)
M["leaf0"] = P("leaf0", "35665a", dark="leafDark", scale=5, wear=0); M["leaf1"] = P("leaf1", "leaf", scale=6, wear=0); M["leaf2"] = P("leaf2", "7f9a52", light="gold", scale=6, wear=0)
prod = [P(f"pr{i}", c, scale=7, wear=.25, grime=.3) for i, c in enumerate("c8553f e3b85c 5f9c86 4d8488 efe0c0 d98a70 57748a b08a5c 7a5a74 f3ead6 7b8f56 3d5078".split())]

import tight, brush; from potplant import instead, own_dice, potted; import potplant; potplant.init()
import interior_kit as K
K.MATS.update(M); K.MATS.update({c: M[c] for c in M}); from interior_kit import soft, prism, cull
import shop_goods as G
G.setup(); M = K.MATS
paper = glow("paper", "ffcf85", 1.15, edge="d4702a", ring=True)
redp = glow("redp", "ff7a45", 1.0, edge="9e241a", ring=True)
shade = glow("shade", "ffd9a0", 1.0, edge="e59a50")
heat = glow("heat", "ffb45c", 1.3, edge="d9682e")
cold = glow("cold", "cfe8da", .72, edge="6fa49a")
coldw = glow("coldw", "e2f3e4", 1.1)

def T(x, y, z): return (x, -z, y)

def text(name, body, font, size, mat=None, loc=(0, 0, 0), rot=(90, 0, 0), depth=0, vertical=False):
    """Flat lettering facing the reader: far fewer triangles than the kit's extruded text."""
    cu = bpy.data.curves.new(name, "FONT"); cu.font = bpy.data.fonts.load(os.path.join(build.Y.FONTS, font), check_existing=True)
    cu.body = "\n".join(body) if vertical else body
    cu.size = size; cu.align_x = cu.align_y = "CENTER"; cu.space_line = .95; cu.resolution_u = 2
    tmp = bpy.data.objects.new(name + "_c", cu); bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    return put(bpy.data.objects.new(name, me), mat, loc, rot)

def B(mat, x, y, z, sx, sy, sz, rot=(0, 0, 0), **kw):
    """Box by three.js centre and size (sx wide, sy tall, sz deep)."""
    m = M[mat] if isinstance(mat, str) else mat
    return box(kw.pop("n", "b"), (sx, sz, sy), m, T(x, y, z), rot, **kw)

FACE = {"+z": 0, "-z": 180, "+x": 90, "-x": -90}
def unit(x, z, face="+z", y=0): return at(x, -z, y, rz=FACE[face])

def lb(mat, x, y, z, sx, sy, sz, rot=(0, 0, 0), **kw):
    """Box in a unit's local Blender frame (x right, y back, z up)."""
    return box(kw.pop("n", "b"), (sx, sy, sz), M[mat] if isinstance(mat, str) else mat, (x, y, z), rot, **kw)

def cyl(mat, x, y, z, r, h, seg=12, rot=(0, 0, 0), top=None):
    r2 = r if top is None else top
    return lathe("cy", [(0, 0), (r, 0), (r2, h), (0, h)], M[mat] if isinstance(mat, str) else mat, (x, y, z), rot, seg=seg, smooth=False, wobble=0)

def disc(mat, x, y, z, r, t=.008, seg=16):
    """Flat round thing facing local -Y."""
    return cyl(mat, x, y, z, r, t, seg, (90, 0, 0))

def card(*a, k=1.35, **kw):
    """A lettered card; k = how much room it gets on the baked picture, so that its letters stay letters."""
    old = set(bpy.data.objects); _card(*a, **kw)
    for o in set(bpy.data.objects) - old: tight.dens(o, k)

def _card(x, z, w, h, bg, lines, y=0, tilt=None, vertical=False, font="YuseiMagic-Regular.ttf", pin=True):
    """Hand-lettered card on a wall, facing local -Y. lines = [(text, size, colour, dz)]."""
    a = R(-3, 3) if tilt is None else tilt
    with at(x, y, z, ry=a):
        lb(bg, 0, 0, 0, w, .012, h, bevel=0, wobble=.0015, cuts=2)
        for t, s, c, dz in lines:
            if vertical: text("ct", list(t), font, s, M[c], (dz, -.0105, 0), vertical=True, depth=.002)
            else: text("ct", t, font, s, M[c], (0, -.0105, dz), depth=.002)
        if pin: disc("verm" if bg != "verm" else "gold", 0, -.008, h / 2 - .025, .012, .008, 8)

def onigiri(x, y, z, s=.055, band="nori"):
    lathe("on", [(0, -.026), (s * .8, -.028), (s, -.014), (s, .014), (s * .8, .028), (0, .026)], M["rice"], (x, y, z + s * .5), (90, -90, 0), seg=3, smooth=False)
    lb(band, x, y - .002, z + s * .3, s * .72, .064, s * .55, bevel=.004, wobble=.002)

def pot_plant(x, y, z, r, mat="copper", leaves=200, dice=None):
    lathe("pt", [(0, 0), (r * .65, 0), (r * .92, r * 1.1), (r * 1.05, r * 1.15), (r * .9, r * 1.25), (0, r * 1.15)], M[mat], (x, y, z), seg=14)
    with instead(): foliage(r * 1.3, (M["leaf0"], M["leaf1"], M["leaf2"]), leaves, r * .42, (x, y, z + r * 2.1))
    with own_dice(dice or int(abs(x) * 100)): lathe("soil", [(r * .88, 0), (0, r * .04)], M["dark"], (x, y, z + r * 1.17), seg=12, cap=False); potted((x, y, z + r * 1.15), r)

def beam_charm():
    """Things hung up out of the way: dried persimmons, herbs, little paper charms."""
    for x, z, n in ((-1.45, 2.95, 4), (1.4, 2.95, 4), (-3.9, 1.2, 3)):
        for k in range(n):
            xx = x + k * .11; L = .22 + (k % 2) * .1
            tube("st", [T(xx, 2.74, z), T(xx, 2.74 - L - .16, z)], .003, M["grout"])
            for j in range(3):
                lathe("kaki", [(0, -.035), (.028, -.022), (.036, 0), (.024, .022), (0, .026)], M["coral" if (k + j) % 3 else "verm"], T(xx, 2.74 - L - j * .075, z), seg=9)
    for x, z in ((3.7, 1.2), (-3.5, 2.95), (3.9, -.55)):
        for k in range(9): tube("hb", [T(x, 2.74, z), T(x + R(-.09, .09), 2.42 + R(-.04, .08), z + R(-.07, .07))], .006, M["leaf2" if k % 2 else "moss"], radii=[.5, 2.4])
        lathe("tie", [(.02, 0), (.022, .03)], M["verm"], T(x, 2.67, z), seg=8)

# ====================================================================== room
def tiles():
    """Worn checker floor: one mesh per colour, each tile a low chamfered slab."""
    s = .46; nx, nz = 20, 16
    sets = {"ta": [], "tb": []}
    for i in range(nx):
        for j in range(nz):
            x = -4.6 + (i + .5) * s; y = -3.6 + (j + .5) * s
            sets["ta" if (i + j) % 2 else "tb"].append((x, y))
    for k, cells in sets.items():
        def f(bm):
            for x, y in cells:
                h = R(-.002, .0025); a = s / 2 - .004; b = a - .012; j = lambda: R(-.003, .003)
                lo = [bm.verts.new((x + u * a + j(), y + v * a + j(), -.012)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                hi = [bm.verts.new((x + u * b, y + v * b, h)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                bm.faces.new(hi)
                for q in range(4): bm.faces.new((lo[q], lo[(q + 1) % 4], hi[(q + 1) % 4], hi[q]))
        put(_bm("tiles", f), M[k])

def mat_foot(x, z, w, d=None):
    """A clean spot on the floor, a finger smaller than the foot of the thing that will stand there (places.ts, wareSpots): it waits, and is gone under the thing. Round without d."""
    if d: soft("faded", *T(x, .005, z), w, d, .008, r=.003, wobble=.001)
    else: lathe("slot", [(0, 0), (w, 0), (w - .006, .006), (0, .007)], M["faded"], T(x, .002, z), seg=32, wobble=.001)

def room():
    B("grout", 0, -.06, .1, 9.4, .08, 7.0, bevel=0, wobble=0)
    tiles()
    # walls: plaster above a plank wainscot
    B("plaster", -4.66, 1.47, .07, .12, 2.96, 7.06, cuts=3, bevel=0)
    B("plaster", 4.66, 1.47, .07, .12, 2.96, 7.06, cuts=3, bevel=0)
    for x0, x1, y0, y1 in ((-4.6, 3.5355, 0, 2.95), (4.4645, 4.6, 0, 2.95), (3.5355, 4.4645, 2.135, 2.95)): B("plaster", (x0 + x1) / 2, (y0 + y1) / 2, -3.46, x1 - x0, y1 - y0, .12, cuts=3, bevel=0, wobble=.002)
    for face, x0, z0, L in (("+z", -4.6, -3.385, 9.2), ("+x", -4.585, 3.6, 7.0), ("-x", 4.585, -3.4, 7.0)):
        with unit(x0, z0, face):
            n = int(L / .2)
            for i in range(n):
                cx = (i + .5) * L / n
                if face == "+z" and (cx < 1.25 or cx > 8.05): continue   # leave the two back doors
                lb("wood" if i % 3 else "dark", cx, 0, .46, L / n - .008, .025, .9 + R(-.006, .006), bevel=.006)
            if face != "+z": lb("pale", L / 2, -.015, .94, L, .06, .05, cuts=3, wobble=.006)
            lb("dark", L / 2, -.012, 2.3, L, .04, .07, cuts=3, wobble=.006)
    B("pale", .25, .94, -3.37, 6.3, .05, .06, cuts=3)
    for x, z in ((-4.55, -3.35), (4.55, -3.35), (-4.55, 3.55), (4.55, 3.55), (-2.75, -3.37), (3.35, -3.37)):
        B("dark", x, 1.45, z, .14, 2.9, .14, bevel=.02, cuts=2, wobble=.01)
    for z in (-1.4, 1.1):
        for x in (-4.57, 4.57): B("dark", x, 1.45, z, .08, 2.9, .12, bevel=.015, cuts=2, wobble=.008)
    # plank ceiling and beams
    for i in range(23):
        z = -3.4 + (i + .5) * (7.0 / 23)
        B("wood" if i % 2 else "dark", R(-.01, .01), 2.95, z, 9.2, .06, 7.0 / 23 - .012, bevel=.008, cuts=3, wobble=.006)
    for z in (-2.3, -.55, 1.2, 2.95): B("dark", 0, 2.82, z, 9.2, .18, .16, bevel=.025, cuts=8, wobble=.012)
    for x in (-3.0, 3.0): B("dark", x, 2.87, .1, .12, .1, 7.0, bevel=.015, cuts=6, wobble=.008)

    front_wall()
    back_doors()
    wall_dressing()
    beam_charm()
    mat_foot(-4.12, 3.05, .096); mat_foot(4.22, 2.62, .106); mat_foot(-4.1, -2.13, .30, .55); mat_foot(4.28, -2.0, .30, .72)   # four free floor slots

def turn_catch(x, y):
    """Little brass window lock."""
    soft("brass", *T(x, y, 3.54), .05, .012, .016, r=.004); tube("lk", [T(x, y + .004, 3.535), T(x + .026, y + .02, 3.532)], .005, M["brass"], res=6)

def front_wall():
    zc = 3.5625; t = .075          # inside skin only: it ends at z 3.6, where the storefront shell begins
    # openings: left window x -3.7..-1.45, door -.85..+.85, right window 1.55..4.05
    for x0, x1 in ((-4.6, -3.7), (-1.45, -.85), (.85, 1.55), (4.05, 4.6)):
        B("plaster", (x0 + x1) / 2, 1.47, zc, x1 - x0, 2.96, t, cuts=2, bevel=0)
    for x0, x1, sill in ((-3.7, -1.45, .92), (1.55, 4.05, .86)):
        c, w = (x0 + x1) / 2, x1 - x0; top = 2.32
        B("plaster", c, sill / 2, zc, w, sill, t, bevel=0, cuts=2); B("plaster", c, (top + 2.96) / 2, zc, w, 2.96 - top, t, bevel=0, cuts=2)
        for i in range(int(w / .2)):
            u = w / int(w / .2); B("wood" if i % 3 else "dark", x0 + (i + .5) * u, sill / 2 - .02, 3.515, u - .008, sill - .06, .025, bevel=.006)
        soft("pale", *T(c, sill - .012, 3.49), w + .18, .22, .05, r=.014, cuts=2, wobble=.003)
        B("dark", c, top + .03, 3.53, w + .2, .09, .08, cuts=3, wobble=.008)
        for s in (x0 - .02, x1 + .02): B("dark", s, (sill + top) / 2, 3.545, .09, top - sill, .11, cuts=1)
        for i in (1, 2): soft("wood", *T(x0 + i * w / 3, (sill + top) / 2, 3.572), .042, .05, top - sill, r=.006)
        for x, ww in ((x0 + .035, .05), (x1 - .035, .05)): soft("wood", *T(x, (sill + top) / 2, 3.572), ww, .05, top - sill, r=.006)
        for y in (sill + .03, top - .03): soft("wood", *T(c, y, 3.572), w, .05, .05, r=.006)
        for k in (.8, 2.2): turn_catch(x0 + k * w / 3, sill + .062)
        soft("wood", *T(c, top - .36, 3.572), w, .044, .036, r=.005)
    # curtain rods, short curtains and things on the sills
    for x0, x1, m in ((-3.7, -1.45, "navy"), (1.55, 4.05, "dteal")):
        # the rod stands off the wall on two brackets that end inside it; the cloth hangs below the rod from small loops, clear of rod, wall and the window's head board
        tube("cr", [T(x0 - .1, 2.44, 3.44), T(x1 + .1, 2.44, 3.44)], .016, M["pale"])
        for x in (x0 - .08, x1 + .08):
            tube("crb", [T(x, 2.44, 3.44), T(x, 2.44, 3.545)], .011, M["iron"], res=8)
            lathe("crp", [(0, 0), (.028, 0), (.022, .008), (0, .01)], M["iron"], T(x, 2.44, 3.526), (90, 0, 0), seg=12, wobble=0)
            lathe("crk", [(0, -.022), (.02, -.012), (.022, .004), (0, .022)], M["pale"], T(x + (-.035 if x < x0 else .035), 2.44, 3.44), (0, 90, 0), seg=12, wobble=0)
        n = 5; w = (x1 - x0) / n
        for i in range(n):
            cx = x0 + (i + .5) * w
            B(m, cx, 2.2535, 3.44, w - .025, .285, .012, rot=(R(-3, 3), 0, 0), bevel=0, wobble=.006, cuts=4)
            for k in (-.3, .3): tube("crl", [T(cx + k * w, y, z) for y, z in ((2.388, 3.434), (2.438, 3.418), (2.462, 3.44), (2.438, 3.462), (2.388, 3.446))], .004, M[m], res=4, resample=4)
            with unit(cx, 3.42, "-z"): disc("cream" if i % 2 else "gold", 0, 0, 2.26, .055, .004, 14)
    pot_plant(-3.45, -3.52, .95, .07, "cream", 130); pot_plant(-1.75, -3.52, .95, .055, "verm", 90)
    with unit(1.85, 3.5, "-z", .89):
        for i, (k, m, n) in enumerate((("ramune", "teal", ""), ("tall", "jade", "清酒"), ("milk", "verm", ""))):
            with at(i * .1, 0, .005, rz=(-9, 12, 4)[i]): G.bottle(k, m, "gold", n)
    # door frame, transom, track
    B("plaster", 0, 2.75, zc, 1.7, .42, t, bevel=0)
    for s in (-1, 1): B("dark", s * .905, 1.27, 3.53, .11, 2.54, .14, bevel=.018, cuts=2, wobble=.006)
    B("dark", 0, 2.24, 3.53, 1.86, .12, .14, bevel=.018, cuts=3); B("dark", 0, 2.56, 3.53, 1.86, .08, .14, cuts=3)
    for x in (-.425, 0, .425): B("wood", x, 2.4, 3.572, .04, .24, .045)
    soft("pale", *T(0, .004, 3.525), 1.72, .15, .022, r=.006, cuts=2)          # worn threshold with the two running rails
    for z in (3.545, 3.583): soft("tinM", *T(0, .018, z), 1.7, .009, .01, r=.003)
    B("verm", 0, .012, 3.16, 1.3, .016, .5, wobble=.003, cuts=3); B("cream", 0, .029, 3.16, 1.14, .008, .36, bevel=0, wobble=.0015, cuts=3)      # the sheet lies 4 mm clear of the mat, or the two flicker
    with unit(0, 3.135, "-z", 0):
        text("wm", "いらっしゃいませ", "ZenMaruGothic-Bold.ttf", .1, M["verm"], (0, 0, .0365), (0, 0, 0), depth=.002)
    # signs on the piers beside the door
    with unit(-1.2, 3.52, "-z"):
        card(0, 1.6, .3, .7, "paper", [("火の用心", .12, "verm", 0)], vertical=True)
    with unit(1.22, 3.52, "-z"):
        card(0, 1.65, .36, .5, "cream", [("傘を", .1, "dteal", .11), ("どうぞ", .1, "dteal", -.02), ("ご自由に", .06, "verm", -.16)])
    # clock above the door
    with unit(0, 3.55, "-z"):
        disc("dark", 0, 0, 2.74, .17, .04, 28); disc("paper", 0, -.04, 2.74, .14, .008, 28)
        for i in range(12): a = i * math.pi / 6; disc("ink", math.sin(a) * .11, -.05, 2.74 + math.cos(a) * .11, .008, .003, 6)
        tube("h1", [(0, -.058, 2.74), (-.01, -.058, 2.82)], .007, M["ink"]); tube("h2", [(0, -.058, 2.74), (.09, -.058, 2.71)], .005, M["ink"])
    # December: a small twist of new straw for the turn of the year, with two folded papers and a bitter orange, where the wind bell hangs in summer
    tube("chs", [T(.6, 2.2, 3.47), T(.6, 2.115, 3.47)], .003, M["rope"])
    for k in (0, 1):
        rp = tube("rp", [T(.6 + (.052 + .008 * math.cos(9 * q + k * math.pi)) * math.sin(q), 2.055 + (.052 + .008 * math.cos(9 * q + k * math.pi)) * math.cos(q), 3.47 + .009 * math.sin(9 * q + k * math.pi)) for q in (j * 2 * math.pi / 40 for j in range(41))], .0105, M["rope"], res=6); tight.dens(rp, 2.5)
    for k in range(5): tight.dens(tube("rt", [T(.6, 2.005, 3.47), T(.6 + (k - 2) * .011, 1.96, 3.468), T(.6 + (k - 2) * .02, 1.905 + .006 * abs(k - 2), 3.468)], .0045, M["rope"], res=5, radii=[1.3, 1, .4]), 2)
    for s in (-1, 1):
        for j in range(3): tight.dens(B("paper", .6 + s * (.032 + .012 * (j % 2)), 1.985 - j * .03, 3.452 + .002 * j, .024, .034, .0025, rot=(0, s * (12 if j % 2 else -14), 0), bevel=0, wobble=0), 2)
    lathe("dd", [(0, -.021), (.014, -.017), (.022, 0), (.016, .016), (0, .019)], M["gold"], T(.6, 2.012, 3.45), seg=16); lathe("dl", [(0, .017), (.006, .019), (0, .026)], M["jade"], T(.6, 2.012, 3.45), seg=8)

def back_doors():
    # stockroom: plank door
    with unit(-3.9, -3.36, "+z"):
        for i in range(5): lb("dteal", -.36 + i * .18, 0, 1.03, .172, .03, 2.04, bevel=.008)
        for z in (.35, 1.75): lb("teal", 0, -.025, z, .9, .025, .11)
        for s in (-1, 1): lb("dark", s * .52, -.02, 1.08, .11, .08, 2.18, bevel=.018, cuts=2)
        lb("dark", 0, -.02, 2.19, 1.16, .09, .11, bevel=.018, cuts=2)
        lathe("kn", [(0, 0), (.035, .01), (.04, .035), (0, .055)], M["copper"], (.32, -.025, 1.03), (90, 0, 0), seg=12)
        card(0, 1.45, .52, .2, "paper", [("倉庫", .11, "ink", 0)], y=-.045)
    # stairs: a real opening x 3.5355..4.4645, y 0..2.135; the stairwell itself is game_stairs.glb
    with unit(4.0, -3.4, "+z"):
        for s in (-1, 1): lb("dark", s * .505, .011, 1.1, .1, .222, 2.22, bevel=.018, cuts=2)      # 1 cm proud of the plaster and right through it: on one plane the two flickered black
        lb("dark", 0, .011, 2.195, 1.16, .232, .14, bevel=.018, cuts=2); soft("pale", 0, .03, .004, .93, .2, .02, r=.006)
    with unit(4.0, -3.36, "+z"):
        card(0, 2.45, .5, .2, "paper", [("二階", .11, "ink", 0)])

def noren():
    """Indigo curtain over the stairs, its own bake group so the game can part or hide it."""
    with unit(4.0, -3.24, "+z"):
        tube("rod", [(-.53, 0, 2.08), (.53, 0, 2.08)], .014, M["pale"], res=10)
        for s in (-1, 1): soft("dark", s * .535, .03, 2.08, .03, .09, .05, r=.008)
        for i in range(3):
            def f(bm, i=i):
                g = []
                for j in range(15):
                    v = j / 14; row = []
                    for k in range(13):
                        u = k / 12 * 2 - 1; row.append(bm.verts.new((-.3 + i * .3 + u * .142 * (1 - .03 * v), -.012 - .02 * v * math.sin(u * 3.6 + i * 2) + .006 * math.sin(u * 9 + v * 3), 2.1 - v * .72 + .006 * u * (i - 1) * v)))
                    g.append(row)
                for j in range(14):
                    for k in range(12): bm.faces.new((g[j][k], g[j + 1][k], g[j + 1][k + 1], g[j][k + 1])).smooth = True
                bm.loops.layers.uv.new("UVMap"); bm.normal_update()
                if sum(q.normal.y for q in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
            o = put(_bm("nr", f), M["navy"]); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .004; so.offset = -1
            for x in (-.1, .0, .1): lb("navy", -.3 + i * .3 + x, -.002, 2.085, .03, .036, .05, bevel=.004, wobble=.001)
        def moon(bm):
            """One crescent, printed: its points lie on the folds of the middle cloth itself, a hair in front."""
            C, r, c, q = (-.012, 1.78), .098, (.03, 1.802), .082; L = math.hypot(c[0] - C[0], c[1] - C[1]); al = math.atan2(c[1] - C[1], c[0] - C[0])
            a0 = math.acos((r * r + L * L - q * q) / (2 * r * L)); b0 = math.acos((q * q + L * L - r * r) / (2 * q * L)); rows = []
            for k in range(41):
                f = k / 40; a = al + a0 + (2 * math.pi - 2 * a0) * f; b = al + math.pi - b0 + (2 * b0) * f; b = al + (math.pi - b0) + 2 * b0 * f
                o_ = (C[0] + r * math.cos(a), C[1] + r * math.sin(a)); i_ = (c[0] + q * math.cos(b), c[1] + q * math.sin(b)); row = []
                for j in range(6):
                    x, z = (o_[n] + (i_[n] - o_[n]) * j / 5 for n in (0, 1)); v = (2.1 - z) / .72; u = x / (.142 * (1 - .03 * v))
                    row.append(bm.verts.new((x, -.012 - .02 * v * math.sin(u * 3.6 + 2) + .006 * math.sin(u * 9 + v * 3) - .0032, z)))
                rows.append(row)
            for p_, n_ in zip(rows, rows[1:]):
                for j in range(5): bm.faces.new((p_[j], p_[j + 1], n_[j + 1], n_[j])).smooth = True
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.loops.layers.uv.new("UVMap"); bm.normal_update()
            if sum(q_.normal.y for q_ in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        put(_bm("moon", moon), M["gold"])
        for i in range(3): lb("cream", -.3 + i * .3, -.036, 1.405, .27, .002, .006, bevel=0, wobble=.001)

def wall_dressing():
    # back wall above the bench: menu boards, cups shelf, calendar
    with unit(0, -3.375, "+z"):
        lb("dark", -.95, 0, 1.98, 1.55, .04, .64, bevel=.014, cuts=2)
        for i, (n, pr) in enumerate((("大根", "¥160"), ("たまご", "¥180"), ("ちくわ", "¥170"), ("こんにゃく", "¥140"), ("もち巾着", "¥220"))):
            with at(-1.55 + i * .3, -.028, 1.94):
                lb("paper", 0, 0, 0, .24, .012, .5, (0, R(-3, 3), 0), bevel=0, wobble=.004, cuts=2)
                text("mn", list(n), "YujiBoku-Regular.ttf", min(.085, .34 / len(n)), M["ink"], (0, -.012, .05), vertical=True, depth=.002)
                text("mp", pr, "ZenMaruGothic-Bold.ttf", .06, M["verm"], (0, -.012, -.19), depth=.002)
        lb("pale", -1.5, -.02, 2.42, .56, .03, .2, bevel=.012); text("oh", "おでん", "YujiBoku-Regular.ttf", .15, M["ink"], (-1.5, -.04, 2.42))
        card(1.3, 2.05, .62, .4, "jade", [("炊きたて", .11, "white", .07), ("おにぎり", .11, "white", -.08)])
        card(2.35, 2.08, .46, .5, "gold", [("肉まん", .11, "verm", .1), ("あんまん", .085, "ink", -.04), ("各¥190", .07, "ink", -.16)])
        M["calendar"] = P("calendar", "paper", scale=5, wear=.12, grime=.05)
        card(3.0, 1.65, .34, .44, "calendar", [("12月", .08, "verm", .13)])
        with at(3.0, 0, 1.65):          # December, Sunday first, the days gone by struck out with a brush
            for i, d in enumerate("日月火水木金土"): text("cw", d, "ZenMaruGothic-Bold.ttf", .024, M["verm" if i == 0 else "ink"], (-.126 + i * .042, -.0105, .063))
            for d in range(1, 32): i, j = (d + 1) % 7, (d + 1) // 7; text("cd", str(d), "ZenMaruGothic-Bold.ttf", .03, M["verm" if i == 0 else "ink"], (-.126 + i * .042, -.0105, .022 - j * .046))
        # shelf of jars and cups
        lb("pale", .45, -.11, 1.55, 1.3, .24, .035, cuts=3)
        for x in (-.12, 1.02): tube("br", [(x, -.2, 1.53), (x, -.01, 1.38), (x, -.01, 1.53)], .012, M["iron"])
        for i in range(9):
            x = -.1 + i * .135
            if i % 3 == 0: G.turn(("jade", "copper", "cream")[i // 3], [(0, 0), (.046, 0), (.057, .03), (.055, .12), (.036, .145), (.036, .152), (0, .152)], x, -.11, 1.5675, .012, 24, n=3); G.turn("dark", [(.041, 0), (.041, .02), (.012, .026), (.01, .036), (0, .038)], x, -.11, 1.7195, .004, 20); G.soft("paper", x, -.169, 1.63, .05, .002, .035, r=.001); G.word(("茶", "豆", "塩")[i // 3], .026, "ink", x, -.1715, 1.63, "YujiBoku-Regular.ttf")
            else: G.turn("white" if i % 2 else "teal", [(0, 0), (.025, 0), (.027, .008), (.042, .045), (.0445, .085), (.04, .085), (.036, .045), (0, .02)], x, -.11 + R(-.01, .01), 1.5675, .005, 22)
    # upper side walls above the cold shelves
    with unit(-4.58, .8, "+x"):
        for x, w, bg, lines in ((-1.45, .55, "cream", [("夜中町", .1, "dteal", .15), ("歳末市", .13, "verm", .015), ("十二月の夜", .06, "ink", -.17)]),
                                (-.55, .46, "coral", [("ラムネ", .12, "white", .02), ("¥190", .07, "ink", -.14)]),
                                (.6, .72, "paper", [("雨の日は", .09, "ink", .1), ("傘を貸します", .09, "verm", -.06)])):
            card(x, 2.6 if w > .6 else 2.58, w, .46, bg, lines)
    with unit(4.58, .5, "-x"):
        card(-.8, 2.56, .7, .4, "gold", [("お弁当", .14, "ink", .04), ("夜食にどうぞ", .065, "verm", -.11)])
        card(.25, 2.58, .42, .5, "cream", [("迷いねこ", .075, "ink", .17)])
        disc("coral", .25, -.012, 2.52, .09); disc("cream", .22, -.02, 2.53, .012); disc("cream", .29, -.02, 2.53, .012)
        for s in (-1, 1): lathe("ear", [(0, 0), (.035, 0), (0, .07)], M["coral"], (.25 + s * .06, -.02, 2.57), (0, s * 30, 0), seg=4)
        card(1.55, 2.55, .5, .36, "jade", [("掲示板", .1, "white", 0)])
    # two places where something hung for years and will again (places.ts: the clock and the curtain): the plaster stayed clean there, see hung(); one nail each
    with instead(): [lb("faded", 0, 0, 1.68, .8, .008, .66, bevel=0, wobble=.006) for _ in range(2)]
    for x, z, y, face in ((-4.6, -2.3, 1.868, "+x"), (4.6, -1.95, 1.945, "-x")):
        with unit(x, z, face): lathe("nail", [(0, 0), (.0035, 0), (.0035, .022), (.009, .023), (.009, .027), (0, .028)], M["iron"], (0, 0, y), (82, 0, 0), seg=10, wobble=0)

def hung(m):
    """Paints the two clean marks into the plaster itself: pale inside, a line of dust where the edge of the thing was. No extra sheet on the wall."""
    nt = m.node_tree; N, L = nt.nodes.new, nt.links.new; dif = next(n for n in nt.nodes if n.type == "BSDF_DIFFUSE"); src = dif.inputs[0].links[0].from_socket
    def ma(op, *a):
        n = N("ShaderNodeMath"); n.operation = op
        for i, v in enumerate(a):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L(v, n.inputs[i])
        return n.outputs[0]
    geo = N("ShaderNodeNewGeometry"); no = N("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 6; no.inputs["Detail"].default_value = 2; L(geo.outputs["Position"], no.inputs["Vector"])
    sp = N("ShaderNodeSeparateXYZ"); L(geo.outputs["Position"], sp.inputs[0]); X, Yy, Z = sp.outputs; wob = ma("MULTIPLY", ma("SUBTRACT", no.outputs["Fac"], .5), .03)
    def rect(cy, cz, hy, hz, r):
        a = ma("SUBTRACT", ma("ABSOLUTE", ma("SUBTRACT", Yy, cy)), hy - r); b = ma("SUBTRACT", ma("ABSOLUTE", ma("SUBTRACT", Z, cz)), hz - r)
        return ma("SUBTRACT", ma("SQRT", ma("ADD", ma("POWER", ma("MAXIMUM", a, 0.), 2.), ma("POWER", ma("MAXIMUM", b, 0.), 2.))), r)
    def blend(a, b): h = ma("MAXIMUM", ma("SUBTRACT", .05, ma("ABSOLUTE", ma("SUBTRACT", a, b))), 0.); return ma("SUBTRACT", ma("MINIMUM", a, b), ma("MULTIPLY", ma("MULTIPLY", h, h), 5.))
    clock = blend(ma("SUBTRACT", ma("SQRT", ma("ADD", ma("POWER", ma("SUBTRACT", Yy, 2.3), 2.), ma("POWER", ma("SUBTRACT", Z, 1.7), 2.))), .147), rect(2.3, 1.48, .066, .1, .02))
    cloth = rect(1.95, 1.65, .35, .27, .03)
    d = ma("ADD", ma("MINIMUM", ma("ADD", clock, ma("MULTIPLY", ma("GREATER_THAN", X, -4.5), 9.)), ma("ADD", cloth, ma("MULTIPLY", ma("LESS_THAN", X, 4.5), 9.))), wob)
    def ramp(a, b, lo, hi): r = N("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; L(d, r.inputs[0]); [setattr(r.inputs[i + 1], "default_value", v) for i, v in enumerate((a, b, lo, hi))]; return r.outputs[0]
    def over(f, c0, c1): g = N("ShaderNodeMix"); g.data_type = "RGBA"; L(f, g.inputs[0]); L(c0, g.inputs[6]); g.inputs[7].default_value = c1; return g.outputs[2]
    dust = ma("MULTIPLY", ramp(-.01, .02, 0., 1.), ramp(.015, .12, .3, 0.)); c = over(dust, src, col("8d7150")); c = over(ramp(-.028, .012, .56, 0.), c, col("f5e8c9")); L(c, dif.inputs[0])

# ====================================================================== counter
def under(x, y, w, h):
    """What a clerk keeps below the counter: taped boxes, folded bags, a basket, rolls of paper."""
    k = R(0, 1); z = -1.72 + R(-.03, .03)
    with unit(x, z, "-z", y):
        with at(0, 0, 0, rz=R(-6, 6)):
            if k < .45:
                soft("kraft", 0, 0, h / 2, w, .28, h, r=.006, wobble=0, cuts=1); lb("faded", 0, 0, h + .0012, w, .04, .001, bevel=0, wobble=0); lb("faded", 0, -.1412, h - .03, .04, .001, .06, bevel=0, wobble=0)
                lb("paper", -w * .2, -.1412, h * .45, w * .36, .001, h * .3, bevel=0, wobble=0); G.word(random.choice(("割箸", "紙袋", "灯油", "茶葉", "豆", "電球")), min(.04, h * .24), "ink", -w * .2, -.1432, h * .45, "YujiBoku-Regular.ttf")
            elif k < .65:
                for i in range(int(h / .02)): soft("paper" if i % 4 else "faded", R(-.004, .004), 0, .008 + i * .0165, w * .9, .26, .015, r=.004, seg=2)
            elif k < .85:
                soft("straw", 0, 0, h * .4, w, .28, h * .8, r=.03, taper=(1.05, 1.05)) if "straw" in M else None
                soft(random.choice(("teal", "coral", "cream")), 0, 0, h * .82, w * .86, .23, .05, r=.02, wobble=.008, cuts=2)
            else:
                for i in range(max(1, int(w / .085))): G.turn("paper", [(.008, 0), (.036, 0), (.036, .08), (.008, .08)], -w / 2 + .045 + i * .08, -.06, 0, .003, 18)

def counter():
    # body: customer face is +z (z=-1.25), clerk side is open shelving
    B("wood", .5, .46, -1.36, 5.36, .9, .1, cuts=4)
    for x in (-2.17, 3.17): B("dark", x, .46, -1.6, .07, .9, .68, bevel=.016, cuts=1)
    for x in (-.75, .75, 2.0): B("dark", x, .46, -1.66, .05, .9, .52)
    for i, d in enumerate((-.255, 0, .255)):   # three planks, so the top reads as worn timber
        B("pale" if i != 1 else "floorw", .5 + R(-.01, .01), .925 + (i == 1) * -.001, -1.6 + d, 5.5, .05, .25, bevel=.01, cuts=8, wobble=.0025)
    # a flat indigo mat marks the giving place (nothing stands on it)
    B("dteal", 0, .951, -1.55, .84, .004, .36, bevel=0, wobble=.003, cuts=6)
    for d in (-.15, .15):
        for i in range(16): B("cream", -.375 + i * .05, .9545, -1.55 + d, .028, .002, .007, bevel=0, wobble=0)
    for i in range(32):
        x = -2.09 + i * .1675
        B("dark" if i % 2 else "wood", x, .48, -1.29, .13, .72, .03, bevel=.01)
    B("dark", .5, .06, -1.28, 5.4, .12, .05, cuts=6); B("dark", .5, .87, -1.28, 5.4, .06, .05, cuts=6)
    with unit(0, -1.265, "+z"):
        for x, w, t, bg, tc in ((-1.3, .86, "おでん", "navy", "cream"), (1.45, .62, "あったかい", "verm", "white")):
            lb(bg, x, -.012, .52, w, .016, .34, bevel=.004, wobble=.006, cuts=3)
            text("cl", t, "YujiBoku-Regular.ttf", .2 if len(t) < 4 else .11, M[tc], (x, -.024, .52), depth=.004)
        card(0, .55, .52, .24, "paper", [("お会計はこちら", .058, "ink", 0)], y=-.03, pin=False, tilt=0)
    # clerk side: boards, bags, boxes, a stool
    for y in (.16, .5):
        B("pale", .5, y, -1.66, 5.3, .03, .52, cuts=4, bevel=.006)
        x = -2.0
        while x < 2.95:
            w = R(.16, .34); h = R(.1, .26)
            under(x + w / 2, y + .015, w, h)
            x += w + R(.04, .16)

def counter_top():
    """Everything that stands on the counter. Kept free: giving mat x -.42..42, z -1.73..-1.37, and the spots of bought things in places.ts."""
    with unit(-.05, -2.05, "+z"): G.stool()
    oden_pot()
    with unit(1.0, -1.66, "-z", .95): G.till()
    with unit(2.4, -1.6, "+z", .95): G.bun_case(heat)
    light("snack", "AREA", T(2.4, 1.475, -1.6), 1.5, "ffb860", .5, size_y=.25)
    with unit(-.77, -1.42, "+z", .95): G.chopsticks()
    with unit(.78, -1.35, "+z", .95): G.coin_tray()
    with unit(.5, -1.33, "+z", .95): G.bell()
    with unit(1.7, -1.325, "+z", .95):
        for i, (m, l) in enumerate((("gold", "dark"), ("jade", "pale"), ("coral", "dark"))): G.candy_jar(-.15 + i * .15, R(-.006, .006), m, l)
    pot_plant(2.85, 1.66, .95, .065, "teal", 160, dice=299)  # clear of the job slip at 3.08, -1.42 (game.ts), from the back room and from the stairs
    with unit(-.8, -1.8, "-z", .95): G.ledger()
    with unit(.68, -1.85, "+z", .95):
        for i in range(3): soft("cream" if i % 2 else "teal", R(-.004, .004), 0, .009 + i * .017, .17 - i * .008, .13, .016, r=.006, rot=(0, 0, 8 - i * 9), wobble=.002, cuts=2)
    with unit(1.31, -1.875, "+z", .95): G.teacup()
    with unit(1.95, -1.86, "-z", .95): G.stamps()
    # a small price card pinned to the front edge of the pot's stand
    with unit(-1.3, -1.262, "+z"): pass

def oden_pot():
    x, z = -1.3, -1.6
    B("dark", x, .958, z, .76, .016, .46)
    B("copper", x, .963, z, .66, .012, .38, bevel=0)
    for s in (-1, 1):
        B("copper", x, .998, z + s * .197, .7, .085, .026, bevel=.01, wobble=.002)
        B("copper", x + s * .337, .998, z, .026, .085, .39, bevel=.01, wobble=.002)
        B("iron", x + s * .385, 1.015, z, .07, .022, .13, bevel=.008)
    for i in (-1, 1): B("copper", x + i * .108, .985, z, .012, .045, .37, bevel=.003, wobble=0)
    B("copper", x, .985, z, .65, .045, .012, bevel=.003, wobble=0)
    for i in range(7): lathe("rv", [(0, 0), (.009, .002), (0, .008)], M["gold"], T(x - .3 + i * .1, 1.0, z + .21), (-90, 0, 0), seg=8)
    # ladle hooked over the corner, and the wooden lid on edge against the clerk's side
    tube("ld", [T(x - .27, 1.0, z - .1), T(x - .335, 1.075, z - .17), T(x - .39, 1.17, z - .23)], .0075, M["chrome"], res=8); tube("ldh", [T(x - .37, 1.135, z - .21), T(x - .41, 1.21, z - .252)], .011, M["dark"], res=8)

def back_bench():
    z = -3.18
    B("dark", .5, .45, z - .02, 5.4, .9, .36, cuts=4)
    B("pale", .5, .925, z, 5.5, .05, .44, bevel=.016, cuts=8, wobble=.003)
    with unit(.5, -2.975, "+z"):
        for i in range(8):
            x = -2.34 + i * .668
            lb("wood", x, 0, .46, .6, .025, .74, bevel=.012)
            lb("pale", x, -.012, .46, .48, .02, .6, bevel=.008)
            disc("copper", x + .17, -.02, .62, .022, .022, 10)

def bench_top():
    with unit(-1.0, -3.15, "+z", .95): G.rice_board()
    with unit(-1.6, -3.17, "+z", .95): G.rice_cooker()
    with unit(-2.02, -3.17, "+z", .95):
        for i in range(5): G.turn("cream" if i % 2 else "teal", [(.03, .012), (.034, 0), (.04, .008), (.074, .035), (.088, .068), (.082, .068), (.06, .034), (0, .02)], 0, 0, i * .022, .004, 28, cap=False)
    with unit(.8, -3.19, "+z", .95): G.coffee_machine()
    with unit(2.0, -3.18, "+z", .95): G.microwave()
    with unit(2.72, -3.15, "+z", .95):
        before = set(bpy.data.objects); G.kettle()
        for o in set(bpy.data.objects) - before:        # its trivet stays in the shop while the kettle is in your hand: black it read as a hole, so it is a wooden coaster
            if o.type == "MESH" and o.dimensions.z < .02 and o.dimensions.x > .2 and o.data.materials[0] == M["dark"]: o.data.materials[0] = M["wood"]; print("INFO coaster", o.name)
    with unit(.16, -3.2, "+z", .95):                      # folded cloths beside the fax
        for i in range(4): soft(("teal", "cream", "coral", "cream")[i], R(-.006, .006), 0, .014 + i * .025, .23, .19, .026, r=.011, rot=(0, 0, R(-5, 5)), wobble=.003, cuts=2)
    with unit(1.61, -3.24, "+z", .95):                    # two slim flasks, clear of the coffee grinder's place at x 1.35
        for i, m in enumerate(("teal", "coral")): G.turn(m, [(0, 0), (.036, 0), (.037, .17), (.028, .19), (0, .19)], -.0 + i * .0, -.045 + i * .09, 0, .006, 22); G.turn("tinM", [(.029, .186), (.029, .235), (0, .24)], 0, -.045 + i * .09, 0, .005, 20)

# ====================================================================== shelves and furniture
def gondola(x, z):
    with unit(x, z, "+z"):
        lb("dark", 0, 0, .05, 2.2, .78, .1, bevel=.02, cuts=2)
    for face, dz in (("+z", .2), ("-z", -.2)):
        with unit(x, z + dz, face): G.tidy_shelf(-1.07, 1.07, .14, 3, .36, .38, int(x * 10) + (3 if dz > 0 else 7) + 100, daily=x > 0 and dz < 0)
    with unit(x, z):
        lb("pale", 0, 0, 1.215, 2.22, .82, .045, bevel=.016, cuts=4)
        for s in (-1, 1): lb("dteal", s * 1.09, 0, .66, .05, .8, 1.12, bevel=.014, cuts=1)
        for s2 in (-1, 1):      # a low rim; the top stays bare for the game's goods (surface y=1.238)
            lb("wood", 0, s2 * .398, 1.241, 2.22, .022, .012, bevel=.003, wobble=0)
            lb("wood", s2 * 1.098, 0, 1.241, .022, .78, .012, bevel=.003, wobble=0)
    inner = 1 if x < 0 else -1          # the end facing the middle of the shop gets dressed
    with unit(x + inner * 1.12, z, "+x" if inner > 0 else "-x"):
        for sx in (-1, 1): lb("pale", sx * .35, -.012, .68, .045, .025, 1.0, bevel=.008)
        for zz in (.18, 1.14): lb("pale", 0, -.012, zz, .74, .025, .05, bevel=.008)
        if x < 0:
            card(0, .86, .5, .42, "cream", [("本日の", .085, "ink", .09), ("おすすめ", .1, "verm", -.05)], y=-.02)
            for k in range(3):
                disc("iron", -.2 + k * .2, -.03, .55, .012, .03, 8)
                tube("ss", [(-.2 + k * .2, -.05, .55), (-.2 + k * .2, -.055, .47)], .003, M["ink"])
                lb(("coral", "gold", "jade")[k], -.2 + k * .2, -.065, .37, .15, .045, .2, (0, R(-6, 6), 0), bevel=.02, wobble=.008, cuts=2)
                lb("paper", -.2 + k * .2, -.092, .37, .1, .006, .07, bevel=0)
        else:
            card(0, .9, .46, .36, "jade", [("新米", .13, "white", .06), ("入りました", .065, "white", -.09)], y=-.02)
            lb("wood", 0, -.16, .09, .56, .26, .16, bevel=.016, wobble=.006, cuts=2)
            for k in range(3):
                lathe("sk", [(0, 0), (.075, .02), (.09, .12), (.06, .22), (.025, .25), (.045, .29), (0, .28)], M["faded"], (-.18 + k * .18, -.16, .15), seg=10, wobble=.008)
                disc("verm", -.18 + k * .18, -.255, .27, .03, .006, 10)
    with unit(x, z + .415, "+z"):
        card(-.55 if x < 0 else .55, 1.11, .34, .13, "paper", [("おやつ" if x < 0 else "日用品", .072, "ink", 0)], pin=False)
    with unit(x, z - .415, "-z"):
        card(.55 if x < 0 else -.55, 1.11, .34, .13, "gold", [("新商品" if x < 0 else "お買い得", .068, "verm", 0)], pin=False)

def fridges():
    # along x=-4.35, z -1.0..2.6, facing +x. local x runs towards -z.
    with unit(-4.36, .8, "+x"):
        W = 3.6; n = 4; w = W / n
        lb("dteal", 0, .2, 1.05, W + .12, .08, 2.1, bevel=.01, cuts=3)
        lb("dteal", 0, 0, .11, W + .12, .48, .22, bevel=.02, cuts=4)
        lb("dteal", 0, -.01, 2.12, W + .14, .52, .22, bevel=.035, cuts=4)
        card(0, 2.12, 1.5, .15, "paper", [("つめたい飲みもの", .112, "dteal", 0)], y=-.278, pin=False, tilt=0, k=2.4)
        for i in range(n + 1): lb("cream", -W / 2 + i * w, -.02, 1.11, .075, .46, 1.78, bevel=.018, cuts=1)
        for i in range(n):
            c = -W / 2 + (i + .5) * w
            lb(cold, c, .155, 1.11, w - .07, .01, 1.78, bevel=0, wobble=0)
            lb(coldw, c, -.2, 1.985, w - .12, .03, .02, bevel=0, wobble=0)
            for j, z in enumerate((.24, .70, 1.192, 1.62)):
                if j == 2 and i > 0:      # clear shelf for the game's bottles, surface y=1.20, front edge x=-4.10
                    lb("iron", c, -.055, z, w - .075, .41, .016, bevel=0, wobble=0)
                    continue
                lb("iron", c, -.03, z, w - .075, .36, .016, bevel=0, wobble=0)
                kinds = (("can", "can", "can", "can"), ("tea", "milk", "ramune", "tea"), None, ("tall", "tea", "tall", "tall"))[j]
                if kinds:
                    kind = kinds[i]; pal = (("verm", "gold"), ("jade", "cream"), ("teal", "gold"), ("brown", "white"), ("moss", "white"), ("navy", "gold"), ("gold", "verm"), ("plum", "gold"))      # the name on a bottle says its colour
                    nm = ("梅酒", "緑茶", "天然水", "ほうじ", "抹茶", "清酒", "ゆず", "ぶどう"); wide = .072 if kind != "tall" else .092; n = int((w - .13) / wide); x0 = c - (n - 1) * wide / 2
                    for q in range(n):
                        t = (q * 2 // n) * 3 + i * 5 + j; a_, b_ = pal[t % 8]
                        for row in (0, 1):
                            if row == 0 and (q * 7 + i * 3 + j) % 11 == 4: continue            # taken
                            with at(x0 + q * wide + R(-.003, .003), -.15 + row * .095 + R(-.004, .004), z + .009, rz=R(-14, 14)):
                                if row: lathe("bb", [(0, 0), (wide * .44, 0), (wide * .44, .1), (.014, .15 if kind != "tall" else .21), (.014, .19 if kind != "tall" else .28), (0, .2 if kind != "tall" else .285)] if kind != "can" else [(0, 0), (.032, 0), (.032, .112), (0, .113)], M[a_ if kind != "milk" else "white"], (0, 0, 0), seg=10, wobble=0)
                                else: G.bottle(kind, a_, b_, nm[t % 8])
                soft("paper", c, -.215, z - .004, w - .09, .008, .036, r=.003)
                if j != 2:
                    for q in range(3): lb("cream", c - .24 + q * .24, -.2205, z - .004, .07, .002, .028, bevel=0, wobble=0); G.word("¥" + str((110, 120, 150, 280)[j] + q * 10), .02, "verm" if q == 1 else "ink", c - .24 + q * .24, -.2232, z - .004)
            light("fr", "AREA", (c, -.3, 1.15), 3.2, "d4ecd8", w - .2, rot=(90, 0, 0), size_y=1.5)

def lunch(x, y, z, k):
    """Lunch box: lacquer tray, rice with a plum, three things beside it, a paper sleeve on some."""
    with at(x, y, z, rz=R(-3, 3)):
        soft("ink", 0, 0, .018, .26, .25, .036, r=.012); soft("verm", 0, 0, .032, .244, .234, .012, r=.004); lb("ink", 0, 0, .037, .232, .222, .006, bevel=0, wobble=0)
        soft("rice", -.058, 0, .044, .104, .208, .022, r=.01, wobble=.003, cuts=3); G.turn("verm", [(0, 0), (.013, .004), (.012, .013), (0, .017)], -.058, .0, .052, .003, 12)
        for q in range(7): lb("ink", -.058 + R(-.035, .035), R(-.08, .08), .0555, .003, .006, .001, (0, 0, R(0, 90)), bevel=0, wobble=0)
        lb("moss", .0, 0, .05, .003, .21, .02, bevel=0, wobble=.002)
        for q in range(3): soft("fried", .032 + (q % 2) * .045, -.07 + q * .027, .052, .046, .04, .028, r=.012, rot=(0, 0, R(-30, 30)), wobble=.004)
        for q in range(2): soft("gold", .035 + q * .042, .035, .05, .034, .05, .026, r=.009, wobble=.002)
        for q in range(4): G.turn(("moss", "coral")[q % 2], [(0, 0), (.013, 0), (.013, .012), (0, .013)], .026 + (q % 2) * .034 + (q // 2) * .02, .072 + (q // 2) * .022, .042, .003, 10)
        if k % 3 == 0: soft("cream", 0, 0, .034, .07, .256, .068, r=.004, seg=2); lb("verm", 0, 0, .0685, .05, .13, .001, bevel=0, wobble=0); text("bt", "弁当", "YujiBoku-Regular.ttf", .042, M["cream"], (0, 0, .0695), (0, 0, 90))

def chilled():
    # along x=4.35, z -0.8..1.8, facing -x
    with unit(4.36, .5, "-x"):
        W = 2.6
        lb("cream", 0, .185, .85, W, .07, 1.7, bevel=.01, cuts=3)      # clear of the wall post behind it (its face wobbles round .17)
        for s in (-1, 1): lb("jade", s * (W / 2), -.01, .87, .07, .5, 1.74, bevel=.022, cuts=1)
        lb("jade", 0, -.02, .24, W, .5, .46, bevel=.03, cuts=4)
        for i in range(16): lb("dteal", -W / 2 + .12 + i * .157, -.275, .22, .09, .014, .3, bevel=.006)
        lb("jade", 0, -.02, 1.77, W + .1, .5, .17, bevel=.04, cuts=4)
        lb(coldw, 0, -.18, 1.672, W - .12, .06, .015, bevel=0, wobble=0)
        card(0, 1.77, 1.2, .13, "paper", [("おにぎり・お弁当", .09, "dteal", 0)], y=-.29, pin=False, tilt=0, k=2.2)
        lb("white", 0, -.05, 1.089, W - .08, .42, .022, bevel=.004, wobble=0)      # clear shelf, surface y=1.10
        lb("teal", 0, -.262, 1.078, W - .08, .012, .04, bevel=0)
        for j, z in enumerate((.48, .78)):
            lb("white", 0, -.02 + j * .03, z, W - .08, .42 - j * .05, .022, bevel=.004, wobble=0)
            lb(("gold", "verm")[j], 0, -.235 + j * .055, z - .008, W - .08, .012, .045, bevel=0)
            x = -W / 2 + .14
            while x < W / 2 - .14:
                if j == 1:
                    G.riceball(x, -.1 + R(-.006, .006), z + .012, .094, ("nori", "nori", "jade", "nori", "coral")[int(x * 50) % 5], R(-10, 10), ("verm", "gold", "teal")[int((x + 2) / .5) % 3]); G.riceball(x + .01, .02, z + .012, .09); x += .128
                else:
                    lunch(x + .11, -.06, z + .012, int(x * 10))
                    x += .3
        light("chl", "AREA", (0, -.22, 1.62), 7, "e4eedc", W - .2, rot=(25, 0, 0), size_y=.12)

PAINTED = {}
def magazines():
    with unit(-2.6, 3.33, "-z"):
        W = 2.0
        for s in (-1, 1): lb("dark", s * (W / 2), 0, .43, .055, .34, .86, bevel=.014)
        lb("wood", 0, .14, .43, W, .03, .82, cuts=3)
        for j, z in enumerate((.1, .45)):
            lb("wood", 0, -.04, z, W, .24, .03, cuts=3)
            lb("pale", 0, -.165, z + .06, W, .025, .07, cuts=3)
            for k in range(7):
                x = -.84 + k * .28; name, art, tc = brush.COVERS[(k + 4 * (1 - j)) % 7]
                with instead():         # the plain covers of before: only their dice
                    m = random.choice(("coral", "teal", "gold", "cream", "jade", "plum", "navy")); tilt = R(-3, 3)
                    lb(m, 0, 0, 0, .23, .022, .29); lb("paper", 0, -.014, .095, .19, .006, .05, bevel=0, wobble=.002); disc(random.choice(("verm", "gold", "white", "dteal")), R(-.04, .04), -.012, -.035, R(.035, .065), .006, 14)
                if name not in PAINTED: PAINTED[name] = P("cover_" + str(len(PAINTED)), "cream", scale=7, wear=.3, grime=.35, image=art().save("cover_" + art.__name__))
                with at(x, .02, z + .17, rx=-12, ry=tilt), own_dice(k + j * 9):
                    tight.dens(lb(PAINTED[name], 0, 0, 0, .23, .022, .29, bevel=.004), 1.7)
                    tight.dens(text("mg", name, "YujiBoku-Regular.ttf", .062, M[tc], (-.074, -.0135, .108)), 1.7)
        lb("pale", 0, -.01, .855, W + .08, .36, .03, bevel=.01, cuts=4, wobble=0)      # clear ledge for three papers
        card(0, .785, .3, .1, "paper", [("雑誌", .065, "ink", 0)], y=-.175, pin=False, tilt=0)

def window_seat():
    x, z = 3.0, 3.22
    B("wood", x, .2, z, 2.04, .34, .56, bevel=.02, cuts=4)
    for i in range(4): B("dark", x - .74 + i * .5, .2, z - .29, .4, .24, .02, bevel=.012)
    B("pale", x, .385, z, 2.14, .045, .62, bevel=.016, cuts=4)
    B("dteal", x, .46, z, 1.96, .11, .54, bevel=.05, wobble=.008, cuts=6)
    for dx, y, rz, ry, m, m2, s in ((-.76, .665, 14, -8, "coral", "cream", .3), (.74, .69, -16, 7, "gold", "verm", .35), (.45, .64, -4, -18, "cream", "teal", .3)):
        with at(x + dx, -3.35, y, rz=rz, ry=ry):
            G.pillow(m, m2, s, .16)
    with at(x + .47, -3.12, .525, rz=8):            # the far end: guests sit at x 2.25 and 3.0
        for i in range(3): lb("verm" if i != 1 else "cream", 0, 0, i * .028, .5 - i * .02, .36 - i * .02, .03, bevel=.012, wobble=.008, cuts=4)
    with at(x + .85, -3.06, .515):
        cyl("dark", 0, 0, 0, .15, .02, 20)
        lathe("tp", [(0, 0), (.05, 0), (.075, .04), (.06, .09), (.02, .11), (.025, .125), (0, .13)], M["navy"], (-.04, 0, .02), seg=18)
        tube("tsp", [(.02, 0, .05), (.09, 0, .1)], .012, M["navy"]); cyl("cream", .09, -.04, .02, .028, .055, 14, top=.034)
    # reading lamp beside the seat
    lx, lz = 4.3, 3.3
    B("dark", lx, .3, lz, .36, .6, .36, bevel=.02, cuts=1)
    with at(lx, -lz, .6):
        cyl("dark", 0, 0, 0, .09, .025, 16); tube("ls", [(0, 0, .02), (0, 0, .3)], .014, M["copper"])
        shell_shade("sh", [(0, .42), (.11, .42), (.16, .22), (.163, .214), (.16, .21), (.155, .211), (.153, .217), (.104, .414), (0, .414)], shade)
    light("seat", "POINT", T(lx - .12, .9, lz - .12), 12, "ffac55", .1)

def umbrellas():
    x, z = 1.25, 3.2
    with unit(x, z, "-z"):
        G.turn("navy", [(0, 0), (.13, 0), (.145, .02), (.155, .12), (.15, .36), (.165, .46), (.178, .475), (.172, .49), (.15, .485), (.135, .44), (.14, .1), (0, .06)], 0, 0, 0, .01, 36, n=3)
        for zz in (.05, .4): G.band("cream", .154 if zz > .1 else .1515, zz, .155 if zz > .1 else .152, zz + .008, 0, 0, 0, 36)
        # the umbrellas themselves are goods the player can take; the stand waits for them, with a tag on its rim
        soft("paper", .02, -.176, .4, .1, .004, .06, r=.002, rot=(0, 5, 0)); G.word("傘 ご自由に", .017, "ink", .02, -.1795, .4, "YuseiMagic-Regular.ttf", rot=(90, 5, 0)); tube("tg", [(.02, -.17, .428), (.02, -.176, .46), (.02, -.165, .49)], .002, M["verm"], res=4)

def mirror_frame():
    pos = V(T(4.2, 2.5, 3.2)); n = (V(T(.6, 1.0, .2)) - pos).normalized()
    q = n.to_track_quat("-Y", "Z")
    ob = lathe("mfr", [(.262, -.025), (.315, -.02), (.325, .015), (.295, .04), (.262, .03)], M["copper"], tuple(pos), seg=32, cap=False, wobble=0)
    ob.matrix_world = Matrix.Translation(pos) @ q.to_matrix().to_4x4() @ Matrix.Rotation(math.radians(90), 4, "X")
    ob2 = lathe("mbk", [(0, -.05), (.24, -.035), (.31, -.015), (0, -.015)], M["dark"], tuple(pos), seg=24)
    ob2.matrix_world = ob.matrix_world.copy()
    tube("mst", [tuple(pos - n * .04), tuple(pos - n * .12 + V((0, 0, .18))), T(4.45, 2.85, 3.45)], .018, M["iron"])
    return pos, q

def cat():
    """A sleepy lucky cat on a low cushion: our own round, drowsy one."""
    with unit(4.33, 2.12, "-x"):
        lb("dark", 0, 0, .3, .4, .36, .6, bevel=.022, cuts=1)
        card(0, .34, .26, .18, "paper", [("福", .13, "verm", 0)], y=-.19, pin=False)
        lb("verm", 0, 0, .63, .34, .32, .07, bevel=.035, wobble=.008, cuts=3)
        lathe("cb", [(0, 0), (.11, .005), (.14, .07), (.12, .17), (.075, .23), (0, .24)], M["white"], (0, 0, .665), seg=24)
        lathe("chd", [(0, -.095), (.08, -.07), (.118, -.005), (.1, .06), (.055, .09), (0, .095)], M["white"], (0, -.015, .99), seg=24)
        for s in (-1, 1):
            lathe("ear", [(0, 0), (.042, 0), (.02, .06), (0, .075)], M["white"], (s * .068, -.01, 1.055), (0, s * 22, 0), seg=10)
            lathe("ear2", [(0, 0), (.022, 0), (0, .048)], M["coral"], (s * .07, -.038, 1.065), (0, s * 22, 0), seg=8)
            tube("eye", [(s * .068, -.118, 1.0), (s * .045, -.128, .984), (s * .022, -.126, 1.0)], .0055, M["ink"])
            disc("coral", s * .072, -.108, .962, .016, .006, 10)
            tube("wh", [(s * .06, -.12, .955), (s * .14, -.1, .96)], .002, M["ink"])
            lathe("paw", [(0, -.02), (.035, 0), (.03, .03), (0, .04)], M["white"], (s * .06, -.12, .69), seg=12)
        tube("mo", [(-.016, -.128, .952), (0, -.132, .945), (.016, -.128, .952)], .003, M["ink"])
        tube("arm", [(.1, -.06, .82), (.15, -.09, .88), (.145, -.11, .95)], .033, M["white"], radii=[1, .95, 1.1])
        tube("col", [(-.08, -.07, .89), (0, -.115, .88), (.08, -.07, .89)], .014, M["verm"])
        lathe("bell", [(0, -.024), (.02, -.012), (.022, .008), (0, .022)], M["gold"], (0, -.135, .855), seg=12)
        disc("gold", -.02, -.145, .76, .05, .012, 14)
        text("ko", "福", "YujiBoku-Regular.ttf", .055, M["ink"], (-.02, -.16, .76), depth=.002)

LANTERNS = ((-2.3, 2.08, 1.05, paper, "夜食", .2, .46), (0, 2.22, 2.2, redp, "中", .19, .4), (2.3, 2.08, 1.05, paper, "灯", .2, .46), (-3.2, 2.2, -.55, redp, "酒", .15, .34), (3.2, 2.2, -.55, redp, "福", .15, .34))
def shell_shade(name, profile, mat, inner=None, loc=(0, 0, 0)):
    """A lamp shade with thickness: the profile runs down the outside, round the rim and back up the inside, so it closes on itself."""
    o = lathe(name, profile, mat, loc, seg=32, cap=False)
    if inner:
        o.data.materials.append(inner); o.data.update()
        for f in o.data.polygons:
            if f.normal.z < -.05 and f.center.z > 0: f.material_index = 1
    return o

def lanterns():
    for x, y, z, m, lab, r, h in LANTERNS:
        with at(x, -z, y, rz=180): lantern(r, h, m, M["ink"], (0, 0, 0), lab, M["ink"], 2.75 - y - h)
    # counter lamps: two small shades low over the counter
    for x in (-1.3, 1.0):
        tube("pc", [T(x, 2.82, -1.62), T(x, 2.14, -1.62)], .007, M["ink"])
        # one closed shell: painted tin outside, a rolled rim, and the glow on its own inner face 6 mm in
        shell_shade("ps", [(0, .16), (.03, .16), (.06, .13), (.17, .05), (.19, 0), (.194, -.004), (.192, -.009), (.186, -.01), (.181, -.006), (.182, 0), (.163, .047), (.055, .1235), (.027, .153), (0, .153)], M["dteal"], shade, T(x, 2.0, -1.62))
        for _ in range(3): random.random()      # the inner sheet was a shape of its own and drew three numbers; everything after keeps its place
        lathe("pb", [(0, 0), (.04, .02), (.045, .06), (0, .1)], shade, T(x, 1.99, -1.62), seg=12)

def plants():
    pot_plant(-1.55, -3.42, .97, .085, "copper", 170)
    pot_plant(3.95, -3.47, .9, .065, "teal", 100)
    pot_plant(-1.12, -3.3, 0, .15, "navy", 420)
    # trailing plant from a beam
    with at(1.55, -3.0, 2.3):
        lathe("hp", [(0, 0), (.09, .02), (.12, .13), (.1, .13), (0, .08)], M["copper"], seg=16)
        for a in range(3): tube("hc", [(math.cos(a * 2.1) * .11, math.sin(a * 2.1) * .11, .12), (0, 0, .52)], .003, M["ink"])
        foliage(.13, (M["leaf0"], M["leaf1"], M["leaf2"]), 260, .045, (0, 0, .17))
        for k in range(7):
            a = k * .9; c, s = math.cos(a), math.sin(a); L = R(.18, .42)
            tube("vn", [(c * .1, s * .1, .13), (c * .17, s * .17, .06), (c * .17, s * .17, .06 - L)], .005, M["leaf1"])
            for j in range(5):
                lathe("lf", [(0, 0), (.028, .008), (0, .016)], M["leaf2" if j % 2 else "leaf1"], (c * .17 + R(-.02, .02), s * .17 + R(-.02, .02), .05 - L * j / 5), (R(-60, 60), R(-60, 60), 0), seg=6)

# ====================================================================== live meshes
def live(name, me, loc, rot=None):
    me.name = f"m_{name}"
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o["live"] = True; o.hide_render = True
    if rot is not None: o.rotation_mode = "QUATERNION"; o.rotation_quaternion = rot
    return o

def preview_mat(name, c, vcol=False, emit=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    if vcol:
        a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Col"; d = nt.nodes.new("ShaderNodeBsdfDiffuse"); nt.links.new(a.outputs[0], d.inputs[0])
    elif emit:
        d = nt.nodes.new("ShaderNodeBsdfGlossy"); d.inputs[0].default_value = col(c); d.inputs["Roughness"].default_value = .03
    else:
        d = nt.nodes.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = col(c)
    nt.links.new(d.outputs[0], out.inputs[0]); return m

def live_meshes(mpos, mq):
    me = bpy.data.meshes.new("broth")
    me.from_pydata([(-.31, -.17, 0), (.31, -.17, 0), (.31, .17, 0), (-.31, .17, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new(name="UVMap")
    for l, uv in zip(me.uv_layers[0].data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = uv
    me.materials.append(preview_mat("pv_broth", "a8662a"))
    live("broth", me, T(-1.3, .99, -1.6))
    # convex mirror: a shallow dome facing local -Y (three +z)
    def dome(bm):
        rings = 5; seg = 32; r = .266
        c = bm.verts.new((0, -.05, 0)); prev = None
        for i in range(1, rings + 1):
            t = i / rings
            cur = [bm.verts.new((r * t * math.cos(2 * math.pi * k / seg), -.05 * (1 - t * t), r * t * math.sin(2 * math.pi * k / seg))) for k in range(seg)]
            for k in range(seg):
                f = bm.faces.new((c, cur[k], cur[(k + 1) % seg]) if prev is None else (prev[k], cur[k], cur[(k + 1) % seg], prev[(k + 1) % seg])); f.smooth = True
            prev = cur
        bm.normal_update()
        if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        lay = bm.loops.layers.uv.new("UVMap")
        for f in bm.faces:
            for l in f.loops: l[lay].uv = (l.vert.co.x / (2 * r) + .5, l.vert.co.z / (2 * r) + .5)
    me = bpy.data.meshes.new("mirror"); bm = bmesh.new(); dome(bm); bm.to_mesh(me); bm.free()
    me.materials.append(preview_mat("pv_mirror", "9fb8bc", emit=True))
    live("mirror", me, mpos, mq)
    pm = preview_mat("pv_door", "ffffff", vcol=True)
    for name, side in (("doorL", -1), ("doorR", 1)): door_leaf(name, side, pm)

def door_leaf(name, side, mat):
    """One sliding leaf, .86 x 2.18, origin at its centre; the upper part is left open for the game's glass."""
    bm = bmesh.new(); colors = []
    lay = bm.loops.layers.float_color.new("Col")
    def part(cx, cz, w, h, d, c, y=0, bev=.007):
        t = bmesh.new(); bmesh.ops.create_cube(t, size=1)
        for v in t.verts: v.co = V((v.co.x * w, v.co.y * d, v.co.z * h))
        nz = 8 if h > .6 else 1
        if nz > 1:
            bmesh.ops.subdivide_edges(t, edges=[e for e in t.edges if abs((e.verts[0].co - e.verts[1].co).z) > h * .5], cuts=nz)
        if bev: bmesh.ops.bevel(t, geom=[e for e in t.edges if e.calc_face_angle(0) > .7], offset=bev, segments=1, affect="EDGES", profile=.5)
        tmp = bpy.data.meshes.new("t"); t.to_mesh(tmp); t.free()
        n0 = len(bm.verts); bm.from_mesh(tmp); bpy.data.meshes.remove(tmp)
        bm.verts.ensure_lookup_table()
        base = col(c)
        for v in bm.verts[n0:]: v.co += V((cx, y, cz))
        for f in {f for v in bm.verts[n0:] for f in v.link_faces}:
            for l in f.loops:
                p = l.vert.co
                k = 1 + noise.noise(V((p.x * 9 + side, p.y * 9, p.z * 2.5))) * .28 - max(0, -.55 - p.z) * .35
                l[lay] = tuple(min(1, max(0, base[i] * k)) for i in range(3)) + (1,)
    W, H = .86, 2.18
    for s in (-1, 1): part(s * (W / 2 - .045), 0, .09, H, .05, "3f8f94")
    part(0, H / 2 - .05, W - .16, .1, .046, "3f8f94"); part(0, -H / 2 + .09, W - .16, .18, .046, "3f8f94")
    part(0, -.3, W - .16, .09, .046, "3f8f94")
    for i in range(5): part(-.27 + i * .135, -.62, .128, .56, .022, "8a5a3c" if i % 2 else "b98455")
    part(0, .36, .03, 1.24, .034, "54382f", bev=.004)
    for z in (.1, .55): part(0, z, W - .17, .028, .03, "54382f", bev=.004)
    part(-side * (W / 2 - .085), -.12, .03, .26, .014, "d7a243", y=-.029)
    part(-side * (W / 2 - .085), -.12, .03, .26, .014, "d7a243", y=.029)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.color_attributes.active_color = me.color_attributes["Col"]
    me.color_attributes.render_color_index = 0                # "ACTIVE" export follows the render colour
    me.materials.append(mat)
    live(name, me, T(side * .43, 1.11, 3.565))

# ====================================================================== lights
def lights():
    # warm: a few small pools, darker brown between them
    for x, y, z, m, lab, r, h in LANTERNS:
        e = 46 if r > .17 else 14
        light("ln", "POINT", T(x, y - .12, z), e, "ffab54" if m is paper else "ff8a48", .16)
    for x in (-1.3, 1.0): light("pend", "SPOT", T(x, 1.95, -1.62), 44, "ffbd70", .08)
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.name.startswith("pend"): o.data.spot_size = math.radians(125); o.data.spot_blend = .7
    light("bench", "AREA", T(.4, 2.32, -2.95), 14, "ffc27a", 2.6, rot=(-28, 0, 0), size_y=.2)
    light("door", "POINT", T(1.0, 2.0, 3.0), 11, "ffb568", .12)
    light("pot", "POINT", T(-1.3, 1.22, -1.6), 2.5, "ffb050", .12)
    light("fill", "AREA", T(0, 2.7, .2), 17, "ffbb7a", 3.0, size_y=3.0)
    light("front", "AREA", T(.2, 2.55, -.1), 9, "ffb870", 1.6, rot=(48, 0, 0), size_y=.3)
    # cool: only from outside the front openings
    for x, w, h, e in ((-2.6, 2.2, 1.4, 70), (2.8, 2.4, 1.45, 70), (0, 1.6, 2.2, 60)):
        light("moon", "AREA", T(x, 1.55, 4.05), e, "7da4e6", w, "cool", (90, 0, 0), h)

# ====================================================================== build
hung(M["plaster"])
with group("room"): room()
with group("noren"): noren()
with group("counter"): counter(); back_bench()
with group("wares"): counter_top(); bench_top()
with group("shelves"):
    G.LOD[0] = .46; gondola(-2.3, 1.3); gondola(2.3, 1.3); G.LOD[0] = 1; magazines(); window_seat(); umbrellas()
    mpos, mq = mirror_frame(); lanterns(); plants(); cat()
with group("cold"): G.LOD[0] = .5; fridges(); chilled(); G.LOD[0] = 1
live_meshes(mpos, mq)
lights()
# stand-in for the stairwell so its light and darkness are right in this bake; never exported
for x, y, z, sx, sy, sz in ((4, 1.6, -4.68, 3, 3.4, .05), (3.0, 1.6, -4.1, .05, 3.4, 1.2), (4.66, 1.6, -4.1, .05, 3.4, 1.2), (4, 3.3, -4.1, 3, .05, 1.2), (4, -.03, -4.1, 3, .05, 1.2)): B("plaster", x, y, z, sx, sy, sz, bevel=0).pop("bake", None)
light("well", "POINT", T(3.8, 2.3, -4.1), 14, "ffb060", .1)

def export_shop():
    """The kit's export(), plus vertex colours for the live door leaves."""
    if build.PREPARE:
        os.makedirs(os.path.join(ROOT, ".cache"), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, ".cache", "game_shop.blend"), compress=True)
    keep = [o for o in bpy.data.objects if o.type == "MESH" and (o.get("bake") or o.get("live"))]
    bpy.ops.object.select_all(action="DESELECT")
    for o in keep:
        o.hide_set(False); o.select_set(True)
        if o.get("live"): o.data.materials.clear()      # or the exporter drops the door colours
        if o.get("bake"):
            while o.data.uv_layers.get("UVMap") and len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers["UVMap"])
            o.data.materials.clear()
            while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
    p = os.path.join(OUT, "game_shop.glb")
    bpy.ops.export_scene.gltf(filepath=p, use_selection=True, export_format="GLB", export_extras=True, export_apply=True,
                              export_materials="NONE", export_yup=True, export_normals=False,
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                              export_meshopt_compression_enable=True)
    print(f"EXPORT {p} {os.path.getsize(p) / 1e6:.2f} MB", flush=True)

def stats():
    dg = bpy.context.evaluated_depsgraph_get(); n = {}
    for o in bpy.data.objects:
        if o.type != "MESH": continue
        me = o.evaluated_get(dg).to_mesh(); k = o.get("bake") or "live"
        n[k] = n.get(k, 0) + sum(len(p.vertices) - 2 for p in me.polygons)
    print("INFO tris", n, sum(n.values()), flush=True)
    if "--breakdown" in sys.argv:
        c = {}
        for o in bpy.data.objects:
            if o.type != "MESH": continue
            me = o.evaluated_get(dg).to_mesh(); k = o.name.split(".")[0]
            c[k] = c.get(k, 0) + sum(len(p.vertices) - 2 for p in me.polygons)
        print("INFO", sorted(c.items(), key=lambda a: -a[1])[:22], flush=True)
        sys.exit(0)

VIEWS = {"till": ((.9, 1.55, -2.4), (.98, 1.0, -1.66)), "tillc": ((1.1, 1.55, -.7), (1.0, 1.05, -1.7)), "left": ((-1.2, 1.55, -2.45), (-1.2, .95, -1.5)), "snack": ((2.35, 1.55, -2.35), (2.4, 1.15, -1.6)), "snackc": ((2.2, 1.5, -.8), (2.4, 1.15, -1.6)), "bench": ((.4, 1.55, -2.35), (.6, 1.12, -3.2)), "bench2": ((2.2, 1.55, -2.35), (2.25, 1.1, -3.2)), "rice": ((-1.2, 1.55, -2.4), (-1.3, .98, -3.2)),
         "shelf": ((-2.3, 1.45, -.2), (-2.3, .8, 1.0)), "shelfc": ((-2.0, 1.1, 2.3), (-2.4, .85, 1.6)), "fridge": ((-3.3, 1.5, .5), (-4.4, 1.25, .5)), "chill": ((3.2, 1.5, .5), (4.4, .85, .5)), "umb": ((.7, 1.5, 2.3), (1.3, .45, 3.3)), "stairs": ((3.6, 1.55, -1.4), (4.0, 1.4, -3.5)), "win": ((-2.4, 1.5, 2.4), (-2.6, 1.3, 3.6)), "front": ((0, 1.55, .4), (0, 1.4, 3.6)),
         "counter": ((0, 1.55, -2.5), (0, 1.45, 1.0)), "door": ((0, 1.55, 3.0), (0, 1.15, -1.6)), "seat": ((3.55, 1.45, 2.85), (-1.0, .95, -.4)), "rack": ((-2.5, 1.5, 2.1), (-2.6, .75, 3.3)), "cal": ((2.4, 1.55, -2.3), (3.0, 1.65, -3.4)), "clock": ((-3.0, 1.55, -2.35), (-4.6, 1.6, -2.3)), "cloth": ((3.2, 1.55, -2.0), (4.6, 1.6, -1.95)), "mat": ((0, 1.5, 2.2), (0, 0, 3.2)), "pots": ((-1.1, 1.2, 2.5), (-1.3, .7, 3.4))}
if "--preview" in sys.argv or "--breakdown" in sys.argv:
    stats()
    for o in bpy.data.objects:
        if o.get("live"): o.hide_render = False
    d = os.path.join(ROOT, "captures", "tmp", "w1-interior", "prev")
    groups = [a.split("=")[1].split(",") for a in sys.argv if a.startswith("--lights=")]
    groups = tuple(groups[0]) if groups else ("cool", "warm")
    only = [a[7:].split(",") for a in sys.argv if a.startswith("--only=")]
    for k, (c, t) in VIEWS.items():
        if only and k not in only[0]: continue
        if groups != ("cool", "warm") and k != "counter": continue
        for g in ("cool", "warm"):   # glows belong to one group
            for m in bpy.data.materials:
                if m.get("group") == g:
                    for nd in m.node_tree.nodes:
                        if nd.type == "EMISSION": nd.inputs[1].default_value = m["strength"] if g in groups else 0
        bpy.context.scene.world.node_tree.nodes["BG"].inputs[1].default_value = .55 if "cool" in groups else 0
        preview(os.path.join(d, f"shop_{k}{'' if len(groups) > 1 else '_' + groups[0]}.png"), T(*c), T(*t), 21, (1000, 562), 40, groups)
else:
    stats()
    tight.start([T(x, y, z) for x in (-4.1, -2.9, -1.4, 0, 1.4, 2.9, 4.1) for z in (-2.9, -2.35, -.7, .3, 2.3, 3.0) for y in (1.0, 1.6)] + [T(x, y, z) for x in (-3.2, -1, 1, 3.2) for y in (.7, 2.3) for z in (-1.0, 2.6)] + [T(-3, 1.6, 5.5), T(0, 1.6, 5.5), T(3, 1.6, 5.5), T(4.1, 2.4, 3.05), T(3.8, 1.5, -4), T(4.2, .6, -4.1)], ("noren",))
    for g, size, samples in (("room", 3072, 56), ("noren", 512, 64), ("counter", 2048, 56), ("wares", 2048, 72), ("shelves", 3072, 48), ("cold", 2048, 56)):
        ob = bake("game_shop", g, size, samples, 2, margin=.0012 if size > 2048 else .0018)
        ob["bake"] = g; ob.data.name = f"m_{g}"
    export_shop()
