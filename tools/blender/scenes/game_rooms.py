"""The seven given rooms as the street sees them: pieces of the crooked house itself, in the tower's own paint, tiles and light.
They are built onto the finished exterior (exterior.py is imported as it is), so what they lean on is really there while they bake.
Every room bakes alone with the tower: the other rooms cast no light or shadow on it, because they come in any order.
Coordinates: the street, Blender (x, y, z) = three (x, -z, y). usage: swap.sh quick game_rooms   |   run.sh game_rooms --preview [--rooms garden,lost] [--only owner]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import exterior as X
from exterior import *
import build, yonaka
from yonaka import painted as P

# The tower's boxes that carry a room, by the frames of exterior.py: x, y, z, turn, lean.
CREAM = dict(x=.40, y=.85, z=6.65, rz=-5, ry=1.8)       # the wide cream one with the gable to the street, w 2.9 d 2.3 h 1.95
RAIL = dict(x=3.30, y=.35, z=6.50, rz=8, ry=3.5)        # the wooden one on the right with the balcony, w 1.7 d 1.7 h 1.55
TOP = dict(x=1.10, y=.75, z=9.30, rz=6, ry=-2.2)        # the plaster one above, w 2.1 d 1.8 h 1.6
CROWN = dict(x=.60, y=.75, z=11.55, rz=-7, ry=2.8)      # the smallest, right at the top, w 1.35 d 1.3 h 1.2
C = {}
def paints():
    C.update(maple0=P("maple0", "b8482a", scale=5, wear=0, grime=.1), maple1=P("maple1", "c4502c", scale=6, wear=0, grime=.2), maple2=P("maple2", "e08a3c", scale=6, wear=0, grime=.1), wist=P("wist", "9a7cc4", light="d8c4ee", scale=8, wear=0, grime=.1),
        wist2=P("wist2", "7a5aa8", light="b49ad8", scale=8, wear=0, grime=.1), brass=P("brass", "c08a34", light="f2c450", scale=6), fox=P("fox", "d8752a", scale=5, wear=0, grime=.2), brick=P("brick", "a4553a", light="d08a64", scale=9, wear=.5))
    C["silh"] = P("silh", "6a3a24", wear=0, grime=0)      # what stands behind lit paper: brown, never black

# ------------------------------------------------ small parts
def post(x, y, z0, z1, t=.14, m="dark"): box("cp", (t, t, z1 - z0), M[m], (x, y, (z0 + z1) / 2), bevel=.018, cuts=1, wobble=.008)
def rail(a, b, t=.12, m="dark", d=None):
    """A squared timber from a to b."""
    a, b = Vector(a), Vector(b); v = b - a; q = v.to_track_quat("X", "Z").to_euler(); box("hb", (v.length, d or t, t), M[m], tuple((a + b) / 2), [math.degrees(e) for e in q], bevel=.016, cuts=1, wobble=.007)
def sheet(name, pts, m, thick=.05, along=(0, 1, 0)):
    """A flat wall of any outline, with thickness."""
    n = len(pts); k = Vector(along) * thick; V = [tuple(p) for p in pts] + [tuple(Vector(p) + k) for p in pts]
    ob = GB.mesh(name, V, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], M[m] if isinstance(m, str) else m)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(ob.data); bm.free(); return ob
def pane(w, h, k, x, y, z, nx=1, ny=1, m="dark", t=.024, frame=.05):
    """Lit paper in a frame, 22 mm and more in front of the wall at y."""
    box("pane", (w, .02, h), lit[k], (x, y - .034, z), wobble=0, bevel=0)
    if frame:
        for s in (-1, 1): box("fr", (frame, .1, h + frame * 2), M[m], (x + s * (w + frame) / 2, y - .045, z), bevel=.01); box("fr", (w, .1, frame), M[m], (x, y - .045, z + s * (h + frame) / 2), bevel=.01)
    for i in range(1, nx): box("mu", (t, .035, h), M[m], (x + w * (i / nx - .5), y - .055, z), bevel=0)
    for j in range(1, ny): box("mu", (w, .03, t), M[m], (x, y - .053, z + h * (j / ny - .5)), bevel=0)
def flash(a, b, w=.16): rail(a, b, w, "sdark", .1)      # the strip that closes a roof against what it meets
def letters(body, font, size, m, x, y, z, vertical=False):
    """Flat lettering, one sheet of few triangles: nobody stands closer than nine metres."""
    cu = bpy.data.curves.new("rs", "FONT"); cu.font = bpy.data.fonts.load(os.path.join(FONTS, font), check_existing=True); cu.body = "\n".join(body) if vertical else body
    cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.space_line = .95; cu.resolution_u = 1
    t = bpy.data.objects.new("rs_c", cu); bpy.context.scene.collection.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    K.put(bpy.data.objects.new("rs", me), M[m], (x, y, z), (90, 0, 0))
def sign(body, size, x, y, z, w, h, m="pale", tm="ink", vertical=False):
    box("hs", (w, .05, h), M[m], (x, y, z), bevel=.012); letters(body, HIRA, size, tm, x, y - .034, z, vertical)
def glowlamp(x, y, z, r=.09, h=.2): lantern(r, h, paperlit, M["ink"], (x, y, z), cord=.12)
def spill(x, y, z, e=5): light("rl", "POINT", (x, y, z), e, "ffa94d", .3)      # the same lamp that hangs before every window of the tower
def fern(x, y, z, h, n=6, m=None, lean=.5):
    for k in range(n): a = (k / (n - 1) * 2 - 1) * lean; e = h * R(.55, .95); GB.mesh("lf", [(x - .008, y, z), (x + .008, y, z), (x + a * h * .5 + .024, y - .003, z + h * .6), (x + a * h, y - .003, z + e), (x + a * h * .5 - .024, y - .003, z + h * .62)], [(0, 1, 2, 4), (4, 2, 3)], m or C["silh"])
def bunch(x, y, z, L, m):       # one hanging cluster of wisteria
    lathe("ws", [(0, 0), (.045, -.03), (.05, -L * .35), (.026, -L * .75), (0, -L)], m, (x, y, z), (R(-6, 6), R(-6, 6), 0), seg=6, wobble=.008)

# ------------------------------------------------ the rooms
def garden():
    """A glazed winter room: its roof runs on from the wooden room's roof, its floor lies on the main roof, its side is the cream room's wall."""
    x0, x1, yf, yb = -3.02, -1.04, -1.42, -.12; sill, head = 6.72, 7.50
    # its foot follows the two roofs it stands on, a hand deep in the tiles
    sheet("kick", [(x0, yf, 6.2), (-2.6, yf, 5.93), (-2.2, yf, 5.70), (-1.72, yf, 5.48), (-1.6, yf, 5.48), (-1.6, yf, 5.88), (x1, yf, 5.88), (x1, yf, sill), (x0, yf, sill)], "cream", .08)
    slope = lambda y: 7.44 + .70 * max(0, 1 - (.06 - y) / 1.86) ** 1.25 - .06
    for x, k in ((x0, .08), (x1 - .08, .08)): a, b = (6.1, 6.1) if x < -2 else (5.88, 6.45); sheet("kick", [(x, yf, a), (x, yb + .15, b), (x, yb + .15, sill), (x, yf, sill)], "cream", k, (1, 0, 0)); sheet("cheek", [(x, yf, head)] + [(x, y, slope(y)) for y in (yf, -1.0, -.5, yb + .1)] + [(x, yb + .1, head)], "cream", k, (1, 0, 0))
    bays = [x0 + .05 + (x1 - x0 - .1) * i / 3 for i in range(4)]
    for x, z in zip(bays, (6.15, 5.74, 5.52, 5.88)): post(x, yf - .01, z, head + .05, .12)
    rail((x0 - .1, yf - .02, sill), (x1 + .05, yf - .02, sill), .11, d=.2); rail((x0 - .14, yf - .02, head), (x1 + .05, yf - .02, head), .13)
    for i in range(3):
        a, b = bays[i] + .06, bays[i + 1] - .06; pane(b - a, head - sill - .11, (2, 0, 1)[i], (a + b) / 2, yf + .06, (sill + head) / 2 - .005, 3, 3, "wood", .02, 0)
    for s, x in ((-1, x0), (1, x1)):
        with at(x, (yf + yb) / 2 - .05, 0, rz=90 * s): pane(.86, head - sill - .11, 1, 0, 0, (sill + head) / 2, 3, 3, "wood", .02)
        rail((x + s * .01, yf, sill), (x + s * .01, yb, sill), .1); rail((x + s * .01, yf, head), (x + s * .01, yb, head), .11)
        post(x + s * .0, yb - .02, 6.1 if s < 0 else 6.4, head, .11)
    # what grows inside, against the light
    g = yf + .005
    for x, h, n in ((-2.80, .5, 5), (-2.42, .30, 4), (-2.0, .56, 5), (-1.55, .36, 4), (-1.22, .5, 4)): lathe("pt", [(.05, 0), (.07, .1), (0, .1)], C["silh"], (x, g, sill + .055), seg=8); fern(x, g - .004, sill + .14, h)
    tube("mt", [(-2.2, g, sill + .05), (-2.24, g, 7.1), (-2.16, g, head)], .035, C["silh"], res=4)
    # roof: under the eave of the wooden room behind, against the cream wall on the right
    with at((x0 + x1) / 2 - .06, .06, 7.44): tiles(x1 - x0 + .42, 1.86, .70, M["tile"], M["dark"], up=.05)
    flash((x0 - .1, .03, 8.12), (x1 + .06, .03, 8.12)); flash((x1 + .02, -1.4, 7.62), (x1 + .02, -.05, 8.12), .1)
    tube("barge", [(x0 - .25, .06 - 1.86 * t, 7.44 + .70 * (1 - t) ** 1.25 + .05 * t - .05) for t in (0, .33, .66, 1)], .05, M["sdark"], res=4, resample=3)
    # the maple has long outgrown the room
    mx, my = -2.34, -.92; tube("trunk", [(mx, my, 7.3), (mx - .05, my, 7.95), (mx + .06, my - .02, 8.3), (mx - .02, my, 8.62)], .075, M["bark"], radii=[1.2, 1, .75, .4], res=8); lathe("col", [(.17, -.05), (.16, .05), (.1, .1), (0, .1)], M["sdark"], (mx - .03, my, 7.76), (14, 0, 0), seg=10)
    for dx, dz, dy, r in ((-.42, .30, -.05, .33), (.36, .24, .0, .30), (-.03, .56, .05, .38)):
        tube("limb", [(mx, my, 8.1), (mx + dx * .6, my + dy, 8.32 + dz * .4), (mx + dx, my + dy, 8.35 + dz)], .034, M["bark"], radii=[1.2, .8, .3], res=4, resample=3)
        c = (mx + dx, my + dy, 8.42 + dz); GB.rock(c, r * .52, C["maple0"], (1.15, 1, .7), sub=2, rough=.5, smooth=True); leaves(c, (r * 1.15, r, r * .72), 84, .19, C["maple1"], inner=.8); leaves((c[0], c[1], c[2] + r * .15), (r * 1.05, r * .95, r * .66), 46, .16, C["maple2"], inner=.88)
    # the old flower arch, now the wisteria along the eave and round the middle bay
    vy = -1.80
    tube("vine", [(x0 - .1, yf - .09, 6.75), (x0 - .08, yf - .1, 7.2), (x0 - .04, vy, 7.42), (-2.4, vy, 7.36), (-1.7, vy, 7.38), (x1 - .02, vy, 7.34)], .022, M["bark"], res=4, resample=2)
    for i in range(17): x = x0 + .02 + (x1 - x0 - .06) * i / 16; m = abs(i / 8 - 1); bunch(x, vy + R(-.03, .05), 7.38 + R(-.02, .02), .13 + .15 * m + R(0, .06), C["wist" if i % 3 else "wist2"])
    leaves((-2.03, vy, 7.42), (1.06, .09, .07), 60, .12, M["leaf1"], inner=.4)
    box("sill", (1.98, .2, .045), M["wood"], ((x0 + x1) / 2, yf - .14, sill - .07), bevel=.01)
    for x, r, k in ((-2.72, .075, "round"), (-1.35, .065, "low")): green.plant((x, yf - .15, sill - .04), r, k, .05)
    spill(-2.0, yf - .5, 7.1, 6); spill(-2.0, yf - .55, 6.55, 3)      # the second one for the wall under the window

def lost():
    """A storeroom of plaster standing in the roof of the wooden room on the right: shutters, a loading door and a hoist."""
    with at(**RAIL):
        w, d, z0, h = 1.46, 1.34, 1.58, 3.02; f = -d / 2
        box("rm", (w, d, h - z0), M["plaster"], (0, 0, (z0 + h) / 2), bevel=.03, cuts=2, wobble=.015)
        for x in (-1, 1):
            for y in (-1, 1): post(x * (w / 2 - .02), y * (d / 2 - .01), z0, h, .14)
            rail((x * (w / 2 + .01), f, h - .06), (x * (w / 2 + .01), -f, h - .06), .13)
        for y in (-1, 1): rail((-w / 2 - .07, y * (d / 2 + .01), h - .06), (w / 2 + .07, y * (d / 2 + .01), h - .06), .13); flash((-w / 2 - .06, y * (d / 2 + .05), 1.83), (w / 2 + .06, y * (d / 2 + .05), 1.83), .12)
        with at(0, 0, h, rz=90): gable(d, w, .6, M["tile"], M["sdark"], M["plaster"], over=.24, up=.12, boards=M["dark"])
        # the loading door, open and lit, with what people left behind
        cz = 2.38; pane(.64, .80, 2, 0, f, cz, 1, 1, "wood", frame=.07); y = f - .052
        for z in (cz - .4, cz - .1, cz + .17): box("sh", (.64, .035, .028), C["silh"], (0, y, z), bevel=0)
        for x, z, a, b, m in ((-.22, cz - .38, .14, .16, "verm"), (-.06, cz - .38, .12, .2, "teal"), (.2, cz - .38, .18, .13, "ochre"), (-.2, cz - .08, .16, .12, "jade"), (.19, cz - .08, .14, .19, "rose")): box("pc", (a, .05, b), M[m], (x, y, z + b / 2), bevel=.008); box("ps", (.018, .054, b), M["cream"], (x, y, z + b / 2), bevel=0)
        lathe("bear", [(0, 0), (.055, .02), (.058, .09), (.032, .125), (.048, .16), (.03, .205), (0, .21)], M["ochre"], (0, y, cz - .08), seg=10)
        for x, m in ((-.2, "verm"), (0, "gold"), (.2, "navy")): lathe("cap", [(0, .1), (.05, .085), (.075, .03), (.085, 0), (0, 0)], M[m], (x, y, cz + .19), seg=10)
        for s in (-1, 1):
            with at(s * .40, f - .05, cz, rz=s * -16):       # its shutters stand open
                box("sh", (.33, .035, .86), M["teal"], (s * .165, 0, 0), bevel=.01); [box("sl", (.26, .02, .035), M["jade"], (s * .165, -.022, -.34 + k * .114), (18, 0, 0), bevel=0) for k in range(7)]
        sign("わすれもの", .125, 0, f - .1, 2.92, .84, .17)
        # hoist
        by = f - .86; rail((0, .3, 3.27), (0, by, 3.27), .1); tube("hk", [(0, f - .03, 3.0), (0, by + .32, 3.22)], .035, M["dark"], res=4)
        lathe("wh", [(0, -.03), (.085, -.03), (.06, 0), (.085, .03), (0, .03)], M["iron"], (0, by + .1, 3.15), (0, 90, 0), seg=14)
        with at(.0, by + .1, 0):
            tube("rope", [(-.02, .07, 3.14), (.0, .05, 2.92)], .011, M["ochre"], res=4); tube("rope", [(.02, -.07, 3.14), (.16, -.02, 2.5), (.34, .5, 2.02)], .009, M["ochre"], res=4)
            for k, (m, a) in enumerate((("verm", -19), ("gold", -7), ("navy", 5), ("jade", 17))):      # a bundle of umbrellas goes up
                with at(-.0 + (k - 1.5) * .05, .05 + .03 * (k % 2), 2.62, ry=a): tube("um", [(0, 0, -.32), (0, 0, .02), (0, 0, .27)], .036, M[m], radii=[.3, 1.2, .45], res=8, resample=3); tube("uh", [(0, 0, .26), (0, 0, .36), (.03, 0, .39), (.06, 0, .35)], .011, M["dark"], res=4, resample=3)
            tube("tie", [(-.12, -.0, 2.66), (0, -.03, 2.65), (.12, .0, 2.66)], .014, M["cream"], res=4)
        # and one stands open on the tiles to dry
        with at(-.58, f - .30, 1.80, rx=62, rz=-24):
            seg = 16
            for k in range(2):
                V = [(0, 0, .17)] + [(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((.17, .125), (.33, 0)) for a in (i * math.tau / seg for i in range(seg))]
                F = [f_ for i in range(seg) if (i // 2) % 2 == k for f_ in ((0, 1 + i, 1 + (i + 1) % seg), (1 + i, 1 + seg + i, 1 + seg + (i + 1) % seg, 1 + (i + 1) % seg))]; ob = GB.mesh("umo", V, F, M["verm" if k else "cream"], True); so = ob.modifiers.new("s", "SOLIDIFY"); so.thickness = .012
            tube("ums", [(0, 0, .2), (0, 0, -.32)], .011, M["dark"], res=4)
        with at(.05, -f, 2.42, rz=180): pane(.48, .5, 1, 0, 0, 0, 2, 3)
        spill(0, f - .55, 2.3)

def tea():
    """A dormer in the left slope of the big gable: one round window, a kettle in it."""
    with at(-.71, .55, 8.50, rz=-3, ry=-1):
        w, d, h = 1.28, 1.40, 1.56; f = -d / 2
        box("rm", (w, d, h), M["cream"], (0, 0, h / 2), bevel=.03, cuts=2, wobble=.015)
        for x in (-1, 1):
            for y in (-1, 1): post(x * (w / 2 - .02), y * (d / 2 - .01), 0, h, .13)
            rail((x * (w / 2 + .01), f, h - .06), (x * (w / 2 + .01), -f, h - .06), .12)
        for y in (-1, 1): rail((-w / 2 - .07, y * (d / 2 + .01), h - .06), (w / 2 + .07, y * (d / 2 + .01), h - .06), .13)
        flash((-w / 2 - .08, f - .04, .13), (w / 2 + .02, f - .04, .69), .12); rail((-w / 2 + .02, f - .005, .42), (w / 2 - .02, f - .005, .42), .07)
        with at(0, 0, h, rz=90): gable(d, w, .62, M["tile"], M["sdark"], M["cream"], over=.26, up=.12, boards=M["dark"])
        cx, cz, r = -.13, .97, .35; y = f - .036
        lathe("pane", [(0, 0), (r, 0), (r, .02), (0, .02)], lit[2], (cx, y, cz), (90, 0, 0), seg=28)
        lathe("ring", [(r - .01, 0), (r - .01, .06), (r + .075, .06), (r + .085, .02), (r + .08, -.03)], M["dark"], (cx, y + .01, cz), (90, 0, 0), seg=28, cap=False)
        for dx in (-.12, .12): box("mu", (.022, .025, 2 * math.sqrt(r * r - dx * dx)), M["dark"], (cx + dx, y - .034, cz), bevel=0)
        for dz in (-.1, .14): box("mu", (2 * math.sqrt(r * r - dz * dz), .022, .022), M["dark"], (cx, y - .032, cz + dz), bevel=0)
        lathe("ket", [(.0, 0), (.09, .01), (.105, .06), (.07, .115), (.03, .125), (.015, .15), (0, .155)], C["silh"], (cx - .02, y - .022, cz - .315), seg=12); tube("ksp", [(cx + .06, y - .02, cz - .27), (cx + .13, y - .02, cz - .23), (cx + .16, y - .02, cz - .18)], .015, C["silh"], res=4, resample=3); tube("kh", [(cx - .1, y - .02, cz - .23), (cx - .02, y - .02, cz - .11), (cx + .06, y - .02, cz - .23)], .009, C["silh"], res=4, resample=4)
        for k in range(3): a = -.05 + k * .05; tube("stm", [(cx + a, y - .021, cz - .1), (cx + a + .02, y - .021, cz + .0), (cx + a - .015, y - .021, cz + .1)], .006, M["cream"], radii=[1, .8, .1], res=4, resample=3)
        # a fox-coloured curtain over the top of the window, and fox tails on the ridge
        tube("nrod", [(cx - .46, f - .15, cz + .475), (cx + .46, f - .15, cz + .475)], .014, M["dark"], res=4)
        for i in range(3): box("nor", (.27, .012, .13), C["fox"], (cx + (i - 1) * .285, f - .15, cz + .405), (R(-3, 3), 0, 0), bevel=0, wobble=.012, cuts=3); box("nh", (.27, .014, .025), M["cream"], (cx + (i - 1) * .285, f - .151, cz + .355), bevel=0)
        for y_, s in ((-d / 2 - .36, -1), (d / 2 + .36, 1)): tube("tail", [(0, y_, h + .80), (0, y_ + s * .13, h + .92), (0, y_ + s * .1, h + 1.06)], .06, C["fox"], radii=[.7, 1.1, .8], res=8); tube("tailw", [(0, y_ + s * .105, h + 1.04), (0, y_ + s * .02, h + 1.17)], .05, M["cream"], radii=[.95, .1], res=8)
        glowlamp(w / 2 - .1, f - .2, 1.04, .07, .17)
        with at(-.05, -f, .95, rz=180): pane(.5, .5, 3, 0, 0, 0, 3, 2)
        spill(cx, f - .5, .95)

def workshop():
    """A lean-to: its roof starts under the verge of the bedroom house and comes down over the roof of the shop."""
    x0, x1, yf, yb = 3.36, 5.26, -2.30, -.04
    under = lambda x: 4.66 + .72 * max(0, 1 - (x - 3.36) / 2.24) ** 1.25 - .06
    top = [(x, under(x)) for x in (x0, 3.9, 4.5, x1)]
    sheet("rm", [(x0, yf, 3.35), (x1, yf, 3.2)] + [(x, yf, z) for x, z in top[::-1]], "wood", .1); sheet("rm", [(x1 - .1, yf, 3.2), (x1 - .1, yb, 3.2), (x1 - .1, yb, under(x1)), (x1 - .1, yf, under(x1))], "wood", .1, (1, 0, 0))
    for x in (x0 + .14, 4.62, x1 - .03): post(x, yf - .01, 3.2, under(x) + .02, .14)
    post(x1 - .02, yb - .1, 3.2, under(x1), .13)
    rail((x0, yf - .01, 4.16), (x1 + .05, yf - .01, 4.16), .11); rail((x0, yf - .01, under(x0) - .05), (x1 + .06, yf - .01, under(x1) - .04), .12); rail((x1 + .01, yf, under(x1) - .06), (x1 + .01, yb, under(x1) - .06), .12)
    for i in range(12): x = x0 + .1 + i * .155; box("bat", (.03, .03, under(x) - 3.3), M["dark"], (x, yf - .012, (under(x) + 3.3) / 2), bevel=0)
    with at(3.36, (yf + yb) / 2, 4.66, rz=90): tiles(yb - yf + .5, 2.24, .72, M["tile"], M["dark"], up=.05)
    flash((3.42, yf - .2, 5.40), (3.42, yb, 5.40), .11); tube("barge", [(3.36 + 2.24 * t, yf - .23, 4.66 + .72 * (1 - t) ** 1.25 + .05 * t - .05) for t in (0, .33, .66, 1)], .05, M["sdark"], res=4, resample=3)
    # the bench window, tools on their hooks
    pane(.94, .54, 2, 4.06, yf, 4.52, 4, 1, "dark"); g = yf - .052
    box("sh", (.94, .03, .035), C["silh"], (4.06, g, 4.30), bevel=0)
    tube("hm", [(3.70, g, 4.42), (3.70, g, 4.70)], .013, C["silh"], res=4); box("hmh", (.12, .02, .05), C["silh"], (3.70, g, 4.70), bevel=0)
    GB.mesh("saw", [(3.86, g, 4.60), (4.13, g, 4.52), (4.13, g, 4.58), (3.86, g, 4.72)], [(0, 1, 2, 3)], C["silh"]); box("sah", (.06, .02, .13), C["silh"], (3.85, g, 4.66), bevel=.01)
    tube("lc", [(4.27, g, 4.79), (4.27, g, 4.68)], .006, C["silh"], res=4); lathe("ls", [(.02, .07), (.085, 0), (0, 0)], C["silh"], (4.27, g, 4.60), seg=10); lathe("vs", [(.05, 0), (.03, .03), (.03, .07), (.06, .09), (0, .09)], C["silh"], (4.05, g, 4.31), seg=8)
    for k in range(3): tube("ch", [(4.40 + k * .045, g, 4.32), (4.41 + k * .05, g, 4.46)], .009, C["silh"], res=4)
    pane(.36, .30, 1, 4.92, yf, 4.38, 2, 2)
    box("sill", (1.12, .18, .045), M["wood"], (4.06, yf - .1, 4.18), bevel=.01)
    with at(x1, -1.2, 4.12, rz=90): pane(.7, .5, 3, 0, 0, 0, 3, 2)
    # a cog for a sign, on an arm under the verge, and the stove's chimney
    cy = yf - .30; cx, cz = 5.10, 4.98; tube("arm", [(5.10, yf - .02, 4.72), (5.10, yf - .1, 4.98), (5.10, cy + .02, 4.98)], .022, M["iron"], res=4)
    lathe("cog", [(.075, -.022), (.165, -.022), (.165, .022), (.075, .022), (.075, -.022)], C["brass"], (cx, cy, cz), (90, 0, 0), seg=18, cap=False); lathe("hub", [(0, -.03), (.04, -.03), (.04, .03), (0, .03)], M["iron"], (cx, cy, cz), (90, 0, 0), seg=10)
    for k in range(9): a = k * math.tau / 9; box("tooth", (.06, .042, .06), C["brass"], (cx + .185 * math.cos(a), cy, cz + .185 * math.sin(a)), (0, -math.degrees(a), 0), bevel=.006)
    for k in range(3): a = k * math.pi / 3 + .3; tube("spk", [(cx - .09 * math.cos(a), cy, cz - .09 * math.sin(a)), (cx + .09 * math.cos(a), cy, cz + .09 * math.sin(a))], .013, C["brass"], res=4)
    qx, qy = 4.86, -.86; box("chim", (.27, .27, 1.35), C["brick"], (qx, qy, 5.15), bevel=.014, cuts=2, wobble=.012); box("chc", (.35, .35, .07), M["sdark"], (qx, qy, 5.80), bevel=.014); [box("chl", (.05, .05, .12), M["dark"], (qx + a * .12, qy + b * .12, 5.89), bevel=0) for a in (-1, 1) for b in (-1, 1)]; box("chr", (.40, .40, .04), M["tile"], (qx, qy, 5.97), (4, 0, 0), bevel=.01)
    glowlamp(3.62, yf - .2, 4.86, .07, .16)
    spill(4.1, yf - .5, 4.55)

def weaving():
    """The drying loft: in the right half of the upper roof, its own roof under the eave of the top room, cloth hanging out on poles."""
    with at(**TOP):
        x0, x1, yf, yb = .10, 1.22, -.62, .62; hi, lo, run = 3.04, 2.64, 1.36
        under = lambda x: lo + (hi - lo) * max(0, 1 - (x - x0) / run) ** 1.25 - .06
        for y, k in ((yf, .07), (yb - .07, .07)): sheet("rm", [(x0, y, 1.85), (x1, y, 1.85), (x1, y, under(x1)), (.66, y, under(.66)), (x0, y, under(x0))], "wood", k)
        sheet("rm", [(x1 - .07, yf, 1.85), (x1 - .07, yb, 1.85), (x1 - .07, yb, under(x1)), (x1 - .07, yf, under(x1))], "wood", .07, (1, 0, 0))
        for x in (x0 + .07, x1 - .02): post(x, yf - .01, 1.8, under(x), .12)
        post(x1 - .02, yb, 1.8, under(x1), .12)
        rail((x0, yf - .01, 1.98), (x1 + .05, yf - .01, 1.98), .11); rail((x0, yf - .01, under(x0) - .05), (x1 + .06, yf - .01, under(x1) - .05), .11); rail((x1 + .01, yf, 2.02), (x1 + .01, yb, 2.02), .1); rail((x1 + .01, yf, under(x1) - .05), (x1 + .01, yb, under(x1) - .05), .1)
        flash((x0 - .02, yf - .07, 1.90), (x1 + .08, yf - .07, 1.90), .1); flash((x1 + .06, yf, 1.93), (x1 + .06, 0, 2.36), .1); flash((x1 + .06, 0, 2.36), (x1 + .06, yb, 1.93), .1)
        with at(x0, 0, lo, rz=90): tiles(yb - yf + .44, run, hi - lo, M["blue"], M["dark"], up=.04)
        flash((x0 + .03, yf - .16, hi + .03), (x0 + .03, yb + .1, hi + .03), .1); tube("barge", [(x0 + run * t, yf - .2, lo + (hi - lo) * (1 - t) ** 1.25 + .04 * t - .045) for t in (0, .33, .66, 1)], .042, M["sdark"], res=4, resample=3)
        # the loom in the window
        cx, cz, w, h = .60, 2.38, .74, .56; pane(w, h, 0, cx, yf, cz, 1, 1); g = yf - .052
        for s in (-1, 1): box("lo", (.03, .02, h), C["silh"], (cx + s * .29, g, cz), bevel=0)
        for z in (cz + .22, cz - .03, cz - .24): box("lo", (.62, .02, .026), C["silh"], (cx, g - .004, z), bevel=0)
        for i in range(13): box("wp", (.006, .012, .46), C["silh"], (cx - .25 + i * .0417, g, cz), bevel=0)
        for i, m in enumerate(("verm", "cream", "navy", "gold")): box("wv", (.52, .016, .045), M[m], (cx, g - .012, cz - .215 + i * .046), bevel=0)
        with at(x1, 0, 2.38, rz=90): pane(.5, .36, 2, 0, 0, 0, 2, 2)
        # poles from under the eave, with what came out of the dye today
        for x in (x0 + .02, x1 + .14): tube("pol", [(x, yf + .1, 2.60), (x, yf - .62, 2.68)], .02, M["wood"], res=4)
        for y, z in ((yf - .28, 2.64), (yf - .56, 2.67)): tube("pol", [(x0 - .12, y, z), (x1 + .28, y, z)], .017, M["pale"], res=4)
        for x, y, w_, L, m, t in ((1.18, yf - .28, .24, .62, "navy", "white"), (.94, yf - .56, .0, 0, "", ""), (.04, yf - .56, .22, .70, "verm", "cream"), (1.10, yf - .56, .22, .52, "gold", "white"), (1.34, yf - .56, .19, .78, "teal", "white")):
            if not m: continue
            z = 2.655 if y < yf - .4 else 2.63; box("clo", (w_, .012, L), M[m], (x, y, z - L / 2), (R(-3, 3), R(-1, 1), R(-4, 4)), bevel=0, wobble=.03, cuts=5); box("clb", (w_ * .98, .018, .05), M[t], (x, y, z - L + .09), bevel=0, wobble=.012, cuts=1)
        spill(cx, yf - .45, 2.35, 4)

def postroom():
    """A bay on the roof of the shop, between the balcony and the left room: a wall of pigeon holes with the light on behind it."""
    with at(-2.43, -1.78, 0, rz=1.5):
        w, d, z0, h = 1.46, 1.46, 3.25, 5.02; f = -d / 2
        box("rm", (w, d, h - z0), M["plaster"], (0, 0, (z0 + h) / 2), bevel=.03, cuts=2, wobble=.012)
        for x in (-1, 1): post(x * (w / 2 - .02), f + .01, z0, h, .14); rail((x * (w / 2 + .01), f, h - .06), (x * (w / 2 + .01), -f, h - .06), .12)
        rail((-w / 2 - .07, f - .01, h - .06), (w / 2 + .07, f - .01, h - .06), .13); rail((-w / 2, f - .01, 4.17), (w / 2, f - .01, 4.17), .11)
        with at(0, .02, h, rz=90): gable(d + .1, w, .52, M["tile"], M["sdark"], M["plaster"], over=.2, up=.08, boards=M["dark"])
        # pigeon holes
        cw, ch, nx, ny = .235, .205, 5, 3; W_, H_ = cw * nx, ch * ny; cz = 4.24 + H_ / 2 + .03; pane(W_, H_, 2, 0, f, cz, frame=.045, m="wood")
        for i in range(nx + 1): box("ph", (.022, .12, H_), M["wood"], (-W_ / 2 + i * cw, f - .085, cz), bevel=0)
        for j in range(ny + 1): box("ph", (W_, .13, .022), M["wood"], (0, f - .09, cz - H_ / 2 + j * ch), bevel=0)
        for i in range(nx):
            for j in range(ny):
                k = (i * 3 + j * 5) % 7
                if k in (0, 3): continue
                x, z = -W_ / 2 + (i + .5) * cw, cz - H_ / 2 + j * ch + .011; m = ("cream", "white", "sky", "pink", "white", "gold", "cream")[k]; m = "jade" if m == "sky" else m
                for q in range(1 + k % 2): box("let", (.125, .012, .095), M[m if not q else "white"], (x - .03 + q * .06, f - .065 - q * .02, z + .055), (0, (k - 3) * 5 + q * 11, 0), bevel=0); lathe("seal", [(0, 0), (.015, 0), (0, .004)], M["verm"], (x - .03 + q * .06, f - .074 - q * .02, z + .06), (90, 0, 0), seg=8)
        box("sill", (w + .1, .3, .05), M["wood"], (0, f - .15, 4.185), bevel=.012, cuts=1); [tube("bk", [(s * .55, f, 3.9), (s * .55, f - .25, 4.15)], .03, M["dark"], res=4) for s in (-1, 1)]
        for x, a, b, m, r in ((-.55, .24, .15, "ochre", 6), (-.33, .15, .1, "rose", -8), (-.53, .15, .11, "pale", -5)): z = 4.21 + (.15 if m == "pale" else 0); box("pcl", (a, .17, b), M[m], (x, f - .17, z + b / 2), (0, 0, r), bevel=.008); box("pst", (.02, .176, b + .004), M["verm"], (x, f - .17, z + b / 2), (0, 0, r), bevel=0)
        # the red box, on the counter now
        with at(.54, f - .17, 4.21): lathe("pb", [(.075, 0), (.075, .03), (.062, .04), (.062, .22), (.08, .225), (.08, .25), (.05, .29), (0, .305)], M["verm"], seg=14); box("pbs", (.07, .01, .014), M["ink"], (0, -.064, .19), bevel=0); box("pbl", (.055, .008, .06), M["white"], (0, -.062, .12), bevel=0)
        lathe("yu", [(0, 0), (.15, 0), (.15, .025), (0, .025)], M["cream"], (0, f - .035, h + .17), (90, 0, 0), seg=20); letters("〒", HIRA, .2, "verm", 0, f - .068, h + .17)
        # weather vane: an envelope that knows where it is going
        vy = f - .05; tube("van", [(0, vy, h + .6), (0, vy, h + 1.0)], .013, M["iron"], res=4); tube("van", [(-.2, vy, h + .84), (.2, vy, h + .84)], .009, M["iron"], res=4); GB.mesh("arr", [(.18, vy, h + .90), (.27, vy, h + .84), (.18, vy, h + .78), (.18, vy + .012, h + .90), (.27, vy + .012, h + .84), (.18, vy + .012, h + .78)], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], M["iron"])
        box("env", (.25, .022, .165), M["white"], (0, vy, h + 1.06), (0, -7, 0), bevel=.005); [tube("ens", [(s * .11, vy - .014, h + 1.13), (0, vy - .014, h + 1.045)], .006, M["rust"], res=4) for s in (-1, 1)]
        spill(0, f - .55, 4.6)

def lookout():
    """The cap: a small belvedere standing astride the topmost ridge, round the shrine that was always there."""
    with at(**CROWN):
        px, py = .64, .60; deck, eave = 1.99, 3.12
        for x in (-1, 1):
            for y in (-1, 1): post(x * px, y * py, 1.22, eave, .11)
            rail((x * px, -py - .1, deck), (x * px, py + .1, deck), .11); rail((x * px, -py, 2.42), (x * px, py, 2.42), .055, "verm"); rail((x * px, -py, eave - .04), (x * px, py, eave - .04), .1)
            for k in range(5): box("bl", (.03, .03, .4), M["verm"], (x * px, -py + .2 + k * .2, 2.22), bevel=0)
            tube("br", [(x * px, -py - .01, 2.86), (x * (px - .24), -py - .01, eave - .06)], .028, M["dark"], res=4)
            box("sk", (.05, py * 2 + .06, .74), M["wood"], (x * (px - .01), 0, 1.60), bevel=0, cuts=1, wobble=.006)      # boards down to the tiles: a turret, not a table
            box("dk", (.2, py * 2, .035), M["pale"], (x * (px - .12), 0, deck + .06), bevel=.006, cuts=1)
        for y in (-1, 1): box("sk", (px * 2, .05, .74), M["wood"], (0, y * (py - .01), 1.60), bevel=0, cuts=1, wobble=.006)
        for y in (-1, 1): rail((-px - .1, y * py, deck), (px + .1, y * py, deck), .11); rail((-px - .06, y * py, eave - .04), (px + .06, y * py, eave - .04), .1)
        for a, b in ((-px, -.36), (.52, px)): rail((a, -py, 2.42), (b, -py, 2.42), .055, "verm")
        for x in (-.5, -.38): box("bl", (.03, .03, .4), M["verm"], (x, -py, 2.22), bevel=0)
        with at(0, 0, eave): gable(px * 2 + .06, py * 2 + .06, .52, M["blue"], M["sdark"], M["plaster"], over=.27, up=.13, boards=M["dark"])
        # the weather side is closed: plaster with a round window, lit, the same from the hill
        sheet("rm", [(-px, py - .05, deck), (px, py - .05, deck), (px, py - .05, eave - .06), (-px, py - .05, eave - .06)], "plaster", .07)
        for s in (-1, 1):
            with at(0, py - .015, 0, rz=0 if s < 0 else 180):
                y = -.071; lathe("pane", [(0, 0), (.27, 0), (.27, .02), (0, .02)], lit[2], (0, y, 2.70), (90, 0, 0), seg=22); lathe("ring", [(.26, 0), (.26, .05), (.32, .05), (.33, -.02)], M["dark"], (0, y + .01, 2.70), (90, 0, 0), seg=22, cap=False)
                for q in (0, 1): box("mu", (.54 if q else .02, .02, .02 if q else .54), M["dark"], (0, y - .03, 2.70), bevel=0)
        # and a band of lit paper under the eave, for the street: from below nobody sees the back wall
        for x in (-.33, .33): pane(.52, .19, 2, x, -py - .01, 2.93, 3, 1, frame=.035)
        # the bell, and the telescope at the rail
        lathe("bell", [(0, 0), (.02, 0), (.115, -.02), (.12, .02), (.1, .06), (.085, .17), (.05, .215), (0, .225)], C["brass"], (-.40, -.36, 2.66), seg=18); tube("bh", [(-.40, -.36, 2.88), (-.40, -.36, 3.06)], .014, M["iron"], res=4); tube("br", [(-.40, -.36, 2.66), (-.41, -.38, 2.46)], .01, M["verm"], res=4); rail((-px, -.36, 3.06), (px, -.36, 3.06), .06)
        hub = Vector((.42, -.34, 2.50)); v = Vector((.55, -.62, .42)).normalized()
        for a in (.3, 2.4, 4.5): tube("leg", [tuple(hub), (hub.x + .1 * math.cos(a), hub.y + .1 * math.sin(a), deck + .06)], .012, M["dark"], res=4)
        for a, b, r, m in ((-.2, -.02, .026, C["brass"]), (-.02, .24, .038, M["navy"]), (.24, .29, .046, C["brass"])): tube("tel", [tuple(hub + v * a), tuple(hub + v * b)], r, m, res=8)
        # three streamers from the corner of the eave
        tube("fp", [(px + .02, -py, 3.1), (px + .10, -py - .02, 4.0)], .018, M["dark"], res=4); lathe("fk", [(0, -.03), (.035, 0), (0, .035)], M["gold"], (px + .10, -py - .02, 4.02), seg=8)
        for k, (m, L) in enumerate((("verm", .52), ("cream", .44), ("teal", .36))): box("fl", (L, .01, .09), M[m], (px + .09 + L / 2, -py - .02, 3.90 - k * .12), (0, 6, 0), bevel=0, wobble=.035, cuts=4)
        glowlamp(-px + .02, -py - .15, 2.66, .075, .18)
        spill(0, -.2, 2.75, 4)

ROOMS = dict(garden=garden, lost=lost, tea=tea, workshop=workshop, weaving=weaving, post=postroom, lookout=lookout)

def main():
    arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None
    names = (arg("--rooms") or ",".join(ROOMS)).split(","); names = [n for n in names if n in ROOMS]
    for o in bpy.data.objects:      # the exterior only stands there
        for k in ("bake", "live"):
            if k in o: del o[k]
    paints(); build.LOD[0] = 1.3
    for i, n in enumerate(ROOMS):
        if n not in names: continue
        random.seed(40 + i); before = set(bpy.data.objects)
        with group("tower"): ROOMS[n]()      # the tower's own rule for bevels
        for o in set(bpy.data.objects) - before:
            o["hide_for"] = ",".join("room_" + m for m in names if m != n)
            if o.type == "MESH": o["bake"] = "room_" + n
            b = o.name.split(".")[0]
            if b in ("rs", "leaves", "ws", "let"): green.dense(o, 2.6 if b == "rs" else 1.8)
    if "--save" in sys.argv: bpy.context.view_layer.update()
    # 1024 gives a room the 18,000 texels a square metre and more that the tower has (16,000). A quick bake takes a quarter of a side: from 1024 that would be mush, so it starts at 2048
    GB.PICS = os.path.join(ROOT, "captures", "tmp", "annex")
    GB.finish("game_rooms", [("room_" + n, 2048 if yonaka.QUICK else 1024, 64) for n in names], (("owner", (.35, -10.4, 1.62), (.35, 0, 7.1), 21), ("left", (-6.2, -10.5, 1.62), (0, 0, 7.4), 24), ("right", (6.2, -10.5, 1.62), (1, 0, 7.4), 24), ("back", (-6, 13, 8.5), (.6, 0, 8), 24), ("near", (-1.6, -8.5, 6.5), (-1.7, 0, 7.4), 30), ("high", (2.8, -8.5, 9.0), (2.0, 0, 9.0), 26), ("cap", (-.6, -5.5, 12.4), (.7, 0, 13.2), 34), ("low", (4.2, -7.5, 4.0), (4.2, 0, 4.8), 34)))

if __name__ == "__main__": main()
