// The form of every drawn layer, worked out from its own edge and from the edge of the whole figure: which way the paint faces (r, g),
// and how much light the head, the arms and the hem above keep from it (b). A quarter of the size of the drawing; src/game/cast/shade.ts reads it.
// In: items with { name, variant, c, w, h, ux, uy, sheet, x, y }, sheets as [w, h], units per texel, and which names make the figure at rest.
function forms(items, sheets, S, rest, CX, CY, W, H, place = (it, f) => f()) {
  const Q = 4, cw = Math.ceil(W * S / Q), ch = Math.ceil(H * S / Q), k = S / Q // canvas of the whole figure, texels per unit
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })] }
  const put = (x, list, raw) => { for (const it of list) { x.save(); x.translate(CX * k, CY * k); (raw ? (i, f) => f() : place)(it, () => x.drawImage(it.c, it.ux * k, -it.uy * k, it.w / Q, it.h / Q), x, k); x.restore() } }
  const alpha = (list, blur, dx = 0, dy = 0, raw = false) => { const [a, x] = canvas(cw, ch); put(x, list, raw); const [b, y] = canvas(cw, ch); y.filter = blur ? `blur(${blur * k}px)` : 'none'; y.drawImage(a, dx * k, dy * k); const d = y.getImageData(0, 0, cw, ch).data, o = new Float32Array(cw * ch); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3] / 255; return o }
  const flat = (list, blur) => { const [a, x] = canvas(cw, ch); put(x, list, true); const [b, y] = canvas(cw, ch); y.filter = `blur(${blur * k}px)`; y.drawImage(a, 0, 0); const d = y.getImageData(0, 0, cw, ch).data, o = new Float32Array(cw * ch); for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1) / 255 * (d[i * 4 + 3] / 255); return o }
  const seen = items.filter((i) => i.variant === 0 && rest.includes(i.name)), is = (re) => seen.filter((i) => re.test(i.name))
  const HEAD = /^(head|front|hat|ear|turned)/, ARM = /^(arm|hand|prop|fanArm|fanThumb|fanSleeve|held)/, FACE = /^(eyes|pupils|brow|mouth|whistle)/, TRUNK = /^(body|legs|leg[LR]|sash|coat|back$|tail)/
  // a dome of three sizes: the crisp edge of a sleeve, the round of an arm, the round of a whole coat
  const dome = (list, raw = false) => { const a = alpha(list, 5, 0, 0, raw), b = alpha(list, 15, 0, 0, raw), c = alpha(list, 42, 0, 0, raw), o = new Float32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = a[i] * 9 + b[i] * 26 + c[i] * 60; return o }
  const all = dome(seen), headOver = alpha(is(HEAD), 16, -6, 30), hatOver = alpha(is(/^(front|hat)/), 9, -3, 15), armOver = alpha(is(ARM), 13, 7, 12), bodyOver = alpha(is(/^(body|coatFront|sash)/), 16, -4, 26), headForm = dome(is(HEAD))
  const atlases = sheets.map(([w, h]) => { const [c, x] = canvas(Math.ceil(w / Q), Math.ceil(h / Q)); x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, c.width, c.height); return [c, x] })
  for (const it of items) {
    const face = FACE.test(it.name), own = face ? headForm : dome([it], true), paint = flat([it], 3.2), broad = flat([it], 11), x0 = Math.floor((it.ux + CX) * k), y0 = Math.floor((CY - it.uy) * k), w = Math.ceil(it.w / Q) + 3, h = Math.ceil(it.h / Q) + 3
    const at = (f, x, y) => f[Math.max(0, Math.min(ch - 1, y)) * cw + Math.max(0, Math.min(cw - 1, x))], stays = rest.includes(it.name) || face
    const X = atlases[it.sheet][1], img = X.createImageData(w, h), relief = face || /^(prop|leaf)/.test(it.name) ? .0 : 7
    // the painted people (people.js): in the joint of a shoulder arm and body have one form and one shade
    const joint = PAINT && /^(body|arm)/.test(it.name) ? PAINT.joints : null, one = (x, y) => (joint ? joint.reduce((m, [u, v, r]) => Math.max(m, 1 - step_(r * .7, r * 1.7, Math.hypot(x / k - CX - u, CY - y / k - v))), 0) : 0)
    const height = (x, y) => (stays ? at(own, x, y) * .55 + at(all, x, y) * .45 : at(own, x, y)) * (1 - one(x, y)) + at(all, x, y) * one(x, y) + (at(paint, x, y) - at(broad, x, y)) * relief
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = x0 + x - 1, gy = y0 + y - 1, nx = -(height(gx + 1, gy) - height(gx - 1, gy)) * .5 * k / 1.05, ny = (height(gx, gy + 1) - height(gx, gy - 1)) * .5 * k / 1.05, d = Math.hypot(nx, ny, 1)
      let o = 1
      if (/^(body|sash|coat|arm|legs|legL|legR|back$)/.test(it.name) && !(it.name === 'back')) o *= 1 - .5 * at(headOver, gx, gy) * (/^arm/.test(it.name) ? .5 : 1)
      if (/^(body|sash|coat|legs)/.test(it.name)) o *= 1 - .24 * at(armOver, gx, gy)
      if (/^leg/.test(it.name)) o *= 1 - .5 * at(bodyOver, gx, gy)
      if (it.name === 'head' || face) o *= 1 - .3 * at(hatOver, gx, gy)
      if (joint) { const m = one(gx, gy); if (m) o = o * (1 - m) + (1 - .4 * at(headOver, gx, gy)) * m }
      const i = (y * w + x) * 4; img.data[i] = 128 + 127 * nx / d; img.data[i + 1] = 128 + 127 * ny / d; img.data[i + 2] = 255 * o; img.data[i + 3] = 255
    }
    // the texel grid of the small picture lies on the large one with an offset of a part of a texel: too little to see in something this soft
    const px = Math.round(it.x / Q) - 1, py = Math.round(it.y / Q) - 1; X.putImageData(img, px, py)
  }
  return atlases.map(([c]) => c.toDataURL('image/webp', .97))
}
/** How far every layer stands out, on a coarse grid over its own cell (17 x 17, in drawing units, row by row from the top left): round in the middle, falling
 *  to nothing at its edge and a little behind it outside, so nobody ends in a paper rim. src/game/cast/index.ts bends its nets with it. */
const DEEP = (name) => (/^(head|turned|hat|front)/.test(name) ? [120, .62] : /^(body|coat|sash|back|tail)/.test(name) ? [150, .5] : /^(arm|fanSleeve)/.test(name) ? [34, .5] : /^leg/.test(name) ? [46, .5] : /^(hand|fanArm|fanThumb)/.test(name) ? [24, .45] : [20, .3])
function reliefs(items, S) {
  const out = {}, G = 16, Q = 6
  for (const it of items) {
    if (it.variant) continue
    const w = Math.ceil(it.w / Q) + 4, h = Math.ceil(it.h / Q) + 4, c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(it.c, 2, 2, it.w / Q, it.h / Q)
    const a = x.getImageData(0, 0, w, h).data, d = new Float32Array(w * h), u = Q / S
    for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 110 ? 1e6 : 0
    const relax = (i, j, dx, dy, l) => { const p = i + dx, q = j + dy, v = p < 0 || q < 0 || p >= w || q >= h ? 0 : d[q * w + p]; if (v + l < d[j * w + i]) d[j * w + i] = v + l }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { relax(i, j, -1, 0, 1); relax(i, j, 0, -1, 1); relax(i, j, -1, -1, 1.414); relax(i, j, 1, -1, 1.414) }
    for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { relax(i, j, 1, 0, 1); relax(i, j, 0, 1, 1); relax(i, j, 1, 1, 1.414); relax(i, j, -1, 1, 1.414) }
    let most = 0; for (const v of d) most = Math.max(most, v * u)
    const [cap, k] = DEEP(it.name), R = Math.max(6, Math.min(cap, most)), z = new Float32Array(w * h)
    for (let i = 0; i < z.length; i++) { const t = 1 - Math.min(1, d[i] * u / R); z[i] = d[i] ? k * R * Math.sqrt(1 - t * t) : -k * R * .22 }
    // soften, about a tenth of the depth of the thing
    const b = Math.max(1, Math.round(R * .2 / u)); let A = z
    for (let n = 0; n < 2; n++) for (const [sx, sy] of [[1, 0], [0, 1]]) { const B = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let q = -b; q <= b; q++) s += A[Math.max(0, Math.min(h - 1, j + q * sy)) * w + Math.max(0, Math.min(w - 1, i + q * sx))]; B[j * w + i] = s / (2 * b + 1) } A = B }
    const g = []
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) g.push(Math.round(A[Math.min(h - 1, Math.round(2 + j / G * it.h / Q)) * w + Math.min(w - 1, Math.round(2 + i / G * it.w / Q))]))
    out[it.name] = g
  }
  return out
}
