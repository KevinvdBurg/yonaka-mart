"""Rooms of the tower that belong to TOWER-ART-2: lost and found, the workshop with its gallery, the night post.
Everything shared (materials, shell, sash, doorway, small helpers, finish, main) is in game_tower.py and belongs to TOWER-ART.
Loaded only by game_tower.main("lost" | "workshop" | "post"). Run as before: run.sh game_tower_post --preview."""
import game_tower
from game_tower import *
from game_tower import _bm

game_tower.NAMES["post"] = (NAMES["post"][0], NAMES["post"][1], "rust")      # strong red only where it means "come here"
_hung = hung
def hung(*a, **k):
    """The shared lantern, but with a small tuft instead of the peg: in these rooms one stands right beside it."""
    x, y, z, r, h = a[:5]; _hung(*a, **k)
    for o in [o for o in bpy.context.scene.collection.objects if o.name.startswith("tas") and not o.get("done")]: bpy.data.objects.remove(o)
    b = T(x, y - h / 2, z); tube("tuf", [(b[0], b[1], b[2] - .03), (b[0], b[1], b[2] - .055)], .0035, M["ink"], res=4); turned("verm", [(0, 0), (.0075, 0), (.0085, .02), (.004, .034), (0, .036)], b[0], b[1], b[2] - .088, 10)
_patch = patch
def patch(mat, pts, y):
    """A flat painted shape always turned to the reader: a reversed one bakes black."""
    return _patch(mat, pts if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) > 0 else pts[::-1], y)
def sheet(*pts):
    """Dark backing seen from both sides."""
    tri3("dark", *pts); tri3("dark", *pts[::-1])
def seal(x0, x1, z0, z1, y):
    """Dark edge under the ends of the floor boards, or the sky shows as white dots along the walls."""
    for z in (z0 - .006, z1 + .006): B("dark", (x0 + x1) / 2, y - .04, z, x1 - x0 + .1, .1, .008, bevel=0, wobble=0)
    for x in (x0 - .006, x1 + .006): B("dark", x, y - .04, (z0 + z1) / 2, .008, .1, z1 - z0 + .1, bevel=0, wobble=0)
def teacup(x, y, z, m="cream", tea="maple2", r=.034):
    turned(m, [(0, 0), (r * .6, 0), (r * .66, .006), (r * .95, .03), (r, .056), (r * .92, .056), (r * .86, .04), (0, .04)], x, y, z, 20); turned(tea, [(0, .046), (r * .9, .046)], x, y, z, 18, cap=False)
def stool(x, z, y, m, h=.42, r=.17):
    """Three legs and a cushion, pushed in after use."""
    with at(*T(x, y, z), rz=R(0, 90)):
        turned("wood", [(0, h - .035), (r - .01, h - .035), (r, h - .025), (r, h - .008), (r - .012, h), (0, h)], seg=24)
        for a in (0, 2.09, 4.19): tube("sl", [(r * .6 * math.cos(a), r * .6 * math.sin(a), h - .03), (r * 1.02 * math.cos(a), r * 1.02 * math.sin(a), 0)], .016, M["dark"], res=8)
        turned(m, [(0, h - .002), (r * .86, h), (r * .97, h + .018), (r * .9, h + .042), (r * .4, h + .05), (0, h + .046)], seg=24, wob=.004); turned("gold", [(0, 0), (.012, .001), (0, .007)], 0, 0, h + .046, 8)

# ---- lost and found -----------------------------------------------------------------------------------------
def lost():
    x0, x1, z0, z1, y, h = 1.45, 4.45, .30, 3.30, 4.2, 2.25
    M["lwall"] = P("lwall", "cdbb98", scale=1.6, stretch=(1, 1, .7), grime=.35); M["bluew"] = P("bluew", "5f7d80", scale=4, stretch=(1, 1, .2)); M["bluew2"] = P("bluew2", "4c686e", scale=4, stretch=(1, 1, .2))      # dusty blue with green in it: never purple
    M["screen"] = glow("screen2", "ffe2ae", .95, edge="da8e4c"); M["seam"] = glow("seam", "f0b878", .7); M["lglass"] = glow("lglass", "ffdca8", .75, edge="e0a060", ring=True); M["mend"] = glow("mend", "fff0d0", .95)
    shell("lost", x0, x1, z0, z1, y, h, "lwall", ("floorx", "x"), [(2.10, 3.50, 5.05, 5.95)], door="w")
    boards("dark", x0, x1, z0, z1, y + h + .02, "z", .2, -.03, ("dark", "wood")); [beam3((x0, y + h - .05, z), (x1, y + h - .05, z), .11) for z in (.9, 2.1, 3.1)]; posts(x0, x1, z0, z1, y, h); seal(x0, x1, z0, z1, y)
    sash("z", z1, -1, 2.10, 3.50, 5.05, 5.95, 4, 2, "dark", "wood")
    bl = ("bluew", "bluew2", "bluew"); dado("z", z1, -1, x0, x1, y, .8, bl); dado("x", x0, 1, EZ + DW / 2 + .09, z1, y, .8, bl)
    # ---- the paper screen, lit from behind: here the owners' shadows come (free: z 0.95..2.75, y 5.05..6.30)
    with on("x", x1, 1.85, -1, y):
        lb("screen", 0, -.235, 1.475, 1.8, .004, 1.27, bevel=0, wobble=0); [lb("seam", 0, -.2375, q, 1.8, .001, .007, bevel=0, wobble=0) for q in (1.27, 1.69)]; [lb("seam", q, -.2375, 1.475, .007, .001, 1.27, bevel=0, wobble=0) for q in (-.45, .45)]
        for u, v, k in ((-.74, .97, 1), (.7, 1.94, .85), (.78, 1.84, .55)): [oval("mend", u + .026 * k * math.cos(q * 1.2566 + 1.57), v + .026 * k * math.sin(q * 1.2566 + 1.57), .021 * k, .021 * k, -.2385 - .0004 * q, 12) for q in range(5)]      # holes, mended with paper blossoms
        soft("wood", 0, -.13, .34, 1.98, .22, .68, r=.012, cuts=2)
        for s in (-1, 1): soft("dark", s * .945, -.2, 1.08, .09, .12, 2.16, r=.012, cuts=2, wobble=.003)
        soft("dark", 0, -.2, 2.155, 2.0, .13, .09, r=.012, cuts=2); soft("dark", 0, -.21, .815, 1.8, .06, .06, r=.01)
        soft("honeyw", 0, -.34, .762, 2.0, .3, .036, r=.012, cuts=3, wobble=.002); [soft("dark", s * .8, -.36, .66, .05, .2, .16, r=.012) for s in (-1, 0, 1)]
        for s in (-.45, .45): soft("wood", s, -.227, 1.475, .016, .012, 1.27, r=.003, seg=1) if False else None
        for i in range(8): soft("bluew" if i % 2 else "bluew2", -.86 + i * .246, -.245, .34, .235, .012, .6, r=.006, seg=2)
        text_board("これは、だれの?", 0, .5, "cream", .085) if False else None
    light("scr", "AREA", T(4.12, y + 1.45, 1.85), 13, "ffca84", 1.2, "warm", (0, 90, 0), 1.6)
    # ---- shelves on the north wall, three places kept free at y 5.12
    with unit(3.2, z0, "+z", y):
        for s in (-1.2, 1.2): soft("dark", s + (.05 if s > 0 else 0), -.17, 1.06, .05, .34, 2.12, r=.01, cuts=2)
        lb("bluew2", .02, -.012, 1.06, 2.4, .02, 2.1, bevel=0, cuts=3)
        for z in (.06, .48, .905, 1.42, 1.80): soft("wood", .02, -.17, z, 2.4, .33, .03, r=.008, cuts=2, wobble=.002)
        for x in (-.85, -.35, .15): turned("straw", [(.075, .922), (.082, .925), (.082, .93), (.075, .931)], x, -.2, 0, 26, cap=False); tag(x, -.34, .895)
        tube("rail", [(-1.18, -.352, .752), (.46, -.352, .752)], .006, M["brass"], res=8); [tube("rh", [(x, -.33, .885), (x, -.352, .86), (x, -.352, .752)], .005, M["brass"], res=6) for x in (-1.17, .45)]
        lostrow()
    # ---- umbrellas under the ceiling, like a flock that never left
    for x, z, yy, r, a, b, rx, ry in ((2.15, 1.55, 6.12, .46, "verm", "coral", 186, 8), (2.95, 2.45, 6.18, .44, "indigo", "navy", 172, -10), (3.62, 1.25, 6.2, .4, "gold", "cream", 178, 12), (2.0, 2.65, 6.2, .36, "sage", "teal", 190, -6), (3.62, 2.75, 6.22, .34, "rust", "ochre", 176, 6)): umbrella_open(x, yy, z, r, a, b, rx, ry)
    # ---- counter flap by the door wall: ledger, bell, lamp; stand with rolled umbrellas in the corner
    with on("x", x0, 2.7, 1, y):
        soft("wood", 0, -.19, .45, 1.1, .36, .88, r=.014, cuts=2); soft("honeyw", 0, -.2, .905, 1.18, .42, .036, r=.012, cuts=2)
        for i in range(3): soft("honeyw", -.36 + i * .36, -.376, .6, .34, .018, .42, r=.007); turned("brass", [(0, 0), (.012, 0), (0, .014)], -.36 + i * .36, -.386, .6, 10, (90, 0, 0)); lb("cream", -.36 + i * .36, -.3905, .7, .12, .003, .05, bevel=0, wobble=.001); text("dl", ("てぶくろ", "かぎ", "てがみ")[i], YUSEI, .027, "ink", (-.36 + i * .36, -.3945, .7))
        oillamp(-.42, -.18, .923, 1.35, "lglass", "brass"); soft("rust", .1, -.22, .932, .32, .22, .018, r=.004, rot=(0, 0, 8)); [lb("paper", .1 + s * .073, -.22, .945, .14, .2, .008, (0, s * 3, 8), bevel=.002) for s in (-1, 1)]; turned("brass", [(.04, 0), (.041, .006), (.034, .028), (.016, .042), (0, .045)], .42, -.2, .928)
        text_board("わすれもの", 0, 1.9, "honeyw", .12)
        for k in range(12): a, b = -.42 + (k % 6) * .165, 1.62 - (k // 6) * .24; turned("iron", [(0, 0), (.006, 0), (.006, .03), (0, .03)], a, 0, b, 8, (90, 0, 0)); key(a, -.03, b, ("brass", "iron", "copper")[k % 3], .8 + .1 * (k % 4))
    light("ol", "POINT", T(1.75, y + 1.25, 3.1), 4.5, "ffcf98", .06)
    with at(*T(1.70, y, 1.72)): pass
    hung(2.9, 6.14, .98, .11, .22, "dim", None, .15, 8, "ffc890", .08); fairy((x0 + .1, 6.2, 3.2), (x1 - .2, 6.2, 3.2), 12, .1, ("dim", "lampM", "dim"))
    # window ledge: a bear waits here, gloves, a small shoe; floor: suitcase, boots
    with on("z", z1, 2.8, -1, y):
        soft("wood", 0, -.12, .28, 1.9, .22, .54, r=.012, cuts=2); soft("honeyw", 0, -.14, .565, 1.96, .3, .036, r=.012, cuts=2)
        soft("rust", -.13, -.15, .605, .31, .25, .05, r=.024, seg=4, cuts=3, wobble=.006, rot=(0, 0, 6)); turned("gold", [(0, 0), (.012, .001), (0, .006)], -.13, -.15, .628, 8)
        bear(-.45, -.15, .583, 1.15); hatb(.12, -.15, .583, "verm"); boots(.48, -.15, .583, "gold")
    with at(*T(4.1, y, 3.05), rz=12): pass
    with at(*T(2.0, y + .0, .52), rz=0): pass
    # rug of strangers' lost scarves
    for k in range(9): soft(("indigo", "coral", "cream", "sage", "rust", "gold", "teal", "verm", "cream")[k], *T(2.35 + k * .15, y + .006, 1.85), .145, 1.15 + R(-.05, .05), .012, r=.005, seg=1, wobble=.004, cuts=3)
    coolwin(2.8, 5.5, z1 + .4, "-z", 1.4, .9, 12); eaves(x0 - .02, x1 + .3, z1 + .1, 4.95, .8, mat="tile"); blocker(2.95, y + h + .2, 1.8, 4, .04, 4)
    return {"door": ((1.72, y + 1.55, .98), (4.2, y + 1.1, 1.9)), "screen": ((2.9, y + 1.55, 1.85), (4.3, y + 1.2, 1.85)), "shelf": ((2.9, y + 1.55, 1.7), (3.0, y + 1.0, .3)), "desk": ((3.2, y + 1.55, 1.6), (1.5, y + 1.0, 2.7)), "win": ((2.6, y + 1.55, 1.2), (2.8, y + 1.0, 3.3))}
def tag(x, y, z): lb("cream", x, y - .004, z, .11, .003, .05, bevel=.001, wobble=.001); turned("verm", [(0, 0), (.006, 0), (0, .003)], x - .04, y - .006, z, 8, (90, 0, 0)); [lb("ink", x + .012, y - .0065, z + d, .06, .001, .005, bevel=0, wobble=0) for d in (-.01, .008)]
def key(x, y, z, m, k=1.0):
    tube("ky", [(x + .018 * k * math.cos(a), y, z - .02 * k + .018 * k * math.sin(a)) for a in [q * math.pi / 5 for q in range(11)]], .0038 * k, M[m], res=6, resample=2); tube("ks", [(x, y, z - .038 * k), (x, y, z - .11 * k)], .004 * k, M[m], res=6); [lb(m, x + .009 * k, y, z - d * k, .016 * k, .004, .008 * k, bevel=0, wobble=0) for d in (.09, .105)]
def bear(x, y, z, k=1.0, m="honeyw"):
    with at(x, y, z, rz=R(-14, 14)):
        ball(m, 0, 0, .085 * k, .075 * k, 1.15); ball(m, 0, -.008, .21 * k, .062 * k, .95); ball("cream", 0, -.062 * k, .198 * k, .026 * k, .8); ball("ink", 0, -.088 * k, .205 * k, .009 * k, seg=8)
        for s in (-1, 1): ball(m, s * .046 * k, 0, .262 * k, .023 * k); ball("ink", s * .024 * k, -.058 * k, .222 * k, .006 * k, seg=8); tube("ar", [(s * .06 * k, -.01, .14 * k), (s * .1 * k, -.04 * k, .09 * k)], .023 * k, M[m], res=10); tube("lg", [(s * .04 * k, -.03 * k, .03 * k), (s * .065 * k, -.12 * k, .028 * k)], .028 * k, M[m], res=10)
        tube("rb", [(.052 * k * math.cos(a), .052 * k * math.sin(a), .155 * k) for a in [q * math.pi / 8 for q in range(17)]], .009 * k, M["verm"], res=6, resample=1); lb("coral", .04 * k, -.066 * k, .1 * k, .035 * k, .006, .035 * k, (0, 0, 28), bevel=0)
def hatb(x, y, z, m, r=.095): turned("cream", [(r, 0), (r * 1.08, .012), (r * 1.08, .034), (r, .044)], x, y, z, 26, cap=False); turned(m, [(r * .98, .036), (r * .95, .08), (r * .6, .125), (0, .14)], x, y, z, 26, cap=False); ball("cream", x, y, z + .15, .026, seg=12)
def boots(x, y, z, m):
    for s in (-1, 1):
        with at(x + s * .055, y, z, rz=s * 7): turned(m, [(0, .02), (.036, .02), (.036, .15), (.04, .17), (.034, .17), (.03, .06), (0, .06)], 0, .03, 0, 16); soft(m, 0, -.025, .036, .07, .15, .06, r=.026); soft("dark", 0, -.02, .006, .074, .165, .014, r=.005)
def lostrow():
    rnd = random.Random(5); cols = ("verm", "gold", "indigo", "sage", "coral", "rust", "teal", "cream", "ochre")
    def parcel(x, z, w, hh, m, t):
        soft(m, x, -.18, z + hh / 2, w, .2, hh, r=.01, wobble=.002); soft(t, x, -.18, z + hh / 2, .022, .205, hh + .005, r=.003, seg=1); soft(t, x, -.18, z + hh * .55, w + .005, .205, .018, r=.003, seg=1); tag(x + w * .25, -.285, z + hh * .4)
    # bottom: cases and boots
    suitcase(-.8, -.18, .077, .56, .33, "clay"); suitcase(-.22, -.18, .077, .46, .3, "dteal"); boots(.24, -.17, .077, "verm"); boots(.48, -.17, .077, "indigo"); parcel(.86, .077, .3, .26, "honeyw", "verm")
    # second: hats, parcels, a clock, a radio
    hatb(-.98, -.18, .497, "gold"); hatb(-.7, -.18, .497, "indigo"); parcel(-.38, .497, .24, .2, "coral", "cream"); soft("cream", -.02, -.18, .6, .3, .16, .2, r=.03); turned("dark", [(0, 0), (.06, 0), (.055, .008), (0, .01)], -.08, -.262, .6, 22, (90, 0, 0)); [turned("brass", [(0, 0), (.016, 0), (0, .016)], .07, -.262, .64 - k * .07, 12, (90, 0, 0)) for k in range(2)]; tube("an", [(.1, -.14, .7), (.17, -.12, .84)], .003, M["iron"], res=4)
    with at(.38, -.1, .497): clock(0, .13, .11, "verm", 95)
    books(.62, -.17, .497, 5, 6, seed=31); jar("teal", "cream", .92, -.18, .497, .055, .16, "鈴")
    # third (y 5.12): only at its far end
    bear(.62, -.19, .922, .95, "wood"); parcel(.93, .922, .22, .18, "jade", "gold"); turned("brass", [(0, 0), (.05, 0), (.012, .02), (.012, .07), (.05, .13), (.045, .13), (0, .06)], -1.08, -.18, .922)
    # fourth and top
    x = -1.05
    for k in range(8):
        m = cols[k % 9]
        if k % 4 == 0: hatb(x, -.18, 1.437, m); x += .27
        elif k % 4 == 1: soft(m, x + .02, -.18, 1.48, .24, .2, .07, r=.03, wobble=.006); soft(cols[(k + 3) % 9], x + .02, -.18, 1.54, .22, .19, .055, r=.025, wobble=.006); x += .3
        elif k % 4 == 2: ball(m, x, -.18, 1.437 + .085, .085, seg=20); turned("cream", [(.086, -.013), (.089, -.009), (.089, .009), (.086, .013)], x, -.18, 1.522, 26, (20, 0, 0), cap=False); x += .26
        else: parcel(x + .02, 1.437, .24, .16, m, "cream"); x += .3
    suitcase(-.75, -.18, 1.817, .6, .22, "wood"); suitcase(.0, -.18, 1.817, .5, .2, "dteal"); 
    with at(.65, -.18, 1.817): turned("straw", [(0, .06), (.075, .06), (.08, .005), (.2, 0), (.2, .008), (.09, .015), (.085, .07), (0, .072)], seg=28, wob=.004); turned("verm", [(.083, .012), (.083, .032)], seg=28, cap=False)
    pot("copper", 1.02, -.18, 1.817, .06, .1, None)
def suitcase(x, y, z, w, hh, m):
    soft(m, x, y, z + hh / 2, w, .22, hh, r=.025, wobble=.002); [soft("dark", x + s * w * .32, y, z + hh / 2, .035, .226, hh + .005, r=.004, seg=1) for s in (-1, 1)]; tube("sh", [(x - .06, y - .112, z + hh * .62), (x - .045, y - .14, z + hh * .68), (x + .045, y - .14, z + hh * .68), (x + .06, y - .112, z + hh * .62)], .009, M["dark"], res=8)
    [soft("brass", x + s * w * .2, y - .113, z + hh * .62, .03, .008, .035, r=.003) for s in (-1, 1)]; tag(x + w * .1, y - .115, z + hh * .3)
def umbrella_open(x, y, z, r, a, b, rx, ry):
    """Open umbrella hanging by its tip: handle down is rx 0; near 180 it hangs like a bowl."""
    with at(*T(x, y, z), rx=0, ry=ry, rz=R(0, 90)):
        n = 8; sub = 5; rows = 6
        def f(bm):
            g = [[bm.verts.new((r * t * (1 - .06 * math.sin(math.pi * (i % sub) / sub)) * math.cos(2 * math.pi * i / (n * sub)), r * t * (1 - .06 * math.sin(math.pi * (i % sub) / sub)) * math.sin(2 * math.pi * i / (n * sub)), .36 * r * (1 - t ** 2.1) + .018 * math.sin(math.pi * (i % sub) / sub) * t)) for i in range(n * sub)] for t in [(k + .02) / rows for k in range(rows + 1)]]
            for j in range(rows):
                for i in range(n * sub): q = bm.faces.new((g[j][i], g[j][(i + 1) % (n * sub)], g[j + 1][(i + 1) % (n * sub)], g[j + 1][i])); q.smooth = True; q.material_index = (i // sub) % 2
            bm.normal_update()
            if sum(q.normal.z for q in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)      # seen from below
        o = put(_bm("uo", f), None); o.data.materials.append(M[a]); o.data.materials.append(M[b])
        for k in range(n): c, s = math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n); tube("ri", [(0, 0, .34 * r), (r * .55 * c, r * .55 * s, .25 * r), (r * c, r * s, -.004)], .0035, M["dark"], res=4)
        for k in range(n): c, s = math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n); tube("rs", [(0, 0, -.02), (r * .5 * c, r * .5 * s, .26 * r)], .0028, M["brass"], res=4)
        tube("sh", [(0, 0, .42 * r), (0, 0, -.18)], .007, M["pale"], res=8); tube("hd", [(0, 0, -.16), (0, 0, -.235), (.02, 0, -.27), (.05, 0, -.265), (.06, 0, -.235)], .011, M["wood"], res=10)
    tube("uc", [T(x, y + .38 * r, z), T(x, 6.44, z)], .003, M["ink"], res=4)

# ---- workshop, with its gallery -----------------------------------------------------------------------------
def workshop():
    x0, x1, z0, z1, y, h = 5.25, 8.25, 1.52, 4.52, 1.2, 2.3; dx = 5.80; M["wcream"] = P("wcream3", "dcc09a", scale=1.6, stretch=(1, 1, .7), grime=.35)
    def top(x, z): return y + h + .75 - .75 * abs(z - 3.0) / 1.5
    shell("workshop", x0, x1, z0, z1, y, h + .8, "wcream", ("floorw", "z"), [(6.40, 7.90, 2.35, 3.15)], top=top)
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.split(".")[0] in ("hb", "sp")]      # here the stair side is a real gallery: no stand-in for its dark
    posts(x0, x1, z0, z1, y, h); seal(x0, x1, z0, z1, y); sash("z", z1, -1, 6.40, 7.90, 2.35, 3.15, 5, 2, "dark", "wood", None)
    for s in (-1, 1):
        sl = [(x0 - .2, top(0, 3.0) + .047, 3.0), (x1 + .2, top(0, 3.0) + .047, 3.0), (x1 + .2, top(0, 4.75) + .047, 3.0 + s * 1.75), (x0 - .2, top(0, 4.75) + .047, 3.0 + s * 1.75)]; sheet(*[T(*q) for q in sl])
        for i in range(8):
            zc = 3.0 + s * (i + .5) * 1.5 / 8; yy = top(0, zc) + .03; soft("wood" if i % 2 else "dark", *T((x0 + x1) / 2, yy, zc), x1 - x0 + .1, .2, .028, r=.006, seg=1, rot=(s * math.degrees(math.atan2(.75, 1.5)), 0, 0), wobble=.002, cuts=2)
        for x in (5.3, 6.75, 8.2): beam3((x, y + h - .02, 3.0 + s * 1.48), (x, y + h + .68, 3.0), .09, "wood")
    beam3((x0, y + h + .7, 3.0), (x1, y + h + .7, 3.0), .12); [beam3((x, y + h - .04, z0), (x, y + h - .04, z1), .12) for x in (5.55, 8.17)]          # the carp hangs free between them
    dado("x", x0, 1, z0, 3.72, y, .8); dado("z", z1, -1, x0, 6.36, y, .8); dado("z", z0, 1, dx + DW / 2 + .09, x1, y, .8)
    # ---- bench under the window, vice, felt mat; drawers and shavings below
    with on("z", z1, 7.27, -1, y):
        soft("honeyw", 0, -.33, .79, 1.92, .62, .06, r=.012, cuts=4, wobble=.003); [soft("dark", s * .86, yy, .38, .09, .09, .76, r=.012) for s in (-1, 1) for yy in (-.1, -.56)]; soft("wood", 0, -.33, .2, 1.8, .5, .035, r=.008, cuts=2)
        for i in range(2): soft("wood", .56, -.35, .62 - i * .2, .58, .5, .18, r=.008); soft("honeyw", .56, -.61, .62 - i * .2, .54, .02, .155, r=.006); turned("brass", [(0, 0), (.014, 0), (.017, .014), (0, .02)], .56, -.62, .62 - i * .2, 12, (90, 0, 0))
        M["felt"] = P("felt", "4c7a62", scale=14, stretch=(1, 1, 1), grime=.3); soft("felt", .17, -.42, .8235, .5, .34, .007, r=.003, wobble=.002)
        with at(-.8, -.6, .82):                                     # vice on the bench's right end
            soft("iron", 0, .06, .05, .14, .12, .11, r=.012); soft("iron", 0, -.05, .07, .14, .035, .08, r=.008); soft("iron", 0, -.065, 0, .06, .09, .05, r=.01); tube("vs", [(0, .05, .03), (0, -.17, .03)], .013, M["brass"], res=10); tube("vh", [(-.09, -.16, .03), (.09, -.16, .03)], .007, M["iron"], res=8)
        lampx = -.45
        # tins with nails, a glue pot stand, pencil jar, paint pots at the back edge of the bench
        for i, m in enumerate(("verm", "gold", "dteal", "cream")): turned("iron", [(0, 0), (.035, 0), (.035, .06), (.031, .06), (.031, .045), (0, .045)], .85 - i * .085, -.09, .82); turned(m, [(0, .048), (.031, .048)], .85 - i * .085, -.09, .82, cap=False)
        turned("clay", [(0, 0), (.04, 0), (.045, .1), (.04, .1), (.036, .02), (0, .02)], -.55, -.1, .82); [tube("pc", [(-.55 + .02 * math.cos(a), -.1 + .02 * math.sin(a), .84), (-.55 + .04 * math.cos(a), -.1 + .04 * math.sin(a), 1.0 + .02 * (a % 1))], .004, M[("gold", "verm", "pale", "teal")[int(a) % 4]], res=6) for a in (0, 1.1, 2.2, 3.4, 4.7)]
        for k in range(16): a = R(0, 6.3); turned("pale", [(.018, 0), (.02, .012)], R(-.6, .3), R(-.75, -.5), .012, 10, (R(60, 90), R(0, 90), R(0, 90)), cap=False)
    # lamp on an arm over the mat
    tube("la", [T(8.0, 3.3 + .0, 4.5), T(7.7, 3.42, 4.3), T(7.3, 3.28, 4.08)], .012, M["brass"], res=8); turned("dteal", [(.02, .1), (.035, .09), (.14, 0), (.146, 0), (.04, .1), (.02, .115)], *T(7.28, 3.14, 4.07), seg=26, cap=False); ball("bulb", *T(7.28, 3.17, 4.07), .035, seg=14); light("bl", "SPOT", T(7.28, 3.14, 4.07), 190, "ffd08c", .06); light("bl2", "POINT", T(7.28, 2.95, 4.12), 15, "ffca86", .05)
    with on("z", z1, 6.0, -1, y):         # the plan of the carp, in white pencil
        with at(0, -.008, 1.5, ry=-2):
            soft("dteal", 0, 0, 0, .58, .008, .42, r=.002, seg=1, cuts=2, wobble=.002); q = [(-.22, 0), (-.12, .07), (.02, .075), (.14, .02), (.22, .09), (.2, 0), (.22, -.08), (.14, -.015), (.02, -.07), (-.12, -.06), (-.22, 0)]
            tube("bp", [(a, -.0065, b) for a, b in q], .0022, M["chalk"], res=4, resample=4); [tube("bq", [(a, -.0065, -h), (a + .01, -.0065, 0), (a, -.0065, h)], .0014, M["chalk"], res=4, resample=3) for a, h in ((-.12, .06), (-.06, .07), (0, .07), (.06, .055))]; oval("chalk", -.165, .015, .008, .008, -.0062, 10); text("bt", "鯉", YUJI, .07, "chalk", (.21, -.0065, -.15)); [lb("chalk", -.17, -.0062, -.14 - k * .018, .12 - k * .03, .001, .004, bevel=0, wobble=0) for k in range(3)]
            [turned("brass", [(0, 0), (.009, 0), (0, .007)], a, -.004, .185, 8, (90, 0, 0)) for a in (-.26, .26)]
    # ---- the wooden carp: ribs finished, half its scales painted, hung from the roof
    px, py, pz = 7.08, 3.45, 3.12
    def body(t): return .2 * math.sin(math.pi * min(1, .08 + t * .95)) ** .75 * (1 - .42 * t)
    with at(*T(px, py, pz), rz=42, ry=-5):
        L = 1.9; X = lambda t: -L / 2 + t * L
        def bend(t): return .09 * math.sin(t * 5.2 - .6)
        for t in [.12 + k * .06 for k in range(14)]:
            r = body(t); tube("rb", [(X(t), bend(t) + r * .78 * math.cos(a), r * 1.15 * math.sin(a)) for a in [q * math.pi / 9 for q in range(19)]], .0085, M["pale"], res=6, resample=2)
        for a in (math.pi / 2, -math.pi / 2, .35, math.pi - .35, -.6, math.pi + .6): tube("ls", [(X(t), bend(t) + body(t) * .78 * math.cos(a), body(t) * 1.15 * math.sin(a)) for t in [.05 + k * .1 for k in range(10)]], .007, M["honeyw"], res=6)
        def skin(bm, lo=.0, hi=.5):
            n, m = 22, 26; g = [[bm.verts.new((X(lo + (hi - lo) * j / m), bend(lo + (hi - lo) * j / m) + body(lo + (hi - lo) * j / m) * .8 * math.cos(2 * math.pi * i / n), body(lo + (hi - lo) * j / m) * 1.18 * math.sin(2 * math.pi * i / n))) for i in range(n)] for j in range(m + 1)]
            for j in range(m):
                for i in range(n):
                    q = bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][(i + 1) % n], g[j][(i + 1) % n])); q.smooth = True; up = math.sin(2 * math.pi * (i + .5) / n)
                    q.material_index = 1 if up < -.35 else (2 if (j // 2 + i) % 5 == 0 and j > 8 else 0)
            bm.faces.new(g[0]); bm.normal_update()
        o = put(_bm("ks", skin), None); [o.data.materials.append(M[k]) for k in ("verm", "cream", "gold")]; so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .008
        for s in (-1, 1):
            r = body(.1); turned("cream", [(0, 0), (.042, 0), (.036, .014), (0, .02)], X(.12), bend(.12) + s * body(.12) * .74, .045, 20, (-s * 90, 0, 0)); turned("ink", [(0, .018), (.02, .018), (.014, .027), (0, .029)], X(.12), bend(.12) + s * body(.12) * .74, .045, 14, (-s * 90, 0, 0))
            tube("wh", [(X(.015), bend(0) + s * .03, -.03), (X(-.05), s * .1, -.08), (X(-.04), s * .16, -.15)], .006, M["gold"], res=6, radii=[1.3, 1, .3])
            fin("coral", [(X(.33), bend(.33) + s * body(.33) * .7, -.08), (X(.5), s * .42, -.2), (X(.56), s * .36, -.17), (X(.42), bend(.42) + s * body(.42) * .72, -.08)])
        fin("verm", [(X(.3), bend(.3), body(.3) * 1.15), (X(.42), bend(.42), .36), (X(.62), bend(.6), .3), (X(.66), bend(.66), body(.66) * 1.1)])
        for a, b in (((X(.93), bend(.93), .02), (X(1.12), bend(1.1), .28)), ((X(.93), bend(.93), -.02), (X(1.1), bend(1.1), -.26)), ((X(1.12), bend(1.1), .28), (X(1.03), bend(1.03), .0)), ((X(1.1), bend(1.1), -.26), (X(1.03), bend(1.03), 0))): tube("tl", [a, b], .009, M["pale"], res=6)
        [tube("tf", [(X(.95), bend(.95), 0), (X(1.08), bend(1.08), -.18 + k * .06)], .004, M["honeyw"], res=4) for k in range(7)]
        for t in (.22, .72): tube("hw", [(X(t), bend(t), body(t) * 1.15), (X(t), bend(t), .62)], .004, M["ink"], res=4)
    # ---- west: peg wall with a painted shadow for every tool; east: clocks that all run, shelf of mended things
    with on("x", x0, 3.05, 1, y):
        soft("sage", 0, -.012, 1.45, 1.6, .024, .9, r=.01, cuts=2); tools()
        for s in (-1, 1): soft("wood", s * .81, -.018, 1.45, .045, .04, .97, r=.008, cuts=1); soft("wood", 0, -.018, 1.45 + s * .46, 1.66, .04, .045, r=.008, cuts=1)
        with at(.02, -.014, 2.2, ry=-1.2): soft("honeyw", 0, 0, 0, 1.0, .028, .36, r=.012, cuts=2, wobble=.003); text("sg", "なおします", YUJI, .14, "ink", (0, -.0165, .055)); text("sg", "お代は思い出で", YUSEI, .06, "rust", (0, -.0165, -.095)); [tube("sr", [(q * .4, 0, .17), (q * .4, .005, .3)], .005, M["straw"], res=4) for q in (-1, 1)]
    with on("x", x0, 1.86, 1, y):           # the mender's apron, off for the night
        tube("hk", [(0, -.01, 1.56), (0, -.07, 1.54), (0, -.08, 1.58)], .007, M["iron"], res=6); tube("as", [(-.1, -.05, 1.36), (-.03, -.07, 1.52), (.03, -.07, 1.52), (.1, -.05, 1.36)], .007, M["straw"], res=6)
        with at(0, -.05, 1.38): cloth("dteal", .4, .78, 3, .018, .55)
        soft("teal", .02, -.085, .86, .17, .014, .13, r=.006, wobble=.003); tube("pk", [(.05, -.1, .86), (.065, -.1, 1.0)], .006, M["gold"], res=6)
    with on("x", x1, 2.72, -1, y):
        soft("wood", 0, -.2, .72, 2.2, .36, .036, r=.01, cuts=2); shelf(0, 1.55, 1.9, .3); [soft("dark", s * 1.05, -.2, .36, .07, .34, .7, r=.01) for s in (-1, 0, 1)]
        for x, z, r, m, a in ((-.85, 2.0, .15, "verm", 312), (-.48, 1.86, .1, "gold", 310), (-.14, 2.03, .17, "dteal", 311), (.26, 1.88, .11, "coral", 313), (.6, 2.0, .15, "honeyw", 311), (.92, 1.85, .1, "indigo", 312), (-.62, 1.125, .115, "dteal", 311), (-.2, 1.13, .1, "copper", 312), (.12, 1.13, .12, "verm", 311), (.44, 1.12, .1, "gold", 312)): clock(x, z, r, m, a)
        gear(-.8, -.2, .74, .14, "copper", 12); radio(-.35, -.2, .738); suitcase(.75, -.2, .738, .44, .24, "clay"); turned("teal", [(0, 0), (.06, 0), (.1, .06), (.09, .15), (.04, .2), (.05, .22), (0, .2)], .25, -.2, .738)
        crate(-.55, -.19, 0); crate(.55, -.19, 0)
    # sawhorse stool, shavings box, timber leaning in the corner, stove
    with at(*T(5.5, y, 4.12)):
        turned("iron", [(0, .1), (.17, .1), (.185, .14), (.17, .5), (.185, .52), (.185, .55), (.05, .57), (0, .57)], seg=26); [soft("iron", .12 * math.cos(a), .12 * math.sin(a), .05, .03, .03, .1, r=.006) for a in (.8, 2.3, 3.9, 5.5)]
        with at(0, 0, .33, rz=55): soft("ink", 0, -.172, 0, .17, .03, .15, r=.01); M["ember"] = glow("ember", "ff7a30", 2.2); [lb("ember", -.05 + k * .034, -.189, 0, .02, .004, .1, bevel=0, wobble=0) for k in range(4)]
        tube("pi", [(0, .02, .56), (0, .02, 1.2), (0, .02, 1.7), (0, .01, 1.9), (0, -.08, 2.0), (0, -.25, 2.0), (0, -.42, 2.0)], .05, M["iron"], res=16); turned("iron", [(0, 0), (.1, 0), (.095, .012), (.055, .02)], 0, -.395, 2.0, 24, (-90, 0, 0), cap=False); [turned("iron", [(.054, 0), (.06, .01), (.054, .02)], 0, .02, z, 16, cap=False) for z in (.8, 1.3)]
        turned("dteal", [(0, 0), (.07, 0), (.085, .05), (.06, .09), (0, .1)], .02, -.02, .57); tube("kh", [(-.04, -.02, .66), (.02, -.02, .74), (.08, -.02, .66)], .006, M["dark"], res=6)
    light("st", "POINT", T(5.75, y + .32, 3.85), 2.2, "ff9a58", .06)
    with on("z", z0, 7.4, 1, y):
        for k in range(6): soft(("pale", "honeyw", "wood")[k % 3], -.5 + k * .17, -.09 - .03 * (k % 2), 1.0 + .08 * (k % 3), .11, .03, 1.95 + .15 * (k % 3), r=.006, rot=(-5, (k % 3 - 1) * 2, 0), wobble=.003)
    hung(5.98, 3.42, 2.0, .11, .22, "dim", "直", .3, 6, "ffcf98"); light("fill", "POINT", T(6.6, 2.9, 2.5), 3, "ffca94", .3)
    with on("z", z1, 7.27, -1, y): teacup(.72, -.36, .82, "indigo"); soft("iron", -.4, -.24, .828, .02, .15, .014, r=.005, rot=(0, 0, 35)); soft("verm", -.36, -.3, .83, .024, .1, .02, r=.008, rot=(0, 0, 35))
    coolwin(7.15, 2.8, z1 + .4, "-z", 1.5, .8, 12); eaves(x0 - .3, x1 + .3, z1 + .1, 2.25, .8, mat="rust"); blocker(6.75, 4.6, 3, 4, .04, 4)
    gallery()
    return {"door": ((5.80, y + 1.55, 1.75), (7.2, y + 1.2, 4.0)), "bench": ((7.1, y + 1.55, 3.4), (7.1, y + .8, 4.4)), "tools": ((6.9, y + 1.55, 2.7), (5.3, y + 1.3, 3.1)), "clocks": ((6.1, y + 1.55, 3.1), (8.2, y + 1.3, 2.6)), "carp": ((7.6, y + 1.55, 3.55), (6.2, y + 2.2, 2.4)), "gal1": ((1.0, 2.4 + 1.55, -1.0), (4.5, 2.9, -1.0)), "gal2": ((4.6, 3.35, -1.0), (1.4, 4.0, -1.0)), "gal3": ((5.8, y + 1.55, -1.0), (5.8, y + 1.1, 1.5))}
def fin(m, pts):
    def f(bm): bm.faces.new([bm.verts.new(p) for p in pts])
    o = put(_bm("fn", f), M[m]); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .008; s.offset = 0; return o
def gear(x, y, z, r, m, n):
    turned(m, [(r * .3, -.02), (r * .85, -.02), (r * .85, .02), (r * .3, .02), (r * .3, -.02)], x, y, z + r, 26, (90, 0, 0), cap=False); [soft(m, x + r * .92 * math.sin(a), y, z + r + r * .92 * math.cos(a), r * .22, .036, r * .22, r=.004, seg=1, rot=(0, math.degrees(a), 0)) for a in [k * 2 * math.pi / n for k in range(n)]]
def radio(x, y, z):
    soft("honeyw", x, y, z + .1, .32, .15, .2, r=.025); soft("cream", x - .05, y - .073, z + .1, .18, .012, .15, r=.01); [lb("dark", x - .05, y - .08, z + .05 + k * .02, .16, .003, .006, bevel=0, wobble=0) for k in range(6)]; [turned("brass", [(0, 0), (.018, 0), (.015, .014), (0, .016)], x + .1, y - .075, z + .07 + k * .07, 14, (90, 0, 0)) for k in range(2)]
def crate(x, y, z):
    for k in range(3): soft("honeyw", x, y - .15, z + .07 + k * .11, .5, .016, .095, r=.004, seg=1); [soft("honeyw", x + s * .245, y, z + .07 + k * .11, .016, .3, .095, r=.004, seg=1) for s in (-1, 1)]
    for k in range(5): tube("cr", [(x - .18 + k * .09, y - .02, z + .1), (x - .18 + k * .09 + R(-.03, .03), y - .02, z + .46)], .022, M[("pale", "wood", "copper", "dark", "pale")[k]], res=10)
def tools():
    """Outlines first, then the tool on its two pegs."""
    y = -.026; Yt = -.05
    def hammer(x, z, k=1):
        for m, d, g in (("dark", y, 1.18), ("t", Yt, 1)): soft("dark" if m == "dark" else "pale", x, d, z, .026 * g, .003 if m == "dark" else .022, .3 * k, r=.001 if m == "dark" else .006, seg=1 if m == "dark" else 2); soft("dark" if m == "dark" else "iron", x + .01, d, z + .15 * k, .13 * g, .003 if m == "dark" else .036, .042 * g, r=.001 if m == "dark" else .008, seg=1 if m == "dark" else 2)
    hammer(-.68, 1.55); hammer(-.5, 1.6, .75)
    for d, m in ((y - .001, "dark"), (Yt, "iron")): patch(m, [(-.38, 1.72), (.02, 1.8), (.02, 1.68), (-.38, 1.66)], d); 
    patch("iron", [(-.38, 1.66), (.02, 1.68), (.02, 1.8), (-.38, 1.72)], Yt + .004)
    soft("honeyw", .07, Yt, 1.74, .12, .024, .14, r=.02); soft("ink", .07, Yt - .001, 1.74, .05, .026, .07, r=.012)
    for i in range(6): xx = -.36 + i * .1; L = .2 + .02 * (i % 3); turned("verm" if i % 2 else "dteal", [(0, 0), (.013, 0), (.016, .03), (.012, .08), (0, .085)], xx, Yt, 1.4, 12); turned("iron", [(0, 0), (.005, 0), (.005, -L * .55), (.009, -L * .6), (0, -L * .62)], xx, Yt, 1.4, 8)
    soft("wood", -.1, -.05, 1.375, .66, .07, .022, r=.006)
    tube("cl", [(.32, Yt, 1.75), (.3, Yt, 1.6), (.36, Yt, 1.45), (.34, Yt, 1.28)], .012, M["iron"], res=8); tube("cl", [(.44, Yt, 1.75), (.46, Yt, 1.6), (.38, Yt, 1.45), (.42, Yt, 1.28)], .012, M["iron"], res=8); turned("brass", [(0, 0), (.02, 0), (0, .01)], .375, Yt - .01, 1.5, 12, (90, 0, 0))
    tube("rp", [(.6 + .09 * math.cos(a) * (1 + .02 * a), Yt - .002 * a, 1.6 + .11 * math.sin(a)) for a in [k * .5 for k in range(38)]], .009, M["straw"], res=6, resample=2)
    soft("wood", .58, Yt - .02, 1.24, .22, .06, .07, r=.012); soft("iron", .55, Yt - .02, 1.205, .05, .062, .012, r=.002); soft("pale", .64, Yt - .02, 1.29, .03, .035, .06, r=.01)
    [soft("honeyw", -.62 + i * .1, Yt, 1.2, .012, .01, .24 - .02 * i, r=.002, seg=1) for i in range(3)]
def gallery():
    """From the stair (x 1.35, y 2.4) one step up, over the passage, seven steps down under the eaves, round the corner to the workshop door."""
    za, zb = -1.42, -.57; gc = (za + zb) / 2; wn = (2.30, 2.90, 3.65, 4.25)
    def fl(x): return 2.6 if x < 3.45 else 2.6 - 1.4 * min(1, (x - 3.45) / 1.9)
    with on("x", 1.35, GZ, -1, 2.4):                       # its door on the stair
        for s in (-1, 1): soft("dark", s * (DW / 2 + .03), -.012, DH / 2, .08, .07, DH + .04, r=.014, cuts=2)
        soft("dark", 0, -.016, DH + .05, DW + .2, .09, .11, r=.016, cuts=2)
        with at(0, -.07, DH + .19, rx=-6): soft("dteal", 0, 0, 0, .52, .026, .15, r=.012); text("np", "なおし屋", YUJI, .1, "cream", (0, -.0155, 0))
    B("dark", 1.40, 2.4 + DH / 2, GZ - DW / 2 - .004, .11, DH, .012, bevel=0); B("dark", 1.40, 2.4 + DH / 2, GZ + DW / 2 + .004, .11, DH, .012, bevel=0); B("dark", 1.40, 2.4 + DH + .005, GZ, .11, .012, DW, bevel=0)
    soft("tread", *T(1.44, 2.49, gc), .2, .85, .22, r=.014, cuts=1)
    boards("tread", 1.5, 3.45, za, zb, 2.6, "x", .21)
    n = 7; k = 1.9 / n
    for i in range(n): x = 3.45 + (i + .5) * k; yy = 2.6 - (i + 1) * .2; soft("riser", *T(x - .005, yy + .09, gc), .022, .85, .17, r=.004, seg=1); soft("tread", *T(x + k / 2 - .01, yy - .02, gc), k + .04, .85, .042, r=.012, cuts=2)
    soft("tread", *T(3.5, 2.58, gc), .16, .85, .042, r=.01)
    boards("tread", 5.30, 6.28, za, 1.46, 1.2, "z", .16)
    # sloping roof over it all: high at the back wall of the rooms, low to the north
    def tp(x): return 4.75 if x < 3.3 else 4.75 - (x - 3.3) * .5 if x < 5.2 else 3.8
    wall("wcream", "z", za, 1.45, 6.28, 1.1, 4.8, 1, [wn], top=lambda a: tp(a)); wall("wcream", "z", zb, 1.45, 5.35, 1.1, 4.8, -1, top=lambda a: tp(a))
    wall("wcream", "x", 6.28, za - .05, 1.47, 1.15, 3.85, -1); wall("wcream", "x", 5.35, zb, 1.42, 1.15, 3.85, 1); wall("wcream", "x", 1.45, za - .05, zb + .05, 2.35, 4.8, 1, [(GZ - DW / 2, GZ + DW / 2, 2.35, 2.4 + DH)], reveal=.02)          # the gallery is wider than its door: beside it stood 6 cm open to the sky on both sides
    wall("wcream", "z", 1.42, 5.35, 6.28, 1.15, 3.85, -1, [(5.80 - DW / 2, 5.80 + DW / 2, 1.2, 1.2 + DH)])
    sash("z", za, 1, *wn, 3, 2)
    for a_, b_ in ((1.3, 3.3), (3.3, 5.2), (5.2, 6.4)): sheet(*[T(x, tp(x) + .05, z) for x, z in ((a_, za - .12), (b_, za - .12), (b_, zb + .12), (a_, zb + .12))])      # nothing of the sky through the cracks
    sheet(*[T(x, 3.85, z) for x, z in ((5.2, zb - .1), (6.42, zb - .1), (6.42, 1.5), (5.2, 1.5))]); seal(5.35, 6.28, za, 1.42, 1.2)
    for i in range(24):
        x = 1.45 + (i + .5) * 4.83 / 24; soft("wood" if i % 2 else "dark", *T(x, tp(x) + .02, gc), .196, .88, .026, r=.005, seg=1, rot=(0, 26.5 if 3.3 < x < 5.2 else 0, 0))
    for i in range(10): soft("wood" if i % 2 else "dark", *T(5.815, 3.82, zb + .1 + i * .2), .95, .192, .026, r=.005, seg=1)
    for x in (1.6, 2.6, 3.6, 4.6, 5.45): beam3((x, tp(x) - .05, za), (x, tp(x) - .05, zb), .09); soft("dark", *T(x, (fl(x) + tp(x)) / 2, zb - .02), .08, .06, tp(x) - fl(x), r=.012, cuts=2)
    a = math.degrees(math.atan2(1.4, 1.9))
    for z, s in ((za, 1), (zb, -1)):
        for i in range(24):
            x = 1.5 + i * .165; o = soft("wood" if i % 3 else "dark", *T(x, fl(x) + .4, z + s * .012), .158, .022, .82, r=.005, seg=1); bpy.context.view_layer.update(); mw, mi = o.matrix_world.copy(), o.matrix_world.inverted()
            for v in o.data.vertices: p = mw @ v.co; p.z += fl(p.x) - fl(x); v.co = mi @ p      # cut along the slope; square tops stood up through the rail like teeth
        soft("pale", *T(2.47, 3.42, z + s * .026), 1.96, .05, .05, r=.012, cuts=2); soft("pale", *T(4.4, 2.72, z + s * .026), 2.36, .05, .05, r=.012, rot=(0, a, 0), cuts=3)
    dado("x", 6.28, -1, za, 1.42, 1.2, .82); dado("x", 5.35, 1, zb, 1.42, 1.2, .82)
    # planks and lamps kept here, a hobby horse, pictures of repaired things
    with unit(3.35, zb, "-z", 2.6):
        for i, (m, t) in enumerate((("dteal", "傘"), ("coral", "時計"), ("gold", "人形"))):
            with at(.75 - i * .42, 0, 1.38, ry=R(-3, 3)): picture(.24, .3, "wood"); lb(m, 0, -.031, .03, .16, .003, .15, bevel=0, wobble=.003); text("pt", t, YUJI, .055, "ink", (0, -.0305, -.1))
    with on("x", 5.35, .62, 1, 1.2), at(0, 0, 1.5, ry=-1.5):       # the same cup twice: before, after
        picture(.62, .36, "wood", "cream"); lb("ink", 0, -.0285, 0, .004, .001, .3, bevel=0, wobble=0)
        for u, m in ((-.155, "dusk"), (.155, "teal")):
            patch(m, [(u - .08, .06), (u + .08, .06), (u + .055, -.06), (u + .03, -.085), (u - .03, -.085), (u - .055, -.06)], -.032); oval("white" if u > 0 else "ink", u, .06, .08, .014, -.034); tube("eh", [(u + .075, -.032, .03), (u + .12, -.032, .02), (u + .1, -.032, -.035), (u + .06, -.032, -.04)], .007, M[m], res=6)
        patch("cream", [(-.18, .061), (-.12, .061), (-.145, .0), (-.135, -.04), (-.16, .01)], -.036); tube("gj", [(.125, -.036, .055), (.165, -.036, .02), (.14, -.036, -.02), (.18, -.036, -.07)], .0035, M["gold"], res=4)
        text("ba", "まえ", YUSEI, .05, "ink", (-.155, -.0315, -.135)); text("ba", "あと", YUSEI, .05, "ink", (.155, -.0315, -.135))
    with unit(6.28, .1, "-x", 1.2): shelf(0, 1.3, .7, .13); books(-.2, -.07, 1.3, 4, 8, seed=12); gear(.17, -.06, 1.3, .075, "brass", 10); clock(-.1, 1.72, .12, "dteal", 200)
    with unit(6.28, -1.0, "-x", 1.2): [tube("hk", [(x, -.01, 1.5), (x, -.07, 1.48), (x, -.08, 1.52)], .007, M["iron"], res=6) for x in (-.1, .12)]; 
    with unit(6.28, -1.0, "-x", 1.2):
        with at(0, -.07, 1.5): cloth("dteal", .3, .66, 3, .022, .35)
    hung(2.0, 4.52, gc, .09, .17, "lampM", None, .1, 6, "ffc68c", .08); hung(4.45, 3.93, gc, .08, .16, "dim", None, .08, 5, "ffbe84", .08); hung(5.82, 3.55, .5, .09, .17, "lampM", None, .1, 6, "ffc68c", .08)
    coolwin(2.6, 3.95, za - .35, "+z", .6, .6, 6); blocker(3.8, 5.0, gc, 6, .04, 1.2); blocker(1.0, 3.2, gc, .04, 2.6, 1.2)

# ---- night post ---------------------------------------------------------------------------------------------
def post():
    x0, x1, z0, z1, y, h = -2.75, .20, 1.52, 4.52, .8, 2.35; M["wcream"] = P("wcream2", "e4c79a", scale=1.6, stretch=(1, 1, .7), grime=.35)
    shell("post", x0, x1, z0, z1, y, h, "wcream", ("floorw", "z"), [(-1.95, -.75, 1.80, 2.70)]); posts(x0, x1, z0, z1, y, h); seal(x0, x1, z0, z1, y)
    boards("wood", x0, x1, z0, z1, y + h + .02, "x", .2, -.03, ("wood", "dark")); [beam3((x, y + h - .05, z0), (x, y + h - .05, z1), .11) for x in (-2.0, -.9, -.05)]
    sash("z", z1, -1, -1.95, -.75, 1.80, 2.70, 4, 2, "dark", "wood", None); M["cork"] = P("cork2", "a9845a", scale=20, stretch=(1, 1, 1), grime=.3)
    # ---- the wall of pigeonholes. One of them is lit from inside; it belongs to 1978
    F = x0 + .33; hole = (2.73, 3.07, 2.04, 2.26); cols, rows = 8, 9; cw = 2.96 / cols
    def vx(z): return z                                    # helper names in tower coordinates
    B("dark", x0 + .02, y + 1.13, 3.02, .03, 2.26, 3.0, bevel=0)
    zs = [1.54 + i * (2.73 - 1.54) / 4 for i in range(4)] + [2.73, 3.07] + [3.07 + (i + 1) * (4.50 - 3.07) / 5 for i in range(5)]; ys = [y + .42 + i * (2.04 - y - .42) / 4 for i in range(4)] + [2.04, 2.26] + [2.26 + (i + 1) * .22 for i in range(3)]
    for z in zs: soft("honeyw", *T(x0 + .165, (ys[0] + ys[-1]) / 2, z), .33, .02, ys[-1] - ys[0], r=.005, seg=2, cuts=1)
    for yy in ys: soft("honeyw", *T(x0 + .165, yy, 3.02), .33, 2.98, .02, r=.005, seg=2, cuts=1)
    soft("dark", *T(x0 + .17, ys[-1] + .06, 3.02), .37, 3.0, .11, r=.014, cuts=2); soft("wood", *T(x0 + .17, y + .2, 3.02), .35, 2.98, .4, r=.01, cuts=2)
    for i in range(6): 
        with on("x", x0 + .345, 1.8 + i * .49, 1, y + .2): soft("honeyw", 0, -.006, 0, .46, .018, .32, r=.007); tube("dp", [(-.06, -.015, .02), (0, -.04, 0), (.06, -.015, .02)], .006, M["brass"], res=6); lb("cream", 0, -.02, .09, .12, .003, .045, bevel=0, wobble=0); text("dt", "東西南北海山"[i], YUJI, .04, "ink", (0, -.0235, .09))
    rnd = random.Random(8)
    for i in range(len(zs) - 1):
        for j in range(len(ys) - 1):
            zc, w = (zs[i] + zs[i + 1]) / 2, zs[i + 1] - zs[i]; yb, hh = ys[j] + .012, ys[j + 1] - ys[j]
            if zs[i] == 2.73 and ys[j] == 2.04: continue
            with on("x", F, zc, 1, yb):
                lb("cream", 0, -.0025, -.012, .09, .003, .016, bevel=0, wobble=0)
                kind = rnd.random()
                if kind < .14: continue
                if kind < .80:
                    q = rnd.randint(2, 6)
                    for k in range(q): ht = rnd.uniform(.5, .82) * hh; d = .05 + k * .032; soft(rnd.choice(("paper", "cream", "paper", "white", "coral", "paper", "gold", "sage", "cream", "dusk")), rnd.uniform(-.02, .02), d, ht / 2, w * rnd.uniform(.62, .85), .008, ht, r=.002, seg=1, rot=(rnd.uniform(-9, -3), rnd.uniform(-5, 5), 0), wobble=.001); 
                    lb("verm", w * .22, .043, hh * .52, .03, .003, .036, (-6, 0, 0), bevel=0, wobble=0) if rnd.random() < .6 else None
                elif kind < .94:
                    ph = rnd.uniform(.45, .7) * hh; soft("honeyw", 0, .13, ph / 2, w * .72, .2, ph, r=.008); soft("verm", 0, .13, ph / 2, .014, .204, ph + .004, r=.002, seg=1); soft("verm", 0, .13, ph / 2, w * .72 + .004, .204, .012, r=.002, seg=1)
                else: [turned("paper", [(0, 0), (.022, 0), (.022, .2), (0, .2)], -w * .2 + k * .05, .03, .024 + (.036 if k == 1 else 0), 12, (-90, 0, 0)) for k in range(3)]
    # the lit one: old light, a frame of brass, the year on a plate
    B("old", x0 + .04, 2.15, 2.90, .004, .2, .32, bevel=0, wobble=0); 
    with on("x", F, 2.90, 1, 2.15):
        for s in (-1, 1): soft("brass", s * .172, -.008, 0, .022, .024, .262, r=.005); soft("brass", 0, -.008, s * .12, .366, .024, .022, r=.005)
        with at(0, -.02, .172): soft("brass", 0, 0, 0, .22, .012, .06, r=.004); text("yr", "昭和五十三年", YUJI, .032, "ink", (0, -.0085, 0))
    light("old", "AREA", T(x0 + .06, 2.15, 2.90), 2.2, "ffd890", .2, "warm", (0, -90, 0), .3); light("old2", "POINT", T(F + .3, 2.16, 2.90), 6.0, "ffd890", .05)
    with on("x", F, 2.9, 1, y):              # cork strip across the holes: answers get pinned here
        soft("cork", 0, -.012, 1.90, 1.7, .02, .27, r=.004, cuts=3, wobble=.002); [soft("dark", 0, -.016, 1.90 + q * .145, 1.76, .03, .025, r=.006, cuts=1) for q in (-1, 1)]; [soft("dark", q * .865, -.016, 1.90, .025, .03, .3, r=.006) for q in (-1, 1)]
        with at(-.775, -.024, 1.905, ry=3): lb("paper", 0, 0, 0, .1, .003, .2, bevel=0, wobble=.002); text("hj", "へんじ", YUJI, .055, "ink", (0, -.003, -.005), vertical=True); turned("verm", [(0, 0), (.008, 0), (.006, .008), (0, .01)], 0, -.001, .085, 10, (90, 0, 0))
        [turned(m, [(0, 0), (.007, 0), (.005, .008), (0, .01)], .8 - k * .03, -.022, 1.99 - (k % 3) * .034, 10, (90, 0, 0)) for k, m in enumerate(("brass", "teal", "brass", "gold", "brass"))]
    # ---- writing desk under the window: lamp with a green shade, scale, stamps, cancel mark
    with on("z", z1, -1.33, -1, y):
        soft("tread", 0, -.3, .725, 1.74, .56, .05, r=.014, cuts=3); [soft("dark", s * .8, yy, .35, .07, .07, .7, r=.012) for s in (-1, 1) for yy in (-.08, -.52)]; soft("wood", 0, -.3, .63, 1.6, .5, .14, r=.008)
        for i in range(3): soft("honeyw", -.52 + i * .52, -.555, .63, .48, .018, .115, r=.006); turned("brass", [(0, 0), (.012, 0), (.015, .012), (0, .017)], -.52 + i * .52, -.565, .63, 12, (90, 0, 0))
        soft("dteal", -.03, -.36, .7525, .56, .36, .006, r=.003); 
        with at(.63, -.17, .75):           # letter scale
            turned("brass", [(0, 0), (.07, 0), (.07, .012), (.015, .02), (.012, .16), (0, .16)]); tube("sa", [(-.11, 0, .15), (0, 0, .165), (.11, 0, .15)], .006, M["brass"], res=6); [turned("brass", [(0, 0), (.045, 0), (.05, .008), (0, .004)], s * .11, 0, .13) for s in (-1, 1)]; soft("paper", -.11, 0, .142, .07, .05, .006, r=.001, seg=1)
        with at(-.68, -.17, .75):          # banker's lamp
            turned("copper", [(0, 0), (.06, 0), (.055, .014), (.012, .022), (.01, .3), (0, .3)]); 
            with at(0, -.03, .3, rx=-14): prism("greenlamp", [(.072 * math.cos(q * math.pi / 9), -.02 + .07 * math.sin(q * math.pi / 9)) for q in range(10)], .26, r=.006, seg=2)
        turned("wood", [(0, 0), (.02, 0), (.014, .03), (.012, .06), (.024, .085), (0, .1)], .38, -.15, .75); turned("wood", [(0, 0), (.026, 0), (.012, .03), (.02, .07), (0, .08)], .46, -.14, .75); soft("verm", .42, -.26, .757, .1, .07, .014, r=.004)
        jar("ink", "brass", -.42, -.13, .75, .03, .06); tube("pn", [(-.42, -.13, .8), (-.36, -.1, .96)], .004, M["wood"], res=6)
    light("dl", "POINT", T(-.66, y + 1.0, 4.2), 5.5, "ffd48c", .06)
    with on("z", z1, -1.33, -1, y):          # his cup, his stool, and a curtain like the one downstairs
        teacup(.7, -.42, .75, "teal"); lb("cream", .7, -.42, .7515, .1, .1, .003, bevel=.002, wobble=.001)
        with at(.63, -.075, 1.98): cloth("sage", .3, 1.0, 4, .024, .8)
        tube("cr", [(-.86, -.075, 1.985), (.86, -.075, 1.985)], .009, M["brass"], res=8)
        for i, a in enumerate((-.52, -.2, .12)):
            with at(a, -.078, 1.978, ry=R(-1, 1)): cloth("sage", .31, .25 + .015 * (i % 2), 2, .009, .98)
    stool(-1.36, 3.98, y, "ochre")
    # ---- east corner: sacks, parcels, the old red postbox come in from the rain
    with at(*T(-.08, y, 4.18)):
        M["red"] = P("red", "red", scale=5, light="f08060"); turned("ink", [(0, 0), (.17, 0), (.17, .06), (0, .06)], seg=28); turned("red", [(0, .06), (.15, .06), (.15, .86), (.178, .87), (.178, .92), (.172, .945), (.158, .97), (.136, .995), (.106, 1.017), (.07, 1.033), (.034, 1.042), (.03, 1.05), (.032, 1.065), (.022, 1.078), (0, 1.083)], seg=40)
        with at(0, 0, 0, rz=-38): soft("ink", 0, -.147, .76, .15, .02, .03, r=.006); soft("red", 0, -.158, .785, .18, .035, .018, r=.006); soft("cream", 0, -.146, .5, .16, .02, .2, r=.006); text("pm", "〒", ROCK, .1, "red", (0, -.1575, .53)); text("pm", "よる", YUSEI, .05, "ink", (0, -.1575, .445))
    for k, (x, z, w, hh, m) in enumerate(((-.05, 3.72, .36, .24, "honeyw"), (-.02, 3.72, .28, .18, "pale"), (.0, 3.35, .32, .3, "clay"))):
        yy = y + (.24 if k == 1 else 0); soft(m, *T(x, yy + hh / 2, z), w, .3, hh, r=.012, rot=(0, 0, R(-8, 8))); soft("verm" if k != 1 else "cream", *T(x, yy + hh / 2, z), .02, .306, hh + .006, r=.003, seg=1); lb("cream", *T(x - w / 2 - .002, yy + hh * .55, z + .04), .003, .1, .07, bevel=0, wobble=0)
    # letters on strings under the ceiling, drying after the rain, with small red pegs; a sorting satchel, a map of the rounds
    for z, yy in ((2.35, 2.92), (3.35, 2.96)):
        pts = [(x0 + .4 + (x1 - x0 - .45) * k / 10, yy - .09 * math.sin(math.pi * k / 10), z) for k in range(11)]; tube("st", [T(*p) for p in pts], .004, M["straw"], res=4)
        for k in range(1, 10):
            p = pts[k]
            if (k + int(z * 2)) % 4 == 0: continue
            with at(*T(*p), rz=R(-12, 12), rx=R(-7, 7)):
                m = ("paper", "cream", "coral", "white", "jade", "paper")[(k * 5 + int(z)) % 6]; soft(m, 0, 0, -.075, .19, .005, .13, r=.001, seg=1, rot=(0, R(-5, 5), 0)); [lb("ink", -.02, d * .0035, -.07 - q * .02, .09, .001, .005, bevel=0, wobble=0) for q in range(2) for d in (-1, 1)]; [lb("verm", .065, d * .0035, -.04, .028, .001, .034, bevel=0, wobble=0) for d in (-1, 1)]; soft("verm", 0, 0, -.006, .012, .018, .035, r=.003, seg=1)
    with on("x", x1, 2.45, -1, y):
        with at(0, 0, 1.45, ry=-1.5):
            picture(1.1, .74, "rust"); patch("dteal", [(-.53, -.35), (.53, -.35), (.53, .35), (-.53, .35)], -.031)
            coast = [(-.5, -.3), (-.34, -.33), (-.2, -.27), (-.05, -.3), (.08, -.22), (.2, -.24), (.27, -.12), (.4, -.1), (.47, .02), (.44, .14), (.49, .25), (.36, .33), (.18, .3), (.05, .33), (-.1, .31), (-.24, .33), (-.4, .3), (-.5, .33)]
            for _ in range(2): coast = [((a * w0 + c * w1), (b * w0 + d * w1)) for (a, b), (c, d) in zip(coast, coast[1:] + coast[:1]) for w0, w1 in ((.75, .25), (.25, .75))]
            patch("cream", [(a * 1.03, b * 1.02) for a, b in coast], -.0335); patch("jade", [(a * .97 - .005, b * .94) for a, b in coast], -.036)
            for a, b, q in ((-.34, .08, .09), (-.2, .14, .12), (-.08, .1, .08), (.22, .17, .1), (.33, .15, .07)): patch("leaf2", [(a - q, b - .04), (a + q, b - .04), (a, b + q * .8)], -.038 - q * .015); patch("cream", [(a - q * .3, b + q * .52), (a + q * .3, b + q * .52), (a, b + q * .8)], -.0425)
            for a, b, m in ((-.42, -.13, "verm"), (-.24, -.17, "gold"), (-.05, -.18, "coral"), (.12, -.1, "verm"), (.3, -.02, "gold")): lb(m, a, -.039, b, .04, .003, .034, bevel=0, wobble=0); patch("indigo", [(a - .03, b + .016), (a + .03, b + .016), (a, b + .042)], -.0435)
            lb("cream", -.33, -.043, .28, .36, .001, .1, bevel=0, wobble=.002)
            tube("rt", [(-.42, -.041, -.2), (-.25, -.041, -.02), (-.05, -.041, -.08), (.1, -.041, .12), (.3, -.041, .05), (.42, -.041, .22)], .005, M["verm"], res=4); [turned("gold", [(0, 0), (.02, 0), (0, .016)], a, -.04, b, 12, (90, 0, 0)) for a, b in ((-.42, -.2), (-.25, -.02), (-.05, -.08), (.1, .12), (.42, .22))]; text("mp", "夜の配達", YUJI, .075, "ink", (-.33, -.046, .275))
    with on("x", x1, 3.62, -1, y):           # over the parcels: a sheet of stamps nobody dared to tear, his lamps for the round
        with at(0, 0, 1.78, ry=1.2):
            picture(.62, .56, "wood"); st = (("dteal", "moon"), ("coral", "fish"), ("gold", "hill"), ("indigo", "star"), ("sage", "leaf"), ("rust", "sun"))
            for k, (m, what) in enumerate(st):
                u, w_ = -.195 + (k % 3) * .195, .125 - (k // 3) * .25; lb("white", u, -.031, w_, .176, .002, .226, bevel=0, wobble=0); lb(m, u, -.0345, w_, .15, .002, .2, bevel=0, wobble=.001); d = -.0385
                if what == "moon": oval("cream", u + .015, w_ + .02, .045, .045, d); oval(m, u + .036, w_ + .032, .038, .038, d - .003)
                elif what == "sun": oval("gold", u, w_ - .01, .05, .05, d); [patch("cream", [(u - .07, w_ - .05 - q * .02), (u + .07, w_ - .05 - q * .02), (u + .07, w_ - .057 - q * .02), (u - .07, w_ - .057 - q * .02)], d - .003) for q in range(2)]
                elif what == "hill": patch("indigo", [(u - .07, w_ - .07), (u + .07, w_ - .07), (u + .005, w_ + .06)], d); patch("cream", [(u - .017, w_ + .026), (u + .023, w_ + .026), (u + .005, w_ + .06)], d - .003)
                elif what == "fish": oval("cream", u - .012, w_, .046, .024, d); patch("cream", [(u + .026, w_), (u + .062, w_ + .028), (u + .062, w_ - .028)], d); oval("ink", u - .036, w_ + .005, .005, .005, d - .003, 8)
                elif what == "star": [patch("gold", [(u + .055 * math.cos(q), w_ + .055 * math.sin(q)), (u + .016 * math.cos(q + 1.57), w_ + .016 * math.sin(q + 1.57)), (u + .016 * math.cos(q - 1.57), w_ + .016 * math.sin(q - 1.57))], d - .002 * i) for i, q in enumerate([1.57 + q * 1.2566 for q in range(5)])]
                else: patch("leaf0", [(u, w_ - .07), (u + .04, w_ - .01), (u + .012, w_ + .065), (u - .036, w_ + .01)], d); tube("lf", [(u, d - .002, w_ - .08), (u + .008, d - .002, w_ + .04)], .002, M["cream"], res=4)
        shelf(0, 1.27, .95, .19)
        for x_, k in ((-.3, 1.0), (-.12, .82)):       # hand lanterns, resting
            turned("dim", [(.036 * k, 0), (.05 * k, .03 * k), (.055 * k, .07 * k), (.05 * k, .11 * k), (.036 * k, .14 * k)], x_, -.1, 1.278, 18, cap=False); [turned("ink", [(0, 0), (.038 * k, 0), (.038 * k, .014), (0, .016)], x_, -.1, 1.272 + q * .14 * k, 16) for q in (0, 1)]; tube("lh", [(x_ - .034 * k, -.1, 1.28 + .15 * k), (x_, -.1, 1.28 + .24 * k), (x_ + .034 * k, -.1, 1.28 + .15 * k)], .004, M["iron"], res=6)
        turned("dteal", [(0, 0), (.042, 0), (.044, .01), (.044, .17), (.03, .19), (0, .19)], .1, -.1, 1.272, 20); turned("copper", [(.032, .185), (.034, .19), (.034, .235), (.028, .245), (0, .245)], .1, -.1, 1.272, 18, cap=False); books(.31, -.1, 1.272, 4, 4, seed=17)
    with on("z", z0, -1.88, 1, y):       # by the door: the clock that rules the round, the cap and cape of whoever walks it
        clock(-.02, 1.86, .17, "rust", 65); soft("wood", 0, -.012, 1.5, .74, .026, .08, r=.01); [tube("hk", [(x, -.02, 1.5), (x, -.08, 1.48), (x, -.09, 1.53)], .008, M["brass"], res=6) for x in (-.17, .27)]
        with at(-.17, -.075, 1.49): cloth("indigo", .62, .98, 5, .032, .5)        # long cape, short cape, collar
        with at(-.17, -.115, 1.5): cloth("navy", .58, .4, 4, .022, .5); soft("indigo", 0, 0, -.005, .27, .075, .06, r=.028, wobble=.004); turned("brass", [(0, 0), (.013, 0), (.009, .008), (0, .01)], 0, -.045, -.03, 12, (90, 0, 0))
        boots(-.2, -.13, 0, "iron")
        with at(.27, -.12, 1.43, rx=14): turned("indigo", [(0, .1), (.13, .1), (.145, .085), (.115, .05), (.112, 0), (.105, 0), (.1, .06), (0, .07)], seg=30); turned("verm", [(.1165, .01), (.1175, .038)], seg=30, cap=False); turned("brass", [(0, 0), (.02, 0), (.015, .008), (0, .01)], 0, -.117, .052, 14, (90, 0, 0)); soft("ink", 0, -.135, -.004, .16, .09, .012, r=.006, rot=(14, 0, 0))
    with on("x", x1, 1.72, -1, y): [tube("hk", [(0, -.01, 1.52), (0, -.07, 1.5), (0, -.08, 1.54)], .007, M["iron"], res=6)]; soft("clay", 0, -.08, 1.0, .3, .1, .24, r=.03); soft("wood", 0, -.1, 1.06, .31, .1, .14, r=.03); turned("brass", [(0, 0), (.014, 0), (0, .01)], 0, -.152, 1.0, 10, (90, 0, 0)); tube("sl", [(-.14, -.08, 1.1), (-.06, -.075, 1.4), (0, -.075, 1.52), (.06, -.075, 1.4), (.14, -.08, 1.1)], .009, M["clay"], res=6)
    hung(-1.45, 2.88, 2.55, .115, .22, "dim", "〒", .15, 8, "ffc488"); light("fill", "POINT", T(-1.7, y + 1.5, 2.3), 6, "ffb870", .3)
    soft("indigo", *T(-1.2, y + .006, 2.75), 1.3, .85, .012, r=.004, seg=1, cuts=3, wobble=.004); [soft("cream", *T(-1.2, y + .0135, 2.75 + s * .33), 1.24, .05, .003, r=.001, seg=1, cuts=2) for s in (-1, 1)]
    coolwin(-1.35, 2.3, z1 + .4, "-z", 1.2, .9, 12); eaves(x0 - .3, x1 + .3, z1 + .1, 1.7, .7); blocker(-1.3, y + h + .2, 3, 4, .04, 4)
    return {"door": ((-.92, y + 1.55, 1.75), (-2.0, y + 1.15, 4.2)), "wall": ((-1.4, y + 1.55, 2.9), (-2.7, y + 1.2, 2.9)), "desk": ((-1.3, y + 1.55, 3.4), (-1.3, y + .9, 4.5)), "east": ((-1.9, y + 1.55, 2.6), (.1, y + 1.0, 3.6)), "back": ((-1.0, y + 1.55, 3.7), (-1.0, y + 1.3, 1.5))}

ROOMS = {"lost": lost, "workshop": workshop, "post": post}
