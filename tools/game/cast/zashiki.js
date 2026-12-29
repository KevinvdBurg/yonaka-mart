// Zashiki: the luck of the house, and she knows it. Black bob like a bell, red hemp-leaf kimono, a marble in her sash, a cloth ball and a milk tooth missing.
RIG = { neck: [4, 345], shoulderL: [-84, 310], shoulderR: [90, 310], walk: 'step', hand: [-170, 250] }
painted({ joints: [[-80, 292, 50], [82, 294, 50]], melt: { armL: [[-54, 314], [-104, 282]], armR_open: [[62, 318], [102, 274]] } })
const RD = '#cb4a34', RDS = '#8f2f2d', SK = '#f6d0ac', SKS = '#d3997b', HA = '#38242e', HAS = '#231720', OB = '#e2ab4a', OBS = '#a9752f', CR = '#f5e6c2', DK = '#33202a'
/** Hemp leaf, by hand: a star of six spokes with a leaf-edge round it, in crooked rows. All of it lies on one net, so where a sleeve runs out into the body the leaves meet. */
const asanoha = (a0, b0, x1, y1, s) => {
  const rows = Math.floor((b0 - 40) / (s * .866)), y0 = 40 + rows * s * .866, x0 = -190 + Math.floor((a0 + 190) / s) * s, odd = ((rows % 2) + 2) % 2
  const line = (a, b) => stroke([a, b], 3.6, '#f5c794', { wob: 1.2, in: .05, out: .05 }), h = s * .866
  g.save(); g.globalAlpha = .58
  for (let row = 0, y = y0; y < y1; y += h, row++) for (let x = x0 - ((row + odd) % 2) * s / 2; x < x1; x += s) {
    const A = [x, y], B = [x + s, y], C = [x + s / 2, y + h], D = [x + s * 1.5, y + h]
    for (const [p, q, t] of [[A, B, C], [B, D, C]]) { line(p, q); line(q, t); line(t, p); const m = [(p[0] + q[0] + t[0]) / 3, (p[1] + q[1] + t[1]) / 3]; for (const v of [p, q, t]) line(v, m) }
  }
  g.restore()
}
// combed down from the crown, every hair in its place: strands, but quiet ones
const fall = (x, y) => Math.atan2(y - 760, (x - 4) * .62), BOB = { shade: HAS, light: '#735a66', len: 96, wide: 12, lit: (x, y) => .62 - x / 340 * .5 + (y - 500) / 300 * .22 }
L.back = () => hairOf([[-166, 520], [-138, 614], [-40, 662], [70, 654], [164, 584], [176, 470], [184, 372, 1, 1], [100, 352], [-100, 348], [-200, 366, 1, 1], [-176, 460]], HA, fall, { ...BOB, line: 10, ends: 0 })
L.legs = () => { for (const [s, y] of [[-1, 0], [1, 8]]) {
  shape([[s * 24, 120], [s * 78, 122], [s * 78, 54 + y], [s * 108, 34 + y], [s * 106, 6 + y], [s * 66, y - 2], [s * 32, y], [s * 22, 32 + y]], SK, { shade: SKS, line: 7, dry: 0, shift: [-8, 8] })
  onto(() => blush(s * 90, 16 + y, 26, 18, '#e2603f', .45)); for (const x of [72, 88]) stroke([[s * x, y + 1], [s * (x + 4), y + 15, .3]], 4.5, '#a5563f')
} }
L.body = () => {
  const b = [[-58, 350], [4, 362], [64, 350], [108, 306], [114, 230], [142, 140], [178, 82, 1, 1], [74, 64], [6, 80], [-64, 62], [-168, 84, 1, 1], [-132, 160], [-106, 240], [-104, 308]]
  shape(b, RD, { shade: RDS, line: 9, shift: [-20, 14], inside: () => asanoha(-190, 40, 200, 380, 84) })
  fold([[-86, 180, .2], [-100, 130, 1], [-116, 86, .4]], 14, RDS, 1, .6); fold([[82, 180, .2], [98, 130, 1], [122, 84, .4]], 14, RDS, -1, .6)
  stroke([[4, 170, .5], [-8, 120, 1], [-6, 78, .5]], 7, lineOf(RD))
  stroke([[-160, 88, .8], [-64, 70, 1], [0, 84, .8]], 7, CR); stroke([[4, 84, .8], [74, 72, 1], [170, 86, .8]], 7, CR)
  shape([[-36, 356], [6, 316], [46, 356]], SK, { line: 0, dry: 0 })
  shape([[-58, 352], [-32, 360], [42, 274], [16, 262]], CR, { shade: '#cfa67a', shift: [-5, 5], line: 6, dry: 0 }); shape([[64, 350], [40, 362], [-8, 300], [14, 280]], CR, { shade: '#cfa67a', shift: [-5, 5], line: 6, dry: 0 })
  // a sash tied by herself, so the bow is where it should not be
  shape([[-110, 254], [0, 238], [116, 258], [122, 190], [0, 168], [-116, 186]], OB, { shade: OBS, line: 8, grain: 0, dry: 6, shift: [-8, 12] }); fold([[-100, 214, .3], [0, 194, 1], [106, 216, .3]], 11, OBS, 0, .6)
  shape([[58, 226], [20, 262], [6, 226], [22, 198]], OB, { shade: OBS, line: 6, dry: 0 }); shape([[64, 226], [98, 266], [118, 232], [98, 196]], OB, { shade: OBS, line: 6, dry: 0 }); shape([[56, 214], [40, 150], [66, 160], [82, 146], [78, 214]], OB, { shade: OBS, line: 6, dry: 0 }); dot(62, 224, 15, 17, OB); ink([[47, 224], [62, 241], [77, 224], [62, 207]], 5, { color: lineOf(OB) })
  // the marble
  dot(-62, 244, 19, 19, '#3f7f86'); dot(-64, 247, 14, 13, '#9ad0c4'); stroke([[-72, 238, .3], [-62, 248, 1], [-54, 242, .3]], 6, RD); dot(-69, 252, 4, 4, '#ffffff')
}
const hand = (f, p, back, line = 4.4, ink) => handOf(f, p, SK, { shade: SKS, line, back, ink })
L.armL = () => {
  hand([[-204, 266, -238, 290, 25, 21, -3], [-190, 270, -196, 306, 25, 21, 0]], [[-210, 232], [-218, 262], [-198, 284], [-168, 276], [-158, 246], [-176, 226]], [[-172, 262, -150, 290, 25, 21, 3]])
  shape([[-56, 342], [-108, 324], [-170, 270], [-208, 246], [-196, 132, 1, 1], [-122, 142], [-92, 226], [-68, 280]], RD, { shade: RDS, line: 8, shift: [-12, 10], inside: () => asanoha(-240, 110, -40, 350, 84) })
  fold([[-102, 272, .4], [-136, 240, 1], [-150, 164, .3]], 15, RDS, 1, .5); fold([[-78, 244, .5], [-98, 262, 1], [-126, 268, .2]], 12, RDS, 1, .42); stroke([[-200, 144, 1], [-160, 144, 1], [-122, 154, .8]], 12, CR)
}
// the cloth ball, wound in coloured thread: a layer of its own, so it can be thrown
L.propL_ball = () => {
  const c = [-198, 334], R = 72, round = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R] })
  shape(round, CR, { shade: '#cfa67a', line: 9, dry: 0, shift: [-10, 12], inside: () => {
    // a chrysanthemum of thread
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + .2, P = (q, d) => [c[0] - 6 + Math.cos(a + d) * q, c[1] + 6 + Math.sin(a + d) * q], col = [RD, '#3f7f78', OB][i % 3]; stroke([[...P(14, 0), .3], [...P(44, .26), 1], [...P(70, 0), .4]], 9, col); stroke([[...P(14, 0), .3], [...P(44, -.26), 1], [...P(70, 0), .4]], 9, col); stroke([[...P(20, 0), .4], [...P(58, 0), 1]], 4, tint(col, .35)) }
    dot(c[0] - 6, c[1] + 6, 13, 13, RD); soft(c[0] - 24, c[1] + 34, 40, 30, '#fff3d8', .5)
  } })
  // the tail of thread she never cuts
  stroke([[-240, 278, 1], [-262, 258, .8], [-250, 232, .8], [-268, 214, .2]], 5, RD)
}
L.armR = () => {
  // one finger to the cheek
  hand([[104, 346, 92, 404, 25, 21, 0]], [[98, 312], [90, 344], [112, 364], [142, 356], [150, 324], [128, 304]], [[128, 352, 110, 338, 24, 20, 0], [136, 336, 114, 322, 24, 20, 0], [108, 324, 98, 352, 23, 19, -2]], 3.4, '#a8735c')
  melted([[60, 336], [90, 290]], () => {
  shape([[62, 342], [92, 322], [104, 306], [128, 292], [156, 316], [178, 274], [204, 186], [200, 118, 1, 1], [130, 138], [94, 214], [72, 268]], RD, { shade: RDS, line: 8, shift: [-12, 10], inside: () => asanoha(50, 100, 220, 360, 84) })
  fold([[108, 262, .4], [136, 234, 1], [150, 160, .3]], 15, RDS, -1, .5); fold([[86, 236, .5], [104, 252, 1], [130, 254, .2]], 12, RDS, -1, .42); stroke([[196, 130, 1], [164, 136, 1], [130, 150, .8]], 12, CR) })
}
// the same arm, reaching out: the folded one has no paint for that, its sleeve lay in a heap over the arm (src/game/cast/rigs.ts, `open`)
L.armR_open = () => {
  hand([[206, 124, 222, 100, 25, 21, 3], [192, 120, 200, 92, 25, 21, 1], [177, 122, 180, 95, 24, 20, 0]], [[166, 160], [204, 162], [214, 138], [200, 116], [174, 114], [160, 136]], [[166, 140, 152, 118, 24, 20, -3]])
  shape([[62, 342], [92, 330], [124, 300], [168, 238], [206, 176], [226, 132, 1, 1], [146, 104, 1, 1], [122, 150], [96, 206], [70, 262]], RD, { shade: RDS, line: 8, shift: [-12, 10], inside: () => asanoha(40, 80, 240, 360, 84) })
  fold([[106, 270, .4], [142, 220, 1], [168, 150, .3]], 15, RDS, -1, .5); fold([[86, 236, .5], [106, 248, 1], [132, 248, .2]], 12, RDS, -1, .42); stroke([[222, 142, 1], [184, 126, 1], [148, 116, .8]], 12, CR)
}
L.head = () => {
  shape([[-128, 512], [-70, 592], [30, 606], [116, 560], [142, 466], [122, 388], [50, 338], [-40, 336], [-120, 380], [-146, 448]], SK, { line: 8, dry: 0, blots: 0 })
  facePlanes({ l: -146, r: 142, top: 540, chin: 336, eyes: [[-58, 470], [54, 474]], nose: [0, 428], mouth: [10, 384] }, SK, SKS, .8)
  onto(() => { blush(-92, 414, 44, 32, '#e2543c', .58); blush(90, 418, 42, 32, '#e2543c', .55); blush(-2, 430, 13, 10, '#e2543c', .45) })
  stroke([[-10, 432, .3], [-2, 422, 1], [10, 430, .3]], 5, '#a5563f')
}
const EYE = [[-58, 470], [54, 474]]
const brow = (d) => { stroke([[-92, 512 + d, .3], [-62, 522 + d, 1], [-34, 512 + d, .4]], 10, DK); stroke([[28, 518, .4], [58, 532 + d, 1], [90, 520 + d, .3]], 10, DK) }
L.eyesOpen = () => { EYE.forEach(([x, y]) => {
  shape([[x - 34, y + 2], [x - 14, y + 26], [x + 18, y + 26], [x + 35, y + 6], [x + 22, y - 24], [x - 16, y - 26]], '#fff6e0', { line: 0, dry: 0, blots: 0, inset: 0 })
  // both sliding to one side: she knows something
  eye(x + 13, y - 1, 18, 22, '#8a3f22'); stroke([[x - 42, y - 2, .3], [x - 16, y + 27, 1.1], [x + 18, y + 28, 1.1], [x + 44, y + 8, .4]], 11, DK); stroke([[x + 38, y + 16, 1], [x + 54, y + 24, .1]], 7, DK)
  stroke([[x - 14, y - 30, .2], [x + 6, y - 32, .8], [x + 24, y - 25, .2]], 4, '#c07a5c')
}); brow(0) }
L.eyesClosed = () => { EYE.forEach(([x, y]) => { stroke([[x - 38, y - 10, .4], [x, y + 16, 1.2], [x + 38, y - 8, .4]], 12, DK); stroke([[x + 34, y - 4, 1], [x + 50, y - 12, .1]], 7, DK) }); brow(0) }
L.mouthShut = () => {
  stroke([[-40, 392, .3], [-14, 380, 1], [20, 380, 1.1], [50, 396, .9], [66, 420, .15]], 9, '#5a2128')
  shape([[14, 382, 1, 1], [32, 386, 1, 1], [30, 370], [17, 367]], '#fff6e0', { line: 4, dry: 0, blots: 0, inset: 0 }); stroke([[62, 398, .2], [70, 410, .8], [80, 412, .2]], 5, '#a5563f')
}
L.mouthOpen = () => {
  shape([[-44, 402], [0, 394], [58, 412, 1, 1], [42, 366], [6, 350], [-28, 366]], '#5a2128', { line: 7, dry: 0, blots: 0, inset: 1, inside: () => dot(8, 362, 28, 13, '#dc6f5e') })
  for (const [x, w] of [[-20, 8], [24, 9]]) shape([[x - w, 400, 1, 1], [x + w, 402, 1, 1], [x + w - 2, 384], [x - w + 2, 383]], '#fff6e0', { line: 3.5, dry: 0, blots: 0, inset: 0 })
}
L.front = () => {
  // blunt fringe she cut herself, and the two heavy wings of the bob
  hairOf([[-146, 548], [-108, 510], [-122, 430], [-112, 358, 1, 1], [-204, 356, 1, 1], [-184, 460]], HA, fall, { ...BOB, line: 8, ends: 2 })
  hairOf([[128, 548], [158, 500], [186, 384, 1, 1], [124, 376, 1, 1], [134, 440], [112, 506]], HA, fall, { ...BOB, line: 8, ends: 2 })
  hairOf([[-162, 496], [-140, 592], [-50, 654], [54, 652], [146, 592], [168, 496], [126, 500, 1, 1], [116, 526, 1, 1], [64, 532], [40, 526, 1, 1], [34, 538, 1, 1], [-40, 532], [-118, 520, 1, 1], [-126, 496, 1, 1]], HA, fall, { ...BOB, line: 9, ends: 0 })
  stroke([[36, 644, .8], [58, 690, 1], [44, 724, .2]], 22, HA)
  shape([[30, 664], [-6, 690], [14, 706], [44, 682], [60, 716], [86, 706], [78, 678], [118, 684], [116, 658], [76, 654]], RD, { shade: RDS, line: 7, dry: 0 })
}
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.95, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
