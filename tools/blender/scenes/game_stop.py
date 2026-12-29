"""The tiny railway stop. Contract: three (x, y, z) = Blender (x, -z, y). Platform top z = 0, x -7..7, Blender y -3..1.
Arrival: Blender (5, -2) looking -X. Rails run along X at Blender y = 2.2, z = -0.5. The shelter opens towards the rails (+Y)."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.dirname(__file__))
from game_bridge import *
import ground as GR

RY, RZ = 2.2, -.5
from ground import FIELD
MOUTH2 = -38.2       # where the line goes into the hill, 33 m from the platform

def build():
    reset(59); sky("2b4877", "5d8fa6", .85, "263f57")
    M = mats(); green.init((.35, .55, .6))
    M["old"] = green.mossy("oldstone", "75828a", "4d5f6b", "a3aca4"); M["old2"] = green.mossy("oldstone2", "66706f", "465460", "8f978c")
    P = painted
    M["field"] = P("field", "4e6b42", scale=1.4, wear=0, grime=.3); M["field2"] = P("field2", "5f7440", scale=1.4, wear=0, grime=.3)
    M["gravel"] = P("gravel", "716a66", scale=9, wear=0, grime=.4, contrast=1.6, stretch=(1, 1, 1)); M["platform"] = P("platform", "8f887c", scale=2.4, wear=.3, grime=.5, stretch=(1, 1, 1))
    M["hill0"] = P("hill0", "35586a", scale=.25, wear=0, grime=0); M["hill1"] = P("hill1", "466e7a", scale=.18, wear=0, grime=0)
    M["paddy"] = P("paddy", "34596e", light="7aa0a8", scale=.8, stretch=(.3, 1, 1), wear=0, grime=0)
    M["tcream"] = P("tcream", "efdcae", scale=2, wear=.5, grime=.35); M["tverm"] = P("tverm", "c4452f", scale=2, wear=.55, grime=.35)
    M["seat"] = P("seat", "3f7f78", scale=5, wear=.3); M["inwood"] = P("inwood", "b98455", scale=4, stretch=(1, 1, .2), wear=.3)
    warm = glow("amber", "ffd586", 2.6, edge="ee9436")
    cabin = glow("cabin", "ffcf80", 1.05, edge="f0a550"); ceil = glow("ceil", "fff0c4", 2.2, edge="ffd08a"); head = glow("head", "fff2c8", 5.0, edge="ffc060")

    with group("ground"):
        def h0(x, y): return GR.level(*GR.from_stop(x, y)) if x > 3.4 else GR.stop(x, y)      # one ground with the lane: ground.py
        # behind the fields the land is ONE height field: it rises to the wide sheet of exterior.py, and the hills are swellings of that same land, never bodies stuck into it
        HILLS = ((-35, 34, 23, 14, 5.6, 1), (-6, 45, 29, 15, 7.0, 2), (17, 47, 17, 13, 4.0, 3))
        def swell(x, y):
            return sum(hh * max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) ** 1.35 * (1 + .35 * noise.noise(Vector((x * .1, y * .1, 30 + k)))) for cx, cy, rx, ry, hh, k in HILLS)
        def wide(x, y): return GR.far_sheet(*GR.from_stop(x, y)) + swell(x, y)
        def h(x, y):
            side = max(smooth(6.2, 9.0, x) * smooth(11.8, 14.5, y), smooth(-24.8, -28.0, x) * smooth(18.2, 21, y)); k = max(smooth(19.6, 29.2, y), side)
            if k <= 0: return h0(x, y)
            return h0(x, y) * (1 - k) + (wide(x, y) - GR.DIP * max(smooth(8.6, 9.2, x), smooth(-29, -29.7, x)) * smooth(11.8, 14.5, y)) * k
        def pick(x, y):
            if x > 6.8 and abs(y + 1.4) < 1.0 + noise.noise(Vector((x, y, 4))) * .25: return 2
            if .9 < y < 3.6 + noise.noise(Vector((x, y, 0))) * .3: return 2
            return 1 if noise.noise(Vector((x * .2, y * .2, 9))) + noise.noise(Vector((x, y, 2))) * .3 > .05 else 0
        def mist(x, y): return .8 * smooth(19, 52, math.hypot(x * .55, y))
        def lie(x, y, z):
            w = dict(GR.weights(*GR.from_stop(x, y))); w["wmist"] = mist(x, y)
            if .8 < y < 3.7: w.update(wmoss=0, wdry=0, wearth=.7, wcliff=1.35)       # the bed of the line: earth and stone, no lawn between the sleepers
            if x > 6.7: d = abs(y + 1.36); w["wearth"] = max(w.get("wearth", 0), 1.1 - abs(d - 1.3) / .35); w["wmoss"] = max(w.get("wmoss", 0), 1.0 - abs(d - 1.85) / .45)      # the paved way lies in worn earth, then moss
            return w
        land_ = green.terrain(grid("land", -30, 9.4, -16, 30, .42, lambda x, y: h(x, y) - .14 * smooth(9.0, 9.4, x) * smooth(4.8, 5.4, y), pick, [M["field"], M["field2"], M["gravel"]]), GR.paint(True), lie)
        # the side of the bank is steep: it gets a fine sheet of its own, or the snow shows every big triangle
        steep = lambda x, y: x > 5.3 and 4.9 < y < 11.9
        rim_ = lambda x, y: .14 * smooth(9.0, 9.4, x) * smooth(4.8, 5.4, y)
        land_, rest_ = green.carve(land_, lambda x, y: not steep(x, y)); bpy.data.objects.remove(rest_)
        fine_ = green.terrain(grid("land", 4.7, 9.4, 4.3, 12.5, .16, lambda x, y: h(x, y) - rim_(x, y) - (0 if steep(x, y) else GR.UNDER), pick, [M["field"], M["field2"], M["gravel"]]), GR.paint(True), lie); green.dense(fine_, 1.1)
        here, there = green.carve(land_, lambda x, y: abs(x) < 12 and -8 < y < 9); green.dense(here, 1.3); green.dense(there, .5)
        with GR.quiet(77):
            # ---- the bed of the line: a low bank of ballast from the tunnel to the far hill, its shoulders run out under the earth
            M["ballast"] = P("ballast", "4b4744", dark="2f2d2e", light="6f6860", scale=16, wear=0, grime=.6, contrast=2, stretch=(1, 1, 1)); M["ballast2"] = P("ballast2", "5d5853", scale=6, wear=.3, grime=.5)
            xs_ = GR.lines((-31, -14, .7), (-14, 9.3, .3)); ys_ = [.95, 1.12, 1.35, 1.6, 1.9, 2.2, 2.5, 2.8, 3.05, 3.3, 3.48]
            def bed_(x, y): e = min(y - .95, 3.48 - y); return -.74 + .118 * smooth(0, .3, e) + .012 * noise.noise(Vector((x * 5, y * 5, 2))) - .09 * max(smooth(-30, -31, x), smooth(9.0, 9.3, x))
            green.dense(GR.quilt("ballast", xs_, ys_, bed_, M["ballast"]), 1.1)
            for _ in range(620): x = R(-9, 9.2); y = random.choice((R(1.1, 3.35), R(1.62, 2.78))); rock((x, y, bed_(x, y) + .004), R(.022, .05), M[random.choice(("ballast2", "sdark", "stone"))], sub=1)
            # ---- inside the tunnel by the lane (its mouth stands at x 9.2 and turns off to the south): a dark lining and a dark end round the bend, so nothing of the land behind is seen
            def way_(q, o): a = q / 5.; return 9.2 + 5 * math.sin(a) - o * math.sin(a), RY + 5 * (1 - math.cos(a)) + o * math.cos(a)
            def lining(name, q0, q1, w, m, end=False):
                arch = [(-w, -.95)] + [(-w * math.cos(math.pi * i / 14), 1.35 + w * math.sin(math.pi * i / 14)) for i in range(15)] + [(w, -.95)]; n_ = 9; V = [(*way_(q0 + (q1 - q0) * i / n_, o), z) for i in range(n_ + 1) for o, z in arch]; c_ = len(arch)
                F = [(i * c_ + j, i * c_ + j + 1, (i + 1) * c_ + j + 1, (i + 1) * c_ + j) for i in range(n_) for j in range(c_ - 1)] + ([tuple(n_ * c_ + j for j in range(c_))] if end else [])
                def inw(p):
                    q = min((q0 + (q1 - q0) * i / 40 for i in range(41)), key=lambda q: (way_(q, 0)[0] - p.x) ** 2 + (way_(q, 0)[1] - p.y) ** 2); return Vector((*way_(min(q, q1 - .8) if end and q > q1 - .02 else q, 0), 1.0))
                return green.dense(GR.solid(name, V, F, m, True, inw), .35)
            lining("tunlining", 2.25, 5.0, 1.6, M["ink"], True)
            # ---- the way from the lane to the platform: thick worn stones between two kerbs, moss in the joints
            M["pave"] = P("pave", "716c60", dark="4f4e48", light="8f8874", scale=5, wear=.7, grime=.7, stretch=(1, 1, 1)); M["pave2"] = P("pave2", "5d605a", dark="42463f", light="7b7c70", scale=5, wear=.6, grime=.7, stretch=(1, 1, 1)); M["pave3"] = P("pave3", "7d7362", dark="585044", light="988c74", scale=5, wear=.7, grime=.7, stretch=(1, 1, 1)); M["joint"] = P("joint", "4f6a40", dark="3a4636", light="7f9a52", scale=7, wear=0, grime=.4)
            green.dense(GR.quilt("pavebed", GR.lines((7.0, 9.72, .16)), GR.lines((-2.5, -.22, .16)), lambda x, y: -.024 + .008 * noise.noise(Vector((x * 4, y * 4, 5))) - .09 * smooth(9.55, 9.72, x), M["joint"]), 1.6)
            x = 7.03; row = 0; tuft = []
            while x < 9.62:
                d = R(.34, .5); d = 9.7 - x if 9.7 - x - d < .28 else d; y = -2.36 - R(0, .25)
                while y < -.36:
                    w = R(.3, .74); a, b = max(-2.38, y), min(-.34, y + w); y += w
                    if b - a < .16: continue
                    green.dense(box("pave", (d - .035, b - a - .035, .17), M[random.choice(("pave", "pave", "pave2", "pave3"))], (x + d / 2 + R(-.02, .02), (a + b) / 2, -.066 + R(-.009, .009)), (R(-1.2, 1.2), R(-1.2, 1.2), R(-4, 4)), bevel=.035, wobble=.022, cuts=3), 1.9)
                    if R(0, 1) < .55: tuft.append((x + R(-.01, .01), R(a, b), -.01, R(.04, .1), 5, .035, .008))
                x += d; row += 1
            for y in (-2.47, -.25):
                x = 7.03
                while x < 9.6: w = min(R(.42, .8), 9.72 - x); green.dense(box("kerb", (w - .012, .17, .26), M["pave2" if R(0, 1) < .7 else "pave3"], (x + w / 2, y + R(-.012, .012), -.085 + R(-.008, .008)), (0, 0, R(-1.5, 1.5)), bevel=.04, wobble=.016, cuts=2), 1.7); tuft.append((x, y + (.13 if y > -1 else -.13), -.03, R(.08, .2), 7, .06, .012)); x += w
            blades("weed", tuft, M["leaf1"], .5)
        # ---- platform: packed earth slabs behind a stone face
        box("core", (13.9, 3.85, .6), M["sdark"], (0, -1.05, -.38), bevel=0, wobble=0)
        y = -3.0
        while y < .55:
            x = -7.0
            d = min(.6, .6 - 0)
            while x < 6.95:
                w = min(R(.6, 1.1), 7.0 - x)
                if w > .15: box("slab", (w - .025, d - .025, .1), M["platform" if R(0, 1) < .85 else "path"], (x + w / 2, y + d / 2, -.052 + R(-.003, .003)), (0, 0, R(-.8, .8)), bevel=.018, wobble=.008, cuts=1)
                x += w
            y += d
        x = -7.0
        while x < 6.95:
            w = min(.62, 7.0 - x)
            box("coping", (w - .02, .42, .16), M["pale"], (x + w / 2, .8, -.075), bevel=.03, wobble=.01, cuts=1)
            box("line", (w - .06, .09, .012), M["gold"], (x + w / 2, .68, .006), bevel=0, wobble=.004)
            for j in range(3): box("face", (w - .03, .14, .19), M["stone" if (j + int(x * 3)) % 3 else "sdark"], (x + w / 2 + (j % 2) * .1, .9, -.26 - j * .2), bevel=.03, wobble=.015)
            x += w
        for s in (-1,):      # a ramp of old sleepers at the far end; the lane meets the near one level
            for i in range(5): box("ramp", (.3, 3.4, .14), M["dark"], (s * (7.15 + i * .29), -1.1, -.1 - i * .14), (0, 0, R(-1, 1)), bevel=.02, wobble=.012, cuts=2)
        # ---- the line
        x = -96.0
        while x < 8.8:
            o = box("tie", (.22, 2.0, .11), M["dark"], (x + R(-.03, .03), RY + R(-.04, .04), -.63), (0, 0, R(-3, 3)), bevel=.02 if abs(x) < 9 else 0, wobble=.008)
            if x < MOUTH2 - .1: bpy.data.objects.remove(o)       # it ends in the tunnel; the dice were thrown all the same, so nothing else moves
            x += .56 if x > -40 else 1.1
        for s in (-.72, .72):
            box("rail", (9.0 - MOUTH2, .06, .09), M["rust"], ((9.0 + MOUTH2) / 2, RY + s, -.545), bevel=.008, wobble=0)
            box("railhead", (9.0 - MOUTH2, .075, .025), M["iron"], ((9.0 + MOUTH2) / 2, RY + s, -.5125), bevel=.006, wobble=0)
        for _ in range(560):
            x = R(-13, 13); y = R(1.15, 3.45); rock((x, y, -.65), R(.025, .06), M[random.choice(("stone", "sdark", "path"))], sub=1)
        weeds = [[], [], []]
        for _ in range(200):    # weeds between and beside the rails
            x = R(-15, 15); y = RY + random.choice((R(-.5, .5), R(-.5, .5), R(-1.1, -.9), R(.9, 1.5)))
            weeds[random.randrange(3)].append((x, y, -.66, R(.07, .24), 7, .08, .012))
        for _ in range(1500):
            x, y = R(-16, 16), R(-12, 14)
            if noise.noise(Vector((x * .55, y * .55, 7))) < .06: continue          # grass stands in groups
            if -3.3 < y < 3.6 and abs(x) < 7.8: continue
            if 1.0 < y < 3.5: continue
            weeds[random.randrange(3)].append((x, y, h(x, y), R(.14, .42), 6, .14, .02))
        for _ in range(340):     # tall grass leaning over the back edge and the far side of the line
            x = R(-10, 10); y = random.choice((R(-3.8, -3.1), R(3.6, 4.4))); weeds[random.randrange(3)].append((x, y, h(x, y), R(.25, .75) if y < 0 else R(.2, .5), 7, .12, .018))
        for _ in range(34):      # tufts pushing up through cracks in the platform
            x, y = R(-6.8, 6.8), random.choice((R(.45, .62), R(-2.98, -2.85))); weeds[random.randrange(2)].append((x, y, 0, R(.05, .14), 8, .04, .008))
        for t, m in zip(weeds, ("leaf1", "leaf2", "straw")): blades("weed", t, M[m], .5)
        for _ in range(90):
            x, y = R(-12, 12), R(3.7, 9)
            z = h(x, y); col = random.choice(("white", "gold", "white", "red")); dabs("fl", (x, y, z + R(.2, .34)), (.07, .07, .025), 10, .024, M[col])
        litter("fallen", [(R(-6.8, 6.8), R(-3, .6), .006) for _ in range(210)], M["dry"], .04)
        for x, y, r in ((-9.5, 4.2, .5), (-9.0, 4.7, .22), (-3.2, 5.0, .3), (4.5, 4.8, .4), (9, -4, .5), (8.45, -4.3, .24), (-8.6, -4.2, .45), (3.6, -4.9, .42), (4.15, -5.3, .2)): green.boulder((x, y, h(x, y)), r, M["old"], (1, .85, .7), .3, 3 if r > .35 else 2, h)
        # behind the platform: shrubs in two loose groups, ferns by the stones, somebody's row of autumn flowers along the boards
        for x, y, r, f in ((5.0, -4.6, .5, "white"), (5.7, -5.1, .62, None), (6.3, -4.4, .36, None), (-6.6, -4.6, .6, None), (-7.3, -4.1, .42, "white"), (2.3, -6.6, .55, None), (-1.4, -7.4, .6, None), (-.7, -7.9, .42, None), (-10.6, 4.6, .55, None), (7.4, 4.5, .45, None)): green.shrub((x, y, h(x, y) - .03), r, .14, flowers=M[f] if f else None)
        for x, y in ((3.95, -4.55), (4.7, -5.6), (-7.9, -3.8), (3.0, -5.3)): green.fern((x, y, h(x, y)), R(.36, .5), 9, R(-.4, .4))
        # ---- paddies holding the sky, field banks, low hills
        for x0, x1, y0, y1 in ((-22, -9, 5.5, 11), (-7.6, 4, 5.2, 10), (5.4, 9, 5.8, 12), (-15, -1, 11.4, 17), (1, 9, 13, 19)):
            had = set(bpy.data.objects)
            mesh("paddy", [(x0, y0, -.5), (x1, y0, -.5), (x1, y1, -.5), (x0, y1, -.5)], [(0, 1, 2, 3)], M["paddy"])
            for y in (y0, y1): box("bank", (x1 - x0 + .5, .4, .3), M["field2"], ((x0 + x1) / 2, y, -.56), bevel=.1, wobble=.05, cuts=3)
            for x in (x0, x1): box("bank", (.4, y1 - y0, .3), M["field2"], (x, (y0 + y1) / 2, -.56), bevel=.1, wobble=.05, cuts=3)
            for j in range(int((y1 - y0) / .8)):
                for i in range(int((x1 - x0) / .55)):
                    if R(0, 1) < .5: x = x0 + .4 + i * .55; y = y0 + .4 + j * .8; blades("rice", [(x, y, -.53, .2, 4, .04, .013)], M["leaf2"], .5)
            if x0 == 5.4:        # here the bank of the tunnel runs out
                for o in set(bpy.data.objects) - had: bpy.data.objects.remove(o)
        def hill(x, y, cx, cy, rx, ry, hh, seed): d = math.hypot((x - cx) / rx, (y - cy) / ry); return FIELD - .5 + hh * max(0, 1 - d * d) ** .8 * (1 + .3 * noise.noise(Vector((x * .12, y * .12, seed))))
        def mound(cx, cy, rx, ry, hh, m, seed):
            def hf(x, y): return hill(x, y, cx, cy, rx, ry, hh, seed) - (under(x, y) if cx == -48 else 0)
            hill_ = green.terrain(grid("hill", cx - rx, cx + rx, cy - ry, cy + ry, max(rx, ry) / 14, hf, lambda x, y: 0, [m]), GR.paint(True), lambda x, y, z: dict(GR.weights(*GR.from_stop(x, y)), wother=1, wdim=0, wmist=.5)); green.dense(hill_, .35)
            if cx == -48: a_, b_ = green.carve(hill_, lambda x, y: inside(x, y) < 2.4); bpy.data.objects.remove(b_)      # under the real ground there is nothing: the tunnel goes through
        # the hill the line goes into: near by it has real ground, with a cutting and a tunnel mouth like the one by the lane
        FAR = (MOUTH2 - 11.9, MOUTH2 + 8.9, -12.2, 18.2)
        inside = lambda x, y: min(x - FAR[0], FAR[1] - x, y - FAR[2], FAR[3] - y)
        def under(x, y):
            return .3 * smooth(1.6, 3.0, inside(x, y))
        def brow(x, y):
            e = inside(x, y); t = max(FIELD + .05, hill(x, y, -48, 4, 16, 24, 8, -48) + .08, FIELD + 5.4 * max(0, 1 - ((x + 42.5) / 9.5) ** 2 - ((y - 2.6) / 10) ** 2) ** .75 + .25 * noise.noise(Vector((x * .5, y * .5, 3))))
            if x > MOUTH2 - .3: t = min(t, -.66 + max(0, abs(y - RY) - 1.55) * .95)
            t = min(t, 3.8 + max(0, MOUTH2 - .7 - x) * .9 + max(0, abs(y - RY) - 2.8) * .9)      # behind the coping of the mouth
            k = smooth(-33, -30.5, x); return (t - .2 * (1 - smooth(0, 1.3, e))) * (1 - k) + (GR.stop(max(-30, x), y) - .02) * k
        def lie2(x, y, z):
            w = {k: v * (1 - .5 * smooth(-31, -40, x)) for k, v in GR.weights(*GR.from_stop(x, y)).items()}; cut = x > MOUTH2 - .8 and abs(y - RY) > 1.5 and z > -.5
            return dict(w, wother=1, wcliff=1.35 if abs(y - RY) < 1.4 and x > MOUTH2 else .55 if cut else 0, wmist=.85 * smooth(-31, -43, x))
        brow_ = green.terrain(grid("land", *FAR, .8, brow, pick, [M["field"], M["field2"], M["gravel"]]), GR.paint(True), lie2)
        brow_, hole_ = green.carve(brow_, lambda x, y: not (MOUTH2 - .7 < x < MOUTH2 + .1 and abs(y - RY) < 1.9)); bpy.data.objects.remove(hole_); green.dense(brow_, .5)
        with GR.quiet(11):
            TM = dict(stone=M["stone"], dark=M["sdark"], ink=M["ink"], gravel=M["gravel"], tie=M["dark"], rust=M["rust"], iron=M["iron"]); X2 = MOUTH2
            line2 = GR.bore(X2, RY, 1, -.65, TM, bend=-1, radius=5., deep=11., straight=4., detail=False); GR.head_plate(X2 - .3, RY, 1, 3.3, 3.3, -.9, 3.95, M["sdark"])
            deep2 = GR.covered(line2, 11., brow); print("INFO far tunnel under the earth for", round(deep2, 1), "of 11 m", flush=True); assert deep2 >= 11, "the far tunnel comes out of its hill"
            for i in range(11): a = math.pi * (i + .5) / 11; box("vs", (.5, .5, .36), M["stone" if i % 2 else "path"], (X2, RY - 1.7 * math.cos(a), 1.35 + 1.7 * math.sin(a)), (90 - math.degrees(a), 0, 0), bevel=0, wobble=.02)
            for s in (-1, 1):
                for j in range(4): box("vj", (.5, .36, .5), M["stone" if (j + s) % 2 else "path"], (X2, RY + s * 1.7, -.5 + j * .53), bevel=0, wobble=.02)
                for j in range(9): box("qn", (.6, .5 - .08 * (j % 2), .5), M["path" if j % 2 else "stone"], (X2 - .06, RY + s * 3.1, -.5 + j * .53), bevel=0, wobble=.02)
            for j in range(9):
                y = RY - 3.0 + R(0, .4); z = -.5 + j * .53
                while y < RY + 3.0:
                    w = R(.6, 1.0); c0 = y + w / 2; dy = abs(c0 - RY); y += w
                    if (z < 1.35 and dy < 1.9 + w / 2) or math.hypot(dy, max(0, z - 1.35)) < 2.0 + w * .3 or dy > 2.95: continue
                    box("hw", (.3, w - .03, .5), M["sdark" if R(0, 1) < .55 else "stone"], (X2 - .13, c0, z), bevel=0, wobble=.025)
            box("cope", (1.1, 7.0, .24), M["stone"], (X2 - .3, RY, 4.1), bevel=0, wobble=.02, cuts=3)
            for x, y, r, k in ((-40.6, 6.4, 1.9, "broad"), (-41.5, -1.6, 1.7, "tall"), (-44.0, 2.8, 2.0, "broad"), (-39.4, 9.8, 1.5, "tall"), (-39.8, -5.2, 1.8, "broad")): green.far_tree((x, y, brow(x, y)), r, k)
        for a in ((-48, 4, 16, 24, 8, "hill1"), (-40, -20, 20, 14, 6, "hill0")):
            mound(*a[:5], M[a[5]], a[0])
        with GR.quiet(91):       # the hills behind the fields, laid over the wide sheet, and a wood whose edge follows the slope
            keep = lambda x, y, zs=None: any(swell(x + a, y + b) > .001 for a in (-.8, 0, .8) for b in (-.8, 0, .8)) and not (-28.6 < x < 9.0 and y < 29.4) or (-30.4 < x < 9.4 and 29.3 < y < 31.5)
            far_ = GR.quilt("land", GR.lines((-59, -31, 1.4), (-31, 10, .84), (10, 34, 1.5)), GR.lines((18.4, 29.2, 1.2), (29.2, 31.4, .42), (31.4, 60.4, 1.4)), lambda x, y: wide(x, y) - GR.DIP * (1 - smooth(.12, .6, swell(x, y))) * (0 if -29 < x < 8.6 and y < 31 else 1) - .045 * (1 - smooth(30.0, 30.9, y)) - (.1 * smooth(-29.3, -28.5, x) if y < 29.3 else 0), M["field"], keep)
            green.dense(green.terrain(far_, GR.paint(True), lambda x, y, z: dict(GR.weights(*GR.from_stop(x, y)), wother=1, wdim=0, wmist=mist(x, y))), .35)
            stood = []; tries = 0
            while len(stood) < 54 and tries < 6000:
                tries += 1; x, y = R(-46, 20), R(19.8, 46); e = 22.5 + 4.5 * noise.noise(Vector((x * .09, 3, 7))) + 1.6 * noise.noise(Vector((x * .31, 5, 7))); q = y - e
                if q < 0 or math.hypot(x + 20, y - 15) < 6 or R(0, 1) > (1. if q < 5 else .5) or (y < 30 and not -29 < x < 8.6): continue
                r_ = R(1.0, 1.5) if q < 1.6 else R(1.4, 2.3)
                if any(math.hypot(x - a, y - b) < (r_ + c) * .82 for a, b, c in stood): continue
                stood.append((x, y, r_)); green.far_tree((x, y, (h(x, y) if y < 30 else wide(x, y)) - .05), r_, random.choice(("broad", "broad", "tall", "pine")), thin=y > 34)
            for _ in range(26):
                x = R(-28, 8); y = 22.0 + 4.5 * noise.noise(Vector((x * .09, 3, 7))) + 1.6 * noise.noise(Vector((x * .31, 5, 7))) + R(-.7, .5); green.shrub((x, y, h(x, y) - .06), R(.4, .8), .24, clumps=3, cover=.7, loose=1)
            print("INFO wood", len(stood), flush=True)
        # far trees and a farmhouse with one window awake
        # nearest the platform whole trees, then only what the eye needs; tall and broad in turn, the farmhouse between two of them
        green.broad((4.4, -9.4, h(4.4, -9.4)), 2.5, .24, [(-.4, 0, .4, 1.2), (.8, .2, .2, 1.0), (.1, .5, 1.1, .8)], (-.3, .2), size=.26, ground=h, cover=.95, loose=2, hue=.4)
        green.pine((-1.9, -10.8, h(-1.9, -10.8)), 4.4, .22, 1.8, lean=(.8, .4), ground=h, pads=6, size=.25)
        green.upright((8.0, -7.9, h(8.0, -7.9)), 5.2, .19, 1.35, ground=h, size=.27, cover=.95, hue=-.5)
        for x, y, r, k in ((-17, 19, 1.7, "broad"), (-22.6, 17.4, 1.3, "tall"), (-13, 22, 1.2, "tall"), (6, 23, 1.9, "broad"), (2.6, 24.6, 1.3, "pine"), (8.4, 21, 1.2, "tall"), (-24, 9, 1.9, "pine"), (-21, -8, 2.0, "broad"), (-18.4, -10.2, 1.3, "tall"), (-13.6, -9, 1.3, "pine"), (-9, -10, 1.7, "broad"), (-6.4, -12.4, 1.4, "tall"), (.9, -13.2, 1.7, "tall"), (-25.5, -2.4, 1.6, "tall"), (-27.6, 5.4, 1.1, "broad")): GR.clear_of_track(*GR.from_stop(x, y)); green.far_tree((x, y, h(max(-30, x), y) if y > -16 else FIELD), r, k, fine=math.hypot(x, y) < 15)
        with at(-20, 15, FIELD, rz=-40):
            box("farm", (3.4, 2.4, 1.6), M["wood"], (0, 0, .8), cuts=1)
            with at(0, 0, 1.6): roof(3.4, 2.4, 1.0, M["blue"], M["sdark"], over=.4, gable=M["wood"])
            box("farmwin", (.55, .05, .5), warm, (.7, -1.22, .9), bevel=0, wobble=0)
        # telephone poles and their wires
        up = {-40: brow(-40, 4.5) + .72, -56: hill(-56, 4.5, -48, 4, 16, 24, 8, -48) + .5, -72: -8., -88: -8.}      # how much higher a pole stands on the hill; behind it the line goes down out of sight
        def pole(x, y, big=False):
            up_ = up.get(x, 0); lathe("pole", [(.13, -.8), (.09, 6.2), (0, 6.2)], M["dark"], (x, y, up_), seg=10, wobble=.008)
            for z in (5.9, 5.45): box("arm", (.09, 1.2, .09), M["dark"], (x, y, z + up_))
            for dy in (-.5, -.2, .2, .5): lathe("ins", [(.028, 0), (.042, .05), (.018, .1), (0, .1)], M["white"], (x, y + dy, 5.945 + up_), seg=8)
            if big: lathe("tr", [(.2, 0), (.22, .05), (.22, .5), (.1, .6), (0, .6)], M["iron"], (x + .26, y, 4.4), seg=14); [box("peg", (.26, .03, .03), M["iron"], (x, y - .09, 2.2 + i * .34)) for i in range(7)]
        xs = (-88, -72, -56, -40, -24, -8.3, 8.3)
        for x in xs:
            had = set(bpy.data.objects); pole(x, 4.5, x == -8.3)
            if x < -60:
                for o in set(bpy.data.objects) - had: bpy.data.objects.remove(o)
        for a, b in zip(xs[1:], xs[2:]):
            for dy in (-.5, -.2, .2, .5): tube("wire", [(a + (b - a) * t / 8, 4.5 + dy, 6.0 + up.get(a, 0) + (up.get(b, 0) - up.get(a, 0)) * t / 8 - .42 * math.sin(math.pi * t / 8)) for t in range(9)], .008, M["ink"], res=4)

    with group("shelter"):
        X0, X1, BY = -5.1, 1.5, -3.02
        # back wall of upright boards, side screen, posts
        x = X0
        while x < X1 - .01:
            w = min(.24, X1 - x); box("board", (w - .012, .07, 1.72), M["wood" if int(x * 9) % 3 else "plank"], (x + w / 2, BY, .9 + R(-.01, .01)), bevel=.008, wobble=.004, cuts=1); x += w
        for z in (.1, 1.0, 1.82): box("rail", (X1 - X0, .1, .08), M["dark"], ((X0 + X1) / 2, BY + .03, z), bevel=.012, cuts=4, wobble=.008)
        box("sidew", (.07, 1.1, .9), M["wood"], (X0, -2.45, .45)); box("sidet", (.09, 1.2, .08), M["dark"], (X0, -2.45, .94))
        for x in (X0, -2.9, X1):
            for y in (BY, -1.35):
                box("post", (.13, .13, 2.45 if y > -2 else 2.2), M["dark"], (x, y, 1.22 if y > -2 else 1.1), bevel=.022, cuts=2, wobble=.008)
                box("foot", (.2, .2, .1), M["stone"], (x, y, .04), bevel=.025)
        box("beamf", (X1 - X0 + .5, .14, .16), M["dark"], ((X0 + X1) / 2, -1.35, 2.42), bevel=.02, cuts=5, wobble=.012)
        box("beamb", (X1 - X0 + .3, .12, .14), M["dark"], ((X0 + X1) / 2, BY, 2.2), bevel=.02, cuts=5, wobble=.01)
        for x in (X0, -2.9, -.7, X1): tube("rafter", [(x, BY, 2.2), (x, -1.0, 2.52)], .05, M["dark"])
        with at((X0 + X1) / 2, -2.18, 2.5): roof(X1 - X0, 1.75, .72, M["tile"], M["sdark"], over=.34, gable=M["plank"], up=.15)
        with GR.quiet(68):      # a tie beam under each gable: the board ended in a bare ruled edge
            for x in (X0, X1): box("gtie", (.12, 1.85, .14), M["dark"], (x, -2.18, 2.5), bevel=.018, cuts=2, wobble=.008)
        moss_ = (dabs("moss", (-4.4, -1.6, 2.86), (.7, .45, .09), 210, .03, M["moss"]), dabs("moss", (.7, -2.6, 3.1), (.6, .3, .08), 120, .03, M["moss"]))
        # every leaf of it is set down on the tiles: before, half of the ball hung under the roof
        from mathutils.bvhtree import BVHTree
        bpy.context.view_layer.update(); top_ = [o for o in bpy.data.objects if o.name.split(".")[0] == "roof" and o.get("bake") == "shelter"][-1]; V = [top_.matrix_world @ v.co for v in top_.data.vertices]; tree_ = BVHTree.FromPolygons(V, [tuple(p.vertices) for p in top_.data.polygons])
        for o in moss_:
            i_ = o.matrix_world.inverted()
            for p in o.data.polygons:
                c = o.matrix_world @ p.center; hit = tree_.ray_cast(Vector((c.x, c.y, 9)), Vector((0, 0, -1)))
                for k in p.vertices: v = o.matrix_world @ o.data.vertices[k].co; o.data.vertices[k].co = i_ @ Vector((v.x, v.y, (hit[0].z if hit[0] else -5) + .02 + (v.z - c.z) * .35))
        # name over the front, facing the line
        box("fascia", (2.0, .06, .36), M["cream"], (-1.6, -1.22, 2.42), bevel=.02); lettering("fs", "夜中町駅", .24, M["ink"], (-1.6, -1.185, 2.42), 180, "YujiBoku-Regular.ttf")
        # bench with two cushions and something left behind
        with at(0, -2.4, 0):
            for i, y in enumerate((-.17, 0, .17)): box("slat", (1.9, .15, .05), M["plank"], (0, y, .45), bevel=.014, cuts=3, wobble=.006)
            for i, z in enumerate((.68, .86)): box("back", (1.9, .05, .13), M["plank"], (0, -.27, z), bevel=.014, cuts=3, wobble=.006)
            for x in (-.85, .85): box("leg", (.09, .46, .42), M["dark"], (x, 0, .21)); box("bpost", (.07, .06, .58), M["dark"], (x, -.27, .68))
            for x, c in ((-.5, "red"), (.35, "teal")): box("cush", (.5, .4, .09), M[c], (x, .01, .52), bevel=.04, wobble=.012, cuts=2)
        # eight small lockers, the sixth left ajar
        with at(-4.0, -2.62, 0):
            box("lcase", (1.56, .46, 1.34), M["teal"], (0, -.02, .77), bevel=.025); box("lfoot", (1.6, .5, .1), M["sdark"], (0, -.02, .05)); box("lhood", (1.72, .62, .07), M["rust"], (0, .02, 1.48), (-6, 0, 0), bevel=.015, cuts=2, wobble=.008)
            nums = "一二三四五六七八"
            for i in range(8):
                c, r = i % 4, i // 4; x = .555 - c * .37; z = 1.09 - r * .57
                if i == 5:
                    box("hole", (.33, .02, .5), M["ink"], (x, .215, z), bevel=0, wobble=0)
                    box("parcel", (.17, .06, .13), M["red"], (x + .02, .228, z - .17), bevel=.015); box("knot", (.035, .07, .14), M["cream"], (x + .02, .23, z - .17), bevel=.006)
                    with at(x + .165, .25, z, rz=-40):
                        box("door", (.33, .035, .5), M["jade"], (-.165, 0, 0), bevel=.012)
                        lettering("n", nums[i], .13, M["cream"], (-.165, .022, .09), 180, "ZenMaruGothic-Bold.ttf")
                        lathe("knob", [(0, 0), (.026, .008), (.012, .04), (0, .042)], M["gold"], (-.27, .02, -.03), (-90, 0, 0), seg=10)
                else:
                    box("door", (.33, .035, .5), M["jade"], (x, .22, z), bevel=.012)
                    lettering("n", nums[i], .13, M["cream"], (x, .242, z + .09), 180, "ZenMaruGothic-Bold.ttf")
                    lathe("knob", [(0, 0), (.026, .008), (.012, .04), (0, .042)], M["gold"], (x - .1, .24, z - .04), (-90, 0, 0), seg=10)
                    box("slot", (.11, .012, .018), M["ink"], (x, .241, z - .13), bevel=0)
            box("lsign", (.9, .03, .17), M["cream"], (0, .24, 1.63)); lettering("ls", "あずかり箱", .11, M["ink"], (0, .262, 1.63), 180, "ZenMaruGothic-Bold.ttf")
            for x in (-.3, .3): tube("lsp", [(x, .2, 1.5), (x, .22, 1.57)], .012, M["iron"])
        # ticket stamp box on its little stand
        with at(2.4, -2.6, 0):
            lathe("stand", [(.15, -.02), (.13, .04), (.05, .08), (.05, .72), (.08, .76), (0, .76)], M["iron"], seg=12)
            box("sbox", (.52, .36, .2), M["verm"], (0, 0, .86), bevel=.03); box("slid", (.56, .42, .05), M["dark"], (0, -.01, .98), (-12, 0, 0), bevel=.015)
            lathe("stampbody", [(.05, 0), (.038, .03), (.022, .05), (.028, .1), (.036, .13), (0, .15)], M["wood"], (.12, .03, .995), seg=12)
            box("pad", (.17, .12, .025), M["ink"], (-.1, .03, 1.008), (-12, 0, 0), bevel=.006)
            box("splate", (.44, .02, .12), M["cream"], (0, .185, .86), bevel=.006); lettering("st", "スタンプ", .085, M["red"], (0, .2, .86), 180, "RocknRollOne-Regular.ttf")
        # clock without hands, hung from the front beam, facing the arriving player
        with at(1.05, -1.02, 1.98, rz=-48):
            tube("chang", [(0, 0, .3), (0, -.06, .42), (0, -.33, .46)], .018, M["iron"])
            lathe("case", [(0, -.06), (.27, -.055), (.29, 0), (.27, .055), (0, .06)], M["dark"], (0, 0, 0), (90, 0, 0), seg=28)
            for s in (-1, 1):
                lathe("dial", [(0, 0), (.232, 0), (0, .004)], M["white"], (0, s * .064, 0), (-90 * s, 0, 0), seg=28, wobble=0)
                for k in range(12):
                    a = k * math.pi / 6; box("tick", (.016, .006, .055 if k % 3 == 0 else .03), M["ink"], (.19 * math.sin(a), s * .072, .19 * math.cos(a)), (0, math.degrees(a), 0), bevel=0, wobble=0)
                lathe("pin", [(0, 0), (.02, 0), (0, .014)], M["gold"], (0, s * .07, 0), (-90 * s, 0, 0), seg=10)
        # station board, turned towards whoever walks in
        with at(-2.15, -.52, 0, rz=-66):      # back on the platform: the train passes at y 1.0 and needs a hand's room
            for s in (-1, 1): box("bpost", (.09, .09, 1.75), M["dark"], (s * .86, 0, .87), bevel=.018, cuts=1)
            box("board", (1.72, .08, .78), M["white"], (0, 0, 1.33), bevel=.015)
            box("frame", (1.86, .11, .07), M["dark"], (0, 0, 1.75), bevel=.015); box("frame", (1.86, .11, .07), M["dark"], (0, 0, .91), bevel=.015)
            with at(0, 0, 1.79): roof(1.8, .14, .1, M["blue"], M["dark"], over=.1, up=.03)
            for side, rz in ((-1, 0), (1, 180)):
                with at(0, side * .046, 0, rz=rz):
                    text("bn", "夜中町", "ZenMaruGothic-Bold.ttf", .34, M["ink"], (0, 0, 1.47), depth=.004)
                    text("bk", "よなかまち", "ZenMaruGothic-Bold.ttf", .14, M["ink"], (0, 0, 1.17), depth=.003)
                    box("stripe", (1.6, .006, .045), M["verm"], (0, 0, 1.035), bevel=0, wobble=0)
        # lamp on a bent iron post
        with at(-4.3, .3, 0):
            lathe("lfoot", [(.14, -.02), (.11, .06), (.055, .12), (.045, 2.6), (0, 2.6)], M["iron"], seg=12)
            tube("neck", [(0, 0, 2.55), (0, -.02, 2.9), (0, -.28, 3.02), (0, -.5, 2.9)], .03, M["iron"])
            lathe("shade", [(.04, .15), (.24, .0), (.22, -.02), (0, .06)], M["jade"], (0, -.5, 2.7), seg=18)
            lathe("bulb", [(0, -.1), (.075, -.06), (.085, 0), (.05, .05), (0, .06)], warm, (0, -.5, 2.66), seg=14)
        light("lamp", "POINT", (-4.3, -.2, 2.45), 55, "ffb45c", .1)
        light("lampdown", "SPOT", (-4.3, -.2, 2.6), 90, "ffbc68", .1)
        light("near", "AREA", (2.6, -.6, 2.7), 22, "ffbd70", 1.6)
        # a paper lantern under the eave, and small station things
        lantern(.17, .4, warm, M["ink"], (-4.45, -1.18, 1.82), "駅", M["ink"], .12); light("lan", "POINT", (-4.45, -.9, 2.0), 18, "ffa64a", .12)
        light("under", "AREA", (-1.6, -2.1, 2.2), 26, "ffc070", 3.4, rot=(0, 0, 0), size_y=.5)
        with at(.9, -2.82, 1.35):
            box("tt", (.74, .04, .56), M["cream"], (0, 0, 0)); [box("tf", (.8, .05, .035), M["dark"], (0, 0, s * .29)) for s in (-1, 1)]
            lettering("th", "時刻表", .1, M["ink"], (0, .024, .18), 180, "YujiBoku-Regular.ttf")
            for i, t in enumerate(("よる　二時", "よる　三時", "あけがた")): lettering("tl", t, .075, M["ink"], (0, .024, .03 - i * .11), 180, "YuseiMagic-Regular.ttf")
        with at(-1.6, -2.95, 1.45): box("post_", (.6, .03, .44), M["gold"], (0, 0, 0)); lettering("po", "足もと注意", .1, M["ink"], (0, .0165, -.08), 180, "YujiBoku-Regular.ttf", depth=.002); lettering("po2", "夜道", .15, M["red"], (0, .02, .08), 180, "YujiBoku-Regular.ttf")
        lathe("milkcan", [(.17, 0), (.19, .04), (.19, .45), (.11, .56), (.11, .66), (.13, .68), (0, .69)], M["copper"], (1.85, -2.75, 0), seg=18)
        for x, y, r, c in ((-3.0, -1.55, .17, "rust"), (1.28, -2.7, .2, "blue"), (-5.55, -2.3, .26, "rust"), (3.2, -2.75, .22, "teal")):
            lathe("pot", [(r * .55, 0), (r * .85, r * .95), (r * .95, r), (r * .75, r), (0, r * .9)], M[c], (x, y, 0), seg=16)
            lathe("soil", [(r * .9, 0), (0, r * .05)], M["dark"], (x, y, r * 1.03), seg=12, cap=False); green.plant((x, y, r * .98), r, {"rust": "round", "blue": "low", "teal": "tall"}[c], max(.05, r * .26))
        with at(-.75, -1.95, .0):      # a forgotten umbrella
            tube("um", [(0, -.02, .06), (.05, -.28, .72)], .04, M["verm"], radii=[.25, 1.3]); tube("uh", [(.05, -.28, .7), (.065, -.34, .88), (.11, -.34, .91), (.13, -.34, .84)], .012, M["dark"])

    with group("train"):
        L, W, FL = 7.0, 2.1, -.02
        y0, y1 = RY - W / 2, RY + W / 2
        def car(name, x0, x1, z0, z1, m, y, t=.07):
            if x1 - x0 > .01: box(name, (x1 - x0, t, z1 - z0), M[m], ((x0 + x1) / 2, y, (z0 + z1) / 2), bevel=.012, wobble=.003, cuts=2)
        openings = [(-2.86, -2.16), (-1.94, -1.24), (-1.02, -.72), (.72, 1.02), (1.24, 1.94), (2.16, 2.86)]
        for y, side in ((y0, -1), (y1, 1)):
            for x0, x1 in ((-3.3, -.62), (.62, 3.3)):
                car("skirt", x0, x1, FL, .82, "tverm", y)
                car("belt", x0, x1, .82, .93, "gold", y + side * .012)
                car("head", x0, x1, 1.72, 2.12, "tcream", y)
                holes = [o for o in openings if o[0] >= x0 and o[1] <= x1]
                edges = [x0] + [v for o in holes for v in o] + [x1]
                for a, b in zip(edges[::2], edges[1::2]): car("pier", a, b, .93, 1.72, "tcream", y)
                for a, b in holes:
                    for z in (.93, 1.72): car("wf", a - .03, b + .03, z - .028, z + .028, "dark", y + side * .025)
                    for x in (a, b): car("wf", x - .022, x + .022, .93, 1.72, "dark", y + side * .025)
                    car("wm", a, b, 1.48, 1.51, "dark", y)
            # doorway in the middle: platform door slid open, the far one shut
            car("dhead", -.62, .62, 2.0, 2.12, "tcream", y)
            for x in (-.62, .62): car("jamb", x - .05, x + .05, FL, 2.0, "dark", y + side * .02, .1)
        for x0, x1 in ((-.56, -.01), (.01, .56)):
            car("fdoor", x0, x1, FL, .86, "tverm", y1); car("fdoor", x0, x0 + .05, .86, 1.86, "tcream", y1); car("fdoor", x1 - .05, x1, .86, 1.86, "tcream", y1); car("fdoor", x0, x1, 1.86, 1.98, "tcream", y1)
        for x0, x1 in ((-1.16, -.64), (.64, 1.16)):      # the near doors, slid back over the wall
            car("odoor", x0, x1, FL, .9, "tverm", y0 - .07, .04); car("odoor", x0, x0 + .09, .9, 1.8, "tcream", y0 - .07, .04); car("odoor", x1 - .09, x1, .9, 1.8, "tcream", y0 - .07, .04); car("odoor", x0, x1, 1.8, 1.96, "tcream", y0 - .07, .04)
        # rounded ends and roof
        for s in (-1, 1):
            def end(z0, z1, m, inset=0):
                n = 12; V, F = [], []
                for i in range(n + 1):
                    a = math.pi * i / n - math.pi / 2; x = s * (3.3 + (L / 2 - 3.3 - inset) * math.cos(a) ** .7); y = RY + (W / 2 + .005) * math.sin(a)
                    V += [(x, y, z0), (x, y, z1)]
                for i in range(n):
                    q = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1); F.append(q if s > 0 else q[::-1])
                mesh("end", V, F, M[m])
            end(FL, .82, "tverm"); end(.82, .93, "gold"); end(.93, 1.14, "tcream"); end(1.66, 2.12, "tcream")
            for a in (-.95, -.32, .32, .95):
                x = s * (3.3 + .2 * math.cos(a) ** .7); box("epost", (.07, .08, .56), M["tcream"], (x, RY + (W / 2) * math.sin(a), 1.4), (0, 0, s * math.degrees(a) * .6), bevel=.015)
            box("endin", (.05, W - .1, .9), cabin, (s * 3.22, RY, 1.4), bevel=0, wobble=0)
            lathe("lamp", [(0, -.06), (.11, -.05), (.13, 0), (0, .02)], M["iron"], (s * 3.5, RY, 1.93), (0, s * 90, 0), seg=14)
            lathe("lens", [(0, 0), (.085, 0), (0, .03)], head, (s * 3.52, RY, 1.93), (0, s * 90, 0), seg=14)
            box("buffer", (.14, 1.5, .14), M["iron"], (s * 3.5, RY, -.06), bevel=.03)
        def rf(x):  return 1 if abs(x) <= 3.3 else max(0, 1 - ((abs(x) - 3.3) / .24) ** 2) ** .5
        V, F = [], []; xs = [-3.54, -3.5, -3.42, -3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3, 3.42, 3.5, 3.54]; na = 14
        for x in xs:
            k = rf(x)
            for j in range(na + 1):
                a = math.pi * j / na
                V.append((x, RY - math.cos(a) * (W / 2 + .1) * (.35 + .65 * k), 2.08 + math.sin(a) ** .75 * .46 * k))
        for i in range(len(xs) - 1):
            for j in range(na):
                q = i * (na + 1) + j; F.append((q, q + na + 1, q + na + 2, q + 1))
        mesh("roof", V, F, M["jade"], True)
        for y in (-.98, .98):
            tube("eave", [(-3.42, RY + y, 2.1), (0, RY + y * 1.13, 2.11), (3.42, RY + y, 2.1)], .035, M["dark"])
        for x in (-2.1, 0, 2.1): box("vent", (.6, .42, .13), M["iron"], (x, RY, 2.57), bevel=.04)
        # inside: floor, lit ceiling, benches, hand straps
        box("floor", (6.9, W - .08, .07), M["inwood"], (0, RY, FL - .03), cuts=2, wobble=0)
        box("ceil", (6.6, W - .2, .04), M["cream"], (0, RY, 2.1), cuts=2, wobble=0)
        for x in (-2.2, 0, 2.2): box("ceillamp", (.9, .26, .05), ceil, (x, RY, 2.07), bevel=.015, wobble=0)
        for s in (-1, 1):
            for xa, xb in ((-3.15, -.75), (.75, 3.15)):
                c, w = (xa + xb) / 2, xb - xa
                box("seat", (w, .42, .12), M["seat"], (c, RY + s * .76, .42), bevel=.04, cuts=2); box("sback", (w, .1, .48), M["seat"], (c, RY + s * .97, .72), bevel=.035, cuts=2)
                box("sbase", (w, .36, .36), M["dark"], (c, RY + s * .78, .18))
            tube("bar", [(-3.0, RY + s * .5, 1.86), (3.0, RY + s * .5, 1.86)], .015, M["gold"], res=4)
            for x in (-2.5, -1.9, -1.3, 1.3, 1.9, 2.5):
                tube("strap", [(x, RY + s * .5, 1.86), (x, RY + s * .5, 1.66)], .007, M["cream"], res=4)
                tube("loop", [(x + .06 * math.cos(a * math.pi / 8 + .2), RY + s * .5, 1.6 + .06 * math.sin(a * math.pi / 8 + .2)) for a in range(18)], .009, M["white"], res=4, resample=2)
        for x in (-.66, .66):
            for y in (RY - .68, RY + .68): tube("pole", [(x, y, FL), (x, y, 2.08)], .02, M["gold"])
        # number plate and destination board
        box("plate", (.5, .03, .15), M["ink"], (-2.0, y0 - .05, .5)); lettering("pn", "ヨ 七", .11, M["cream"], (-2.0, y0 - .07, .5), 0, "ZenMaruGothic-Bold.ttf")
        box("dest", (.9, .05, .22), M["cream"], (0, y0 - .06, 1.91), bevel=.02); lettering("ds", "夜中町", .15, M["ink"], (0, y0 - .09, 1.91), 0, "YujiBoku-Regular.ttf")
        # underframe and wheels
        box("frame", (6.8, W - .25, .12), M["iron"], (0, RY, -.11), bevel=.02)
        for x in (-2.3, 2.3):
            box("bogie", (1.35, 1.3, .12), M["ink"], (x, RY, -.22), bevel=.03)
            for dx in (-.42, .42):
                for s in (-.72, .72):
                    lathe("wheel", [(0, -.05), (.22, -.05), (.23, .03), (.19, .05), (.06, .05), (.05, .08), (0, .08)], M["iron"], (x + dx, RY + s, -.27), (90 if s < 0 else -90, 0, 0), seg=18)
        for x in (-.9, .2, 1.0): box("tank", (.7, .8, .24), M["ink"], (x, RY, -.3), bevel=.06)
        box("step", (1.2, .22, .05), M["iron"], (0, y0 - .08, -.09), bevel=.01)
    for x in (-2.2, 0, 2.2): light("cab", "AREA", (x, RY, 1.98), 22, "ffc474", .9)
    light("doorspill", "AREA", (0, RY - 1.2, 1.3), 12, "ffbe6c", 1.0, "warm", aim((0, -1, -.45)))
    light("headl", "SPOT", (3.75, RY, 1.9), 60, "ffd89a", .1, "warm", aim((1, 0, -.2)))

    for o in bpy.data.objects:
        if o.get("bake") == "train" or o.name.startswith(("cab", "doorspill", "headl")): o["hide_for"] = "ground,shelter"

    sun("moon", (-.35, -.55, -.6), 2.4, "a2d8e6")
    sun("fill", (-.8, .35, -.35), .7, "7b90dc", angle=.5)

if __name__ == "__main__":
    build()
    finish("game_stop", (("ground", 4096, 40), ("shelter", 2048, 56), ("train", 2048, 56)),
           (("arrive", (5.0, -2.0, 1.55), (-1.5, .1, 1.15), 22), ("shelter", (.3, 1.1, 1.55), (-2.6, -2.6, 1.1), 24), ("train", (3.4, -2.6, 1.55), (-.6, 2.0, 1.0), 26), ("board", (1.0, -1.1, 1.5), (-2.2, .1, 1.3), 30), ("lockers", (-2.6, -.2, 1.5), (-4.0, -2.6, .85), 30), ("stamp", (3.3, -1.0, 1.5), (1.9, -2.7, .9), 30)))
