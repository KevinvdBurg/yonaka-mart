// The walkers of the night parade once more, by the hand that painted the guests. Read by tools/game/parade.mjs, after kit/kit.js, kit/wash.js and kit/people.js.
// The old drawing in parade.mjs lies underneath: from it come the outlines of everything round (OLD.ovals), the lanterns and flames (OLD.lamps), the boxes, the feet and the lights. So nobody changes shape or place here, only the paint.
// They are met small, a hundred points high behind a window, and now and then right beside you. So: few strokes and wide ones, one clean line, light on one side. No threads, no specks.
painted({ dabs: 1.7, tone: .15, calm: .35, glow: .2 })
let OLD = null
const P = (a) => a.map(([x, y, s]) => (s ? [x, y, 1, 1] : [x, y]))
const lineFor = (c) => blend(lineOf(c), INK, .45)
/** The brush of the guests is mixed for a warm shop: its light and its bounce turn these blues and violets grey. So they go on a little stronger and cooler, and come out as they were. */
const rich = (c) => { const v = lum3(c), m = v[0] * .3 + v[1] * .59 + v[2] * .11, k = Math.max(...v) - Math.min(...v) > 90 ? 1 : 1.32; return hex3(v.map((q, i) => m + (q - m) * k + (k > 1 ? [-3, 0, 4][i] : 0))) }
const sh = (pts, c, o = {}) => shape(P(pts), o.strokes === false ? c : rich(c), { shade: tint(rich(c), -.34), line: 11, dry: 0, blots: 0, ink: lineFor(c), ...o })
const flat = { strokes: false, shade: undefined, inset: 0 }
/** Something round, along the very line it had in the old drawing. */
const round = (x, y, rx, ry) => { const p = OLD.ovals.get([x, y, rx, ry].map((v) => v.toFixed(2)).join()); if (!p) throw new Error('not in the old drawing: ' + [x, y, rx, ry]); return p.pts }
const oval = (x, y, rx, ry, c, o = {}) => sh(round(x, y, rx, ry), c, o)
/** A long thing of its own width: [x, y, width] along it. */
function outline(pts, o = {}) {
  const s = curve(pts.map(([x, y, w]) => [x, y, w]), false, 16), A = [], B = [], n = s.length
  s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1, h = p[2] / 2; A.push([p[0] - y / d * h, p[1] + x / d * h]); B.push([p[0] + y / d * h, p[1] - x / d * h]) })
  const e = s[n - 1], b = s[n - 2], d = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, cap = o.flat ? [] : [[e[0] + (e[0] - b[0]) / d * e[2] * .42, e[1] + (e[1] - b[1]) / d * e[2] * .42]]
  return [...A, ...cap, ...B.reverse()]
}
const tube = (pts, c, o = {}) => shape(outline(pts, o), rich(c), { shade: tint(rich(c), -.34), shift: [-pts[1][2] * .24, pts[1][2] * .2], line: 10, dry: 0, blots: 0, inset: 2, wob: .8, ink: lineFor(c), calm: 0, ...o })
/** The same width all along. */
const limb = (pts, w, c, o) => tube(pts.map(([x, y], i) => [x, y, w * (o?.w?.[i] ?? 1)]), c, o)
/** An arm that grows out of the body: no line and no edge over the first `run` units. */
const arm = (pts, w, c, o = {}) => {
  const [a, b] = pts, d = Math.hypot(b[0] - a[0], b[1] - a[1]), run = o.run ?? Math.min(d * .75, w * 1.5)
  melted([a, [a[0] + (b[0] - a[0]) / d * run, a[1] + (b[1] - a[1]) / d * run], ...(o.only ? [o.only] : [])], () => { limb(pts, w, c, o); if (o.folds) sleeveFolds(...pts, w * 1.1, tint(c, -.5), o.folds, { bare: true }) })
}
/** A line that is drawn: a brow, a mouth, a seam. Pressed in the middle, no saw edge. */
const mark = (pts, w = 8, c = INK, al = 1) => { const s = curve(P(pts), false, 5), n = s.length; g.save(); g.globalAlpha *= al; g.fillStyle = c; const A = [], B = []; s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1, t = i / (n - 1), h = w / 2 * Math.min(1, .5 + 3 * t, .4 + 2.4 * (1 - t)) * (1 + .08 * Math.sin(i * .7 + p[0])); A.push([p[0] - y / d * h, p[1] + x / d * h]); B.push([p[0] + y / d * h, p[1] - x / d * h]) }); trace([...A, ...B.reverse()]); g.fill(); g.restore() }
const bend = (pts, w, c, side = -1, a = .5) => fold(pts.map((p, i) => [p[0], p[1], [.6, 1, .5][i] ?? .5]), w, tint(c, -.55), side, a)
const foot = (x, y, c, k = 1) => sh([[x - 22 * k, y + 26 * k], [x + 16 * k, y + 24 * k], [x + 50 * k, y + 8 * k], [x + 44 * k, y], [x - 24 * k, y]], c, { line: 10, size: 12, shift: [-6 * k, 8 * k] })
const legs = (x, hip, spread, w, c, fc = '#3a3748', k = 1) => {
  for (const [a, b, e] of [[-.3, -.75, -1], [.3, .85, .7]]) { limb([[x + spread * a, hip], [x + spread * b, hip * .55], [x + spread * e, 22 * k]], w, c, { w: [1.12, 1, .92], flat: true }); if (w > 30) bend([[x + spread * b + w * .5, hip * .62], [x + spread * b, hip * .56], [x + spread * b - w * .3, hip * .58]], w * .2, c); foot(x + spread * e, 0, fc, k) }
}
const dotOf = (x, y, rx, ry, c = INK) => { const p = OLD.ovals.get('d' + [x, y, rx, ry].map((v) => v.toFixed(2)).join()); if (!p) throw new Error('no dot ' + [x, y, rx, ry]); shape(P(p.pts), c, { line: 0, dry: 0, blots: 0, ...flat }) }
/** As it was: the look of an eye is who they are. Only the white is a little darker under the lid. */
const eye = (x, y, a, b = a) => {
  oval(x, y, a, b, '#e9ecdf', { ...flat, line: 9, ink: INK, inside: () => { if (a > 14) { g.save(); g.globalAlpha = .3; g.strokeStyle = '#5b6480'; g.lineWidth = b * .34; g.beginPath(); g.ellipse(x, y - b * .12, a, b, 0, .25, 2.9); g.stroke(); g.restore() } } })
  dotOf(x + a * .3, y - b * .05, a * .46, b * .5)
}
const shut = (x, y, a) => mark([[x - a, y + a * .4], [x, y - a * .3], [x + a, y + a * .35]], 10)
const grin = (x, y, w, h) => { sh([[x - w, y + h * .3, 1], [x, y], [x + w, y + h * .5, 1], [x + w * .4, y - h], [x - w * .5, y - h * .8]], '#3a2233', { ...flat, line: 8, ink: INK }); if (w > 30) for (const k of [-.45, .25]) sh([[x + w * k - 9, y + 3, 1], [x + w * k + 9, y + 4, 1], [x + w * k + 2, y - h * .4, 1]], '#d3d6cb', { ...flat, line: 6 }) }
const lamp = () => { const c = OLD.lamps.shift(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore() }
const WOOD = '#4b4552'
const torch = (x, y, len = 180, lean = 30, k = 1) => { limb([[x - lean, y - len], [x, y]], 15 * k, WOOD, { line: 8 }); sh([[x - 24 * k, y - 4], [x + 24 * k, y], [x + 16 * k, y + 26 * k], [x - 18 * k, y + 24 * k]], '#2f2a38', { line: 7 }); lamp() }
/** The lantern on its cord: the lamp itself is the old one. */
const lantern = () => lamp()
const banner = (x, y0, y1, w, c, sign) => {
  limb([[x, y0], [x + 8, y1 + 30]], 14, WOOD, { line: 8 }); limb([[x - w - 16, y1 + 10], [x + 22, y1 + 18]], 11, WOOD, { line: 7 })
  const h = (y1 - y0) * .62, mx = x - w * .5, my = y1 - h * .4
  sh([[x - w, y1], [x, y1 + 6], [x - 6, y1 - h * .5], [x + 2, y1 - h, 1], [x - w * .5, y1 - h + 30], [x - w - 14, y1 - h - 10, 1], [x - w + 4, y1 - h * .5]], c, { size: 24, way: () => -1.5, inside: () => { if (sign) mark([[mx - 30, my + 30], [mx + 26, my + 46], [mx + 8, my + 6], [mx - 22, my - 10], [mx + 4, my - 40], [mx + 30, my - 24]], 17, '#d9dccd') } })
  bend([[x - w * .76, y1 - 4], [x - w * .8, y1 - h * .4], [x - w * .72, y1 - h * .8]], 17, c); bend([[x - w * .26, y1 - h * .55], [x - w * .3, y1 - h * .8], [x - w * .22, y1 - h * .97]], 17, c)
  if (!sign) eye(mx, my, 32, 24)
}
const robe = (x, top, base, wt, wb, c, o) => {
  sh([[x - wt, top], [x, top + 18], [x + wt, top - 6], [x + wb * .7, (top + base) * .45], [x + wb, base, 1], [x + wb * .35, base + 22], [x, base - 4, 1], [x - wb * .4, base + 18], [x - wb, base - 6, 1], [x - wb * .72, (top + base) * .5]], c, o)
  const h = top - base, w = Math.max(8, wb * .13); if (wb > 60) { bend([[x - wb * .28, base + h * .5], [x - wb * .4, base + h * .25], [x - wb * .42, base + 14]], w, c); bend([[x + wb * .2, base + h * .42], [x + wb * .32, base + h * .2], [x + wb * .36, base + 20]], w, c) }
}
/** Hair and fur. */
const locks = (pts, c, way, o = {}) => hairOf(P(pts), c, way, { len: 90, wide: 17, shade: tint(c, -.45), light: tint(c, .34), line: 10, ends: 9, ...o })
const pelted = (pts, c, way, o = {}) => sh(pts, c, { strokes: false, inside: (b) => pelt(b, rich(c), way, { size: o.size ?? 40, part: .22, root: .55, dark: tint(rich(c), -.4), light: tint(rich(c), .24), ...o }), ...o })
const from = (x, y, turn = 0) => (u, v) => Math.atan2(v - y, u - x) + turn
const about = (x, y) => (u, v) => Math.atan2(v - y, u - x) + 1.57
const face = (f, c, k = .8) => facePlanes(f, c, tint(c, -.42), k)
const calmSkin = { tone: .06, size: 24, calm: .2 }

const WALK = {}
WALK.giant = (c = '#5d6b7c') => {
  const S = '#8f9a9c'
  legs(0, 330, 130, 62, '#4a4f63', '#343242', 2)
  robe(0, 760, 250, 130, 230, c, { size: 26 })
  oval(46, 900, 128, 150, S, calmSkin); face({ l: -80, r: 172, top: 1040, chin: 762, eyes: [[64, 935], [146, 920]], nose: [118, 890], mouth: [98, 848] }, S)
  eye(64, 935, 40, 46); eye(146, 920, 22, 26); mark([[10, 994], [70, 1006], [112, 978]], 15); grin(98, 848, 56, 34)
  oval(-60, 912, 30, 44, S, calmSkin); mark([[-52, 936], [-72, 916], [-56, 890]], 9, tint(S, -.5), .7)
  for (let i = 0; i < 5; i++) oval(-70 + i * 44, 738 - Math.sin(i * .8) * 62, 25, 25, '#c9cbbd', { line: 8, size: 12 })
  arm([[-76, 686], [-170, 520], [-120, 356]], 56, c, { folds: -1, w: [1.1, 1.05, .95] }); oval(-118, 340, 34, 40, S, { ...calmSkin, line: 9 })
  limb([[262, 20], [248, 1040]], 18, WOOD, { line: 9 }); arm([[86, 676], [190, 560], [250, 640]], 56, c, { folds: 1, w: [1.1, 1, .95] }); oval(252, 650, 38, 34, S, { ...calmSkin, line: 9 }); for (const y of [642, 658]) mark([[238, y - 4], [262, y]], 6, tint(S, -.55), .8)
  limb([[248, 1036], [330, 1070], [350, 1010]], 12, WOOD, { line: 8 }); lantern()
}
WALK.neck = () => {
  const S = '#cfd3cc', R = '#6a5a7e', H = '#2b2838'
  foot(-40, 0, '#343242'); foot(60, 0, '#343242')
  limb([[0, 352], [-60, 470], [-130, 600], [-90, 730], [20, 760], [90, 700], [130, 640]], 32, S, { ...calmSkin, size: 12, line: 9 })
  robe(0, 380, 26, 74, 130, R, {}); mark([[-34, 392], [4, 352], [34, 390]], 9, tint(R, -.45), .8)
  sh([[-84, 250], [88, 244], [84, 190], [-88, 196]], '#a9b0b4', { line: 9, way: () => 0 }); mark([[-70, 214], [0, 219], [76, 210]], 7, '#6d7580', .8)
  oval(160, 620, 72, 80, S, { ...calmSkin, line: 9 })
  locks([[84, 640], [96, 716], [170, 738], [236, 690], [242, 626], [206, 672], [150, 684], [112, 646], [92, 570]], H, combed(158, 640, 96), { len: 70, wide: 13, ends: 0 })
  face({ l: 106, r: 226, top: 676, chin: 544, eyes: [[150, 628], [202, 624]], nose: [186, 600], mouth: [186, 570] }, S, .6)
  locks(round(100, 724, 42, 34), H, about(100, 724), { len: 44, wide: 11, ends: 5 }); mark([[78, 750], [128, 726]], 10, '#d9dccd')
  shut(150, 628, 17); shut(202, 624, 13); mark([[168, 576], [188, 566], [206, 578]], 9)
  arm([[34, 344], [130, 270], [190, 300]], 36, R, { folds: 1, w: [1.1, 1.05, .9] }); limb([[170, 280], [290, 390]], 11, WOOD, { line: 7 }); lantern()
}
WALK.umbrella = (c = '#64557a') => {
  const S = '#b9b4ac'
  sh([[-60, 62], [46, 66], [56, 40], [-66, 34]], '#5b5566', { line: 10 }); limb([[-30, 38], [-36, 11]], 20, '#4b4552', { flat: true, line: 8 }); limb([[24, 40], [28, 11]], 20, '#4b4552', { flat: true, line: 8 })
  limb([[0, 250], [18, 140], [-8, 58]], 34, S, { size: 13 }); mark([[-26, 74], [-4, 88], [22, 72]], 9, '#4a3a5a')
  limb([[-90, 280], [-170, 330], [-190, 400]], 16, S, { line: 9 }); limb([[92, 300], [180, 280], [196, 220]], 16, S, { line: 9 })
  sh([[-150, 230], [-96, 320], [-40, 430], [6, 520, 1], [56, 420], [110, 320], [164, 244, 1], [104, 262], [64, 214, 1], [10, 252], [-40, 210, 1], [-86, 248]], c, { size: 24, way: from(6, 560), inside: () => { for (const x of [-96, -40, 30, 92]) mark([[6, 505], [x * .7, 370], [x, 230]], 8, '#2f2a44') } })
  eye(36, 340, 42, 48); grin(48, 276, 42, 24)
  sh([[20, 250], [60, 232], [86, 178], [58, 160], [30, 200]], '#a5566a', { line: 8, shade: '#6f3a4c', size: 14 }); mark([[42, 238], [58, 206], [62, 182]], 6, '#6f3a4c', .8)
}
WALK.lanternwalk = () => {
  const x = 6, y = 236, rx = 98, ry = 124
  legs(0, 130, 70, 22, '#b9b4ac'); limb([[-70, 236], [-150, 190], [-170, 240]], 16, WOOD, { line: 9 }); limb([[84, 246], [160, 290], [150, 350]], 16, WOOD, { line: 9 })
  sh(round(x, y, rx, ry), '#e99a3c', { shade: '#b8572a', tone: .07, size: 24, ink: '#4a2020', way: () => 0, inside: () => { for (const [k, a] of [[1.25, .3], [1, .45], [.78, .5]]) { g.globalAlpha = a; g.fillStyle = '#ffd57c'; g.beginPath(); g.ellipse(x - rx * .2, y, rx * .62 * k, ry * .62 * k, 0, 0, 7); g.fill() } g.globalAlpha = 1; for (const v of [-.5, 0, .5]) mark([[x - rx, y + v * ry + 10], [x, y + v * ry - 6], [x + rx, y + v * ry + 10]], 7, '#8a3a22') } })
  for (const s of [1, -1]) sh([[x - rx * .55, y + s * (ry - 8), 1], [x + rx * .55, y + s * (ry - 8), 1], [x + rx * .45, y + s * (ry + 12), 1], [x - rx * .45, y + s * (ry + 12), 1]], '#2f2a38', { line: 7, way: () => 0 })
  mark([[x, y + ry + 30], [x, y + ry + 8]], 8)
  eye(x - rx * .3, y + ry * .25, rx * .26); eye(x + rx * .45, y + ry * .2, rx * .2); grin(x + rx * .1, y - ry * .2, rx * .6, ry * .35)
}
WALK.kettle = (c = '#5f6e74') => {
  legs(0, 70, 44, 16, '#4a4f63', '#343242', .6)
  limb([[-62, 140], [-42, 232], [42, 234], [66, 144]], 15, '#2f2a38', { line: 7 })
  oval(0, 116, 82, 66, c, { size: 22, way: about(0, 116) }); arm([[40, 112], [112, 132], [136, 186]], 25, c, { run: 34, w: [1.3, 1, .8], flat: true })
  onto(() => { mark([[-56, 128], [-44, 152], [-24, 166]], 11, tint(c, .5), .55) })
  oval(2, 184, 30, 15, '#8b98a0', { line: 8, size: 10 }); eye(8, 122, 21); eye(58, 118, 15); grin(36, 92, 24, 14)
  oval(146, 232, 20, 17, '#dfe5e4', { line: 6, ...flat, shade: '#a9b6bc' }); oval(128, 280, 27, 24, '#dfe5e4', { line: 6, ...flat, shade: '#a9b6bc' })
}
WALK.broom = () => {
  legs(0, 120, 46, 16, '#8b8f86', '#343242', .7); limb([[-22, 236], [-120, 280], [-126, 350]], 15, '#8b8f86', { line: 8 })
  sh([[-92, 92, 1], [-44, 80], [6, 100, 1], [52, 82], [104, 100, 1], [44, 250], [30, 300], [-34, 296], [-44, 250]], '#77805f', { size: 15, tone: .2, calm: .1, way: from(0, 460), inside: () => { for (let x = -76; x <= 90; x += 24) mark([[x * .3, 280], [x * .72, 180], [x, 88]], 7, '#4c533c') } })
  limb([[0, 280], [33, 508]], 31, '#6d6478', { size: 13 }); sh([[-48, 300], [46, 296], [42, 262], [-46, 266]], '#4b4860', { line: 8, way: () => 0 }); mark([[-40, 282], [0, 285], [40, 279]], 5, '#2f2a44', .8)
  eye(0, 224, 20); eye(46, 220, 15); shut(22, 186, 18); torch(-126, 350, 40, 0, .7)
}
WALK.ogre = (c = '#54707a') => {
  legs(-10, 220, 110, 66, c, '#3a3748', 1.6)
  oval(-20, 340, 170, 170, c, { size: 26 }); bend([[-60, 330], [10, 306], [80, 326]], 18, c, 1, .4)
  arm([[-96, 424], [-220, 330], [-190, 250]], 60, c, { run: 90, w: [1.15, 1.05, .9] })
  arm([[82, 408], [200, 350], [236, 430]], 60, c, { run: 84, w: [1.15, 1.05, .9] })
  sh([[-170, 300], [140, 290], [160, 170, 1], [90, 214], [40, 160, 1], [-10, 214], [-80, 156, 1], [-120, 210], [-180, 180, 1]], '#8d8a7e', { way: () => -1.5, inside: () => { for (const [a, b] of OLD.lines.filter((l) => l.length === 2 && l[0][1] === 280 && l[1][1] === 210)) mark([a, [(a[0] + b[0]) / 2 + 5, 246], b], 17, '#4b4860') } })
  oval(60, 540, 118, 106, c, calmSkin); face({ l: -40, r: 172, top: 612, chin: 440, eyes: [[80, 540], [142, 540]], nose: [116, 520], mouth: [108, 494] }, c)
  sh([[-10, 610], [-34, 720, 1], [36, 640]], '#cfd0c0', { size: 12, way: () => 1.4 }); sh([[110, 634], [170, 722, 1], [160, 600]], '#cfd0c0', { size: 12, way: () => 1.4 })
  locks([[-70, 560], [-44, 650], [30, 660], [100, 648], [176, 590], [120, 604], [96, 570], [60, 612], [30, 576], [4, 610], [-30, 540], [-60, 480]], '#2b2838', from(36, 720), { len: 84, wide: 18 })
  mark([[46, 586], [90, 562]], 14); mark([[114, 562], [162, 584]], 14); eye(80, 540, 20); eye(142, 540, 16); grin(108, 494, 56, 28)
  for (const x of [78, 144]) sh([[x - 10, 480], [x + 10, 482], [x + 2, 520, 1]], '#cdd0c2', { ...flat, line: 9 })
  torch(240, 520, 160, 20, 1.15); oval(236, 432, 34, 32, c, { ...calmSkin, line: 9 }); for (const y of [424, 440]) mark([[222, y - 3], [246, y + 1]], 6, tint(c, -.55), .8)
}
WALK.cart = () => {
  const wheel = (x, y, R) => { oval(x, y, R, R, WOOD, { way: about(x, y), size: 16 }); oval(x, y, R - 24, R - 24, '#77717c', { line: 8, size: 20 }); for (let a = .3; a < 6.2; a += 1.047) mark([[x, y], [x + Math.cos(a) * (R - 22), y + Math.sin(a) * (R - 22)]], 14, '#2a2430'); oval(x, y, 18, 18, '#2f2a38', { line: 7 }) }
  sh([[-180, 222, 1], [210, 232, 1], [200, 180, 1], [-176, 172, 1]], '#5c5866', { way: () => 0 })
  oval(10, 390, 172, 168, '#6b6478', { size: 26, way: (x, y) => .1 - (y - 390) / 600 }); oval(66, 390, 108, 150, '#c9c6b4', { tone: .07, size: 24 })
  pattern(() => { for (let i = 0; i < 3; i++) for (let k = 0; k <= 22; k++) { const t = k / 22, a = i * 2.094 + .5 + t * 2, d = 36 + 40 * Math.pow(t, .7), w = 25 * Math.pow(1 - t, .8) + 2.5; oval(68 + Math.cos(a) * d * .74, 390 + Math.sin(a) * d * 1.05, w * .78, w, '#4a5a70', { ...flat, line: 0 }) } }, [-30, 270, 170, 510])
  for (let a = 0; a < 6.2; a += .5) oval(66 + Math.cos(a) * 93, 390 + Math.sin(a) * 132, 9, 9, '#2f2a38', { ...flat, line: 0 })
  wheel(-90, 108, 108); wheel(130, 108, 108); limb([[204, 206], [322, 154]], 20, WOOD, { line: 8 }); torch(-166, 640, 420, 0, .85); lantern()
}
WALK.frog = (c = '#5f7d68') => {
  limb([[-40, 130], [-130, 100], [-70, 30], [-120, 16]], 32, c, { w: [1.2, 1.05, .85, .9] }); limb([[20, 120], [90, 80], [80, 24], [130, 14]], 32, c, { w: [1.2, 1.05, .85, .9] })
  oval(-6, 180, 90, 112, c, { size: 24 }); oval(30, 160, 48, 72, '#b9bfa0', { line: 8, tone: .08 })
  oval(36, 302, 100, 70, c, { size: 24, tone: .11 }); oval(0, 368, 38, 38, c); oval(80, 364, 34, 34, c); eye(4, 374, 24); eye(84, 370, 21)
  mark([[-30, 290], [40, 262], [122, 302]], 12); onto(() => { for (const [x, y, k] of [[-34, 326, 9], [-14, 312, 6], [-58, 210, 11], [-66, 172, 7], [-44, 152, 6]]) soft(x, y, k * 1.5, k * 1.3, tint(c, -.45), .7) })
  arm([[22, 254], [104, 204], [170, 262]], 26, c, { run: 36, w: [1.1, 1, .9] }); limb([[156, 252], [232, 322]], 14, WOOD, { line: 7 }); oval(236, 328, 22, 22, '#d9dccd', { line: 8, size: 12 })
}
WALK.palanquin = () => {
  const bearer = (x, c) => {
    const R = '#4d5a72'
    legs(x, 170, 66, 28, c, '#343242'); robe(x, 330, 130, 52, 84, R)
    pelted(round(x + 34, 388, 66, 60), c, from(x + 110, 380), { size: 26 })
    sh([[x - 4, 420], [x - 40, 520, 1], [x + 34, 446]], c, { size: 13 }); sh([[x + 46, 442], [x + 76, 530, 1], [x + 86, 420]], c, { size: 13 }); for (const l of [[[x + 6, 436], [x - 24, 496]], [[x + 64, 440], [x + 74, 506]]]) mark(l, 13, tint(c, -.45), .7)
    sh([[x + 80, 400], [x + 140, 368, 1], [x + 82, 350]], c, { line: 9, size: 13 }); shut(x + 52, 396, 16); dotOf(x + 136, 370, 9, 8)
    arm([[x + 2, 296], [x + 48, 268]], 34, R, { run: 30, flat: true, line: 9 }); limb([[x + 46, 270], [x + 66, 280], [x + 34, 330]], 25, c, { size: 12, line: 9 })
  }
  bearer(-260, '#a9aca6'); bearer(250, '#8f938f')
  limb([[-370, 318], [380, 336]], 24, WOOD, { size: 13, w: [.9, 1] })
  sh([[-150, 600, 1], [-170, 352, 1], [160, 360, 1], [146, 604, 1]], '#4f4666', { way: () => -1.55, size: 24 })
  sh([[-108, 560, 1], [100, 566, 1], [108, 400, 1], [-116, 394, 1]], '#a9b3b0', { way: () => -1.55, tone: .08, edge: .7, inside: () => { for (let x = -84; x < 100; x += 30) mark([[x, 566], [x + 4, 390]], 6, '#5a626e') } })
  sh([[-30, 396], [-44, 470], [-16, 530], [22, 534], [46, 480], [34, 398]], '#2f2a44', { line: 0, shade: undefined, tone: .2 }); eye(-14, 486, 11); eye(24, 488, 9)
  sh([[-232, 610, 1], [-150, 630], [-60, 700], [0, 724, 1], [70, 694], [150, 632], [236, 622, 1], [190, 596], [-180, 588]], '#35445a', { way: from(0, 800), size: 20, edge: .7, inside: () => { for (let x = -180; x <= 190; x += 46) mark([[x * .25, 712], [x * .66, 648], [x, 592]], 8, '#1f2a3c') } })
  oval(0, 746, 26, 28, '#a9aca6', { size: 12 }); lantern(); lantern()
}
WALK.tengu = (c = '#47586a') => {
  const S = '#9aa6a4', D = '#2b2838'
  banner(-130, 260, 1130, 150, '#3f4f72', true)
  for (const [x0, x1] of [[-10, -90], [20, 76]]) { limb([[x1 + 6, 72], [x1 + 6, 13]], 19, WOOD, { flat: true, line: 9 }); limb([[x0, 420], [(x0 + x1) / 2 + 30, 250], [x1, 92]], 25, '#8b8f86', { w: [1.15, 1.05, .9], flat: true }); sh([[x1 - 36, 96], [x1 + 50, 100], [x1 + 48, 66], [x1 - 36, 62]], WOOD, { way: () => 0, line: 10 }) }
  locks([[-40, 650], [-190, 560], [-236, 420, 1], [-170, 470], [-176, 380, 1], [-110, 450], [-90, 390, 1], [-30, 520]], D, from(20, 740), { len: 120, wide: 26, ends: 6 })
  robe(0, 660, 380, 66, 120, c); limb([[30, 640], [44, 672], [40, 690]], 44, S, { ...calmSkin, line: 0 })
  oval(26, 738, 66, 72, S, calmSkin); face({ l: -36, r: 88, top: 800, chin: 672, eyes: [[50, 772], [78, 770]], nose: [80, 740], mouth: [68, 697] }, S, .7)
  sh([[76, 754], [200, 742], [236, 718, 1], [190, 710], [76, 720]], '#7d8f92', { size: 14, tone: .08 })
  shut(50, 772, 19); mark([[20, 802], [76, 786]], 13); mark([[50, 694], [88, 700]], 9)
  sh([[0, 796], [6, 852], [56, 846], [62, 798]], D, { size: 14 })
  locks([[-30, 730], [-66, 700], [-40, 670], [-58, 640, 1], [6, 662], [20, 690]], '#d5d8cb', from(30, 760), { len: 56, wide: 12, ends: 2, shade: '#8d8c9c', light: '#e6e6da' })
  arm([[14, 632], [120, 540], [176, 610]], 32, c, { folds: 1, w: [1.2, 1.05, .9] }); torch(184, 700, 120, 6, .8); oval(178, 612, 24, 26, S, { ...calmSkin, line: 9 })
}
WALK.cat = (c = '#8d8a94') => {
  const B = '#d5d8cb', down = from(30, 460)
  limb([[-50, 146], [-150, 190], [-140, 310], [-190, 370]], 27, c, { w: [1, 1.05, 1.05, .8], size: 14 }); limb([[-50, 124], [-190, 100], [-240, 200], [-200, 260]], 27, c, { w: [1, 1.05, 1.05, .8], size: 14 })
  limb([[-10, 130], [-50, 70], [-40, 20]], 36, c); foot(-40, 0, c); limb([[30, 140], [110, 130], [130, 70]], 36, c, { w: [1.1, 1, .8] }); oval(146, 56, 28, 20, c)
  pelted(round(0, 210, 70, 112), c, () => -1.5); sh(round(20, 200, 34, 70), B, { line: 0, tone: .1, way: () => -1.5 })
  arm([[36, 292], [120, 268], [150, 340]], 26, c, { run: 34, w: [1.1, 1, .85] })
  arm([[-28, 272], [-100, 230], [-96, 180]], 26, c, { run: 46, w: [1.3, 1, .85] })
  pelted(round(30, 356, 82, 68), c, from(56, 350), { size: 32 }); for (const [p, q] of [[[[-44, 380], [-40, 468, 1], [14, 418]], [[-28, 402], [-32, 440]]], [[[54, 420], [118, 460, 1], [108, 376]], [[90, 408], [106, 436]]]]) { sh(p, c, { size: 13 }); mark(q, 16, tint(c, -.4), .6) }
  shut(16, 364, 19); shut(78, 356, 15); grin(56, 334, 24, 16); for (const s of [1, -1]) mark([[50 + s * 30, 340], [50 + s * 104, 338 + s * 6]], 6)
  sh([[150, 340], [110, 440], [160, 470], [220, 456], [246, 396]], '#c9ccbd', { tone: .08, way: from(150, 340), inside: () => { for (const p of [[118, 432], [160, 464], [212, 450], [240, 400]]) mark([[150, 340], p], 7) } })
}
WALK.wall = () => {
  const S = '#8e948f'
  banner(-150, 200, 830, 140, '#5b4c6e', false); legs(0, 120, 100, 40, '#8b8f86', '#3a3748', 1.2)
  sh([[-170, 590, 1], [-40, 612], [164, 596, 1], [182, 350], [172, 92, 1], [0, 76], [-178, 96, 1], [-160, 340]], S, { size: 26, tone: .11, calm: .2, way: (x, y) => .5 + Math.sin(x * .013 + y * .02) * .7, inside: () => { mark([[-170, 250], [0, 244], [180, 236]], 9, '#565c5e'); mark([[60, 594], [30, 520], [56, 480], [40, 430]], 9); mark([[31, 516], [6, 500]], 6); for (let x = -130; x < 170; x += 74) mark([[x, 240], [x + 6, 88]], 8, '#565c5e') } })
  shut(-20, 420, 36); shut(110, 414, 30); mark([[10, 332], [60, 346], [104, 330]], 13)
  for (const o of OLD.ovals.values()) if (o.c === '#5f7a5c') sh(o.pts, o.c, { line: 7, size: 10 })
  arm([[-124, 344], [-236, 250], [-210, 180]], 32, S, { run: 56, w: [1.4, 1, .9] }); arm([[130, 320], [232, 380], [240, 452]], 32, S, { run: 56, w: [1.4, 1, .9] }); torch(246, 490, 80, 10, .8)
}
WALK.sandal = () => {
  const S = '#b9b4ac'
  legs(0, 56, 30, 13, S, '#343242', .45); limb([[-38, 110], [-96, 140], [-90, 188]], 12, S, { line: 8 }); limb([[44, 108], [100, 90], [118, 128]], 12, S, { line: 8 })
  oval(0, 126, 56, 96, '#8a8f6c', { size: 14, tone: .2, way: () => .1, inside: () => { for (let y = 46; y < 220; y += 20) mark([[-56, y], [0, y - 9], [56, y + 3]], 6, '#545a40') } }); limb([[-36, 190], [16, 148], [48, 182]], 14, '#4a5a70', { line: 7 })
  eye(14, 116, 28, 32); grin(20, 74, 24, 14)
}
WALK.moss = (c = '#5a7064') => {
  foot(-130, 0, '#343242', 1.6); foot(110, 0, '#343242', 1.6)
  const b = [[-230, 120], [-250, 300], [-150, 450], [20, 490], [180, 420], [250, 260], [220, 100], [90, 40], [-110, 44]], way = (x, y) => Math.atan2(y - 560, x - 60)
  for (const [x, y] of [[-120, 446], [-30, 486], [70, 476]]) limb([[x, y - 16], [x + 4, y + 30], [x + 10, y + 70]], 9, '#3f5238', { line: 5 })
  pelted(b, c, way, { size: 62, line: 11, part: .2, root: .68 }); tufts(P(b), 44, 40, 13, lineFor(c)); tufts(P(b), 40, 26, 13, tint(c, -.1))
  for (const [x, y] of [[-120, 446], [-30, 486], [70, 476]]) for (const s of [-1, 1]) oval(x + 10 + s * 24, y + 76, 26, 13, '#7f9468', { line: 7, size: 9 })
  eye(80, 318, 22); eye(166, 306, 17); mark([[86, 250], [130, 234], [176, 252]], 10); sh([[50, 270], [64, 208, 1], [92, 260]], '#d3d6cb', { ...flat, shade: '#a9b0a8', shift: [-6, 5], line: 7 })
  arm([[168, 214], [260, 140], [300, 180]], 44, c, { run: 70, w: [1.3, 1, .9] }); torch(306, 300, 130, 6, .9)
}
WALK.snail = () => {
  const S = '#8a9a9a'
  for (const [x, h] of [[120, 250], [184, 232]]) limb([[x - 8, 130], [x, h]], 15, S, { line: 9 })
  sh([[-200, 0, 1], [-90, 44], [60, 52], [96, 140], [150, 170], [186, 120], [178, 40], [120, 0, 1]], S, { ...calmSkin, tone: .1 })
  oval(-40, 160, 124, 118, '#5b5872', { size: 26, way: about(-40, 160) }); mark([[-40, 160], [-10, 182], [-44, 208], [-86, 178], [-72, 116], [-6, 98], [46, 150], [30, 232], [-44, 266], [-120, 232]], 13)
  sh([[-104, 262, 1], [20, 268, 1], [14, 346, 1], [-94, 342, 1]], '#a9aca6', { tone: .09 }); sh([[-134, 340, 1], [-40, 412, 1], [54, 346, 1]], '#35445a', { way: from(-40, 460), size: 16 })
  dotOf(-40, 304, 22, 26, '#ffc25a'); mark([[-64, 304], [-16, 304]], 6); mark([[-40, 276], [-40, 332]], 6)
  for (const [x, h] of [[120, 250], [184, 232]]) eye(x, h + 14, 22)
  mark([[140, 92], [164, 80], [180, 96]], 9)
}
WALK.badger = (c = '#7a7380') => {
  const D = '#2f2a38'
  legs(0, 110, 80, 36, '#4a4652')
  limb([[-74, 190], [-220, 160], [-230, 300]], 62, c, { w: [.8, 1, 1], size: 18, tone: .2 }); onto(() => { for (const y of [210, 262]) mark([[-262, y], [-228, y + 8], [-192, y + 10]], 24, D) })
  pelted(round(0, 214, 134, 128), c, (x, y) => Math.atan2(y - 400, x - 10)); sh(round(34, 194, 88, 90), '#c9c6b4', { line: 8, tone: .08, way: () => -1.4 }); mark([[40, 180], [30, 194], [46, 204], [56, 188]], 9)
  pelted(round(40, 390, 90, 76), c, from(66, 370), { size: 32 }); sh([[-44, 434], [-26, 500, 1], [20, 456]], D); sh([[70, 462], [118, 496, 1], [120, 430]], D)
  oval(14, 396, 34, 24, D, { line: 0, size: 12 }); oval(84, 394, 30, 22, D, { line: 0, size: 12 }); eye(20, 398, 13); eye(82, 396, 12)
  oval(66, 352, 46, 30, '#c9c6b4', { line: 8, tone: .07 }); dotOf(76, 366, 14, 10); mark([[46, 342], [68, 330], [94, 344]], 7)
  sh([[-60, 462], [-10, 514], [90, 508], [128, 464], [40, 486]], '#77805f', { line: 9, way: from(30, 560) })
  arm([[-82, 288], [-30, 190], [30, 214]], 40, c, { run: 60, w: [1.25, 1.05, .9], tone: .18 }); arm([[74, 256], [186, 290], [168, 210]], 40, c, { run: 52, w: [1.25, 1.05, .9], tone: .18 })
}
WALK.screen = () => {
  const S = '#8b8f86', W = { way: () => -1.55, tone: .09, size: 24 }
  legs(0, 130, 76, 20, S, '#343242', .8); limb([[138, 300], [220, 280], [216, 340]], 14, S, { line: 9 })
  sh([[-150, 500, 1], [-48, 530, 1], [-44, 112, 1], [-146, 92, 1]], '#a9b0aa', W); sh([[-48, 530, 1], [62, 494, 1], [62, 100, 1], [-44, 112, 1]], '#868f8e', W); sh([[62, 494, 1], [156, 522, 1], [152, 96, 1], [62, 100, 1]], '#a9b0aa', W)
  for (const y of [220, 330, 430]) { mark([[-148, y - 10], [-46, y + 8]], 8); mark([[-46, y + 8], [62, y - 8]], 8); mark([[62, y - 8], [154, y + 6]], 8) }
  eye(-96, 382, 26, 20); eye(10, 388, 30, 34); eye(108, 270, 22, 16); shut(-94, 276, 20); shut(108, 380, 18); grin(8, 270, 40, 24); lantern()
}
WALK.imp = (c = '#4d6478') => {
  const S = '#c4c8bc'
  legs(0, 100, 62, 23, '#b9bcb0', '#343242', .75); robe(0, 220, 80, 36, 70, c)
  arm([[-16, 186], [-100, 200], [-130, 150]], 20, c, { run: 34, w: [1.4, 1.1, .9] }); arm([[14, 186], [110, 210], [140, 280]], 20, c, { run: 34, w: [1.4, 1.1, .9] })
  sh([[16, 356], [26, 440, 1], [52, 356]], '#d9dccd', { line: 9, size: 10 }); oval(20, 292, 88, 82, S, calmSkin); face({ l: -30, r: 106, top: 364, chin: 214, eyes: [[34, 302], [88, 298]], nose: [68, 282], mouth: [60, 260] }, S, .7)
  locks([[-68, 300], [-46, 372], [20, 380], [-20, 340], [-40, 280]], '#2f2a44', (x, y) => Math.atan2(y - 292, x - 24) + 1.45, { len: 70, wide: 14, ends: 2 })
  eye(34, 302, 19); eye(88, 298, 14); grin(60, 260, 34, 22); torch(146, 360, 110, 10, .75)
}
WALK.drift = () => {
  const R = '#b7c2c8', S = '#dfe3dc', H = '#2b3048'
  sh([[-30, 520], [50, 510], [88, 380], [70, 230], [30, 130], [-40, 60], [-150, 30, 1], [-90, 90], [-190, 100, 1], [-104, 160], [-76, 300], [-80, 440]], R, { shade: '#8595a8', size: 24, tone: .1, way: (x, y) => (y > 260 ? -1.6 : -2.1 + (y - 60) * .002) })
  bend([[30, 380], [26, 260], [-30, 130]], 22, R, -1, .34); bend([[-30, 330], [-44, 210], [-90, 120]], 19, R, -1, .34)
  oval(30, 586, 62, 74, S, calmSkin); face({ l: -14, r: 90, top: 640, chin: 520, eyes: [[32, 588], [76, 584]], nose: [62, 566], mouth: [58, 545] }, S, .55)
  locks([[-20, 640], [30, 678], [96, 644], [104, 580, 1], [74, 626], [20, 632], [-6, 590], [-20, 470], [-70, 340, 1], [-70, 480], [-60, 590]], H, (x, y) => (y > 600 && x > -10 ? Math.atan2(y - 720, x - 10) : -1.62), { len: 130, wide: 17 })
  shut(32, 588, 13); shut(76, 584, 10); mark([[52, 546], [66, 544]], 9)
  arm([[14, 462], [110, 400], [170, 430]], 34, R, { folds: 1, w: [1.2, 1.1, .9] }); lantern()
}
WALK.fish = (c = '#5a7280') => {
  legs(0, 130, 56, 21, '#8b8f86', '#343242', .8)
  sh([[-40, 130], [-150, 60, 1], [-120, 150], [-170, 220, 1], [-60, 200]], '#3f5668', { way: from(-20, 160), size: 13, tone: .2 })
  oval(0, 244, 88, 140, c, { size: 22, way: () => 1.2, inside: () => { for (let y = 140; y < 330; y += 34) for (let x = -70; x < 30; x += 40) mark([[x - 14, y + 10], [x + 4, y - 8], [x + 18, y + 12]], 7, '#35485a') } })
  eye(50, 308, 30); mark([[56, 246], [96, 250], [112, 270]], 12); mark([[86, 230], [134, 206], [130, 180]], 8)
  limb([[-190, 410], [200, 480]], 13, WOOD, { line: 8 }); lantern(); lantern()
  arm([[-22, 236], [60, 260], [30, 436]], 20, c, { run: 44, w: [1.4, 1.1, .9] })
}

/** Paints walker `i` over the old drawing `old`: twice the size of the sheet, so the brush keeps its edge when it is made small. */
function paintWalker(name, i, k, mid, base_, one, col, old) {
  const c = document.createElement('canvas'); c.width = c.height = one * 2; g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, -k, mid * 2, base_ * 2)
  base = rng(101 + i * 71); jit = rng(9001 + i * 13); LAYER = 'walker' + i; OLD = { ...old, lamps: [...old.lamps] }
  WALK[name](col); if (OLD.lamps.length) throw new Error(name + ': lamps left ' + OLD.lamps.length)
  const o = document.createElement('canvas'); o.width = o.height = one; const x = o.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, one, one); return o
}
