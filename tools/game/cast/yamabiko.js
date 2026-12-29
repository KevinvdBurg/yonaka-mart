// Yamabiko: the mountain come to visit. Huge, shy, mossy, fern-grown, twig antlers, a small worried face and big folded hands.
RIG = { neck: [-40, 890], shoulderL: [-420, 820], shoulderR: [390, 830], walk: 'step', hand: [-10, 500] }
WOVEN = false
const F = '#7f9670', FS = '#4b6659', FD = '#3c5349', FL = '#b3bf86', SKN = '#e6cfa6', SKNS = '#b08f70', TW = '#a07850', TWS = '#694a35', GR = '#86a44e', GRS = '#4f7440', HD = '#d3bb94', HDS = '#9a7c62', LN = '#2f3f38'
// the coat has its own brush (pelt); the arms grow out of the shoulders and the coat runs on over them
painted({ tone: .07, joints: [[-430, 850, 120], [410, 850, 120]], melt: { armL: [[-405, 890], [-445, 730]], armR: [[395, 890], [435, 730]] } })
const way = (x, y) => -1.57 + x * .0011 + Math.sin(y * .011 + x * .006) * .16
const fern = (x, y, a, len, curl) => {
  const pts = []
  for (let i = 0; i <= 6; i++) { const u = i / 6, t = a + curl * u * u; pts.push(i ? [pts[i - 1][0] + Math.sin(t) * len / 6, pts[i - 1][1] + Math.cos(t) * len / 6] : [x, y]) }
  stroke(pts, 11, LN, { in: .02, out: .5 })
  for (let i = 1; i < 7; i++) for (const s of [-1, 1]) {
    const [px, py] = pts[i], t = a + curl * (i / 6) ** 2 + s * 1.05, l = len * .3 * (1 - i / 8.5), tip = [px + Math.sin(t) * l, py + Math.cos(t) * l], n = [Math.cos(t) * l * .22, -Math.sin(t) * l * .22]
    shape([[px, py, 1, 1], [(px + tip[0]) / 2 + n[0], (py + tip[1]) / 2 + n[1]], [...tip, 1, 1], [(px + tip[0]) / 2 - n[0], (py + tip[1]) / 2 - n[1]]], s > 0 ? GR : '#9ab85c', { shade: GRS, line: 5, dry: 0, blots: 0, inset: 1, shift: [-5, 5] })
  }
  stroke(pts, 5, '#c0cf82', { in: .02, out: .5 })
}
const moss = (x, y, k, n) => { g.save(); for (let i = 0; i < n; i++) { const a = r(0, 6.3), d = Math.sqrt(base()) * k * .74; dot(x + Math.cos(a) * d, y + Math.sin(a) * d * .6, r(9, 19), r(7, 14), ['#6f9145', '#8fae52', '#a9c266', '#7c9c4a'][Math.min(3, Math.floor(i / n * 4))]) } g.restore() }
const flower = (x, y, k, c = '#fdf4e2') => { for (let i = 0; i < 5; i++) dot(x + Math.cos(i * 1.257 + .3) * k, y + Math.sin(i * 1.257 + .3) * k, k * .72, k * .72, c); dot(x, y, k * .5, k * .5, '#e3a63c') }
const cap = (x, y, k) => { shape([[x - 7 * k, y - 12 * k], [x - 6 * k, y + 14 * k], [x + 6 * k, y + 14 * k], [x + 8 * k, y - 12 * k]], '#f0e2c4', { shade: '#c0a585', line: 5, dry: 0, blots: 0 }); shape([[x - 26 * k, y + 10 * k], [x - 16 * k, y + 32 * k], [x + 6 * k, y + 38 * k], [x + 26 * k, y + 12 * k], [x, y + 5 * k]], '#cf5a40', { shade: '#93352f', shift: [-5, 5], line: 6, dry: 0, blots: 0 }); dot(x - 9 * k, y + 22 * k, 4 * k, 3 * k, '#fbe6cf'); dot(x + 8 * k, y + 27 * k, 3 * k, 2.4 * k, '#fbe6cf') }
const MOUND = [[-60, 1205], [120, 1190], [280, 1086], [400, 930], [500, 740], [580, 500], [596, 280], [548, 100], [430, 48], [250, 62], [80, 40], [-120, 58], [-320, 40], [-490, 60], [-594, 140], [-622, 330], [-584, 560], [-494, 790], [-374, 990], [-220, 1140]]
/** Soft clumps along an edge, so the outline is fur and not a rind. None hangs through the floor (y = 0). */
const fringe = (pts, n, size, cols, from = 0, to = 1) => { const s = curve(pts, true, 6), cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length
  for (let i = 0; i < n; i++) { const [x, y] = s[Math.floor((from + (to - from) * (i + r(-.3, .3)) / n + 1) % 1 * s.length)], ox = x - cx, oy = y - cy, d = Math.hypot(ox, oy) || 1, a = Math.atan2(oy / d * .95 - .5, ox / d * 1.1), long = size * r(.7, 1.6), l = Math.sin(a) < 0 ? Math.min(long, Math.max(20, (y - 8) / -Math.sin(a) / .55)) : long, w = size * r(.22, .36), k = size * r(-.3, .3), c = Math.cos(a), q = Math.sin(a), X = x - c * l * .45, Y = y - q * l * .45, P = (u, v) => [X + c * u - q * v, Y + q * u + c * v]
    const c0 = cols[i % cols.length]; shape([P(0, w * .8), P(l * .5, w + k * .35), [...P(l, k), 1, 1], P(l * .5, -w + k * .35), P(0, -w * .8)], c0, { shade: tint(c0, -.22), shift: [-5, 5], line: 5, dry: 0, blots: 0, inset: 1, strokes: false }) } }
L.tail = () => { fern(-430, 870, -1.2, 250, -1); fern(430, 800, 1.1, 236, 1.1); fern(300, 1050, .5, 230, .9); fern(-300, 1040, -.6, 200, -.8) }
L.legs = () => { g.save(); g.translate(0, 3); /* the loose line lies lower than the old one did */ for (const [x, w] of [[-270, 150], [260, 165]]) {
  const p = [[x - w, 100], [x, 136], [x + w, 102], [x + w + 26, 30], [x + w - 30, 0], [x - w + 24, 2], [x - w - 24, 30]]
  shape(p, FD, { shade: '#2b3d38', line: 10, dry: 0, strokes: false, inside: (b) => pelt(b, '#587160', way, { size: 30, part: .25 }) })
  for (const k of [-.56, 0, .56]) shape([[x + k * w - 34, 8], [x + k * w - 26, 38], [x + k * w + 4, 50], [x + k * w + 32, 36], [x + k * w + 36, 6], [x + k * w, -2]], HD, { shade: HDS, line: 6.6, dry: 0, blots: 2, shift: [-8, 8] })
} g.restore() }
L.body = () => {
  fringe(MOUND, 74, 62, ['#5f7a68', F, '#6d8a70'])
  shape(MOUND, F, { shade: FS, shift: [-80, 60], line: 0, dry: 0, blots: 40, strokes: false, inside: (b) => {
    pelt(b, (x, y) => blend(blend(F, '#6b8b78', Math.max(0, Math.min(1, (500 - y) / 700))), '#a8b06c', Math.max(0, Math.min(.6, (y - 700) / 700 + Math.sin(x * .01) * .2))), way, { size: 62, part: .22, root: .55, light: undefined })
    // the shade of the mountain, coming up from its foot
    const q = g.createLinearGradient(0, 40, 0, 520); q.addColorStop(0, '#38545ac0'); q.addColorStop(1, '#38545a00'); g.fillStyle = q; g.fillRect(-640, 30, 1280, 500)
  } })
  moss(-452, 640, 84, 30); moss(-500, 250, 70, 24); moss(452, 600, 80, 28); moss(410, 200, 64, 22); moss(-190, 1080, 70, 20); moss(230, 980, 56, 18); moss(-40, 170, 90, 22)
  flower(-470, 664, 9); flower(-430, 640, 7); flower(-505, 270, 8); flower(470, 612, 9); flower(436, 586, 7); flower(-70, 184, 8, '#f3c9c0'); flower(-20, 168, 7, '#f3c9c0'); flower(20, 186, 6, '#f3c9c0')
  cap(-452, 452, 1.15); cap(-412, 436, .8); cap(478, 372, 1.2); cap(330, 138, .95)
}
const arm = (s) => {
  const f = (p) => { const q = p.map(([x, y, ...z]) => [s * x, y, ...z]); return s > 0 ? q : q.reverse() }
  const p = f([[380, 886], [470, 830], [526, 690], [544, 540], [500, 400], [380, 326], [230, 330], [210, 440], [250, 520], [330, 530], [356, 640], [316, 790]])
  fringe(p, 26, 52, ['#6d8a70', '#5f7a68'], s > 0 ? .02 : .4, s > 0 ? .6 : .98)
  shape(p, '#8aa078', { shade: FS, shift: [-40, 34], line: 9, dry: 0, strokes: false, inside: (b) => pelt(b, (x, y) => blend('#8ea47a', '#6f8c70', Math.max(0, Math.min(1, (640 - y) / 330))), (x, y) => y > 520 ? -1.57 + s * .1 : -1.57 - s * (1.25 * Math.min(1, (520 - y) / 130)), { size: 52, part: .24, root: .5 }) })
}
/** A great soft hand laid over the other: a round back, three thick fingers, a chubby thumb. The coat of the arm runs on over the wrist and the back of it, and thins out over the fingers; only their tips are bare, brown as bark. */
const PAW = '#93906a', PAWS = '#55573f', PAWL = '#34443a'
const big = (s, y0) => {
  const f = (p) => { const q = p.map(([x, y, ...z]) => [s * x, y, ...z]); return s > 0 ? q : q.reverse() }, D = (l) => l.map(([x, y, X, Y, a, b, c = 0]) => [s * x, y0 + y, s * X, y0 + Y, a, b, s * c])
  const palm = f([[290, y0 + 90], [190, y0 + 112], [104, y0 + 92], [76, y0 + 18], [100, y0 - 56], [180, y0 - 76], [286, y0 - 52]])
  handOf(D([[110, 62, 14, 60, 60, 56, 4], [104, 14, 0, 8, 62, 58, 2], [114, -34, 24, -42, 58, 52, -2]]), palm, PAW, { shade: PAWS, line: 5, ink: PAWL, glow: null })
  const falls = s > 0 ? Math.PI : 0, hair = (x, y) => { const u = Math.abs(x), k = Math.max(0, Math.min(1, (300 - u) / 190)); return blend('#74906f', '#8f8f64', k) }
  // where one bit of coat runs out over another the edge is torn, never cut
  const torn = (x, from, to, deep) => { const n = 9, out = []; for (let i = 0; i <= n; i++) out.push([x + (i % 2 ? deep : -deep) * r(.5, 1.1), y0 + from + (to - from) * i / n, 1, 1]); return out }
  const coat = (pts, size, bow = 0) => { g.save(); trace(curve(f(pts), true)); g.clip(); pelt(bbox(f(pts)), hair, (x, y) => falls + s * (.12 - (y - y0) * .0016 + bow), { size, part: .24, root: .5, lit: (x, y) => .38 + (y - y0) / 260 }); g.restore() }
  // over the fingers it is short, and stays on them
  onto(() => { coat([...torn(318, -90, 130, 20), [150, y0 + 130], ...torn(84, 96, -64, 17), [150, y0 - 96]], 27) })
  // the furrows between the fingers, and light on the bare tips
  for (const y of [36, -13]) stroke([[s * 112, y0 + y, .1], [s * 74, y0 + y + 1, 1], [s * 40, y0 + y - 1, .7]], 6, PAWL)
  onto(() => { for (const [x, y] of [[22, 66], [10, 14], [32, -36]]) { soft(s * x, y0 + y - 6, 30, 26, '#6b4f36', .55); soft(s * x + 4, y0 + y + 10, 15, 9, '#d8c794', .5) } })
  // the thumb on top, with its own bit of coat
  shape(f([[196, y0 + 102], [150, y0 + 134], [100, y0 + 146], [72, y0 + 128], [80, y0 + 100], [118, y0 + 86], [160, y0 + 58], [196, y0 + 66]]), PAW, { shade: PAWS, shift: [-7, 7], line: 6, ink: PAWL, dry: 0, blots: 1, inset: 2, inside: () => { soft(s * 82, y0 + 120, 26, 24, '#6b4f36', .55); soft(s * 88, y0 + 132, 14, 8, '#d8c794', .5) } })
  onto(() => coat([[240, y0 + 120], [150, y0 + 134], [122, y0 + 112], [134, y0 + 82], [176, y0 + 50], [240, y0 + 50]], 22, .25))
  // and the seam at the wrist: long clumps from the arm down on to the hand, no edge under them
  const seam = f([...torn(352, -58, 92, 34), [282, y0 + 104], ...torn(206, 98, -58, 24), [282, y0 - 66]])
  g.save(); trace(curve(seam, true)); g.clip(); pelt(bbox(seam), (x) => blend('#6f8c70', '#8a9068', Math.max(0, Math.min(1, (330 - Math.abs(x)) / 130))), (x, y) => falls + s * (.1 + Math.max(0, Math.abs(x) - 290) * .006), { size: 42, part: .24, root: .5, lit: (x, y) => .34 + (y - y0) / 300 }); g.restore()
  // the line comes back under the hand, heavy where it is dark, and a hair of it above
  stroke([[s * 104, y0 - 58, .5], [s * 180, y0 - 78, 1.1], [s * 262, y0 - 62, .9], [s * 318, y0 - 60, .1]], 9, PAWL); stroke([[s * 214, y0 + 108, .1], [s * 262, y0 + 98, .7], [s * 300, y0 + 90, .1]], 5, PAWL)
}
L.armL = () => { arm(-1); big(-1, 418) }
L.armR = () => { arm(1); big(1, 386) }
const tilt = (f) => () => { g.save(); g.translate(-40, 890); g.rotate(.05); g.translate(40, -890); f(); g.restore() }
L.head = tilt(() => {
  const ruff = [[-300, 980], [-214, 1112], [-60, 1156], [104, 1118], [210, 1010], [226, 890], [166, 780], [44, 726], [-94, 722], [-220, 776], [-298, 870]]
  fringe(ruff, 34, 58, ['#c6cd98', FL, '#9fb07c'])
  shape(ruff, FL, { shade: F, shift: [-26, 26], line: 0, dry: 0, strokes: false, inside: (b) => pelt(b, '#bcc78e', (x, y) => Math.atan2(y - 910, x + 40), { size: 44, part: .2, root: .55 }) })
  const f = [[-196, 960], [-140, 1022], [-62, 1010], [-40, 998], [-18, 1012], [72, 1026], [128, 964], [122, 876], [58, 800], [-42, 776], [-136, 800], [-194, 878]]
  shape(f, SKN, { shade: SKNS, shift: [-18, 16], line: 8, dry: 0, blots: 0, skin: true })
  facePlanes({ l: -196, r: 128, top: 1000, chin: 780, eyes: [[-112, 926], [34, 930]], nose: [-42, 896], mouth: [-38, 836] }, SKN, SKNS, .8)
  onto(() => { soft(-74, 930, 96, 80, '#fdebc6', .6); blush(-146, 870, 42, 30, '#e0654a', .55); blush(76, 874, 40, 30, '#e0654a', .52); soft(-40, 1010, 170, 34, '#7d6a50', .4) })
  // a nose like a river pebble
  shape([[-78, 906], [-44, 930], [-4, 908], [-12, 876], [-40, 864], [-68, 878]], '#b8806c', { shade: '#7f5450', line: 6.6, dry: 0, shift: [-9, 8] }); onto(() => soft(-52, 912, 14, 9, '#ffe9d2', .85))
})
const EYE = [[-112, 926], [34, 930]]
const brows = (k) => EYE.forEach(([x, y], i) => { const s = i ? 1 : -1; for (const [q, w] of [[0, 17], [9, 9]]) stroke([[x - s * 36, y + 64 + k + q, .6], [x, y + 52 + k + q, 1.1], [x + s * 40, y + 26 + k + q * .4, .3]], w, q ? '#9fb07c' : '#6c8264') })
// brows lifted in the middle: the worry
L.eyesOpen = tilt(() => { brows(0); EYE.forEach(([x, y]) => { eye(x, y, 22, 27, '#7a5232'); stroke([[x - 25, y + 14, .3], [x, y + 30, 1], [x + 25, y + 14, .3]], 7, '#3a2a2c') }) })
L.eyesClosed = tilt(() => { brows(-6); EYE.forEach(([x, y]) => stroke([[x - 30, y + 4, .4], [x, y - 12, 1.2], [x + 30, y + 4, .4]], 11, '#3a2a2c')) })
L.mouthShut = tilt(() => { stroke([[-74, 832, .3], [-56, 841, 1], [-38, 834, .9], [-20, 842, 1], [-2, 832, .3]], 8, '#6a4038'); stroke([[-54, 812, .1], [-38, 808, .8], [-22, 812, .1]], 5, SKNS) })
L.mouthOpen = tilt(() => shape([[-66, 842], [-40, 850], [-12, 842], [-20, 812], [-40, 802], [-60, 813]], '#64292f', { line: 6, dry: 0, blots: 0, inset: 1, inside: () => dot(-40, 808, 22, 13, '#d9776a') }))
L.front = tilt(() => {
  const twig = (pts, w) => { stroke(pts, w + 9, '#4a3128', { in: .02, out: .3 }); stroke(pts, w, TW, { in: .02, out: .3 }); stroke(pts.map((p) => [p[0] - w * .22, p[1] + w * .1, p[2]]), w * .3, '#cfa777', { in: .1, out: .4, wob: 1 }) }
  // twig antlers, not a pair
  twig([[-170, 1090], [-220, 1170], [-214, 1240], [-250, 1310]], 26); twig([[-218, 1180], [-286, 1206], [-318, 1248]], 16); twig([[-216, 1236], [-166, 1282], [-170, 1318]], 13)
  twig([[90, 1100], [150, 1166], [222, 1198], [252, 1262]], 24); twig([[152, 1166], [146, 1236], [170, 1270]], 14)
  for (const [x, y, a, c] of [[-170, 1318, .5, GR], [256, 1266, .7, '#d98a3c'], [-320, 1250, -.8, GR], [170, 1272, -.2, GR], [-250, 1308, -.4, '#a9c266']]) shape([[x, y, 1, 1], [x + Math.sin(a) * 24 + 17, y + 24], [x + Math.sin(a) * 58, y + 48, 1, 1], [x + Math.sin(a) * 30 - 17, y + 26]], c, { shade: tint(c, -.35), shift: [-5, 5], line: 5, dry: 0, blots: 0 })
  // a shaggy forelock hanging over the brow
  for (const [x, y, X, Y, w] of [[-136, 1100, -176, 1034, 22], [48, 1106, 92, 1046, 22], [-112, 1120, -140, 1002, 24], [26, 1122, 58, 1016, 24], [-80, 1134, -98, 978, 25], [-6, 1134, 20, 1004, 25], [-44, 1142, -52, 1010, 24]]) hairOf([[x - w * .8, y], [x + w * .8, y + 4], [(x + X) / 2 + w, (y + Y) / 2], [X, Y, 1, 1], [(x + X) / 2 - w, (y + Y) / 2]], '#a9ba80', () => Math.atan2(Y - y, X - x), { shade: '#6d8a70', light: '#cdd59c', len: 46, wide: 8, line: 5, ends: 2 })
  moss(-44, 1140, 100, 26); fern(-70, 1140, -.4, 110, -1.2); fern(-14, 1146, .5, 96, 1.3); flower(-116, 1140, 9)
  // a small bird that has not noticed anything
  shape([[176, 1206], [126, 1236], [132, 1250], [186, 1232]], '#7f4c3a', { line: 5, dry: 0, blots: 0 })
  shape([[164, 1222], [180, 1246], [200, 1262], [222, 1272], [242, 1258], [240, 1238], [232, 1212], [206, 1196], [176, 1200]], '#d58550', { shade: '#965036', shift: [-7, 7], line: 6, dry: 0, blots: 0 }); onto(() => soft(222, 1218, 22, 18, '#fbe6c4', .9))
  stroke([[178, 1230, .8], [196, 1214, 1], [214, 1218, .2]], 6, '#965036'); dot(226, 1252, 4.6, 5.2, '#2a161c'); dot(224.6, 1254, 1.6, 1.6, '#fff6de'); shape([[240, 1252, 1, 1], [259, 1243, 1, 1], [239, 1238, 1, 1]], '#e6ab3e', { line: 4, dry: 0, blots: 0, inset: 1 })
})
