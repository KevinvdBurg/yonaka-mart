// An older ballad singer with one old hit: hair like a sunset, a peacock shawl, a dress that arrives after them, one hand at a microphone that is not there.
RIG = { neck: [0, 830], shoulderL: [-108, 770], shoulderR: [96, 766], walk: 'glide', hand: [170, 800] }
painted({ joints: [[-130, 762, 52], [122, 757, 52]], melt: { armL: [[-98, 794], [-152, 752]], armL_open: [[-98, 798], [-142, 740]], armR_open: [[86, 798], [130, 740]], sleeve: [[90, 794], [138, 748]] } })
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
const DR = '#6a4a80', DRS = '#412d5c', DRL = '#9a74a6', SHW = '#2f8f88', SHWS = '#1c5a62', SK = '#efb795', SKS = '#c4786a', HA = '#b8573a', HAS = '#7a3230', HL = '#e8925a', GO = '#e3b558', GOS = '#96702f', LIP = '#c23f44'
/** The scales of the shawl. Each has its own place and colour, whatever it is sewn on, so what lies over the arm goes on where the body stops. */
const scales = () => { for (let y = 484, q = 0; y < 860; y += 27, q++) for (let x = -226 + (q%2)*19, i = 0; x < 214; x += 38, i++) { const c = ['#4bb0a0','#3aa096','#69c0a8','#c2b566','#2a7c80'][(q * 7 + i * 3 + (q * i) % 4) % 5]; g.globalAlpha = .55; stroke([[x-17,y+10,.4],[x-12,y-5,1],[x,y-12,1],[x+12,y-5,1],[x+17,y+10,.4]], 5, c, { in: .1, out: .1, wob: .5 }); g.globalAlpha = 1 } }
/** The part of the shawl that lies over an arm: the sleeve comes out from under it. `hem`: where it hangs down, with its fringe. */
const drape = (pts, hem) => { shape(pts, SHW, { shade: SHWS, line: 7, dry: 0, shift: [-14,12], inside: scales }); for (const [x, y] of hem) stroke([[x,y+3,1],[x+r(-3,3),y-22,1],[x+r(-6,6),y-r(36,46),.3]], 6.5, GO, { out: .4, in: .03 }) }
L.legs = () => { for (const [x, s] of [[-46,-1],[54,1]]) { skinOf([[x-17,140],[x+17,140],[x+14,40],[x-14,40]], SK, SKS, { line: 5 }); shape([[x-s*26,52],[x-s*8,30],[x+s*20,50],[x+s*52,28],[x+s*70,10],[x+s*60,2],[x+s*22,4],[x-s*6,18],[x-s*12,2],[x-s*28,2]], '#b8473a', { shade: '#7c2f30', line: 6, dry: 0, shift: [-8,6] }); dot(x+s*32, 38, 9, 8, GO) } }
L.body = () => {
  // the dress: a slow bell, longer on the side the audience was
  shape([[-70,830],[0,816],[68,828],[104,720],[90,580],[128,420],[164,250],[222,120],[206,92],[110,82],[10,92],[-80,78],[-164,92],[-172,122],[-138,260],[-124,420],[-94,580],[-106,730]], DR, { tone: .075, shade: DRS, line: 8, dry: 12, grain: -1.5, shift: [-34,20], cloth: 'cotton', under: () => { soft(-50, 330, 80, 190, DRL, .5) } })
  for (const [q, s] of [[[[-58,500],[-92,300],[-130,100]],-1],[[[-6,480],[-22,290],[-36,92]],-1],[[[40,490],[70,290],[84,92]],1],[[[78,440],[122,260],[170,98]],1]]) fold(q.map((p, i) => [...p, i === 0 ? .2 : i === 1 ? 1 : .6]), 22, DRS, s, .38)
  shape([[-160,116],[-80,102],[10,116],[110,106],[212,118],[204,92],[110,82],[10,92],[-80,78],[-164,92]], GO, { shade: GOS, line: 5, dry: 0 }); for (const [x, y] of [[-54,436],[-38,410],[62,404],[98,372],[-104,330],[-18,366],[-6,344],[84,318],[-74,276],[-92,250],[22,290],[66,252],[118,226],[134,204],[-128,190],[-44,226],[12,196],[30,168],[100,158],[-86,146],[-70,164],[152,138]]) stroke([[x-4,y,1],[x+4,y+1,.6]], 4.6, '#c3a0b4', { wob: .5 })
  shape([[-100,586],[-4,566],[94,584],[98,550],[-4,530],[-102,552]], GO, { shade: GOS, line: 6, dry: 4 }); dot(0, 556, 20, 19, GOS); dot(-1, 558, 16, 15, '#c4553f')
  // the shawl: every scale sewn on by hand, in a van, between towns
  const s = [[-64,850],[-150,812],[-210,710],[-216,610],[-120,600],[-40,540],[18,478],[70,560],[140,612],[204,630],[190,760],[116,838],[62,850],[4,776]]
  shape(s, SHW, { shade: SHWS, line: 8, dry: 0, shift: [-26,18], inside: scales })
  for (const [x, y] of [[-208,614],[-186,610],[-164,608],[-142,604],[-120,600],[-98,586],[-76,570],[-54,552],[-32,534],[-10,510],[14,484],[38,512],[60,544],[84,572],[108,592],[132,608],[156,618],[180,626]]) { stroke([[x,y,1],[x+r(-4,4),y-32,1],[x+r(-8,8),y-r(48,62),.3]], 7, GO, { out: .4, in: .03 }) }
  // reading glasses on their chain: nobody is to mention them
  lines_([[[-44,836],[-66,720],[-36,662]],[[46,836],[62,730],[36,662]]], 4, GO); for (const x of [-26, 26]) { g.save(); g.globalAlpha = .5; shape([[x-19,657],[x-12,670],[x+2,675],[x+15,669],[x+19,655],[x+12,642],[x-2,637],[x-15,643]], '#d8eef0', { line: 0, dry: 0, blots: 0, inset: 0, strokes: false }); g.restore(); ringOf(x, 656, 22, 20, 5, '#c23f44') } stroke([[-6,660,.8],[0,665,1],[6,660,.8]], 5, '#c23f44')
}
// left arm sweeps out to the back row
L.armL = () => {
  handAt('open', -352, 688, 2.62, .96, -1, SK, SKS, { bare: 1 })
  shape([[-92,806],[-150,790],[-226,726],[-280,694],[-344,722],[-372,696],[-352,632],[-276,600],[-190,632],[-104,700]], DR, { tone: .075, shade: DRS, line: 7, dry: 8, shift: [-14,12] }); sleeveFolds([-112,768], [-266,652], [-350,690], 82, DRS, 1)
  drape([[-90,816],[-152,803],[-226,744],[-250,712],[-230,664],[-200,616],[-150,646],[-96,694]], [[-249,706],[-240,686],[-231,666],[-221,648],[-210,630],[-200,618]])
  shape([[-368,722],[-344,734],[-326,664],[-350,648]], GO, { shade: GOS, line: 5, dry: 0, strokes: false }); dot(-346, 694, 7, 7, '#c4553f')
}
const OVER = [[-90,816],[-152,803],[-206,712],[-234,640],[-184,622],[-130,634],[-92,700]], HEM = [[-228,640],[-210,633],[-192,626],[-174,625],[-156,629],[-139,633]]
// the same arm, hanging: shown as soon as the folded one goes somewhere (src/game/cast/rigs.ts, `open`)
L.armL_open = () => {
  const m = (q) => q.map(([x, ...r]) => [x, ...r])
  handAt('rest', -200, 516, -1.57, .96, 1, SK, SKS)
  shape(m([[-92,806],[-150,790],[-194,704],[-226,616],[-236,516],[-164,506],[-150,600],[-130,664],[-90,712]]), DR, { tone: .075, shade: DRS, line: 7, dry: 8, shift: [-14,12] }); sleeveFolds([-116,762], [-184,640], [-200,520], 76, DRS, 1)
  drape(m(OVER), m(HEM))
  shape(m([[-238,536],[-162,528],[-162,500],[-240,508]]), GO, { shade: GOS, line: 5, dry: 0, strokes: false }); dot(-200, 518, 7, 7, '#c4553f')
}
L.armR_open = () => {
  const m = (q) => q.map(([x, ...r]) => [-12 - x, ...r])
  handAt('rest', 188, 516, -1.57, .96, -1, SK, SKS)
  shape(m([[-92,806],[-150,790],[-194,704],[-226,616],[-236,516],[-164,506],[-150,600],[-130,664],[-90,712]]), DR, { tone: .075, shade: DRS, line: 7, dry: 8, shift: [-14,12] }); sleeveFolds([104,762], [172,640], [188,520], 76, DRS, -1)
  drape(m(OVER), m(HEM))
  shape(m([[-238,536],[-162,528],[-162,500],[-240,508]]), GO, { shade: GOS, line: 5, dry: 0, strokes: false }); dot(188, 518, 7, 7, '#c4553f')
}
// right hand holds the microphone that is not there, little finger lifted
L.armR = () => {
  shape([[84,804],[142,790],[196,730],[262,668],[266,622],[224,606],[186,632],[134,690],[92,712]], DR, { tone: .075, shade: DRS, line: 7, dry: 6, shift: [-14,12] })
  drape([[78,814],[144,801],[204,744],[228,712],[206,662],[184,628],[136,680],[90,704]], [[222,700],[212,680],[202,660],[190,640]])
  FINISH('sleeve') // here and not at the end: hand and cuff come up beside the shoulder
  // the little finger, up, as it was in 1978
  skinOf([[176,846],[200,852],[232,884],[256,916],[252,930],[238,930],[208,904],[176,882]], SK, SKS, { line: 4.5 }); onto(() => blush(246, 920, 14, 14, '#c23f44', .55))
  handAt('grip', 170, 802, 1.66, 1.02, 1, SK, SKS)
  shape([[266,644],[224,604],[186,640],[156,720],[140,794],[204,804],[220,744],[246,692]], DR, { tone: .075, shade: DRS, line: 7, dry: 6, shift: [-14,12] }); fold([[190,680,.3],[216,674,1],[240,688,.2]], 13, DRS, 0)
  shape([[136,806],[206,816],[210,788],[140,776]], GO, { shade: GOS, line: 5, dry: 0, strokes: false }); dot(172, 796, 7, 7, '#c4553f')
}
L.back = () => {
  hairOf([[-100,1140],[0,1160],[108,1138],[196,1076],[222,986],[194,922],[226,868],[196,812],[132,832],[88,806],[-88,806],[-128,834],[-196,808],[-230,868],[-196,924],[-224,988],[-198,1080]], HA, combed(0, 960), { shade: HAS, light: '#d9804c', len: 86, wide: 13, line: 9, ends: 12 })
}
L.head = () => {
  skinOf([[-30,880],[30,880],[32,822],[0,806],[-32,822]], SK, SKS, { line: 5 })
  // heart-shaped, powdered, a pointed chin held up to the light
  skinOf([[-114,1010],[-70,1064],[4,1072],[76,1062],[118,1008],[112,944],[76,880],[34,842],[2,834],[-32,842],[-76,880],[-112,944]], SK, SKS)
  facePlanes({ l: -114, r: 118, top: 1014, chin: 836, eyes: [[-46,962],[50,962]], nose: [4,930], mouth: [4,884] }, SK, SKS, .85)
  cheeks([[-76,924,34,24],[80,926,34,24]], .66)
  lines_([[[-90,958],[-98,954],[-104,956]],[[-88,950],[-96,944],[-102,943]],[[92,958],[100,954],[106,956]],[[90,950],[98,944],[104,943]],[[-62,938],[-46,932],[-28,937]],[[34,937],[50,932],[66,938]]], 3.2, '#c4786a')
  lines_([[[-56,906],[-62,892],[-54,876]],[[60,906],[66,892],[58,876]]], 3.4, '#c4786a'); dot(58, 884, 4, 4, '#5a2f28')
  for (const x of [-116, 120]) { dot(x, 932, 10, 10, GO); shape([[x-8,922],[x+8,922],[x+17,892],[x,876],[x-17,892]], '#f3e6cc', { shade: '#c9a98c', line: 4, dry: 0, blots: 0 }) }
}
L.front = () => {
  // the great set wave: it has not moved since 1978
  hairOf([[-116,956],[-160,1030],[-150,1120],[-84,1168],[16,1184],[116,1160],[166,1098],[160,1016],[122,950],[116,1000],[92,1040],[42,1030],[2,1006],[-34,1000],[-24,1034],[-62,1042],[-98,1010]], HA, (x, y) => Math.atan2(y - 985, x - 6) - 1.45, { shade: HAS, light: HL, len: 88, wide: 12, line: 8, ends: 6 })
  stroke([[-52,1138,.3],[20,1146,1],[84,1118,.2]], 7, '#efc9a4')
  // a silk flower, slightly squashed
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; dot(112 + Math.cos(a)*24, 1112 + Math.sin(a)*23, 19, 17, '#8a3434'); dot(111 + Math.cos(a)*24, 1113 + Math.sin(a)*23, 16, 14.5, '#e2705a') } dot(112, 1112, 13, 13, GO)
}
const EYE = [[-46, 962, -1], [50, 962, 1]]
const powder = () => { for (const [x, y, s] of EYE) { shape([[x-s*24,y+8],[x-s*8,y+30],[x+s*16,y+34],[x+s*36,y+16],[x+s*18,y+10],[x,y+14]], '#5f9ca6', { line: 0, dry: 0, blots: 0, inset: 0 }); stroke([[x-s*24,y+42,.6],[x+s*2,y+58,1],[x+s*36,y+44,.2]], 5.5, HAS) } }
const lash = (x, s, y) => { stroke([[x+s*16,y,1],[x+s*30,y+6,.7],[x+s*40,y+16,.1]], 6.5); stroke([[x+s*8,y+4,1],[x+s*20,y+14,.6],[x+s*26,y+24,.1]], 4.5) }
const nose = () => noseOf([[-8,968],[10,968],[18,942],[22,926],[8,914],[-8,918],[-14,930]], '#eaa184', [[-13,930,.3],[-6,918,.8],[8,913,1],[22,926,.4]], 4.5)
L.eyesOpen = () => { powder(); nose(); for (const [x, y, s] of EYE) { look_(x, y-2, 12, 14, s, '#4f7a5a', [.6,1,.6], 8); lash(x, s, y+7) } }
L.eyesClosed = () => { powder(); nose(); for (const [x, y, s] of EYE) { shut_(x, y+4, 21, -12, s, 8); lash(x, s, y+2) } }
L.mouthShut = () => { shape([[-28,888],[-10,898],[4,892],[18,898],[36,890],[20,872],[4,867],[-14,872]], LIP, { line: 4.5, dry: 0, blots: 0, inset: 0 }); stroke([[-34,893,.3],[-14,885,.9],[4,883,1],[22,886,.9],[44,897,.3]], 4.5, '#6e2230'); stroke([[-6,874,.3],[6,872,1],[14,875,.3]], 3.4, '#f0988a') }
L.mouthOpen = () => { shape([[-30,894],[-10,902],[4,898],[18,902],[38,894],[34,864],[4,846],[-26,864]], LIP, { line: 5, dry: 0, blots: 0, inset: 0 }); shape([[-20,889],[4,892],[28,889],[25,868],[4,857],[-17,868]], '#5c2230', { line: 0, dry: 0, blots: 0, inset: 0, inside: () => { dot(4, 862, 17, 8, '#d07468'); stroke([[-20,889,1],[4,891,1],[28,889,1]], 9, '#f7ecd6', { in: .05, out: .05 }) } }) }
