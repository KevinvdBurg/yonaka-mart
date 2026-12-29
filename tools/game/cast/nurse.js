// A nurse at the end of a fourteen-hour shift: a knitted cardigan like a cocoon over the uniform, a bun that slid off with a pen in it, a watch pinned upside down, a heavy tote.
RIG = { neck: [-24, 880], shoulderL: [-92, 820], shoulderR: [76, 812], walk: 'step', hand: [196, 570] }
painted({ joints: [[-104, 812, 56], [90, 806, 56]], melt: { armL: [[-68, 836], [-128, 812], [-160, 700, 0, 874]], armL_open: [[-88, 862], [-126, 800]], armR: [[72, 862], [110, 800]], armR_open: [[72, 862], [110, 800]] } })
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
const CA = '#b0647a', CAS = '#7a3f5c', CL = '#c98394', UN = '#d3e6d6', UNS = '#94b7ae', SK = '#f0bf9c', SKS = '#c98069', HA = '#7a4530', HAS = '#4e2a26', HL = '#b87a50', TO = '#dcc48a', TOS = '#a3834f'
L.legs = () => {
  // one long sock, one that gave up
  for (const [x, top, c] of [[-46,250,0],[52,170,1]]) {
    skinOf([[x-25,420],[x+25,420],[x+22,200],[x+20,60],[x-20,60],[x-22,200]], SK, SKS, { line: 6 }); cheeks([[x,290,20,18]], .35)
    shape([[x-25,top],[x,top+6],[x+25,top],[x+22,54],[x-22,54]], '#efe3c8', { shade: '#bfa88c', line: 6, dry: 0, shift: [-8,6], inside: () => { for (let y = 60; y < top - 8; y += 32) stroke([[x-34,y,1],[x,y-5,1],[x+34,y,1]], 13, '#5e9a92', { in: .02, out: .02 }) } })
    if (c) for (const y of [150, 128]) fold([[x-22,y,.3],[x,y-9,1],[x+22,y,.3]], 9, '#7a6a62', 0, .6)
    const s = c ? 1 : -1, X = x + s * 2
    shape([[X-s*30,64],[X+s*16,68],[X+s*44,46],[X+s*70,30],[X+s*72,8],[X+s*58,2],[X-s*32,2],[X-s*38,26]], '#f6eeda', { shade: '#c4b39c', line: 7, dry: 3, shift: [-10,8] }); stroke([[X-s*36,10,.7],[X+s*68,10,1]], 7, '#a89a8c')
  }
  dot(92, 38, 9, 9, '#e8a33c'); dot(92, 38, 4, 4, '#c4553f')
}
L.body = () => {
  shape([[-74,880],[-20,868],[50,878],[80,720],[92,560],[112,340],[104,318],[8,308],[-104,318],[-118,340],[-100,560],[-92,740]], UN, { shade: UNS, line: 7, dry: 10, grain: -1.5 })
  stroke([[-10,800,.5],[-8,560,1],[-4,316,.6]], 4, '#7da295'); for (const y of [760,690,620,550,480]) dot(4, y, 6, 6, '#f8f2e0')
  fold([[-40,470,.2],[-44,400,1],[-42,326,.4]], 14, UNS); fold([[44,470,.2],[52,400,1],[54,326,.4]], 14, UNS, 1)
  shape([[-60,884],[-14,834],[-24,818],[-72,858]], '#f8f4e6', { shade: '#c9c4b0', line: 5, dry: 0 }); shape([[26,882],[-12,834],[0,818],[42,858]], '#f8f4e6', { shade: '#c9c4b0', line: 5, dry: 0 })
  // the cardigan: knitted by somebody who thought: big is warm
  shape([[-62,896],[-116,856],[-142,790],[-146,710],[-172,560],[-184,420],[-164,362],[-104,350],[-54,364],[-50,480],[-66,680],[-34,828]], CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 15, shift: [-24,16] })
  shape([[34,894],[98,850],[124,784],[124,710],[146,560],[164,420],[146,368],[92,352],[36,366],[28,480],[52,680],[16,828]], CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 15, shift: [-24,16] })
  for (const q of [[[-58,890],[-46,890],[-20,826],[-50,680],[-36,480],[-38,360],[-66,360],[-66,480],[-80,680],[-50,824]], [[32,888],[18,888],[-2,826],[34,680],[14,480],[18,362],[48,362],[44,480],[66,680],[30,824]]]) shape(q, CL, { shade: CAS, line: 5, dry: 0, cloth: 'knit', thread: 9, shift: [-6,4] })
  fold([[-128,620,.2],[-140,500,1],[-150,390,.4]], 20, CAS); fold([[118,600,.2],[130,500,1],[136,390,.4]], 20, CAS, 1)
  // where the sleeves pull at the knitting
  fold([[-140,726,.4],[-106,724,1],[-68,756,.2]], 15, CAS, 1, .36); fold([[124,718,.4],[92,716,1],[52,744,.2]], 15, CAS, -1, .36)
  // pockets full of a whole ward
  rod(-128, 460, -134, 520, 12, '#3f7f86'); rod(-112, 460, -112, 530, 12, '#e8a33c'); shape([[-100,470],[-98,506],[-74,506],[-74,470]], '#f8f0dc', { shade: '#cdb99a', line: 4, dry: 0 }); stroke([[-94,494,1],[-80,494,1]], 3, '#c98394')
  shape([[-158,470],[-72,466],[-70,392],[-88,380],[-148,384],[-162,400]], CL, { shade: CAS, line: 6, dry: 0, cloth: 'knit', thread: 11, shift: [-8,8] }); shape([[60,470],[136,474],[142,404],[128,386],[72,382],[56,398]], CL, { shade: CAS, line: 6, dry: 0, cloth: 'knit', thread: 11, shift: [-8,8] })
  // the watch, pinned upside down so only its owner can read it
  shape([[60,790],[84,792],[80,766],[64,764]], '#3f7f86', { line: 4, dry: 0 }); dot(72, 742, 26, 26, '#8a6a3c'); dot(71, 743, 23, 23, '#e0b35c'); dot(71, 743, 17, 17, '#fff8e6'); stroke([[71,743,1],[71,731,.6]], 4); stroke([[71,743,1],[82,748,.6]], 4)
}
// left hand reaches up to rub the back of an aching neck: the elbow sticks out
L.armL = () => {
  handAt('rest', -112, 920, .42, .92, -1, SK, SKS)
  sleeveOf([
    [[-66,856],[-116,846],[-220,790],[-272,764],[-256,726],[-218,718],[-150,746],[-82,776]],
    [[-272,764],[-262,808],[-206,866],[-140,934],[-100,904],[-136,856],[-184,800],[-196,752],[-218,718],[-256,726]],
  ], CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 14, shift: [-14,12] })
  sleeveFolds([-92,812], [-232,760], [-122,912], 74, CAS, 1)
  shape([[-154,928],[-128,950],[-88,910],[-112,884]], CL, { shade: CAS, line: 6, dry: 0, cloth: 'knit', thread: 9 })
}
// the same arm, hanging: shown as soon as the folded one goes somewhere (src/game/cast/rigs.ts, `open`)
L.armL_open = () => {
  const m = (q) => q.map(([x, ...r]) => [-16 - x, ...r])
  handAt('rest', -208, 616, -1.6, .92, 1, SK, SKS)
  shape(m([[66,866],[118,838],[160,750],[214,660],[228,606],[158,592],[140,646],[116,700],[78,764]]), CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 14, shift: [-14,12] }); sleeveFolds([-102,810], [-166,690], [-206,606], 74, CAS, 1)
  shape(m([[156,622],[226,634],[230,600],[158,590]]), CL, { shade: CAS, line: 6, dry: 0, cloth: 'knit', thread: 9 })
}
// right hand holds the strap of a tote that has had a long day too
const tote_ = () => {
  // leek, then the bag over it
  shape([[218,500],[246,494],[290,664],[264,674]], '#f4f0d6', { shade: '#bcc198', line: 5, dry: 0 })
  for (const q of [[[262,656],[276,744],[318,800],[332,790,1,1],[312,730],[290,650]],[[264,660],[250,740],[262,814],[278,806,1,1],[284,730],[284,660]],[[276,652],[312,706],[362,718],[364,704,1,1],[326,680],[296,640]]]) shape(q, '#6f9a4c', { shade: '#45703e', line: 5, dry: 3 })
  shape([[108,532],[150,540],[210,526],[262,540],[296,526],[312,420],[312,318],[286,284],[200,274],[124,286],[98,322],[98,430]], TO, { shade: TOS, line: 8, dry: 16, grain: -1.4, cloth: 'linen' })
  fold([[148,520,.3],[136,440,1],[140,340,.2]], 15, TOS); fold([[262,516,.3],[284,430,1],[280,330,.2]], 15, TOS, 1); stitch([[108,512],[156,520],[210,508],[260,520],[294,508]], '#a3683f', 8, 7, 2.6)
  // a drawing by somebody small, ironed on: a sun with legs
  dot(200, 400, 34, 32, '#e8a33c'); for (let i = 0; i < 9; i++) { const a = i * .7; stroke([[200+Math.cos(a)*40,400+Math.sin(a)*38,1],[200+Math.cos(a)*56,400+Math.sin(a)*52,.7]], 7, '#d9803a', { in: .05, out: .1 }) } dot(189, 406, 4, 5, '#5a2f28'); dot(211, 406, 4, 5, '#5a2f28'); stroke([[186,392,.5],[200,384,1],[214,392,.5]], 4, '#5a2f28'); stroke([[190,344,1],[184,316,1],[174,314,.6]], 5, '#5a2f28', { in: .05 }); stroke([[210,344,1],[216,316,1],[228,314,.6]], 5, '#5a2f28', { in: .05 })
}
L.armR = () => {
  rod(186, 590, 144, 520, 16, TO); rod(200, 590, 262, 520, 16, TO)
  tote_()
  handAt('carry', 190, 616, -1.5, .92, -1, SK, SKS)
  shape([[66,866],[118,838],[160,750],[214,660],[228,606],[158,592],[140,646],[116,700],[78,764]], CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 14, shift: [-14,12] }); sleeveFolds([86,810], [150,690], [190,606], 74, CAS, -1)
  shape([[156,622],[226,634],[230,600],[158,590]], CL, { shade: CAS, line: 6, dry: 0, cloth: 'knit', thread: 9 })
}
// the tote on her shoulder instead, the arm that holds on to its strap, and the tote put down at last (src/game/cast/held.ts)
L.body_tote = () => {
  // both run together from the hand up, beside the collar and over the shoulder: further out they would shine through the sleeve, which melts there (painted, melt)
  for (const q of [[[246,520],[178,640],[108,716],[63,852],[48,889]], [[150,520],[104,700],[58,850],[42,890]]]) { stroke(q, 17, lineOf(TO), { in: .01, out: .01, wob: .5 }); stroke(q, 12, TO, { in: .01, out: .01, wob: .5 }) }
  g.save(); g.translate(0, -10); tote_(); g.restore()
}
L.legs_floor = () => { g.save(); g.translate(60, -270); rod(150, 524, 176, 596, 14, TO); rod(176, 596, 232, 590, 14, TO); rod(232, 590, 262, 524, 14, TO); tote_(); g.restore() }
L.armR_open = () => {
  handAt('rest', 196, 606, -1.54, .92, -1, SK, SKS)
  shape([[66,866],[118,838],[160,750],[214,660],[228,592],[158,578],[140,646],[116,700],[78,764]], CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 14, shift: [-14,12] }); sleeveFolds([86,810], [150,690], [190,606], 74, CAS, -1)
  shape([[156,612],[226,624],[230,590],[158,580]], CL, { shade: CAS, line: 6, dry: 0, cloth: 'knit', thread: 9 })
}
L.back = () => {
  // a bun that has slid off to one side, and the pen everybody is looking for
  rod(-222, 1148, -120, 1060, 15, '#5f8fb0'); rod(-230, 1155, -212, 1139, 17, '#e0b35c')
  hairOf([[-196,1092],[-176,1140],[-126,1156],[-78,1136],[-62,1086],[-86,1036],[-140,1022],[-184,1046]], HA, (x, y) => Math.atan2(y - 1084, x + 122) + 1.3, { shade: HAS, light: HL, len: 58, wide: 10, line: 8, ends: 7 })
  stroke([[-190,1112,1],[-218,1112,.7],[-236,1092,.15]], 7, HA, { in: .05, out: .6 }); stroke([[-150,1024,1],[-172,1004,.7],[-168,980,.15]], 7, HA, { in: .05, out: .6 })
  hairOf([[-134,1040],[-80,1116],[30,1120],[104,1050],[118,960],[106,884],[84,858,1,1],[60,900],[-80,896],[-120,870,1,1],[-140,950]], HA, combed(-20, 960), { shade: HAS, light: HA, ends: 10 })
}
L.head = () => {
  skinOf([[-54,920],[6,920],[10,872],[-22,852],[-58,870]], SK, SKS, { line: 5 })
  // round, wide in the cheeks, a small soft chin
  skinOf([[-138,1020],[-110,1088],[-20,1112],[70,1086],[98,1018],[96,956],[62,898],[16,872],[-22,866],[-62,874],[-104,902],[-136,958]], SK, SKS)
  facePlanes({ l: -138, r: 98, top: 1062, chin: 868, eyes: [[-68,988],[28,988]], nose: [-20,950], mouth: [-14,903] }, SK, SKS)
  cheeks([[-96,942,34,26],[56,942,32,26]], .56)
  for (const [x, y] of [[-98,958],[-84,950],[-70,958],[-90,966],[42,958],[56,950],[70,958],[60,966]]) blush(x, y, 5, 4.6, '#a8482f', .75)
}
L.front = () => {
  // fringe swept over by the back of a hand, all day
  hairOf([[-146,930,1,1],[-158,1010],[-138,1084],[-86,1128],[-14,1142],[60,1124],[104,1070],[118,1000],[108,936,1,1],[92,990],[78,1030],[40,1058],[2,1066],[26,1086,1,1],[-40,1070],[-94,1036],[-120,984]], HA, combed(-24, 950, 16), { shade: HAS, light: HL, ends: 16 })
  for (const q of [[[100,1010],[128,960],[110,912],[126,880]],[[-138,960],[-160,912],[-142,872],[-158,846]]]) stroke(q.map((p, i) => [...p, i ? .75 : 1]), 7, HA, { in: .05, out: .6 })
}
const EYE = [[-68, 988, -1], [28, 988, 1]]
const brows = (d = 0) => { stroke([[-46,1030+d,.6],[-70,1032+d,1],[-98,1018+d,.3]], 9, HAS); stroke([[8,1036+d,.6],[32,1040+d,1],[60,1026+d,.3]], 9, HAS) }
const nose = () => noseOf([[-32,968],[-12,968],[-2,950],[0,938],[-18,930],[-38,934],[-44,946]], '#eda68a', [[-42,944,.3],[-34,932,.8],[-18,929,1],[-2,936,.6],[0,944,.2]], 4.5)
const tired = () => { for (const [x, y, s] of EYE) { stroke([[x-s*16,y-20,.2],[x,y-26,1],[x+s*20,y-18,.2]], 4, '#b56f78') } }
// half open, on principle
L.eyesOpen = () => { brows(); nose(); tired(); for (const [x, y, s] of EYE) { eye(x, y, 13, 14.5, '#7a5236'); onto(() => {}); shape([[x-20,y+20],[x+20,y+20],[x+19,y+7],[x,y+9],[x-19,y+7]], SK, { line: 0, dry: 0, blots: 0, inset: 0 }); stroke([[x-s*21,y+4,.5],[x,y+10,1.1],[x+s*27,y+5,.7]], 7.5); stroke([[x-s*12,y+21,.2],[x+s*4,y+24,.9],[x+s*20,y+18,.2]], 3.4, '#b56f78') } }
L.eyesClosed = () => { brows(-4); nose(); tired(); for (const [x, y, s] of EYE) { shut_(x, y+2, 21, -11, s, 7.5); stroke([[x+s*17,y-2,1],[x+s*30,y-6,.2]], 4.5) } }
L.mouthShut = () => { stroke([[-46,908,.3],[-26,902,1],[0,904,1],[20,918,.4]], 6, '#7c2f3a'); stroke([[20,926,.2],[27,918,.8],[24,908,.2]], 3.4, '#c0745f') }
L.mouthOpen = () => shape([[-42,914],[-12,909],[18,918],[8,892],[-14,884],[-34,892]], '#6e2b34', { line: 5, dry: 0, blots: 0, inset: 0, inside: () => { dot(-12, 888, 20, 9, '#d07468'); stroke([[-38,912,.7],[-12,908,1],[14,916,.7]], 6, '#f7ecd6') } })
// What one sees when she walks out (src/game/cast/index.ts, `backwards`).
L.body_back = () => {
  shape([[-74,880],[50,878],[92,560],[112,340],[104,318],[8,308],[-104,318],[-118,340],[-100,560]], UN, { shade: UNS, line: 7, dry: 10, grain: -1.5 })
  shape([[-62,896],[-14,884],[34,894],[98,850],[124,784],[124,710],[146,560],[164,420],[146,368],[92,352],[-10,346],[-104,350],[-164,362],[-184,420],[-172,560],[-138,720],[-112,858]], CA, { shade: CAS, line: 8, dry: 0, cloth: 'knit', thread: 15, shift: [-24,16] })
  shape([[-162,402],[-10,382],[148,404],[146,368],[92,352],[-10,346],[-104,350],[-164,362]], CL, { shade: CAS, line: 5, dry: 0, cloth: 'knit', thread: 9, shift: [-6,4] })
  fold([[-128,620,.2],[-140,500,1],[-150,410,.4]], 20, CAS); fold([[118,600,.2],[130,500,1],[136,410,.4]], 20, CAS, 1); fold([[-10,700,.2],[-20,560,1],[-14,410,.4]], 18, CAS)
}
// all of it hair, the fallen bun goes on top (layer `back`)
L.turned = () => {
  skinOf([[-54,920],[14,920],[14,872],[-20,860],[-58,870]], SK, SKS, { line: 5 })
  hairOf([[-146,960],[-156,1020],[-138,1084],[-86,1128],[-14,1142],[60,1124],[104,1070],[118,1000],[108,936],[70,896],[30,908],[-18,890],[-66,906],[-112,896]], HA, (x, y) => Math.atan2(1084 - y, -122 - x), { shade: HAS, light: HL, ends: 12 })
  shape([[-62,900],[-16,880],[32,898],[30,868],[-16,852],[-60,866]], CL, { shade: CAS, line: 5, dry: 0, cloth: 'knit', thread: 9 })
}
