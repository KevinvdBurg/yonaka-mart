"""The street of Yonaka Mart: the shop as a shell round the real interior, its tower, the street, the houses opposite and the land behind.
STREET coordinates: Blender (x, y, z) = three (x, -z, y). Shop and bedroom stand inside this shell with the offsets.
Shell: outside face at street z 2.8, back of the front wall at z 2.6. Holes: two windows, door with transom, bedroom window, round stair window.
Groups: front lanterns laundry tower props ground houses far. `bedpane` is a live curtain for when the bedroom itself is not drawn."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..")); sys.path.insert(0, os.path.dirname(__file__))
import game_bridge as GB
from build import *
import build as K
from yonaka import box, lathe, text, _bm
import green
from green import tube
from town_land import land
import town_kit
reset(11); sky("teal", "peach", .62, "indigo"); town_kit.init(); green.init((.53, -.63, .6))
town_kit.M["grass"] = town_kit.P("grass", "3c735a", scale=1.5, wear=0, grime=.3); town_kit.M["grass2"] = town_kit.P("grass2", "2f6655", scale=1.5, wear=0, grime=.3)   # cooler than the kit: this sun is orange, the grass has to meet that of the bridge and the hill
from town_kit import *
for n_, c_, k_ in (("far0", "2f6f80", .3), ("far1", "3f86a8", .22), ("far2", "5f9dc6", .16)): M[n_] = P(n_, c_, scale=k_, wear=0, grime=0, contrast=.8)       # three tones of distance, bluer and paler outwards: the evening sun turns them warm
W = 9.74                     # the shell: x -4.87..4.87 about the shop's middle, front face on local y=0 (street z 2.8), wall .2 thick
def shop(): return at(.35, -2.8, 0)
FT = .2
def crescent(bm):
    n = 26; a0 = math.radians(48); A = [(.27 * math.cos(a0 + (2 * math.pi - 2 * a0) * i / n), .27 * math.sin(a0 + (2 * math.pi - 2 * a0) * i / n)) for i in range(n + 1)]
    c = .16; r = math.hypot(A[0][0] - c, A[0][1]); b0 = math.atan2(A[0][1], A[0][0] - c); B = [(c + r * math.cos(b0 + (2 * math.pi - 2 * b0) * i / n), r * math.sin(b0 + (2 * math.pi - 2 * b0) * i / n)) for i in range(n + 1)]
    f = [[bm.verts.new((x, y, z)) for x, y in Q] for z in (0, .04) for Q in (A, B)]
    for i in range(n):
        for q in ((f[2][i], f[2][i + 1], f[3][i + 1], f[3][i]), (f[0][i], f[0][i + 1], f[2][i + 1], f[2][i]), (f[3][i], f[3][i + 1], f[1][i + 1], f[1][i])): bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

# ------------------------------------------------ the shop front
BAYS = [(-3.7, -1.45, 1.07, 2.47), (1.55, 4.05, 1.01, 2.47)]
with group("front"), shop():
    # the wall round the holes, .2 thick; the holes themselves stay empty
    for a, b in ((-4.87, -3.7), (-1.45, -.85), (.85, 1.55), (4.05, 4.87)): slab("cream", a, b, 0, FT, 0, 3.3, cuts=2)
    for a, b, s, t in BAYS: slab("wood", a, b, 0, FT, 0, s - .02); slab("wood", a, b, 0, FT, t, 3.3)
    slab("wood", -.85, .85, 0, FT, 2.33, 2.45); slab("wood", -.85, .85, 0, FT, 2.67, 3.3)
    for a, b, s, t in BAYS:
        c, w = (a + b) / 2, b - a; n = int(w / .112)
        for i in range(n):                      # glazed tiles below the glass, two courses and a border
            x = a + (i + .5) * w / n
            box("tl", (w / n - .012, .035, .2), M["teal" if (i * 7 + int(a * 3)) % 5 else "jade"], (x, -.012, s - .22), bevel=.012, wobble=.002)
            box("tl", (w / n - .012, .035, .3), M["teal" if (i * 5) % 7 else "jade"], (x, -.012, s - .485), bevel=.012, wobble=.002)
        box("skirt", (w, .06, s - .64), M["sdark"], (c, -.02, (s - .64) / 2), bevel=.012)
        box("sill", (w + .16, .34, .065), M["pale"], (c, -.02, s - .035), bevel=.018, cuts=3, wobble=.005)
        for x in (a - .035, b + .035): box("fr", (.11, .1, t - s + .1), M["dark"], (x, -.02, (s + t) / 2), bevel=.016, cuts=1, wobble=.004)
        box("fr", (w + .2, .1, .1), M["dark"], (c, -.02, t + .035), bevel=.016, cuts=2, wobble=.004)
    for x in (-4.77, -3.86, -1.3, 1.4, 4.21, 4.77): box("post", (.19, .16, 3.0), M["wood"], (x, -.03, 1.5), bevel=.022, cuts=2, wobble=.01); box("pf", (.27, .24, .2), M["stone"], (x, -.03, .14), bevel=.03, wobble=.008)
    # door case, transom frame and the step up from the pavement
    for s in (-1, 1): box("dc", (.13, .3, 2.6), M["dark"], (s * .9, .05, 1.42), bevel=.02, cuts=2, wobble=.005)
    for s in (-1, 1): box("pocket", (.055, .15, 2.24), M["dark"], (s * .838, .275, 1.12), bevel=.008, cuts=2, wobble=0)      # the leaves slide into this board: without it the pale end of the wall showed through their glass
    box("dh", (1.93, .3, .1), M["dark"], (0, .05, 2.39), bevel=.018, cuts=2, wobble=.005); box("dh", (1.98, .32, .1), M["dark"], (0, .05, 2.725), bevel=.018, cuts=2, wobble=.005)
    box("step", (2.1, .62, .16), M["stone"], (0, -.25, .07), bevel=.035, wobble=.012, cuts=3); box("mat", (1.3, .4, .025), M["verm"], (0, -.27, .158), wobble=.006, cuts=2, bevel=.008)
    for x in (-.45, -.15, .15, .45): box("mt", (.012, .4, .008), M["gold"], (x, -.27, .172), bevel=0)
    # end piers: a plaster panel, a tin number plate, a letter slot, a small electric meter
    with at(-4.32, -.02, 1.7): box("mb", (.3, .13, .4), M["slate"], bevel=.03); lathe("mg", [(.105, 0), (.11, .03), (.085, .055), (0, .06)], M["white"], (0, -.06, .05), (90, 0, 0), seg=18); box("mn", (.012, .01, .07), M["verm"], (.01, -.125, .07), (0, 25, 0), bevel=0); tube("mc", [(0, 0, .2), (0, .0, .9), (.1, .0, 1.2)], .018, M["iron"])
    with at(4.49, -.03, 1.62): box("np", (.17, .02, .3), M["blue"], bevel=.012); text("npt", ["四", "の", "二"], HIRA, .085, M["white"], (0, -.015, 0), vertical=True, depth=.003)
    # sign band: moon, lettering and the shop's three stripes
    box("fascia", (W + .36, .3, .95), M["cream"], (0, -.13, 3.27), bevel=.03, cuts=3, wobble=.012)
    box("signlit", (W + .02, .03, .62), signlit, (0, -.295, 3.35), bevel=0, wobble=0)
    for i, m in enumerate(("teal", "gold", "verm")): box("stripe", (W + .38, .05, .075), M[m], (0, -.3, 3.01 - i * .076), bevel=.01, wobble=.003, cuts=3)
    for i, ch in enumerate("夜中マート"): text("sg", ch, ROCK, .62, P("signink", "2f4673", wear=.2, grime=0), (-1.35 + i * .72, -.33, 3.35), depth=.03)
    K.put(_bm("moon", crescent), M["gold"], (-2.35, -.305, 3.35), (90, -25, 0))
    text("sg2", "よなか", HIRA, .18, M["verm"], (3.35, -.32, 3.47), depth=.012); text("sg3", "ひと晩中", HIRA, .21, M["teal"], (3.35, -.32, 3.22), depth=.012)
    for x in (-3.9, -1.3, 1.3, 3.9): tube("gn", [(x, -.2, 3.76), (x, -.45, 3.92), (x, -.62, 3.86)], .016, M["iron"], res=4); lathe("gs", [(.03, .09), (.11, 0), (.1, -.01), (0, .03)], M["jade"], (x, -.62, 3.77), (25, 0, 0), seg=14)
    # canopy
    with at(0, 0, 2.86):
        box("can", (W + .3, 1.0, .045), M["blue"], (0, -.6, 0), (7, 0, 0), wobble=.015, cuts=4)
        for i in range(int(W / .32) + 1): box("rib", (.035, 1.0, .03), M["blue"], (-W / 2 + i * .32, -.6, .035), (7, 0, 0), bevel=.008)
        box("lip", (W + .34, .05, .09), M["dark"], (0, -1.1, -.075), bevel=.014, cuts=3, wobble=.006)
        for i in range(8): tube("br", [(-4.55 + i * 1.3, -.06, -.42), (-4.55 + i * 1.3, -.75, -.05)], .022, M["dark"], res=4)
    # noren over the door
    tube("nrod", [(-.95, -.12, 2.36), (.95, -.12, 2.36)], .018, M["pale"], res=8)
    for i in range(4): box("nor", (.42, .014, .42), M["navy"], (-.66 + i * .44, -.12, 2.14 + R(-.006, .006)), (R(-4, 4), 0, 0), bevel=0, wobble=.022, cuts=3)
    for i, ch in enumerate("夜中"): text("nt", ch, YUJI, .34, M["white"], (-.22 + i * .44, -.165, 2.15), depth=.01)
    # posters on the outside of the frame and piers
    for x, z, w, h, m, t, tm in ((-3.42, 1.38, .36, .5, "red", "おでん", "white"), (-1.68, 1.32, .32, .42, "gold", "肉まん", "red"), (1.2, 1.75, .3, .46, "teal", "傘あり", "white"), (3.8, 1.34, .36, .5, "cream", "夜食", "red")):
        a = R(-3, 3); y = .11 if abs(x) > 1.4 else -.03
        box("ps", (w, .008, h), M[m], (x, y, z), (0, a, 0), bevel=0, wobble=.005, cuts=1); text("pt", list(t), YUSEI, h * .27, M[tm], (x, y - .008, z), (90, a, 0), vertical=True, depth=.002)
        for s in (-1, 1): box("tape", (.07, .006, .03), M["cream"], (x + s * w * .4, y - .006, z + h * .46), (0, 30 * s, 0), bevel=0)
    # the long sides and the back: boards below, plaster and posts above
    for s in (-1, 1):
        x0, x1 = (-4.87, -4.75) if s < 0 else (4.75, 4.87)
        slab("plaster", x0, x1, 0, 7.36, 0, 3.3, cuts=3)
        n = 34
        for i in range(n): box("bd", (.03, 7.3 / n - .008, 1.15 + R(-.01, .01)), M["char" if i % 4 else "dark"], (s * 4.88, .05 + (i + .5) * 7.3 / n, .6), bevel=.006, wobble=.003)
        box("br", (.07, 7.36, .07), M["pale"], (s * 4.89, 3.68, 1.2), bevel=.012, cuts=4, wobble=.006); box("br", (.08, 7.36, .13), M["dark"], (s * 4.88, 3.68, 2.75), bevel=.014, cuts=4, wobble=.008)
        for y in (.08, 1.9, 3.7, 5.5, 7.28): box("sp", (.09, .15, 3.2), M["dark"], (s * 4.88, y, 1.6), bevel=.016, cuts=2, wobble=.008)
    with at(-4.9, 2.8, 2.05, rz=-90): window(.9, .7, M["dark"], lit[1], nx=4, ny=2, thing="bottles", dark=M["ink"], hood=M["blue"])
    with at(4.9, 4.6, 2.05, rz=90): window(.8, .6, M["dark"], lit[0], nx=4, ny=2)
    for pts, r, m in (([(-4.98, 1.2, 3.2), (-4.98, 1.2, 1.4), (-4.98, 1.2, .1)], .05, "copper"), ([(4.98, .9, 3.2), (4.98, .9, .1)], .05, "copper"), ([(-4.96, 5.0, 2.6), (-4.96, 5.0, 1.0), (-4.96, 6.2, .95), (-4.96, 6.2, .1)], .035, "iron")): tube("pp", pts, r, M[m], res=8, resample=3)
    lathe("gas", [(.17, 0), (.18, .03), (.18, .62), (.13, .74), (.07, .77), (.07, .84), (0, .84)], M["slate"], (-5.2, 4.2, .02), seg=16); lathe("gas", [(.17, 0), (.18, .03), (.18, .62), (.13, .74), (.07, .77), (.07, .84), (0, .84)], M["jade"], (-5.2, 4.65, .02), seg=16)
    slab("plaster", -4.87, -.9, 7.33, 7.45, 0, 3.3)

with group("lanterns"), shop():
    for i, x in enumerate((-4.3, -2.35, 2.35, 4.3)): lantern(.2, .46, redlit if i in (1, 2) else paperlit, M["ink"], (x, -.9, 2.12), "夜食" if i in (1, 2) else "酒", M["ink"], .15)
with shop():
    # what the lit shop throws out through its openings, and the sign's own light
    for x, w, z, h, e in ((-2.57, 2.2, 1.75, 1.35, 52), (2.8, 2.45, 1.73, 1.4, 56), (0, 1.6, 1.3, 2.1, 46)): light("spill", "AREA", (x, .12, z), e, "ffb050", w, rot=(80, 0, 0), size_y=h)
    light("signL", "AREA", (0, -.42, 3.35), 46, "ffe2ae", 9.4, rot=(90, 0, 0), size_y=.6)
    for x, c in ((-4.3, "ffb45e"), (-2.35, "ff6a3c"), (2.35, "ff6a3c"), (4.3, "ffb45e")): light("lt", "POINT", (x, -1.2, 2.3), 9, c, .2)

# ------------------------------------------------ the tower of given rooms
def room(x, y, z, w, d, h, rz=0, ry=0, wall="plaster", tl="tile", rh=.9, wins=(), braces=True, rail=False, over=.35, turn=0, back=True):
    with at(x, y, z, rz=rz, ry=ry):
        box("rm", (w, d, h), M[wall], (0, 0, h / 2), bevel=.03, cuts=2, wobble=.02)
        f = -d / 2
        for sx in (-1, 1): box("cp", (.15, .15, h), M["dark"], (sx * (w / 2 - .03), f + .02, h / 2), bevel=.02); box("cp", (.15, .15, h), M["dark"], (sx * (w / 2 - .03), -f - .02, h / 2), bevel=.02)
        for zz in (.06, h - .06): box("hb", (w + .16, .13, .14), M["dark"], (0, f - .01, zz), bevel=.02, cuts=2, wobble=.012); box("hs", (.13, d + .1, .14), M["dark"], (w / 2 + .01, 0, zz)); box("hs", (.13, d + .1, .14), M["dark"], (-w / 2 - .01, 0, zz)); box("hb", (w + .16, .13, .14), M["dark"], (0, -f + .01, zz))
        if braces:
            with at(0, f + .03, 0): beam((-w / 2 + .1, .15), (-w / 2 + .5, h - .15), t=.09); beam((w / 2 - .1, .15), (w / 2 - .5, h - .15), t=.09)
        before = set(bpy.data.objects)
        for i, (wx, wz, ww, wh, kind, thing) in enumerate(wins):
            with at(wx, f - .015, wz): window(ww, wh, M["dark" if kind else "wood"], lit[(i + int(z * 3)) % 4], nx=3 if kind else 2, ny=4 if kind else 2, thing=thing, dark=M["ink"], hood=M["blue"] if not kind and ww > .7 else None)
        light("rl", "POINT", (0, f - .5, h * .55), 5, "ffa94d", .3)
        for sx in (-1, 1):
            with at(sx * (w / 2 + .015), 0, h * .55, rz=90 * sx): window(min(.7, d * .4), min(.7, h * .45), M["dark"], lit[(int(x * 5) + sx) % 4], dark=M["ink"])
        if back:       # the hill side is seen from the steps
            with at(w * .12, -f + .015, h * .55, rz=180): window(min(.8, w * .32), min(.7, h * .42), M["dark"], lit[int(z * 7) % 4], nx=3, ny=2, dark=M["ink"])
        # the wall is wobbled by up to 2 cm and came through the glass as a ragged dark shape: glass, and what stands behind it, move out
        for o in set(bpy.data.objects) - before:
            if o.type == "MESH" and o.name.split(".")[0] not in ("fr", "mu", "sill", "hood"): o.matrix_world = o.matrix_world @ Matrix.Translation((0, -.022, 0))
        if rail: balcony(w, f)
        with at(0, 0, h, rz=turn): gable(*((d, w) if turn else (w, d)), rh, M[tl], M["sdark"], M[wall], over=over, up=.16, boards=M["dark"])
BX0, BX1, BF, BB = -1.62, 3.32, 2.36, -4.4         # the bedroom house in street x and z: its walls clear the bedroom by a few centimetres
def drop(name, make, where=lambda p: True):
    """Run make(), then take out again those new objects of this name that would stand inside a room (no random calls are spent or saved by it)."""
    before = set(bpy.data.objects); make()
    for o in set(bpy.data.objects) - before:
        if o.name.split(".")[0] == name and where(o.matrix_world @ (sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices))): bpy.data.objects.remove(o)
def lift(make, z=5.9, back=3.6):
    """Run make(), then keep what it built behind street z -back, between the stairwell's walls, above the stairwell's ceiling (z)."""
    before = set(bpy.data.objects); make()
    for o in set(bpy.data.objects) - before:
        m = o.matrix_world; inv = m.inverted()
        for v in o.data.vertices:
            p = m @ v.co
            if p.y > back and -.6 < p.x < 5.2 and p.z < z + (p.z - 5.42) * .15: p.z = z + (p.z - 5.42) * .15; v.co = inv @ p
import build
build.LOD[0] = 1.3
with group("tower"):
    # roofs over the shop, left and right of the bedroom house, and the flat strip behind the sign
    for s, x0, x1 in ((-1, -4.72, BX0), (1, BX1, 5.42)):
        w = 7.1; run = (x1 - x0) + .2
        with at(x0 if s > 0 else x1, .95, 3.26, rz=s * 90): tiles(w, run, .85, M["tile"], M["dark"], up=.0)
        hi, lo = (x0, x1) if s > 0 else (x1, x0)
        for yy, front in ((4.42, False), (-2.55, True)):       # cheeks under the open ends
            q = [(hi, yy, 3.2), (lo, yy, 3.2), (lo, yy, 3.26), ((hi + lo) / 2, yy, 3.62), (hi, yy, 4.08)]; e = (0, 1, 2, 3, 4)
            GB.mesh("cheek", q, [e if (s > 0) == front else e[::-1]], M["plaster"])
    box("strip", (W, .45, .05), M["copper"], (.35, -2.47, 3.32), cuts=3, wobble=.006)
    # ---- the bedroom house. Four slabs leave the window hole; nothing stands inside the walls
    z0, z1 = 3.3, 5.42; f0, f1 = -BF - .12, -BF        # street z 2.48 .. 2.36
    hx0, hx1, hz0, hz1 = -.40, 1.10, 4.13, 5.01
    slab("plaster", BX0, hx0, f0, f1, z0, z1, cuts=2); slab("plaster", hx1, BX1, f0, f1, z0, z1, cuts=2); slab("plaster", hx0, hx1, f0, f1, z0, hz0); slab("plaster", hx0, hx1, f0, f1, hz1, z1)
    for x in (BX0 - .1, BX1): slab("plaster", x, x + .1, f0, -BB, z0, z1 + .1, cuts=2)
    with at((BX0 + BX1) / 2, f0, 0):
        w = BX1 - BX0 + .2
        for sx in (-1, 1): box("cp", (.17, .17, z1 - z0), M["dark"], (sx * (w / 2 - .02), .03, (z0 + z1) / 2), bevel=.022, cuts=2, wobble=.01)
        for zz in (z0 + .06, z1 - .07): box("hb", (w + .2, .13, .15), M["dark"], (0, -.01, zz), bevel=.02, cuts=3, wobble=.012)
        beam((-w / 2 + .12, z0 + .15), (-w / 2 + .62, z1 - .15), y=.0, t=.1); beam((w / 2 - .12, z0 + .15), (w / 2 - .62, z1 - .15), y=.0, t=.1)
        c = (hx0 + hx1) / 2 - (BX0 + BX1) / 2          # window case, its deep sill with pots, a little tiled hood
        for sx in (-1, 1): box("wf", (.09, .16, hz1 - hz0 + .16), M["wood"], (c + sx * .775, -.02, (hz0 + hz1) / 2), bevel=.014)
        box("wf", (1.75, .16, .08), M["wood"], (c, -.02, hz1 + .03), bevel=.014, cuts=1); box("wf", (1.85, .3, .06), M["wood"], (c, -.08, hz0 - .045), bevel=.014, cuts=2, wobble=.004)
        with at(c, -.03, hz1 + .16): tiles(1.95, .42, .17, M["blue"], M["dark"], pitch=.14, course=.15)
        for sx, m in ((-1, "teal"), (1, "teal")): box("sh", (.36, .035, .94), M[m], (c + sx * 1.02, -.07, (hz0 + hz1) / 2), (0, 0, sx * 7), bevel=.01); [box("sl", (.29, .02, .035), M["jade"], (c + sx * 1.02, -.095, hz0 + .1 + k * .1), (18, 0, sx * 7), bevel=.004) for k in range(8)]
        with at(1.62, -.015, 4.42): window(.66, .62, M["dark"], lit[1], nx=3, ny=2, thing="cat", dark=M["ink"])
        with at(-1.72, -.015, 4.45): window(.5, .8, M["dark"], lit[3], nx=2, ny=4)
        with at(0, 0, z0 + .02): drop("bk", lambda: balcony(w - .4, 0, .62))      # its brackets came through the shop's front wall, and behind the sign nobody saw them
    for sx, x in ((-1, BX0 - .1), (1, BX1 + .1)):
        for zz in (z0 + .06, z1): box("hs", (.13, -BB + BF + .2, .14), M["dark"], (x, -(BF + BB) / 2, zz), cuts=3, wobble=.01, bevel=.014)
        for yy in (-.6, 1.4, 4.35): box("cp", (.14, .15, z1 - z0), M["dark"], (x, yy, (z0 + z1) / 2), bevel=.014)
        with at(x + sx * .01, .2, 4.5, rz=90 * sx): window(.8, .75, M["dark"], lit[(sx + 1)], nx=3, ny=3, dark=M["ink"])
    with at((BX0 + BX1) / 2, -(BF + BB) / 2 - .06, z1): lift(lambda: gable(BX1 - BX0 + .2, BF - BB + .12, 1.75, M["blue"], M["sdark"], M["plaster"], over=.42, up=.16, boards=M["dark"]))      # the back eave hung into the top of the stairwell
    # ---- stairwell behind the shop: three walls and a tiled roof; a round hole for its window
    def round_wall(bm):
        cx, cz, r, n = .35, 4.90, .42, 32; x0, x1, a0, a1 = -.62, 5.22, 0, 6.0; y = 5.86
        ring = [(cx + r * math.cos(6.2832 * i / n), cz + r * math.sin(6.2832 * i / n)) for i in range(n)]
        def out(i):
            a = 6.2832 * i / n; c, s = math.cos(a), math.sin(a); k = min((x1 - cx if c > 0 else cx - x0) / max(abs(c), 1e-6), (a1 - cz if s > 0 else cz - a0) / max(abs(s), 1e-6)); return (cx + c * k, cz + s * k)
        for yy, flip in ((y + .12, False),):
            I = [bm.verts.new((x, yy, z)) for x, z in ring]; O = [bm.verts.new((*[p for p in (out(i)[0], yy, out(i)[1])],)) for i in range(n)]
            for i in range(n):
                j = (i + 1) % n; bm.faces.new((I[i], I[j], O[j], O[i]))      # towards the hill: it faced the stairwell, so from outside one looked through it at the raw boards within
            for (cxx, czz) in ((x0, a0), (x1, a0), (x0, a1), (x1, a1)):       # corners the rays cut off
                best = sorted(range(n), key=lambda i: (O[i].co.x - cxx) ** 2 + (O[i].co.z - czz) ** 2)[:2]
                v = bm.verts.new((cxx, yy, czz)); q = bm.faces.new((v, O[best[0]], O[best[1]])); q.normal_update()
                if q.normal.y < 0: q.normal_flip()
            J = [bm.verts.new((x, y, z)) for x, z in ring]
            for i in range(n): j = (i + 1) % n; bm.faces.new((I[i], I[j], J[j], J[i]))
    K.put(_bm("rw", round_wall), M["plaster"])
    lathe("ring", [(.41, -.03), (.52, -.03), (.53, .02), (.5, .05), (.41, .05)], M["dark"], (.35, 5.98, 4.9), (-90, 0, 0), seg=30, cap=False)
    slab("plaster", -.74, -.6, 4.5, 5.98, 0, 6.0); slab("plaster", 5.12, 5.24, 4.5, 5.98, 0, 6.0); slab("plaster", 3.4, 5.24, 4.4, 4.5, 3.2, 6.0)
    for x in (-.66, 1.6, 3.4, 5.16): box("cp", (.15, .1, 6.0), M["dark"], (x, 6.0, 3.0), bevel=.016, cuts=2, wobble=.01)
    for z in (2.9, 5.9): box("cp", (5.98, .1, .14), M["dark"], (2.25, 6.0, z), bevel=.016, cuts=3, wobble=.01)
    for i in range(26): box("bd", (5.7 / 26 - .01, .03, 1.2), M["char" if i % 4 else "dark"], (-.5 + (i + .5) * 5.7 / 26, 5.99, .62), bevel=.005)
    with at(2.25, 4.42, 6.0, rz=180): tiles(6.5, 1.95, .85, M["rust"], M["dark"])
    for s in (-1, 1): GB.mesh("cheek", [(2.25 + s * 2.98, 4.42, 5.95), (2.25 + s * 2.98, 5.98, 5.95), (2.25 + s * 2.98, 4.42, 6.8)], [(0, 1, 2) if s > 0 else (0, 2, 1)], M["plaster"])
    GB.mesh("cheekf", [(-.7, 4.42, 5.9), (5.22, 4.42, 5.9), (5.22, 4.42, 6.82), (-.7, 4.42, 6.82)], [(0, 1, 2, 3)], M["plaster"])
    slab("plaster", BX0 - .1, -.6, 4.36, 4.46, 3.2, z1 + .1)
    with quiet(91):      # the back that is lived with: timber frame, kitchen window, back door, a store, pipes, and a small paved yard behind the shop
        NY = 5.99
        with at(0, NY, 0, rz=180):       # local x runs the other way: x = -street x; its front looks at the hill
            for a, b in (((-1.5, 3.05), (-.7, 5.75)), ((-5.05, 3.05), (-4.35, 5.75))): beam(a, b, y=-.05, t=.1)
            box("cp", (5.9, .1, .12), M["dark"], (-2.25, -.03, 1.28), bevel=.014, cuts=3, wobble=.01)
            with at(-.55, -.03, 2.05): window(.95, .8, M["dark"], lit[2], nx=4, ny=2, thing="bottles", dark=M["ink"], hood=M["blue"])      # kitchen
            with at(-2.5, -.06, .1):       # back door
                box("bdr", (.92, .05, 1.95), M["wood"], (0, 0, .98), bevel=.01, cuts=1); [box("bdb", (.9, .03, .08), M["dark"], (0, -.035, z), bevel=.008) for z in (.3, 1.05, 1.8)]
                box("bdg", (.5, .02, .42), lit[1], (0, -.03, 1.42), bevel=0, wobble=0); box("bdm", (.03, .03, .44), M["dark"], (0, -.045, 1.42), bevel=0); lathe("bdk", [(0, 0), (.03, .01), (.03, .03), (0, .045)], M["copper"], (.36, -.03, .95), (90, 0, 0), seg=10)
                for sx in (-1, 1): box("bdf", (.1, .13, 2.1), M["dark"], (sx * .51, 0, 1.0), bevel=.014, cuts=1, wobble=.005); tube("bds", [(sx * .56, .02, 1.95), (sx * .56, -.5, 2.27)], .03, M["dark"], res=5, resample=1)
                box("bstep", (1.15, .42, .2), M["stone"], (0, -.24, -.02), bevel=.035, wobble=.012, cuts=1)
            with at(-2.5, -.02, 2.33): tiles(1.45, .62, .24, M["rust"], M["dark"], pitch=.2, course=.2)
            with at(-4.25, -.05, .1):       # store: two plank doors on iron, a bar across
                for sx in (-1, 1):
                    for k in range(4): box("sdr", (.17, .045, 1.8 + R(-.01, .01)), M["pale" if (k + sx) % 3 else "wood"], (sx * (.1 + k * .175), 0, .95), bevel=.008, wobble=.004)
                    for z in (.4, 1.5): box("sdi", (.5, .02, .05), M["iron"], (sx * .45, -.03, z), bevel=.005)
                box("sdb", (.8, .05, .08), M["dark"], (0, -.06, .98), (0, 2, 0), bevel=.01); box("sdh", (1.65, .14, .12), M["dark"], (0, 0, 1.92), bevel=.014); [box("sdp", (.1, .13, 1.95), M["dark"], (sx * .78, 0, .95), bevel=.014) for sx in (-1, 1)]
            tube("gut", [(-5.45, -.5, 5.86), (-2.2, -.5, 5.83), (.9, -.5, 5.8)], .06, M["copper"], res=6, resample=2); tube("pp", [(.55, -.5, 5.78), (.55, -.1, 5.5), (.55, -.09, 2.8), (.55, -.09, .15)], .045, M["copper"], res=7, resample=2)
            box("fas", (6.6, .05, .17), M["dark"], (-2.25, -.46, 5.95), bevel=.012, cuts=3, wobble=.006)
        for sx in (-1, 1): tube("barge", [(2.25 + sx * 3.24, 4.4, 6.84), (2.25 + sx * 3.24, 6.4, 5.97)], .075, M["dark"], res=4, resample=1)
        # west face of the stairwell: posts, rails, one small warm window
        with at(-.745, 5.24, 0, rz=-90):
            for x in (-.67, .67): box("cp", (.14, .09, 5.95), M["dark"], (x, -.02, 2.98), bevel=.014, cuts=2, wobble=.01)
            for z in (1.28, 3.0, 5.88): box("cp", (1.45, .09, .13), M["dark"], (0, -.02, z), bevel=.014, cuts=1, wobble=.008)
            beam((-.55, 3.1), (.55, 5.75), y=-.03, t=.1)
            for i in range(8): box("bd", (.165, .03, 1.2), M["char" if i % 3 else "dark"], (-.6 + i * .172, -.015, .62), bevel=.005)
            with at(0, -.02, 2.15): window(.62, .62, M["dark"], lit[0], nx=2, ny=2, thing="plant", dark=M["ink"], hood=M["blue"])
        # the shop's own back wall below its roof
        with at(0, 4.65, 0, rz=180):
            for x in (.72, 2.0, 3.2, 4.42): box("cp", (.13, .1, 3.2), M["dark"], (x, -.03, 1.6), bevel=.014, cuts=1, wobble=.008)
            for z in (1.2, 3.12): box("cp", (3.9, .1, .12), M["dark"], (2.57, -.03, z), bevel=.014, cuts=2, wobble=.008)
            for i in range(20): box("bd", (.185, .03, 1.15), M["char" if i % 4 else "dark"], (.75 + i * .192, -.012, .6), bevel=.005)
            with at(2.6, -.03, 2.05): window(.85, .75, M["dark"], lit[1], nx=3, ny=2, thing="bottles", dark=M["ink"], hood=M["blue"])
            tube("rod", [(1.0, -.62, 2.42), (4.3, -.62, 2.46)], .024, M["pale"], res=6, resample=1); [tube("rodb", [(x, -.02, 2.62), (x, -.64, 2.4)], .016, M["iron"], res=4, resample=1) for x in (1.15, 4.15)]
            for x, w, h, m in ((1.55, .34, .7, "white"), (2.0, .34, .62, "jade"), (3.4, .36, .72, "cream"), (3.85, .32, .6, "navy")): box("cl", (w, .014, h), M[m], (x, -.63, 2.43 - h / 2), (R(-4, 4), 0, R(-4, 4)), bevel=0, wobble=.035, cuts=3)
            for k, (x, z, m) in enumerate(((1.15, 0, "verm"), (1.66, 0, "blue"), (1.2, .3, "blue"))):       # crates of empties
                with at(x, -.32, .06 + z, rz=R(-5, 5)):
                    for q in (-1, 1): box("cr", (.46, .02, .26), M[m], (0, q * .16, .13), bevel=.006); box("cr", (.02, .32, .26), M[m], (q * .22, 0, .13), bevel=.006)
                    box("cr", (.44, .32, .02), M[m], (0, 0, .01), bevel=0)
                    if k: [lathe("btl", [(.034, 0), (.034, .2), (.013, .27), (.015, .31), (0, .31)], M["teal" if (a + b) % 2 else "jade"], (-.14 + a * .14, -.07 + b * .14, .03), seg=7) for a in range(3) for b in range(2)]
            lathe("bkt", [(.12, 0), (.15, .24), (.16, .25), (.14, .25), (.12, .03), (0, .03)], M["iron"], (2.35, -.4, .05), seg=14)
        pot(-3.7, 5.0, .05, .17, "rust", 60, .08); pot(-4.1, 4.95, .05, .13, "teal", 50, .07, "spear")
        for z in (4.72, 5.2, 5.68):
            x = -4.2
            while x < -.8: w = min(R(.5, .75), -.76 - x); w = -.76 - x if -.76 - x - w < .25 else w; plate("pv", [(x, -z - .47), (x + w, -z - .47), (x + w, -z), (x, -z)], .06 + R(-.008, .006), .3, "stone" if R(0, 1) < .75 else "sdark", .012, .022, .8); x += w
        # boards along the open ends of the shop's roofs
        for hi, lo in ((BX0, -4.72), (BX1, 5.42)): tube("barge", [(lo - (.1 if lo < 0 else -.1), 4.5, 3.24), ((hi + lo) / 2, 4.5, 3.64), (hi, 4.5, 4.12)], .07, M["dark"], res=4, resample=2)
        light("kitch", "POINT", (.55, 6.5, 2.0), 7, "ffb45e", .12); light("bdl", "POINT", (2.5, 6.45, 1.7), 6, "ffb45e", .1); light("yardl", "POINT", (-2.6, 5.15, 2.0), 7, "ffb45e", .12)
    # small rooms either side of the bedroom, standing on the shop roof
    room(-3.15, .1, 3.62, 2.3, 2.5, 1.95, rz=3, ry=-1.4, wall="cream", tl="rust", rh=.85, turn=90, wins=((-.5, 1.05, .6, .85, 1, "plant"), (.42, 1.05, .75, .85, 0, "bottles")))
    room(4.47, .9, 3.6, 1.7, 2.0, 1.7, rz=-5, ry=2, wall="wood", tl="tile", rh=.7, braces=False, wins=((0, .95, .85, .8, 0, "plant"),))
    # and everything that grew on top, one roof higher than the bedroom's
    with at(.75, -2.05, .55):
        room(-.35, 2.9, 6.1, 2.9, 2.3, 1.95, rz=-5, ry=1.8, wall="cream", tl="tile", rh=.85, turn=90, wins=((-.55, 1.0, 1.0, .9, 0, "plant"), (.75, 1.05, .55, .85, 1, None)))
        drop("bk", lambda: room(2.55, 2.4, 5.95, 1.7, 1.7, 1.55, rz=8, ry=3.5, wall="wood", tl="blue", rh=.7, rail=True, braces=False, wins=((0, .85, .8, .75, 0, "bottles"),)), lambda p: p.x < 3)      # that bracket ended in the bedroom's ceiling
        room(-2.95, 2.7, 5.75, 1.55, 1.6, 1.45, rz=12, ry=-4, wall="wood", tl="rust", rh=.7, braces=False, wins=((0, .8, .7, .7, 1, None),))
        room(.35, 2.8, 8.75, 2.1, 1.8, 1.6, rz=6, ry=-2.2, tl="blue", rh=.8, rail=True, wins=((-.45, .85, .65, .75, 1, None), (.45, .85, .6, .7, 0, "cat")))
        room(-.15, 2.8, 11.0, 1.35, 1.3, 1.2, rz=-7, ry=2.8, wall="wood", tl="tile", rh=.7, braces=False, turn=90, wins=((0, .65, .6, .6, 0, None),), over=.28)
        with at(-.05, 2.7, 12.78, ry=1.5):         # shrine and torii at the very top
            box("sb", (.8, .7, .1), M["stone"], (0, 0, 0)); box("sh", (.36, .32, .36), M["wood"], (0, .1, .25))
            with at(0, .1, .43): gable(.36, .32, .24, M["copper"], M["gold"], M["wood"], over=.12, up=.06, pitch=.1, course=.1)
            for s in (-1, 1): lathe("tp", [(.045, 0), (.036, .72), (0, .72)], M["verm"], (s * .27, -.24, .04), (0, -s * 3, 0), seg=10)
            box("t1", (.86, .09, .075), M["verm"], (0, -.24, .8), cuts=3, wobble=.012); box("t2", (.68, .06, .05), M["verm"], (0, -.24, .64))
        for x, y, z, a, t, m, tm in ((1.02, 1.25, 7.1, -5, "夢", "verm", "cream"),):
            with at(x, y, z, ry=a): box("hs", (.4, .07, .42 * len(t) + .1), M[m], (0, 0, 0), bevel=.015); text("ht", list(t), YUJI, .36, M[tm], (0, -.045, 0), vertical=True, depth=.008); tube("hr", [(-.05, 0, .21 * len(t) + .02), (-.05, 0, .21 * len(t) + .2)], .015, M["iron"])
        for x0, x1, y, z, n in ((-1.8, 1.7, .95, 6.45, 9), (-.9, 1.6, 1.1, 9.05, 7)):
            for i in range(n): t = i / (n - 1); lathe("fairy", [(0, -.05), (.05, -.02), (.055, .03), (.02, .07), (0, .07)], lit[i % 3], (x0 + (x1 - x0) * t, y, z - .28 * math.sin(math.pi * t)), seg=10)
            tube("fl", [(x0 + (x1 - x0) * t / 6, y, z + .08 - .28 * math.sin(math.pi * t / 6)) for t in range(7)], .009, M["ink"])
        for pts, r, m in (([(1.3, 1.65, 6.2), (1.45, 1.5, 6.9), (1.2, 1.6, 7.6), (1.5, 1.8, 8.9)], .05, "copper"), ([(-1.75, 1.6, 6.4), (-1.9, 1.5, 7.6), (-1.1, 1.7, 8.7), (-1.0, 1.8, 10.0)], .055, "iron"), ([(3.4, 1.8, 5.2), (3.7, 1.6, 6.0), (3.6, 1.8, 7.9)], .06, "rust")):
            tube("pipe", pts, r, M[m]); [lathe("fl", [(r * 1.5, -.03), (r * 1.6, 0), (r * 1.5, .03)], M["iron"], p, seg=12) for p in pts[1:-1]]
        lathe("tank", [(.42, 0), (.46, .06), (.46, .8), (.4, .92), (0, 1.02)], M["jade"], (-2.95, 3.9, 5.0), (0, -5, 0), seg=22); [lathe("tb", [(.475, z - .02), (.485, z), (.475, z + .02)], M["iron"], (-2.95, 3.9, 5.0), (0, -5, 0), seg=22) for z in (.2, .5, .75)]
        lathe("chim", [(.17, 0), (.15, 1.5), (.2, 1.52), (.2, 1.66), (.13, 1.66), (.13, 1.5)], M["rust"], (1.55, 3.1, 7.9), (0, 4, 0), seg=14); lathe("chc", [(.3, 0), (.02, .16), (0, .16)], M["iron"], (1.66, 3.1, 9.68), (0, 7, 0), seg=12)
        tube("ant", [(1.1, 3, 10.9), (1.15, 3, 12.4)], .02, M["iron"]); [tube("an", [(1.15 - .3 + i * .05, 3, 11.7 + i * .2), (1.15 + .3 - i * .05, 3, 11.7 + i * .2)], .012, M["iron"]) for i in range(4)]
        for x, z in ((-2.9, 5.6), (2.9, 5.8)): tube("sup", [(x * (.9 if x > 0 else .82), 1.5, z - 1.4), (x, 1.5, z)], .075, M["dark"])
    for x, y, z, a, t, m, tm in ((-4.42, -1.35, 4.75, 0, "古書", "cream", "ink"), (5.42, -.35, 4.55, 3, "修理", "jade", "white")):
        with at(x, y, z, ry=a): box("hs", (.4, .07, .42 * len(t) + .1), M[m], (0, 0, 0), bevel=.015); text("ht", list(t), YUJI, .36, M[tm], (0, -.045, 0), vertical=True, depth=.008); tube("hr", [(-.05, 0, .21 * len(t) + .02), (.15, .1, .21 * len(t) + .2)], .015, M["iron"])
    # ladder from the balcony's boards to lean on the front edge of the bedroom house's eave, wholly in front of the bedroom (street z 2.9 to 3.0)
    foot, head = Vector((3.2, -2.985, 3.338)), Vector((3.05, -2.868, 5.75))
    for s in (-.17, .17): tube("ld", [(foot.x + s, foot.y, foot.z), (head.x + s, head.y, head.z)], .022, M["wood"])
    for i in range(9): p = foot.lerp(head, i / 10 + .09); tube("rg", [(p.x - .17, p.y, p.z), (p.x + .17, p.y, p.z)], .017, M["wood"])
    box("ac", (.75, .3, .5), M["white"], (4.35, -.5, 4.0), bevel=.03); lathe("fan", [(0, 0), (.18, 0), (.2, .02), (.18, .04), (0, .04)], M["iron"], (4.25, -.66, 4.0), (90, 0, 0), seg=18)
    for x, y, z, r, k in ((-1.3, -2.9, 3.5, .17, "round"), (1.75, -2.92, 3.5, .13, "tall"), (2.3, -2.9, 3.5, .17, "low"), (-3.9, -1.5, 3.44, .22, "round"), (.9, -.3, 9.6, .19, "round")): green.plant((x, y, z), r, k, .07)
    with at(-1.05, -2.62, 4.35): box("rsb", (.42, .06, .5), M["pale"]); text("rs", "宿", YUJI, .36, M["ink"], (0, -.045, 0), depth=.01)
light("bedl", "POINT", (.35, -2.95, 4.6), 5, "ffa94d", .3)

HOOK = 5.95
with group("laundry"):      # across the gable of the bedroom house, above its window and clear of the view from the night post (tower rooms)
    tube("line", [(-1.0, -3.04, HOOK), (.85, -3.08, HOOK - .09), (2.7, -3.04, HOOK)], .01, M["dark"])
    for t, w, h, m in ((.1, .42, .56, "white"), (.27, .5, .5, "pink"), (.46, .36, .64, "navy"), (.65, .5, .55, "cream"), (.87, .4, .58, "jade")):
        box("cl", (w, .012, h), M[m], (-1.0 + 3.7 * t, -3.06, HOOK - .07 - h / 2), (R(-3, 3), R(-2, 2), R(-5, 5)), bevel=0, wobble=.05, cuts=5)

# ------------------------------------------------ street
KN, KS = 4.5, 12.25       # kerb lines, street z: ours and the far one
import ground as GR
road_edge = GR.road_edge
def road_end(z, side):
    """Where the asphalt breaks off, street x: bitten away in big and small pieces."""
    q = noise.noise(Vector((z * .9, side * 7, 3))) * .3 + noise.noise(Vector((z * 3.1, side * 5, 8))) * .2 + noise.noise(Vector((z * 8, side, 2))) * .07
    return (-9.42 if side < 0 else 10.95) + side * q
with group("ground"):
    def g(bm):
        nx, ny = 122, 62; v = []
        for i in range(nx + 1):
            row = []
            for j in range(ny + 1):
                u, t = i / nx, j / ny; x = -9.4 + 20.35 * u; zc = 8.4 + (t - .5) * 3.4
                for _ in range(3): n, s = road_edge(x); z = n - .1 + (s - n + .2) * t; a, b = road_end(z, -1), road_end(z, 1); x = -9.4 + 20.35 * u + (a + 9.4) * max(0, 1 - u * 14) ** 1.5 + (b - 10.95) * max(0, 1 - (1 - u) * 14) ** 1.5
                h = noise.noise(Vector((x * .35, -z * .35, 0))) * .025 - .01; worn = max(0, 1 - u * 60) + max(0, 1 - (1 - u) * 60)
                row.append(bm.verts.new((x, -z, h - .05 * worn)))        # the broken rim leans down into the gravel instead of ending in a lip
            v.append(row)
        for i in range(nx):
            for j in range(ny): fc = bm.faces.new((v[i][j], v[i][j + 1], v[i + 1][j + 1], v[i + 1][j])); fc.smooth = True
    K.put(_bm("road", g), M["asphalt"])
    for x, z, w, d, a in ((3.4, 6.2, 1.5, .9, 4), (-3.9, 10.2, 1.1, 1.9, -6), (5.2, 10.6, .8, .8, 12), (-5.0, 5.9, 2.2, .5, 1)):     # tar patches of old repairs
        dice_only(lambda: box("patch", (w, d, .012), M["tar"], (x, -z, .006 + noise.noise(Vector((x * .35, -z * .35, 0))) * .025), (0, 0, a), bevel=.004, cuts=3, wobble=.03))      # plates with ruled edges once lay here; the wet in places.ts pools there instead
PX = 7.1        # the pole: beside the lane, so that neither it nor its wires cross the tower's workshop (street x 3.4..6.4, z up to 1.6)
def plant_row(items):
    for a in items: pot(*a)

build.LOD[0] = 1.0
with group("props"):
    TOP = .08
    paving(-5.95, 5.95, 2.84, KN - .1, TOP); kerb([(-5.95, KN), (6.1, KN)], TOP + .015, cut=((-.8, 1.5),))
    kerb([(6.1, KN), (6.9, KN + .02), (7.7, 4.95), (8.6, 5.75), (9.5, 6.65), (10.4, 7.0)], TOP + .015); dice_only(lambda: (kerb([(-8.3, 5.0), (-7.4, 4.62), (-6.6, KN), (-5.95, KN)], TOP + .015), paving(-8.2, -5.95, 2.4, KN - .1, TOP, "stone", .7)))
    paving(5.95, 8.6, 2.3, KN - .1, TOP, "gravel", .7); gutter(-5.9, 6.2, KN + .24)
    dice_only(lambda: kerb([(-9.4, 10.0), (-8.7, 10.5), (-7.9, 11.3), (-7.1, 12.0), (-6.4, KS)], TOP + .015, cut=((-1.5, 1.5),)))
    paving(-8.4, 9.2, KS + .1, 13.75, TOP); kerb([(-6.4, KS), (6.6, KS), (7.6, 11.95), (8.5, 11.2), (9.5, 10.3), (10.4, 10.0)], TOP + .015, cut=((-1.5, 1.5),)); gutter(-6.4, 6.6, KS - .24)
    with GR.quiet(63):          # the west end: one kerb along the asphalt on both sides, whose last stones turn in and go down; paving that thins out stone by stone; broken asphalt and gravel in the grass
        xs = [-5.95 - .08 * i for i in range(43)]; north = [(x, road_edge(x)[0]) for x in xs] + [(-9.42, 7.5), (-9.46, 7.72)]; south = [(x, road_edge(x)[1]) for x in xs if x <= -6.4] + [(-9.42, 9.8), (-9.46, 9.58)]
        kerb_run(north, TOP + .015, sink=2); kerb_run(south, TOP + .015, sink=2)
        out_ = [-8.35, -8.05, -8.5, -8.15, -8.55, -8.3, -8.75, -8.6, -9.0]
        for j in range(9):
            za, zb = 2.4 + j * .5, 2.9 + j * .5; x = -5.95; first = R(.35, .7) if j else .7
            while x > out_[j] + .2:
                w = first if x == -5.95 else R(.52, .74); xa = max(x - w, out_[j]); q = [(xa, za), (x, za), (x, zb), (xa, zb)]; left = xa - out_[j]; x = xa
                if j >= 4 or zb > KN - .1:
                    for xx in (xa, (xa + q[1][0]) / 2, q[1][0]):          # cut to the kerb, whose line lies on that side
                        n = road_edge(xx)[0]; g_ = (road_edge(xx + .05)[0] - road_edge(xx - .05)[0]) / .1; L = math.hypot(g_, 1); q = cut_off(q, g_ / L, -1 / L, (g_ * xx - n) / L + .125) if len(q) > 2 else q
                if len(q) < 3 or (j > 5 and R(0, 1) < .25): continue
                plate("pv", q, TOP + R(-.005, .005) - (.03 if left < .1 else .012 if left < .7 else 0), .13, "stone" if R(0, 1) < .8 else "sdark", .012, .022, .5)
        def crumb(x, z, r, y, m="asphalt"):          # a broken piece, flat, five or six sides
            n = random.choice((5, 6)); a0 = R(0, 6); plate("bit", [(x + r * R(.75, 1.1) * math.cos(a0 + 6.283 * i / n), z + r * R(.75, 1.1) * math.sin(a0 + 6.283 * i / n)) for i in range(n)], y, .06, m, 0, .008, 3, .015)
        bits = []
        for _ in range(400):
            z = R(7.55, 9.75); r = R(.04, .17); x = road_end(z, -1) - r * 1.1 - abs(random.gauss(0, .22)) - .01
            if (abs(z - 8.55) < .82 and x - r < -9.5) or any(math.hypot(x - a, z - b) < r + c + .03 for a, b, c in bits) or any(math.hypot(x + 9.75, z - q) < r + .16 for q in (7.55, 8.55, 9.5)): continue
            bits.append((x, z, r))
            if len(bits) > 34: break
        for x, z, r in bits: crumb(x, z, r, .012 + R(0, .012))
        k = 0
        while k < 230:          # gravel: along the broken end, and in the strip outside the kerb
            if k % 3: z = R(7.4, 9.9); x = road_end(z, -1) - abs(random.gauss(0, .3)) + .06
            else: x = R(-9.4, -7.2); z = road_edge(x)[1] + .2 + abs(random.gauss(0, .16)) if k % 2 else road_edge(x)[0] - .16 - abs(random.gauss(0, .14))
            k += 1
            if x < -9.5 and abs(z - 8.55) < .72: continue
            GB.rock((x, -z, .0), R(.014, .038), M["stone" if R(0, 1) < .6 else "sdark"], (1, 1, .7), 1)
    lathe("mh", [(0, .012), (.3, .012), (.31, .004), (.34, .004), (.345, -.02)], M["iron"], (-2.2, -8.7, .0), seg=30); [box("mr", (.03, .4 - abs(k) * .06, .006), M["ink"], (-2.2 + k * .075, -8.7, .014), bevel=0) for k in range(-3, 4)]
    with at(-7.45, -2.85, TOP, rz=6): vending()
    pillar_box(4.86, 3.36); utility_pole(PX, 4.05)
    with at(5.95, -4.05, TOP):      # where the pole stood: the street's fire barrel with its buckets
        lathe("fb", [(.17, 0), (.2, .06), (.215, .35), (.2, .66), (.205, .68), (.18, .68), (.17, .58), (0, .58)], M["wood"], seg=18); [lathe("fbh", [(q, z_), (q + .012, z_ + .01), (q + .012, z_ + .045), (q, z_ + .055)], M["iron"], seg=18, cap=False) for q, z_ in ((.203, .1), (.206, .5))]
        box("fbt", (.13, .012, .3), M["cream"], (0, -.218, .32), bevel=.004); box("fbl", (.42, .3, .025), M["dark"], (0, .02, .69), (0, 2, 4), bevel=.008)
        lathe("fbb", [(.075, 0), (.1, .17), (.105, .175), (.09, .17), (.065, .02), (0, .02)], M["red"], (-.05, .02, .705), seg=16); tube("fbw", [(-.15, .02, .87), (-.05, -.01, .97), (.05, .02, .87)], .006, M["iron"], res=4)
    with shop():
        with at(1.2, -.42, TOP):      # umbrella stand
            lathe("us", [(.15, 0), (.175, .015), (.18, .06), (.165, .1), (.185, .46), (.2, .48), (.2, .51), (.165, .51), (.15, .06), (0, .05)], M["copper"], seg=20)
            for i, m in enumerate(("verm", "teal", "gold", "navy")): a = i * 1.6 + .4; c, s = math.cos(a), math.sin(a); tube("um", [(c * .03, s * .03, .08), (c * .07, s * .06, .4), (c * .12, s * .1, .74)], .036, M[m], radii=[.3, .9, 1.15], res=8); tube("uh", [(c * .12, s * .1, .72), (c * .15, s * .12, .9), (c * .2, s * .12, .95), (c * .25, s * .12, .92), (c * .25, s * .12, .87)], .012, M["dark"], res=4)
        for x, y, z, a in ((3.1, -.45, TOP, 5), (3.68, -.42, TOP, -8), (3.36, -.43, TOP + .32, 12)):       # crates of empties
            with at(x, y, z, rz=a):
                for zz in (.05, .16, .27):
                    for s in (-1, 1): box("cr", (.5, .018, .08), M["pale"], (0, s * .17, zz), bevel=.008, wobble=.003); box("cr", (.018, .34, .08), M["pale"], (s * .245, 0, zz), bevel=.008, wobble=.003)
                for sx in (-1, 1):
                    for sy in (-1, 1): box("cc", (.035, .035, .32), M["wood"], (sx * .22, sy * .145, .16), bevel=.005)
                box("cb", (.48, .32, .02), M["wood"], (0, 0, .02)); text("ct", "酒", YUJI, .15, M["verm"], (0, -.182, .16), depth=.002)
                for k in range(8): lathe("cbt", [(.034, 0), (.036, .01), (.036, .17), (.03, .21), (.014, .26), (.0135, .31), (.017, .312), (.017, .335), (0, .337)], M["leaf0" if k % 3 else "rust"], (-.17 + (k % 4) * .113, -.07 + (k // 4) * .14, .03), seg=12)
        with at(2.05, -1.02, TOP, rz=-12):       # sandwich board
            for s in (-1, 1):
                with at(0, s * .13, .43, rx=s * 14):
                    for x in (-.27, .27): box("sbd", (.045, .03, .88), M["dark"], (x, 0, 0), bevel=.01)
                    for z in (-.33, .42): box("sbd", (.54, .03, .045), M["dark"], (0, 0, z), bevel=.01)
                    box("sbf", (.5, .014, .74), M["leaf0"], (0, 0, .045), bevel=0)
            with at(0, -.15, .47, rx=-14): text("sbt", ["本日の", "おでん"], YUSEI, .13, M["white"], (0, -.002, .16), vertical=True, depth=.002); text("sbu", "大根 玉子", YUSEI, .08, M["gold"], (0, -.002, -.2), depth=.002); lathe("sbo", [(0, 0), (.05, 0), (0, .003)], M["cream"], (-.14, -.004, -.02), (90, 0, 0), seg=14)
            tube("chn", [(-.28, -.12, .3), (-.28, 0, .24), (-.28, .12, .3)], .006, M["iron"], res=4)
        plant_row(((-4.35, -.36, TOP, .23, "rust", 90, .1, "bush"), (-3.85, -.3, TOP, .16, "teal", 70, .08, "bush"), (4.3, -.95, TOP, .2, "navy", 70, .09, "spear"), (-1.17, -.3, TOP, .15, "rust", 60, .08, "spear"), (4.72, -.2, TOP, .16, "copper", 60, .08, "bush")))
        # bicycle against the tiles
        with at(-2.6, -.44, TOP, rx=4):          # on its side stand, leaning out into the street: grip and sill are 5 cm apart
            tube("std", [(-.17, -.02, .3), (-.2, -.2, .02), (-.25, -.215, .012)], .011, M["iron"], res=6)
            for x in (-.52, .52):
                tube("wh", [(x + .305 * math.cos(a * math.pi / 12), 0, .325 + .305 * math.sin(a * math.pi / 12)) for a in range(25)], .019, M["ink"], res=8, resample=2); tube("rim", [(x + .283 * math.cos(a * math.pi / 12), 0, .325 + .283 * math.sin(a * math.pi / 12)) for a in range(25)], .008, M["stone"], res=4, resample=2)
                for a in range(12): tube("sp", [(x, .02 * (-1) ** a, .325), (x + .28 * math.cos(a * math.pi / 6), 0, .325 + .28 * math.sin(a * math.pi / 6))], .0025, M["stone"], res=4)
                lathe("hub", [(0, -.045), (.02, -.04), (.014, 0), (.02, .04), (0, .045)], M["iron"], (x, 0, .325), (90, 0, 0), seg=10)
                tube("mud", [(x + .34 * math.cos(a), 0, .325 + .34 * math.sin(a)) for a in ([.35, .8, 1.3, 1.8, 2.3, 2.8] if x > 0 else [.7, 1.2, 1.7, 2.2, 2.7, 3.2])], .02, M["jade"], res=4, resample=3)
            for a, b in (((-.52, .325), (-.17, .76)), ((-.17, .72), (.37, .78)), ((-.05, .31), (.38, .7)), ((-.05, .31), (-.2, .86)), ((-.52, .325), (-.05, .31)), ((.52, .325), (.35, .98))): tube("bf", [(a[0], 0, a[1]), (b[0], 0, b[1])], .019, M["jade"], res=8)
            lathe("chr", [(0, -.012), (.085, -.01), (.09, 0), (.085, .01), (0, .012)], M["iron"], (-.05, -.05, .31), (90, 0, 0), seg=18); box("crk", (.17, .02, .025), M["iron"], (0, -.075, .25), (0, 38, 0), bevel=.005); box("ped", (.09, .09, .022), M["ink"], (.07, -.12, .2), bevel=.006)
            lathe("st", [(0, -.02), (.05, -.015), (.075, .01), (.06, .035), (0, .04)], M["dark"], (-.21, 0, .88), seg=14); tube("hb", [(.18, -.25, .99), (.33, -.2, 1.03), (.35, 0, 1.0), (.33, .2, 1.03), (.18, .25, .99)], .012, M["stone"], res=8); [tube("grip", [(.17, s * .25, .987), (.26, s * .24, 1.01)], .018, M["dark"], res=8) for s in (-1, 1)]
            lathe("lampb", [(0, -.05), (.045, -.03), (.055, .03), (.05, .04), (0, .045)], M["stone"], (.5, 0, .85), (0, 90, 0), seg=12)
            with at(.6, 0, .78):           # wicker basket
                for k in range(5): z = k * .045; q = .11 + z * .22; tube("wk", [(-q, -q * 1.2, z), (q, -q * 1.2, z), (q, q * 1.2, z), (-q, q * 1.2, z), (-q, -q * 1.2, z)], .009, M["pale"], res=4, resample=1) if False else [box("wk", (2 * q, .012, .03), M["pale"], (0, s * q * 1.2, z), bevel=.004) for s in (-1, 1)] + [box("wk", (.012, 2.4 * q, .03), M["pale"], (s * q, 0, z), bevel=.004) for s in (-1, 1)]
                box("wb", (.22, .27, .012), M["pale"], (0, 0, -.015))
    WX, WZ = -9.15, 12.1          # where the wires over the road come down: a second pole beside the far paving
    with GR.quiet(64): utility_pole(WX, WZ, lamp=0, name=None, tr=False)
    # Ground of our own where only the wide coarse sheet lay, 14 cm down: round the second pole by the bamboo, behind the post box, at the foot of the stairs.
    YARD = green.painted_ground("yardground", **GR.LANE)
    def yard_sheet(x0, x1, z0, z1, h, w, step=.14):
        ob = GB.grid("yard", x0, x1, -z1, -z0, step, lambda x, y: h(x, -y), lambda x, y: 0, [M["grass"]]); green.terrain(ob, YARD, lambda x, y, z: w(x, -y)); green.dense(ob, 1.5)
    def west_h(x, z):
        out = smooth(-9.0, -9.8, x); h = max(-.015, GR.hb(x, z) + .034) + .012 * GR.n2(x, z, 1.1, 71) + .09 * math.exp(-((x - WX) ** 2 + (z - WZ) ** 2) / .16)      # over the lane's sheet, which reaches in under here as far as x -6
        return h * (1 - out) + (GR.hb(x, z) + .03 - .11 * smooth(-9.55, -9.95, x + .5 * GR.n2(x, z, .9, 75) + .2 * GR.n2(x, z, 3, 76))) * out - .22 * smooth(-.07, .03, GR.road_in(x, z)) - .1 * smooth(14.0, 14.4, z)
    def west_w(x, z):
        d = math.hypot(x - WX, z - WZ); n = GR.n2(x, z, 1.3, 72); e = GR.road_in(x, z)
        return dict(wpath=.75 - d / .9 + .5 * n, wother=0, wearth=max(.55 + 1.2 * n - max(0, -8.4 - x) * .5, .8 - d / 1.1), wmoss=.35 + 1.5 * GR.n2(x, z, .9, 73), wdry=.9 * GR.n2(x, z, .6, 74), wcliff=1.05 + e * 1.6 + .7 * n, wdim=.42 * smooth(-8.7, -9.7, x + .6 * GR.n2(x, z, .8, 77)))
    with GR.quiet(65):
        yard_sheet(-10.4, -6.2, 9.7, 14.4, west_h, west_w)
        for za, zb, end in ((12.35, 12.82, -8.95), (12.82, 13.28, -9.0), (13.28, 13.75, -8.8)):      # the far paving breaks off: last stones sunk, split, one lying loose
            x = -8.42; first = True
            while x > end + .12:
                w = R(.24, .4); a, b = x - w, x; k = R(-.07, .07); top = TOP - (.02 if first else .055); first = False
                plate("pv", [(a + k, za + R(0, .06)), (b, za), (b, zb), (a - k, zb - R(0, .06))], top + R(-.01, .004), .13, "stone" if R(0, 1) < .7 else "sdark", .014, .02, 2.2); x = a - R(.0, .05)
        for _ in range(9): a = R(0, 6.28); q = R(.27, .4); GB.rock((WX + q * math.cos(a), -(WZ + q * math.sin(a)), .05), R(.05, .1), M["stone" if R(0, 1) < .5 else "sdark"], (1, .85, .6), 2)
        k = 0
        while k < 170:
            x, z = R(-9.9, -6.5), R(10.6, 13.9)
            if GR.road_in(x, z) > -.14 or (x > -8.45 and z > 12.3): continue
            k += 1; near_ = GR.road_in(x, z) > -.6 or x > -9.0
            if near_ or k % 4 == 0: GB.rock((x, -z, west_h(x, z) + .004), R(.012, .034), M["stone" if R(0, 1) < .6 else "sdark"], (1, 1, .7), 1)
        tufts = []
        while len(tufts) < 46:
            x, z = R(-10.0, -7.4), R(10.7, 14.1)
            if GR.road_in(x, z) < -.2 and not (x > -8.9 and z > 12.3): tufts.append((x, -z, west_h(x, z) - .01, R(.08, .17), 6, .07, .011))
        GB.blades("tuft", tufts[:26], M["leaf1"], .55); GB.blades("tuft", tufts[26:], M["leaf2"], .55)
        # behind the post box: paving up to gate and fence, and a stone foot under both
        yard_sheet(5.0, 7.4, 1.3, 3.0, lambda x, z: -.03, lambda x, z: dict(wpath=0, wearth=.9, wmoss=.5, wdry=0, wcliff=0))
        for j in range(3):
            za, zb = 1.7 + j * .38, 2.08 + j * .38; x = 5.24
            while x < 5.93: w = min(R(.3, .42), 5.94 - x); w = 5.94 - x if 5.94 - x - w < .16 else w; plate("pv", [(x, za), (x + w, za), (x + w, zb), (x, zb)], TOP + R(-.008, .004), .12, "stone" if R(0, 1) < .7 else "sdark", .012, .02, .5); x += w
        for a, b in ((5.95, 6.5), (6.5, 7.08)): plate("pv", [(a, 1.72), (b, 1.72), (b, 2.3), (a, 2.3)], TOP + R(-.008, .004), .12, "stone", .012, .02, .5)
        for a, b in ((5.16, 5.72), (5.72, 6.32), (6.32, 7.1)): box("sillstone", (b - a - .015, .2, .36), M["sdark" if a > 6 else "stone"], ((a + b) / 2, -1.6, -.02), bevel=.025, wobble=.008, cuts=1)
        # the foot of the torii stairs: paving to the first step, a kerb of stone against it, and the corner of the shop house on a stone foot
        yard_sheet(-8.6, -4.4, .85, 3.0, lambda x, z: -.03, lambda x, z: dict(wpath=0, wearth=.8, wmoss=.7, wdry=0, wcliff=0))
        for j in range(4):
            za, zb = 1.24 + j * .4, 1.64 + j * .4; x = -7.0 if j < 3 else -5.95; zb = min(zb, 2.84)
            if j == 2: zb = 2.4
            if j == 3: za, zb = 2.4, 2.84
            while x < -4.58: w = min(R(.44, .68), -4.56 - x); w = -4.56 - x if -4.56 - x - w < .24 else w; plate("pv", [(x, za), (x + w, za), (x + w, zb), (x, zb)], TOP + R(-.006, .005), .13, "stone" if R(0, 1) < .8 else "sdark", .012, .022, .5); x += w
        x = -7.0
        while x < -4.6: w = min(R(.55, .8), -4.56 - x); box("kb", (w - .02, .2, .26), M["stone" if R(0, 1) < .8 else "sdark"], (x + w / 2, -1.13, TOP - .1), (0, 0, R(-.6, .6)), bevel=.03, wobble=.01, cuts=1); x += w
        for a, b in ((1.0, 1.62), (1.62, 2.2), (2.2, 2.78)): box("sillstone", (.12, b - a - .015, .3), M["sdark"], (-4.55, -(a + b) / 2, .03), bevel=.022, wobble=.008, cuts=1)
        for _ in range(16): x, z = random.choice(((R(-6.9, -4.65), 1.0), (-4.66, R(1.2, 2.7)))); GB.rock((x, -z, TOP), R(.014, .04), M["moss"], (1.3, 1.1, .5), 1)
    # The corner before the neighbour's door, between the paving, the kerb and the notice wall: only the coarse sheet lay there, 14 cm down.
    KERB_E = ((6.1, KN), (6.9, KN + .02), (7.7, 4.95), (8.6, 5.75), (9.5, 6.65), (10.4, 7.0), (12.0, 7.3))
    def kerb_z(x):
        for (a, p), (b, q) in zip(KERB_E, KERB_E[1:]):
            if x <= b: return p + (q - p) * max(0, (x - a) / (b - a))
        return 7.3
    def east_h(x, z): return .03 + .014 * GR.n2(x, z, 1.1, 81) - .2 * smooth(-.02, .12, z - kerb_z(x)) - .13 * smooth(10.75, 11.1, x)
    def east_w(x, z):
        n = GR.n2(x, z, 1.3, 82); d = min(abs(x - 9.4) / .9, 3) + max(0, z - 5.4) * .8      # trodden from the kerb to the door
        return dict(wpath=.95 - d * .7 + .5 * n, wother=0, wearth=.75 + 1.1 * n - .5 * smooth(5.2, 6.4, z), wmoss=.4 + 1.5 * GR.n2(x, z, .9, 83), wdry=.6 * GR.n2(x, z, .6, 84), wcliff=0)
    with GR.quiet(66):
        yard_sheet(7.0, 11.4, 1.9, 7.5, east_h, east_w)
        for za, zb, end in ((2.3, 2.72, 10.78), (2.72, 3.12, 10.72), (3.12, 3.54, 10.1), (3.54, 3.96, 9.35)):
            x = 8.63
            while x < end - .2: w = min(R(.42, .66), end - x); w = end - x if end - x - w < .24 else w; last = end - x - w < .01 and end < 10.5; plate("pv", [(x, za), (x + w, za), (x + w, zb), (x, zb)], TOP + R(-.008, .004) - (.02 if last else 0), .13, "stone" if R(0, 1) < .75 else "sdark", .012, .022, .7); x += w
        for x, z, r in ((9.15, 4.45, .27), (9.42, 5.12, .25), (9.2, 5.78, .27)): a0 = R(0, 6); plate("pv", [(x + r * R(.9, 1.1) * math.cos(a0 + 6.283 * i / 7), z + r * R(.8, 1) * math.sin(a0 + 6.283 * i / 7)) for i in range(7)], .07, .12, "stone", 0, .02, 1.5)
        for a, b in ((8.55, 9.3), (9.3, 10.0), (10.0, 10.8)): box("sillstone", (b - a - .015, .2, .3), M["sdark" if a > 9 else "stone"], ((a + b) / 2, -2.2, -.0), bevel=.025, wobble=.008, cuts=1)
        k = 0
        while k < 70:
            x, z = R(7.6, 10.7), R(4.0, 6.8)
            if z > kerb_z(x) - .16 or min(math.hypot(x - p, z - q) for p, q in ((9.15, 4.45), (9.42, 5.12), (9.2, 5.78), (PX, 4.05))) < .33: continue
            k += 1; GB.rock((x, -z, east_h(x, z) + .003), R(.011, .03), M["stone" if R(0, 1) < .6 else "sdark"], (1, 1, .7), 1)
        tufts = []
        while len(tufts) < 34:
            x, z = R(8.2, 10.85), R(4.1, 6.8)
            if z < kerb_z(x) - .2 and (x > 10.3 or z > kerb_z(x) - .5): tufts.append((x, -z, east_h(x, z) - .01, R(.07, .15), 6, .07, .011))
        GB.blades("tuft", tufts[:19], M["leaf1"], .55); GB.blades("tuft", tufts[19:], M["leaf2"], .55)
    # The corner between the plain house and the stone bank: somebody's side yard. One sheet from kerb to bank, over the lane's and the wide one, which only met there.
    KERB_S = ((6.6, KS), (7.6, 11.95), (8.5, 11.2), (9.5, 10.3), (10.4, 10.0), (12.0, 9.9))
    def kerb_s(x):
        for (a, p), (b, q) in zip(KERB_S, KERB_S[1:]):
            if x <= b: return p + (q - p) * max(0, (x - a) / (b - a))
        return 9.9
    def side_h(x, z): return max(GR.lane_sheet(x, z), GR.far_sheet(x, z), -.02) + .055 + .014 * GR.n2(x, z, 1.1, 91) - .24 * smooth(.02, -.12, z - kerb_s(x)) - .3 * max(smooth(11.25, 11.7, x), smooth(.3, .55, GR.lane_sheet(x, z))) - .25 * smooth(10.2, 10.5, x) * smooth(10.6, 10.3, z)
    def side_w(x, z):
        n = GR.n2(x, z, 1.3, 92); d = abs(x - 9.95 - .18 * math.sin(z * .9))
        return dict(wpath=1.05 - d * 1.5 + .5 * n, wother=0, wearth=.7 + 1.0 * n - .6 * smooth(10.5, 11.1, x), wmoss=.3 + .9 * smooth(10.3, 10.9, x) + 1.4 * GR.n2(x, z, .9, 93), wdry=.5 * GR.n2(x, z, .6, 94), wcliff=.8 * smooth(.25, .7, side_h(x, z)))
    with GR.quiet(92):
        yard_sheet(7.4, 11.8, 9.8, 20.0, side_h, side_w, .2)
        g_ = lambda x, z: side_h(x, z)
        for k in range(9): x, z = 9.95 + .18 * math.sin((12.0 + k * .8) * .9) + R(-.08, .08), 12.0 + k * .8; r = R(.24, .31); a0 = R(0, 6); plate("pv", [(x + r * R(.9, 1.3) * math.cos(a0 + 6.283 * i / 9), z + r * R(.75, 1.05) * math.sin(a0 + 6.283 * i / 9)) for i in range(9)], g_(x, z) + .03, .14, "stone" if k % 3 else "sdark", 0, .02, 1.5)
        with at(9.4, -14.75, .05):       # rain barrel under the house's pipe
            lathe("rb", [(.23, 0), (.28, .2), (.3, .42), (.27, .7), (.28, .72), (.25, .72), (.24, .64), (0, .64)], M["wood"], seg=18); [lathe("rbh", [(q, z), (q + .012, z + .01), (q + .012, z + .05), (q, z + .06)], M["iron"], seg=18, cap=False) for q, z in ((.262, .1), (.288, .5))]
            lathe("rbw", [(0, 0), (.24, 0)][::-1], M["blue"], (0, 0, .645), seg=16, cap=False); box("rbk", (.36, .06, .05), M["iron"], (-.46, 0, 2.3), bevel=.006); tube("rbp", [(-.6, 0, 2.62), (-.34, 0, 2.5), (-.34, 0, 1.15), (-.12, 0, .9), (-.1, 0, .6)], .04, M["copper"], res=7, resample=2)
        for x, z, y, r, c in ((9.32, 13.98, 0, .16, "rust"), (9.36, 14.0, .21, .14, "rust"), (9.7, 14.2, 0, .13, "teal")): lathe("stp", [(r * .6, 0), (r * .95, r * 1.25), (r, r * 1.4), (r * .85, r * 1.4), (r * .6, r * .2), (0, r * .2)], M[c], (x, -z, .05 + y), (R(-3, 3), R(-3, 3), 0), seg=14)
        pot(9.75, -13.75, .07, .15, "navy", 60, .08)
        for z in (15.55, 17.35): [box("wsp", (.07, .07, h), M["dark"], (x, -z, h / 2), bevel=.01) for x, h in ((9.18, 1.42), (9.72, 1.22))]       # firewood under its own small roof
        with at(9.44, -16.45, 1.36, ry=20): box("wsr", (.86, 2.2, .04), M["char"], bevel=.008, cuts=2, wobble=.01); [box("wsk", (.04, 2.22, .035), M["pale"], (x, 0, .035), bevel=.006) for x in (-.34, 0, .34)]
        for j in range(6):
            for k in range(12):
                z = 15.68 + k * .14 + (j % 2) * .07; r = R(.055, .07); lathe("log", [(0, -.24), (r, -.24), (r, .24), (0, .24)], M["bark" if k % 3 else "wood"], (9.44 + R(-.03, .03), -z, .14 + j * .122), (0, 90, 0), seg=6, smooth=False); lathe("loge", [(r * .8, 0), (0, .004)], M["pale"], (9.69 + R(-.02, .02), -z, .14 + j * .122), (0, 90, 0), seg=6, cap=False)
        with at(10.55, -13.5, g_(10.55, 13.5)):       # low stone lamp
            box("sl0", (.3, .3, .1), M["sdark"], (0, 0, .03), bevel=.02); box("sl1", (.14, .14, .26), M["stone"], (0, 0, .2), bevel=.02); box("sl2", (.16, .16, .15), lit[1], (0, 0, .41), bevel=.01, wobble=0); [box("sl3", (.035, .035, .17), M["stone"], (a * .09, b * .09, .41), bevel=.005) for a in (-1, 1) for b in (-1, 1)]; lathe("sl4", [(.24, .49), (.12, .57), (.04, .62), (0, .66)], M["stone"], seg=6, smooth=False)
        light("side", "POINT", (10.3, -13.3, g_(10.55, 13.5) + .5), 9, "ffa850", .06); light("side2", "POINT", (10.3, -16.8, 1.3), 4, "ffb45e", .3)
        for k in range(9): z = 12.4 + k * .8; x = R(10.75, 11.1); green.fern((x, -z, GR.lowest(g_, x, z, .2) - .04), R(.3, .5), 7)
        for _ in range(34): z = R(12.2, 19.5); x = R(10.6, 11.2); GB.rock((x, -z, g_(x, z)), R(.04, .13), M["moss" if R(0, 1) < .45 else "stone" if R(0, 1) < .5 else "sdark"], (1.2, 1, .6), 1)
        GB.blades("tuft", [(x, -z, g_(x, z) - .01, R(.08, .18), 6, .07, .011) for x, z in ((random.choice((R(9.05, 9.25), R(10.4, 11.0))), R(12.6, 19.5)) for _ in range(40))], M["leaf1"], .55)
    # wires from pole to pole, sagging, and one into the shop
    for i in range(4):
        dx = -.72 + i * .48
        # to the insulators of the two other poles
        for a, b, s in (((PX + dx, -4.17, 7.88), (WX + dx, -WZ - .12, 7.88), .9), ((PX + dx, -4.17, 7.88), (11.25 + dx + .13, -10.12, 6.28), .35)):  tube("wire", [tuple(Vector(a).lerp(Vector(b), t / 6) - Vector((0, 0, s * 4 * (t / 6) * (1 - t / 6)))) for t in range(7)], .012, M["ink"], res=4)
    tube("wire2", [(PX - .25, -4.1, 7.2), (5.9, -3.6, 5.1), (4.95, -3.0, 3.72)], .011, M["ink"], res=4); tube("wire3", [(PX, -4.17, 7.2), (4.9, -9.0, 5.35), (3.5, -12.7, 4.42), (3.2, -13.72, 4.5)], .011, M["ink"], res=4); lathe("ins", [(.02, 0), (.045, .025), (.035, .045), (.05, .07), (.03, .1), (0, .14)], M["white"], (3.2, -13.86, 4.5), (90, 0, 0), seg=10)       # under the eaves of the sweet shop

# ------------------------------------------------ houses across the street, and our neighbour
build.LOD[0] = 1.4
with group("houses"):
    HF = -13.85
    def sign_feet(w, h): # the boards stand on the pent roof
        with GR.quiet(65): [box("sf", (.055, .055, .46), M["dark"], (q * w * .22, -.56, h + .16), bevel=.01, wobble=0) for q in (-1, 1)]
    # tofu maker: up before anyone, steam and light behind the glass
    def tofu(w, h):
        with at(-w * .14, -.09, .1): sliding(2.1, 2.05, "wood", lit[2]); noren(2.0, 1.98, "navy", "とうふ")
        with at(w * .36, -.09, 0): lattice(w * .2, 1.3, back=lit[0], z=.75); box("lw", (w * .24, .06, .7), M["teal"], (0, 0, .4), bevel=.012)
        box("sg", (w * .7, .09, .5), M["pale"], (0, -.62, h + .42), (-6, 0, 0), bevel=.02, cuts=2, wobble=.008); text("sgt", "豆腐 まめや", YUJI, .36, M["ink"], (0, -.68, h + .43), (84, 0, 0), depth=.012)
        sign_feet(w, h)
        for k, (x, m) in enumerate(((-2.1, "white"), (-1.75, "teal"))): lathe("bk", [(.13, 0), (.16, .24), (.17, .25), (.15, .25), (.13, .03), (0, .03)], M[m], (x, -.35, .04), seg=16); tube("bh", [(x - .16, -.35, .28), (x, -.38, .42), (x + .16, -.35, .28)], .007, M["iron"], res=4)
        light("tofu", "AREA", (-w * .14, -.3, 1.3), 26, "ffd08c", 1.8, rot=(78, 0, 0), size_y=1.7)
    house(-6.0, 4.3, HF, wall="cream", tl="blue", ground=tofu, up=up_plain((1.0, .95, 1, "plant"), (.8, .95, None, None)))
    # barber, shut, its pole still turning in the mind
    def barber(w, h):
        with at(-.35, -.09, .1): shutter(2.0, 2.1, "jade")
        with at(w * .37, -.13, 1.0): lathe("bp", [(.03, -.06), (.11, -.05), (.11, .0), (.085, .02), (.085, .8), (.11, .82), (.11, .88), (.05, .95), (0, .96)], M["white"], seg=18); [tube("bs", [(math.cos(a + o) * .088, math.sin(a + o) * .088, .06 + a * .11) for a in [k * .6 for k in range(12)]], .017, M[m], res=4, resample=2) for o, m in ((0, "verm"), (2.1, "blue"), (4.2, "verm"), (5.2, "blue"))]
        box("sg", (w * .62, .08, .42), M["blue"], (0, -.6, h + .4), bevel=.02); text("sgt", "理容 つばめ", HIRA, .25, M["white"], (0, -.65, h + .4), depth=.01)
        sign_feet(w, h)
        box("bench", (1.1, .32, .05), M["pale"], (-.5, -.42, .46), bevel=.012); [box("bl", (.06, .28, .42), M["dark"], (-.5 + s * .45, -.42, .22)) for s in (-1, 1)]
    house(-2.2, 3.1, HF - .05, h1=2.65, h2=2.1, wall="rose", tl="tile", ground=barber, up=up_rail(None))
    # alley, x -.55 .. .75: an arch of a lantern and steps that climb round a corner
    for i in range(7): box("as", (1.36, .36, .2), M["stone"], (.1, HF - .5 - i * .36, .1 + i * .17), (0, 0, R(-1, 1)), bevel=.03, wobble=.015, cuts=1)
    box("aw", (3.2, .3, 4.4), M["slate"], (.1, HF - 3.9, 2.9), cuts=2, wobble=.02)
    with at(.1, HF - 3.71, 2.55, rz=180): window(.66, .7, M["dark"], lit[0], nx=3, ny=2, thing="cat", dark=M["ink"])
    box("ab", (1.5, .12, .14), M["dark"], (.1, HF - .15, 3.05), bevel=.014)
    with at(.1, HF - .15, 0, rz=180): lantern(.15, .36, redlit, M["ink"], (0, 0, 2.35), "酒", M["ink"], .3)
    light("alley", "POINT", (.1, HF + .15, 2.3), 16, "ff7a45", .15); light("alley2", "POINT", (.1, HF - 3.0, 2.7), 9, "ffb45e", .15)
    pot(-.36, HF + .12, .08, .16, "rust", 60, .08); pot(.62, HF + .1, .08, .13, "teal", 50, .07)
    # sweet shop with a lit case and an old lady's window above
    def sweets(w, h):
        with at(-w * .2, -.09, .1): sliding(1.7, 2.05, "dark", lit[1]); noren(1.6, 1.98, "red", "甘味")
        with at(w * .27, -.2, 0): box("cs", (1.35, .36, .62), M["wood"], (0, .1, .35), bevel=.02); box("cg", (1.25, .06, .62), lit[2], (0, .12, 1.0), bevel=0, wobble=0); [box("cf", (.05, .34, .66), M["dark"], (s * .65, .08, .98), bevel=.01) for s in (-1, 1)]; box("ct", (1.42, .42, .05), M["dark"], (0, .08, 1.34), bevel=.012); box("cm", (1.25, .3, .025), M["pale"], (0, .06, .98)); [lathe("jr", [(.07, 0), (.08, .02), (.08, .17), (.05, .2), (.055, .24), (0, .25)], random.choice(prod), (-.5 + k * .2, -.02, z), seg=12, wobble=0) for k in range(6) for z in (.67, 1.0)]
        box("sg", (w * .66, .08, .46), M["cream"], (0, -.62, h + .42), (-6, 0, 0), bevel=.02, cuts=2, wobble=.008); text("sgt", "だんご 月見堂", YUSEI, .28, M["red"], (0, -.675, h + .43), (84, 0, 0), depth=.01)
        sign_feet(w, h)
        light("sweet", "AREA", (w * .1, -.35, 1.2), 24, "ffbe74", 2.4, rot=(78, 0, 0), size_y=1.5)
    house(3.0, 4.2, HF + .03, wall="ochre", tl="rust", ground=sweets, up=up_plain((1.1, .9, 2, "cat"), (.7, .9, 0, "bottles")))
    # a plain family house, turned a little, asleep but for one window
    def plain(w, h):
        with at(w * .2, -.09, .1): sliding(1.5, 2.0, "wood", M["dpane"])
        with at(-w * .24, -.09, 0): lattice(1.35, 1.35, z=.7)
        box("nmp", (.13, .03, .32), M["pale"], (w * .44, -.12, 1.6), bevel=.006); text("nmt", ["山", "田"], YUJI, .11, M["ink"], (w * .44, -.14, 1.6), vertical=True, depth=.002)
        lathe("pl", [(0, -.1), (.07, -.07), (.09, 0), (.07, .07), (0, .1)], lit[0], (w * .2, -.3, 2.4), seg=14)
        light("porch", "POINT", (w * .2, -.5, 2.2), 9, "ffb45e", .1)
    house(7.1, 3.6, HF - .1, h1=2.6, h2=2.0, wall="plaster", tl="tile", low="wood", turn=-3, ground=plain, up=up_plain((.8, .8, None, None), (.9, .8, 3, "plant")))
    house(-9.75, 2.9, HF - .3, h1=2.6, h2=1.9, wall="slate", tl="rust", turn=7, ground=plain, up=up_plain((.6, .8, None, None), (.7, .8, 1, None)))
    # second row: bathhouse with its chimney, roofs climbing behind
    house(-3.6, 6.0, HF - 7.2, d=5, h1=3.0, h2=2.6, wall="cream", tl="tile", up=up_plain((1.2, 1, 0, None), (1.2, 1, 2, None)), chimney=True)
    house(3.6, 5.0, HF - 7.8, d=4.6, h1=3.4, h2=2.4, wall="slate", tl="blue", turn=5, up=up_plain((.9, .9, None, None), (.9, .9, 1, None)))
    house(9.4, 4.2, HF - 8.0, d=4.4, h1=2.6, h2=2.2, wall="ochre", tl="tile", turn=-8, up=up_plain((.9, .9, 3, None), (.9, .9, None, None)))
    house(-10.2, 4.0, HF - 7.4, d=4.4, h1=2.8, h2=2.2, wall="rose", tl="blue", turn=10, up=up_plain((.9, .9, None, None), (.9, .9, 0, None)))
    # our neighbour on the right, side on to the lane
    def shed(w, h):
        with at(-w * .22, -.09, 0): lattice(1.7, 1.3, back=lit[3], z=.8)
        with at(w * .27, -.09, .1): sliding(1.5, 2.0, "dark", M["dpane"])
        light("nbl", "POINT", (-w * .22, -.6, 1.6), 7, "ff9a55", .2)
    house(9.0, 3.8, -2.15, d=4.6, h1=2.6, h2=1.7, wall="navy", tl="tile", turn=-1.5, ground=shed, up=up_plain((.8, .7, None, None), (.7, .7, 1, None)))
    box("gate", (1.0, .06, 1.7), M["char"], (5.78, -1.6, .85), bevel=.012, cuts=1); [box("gp", (.1, .1, 1.9), M["dark"], (5.78 + s * .52, -1.6, .95), bevel=.014) for s in (-1, 1)]
    for k in range(6): box("fence", (.125, .035, 1.5 + .05 * (k % 2)), M["char"], (6.42 + k * .135, -1.62, .78), bevel=.008, wobble=.004)
    box("fence", (.82, .05, .07), M["dark"], (6.76, -1.65, 1.2), bevel=.01)      # closes the way behind the house, which stands further off now
    utility_pole(-8.0, 13.2, lamp=1, name=None, h=7.4, tr=False)
    for a in ((-4.05, HF + .3, .08, .2, "navy", 70, .09), (1.05, HF + .28, .08, .19, "copper", 70, .09), (5.35, HF + .3, .08, .22, "teal", 80, .09), (5.0, HF + .24, .08, .14, "rust", 50, .07), (8.6, HF + .4, .08, .2, "rust", 70, .09)): pot(*a)

# ------------------------------------------------ land, trees and painted hills behind everything. The places and lanes lay their own ground on top
def inside(x, z):
    """Rectangles where a place or a lane brings its own ground."""
    if -33.5 < x < 15.5 and z < -18.5: return True             # hill
    if -45.3 < x < -19.0 and -8.6 < z < 32.6: return True      # bridge
    if 18.2 < x < 57 and -5.2 < z < 40: return True                 # stop
    if -19.2 < x < -9.7 and -6 < z < 22: return True           # lane_bridge
    if 11.3 < x < 18.4 and -5.2 < z < 22: return True          # lane_stop
    if -19.2 < x < 16 and -18.6 < z < (2 if x < 5.6 else -5.2): return True     # steps_hill, shop
    return False
def ground_y(x, z):
    # west of the bridge the shore turns away to the south in a ragged line; before, the land ran on to the edge of the grid and lay on the sea as a cut wedge
    shore = -5.5 + 46 * smooth(-50, -86, x) + 5 * noise.noise(Vector((x * .13, z * .05, 40))) + 2.2 * noise.noise(Vector((x * .4, z * .4, 41)))
    return land(x, z) - (.14 if -10 < x < 11.5 and 1 < z < 14 else .02) - (6.5 * smooth(0, 9, shore - z) if x < -45.4 else 0) + head(x, z)
def head(x, z):
    """A wooded rise behind the river: it closes the end of the street, where nothing stood between the last trunks and the sky. Nothing of it reaches the bridge's own ground."""
    return (4.2 + 1.6 * noise.noise(Vector((x * .07, z * .07, 51)))) * smooth(-46.5, -57, x) * smooth(-2, 9, z) * (1 - smooth(34, 46, z))
with group("far"):
    xs = [-90 + 3 * i for i in range(14)] + [-48 + 1.5 * i for i in range(24)] + [-12 + 1.5 * i for i in range(20)] + [18 + 2 * i for i in range(12)] + [42 + 4 * i for i in range(13)]
    xs = sorted(set(xs + [-45.3, -33.5, -19.2, -19.0, -9.7, 5.6, 11.3, 15.5, 16, 18.2, 18.4, 57]))
    zs = sorted(set([-56 + 3 * i for i in range(12)] + [-20 + 1.4 * i for i in range(30)] + [22 + 1.5 * i for i in range(14)] + [43 + 3 * i for i in range(14)] + [-18.6, -18.5, -8.6, -6, -5.2, 2, 22, 32.6, 40]))
    V, F, I = [], [], []
    for z in zs:
        for x in xs: V.append((x, -z, ground_y(x, z)))
    nx = len(xs)
    for j in range(len(zs) - 1):
        for i in range(nx - 1):
            if inside((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2): continue
            q = j * nx + i; F.append((q, q + nx, q + nx + 1, q + 1)); x, z = xs[i], zs[j]; I.append(1 if noise.noise(Vector((x * .11, z * .11, 9))) > 0 else 0)
    # where a place brings its own ground the sheet lies a hand higher than that ground's rim: without a hem one looks under it and sees the sky
    top = lambda i, j: not inside((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)
    for j in range(len(zs) - 1):
        for i in range(nx - 1):
            if not top(i, j): continue
            for di, dj, a, b in ((0, -1, (i + 1, j), (i, j)), (0, 1, (i, j + 1), (i + 1, j + 1)), (-1, 0, (i, j), (i, j + 1)), (1, 0, (i + 1, j + 1), (i + 1, j))):
                if not (0 <= i + di < nx - 1 and 0 <= j + dj < len(zs) - 1) or top(i + di, j + dj): continue
                n = len(V); p, q = (V[y * nx + x] for x, y in (a, b)); V += [p, q, (q[0] + di * .5, q[1] - dj * .5, q[2] - .5), (p[0] + di * .5, p[1] - dj * .5, p[2] - .5)]      # it slopes out, so that snow lies on it too
                nrm = (Vector(V[n + 1]) - Vector(p)).cross(Vector(V[n + 3]) - Vector(p)); F.append((n, n + 1, n + 2, n + 3) if nrm.dot(Vector((di, -dj, 0))) > 0 else (n + 3, n + 2, n + 1, n))
    ob = GB.mesh("land", V, F, M["grass"], True)
    nz = lambda x, z, q, w: noise.noise(Vector((x * q, z * q, w)))
    green.terrain(ob, green.painted_ground("farground", ("26544e", "3c7455", "7f9f55"), moss="668a48", dry="8b8c52", earth="55493c"), lambda x, y, z: dict(wdry=nz(x, -y, .2, 21) * 1.5 - .1, wmoss=nz(x, -y, .26, 33) * 1.4, wearth=max(0, .9 - abs(x - 10.2) / 1.2 - abs(-y - 11.6) / 1.4)))
    random.seed(5); spots = []
    FIELDS = ((-15, 46, 11, 8, 5), (-2, 47.5, 10, 8, -6), (12, 47, 11, 8, 6), (-32, 46, 10, 7, -8), (24, 45, 11, 8, -10), (-55, 17, 9, 11, 0))      # x, z, wide, deep, turn
    def in_field(x, z, m=1.2):
        for a, b, w, d, t in FIELDS:
            c, s = math.cos(math.radians(t)), math.sin(math.radians(t)); u, v = (x - a) * c + (z - b) * s, -(x - a) * s + (z - b) * c
            if abs(u) < w / 2 + m and -d / 2 - (9 if m > 1 and z > 30 else m) < v < d / 2 + m: return True      # open on the side the town looks from
        return False
    for k, (a, b, w, d, t) in enumerate(FIELDS):       # rows of cabbage, tea and stubble lying on the slope, with a bank of grass round them
        c, s = math.cos(math.radians(t)), math.sin(math.radians(t)); n = int(d / .8); pt = lambda u, v, up: (a + u * c - v * s, -(b + u * s + v * c), max(ground_y(a + u * c - v * s, b + u * s + v * c), 0) + up)
        for i in range(n):
            v0, v1 = -d / 2 + i * d / n, d / 2 if i == n - 1 else -d / 2 + (i + 1) * d / n; V = [pt(-w / 2 + w * j / 8, v, -.35 if j in (0, 8) or v in (-d / 2, d / 2) else up) for j in range(9) for v, up in ((v0, .2), ((v0 + v1) / 2, .2 if i % 2 else .55), (v1, .2))]
            GB.mesh("field", V, [q for j in range(8) for q in ((j * 3 + 1, j * 3 + 4, j * 3 + 3, j * 3), (j * 3 + 2, j * 3 + 5, j * 3 + 4, j * 3 + 1))], M["dirt"] if i % 2 else M[("leaf2", "leaf1", "leaf2")[k % 3]])
    def cottage(x, z, w, a, l):
        """A roof among the trees, with one window still lit: some thirty triangles, for the eye from the tower and the hill."""
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); y = min(land(x + i * w / 2 * c - j * w * .36 * s, z - i * w / 2 * s - j * w * .36 * c) for i in (-1, 1) for j in (-1, 1)) + .2      # it stands on its lowest corner
        with at(x, -z, y - .3, rz=a):
            q = w * .36; e = w * .62; h = 2.3; GB.mesh("cot", [(-w / 2, -q, 0), (w / 2, -q, 0), (w / 2, q, 0), (-w / 2, q, 0), (-w / 2, -q, h), (w / 2, -q, h), (w / 2, q, h), (-w / 2, q, h), (-w / 2, 0, h + 1.25), (w / 2, 0, h + 1.25)], [(0, 1, 5, 4), (1, 2, 6, 9, 5), (2, 3, 7, 6), (3, 0, 4, 8, 7)], M["char"])
            GB.mesh("cotr", [(-e, -q - .5, h - .3), (e, -q - .5, h - .3), (e, 0, h + 1.4), (-e, 0, h + 1.4), (e, q + .5, h - .3), (-e, q + .5, h - .3)], [(0, 1, 2, 3), (3, 2, 4, 5), (3, 5, 0), (1, 4, 2), (0, 5, 4, 1)], M["tile"])      # closed below: from the river one looks up under the eaves
            for s in (-1, 1): box("cotl", (.8, .06, .75), lit[l], (s * w * .2, s * (-q - .02), 1.35), bevel=0, wobble=0)
            light("cot", "POINT", (-w * .2, -q - 1.2, 1.4), 40, "ffa850", .3)
    for x, z, w, a, l in ((-15.5, 33, 5.0, 172, 1), (-4, 37, 5.4, 8, 2), (7.5, 31.5, 4.6, -14, 0), (17, 38, 5.2, 16, 1), (-24, 45, 5.6, -10, 2), (3, 50, 5.6, 5, 0), (30, 50, 5.4, -20, 2), (-38, 38.5, 5.0, 24, 1)):
        cottage(x, z, w, a, l); spots.append((x, z + 1.5, 26)); spots.append((x, z - 4.5, 17))      # an open place in front, on the side the town looks from
    pack = []
    for _ in range(4000):          # woods: thick on the hills behind the houses, round the bridge and on the east side of the shrine hill
        x, z = R(-62, 60), R(-40, 66)
        if inside(x, z) or ground_y(x, z) < -.3 and x < 15 or -13 < x < 15 and z < 26: continue
        dense = .8 if z > 30 else .75 if x < -12 else .28
        if x > 20 and z > -6 and z < 42: dense = .1
        if x > 18 and 8 < z < 18: continue
        if noise.noise(Vector((x * .09, z * .09, 14))) > .3: continue      # clearings
        if R(0, 1) > dense or any((x - a) ** 2 + (z - b) ** 2 < c for a, b, c in spots): continue
        if len(spots) > 270: break
        far = min(math.hypot(x, z - 6), math.hypot(x - 27.4, z - 10.4) + 6, math.hypot(x + 29.8, z - 12) + 6, math.hypot(x + 8, z + 31) + 6); r = R(1.2, 2.5) * (1 + min(far, 40) * .009); spots.append((x, z, (r * R(1.05, 1.5)) ** 2)); y = land(x, z)      # far = distance to the nearest place one can stand
        if not pack: pack = random.sample(["broad", "broad", "tall", "tall", "pine"], 5)
        green.MIST[0] = max(0, min(.6, (far - 17) * .0135)); had = set(bpy.data.objects); kind, h, hue = pack.pop(), r * (R(.7, 1.4) if far < 34 else R(.3, .9)), max(-1, min(.7, R(-.6, .7) - far * .008))
        green.far_tree((x, -z, y), r, kind, h=h, thin=True, hue=hue)
        for o in set(bpy.data.objects) - had: bpy.data.objects.remove(o)       # the old thin tree only throws the dice; the one that stays has a closed crown, for the eye from the tower
        if not in_field(x, z):
            with GR.quiet(int(abs(x * 97 + z * 13)) + 1): green.far_tree((x, -z, GR.lowest(ground_y, x, z, .5)), r, kind, h=h * .8, thin=True, hue=hue, full=True)
    with GR.quiet(93):       # the rise behind the river, and gaps on the southern hills: low and close, crowns from the ground up
        more = []
        for _ in range(3000):
            if len(more) > 46: break
            x, z = (R(-68, -49), R(0, 36)) if len(more) < 28 else (R(-34, 50), R(40, 60))
            if ground_y(x, z) < .3 or in_field(x, z) or any((x - a) ** 2 + (z - b) ** 2 < 14 for a, b, *_ in more) or any((x - a) ** 2 + (z - b) ** 2 < min(c, 14) for a, b, c in spots): continue
            more.append((x, z)); r = R(2.0, 3.0); far = math.hypot(x, z - 6); green.MIST[0] = max(0, min(.6, (far - 17) * .0135)); green.far_tree((x, -z, GR.lowest(ground_y, x, z, .5)), r, random.choice(("broad", "broad", "tall")), h=r * R(.1, .35), thin=True, hue=R(-.9, .1), full=True)
    def ridge(r, h, seed, m, a0, a1, base=-3):
        """A painted ridge standing far off, seen from the street, the hill and the bedroom."""
        n = 90; V, F = [], []
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n); k = min(1, i / 9, (n - i) / 9)
            top = base + (h * (.62 + .5 * noise.noise(Vector((i * .09, seed, 0))) + .12 * noise.noise(Vector((i * .5, seed, 3))))) * k ** .7
            for t in (0, .4, .75, 1): rr = r + (1 - t) * -h * .9; V.append((math.cos(a) * rr, math.sin(a) * rr, base + (top - base) * (1 - (1 - t) ** 1.7)))
        for i in range(n):
            for k in range(3): q = i * 4 + k; F.append((q + 1, q + 5, q + 4, q))      # towards us: they faced away, and the game never drew them
        GB.mesh("ridge", V, F, m, True)
    # a dark floor under everything: where a neighbouring place is not drawn yet, the eye meets land and never bright sky
    n = 22; V = [(-125 + i / n * 345, -220 + j / n * 345, -1.8) for j in range(n + 1) for i in range(n + 1)]       # east and south as far as the feet of the furthest hills
    GB.mesh("under", V, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], M["hill2"], True)
    ob = bpy.data.objects[[o.name for o in bpy.data.objects if o.name.startswith("under")][-1]]; ob.data.materials.append(GB.painted("bay", "27486a", light="5f88a0", scale=.35, stretch=(.25, 1, 1), wear=0, grime=0, contrast=1.3))
    for p in ob.data.polygons: x, z = p.center.x, -p.center.y; p.material_index = 1 if x < 30 and z < (-7 if x < -16 else -32) else 0     # the bay, for those who stand where the hill's own sea is not drawn
    # angles run anticlockwise from east; the sea lies between 95 and 190 degrees
    ridge(118, 20, 3, M["far0"], -178, 56); ridge(165, 36, 8, M["far1"], -172, 62); ridge(230, 60, 14, M["far2"], -176, 40)

# a live curtain in the bedroom window, for when the bedroom is not drawn
bp = GB.mesh("bedpane", [(-.42, -2.33, 4.1), (1.12, -2.33, 4.1), (1.12, -2.33, 5.03), (-.42, -2.33, 5.03)], [(0, 1, 2, 3)], M["cream"]); bp["live"] = True

light("sun", "SUN", (0, 0, 20), 3.0, "ff9c78", .05, "cool", (57, 0, -77))
light("bounce", "SUN", (0, 0, 20), .35, "8fc7cf", .8, "cool", (35, 0, 20))

GB.PICS = os.path.join(ROOT, "captures", "tmp", "w1-ext")
GROUPS = (("front", 4096, 48), ("tower", 4096, 48), ("props", 4096, 40), ("ground", 2048, 64), ("houses", 3072, 40), ("far", 3072, 24), ("lanterns", 1024, 64), ("laundry", 1024, 64))
if __name__ == "__main__":
    only = [a[7:].split(",") for a in sys.argv if a.startswith("--only=")]
    # what a player reads gets more room on the picture; what lies under the ground or behind a letter goes
    for o in bpy.data.objects:
        n = o.name.split(".")[0]
        if n in ("sg2", "sg3", "sgt", "npt", "pt", "ht", "rs", "nt", "sbt", "sbu"): green.dense(o, 2.6)
        if n == "dc": green.dense(o, 3.5)      # the door posts: a hard light edge falls on them and climbed in 7 mm steps
    count_overlaps()
    if True:          # what comes nearest to the bicycle: it has to stay 4 cm off wall and sill
        from mathutils.bvhtree import BVHTree
        dg = bpy.context.evaluated_depsgraph_get(); bike = [o for o in bpy.data.objects if o.name.split(".")[0] in ("wh", "mud", "bf", "st", "hb", "grip", "lampb", "wk", "wb", "ped", "crk") and o.get("bake") == "props"]; near_ = (9, "")
        for o in bpy.data.objects:
            if o.type != "MESH" or o.get("bake") != "front": continue
            t = BVHTree.FromObject(o, dg); inv = o.matrix_world.inverted()
            for q in bike:
                e = q.evaluated_get(dg); me = e.to_mesh()
                for v in me.vertices:
                    hit = t.find_nearest(inv @ (q.matrix_world @ v.co), .5)
                    if hit[0] is not None and hit[3] < near_[0]: near_ = (hit[3], o.name + " / " + q.name)
                e.to_mesh_clear()
        print("INFO bicycle stays", round(near_[0] * 100, 1), "cm off", near_[1], flush=True)
    from town_land import bury
    bury(dict(props="-", front="-", houses="-", tower="-", far="land"), ("sg2", "sg3", "sgt", "npt", "pt", "ht", "rs", "nt", "ct", "vx", "sbt", "sbu", "nmt"))
    GB.finish("exterior", GROUPS, (("front", (.35, -12.8, 1.6), (.35, 0, 3.9), 19), ("back", (-9.5, 11, 9), (1, 0, 5), 24), ("across", (0, -3.6, 1.6), (0, -20, 3.0), 19), ("top", (14, 34, 26), (-1, -8, 0), 24)))
