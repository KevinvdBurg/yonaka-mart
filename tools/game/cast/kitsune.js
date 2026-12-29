// Kitsune: a fox wearing a polished woman. Rust and ivory autumn kimono, hair rolled up into two points, a fan, two small teeth when she grins.
// The tail shows only in mirrors. On the hem and the sleeve: a few orange hairs. She is moulting; say one word and she curses your kettle.
RIG = { neck: [6, 925], shoulderL: [-78, 865], shoulderR: [92, 862], tail: [40, 420], walk: 'glide', hand: [-70, 790] }
// in units of the finished figure; the arm with the fan melts by itself (meltIn): the fan lies over that shoulder
painted({ joints: [[-86, 796, 56], [91, 794, 56]], melt: { armR: [[69, 823], [104, 758]], armL_open: [[-65, 822], [-102, 763]], armR_open: [[78, 822], [115, 763]] } })
/** Only the sleeve itself runs out into the body, from nothing left at `a` to whole at `b`; what is beside it on the same layer stays. */
const meltIn = (pts, a, b) => { const q = g.createLinearGradient(...a, ...b); for (let i = 0; i <= 8; i++) { const t = i / 8; q.addColorStop(t, `rgba(0,0,0,${1 - t * t * (3 - 2 * t)})`) } g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = q; g.lineWidth = 7; trace(curve(pts, true)); g.fill(); g.stroke(); g.restore() }
const RU = '#b5492f', RUS = '#7c2d2a', IV = '#f0e2c0', IVS = '#c9a983', GO = '#d99f3f', SK = '#f3cfae', SKS = '#cf9478', HA = '#3b2630', HAS = '#241820', HL = '#7d5560', FOX = '#cf7430', FOXS = '#8f4324', MO = '#66743f'
const leaf = (x, y, k, a, c) => {
  const Q = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * k, y + (u * Math.sin(a) + v * Math.cos(a)) * k, 1, 1]
  shape([Q(0, 30), Q(7, 10), Q(27, 17), Q(17, 0), Q(30, -12), Q(7, -10), Q(0, -20), Q(-7, -10), Q(-30, -12), Q(-17, 0), Q(-27, 17), Q(-7, 10)], c, { line: 0, dry: 0, blots: 0, inset: 1, wob: 1.6, strokes: false })
  stroke([Q(0, 22), Q(2, 0), Q(-3, -34)].map((p, i) => [p[0], p[1], [.2, .8, .6][i]]), 2.2 * k, tint(c, -.24))
}
const hairs = (list) => list.forEach(([x, y, a]) => { for (const d of [-.5, 0, .45]) stroke([[x, y, .5], [x + Math.cos(a + d) * 13, y + Math.sin(a + d) * 13 + 3, 1], [x + Math.cos(a + d) * 27, y + Math.sin(a + d) * 27, .2]], 3, '#eb9a48') })
L.tail = () => {
  const t = [[20, 430], [130, 470], [262, 452], [352, 520], [380, 650], [352, 772], [420, 880, 1, 1], [512, 800], [562, 650], [528, 460], [420, 322], [260, 270], [120, 300], [30, 370]]
  const way = (x, y) => x < 260 ? .1 : x < 420 && y < 480 ? .7 : 1.45
  shape(t, FOX, { shade: FOXS, shift: [-34, 30], line: 10, dry: 0, strokes: false, inside: (b) => pelt(b, (x, y) => y > 716 + 24 * Math.sin(x * .05) ? IV : FOX, way, { size: 40 }) })
  tufts(t, 30, 26, 7, lineOf(FOX), .05, .9)
}
L.legs = () => {
  for (const [x, y] of [[-62, 6], [44, 0]]) {
    shape([[x - 34, y + 60], [x + 22, y + 62], [x + 32, y + 24], [x + 4, y + 10], [x - 46, y + 14], [x - 48, y + 34]], IV, { shade: IVS, line: 6, dry: 0 })
    shape([[x - 56, y + 18], [x + 40, y + 22], [x + 36, y], [x - 48, y - 2]], '#5a2c2e', { shade: '#3a1c24', line: 6, dry: 3 })
    stroke([[x - 38, y + 34, .5], [x - 24, y + 48, 1], [x - 4, y + 30, .5]], 9, RU)
  }
}
const BODY = [[-62, 902], [8, 920], [80, 900], [128, 850], [112, 740], [94, 652], [130, 540], [142, 400], [120, 250], [132, 140], [196, 62], [246, 24, 1, 1], [90, 34], [-40, 22], [-196, 16, 1, 1], [-150, 96], [-108, 220], [-114, 380], [-126, 520], [-88, 650], [-106, 740], [-116, 846]]
L.body = () => {
  shape(BODY, RU, { shade: RUS, shift: [-34, 18], line: 10, grain: -1.52, take: .45, inside: () => {
    // the hem dyed like mist, the leaves lying thick at the bottom and only one or two higher up
    shape([[-230, 0], [-196, 150], [-120, 178], [-56, 128], [10, 182], [70, 214], [136, 150], [210, 128], [270, 0]], IV, { shade: IVS, line: 0, inset: 2, dry: 6, strokes: false })
    for (const [x, y, k, a, c] of [[-92, 92, 1.9, .4, RU], [34, 108, 1.6, -.7, GO], [120, 82, 1.7, 1.1, RUS], [-24, 58, 1.2, 2.2, GO], [-66, 232, 1.4, -1.2, GO], [74, 280, 1.7, .3, IV], [-70, 420, 1.2, 1.6, IV], [92, 456, 1.1, -.4, GO]]) leaf(x, y, k, a, c)
  } })
  fold([[62, 640, .3], [96, 520, 1], [88, 330, .7], [128, 120, .3]], 20, RUS, -1, .55); fold([[-84, 620, .3], [-88, 430, 1], [-78, 250, .3]], 18, RUS, 1, .5)
  fold([[-40, 610, .2], [-54, 480, 1], [-66, 330, .2]], 14, RUS, -1, .4); fold([[92, 836, .2], [80, 790, 1], [84, 752, .2]], 13, RUS, 1, .5)
  // the overlap of the skirt, one long sweep
  stroke([[56, 640, .4], [8, 470, 1], [-16, 250, 1], [-66, 34, .4]], 8, lineOf(RU))
  hairs([[-146, 74, 1.9], [-10, 330, 1.2]])
  shape([[-44, 900], [8, 862], [60, 900], [22, 914]], SK, { line: 0, dry: 0 })
  shape([[-66, 906], [-40, 912], [26, 832], [56, 772], [24, 768], [-12, 826]], IV, { shade: IVS, line: 6, dry: 0, shift: [-8, 8] })
  shape([[84, 900], [56, 910], [20, 846], [-30, 778], [2, 768], [46, 822]], IV, { shade: IVS, line: 6, dry: 0, shift: [-8, 8] })
  stitch([[74, 896], [40, 838], [-8, 780]], '#dcb878', 6, 9, 2.6)
  // obi, its cord, and what hangs from it: a tea cup no larger than a chestnut. Two, if you count the one in the mirror.
  shape([[-112, 750], [0, 726], [114, 754], [106, 640], [0, 616], [-98, 642]], IV, { shade: IVS, line: 8, grain: 0, dry: 6, cloth: 'linen', inside: () => { for (const [x, y, k, a] of [[-68, 706, .9, .5], [66, 704, 1, -.6], [8, 650, .7, 1.7]]) leaf(x, y, k, a, GO) } })
  stroke([[-106, 690, .8], [-10, 666, 1], [110, 696, .8]], 17, MO); stroke([[-100, 694, .4], [-10, 671, 1], [104, 700, .4]], 4, '#a7ad69')
  stroke([[-28, 668, 1], [-34, 628, .8], [-30, 590, .8]], 6, MO)
  shape([[-52, 594], [-10, 594], [-14, 562], [-24, 550], [-40, 550], [-49, 564]], '#8fb0a2', { shade: '#587a72', line: 5, dry: 0, shift: [-5, 5] }); stroke([[-46, 578, .6], [-30, 575, 1], [-15, 579, .5]], 4, '#e8f0dc')
  shape([[-46, 684], [-30, 692], [-12, 682], [-14, 660], [-32, 654], [-46, 664]], GO, { shade: '#9a6426', line: 5, dry: 0 })
}
const hand = (f, p, back) => handOf(f, p, SK, { shade: SKS, line: 4.2, back })
const sleeveLeaves = (list) => list.forEach(([x, y, k, a, c]) => leaf(x, y, k, a, c ?? GO))
L.armL = () => {
  // the fan, open in her hand beside the cheek: an autumn moon over grass
  const c = [-158, 786], R = 206, a0 = .95, a1 = 2.45, pts = [[c[0] + 8, c[1] - 6]]
  for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8, rr = R + (k % 2 ? -9 : 8); pts.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr, 1, 1]) }
  shape(pts, IV, { shade: IVS, line: 8, dry: 0, shift: [-10, 12], tone: .04, calm: .8, inside: () => {
    dot(-196, 926, 40, 39, RU); g.save(); g.globalAlpha = .5; dot(-206, 936, 24, 22, '#e58a4c'); g.restore()
    for (const [x, y, dx, dy] of [[-292, 860, 22, 74], [-268, 846, 0, 70], [-150, 850, 32, 62], [-176, 846, 6, 76], [-112, 890, 24, 66]]) stroke([[x, y, 1], [x + dx * .4, y + dy * .6, .8], [x + dx, y + dy, .15]], 7, MO)
  } })
  for (let k = 1; k < 8; k++) { const a = a0 + (a1 - a0) * k / 8; stroke([[c[0], c[1], 1], [c[0] + Math.cos(a) * R * .93, c[1] + Math.sin(a) * R * .93, .4]], 3.4, '#a87c58') }
  // long sleeve falling from a bent arm
  const sl = [[-66, 892], [-114, 868], [-190, 762], [-232, 704], [-252, 560], [-268, 420, 1, 1], [-186, 396], [-104, 430], [-92, 600], [-112, 716], [-118, 756], [-142, 794], [-164, 762], [-86, 836]]
  g.save(); g.globalCompositeOperation = 'destination-out'; trace(curve(sl, true)); g.fill(); g.restore() // no fan behind the shoulder, where the sleeve runs out
  shape(sl, RU, { shade: RUS, line: 9, grain: -1.5, shift: [-22, 14], take: .45, inside: () => {
    shape([[-290, 380], [-272, 490], [-210, 466], [-150, 500], [-80, 470], [-90, 380]], IV, { shade: IVS, line: 0, inset: 1, dry: 3, strokes: false })
    sleeveLeaves([[-208, 454, 1.5, .3, RU], [-142, 446, 1.1, 1.9], [-154, 590, 1.3, -1], [-214, 660, .9, 1.5, IV]])
  } })
  fold([[-106, 850, .3], [-156, 770, 1], [-186, 720, .2]], 15, RUS, -1, .5); fold([[-206, 716, .2], [-190, 620, 1], [-208, 500, .3]], 18, RUS, 1, .55); fold([[-104, 742, .2], [-134, 720, 1], [-176, 716, .2]], 13, RUS, 0, .5)
  meltIn(sl, [-70, 884], [-110, 818])
  hairs([[-196, 556, 1.4]])
  hand([], [[-192, 754], [-172, 786], [-140, 796], [-122, 776], [-136, 748], [-168, 738]], [[-154, 788, -116, 796, 23, 18, 3], [-152, 773, -110, 777, 23, 18, 2], [-156, 758, -116, 758, 22, 17, 0], [-172, 774, -154, 814, 23, 18, -3]])
}
L.armR = () => {
  hand([[150, 340, 142, 288, 23, 17, -3], [165, 334, 162, 274, 24, 18, 0], [181, 338, 182, 284, 23, 17, 3]], [[146, 384], [190, 386], [200, 344], [186, 322], [152, 322], [140, 346]], [[150, 356, 126, 314, 23, 18, -4]])
  shape([[56, 898], [114, 874], [150, 790], [198, 660], [240, 520], [262, 368, 1, 1], [178, 340], [104, 376], [98, 520], [108, 640], [86, 760]], RU, { shade: RUS, line: 9, grain: -1.5, shift: [-22, 14], take: .45, inside: () => {
    shape([[80, 330], [84, 450], [140, 424], [196, 462], [290, 430], [290, 320]], IV, { shade: IVS, line: 0, inset: 1, dry: 3, strokes: false })
    sleeveLeaves([[206, 412, 1.5, -.4, RU], [140, 398, 1.1, 1.4], [186, 560, 1.3, 1], [140, 690, .9, 2, IV]])
  } })
  fold([[92, 840, .3], [124, 760, 1], [138, 660, .2]], 15, RUS, 1, .5); fold([[180, 650, .2], [186, 560, 1], [222, 440, .3]], 18, RUS, -1, .5); fold([[116, 620, .2], [126, 540, 1], [120, 460, .2]], 14, RUS, 1, .45)
}
// without the fan, both hands gone into the sleeves: how she stands and waits (src/game/cast/held.ts)
const folded = (m, more) => {
  shape(m([[-66,892],[-114,868],[-172,782],[-216,694],[-206,640],[-190,560],[-184,462,1,1],[-112,440],[-20,456,1,1],[-6,560],[18,640],[22,716,1,1],[-40,722],[-112,736],[-100,790],[-82,840]]), RU, { shade: RUS, line: 9, grain: -1.5, shift: [-22, 14], take: .45, inside: () => {
    shape(m([[-210,430],[-200,514],[-140,494],[-80,520],[-28,560],[-14,640],[-12,730],[40,730],[40,430]]), IV, { shade: IVS, line: 0, inset: 1, dry: 3, strokes: false })
    sleeveLeaves(more)
  } })
  fold(m([[-106,850,.3],[-150,770,1],[-178,712,.2]]), 15, RUS, -1, .5); fold(m([[-176,672,.2],[-130,676,1],[-60,690,.2]]), 14, RUS, 0, .5); fold(m([[-160,640,.2],[-128,580,1],[-132,500,.3]]), 16, RUS, 1, .5)
}
L.armL_open = () => folded((q) => q, [[-146,484,1.4,.3,RU], [-66,500,1,1.9], [-104,590,1.2,-1], [-176,700,.9,1.5,IV]])
L.armR_open = () => folded((q) => q.map(([x, ...r]) => [14 - x, ...r]), [[164,490,1.4,-.4,RU], [80,494,1,1.4], [116,600,1.2,1], [180,716,.9,2,IV]])
// a wide brow and a chin that comes to a point: under the powder it is still a fox
const FACE = [[-114, 1062], [-66, 1116], [18, 1128], [100, 1106], [128, 1048], [114, 992], [72, 944], [14, 902], [-40, 936], [-92, 984], [-118, 1024]]
L.head = () => {
  shape([[-16, 946], [44, 948], [50, 900], [10, 868], [-26, 902]], SK, { shade: SKS, line: 6, dry: 0, shift: [-14, 6] })
  hairOf([[-140, 1040], [-150, 1108], [-96, 1160], [16, 1172], [124, 1150], [166, 1084], [156, 1006], [116, 950], [70, 984], [-80, 996], [-112, 956], [-136, 990]], HA, combed(8, 1030, 14), { shade: HAS, light: HL, line: 9, ends: 5 })
  shape(FACE, SK, { line: 7, dry: 0 })
  facePlanes({ l: -112, r: 124, top: 1112, chin: 906, eyes: EYE, nose: [4, 1002], mouth: [14, 955] }, SK, SKS, .8)
  onto(() => { soft(-10, 1040, 90, 70, '#fff0d2', .45); blush(-70, 982, 34, 24, '#e2603f', .5); blush(88, 988, 30, 22, '#e2603f', .46); blush(14, 994, 15, 12, '#dc5a40', .42) })
  stroke([[-6, 1046, .1], [-2, 1016, .7], [-8, 992, 1], [6, 985, .9], [22, 990, .3]], 4.6, '#a5563f')
}
const EYE = [[-46, 1026], [58, 1031]]
// two soft smudges, painted high on the forehead, as ladies did a thousand years ago; the left one asks a question
const brows = (d = 0) => { shape([[-74, 1078 + d], [-52, 1096 + d], [-28, 1092 + d], [-34, 1078 + d], [-54, 1078 + d]], '#6a434a', { line: 0, dry: 0, blots: 0, inset: 0 }); shape([[44, 1084 + d * .3], [66, 1092 + d * .3], [90, 1080 + d * .3], [84, 1070 + d * .3], [62, 1076 + d * .3]], '#6a434a', { line: 0, dry: 0, blots: 0, inset: 0 }) }
L.eyesOpen = () => { brows(6); EYE.forEach(([x, y], i) => {
  const s = i ? 1 : -1, U = (u, v) => [x + s * u, y + v]
  shape([U(-27, -5), U(-6, 6), U(18, 9), U(31, 10), U(20, -7), U(0, -14), U(-17, -12)], '#fff3d8', { line: 0, dry: 0, blots: 0, inset: 0 })
  // amber, half behind a heavy lid: she is not impressed, and she is enjoying herself
  dot(x + 2, y - 3, 12.5, 11.5, '#6e3216'); dot(x + 2, y - 5, 9.5, 8, '#dd9232'); dot(x + 2, y - 3, 5, 9, '#2a161c'); dot(x - 3, y + 1, 3.6, 3.4, '#fff8e2')
  stroke([[...U(-31, -8), .3], [...U(-8, 7), .9], [...U(16, 11), 1.1], [...U(38, 18), .2]], 10, '#33202a')
  stroke([[...U(-18, 13), .2], [...U(4, 20), .8], [...U(28, 21), .2]], 3.6, '#b8705a')
  stroke([[...U(-18, -15), .2], [...U(2, -19), .8], [...U(22, -11), .3]], 3.4, '#b8705a')
  stroke([[...U(24, 13), .8], [...U(40, 23), .9], [...U(50, 33), .1]], 7, '#c9503a')
}) }
L.eyesClosed = () => { brows(0); EYE.forEach(([x, y], i) => {
  const s = i ? 1 : -1, U = (u, v) => [x + s * u, y + v]
  stroke([[...U(-30, -6), .3], [...U(-2, 10), 1.1], [...U(26, 0), .8], [...U(36, -8), .2]], 10, '#33202a')
  stroke([[...U(24, 9), .8], [...U(40, 19), .9], [...U(50, 29), .1]], 7, '#c9503a')
}) }
const fang = (x, y, w, h) => shape([[x - w, y, 1, 1], [x + w, y, 1, 1], [x + w * .2, y - h, 1, 1]], '#fff3d8', { line: 3.5, dry: 0, blots: 0, inset: 0, wob: .4 })
L.mouthShut = () => {
  shape([[-14, 957], [2, 966], [14, 960], [26, 967], [42, 960], [16, 942]], '#c23f31', { line: 0, dry: 0, blots: 0, inset: 0 })
  stroke([[-34, 966, .2], [-14, 954, .9], [14, 954, 1], [42, 958, 1], [66, 978, .15]], 6, '#5a2128')
}
L.mouthOpen = () => {
  shape([[-34, 970], [-8, 962], [16, 966], [40, 963], [66, 978, 1, 1], [48, 944], [18, 926], [-12, 940]], '#5a2128', { line: 6, dry: 0, blots: 0, inset: 1, inside: () => dot(18, 936, 22, 11, '#d5695a') })
  fang(-8, 962, 5, 10); fang(42, 963, 5, 11)
}
L.front = () => {
  // piled up and pinned, and the end of it curls over like the tip of a tail. Coincidence.
  hairOf([[-22, 1140], [-62, 1166], [-58, 1204], [-14, 1226], [42, 1222], [96, 1236], [150, 1196, 1, 1], [100, 1194], [86, 1160], [50, 1136]], HA, (x) => x < 0 ? .5 : x < 70 ? .1 : -.25, { shade: HAS, light: HL, len: 66, wide: 9, line: 9, ends: 4 })
  // centre parting, two great wings swept back over the ears
  hairOf([[16, 1138], [-50, 1156], [-124, 1132], [-168, 1070], [-166, 1000], [-128, 962], [-104, 988], [-112, 1040], [-84, 1086], [-36, 1112], [10, 1122]], HA, combed(8, 1030, 400), { shade: HAS, light: HL, line: 9, ends: 4 })
  hairOf([[6, 1138], [70, 1158], [140, 1136], [184, 1076], [184, 1008], [146, 966], [120, 992], [128, 1044], [104, 1088], [56, 1114], [12, 1122]], HA, combed(12, 1030, -400), { shade: HAS, light: blend(HA, HL, .7), line: 9, ends: 4 })
  stroke([[-46, 1150, .5], [16, 1138, 1], [76, 1152, .5]], 16, RU); stroke([[-36, 1152, .3], [16, 1142, 1], [60, 1150, .3]], 4, '#ec8a5c')
  stroke([[-118, 1000, .8], [-124, 960, .8], [-104, 912, .15]], 9, HA); stroke([[134, 1000, .8], [138, 960, .7], [122, 922, .15]], 8, HA)
  // the leaf comb
  stroke([[-10, 1158, .6], [-96, 1186, 1]], 10, GO); leaf(-92, 1184, 1.9, .7, GO); leaf(-58, 1172, 1.1, -.4, '#d5603a')
  for (const [x, y] of [[-128, 1146], [-140, 1122]]) { stroke([[x + 10, y + 26], [x, y + 4]], 3.4, GO); dot(x, y, 8, 9, GO) }
}
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.93, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
