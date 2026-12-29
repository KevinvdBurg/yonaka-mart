"""The hill where the parade passes, before dawn. Contract: three (x, y, z) = Blender (x, -z, y).
Arrival: Blender (0, -8) looking +Y. Walkable height = max(0, (4 + y) * 0.13). Ridge for the parade at Blender y = 16, z = 3."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.dirname(__file__))
from game_bridge import *
import green
from green import dense, carve, boulder, shrub, terrain, painted_ground, mossy

def smooth(a, b, v):
    t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t)

def walk(y): return max(0, (4 + y) * .13)

def pathx(y): return .7 * math.sin(y * .42 + .4) * smooth(-7.5, -4, y) * (1 - smooth(.5, 3, y))

def height(x, y, notch=False):
    """notch=True cuts the upper flight of the stairs from the street (game_lanes, steps_hill) into the front edge."""
    if notch and y < -9.4 and abs(x) < 2.8:
        s = 4.5 * max(0, min(1, (21 + y) / 11)) - 4.5
        k = smooth(.95, 2.4, abs(x)); return (s - .16) * (1 - k) + height(x, y) * k
    n = noise.noise(Vector((x * .18, y * .18, 2)))
    z = walk(min(y, 11.5))
    if y > 11.5: z += smooth(11.5, 16, y) * (3.0 - walk(11.5))
    if y > 16.5: z -= smooth(16.5, 21, y) * 4.5                     # behind the ridge it falls, so only sky is there
    z += n * .5 * smooth(5.5, 9, abs(x)) * (1 - smooth(13, 15.5, y))
    z += noise.noise(Vector((x * .5, 0, 8))) * .22 * smooth(13, 15.5, y)     # a soft, uneven crest
    z += max(0, x - 7) * .16 * (1 - smooth(13, 15.5, y))
    edge = -4.5 + n * .7 - .6 * smooth(2, 6, y) * (1 - smooth(8, 12, y))
    if x < edge:                                                    # the left side drops away to the sea
        d = edge - x; spine = smooth(12.6, 15.6, y) * (1 - smooth(16.6, 19, y)) * smooth(-13.5, -9.5, x)
        z -= min(13, d * d * .9 if d < 1.5 else 2 + (d - 1.5) * 1.3) * (1 - spine)
    return z

def cedar(M, x, y, h, r, lean=0):
    """Old cedar: thick furrowed trunk, roots, and flat drooping tiers of needles."""
    z = height(x, y)
    trunk((x, y, z), h, r, M["bark"], (lean, 0), roots=9)
    for k in range(14):
        a = k * 6.28 / 14 + R(-.15, .15); tube("furrow", [(x + math.cos(a) * r * 1.55, y + math.sin(a) * r * 1.55, z), (x + math.cos(a) * r * .98, y + math.sin(a) * r * .98, z + h * .2), (x + lean * .6 + math.cos(a + .3) * r * .72, y + math.sin(a + .3) * r * .72, z + h * .65)], r * .11, M["bark"], radii=[1.3, 1, .5])
    tiers = 8
    for i in range(tiers):
        t = i / (tiers - 1); zz = z + h * (.52 + .66 * t); rr = 1.75 - 1.25 * t
        for k in range(4 if i < 5 else 3):
            a = k * 6.28 / (4 if i < 5 else 3) + i * 1.3 + R(-.3, .3)
            c = Vector((x + lean * min(1, .52 + .66 * t) + math.cos(a) * rr * .62, y + math.sin(a) * rr * .62, zz + R(-.2, .2)))
            tube("bough", [(x + lean * .8, y, zz + .25), tuple(c + Vector((0, 0, .1)))], r * .16, M["bark"], radii=[1, .4])
            rock(tuple(c), rr * .42, M["leaf0"], (1.25, 1.15, .42), rough=.6, smooth=True)
            dabs("needle", c, (rr * .72, rr * .72, rr * .24), 130, .11, M["leaf0" if k % 2 else "leaf1"])
    foliage(.45, [M["leaf0"], M["leaf1"]], 160, .12, (x + lean, y, z + h * 1.24), squash=(.8, .8, 1.7), core=False)

def rope(pts, r, mat, straw_mat, sag=.0):
    tube("shime", pts, r, mat, radii=[.45, .9, 1.25, .9, .45][:len(pts)], res=12)

def shide(M, x, y, z, s=1.0):
    """Zigzag paper streamer."""
    w = .085 * s; d = .11 * s; off = 0
    for i in range(3):
        box("shide", (w, .006, d * 1.15), M["white"], (x + off, y - i * .002, z - d * (i + .5)), (0, R(-4, 4), R(-12, 12)), bevel=0, wobble=0)
        off += w * .55

# stones by the seat lean together, the rest lie alone
BOULDERS = ((-4.35, -2.05, .52), (-3.72, -1.72, .24), (-4.62, -1.45, .2), (-2.02, -4.0, .2), (-3.95, -3.85, .26), (-4.5, 2.0, .42), (-4.05, 2.5, .2), (6.4, -5.2, .58), (5.75, -5.5, .26), (-4.3, -7.2, .48), (-3.75, -7.45, .22), (-5.0, 7.4, .62), (7.2, 2.6, .38))

def build():
    reset(47); sky("2e4a78", "b08a98", .8, "2b4560")
    M = mats(); green.init((-.55, -.55, .55))
    M["old"] = mossy("oldstone", "75828a", "4d5f6b", "a3aca4"); M["old2"] = mossy("oldstone2", "66706f", "465460", "8f978c"); M["oldwood"] = mossy("oldwood", "6b5442", "43393a", "977a5a", soil="4d4438"); M["cutwood"] = painted("cutwood", "bd9058", light="e8cb92", dark="80573c", scale=5, wear=0, grime=.2)
    warm = glow("amber", "ffd07e", 3.0, edge="ee8a32")
    pane = glow("pane", "ffc36a", 1.6, edge="e5862f")
    townlit = [glow("t0", "ffd28a", 2.6, edge="f0a048"), glow("t1", "ffb45c", 2.2, edge="d9682e"), glow("t2", "ffe4ac", 3.0, edge="f2a045")]
    P = painted
    M["meadow"] = P("meadow", "66793f", scale=1.6, wear=0, grime=.3); M["meadow2"] = P("meadow2", "55703f", scale=1.6, wear=0, grime=.3)
    M["meadow3"] = P("meadow3", "85843f", scale=2, wear=0, grime=.2); M["cliff"] = P("cliff", "5a605c", scale=.7, wear=0, grime=.3, stretch=(1, 1, .5))
    M["sea"] = P("sea", "27486a", light="5f88a0", scale=.35, stretch=(.25, 1, 1), wear=0, grime=0, contrast=1.3)
    M["glint"] = P("glint", "8fb4bd", scale=1, wear=0, grime=0); M["farland"] = P("farland", "31465a", scale=.3, wear=0, grime=0)
    M["roof"] = P("roof", "56738c", scale=3, wear=.3); M["wall"] = P("wall", "d8c8a8", scale=2, wear=.3)

    import ground as GR                      # one land with the stairs from the street; here and not above, for it asks this file for height()
    lie_of = lambda x, y: GR.meadow(*GR.from_hill(x, y)) - GR.HILL[2]
    M["dirt"] = P("track", "9c8462", scale=2.2, wear=0, grime=.3)
    with group("ground"):
        def lie(x, y, z):
            """What lies on the ground here: the trodden path, bare earth where people sit and where water runs, moss in the shade, dry grass on the crest."""
            n = noise.noise(Vector((x * .5, y * .5, 5))); d = abs(x - pathx(y)); steep = abs(height(x + .3, y) - height(x - .3, y))
            sit = max(1 - math.hypot(x + 2.5, y + 3.5) / 1.5, 1 - math.hypot(x - 3.9, y + 1.0) / 1.5, .9 - math.hypot(x, y - 1.2) / 1.7)
            foot = max([0.] + [1.05 - (math.hypot(x - a, y - b) - r) / .5 for a, b, r in FEET])
            return dict(wpath=(1.05 - d / .72) * (1 if -13 < y < 2.6 else 0) if d < 2 else 0, wearth=max(0, sit * 1.0, foot * .5), wmoss=max(0., .8 - abs(x + 3.4 + n) / 2.2 if y < 5 else 0, foot * .72, .9 - math.hypot(x, y - 7) / 3.6), wdry=max(0, smooth(12.5, 15.5, y) * .7, .75 - abs(x + 5.0 + n) / 1.0, noise.noise(Vector((x * .3, y * .3, 21))) * 1.3 - .1), wcliff=1. if x < -4 and (height(x, y) < walk(y) - 1.4 or steep > .5) else 0)
        FEET = [(x, y, r) for x, y, r in BOULDERS] + [(-3.0, -3.0, .5), (-2.9, 6.3, .8), (3.0, 6.7, .8)]
        near = GR.quilt("land", GR.lines((-26, 24, .34), (24, 24.6, .3)), GR.lines((-13, -11.984615, .1), (-11.984615, 9, .34), (9, 22, .45), (22, 23, .5), (23, 28, 1.25)), lambda x, y: GR.meadow_sheet(*GR.from_hill(x, y)) - GR.HILL[2], M["meadow"], lambda x, y, h: max(h) > -16)
        terrain(near, GR.top_paint(), lambda x, y, z: GR.top_w(*GR.from_hill(x, y), lie(x, y, z)))
        here, there = carve(near, lambda x, y: -6 < x < 8 and -10.5 < y < 6.5); dense(here, 1.5); dense(there, .45)
        # pebbles and flat stones edge the winding path
        y = -10.5
        had = set(bpy.data.objects)
        while y < 2.6:
            for s in (-1, 1):
                if R(0, 1) < .8: x = pathx(y) + s * R(.55, .75); rock((x, y + R(-.15, .15), height(x, y, True) + .01), R(.04, .11), M[random.choice(("stone", "pale", "sdark"))], sub=1)
            if R(0, 1) < .55: x = pathx(y) + R(-.25, .25); rock((x, y, height(x, y, True) + .022), R(.14, .24), M["path"], (1.2, 1, .2))
            y += .34
        # where the paving begins nothing lies through it: the loose stones of the path stop short, and the last of the way is a few stepping stones
        for o in set(bpy.data.objects) - had:
            if o.location.y > 1.3 or (o.location.y > -.75 and abs(o.location.x) < .5): bpy.data.objects.remove(o)
        STEPPING = ((.1, 1.2, .21), (-.17, .68, .2), (.15, .17, .2), (-.07, -.36, .17))
        with GR.quiet(18):
            for x, y, r in STEPPING:        # flat, sunk into the track: a finger or two of each stands proud
                q = [height(x + a, y + b) for a, b in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r))]
                o = lathe("stepstone", [(0, -.05), (r * 1.08, -.035), (r * 1.04, .012), (r * .86, .03), (0, .036)], M["path" if r > .18 else "stone"], (x, y, q[0] - .004), (math.degrees(math.atan2(q[3] - q[4], 2 * r)), -math.degrees(math.atan2(q[1] - q[2], 2 * r)), R(0, 60)), seg=7, smooth=False, wobble=.016)
                o.scale = (1.18, .92, 1)
        # stone steps up to the shrine
        for i in range(9):
            y = 1.75 + i * .3; top = walk(y + .15) + .02
            x = -.9
            while x < .85:
                w = min(R(.5, .9), .92 - x)
                if w > .2: box("step", (w - .05, .27, .2), M["path" if R(0, 1) < .7 else "pale"], (x + w / 2, y, top - .09), (0, 0, .4 * R(-2, 2)), bevel=.035, wobble=.009, cuts=1)
                x += w
            for s in (-1, 1): rock((s * R(1.11, 1.18), y, top - .04), R(.11, .14), M["sdark"])
        # ---------------- the little shrine
        sz = walk(5)
        with at(0, 5.0, sz):
            for i in range(2):
                for j in range(5): box("plinth", (.44, 1.6 - i * .2, .17), M["stone" if (i + j) % 3 else "sdark"], (-.9 + j * .45 + (i % 2) * .02, .25, -.03 + i * .16), bevel=.04, wobble=.02, cuts=1)
            box("floor", (1.65, 1.15, .1), M["plank"], (0, .3, .34))
            with GR.quiet(4): box("joist", (1.5, 1.0, .1), M["dark"], (0, .3, .25), bevel=.01)
            box("back", (1.2, .08, 1.05), M["wood"], (0, .72, .9))
            for s in (-1, 1):
                box("side", (.08, .7, 1.05), M["wood"], (s * .6, .4, .9))
                for yy in (-.2, .72): box("post", (.11, .11, 1.2), M["dark"], (s * .72, yy, .98), bevel=.02)
                box("door", (.5, .05, .82), M["wood"], (s * .28, .08, .82), bevel=.01)
                for k in range(4): box("lattice", (.022, .03, .78), M["dark"], (s * (.1 + k * .12), .045, .82), bevel=0)
                for k in range(3): box("cross", (.5, .03, .022), M["dark"], (s * .28, .04, .55 + k * .27), bevel=0)
            box("slit", (.04, .02, .7), warm, (0, .1, .82), bevel=0, wobble=0)
            box("lint", (1.72, .14, .12), M["dark"], (0, -.2, 1.52), bevel=.025); box("lint2", (1.3, .12, .1), M["dark"], (0, .1, 1.3), bevel=.02)
            with at(0, .28, 1.58):
                roof(1.7, 1.25, .72, M["copper"], M["dark"], over=.34, gable=M["wood"], up=.14)
                for s in (-1, 1):
                    for e in (-1, 1): tube("chigi", [(s * .95, -e * .14, .72), (s * 1.02, e * .26, 1.22)], .032, M["gold"])
                for k in range(5): lathe("log", [(0, -.14), (.05, -.13), (.05, .13), (0, .14)], M["dark"], (-.62 + k * .31, 0, .95), (90, 0, 0), seg=10)
            dabs("moss", (-.7, -.15, 1.75), (.5, .25, .08), 260, .028, M["moss"]); dabs("moss", (.55, .7, 2.15), (.4, .25, .08), 160, .028, M["moss"])
            # offering box and steps
            box("saisen", (.62, .3, .3), M["plank"], (0, -.34, .24), bevel=.02)
            for k in range(6): box("slat", (.05, .26, .025), M["dark"], (-.22 + k * .088, -.34, .4), bevel=0)
            # rope and paper across the front
            rope([(-.76, -.3, 1.38), (-.4, -.31, 1.29), (0, -.32, 1.25), (.4, -.31, 1.29), (.76, -.3, 1.38)], .055, M["straw"], M["straw"])
            for x in (-.42, 0, .42): shide(M, x - .06, -.37, 1.24, 1.15)
            for x in (-.22, .22): tube("tassel", [(x, -.33, 1.24), (x, -.34, 1.05)], .03, M["straw"], radii=[.6, 1.5])
            tube("bellcord", [(0, -.34, 1.2), (.02, -.4, .55)], .022, M["red"])
            lathe("bell", [(0, -.07), (.065, -.045), (.075, 0), (.06, .045), (0, .07)], M["gold"], (0, -.36, 1.17), seg=14)
            lettering("name", "山の宮", .14, M["cream"], (0, -.285, 1.52), vertical=False)
        light("slit", "POINT", (0, 4.6, sz + .9), 6, "ffab52", .1)
        for s in (-1, 1):     # a pair of small stone lamps beside the steps
            x, y = s * 1.35, 3.6; z = height(x, y)
            lathe("l0", [(.2, -.05), (.2, .08), (0, .08)], M["sdark"], (x, y, z), seg=6, smooth=False)
            lathe("l1", [(.09, .06), (.07, .5), (.17, .56), (.17, .62), (0, .62)], M["stone"], (x, y, z), seg=12)
            box("g", (.17, .17, .18), warm, (x, y, z + .72), bevel=.01, wobble=0)
            for a in (-1, 1):
                for b in (-1, 1): box("lp", (.045, .045, .2), M["stone"], (x + a * .1, y + b * .1, z + .72), bevel=.006)
            lathe("l3", [(.28, .82), (.16, .9), (.05, .98), (.07, 1.02), (0, 1.07)], M["stone"], (x, y, z), seg=6, smooth=False)
            for dx, dy in ((0, -.2), (-s * .2, 0)): light("sl", "POINT", (x + dx, y + dy, z + .72), 6, "ffa04a", .05)
        # ---------------- the shelter hut
        hz = height(5, -.2) - .04
        with at(5.1, .1, hz, rz=-24):
            box("hfloor", (2.5, 1.9, .16), M["stone"], (0, 0, .06), bevel=.04, wobble=.015, cuts=2)
            box("hback", (2.2, .1, 1.7), M["wood"], (0, .75, 1.0)); box("hr", (.1, 1.5, 1.7), M["wood"], (1.05, 0, 1.0))
            for i in range(14): box("hbat", (.035, .03, 1.7), M["dark"], (-1.0 + i * .155, .69, 1.0), bevel=0)
            for x in (-1.08, 1.08):
                for y in (-.75, .75): box("hpost", (.12, .12, 2.2), M["dark"], (x, y, 1.175), bevel=.02, cuts=1, wobble=.008)
            box("hbeam", (2.4, .13, .13), M["dark"], (0, -.76, 1.9), cuts=3, wobble=.012)
            # left wall with a lit window facing the path
            box("lw0", (.1, 1.5, .8), M["wood"], (-1.05, 0, .55)); box("lw1", (.1, 1.5, .28), M["wood"], (-1.05, 0, 1.78))
            for y in (-.55, .55): box("lw2", (.1, .4, .7), M["wood"], (-1.05, y, 1.3))
            with at(-1.05, 0, 1.29, rz=-90): window(.68, .66, M["dark"], pane, nx=3, ny=2)
            # front window beside the open doorway
            box("fw0", (1.0, .1, .82), M["wood"], (-.55, -.7, .55)); box("fw1", (1.0, .1, .32), M["wood"], (-.55, -.7, 1.74))
            box("fw2", (.16, .1, .65), M["wood"], (-.98, -.7, 1.28)); box("fw3", (.16, .1, .65), M["wood"], (-.12, -.7, 1.28))
            with at(-.55, -.73, 1.27): window(.66, .6, M["dark"], pane, nx=3, ny=2)
            box("bench", (.95, .34, .07), M["plank"], (.52, .42, .52)); [box("bl", (.07, .26, .4), M["dark"], (x, .42, .3)) for x in (.12, .9)]
            with GR.quiet(3): box("chest", (.76, .27, .36), M["wood"], (.51, .42, .3), bevel=.01)
            with at(0, 0, 1.98): roof(2.3, 1.7, .68, M["tile"], M["sdark"], over=.33, gable=M["wood"])
            lantern(.13, .3, warm, M["ink"], (.55, -.86, 1.37), "休", M["ink"], .18)
            dabs("moss", (.5, -.5, 2.45), (.6, .3, .1), 200, .03, M["moss"])
        light("hutwin", "AREA", (4.0, .3, hz + 1.3), 14, "ffb259", .5, rot=(0, -90, -24)); light("hutlan", "POINT", (5.3, -1.0, hz + 1.4), 18, "ffa64a", .1); light("hutin", "POINT", (5.4, .2, hz + 1.5), 16, "ffb45e", .2)
        # the stump somebody sits on: a skin that runs out into its roots, moss on the shady side, a cushion worn flat, a cup left behind
        x, y = -3.0, -3.0; z = height(x, y); random.seed(12)
        n0 = set(bpy.data.objects); green.stump((x, y, z), .33, .23, M["oldwood"], M["cutwood"], M["wood"], height)
        for o in set(bpy.data.objects) - n0: dense(o, 2.6)
        cx, cy = -3.62, -3.52; cz = height(cx, cy); dense(boulder((cx, cy, cz), .15, M["old"], (1.25, 1, .42), .2, 2, height), 2.4)      # a flat stone for a table
        dense(lathe("cup", [(.024, 0), (.03, .004), (.034, .05), (.036, .062), (.032, .062), (.029, .014), (0, .012)], M["cream"], (cx - .01, cy + .01, cz + .1), seg=16, wobble=.001), 3); lathe("tea", [(.03, 0), (0, .001)], M["dark"], (cx - .01, cy + .01, cz + .142), seg=12, cap=False)
        for fx, fy, l in ((-4.02, -2.55, .3), (-3.35, -1.95, .22), (-4.35, -3.4, .26), (-3.95, -6.75, .3), (-4.15, 1.45, .3)): green.fern((fx, fy, height(fx, fy)), l, 8, R(-.4, .5))
        # ---------------- meadow: brushed clumps, flowers, stones, fallen needles
        tuft = [[], [], [], []]
        def clear(x, y):
            return (abs(x - pathx(y)) > .72 or y > 4) and not (abs(x) < 1.6 and 1.4 < y < 6.4) and not (3.4 < x < 6.6 and -1.3 < y < 1.6) and math.hypot(x + 3, y + 3) > .7 and height(x, y) > walk(y) - 1.6
        for _ in range(1900):
            near = R(0, 1) < .68
            x, y = (R(-5.6, 8), R(-10.5, 5)) if near else (R(-7, 16), R(2, 16.5))
            if not clear(x, y) or noise.noise(Vector((x * .62, y * .62, 5))) < R(-.12, .1): continue      # grass stands in groups, the painted ground shows between
            k = random.choice((0, 0, 1, 1, 2, 3 if R(0, 1) < .4 else 1))
            tuft[k].append((x, y, height(x, y), R(.09, .26) if near else R(.18, .34), 8 if near else 5, .08 if near else .14, .012 if near else .022))
        for _ in range(300):        # either side of the top of the steps, where one looks back at the town
            x, y = random.choice((-1, 1)) * R(1.25, 7.5), R(-13, -9.2); tuft[random.choice((0, 0, 1, 2))].append((x, y, height(x, y, True), R(.1, .27), 7, .08, .013))
        for _ in range(330):        # the crest of the ridge and the lip of the drop, against the sky
            x, y = R(-23, 23), R(15.3, 16.7); tuft[random.choice((0, 1))].append((x, y, height(x, y), R(.2, .42), 5, .16, .024))
        for _ in range(190):
            y = R(-10, 12); x = -4.6 + noise.noise(Vector((-4.6 * .18, y * .18, 2))) * .9 + R(-.45, .25); tuft[random.choice((1, 2))].append((x, y, height(x, y), R(.16, .34), 8, .1, .014))
        for _ in range(300):        # grass spilling over the edges of the track
            y = R(-10.5, 1.8); x = pathx(y) + random.choice((-1, 1)) * R(.55, .78); tuft[random.choice((0, 1, 2))].append((x, y, height(x, y), R(.05, .13), 6, .07, .013))
        # no grass through the stepping stones (the clumps go under the ground, so that the dice fall as before)
        bare = lambda t: [(c[0], c[1], c[2] - (1 if any(math.hypot(c[0] - x, c[1] - y) < r + .14 for x, y, r in STEPPING) or (abs(c[0]) < 1.02 and 1.45 < c[1] < 4.4) else 0)) + c[3:] for c in t]
        for t, m in zip(tuft, ("leaf1", "leaf2", "meadow3", "straw")): blades("tuft", bare(t), M[m], .55)
        for x, y in ((-1.9, -5.6), (1.7, -6.6), (2.3, -4.2), (-2.4, -1.2), (2.6, -1.8), (-1.8, .8), (-3.9, -5.0), (3.6, -6.2), (-2.9, 1.9), (2.6, 2.4), (-4.0, -1.0), (1.6, -8.4), (-1.5, -7.6), (6.2, -3.4), (3.0, 7.5), (-3.2, 8.4)):
            col = random.choice(("white", "gold", "white", "red"))
            for _ in range(15):
                fx, fy = x + R(-.45, .45), y + R(-.45, .45); h = R(.13, .3); z = height(fx, fy)
                tube("stem", [(fx, fy, z), (fx + R(-.03, .03), fy, z + h)], .004, M["leaf1"])
                for k in range(5):
                    a = k * 1.256; mesh("petal", [(fx, fy, z + h), (fx + math.cos(a - .5) * .034, fy + math.sin(a - .5) * .034, z + h + .012), (fx + math.cos(a) * .048, fy + math.sin(a) * .048, z + h + .016), (fx + math.cos(a + .5) * .034, fy + math.sin(a + .5) * .034, z + h + .012)], [(0, 1, 2, 3)], M[col])
        for _ in range(45):
            x, y = R(-5, 10), R(-10, 11)
            if clear(x, y): r = R(.07, .22); boulder((x, y, height(x, y)), r, M[random.choice(("old", "old2"))], (1, .8, .6), .3, 2 if r > .12 else 1, height, 5)
        for x, y, r in BOULDERS: dense(boulder((x, y, height(x, y)), r, M["old" if r > .3 else "old2"], (1, R(.75, .95), R(.6, .85)), R(.25, .38), 3 if r > .24 else 2, height), 2.2 if x < 0 else 1.6)
        skirt = [[], [], []]                                            # grass that grows over the foot of stones and roots, longer than elsewhere
        for x, y, r in list(BOULDERS) + [(-3.0, -3.0, .44)]:
            for k in range(int(9 + r * 34)):
                a = R(0, 6.28); q = r * R(.8, 1.12) + .03; fx, fy = x + math.cos(a) * q, y + math.sin(a) * q * .9
                if noise.noise(Vector((fx * 2.2, fy * 2.2, 3))) > -.12: skirt[random.randrange(3)].append((fx, fy, height(fx, fy), R(.07, .2), 6, .05, .011))
        for t, m in zip(skirt, ("leaf1", "leaf2", "meadow3")): blades("tuft", t, M[m], .7)
        for _ in range(130):        # rocks and scrub break up the end of the ridge and the drop
            x, y = R(-13, -5.6), R(2, 17); z = height(x, y)
            if y > 13.5 and x > -9: continue
            if R(0, 1) < .4: boulder((x, y, z), R(.2, .65), M[random.choice(("old", "old2"))], (1, .85, .7), .3, 2, height, 6)
            elif R(0, 1) < .6: shrub((x, y, z - .05), R(.25, .55), .19, clumps=3, cover=.8, loose=0)
        lit_ = []
        for _ in range(420):
            x, y = R(-4.5, 4.5), R(-9, 9); lit_.append((x, y, height(x, y) + .03))
        litter("fallen", lit_[:300], M["dry"], .045); litter("fallen2", lit_[300:], M["gold"], .038)

    with group("trees"):
        green.cedar((-2.9, 6.3, height(-2.9, 6.3)), 7.6, .44, 1.9, lean=-.35, ground=height, tiers=10, size=.25, hue=-.2)
        green.cedar((3.1, 6.8, height(3.1, 6.8)), 6.6, .37, 1.65, lean=.35, ground=height, tiers=9, size=.24, hue=.1, start=.38)
        x, y = -2.9, 6.3; z = height(x, y)
        rope([(x - .5, y - .28, z + 1.5), (x - .26, y - .52, z + 1.39), (x, y - .6, z + 1.34), (x + .26, y - .52, z + 1.39), (x + .5, y - .28, z + 1.5)], .075, M["straw"], M["straw"])
        for dx in (-.24, .12): shide(M, x + dx, y - .7, z + 1.29, 1.5)
        # the east side: wind-bent pines and a few broad trees, in two loose groups with the sky between them; one pine alone over the drop
        green.pine((8.9, 4.6, height(8.9, 4.6)), 5.6, .3, 2.2, lean=(1.3, .2), ground=height, pads=7, size=.23)
        green.pine((-4.75, 9.3, height(-4.75, 9.3)), 3.4, .2, 1.5, lean=(-1.2, .3), ground=height, pads=5, size=.2)
        green.broad((12.4, 8.6, height(12.4, 8.6)), 2.6, .26, [(-.3, 0, .3, 1.35), (.9, .3, .1, 1.1)], (.4, .1), size=.3, cover=.9, ground=height, loose=2)
        green.upright((14.0, 3.6, height(14.0, 3.6)), 5.8, .22, 1.5, ground=height, size=.3, cover=.9)
        green.pine((11.6, -4.2, height(11.6, -4.2)), 4.2, .24, 1.8, lean=(.9, -.4), ground=height, pads=6, size=.25)
        green.broad((13.6, -2.2, height(13.6, -2.2)), 2.2, .24, [(0, 0, .3, 1.3), (-.9, .4, .0, .9)], (.3, 0), size=.3, cover=.9, ground=height, loose=2)
        for x, y, r, k in ((17.5, 6.5, 1.7, "broad"), (19.2, 2.2, 1.4, "tall"), (17.2, -4.0, 1.6, "pine"), (20.5, 9.5, 1.8, "pine"), (16.0, 11.5, 1.3, "tall"), (20.8, -8.4, 1.7, "broad"), (15.6, -13.4, 1.3, "broad")): green.far_tree((x, y, height(x, y)), r, k, fine=True, ground=lie_of)
        for x, y, r, f in ((6.9, 3.3, .6, None), (7.7, 2.9, .4, "white"), (7.8, -2.4, .55, None), (-4.1, 9.7, .55, None), (4.9, 9.3, .6, None), (5.7, 9.6, .38, None), (-4.3, 5.0, .42, "white"), (10, .8, .7, None), (10.6, -11.6, .6, "red"), (5.4, 12, .5, None), (6.6, -.6, .4, None)):
            shrub((x, y, height(x, y) - .03), r, .14, flowers=M[f] if f else None)

    with group("far"):
        SEA = -9.6
        # the sea is a wide fan: from behind the ridge, round by the west, to where the southern hills begin. No straight edge or corner shows
        V, F, rs = [], [], (0, 14, 30, 60, 110, 190, 300, 420)
        for i in range(41):
            a = math.radians(30 + 208 * i / 40); V += [(math.cos(a) * r, math.sin(a) * r, SEA) for r in rs]
        for i in range(40):
            for k in range(7): q = i * 8 + k; F.append((q, q + 1, q + 9, q + 8) if k else (q + 1, q + 9, q + 0)[::1])
        mesh("sea", V, F, M["sea"])
        # the moon on the water is painted in src/game/water.ts. The dice fall as they did for the strips that lay here
        for _ in range(650): R(5, 170); random.gauss(0, 4); R(.6, 3.5)
        def shore(x, y):
            d = math.hypot((x + 36) / 17, (y - 46) / 30) + noise.noise(Vector((x * .09, y * .09, 4))) * .25
            # a shore of rock, terraces above it and a wooded back: the village stands on the slope that looks at us
            back = math.exp(-((x + 44) / 9) ** 2 - ((y - 60) / 15) ** 2)
            return SEA - .9 + 2.6 * (1 - smooth(.94, 1.1, d)) + 1.7 * (1 - smooth(.35, .8, d)) + 6.5 * back * (1 - smooth(.8, 1.05, d)) + noise.noise(Vector((x * .22, y * .22, 7))) * .8 * (1 - smooth(1.0, 1.15, d))
        with group("ground"):          # the headland and the islands are land like any other: sheets that go under the sea all round
            dense(GR.quilt("shore", GR.lines((-60, -12, 1.6)), GR.lines((10, 86, 1.6)), shore, M["farland"]), .1)
            for _ in range(4): R(-9, 9); R(-9, 9); R(-9, 9); R(-8, 8); R(-8, 8); R(0, 360)
        # farther capes: upright outlines like the flats of a stage, one behind the other. Upright, so no snow lies on them
        for dist, a0, a1, high, seed in ((205, 96, 121, 15, 3), (250, 129, 150, 19, 8), (300, 104, 142, 27, 14), (232, 152, 171, 12, 21)):
            V, F, n = [], [], 60
            for i in range(n + 1):
                u = i / n; a = math.radians(a0 + (a1 - a0) * u); env = math.sin(math.pi * u) ** .6
                h = high * env * (.62 + .55 * noise.noise(Vector((u * 3.1, seed, 0))) + .16 * noise.noise(Vector((u * 13, seed, 5))))
                V += [(math.cos(a) * dist, math.sin(a) * dist, SEA - 1), (math.cos(a) * dist, math.sin(a) * dist, SEA + max(.05, h))]
            for i in range(n): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
            mesh("cape", V, F, M["farland"])
        def house(x, y, rz, w, lit_):
            z = shore(x, y) - .1
            with at(x, y, z, rz=rz):
                d, h = w * .7, w * .52
                box("hw", (w, d, h), M["wall"], (0, 0, h / 2), bevel=.05, wobble=.02)
                for s in (-1, 1):
                    mesh("rf", [(-w / 2 - .25, s * (d / 2 + .3), h - .05), (w / 2 + .25, s * (d / 2 + .3), h - .05), (w / 2 + .25, 0, h + w * .28), (-w / 2 - .25, 0, h + w * .28)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], M["roof"])
                    mesh("gb", [(s * w / 2, -d / 2, h), (s * w / 2, d / 2, h), (s * w / 2, 0, h + w * .26)], [(0, 1, 2) if s > 0 else (2, 1, 0)], M["wall"])
                for i, (wx, face) in enumerate(lit_):
                    if face == "f": box("hl", (w * .16, .08, h * .34), townlit[i % 3], (wx * w, -d / 2 - .05, h * .52), bevel=0, wobble=0)
                    else: box("hl", (.08, w * .16, h * .34), townlit[i % 3], (w / 2 + .05, wx * w * .7, h * .52), bevel=0, wobble=0)
        for x, y, rz, w, lit_ in ((-34, 36, 20, 3.6, [(-.25, "f"), (0, "s")]), (-40, 41, 40, 3.2, [(.2, "s")]), (-30, 45, 30, 4.0, [(.25, "f"), (-.25, "f")]), (-44, 52, 55, 3.4, [(0, "f")]), (-39, 58, 45, 3.0, [(0, "s")]),
                                  (-28, 55, 35, 2.8, [(0, "f")]), (-46, 63, 25, 3.8, [(-.3, "s")]), (-36, 30, 60, 3.0, [(.2, "f")]), (-48, 72, 30, 3.0, []), (-31, 66, 40, 3.4, [(.1, "s")]), (-25, 38, 15, 2.8, [])):
            house(x, y, rz, w, lit_)
        # the light on the headland. (Our own shop is no longer drawn here: the real one stands behind you, at the foot of the steps.)
        tx, ty = -30.0, 40.0; z = shore(tx, ty) - .2
        lathe("lh", [(1.35, 0), (1.3, .5), (1.0, .55), (.78, 5.2), (1.05, 5.3), (1.05, 5.5), (.6, 5.5), (0, 5.5)], M["wall"], (tx, ty, z), seg=16); lathe("lhb", [(.94, 2.0), (.87, 3.1)], M["roof"], (tx, ty, z), seg=16, cap=False)
        lathe("lhl", [(.5, 0), (.5, 1.0), (0, 1.0)], townlit[2], (tx, ty, z + 5.5), seg=12); lathe("lhr", [(.75, 0), (.1, .7), (0, .9)], M["roof"], (tx, ty, z + 6.5), seg=12)
        light("townglow", "POINT", (tx + 3, ty - 5, z + 5), 420, "ffa850", .8)
        for x, y in ((-29, 34), (-35, 47), (-38, 34), (-42, 58), (-33, 61)):
            box("lamp", (.34, .34, .34), townlit[1], (x, y, shore(x, y) + 1.7), bevel=0); tube("lp", [(x, y, shore(x, y) - .2), (x, y, shore(x, y) + 1.6)], .09, M["ink"])
        for _ in range(90):
            x, y = R(-54, -18), R(18, 80)
            if shore(x, y) < SEA + .4 or math.hypot(x - tx, y - ty) < 7: continue
            green.far_tree((x, y, shore(x, y) - .6), R(1.0, 1.9), h=.1, thin=True)
        with GR.quiet(31):       # a jetty on posts, two boats, and rocks that stand in the surf
            jx, jy = -21.5, 33.0
            with at(jx, jy, SEA, rz=-42):
                for i in range(16): box("jplank", (.62, 1.5, .12), M["plank" if i % 3 else "wood"], (-1.5 + i * .66, 0, .95), wobble=.03)
                for i in range(6):
                    for s_ in (-1, 1): tube("jpost", [(-1 + i * 1.9, s_ * .68, -3.2), (-1 + i * 1.9, s_ * .68, 1.5)], .12, M["dark"])
                box("jlamp", (.3, .3, .34), townlit[1], (8.3, .6, 2.5), bevel=0); tube("jl", [(8.3, .6, .9), (8.3, .6, 2.4)], .07, M["ink"])
                for bx, by, rz, c in ((4.2, -2.3, 8, "red"), (7.2, 2.7, -14, "blue")):
                    with at(bx, by, .12, rz=rz):
                        V, F = [], []; n = 10
                        for i in range(n + 1):
                            u = i / n * 2 - 1; w = .82 * (1 - abs(u) ** 2.6); z = .55 + .4 * u * u
                            V += [(u * 2.3, -w, z), (u * 2.1, -w * .5, -.25), (u * 2.1, w * .5, -.25), (u * 2.3, w, z)]
                        for i in range(n):
                            for k in range(3): q = i * 4 + k; F.append((q, q + 4, q + 5, q + 1))
                        mesh("hull", V, F, M[c]); mesh("hullin", V, [f[::-1] for f in F], M["wood"]); box("thwart", (.3, 1.62, .08), M["plank"], (.2, 0, .42)); tube("mooring", [(1.2, 0, -3.4), (1.2, 0, .3)], .05, M["dark"]); tube("mast", [(-.5, 0, -.3), (-.5, 0, 2.9)], .05, M["wood"])
            for k in range(30):
                a = k * .2094 + R(-.08, .08); d = R(1.0, 1.12); x, y = -36 + math.cos(a) * 17 * d, 46 + math.sin(a) * 30 * d
                if math.hypot(x - jx - 3, y - jy + 3) > 5: rock((x, y, SEA + R(-.1, .35)), R(.6, 1.7), M["sdark"], (1.2, 1, R(.6, 1.1)), sub=2); tube("root", [(x, y, SEA - 3.4), (x, y, SEA + .1)], .3, M["sdark"])      # it stands on the bed of the sea
        # scrub clinging to the slope below the meadow
        for _ in range(46):
            x, y = R(-13, -6.2), R(-9, 12.5); shrub((x, y, height(x, y) - .05), R(.25, .6), .27, clumps=3, cover=.75, loose=0)

    sun("moon", (.55, .55, -.55), 1.9, "a8cfe8")
    sun("dawn", (-.8, -.25, -.3), .9, "d99aa8", angle=.3)
    sun("fill", (.2, .9, -.45), .45, "6f8ed8", angle=.6)

def overlaps():
    """How many pairs of the stones of the paving (steps and stepping stones, against each other and any other stone there) go through one another."""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); T = []
    for o in bpy.data.objects:
        if o.type != "MESH" or o.name.split(".")[0] not in ("step", "stepstone", "rock"): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); V = [o.matrix_world @ v.co for v in me.vertices]; c = sum(V, Vector()) / len(V)
        if abs(c.x) < 1.5 and -1.0 < c.y < 4.6 and c.z < 2: T.append((o.name, BVHTree.FromPolygons(V, [tuple(p.vertices) for p in me.polygons])))
        e.to_mesh_clear()
    bad = [(a, b) for i, (a, s) in enumerate(T) for b, t in T[i + 1:] if (a.startswith("step") or b.startswith("step")) and s.overlap(t)]
    print("INFO paving stones", len(T), "through one another", len(bad), bad[:8], flush=True)

if __name__ == "__main__":
    build()
    if "--overlap" in sys.argv: overlaps(); sys.exit(0)
    finish("game_hill", (("ground", 4096, 48), ("trees", 2048, 40), ("far", 2048, 40)),
           (("arrive", (0, -8, 1.55), (-.25, 0, 1.8), 24), ("sea", (-2.6, -4.6, 1.7), (-30, 34, -6), 30), ("shrine", (.8, -.2, 2.1), (-.2, 5, 2.3), 24), ("hut", (1.6, -3.6, 1.85), (5, .1, 1.3), 28)))
