// The warm brush: read after the KIT of tools/game/cast.mjs, and replaces its `ink` and `shape` (a later function of the same name wins).
// Line: deep brown on warm colours, indigo on cool ones, thin where the light comes from, thinner still inside a figure.
// Wash: light from the upper left in soft steps, and a little warm light coming back up from below.
/** Cloth shows its threads. Not on faces and hands, and a drawing that is all fur or skin says WOVEN = false. */
let WOVEN = true, LAYER = ''
const lum3 = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex3 = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const blend = (a, b, t) => { const p = lum3(a), q = lum3(b); return hex3(p.map((v, i) => v + (q[i] - v) * t)) }
/** The colour of the line round a wash of `color`. */
function lineOf(color) {
  const [R, G, B] = lum3(color), warm = R - B, green = G - Math.max(R, B)
  const to = green > 8 ? '#1d3230' : warm > 12 ? '#43231f' : warm < -12 ? '#22254a' : '#33263a'
  return blend(to, hex3([R * .5, G * .48, B * .5]), .72)
}
function ink(pts, w, o = {}) {
  const s = curve(pts, true, 9), n = s.length, color = o.color ?? INK
  let area = 0
  for (let i = 0; i < n; i++) area += s[i][0] * s[(i + 1) % n][1] - s[(i + 1) % n][0] * s[i][1]
  const sign = area > 0 ? 1 : -1
  // the closed line underneath, so no edge is ever left without one: hair-thin
  g.save(); g.globalAlpha *= .6; g.strokeStyle = color; g.lineWidth = Math.max(1.5, w * .22); g.lineJoin = 'round'; trace(s); g.stroke(); g.restore()
  let i = Math.floor(base() * n), done = 0
  while (done < n) {
    const m = Math.min(n - done + 3, Math.floor(r(16, 40))), seg = []
    for (let k = -1; k <= m + 1; k += 2) {
      const p = s[(i + k + n * 2) % n], a = s[(i + k - 1 + n * 2) % n], b = s[(i + k + 1 + n * 2) % n]
      const nx = (b[1] - a[1]) * sign, ny = -(b[0] - a[0]) * sign, d = Math.hypot(nx, ny) || 1, away = (nx * .55 - ny * .83) / d
      // heavy underneath and on the side in shadow, a whisper where the lamp is
      const heavy = .5 + .95 * Math.max(0, away) ** 1.3 - .42 * Math.max(0, -away)
      seg.push([p[0], p[1], heavy * (.4 + .85 * Math.sin(Math.max(0, Math.min(1, k / m)) * Math.PI))])
    }
    stroke(seg, w * r(.8, 1.2), color, { in: .2, out: .38, wob: 1 })
    i += m; done += m
  }
}
/** Outer lines are drawn with 7 and more, inner ones with less. */
const lineWidth = (w) => (w >= 7 ? w * .74 : w * .5)
/** Every cloth by its own hand. Inside a clip; `a`: the way it hangs. The threads sway a little, so they lie along the folds and never make a grid.
 *  linen: loose, thick and thin threads, both ways, broken. cotton: worn paler in long streaks, a slub here and there. wool: soft hairs. tweed: herringbone with flecks. */
function cloth(kind, b, a = -1.5, color = '#808080', k = 1) {
  if (!/^(hand|prop)/.test(LAYER)) k *= .5
  const w = b[2] - b[0], h = b[3] - b[1], area = w * h, sway = r(0, 6), at = (x, y) => Math.sin(y * .017 + sway) * .16 + Math.sin(x * .013 + sway * 2) * .1, light = blend(tint(color, .5), '#ffe6b8', .3), dark = tint(color, -.4)
  const thread = (x, y, ang, len, wd, c, al) => { g.globalAlpha = al * k; const m = ang + at(x, y); stroke([[x, y, .5], [x + Math.cos(m) * len * .5, y + Math.sin(m) * len * .5 + r(-2, 2), 1], [x + Math.cos(m + .06) * len, y + Math.sin(m + .06) * len, .4]], wd, c, { in: .2, out: .3, wob: .7 }) }
  g.save()
  if (kind === 'linen') for (let i = 0; i < Math.min(520, area / 420); i++) { const up = base() < .62; thread(r(b[0], b[2]), r(b[1], b[3]), up ? a : a + 1.57, r(16, 52), r(1.6, 3.6), base() < .55 ? light : dark, r(.1, .3)) }
  else if (kind === 'cotton') { for (let i = 0; i < Math.min(130, area / 1500); i++) thread(r(b[0], b[2]), r(b[1], b[3]), a, r(40, 120), r(3, 9), light, r(.05, .15)); for (let i = 0; i < area / 2600; i++) thread(r(b[0], b[2]), r(b[1], b[3]), a, r(8, 22), 3.2, base() < .6 ? light : dark, r(.18, .4)) }
  else if (kind === 'wool') for (let i = 0; i < Math.min(700, area / 260); i++) thread(r(b[0], b[2]), r(b[1], b[3]), a + r(-1, 1), r(7, 18), r(1.6, 3), base() < .5 ? light : dark, r(.12, .32))
  else if (kind === 'tweed') {
    for (let x = b[0], q = 0; x < b[2]; x += 21, q++) for (let y = b[1]; y < b[3]; y += 13) { const s = q % 2 ? 1 : -1, ox = 9 * Math.sin(y * .012 + sway); g.globalAlpha = k * r(.12, .34); stroke([[x + ox + r(-1, 1), y, .7], [x + ox + 18, y + s * 12, .7]], r(2, 3.6), base() < .55 ? light : dark, { in: .1, out: .1, wob: .8 }) }
    for (let i = 0; i < area / 900; i++) { g.globalAlpha = .55 * k; dot(r(b[0], b[2]), r(b[1], b[3]), r(1.5, 3), r(1.5, 2.6), ['#d98a4a', '#e8d3a2', '#5f7f74', '#a8483a'][Math.floor(base() * 4)]) }
  }
  g.restore()
}
/** Knitting, inside a clip: rows of little v's. */
function knit(b, n = 13, light = '#fff0d0', dark = '#2a1520', a = .3) {
  g.save(); g.lineCap = 'round'; g.lineWidth = n * .2
  for (let y = b[1], q = 0; y < b[3]; y += n * .8, q++) for (let x = b[0]; x < b[2]; x += n) { g.globalAlpha = a * r(.5, 1.1); g.strokeStyle = dark; g.beginPath(); g.moveTo(x - n * .4, y + n * .5); g.lineTo(x, y); g.lineTo(x + n * .4, y + n * .5); g.stroke(); g.globalAlpha = a * .7; g.strokeStyle = light; g.beginPath(); g.moveTo(x - n * .3, y + n * .74); g.lineTo(x, y + n * .26); g.stroke() }
  g.restore()
}
/** A fold: a soft dark furrow with the light catching its edge. Points as for a stroke; `side` 1 or -1 is where the light edge lies. */
function fold(pts, w = 16, color = '#3a2030', side = -1, a = .34) {
  g.save()
  g.globalAlpha *= a * .5; stroke(pts, w * 2.1, color, { in: .35, out: .5, wob: .6 })
  g.globalAlpha *= 1.5; stroke(pts, w, color, { in: .3, out: .5, wob: .6 })
  g.globalAlpha *= .52; stroke(pts.map((p) => [p[0] + side * w * .9, p[1] + w * .18, p[2]]), w * .5, '#ffdfae', { in: .35, out: .55, wob: .6 })
  g.restore()
}
/** A row of stitches. */
function stitch(pts, color = '#f3dfb2', len = 9, gap = 8, w = 2.6) {
  const s = curve(pts, false, 1)
  for (let i = 0; i + len < s.length; i += len + gap) { const q = s[i], z = s[i + len]; stroke([[q[0], q[1], 1], [z[0], z[1], 1]], w, color, { in: .05, out: .05, wob: .5 }) }
}
/** A sewn-on patch with its stitches. */
function patch(pts, color, thread = '#f3dfb2') {
  shape(pts, color, { shade: tint(color, -.3), shift: [-5, 5], line: 4, dry: 4, blots: 3, inset: 2 })
  const b = bbox(pts), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; for (const t of [.2, .5, .8]) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, d = Math.hypot(x - cx, y - cy) || 1; stroke([[x + (x - cx) / d * 4, y + (y - cy) / d * 4], [x - (x - cx) / d * 6, y - (y - cy) / d * 6]], 2.6, thread, { in: .05, out: .05 }) } })
}
/** Warmth under the skin: cheeks, ears, knuckles, noses. */
function blush(x, y, rx, ry, color = '#e0604a', a = .42) {
  g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); const h = (v) => Math.round(v * 255).toString(16).padStart(2, '0')
  q.addColorStop(0, color + h(a)); q.addColorStop(.55, color + h(a * .6)); q.addColorStop(1, color + '00'); g.fillStyle = q; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore()
}
/** A soft shadow or light, inside a clip or over what is already there on this layer. */
function soft(x, y, rx, ry, color, a) { blush(x, y, rx, ry, color, a) }
/** Only where this layer already has paint. */
function onto(f) { g.save(); g.globalCompositeOperation = 'source-atop'; f(); g.restore() }
/** A living eye of the small kind: warm dark iris, a lamp in it, and light coming through from below. */
function eye(x, y, rx, ry, iris = '#5a3322') {
  dot(x, y, rx, ry, '#2a161c'); g.save(); g.globalAlpha = .85; dot(x + rx * .08, y - ry * .3, rx * .62, ry * .5, iris); g.restore()
  g.fillStyle = '#fff6de'; g.beginPath(); g.ellipse(x - rx * .32, y + ry * .38, rx * .34, ry * .3, 0, 0, 6.3); g.fill()
  g.globalAlpha = .7; g.beginPath(); g.ellipse(x + rx * .36, y - ry * .42, rx * .16, ry * .14, 0, 0, 6.3); g.fill(); g.globalAlpha = 1
}
function shape(pts, color, o = {}) {
  const p = wob(pts, o.wob ?? 1.2), s = curve(p, true), b = bbox(s), mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, bw = b[2] - b[0], bh = b[3] - b[1], big = Math.min(bw, bh)
  const [cr, cg, cb] = lum3(color), skin = o.skin ?? (cr > 180 && cr - cg > 27 && cr - cg < 76 && cg - cb > 10 && cg - cb < 62), plain = o.line === 0 && !o.shade, solid = color.length === 7
  trace(s); g.fillStyle = o.line === 0 || !solid ? color : tint(color, .12); g.fill()
  g.save(); g.clip()
  const inset = o.inset ?? 6
  trace(s.map((q, i) => { const dx = q[0] - mx, dy = q[1] - my, d = Math.hypot(dx, dy) || 1, k = Math.max(0, inset * (.45 + .8 * Math.sin(i * .09 + base() * .3))); return [q[0] - (dx / d) * k, q[1] - (dy / d) * k] }))
  if (!plain || inset) { g.fillStyle = color; g.fill() }
  for (let i = 0; i < (skin ? 0 : Math.min(6, o.blots ?? 6)); i++) {
    const x = r(b[0], b[2]), y = r(b[1], b[3]), rad = r(14, 60), gr = g.createRadialGradient(x, y, 0, x, y, rad), c = base() < .5 ? blend(tint(color, -.24), '#4a2a4a', .12) : blend(tint(color, .2), '#ffd59a', .2)
    gr.addColorStop(0, c + '34'); gr.addColorStop(.8, c + '1e'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  // light from the upper left, over the whole of it
  if (o.shade && big > 24) {
    const k = Math.max(bw, bh) * .62, lg = g.createRadialGradient(mx - bw * .2, my + bh * .28, 0, mx - bw * .2, my + bh * .28, k), c = blend(tint(color, .3), '#ffe0a8', .35)
    lg.addColorStop(0, c + '52'); lg.addColorStop(.55, c + '26'); lg.addColorStop(1, c + '00'); g.fillStyle = lg; g.fillRect(b[0], b[1], bw, bh)
  }
  if (o.shade) {
    const [dx, dy] = o.shift ?? [-28, 24], side = (k, a, c) => {
      g.save(); g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.rect(b[0] - 90, b[1] - 90, bw + 180, bh + 180)
      s.forEach((q, i) => { const x = q[0] + dx * k + Math.sin(i * .13) * 5 * Math.min(1, k), y = q[1] + dy * k + Math.cos(i * .11) * 5 * Math.min(1, k); i ? g.lineTo(x, y) : g.moveTo(x, y) }); g.closePath(); g.fill('evenodd'); g.restore()
    }
    side(1.9, .2, o.shade); side(1.35, .24, o.shade); side(.85, .4, blend(o.shade, '#38204a', .1))
    // what the counter and the floor send back, on the far edge of the shadow
    if (big > 40) side(Math.min(.42, big * .0035), .3, blend(tint(color, .1), '#ff9d55', .45))
  }
  o.inside?.(b)
  const kind = o.cloth ?? (WOVEN && !skin && !/^(head|eyes|mouth|hand|turned)/.test(LAYER) && o.shade && (o.dry ?? 26) >= 10 && big > 90 ? 'cotton' : null)
  if (kind === 'knit') knit(b, o.thread ?? 13); else if (kind) cloth(kind, b, o.grain ?? -1.5, color)
  const specks = skin ? 0 : Math.min(2600, (bw * bh) / 70)
  for (let i = 0; o.dry !== 0 && i < specks; i++) { g.fillStyle = base() < .55 ? '#2a15201c' : '#fff3d41a'; g.beginPath(); g.ellipse(r(b[0], b[2]), r(b[1], b[3]), r(.5, 2.2), r(.4, 1.3), r(0, 3), 0, 6.3); g.fill() }
  if (!skin && !kind) { dry(b, o.grain ?? -1.1, tint(color, -.35), (o.dry ?? 26) * .4, .2, 55, 1.5); dry(b, o.grain ?? -1.1, blend(tint(color, .45), '#ffe2ae', .3), (o.dry ?? 26) * .2, .2, 40, 1.3) }
  g.restore()
  if (o.line !== 0) ink(p, lineWidth(o.line ?? 9), { color: o.ink ?? (solid ? lineOf(color) : INK) })
}

/** Where a finger runs: from its root to its tip over a slight bend, thick at the root, round at the end. */
function digit([x0, y0, x1, y1, w0 = 26, w1 = 19, bend = 0]) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux, A = [], B = []
  for (let i = 0; i <= 6; i++) { const t = i / 6, w = (w0 + (w1 - w0) * t) / 2 * (1 + .07 * Math.sin(t * 9)), b = bend * Math.sin(t * Math.PI * .5) * t, x = x0 + dx * t + nx * b, y = y0 + dy * t + ny * b; A.push([x + nx * w, y + ny * w]); B.push([x - nx * w, y - ny * w]) }
  const ex = x1 + nx * bend, ey = y1 + ny * bend, w = w1 / 2
  return [...A, [ex + ux * w * .75 + nx * w * .6, ey + uy * w * .75 + ny * w * .6], [ex + ux * w, ey + uy * w], [ex + ux * w * .75 - nx * w * .6, ey + uy * w * .75 - ny * w * .6], ...B.reverse()]
}
/** A hand in one piece: fingers (see digit) in the order they lie, then the palm over their roots. One line round the whole of it, thin ones between the fingers.
 *  o: shade, line, nails (colour), back: digits that lie on top of the palm (a thumb, folded fingers), glow: colour of the warm knuckles. */
function handOf(fingers, palm, color, o = {}) {
  const shade = o.shade ?? tint(color, -.28), dark = o.ink ?? lineOf(color), lw = o.line ?? 4.5, warm = o.glow === undefined ? '#e0664c' : o.glow, all = fingers.map(digit), over = (o.back ?? []).map(digit), P = curve(wob(palm, .8), true)
  const path = (pts, closed = true) => trace(closed ? curve(wob(pts, .7), true) : pts)
  g.save(); g.lineJoin = 'round'; g.strokeStyle = dark; g.fillStyle = dark
  g.lineWidth = lw * 2; for (const f of all) { path(f); g.stroke(); g.fill() } trace(P); g.stroke(); g.fill()
  // heavier under the hand, where it is dark
  g.save(); g.translate(lw * .45, -lw * .6); for (const f of all) { path(f); g.fill() } trace(P); g.stroke(); g.restore()
  const paint = (s, b, tip) => {
    trace(s); g.fillStyle = color; g.fill(); g.save(); g.clip()
    const q = g.createLinearGradient(b[0], b[3], b[2], b[1]); q.addColorStop(0, blend(tint(color, .3), '#ffe6b8', .3) + '88'); q.addColorStop(.45, color + '00'); q.addColorStop(1, shade + 'd8'); g.fillStyle = q; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1])
    if (warm && tip) blush(tip[0], tip[1], 13, 13, warm, .34)
    g.restore()
  }
  const one = (f, i, list) => { const s = curve(f, true), b = bbox(s), [, , x1, y1, , w1 = 19] = list[i]; g.lineWidth = lw * .62; g.strokeStyle = dark; trace(s); g.stroke(); paint(s, b, [x1, y1]); if (o.nails) { const [x0, y0] = list[i], d = Math.hypot(x1 - x0, y1 - y0) || 1; g.save(); g.globalAlpha = .75; dot(x1 + (x1 - x0) / d * w1 * .12, y1 + (y1 - y0) / d * w1 * .12, w1 * .24, w1 * .24, o.nails); g.restore() } }
  all.forEach((f, i) => one(f, i, fingers))
  paint(P, bbox(P)); if (warm) for (const [x0, y0, x1, y1] of fingers) { const d = Math.hypot(x1 - x0, y1 - y0) || 1; blush(x0 + (x1 - x0) / d * 5, y0 + (y1 - y0) / d * 5, 10, 9, warm, .2) }
  over.forEach((f, i) => { const s = curve(f, true); g.lineWidth = lw * .8; g.strokeStyle = dark; trace(s); g.stroke(); one(f, i, o.back); /* the root melts into the palm */ const [x0, y0, , , w0 = 26] = o.back[i]; g.save(); trace(P); g.clip(); blush(x0, y0, w0 * .62, w0 * .62, color, .95); g.restore() })
  g.restore()
}
/** A cuff, a hem, a collar: a band of cloth with a turned edge and stitches. */
function band(pts, color, o = {}) { shape(pts, color, { shade: tint(color, -.32), shift: [-6, 7], line: 6, dry: 3, blots: 4, inset: 3, ...o }) }

/** Fur in painted clumps, inside a clip: every clump is a fat pointed dab, dark at its root and lit at its tip, and the higher ones lie over the lower.
 *  `colour`: one, or a function of the place. `way(x, y)`: the angle the hair falls in. `lit(x, y)`: 0 in the shade to 1 under the lamp. */
function pelt(b, colour, way, o = {}) {
  const size = o.size ?? 34, gap = size * .56, list = [], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, w = b[2] - b[0], h = b[3] - b[1], lit = o.lit ?? ((x, y) => .5 - (x - cx) / w * .75 + (y - cy) / h * .6)
  for (let y = b[1] - size; y < b[3] + size; y += gap) for (let x = b[0] - size; x < b[2] + size; x += gap * .86) list.push([x + r(-.4, .4) * gap, y + r(-.4, .4) * gap])
  // along the fall of the hair: what lies further down is painted first
  list.sort((p, q) => { const a = way(p[0], p[1]), z = way(q[0], q[1]); return (q[0] * Math.cos(z) + q[1] * Math.sin(z)) - (p[0] * Math.cos(a) + p[1] * Math.sin(a)) })
  for (const [x, y] of list) {
    const own = typeof colour === 'function' ? colour(x, y) : colour, dark = o.dark ?? blend(tint(own, -.38), '#3a2140', .15), light = o.light ?? blend(tint(own, .3), '#ffce8a', .3)
    const a = way(x, y) + r(-.22, .22), l = size * r(1.15, 2), d = size * r(.2, .34), k = Math.max(0, Math.min(1, lit(x, y) + r(-.16, .16))), P = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v], q = curve([P(-l * .3, 0), P(-l * .1, d), P(l * .4, d * .75), [...P(l, r(-d, d) * .5), 1, 1], P(l * .4, -d * .75), P(-l * .1, -d)], true, 5)
    const [x0, y0] = P(-l * .2, 0), [x1, y1] = P(l, 0), gr = g.createLinearGradient(x0, y0, x1, y1), top = blend(own, light, k); gr.addColorStop(0, blend(dark, own, (o.root ?? .35) + k * .45)); gr.addColorStop(.6, blend(own, top, .5)); gr.addColorStop(1, top)
    // a shade just under each one parts it from the next
    g.fillStyle = dark; g.globalAlpha = o.part ?? .4; g.save(); g.translate(3, -4); trace(q); g.fill(); g.restore(); g.globalAlpha = 1; g.fillStyle = gr; trace(q); g.fill()
    if (k > .45 && base() < .7) { g.globalAlpha = .55; stroke([P(l * .12, d * .5), P(l * .5, d * .52), P(l * .92, d * .1)].map((p, i) => [...p, i === 1 ? 1 : .3]), 3, light, { wob: .5 }); g.globalAlpha = 1 }
  }
}
/** A sleeve in two pieces that reads as one arm: one line round both, a soft crook where they meet. Each piece a polygon; the last lies on top. */
function sleeveOf(parts, color, o = {}) {
  const dark = lineOf(color), lw = lineWidth(o.line ?? 8)
  for (const p of parts) { trace(curve(p, true)); g.fillStyle = dark; g.fill(); ink(p, (o.line ?? 8) * 1.7, { color: dark }) }
  void lw; for (const p of parts) shape(p, color, { ...o, line: 0, wob: 0 })
}
