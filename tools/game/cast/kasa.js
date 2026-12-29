// Kasa: the old paper umbrella nobody came back for. Plum and cream, patched, one big moody eye, one tooth, one leg in a wooden sandal.
RIG = { neck: [0, 270], shoulderL: [-150, 400], shoulderR: [160, 410], walk: 'hop', hand: [315, 470] }
const P = '#8d4668', PS = '#5c2b4c', CR = '#f0dcae', CRS = '#c39a6c', WOOD = '#b07a46', WS = '#70482f', SK = '#e8b88d', SKS = '#b87c5c', RED = '#c64a33', DK = '#33202a'
const APEX = [48, 715]
painted({ tone: .07, calm: .35, glow: 0 }) // no glow beside a fold: here the next colour lies there, and it leaves streaks
// the brush runs down the paper, from the tip along the ribs
const down = (x, y) => Math.atan2(y - APEX[1], x - APEX[0])
/** A band with a clean edge (a cord, a straw, a wisp): drawn with `stroke` it would show saw teeth, now that little is smoothed. Points as for a stroke. */
const ribbon = (pts, w, c, o) => { const s = curve(pts, false, 6), A = [], B = [], n = s.length; s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.max(.6, w * p[2] / 2), u = (b[1] - a[1]) / d * h, v = (b[0] - a[0]) / d * h; A.push([p[0] - u, p[1] + v]); B.push([p[0] + u, p[1] - v]) }); shape([...A, ...B.reverse()], c, { line: 0, dry: 0, blots: 0, inset: 0, wob: .5, strokes: false, ...o }) }
/** The brush for what lies in an eye or mouth layer and yet is skin, paper or horn: those layers get no strokes by themselves. */
const brushed = (pts, o) => (b) => brushwork(curve(pts, true), b, o)
const EDGE = [[-290, 286], [-184, 236], [-88, 262], [12, 224], [112, 260], [206, 232], [298, 296]]
/** A limb: thick and thin along a line. */
const limb = (pts, w, c, o) => { const s = curve(pts, false, 12), A = [], B = []; s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = w * p[2] / 2; if (i % 2 === 0 || i === s.length - 1) { A.push([p[0] - (b[1] - a[1]) / d * h, p[1] + (b[0] - a[0]) / d * h]); B.push([p[0] + (b[1] - a[1]) / d * h, p[1] - (b[0] - a[0]) / d * h]) } }); shape([...A, ...B.reverse()], c, o) }

L.legs = () => {
  // one leg, all knee and calf, with the hairs of an old traveller
  shape([[-38, 292], [36, 294], [46, 226], [40, 196], [70, 150], [44, 92], [48, 60], [-12, 58], [-8, 96], [6, 150], [-24, 196], [-26, 236]], SK, { shade: SKS, line: 8, dry: 0, shift: [-14, 8] })
  onto(() => { blush(12, 202, 26, 20, '#d8553c', .4) }); stroke([[-8, 212, .2], [12, 220, 1], [32, 210, .2]], 4.5, '#8a4f3a'); stroke([[-4, 188, .2], [12, 182, 1], [26, 188, .2]], 4.5, '#8a4f3a')
  for (const [x, y] of [[62, 156], [60, 134], [50, 116]]) stroke([[x, y, 1], [x + 16, y - 8, .2]], 4, DK)
  for (const x of [-54, 58]) shape([[x - 19, 34, 1, 1], [x + 19, 34, 1, 1], [x + 24, 0, 1, 1], [x - 23, 0, 1, 1]], WS, { shade: '#4e3025', line: 7, dry: 3 })
  shape([[-100, 58, 1, 1], [0, 64], [112, 66, 1, 1], [116, 32, 1, 1], [0, 28], [-96, 26, 1, 1]], WOOD, { shade: WS, line: 9, grain: 0, dry: 10, shift: [-4, 12] })
  shape([[-22, 74], [10, 98], [52, 88], [78, 78], [82, 60], [30, 54], [-22, 56]], SK, { shade: SKS, line: 7, dry: 0, shift: [-8, 8] })
  for (const [x, y] of [[62, 80], [74, 74]]) stroke([[x, y - 14, 1], [x - 3, y, .3]], 4.5, '#8a4f3a')
  ribbon([[-40, 58, .6], [-8, 92, 1], [26, 96, 1], [64, 62, .5]], 16, RED, { line: 4 }); stroke([[-34, 64, .3], [-6, 94, 1], [22, 98, .3]], 4, '#e27a50')
}
L.body = () => {
  shape([[-32, 336], [36, 338], [32, 262], [-30, 260]], WOOD, { shade: WS, line: 9, grain: -1.55, dry: 8, shift: [-16, 4] })
  ribbon([[22, 282, 1], [58, 248, .9], [54, 196, .3]], 11, RED, { line: 4 }); ribbon([[24, 278, 1], [74, 258, .8], [96, 220, .3]], 10, RED, { line: 4 })
  ribbon([[-36, 284, .7], [0, 276, 1], [38, 288, .7]], 17, RED, { line: 4 })
}
const hand = (f, p, back) => handOf(f, p, SK, { shade: SKS, line: 4.6, glow: '#d8553c', back })
L.armL = () => {
  limb([[-132, 412, 1.1], [-206, 408, .95], [-266, 374, 1.15], [-296, 318, .85], [-302, 270, .9]], 38, SK, { shade: SKS, line: 7, dry: 0, shift: [-7, 7] })
  hand([[-326, 254, -346, 208, 27, 23, -3], [-306, 246, -314, 192, 28, 24, 0], [-286, 250, -278, 200, 27, 23, 3]], [[-330, 282], [-300, 292], [-272, 278], [-270, 248], [-288, 232], [-320, 232], [-338, 252]], [[-282, 268, -248, 236, 27, 23, 4]])
  onto(() => { soft(-300, 290, 20, 12, SK, 1); soft(-300, 288, 17, 8, SK, .9) })
  stroke([[-282, 356, .2], [-266, 348, 1], [-254, 354, .2]], 4.5, '#8a4f3a')
}
L.armR = () => {
  limb([[146, 408, 1.1], [216, 386, .95], [274, 374, 1.15], [306, 414, .85], [316, 458, .9]], 38, SK, { shade: SKS, line: 7, dry: 0, shift: [-7, 7] })
  hand([[298, 482, 280, 532, 27, 23, 3], [320, 490, 322, 546, 28, 24, 0], [342, 482, 362, 528, 27, 23, -3]], [[290, 456], [286, 482], [306, 502], [336, 500], [352, 478], [342, 452], [316, 442]], [[342, 462, 376, 484, 27, 23, 4]])
  onto(() => { soft(315, 444, 20, 12, SK, 1); soft(315, 446, 17, 8, SK, .9) })
  stroke([[256, 392, .2], [266, 404, 1], [280, 408, .2]], 4.5, '#8a4f3a')
}
// The paper: a bell with a will of its own, the ribs pulling its hem into points
const cone = () => { const E = EDGE, up = [[-232, 290], [-134, 292], [-36, 280], [62, 280], [158, 288], [250, 308]], hem = []; E.forEach((p, i) => { hem.push([...p, 1, 1]); if (up[i]) hem.push(up[i]) }); return [[...APEX, 1, 1], [-36, 654], [-140, 540], [-232, 402], ...hem, [246, 426], [182, 560], [112, 660]] }
const rib = (i, t) => { const [x, y] = EDGE[i], bow = [-54, -34, -16, 0, 14, 34, 50][i], m = 4 * t * (1 - t); return [APEX[0] + (x - APEX[0]) * t + bow * m, APEX[1] + (y - APEX[1]) * t + bow * bow * .006 * m] }
const paper = (light, water) => {
  shape(cone(), P, { shade: PS, shift: [-36, 20], line: 14, dry: 0, way: down, cloth: 'none', take: .55, inside: () => {
    for (const a of light) { const T = [0, .25, .5, .75, 1.04]; shape([...T.map((t) => rib(a, t)), ...T.slice(1).reverse().map((t) => rib(a + 1, t))], CR, { shade: CRS, shift: [-16, 10], line: 0, inset: 2, dry: 0, strokes: false, cloth: 'none' }) }
  } })
  onto(() => {
    // every fold of the paper: dark on one side of its rib, lit on the other
    for (let i = 1; i < 6; i++) fold([.1, .4, .7, 1].map((t, k) => [...rib(i, t), [.3, .8, 1, .9][k]]), 17, PS, -1, .55)
    // rain that dried, a long time ago
    for (const [x, y, k] of water) { g.save(); g.globalAlpha = .3; g.strokeStyle = '#6a3a34'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, k, k * .7, .2, 0, 6.3); g.stroke(); g.globalAlpha = .1; g.fillStyle = '#6a3a34'; g.fill(); g.restore() }
  })
  for (let i = 1; i < 6; i++) stroke([0.03, .35, .7, 1].map((t, k) => [...rib(i, t), [.3, .8, 1, .6][k]]), 5.5, lineOf(P))
  EDGE.forEach(([x, y], i) => { const dx = (i - 3) * 4; ribbon([[x - dx, y + 12, 1], [x + dx * .8, y - 21, .9]], 8, WOOD, { line: 5 }); dot(x + dx, y - 26, 10, 10, i % 2 ? WOOD : RED) })
}
const tip = () => {
  shape([[4, 676], [22, 716], [48, 742], [82, 716], [98, 672], [74, 684], [50, 666], [28, 686]], PS, { shade: '#40203a', line: 8, dry: 0 })
  stroke([[12, 690, .4], [48, 700, 1], [88, 688, .4]], 7, GOLD)
  limb([[46, 724, 1], [48, 752, .9], [80, 772, .7]], 24, WOOD, { shade: WS, line: 6, dry: 0 })
  shape([[72, 772], [90, 788], [106, 770], [90, 754]], RED, { shade: '#8d2c2a', line: 5, dry: 0 }); dot(85, 775, 4, 4, '#ffc49a')
}
const GOLD = '#dba645'
L.head = () => {
  paper([0, 4], [[-196, 314, 24], [150, 372, 22], [212, 336, 13]])
  patch([[-214, 384], [-142, 402], [-122, 330], [-200, 312]], '#d29a45')
  patch([[96, 598], [136, 572], [156, 612], [118, 636]], '#6f8a86')
  // a tear at the hem, held with one big stitch
  stroke([[232, 306, 1], [218, 344, .9], [230, 372, .2]], 9, '#40203a'); stroke([[206, 336, 1], [240, 346, 1]], 5, CR)
  onto(() => { blush(-86, 372, 40, 26, '#f0744c', .45); blush(118, 372, 40, 26, '#e2543c', .36) })
  tip()
}
// what you see when it has turned its back: ribs, one big patch, no eye
L.turned = () => {
  paper([1, 3, 5], [[-120, 330, 22], [180, 380, 20]])
  patch([[-66, 462], [14, 480], [38, 396], [-48, 374]], '#7f8f5a'); tip()
}
const ball = [[-108, 462], [-82, 530], [-8, 566], [70, 548], [118, 488], [108, 420], [60, 378], [-8, 368], [-76, 396]]
const brow = (d = 0) => stroke([[-108, 586 + d, .3], [-44, 612 + d, 1.1], [28, 604 + d * .5, 1], [92, 566, .2]], 15, DK)
L.eyesOpen = () => {
  shape(ball, '#fdf0cf', { shade: '#dcbd8c', shift: [-12, 16], line: 10, dry: 0, blots: 0 })
  onto(() => { soft(4, 520, 110, 34, '#a8784f', .4) })
  dot(20, 452, 58, 62, '#7a3a18'); dot(20, 450, 52, 56, '#d9862c'); g.save(); g.globalAlpha = .8; dot(22, 428, 38, 28, '#f3b84c'); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28 + r(-.1, .1); stroke([[20 + Math.cos(a) * 30, 450 + Math.sin(a) * 32, .4], [20 + Math.cos(a) * 50, 450 + Math.sin(a) * 54, 1]], 4, i % 2 ? '#a5541e' : '#f3b84c') } g.restore()
  dot(24, 448, 28, 33, '#2a161c'); dot(2, 476, 16, 17, '#fff8e2'); dot(44, 426, 6, 6, '#fff3d0')
  // the heavy lid that makes the mood
  const LID = [[-114, 470], [-88, 542], [-8, 578], [74, 560], [124, 494], [120, 480], [62, 506], [-6, 514], [-74, 496]]; shape(LID, P, { shade: PS, line: 0, dry: 0, blots: 3, shift: [-8, 8], cloth: 'none', inside: brushed(LID, { size: 14, tone: .06 }) })
  stroke([[-122, 462, .3], [-72, 499, 1], [-6, 517, 1.1], [64, 509, 1], [132, 476, .3]], 14, DK)
  stroke([[-86, 542, .2], [-8, 574, .9], [70, 556, .2]], 5, lineOf(P)); brow()
  for (const [x, y, dx, dy] of [[116, 490, 30, 22], [128, 474, 28, 6], [-100, 482, -30, 16]]) stroke([[x, y, 1], [x + dx, y + dy, .15]], 10, DK)
}
L.eyesClosed = () => {
  const lid = [[-112, 474], [-84, 540], [-8, 572], [72, 554], [122, 490], [70, 442], [6, 424], [-64, 438]]; shape(lid, P, { shade: PS, line: 0, dry: 0, blots: 3, cloth: 'none', shift: [-8, 8], inside: brushed(lid, { size: 15, tone: .06 }) })
  onto(() => soft(-20, 520, 70, 34, '#c77f92', .45))
  stroke([[-112, 510, .2], [-60, 556, .9], [6, 570, 1], [74, 552, .8], [116, 508, .2]], 5, lineOf(P))
  stroke([[-122, 484, .3], [-66, 444, 1], [8, 426, 1.2], [76, 444, 1], [132, 488, .3]], 17, DK)
  for (const [x, y, dx, dy] of [[-84, 454, -28, -22], [-32, 434, -10, -32], [36, 430, 10, -32], [94, 454, 30, -22]]) stroke([[x, y, 1], [x + dx * .5, y + dy * .7, .7], [x + dx, y + dy, .12]], 10, DK)
  brow(-6)
}
const tooth = (x, y, w, h) => shape([[x - w, y, 1, 1], [x + w, y, 1, 1], [x + w * .5, y + h], [x - w * .55, y + h * .94]], '#fdf0cf', { shade: '#d8b888', shift: [-3, 3], line: 5, dry: 0, blots: 0, inset: 0, wob: .8 })
L.mouthShut = () => {
  // a sulk with a tooth sticking out of it
  tooth(-40, 322, 17, 46)
  stroke([[-88, 312, .2], [-46, 334, 1], [8, 342, 1.2], [62, 328, 1], [96, 338, .8], [108, 352, .15]], 14, DK)
  stroke([[-14, 306, .2], [14, 299, 1], [40, 306, .2]], 6, lineOf(P))
}
L.mouthOpen = () => {
  shape([[-94, 352], [-34, 366], [36, 364], [112, 358], [88, 306], [26, 278], [-50, 292]], '#541d2a', { line: 10, dry: 0, blots: 0, inset: 1, inside: () => dot(6, 300, 60, 18, '#7d2c38') })
  tooth(-44, 362, 15, -32); tooth(66, 360, 13, -28); tooth(28, 364, 11, -18)
  shape([[-22, 318], [10, 332], [46, 318], [64, 270], [50, 222], [16, 208], [-10, 246]], '#dc6f5e', { shade: '#ab4447', line: 7, dry: 0, shift: [-9, 8] })
  stroke([[14, 312, 1], [28, 246, .3]], 6, '#a03e44'); onto(() => soft(0, 276, 14, 30, '#ffb79a', .7))
}
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.94, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
