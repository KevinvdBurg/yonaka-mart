// A bossy kappa: a frog's belly on official business, jade green, a full dish on the head, a beak with a chip in it (teething; we do not speak of it), and a cucumber he will not share.
RIG = { neck: [10, 440], shoulderL: [-110, 390], shoulderR: [108, 384], walk: 'step', hand: [235, 480] }
WOVEN = false
const G = '#74a565', GS = '#42704f', GL = '#bfd488', BE = '#dcb068', BES = '#a5713c', SH = '#8a7440', SHS = '#574a2e', BL = '#ecdfa6', DK = '#2a2a26', LN = lineOf(G)
painted({ tone: .055, calm: .35, joints: [[-104, 400, 50], [104, 384, 50]], melt: { armL: [[-74, 408], [-130, 388], [-190, 330, 0, 470]], armR: [[74, 384], [134, 386]] } })
/** A band with a clean edge (a cord, a straw, a wisp): drawn with `stroke` it would show saw teeth, now that little is smoothed. Points as for a stroke. */
const ribbon = (pts, w, c, o) => { const s = curve(pts, false, 6), A = [], B = [], n = s.length; s.forEach((p, i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = Math.max(.6, w * p[2] / 2), u = (b[1] - a[1]) / d * h, v = (b[0] - a[0]) / d * h; A.push([p[0] - u, p[1] + v]); B.push([p[0] + u, p[1] - v]) }); shape([...A, ...B.reverse()], c, { line: 0, dry: 0, blots: 0, inset: 0, wob: .5, strokes: false, ...o }) }
/** The brush for what lies in an eye or mouth layer and yet is skin, paper or horn: those layers get no strokes by themselves. */
const brushed = (pts, o) => (b) => brushwork(curve(pts, true), b, o)
const spots = (list) => { for (const [x, y, k] of list) { dot(x, y, k, k * .8, GS); dot(x - k * .2, y + k * .25, k * .5, k * .36, '#9cc47e') } }
L.back = () => {
  shape([[-50, 490], [-160, 486], [-256, 396], [-272, 260], [-204, 152], [-60, 130], [30, 200], [40, 430]], '#d6ab5c', { shade: '#94703a', line: 10, dry: 8 })
  shape([[-50, 466], [-146, 458], [-226, 380], [-238, 268], [-184, 178], [-60, 156], [10, 210], [20, 420]], SH, { shade: SHS, line: 7, dry: 0, tone: .09, under: () => soft(-190, 400, 50, 40, '#d9c27a', .5), inside: () => { for (const q of [[[-250, 350], [-168, 356], [-120, 420], [-140, 480]], [[-168, 356], [-150, 270], [-60, 250]], [[-250, 262], [-150, 270], [-130, 186], [-150, 140]]]) { stroke(q.map((p) => [...p, 1]), 15, SHS); stroke(q.map((p) => [p[0] - 5, p[1] + 7, .8]), 5, '#a8905a') } } })
  for (const [x, y] of [[-176, 470], [-252, 376], [-266, 280], [-222, 178]]) stroke([[x, y, 1], [x + (x + 100) * .12, y + (y - 310) * .1, 1]], 6, '#94703a')
}
const foot = (x, s) => { shape([[x - s * 30, 60], [x + s * 22, 66], [x + s * 60, 42], [x + s * 108, 24], [x + s * 104, 4], [x + s * 76, 10], [x + s * 58, -4], [x + s * 34, 8], [x + s * 10, -4], [x - s * 14, 6], [x - s * 36, 4], [x - s * 40, 30]], BE, { shade: BES, line: 7, dry: 0, shift: [-6, 9] }); for (const q of [[44, 22], [72, 20]]) stroke([[x + s * (q[0] - 14), 40, .3], [x + s * q[0], q[1], 1]], 5, '#8d5a28') }
L.legs = () => {
  shape([[-110, 220], [-16, 204], [-46, 124], [-52, 48], [-112, 46], [-148, 124]], G, { shade: GS, line: 9, dry: 0 })
  shape([[12, 204], [106, 220], [150, 126], [110, 46], [52, 50], [50, 124]], G, { shade: GS, line: 9, dry: 0 })
  spots([[-118, 128, 9], [120, 140, 10], [108, 112, 6]]); foot(-82, -1); foot(80, 1)
}
L.body = () => {
  // all belly
  shape([[-60, 466], [62, 468], [120, 406], [156, 300], [146, 196], [66, 136], [-56, 134], [-142, 190], [-156, 300], [-120, 404]], G, { shade: GS, line: 10, dry: 0, shift: [-22, 18] })
  shape([[-26, 424], [30, 428], [70, 378], [108, 280], [82, 180], [-6, 156], [-86, 184], [-108, 284], [-68, 374]], BL, { tone: .03, shade: '#c4a868', line: 6, dry: 0, shift: [-14, 14], way: (x) => -x * .0022, under: () => { soft(-30, 330, 60, 60, '#fff3cc', .5) } })
  onto(() => { for (const y of [360, 288, 220]) fold([[-90, y + 6, .4], [6, y - 14, 1], [94, y + 8, .4]], 9, '#8d7a45', 0, .42) })
  spots([[-134, 330, 9], [-126, 372, 7], [134, 330, 10], [140, 270, 7]])
  // the badge of the river office: a wooden tag on a rope
  // it goes up over the shoulder, beside the arm that melts there
  const rope = [[-66, 456, .9], [-40, 352, 1], [38, 252, 1], [128, 206, .9]]; ribbon(rope, 11, '#dcb878', { line: 6 })
  const at = curve(rope, false, 17); for (const [x, y] of at.slice(1, -1)) { stroke([[x - 3, y - 6, 1], [x + 5, y + 5, 1]], 2.6, '#8d6234') }
  shape([[-12, 312, 1, 1], [16, 330, 1, 1], [46, 310, 1, 1], [42, 226, 1, 1], [-8, 228, 1, 1]], '#c98f52', { shade: '#8a5a33', line: 6, dry: 6, shift: [-6, 6] })
  for (const p of [[[4, 296], [2, 246]], [[17, 304], [16, 240]], [[30, 296], [31, 246]]]) stroke([[...p[0], .7], [(p[0][0] + p[1][0]) / 2 + 4, (p[0][1] + p[1][1]) / 2, 1], [...p[1], .6]], 5.5, '#6a2f26'); dot(17, 316, 4, 4, '#5a3422')
}
const hand = (f, p, back) => handOf(f, p, G, { shade: GS, line: 5, glow: null, back })
// left fist planted on the hip, elbow out
L.armL = () => {
  hand([[-104, 246, -70, 224, 28, 24, 0], [-112, 234, -86, 204, 28, 24, 0], [-124, 230, -112, 196, 27, 23, 0]], [[-140, 262], [-122, 280], [-94, 270], [-92, 240], [-116, 222], [-138, 234]], [[-112, 264, -72, 254, 27, 23, 2]])
  shape([[-88, 432], [-164, 406], [-232, 320], [-224, 278], [-134, 226], [-110, 268], [-162, 308], [-128, 350], [-80, 374]], G, { size: 13, shade: GS, line: 9, dry: 0, shift: [-12, 12] }); fold([[-112, 270, .3], [-158, 304, 1], [-190, 312, .2]], 13, GS, 0, .4); onto(() => soft(-124, 250, 30, 26, G, .9)); spots([[-168, 372, 9], [-190, 338, 7], [-146, 384, 6]])
}
L.armR = () => { shape([[70, 424], [130, 436], [186, 418], [204, 428], [212, 478], [256, 474], [262, 412], [246, 362], [208, 344], [160, 350], [104, 336]], G, { size: 13, shade: GS, line: 9, dry: 0, shift: [-12, 12] }); spots([[136, 408, 8], [168, 396, 6], [228, 382, 7]]); stroke([[196, 424, .2], [208, 414, 1], [214, 398, .2]], 6, LN) }
L.propR_cucumber = () => {
  shape([[28, 452], [48, 476], [150, 486], [260, 502], [336, 524], [350, 494], [320, 466], [230, 446], [130, 430], [48, 430]], '#5a8f3c', { shade: '#37622c', line: 8, dry: 0, shift: [-4, 12], inside: () => { stroke([[44, 464, .5], [180, 474, 1], [334, 512, .4]], 9, '#b5cf6e'); stroke([[60, 446, .3], [190, 452, 1], [320, 484, .3]], 5, '#8fb84e'); for (const [x, y] of [[62, 462], [84, 446], [92, 470], [112, 448], [142, 446], [146, 478], [186, 482], [204, 454], [214, 490], [236, 466], [258, 494], [262, 458], [282, 478], [322, 482], [328, 508]]) dot(x, y, 4, 3.6, '#c3d483') } })
  // finger holes, whittled
  for (const [x, y] of [[126, 462], [162, 467], [304, 494]]) { dot(x, y, 10, 9, '#d3dc8c'); dot(x, y, 7, 7, '#24401f') }
  shape([[338, 522], [354, 530], [364, 512], [352, 494], [340, 500]], BE, { line: 5, dry: 0 })
}
L.handR = () => hand([], [[204, 474], [206, 500], [232, 514], [264, 504], [272, 472], [254, 448], [220, 450]], [[214, 500, 208, 462, 26, 22, 0], [234, 506, 230, 464, 27, 23, 0], [254, 502, 254, 466, 26, 22, 0], [262, 494, 296, 534, 24, 19, 3]])
L.head = () => {
  shape([[-50, 716], [60, 720], [138, 680], [164, 616], [186, 544], [158, 474], [70, 436], [-44, 430], [-136, 462], [-172, 536], [-148, 612], [-124, 672]], G, { shade: GS, shift: [-18, 16], line: 10, dry: 0, tone: .035, calm: 0 })
  facePlanes({ l: -172, r: 186, top: 690, chin: 436, eyes: [[-54, 616], [70, 626]], nose: [8, 560], mouth: [10, 500] }, G, GS, .7)
  onto(() => { soft(-50, 640, 80, 60, GL, .55); blush(-122, 522, 40, 30, '#e2603f', .62); blush(140, 530, 38, 28, '#e2603f', .58); soft(8, 446, 110, 24, '#ecdfa6', .5) }); spots([[-120, 628, 8], [-106, 652, 6], [140, 630, 8]])
}
L.front = () => {
  // hair like wet reeds round the dish
  const fr = [[-128, 684], [-80, 742], [10, 760], [100, 740], [150, 686], [186, 622, 1, 1], [134, 662], [128, 624, 1, 1], [84, 690], [58, 654, 1, 1], [34, 700], [-8, 660, 1, 1], [-28, 704], [-70, 650, 1, 1], [-76, 690], [-126, 620, 1, 1], [-124, 658], [-180, 610, 1, 1]]
  hairOf(fr, '#3b4a38', (x, y) => Math.atan2(y - 830, (x - 8) * 1.05), { shade: '#232e28', light: '#7f9468', len: 54, wide: 10, line: 8, ends: 12 })
  // the dish, filled right to the brim, and a drop that has him worried
  shape([[-92, 752], [-60, 782], [10, 790], [80, 782], [112, 754], [76, 732], [10, 722], [-58, 732]], '#f0e0ba', { shade: '#c09a6c', line: 8, dry: 0, shift: [-5, 9] })
  shape([[-70, 758], [-34, 774], [14, 778], [62, 774], [92, 758], [50, 746], [-24, 745]], '#7dbccb', { shade: '#4f8f9f', line: 4, dry: 0, inset: 1, shift: [-3, 8], strokes: false }); stroke([[-44, 762, .3], [-12, 769, 1], [20, 767, .3]], 6, '#f4fbff')
  stroke([[70, 740, 1], [82, 722, 1], [80, 704, .6]], 11, '#7dbccb'); stroke([[56, 790, .2], [66, 808, 1], [72, 816, .3]], 6, '#7dbccb'); dot(84, 830, 8, 10, '#7dbccb'); dot(82, 834, 3, 3, '#f4fbff')
}
const EY = [[-54, 616, 40, 42], [70, 626, 36, 38]]
// important, but kind: one brow a little higher, as if he is about to make an exception for you
const frown = () => { stroke([[-106, 662, .3], [-58, 682, 1], [-14, 670, .5]], 17, DK); stroke([[32, 684, .5], [76, 700, 1], [120, 682, .3]], 16, DK) }
L.eyesOpen = () => { for (const [x, y, a, b] of EY) { dot(x, y, a, b, '#fff1c0'); ink([[x - a, y], [x - a * .7, y + b * .7], [x, y + b], [x + a * .7, y + b * .7], [x + a, y], [x + a * .7, y - b * .7], [x, y - b], [x - a * .7, y - b * .7]], 7, { color: LN }); eye(x + 6, y - 6, 17, 20, '#8a4a1e'); stroke([[x - a * .7, y - b * .95, .2], [x, y - b * 1.25, .8], [x + a * .7, y - b * .95, .2]], 5, GS) } frown() }
L.eyesClosed = () => { for (const [x, y, a] of EY) stroke([[x - a, y + 4, .5], [x, y - 14, 1.1], [x + a, y + 6, .4]], 12, DK); frown() }
// short and hooked, like a turtle's; the chip is on the right
const BEAK = [[-60, 548], [-34, 586], [8, 604], [54, 588], [84, 552], [90, 524], [64, 528], [56, 540, 1, 1], [46, 524, 1, 1], [26, 518], [12, 488, 1, 1], [-4, 518], [-34, 526], [-66, 524]]
const upper = () => { shape(BEAK, BE, { shade: BES, line: 8, dry: 0, shift: [-6, 12], inside: brushed(BEAK, { size: 13, tone: .06 }) }); onto(() => soft(-6, 576, 32, 18, '#ffe9b8', .8)); dot(-6, 570, 5, 4, '#5a3422'); dot(26, 569, 5, 4, '#5a3422') }
L.mouthShut = () => { shape([[-52, 526], [10, 530], [78, 526], [48, 490], [10, 478], [-28, 490]], BES, { line: 7, dry: 0 }); upper(); stroke([[-66, 530, 1], [-84, 514, .2]], 7, LN); stroke([[90, 530, 1], [106, 516, .2]], 7, LN) }
L.mouthOpen = () => { shape([[-58, 530], [84, 530], [62, 462], [8, 432], [-42, 462]], '#5a2128', { line: 8, dry: 0, blots: 0, inset: 1, inside: () => dot(10, 462, 34, 18, '#dc6f5e') }); shape([[-50, 482], [-24, 460], [8, 452], [44, 460], [66, 484], [46, 440], [8, 422], [-32, 440]], BE, { shade: BES, line: 7, dry: 0 }); upper() }
