"""Everything the player can pick up, use or buy. No baking: each prop is one mesh with painted vertex colour
("Col"), shaded in the game by inkMaterial / inkOutline. Front is -Y, origin bottom centre, metres x 1.15.
game_rooms.py imports the kit at the top of this file."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from yonaka import *
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon
V = Vector; TAU = math.tau; PI = math.pi

# ================================================================ kit
def lo(n, f, least): return max(least, int(round(n * f)))
def lin(c): return np.array(col(c)[:3]) if isinstance(c, str) else np.asarray(c)
def cmix(a, b, t):
    t = max(0, min(1, t)); return lin(a) * (1 - t) + lin(b) * t
def nz(p, f, o=0): return noise.noise(V(p) * f + V((o * 3.1, o * 1.7, o)))
def ss(a, b, x):
    t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def Mx(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    return Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*scale, 1))
from mathutils import Euler

class B:
    """Collects painted parts, then makes one object."""
    def __init__(s): s.V, s.F, s.C, s.K = [], [], [], []; s.stack = [Matrix()]
    def push(s, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)): s.stack.append(s.stack[-1] @ Mx(loc, rot, scale))
    def pop(s): s.stack.pop()
    def add(s, verts, faces, c, kind=0, recalc=True):
        """c: hex / palette name, or fn(local point) -> name or rgb. kind: 0 solid, 1 label (flat), 2 glowing."""
        verts = [V(v) for v in verts]
        if recalc:
            bm = bmesh.new(); bv = [bm.verts.new(v) for v in verts]
            for f in faces:
                try: bm.faces.new([bv[i] for i in f])
                except ValueError: pass
            bmesh.ops.remove_doubles(bm, verts=bv, dist=2e-5)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.verts.index_update(); verts = [v.co.copy() for v in bm.verts]; faces = [[v.index for v in f.verts] for f in bm.faces]; bm.free()
        M = s.stack[-1]; n = len(s.V); flip = M.determinant() < 0
        for v in verts:
            k = c(v) if callable(c) else c
            s.C.append(lin(k) if isinstance(k, str) else np.array(k[:3])); s.V.append(M @ v); s.K.append(kind)
        for f in faces: s.F.append([n + i for i in (f[::-1] if flip else f)])

    # ---------------- solids
    def lathe(s, prof, c, loc=(0, 0, 0), rot=(0, 0, 0), seg=28, sx=1, sy=1, power=2, deform=None, twist=0, exact=False):
        """prof [(r, z) or (r, z, colour)]: a colour on a point applies from that point upward. power>2 gives a squarer section."""
        seg = seg if exact else lo(seg, .72, min(seg, 14))
        pr, cols = [], []
        cur = c
        for p in prof:
            if len(p) > 2 and p[2] is not None and pr:
                pr.append((p[0], p[1])); cols.append(cur); cur = p[2]; pr.append((p[0] * 1.0005, p[1] + .0006)); cols.append(cur)
            else:
                if len(p) > 2 and p[2] is not None: cur = p[2]
                pr.append((p[0], p[1])); cols.append(cur)
        # subdivide long segments so brush blotches have somewhere to sit
        zs = [z for _, z in pr]; rs = [r for r, _ in pr]; step = max(max(zs) - min(zs), 2 * max(rs)) / 9 + 1e-4
        q, qc = [pr[0]], [cols[0]]
        for (a, ca), (b, cb) in zip(zip(pr, cols), list(zip(pr, cols))[1:]):
            L = math.hypot(b[0] - a[0], b[1] - a[1]); k = max(1, int(L / step))
            for i in range(1, k + 1):
                t = i / k; q.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)); qc.append(cb if i == k else ca)
        verts, faces, rows, vc = [], [], [], []
        for (r, z), cc in zip(q, qc):
            if r < 1e-5: rows.append([len(verts)]); verts.append(V((0, 0, z))); vc.append(cc); continue
            row = []
            for i in range(seg):
                a = TAU * i / seg + twist * z; ca, sa = math.cos(a), math.sin(a)
                if power != 2: ca, sa = math.copysign(abs(ca) ** (2 / power), ca), math.copysign(abs(sa) ** (2 / power), sa)
                p = V((r * ca * sx, r * sa * sy, z)); p = deform(p) if deform else p
                row.append(len(verts)); verts.append(p); vc.append(cc)
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for i in range(seg):
                if len(a) == 1 and len(b) == 1: continue
                if len(a) == 1: faces.append([a[0], b[(i + 1) % seg], b[i]])
                elif len(b) == 1: faces.append([a[i], a[(i + 1) % seg], b[0]])
                else: faces.append([a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]])
        ring = math.hypot(pr[0][0] - pr[-1][0], pr[0][1] - pr[-1][1]) < 1e-6 # a profile that comes back to its start is a ring: two lids there would fill the hole and flicker
        for r in () if ring else (rows[0], rows[-1]):
            if len(r) > 1: faces.append(r[:] if r is rows[-1] else r[::-1])
        look = {tuple(np.round(v, 5)): k for v, k in zip(verts, vc)}
        def paint(p):
            k = look.get(tuple(np.round(p, 5)), c); return k(p) if callable(k) else k
        s.push(loc, rot); s.add(verts, faces, paint); s.pop()

    def box(s, size, c, loc=(0, 0, 0), rot=(0, 0, 0), r=None, cell=None, deform=None, seg=2):
        """Rounded box centred on loc."""
        h = V(size) / 2; r = min(size) * .18 if r is None else r; r = min(r, min(size) * .499)
        seg = 1 if r < .0062 or sorted(size)[1] < .03 else seg
        cell = max((cell or 0) * 1.7, max(size) / 6 if cell is None else 0)
        def axis(i):
            a = h[i] - r; out = [-h[i] + r * (1 - math.cos(PI / 2 * k / seg)) * 1 for k in range(seg)]
            n = max(1, int(2 * a / cell)); out += [-a + 2 * a * k / n for k in range(n + 1)]
            out += [-x for x in out[:seg]][::-1]; return sorted(set(round(x, 6) for x in out))
        A = [axis(i) for i in range(3)]; verts, faces, ix = [], [], {}
        def vert(p):
            k = tuple(round(x, 6) for x in p)
            if k not in ix:
                q = V([max(-h[i] + r, min(h[i] - r, p[i])) for i in range(3)]); d = V(p) - q
                w = q + d.normalized() * r if d.length > 1e-9 else V(p)
                ix[k] = len(verts); verts.append(deform(w) if deform else w)
            return ix[k]
        for ax in range(3):
            u, w = [i for i in range(3) if i != ax]
            for side in (-1, 1):
                for i in range(len(A[u]) - 1):
                    for j in range(len(A[w]) - 1):
                        q = []
                        for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                            p = [0, 0, 0]; p[ax] = side * h[ax]; p[u] = A[u][a]; p[w] = A[w][b]; q.append(vert(p))
                        if len(set(q)) > 2: faces.append(list(dict.fromkeys(q)))
        s.push(loc, rot); s.add(verts, faces, c); s.pop()

    def ball(s, radii, c, loc=(0, 0, 0), rot=(0, 0, 0), seg=20, deform=None):
        if isinstance(radii, (int, float)): radii = (radii,) * 3
        seg = lo(seg, .72, min(seg, 8)); n = max(5, seg // 2 + 1); verts, faces, rows = [], [], []
        for j in range(n + 1):
            t = PI * j / n - PI / 2
            if j in (0, n):
                p = V((0, 0, math.sin(t) * radii[2])); rows.append([len(verts)]); verts.append(deform(p) if deform else p); continue
            row = []
            for i in range(seg):
                a = TAU * i / seg; p = V((math.cos(a) * math.cos(t) * radii[0], math.sin(a) * math.cos(t) * radii[1], math.sin(t) * radii[2]))
                row.append(len(verts)); verts.append(deform(p) if deform else p)
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for i in range(seg):
                if len(a) == 1: faces.append([a[0], b[(i + 1) % seg], b[i]])
                elif len(b) == 1: faces.append([a[i], a[(i + 1) % seg], b[0]])
                else: faces.append([a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]])
        s.push(loc, rot); s.add(verts, faces, c); s.pop()

    def tube(s, pts, rad, c, n=8, res=6, closed=False):
        """Catmull-Rom tube. rad: number, or list spread along the path."""
        res = lo(res, .5, 2); n = lo(n, .75, min(n, 5))
        P = [V(p) for p in pts]; m = len(P); path = []
        def get(k): return P[k % m] if closed else P[max(0, min(m - 1, k))]
        for i in range(m if closed else m - 1):
            a, b, cc, d = get(i - 1), get(i), get(i + 1), get(i + 2)
            for k in range(res):
                f = k / res; path.append(.5 * (2 * b + (cc - a) * f + (2 * a - 5 * b + 4 * cc - d) * f * f + (3 * b - a - 3 * cc + d) * f ** 3))
        if not closed: path.append(P[-1])
        R = list(rad) if isinstance(rad, (list, tuple)) else [rad, rad]
        N = len(path); verts, faces = [], []; up = None
        for i, p in enumerate(path):
            t = (path[(i + 1) % N if closed else min(N - 1, i + 1)] - path[(i - 1) % N if closed else max(0, i - 1)]).normalized()
            if up is None: up = t.orthogonal().normalized()
            up = (up - t * up.dot(t)).normalized(); side = t.cross(up)
            r = float(np.interp(i / max(1, N - 1) * (len(R) - 1), range(len(R)), R))
            for k in range(n):
                a = TAU * k / n; verts.append(p + (up * math.cos(a) + side * math.sin(a)) * r)
        for i in range(N if closed else N - 1):
            j = (i + 1) % N
            for k in range(n): faces.append([i * n + k, i * n + (k + 1) % n, j * n + (k + 1) % n, j * n + k])
        if not closed: faces.append(list(range(n))[::-1]); faces.append([(N - 1) * n + k for k in range(n)])
        s.add(verts, faces, c)

    def slab(s, fn, nu, nv, c, th=.006):
        """Thick sheet: fn(u, v) in 0..1 -> point. For cloth, paper, leaves."""
        nu = lo(nu, .62, min(nu, 6)); nv = lo(nv, .62, min(nv, 4))
        g = [[V(fn(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
        def nrm(i, j):
            du = g[j][min(nu, i + 1)] - g[j][max(0, i - 1)]; dv = g[min(nv, j + 1)][i] - g[max(0, j - 1)][i]
            n = du.cross(dv); return n.normalized() if n.length > 1e-12 else V((0, 0, 1))
        verts = [g[j][i] + nrm(i, j) * th / 2 for j in range(nv + 1) for i in range(nu + 1)] + [g[j][i] - nrm(i, j) * th / 2 for j in range(nv + 1) for i in range(nu + 1)]
        W = nu + 1; off = W * (nv + 1); faces = []
        for j in range(nv):
            for i in range(nu):
                a, b, cc, d = j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i
                faces.append([a, b, cc, d]); faces.append([off + d, off + cc, off + b, off + a])
        edge = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
        for k in range(len(edge)):
            (i, j), (x, y) = edge[k], edge[(k + 1) % len(edge)]; a, b = j * W + i, y * W + x; faces.append([b, a, off + a, off + b])
        s.add(verts, faces, c)

    def prism(s, pts2d, depth, c, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.2, rings=2, cell=None):
        """Outline in the XZ plane (front view) pushed to a rounded depth along Y."""
        P = [V((x, z)) for x, z in pts2d]; ctr = sum(P, V((0, 0))) / len(P)
        step = cell * 1.6 if cell else max((p - ctr).length for p in P) / 4
        Q = []
        for a, b in zip(P, P[1:] + P[:1]):
            k = max(1, int((b - a).length / step))
            Q += [a.lerp(b, i / k) for i in range(k)]
        n = len(Q); rows = []; verts, faces = [], []
        prof = [(1 - bevel * (1 - math.sin(PI / 2 * i / rings)), -depth / 2 * math.cos(PI / 2 * i / rings) if i else -depth / 2) for i in range(rings + 1)]
        inner = [.3, .55, .76]; prof = [(.0, -depth / 2)] + [(a, -depth / 2) for a in inner] + prof + [(a, -y) for a, y in prof[::-1]] + [(a, depth / 2) for a in inner[::-1]] + [(.0, depth / 2)]
        for k, y in prof:
            if k == 0: rows.append([len(verts)]); verts.append(V((ctr.x, y, ctr.y))); continue
            row = []
            for p in Q: q = ctr + (p - ctr) * k; row.append(len(verts)); verts.append(V((q.x, y, q.y)))
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                j = (i + 1) % n
                if len(a) == 1: faces.append([a[0], b[i], b[j]])
                elif len(b) == 1: faces.append([a[i], b[0], a[j]])
                else: faces.append([a[i], b[i], b[j], a[j]])
        s.push(loc, rot); s.add(verts, faces, c); s.pop()

    # ---------------- flat painted pictures
    def poly(s, pts, c, on, maxe=.012, kind=1, out=None):
        """2D polygon (u, v) laid on a surface on(u, v) -> point. `out` = a point behind the label."""
        maxe = min(maxe * 2.5, getattr(on, 'maxe', 9))
        P = [V((u, v, 0)) for u, v in pts]; tris = tessellate_polygon([P])
        verts = [(p.x, p.y) for p in P]; mid = {}; faces = []
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in mid: mid[k] = len(verts); verts.append(((verts[a][0] + verts[b][0]) / 2, (verts[a][1] + verts[b][1]) / 2))
            return mid[k]
        def longest(t):
            return max(math.dist(verts[t[i]], verts[t[(i + 1) % 3]]) for i in range(3))
        work = [list(t) for t in tris]
        for _ in range(5):
            if not work or max(map(longest, work)) <= maxe: break
            nxt = []
            for a, b, cc in work:
                ab, bc, ca = m(a, b), m(b, cc), m(cc, a); nxt += [[a, ab, ca], [ab, b, bc], [ca, bc, cc], [ab, bc, ca]]
            work = nxt
        for a, b, cc in work:
            (x0, y0), (x1, y1), (x2, y2) = verts[a], verts[b], verts[cc]
            area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
            if abs(area) > 1e-12: faces.append([a, b, cc] if area > 0 else [a, cc, b])
        s.add([on(u, v) for u, v in verts], faces, c, kind, recalc=False)

    def disc(s, u, v, rx, c, on, ry=None, n=20, **k):
        ry = ry or rx; n = lo(n, .7, min(n, 6)); s.poly([(u + rx * math.cos(TAU * i / n), v + ry * math.sin(TAU * i / n)) for i in range(n)], c, on, **k)
    def rect(s, u, v, w, h, c, on, **k): s.poly([(u - w / 2, v - h / 2), (u + w / 2, v - h / 2), (u + w / 2, v + h / 2), (u - w / 2, v + h / 2)], c, on, **k)
    def stroke(s, pts, w, c, on, taper=False, **k):
        P = [V(p) for p in pts]
        for i, (a, b) in enumerate(zip(P, P[1:])):
            d = (b - a).normalized(); n = V((-d.y, d.x)) * w / 2
            wa = wb = 1
            if taper: wa = 1 - .8 * i / (len(P) - 1); wb = 1 - .8 * (i + 1) / (len(P) - 1)
            a2, b2 = a - d * w * .25, b + d * w * .25
            s.poly([tuple(a2 - n * wa), tuple(b2 - n * wb), tuple(b2 + n * wb), tuple(a2 + n * wa)], c, on, **k)
    def text(s, body, size, c, on, u=0, v=0, font="ZenMaruGothic-Bold.ttf", vertical=False):
        cu = bpy.data.curves.new("t", "FONT"); cu.font = bpy.data.fonts.load(os.path.join(FONTS, font), check_existing=True)
        cu.body = "\n".join(body) if vertical else body; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.resolution_u = 1; cu.space_line = .95
        o = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(o)
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.dissolve_limit(bm, angle_limit=.09, verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update()
        verts = [(q.co.x + u, q.co.y + v) for q in bm.verts]; faces = [[q.index for q in f.verts] for f in bm.faces]; bm.free()
        s.add([on(a, b) for a, b in verts], faces, c, 1, recalc=False)

    # ---------------- finish
    def make(s, name, scale=1.15, origin="bottom", ao=1.0, limit=4900, paper=False):
        P = np.array(s.V, dtype=np.float64); lo, hi = P.min(0), P.max(0)
        size = float(max(hi - lo))
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in P], [], s.F); me.validate(); me.update()
        N = [n.vector.copy() for n in me.vertex_normals]
        # convex edges get worn and light, creases get darker
        nb = np.zeros_like(P); cnt = np.zeros(len(P))
        for e in me.edges:
            a, b = e.vertices; nb[a] += P[b]; cnt[a] += 1; nb[b] += P[a]; cnt[b] += 1
        tris = BVHTree.FromPolygons([V(v) for v in P], [q for q in s.F if (not paper or s.K[q[0]] != 1) and not (getattr(s, "seen_through", False) and s.K[q[0]] == 3)])
        dirs = []
        for i in range(12):
            z = (i + .5) / 12; r = math.sqrt(1 - z * z); a = i * 2.39996; dirs.append(V((r * math.cos(a), r * math.sin(a), z)))
        reach = size * .22; C = np.array(s.C); at = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        shade_tint = lin("indigo"); out = np.ones((len(P), 4), np.float32)
        warm = np.array((1.07, 1.02, .93)); f = 2.6 / max(size, .05)
        for i in range(len(P)):
            c = C[i]; k = s.K[i]; n = N[i]; p = V(P[i])
            # Keep separate finishes through the single-mesh export.
            out[i, 3] = (1, .65, .35, 0)[k]
            if k in (2, 3): out[i, :3] = c; continue
            blot = .13 * nz(p, f * 1.6, 1) + .09 * nz((p.x * 1.0, p.y * 1.0, p.z * .35), f * 5, 2) + .05 * nz(p, f * 11, 3)
            c = c * (1 + blot * (1 if k == 0 else .45))
            hue = nz(p, f * 1.1, 4); c = c * np.array((1 + .07 * hue, 1, 1 - .07 * hue))
            if k == 0 and cnt[i]:
                d = V(nb[i] / cnt[i]) - p; el = max(d.length, 1e-6); conv = -d.dot(n) / (size * .012)
                if conv > .15: t = min(1, conv - .15) * .28; c = c * (1 - t) + np.minimum(1, c * 1.5 + .03) * warm * t
                elif conv < -.15: c = c * (1 - min(.3, (-conv - .15) * .25))
            occ = 0
            if ao and k == 0:
                t1 = n.orthogonal().normalized(); t2 = n.cross(t1); o = p + n * size * .004
                for d in dirs:
                    hit = tris.ray_cast(o, t1 * d.x + t2 * d.y + n * d.z, reach)
                    if hit[0] is not None: occ += 1 - .6 * hit[3] / reach
                occ /= len(dirs)
            under = max(0, -n.z) * .28 + (1 - ss(0, .22, (p.z - lo[2]) / max(1e-4, hi[2] - lo[2]))) * .12
            sh = min(.62, occ * .7 * ao + under)
            c = c * (1 - sh) + c * shade_tint * 1.6 * sh * .6
            if n.z > .75 and k == 0: c = np.minimum(1, c * (1 + .08 * (n.z - .75) * 4 * warm))
            out[i, :3] = np.clip(c, 0, 1)
        at.data.foreach_set("color", out.ravel()); me.color_attributes.active_color = at
        for q in me.polygons: q.use_smooth = True
        cx, cy = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2
        if origin == "bottom": off = (cx, cy, lo[2])
        elif origin == "back": off = (cx, hi[1], lo[2])
        else: off = origin
        me.transform(Matrix.Diagonal((scale, scale, scale, 1)) @ Matrix.Translation(-V(off)))
        o = bpy.data.objects.new(name, me); o["live"] = True; bpy.context.scene.collection.objects.link(o)
        tris = lambda m: sum(len(q.vertices) - 2 for q in m.polygons)
        if limit and tris(me) > limit:
            g = o.vertex_groups.new(name="solid"); g.add([i for i, k in enumerate(s.K) if k != 1], 1.0, "REPLACE")
            d = o.modifiers.new("d", "DECIMATE"); d.vertex_group = "solid"; d.use_collapse_triangulate = True
            ratio = limit / tris(me)
            for _ in range(6):
                d.ratio = ratio; dg = bpy.context.evaluated_depsgraph_get(); new = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
                if tris(new) <= limit: break
                ratio = max(.45, ratio * .86)
            o.modifiers.clear(); o.vertex_groups.clear(); new.color_attributes.active_color = new.color_attributes["Col"]
            for q in new.polygons: q.use_smooth = True
            o.data = new
        return o

# surfaces for pictures
def tangent(p, n, turn=0):
    p, n = V(p), V(n).normalized(); a = n.orthogonal().normalized(); c = n.cross(a); t = Matrix.Rotation(turn, 3, n) @ a; w = n.cross(t)
    return lambda u, v: p + t * u + w * v + n * .0007
def front(y, x=0, z=0): return lambda u, v: V((x + u, y, z + v))
def back(y, x=0, z=0): return lambda u, v: V((x - u, y, z + v))
def top(z, x=0, y=0): return lambda u, v: V((x + u, y + v, z))
def cyl(r, z=0, turn=0, x=0, y=0):
    """u = distance round the cylinder from the front; r may be fn(height) for tapered things."""
    def f(u, v):
        rr = r(z + v) if callable(r) else r; a = u / rr + turn; return V((x + rr * math.sin(a), y - rr * math.cos(a), z + v))
    f.maxe = math.sqrt(.0035 * (.03 if callable(r) else r)); return f

def export_glb(objs, filename):
    for o in list(bpy.data.objects):
        if o not in objs: bpy.data.objects.remove(o)
    for i, o in enumerate(objs): o.data.name = f"m{i}"
    bpy.ops.object.select_all(action="SELECT"); p = os.path.join(OUT, filename)
    bpy.ops.export_scene.gltf(filepath=p, use_selection=True, export_format="GLB", export_extras=True, export_materials="NONE", export_normals=True,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_meshopt_compression_enable=True)
    tris = {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in objs}
    print(f"EXPORT {p} {os.path.getsize(p) / 1e6:.2f} MB tris={sum(tris.values())} objects={len(objs)}", flush=True)
    return tris

# ================================================================ props
PROPS = {}
def prop(fn=None, **opt):
    def reg(f): PROPS[f.__name__] = (f, opt); return f
    return reg(fn) if fn else reg
def variant(name, f, *a, **opt): PROPS[name] = (lambda b: f(b, *a), opt)

# ---------------------------------------------------------------- oden
@prop(limit=12800)
def oden_tray(b):
    def copper(p):
        return cmix("a2542e","f3b35f",.44+.4*nz(p,36)+.18*math.sin(150*p.z))
    def stock(p):
        return cmix("743013","e69a32",.5+.45*nz(p,38)+.18*nz(p,110))
    b.box((.498,.284,.037),"78371e",(0,0,.0185),r=.012,cell=.028)
    for s in (-1,1):
        for size,x,y in [((.498,.016,.024),0,s*.134),((.016,.26,.024),s*.241,0)]:
            b.box(size,copper,(x,y,.04),r=.007,cell=.021)
        b.box((.007,.257,.018),copper,(s*.0785,0,.039),r=.003)
        for y in (-.11,0,.11):
            b.ball((.004,.004,.002),"ffe397",(s*.241,y,.052),seg=10)
    b.box((.47,.007,.018),copper,(0,0,.039),r=.003)
    for j in range(2):
        for i in range(3):
            x,y=(i-1)*.157,(j-.5)*.131
            b.box((.151,.125,.005),stock,(x,y,.039),r=.002,cell=.006)
            for k in range(10):
                a=k*2.4+i+j
                u,v=x+.059*math.cos(a),y+.047*math.sin(a)
                b.disc(u,v,.002+.001*(k%4),"ffcb65",top(.042),n=10)
                if k%2: b.disc(u,v,.001+.001*(k%4),"b57221",top(.0424),n=9)

@prop
def oden_daikon(b):
    R = .036
    b.lathe([(0, 0), (R * .86, .0), (R, .007, "e2b262"), (R * 1.01, .022, "efd08c"), (R * .98, .036), (R * .84, .042, "f7e3ac"), (R * .5, .043), (0, .042)], "c99548", seg=46)
    for a in (45, -45): b.stroke([(-.024, 0), (.024, 0)], .006, "9c6a2c", lambda u, v, a=math.radians(a): V((u * math.cos(a) - v * math.sin(a), u * math.sin(a) + v * math.cos(a), .0448 if a > 0 else .0451)))
    for i in range(11):
        a=.57*i
        b.stroke([(.016*math.cos(a),.016*math.sin(a)),(.029*math.cos(a+.05),.029*math.sin(a+.05))],.0016,"ffedc0",top(.0436),taper=True)
    for k in range(14): a = k * TAU / 14; b.stroke([(a * R * 1.01, .008), (a * R * 1.01, .033)], .0025, "cd9c50", cyl(R * 1.022))
@prop
def oden_egg(b):
    b.ball((.029, .029, .038), lambda p: cmix("d99c52", "a5672b", ss(-.2, .7, nz(p, 45) + -p.z * 12)), (0, 0, .037), seg=44, deform=lambda p: V((p.x * (1 - p.z * 2.2), p.y * (1 - p.z * 2.2), p.z)))
    b.disc(.008, .05, .007, "f8dfae", lambda u, v: V((u, -math.sqrt(max(1e-6, .026 ** 2 - u * u - ((v - .037) * .76) ** 2)) - .0008, v)), ry=.011, maxe=.005)
@prop
def oden_konnyaku(b):
    # a thick wedge of grey-brown jelly, scored crosswise so the broth gets in
    pts = [(-.05, 0), (.05, 0), (.046, .012), (.006, .062), (-.004, .063), (-.047, .012)]
    edge = lambda p: min(p.z, (.066 - p.z) * .62 - abs(p.x) * .74 + .012)
    b.push(rot=(0, 0, -24))
    b.prism(pts, .034, lambda p: cmix(cmix("8d8174", "a89b88", ss(-.3, .5, nz(p, 38))), "c4b7a0", .55 * (1 - ss(.0, .009, edge(p)))), bevel=.13, cell=.006, rings=3)
    for side, y in ((-1, -.01735), (1, .01735)):
        for d in (-1, 1):
            for k in range(-6, 6):
                x0 = k * .0135 * d; seg = [(x0 + d * t, .006 + t * .92) for t in np.linspace(0, .06, 13)]
                seg = [q for q in seg if .004 < q[1] < .057 and abs(q[0]) < (.062 - q[1]) * .74]
                if len(seg) > 2: b.stroke([seg[0], seg[len(seg) // 2], seg[-1]], .0017, "6b5f55", front(y), maxe=.02, kind=0)
        for k in range(30):
            u, v = ((k * .618) % 1 - .5) * .08, .005 + .05 * ((k * .414) % 1)
            if abs(u) < (.06 - v) * .74: b.disc(u, v, .0009 + .0008 * (k % 4 == 0), "4d443f", front(y + side * .0004), maxe=.02, n=6)
    b.pop()
@prop
def oden_chikuwa(b):
    def c(p):
        k = nz(p, 48, 2) + .35 * nz(p, 150)
        return cmix("f4d8a0", "964a18", ss(-.04, .28, k) * (1 - ss(.026, .036, abs(p.z))))
    R, r, L = .027, .014, .1
    b.push((0, 0, R), (0, 90, -48))
    prof = [(r, -L / 2), (R * .9, -L / 2), (R, -L / 2 + .006)] + [(R * (1 + .045 * math.sin(i * 2.3)), -L / 2 + .006 + i * (L - .012) / 14) for i in range(1, 14)] + [(R, L / 2 - .006), (R * .9, L / 2), (r, L / 2), (r * .98, L * .2, "6b3f22"), (r * .98, -L * .2), (r, -L / 2)]
    b.lathe(prof, c, seg=48, exact=True)
    for j in range(16):
        a = j * TAU / 16
        b.stroke([(-.006,-.025),(.002,-.009),(.006,.014),(.003,.026)],.002,"bd6931",cyl(.0284,turn=a),taper=True)
    b.pop()
@prop
def oden_mochi(b):
    def pinch(p):
        w = 1 + .07 * math.sin(math.atan2(p.y, p.x) * 9) * ss(.035, .065, p.z)
        return V((p.x * w, p.y * w, p.z))
    b.lathe([(0, 0), (.03, .003), (.04, .018), (.038, .035), (.024, .05), (.011, .057), (.018, .068), (.027, .078), (.02, .074), (0, .066)], lambda p: cmix("d99a3e", "f0c46a", ss(-.2, .4, nz(p, 70))), seg=60, exact=True, deform=pinch)
    b.tube([(.014 * math.cos(a), .014 * math.sin(a), .057) for a in (i * TAU / 8 for i in range(8))], .0038, "e9d9a8", closed=True)
    for s in (-1, 1): b.tube([(0, -.013, .057), (s * .012, -.022, .05), (s * .019, -.03, .032)], [.0036, .0028], "e9d9a8")
@prop
def oden_kombu(b):
    g = lambda p: cmix("24402a", "5e8040", ss(-.2, .5, nz(p, 60)))
    for s in (-1, 1):     # two flat tails either side of a fat knot
        b.slab(lambda u, v, s=s: V((s * (.008 + u * .062), (v - .5) * (.022 + .014 * u) + .006 * math.sin(u * 5) * s, .02 + .008 * math.sin(u * 4) - .012 * u + (v - .5) * .014 * s)), 14, 6, g, .007)
    def loop(turn, tilt, loc):
        b.push(loc, (tilt, 0, turn))
        ring = [(math.cos(a) * .019, 0, math.sin(a) * .017) for a in (i * TAU / 14 for i in range(14))]
        b.tube(ring, .0095, g, n=10, closed=True)
        b.pop()
    loop(24, 0, (0, 0, .027)); loop(-52, 62, (0, 0, .029))
def bowl(b, full):
    red, blk = "a8342a", "2e2226"
    b.lathe([(0, .004), (.032, .004), (.034, 0, "7c241f"), (.039, 0), (.037, .011, red), (.056, .018), (.072, .036), (.078, .058), (.079, .064, "d9a441"), (.076, .066), (.072, .064, blk), (.066, .045), (.05, .027), (0, .022)], red, seg=56, exact=True)
    for k in range(8):
        on = cyl(lambda z:.073+(z-.036)*.27,turn=k*PI/4)
        for i in range(5):
            a = i*TAU/5
            b.disc(.006*math.cos(a),.045+.006*math.sin(a),.004,"f1c97a",on,n=8)
        b.disc(0,.045,.002,"bb652f",on,n=8)
    if not full: return
    # Broth: one level sheet 6 mm under the rim. The depth is painted: clear gold in the middle, brown where it lies against
    # the dark wall, a thin pale line where it touches, one soft crescent of lamp light at the far side.
    Z, R = .0605, .0712
    foods = [] if full == "broth" else [(-.027, .016, .031, .031, 0), (.03, .02, .031, .024, 20), (.008, -.028, .035, .0175, 25)]
    def near(x, y):
        """Distance in metres to the edge of the nearest food in the full bowl."""
        best = 1
        for fx, fy, a, c, t in foods:
            t = math.radians(t); u, w = (x - fx) * math.cos(t) + (y - fy) * math.sin(t), (y - fy) * math.cos(t) - (x - fx) * math.sin(t)
            best = min(best, (math.hypot(u / a, w / c) - 1) * min(a, c))
        return best
    def broth(p):
        r = math.hypot(p.x, p.y); k = cmix("dc9c3c", "84531a", ss(.016, .064, r + .007 * nz(p, 26)))
        k = cmix(k, "a8702a", .5 * ss(-.05, .45, nz((p.x, p.y * 1.7, 0), 34, 5)))
        a = math.atan2(p.y, p.x) - math.radians(122); a = math.atan2(math.sin(a), math.cos(a))
        shine = math.exp(-((r - .053) / .0056) ** 2) * math.exp(-(a / .5) ** 4)
        k = cmix(k, "fbe3ac", .86 * shine)
        k = cmix(k, "e9b866", .9 * ss(R - .0042, R - .0016, r))
        if foods: k = cmix(k, "e9b866", .85 * (1 - ss(.0012, .0036, near(p.x, p.y))))
        return k
    seg, rad = 72, [0, .009, .018, .027, .035, .042, .047, .051, .0545, .058, .062, .066, .0685, .07, R]
    verts, faces = [(0, 0, Z)], []
    for r in rad[1:]: verts += [(r * math.cos(TAU * i / seg), r * math.sin(TAU * i / seg), Z) for i in range(seg)]
    for i in range(seg):
        j = (i + 1) % seg; faces.append([0, 1 + i, 1 + j])
        for k in range(len(rad) - 2): a, c = 1 + k * seg, 1 + (k + 1) * seg; faces.append([a + i, c + i, c + j, a + j])
    b.add(verts, faces, broth, 1, recalc=False)
    # spring onion, lying on it in two loose drifts; two rounds of fat
    for a, r, q in ((205, .056, 1), (218, .0605, .8), (229, .053, .9), (243, .061, .7), (12, .058, 1), (27, .0615, .75), (40, .055, .85), (318, .061, .8), (158, .061, .7)):
        a = math.radians(a); x, y = r * math.cos(a), r * math.sin(a)
        if near(x, y) < .004: continue
        b.lathe([(.0022 * q, .0002), (.0048 * q, .0002), (.0052 * q, .0009, "5f8f3a"), (.0046 * q, .0016, "a9c95e"), (.0026 * q, .0015, "e4e8a8"), (.0022 * q, .0002)], "5f8f3a", (x, y, Z), (3 * math.sin(a * 5), 3 * math.cos(a * 3), 0), seg=14, sx=1, sy=.86, exact=True)
    for x, y, r in ((.045, -.034, .0045), (.052, -.027, .0026), (-.052, .022, .003), (-.02, -.058, .0036)):
        if near(x, y) < .005: continue
        b.stroke([(x + r * math.cos(k * TAU / 12), y + r * math.sin(k * TAU / 12)) for k in range(13)], .0009, "e9b866", top(Z + .0004))
    if full == "broth": return
    b.lathe([(0, 0), (.028, .001), (.03, .027, "f4dc9c"), (.026, .031), (0, .031)], "e2b262", (-.027, .016, .045), (4, -5, 0), seg=30)
    for a in (45, -45): b.stroke([(-.016, 0), (.016, 0)], .005, "9c6a2c", lambda u, v, a=math.radians(a): V((-.027 + u * math.cos(a) - v * math.sin(a), .016 + u * math.sin(a) + v * math.cos(a), .0768 + (a > 0) * .0004 + u * math.cos(a) * .087)))
    b.ball((.0235, .0235, .03), "c4813a", (.03, .02, .0625), (0, 72, 20), seg=26)
    b.push((.008, -.028, .0625), (0, 84, 25)); b.lathe([(.007, -.034), (.0165, -.034), (.0175, 0), (.0165, .034), (.007, .034), (.007, -.034)], lambda p: cmix("efcd8a", "a8581f", ss(.0, .3, nz(p, 90))), seg=24); b.pop()
variant("bowl_empty", bowl, False)
variant("bowl_oden", bowl, True, limit=9000)
variant("bowl_broth", bowl, "broth", limit=7000)

@prop
def ladle(b):
    wood = lambda p: cmix("9a6436", "c99158", ss(-.3, .4, nz((p.x * 1, p.y * .2, p.z), 90)))
    b.lathe([(0, 0), (.028, .004), (.044, .018), (.049, .038, "d8a86c"), (.045, .041), (.04, .037, "b07a44"), (.028, .017), (0, .012)], wood, (-.09, 0, 0), seg=52, exact=True)
    for x,z in ((.108,.086),(.12,.088),(.132,.09)):
        b.tube([(x,0,z),(x+.006,0,z+.001)],.0118,"872d21",n=18)
    b.tube([(-.052, 0, .032), (-.01, 0, .052), (.08, 0, .082), (.165, 0, .094), (.19, 0, .11)], [.0095, .0085, .0085, .012, .01], wood, n=10)
    b.tube([(.166, 0, .095), (.205, 0, .122), (.215, 0, .10), (.19, 0, .09)], .0028, "c8452f")

# ---------------------------------------------------------------- rice and bread
TRI = [(-.052, .012), (-.04, 0), (.04, 0), (.052, .012), (.049, .028), (.014, .088), (0, .095), (-.014, .088), (-.049, .028)]
def rice_colour(p): return cmix("f9f4e8", "d9d0c0", ss(.1, .45, nz(p, 230)))
def onigiri(b, kind):
    b.prism(TRI, .042, rice_colour, bevel=.24, cell=.004, rings=5)
    ctr = sum((V((x, z)) for x, z in TRI), V((0, 0))) / len(TRI)
    def reach(x, z):                                       # 0 in the middle, 1 on the outline
        q = V((x, z)) - ctr; best = 0
        for a, c in zip(TRI, TRI[1:] + TRI[:1]):
            a = V(a) - ctr; e = V(c) - ctr - a; n = V((e.y, -e.x)); h = n.dot(a)
            if abs(h) > 1e-12: best = max(best, n.dot(q) / h)
        return best
    def skin(s_, lift):
        def on(u, v):
            k = max(0, (reach(u, v) - .76) / .24); w = 1 + .035 * min(1, k)
            return V(((ctr.x + (u - ctr.x) * w) * -s_, s_ * (.021 * math.sqrt(max(0, 1 - k * k)) + lift), ctr.y + (v - ctr.y) * w))
        return on
    for s_ in (-1, 1):
        for i in range(330):
            z = .004 + .09 * ((i * .618034) % 1); x = -.05 + .1 * ((i * .7548777) % 1)
            if reach(x, z) > .97 or abs(x) < .028 and z < .049 or abs(x) < (.019 if kind == "plum" else .013) and z > .054 and s_ < 0: continue
            a = i * 2.1; g = lambda k, dx, dz: [(x + dx + k * (.0045 * math.cos(q) * math.cos(a) - .0021 * math.sin(q) * math.sin(a)), z + dz + k * (.0045 * math.cos(q) * math.sin(a) + .0021 * math.sin(q) * math.cos(a))) for q in np.arange(0, TAU - .01, TAU / 8)]
            up = .0009 + .0009 * ((i * .4142) % 1)
            b.poly(g(1.08, .0005, -.0012), "c9b78f", skin(s_, up), maxe=.02); b.poly(g(.96, 0, 0), ("fffdf4", "f8efdc", "fdf6e6")[i % 3], skin(s_, up + .0005), maxe=.02)
    nori = lambda p: cmix("1d2a22", "3b5340", ss(0, .4, nz(p, 120)))
    for y in (-1, 1):
        on = front(y * .0232) if y < 0 else back(.0232)
        b.poly([(-.024, 0.0006), (.024, 0.0006), (.024, .044), (.017,.046),(.008,.044),(-.012,.045),(-.024,.043)], nori, on, maxe=.007)
    b.rect(0, .0012, .048, .0024, nori, lambda u, v: V((u, (v - .0012) * 20, -.0006)))
    lab = {"salmon": ("f08a6a", "さけ"), "plum": ("c8324a", "うめ"), "plain": ("8fb8c8", "しお")}[kind]
    b.rect(0, .024, .036, .03, "f8efd6", front(-0.0244))
    b.rect(0, .0345, .036, .009, lab[0], front(-0.0248))
    b.text(lab[1], .0125, "3a2a2a", front(-0.0254), 0, .019)
    if kind == "salmon":
        for i, (u, v, r) in enumerate(((0, .074, .015), (-.009, .066, .008), (.01, .068, .009))):
            b.disc(u, v, r, "ee7f55", front(-0.0244 - i * .0002), ry=r * .7, maxe=.006, n=11)
        b.stroke([(-.006, .072), (.003, .078)], .0022, "ffd0b0", front(-0.0254)); b.stroke([(.0, .066), (.009, .071)], .0022, "ffd0b0", front(-0.0254))
        b.ball((.013, .012, .009), "ee7f55", (0, -.004, .094), seg=12)
    elif kind == "plum":
        b.ball((.0145, .014, .0135), lambda p: cmix("a81f3c", "d8485a", ss(0, .4, nz(p, 200))), (0, -.021, .070), seg=18)
        b.ball((.003, .003, .002), "f0a0a0", (-.005, -.034, .075), seg=8)
    else:
        for u, v in ((-.008, .07), (.006, .078), (.012, .062), (0, .06), (-.018, .056), (.002, .086), (.022, .05)): b.disc(u, v, .0026, "2b2420", front(-0.0244), ry=.0016, maxe=.01, n=6)
for k in ("salmon", "plum", "plain"): variant("onigiri_" + k, onigiri, k, limit=9500, paper=True)

@prop
def rice_ball(b):
    b.ball((.048, .045, .042), rice_colour, (0, 0, .045), seg=36, deform=lambda p: p * (1 + .045 * nz(p, 75) + .02 * nz(p, 260)) if p.z > -.03 else V((p.x, p.y, max(p.z, -.038))))
    for k in range(20):
        a = k * 2.4; z = .9 - 1.1 * (k + .5) / 20; r = math.sqrt(1 - z * z); d = V((r * math.cos(a), r * math.sin(a), z))
        p = V((d.x * .048, d.y * .045, d.z * .042)); n = V((p.x / .048 ** 2, p.y / .045 ** 2, p.z / .042 ** 2))
        p = p * (1 + .045 * nz(p, 75) + .02 * nz(p, 260) + .012)
        b.disc(0, 0, .0036, "2b2420" if k % 3 else "b07a3c", tangent(p + V((0, 0, .045)), n, k), ry=.0018, n=8)
    b.slab(lambda u, v: V(((u - .5) * .14, (v - .5) * .1 * math.sin(PI * min(.93, max(.07, u))), .003 + .016 * (2 * u - 1) ** 4)), 14, 8, lambda p: "a6c060" if abs(p.y) < .0035 else "5b8a46", .003)

def bento_box(b, hot):
    W, D, H = .19, .125, .042; wood = "3a2b30"; red = "b23c2c"
    b.box((W, D, .012), wood, (0, 0, .006), r=.004)
    for s in (-1, 1):
        b.box((W, .009, H), wood, (0, s * (D / 2 - .0045), H / 2), r=.0035)
        b.box((.009, D - .012, H), wood, (s * (W / 2 - .0045), 0, H / 2), r=.0035)
        b.box((W + .001, .0094, .006), red, (0, s * (D / 2 - .0045), H), r=.0025)
        b.box((.0094, D, .006), red, (s * (W / 2 - .0045), 0, H), r=.0025)
    b.box((.09, .106, .028), rice_colour, (-.045, 0, .025), r=.011, cell=.013, deform=lambda p: p + V((0, 0, .004 * nz(p, 120) if p.z > 0 else 0)))
    b.ball((.014, .014, .01), "b92a40", (-.045, 0, .04), seg=16)
    for k in range(9): b.disc(-.078 + (k * .023) % .07, -.04 + (k * .031) % .08, .0022, "2b2420", top(.0402), maxe=.01, n=6)
    b.box((.004, .11, .03), red, (.004, 0, .027), r=.0015)
    for i in range(3): b.box((.024, .036, .028), lambda p: cmix("f5c02f", "e59a1c", ss(.2, .6, math.sin(p.x * 900 + p.z * 300))), (.02 + i * .024, -.028, .029), (0, -14, 0), r=.008)
    b.box((.062, .034, .022), lambda p: "f7b294" if math.sin((p.x + p.y * .5) * 380) > .86 else "e4694a", (.038, .016, .029), (0, 0, 14), r=.009, cell=.008)
    for k, (x, y) in enumerate(((.072, .036), (.06, .045), (.077, .018), (.02, .045), (.034, .046))):
        b.ball((.012, .012, .011), "4f8a3c" if k < 3 else "e0762c", (x, y, .033), seg=12, deform=lambda p: p * (1 + .2 * nz(p, 300)))
    b.box((.052, D + .006, .004), "f3e3c3", (-.045, 0, .002), r=.001)
    for s in (-1, 1): b.box((.052, .004, H - .002), "f3e3c3", (-.045, s * (D / 2 + .002), H / 2), r=.0015)
    b.rect(-.045, H / 2, .048, .026, "d2452f" if hot else "3f8f94", front(-D / 2 - .0046))
    b.text("あつあつ" if hot else "べんとう", .0115, "fdf6e4", front(-D / 2 - .0052), -.045, H / 2)
    first=len(b.K)
    b.box((W+.003,D+.003,.013),"f9e3bf" if hot else "bfdfed",(0,0,.048),r=.006)
    b.K[first:]=[3]*(len(b.K)-first)
    for k in range(2):
        y=.048-k*.009
        b.tube([(-.088,y,.059),(.087,y,.059)],[.0024,.004],"deab63",n=10)
    b.box((.027,.023,.009),"a5332e",(.05,.044,.059),r=.002)
    for i in range(18):
        x,y=-.081+.068*((i*.618)%1),-.042+.073*((i*.321)%1)
        b.ball((.003,.0015,.0016),"fff9e0",(x,y,.04),(0,0,i*47),seg=6)
        if hot: b.disc(x+.078,y,.0013+.0007*(i%3),"ffedc8",top(.055),n=8)
    b.stroke([(-.084,-.051),(-.011,-.051),(.012,-.048)],.002,"fff5df",top(.0552),taper=True)
variant("bento", bento_box, False, limit=10600)
variant("bento_hot", bento_box, True, limit=10600)

@prop(limit=0)
def pan_melon(b):
    def lines(p): return min(abs(((p.x + p.y) / .036) % 1 - .5), abs(((p.x - p.y) / .036) % 1 - .5))
    def c(p):
        if p.z < .013: return cmix("a8651f", "d08a3a", ss(-.2, .4, nz(p, 60)))
        tile = cmix("e9b94a", "fbe291", ss(.05, .34, lines(p))); tile = cmix("cf8a34", tile, ss(.012, .036, p.z))
        return cmix("b06f22", tile, ss(.03, .085, lines(p)))
    def groove(p):
        if p.z < 0: return V((p.x * (1 + p.z * 4), p.y * (1 + p.z * 4), p.z * .42))
        l = lines(p); return p * (1 - .075 * (1 - ss(.0, .12, l)) + .02 * ss(.1, .45, l))
    b.push((0, 0, .022)); b.ball((.062, .062, .05), lambda p: c(p + V((0, 0, .022))), seg=116, deform=groove)
    for k in range(150):                                   # sugar, lying on the tiles only
        z = .97 - .8 * (k + .5) / 150; a = k * 2.39996; r = math.sqrt(1 - z * z); d = V((r * math.cos(a), r * math.sin(a), z)); p = V((d.x * .062, d.y * .062, d.z * .05))
        if lines(p) < .13: continue
        n = V((d.x / .062, d.y / .062, d.z / .05)); b.disc(0, 0, .0009 + .0005 * (k % 3), "fffaf0", tangent(groove(p), n, k), ry=.0009, n=5)
    b.pop()
@prop(limit=0)
def nikuman(b):
    def pleat(p):
        t = ss(.018, .072, p.z + .031); a = math.atan2(p.y, p.x) + t * 1.5; k = 1 + .16 * t * (abs(math.sin(a * 5.5)) ** .8 - .7)
        q = V((p.x * k, p.y * k, max(p.z, -.026)))
        q.z += .009 * ss(.66, 1, p.z / .042) - .004 * ss(.9, 1, p.z / .042)
        return q
    def c(p):
        t = ss(.035, .08, p.z); a = math.atan2(p.y, p.x) + ss(.018, .072, p.z) * 1.5; crease = (1 - ss(.0, .5, abs(math.sin(a * 5.5)))) * t
        return cmix(cmix("f0dcb4", "fef8ea", ss(.004, .04, p.z + .006 * nz(p, 22))), "cfa06a", crease * .75)
    b.ball((.057, .057, .042), lambda p: c(p + V((0, 0, .031))), (0, 0, .031), seg=112, deform=pleat)
    b.ball((.0075, .0075, .005), "f6e2bc", (0, 0, .077), seg=18)
    b.box((.13, .13, .004), lambda p: cmix("e4d2a8", "f6ecd2", ss(-.2, .3, nz(p, 80))), (0, 0, .002), (0, 0, 8), r=.001, cell=.012, deform=lambda p:p+V((0,0,.012*(p.x/.065)**6*(p.y/.065)**4)))
    b.text("肉", .026, "c8402c", top(.0046), .036, -.047, font="YujiBoku-Regular.ttf")
def cup_r(z0, r0, z1, r1): return lambda z: r0 + (r1 - r0) * (z - z0) / (z1 - z0)
def coffee_cup(b, full):
    R = cup_r(0, .03, .1, .042)
    b.lathe([(0,.003),(.027,.003),(.028,0),(.03,0),(.0305,.003),(.042,.099),
             (.044,.1),(.045,.102),(.044,.104),(.041,.105),(.039,.103),(.039,.099),(.028,.009),(0,.009)], "f3e3c3", seg=48,exact=True)
    b.lathe([(R(.028) + .001, .028), (R(.03) + .0035, .03), (R(.074) + .0035, .074), (R(.076) + .001, .076), (R(.075) + .0004, .075), (R(.029) + .0004, .029), (R(.028) + .001, .028)], "a86a3c", seg=36)   # a ring: with open ends the lathe put a lid across the inside of the cup, and an empty cup looked full
    for k in range(30): b.stroke([(k * TAU * .037 / 30, .033), (k * TAU * .037 / 30, .038)], .002, "8c5430", cyl(lambda z: R(z) + .0042))
    on = cyl(lambda z: R(z) + .0046)
    b.disc(0, .056, .012, "4a2a1c", on, ry=.016, maxe=.006)
    b.stroke([(.004, .042), (-.001, .049), (.001, .056), (-.001, .063), (-.004, .07)], .0034, "f3e3c3", cyl(lambda z: R(z) + .0058), maxe=.005)
    b.text("コーヒー", .012, "4a2a1c", cyl(lambda z: R(z) + .001), 0, .087)
    if full:
        b.lathe([(.039,.092),(.036,.091,"aa5c28"),(.033,.091,"542717"),(0,.091)],"e5ac66",seg=48)
        for i in range(12): b.disc(.034*math.cos(i*.22),.034*math.sin(i*.22),.0015,"f0bf7a",top(.092),n=8)
variant("coffee_cup",coffee_cup,True)
variant("coffee_empty",coffee_cup,False)

def tea_cup(b, full):
    glaze = lambda p: cmix("285e62","7bb8a4",ss(-.38,.46,nz((p.x,p.y,p.z*1.6),40)))
    b.lathe([(0,.006),(.024,.006),(.026,0,"bc9361"),(.03,0),(.031,.008,glaze),(.039,.018),
             (.043,.027),(.044,.045),(.043,.061),(.042,.069,"f5e1b4"),(.042,.078,"427c76"),
             (.042,.082),(.041,.085,"f0d7a4"),(.038,.086),(.036,.083),(.036,.032),(.031,.018),(0,.016)],
             "aa7950",seg=52,exact=True)
    for k in range(6):
        on=cyl(.0449,turn=k*PI/3)
        b.stroke([(-.011,.03),(-.004,.042),(.009,.058)],.0025,"f4ddaa",on,taper=True)
        for x,z,d in ((-.005,.04,1),(.002,.05,-1)):
            b.poly([(x,z),(x+.009*d,z+.001),(x+.016*d,z+.009),(x+.007*d,z+.007)],"fae7bc",on)
    if full:
        b.lathe([(.0365,.075),(.033,.073),(0,.073)],lambda p:cmix("82401d","cd782a",ss(-.2,.35,nz(p,55))),seg=52)
        b.stroke([(-.027,.009),(-.022,.019),(-.011,.026)],.002,"ffcb73",top(.074),taper=True)
variant("tea_cup",tea_cup,True)
variant("tea_empty",tea_cup,False)

def server(b, tea, water=False):
    enamel = "efae31" if tea else "833e25"
    trim = "ba5626" if tea else "407084" if water else "b33927"
    body = [(0,.001),(.047,.001),(.062,.005),(.071,.018),(.076,.045),(.074,.067),
            (.067,.085),(.055,.1),(.045,.105)] if tea else [(0,.002),(.052,.002),(.065,.009),(.071,.023),(.071,.045),(.058,.093),(.055,.105)]
    if tea:
        if water:
            body.extend([(.04,.106,"e8d8a6"),(.038,.1),(.043,.079,"69452d"),(.052,.031),(0,.022)])
        b.lathe(body,enamel,seg=48,exact=True)
        b.tube([(-.058,0,.04),(-.082,0,.052),(-.101,0,.088),(-.12,0,.099)],[.022,.019,.012,.014],enamel,n=26,res=10)
        b.tube([(-.12,0,.099),(-.124,0,.101)],.0145,"ede4c2",n=24)
        b.tube([(-.124,0,.101),(-.125,0,.102)],.011,"4d2e23",n=24)
    else:
        clear_lathe(b,body,"bedce0",seg=48,exact=True)
        b.lathe([(0,.008),(.057,.008),(.067,.023),(.067,.045),(.058,.073),(0,.073)],"74b5cb" if water else "642d18",seg=42)
        b.prism([(-.049,.082),(-.055,.111),(-.09,.111),(-.079,.101)],.036,trim,bevel=.18)
        for i in range(4): b.rect(0,.025+.013*i,.021 if i%2 else .014,.002,"fff6ce",cyl(lambda z:.072-max(0,z-.045)*.25))
    if not (water and tea):
        b.lathe([(.048,.1),(.057,.104),(.057,.109),(.045,.114),(.027,.118),(0,.118)],trim,seg=44)
        b.lathe([(.009,.116),(.014,.122),(.015,.13),(.011,.133),(0,.133)],"382c33",seg=32)
    b.tube([(.047,0,.098),(.084,0,.104),(.107,0,.095),(.107,0,.024),(.089,0,.016),(.064,0,.027)],.009,"342735",n=16,res=8)
    b.tube([(.106,0,.033),(.107,0,.084)],.012,"75422e",n=18)
    b.stroke([(-.035,.037),(-.034,.058),(-.029,.073)],.004,"fff0b2",cyl(lambda z:.077-abs(z-.05)*.23),taper=True)
variant("tea_kettle",server,True,limit=6500)
variant("coffee_pot",server,False,limit=6500)
variant("water_jug",server,False,True,limit=6500)
variant("kettle_open",server,True,True,limit=6500)


def clear_lathe(b, profile, tint, **kw):
    first = len(b.K)
    b.lathe(profile, tint, **kw)
    b.K[first:] = [3] * (len(b.K) - first)

def closure(b, r, z, h, enamel, edge):
    # Crimped skirt below the rolled top, with a separate tamper ring.
    def crimp(p):
        k = 1 + .038 * math.cos(20 * math.atan2(p.y, p.x)) * ss(z + h, z + .002, p.z)
        return V((p.x * k, p.y * k, p.z))
    b.lathe([(r * .87, z - .004), (r, z - .003), (r, z - .001), (r * .86, z),
             (r, z + .0005, enamel), (r, z + h - .002), (r * .93, z + h, edge),
             (r * .78, z + h), (r * .7, z + h - .001, enamel), (0, z + h - .001)],
            edge, seg=60, exact=True, deform=crimp)

def bottle(b, profile, level, liquid, glass):
    b.seen_through = True       # the glass does not shade the drink, and below the level it takes the colour of the drink
    clear_lathe(b, profile, lambda p: liquid if p.z < level else glass, seg=48, exact=True)
    # The meniscus stops short of the glass. Two broken reflections follow the shoulder.
    inside = [(r - .0022, z) for r, z in profile if .006 <= z < level]
    neck = inside[-1][0]
    b.lathe([(0, .006)] + inside + [(neck, level), (neck * .85, level - .0015), (0, level - .0015)],
            lambda p: cmix(liquid, glass, .15 + .22 * nz((p.x, p.y, .25 * p.z), 68) + .21 * ss(.03, 0, p.z)), seg=42, exact=True)
    for a, first, last in ((-.86, .112, .184), (1.14, .012, .038), (2.43, .062, .157)):
        path = [((r + .00045) * math.sin(a), -(r + .00045) * math.cos(a), z) for r, z in profile if first <= z <= last]
        if len(path) >= 2: b.tube(path, [.0005, .0017, .001, .0003], "fff9de", n=5, res=3)

@prop(limit=8500)
def tea_bottle(b):
    # Square-shouldered PET, moulded grip grooves above and below the paper band.
    profile = [(0, .003), (.023, 0), (.03, .002), (.033, .006), (.034, .012)]
    for z in (.016, .027, .038, .132, .143):
        profile.extend([(.034, z), (.032, z + .003), (.034, z + .006)])
    profile += [(.0335, .153), (.032, .158), (.028, .163), (.019, .169), (.014, .174),
                (.014, .181), (.017, .183), (.017, .185), (.014, .186), (.014, .193)]
    bottle(b, profile, .179, "ad5e1e", "ebcc81")
    closure(b, .016, .19, .016, "458349", "dfe39b")
    b.lathe([(.034, .047), (.0348, .048), (.0348, .127), (.034, .128)], "285847", seg=48, exact=True)
    b.rect(0, .087, .035, .073, "fff0bc", cyl(.0354))
    b.text("麦茶", .026, "353122", cyl(.0363), 0, .09, font="YujiBoku-Regular.ttf", vertical=True)
    for s in (-1, 1):
        for j in range(7):
            x = s * (.025 + .002 * math.sin(j) + .0013 * j)
            b.poly([(x, .06+j*.007), (x+s*.008, .067+j*.007), (x+s*.007, .071+j*.007), (x, .065+j*.007)], "efbd56", cyl(.0356))
        b.stroke([(s*.022,.051),(s*.036,.118)], .0017, "fbde7a", cyl(.0359), taper=True)

@prop(limit=8500)
def ramune(b):
    profile = [(0,.004),(.024,0),(.03,.002),(.032,.006),(.033,.012),(.033,.018),(.032,.022),
               (.032,.106),(.031,.112),(.029,.119),(.023,.126),(.016,.131),(.014,.136),(.014,.14),
               (.021,.148),(.026,.154),(.026,.166),(.023,.172),(.017,.178),(.016,.184),(.017,.197)]
    bottle(b, profile, .134, "5bb4c5", "96e0e7")
    b.ball(.012, "3588b4", (0,0,.151), seg=26)
    b.ball(.003, "fbffff", (-.004,-.010,.156), seg=10)
    closure(b,.02,.192,.021,"307cb4","a7e6e9")
    b.lathe([(.032,.033),(.033,.034),(.033,.099),(.032,.10)], "fffae5",seg=48,exact=True)
    for z in (.041,.091):
        b.rect(0,z,.184,.009,"236396",cyl(.0336))
    b.text("ラムネ", .021, "b52c25", cyl(.0345), 0, .066, font="RocknRollOne-Regular.ttf")
    for k in range(15):
        b.disc(.04 + .007 * (k%4), .048 + (k* .013) % .038, .0016+.001*(k%3), "61c4ce", cyl(.0337), n=9)

@prop(limit=7200)
def milk_bottle(b):
    bottle(b, [(0,.004),(.027,0),(.032,.002),(.035,.006),(.036,.012),(.036,.02),(.036,.091),
               (.035,.103),(.033,.112),(.029,.12),(.024,.126),(.021,.132),(.02,.139),
               (.021,.144),(.025,.146),(.026,.149),(.026,.154),(.024,.157)], .143, "fff9df", "c4e0dc")
    closure(b,.026,.153,.008,"c53938","f9e3bc")
    b.lathe([(.036,.027),(.0366,.028),(.0366,.094),(.036,.095)], "315e92",seg=48,exact=True)
    b.text("牛乳", .028, "fff8e0", cyl(.0375), 0, .065, font="YujiBoku-Regular.ttf")
    for z in (.033,.087):
        b.rect(0,z,.178,.0024,"fce7ac",cyl(.0372))
    b.disc(0,.044,.008,"fff4d8",cyl(.0373),ry=.005)
    for u in (-.006,.006): b.disc(u,.048,.0028,"fff4d8",cyl(.0376),ry=.002)

def peach_label(b, r, z):
    def layer(i):
        on=cyl(r + i * .00033, z)
        on.maxe=.0065
        return on
    first=len(b.K)
    b.lathe([(r-.001,z-.047),(r,z-.046),(r,z+.047),(r-.001,z+.048)],"db6a68",seg=52,exact=True)
    b.K[first:]=[1]*(len(b.K)-first)
    for h in (-.042,.043):
        for i in range(-10,11): b.rect(i*.008,h,.0081,.0026,"b52f44",layer(2))
    b.disc(0,.009,.034,"ffe4af",layer(1),ry=.031,n=32)
    b.disc(0,.015,.022,"352338",layer(2),ry=.021,n=30)
    b.poly([(-.021,.016),(-.022,-.006),(.021,-.006),(.021,.016)],"352338",layer(3))
    b.disc(0,.011,.014,"ffdfbc",layer(4),ry=.016,n=24)
    b.poly([(-.016,.013),(-.015,.026),(.001,.033),(.016,.026),(.015,.012),(.005,.023),(-.004,.017)],"352338",layer(5))
    for s in (-1,1):
        b.stroke([(s*.003,.011),(s*.006,.0125),(s*.009,.011)],.0016,"3b2124",layer(6))
        b.disc(s*.009,.006,.003,"ed9375",layer(6),ry=.0018,n=9)
    b.stroke([(-.003,.003),(0,.0018),(.004,.0035)],.0017,"b43136",layer(6))
    b.poly([(-.023,-.017),(-.017,-.008),(-.007,-.003),(0,-.009),(.007,-.003),(.017,-.008),(.023,-.017)],"b7293c",layer(5))
    b.stroke([(-.008,-.004),(0,-.012),(.008,-.004)],.002,"ffe5ad",layer(6))
    for x in (-.019,-.014): b.disc(x,.024,.0047,"fc8175",layer(6),ry=.0055,n=12)
    b.poly([(-.017,.028),(-.021,.034),(-.026,.033)],"397052",layer(7))
    b.text("桃水", .019, "fff4d8", layer(4), 0, -.031, font="YujiBoku-Regular.ttf")
    b.text("1978", .014, "90203b", layer(3), .071, -.003)

@prop(limit=0)
def peach_drink(b):
    bottle(b, [(0,.004),(.023,0),(.03,.001),(.034,.004),(.036,.008),(.036,.012),(.035,.018),
               (.035,.123),(.0345,.13),(.033,.136),(.03,.142),(.025,.148),(.02,.154),(.016,.161),
               (.014,.168),(.013,.18),(.013,.201),(.016,.204),(.016,.208),(.014,.21),(.015,.215)],
           .179,"ee806e","bce0ce")
    closure(b,.017,.211,.012,"b83245","eab34c")
    peach_label(b,.0359,.073)
    b.text("1978",.015,"772531",lambda u,v:V((u,-v,-.0002)))

@prop(limit=0)
def peach_can(b):
    b.lathe([(0,.005),(.023,.004),(.025,0),(.027,0),(.028,.004),(.032,.009),(.033,.014,"e77076"),
             (.033,.106),(.032,.111,"b8c2c7"),(.028,.117),(.028,.12),(.029,.121),(.029,.123),
             (.027,.124),(.025,.121),(.022,.12),(0,.12)], "c7c8c0",seg=48,exact=True)
    peach_label(b,.0337,.061)
    b.disc(0,.011,.009,"59575b",top(.1206),ry=.007)
    b.tube([(.006*math.cos(a),-.006+.009*math.sin(a),.122) for a in np.arange(0,TAU,.45)],.0019,"eef0e5",closed=True)
    b.ball((.003,.003,.0015),"969998",(0,.003,.122),seg=12)

@prop(limit=6400)
def cucumber(b):
    def bend(x): return V((x, 1.65*x*x + .002*math.sin(x*30), .019))
    def skin(p):
        q = p-bend(p.x)
        a = math.atan2(q.y,q.z) + 2.4*p.x
        return cmix("175637","9eb84c",.13+.23*math.sin(9*a)+.17*nz(p,110)+.46*ss(.042,.111,p.x))
    b.tube([bend(x) for x in np.linspace(-.11,.11,27)],
           [.006,.014,.017,.018,.019,.018,.019,.019,.018,.014,.004],skin,n=48,res=4)
    for k in range(60):
        x = -.088+.172*((k*.618)%1)
        a = k*2.4
        r = .018-.003*(abs(x)/.09)**4
        p = bend(x)+V((0, math.sin(a)*r, math.cos(a)*r))
        b.ball((.0022,.0019,.0019),"92b953" if k%4 else "39652b",p,seg=6)
    b.tube([bend(-.105),bend(-.115),bend(-.124)+V((0,0,.003))],[.007,.004,.003],"839436")
    b.ball((.003,.004,.004),"c6aa4c",bend(.11),seg=9)

@prop(limit=12000)
def pudding(b):
    def scal(p):
        k = 1 + .02 * math.cos(math.atan2(p.y, p.x) * 12) * (p.z > .016); return V((p.x * k, p.y * k, p.z))
    b.lathe([(0, .004), (.048, .004), (.068, .012), (.071, .016), (.066, .017), (.046, .011), (0, .011)], "5a86b8", seg=40)
    b.lathe([(0, .011), (.047, .011), (.044, .03), (.036, .066), (.031, .074), (0, .075)], lambda p: cmix("f7cf55", "fbe084", ss(-.2, .4, nz(p, 45))), seg=48, deform=scal)
    def run(a): return .011 + .02 * max(0, math.sin(a * 5 + 1 + .5 * math.sin(a * 2))) ** 2 + .003 * math.sin(a * 3)
    def side(z): return float(np.interp(z, (.011, .03, .066, .074), (.047, .044, .036, .031)))
    def drip(p):
        if p.z > .0675: return p
        a = math.atan2(p.y, p.x); t = (.0675 - p.z) / .02; z = .0675 - t * run(a)
        r = (side(z) + .0032 * math.sqrt(max(0, 1 - t ** 4)) - .0008) * (1 + .02 * math.cos(a * 12))
        return V((r * math.cos(a), r * math.sin(a), z))
    def brown(p):
        a = math.atan2(p.y, p.x); t = max(0, (.0675 - p.z) / run(a)); return cmix(cmix("8a3f14", "b9641f", ss(-.3, .4, nz(p, 45))), "5a230d", ss(.5, 1, t) * .8)
    b.lathe([(.036, .0475)] + [(.038, .0475 + .02 * k / 12) for k in range(1, 13)] + [(.0365, .0715), (.034, .0755), (.03, .0785), (.022, .0795), (0, .08)], brown, seg=88, exact=True, deform=drip)
    b.stroke([(.024 * math.cos(a), .024 * math.sin(a)) for a in np.arange(3.5, 4.9, .2)], .0035, "f0b070", top(.0799), taper=True)
    b.ball((.008, .008, .005), "fff6dc", (0, 0, .082), seg=10); b.ball(.0095, "c8283a", (0, 0, .09), seg=12)
    b.tube([(0, 0, .098), (.004, 0, .11), (.012, 0, .114)], .0014, "5a7a34")
@prop(limit=9400)
def ice(b):
    def pillow(p):
        t = p.z / .17
        return V((p.x * (1 + .055*math.sin(PI*t)), p.y*(.13+.87*max(0, math.sin(PI*t))**.4), p.z))
    for k in range(12):
        b.box((.048,.043,.039), "a6d9e3" if k%3 else "e5f7f5",
              ((k%2-.5)*.045, (k//2%2-.5)*.031, .031+.041*(k//4)), (k*11, k*19, k*31), r=.008)
    first=len(b.K)
    b.box((.138,.108,.17),"bcf3fb",(0,0,.085),r=.014,cell=.009,
          deform=lambda p:pillow(p+V((0,0,.085)))-V((0,0,.085)))
    b.K[first:]=[3]*(len(b.K)-first)
    for z in (.004,.168):
        b.box((.147,.009,.012),"49789e",(0,0,z),r=.002)
    b.disc(0,.084,.047,"3276a3",front(-.057))
    b.text("氷",.066,"fef9eb",front(-.058),0,.085,font="YujiBoku-Regular.ttf")

@prop
def dango(b):
    for i, (c, z) in enumerate((("8cba58", .044), ("fbf4e4", .082), ("f49ab0", .12))):
        b.ball((.022, .022, .0205), lambda p, c=c: cmix(c, "a8622c", ss(.25, .5, nz(p, 80, 3)) * .45), (0, 0, z), seg=28)
    b.tube([(0, 0, -.063), (0, 0, .15)], [.0042, .0036, .003], "d9a862")
@prop
def mikan(b):
    def f(p):
        a = math.atan2(p.y, p.x); dim = ss(.6, 1, p.z / .034); return V((p.x, p.y, p.z - .006 * dim + .0006 * math.sin(a * 9) * dim))
    b.ball((.045, .045, .036), lambda p: cmix("e86a14", "f8a02a", ss(-.3, .5, nz(p, 50)) + .5 * (nz(p, 320) > .3)), (0, 0, .036), seg=40, deform=f)
    for k in range(5): a = k * TAU / 5; b.poly([(0, 0), (.011 * math.cos(a - .4), .011 * math.sin(a - .4)), (.016 * math.cos(a), .016 * math.sin(a)), (.011 * math.cos(a + .4), .011 * math.sin(a + .4))], "6a8a34", top(.0665 + k * .0001), maxe=.02)
    b.tube([(0, 0, .064), (.001, 0, .075)], .0038, "6a6a30")
    b.slab(lambda u, v: V((.002 + u * .038, (v - .5) * .022 * math.sin(PI * min(.95, u * .9 + .04)), .07 + .012 * math.sin(u * 2.4))), 10, 4, "4c8a3a", .0025)
@prop(limit=6500)
def soup_flask(b):
    R = .046; red, steel = "c23c2c", "c9c4ba"
    def body(p):          # enamel: one light down the left side, one dark down the right, no marbling
        a = math.atan2(p.x, -p.y); k = cmix(red, "7c241f", .6 * ss(.5, 1.5, a)); return cmix(k, "f08a62", .75 * math.exp(-((a + .75) / .2) ** 2) * ss(.02, .04, p.z))
    def metal(p):
        a = math.atan2(p.x, -p.y); return cmix(cmix(steel, "7f7a80", ss(.3, 1.4, a)), "fbf6ea", math.exp(-((a + .7) / .22) ** 2))
    b.lathe([(0, 0), (.041, 0), (R, .005, metal), (R, .016, body), (R, .16), (.044, .169, metal), (.041, .176), (.0405, .181), (.0435, .184), (.0445, .19), (.0435, .196), (.0445, .204), (.0445, .226), (.041, .236), (.03, .241), (0, .242)], metal, seg=64, exact=True)
    b.tube([(.042, 0, .152), (.072, 0, .156), (.09, 0, .142), (.092, 0, .078), (.08, 0, .056), (.043, 0, .052)], [.0085, .0095, .0095, .0085], "3a3238", n=16)
    for z in (.046, .15): b.lathe([(R * .99, z - .007), (R + .0016, z - .006), (R + .002, z), (R + .0016, z + .006), (R * .99, z + .007)], metal, seg=52, exact=True)
    on = lambda k: cyl(R + .0012 + k * .0004)
    b.rect(0, .023, .1, .0035, "f3e3c3", on(0), maxe=.01)
    x0 = -.017                                             # the hand turns the flask: the label sits where the eye is
    b.disc(x0, .098, .037, "f6ecd2", on(0), n=44)
    for k in range(9): a = -.96 + k * .22; b.stroke([(x0 + .0329 * math.sin(a), .098 - .0329 * math.cos(a)), (x0 + .0329 * math.sin(a + .13), .098 - .0329 * math.cos(a + .13))], .0018, "c23c2c", on(1))
    for k, (dx, dz) in enumerate(((0, 0), (.0008, 0), (0, .0007), (.0008, .0007))): b.text("スーフ", .022, "6e1f18", on(2 + k * .2), x0 - .0035 + dx, .097 + dz)
    cx, cz = x0 + .0262, .1078; ring = [(cx + .0041 * math.cos(a), cz + .0041 * math.sin(a)) for a in np.arange(0, TAU - .01, TAU / 14)]          # the small circle of the last letter, open enough to read
    b.disc(cx, cz, .0062, "f6ecd2", on(3), n=20)
    for p, q in zip(ring, ring[1:] + ring[:1]): b.stroke([p, q], .0021, "6e1f18", on(4))

# ---------------------------------------------------------------- goods
def umbrella(b, c1, c2, old=False, clear=False):
    metal = "887158" if old else "909cab"
    wood = "8d5031" if not clear else "f1eee0"
    b.lathe([(0,0),(.005,0),(.006,.009),(.007,.071),(.01,.072),(.01,.085),(.005,.086),
             (.005,.684),(.009,.685),(.009,.698),(.006,.701),(.006,.745)], metal,seg=22)
    # Eight furled gores, each with a raised seam that ends at a rib tip.
    def fold(p):
        a = math.atan2(p.y,p.x)
        k = 1+.115*math.sin(8*a+p.z*6)+.05*math.sin(16*a+p.z*12)
        return V((p.x*k,p.y*k,p.z+.013*ss(.55,.65,p.z)*math.cos(8*a+p.z*6)))
    def panel(p):
        a = math.atan2(p.y,p.x)
        return cmix(c1,c2,.48+.4*math.sin(8*a+p.z*6))
    profile = [(.008,.065),(.013,.083),(.021,.15),(.031,.28),(.033,.4),(.032,.42),
               (.033,.45),(.044,.54),(.047,.6),(.044,.634),(.034,.65),(.024,.644),(.009,.618)]
    (clear_lathe if clear else B.lathe)(b,profile,panel,seg=56,exact=True,deform=fold)
    for k in range(8):
        def seam(r,z):
            a = k*PI/4 + .16 - .75*z
            return fold(V((r*math.cos(a),r*math.sin(a),z)))
        path = [seam(r,z) for r,z in profile[1:-2]]
        b.tube(path,.00165,"d5ebed" if clear else cmix(c1,"cream",.38),n=5,res=3)
        b.ball((.0035,.0035,.006),metal,path[-1],seg=7)
        if clear: b.tube([(0,0,.085),seam(.016,.32),seam(.033,.61),path[-1]],.0018,metal,n=5,res=3)
    b.lathe([(.034,.397),(.038,.4),(.038,.427),(.034,.43)],"f5efe2" if clear else cmix(c1,"ink",.3),seg=38)
    b.ball((.007,.003,.007),"c4964f",(0,-.038,.414),seg=14)
    b.tube([(0,0,.689),(0,0,.76)]+[(.036-.036*math.cos(a),0,.793+.036*math.sin(a)) for a in np.linspace(0,PI,10)]+[(.072,0,.765)],
           [.012,.013,.012,.014],wood,n=18,res=5)
    b.ball(.0135,wood,(.072,0,.765),seg=14)
    for z in (.693,.707): b.lathe([(.012,z),(.014,z+.001),(.014,z+.005),(.012,z+.006)],"dfaf58",seg=24)
    if old:
        # two patches of other cloth, one on the side that is turned to the eye in the hand and one on the other
        for turn, c, v0, k in ((PI + .25, "d6924c", .575, 1.25), (-.35, "4f7f86", .5, 1)):
            def patch(u, v, turn=turn, lift=0):
                a = u / .05 + turn; r = float(np.interp(v, [q[1] for q in profile[:10]], [q[0] for q in profile[:10]])) * 1.17 + .0022
                return V((r * math.sin(a), -r * math.cos(a), v))
            q = [(-.021 * k, v0 - .034), (.019 * k, v0 - .04), (.023 * k, v0 + .03), (-.017 * k, v0 + .037)]
            b.poly(q, c, patch, maxe=.006, kind=0)
            on = lambda u, v, f=patch: f(u, v) * 1 + V((0, 0, .0)) + (V((f(u, v).x, f(u, v).y, 0)).normalized() * .0009)
            for i in range(3): b.stroke([(-.013 * k, v0 - .018 + i * .016), (.014 * k, v0 - .021 + i * .016)], .0022, cmix(c, "f6ecd2", .5), on, maxe=.008)
            for (x0, y0), (x1, y1) in zip(q, q[1:] + q[:1]):
                n = 6
                for i in range(n):
                    f = (i + .5) / n; x, y = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f; dx, dy = -x, v0 - y; L = math.hypot(dx, dy)
                    b.stroke([(x - dx / L * .003, y - dy / L * .003), (x + dx / L * .0052, y + dy / L * .0052)], .0019, "f4e6c8", on, maxe=.02)

variant("umbrella_red", umbrella, "c8382c", "e0603c")
variant("umbrella_blue", umbrella, "2f5a9a", "4a86b8")
variant("umbrella_clear", umbrella, "a8d0da", "d4ecee", False, True, limit=8500)
variant("umbrella_old", umbrella, "6a5a44", "8a7250", True)

def yarn_ball(b, r, c, loc, n=84, seed=0):
    """A pompom: a dark heart and cut ends of wool that stand out unevenly."""
    b.ball(r * .82, cmix(c, "3a2030", .3), loc, seg=14)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - z * z); a = i * 2.39996 + seed; d = V((q * math.cos(a), q * math.sin(a), z))
        side = d.orthogonal().normalized(); L = r * (1.06 + .22 * math.sin(i * 5.3 + seed)); o = V(loc)
        b.tube([tuple(o + d * r * .5), tuple(o + d * L * .86 + side * r * .08), tuple(o + d * L + side * r * .2 * math.sin(i * 1.7))], [r * .13, r * .125, r * .06], cmix(c, "fffaf0" if i % 3 else "6a4a50", .16), n=5, res=2)

def knitted(b, c1, c2, prof, H, ribs, seg, cuff, rows, band=(), deep=.05):
    """Wool. prof: outer and inner line of the hat; under `cuff` (part of H) lies the folded brim. Ribs run up the hat and close at the
    top; every rib carries a row of V stitches, those of the rows in `band` in the second colour."""
    def wave(a): return abs(math.sin(a * ribs / 2))
    def k(z, a): return 1 + deep * (1.15 if z < H * cuff else 1 - .5 * ss(.6, 1, z / H)) * (wave(a) - .75)
    def rib(p): q = k(p.z, math.atan2(p.y, p.x)); return V((p.x * q, p.y * q, p.z))
    def c(p):
        w = wave(math.atan2(p.y, p.x)); low = p.z < H * cuff
        q = cmix(c2 if low else c1, "3a2030", .46 * (1 - ss(.1, .75, w)))
        return cmix(q, "3a2030", .3 * (1 - ss(0, .035, abs(p.z / H - cuff))))
    b.lathe(prof, c, seg=seg, deform=rib, exact=True)
    out = []      # the outer line, as radius over height
    for q in prof:
        if q[1] >= H * .999: out.append(q); break
        if not out or q[1] > out[-1][1]: out.append(q)
    rr = [q[0] for q in out]; zz = [q[1] for q in out]
    for i in range(ribs):
        a0 = TAU * (i + .5) / ribs
        for j in range(rows):
            t = cuff + .07 + (.86 - cuff - .07) * j / (rows - 1); z = t * H; w = TAU * float(np.interp(z, zz, rr)) / ribs * .3; h = H * .05
            def on(u, v, a0=a0): r = float(np.interp(v, zz, rr)) * k(v, a0 + u / .1) + .0011; a = a0 + u / max(r, .02); return V((r * math.cos(a), r * math.sin(a), v))
            ink = c2 if j in band else cmix(c1, "fff2dc", .17)
            for s in (-1, 1): b.stroke([(s * w, z + h), (0, z - h * .5)], w * .62, ink, on, maxe=1, kind=0)
        for j in range(3):
            z = H * cuff * (.24 + .27 * j)
            b.stroke([(-.0028, z), (.0028, z + .0008)], .0016, cmix(c2, "6a4a50", .3), lambda u, v, a0=a0: V(((float(np.interp(v, zz, rr)) * k(v, a0) + .0011) * math.cos(a0 + u / .1), (float(np.interp(v, zz, rr)) * k(v, a0) + .0011) * math.sin(a0 + u / .1), v)), maxe=1, kind=0)

def beanie(b, c1, c2, loc=(0, 0, 0), R=.095, pom=True, ribs=22, rot=0, H=None, rows=6, tilt=(0, 0)):
    H = H or R * 1.22
    b.push(loc, (*tilt, rot))
    knitted(b, c1, c2, [(R * .9, H * .03), (R * 1.0, 0), (R * 1.07, H * .05), (R * 1.09, H * .17), (R * 1.07, H * .27), (R * 1.0, H * .31), (R * .99, H * .34), (R * 1.0, H * .45), (R * .96, H * .6), (R * .84, H * .76), (R * .62, H * .9), (R * .34, H * .98), (0, H)], H, ribs, ribs * 4, .32, rows, (1, 3) if rows > 4 else ())
    if pom: yarn_ball(b, R * .32, c2, (0, 0, H + R * .2), seed=rot)
    b.pop()
variant("hat_knit", lambda b: beanie(b, "c8402c", "f3e3c3"), limit=9000)

@prop(limit=14000)
def hat_bundle(b):
    # the five of the statues, one in the other, tied with string
    cols = (("7a4a8a", "f0a8b0"), ("4f8a4a", "f3e3c3"), ("f2b030", "8a4a2c"), ("2f5a9a", "f8d890"), ("c8382c", "f3e3c3"))
    z = 0
    for i, (c1, c2) in enumerate(cols):
        beanie(b, c1, c2, ((i % 2 - .5) * .012, (i % 3 - 1) * .005, z), .095, i == 4, 16, i * 9, .085, 5 if i == 4 else 2, ((i % 3 - 1) * 3, (i % 2 - .5) * 5)); z += .036
    for turn in (0, 90):
        b.push((0, 0, 0), (0, 0, turn + 8))
        b.tube([(-.1, 0, .006), (-.112, 0, .05), (-.113, 0, .13), (-.098, 0, .185), (-.05, 0, .222), (0, 0, .235), (.05, 0, .222), (.098, 0, .185), (.113, 0, .13), (.112, 0, .05), (.1, 0, .006)], .0042, "e9d3a6")
        b.pop()
    for s in (-1, 1): b.tube([(0, -.03, .236), (s * .03, -.05, .25), (s * .058, -.045, .232), (s * .024, -.036, .228), (0, -.03, .236)], .004, "e9d3a6")

def stripes(c1, c2, f, axis=0, c3=None):
    def c(p):
        t = (p[axis] * f) % 1
        if c3 and .72 < t < .82: return c3
        return c2 if t < .38 else c1
    return c
def fringe(b, x, y0, y1, z, dx, c, n=9):
    for i in range(n):
        y = y0 + (y1 - y0) * i / (n - 1)
        b.tube([(x, y, z), (x + dx * .5, y + .002 * (i % 3 - 1), z - .002), (x + dx, y + .005 * (i % 3 - 1), max(.004, z - .006))], [.0046, .0034], c, n=5, res=3)

def cloth(b, path, W, th, side, cuts, colour, rib=0, wide=14, long=14, soft=.012):
    """A folded length: path(t), W wide along `side`, rounded edges; colour(t) changes sharply at the cuts."""
    side = V(side).normalized(); L = sum((path((i + 1) / 20) - path(i / 20)).length for i in range(20)); e = min(.4, soft / L)
    ts = sorted({*np.linspace(0, 1, long + 1), *(e * k for k in (.08, .3, .6)), *(1 - e * k for k in (.08, .3, .6)), *(c + d for c in cuts for d in (-.0008, .0008))}); ts = [t for t in ts if 0 <= t <= 1]
    h = W / 2 - th / 2; ring = [(-h + 2 * h * i / wide, 1, 0) for i in range(wide + 1)] + [(h, math.cos(PI * k / 6), math.sin(PI * k / 6)) for k in range(1, 6)]
    ring += [(h - 2 * h * i / wide, -1, 0) for i in range(wide + 1)] + [(-h, -math.cos(PI * k / 6), -math.sin(PI * k / 6)) for k in range(1, 6)]
    verts, tone = [], {}; m = len(ring)
    for t in ts:
        P = path(t); T = (path(min(1, t + .01)) - path(max(0, t - .01))).normalized(); up = side.cross(T); d = min(t, 1 - t); k = math.sqrt(max(0, 1 - (1 - min(1, d / e)) ** 2)) * .92 + .08
        for j, (x, y, s_) in enumerate(ring):
            g = 1 - rib * (j % 2); q = P + side * (x + s_ * th / 2 * k * g) + up * (y * th / 2 * k * g + .0012 * nz(P + side * x, 28))
            c = lin(colour(t)); verts.append(q); tone[len(verts) - 1] = c * (1 - (.32 if rib else 0) * (j % 2))
    n = len(ts); faces = [[a * m + j, a * m + (j + 1) % m, (a + 1) * m + (j + 1) % m, (a + 1) * m + j] for a in range(n - 1) for j in range(m)] + [list(range(m)), [(n - 1) * m + j for j in range(m)]]
    at = len(b.C); b.add(verts, faces, "f8f2e4", recalc=False)
    for i in range(len(verts)): b.C[at + i] = tone[i]

@prop(limit=0)
def scarf(b):
    red, cream = "c6352f", "f6e2b8"
    band = lambda t: cream if .1 < t < .15 or .19 < t < .24 or .76 < t < .81 or .85 < t < .9 else red
    cuts = (.1, .15, .19, .24, .76, .81, .85, .9)
    for i, (z, dx, dy) in enumerate(((.0145, 0, 0), (.0425, .008, .003), (.0705, -.006, -.002))):
        cloth(b, lambda t: V((dx + (t - .5) * .22, dy + (t - .5) * .012 * (i - 1), z + .0015 * math.sin(t * 9 + i))), .11 - i * .005, .0285, (0, 1, 0), cuts, band, rib=.12, wide=18)
    def fall(t):                                           # the loose end, over the front and down
        a = min(1, t / .42); y = .03 - .0905 * a; q = max(0, t - .36) / .64
        return V((-.022 + .012 * t, y - .012 * ss(0, .3, q), .0905 - .076 * q ** 1.15))
    cloth(b, fall, .08, .011, (1, 0, 0), (.6, .67, .73, .8), lambda t: cream if .6 < t < .67 or .73 < t < .8 else red, rib=.16, wide=18, long=26, soft=.004)
    for i in range(9): x = -.044 + i * .0085; b.tube([(x, -.0725, .017), (x + .001 * (i % 3 - 1), -.077, .009), (x + .002 * (i % 2), -.081, .003)], [.0042, .003], red, n=6)
    fringe(b, .108, -.045, .045, .022, .03, red)

@prop
def gloves(b):
    c = lambda p: cmix("3f8f94", "2c6a78", ss(-.2, .4, nz(p, 80)))
    for s, y, tilt in ((-1, .012, -13), (1, -.012, 11)):
        b.push((s * .052, y, 0), (0, tilt, 0))
        outline = [(-.04, .04), (.04, .04), (.046, .1), (.04, .14), (.018, .164), (-.012, .165), (-.034, .148), (-.043, .11)]
        b.prism(outline, .034, c, bevel=.22, cell=.012)
        b.tube([(s * .03, 0, .058), (s * .062, 0, .078), (s * .068, 0, .108)], [.022, .019, .017], c, n=12)
        b.box((.078, .042, .048), stripes("f3e3c3", "c8a878", 1 / .016, 0), (0, 0, .022), r=.015, cell=.004)
        on = front(-.0182)
        for k, (u, v) in enumerate(((0, .12), (0, .088), (-.017, .104), (.017, .104))): b.poly([(u, v - .012), (u + .01, v), (u, v + .012), (u - .01, v)], "f8f0dc", on, maxe=.02)
        b.disc(0, .104, .0065, "d2452f", front(-.0188))
        b.stroke([(-.032, .062), (-.016, .072), (0, .062), (.016, .072), (.032, .062)], .006, "f2c14e", on)
        b.pop()
@prop
def blanket(b):
    red, green, cream = "a8322e", "2e5444", "f3d9a0"
    for i, z in enumerate((.026, .074, .122)):
        w, d, x = .34 - i * .008, .24 - i * .006, .004 * (i % 2)
        b.box((w, d, .046), red, (x, 0, z), r=.022, cell=.022)
        # tartan woven as flat bands: coarse vertex colour turned the checks into wood grain
        for u in (-.1, 0, .1):
            b.rect(u + x, 0, .034, .012, green, front(-d / 2 - .0004, z=z))
            b.rect(u + x + .029, 0, .006, .012, cream, front(-d / 2 - .0004, z=z))
            if i == 2:
                b.rect(u, 0, .034, d - .046, green, top(z + .0234, x))
                b.rect(u + .029, 0, .006, d - .046, cream, top(z + .0234, x))
        if i == 2:
            for v in (-.05, .05):
                b.rect(0, v, w - .046, .026, green, top(z + .0238, x))
                b.rect(0, v + .024, w - .046, .005, cream, top(z + .0242, x))
    fringe(b, .166, -.1, .1, .13, .035, "f3d9a0", 14)
    for x in (-.07, .07): b.box((.014, .246, .156), "e9d3a6", (x, 0, .075), r=.006) if False else None
    b.tube([(.0, -.122, .002), (0, -.128, .075), (0, -.114, .146), (0, 0, .15), (0, .114, .146), (0, .128, .075), (0, .12, .002)], .006, "8a5a3c", res=8)

def flame(b, x, y, z, k=1):
    b.lathe([(0, z), (.0085 * k, z + .008 * k), (.0095 * k, z + .017 * k), (.005 * k, z + .031 * k), (0, z + .044 * k)], "f8a030", (x, y, 0), seg=14)
    b.ball((.0042 * k, .002 * k, .009 * k), "fff2b0", (x, y - .0085 * k, z + .014 * k), seg=10)

def candle_body(b, lit):
    b.lathe([(0, 0), (.048, 0), (.062, .012), (.065, .018), (.058, .018), (.044, .009), (0, .008)], lambda p: cmix("8a6a34", "c9a050", ss(-.2, .4, nz(p, 60))), seg=36)
    b.tube([(.058, 0, .012), (.085, 0, .02), (.082, 0, .042), (.062, 0, .016)], .0048, "b08a3c")
    b.lathe([(0, .008), (.026, .008), (.024, .03), (.024, .108), (.021, .114), (.012, .11), (0, .11)], "f6ead0", seg=32, deform=lambda p: V((p.x, p.y, p.z + (.006 * math.sin(math.atan2(p.y, p.x) * 3) if p.z > .1 else 0))))
    for a, l in ((-.3, .035), (.5, .02), (2.4, .045), (-2.0, .025)):
        p = V((math.sin(a) * .0245, -math.cos(a) * .0245, .112)); b.tube([p, p + V((0, 0, -l * .5)), p + V((0, 0, -l))], [.005, .0035, .0062], "fbf2dc", n=8)
    b.tube([(0, 0, .108), (.002, 0, .122)], .002, "2a2024")
    if lit:
        first = len(b.K)
        flame(b, .002, 0, .12, 1.05)
        b.K[first:] = [2] * (len(b.K) - first)
variant("candle", candle_body, False)
variant("candle_lit", candle_body, True)

@prop
def matches(b):
    b.box((.1, .07, .03), "c8402c", (0, 0, .015), r=.003)
    b.box((.084, .064, .022), "e0b070", (.046, 0, .0145), r=.002)
    b.box((.076, .056, .004), "6a4428", (.05, 0, .0262), r=.001)
    for i in range(7):
        y = -.022 + i * .0074; x = .06 + .014 * ((i * 37) % 5) / 5
        b.tube([(x - .03, y, .03), (x + .038, y + .002 * (i % 3 - 1), .033)], .0026, "f0d49a", n=6, res=2)
        b.ball((.006, .0042, .0042), "8a2430", (x + .04, y + .002 * (i % 3 - 1), .0332), seg=8)
    b.rect(-.01, 0, .066, .056, "f3e3c3", top(.0305))
    b.disc(-.01, .006, .016, "f2a02a", top(.031), ry=.018); b.poly([(-.022, .012), (-.012, .034), (-.006, .016), (.002, .022), (.0, .004)], "f2a02a", top(.0313), maxe=.008)
    b.disc(-.009, .002, .007, "fbe084", top(.0316), ry=.01)
    b.text("マッチ", .014, "8a2420", top(.0318), -.01, -.018)
    b.rect(0, .015, .09, .02, "54382f", front(-.0354))
    for i in range(24): b.disc(-.04 + (i * .0137) % .08, .008 + (i * .0071) % .014, .0014, "b88a5c", front(-.0358), maxe=.01, n=5)

@prop
def batteries(b):
    b.box((.09, .012, .13), "f6ecd2", (0, .016, .065), r=.004, cell=.008)
    on = front(.0096)
    b.rect(0, .112, .082, .028, "2f4673", on); b.text("でんち", .019, "fdf6e4", front(.009), 0, .112)
    for s in (-1, 1):
        x = s * .02
        b.lathe([(0, .008), (.0165, .008), (.017, .012, "3a3238"), (.017, .034), (.017, .0345, "f2a82a"), (.017, .08), (.0165, .084, "c8ccd0"), (.012, .086), (.0055, .087), (.0055, .093), (0, .093)], "c8ccd0", (x, -.004, 0), seg=24)
        b.poly([(.002, .074), (-.006, .056), (0, .057), (-.003, .041), (.007, .062), (.001, .061)], "2a2024", cyl(.0176, x=x, y=-.004), maxe=.006)
    b.disc(0, .123, .004, "54382f", front(.009))

@prop(limit=8400)
def mask_paper(b):
    # A pressed paper shell. Carry the vermilion brush marks over the cheekbones.
    def face(x,z):
        snout = .028*math.exp(-((z-.045)/.034)**2-(x/.029)**2)
        return -.048+.046*(x/.097)**2-snout+.025*ss(.13,.21,z)
    def mark(i): return lambda x,z: V((x,face(x,z)-.0037-i*.0007,z))
    widths = [(.0,.012),(.011,.033),(.05,.074),(.083,.092),(.115,.087),(.139,.079),(.15,.066)]
    def shell(u,v):
        z = v*.15
        x = (2*u-1)*float(np.interp(z,*zip(*widths)))
        z += (.067*ss(.021,.066,abs(x))-.012)*ss(.115,.15,z)
        return V((x,face(x,z),z))
    b.slab(shell,67,61,"fff3d4",.005)
    for s in (-1,1):
        def paint(pts,c,i=1): b.poly([(s*x,z) for x,z in pts],c,mark(i),maxe=.003)
        paint([(.034,.14),(.067,.194),(.077,.127),(.065,.147)],"b32927")
        paint([(.013,.079),(.032,.094),(.054,.096),(.077,.11),(.061,.086),(.035,.078)],"cb3c28")
        paint([(.014,.077),(.032,.085),(.051,.086),(.069,.096),(.057,.078),(.037,.072)],"252031",3)
        paint([(.019,.064),(.057,.07),(.082,.083),(.06,.061)],"cf3c2b")
        paint([(.025,.055),(.062,.054),(.076,.064),(.059,.046)],"cf3c2b")
        paint([(.009,.11),(.02,.132),(.046,.137),(.033,.124)],"c4372c")
        b.disc(s*.044,.080,.003,"ffcf57",mark(5),ry=.004,n=9)
        b.stroke([(0,.027),(s*.009,.022),(s*.024,.026),(s*.033,.034)],.003,"3c2330",mark(2),taper=True)
        b.tube([(s*.083,-.012,.094),(s*.099,.009,.085),(s*.089,.036,.087),(s*.058,.052,.09),(0,.061,.092)],.0026,"ae292c")
        b.ball(.005,"d99f48",(s*.084,-.014,.092),seg=10)
    b.poly([(0,.09),(-.007,.111),(0,.133),(.007,.111)],"d59c37",mark(2))
    b.ball((.013,.009,.007),"32202b",(0,-.079,.039),seg=20)
    b.stroke([(0,.039),(0,.026)],.0028,"39252c",mark(2))

def paper_flat(b, w, d, z, c, loc=(0, 0), rz=0, curl=.004, th=.003):
    def f(u, v):
        p = V(((u - .5) * w, (v - .5) * d, z + curl * (2 * u - 1) ** 4 * v))
        return Matrix.Rotation(math.radians(rz), 3, "Z") @ p + V((loc[0], loc[1], 0))
    b.slab(f, 16, 16, c, th)

def ink_line(b, p, q, w, c, on, seed=0):
    """Writing too small to read, as the eye takes it in: a dry brush drawn along the line, thick and thin, lifted now and then. No letters in it."""
    r = random.Random(seed * 7919 + 13); p, q = V(p), V(q); L = (q - p).length; d = (q - p) / L; n = V((-d.y, d.x)); t = 0
    while t < L - .004:
        e = min(L, t + r.uniform(.022, .05)); k = max(3, int((e - t) / .0021)); up, lo_ = [], []
        for i in range(k + 1):
            m = p + d * (t + (e - t) * i / k) + n * r.uniform(-.0003, .0003); h = w / 2 * (r.uniform(.72, 1.08) if 0 < i < k else .5); up.append(tuple(m + n * h)); lo_.append(tuple(m - n * h * r.uniform(.85, 1.1)))
        for i in range(k): b.poly([up[i], lo_[i], lo_[i + 1], up[i + 1]], c, on, maxe=1)
        t = e + r.uniform(.002, .0045)

@prop(limit=9000, paper=True)
def newspaper(b):
    W, D = .27, .2
    pap = lambda p: cmix("e2d6ba", "f2e8d0", ss(-.3, .4, nz(p, 25)))
    for i, z in enumerate((.004, .012, .02)):
        b.box((W - i * .006, D - i * .003, .009), pap, (i * .003, 0, z), (0, 0, (i - 1) * 1.6), r=.003, cell=.02)
    t = lambda k: top(.0252 + k * .0004)
    ink, grey, pale = "2b2628", "7a7068", "b8ab92"
    b.poly([(-.12, .0555), (-.1185, .0895), (-.02, .0905), (.119, .089), (.12, .057), (.03, .0545)], ink, t(0)); b.text("夜明け新聞", .027, "f4ecd8", t(1), 0, .072, font="YujiBoku-Regular.ttf")
    # the story: a real headline and a real first line, the rest too small to read
    b.text("町は静か", .0262, ink, t(1), .1065, .0025, vertical=True)
    b.text("屋根に猫三匹", .0155, ink, t(1), .0815, .0055, vertical=True)
    b.stroke([(.0705, .047), (.0705, -.092)], .0009, grey, t(0), maxe=1)
    for k in range(9): ink_line(b, (.0645 - k * .0077, .0475), (.0645 - k * .0077, -.092 + .03 * (k == 8)), .0031, "8d8377", t(0), k)
    for k in range(6): ink_line(b, (.1165 - k * .0077, -.0535), (.1165 - k * .0077, -.092), .0031, "8d8377", t(0), 20 + k)
    b.stroke([(-.118, -.0475), (-.006, -.0482)], .0011, ink, t(0), maxe=1)
    b.text("雨のち晴れ", .0195, ink, t(1), -.0645, -.0605)
    for k in range(3): ink_line(b, (-.114, -.0765 - k * .0074), (-.01 - .03 * (k == 2), -.0765 - k * .0074), .003, "8d8377", t(0), 40 + k)
    # drawn on the spot: the street at night, the shop with the tower on its back
    x0, x1, y0, y1 = -.118, -.006, -.043, .05
    b.poly([(x0, y0), (x1, y0 + .001), (x1 - .001, y1), (x0 + .001, y1 - .001)], lambda p: cmix("8f8878", "c9bda0", ss(.045, -.03, p.y + .012 * nz(p, 40))), t(0), maxe=.007)
    b.disc(-.101, .036, .0072, "f4ecd8", t(1))
    b.poly([(x0, .004), (-.108, .013), (-.098, .006), (-.09, .012), (-.08, .002), (-.08, -.03), (x0, -.03)], "6a645a", t(1), maxe=1)      # wood behind the houses
    b.poly([(-.03, .002), (-.02, .012), (-.012, .006), (x1, .011), (x1, -.03), (-.03, -.03)], "6a645a", t(1), maxe=1)
    def roof(x, y, w, h=.007): b.poly([(x - w / 2 - .003, y), (x + w / 2 + .003, y + .0006), (x + w / 2 - .003, y + h), (x - w / 2 + .004, y + h - .0006)], ink, t(4), maxe=1)
    for x, y, w, h in ((-.0555, -.004, .05, .022), (-.057, .0135, .033, .013), (-.052, .0265, .021, .0095)):
        b.rect(x, y - h / 2, w, h, "d8ccb0", t(2), maxe=1); roof(x, y - .0005, w)
        for s in (-1, 1): b.stroke([(x + s * w / 2, y), (x + s * w / 2, y - h)], .0012, ink, t(3), maxe=1)
    roof(-.052, .0265, .021, .009); b.stroke([(-.052, .034), (-.0522, .043)], .001, ink, t(3), maxe=1)
    for x, y in ((-.066, .0065), (-.05, .0068), (-.052, .0215)): b.rect(x, y, .006, .0055, "fbf4e0", t(3), maxe=1); b.stroke([(x, y - .003), (x, y + .003)], .0008, ink, t(4), maxe=1); b.stroke([(x - .003, y), (x + .003, y)], .0008, ink, t(4), maxe=1)
    for x, w in ((-.0705, .013), (-.0405, .013)): b.rect(x, -.0165, w, .009, "fbf4e0", t(3), maxe=1); b.stroke([(x, -.012), (x, -.021)], .0009, ink, t(4), maxe=1)
    b.rect(-.0555, -.0185, .011, .015, "6a645a", t(3), maxe=1); b.rect(-.0555, -.0125, .012, .0038, ink, t(4), maxe=1)
    for x in (-.079, -.032): b.disc(x, -.0135, .0033, "fbf4e0", t(4), ry=.0042, n=12); b.stroke([(x, -.008), (x, -.0096)], .0012, ink, t(4), maxe=1)
    b.poly([(x0, -.026), (x1, -.0255), (x1, y0 + .001), (x0, y0)], "a89c86", t(2), maxe=1)
    for k in range(5): b.poly([(-.083 + k * .012, -.029), (-.076 + k * .012, -.029), (-.0815 + k * .0135, -.0405), (-.09 + k * .0135, -.0405)], "e6dac0", t(3), maxe=1)
    b.stroke([(-.0185, -.028), (-.0178, .038)], .0018, ink, t(4), maxe=1); b.stroke([(-.026, .032), (-.0105, .0326)], .0012, ink, t(4), maxe=1)
    for y in (.031, .028): b.stroke([(-.0178, y), (-.05, y + .009), (-.095, y + .0165)], .0006, ink, t(1), maxe=1)

@prop(limit=7000, paper=True)
def magazine(b):
    W, D = .17, .23
    b.box((W, D, .014), "f4ecd8", (0, 0, .007), r=.003, cell=.02)
    paper_flat(b, W + .006, D + .006, .0162, "e8604a", curl=.01)
    b.box((.012, D + .006, .02), "b83a30", (-W / 2 - .001, 0, .01), r=.005)
    t = lambda k: lambda u, v: V((u, v, .0182 + k * .0004 + .01 * abs(2 * u / (W + .006)) ** 4 * (v / (D + .006) + .5)))
    # the moon, brushed in one round, and a cat asleep on a ridge of tiles
    b.poly([(-.079, -.108), (.083, -.106), (.084, .054), (-.08, .056)], lambda p: cmix("d8543f", "f08a54", ss(-.06, .07, p.y + .02 * nz(p, 30))), t(0), maxe=.01)
    b.poly([(.012 + .058 * (1 + .02 * math.sin(k * 2.3)) * math.cos(k * TAU / 34), .0 + .056 * (1 + .025 * math.sin(k * 1.7 + 1)) * math.sin(k * TAU / 34)) for k in range(34)], lambda p: cmix("f2bc4a", "fbe48e", ss(-.05, .04, p.y - p.x * .5 + .02 * nz(p, 45))), t(1), maxe=.009)
    for x, y, r in ((-.06, .04, .0022), (-.066, .008, .0015), (.076, .044, .0018), (-.052, -.022, .0014)): b.disc(x, y, r, "fdf0c8", t(1), n=7)
    fur, dark = "4a3440", "2e2230"
    b.poly([(-.042, -.052), (-.044, -.036), (-.03, -.022), (-.006, -.012), (.02, -.012), (.042, -.022), (.054, -.04), (.054, -.056), (.0, -.06)], lambda p: cmix(fur, "7a5450", ss(-.03, -.008, p.y + .008 * nz(p, 60))), t(2), maxe=.008)
    b.stroke([(.05, -.05), (.064, -.056), (.062, -.074), (.05, -.086), (.054, -.094)], .0085, fur, t(3), maxe=.01, taper=False)
    b.poly([(-.054, -.034), (-.053, -.013), (-.05, .004), (-.041, -.003), (-.028, -.002), (-.018, .006), (-.014, -.014), (-.015, -.034), (-.024, -.045), (-.044, -.045), (-.052, -.038)], lambda p: cmix(fur, "7a5450", ss(-.03, .004, p.y + .008 * nz(p, 60))), t(3), maxe=.008)
    for x in (-.0445, -.0235): b.stroke([(x - .0065, -.018), (x - .001, -.0222), (x + .005, -.0195)], .0021, "fbe8c8", t(4), taper=False)
    b.stroke([(-.036, -.027), (-.034, -.0285), (-.032, -.027)], .0022, "f0a08a", t(4))
    for sgn in (-1, 1):
        for dy in (0, -.005): b.stroke([(-.034 + sgn * .009, -.03 + dy * .5), (-.034 + sgn * .024, -.028 + dy)], .0008, "fbe8c8", t(4))
    for k in range(3): b.stroke([(.004 + k * .013, -.0145), (.008 + k * .014, -.027)], .0032, dark, t(3), taper=True)
    b.poly([(-.08, -.0665), (-.04, -.056), (.03, -.0555), (.084, -.066), (.083, -.106), (-.079, -.108)], "35466a", t(2), maxe=.012)
    for r in range(3):
        for k in range(9): x = -.073 + k * .0182 + (r % 2) * .009; b.stroke([(x - .007, -.066 - r * .0095), (x, -.071 - r * .0095), (x + .007, -.066 - r * .0095)], .0022, "6f86a8", t(3), maxe=.02) if x < .078 else None
    b.poly([(-.08, .061), (.083, .0595), (.084, .108), (-.0795, .1095)], "2f4673", t(1), maxe=.02); b.text("月夜", .038, "fdf6e4", t(2), -.018, .0845, font="YujiBoku-Regular.ttf"); b.text("十二月号", .0138, "fbd98a", t(5), .0505, .0735)
    b.text("雨の日特集", .0175, "fdf6e4", t(4), -.014, -.0965)

def curve(pts, n=5):
    """A line without corners through the points."""
    P = [V(q) for q in pts]; g = lambda i: P[max(0, min(len(P) - 1, i))]; out = []
    for i in range(len(P) - 1):
        a, c, d, e = g(i - 1), g(i), g(i + 1), g(i + 2)
        for k in range(n): f = k / n; out.append(tuple(.5 * (2 * c + (d - a) * f + (2 * a - 5 * c + 4 * d - e) * f * f + (3 * c - a - 3 * d + e) * f ** 3)))
    return out + [tuple(P[-1])]

# Six picture cards. The first is the one on the rack: mountains, in summer. The others wait on the desk of the night post.
def card_of(b, draw, sky):
    # stands a little tilted on a tiny wedge so the picture shows
    b.push((0, 0, .002), (-18, 0, 0))
    b.box((.155, .004, .105), "f8f1dc", (0, 0, .0525), r=.0015, cell=.008)
    on = lambda k: front(-.0026 - k * .00035, 0, .0525); X, Y = .069, .044
    b.poly([(-X, -Y), (X - .0006, -Y + .0008), (X, Y - .0004), (-X + .0008, Y)], lambda p: cmix(sky[0], sky[1], ss(-.02, .036, p.z - .0525 + .007 * nz(p, 32))), on(0), maxe=.006)
    P = lambda pts, c, k: b.poly([(max(-X, min(X, x)), max(-Y, min(Y, y))) for x, y in pts], c, on(k), maxe=.008)
    draw(b, P, on, lambda pts, w, c, k, **o: b.stroke(pts, w, c, on(k), maxe=.012, **o)); b.pop()
    b.box((.04, .04, .024), "c9a57a", (0, .032, .012), r=.006)
def blot(a, c, f=60): return lambda p: cmix(a, c, ss(-.3, .4, nz(p, f)))
def cloud(b, on, x, y, k, c="fbf3e2", s=1):
    for dx, dy, r in ((-.011, 0, .006), (-.003, .003, .0085), (.007, .001, .007), (.015, -.001, .0045)): b.disc(x + dx * s, y + dy * s, r * s, c, on(k), ry=r * s * .66, n=16)

def card_mountains(b, P, on, line):
    b.disc(.046, .027, .0085, "fdf0b4", on(1)); cloud(b, on, -.05, .03, 1); cloud(b, on, .02, .022, 1, s=.7)
    P([(-.069, -.012), (-.05, .008), (-.038, .004), (-.012, .034), (-.004, .031), (.018, .006), (.034, .016), (.069, -.01), (.069, -.044), (-.069, -.044)], blot("5f86a4", "7ba0b0"), 2)
    P([(-.027, .0165), (-.012, .034), (-.004, .031), (.006, .0195), (.0, .021), (-.005, .015), (-.011, .022), (-.017, .0155), (-.021, .0195)], "fbf6e8", 3)
    P([(-.069, -.012), (-.045, -.003), (-.015, -.016), (.02, -.006), (.05, -.017), (.069, -.011), (.069, -.044), (-.069, -.044)], blot("4d8a5c", "7cae62"), 4)
    P([(-.069, -.03), (-.02, -.024), (.03, -.033), (.069, -.027), (.069, -.044), (-.069, -.044)], blot("8fbb58", "bcd070"), 5)
    line([(.012, -.044), (.004, -.034), (.012, -.027), (.006, -.021)], .0045, "f0e0b0", 6, taper=True)
    for x, h in ((-.056, .02), (-.047, .015), (.05, .019), (.06, .014)): P([(x - h * .27, -.034), (x, -.034 + h), (x + h * .27, -.034)], "2f6650", 6)
    for i in range(11): b.disc(-.03 + i * .0067, -.0385 + .004 * math.sin(i * 2.3), .0013, ("f8f0dc", "f0a048", "e06a58")[i % 3], on(6), n=7)
def card_ferry(b, P, on, line):
    b.disc(-.035, .008, .012, "fbe0a0", on(1)); cloud(b, on, .035, .03, 1, "f6d0b8")
    P([(-.069, .003), (.069, .002), (.069, -.044), (-.069, -.044)], lambda p: cmix("2f6f86", "7cb0b0", ss(-.03, .004, p.z - .0525 + .006 * nz((p.x, p.y, p.z * 5), 40))), 2)
    for y, a, c in ((-.004, -.046, -.024), (-.01, -.043, -.028), (-.017, -.048, -.026), (-.026, -.042, -.031)): line([(a, y), (c, y + .0006)], .0018, "fbe0a0", 3)
    P([(.004, -.02), (.02, -.008), (.069, -.004), (.069, -.044), (.016, -.044)], blot("56734a", "84965a"), 4)                     # the house by the ferry
    P([(.024, -.01), (.056, -.009), (.056, .008), (.024, .008)], blot("d9b480", "eccb98"), 5); P([(.018, .007), (.062, .008), (.053, .021), (.028, .02)], blot("3d4a66", "56688a"), 6)
    for x in (.031, .046): P([(x, -.004), (x + .006, -.004), (x + .006, .003), (x, .003)], "fff0b0", 6)
    P([(.0385, -.0095), (.0435, -.0095), (.0435, .0035), (.0385, .0035)], "6a3a2c", 6); line([(.05, .02), (.053, .029), (.049, .037)], .003, "f4e8d8", 6, taper=True)
    for x in (-.012, .0, .012): line([(x, -.03), (x, -.022)], .0022, "5a3a2c", 6)
    line([(-.018, -.0225), (.022, -.021)], .0036, "8a5a3a", 7)
    P([(-.06, -.027), (-.03, -.027), (-.034, -.0345), (-.055, -.0345)], "b8402f", 5); P([(-.053, -.027), (-.04, -.027), (-.041, -.0195), (-.052, -.0195)], "f4e8d0", 5); line([(-.046, -.0195), (-.046, -.009)], .0013, "5a3a2c", 5)
def card_shop(b, P, on, line):
    for x, y in ((-.055, .034), (-.036, .026), (.044, .036), (.06, .024), (.02, .038)): b.disc(x, y, .0011, "f8f0d0", on(1), n=6)
    b.disc(.052, .008, .0075, "f8f0d0", on(1))
    P([(-.069, -.006), (-.05, .008), (-.035, -.002), (.03, -.002), (.045, .004), (.069, -.008), (.069, -.044), (-.069, -.044)], blot("24405a", "2f5564"), 2)
    P([(-.069, -.03), (.069, -.0295), (.069, -.044), (-.069, -.044)], blot("3f4a66", "54607a"), 3)
    P([(-.034, -.03), (.034, -.03), (.034, .006), (-.034, .006)], blot("7a4a34", "94603e"), 4)
    P([(-.041, .005), (.041, .0055), (.033, .018), (-.032, .0175)], blot("2f4866", "42608a"), 5); P([(-.024, .008), (.024, .008), (.024, .0148), (-.024, .0148)], "f6e2b0", 6)
    b.stroke([(-.0085, .0112), (-.003, .0117), (.0025, .0111), (.0085, .0115)], .0026, "b83428", on(7), maxe=1)
    for x in (-.0215, .0215): P([(x - .0095, -.021), (x + .0095, -.021), (x + .0095, .0), (x - .0095, .0)], "ffd77a", 5); line([(x, -.021), (x, 0)], .0011, "6a3a2c", 6); line([(x - .0095, -.0105), (x + .0095, -.0105)], .0011, "6a3a2c", 6)
    P([(-.0085, -.03), (.0085, -.03), (.0085, .0), (-.0085, .0)], "2f7a78", 5); P([(-.006, -.018), (.006, -.018), (.006, -.004), (-.006, -.004)], "ffe39a", 6); line([(0, -.03), (0, 0)], .001, "24405a", 7)
    P([(-.018, -.03), (.018, -.03), (.03, -.043), (-.028, -.043)], lambda p: cmix("54607a", "e0a860", ss(.012, .024, p.z)), 4)
    for x in (-.038, .038): b.disc(x, -.006, .0042, "f07a3c", on(6), ry=.0055); b.disc(x, -.0055, .0022, "ffdc88", on(7), ry=.0034)
def card_bridge(b, P, on, line):
    cloud(b, on, -.036, .031, 1)
    P([(-.069, .012), (-.04, .024), (-.01, .014), (.024, .027), (.069, .013), (.069, -.044), (-.069, -.044)], blot("5a8a78", "86ad84"), 1)
    P([(-.069, -.012), (.069, -.012), (.069, -.044), (-.069, -.044)], lambda p: cmix("3f8a9a", "8fc4bc", ss(-.2, .4, nz((p.x, p.y, p.z * 4), 40))), 2)
    P([(-.069, -.006), (-.05, -.008), (-.04, -.024), (-.052, -.044), (-.069, -.044)], blot("5a8a48", "8ab05a"), 3); P([(.069, -.004), (.05, -.007), (.042, -.022), (.05, -.044), (.069, -.044)], blot("5a8a48", "8ab05a"), 3)
    arc = lambda r, y: [(-.052 + .104 * i / 12, y + r * math.sin(PI * i / 12)) for i in range(13)]
    P(arc(.02, -.006) + arc(.018, -.0125)[::-1], blot("b8402f", "d8603c"), 5); line(arc(.021, .004), .0026, "a83428", 6)
    for i in range(1, 12, 2): x, y = arc(.02, -.006)[i]; line([(x, y - .001), (x, y + .0105)], .0019, "a83428", 6)
    for x in (-.026, .026): line([(x, .004), (x, -.022)], .0036, "8a3428", 4)
    P([(-.034, -.024), (-.02, -.029), (0, -.0305), (.02, -.029), (.034, -.024), (.02, -.026), (0, -.0275), (-.02, -.026)], "c8705a", 4)
    for x, y, r in ((-.059, .03, .013), (-.046, .036, .009), (-.066, .02, .009)): b.disc(x, y, r, blot("e8824a", "f2b25a"), on(6), ry=r * .75) if x + r < .069 and x - r > -.069 and y + r * .75 < .044 else b.disc(max(-.06, x), min(.034, y), .009, blot("e8824a", "f2b25a"), on(6), ry=.0085)
    for i in range(6): b.disc(-.03 + i * .012, -.034 + .005 * math.sin(i * 2), .0014, "f2a04a", on(6), ry=.0009, n=6)
def card_light(b, P, on, line):
    P([(.03, .024), (-.069, .044), (-.069, .012)], lambda p: cmix("fbe8a8", "4a6a94", ss(.02, -.06, p.x)), 1)
    for x, y in ((.05, .036), (.06, .02), (.01, .037), (-.02, .008)): b.disc(x, y, .0011, "f8f0d0", on(1), n=6)
    P([(-.069, -.006), (.069, -.007), (.069, -.044), (-.069, -.044)], lambda p: cmix("1f3f66", "3f7a94", ss(-.25, .35, nz((p.x, p.y, p.z * 5), 36))), 2)
    for x, y, w in ((-.05, -.014, .016), (-.02, -.021, .02), (-.056, -.029, .018), (-.01, -.036, .024), (-.03, -.0095, .01)): line([(x, y), (x + w * .4, y + .0014), (x + w, y)], .0015, "a8d0cc", 3, taper=True)
    P([(.006, -.024), (.016, -.012), (.03, -.006), (.055, -.005), (.069, -.01), (.069, -.044), (.012, -.044)], blot("3a4a58", "5a6a66"), 4)
    P([(.0225, -.007), (.0375, -.007), (.0345, .018), (.0255, .018)], "f4ead4", 5)
    for y in (-.002, .009): P([(.0235 + y * .1, y - .003), (.0365 - y * .1, y - .003), (.0358 - y * .1, y + .003), (.0242 + y * .1, y + .003)], "c8402f", 6)
    P([(.0265, .02), (.0335, .02), (.0335, .0275), (.0265, .0275)], "ffe28a", 6); P([(.0235, .018), (.0365, .018), (.0365, .0202), (.0235, .0202)], "3a3040", 7); P([(.0245, .027), (.0355, .027), (.03, .0335)], "c8402f", 7)
    P([(-.046, -.0125), (-.026, -.0125), (-.03, -.0175), (-.043, -.0175)], "6a4030", 5); P([(-.036, -.011), (-.036, .008), (-.024, -.01)], "f4e8d0", 5)
def card_town(b, P, on, line):
    cloud(b, on, .042, .03, 1, "f8dcc0"); cloud(b, on, -.05, .024, 1, "f8dcc0", .8)
    P([(-.069, .0), (-.045, .01), (-.02, .002), (.025, .006), (.069, -.002), (.069, -.044), (-.069, -.044)], blot("6a8a8c", "8aa694"), 1)
    for x, w, h, c, r in ((-.056, .024, .02, "e0c090", "8a4a38"), (-.03, .022, .026, "c89878", "3f5a78"), (.034, .024, .024, "ead0a0", "4a6a60"), (.058, .02, .018, "d0a080", "8a4a38")):
        P([(x - w / 2, -.028), (x + w / 2, -.028), (x + w / 2, -.028 + h), (x - w / 2, -.028 + h)], c, 3); P([(x - w / 2 - .003, -.029 + h), (x + w / 2 + .003, -.029 + h), (x + w / 2 - .003, -.02 + h), (x - w / 2 + .003, -.02 + h)], r, 4)
        for s in (-1, 1): P([(x + s * .0055 - .0025, -.017), (x + s * .0055 + .0025, -.017), (x + s * .0055 + .0025, -.01), (x + s * .0055 - .0025, -.01)], "5a4a50", 4)
    for y, w, c in ((-.028, .03, "b87a50"), (-.008, .025, "e8c890"), (.0085, .019, "b87a50"), (.022, .012, "e8c890")):       # the tower: a little crooked, as it is
        dx = .0016 * math.sin(y * 300); P([(dx - w / 2, y), (dx + w / 2, y), (dx + w / 2, y + .015), (dx - w / 2, y + .015)], c, 4)
        P([(dx - w / 2 - .004, y + .0125), (dx + w / 2 + .004, y + .013), (dx + w / 2 - .002, y + .019), (dx - w / 2 + .002, y + .0185)], "3f5a78", 5)
        for s in ((-1, 1) if w > .015 else (0,)): P([(dx + s * w * .25 - .002, y + .004), (dx + s * w * .25 + .002, y + .004), (dx + s * w * .25 + .002, y + .0095), (dx + s * w * .25 - .002, y + .0095)], "fff0b8", 6)
    P([(-.069, -.0285), (.069, -.028), (.069, -.044), (-.069, -.044)], blot("b8a890", "d0c0a0"), 5); line([(-.069, -.036), (.069, -.0355)], .0014, "f8f0dc", 6)
for name, draw, sky in (("postcard", card_mountains, ("f8dcb0", "6fb4cc")), ("postcard_ferry", card_ferry, ("f8b888", "e89a88")), ("postcard_shop", card_shop, ("35608a", "1f3560")),
                        ("postcard_bridge", card_bridge, ("f4e0b8", "9cc8cc")), ("postcard_light", card_light, ("6a8aa8", "2f4f80")), ("postcard_town", card_town, ("f8e0b8", "a8c8c8"))):
    variant(name, card_of, draw, sky, limit=6000, paper=True)

@prop
def letter(b):
    W, D = .17, .115
    paper_flat(b, W, D, .006, "f2e2bc", curl=.008, th=.008)
    t = lambda k: top(.0106 + k * .0004)
    b.poly([(-W / 2 + .003, D / 2 - .004), (W / 2 - .003, D / 2 - .004), (0, -.008)], "e2c890", t(0), maxe=.012)
    for s in (-1, 1): b.stroke([(s * (W / 2 - .004), D / 2 - .004), (0, -.008)], .0026, "a8875a", t(1))
    for s in (-1, 1): b.stroke([(s * (W / 2 - .004), -D / 2 + .004), (s * .016, -.002)], .0022, "b8986a", t(1))
    b.lathe([(0,0),(.016,0),(.018,.002),(.016,.004),(.014,.005),(.012,.003),(0,.003)],"ab262b",(0,-.008,.011),seg=40)
    b.text("文", .019, "f8d0a0", top(.0146), 0, -.008, font="YujiBoku-Regular.ttf")
    for k in range(3):
        b.stroke([(.038,-.039+k*.004),(.054,-.035+k*.004),(.075,-.04+k*.004)],.0009,"654036",t(5))
    b.rect(.064, -.036, .022, .028, "4a86a0", t(1)); b.disc(.064, -.034, .007, "f8d060", t(2))

@prop(limit=8000, paper=True)
def fax(b):
    W = .16
    def f(u, v):
        y = (v - .5) * .24
        curl = max(0, v - .8) / .2
        z = .004 + .028 * (1 - math.cos(curl * 2.6)) if v > .8 else .004
        yy = y - (curl * .048 - .022 * math.sin(curl * 2.6)) if v > .8 else y
        if v < .02: yy += .0035 * abs(math.sin(u * 47)) + .002 * math.sin(u * 9)          # torn off against the machine
        return V(((u - .5) * W, yy, z + .004 * math.sin(v * 7) * (v < .8)))
    b.slab(f, 40, 40, lambda p: cmix("f2ead6", "f9f4e6", ss(-.3, .4, nz(p, 22))), .0035)
    on = lambda k: lambda u, v: f(u / W + .5, v / .24 + .5) + V((0, 0, .0024 + k * .0003))
    ink = "2b2a38"; hand = "YujiBoku-Regular.ttf"
    b.text("夜中マート 本社", .0172, ink, on(1), 0, .0605); b.stroke([(-.068, .047), (0, .0474), (.068, .047)], .0022, ink, on(0)); b.stroke([(-.068, .0435), (.068, .0437)], .0008, ink, on(0))
    b.text("ゼロ号店 御中", .0192, ink, on(1), 0, .0245)
    for k, words in enumerate(("本社より", "お知らせします。", "ご確認ください。")): b.text(words, .0165, ink, on(1), (-.036, 0, 0)[k], -.006 - k * .024)
    b.disc(.046, -.0895, .0205, "c0342a", on(1), n=36); b.disc(.046, -.0895, .018, "f4ecda", on(2), n=36); b.text("本社", .0168, "c0342a", on(3), .046, -.0895)
    for k, y in enumerate((.036, .007, -.018, -.0665)): b.stroke([(-.078, y), (.078, y + .0004)], .0007, "d8ceb8", on(0), maxe=.03)       # the machine drags a little

@prop
def notebook(b):
    W, D = .12, .16
    b.box((W, D, .016), "f4ecd8", (.002, 0, .0125), r=.002, cell=.012)
    for z, c in ((.002, "2f6a78"), (.023, "3f8f94")): b.box((W + .006, D + .006, .0045), c, (0, 0, z + .0005), r=.002, cell=.012)
    b.box((.012, D + .006, .027), "29505a", (-W / 2 - .001, 0, .0128), r=.006)
    for k in range(9): b.tube([(-W / 2 - .008, -.066 + k * .0165, .012), (-W / 2 - .006, -.066 + k * .0165, .03), (-W / 2 + .012, -.066 + k * .0165, .028)], .0022, "d8d2c4", n=6)
    t = lambda k: top(.0262 + k * .0004)
    b.rect(.008, .025, .072, .052, "f6ecd2", t(0)); b.text("ノート", .019, "2f3a46", t(1), .008, .03)
    b.stroke([(-.022, .011), (.038, .011)], .002, "c8382c", t(1))
    b.rect(.042, 0, .007, D + .007, "e8a040", t(2))
    # pencil
    b.tube([(-.03, -.092, .0075), (.05, -.098, .0075)], .0072, "f2b830", n=6)
    b.tube([(.05, -.098, .0075), (.068, -.0994, .0075)], [.0072, .0008], "e8c890", n=6)
    b.tube([(-.03, -.092, .0075), (-.045, -.0909, .0075)], .0078, "e87a80", n=8)

@prop
def comb(b):
    wood = lambda p: cmix("a8602c", "d89a52", ss(-.3, .4, nz((p.x * .3, p.y, p.z), 80)))
    W = .13
    pts = [(-W / 2, .026), (W / 2, .026), (W / 2, .048), (W * .36, .062), (W * .17, .069), (0, .071), (-W * .17, .069), (-W * .36, .062), (-W / 2, .048)]
    b.prism(pts, .016, wood, bevel=.12, cell=.015)
    for i in range(12):
        x = -W / 2 + .007 + i * (W - .014) / 11; e = i in (0, 11)
        b.box((.0105 if e else .0056, .011, .032), wood, (x, 0, .016), r=.0026)
    for k in range(5):
        a = k * TAU / 5 + PI / 2; b.disc(math.cos(a) * .008, .047 + math.sin(a) * .008, .0055, "f8d0c8", front(-.0086 - k * .00005), maxe=.008, n=10)
    b.disc(0, .047, .0036, "f2b830", front(-.0092), maxe=.008, n=8)
    for s in (-1, 1): b.stroke([(s * .022, .042), (s * .04, .047), (s * .052, .038)], .003, "5a8a44", front(-.0088), taper=True)

@prop
def soap(b):
    # a new bar in its paper band, as it lies in the shop
    b.box((.126, .08, .04), lambda p: cmix("f7b0bc", "fbd0d4", ss(-.2, .4, nz(p, 30))), (0, 0, .021), r=.018, cell=.008)
    b.box((.074, .084, .044), lambda p: cmix("f3e4c4", "fbf1da", ss(-.3, .4, nz(p, 40))), (0, 0, .022), r=.014, cell=.008)
    t = top(.0444)
    for s in (-1, 1): b.stroke([(s * .031, -.027), (s * .031, 0), (s * .031, .027)], .0028, "b8453c", t)
    b.text("石けん", .02, "9a3a50", top(.045), 0, 0)

@prop
def bell(b):
    brass = lambda p: cmix("b8802a", "f2c450", ss(-.3, .5, nz(p, 40)))
    b.lathe([(0, .025), (.04, .022), (.052, .014, "8a5a24"), (.058, .014), (.056, .024, brass), (.047, .034), (.04, .06), (.032, .083), (.018, .095), (.009, .099), (0, .1)], "6a4420", seg=40)
    b.ball(.0135, "a87428", (.004, -.012, .014), seg=16)
    b.tube([(.014 * math.cos(a), 0, .112 + .014 * math.sin(a)) for a in (i * TAU / 10 for i in range(10))], .005, brass, closed=True)
    for z, r in ((.04, .0448),): b.rect(0, z, TAU * r, .004, "8a5a24", cyl(r * 1.02), maxe=.008)
    # red cord and tassel
    b.tube([(0, 0, .125), (.002, 0, .148), (.026, 0, .15), (.03, 0, .12)], .0035, "c8382c")
    b.ball(.009, "c8382c", (.03, 0, .12), seg=10)
    for k in range(7): a = k * TAU / 7; b.tube([(.03, 0, .117), (.03 + .009 * math.cos(a), .009 * math.sin(a), .085)], [.0034, .0026], "c8382c", n=5)

@prop
def seeds(b):
    b.push((0, 0, .001), (-10, 0, 0))
    b.box((.09, .012, .126), lambda p: "e8d2a0", (0, 0, .063), r=.004, cell=.007, deform=lambda p: V((p.x, p.y * (1 + .7 * math.cos(p.x * 30) * math.cos(p.z * 22)), p.z)))
    b.box((.09, .008, .014), "c8a870", (0, 0, .131), r=.002, deform=lambda p: p + V((0, 0, .002 * math.sin(p.x * 600))))
    on = lambda k: front(-.0112 - k * .0003)
    b.rect(0, .062, .074, .09, "bfe0e0", on(0)); b.rect(0, .114, .082, .022, "4f7a4b", on(1)); b.text("花のたね", .0145, "fdf6e4", on(2), 0, .114)
    b.stroke([(.0, .022), (.003, .045), (0, .066)], .0045, "4f8a3c", on(1))
    for s in (-1, 1): b.poly([(.002, .036), (s * .026, .05), (s * .028, .036), (s * .012, .03)], "5a9a44", on(2))
    for k in range(8): a = k * TAU / 8; b.disc(math.cos(a) * .014, .072 + math.sin(a) * .014, .0095, "f2803c" if k % 2 else "f8a848", on(2 + k % 2), maxe=.01, n=10)
    b.disc(0, .072, .0095, "8a4a24", on(5))
    b.pop()
    for k in range(6): b.ball((.0065, .0045, .0035), "5a3a22", (.03 + (k % 3) * .011, -.028 - (k // 3) * .012 - (k % 2) * .004, .0035), (0, 0, k * 50), seg=8)

@prop(limit=0)
def towel(b):
    white, blue, red = "f8f2e4", "3f86b4", "c8382c"
    cuts = (.06, .2, .235, .26, .46, .6, .635, .66)
    tone = lambda t: blue if .06 < t < .2 or .46 < t < .6 else red if .235 < t < .26 or .635 < t < .66 else white
    for z, dx, dy in ((.0165, 0, 0), (.0485, .003, .002)):
        cloth(b, lambda t: V((dx + (t - .5) * .2, dy, z)), .13, .031, (0, 1, 0), cuts, tone, wide=12)
    b.text("ゆ", .03, "c8382c", top(.0658), .067, 0, font="YujiBoku-Regular.ttf")

@prop
def tape(b):
    R, r, H = .055, .028, .046
    craft = lambda p: cmix("b8853e", "dcae62", ss(-.3, .5, nz(p, 40)))
    b.lathe([(r, 0), (R - .003, 0), (R, .003), (R, H - .003), (R - .003, H), (r, H, "b89870"), (r, 0)], craft, seg=48)
    b.lathe([(r + .007, H + .0002), (r + .006, H + .0016), (r, H + .0016), (r, H + .0002), (r + .007, H + .0002)], "f3e3c3", seg=48)
    for q in (.040, .046, .051):
        b.tube([(q * math.cos(a), q * math.sin(a), H + .0006) for a in (i * TAU / 24 for i in range(24))], .0008, "a06e2e", n=4, res=2, closed=True)
    def strip(u, v):
        a = -PI / 2 + u * .9; rr = R + .001 + max(0, u - .4) * .075
        return V((math.cos(a) * rr, math.sin(a) * rr, v * H))
    b.slab(strip, 18, 5, "e8c078", .0025)

@prop
def needle_kit(b):
    b.lathe([(0, 0), (.05, 0), (.055, .006), (.055, .024), (.05, .03), (0, .028)], "3f6a94", seg=32, deform=lambda p: V((p.x * 1.2, p.y, p.z)))
    b.ball((.053, .047, .033), lambda p: cmix("d8402c", "f06a48", ss(-.2, .4, nz(p, 50))), (-.004, 0, .034), seg=32, deform=lambda p: V((p.x, p.y, max(p.z, -.008))) * (1 - .05 * abs(math.sin(math.atan2(p.y, p.x) * 3)) ** .3 + .05))
    for x, y, c, l in ((-.02, -.008, "f2c14e", .055), (.012, .01, "f8f4ea", .065), (-.002, .016, "5a9a8a", .048), (.022, -.012, "7a5a9a", .042)):
        p0 = V((x, y, .058)); p1 = p0 + V((x * .8, y * .8, l)); b.tube([p0, p1], .0026, "c8ccd4", n=6); b.ball(.0085, c, p1, seg=12)
    # spools of thread beside it
    for k, (x, y, c) in enumerate(((.082, -.012, "3f8f94"), (.075, .03, "f2a82a"))):
        b.lathe([(0, 0), (.019, 0), (.019, .006, c), (.016, .008), (.016, .034), (.019, .036, "c99158"), (.019, .042), (0, .042)], "c99158", (x, y, 0), seg=20)
        for z in range(3): b.tube([(x + .0163 * math.cos(a), y + .0163 * math.sin(a), .013 + z * .008) for a in (i * TAU / 10 for i in range(10))], .0011, "f8f4ea", n=4, res=2, closed=True)

# ---------------------------------------------------------------- tools and story
@prop
def shop_bag(b):
    kraft = lambda p: cmix("c9955a", "e0b478", ss(-.3, .4, nz(p, 22)))
    W, D, H = .2, .12, .23
    def crease(p):
        z = p.z + H / 2; k = 1 + .05 * math.sin(z * 30) * .5 + .03 * nz(p, 30)
        pinch = 1 - .5 * ss(H * .65, H, z) * (1 - abs(p.x) / (W / 2)) * 0
        return V((p.x * (1 - .06 * (1 - z / H)), p.y * k * (1 - .35 * ss(H * .72, H, z)), p.z))
    b.box((W, D, H), kraft, (0, 0, H / 2), r=.008, cell=.016, deform=crease)
    for i in range(10):
        x = -W / 2 + W * (i + .5) / 10; b.prism([(x - .01, H - .006), (x + .01, H - .006), (x, H + .014)], .014, kraft, bevel=.2)
    for y in (-1, 1): b.tube([(-.045, y * .038, H - .01), (-.035, y * .046, H + .055), (.035, y * .046, H + .055), (.045, y * .038, H - .01)], .0055, "8a5a32", res=8)
    b.tube([(.01, .0, H - .03), (.02, 0, H + .06), (.048, 0, H + .1)], [.013, .012, .011], "5a9a44"); b.ball((.03, .012, .018), "6aaa4a", (.06, 0, H + .105), (0, -30, 0), seg=10)
    on = lambda k: front(-D / 2 - .0038 - k * .0004)
    b.disc(0, .1, .043, "f6ecd2", on(0))
    b.text("夜中", .03, "b8302c", on(1), 0, .112, font="YujiBoku-Regular.ttf"); b.text("マート", .019, "2f4673", on(1), 0, .08)

@prop
def tray(b):
    wood = lambda p: cmix("8a3c24", "b8603a", ss(-.3, .4, nz((p.x * .3, p.y, p.z), 50)))
    W, D = .34, .25
    b.box((W, D, .01), wood, (0, 0, .005), r=.004, cell=.018)
    for s in (-1, 1):
        b.box((W, .016, .028), "5a2620", (0, s * (D / 2 - .008), .014), r=.007)
        b.box((.016, D, .028), "5a2620", (s * (W / 2 - .008), 0, .014), r=.007)
        b.tube([(s * (W / 2 - .006), -.05, .026), (s * (W / 2 + .018), -.035, .036), (s * (W / 2 + .018), .035, .036), (s * (W / 2 - .006), .05, .026)], .0065, "d9a441", res=6)
    t = top(.0106)
    b.disc(0, 0, .072, "d89a52", t, maxe=.012)
    b.disc(0, 0, .062, "a84a2c", top(.011), maxe=.012)
    b.poly([(-.046, -.012), (-.012, .032), (.006, .004), (.022, .018), (.046, -.012)], "f3d9a0", top(.0115)); b.disc(.028, .032, .009, "f3d9a0", top(.0115))

def coin_disc(b, x, y, z, r, th, gold=True, hole=False, rot=(0, 0, 0), seg=22):
    c = "e8b83c" if gold else "c8ccd2"; dk = "a87420" if gold else "8a9098"
    b.push((x, y, z), rot)
    b.lathe([(r * .25 if hole else 0, 0), (r - th * .3, 0), (r, th * .3), (r, th * .7), (r - th * .3, th), (r * .86, th, dk), (r * .8, th * .7, c), (r * .25 if hole else 0, th * .75)] + ([(r * .25, 0)] if hole else []), c, seg=seg, exact=True)
    b.pop()

@prop
def coin(b):
    r = .025
    coin_disc(b, 0, 0, 0, r, .008, seg=56)
    z = .0064
    b.disc(0, 0, r * .28, "8a5c18", top(z), maxe=.01)
    for k in range(4):
        a = k * PI / 2 + PI / 2; b.disc(math.cos(a) * r * .54, math.sin(a) * r * .54, r * .13, "a87420", top(z + .0002), maxe=.01, n=10)
    b.disc(0, 0, r * .12, "f8e0a0", top(z + .0005), maxe=.01)

@prop
def till_coins(b):
    for i, (x, y, n, g, r) in enumerate(((-.04, .008, 6, True, .024), (.012, .02, 9, False, .022), (.055, -.008, 4, True, .026))):
        for k in range(n): coin_disc(b, x + .002 * math.sin(k * 2.3 + i), y + .002 * math.cos(k * 1.7), k * .0075, r, .0075, g, seg=14)
        top_z = n * .0075 - .0013
        b.disc(x, y, r * .3, "8a5c18" if g else "6a7078", top(top_z + .0002), maxe=.02)
    for x, y, g, rz in ((-.02, -.036, False, 8), (.028, -.04, True, -5), (-.062, -.026, True, 0)):
        coin_disc(b, x, y, 0, .022, .007, g, g and x > 0, seg=16)
        b.disc(x, y, .006, "8a5c18" if g else "6a7078", top(.0066), maxe=.02)

def leaf_shape(u, v, L, W, z=0, cup=.3):
    w = math.sin(PI * min(.96, v * .9 + .05)) ** .7 * (1 - .35 * v * v) * W
    x = (u - .5) * w
    return V((x, (v - .5) * L, z + abs(x) * cup + .012 * v * v))
def leaf_colour(L, W, base="5d9a4a"):
    def c(p):
        t = p.y / L + .5
        d = min(abs(p.x), *[abs((t - k) * L - abs(p.x) * .8) * .9 for k in (.15, .32, .49, .66)])
        return cmix("d8d878", cmix(base, "9ab840", ss(-.2, .5, nz(p, 30))), ss(.0014, .0042, d))
    return c

@prop
def leaf(b):
    L, W = .14, .085
    b.slab(lambda u, v: leaf_shape(u, v, L, W, .006), 26, 34, leaf_colour(L, W), .004)
    b.tube([(0, -L / 2 + .004, .006), (.004, -L / 2 - .022, .01), (.012, -L / 2 - .038, .006)], [.004, .0028], "7a8a38")

@prop
def leaf_umbrella(b):
    R = .1
    def f(u, v):
        a = u * TAU; r = v * R * (1 + .07 * abs(math.sin(a * 5))) * (1 + .16 * max(0, math.cos(a)) ** 6)
        return V((math.cos(a) * r, math.sin(a) * r, .215 - .06 * v * v + .006 * math.sin(a * 10) * v))
    def c(p):
        a = math.atan2(p.y, p.x); r = math.hypot(p.x, p.y)
        d = abs((a / (TAU / 9) + .5) % 1 - .5) * (TAU / 9) * r
        return cmix("d8d878", cmix("4f8a3e", "8ab040", ss(-.2, .5, nz(p, 25))), ss(.001, .0042, d))
    b.slab(f, 108, 14, c, .0055)
    b.tube([(0, 0, .222), (0, 0, .15), (-.006, 0, .09), (.004, 0, .035), (.018, 0, .008), (.038, 0, .012), (.04, 0, .03)], [.0062, .0062, .0066, .007, .007, .007, .006], "8a9a3c", n=10)
    b.ball(.009, "8a9a3c", (0, 0, .221), seg=10)
    b.ball((.008, .008, .013), "bfe8f0", (-.086, -.06, .14), seg=12)

@prop(limit=6500, paper=True)
def map_sketch(b):
    # drawn by a paw that had held a brush twice before
    W, D = .24, .18
    def f(u, v):
        x, y = (u - .5) * W, (v - .5) * D
        return V((x, y, .006 + .006 * abs(math.sin(u * PI * 2)) + .014 * ss(.85, 1, u) * ss(.8, 1, 1 - v)))
    b.slab(f, 42, 30, lambda p: cmix(cmix("eeddb0", "dcc490", ss(-.1, .5, nz(p, 22))), "b89660", .7 * ss(.083, .09, max(abs(p.y), abs(p.x) * .75))), .0035)
    on = lambda k: lambda u, v: f(u / W + .5, v / D + .5) + V((0, 0, .0024 + k * .0003))
    ink, red, blue, green = "3a2a26", "b8302c", "4a7a9a", "4a6a44"
    def brush(pts, w, c, k):          # swells and thins, wanders a little
        P = [V(q) for q in pts]; path = []
        for a, z in zip(P, P[1:]): path += [a.lerp(z, i / 3) for i in range(3)]
        path.append(P[-1]); L = []; Q = []
        for i, q in enumerate(path):
            d = (path[min(len(path) - 1, i + 1)] - path[max(0, i - 1)]).normalized(); n = V((-d.y, d.x)); t = i / (len(path) - 1)
            h = w * .5 * (.55 + .6 * math.sin(PI * min(1, t * .9 + .12)) + .22 * math.sin(i * 2.7 + pts[0][0] * 90)); m = n * .0011 * math.sin(i * 1.9 + pts[0][1] * 70); L.append(tuple(q + m + n * h)); Q.append(tuple(q + m - n * h))
        for i in range(len(path) - 1): b.poly([L[i], Q[i], Q[i + 1], L[i + 1]], c, on(k), maxe=.012)
    for off, w in ((0, .0062), (.013, .0036)): brush([(-.112, .02 + off), (-.09, .034 + off), (-.066, .026 + off), (-.04, .008 + off), (-.018, .008 + off * .8), (-.002, -.006 + off * .6), (.03, -.004 + off * .5), (.066, -.022 + off * .5), (.112, -.018 + off)], w, blue, 1)
    path = [(-.088, -.056), (-.066, -.05), (-.054, -.03), (-.036, -.022), (-.014, -.02), (-.01, .004), (-.006, .028), (.016, .04), (.04, .038), (.062, .05)]
    for i in range(len(path) - 1): a, c = V(path[i]), V(path[i + 1]); brush([tuple(a.lerp(c, .1)), tuple(a.lerp(c, .72))], .0052, red, 4)
    brush([(.066, .038), (.076, .05), (.09, .064)], .0068, red, 5); brush([(.09, .04), (.078, .052), (.066, .066)], .0068, red, 5)
    for x, y, h in ((-.08, .062, .022), (-.06, .054, .018), (-.098, .056, .017), (.05, -.05, .02), (.072, -.056, .024), (.092, -.046, .018), (.03, .066, .016)):      # trees: a stalk and three slaps
        brush([(x, y - h * .5), (x + .001, y + h * .1)], .0026, ink, 2)
        for k in range(3): brush([(x - h * (.42 - k * .11), y + h * (-.05 + k * .24)), (x, y + h * (.12 + k * .24)), (x + h * (.42 - k * .11), y + h * (-.07 + k * .24))], .0052, green, 3)
    # the shop: a roof on a roof on a roof
    for k, w in enumerate((.017, .0125, .008)):
        y = -.068 + k * .0165; brush([(-.092 - w, y + .010), (-.092, y + .0168), (-.092 + w, y + .0095)], .0034, ink, 3)
        for s in (-1, 1): brush([(-.092 + s * w * .72, y + .01), (-.092 + s * w * .7, y - .001)], .0024, ink, 2)
    brush([(-.106, -.07), (-.078, -.0705)], .003, ink, 2); b.disc(-.092, -.0635, .0032, "e0a040", on(3), n=9)
    for y in (.0, .012): brush([(-.024, -.007 + y * 1.1), (-.01, -.001 + y * 1.1), (.006, -.006 + y * 1.1)], .003, ink, 5)      # the bridge
    for x in (-.02, -.01, .001): brush([(x, -.006), (x, .009)], .0022, ink, 5)
    b.text("はし", .0215, ink, on(3), .029, .0185, font="YuseiMagic-Regular.ttf"); b.text("みせ", .0205, ink, on(3), -.05, -.0695, font="YuseiMagic-Regular.ttf")
    for x, y, r in ((.1, -.074, .0045),): b.disc(x, y, r, red, on(3), n=12); [b.disc(x + r * 1.5 * math.cos(a), y + r * 1.5 * math.sin(a), r * .45, red, on(3), n=8) for a in (.5, 1.2, 1.95, 2.65)]      # signed

@prop
def locker_tag(b):
    b.box((.062, .014, .082), lambda p: cmix("d8a840", "f0c860", ss(-.2, .4, nz(p, 60))), (0, 0, .041), r=.006, cell=.0045)
    on = front(-.0076)
    b.disc(0, .068, .0068, "2a2024", on)
    b.text("6", .040, "3a2a20", front(-.008), 0, .034, font="DelaGothicOne-Regular.ttf")
    b.stroke([(-.023, .012), (.023, .012)], .0028, "8a6420", on)
    b.tube([(0, -.012, .068), (-.014, -.006, .092), (-.004, .004, .118), (.016, .004, .11), (.012, .012, .086), (0, .011, .068)], .0036, "c8382c", res=8)

@prop
def key(b):
    brass = lambda p: cmix("a8782a", "e8bc50", ss(-.3, .5, nz(p, 70)))
    b.tube([(-.036 + .022 * math.cos(a), .022 * math.sin(a), .007) for a in (i * TAU / 14 for i in range(14))], .0065, brass, closed=True, n=10)
    b.tube([(-.014, 0, .007), (.062, 0, .007)], .0062, brass, n=10)
    b.ball((.006, .011, .0085), brass, (-.008, 0, .0075), seg=12)
    for x, l in ((.038, .02), (.056, .026)):
        b.box((.009, l, .0085), brass, (x, -l / 2 - .002, .007), r=.003)
    b.tube([(-.056, .002, .007), (-.076, .018, .006), (-.09, .004, .005), (-.086, -.02, .005)], .0028, "c8382c")
    b.box((.026, .034, .006), "f3e3c3", (-.086, -.034, .004), (0, 0, -12), r=.002)
    b.disc(-.086, -.034, .007, "c8382c", top(.0074))

@prop
def photo(b):
    b.push((0, 0, .002), (-14, 0, 0))
    b.box((.108, .006, .132), "f6f1e2", (0, 0, .066), r=.002, cell=.01)
    on = lambda k: front(-.0036 - k * .00035)
    b.rect(0, .078, .09, .09, lambda p: cmix("8a6a50", "d8b890", ss(.05, .11, p.z)), on(0), maxe=.007)
    b.poly([(-.045, .033), (-.045, .074), (-.02, .09), (.008, .07), (.045, .086), (.045, .033)], "7a5c48", on(1), maxe=.008)
    b.disc(.023,.105,.011,"fff1bd",on(2))
    for z,w in ((.05,.076),(.082,.049)):
        b.rect(0,z+.01,w,.024,"5a3b30",on(3))
        b.poly([(-w*.6,z+.019),(w*.6,z+.019),(w*.39,z+.03),(-w*.39,z+.03)],"392b2c",on(4))
        for x in (-.34,-.16,.16,.34):
            b.rect(x*w,z+.01,w*.14,.013,"ffd494",on(5))
    b.rect(0,.053,.015,.029,"eaac6c",on(5))
    b.rect(0,.053,.0018,.029,"543727",on(6))
    b.rect(0,.074,.071,.016,"fce1ac",on(6))
    b.text("夜中マート",.0128,"623533",on(7),0,.074)
    for x in (-.035,.035):
        b.disc(x,.058,.004,"b2552d",on(7),ry=.006)
        b.stroke([(x,.034),(x*.95,.039)],.004,"e2a766",on(7))

    b.text("なつ", .014, "6a5a50", on(1), .022, .017, font="YuseiMagic-Regular.ttf")
    b.pop()


@prop
def stamp(b):
    wood = lambda p: cmix("b07438", "d8a262", ss(-.3, .4, nz((p.x, p.y, p.z * .2), 90)))
    b.lathe([(0, 0), (.032, 0, "b8302c"), (.033, .009, wood), (.033, .013), (.03, .022), (.031, .04), (.022, .047), (.014, .062), (.016, .075), (.026, .09), (.028, .103), (.02, .115), (0, .118)], "8a2420", seg=36)
    on = cyl(.0316)
    b.disc(0, .031, .0105, "b8302c", on); b.text("印", .013, "f8e0c0", cyl(.0326), 0, .031, font="YujiBoku-Regular.ttf")

def rod(b, p0, p1, r, c, n=16): b.tube([p0, p1], r, c, n=n, res=4)
def roller(b, x0, x1, y, z, r):
    rod(b, (x0, y, z), (x1, y, z), r, lambda p: cmix("eeddb0", "d9c294", ss(0, .4, nz(p, 30))))
    for s, x in ((-1, x0), (1, x1)):
        rod(b, (x, y, z), (x + s * .012, y, z), r * 1.14, "2f4673"); rod(b, (x + s * .012, y, z), (x + s * .03, y, z), r * .5, "54382f"); b.ball(r * .72, "d9a441", (x + s * .034, y, z), seg=14)

@prop
def scroll_rolled(b):
    roller(b, -.1, .1, 0, .028, .028)
    for x in (-.012, .012): b.lathe([(.0285, -.005), (.0305, -.004), (.0305, .004), (.0285, .005)], "c8382c", (x, 0, .028), (0, 90, 0), seg=28)
    b.tube([(0, -.03, .03), (.018, -.042, .012), (.03, -.05, .005)], .0032, "c8382c"); b.tube([(0, -.03, .03), (-.014, -.044, .014), (-.016, -.056, .005)], .0032, "c8382c")
    b.rect(.052, .0, .022, .05, "c8382c", lambda u, v: V((u, -math.cos(v / .029) * .0292, .028 + math.sin(v / .029) * .0292)), maxe=.006)

@prop
def scroll_open(b):
    W, D = .26, .17
    b.slab(lambda u, v: V(((u - .5) * W, (v - .5) * D, .006 + .003 * math.sin(u * 9) * v)), 40, 26, lambda p: "f6ecd2" if abs(p.y) < .064 else "3f6a78", .004)
    for y in (D / 2 + .012, -D / 2 - .012): roller(b, -.14, .14, y, .015, .0145)
    on = lambda k: lambda u, v: V((u, v, .0112 + k * .0004))
    ink = "2a2028"
    b.stroke([(-.1, -.044), (-.078, -.006), (-.06, -.02), (-.042, .014), (-.02, -.016), (.0, -.044)], .0062, ink, on(0), maxe=.007)
    b.disc(-.03, .034, .013, "c8382c", on(1));
    for i, t in enumerate(("十四の夜", "雨と灯り")): b.text(t, .0135, ink, on(1), .09 - i * .026, .004, font="YujiBoku-Regular.ttf", vertical=True)
    # an ink yokai portrait
    b.disc(.02, -.006, .02, ink, on(1), ry=.026); b.disc(.013, .003, .0062, "f6ecd2", on(2)); b.disc(.029, .003, .0062, "f6ecd2", on(2))
    for x in (.013, .029): b.disc(x, .002, .0028, ink, on(3), maxe=.01)
    for s in (-1, 1): b.poly([(.02 + s * .008, .016), (.02 + s * .022, .032), (.02 + s * .019, .008)], ink, on(2))
    b.rect(-.096, .042, .016, .016, "c8382c", on(1))

@prop
def brush(b):
    bam = lambda p: cmix("b8853e", "e0b86a", ss(-.3, .4, nz((p.x * .2, p.y, p.z), 80)))
    rod(b, (-.07, 0, .012), (.095, 0, .012), .0085, bam, 12)
    for x in (-.03, .045): rod(b, (x, 0, .012), (x + .005, 0, .012), .0098, "8a5a28", 12)
    rod(b, (-.092, 0, .012), (-.068, 0, .012), .0115, "2a2024", 14)
    b.tube([(-.092, 0, .012), (-.108, 0, .012), (-.128, 0, .01), (-.148, .002, .006)], [.0095, .014, .009, .001], lambda p: cmix("e8dcc4", "221c28", ss(-.098, -.12, p.x) if False else ss(.1, 1, (-p.x - .098) / .025)), n=18, res=8)
    for x in (-.089,-.083,-.075): rod(b,(x,0,.012),(x+.002,0,.012),.0121,"d5a255",16)
    b.tube([(.095, 0, .012), (.11, .008, .011), (.118, 0, .008), (.11, -.008, .009), (.095, 0, .012)], .0022, "c8382c")

def teacup(b, z0, crack=False):
    body = lambda p: cmix("eae6da", "f8f5ec", ss(-.2, .4, nz(p, 35)))
    def chip(p):
        if not crack: return p
        a = math.atan2(p.x, -p.y); d = abs(a - .35)
        if p.z - z0 > .045 and d < .42: return V((p.x, p.y, min(p.z, z0 + .046 + .03 * (d / .42) ** 1.4 + .004 * math.sin(a * 40))))
        return p
    pr = [(0, .007), (.022, .007), (.024, 0), (.029, 0), (.028, .008), (.041, .02), (.046, .045), (.047, .073), (.0455, .076), (.0425, .074), (.041, .045), (.034, .025), (0, .02)]
    b.lathe([(r, z0 + z) for r, z in pr], body, seg=48, deform=chip)
    R = lambda z: float(np.interp(z - z0, [.008, .02, .045, .076], [.028, .041, .046, .047])) + .0009
    g0, g1 = (.037, TAU * .047 - .006) if crack else (-TAU * .0235, TAU * .0235)      # the painted line breaks at the chip
    b.rect((g0 + g1) / 2, z0 + .062, g1 - g0, .005, "3f5a9a", cyl(R), maxe=.008)
    for u in (-.04, .06, .15):
        for k in range(5): a = k * TAU / 5; b.disc(u + .0085 * math.cos(a), z0 + .038 + .0085 * math.sin(a), .0055, "3f5a9a", cyl(R), maxe=.005, n=10)
        b.disc(u, z0 + .038, .0042, "d9a441", cyl(lambda z: R(z) + .0005), maxe=.005, n=8)
    if crack:
        b.stroke([(.016, z0 + .048), (.02, z0 + .036), (.012, z0 + .026), (.018, z0 + .012)], .0026, "54382f", cyl(lambda z: R(z) + .0008), maxe=.004, taper=True)
        b.stroke([(.02, z0 + .036), (.028, z0 + .03)], .0018, "54382f", cyl(lambda z: R(z) + .0009), maxe=.004)
variant("teacup_chipped", teacup, 0, True)

@prop
def saucer_worn(b):
    def c(p):
        r = math.hypot(p.x, p.y); k = cmix("e8e0cc", "cbbd9c", ss(.05, .45, nz(p, 45)))
        if .058 < r < .066: k = cmix(lin("3f5a9a"), k, ss(.05, .3, nz(p, 70)))
        return k
    b.lathe([(0, .003), (.036, .003), (.04, 0), (.048, 0), (.06, .008), (.074, .018), (.0755, .021), (.071, .022), (.056, .013), (.046, .0085), (0, .008)], c, seg=56, deform=lambda p: V((p.x, p.y, p.z - (.006 if abs(math.atan2(p.x, -p.y) - .7) < .13 and p.z > .017 else 0))))
    ring = [(.026 * math.cos(a), .026 * math.sin(a)) for a in (i * TAU / 30 for i in range(27))]
    b.stroke(ring, .0034, "a8804a", top(.0086), maxe=.01)
    b.stroke([(-.05, .02), (-.028, .008), (-.02, -.006)], .0014, "7a6248", lambda u, v: V((u, v, .0082 + max(0, math.hypot(u, v) - .046) * .48)), maxe=.006)

@prop
def stool(b):
    wood = lambda p: cmix("8a5530", "c0844c", ss(-.3, .5, nz((p.x * 3, p.y * .4, p.z * .4), 14)))
    b.lathe([(0, .39), (.15, .39), (.165, .4), (.165, .422), (.152, .43), (0, .43)], wood, seg=40)
    for r in (.05, .1): b.tube([(r * math.cos(a), r * math.sin(a), .4302) for a in (i * TAU / 24 for i in range(24))], .0022, "7a4a2a", n=4, res=2, closed=True)
    for k in range(4):
        a = k * PI / 2 + PI / 4; c, s = math.cos(a), math.sin(a)
        b.tube([(c * .095, s * .095, .395), (c * .14, s * .14, 0)], [.02, .024], wood, n=12)
    ring = [(math.cos(k * PI / 2 + PI / 4) * .126, math.sin(k * PI / 2 + PI / 4) * .126, .12) for k in range(4)]
    for k in range(4): b.tube([ring[k], ring[(k + 1) % 4]], .011, "7a4a2a")
    b.lathe([(0, .43), (.12, .43), (.138, .448), (.12, .468), (.04, .476), (0, .47)], lambda p: cmix("b8382e", "d8603c", ss(-.2, .4, nz(p, 30))), seg=40)
    b.ball((.014, .014, .007), "f2c14e", (0, 0, .473), seg=10)

@prop
def name_plate(b):
    wood = lambda p: cmix("c08a4c", "e2b878", ss(-.3, .4, nz((p.x * .25, p.y, p.z), 70)))
    b.box((.16, .024, .062), wood, (0, 0, .045), r=.008, cell=.008)
    for s in (-1, 1):
        b.box((.018, .048, .02), "54382f", (s * .062, 0, .01), r=.005)
        b.disc(s * .068, .045, .0045, "54382f", front(-.0125))
    b.text("店番", .033, "2a1e1c", front(-.0128), 0, .045, font="YujiBoku-Regular.ttf")

@prop
def cloth_crane(b):
    red = lambda p: cmix("d2452f", "e8704a", ss(-.2, .4, nz(p, 30)))
    def dots(p):
        u, v = (p.x * 34) % 1 - .5, ((p.y + p.z) * 34) % 1 - .5
        return "f8e8d0" if u * u + v * v < .06 else red(p)
    def tri(a, c, d, col_, th=.004):
        a, c, d = V(a), V(c), V(d)
        b.slab(lambda u, v: a.lerp(c.lerp(d, u), max(.001, v)), 10, 14, col_, th)
    # body
    for s in (-1, 1):
        tri((0, s * .002, .012), (-.048, s * .022, .056), (.048, s * .022, .056), dots)
        tri((0, 0, .08), (-.048, s * .022, .056), (.048, s * .022, .056), red)
        # wings
        tri((0, s * .11, .122), (-.042, s * .018, .058), (.042, s * .018, .058), dots)
    tri((.102, 0, .132), (.028, -.012, .045), (.046, .012, .066), red)      # tail
    tri((-.092, 0, .128), (-.028, -.012, .045), (-.048, .012, .066), red)   # neck
    tri((-.128, 0, .1), (-.092, 0, .128), (-.082, 0, .11), "f2c14e")        # head
    b.ball(.0055, "2a2024", (-.092, -.004, .119), seg=8)
    b.lathe([(0, 0), (.022, 0), (.016, .012), (.004, .018), (0, .018)], "54382f", seg=20)

@prop
def feather(b):
    L = .19
    def f(u, v):
        w = math.sin(PI * min(.98, v * .94 + .02)) ** .65 * .056 * (1 - .25 * v)
        notch = 1 - .3 * max(0, 1 - abs(v - .38) / .04) * (u > .5) - .26 * max(0, 1 - abs(v - .62) / .035) * (u < .5)
        x = (u - .42) * w * (notch if abs(u - .42) > .15 else 1)
        return V((x + .02 * v * v, (v - .45) * L, .008 + .016 * v * v + abs(x) * .15))
    def c(p):
        t = p.y / L + .45
        bar = math.sin(t * 34 - abs(p.x) * 190) > .35
        return cmix("f8f4ea", "3f6a8a" if bar else "c8dce0", ss(.3, .55, t)) if t < .86 else "1f2a48"
    b.slab(f, 22, 60, c, .0036)
    b.tube([f(.42, i / 10) + V((0, 0, .0022)) for i in range(11)], [.0036, .003, .001], "e8d8b0", n=7, res=4)
    b.tube([(0, -L * .45, .009), (-.002, -L * .45 - .035, .005)], [.0038, .0028], "e8d8b0")

@prop
def teru_bozu(b):
    cloth = lambda p: cmix("f6f3ea", "e2e0dc", ss(0, .4, nz(p, 30)))
    def skirt(p):
        a = math.atan2(p.y, p.x); t = 1 - ss(0, .1, p.z); k = 1 + (.24 * math.sin(a * 7)) * t
        return V((p.x * k, p.y * k, p.z + .012 * math.sin(a * 7 + 1.5) * t))
    b.lathe([(.044, .012), (.062, .0), (.05, .035), (.028, .085), (.02, .108), (0, .112)], cloth, seg=56, deform=skirt)
    b.ball((.046, .046, .043), cloth, (0, 0, .146), seg=32)
    b.tube([(.023 * math.cos(a), .023 * math.sin(a), .107) for a in (i * TAU / 10 for i in range(10))], .0055, "c8382c", closed=True)
    for s in (-1, 1): b.tube([(0, -.024, .107), (s * .016, -.036, .09), (s * .018, -.044, .068)], .0038, "c8382c")
    face = lambda u, v: V((u, -math.sqrt(max(1e-6, .046 ** 2 - u * u - ((v - .146) * 1.07) ** 2)) - .0009, v))
    for s in (-1, 1):
        b.stroke([(s * .017 - .008, .15), (s * .017, .157), (s * .017 + .008, .15)], .0042, "2a2024", face, maxe=.004)
        b.disc(s * .027, .137, .0065, "f0a0a0", face, ry=.004, maxe=.004)
    b.stroke([(-.012, .134), (0, .127), (.012, .134)], .0038, "2a2024", face, maxe=.004)
    b.tube([(0, 0, .187), (.004, 0, .215), (.016, 0, .225), (.02, 0, .212), (.006, 0, .2)], .0032, "c8382c")

def bristles(b, c1, c2, cx, z0, z1, rx0, rx1, ry0, ry1, n):
    for i in range(n):
        a = i * 2.39996; r = math.sqrt((i + .5) / n)
        p0 = V((cx + math.cos(a) * r * rx0, math.sin(a) * r * ry0, z0)); p1 = V((cx + math.cos(a) * r * rx1, math.sin(a) * r * ry1, z1 + .012 * math.sin(i * 7.1)))
        b.tube([p0, p0.lerp(p1, .55) + V((.004 * math.sin(i), .004 * math.cos(i * 3), 0)), p1], [.0075, .0048], c1 if i % 3 else c2, n=5, res=2)

@prop
def broom(b):
    bamboo = lambda p: cmix("b8853e", "e0b86a", ss(-.3, .4, nz((p.x, p.y, p.z * .2), 40)))
    rod(b, (0, 0, .27), (0, 0, 1.02), .0155, bamboo, 12)
    for z in (.45, .66, .87): rod(b, (0, 0, z), (0, 0, z + .012), .0185, "8a5a28", 12)
    bristles(b, "c9a050", "a87c34", 0, .28, .012, .028, .15, .024, .06, 70)
    for z, rx in ((.27, .036), (.225, .052)):
        b.tube([(rx * math.cos(a), rx * .62 * math.sin(a), z) for a in (i * TAU / 16 for i in range(16))], .0095, "c8382c", closed=True)
    b.tube([(0, 0, 1.0), (.028, 0, 1.05), (0, 0, 1.075), (-.014, 0, 1.04), (0, 0, 1.015)], .0042, "c8382c")

@prop
def mop(b):
    rod(b, (0, 0, .13), (0, 0, 1.0), .016, lambda p: cmix("8a5530", "c0844c", ss(-.3, .4, nz((p.x, p.y, p.z * .2), 40))), 12)
    rod(b, (0, 0, .98), (0, 0, 1.03), .02, "3f8f94", 12)
    b.lathe([(0, .1), (.05, .11), (.055, .135), (.03, .16), (0, .165)], "3f8f94", seg=28)
    for z in (.145,.188,.196): rod(b,(0,0,z),(0,0,z+.006),.022,"e6b35a",14)
    for i in range(64):
        a = i * TAU / 32 + (i % 2) * .1; r = .13 if i < 32 else .085
        c, s = math.cos(a), math.sin(a); w = .012 * math.sin(i * 5)
        b.tube([(c * .03, s * .025, .13), (c * r * .55, s * r * .5, .085 + (i >= 32) * .02), (c * r * .85 - s * w, s * r * .75 + c * w, .025), (c * r - s * w * 2, s * r * .85 + c * w * 2, .012)], [.012, .011, .0115], "e8e0cc" if i % 3 else "b8b4a8", n=7, res=4)

@prop
def bucket(b):
    tin = lambda p: cmix(cmix("8aa0aa", "c2d0d4", ss(-.3, .4, nz(p, 18))), lin("a4553a"), ss(.3, .55, nz(p, 26, 5)) * .7)
    R = lambda z: .105 + z / .2 * .035
    b.lathe([(0, .012), (.1, .012), (.104, 0), (.109, 0), (R(.19), .19), (.146, .196), (.146, .206), (.136, .207), (.134, .19, "6a7c84"), (.103, .03), (0, .028)], tin, seg=48)
    for z in (.045, .155): b.tube([((R(z) + .002) * math.cos(a), (R(z) + .002) * math.sin(a), z) for a in (i * TAU / 24 for i in range(24))], .005, "6a7c84", n=6, res=3, closed=True)
    b.lathe([(0, .14), (.124, .14), (.1245, .146), (0, .147)], lambda p: cmix("5a9ab0", "a8d8e0", ss(.0, .4, nz(p, 35))), seg=40)
    b.tube([(-.142, 0, .178), (-.152, -.05, .24), (-.09, -.1, .285), (0, -.115, .3), (.09, -.1, .285), (.152, -.05, .24), (.142, 0, .178)], .0058, "4b4a52", res=8)
    b.tube([(-.045, -.113, .297), (.045, -.113, .297)], .0135, "8a5530")
    for s in (-1, 1): b.ball(.012, "4b4a52", (s * .14, 0, .178), seg=10)
    b.disc(.03, .15, .016, "f4fbff", top(.1478), ry=.012, maxe=.008)

@prop(limit=12000, paper=True)
def fan_paper(b):
    R = .12
    def outline(n=44):
        return [(math.cos(a) * R * 1.08, .185 + math.sin(a) * R * (1 if math.sin(a) > 0 else .86)) for a in (i * TAU / n for i in range(n))]
    b.prism(outline(), .007, lambda p: "f6ecd2", bevel=.04, cell=.011)
    on = lambda k: front(-.004 - k * .00035)
    inside = lambda x, z, m=.97: (x / (R * 1.08)) ** 2 + ((z - .185) / (R * (1 if z > .185 else .86))) ** 2 < m * m
    # water in two broad strokes along the foot, a red goldfish, one lily leaf
    low = [(R * 1.04 * math.cos(a), .185 + R * .83 * math.sin(a)) for a in np.linspace(PI * 1.13, PI * 1.87, 16)]
    b.poly(low + curve([(.09, .152), (.066, .158), (.04, .149), (.014, .139), (-.014, .143), (-.04, .156), (-.066, .158), (-.09, .15)]), lambda p: cmix("3f7a9a", "8cc0c8", ss(.1, .155, p.z + .012 * nz(p, 45))), on(0), maxe=.014)
    for pts, w in (([(-.084, .143), (-.06, .15), (-.036, .145), (-.012, .131), (.014, .127), (.04, .137), (.064, .146), (.086, .139)], .0042), ([(-.062, .127), (-.04, .131), (-.018, .12), (.004, .115), (.026, .119)], .0032), ([(.03, .112), (.044, .119), (.062, .121)], .0026)): b.stroke(curve(pts), w, "f6ecd2", on(1), maxe=.02)
    q = lambda L, x, z, k, t: [(x + k * (u * math.cos(t) - v * math.sin(t)), z + k * (u * math.sin(t) + v * math.cos(t))) for u, v in L]
    fish = (.012, .205, 1, .28)
    b.poly(q(curve([(-.05, 0), (-.046, .012), (-.03, .021), (-.008, .022), (.012, .014), (.022, .004), (.022, -.004), (.01, -.013), (-.012, -.019), (-.034, -.016), (-.047, -.008), (-.05, -.001)], 3), *fish), lambda p: cmix("d8442c", "f2843c", ss(.185, .222, p.z + .01 * nz(p, 60))), on(2), maxe=.007)
    for L in ([(.018, .002), (.034, .018), (.056, .028), (.07, .026), (.058, .013), (.05, .004), (.032, .0)], [(.018, -.002), (.032, -.004), (.05, -.004), (.066, -.014), (.06, -.024), (.042, -.02), (.028, -.012)]): b.poly(q(curve(L, 3), *fish), lambda p: cmix("e0603a", "f8b888", ss(.03, .075, p.x)), on(1), maxe=.009)
    b.poly(q([(-.016, .019), (-.002, .036), (.014, .034), (.012, .013)], *fish), "ee8a5c", on(1), maxe=.01); b.poly(q([(-.02, -.014), (-.014, -.03), (.0, -.03), (-.004, -.015)], *fish), "ee8a5c", on(1), maxe=.01)
    b.poly(q([(-.02, .02), (-.008, .021), (.004, .016), (-.004, .006), (-.018, .008)], *fish), "fbf0dc", on(3), maxe=.01)
    b.stroke(q([(-.029, .016), (-.0255, .004), (-.0285, -.012)], *fish), .0018, "a83428", on(3), taper=True)
    ex, ez = q([(-.039, .006)], *fish)[0]; b.disc(ex, ez, .0044, "f8c060", on(3), n=14); b.disc(ex - .0004, ez, .003, "1f1a2b", on(4), n=12)
    b.poly([(-.066 + .023 * math.cos(a), .172 + .0105 * math.sin(a)) for a in np.linspace(.5, TAU - .1, 18)] + [(-.066, .172)], lambda p: cmix("3f7a4a", "86b05a", ss(.163, .182, p.z + .004 * nz(p, 90))), on(1), maxe=.01)
    for x, z, r in ((-.052, .222, .0032), (-.059, .233, .0022), (-.054, .243, .0015)): b.stroke([(x + r * math.cos(k * TAU / 10), z + r * math.sin(k * TAU / 10)) for k in range(11)], .0011, "7fb0b8", on(1))
    b.text("夏", .017, "c0342a", on(2), .078, .165, font="YujiBoku-Regular.ttf") if inside(.09, .175) else None
    for k in range(-4, 5):
        a = PI / 2 + k * .3; b.tube([(0, .001, .07), (math.cos(a) * R, .005, .185 + math.sin(a) * R * .9)], .0026, "b8853e", n=5)
    rod(b, (0, 0, .0), (0, 0, .085), .0125, "c99158", 12)
    b.tube([(-.04, -.006, .08), (0, -.008, .072), (.04, -.006, .08)], .0058, "8a5a32")

@prop
def cassette(b):
    W, H = .11, .072
    b.box((W, .018, H), lambda p: cmix("3a3a52", "4a4a64", ss(-.2, .4, nz(p, 40))), (0, 0, H / 2), r=.005, cell=.007)
    on = lambda k: front(-.0094 - k * .00035)
    b.rect(0, .043, .096, .046, "f3e3c3", on(0)); b.rect(0, .062, .096, .008, "e8704a", on(1)); b.rect(0, .055, .096, .004, "f2c14e", on(1))
    b.rect(0, .034, .056, .019, "2a2428", on(1))
    for s in (-1, 1):
        b.disc(s * .018, .034, .0085, "f6f1e2", on(2))
        for k in range(6): a = k * TAU / 6; b.disc(s * .018 + .0058 * math.cos(a), .034 + .0058 * math.sin(a), .002, "2a2428", on(3), maxe=.01, n=6)
    b.rect(0, .034, .014, .009, "8a5a3c", on(2))
    b.text("雨の歌", .0105, "2a2428", on(2), 0, .0495, font="YuseiMagic-Regular.ttf")
    b.poly([(-.036, .002), (-.028, .015), (.028, .015), (.036, .002)], "26262e", on(1))
    for x in (-.018, 0, .018): b.disc(x, .0085, .0028, "c8ccd4", on(2), maxe=.01, n=8)
    for x in (-.048, .048):
        for z in (.007, .065): b.disc(x, z, .0028, "c8ccd4", on(2), maxe=.01, n=8)

@prop
def phone_old(b):
    red = lambda p: cmix("b8302a", "d84a38", ss(-.3, .4, nz(p, 20)))
    def taper(p): t = (p.z + .045) / .09; return V((p.x * (1.06 - .2 * t), p.y * (1.05 - .34 * t), p.z))
    b.box((.2, .17, .09), red, (0, 0, .047), r=.028, cell=.012, deform=taper)
    for x in (-.075, .075):
        for y in (-.062, .062): b.ball((.012, .012, .006), "3a2a2a", (x, y, .004), seg=8)
    # sloped dial
    D = lambda k: lambda u, v: V((u, -.0785 + v * .28 + .0 - k * .0007, .046 + v * .96))
    b.disc(0, .004, .041, "e8c060", D(3)); b.disc(0, .004, .036, "f6ecd2", D(4))
    for i in range(10): a = -PI / 3 - i * PI * 1.6 / 9; b.disc(.027 * math.cos(a), .004 + .027 * math.sin(a), .0062, "3a2a30", D(5), maxe=.01, n=10)
    b.disc(0, .004, .011, "b8302a", D(6))
    for s in (-1, 1): b.box((.022, .05, .032), red, (s * .058, .012, .104), r=.008)
    hand = "2e262c"
    b.tube([(-.088, .012, .128), (-.06, .012, .155), (0, .012, .166), (.06, .012, .155), (.088, .012, .128)], .0145, hand, n=12, res=8)
    for s in (-1, 1): b.lathe([(0, -.014), (.03, -.014), (.033, -.006), (.022, .012), (.012, .02), (0, .02)], hand, (s * .092, .012, .128), (0, s * 14, 0), seg=28)
    cord = [(-.105, .02, .118)]
    for i in range(1, 60): t = i / 60; cord.append((-.11 - .028 * math.sin(t * PI) + .008 * math.cos(i * PI / 2), .02 + .02 * t + .008 * math.sin(i * PI / 2), .118 - .1 * t))
    cord.append((-.09, .06, .025))
    b.tube(cord, .0032, hand, n=5, res=2)

# ---------------------------------------------------------------- things to buy
@prop(origin=(.0433, -.0103, -.002))      # as before it had a back: the flex must not move it on the counter
def buy_radio(b):
    wood = lambda p: cmix("8a4c28", "b87442", ss(-.3, .5, nz((p.x * .25, p.y, p.z), 30)))
    b.box((.32, .12, .19), wood, (0, 0, .11), r=.035, cell=.016)
    for x in (-.11, .11): b.box((.04, .09, .02), "3a2a24", (x, 0, .008), r=.007)
    on = lambda k: front(-.0606 - k * .0005)
    b.disc(-.066, .11, .07, "3a2a24", on(0)); b.disc(-.066, .11, .062, "d9c7a3", on(1))
    for k in range(-4, 5):
        x = k * .0135; h = math.sqrt(max(0, .06 ** 2 - x * x)); b.tube([(-.066 + x, -.064, .11 - h), (-.066 + x, -.064, .11 + h)], .0034, "8a5a30", n=6)
    b.rect(.08, .14, .12, .06, "f8dc90", on(0))
    for k in range(9): b.stroke([(.03 + k * .0125, .142), (.03 + k * .0125, .157 if k % 4 == 0 else .15)], .0028, "54382f", on(1))
    b.stroke([(.096, .115), (.096, .168)], .0048, "c8382c", on(2))
    for x in (.046, .115):
        b.lathe([(0, 0), (.022, 0), (.021, .018), (.015, .022), (0, .022)], "e8d8b0", (x, -.058, .068), (90, 0, 0), seg=24); b.rect(0, .007, .0045, .014, "54382f", front(-.0806, x, .068))
    b.tube([(.11, .03, .2), (.19, .03, .33), (.235, .03, .4)], [.0055, .004], "c8ccd4"); b.ball(.011, "c8382c", (.235, .03, .4), seg=12)
    b.tube([(-.1, 0, .202), (-.06, 0, .242), (.06, 0, .242), (.1, 0, .202)], .009, "54382f", res=8)
    # the back, which the clerk sees: a pressed panel let into the case with its seam and four screws, vents, the maker's label, the flex wound on two pegs
    back = lambda k: lambda u, v: V((-u, .0606 + k * .0005, v))
    b.rect(0, .112, .262, .138, "2e1e18", back(0)); b.rect(0, .112, .254, .13, "6e4a30", back(1))
    for x in (-.118, .118):
        for z in (.056, .168): b.disc(x, z, .0055, "c9a85e", back(2)); b.stroke([(x - .0035, z - .002), (x + .0035, z + .002)], .0016, "3a2a24", back(3))
    for i in range(6): b.rect(0, .166 - i * .0085, .13, .0042, "20140f", back(2)); b.rect(0, .1628 - i * .0085, .13, .0014, "a87a50", back(2))
    b.rect(-.082, .088, .054, .034, "e8d8b0", back(2)); b.text("ラジオ", .0125, "3a2a24", back(3), -.082, .093, font="YujiBoku-Regular.ttf"); b.stroke([(-.102, .08), (-.062, .08)], .0016, "8a6a50", back(3))
    for x in (-.012, .078): b.tube([(-x, .06, .09), (-x, .078, .09)], .005, "3a2a24", n=8); b.ball(.0072, "3a2a24", (-x, .079, .09), seg=10)
    for i in range(3):
        r = .0068 + i * .0008; b.tube([(-(.033 + (.045 + r) * math.copysign(abs(math.cos(a)) ** .5, math.cos(a))), .0655 + i * .0042, .09 + (r + .004) * math.sin(a)) for a in (j * TAU / 16 for j in range(17))], .0021, "2a2020", n=6, res=2)
    b.tube([(-.02, .074, .079), (-.012, .078, .058), (-.022, .082, .03), (-.04, .098, .0045), (-.075, .108, .003), (-.1, .098, .003)], .0021, "2a2020", n=6, res=5); b.box((.026, .016, .013), "2a2020", (-.112, .096, .0068), r=.004, cell=.01)
    for s in (-1, 1): b.box((.012, .0015, .005), "c9b26a", (-.13, .096 + s * .004, .0068), r=.0005, cell=.01)

def leaf_at(b, base, direction, L, W, c="4f8a3e"):
    base = V(base); d = V(direction).normalized(); s = d.cross(V((0, 0, 1))); s = s.normalized() if s.length > 1e-4 else V((1, 0, 0)); n = s.cross(d).normalized()
    def f(u, v):
        w = math.sin(PI * min(.97, v * .92 + .04)) ** .8 * W
        return base + d * v * L + s * (u - .5) * w + n * (abs(u - .5) * w * .3) + V((0, 0, -L * .28 * v * v))
    k = cmix(c, "a0c048", random.random() * .5)
    b.slab(f, 4, 7, lambda p: cmix("c8d878", k, ss(.001, .006, abs((p - base).dot(s)))), .0045)

@prop
def buy_plant(b):
    random.seed(11)
    pot = lambda p: cmix("a8502c", "cc7444", ss(-.3, .4, nz(p, 18)))
    b.lathe([(0, 0), (.1, 0), (.11, .012), (.138, .19), (.155, .195), (.157, .235), (.14, .237), (.135, .2, "4a3424"), (0, .205)], pot, seg=40)
    for k in range(12): b.stroke([(k * TAU * .128 / 12, .11), ((k + .5) * TAU * .128 / 12, .14), ((k + 1) * TAU * .128 / 12, .11)], .009, "f3e3c3", cyl(lambda z: .11 + (z - .012) / .178 * .028 + .0018), maxe=.012)
    for i in range(9):
        a = i * 2.39996; h = .34 + .5 * ((i * .618) % 1); r = .04 + .15 * ((i * .41) % 1)
        tip = V((math.cos(a) * r, math.sin(a) * r, h))
        b.tube([(math.cos(a) * .03, math.sin(a) * .03, .2), (tip.x * .5, tip.y * .5, .2 + (h - .2) * .65), tip], [.009, .005], "4f7a34", n=7)
        for j in range(3):
            aa = a + (j - 1) * 1.9
            leaf_at(b, tip.lerp(V((0, 0, .25)), j * .12), (math.cos(aa), math.sin(aa), .7 - j * .2), .15 - j * .012, .09)

@prop(origin=(0, -.0048, .018))      # the hem of the cloth, as before the hatch: places.ts hangs it by that
def buy_curtain(b):
    # it hangs before something now: a hatch in the wall, a dark hollow in a wooden frame with a sill. The wall is 8 cm behind the origin (places.ts), 7 cm here: everything grows by 1.15
    b.box((.70, .006, .74), lambda p: cmix("160f12", "3a2620", ss(.34, -.12, p.z)), (0, .058, .21), r=.001, cell=.1)
    for s in (-1, 1): b.box((.05, .05, .80), lambda p: cmix("4a2e20", "6e4630", ss(-.3, .5, nz((p.x * 4, p.y, p.z * .5), 18))), (s * .365, .056, .21), r=.006, cell=.08); b.box((.012, .03, .72), "2a1a16", (s * .336, .06, .21), r=.002, cell=.1)
    b.box((.86, .06, .055), lambda p: cmix("4a2e20", "6e4630", ss(-.3, .5, nz((p.x * .5, p.y, p.z * 4), 18))), (0, .052, .605), r=.008, cell=.08)
    b.box((.84, .095, .032), lambda p: cmix("6a452c", "96683f", ss(-.3, .5, nz((p.x * .5, p.y * 3, p.z), 18))), (0, .034, -.17), r=.008, cell=.08)
    def pane(x0, x1):
        def f(u, v):
            x = x0 + (x1 - x0) * u
            z = .03 + v * .55 + .012 * math.sin(u * PI) * (1 - v) * -1
            y = .02 * math.sin(u * PI * 5) * (1 - v * .75)
            return V((x, y, z))
        def c(p):
            d = lin("2f4673")
            d = cmix(d, "4a6a9a", ss(-.2, .5, nz((p.x * 3, p.y, p.z * .5), 9)))
            if p.z < .13: d = cmix("f3e3c3", d, ss(.0, .012, p.z - .105 - .016 * math.sin(p.x * 50)))
            return d
        b.slab(f, 30, 20, c, .009)
    pane(-.37, -.01); pane(.01, .37)
    b.disc(0, .36, .135, "f3e3c3", lambda u, v: V((u, -.031, v)), maxe=.018, n=44)
    b.text("ゆ", .17, "c8382c", lambda u, v: V((u, -.033, v)), 0, .36, font="YujiBoku-Regular.ttf")
    b.tube([(-.42, 0, .61), (.42, 0, .61)], .017, "8a5530", n=12)
    for s in (-1, 1): b.ball(.028, "d9a441", (s * .43, 0, .61), seg=14)
    for k in range(8):
        x = -.33 + k * .0943
        b.box((.04, .05, .058), "2f4673", (x, 0, .598), r=.018, cell=.012)

@prop(limit=7000)
def buy_lamp(b):
    wood = "54382f"
    b.lathe([(0, 0), (.11, 0), (.115, .018), (.07, .035), (.025, .045), (0, .045)], wood, seg=32)
    rod(b, (0, 0, .04), (0, 0, .2), .016, wood, 12)
    def rib(p):
        k = 1 + .025 * abs(math.sin(p.z * PI / .032)); return V((p.x * k, p.y * k, p.z))
    paper = lambda p: cmix("ffd890", "ffc060", ss(.03, .16, abs(p.z - .32)) + .2 * nz(p, 20))
    first = len(b.K)
    b.lathe([(0, .18)] + [(float(np.interp(z, [.185, .2, .22, .26, .3, .34, .37, .41, .43, .455], [.075, .098, .125, .145, .151, .148, .142, .123, .108, .07])), float(z)) for z in np.linspace(.185, .455, 22)] + [(0, .456)], paper, seg=44, deform=rib, exact=True)
    b.K[first:] = [2]*(len(b.K)-first)
    for z, r in ((.182, .082), (.458, .078)):
        b.lathe([(0, z - .012), (r, z - .012), (r, z + .012), (0, z + .012)], wood, seg=32)
    b.text("灯", .11, "8a2c22", cyl(lambda z: float(np.interp(z, [.22, .3, .37], [.125, .15, .143])) * 1.03 + .002), 0, .32, font="YujiBoku-Regular.ttf")
    b.tube([(-.04, 0, .47), (-.03, 0, .52), (.03, 0, .52), (.04, 0, .47)], .0075, "2a2024")

@prop
def buy_fishbowl(b):
    R = .14
    b.lathe([(0, 0), (.1, 0), (.11, .02), (.085, .03), (0, .03)], "54382f", seg=36)
    def glass(p):
        z = p.z
        k = cmix("5ab0c8", "a8e0e4", ss(-.2, .5, nz(p, 14)) * .6 + ss(.08, .22, z) * .5)
        if z > .236: return cmix("d8f4f4", "bfe8ea", 0)
        if z < .068: return cmix("c9a86a", "8a7a5a", ss(0, .4, nz(p, 90)))
        return k
    prof = [(0, .025), (.07, .028), (.115, .06), (.138, .11), (.14, .15), (.128, .2), (.1, .236), (.085, .248), (.092, .262), (.112, .28), (.104, .284), (.082, .262), (.074, .245, "8ad0dc"), (0, .238)]
    b.lathe(prof, glass, seg=48, exact=True)
    Rz = lambda z: float(np.interp(z, [.06, .11, .15, .2, .236], [.115, .138, .14, .128, .1])) + .0018
    for u, z, s, c in ((-.045, .16, 1, "f2602a"), (.075, .11, -1, "f8a030")):
        on = cyl(lambda zz: Rz(zz) + .001)
        b.disc(u, z, .038, c, on, ry=.024, maxe=.01)
        b.poly([(u - s * .03, z), (u - s * .07, z + .028), (u - s * .058, z), (u - s * .07, z - .028)], c, cyl(lambda zz: Rz(zz) + .0016), maxe=.01)
        b.disc(u + s * .018, z + .006, .0075, "fdf8ec", cyl(lambda zz: Rz(zz) + .0024), maxe=.01); b.disc(u + s * .02, z + .006, .004, "1f1a2b", cyl(lambda zz: Rz(zz) + .0032), maxe=.01)
    for u, h in ((-.11, .08), (-.09, .11), (.02, .07), (.125, .06)):
        b.stroke([(u, .066), (u + .012, .066 + h * .35), (u - .006, .066 + h * .7), (u + .008, .066 + h)], .013, "3f8a4a", cyl(lambda zz: Rz(zz) + .0006), taper=True, maxe=.01)
    for u, z, r in ((.0, .185, .006), (.012, .205, .008), (-.004, .222, .0045)): b.disc(u, z, r, "f0fcff", cyl(Rz), maxe=.01)
    b.stroke([(-.14, .11), (-.135, .17), (-.11, .21)], .011, "e8fcff", cyl(Rz), maxe=.01)

@prop
def buy_clock(b):
    wood = lambda p: cmix("8a4c28", "b87442", ss(-.3, .5, nz((p.x, p.y, p.z * .25), 30)))
    zc = .36
    b.lathe([(0, -.04), (.15, -.04), (.165, -.028), (.165, .03), (.152, .042), (.135, .042, "d9a441"), (.128, .03), (0, .03)], wood, (0, 0, zc), (90, 0, 0), seg=52)
    on = lambda k: front(-.0312 - k * .0006, 0, zc)
    b.disc(0, 0, .122, "f6ecd2", on(0), maxe=.02, n=36)
    for i in range(12):
        a = i * TAU / 12; s, c = math.sin(a), math.cos(a); b.stroke([(s * (.094 if i % 3 == 0 else .103), c * (.094 if i % 3 == 0 else .103)), (s * .115, c * .115)], .011 if i % 3 == 0 else .006, "2a2024", on(1), maxe=.02)
    b.stroke([(0, 0), (-.052, .034)], .014, "2a2024", on(2), maxe=.02); b.stroke([(0, 0), (.055, .072)], .009, "2a2024", on(3), maxe=.02)
    b.disc(0, 0, .012, "c8382c", on(4))
    b.box((.15, .065, .17), wood, (0, .005, .12), r=.016, cell=.014)
    b.rect(0, .12, .1, .12, "2e2226", front(-.028))
    rod(b, (0, -.031, .165), (.014, -.031, .09), .004, "d9a441", 8); b.lathe([(0, -.005), (.03, -.004), (.03, .004), (0, .005)], "e8bc48", (.016, -.033, .078), (90, 0, 0), seg=28)
    b.prism([(-.09, .02), (.09, .02), (.0, -.01)], .08, "54382f", (0, .005, .025), bevel=.1)
    b.prism([(-.11, .502), (.11, .502), (0, .575)], .085, "54382f", bevel=.1, cell=.02)

@prop
def buy_rug(b):
    Rx, Ry = .62, .45
    def f(u, v):
        a = u * TAU; r = .001 + v
        return V((math.cos(a) * r * Rx, math.sin(a) * r * Ry, .012 + .002 * nz((u * 40, v * 10, 0), 1)))
    def c(p):
        r = math.hypot(p.x / Rx, p.y / Ry); a = math.atan2(p.y / Ry, p.x / Rx)
        k = "c8503a"
        if r > .9: k = "2f4673"
        elif r > .76: k = "f3e3c3"
        elif r > .7: k = "2f4673"
        elif .36 < r < .46: k = "f2a840"
        elif r < .2: k = "f3e3c3"
        return cmix(k, "8a3428", ss(.1, .5, nz(p, 30)) * .25)
    b.slab(f, 80, 24, c, .016)
    for k in range(16): a = k * TAU / 16; b.disc(.83 * Rx * math.cos(a), .83 * Ry * math.sin(a), .023, "c8503a", top(.0222), maxe=.02, n=12)
    for k in range(8): a = k * TAU / 8; b.disc(.3 * Rx * math.cos(a), .3 * Ry * math.sin(a), .032, "f3e3c3", top(.0222), maxe=.02, n=12)
    for s in (-1, 1):
        for i in range(17):
            y = -.2 + i * .025; x = s * Rx * math.sqrt(max(0, 1 - (y / Ry) ** 2))
            b.tube([(x - s * .01, y, .012), (x + s * .06, y + .005 * (i % 3 - 1), .007)], [.0085, .006], "f3e3c3", n=6)

@prop
def buy_kotatsu(b):
    def c(p):
        a, e = (p.x * 6.5 + .5) % 1, (p.y * 6.5 + .5) % 1
        d = math.hypot(a - .5, e - .5)
        k = lin("3f7a78")
        if d < .24: k = lin("f3d9a0")
        if d < .1: k = lin("d2452f")
        return k
    def drape(u, v):
        x, y = (u - .5) * 2, (v - .5) * 2
        m = max(abs(x), abs(y))
        t = max(0, m - .5) / .5
        fold = 1 + .06 * math.sin(math.atan2(y, x) * 14) * t
        round_ = 1 - .14 * (min(abs(x), abs(y)) ** 3) * t
        return V((x * .46 * fold * round_, y * .46 * fold * round_, .31 - .295 * t ** .8 + .004 * math.sin(x * 30) * t))
    b.slab(drape, 38, 38, c, .024)
    wood = lambda p: cmix("8a5530", "c0844c", ss(-.3, .5, nz((p.x * .3, p.y * 3, p.z), 16)))
    b.box((.58, .58, .045), wood, (0, 0, .342), r=.015, cell=.06)
    # tea pot and a bowl of mikan on top
    b.lathe([(0, .365), (.06, .365), (.095, .385), (.11, .41), (.102, .412), (.09, .396), (0, .392)], "2f4673", (-.09, -.04, 0), seg=32)
    for x, y, z in ((-.12, -.06, .425), (-.06, -.055, .425), (-.092, .0, .425), (-.092, -.04, .472)):
        b.ball((.04, .04, .034), "f48a1e", (x, y, z), seg=20); b.ball((.008, .008, .005), "5a7a34", (x, y, z + .033), seg=8)
    b.ball((.066, .066, .05), lambda p: cmix("5a9a8a", "8ac0a8", ss(-.2, .4, nz(p, 30))), (.12, .08, .41), seg=28)
    b.tube([(.17, .06, .41), (.22, .04, .43), (.245, .03, .465)], [.02, .011], "5a9a8a", n=10)
    b.tube([(.08, .11, .435), (.1, .09, .5), (.14, .06, .5), (.16, .05, .435)], .008, "54382f", res=8)
    b.ball(.016, "54382f", (.12, .08, .462), seg=10)
    for s in (-1, 1):
        for t in (-1, 1): b.box((.05, .05, .05), "54382f", (s * .4, t * .4, .025), r=.012)

@prop
def buy_jukebox(b):
    W, D = .52, .28
    wood = lambda p: cmix("8a3c24", "b85c34", ss(-.3, .5, nz((p.x * 3, p.y, p.z * .3), 9)))
    arch = [(-W / 2, .03), (W / 2, .03)] + [(math.cos(a) * W / 2, .66 + math.sin(a) * W / 2) for a in (i * PI / 20 for i in range(21))]
    b.prism(arch, D, wood, bevel=.09, cell=.07, rings=3)
    b.box((W + .05, D + .04, .06), "3a2420", (0, 0, .03), r=.018)
    fy = -D / 2 - .004
    for i, (r, c) in enumerate(((.232, "f2a830"), (.208, "ffd890"), (.182, "e8604a"), (.158, "2e2430"))):
        pts = [(math.cos(a) * r, .64 + math.sin(a) * r) for a in (j * PI / 12 for j in range(13))]
        b.tube([(x, fy - .012, z) for x, z in [(r, .36), (r, .5)] + pts + [(-r, .5), (-r, .36)]], .015 if i < 3 else .008, c, n=7, res=2)
    b.lathe([(0, 0), (.098, 0), (.1, .012), (0, .012)], lambda p: "2a2230", (0, fy - .002, .62), (90, 0, 0), seg=44)
    on = lambda k: front(fy - .016 - k * .0006, 0, .62)
    for r in (.082, .064, .048):
        b.stroke([(r * math.cos(a), r * math.sin(a)) for a in (i * TAU / 30 for i in range(31))], .0034, "5a4a68", on(0), maxe=.02)
    b.disc(0, 0, .035, "e8604a", on(1)); b.disc(0, 0, .007, "f6ecd2", on(2))
    for x, z in ((-.09, .76), (.08, .78)):
        b.disc(x, z, .016, "f6ecd2", front(fy - .002), ry=.012); b.stroke([(x + .013, z), (x + .013, z + .048), (x + .033, z + .038)], .008, "f6ecd2", front(fy - .002))
    b.rect(0, .47, .28, .07, "f6ecd2", front(fy - .003)); b.text("うたの箱", .044, "8a2c22", front(fy - .0045), 0, .47, font="RocknRollOne-Regular.ttf")
    b.box((.36, .024, .26), "3a2420", (0, fy + .004, .24), r=.008)
    for k in range(7): x = -.138 + k * .046; rod(b, (x, fy - .012, .135), (x, fy - .012, .345), .012, "e8bc48", 10)
    for k in range(5): b.box((.034, .03, .026), "f6ecd2" if k % 2 else "e8604a", (-.1 + k * .05, fy - .008, .4), r=.008)

@prop
def buy_aquarium(b):
    W, D = .72, .3
    wood = lambda p: cmix("6a4028", "9a643c", ss(-.3, .5, nz((p.x * .4, p.y, p.z * 2), 14)))
    b.box((W + .02, D + .02, .26), wood, (0, 0, .13), r=.012, cell=.11)
    on = front(-D / 2 - .012)
    for s in (-1, 1):
        b.rect(s * .18, .13, .31, .19, "54321f", on); b.disc(s * .035, .14, .015, "d9a441", front(-D / 2 - .0128))
    frame = "34465a"
    z0, z1 = .26, .66
    b.box((W, D, .045), frame, (0, 0, z0 + .022), r=.005, cell=.12); b.box((W, D, .04), frame, (0, 0, z1), r=.006, cell=.12)
    for x in (-W / 2 + .012, W / 2 - .012):
        for y in (-D / 2 + .012, D / 2 - .012): b.box((.024, .024, z1 - z0), frame, (x, y, (z0 + z1) / 2), r=.007)
    # still things only: the water, its surface, the glass, the fish, the plants and the bubbles live in src/game/pieces/aquarium.ts
    back = lambda p: cmix(cmix("123e58", "3f93a4", ss(z0, z1 - .04, p.z)), lin("8fd3cc"), ss(.2, .5, nz((p.x * 2 + p.z, p.y, 0), 9)) * .3)
    b.box((W - .03, .02, z1 - z0 - .03), back, (0, D / 2 - .022, (z0 + z1) / 2), r=.006, cell=.04)
    b.box((W - .03, D - .03, .06), lambda p: cmix(cmix("b9975e", "83683f", ss(0, .4, nz(p, 60))), lin("d8bc86"), ss(.2, .5, nz(p, 140))), (0, 0, z0 + .058), r=.02, cell=.04, deform=lambda p: p + V((0, 0, (.012 * nz(p, 12) + .02 * ss(0, .14, p.y) if p.z > 0 else 0))))
    for x, y, r, c in ((.02, .07, .045, "7d8084"), (-.04, .08, .03, "9a9488"), (.29, -.07, .022, "8a7a70"), (-.29, -.06, .018, "b0a090")):
        b.ball((r * 1.3, r, r * .8), c, (x, y, z0 + .092), seg=14, deform=lambda p: p * (1 + .22 * nz(p, 30)))
    # the plastic castle: two towers and a wall with a gate, a little too bright, as they are
    cx, cy, cz = .15, .035, z0 + .09
    stone = lambda p: cmix("d9a0a8", "f0c4c0", ss(-.2, .4, nz(p, 40)))
    b.box((.1, .035, .065), stone, (cx, cy, cz + .03), r=.004, cell=.02)
    for x in (-.032, 0, .032): b.box((.017, .037, .016), stone, (cx + x, cy, cz + .07), r=.002)
    for x, h, r in ((-.06, .12, .026), (.062, .095, .023)):
        b.lathe([(0, 0), (r * 1.12, 0), (r, .012), (r, h), (r * 1.2, h + .004), (r * 1.2, h + .016), (0, h + .016)], stone, (cx + x, cy, cz), seg=14)
        b.lathe([(0, h + .016), (r * 1.3, h + .016), (.004, h + .075), (0, h + .076)], lambda p: cmix("2f9aa0", "58c4bc", ss(-.2, .4, nz(p, 50))), (cx + x, cy, cz), seg=14)
        b.rect(cx + x, cz + h * .66, .012, .022, "3a2430", front(cy - r - .0006))
    b.rect(cx, cz + .021, .028, .042, "3a2430", front(cy - .0182))
    # the lamp under the lid
    first = len(b.K); b.box((W - .14, .05, .01), "fff2cc", (0, -.01, z1 - .025), r=.003); b.K[first:] = [2] * (len(b.K) - first)

@prop(limit=11000)
def buy_steamer(b):
    bam = lambda p: cmix("c9954a", "e8c078", ss(-.3, .4, nz((p.x, p.y, p.z * 4), 14)))
    b.lathe([(0, 0), (.15, 0), (.17, .012), (.175, .09), (.185, .11), (.17, .115), (0, .11)], lambda p: cmix("4b4a52", "6a6870", ss(-.2, .4, nz(p, 20))), seg=40)
    z = .11
    for k in range(3):
        b.lathe([(0, z), (.19, z), (.198, z + .008, "8a5a2c"), (.2, z + .02, bam), (.19, z + .025), (.19, z + .065), (.2, z + .07, "8a5a2c"), (.198, z + .082), (.185, z + .086), (0, z + .086)], bam, seg=48)
        z += .088
    weave = lambda p: cmix("a8763a", "e8c078", ss(-.1, .1, math.sin(p.x * 140) * math.sin(p.y * 140)))
    for a, dz in ((-PI / 2 - .5, .012), (-PI / 2 + .5, .012), (PI + .1, -.012), (-.1, -.012), (0.9, -.03)):      # buns, close together
        k = a; x, y = .105 * math.cos(a), .105 * math.sin(a)
        def pleat(p): t = ss(.0, .04, p.z); q = 1 + .12 * t * (abs(math.sin(math.atan2(p.y, p.x) * 4 + t * 1.5)) - .7); return V((p.x * q, p.y * q, max(-.02, p.z)))
        b.ball((.052, .052, .044), lambda p: cmix("fdf6e6", "ecd9b0", ss(-.1, .5, nz(p, 45))), (x, y, z + dz), (0, 0, k * 50), seg=26, deform=pleat); b.disc(x, y, .005, "c8402c", top(z + dz + .0445), n=9)
    b.push((.006, .012, z + .062), (-18, 3, 0))      # it rests on its back edge
    b.lathe([(0, .008), (.19, .008), (.195, 0), (.2, .018), (.17, .04), (.1, .066), (.03, .076), (0, .077)], weave, seg=52)
    b.lathe([(.186, -.004), (.2, -.004), (.204, .008), (.2, .02), (.19, .02)], "8a5a2c", seg=52)
    b.tube([(-.05, 0, .072), (-.03, 0, .115), (.03, 0, .115), (.05, 0, .072)], .014, "8a5a2c", res=8)
    b.pop()
    b.rect(0, .2, .12, .15, "f6ecd2", cyl(.202)); b.text("蒸", .08, "b8302c", cyl(.2045), 0, .2, font="YujiBoku-Regular.ttf")

@prop
def buy_grinder(b):
    wood = lambda p: cmix("8a4c28", "bc7a44", ss(-.3, .5, nz((p.x, p.y * .3, p.z * 3), 30)))
    b.box((.15, .15, .03), "54382f", (0, 0, .015), r=.008)
    b.box((.125, .125, .105), wood, (0, 0, .082), r=.012)
    b.box((.14, .14, .018), "54382f", (0, 0, .14), r=.007)
    on = front(-.0632)
    b.rect(0, .072, .082, .05, "6a3a20", on); b.disc(0, .072, .0105, "e8bc48", front(-.0645))
    b.ball((.011, .009, .011), "e8bc48", (0, -.069, .072), seg=12)
    b.lathe([(0, .148), (.055, .148), (.058, .16), (.052, .185), (.034, .205), (.012, .212), (0, .212)], lambda p: cmix("c8902c", "f2c450", ss(-.3, .5, nz(p, 30))), seg=40)
    rod(b, (0, 0, .2), (0, 0, .25), .0085, "4b4a52", 10)
    b.tube([(0, 0, .248), (.04, -.01, .262), (.09, -.02, .248)], .0078, "4b4a52", n=10)
    b.lathe([(0, 0), (.012, 0), (.02, .022), (.017, .044), (.008, .05), (0, .05)], wood, (.09, -.02, .248), seg=20)
    b.ball(.012, "e8bc48", (0, 0, .254), seg=12)
    for k, (x, y, rz) in enumerate(((-.09, -.07, 20), (-.07, -.095, 80), (-.103, -.098, 140), (.085, -.085, 40))):
        b.ball((.017, .012, .009), "4a2a1c", (x, y, .009), (0, 0, rz), seg=14, deform=lambda p: V((p.x, p.y, p.z - (.004 if abs(p.y) < .002 and p.z > 0 else 0))))
        b.stroke([(-.012, 0), (0, .0015), (.012, 0)], .0022, "c99158", lambda u, v, x=x, y=y, a=math.radians(rz): V((x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a), .0183)), maxe=.006)

# ---------------------------------------------------------------- night markers
def footprints(b):
    random.seed(4)
    stone = lambda p: cmix(cmix("868a90", "b4b4ae", ss(-.3, .4, nz(p, 24))), lin("6d8a4a"), ss(.3, .6, nz(p, 11, 2)) * .5)
    for s, y in ((-1, -.055), (1, .065)):
        cx = s * .072
        b.lathe([(0, 0), (.062, 0), (.072, .006), (.066, .013), (.03, .016), (0, .0165)], stone, (cx, y, 0), seg=36, sx=1, sy=1.45, deform=lambda p: p * (1 + .12 * nz(p, 25, 7)) if p.z > 0 else p)
        wet = lambda p: cmix("232c44", "4a6a8a", ss(.1, .5, nz(p, 45)))
        t = top(.0188)
        # a small bare left and right foot; toes point to -Y, the way the game walks them
        m = -s
        b.poly([(cx + m * x, y + yy) for x, yy in [(-.016, .06), (0, .068), (.017, .06), (.02, .042), (.022, .02), (.03, -.006), (.031, -.024), (.018, -.033), (-.002, -.028), (-.02, -.033), (-.028, -.02), (-.018, 0), (-.01, .02), (-.017, .044)]], wet, t, maxe=.012)
        for dx, dy, r in ((-.024, -.052, .0125), (-.003, -.057, .0095), (.013, -.053, .0085), (.026, -.045, .0075), (.035, -.033, .0065)):
            b.disc(cx + m * dx, y + dy, r, wet, t, ry=r * 1.15, maxe=.01, n=10)
        b.disc(cx - .006, y + .042, .0065, "bfe0f0", top(.0194), ry=.004, maxe=.01)
variant("footprint_stone", footprints, origin=(0, 0, 0))

def jizo_hat(b, c1, c2, pom):
    # sits on a round stone head 0.26 m wide: inner radius a hair over 0.13; origin at the brim. Sizes here are final size / 1.15.
    R = .1362 / 1.15; H = .153 / 1.15
    knitted(b, c1, c2, [(R * 1.02, .004), (R * 1.07, .0), (R * 1.125, H * .06), (R * 1.14, H * .16), (R * 1.115, H * .25), (R * 1.05, H * .285), (R * 1.035, H * .32), (R * 1.03, H * .46), (R * .94, H * .66), (R * .72, H * .84), (R * .38, H * .96), (0, H), (0, H * .9), (R * .6, H * .72), (R * .9, H * .45), (R * 1.02, .004)], H, 22, 88, .295, 5, (1, 3), .045)
    yarn_ball(b, .034, c2, (0, 0, H + .02), n=60, seed=R * 7)
for i, (c1, c2, pom) in enumerate((("c8382c", "f3e3c3", True), ("2f5a9a", "f8d890", True), ("f2b030", "8a4a2c", True), ("4f8a4a", "f3e3c3", True), ("7a4a8a", "f0a8b0", True)), 1):
    variant(f"jizo_hat_{i}", jizo_hat, c1, c2, pom, origin=(0, 0, 0), limit=8000)


# ================================================================ things given to the street (story/items.ts, wares with `street`)
# Final sizes in metres, origin on the ground.
@prop(scale=1, origin=(0, 0, 0), limit=11000)
def gift_plum(b):
    random.seed(5)
    wood = lambda p: cmix("6e452a", "a8713f", ss(-.3, .5, nz((p.x * 6, p.y * 6, p.z), 5)) * .7 + .3 * (.5 + .5 * math.sin(math.atan2(p.y, p.x) * 16)))
    b.lathe([(0, 0), (.21, 0), (.225, .01), (.255, .3), (.255, .31), (.225, .312), (.22, .27, "4a3424"), (0, .28)], wood, seg=44)
    for z in (.06, .235): r = .213 + z * .14; b.lathe([(r, z), (r + .012, z + .004), (r + .012, z + .026), (r, z + .03)], "c79a4c", seg=40)
    bark = lambda p: cmix("3a2a2c", "6b5048", ss(-.3, .5, nz(p, 14)))
    b.tube([(0, 0, .26), (.03, .01, .5), (-.05, 0, .74), (.02, .02, .95), (.09, 0, 1.12)], [.052, .046, .04, .034, .026], bark, n=12)
    limbs = [[(-.05, 0, .74), (-.2, -.03, .92), (-.3, -.05, 1.12), (-.33, 0, 1.4)], [(.02, .02, .95), (.2, -.04, 1.06), (.36, -.03, 1.22), (.42, 0, 1.46)], [(.09, 0, 1.12), (.08, .05, 1.35), (.0, .04, 1.55), (.04, 0, 1.76)],
             [(.0, 0, .86), (-.02, .16, 1.04), (.05, .28, 1.2), (.03, .3, 1.42)], [(.06, 0, 1.05), (.1, -.18, 1.18), (.04, -.28, 1.34), (.07, -.3, 1.52)], [(-.2, -.03, .92), (-.32, .1, 1.0), (-.46, .12, 1.16)], [(.2, -.04, 1.06), (.34, .14, 1.12), (.46, .16, 1.32)]]
    pink = ["f4a8b8", "f7c0cc", "e98aa2", "fbdce2"]
    for L in limbs:
        b.tube(L, [.024, .016, .011, .006], bark, n=8)
        P = [V(q) for q in L]
        for i in range(len(P) - 1):
            for k in range(5):
                p = P[i].lerp(P[i + 1], (k + .5) / 5); 
                if i == 0 and k < 2: continue
                a = random.random() * TAU; d = V((math.cos(a), math.sin(a), random.uniform(-.2, .7))).normalized(); q = p + d * .022; c = random.choice(pink); r = random.uniform(.026, .04)
                if random.random() < .22: b.ball((.013, .013, .016), "c2405e", tuple(q), seg=8); continue
                s = d.cross(V((0, 0, 1))).normalized(); t = s.cross(d)
                for m in range(5): e = q + (s * math.cos(m * TAU / 5) + t * math.sin(m * TAU / 5)) * r * .62; b.ball((r * .52, r * .52, r * .42), c, tuple(e), seg=6)
                b.ball(r * .3, "f6d060", tuple(q + d * r * .4), seg=6)

@prop(scale=1, origin=(0, 0, 0), limit=9000)
def gift_parasol(b):
    # the tea house way: red felt over a bench, and a big paper parasol
    felt = lambda p: cmix("b22a24", "d0463a", ss(-.3, .5, nz(p, 9)))
    b.box((1.62, .72, .05), felt, (0, 0, .47), r=.018, cell=.08)
    for y in (-1, 1): b.slab(lambda u, v, y=y: V(((u - .5) * 1.6, y * (.36 + .012 * math.sin(u * 40) * v), .485 - v * .24)), 40, 6, felt, .012)
    for x in (-.62, .62):
        for y in (-.24, .24): b.box((.075, .075, .45), "7a4a2a", (x, y, .225), r=.012)
    px, py, H = .98, -.47, 2.18
    b.lathe([(0, 0), (.17, 0), (.18, .02), (.16, .07), (.05, .09), (.04, .17), (0, .17)], "3a2c28", (px, py, 0), seg=28)
    rod(b, (px, py, .08), (px, py, H - .02), .021, lambda p: cmix("8a5a34", "b98a50", ss(-.3, .5, nz((p.x, p.y, p.z * .3), 20))), 12)
    R = .92
    def dome(u, v):
        a = u * TAU; r = .02 + v * R; return V((px + math.cos(a) * r, py + math.sin(a) * r, H - .34 * v ** 1.25 - .012 * v * abs(math.sin(a * 12))))
    def paper(p):
        r = math.hypot(p.x - px, p.y - py) / R
        return cmix("f3e3c3" if .62 < r < .74 else "c03228", "8a2420", .5 * ss(-.1, .6, nz(p, 6)) if not .62 < r < .74 else 0)
    b.slab(dome, 96, 12, paper, .008)
    for k in range(24): a = k * TAU / 24; b.tube([dome(a / TAU, .04) + V((0, 0, -.012)), dome(a / TAU, .55) + V((0, 0, -.014)), dome(a / TAU, .99) + V((0, 0, -.01))], .006, "c79a5c", n=5, res=2)
    b.lathe([(0, H - .02), (.05, H - .02), (.055, H + .01), (.03, H + .05), (0, H + .055)], "2a2024", (px, py, 0), seg=20)
    b.lathe([(0, .5), (.13, .5), (.14, .512), (.13, .52), (0, .518)], "2a2024", (-.3, -.02, 0), seg=28)
    for x, c in ((-.35, "f3e3c3"), (-.25, "8ab0a8")): b.lathe([(0, .52), (.022, .52), (.033, .54), (.036, .58), (.031, .58), (.026, .545, "7a8a3c"), (0, .56)], c, (x, -.02, 0), seg=18)

@prop(scale=1, origin=(0, 0, 0), limit=6500)
def gift_cats(b):
    random.seed(3)
    plank = lambda p: cmix("9a6638", "cf9a5c", ss(-.3, .5, nz((p.x, p.y, p.z * 9), 7)))
    for i in range(4):
        z = .1 + i * .105
        b.box((.6, .5, .1), plank, (0, 0, z), r=.012, cell=.09)
    for x in (-.24, .24): b.box((.06, .46, .05), "54382f", (x, 0, .025), r=.01)
    b.poly([(-.29, 0), (.29, 0), (0, .2)], plank, lambda u, v: V((u, -.24, .465 + v)), kind=0, maxe=.06); b.poly([(.29, 0), (-.29, 0), (0, .2)], plank, lambda u, v: V((u, .24, .465 + v)), kind=0, maxe=.06)
    for s in (-1, 1):
        tile = lambda p: cmix("2f5560", "4f8088", ss(-.3, .4, nz(p, 14)) * .6 + .4 * (.5 + .5 * math.sin(p.y * 70)))
        b.slab(lambda u, v, s=s: V((s * (.0 + u * .37), (v - .5) * .62, .695 - u * .255 + .006 * abs(math.sin(v * 22)))), 8, 34, tile, .03)
    rod(b, (0, -.32, .705), (0, .32, .705), .025, "26404a", 10)
    on = lambda k: lambda u, v: V((u, -.2505 - k * .0015, v))
    b.disc(0, .235, .15, "3a261e", on(0), maxe=.03, n=30); b.rect(0, .15, .3, .17, "3a261e", on(0), maxe=.05); b.disc(0, .235, .133, "1c1418", on(1), maxe=.03, n=30); b.rect(0, .15, .266, .17, "1c1418", on(1), maxe=.05)
    # the blanket, hanging out over the sill
    b.slab(lambda u, v: V(((u - .5) * .27, -.2 - .1 * ss(0, .4, v) - .012 * math.sin(u * 18), .1 - .085 * ss(.35, 1, v))), 22, 12, lambda p: "f3e3c3" if (p.x * 11 + 50) % 1 < .3 else "35508a", .016)
    b.box((.3, .02, .09), "f0dfb8", (0, -.262, .44), r=.006); b.text("ねこ", .06, "8a2c22", lambda u, v: V((u, -.2745, .44 + v)), 0, 0, font="YujiBoku-Regular.ttf")
    b.lathe([(0, 0), (.06, 0), (.075, .03), (.07, .032), (.055, .012, "a86a4a"), (0, .014)], "d8e4e0", (.4, -.2, 0), seg=24)

@prop(scale=1, origin=(0, 0, 0), limit=9000)
def gift_lanterns(b):
    # one swag: the cord from (-2.4, 3.0) to (2.4, 3.0), five paper lanterns, lit
    W, Z, D = 2.4, 3.0, .36
    cord = lambda x: Z - D * (1 - (x / W) ** 2)
    b.tube([(x, 0, cord(x)) for x in np.linspace(-W, W, 9)], .011, "2a2024", n=6, res=3)
    for i, x in enumerate((-1.84, -.92, 0, .92, 1.84)):
        z = cord(x) - .05; red = i % 2 == 0; h, r = .34, .145
        b.lathe([(0, z - .02), (.075, z - .02), (.075, z + .008), (0, z + .008)], "2a2024", (x, 0, 0), seg=18); b.lathe([(0, z - h - .012), (.07, z - h - .012), (.07, z - h + .014), (0, z - h + .014)], "2a2024", (x, 0, 0), seg=18)
        rod(b, (x, 0, z), (x, 0, z + .055), .006, "2a2024", 6)
        first = len(b.K)
        prof = [(r * math.sqrt(max(.2, 1 - ((t - .5) * 1.75) ** 2)) * (1 + .03 * math.cos(t * TAU * 9)), z - h + t * h) for t in np.linspace(.02, .98, 30)]
        paper = (lambda p, z=z: cmix("ff8a4a", "e8482c", ss(.03, .17, abs(p.z - (z - h / 2))))) if red else (lambda p, z=z: cmix("ffe2a0", "ffb858", ss(.03, .17, abs(p.z - (z - h / 2)))))
        b.lathe(prof, paper, (x, 0, 0), seg=30, exact=True); b.K[first:] = [2] * (len(b.K) - first)
        rod(b, (x, 0, z - h - .012), (x, 0, z - h - .11), .008, "c8382c" if not red else "f3e3c3", 6)

# ================================================================
def main():
    reset(3)
    only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else None
    objs = []
    for name, (fn, opt) in PROPS.items():
        if only and name not in only: continue
        random.seed(hash(name) % 1000 if False else len(name) * 17)
        b = B(); fn(b); objs.append(b.make(name, **opt))
    dest = sys.argv[sys.argv.index("--output") + 1] if "--output" in sys.argv else "game_props.glb"
    tris = export_glb(objs, dest)
    low = {k: v for k, v in tris.items() if v < 700}; high = {k: v for k, v in tris.items() if v > 5000}
    print(f"INFO under700={low}\nINFO over5000={high}", flush=True)
    for o in objs: print(f"INFO size {o.name} {tris[o.name]} " + "x".join(f"{d:.3f}" for d in o.dimensions), flush=True)

if __name__ == "__main__": main()
