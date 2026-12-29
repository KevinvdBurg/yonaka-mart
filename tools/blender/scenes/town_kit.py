"""Shared vocabulary of the town outside: materials, pots, lamp posts, vending machine, postbox, paving, houses. Owned by EXTERIOR.
Call init() after reset(), then `from town_kit import *`."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..")); sys.path.insert(0, os.path.dirname(__file__))
import game_bridge as GB
from contextlib import contextmanager
from build import *
import build as K
from yonaka import box, lathe, text, _bm
import green
from green import tube
R = random.uniform
P = painted

@contextmanager
def quiet(seed=1):
    was = random.getstate(); random.seed(seed)
    try: yield
    finally: random.setstate(was)
def dice_only(make):
    """Run what stood here before and take it away again: everything planted later stays where it is."""
    had = set(bpy.data.objects); make()
    for o in [q for q in bpy.data.objects if q not in had]: bpy.data.objects.remove(o)
_window = window
def window(w, h, frame, pane, nx=2, ny=2, sill=True, thing=None, dark=None, hood=None):
    """The window of the kit. What stands in it is one flat cut-out, 3 cm before the pane and 1 cm before the bars: as bodies they went through both and flickered."""
    had = set(bpy.data.objects); _window(w, h, frame, pane, nx, ny, sill, thing, dark, hood)
    for o in [q for q in bpy.data.objects if q not in had and q.name.split(".")[0] == "pane"]: o.matrix_world = o.matrix_world @ Matrix.Translation((0, -.015, 0))        # its face lay within 5 mm of the plaster behind it
    if not (thing and dark): return
    for o in [q for q in bpy.data.objects if q not in had and q.name.split(".")[0] in ("pt", "lf", "cb", "ch", "ce", "ct", "bt")]: bpy.data.objects.remove(o)
    z = -h / 2; discs, quads = [], []
    ball = lambda x, y, a, b, n=14: discs.append([(x + a * math.cos(i * 2 * math.pi / n), y + b * math.sin(i * 2 * math.pi / n)) for i in range(n)])
    if thing == "cat":
        x = w * .18; quads.append([(x - .1, z), (x + .1, z), (x + .095, z + .1), (x + .045, z + .24), (x - .045, z + .24), (x - .095, z + .1)]); ball(x, z + .27, .068, .056)
        for s in (-1, 1): quads.append([(x + s * .06, z + .285), (x + s * .012, z + .315), (x + s * .052, z + .375)])
        t = [(x + .06, z + .012), (x + .17, z + .012), (x + .235, z + .05), (x + .245, z + .12), (x + .205, z + .175)]
        for (a, b), (c, d) in zip(t, t[1:]): L = math.hypot(c - a, d - b); u, v = -(d - b) / L * .016, (c - a) / L * .016; quads.append([(a - u, b - v), (c - u, d - v), (c + u, d + v), (a + u, b + v)])
    elif thing == "plant":
        x = -w * .22; quads.append([(x - .05, z), (x + .05, z), (x + .075, z + .11), (x - .075, z + .11)])
        for dx, dy in ((-.17, .12), (-.1, .2), (-.03, .25), (.05, .23), (.12, .17), (.18, .09)): L = math.hypot(dx, dy); u, v = -dy / L * .026, dx / L * .026; quads.append([(x, z + .1), (x + dx * .55 + u, z + .1 + dy * .55 + v), (x + dx, z + .1 + dy), (x + dx * .55 - u, z + .1 + dy * .55 - v)])
    else:
        for k, b in enumerate((.17, .12, .19, .14)): x = -w * .3 + k * .085; quads += [[(x - .03, z), (x + .03, z), (x + .03, z + b * .62), (x + .012, z + b * .8), (x - .012, z + b * .8), (x - .03, z + b * .62)], [(x - .012, z + b * .78), (x + .012, z + b * .78), (x + .012, z + b), (x - .012, z + b)]]
    def f(bm):
        for i, p in enumerate(discs + quads):      # each piece a hair before the last, so that no two lie in one plane
            if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) < 0: p = p[::-1]
            y = -.036 - .0008 * i; bm.faces.new([bm.verts.new((a, y, b)) for a, b in p])
    K.put(_bm("shape", f), dark)
PLATES = []          # outline of every laid stone, for the test below
def plate(name, pts, top, th, mat, joint=.017, bevel=.02, tilt=.25, least=.07):
    """One flat stone with the outline pts, street (x, z), convex; each side drawn in by `joint`, so that stones that share a side never touch."""
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) < 0: pts = pts[::-1]
    out, n = [], len(pts)
    line = []
    for a, b in zip(pts, pts[1:] + pts[:1]): L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L; line.append((nx, nz, nx * a[0] + nz * a[1] + joint))
    for i in range(n):
        (a, b, c), (d, e, f_) = line[i - 1], line[i]; q = a * e - b * d
        if abs(q) < .08: return False
        out.append(((c * e - b * f_) / q, (a * f_ - c * d) / q))
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(out, out[1:] + out[:1])) / 2
    if area < least * .17 or any(math.hypot(a[0] - b[0], a[1] - b[1]) < least for a, b in zip(out, out[1:] + out[:1])): return False
    cx, cz = sum(p[0] for p in out) / n, sum(p[1] for p in out) / n; ta, tb = (math.tan(math.radians(R(-tilt, tilt))) for _ in (0, 1))
    def f(bm):
        up, lo = ([bm.verts.new((x, -z, top + ta * (x - cx) + tb * (z - cz) - d)) for x, z in out] for d in (0, th))
        bm.faces.new(up); bm.faces.new(lo[::-1]); [bm.faces.new((up[i], lo[i], lo[(i + 1) % n], up[(i + 1) % n])) for i in range(n)]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    K.put(_bm(name, f), M[mat] if isinstance(mat, str) else mat, bevel=bevel); PLATES.append((name, out)); return True
def count_overlaps():
    """Pairs of laid stones whose outlines cut each other (separating axis), and the narrowest and widest joint is told by the caller."""
    def apart(p, q):
        best = -1e9
        for A, B in ((p, q), (q, p)):
            for a, b in zip(A, A[1:] + A[:1]): L = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = (b[1] - a[1]) / L, -(b[0] - a[0]) / L; best = max(best, min(nx * (x - a[0]) + nz * (z - a[1]) for x, z in B))
        return best
    gaps = [apart(p, q) for i, (_, p) in enumerate(PLATES) for _, q in PLATES[i + 1:] if abs(p[0][0] - q[0][0]) + abs(p[0][1] - q[0][1]) < 3]
    print("INFO laid stones", len(PLATES), "overlapping pairs", sum(g < 0 for g in gaps), "nearest pair", round(min(gaps) * 100, 1), "cm", flush=True)
def cut_off(pts, a, b, c):
    """What is left of a convex outline where a x + b z >= c."""
    out = []
    for p, q in zip(pts, pts[1:] + pts[:1]):
        u, v = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if u >= 0: out.append(p)
        if u * v < 0: t = u / (u - v); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out
def kerb_run(pts, top, w=.2, sink=0):
    """Kerb stones in one unbroken curve: each a wedge between two cuts across the line, so that no gap opens in a bend. The last `sink` stones go down into the ground."""
    L = [0.]
    for a, b in zip(pts, pts[1:]): L.append(L[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    def at_(s):
        i = max(0, min(len(L) - 2, next((k for k, q in enumerate(L) if q > s), len(L)) - 1)); t = (s - L[i]) / (L[i + 1] - L[i]); a, b = pts[i], pts[i + 1]
        return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
    def cut(s): a, b = at_(max(0, s - .12)), at_(min(L[-1], s + .12)); q = math.hypot(b[0] - a[0], b[1] - a[1]); p = at_(s); u, v = -(b[1] - a[1]) / q * w / 2, (b[0] - a[0]) / q * w / 2; return (p[0] + u, p[1] + v), (p[0] - u, p[1] - v)
    n = max(1, round(L[-1] / .7)); c = [cut(L[-1] * i / n) for i in range(n + 1)]
    for i in range(n): d = max(0, i - (n - 1 - sink)); plate("kb", [c[i][0], c[i + 1][0], c[i + 1][1], c[i][1]], top + R(-.004, .004) - .035 * d, .26, "stone" if R(0, 1) < .8 else "sdark", .008, .03, .2 + .8 * d)

def init():
    global M, lit, paperlit, redlit, signlit, vend, prod, GREEN
    M = dict(
        plaster=P("plaster", "plaster", scale=2.2), cream=P("cream", "cream", scale=2.4), wood=P("wood", "wood", scale=4, stretch=(1, 1, .18)),
        dark=P("dark", "woodDark", scale=4, stretch=(1, 1, .2)), pale=P("pale", "woodLight", scale=4, stretch=(.25, 1, 1)), tile=P("tile", "tile", light="sky", scale=3.5, wear=.35),
        blue=P("blue", "tileBlue", light="sky", scale=3.5, wear=.35), rust=P("rust", "rust", scale=3.5, wear=.4), iron=P("iron", "iron", scale=5), copper=P("copper", "copper", dark="teal", scale=4),
        verm=P("verm", "vermilion", scale=4), red=P("red", "red", scale=4), jade=P("jade", "jade", scale=3), teal=P("tealp", "teal", scale=3), white=P("white", "white", scale=3),
        stone=P("stone", "stone", scale=3), sdark=P("sdark", "stoneDark", scale=3), ink=P("ink", "ink", wear=0, grime=0), gold=P("gold", "gold", scale=4),
        asphalt=P("asphalt", "4c5265", light="7b8193", scale=1.6, stretch=(1, 1, 1), wear=.2), pave=P("pave", "8d8578", scale=2.2, stretch=(1, 1, 1)),
        leaf0=P("leaf0", "35665a", dark="leafDark", scale=5, wear=0), leaf1=P("leaf1", "leaf", scale=6, wear=0, grime=.2), leaf2=P("leaf2", "7f9a52", light="gold", scale=6, wear=0, grime=.1),
        navy=P("navy", "3a4d78", scale=4), pink=P("pink", "coral", scale=4), bark=P("bark", "5e4535", scale=5, stretch=(1, 1, .15)), moss=P("moss", "718c3e", scale=6, wear=0, grime=.2),
        ochre=P("ochre", "b98f5a", scale=2.2), slate=P("slate", "5c6f80", scale=2.2), rose=P("rose", "a9786a", scale=2.2), char=P("char", "4a3b3a", scale=5, stretch=(1, 1, .12)),
        grass=P("grass", "54743f", scale=1.5, wear=0, grime=.3), grass2=P("grass2", "446a45", scale=1.5, wear=0, grime=.3), dirt=P("dirt", "6a5846", scale=1.8, wear=0, grime=.4),
        tar=P("tar", "3c4254", light="5d6377", scale=1.6, stretch=(1, 1, 1), wear=.1), gravel=P("gravel", "7a7672", scale=9, wear=0, grime=.4, contrast=1.6, stretch=(1, 1, 1)),
        hill0=P("hill0", "3a6070", scale=.25, wear=0, grime=0), hill1=P("hill1", "4d7585", scale=.18, wear=0, grime=0), hill2=P("hill2", "2f5558", scale=.5, wear=0, grime=0, contrast=1.4),
        dpane=P("dpane", "2f4673", light="7cc3bd", scale=1.2),
    )
    lit = [glow("g0", "ffc874", 1.15, edge="ee8a35"), glow("g1", "ffb45c", 1.0, edge="d9682e"), glow("g2", "ffdc98", 1.2, edge="f2a045"), glow("g3", "fba469", .9, edge="c95537")]
    paperlit = glow("paperlit", "ffd28a", 1.25, edge="d9762e", ring=True); redlit = glow("redlit", "ff7a45", 1.1, edge="a82a1e", ring=True)
    signlit = glow("signlit", "fdeccb", .9, edge="f3cf95"); vend = glow("vend", "dfeed8", .5, edge="9cc8b4")
    prod = [P(f"pr{i}", c, scale=7, wear=.2, grime=.3) for i, c in enumerate("d2452f f2c14e 5aa58a 3f8f94 f3e3c3 e8836b 4a6f86 b98455 7a4d74 f7f1e4 6d8a4a 2f4673".split())]
    GREEN = (M["leaf0"], M["leaf1"], M["leaf2"])


ROCK, HIRA, YUJI, YUSEI = "RocknRollOne-Regular.ttf", "ZenMaruGothic-Bold.ttf", "YujiBoku-Regular.ttf", "YuseiMagic-Regular.ttf"

def beam(a, b, y=-.06, t=.13, m="dark"):
    v = Vector((b[0] - a[0], 0, b[1] - a[1])); box("beam", (v.length + t * .6, .14, t), M[m], ((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), (0, -math.degrees(math.atan2(v.z, v.x)), 0), bevel=.016, cuts=1, wobble=.01)
def slab(m, x0, x1, y0, y1, z0, z1, **k): return box("w", (x1 - x0, y1 - y0, z1 - z0), M[m], ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), **{"bevel": 0, "wobble": 0, "cuts": 1, **k})
def pot(x, y, z, r, c, n=60, leaf=.075, kind="bush"):
    """Glazed pot with a plant one can look at from close by: real leaves, stems, a rolled rim, a wet dark foot."""
    lathe("pot", [(r * .55, 0), (r * .62, .01), (r * .84, r * .75), (r * .96, r * .9), (r * 1.0, r * .98), (r * .92, r * 1.02), (r * .8, r * .95), (0, r * .9)], M[c], (x, y, z), seg=18, wobble=.004)
    top = z + r * .95
    lathe("soil", [(r * .86, 0), (0, r * .05)], M["dirt"], (x, y, top - r * .02), seg=12, cap=False)
    if kind == "bush": green.plant((x, y, top), r, "round" if R(0, 1) < .55 else "tall", max(.045, leaf * .72))
    if kind == "spear":                      # aspidistra: long arching blades from the soil
        for i in range(n // 4):
            a = R(0, 6.28); l = r * R(1.8, 3.0); o = R(.3, .7); q = Vector((-math.sin(a), math.cos(a), 0)); w = l * .085
            c0 = [Vector((x + math.cos(a) * l * o * t, y + math.sin(a) * l * o * t, top + l * (t - .42 * t * t))) for t in (0, .35, .7, 1)]
            V = []; [V.extend((p - q * w * k, p + Vector((0, 0, -w * .5 * k)), p + q * w * k)) for p, k in zip(c0, (.35, 1, .85, .05))]
            F = []
            for j in range(3):
                for s in (0, 1): e = (3 * j + s, 3 * j + s + 1, 3 * j + s + 4, 3 * j + s + 3); F += [e, tuple(12 + q for q in e[::-1])]
            GB.mesh("spear", V + V, F, M["leaf1" if i % 3 else "leaf2"], True)

def balcony(w, f, d=.8):
    box("bal", (w + .5, d, .08), M["wood"], (0, f - d / 2, -.02), cuts=2, wobble=.015)
    for i in range(int((w + .4) / .16) + 1): box("bl", (.035, .035, .55), M["wood"], (-w / 2 - .2 + i * .16, f - d + .04, .3), bevel=.006)
    box("br", (w + .56, .07, .06), M["wood"], (0, f - d + .04, .6), cuts=2, wobble=.012)
    for sx in (-1, 1): box("bs", (.06, d, .05), M["wood"], (sx * (w / 2 + .24), f - d / 2, .6)); tube("bk", [(sx * w / 2.3, f + .02, -.7), (sx * w / 2.3, f - d * .75, -.08)], .05, M["dark"])

def paving(x0, x1, za, zb, top, m="pave", size=.58):
    """Hand-laid slabs between two street z values."""
    rows = round(abs(zb - za) / .5); d = abs(zb - za) / rows
    for j in range(rows):
        x = x0 - (j % 2) * size * .5
        while x < x1 - .05:
            a, b = max(x, x0), min(x + size, x1); x += size
            if b - a < .1: continue
            k = R(0, 1); box("pv", (b - a - .022, d - .022, .12), M[m if k < .72 else "stone" if k < .93 else "sdark"], ((a + b) / 2, -(min(za, zb) + (j + .5) * d), top - .06 + R(-.006, .006)), (R(-.7, .7), R(-.7, .7), R(-.5, .5)), bevel=.024, wobble=.008)
def kerb(pts, top, w=.2, cut=()):
    """Kerb stones along a line of street (x, z) points."""
    for (xa, za), (xb, zb) in zip(pts, pts[1:]):
        L = math.hypot(xb - xa, zb - za); n = max(1, round(L / .88)); a = -math.degrees(math.atan2(zb - za, xb - xa))
        for i in range(n):
            t = (i + .5) / n; x = xa + (xb - xa) * t; box("kb", (L / n - .02, w, .24), M["stone" if R(0, 1) < .8 else "sdark"], (x, -(za + (zb - za) * t), top - .12 + R(-.005, .005) - (.055 if any(c0 < x < c1 for c0, c1 in cut) else 0)), (0, 0, a + R(-.6, .6)), bevel=.035, wobble=.01, cuts=1)
def gutter(x0, x1, z):
    """Dished drain stones beside the kerb with an iron grate here and there."""
    x = x0
    while x < x1:
        if R(0, 1) < .13:
            box("gr", (.56, .24, .03), M["iron"], (x + .3, -z, .004), bevel=.006); [box("gb", (.03, .2, .012), M["ink"], (x + .08 + k * .055, -z, .018), bevel=0) for k in range(9)]
        else: box("gu", (.58, .24, .05), M["sdark" if R(0, 1) < .6 else "stone"], (x + .3, -z, -.012 + R(-.004, .003)), (R(-1, 1), 0, R(-.8, .8)), bevel=.02, wobble=.008)
        x += .6
def cone_light(x, z, h, e=170, c="ffc27a"): return light("street", "SPOT", (x, -z, h), e, c, .15)

def utility_pole(x, z, lamp=-1, name="夜中町", h=8.2, tr=True):
    """Tarred wooden pole: iron bands, climbing pegs, name plate, arms with insulators, a hooded street lamp on a braced arm."""
    with at(x, -z, 0, ry=1.2):
        lathe("pole", [(.17, -.1), (.155, .3), (.115, h), (.09, h + .06), (0, h + .08)], M["dark"], seg=16, wobble=.008)
        lathe("pb", [(.185, 0), (.185, .5), (.17, .52)], M["slate"], (0, 0, .05), seg=16, cap=False)
        for i, c in enumerate(("gold", "ink", "gold", "ink")): lathe("pw", [(.166, 0), (.164, .16)], M[c], (0, 0, .62 + i * .16), seg=16, cap=False)
        for z_ in (2.75, 5.0, h - 1.7): lathe("bd", [(.142, 0), (.15, .015), (.15, .06), (.142, .075)], M["iron"], (0, 0, z_), seg=16, cap=False)
        for i in range(12 if h > 7.4 else int((h - 3.2) / .38)): s = -1 if i % 2 else 1; tube("peg", [(0, s * .1, 2.9 + i * .38), (0, s * .27, 2.92 + i * .38)], .013, M["iron"], res=4)
        for zz in (h - .45, h - 1.05):
            box("arm", (1.75, .1, .1), M["dark"], (0, -.12, zz), bevel=.012); tube("ab", [(-.5, -.13, zz - .05), (0, -.12, zz - .42)], .016, M["iron"], res=4); tube("ab", [(.5, -.13, zz - .05), (0, -.12, zz - .42)], .016, M["iron"], res=4)
            for i in range(4): lathe("ins", [(.02, 0), (.045, .025), (.035, .045), (.05, .07), (.03, .1), (.032, .13), (0, .14)], M["white"], (-.72 + i * .48, -.12, zz + .05), seg=10)
        if tr: lathe("tr", [(.2, 0), (.23, .04), (.23, .6), (.2, .64), (.1, .7), (0, .7)], M["slate"], (.36, 0, h - 2.5), seg=16); [lathe("ti", [(.03, 0), (.045, .05), (.02, .14), (0, .15)], M["white"], (.36 + s * .1, 0, h - 1.82), seg=8) for s in (-1, 1)]; [box("tf", (.02, .05, .46), M["slate"], (.36 + .235 * math.cos(a), .235 * math.sin(a), h - 2.2), (0, 0, math.degrees(a)), bevel=0) for a in [k * .785 for k in range(8)]]; box("ta", (.4, .06, .06), M["iron"], (.18, 0, h - 2.42))
        s = lamp
        if s: tube("sla", [(0, 0, 4.0), (s * .45, 0, 4.42), (s * .9, 0, 4.44), (s * 1.05, 0, 4.3)], .026, M["iron"]); tube("slb", [(0, 0, 4.35), (s * .55, 0, 4.42)], .014, M["iron"], res=4)
        if s: lathe("slh", [(.03, .2), (.05, .17), (.09, .15), (.27, .02), (.28, 0), (.265, -.005), (.08, .1), (0, .11)], M["jade"], (s * 1.05, 0, 4.1), seg=22)
        if s: lathe("bulb", [(0, -.085), (.05, -.07), (.078, -.02), (.07, .03), (.04, .07), (0, .08)], lit[2], (s * 1.05, 0, 4.1), seg=16)
        if name: box("sgn", (.3, .02, .86), M["blue"], (0, -.17, 2.2), bevel=.012); text("sgt", list(name), HIRA, .21, M["white"], (0, -.185, 2.2), vertical=True, depth=.003); [lathe("sc", [(0, 0), (.016, 0), (0, .012)], M["white"], (0, -.18, 2.2 + e * .39), (90, 0, 0), seg=8) for e in (-1, 1)]
    if lamp: cone_light(x + lamp * 1.05, z, 3.95)

def pillar_box(x, z):
    """Round red postbox: cast foot, drum with a raised band, hooded slot, plate, domed cap."""
    with at(x, -z, .08):
        lathe("pf", [(.3, 0), (.3, .05), (.26, .09), (.25, .2), (.235, .22)], M["ink"], seg=26)
        lathe("pd", [(.2, .2), (.215, .205), (.215, .56), (.228, .575), (.228, .6), (.215, .615), (.215, 1.02), (.235, 1.045), (.245, 1.06), (.2, 1.062)], M["verm"], seg=30)
        lathe("pc", [(.245, 1.06), (.285, 1.085), (.29, 1.11), (.265, 1.135), (.2, 1.2), (.11, 1.255), (.045, 1.27), (.04, 1.3), (0, 1.31)], M["verm"], seg=30)
        box("ph", (.25, .1, .035), M["verm"], (0, -.225, .965), (18, 0, 0), bevel=.012); box("ps", (.2, .02, .035), M["ink"], (0, -.216, .93), bevel=.004); box("pl", (.22, .015, .012), M["verm"], (0, -.225, .905), bevel=.004)
        box("pp", (.17, .012, .22), M["white"], (0, -.217, .74), bevel=.006); text("pt", "郵便", HIRA, .07, M["verm"], (0, -.225, .79), depth=.002); [box("pn", (.11, .003, .007), M["ink"], (0, -.225, .73 - k * .025), bevel=0) for k in range(3)]
        lathe("pk", [(0, 0), (.018, 0), (.014, .012), (0, .012)], M["gold"], (.0, -.215, .42), (90, 0, 0), seg=10); box("pdr", (.2, .01, .3), M["verm"], (0, -.214, .4), bevel=.012)

def vending(name="つめた〜い", body="verm", lum=1):
    """Drinks machine, front -y, foot on z=0: pressed door, lit window with three shelves, buttons, coin slot, flap, vents."""
    box("vm", (1.04, .72, 1.9), M[body], (0, 0, .99), bevel=.045, wobble=.004, cuts=1); box("vf", (.96, .6, .08), M["ink"], (0, 0, .04))
    box("vd", (.98, .05, 1.78), M[body], (0, -.37, 1.0), bevel=.03, wobble=.002); box("vw", (.84, .01, .88), M["white"], (0, -.396, 1.38), bevel=.004); box("vp", (.78, .012, .82), vend if lum == 1 else glow("vendsoft", "e6efd2", .85 * lum * 1.7, edge="b9dcc8"), (0, -.4, 1.38), bevel=0, wobble=0)
    for j in range(3):
        z = 1.0 + j * .27; box("vs", (.8, .07, .022), M["white"], (0, -.43, z), bevel=.005)
        for k in range(7):
            h = R(.15, .19); m = random.choice(prod); x = -.33 + k * .11
            if lum < 1 and m in (prod[4], prod[9]): m = prod[(3, 6, 7)[k % 3]]          # the lamp of the dark machine stands close: pale bottles burnt to white in it
            lathe("vc", [(.028, 0), (.034, .008), (.034, h * .86), (.026, h * .95), (.024, h), (0, h)] if (j + k) % 3 else [(.03, 0), (.032, h * .55), (.012, h * .85), (.014, h * 1.12), (0, h * 1.12)], m, (x, -.43, z + .012), seg=10, wobble=0)
            box("vb", (.05, .012, .02), M["verm" if j == 0 else "blue"], (x, -.468, z), bevel=.004)
            can = (j + k) % 3; r = .0345 if can else .0325; z0, z1 = (.24, .62) if can else (.12, .4); band = M[("white" if lum == 1 else "wood", "ink", "gold" if lum == 1 else "rust", "verm", "cream" if lum == 1 else "dark", "navy", "teal")[(k * 3 + j * 2) % 7]]      # a label round the belly with a mark on it, and a lid or a cap
            lathe("vl", [(r, h * z0), (r + .0012, h * z0 + .003), (r + .0012, h * z1 - .003), (r, h * z1)], band, (x, -.43, z + .012), seg=10, wobble=0, cap=False)
            lathe("vm_", [(0, 0), (.011, 0), (0, .002)], M[("verm", "gold", "teal", "white", "blue", "red", "gold")[(k * 3 + j * 2) % 7]], (x, -.43 - r - .0012, z + .012 + h * (z0 + z1) / 2), (90, 0, 0), seg=8, wobble=0)
            lathe("vcap", [(.0245, h - .004), (.027, h - .002), (.027, h + .005), (.022, h + .007), (0, h + .004)] if can else [(.0155, h * 1.03), (.0165, h * 1.04), (.0165, h * 1.15), (0, h * 1.155)], M["stone" if can else ("white", "verm", "blue")[k % 3]], (x, -.43, z + .012), seg=10, wobble=0, cap=False)
    for s in (-1, 1): box("vg", (.035, .1, .9), M["white"], (s * .415, -.42, 1.38), bevel=.01)
    box("vg", (.87, .1, .035), M["white"], (0, -.42, 1.835), bevel=.01); box("vt", (.86, .02, .13), M["white"], (0, -.402, .86), bevel=.006); text("vx", name, HIRA, .1, M["teal"], (-.08, -.415, .86), depth=.003)
    box("vk", (.17, .03, .3), M["iron"], (.33, -.405, .62), bevel=.01); box("vk", (.05, .02, .008), M["ink"], (.33, -.425, .7), bevel=0); lathe("vk", [(0, 0), (.02, 0), (.018, .01), (0, .01)], M["gold"], (.33, -.42, .62), (90, 0, 0), seg=10); box("vk", (.09, .02, .05), M["ink"], (.33, -.42, .53), bevel=.006)
    box("vb", (.52, .03, .22), M["ink"], (-.14, -.396, .36), bevel=.01); box("vb", (.48, .02, .17), M["iron"], (-.14, -.415, .375), (-10, 0, 0), bevel=.008)
    for k in range(5): box("vv", (.6, .01, .012), M["ink"], (0, -.397, .16 + k * .022), bevel=0)
    light("vl", "AREA", (0, -.52, 1.38), (13 if lum == 1 else 4) * lum, "f3ffe8", .8, rot=(90, 0, 0), size_y=.85)

# ------------------------------------------------ houses across the street, and our neighbour
def lattice(w, h, m="dark", n=None, back=None, z=0):
    """Wooden bars before a pane, centred on x, foot at z, front at y=0."""
    n = n or max(3, int(w / .085)); box("lp", (w, .02, h), back or M["dpane"], (0, .05, z + h / 2), bevel=0, wobble=0)
    for i in range(n + 1): box("lb", (.028, .04, h), M[m], (-w / 2 + w * i / n, .015, z + h / 2), bevel=0)
    for zz in (z, z + h * .62, z + h): box("lr", (w + .08, .07, .06), M[m], (0, .01, zz), bevel=.01)
def shutter(w, h, m, z=0):
    n = int(h / .085)
    for i in range(n): box("st", (w, .035, h / n - .008), M[m], (0, .03, z + (i + .5) * h / n), bevel=.012)
    for s in (-1, 1): box("sr", (.07, .09, h), M["iron"], (s * (w / 2 + .03), .01, z + h / 2), bevel=.01)
    box("sh", (.18, .03, .035), M["iron"], (0, 0, z + .12), bevel=.008)
def sliding(w, h, m, glass, z=0):
    for i in (-1, 1):
        with at(i * w / 4, .02 if i < 0 else .05, z):
            box("gl", (w / 2 - .06, .015, h - .1), glass, (0, .02, h / 2), bevel=0, wobble=0)
            for s in (-1, 1): box("ss", (.055, .035, h), M[m], (s * (w / 4 - .028), 0, h / 2), bevel=.008)
            for zz in (.05, .55, h * .6, h - .04): box("sr", (w / 2, .035, .06), M[m], (0, 0, zz), bevel=.008)
            box("sv", (.022, .03, h - .6), M[m], (0, 0, h / 2 + .28), bevel=0); box("sk", (w / 2 - .1, .025, .46), M[m], (0, .005, .3), bevel=.004)
    for s in (-1, 1): box("dj", (.09, .14, h + .06), M["dark"], (s * (w / 2 + .03), .02, z + h / 2), bevel=.014)
    box("dh", (w + .2, .14, .09), M["dark"], (0, .02, z + h + .04), bevel=.014)
def noren(w, z, m, label=None, tm="white", n=3):
    tube("nr", [(-w / 2 - .06, -.1, z + .22), (w / 2 + .06, -.1, z + .22)], .015, M["pale"], res=4)
    for i in range(n): box("no", (w / n - .02, .014, .44), M[m], (-w / 2 + (i + .5) * w / n, -.1, z), (R(-3, 3), 0, 0), bevel=0, wobble=.02, cuts=2)
    if label:
        for i, ch in enumerate(label): text("nl", ch, YUJI, .27, M[tm], (-w / 2 + (i + .5) * w / len(label), -.135, z), depth=.004)

def house(x, w, front, d=5.0, h1=2.75, h2=2.3, wall="plaster", tl="tile", low="char", turn=0, up=None, ground=None, over=.45, seed=0, chimney=False):
    """Town house with its front on local y=0: boarded ground floor, pent roof, plastered upper floor, tiled gable. ground(w, h1) and up(w, h2) dress the front."""
    with at(x, front, .05, rz=turn + (180 if front < -8 else 0)):
        box("b1", (w, d, h1), M[low], (0, d / 2, h1 / 2), bevel=.02, cuts=2, wobble=.015); box("b2", (w - .06, d - .25, h2), M[wall], (0, d / 2 + .1, h1 + h2 / 2), bevel=.02, cuts=2, wobble=.015)
        for s in (-1, 1):
            box("cp", (.17, .17, h1), M["dark"], (s * (w / 2 - .06), .0, h1 / 2), bevel=.018, cuts=1); box("cp", (.15, .15, h2), M["dark"], (s * (w / 2 - .08), .22, h1 + h2 / 2), bevel=.016)
            box("cf", (.24, .24, .16), M["stone"], (s * (w / 2 - .06), .0, .03), bevel=.03)
        box("hb", (w + .1, .15, .16), M["dark"], (0, .0, h1 - .1), bevel=.016, cuts=2, wobble=.008); box("hb", (w, .12, .14), M["dark"], (0, .22, h1 + h2 - .08), bevel=.016, cuts=2, wobble=.008); box("hb", (w, .1, .1), M["dark"], (0, .22, h1 + .42), bevel=.012, cuts=2)
        box("base", (w + .05, .1, .22), M["sdark"], (0, -.02, .06), bevel=.02)
        with at(0, .24, h1 + .02): tiles(w + .5, .95, .36, M[tl], M["dark"], pitch=.24, course=.24)
        for i in range(int(w / .9) + 1): tube("rf", [(-w / 2 + .1 + i * (w - .2) / int(w / .9), .05, h1 - .28), (-w / 2 + .1 + i * (w - .2) / int(w / .9), -.55, h1 - .02)], .035, M["dark"], res=4)
        if ground: ground(w, h1)
        if up:
            with at(0, .2, h1 + .35): up(w, h2)
        with at(0, d / 2 + .05, h1 + h2): gable(w, d - .2, 1.25 + .05 * w, M[tl], M["sdark"], M[wall], over=over, up=.14, pitch=.24, course=.3, boards=M["dark"])
        if chimney: lathe("ch", [(.34, 0), (.27, 5.6), (.31, 5.62), (.31, 5.8), (.22, 5.8), (.22, 5.5)], M["rust"], (w * .3, d * .7, h1 + h2), seg=18)

def up_plain(a, b):
    def f(w, h):
        for s, (ww, wh, l, th) in ((-1, a), (1, b)):
            with at(s * w * .24, 0, h * .5): window(ww, wh, M["dark"], lit[l] if l is not None else M["dpane"], nx=4, ny=2, thing=th, dark=M["ink"])
    return f
def up_rail(l):
    def f(w, h):
        with at(0, 0, h * .46): window(w * .62, 1.15, M["dark"], lit[l] if l is not None else M["dpane"], nx=6, ny=3, sill=False)
        box("rb", (w * .72, .34, .06), M["wood"], (0, -.2, .06), bevel=.012); box("rt", (w * .72, .06, .06), M["wood"], (0, -.35, .58), bevel=.012)
        for i in range(int(w * .72 / .13) + 1): box("rs", (.03, .03, .5), M["wood"], (-w * .36 + .02 + i * (w * .72 - .04) / int(w * .72 / .13), -.35, .32), bevel=0)
    return f

