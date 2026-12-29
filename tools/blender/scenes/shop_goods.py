"""Everything on and round the shop counter, and the packets, bottles and tins on its shelves (INTERIOR lane).
Each piece is built in a unit's local frame: X = width, -Y = front, Z = up, origin on the surface it stands on."""
from interior_kit import *
from interior_kit import _bm
import interior_kit as K
M = K.MATS
P = painted

def setup():
    """Materials that go with these pieces; call after the scene has filled K.MATS."""
    for k, c, s, st, kw in (("ivory", "e2d2ac", 5, (1, 1, .5), {}), ("enamel", "c23c2c", 5, (1, 1, .5), dict(light="f0906a")), ("chrome", "a9a7a0", 7, (1, 1, .3), dict(dark="4a4854", light="fff3da")),
                            ("black", "2c2733", 6, (1, 1, .6), dict(light="7d7488")), ("bun", "f4e6c6", 9, (1, 1, 1), dict(dark="cfa878", light="fffaf0", wear=0, grime=.35)), ("key", "f3e8cc", 9, (1, 1, 1), dict(grime=.7)),
                            ("rubber", "3a4a50", 6, (1, 1, 1), {}), ("kraft", "c39a62", 5, (1, 1, .5), {}), ("brass", "d7a243", 6, (1, 1, .4), dict(light="ffe9a8")), ("tinM", "b9b4a6", 6, (1, 1, .3), dict(light="fff6e0")),
                            ("lidglass", "8fb0a6", 6, (1, 1, .5), dict(light="e8fff2"))):
        M[k] = P(k, c, scale=s, stretch=st, **kw)
    M["dig"] = glow("dig", "9ff0c0", 2.2); M["bulb"] = glow("bulb", "ffbf5a", 2.2)

def rp(prof, r=.006, n=3):
    """Round the corners of a lathe outline so its edges catch light."""
    out = [prof[0]]
    for a, b, c in zip(prof, prof[1:], prof[2:]):
        va, vc = V((a[0] - b[0], a[1] - b[1])), V((c[0] - b[0], c[1] - b[1])); la, lc = va.length, vc.length
        k = min(r, la * .45, lc * .45); va.normalize(); vc.normalize(); p, q = V(b) + va * k, V(b) + vc * k
        for i in range(n + 1): t = i / n; w = p * (1 - t) ** 2 + V(b) * 2 * t * (1 - t) + q * t * t; out.append((w.x, w.y))
    return out + [prof[-1]]
LOD = [1.0]          # shelf goods are built lighter than what stands on the counter
def turn(mat, prof, x=0, y=0, z=0, r=.006, seg=24, rot=(0, 0, 0), n=2, **kw):
    if LOD[0] < 1: seg = max(8, int(seg * LOD[0])); n = 1 if r < .008 else 2; r = r if r >= .004 else 0
    if not r: return lathe("tn", prof, m_(mat), (x, y, z), rot, seg=seg, wobble=kw.pop("wobble", 0), **kw)
    return lathe("tn", rp(prof, r, n), m_(mat), (x, y, z), rot, seg=seg, wobble=kw.pop("wobble", 0), **kw)
def band(mat, r0, z0, r1, z1, x=0, y=0, z=0, seg=20):
    if LOD[0] < 1: seg = max(8, int(seg * LOD[0]))
    return lathe("bn", [(r0, z0), (r1, z1)], m_(mat), (x, y, z), seg=seg, wobble=0, cap=False)
def word(t, size, mat, x, y, z, font="ZenMaruGothic-Bold.ttf", rot=(90, 0, 0), vertical=False, wrap=0):
    ob = text("w", list(t) if vertical else t, font, size, mat, (x, y, z), rot, vertical)
    if wrap:            # lay the letters round a bottle or tin of this radius
        for v in ob.data.vertices: a = v.co.x / wrap; v.co.z += wrap * (math.cos(a) - 1); v.co.x = wrap * math.sin(a)
    if LOD[0] < 1:      # small print on a shelf: keep the strokes, drop most of the points
        d = ob.modifiers.new("d", "DECIMATE"); d.decimate_type = "DISSOLVE"; d.angle_limit = math.radians(16)
    return ob
def patch(mat, pts, y=0):
    """Flat painted shape on the front, from (x, z) points."""
    return put(_bm("pt", lambda bm: bm.faces.new([bm.verts.new((a, y, b)) for a, b in pts])), m_(mat))
def oval(mat, x, z, rx, rz, y, n=14): return patch(mat, [(x + rx * math.cos(2 * math.pi * k / n), z + rz * math.sin(2 * math.pi * k / n)) for k in range(n)], y)

# ====================================================================== the till
def till():
    """A 1980s Japanese shop till, clerk's side towards -Y: drawer unit, sloped keyboard, green display, paper roll, customer display."""
    # feet, drawer unit with a real seam all round the drawer front
    for sx in (-1, 1):
        for sy in (-1, 1): cyl("rubber", sx * .17, sy * .16, 0, .016, .012, 10)
    soft("dteal", 0, .006, .06, .43, .4, .096, r=.012, seg=4)
    lb("ink", 0, -.1945, .058, .404, .012, .082, bevel=0, wobble=0)
    soft("dteal", 0, -.203, .058, .392, .016, .07, r=.006); soft("teal", 0, -.215, .078, .16, .016, .012, r=.005)          # finger lip
    turn("brass", [(0, 0), (.0135, 0), (.0135, .008), (0, .009)], .155, -.21, .056, .002, 16, (90, 0, 0)); lb("ink", .155, -.2205, .056, .0025, .002, .013, bevel=0, wobble=0)
    word("レジ", .022, "cream", -.15, -.2132, .056)
    # body: low front, sloped key deck, upright display housing
    prism("ivory", [(-.19, .112), (.19, .112), (.19, .3), (.165, .325), (.06, .325), (.035, .245), (-.17, .15), (-.19, .142)], .41, r=.012, seg=4)
    for s in (-1, 1): lb("black", s * .2055, 0, .118, .003, .37, .006, bevel=0, wobble=0)
    # key deck
    a = math.degrees(math.atan2(.095, .205)); keys(a)
    # operator display, leaning back
    with at(-.055, .0435, .284, rx=-17):
        soft("black", 0, 0, 0, .23, .014, .058, r=.006); lb("ink", 0, -.0075, 0, .205, .002, .04, bevel=0, wobble=0)
        seven("¥0", .0, -.0095, 0, .028); [oval("dig", -.09 + k * .012, .013, .002, .002, -.0092, 6) for k in range(2)]
    # paper roll housing on the right, with a receipt that has started to curl
    soft("black", .14, .105, .327, .098, .085, .012, r=.005); lb("ink", .14, .083, .335, .07, .007, .003, bevel=0, wobble=0)
    receipt(.14, .083, .333)
    # customer display on a stalk, facing +Y
    turn("ivory", [(.034, 0), (.034, .008), (.014, .016), (.012, .075), (0, .075)], -.12, .12, .322, .004, 16)
    with at(-.12, .12, .425, rz=180, rx=-8):
        soft("ivory", 0, 0, 0, .19, .058, .07, r=.014, seg=4); lb("ink", 0, -.0292, 0, .16, .002, .044, bevel=0, wobble=0); seven("¥0", 0, -.0308, 0, .03)
    # customer's side: vents, badge, a sticker, the cable
    with at(0, .19, 0, rz=180):
        for k in range(7): lb("black", -.1 + k * .014, -.0008, .2, .006, .002, .06, bevel=0, wobble=0)
        soft("brass", .1, -.002, .268, .1, .005, .024, r=.002); word("夜中", .017, "ink", .1, -.0068, .268)
        oval("coral", .1, .19, .032, .032, -.0015, 20); oval("cream", .092, .195, .004, .005, -.002, 8); oval("cream", .108, .195, .004, .005, -.002, 8)
        for s in (-1, 1): patch("coral", [(.1 + s * .03, .2), (.1 + s * .012, .216), (.1 + s * .028, .233)], -.0015)
        word("スマイル¥0", .017, "dteal", .1, -.0028, .145)
        soft("ivory", 0, .012, .058, .36, .02, .07, r=.006)
    tube("cb", [(-.17, .2, .03), (-.2, .23, .01), (-.24, .2, .006), (-.25, .1, .006)], .006, M["rubber"])

def seven(s, x, y, z, h):
    """Glowing segment digits, right aligned round x; '¥' is drawn in the same hand."""
    w = h * .5; t = h * .13; seg = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd"}
    X = x + h * 1.6
    for ch in reversed(s):
        if ch == "¥":
            for k in (-1, 1): patch("dig", [(X + k * w * .45, z + h / 2), (X + k * w * .45 - k * t, z + h / 2), (X - k * t * .4, z), (X + k * t * .6, z)] if k > 0 else [(X - w * .45, z + h / 2), (X - t * .6, z), (X + t * .4, z), (X - w * .45 + t, z + h / 2)], y)
            patch("dig", [(X - t / 2, z), (X - t / 2, z - h / 2), (X + t / 2, z - h / 2), (X + t / 2, z)], y)
            for q in (-.02, -.2): patch("dig", [(X - w * .4, z + h * q), (X - w * .4, z + h * q - t * .7), (X + w * .4, z + h * q - t * .7), (X + w * .4, z + h * q)], y)
        else:
            H = {"a": h / 2, "g": 0, "d": -h / 2}; Q = {"f": (-1, .25), "b": (1, .25), "e": (-1, -.25), "c": (1, -.25)}
            for c in seg[ch]:
                if c in H: patch("dig", [(X - w * .4, z + H[c] - t / 2), (X + w * .4, z + H[c] - t / 2), (X + w * .4, z + H[c] + t / 2), (X - w * .4, z + H[c] + t / 2)], y)
                else: q, o = Q[c]; patch("dig", [(X + q * w / 2 - t / 2, z + h * (o - .2)), (X + q * w / 2 + t / 2, z + h * (o - .2)), (X + q * w / 2 + t / 2, z + h * (o + .2)), (X + q * w / 2 - t / 2, z + h * (o + .2))], y)
        X -= h * .82

def keys(a):
    """Key deck in its own frame: X right, Y up the slope, Z out of it."""
    with at(0, -.0695, .1985, rx=a):
        soft("black", 0, 0, .001, .378, .208, .008, r=.004)
        def key(m, x, y, w=.026, h=.0265, t="", tc="ink", size=.0145):
            soft(m, x, y, .0105, w, h, .013, r=.0035, seg=2, taper=(.84, .84), wobble=0)
            if t: text("kt", t, "ZenMaruGothic-Bold.ttf", size, tc, (x, y, .0174), (0, 0, 0))
        P5 = [.078 - k * .0335 for k in range(5)]
        for i, col in enumerate((("coral", "gold", "jade", "teal", "plum"), ("coral", "gold", "jade", "teal", "plum"))):      # departments
            for j, c in enumerate(col): key(c, -.165 + i * .031, P5[j], t="食菓飲冊雑酒傘灯茶他"[i * 5 + j], tc="cream", size=.0125)
        for j, row in enumerate(("789", "456", "123")):                                                               # numbers
            for i, d in enumerate(row): key("key", -.09 + i * .032, P5[j + 1], .0275, .0275, d, size=.0165)
        key("key", -.074, P5[4], .0595, .0275, "0", size=.0165); key("key", -.026, P5[4], .0275, .0275, "00", size=.012)
        for i, (t, c) in enumerate((("×", "tinM"), ("%", "tinM"), ("C", "gold"))): key(c, -.09 + i * .032, P5[0], .0275, .0265, t, size=.015)
        for j in range(3): key("tinM", .022, P5[j], .031, .0265, ("値引", "取消", "返品")[j], size=.0105)
        for j in range(3): key("tinM", .058, P5[j], .031, .0265, ("メモ", "部門", "単価")[j], size=.0105)
        key("jade", .04, P5[3], .067, .0265, "小計", "cream", .0145); key("teal", .04, P5[4], .067, .0265, "預り", "cream", .0145)
        key("verm", .108, (P5[3] + P5[4]) / 2, .052, .06, "現計", "cream", .019)
        for j in range(3): key("ivory", .108, P5[j], .052, .0265, ("領収", "点検", "精算")[j], size=.012)
        # mode switch with its key left in
        turn("chrome", [(0, 0), (.02, 0), (.02, .008), (.011, .012), (0, .012)], .162, .055, .004, .002, 20); lb("brass", .162, .055, .03, .004, .018, .03, bevel=.0015, wobble=0)
        for k in range(5): b = math.radians(30 + k * 30); oval_flat("cream", .162 + .0255 * math.cos(b), .055 + .0255 * math.sin(b), .0022, .0056)
def oval_flat(mat, x, y, r, z, n=8): return put(_bm("of", lambda bm: bm.faces.new([bm.verts.new((x + r * math.cos(2 * math.pi * k / n), y + r * math.sin(2 * math.pi * k / n), z)) for k in range(n)])), m_(mat))

def ribbon(mat, pts, w, lines=(), thick=0):
    """Paper strip along a (y, z) path; lines = [(t, width, material)] printed on it."""
    c = [V((p[0], p[1])) for p in pts]
    def at_(t):
        f = t * (len(c) - 1); i = min(len(c) - 2, int(f)); u = f - i; p = [c[max(0, i - 1)], c[i], c[i + 1], c[min(len(c) - 1, i + 2)]]
        return .5 * ((2 * p[1]) + (p[2] - p[0]) * u + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * u * u + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * u ** 3)
    def strip(name, t0, t1, w_, m, off, n):
        def f(bm):
            rows = []
            for k in range(n + 1):
                t = t0 + (t1 - t0) * k / n; p = at_(t); d = (at_(min(1, t + .01)) - at_(max(0, t - .01))).normalized(); nrm = V((-d.y, d.x)) if off >= 0 else V((d.y, -d.x)); q = p + nrm * abs(off)
                rows.append((bm.verts.new((-w_ / 2, q.x, q.y)), bm.verts.new((w_ / 2, q.x, q.y))))
            for r0, r1 in zip(rows, rows[1:]): bm.faces.new((r0[0], r0[1], r1[1], r1[0])).smooth = True
        return put(_bm(name, f), m_(m))
    strip("rb", 0, 1, w, mat, 0, 18); b = strip("rb2", 0, 1, w, mat, 0, 18); b.data.flip_normals(); b.location.y -= 0
    b.modifiers.new("d", "DISPLACE").strength = .0006
    for t, k, m in lines: strip("rl", t - .012, t + .012, w * k, m, .0009, 1); strip("rl", t - .012, t + .012, w * k, m, -.0009, 1)
def receipt(x, y, z):
    with at(x, y, z): ribbon("paper", [(0, -.01), (0, .05), (-.012, .1), (-.045, .125), (-.08, .112), (-.094, .085)], .062, [(.2 + k * .075, (.7, .5, .75, .4, .7, .6, .3)[k % 7], "iron") for k in range(8)])

# ====================================================================== steamed buns
def bun(x, y, z, r=.05, mat="bun", dot=None):
    """A steamed bun: plump, pinched into pleats at the crown."""
    def f(bm):
        n, rows = 30, 9; g = []
        for j in range(rows + 1):
            t = j / rows; a = t * math.pi * .5; rad = math.cos(a) ** .55 if t < 1 else 0; h = math.sin(a) ** 1.15 * .74
            ring = []
            for i in range(n):
                b = 2 * math.pi * i / n; pl = 1 - .17 * max(0, t - .3) * (1 + math.sin(b * 10 + t * 2.4)); ring.append(bm.verts.new((r * rad * pl * math.cos(b + t * .35), r * rad * pl * math.sin(b + t * .35), r * (h + .07 * max(0, t - .78) * 2))))
            g.append(ring)
        for a, b in zip(g, g[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])).smooth = True
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004)
    put(_bm("bun", f), m_(mat), (x, y, z), (0, 0, R(0, 360)), wobble=.0012)
    if dot: turn(dot, [(0, 0), (r * .14, 0), (r * .1, .003), (0, .004)], x + r * .3, y - r * .3, z + r * .66, .001, 8, (28, 28, 0))
    lathe("bp", [(0, 0), (r * 1.02, 0), (r * 1.02, .002)], m_("paper"), (x, y, z - .002), seg=8, wobble=.001)

def bun_case(heat):
    """Counter steamer for buns, open to the clerk (+Y is the clerk's side here, -Y the customer's)."""
    W, D, H = .7, .43, .6
    for sx in (-1, 1):
        for sy in (-1, 1): cyl("rubber", sx * .29, sy * .16, 0, .02, .014, 10)
    soft("enamel", 0, 0, .063, W, D, .1, r=.022, seg=4); soft("ivory", 0, 0, .12, W - .012, D - .012, .022, r=.008)
    for sx in (-1, 1):
        for sy in (-1, 1): soft("chrome", sx * (W / 2 - .02), sy * (D / 2 - .02), .33, .022, .022, .42, r=.007)
        for z in (.14, .335): soft("chrome", sx * (W / 2 - .02), 0, z, .012, D - .05, .012, r=.004)
        tube("rl", [(sx * (W / 2 - .012), -D / 2 + .03, .53), (sx * (W / 2 - .012), D / 2 - .03, .53)], .006, M["chrome"])
    soft("enamel", 0, 0, .575, W + .02, D + .02, .075, r=.026, seg=4); soft("ivory", 0, 0, .624, W - .1, D - .1, .03, r=.013)
    turn("chrome", [(.028, 0), (.03, .012), (.022, .03), (.03, .036), (.03, .042), (0, .046)], .2, 0, .636, .003, 18)       # steam cap
    lb(heat, 0, 0, .5335, W - .1, D - .12, .008, bevel=0, wobble=0)
    # curved sign to the customer, small one to the clerk
    with at(0, -D / 2 - .012, .577): soft("cream", 0, 0, 0, .5, .014, .058, r=.005); word("中華まん", .045, "verm", 0, -.0098, 0, "RocknRollOne-Regular.ttf")
    with at(0, D / 2 + .012, .577, rz=180):
        soft("cream", 0, 0, 0, .34, .012, .046, r=.004); word("肉まん ¥190", .034, "verm", 0, -.0088, 0, "RocknRollOne-Regular.ttf")
    # clerk's side of the base: thermostat, pilot light, water drawer
    with at(0, D / 2, .062, rz=180):
        turn("chrome", [(0, 0), (.026, 0), (.026, .004), (0, .005)], -.24, 0, 0, .001, 20, (90, 0, 0)); turn("black", [(.02, 0), (.017, .018), (0, .019)], -.24, -.004, 0, .003, 18, (90, 0, 0)); lb("cream", -.24, -.0245, .008, .003, .002, .014, bevel=0, wobble=0)
        turn("bulb", [(.007, 0), (.006, .005), (0, .007)], -.185, 0, .0, .002, 10, (90, 0, 0)); soft("chrome", .07, -.003, 0, .3, .01, .05, r=.004); soft("black", .07, -.014, .006, .09, .012, .01, r=.004)
        word("給水", .017, "ink", .19, -.0098, 0)
    # wire racks with buns: white ones, golden pizza buns, sweet ones with a red dot
    for lv, z in enumerate((.17, .355)):
        for y in (-.17, .17): tube("wr", [(-W / 2 + .03, y, z), (W / 2 - .03, y, z)], .004, M["chrome"], res=4)
        for k in range(21): x = -W / 2 + .035 + k * (W - .07) / 20; tube("wr", [(x, -.17, z + .003), (x, .17, z + .003)], .0022, M["chrome"], res=4)
        for i in range(5):
            for j in range(3):
                if (lv, i, j) in ((1, 3, 2), (0, 1, 2), (1, 0, 0)): continue         # sold
                gold = lv == 0 and i > 2
                bun(-.25 + i * .125 + R(-.006, .006), -.115 + j * .115 + R(-.006, .006), z + .008, R(.05, .054), "faded" if gold else "bun", None if gold or lv else "verm")
    # tongs hung on the clerk's side
    for s in (-1, 1): tube("tg", [(.375, .09 + s * .008, .52), (.385, .09 + s * .02, .4), (.385, .09 + s * .01, .28)], .0045, M["chrome"], res=6)

# ====================================================================== back bench
def coffee_machine():
    """Two-group filter machine in red enamel, 42 cm wide, 50 high."""
    for s in (-1, 1): cyl("rubber", s * .16, .02, 0, .018, .014, 10)
    soft("black", 0, 0, .03, .4, .34, .035, r=.01); soft("chrome", 0, -.07, .05, .34, .17, .008, r=.003)
    for k in range(11): lb("ink", -.15 + k * .03, -.07, .0545, .008, .14, .001, bevel=0, wobble=0)
    soft("enamel", 0, .1, .26, .4, .15, .46, r=.03, seg=4); soft("enamel", 0, .005, .4, .4, .3, .17, r=.034, seg=4); soft("black", 0, .022, .2, .34, .01, .25, r=.004)
    soft("chrome", 0, -.0, .492, .33, .22, .014, r=.005)                                                                  # cup warmer
    for k in range(3): turn("white" if k != 1 else "teal", [(0, 0), (.026, 0), (.04, .03), (.043, .058), (.038, .058), (.026, .02), (0, .016)], -.1 + k * .1, .01, .499, .003, 20)
    soft("ivory", 0, -.147, .408, .32, .01, .1, r=.004)
    for i, c in enumerate(("cream", "gold", "jade")): turn("chrome", [(.0195, 0), (.0195, .006), (0, .006)], -.015 + i * .055, -.151, .392, .002, 16, (90, 0, 0)); turn(c, [(.0145, 0), (.0135, .011), (0, .013)], -.015 + i * .055, -.156, .392, .003, 16, (90, 0, 0))
    turn("chrome", [(.031, 0), (.031, .008), (0, .008)], -.105, -.151, .408, .002, 24, (90, 0, 0)); oval("paper", -.105, .408, .025, .025, -.1612, 20); tube("nd", [(-.105, -.1635, .408), (-.092, -.1635, .424)], .0018, M["verm"], res=4)
    word("珈琲", .026, "ink", .04, -.1545, .438, "YujiBoku-Regular.ttf")
    for s in (-1, 1):
        turn("chrome", [(0, .03), (.03, .03), (.032, .0), (.024, -.014), (0, -.014)], s * .085, -.075, .3, .004, 20); turn("chrome", [(.007, 0), (.006, -.028), (0, -.028)], s * .085, -.075, .288, .001, 10)
        tube("hn", [(s * .085, -.1, .307), (s * .085, -.17, .3), (s * .085, -.215, .29)], .012, M["black"], radii=[.7, 1, 1.15])
    turn("white", [(0, 0), (.027, 0), (.04, .05), (.043, .082), (.038, .082), (.027, .012), (0, .012)], -.085, -.078, .055, .003, 24); tube("cu", [(-.123, -.09, .125), (-.15, -.1, .115), (-.148, -.1, .085), (-.122, -.088, .078)], .005, M["white"])
    turn("lidglass", [(0, 0), (.042, 0), (.058, .03), (.056, .075), (.038, .095), (.04, .108), (0, .108)], .085, -.075, .055, .005, 24); band("dark", .0585, .03, .0562, .07, .085, -.075, .055, 24); tube("jh", [(.135, -.085, .14), (.175, -.1, .13), (.17, -.1, .085), (.14, -.088, .08)], .007, M["black"])
    tube("sw", [(.19, -.06, .42), (.225, -.09, .38), (.222, -.1, .2)], .006, M["chrome"]); turn("black", [(.009, 0), (.009, .04), (0, .04)], .222, -.1, .24, .002, 10)

def microwave():
    """Small old microwave: dial timer, glass door with its grille, handle, vents."""
    for sx in (-1, 1):
        for sy in (-1, 1): cyl("rubber", sx * .24, sy * .13, 0, .018, .014, 10)
    soft("ivory", 0, 0, .17, .56, .35, .312, r=.022, seg=4)
    soft("tinM", -.075, -.176, .17, .392, .014, .276, r=.012); soft("black", -.082, -.183, .17, .33, .01, .214, r=.018, wobble=0); lb("ink", -.082, -.1885, .17, .29, .002, .176, bevel=0, wobble=0)
    for i in range(13): oval("iron", -.082 - .126 + i * .021, .17, .0035, .078, -.1906, 8)                  # the grille behind the glass
    patch("lidglass", [(-.2, .245), (-.165, .245), (-.215, .1), (-.225, .1), (-.225, .19)], -.1918)          # one brush of light on the glass
    soft("chrome", .106, -.206, .17, .016, .016, .2, r=.006); [soft("chrome", .106, -.192, .17 + s * .085, .014, .024, .014, r=.004) for s in (-1, 1)]
    soft("tinM", .2, -.176, .17, .118, .008, .276, r=.008)
    for z, rr in ((.225, .034), (.12, .026)):
        turn("black", [(rr, 0), (rr * .94, .016), (0, .018)], .2, -.18, z, .004, 26, (90, 0, 0)); lb("cream", .2, -.1995, z + rr * .55, .004, .003, rr * .7, bevel=0, wobble=0)
        for k in range(9): a = math.radians(225 - k * 33.75); oval("ink", .2 + (rr + .009) * math.cos(a), z + (rr + .009) * math.sin(a), .0022, .0022, -.1808, 6)
    word("分", .014, "ink", .2, -.1822, .275); word("強", .012, "ink", .2, -.1822, .165); turn("bulb", [(.006, 0), (0, .004)], .2, -.18, .058, .001, 10, (90, 0, 0)); word("あたため", .017, "verm", -.082, -.1852, .298)
    for k in range(6): lb("iron", .2815, -.06 + k * .02, .22, .002, .008, .08, bevel=0, wobble=0); lb("iron", -.2815, -.06 + k * .02, .22, .002, .008, .08, bevel=0, wobble=0)
    # two bowls upside down on a cloth
    soft("coral", 0, .02, .332, .4, .24, .008, r=.003, wobble=.003, cuts=2)
    for i in range(2): turn(("jade", "navy")[i], [(.092, 0), (.095, .006), (.08, .045), (.04, .062), (.036, .062), (.036, .072), (0, .07)], -.095 + i * .2, .02, .336, .006, 30)

def kettle():
    """Hammered yellow kettle with a bamboo-wrapped bail handle, on a trivet; spout to +X."""
    turn("dark", [(0, 0), (.13, 0), (.13, .014), (0, .014)], 0, 0, 0, .004, 26)
    turn("gold", [(0, 0), (.112, 0), (.142, .035), (.15, .075), (.132, .125), (.09, .155), (.062, .162), (.06, .168), (0, .168)], 0, 0, .014, .014, 40, n=4)
    turn("gold", [(.064, 0), (.066, .006), (.045, .02), (.012, .028), (0, .028)], 0, 0, .18, .006, 32); turn("dark", [(.007, 0), (.008, .01), (.018, .02), (.016, .032), (0, .036)], 0, 0, .205, .004, 18)
    for z in (.05, .085, .118): band("brass", .1515 if z < .1 else .143, z - .0012, .1515 if z < .1 else .142, z + .0012, 0, 0, .014, 40)
    tube("sp", [(.125, 0, .075), (.175, 0, .095), (.2, 0, .15), (.232, 0, .187)], .021, M["gold"], res=16, resample=8, radii=[1.5, 1.15, .8, .62])
    for s in (-1, 1): turn("brass", [(.013, 0), (.013, .008), (0, .01)], s * .092, 0, .168, .002, 12)
    tube("bl", [(-.092, 0, .17), (-.115, 0, .255), (-.06, 0, .325), (.06, 0, .325), (.115, 0, .255), (.092, 0, .17)], .0055, M["brass"], res=8, resample=8)
    tube("bw", [(-.075, 0, .306), (-.03, 0, .3215), (.03, 0, .3215), (.075, 0, .306)], .0125, M["pale"], res=12, resample=8)
    for k in range(6): x = -.055 + k * .022; tube("bn", [(x, 0, .3), (x + .001, 0, .334)], .0135, M["dark"], res=8) if False else None

def rice_cooker():
    turn("white", [(0, 0), (.13, 0), (.158, .03), (.168, .15), (.17, .185), (0, .185)], 0, 0, .008, .014, 36, n=4); turn("tinM", [(.172, 0), (.174, .008), (.17, .014), (.1, .014)], 0, 0, .19, .003, 36, cap=False)
    turn("cream", [(.168, 0), (.164, .02), (.12, .05), (.05, .062), (0, .062)], 0, 0, .203, .012, 36, n=4); soft("black", 0, 0, .275, .085, .034, .026, r=.01); turn("chrome", [(.011, 0), (.009, .01), (0, .01)], .07, .03, .255, .002, 10)
    soft("enamel", 0, -.168, .075, .085, .014, .05, r=.005); soft("cream", 0, -.177, .068, .03, .008, .02, r=.003); word("炊飯", .016, "cream", 0, -.1772, .089); turn("bulb", [(.0045, 0), (0, .003)], .03, -.1755, .068, .001, 8, (90, 0, 0))
    for s in (-1, 1): soft("black", s * .178, 0, .15, .03, .075, .022, r=.008)

def tri(mat, x, y, z, s, d, r=.35, rot=(0, 0, 0)):
    """Rounded rice-ball triangle, d deep, standing on its base."""
    def f(bm):
        pts = []; k = s * .5; tri_ = [(-k, 0), (k, 0), (0, s * .88)]
        for i in range(3):
            a, b, c = V(tri_[i - 1]), V(tri_[i]), V(tri_[(i + 1) % 3]); p, q = b + (a - b) * r, b + (c - b) * r
            for j in range(5): t = j / 4; w = p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t; pts.append((w.x, w.y))
        rings = []
        for yy, e in ((-d / 2, .86), (-d * .42, .96), (-d * .2, 1), (d * .2, 1), (d * .42, .96), (d / 2, .86)):
            rings.append([bm.verts.new((px * e, yy, (pz - s * .36) * e + s * .36)) for px, pz in pts])
        for a, b in zip(rings, rings[1:]):
            for i in range(len(pts)): bm.faces.new((a[i], a[(i + 1) % len(pts)], b[(i + 1) % len(pts)], b[i]))
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for q in bm.faces: q.smooth = True
    return put(_bm("tri", f), m_(mat), (x, y, z), rot, wobble=.001)
def riceball(x, y, z, s=.08, band_="nori", rz=0, sticker=None):
    with at(x, y, z, rz=rz):
        tri("rice", 0, 0, 0, s, s * .5)
        soft(band_, 0, 0, s * .2, s * .44, s * .54, s * .42, r=.004, seg=2)
        if sticker: oval(sticker, 0, s * .55, s * .11, s * .09, -s * .262, 10)

def rice_board():
    """A thick cutting board with rice balls in two rows, salt, a paddle in water."""
    soft("pale", 0, 0, .017, .72, .32, .034, r=.007, cuts=3)
    for i in range(9):
        if i == 5: continue
        riceball(-.26 + (i % 5) * .118 + (i // 5) * .05, .055 - (i // 5) * .12, .034, .086, ("nori", "nori", "jade", "nori", "coral")[i % 5] if i % 4 else "nori", R(-9, 9))
    for k in range(9): lb("rice", .24 + R(-.05, .05), -.1 + R(-.03, .03), .0355, .005, .003, .003, (0, 0, R(0, 180)), bevel=0, wobble=0)
    turn("teal", [(0, 0), (.028, 0), (.045, .03), (.047, .036), (.042, .036), (.024, .01), (0, .008)], .3, .09, .034, .003, 20); turn("rice", [(.038, .028), (.02, .038), (0, .042)], .3, .09, .034, .004, 14)

# ====================================================================== small things on the counter
def candy_jar(x, y, mat, lid="dark"):
    """Glass jar full of sweets: thick foot, sweets pressed against the glass, wooden lid."""
    with at(x, y, 0):
        turn("lidglass", [(0, 0), (.05, 0), (.058, .012), (.058, .02)], 0, 0, 0, .004, 26, cap=False); turn("lidglass", [(.0575, .118), (.058, .135), (.044, .152), (.042, .162), (0, .162)], 0, 0, 0, .006, 26)
        turn(mat, [(.03, .02), (.05, .02), (.05, .125), (.03, .13), (0, .13)], 0, 0, 0, .004, 16)
        for k in range(74):
            a = k * 2.4; zz = .026 + (k / 74) * .094; rr = .0505; m = (mat, "cream", mat, "coral" if mat != "coral" else "gold")[k % 4]
            lathe("cd", [(0, -.0095), (.0085, -.005), (.0105, 0), (.0085, .005), (0, .0095)], m_(m), (rr * math.cos(a), rr * math.sin(a), zz), (R(-40, 40), R(-40, 40), 0), seg=8, wobble=0)
        turn(lid, [(.046, 0), (.047, .012), (.02, .02), (.008, .022), (.014, .03), (.012, .04), (0, .043)], 0, 0, .161, .004, 24)
        with at(0, 0, 0, rz=R(-12, 12)): band("paper", .0592, .05, .0592, .09, 0, 0, 0, 26) if False else soft("paper", 0, -.0598, .071, .046, .003, .034, r=.001); 
def coin_tray():
    """The blue tray every Japanese shop puts change on, with its rubber nubs."""
    soft("teal", 0, 0, .009, .21, .145, .018, r=.007, seg=3, wobble=0); lb("dteal", 0, 0, .0185, .18, .115, .003, bevel=0, wobble=0)      # the felt stands 2 mm proud of a tray that does not wobble
    for i in range(12):
        for j in range(7): lathe("nb", [(.0035, 0), (.0025, .003), (0, .0035)], m_("teal"), (-.077 + i * .014, -.044 + j * .0147, .0198), seg=5, wobble=0)
    for x, y, m in ((.04, .015, "brass"), (.052, -.012, "tinM"), (.022, -.02, "copper")): turn(m, [(0, 0), (.0115, 0), (.0115, .002), (0, .002)], x, y, .0226 + R(0, .001), .0006, 14, (R(-4, 4), R(-4, 4), 0))
def bell():
    """Counter bell on a turned base."""
    turn("dark", [(0, 0), (.042, 0), (.042, .008), (.034, .014), (0, .014)], 0, 0, 0, .003, 24); turn("brass", [(.038, .016), (.039, .02), (.034, .038), (.018, .05), (0, .053)], 0, 0, 0, .006, 28); turn("brass", [(.004, .05), (.004, .06), (.008, .062), (.007, .068), (0, .07)], 0, 0, 0, .0015, 12)
def chopsticks():
    turn("navy", [(0, 0), (.042, 0), (.046, .01), (.044, .1), (.038, .1), (.037, .03), (0, .03)], 0, 0, 0, .004, 24); band("cream", .0465, .05, .0463, .056, 0, 0, 0, 24); band("cream", .0463, .062, .0462, .065, 0, 0, 0, 24)
    for i in range(11): a = i * 2.4; tube("cs", [(.016 * math.cos(a), .016 * math.sin(a), .032), (R(.034, .05) * math.cos(a), R(.034, .05) * math.sin(a), R(.2, .225))], .0035, m_("pale" if i % 4 else "coral"), res=4, radii=[.8, 1.1])
def teacup():
    turn("navy", [(0, 0), (.028, 0), (.03, .006), (.043, .03), (.046, .098), (.041, .098), (.038, .035), (0, .03)], 0, 0, 0, .004, 26); turn("moss", [(0, .082), (.0395, .082)], 0, 0, 0, .001, 20); band("cream", .0462, .072, .0463, .076, 0, 0, 0, 26); turn("dark", [(0, -.001), (.06, -.001), (.063, .004), (0, .004)], 0, 0, 0, .002, 24)
def ledger():
    with at(0, 0, 0, rz=8):
        soft("plum", 0, 0, .007, .3, .21, .012, r=.004)
        for s in (-1, 1):
            lb("paper", s * .072, 0, .0165, .14, .195, .009, (0, s * 2.5, 0), bevel=.002, wobble=.0005)
            for k in range(8): lb("iron", s * .072 + R(-.006, .0), -.08 + k * .022, .0215 + .0025 * (0 if s > 0 else 0), .1 - R(0, .04), .0022, .001, (0, s * 2.5, 0), bevel=0, wobble=0)
        lb("verm", .06, -.09, .0135, .006, .05, .002, bevel=0); tube("pn", [(-.06, -.03, .028), (.05, .05, .029)], .0045, M["enamel"], res=8); tube("pn2", [(.05, .05, .029), (.062, .0587, .029)], .0045, M["ink"], res=8, radii=[1, .2])
def stamps():
    soft("dark", 0, 0, .008, .17, .11, .016, r=.004)
    for x, h in ((-.05, .062), (-.015, .05)): turn("copper" if h > .055 else "pale", [(0, 0), (.0125, 0), (.0115, h * .4), (.007, h * .6), (.0115, h * .9), (0, h)], x, .01, .016, .003, 14)
    turn("tinM", [(0, 0), (.03, 0), (.03, .012), (.026, .012), (.026, .008), (0, .008)], .045, .005, .016, .002, 22); turn("verm", [(0, .0085), (.0255, .0085)], .045, .005, .016, .001, 18)
def stool():
    turn("dteal", [(0, 0), (.165, 0), (.178, .018), (.175, .05), (.14, .066), (0, .07)], 0, 0, .52, .014, 32, n=4); band("brass", .1795, .016, .1795, .024, 0, 0, .52, 32); turn("dteal", [(.012, 0), (0, .006)], 0, 0, .59, .003, 10)
    tube("rg", [(.145 * math.cos(k * math.pi / 8), .145 * math.sin(k * math.pi / 8), .2) for k in range(17)], .009, M["chrome"], res=8, resample=2)
    for a in range(4): c, s = math.cos(a * 1.571 + .785), math.sin(a * 1.571 + .785); tube("sl", [(c * .1, s * .1, .525), (c * .17, s * .17, .008)], .0165, M["dark"], res=10); turn("rubber", [(.019, 0), (.018, .02), (0, .02)], c * .17, s * .17, 0, .003, 10)

# ====================================================================== goods
NAMES = "うすしお おかき きなこ あめ玉 みそ味 しょうゆ のり煎 黒ごま 栗まん さくら 麦こがし 月見 ゆず塩 わさび 豆せん 梅こぶ".split()
DAILY = "せっけん マッチ ろうそく 電池 たわし カイロ 絆創膏 はみがき ちり紙 ふきん".split()
def front_art(w, h, y, c1, c2, name, kind, z0=0):
    """Painted front for a packet: a colour field, one picture, the name."""
    def q(m, x0, x1, a, b, yy): return patch(m, [(x0, a), (x1, a), (x1, b), (x0, b)], yy)
    k = w / 2 * .93; e = .0016      # closer layers flicker
    if kind == 0:      # sun and hills
        q(c2, -k, k, z0 + h * .05, z0 + h * .5, y); oval("verm" if c2 != "verm" else "gold", w * .12, z0 + h * .5, w * .22, w * .22, y - e, 14); patch("paper", [(-k, z0 + h * .05), (k, z0 + h * .05), (k, z0 + h * .26), (w * .1, z0 + h * .34), (-w * .15, z0 + h * .24), (-k, z0 + h * .33)], y - 2 * e); nz_ = z0 + h * .8; nc = "paper" if c1 not in ("white", "cream", "paper", "ivory", "pale") else "ink"
    elif kind == 1:    # round label
        oval("paper", 0, z0 + h * .45, w * .37, w * .37, y, 18); oval(c2, 0, z0 + h * .45, w * .31, w * .31, y - e, 18); oval("gold", -w * .05, z0 + h * .42, w * .12, w * .08, y - 2 * e, 10); oval("paper", w * .09, z0 + h * .5, w * .06, w * .06, y - 2 * e, 8); nz_ = z0 + h * .84; nc = "paper" if c1 not in ("white", "cream", "paper", "ivory", "pale") else "ink"
    elif kind == 2:    # upright title strip
        q("paper", -w * .17, w * .17, z0 + h * .12, z0 + h * .92, y); q(c2, -k, -w * .22, z0 + h * .1, z0 + h * .2, y); q(c2, w * .22, k, z0 + h * .1, z0 + h * .2, y); word(name, min(w * .28, h * .74 / len(name)), "ink", 0, y - e, z0 + h * .52, "YujiBoku-Regular.ttf", vertical=True); return
    else:              # stripes
        for i in range(3): q(c2 if i % 2 == 0 else "paper", -k, k, z0 + h * (.1 + i * .1), z0 + h * (.19 + i * .1), y)
        oval("paper", 0, z0 + h * .56, w * .3, h * .13, y); nz_ = z0 + h * .56; nc = "ink"
    word(name, min(w * .84 / len(name), h * .17), nc, 0, y - 2 * e, nz_, "RocknRollOne-Regular.ttf")

def back_off(ob): return cull(ob, lambda c, n: n.y > .8 or n.z < -.8)
def carton(w, h, d, c1, c2, name, kind):
    back_off(soft(c1, 0, 0, h / 2, w, d, h, r=.004, seg=1, wobble=.0015)); front_art(w, h, -d / 2 - .0025, c1, c2, name, kind); lb(c2, 0, -.0, h + .0003, w * .9, d * .3, .0008, bevel=0, wobble=0)
def bag(w, h, d, c1, c2, name, kind):
    """Crisp bag: pillow of air between two crimped seams."""
    s0 = R(0, 9)
    def f(bm):
        nx, nz_ = 8, 8; g = []
        for j in range(nz_ + 1):
            v = j / nz_; row = []; puff = max(0, math.sin(math.pi * min(1, max(0, (v - .07) / .86)))) ** .55
            for i in range(nx + 1):
                u = i / nx * 2 - 1; e = max(0, 1 - abs(u) ** 2.6) ** .6; x = u * w / 2 * (1 - .07 * puff)
                y = -d / 2 * puff * e - .0025 + abs(noise.noise(V((x * 28, v * 7, s0)))) * .006 * puff      # creases go in, never out through the label
                if j in (0, nz_): y += .002 * (1 if i % 2 else -1)
                row.append(bm.verts.new((x, y, v * h)))
            g.append(row)
        for j in range(nz_):
            for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i])).smooth = True
    put(_bm("bg", f), m_(c1)); y = -d / 2 - .002
    patch(c1, [(-w * .46, 0), (-w * .46, h), (w * .46, h), (w * .46, 0)], .003); front_art(w * .8, h * .62, y - .003, c1, c2, name, kind, h * .17)
def cup_noodle(r, h, c1, c2, name):
    turn("white", [(0, 0), (r * .72, 0), (r * .72, .006), (r * .95, h * .92), (r * 1.03, h * .94), (r * 1.03, h * .985), (0, h)], 0, 0, 0, .003, 22)
    band(c1, r * .765, h * .16, r * .935, h * .82, 0, 0, 0, 22); band(c2, r * .955 * .985, h * .68, r * .955 * .985 + .001, h * .76, 0, 0, 0, 22)
    with at(0, 0, 0, rx=0): oval("paper", 0, h * .45, r * .42, r * .42, -r * .905, 14); word(name[:2], r * .36, "verm", 0, -r * .912, h * .45, "RocknRollOne-Regular.ttf")
    patch("gold", [(-r * .15, h * .94), (r * .15, h * .94), (r * .1, h * .86), (-r * .1, h * .86)], -r * 1.04)
def jar(r, h, c1, c2, name):
    turn(c1, [(0, 0), (r * .92, 0), (r, h * .06), (r, h * .66), (r * .72, h * .78), (r * .72, h * .82), (0, h * .82)], 0, 0, 0, .008, 24, n=3); turn(c2, [(0, h * .81), (r * .8, h * .81), (r * .8, h * .97), (0, h)], 0, 0, 0, .004, 22); band("paper", r * 1.045, h * .16, r * 1.045, h * .54, 0, 0, 0, 24); word(name[:3], r * .5, "ink", 0, -r * 1.075, h * .35, "YujiBoku-Regular.ttf", wrap=r * 1.075)
def tin(r, h, c1, c2, name):
    turn("tinM", [(0, 0), (r, 0), (r, .008), (r * .97, .011), (r * .97, h - .011), (r, h - .008), (r, h), (r * .9, h), (r * .9, h - .005), (0, h - .005)], 0, 0, 0, .0015, 24); band(c1, r * .994, .014, r * .994, h - .014, 0, 0, 0, 24); band("paper", r * 1.035, h * .3, r * 1.035, h * .7, 0, 0, 0, 24); word(name[:3], r * .5, "verm", 0, -r * 1.065, h * .5, "RocknRollOne-Regular.ttf", wrap=r * 1.065)
def sauce(r, h, c1, c2, name):
    turn(c1, [(0, 0), (r, 0), (r, h * .55), (r * .82, h * .67), (r * .36, h * .78), (r * .33, h * .9), (r * .42, h * .9), (r * .42, h * .92), (0, h * .92)], 0, 0, 0, .012, 24, n=3); turn(c2, [(r * .4, h * .9), (r * .4, h), (0, h)], 0, 0, 0, .003, 16); band("paper", r * 1.045, h * .12, r * 1.045, h * .46, 0, 0, 0, 24); word(name[:3], r * .5, "ink", 0, -r * 1.075, h * .29, "YujiBoku-Regular.ttf", wrap=r * 1.075)

def tidy_shelf(x0, x1, z0, rows, gap, depth, seed, daily=False):
    """One face of a gondola: products in facings of two to four, second row behind, price tags, one or two small accidents."""
    rnd = random.Random(seed); w = x1 - x0; c = (x0 + x1) / 2; colours = ["coral", "gold", "jade", "teal", "cream", "plum", "navy", "verm", "moss", "copper"]
    lb("dark", c, depth / 2 - .01, z0 + rows * gap / 2, w, .02, rows * gap, bevel=0, cuts=2)
    plan = [["carton", "bag", "carton", "tin", "bag"], ["cup", "carton", "jar", "bag", "carton"], ["sauce", "carton", "jar", "tin", "cup"]]
    for j in range(rows):
        z = z0 + j * gap; soft("pale", c, 0, z, w, depth, .03, r=.007, cuts=2)
        soft(("gold", "verm", "dteal")[j % 3], c, -depth / 2 - .008, z + .002, w, .014, .05, r=.004); lb("paper", c, -depth / 2 - .0155, z + .002, w - .02, .001, .034, bevel=0, wobble=0)
        x = x0 + .035; k = rnd.randrange(5); order = 0
        while x < x1 - .1:
            kind = plan[(j + seed) % 3][(k + order) % 5]; order += 1; c1, c2 = rnd.sample(colours, 2)
            if c1 in ("cream",) and c2 in ("cream", "gold"): c2 = "dteal" if False else "teal"
            name = rnd.choice(DAILY if daily else NAMES); art = rnd.randrange(4); H = gap - .075
            pw, ph, pd = {"carton": (rnd.uniform(.085, .15), rnd.uniform(.17, H), rnd.uniform(.05, .08)), "bag": (rnd.uniform(.14, .175), rnd.uniform(.2, H), .075), "cup": (.1, .115, .1), "jar": (.086, rnd.uniform(.13, .17), .086), "tin": (.08, .11, .08), "sauce": (.07, H, .07)}[kind]
            n = 4 if pw < .09 else 3 if pw < .13 else 2; first = x
            stack = 2 if kind in ("cup", "tin") else 1; gone = rnd.random() < .22
            for i in range(n):
                if x + pw > x1 - .02: break
                yy = -depth / 2 + .035 + pd / 2
                if not (gone and i == n - 1):
                    for s in range(stack):
                        if s and rnd.random() < .25: continue
                        with at(x + pw / 2 + rnd.uniform(-.003, .003), yy + rnd.uniform(-.006, .008), z + .0155 + s * ph, rz=rnd.uniform(-4, 4) + (rnd.choice((-16, 18)) if rnd.random() < .04 else 0)):
                            if kind == "carton": carton(pw, ph, pd, c1, c2, name, art)
                            elif kind == "bag": bag(pw, ph, pd, c1, c2, name, art)
                            elif kind == "cup": cup_noodle(pw / 2, ph, c1, c2, name)
                            elif kind == "jar": jar(pw / 2, ph, c1, c2, name)
                            elif kind == "tin": tin(pw / 2, ph, c1, c2, name)
                            else: sauce(pw / 2, ph, c1, c2, name)
                # the one behind it, only its colour and top show
                if kind in ("carton", "bag"): cull(lb(c1, x + pw / 2, yy + pd + .02, z + .0155 + ph * .49, pw * .94, pd * .8, ph * .97, bevel=.003, wobble=.001), lambda a, b: b.y > -.5 and b.z < .5)
                elif rnd.random() < .8: lathe("bk", [(pw * .48, 0), (pw * .48, ph * .8), (pw * .3, ph * .92), (0, ph * .95)], m_("tinM" if kind == "tin" else "white" if kind == "cup" else c1), (x + pw / 2, yy + pd + .02, z + .0155), seg=12, wobble=0)
                x += pw + .008
            tx = (first + x) / 2
            with at(min(tx, x1 - .06), -depth / 2 - .0165, z + .002, ry=rnd.uniform(-2, 2)): lb("cream", 0, 0, 0, .062, .002, .038, bevel=0, wobble=.001); word("¥" + str(rnd.randrange(6, 39) * 10), .022, "verm" if rnd.random() < .3 else "ink", 0, -.0024, 0)
            x += rnd.uniform(.012, .035)

# ====================================================================== cold drinks
def bottle(kind, c1, c2, name=""):
    """Drinks with real outlines. Heights 12 to 30 cm."""
    if kind == "can":
        turn("tinM", [(0, .004), (.02, .004), (.025, 0), (.031, .01), (.0325, .016), (.0325, .1), (.028, .112), (.0275, .116), (.0265, .116), (.0255, .112), (0, .112)], 0, 0, 0, .002, 22); band(c1, .0342, .017, .0342, .099, 0, 0, 0, 22); oval("paper", 0, .058, .017, .024, -.0352, 12); oval(c2, 0, .058, .012, .016, -.0358, 10)
        lb("iron", 0, -.008, .1135, .008, .016, .0015, bevel=0, wobble=0); return
    if kind == "ramune":
        turn("lidglass", [(0, 0), (.027, 0), (.03, .01), (.03, .115), (.024, .132), (.0175, .142), (.0175, .15), (.023, .162), (.021, .182), (.0135, .2), (.0135, .222), (0, .222)], 0, 0, 0, .006, 24, n=3); band(c1, .032, .03, .032, .1, 0, 0, 0, 24); band("paper", .0326, .046, .0326, .082, 0, 0, 0, 24); word("ラムネ", .017, "verm", 0, -.0334, .064, "RocknRollOne-Regular.ttf", wrap=0.0334); turn("teal", [(.016, .214), (.016, .234), (0, .236)], 0, 0, 0, .003, 16); return
    if kind == "milk":
        turn("white", [(0, 0), (.03, 0), (.033, .008), (.033, .09), (.026, .12), (.021, .134), (.021, .146), (.0245, .149), (.0245, .158), (0, .158)], 0, 0, 0, .006, 24, n=3); turn(c1, [(.0255, .15), (.025, .162), (.0, .165)], 0, 0, 0, .003, 18); oval(c1, 0, .06, .019, .021, -.0352, 14); word("牛", .024, "paper", 0, -.0364, .06); return
    if kind == "tea":
        turn(c1, [(0, 0), (.03, 0), (.033, .008), (.033, .05), (.031, .056), (.033, .062), (.033, .15), (.03, .165), (.015, .196), (.0135, .204), (.0135, .212), (0, .212)], 0, 0, 0, .006, 24, n=3); band("paper", .0352, .068, .0352, .146, 0, 0, 0, 24); band(c2, .0358, .068, .0358, .08, 0, 0, 0, 24); word(name, .03, c1 if c1 not in ("cream",) else "dteal", 0, -.0366, .112, "YujiBoku-Regular.ttf", wrap=0.0366, vertical=True); turn("white" if c2 != "white" else "jade", [(.0155, .206), (.0155, .224), (0, .225)], 0, 0, 0, .002, 16); return
    # tall sake or cider bottle: round shoulder, long neck
    turn(c1, [(0, 0), (.036, 0), (.04, .008), (.04, .15), (.036, .178), (.02, .205), (.0145, .23), (.0135, .278), (.017, .28), (.017, .29), (0, .29)], 0, 0, 0, .012, 26, n=4); band("paper", .0424, .045, .0424, .13, 0, 0, 0, 26); band(c2, .043, .045, .043, .055, 0, 0, 0, 26); band(c2, .043, .12, .043, .13, 0, 0, 0, 26); word(name, .034, "ink", 0, -.0438, .088, "YujiBoku-Regular.ttf", wrap=0.0438, vertical=len(name) > 1); turn(c2, [(.0165, .272), (.0165, .298), (0, .3)], 0, 0, 0, .003, 16)
def umbrella(mat, lean=(0, 0), h=.86, crook=0):
    """Rolled umbrella standing on its tip: eight pleats, strap, ferrule, crooked handle."""
    with at(0, 0, 0, rx=lean[0], ry=lean[1], rz=crook):
        def f(bm):
            n = 32; g = []
            for j in range(12):
                t = j / 11; r = .012 + .032 * math.sin(math.pi * min(1, t * .62 + .06)) ** .9 * (1 if t < .92 else .8); g.append([bm.verts.new((r * (1 + .2 * math.cos(8 * (2 * math.pi * i / n) + t * 1.6)) * math.cos(2 * math.pi * i / n), r * (1 + .2 * math.cos(8 * (2 * math.pi * i / n) + t * 1.6)) * math.sin(2 * math.pi * i / n), .09 + t * .55)) for i in range(n)])
            for a, b in zip(g, g[1:]):
                for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])).smooth = True
            bm.faces.new(g[-1])
        put(_bm("um", f), m_(mat)); tube("ut", [(0, 0, 0), (0, 0, .12)], .006, M["chrome"], res=8, radii=[.6, 1.2]); band("cream", .049, .44, .049, .458, 0, 0, 0, 20)
        tube("uh", [(0, 0, .62), (0, 0, h - .06), (.008, 0, h - .01), (.04, 0, h + .015), (.075, 0, h - .01), (.078, 0, h - .05)], .0105, M["dark"], res=12, resample=8)

def pillow(mat, trim, w=.38, d=.15):
    """Plump square cushion standing on its edge: pinched corners, a stitched cross band. Origin at its centre."""
    def f(bm):
        n = 14
        for s in (-1, 1):
            g = []
            for j in range(n + 1):
                row = []
                for i in range(n + 1):
                    u, v = i / n * 2 - 1, j / n * 2 - 1; p = max(0, (1 - abs(u) ** 2.4) * (1 - abs(v) ** 2.4)) ** .42; q = 1 - .07 * (1 - abs(u) ** 2) * abs(v) ** 3 - .07 * (1 - abs(v) ** 2) * abs(u) ** 3
                    row.append(bm.verts.new((u * w / 2 * q, s * d / 2 * p, v * w / 2 * q)))
                g.append(row)
            for j in range(n):
                for i in range(n): k = (g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]); bm.faces.new(k if s < 0 else k[::-1]).smooth = True
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005)
    put(_bm("pw", f), m_(mat), wobble=.006); tube("pz", [(-w * .47, 0, -w * .47), (0, 0, -w * .455), (w * .47, 0, -w * .47), (w * .455, 0, 0), (w * .47, 0, w * .47), (0, 0, w * .455), (-w * .47, 0, w * .47), (-w * .455, 0, 0), (-w * .47, 0, -w * .47)], .007, m_(trim), res=6)
    for k in range(3): oval(trim, 0, (k - 1) * w * .2, w * .075, w * .075, -d / 2 * (1.0 if k == 1 else .985) - .003, 12)
