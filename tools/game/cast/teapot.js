// A raccoon dog stuck in an iron teapot, three hundred years old and dented from dancing: one foot, a parasol, and a lid that will not stay on. No tail came out. You saw no tail.
const K = 0.9 // brings the drawing to its height in the brief
RIG = { neck: [-10*K, 360*K], shoulderL: [-150*K, 300*K], shoulderR: [140*K, 290*K], tail: [-150*K, 190*K], walk: 'hop', hand: [200*K, 480*K] }
WOVEN = false
const IR = '#6f7a80', IRS = '#434a58', IRL = '#b3bfb8', F = '#a8764a', FS = '#6e4630', FD = '#4e342e', FDS = '#33222a', CR = '#f0dcae', RED = '#cb4f35', DK = '#33202a'
// the fur has its own brush (pelt): it only misses the loose line and the crispness; iron, paper and leather get strokes
painted({ tone: .055, calm: .4 })
/** A band with a clean edge (a cord, a straw, a wisp): drawn with `stroke` it would show saw teeth, now that little is smoothed. Points as for a stroke. */
const ribbon = (pts, w, c, o) => { const s = curve(pts, false, 6), A = [], B = [], n = s.length; s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.max(.6, w * p[2] / 2), u = (b[1] - a[1]) / d * h, v = (b[0] - a[0]) / d * h; A.push([p[0] - u, p[1] + v]); B.push([p[0] + u, p[1] - v]) }); shape([...A, ...B.reverse()], c, { line: 0, dry: 0, blots: 0, inset: 0, wob: .5, strokes: false, ...o }) }
L.tail = () => {
  const t = [[-150, 226], [-226, 246], [-316, 310], [-372, 404], [-350, 490], [-296, 506], [-252, 456], [-226, 390], [-182, 326], [-116, 276], [-106, 200]]
  shape(t, F, { shade: FS, line: 9, dry: 0, shift: [-14, 14], strokes: false, inside: (b) => pelt(b, (x, y) => { const u = (x + 110) * -.75 + (y - 220) * .75; return (u > 92 && u < 150) || (u > 205 && u < 265) || u > 330 ? FD : F }, (x, y) => (y > 420 ? 1.5 : 2.4), { size: 30 }) })
  tufts(t, 26, 24, 8, lineOf(FD))
}
const pads = (x, y) => { dot(x, y, 17, 13, '#e09a80'); for (const [u, v] of [[-18, 13], [-2, 19], [15, 15]]) dot(x + u, y + v, 6, 6, '#e09a80') }
L.legs = () => {
  // one short leg does all the standing, the other is having the time of its life
  shape([[-34, 136], [44, 138], [42, 58], [70, 42], [98, 24], [92, 2], [0, -2], [-34, 8], [-38, 40]], FD, { shade: FDS, line: 9, dry: 0 }); fur([[-22, 90, -16, -14], [30, 80, 14, -14]], 5, '#7f5740')
  shape([[66, 170], [130, 140], [200, 120], [232, 158], [268, 152], [288, 112], [270, 66], [228, 48], [170, 58], [90, 80], [46, 122]], FD, { shade: FDS, line: 9, dry: 0 }); pads(252, 94); fur([[140, 108, 20, -12], [178, 92, 20, -8]], 5, '#7f5740')
  for (const x of [62, 78]) stroke([[x, 6, 1], [x + 2, 20, .3]], 5, DK)
}
const curl = (x, y, k, s, white) => { const p = [[0, 0], [-26, 34], [-8, 74], [30, 80], [44, 50], [22, 36], [8, 52]].map(([u, v], i) => [x + u * k * s, y + v * k, [.3, .8, 1, 1, .8, .6, .25][i]]); ribbon(p, (white ? 22 : 33) * k, white ? '#fbf3df' : '#a9b5b5') }
L.body = () => {
  // steam, in the curls of an old scroll
  for (const white of [false, true]) { curl(300, 404, 1, 1, white); curl(318, 470, 1.15, -1, white); curl(300, 540, .8, 1, white) }
  shape([[120, 250], [198, 268], [234, 322], [244, 386], [262, 404], [308, 398], [312, 380], [294, 334], [264, 244], [196, 168], [120, 160]], IR, { shade: IRS, line: 10, dry: 4, shift: [-12, 12] }); shape([[240, 390], [262, 410], [314, 402], [310, 384], [276, 382]], IRS, { line: 6, dry: 0 })
  shape([[-116, 356], [0, 372], [118, 354], [188, 296], [212, 210], [170, 124], [60, 84], [-66, 86], [-168, 128], [-214, 214], [-196, 298]], IR, { shade: IRS, shift: [-26, 22], line: 11, dry: 0, way: (x) => x * .0021, under: () => {
    // rust and a warm shine: somebody polishes it
    soft(130, 120, 70, 40, '#b8643a', .45); soft(-80, 110, 60, 26, '#b8643a', .35)
  }, edge: .4, inside: () => {
    for (let q = 0, y = 128; y < 272; y += 46, q++) for (let x = -190 + (q & 1) * 27; x < 210; x += 54) { const yy = y - 16 + (x * x) / 2600; dot(x + 3, yy - 4, 13, 12, '#3f4554'); dot(x, yy, 11, 10, '#828e92'); dot(x - 3, yy + 4, 4.5, 4, '#d3dcd0') }
  } })
  onto(() => soft(-110, 290, 70, 40, '#f0dcae', .45))
  // the dent
  shape([[74, 236], [106, 250], [130, 226], [118, 194], [88, 190], [70, 210]], '#555f69', { shade: IRL, shift: [6, -6], line: 0, dry: 0, blots: 0 }); stroke([[72, 214, .3], [80, 242, 1], [112, 250, .3]], 6, DK)
  ribbon([[-204, 288, .4], [-60, 252, 1], [80, 250, 1], [204, 286, .4]], 18, IRS); ribbon([[-200, 292, .4], [-60, 257, 1], [80, 255, 1], [198, 290, .4]], 8, '#98a4a1')
  shape([[-132, 340], [0, 322], [134, 338], [134, 372], [0, 390], [-130, 374]], '#808b8f', { shade: IRS, line: 9, dry: 3, shift: [-6, 10] }); stroke([[-118, 366, .4], [0, 380, 1], [110, 366, .3]], 5, '#cdd6cb')
}
const hand = (f, p, back) => handOf(f, p, FD, { shade: FDS, line: 5, glow: null, back })
// left paw holds the little parasol up
L.armL = () => {
  ribbon([[-250, 312, 1], [-262, 500, 1], [-286, 660, .8]], 12, '#b07a46', { line: 6 })
  const u = [[-456, 580, 1, 1], [-412, 672], [-350, 724], [-282, 742], [-212, 716], [-156, 654], [-126, 562, 1, 1], [-174, 592], [-216, 572, 1, 1], [-256, 608], [-298, 588, 1, 1], [-342, 614], [-390, 580, 1, 1], [-420, 602]]
  shape(u, RED, { shade: '#8f2f2d', line: 9, dry: 0, shift: [-14, 14], way: (x, y) => Math.atan2(y - 745, x + 284), inside: () => {
    g.save(); g.globalAlpha = .95; ribbon([[-450, 612, .6], [-380, 644, 1], [-290, 656, 1], [-200, 638, 1], [-134, 598, .6]], 17, CR); g.restore()
    for (const x of [-390, -298, -216]) stroke([[-284, 738, .4], [(x - 284) / 2 + (x + 298) * .22, 678, 1], [x, 582, .7]], 6, lineOf(RED))
  } })
  shape([[-298, 744], [-284, 768], [-268, 744]], '#b07a46', { line: 6, dry: 0 })
  shape([[-126, 334], [-186, 372], [-226, 372], [-238, 340], [-230, 298], [-196, 286], [-142, 264]], F, { shade: FS, line: 9, dry: 0, shift: [-8, 10], strokes: false, inside: (b) => pelt(b, F, () => 2.9, { size: 24 }) })
  hand([], [[-214, 370], [-244, 378], [-274, 360], [-280, 326], [-260, 302], [-226, 302], [-210, 330]], [[-268, 356, -236, 356, 26, 23, 0], [-272, 334, -236, 334, 26, 23, 0], [-266, 314, -236, 314, 25, 22, 0]])
}
L.armR = () => {
  shape([[108, 330], [150, 356], [178, 410], [176, 470], [228, 474], [238, 416], [218, 340], [160, 276]], F, { shade: FS, line: 9, dry: 0, shift: [-8, 10], strokes: false, inside: (b) => pelt(b, F, () => 1.3, { size: 24 }) })
  hand([[180, 490, 162, 536, 27, 23, 3], [202, 496, 204, 548, 28, 24, 0], [222, 488, 246, 528, 27, 23, -3]], [[174, 462], [170, 490], [190, 508], [218, 504], [234, 482], [228, 456], [200, 446]]); g.save(); g.scale(.8, .8); pads(251, 594); g.restore()
}
L.head = () => {
  const h = [[-104, 566], [-10, 598], [88, 570], [136, 510], [186, 462, 1, 1], [142, 450], [160, 408, 1, 1], [100, 396], [30, 356], [-60, 356], [-120, 392], [-186, 398, 1, 1], [-160, 442], [-208, 460, 1, 1], [-150, 508]]
  shape(h, F, { shade: FS, line: 10, dry: 0, shift: [-14, 14], strokes: false, inside: (b) => pelt(b, F, (x, y) => Math.atan2(y - 470, (x + 8) * 1.8), { size: 26 }) })
  for (const m of [[[-146, 480], [-104, 524], [-52, 526], [-24, 492], [-40, 452], [-92, 432], [-158, 426]], [[4, 494], [34, 530], [86, 530], [128, 486], [142, 432], [76, 434], [22, 454]]]) shape(m, FD, { line: 0, dry: 0, wob: 3, strokes: false, inside: (b) => pelt(b, FD, (x) => (x < -10 ? 3.4 : -.3), { size: 20, light: '#7f5740' }) })
  shape([[-36, 494], [-10, 540], [18, 496], [46, 460], [78, 424], [46, 380], [-8, 366], [-66, 382], [-96, 424], [-62, 460]], CR, { shade: '#cf9f72', line: 0, dry: 0, shift: [-8, 8], strokes: false })
  onto(() => { blush(-120, 424, 32, 22, '#e2543c', .5); blush(102, 430, 32, 22, '#e2543c', .5) })
  shape([[-38, 470], [-8, 482], [24, 468], [12, 444], [-8, 436], [-26, 446]], '#3a2229', { line: 5, dry: 0, blots: 0 }); dot(-16, 470, 8, 4, '#c9a59a')
  for (const s of [-1, 1]) for (const dy of [0, -18]) stroke([[s * 62 - 6, 420 + dy, 1], [s * 130 - 6, 426 + dy * 1.8, .6], [s * 190 - 6, 408 + dy * 2.6, .15]], 4.5, DK)
}
L.front = () => {
  for (const [x, s] of [[-102, -1], [84, 1]]) { shape([[x - 42, 536], [x + s * 14 - 22, 616], [x + s * 24 + 10, 630], [x + 44, 546]], FD, { shade: FDS, line: 9, dry: 0 }); shape([[x - 18, 550], [x + s * 14, 604], [x + 20, 552]], '#d08a6c', { line: 0, dry: 0 }) }
  // the lid, sliding off on the left. It always slides off
  shape([[-96, 566], [-84, 612], [-32, 640], [34, 630], [70, 588], [62, 566], [10, 580], [-50, 572]], '#808b8f', { shade: IRS, line: 9, dry: 4, shift: [-10, 12] }); stroke([[-96, 570, .5], [-46, 578, 1], [10, 586, 1], [68, 570, .5]], 9, '#b3bfb8'); stroke([[-66, 606, .2], [-34, 624, 1], [4, 624, .2]], 7, '#cdd6cb')
  shape([[-34, 636], [-34, 660], [-10, 674], [14, 660], [10, 636]], '#dba645', { shade: '#996428', line: 7, dry: 0, shift: [-5, 6] })
}
const EY = [[-82, 484, 27, 29], [66, 488, 30, 32]]
const brow = (d) => { stroke([[-122, 524 + d, .3], [-84, 542 + d, 1], [-46, 536 + d, .3]], 12, CR); stroke([[30, 542 + d, .3], [70, 550 + d, 1], [108, 528 + d, .3]], 12, CR) }
L.eyesOpen = () => { for (const [x, y, a, b] of EY) { dot(x, y, a, b, '#ffe6a0'); ink([[x - a, y], [x - a * .7, y + b * .7], [x, y + b], [x + a * .7, y + b * .7], [x + a, y], [x + a * .7, y - b * .7], [x, y - b], [x - a * .7, y - b * .7]], 6, { color: DK }); eye(x + 3, y - 2, 15, 18, '#8a4a1e') } brow(0) }
L.eyesClosed = () => { for (const [x, y, a] of EY) { stroke([[x - a - 4, y - 8, .5], [x, y + 16, 1.2], [x + a + 4, y - 6, .4]], 17, CR); stroke([[x - a, y - 8, .5], [x, y + 14, 1.2], [x + a, y - 6, .4]], 9, DK) } brow(6) }
const tooth = (x, y) => shape([[x - 8, y, 1, 1], [x + 8, y, 1, 1], [x + 1, y - 17, 1, 1]], '#fff6e0', { line: 3.5, dry: 0, blots: 0, inset: 0 })
L.mouthShut = () => { stroke([[-6, 440, 1], [-6, 416, .6]], 6, DK); stroke([[-58, 422, .3], [-32, 398, 1], [-6, 416, 1], [22, 396, 1], [52, 422, .3]], 7.5, DK); tooth(-38, 402) }
L.mouthOpen = () => { stroke([[-6, 440, 1], [-6, 420, .6]], 6, DK); shape([[-60, 426], [-32, 414], [-6, 422], [22, 412], [54, 428], [36, 380], [-4, 362], [-42, 380]], '#5a2128', { line: 7, dry: 0, blots: 0, inset: 1, inside: () => dot(-2, 378, 30, 15, '#dc6f5e') }); tooth(-36, 416); tooth(28, 414) }
for (const n in L) { const f = L[n]; L[n] = () => { g.save(); g.scale(K, K); f(); g.restore() } }
