// The previous clerk, Haru, about fifty: long and quiet, faded moss apron, rolled sleeves, tired kind eyes, a brush behind one ear, writing on one hand.
RIG = { neck: [-10, 925], shoulderL: [-125, 855], shoulderR: [128, 852], walk: 'step', hand: [120, 640] }
// in units of the finished figure: the drawing is brought down to 0.98 below
painted({ joints: [[-128, 830, 54], [131, 826, 54]], melt: { armL: [[-82, 850], [-130, 826]], armR: [[84, 850], [132, 824]] } })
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
const SH = '#ecdcb9', SHS = '#bd9f7a', AP = '#81995f', APS = '#4f6a4c', TR = '#5a5268', TRS = '#383247', SK = '#ecb996', SKS = '#c47e66', HA = '#574a50', HAS = '#372d36', GY = '#cfc4b8', WO = '#b98a4e'
L.legs = () => {
  for (const q of [[[-96,500],[2,506],[-16,300],[-26,76],[-34,54],[-96,54],[-106,76],[-104,290]], [[0,506],[106,500],[108,290],[112,76],[104,54],[44,54],[36,76],[26,300]]]) shape(q, TR, { shade: TRS, line: 7, grain: -1.55, cloth: 'cotton' })
  for (const x of [-64, 74]) { fold([[x-28,98,.2],[x,86,1],[x+28,98,.2]], 10, TRS, 0, .5); fold([[x+4,230,.2],[x+8,180,1],[x+4,120,.2]], 12, TRS) }
  // indoor slippers: they never planned on going far
  for (const [x, s] of [[-66,-1],[76,1]]) { shape([[x-s*32,54],[x+s*30,56],[x+s*62,34],[x+s*66,10],[x+s*50,2],[x-s*36,2],[x-s*42,26]], '#b5614a', { shade: '#7a3b34', line: 7, dry: 6, cloth: 'wool' }); shape([[x-s*30,64],[x+s*26,66],[x+s*30,48],[x-s*32,46]], '#efe0c0', { shade: '#c3a98a', line: 5, dry: 0, cloth: 'knit', thread: 8 }); stroke([[x-s*38,8,.7],[x+s*60,8,1]], 6, '#efd9ac') }
}
L.body = () => {
  const b = [[-56,924],[0,934],[56,918],[137,874],[144,800],[128,660],[136,470],[0,446],[-132,470],[-124,660],[-142,790],[-138,878]]
  shape(b, SH, { tone: .05, shade: SHS, line: 7, dry: 14, shift: [-26,18], cloth: 'linen' })
  skinOf([[-40,930],[-6,868],[36,926],[0,944]], SK, SKS, { line: 0 })
  shape([[-66,924],[-36,936],[-4,872],[-44,850],[-74,886]], SH, { tone: .05, shade: SHS, line: 5, dry: 0, shift: [-6,6] }); shape([[62,918],[34,932],[-4,872],[36,848],[72,882]], SH, { tone: .05, shade: SHS, line: 5, dry: 0, shift: [-6,6] })
  stroke([[-4,868,.6],[-6,806,.8]], 4, '#9a7a5c'); dot(-5, 838, 7, 7, '#9a6b48')
  // where the sleeves pull at the shirt
  fold([[-138,748,.4],[-112,744,1],[-88,766,.2]], 14, SHS, 1, .36); fold([[140,744,.4],[114,740,1],[90,762,.2]], 14, SHS, -1, .36)
  for (const [x, y, u, v] of [[-66,800,-84,908],[60,800,74,906]]) { rod(x, y, u, v, 21, AP); dot(x+(u>0?-1:1), y-2, 9, 9, '#e3c078') }
  // the apron: narrow bib, then one long soft bell nearly to the ankles
  const a = [[-86,808],[0,802],[78,812],[92,680],[134,630],[152,460],[176,206],[168,190],[90,182],[4,192],[-86,182],[-160,190],[-168,206],[-148,460],[-132,630],[-96,680]]
  shape(a, AP, { tone: .075, shade: APS, line: 8, grain: -1.5, dry: 22, shift: [-32,18], cloth: 'linen', under: () => { soft(-50, 330, 110, 150, '#b9c78e', .5); soft(30, 740, 70, 50, '#b9c78e', .4) } })
  fold([[-104,440,.2],[-122,320,1],[-134,196,.5]], 22, APS); fold([[-34,400,.2],[-44,300,1],[-46,190,.5]], 17, APS); fold([[100,440,.2],[120,320,1],[132,196,.5]], 22, APS, 1);
  stitch([[-150,206],[-60,198],[20,206],[90,198],[160,206]], '#bcc793', 9, 9, 2.6)
  // tied twice round, because there was string left
  shape([[-136,640],[0,618],[138,636],[140,608],[0,590],[-138,612]], '#67804e', { shade: APS, line: 5, dry: 4 }); shape([[6,612],[44,634],[56,610],[40,594]], '#67804e', { shade: APS, line: 4, dry: 0 }); shape([[2,610],[-34,632],[-46,608],[-30,592]], '#67804e', { shade: APS, line: 4, dry: 0 }); shape([[-8,600],[4,540],[-14,512],[-26,540]], '#67804e', { shade: APS, line: 4, dry: 0 }); shape([[8,600],[34,548],[24,520],[8,546]], '#67804e', { shade: APS, line: 4, dry: 0 }); dot(4, 606, 13, 12, '#7b9259')
  // the pocket: folded pages, a pencil, and ink that got through
  shape([[-104,500],[-72,544],[-40,530],[-52,480]], '#f5ead0', { shade: '#d0b890', line: 4, dry: 0 }); lines_([[[-80,522],[-68,516],[-56,520]],[[-84,508],[-72,503],[-58,506]]], 3, '#4a4a66'); rod(58, 470, 72, 556, 13, '#e8b04a')
  shape([[-118,496],[0,488],[112,496],[116,400],[96,366],[0,356],[-104,366],[-122,400]], AP, { tone: .075, shade: APS, line: 6, dry: 10, shift: [-12,10], cloth: 'linen' }); stitch([[-108,482],[0,474],[102,482]], '#bcc793', 8, 8, 2.6); stroke([[-4,470,.6],[-2,364,.6]], 4, APS)
  onto(() => { soft(-72, 420, 26, 22, '#33365c', .62); soft(-56, 402, 16, 13, '#33365c', .55); soft(-88, 398, 9, 8, '#33365c', .6) })
  patch([[86,300],[132,304],[134,254],[90,250]], '#b9824f', '#dbbd8b')
  // a name badge with no name on it
  shape([[16,752],[70,756],[68,718],[18,714]], '#f7ecd2', { shade: '#d0b890', line: 4.5, dry: 0, blots: 0 }); stroke([[22,748,1],[64,751,1]], 5, '#c4553f', { in: .05, out: .05 }); g.save(); g.globalAlpha = .3; stroke([[28,732,.6],[58,734,.4]], 6, '#8b7d74'); g.restore()
}
L.armL = () => {
  skinOf([[-208,676],[-140,668],[-150,590],[-156,520],[-204,520],[-212,590]], SK, SKS)
  handAt('rest', -180, 526, -1.54, 1.02, 1, SK, SKS, { bare: 1 })
  // "someone always comes in", written small, a long time ago
  g.save(); g.globalAlpha = .5; for (const [y, a, n] of [[510,-200,5],[498,-200,6],[486,-198,3]]) stroke(Array.from({ length: n * 2 }, (_, i) => [a + i * 3.6, y + (i % 2 ? 3 : -3), i % 3 ? 1 : .4]), 2.8, '#34406f', { wob: .5, in: .05, out: .1 }); g.restore()
  shape([[-88,898],[-144,878],[-194,790],[-218,704],[-138,684],[-122,760],[-92,820]], SH, { tone: .05, shade: SHS, line: 7, dry: 10, shift: [-16,12], cloth: 'linen' }); sleeveFolds([-112,848], [-158,768], [-178,696], 72, SHS, 1, { bare: 1 })
  shape([[-226,712],[-134,694],[-130,662],[-222,674]], SH, { tone: .05, shade: SHS, line: 6, dry: 4 }); stroke([[-218,694,.4],[-176,684,1],[-138,678,.4]], 4, '#a58560')
}
L.armR = () => {
  // held out a little, palm up: the keys, for whoever is next
  skinOf([[156,690],[222,684],[232,628],[206,592],[150,598],[136,626],[168,646]], SK, SKS)
  shape([[92,894],[150,872],[202,780],[226,690],[148,672],[130,750],[98,816]], SH, { tone: .05, shade: SHS, line: 7, dry: 10, shift: [-16,12], cloth: 'linen' }); sleeveFolds([114,846], [160,764], [184,694], 72, SHS, -1, { bare: 1 })
  shape([[140,700],[232,716],[232,680],[144,662]], SH, { tone: .05, shade: SHS, line: 6, dry: 4 }); stroke([[148,682,.4],[186,686,1],[226,698,.4]], 4, '#a58560')
  handAt('rest', 164, 618, 3.06, 1.02, -1, SK, SKS, { bare: 1 })
  const ring = [[96,634],[112,652],[130,636],[114,618]]; ink(ring, 10, { color: '#8a5f26' }); ink(ring, 6, { color: '#e3b04f' })
  for (const [x, y, u, v, c] of [[106,624,88,570,'#e3b04f'],[122,622,126,566,'#c9c2b0']]) { stroke([[x,y,1],[u,v,1]], 13, '#6b4a2a', { in: .04, out: .06 }); stroke([[x,y,1],[u,v,1]], 7, c, { in: .04, out: .06 }); for (const t of [.08,.3]) stroke([[u+(x-u)*t,v+(y-v)*t,1],[u+(x-u)*t+15,v+(y-v)*t-2,1]], 7, c, { in: .05, out: .1 }) }
  // a wooden tag, six, for the locker
  shape([[132,620],[156,612],[152,560],[130,564]], WO, { shade: '#7c5530', line: 4.5, dry: 4 }); stroke([[146,600,.6],[138,584,1],[146,574,1],[148,586,.7],[139,582,.4]], 4, '#4a2c20')
}
L.head = () => {
  skinOf([[-44,966],[32,966],[34,916],[-6,894],[-46,914]], SK, SKS, { line: 5 })
  earOf(110, 1024, 1, 1.05, SK, SKS)
  // long, quiet, with a strong jaw and a chin that listens
  skinOf([[-118,1080],[-78,1146],[10,1158],[90,1124],[114,1056],[104,984],[66,930],[14,900],[-40,904],[-92,944],[-118,1010]], SK, SKS)
  facePlanes({ l: -118, r: 114, top: 1104, chin: 902, eyes: [[-52,1036],[40,1038]], nose: [2,994], mouth: [-2,946] }, SK, SKS, .65)
  cheeks([[-72,986,34,24],[62,986,32,24]], .5)
  lines_([[[-94,1016],[-78,1006],[-60,1006]],[[-92,1026],[-104,1020],[-110,1010]],[[76,1024],[88,1018],[94,1008]],[[-72,972],[-80,956],[-70,940]],[[52,972],[62,956],[52,938]]], 3.4, '#b87560')
}
const EYE = [[-52, 1036, -1], [40, 1038, 1]]
const brows = (d = 0) => { stroke([[-22,1090+d,.6],[-52,1088+d,1],[-88,1070+d,.3]], 9, HAS); stroke([[14,1092+d,.6],[44,1090+d,1],[78,1072+d,.3]], 9, HAS) }
const nose = () => noseOf([[-14,1048],[6,1048],[16,1008],[22,990],[4,980],[-18,984],[-22,998]], '#e9a584', [[-22,994,.3],[-14,982,.9],[4,978,1],[20,986,.7],[22,996,.2]])
L.eyesOpen = () => { brows(); nose(); for (const [x,y,s] of EYE) { look_(x, y, 12, 13.5, s, '#6a4a34', [.75,1.25,.2], 7.5); stroke([[x-s*14,y-22,.2],[x,y-27,.9],[x+s*18,y-20,.2]], 3.4, '#b87560') } }
L.eyesClosed = () => { brows(-4); nose(); for (const [x,y,s] of EYE) { shut_(x, y+2, 23, -11, s, 7.5); stroke([[x-s*14,y-22,.2],[x,y-27,.9],[x+s*18,y-20,.2]], 3.4, '#b87560') } }
L.mouthShut = () => { stroke([[-42,952,.35],[-20,942,1],[14,943,1],[40,957,.35]], 6.5, '#6e2f33'); stroke([[-8,928,.2],[2,925,.8],[14,929,.2]], 3.4, '#b87560') }
L.mouthOpen = () => shape([[-38,956],[-4,953],[36,960],[24,932],[0,922],[-24,930]], '#6e2b34', { line: 5, dry: 0, blots: 0, inset: 0, inside: () => { dot(0, 928, 22, 10, '#cf6f62'); stroke([[-32,955,.7],[0,951,1],[32,958,.7]], 7, '#f7ecd6') } })
L.front = () => {
  // a grown-out bob, two grey wings, pushed behind the ear that holds the brush
  const h = [[-116,926,1,1],[-146,970],[-150,1060],[-126,1136],[-66,1180],[16,1192],[92,1168],[134,1112],[136,1052],[118,1040],[104,1066],[84,1106],[34,1130],[-30,1104],[-70,1078],[-98,1046],[-104,990],[-92,944]]
  hairOf(h, HA, combed(-8, 1030, 24), { shade: HAS, light: '#83757c', len: 84, wide: 11, line: 8, ends: 0 })
  // two loose ends on the crown, placed: one at the jaw would lie across the collar
  for (const q of [[[34,1180],[4,1198],[-30,1194]],[[-8,1184],[-40,1190],[-72,1176]]]) stroke(q.map((p, i) => [...p, [1,.7,.1][i]]), 8, HA, { in: .1, out: .6 })
  for (const [x, y, u, v, w, z] of [[-40,1172,-110,1130,-132,1010],[-20,1160,-92,1104,-118,980],[10,1168,-50,1120,-92,1068]]) for (const [d, k] of [[0,8],[9,4.5]]) stroke([[x+d,y-d*.4,.4],[u+d,v-d*.6,1],[w+d*.7,z-d,.3]], k, d ? '#a89c97' : GY, { in: .25, out: .5 })
  for (const [x, y, u, v, w, z] of [[24,1170,84,1144,116,1080],[10,1150,60,1132,92,1096]]) stroke([[x,y,.4],[u,v,1],[w,z,.3]], 7, GY, { in: .25, out: .5 })
  // the brush
  rod(98, 1028, 188, 1130, 17, WO); stroke([[108,1044,.4],[180,1124,1]], 4, '#e8c88e')
  rod(181, 1122, 199, 1142, 21, '#f0dfb4'); shape([[186,1146],[204,1130],[230,1150],[246,1190,1,1],[208,1172]], '#2d2540', { line: 5, dry: 0, blots: 0 }); stroke([[204,1148,.3],[220,1158,1],[232,1176,.2]], 4, '#7a719c')
  shape([[106,1040],[130,1050],[140,1030],[128,1008],[112,1014]], SK, { line: 4.5, dry: 0, blots: 0, inset: 0 }); blush(124, 1028, 16, 20, '#e0563f', .45); stroke([[112,1036,.3],[127,1032,1],[120,1018,.2]], 3.4, '#a35a4b')
}
// the head sits a little to one side
for (const n of ['head', 'eyesOpen', 'eyesClosed', 'mouthShut', 'mouthOpen', 'front']) { const draw = L[n], neck = [...RIG.neck]; L[n] = () => { g.save(); g.translate(...neck); g.rotate(0.09); g.translate(-neck[0], -neck[1]); draw(); g.restore() } }
// drawn a touch large: bring it to its height, floor and midline fixed (the rig with it)
{ const k = 0.98, to = (p) => p.map((v) => Math.round(v * k))
  for (const n of ['neck', 'shoulderL', 'shoulderR', 'tail', 'hand']) if (RIG[n]) RIG[n] = to(RIG[n])
  for (const n of Object.keys(L)) { const draw = L[n]; L[n] = () => { g.save(); g.scale(k, k); draw(); g.restore() } } }
