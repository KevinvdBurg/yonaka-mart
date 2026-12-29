"""Better use of the same baked picture: faces no player can ever see (backs of walls, things under other things) keep only a small corner of it,
and dens(ob, k) gives one object k times the room of its neighbours. Nothing is removed, so a wrong guess costs sharpness and never leaves a hole.
Use: eyes = points a player can look from (Blender coordinates); tight.start(eyes) once, after everything is built and before the first bake()."""
import time
from build import *
import yonaka as Y
from mathutils.bvhtree import BVHTree
UNSEEN, LEAST = .22, .0012          # linear size of an unseen island; islands smaller than this (m2) are not looked at
EYES, TREE = [], [None]

def dens(ob, k): ob["dens"] = k; return ob

def start(eyes, away=()):
    """away: bake groups that move or open, so they hide nothing."""
    t0 = time.time(); EYES[:] = [Vector(e) for e in eyes]; random.Random(4).shuffle(EYES); dg = bpy.context.evaluated_depsgraph_get(); V, F, n = [], [], 0
    for o in bpy.data.objects:
        if o.type != "MESH": continue
        if o.get("bake"):
            a = o.data.attributes.get("dens") or o.data.attributes.new("dens", "FLOAT", "FACE"); a.data.foreach_set("value", [float(o.get("dens", 1.))] * len(o.data.polygons))
        if o.get("live") or not o.get("bake") or o["bake"] in away: continue
        me = o.evaluated_get(dg).to_mesh(); m = o.matrix_world; V += [m @ v.co for v in me.vertices]; F += [[i + n for i in p.vertices] for p in me.polygons]; n = len(V)
    TREE[0] = BVHTree.FromPolygons(V, F); Y.HOOKS["uv"] = _room; print(f"INFO tight {len(F)} faces, {time.time() - t0:.0f}s", flush=True)

def _islands(me, lay):
    nl = len(me.loops); vi = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", vi); uv = np.empty(nl * 2, np.float32); lay.data.foreach_get("uv", uv)
    key = np.stack([vi, *np.round(uv.reshape(-1, 2) * 1e5).astype(np.int64).T], 1); node = np.unique(key, axis=0, return_inverse=True)[1].ravel()
    nf = len(me.polygons); tot = np.empty(nf, np.int32); me.polygons.foreach_get("loop_total", tot); face = np.repeat(np.arange(nf), tot); lab = np.arange(nf)
    while True:                                 # spread the smallest number over faces that share a corner in the layout
        lo = np.full(node.max() + 1, nf); np.minimum.at(lo, node, lab[face]); new = lab.copy(); np.minimum.at(new, face, lo[node]); new = new[new]
        if (new == lab).all(): return np.unique(lab, return_inverse=True)[1].ravel(), tot, uv.reshape(-1, 2)
        lab = new

def _seen(me, faces, rnd):
    for f in faces:
        p = me.polygons[f]; n = p.normal; c = p.center; vs = [me.vertices[i].co for i in p.vertices]; pts = [c] + [c.lerp(v, .86) for v in vs]
        if p.area > .02: pts += [sum((v * w for v, w in zip(vs, q)), Vector()) / sum(q) for q in ([rnd.random() ** 2 + .01 for _ in vs] for _ in range(14))]
        for q in pts:
            o = q + n * .0006
            for e in EYES:
                d = e - o
                if d.dot(n) > 0 and TREE[0].ray_cast(o, d.normalized(), d.length)[0] is None: return True
    return False

def _room(ob):
    t0 = time.time(); me = ob.data; lay = me.uv_layers["bake"]; isl, tot, uv = _islands(me, lay); ni = isl.max() + 1
    ar = np.empty(len(me.polygons), np.float32); me.polygons.foreach_get("area", ar); d = np.zeros(len(ar), np.float32); a = me.attributes.get("dens"); a and a.data.foreach_get("value", d); d[d == 0] = 1
    k = np.zeros(ni, np.float32); np.maximum.at(k, isl, d); area = np.bincount(isl, ar, ni); rnd = random.Random(3); order = np.lexsort((-ar, isl)); first = np.searchsorted(isl[order], np.arange(ni + 1)); gone = 0; cnt = 0
    for i in np.nonzero(area > LEAST)[0]:
        if not _seen(me, [int(x) for x in order[first[i]:first[i + 1]][:10]], rnd): k[i] *= UNSEEN; gone += area[i]; cnt += 1
    uv *= np.repeat(k[isl], tot)[:, None]; lay.data.foreach_set("uv", uv.ravel()); me.update()
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    m = next((x for x in (MARGIN.get(ob.name), .0009) if x)); bpy.ops.uv.pack_islands(rotate=False, scale=True, margin_method="FRACTION", margin=m, shape_method="AABB"); bpy.ops.object.mode_set(mode="OBJECT")
    q = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["bake"].data.foreach_get("uv", q); q = q.reshape(-1, 2); big = int(np.argmax(np.where(k >= 1, area, 0))); w = np.nonzero(np.repeat(isl, tot) == big)[0]
    s = np.ptp(q[w], 0).max() / max(1e-9, np.ptp(uv[w], 0).max())
    print(f"INFO tight {ob.name}: {gone:.1f} of {area.sum():.1f} m2 unseen in {cnt} islands of {ni}, pack x{s:.3f}, {time.time() - t0:.0f}s", flush=True)
MARGIN = {}

def slot(wall, p, q, half, n):
    """Takes out of a wall the strip that lies inside a slanting rail from p to q (world, middle of the rail; half = half its height, n = the wall's
    normal). Baked, that strip is black, and its slanting edge showed as saw teeth along the rail."""
    p, q, n = Vector(p), Vector(q), Vector(n).normalized(); L = (q - p).length; d = (q - p) / L; u = d.cross(n).normalized(); m = wall.matrix_world; i = m.inverted(); h = half - .007
    bm = bmesh.new(); bm.from_mesh(wall.data); bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    def near(): 
        out = []
        for f in bm.faces:
            f.normal_update(); cs = [v.co - p for v in f.verts]; a, b, c = [c.dot(d) for c in cs], [c.dot(u) for c in cs], [abs(c.dot(n)) for c in cs]
            if f.normal.dot(n) > .7 and max(a) > .01 and min(a) < L - .01 and max(b) > -h and min(b) < h and min(c) < .06: out.append(f)
        return out
    for o, k in ((p + u * h, u), (p - u * h, u), (p + d * .01, d), (q - d * .01, d)):
        fs = near(); bmesh.ops.bisect_plane(bm, geom=fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}), plane_co=o, plane_no=k, dist=1e-5)
    gone = [f for f in near() if abs((f.calc_center_median() - p).dot(u)) < h and .01 < (f.calc_center_median() - p).dot(d) < L - .01]; n_ = len(gone)
    bmesh.ops.delete(bm, geom=gone, context="FACES"); bmesh.ops.transform(bm, matrix=i, verts=bm.verts); bm.to_mesh(wall.data); bm.free(); return n_
