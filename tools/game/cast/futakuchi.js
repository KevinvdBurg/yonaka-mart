// Futakuchi: broad and cheerful, apron over teal checks, and a second hungry mouth in the hair at the side of her head. They share a pocket, and two pairs of chopsticks.
RIG = { neck: [-20, 790], shoulderL: [-180, 735], shoulderR: [160, 735], walk: 'step', hand: [-330, 640] }
// in units of the finished figure
painted({ joints: [[-166, 688, 56], [150, 688, 56]], melt: { armL: [[-136, 684], [-196, 646]], armR: [[128, 690], [186, 650], [90, 520, 380, 780]] } })
const TE = '#2f8580', TES = '#1f5759', AP = '#f0e0ba', APS = '#c9a67c', SK = '#f0bf98', SKS = '#c98568', HA = '#3d2934', HAS = '#251a24', RD = '#c4502f', RDS = '#8a3029', HL = '#8a6272', DK = '#33202a'
/** Woven checks: broad pale bands and a thin dark thread, bending with the cloth. */
const checks = (x0, y0, x1, y1) => {
  g.save(); g.globalAlpha = .34
  for (let x = x0; x < x1; x += 74) stroke([[x, y0], [x + 10, (y0 + y1) / 2], [x, y1]], 24, '#a9d3b6', { in: .03, out: .03 })
  for (let y = y0; y < y1; y += 74) stroke([[x0, y + 10], [(x0 + x1) / 2, y - 14], [x1, y + 10]], 24, '#a9d3b6', { in: .03, out: .03 })
  g.globalAlpha = .6
  for (let x = x0 + 37; x < x1; x += 74) stroke([[x, y0], [x + 10, (y0 + y1) / 2], [x, y1]], 5, '#173f45', { in: .03, out: .03 })
  for (let y = y0 + 37; y < y1; y += 74) stroke([[x0, y + 10], [(x0 + x1) / 2, y - 14], [x1, y + 10]], 5, '#173f45', { in: .03, out: .03 })
  g.restore()
}
/** One bolt of cloth: body and sleeves lie on the same squares, so they meet in the shoulder where the sleeve runs out. */
const cloth_ = () => checks(-438, -4, 376, 884)
/** A rope of hair: fat twists, each lying over the next, down to a loose brush at the end. */
const rope = (pts, w) => {
  const s = curve(pts, false, 6), n = s.length, end = s[n - 1], bef = s[n - 9], a = Math.atan2(end[1] - bef[1], end[0] - bef[0])
  for (const d of [-.5, 0, .45]) stroke([[bef[0], bef[1], 1], [end[0], end[1], 1], [end[0] + Math.cos(a + d) * 44, end[1] + Math.sin(a + d) * 44, .1]], 22, HA, { in: .1, out: .6 })
  for (let i = n - 5; i >= 0; i -= 5) {
    const p = s[i], q = s[Math.min(n - 1, i + 3)], o = s[Math.max(0, i - 3)], d = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, tx = (q[0] - o[0]) / d, ty = (q[1] - o[1]) / d, h = w * .56 * (1 - .5 * i / n), P = (u, v) => [p[0] + tx * u - ty * v, p[1] + ty * u + tx * v], [p0, p1] = [P(-22, h * .7), P(22, -h * .6)], across = Math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    hairOf([P(-26, h * .9), P(2, h * 1.12), P(26, h * .7), P(34, -h * .3), P(26, -h), P(-2, -h * 1.08), P(-28, -h * .5), P(-34, h * .3)], HA, () => across, { shade: blend(HA, HAS, .6), light: blend(HA, HL, .6), line: 7, len: 52, wide: 9, ends: 0 })
  }
}
L.back = () => {
  // the hungry side of the head: a great swollen lobe of hair
  hairOf([[40, 1010], [116, 1058], [226, 1050], [316, 976], [334, 860], [280, 770], [170, 740], [80, 790]], HA, combed(200, 900, 90), { shade: HAS, light: blend(HA, HL, .75), len: 92, wide: 13, line: 11, ends: 8 })
  tufts([[120, 1058], [226, 1050], [316, 976], [334, 860], [280, 770], [200, 800], [200, 1000]], 13, 34, 11, lineOf(HA), 0, .42)
  rope([[-120, 960], [-250, 920], [-312, 790], [-262, 664], [-322, 584], [-396, 634]], 84)
}
L.legs = () => { for (const s of [-1, 1]) {
  shape([[s * 46, 150], [s * 118, 154], [s * 116, 60], [s * 46, 56]], AP, { shade: APS, line: 6, dry: 0 })
  shape([[s * 28, 60], [s * 90, 76], [s * 138, 62], [s * 164, 22], [s * 132, 0], [s * 32, 2]], '#8a5a3a', { shade: '#573525', line: 8, dry: 6, tone: .06 })
  stroke([[s * 52, 50, .4], [s * 84, 68, 1], [s * 126, 40, .4]], 13, RD)
} }
L.body = () => {
  // a pear: soft shoulders, a great comfortable skirt
  const b = [[-130, 786], [-10, 806], [110, 788], [194, 730], [214, 630], [198, 540], [246, 420], [270, 250], [250, 108, 1, 1], [100, 88], [-20, 104], [-130, 86], [-256, 106, 1, 1], [-272, 260], [-242, 430], [-200, 540], [-226, 640], [-210, 735]]
  shape(b, TE, { shade: TES, line: 10, shift: [-34, 20], cloth: 'linen', take: .5, inside: cloth_ })
  fold([[-226, 470, .2], [-244, 330, 1], [-238, 140, .4]], 20, TES, 1, .6); fold([[222, 470, .2], [242, 320, 1], [230, 140, .4]], 20, TES, -1, .6)
  shape([[-78, 798], [-10, 728], [58, 798]], SK, { line: 0, dry: 0 })
  shape([[-106, 794], [-74, 802], [18, 690], [-16, 674]], AP, { shade: APS, line: 6, dry: 0 }); shape([[88, 794], [54, 804], [-22, 706], [12, 686]], AP, { shade: APS, line: 6, dry: 0 })
  shape([[-154, 620], [130, 626], [178, 480], [206, 300], [214, 166, 1, 1], [80, 140], [-40, 158], [-206, 136, 1, 1], [-200, 300], [-178, 470]], AP, { shade: APS, shift: [-26, 16], line: 8, grain: -1.55, cloth: 'linen', tone: .045, calm: .7 })
  fold([[-126, 560, .2], [-138, 380, 1], [-166, 180, .3]], 18, '#a5764f', 1, .5); fold([[-40, 540, .2], [-30, 380, 1], [-52, 190, .3]], 16, '#a5764f', -1, .4); fold([[168, 470, .2], [180, 340, 1], [186, 200, .3]], 14, '#a5764f', -1, .45)
  stitch([[-196, 164], [-40, 186], [80, 168], [204, 192]], '#cfa678', 13, 10, 2.8)
  shape([[-196, 650], [0, 628], [194, 652], [190, 586], [0, 562], [-190, 586]], RD, { shade: RDS, line: 8, grain: 0, dry: 6 }); fold([[-180, 622, .3], [0, 598, 1], [180, 622, .3]], 11, RDS, 0, .5)
  shape([[76, 578], [122, 592], [160, 470], [126, 480], [112, 446], [90, 490]], RD, { shade: RDS, line: 7, dry: 3 })
  // one pocket, two pairs of chopsticks: red ones and green ones
  for (const [x, y, u, v, c] of [[50, 400, 86, 512, RD], [70, 400, 112, 508, RD], [100, 400, 152, 500, '#66743f'], [118, 400, 176, 490, '#66743f']]) { stroke([[x, y, 1], [u, v, .9]], 14, tint(c, -.45)); stroke([[x, y, 1], [u, v, .9]], 8, c) }
  shape([[28, 420], [90, 412], [156, 424], [148, 306], [96, 294], [40, 302]], AP, { shade: APS, line: 7, dry: 4 }); stitch([[38, 402], [90, 396], [148, 404]], '#cfa678', 11, 9, 2.8)
  patch([[-112, 330], [-60, 338], [-52, 282], [-106, 276]], '#7fa79a', '#d9cfa8')
}
const hand = (f, p, back) => handOf(f, p, SK, { shade: SKS, line: 5, back })
L.armL = () => {
  // held out, palm up. The cuff is sewn shut round the wrist
  shape([[-146, 764], [-222, 732], [-296, 650], [-344, 634], [-364, 580], [-336, 520], [-252, 520], [-192, 566], [-146, 630]], TE, { shade: TES, line: 9, shift: [-16, 14], cloth: 'linen', take: .5, inside: cloth_ })
  sleeveFolds([-180, 725], [-258, 606], [-352, 577], 100, TES, 1)
  band([[-338, 634], [-364, 626], [-374, 578], [-350, 526], [-326, 530], [-338, 580]], AP, { shade: APS })
}
L.handL = () => hand([[-400, 592, -458, 606, 33, 27, 2], [-396, 574, -450, 578, 32, 26, 0], [-388, 560, -432, 552, 30, 25, -2]], [[-352, 612], [-392, 612], [-416, 590], [-404, 556], [-372, 542], [-350, 552]], [[-370, 602, -386, 646, 32, 27, 3]])
// one finger: "one"
L.handL_point = () => hand([[-400, 596, -480, 602, 32, 26, 0]], [[-352, 612], [-392, 616], [-420, 596], [-412, 556], [-376, 542], [-350, 552]], [[-418, 578, -386, 578, 30, 25, 0], [-412, 558, -382, 560, 28, 24, 0], [-368, 604, -404, 620, 31, 26, -2]])
L.propL_rice = () => {
  shape([[-388, 712], [-350, 718], [-300, 642], [-306, 610], [-380, 602], [-434, 612], [-438, 642]], '#faf3dd', { shade: '#d8c7a0', line: 7, dry: 0, blots: 0 })
  for (const [x, y] of [[-372, 690], [-350, 676], [-392, 668], [-330, 650], [-408, 644]]) stroke([[x, y, .6], [x + 9, y + 3, 1]], 4, '#dccba4')
  shape([[-400, 652], [-350, 656], [-344, 606], [-402, 604]], '#3d4a34', { shade: '#28332a', line: 5, dry: 3 })
}
L.armR = () => {
  // fist on the hip, elbow out
  shape([[130, 776], [212, 734], [306, 612], [312, 550], [236, 476], [152, 460], [138, 520], [204, 570], [160, 654]], TE, { shade: TES, line: 9, shift: [-16, 14], cloth: 'linen', take: .5, inside: cloth_ })
  sleeveFolds([165, 725], [264, 570], [170, 498], 92, TES, -1)
  hand([], [[172, 526], [184, 484], [160, 450], [116, 452], [96, 486], [112, 520], [142, 532]], [[132, 512, 98, 498, 30, 26, 0], [132, 490, 96, 474, 30, 26, 0], [138, 468, 108, 450, 29, 25, 0], [156, 516, 128, 540, 30, 26, 2]])
  band([[158, 538], [184, 540], [208, 478], [182, 458], [168, 484]], AP, { shade: APS })
}
L.head = () => {
  hairOf([[-172, 930], [-146, 1040], [-30, 1088], [90, 1056], [134, 960], [124, 870], [-174, 860]], HA, combed(-20, 930), { shade: HAS, light: HL, line: 9, ends: 4 })
  const f = [[-138, 984], [-70, 1034], [30, 1032], [100, 980], [130, 896], [112, 824], [46, 772], [-30, 760], [-108, 780], [-166, 836], [-170, 912]]
  shape(f, SK, { line: 8, dry: 0 })
  facePlanes({ l: -168, r: 128, top: 1020, chin: 764, eyes: EYE, nose: [-32, 872], mouth: [-14, 820] }, SK, SKS, .85)
  onto(() => { soft(-50, 950, 100, 70, '#ffe6c0', .4); blush(-112, 852, 52, 40, '#e2543c', .58); blush(76, 856, 48, 38, '#e2543c', .55); soft(-30, 778, 60, 22, '#c98568', .35) })
  // a button of a nose, and freckles from years over a hot pan
  shape([[-52, 880], [-34, 892], [-12, 880], [-14, 862], [-34, 854], [-52, 864]], '#f0a886', { line: 5, dry: 0 }); onto(() => { blush(-32, 870, 20, 16, '#e2543c', .5); soft(-38, 880, 8, 6, '#fff0d2', .9) })
  for (const [x, y] of [[-124, 878], [-106, 884], [-92, 874], [62, 884], [80, 890], [94, 878]]) dot(x, y, 3.6, 3, '#b86a48')
}
const EYE = [[-88, 916], [24, 922]]
const brow = (d) => EYE.forEach(([x, y], i) => stroke([[x - 32, y + 48 + d + i * 8, .4], [x - 4, y + 66 + d + i * 8, 1.1], [x + 32, y + 50 + d + i * 2, .3]], 14, DK))
L.eyesOpen = () => { brow(0); EYE.forEach(([x, y]) => {
  shape([[x - 26, y + 2], [x - 10, y + 24], [x + 14, y + 24], [x + 27, y + 4], [x + 14, y - 18], [x - 12, y - 18]], '#fff3d8', { line: 0, dry: 0, blots: 0, inset: 0 })
  eye(x + 1, y + 2, 16, 19, '#7a4526'); stroke([[x - 32, y + 2, .4], [x - 10, y + 25, 1.1], [x + 16, y + 25, 1], [x + 36, y + 8, .2]], 9, DK)
}) }
L.eyesClosed = () => { brow(-4); EYE.forEach(([x, y]) => { stroke([[x - 32, y - 6, .4], [x, y + 20, 1.2], [x + 32, y - 4, .4]], 12, DK); stroke([[x + 34, y + 6, 1], [x + 46, y + 14, .2]], 4, '#a5563f') }) }
L.mouthShut = () => {
  shape([[-86, 834], [-50, 826], [-10, 824], [30, 830], [56, 844, 1, 1], [36, 806], [-14, 790], [-62, 800]], '#6a2630', { line: 6, dry: 0, blots: 0, inset: 1, inside: () => { shape([[-90, 850], [60, 856], [44, 818], [-12, 811], [-70, 816]], '#fff3d8', { line: 0, dry: 0, blots: 0, inset: 0 }); stroke([[-20, 834, 1], [-20, 808, 1]], 4, '#6a2630') } })
  stroke([[-98, 846, .5], [-86, 832, 1], [-90, 820, .2]], 5, '#a5563f'); stroke([[62, 856, .5], [56, 840, .8], [64, 828, .2]], 5, '#a5563f')
}
L.mouthOpen = () => {
  shape([[-96, 840], [-40, 828], [10, 828], [64, 850, 1, 1], [42, 794], [-14, 766], [-70, 786]], '#6a2630', { line: 8, dry: 0, blots: 0, inset: 1, inside: () => { dot(-12, 778, 38, 18, '#dc6f5e'); shape([[-86, 850], [52, 854], [36, 820], [-12, 812], [-66, 816]], '#fff3d8', { line: 3, dry: 0, blots: 0 }); stroke([[-20, 834, 1], [-20, 812, 1]], 4, '#6a2630') } })
}
const fangs = (list) => { for (const [x, y, w, h] of list) shape([[x - w / 2, y, 1, 1], [x + w / 2, y + 4, 1, 1], [x + w * .12, y + h]], '#fff3d8', { shade: '#dcc096', shift: [-3, 3], line: 5, dry: 0, blots: 0, inset: 0 }) }
const LIP = '#c4607a', LIPS = '#8d3d58'
L.backShut = () => {
  // pursed, waiting, two fangs out
  shape([[126, 906], [168, 938], [214, 926], [272, 946], [308, 922], [272, 878], [210, 868], [160, 876]], LIP, { shade: LIPS, line: 9, dry: 0, shift: [-6, 10] })
  onto(() => soft(190, 924, 40, 12, '#ffb9b0', .6))
  stroke([[122, 910, .4], [170, 906, 1], [216, 912, .8], [262, 904, 1], [316, 934, .3]], 9, DK)
  fangs([[166, 906, 24, -30], [254, 904, 28, -38]])
}
L.backOpen = () => {
  const m = [[108, 920], [146, 986], [212, 978], [284, 1006], [322, 926], [300, 838], [228, 796], [146, 826]]
  shape(m, '#4f1a28', { line: 10, dry: 0, blots: 0, inset: 2, inside: () => {
    dot(222, 846, 68, 42, '#dc6f5e'); stroke([[214, 886, 1], [224, 822, .3]], 7, '#a03e44')
    fangs([[134, 966, 30, -34], [172, 986, 32, -46], [214, 980, 30, -32], [258, 1000, 36, -54], [300, 972, 28, -34], [142, 838, 28, 34], [184, 812, 28, 24], [282, 824, 34, 46]])
  } })
  stroke([[100, 924, .5], [146, 998, 1], [214, 988, .8], [286, 1018, 1], [330, 926, .3]], 17, LIP); stroke([[106, 910, .5], [144, 814, 1.2], [230, 784, 1.2], [306, 832, 1], [330, 916, .3]], 17, LIP)
  stroke([[110, 940, .2], [148, 1002, .8], [206, 994, .2]], 4, '#f3a9a4')
}
L.front = () => {
  hairOf([[-172, 890], [-182, 996], [-116, 1062], [-10, 1084], [90, 1046], [134, 966], [138, 900], [100, 952], [56, 996], [14, 1006], [-4, 976], [-30, 1008], [-80, 996], [-128, 950], [-150, 880]], HA, combed(-20, 900, -4), { shade: HAS, light: HL, line: 8, ends: 8 })
  hairOf([[-92, 1064], [-106, 1118], [-44, 1160], [36, 1142], [56, 1086], [4, 1060]], HA, (x, y) => Math.atan2(y - 1050, x + 26) + 1.5, { shade: HAS, light: HL, len: 60, wide: 9, line: 10, ends: 3 })
  stroke([[-84, 1072, .6], [-20, 1056, 1], [50, 1080, .6]], 20, RD); stroke([[-70, 1074, .3], [-20, 1062, 1], [36, 1078, .3]], 5, '#ec8a5c')
  stroke([[-84, 1130, .6], [44, 1168, 1]], 11, '#a5703f'); dot(50, 1171, 14, 14, RD); dot(46, 1175, 4, 4, '#ffc49a')
  // the second rope curls up and round over the hungry mouth, ready to sneak a dumpling (front_dango)
  rope([[74, 1036], [180, 1112], [314, 1104], [392, 1010], [370, 920], [322, 952]], 66)
}
L.front_dango = () => {
  stroke([[318, 940, 1], [384, 1064, 1]], 10, '#a5703f')
  for (const [x, y, c] of [[340, 981, '#c3cc7e'], [357, 1013, '#f8edd0'], [375, 1046, '#e59a8a']]) shape([[x - 22, y], [x - 12, y + 18], [x + 12, y + 18], [x + 22, y], [x + 12, y - 18], [x - 12, y - 18]], c, { shade: tint(c, -.2), shift: [-5, 5], line: 6, dry: 0, blots: 0, inset: 1 })
}
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.93, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
