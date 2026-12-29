"""Small pictures painted with a brush: covers, drawings, prints. A canvas is a numpy picture; coordinates run 0..1 to the right and 0..h upwards.
pic.save(name) gives the file for painted(..., image=file) on the front of a box()."""
import os, math, random, zlib
import numpy as np, bpy
from yonaka import ROOT, PAL

def rgb(c): h = PAL.get(c, c).lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
def bend(pts, n=14):
    """Smooth line through the points."""
    if len(pts) < 3: return [tuple(p) for p in pts]
    P = [pts[0], *pts, pts[-1]]; out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for i in range(n): t = i / n; out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [tuple(pts[-1])]

class Pic:
    def __init__(s, h=1.26, base="paper", px=440, seed=1):
        s.w, s.h, s.r = px, int(px * h), random.Random(seed); s.ph = h
        s.Y, s.X = np.mgrid[0:s.h, 0:s.w].astype(np.float32); s.X = (s.X + .5) / px; s.Y = (s.Y + .5) / px
        s.a = np.empty((s.h, s.w, 3), np.float32); s.a[:] = rgb(base); s.n1, s.n2, s.n3 = s.noise(5), s.noise(16), s.noise(60)
        s.a *= 1 + (s.n1[..., None] - .5) * .1
    def noise(s, f):
        g = np.random.default_rng(s.r.randrange(1 << 30)).random((int(f * s.ph) + 3, int(f) + 3), np.float32); x, y = s.X * f, s.Y * f; i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
        return (g[j, i] * (1 - u) + g[j, i + 1] * u) * (1 - v) + (g[j + 1, i] * (1 - u) + g[j + 1, i + 1] * u) * v
    def lay(s, d, c, soft=.004, k=1., tone=.16):
        """Paint where d < 0 (d = distance to the edge), edge a little uneven, colour a little uneven."""
        m = np.clip((-d + (s.n2 - .5) * .012 + (s.n3 - .5) * .006) / soft + .5, 0, 1) * k; col = rgb(c) * (1 + (s.n1[..., None] - .5) * tone * 2 + (s.n2[..., None] - .5) * tone); s.a = s.a * (1 - m[..., None]) + np.clip(col, 0, 1) * m[..., None]; return s
    def stroke(s, pts, w, c, dry=0., k=1., ends=(.35, .15), smooth=True):
        """One pull of the brush: w = width in the middle; it presses in, thins out, and dries towards the end."""
        p = np.array(bend(pts) if smooth else pts, np.float32); m = len(p); best = np.full(s.X.shape, 9., np.float32); at = np.zeros_like(best)
        for i in range(m - 1):
            a, b = p[i], p[i + 1]; q = b - a; L = max(1e-9, float(q @ q)); t = np.clip(((s.X - a[0]) * q[0] + (s.Y - a[1]) * q[1]) / L, 0, 1); u = (i + t) / (m - 1)
            ww = w / 2 * np.minimum(1, np.minimum(ends[0] + u * 6, ends[1] + (1 - u) * 5)); d = np.hypot(s.X - a[0] - t * q[0], s.Y - a[1] - t * q[1]) - ww; n = d < best; best[n] = d[n]; at[n] = u[n] if hasattr(u, "shape") else u
        mk = k if not dry else k * np.clip(1 - np.clip((at - 1 + dry * 1.6) / dry, 0, 1) * np.clip((s.n3 * .6 + s.n2 * .4 - .42) * 7, 0, 1), 0, 1); return s.lay(best, c, k=mk)
    def shape(s, pts, c, smooth=False, k=1., soft=.004):
        """Filled outline."""
        p = np.array(bend([*pts, pts[0]]) if smooth else pts, np.float32); d = np.full(s.X.shape, 9., np.float32); ins = np.zeros(s.X.shape, bool)
        for a, b in zip(p, np.roll(p, -1, 0)):
            q = b - a; L = max(1e-9, float(q @ q)); t = np.clip(((s.X - a[0]) * q[0] + (s.Y - a[1]) * q[1]) / L, 0, 1); d = np.minimum(d, np.hypot(s.X - a[0] - t * q[0], s.Y - a[1] - t * q[1]))
            if abs(q[1]) > 1e-9: ins ^= ((a[1] > s.Y) != (b[1] > s.Y)) & (s.X < q[0] * (s.Y - a[1]) / q[1] + a[0])
        return s.lay(np.where(ins, -d, d), c, soft, k)
    def dot(s, x, y, r, c, ry=None, k=1., soft=.004): return s.lay((np.hypot((s.X - x) / r, (s.Y - y) / (ry or r)) - 1) * min(r, ry or r), c, soft, k)
    def band(s, y0, y1, c, k=1.): return s.lay(np.maximum(y0 - s.Y, s.Y - y1), c, k=k)
    def fade(s, y0, y1, c): m = np.clip((s.Y - y0) / (y1 - y0) + (s.n2 - .5) * .25, 0, 1)[..., None]; s.a = s.a * (1 - m) + rgb(c) * m; return s
    def save(s, name):
        d = os.path.join(ROOT, ".cache", "paint"); os.makedirs(d, exist_ok=True); f = os.path.join(d, name + ".png"); im = bpy.data.images.new("paint_" + name, s.w, s.h, alpha=False); b = np.ones((s.h, s.w, 4), np.float32); b[..., :3] = np.clip(s.a, 0, 1); im.pixels.foreach_set(b.ravel()); im.filepath_raw = f; im.file_format = "PNG"; im.save(); bpy.data.images.remove(im); return f

# ---------------------------------------------------------------- the magazines of the rack beside the door (h = 1.26)
def cat(): return Pic(base="e8836b", seed=2).dot(.5, .62, .33, "f2c14e").shape([(.16, .1), (.17, .34), (.3, .5), (.33, .72), (.36, .88), (.44, .79), (.56, .79), (.64, .88), (.67, .72), (.69, .5), (.8, .34), (.82, .1)], "2f3550").shape([(.4, .1), (.42, .34), (.5, .4), (.58, .34), (.6, .1)], "f3e3c3", True).stroke([(.4, .66), (.44, .63), (.48, .66)], .022, "f3e3c3").stroke([(.54, .66), (.58, .63), (.62, .66)], .022, "f3e3c3").stroke([(.78, .14), (.93, .24), (.88, .42)], .07, "2f3550")
def moon():
    p = Pic(base="2f4673", seed=3).fade(.5, 0, "4d8488").dot(.56, .62, .25, "f6ecd2").dot(.52, .66, .06, "e6d3ab").dot(.64, .55, .04, "e6d3ab")
    for x, y in ((.14, .9), (.3, .78), (.88, .84), (.12, .55)): p.dot(x, y, .015, "f2c14e")
    return p.shape([(0, 0), (0, .2), (.2, .3), (.42, .19), (.6, .26), (.85, .14), (1, .2), (1, 0)], "1d2b4a", True).stroke([(.1, .38), (.5, .42), (.95, .36)], .035, "7cc3bd", .5)
def train():
    p = Pic(base="7cc3bd", seed=4).shape([(0, .3), (.25, .74), (.42, .5), (.68, .86), (1, .42), (1, .2), (0, .2)], "4d8488").shape([(.6, .75), (.68, .86), (.77, .73), (.68, .76)], "f6ecd2").band(0, .3, "6d8a4a")
    p.shape([(.08, .2), (.08, .5), (.13, .55), (.82, .55), (.92, .42), (.92, .2)], "d2452f").shape([(.08, .33), (.08, .4), (.92, .4), (.92, .33)], "f3e3c3")
    for x in (.16, .32, .48, .64): p.shape([(x, .42), (x, .5), (x + .11, .5), (x + .11, .42)], "ffc873")
    for x in (.22, .4, .6, .78): p.dot(x, .19, .045, "2f3550")
    return p.stroke([(0, .13), (.5, .14), (1, .12)], .03, "54382f")
def noodles():
    p = Pic(base="f2c14e", seed=5).dot(.5, .5, .36, "f7dc92"); 
    for x, l in ((.36, .9), (.46, .98), (.56, .92), (.65, .86)): p.stroke([(x, .48), (x + .04, .66), (x - .02, .78), (x + .02, l)], .035, "fff3cf")
    p.stroke([(.2, .92), (.86, .82)], .03, "8a5a3c").stroke([(.2, .99), (.88, .86)], .03, "8a5a3c")
    return p.shape([(.13, .46), (.87, .46), (.8, .24), (.64, .12), (.36, .12), (.2, .24)], "b8392e").shape([(.13, .42), (.12, .49), (.88, .49), (.87, .42)], "f6ecd2").stroke([(.24, .32), (.5, .27), (.76, .32)], .03, "f2c14e").dot(.36, .53, .07, "f6ecd2", .035).dot(.6, .53, .08, "6d8a4a", .03)
def rain():
    p = Pic(base="57748a", seed=6)
    for i in range(13): x = (i * .37) % 1; y = .2 + (i * .29) % .95; p.stroke([(x + .03, y + .15), (x, y)], .014, "a9cfd0", smooth=False)
    p.shape([(.1, .52), (.2, .74), (.48, .88), (.78, .76), (.92, .52), (.78, .57), (.65, .51), (.5, .57), (.36, .51), (.23, .57)], "e8836b").stroke([(.5, .88), (.38, .74), (.36, .53)], .016, "b8392e").stroke([(.5, .88), (.62, .74), (.65, .53)], .016, "b8392e")
    return p.stroke([(.5, .93), (.5, .55), (.5, .24), (.56, .17), (.62, .24)], .03, "3a2a2a").stroke([(.05, .1), (.5, .08), (.95, .11)], .05, "a9cfd0", .4)
def town():
    p = Pic(base="1d2b4a", seed=7).fade(.3, .9, "2f4673")
    for x, w, h, c in ((.02, .3, .5, "3f6d78"), (.36, .28, .7, "8a5a3c"), (.68, .3, .46, "5a7a5e")):
        p.shape([(x, 0), (x, h), (x + w, h), (x + w, 0)], c).shape([(x - .05, h - .01), (x + .05, h + .13), (x + w - .05, h + .13), (x + w + .05, h - .01)], "24304c")
        for y in (.12, .34) if h < .6 else (.12, .32, .53): p.shape([(x + .07, y), (x + .07, y + .12), (x + w - .07, y + .12), (x + w - .07, y)], "ffc873").stroke([(x + w / 2, y), (x + w / 2, y + .12)], .014, c, smooth=False)
    return p.dot(.82, .85, .07, "f6ecd2")
def lantern():
    p = Pic(base="7a5070", seed=8).dot(.5, .52, .4, "9a6272").dot(.5, .52, .25, "ff9a4e", .31).dot(.48, .54, .15, "ffd68a", .22)
    for y in (.32, .45, .59, .72): r = .25 * math.sqrt(max(0, 1 - ((y - .52) / .31) ** 2)); p.stroke([(.5 - r, y), (.5, y - .02), (.5 + r, y)], .013, "c8553f")
    return p.shape([(.38, .8), (.38, .86), (.62, .86), (.62, .8)], "2f2636").shape([(.4, .18), (.4, .24), (.6, .24), (.6, .18)], "2f2636").stroke([(.5, .86), (.5, 1.0)], .016, "2f2636", smooth=False).stroke([(.5, .18), (.5, .05)], .035, "b8392e", smooth=False)
COVERS = (("雨", rain, "white"), ("旅", train, "ink"), ("味", noodles, "ink"), ("月", moon, "white"), ("町", town, "white"), ("猫", cat, "ink"), ("夜", lantern, "white"))

# ---------------------------------------------------------------- drawings by people of the house, on paper
def tower(i, h, base="f1e4c6"):
    """The clerks' house, one floor taller each time, with one brush: a body wash, a roof in one pull, a lit window, the ground."""
    p = Pic(h, base, seed=20 + i); n = i + 1; k = (1.3, 1.08, 1.0)[i]; y = .17
    p.stroke([(.06, .15), (.5, .13), (.95, .16)], .06, "6d8a4a", .5).dot(.8, h - .24, .09, "e8836b", k=.9)
    for f in range(n):
        w, h = (.27 - f * .045) * k, .2 * k; ox = .48 + (0, .015, -.012)[f]
        p.shape([(ox - w, y), (ox - w * .96, y + h), (ox + w * .97, y + h * 1.02), (ox + w, y - .004)], ("b0714a", "c98a5e", "a9805a")[(f + i) % 3], k=.88, soft=.008)
        p.stroke([(ox - w, y), (ox - w * .96, y + h)], .018, "3a2a30", smooth=False).stroke([(ox + w * .97, y + h), (ox + w, y)], .018, "3a2a30", smooth=False)
        for s in ((-.45, .45) if f == 0 else (0,)): p.shape([(ox + s * w - .05 * k, y + .055 * k), (ox + s * w - .048 * k, y + .145 * k), (ox + s * w + .052 * k, y + .15 * k), (ox + s * w + .05 * k, y + .05 * k)], "f2b544", soft=.008)
        y += h; r = w * 1.45
        p.shape([(ox - r * .9, y + .02 * k), (ox - r * .45, y + .1 * k), (ox + r * .45, y + .1 * k), (ox + r * .9, y + .02 * k)], "34506a", k=.9, soft=.008).stroke([(ox - r, y + .045 * k), (ox - r * .7, y + .012 * k), (ox, y + .02 * k), (ox + r * .7, y + .008 * k), (ox + r, y + .05 * k)], .05 * k, "2a3047", .25); y += .075 * k
    return p.stroke([(.47, y + .02), (.49, y + .08)], .022, "2a3047", smooth=False)
def wave():
    """The print in the passage: a red sun, one boat, one big wave."""
    p = Pic(1.42, "f0dfbb", seed=31).dot(.63, 1.02, .19, "cf4a34").stroke([(.05, .86), (.4, .89), (.95, .85)], .03, "c9b48c", .6)
    p.shape([(0, 0), (0, .5), (.18, .72), (.4, .76), (.55, .64), (.46, .6), (.4, .5), (.52, .38), (.8, .34), (1, .4), (1, 0)], "2f5a7c", True).shape([(0, 0), (0, .3), (.3, .46), (.42, .36), (.7, .22), (1, .28), (1, 0)], "24406a", True)
    p.stroke([(.03, .52), (.2, .73), (.41, .775), (.57, .65)], .055, "f7f1e4", .2).stroke([(.08, .4), (.24, .58), (.38, .62)], .026, "a9cfd0", .5).stroke([(.45, .33), (.7, .25), (.97, .31)], .03, "a9cfd0", .5)
    return p.shape([(.66, .43), (.7, .37), (.88, .37), (.94, .44)], "54382f").stroke([(.8, .43), (.8, .66)], .016, "3a2a30", smooth=False).shape([(.8, .64), (.71, .46), (.8, .46)], "f7f1e4")
def rainwalk():
    """A child's drawing: a big one and a small one under one red umbrella."""
    p = Pic(1.24, "f1e6cb", seed=41); ink = "2f2b3c"
    for x, y in ((.08, .9), (.2, 1.08), (.86, 1.02), (.94, .78), (.06, .6), (.9, .5)): p.stroke([(x + .02, y + .09), (x - .01, y)], .016, "7da3b8", smooth=False)
    p.shape([(.12, .78), (.24, .97), (.5, 1.05), (.76, .96), (.9, .77), (.7, .82), (.5, .77), (.3, .83)], "d2452f", k=.92).stroke([(.5, 1.12), (.51, .8), (.5, .46)], .022, ink)
    p.shape([(.29, .16), (.33, .46), (.47, .46), (.51, .16)], "3f6d8c", k=.92).dot(.4, .56, .095, "f0c9a0").stroke([(.31, .58), (.36, .655), (.45, .655), (.49, .58)], .045, ink).dot(.375, .56, .012, ink).dot(.43, .56, .012, ink).stroke([(.375, .52), (.4, .508), (.43, .52)], .012, ink).stroke([(.46, .42), (.51, .47)], .035, "3f6d8c", smooth=False)
    p.shape([(.6, .16), (.64, .34), (.75, .34), (.79, .16)], "f2b544", k=.95).dot(.695, .42, .075, "f0c9a0").stroke([(.63, .44), (.67, .495), (.73, .495), (.765, .43)], .04, ink).dot(.675, .42, .011, ink).dot(.72, .42, .011, ink).stroke([(.675, .39), (.7, .378), (.72, .39)], .011, ink).stroke([(.63, .29), (.56, .27), (.49, .3)], .028, "f0c9a0")
    for x in (.36, .44, .66, .73): p.stroke([(x, .17), (x, .09), (x + .03, .08)], .028, ink)
    return p.stroke([(.1, .07), (.5, .05), (.93, .08)], .03, "7da3b8", .5)

def coat(m, k=.085, wide=1.6, tall=4.2, seed=3.):
    """Broad crossing pulls of a wide brush over a painted() surface, so that a big empty wall has a hand in it. k = how much lighter and darker."""
    nt = m.node_tree; N, L = nt.nodes.new, nt.links.new; dif = next(n for n in nt.nodes if n.type == "BSDF_DIFFUSE"); src = dif.inputs[0].links[0].from_socket; geo = N("ShaderNodeNewGeometry"); fac = None
    for i, (turn, sc) in enumerate(((52, 1.), (-38, 1.35))):
        mp = N("ShaderNodeMapping"); mp.inputs["Location"].default_value = (seed + i * 5,) * 3; mp.inputs["Rotation"].default_value = (math.radians(turn), math.radians(turn), 0); mp.inputs["Scale"].default_value = (wide * sc, wide * sc, tall * sc); L(geo.outputs["Position"], mp.inputs["Vector"])
        n = N("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.6; n.inputs["Detail"].default_value = 3; n.inputs["Distortion"].default_value = .6; L(mp.outputs[0], n.inputs["Vector"])
        r = N("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; r.inputs[1].default_value = .42; r.inputs[2].default_value = .58; L(n.outputs["Fac"], r.inputs[0]); fac = r.outputs[0] if fac is None else fac
        if i: a = N("ShaderNodeMath"); a.operation = "ADD"; L(fac, a.inputs[0]); L(r.outputs[0], a.inputs[1]); fac = a.outputs[0]
    r = N("ShaderNodeMapRange"); r.inputs[2].default_value = 2; r.inputs[3].default_value = 1 - k; r.inputs[4].default_value = 1 + k; L(fac, r.inputs[0])
    c = N("ShaderNodeCombineXYZ"); L(r.outputs[0], c.inputs[0]); L(r.outputs[0], c.inputs[1]); b = N("ShaderNodeMapRange"); b.inputs[2].default_value = 2; b.inputs[3].default_value = 1 - k * .5; b.inputs[4].default_value = 1 + k * .5; L(fac, b.inputs[0]); L(b.outputs[0], c.inputs[2])
    v = N("ShaderNodeVectorMath"); v.operation = "MULTIPLY"; L(src, v.inputs[0]); L(c.outputs[0], v.inputs[1]); L(v.outputs[0], dif.inputs[0]); return m
