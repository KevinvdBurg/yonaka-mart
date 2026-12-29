"""Architecture vocabulary for Yonaka Mart: roofs, windows, foliage, lanterns."""
import yonaka as Y
from yonaka import *
from contextlib import contextmanager
from mathutils import Euler

_stack = [Matrix()]
_put = Y.put
def put(ob, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), group=None, bevel=0, wobble=0, seg=2):
    _put(ob, mat, loc, rot, group or CUR[0], bevel, wobble, 1 if CUR[0] in ('tower', 'far', 'houses', 'lane_bridge', 'lane_stop', 'steps_hill') else seg)
    ob.matrix_world = _stack[-1] @ Matrix.Translation(loc) @ Euler([math.radians(r) for r in rot]).to_matrix().to_4x4()
    return ob
Y.put = put
CUR = [None]

@contextmanager
def at(x=0, y=0, z=0, rz=0, rx=0, ry=0):
    """Build everything inside this block in a moved and turned local frame."""
    _stack.append(_stack[-1] @ Matrix.Translation((x, y, z)) @ Euler([math.radians(r) for r in (rx, ry, rz)]).to_matrix().to_4x4())
    try: yield
    finally: _stack.pop()

@contextmanager
def group(name):
    old = CUR[0]; CUR[0] = name
    try: yield
    finally: CUR[0] = old

def light(name, kind, loc, energy, color="honey", size=.3, grp="warm", rot=(0, 0, 0), size_y=None):
    o = Y.lamp(name, kind, loc, energy, color, size, grp, rot, size_y)
    o.matrix_world = _stack[-1] @ o.matrix_basis; return o

def roof(w, d, h, mat, ridge, over=.35, z=0, gable=None, curve=1.35, up=.16):
    """Tiled gable roof, ridge along X, with a sagging slope and lifted corners."""
    W, D = w + over * 2, d + over * 2; pitch = .17; nt = max(4, round(W / pitch)); nx = nt * 4; rows = max(4, round(math.hypot(D / 2, h) / .2)); ny = rows * 2
    def f(bm):
        for s in (-1, 1):
            g = []
            for j in range(ny + 1):
                t = j / ny; row = []
                for i in range(nx + 1):
                    u = i / nx * 2 - 1; x = u * W / 2
                    zz = h * (1 - t) ** curve + up * abs(u) ** 3.2 * t - .05 * (1 - u * u) * (1 - t)
                    zz += .045 * abs(math.cos(math.pi * i / 4)) + (.022 if j % 2 else 0)
                    row.append(bm.verts.new((x, s * (t * D / 2), zz)))
                g.append(row)
            for j in range(ny):
                for i in range(nx):
                    q = (g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); bm.faces.new(q if s < 0 else q[::-1]).smooth = True
    r = put(Y._bm("roof", f), mat, (0, 0, z)); so = r.modifiers.new("s", "SOLIDIFY"); so.thickness = .06; so.offset = -1
    pts = [(-W / 2 - .05, 0, z + h + .16), (-W / 4, 0, z + h + .05), (0, 0, z + h + .03), (W / 4, 0, z + h + .05), (W / 2 + .05, 0, z + h + .16)]
    tube("ridge", pts, .085, ridge)
    for s in (-1, 1): lathe("cap", [(0, -.03), (.12, -.03), (.13, 0), (.12, .03), (0, .03)], ridge, (s * (W / 2 + .06), 0, z + h + .17), (0, 90, 0), seg=14)
    if gable:
        def g(bm):
            n = 8
            for s in (-1, 1):
                x = s * w / 2; top = [bm.verts.new((x, (k / n * 2 - 1) * d / 2, h * (1 - abs(k / n * 2 - 1) * d / D) ** curve - .06)) for k in range(n + 1)]
                bot = [bm.verts.new((x, (k / n * 2 - 1) * d / 2, -.02)) for k in range(n + 1)]
                for k in range(n):
                    q = (bot[k], bot[k + 1], top[k + 1], top[k]); bm.faces.new(q if s > 0 else q[::-1])
        put(Y._bm("gable", g), gable, (0, 0, z))
        for s in (-1, 1):
            for e in (-1, 1): tube("barge", [(s * (W / 2 - .04), 0, z + h - .06), (s * (W / 2 - .04), e * D / 4, z + h * .5 ** curve - .07), (s * (W / 2 - .04), e * D / 2, z + up - .07)], .045, ridge)

def window(w, h, frame, pane, nx=2, ny=2, sill=True, thing=None, dark=None, hood=None):
    """Lit window on the local -Y face. Origin at its centre."""
    box("pane", (w, .02, h), pane, (0, .02, 0), wobble=0, bevel=0)
    t = .055
    for s in (-1, 1): box("fr", (t, .09, h + t * 2), frame, (s * (w / 2 + t / 2), -.015, 0)); box("fr", (w, .09, t), frame, (0, -.015, s * (h / 2 + t / 2)))
    for i in range(1, nx): box("mu", (.024, .04, h), frame, (w * (i / nx - .5), -.005, 0), bevel=.004)
    for j in range(1, ny): box("mu", (w, .035, .024), frame, (0, -.003, h * (j / ny - .5)), bevel=.004)
    if sill: box("sill", (w + .26, .2, .05), frame, (0, -.08, -h / 2 - .08))
    if hood:
        box("hood", (w + .4, .42, .03), hood, (0, -.2, h / 2 + .17), (16, 0, 0), wobble=.012, cuts=2)
    if thing and dark:
        if thing == "plant":
            lathe("pt", [(.05, 0), (.075, .11), (0, .11)], dark, (-w * .22, .0, -h / 2), seg=10)
            for k in range(7): tube("lf", [(-w * .22, 0, -h / 2 + .1), (-w * .22 + random.uniform(-.1, .1), -.005, -h / 2 + .22), (-w * .22 + random.uniform(-.2, .2), -.01, -h / 2 + random.uniform(.2, .34))], .014, dark, radii=[1, 1.4, .1])
        if thing == "cat":
            x = w * .18; z = -h / 2
            lathe("cb", [(.075, 0), (.1, .07), (.075, .17), (.035, .22), (0, .22)], dark, (x, 0, z), seg=12); lathe("ch", [(0, -.055), (.05, -.03), (.06, 0), (.045, .04), (0, .05)], dark, (x, -.01, z + .26), seg=12)
            for s in (-1, 1): lathe("ce", [(.022, 0), (0, .06)], dark, (x + s * .035, -.01, z + .3), seg=6)
            tube("ct", [(x + .08, 0, z + .03), (x + .2, 0, z + .03), (x + .22, 0, z + .16), (x + .17, 0, z + .2)], .017, dark)
        if thing == "bottles":
            for k in range(4): b = random.uniform(.1, .2); lathe("bt", [(.03, 0), (.032, b * .6), (.012, b * .8), (.012, b), (0, b)], dark, (-w * .3 + k * .085, 0, -h / 2), seg=9)

def foliage(radius, mats, n=420, leaf=.07, loc=(0, 0, 0), squash=(1, 1, .8), core=True):
    """Bush or tree crown made of painted dabs around a dark lumpy core."""
    if core:
        def c(bm):
            bmesh.ops.create_icosphere(bm, subdivisions=3, radius=radius * .8)
            for v in bm.verts: v.co *= 1 + noise.noise(v.co * 2.2 / radius + Vector((loc[0], loc[1], 3))) * .5; v.co = Vector([v.co[i] * squash[i] for i in range(3)])
            for f in bm.faces: f.smooth = True
        put(Y._bm("core", c), mats[0], loc)
    for mi, m in enumerate(mats[1:]):
        def f(bm):
            for _ in range(n // (len(mats) - 1)):
                d = Vector([random.gauss(0, 1) for _ in range(3)]).normalized()
                if d.z < -.5: continue
                if mi and d.z < random.uniform(-.2, .5): continue
                p = d * radius * random.uniform(.78, 1.0) * (1 + noise.noise(d * 2.2 + Vector((loc[0], loc[1], 3))) * .5); p = Vector([p[i] * squash[i] for i in range(3)])
                t = d.cross(Vector((random.random(), random.random(), 1))).normalized(); b = d.cross(t); s = leaf * random.uniform(.6, 1.4); k = d * s * .3
                q = [p - t * s, p - b * s * .5 + k, p + t * s, p + b * s * .5 + k]
                bm.faces.new([bm.verts.new(v) for v in q])
        put(Y._bm("leaves", f), m, loc)

def lantern(r, h, paper, cap, loc=(0, 0, 0), label=None, ink=None, cord=.2):
    n = 10; prof = [(r * .5, 0)]
    for i in range(n + 1): t = i / n; prof.append((r * (.52 + .48 * math.sin(math.pi * (t * .86 + .07)) ** .7) * (1.02 if i % 2 else .975), t * h))
    x, y, z = loc
    lathe("lan", prof, paper, (x, y, z), seg=16, cap=False)
    lathe("lc", [(r * .3, -.035), (r * .56, -.03), (r * .56, .012), (r * .3, .02)], cap, (x, y, z), seg=18); lathe("lc", [(r * .56, -.012), (r * .56, .035), (r * .25, .05), (0, .05)], cap, (x, y, z + h), seg=18)
    tube("cord", [(x, y, z + h + .04), (x, y, z + h + cord)], .008, cap)
    tube("tas", [(x, y, z - .03), (x, y, z - .15)], .012, cap)
    if label:
        k = len(label); s = min(h * .8 / k, r * 1.1)
        for i, ch in enumerate(label): text("ll", ch, "YujiBoku-Regular.ttf", s, ink, (x, y - r * (.99 if k < 3 or 0 < i < k - 1 else .93), z + h * .5 + ((k - 1) / 2 - i) * s * .95), depth=.004)

def shelves(x0, x1, y, z0, rows, gap, M, prod, depth=.42, stripes=("gold", "verm"), back="pale", dense=1.0):
    """Shop shelving filled with little labelled packets, jars and bottles. Front is -Y."""
    R = random.uniform; w = x1 - x0; c = (x0 + x1) / 2
    box("sb", (w, .05, rows * gap + .1), M[back], (c, y + depth / 2, z0 + rows * gap / 2))
    for s in (-1, 1): box("se", (.05, depth, rows * gap + .16), M["wood"], (c + s * w / 2, y, z0 + rows * gap / 2))
    for j in range(rows):
        z = z0 + j * gap; box("ss", (w, depth, .035), M["pale"], (c, y, z)); box("sp", (w, .014, .06), M[stripes[j % len(stripes)]], (c, y - depth / 2 - .005, z), bevel=0)
        x = x0 + .07
        while x < x1 - .14:
            pw, ph, m, kind = R(.09, .17), R(.5, .8) * gap, random.choice(prod), R(0, 1)
            for k in range(random.choice((2, 2, 3))):
                if x + pw > x1 - .05: break
                if kind < .22: lathe("ja", [(pw * .42, 0), (pw * .46, ph * .1), (pw * .46, ph * .68), (pw * .3, ph * .8), (pw * .34, ph * .82), (pw * .34, ph), (0, ph)], m, (x + pw / 2, y - .08, z + .02), seg=12, wobble=0)
                elif kind < .4: lathe("bo", [(pw * .32, 0), (pw * .34, ph * .6), (pw * .13, ph * .82), (pw * .15, ph * 1.05), (0, ph * 1.05)], m, (x + pw / 2, y - .08, z + .02), seg=11, wobble=0)
                else:
                    with at(x + pw / 2, y - .08 + R(-.02, .02), z + .02, rz=R(-6, 6)):
                        box("pk", (pw, .1, ph), m, (0, 0, ph / 2), bevel=.006, wobble=.008); box("p2", (pw * .97, .006, ph * R(.22, .4)), random.choice(prod), (0, -.054, ph * R(.3, .68)), bevel=0, wobble=.003)
                        lathe("p3", [(0, 0), (pw * .24, 0), (0, .004)], random.choice(prod), (0, -.06, ph * R(.42, .62)), (90, 0, 0), seg=10)
                x += pw + .014
            x += R(0, .05) / dense


# ================================================= town kit (exterior and lanes)
def smooth(a, b, v):
    t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t)

def curve(points):
    """Smooth function through (x, y) points, flat outside them."""
    def f(x):
        if x <= points[0][0]: return points[0][1]
        for (a, p), (b, q) in zip(points, points[1:]):
            if x <= b: return p + (q - p) * smooth(a, b, x)
        return points[-1][1]
    return f

LOD = [1.0]   # above 1: wider tiles for roofs nobody can walk up to
def tiles(w, run, rise, mat, under=None, pitch=.19, course=.24, sag=1.25, up=.0, thick=.07):
    """One tiled slope: high edge on y=0 at z=rise, eave at y=-run, z=0, centred on x. One skin of tiles, a rounded eave edge and a board
    below: a third of the triangles of roof()."""
    pitch *= LOD[0]; course *= LOD[0]
    nt = max(3, round(w / pitch)); nx = nt * 4; ny = max(3, round(math.hypot(run, rise) / course))
    prof = (.0, .034, .046, .034)
    def zz(u, t): return rise * (1 - t) ** sag + up * abs(u) ** 3 * t
    def f(bm):
        def row(t, dz, dy=0):
            return [bm.verts.new((w * (i / nx - .5), -run * t + dy, zz(i / nx * 2 - 1, t) + prof[i % 4] + dz)) for i in range(nx + 1)]
        last = None
        for j in range(ny):
            a, b = row(j / ny, .0), row((j + 1) / ny, .03)
            if last:
                for i in range(nx): bm.faces.new((a[i], a[i + 1], last[i + 1], last[i])).smooth = True
            for i in range(nx): bm.faces.new((a[i + 1], a[i], b[i], b[i + 1])).smooth = True
            last = b
        lip = [bm.verts.new((v.co.x, v.co.y + .015, zz(v.co.x / w * 2, 1) - thick + .03)) for v in last]
        for i in range(nx): bm.faces.new((last[i + 1], last[i], lip[i], lip[i + 1]))
    put(Y._bm("tiles", f), mat)
    m = max(4, round(w / .8))
    def g(bm):
        for s0 in (0,):
            r = [[bm.verts.new((w * (i / m - .5), -run * t + .01, zz(i / m * 2 - 1, t) - thick + .03)) for i in range(m + 1)] for t in (0, .35, .7, 1)]
            for a, b in zip(r, r[1:]):
                for i in range(m): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        for s in (-1, 1):     # closed ends
            q = [bm.verts.new((s * w / 2, -run * t, zz(1, t) + d)) for t in (0, .35, .7, 1) for d in (-thick + .03, .03)]
            for k in range(3):
                e = (q[2 * k], q[2 * k + 1], q[2 * k + 3], q[2 * k + 2]); bm.faces.new(e if s < 0 else e[::-1])
    put(Y._bm("soffit", g), under or mat)

def gable(w, d, h, mat, ridge, wall=None, over=.35, up=.12, pitch=.19, course=.24, boards=None):
    """Tiled gable roof from two tiles() slopes, ridge along x. Eaves at z=0."""
    W, D = w + over * 2, d + over * 2
    for a in (0, 180):
        with at(rz=a): tiles(W, D / 2, h, mat, boards, pitch, course, up=up)
    tube("ridge", [(-W / 2 - .06, 0, h + .2), (-W / 4, 0, h + .09), (0, 0, h + .07), (W / 4, 0, h + .09), (W / 2 + .06, 0, h + .2)], .1, ridge, res=8, resample=3)
    for s in (-1, 1):
        lathe("cap", [(0, -.03), (.13, -.03), (.15, 0), (.13, .03), (0, .03)], ridge, (s * (W / 2 + .08), 0, h + .2), (0, 90, 0), seg=12)
        for e in (-1, 1): tube("barge", [(s * (W / 2 - .02), e * D / 2 * t, h * (1 - t) ** 1.25 + up * t - .08) for t in (0, .33, .66, 1)], .05, ridge, res=4, resample=3)
        if wall:
            n = 8; q = [(k / n * 2 - 1) for k in range(n + 1)]
            def g(bm):
                top = [bm.verts.new((s * w / 2, y * d / 2, h * max(0, 1 - abs(y) * d / D) ** 1.25 - .04)) for y in q]; bot = [bm.verts.new((s * w / 2, y * d / 2, -.05)) for y in q]
                for k in range(n):
                    f = (bot[k], bot[k + 1], top[k + 1], top[k]); bm.faces.new(f if s > 0 else f[::-1])
            put(Y._bm("gab", g), wall)

def leaves(centre, rad, n, size, mat, up=.25, thin=1.0, inner=.7):
    """Close-up leaves: each a pointed blade folded on its rib (4 triangles), hanging outward. rad = (x, y, z)."""
    def f(bm):
        c = Vector(centre)
        for _ in range(n):
            d = Vector([random.gauss(0, 1) for _ in range(3)]).normalized()
            if d.z < -.75: continue
            p = c + Vector((d.x * rad[0], d.y * rad[1], d.z * rad[2])) * random.uniform(inner, 1.06)
            a = (d + Vector((random.uniform(-.7, .7), random.uniform(-.7, .7), random.uniform(-.7, .1) + up * .3))).normalized()   # points outward and a little down
            b = a.cross(d + Vector((.01, .02, .3))); b = (b if b.length > .05 else Vector((1, 0, 0))).normalized(); nrm = b.cross(a)
            if nrm.dot(d) < 0: nrm = -nrm; b = -b
            s = size * random.uniform(.65, 1.35); w = s * .3 * thin
            q = [p - a * s * .5, p - a * s * .12 + b * w - nrm * s * .06, p + a * s * .55 - nrm * s * .14, p - a * s * .12 - b * w - nrm * s * .06, p - a * s * .05 + nrm * s * .05]
            v = [bm.verts.new(x) for x in q]
            for e in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)):
                fc = bm.faces.new([v[i] for i in e]); fc.normal_update()
                if fc.normal.dot(d) < 0: fc.normal_flip()
    return put(Y._bm("leaves", f), mat)
