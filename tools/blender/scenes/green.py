"""Everything that grows, and the ground it grows from: trees, shrubs, pot plants, roots, boulders, moss, painted ground. Owned by OUTDOOR.

How a crown works: a tree is a handful of uneven clumps with air between them. A clump is a small dark heart (never seen as a shape) under a skin
of leafy sprays: sprays of 3 to 5 folded leaves fanned from a twig, laid like shingles with the tips hanging. The outline is therefore always leaves,
from every side, and one spray costs 6 to 10 triangles where loose leaves cost four each. Colour comes in three soft steps (cool dark below, body,
moonlit top) from the number `tone` per point, and light is caught by the round of the clump and of the whole crown, not by each spray, so the
crown reads as a few large painted forms.
Blender coordinates (z up). Call init(moon=direction TO the light) once after reset()."""
import sys, os, colorsys; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..")); sys.path.insert(0, os.path.dirname(__file__))
from build import *
from yonaka import _bm, lathe
import build
R = random.uniform
G = {}                     # materials
MOON = [Vector((0, 0, 1))]

_basis = {}
def _weights(n, k, m):
    """Clamped B-spline of order k through n control points at m+1 even steps."""
    if (n, k, m) in _basis: return _basis[n, k, m]
    kn = np.array([0.] * k + list(range(1, n - k + 1)) + [n - k + 1.] * k); W = np.zeros((m + 1, n))
    for i in range(m + 1):
        t = (n - k + 1) * i / m; j = min(n - 1, max(k - 1, int(np.searchsorted(kn, t, "right")) - 1)); b = np.zeros(n + k); b[j] = 1
        for d in range(2, k + 1):
            c = b.copy()
            for q in range(j - d + 1, j + 1):
                u = kn[q + d - 1] - kn[q]; v = kn[q + d] - kn[q + 1] if q + d < len(kn) else 0; c[q] = ((t - kn[q]) / u * b[q] if u > 0 else 0) + ((kn[q + d] - t) / v * b[q + 1] if v > 0 else 0)
            b = c
        W[i] = b[:n]
    _basis[n, k, m] = W; return W
def tube(name, points, radius=.02, mat=None, group=None, res=8, resample=6, radii=None):
    """The kit's tube() with the same arguments and form, but made directly: the kit's own asks Blender to look at the whole scene again for every twig."""
    P = np.array([tuple(p) for p in points], float); n = len(P); q = np.array(radii if radii else [1.] * n, float); W = _weights(n, min(4, n), max(1, (n - 1) * resample) if n > 2 else 1); C, w = W @ P, (W @ q) * radius
    side = 4 + 2 * max(1, res // 4); T = np.gradient(C, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1), 1e-9)[:, None]; u = np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < .9 else (1, 0, 0)); a = -np.arange(side) / side * 2 * math.pi; V = []
    for c, t, r in zip(C, T, w): u = u - t * u.dot(t); u /= np.linalg.norm(u); v = np.cross(u, t); V.append(c + (np.outer(np.cos(a), u) + np.outer(np.sin(a), -v)) * r)
    V = np.concatenate(V); m = len(C); F = [(i * side + j, i * side + (j + 1) % side, (i + 1) * side + (j + 1) % side, (i + 1) * side + j) for i in range(m - 1) for j in range(side)]
    nrm = np.cross(V[F[0][1]] - V[F[0][0]], V[F[0][3]] - V[F[0][0]]); F = F if nrm.dot(V[F[0][0]] + V[F[0][2]] - C[0] - C[1]) > 0 else [f[::-1] for f in F]
    flip = nrm.dot(V[F[0][0]] + V[F[0][2]] - C[0] - C[1]) <= 0; e = list(range(side)); F += [tuple(e) if flip else tuple(e[::-1]), tuple((m - 1) * side + i for i in (e[::-1] if flip else e))]
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F); me.polygons.foreach_set("use_smooth", [True] * len(F)); return build.put(bpy.data.objects.new(name, me), mat, group=group)

build.tube = tube        # also for lanterns, ridges and so on in this Blender run

def attrs(ob, **data):
    """Per-point numbers for the materials. Plain FLOAT and vector attributes: they never reach the .glb."""
    for k, v in data.items():
        vec = len(v) and hasattr(v[0], "__len__"); a = ob.data.attributes.new(k, "FLOAT_VECTOR" if vec else "FLOAT", "POINT")
        a.data.foreach_set("vector" if vec else "value", [c for p in v for c in p] if vec else list(v))
    return ob

def _attr(N, name, out="Fac"):
    n = N("ShaderNodeAttribute"); n.attribute_type = "GEOMETRY"; n.attribute_name = name; return n.outputs[out]
def _noise(N, L, vec, scale, detail=3):
    n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = detail; L(vec, n.inputs["Vector"]); return n.outputs["Fac"]
def _math(N, L, op, *a):
    m = N("ShaderNodeMath"); m.operation = op
    for i, v in enumerate(a):
        if isinstance(v, (int, float)): m.inputs[i].default_value = v
        else: L(v, m.inputs[i])
    return m.outputs[0]
def _mix(N, L, f, a, b):
    m = N("ShaderNodeMix"); m.data_type = "RGBA"
    for i, v in ((0, f), (6, a), (7, b)):
        if isinstance(v, (int, float)) and i == 0: m.inputs[0].default_value = v
        elif isinstance(v, tuple): m.inputs[i].default_value = v
        else: L(v, m.inputs[i])
    return m.outputs[2]
def _step(N, L, v, a, b, lo=0., hi=1.):
    r = N("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"
    for i, x in enumerate((v, a, b, lo, hi)):
        if isinstance(x, (int, float)): r.inputs[i].default_value = x
        else: L(x, r.inputs[i])
    return r.outputs[0]

def leafy(name, dark, body, top, cool="2f6a72", gold="8f9458"):
    """Three tones by `tone`, a shift per tree by `hue` (below 0 bluer, above 0 more golden), light by the vector `cn`."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    geo = N("ShaderNodeNewGeometry"); pos = geo.outputs["Position"]
    t = _math(N, L, "ADD", _attr(N, "tone"), _math(N, L, "MULTIPLY", _math(N, L, "SUBTRACT", _noise(N, L, pos, 5.5), .5), .5))
    r = N("ShaderNodeValToRGB"); e = r.color_ramp.elements; r.color_ramp.interpolation = "EASE"
    a, b, c = col(dark), col(body), col(top)
    e[0].position = .2; e[0].color = a; e[1].position = .92; e[1].color = c
    for p, k in ((.36, a), (.46, b), (.64, b), (.78, c)): q = e.new(p); q.color = k
    L(t, r.inputs[0]); colr = r.outputs[0]; h = _attr(N, "hue")
    colr = _mix(N, L, _step(N, L, h, 0., 1., 0., .5), colr, _mix(N, L, .5, colr, col(gold))); colr = _mix(N, L, _step(N, L, h, 0., -1., 0., .6), colr, _mix(N, L, .5, colr, col(cool)))
    colr = _mix(N, L, _attr(N, "mist"), colr, col("5c8790"))      # far off it goes into the air
    d = N("ShaderNodeBsdfDiffuse"); L(colr, d.inputs[0])
    nm = N("ShaderNodeVectorMath"); nm.operation = "NORMALIZE"; ad = N("ShaderNodeVectorMath"); ad.operation = "MULTIPLY_ADD"; L(geo.outputs["Normal"], ad.inputs[0]); ad.inputs[1].default_value = (.16,) * 3; L(_attr(N, "cn", "Vector"), ad.inputs[2]); L(ad.outputs[0], nm.inputs[0]); L(nm.outputs[0], d.inputs["Normal"])
    # a little light of its own, so the shaded side stays a colour and never turns black
    em = N("ShaderNodeEmission"); L(colr, em.inputs[0]); em.inputs[1].default_value = OWN[0]; m["group"] = "cool"; m["strength"] = OWN[0]; su = N("ShaderNodeAddShader"); L(d.outputs[0], su.inputs[0]); L(em.outputs[0], su.inputs[1])
    L(su.outputs[0], N("ShaderNodeOutputMaterial").inputs[0]); return m
OWN = [.17]; MIST = [0.]; LIFT = [0.]      # LIFT: a whole stand of trees lighter or darker, for the dark frame near and the pale wood far

def init(moon=(0, 0, 1), leaf=None):
    MOON[0] = (Vector(moon).normalized() + Vector((0, 0, .7))).normalized()
    t = {"broad": ("1f474a", "336350", "6b9462"), "pine": ("1b4147", "2d6052", "5a8660"), "cedar": ("1b4045", "2f5d4d", "5f8558"), "bush": ("234e4c", "386a4e", "6d9558"), "far": ("2b5a5c", "3f6e5a", "6d9566")}
    t.update(leaf or {})
    for k, v in t.items(): G[k] = leafy("leafy_" + k, *v)
    G["bark"] = painted("oldbark", "6a5142", dark="33333c", light="a08a6c", scale=4, stretch=(1, 1, .16), wear=.35, grime=.6, contrast=1.3)

# ================================================= leaves
class Crown:
    """Collects clumps; build() makes one mesh of it."""
    room = 1.
    def __init__(self, kind="broad", hue=0., glow=None): self.V, self.F, self.T, self.C, self.S, self.kind, self.hue, self.lift = [], [], [], [], [], kind, hue, LIFT[0] if glow is None else glow
    def _add(self, vs, fs, ts, c, soft=False):
        k = len(self.V); self.V += vs; self.F += [tuple(i + k for i in f) for f in fs]; self.T += ts; self.C += [c] * len(vs); self.S += [soft] * len(fs)
    def patch(self, p, n, s, m, tone, c, wide=.5, d=None):
        """One spray: m folded leaves fanned out from a twig, lying on the clump like a shingle, tips outward and hanging."""
        g = Vector((d.x, d.y, -.55)) if d is not None and (d.x or d.y) else Vector((R(-1, 1), R(-1, 1), -.4)); g += Vector((R(-1, 1), R(-1, 1), R(-.8, .8))) * .55; g = g - n * g.dot(n)
        g = (g if g.length > .05 else n.orthogonal()).normalized(); b = n.cross(g); o = p - g * s * .45; vs, ts, fs = [o + n * s * .04], [tone - .1], []; step = R(.58, .74)
        for j in range(m):
            a = (j - (m - 1) / 2) * step + R(-.16, .16); u = g * math.cos(a) + b * math.sin(a); w = n.cross(u); l = s * R(1.15, 1.6) * (1 - .13 * abs(j - (m - 1) / 2)); h = l * wide * R(.42, .56); k = len(vs); dip = R(.0, .12) * l
            vs += [o + u * l * .5 - w * h - n * l * .05 + n * dip * .3, o + u * l - n * l * R(.12, .32) - Vector((0, 0, .1 * l)), o + u * l * .5 + w * h - n * l * .05 + n * dip * .3]; q = R(-.03, .03); ts += [tone + q - .02, tone + q + .05, tone + q - .02]; fs += [(0, k, k + 1), (0, k + 1, k + 2)]
        self._add(vs, fs, ts, c)
    def loose(self, p, d, s, tone, c):
        """A single leaf in the air at the edge, seen from both sides."""
        d = (d + Vector((R(-.8, .8), R(-.8, .8), R(-.9, .3)))).normalized(); w = d.cross(Vector((R(-1, 1), R(-1, 1), 1))).normalized(); n = w.cross(d)
        vs = [p - d * s * .5, p + w * s * .3 + n * s * .1, p + d * s * .6, p - w * s * .3 + n * s * .1]; (None if getattr(self, "tidy", False) else self._add(vs, [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)], [tone] * 4, c))      # a pot seen from close by keeps no leaf in the air; the dice fall as before
    def clump(self, c, r, sq=.74, size=.24, lobes=4, cover=1., loose=4, under=True, slim=.6, tone=0., heart=.6, wide=(1, 1)):
        """One mass of leaves: a soft lumpy heart in the same three tones, small leaves laid on it that break its edge. size = length of a lobe in metres."""
        size *= .74; lobes = min(lobes, 3); cover *= .92
        c = Vector(c); o = Vector((R(-40, 40), R(-40, 40), R(-40, 40))); ax = Vector((r * wide[0], r * wide[1], r * sq))
        def out(d): return 1 + noise.noise(d * 1.5 + o) * .42
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
        vs = []
        for v in bm.verts: d = v.co.normalized(); vs.append(c + Vector([d[i] * ax[i] for i in range(3)]) * heart * out(d) * R(.74, 1.2))
        self._add(vs, [tuple(v.index for v in f.verts) for f in bm.faces], [.44 + tone + .25 * (v - c).normalized().dot(MOON[0]) + .08 * (v - c).normalized().z for v in vs], c, True); bm.free()
        n = max(11 if cover > .9 else 7, int(cover * 9.6 * (r / size) ** 2 * (.45 + .55 * sq) * .3 + 4)); turn = R(0, 6.28)
        for i in range(n):
            z = 1 - 2 * (i + .5) / n
            if z < -.62 and not under: continue
            a = turn + i * 2.39996 + R(-.25, .25); z = max(-1, min(1, z + R(-.06, .06))); q = math.sqrt(1 - z * z); d = Vector((math.cos(a) * q, math.sin(a) * q, z))
            p = c + Vector([d[k] * ax[k] for k in range(3)]) * out(d) * R(.84, 1.04)
            nrm = Vector([d[k] / ax[k] for k in range(3)]).normalized(); nn = (nrm + Vector((R(-1, 1), R(-1, 1), R(-.6, .9))) * .36).normalized()
            t = .53 + .25 * nrm.dot(MOON[0]) + .08 * nrm.z + R(-.05, .06) + tone
            self.patch(p, nn, size * R(.72, 1.3) * (1 if z > -.3 else 1.15), lobes, t, c, slim, d)
        for _ in range(loose):
            a, z = R(0, 6.28), R(-.55, .75); q = math.sqrt(1 - z * z); d = Vector((math.cos(a) * q, math.sin(a) * q, z)); p = c + Vector([d[k] * ax[k] for k in range(3)]) * out(d) * R(1.16, 1.42)
            for _ in range(random.choice((1, 2, 3))): self.loose(p + Vector((R(-1, 1), R(-1, 1), R(-1, 1))) * size * .9, d, size * R(.4, .72), .5 + .3 * d.dot(MOON[0]) + R(-.1, .15) + tone, c)
    def build(self, name="crown", whole=.55):
        lo = [min(v[i] for v in self.V) for i in range(3)]; hi = [max(v[i] for v in self.V) for i in range(3)]; mid = Vector([(a + b) / 2 for a, b in zip(lo, hi)]); mid.z = lo[2] + (hi[2] - lo[2]) * .35
        half = max(.01, max(hi[i] - lo[i] for i in range(3)) / 2); cn, tone = [], []
        for v, c, t in zip(self.V, self.C, self.T):
            a = (v - c); a = a.normalized() if a.length > 1e-5 else Vector((0, 0, 1)); w = (v - mid) / half; n = a * (1 - whole * .6) + w * whole + Vector((0, 0, .12)); cn.append(n.normalized() * .8)
            tone.append(t + .13 * w.dot(MOON[0]) + self.lift)
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in self.V], [], self.F); me.polygons.foreach_set("use_smooth", self.S); ob = bpy.data.objects.new(name, me)
        attrs(ob, tone=tone, cn=[tuple(v) for v in cn], hue=[self.hue] * len(tone), mist=[MIST[0]] * len(tone)); ob["dens"] = self.room; return build.put(ob, G[self.kind])

# ================================================= wood
def loft(name, rings, mat, cap=True):
    """Skin over rings of points with equal counts, first ring at the bottom, anticlockwise from above."""
    V = [p for r in rings for p in r]; m = len(rings[0]); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(rings) - 1) for j in range(m)]
    if cap: V.append(sum((Vector(p) for p in rings[-1]), Vector()) / m); F += [((len(rings) - 1) * m + j, (len(rings) - 1) * m + (j + 1) % m, len(V) - 1) for j in range(m)]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in V], [], F); me.polygons.foreach_set("use_smooth", [True] * len(F))
    return build.put(bpy.data.objects.new(name, me), mat)

def flat(x, y): return None
def bole(base, h, r, lean=(0, 0), roots=6, spread=2.6, seg=16, ground=None, top=.42, mat=None, bend=.12, rise=.9):
    """Trunk that swells into its own roots. The roots are folds of the same skin, run out over the ground and go under. ground(x, y) = height there."""
    x, y, z = base; g = ground or (lambda a, b: z); seg = max(seg, roots * 5) if roots else seg; spread *= .72; ph = R(0, 6.28); arms = [(ph + i * 6.283 / max(1, roots) + R(-.28, .28), R(.65, 1.25)) for i in range(roots)]
    bx, by = R(-bend, bend), R(-bend, bend); rings = []
    def fold(a):      # 0 between the roots, 1 on the back of one
        k, l = 0, 0
        for b, w in arms:
            d = abs((a - b + math.pi) % 6.283 - math.pi); f = math.exp(-(d / (1.55 / max(3, roots))) ** 2)
            if f > k: k, l = f, w
        return k, l
    for t, out in ((0, 1.), (.07, .62), (.17, .34), (.34, .15), (.6, .04)):      # the foot, from the tips of the roots inwards and up
        ring = []
        for j in range(seg):
            a = j / seg * 6.283; f, l = fold(a); f = min(1, f * 1.7) if t < .1 else min(1, f * 1.25)      # blunt toes, not points
            rr = r * (1.12 + out * (.25 + f * spread * l)); px, py = x + math.cos(a) * rr, y + math.sin(a) * rr
            up = r * rise * (t / .6) ** 1.25 * 2.2; lift = f * r * .5 * math.sin(math.pi * min(1, t / .5 + .12)); ring.append((px, py, max(g(px, py), z - 1.2) * (1 - t / .6) + z * (t / .6) + up + lift - (.3 if t == 0 else .05 if t == .07 else 0)))      # the tips go down into the earth, rounded, not out over it
        rings.append(ring)
    z1 = r * rise * 2.2; path = lambda t: Vector((x + lean[0] * t + bx * math.sin(math.pi * t) * h * .3, y + lean[1] * t + by * math.sin(math.pi * t) * h * .3, z + z1 + (h - z1) * t))
    for t in (.2, .45, .72, 1.):
        c = path(t); k = r * (1.1 * (1 - t) + top * t) * R(.94, 1.06); rings.append([(c.x + math.cos(j / seg * 6.283) * k * (1 + .06 * math.sin(j * 2.1 + ph)), c.y + math.sin(j / seg * 6.283) * k * (1 + .06 * math.sin(j * 2.1 + ph)), c.z) for j in range(seg)])
    dense(loft("bole", rings, mat or G["bark"]), 1.3); return path(1.)

def limb(a, b, r, sag=.1, taper=.35):
    a, b = Vector(a), Vector(b); m = a.lerp(b, .5) + Vector((R(-.1, .1), R(-.1, .1), -sag * (b - a).length)); tube("limb", [tuple(a), tuple(m), tuple(b)], r, G["bark"], radii=[1, .7, taper], res=4, resample=2)

# ================================================= whole trees
def broad(base, h, r, crowns, lean=(0, 0), size=.19, lobes=4, cover=1.25, hue=None, roots=6, ground=None, seg=16, loose=3, kind="broad"):
    """Old broad tree. crowns = [(dx, dy, dz, radius)] round the top of the trunk; each becomes one large and some small uneven clumps on their own limbs."""
    crowns = list(crowns); top = bole(base, h, r, lean, roots, ground=ground, seg=seg); T = Crown(kind, R(-.6, .6) if hue is None else hue)
    fork = top - Vector((lean[0] * .2, lean[1] * .2, h * .16))
    for i, (dx, dy, dz, cr) in enumerate(crowns):      # no crown stands off on a bare stick: each touches its nearest neighbour
        o = min((q for j, q in enumerate(crowns) if j != i), key=lambda q: (q[0] - dx) ** 2 + (q[1] - dy) ** 2 + (q[2] - dz) ** 2, default=None)
        if o: v = Vector((dx - o[0], dy - o[1], (dz - o[2]) * 1.25)); k = min(1, .74 * (cr + o[3]) / max(.01, v.length)); crowns[i] = (o[0] + (dx - o[0]) * k, o[1] + (dy - o[1]) * k, o[2] + (dz - o[2]) * k, cr)
    for dx, dy, dz, cr in crowns:
        c = top + Vector((dx, dy, dz)); limb(fork, c, r * .36); T.clump(c, cr * R(.68, .8), R(.64, .82), size * R(.95, 1.15), lobes, cover, loose)
        a0 = R(0, 6.28); n = 3 if cr < 1.0 else 5
        for i in range(n):
            a = a0 + i * 6.28 / n + R(-.45, .45); q = cr * R(.74, 1.0); p = c + Vector((math.cos(a) * q, math.sin(a) * q, cr * R(-.34, .5))); k = cr * R(.3, .56)
            if k > .3 * cr: limb(c - Vector((0, 0, cr * .25)), p, r * .15)
            T.clump(p, k, R(.6, .85), size * R(.8, 1.05), lobes, cover, loose)
    T.build(); return top

def upright(base, h, r, w, hue=None, size=.24, lobes=4, cover=1., ground=None, lean=(0, 0), tiers=5, roots=5, loose=2):
    """Tall tree with a high, narrow, broken crown: small clumps set round the trunk with daylight between them."""
    top = bole(base, h, r, lean, roots, ground=ground, top=.25); T = Crown("broad", R(-.8, .2) if hue is None else hue); b = Vector(base); a = R(0, 6.28)
    for i in range(tiers):
        t = i / (tiers - 1); z = h * (.5 + .56 * t); q = w * (.55 + .6 * math.sin(math.pi * (.22 + .7 * t))) ; a += 2.2 + R(-.4, .4); c = b.lerp(top, min(1, .5 + .56 * t)); c.z = b.z + z
        for k in range(2 if i < tiers - 1 else 1):
            e = a + k * 3.14 + R(-.5, .5); o = (q * .52 if i < tiers - 1 else .05); p = c + Vector((math.cos(e) * o, math.sin(e) * o, R(-.25, .25))); limb(c - Vector((0, 0, .3)), p, r * .2); T.clump(p, q * R(.42, .62), R(.65, .95), size, lobes, cover, loose)
    T.build(); return top

def pine(base, h, r, w, lean=(.6, .2), hue=None, size=.2, pads=6, ground=None, roots=6, loose=1, cover=1.1, seg=16):
    """Old pine by the sea: bent red trunk, flat pads of needles with air between them."""
    x, y, z = base; top = bole(base, h * .62, r, (lean[0] * .55, lean[1] * .55), roots, ground=ground, top=.62, bend=.3, seg=seg); T = Crown("pine", R(-.6, .5) if hue is None else hue)
    pts = [top - Vector((0, 0, .06)), top + Vector((lean[0] * .5, lean[1] * .5, h * .14)), top + Vector((lean[0] * .25, lean[1] * .2, h * .28)), top + Vector((lean[0] * .5, lean[1] * .5, h * .4))]
    tube("bough", [tuple(p) for p in pts], r * .62, G["bark"], radii=[1, .8, .6, .3], res=8, resample=3); a = R(0, 6.28)
    for i in range(pads):
        t = i / max(1, pads - 1); q = w * (1.0 - .52 * t) * R(.8, 1.12); a += 2.4 + R(-.4, .4); s = pts[0].lerp(pts[3], t); p = s + Vector((math.cos(a) * q * .8, math.sin(a) * q * .8, R(-.1, .16) + (.25 if t == 1 else 0))) * (1 if t < 1 else .2) if t < 1 else pts[3] + Vector((0, 0, .1))
        limb(s, p, r * .26, sag=-.06); T.clump(p, q * .62, .3, size, 5, cover, loose, slim=.36, wide=(1.15, .95))
        if t < 1: e = a + R(.6, 1.1) * random.choice((-1, 1)); T.clump(p + Vector((math.cos(e) * q * .5, math.sin(e) * q * .5, R(.05, .2))), q * R(.3, .42), .36, size * .9, 5, cover, loose, slim=.36)
    T.build(); return top

def cedar(base, h, r, w, lean=0., hue=None, size=.26, tiers=9, ground=None, roots=8, start=.34, cover=1., loose=1, seg=24):
    """Tall cedar: furrowed trunk, uneven hanging boughs that never make closed rings."""
    x, y, z = base; top = bole(base, h, r, (lean, 0), roots, ground=ground, top=.16, seg=seg, bend=.05); T = Crown("cedar", R(-.5, .3) if hue is None else hue); a = R(0, 6.28)
    for i in range(tiers):
        t = i / (tiers - 1); zz = z + h * (start + (1.02 - start) * t); q = w * (1 - .86 * t ** 1.1) * R(.82, 1.12); c = Vector((x + lean * (start + (1 - start) * t), y, zz)); n = 4 if t < .5 else 3 if t < .85 else 1
        for k in range(n):
            a += 6.283 / n + R(-.35, .35); o = q * R(.42, .62) if n > 1 else 0; p = c + Vector((math.cos(a) * o, math.sin(a) * o, -q * .16 + R(-.16, .16)))
            if t < .6: limb(c + Vector((0, 0, .15)), p, r * .16, sag=-.05)
            T.clump(p, max(.2, q * R(.4, .54)), .5 if n > 1 else 1.3, size * (1 - .25 * t), 4, cover, loose, slim=.45)
        a += .7
    T.build(); return top

def flare(x, y, z, r, ground, n=4, seg=12):
    """Roots for a plain trunk of radius r at its foot: a skirt of folds that stands up steeply out of the ground, so that snow does not lie on it. It throws its own dice."""
    d = random.Random(round(x * 977) * 7919 + round(y * 977)); ph = d.uniform(0, 6.28); arms = {round(i * seg / n + d.uniform(-.7, .7)) % seg: d.uniform(.6, 1.25) for i in range(n)}; rings = []
    def fold(j): return max((((1., .22, 0.)[min(2, min((j - k) % seg, (k - j) % seg))], w) for k, w in arms.items()), key=lambda q: q[0])       # the back of a root lies on a line of points, so few points are enough
    for out, far, lo, hi in ((.22, 1.45, -.16, -.16), (.12, .75, .03, r * .7), (.04, .24, r * .7, r * 1.5), (-.1, .0, r * 2.7, r * 2.7)):
        ring = []
        for j in range(seg): a = ph + j / seg * 6.283; f, w = fold(j); q = r * (1 + out + far * f * w); px, py = x + math.cos(a) * q, y + math.sin(a) * q; k = min(1, max(0, lo + (hi - lo) * f) / (r * 2.7)); ring.append((px, py, ground(px, py) * (1 - k) + max(z, ground(x, y)) * k + lo + (hi - lo) * f))
        rings.append(ring)
    return dense(loft("flare", rings, G["bark"], False), .8)

def far_tree(base, r, kind=None, hue=None, trunk=True, h=None, size=None, thin=False, fine=False, ground=None, full=False):
    """A tree nobody comes near: 300 to 500 triangles, but still clumps, air and a ragged edge. With ground(x, y) it stands on roots."""
    x, y, z = base; kind = kind or random.choice(("broad", "broad", "tall", "pine")); h = h or r * R(1.0, 1.5); s = size or r * (.37 if thin else .22 if fine else .34); T = Crown("far", R(-1, .7) if hue is None else hue)
    if trunk: tube("trk", [(x, y, z - .3), (x, y, z + h + r * .1), (x, y, z + h + r * (.6 if kind == "broad" else 1.4 if kind == "pine" else 1.75))], r * .1, G["bark"], radii=[1.5, .75, .3], res=4, resample=1)      # up into the last clump: no crown floats
    if trunk and ground: flare(x, y, z, r * .15, ground)
    kw = dict(size=s, lobes=3, cover=.85, loose=0 if thin else 1, under=False, heart=.78, slim=.8)
    if full: kw.update(cover=.95, heart=.97, size=s * 1.12)       # no sky through the crown, also from above
    if kind == "broad":
        a = R(0, 6.28); T.clump((x, y, z + h + r * .75), r * .66, .78, **kw)
        for k in range(3): a += 2.1 + R(-.4, .4); T.clump((x + math.cos(a) * r * .72, y + math.sin(a) * r * .72, z + h + r * R(.15, .75)), r * R(.36, .56), R(.66, .9), **kw)
    elif kind == "tall":
        for k in range(4): T.clump((x + R(-.3, .3) * r, y + R(-.3, .3) * r, z + h + r * (.1 + .62 * k)), r * (.62 - .11 * k) * R(.85, 1.15), .9, **kw)
    else:
        a = R(0, 6.28)
        for k in range(4): a += 2.3; q = (.72 - .16 * k) * r; T.clump((x + math.cos(a) * q * .5, y + math.sin(a) * q * .5, z + h + r * (.1 + .42 * k)), q * R(.9, 1.1), .4, **kw)
    T.room = .6; T.build("fartree")

def shrub(c, r, size=.13, hue=None, flowers=None, clumps=4, cover=1., loose=2, tone=0.):
    """Shrub that sits on the ground c: some low clumps, larger ones to one side, a skirt of leaves that touches the earth."""
    x, y, z = c; T = Crown("bush", R(-.7, .8) if hue is None else hue); a = R(0, 6.28); T.clump((x, y, z + r * .5), r * .72, .78, size, 4, cover, loose, under=False, tone=tone)
    spots = [(x, y, z + r * .5, r * .72)]
    for k in range(clumps - 1): a += 6.28 / (clumps - 1) + R(-.5, .5); q = r * R(.32, .54); e = (x + math.cos(a) * r * .7, y + math.sin(a) * r * .7, z + q * R(.45, .9)); spots.append((*e, q)); T.clump(e, q, R(.7, .95), size * R(.8, 1.1), 4, cover, loose, under=False, tone=tone)
    T.build("shrub")
    if flowers:
        V, F = [], []
        for _ in range(12):
            sx, sy, sz, q = random.choice(spots); b, u = R(0, 6.28), R(.15, .95); d = Vector((math.cos(b) * math.sqrt(1 - u * u), math.sin(b) * math.sqrt(1 - u * u), u)); p = Vector((sx, sy, sz)) + Vector((d.x, d.y, d.z * .85)) * q * 1.12; t = d.cross(Vector((0, .1, 1))).normalized(); w = d.cross(t); n = len(V); s = size * .42
            V.append(p + d * s * .35); V += [p + (t * math.cos(k * .628) + w * math.sin(k * .628)) * s * (1 if k % 2 == 0 else .55) for k in range(10)]; F += [(n, n + 1 + k, n + 1 + (k + 1) % 10) for k in range(10)]
        me = bpy.data.meshes.new("fl"); me.from_pydata([tuple(v) for v in V], [], F); build.put(bpy.data.objects.new("fl", me), flowers)

def cane_leaves(name, at_, h, mats, seed):
    """Leaves of one bamboo cane, 80 triangles: long narrow blades hanging in fans from the upper nodes and the tip. at_(t) -> point on the cane."""
    d = random.Random(seed); V, F = [], []
    for t, n in ((.58, 5), (.76, 7), (.97, 8)):
        c = Vector(at_(t)); a0 = d.uniform(0, 6.28)
        for i in range(n):
            a = a0 + (i / n - .5) * 4.4 + d.uniform(-.3, .3); out = Vector((math.cos(a), math.sin(a), 0)); l = d.uniform(.34, .56); w = Vector((-out.y, out.x, d.uniform(-.5, .5))) * .036; o = c + out * d.uniform(.02, .16) + Vector((0, 0, d.uniform(-.16, .16))); q = o + out * l * .45 + Vector((0, 0, l * .04)); e = o + out * l * .85 - Vector((0, 0, l * d.uniform(.3, .7))); k = len(V)
            V += [o, q - w, e, q + w] * 2; F += [(k, k + 1, k + 2, k + 3), (k + 7, k + 6, k + 5, k + 4)]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update(); return put(bpy.data.objects.new(name, me), mats)
def plant(c, r, kind="round", size=None, hue=None):
    """What grows in a pot, from the soil c upwards; r = radius of the pot. Bent stems with separate tufts, so it never makes a ball."""
    x, y, z = c; T = Crown("bush", R(-.5, .9) if hue is None else hue); T.tidy = True; a = R(0, 6.28); s = size or max(.032, r * .25)
    n = {"round": 5, "tall": 6, "low": 6}[kind]
    for k in range(n):
        a += 2.4 + R(-.4, .4); t = k / (n - 1); u = r * {"round": .75 + 1.35 * t, "tall": .7 + 2.7 * t, "low": .35 + .35 * (k % 2)}[kind]; o = r * {"round": .85 - .55 * t, "tall": .55 - .4 * t, "low": .95}[kind] * R(.8, 1.2)
        p = (x + math.cos(a) * o, y + math.sin(a) * o, z + u); tube("stem", [(x + math.cos(a) * r * .2, y + math.sin(a) * r * .2, z - .02), (x + math.cos(a) * o * .4, y + math.sin(a) * o * .4, z + u * .55), p], r * .055, G["bark"], radii=[1.2, 1, .6], res=4, resample=2)
        T.clump(p, r * R(.42, .62), R(.6, .85), s, 4, .85, 2, heart=.66, tone=-.13)
    T.build("plant")

def vine(spots, size=.12, kind="bush", hue=.2, flat=.32, cover=1., flowers=None, loose=2):
    """Creeper on a wall that faces -y: spots = [(x, z, radius)], y=0 is the wall. Middle-sized masses, thin against the wall."""
    T = Crown(kind, hue)
    for x, z, r in spots: T.clump((x, -r * flat * .55, z), r, R(.8, 1.1), size, 4, cover, loose, wide=(1.05, flat), heart=.6)
    ob = T.build("vine")
    if flowers:
        for _ in range(int(sum(r for _, _, r in spots) * 7)): x, z, r = random.choice(spots); x += R(-.8, .8) * r; z += R(-.8, .8) * r; lathe("glory", [(.012, .03), (.02, .012), (.05, 0), (.0, .008)], flowers, (x, -r * flat * 1.35 - .03, z), (90 + R(-25, 25), 0, R(-25, 25)), seg=10, wobble=0)
    return ob

def fern(c, l, n=9, hue=0., kind="bush"):
    """Arching fronds with saw-toothed sides, seen from above and below."""
    T = Crown(kind, hue); c = Vector(c); a = R(0, 6.28)
    for i in range(n):
        a += 6.283 / n + R(-.25, .25); q = l * R(.7, 1.15); d = Vector((math.cos(a), math.sin(a), 0)); w = Vector((-d.y, d.x, 0)); hi = R(.9, 1.5); vs, ts, fs = [], [], []; m = 7; t0 = R(-.12, .14)
        for k in range(m + 1):
            t = k / m; p = c + d * q * (t * .95) + Vector((0, 0, .03 + q * hi * t * (1 - t * .82))); wd = q * .2 * math.sin(math.pi * min(1, .12 + t * .92)) ** .8
            vs += [p, p + w * wd + d * q * .07 - Vector((0, 0, wd * .3)), p - w * wd + d * q * .07 - Vector((0, 0, wd * .3))]; ts += [.4 + t0, .62 + t0 + .2 * t, .62 + t0 + .2 * t]
        for k in range(m): b = k * 3; e = b + 3; f = [(b, e, b + 1), (b, b + 2, e)]; fs += [x[::-1] for x in f] + f
        T._add(vs, fs, ts, c - Vector((0, 0, l)))
    T.build("fern", 0)

# ================================================= rocks, roots, ground
def mossy(name, base, dark, light, moss="6f9048", soil="4a4a3e"):
    """Stone with moss where it faces up and damp earth round its foot. `foot` per point: 1 at the ground, 0 above."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    geo = N("ShaderNodeNewGeometry"); pos = geo.outputs["Position"]; sz = N("ShaderNodeSeparateXYZ"); L(geo.outputs["Normal"], sz.inputs[0]); n1, n2 = _noise(N, L, pos, 2.6), _noise(N, L, pos, 11, 4)
    c = _mix(N, L, _step(N, L, n1, .36, .5), col(dark), col(base)); c = _mix(N, L, _step(N, L, _math(N, L, "ADD", n1, _math(N, L, "MULTIPLY", sz.outputs[2], .16)), .58, .7), c, col(light))
    ms = _step(N, L, _math(N, L, "ADD", _math(N, L, "MULTIPLY", sz.outputs[2], .55), _math(N, L, "ADD", _math(N, L, "MULTIPLY", n1, .7), _math(N, L, "MULTIPLY", n2, .35))), 1.0, 1.1)
    c = _mix(N, L, ms, c, _mix(N, L, _step(N, L, n2, .42, .6), mix(moss, "2f5a50", .5), col(moss)))
    c = _mix(N, L, _step(N, L, _math(N, L, "ADD", _attr(N, "foot"), _math(N, L, "MULTIPLY", _math(N, L, "SUBTRACT", n2, .5), .9)), .5, .95, 0., .85), c, _mix(N, L, _step(N, L, n1, .4, .6), col(soil), mix(moss, soil, .35)))
    d = N("ShaderNodeBsdfDiffuse"); L(c, d.inputs[0]); L(d.outputs[0], N("ShaderNodeOutputMaterial").inputs[0]); return m

def boulder(c, r, mat, sq=(1, .85, .62), sink=.3, sub=3, ground=None, planes=8):
    """Worn stone: a few broad faces with round edges, its widest part in the earth. c on the ground."""
    g = ground or (lambda a, b: c[2]); o = Vector((R(-40, 40), R(-40, 40), R(-40, 40))); cut = []
    for i in range(planes): a, z = i * 2.4 + R(-.3, .3), R(-.05, .95); q = math.sqrt(1 - z * z); cut.append((Vector((math.cos(a) * q, math.sin(a) * q, z)), R(.68, .9)))
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); rz = R(0, 6.28); foot = []; keep = []
    for v in bm.verts:
        d = v.co.normalized(); q = 1 + noise.noise(d * 1.6 + o) * .22
        for n, w in cut:
            k = d.dot(n) * q - w
            if k > 0: q -= k / max(.35, d.dot(n)) * .82
        p = Vector((d.x * sq[0], d.y * sq[1], d.z * sq[2])) * q * r; p = Vector((p.x * math.cos(rz) - p.y * math.sin(rz), p.x * math.sin(rz) + p.y * math.cos(rz), p.z)); p += Vector(c) + Vector((0, 0, r * sq[2] * (1 - 2 * sink)))
        h = p.z - g(p.x, p.y); foot.append(max(0, 1 - max(0, h) / (r * .34))); v.co = p; v.tag = h < -.09 - .03 * r
    bm.verts.ensure_lookup_table(); layer = bm.verts.layers.float.new("foot")
    for v, f in zip(bm.verts, foot): v[layer] = f
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.tag for v in f.verts)], context="FACES")
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new("boulder"); bm.to_mesh(me); bm.free(); return build.put(bpy.data.objects.new("boulder", me), mat)

def root(pts, radii, mat, ground, seg=9):
    """A root lying half in the earth: bends sideways, thins out, goes under."""
    P = [Vector(p) for p in pts]; n = 5; Q, q = [], []
    for i in range((len(P) - 1) * n + 1):      # Catmull-Rom through the points
        k = min(len(P) - 2, i // n); t = i / n - k; p0, p1, p2, p3 = P[max(0, k - 1)], P[k], P[k + 1], P[min(len(P) - 1, k + 2)]
        Q.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)); q.append(radii[k] + (radii[k + 1] - radii[k]) * t)
    rings, foot = [], []; o = R(0, 50)
    for i, (p, w) in enumerate(zip(Q, q)):
        d = (Q[min(len(Q) - 1, i + 1)] - Q[max(0, i - 1)]).normalized(); side = d.cross(Vector((0, 0, 1))).normalized(); up = side.cross(d); w *= 1 + .22 * noise.noise(Vector((i * .55, o, 0))); ring = []
        for j in range(seg):
            a = -j / seg * 6.283; e = 1 + .16 * math.cos(a * 3 + o); v = p + side * math.cos(a) * w * 1.1 * e + up * math.sin(a) * w * .85 * e; ring.append(tuple(v)); foot.append(max(0, min(1, 1.15 - (v.z - ground(v.x, v.y)) / (w * .8 + .012))))
        rings.append(ring)
    ob = loft("rootlet", rings, mat, cap=False); return attrs(ob, foot=foot)

def stump(c, r, h, mat, cutmat, ringmat, ground, roots=7):
    """Old stump: a trunk that swells into folds, a root out of every fold, some of them forked, all of them half in the earth."""
    x, y, z = c; seg = 48; o = Vector((R(-9, 9), R(-9, 9), 0)); arms = [(i * 6.283 / roots + R(-.25, .25), R(.7, 1.3)) for i in range(roots)]; rings, foot = [], []
    for s in (0, .12, .3, .5, .7, .86, 1.):          # 0 the foot, 1 the rim
        ring = []
        for j in range(seg):
            a = j / seg * 6.283; k = max(math.exp(-(((a - b + math.pi) % 6.283 - math.pi) / .3) ** 2) * w for b, w in arms); n = noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, s)) + o)
            rr = r * (1 + .05 * n + .16 * (1 - s) ** 1.6 + k * .34 * (1 - s) ** 1.8 + k * .05 - .035 * (s == 1)); px, py = x + math.cos(a) * rr, y + math.sin(a) * rr; g = ground(px, py)
            pz = (g - .08) * (1 - s) + (z + h + .012 * n) * s if s else g - .08; ring.append((px, py, pz)); foot.append(max(0, 1.2 - (pz - g) / (h * .34)))
        rings.append(ring)
    attrs(loft("stump", rings, mat, cap=False), foot=foot); top = rings[-1]; lo = z + h
    lid = lambda k, dz: [(x + (p[0] - x) * k, y + (p[1] - y) * k, p[2] + dz) for p in top]
    loft("bark rim", [lid(1, 0), lid(.95, .012), lid(.9, -.004)], mat, cap=False); loft("cut", [lid(.9, -.004), lid(.55, .006), lid(.2, .004)], cutmat)
    for q in (.2, .37, .56, .74): tube("ring", [(x + (top[j % seg][0] - x) * q, y + (top[j % seg][1] - y) * q, top[j % seg][2] + .0045) for j in range(0, seg + 1, 4)], .0045, ringmat, res=4, resample=2)
    a = R(0, 6); tube("crack", [(x + math.cos(a) * r * q, y + math.sin(a + (q - .4) * .5) * r * q, lo + .006) for q in (.12, .45, .9)], .006, ringmat, res=4, radii=[.3, 1, 1.6])
    for b, w in arms:
        l = r * w * R(1.5, 2.3); tw = random.choice((-1, 1)) * R(.25, .6); at_ = lambda q, t, lift: (lambda px, py: (px, py, ground(px, py) + lift))(x + math.cos(b + tw * t) * q, y + math.sin(b + tw * t) * q)
        pts = [(x + math.cos(b) * r * .8, y + math.sin(b) * r * .8, z + h * .34), at_(r * 1.2, .05, .02 * w), at_(r * 1.15 + l * .4, .3, -.018), at_(r * 1.15 + l * .7, .75, R(-.02, .008)), at_(r * 1.15 + l, 1., -.07)]
        root(pts, [r * .25 * w, r * .21 * w, r * .15 * w, r * .1 * w, r * .03], mat, ground)
        if w > .95 and math.sin(b) < .2: e = b + tw * .3; p = Vector(pts[2]); f = -1 if tw > 0 else 1; q = [p, *(Vector((p.x + math.cos(e + f * .5) * d, p.y + math.sin(e + f * .5) * d, ground(p.x + math.cos(e + f * .5) * d, p.y + math.sin(e + f * .5) * d) + u)) for d, u in ((l * .3, .004), (l * .55, -.05)))]; root(q, [r * .1 * w, r * .08, r * .03], mat, ground, 7)
    return arms

def dense(ob, k):
    """How much room this object gets on the baked picture, 1 = like everything else. Far things take less, things under the nose more."""
    ob["dens"] = k; return ob
def carve(ob, near):
    """Cuts a height field in two by near(x, y) of the middle of a face, so that the two halves can have their own dense()."""
    me = ob.data.copy(); two = bpy.data.objects.new(ob.name, me); bpy.context.scene.collection.objects.link(two); two.matrix_world = ob.matrix_world; two["bake"] = ob["bake"]
    for o, want in ((ob, True), (two, False)): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if bool(near(*f.calc_center_median()[:2])) != want], context="FACES"); bm.to_mesh(o.data); bm.free()
    return ob, two
def _room(ob):
    """After the layout: give every island its size by `dens` and pack again."""
    a = ob.data.attributes.get("dens")
    if a is None: return
    n = len(ob.data.polygons); d = np.zeros(n, np.float32); a.data.foreach_get("value", d); d[d == 0] = 1; tot = np.zeros(n, np.int32); ob.data.polygons.foreach_get("loop_total", tot); lay = ob.data.uv_layers["bake"]; uv = np.empty(len(ob.data.loops) * 2, np.float32); lay.data.foreach_get("uv", uv); uv = uv.reshape(-1, 2) * np.repeat(d, tot)[:, None] ; lay.data.foreach_set("uv", uv.ravel()); ob.data.update()
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=False, scale=True, margin_method="FRACTION", margin=ROOM[0], shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")
ROOM = [.0009]
def rooms():
    """Call once before bake(): writes the dense() of every object on its faces and hangs the packing into the kit."""
    for o in bpy.data.objects:
        if o.type == "MESH" and o.get("bake"): a = o.data.attributes.get("dens") or o.data.attributes.new("dens", "FLOAT", "FACE"); a.data.foreach_set("value", [float(o.get("dens", 1.))] * len(o.data.polygons))
    Y.HOOKS["uv"] = _room

def mute(h, s=.78, v=.93):
    """A quieter version of a colour: the ground carries the picture, it does not sing."""
    c = colorsys.rgb_to_hsv(*(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))); return "".join("%02x" % round(q * 255) for q in colorsys.hsv_to_rgb(c[0], c[1] * s, c[2] * v))

def painted_ground(name, tones, path="8c7658", earth="5a4c3e", moss="6a8a42", dry="98884c", cliff="59625f", place=None, other=None):
    """Ground in groups. tones = (dark, body, light) grass. Points carry wpath, wearth, wmoss, wdry, wcliff from 0 to 1; the brush decides the ragged edge.
    place = (x, y, turn): where this scene stands in another one, so that the pattern runs on from there. other = a second set of colours, by `wother`.
    `wdim` darkens, `wmist` lets it go into the air."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new
    geo = N("ShaderNodeNewGeometry"); pos = geo.outputs["Position"]; mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, .4); L(pos, mp.inputs["Vector"])
    if place: mp.inputs["Location"].default_value = (*place[:2], 0); mp.inputs["Rotation"].default_value = (0, 0, math.radians(place[2]))
    pos = mp.outputs[0]
    big, mid, fine = _noise(N, L, pos, .42, 2), _noise(N, L, pos, 1.7, 4), _noise(N, L, pos, 7.5, 4)
    f = _math(N, L, "ADD", _math(N, L, "MULTIPLY", big, .75), _math(N, L, "MULTIPLY", mid, .45))
    j = _math(N, L, "ADD", _math(N, L, "MULTIPLY", _math(N, L, "SUBTRACT", mid, .5), 1.5), _math(N, L, "MULTIPLY", _math(N, L, "SUBTRACT", fine, .5), .8))
    def coat(tones, path, earth, moss, dry, cliff):
        tones, moss, dry = [mute(t) for t in tones], mute(moss), mute(dry)
        c = _mix(N, L, _step(N, L, f, .5, .58), col(tones[0]), col(tones[1])); c = _mix(N, L, _step(N, L, f, .66, .73), c, col(tones[2])); c = _mix(N, L, _step(N, L, fine, .5, .68, 0., .35), c, mix(tones[2], tones[1], .3))
        for a, k in (("wdry", dry), ("wmoss", moss), ("wearth", earth), ("wpath", path), ("wcliff", cliff)):
            w = _step(N, L, _math(N, L, "ADD", _attr(N, a), j), .42, .6); hc = col(k); shade = _mix(N, L, _step(N, L, fine, .4, .6), mix(k, "2d4a4a", .32), hc); c = _mix(N, L, w, c, _mix(N, L, _step(N, L, mid, .56, .68, 0., .6), shade, mix(k, "peach" if a != "wmoss" else "gold", .22)))
        return c
    c = coat(tones, path, earth, moss, dry, cliff)
    if other: c = _mix(N, L, _attr(N, "wother"), c, coat(**other)); c = _mix(N, L, _attr(N, "wdim"), c, (.0, .012, .02, 1)); c = _mix(N, L, _attr(N, "wmist"), c, col("40687a"))
    d = N("ShaderNodeBsdfDiffuse"); L(c, d.inputs[0]); L(d.outputs[0], N("ShaderNodeOutputMaterial").inputs[0]); return m

def terrain(ob, mat, weights):
    """Gives a height field from grid() the painted ground. weights(x, y, z) -> dict of the five numbers."""
    ob.data.materials.clear(); ob.data.materials.append(mat); names = ("wpath", "wearth", "wmoss", "wdry", "wcliff", "wother", "wdim", "wmist"); w = [weights(*(ob.matrix_world @ v.co)) for v in ob.data.vertices]
    attrs(ob, **{n: [q.get(n, 0.) for q in w] for n in names}); return ob
