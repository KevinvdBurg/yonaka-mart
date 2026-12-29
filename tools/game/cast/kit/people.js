// The painted people: the same bodies and faces as before, laid in with a brush one can see, like the tanuki.
// Nothing here does anything until a drawing says painted({ ... }): then `shape`, `ink`, `fold` and `wash` of the kit are replaced for that one figure.
let PAINT = null
/** After a layer has been drawn, before it is trimmed (build.mjs). */
let FINISH = () => {}
/** o: melt {layer: [[x, y] nothing left, [x, y] whole]}: where a sleeve runs out into the body; a third [x0, y0, x1, y1]: only in this box, when hand or cuff come near. joints [[x, y, r]]: there body and arm have no line and one light.
 *  tone: how far the strokes differ in cloth. skin: the same on skin. dabs: size of the brush. wash: how much of the last smoothing stays.
 *  calm: how much quieter the middle of a garment is than its edge, 0 (the same) to 1 (flat). glow: how much the cloth beside a fold is lit. */
function painted(o = {}) {
  PAINT = { tone: .1, skin: .022, dabs: 1, wash: .3, calm: .5, glow: .16, melt: {}, joints: [], ...o }
  shape = paintedShape; ink = brokenInk; fold = paintedFold
  const smooth = wash; wash = (c, S, name) => smooth(c, S * PAINT.wash, name)
  FINISH = (name) => {
    const m = PAINT.melt[name]; if (!m) return
    const [[x0, y0], [x1, y1], only] = m, q = g.createLinearGradient(x0, y0, x1, y1)
    for (let i = 0; i <= 8; i++) { const t = i / 8, a = 1 - t * t * (3 - 2 * t); q.addColorStop(t, `rgba(0,0,0,${a})`) }
    g.save(); if (only) { g.beginPath(); g.rect(only[0], only[1], only[2] - only[0], only[3] - only[1]); g.clip() }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.beginPath(); g.arc(x0, y0, Math.hypot(x1 - x0, y1 - y0) * 3, 0, 7); g.fill(); g.restore()
  }
}
/** What is painted in a box of the drawing: its pixels, where they lie on the canvas, and `at(x, y)`: the index of a point. Holds under any translate, scale or turn of the drawing. */
function pixels(b, pad = 0) {
  const M = g.getTransform(), T_ = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f], c = [T_(b[0], b[1]), T_(b[2], b[1]), T_(b[0], b[3]), T_(b[2], b[3])], lo = (i) => Math.floor(Math.min(...c.map((p) => p[i]))) - pad, hi = (i) => Math.ceil(Math.max(...c.map((p) => p[i]))) + pad
  const X0 = Math.max(0, lo(0)), Y0 = Math.max(0, lo(1)), w = Math.max(1, Math.min(g.canvas.width, hi(0)) - X0), h = Math.max(1, Math.min(g.canvas.height, hi(1)) - Y0), img = g.getImageData(X0, Y0, w, h)
  return { img, d: img.data, X0, Y0, w, h, k: Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)), at: (x, y) => { const [u, v] = T_(x, y); return (Math.max(0, Math.min(h - 1, Math.floor(v) - Y0)) * w + Math.max(0, Math.min(w - 1, Math.floor(u) - X0))) * 4 } }
}
const step_ = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** 0 in the joint of a shoulder, 1 away from it. */
const apart = (x, y) => {
  if (!PAINT || !PAINT.joints.length || !/^(body|arm)/.test(LAYER)) return 1
  const M = g.getTransform(), X = (M.a * x + M.c * y + M.e) / S - CX, Y = CY - (M.b * x + M.d * y + M.f) / S // joints are in units of the finished figure, also when the drawing is scaled
  return PAINT.joints.reduce((k, [u, v, r]) => k * step_(r * .6, r * 1.25, Math.hypot(X - u, Y - v)), 1)
}
/** Its own dice for every shape, so both prints of a drawing get the same strokes. */
const dice = (pts, salt = 0) => rng(([...LAYER].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + pts.length * 101 + Math.round(pts[0][0] * 3 + pts[0][1] * 7) + salt) | 0)
/** The way the brush goes: along the nearest edges, all of them weighed. Points of an outline in, a function of the place out. */
function along(s) {
  const n = s.length, k = Math.max(1, Math.floor(n / 44)), L = []
  for (let i = 0; i < n; i += k) { const a = s[(i - 2 + n) % n], b = s[(i + 2) % n]; L.push([s[i][0], s[i][1], 2 * Math.atan2(b[1] - a[1], b[0] - a[0])]) }
  return (x, y) => { let c = 0, d = 0; for (const [u, v, a] of L) { const w = 1 / ((x - u) ** 2 + (y - v) ** 2 + 500); c += Math.cos(a) * w; d += Math.sin(a) * w } return Math.atan2(d, c) / 2 }
}
/** One touch of a flat brush: square where it lands, ragged where it is lifted, with the marks of its hairs. */
function touch(q, x, y, a, len, w, color, alpha, bend = 0, hairs = .3) {
  const P = (u, v) => { const t = a + bend * (u / len), c = Math.cos(t), s = Math.sin(t); return [x + c * u - s * v, y + s * u + c * v] }, A = [], B = [], n = 6
  for (let i = 0; i <= n; i++) { const t = i / n, u = (t - .5) * len, h = w / 2 * (.82 + .18 * Math.sin(t * 3.1)) * (t > .8 ? .9 : 1) * (.9 + q() * .2); A.push(P(u + (i === n ? (q() - .5) * w * .7 : 0), h)); B.push(P(u + (i === n ? (q() - .5) * w * .7 : 0), -h)) }
  const end = [.3, 0, -.3].map((v) => P(len * .5 + (q() - .35) * w * .8, v * w))
  g.globalAlpha = alpha; g.fillStyle = color; trace([...A, ...end, ...B.reverse()]); g.fill()
  g.lineCap = 'round'
  for (let i = 0; i < 3; i++) { const v = (q() - .5) * w * .8, u0 = (q() * .5 - .5) * len, u1 = u0 + len * (.3 + q() * .5), p0 = P(u0, v), p1 = P((u0 + u1) / 2, v), p2 = P(Math.min(u1, len * .5), v); g.globalAlpha = alpha * hairs; g.strokeStyle = q() < .6 ? tint(color, -.14) : tint(color, .1); g.lineWidth = Math.max(1, w * .07); g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.stroke() }
}
/** Goes over what is there with touches of the brush: each takes the colour it lands on, a little lighter or darker. Inside a clip.
 *  Small and lively along the edges, large and close in tone in the middle (o.calm). */
function brushwork(s, b, o = {}) {
  const q = o.dice ?? dice(s), w0 = o.size ?? 16, amp = o.tone ?? .1, calm = o.calm ?? PAINT.calm, way = o.way ?? along(s), W1 = b[2] - b[0], H1 = b[3] - b[1], { d, at } = pixels(b)
  const inside = (x, y) => { let c = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) if (s[i][1] > y !== s[j][1] > y && x < (s[j][0] - s[i][0]) * (y - s[i][1]) / (s[j][1] - s[i][1]) + s[i][0]) c = !c; return c } // a touch that lands outside would bring in the neighbour's colour
  const k0 = Math.max(1, Math.floor(s.length / 90)), rim = s.filter((_, i) => i % k0 === 0), reach = Math.min(W1, H1) * .3, off = (x, y) => { let m = 1e9; for (const p of rim) m = Math.min(m, (p[0] - x) ** 2 + (p[1] - y) ** 2); return Math.sqrt(m) }
  g.save()
  const gap = w0 * .95, list = []
  for (let y = b[1]; y < b[3] + gap; y += gap) for (let x = b[0]; x < b[2] + gap; x += gap) list.push([x + (q() - .5) * gap * 1.3, y + (q() - .5) * gap * 1.3, q()])
  list.sort((m, n) => m[2] - n[2])
  for (const [x, y] of list) {
    const z = q(), t = q(), l = q(), e = q(), i = at(x, y)
    if (d[i + 3] < 200 || !inside(x, y)) continue
    const far = off(x, y); if (far < 2.5) continue
    const m = step_(reach * .25, reach, far) * calm, a = amp * (1 - m), W = w0 * (1 + m * .7), own = hex3([d[i], d[i + 1], d[i + 2]]), c = t < .3 ? blend(tint(own, -a), '#4a2a52', a * .5) : t < .55 ? blend(tint(own, a * .6), '#ffd9a0', a * .6) : own
    touch(q, x, y, way(x, y) + (z - .5) * .5 + (l < .5 ? 0 : Math.PI), W * (2 + 2 * e), W * (.7 + l * .5), c, (o.alpha ?? .72), (z - .5) * .5, (o.hairs ?? .3) * (1 - m))
  }
  g.restore()
}
/** A pattern on painted cloth: whatever `f` draws keeps its form, but takes over the light and the brush marks of the cloth below, and gets the uneven edge of a hand that filled it in.
 *  Always after the ground has had its brush, or the touches drag the pattern apart. b: the box it lies in. o: edge (how uneven, units), take (how much of the cloth shows through, 0 to 1), color (the cloth's own colour; without it the mean of what is there). */
function pattern(f, b, o = {}) {
  const edge = o.edge ?? 1.5, take = o.take ?? .85, { d: A, X0, Y0, w, h, k: S_ } = pixels(b, 4)
  f(b); const now = g.getImageData(X0, Y0, w, h), B = now.data, out = g.createImageData(w, h), D = out.data, L = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, q = dice([[b[0], b[1]]], 11), u = q() * 9, v = q() * 9
  let mean = 0, n = 0; if (o.color) { const c = lum3(o.color); mean = c[0] * .3 + c[1] * .59 + c[2] * .11 } else { for (let i = 0; i < A.length; i += 4) if (A[i + 3] > 200 && Math.abs(B[i] - A[i]) + Math.abs(B[i + 1] - A[i + 1]) + Math.abs(B[i + 2] - A[i + 2]) > 6) { mean += L(A, i); n++ } mean = n ? mean / n : 128 }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, dx = (Math.sin(y * .19 + u) + Math.sin(y * .083 + x * .05 + v)) * .5 * edge * S_, dy = (Math.sin(x * .17 + v) + Math.sin(x * .071 - y * .06 + u)) * .5 * edge * S_, j = (Math.max(0, Math.min(h - 1, Math.round(y + dy))) * w + Math.max(0, Math.min(w - 1, Math.round(x + dx)))) * 4
    for (let k = 0; k < 4; k++) D[i + k] = B[i + k]
    if (A[i + 3] < 200 || A[j + 3] < 200) continue // outside the cloth nothing is moved
    const k = 1 + (Math.max(.6, Math.min(1.25, L(A, i) / mean)) - 1) * take, on = Math.min(1, (Math.abs(B[j] - A[j]) + Math.abs(B[j + 1] - A[j + 1]) + Math.abs(B[j + 2] - A[j + 2])) / 40)
    for (let c = 0; c < 3; c++) D[i + c] = A[i + c] * (1 - on) + B[j + c] * k * on
  }
  // back through the clip that is set, so nothing leaves the shape
  const [c, x] = [document.createElement('canvas')].map((c) => { c.width = w; c.height = h; return [c, c.getContext('2d')] })[0]; x.putImageData(out, 0, 0)
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(c, X0, Y0); g.restore()
}
/** The outline: long loose strokes that go on a little too far, overlap, and here and there are gone over again. A hair-thin line lies below, so an edge never falls to bits. */
function brokenInk(pts, w, o = {}) {
  const s = curve(pts, true, 9), n = s.length, color = o.color ?? INK, q = dice(pts, 5); let area = 0
  for (let i = 0; i < n; i++) area += s[i][0] * s[(i + 1) % n][1] - s[(i + 1) % n][0] * s[i][1]
  const sign = area > 0 ? 1 : -1, small = n < 30
  g.save(); const under = g.globalAlpha * .55; g.strokeStyle = color; g.lineWidth = Math.max(1.4, w * .24); g.lineCap = 'round'
  for (let i = 0; i < n; i++) { const p = s[i], e = s[(i + 1) % n], a = apart(p[0], p[1]); if (a < .05) continue; g.globalAlpha = under * a; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0], e[1]); g.stroke() }
  g.restore()
  let i = Math.floor(q() * n), done = 0
  while (done < n) {
    const m = Math.min(n - done + 3, Math.floor(24 + q() * 34)), seg = []; let most = 0
    for (let k = -2; k <= m + 2; k += 2) {
      const p = s[(i + k + n * 2) % n], a = s[(i + k - 1 + n * 2) % n], e = s[(i + k + 1 + n * 2) % n], nx = (e[1] - a[1]) * sign, ny = -(e[0] - a[0]) * sign, d = Math.hypot(nx, ny) || 1, away = (nx * .55 - ny * .83) / d
      const t = k / m, off = small ? 0 : (t < .05 || t > .95 ? 1.6 : 0) * (q() < .7 ? 1 : -1), h = (.62 + 1.05 * Math.max(0, away) ** 1.2 - .34 * Math.max(0, -away)) * (.62 + .62 * Math.sin(Math.max(0, Math.min(1, t)) * Math.PI)) * apart(p[0], p[1])
      most = Math.max(most, h); seg.push([p[0] + nx / d * off, p[1] + ny / d * off, h])
    }
    if (most > .12) { stroke(seg, w * (.85 + q() * .4), color, { in: .12, out: .22, wob: 1 }); if (!small && q() < .22) { const z = (q() < .6 ? 1 : -1) * (2.5 + q() * 2); stroke(seg.map((p) => [p[0] - z * .7, p[1] + z * .7, p[2]]), w * .24, color, { in: .3, out: .5 }) } }
    const lift = small || q() < .7 ? 0 : 1; i += m + lift; done += m + lift
  }
}
/** The colour of the cloth round a point, from the paint that is there. */
function near(x, y, r_ = 7) {
  const { d } = pixels([x - r_, y - r_, x + r_, y + r_]); let a = 0, c = [0, 0, 0]
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { a++; for (let j = 0; j < 3; j++) c[j] += d[i + j] }
  return a ? hex3(c.map((v) => v / a)) : null
}
/** A fold is seen by its shadow: one dark plane, firm on the side where the cloth turns over and running out softly on the other. Beyond the firm side the cloth's own colour, a little lighter, wide and low. Never a thin pale line.
 *  Same arguments as fold(); `side` is where the light lies, 0 for both sides soft. */
function paintedFold(pts, w = 16, color = '#3a2030', side = -1, a = .34) {
  const n = pts.length, dir = pts.map((p, i) => { const u = pts[Math.max(0, i - 1)], v = pts[Math.min(n - 1, i + 1)], x = v[0] - u[0], y = v[1] - u[1], d = Math.hypot(x, y) || 1, nx = -y / d, ny = x / d, s = nx * side + ny * .15 < 0 ? -1 : 1; return [nx * s, ny * s] }), moved = (k) => pts.map((p, i) => [p[0] + dir[i][0] * k, p[1] + dir[i][1] * k, p[2]]), al = g.globalAlpha
  g.save(); g.globalCompositeOperation = 'source-atop'
  if (side && PAINT.glow) { const m = pts[n >> 1], d = dir[n >> 1], c = near(m[0] + d[0] * w * 1.6, m[1] + d[1] * w * 1.6); if (c) for (const k of [1, .6]) { g.globalAlpha = al * PAINT.glow * k * 1.3; stroke(moved(w * 1.5 * k), w * 2.6 * k, blend(tint(c, .22), '#ffd9a0', .12), { in: .4, out: .5, wob: 1 }) } }
  // every plane has the same firm side and reaches further than the one before
  for (const [wide, k] of [[3, .3], [2.1, .36], [1.3, .55], [.7, .8]]) { g.globalAlpha = al * a * k; stroke(side ? moved(-w * wide / 2) : pts, w * wide, color, { in: .35, out: .45, wob: .8 }) }
  g.restore()
}
/** The kit's shape(), with the brush going over it before the line. New: size, tone (of the strokes), way (their direction), calm, strokes: false.
 *  Order: ground and shade, `under(b)` (soft shades and stains: the brush goes over them), the brush, `inside(b)` (the PATTERN: on top, see pattern(); `edge`, `take`), the line. */
const plainShape = shape
function paintedShape(pts, color, o = {}) {
  const [cr, cg, cb] = color.length === 7 ? lum3(color) : [0, 0, 0], skin = o.skin ?? (cr > 180 && cr - cg > 27 && cr - cg < 76 && cg - cb > 10 && cg - cb < 62), b0 = bbox(pts), big = Math.min(b0[2] - b0[0], b0[3] - b0[1])
  if (color.length !== 7 || big < 26 || o.strokes === false || /^(eyes|mouth|brow)/.test(LAYER)) return plainShape(pts, color, { ...o, inside: o.under || o.inside ? (b) => { o.under?.(b); o.inside?.(b) } : undefined })
  plainShape(pts, color, { ...o, inside: o.under, line: 0, cloth: o.cloth === 'knit' ? undefined : o.cloth, dry: 0, blots: 0 })
  const s = curve(pts, true), b = bbox(s), size = (o.size ?? (skin ? Math.min(24, big * .13) : Math.max(8, Math.min(24, big * .17)))) * PAINT.dabs
  g.save(); trace(s); g.clip()
  brushwork(s, b, { size, tone: o.tone ?? (skin ? PAINT.skin : PAINT.tone), way: o.way, calm: o.calm ?? (skin ? 0 : big < 60 ? PAINT.calm * .5 : PAINT.calm), alpha: skin ? .42 : .7, hairs: skin ? .08 : .26, dice: dice(pts) })
  if (o.cloth === 'knit') stitches_(b, o.thread ?? 13, color, dice(pts, 3))
  if (o.inside) pattern(o.inside, b, { edge: o.edge, take: o.take, color })
  g.restore()
  if (o.line !== 0) ink(pts, lineWidth(o.line ?? 9), { color: o.ink ?? lineOf(color) })
}
/** Knitting as one remembers it: here and there a few ribs, never the whole net. */
function stitches_(b, n, color, q) {
  g.save(); g.lineCap = 'round'; const dark = tint(color, -.34), light = blend(tint(color, .4), '#ffe0b0', .3)
  for (let i = 0; i < (b[2] - b[0]) * (b[3] - b[1]) / 7000; i++) {
    const x = b[0] + q() * (b[2] - b[0]), y = b[1] + q() * (b[3] - b[1]), rows = 3 + Math.floor(q() * 5), cols = 1 + Math.floor(q() * 3)
    for (let c = 0; c < cols; c++) for (let r_ = 0; r_ < rows; r_++) { const u = x + c * n * 1.15 + (q() - .5) * 2, v = y - r_ * n * .85, e = .1 + q() * .16; g.lineWidth = n * .22; g.globalAlpha = e; g.strokeStyle = dark; g.beginPath(); g.moveTo(u - n * .42, v + n * .5); g.lineTo(u, v); g.lineTo(u + n * .42, v + n * .5); g.stroke(); g.globalAlpha = e * .8; g.strokeStyle = light; g.beginPath(); g.moveTo(u - n * .3, v + n * .75); g.lineTo(u, v + n * .28); g.stroke() }
  }
  g.restore()
}
/** Hair: dark first, then locks that lie the way they are combed, light where the lamp is, and loose ends over the edge.
 *  `way(x, y)`: the direction it falls in. o: shade, light, len, wide, lit(x, y) 0..1, ends (how many), line. */
function hairOf(pts, color, way, o = {}) {
  const shade = o.shade ?? tint(color, -.35), light = o.light ?? tint(color, .35), s = curve(pts, true), b = bbox(s), q = dice(pts, 9), W1 = b[2] - b[0], H1 = b[3] - b[1], len = o.len ?? 78, wide = o.wide ?? 11, lit = o.lit ?? ((x, y) => .55 - (x - (b[0] + b[2]) / 2) / W1 * .7 + (y - (b[1] + b[3]) / 2) / H1 * .7)
  plainShape(pts, blend(color, shade, .45), { line: 0, dry: 0, blots: 0, inset: 0 })
  ink(pts, lineWidth(o.line ?? 7), { color: lineOf(color) })
  const lock = (x, y, l, w, c, al) => { const a = way(x, y) + (q() - .5) * .22, e = way(x + Math.cos(a) * l * .6, y + Math.sin(a) * l * .6), m = [x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5], t = [m[0] + Math.cos(e) * l * .5, m[1] + Math.sin(e) * l * .5], nx = -Math.sin((a + e) / 2) * w / 2, ny = Math.cos((a + e) / 2) * w / 2; g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(m[0] + nx * 2, m[1] + ny * 2, ...t); g.quadraticCurveTo(m[0] - nx * 2, m[1] - ny * 2, x, y); g.fill() }
  g.save(); trace(s); g.clip()
  const N = Math.round(W1 * H1 / (len * wide) * 2.4), L = Array.from({ length: N }, () => [b[0] + q() * W1, b[1] + q() * H1]).map(([x, y]) => [x, y, Math.max(0, Math.min(1, lit(x, y) + (q() - .5) * .4))]).sort((m, n) => m[2] - n[2])
  for (const [x, y, k] of L) lock(x - Math.cos(way(x, y)) * len * .4, y - Math.sin(way(x, y)) * len * .4, len * (.7 + q() * .6), wide * (.6 + q() * .7), k < .4 ? blend(shade, color, k * 2.2) : blend(color, light, Math.min(1, (k - .4) * 1.1)), .85)
  g.restore()
  // loose ends: from just inside the edge, on along the way the hair goes there
  g.save()
  const n = s.length
  for (let i = 0; i < (o.ends ?? 14); i++) { const p = s[Math.floor(q() * n)], a = way(p[0], p[1]); lock(p[0] - Math.cos(a) * 14, p[1] - Math.sin(a) * 14, 26 + q() * 26, 5 + q() * 3, blend(color, shade, .3 + q() * .4), .95) }
  g.restore()
}
/** Light and shade on a face, in a few planes one can see were put there with a brush, but with no hard side: a wide faint one below, two narrower on it. list: [points, width, 'light' | 'shade' | colour, strength]. */
function planes(list, skin, shade) {
  onto(() => { for (const [pts, w, c, a = .3] of list) {
    const col = c === 'light' ? blend(tint(skin, .3), '#fff0c8', .5) : c === 'shade' ? shade : c, q = dice(pts, 2)
    for (const [wide, al, off] of [[1.7, .2, 0], [1.35, .22, .1], [1, .26, -.1], [.6, .22, .08]]) { g.globalAlpha = a * al * 1.3; stroke(pts.map((p) => [p[0] + off * w * .6, p[1] + off * w, p[2] ?? 1]), w * wide * (.9 + q() * .2), col, { in: .2, out: .3, wob: 1.2 }) }
  } g.globalAlpha = 1 })
}
/** What hair does on a round head: down on both sides of the parting. (cx, cy) the middle of the skull, `part` the x where it divides. */
const combed = (cx, cy, part = cx) => (x, y) => Math.atan2(y - cy, x - cx) + (x < part ? 1 : -1) * 1.45
/** The planes of a face from where its things are: l, r (edges at the cheeks), top (hairline), chin, eyes [[x, y], [x, y]], nose [x, y], mouth [x, y]. Lamp at the upper left. */
function facePlanes(f, skin, shade, k = 1) {
  const w = f.r - f.l, h = f.top - f.chin, [e0, e1] = f.eyes, [nx, ny] = f.nose, [mx, my] = f.mouth
  planes([
    [[[f.l + w * .12, f.top - h * .2, .5], [f.l + w * .3, f.top - h * .1, 1], [f.l + w * .55, f.top - h * .1, .6]], h * .13, 'light', .42 * k],
    [[[f.l + w * .06, e0[1] - h * .12, .6], [f.l + w * .12, e0[1] - h * .27, 1], [f.l + w * .24, e0[1] - h * .36, .4]], w * .1, 'light', .36 * k],
    [[[f.r - w * .04, f.top - h * .16, .7], [f.r - w * .01, (f.top + f.chin) / 2, 1.1], [f.r - w * .1, f.chin + h * .22, 1], [f.r - w * .3, f.chin + h * .05, .5]], w * .15, 'shade', .34 * k],
    [[[f.l + w * .2, f.top + h * .01, .4], [f.l + w * .55, f.top + h * .01, 1], [f.r - w * .12, f.top - h * .1, 1]], h * .08, 'shade', .3 * k],
    [[[e0[0] + w * .1, e0[1] + h * .1, .5], [e0[0] + w * .02, e0[1] + h * .1, 1], [e0[0] - w * .1, e0[1] + h * .05, .4]], h * .05, 'shade', .22 * k],
    [[[e1[0] - w * .1, e1[1] + h * .1, .7], [e1[0], e1[1] + h * .1, 1], [e1[0] + w * .13, e1[1] + h * .03, .7]], h * .06, 'shade', .28 * k],
    [[[nx + w * .06, e1[1] + h * .02, .4], [nx + w * .1, ny + h * .05, 1], [nx + w * .1, ny - h * .06, .7]], w * .06, 'shade', .2 * k],
    [[[nx - w * .07, ny - h * .11, .5], [nx + w * .02, ny - h * .13, 1], [nx + w * .1, ny - h * .1, .5]], h * .035, 'shade', .3 * k],
    [[[f.r - w * .12, my + h * .16, .4], [mx + w * .24, my + h * .03, 1], [mx + w * .16, my - h * .08, .5]], w * .07, 'shade', .13 * k],
    [[[mx - w * .08, my - h * .08, .5], [mx, my - h * .095, 1], [mx + w * .1, my - h * .08, .5]], h * .045, 'shade', .32 * k],
  ], skin, shade)
}
/** The weight of a sleeve: shoulder s, elbow e, wrist h, how wide it is. Four folds: one from the armpit, two in the crook, one above the cuff (o.bare: without that one); the underside dark in one long plane. `inn`: 1 or -1, the side of the body seen along the arm. */
function sleeveFolds(s, e, h, wide, shade, inn = 1, o = {}) {
  const V = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1; return [x / d, y / d, d] }, u = V(s, e), v = V(e, h), at = (p, t, a, m) => [p[0] + a[0] * a[2] * t - a[1] * m * wide * inn, p[1] + a[1] * a[2] * t + a[0] * m * wide * inn], f = (l, w, a = .4) => fold(l.map((p, i) => [...p, [.5, 1, .2][i]]), w, shade, -1, a)
  onto(() => {
    const dark = (a) => (-a[1] * inn * -.5 + a[0] * inn * -.83 > 0 ? 1 : -1), under = (p, a, t0, t1) => { const m = dark(a); for (const [k, wd, al] of [[.3, .5, .13], [.38, .32, .17]]) { g.globalAlpha = al; stroke([[...at(p, t0, a, m * k), .4], [...at(p, (t0 + t1) / 2, a, m * k), 1], [...at(p, t1, a, m * k), .6]], wide * wd, shade, { wob: 1.5, in: .3, out: .3 }) } }
    under(s, u, .3, 1); under(e, v, .05, .95); g.globalAlpha = 1
  })
  f([at(s, .5, u, .46), at(s, .4, u, .12), at(s, .16, u, -.22)], wide * .17, .42)
  const turn = u[0] * v[1] - u[1] * v[0], c = (turn > 0 ? 1 : -1) * inn * .44 // the inside of the bend
  f([at(e, -.02, v, c), at(e, 0, v, c * .1), at(s, .86, u, -c * .7)], wide * .19, .46); f([at(e, .14, v, c), at(e, .24, v, c * .1), at(e, .27, v, -c * .55)], wide * .15, .38)
  if (!o.bare) f([at(e, .8, v, -.42), at(e, .73, v, 0), at(e, .8, v, .34)], wide * .13, .38)
}
// ---- paint-2 (granny, child, zashiki, hitotsume, urashima)
/** A sleeve that melts while a hand lies near its shoulder: `draw` goes on a sheet of its own, runs out there as `melt` says ([[x, y] nothing left, [x, y] whole], in the units one is drawing in), and is laid over what is there. So the hand below keeps all its paint. */
function melted(melt, draw) {
  const under = g, c = document.createElement('canvas'); c.width = under.canvas.width; c.height = under.canvas.height
  g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(under.getTransform()); draw()
  PAINT.melt._part = melt; FINISH('_part'); g = under
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore()
}
/** A long thin thing in one piece, so its edge is one line: [x, y, width] along it. For rods and staffs that bend. */
function pole(pts, color, o = {}) {
  const s = curve(pts.map((p) => [p[0], p[1], p[2]]), false, 40), A = [], B = []
  s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1, h = p[2] / 2; A.push([p[0] - y / d * h, p[1] + x / d * h]); B.push([p[0] + y / d * h, p[1] - x / d * h]) })
  shape([...A, ...B.reverse()], color, { shade: tint(color, -.32), shift: [-4, 3], line: 6, dry: 0, blots: 0, inset: 0, wob: .5, size: 8, calm: 0, ...o })
}
