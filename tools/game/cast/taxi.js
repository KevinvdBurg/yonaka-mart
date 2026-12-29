// The night taxi driver: tall and unhurried, a pine-green waistcoat over a comfortable middle, white gloves, a towel round the neck, and a moustache you could hang a hat on.
RIG = { neck: [24, 915], shoulderL: [-118, 850], shoulderR: [128, 842], walk: 'step', hand: [196, 700] }
painted({ joints: [[-134, 842, 58], [144, 834, 58]], melt: { armL: [[-96, 860], [-150, 836]], armR: [[106, 856], [158, 830]], armR_open: [[106, 856], [158, 830]] } })
// --- shared by the human regulars (same text in each file, so every drawing stands alone) ---
/** Storybook hands: soft palm, short thick fingers in one group, a chubby thumb. Wrist at (x, y), fingers along the angle `a`, thumb on the side of `f` (1 or -1). */
const HANDS = {
  rest: { d: [[42,-21,68,-23,23,19,-3],[47,-7,82,-8,24,20,-2],[46,8,81,8,24,20,2],[42,21,70,24,23,19,3]], t: [16,20,50,42,27,21,-5] },
  open: { d: [[40,-22,70,-42,23,19,-2],[48,-9,90,-17,24,20,-1],[48,7,92,10,24,20,1],[42,21,78,35,23,19,2]], t: [12,22,34,60,27,21,4] },
  carry: { d: [[40,-20,56,-20,23,21],[45,-7,64,-7,24,22],[45,7,64,7,24,22],[40,20,57,20,23,21]], t: [20,18,44,32,25,20,-6] },
  grip: { d: [], b: [[14,-24,18,20,21,19,-3],[29,-26,33,22,22,20,-3],[44,-24,47,20,22,19,-3],[57,-18,58,12,20,17,-2]], t: [6,16,30,34,25,21,-6] },
}
const PALM_ = [[-12,-19],[10,-29],[38,-31],[55,-16],[57,8],[42,30],[14,30],[-12,19]]
function handAt(kind, x, y, a, k, f, col, sh, o = {}) {
  const c = Math.cos(a), s = Math.sin(a), P = ([u, v, ...z]) => [x + (u * c - v * f * s) * k, y + (u * s + v * f * c) * k, ...z], D = ([u, v, p, q, w = 24, z = 20, b = 0]) => [...P([u, v]), ...P([p, q]), w * k, z * k, b * k * f], h = HANDS[kind]
  handOf([...h.d.map(D), ...(o.over ? [] : [D(h.t)])], PALM_.map(P), col, { shade: sh, line: o.line ?? 4, glow: o.glow ?? '#e0664c', back: [...(h.b ?? []).map(D), ...(o.over ? [D(h.t)] : [])] })
  // a bare wrist runs on into the arm, no bracelet
  if (o.bare) { shape([[-30,-17],[4,-19],[4,19],[-30,17]].map(P), col, { line: 0, dry: 0, blots: 0, inset: 0 }); const q = P([6, 0]); soft(q[0], q[1], 22 * k, 20 * k, col, .8) }
  return P
}
/** A ring that is thin all round: glasses. */
function ringOf(x, y, rx, ry, w, col) { g.save(); g.strokeStyle = col; g.lineWidth = w; trace(curve(wob(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * .628) * rx, y + Math.sin(i * .628) * ry]), 1.2), true)); g.stroke(); g.restore(); stroke([[x + rx * .9, y - ry * .5, .3], [x + rx * .3, y - ry * .97, 1], [x - rx * .6, y - ry * .8, .2]], w * .9, col) }
/** Clean skin: one flat warm tone, light from the upper left and a rosy shade, no rings. */
function skinOf(pts, col, sh, o = {}) {
  shape(pts, col, { line: o.line ?? 6, dry: 0, blots: 0, inset: 0 }); const b = bbox(pts), w = b[2] - b[0], h = b[3] - b[1]
  onto(() => { soft(b[0] + w * .36, b[1] + h * .66, w * .5, h * .42, blend(col, '#fff0cf', .6), .6); soft(b[2] - w * .04, b[1] + h * .3, w * .34, h * .5, sh, .42); soft(b[0] + w * .56, b[1], w * .5, h * .16, sh, .5) })
}
/** Eye: dark and warm, with a lamp in it, under a lid drawn by one brush stroke. lid: [inner lift, middle lift, outer lift]; s: -1 left, 1 right. */
function look_(x, y, rx, ry, s, iris, lid, w = 6, col = '#33202a') {
  eye(x, y, rx, ry, iris); stroke([[x - s * rx * 1.75, y + ry * lid[0], .5], [x, y + ry * lid[1], 1.1], [x + s * rx * 1.95, y + ry * lid[2], .7]], w, col)
}
const shut_ = (x, y, rx, up, s, w = 6, col = '#33202a') => stroke([[x - s * rx, y, .45], [x, y + up, 1.15], [x + s * rx * 1.1, y - 1, .5]], w, col)
/** Nose: rosy, no line round it, only the brush under it. */
function noseOf(pts, col, under, w = 4.5, line = '#8a4a40') {
  const b = bbox(pts), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, q = g.createLinearGradient(0, b[3], 0, b[1]); q.addColorStop(0, col + '00'); q.addColorStop(.6, col + 'e0'); q.addColorStop(1, col); g.fillStyle = q; trace(curve(pts, true)); g.fill()
  onto(() => { blush(cx + 2, b[1] + (b[3] - b[1]) * .3, (b[2] - b[0]) * .56, (b[3] - b[1]) * .34, '#e0563f', .34); soft(cx - (b[2] - b[0]) * .14, cy + (b[3] - b[1]) * .02, 9, 7, '#fff0da', .85) }); stroke(under, w, line)
}
const earOf = (x, y, s, k, col, sh) => { const e = [[0,24],[22,30],[32,8],[24,-20],[6,-28],[-6,-12]].map(([u, v]) => [x + u * s * k, y + v * k]); skinOf(e, col, sh, { line: 5 }); onto(() => blush(x + 16 * s * k, y - 2 * k, 20 * k, 24 * k, '#e0563f', .5)); stroke([[x + 8 * s * k, y + 14 * k, .3], [x + 21 * s * k, y + 5 * k, 1], [x + 11 * s * k, y - 12 * k, .2]], 3.6, '#a35a4b') }
const cheeks = (list, a = .5) => onto(() => { for (const [x, y, rx, ry] of list) blush(x, y, rx, ry, '#e2543c', a) })
const lines_ = (list, w, col) => { for (const q of list) stroke(q.map((p, i) => [p[0], p[1], p[2] ?? (i === 1 ? 1 : .25)]), w, col) }
/** A straight thing with a clean edge: a handle, a strap, a pen. */
const rod = (x0, y0, x1, y1, w, col, o = {}) => { const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d * w / 2, ny = (x1 - x0) / d * w / 2; shape([[x0 + nx, y0 + ny, 1, 1], [x1 + nx, y1 + ny, 1, 1], [x1 - nx, y1 - ny, 1, 1], [x0 - nx, y0 - ny, 1, 1]], col, { shade: tint(col, -.32), shift: [-w * .2, w * .2], line: 4, dry: 0, blots: 0, inset: 0, wob: .6, ...o }) }
const V = '#44705f', VS = '#274846', SH = '#c3d8d8', SHS = '#8199a6', PT = '#594a52', PTS = '#362c36', SK = '#dfa27c', SKS = '#ad6852', CAP = '#3a4878', CAPS = '#232a50', HA = '#b9b0a8', HAS = '#7f7478', TW = '#fbf1d8', TWS = '#d0b48c', GL = '#fbf5e6', GLS = '#c4b2a2', GO = '#e0b35c', KN = '#7d4d38'
/** Grey hair: violet in the shade, warm white where the lamp is. */
const WH = (o) => ({ shade: HAS, light: '#ece4d8', len: 46, wide: 8, line: 5, ...o })
L.legs = () => {
  for (const q of [[[-104,500],[2,500],[-14,280],[-28,76],[-36,50],[-102,50],[-108,76],[-110,270]], [[8,500],[112,500],[112,280],[118,76],[112,50],[48,50],[38,76],[26,280]]]) shape(q, PT, { tone: .075, calm: .7, shade: PTS, line: 7, dry: 10, grain: -1.5 })
  for (const x of [-66, 78]) { fold([[x-30,92,.2],[x,78,1],[x+30,92,.2]], 11, PTS, 0); fold([[x,440,.3],[x+3,260,1],[x,100,.3]], 8, PTS) }
  for (const [x, s] of [[-70,-1],[82,1]]) { shape([[x-s*36,62],[x+s*32,64],[x+s*66,42],[x+s*78,16],[x+s*64,2],[x-s*38,2],[x-s*44,28]], '#54373a', { shade: '#33222a', line: 7, dry: 3, shift: [-12,8] }); stroke([[x+s*6,44,.3],[x+s*36,40,1],[x+s*56,26,.2]], 6, '#b98f82') }
}
L.body = () => {
  shape([[-44,930],[30,918],[96,932],[170,856],[162,740],[166,600],[146,484],[12,468],[-128,484],[-152,610],[-150,740],[-157,862]], SH, { tone: .055, shade: SHS, line: 7, dry: 8, grain: -1.5, cloth: 'cotton' })
  // buttoned over the middle: every button does its best
  const w = [[-100,900],[-66,892],[32,726],[78,896],[130,884],[126,770],[166,640],[160,530],[130,492],[62,502],[30,462,1,1],[-4,500],[-116,490],[-148,528],[-154,640],[-114,770]]
  shape(w, V, { shade: VS, line: 8, dry: 12, grain: -1.45, shift: [-30,20], cloth: 'wool', under: () => soft(-30, 640, 100, 100, '#7fa584', .45) })
  for (const y of [694, 628, 562]) { fold([[-4,y+4,.3],[-34,y+2,1],[-80,y+12,.2]], 10, VS, 0, .3); fold([[56,y+4,.3],[84,y+2,1],[126,y+12,.2]], 10, VS, 0, .3) }
  stroke([[31,722,.4],[33,620,1],[30,472,.5]], 5, VS); for (const y of [690, 624, 558]) { dot(33, y, 12, 12, '#8a6a3c'); dot(32, y+1, 9.5, 9.5, GO) }
  // folded receipt, and the pencil for the crossword at the rank
  rod(108, 560, 116, 656, 13, '#d9803a'); shape([[64,590],[68,632],[100,630],[98,588]], '#fbf1d8', { shade: '#d0b48c', line: 4, dry: 0 }); lines_([[[74,620],[82,621],[92,620]],[[74,610],[80,611],[88,610]]], 3, '#7d6a70')
  shape([[56,604],[136,612],[138,590],[56,582]], '#5c8a74', { shade: VS, line: 5, dry: 0 }); shape([[-128,606],[-48,602],[-48,580],[-130,584]], '#5c8a74', { shade: VS, line: 5, dry: 0 })
  shape([[-146,508],[12,488],[158,506],[160,476],[12,456],[-144,476]], '#6a4434', { shade: '#42292a', line: 6, dry: 4 }); shape([[2,496],[44,496],[44,454],[2,454]], GO, { shade: '#96702f', line: 5, dry: 0 }); shape([[13,485],[33,485],[33,465],[13,465]], '#6a4434', { line: 3, dry: 0 })
  // his keys, on the belt where they belong
  ringOf(-112, 456, 17, 18, 6, '#a87c34'); for (const [x, y, u, v, c] of [[-118,440,-130,384,'#c9c2b4'],[-106,438,-98,386,GO]]) { rod(x, y, u, v, 10, c); rod(u, v+5, u+13, v+3, 8, c, { line: 3 }) }
  shape([[-94,446],[-72,426],[-66,392],[-86,384],[-100,410]], '#c4553f', { shade: '#863634', line: 4.5, dry: 0, blots: 0 })
  // the towel
  const t = [[-82,930],[-34,958],[14,890],[62,954],[116,932],[120,860],[112,750],[116,676],[86,664],[54,672],[48,780],[36,858],[8,866],[-26,858],[-34,790],[-32,734],[-62,724],[-96,734],[-104,850]]
  shape(t, TW, { tone: .045, shade: TWS, line: 7, dry: 0, grain: -1.5, shift: [-14,10], cloth: 'wool', inside: () => { for (const y of [764,784]) stroke([[-110,y,.8],[-24,y-6,1]], 9, '#4a7f9a', { in: .03, out: .03 }); for (const y of [706,726]) stroke([[44,y,.8],[124,y+4,1]], 9, '#4a7f9a', { in: .03, out: .03 }) } })
  for (let x = -88; x < -38; x += 11) stroke([[x,732,1],[x-3,708,.2]], 5, TWS); for (let x = 60; x < 112; x += 11) stroke([[x,672,1],[x+3,648,.2]], 5, TWS)
}
const glove = (kind, x, y, a, k, f, o) => handAt(kind, x, y, a, k, f, GL, GLS, { glow: '#eab38c', ...o })
// left thumb behind the belt, the fingers over it
L.armL = () => {
  glove('rest', -164, 556, -1.02, .92, 1)
  shape([[-98,892],[-158,872],[-222,780],[-256,680],[-246,626],[-190,548],[-136,586],[-176,650],[-146,764],[-96,804]], SH, { tone: .055, shade: SHS, line: 7, dry: 8, shift: [-16,12], cloth: 'cotton' })
  sleeveFolds([-130,846], [-224,690], [-170,584], 78, SHS, 1)
  shape([[-212,572],[-192,540],[-132,572],[-150,606]], '#dfe9e2', { shade: SHS, line: 6, dry: 0 }); dot(-154, 582, 5, 5, GO)
}
// right hand holds a can of hot coffee
L.armR = () => {
  shape([[108,888],[172,860],[226,756],[242,682],[212,630],[148,660],[142,730],[106,792]], SH, { tone: .055, shade: SHS, line: 7, dry: 8, shift: [-16,12], cloth: 'cotton' })
  sleeveFolds([140,840], [208,716], [180,654], 76, SHS, -1, { bare: 1 })
  shape([[140,682],[170,694],[196,640],[160,620]], '#dfe9e2', { shade: SHS, line: 6, dry: 0 })
}
// the same arm, hanging, with its own hand: shown as soon as the folded one goes somewhere (src/game/cast/rigs.ts, `open`)
L.armR_open = () => {
  glove('rest', 204, 590, -1.5, 1, -1)
  shape([[108,888],[166,862],[204,780],[230,690],[240,606],[176,594],[158,680],[136,740],[106,792]], SH, { tone: .055, shade: SHS, line: 7, dry: 8, shift: [-16,12], cloth: 'cotton' })
  sleeveFolds([138,840], [188,712], [208,606], 72, SHS, -1)
  shape([[172,616],[242,628],[244,594],[174,582]], '#dfe9e2', { shade: SHS, line: 6, dry: 0 }); dot(230, 610, 5, 5, GO)
}
L.propR_can = () => {
  shape([[166,736],[172,744],[224,746],[230,738],[228,640],[220,632],[174,630],[166,638]], '#a8563c', { shade: '#6e342c', line: 5, dry: 3, blots: 4 }); shape([[168,706],[229,710],[228,670],[167,666]], TW, { line: 3.5, dry: 0 }); dot(198, 688, 12, 11, '#a8563c'); stroke([[172,740,.7],[198,733,1],[226,742,.7]], 4, '#fff0cc')
}
L.handR = () => glove('grip', 170, 654, .1, 1, 1)
L.head = () => {
  skinOf([[-10,968],[58,968],[60,902],[26,884],[-12,902]], SK, SKS, { line: 5 })
  earOf(-92, 1022, -1, 1.12, SK, SKS); earOf(140, 1022, 1, 1, SK, SKS)
  // a long square face with a good chin to lean on a steering wheel
  skinOf([[-96,1086],[-50,1132],[30,1140],[106,1126],[146,1076],[148,1000],[126,930],[84,894],[26,884],[-32,892],[-78,930],[-98,1004]], SK, SKS)
  facePlanes({ l: -98, r: 148, top: 1090, chin: 888, eyes: [[-22,1030],[78,1030]], nose: [28,984], mouth: [28,922] }, SK, SKS, .85)
  cheeks([[-60,990,34,26],[112,990,32,26]], .5); lines_([[[6,906],[26,901],[46,907]]], 4, '#ad6852')
}
L.front = () => {
  hairOf([[-100,1096],[-66,1104],[-66,1056],[-80,1016,1,1],[-88,1042],[-106,1034,1,1],[-108,1066]], HA, () => -1.65, WH({ len: 34, ends: 3 })); hairOf([[148,1096],[118,1104],[118,1056],[130,1020,1,1],[138,1044],[154,1038,1,1],[156,1068]], HA, () => -1.45, WH({ len: 34, ends: 3 }))
  // the cap, pushed back a little: no passengers just now
  shape([[-104,1122],[-138,1160],[-104,1192],[-20,1207],[70,1208],[156,1188],[190,1154],[154,1118],[26,1136]], CAP, { shade: CAPS, line: 8, dry: 10, grain: -.1, shift: [-22,16], cloth: 'wool' }); fold([[-84,1154,.2],[30,1176,1],[140,1152,.2]], 14, CAPS, 0)
  shape([[-108,1100],[-108,1136],[26,1150],[158,1134],[158,1100],[26,1110]], CAPS, { line: 7, dry: 4 }); stroke([[-102,1124,.8],[28,1138,1],[152,1122,.8]], 7, GO)
  dot(28, 1166, 21, 22, '#8a6a3c'); dot(27, 1167, 18, 19, GO); dot(27, 1167, 10, 11, '#fbf1d8'); stroke([[27,1167,1],[27,1175,.6]], 3.4, CAPS); stroke([[27,1167,1],[33,1163,.6]], 3.4, CAPS)
  shape([[-92,1108],[26,1118],[146,1106],[178,1080],[152,1070],[90,1078],[26,1082],[-46,1076],[-108,1068],[-124,1084]], '#2c2740', { shade: '#191628', line: 6, dry: 0, blots: 3, strokes: false }); stroke([[-70,1094,.3],[20,1102,1],[120,1092,.3]], 6, '#857f9f')
}
const EYE = [[-22, 1030, -1], [78, 1030, 1]]
const brows = (d = 0) => { for (const [x, y, s] of EYE) shape([[x-s*28,y+26+d],[x-s*14,y+42+d],[x+s*14,y+42+d],[x+s*42,y+22+d,1,1],[x+s*16,y+26+d],[x-s*12,y+25+d]], HA, { shade: HAS, line: 4, dry: 0, blots: 0 }) }
const crow = () => { for (const [x, y, s] of EYE) { stroke([[x-16,y-18,.2],[x,y-24,1],[x+18,y-17,.2]], 4, '#a86252'); lines_([[[x+s*28,y+2],[x+s*38,y+2],[x+s*46,y+8]],[[x+s*28,y-6],[x+s*38,y-9],[x+s*46,y-8]]], 3.2, '#a86252') } }
L.eyesOpen = () => { brows(); crow(); for (const [x, y, s] of EYE) look_(x, y, 10, 11.5, s, '#6b4a30', [.8,1.1,.1], 7.5) }
L.eyesClosed = () => { brows(-3); crow(); for (const [x, y, s] of EYE) shut_(x, y, 19, -9, s, 7.5) }
const nose = () => noseOf([[18,1036],[40,1036],[54,1008],[62,988],[48,968],[28,964],[8,968],[-4,988],[6,1008]], '#d98a68', [[-3,992,.4],[8,970,1],[28,963,1],[50,970,.9],[61,992,.4]], 5)
const stache = () => {
  // combed outward from under the nose, and up at the tips. The same strokes with the mouth shut and open, so it does not change when he speaks
  const was = LAYER, out = (x) => { const d = Math.abs(x - 28) / 140, a = -.62 + d * 1.25; return x < 28 ? Math.PI - a : a }; LAYER = 'mouth'
  hairOf([[28,982],[58,978],[100,962],[140,950],[166,970,1,1],[156,930],[118,908],[68,914],[28,934],[-12,914],[-62,908],[-100,930],[-112,970,1,1],[-84,950],[-44,962],[-2,978]], HA, out, WH({ len: 58, line: 6, ends: 0, lit: (x, y) => .5 + (y - 940) / 70 })); LAYER = was
  lines_([[[28,972],[27,954],[28,938]]], 4, HAS)
}
L.mouthShut = () => { stroke([[4,918,.3],[28,908,1],[52,919,.3]], 6, '#7c2f33'); stache(); nose() }
L.mouthOpen = () => { shape([[-14,934],[70,934],[60,902],[28,890],[-4,902]], '#6e2b34', { line: 5, dry: 0, blots: 0, inset: 0, inside: () => dot(28, 896, 22, 9, '#d07468') }); g.save(); g.translate(0, 5); stache(); g.restore(); nose() }
// What one sees when he walks out (src/game/cast/index.ts, `backwards`).
L.body_back = () => {
  shape([[-44,930],[30,918],[96,932],[170,856],[162,740],[166,600],[146,484],[12,468],[-128,484],[-152,610],[-150,740],[-157,862]], SH, { tone: .055, shade: SHS, line: 7, dry: 8, grain: -1.5, cloth: 'cotton' })
  shape([[-90,912],[26,900],[120,910],[128,770],[166,640],[160,520],[14,490],[-140,518],[-154,640],[-114,770]], V, { shade: VS, line: 8, dry: 12, grain: -1.45, shift: [-30,20], cloth: 'wool', under: () => soft(-30, 680, 100, 120, '#7fa584', .45) })
  stroke([[18,890,.4],[14,690,1],[14,500,.6]], 5, VS); shape([[-70,594],[14,586],[98,594],[98,568],[14,558],[-70,568]], '#5c8a74', { shade: VS, line: 5, dry: 0 }); shape([[-4,596],[32,596],[32,550],[-4,550]], GO, { shade: '#96702f', line: 5, dry: 0 }); shape([[6,586],[22,586],[22,560],[6,560]], V, { line: 3, dry: 0 })
  shape([[-146,508],[12,488],[158,506],[160,476],[12,456],[-144,476]], '#6a4434', { shade: '#42292a', line: 6, dry: 4 })
  shape([[-94,930],[-30,954],[28,944],[88,954],[126,926],[96,880],[28,860],[-44,872]], TW, { tone: .045, shade: TWS, line: 7, dry: 0, shift: [-14,10], cloth: 'wool' }); fold([[-70,914,.2],[28,890,1],[104,914,.2]], 12, TWS, 0)
}
L.turned = () => {
  earOf(-92, 1022, -1, 1.12, SK, SKS); earOf(140, 1022, 1, 1, SK, SKS)
  skinOf([[-46,1000],[98,1000],[92,926],[26,914],[-42,926]], SK, SKS, { line: 5 })
  hairOf([[-102,1110],[-102,1040],[-84,984],[-50,962],[-10,972],[26,960],[64,972],[104,962],[134,986],[150,1040],[152,1110]], HA, (x) => -1.57 - (x - 26) * .0014, WH({ len: 56, line: 6, ends: 9 }))
  shape([[-104,1122],[-138,1160],[-104,1192],[-20,1207],[70,1208],[156,1188],[190,1154],[154,1118],[26,1124]], CAP, { shade: CAPS, line: 8, dry: 10, grain: -.1, shift: [-22,16], cloth: 'wool' }); fold([[-84,1154,.2],[30,1176,1],[140,1152,.2]], 14, CAPS, 0)
  shape([[-108,1090],[-108,1134],[26,1144],[158,1132],[158,1090],[26,1098]], CAPS, { line: 7, dry: 4 }); stroke([[-102,1118,.8],[28,1128,1],[152,1116,.8]], 7, GO)
}
