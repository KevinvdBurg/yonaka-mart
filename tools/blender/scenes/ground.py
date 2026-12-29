"""One lie of the land for the places that meet outside, in STREET coordinates (three.js x, z; height y), and the paint that goes on it.
Two sheets that both ask level() and paint() have the same height and colour where they meet. So far: the lane to the stop and the stop, the lane to the bridge
and the bridge with its shore, the stairs and the hill.
Also here, because both ends of the railway line need it: the tunnel mouth. Everything made between `with quiet():` leaves the dice of the
scene as they were, so nothing planted later moves."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..")); sys.path.insert(0, os.path.dirname(__file__))
from contextlib import contextmanager
from build import *
from yonaka import box, _bm
from functools import lru_cache
from town_land import land, near, n2, LANE_S, LANE_B, FIELD, F1X, F2X, stair_y, bed, hill_h
import green
from green import _math, _noise, _attr, _mix, _step
R = random.uniform
UNDER = .04          # the lower of two sheets lies this much under the other
STOP = (27.4, 10.4)  # where the stop stands (src/engine/frame.ts, a half turn)
def from_stop(x, y): return STOP[0] - x, y + STOP[1]          # the stop's own Blender coordinates -> street
def to_stop(x, z): return STOP[0] - x, z - STOP[1]
TRACK = 12.6         # street z of the middle of the railway line
CLEAR = 2.5          # nothing grows nearer to it than this

@contextmanager
def quiet(seed=1):
    was = random.getstate(); random.seed(seed)
    try: yield
    finally: random.setstate(was)

# ================================================= the bank the railway tunnels through
MOUTH, BORE, SPRING = 18.2, 1.52, 1.35
def mound(x, z):
    """The wooded bank. South of the fields it is steeper than it was: the tunnel turns that way and has to stay under the earth."""
    k = smooth(14.3, 15.6, z); west = smooth(10.8, 13.2, x) * (1 - k) + smooth(10.7, 11.9, x) * k
    return 4.5 * (smooth(10.35, 13.2, z) * (1 - smooth(12.2, 13.4, x)) + smooth(10.3, 11.15, z) * smooth(12.2, 13.4, x)) * smooth(22.0, 19.6, z) * west * (1 - .12 * smooth(16, 18.2, x))
LEV = .95     # three terraces a person could really work on; the bank has its own fine grid, so the steps are cut sharp
def terrace(x, z): return x < 14.3 and 10.5 < z < 14.0 and .15 < mound(x, z) < 2.75
def steps(x, z):
    """Somebody has cut four little fields into the foot of the bank."""
    m = mound(x, z); k = (1 - smooth(13.7, 14.5, x)) * (1 - smooth(2.72, 3.15, m)) * (1 - smooth(13.6, 14.3, z)); i = math.floor(m / LEV); f = m / LEV - i
    return m * (1 - k) + (i + .94 * smooth(.68, .93, f) + .06 * f) * LEV * k
def lane(x, z):
    d = near(LANE_S, x, z); g = land(x, z) * smooth(1.6, 3.2, d if z < 9.9 else 9)
    g = max(g, steps(x, z) + min(0, g) * smooth(20.2, 21.9, z)) if z > 10.3 else g          # the foot of the bank lies level; southwards it comes down to the fields
    if z < -3.4: g += (min(g, yard(x)) - g) * smooth(-3.6, -5.1, z)      # comes in level with the ground behind the shop
    return g - .012 + n2(x, z, 1.5, 1) * .025 * smooth(1.0, 1.6, d) - (.05 * (1 - smooth(10.95, 11.25, x)) if 5 < z < 12 else 0)     # dips under the end of the road
def yard(x): return 9 * smooth(8.5, 16, x)         # behind the shop the ground is kept level; eastwards it may rise again
def stop(x, y):
    """The fields round the stop, in the stop's own coordinates."""
    rim = smooth(0, 3, min(x + 30, 9.4 - x, y + 16, 30 - y))
    z = FIELD + noise.noise(Vector((x * .22, y * .22, 3))) * .18 * rim
    if 1.0 < y < 3.5: z = -.66
    if -3.4 < y < 1.0 and abs(x) < 7.6: z = FIELD
    if abs(y) > 9 or abs(x) > 16: z += rim * max(0, noise.noise(Vector((x * .08, y * .08, 5)))) * 1.2
    if x > 6.6:         # the lane comes in level with the platform, on a low bank
        d = abs(y + 1.4) + max(0, 7.4 - x) * .2; k = 1 - smooth(1.0, 2.2, d); z = z * (1 - k) - .02 * k
    return z
EDGE = 17.9          # up to here the lane is as it was: its floor is told in the game's code
def level(x, z):
    """The ground between lane and stop. The fields fall away from the yards of the lane, and the bank runs out in a slope beside the tunnel mouth."""
    if x <= EDGE: return lane(x, z)
    s = stop(*to_stop(x, z))
    if 11.35 < z < 13.95: return s                     # the bed of the railway
    t = max(smooth(EDGE, 20.3, x), smooth(10.4, 11.2, z)); g = lane(min(x, 19.4), min(z, 10.2)) * (1 - t) + s * t if t < 1 else s
    if z > 15.4: r = .95 + 3.6 * smooth(15.4, 18.6, z) + .4 * n2(x, z, .5, 12); f = 1 - smooth(EDGE, EDGE + max(.8, r), x); g = s * (1 - f) + lane(EDGE, z) * f if f > 0 else s
    return g
def lane_sheet(x, z):
    """The lane's own sheet: beyond the join it goes on for a metre just under the other one, and its west rim goes under the road."""
    return level(x, z) - UNDER * smooth(EDGE, 18.2, x) - .2 * smooth(10.9, 10.6, x) * (1 if z > 1 else 0)

# ================================================= the wood: lane to the bridge, the bridge's own ground, its shore
BRIDGE = (-29.8, 12.); HILL = (-8., -31., 9.)          # where they stand (src/engine/frame.ts): the bridge a quarter turn, the hill straight
def from_bridge(x, y): return -y + BRIDGE[0], BRIDGE[1] - x
def to_bridge(x, z): return BRIDGE[1] - z, BRIDGE[0] - x
def from_hill(x, y): return x + HILL[0], HILL[1] - y
def to_hill(x, z): return x - HILL[0], HILL[1] - z
def lerp(a, b, t): return a + (b - a) * t
JOIN_B, JOIN_H = -18.6, -18.0           # street x and z where the upper sheet ends: the bridge's over the lane's, the hill's over the stairs'
XS = sorted(set([-90 + 3 * i for i in range(14)] + [-48 + 1.5 * i for i in range(24)] + [-12 + 1.5 * i for i in range(20)] + [18 + 2 * i for i in range(12)] + [42 + 4 * i for i in range(13)] + [-45.3, -33.5, -19.2, -19.0, -9.7, 5.6, 11.3, 15.5, 16, 18.2, 18.4, 57]))
ZS = sorted(set([-56 + 3 * i for i in range(12)] + [-20 + 1.4 * i for i in range(30)] + [22 + 1.5 * i for i in range(14)] + [43 + 3 * i for i in range(14)] + [-18.6, -18.5, -8.6, -6, -5.2, 2, 22, 32.6, 40]))
@lru_cache(None)
def _far(i, j):
    x, z = XS[i], ZS[j]; shore = -5.5 + 46 * smooth(-50, -86, x) + 5 * noise.noise(Vector((x * .13, z * .05, 40))) + 2.2 * noise.noise(Vector((x * .4, z * .4, 41)))
    return land(x, z) - (.14 if -10 < x < 11.5 and 1 < z < 14 else .02) - (6.5 * smooth(0, 9, shore - z) if x < -45.4 else 0)
def far_sheet(x, z):
    """The wide sheet of exterior.py as it is really drawn: ground_y() on its own coarse points (XS, ZS: the same lists), straight between them. A rim that has to go under it asks this."""
    import bisect
    i = max(0, min(len(XS) - 2, bisect.bisect_right(XS, x) - 1)); j = max(0, min(len(ZS) - 2, bisect.bisect_right(ZS, z) - 1)); u = max(0, min(1, (x - XS[i]) / (XS[i + 1] - XS[i]))); v = max(0, min(1, (z - ZS[j]) / (ZS[j + 1] - ZS[j])))
    a, b, c, d = _far(i, j), _far(i + 1, j), _far(i, j + 1), _far(i + 1, j + 1)
    return min(a + (b - a) * u + (d - b) * v if u > v else a + (d - c) * u + (c - a) * v, a + (b - a) * u + (c - a) * v if u + v < 1 else d + (c - d) * (1 - u) + (b - d) * (1 - v))
DIP = .1        # a rim that ends against the wide sheet goes this far under it

# ================================================= the street's asphalt, and the one line of flagstones that leads from it to the bridge
def road_edge(x):
    """North and south edge of the asphalt, street z."""
    n, s = 4.5, 12.25
    if x > 6.6: k = smooth(6.6, 10.4, x); n += (7.0 - 4.5) * k; s += (10.0 - 12.25) * k
    if x < -6.4: k = smooth(-6.4, -9.4, x); n += (7.4 - 4.5) * k; s += (9.9 - 12.25) * k
    return n, s
def road_in(x, z):
    """How far a point lies inside the asphalt; under zero outside it."""
    n, s = road_edge(x); return min((z - n) * .75, (s - z) * .75, x + 9.4)
def _rounded(line, cuts):
    """A line of (x, z) points with its corners taken off in a curve, a point every 6 cm."""
    out = [line[0]]
    for a, b, c, r in zip(line, line[1:], line[2:], cuts):
        u, v = (Vector((q[0] - b[0], q[1] - b[1])).normalized() * r for q in (a, c)); p, q = Vector(b) + u, Vector(b) + v
        out += [tuple(p * (1 - t) ** 2 + Vector(b) * 2 * t * (1 - t) + q * t * t) for t in [i / 14 for i in range(15)]]
    out.append(line[-1]); fine = [out[0]]
    for a, b in zip(out, out[1:]): n = max(1, round(math.hypot(b[0] - a[0], b[1] - a[1]) / .06)); fine += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return fine
PATH_B = _rounded([(-9.5, 8.55), (-12.6, 8.6), (-13.4, 11.6), (-15.5, 12), (-18.29, 12)], (1.35, 1.05, .8))
def hb(x, z):
    """The lane through the wood. Its banks come up over four metres from the open lawn of the bridge, no longer over two."""
    d = near(LANE_B, x, z) + n2(x, z, .6, 3) * .5; h = land(x, z) - .01
    bank = smooth(1.35, 3.6, d) * (1.25 + .9 * n2(x, z, .3, 7)) * smooth(-20.6, -16.0, x) * smooth(0, 2, min(z + 6, 22 - z)) * smooth(-9.2, -11.5, x)
    if z < 7: bank *= .7
    bank *= smooth(.8, 2.0, math.hypot(x + 15.35, z - 8.35))         # the drinks machine stands on the level, not in the slope
    h = h * smooth(.8, 2.4, d) + bank + n2(x, z, 1.7, 1) * .035 * smooth(.6, 1.2, d)
    return h - (.05 if x < -9.5 and near(PATH_B, x, z) < .8 else 0) - .06 * smooth(.02, .3, road_in(x, z)) - .3 * smooth(-8.7, -8.1, x - 2.3 * smooth(2.35, 2.9, z) * smooth(13.9, 13.4, z))      # comes up to the asphalt and the kerb all round; its rim goes under road and paving
def on_way(x, z):
    """How far off the stairs' own strip, 0 on it."""
    return min(math.hypot(max(abs(x - F1X) - .8, 0), max(z - 1.2, -8.2 - z, 0)), math.hypot(max(-9.0 - x, x + 4.9, 0), max(z + 8.1, -9.95 - z, 0)), math.hypot(max(abs(x - F2X) - .85, 0), max(z + 9.9, 0)))
def slope(x, z):
    """The hillside with the stairs cut into it, as far as the lane's own rules go."""
    w = on_way(x, z); g = land(x, z)
    if w < 2.4: cut = .16 - .075 * smooth(-8.0, -8.3, z) * smooth(-10.15, -9.85, z); g = (stair_y(x, z) - cut) + (g - stair_y(x, z) + cut + .1) * smooth(.05, 1.9, w)      # the flags of the landing are thinner than the steps
    if x > -4.75 and z > -6.6: g = min(g, yard(x))      # flat behind the shop, rising again in the east
    if x > -4.4 and z > -5.4 and x < 5.7: g = min(g, -.3 * smooth(-4.4, -4.0, x) * smooth(-5.4, -4.8, z))      # it runs on under the floor of the shop
    if z > 1.6 and x > -9: g -= .3 * smooth(2.0, 2.7, z)      # and under the road
    return g
def rim(x):
    """Where the hill's sheet goes under that of the stairs, street z: a wandering line, straight only at the threshold of the path."""
    w = smooth(1.2, 2.0, abs(x - F2X)); return JOIN_H + .02 - (.42 + .3 * n2(x, 3, .75, 81) + .16 * n2(x, 3, 2.1, 82)) * w
def meadow_sheet(x, z):
    """The hill's own sheet: the same land, let under the other one along rim()."""
    return meadow(x, z) - (.09 * smooth(rim(x) - .1, rim(x) + .1, z) if z > JOIN_H - 1.4 else 0)
def meadow(x, z):
    """The top of the hill with the notch of the stairs. Behind the ridge it runs down out of sight."""
    a, b = to_hill(x, z); h = HILL[2] + hill_h(a, min(b, 22), True) - max(0, b - 22) * 2.3
    return lerp(h, far_sheet(x, z) - DIP, smooth(14.2, 16.0, x)) if x > 14.2 else h
def stairs(x, z):
    """Hillside and hill are one land from 2.5 m before the join; on the steep sea side they need longer to meet."""
    t = smooth(-15.5 + 3.5 * smooth(-11, -13, x), JOIN_H + .1, z); h = slope(x, z) if t < 1 else 0
    if x > 14.2: h = lerp(h, far_sheet(x, z) - DIP, smooth(14.2, 16.0, x))
    return lerp(h, meadow(x, z), t) if t > 0 else h
def steps_sheet(x, z):
    h = stairs(x, z)
    if x < -17.8 and z > -17: h = lerp(h, wood(x, z) - .03, smooth(-17.8, JOIN_B, x) * smooth(-17.0, -14.2, z))
    if z > -5.2 and x > 5: h = lerp(h, min(far_sheet(x, z) - DIP, lane(x, z) - .06 if x > 10.4 else 9), smooth(-5.2, -4.5, z))
    return h - .03 * smooth(JOIN_H + .25, JOIN_H, z)

def coast(x, z):
    """How far a spot lies inland, in metres; below 0 it is in the sea. The point west of the river's mouth is rounded and ragged."""
    rag = 1.1 * n2(x, z, .16, 50) + .5 * n2(x, z, .55, 51); a = z - (-9.2 - 2.4 * smooth(-34, -43, x)) + rag; b = x - (-55 - 30 * smooth(4, 11, z)) + rag; k = 3.
    t = max(0, k - abs(a - b)) / k; return min(a, b) - t * t * k * .25
def shore(x, z):
    """The bridge's ground, bed() of game_bridge.py, let down to the sea. The river's own bed stays as it is as far as the water is drawn."""
    bx, by = to_bridge(x, z); h = bed(bx, min(by, 16.)); c = by - (.03 * max(0, bx - 10) ** 2 - .045 * max(0, -bx - 8.5) ** 2)
    if by > 7.2 and abs(bx) < 2.6: k = 1 - smooth(1.0, 2.5, abs(bx)); h = lerp(h, max(h, min(2.25, (by - 7.6) * .34 - .07)), k)        # earth under the steps behind the torii
    d = coast(x, z)
    if d < 9:
        if bx > 17.5: h += (bx - 17.5) * .55 * smooth(1.7, 3.4, abs(c))       # bed() falls away here; the shore has its own fall
        t = max(0, d / 9); s = lerp(-.62, max(h, -.3), .45 * t + .55 * t * t * (3 - 2 * t)) if d > 0 else max(-2.2, -.62 + d * .5); q = smooth(1.7, 3.4, abs(c)); h = lerp(min(h, s) if bx > 21 else h, s, q)
    return h
def wood(x, z):
    """All ground round the bridge. In the east it is the ground of the lane or of the hillside, elsewhere its rim goes under the wide sheet, or into the sea."""
    h = shore(x, z)
    if x < -43.4:
        k = smooth(1.5, 6.0, z); f = far_sheet(x, z)
        if x < -45.3: h = lerp(max(h, f + .07) if f > -1 else h, h, k)
        h = lerp(h, f - DIP, k * smooth(-43.4, -45.9, x))
    if z > 30.2: h = lerp(h, far_sheet(x, z) - DIP, smooth(30.2, 32.8, z))
    if x > -21.4:
        a, b = smooth(-7.2, -5.6, z), smooth(20.6, 21.9, z); g = hb(x, z) if a > 0 and b < 1 else 0
        if a < 1: g = lerp(slope(x, z), g, a)
        if b > 0: g = lerp(g, far_sheet(x, z) - DIP, b)
        h = lerp(h, g, smooth(-21.4, -19.1, x))
    return h
def wood_lane(x, z):
    """The lane's sheet: for a metre it goes on just under the bridge's."""
    return (lerp(hb(x, z), wood(x, z), smooth(-16.5, JOIN_B, x)) - UNDER * smooth(JOIN_B + .3, JOIN_B, x)) if x < -16.5 else hb(x, z)
def lowest(f, x, z, r=.4): return min(f(x + a, z + b) for a, b in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r))) - .04      # where a trunk goes in on a slope

def quilt(name, xs, ys, h, mat, keep=None):
    """A height field in Blender coordinates on uneven lines: fine where one walks or where two sheets meet, coarse elsewhere, and never a seam within it. keep(x, y) of the middle of a face."""
    V = [(x, y, h(x, y)) for y in ys for x in xs]; n = len(xs); F = []
    for j in range(len(ys) - 1):
        for i in range(n - 1):
            q = j * n + i
            if keep is None or keep((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2, [V[k][2] for k in (q, q + 1, q + n, q + n + 1)]): F.append((q, q + 1, q + n + 1, q + n))
    used = sorted({k for f in F for k in f}); at_ = {k: i for i, k in enumerate(used)}; me = bpy.data.meshes.new(name); me.from_pydata([V[k] for k in used], [], [tuple(at_[k] for k in f) for f in F])
    me.polygons.foreach_set("use_smooth", [True] * len(F)); me.update(); return put(bpy.data.objects.new(name, me), mat)
def lines(*runs):
    """lines((from, to, step), ...) -> the coordinates, each run ending exactly where the next begins."""
    out = [runs[0][0]]
    for a, b, s in runs: n = max(1, round(abs(b - a) / s)); out += [a + (b - a) * (i + 1) / n for i in range(n)]
    return out

# ================================================= paint
LANE = dict(tones=("27554f", "3d7756", "86a557"), path="7d6a50", earth="56483c", moss="6d9148", dry="8f9054", cliff="77766f")
FIELDS = dict(tones=("2f5a50", "4a7446", "8fa352"), path="8c7658", earth="5e4f3d", moss="6f9148", dry="a08f55", cliff="77706a")
def paint(at_stop=False):
    """One paint for both sheets. Its pattern follows the street's coordinates, so it runs on over the join; `wother` goes from the lane's colours to the fields'."""
    return green.painted_ground("landground", place=(STOP[0], -STOP[1], 180) if at_stop else None, other=FIELDS, **LANE)
def patchy(x, z, s=0): return dict(wdry=n2(x, z, .33, 21 + s) * 1.4 - .12, wmoss=n2(x, z, .42, 33 + s) * 1.4 - .02)
def weights(x, z):
    """What grows and lies on the ground between lane and stop: street (x, z) -> the numbers green.terrain() wants."""
    a, b = _lane_w(x, z), _stop_w(*to_stop(x, z)); t = smooth(17.2, 20.4, x) if z < 11 else smooth(17.6, 21.5, x)
    w = {k: a.get(k, 0.) * (1 - t) + b.get(k, 0.) * t for k in ("wpath", "wearth", "wmoss", "wdry", "wcliff")}; w["wother"] = t; w["wdim"] = dim(x, z); return w
def _lane_w(x, z):
    d = near(LANE_S, x, z); w = patchy(x, z, 5); bed_ = 1. if terrace(x, z) and .12 < (mound(x, z) / LEV) % 1 < .62 else 0
    if x < 13.4 and z > 12.8: w = dict(wdry=0, wmoss=.45 + n2(x, z, .8, 33) * .9)      # the open end of the bank: moss and shade, no straw running down it
    return dict(w, wcliff=1.25 - d / 1.0, wearth=max(bed_ * 1.1, .8 - abs(d - 1.35) / .6 if z < 10.2 else 0))
def _stop_w(x, y):
    n = lambda f, s: noise.noise(Vector((x * f, y * f, s)))
    way = 1.3 - abs(y + 1.4) / 1.05 if x > 6.8 else 0; bed_ = 1.35 if .9 < y < 3.6 else 0
    return dict(wcliff=max(way, bed_), wdry=n(.3, 21) * 1.4 - .05, wmoss=max(n(.38, 33) * 1.4 - .05, .75 - abs(y + 3.7) / .8 if abs(x) < 8 else 0), wearth=max(0, .8 - abs(math.hypot(x - 4.6, y + 5.2) - .2) / 1.1, n(.24, 40) * 1.2 - .25))
def dim(x, z):
    """The fields lie open under the moon, the lane between walls and trees. Their shade reaches a little way out over the fields; that is painted, for each place is lit by itself."""
    way = 1 - smooth(.9, 1.6, abs(z - 9)); return (DIM + .15 * way) * (1 - smooth(18.2, 21.6 + .9 * n2(x, z, .5, 17), x)) * smooth(17.9, 18.0, x) if z < 11.2 else 0
DIM = .3
WOOD = dict(tones=("27554f", "3d7756", "86a557"), path="6f6350", earth="574a3e", moss="6d9148", dry="8f9054", cliff="46514b")
TOP = dict(tones=("35584c", "5a7d40", "a0a34e"), path="a08a68", earth="6e5842", moss="7d9a44", dry="ab9656")
def place_paint(name, own, at_, z=0):
    """The paint of a place that goes over into the lane's by `wother`; its pattern lies in street coordinates, height included."""
    m = green.painted_ground(name, place=at_, other=LANE, **own)
    for n in m.node_tree.nodes:
        if n.type == "MAPPING": n.inputs["Location"].default_value[2] = z * .4
    return m
def wood_paint(): return place_paint("bridgeground", WOOD, (BRIDGE[0], -BRIDGE[1], 90))
def top_paint(): return place_paint("hillground", TOP, (HILL[0], -HILL[1], 0), HILL[2])
KEYS = ("wpath", "wearth", "wmoss", "wdry", "wcliff")
def both(a, b, t, **more): return dict({k: a.get(k, 0.) * (1 - t) + b.get(k, 0.) * t for k in KEYS}, wother=t, **more)
def lane_b_w(x, z):
    # towards the bridge the bare earth beside the flags gives way to moss and grass: the lawn begins there, and dark earth against it showed as a cut
    d = near(LANE_B, x, z); w = patchy(x, z); p = 1.25 - d / 1.05; out = smooth(-11.2, -10.0, x)
    return dict(w, wpath=p * (1 - out), wcliff=p * out, wearth=max(0, .75 - abs(d - 1.5) / .9) * (1 - .9 * smooth(-13.5, -16.5, x)) if z > 4 else 0, wmoss=max(w["wmoss"], .85 - abs(d - 2.3) / .9))
def stairs_w(x, z):
    w = patchy(x, z, 9); d = on_way(x, z); t = 1 - .75 * smooth(-15.5, -17.5, z)       # near the top the trodden earth beside the steps gives way to grass
    return dict(w, wpath=1. - d / .5, wearth=(.9 - abs(d - .8) / .7) * t, wmoss=max(w["wmoss"], .8 - abs(d - 1.7) / .9))
def wood_w(x, z, own):
    """own = what the bridge itself says lies here. Sand and stones by the sea; near the lane its ground, and the shade of its trees reaching out over the lawn."""
    d = coast(x, z)
    if d < 9 and x < -21: own = dict(own, wpath=max(own["wpath"], 1.35 - abs(d - .4) / 1.5), wearth=max(own["wearth"], .95 - abs(d - 3.6) / 2.2 + .5 * n2(x, z, .7, 61)), wmoss=max(own["wmoss"], .7 - abs(d - 6.5) / 2.5))
    t = smooth(-21.8 + .8 * n2(x, z, .6, 17), -19.0, x); s = lane_b_w(x, z) if z > -6 else stairs_w(x, z); return both(own, s, t, wdim=WOOD_DIM * smooth(-22.6 + 1.2 * n2(x, z, .5, 18), -18.8, x))
def top_w(x, z, own): return both(own, stairs_w(x, z), smooth(-21.6 + .9 * n2(x, z, .5, 19), -18.2, z), wdim=TOP_DIM * smooth(-20.4 + .9 * n2(x, z, .5, 20), -18.2, z))
WOOD_DIM = .1; TOP_DIM = .1
MOON_WOOD, MOON_STAIRS = 108, 32       # watts of the lamps over the end of the lane to the bridge and over the last steps to the hill
def leaf_shade(spots, travel, up, seed):
    """Leaves nobody sees, high up on the way of the light: they thin it out over a join as the crowns of a wood do, on stones and grass alike. They are in no bake group, so they are never exported.
    spots(R) -> Blender (x, y) on the ground or None; travel = the way the light goes."""
    with quiet(seed):
        V, F = [], []; t = up / -travel[2]
        for _ in range(4200):
            p = spots()
            if not p: continue
            r = R(.12, .34); a0 = R(0, 6.28); k = len(V); V += [(p[0] - travel[0] * t + math.cos(a0 + i * 1.047) * r * (1 if i % 2 else .6), p[1] - travel[1] * t + math.sin(a0 + i * 1.047) * r * (1 if i % 2 else .6), up + R(-.4, .4)) for i in range(6)]; F.append(tuple(range(k, k + 6)))
        me = bpy.data.meshes.new("leafshade"); me.from_pydata(V, [], F); ob = bpy.data.objects.new("leafshade", me); bpy.context.scene.collection.objects.link(ob); return ob
MOON_AT_JOIN = 85     # watts of the lamp in game_lanes.py that does the same from the other side

# ================================================= tunnel
def sweep(name, pts, w, h, mat):
    """A bar of w by h along points: a rail in a bend."""
    P = [Vector(p) for p in pts]; V, F = [], []
    for i, p in enumerate(P):
        d = (P[min(len(P) - 1, i + 1)] - P[max(0, i - 1)]).normalized(); s = Vector((d.y, -d.x, 0)) * w / 2; u = Vector((0, 0, h / 2)); V += [p - s - u, p + s - u, p + s + u, p - s + u]
    for i in range(len(P) - 1): q = i * 4; F += [(q + a, q + b, q + 4 + b, q + 4 + a) for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]
    F += [(3, 2, 1, 0), tuple(len(V) - 4 + k for k in range(4))]
    return solid(name, V, F, mat)
def solid(name, V, F, mat, smooth_=False, towards=None):
    """Mesh with its faces turned outwards, or towards a point for a shell one stands in."""
    def f(bm):
        v = [bm.verts.new(p) for p in V]
        for q in F: bm.faces.new([v[i] for i in q]).smooth = smooth_
        if towards is None: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        else:
            bm.normal_update()
            for fc in bm.faces:
                c = fc.calc_center_median()
                if fc.normal.dot(towards(c) - c) < 0: fc.normal_flip()
    return Y.put(_bm(name, f), mat)
def bore(x, y, way, floor, M, bend=1, radius=5., deep=12., straight=0., lined=2.1, detail=True):
    """The inside of a tunnel whose mouth stands at Blender (x, y) and looks along `way` (+1 = east). It turns off, so its end is never seen: bend +1 to the
    right hand of whoever goes in. floor = height of the ballast. M: stone, dark, ink, gravel, tie, rust. Returns line(s) -> (x, y, heading)."""
    def line(s, off=0.):
        a = 0 if s <= straight else min(math.pi / 2, (s - straight) / radius); run = radius * math.pi / 2; on = max(0, s - straight - run)
        f = min(s, straight) + radius * math.sin(a) ; r = radius * (1 - math.cos(a)) + on; f += off * math.sin(a) * -1; r += off * math.cos(a)
        return x - way * f, y + way * r * bend, a
    n = 12; wide = BORE + .13; S = [0, .5, 1, 1.5, 2.1] + [2.1 + (deep - 2.1) * i / 14 for i in range(1, 15)]
    prof = [(-wide, floor - .25), (-wide, SPRING)] + [(-wide * math.cos(math.pi * i / n), SPRING + wide * math.sin(math.pi * i / n)) for i in range(1, n)] + [(wide, SPRING), (wide, floor - .25)]
    def shell(name, ss, mat, cap=False):
        V, F = [], []; m = len(prof)
        for s in ss:
            for o, h in prof: k = 1 + .025 * noise.noise(Vector((s * 1.7, o * 1.4, h * 1.4))); px, py, _ = line(s, o * k); V.append((px, py, h))
        for i in range(len(ss) - 1): F += [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for j in range(m - 1)]
        if cap: F.append(tuple(len(V) - m + j for j in range(m)))
        def axis(c):
            s = min((q * .25 for q in range(int(deep * 4) + 1)), key=lambda s: (line(s)[0] - c.x) ** 2 + (line(s)[1] - c.y) ** 2); return Vector((*line(s)[:2], .9)) if (c - Vector((*line(deep)[:2], c.z))).length > .3 or not cap else Vector((*line(deep - 1)[:2], c.z))
        return solid(name, V, F, mat, True, axis)
    cut = 9; shell("bore", S[:cut], M["dark"]); shell("bore", S[cut - 1:], M["ink"], True)
    V, F = [], []        # ballast
    for i in range(33):
        s = -.4 + (deep + .38) * i / 32
        for o in (-wide, -.55, .55, wide): px, py, _ = line(s, o); V.append((px, py, floor + .02 * noise.noise(Vector((px * 2, py * 2, 1))) - (.07 if i == 0 else 0)))
    for i in range(32): F += [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for j in range(3)]
    solid("tunfloor", V, F, M["gravel"], True, lambda c: c + Vector((0, 0, 1)))
    for o in (-.72, .72):
        P = [line(-.2 + .5 * i, o)[:2] for i in range(int(deep * 2))]; sweep("tunrail", [(a, b, floor + .105) for a, b in P], .06, .09, M["rust"]); sweep("tunhead", [(a, b, floor + .1375) for a, b in P], .075, .025, M["iron"])
    s = .12
    while s < (6.5 if detail else 3):
        px, py, a = line(s); box("tuntie", (.22, 2.0, .11), M["tie"], (px, py, floor + .025), (0, 0, -bend * math.degrees(a) + R(-3, 3)), bevel=.02 if detail else 0, wobble=.008); s += .56
    if detail:           # the first two metres are lined with cut stone, course by course
        s = .24; row = 0
        while s < lined:
            for i in range(13):
                t = math.pi * (i + .5) / 13; px, py, a = line(s + R(-.02, .02), -(BORE + .08) * math.cos(t)); m = M["stone" if R(0, 1) < .45 else "dark"]
                with at(px, py, SPRING + (BORE + .08) * math.sin(t), rz=-bend * math.degrees(a)): box("lining", (.4, .37, .17), m, rot=((90 - math.degrees(t)) * way * bend, 0, 0), bevel=.03, wobble=.012)
            for e in (-1, 1):
                h = SPRING - .17
                while h > floor - .1: px, py, a = line(s, e * (BORE + .08)); box("lining", (.4, .17, .32), M["stone" if R(0, 1) < .45 else "dark"], (px, py, h), (0, 0, -bend * math.degrees(a)), bevel=.03, wobble=.012); h -= .335
            s += .42; row += 1
    return line
def head_plate(x, y, way, half0, half1, lo, hi, mat):
    """Solid wall behind the stones of the mouth, with the arch cut out, so no light comes through between them. It reaches half0 to the south (-y) and half1 north."""
    r = BORE + .1; n = 12; arch = [(-r, lo), (-r, SPRING)] + [(-r * math.cos(math.pi * i / n), SPRING + r * math.sin(math.pi * i / n)) for i in range(1, n)] + [(r, SPRING), (r, lo)]; V, F = [], []
    rim = [(-half0, lo), (-half0, SPRING)] + [(-half0 + (half0 + half1) * i / n, hi) for i in range(1, n)] + [(half1, SPRING), (half1, lo)]
    for (a, b), (c, d) in zip(arch, rim): V += [(x, y + a, b), (x, y + c, d)]
    F = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(len(arch) - 1)]
    V += [(x, y - half0, hi), (x, y + half1, hi)]; F += [(3, 5, len(V) - 2), (len(arch) * 2 - 5, len(arch) * 2 - 3, len(V) - 1)]
    return solid("headplate", V, F, mat, False, lambda c: c + Vector((way, 0, 0)))
def covered(line, deep, ground, over=.08):
    """How far in the tunnel lies wholly under the earth. ground(x, y) in the same Blender coordinates."""
    s = .8          # the first of it stands in the stones of the mouth
    while s < deep:
        for k in range(-8, 9):
            o = k / 8 * (BORE + .16); px, py, _ = line(s, o)
            if ground(px, py) < SPRING + math.sqrt(max(0, (BORE + .16) ** 2 - o * o)) + over: return s
        s += .2
    return deep
def clear_of_track(x, z, r=0): assert abs(z - TRACK) - r >= CLEAR or 11 < x < MOUTH, f"a tree at street {x:.1f} {z:.1f} stands {abs(z - TRACK):.1f} m from the railway line, {CLEAR} is the least"
