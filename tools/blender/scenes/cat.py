"""A cat lying loaf-wise: one round body, a smaller head, small ears, the tail round its paws. Front is -y, head towards +x, floor z=0.
For game_lanes.py, after its own cat():   import cat as newcat; cat = newcat.replacing(cat)
The old cat is still built first and then taken out, so every random number that follows stays what it was."""
import math, random, bpy, bmesh
from mathutils import Vector, noise
from build import at, put
from yonaka import _bm
from green import tube
import green, town_kit

def fur(name, base, dark, light):
    """The kit's painted surface, but its dabs follow the body (UVs in metres, v from tail to nose) and are drawn out into strokes."""
    fresh = name not in bpy.data.materials
    m = town_kit.P(name, base, dark=dark, light=light, scale=15, stretch=(1, .2, 1), wear=0, grime=.3, contrast=1.7)
    if fresh:
        nt = m.node_tree; uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
        for n in nt.nodes:
            if n.type == "MAPPING": nt.links.new(uv.outputs[0], n.inputs["Vector"])
    return m

def form(name, mat, seg, rings, shape, uv):
    """A closed smooth form from one end (t=0) to the other (t=1); shape(t, angle) -> point, uv(t, angle) -> (u, v)."""
    def f(bm):
        lay = bm.loops.layers.uv.new("UVMap"); ends = [bm.verts.new(shape(t, 0)) for t in (0, 1)]
        R = [[bm.verts.new(shape(i / rings, math.tau * j / seg)) for j in range(seg)] for i in range(1, rings)]
        def face(vs, ts):
            q = bm.faces.new(vs); q.smooth = True
            for l, (t, j) in zip(q.loops, ts): l[lay].uv = uv(t, math.tau * j / seg)
        for j in range(seg):
            k = (j + 1) % seg
            face((ends[0], R[0][k], R[0][j]), ((0, j + .5), (1 / rings, j + 1), (1 / rings, j)))
            face((ends[1], R[-1][j], R[-1][k]), ((1, j + .5), (1 - 1 / rings, j), (1 - 1 / rings, j + 1)))
            for i in range(rings - 2):
                a, b = (i + 1) / rings, (i + 2) / rings
                face((R[i][j], R[i][k], R[i + 1][k], R[i + 1][j]), ((a, j), (a, j + 1), (b, j + 1), (b, j)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return put(_bm(name, f), mat)

def body(mat):
    """Haunches behind, a chest in front, flat underneath, all one surface."""
    def shape(t, a):
        x = -.2 + .355 * (1 - math.cos(math.pi * t)) / 2; r = math.sin(math.pi * t) ** .72
        haunch = math.exp(-((x + .095) / .085) ** 2); chest = math.exp(-((x - .075) / .07) ** 2)
        wide, high = .112 * r * (1 + .24 * haunch), .12 * r * (1 + .3 * haunch + .08 * chest)
        y, z = wide * math.cos(a), .1 + high * math.sin(a)
        return (x, y, max(.004 + .002 * abs(y), z))
    form("catbody", mat, 32, 18, shape, lambda t, a: (a * .1, t * .42))

HEAD = Vector((.15, -.062, .228))
def head_point(d, lift=0.):
    """A point on the head in the direction d (from its middle), lift metres above the fur."""
    d = Vector(d).normalized(); cheek = 1 + .14 * math.exp(-((d.z + .3) / .35) ** 2) * d.x * d.x      # wider low down at the sides
    return HEAD + Vector((d.x * .076 * cheek, d.y * .07, d.z * .064)) + d * lift

def head(mat, muzzle):
    def shape(t, a):
        h = -math.cos(math.pi * t); r = math.sin(math.pi * t)
        return head_point((r * math.cos(a), r * math.sin(a), h)) if r > 1e-6 else head_point((0, 0, h))
    o = form("cathead", mat, 28, 16, shape, lambda t, a: (a * .07, t * .2))
    o.data.materials.append(muzzle)
    for f in o.data.polygons:      # a pale muzzle and chin, painted on the same surface
        d = f.center - HEAD
        if d.y < -.035 and (d.x / .034) ** 2 + ((d.z + .024) / .022) ** 2 < 1: f.material_index = 1

def face(M, sleeping):
    ink, pink = M["ink"], M["pink"]
    def line(pts, r, m, lift=.0035): tube("catline", [tuple(head_point(p, lift)) for p in pts], r, m, res=8, resample=5)
    for s in (-1, 1):
        if sleeping:      # two contented arcs
            line([(s * .66, -.74, .14), (s * .48, -.86, 0), (s * .28, -.93, .02), (s * .16, -.95, .13)], .0036, ink)
        else:             # open eyes: a gold almond, a slit and the lid drawn over it
            c, side, up = Vector(head_point((s * .42, -.89, .1), .002)), Vector((1, s * .42, 0)).normalized(), Vector((0, 0, 1))
            def leaf(bm, c=c, side=side):
                V = [bm.verts.new(c + side * .016 * math.cos(k * math.tau / 14) + up * .0105 * math.sin(k * math.tau / 14)) for k in range(14)]
                q = bm.faces.new(V); q.normal_update()
                if q.normal.y > 0: q.normal_flip()
            put(_bm("cateye", leaf), M["gold"], (0, 0, 0))
            tube("catline", [tuple(c + Vector((0, -.0022, k))) for k in (-.009, 0, .009)], .0024, ink, res=4, resample=3)
            tube("catline", [tuple(c + side * x + up * z + Vector((0, -.0025, 0))) for x, z in ((-.018, .001), (-.008, .0105), (.008, .0115), (.019, .004))], .0028, ink, res=4, resample=4)
        for k, z in enumerate((-.26, -.38)):      # whiskers leave the muzzle and droop
            a = head_point((s * .36, -.88, z), .002); tube("catw", [tuple(a), tuple(a + Vector((s * .045, -.012, -.002 - k * .006))), tuple(a + Vector((s * .08, -.006, -.014 - k * .014)))], .0008, M["pale"], res=4, resample=4)
    def nose(bm):
        V = [bm.verts.new(head_point(d, .0045)) for d in ((-.13, -.97, -.2), (.13, -.97, -.2), (0, -.95, -.32))]
        q = bm.faces.new(V); q.normal_update()
        if q.normal.y > 0: q.normal_flip()
    put(_bm("catnose", nose), pink)
    line([(-.2, -.9, -.46), (-.09, -.93, -.5), (0, -.93, -.4), (.09, -.93, -.5), (.2, -.9, -.46)], .0022, ink, .003)

def ears(mat, pink):
    for s in (-1, 1):
        root = head_point((s * .56, -.05, .83), -.012); tip = root + Vector((s * .022, -.004, .058)); wide = Vector((1, -s * .22, -s * .28)).normalized(); deep = Vector((0, 1, 0))
        def ear(bm):
            rows = []
            for t in (0, .35, .7, .92):
                c = root.lerp(tip, t); w = .031 * (1 - t ** 1.6); d = .014 * (1 - t) + .003
                rows.append([bm.verts.new(c + wide * w * math.cos(a) + deep * d * math.sin(a)) for a in (math.tau * k / 16 for k in range(16))])
            end = bm.verts.new(tip)
            for a, b in zip(rows, rows[1:]):
                for k in range(16): bm.faces.new((a[k], a[(k + 1) % 16], b[(k + 1) % 16], b[k])).smooth = True
            for k in range(16): bm.faces.new((rows[-1][k], rows[-1][(k + 1) % 16], end)).smooth = True
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        put(_bm("catear", ear), mat)
        def inner(bm):      # 3 mm in front of the ear's own front
            V = []
            for t, u in ((.16, -1), (.16, 1), (.76, 0)):
                c = root.lerp(tip, t); w = .031 * (1 - t ** 1.6); d = .014 * (1 - t) + .003
                V.append(bm.verts.new(c + wide * w * .6 * u - deep * (d + .003)))
            q = bm.faces.new(V); q.normal_update()
            if q.normal.y > 0: q.normal_flip()
        put(_bm("catinner", inner), pink)

def build(M, name):
    dark = name == "cat"
    coat = fur("catcoat", "3a3340", "1e1a28", "8a7680") if dark else fur("catcoatcream", "e6d2a6", "a9804f", "fff0d0")
    muzzle = fur("catmuzzle", "b9a9a4", "7a6a6e", "e8d8cc") if dark else fur("catmuzzlecream", "f7f1e4", "d0bfa0", "ffffff")
    body(coat); head(coat, muzzle); ears(coat, M["pink"]); face(M, sleeping=not dark)
    for y in (-.085, -.022):      # front paws tucked under the chin, toes forward
        def paw(t, a, y=y):
            x = .155 + .085 * (1 - math.cos(math.pi * t)) / 2; r = math.sin(math.pi * t) ** .6
            return (x, y + .03 * r * math.cos(a), max(.003, .026 + .026 * r * math.sin(a)))
        form("catpaw", muzzle if dark else coat, 24, 8, paw, lambda t, a: (a * .03, t * .09))
    stripe = fur("catstripe", "2a2533", "17121f", "4a3f55") if dark else fur("catstripecream", "cda573", "a9804f", "ead2a4")
    # the tail comes from the haunch and lies round the front, outside the body so that it reads, its tip by the paws
    tube("cattail", [(-.18, -.01, .055), (-.225, -.095, .036), (-.165, -.162, .033), (-.06, -.178, .032), (.05, -.172, .031), (.13, -.155, .033)], .027, stripe, radii=[1.1, 1.05, 1, .95, .9, .85], res=24, resample=8)
    tube("cattail", [(.13, -.155, .033), (.17, -.14, .037), (.198, -.118, .05)], .027, muzzle, radii=[.85, .7, .35], res=24, resample=6)
    o = bpy.context.scene.collection.objects
    for ob in [q for q in o if q.name.startswith("cattail")]:      # the tube's UVs: along the tail, like the strokes on the body
        me = ob.data
        if not me.uv_layers: me.uv_layers.new(name="UVMap")
        lay = me.uv_layers.get("UVMap") or me.uv_layers[0]; lay.name = "UVMap"
        for f in me.polygons:
            for li in f.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co; lay.data[li].uv = (c.z * 1.5 + c.y * .7, c.x)

ROOM_ON_PICTURE = 9

def cat(x, z, y, rz=0, fur="cat", **_):
    """Same arguments as game_lanes.cat: street x, z and height, turn in degrees, fur "cat" (dark) or "cream"."""
    M = town_kit.M; state = random.getstate()
    before = set(bpy.data.objects)
    with at(x, -z, y, rz=rz): build(M, fur)
    # a cat is a few hand-widths on a lane's picture: at the lane's own scale its face got no texels and baked as a black blot
    for o in set(bpy.data.objects) - before: green.dense(o, ROOM_ON_PICTURE)
    random.setstate(state)

def replacing(old):
    """old() draws its random numbers as before; its shapes are taken out again and this cat is put where it was."""
    def both(x, z, y, rz=0, fur="cat", loaf=True):
        before = set(bpy.data.objects); old(x, z, y, rz=rz, fur=fur, loaf=loaf)
        for o in set(bpy.data.objects) - before: bpy.data.objects.remove(o)
        cat(x, z, y, rz=rz, fur=fur)
    return both
