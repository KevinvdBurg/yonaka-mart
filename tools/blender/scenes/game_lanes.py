"""What joins the places: lane_bridge (woods), lane_stop (garden walls), steps_hill (little torii up the hillside). STREET coordinates.
Walking lines come from town_land.py. Each lane brings the ground of its own rectangle; `far` in exterior.py lays the rest."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..")); sys.path.insert(0, os.path.dirname(__file__))
import game_bridge as GB
from build import *
from yonaka import box, lathe, text, _bm
import green
from green import tube
from town_land import *
import ground as GR
import town_kit
reset(83); sky("3f7f95", "c08f84", .68, "2d4058"); town_kit.init(); green.init((.53, -.63, .6))
town_kit.M["grass"] = town_kit.P("grass", "3c735a", scale=1.5, wear=0, grime=.3); town_kit.M["grass2"] = town_kit.P("grass2", "2f6655", scale=1.5, wear=0, grime=.3)   # cooler than the kit: this sun is orange, the grass has to meet that of the bridge and the hill
from town_kit import *
from game_bridge import grid, rock, blades, litter, dabs, trunk, crown, tree, mesh, lettering

warm = glow("amber", "ffcf7a", 3.0, edge="f08a2e")
M["path"] = P("path", "8b8a80", scale=2.6, wear=.5, stretch=(1, 1, 1)); M["cat"] = P("catfur", "3a3340", light="7a6a72", scale=6, wear=0); M["fox"] = P("foxstone", "a9aca0", scale=6, wear=.4); M["bamboo"] = P("bamboo", "6f8f52", light="b9b56a", scale=3, stretch=(1, 1, .3), wear=.2)
M["heart"] = P("heart", "2b5246", dark="1d3a3c", light="5d8a4c", scale=3.2, stretch=(1, 1, 1.3), wear=0, grime=.25, contrast=1.9)
M["old"] = green.mossy("oldstone", "75828a", "4d5f6b", "a3aca4", moss="5f8a4c"); M["old2"] = green.mossy("oldstone2", "66706f", "465460", "8f978c", moss="55804a"); M["dry"] = P("dry", "a9743a", scale=6, wear=0, grime=.1); M["fruit"] = P("fruit", "e0752c", scale=6, wear=0, grime=.2)

def ground(name, x0, x1, z0, z1, step, h, pick, ms):
    return grid(name, x0, x1, -z1, -z0, step, lambda x, y: h(x, -y), lambda x, y: pick(x, -y), [M[m] for m in ms])
def bush(x, z, y, r, n=90, leaf=.12, flowers=None):
    """Shrub to walk past."""
    green.shrub((x, -z, y), r * 1.12, .125, flowers=M[flowers] if flowers else None, clumps=5 if r > .45 else 4, tone=-.17)
def big_tree(x, z, y, h, r, crowns, lean=(0, 0), n=240, leaf=.24, under=True, size=.21):
    """Old tree by the path: the player walks under its crown."""
    green.LIFT[0] = -.13      # the dark frame through which one sees the lit place
    green.broad((x, -z, y), h, r, crowns, lean, size=size, cover=1.1, ground=TREE_GROUND[0], roots=6 if under else 0); green.LIFT[0] = 0.
TREE_GROUND = [None]
KINDS = []          # a shuffled pack, so that two of a kind seldom stand side by side
def wood_tree(x, z, y, r, h=None):
    """A tree of the wood. The ones beside the way are whole trees, the others only what one sees of them."""
    h = h or r * 1.4; d = min(near(LANE_B, x, z), near(LANE_S, x, z), 9)
    if 'on_way' in globals(): d = min(d, on_way(x, z) + 3.4)
    if not KINDS: KINDS.extend(random.sample(["b", "b", "u", "u", "c", "p"], 6))
    k = KINDS.pop(); g = TREE_GROUND[0]
    if d < 6.2:
        s = .25 if d < 5 else .3; kw = dict(size=s, ground=g, cover=.95, loose=1)
        if k == "b": green.broad((x, -z, y), h * 1.25, R(.17, .23), [(R(-.2, .2), R(-.2, .2), .3, r * .92), (random.choice((-1, 1)) * r * .7, R(-.4, .4), R(-.4, .1), r * .7)], (R(-.3, .3), R(-.3, .3)), roots=5, **kw)
        elif k == "u": green.upright((x, -z, y), h * 2.5, R(.15, .2), r * .95, tiers=5, **kw)
        elif k == "c": green.cedar((x, -z, y), h * 3.0, R(.18, .24), r * 1.0, tiers=7, roots=6, seg=18, **kw)
        else: green.pine((x, -z, y), h * 2.1, R(.17, .22), r * 1.15, lean=(R(-.7, .7), R(-.7, .7)), pads=5, roots=5, **kw)
    else: green.far_tree((x, -z, y), r * R(.95, 1.25), {"b": "broad", "u": "tall", "c": "tall", "p": "pine"}[k], h=h * R(.9, 1.5), fine=True, ground=g)
def grass_clumps(spots, tall=.2, n=8):
    t = [[], [], []]
    for x, z, y in spots: t[random.randrange(3)].append((x, -z, y, tall * R(.5, 1.25), n, .08, .013))
    for q, m in zip(t, ("leaf1", "leaf2", "moss")):
        if q: blades("tuft", q, M[m], .55)
def flag(x, z, y, w, d, a=0, m=None): box("flag", (w, d, .09), M[m or ("path" if R(0, 1) < .75 else "stone")], (x, -z, y - .035), (R(-1, 1), R(-1, 1), a + R(-5, 5)), bevel=.028, wobble=.018, cuts=1)
def flag_way(line, half=.62, y=0, start=0):
    """Worn flagstones along a line of (x, z) points."""
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L; t = 0
        while t < L - .1:
            d = R(.4, .58); u = -half + R(-.05, .05)
            while u < half - .15:
                w = min(R(.4, .68), half + .06 - u)
                if w > .18: c = t + d / 2; v = u + w / 2; flag(ax + ux * c - uz * v, az + uz * c + ux * v, y, d - .04, w - .04, -math.degrees(math.atan2(uz, ux)))
                u += w
            t += d
def stone_path(line, half=.64, top=.014, post=None):
    """Worn flagstones along one line. Rows share the cut between them and stones share their sides, each drawn in by half a joint: none can lie on another."""
    L = [0.]
    for a, b in zip(line, line[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    def spot(s, v):
        i = max(0, min(len(L) - 2, next((k for k, q in enumerate(L) if q > s), len(L)) - 1)); a, b = line[max(0, i - 2)], line[min(len(line) - 1, i + 3)]; q = math.hypot(b[0] - a[0], b[1] - a[1]); t = (s - L[i]) / (L[i + 1] - L[i])
        return line[i][0] + (line[i + 1][0] - line[i][0]) * t - (b[1] - a[1]) / q * v, line[i][1] + (line[i + 1][1] - line[i][1]) * t + (b[0] - a[0]) / q * v
    s, cuts = 0., [0.]
    if post: cuts.append(.5)
    while L[-1] - cuts[-1] > .85: cuts.append(cuts[-1] + R(.44, .62))
    if L[-1] - cuts[-1] > .64: cuts.append((cuts[-1] + L[-1]) / 2)
    cuts.append(L[-1]); skew = [0.] + [R(-.035, .035) for _ in cuts[2:]] + [0.]; last = None
    for j, (a, b) in enumerate(zip(cuts, cuts[1:])):
        if post and j == 0: runs = [(-half - .03, -.19), (.19, half + .03)]
        else:
            n = random.choice((2, 2, 3)); n = 5 - last if last and R(0, 1) < .6 else n; last = n; w = [R(.8, 1.2) for _ in range(n)]; k = 2 * half / sum(w); v = [-half + R(-.05, .05)]
            for q in w[:-1]: v.append(v[-1] + q * k)
            v.append(half + R(-.05, .05)); runs = list(zip(v, v[1:]))
        for u, v in runs: plate("flag", [spot(a + skew[j] * u, u), spot(a + skew[j] * v, v), spot(b + skew[j + 1] * v, v), spot(b + skew[j + 1] * u, u)], top + R(-.003, .003), .1, "path" if R(0, 1) < .75 else "stone", R(.018, .025), .016)
def foot_lamp(x, z, y):
    """Small wooden path light with paper sides."""
    with at(x, -z, y, rz=R(-20, 20)):
        box("fp", (.09, .09, .42), M["dark"], (0, 0, .16), bevel=.014); box("fg", (.16, .16, .2), warm, (0, 0, .47), bevel=.01, wobble=0)
        for a in (-1, 1):
            for b in (-1, 1): box("fc", (.024, .024, .24), M["dark"], (a * .085, b * .085, .47), bevel=.004)
        box("fr", (.3, .3, .03), M["dark"], (0, 0, .605), bevel=.01); box("fr", (.18, .18, .03), M["dark"], (0, 0, .635), bevel=.01); box("fr", (.2, .2, .025), M["dark"], (0, 0, .36), bevel=.006)
    for dx, dy in ((.2, 0), (-.2, 0), (0, .2), (0, -.2)): light("fl", "POINT", (x + dx, -z + dy, y + .47), 3.2, "ffab4e", .05)
def cat(x, z, y, rz=0, fur="cat", loaf=True):
    """A cat at rest, front -y: paws tucked, tail over the edge."""
    with at(x, -z, y, rz=rz):
        rock((0, 0, .1), .13, M[fur], (1.55, .95, .85), sub=3, rough=.12, smooth=True); rock((.13, -.02, .13), .085, M[fur], (1, 1, 1), sub=3, rough=.06, smooth=True)
        lathe("ch", [(0, -.07), (.05, -.05), (.072, 0), (.06, .04), (.03, .062), (0, .066)], M[fur], (.2, -.05, .215), seg=20)
        for s in (-1, 1): lathe("ce", [(.028, 0), (.016, .032), (0, .06)], M[fur], (.2 + s * .042, -.045, .262), (0, s * 16, 0), seg=10); tube("ey", [(.2 + s * .048, -.112, .222), (.2 + s * .03, -.12, .216), (.2 + s * .012, -.117, .222)], .004, M["gold"], res=4); rock((.17 + s * .035, -.11, .025), .034, M[fur], (1, 1.4, .7), smooth=True, rough=.1)
        lathe("no", [(0, -.006), (.008, 0), (0, .006)], M["pink"], (.2, -.124, .204), seg=8)
        tube("ct", [(-.17, 0, .08), (-.26, -.08, .05), (-.24, -.16, -.03), (-.27, -.18, -.16), (-.24, -.18, -.24)], .024, M[fur], radii=[1.1, 1, .95, .85, .5], res=8)
import cat as newcat; cat = newcat.replacing(cat)      # one smooth cat in its place; the dice stay as they were
def fox(x, z, y, rz=0, s=1.0, bib="verm"):
    """Seated stone fox, front -y, upright, eyes narrowed, tail like a flame."""
    with at(x, -z, y, rz=rz):
        lathe("fb", [(.14 * s, 0), (.155 * s, .05 * s), (.135 * s, .16 * s), (.095 * s, .28 * s), (.07 * s, .37 * s), (.055 * s, .43 * s), (0, .44 * s)], M["fox"], (0, .03 * s, 0), (5, 0, 0), seg=20)
        for e in (-1, 1):
            tube("fl", [(e * .055 * s, -.05 * s, .27 * s), (e * .06 * s, -.12 * s, .14 * s), (e * .055 * s, -.13 * s, .02 * s)], .03 * s, M["fox"], radii=[1.3, .9, .85], res=8); rock((e * .055 * s, -.155 * s, .02 * s), .034 * s, M["fox"], (1, 1.4, .7), smooth=True, rough=.05); rock((e * .115 * s, .02 * s, .07 * s), .075 * s, M["fox"], (.7, 1.2, 1), smooth=True, rough=.05)
            lathe("fe", [(.036 * s, 0), (.024 * s, .05 * s), (0, .115 * s)], M["fox"], (e * .05 * s, .0, .525 * s), (4, e * 12, 0), seg=10); tube("fy", [(e * .022 * s, -.098 * s, .485 * s), (e * .042 * s, -.09 * s, .5 * s), (e * .062 * s, -.066 * s, .512 * s)], .005 * s, M["ink"], res=4); tube("fm", [(e * .034 * s, -.083 * s, .463 * s), (e * .055 * s, -.06 * s, .46 * s)], .005 * s, M["verm"], res=4)
        rock((0, -.005 * s, .49 * s), .08 * s, M["fox"], (1, 1, .85), sub=3, smooth=True, rough=.04)
        tube("fs", [(0, -.04 * s, .485 * s), (0, -.11 * s, .468 * s), (0, -.165 * s, .455 * s)], .042 * s, M["fox"], radii=[1.25, .8, .35], res=8); lathe("fn", [(0, -.012 * s), (.012 * s, 0), (0, .01 * s)], M["ink"], (0, -.172 * s, .458 * s), seg=8)
        tube("ft", [(0, .14 * s, .05 * s), (.03 * s, .22 * s, .16 * s), (0, .2 * s, .34 * s), (-.03 * s, .15 * s, .47 * s), (0, .17 * s, .6 * s)], .062 * s, M["fox"], radii=[.7, 1.2, 1.35, .9, .1], res=8)
        V, F = [], []; na = 10
        for j, (rr, zz) in enumerate(((.068, .415), (.1, .36), (.118, .3), (.125, .25))):
            for i in range(na + 1): a = (i / na - .5) * 2.5; V.append((rr * s * math.sin(a), (.012 - rr * 1.12 * math.cos(a)) * s - .02 * s * j, (zz + .04 * abs(i / na - .5) * j) * s))
        for j in range(3):
            for i in range(na): q = j * (na + 1) + i; F.append((q, q + na + 1, q + na + 2, q + 1))
        mesh("bib", V, F, M[bib], True); tube("tie", [(.072 * s * math.sin(a), (.012 - .075 * math.cos(a)) * s, .418 * s) for a in [k * .52 - 3.14 for k in range(13)]], .009 * s, M[bib], res=4)
def plinth(x, z, y, w=.34, h=.5):
    with at(x, -z, y): box("p0", (w + .1, w + .1, .34), M["sdark"], (0, 0, -.07), bevel=.025, wobble=.008); box("p1", (w - .04, w - .04, h), M["stone"], (0, 0, h / 2 + .06), bevel=.02, wobble=.006, cuts=1); box("p2", (w + .04, w + .04, .07), M["stone"], (0, 0, h + .08), bevel=.02, wobble=.005)
def torii(x, z, y, w, h, r=.065, lamp=False, name=None):
    """Small vermilion gate across a flight; opening w, top beam at h."""
    with at(x, -z, y):
        for s in (-1, 1): lathe("tp", [(r * 1.15, -.4), (r, h * .5), (r * .92, h), (0, h)], M["verm"], (s * (w / 2 + r), 0, 0), (0, -s * 1.5, 0), seg=14, wobble=.003); lathe("tf", [(r * 1.5, -.4), (r * 1.48, .3), (r * 1.42, .35), (r * 1.18, .36)], M["ink"], (s * (w / 2 + r), 0, 0), seg=14, cap=False)
        for ww, d, hh, z_, m, up in ((w + .72, .16, .11, h, "verm", .05), (w + .86, .2, .06, h + .085, "ink", .07), (w + .34, .08, .09, h - .3, "verm", 0)):
            V, F = [], []; n = 10
            for i in range(n + 1): u = i / n * 2 - 1; k = up * abs(u) ** 2.4; V += [(u * ww / 2, -d / 2, z_ - hh / 2 + k), (u * ww / 2, d / 2, z_ - hh / 2 + k), (u * ww / 2, d / 2, z_ + hh / 2 + k), (u * ww / 2, -d / 2, z_ + hh / 2 + k)]
            for i in range(n):
                for a, b in ((0, 1), (1, 2), (2, 3), (3, 0)): q = i * 4; F.append((q + a, q + b, q + 4 + b, q + 4 + a)[::-1])
            F += [(0, 1, 2, 3)[::1], (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]
            o = mesh("tb", V, F, M[m]); o.data.update()
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        box("tw", (.07, .06, .2), M["verm"], (0, 0, h - .16), bevel=.01)
        if name: box("tn", (.17, .05, .24), M["ink"], (0, -.06, h - .15), bevel=.01); text("tnt", name, YUJI, .13, M["gold"], (0, -.09, h - .15), depth=.003)
    if lamp:
        with at(x, -z, y): lantern(.085, .2, paperlit, M["ink"], (w * .32, 0, h - .72), None, None, .16)
        light("tl", "POINT", (x + w * .32, -z - .2, y + h - .62), 5, "ffab54", .06); light("tl", "POINT", (x + w * .32, -z + .2, y + h - .62), 5, "ffab54", .06)
def stone_wall(ax, az, bx, bz, h, y=0, th=.42, sizes=(.4, .7)):
    """Dry wall of fitted stones along a line, h(t) high, moss on top."""
    L = math.hypot(bx - ax, bz - az); a = -math.degrees(math.atan2(bz - az, bx - ax)); hf = h if callable(h) else (lambda t: h); yf = y if callable(y) else (lambda t: y)
    row = 0; top = max(hf(t / 20) + yf(t / 20) for t in range(21)); base = min(yf(t / 20) for t in range(21)); z = base - .1
    while z < top:
        d = R(-.4, 0); rh = R(.27, .36)
        while d < L:
            w = R(*sizes); c = min(L, max(0, d + w / 2)); t = c / L
            if z + rh * .45 < yf(t) + hf(t) and z + rh > yf(t) - .15:
                x0, x1 = max(d, 0), min(d + w, L)
                if x1 - x0 > .12: m = (x0 + x1) / 2 / L; box("ws", (x1 - x0 - .02, th + R(-.05, .05), rh - .015), M["sdark" if R(0, 1) < .45 else "stone"], (ax + (bx - ax) * m, -(az + (bz - az) * m), z + rh / 2), (R(-2, 2), R(-2, 2), a + R(-2, 2)), bevel=.045, wobble=.025, cuts=1)
            d += w
        z += rh
def garden_wall(ax, az, bx, bz, h=1.75, tone="cream", y=0):
    """Plastered garden wall on a stone foot, roofed with tiles. Both sides finished."""
    L = math.hypot(bx - ax, bz - az); a = -math.degrees(math.atan2(bz - az, bx - ax))
    with at((ax + bx) / 2, -(az + bz) / 2, y, rz=a):
        box("gw", (L, .2, h), M[tone], (0, 0, h / 2), bevel=.01, cuts=3, wobble=.01); box("gs", (L + .06, .3, .34), M["stone"], (0, 0, .13), bevel=.03, cuts=4, wobble=.02); box("gb", (L + .02, .24, .1), M["dark"], (0, 0, h - .04), bevel=.012, cuts=2)
        for s in (-1, 1): box("ge", (.2, .3, h), M["dark"], (s * (L / 2 - .02), 0, h / 2), bevel=.02, cuts=1, wobble=.006)
        for r in (0, 180):
            with at(0, 0, h, rz=r): tiles(L + .3, .34, .19, M["tile"], M["dark"], pitch=.17, course=.17)
        tube("gr", [(-L / 2 - .18, 0, h + .27), (-L / 4, 0, h + .23), (L / 4, 0, h + .23), (L / 2 + .18, 0, h + .27)], .065, M["sdark"], res=8, resample=3)
def bamboo(x, z, y, k=9, spread=.8, h=(4.2, 6.2)):
    for i in range(k):
        X, Y = x + R(-spread, spread), -z + R(-spread, spread); H = R(*h); lx, ly = R(-.7, .7), R(-.6, .6); r = R(.035, .055)
        foot = min(y, TREE_GROUND[0](X, Y)) - .12
        f = lambda t: (X + lx * t * t, Y + ly * t * t, foot + H * t)
        tube("cane", [f(t) for t in (0, .25, .5, .75, 1)], r, M["bamboo"], radii=[1.1, 1, .9, .7, .35], res=8, resample=3)
        for j in range(1, 11): t = j / 11; k_ = 1.1 - .7 * t; lathe("node", [(r * k_ * .98, -.014), (r * k_ * 1.2, 0), (r * k_ * .98, .014)], M["leaf2"], f(t), (-math.degrees(math.atan(2 * ly * t / H)), math.degrees(math.atan(2 * lx * t / H)), 0), seg=8, cap=False, wobble=0)
        for j in range(6): t = .42 + j * .1; c = f(min(1, t)); a = R(0, 6.28); e = (c[0] + math.cos(a) * .5, c[1] + math.sin(a) * .5, c[2] + .12); tube("tw", [c, e], .008, M["bamboo"], res=4); dice_only(lambda: leaves(e, (.34, .34, .2), 22, .2, M["leaf2" if j % 2 else "leaf1"], up=-.3, thin=.45, inner=.1))
        green.cane_leaves("bleaf", f, H, M["leaf2" if i % 3 == 0 else "leaf1"], i * 37 + round(x * 10))
def sign_post(x, z, y, words, rz=0, h=1.5):
    with at(x, -z, y, rz=rz):
        box("sp", (.1, .1, h), M["dark"], (0, 0, h / 2 - .1), bevel=.014, cuts=1, wobble=.006); lathe("sc", [(.09, 0), (.03, .06), (0, .065)], M["dark"], (0, 0, h - .1), seg=4, smooth=False)
        for i, (t, d) in enumerate(words):
            zz = h - .32 - i * .28; tilt = R(-2, 2)
            with at(d * .24, -.06, zz, ry=tilt):      # board and tip are one piece of wood: they turn together and overlap 3 cm
                box("sb", (.78, .035, .2), M["pale"], (0, 0, 0), bevel=.012, wobble=.005, cuts=1); text("sgnt", t, YUJI, .14, M["ink"], (0, -.022, 0), depth=.002)
                F = [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)]
                mesh("sa", [(d * x, y, z) for y in (-.0155, .0155) for x, z in ((.36, .097), (.36, -.097), (.505, 0))], F if d > 0 else [f[::-1] for f in F], M["pale"])

GROUND = green.painted_ground("laneground", ("27554f", "3d7756", "86a557"), path="7d6a50", earth="56483c", moss="6d9148", dry="8f9054", cliff="77766f")
def paint(ob, f):
    """f(street x, z) -> weights; what grows and lies on the ground, in groups."""
    return green.terrain(ob, GROUND, lambda x, y, z: f(x, -y))
def patchy(x, z, s=0): return dict(wdry=n2(x, z, .33, 21 + s) * 1.4 - .12, wmoss=n2(x, z, .42, 33 + s) * 1.4 - .02)
def on_wall(x, z, y=0, face=0):
    """Frame on a wall: -y points away from it. face 0 = towards the road (south), -90 = west, 90 = east."""
    return at(x, -z, y, rz=face)
# ================================================= lane to the bridge
def edge_fade(x, z, x0, x1, z0, z1, w=2.0): return smooth(0, w, min(x - x0, x1 - x, z - z0, z1 - z))
# its ground is in ground.py, together with that of the bridge; the sheet goes on for a metre under the other one, and under the road in the east
LB = (-19.7, -5.8, -6.0, 22.0)
hb = GR.wood_lane
with group("lane_bridge"):
    def pb(x, z):
        d = near(LANE_B, x, z) + n2(x, z, .7, 5) * .4
        if d < 1.05: return 2 if x < -10.5 else 3
        return 1 if n2(x, z, .45, 9) + n2(x, z, 1.3, 5) * .3 > .05 else 0
    TREE_GROUND[0] = lambda x, y: hb(x, -y)
    paint(ground("gb", *LB, .34, hb, pb, ("grass", "grass2", "dirt", "gravel")), GR.lane_b_w)
    def was():
        flag_way([(-11.6, 8.58), (-12.6, 8.6), (-13.4, 11.6), (-15.5, 12), (-18.3, 12)], y=.005)
        for i in range(16): flag(R(-11.6, -9.6), 8.55 + R(-.55, .55), .0, R(.28, .5), R(.25, .42), R(0, 90))
    dice_only(was)
    with GR.quiet(61): stone_path(GR.PATH_B, post=(-9.75, 8.55, .16))
    with GR.quiet(41):       # where the lawn of the bridge begins: two rows of old stones let into the path, so that the flags of both sides meet on something
        for x in (-18.5, -18.88):
            z = 11.26
            while z < 12.6: w = R(.36, .62); w = 12.78 - z if 12.78 - z - w < .3 else w; box("sill", (.36, w - .03, .16), M["path" if R(0, 1) < .7 else "stone"], (x + R(-.015, .015), -(z + w / 2), -.072), (0, 0, R(-2, 2)), bevel=.012, wobble=.006, cuts=1); z += w
        for z, r in ((10.35, .24), (10.0, .15), (13.62, .28), (14.05, .16), (15.4, .34), (8.0, .3), (6.4, .22), (17.3, .3), (19.4, .26), (4.6, .34), (2.4, .25)): x = GR.JOIN_B + R(-.25, .2); green.boulder((x, -z, hb(x, z) - .02), r, M["old" if R(0, 1) < .5 else "old2"], (1, .85, .7), .34, 2, TREE_GROUND[0], 6)
        for z in (9.3, 13.2, 14.7, 16.3, 7.2, 5.4, 18.4): x = GR.JOIN_B + R(-.3, .3); green.fern((x, -z, hb(x, z) - .03), R(.3, .46), 8, R(-.4, .4))
        for z, r, f in ((8.7, .36, None), (16.0, .5, "white"), (18.2, .48, None), (20.6, .55, None), (5.9, .5, None), (3.6, .55, "white"), (1.2, .5, None), (-1.4, .55, None), (-4.2, .5, None)): x = GR.JOIN_B + R(-.3, .3); bush(x, z, hb(x, z) - .08, r, 80, flowers=f)
        grass_clumps([(x, z, hb(x, z)) for x, z in ((GR.JOIN_B + R(-.75, 1.1), R(2, 21)) for _ in range(150)) if abs(z - 12) > 1.0], .17, 6)
    # where the road gives up: three posts, a signpost, the last kerb
    for z in (7.55, 8.55, 9.5):
        with at(-9.75, -z, 0): lathe("bol", [(.12, -.1), (.115, .5), (.12, .53), (.105, .6), (.05, .65), (0, .655)], M["stone"], seg=16, wobble=.006); lathe("bb", [(.121, .36), (.121, .46)], M["verm"], seg=16, cap=False)
    sign_post(-10.1, 7.05, hb(-10.1, 7.05), (("石の橋", -1), ("夜中マート", 1)), rz=66)
    # straight ahead between the trunks: a drinks machine nobody remembers installing, warm on top, so there is a cat
    vy = hb(-15.35, 8.35)
    with at(-15.35, -8.35, .02, rz=90): vending("あたたか〜い", "teal", lum=.2); box("vplate", (1.3, 1.0, .1), M["sdark"], (0, -.05, -.01), bevel=.03, wobble=.01)
    dice_only(lambda: cat(-15.2, 8.2, 1.96, rz=78)); light("vcat", "AREA", (-14.2, -8.35, 1.2), 5, "e4ffe6", .8, rot=(90, 0, 90))
    for x, z, n in ((-14.95, 7.35, 0), (-14.8, 7.1, 1)): lathe("crate", [(.13, 0), (.15, .3), (.16, .31), (.14, .31), (.12, .03), (0, .03)], M["blue" if n else "iron"], (x, -z, hb(x, z)), seg=16)
    # lights at the foot of the trees lead round the corner
    for x, z in ((-12.0, 9.75), (-14.65, 10.75), (-16.4, 13.15), (-18.0, 10.9)): foot_lamp(x, z, hb(x, z))
    # trees whose crowns close over the path
    for a in (((-12.2, 6.6), 3.7, .3, [(0, -.5, .5, 1.35), (.9, .3, .1, 1.1), (-.9, -.4, .3, 1.1)], (.1, -.4)), ((-16.5, 9.9), 4.2, .34, [(.6, -.6, .4, 1.4), (-.9, -.2, .3, 1.2), (.2, .6, 1.2, 1.1)], (.2, -.3)), ((-11.2, 10.9), 3.6, .27, [(-.4, .6, .4, 1.25), (.8, 0, .4, 1.1)], (-.3, .4)),
              ((-14.4, 14.3), 4.2, .34, [(0, .9, .3, 1.4), (-1.0, .2, .4, 1.2), (1.0, -.1, .5, 1.2)], (0, .4)), ((-17.6, 14.4), 3.8, .28, [(0, .7, .4, 1.3), (.9, 0, .5, 1.05)], (0, .35)), ((-14.9, 5.9), 3.6, .27, [(.3, -.3, .4, 1.3), (-.8, .2, .5, 1.1)], (.2, -.2)), ((-18.4, 9.2), 3.7, .26, [(0, -.5, .4, 1.25), (-.7, .4, .6, 1.0)], (0, -.3))):
        (x, z), h, r, cr, lean = a; big_tree(x, z, hb(x, z), h, r, cr, lean)
    random.seed(21)
    done = []
    for _ in range(900):
        x, z = R(-18.6, -9.6), R(-5.2, 21.4)
        if near(LANE_B, x, z) < 4.2 or (x > -11.5 and 4.5 < z < 11.5) or (x > -13.2 and 11.4 < z < 20.8) or any(math.hypot(x - a, z - b) < 2.0 for a, b in done) or land(x, z) < -.25: continue
        done.append((x, z)); wood_tree(x, z, GR.lowest(hb, x, z), R(1.2, 1.7), R(1.8, 2.8))
    bamboo(-10.9, 12.9, hb(-10.9, 12.9), 10, .9); bamboo(-12.6, 13.6, hb(-12.6, 13.6), 7, .6); bamboo(-16.9, 7.4, hb(-16.9, 7.4), 7, .7)
    for x, z, r, f in ((-10.6, 6.3, .5, None), (-11.0, 10.3, .42, "white"), (-14.7, 9.55, .4, None), (-14.9, 6.9, .45, None), (-12.3, 11.2, .5, "pink"), (-12.6, 12.6, .55, None), (-15.6, 13.4, .5, "white"), (-16.2, 10.6, .5, None), (-18.3, 13.5, .5, None), (-17.4, 10.5, .4, "white"), (-13.6, 6.8, .42, None), (-9.7, 11.0, .5, None), (-9.6, 6.2, .5, None), (-13.9, 13.5, .45, None)): bush(x, z, hb(x, z) - .05, r, flowers=f)
    spots = []
    while len(spots) < 520:
        x, z = R(-18.8, -9.3), R(4, 16)
        if 1.0 < near(LANE_B, x, z) < 4: spots.append((x, z, hb(x, z)))
    grass_clumps(spots)
    for _ in range(60):
        x, z = R(-18.8, -10), R(5.5, 14.5); d = near(LANE_B, x, z)
        if 1.05 < d < 2.6: r = R(.08, .3); green.boulder((x, -z, hb(x, z)), r, M["old" if R(0, 1) < .5 else "old2"], (1, .85, .7), .3, 2 if r > .13 else 1, TREE_GROUND[0], 6)
    for x, z in ((-12.0, 10.3), (-14.0, 10.2), (-15.9, 13.35), (-12.2, 7.4), (-14.35, 9.2), (-17.2, 13.3), (-10.5, 9.9), (-16.6, 10.55)): green.fern((x, -z, hb(x, z)), R(.38, .55), 9, R(-.4, .5))
    litter("fall", [(x, -z, .02 + max(0, hb(x, z))) for x, z in ((R(-18.6, -10), R(7.6, 13)) for _ in range(420)) if near(LANE_B, x, z) < 1.6], M["dry"], .05)
    with GR.quiet(94):       # the foot of the wood: scrub two and three deep behind the first trunks, so that no sky stands between them; the way and the drinks machine stay free
        low = []
        for _ in range(4000):
            if len(low) > 58: break
            x, z = R(-18.4, -13.2), R(-4.5, 21)
            if near(LANE_B, x, z) < 1.9 or math.hypot(x + 15.35, z - 8.35) < 1.7 or any(math.hypot(x - a, z - b) < 1.05 for a, b in low): continue
            low.append((x, z)); r = R(.75, 1.2) * smooth(1.2, 3.2, near(LANE_B, x, z)) ** .5; green.shrub((x, -z, GR.lowest((lambda a, b: TREE_GROUND[0](a, -b)), x, z)), r, .3, hue=R(-1, .1), clumps=4, cover=.9, loose=1, tone=-.2)
        for x, z, r in ((-17.6, 15.6, 1.3), (-18.0, 6.2, 1.4), (-16.6, 18.4, 1.4), (-17.4, 2.2, 1.4), (-14.4, 5.0, 1.1), (-13.6, 16.4, 1.2)): green.far_tree((x, -z, GR.lowest((lambda a, b: TREE_GROUND[0](a, -b)), x, z)), r, "broad", h=r * .5, thin=True, hue=-.6, full=True)

# ================================================= lane to the stop
# its ground is in ground.py, together with that of the stop; the sheet goes on for a metre under the other one
LS = (10.6, 19.0, -5.2, 22.0)
from ground import mound, LEV, terrace, steps
hs = GR.level
with group("lane_stop"):
    def ps(x, z):
        d = near(LANE_S, x, z) + n2(x, z, .7, 5) * .25
        if d < 1.0: return 2
        return 1 if n2(x, z, .5, 9) > .05 else 0
    TREE_GROUND[0] = lambda x, y: hs(x, -y)
    bank_ = lambda x, z: 10.75 < x < 14.65 and 10.15 < z < 14.35
    lay = lambda o: green.terrain(o, GR.paint(), lambda x, y, z: GR.weights(x, -y))
    mouth_ = lambda x, z: 17.78 < x < 18.12 and abs(z - GR.TRACK) < 1.8          # where the railway goes in; the plate behind the stones closes the rest
    big, old_ = green.carve(ground("gs", *LS, .3, GR.lane_sheet, ps, ("grass", "grass2", "gravel")), lambda x, y: not bank_(x, -y) and not mouth_(x, -y)); bpy.data.objects.remove(old_); lay(big)
    green.dense(lay(ground("gs", 10.45, 15.2, 9.85, 14.65, .125, lambda x, z: GR.lane_sheet(x, z) - .03 * (not bank_(x, z)) - .18 * smooth(14.9, 15.2, x), ps, ("grass", "grass2", "gravel"))), 1.7)
    # walls that turn the lane twice
    garden_wall(9.7, 6.45, 11.05, 6.45, 1.65, "cream"); garden_wall(10.95, 6.4, 10.95, 4.45, 1.65, "cream")
    garden_wall(13.15, 10.15, 13.15, 6.95, 1.95, "ochre"); garden_wall(15.25, 6.95, 15.85, 6.95, 1.95, "ochre"); garden_wall(13.2, 6.95, 14.05, 6.95, 1.95, "ochre")
    with at(14.65, -6.95, 0, rz=180):
        for s in (-1, 1): box("gp", (.13, .16, 2.25), M["dark"], (s * .56, 0, 1.12), bevel=.02, cuts=1, wobble=.006)
        for k in range(6): box("gd", (.165, .04, 1.86), M["wood" if k % 3 else "pale"], (-.42 + k * .168, 0, .98), bevel=.008, wobble=.004)
        for zz in (.45, 1.5): box("gr", (1.0, .05, .07), M["dark"], (0, -.03, zz), bevel=.01)
        box("gl", (1.7, .2, .14), M["dark"], (0, 0, 2.27), bevel=.02, cuts=2, wobble=.006); box("gs", (1.3, .5, .1), M["stone"], (0, -.1, .02), bevel=.03, wobble=.01)
        for r in (0, 180):
            with at(0, 0, 2.34, rz=r): tiles(1.9, .62, .3, M["tile"], M["dark"], pitch=.17, course=.17, up=.05)
        tube("grr", [(-1.02, 0, 2.72), (0, 0, 2.67), (1.02, 0, 2.72)], .07, M["sdark"], res=8)
        box("gn", (.11, .02, .26), M["pale"], (.56, -.09, 1.55), bevel=.005); text("gnt", ["柿", "本"], YUJI, .1, M["ink"], (.56, -.104, 1.55), vertical=True, depth=.002)
        lantern(.1, .24, paperlit, M["ink"], (0, -.38, 1.82), None, None, .36)
    light("gll", "POINT", (14.65, -6.35, 1.95), 13, "ffa850", .1); garden_wall(15.85, 7.0, 15.85, 10.15, 1.95, "ochre")
    stone_wall(10.4, 10.3, 18.1, 10.3, lambda t: 1.0 + .5 * smooth(.1, .5, t), th=.5)
    stone_wall(11.2, 4.25, 18.3, 4.25, lambda t: .85 - .35 * t, th=.4)
    # the garden between: persimmon tree with its last fruit, a cat on the coping, washing across the lane
    big_tree(14.5, 8.5, 0, 2.6, .17, [(-.7, .2, .3, .95), (.7, -.1, .4, .9), (0, .5, .9, .85)], (.1, .2), n=230, leaf=.2)
    for _ in range(26): a = R(0, 6.28); q = R(.6, 1.5); fx, fz = 14.5 + math.cos(a) * q, 8.4 + math.sin(a) * q * .8; fy = R(2.45, 3.3); lathe("fr", [(0, -.05), (.026, -.046), (.049, -.026), (.056, .002), (.048, .026), (.026, .037), (0, .034)], M["fruit"], (fx, -fz, fy), seg=10); tube("fs", [(fx, -fz, fy + .03), (fx, -fz, fy + .12)], .006, M["bark"], res=4)
    dice_only(lambda: cat(13.15, 8.75, 2.2, rz=-82, fur="cream")); bush(13.75, 9.6, 0, .5); bush(15.3, 7.6, 0, .45, flowers="white")
    for x, z in ((13.7, 7.35), (14.9, 3.75)): tube("lp", [(x, -z, -.2), (x, -z, 3.5)], .045, M["bamboo"], radii=[1.1, .8], res=8)
    line = [(13.7 + 1.2 * t / 6, -(7.35 - 3.6 * t / 6), 3.42 - .28 * math.sin(math.pi * t / 6)) for t in range(7)]; tube("ll", line, .01, M["ink"], res=4)
    for i, (t, w, h, m) in enumerate(((.12, .42, .56, "white"), (.27, .5, .66, "navy"), (.42, .3, .5, "pink"), (.56, .52, .62, "cream"), (.72, .4, .7, "jade"), (.86, .34, .46, "gold"))):
        a = math.degrees(math.atan2(3.6, 1.2)); X, Y, Z = 13.7 + 1.2 * t, -(7.35 - 3.6 * t), 3.42 - .28 * math.sin(math.pi * t)
        with at(X, Y, Z, rz=a + R(-4, 4)): box("wash", (w, .014, h), M[m], (0, 0, -h / 2 - .01), (R(-5, 5), 0, 0), bevel=0, wobble=.035, cuts=4); [box("pin", (.018, .03, .07), M["pale"], (s * w * .38, 0, 0), bevel=0) for s in (-1, 1)]
    # corner lamp, signs, a stool with a radish on it for whoever comes by, milk box, pots along the wall
    utility_pole(11.25, 10.0, lamp=1, name=None, h=6.6, tr=False)
    sign_post(17.55, 6.75, 0, (("夜中町駅", 1),), rz=-90); lantern(.13, .3, paperlit, M["ink"], (17.4, -6.72, 1.62), "駅", M["ink"], .1); tube("lh", [(17.55, -6.75, 1.95), (17.4, -6.72, 2.04)], .014, M["iron"], res=4); tube("lh", [(17.55, -6.75, 1.25), (17.55, -6.75, 2.0)], .03, M["dark"], res=6); light("sl", "POINT", (17.05, -6.75, 1.7), 12, "ffa850", .1); light("sl", "POINT", (17.4, -7.2, 1.7), 7, "ffa850", .1)
    with at(12.85, -7.35, 0, rz=80):
        for s in (-1, 1): box("bs", (.06, .3, .4), M["dark"], (s * .36, 0, .2), bevel=.01)
        box("bt", (.9, .34, .045), M["pale"], (0, 0, .42), bevel=.012, wobble=.004, cuts=1); box("bc", (.3, .012, .22), M["cream"], (0, -.18, .3), (6, 0, 0), bevel=.004); text("bct", "百円", YUSEI, .1, M["verm"], (0, -.195, .3), (84, 0, 0), depth=.002)
        for k in range(3): lathe("rad", [(0, -.13), (.03, -.1), (.042, .02), (.03, .1), (0, .12)], M["white"], (-.28 + k * .13, 0, .49), (90, 0, R(-10, 10)), seg=12); leaves((-.28 + k * .13, .16, .52), (.06, .08, .05), 9, .13, M["leaf2"])
        lathe("tin", [(.05, 0), (.052, .09), (.045, .095), (.044, .01), (0, .01)], M["copper"], (.3, 0, .443), seg=14)
    for a in ((12.85, 6.3, .16, "rust", 60, .08, "spear"), (12.75, 9.6, .2, "teal", 80, .09, "bush"), (12.8, 9.15, .15, "rust", 60, .08, "spear"), (11.3, 4.85, .19, "navy", 80, .09, "bush"), (15.7, 6.5, .17, "copper", 70, .09, "bush"), (13.75, 6.6, .13, "teal", 60, .07, "spear"), (16.2, 9.75, .2, "rust", 80, .09, "bush")): x, z, r, c, n, l, k = a; pot(x, -z, .0, r, c, n, l, k)
    # the tunnel mouth: dressed stone, a keystone, soot, and the rails going in
    tz, ty, tr, X = 12.6, 1.35, 1.52, 18.2
    with GR.quiet(5):        # inside: two metres of cut stone, then the dark. It turns south under the bank, so nobody sees an end
        had = set(bpy.data.objects); TM = dict(stone=M["stone"], dark=M["sdark"], ink=M["ink"], gravel=M["gravel"], tie=M["dark"], rust=M["rust"], iron=M["iron"])
        DEEP = 10.6; line_ = GR.bore(X, -tz, 1, -.65, TM, bend=-1, radius=5., deep=DEEP); GR.head_plate(X - .36, -tz, 1, 2.75, 2.45, -.9, 3.95, M["sdark"])
        INSIDE = [o for o in bpy.data.objects if o not in had]; far_in = GR.covered(line_, DEEP, lambda x, y: hs(x, -y))
        print("INFO tunnel under the earth for", round(far_in, 1), "of", DEEP, "m", flush=True); assert far_in >= DEEP, "the tunnel comes out of the bank"
    for i in range(15):      # ring of cut stones, then the head wall round it
        a = math.pi * (i + .5) / 15; z, y = tz - (tr + .17) * math.cos(a), ty + (tr + .17) * math.sin(a); box("vs", (.5 if i != 7 else .62, .34, .36), M["stone" if i % 2 else "path"], (X - .02, -z, y), (-(90 - math.degrees(a)), 0, 0) if False else (math.degrees(a) - 90, 0, 0), bevel=.03, wobble=.01, cuts=1)
    for s in (-1, 1):
        for j in range(7): box("vj", (.5, .34, .3), M["stone" if (j + s) % 2 else "path"], (X - .02, -(tz + s * (tr + .17)), -.62 + j * .3), bevel=.03, wobble=.01, cuts=1)
    y = -.8; row = 0
    while y < 3.95:
        z = 10.25 - (row % 2) * .3
        while z < 15.3:
            w = R(.5, .75); c0 = z + w / 2; dz = abs(c0 - tz); inn = (dz < tr + .5 and y + .1 < ty) or math.hypot(dz, max(0, y + .15 - ty)) < tr + .46
            if not inn and c0 < 15.3: box("hw", (.4, w - .02, .3), M["sdark" if R(0, 1) < .55 else "stone"], (X - .16, -c0, y + .15), (R(-1, 1), 0, R(-1, 1)), bevel=.035, wobble=.015, cuts=1)
            z += w
        y += .31; row += 1
    for zz in (10.35, 15.15):
        for j in range(8): box("qn", (.62, .5 - .06 * (j % 2), .58), M["path" if j % 2 else "stone"], (X - .1, -zz, -.52 + j * .59), bevel=.04, wobble=.012, cuts=1)
    box("cope", (.66, 5.3, .2), M["stone"], (X - .14, -12.75, 4.02), bevel=.04, wobble=.015, cuts=5); box("plq", (.06, .9, .34), M["path"], (X + .06, -tz, 3.55), bevel=.02); 
    with at(X + .1, -tz, 3.55, rz=90): text("plqt", "月見隧道", YUJI, .2, M["ink"], (0, 0, 0), depth=0)
    for _ in range(12): z = R(10.6, 14.9); dabs("ivy", (X + .06, -z, R(2.9, 3.9)), (.07, .22, .3), 26, .06, M["leaf1" if R(0, 1) < .6 else "leaf2"])
    # ---- the bank: four small fields held by stones, cabbages, leeks, a scarecrow in somebody's old coat, the things left for tomorrow
    random.seed(14); foot_ = []
    at_ = lambda x, m: next((10.4 + j * .02 for j in range(200) if mound(x, 10.4 + j * .02) > m), None)
    for lev in range(3):       # each step is held by a dry wall: three courses, packed stone against stone, the big ones below, set deep in the earth
        for c, (t_, r0) in enumerate(((.72, .25), (.81, .21), (.89, .175))):
            line = [(x, at_(x, (lev + t_) * LEV)) for x in [10.9 + i * .02 for i in range(180)]]; line = [p for p in line if p[1] and p[1] < 13.75]
            run = R(0, .2); r = r0
            for (ax, az), (qx, qz) in zip(line, line[1:]):
                run += math.hypot(qx - ax, qz - az)
                if run < r * 1.58: continue
                run = 0; r = r0 * R(.8, 1.22)
                green.boulder((ax, -(az + r * .22), steps(ax, az) - r * .55 + R(-.02, .02)), r, M["old" if R(0, 1) < .6 else "old2"], (1.12, .9, .95), .34, 2, lambda a, b: hs(a, -b) - .02, 6)
                if c == 0 and R(0, 1) < .5: foot_.append((ax + R(-.1, .1), az - r * 1.0, hs(ax, az - r) - .01))
                if c == 2 and R(0, 1) < .3: dabs("cushion", (ax, -(az + r * .3), steps(ax, az) + r * .75), (r * 1.1, r * .8, .04), 40, .03, M["moss"])
    for lev in range(3):       # where a wall ends it runs into scrub
        z = at_(13.45, (lev + .8) * LEV)
        if z: bush(13.42 - .1 * lev, z - .02, hs(13.45, z) - .32, .42)
    grass_clumps(foot_, .17, 5)
    T = green.Crown("bush", -.35); L_ = []; H = []
    for _ in range(700):
        x, z = R(11.1, 14.0), R(10.7, 13.6); f = (mound(x, z) / LEV) % 1; lev = int(mound(x, z) / LEV)
        if not terrace(x, z) or not .16 < f < .55 or any(math.hypot(x - a, z - b) < c for a, b, c in H) : continue
        if lev % 2 == 0: H.append((x, z, .33)); r = R(.1, .15); T.clump((x, -z, hs(x, z) + r * .55), r, .8, .15, 3, .9, 0, under=False, slim=.95, heart=.72)
        else: H.append((x, z, .19)); L_.append((x, -z, hs(x, z), R(.3, .46), 6, .025, .014))
    T.build("cabbage"); blades("leek", L_, M["leaf2"], .42)
    sx, sz = 13.0, 12.55; sy = hs(sx, sz)
    with at(sx, -sz, sy, rz=-62, ry=3):
        tube("sc", [(0, 0, -.2), (0, 0, 1.35)], .028, M["bamboo"]); tube("sc", [(-.62, 0, 1.02), (0, -.01, 1.08), (.62, 0, 1.0)], .024, M["bamboo"])
        lathe("coat", [(.27, .34), (.235, .6), (.19, .9), (.15, 1.08), (.07, 1.14)], M["navy"], seg=14, wobble=.03, cap=False); lathe("coatin", [(.0, .5), (.24, .36)], M["ink"], seg=14, cap=False); box("sash", (.42, .4, .07), M["ochre"], (0, 0, .74), bevel=.03, wobble=.02, cuts=2)
        for s in (-1, 1): box("sleeve", (.42, .1, .22), M["navy"], (s * .34, 0, .96), (0, s * 5, 0), bevel=.03, wobble=.035, cuts=2); blades("straw", [(s * .56, 0, .93, -.16, 8, .03, .008)], M["ochre"], .4)
        lathe("head", [(0, 1.1), (.075, 1.13), (.105, 1.22), (.09, 1.32), (0, 1.36)], M["cream"], seg=16, wobble=.006); lathe("hat", [(.31, 1.26), (.17, 1.37), (.07, 1.45), (0, 1.47)], M["ochre"], (0, 0, 0), (5, -6, 0), seg=20, wobble=.012); lathe("hatin", [(0, 1.36), (.3, 1.255)], M["dark"], (0, 0, 0), (5, -6, 0), seg=20, cap=False)
        for s in (-1, 1): tube("se", [(s * .055, -.093, 1.235), (s * .035, -.1, 1.225), (s * .018, -.1, 1.235)], .006, M["ink"], res=4)
        tube("sm", [(-.022, -.101, 1.18), (0, -.102, 1.172), (.024, -.101, 1.184)], .005, M["ink"], res=4); box("scarf", (.2, .2, .06), M["red"], (0, 0, 1.12), bevel=.025, wobble=.015); box("scarf", (.07, .02, .24), M["red"], (.06, -.12, 1.0), (6, 8, 0), bevel=.006, wobble=.015, cuts=1)
    bx, bz = 11.75, 11.2; by = hs(bx, bz); lathe("pail", [(.1, 0), (.135, .2), (.145, .21), (.125, .205), (.095, .02), (0, .02)], M["blue"], (bx, -bz, by), (4, -5, 0), seg=16); tube("ph", [(bx - .135, -bz, by + .19), (bx - .02, -bz - .1, by + .26), (bx + .13, -bz, by + .19)], .006, M["iron"], res=4)
    for x, z, r, f in ((11.75, 13.3, .55, None), (12.35, 12.75, .42, "white"), (13.5, 11.15, .5, None), (14.35, 11.35, .62, None), (13.75, 12.0, .4, None), (15.3, 11.5, .5, "white"), (12.2, 14.1, .6, None), (13.9, 13.6, .5, None), (16.4, 11.6, .55, None)): bush(x, z, hs(x, z) - .05, r, flowers=f)      # scrub on the upper face and over its edge, so the bank never ends in a ruled line
    for x, z, r, f in ((11.25, 14.0, .4, None), (11.7, 15.0, .5, "white"), (12.4, 16.2, .45, None), (11.45, 17.1, .42, "white")): bush(x, z, hs(x, z) - .05, r, flowers=f)
    for x, z in ((11.1, 14.5), (11.75, 13.9), (11.45, 15.35), (12.05, 14.75), (11.6, 16.3), (11.1, 16.6)): green.fern((x, -z, hs(x, z)), R(.34, .5), 9, R(-.3, .4))
    for x, z, r in ((11.0, 13.7, .26), (11.35, 14.55, .18), (11.75, 15.75, .3), (11.05, 16.15, .16), (12.0, 13.55, .2)): green.boulder((x, -z, hs(x, z)), r, M["old"], (1.15, .85, .7), .42, 2, lambda a, b: hs(a, -b), 6)
    grass_clumps([(x, z, hs(x, z)) for x, z in ((R(10.9, 13.0), R(13.3, 18.0)) for _ in range(85))], .26, 5)
    up_ = []
    for _ in range(520):
        x, z = R(10.95, 17), R(10.6, 15); m = mound(x, z)
        if m > .3 and not (terrace(x, z) and .16 < (m / LEV) % 1 < .6) and n2(x, z, 1.1, 31) > -.05: up_.append((x, z, hs(x, z)))
    grass_clumps(up_, .3, 6)
    tube("hoe", [(bx + .3, -bz + .02, by - .02), (bx + .42, -bz - .34, by + 1.0)], .016, M["pale"], res=4)
    # ---- the walls: what the people behind them hang out, grow and leave there
    random.seed(15)
    with on_wall(13.05, 8.55, 0, -90):         # west side of the persimmon garden: fruit drying under the tiles
        for x in (-1.3, 0, 1.3): tube("br", [(x, .02, 1.84), (x, -.2, 1.8)], .018, M["dark"], res=4)
        tube("dry", [(-1.42, -.19, 1.815), (0, -.19, 1.8), (1.42, -.19, 1.82)], .02, M["bamboo"])
        for i in range(12):
            x = -1.28 + i * .232 + R(-.03, .03); n = (5, 4, 5, 3, 5, 4, 0, 2, 5, 5, 4, 5)[i]
            if n: tube("ds", [(x, -.19, 1.8), (x, -.19, 1.72 - n * .135)], .005, M["cream"], res=4)
            for k in range(n): 
                with at(x + R(-.008, .008), -.19, 1.66 - k * .135, rz=R(0, 360), ry=R(-10, 10)):       # peeled, plump, wrinkled a little toward the tip, the four-leaved cap left on
                    q = R(.9, 1.12); lathe("kaki", [(0, -.056 * q), (.02 * q, -.051 * q), (.04 * q, -.03 * q), (.049 * q, -.002), (.045 * q, .022), (.028 * q, .035), (0, .034)], M["fruit"], seg=11, wobble=.003)
                    for a in range(4): b = a * 1.571; mesh("cap", [(0, 0, .046), (math.cos(b - .45) * .024, math.sin(b - .45) * .024, .042), (math.cos(b) * .04, math.sin(b) * .04, .03), (math.cos(b + .45) * .024, math.sin(b + .45) * .024, .042)], [(0, 1, 2, 3)], M["leaf2"])
        with at(-.95, -.1, .74, ry=7):        # take some
            box("mend", (.6, .012, .42), M["cream"], bevel=.004, wobble=.002, cuts=3); text("kk", "柿", ROCK, .2, M["red"], (-.15, -.0125, .0), depth=.002); text("kg", "ご自\n由に", ROCK, .1, M["ink"], (.13, -.0125, .0), depth=.002)
        lantern(.12, .28, paperlit, M["ink"], (.11, -.24, 1.36), None, None, .13)      # the lamp one walks towards from the road
    for dx, dz in ((-.24, .02), (-.06, .22), (-.06, -.22)): light("kl", "POINT", (12.81 + dx, -8.55 + dz, 1.5), 8, "ffa850", .08)
    with on_wall(13.05, 9.75, 0, -90): green.vine([(.1, 1.9, .34), (-.22, 1.5, .26), (.22, 1.1, .24), (.02, .66, .2), (.25, .4, .16), (-.4, 1.98, .2)], .11, hue=.4)
    with on_wall(10.95, 5.4, 0, -90):          # the side one sees from the road all night: the notice board of the street, a mended patch, rain under the tiles
        box("nb", (1.12, .06, .74), M["dark"], (.14, -.13, 1.02), bevel=.014, wobble=.004, cuts=1); box("nb", (1.02, .02, .64), M["pale"], (.14, -.165, 1.02), bevel=.004)
        for s in (-1, 1): box("nl", (.06, .07, 1.32), M["dark"], (.14 + s * .54, -.13, .68), bevel=.012, wobble=.004)
        with at(.14, -.13, 1.42): tiles(1.36, .26, .12, M["blue"], M["dark"], pitch=.17, course=.13)
        for x, z, w, h, m, a, t, tm, v in ((-.18, 1.0, .3, .5, "cream", -2, ["秋", "祭", "り"], "red", .13), (.17, 1.07, .27, .4, "ochre", 3, ["落", "し", "物"], "ink", .1), (.48, .98, .25, .46, "white", -3, ["猫", "帰", "る"], "ink", .11)):
            box("np", (w, .005, h), M[m], (x, -.196, z), (0, a, 0), bevel=0, wobble=.0015, cuts=1).name = "npaper"; text("nt", t, YUSEI, v, M[tm], (x, -.2035, z - .01), (90, a, 0), vertical=True, depth=.002)
            box("pin", (.022, .014, .022), M["red"], (x, -.204, z + h * .43), bevel=.004)
        vs = [(-.86, 1.72, .32), (-.62, 1.84, .22), (-.88, 1.32, .24), (-.8, .94, .17), (-.9, .55, .14), (.86, 1.8, .2), (.9, 1.46, .13)]
        dice_only(lambda: green.vine(vs, .1, hue=.45))
        with GR.quiet(62): green.vine(vs, .055, hue=.45)          # half the leaf: it is read from arm's length
    with on_wall(10.38, 6.465, 0, 0):           # the first wall one sees from the road: a notice board, a child's chalk, creeper coming over the top
        box("nb", (.72, .05, .5), M["dark"], (.1, -.12, 1.12), bevel=.012); box("nb", (.64, .02, .42), M["pale"], (.1, -.15, 1.12), bevel=.004)
        with at(.1, -.12, 1.4): tiles(.9, .22, .1, M["blue"], M["dark"], pitch=.12, course=.12)
        for x, z, w, h, m, a in ((-.09, 1.15, .2, .28, "white", -3), (.14, 1.2, .18, .15, "ochre", 4), (.3, 1.08, .16, .24, "cream", 2)): box("np", (w, .004, h), M[m], (x, -.163, z), (0, a, 0), bevel=0, wobble=.004); box("pin", (.018, .012, .018), M["red"], (x, -.168, z + h * .42), bevel=.004)
        tube("pm", [(-.13, -.168, 1.16), (-.09, -.168, 1.2), (-.05, -.168, 1.16)], .008, M["ink"], res=4); [box("pl", (.11, .004, .008), M["ink"], (.3, -.167, 1.12 - k * .035), bevel=0) for k in range(3)]
        def chalk(pts, m="white"): tube("ck", [(x, -.099, z) for x, z in pts], .0065, M[m], res=4, resample=3)
        chalk([(-.52, .5), (-.6, .52), (-.6, .68), (-.57, .78), (-.52, .7), (-.46, .7), (-.41, .78), (-.38, .68), (-.38, .52), (-.46, .5), (-.52, .5)]); chalk([(-.55, .62), (-.52, .64), (-.5, .62)]); chalk([(-.46, .62), (-.44, .64), (-.42, .62)]); chalk([(-.38, .5), (-.24, .48), (-.2, .6), (-.26, .66)]); chalk([(-.14 + .09 * math.cos(a), .84 + .09 * math.sin(a)) for a in [k * .785 for k in range(9)]], "gold")
        for k in range(6): a = k * 1.047; chalk([(-.14 + .12 * math.cos(a), .84 + .12 * math.sin(a)), (-.14 + .17 * math.cos(a), .84 + .17 * math.sin(a))], "gold")
        green.vine([(.6, 1.82, .3), (.62, 1.45, .2), (.3, 1.95, .2), (.6, 1.12, .13)], .1, hue=.5)
    with on_wall(11.05, 5.4, 0, 90): green.vine([(-.7, 1.78, .3), (-.3, 1.9, .24), (-.75, 1.36, .2), (.1, 1.84, .15)], .1, hue=.5); dice_only(lambda: box("mend", (.5, .012, .4), M["ochre"], (.4, -.096, .8), (0, -5, 0), bevel=.004, wobble=.045, cuts=3))
    with on_wall(11.05, 5.4, 0, 90), GR.quiet(66):          # what one sees coming back from the station: four papers of the street, each brushed by somebody else
        for x, z, w, h, m, a, t, tm, v in ((-.36, 1.02, .3, .5, "cream", 2, ["夜", "祭", "り"], "red", .13), (.02, 1.12, .24, .36, "white", -3, ["月", "見"], "ink", .125), (.36, 1.0, .28, .48, "ochre", 2, ["火", "の", "用", "心"], "ink", .098), (.04, .72, .26, .2, "cream", 4, None, "ink", 0)):
            box("np", (w, .03, h), M[m], (x, -.012, z), (0, a, 0), bevel=0, wobble=.0015, cuts=1).name = "npaper"; box("pin", (.022, .014, .022), M["red"], (x, -.031, z + h * .43), bevel=.004)
            if t: text("nt", t, YUSEI, v, M[tm], (x, -.0285, z - .01), (90, a, 0), vertical=True, depth=.002)
            else: [box("pl", (.18 - .05 * (k == 3), .004, .009), M["ink"], (x - .02 * (k == 3), -.0275, z + .045 - k * .036), (0, a, 0), bevel=0) for k in range(4)]
    with on_wall(15.95, 8.55, 0, 90):          # towards the stop: morning glories on canes, an old enamel sign, the broom somebody sweeps the platform with
        for i in range(7): x = -1.25 + i * .2; tube("cn", [(x, -.05, 0), (x + R(-.03, .03), -.07, 1.9)], .011, M["bamboo"], res=4)
        for z in (.5, 1.0, 1.5): tube("cn", [(-1.36, -.075, z), (.06, -.075, z + R(-.03, .03))], .01, M["bamboo"], res=4)
        green.vine([(-1.05, .35, .24), (-.7, .55, .3), (-1.1, .85, .28), (-.55, 1.05, .28), (-.15, .4, .22), (-.9, 1.4, .27), (-.35, 1.55, .2), (-.75, 1.85, .22), (-.1, .95, .14)], .1, hue=-.2, flowers=M["slate"])
        box("tub", (1.5, .24, .22), M["dark"], (-.62, -.2, .1), bevel=.015, wobble=.008, cuts=2); box("tubs", (1.42, .17, .02), M["dirt"], (-.62, -.2, .215), bevel=0)
        with at(.78, -.03, 1.28, ry=-2): box("en", (.44, .02, .66), M["blue"], bevel=.02); box("en", (.38, .008, .6), M["cream"], (0, -.02, 0), bevel=.01); text("ent", ["ラ", "ム", "ネ"], ROCK, .17, M["blue"], (0, -.028, 0), vertical=True, depth=.002); box("rs", (.05, .004, .09), M["rust"], (.17, -.027, -.25), bevel=0)
        tube("broom", [(1.24, -.22, .32), (1.2, -.12, 1.42)], .014, M["bamboo"], res=4); blades("bristle", [(1.245 + R(-.03, .03), -.225, .36, -.34, 26, .025, .009)], M["ochre"], .3)
    # wood on the bank, scrub along the lane
    random.seed(8); done = []
    for _ in range(700):
        x, z = R(11.2, 17.9), R(11.6, 21.4)
        if terrace(x, z) or x < 14.6 and z < 14 or any(math.hypot(x - a, z - b) < 1.9 for a, b in done): continue
        done.append((x, z)); wood_tree(x, z, min(hs(x, z), hs(x, z - .42), hs(x - .3, z), hs(x, z + .3) if z > 19 else 9) - .04, R(1.05, 1.5), R(1.2, 2.0))      # on a slope the foot goes in on the low side
    for x, z, r in ((14.6, 2.7, 1.3), (12.3, 2.2, 1.2), (17.4, 2.2, 1.2), (12.8, -1.0, 1.5), (16.2, -1.6, 1.6), (15.0, -4.0, 1.4), (11.6, -3.8, 1.3)): wood_tree(x, z, hs(x, z), r, 1.9)
    for x, z, r, f in ((11.9, 10.9, .5, None), (13.6, 10.8, .55, "white"), (15.3, 10.9, .5, None), (17.0, 10.85, .55, "pink"), (13.0, 3.6, .55, None), (15.8, 3.65, .5, "white"), (17.6, 3.7, .5, None), (11.8, 3.6, .5, None), (18.0, 7.6, .32, None)): bush(x, z, hs(x, z) - .05, r, 80, flowers=f)
    spots = []
    while len(spots) < 260:
        x, z = R(10.8, 18.3), R(4.4, 10.1); d = near(LANE_S, x, z)
        if (.95 < d < 1.2 or (d < .15 and x > 12.6)) and not (12.9 < x < 16.1 and 6.7 < z < 10.2): spots.append((x, z, hs(x, z)))
    with GR.quiet(23):       # where the lane hands over to the fields: stones let into the path, old boulders and scrub on the brink
        def sills():       # now under the stop's paved way: only their dice are thrown
            for x, z in ((17.86, 7.98), (18.25, 8.12)):
                while z < 9.9:
                    w = R(.36, .6); box("sill", (.4, w - .006, .16), M["old" if R(0, 1) < .6 else "old2"], (x + R(-.015, .015), -(z + w / 2), -.086), (0, 0, R(-2, 2)), bevel=.008, wobble=.005, cuts=1); z += w
        dice_only(sills)
        brink = [z for z in [4.7 + i * .43 for i in range(8)] + [10.02]]
        for z in brink: x = 18.05 + R(-.14, .16); green.boulder((x, -z, hs(x, z) - .07), R(.2, .35), M["old" if R(0, 1) < .5 else "old2"], (1, .85, .7), .34, 2, lambda a, b: hs(a, -b) - .12, 6)
        for z in (4.95, 6.05, 7.1, 7.75): x = 18.2 + R(-.1, .25); green.fern((x, -z, hs(x, z) - .09), R(.3, .42), 8, R(-.4, .3))
        grass_clumps([(x, z, hs(x, z)) for x, z in ((R(17.7, 18.7), R(4.4, 8.0)) for _ in range(46))], .16, 6)
        for x, z, r, f in ((18.15, 3.3, .5, None), (18.35, 2.1, .42, "white"), (18.1, .7, .55, None), (18.3, -.9, .5, None), (18.05, -2.5, .55, None), (18.2, -4.2, .5, "white"), (18.35, 15.9, .5, None), (18.75, 17.0, .55, "white"), (19.6, 18.0, .5, None), (18.6, 18.9, .6, None), (18.5, 20.6, .55, None)): bush(x, z, hs(x, z) - .08, r, 80, flowers=f)
    grass_clumps(spots, .13, 7); grass_clumps([(R(13.4, 15.6), R(7.2, 9.9), 0) for _ in range(60)], .2)
    with GR.quiet(95):       # the stone bank beside the plain house: rock, ledges with fern, and roots that hold it, like the wall next to it
        hb_ = lambda x, z: GR.lane_sheet(x, z); n_ = 0
        for _ in range(900):
            x, z = R(11.0, 13.4), R(14.3, 17.6) if n_ % 3 else R(17.6, 20.6)
            y = hb_(x, z)
            if y < .15 or y > 4.6: continue
            n_ += 1
            if n_ > 78: break
            green.boulder((x, -z, GR.lowest(hb_, x, z, .25) - .02), R(.2, .5) * (1.15 - y * .08), M["old" if R(0, 1) < .55 else "old2"], (1, .9, .66), .3, 2, TREE_GROUND[0], 6)
            if R(0, 1) < .5: green.fern((x - .12, -z, GR.lowest(hb_, x - .12, z, .15) - .02), R(.25, .42), 6)
        for k in range(6):
            z = 14.9 + k * .95 + R(-.2, .2); pts = [(x, -(z + R(-.16, .16)), hb_(x, z) + .03) for x in (13.3, 12.7, 12.2, 11.8, 11.35)]; green.root(pts, [.11, .1, .08, .06, .02], green.G["bark"], TREE_GROUND[0])

# ================================================= steps to the hill
# its ground is in ground.py, together with that of the hill: one sheet without seams, fine by the stairs and at the join
on_way = GR.on_way
hh = GR.stairs
with group("steps_hill"):
    TREE_GROUND[0] = lambda x, y: hh(x, -y)
    south = lambda x: 2.0 if x < -9 else 2.8 if x < 5.6 else -4.4        # in the east it goes on under the lane to the stop
    all_ = GR.quilt("gh", GR.lines((-22.2, -19.7, .5), (-19.7, -14, .5), (-14, -9.6, .4), (-9.6, -4.6, .28), (-4.6, -4.0, .3), (-4.0, 5.6, .6), (5.6, 16.6, .61)), GR.lines((-2.8, -2.0, .4), (-2.0, 4.4, .32), (4.4, 5.2, .27), (5.2, 9.8, .3), (9.8, 16.4, .33), (16.4, 19.0, .29)), lambda x, y: GR.steps_sheet(x, -y), GROUND, lambda x, y, h: -y < south(x) and (x > -19.7 or -y < -13.8 and max(h) > -2.2))
    green.terrain(all_, GROUND, lambda x, y, z: GR.stairs_w(x, -y)); by_, off_ = green.carve(all_, lambda x, y: -9.6 < x < -4.6); green.dense(by_, 1.3); green.dense(off_, .5)
    def flight(x, za, zb, ya, yb, n, w=1.4):
        for i in range(n):
            t = (i + 1) / n; z = za + (zb - za) * (i + .5) / n; y = ya + (yb - ya) * t - (yb - ya) / n * .35; d = abs(zb - za) / n; u = -w / 2 - .12
            while u < w / 2 + .06:
                s = min(R(.42, .8), w / 2 + .12 - u)
                if s > .15: box("sp", (s - .015, d + .09, .24), M["stone" if R(0, 1) < .6 else "path" if R(0, 1) < .6 else "sdark"], (x + u + s / 2, -z + .02, y - .11 + R(-.006, .006)), (R(-1, 1), R(-1, 1), R(-1.2, 1.2)), bevel=.032, wobble=.014, cuts=1)
                u += s
    flight(F1X, A0, A1, 0, YL, 25); flight(F2X, B0, B1, YL, 9.0, 25, 1.6)
    for i in range(9):       # landing
        for j in range(4):
            if R(0, 1) < .94: flag(-8.75 + i * .46, -8.25 - j * .44, YL + .02, .43, .41, 0)
    # retaining walls either side of the lower flight, a kerb of round stones by the upper one
    stone_wall(-6.72, 1.1, -6.72, -8.1, lambda t: .38, lambda t: stair_y(-5.7, 1.1 - 9.2 * t) - .12, .32, (.34, .6))
    # the wall on the shop side of the upper end: its top follows the steps and drops a little at its end, two stones thick, its foot in the ground
    had = set(bpy.data.objects); stone_wall(-4.76, .5, -4.76, -8.4, lambda t: 4.5 * t + .3 + .1, lambda t: 0 if t < .74 else (t - .74) * 13, .3, (.34, .6))
    for o in set(bpy.data.objects) - had: bpy.data.objects.remove(o)      # the old one (its height stood on top of its raised foot), thrown so the dice fall as before
    foot_w = lambda t: 0 if t < .74 else (t - .74) * 13
    with GR.quiet(19):
        for x, low in ((-4.65, 0), (-4.41, .14)): stone_wall(x, .5, x, -8.4, lambda t, low=low: max(.3, 4.5 * t + .42 - low - .5 * smooth(.86, 1, t) - foot_w(t)), foot_w, .24, (.34, .6))
    for i in range(34):
        z = B0 - i * .33
        for s in (-1, 1): green.boulder((F2X + s * R(.95, 1.08), -z, stair_y(F2X, z) - .04), R(.15, .25), M["old2" if R(0, 1) < .6 else "old"], (1, .9, .75), .22, 2, None, 6)
    # a run of little gates, each a bit different, lanterns in every other one; a fox on either side of the foot
    for i, z in enumerate((.35, -1.25, -2.85, -4.45, -6.05, -7.6)): torii(F1X, z, stair_y(F1X, z), 1.52 + R(-.04, .04), 2.42 - i * .02, lamp=i % 2 == 1, name="宮" if i == 0 else None)
    for x, rz in ((-6.76, 12), (-4.72, -10)): plinth(x, 1.38, .0, .3, .55); fox(x, 1.38, .66, rz, .95)
    # landing: a pair of foxes with a lamp between them, a bench that looks out to sea
    plinth(-5.35, -9.95, YL, .3, .32); fox(-5.35, -9.95, YL + .43, -8, .8, "red"); plinth(-6.3, -9.98, YL, .3, .32); fox(-6.3, -9.98, YL + .43, 10, .72, "red")
    with at(-5.83, 10.05, YL):       # stone lamp in the middle
        lathe("l0", [(.2, -.05), (.2, .08), (0, .08)], M["sdark"], seg=6, smooth=False); lathe("l1", [(.09, .06), (.07, .45), (.17, .52), (.17, .58), (0, .58)], M["stone"], seg=12); box("lg", (.17, .17, .18), warm, (0, 0, .68), bevel=.01, wobble=0)
        for a in (-1, 1):
            for b in (-1, 1): box("lp", (.045, .045, .2), M["stone"], (a * .1, b * .1, .68), bevel=.006)
        lathe("l3", [(.28, .78), (.16, .86), (.05, .94), (.07, .98), (0, 1.03)], M["stone"], seg=6, smooth=False)
    for dx, dy in ((0, -.22), (.2, 0), (-.2, 0)): light("ll", "POINT", (-5.83 + dx, 10.05 + dy, YL + .68), 7, "ffa850", .05)
    with at(-9.15, 9.0, YL, rz=90):
        box("be", (1.2, .36, .1), M["path"], (0, 0, .42), bevel=.03, wobble=.012, cuts=2); [box("bf", (.2, .3, .4), M["sdark"], (s * .4, 0, .18), bevel=.03, wobble=.01) for s in (-1, 1)]
    for x, z in ((-9.15, -12.4), (-6.85, -14.6), (-9.15, -17.0)): foot_lamp(x, z, hh(x, z) + .02)
    # seen from the round window behind the shop: a wayside shrine with a candle, on the slope
    sy = hh(.7, -10.6)
    with at(.7, 10.6, sy):
        box("s0", (.9, .8, 1.0), M["stone"], (0, 0, -.3), bevel=.04, wobble=.02, cuts=1); box("s1", (.56, .46, .6), M["wood"], (0, .06, .5), bevel=.015); box("s2", (.4, .03, .44), M["ink"], (0, -.18, .5), bevel=0); box("s3", (.09, .02, .2), warm, (0, -.2, .42), bevel=0, wobble=0)
        with GR.quiet(4): box("s4", (.52, .42, .22), M["wood"], (0, .04, .88), bevel=0)       # carries the roof
        with at(0, .04, .82): gable(.7, .6, .34, M["copper"], M["sdark"], M["wood"], over=.16, up=.06, pitch=.12, course=.12)
    light("sh", "POINT", (.7, 10.15, sy + .5), 9, "ffb052", .06); fox(.1, -10.2, sy + .0, 10, .7); fox(1.3, -10.25, sy - .02, -14, .66)
    # trees: cedars and broad crowns, thin where the sea shows
    for a in (((-9.9, -4.2), 4.0, .32, [(0, -.3, .4, 1.4), (-.9, .4, .3, 1.2), (.9, .2, .5, 1.1)], (.2, 0)), ((-2.7, -8.6), 3.6, .26, [(-.3, 0, .4, 1.25), (.8, .2, .3, 1.1)], (-.3, .1)), ((-10.6, -13.6), 3.8, .3, [(.2, 0, .4, 1.35), (-.6, .4, .5, 1.1)], (.1, 0)), ((-5.6, -13.2), 4.0, .3, [(-.7, 0, .3, 1.3), (.7, .2, .4, 1.2)], (-.3, 0))):
        (x, z), h, r, cr, lean = a; big_tree(x, z, GR.lowest(hh, x, z, .3) + .04, h, r, cr, lean, size=.16)
    random.seed(31); done = [(-9.9, -4.2), (-3.4, -8.6), (-10.6, -13.6), (-5.6, -13.2)]
    for _ in range(1500):
        x, z = R(-18.8, 15.6), R(-18.2, 1.2)
        if on_way(x, z) < 2.0 or land(x, z) < .25 or any(math.hypot(x - a, z - b) < 2.3 for a, b in done): continue
        if -20 < x < -9.5 and -13 < z < -5.5: continue                    # the view from the landing
        if -4.6 < x < 5.6 and z > -7.2 or abs(x - .6) < 2.6 and -15 < z < -6: continue
        done.append((x, z))       # on the steep sea side by the join they keep to the old, lower slope, or they would stand before the river's mouth
        foot_y = min(GR.lowest(hh, x, z), GR.lowest(land, x, z) if x < -12 and z < -13 else 99); had = set(bpy.data.objects)
        wood_tree(x, z, foot_y, R(1.15, 1.7), R(1.7, 2.6))
        if GR.lowest(hh, x, z) - foot_y > 2.5:      # so far under the brow that only its points stick out of the bank
            print("INFO tree sunk under the hill, left out at", round(x, 1), round(z, 1), flush=True)
            for o in set(bpy.data.objects) - had: bpy.data.objects.remove(o)
    for x, z, r, f in ((-7.5, .4, .5, "white"), (-8.4, -1.5, .5, None), (-7.6, -3.2, .5, None), (-7.7, -5.4, .5, "pink"), (-7.8, -7.2, .42, None), (-9.7, -10.6, .42, None), (-9.6, -7.9, .4, "white"), (-6.4, -11.2, .5, None), (-9.7, -14.8, .45, None), (-6.5, -16.3, .5, "pink"), (-9.8, -18, .5, None), (-4.4, -10.1, .45, None), (-1.2, -8.2, .5, "white"), (2.6, -8.3, .5, None), (-10.6, .5, .55, None), (-12.4, .4, .6, "white"), (-14.4, .4, .6, None)): bush(x, z, hh(x, z) - .05, r, 80, flowers=f)
    with GR.quiet(43):       # where the hill takes over: old stones and scrub on the brow, left and right of the stairs
        for x, r in ((-11.4, .42), (-10.75, .22), (-12.6, .5), (-13.5, .3), (-14.6, .55), (-4.2, .36), (-3.5, .2), (-1.6, .3), (2.2, .42), (6.4, .34), (10.6, .4)): z = GR.JOIN_H + R(-.25, .3); green.boulder((x, -z, hh(x, z) - .04), r, M["old" if R(0, 1) < .5 else "old2"], (1, .85, .7), .34, 2, TREE_GROUND[0], 6)
        for x, r, f in ((-10.1, .42, None), (-12.0, .45, "white"), (-5.0, .4, None), (-2.6, .5, None), (.4, .45, "white"), (4.2, .5, None), (8.4, .5, None), (12.8, .55, None)): z = GR.JOIN_H + R(-.3, .3); bush(x, z, hh(x, z) - .08, r, 80, flowers=f)
        grass_clumps([(x, z, hh(x, z)) for x, z in ((R(-14, 8), GR.JOIN_H + R(-.9, .9)) for _ in range(190)) if abs(x - F2X) > 1.25], .2, 7)
    stone_wall(-14.0, 1.35, -7.0, 1.35, lambda t: 1.0 + .25 * math.sin(t * 9), 0, .5, (.55, .95))
    spots = []
    while len(spots) < 620:
        x, z = R(-11.5, -3.6), R(-18.5, 1.0)
        if on_way(x, z) > .35 and not (x > -4.7 and z > -7): spots.append((x, z, hh(x, z)))
    while len(spots) < 800:
        x, z = R(-4, 5), R(-14, -6.6); spots.append((x, z, hh(x, z)))
    grass_clumps(spots, .22, 8)
    litter("petals", [(x, -z, stair_y(x, z) + .03) for x, z in ((R(-6.3, -5.1), R(-8, 1)) for _ in range(90))] + [(R(-8.7, -5.2), R(8.2, 9.8), YL + .035) for _ in range(50)], M["dry"], .045)

light("sun", "SUN", (0, 0, 20), 2.3, "ee9c84", .06, "cool", (57, 0, -77))
light("moonend", "AREA", (18.9, -7.4, 5.2), GR.MOON_AT_JOIN, "a2d8e6", 3.2, "cool")      # the moon over the fields reaches in at the end of the lane, so that the ground does not change light at the join
def _spot():
    x, z = R(-20.5, -14.8), R(2, 21); return (x, -z) if R(0, 1) < .30 * smooth(-15.0, -18.0, x) else None
GR.leaf_shade(_spot, (.817, .189, -.545), 7.0, 71)      # the orange evening light thins out towards the lawn, which only knows the moon
light("moonstairs", "AREA", (-8.0, 17.3, 13.4), GR.MOON_STAIRS, "a8cfe8", 3.0, "cool")
light("moonwood", "AREA", (-19.6, -12.2, 5.4), GR.MOON_WOOD, "8fdde8", 3.4, "cool")      # the same at the lawn of the bridge
light("bounce", "SUN", (0, 0, 20), .5, "86b6d8", .8, "cool", (35, 0, 20))

GB.PICS = os.path.join(ROOT, "captures", "tmp", "w1-ext")
GROUPS = (("lane_bridge", 3072, 40), ("lane_stop", 3072, 40), ("steps_hill", 3072, 40))
if __name__ == "__main__":
    e = 1.55
    for o in bpy.data.objects:       # what a player reads gets more room on the picture
        n = o.name.split(".")[0]
        if n in ("kk", "kg", "nt", "npaper", "gnt", "qn", "sgnt", "vx"): green.dense(o, 2.6 if n != "npaper" else 1.8)
    for o in INSIDE: o["bake"] = None        # the tunnel lies under the ground and is still seen
    count_overlaps()
    bury(dict(lane_bridge="gb", lane_stop="gs", steps_hill="gh"), ("nt", "gnt", "tnt", "sgnt", "vx", "kk", "kg"))
    for o in INSIDE: o["bake"] = "lane_stop"
    GB.finish("game_lanes", GROUPS, (("b1", (-7.0, -8.5, e), (-14, -8.6, 1.4), 20), ("b2", (-13.2, -10.6, e), (-17.5, -12.1, 1.3), 20), ("b3", (-18.5, -12, e), (-13, -11.6, 1.3), 20), ("s1", (8.0, -8.5, e), (14, -8.2, 1.4), 20), ("s2", (12.0, -6.4, e), (17, -5.4, 1.6), 20), ("s3", (17, -7.2, e), (16, -14, 1.5), 20), ("s4", (24, -10.2, e), (17, -12.4, 1.3), 24),
        ("h1", (-5.7, -4.2, e), (-5.7, 4, 3.2), 20), ("h2", (-5.4, 8.6, YL + e), (-9, 9.6, YL + 1.2), 20), ("h3", (-8, 10.3, YL + e), (-8, 18, 8), 20), ("h4", (.35, 6.0, 5.0), (.7, 12, 4.6), 24)))
