// Noppera: the faceless gentleman. Neat brown suit, round hat, white gloves that do all the talking.
RIG = { neck: [10, 950], shoulderL: [-130, 885], shoulderR: [140, 880], walk: 'step', hand: [-200, 870] }
// in units of the finished figure
painted({ glow: .1, joints: [[-124, 844, 56], [132, 842, 56]], melt: { armL: [[-90, 864], [-138, 810], [-178, 560, 0, 940]], armL_open: [[-84, 872], [-122, 816]], armR: [[94, 872], [132, 816]] } })
/** Tweed as one remembers it: a few rows of herringbone here and there and some flecks, after the brush. The whole net would shout louder than a man without a face can. */
const tweed = (b) => {
  const q = dice([[b[0], b[1]]], 21), light = tint(BR, .2), dark = tint(BR, -.3), n = (b[2] - b[0]) * (b[3] - b[1])
  g.save()
  for (let i = 0; i < n / 6000; i++) { const x = b[0] + q() * (b[2] - b[0]), y = b[1] + q() * (b[3] - b[1]), rows = 4 + Math.floor(q() * 6); for (const c of [0, 1]) for (let k = 0; k < rows; k++) { g.globalAlpha = .1 + q() * .12; stroke([[x + c * 17, y + k * 11 + (c ? 9 : 0), .8], [x + c * 17 + 15, y + k * 11 + (c ? 0 : 9), .8]], 2.8, k % 2 ? light : dark, { in: .1, out: .1, wob: .8 }) } }
  g.globalAlpha = .22; for (let i = 0; i < n / 2600; i++) dot(b[0] + q() * (b[2] - b[0]), b[1] + q() * (b[3] - b[1]), 2, 1.8, ['#d98a4a', '#e8d3a2', '#5f7f74', '#a8483a'][Math.floor(q() * 4)])
  g.restore()
}
const BR = '#7a5236', BRS = '#4f3327', DK = '#3f2b28', EGG = '#efdcc4', EGS = '#c3a794', GL = '#f4efe0', GLS = '#bfae9d', TIE = '#356b62'
L.legs = () => {
  shape([[-108, 500], [-6, 510], [-22, 290], [-36, 56], [-106, 54], [-112, 290]], DK, { shade: '#291b1d', line: 7, grain: -1.55, tone: .05 })
  shape([[0, 510], [108, 500], [112, 300], [132, 60], [62, 54], [30, 300]], DK, { shade: '#291b1d', line: 7, grain: -1.55, tone: .05 })
  fold([[-68, 440, .3], [-70, 260, 1], [-72, 90, .3]], 10, '#1f1319', -1, .5); fold([[62, 440, .3], [76, 260, 1], [96, 90, .3]], 10, '#1f1319', -1, .5)
  for (const [x, s2] of [[-72, -1], [88, 1]]) { fold([[x - 26, 260, .2], [x, 246, 1], [x + 24, 254, .2]], 9, '#1f1319', 0, .5); fold([[x - 28, 92, .2], [x, 78, 1], [x + 26, 88, .2]], 10, '#1f1319', 0, .5) }
  shape([[-112, 66], [-38, 68], [-30, 18], [-66, 0], [-158, 4], [-168, 26], [-134, 44]], '#2e1f20', { line: 7, dry: 4 })
  shape([[58, 66], [134, 70], [156, 46], [196, 30], [188, 4], [92, 0], [58, 18]], '#2e1f20', { line: 7, dry: 4 })
  stroke([[-140, 28, .3], [-108, 36, 1], [-86, 30, .2]], 5, '#8d7670'); stroke([[112, 30, .3], [142, 36, 1], [170, 26, .2]], 5, '#8d7670')
}
L.body = () => {
  const b = [[-60, 944], [22, 954], [96, 936], [166, 888], [156, 760], [134, 660], [150, 540], [162, 440, 1, 1], [70, 432], [8, 470, 1, 1], [-40, 432], [-150, 448, 1, 1], [-134, 560], [-120, 670], [-150, 780], [-158, 894]]
  shape(b, BR, { shade: BRS, line: 9, grain: -1.5, shift: [-34, 20], inside: tweed })
  // how the cloth hangs: from the button, from the arms, and at the hem
  fold([[-128, 860, .3], [-108, 760, 1], [-116, 690, .2]], 20, BRS); fold([[128, 850, .3], [112, 760, 1], [118, 690, .2]], 20, BRS, 1)
  fold([[2, 655, .3], [-50, 632, 1], [-112, 640, .2]], 15, BRS); fold([[22, 650, .3], [70, 630, 1], [122, 642, .2]], 15, BRS)
  fold([[-96, 560, .2], [-110, 500, 1], [-120, 450, .5]], 20, BRS); fold([[92, 560, .2], [112, 500, 1], [120, 444, .5]], 20, BRS, 1); fold([[-36, 560, .2], [-44, 500, 1], [-40, 440, .4]], 14, BRS)
  shape([[-44, 942], [10, 958], [62, 940], [12, 720]], GL, { shade: GLS, line: 5, dry: 0, shift: [-12, 4] })
  // a waistcoat somebody knitted
  shape([[-34, 862], [4, 800], [18, 716], [-16, 730]], '#c08a3c', { shade: '#87582a', line: 4, dry: 2, cloth: 'knit', thread: 9 }); shape([[50, 862], [20, 800], [14, 716], [40, 730]], '#c08a3c', { shade: '#87582a', line: 4, dry: 2, cloth: 'knit', thread: 9 })
  shape([[-6, 920], [24, 920], [20, 896], [38, 786], [12, 752], [-12, 790], [0, 896]], TIE, { shade: '#22463f', line: 6, dry: 4, shift: [-8, 4] })
  shape([[-60, 944], [-38, 944], [14, 716], [-4, 690], [-60, 790], [-40, 812], [-92, 860]], BR, { shade: BRS, line: 6, dry: 6, shift: [-12, 8] })
  shape([[84, 936], [62, 944], [14, 716], [34, 694], [86, 790], [68, 810], [118, 852]], BR, { shade: BRS, line: 6, dry: 6, shift: [-12, 8] })
  stroke([[14, 712, .6], [12, 600, 1], [8, 476, .4]], 6)
  fold([[-46, 930, .4], [-26, 850, 1], [8, 730, .4]], 9, '#2f1a1c', -1, .4); fold([[72, 926, .4], [54, 850, 1], [20, 730, .4]], 9, '#2f1a1c', 1, .4)
  stitch([[-22, 700], [-66, 780], [-46, 800]], '#9c7550', 6, 6, 2); stitch([[48, 704], [94, 782], [76, 804]], '#9c7550', 6, 6, 2)
  // the watch he cannot see, on its chain
  stroke([[32, 662, .8], [62, 628, 1], [96, 600, .8]], 3.4, '#c99a50', { in: .05, out: .05 }); dot(98, 598, 6, 6, '#e0b35c')
  for (const y of [660, 590]) { dot(34, y, 9, 10, '#d3a55a'); ink([[25, y], [34, y + 10], [43, y], [34, y - 10]], 4) }
  stroke([[-108, 590, .3], [-70, 598, 1], [-40, 590, .3]], 6); stroke([[58, 594, .3], [90, 600, 1], [128, 592, .3]], 6)
  shape([[76, 832], [92, 862], [106, 838], [116, 860], [124, 830]], '#c4523c', { line: 4, dry: 0, blots: 0 })
  stroke([[72, 830, .4], [126, 828, .4]], 6)
}
// white cotton gloves, a little warm from the lamps, three seams on the back
const glove = (fingers, palm, back) => handOf(fingers, palm, GL, { shade: '#b7a596', line: 4.6, glow: '#eab38c', back })
L.armL = () => {
  // raised, open: "you see?" The upper arm hangs from the shoulder, the forearm goes up from the elbow
  sleeveOf([
    [[-92, 916], [-146, 906], [-190, 850], [-262, 734], [-250, 698], [-212, 688], [-178, 716], [-140, 790], [-100, 860]],
    [[-262, 734], [-286, 790], [-296, 842], [-232, 860], [-206, 800], [-184, 744], [-184, 706], [-212, 688], [-248, 700]],
  ], BR, { shade: BRS, line: 8, dry: 12, shift: [-16, 14], inside: tweed })
  // the cloth gathers in the crook
  sleeveFolds([-126, 884], [-222, 724], [-264, 850], 74, BRS, 1); for (const y of [806, 822]) dot(-240, y, 5, 5, '#d3a55a')
}
// the same arm, hanging: shown as soon as the folded one goes somewhere (src/game/cast/rigs.ts, `open`)
L.armL_open = () => {
  const m = (q) => q.map(([x, ...r]) => [10 - x, ...r])
  shape(m([[104, 924], [170, 884], [202, 760], [220, 640], [232, 540], [174, 526], [156, 640], [132, 780]]), BR, { shade: BRS, line: 8, grain: -1.45, dry: 12, shift: [-18, 10], inside: tweed })
  sleeveFolds([-130, 880], [-176, 720], [-192, 536], 68, BRS, 1)
  for (const y of [552, 566]) dot(-206, y, 5, 5, '#d3a55a')
}
const cuffL = () => shape([[-294, 832], [-288, 862], [-228, 876], [-226, 846]], GL, { shade: GLS, line: 6, dry: 0 })
const PALM = [[-287, 868], [-294, 900], [-278, 924], [-246, 930], [-214, 918], [-206, 892], [-216, 868], [-246, 858]]
L.handL = () => {
  glove([[-222, 880, -168, 908, 29, 21, 5], [-280, 910, -318, 962, 24, 19, -4], [-262, 920, -276, 992, 25, 19, -2], [-242, 922, -236, 998, 25, 19, 1], [-222, 912, -196, 972, 24, 18, 3]], PALM)
  cuffL()
  stroke([[-268, 880, .2], [-246, 893, 1], [-226, 886, .2]], 4, '#c9ab94')
  for (const x of [-262, -246, -230]) stroke([[x, 922, .5], [x + (x + 246) * -.1, 904, .2]], 3, '#c9ab94')
}
// one finger up, the rest folded over the thumb
L.handL_point = () => {
  glove([[-264, 908, -267, 1010, 26, 19, 0]], [[-287, 868], [-294, 902], [-280, 926], [-246, 934], [-212, 922], [-204, 892], [-216, 868], [-246, 858]], [[-240, 926, -243, 894, 23, 21], [-221, 920, -224, 890, 22, 20], [-206, 880, -250, 890, 24, 20, 4]])
  cuffL()
}
// fingers together, bent round something
L.handL_grip = () => {
  glove([[-222, 882, -186, 924, 28, 22, 6], [-278, 906, -270, 960, 25, 20, -4], [-258, 914, -246, 966, 25, 20, -4], [-238, 912, -222, 956, 24, 19, -4]], PALM)
  cuffL(); for (const x of [-262, -246, -230]) stroke([[x, 918, .5], [x, 902, .2]], 3, '#c9ab94')
}
L.armR = () => {
  // hanging, fingers politely curled round his gloves' seam
  shape([[104, 924], [170, 884], [202, 760], [220, 640], [232, 540], [174, 526], [156, 640], [132, 780]], BR, { shade: BRS, line: 8, grain: -1.45, dry: 12, shift: [-18, 10], inside: tweed })
  sleeveFolds([140, 880], [186, 720], [202, 536], 68, BRS, -1)
  // mended at the elbow, neatly, by somebody else
  patch([[178, 700], [208, 706], [214, 658], [186, 650]], '#a8683a', '#d3a678')
  for (const y of [552, 566]) dot(216, y, 5, 5, '#d3a55a')
}
const cuffR = () => shape([[173, 536], [233, 548], [238, 516], [175, 503]], GL, { shade: GLS, line: 6, dry: 0 })
const BACK = [[176, 512], [234, 522], [244, 486], [230, 462], [204, 456], [178, 464], [168, 490]]
L.handR = () => {
  glove([[184, 498, 154, 462, 26, 20, 5], [236, 476, 240, 430, 22, 17, 3], [222, 468, 224, 418, 24, 18, 3], [204, 464, 203, 412, 24, 18, 2], [186, 470, 180, 422, 23, 18, 1]], BACK)
  cuffR(); for (const x of [192, 208, 224]) stroke([[x, 470, .5], [x + 2, 490, .2]], 3, '#c9ab94')
}
L.handR_grip = () => {
  glove([[186, 502, 158, 452, 27, 21, 5], [230, 474, 220, 428, 24, 19, 5], [210, 466, 200, 420, 25, 19, 5], [190, 468, 181, 424, 24, 19, 4]], BACK)
  cuffR(); for (const x of [192, 208, 224]) stroke([[x, 470, .5], [x + 2, 490, .2]], 3, '#c9ab94')
}
L.head = () => {
  shape([[-22, 970], [48, 972], [52, 930], [14, 914], [-26, 932]], EGG, { shade: EGS, line: 6, dry: 0, shift: [-16, 4], skin: true })
  const h = [[-88, 1092], [-40, 1156], [44, 1162], [110, 1110], [122, 1042], [88, 978], [30, 944], [-30, 954], [-80, 1006]]
  shape(h, EGG, { line: 8, dry: 0, skin: true })
  // an egg: light on one side, shade on the other, a few broad touches and nothing that could be a nose
  planes([[[[-60, 1040, .6], [-46, 1096, 1], [4, 1124, .5]], 34, 'light', .4], [[[104, 1100, .6], [112, 1040, 1.1], [82, 984, 1], [26, 954, .5]], 40, EGS, .5], [[[-60, 1000, .5], [-20, 962, 1], [30, 952, .7]], 26, EGS, .34], [[[-66, 1112, .5], [14, 1120, 1], [104, 1100, .8]], 20, '#a98a78', .3]], EGG, EGS)
  onto(() => { soft(-26, 1078, 62, 70, '#fff3da', .75); soft(76, 990, 60, 70, '#c98d74', .4); blush(-46, 1012, 34, 22, '#e2705a', .5); blush(66, 1014, 30, 20, '#e2705a', .46); soft(14, 1032, 22, 30, '#fff3da', .5); soft(24, 1006, 26, 12, '#c98d74', .3) })
  // an ear, the one feature he kept
  shape([[108, 1052], [134, 1064], [142, 1030], [122, 1004], [108, 1016]], EGG, { shade: EGS, line: 6, dry: 0, blots: 2, skin: true })
  onto(() => blush(124, 1034, 20, 26, '#e2705a', .5))
  stroke([[118, 1044, .2], [130, 1034, 1], [120, 1018, .2]], 4)
}
const shadow = (pts, a) => { g.save(); g.globalAlpha = a; stroke(pts, 13, '#8d6a62', { in: .4, out: .4 }); g.restore() }
L.eyesOpen = () => { shadow([[-52, 1066], [-24, 1082], [6, 1070]], .55); shadow([[40, 1072], [68, 1086], [94, 1070]], .55) }
L.eyesClosed = () => { shadow([[-52, 1060], [-24, 1052], [6, 1062]], .65); shadow([[40, 1064], [68, 1056], [94, 1066]], .65) }
L.mouthShut = () => shadow([[-6, 998], [18, 992], [44, 1000]], .3)
L.mouthOpen = () => { g.save(); g.globalAlpha = .5; dot(20, 992, 20, 14, '#8d6a62'); g.restore() }
L.front = () => {
  g.save(); g.translate(18, 1122); g.rotate(-.14); g.translate(-18, -1122)
  shape([[-84, 1124], [-78, 1194], [-34, 1232], [42, 1234], [94, 1196], [108, 1124]], BR, { shade: BRS, line: 9, grain: -1.3, shift: [-28, 18] })
  shape([[-86, 1150], [12, 1140], [110, 1150], [108, 1120], [12, 1108], [-84, 1120]], DK, { line: 6, dry: 6, tone: .04 })
  fold([[-40, 1190, .3], [6, 1206, 1], [50, 1192, .3]], 14, BRS, 0, .4)
  shape([[-148, 1134, 1, 1], [-80, 1122], [14, 1110], [112, 1122], [170, 1140, 1, 1], [140, 1104], [14, 1088], [-118, 1102]], BR, { shade: BRS, line: 9, grain: 0, shift: [-8, 16] })
  stroke([[-40, 1210, .2], [0, 1222, 1], [30, 1218, .2]], 6, '#a98465')
  g.restore()
}
// the head sits a little to one side
for (const n of ['head', 'eyesOpen', 'eyesClosed', 'mouthShut', 'mouthOpen', 'front']) { const draw = L[n], neck = [...RIG.neck]; L[n] = () => { g.save(); g.translate(...neck); g.rotate(-0.08); g.translate(-neck[0], -neck[1]); draw(); g.restore() } }
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.955, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
