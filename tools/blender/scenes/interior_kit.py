"""Helpers shared by the INTERIOR scenes (stairs, shop details). Positions are three.js (x, y up, z); T() turns them into Blender's.
Units built with unit() have local X = width, -Y = front, Z = up."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from build import *
from yonaka import box, lathe, tube, _bm
import build

R = random.uniform; V = Vector
MATS = {}                                   # a scene fills this: name -> material
def m_(k): return MATS[k] if isinstance(k, str) else k
def T(x, y, z): return (x, -z, y)
def B(mat, x, y, z, sx, sy, sz, rot=(0, 0, 0), **kw):
    """Box by three.js centre and size (sx wide, sy tall, sz deep)."""
    return box(kw.pop("n", "b"), (sx, sz, sy), m_(mat), T(x, y, z), rot, **kw)
FACE = {"+z": 0, "-z": 180, "+x": 90, "-x": -90}
def unit(x, z, face="+z", y=0): return at(x, -z, y, rz=FACE[face])
def lb(mat, x, y, z, sx, sy, sz, rot=(0, 0, 0), **kw):
    """Box in a unit's local Blender frame (x right, y back, z up)."""
    return box(kw.pop("n", "b"), (sx, sy, sz), m_(mat), (x, y, z), rot, **kw)
def cyl(mat, x, y, z, r, h, seg=12, rot=(0, 0, 0), top=None):
    return lathe("cy", [(0, 0), (r, 0), (r if top is None else top, h), (0, h)], m_(mat), (x, y, z), rot, seg=seg, smooth=False, wobble=0)
def disc(mat, x, y, z, r, t=.006, seg=18): return cyl(mat, x, y, z, r, t, seg, (90, 0, 0))

def text(name, body, font, size, mat, loc=(0, 0, 0), rot=(90, 0, 0), vertical=False):
    """Flat lettering facing the reader."""
    cu = bpy.data.curves.new(name, "FONT"); cu.font = bpy.data.fonts.load(os.path.join(build.Y.FONTS, font), check_existing=True)
    cu.body = "\n".join(body) if vertical else body
    cu.size = size; cu.align_x = cu.align_y = "CENTER"; cu.space_line = .95; cu.resolution_u = 2
    tmp = bpy.data.objects.new(name + "_c", cu); bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    return put(bpy.data.objects.new(name, me), m_(mat), loc, rot)

def soft(mat, x, y, z, sx, sy, sz, r=.02, seg=3, rot=(0, 0, 0), taper=None, wobble=.0015, cuts=0):
    """Moulded shape: a box with truly round edges that catch light. taper=(kx, ky) scales the top face."""
    def f(bm):
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            kx, ky = taper if taper and v.co.z > 0 else (1, 1)
            v.co = V((v.co.x * sx * kx, v.co.y * sy * ky, v.co.z * sz))
        if cuts: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        for q in bm.faces: q.smooth = True
        bm.loops.layers.uv.new("UVMap")
    ob = put(_bm("sf", f), m_(mat), (x, y, z), rot, None, 0, wobble)
    b = ob.modifiers.new("b", "BEVEL"); b.width = min(r, sx * .49, sy * .49, sz * .49); b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(35); b.harden_normals = True
    return ob

def prism(mat, prof, w, x=0, y=0, z=0, r=.012, seg=3, rot=(0, 0, 0)):
    """A side outline [(y, z), ...] pulled w wide along local X, edges rounded. For sloped housings."""
    def f(bm):
        a = [bm.verts.new((-w / 2, p, q)) for p, q in prof]; c = [bm.verts.new((w / 2, p, q)) for p, q in prof]; n = len(prof)
        bm.faces.new(a); bm.faces.new(c[::-1])
        for i in range(n): bm.faces.new((a[i], c[i], c[(i + 1) % n], a[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for q in bm.faces: q.smooth = True
        bm.loops.layers.uv.new("UVMap")
    ob = put(_bm("pr", f), m_(mat), (x, y, z), rot, None, 0, .001)
    b = ob.modifiers.new("b", "BEVEL"); b.width = r; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(20); b.harden_normals = True
    return ob

def cull(ob, test):
    """Drop faces nobody can see: test(centre, normal) in the object's own frame."""
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if test(f.calc_center_median(), f.normal)], context="FACES"); bm.to_mesh(ob.data); bm.free(); return ob

def tris(where=""):
    dg = bpy.context.evaluated_depsgraph_get(); n = {}
    for o in bpy.data.objects:
        if o.type != "MESH": continue
        k = o.get("bake") or ("live" if o.get("live") else "helper"); n[k] = n.get(k, 0) + sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).to_mesh().polygons)
    print("INFO tris", where, n, sum(n.values()), flush=True)

def views(folder, prefix, cams, T=T, lens=19, size=(1000, 562), samples=32):
    """--preview: eye-height renders. --only=a,b picks some."""
    d = os.path.join(ROOT, "captures", "tmp", "w1-interior", folder); only = [a[7:].split(",") for a in sys.argv if a.startswith("--only=")]
    for o in bpy.data.objects:
        if o.get("live"): o.hide_render = False
    for k, (c, t) in cams.items():
        if only and k not in only[0]: continue
        preview(os.path.join(d, f"{prefix}_{k}.png"), T(*c), T(*t), lens, size, samples)
