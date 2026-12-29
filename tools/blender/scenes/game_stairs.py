"""The stairs between shop and bedroom, in SHOP coordinates.

Foot behind the noren at (4.0, 0, -3.5); one steep flight climbs towards -x behind the shop's back wall; at the top a
landing with a round window, and a short passage over the shop ceiling to the bedroom door at (0.5, 3.2, -0.4).
Flags: --quick, --prepare (kit), --preview [--only=a,b] (eye-height renders, no bake).
"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import interior_kit as K
from interior_kit import *
from interior_kit import _bm
import tight, brush, potplant
from potplant import instead, own_dice, potted
reset(63); potplant.init(); sky("indigo", "teal", .5, "night")
P = painted
M = K.MATS
M.update({k: P(k, c, scale=s, stretch=st) for k, c, s, st in (
    ("wood", "wood", 4, (1, 1, .18)), ("dark", "woodDark", 4, (1, 1, .2)), ("pale", "woodLight", 4, (.25, 1, 1)), ("tread", "a4703f", 5, (1, .16, 1)), ("riser", "7a4a30", 5, (1, .16, 1)),
    ("floorw", "a87442", 4, (1, .2, 1)), ("floorz", "a87442", 4, (.8, .16, 1)), ("cream", "cream", 2.4, (1, 1, .4)), ("teal", "teal", 3, (1, 1, .4)), ("jade", "jade", 3, (1, 1, .4)),
    ("gold", "gold", 4, (1, 1, .4)), ("verm", "vermilion", 4, (1, 1, .4)), ("coral", "coral", 4, (1, 1, .4)), ("white", "white", 3, (1, 1, .4)), ("copper", "copper", 4, (1, 1, .4)),
    ("navy", "3a4d78", 4, (1, 1, .3)), ("iron", "iron", 5, (1, 1, .4)), ("plum", "7a5070", 4, (1, 1, .4)), ("paper", "paper", 5, (1, 1, 1)), ("straw", "c9a45e", 9, (1, .3, 1)))})
M["plaster"] = brush.coat(P("plaster", "ccb48c", dark="9c7f58", scale=1.8, stretch=(1, 1, .5), contrast=.8))      # smears in a warm brown, never grey
M["ink"] = P("ink", "ink", wear=0, grime=0); M["pencil"] = P("pencil", "5a4a44", wear=0, grime=0)
M["leaf0"] = P("leaf0", "35665a", dark="leafDark", scale=5, wear=0); M["leaf1"] = P("leaf1", "leaf", scale=6, wear=0); M["leaf2"] = P("leaf2", "7f9a52", light="gold", scale=6, wear=0)
lampM = glow("lampM", "ffcf85", 1.15, edge="d4702a", ring=True); shade = glow("shade", "ffd9a0", 1.0, edge="e59a50")

N, RISE, TOP = 15, 3.2 / 15, 3.2
X0, RUN = 3.6, 2.85 / 14                       # first riser, tread depth
ZI, ZB = -3.56, -4.62                          # inner wall (shop side) and back wall faces
XL, XR, CEIL = -.62, 4.62, 5.55                # end wall, foot wall, ceiling
PX0, PX1, PZ = -.05, 1.05, -.52                # passage over the shop, and its end at the bedroom door
ZM, W = (ZI + ZB) / 2, ZI - ZB

def treads():
    for i in range(N - 1):
        x = X0 - i * RUN; y = (i + 1) * RISE
        B("tread", x - RUN / 2 + .012, y - .02, ZM, RUN + .045, .04, W - .06, bevel=.012, seg=3, cuts=4, wobble=.0025) if False else soft("tread", *T(x - RUN / 2 + .012, y - .02, ZM), RUN + .045, W - .06, .04, r=.012, wobble=.002, cuts=3)
        B("riser", x - .012, y - RISE / 2 - .02, ZM, .02, RISE - .035, W - .08, bevel=.003, cuts=2)
        # chest stairs: little drawers in the fronts, a pull on each
        if i % 2 == 0:
            for zz, w in ((ZM - W * .22, W * .4), (ZM + W * .22, W * .4)):
                soft("wood", *T(x + .001, y - RISE / 2 - .018, zz), .018, w, RISE - .075, r=.006)
                tube("pl", [T(x + .012, y - RISE / 2 - .012, zz - .035), T(x + .03, y - RISE / 2 - .026, zz), T(x + .012, y - RISE / 2 - .012, zz + .035)], .005, M["iron"])
                for s in (-1, 1): lathe("rs", [(0, 0), (.011, 0), (0, .006)], M["iron"], T(x + .01, y - RISE / 2 - .01, zz + s * .036), (0, 90, 0), seg=8, wobble=0)
    B("riser", X0 - 14 * RUN - .012, TOP - RISE / 2 - .02, ZM, .02, RISE - .035, W - .08, bevel=.003, cuts=2); soft("tread", *T(X0 - 14 * RUN - .03, TOP - .02, ZM), .09, W - .02, .044, r=.012, cuts=2)
    # worn stringers either side
    a = math.degrees(math.atan2(RISE, RUN)); L = math.hypot(N * RISE, N * RUN)
    for z in (ZI - .018, ZB + .018):
        B("dark", X0 - 6.75 * RUN, 6.95 * RISE + .0, z, L * .9, .3, .036, rot=(0, a, 0), bevel=.01, cuts=6, wobble=.004)

def shell():
    # foot landing, top landing, passage
    B("floorw", (X0 + XR) / 2, -.03, ZM - .0, XR - X0 + .1, .06, W + .1, bevel=0)
    for i in range(6): soft("floorw", *T(X0 + .09 + i * .18, .0, (ZB - 3.40) / 2), .174, 1.22, .02, r=.005)
    for i in range(7): soft("floorw", *T(.75 - .1 - i * .2 + .0, TOP - .03, ZM), .194, W + .02, .06, r=.008, cuts=1)
    for i in range(6):                           # passage boards run along it
        soft("floorz", *T(PX0 + .092 + i * .1833, TOP - .03, (ZI + PZ) / 2 + .02), .178, PZ - ZI + .1, .06, r=.006, cuts=2)
    # under both upper floors a second layer, tight against the boards: their joints were open to the outdoors
    B("dark", .5, TOP - .072, (ZI + PZ) / 2, PX1 - PX0 + .04, .03, PZ - ZI + .1, bevel=0, wobble=0); B("dark", (XL + .85) / 2, TOP - .072, ZM, .85 - XL, .03, W + .02, bevel=0, wobble=0)
    # back wall with a round opening for the window at (0, 4.75)
    back = wall_round("plaster", XL - .1, XR + .1, 0, CEIL + .1, ZB, RW)
    # inner wall: solid under the passage mouth and to the right of it; the shop doorway is cut out of its foot
    t = .04; zc = ZI + t / 2
    def inner(x0, x1, y0, y1): return B("plaster", (x0 + x1) / 2, (y0 + y1) / 2, zc, x1 - x0, y1 - y0, t, bevel=0, cuts=3, wobble=.003)
    long = inner(1.05, 3.5355, 0, CEIL + .1); inner(3.5355, 4.4645, 2.135, CEIL + .1); inner(4.4645, XR + .1, 0, CEIL + .1); inner(XL - .1, PX0, TOP, CEIL + .1); inner(PX0, PX1, TOP + 2.12, CEIL + .1)
    B("plaster", XL - .03, (TOP + CEIL) / 2, ZM, .06, CEIL - TOP + .1, W + .1, bevel=0, cuts=3); B("plaster", XR + .03, CEIL / 2, ZM, .06, CEIL + .1, W + .1, bevel=0, cuts=3)
    for x, s in ((PX0 - .03, 1), (PX1 + .03, -1)): B("plaster", x + s * .002, TOP + 1.2, (ZI + .004 + PZ) / 2, .064, 2.4, PZ - ZI - .004, bevel=0, cuts=3)      # 4 mm in front of the end of the inner wall and over it: on one plane they flickered, end to end a black joint showed
    # ceilings: every second board lies on the edges of its neighbours, so no sky comes through the joints
    for i in range(14):
        x = XL + (i + .5) * (XR - XL) / 14; B("wood" if i % 2 else "dark", x, CEIL + .03 + .03 * (i % 2), ZM, (XR - XL) / 14 + (.05 if i % 2 else -.012), .05, W + .16, bevel=.007)
    for i in range(12):
        z = ZI + .04 + (i + .5) * (PZ - ZI - .04) / 12; B("wood" if i % 2 else "dark", .5, TOP + 2.33 + .03 * (i % 2), z, 1.24, .05, (PZ - ZI) / 12 + (.05 if i % 2 else -.01), bevel=.007)
    # under the mouth of the passage: a boarded wall beside the last steps, from the floor of the well to the boards of the passage
    B("dark", (XL + 1.12) / 2, (TOP - .05) / 2, ZI + .03, 1.12 - XL, TOP - .05, .04, bevel=0, wobble=0)
    for i in range(4): B("wood" if i % 3 else "dark", 1.17 - .085 - i * .17, TOP - .62, ZI - .004, .163, 1.16, .03, bevel=.005)
    B("dark", .62, TOP - .085, ZI - .012, 1.0, .06, .05, bevel=.01, cuts=3)
    for x in (3.45, 2.1, 1.12): B("dark", x, CEIL - .06, ZM, .13, .15, W, bevel=.02, cuts=3, wobble=.008)
    for z in (-1.5, -2.6): B("dark", .5, TOP + 2.25, z, 1.1, .12, .11, bevel=.018, cuts=2, wobble=.006)
    # posts and rails
    for x, z, y0 in ((3.47, ZI - .03, 0), (4.57, ZI - .03, 0), (4.57, ZB + .05, 0), (1.12, ZI - .03, 2.6), (PX0 - .02, ZI - .03, TOP), (XL + .05, ZB + .05, TOP), (3.47, ZB + .05, 0), (1.12, ZB + .05, 2.6)):
        tight.dens(B("dark", x, (y0 + CEIL) / 2, z, .11, CEIL - y0, .1 if z > -4 else .11, bevel=.016, cuts=3, wobble=.006), 1.5)
    B("dark", PX0 / 2 + PX1 / 2, TOP + 2.13, ZI, PX1 - PX0 + .2, .13, .13, bevel=.018, cuts=3, wobble=.005)
    for z in (ZI - .012, ZB + .012): B("dark", (XL + 1.1) / 2, TOP + 2.02 if z < -4 else TOP + 2.3, z, 1.1 - XL, .07, .03, cuts=4)
    # planks up to elbow height, following the climb. The rail on them is let into the wall, 40 mm deep: behind it the plaster is cut away (tight.slot), and laid on the wall it left a slit to the outdoors
    a = math.degrees(math.atan2(RISE, RUN))
    n = 17
    for z, x0, x1 in ((ZB + .012, XL, XR), (ZI - .012, 1.17, 3.42)):
        k = int((x1 - x0) / .17)
        for i in range(k):
            x = x0 + (i + .5) * (x1 - x0) / k; base = max(0, min(TOP, (X0 - x) / RUN * RISE + .1)); top = base + .95
            B("wood" if i % 3 else "dark", x, (base + top) / 2 - .16, z, (x1 - x0) / k - .007, .95 + .16, .022, bevel=.005)
        L = math.hypot(TOP, 14 * RUN); xm = X0 - 7 * RUN
        B("pale", xm, 7 * RISE + 1.03, z + (-.002 if z < -4 else .002), L * .985 if z < -4 else L * .82, .12, .1, rot=(0, a, 0), bevel=.012, cuts=6, wobble=.004)
        r = math.radians(a); l = (L * .985 if z < -4 else L * .82) / 2 - .02; zz = z + (.02 if z < -4 else -.02); print("INFO slot", tight.slot(back if z < -4 else long, T(xm + math.cos(r) * l, 7 * RISE + 1.03 - math.sin(r) * l, zz), T(xm - math.cos(r) * l, 7 * RISE + 1.03 + math.sin(r) * l, zz), .06, T(0, 0, 1 if z < -4 else -1)), flush=True)
    B("pale", (XL + .75) / 2, TOP + .98, ZB + .026, .75 - XL, .055, .05, bevel=.012, cuts=2); B("pale", (X0 + XR) / 2 + .05, 1.0, ZB + .026, XR - X0, .055, .05, bevel=.012, cuts=2)
    for x, y in ((.72, TOP + .99), (X0 + .03, .99)): soft("dark", *T(x, y, ZB + .036), .1, .066, .2, r=.014)
    for x, s in ((PX0 + .012, 1), (PX1 - .012, -1)):
        for i in range(15): B("wood" if i % 3 else "dark", x, TOP + .46, ZI + .1 + i * .196, .022, .92, .189, bevel=.005)
        B("pale", x + s * .012, TOP + .94, (ZI + PZ) / 2, .05, .055, PZ - ZI - .1, bevel=.012, cuts=5)
    for i in range(6): B("wood" if i % 3 else "dark", XL + .012, TOP + .46, ZB + .1 + i * .176, .022, .92, .17, bevel=.005)
    B("pale", XL + .03, TOP + .94, ZM, .05, .055, W - .1, bevel=.012, cuts=2)
    # handrail on the shop side, held on iron brackets, polished by hands
    p = [T(X0 - .1 - k * RUN * 1.55, .15 + RISE * (k * 1.55 + .5) + .86, ZI - .1) for k in range(8)]
    tube("rail", p, .024, M["pale"], res=12)
    for k in (0, 2, 4, 6):
        x, y, z = X0 - .1 - k * RUN * 1.55 - .1, .15 + RISE * (k * 1.55 + .5) + .86 + .1, ZI - .1
        tube("rb", [T(x, y - .02, z), T(x, y - .09, z + .02), T(x, y - .1, ZI - .02)], .009, M["iron"])

RW, RC = .42, (0.0, 4.75)
def wall_round(mat, x0, x1, y0, y1, z, r):
    """Back wall in one piece with a round hole and its deep reveal."""
    def f(bm):
        n = 48; ring = [(RC[0] + r * math.cos(2 * math.pi * k / n), RC[1] + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
        s = .56; corner = [(RC[0] - s, RC[1] - s), (RC[0] + s, RC[1] - s), (RC[0] + s, RC[1] + s), (RC[0] - s, RC[1] + s)]
        def sq(a):
            c, q = math.cos(a), math.sin(a); k = s / max(abs(c), abs(q)); return (RC[0] + c * k, RC[1] + q * k)
        outer = [sq(2 * math.pi * k / n) for k in range(n)]
        v = lambda p, d=0: bm.verts.new(T(p[0], p[1], z - d))
        A, C, D_ = [v(p) for p in ring], [v(p) for p in outer], [v(p, .14) for p in ring]
        for k in range(n):
            j = (k + 1) % n; bm.faces.new((A[k], C[k], C[j], A[j])); q = bm.faces.new((A[j], D_[j], D_[k], A[k])); q.smooth = True
        def grid(a0, a1, b0, b1):
            nx, ny = max(1, int((a1 - a0) / .5)), max(1, int((b1 - b0) / .5)); g = [[v((a0 + (a1 - a0) * i / nx, b0 + (b1 - b0) * j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
            for j in range(ny):
                for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        grid(x0, RC[0] - s, 0 if x0 > 0 else y0, y1); grid(RC[0] + s, x1, y0, y1); grid(RC[0] - s, RC[0] + s, y0, RC[1] - s); grid(RC[0] - s, RC[0] + s, RC[1] + s, y1)
        bm.loops.layers.uv.new("UVMap"); bm.normal_update()
        for q in bm.faces:            # the flat parts look into the stairwell (three +z = Blender -Y)
            if not q.smooth and q.normal.y > 0: q.normal_flip()
            if q.smooth:
                c = q.calc_center_median(); d = V((RC[0], c.y, RC[1])) - c
                if q.normal.dot(d) < 0: q.normal_flip()
    return put(_bm("rw", f), M[mat])

def round_window():
    x, y = RC; z = ZB
    lathe("rf", [(RW - .005, -.05), (RW - .005, .035), (RW + .012, .05), (RW + .055, .05), (RW + .07, .035), (RW + .07, 0)], M["dark"], T(x, y, z), (90, 0, 0), seg=48, cap=False, wobble=.002)
    for k in (-1, 1):
        h = math.sqrt(RW ** 2 - .14 ** 2)
        B("wood", x + k * .14, y, z - .06, .02, 2 * h, .022, bevel=.004); B("wood", x, y + k * .14, z - .06, 2 * h, .018, .02, bevel=.004)
    # ledge with a bell, a pebble and a sprig in a glass jar
    soft("pale", *T(x, y - RW - .1, z + .075), .92, .17, .035, r=.012, cuts=2)
    for s in (-1, 1): tube("lb", [T(x + s * .34, y - RW - .12, z + .13), T(x + s * .34, y - RW - .24, z + .03)], .01, M["dark"])
    yy = y - RW - .082
    lathe("pot", [(0, 0), (.04, 0), (.058, .07), (.066, .074), (.058, .084), (0, .078)], M["teal"], T(x + .33, yy, z + .08), seg=20)
    with instead(): foliage(.075, (M["leaf0"], M["leaf1"], M["leaf2"]), 200, .03, T(x + .33, yy + .14, z + .08))
    with own_dice(8): potted(T(x + .33, yy + .078, z + .08), .055)
    lathe("bl", [(.0, .075), (.018, .072), (.034, .05), (.042, .0), (.036, 0), (0, .04)], M["copper"], T(x - .3, yy, z + .08), seg=20); tube("blr", [T(x - .3, yy + .07, z + .08), T(x - .3, yy + .1, z + .08), T(x - .27, yy + .1, z + .1)], .006, M["verm"])
    lathe("pb", [(0, 0), (.035, .004), (.04, .016), (.02, .03), (0, .031)], M["iron"], T(x - .16, yy, z + .09), seg=12, wobble=.003)

def frames():
    """The tower on this very spot, drawn by earlier clerks: each picture is taller than the last."""
    for i, (x, w, h, c) in enumerate(((3.02, .3, .36, "dark"), (2.42, .32, .42, "wood"), (1.78, .32, .5, "dark"))):
        y = max(0, (X0 - x) / RUN * RISE) + 1.75 + h / 2 - .1
        with unit(x, ZB + .014, "+z", y):
            soft(c, 0, 0, 0, w + .07, .03, h + .07, r=.01)
            tight.dens(lb(P(f"house{i}", "paper", scale=5, wear=.2, grime=.4, image=brush.tower(i, h / w).save(f"house{i}")), 0, -.0215, 0, w * .96, .008, h * .97, bevel=0, wobble=.0004), 5)
            with own_dice(70 + i): tight.dens(soft("verm", -w * .5 + .062, -.0262, h * .5 - .068, .06, .003, .06, r=.0012, rot=(0, (4, -3, 5)[i], 0), wobble=.0008), 3)      # one red seal; written years were too small for the baked picture
        disc("iron", x, -ZB - .014, y + h / 2 + .06, .01, .012, 8)

def marks():
    """Clerks measured themselves against the post at the foot; names match the staff register."""
    with unit(4.57, ZI - .083, "-z"):
        pass
    with unit(3.47, ZB + .108, "+z"):
        for h, n in ((1.02, "トメ"), (1.13, "ハナ"), (1.21, "清"), (1.34, "千代"), (1.42, "キミ"), (1.58, "光")):
            lb("cream", 0, -.0005, h, .085, .002, .005, (0, R(-4, 4), 0), bevel=0, wobble=0); text("nm", n, "YuseiMagic-Regular.ttf", .036, "cream", (.012, -.003, h + .026))

def lights_and_lamps():
    # a paper lantern in the shaft, and a small oil lamp on a shelf at the top
    with at(2.25, -ZM, 4.42, rz=0): lantern(.17, .36, lampM, M["ink"], (0, 0, 0), "宿", M["ink"], CEIL - 4.42 - .36 - .1)
    light("shaft", "POINT", T(2.25, 4.3, ZM), 30, "ffab54", .16)
    light("foot", "POINT", T(3.75, 2.36, ZM), 13, "ffb060", .1)
    with at(XL + .15, -(ZB + .55), TOP + 1.28):
        soft("pale", 0, 0, -.018, .26, .4, .032, r=.01)
        cyl("copper", 0, 0, 0, .055, .035, 18, top=.045); lathe("ob", [(.05, .035), (.056, .06), (.02, .08), (.022, .095)], M["copper"], seg=18, cap=False)
        lathe("ch", [(.024, .09), (.043, .13), (.036, .19), (.022, .23)], shade, seg=18, cap=False)
        lathe("dm", [(0, 0), (.035, .004), (.05, .04), (.036, .085), (.03, .1), (0, .11)], M["verm"], (.01, -.13, 0), seg=18); disc("cream", .046, .13, .06, .02, .004, 12) if False else None
        with at(.01, -.13, 0, rz=90): disc("cream", 0, -.046, .062, .021, .006, 14); [disc("ink", s * .009, -.052, .065, .0035, .002, 6) for s in (-1, 1)]
        for i in range(3): lb(("navy", "plum", "gold")[i], .0, .13, .012 + i * .024, .15 - i * .012, .11, .022, (0, 0, R(-14, 14)), bevel=.004)
    light("top", "POINT", T(XL + .3, TOP + 1.5, ZB + .55), 11, "ffb566", .07)
    light("pass", "POINT", T(.5, TOP + 1.95, -1.25), 9, "ffae5c", .1)
    with at(.5, 1.25, TOP + 1.93): lantern(.085, .17, lampM, M["ink"], (0, 0, 0), None, None, .1)
    with at(4.44, -(ZM - .32), 1.72):       # lamp at the foot: a paper box on the wall
        soft("dark", .15, 0, .0, .03, .2, .34, r=.006); lb(shade, .08, 0, 0, .1, .14, .24, bevel=.006, wobble=.001)
        for s in (-1, 1): lb("dark", .08, 0, s * .125, .125, .165, .016, bevel=.003); [lb("dark", .08 - .055, k * .073, 0, .014, .014, .25, bevel=.002, wobble=0) for k in ((-1, 1) if s > 0 else ())]
    light("box", "POINT", T(4.25, 1.75, ZM - .3), 6, "ffb566", .07)
    # cool: moonlight through the round window, a breath through the bedroom door
    light("moon", "AREA", T(RC[0], RC[1] + .1, ZB - .5), 15, "8fb2ee", .7, "cool", (90, 0, 180), .7)
    light("moon2", "AREA", T(.5, TOP + 1.2, PZ + .5), 5, "7da4e6", .8, "cool", (90, 0, 0), 1.6)
    light("spillS", "AREA", T(4.0, 1.2, -3.2), 9, "ffb060", .8, "warm", (90, 0, 0), 1.8)      # the lit shop behind the noren
    light("spillR", "AREA", T(.5, TOP + 1.1, PZ + .4), 5, "ffb070", .8, "warm", (90, 0, 0), 1.6)

def things():
    # foot: apron on a hook, geta, broom, crates of bottles kept clear of the walking line
    with unit(XR - .005, ZM + .1, "-x"):
        soft("wood", -.02, 0, 1.62, .72, .03, .09, r=.012)
        for k in range(4):
            x = -.3 + k * .19; tube("hk", [(x, -.015, 1.62), (x, -.07, 1.6), (x, -.08, 1.64)], .008, M["iron"])
        cloth("navy", .08, -.085, 1.6, .34, .82, .03); lb("cream", .08, -.125, 1.12, .13, .004, .1, bevel=0, wobble=.004, cuts=1); text("ap", "夜", "YujiBoku-Regular.ttf", .07, "navy", (.08, -.13, 1.12))
        lathe("hat", [(.17, -.05), (.1, -.012), (.03, .02), (0, .024)], M["straw"], (-.3, -.1, 1.52), (72, 0, 0), seg=26, cap=False)
    for s in (-1, 1):
        with at(4.36 + s * .058, 4.36, .012, rz=6 * s + 4):
            soft("wood", 0, 0, .046, .088, .22, .018, r=.007)
            for y in (-.05, .06): lb("dark", 0, y, .018, .082, .022, .04, bevel=.003)
            tube("st", [(-.034, .0, .056), (0, -.065, .078), (.034, .0, .056)], .006, M["verm"])
    with at(4.5, 4.52, 0, rx=-7, ry=4):
        tube("br", [(0, 0, .28), (0, 0, 1.3)], .012, M["pale"]); lathe("bh", [(.075, 0), (.06, .12), (.03, .27), (.014, .31), (0, .31)], M["straw"], (0, 0, 0.01), seg=14, wobble=.006)
        for z in (.2, .25): lathe("bt", [(.043 - (z - .2) * .2, z), (.045 - (z - .2) * .2, z + .012)], M["verm"], (0, 0, .01), seg=14, cap=False)
    # somebody reads on the way up: books left on the wall side of three steps; a cup
    for i, n in ((4, 3), (9, 2)):
        y = (i + 1) * RISE; x = X0 - (i + .5) * RUN
        for k in range(n):
            a = R(-16, 16); m = ("verm", "teal", "gold", "plum", "navy")[(i + k) % 5]; h = R(.024, .036)
            soft(m, *T(x, y + h / 2, ZB + .16), .13, .18, h, r=.005, rot=(0, 0, a)); lb("paper", *T(x, y + h / 2, ZB + .16), .134, .17, h - .011, (0, 0, a), bevel=0, wobble=0); y += h
    lathe("cup", [(0, 0), (.028, 0), (.037, .03), (.038, .075), (.033, .075), (.03, .02), (0, .016)], M["jade"], T(X0 - 6.5 * RUN, 7 * RISE, ZB + .14), seg=20)
    # passage: a rag runner, slippers by the door, a stack of folded bedding, a print
    B("navy", .5, TOP + .005, -2.0, .62, .01, 2.2, bevel=0, wobble=.004, cuts=6)
    for k in range(9): B(("coral", "cream", "gold")[k % 3], .5, TOP + .0115, -2.95 + k * .238, .6, .002, .055 + .02 * (k % 2), bevel=0, wobble=.003, cuts=3)
    for s in (-1, 1):
        with at(.84 + s * .056, .84, TOP, rz=184 + s * 5):
            soft("coral", 0, 0, .012, .09, .23, .02, r=.009); lathe("sl", [(.046, -.055), (.045, 0), (.036, .035), (0, .05)], M["coral"], (0, -.045, .018), (0, 0, 0), seg=14, wobble=0) if False else soft("verm", 0, -.055, .035, .088, .1, .04, r=.018, taper=(.8, .8))
    with unit(PX0 + .028, -1.9, "+x", TOP):
        soft("wood", 0, -.0, 1.52, .4, .025, .54, r=.01); tight.dens(lb(P("wave", "paper", scale=5, wear=.2, grime=.4, image=brush.wave().save("wave")), 0, -.014, 1.52, .33, .006, .47, bevel=0, wobble=.001), 2)
    with unit(PX1 - .028, -2.75, "-x", TOP):   # a shallow shelf with folded quilts, off the walking line
        soft("pale", 0, -.07, 1.3, .74, .17, .03, r=.01)
        for s in (-1, 1): tube("sb", [(s * .28, -.13, 1.285), (s * .28, -.015, 1.17)], .009, M["iron"])
        for k, m in enumerate(("cream", "coral", "teal")): soft(m, .1, -.07, 1.345 + k * .06, .36, .145, .06, r=.027, wobble=.004)
        lathe("tin", [(0, 0), (.05, 0), (.05, .1), (.053, .102), (.053, .13), (.045, .135), (0, .135)], M["jade"], (-.24, -.07, 1.315), seg=24)

def cloth(mat, x, y, top, w, h, amp):
    """Hanging cloth, gathered at the hook."""
    def f(bm):
        g = []
        for j in range(15):
            v = j / 14; row = []
            for i in range(19):
                u = i / 18 * 2 - 1; ww = w / 2 * (.12 + .88 * min(1, v * 2.4) ** .7)
                row.append(bm.verts.new((x + u * ww, y - .012 + math.sin(u * 7) * amp * (1 - v * .4) * .8 - .02 * v, top - v * h - .05 * (1 - u * u) * v)))
            g.append(row)
        for j in range(14):
            for i in range(18): bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1])).smooth = True
        bm.loops.layers.uv.new("UVMap"); bm.normal_update()
        if sum(q.normal.y for q in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return put(_bm("cl", f), M[mat])

def room_door():
    """Passage side of the bedroom's doorway: a real opening x 0.02..0.98, y 3.2..5.22."""
    z = PZ
    B("plaster", .5, TOP + 2.2, z + .02, PX1 - PX0, .4, .04, bevel=0)
    for s in (-1, 1): B("dark", .5 + s * .52, TOP + 1.02, z - .01, .08, 2.06, .1, bevel=.014, cuts=2, wobble=.003)
    B("dark", .5, TOP + 2.07, z - .01, 1.1, .1, .11, bevel=.016, cuts=2); soft("pale", *T(.5, TOP + .006, z - .02), 1.0, .12, .03, r=.008)
    with unit(.5, z - .066, "-z", TOP + 2.2): soft("pale", 0, 0, 0, .34, .02, .13, r=.008); text("rn", "ひとやすみ", "YujiBoku-Regular.ttf", .055, "ink", (0, -.0115, 0))
    # the painted card that said "upstairs" in the shop has a twin going down
    with unit(4.0, ZI - .008, "-z", 2.42): soft("paper", 0, 0, 0, .3, .012, .15, r=.003); text("dn", "店", "YujiBoku-Regular.ttf", .11, "ink", (0, -.0075, 0))
    for s in (-1, 1): B("dark", 4 + s * .505, 1.1, ZI - .035, .085, 2.22, .07, bevel=.014, cuts=2)
    B("dark", 4, 2.2, ZI - .035, 1.1, .12, .08, bevel=.014, cuts=2)
    for s in (-1, 1): B("dark", 4 + s * .4585, 1.075, ZI + .018, .018, 2.13, .1, bevel=.004, wobble=.001)      # lines the cut through the wall: between the two frames its plaster end stood bare, a bright strip from floor to top

with group("stairs"):
    treads(); shell(); round_window(); frames(); marks(); lights_and_lamps(); things(); room_door()
# helpers that only stop light: the shop and the bedroom at either end
for x, y, z, sx, sy, sz in ((4, 1.2, -2.2, 3, 2.6, .05), (.5, TOP + 1.2, .6, 2.4, 2.8, .05), (2, 2.9, -2.0, 5.4, .05, 3.0), (2, -.12, -4, 6, .05, 3)):
    B("dark", x, y, z, sx, sy, sz, bevel=0).pop("bake", None)

for o in bpy.data.objects:
    if o.type == "MESH" and o.get("bake") is None: pass
CAMS = {"foot": ((4.0, 1.55, -3.0), (3.5, 1.7, -4.4)), "up": ((4.1, 1.55, -4.1), (1.2, 3.6, -4.1)), "mid": ((2.3, 2.95, -4.05), (0.0, 4.5, -4.35)), "top": ((.3, 4.75, -3.3), (0.0, 4.6, -4.6)),
        "pass": ((.45, 4.75, -4.0), (.5, 4.4, -.5)), "down": ((.5, 4.75, -4.05), (3.8, 1.2, -4.1)), "pic": ((2.55, 3.0, -3.75), (2.35, 2.95, -4.6)), "pic2": ((3.05, 2.6, -3.7), (2.8, 2.35, -4.6)), "wave": ((.75, 4.75, -1.75), (0, 4.7, -1.95)), "wall": ((.1, 4.75, -4.2), (1.0, 4.6, -2.6)), "plant": ((.45, 4.75, -3.7), (.25, 4.35, -4.6)), "back": ((.5, 4.75, -.9), (.3, 4.5, -4.6))}
tris("stairs")
if "--preview" in sys.argv: views("prev", "stairs", CAMS)
else:
    path = [(X0 - i * RUN, (i + .5) * RISE + h, z) for i in range(0, 15, 2) for h in (1.0, 1.55) for z in (-3.8, -4.1, -4.4)] + [(x, h, z) for x in (3.7, 4.0, 4.4) for h in (.9, 1.55) for z in (-2.4, -3.3, -3.9, -4.4)]
    path += [(x, TOP + h, z) for x in (-.4, .2, .8) for h in (.9, 1.55) for z in (-3.7, -4.4)] + [(x, TOP + h, z) for x in (.15, .5, .85) for h in (.9, 1.55) for z in (.4, -.8, -1.6, -2.4, -3.2)] + [(-.5, TOP + 1.5, -2.7), (-1.0, TOP + 1.5, -2.6), (-.3, TOP + 1.5, -3.2)]
    tight.start([T(*p) for p in path])
    ob = bake("game_stairs", "stairs", 3072, 64, 2, margin=.0016); ob["bake"] = "stairs"; ob.data.name = "m_stairs"; export("game_stairs")
