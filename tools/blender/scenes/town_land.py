"""The lie of the land around Yonaka Mart, in STREET coordinates (three.js x, z; height y). One height function, so that the street, the lanes,
the hills behind and the three places meet at the same level. Owned by EXTERIOR. No Blender objects are made here."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..")); sys.path.insert(0, os.path.dirname(__file__))
import math
from mathutils import Vector, noise
from build import smooth, curve
from game_hill import height as hill_h
from game_bridge import bed

FIELD = -.72
SEA = -.6
# ---- lanes: middle lines as WORLD walks them, street (x, z)
LANE_B = [(-6, 8.5), (-12.6, 8.6), (-13.4, 11.6), (-15.5, 12), (-20.8, 12)]
LANE_S = [(6, 8.5), (11.4, 8.5), (12.1, 5.6), (16.6, 5.6), (17.1, 9), (21.2, 9)]
# ---- the steps up the hill: two flights, a landing between them
F1X, F2X, YL = -5.7, -8.0, 4.5
A0, A1, B0, B1 = 1.0, -8.0, -10.0, -21.0
def stair_y(x, z):
    """Walking height on steps, landing and the path above, street coordinates."""
    if z > -8.1: return max(0, min(YL, (A0 - z) / (A0 - A1) * YL))
    return YL + max(0, min(1, (B0 - z) / (B0 - B1))) * (9 - YL)
def near(line, x, z):
    """Distance from a point to a line of (x, z) points."""
    best = 1e9
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        dx, dz = bx - ax, bz - az; t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
        best = min(best, math.hypot(x - ax - dx * t, z - az - dz * t))
    return best

def n2(x, z, f, s): return noise.noise(Vector((x * f, z * f, s)))

foot = curve([(-14, .6), (-9.2, .6), (-7.2, .6), (-4.9, .2), (-4.4, -6.4), (5.5, -6.6), (7.5, -5.4), (12, -4.6), (30, -8)])
coast = curve([(-90, -7), (-40, -6.5), (-24, -8), (-17, -11), (-12.9, -18)])
def land(x, z):
    """Natural ground, before paths are cut into it."""
    # the hill that carries the shrine
    hx = max(-34, min(24, x + 8)); by = -z - 31
    f = foot(x); top = 9 + hill_h(hx, max(-13, by)) 
    t = max(0, min(1, (f - z) / (f + 18)))
    up = top * (t ** .92) if t < 1 else top
    east = smooth(15, 40, x); base = FIELD * smooth(13, 19, x)
    h = up * (1 - east) + base * (1 - t * (1 - east))
    if t > 0: h += n2(x, z, .22, 4) * 1.1 * t * (1 - t) * 4 * .5
    # the south: low wooded hills behind the houses
    s = smooth(24, 58, z) ; h += s * (5.5 + 4.5 * n2(x, 0, .045, 2) + 1.2 * n2(x, z, .11, 6))
    w = smooth(-24, -60, x) * smooth(2, 26, z); h += w * 3
    # the wood round the bridge rises a little at its rims, as in game_bridge
    px, pb = -(z - 12), -(x + 29.8)
    d = max(abs(px) - 21, abs(pb - 1.5) - 14.5, 0); k = 1 - smooth(0, 7, d)
    if k > 0 and x < -11: h = h * (1 - k) + bed(max(-21, min(21, px)), max(-13, min(16, pb))) * k
    # the coast
    c = coast(x); 
    if x < -12 and z < c: h -= min(4, (c - z) * 1.1)
    return h

def bury(land, letters=()):
    """Take away what nobody can see: faces wholly under the ground of their own group, and backs and rims of lettering that lies on a board.
    land: group -> name of its ground mesh, "-" when it has none. letters: names of lettering objects."""
    import bpy, bmesh; from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get(); trees = {}; gone = {}
    base = lambda o: o.name.split(".")[0]
    for g, name in land.items():
        V, F = [], []
        for o in bpy.data.objects:
            if o.type == "MESH" and o.get("bake") == g and base(o) == name: n = len(V); V += [o.matrix_world @ v.co for v in o.data.vertices]; F += [tuple(n + i for i in p.vertices) for p in o.data.polygons]
        trees[g] = BVHTree.FromPolygons(V, F) if F else None
    for o in [q for q in bpy.data.objects if q.type == "MESH" and q.get("bake") in trees and base(q) != land[q["bake"]]]:
        t, flat = trees[o["bake"]], base(o) in letters; me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        def under(v):
            if t is None: return False
            p = o.matrix_world @ v.co; hit = t.ray_cast(p, Vector((0, 0, 1)), 4); return hit[0] is not None and hit[3] > .03
        low = {v.index for v in me.vertices if under(v)}
        bm = bmesh.new(); bm.from_mesh(me); bm.normal_update()
        dead = [f for f in bm.faces if all(v.index in low for v in f.verts) or (flat and f.normal.z < .5)]
        if not dead or len(dead) == len(bm.faces): bm.free(); bpy.data.meshes.remove(me); continue
        n = sum(len(f.verts) - 2 for f in dead); gone[o["bake"] + ":" + base(o)] = gone.get(o["bake"] + ":" + base(o), 0) + n
        bmesh.ops.delete(bm, geom=dead, context="FACES"); bm.to_mesh(me); bm.free(); o.modifiers.clear(); o.data = me
    print("INFO buried", sum(gone.values()), sorted(gone.items(), key=lambda q: -q[1])[:24], flush=True)
