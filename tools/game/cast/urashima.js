// Urashima: a young fisherman out of time. Indigo jacket, straw skirt, topknot, rod on the shoulder, lacquer box under one arm. He only went out for lunch.
RIG = { neck: [8, 915], shoulderL: [-118, 850], shoulderR: [128, 850], walk: 'step', hand: [-90, 640] }
painted({ tone: .08, joints: [[-112, 806, 56], [122, 806, 56]], melt: { armL: [[-88*.945, 884*.945], [-134*.945, 834*.945]] } })
const BL = '#3f6a9c', BLS = '#294369', BD = '#2c4a78', ST = '#dcb765', STS = '#9d7538', STD = '#7d5a2e', SK = '#cf8a5c', SKS = '#955536', SKD = '#7c4129', HA = '#3f2826', HAS = '#251619', LQ = '#4a2230', LQS = '#2a121f', RD = '#cc4a38', GO = '#e2b554', CR = '#f0e0ba'
const skin = (fingers, palm, back) => handOf(fingers, palm, SK, { shade: SKS, line: 4.6, glow: '#d9553c', back })
L.legs = () => { for (const s of [-1, 1]) {
  const o = s > 0 ? 8 : 0, f = (p) => { const q = p.map(([x, y, ...z]) => [s * x + (s > 0 ? o : 0), y, ...z]); return s > 0 ? q : q.reverse() }
  // faded short trousers, under the straw
  shape(f([[24, 440], [118, 444], [104, 300], [40, 296]]), '#6f7f8f', { shade: '#48566b', line: 8, dry: 4 })
  shape(f([[38, 286], [108, 288], [100, 226], [108, 160], [96, 62], [58, 60], [44, 160], [46, 226]]), SK, { shade: SKS, line: 8, dry: 0, shift: [-16, 10] })
  onto(() => blush(s * 72 + o, 226, 22, 18, '#d9553c', .32)); fold(f([[56, 212, .2], [72, 204, 1], [90, 212, .2]]), 7, SKS, 0, .5)
  // straw sandals, sand still on them
  shape(f([[46, 74], [106, 74], [142, 44], [150, 22], [126, 8], [56, 8], [40, 30]]), SK, { shade: SKS, line: 7, dry: 0, shift: [-10, 8] }); for (const x of [108, 124]) stroke(f([[x, 24, 1], [x + 7, 36, .2]]), 3.6, SKD)
  shape(f([[32, 20], [96, 14], [158, 22], [156, 2], [96, -4], [34, 2]]), ST, { shade: STS, line: 6.4, dry: 0, shift: [-6, 6] }); for (let x = 44; x < 152; x += 13) stroke(f([[x, 16, .7], [x + 5, 2, 1]]), 3.4, STS)
  stroke(f([[56, 20, .6], [86, 58, 1], [122, 20, .6]]), 11, STS); stroke(f([[58, 22, .5], [86, 57, 1], [120, 22, .5]]), 5, ST)
} }
L.body = () => {
  shape([[-60, 918], [74, 920], [78, 640], [-60, 636]], SK, { shade: SKS, line: 0, dry: 0 })
  onto(() => { soft(8, 902, 76, 30, SKD, .5); soft(6, 780, 34, 70, '#ffd2a0', .3) })
  stroke([[-30, 836, .2], [-6, 822, 1], [6, 830, .2]], 4.6, SKD); stroke([[12, 830, .2], [26, 822, 1], [48, 836, .2]], 4.6, SKD)
  // a shell on a string: she threaded it
  stroke([[-34, 912, .8], [-8, 838, 1], [10, 800, .8]], 4, CR, { in: .05, out: .05 }); stroke([[52, 914, .8], [28, 840, 1], [12, 800, .8]], 4, CR, { in: .05, out: .05 })
  shape([[12, 806], [30, 790], [34, 770], [12, 760], [-10, 770], [-6, 790]], '#f6d9c4', { shade: '#d58f80', shift: [-4, 4], line: 5, dry: 0, blots: 0, inset: 1 }); for (const x of [2, 12, 22]) stroke([[12, 800, .4], [x + (x - 12) * .4, 766, 1]], 2.6, '#d58f80')
  for (const s of [-1, 1]) {
    const p = [[36, 924], [112, 902], [150, 850], [148, 720], [168, 552], [96, 540], [26, 566], [46, 700], [58, 800]].map((q) => [s * q[0] + 8, q[1]])
    shape(s > 0 ? p : p.slice().reverse(), BL, { shade: BLS, line: 9, dry: 6, grain: -1.5, cloth: 'cotton', shift: [-24, 16], inside: () => {
      // waves along the hem, printed by hand, none like the next
      g.save(); g.globalAlpha = .85; for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const x = s * (24 + i * 26 + (k & 1) * 13) + 8 + r(-2, 2), y = 640 + k * 21 + r(-2, 2); for (const q of [11, 5.5]) stroke([[x - q, y, .5], [x, y + q, 1], [x + q, y, .5]], 3, '#a3bdcc', { in: .1, out: .1, wob: .6 }) } g.restore()
    } })
    fold([[s * 142 + 8, 716, .5], [s * 118 + 8, 730, 1], [s * 88 + 8, 768, .2]], 16, BLS, s > 0 ? 1 : -1, .4)
  }
  for (const s of [-1, 1]) { const q = [[s * 30 + 8, 924], [s * 58 + 8, 916], [s * 72 + 8, 800], [s * 62 + 8, 700], [s * 44 + 8, 560], [s * 16 + 8, 566], [s * 34 + 8, 700], [s * 46 + 8, 800]]; shape(s > 0 ? q : q.reverse(), BD, { shade: '#1d3052', line: 6, dry: 2, shift: [-6, 6] }); stitch([[s * 50 + 8, 900], [s * 60 + 8, 800], [s * 50 + 8, 700], [s * 34 + 8, 590]], '#c3bfa8', 12, 11, 4.2) }
  patch([[92, 800], [132, 796], [128, 752], [90, 758]], '#8fb0b4')
  // the straw skirt: sheaves side by side, each with its own fall
  shape([[-134, 604], [8, 616], [152, 604], [196, 470], [226, 312], [150, 290], [8, 298], [-140, 290], [-216, 308], [-184, 466]], STS, { shade: STD, line: 8, dry: 0, shift: [-26, 18], tone: .06 })
  for (const n of [0, 1]) for (let i = 0; i < 9 - n; i++) { const u = (i + .5 + n * .5) / 9 * 2 - 1, x = 8 + u * 132, X = 8 + u * 206, y = (n ? 306 : 282) + r(-10, 12), w = 27, m = (x + X) / 2 + u * 8
    shape([[x - 12, 596], [x + 12, 596], [m + w * .8, 440], [X + w, y + 14], [X + w * .3, y - 8, 1, 1], [X - w * .2, y + 10], [X - w * .8, y - 4, 1, 1], [X - w * 1.05, y + 22], [m - w * .8, 440]], n ? ST : '#c99f4f', { shade: STS, line: 5, dry: 0, blots: 3, shift: [-9, 6], tone: .07, size: 11, way: () => Math.atan2(-300, X - x) })
    for (const k of [-.5, 0, .5]) stroke([[x + k * 12, 584, .5], [m + k * w, 440, 1], [X + k * w * 1.2, y + 16, .3]], 3.2, k ? '#b48a44' : '#e2c27a') }
  for (let i = 0; i < 58; i++) { const u = (i * .618) % 1 * 2 - 1, X = 8 + u * 212, y = 300 + r(-6, 16) + Math.abs(u) * 10, l = r(22, 52); stroke([[X - u * 12, y + 56, .3], [X, y, 1], [X + u * 8 + r(-7, 7), y - l, .15]], r(6, 11), i % 3 ? (i % 2 ? '#c99f4f' : ST) : STS, { in: .3, out: .6 }) }
  // rope belt with a hanging end
  shape([[-140, 612], [8, 598], [158, 614], [156, 576], [8, 558], [-140, 574]], '#c08d4c', { shade: '#7d5630', line: 7, dry: 0, shift: [-8, 8] }); for (let x = -128; x < 156; x += 19) stroke([[x, 574 - 14 + Math.abs(x - 8) * .1, .6], [x + 13, 604 + Math.abs(x - 8) * .06, 1]], 5, '#7d5630')
  stroke([[70, 584, 1], [84, 520, 1], [76, 462, .7]], 13, '#7d5630', { in: .05, out: .15 }); stroke([[70, 584, 1], [84, 520, 1], [76, 464, .7]], 7, '#d3a562', { in: .05, out: .15 }); dot(70, 584, 16, 14, '#c08d4c'); ink([[54, 584], [70, 598], [86, 584], [70, 570]], 4, { color: '#5f3c22' })
}
L.armL = () => {
  shape([[-92, 898], [-146, 878], [-198, 790], [-256, 690], [-238, 650], [-176, 652], [-138, 720], [-88, 806]], BL, { shade: BLS, line: 9, dry: 4, cloth: 'cotton', shift: [-16, 14] })
  sleeveFolds([-118, 850], [-184, 740], [-216, 660], 74, BLS, 1)
  stroke([[-246, 672, .8], [-212, 652, 1], [-176, 664, .8]], 15, BD, { in: .05, out: .05 }); stitch([[-240, 676], [-212, 660], [-180, 672]], '#b9b7a6', 7, 7, 2.6)
  // forearm under the box
  shape([[-236, 668], [-196, 688], [-150, 640], [-80, 606], [-58, 584], [-74, 556], [-130, 562], [-204, 604]], SK, { shade: SKS, line: 8, dry: 0, shift: [-8, 12] })
  // the lacquer box, tied shut with red cord. She said not to open it.
  g.save(); g.translate(-138, 664); g.rotate(.14)
  shape([[-92, -62, 1, 1], [92, -58, 1, 1], [96, 46, 1, 1], [-96, 42, 1, 1]], LQ, { shade: LQS, line: 8, dry: 0, blots: 4, shift: [-14, 10], tone: .05, calm: .8 })
  shape([[-106, 42, 1, 1], [104, 48, 1, 1], [98, 88, 1, 1], [0, 98], [-100, 82, 1, 1]], '#5a2a38', { shade: LQS, line: 8, dry: 0, blots: 4, shift: [-10, 10], tone: .05, calm: .8 })
  onto(() => { soft(-40, 74, 58, 10, '#ffb890', .6); soft(-62, 4, 20, 44, '#e08a78', .3) })
  stroke([[-86, -48], [84, -45]], 4, GO); stroke([[-98, 49], [98, 54]], 4, GO)
  for (const [x, y] of [[-60, -26], [-34, -10], [40, -26], [66, -8]]) for (const k of [1, .55]) stroke([[x - 20 * k, y, .5], [x, y + 19 * k, 1], [x + 20 * k, y, .5]], 3.8, GO)
  stroke([[-6, 92, 1], [-2, -62, 1]], 14, RD, { in: .02, out: .02 }); stroke([[-9, 88, .5], [-6, -58, .5]], 3.4, '#f59a80'); stroke([[-98, 4], [94, 10]], 11, RD, { in: .02, out: .02 })
  for (const s of [-1, 1]) { shape([[-4, 10], [-4 + s * 22, 36], [-4 + s * 46, 30], [-4 + s * 40, 8]], RD, { shade: '#8f3030', shift: [-4, 4], line: 5, dry: 0, blots: 0 }); stroke([[-4, 8, 1], [-4 + s * 14, -18, .9], [-4 + s * 24, -40, .5]], 9, RD) }
  shape([[-16, 9], [-4, 20], [8, 9], [-4, -3]], RD, { shade: '#8f3030', shift: [-3, 3], line: 5, dry: 0, blots: 0 })
  g.restore()
  skin([], [[-104, 590], [-62, 602], [-40, 588], [-44, 564], [-72, 552], [-104, 560]], [[-88, 572, -74, 616, 24, 21, 3], [-68, 572, -50, 612, 24, 21, 3], [-50, 574, -30, 600, 22, 19, 3]])
}
L.propRb = () => {
  // the rod rests on the shoulder and runs off behind, line and float swinging
  pole([[74, 726, 18], [180, 860, 18], [330, 1049, 16], [480, 1219, 12], [564, 1306, 6]], '#dcae60', { line: 8 })
  for (const [x, y] of [[180, 860], [268, 972], [396, 1125], [494, 1234]]) stroke([[x - 11, y + 9], [x + 11, y - 9]], 7, '#7a4a2c')
  for (let i = 0; i < 6; i++) stroke([[84 + i * 6.5 - 9, 740 + i * 8 + 7], [84 + i * 6.5 + 9, 740 + i * 8 - 7]], 6, RD)
  stroke([[564, 1304, .8], [600, 1180, .6], [590, 1020, .8], [604, 940, .6]], 3.4, '#efe6d0', { in: .05, out: .05 })
  shape([[584, 946], [604, 974], [624, 944], [606, 900]], RD, { shade: '#8f3030', shift: [-5, 5], line: 7, dry: 0, inside: () => stroke([[578, 946], [630, 944]], 13, CR, { in: .02, out: .02 }) })
  stroke([[606, 902, 1], [604, 872, .9], [590, 862, .8], [586, 878, .3]], 5, '#4c4350')
}
L.armR = () => {
  shape([[190, 660], [232, 690], [206, 742], [158, 800], [104, 806], [100, 760], [146, 712]], SK, { shade: SKS, line: 8, dry: 0, shift: [-12, 8] })
  const ux = .62, uy = .78, cx = 110, cy = 780, at = (t, n) => [cx + ux * t - uy * n, cy + uy * t + ux * n]
  skin([], [at(-44, -20), at(-36, 22), at(0, 32), at(36, 24), at(42, -18), at(0, -36)], [-30, -10, 10, 30].map((t) => [...at(t, -14), ...at(t + 3, 22), 24, 21, 0]))
  skin([[...at(20, -30), ...at(52, -6), 25, 21, 3]], [at(8, -30), at(20, -20), at(30, -30), at(18, -40)])
  melted([[96, 890], [134, 842]], () => {
  shape([[96, 902], [152, 884], [206, 800], [252, 706], [234, 668], [176, 664], [148, 730], [92, 810]], BL, { shade: BLS, line: 9, dry: 4, cloth: 'cotton', shift: [-18, 14] })
  sleeveFolds([128, 850], [190, 750], [212, 668], 70, BLS, -1)
  stroke([[174, 676, .8], [212, 668, 1], [246, 698, .8]], 15, BD, { in: .05, out: .05 }); stitch([[178, 684], [210, 677], [240, 702]], '#b9b7a6', 7, 7, 2.6) })
}
// chin up, a little to one side: he is asking the way
const tilt = (f) => () => { g.save(); g.translate(8, 915); g.rotate(-.05); g.translate(-8, -915); f(); g.restore() }
L.head = tilt(() => {
  shape([[-34, 948], [50, 950], [46, 900], [8, 882], [-30, 900]], SKS, { shade: SKD, line: 6, dry: 0 })
  for (const s of [-1, 1]) { shape([[8 + s * 104, 1040], [8 + s * 136, 1056], [8 + s * 152, 1026], [8 + s * 132, 986], [8 + s * 104, 990]], SK, { shade: SKS, line: 7, dry: 0, shift: [-5, 5] }); onto(() => blush(8 + s * 132, 1022, 15, 18, '#d9553c', .5)); stroke([[8 + s * 122, 1036, .3], [8 + s * 136, 1026, 1], [8 + s * 122, 1008, .3]], 4, SKD) }
  shape([[-110, 1060], [-66, 1130], [40, 1142], [118, 1094], [130, 1012], [110, 946], [54, 902], [-16, 897], [-82, 932], [-116, 1000]], SK, { line: 8, dry: 0, blots: 0 })
  facePlanes({ l: -116, r: 130, top: 1092, chin: 897, eyes: [[-44, 1036], [62, 1040]], nose: [8, 994], mouth: [10, 948] }, SK, SKS, .4); planes([[[[124, 1070, .7], [126, 1000, 1.1], [100, 944, 1], [54, 914, .5]], 34, 'shade', .3], [[[-56, 1070, .5], [-10, 1084, 1], [40, 1080, .4]], 30, '#e2a070', .3]], SK, SKS) // the lamp of the recipe is too pale for skin this brown
  onto(() => { blush(-66, 978, 34, 25, '#e0533c', .55); blush(84, 982, 32, 25, '#e0533c', .52); soft(8, 1096, 120, 40, SKD, .3) })
  for (const [x, y] of [[-82, 992], [-66, 984], [-52, 994], [-70, 1000], [70, 996], [86, 988], [100, 998]]) dot(x, y, 3.2, 2.8, '#a5583a')
  // a nose that has been in the sun
  shape([[-8, 1002], [6, 1012], [24, 1006], [32, 990], [16, 980], [-4, 983], [-14, 992]], '#d77f56', { line: 4.6, dry: 0, blots: 0 }); onto(() => { blush(10, 994, 24, 17, '#e0533c', .5); soft(4, 1002, 8, 5, '#ffe6cc', .8) })
})
const EYE = [[-44, 1036], [62, 1040]]
const brows = (k) => EYE.forEach(([x, y], i) => { const s = i ? 1 : -1; stroke([[x - s * 28, y + 48 + k, .9], [x + s * 2, y + 55 + k, 1.1], [x + s * 32, y + 38 + k, .3]], 14, HA) })
L.eyesOpen = tilt(() => { brows(0); EYE.forEach(([x, y]) => {
  shape([[x - 25, y - 1], [x - 12, y + 22], [x + 12, y + 23], [x + 25, y + 1], [x + 14, y - 20], [x - 14, y - 20]], '#fff6e4', { line: 0, dry: 0, blots: 0, inset: 0 })
  eye(x + 1, y + 1, 17, 21, '#7a4a2a'); stroke([[x - 28, y + 3, .4], [x - 2, y + 25, 1.1], [x + 28, y + 5, .4]], 8, HAS) }) })
L.eyesClosed = tilt(() => { brows(-6); EYE.forEach(([x, y]) => stroke([[x - 28, y - 4, .4], [x, y + 9, 1.1], [x + 28, y - 3, .4]], 9, HAS)) })
L.mouthShut = tilt(() => { stroke([[-36, 960, .4], [-14, 943, 1], [22, 940, 1.1], [58, 964, .4]], 8, '#6a2a28'); stroke([[-44, 966, .3], [-36, 960, 1], [-34, 952, .2]], 5, SKD); stroke([[64, 972, .3], [58, 964, 1], [58, 955, .2]], 5, SKD); stroke([[-4, 922, .1], [12, 919, .8], [28, 923, .1]], 5, SKS) })
L.mouthOpen = tilt(() => shape([[-38, 964], [8, 958], [58, 968], [44, 930], [12, 918], [-22, 930]], '#6a2028', { line: 6, dry: 0, blots: 0, inset: 1, inside: () => { shape([[-40, 970], [62, 976], [50, 951], [8, 946], [-28, 950]], '#fbf0d8', { line: 0, dry: 0, blots: 0 }); dot(12, 922, 24, 11, '#dc7566') } }))
L.front = tilt(() => {
  // the topknot, tied with a strip of her sleeve
  shape([[0, 1160], [-30, 1192], [-34, 1226], [-4, 1246], [36, 1238], [70, 1216], [106, 1230, 1, 1], [82, 1186], [40, 1158]], HA, (x, y) => Math.atan2(y - 1150, x - 18), { shade: HAS, light: '#7b4d3a', len: 48, wide: 9, line: 8, ends: 5 })
  const h = [[-124, 1010], [-140, 1092], [-92, 1156], [0, 1182], [96, 1160], [148, 1090], [136, 1008, 1, 1], [122, 1056], [104, 1082], [88, 1062, 1, 1], [70, 1108], [34, 1088, 1, 1], [18, 1118], [-20, 1086, 1, 1], [-30, 1116], [-72, 1078, 1, 1], [-84, 1096], [-104, 1050]]
  hairOf(h, HA, (x, y) => Math.atan2(y - 1190, (x - 18) * .8), { shade: HAS, light: '#7b4d3a', len: 62, wide: 11, line: 8, ends: 8 })
  // salt wind: it never lies down
  for (const q of [[[-126, 1100], [-154, 1108], [-172, 1098, .1]], [[-108, 1140], [-136, 1160], [-158, 1160, .1]], [[136, 1106], [160, 1124], [172, 1120, .1]]]) stroke(q.map((p, i) => [p[0], p[1], [1, .8, .1][i]]), 15, HA, { in: .02, out: .6 })
  stroke([[-14, 1172, .8], [18, 1163, 1], [54, 1172, .8]], 23, '#2f5f60', { in: .05, out: .05 }); stroke([[-14, 1173, .8], [18, 1164, 1], [54, 1173, .8]], 16, '#7fb8ac', { in: .05, out: .05 })
  shape([[50, 1172], [84, 1166], [110, 1146, 1, 1], [98, 1140], [56, 1160]], '#7fb8ac', { shade: '#4c8482', shift: [-3, 3], line: 5, dry: 0, blots: 0 })
})
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.945, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
