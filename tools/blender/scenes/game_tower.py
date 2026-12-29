"""The inside of the leaning tower, in TOWER coordinates.
game_tower.glb: the winding stair, the entrance and the chalk marks where doors will be. Each room is a file of its own:
game_tower_<room>.py is a two-line wrapper that calls main("<room>"), so swap.sh and bake_one.py work per room.
Flags: --quick, --prepare (kit), --preview [--only=a,b] (eye-height renders, no bake), --count.
"""
import sys, os, shutil, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
import interior_kit as K
from interior_kit import *
from interior_kit import _bm
import build, tight, brush
M = K.MATS; P = painted
YUJI, ROCK, YUSEI = "YujiBoku-Regular.ttf", "RocknRollOne-Regular.ttf", "YuseiMagic-Regular.ttf"

CAP = [3, 9]            # the most round segments and cuts of one shape; the stair, with hundreds of boards, sets it lower
_soft = soft
def soft(mat, x, y, z, sx, sy, sz, r=.02, seg=3, rot=(0, 0, 0), taper=None, wobble=.0015, cuts=0):
    return _soft(mat, x, y, z, sx, sy, sz, r, min(seg, CAP[0]), rot, taper, wobble, min(cuts, CAP[1]))

def materials():
    M.update({k: P(k, c, scale=s, stretch=st) for k, c, s, st in (
        ("wood", "wood", 4, (1, 1, .18)), ("dark", "woodDark", 4, (1, 1, .2)), ("pale", "woodLight", 4, (.25, 1, 1)), ("tread", "a4703f", 5, (.3, .3, 1)), ("riser", "7a4a30", 5, (.4, .4, 1)),
        ("floorw", "a87442", 4, (1, .2, 1)), ("floorx", "a06a3c", 4, (.2, 1, 1)), ("honeyw", "c08a4c", 4, (1, 1, .2)), ("cream", "cream", 2.4, (1, 1, .4)), ("night", "2c3f6e", 1.8, (1, 1, .6)), ("teal", "teal", 3, (1, 1, .4)), ("dteal", "2c6068", 3, (1, 1, .4)), ("jade", "jade", 3, (1, 1, .4)),
        ("gold", "gold", 4, (1, 1, .4)), ("verm", "vermilion", 4, (1, 1, .4)), ("coral", "coral", 4, (1, 1, .4)), ("white", "white", 3, (1, 1, .4)), ("copper", "copper", 4, (1, 1, .4)), ("indigo", "2f4673", 4, (1, 1, .3)),
        ("navy", "3a4d78", 4, (1, 1, .3)), ("iron", "iron", 5, (1, 1, .4)), ("plum", "7a5070", 4, (1, 1, .4)), ("violet", "8a78b4", 4, (1, 1, .4)), ("paper", "paper", 5, (1, 1, 1)), ("straw", "c9a45e", 9, (1, .3, 1)), ("tatami", "a8a860", 9, (.12, 1, 1)), ("tatami2", "9a9c58", 9, (1, .12, 1)),
        ("clay", "b4623c", 5, (1, 1, .5)), ("earth", "4a3428", 14, (1, 1, 1)), ("stone", "8a8d8c", 5, (1, 1, .6)), ("moss", "6d8a4a", 9, (1, 1, 1)), ("tile", "3d5b66", 5, (1, 1, .5)), ("rust", "a4553a", 5, (1, 1, .5)), ("bark", "6a4a38", 6, (1, 1, .25)))})
    M["brass"] = P("brass", "d7a243", scale=6, stretch=(1, 1, .4), light="ffe9a8"); M["ink"] = P("ink", "ink", wear=0, grime=0); M["chalk"] = P("chalk", "f4ead4", scale=22, wear=0, grime=0)
    M["leaf0"] = P("leaf0", "35665a", dark="leafDark", scale=5, wear=0); M["leaf1"] = P("leaf1", "leaf", scale=6, wear=0); M["leaf2"] = P("leaf2", "7f9a52", light="gold", scale=6, wear=0)
    M["maple0"] = P("maple0", "a83c30", scale=5, wear=0); M["maple1"] = P("maple1", "e0703c", light="gold", scale=6, wear=0); M["maple2"] = P("maple2", "f0a848", light="ffe0a0", scale=6, wear=0)
    M["water"] = P("water", "2f7480", light="a8e0d8", scale=5, stretch=(1, 2.4, 1), wear=0, grime=.3)
    M["cork"] = P("cork", "bf8d58", scale=16, grime=.3)
    for k, c in (("plaster", "d0b88e"), ("ochre", "d6bd92"), ("sage", "9aa988"), ("dusk", "74879a"), ("rose", "dcc3a0")): M[k] = P(k, c, scale=1.6, stretch=(1, 1, .7), grime=.35)      # walls: brush marks, no dirt
    M["wcream"] = P("wcream", "e6d2a6", scale=1.6, stretch=(1, 1, .7), grime=.35); M["starg"] = glow("starg", "ffe2a0", 1.1); M["dim"] = glow("dim", "f0b878", .5, edge="b8683a", ring=True); M["lampM"] = glow("lampM", "ffcf85", 1.15, edge="d4702a", ring=True); M["shade"] = glow("shade", "ffd9a0", 1.0, edge="e59a50"); M["redlamp"] = glow("redlamp", "ff9a5a", 1.0, edge="b8341e", ring=True)
    M["greenlamp"] = glow("greenlamp", "d8f0a0", .9, edge="4f9a68", ring=True); M["bluelamp"] = glow("bluelamp", "bfe6f4", .9, edge="4a78b8", ring=True); M["screen"] = glow("screen", "ffe0ac", .8, edge="e8a05a"); M["old"] = glow("old", "ffe6b0", 1.6); M["bulb"] = glow("bulb", "ffd080", 2.4)

# ------------------------------------------------------------------ building
def wall(mat, axis, c, a0, a1, y0, y1, face, holes=(), reveal=.1, top=None, cell=.42, rmat=None, wob=.004):
    """Wall in the plane <axis>=c, running a0..a1 along the other axis, seen from side `face` (+1/-1). holes: (a0, a1, y0, y1) or ("o", a, y, r).
    top(a) cuts it off under a slope. Openings get their depth on the far side."""
    sq = [(h[1] - h[3] - .1, h[1] + h[3] + .1, h[2] - h[3] - .1, h[2] + h[3] + .1) if h[0] == "o" else h for h in holes]
    def cuts(lo, hi, ks):
        ks = sorted({lo, hi, *[k for k in ks if lo < k < hi]}); out = [lo]
        for p, q in zip(ks, ks[1:]): n = max(1, round((q - p) / cell)); out += [p + (q - p) * (i + 1) / n for i in range(n)]
        return out
    A = cuts(a0, a1, [k for h in sq for k in h[:2]]); Y = cuts(y0, y1, [k for h in sq for k in h[2:]])
    seed = V((c * 3.1, a0, y0))
    def pt(a, y, d=0):
        return T(c - face * d, y, a) if axis == "x" else T(a, y, c - face * d)
    N = V(T(face, 0, 0)) if axis == "x" else V(T(0, 0, face))
    def f(bm):
        g = {}
        def v(a, y):
            yy = min(y, top(a)) if top else y; k = (round(a, 4), round(yy, 4))
            if k not in g: g[k] = bm.verts.new(V(pt(a, yy)))
            return g[k]
        def add(vs, n):
            vs = [q for i, q in enumerate(vs) if q not in vs[:i]]
            if len(vs) < 3: return
            try: q = bm.faces.new(vs)
            except ValueError: return
            q.normal_update()
            if q.normal.dot(n) < 0: q.normal_flip()
            return q
        for i in range(len(A) - 1):
            for j in range(len(Y) - 1):
                ca, cy = (A[i] + A[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2
                if any(h[0] < ca < h[1] and h[2] < cy < h[3] for h in sq): continue
                if top and Y[j] >= max(top(A[i]), top(A[i + 1])): continue
                add([v(A[i], Y[j]), v(A[i + 1], Y[j]), v(A[i + 1], Y[j + 1]), v(A[i], Y[j + 1])], N)
        for h, s in zip(holes, sq):
            if h[0] == "o":
                n = 48; r = h[3]; sz = r + .1; ring, out, deep = [], [], []
                for k in range(n):
                    w = 2 * math.pi * k / n; cs, sn = math.cos(w), math.sin(w); m = sz / max(abs(cs), abs(sn))
                    ring.append(bm.verts.new(pt(h[1] + cs * r, h[2] + sn * r))); out.append(bm.verts.new(pt(h[1] + cs * m, h[2] + sn * m))); deep.append(bm.verts.new(pt(h[1] + cs * r, h[2] + sn * r, reveal)))
                for k in range(n):
                    j = (k + 1) % n; w = 2 * math.pi * (k + .5) / n; add([ring[k], out[k], out[j], ring[j]], N); add([ring[k], ring[j], deep[j], deep[k]], V(pt(-math.cos(w), -math.sin(w))) - V(pt(0, 0)))
            else:
                p, q, r, s_ = h
                for (e0, e1), n in ((((p, r), (q, r)), (0, 1)), (((p, s_), (q, s_)), (0, -1)), (((p, r), (p, s_)), (1, 0)), (((q, r), (q, s_)), (-1, 0))):
                    add([bm.verts.new(pt(*e0)), bm.verts.new(pt(*e1)), bm.verts.new(pt(*e1, reveal)), bm.verts.new(pt(*e0, reveal))], V(pt(*n)) - V(pt(0, 0)))
        bm.loops.layers.uv.new("UVMap")
    ob = put(_bm("wl", f), m_(mat))
    for v in ob.data.vertices: v.co += V(noise.noise_vector((v.co + seed) * 1.1)) * wob
    return ob

def face_of(axis, face): return ("+x" if face > 0 else "-x") if axis == "x" else ("+z" if face > 0 else "-z")
def on(axis, c, a, face, y=0):
    """Local frame on a wall: X to the reader's right, -Y into the room, Z up."""
    return unit(c, a, face_of(axis, face), y) if axis == "x" else unit(a, c, face_of(axis, face), y)

def sash(axis, c, face, a0, a1, y0, y1, nx=2, ny=2, mat="dark", bar="wood", sill="pale", case=.075, deep=.17):
    """Casing, bars and a deep sill round an opening."""
    a, y, w, h = (a0 + a1) / 2, (y0 + y1) / 2, a1 - a0, y1 - y0
    with on(axis, c, a, face, y):
        for s in (-1, 1): soft(mat, s * (w / 2 + case / 2 - .008), .025, 0, case, .15, h + .02, r=.012, wobble=.002, cuts=1)      # ends inside the top and bottom board, does not run through them
        soft(mat, 0, .015, h / 2 + case / 2 - .008, w + case * 2 + .06, .14, case, r=.012, wobble=.002, cuts=1); soft(mat, 0, .015, -h / 2 - case / 2 + .008, w + case * 2, .142, case, r=.012, wobble=.002)      # 6 mm proud of the sides: on one plane the corners baked black
        for i in range(1, nx): soft(bar, w * (i / nx - .5), .055, 0, .026, .04, h, r=.006, seg=2, wobble=.001)
        for j in range(1, ny): soft(bar, 0, .055, h * (j / ny - .5), w, .034, .024, r=.006, seg=2, wobble=.001)
        if sill:
            soft(sill, 0, -deep / 2 + .01, -h / 2 - case + .0, w + .26, deep + .06, .036, r=.012, cuts=1, wobble=.002)
            for s in (-1, 1): soft(mat, s * w * .4, -.05, -h / 2 - case - .06, .035, .1, .09, r=.01)

DW, DH = .72, 1.86
def doorway(axis, c, face, a, y, leaf, plate, name, back=None, slide=1, thick=.1):
    """Frame on both sides of a hole DW x DH, an open sliding leaf on the room side and a name board over it on the stair side.
    c = the room's wall face, `face` = into the room; the stair's face lies `thick` behind. slide: which way the leaf went, in the reader's frame."""
    for q, cc, fc in ((0, c, face), (1, c - face * thick, -face)):
        with on(axis, cc, a, fc, y):
            for s in (-1, 1): soft("dark", s * (DW / 2 + .04), -.012, DH / 2 + .02, .09, .07, DH + .06, r=.014, wobble=.003, cuts=2)
            soft("dark", 0, -.016, DH + .05, DW + .3, .09, .11, r=.016, wobble=.003, cuts=2)
            if q:
                with at(0, -.07, DH + .2, rx=-6, ry=R(-2.5, 2.5)): soft(plate, 0, 0, 0, .52, .026, .15, r=.012); text("np", name, YUJI, .1, "cream" if plate not in ("cream", "gold", "pale", "honeyw") else "ink", (0, -.0205, 0))
                for s in (-1, 1): tube("nr", [(s * .2, -.05, DH + .27), (s * .2, -.03, DH + .33), (s * .2, 0, DH + .34)], .005, M["iron"], res=4)
            else:
                k = slide * (DW + .03)
                soft("wood", k / 2, -.058, DH + .1, DW * 2 + .12, .035, .045, r=.01, wobble=.002)
                with at(k, -.062, DH / 2 + .02):
                    for s in (-1, 1): soft("wood", s * (DW / 2 - .035), 0, 0, .07, .034, DH, r=.009, wobble=.001)
                    for z in (-DH / 2 + .05, -.12, DH / 2 - .04): soft("wood", 0, 0, z, DW - .1, .03, .08, r=.008, wobble=.001)
                    for i in range(4): soft(leaf, -DW / 2 + .13 + i * .153, .004, -.52, .148, .02, .74, r=.006, wobble=.001)
                    lb("screen_paper", 0, .008, .38, DW - .12, .006, .92, bevel=0, wobble=.001, cuts=1)
                    for i in (-1, 1): soft("wood", i * .105, -.002, .38, .014, .018, .92, r=.004, seg=1)
                    for j in range(3): soft("wood", 0, -.002, .15 + j * .23, DW - .12, .018, .014, r=.004, seg=1)
                    turn_pull(-slide * (DW / 2 - .035), -.02, -.05)
    with on(axis, c, a, face, y):          # lining, over both walls' cut edges
        for s in (-1, 1): soft("dark", s * (DW / 2 - .005), thick / 2, DH / 2, .014, thick + .03, DH, r=.003, seg=1)
        soft("dark", 0, thick / 2, DH - .005, DW, thick + .03, .014, r=.003, seg=1)
    with on(axis, c, a, face, y): soft("pale", 0, thick / 2, .004, DW, thick + .1, .026, r=.008)
def turn_pull(x, y, z): lathe("tp", [(0, .002), (.012, .002), (.016, -.004), (.02, -.004), (.02, .004), (0, .004)], M["brass"], (x, y, z), (90, 0, 0), seg=14, wobble=0)

def boards(mat, x0, x1, z0, z1, y, along="z", w=.19, t=.045, mats=None, top=None):
    """Floor or ceiling boards, top (or underside if t<0) at y."""
    B("dark", (x0 + x1) / 2, y - t - (.006 if t > 0 else -.006), (z0 + z1) / 2, x1 - x0, .006, z1 - z0, bevel=0, wobble=0)      # behind the cracks
    span = (x1 - x0) if along == "z" else (z1 - z0); n = max(1, round(span / w)); k = span / n
    for i in range(n):
        m = mats[i % len(mats)] if mats else mat; a = (i + .5) * k; g = R(.004, .01); dy = R(-.003, .003)
        if along == "z": soft(m, *T(x0 + a, y - t / 2 + dy, (z0 + z1) / 2), k - g, z1 - z0, abs(t), r=.006, seg=2, wobble=.0018, cuts=2)
        else: soft(m, *T((x0 + x1) / 2, y - t / 2 + dy, z0 + a), x1 - x0, k - g, abs(t), r=.006, seg=2, wobble=.0018, cuts=2)

def beam3(p, q, t=.12, mat="dark", h=None):
    """Hewn beam between two points (three.js)."""
    a, b = V(T(*p)), V(T(*q)); d = b - a; L = d.length; rot = d.to_track_quat("X", "Z").to_euler()
    return soft(mat, *((a + b) / 2), L, t, h or t, r=t * .16, wobble=.007, cuts=3, rot=[math.degrees(r) for r in rot])

def skirt(mat, axis, c, face, a0, a1, y, h=.13):
    with on(axis, c, (a0 + a1) / 2, face, y): soft(mat, 0, -.012, h / 2, a1 - a0, .03, h, r=.008, cuts=2, wobble=.003)
def dado(axis, c, face, a0, a1, y, h=.8, mats=("wood", "dark", "wood"), cap="pale", w=.16):
    n = max(1, round((a1 - a0) / w)); k = (a1 - a0) / n
    for i in range(n):
        with on(axis, c, a0 + (i + .5) * k, face, y): soft(mats[(i * 5) % len(mats)], 0, -.008, h / 2, k - .008, .024, h, r=.006, seg=2, wobble=.0015)
    if cap:
        with on(axis, c, (a0 + a1) / 2, face, y): soft(cap, 0, -.02, h, a1 - a0, .055, .05, r=.012, cuts=2, wobble=.002)

def twigged(c, r, n, root, size=.082):
    """A crown one looks into from close by: twigs run from the bough into the crown and every leaf sits on one, with its foot on the wood."""
    C, A = T(*c), T(*root); C, A = V(C), V(A); feet = []
    for i in range(16):
        a = i * 2.39996; q = 1 - 2 * (i + .5) / 16; s = math.sqrt(1 - q * q); e = C + V((math.cos(a) * s * r[0], math.sin(a) * s * r[1], q * r[2])) * R(.8, .98)
        m = A.lerp(e, .5) + V((R(-.03, .03), R(-.03, .03), R(.01, .05))); tube("tw", [A, m, e], .0062, M["bark"], res=5, resample=3, radii=[1.5, .9, .3])
        def at_(t, A=A, m=m, e=e): return A * ((1 - t) * (1 - 2 * t)) + m * (4 * t * (1 - t)) + e * (t * (2 * t - 1))
        feet += [(at_(t), (e - A).normalized()) for t in (.45, .52, .59, .66, .73, .8, .87, .94, 1)]
        for t, k in ((.5, 1), (.68, -1), (.84, 1)):
            b = at_(t); d = (e - A).normalized(); w = d.cross(V((0, 0, 1))).normalized() * k; f = b + (d * .5 + w + V((0, 0, R(-.4, .5)))).normalized() * R(.1, .17); tube("tw", [b, f], .0036, M["bark"], res=4, resample=1, radii=[1, .4])
            feet += [(b.lerp(f, u), (f - b).normalized()) for u in (.35, .55, .75, .9, 1)]
    for k, mat in enumerate(("maple0", "maple1", "maple2")):
        def leaf(bm):
            for _ in range(int(n * (.45, .35, .2)[k])):
                p, d = build.random.choice(feet); g = lambda: build.random.uniform(-1, 1); a = (d * .5 + V((g(), g(), g() * .6 - .25))).normalized(); b = a.cross(V((g() * .4, g() * .4, 1))).normalized(); nn = b.cross(a); nn = -nn if nn.z < 0 else nn; b = nn.cross(a) if False else b
                s = size * build.random.uniform(.6, 1.15); w = s * .32
                v = [bm.verts.new(x) for x in (p, p + a * s * .42 + b * w - nn * s * .05, p + a * s - nn * s * .16, p + a * s * .42 - b * w - nn * s * .05, p + a * s * .46 + nn * s * .05)]
                for e_ in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)):
                    fc = bm.faces.new([v[i] for i in e_]); fc.normal_update()
                    if fc.normal.dot(p - C) < 0: fc.normal_flip()
        put(_bm("lv", leaf), M[mat])

def eaves(x0, x1, z, y, run=.8, face="+z", mat="tile"):
    """Tiled apron outside, under a window: what one sees when looking down."""
    build.LOD[0] = 1.25
    with unit((x0 + x1) / 2, z, face, y - run * .55): build.tiles(x1 - x0, run, run * .5, M[mat], M["dark"])
    build.LOD[0] = 1

# ------------------------------------------------------------------ things
def ball(mat, x, y, z, r, sz=1, seg=16, rot=(0, 0, 0)):
    n = max(5, seg // 2); return lathe("bl", [(r * math.sin(math.pi * k / n), -r * sz * math.cos(math.pi * k / n)) for k in range(n + 1)], m_(mat), (x, y, z), rot, seg=seg, wobble=0)
def turned(mat, prof, x=0, y=0, z=0, seg=22, rot=(0, 0, 0), cap=True, wob=.001):
    ob = lathe("tn", prof, m_(mat), (x, y, z), rot, seg=seg, cap=cap, wobble=wob)
    if not cap:            # an open shape has no inside to go by: turn it outward, a flat one upward
        k = sum((q.normal.x * q.center.x + q.normal.y * q.center.y) * q.area for q in ob.data.polygons)
        if abs(k) < .06 * sum(q.area * math.hypot(q.center.x, q.center.y) for q in ob.data.polygons): k = sum(q.normal.z * q.area for q in ob.data.polygons)
        if k < 0: ob.data.flip_normals()
    return ob
def books(x, y, z, n, rz=0, upright=False, seed=0):
    """Local frame. A pile, or a row leaning a little."""
    rnd = random.Random(seed + 7); c = ("verm", "teal", "gold", "plum", "navy", "jade", "coral", "cream")
    with at(x, y, z, rz=rz):
        o = 0
        for k in range(n):
            h = rnd.uniform(.022, .042); m = c[rnd.randrange(8)]; L = rnd.uniform(.17, .23)
            if upright:
                with at(o + h / 2, 0, 0, ry=rnd.choice((0, 0, 4, -3))): soft(m, 0, 0, L / 2, h, .145, L, r=.004, seg=2, wobble=0); lb("paper", 0, .004, L / 2, h - .01, .142, L + .002, bevel=0, wobble=0); lb("gold", 0, -.0735, L * .72, h * .72, .002, .02, bevel=0, wobble=0)
                o += h + .003
            else:
                with at(rnd.uniform(-.012, .012), 0, o + h / 2, rz=rnd.uniform(-15, 15)): soft(m, 0, 0, 0, L, .15, h, r=.004, seg=2, wobble=0); lb("paper", 0, -.003, 0, L - .008, .15, h - .01, bevel=0, wobble=0)
                o += h
def shelf(x, z, w, d=.18, mat="pale", bracket="iron"):
    """Wall shelf in a wall frame, top at z."""
    soft(mat, x, -d / 2, z - .015, w, d, .03, r=.009, cuts=1)
    for s in (-1, 1): tube("br", [(x + s * w * .38, -d * .85, z - .03), (x + s * w * .38, -d * .5, z - .06), (x + s * w * .38, -.006, z - .15)], .008, M[bracket], res=4)
def pot(mat, x, y, z, r=.07, h=.12, plant=None, n=160, earth=True, rim=True):
    turned(mat, [(0, 0), (r * .68, 0), (r * .95, h * .82), (r * 1.08, h * .84), (r * 1.08, h), (r * .92, h), (r * .88, h * .86), (0, h * .86)], x, y, z)
    if earth: turned("earth", [(0, h * .89), (r * .55, h * .9), (r * .9, h * .87)], x, y, z, seg=14, cap=False, wob=.004)
    if plant: foliage(r * plant, (M["leaf0"], M["leaf1"], M["leaf2"]), n, r * .5, (x, y, z + h + r * plant * .55))
def jar(mat, lid, x, y, z, r=.045, h=.12, tag=None):
    turned(mat, [(0, 0), (r * .92, 0), (r, h * .08), (r, h * .7), (r * .74, h * .82), (r * .74, h * .86), (0, h * .86)], x, y, z); turned(lid, [(0, h * .84), (r * .82, h * .84), (r * .82, h * .98), (0, h)], x, y, z, seg=18)
    if tag: lb("paper", x, y - r * 1.0, z + h * .4, r * 1.1, .006, h * .34, bevel=0, wobble=0); text("jt", tag, YUJI, h * .24, "ink", (x, y - r * 1.0 - .005, z + h * .4))
def hung(x, y, z, r, h, mat="lampM", label=None, cord=.2, energy=14, color="ffcc94", rad=.1):
    """Paper lantern by its middle, three.js coordinates, with its light."""
    old = set(bpy.data.objects); lantern(r, h, M[mat], M["ink"], T(x, y - h / 2, z), label, M["ink"], cord)
    for o in set(bpy.data.objects) - old:
        if o.name.startswith("ll"): d = o.modifiers.new("d", "DECIMATE"); d.ratio = .3          # brush lettering is far too fine for its size
    if energy: light("lt", "POINT", T(x, y - h / 2 - .1, z), energy, color, rad)
def fairy(p, q, n=8, sag=.16, mats=("lampM", "redlamp", "lampM"), r=.022):
    """String of small bulbs between two points (three.js)."""
    pts = [V(p).lerp(V(q), k / 12) - V((0, sag * math.sin(math.pi * k / 12), 0)) for k in range(13)]
    tube("fs", [T(*v) for v in pts], .0045, M["ink"], res=4)
    for i in range(n):
        v = V(p).lerp(V(q), (i + .5) / n) - V((0, sag * math.sin(math.pi * (i + .5) / n), 0)); turned(mats[i % len(mats)], [(0, -.055), (r * .7, -.048), (r, -.03), (r * .6, -.01), (0, -.008)], *T(*v), seg=10, wob=0)
def cloth(mat, w, h, folds=5, amp=.02, gather=1.0, y=0, stripes=()):
    """Hanging cloth, top edge at local z 0, centred on x. stripes: (from, to, material) in 0..1 of the height."""
    nx, ny = max(10, folds * 5), 14; ms = [mat] + [s[2] for s in stripes]; ph = R(0, 6)
    def f(bm):
        g = [[bm.verts.new(((i / nx - .5) * w * (gather + (1 - gather) * j / ny), y + math.sin(i / nx * folds * 2 * math.pi + ph) * amp * (.5 + .5 * j / ny) - .01 * j / ny, -h * j / ny - .012 * math.sin(i / nx * math.pi) * j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
        for j in range(ny):
            for i in range(nx):
                q = bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1])); q.smooth = True
                for k, (a, b, _) in enumerate(stripes):
                    if a <= (j + .5) / ny <= b: q.material_index = k + 1
        bm.loops.layers.uv.new("UVMap"); bm.normal_update()
    ob = put(_bm("cl", f), None); [ob.data.materials.append(M[k]) for k in ms]; so = ob.modifiers.new("s", "SOLIDIFY"); so.thickness = .006; so.offset = 0; return ob
def picture(w, h, frame="dark", mat="paper"):
    soft(frame, 0, -.012, 0, w + .06, .026, h + .06, r=.008); lb(mat, 0, -.026, 0, w, .004, h, bevel=0, wobble=.001)
def patch(mat, pts, y): return put(_bm("pt", lambda bm: bm.faces.new([bm.verts.new((a, y, b)) for a, b in pts])), m_(mat))
def oval(mat, x, z, rx, rz, y, n=18): return patch(mat, [(x + rx * math.cos(2 * math.pi * k / n), z + rz * math.sin(2 * math.pi * k / n)) for k in range(n)], y)
def tri3(mat, *pts): return put(_bm("t3", lambda bm: bm.faces.new([bm.verts.new(p) for p in pts])), m_(mat))
def cushion(mat, x, z, y, w=.46, h=.07, trim="gold"):
    """Flat floor cushion, three.js coordinates."""
    ob = soft(mat, *T(x, y + h / 2, z), w, w, h, r=h * .48, seg=4, wobble=.006, cuts=3); turned(trim, [(0, 0), (.018, .002), (0, .008)], *T(x, y + h - .003, z), seg=10)
    for a in (-1, 1):
        for b in (-1, 1): tube("ts", [T(x + a * w * .47, y + h * .5, z + b * w * .47), T(x + a * w * .53, y + .01, z + b * w * .53)], .006, M[trim], res=4)
def oillamp(x, y, z, k=1.0, mat="shade", body="copper"):
    with at(x, y, z):
        turned(body, [(0, 0), (.055 * k, 0), (.05 * k, .012 * k), (.02 * k, .03 * k), (.05 * k, .055 * k), (.056 * k, .085 * k), (.022 * k, .105 * k), (.026 * k, .118 * k), (0, .118 * k)]); turned(mat, [(.026 * k, .115 * k), (.038 * k, .127 * k), (.047 * k, .145 * k), (.051 * k, .165 * k), (.049 * k, .187 * k), (.042 * k, .21 * k), (.034 * k, .235 * k), (.029 * k, .26 * k), (.027 * k, .285 * k)], cap=False, seg=30)
def moss(x, y, z, rx, rz, h, mat="moss"):
    def f(bm):
        bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
        for v in bm.verts:
            n = 1 + .22 * noise.noise(v.co * 2.6 + V((x * 9, z * 9, 0))); v.co = V((v.co.x * rx * n, v.co.y * rz * n, max(-.02, v.co.z * h * n)))
        for q in bm.faces: q.smooth = True
    return put(_bm("ms", f), M[mat], T(x, y, z))
def blocker(x, y, z, sx, sy, sz):
    b = box("hb", (sx, sz, sy), M["dark"], T(x, y, z), bevel=0, wobble=0); b.pop("bake", None); return b

# ------------------------------------------------------------------ the stair
WX, WZ, CX, CZ = 1.35, 1.42, .5, .57; TOPY = 10.75
SIDES = {"N": ((.5, 1.42), 180, 1.0), "W": ((-1.35, .57), -90, 1.14), "S": ((-.5, -1.42), 0, 1.0), "E": ((1.35, -.57), 90, 1.14)}
FL = [("N", 0, .4), ("W", .4, .8), ("S", .8, 1.6), ("E", 1.6, 2.4), ("N", 2.4, 3.0), ("W", 3.0, 3.6), ("S", 3.6, 4.2), ("E", 4.2, 4.8), ("N", 4.8, 5.4), ("W", 5.4, 6.0), ("S", 6.0, 6.6), ("E", 6.6, 7.2), ("N", 7.2, 7.8), ("W", 7.8, 8.4)]
SDOOR = {"post": .8, "garden": 3.6, "tea": 6.0, "lookout": 8.4}; EDOOR = {"lost": 4.2, "weaving": 6.6}; WS = 2.4
SX, EZ, GZ = -.925, .995, -.995
WWIN = [(1.85, 2.55), (4.55, 5.25), (6.95, 7.65), (9.3, 10.0)]; NWIN = [(3.95, 4.65), (6.35, 7.05), (8.75, 9.45)]
NAMES = {"post": ("夜の郵便", "verm", "verm"), "garden": ("苔の庭", "leaf1", "jade"), "tea": ("お茶の間", "rust", "rust"), "lookout": ("星見台", "indigo", "indigo"), "lost": ("わすれもの", "violet", "navy"), "weaving": ("はたおり", "plum", "verm"), "workshop": ("なおし屋", "dteal", "dteal")}

WALLS = {}
def flight(side, y0, y1, last):
    (bx, by), rz, L = SIDES[side]; n = round((y1 - y0) / .2); k = L / n; W = .85
    with at(bx, by, 0, rz=rz):
        for i in range(n):
            s = (i + .5) * k; y = y0 + (i + 1) * .2; e = s + k if i < n - 1 else L
            soft("tread", (s + e) / 2 - .014, W / 2, y - .018, e - s + .04, W + .02, .04, r=.012, wobble=.0025, cuts=3)
            soft("riser", s + .008, W / 2, y - .115, .022, W - .02, .168, r=.004, seg=1, wobble=.001, cuts=1)
        # the corner it arrives on
        m = 4
        for i in range(m): soft("tread", L + (i + .5) * .85 / m, W / 2, y1 - .02 + R(-.002, .002), .85 / m - .006, W + .02, .044, r=.008, seg=2, wobble=.002, cuts=2)
        # underside and the two cheeks
        a = -math.degrees(math.atan2(y1 - y0 - .0, L)); H = math.hypot(L, y1 - y0)
        for i in range(4): soft("dark", L / 2, (i + .5) * W / 4, (y0 + y1) / 2 - .16, H + .05, W / 4 - .008, .025, r=.005, seg=1, rot=(0, a, 0), wobble=.002)
        soft("dark", L + .425, W / 2, y1 - .075, .85, W, .05, r=.006, seg=1)
        for yy, t in ((W + .012, .05), (.012, .03)): soft("wood", L / 2, yy, (y0 + y1) / 2 - .035, H + .06, t, .25, r=.01, rot=(0, a, 0), wobble=.003, cuts=3)
        soft("wood", L + .425, W + .012, y1 - .06, .87, .05, .15, r=.01, cuts=1) if False else None
        # rail on the well side
        for h, r_ in ((.88, .022), (.46, .012)): tube("rl", [(-.02, W + .03, y0 + h + .02), (L / 2, W + .03 + R(-.01, .01), (y0 + y1) / 2 + h + R(-.012, .012)), (L + .02, W + .03, y1 + h + .02)], r_, M["pale" if h > .5 else "wood"], res=10)
        for i in range(5): s = (i + .5) * L / 5; y = y0 + (y1 - y0) * s / L; tube("bs", [(s, W + .03, y - .06), (s + R(-.02, .02), W + .03 + R(-.006, .006), y + .45), (s + R(-.012, .012), W + .03, y + .87)], .0105, M["wood"], res=6, resample=3)
        # panelling that climbs with the stair, its cap worn by hands
        nb = 6
        for i in range(nb): s = (i + .5) * L / nb; y = y0 + (y1 - y0) * s / L; soft("wood" if i % 3 else "dark", s, .012, y + .35, L / nb - .008, .022, .98, r=.005, seg=2, wobble=.001)
        soft("pale", L / 2, .018, (y0 + y1) / 2 + .87, H + .02, .067, .052, r=.012, rot=(0, a, 0), wobble=.003, cuts=3)
        w0, w1, m = WALLS[side], (y1 - y0) / L, build._stack[-1]; c = .87; print("INFO slot", tight.slot(w0, m @ V((.01, .024, y0 + c + w1 * .01)), m @ V((L - .01, .024, y1 + c - w1 * .01)), .0265, m.to_3x3() @ V((0, 1, 0))), flush=True)

def corner_panel(side, start, y, h=.87):
    """Panelling on the flat corner parts. start: the first corner of that side's wall, else the last."""
    (bx, by), rz, L = SIDES[side]
    with at(bx, by, y, rz=rz):
        o = -.85 if start else L
        for i in range(5): soft("wood" if i % 3 else "dark", o + (i + .5) * .17, .012, h / 2, .162, .022, h, r=.005, seg=2, wobble=.001)
        soft("pale", o + .425, .024, h, .85, .055, .052, r=.012, wobble=.002, cuts=1)

def stair():
    CAP[:] = [1, 1]
    sholes = [(SX - DW / 2, SX + DW / 2, y, y + DH) for y in SDOOR.values()]; eholes = [(EZ - DW / 2, EZ + DW / 2, y, y + DH) for y in EDOOR.values()] + [(GZ - DW / 2, GZ + DW / 2, WS, WS + DH), (GZ - .36, GZ + .36, 0, 1.9)]
    WALLS["S"] = wall("plaster", "z", WZ, -WX, WX, -.05, TOPY, -1, sholes); WALLS["E"] = wall("plaster", "x", WX, -WZ, WZ, -.05, TOPY, -1, eholes)
    WALLS["W"] = wall("plaster", "x", -WX, -WZ, WZ, -.05, TOPY, 1, [(-.28, .28, a, b) for a, b in WWIN]); WALLS["N"] = wall("plaster", "z", -WZ, -WX, WX, -.05, TOPY, 1, [(-.3, .3, a, b) for a, b in NWIN])
    # the back of the east wall, towards the vestibule: without it the cut edge of the doorway stood in the air as a pale frame
    wall("plaster", "x", WX + .1, -WZ, -.5, -.05, 2.42, 1, [(GZ - .36, GZ + .36, 0, 1.9)], reveal=.02)
    for z in (-1, 1): B("dark", WX + .05, .95, GZ + z * .352, .16, 1.9, .03, bevel=.004)
    B("dark", WX + .05, 1.888, GZ, .16, .03, .72, bevel=.004)
    with on("x", WX + .1, GZ, 1, 0):
        for z in (-1, 1): soft("dark", z * .385, -.012, .97, .07, .05, 1.94, r=.012, cuts=2)
        soft("dark", 0, -.016, 1.945, .9, .065, .09, r=.014, cuts=2)
    for a, b in WWIN: sash("x", -WX, 1, -.28, .28, a, b, 2, 3)
    for a, b in NWIN: sash("z", -WZ, 1, -.3, .3, a, b, 3, 2)
    boards("floorx", -WX, WX + .8, -WZ, WZ, 0, "x")
    for i, (s, a, b) in enumerate(FL): flight(s, a, b, i == len(FL) - 1)
    # panels in the corners that never get a door
    for y in (.4, 3.0, 5.4, 7.8): corner_panel("N", False, y); corner_panel("W", True, y)
    for y in (3.6, 6.0, 8.4, .8): corner_panel("W", False, y)
    for y in (1.6, 4.2, 6.6): corner_panel("S", False, y)
    for y in (4.8, 7.2, 2.4): corner_panel("N", True, y)
    corner_panel("E", False, 4.8); corner_panel("E", False, 7.2); corner_panel("E", True, 1.6); corner_panel("N", True, 0)
    # the last landing is closed with a rail over the well and towards the south flight that is not there
    with at(-.5, -1.42, 8.4):
        for h, r_ in ((.88, .024), (.46, .013)): tube("rl", [(.02, 0, h), (.02, .42, h + .01), (.02, .88, h)], r_, M["pale" if h > .5 else "wood"], res=10)
        for i in range(5): tube("bs", [(.02, .08 + i * .18, -.03), (.02 + R(-.01, .01), .08 + i * .18, .45), (.02, .08 + i * .18, .88)], .0105, M["wood"], res=6, resample=3)
        soft("wood", .02, .43, -.06, .06, .9, .16, r=.012)
    # four old trunks carry everything
    for x in (-CX, CX):
        for z in (-CZ, CZ):
            pts = [T(x + .035 * math.sin(k * 1.7 + x * 5) * (0 < k < 7), k * TOPY / 7, z + .03 * math.cos(k * 1.3 + z * 4) * (0 < k < 7)) for k in range(8)]
            tube("tr", pts, .058, M["bark"], res=20, resample=5, radii=[1.15, 1, .98, 1.02, .95, .97, .94, .9])
            for k in range(4): lathe("rg", [(.062, 0), (.07, .012), (.07, .03), (.062, .042)], M["straw"], T(x, 1.9 + k * 2.4 + R(-.2, .2), z), seg=14, cap=False)
    for x, z in ((-WX + .05, -WZ + .05), (WX - .05, -WZ + .05), (-WX + .05, WZ - .05), (WX - .05, WZ - .05)): soft("dark", *T(x, TOPY / 2, z), .12, .12, TOPY, r=.018, wobble=.006, cuts=5)
    for y in (2.25, 4.65, 7.05, 9.45): pass
    # roof: four slopes of boards to a crooked king post
    apex = V((.1, 11.75, .05))
    for (x0, z0), (x1, z1) in (((-WX, -WZ), (WX, -WZ)), ((WX, -WZ), (WX, WZ)), ((WX, WZ), (-WX, WZ)), ((-WX, WZ), (-WX, -WZ))):
        n = 6; a, b = V((x0, TOPY, z0)), V((x1, TOPY, z1))
        for i in range(n):
            q = [a.lerp(b, (i + .03) / n), a.lerp(b, (i + .97) / n), apex]
            def f(bm, q=q):
                fc = bm.faces.new([bm.verts.new(T(*v)) for v in q]); fc.normal_update()
                if fc.normal.z > 0: fc.normal_flip()
            o = put(_bm("rf", f), M["wood" if i % 2 else "dark"])
        beam3((x0 * .97, TOPY - .03, z0 * .97), tuple(apex - V((0, .08, 0))), .1)
        beam3((x0, TOPY - .02, z0), (x1, TOPY - .02, z1), .13)
    top = V((.1, 11.80, .05)); c4 = [V((a * (WX + .03), TOPY + .04, b * (WZ + .03))) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for k in range(4): tri3("dark", T(*c4[k]), T(*c4[(k + 1) % 4]), T(*top))         # behind the cracks
    blocker(0, 12.2, 0, 4, .05, 4)
    # ---- the well: one long red rope, everything on it was tied there by somebody
    tube("rope", [T(.02 * math.sin(k), .9 + k * 1.35, .02 * math.cos(k * 1.7)) for k in range(9)], .013, M["verm"], res=8, resample=5)
    for i, (y, r, h, m, t, e) in enumerate(((1.55, .15, .32, "lampM", "宿", 15), (3.35, .12, .22, "redlamp", None, 12), (5.0, .17, .36, "lampM", "夜", 17), (6.75, .12, .22, "greenlamp", None, 10), (8.2, .15, .34, "lampM", "灯", 16), (9.75, .13, .24, "redlamp", None, 14))):
        hung(.0, y, .0, r, h, m, t, .1, e * 2.1, ("ffcc94", "ffb078", "ffcf98", "e4d890", "ffcf98", "ffbc88")[i])
    for y, m in ((2.35, "gold"), (4.25, "coral"), (5.95, "teal"), (7.55, "gold"), (9.0, "coral")):       # bells, a star, wooden fish, knots
        turned("brass", [(0, .075), (.018, .072), (.034, .05), (.042, 0), (.036, 0), (0, .04)], *T(0, y - .1, 0)); ball(m, *T(0, y + .09, 0), .032, seg=14)
        for s in (-1, 1): soft(m, *T(s * .07, y + .13, 0), .1, .012, .05, r=.005, rot=(0, s * 25, 0))
    flightside()

def flightside():
    """What people left on the way up. One small story on each turn, always outside the walking line."""
    def nw(y): return unit(-WX, -.99, "+x", y)        # on the west wall at the north-west corner
    def wn(y): return unit(-.92, -WZ, "+z", y)        # on the north wall at the same corner
    # turn 1: shoes, a coat rack, a height chart of the tower
    with nw(.4):
        soft("wood", 0, -.012, 1.5, .62, .03, .09, r=.01)
        for i, (m, h) in enumerate((("indigo", .62), (None, 0), ("coral", .5))):
            x = -.2 + i * .2; tube("hk", [(x, -.02, 1.5), (x, -.075, 1.48), (x, -.085, 1.52)], .007, M["iron"], res=6)
            if m:
                with at(x, -.075, 1.5): cloth(m, .24, h, 3, .02, .3)
        turned("straw", [(.16, -.045), (.1, -.01), (.03, .02), (0, .024)], 0, -.07, 1.49, 24, (78, 0, 0), cap=False)
    with wn(.4):
        with at(0, -.0, 1.42, ry=-3): picture(.36, .46); tower_drawing(0, -.03, -.18, .8)
    with unit(.0, -WZ, "+z", .2):
        shelf(.05, 1.35, .5, .14); [turned(m, [(0, 0), (.026, 0), (.036, .03), (.037, .07), (.032, .07), (0, .02)], x, -.07, 1.35) for m, x in (("teal", -.1), ("verm", .02))]; pot("clay", .2, -.07, 1.35, .045, .07, 1.3, 60)
    # turn 2: clocks that disagree; a cat bed nobody admits to
    with nw(3.0):
        for x, z, r, m in ((-.2, 1.55, .15, "verm"), (.17, 1.72, .11, "dteal"), (.2, 1.38, .13, "honeyw")): clock(x, z, r, m, R(0, 360))
    with wn(3.0):
        shelf(0, 1.2, .62, .17); books(-.27, -.085, 1.2, 7, upright=True, seed=3); turned("jade", [(0, 0), (.03, 0), (.05, .05), (.03, .1), (.016, .12), (.02, .14), (0, .13)], .18, -.08, 1.2)
        for k in range(3): tube("sp", [(.18, -.08, 1.33), (.18 + (k - 1) * .04, -.09, 1.45), (.18 + (k - 1) * .09, -.1, 1.55)], .004, M["bark"], res=4); [ball("coral", .18 + (k - 1) * .03 * q, -.095, 1.36 + q * .06, .011, seg=8) for q in (1, 2, 3)]
    # turn 3: kites and masks
    with nw(5.4):
        with at(0, -.03, 1.62, ry=8):
            patch("paper", [(-.2, -.26), (.2, -.26), (.2, .26), (-.2, .26)], -.0); oval("verm", 0, .06, .12, .12, -.003); [lb("indigo", 0, -.004, -.14 - k * .045, .36, .002, .02, bevel=0, wobble=.004, cuts=2) for k in range(2)]
            for s in (-1, 1): tube("kt", [(s * .15, -.004, -.26), (s * .17, -.02, -.5), (s * .1, -.02, -.72)], .006, M["verm"], res=4)
            for a, b in (((-.2, -.26), (.2, .26)), ((-.2, .26), (.2, -.26))): tube("kb", [(a[0], .004, a[1]), (b[0], .004, b[1])], .005, M["pale"], res=4)
    with wn(5.4):
        for x, z, m in ((-.17, 1.5, "white"), (.17, 1.62, "verm")): mask(x, z, m)
    # turn 4: star charts for those who go right to the top
    with nw(7.8):
        with at(0, 0, 1.5, ry=2):
            picture(.5, .4, "dark", "night")
            for k in range(26): a = k * 2.4; r = .035 * math.sqrt(k); oval("gold", r * math.cos(a) * 1.15, r * math.sin(a) * .95, .005 + .003 * (k % 3 == 0), .005 + .003 * (k % 3 == 0), -.031, 6)
            tube("cs", [(-.14, -.031, .05), (-.05, -.031, .1), (.03, -.031, .04), (.12, -.031, .09)], .0022, M["cream"], res=4)
    with wn(7.8):
        shelf(0, 1.25, .58, .16); oillamp(-.17, -.08, 1.25, .8); books(.12, -.08, 1.25, 4, 10, seed=9)
    # window sills
    for y, k in ((1.77, 0), (4.47, 1), (6.87, 2), (9.22, 3)):
        with unit(-WX, 0, "+x", y):
            if k == 0: pot("clay", -.13, -.07, .02, .05, .08, 1.4, 90); ball("stone", .1, -.07, .045, .03, .6)
            if k == 1: turned("teal", [(0, 0), (.03, 0), (.036, .06), (.014, .1), (.014, .13), (0, .13)], .14, -.07, .02); turned("clay", [(0, 0), (.028, 0), (.03, .05), (.012, .08), (.012, .1), (0, .1)], .06, -.07, .02)
            if k == 2: pot("jade", .12, -.07, .02, .05, .08, 1.5, 90)
            if k == 3: turned("brass", [(0, 0), (.05, 0), (.05, .01), (.01, .016), (.01, .05), (.016, .055), (0, .06)], -.1, -.07, .02); turned("cream", [(0, .055), (.012, .055), (.011, .12), (0, .125)], -.1, -.07, .02, seg=10)
    for y, k in ((3.87, 0), (6.27, 1), (8.67, 2)):
        with unit(0, -WZ, "+z", y):
            if k == 0: books(-.12, -.07, .02, 3, 8, seed=4); pot("clay", .16, -.07, .02, .045, .07, 1.4, 80)
            if k == 1: [ball(("coral", "gold", "coral")[i], .06 + i * .062, -.07, .05, .03, .85) for i in range(3)]
            if k == 2: turned("dteal", [(0, 0), (.04, 0), (.05, .04), (.03, .09), (.034, .1), (0, .1)], .14, -.07, .02)
    # things on the treads' wall side: umbrella in a jar at the foot, a stack of books, a lantern
    with at(*T(-1.17, .4, -1.24)): pass
    # south and east straight parts: pennants from station towns, a framed photograph, a broom, a ladder
    with unit(.05, WZ, "-z", 1.2):
        for i, (m, t) in enumerate((("verm", "港"), ("dteal", "山"), ("gold", "灯"))):
            with at(.3 - i * .27, -.012, 1.55 - .1 * i, ry=4 * (i - 1)): patch(m, [(-.09, .11), (-.09, -.2), (.0, -.12), (.09, -.2), (.09, .11)], 0); text("pn", t, YUJI, .11, "cream" if m != "gold" else "ink", (0, -.004, .02)); tube("pr", [(-.1, -.003, .11), (.1, -.003, .11)], .006, M["wood"], res=4)
    with unit(.05, WZ, "-z", 3.95):
        for x, z, w, h in ((.2, 1.6, .2, .26), (-.05, 1.72, .16, .16), (-.27, 1.55, .2, .24)):
            with at(x, 0, z, ry=R(-4, 4)): picture(w, h, "honeyw"); oval("wood", 0, h * .1, w * .16, w * .19, -.0335); patch("indigo", [(-w * .3, -h * .5), (w * .3, -h * .5), (w * .2, -h * .12), (-w * .2, -h * .12)], -.031)
    with unit(.05, WZ, "-z", 6.3):
        with at(0, -.04, 1.55): [tube("fn", [(0, 0, 0), (.22 * math.cos(math.radians(20 + k * 14)), 0, .3 * math.sin(math.radians(20 + k * 14)))], .004, M["wood"], res=4) for k in range(11)]; put(_bm("fan", lambda bm: [bm.faces.new((bm.verts.new((.1 * math.cos(a), .003, .1 * math.sin(a))), bm.verts.new((.3 * math.cos(a), .003, .3 * math.sin(a))), bm.verts.new((.3 * math.cos(b), .003, .3 * math.sin(b))), bm.verts.new((.1 * math.cos(b), .003, .1 * math.sin(b))))) for a, b in [(math.radians(20 + k * 14), math.radians(34 + k * 14)) for k in range(10)]]), M["coral"])
    for y in (1.9, 4.5, 6.9):
        with unit(WX, 0, "-x", y):
            if y < 2: 
                with at(0, 0, 1.45, ry=-2): picture(.42, .32, "dark"); patch("dteal", [(-.2, -.15), (.2, -.15), (.2, -.02), (.05, .06), (-.08, .0), (-.2, .07)], -.031); oval("gold", .1, .08, .035, .035, -.034)
            elif y < 5: clock(.05, 1.6, .13, "coral", 40); shelf(.05, 1.3, .4, .12); [ball(m, -.06 + i * .09, -.06, 1.33, .03, seg=12) for i, m in enumerate(("verm", "gold", "jade"))]
            else:
                with at(0, -.03, 1.6): cloth("indigo", .5, .5, 4, .012, 1, stripes=((.45, .6, "cream"), (.72, .78, "cream")))
                tube("cr", [(-.29, -.03, 1.605), (.29, -.03, 1.605)], .009, M["pale"], res=6)
    wall("plaster", "x", 2.1, GZ - .425, GZ + .425, 0, 2.3, -1, [(GZ - .345, GZ + .375, 0, DH)], reveal=.03)
    # vestibule: low boards, a lamp and slippers
    wall("plaster", "z", GZ - .425, WX, 2.1, 0, 2.3, 1); wall("plaster", "z", GZ + .425, WX, 2.1, 0, 2.3, -1); boards("dark", WX, 2.14, GZ - .425, GZ + .425, 2.28, "z", .17, -.03)
    with unit(1.74, GZ - .42, "+z"): dado_local(.72); lb("shade", 0, -.045, 1.5, .1, .06, .17, bevel=.005); [soft("dark", 0, -.05, 1.5 + s * .095, .13, .09, .018, r=.004) for s in (-1, 1)]
    with unit(1.74, GZ + .42, "-z"): dado_local(.72); 
    with unit(1.74, GZ + .42, "-z"), at(0, -.014, 1.3, ry=-1.5):      # a brushed board on two nails, like every other sign
        soft("honeyw", 0, 0, 0, .43, .02, .115, r=.006); text("vs", "足もと注意", YUJI, .068, "ink", (0, -.0112, 0)); [turned("iron", [(0, 0), (.006, 0), (.005, .003), (0, .004)], s * .195, -.0102, 0, 10, (90, 0, 0)) for s in (-1, 1)]
    light("ves", "POINT", T(1.74, 1.5, GZ - .2), 4, "ffcf98", .05)
    for y in (2.2, 4.4, 6.0, 7.5, 9.0, 10.3): light("fill", "POINT", T(R(-.2, .2), y, R(-.2, .2)), 9, "ffd6a8", .35)
    for k, (a, b) in enumerate(WWIN): light("mw", "AREA", T(-WX - .9, (a + b) / 2 + .3, 0), 11, "8fb2ee", .6, "cool", (0, -90, 0), .7)
    for a, b in NWIN: light("mn", "AREA", T(0, (a + b) / 2 + .3, -WZ - .9), 10, "8fb2ee", .6, "cool", (90, 0, 180), .7)

def dado_local(w, h=.8):
    for i in range(4): soft("wood" if i % 3 else "dark", -w / 2 + (i + .5) * w / 4, -.012, h / 2, w / 4 - .008, .022, h, r=.005, seg=2)
    soft("pale", 0, -.022, h, w, .05, .045, r=.01)
def clock(x, z, r, m, hour):
    turned(m, [(0, 0), (r, 0), (r * 1.03, .02), (r * .96, .05), (r * .84, .055), (r * .82, .04), (0, .04)], x, 0, z, 30, (90, 0, 0)); oval("paper", x, z, r * .8, r * .8, -.0455, 26)
    for k in range(12): a = k * math.pi / 6; lb("ink", x + r * .68 * math.sin(a), -.0485, z + r * .68 * math.cos(a), .006, .002, r * (.16 if k % 3 == 0 else .08), (0, k * 30, 0), bevel=0, wobble=0)
    for d, l, w in ((hour, .42, .012), (hour * 5 + 40, .62, .008)): a = math.radians(d); lb("ink", x + r * l / 2 * math.sin(a), -.051 - w * .15, z + r * l / 2 * math.cos(a), w, .002, r * l, (0, d, 0), bevel=0, wobble=0)
    turned("brass", [(0, 0), (.008, 0), (0, .006)], x, -.052, z, 10, (90, 0, 0))
def mask(x, z, m):
    with at(x, -.02, z):
        lathe("mk", [(.1, 0), (.095, .03), (.06, .06), (0, .07)], M[m], (0, .012, 0), (90, 0, 0), seg=22); 
        if m == "white":
            for s in (-1, 1): put(_bm("er", lambda bm: [bm.faces.new([v[i] for i in f]) for v in [[bm.verts.new(p) for p in ((s * .02, -.02, .08), (s * .095, -.01, .05), (s * .085, -.02, .17), (s * .06, .01, .07))]] for f in ((0, 1, 2), (1, 3, 2), (3, 0, 2))]), M["white"]); tube("ey", [(s * .02, -.063, .012), (s * .045, -.055, .025), (s * .065, -.04, .03)], .005, M["ink"], res=4); tube("wh", [(s * .03, -.062, -.03), (s * .07, -.04, -.025)], .003, M["verm"], res=4)
            ball("ink", 0, -.068, -.02, .009, seg=8)
        else:
            for s in (-1, 1): ball("cream", s * .036, -.05, .02, .02, seg=10); ball("ink", s * .036, -.067, .02, .008, seg=8); tube("hr", [(s * .045, -.02, .07), (s * .07, -.03, .13)], .014, M["gold"], res=8, radii=[1, .15])
            tube("ns", [(0, -.05, .01), (0, -.12, -.005), (0, -.17, 0)], .016, M["verm"], res=8, radii=[1.1, .9, .7])
def tower_drawing(x, y, z, k):
    lb("jade", x, y, z, .3 * k, .002, .012, bevel=0, wobble=.002)
    for i, (w, h, o, m) in enumerate(((.24, .1, 0, "wood"), (.18, .09, .015, "coral"), (.14, .08, -.02, "teal"), (.1, .07, .015, "plum"))):
        zz = z + (.01 + i * .115) * k; lb(m, x + o, y, zz + h / 2 * k, w * k, .002, h * k, bevel=0, wobble=.002); lb("gold", x + o - .03 * k, y - .003, zz + h * .45 * k, .025 * k, .002, .035 * k, bevel=0, wobble=0)
        patch("indigo", [(x + o - w * .65 * k, zz + h * k), (x + o + w * .65 * k, zz + h * k), (x + o + w * .4 * k, zz + (h + .03) * k), (x + o - w * .4 * k, zz + (h + .03) * k)], y - .004)

def entry():
    """Frame round the hole in the passage wall (x 2.05..2.2), and a small leaf standing open in the vestibule."""
    for q, c, f in ((0, 2.2, 1), (1, 2.09, -1)):
        with on("x", c, GZ + .015, f):
            for s in (-1, 1): soft("dark", s * (DW / 2 + .035), -.02, DH / 2, .1, .06, DH + .04, r=.014, cuts=2, wobble=.003)
            soft("dark", 0, -.024, DH + .04, DW + .26, .075, .11, r=.016, cuts=2, wobble=.003)
            if not q:
                with at(0, -.065, DH + .17, rx=-6): soft("pale", 0, 0, 0, .46, .024, .13, r=.01); text("up", "塔へ", YUJI, .095, "ink", (0, -.0185, 0))
    for s in (-1, 1): B("dark", 2.13, DH / 2, GZ + .015 + s * (DW / 2 - .004), .17, DH, .016, bevel=.002)
    B("dark", 2.13, DH - .004, GZ + .015, .17, .016, DW, bevel=.002); soft("pale", *T(2.13, .004, GZ + .015), .2, DW, .026, r=.008)
def leaf_closed():
    for i in range(5): soft("dteal", -DW / 2 + (i + .5) * DW / 5, -.02, DH / 2, DW / 5 - .006, .03, DH - .01, r=.006, wobble=.001)
    for z in (.3, 1.5): soft("dark", 0, -.042, z, DW - .04, .02, .1, r=.006)
    turned("brass", [(0, 0), (.022, 0), (.026, .03), (0, .04)], .27, -.05, .95, 16, (90, 0, 0))
def boarded():
    """The same door before anything has grown: shut, two planks across it, a chalk moon."""
    with on("x", 2.2, GZ + .015, 1):
        leaf_closed()
        for s in (-1, 1): soft("dark", s * (DW / 2 + .035), -.02, DH / 2, .1, .06, DH + .04, r=.014, cuts=2, wobble=.003)
        soft("dark", 0, -.024, DH + .04, DW + .26, .075, .11, r=.016, cuts=2, wobble=.003)
        for z, a in ((1.28, 9), (.72, -7)):
            with at(0, -.075, z, ry=a):
                soft("pale", 0, 0, 0, .94, .024, .15, r=.008, cuts=2, wobble=.003)
                for x in (-.4, -.36, .37, .41): turned("iron", [(0, 0), (.009, 0), (0, .006)], x, -.013, R(-.03, .03), 8, (90, 0, 0))
        for k in range(14): a = math.radians(70 + k * 17); oval("chalk", .0 + .075 * math.cos(a), 1.03 + .075 * math.sin(a), .008, .008, -.0365, 6)

def plugs():
    """A doorway filled with plaster, with a door somebody has drawn on it in chalk. The frame is the real doorway's and covers every edge."""
    for id_, y in [*SDOOR.items(), *EDOOR.items(), ("workshop", WS)]:
        s = id_ in SDOOR; a = SX if s else EZ if id_ in EDOOR else GZ; axis, c = ("z", WZ - .002) if s else ("x", WX - .002)
        wall("plaster", axis, c, a - DW / 2 - .02, a + DW / 2 + .02, y - .01, y + DH + .02, -1, wob=.001)
        with on(axis, c + .002, a, -1, y):
            for q in (-1, 1): soft("dark", q * (DW / 2 + .03), -.018, DH / 2 + .01, .1, .076, DH + .05, r=.014, wobble=.003, cuts=2)
            soft("dark", 0, -.02, DH + .035, DW + .24, .086, .11, r=.016, wobble=.003, cuts=2); soft("wood", 0, -.012, .035, DW, .04, .08, r=.008, wobble=.002, cuts=1)
        with on(axis, c - .006, a, -1, y):
            tint = {"post": "c4452f", "garden": "5f8f4e", "tea": "b0603a", "lookout": "44619a", "lost": "8272ac", "weaving": "a5507e", "workshop": "3f7f80"}[id_]; M["wash_" + id_] = P("wash_" + id_, mix("d0b88e", tint, .5), scale=3, stretch=(1, 1, .3), wear=.5, grime=.2)      # rubbed in with coloured chalk: a door one can see from the stairs
            patch("wash_" + id_, [(-.26, .085), (.262, .085), (.255, .8), (.262, 1.48), (.17, 1.65), (0, 1.7), (-.16, 1.66), (-.255, 1.5), (-.265, .8)], .002)
            for x in (-.13, 0, .13): tube("ck", [(x + R(-.005, .005), 0, .1), (x + R(-.006, .006), 0, .75), (x + R(-.005, .005), 0, 1.12)], .0035, M["chalk"], res=4, resample=5)
            for z in (.32, 1.12, 1.44): tube("ck", [(-.25, -.001, z), (0, -.001, z + R(-.008, .008)), (.25, -.001, z)], .0045, M["chalk"], res=4, resample=5)
            pts = [(-.26, .085), (-.265, .8), (-.255, 1.5), (-.16, 1.66), (0, 1.7), (.17, 1.65), (.262, 1.48), (.255, .8), (.262, .085)]
            tube("ck", [(x + R(-.006, .006), 0, z) for x, z in pts], .0095, M["chalk"], res=4, resample=5); tube("ck", [(x * .97 + R(-.008, .008), -.001, z * .99 + .01) for x, z in pts], .005, M["chalk"], res=4, resample=5)
            tube("kn", [(.17 + .02 * math.cos(k), 0, .86 + .02 * math.sin(k)) for k in range(7)], .008, M["chalk"], res=4)
            text("cm", {"post": "手紙?", "garden": "みどり", "tea": "お茶", "lookout": "ほし", "lost": "だれの?", "weaving": "いと", "workshop": "トントン"}[id_], YUSEI, .11, "chalk", (0, -.006, 1.28))
def split_plugs(ob):
    """The joined, baked plugs back into one mesh per door. A face belongs to a door by wall, height AND place along the wall: by height alone
    the workshop's plug (2.4 up) took the foot of the lost property's (4.2 up) on the same wall, and the other way round."""
    boxes = {k: ("z", SX, y) for k, y in SDOOR.items()}; boxes.update({k: ("x", EZ, y) for k, y in EDOOR.items()}); boxes["workshop"] = ("x", GZ, WS); out, held = [], {}
    key = lambda c: (round(c.x, 4), round(c.y, 4), round(c.z, 4))
    every = [key(f.center) for f in ob.data.polygons]
    for id_, (ax, a, y) in boxes.items():
        o = ob.copy(); o.data = ob.data.copy(); bpy.context.scene.collection.objects.link(o); o.name = "plug_" + id_; o.data.name = "m_plug_" + id_
        # c is in Blender coordinates: along a south wall runs x, along an east wall z = -c.y
        cull(o, lambda c, n: not ((c.x > 1.2) == (ax == "x") and y - .1 < c.z < y + DH + .2 and abs((c.x if ax == "z" else -c.y) - a) <= DW / 2 + .2)); out.append(o)
        held[id_] = [key(f.center) for f in o.data.polygons]; assert held[id_], "plug_" + id_ + " is empty"
    mine = [k for v in held.values() for k in v]
    assert sorted(mine) == sorted(every), f"plugs: {len(mine)} faces shared out of {len(every)}: a face is in two plugs or in none"
    print("INFO plugs", {k: len(v) for k, v in held.items()}, "of", len(every), flush=True)
    bpy.data.objects.remove(ob); return out

# ------------------------------------------------------------------ rooms
def shell(id_, x0, x1, z0, z1, y, h, mat, floor, win=(), wwin=(), ewin=(), nwin=(), door="n", leaf="wood", plate=None, base="dark", ceil=True, top=None):
    """Four walls with their openings, floor, skirting, the door. win: holes in the street wall, given in absolute x/y."""
    n, plate_, leaf_ = NAMES[id_]; t = 1.0 if not top else 9
    d = [(SX if id_ != "workshop" else 5.80, y)] if door == "n" else [(EZ, y)]
    dh = [(a - DW / 2, a + DW / 2, yy, yy + DH) for a, yy in d]; H = y + h + (.1 if top else .05); flat = top; top = flat and (lambda x, z: flat(x, z) + .05)
    wall(mat, "z", z0, x0, x1, y - .02, H, 1, (dh if door == "n" else []) + list(nwin), top=top and (lambda a: top(a, z0)))
    wall(mat, "z", z1, x0, x1, y - .02, H, -1, win, top=top and (lambda a: top(a, z1)))
    wall(mat, "x", x0, z0, z1, y - .02, H, 1, (dh if door == "w" else []) + list(wwin), top=top and (lambda a: top(x0, a)))
    wall(mat, "x", x1, z0, z1, y - .02, H, -1, ewin, top=top and (lambda a: top(x1, a)))
    if door == "n": doorway("z", z0, 1, d[0][0], y, leaf_, plate_, n, slide=1)
    else: doorway("x", x0, 1, EZ, y, leaf_, plate_, n, slide=-1)
    if floor: boards(floor[0], x0, x1, z0, z1, y, floor[1])
    if base:
        a = d[0][0]
        if door == "n": skirt(base, "z", z0, 1, x0, a - DW / 2 - .08, y); skirt(base, "z", z0, 1, a + DW / 2 + .08, x1, y); skirt(base, "x", x0, 1, z0, z1, y)
        else: skirt(base, "x", x0, 1, z0, EZ - DW / 2 - .08, y); skirt(base, "x", x0, 1, EZ + DW / 2 + .08, z1, y); skirt(base, "z", z0, 1, x0, x1, y)
        skirt(base, "x", x1, -1, z0, z1, y); skirt(base, "z", z1, -1, x0, x1, y)
    if door == "n" and id_ != "workshop": wall("wood", "z", 1.415, x0 - .1, -1.40, y - .1, H + .1, -1, nwin, reveal=.05); light("ow", "AREA", T(-2.4, y + 1.7, -.3), 14, "8fb2ee", 1.4, "cool", (90, 0, 0), 1.4)      # its outside, seen from the stair's west windows
    # the dark stair side: stops the sky, lets a little lamplight in
    if door == "n": blocker(d[0][0], y + 1, z0 - .7, 1.1, 3, .04); light("sp", "AREA", T(d[0][0], y + 1.1, z0 - .5), 3, "ffcc94", .6, "warm", (-90, 0, 0), 1.4)
    else: blocker(x0 - .7, y + 1, EZ, .04, 3, 1.1); light("sp", "AREA", T(x0 - .5, y + 1.1, EZ), 3, "ffcc94", .6, "warm", (0, -90, 0), 1.4)
def posts(x0, x1, z0, z1, y, h, mat="dark", t=.12):
    for x in (x0, x1):
        for z in (z0, z1): hh = h(x, z) - y if callable(h) else h; soft(mat, *T(x + (t * .35 if x == x0 else -t * .35), y + hh / 2, z + (t * .35 if z == z0 else -t * .35)), t, t, hh, r=.018, cuts=4, wobble=.006)
def coolwin(x, y, z, face, w, h, e=10, c="8fb2ee"):
    rot = {"+z": (-90, 0, 0), "-z": (90, 0, 0), "+x": (0, -90, 0), "-x": (0, 90, 0)}[face]      # light travels towards `face`; on x walls w is the height
    light("cw", "AREA", T(x, y, z), e, c, w, "cool", rot, h)

# ---- lookout ------------------------------------------------------------------------------------------------
def lookout():
    x0, x1, z0, z1, y, h = -2.70, .30, 1.52, 4.50, 8.4, 2.3; YT, YB = 10.35, 9.20
    shell("lookout", x0, x1, z0, z1, y, h, "night", ("floorw", "z"), [(-2.60, .20, YB, YT)], [(1.62, 4.40, YB, YT)], [(2.75, 4.40, YB, YT)], [(-2.60, -1.50, YB, YT)])
    posts(x0, x1, z0, z1, y, h, "rust")
    # vermilion panelling under the glass, brass-capped
    for ax, c, f, a, b in (("z", z1, -1, x0, x1), ("x", x0, 1, z0, z1), ("x", x1, -1, z0, z1), ("z", z0, 1, x0, -1.42)):
        dado(ax, c, f, a, b, y + .122, .578, ("wood", "dark", "wood"), None, .185)      # stands on the skirting
        with on(ax, c, (a + b) / 2, f, y + .735): soft("honeyw", 0, -.05, 0, b - a, .16, .045, r=.014, cuts=3, wobble=.002); tube("bc", [((a - b) / 2 + .03, -.125, -.03), ((b - a) / 2 - .03, -.125, -.03)], .009, M["brass"], res=6)
    def bars(ax, c, f, a, b, n):
        with on(ax, c, (a + b) / 2, f, (YT + YB) / 2):
            w, hh = b - a, YT - YB
            for i in range(n + 1): soft("wood", w * (i / n - .5), .045, 0, .05 if i in (0, n) else .032, .07, hh, r=.008, seg=2, wobble=.002)
            for z, t in ((hh / 2 - .015, .05), (-hh / 2 + .015, .05), (hh / 2 - .27, .026)): soft("wood", 0, .045, z, w, .065, t, r=.008, seg=2, wobble=.002, cuts=2)
            soft("wood", 0, -.02, hh / 2 + .06, w + .14, .06, .11, r=.014, cuts=2, wobble=.003)
    bars("z", z1, -1, -2.60, .20, 5); bars("x", x0, 1, 1.62, 4.40, 5); bars("x", x1, -1, 2.75, 4.40, 3); bars("z", z0, 1, -2.60, -1.50, 2)
    # a painted night over it: eight-sided little dome, gold stars, a paper moon
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; top = V((cx, 11.75, cz)); H = y + h
    ring = [(x0, z0), (cx, z0), (x1, z0), (x1, cz), (x1, z1), (cx, z1), (x0, z1), (x0, cz)]
    def dm(k, t):
        a, b = ring[k % 8], ring[(k + 1) % 8]; return a, b
    def f(bm):
        rows = 8; n = 32; g = []
        for j in range(rows + 1):
            t = j / rows; row = []
            for i in range(n):
                k = i / n * 8; a, b = ring[int(k)], ring[(int(k) + 1) % 8]; u = k % 1; px, pz = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u; e = math.cos(t * math.pi / 2) ** .8
                row.append(bm.verts.new(T(cx + (px - cx) * e, H + 1.05 * math.sin(t * math.pi / 2) ** 1.1, cz + (pz - cz) * e)))
            g.append(row)
        for j in range(rows):
            for i in range(n):
                q = bm.faces.new((g[j][i], g[j][(i + 1) % n], g[j + 1][(i + 1) % n], g[j + 1][i])); q.smooth = True; q.normal_update()
                if (V(T(cx, H - .3, cz)) - q.calc_center_median()).dot(q.normal) < 0: q.normal_flip()
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001)
    put(_bm("dome", f), M["night"])
    def skyp(a, t, d=.02):
        k = (a / (2 * math.pi) * 8) % 8; p, q = ring[int(k)], ring[(int(k) + 1) % 8]; u = k % 1; e = math.cos(t * math.pi / 2) ** .8; px, pz = p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u
        w = V((cx + (px - cx) * e, H + 1.05 * math.sin(t * math.pi / 2) ** 1.1, cz + (pz - cz) * e)); return w + (V((cx, H - .2, cz)) - w).normalized() * d
    def star(p, r, m="brass", n=5):
        d = (V(T(cx, H - .2, cz)) - V(T(*p))).normalized(); rot = d.to_track_quat("Z", "Y").to_matrix()
        def s(bm):
            o = R(0, 6); c = bm.verts.new(V(T(*p)) + d * r * .25); v = [bm.verts.new(V(T(*p)) + rot @ V((math.cos(o + k * math.pi / n), math.sin(o + k * math.pi / n), 0)) * r * (1 if k % 2 == 0 else .42)) for k in range(2 * n)]
            for k in range(2 * n): bm.faces.new((c, v[k], v[(k + 1) % (2 * n)]))
        put(_bm("st", s), M[m])
    stars = []
    for i in range(110): a, t = 2 * math.pi * ((i * .7549) % 1), .06 + .86 * ((i * .5698) % 1); p = skyp(a, t); star(p, (.03, .042, .064, .026, .036)[i % 5], "starg" if i % 3 else "cream"); stars.append(p)
    con = [skyp(.55 + k * .16, .35 + (.13 if k % 2 else 0) + k * .03, .025) for k in range(7)]; tube("con", [T(*p) for p in con], .005, M["brass"], res=4, resample=1); [star(p, .075, "starg") for p in con]
    for k in range(0, 8, 2): beam3((ring[k][0], H, ring[k][1]), tuple(top - V((0, .06, 0))), .09, "verm") if False else None
    for k in range(4): beam3((ring[k * 2][0], H - .02, ring[k * 2][1]), (ring[(k * 2 + 2) % 8][0], H - .02, ring[(k * 2 + 2) % 8][1]), .13, "rust")
    # an orrery: sun lamp in the middle, brass rings, painted planets
    oy = 10.72
    tube("oc", [T(cx, 11.72, cz), T(cx, oy + .1, cz)], .01, M["brass"], res=6); turned("lampM", [(.115 * (1 + .022 * (k % 2)) * math.sin(math.pi * k / 18), -.115 * math.cos(math.pi * k / 18)) for k in range(19)], *T(cx, oy, cz), seg=44); light("sun", "POINT", T(cx, oy - .24, cz), 36, "ffd296", .12)
    for r, m, a, s, tl in ((.27, "coral", .6, .035, 4), (.42, "dteal", 2.6, .05, -6), (.58, "gold", 4.4, .068, 5), (.74, "jade", 5.6, .045, -4)):
        with at(*T(cx, oy, cz), rx=tl, ry=tl * .7):
            tube("or", [(r * math.cos(k * math.pi / 12), r * math.sin(k * math.pi / 12), 0) for k in range(25)], .006, M["brass"], res=6, resample=2); ball(m, r * math.cos(a), r * math.sin(a), 0, s, seg=18)
            if m == "gold": turned("cream", [(s * 1.35, -.003), (s * 1.85, 0), (s * 1.35, .003)], r * math.cos(a), r * math.sin(a), 0, 26, (18, 12, 0), cap=False)
        tube("ow", [T(cx, oy + .1, cz), T(cx + r * math.cos(tl), oy + .02, cz + r * math.sin(tl))], .003, M["brass"], res=4)
    # telescope on its tripod, eyepiece at (-1.20, 9.75, 3.24), pointing at the street
    ex, ey, ez = -1.20, 9.75, 3.24; hub = V((ex, ey - .13, 3.56))
    for a in (90, 210, 330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube("tl", [T(hub.x + c * .03, hub.y - .04, hub.z + s * .03), T(hub.x + c * .22, y + .01, hub.z + s * .2)], .019, M["wood"], res=10, radii=[1.1, .8]); turned("brass", [(0, 0), (.02, 0), (.016, .06), (0, .06)], *T(hub.x + c * .22, y, hub.z + s * .2), seg=10)
    turned("brass", [(0, -.05), (.035, -.05), (.04, 0), (.022, .03), (.022, .07), (0, .07)], *T(*hub), seg=18)
    with at(*T(ex, ey, ez), rx=90 + 5):          # local Z runs to the street
        prof = [("ink", [(.012, -.02), (.026, -.02), (.03, 0), (.022, .03)]), ("brass", [(.022, .02), (.026, .025), (.026, .16), (.034, .165), (.034, .19), (.03, .195)]), ("dteal", [(.036, .19), (.036, .44)]), ("brass", [(.036, .43), (.05, .435), (.05, .47), (.046, .475)]), ("rust", [(.047, .47), (.049, .80)]), ("brass", [(.049, .79), (.064, .795), (.066, .88), (.058, .885), (.056, .87)]), ("ink", [(.05, .87), (0, .872)])]
        for m, pr in prof: turned(m, pr, seg=24, cap=False)
        turned("brass", [(0, 0), (.016, 0), (.018, .012), (0, .014)], .026, 0, .1, 12, (0, 90, 0)); turned("ink", [(.011, .2), (.011, .36), (0, .36)], 0, .058, 0, 10); [soft("brass", 0, .046, z, .008, .02, .012, r=.002) for z in (.23, .33)]
    # beam with hooks for tomorrow's lanterns
    beam3((x0 + .12, 10.50, 4.20), (x1 - .1, 10.50, 4.20), .075, "honeyw"); [tube("hk", [T(-2.1 + .3 * i, 10.47, 4.2), T(-2.1 + .3 * i, 10.425, 4.2), T(-2.08 + .3 * i, 10.41, 4.2), T(-2.065 + .3 * i, 10.43, 4.2)], .0055, M["brass"], res=6) for i in (0, 1, 2, 3, 4, 5, 6, 6.93)]
    for x in (x0 + .16, x1 - .14): soft("dark", *T(x, 10.58, 4.2), .09, .09, .26, r=.014)
    # chart desk behind the door: maps of the lit way, a lantern, ink
    with at(*T(.045, y, 2.20), rz=-90):
        soft("honeyw", 0, .0, .80, 1.04, .48, .04, r=.01, cuts=2); [soft("dark", s * .47, t * .19, .39, .06, .06, .78, r=.01) for s in (-1, 1) for t in (-1, 1)]; soft("wood", 0, .02, .69, .98, .4, .15, r=.008)
        for s in (-1, 1): soft("honeyw", s * .24, -.19, .69, .44, .02, .11, r=.006); turned("brass", [(0, 0), (.013, 0), (.016, .012), (0, .018)], s * .24, -.2, .69, 12, (90, 0, 0))
        with at(-.08, -.03, .823, rz=5):
            soft("paper", 0, 0, 0, .62, .36, .006, r=.002, wobble=.001); lb("jade", -.12, .06, .0045, .3, .18, .001, bevel=0, wobble=.02, cuts=2); lb("dteal", .2, -.09, .0045, .16, .13, .001, bevel=0, wobble=.02, cuts=2)
            tube("rt", [(-.27, -.12, .007), (-.12, -.05, .007), (0, -.09, .007), (.1, .04, .007), (.26, .1, .007)], .004, M["verm"], res=4); [turned("gold", [(0, .004), (.012, .005), (0, .012)], a, b, 0, 10) for a, b in ((-.27, -.12), (0, -.09), (.1, .04), (.26, .1))]
        turned("lidb", [(0, 0), (.04, 0), (.036, .035), (.018, .042), (.018, .055), (0, .055)], .38, -.1, .82); tube("br", [(.385, -.1, .85), (.44, -.03, 1.02)], .005, M["pale"], res=6)
        for k in range(5):
            with at(.32 + k * .035, .16, .84, rz=88 + R(-6, 6), rx=0): pass
        books(-.42, .1, .82, 3, 14, seed=22)
    oillamp(.17, -1.86, y + .82, 1.15, "shade", "brass"); light("dl", "POINT", T(.02, y + 1.12, 1.98), 7, "ffcf98", .05)
    with at(*T(.12, y, 2.92)):             # map rolls in a tub
        turned("navy", [(0, 0), (.11, 0), (.13, .34), (.12, .34), (.1, .02), (0, .02)], 0, 0, 0, 22); [turned("brass", [(.118 + z * .035, z), (.122 + z * .035, z + .02)], 0, 0, 0, 22, cap=False) for z in (.07, .26)]
        for k in range(6): a = k * 1.05; turned("paper" if k % 3 else "gold", [(0, .03), (.021, .03), (.021, .52 + .05 * (k % 3)), (.012, .52 + .05 * (k % 3)), (.012, .5), (0, .5)], .05 * math.cos(a), .05 * math.sin(a), 0, 12, (6 * math.sin(a), 6 * math.cos(a), 0))
    # compass rose rug
    turned("indigo", [(0, 0), (.88, 0), (.88, .012), (0, .012)], *T(-1.2, y + .001, 2.72), seg=44, wob=.004); turned("gold", [(.76, .0135), (.8, .0135)], *T(-1.2, y + .001, 2.72), seg=44, cap=False)
    with at(*T(-1.2, y + .0155, 2.72)):
        for k in range(8):
            a = k * 45; L = .66 if k % 2 == 0 else .4
            with at(0, 0, 0, rz=a): tri3("cream" if k % 2 == 0 else "coral", (0, 0, 0), (.075, .075, 0), (0, L, 0)); tri3("coral" if k % 2 == 0 else "gold", (0, 0, 0), (0, L, 0), (-.075, .075, 0))
        text("n", "北", YUJI, .13, "cream", (0, .7, .001), (0, 0, 0)) if False else None
    # bunting, weather things on the sill, a cushion on the west ledge
    fairy((x0 + .1, 10.62, 1.62), (x0 + .1, 10.62, 4.35), 9, .1)
    with unit(x0, 2.4, "+x", y + .757):
        turned("brass", [(0, 0), (.05, 0), (.05, .012), (.012, .02), (.012, .14), (0, .14)], -.35, -.06, 0); [tube("an", [(-.35, -.06, .14), (-.35 + .08 * math.cos(a), -.06 + .08 * math.sin(a), .14)], .003, M["brass"], res=4) for a in (0, 2.1, 4.2)]; [ball("verm", -.35 + .08 * math.cos(a), -.06 + .08 * math.sin(a), .14, .02, seg=10) for a in (0, 2.1, 4.2)]
        pot("clay", .55, -.055, 0, .045, .07, 1.5, 90); ball("stone", .2, -.05, .02, .03, .6)
    # star drawings over the desk: every one a constellation nobody else has seen
    with on("x", x1, 2.12, -1, y):
        for (x, z, w, hh, rr, m), pts in zip(((-.36, 1.5, .3, .38, -4, "paper"), (.0, 1.66, .34, .28, 3, "navy"), (.36, 1.46, .28, .36, 5, "paper"), (.02, 1.3, .26, .24, -3, "paper")), (((-.3, -.3), (-.1, .0), (.2, .1), (.3, .35)), ((-.35, .1), (-.12, -.15), (.1, .15), (.35, -.1)), ((-.2, .3), (.0, .05), (-.1, -.25), (.25, -.3)), ((-.3, 0), (0, .3), (.3, 0), (0, -.3), (-.3, 0)))):
            with at(x, -.006, z, ry=rr):
                soft(m, 0, 0, 0, w, .006, hh, r=.001, seg=1, cuts=2, wobble=.002); q = [(a * w, -.0055, b * hh) for a, b in pts]; tube("cl", q, .0016, M["gold" if m == "navy" else "ink"], res=4, resample=1); [oval("starg" if m == "navy" else "verm", a, b, .011, .011, -.0066, 8) for a, _, b in q]; turned("brass", [(0, 0), (.008, 0), (0, .006)], 0, -.003, hh * .46, 8, (90, 0, 0))
    # a corner to stay in: cushions, somebody's folded blanket, a thermos
    cushion("indigo", -2.36, 4.12, y, .5, .09, "cream"); cushion("coral", -2.40, 3.56, y, .44, .08); soft("plum", *T(-2.42, y + .115, 4.18), .34, .28, .05, r=.022, wobble=.005); soft("gold", *T(-2.42, y + .158, 4.18), .33, .27, .04, r=.018, wobble=.005)
    turned("dteal", [(0, 0), (.042, 0), (.045, .01), (.045, .2), (.03, .23), (0, .23)], *T(-2.55, y, 3.85), seg=22); turned("cream", [(0, .23), (.032, .23), (.032, .28), (.028, .285), (0, .285)], *T(-2.55, y, 3.85), seg=20)
    # an empty saucer on its small stand: for the moon
    soft("dark", *T(-2.35, 9.176, 4.435), .1, .1, .034, r=.008); turned("cream", [(0, 0), (.028, 0), (.05, .012), (.052, .015), (.048, .0155), (.028, .005), (0, .005)], *T(-2.35, 9.193, 4.435), seg=28)
    # folded birds on threads
    for (bx, by, bz, m, rz) in ((-2.35, 10.42, 2.2, "cream", 30), (-2.1, 10.62, 1.95, "coral", 70), (-.15, 10.5, 3.35, "cream", 200), (-.0, 10.68, 2.9, "jade", 160), (-2.4, 10.66, 2.65, "gold", 10)):
        tube("bt", [T(bx, by + .03, bz), T(bx, 11.05, bz)], .0018, M["cream"], res=4)
        with at(*T(bx, by, bz), rz=rz):
            for a in (-1, 1): tri3(m, (-.032, 0, .012), (.036, 0, .012), (.0, a * .062, .05)); tri3(m, (-.032, 0, .012), (.0, a * .062, .05), (-.055, a * .125, .03)); tri3(m, (-.05, a * .001, .01), (.05, a * .001, .01), (0, 0, -.035))
            tri3(m, (.045, .004, .01), (.045, -.004, .0), (.12, 0, .07)); tri3(m, (.12, 0, .07), (.112, 0, .055), (.155, 0, .05)); tri3(m, (-.045, .004, .01), (-.045, -.004, .0), (-.13, 0, .08))
    coolwin(cx, 9.9, z1 + .4, "-z", 2.7, 1.1, 16); coolwin(x0 - .4, 9.9, cz, "+x", 1.1, 2.6, 13); coolwin(x1 + .4, 9.9, 3.55, "-x", 1.1, 1.6, 9); coolwin(-2.05, 9.9, z0 - .4, "+z", 1.0, 1.1, 6)
    light("sh", "AREA", T(-2.7, 10.2, .3), 14, "8fb2ee", 1.2, "cool", (0, -80, 0), 1.2); wall("wood", "x", -1.45, -1.55, 1.42, 7.4, 10.9, -1, wob=.01)      # the shaft from outside, through the north window
    eaves(x0 - .3, x1 + .3, z1 + .1, 9.12, .9); eaves(z0 - .2, z1 + .3, x0 - .1, 9.12, .8, "-x") if False else None
    with unit(x0 - .1, cz, "-x", 9.12 - .44): build.LOD[0] = 1.3; build.tiles(3.4, .8, .4, M["tile"], M["dark"]); build.LOD[0] = 1
    with unit(x1 + .1, 3.4, "+x", 9.12 - .44): build.LOD[0] = 1.3; build.tiles(2.4, .8, .4, M["tile"], M["dark"]); build.LOD[0] = 1
    light("eave", "AREA", T((x0 + x1) / 2, 11.2, z1 + .9), 60, "8fb2ee", 3.0, "cool", (0, 0, 0), 1.2); light("eave", "AREA", T(x0 - .8, 11.2, (z0 + z1) / 2), 60, "8fb2ee", 1.2, "cool", (0, 0, 0), 3.0)      # the roofs under the windows were black
    blocker(cx, 11.9, cz, 4, .04, 4)
    return {"door": ((-.92, y + 1.55, 1.75), (-1.3, y + 1.35, 4.5)), "mid": ((-1.2, y + 1.55, 2.6), (-1.6, y + 1.2, 4.5)), "west": ((-.4, y + 1.55, 3.4), (-2.7, y + 1.2, 2.4)), "back": ((-2.0, y + 1.55, 3.9), (.1, y + 1.0, 1.6)), "up": ((-1.2, y + 1.55, 2.1), (-1.3, y + 2.6, 3.5)), "scope": ((-1.75, y + 1.55, 2.8), (-1.1, y + 1.2, 3.8))}

# ---- garden -------------------------------------------------------------------------------------------------
def living(name, at_, V_, F, UV):
    """A mesh that stays itself in the model, for the game to paint and move. UV is one (u, v) per corner of every face."""
    me = bpy.data.meshes.new("m_" + name); me.from_pydata([tuple(V(v) - V(at_)) for v in V_], [], F); lay = me.uv_layers.new(name="UVMap")
    for d, uv in zip(lay.data, UV): d.uv = uv
    for f in me.polygons: f.use_smooth = True
    me.materials.append(M["water"]); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = at_; o["live"] = True
    return o

def spring(y, n=10):
    """The falling stream (14 mm, thicker where it lands) and the pool in the basin. Stream: u round it, v 0 at the pipe to 1 at the water.
    Pool: u round the point where the stream lands, v the distance from that point in half metres."""
    # from the pipe's mouth in a small arc into the water
    path = [V(T(*p)) for p in ((.60, y + .515, 2.48), (.578, y + .49, 2.4925), (.566, y + .44, 2.501), (.561, y + .36, 2.504), (.56, y + .265, 2.505))]
    V_, F, UV = [], [], []; k = len(path) - 1
    for i, p in enumerate(path):
        d = (path[min(k, i + 1)] - path[max(0, i - 1)]).normalized(); a = d.orthogonal().normalized() if not i else (a - d * a.dot(d)).normalized(); b = d.cross(a)
        r = .007 + .0025 * max(0, i / k - .5) * 2
        V_ += [p + (a * math.cos(math.tau * j / n) + b * math.sin(math.tau * j / n)) * r for j in range(n)]
    for i in range(k):
        for j in range(n):
            q = i * n + j; w = i * n + (j + 1) % n; F.append((q, w, w + n, q + n)); UV += [(j / n, i / k), ((j + 1) / n, i / k), ((j + 1) / n, (i + 1) / k), (j / n, (i + 1) / k)]
    living("spring", path[0], V_, F, UV)
    mid, land, R_, m, rings = V(T(.52, y + .265, 2.52)), V(T(.56, y + .265, 2.505)), .236, 32, 8
    rim = [mid + V((math.cos(math.tau * j / m), math.sin(math.tau * j / m), 0)) * R_ for j in range(m)]
    V_, F, UV = [land], [], []
    for i in range(1, rings + 1): V_ += [land.lerp(q, (i / rings) ** 1.5) for q in rim]
    far = [(v - land).length / .5 for v in V_]
    for j in range(m):
        a, b = 1 + j, 1 + (j + 1) % m; F.append((0, a, b)); UV += [((j + .5) / m, 0), (j / m, far[a]), ((j + 1) / m, far[b])]
    for i in range(rings - 1):
        for j in range(m):
            q = 1 + i * m + j; w = 1 + i * m + (j + 1) % m; F.append((q, q + m, w + m, w)); UV += [(j / m, far[q]), (j / m, far[q + m]), ((j + 1) / m, far[w + m]), ((j + 1) / m, far[w])]
    living("spring_pool", land, V_, F, UV)

def garden():
    x0, x1, z0, z1, y, h = -1.75, 1.25, 1.52, 5.10, 3.6, 2.25
    def top(x, z): return 5.85 if z < 3.5 else 5.85 - .55 * (z - 3.5) / 1.6
    shell("garden", x0, x1, z0, z1, y, h, "sage", None, [(-1.70, 1.20, 4.45, 5.25)], base=None, top=top)
    # stone floor with moss in the joints
    B("moss", (x0 + x1) / 2, y - .035, (z0 + z1) / 2, x1 - x0, .05, z1 - z0, bevel=0, cuts=4, wobble=.012)
    zz = z0; j = 0
    while zz < z1 - .05:
        d = R(.27, .36); xx = x0 - R(0, .2)
        while xx < x1:
            w = R(.28, .5); a, b = max(x0, xx), min(x1, xx + w)
            if b - a > .08: soft("stone", *T((a + b) / 2, y - .022 + R(-.004, .004), min(z1 - .1, zz + d / 2)), b - a - .022, min(d, z1 - zz) - .022, .05, r=.014, seg=2, wobble=.006, cuts=1)
            xx += w
        zz += d
    dado("x", x0, 1, z0, z1, y, .72, ("dteal", "teal", "dteal"), "pale", .19); dado("x", x1, -1, z0, z1, y, .72, ("dteal", "teal", "dteal"), "pale", .19); dado("z", z1, -1, x0, x1, y, .72, ("dteal", "teal", "dteal"), "pale", .19); dado("z", z0, 1, SX + DW / 2 + .08, x1, y, .72, ("dteal", "teal", "dteal"), "pale", .19)
    # ceiling of the front half is glass: ribs only; boards over the back half
    boards("wood", x0, x1, z0, 3.46, 5.775, "x", .2, -.03, ("wood", "dark")); beam3((x0, 5.80, 3.48), (x1, 5.80, 3.48), .13); beam3((x0, 5.73, 2.4), (x1, 5.73, 2.4), .1)
    for i in range(7): x = x0 + .03 + i * (x1 - x0 - .06) / 6; beam3((x, 5.85, 3.5), (x, 5.29, 5.1), .042 if i % 3 else .06, "teal")
    for t in (.33, .67): z = 3.5 + 1.6 * t; beam3((x0, top(0, z) + .0, z), (x1, top(0, z), z), .03, "teal")
    with on("z", z1, (x0 + x1) / 2, -1, 4.85):
        for i in range(7): soft("teal", 2.9 * (i / 6 - .5), .05, 0, .045 if i in (0, 6) else .032, .06, .8, r=.008, seg=2)
        for z in (-.39, .39, .12): soft("teal", 0, .05, z, 2.95, .06, .034, r=.008, seg=2, cuts=2)
        soft("pale", 0, -.05, -.43, 2.95, .2, .035, r=.012, cuts=3)
    posts(x0, x1, z0, z1, y, lambda x, z: top(x, z), "dark")
    # the tree that was here before the tower: it comes up through the floor and leans out for the light
    bx, bz = .74, 3.02; moss(bx, y, bz, .52, .66, .2); moss(.95, y, 2.5, .3, .26, .13); moss(.45, y, 3.5, .22, .2, .1)
    trunk = [(bx, y - .05, bz), (bx + .05, y + .35, bz - .04), (bx - .08, y + .75, bz + .06), (bx + .06, y + 1.15, bz + .1), (bx - .02, y + 1.55, bz + .3), (bx - .2, y + 1.85, bz + .62)]
    tube("tk", [T(*p) for p in trunk], .1, M["bark"], res=24, resample=6, radii=[1.7, 1.15, .98, .86, .66, .42])
    for a in range(7): c, s = math.cos(a * .9), math.sin(a * .9); tube("rt", [T(bx + c * .06, y + .24, bz + s * .06), T(bx + c * .22, y + .13, bz + s * .22), T(bx + c * .42, y + .02, bz + s * .46)], .04, M["bark"], res=8, radii=[1.2, .8, .3])
    br = [[(bx + .02, y + 1.2, bz + .1), (bx + .2, y + 1.55, bz - .2), (bx + .15, y + 1.85, bz - .55)], [(bx - .02, y + 1.38, bz + .2), (bx - .22, y + 1.62, bz + .02), (bx - .45, y + 1.66, bz + .16), (bx - .68, y + 1.84, bz + .1), (bx - 1.0, y + 1.86, bz + .25)], [(bx - .1, y + 1.7, bz + .45), (bx - .15, y + 1.85, bz + .9), (bx + .1, y + 1.72, bz + 1.4)], [(bx - .3, y + 1.6, bz + .16), (bx - .6, y + 1.7, bz + .55), (bx - .75, y + 1.72, bz + 1.0)], [(bx + .03, y + 1.0, bz + .1), (bx + .16, y + 1.22, bz + .22), (bx + .2, y + 1.3, bz + .42), (bx + .31, y + 1.47, bz + .55), (bx + .33, y + 1.5, bz + .78), (bx + .38, y + 1.6, bz + .95)]]
    for b in br: tube("bh", [T(*p) for p in b], .042, M["bark"], res=10, radii=[1.1 - .8 * k / (len(b) - 1) for k in range(len(b))])
    for c, r, n in (((bx + .15, y + 1.92, bz - .5), (.42, .4, .2), 330), ((bx - 1.0, y + 1.93, bz + .25), (.46, .42, .18), 360), ((bx + .0, y + 1.78, bz + 1.35), (.46, .4, .2), 360), ((bx - .72, y + 1.8, bz + 1.0), (.42, .42, .18), 330), ((bx + .33, y + 1.58, bz + .95), (.22, .36, .22), 260), ((bx - .2, y + 2.0, bz + .55), (.5, .45, .15), 330)):
        twigged(c, r, int(n * 1.7), min((q for b in br for q in b[1:]), key=lambda q: sum((a - e) ** 2 for a, e in zip(q, c))))
    for k in range(46): p = (R(-1.2, 1.1), R(2.0, 4.5)); a = R(0, 360); put(_bm("fl", lambda bm: bm.faces.new([bm.verts.new(v) for v in ((-.03, 0, 0), (0, -.016, .004), (.034, 0, .001), (0, .016, .004))])), M[("maple1", "maple2", "maple0")[k % 3]], T(p[0], y + .012 + (.12 if math.hypot(p[0] - bx, p[1] - bz) < .45 else 0), p[1]), (0, 0, a))
    # a spring in a stone basin at its foot; the bamboo pipe never says where it gets the water
    with at(*T(.52, y, 2.52)):
        turned("stone", [(0, 0), (.24, 0), (.3, .1), (.31, .3), (.27, .32), (.24, .29), (.2, .14), (0, .12)], seg=30, wob=.012); still = [turned("water", [(0, .265), (.236, .265)], seg=30, cap=False)]
        still += [turned("cream", [(r, .2665), (r + .006, .2668)], .05, .03, 0, 26, cap=False) for r in (.07, .12)]
        for a, r in ((2.2, .13), (3.3, .16)): turned("jade", [(0, .27), (.045, .272), (0, .275)], r * math.cos(a), r * math.sin(a), 0, 14)
        turned("coral", [(0, .275), (.02, .278), (.034, .3), (.012, .29), (0, .285)], .13 * math.cos(2.2), .13 * math.sin(2.2), 0, 10)
    tube("bp", [T(1.10, y + .655, 2.255), T(.60, y + .53, 2.48)], .026, M["pale"], res=12); tube("bp", [T(1.0, y, 2.30), T(1.0, y + .74, 2.30)], .03, M["pale"], res=12); [turned("wood", [(.031, 0), (.035, .006), (.031, .012)], *T(1.0, y + k, 2.3), seg=14, cap=False) for k in (.2, .45, .7)]
    for o in still + [tube("wt", [T(.60, y + .515, 2.48), T(.57, y + .46, 2.5), T(.56, y + .27, 2.505)], .008, M["water"], res=6)]: bpy.data.objects.remove(o)
    spring(y)      # the water moves: src/game/rooms/spring.ts paints it
    # little stone lantern in the moss
    with at(*T(1.02, y + .12, 3.42)):
        turned("stone", [(0, 0), (.09, 0), (.08, .04), (.04, .06), (.035, .2), (.08, .23), (.085, .26), (0, .26)], seg=12); soft("dim", 0, 0, .315, .085, .085, .1, r=.01); [soft("stone", a * .05, b * .05, .315, .02, .02, .11, r=.004) for a in (-1, 1) for b in (-1, 1)]
        turned("stone", [(0, .36), (.13, .36), (.12, .385), (.04, .43), (.02, .435), (.025, .46), (0, .475)], seg=12)
    light("sl", "POINT", T(.88, y + .5, 3.3), 2.5, "ffd08a", .05)
    # herb bench on the west wall, four pots of dark earth, labels
    with on("x", x0, 3.78, 1, y):
        soft("honeyw", 0, -.25, .80, 2.3, .46, .04, r=.012, cuts=4, wobble=.003); soft("wood", 0, -.25, .3, 2.2, .4, .03, r=.008, cuts=2)
        for s in (-1.08, 0, 1.08): [soft("dark", s, yy, .39, .06, .06, .78, r=.01) for yy in (-.06, -.43)]
    for i, (z, n) in enumerate(((2.9, "しそ"), (3.4, "みつば"), (3.9, "よもぎ"), (4.4, "たね"))):
        with at(*T(-1.5, y + .82, z), rz=90): pot("clay", 0, 0, 0, .1, .148, None); lb("cream", 0, -.112, .07, .11, .004, .06, (-7, 0, 0), bevel=.001, wobble=0); text("hl", n, YUSEI, .038, "ink", (0, -.1165, .07), (83, 0, 0))
    for z, m, r in ((3.0, "clay", .09), (3.3, "teal", .08), (4.6, "clay", .1)): 
        with at(*T(-1.5, y + .315, z)): pot(m, 0, 0, 0, r, .13, 1.2 if z > 4 else None, 160)
    with at(*T(-1.5, y + .315, 3.85), rz=70):             # watering can
        turned("copper", [(0, 0), (.09, 0), (.1, .02), (.095, .17), (.05, .19), (.05, .2), (0, .2)]); tube("sp", [(.08, 0, .05), (.17, 0, .13), (.24, 0, .22)], .017, M["copper"], res=10, radii=[1.3, .9, .7]); turned("copper", [(0, 0), (.018, 0), (.036, .03), (0, .036)], .24, 0, .215, 14, (0, 45, 0)); tube("hd", [(-.09, 0, .04), (-.17, 0, .12), (-.12, 0, .22), (-.03, 0, .2)], .009, M["copper"], res=8)
    # shelf over the bench with seed drawers and jars
    with on("x", x0, 2.10, 1, y):          # beside the door; the wall over the bench stays free for drying herbs
        soft("wood", 0, -.09, 1.62, .9, .16, .3, r=.01)
        for i in range(5):
            for j in range(2): soft("honeyw", -.352 + i * .176, -.172, 1.55 + j * .14, .164, .014, .124, r=.005, seg=2); turned("brass", [(0, 0), (.008, 0), (0, .01)], -.352 + i * .176, -.18, 1.525 + j * .14, 10, (90, 0, 0)); lb("cream", -.352 + i * .176, -.1815, 1.575 + j * .14, .07, .005, .035, bevel=0, wobble=0)
        soft("pale", 0, -.09, 1.785, .96, .2, .03, r=.01); pot("jade", -.3, -.09, 1.8, .06, .09, 1.5, 140); jar("dteal", "wood", .05, -.09, 1.8, .04, .1, "種"); jar("clay", "wood", .16, -.09, 1.8, .035, .09); pot("clay", .34, -.09, 1.8, .05, .08, 1.3, 100)
    # front bench: seed trays, the flat basket for herbs
    with on("z", z1, .27, -1, y):
        soft("honeyw", 0, -.22, .53, 1.9, .4, .04, r=.012, cuts=3); [soft("dark", s * .88, yy, .26, .06, .06, .52, r=.01) for s in (-1, 1) for yy in (-.07, -.36)]
        turned("straw", [(0, 0), (.13, 0), (.17, .03), (.175, .04), (.16, .036), (.125, .012), (0, .012)], .57, -.21, .55, 28, wob=.003); tube("bk", [(.57 + .172 * math.cos(k * math.pi / 8), -.21 + .172 * math.sin(k * math.pi / 8), .588) for k in range(17)], .008, M["wood"], res=6, resample=2)
        for tx in (.08, -.42):
            soft("wood", tx, -.21, .58, .42, .28, .06, r=.006); lb("earth", tx, -.21, .606, .39, .25, .012, bevel=0, cuts=3, wobble=.006)
            for i in range(5):
                for j in range(3): xx, yy = tx - .15 + i * .075, -.3 + j * .09; [put(_bm("sd", lambda bm: bm.faces.new([bm.verts.new(v) for v in ((0, 0, .012), (s * .016, .01, .026), (s * .036, 0, .03), (s * .018, -.01, .024))[::s]])), M["leaf2" if (i + j) % 3 else "leaf1"], (xx, yy, .612)) for s in (-1, 1)]; tube("ss", [(xx, yy, .6), (xx, yy, .632)], .003, M["leaf2"], res=4)
        soft("clay", -.82, -.2, .6, .1, .1, .1, r=.02)
    with on("x", x1, 4.35, -1, y):       # what the gardener hangs up in the evening
        soft("wood", 0, -.014, 1.42, .74, .028, .07, r=.01)
        for x in (-.26, .02, .27): tube("hk", [(x, -.02, 1.42), (x, -.07, 1.40), (x, -.08, 1.44)], .006, M["brass"], res=6)
        turned("straw", [(.2, -.05), (.12, -.015), (.095, .02), (.07, .075), (0, .085)], -.26, -.075, 1.33, 28, (82, 0, 0), cap=False); turned("verm", [(.118, -.012), (.099, .012)], -.26, -.078, 1.33, 28, (82, 0, 0), cap=False)
        for x, L in ((.02, .2), (.27, .16)): tube("hn", [(x, -.055, 1.41), (x, -.055, 1.41 - L)], .013, M["honeyw"], res=8); tube("sh", [(x, -.055, 1.41 - L), (x, -.055, 1.34 - L)], .006, M["iron"], res=6)
        prism("iron", [(-.004, -.07), (.004, -.07), (.005, .04), (-.005, .04)], .065, x=.02, y=-.055, z=1.1, r=.003); [tube("rk", [(.27, -.055, 1.18), (.27 + d * .7, -.058, 1.13), (.27 + d, -.085, 1.06)], .0045, M["iron"], res=6) for d in (-.045, 0, .045)]
    # trellis with a vine on the door wall and up the east wall, hanging pots, small lights
    with unit(.74, z0, "+z", y):
        for k in range(6): soft("pale", -.5 + k * .2, -.02, 1.35, .02, .016, 1.1, r=.004, seg=1, rot=(0, R(-1.5, 1.5), 0))
        for k in range(5): soft("pale", 0, -.034, .92 + k * .22, 1.14, .014, .02, r=.004, seg=1)
        for s in range(3): tube("vn", [(-.4 + s * .4, -.05, .72), (-.3 + s * .35, -.055, 1.1), (-.45 + s * .42, -.05, 1.5), (-.3 + s * .3, -.055, 1.9)], .009, M["leaf0"], res=6)
        for k, m in enumerate(("leaf0", "leaf1", "leaf2")): build.leaves((0, -.07, 1.4), (.58, .04, .56), (150, 150, 90)[k], .07, M[m], inner=.1)
    for x, z, yy in ((.98, 4.62, 5.0), (-.35, 4.66, 5.04)):
        for a in (0, 2.1, 4.2): tube("hc", [T(x, yy + .5, z), T(x + .075 * math.cos(a), yy + .09, z + .075 * math.sin(a))], .003, M["straw"], res=4)
        pot("coral", *T(x, yy, z), .075, .1, 1.5, 200); [tube("tv", [T(x + .07 * math.cos(a), yy + .1, z + .07 * math.sin(a)), T(x + .13 * math.cos(a), yy, z + .13 * math.sin(a)), T(x + .12 * math.cos(a), yy - .2 - .05 * (a % 1), z + .12 * math.sin(a))], .005, M["leaf1"], res=4) for a in (0.4, 1.7, 2.9, 4.1, 5.3)]; build.leaves(T(x, yy - .04, z), (.14, .14, .17), 70, .045, M["leaf2"], inner=.6)
    fairy((x0 + .08, 5.6, 1.7), (x1 - .1, 5.62, 2.2), 9, .12, ("lampM", "greenlamp", "lampM")); fairy((x1 - .1, 5.62, 2.2), (-.1, 5.55, 4.4), 8, .1, ("lampM", "redlamp", "lampM"))
    hung(-1.12, 5.46, 2.85, .13, .26, "lampM", None, .13, 26, "ffd29a"); light("tree", "POINT", T(-.2, 4.7, 3.0), 7, "ffd8ac", .3)
    light("wl", "POINT", T(-1.2, y + 1.7, 3.6), 6, "ffcf98", .2)
    coolwin(-.25, 4.95, z1 + .4, "-z", 2.8, .8, 18, "9cc6e8"); light("moon", "AREA", T(-.25, 6.7, 4.7), 45, "9cc8e4", 2.4, "cool", (-15, 0, 0), 1.6)
    wall("dteal", "x", 1.36, 3.0, 5.2, 3.4, 5.9, 1, wob=.01, top=lambda a: top(0, a) + .06)
    eaves(x0 - .3, x1 + .3, z1 + .1, 4.36, .8, mat="rust")
    return {"door": ((-.92, y + 1.55, 1.72), (.3, y + .9, 4.0)), "herb": ((-.75, y + 1.55, 3.6), (-1.6, y + .85, 3.6)), "tree": ((-.8, y + 1.55, 4.0), (.75, y + .7, 2.8)), "back": ((-.1, y + 1.55, 4.3), (-.6, y + 1.1, 1.5)), "front": ((-.6, y + 1.55, 2.9), (-.2, y + .9, 5.1)), "up": ((-.6, y + 1.55, 2.4), (.2, y + 2.2, 4.2))}

# ---- weaving ------------------------------------------------------------------------------------------------
def weaving():
    x0, x1, z0, z1, y, h = 1.45, 4.45, .30, 3.30, 6.6, 3.2; xc = 2.95
    def top(x, z): return 8.85 + (1 - abs(x - xc) / 1.5) * .95
    shell("weaving", x0, x1, z0, z1, y, h, "rose", ("floorx", "x"), [(2.25, 4.05, 7.30, 8.70)], door="w", top=top)
    posts(x0, x1, z0, z1, y, lambda x, z: 8.9)
    sash("z", z1, -1, 2.25, 4.05, 7.30, 8.70, 4, 3, "dark", "wood", "pale", .085, .15)
    # open roof: boards on rafters, a ridge, two tie beams for the yarn
    for z, f in ((z0, 1), (z1, -1)): B("dark", xc, 9.76, z + f * .03, .5, .2, .05, bevel=.004)          # the gable walls miss the point of the roof by a finger
    for s in (-1, 1):
        tri3("dark", *[T(*q) for q in ((xc, 9.88, z0 - .02), (xc, 9.88, z1 + .02), (xc + s * 1.55, 8.90, z1 + .02), (xc + s * 1.55, 8.90, z0 - .02))])
        n = 7
        for i in range(n):
            a, b = i / n, (i + 1) / n; p = lambda t: (xc + s * 1.55 * (1 - t), 8.82 + t * .98)
            (xa, ya), (xb, yb) = p(a), p(b); L = math.hypot(xb - xa, yb - ya)
            soft("wood" if i % 2 else "dark", *T((xa + xb) / 2, (ya + yb) / 2 + .05, (z0 + z1) / 2), L - .008, z1 - z0 + .1, .028, r=.006, seg=1, rot=(0, -math.degrees(math.atan2(yb - ya, xb - xa)), 0), wobble=.002, cuts=2)
        for z in (.45, 1.3, 2.3, 3.15): beam3((xc + s * 1.5, 8.82, z), (xc, 9.74, z), .075, "wood")
    beam3((xc, 9.76, z0), (xc, 9.76, z1), .13)
    build.LOD[0] = 1.5
    for face, sx in (("-x", -1), ("+x", 1)):
        with unit(xc, (z0 + z1) / 2, face, 9.02): build.tiles(z1 - z0 + .3, 1.72, 1.05, M["rust"], M["dark"])
        if sx < 0:      # this eave ended 12 cm inside the stairwell, a thin ledge over the door: it stops in the wall
            for o in [o for o in bpy.data.objects if o.name.split(".")[0] in ("tiles", "soffit")]:
                bpy.context.view_layer.update(); mi = o.matrix_world.inverted(); bm = bmesh.new(); bm.from_mesh(o.data)
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=mi @ V((1.425, 0, 0)), plane_no=mi.to_3x3() @ V((-1, 0, 0)), clear_outer=True); bm.to_mesh(o.data); bm.free()
        light("rf", "AREA", T(xc + sx * 1.6, 11.6, 1.8), 40, "8fb2ee", 2.5, "cool", (0, sx * 25, 0), 3)
    build.LOD[0] = 1
    for z in (1.0, 2.55): beam3((x0, 8.82, z), (x1, 8.82, z), .12)
    for x in (x0 + .04, x1 - .04): beam3((x, 8.83, z0), (x, 8.83, z1), .11)
    # ---- the loom. Weaver on the door side (z small), warp runs to the window
    lx0, lx1, lz0, lz1 = 2.62, 3.78, 1.42, 2.72; w = "honeyw"
    for x in (lx0, lx1):
        for z, hh in ((lz0, .84), (2.1, 1.62), (lz1, 1.02)): soft(w, *T(x, y + hh / 2, z), .075, .085, hh, r=.014, wobble=.003, cuts=2)
        for yy in (.2, .74): beam3((x, y + yy, lz0), (x, y + yy, lz1), .07, w, .085)
    for yy, z in ((.2, lz1), (.2, 2.1), (1.60, 2.1), (.96, lz1)): beam3((lx0 - .04, y + yy, z), (lx1 + .04, y + yy, z), .07, w)
    for z, yy, r, m in ((lz0 + .04, .775, .045, "pale"), (lz1 - .05, .84, .062, "pale")):
        turned(m, [(0, 0), (r, 0), (r, lx1 - lx0 - .08), (0, lx1 - lx0 - .08)], *T(lx0 + .04, y + yy, z), seg=18, rot=(0, 90, 0))
        for x in (lx0 - .05, lx1 + .02): turned(w, [(0, 0), (.1, 0), (.1, .03), (0, .03)], *T(x, y + yy, z), seg=8, rot=(0, 90, 0))
    turned("indigo", [(0, 0), (.09, 0), (.09, .7), (0, .7)], *T(2.85, y + .84, lz1 - .05), seg=20, rot=(0, 90, 0))                 # warp on its beam
    # cloth beam with the finished part rolled up, and the cloth already woven: a crane over water
    beam3((lx0, y + .52, 1.55), (lx1, y + .52, 1.55), .05, w)
    def sheet(m, xa, xb, pts, n=1):
        def f(bm):
            r = [(bm.verts.new(T(xa, a, z)), bm.verts.new(T(xb, a, z))) for a, z in pts]
            for a, b in zip(r, r[1:]):
                q = bm.faces.new((a[0], a[1], b[1], b[0])); q.normal_update(); 
                if q.normal.z < 0 or (abs(q.normal.z) < .1 and q.normal.y < 0): q.normal_flip()
        o = put(_bm("sh", f), M[m]); return o
    yc = 7.415          # the cloth itself, its shuttle and its wool belong to the activity
    n = 64
    for i in range(n):              # warp threads from the reed to the back beam, two sheds
        x = 2.87 + i * .66 / (n - 1); s = 1 if i % 2 else -1; tube("wp", [T(x, yc, 1.62), T(x, yc + s * .032, 2.02), T(x, yc + s * .032, 2.16), T(x, y + .895, lz1 - .05)], .0021, M["cream" if (i // 4) % 4 else "coral"], res=4, resample=1)
    for z, d in ((2.02, .03), (2.12, -.03)):          # heddle frames hang from rollers
        for yy in (-.13, .15): beam3((2.8, yc + d + yy, z), (3.6, yc + d + yy, z), .022, "pale")
        for i in range(32): x = 2.87 + i * .66 / 31; tube("hd", [T(x, yc + d - .125, z), T(x, yc + d + .145, z)], .0022, M["white"], res=4)
        for x in (2.95, 3.45): tube("hc", [T(x, yc + d + .16, z), T(x, y + 1.57, 2.07)], .004, M["verm"], res=4)
    for yy in (-.07, .09): beam3((2.78, yc + yy, 1.955), (3.62, yc + yy, 1.955), .035, "wood", .05)           # reed in its beater
    for i in range(44): x = 2.86 + i * .68 / 43; tube("rd", [T(x, yc - .05, 1.955), T(x, yc + .07, 1.955)], .0018, M["straw"], res=4)
    for x in (2.78, 3.62): beam3((x, yc + .1, 1.955), (x, y + 1.58, 2.08), .032, "wood")
    for k in range(3): soft("wood", *T(3.0 + k * .2, y + .1, 1.9), .09, .75, .025, r=.008, rot=(6, 0, 0)); tube("tc", [T(3.0 + k * .2, y + .13, 2.07), T(3.0 + k * .2, y + .62, 2.07)], .004, M["verm"], res=4)
    for x in (2.92, 3.48): soft("dark", *T(x, y + .24, 1.14), .05, .26, .48, r=.01)                                                     # her bench
    soft("pale", *T(3.2, y + .5, 1.14), .78, .28, .045, r=.014, cuts=2); cushion("verm", 3.2, 1.14, y + .52, .3, .05)
    # ---- yarn: hanks across both beams in the order of a sunset, spools on the wall, baskets
    cols = ("indigo", "dteal", "jade", "moss", "gold", "maple2", "coral", "verm", "plum", "violet", "navy", "cream")
    def hank(x, yy, z, m, L, k=1.0):
        for q in range(3): 
            d = (q - 1) * .017 * k; tube("hn", [T(x + d, yy + .07, z), T(x + d, yy, z - .07 * k), T(x + d * 1.4, yy - L * .6, z - .055 * k), T(x + d, yy - L, z), T(x + d * 1.4, yy - L * .6, z + .055 * k), T(x + d, yy, z + .07 * k), T(x + d, yy + .07, z)], .019 * k, M[m], res=8, resample=4)
        turned("cream", [(.045 * k, 0), (.05 * k, .012), (.045 * k, .024)], *T(x, yy - L * .62, z), seg=12, cap=False)
    for i in range(12): hank(1.75 + i * .22, 8.86, 2.55, cols[i], R(.34, .5))
    for i in range(6): hank(3.35 + i * .19, 8.86, 1.0, cols[(i * 5 + 3) % 12], R(.34, .46))
    for x in (1.62, 4.28): pass
    with on("x", x1, 1.9, -1, y):            # z 1.05..1.35 stays free for the strip of samples                                                                                                       # wall of pegs and spools
        soft("wood", .23, -.012, 1.62, 1.34, .025, .86, r=.01, cuts=2)
        for i in range(7):
            for j in range(4):
                m = cols[(i + j * 5) % 12]; a, b = -.325 + i * .185, 1.3 + j * .21; turned("pale", [(0, 0), (.016, 0), (.016, .1), (.02, .103), (.018, .112), (0, .114)], a, -.026, b, 14, (90, 0, 0))
                if (i * 7 + j * 3) % 11: turned(m, [(.05, .004), (.074, .02), (.078, .04), (.07, .066), (.05, .084), (.017, .09)], a, -.026, b, 20, (90, 0, 0), cap=False)
        # chest under it with folded cloths; the finished gift lies at the north end
        soft("wood", .05, -.2, .34, 1.9, .38, .68, r=.016, cuts=2); soft("dark", .05, -.2, .70, 1.96, .42, .04, r=.01)
        for i in range(4):
            for j in range(2): soft("honeyw", -.66 + i * .47, -.394, .19 + j * .3, .45, .02, .27, r=.008); tube("pl", [(-.72 + i * .47, -.405, .2 + j * .3), (-.66 + i * .47, -.43, .18 + j * .3), (-.6 + i * .47, -.405, .2 + j * .3)], .006, M["iron"], res=6)
        for k, m in enumerate(("cream", "indigo", "coral", "jade")): soft(m, -.68, -.2, .75 + k * .05, .34, .27, .05, r=.022, wobble=.004)
        for k, m in enumerate(("verm", "gold", "plum")): soft(m, .50, -.2, .75 + k * .05, .34, .25, .05, r=.022, wobble=.004)
    # spinning wheel by the window corner, basket of yarn balls by the door wall
    with at(*T(1.80, y, 2.78), rz=62):
        with at(0, 0, .52): tube("wh", [(.3 * math.cos(k * math.pi / 14), 0, .3 * math.sin(k * math.pi / 14)) for k in range(29)], .018, M["honeyw"], res=10, resample=2); [tube("sp", [(-.29 * math.cos(a), 0, -.29 * math.sin(a)), (.29 * math.cos(a), 0, .29 * math.sin(a))], .008, M["wood"], res=6) for a in [k * math.pi / 6 for k in range(6)]]; turned("wood", [(0, -.05), (.035, -.05), (.035, .05), (0, .05)], 0, 0, 0, 14, (90, 0, 0)); tube("dv", [(0, -.02, .3), (-.3, -.02, .1), (-.5, -.02, .02), (-.3, -.02, -.12), (0, -.02, -.3)], .003, M["cream"], res=4)
        for s in (-1, 1): beam_l((0, s * .06, .54), (.0, s * .12, .02), .04)
        soft("wood", -.24, 0, .06, .8, .12, .06, r=.012); beam_l((-.5, 0, .06), (-.5, 0, .56), .045); tube("sd", [(-.5, -.12, .54), (-.5, .1, .54)], .009, M["iron"], res=6); turned("coral", [(.01, -.1), (.035, -.06), (.02, .03), (.01, .04)], -.5, 0, .54, 12, (90, 0, 0), cap=False)
    with at(*T(1.72, y, 1.82)) if False else at(*T(2.2, y, .52)):
        turned("straw", [(0, 0), (.15, 0), (.2, .17), (.205, .19), (.18, .185), (.14, .02), (0, .02)], seg=26, wob=.004); [tube("bw", [((.155 + .045 * t) * math.cos(k * math.pi / 10), (.155 + .045 * t) * math.sin(k * math.pi / 10), .02 + .16 * t) for k in range(21)], .007, M["wood"], res=4, resample=1) for t in (.25, .55, .85)]
        for k, m in enumerate(("verm", "gold", "dteal", "violet", "cream")): a = k * 1.256; yarnball(m, .09 * math.cos(a), .09 * math.sin(a), .17 + .02 * (k % 2), .07)
        yarnball("coral", 0, 0, .25, .075); yarnball("indigo", .33, -.05, .065, .062); tube("yt", [(.3, -.08, .01), (.42, -.16, .006), (.55, -.05, .006), (.7, -.14, .006)], .0035, M["indigo"], res=4)
    # drying cloths on the door wall, a print of cranes, lamp
    with unit(3.1, z0, "+z", y):
        tube("pl", [(-.95, -.06, 1.9), (1.2, -.06, 1.9)], .015, M["pale"], res=8)
        for x, m, w, hh, st in ((-.55, "indigo", .5, 1.15, ((.15, .22, "cream"), (.28, .31, "cream"), (.72, .85, "cream"))), (.05, "coral", .46, .92, ((.4, .5, "gold"), (.55, .58, "cream"))), (.66, "jade", .5, 1.08, ((.2, .26, "cream"), (.6, .74, "indigo")))):
            with at(x, -.075, 1.91): cloth(m, w, hh, 3, .016, 1, stripes=st)
        for s in (-1, 1): soft("dark", s * 1.05 + .12, -.03, 1.9, .04, .07, .07, r=.01)
    hung(2.12, 8.52, 1.55, .16, .3, "lampM", None, .3, 18, "ffd09c"); light("fill", "POINT", T(2.6, 8.5, .9), 7, "ffd4a4", .35); hung(3.95, 8.38, 2.85, .11, .22, "dim", None, .4, 3, "ffd0a0", .07)
    with at(*T(4.22, y + .72, 2.62)): oillamp(0, 0, 0, 1.2, "shade", "brass")
    light("cl", "POINT", T(4.08, y + 1.02, 2.55), 7, "ffcf98", .06)
    coolwin(3.15, 8.0, z1 + .4, "-z", 1.8, 1.4, 26); eaves(x0 - .02, x1 + .3, z1 + .1, 7.2, .8, mat="rust")
    return {"door": ((1.72, y + 1.55, .95), (3.3, y + .95, 2.2)), "seat": ((3.2, y + 1.15, 1.02), (3.2, y + .8, 2.6)), "wall": ((2.1, y + 1.55, 2.0), (4.4, y + 1.2, 1.6)), "back": ((3.7, y + 1.55, 3.0), (2.4, y + 1.2, .3)), "win": ((2.0, y + 1.55, .9), (2.9, y + 1.3, 3.3)), "side": ((2.1, y + 1.55, 1.3), (3.2, y + .75, 1.9))}
def beam_l(p, q, t): 
    a, b = V(p), V(q); d = b - a; return soft("wood", *((a + b) / 2), d.length, t, t, r=t * .2, wobble=.002, rot=[math.degrees(r) for r in d.to_track_quat("X", "Z").to_euler()])
def yarnball(m, x, y, z, r):
    ball(m, x, y, z, r, seg=18)
    for k in range(5):
        a, b = k * 1.3, k * .9; rot = (math.degrees(a), math.degrees(b), k * 40)
        with at(x, y, z, *(rot[2], rot[0], rot[1])): tube("yb", [(r * 1.0 * math.cos(q * math.pi / 8), r * 1.0 * math.sin(q * math.pi / 8), (k - 2) * r * .1) for q in range(17)], r * .045, M[m], res=4, resample=1)

# ---- tea ----------------------------------------------------------------------------------------------------
def pinebranch():
    """A bough of the old pine beside the tower, OUTSIDE the round window: it comes in from one side, never nearer than 45 cm to the bars, and leaves the middle free.
    In the frame of the wall: x to the reader's right, y outwards, z up. Needles sit on twigs, twigs on the bough."""
    seed = random.getstate(); random.seed(505); bough = [V(p) for p in ((-3.1, 1.35, -.05), (-2.2, 1.1, .24), (-1.65, .95, .40), (-1.2, .84, .46), (-.8, .78, .50))]
    tube("pn", bough, .03, M["bark"], res=10, radii=[1.9, 1.5, 1.1, .75, .35]); NV, NF = [], {"leaf0": [], "leaf1": [], "leaf2": []}
    def twig(p, d, L):
        d = d.normalized(); q = p + d * L + V((0, 0, L * .22)); m = p.lerp(q, .5) - V((0, 0, L * .06)); tube("pt", [p, m, q], .008, M["bark"], res=6, radii=[1.2, .9, .5], resample=2)
        for i in range(46):
            t = .3 + .7 * i / 45; c = (p.lerp(m, t * 2) if t < .5 else m.lerp(q, t * 2 - 1)); ax = (q - m).normalized(); a = i * 2.4; u = ax.orthogonal().normalized(); w = ax.cross(u); out = u * math.cos(a) + w * math.sin(a)
            n = (ax * R(.75, 1.05) + out * R(.6, .95) + V((0, 0, .22))).normalized() * R(.075, .105); sd = n.cross(V((R(-1, 1), 1, R(-1, 1)))).normalized() * .0032; k = len(NV); NV.extend((c - sd, c + sd, c + n * .6 + sd * .8, c + n, c + n * .6 - sd * .8)); NF[("leaf0", "leaf0", "leaf1", "leaf2")[int(R(0, 4))] if t > .5 else "leaf0"].append(tuple(range(k, k + 5)))
    for i, (t, dx, dy, dz, L) in enumerate(((.4, .4, .3, .8, .24), (.48, .6, .1, -.6, .2), (.55, .5, .3, .9, .24), (.62, .9, .2, -.4, .2), (.7, .4, 0, .9, .22), (.77, .8, .3, -.45, .2), (.83, .7, .1, .7, .2), (.91, .8, .2, -.4, .16), (.96, .6, .1, .8, .16), (1., 1, .1, .1, .17))):
        x = t * (len(bough) - 1); j = min(len(bough) - 2, int(x)); twig(bough[j].lerp(bough[j + 1], x - j), V((dx, dy, dz)), L)
    for m, fs in NF.items():
        def f(bm, fs=fs):
            for q in fs:
                for o in (q, q[::-1]): bm.faces.new([bm.verts.new(NV[i]) for i in o])      # both sides: the game draws front faces only
        put(_bm("nd", f), M[m])
    random.setstate(seed)

def tea():
    x0, x1, z0, z1, y, h = -1.75, 1.25, 1.52, 4.22, 6.0, 2.2; wx, wy, wr = -.20, 7.18, .62
    shell("tea", x0, x1, z0, z1, y, h, "ochre", None, [("o", wx, wy, wr)])
    boards("wood", x0, x1, z0, z1, y + h + .02, "z", .2, -.03, ("honeyw", "wood")); [beam3((x0, y + h - .05, z), (x1, y + h - .05, z), .1) for z in (1.95, 2.95, 3.9)]
    posts(x0, x1, z0, z1, y, h)
    # tatami round the sunken hearth (x -0.52..0.12, z 2.68..3.32)
    hx0, hx1, hz0, hz1 = -.52, .12, 2.68, 3.32; [B("wood", (a + c) / 2, y - .055, (b + d) / 2, c - a, .01, d - b, bevel=0, wobble=0) for a, b, c, d in ((x0, z0, x1, hz0), (x0, hz1, x1, z1), (x0, hz0, hx0, hz1), (hx1, hz0, x1, hz1))]      # low enough for the mats, above the garden's ceiling
    def mat_(a, b, c, d, m):
        soft(m, *T((a + c) / 2, y - .022, (b + d) / 2), c - a - .006, d - b - .006, .044, r=.008, seg=2, cuts=2, wobble=.0015); lw = c - a > d - b
        for s in (-1, 1):
            if lw: B("dteal", (a + c) / 2, y + .0015, (b + d) / 2 + s * ((d - b) / 2 - .026), c - a - .012, .004, .042, bevel=0, cuts=3, wobble=.0008)
            else: B("dteal", (a + c) / 2 + s * ((c - a) / 2 - .026), y + .0015, (b + d) / 2, .042, .004, d - b - .012, bevel=0, cuts=3, wobble=.0008)
    f = .085; mat_(x0, z0, hx1 + f, hz0 - f, "tatami"); mat_(hx1 + f, z0, x1, 3.0, "tatami2"); mat_(hx1 + f, 3.0, x1, z1, "tatami2") ; mat_(hx0 - f, hz1 + f, hx1 + f, z1, "tatami"); mat_(x0, hz0 - f, hx0 - f, z1, "tatami2")
    for a, b, c, d in ((hx0 - f, hz0 - f, hx1 + f, hz0), (hx0 - f, hz1, hx1 + f, hz1 + f), (hx0 - f, hz0, hx0, hz1), (hx1, hz0, hx1 + f, hz1)): soft("dark", *T((a + c) / 2, y - .01, (b + d) / 2), c - a, d - b, .11, r=.012, wobble=.002, cuts=1)
    for a, b, sx, sz in (((hx0 + hx1) / 2, hz0 + .01, .64, .02), ((hx0 + hx1) / 2, hz1 - .01, .64, .02), (hx0 + .01, 3.0, .02, .64), (hx1 - .01, 3.0, .02, .64)): B("clay", a, y - .085, b, sx, .15, sz, bevel=0)
    def ash(bm):
        n = 14; g = [[bm.verts.new(T(hx0 + (hx1 - hx0) * i / n, y - .10 + .03 * noise.noise(V((i * .45, j * .45, 2))) - .03 * math.exp(-((i - n / 2) ** 2 + (j - n / 2) ** 2) / 14), hz0 + (hz1 - hz0) * j / n)) for i in range(n + 1)] for j in range(n + 1)]
        for j in range(n):
            for i in range(n): q = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])); q.smooth = True; q.normal_update(); q.normal.z < 0 and q.normal_flip()
    put(_bm("ash", ash), M["stone"]); M["ember"] = glow("ember", "ff7a30", 2.2)
    for k in range(9): a = k * .7; r = .03 + .012 * k; soft("ember" if k % 3 != 1 else "ink", *T(-.2 + r * math.cos(a), y - .098 + .012 * (k % 2), 3.0 + r * math.sin(a)), .065, .035, .032, r=.01, rot=(R(-20, 20), R(-20, 20), R(0, 180)))
    light("fire", "POINT", T(-.2, y + .02, 3.0), 13, "ff9048", .07); light("fire2", "POINT", T(-.2, y + .45, 3.0), 12, "ffa860", .15)
    # hook, fish and kettle over the fire
    hy = y + .40; tube("jz", [T(-.2, y + h - .08, 3.0), T(-.2, y + .82, 3.0)], .014, M["pale"], res=12); tube("jh", [T(-.2, y + .86, 3.0), T(-.2, y + .62, 3.0), T(-.17, y + .575, 3.0), T(-.14, y + .60, 3.0)], .008, M["iron"], res=8)
    with at(*T(-.2, y + 1.80, 3.0), rz=12):          # carved fish that sets the height
        prism("dark", [(-.03, -.045), (.03, -.045), (.034, .045), (-.034, .045)], .3, r=.02); [prism("dark", [(-.012, -.07), (.012, -.07), (.012, .07), (-.012, .07)], .07, x=-.18, r=.01), oval("gold", .1, .012, .008, .008, -.0345, 10)]
        for k in range(3): tube("sc", [(-.08 + k * .05, -.035, -.03), (-.06 + k * .05, -.036, 0), (-.08 + k * .05, -.035, .03)], .0025, M["gold"], res=4)
    # what the garden sees of it through its glass: the boarded underside of this room on its joists, a beam along the front, and the rafters and boards of the eaves
    boards("honeyw", x0 - .05, x1 + .05, 3.42, z1 + .1, y - .115, "x", .2, -.025, ("honeyw", "wood"))
    for x in (-1.5, -.9, -.2, .4, 1.0): beam3((x, y - .15, 3.62), (x, y - .15, z1 + .1), .06, "dark")
    beam3((x0 - .1, y - .12, z1 + .08), (x1 + .1, y - .12, z1 + .08), .13, "dark")
    for i in range(5): z = z1 + .2 + i * .165; soft("honeyw" if i % 2 else "wood", *T((x0 + x1) / 2, 6.20 - i * .083, z), x1 - x0 + .5, .172, .02, r=.005, seg=1, rot=(-26.6, 0, 0))
    for x in (-1.9, -1.2, -.5, .2, .9): beam3((x, 6.21, z1 + .1), (x, 5.80, z1 + .92), .05, "dark")
    light("und", "AREA", T(-.25, 5.35, 4.1), 14, "ffd8ac", 1.6, "warm", (180, 0, 0), .8); light("und", "AREA", T(-.25, 5.35, 4.3), 9, "9cc6e8", 2.4, "cool", (180, 0, 0), 1)
    # cushions, the round window with its pine lattice, ledge
    cushion("verm", -1.02, 3.0, y, .5, .075); cushion("indigo", .62, 3.0, y, .5, .075, "cream"); cushion("moss", -.2, 2.25, y, .44, .06)
    with on("z", z1, wx, -1, wy):
        lathe("rw", [(wr - .01, -.09), (wr - .01, .03), (wr + .012, .05), (wr + .065, .05), (wr + .08, .03), (wr + .08, 0)], M["dark"], (0, 0, 0), (90, 0, 0), seg=56, cap=False, wobble=.002)
        for x in (-.21, .21): hh = 2 * math.sqrt(wr ** 2 - x * x); soft("wood", x, .06, 0, .022, .024, hh, r=.004, seg=2)
        for z in (-.24, .3): ww = 2 * math.sqrt(wr ** 2 - z * z); soft("wood", 0, .066, z, ww, .02, .02, r=.004, seg=2)
        pinebranch()
        soft("pale", 0, -.09, -wr - .14, 1.7, .2, .036, r=.012, cuts=2)
        turned("dteal", [(0, 0), (.04, 0), (.055, .05), (.02, .1), (.024, .12), (0, .12)], .62, -.09, -wr - .122); [tube("fs", [(.62, -.09, -wr), (.62 + s * .06, -.1, -wr + .12), (.62 + s * .1, -.1, -wr + .2)], .004, M["bark"], res=4) for s in (-1, .2, 1.1)]; [ball("coral", .62 + s, -.1, -wr + t, .014, seg=8) for s, t in ((-.1, .2), (-.07, .14), (.02, .2), (.11, .2), (.08, .13))]
        for k in range(3): turned(("cream", "jade", "clay")[k], [(0, 0), (.028, 0), (.038, .03), (.039, .058), (.034, .058), (.028, .014), (0, .012)], -.72 + k * .1, -.09, -wr - .122)
    # west wall: alcove with a fox scroll, tea shelves. East: cupboard and the fox's masks
    for ax, c, f, a, b in (("x", x0, 1, z0, z1), ("z", z1, -1, x0, x1), ("x", x1, -1, 2.62, z1), ("z", z0, 1, .32, x1)):          # woven bamboo below, a rail on top
        n = round((b - a) / .2); k = (b - a) / n
        with on(ax, c, (a + b) / 2, f, y):
            for i in range(n):
                for j in range(3): soft("straw" if (i + j) % 2 else "honeyw", (i + .5) * k - (b - a) / 2, -.006, .2 + j * .135, k - .004, .012, .131, r=.004, seg=1)
            soft("dark", 0, -.016, .555, b - a, .034, .045, r=.008, cuts=2, wobble=.003)
    with on("x", x0, 2.60, 1, y):          # rail with six pegs: here the guests' names will hang
        soft("dark", 0, -.012, 1.42, 1.56, .024, .06, r=.008, cuts=2); [tube("pg", [(-.65 + i * .26, -.02, 1.42), (-.65 + i * .26, -.05, 1.425)], .007, M["pale"], res=6) for i in range(6)]
    for x, m in ((.92, 0), (-1.32, 1)):
        with on("z", z1, x, -1, y):
            if m == 0: tube("bv", [(0, -.045, .98), (0, -.045, 1.3)], .035, M["pale"], res=14); [turned("wood", [(.036, 0), (.04, .006), (.036, .012)], 0, -.045, q, 16, cap=False) for q in (1.02, 1.2)]; tube("cs", [(0, -.045, 1.28), (.02, -.08, 1.42), (.09, -.1, 1.55)], .004, M["bark"], res=6); [ball("coral" if q % 2 else "cream", .02 + q * .017, -.082 - q * .006, 1.42 + q * .035, .02, .8, seg=12) for q in range(4)]; build.leaves((.04, -.09, 1.42), (.07, .03, .08), 14, .045, M["leaf1"], inner=.2)
            else:
                turned("dark", [(0, 0), (.008, 0), (.008, .3), (0, .3)], -.15, -.03, 1.62, 10, (0, 90, 0))
                for q in range(3): tube("ct", [(-.1 + q * .1, -.03, 1.62), (-.1 + q * .1, -.03, .9 + .08 * q)], .002, M["verm"], res=4); [ball(("coral", "cream", "jade", "gold")[(q + w) % 4], -.1 + q * .1, -.032, 1.5 - w * .15 + .04 * q, .024, .8, seg=12) for w in range(4)]
    with on("x", x1, 3.42, -1, y):
        soft("wood", 0, -.02, 1.73, .56, .03, .04, r=.01); lb("jade", 0, -.012, .98 + .22, .5, .006, 1.02, bevel=0, wobble=.002, cuts=2); lb("paper", 0, -.017, 1.2, .38, .004, .8, bevel=0, wobble=.002, cuts=2); [turned("dark", [(0, 0), (.016, 0), (.016, .58), (0, .58)], -.29, -.025, z, 12, (0, 90, 0)) for z in (.69, 1.71)]
        oval("verm", .09, 1.42, .075, .075, -.0225); fox(-.03, 1.02, -.0225)
        text("sc", "茶", YUJI, .1, "ink", (-.13, -.0225, 1.48)); soft("verm", .15, -.0215, .87, .03, .002, .03, r=.002)
    with on("x", x0, 3.78, 1, y):
        for z in (.95, 1.3): shelf(0, z, .72, .17)
        for i, (m, t) in enumerate((("dteal", "茶"), ("coral", "桜"), ("gold", "麦"), ("jade", None))): jar(m, "dark", -.26 + i * .17, -.09, 1.3, .055, .15, t)
        for i in range(4): turned(("cream", "verm", "cream", "indigo")[i], [(0, 0), (.026, 0), (.036, .03), (.037, .06), (.032, .06), (.026, .014), (0, .012)], -.27 + i * .12, -.09, .95)
        turned("clay", [(0, 0), (.05, 0), (.075, .04), (.06, .085), (.03, .1), (.03, .106), (.012, .11), (.014, .125), (0, .128)], .25, -.09, .95); tube("ts", [(.18, -.1, .99), (.13, -.11, 1.02), (.115, -.11, 1.05)], .012, M["clay"], res=8, radii=[1.2, .8, .7]); tube("th", [(.31, -.09, 1.02), (.36, -.09, 1.0), (.32, -.09, .97)], .006, M["clay"], res=6)
    with on("x", x1, 2.06, -1, y):
        soft("wood", 0, -.21, .44, 1.0, .4, .84, r=.014, cuts=2); soft("dark", 0, -.21, .875, 1.06, .44, .035, r=.01)
        for s in (-1, 1):
            soft("dark", s * .245, -.415, .44, .47, .022, .72, r=.006); [soft("paper", s * .245 + (i - .5) * .21, -.42, .44 + (j - 1) * .225, .19, .02, .205, r=.003) for i in range(2) for j in range(3)]
        oillamp(-.33, -.2, .892, 1.25, "shade", "brass"); soft("dark", .12, -.2, .905, .42, .27, .022, r=.008)
        turned("cream", [(0, 0), (.05, 0), (.085, .05), (.09, .085), (.08, .085), (.05, .02), (0, .016)], .02, -.2, .916); turned("leaf2", [(0, .05), (.074, .05)], .02, -.2, .916, cap=False); turned("pale", [(0, 0), (.024, 0), (.03, .05), (.02, .055), (.018, .1), (0, .1)], .22, -.18, .916)
        for x, z, m in ((-.25, 1.62, "white"), (.12, 1.72, "verm")): mask(x, z, m)
    light("cl", "POINT", T(.95, y + 1.24, 1.98), 8, "ffcf98", .06)
    with unit(.55, z0, "+z", y):
        text_board("一服どうぞ", .0, 1.88)
    hung(.72, 7.86, 3.72, .13, .26, "dim", "茶", .15, 6, "ffd4a0"); hung(-1.4, 7.92, 2.0, .09, .18, "dim", None, .14, 3, "ffd4a0", .06)
    light("fill", "POINT", T(-.6, y + 1.8, 2.3), 6, "ffd4a4", .3)
    wall("plaster", "x", 1.36, 3.0, 4.34, 5.8, 8.3, 1, wob=.01)
    coolwin(wx, wy, z1 + .5, "-z", 1.2, 1.2, 16); light("bough", "AREA", T(wx + .9, wy + 1.0, z1 + 1.9), 16, "a8c4ee", .9, "cool", (-50, 0, 0), .9); light("bough2", "POINT", T(wx + .9, wy + .1, z1 + .35), 2.2, "ffcf98", .12); eaves(x0 - .3, x1 + .05, z1 + .1, 6.35, .8); blocker(-.2, y + h + .2, 2.9, 4, .04, 4)
    return {"door": ((-.92, y + 1.55, 1.75), (-.1, y + .75, 3.6)), "sit": ((-.2, y + 1.1, 2.2), (-.2, y + .85, 4.2)), "west": ((.3, y + 1.55, 2.4), (-1.7, y + 1.0, 3.3)), "east": ((-1.2, y + 1.55, 3.4), (1.1, y + 1.0, 2.1)), "hearth": ((-.9, y + 1.55, 2.3), (-.15, y + .2, 3.0))}
def fox(x, z, y):
    patch("coral", [(x - .1, z - .12), (x + .08, z - .12), (x + .07, z + .02), (x + .0, z + .1), (x - .06, z + .06)], y); patch("coral", [(x - .02, z + .06), (x + .06, z + .1), (x + .05, z + .19), (x + .015, z + .15), (x - .02, z + .2), (x - .04, z + .12)], y - .002)
    tube("ft", [(x + .06, y, z - .11), (x + .15, y, z - .08), (x + .16, y, z + .04), (x + .11, y, z + .1)], .025, M["coral"], res=8, radii=[.5, 1.1, 1, .2]); patch("cream", [(x - .03, z + .08), (x + .02, z + .06), (x + .0, z + .12)], y - .0045)
def text_board(s, x, z, mat="honeyw", size=.1):
    with at(x, -.012, z): soft(mat, 0, 0, 0, size * len(s) * 1.05 + .1, .024, size * 1.55, r=.01); text("tb", s, YUJI, size, "ink", (0, -.0145, 0))

# ------------------------------------------------------------------ run
ROOMS = {"lookout": lookout, "garden": garden, "weaving": weaving, "tea": tea}
def room(what):
    if what in ROOMS: return ROOMS[what]
    import game_tower_rooms2; return game_tower_rooms2.ROOMS[what]          # lost, workshop, post: only when asked for
def finish(scene, groups, cams):
    if "--count" in sys.argv:
        dg = bpy.context.evaluated_depsgraph_get(); c = {}
        for o in bpy.data.objects:
            if o.type == "MESH" and o.get("bake"):
                me = o.evaluated_get(dg).data; k = (o["bake"], o.name.split(".")[0], me.materials[0].name if me.materials and me.materials[0] else "-"); q = c.setdefault(k, [0, 0]); q[0] += 1; q[1] += sum(len(f.vertices) - 2 for f in me.polygons)
        for k, (n, t) in sorted(c.items(), key=lambda e: -e[1][1])[:24]: print("INFO HEAVY", *k, n, "objects", t)
        tris(scene); return
    if "--preview" in sys.argv: views("../w3-tower-art/prev", scene.replace("game_", ""), cams, size=(960, 540), samples=24); tris(scene); return
    obs = {}
    for g, size, samples, brush, margin in groups:
        ob = bake(scene, g, size, samples, brush, margin=margin); ob["bake"] = g; ob.data.name = "m_" + g; obs[g] = ob
        if "--diag" in sys.argv:            # what did the bake write, per material: faces, size on the picture, brightness
            im = bpy.data.images[g + "_warm_8"]; n = im.size[0]; px = np.empty(n * n * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(n, n, 4); uv = ob.data.uv_layers["bake"].data; c = {}
            for q in ob.data.polygons:
                u = [uv[i].uv for i in q.loop_indices]; e = c.setdefault((ob.data.materials[q.material_index].name, "up" if q.normal.z > .7 else "down" if q.normal.z < -.7 else "side"), [0, 0., 0., 0.]); a = abs(sum(u[i - 1].x * u[i].y - u[i].x * u[i - 1].y for i in range(len(u)))) / 2
                m = sum(u, V((0, 0))) / len(u); v = px[min(n - 1, int(m.y * n)), min(n - 1, int(m.x * n)), :3].mean(); e[0] += 1; e[1] += q.area; e[2] += a * n * n; e[3] += v * q.area
            for k, e in sorted(c.items()): print("INFO DIAG", *k, "faces", e[0], "m2 %.3f px %.0f px/m %.0f light %.3f" % (e[1], e[2], (e[2] / max(e[1], 1e-9)) ** .5, e[3] / max(e[1], 1e-9)))
    if "plugs" in obs:
        d = os.path.join(ROOT, ".cache", scene + ".blend"); keep = d + ".joined"
        if PREPARE: os.makedirs(os.path.dirname(d), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=keep, compress=True, copy=True)
        split_plugs(obs["plugs"]); export(scene)
        if PREPARE: shutil.move(keep, d)        # bake_one needs the joined plugs
    else: export(scene)

def main(what):
    reset(71 + sum(map(ord, what))); sky("indigo", "teal", .5, "night"); materials(); M["screen_paper"] = P("screen_paper", "f2e2bc", scale=4, wear=0, grime=.4); M["lidb"] = M["ink"]
    if what == "stair":
        with group("stair"): stair()
        with group("entry"): entry()
        with group("boarded"): boarded()
        with group("plugs"): plugs()
        for o in bpy.data.objects:
            if o.get("bake") == "boarded": o["hide_for"] = "entry,stair,plugs"
        blocker(2.9, 1, GZ, .04, 3, 2); light("pas", "POINT", T(2.65, 1.7, GZ), 8, "ffcc94", .1)
        cams = {"in": ((1.6, 1.55, -1.0), (-.6, 1.5, -1.0)), "up": ((.95, 1.55, -.9), (-.3, 4.2, .2)), "nw": ((.4, 1.75, -1.0), (-1.3, 1.8, -.9)), "west": ((-1.0, 2.0, -.5), (-.9, 2.2, 1.4)), "south": ((-.9, 5.15, .7), (.9, 5.6, 1.2)), "down": ((-.75, 9.9, .9), (.4, 5, -.4)), "mid": ((.9, 4.4, -.95), (-1.2, 4.7, -.6)), "top": ((-.9, 9.6, -.9), (-.9, 9.9, 1.3)), "ent": ((2.82, 1.55, -.7), (1.6, 1.3, -1.0))}
        eyes = [T(*p) for y, x, z in [(y, SX, WZ + .8) for y in SDOOR.values()] + [(y, WX + .8, EZ) for y in EDOOR.values()] + [(WS, WX + .8, GZ), (0, WX + .5, GZ), (0, WX + 1.3, GZ)] for h in (.9, 1.55) for p in ((x, y + h, z),)]
        for side, y0, y1 in FL:
            (bx, by), rz, L = SIDES[side]; m = Matrix.Translation((bx, by, 0)) @ Matrix.Rotation(math.radians(rz), 4, "Z"); eyes += [m @ V((s, w, max(y0, min(y1, y0 + (y1 - y0) * s / L)) + h)) for s in (-.45, .25 * L, .75 * L, L + .45) for w in (.3, .65) for h in (.95, 1.55)]
        if not {"--preview", "--count"} & set(sys.argv): tight.start(eyes, ("plugs", "boarded"))
        finish("game_tower", (("stair", 4096, 48, 2, .0014), ("entry", 512, 64, 1, .006), ("boarded", 512, 64, 1, .006), ("plugs", 1024, 64, 1, .004)), cams)
    else:
        with group(what): cams = room(what)()
        finish("game_tower_" + what, ((what, {"garden": 2560}.get(what, 3072), 64, 2, .0016),), cams)
if __name__ == "__main__": main("stair")
