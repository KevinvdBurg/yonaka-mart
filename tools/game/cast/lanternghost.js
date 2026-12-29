// A paper lantern yokai: says boo, then sorry. A rip in the side, a flame that leans with the draught, teeth of torn paper. It floats: its bottom is at y=250.
RIG = { neck: [0, 560], shoulderL: [-190, 560], shoulderR: [190, 550], walk: 'glide', hand: [280, 470] }
WOVEN = false
const P = '#e8954a', PS = '#b9582f', HOT = '#ffd98a', CAP = '#5a3a3a', CAPS = '#36232c', RIB = '#a5502e', CR = '#f7e3b4', DK = '#3a1f22'
// paper with a light in it: the strokes stay faint, so the glow keeps its calm
painted({ tone: .03, calm: .5, joints: [[-206, 566, 36], [206, 568, 36]], melt: { armL: [[-186, 566], [-236, 560], [-260, 500, -100, 640]], armR: [[186, 562], [238, 580], [100, 500, 262, 640]] } })
/** A band with a clean edge (a cord, a straw, a wisp): drawn with `stroke` it would show saw teeth, now that little is smoothed. Points as for a stroke. */
const ribbon = (pts, w, c, o) => { const s = curve(pts, false, 6), A = [], B = [], n = s.length; s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.max(.6, w * p[2] / 2), u = (b[1] - a[1]) / d * h, v = (b[0] - a[0]) / d * h; A.push([p[0] - u, p[1] + v]); B.push([p[0] + u, p[1] - v]) }); shape([...A, ...B.reverse()], c, { line: 0, dry: 0, blots: 0, inset: 0, wob: .5, strokes: false, ...o }) }
// every hoop of the lantern: height, left, right. The paper swells between them
const HOOP = [[806, -66, 78], [752, -158, 170], [694, -210, 222], [630, -236, 246], [562, -244, 248], [494, -234, 232], [428, -206, 198], [366, -156, 144], [306, -72, 62]]
const outline = () => { const A = [], B = []; HOOP.forEach(([y, a, b], i) => { A.push([a, y]); B.push([b, y + 6]); const n = HOOP[i + 1]; if (n) { const m = (y + n[0]) / 2; A.push([(a + n[1]) / 2 - 13, m]); B.push([(b + n[2]) / 2 + 13, m + 5]) } }); return [...A, ...B.reverse()] }
L.body = () => {
  shape(outline(), P, { shade: PS, shift: [-26, 18], line: 11, dry: 0, blots: 8, way: (x, y) => x * -.0016, under: () => {
    // the flame shines through where it leans, to the left, away from the rip
    const gr = g.createRadialGradient(-40, 540, 10, -20, 560, 270); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(.4, HOT + 'd0'); gr.addColorStop(1, HOT + '00'); g.fillStyle = gr; g.fillRect(-300, 250, 600, 600)
  }, inside: () => {
    HOOP.slice(1, 8).forEach(([y, a, b]) => { ribbon([[a - 10, y + 4, .7], [a * .5, y - 24, 1], [b * .5, y - 24, 1], [b + 10, y + 8, .7]], 6, RIB) })
    for (const x of [-150, -60, 60, 160]) { g.save(); g.globalAlpha = .16; stroke([[x * .4, 800, .5], [x * 1.25, 560, 1], [x * .4, 310, .5]], 12, RIB); g.restore() }
  } })
  // the bands of light and shade go over the strokes: laid under them they broke into planks
  onto(() => {
    HOOP.slice(1, 8).forEach(([y, a, b]) => { g.save(); g.globalAlpha = .28; stroke([[a + 5, y + 10, 1], [0, y - 38, 1], [b - 5, y + 14, 1]], 22, '#a5502e', { in: .05, out: .05 }); g.globalAlpha = .5; stroke([[a + 5, y + 20, 1], [0, y - 20, 1], [b - 5, y + 24, 1]], 12, '#fff0c0', { in: .1, out: .1 }); g.restore() })
  })
  patch([[100, 748], [166, 724], [182, 668], [112, 676]], CR, '#b9582f')
  // the rip: paper curling out, bright inside
  shape([[214, 478, 1, 1], [178, 452, 1, 1], [190, 432, 1, 1], [150, 408, 1, 1], [160, 384, 1, 1], [128, 350, 1, 1], [172, 366, 1, 1], [176, 392, 1, 1], [212, 416, 1, 1], [204, 440, 1, 1]], '#5f2a20', { line: 5, dry: 0, blots: 0, inset: 0, inside: () => soft(178, 414, 26, 50, '#ffa63c', .95) })
  shape([[178, 452, 1, 1], [190, 432, 1, 1], [150, 408, 1, 1], [132, 418], [138, 438]], CR, { shade: '#d9a45c', line: 5, dry: 0, blots: 0, shift: [-4, 5] })
  const cap = (q) => shape(q, CAP, { shade: CAPS, line: 9, dry: 5, grain: 0, shift: [-10, 12] })
  cap([[-104, 802], [-92, 846], [20, 866], [108, 852], [116, 808], [10, 792]]); stroke([[-88, 828, .5], [10, 818, 1], [102, 832, .5]], 8, '#dba645')
  cap([[-92, 318], [0, 300], [82, 314], [68, 262], [0, 248], [-78, 264]]); stroke([[-78, 292, .5], [0, 280, 1], [68, 292, .5]], 8, '#dba645')
  ribbon([[-64, 856, .9], [-48, 930, 1], [30, 950, 1], [74, 862, .9]], 12, '#a5703f', { line: 8 })
}
const wisp = (pts) => shape(pts, P, { shade: PS, line: 7, dry: 0, blots: 2, shift: [-8, 8], under: (b) => soft((b[0] + b[2]) / 2 - 10, (b[1] + b[3]) / 2, 50, 60, HOT, .6) })
const hand = (f, p, back) => handOf(f, p, '#f9c867', { shade: '#d98a3c', line: 5, glow: '#e2603f', back })
const crease = (l) => l.forEach(([x, y, u, v]) => stroke([[x, y, .4], [(x + u) / 2 + 2, (y + v) / 2 - 3, 1], [u, v, .4]], 4.5, RIB))
// paper-streamer arms, folded like a concertina, with mittens
L.armL = () => { wisp([[-190, 594], [-236, 590], [-286, 558], [-312, 500], [-312, 444], [-262, 440], [-258, 492], [-236, 522], [-188, 538]]); crease([[-228, 588, -218, 534], [-262, 574, -238, 526], [-292, 546, -254, 508], [-310, 506, -262, 486], [-312, 470, -264, 464]]); hand([[-308, 432, -330, 390, 30, 26, -3], [-288, 426, -292, 376, 30, 26, 0], [-268, 432, -256, 386, 30, 26, 3]], [[-318, 456], [-288, 464], [-258, 456], [-252, 428], [-272, 410], [-306, 410], [-324, 430]]); onto(() => soft(-288, 456, 26, 9, '#eda550', .8)) }
L.armR = () => { wisp([[188, 590], [234, 602], [272, 642], [286, 706], [338, 700], [326, 634], [292, 578], [246, 544], [190, 532]]); crease([[222, 598, 236, 542], [252, 620, 282, 570], [274, 654, 318, 616], [284, 684, 334, 660]]); hand([[290, 724, 268, 772, 30, 26, 3], [314, 732, 318, 788, 30, 26, 0], [336, 722, 360, 766, 30, 26, -3]], [[284, 700], [280, 726], [300, 746], [330, 742], [346, 718], [338, 694], [310, 688]]); onto(() => soft(310, 696, 26, 9, '#eda550', .8)) }
L.front = () => {
  // the little flame that is most of them: it leans, there's a draught
  g.save(); g.translate(40, 0); g.scale(-1, 1)
  shape([[16, 934], [-14, 966], [-4, 1002], [26, 1020], [66, 1062, 1, 1], [60, 1020], [78, 984], [58, 944]], '#ee9440', { shade: '#cf5a30', line: 6, dry: 0, blots: 0, shift: [-6, 8] }); shape([[24, 944], [8, 966], [18, 988], [44, 1012, 1, 1], [42, 984], [50, 964], [42, 946]], '#fff0b8', { line: 0, dry: 0, blots: 0 }); g.restore()
}
L.tail = () => { stroke([[0, 262, 1], [6, 226, .8]], 9, CAPS); shape([[-26, 240], [34, 238], [50, 160], [34, 100, 1, 1], [16, 136], [-4, 104, 1, 1], [-16, 170]], CR, { shade: '#cf9f62', line: 6, dry: 0, shift: [-6, 6] }); stroke([[10, 220, .6], [-2, 192, 1], [24, 172, 1], [6, 148, .5]], 9, '#c0402c') }
RIG.tail = [4, 250]
const EY = [[-86, 652, 62, 66], [94, 644, 42, 46]]
const brows = (d) => { stroke([[-166, 716 + d, .3], [-96, 748 + d, 1], [-26, 740 + d, .5]], 15, DK); stroke([[54, 718 + d, .5], [102, 716 + d, 1], [146, 690 + d, .3]], 13, DK) }
L.eyesOpen = () => {
  for (const [x, y, a, b] of EY) { const q = [[x - a, y], [x - a * .7, y + b * .75], [x, y + b], [x + a * .75, y + b * .7], [x + a, y], [x + a * .7, y - b * .7], [x, y - b], [x - a * .7, y - b * .7]]; shape(q, '#fff6da', { shade: '#ecc27a', shift: [-7, 9], line: 9, dry: 0, blots: 0, inset: 0 }); eye(x + a * .14, y - b * .08, a * .46, b * .5, '#a5431e') }
  brows(8)
}
L.eyesClosed = () => { for (const [x, y, a] of EY) { stroke([[x - a, y - 6, .5], [x, y + 26, 1.2], [x + a, y - 2, .4]], 15, DK); stroke([[x + a, y + 4, 1], [x + a * 1.3, y + 14, .2]], 8, DK) } brows(4) }
const torn = [[-170, 528], [-118, 508, 1, 1], [-88, 536], [-46, 500, 1, 1], [-2, 524], [42, 498, 1, 1], [84, 526], [124, 508, 1, 1], [178, 542]]
const tooth = (x, y, w, h) => shape([[x - w, y, 1, 1], [x + w, y + 2, 1, 1], [x + w * .2, y + h]], '#fff6da', { shade: '#ecc27a', shift: [-3, 3], line: 5, dry: 0, blots: 0, inset: 0 })
L.mouthShut = () => {
  // torn from side to side, and smiling because it can't help it
  shape([...torn, [150, 484], [112, 494, 1, 1], [74, 452], [36, 478, 1, 1], [-6, 446], [-48, 476, 1, 1], [-96, 460], [-130, 494, 1, 1]], '#5f2520', { line: 9, dry: 0, inset: 1, blots: 0, wob: .8, inside: () => soft(0, 486, 130, 26, '#ff9c3c', .6) })
  shape([[16, 474], [66, 472], [76, 436], [54, 416], [26, 432]], '#dc6656', { shade: '#a53a40', line: 6, dry: 0, shift: [-6, 7] }); stroke([[44, 466, 1], [50, 438, .3]], 5, '#a53a40')
}
L.mouthOpen = () => {
  shape([...torn, [142, 430], [76, 370], [-6, 350], [-88, 382], [-146, 446]], '#5f2520', { line: 10, dry: 0, inset: 1, blots: 0, wob: .8, inside: () => { soft(0, 420, 130, 80, '#ff9c3c', .85); soft(0, 400, 60, 50, '#ffe08a', .8) } })
  tooth(-88, 530, 22, -38); tooth(0, 520, 20, -32); tooth(86, 522, 22, -40); tooth(-92, 392, 18, 28)
  shape([[-46, 420], [30, 424], [76, 388], [122, 336], [176, 320], [210, 350], [194, 386], [222, 356], [216, 304], [164, 272], [96, 278], [44, 318], [6, 358], [-46, 374]], '#dc6656', { shade: '#a53a40', line: 8, dry: 0, shift: [-8, 12] }); stroke([[-20, 402, .4], [50, 366, 1], [108, 306, .9], [178, 298, .3]], 6, '#a53a40')
}
