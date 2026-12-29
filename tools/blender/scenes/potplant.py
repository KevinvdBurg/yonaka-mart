"""Pot plants of the rooms, in the leaf paint of the trees outside (green.py), and two helpers to change one thing in a scene without moving the rest."""
from build import *
import green, tight
R = random.uniform; V = Vector
def init():
    """After reset(), before the first potted()."""
    st = random.getstate(); green.OWN[0] = .1; green.init((0, -.4, 1)); random.setstate(st)

@contextmanager
def instead():
    """`with instead(): old` builds the old thing only to use up its random numbers and throws it away, so nothing else in the shop moves."""
    old = set(bpy.data.objects); yield
    for o in set(bpy.data.objects) - old: bpy.data.objects.remove(o)
@contextmanager
def own_dice(seed): keep = random.getstate(); random.seed(seed); yield; random.setstate(keep)

def potted(c, r):
    """Bent stems with real leaves, folded on the rib and hanging at the tip, in the three tones of the trees outside."""
    c = V(c); T_ = green.Crown("bush", R(-.3, .5)); a0 = R(0, 6.28); n = 7 if r > .1 else 5; H = r * (3.1 if r > .1 else 3.6)
    for k in range(n):
        a = a0 + k * 2.4 + R(-.3, .3); t = (k + .6) / n; h = H * (.55 + .5 * t) * R(.92, 1.08); o = r * (1.5 - 1.15 * t); out = V((math.cos(a), math.sin(a), 0))
        def at_(u): return c + out * (r * .18 + o * u ** 1.6) + V((0, 0, h * u * (1 - .1 * u)))
        green.tube("stem", [at_(u) for u in (0, .35, .7, 1)], r * .045, green.G["bark"], radii=[1.3, 1.1, .8, .4], res=4, resample=2)
        m = 7 if r > .1 else 6
        for j in range(m):
            u = .34 + .66 * j / (m - 1); p = at_(u); b = a + j * 2.4 + R(-.3, .3); up = .9 if j == m - 1 else R(.1, .45); g = V((math.cos(b), math.sin(b), up)).normalized(); w = g.cross(V((0, 0, 1))).normalized(); nn = w.cross(g)
            L = r * (1.02 if r > .1 else 1.2) * R(.8, 1.15) * (1.08 - .3 * u); W = L * .29; q0 = p + g * L * .12; vs, ts = [], []
            for i, (s, wd) in enumerate(((0, .12), (.22, .8), (.5, 1), (.78, .62), (1, .03))):
                mid = q0 + g * L * s - V((0, 0, L * .34 * s * s)); vs += [mid - w * W * wd + nn * W * wd * .34, mid, mid + w * W * wd + nn * W * wd * .34]; tt = .4 + .34 * u + .14 * s + R(-.03, .03); ts += [tt + .06, tt - .07, tt + .06]
            fs = [(i * 3 + d, i * 3 + d + 1, i * 3 + d + 4, i * 3 + d + 3) for i in range(4) for d in (0, 1)]; N = len(vs); vs2 = [v - nn * .0012 for v in vs]
            T_._add(vs + vs2, fs + [tuple(x + N for x in f[::-1]) for f in fs], ts + [x - .1 for x in ts], c + V((0, 0, H * .3)), True)
    tight.dens(T_.build("plant"), 1.4)
