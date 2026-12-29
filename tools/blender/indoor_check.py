"""Gate for the indoor lane: nothing of the outdoor model inside a room, and no plug holds another door's plaster.
usage: tools/blender/run.sh ../indoor_check [folder with exterior.glb and game_tower.glb]    (default public/models)
Coordinates below are the game's (three.js, y up), street coordinates unless said otherwise. No graphics chip needed."""
import bpy, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LIVE = os.path.join(ROOT, "public", "models")
args = [a for a in (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []) if not a.startswith("--")]
DIR = os.path.abspath(args[0]) if args else LIVE
# The boxes of src/engine/frame.ts, with the bottom raised to the floor a player stands on; `rooms` = the interior models that close them.
BOXES = {"shop": ((-4.4, .17, -4.5), (5.1, 3.15, 2.6), ("game_shop",)), "stairwell": ((-.5, .17, -5.8), (5.1, 5.85, -4.5), ("game_stairs", "game_shop")),
         "landing": ((.15, 3.17, -4.5), (1.55, 5.85, -1.4), ("game_stairs", "game_shop")), "bedroom": ((-1.47, 3.37, -1.52), (3.17, 6, 2.32), ("game_room",))}
PLACE = {"game_shop": ((.35, .15, -1), 0), "game_stairs": ((.35, .15, -1), 0), "game_room": ((.85, 3.35, .4), 2)}
# Parts of the outdoor model that belong inside a box: the frame of the shop door.
ALLOWED = {"door head (dh)": ((-.65, 2.6, 2.55), (1.35, 2.8, 2.6)), "door pocket, left (pocket)": ((-.55, .1, 2.42), (-.43, 2.28, 2.6)), "door pocket, right (pocket)": ((1.13, .1, 2.42), (1.25, 2.28, 2.6))}
INSET = .01

def load(path):
    """The meshes of a model file, in the game's coordinates: [(object name, vertices, faces)]."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update(); out = []
    for o in new:
        if o.type != "MESH": continue
        V = [o.matrix_world @ v.co for v in o.data.vertices]
        out.append((o.name, [Vector((v.x, v.z, -v.y)) for v in V], [list(p.vertices) for p in o.data.polygons]))
    for o in new: bpy.data.objects.remove(o)
    return out

def tree(names):
    V, F = [], []
    for name in names:
        at, q = PLACE[name]
        for _, v, f in load(os.path.join(LIVE, name + ".glb")):
            n = len(V); V += [Vector(((-p.x if q == 2 else p.x) + at[0], p.y + at[1], (-p.z if q == 2 else p.z) + at[2])) for p in v]; F += [[n + i for i in face] for face in f]
    return BVHTree.FromPolygons(V, F)

def within(p, a, b, inset=0.): return all(a[i] + inset < p[i] < b[i] - inset for i in range(3))

def samples(p):
    for k in range(1, len(p) - 1):
        a, b, c = p[0], p[k], p[k + 1]
        n = max(4, min(24, int(max((b - a).length, (c - a).length, (c - b).length) / .08)))
        for i in range(n + 1):
            for j in range(n + 1 - i): yield a * (i / n) + b * (j / n) + c * (1 - (i + j) / n)

def pieces(V, F):
    """Connected parts of a joined mesh: face index -> part number."""
    root = {}
    def find(k):
        while root.setdefault(k, k) != k: root[k] = root[root[k]]; k = root[k]
        return k
    keys = [tuple(round(c / .002) for c in v) for v in V]
    for f in F:
        for i in f[1:]: root[find(keys[i])] = find(keys[f[0]])
    return [find(keys[f[0]]) for f in F]

def exterior():
    bad = 0; groups = load(os.path.join(DIR, "exterior.glb"))
    trees = {k: tree(v[2]) for k, v in BOXES.items()}
    for name, V, F in groups:
        part = pieces(V, F)
        for box, (a, b, _) in BOXES.items():
            found = {}
            for i, f in enumerate(F):
                p = [V[k] for k in f]
                if any(min(q[c] for q in p) > b[c] or max(q[c] for q in p) < a[c] for c in range(3)): continue
                for q in samples(p):
                    if not within(q, a, b, INSET) or any(within(q, *w) for w in ALLOWED.values()): continue
                    if trees[box].ray_cast(q, Vector((0, 1, 0)))[0] is None: continue      # above the ceiling: in the roof, not in the room
                    found.setdefault(part[i], []).append(q)
            for pts in sorted(found.values(), key=len, reverse=True):
                bad += 1
                print(f"INFO INSIDE {box}: a piece of '{name}' x {min(p.x for p in pts):.2f}..{max(p.x for p in pts):.2f} y {min(p.y for p in pts):.2f}..{max(p.y for p in pts):.2f} z {min(p.z for p in pts):.2f}..{max(p.z for p in pts):.2f}", flush=True)
    print("INFO allowed by name:", ", ".join(ALLOWED), flush=True)
    print(f"INFO exterior pieces inside the rooms: {bad}", flush=True)
    return bad

# doors of the tower (tools/blender/scenes/game_tower.py), tower coordinates: wall ("z" = the south wall, "x" = the east wall), place along it, floor
DW, DH, SX, EZ, GZ = .72, 1.86, -.925, .995, -.995
DOORS = {"post": ("z", SX, .8), "garden": ("z", SX, 3.6), "tea": ("z", SX, 6.0), "lookout": ("z", SX, 8.4), "lost": ("x", EZ, 4.2), "weaving": ("x", EZ, 6.6), "workshop": ("x", GZ, 2.4)}

def plugs():
    meshes = {n.split(".")[0]: (V, F) for n, V, F in load(os.path.join(DIR, "game_tower.glb")) if n.startswith("plug")}
    foreign = short = 0
    for id_, (wall, a, y) in DOORS.items():
        if "plug_" + id_ not in meshes: print("INFO MISSING plug_" + id_); short += 1; continue
        V, F = meshes["plug_" + id_]; along = 0 if wall == "z" else 2; n = 0
        for f in F:
            c = sum((V[k] for k in f), Vector()) / len(f)
            own = abs(c[along] - a) <= DW / 2 + .2 and y - .1 <= c.y <= y + DH + .2 and (c.x > 1.2) == (wall == "x")
            n += not own
        lo = [min(V[k][i] for f in F for k in f) for i in range(3)]; hi = [max(V[k][i] for f in F for k in f) for i in range(3)]
        whole = lo[1] <= y + .05 and hi[1] >= y + DH and lo[along] <= a - DW / 2 and hi[along] >= a + DW / 2
        print(f"INFO plug_{id_}: {len(F)} faces, {n} of another door, y {lo[1]:.2f}..{hi[1]:.2f}, along {lo[along]:.2f}..{hi[along]:.2f}{'' if whole else '  NOT WHOLE'}", flush=True)
        foreign += n; short += not whole
    print(f"INFO foreign faces in plugs: {foreign}, plugs not whole: {short}", flush=True)
    return foreign + short

bpy.ops.wm.read_factory_settings(use_empty=True)
print("INFO checking", DIR, {f: int(os.path.getmtime(os.path.join(DIR, f))) for f in ("exterior.glb", "game_tower.glb")}, flush=True)
bad = exterior() + plugs()
print("INFO indoor_check", "FAIL" if bad else "PASS", flush=True)
sys.exit(1 if bad else 0)
