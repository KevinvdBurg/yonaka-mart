"""Shared Blender kit for Yonaka Mart.

Every scene script imports this. The look comes from three steps:
1. painted() materials: broken brush colour, light worn edges, hue-shifted crevices
2. bake(): Cycles bakes colour and light into textures, once per light group
   ("cool" = sky/outside, "warm" = lamps/inside) so the game can fade between them
3. a Kuwahara filter turns the baked texture into flat brush dabs

Units are metres, Z up, and -Y is the front (it becomes +Z in three.js).
"""
import bpy, bmesh, math, os, random, sys, time
import numpy as np
from mathutils import Vector, Matrix, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.environ.get("YONAKA_OUT") or os.path.join(ROOT, "public", "models")   # tools/blender/swap.sh bakes to a side folder first
FONTS = os.path.join(ROOT, "assets", "fonts")
HDR = 4.0            # baked light is stored as sqrt(value / HDR); the runtime undoes it
PREPARE = "--prepare" in sys.argv   # lay out UVs, export the .glb and save a .blend; bake_one.py then bakes group by group
QUALITY = 100        # 100 = without loss. 88 gave square blocks of colour on dark walls (WebP keeps colour in squares of 8 to 16 pixels)
HOOKS = {}           # HOOKS["uv"](ob) runs after the bake layout is made (green.py gives near things more room). Empty: nothing changes
QUICK = "--quick" in sys.argv   # small, noisy bake for iterating

PAL = dict(
    ink="1f1a2b", night="1d2b4a", indigo="2f4673", teal="3f8f94", sky="7cc3bd",
    peach="f4b08a", coral="e8836b", gold="f2c14e", honey="ffc873", cream="f3e3c3",
    plaster="d9c7a3", wood="8a5a3c", woodDark="54382f", woodLight="b98455",
    tile="3d5b66", tileBlue="4a6f86", rust="a4553a", iron="4b4a52", copper="b9714a",
    moss="6d8a4a", leaf="4f7a4b", leafDark="2f5548", vermilion="d2452f", red="b8392e",
    stone="7d8084", stoneDark="565b66", paper="f6ecd2", white="f7f1e4", jade="5aa58a",
    broth="b8742c", daikon="efdcae", egg="c98a4b", nori="26332c", konnyaku="6a615c",
)

# Blender's glTF export rounds positions to 12 bits, which is 2 mm at 2 to 4 m from the middle of a scene: labels sank into their packets.
# 17 bits is 0.06 mm there. It is a constant in the exporter, not an option, so it is set here, for every script that exports.
from io_scene_gltf2.io.exp import meshopt as _meshopt
assert _meshopt.EXP_FILTER_BITS >= 12; _meshopt.EXP_FILTER_BITS = 17

def reset(seed=7):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed); np.random.seed(seed)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = d.type == "METAL"
    s.cycles.device = "GPU"
    s.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("World"); s.world = w; w.use_nodes = True
    return s

def col(c, a=1.0):
    """Palette name or hex -> linear RGBA."""
    h = PAL.get(c, c).lstrip("#")
    v = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v) + (a,)

def mix(a, b, t):
    a = col(a) if isinstance(a, str) else a; b = col(b) if isinstance(b, str) else b
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3)) + (1,)

# ---------------------------------------------------------------- materials
def _nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out

def painted(name, base, dark=None, light=None, scale=3.0, stretch=(1, 1, .35), wear=.55,
            grime=.6, contrast=1.0, image=None):
    """Hand-painted surface. scale = brush dabs per metre; stretch squashes dabs along an axis."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m, nt, out = _nodes(name); N = nt.nodes.new; L = nt.links.new
    b = col(base) if isinstance(base, str) else base
    dk = (col(dark) if isinstance(dark, str) else dark) or mix(tuple(x * .5 for x in b[:3]) + (1,), "indigo", .28)
    lt = (col(light) if isinstance(light, str) else light) or mix(tuple(min(1, x * 1.35 + .02) for x in b[:3]) + (1,), "peach", .18)
    tc = N("ShaderNodeTexCoord"); mp = N("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
    geo = N("ShaderNodeNewGeometry"); L(geo.outputs["Position"], mp.inputs["Vector"])
    warp = N("ShaderNodeTexNoise"); warp.inputs["Scale"].default_value = scale * .7
    L(mp.outputs[0], warp.inputs["Vector"])
    add = N("ShaderNodeVectorMath"); add.operation = "MULTIPLY_ADD"
    L(warp.outputs["Color"], add.inputs[0]); add.inputs[1].default_value = (.35 / scale * 3,) * 3
    L(mp.outputs[0], add.inputs[2])
    n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale * 2.2; n.inputs["Detail"].default_value = 5
    L(add.outputs[0], n.inputs["Vector"])
    ramp = N("ShaderNodeValToRGB"); e = ramp.color_ramp.elements
    c = .17 / contrast
    e[0].position = .5 - c * 1.2; e[0].color = mix(dk, b, .35); e[1].position = .5 + c * 1.3; e[1].color = mix(b, lt, .55)
    k = e.new(.5 - c * .25); k.color = b
    L(n.outputs["Fac"], ramp.inputs[0]); colour = ramp.outputs[0]
    if image:
        uv = N("ShaderNodeUVMap"); uv.uv_map = "UVMap"
        im = N("ShaderNodeTexImage"); im.image = bpy.data.images.load(image, check_existing=True)
        L(uv.outputs[0], im.inputs[0])
        mm = N("ShaderNodeMix"); mm.data_type = "RGBA"; mm.blend_type = "MIX"; mm.inputs[0].default_value = .1
        L(im.outputs[0], mm.inputs[6]); L(colour, mm.inputs[7]); colour = mm.outputs[2]
    if grime:
        ao = N("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .22; ao.samples = 8
        r = N("ShaderNodeMapRange"); r.inputs[1].default_value = .95; r.inputs[2].default_value = .35
        r.inputs[3].default_value = 0; r.inputs[4].default_value = grime
        L(ao.outputs["AO"], r.inputs[0])
        g = N("ShaderNodeMix"); g.data_type = "RGBA"; L(r.outputs[0], g.inputs[0]); L(colour, g.inputs[6]); g.inputs[7].default_value = dk
        colour = g.outputs[2]
    if wear:
        bv = N("ShaderNodeBevel"); bv.inputs["Radius"].default_value = .022; bv.samples = 6
        dot = N("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"
        L(bv.outputs[0], dot.inputs[0]); L(geo.outputs["True Normal"], dot.inputs[1])
        r = N("ShaderNodeMapRange"); r.inputs[1].default_value = .995; r.inputs[2].default_value = .86
        r.inputs[3].default_value = 0; r.inputs[4].default_value = wear
        L(dot.outputs["Value"], r.inputs[0])
        brk = N("ShaderNodeMath"); brk.operation = "MULTIPLY"; L(r.outputs[0], brk.inputs[0])
        br = N("ShaderNodeMapRange"); br.inputs[1].default_value = .38; br.inputs[2].default_value = .55; L(n.outputs["Fac"], br.inputs[0])
        L(br.outputs[0], brk.inputs[1])
        g = N("ShaderNodeMix"); g.data_type = "RGBA"; L(brk.outputs[0], g.inputs[0]); L(colour, g.inputs[6]); g.inputs[7].default_value = lt
        colour = g.outputs[2]
    d = N("ShaderNodeBsdfDiffuse"); L(colour, d.inputs[0]); L(d.outputs[0], out.inputs[0])
    return m

def glow(name, color, strength=3.0, group="warm", image=None, edge=None, ring=False):
    """Light-giving surface. Only lit while its light group bakes."""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m, nt, out = _nodes(name)
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = col(color) if isinstance(color, str) else color
    e.inputs[1].default_value = strength; nt.links.new(e.outputs[0], out.inputs[0])
    if image:
        uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
        im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(image, check_existing=True)
        nt.links.new(uv.outputs[0], im.inputs[0]); nt.links.new(im.outputs[0], e.inputs[0])
    elif edge:   # hot centre, deeper colour towards the rim, uneven like lit paper
        N, L = nt.nodes.new, nt.links.new
        uv = N("ShaderNodeUVMap"); uv.uv_map = "UVMap"; sp = N("ShaderNodeSeparateXYZ"); L(uv.outputs[0], sp.inputs[0])
        def dist(o):
            a = N("ShaderNodeMath"); a.operation = "SUBTRACT"; L(o, a.inputs[0]); a.inputs[1].default_value = .42
            b = N("ShaderNodeMath"); b.operation = "ABSOLUTE"; L(a.outputs[0], b.inputs[0]); return b.outputs[0]
        k = dist(sp.outputs[1])
        if not ring: q = N("ShaderNodeMath"); q.operation = "MAXIMUM"; L(k, q.inputs[0]); L(dist(sp.outputs[0]), q.inputs[1]); k = q.outputs[0]
        geo = N("ShaderNodeNewGeometry"); no = N("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 5; L(geo.outputs["Position"], no.inputs["Vector"])
        j = N("ShaderNodeMath"); j.operation = "MULTIPLY_ADD"; L(no.outputs["Fac"], j.inputs[0]); j.inputs[1].default_value = .5; L(k, j.inputs[2])
        r = N("ShaderNodeValToRGB"); el = r.color_ramp.elements; el[0].position = .3; el[0].color = col(color) if isinstance(color, str) else color; el[1].position = .82; el[1].color = col(edge)
        L(j.outputs[0], r.inputs[0]); L(r.outputs[0], e.inputs[0])
    m["group"] = group; m["strength"] = strength
    return m

# ---------------------------------------------------------------- geometry
def put(ob, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), group=None, bevel=0, wobble=0, seg=2):
    ob.location = loc; ob.rotation_euler = [math.radians(r) for r in rot]
    if ob.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(ob)
    if mat: ob.data.materials.clear(); ob.data.materials.append(mat)
    if group: ob["bake"] = group
    if bevel:
        b = ob.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(35)
        b.harden_normals = False
    if wobble: handmade(ob, wobble)
    return ob

def handmade(ob, amount=.01, freq=1.3):
    """Push vertices with smooth noise so nothing is perfectly straight."""
    o = Vector([random.uniform(-50, 50) for _ in range(3)])
    for v in ob.data.vertices:
        v.co += noise.noise_vector((v.co + o) * freq) * amount
    return ob

def _bm(name, fn):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); fn(bm); bm.to_mesh(me); bm.free()
    return bpy.data.objects.new(name, me)

def box(name, size, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), group=None, bevel=.012, wobble=.004, cuts=0, uv=None):
    """Bevelled, slightly crooked box. uv=(u0,v0,u1,v1) maps an atlas cell on the front (-Y) face."""
    def f(bm):
        bmesh.ops.create_cube(bm, size=1)
        if cuts: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        lay = bm.loops.layers.uv.new("UVMap"); u = uv or (0, 0, 1, 1)
        for fc in bm.faces:
            fc.normal_update(); n = fc.normal
            for lp in fc.loops:
                c = lp.vert.co
                a = c.x / size[0] + .5 if abs(n.x) < .5 else c.y / size[1] + .5
                b = c.z / size[2] + .5 if abs(n.z) < .5 else c.y / size[1] + .5
                lp[lay].uv = (u[0] + a * (u[2] - u[0]), u[1] + b * (u[3] - u[1]))
    return put(_bm(name, f), mat, loc, rot, group, bevel, wobble)

def lathe(name, profile, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), group=None, seg=28, smooth=True, wobble=.002, cap=True):
    """Spin [(radius, z), ...] around Z. Bowls, pots, bottles, lanterns, statues."""
    def f(bm):
        rings = [[bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)] for r, z in profile]
        for a, b in zip(rings, rings[1:]):
            for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
        if cap:
            if profile[0][0] > 1e-4: bm.faces.new(list(reversed(rings[0])))
            if profile[-1][0] > 1e-4: bm.faces.new(rings[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for fc in bm.faces: fc.smooth = smooth
        lay = bm.loops.layers.uv.new("UVMap"); zs = [z for _, z in profile]; lo, hi = min(zs), max(zs)
        for fc in bm.faces:
            for lp in fc.loops:
                c = lp.vert.co; lp[lay].uv = (math.atan2(c.x, -c.y) / (2 * math.pi) + .5, (c.z - lo) / (hi - lo + 1e-6))
    ob = put(_bm(name, f), mat, loc, rot, group, 0, wobble)
    return ob

def tube(name, points, radius=.02, mat=None, group=None, res=8, resample=6, radii=None):
    """Smooth pipe, cable or limb through points."""
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = max(1, res // 4)
    cu.resolution_u = resample; cu.use_fill_caps = True
    sp = cu.splines.new("NURBS" if len(points) > 2 else "POLY"); sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (*p, 1); sp.points[i].radius = radii[i] if radii else 1
    sp.use_endpoint_u = True; sp.order_u = min(4, len(points))
    tmp = bpy.data.objects.new(name + "_c", cu); bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    return put(ob, mat, group=group)

def text(name, body, font, size, mat=None, loc=(0, 0, 0), rot=(90, 0, 0), group=None, depth=.01, vertical=False, align="CENTER"):
    """Japanese or Latin lettering as geometry. font is a file name in assets/fonts."""
    cu = bpy.data.curves.new(name, "FONT"); cu.font = bpy.data.fonts.load(os.path.join(FONTS, font), check_existing=True)
    cu.body = "\n".join(body) if vertical else body
    cu.size = size; cu.extrude = depth; cu.align_x = align; cu.align_y = "CENTER"; cu.space_line = .95; cu.resolution_u = 4
    tmp = bpy.data.objects.new(name + "_c", cu); bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    return put(bpy.data.objects.new(name, me), mat, loc, rot, group)

def lamp(name, kind, loc, energy, color="honey", size=.3, group="warm", rot=(0, 0, 0), size_y=None):
    """Light that belongs to one bake group. kind: POINT, AREA, SPOT, SUN."""
    l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = col(color)[:3] if isinstance(color, str) else color
    if kind == "AREA":
        l.size = size
        if size_y: l.shape = "RECTANGLE"; l.size_y = size_y
    elif kind == "SUN": l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = [math.radians(r) for r in rot]
    o["group"] = group; bpy.context.scene.collection.objects.link(o); return o

def sky(top="teal", horizon="peach", strength=.6, ground="indigo"):
    """Gradient sky used as cool-group ambient light."""
    w = bpy.context.scene.world; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    tc = N("ShaderNodeTexCoord"); sx = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Generated"], sx.inputs[0])
    r = N("ShaderNodeValToRGB"); mr = N("ShaderNodeMapRange"); mr.inputs[1].default_value = -1; L(sx.outputs[2], mr.inputs[0]); L(mr.outputs[0], r.inputs[0])
    e = r.color_ramp.elements; e[0].position = .42; e[0].color = col(ground); e[1].position = .85; e[1].color = col(top)
    k = e.new(.53); k.color = col(horizon)
    b = N("ShaderNodeBackground"); L(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = strength; w["strength"] = strength
    L(b.outputs[0], N("ShaderNodeOutputWorld").inputs[0]); b.name = "BG"

# ---------------------------------------------------------------- baking
def _group_on(g):
    for o in bpy.data.objects:
        if o.type == "LIGHT": o.hide_render = o.get("group") != g or bool(o.get("off"))
    for m in bpy.data.materials:
        if "group" in m:
            for n in m.node_tree.nodes:
                if n.type == "EMISSION": n.inputs[1].default_value = m["strength"] if m["group"] == g else 0
    w = bpy.context.scene.world; bg = w.node_tree.nodes.get("BG")
    if bg: bg.inputs[1].default_value = w.get("strength", 0) if g == "cool" else 0

def kuwahara(a, r):
    """Edge-keeping brush filter: each pixel takes the calmest of its four neighbouring squares."""
    if r < 1: return a
    h, w = a.shape[:2]; lum = a @ np.array([.3, .59, .11], np.float32)
    def integral(x): return np.pad(np.cumsum(np.cumsum(x, 0, dtype=np.float64), 1), ((1, 0), (1, 0)) + ((0, 0),) * (x.ndim - 2))
    p = np.pad(a, ((r, r), (r, r), (0, 0)), "edge"); pl = np.pad(lum, r, "edge")
    I, S, S2 = integral(p), integral(pl), integral(pl * pl); n = (r + 1) ** 2
    best = np.full((h, w), np.inf); out = np.empty_like(a)
    def win(J, y, x): return J[y + r + 1:y + r + 1 + h, x + r + 1:x + r + 1 + w] - J[y:y + h, x + r + 1:x + r + 1 + w] - J[y + r + 1:y + r + 1 + h, x:x + w] + J[y:y + h, x:x + w]
    for y in (0, r):
        for x in (0, r):
            m = win(S, y, x) / n; v = win(S2, y, x) / n - m * m; k = v < best
            best[k] = v[k]; out[k] = (win(I, y, x) / n)[k]
    return out

def bake(scene_name, group, size=2048, samples=192, brush=3, lights=("cool", "warm"), margin=.004):
    """Bake every object tagged with this group into <scene>_<group>_<light>.webp and join them.

    Returns the joined object. Everything else in the file still casts light and shadow on it.
    """
    t0 = time.time(); s = bpy.context.scene
    if QUICK: size //= 4; samples = max(16, samples // 8); brush = max(1, brush // 3)
    obs = [o for o in bpy.data.objects if o.get("bake") == group and o.type == "MESH"]
    if not obs: raise SystemExit(f"nothing tagged for bake group {group}")
    dg = bpy.context.evaluated_depsgraph_get()
    for o in obs:      # apply modifiers and transforms
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.transform(o.matrix_world); o.modifiers.clear(); o.data = me; o.parent = None; o.matrix_world = Matrix()
        if o.data.uv_layers.get("UVMap") is None: o.data.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); ob = obs[0]; ob.name = f"{group}"
    lay = ob.data.uv_layers.new(name="bake"); ob.data.uv_layers.active = lay; lay.active_render = True
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=0, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    if "uv" in HOOKS: HOOKS["uv"](ob)
    ob["bake_args"] = f"{size} {samples} {brush} {chr(44).join(lights)}"
    if not PREPARE: bake_textures(scene_name, group, ob, size, samples, brush, lights, t0)
    return ob

def bake_textures(scene_name, group, ob, size, samples, brush, lights, t0):
    s = bpy.context.scene; bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    ob.data.uv_layers.active = ob.data.uv_layers["bake"]
    s.cycles.samples = samples; s.render.bake.margin = max(4, size // 256); s.render.bake.margin_type = "EXTEND"
    s.render.bake.use_clear = True; peak = 0
    for o in bpy.data.objects:      # ob["hide_for"] = "ground,shelter": things that move away must not leave their shadow or light in those groups
        h = group in str(o.get("hide_for", "")).split(",")
        if o.type == "LIGHT": o["off"] = h
        elif o.get("hide_for"): o.hide_render = h
    for g in lights:
        _group_on(g)
        im = bpy.data.images.new(f"{group}_{g}", size, size, float_buffer=True, alpha=False); im.colorspace_settings.name = "Non-Color"
        for slot in ob.material_slots:
            nt = slot.material.node_tree; t = nt.nodes.get("BAKE") or nt.nodes.new("ShaderNodeTexImage"); t.name = "BAKE"; t.image = im
            nt.nodes.active = t; t.select = True
        bpy.ops.object.bake(type="COMBINED")
        a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(size, size, 4)[..., :3]
        a = np.sqrt(np.clip(a / HDR, 0, 1))
        peak = max(peak, float(np.percentile(a, 99)))
        a = kuwahara(kuwahara(a.astype(np.float32), brush), max(1, brush // 2))
        im8 = bpy.data.images.new(f"{group}_{g}_8", size, size, alpha=False); im8.colorspace_settings.name = "Non-Color"
        b = np.ones((size, size, 4), np.float32); b[..., :3] = a; im8.pixels.foreach_set(b.ravel())
        im8.filepath_raw = os.path.join(OUT, f"{scene_name}_{group}_{g}.webp"); im8.file_format = "WEBP"
        im8.save(quality=QUALITY)
        for slot in ob.material_slots: slot.material.node_tree.nodes.remove(slot.material.node_tree.nodes["BAKE"])
        bpy.data.images.remove(im)
    if peak < .12: raise RuntimeError(f"{scene_name}/{group} baked black (brightest 1% is {peak:.3f}): lights or colours are missing")
    print(f"BAKE {scene_name}/{group} {size}px tris={sum(len(p.vertices) - 2 for p in ob.data.polygons)} {time.time() - t0:.0f}s", flush=True)

def export(scene_name):
    """Write <scene>.glb. Baked groups keep only their bake UVs; tag live objects with ob['live']=True."""
    if PREPARE:   # UV layout differs between Blender runs, so textures must be baked from this exact file
        os.makedirs(os.path.join(ROOT, ".cache"), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, ".cache", f"{scene_name}.blend"), compress=True)
    keep = [o for o in bpy.data.objects if o.type == "MESH" and (o.get("bake") or o.get("live"))]
    bpy.ops.object.select_all(action="DESELECT")
    for o in keep:
        o.hide_set(False); o.select_set(True)
        if o.get("bake"):
            while o.data.uv_layers.get("UVMap") and len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers["UVMap"])
            o.data.materials.clear()
            # only after the .blend is saved: bake_one still needs these colours
            while o.data.color_attributes: o.data.color_attributes.remove(o.data.color_attributes[0])
    p = os.path.join(OUT, f"{scene_name}.glb")
    bpy.ops.export_scene.gltf(filepath=p, use_selection=True, export_format="GLB", export_extras=True, export_apply=True,
                              export_materials="PLACEHOLDER", export_yup=True, export_normals=False,
                              export_meshopt_compression_enable=True)
    print(f"EXPORT {p} {os.path.getsize(p) / 1e6:.2f} MB", flush=True)

def preview(path, cam, target, lens=35, size=(960, 540), samples=48, lights=("cool", "warm")):
    """Fast Blender render for checking shapes. Never show this as in-game quality."""
    s = bpy.context.scene; c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(c)
    c.location = cam; c.rotation_euler = (Vector(target) - Vector(cam)).to_track_quat("-Z", "Y").to_euler(); c.data.lens = lens
    s.camera = c; s.render.resolution_x, s.render.resolution_y = size; s.cycles.samples = samples; s.cycles.use_denoising = True
    for o in bpy.data.objects:
        if o.type == "LIGHT": o.hide_render = o.get("group") not in lights
    s.render.filepath = path; s.render.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(c)
