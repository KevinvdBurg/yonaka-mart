// The office worker, about 45: a wet slate-blue coat that grew too big, loosened tie, crooked round glasses, big cold ears, a kind slump.
// The game multiplies the cut-out by RIG.scale.
RIG = { neck: [34, 745], shoulderL: [-92, 700], shoulderR: [112, 690], walk: 'step', hand: [190, 470], scale: 1.219 }
painted({ joints: [[-104, 696, 56], [122, 692, 56]], melt: { armL: [[-66, 734], [-108, 678]], armR: [[84, 728], [126, 674]], armR_open: [[86, 734], [128, 678]] } })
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
const C_ = '#6f8b98', CS = '#43586f', CL = '#86a0a8', SU = '#5b4b52', SH = '#f1e6ce', TIE = '#b8473a', SK = '#ecb594', SKS = '#c47a63', HA = '#54443f', GY = '#a99c92', LEA = '#94593a'
L.legs = () => {
  // trousers a size too long, gathered over small shoes
  for (const q of [[[-82,350],[-14,352],[-20,200],[-22,66],[-34,44],[-84,44],[-96,66],[-88,200]], [[2,352],[78,350],[86,200],[98,66],[88,42],[36,42],[26,66],[24,200]]]) shape(q, SU, { shade: '#3b2f3b', line: 6, dry: 10, grain: -1.5, cloth: 'wool' })
  for (const x of [-58, 62]) { fold([[x-28,88,.4],[x-2,74,1],[x+26,86,.2]], 11, '#33262f', 0, .5); fold([[x+6,250,.2],[x+10,180,1],[x+2,108,.2]], 12, '#33262f', -1, .4) }
  shape([[-92,50],[-32,50],[-26,24],[-34,2],[-122,2],[-132,16],[-118,34]], '#6b4436', { shade: '#442a28', line: 6, dry: 3 }); shape([[34,50],[96,50],[122,34],[138,16],[128,2],[38,2],[28,24]], '#6b4436', { shade: '#442a28', line: 6, dry: 3 })
  for (const [x, s] of [[-92,-1],[96,1]]) { stroke([[x-s*8,32,.3],[x+s*10,28,1],[x+s*22,18,.2]], 5, '#c99a78'); stroke([[x-s*52,6,.7],[x+s*30,6,1]], 5, '#3b2826') }
}
L.body = () => {
  // a coat like a bell: shoulders gone, all the weight of the rain at the hem
  const c = [[-22,752],[34,744],[94,752],[136,706],[154,600],[166,450],[190,226],[178,204],[104,210],[46,220],[22,380],[2,222],[-66,206],[-146,214],[-158,232],[-142,430],[-138,590],[-122,702],[-78,738]]
  shape(c, C_, { shade: CS, line: 8, grain: -1.55, dry: 14, cloth: 'wool', shift: [-30, 18], under: () => { soft(20, 200, 220, 110, '#3d5670', .5); soft(-86, 716, 76, 56, '#3d5670', .42); soft(120, 706, 60, 60, '#3d5670', .42) } })
  fold([[-108,640,.2],[-104,480,1],[-122,280,.4]], 22, CS); fold([[-62,430,.2],[-66,320,1],[-74,226,.5]], 18, CS); fold([[112,560,.2],[126,420,1],[142,230,.5]], 22, CS, 1); fold([[70,420,.2],[82,320,1],[88,224,.5]], 17, CS, 1)
  // where the sleeves pull at the cloth
  fold([[-134,612,.4],[-100,606,1],[-60,640,.2]], 16, CS, 1, .36); fold([[148,604,.4],[118,600,1],[92,632,.2]], 16, CS, -1, .36)
  // shirt, and a tie that came loose around four
  shape([[-18,752],[36,730],[90,748],[70,650],[40,582],[4,650]], SH, { shade: '#cbb698', line: 5, dry: 2, shift: [-12,6] })
  shape([[24,656],[46,654],[66,566],[52,522,1,1],[34,560]], TIE, { shade: '#7c2f30', line: 5, dry: 6, inside: () => { for (let y = 540; y < 660; y += 24) stroke([[14,y,1],[74,y+20,1]], 6, '#e9b886') } })
  shape([[14,700],[42,704],[52,674],[36,654],[18,670]], TIE, { shade: '#7c2f30', line: 5, dry: 2 })
  // lapels, one of them turned up against the wind
  shape([[-26,762],[-4,744],[4,656],[38,560,1,1],[-30,612],[-68,686],[-42,694],[-64,732]], CL, { shade: CS, line: 6, dry: 4, shift: [-10,8] })
  shape([[92,770],[78,742],[70,652],[38,560,1,1],[100,620],[128,692],[102,700],[128,752]], CL, { shade: CS, line: 6, dry: 4, shift: [-10,8] })
  stroke([[38,556,.4],[30,470,1],[24,384,.4]], 5, CS)
  // two buttons and the red one: sewn on at the office, with what there was
  for (const [y, k] of [[526,'#3c3340'],[384,'#3c3340']]) { dot(62-(526-y)*.06, y, 11, 11, k); dot(59-(526-y)*.06, y+3, 3, 3, '#8d8490') }
  dot(58, 456, 14, 14, '#7c2f30'); dot(57, 458, 12, 12, '#cf5a44'); stroke([[51,452,1],[63,464,1]], 3, '#f5e3bd'); stroke([[51,464,1],[63,452,1]], 3, '#f5e3bd'); stroke([[66,448,1],[74,434,.3]], 2.6, '#f5e3bd')
  // pockets that hands have lived in, one with a clean handkerchief
  shape([[-104,428],[-76,446],[-60,424],[-46,440],[-42,400],[-102,396]], '#f1e0c4', { shade: '#c9a98c', line: 4, dry: 0, blots: 0 }); stroke([[-98,418,.6],[-50,416,1]], 3, '#cf5a44')
  shape([[-118,416],[-36,408],[-36,384],[-116,390]], CL, { shade: CS, line: 5, dry: 3 }); shape([[92,404],[148,414],[152,390],[92,380]], CL, { shade: CS, line: 5, dry: 3 })
  // rain, still running off
  for (const [x, y] of [[-96,668],[-112,560],[-60,560],[-88,520],[-30,500],[-112,350],[-26,330],[108,640],[132,520],[94,500],[110,330],[150,310],[70,340],[-60,300],[126,260],[-120,262]]) { stroke([[x,y+12,.2],[x+1,y,1]], 4.2, '#b4cad0', { wob: .4 }); dot(x+1, y-1, 2.8, 3.4, '#cfe0e0') }
}
L.armL = () => {
  shape([[-66,738],[-116,714],[-160,620],[-180,520],[-178,446],[-114,446],[-110,520],[-98,610],[-62,668]], C_, { shade: CS, line: 7, dry: 10, cloth: 'wool', shift: [-14,10] })
  sleeveFolds([-94,696], [-138,570], [-146,452], 74, CS, 1)
  handAt('rest', -146, 440, -1.52, .86, 1, SK, SKS)
  shape([[-184,470],[-110,468],[-110,438],[-182,436]], CL, { shade: CS, line: 5, dry: 3 }); dot(-172, 453, 5, 5, '#3c3340')
}
const case_ = () => {
  // the case that has been to every meeting, and what a small daughter once made for it
  stroke([[146,414,.7],[154,446,1],[196,448,1],[212,416,.7]], 15, '#5f3a2c')
  shape([[92,410],[150,420],[214,420],[278,412],[288,390],[284,304],[270,276],[190,270],[108,274],[88,300],[84,386]], LEA, { shade: '#5f3a2c', line: 7, dry: 22, grain: .1, shift: [-14,12] })
  shape([[86,404],[186,412],[284,404],[270,352],[188,334],[102,350]], '#a96a44', { shade: '#6d4230', line: 5, dry: 10, shift: [-8,8] }); stitch([[106,362],[188,346],[266,362]], '#f0cd96', 7, 7, 2.2)
  dot(188, 344, 13, 14, '#7a5426'); dot(187, 346, 10, 11, '#dcae58'); for (const [x,y] of [[104,288],[268,290]]) dot(x, y, 13, 11, '#c08355')
  stroke([[226,416,.8],[240,392,1],[242,374,.8]], 3.6, '#cf5a44'); shape([[242,378],[260,362],[264,336],[246,320],[226,324],[218,344],[226,366]], '#f7ecd2', { shade: '#d2b48f', line: 4.5, dry: 0, blots: 0 }); dot(241, 342, 12, 12, '#e8a33c'); stitch([[226,362],[222,342],[230,328],[246,324],[258,338]], '#cf5a44', 5, 5, 2)
}
L.armR = () => {
  case_()
  handAt('carry', 180, 476, -1.5, .86, -1, SK, SKS)
  shape([[82,732],[136,712],[176,626],[206,520],[212,470],[148,462],[140,520],[122,590],[88,650]], C_, { shade: CS, line: 7, dry: 10, cloth: 'wool', shift: [-14,10] })
  sleeveFolds([112,690], [160,576], [180,474], 72, CS, -1)
  shape([[144,488],[216,496],[218,466],[146,458]], CL, { shade: CS, line: 5, dry: 3 }); dot(206, 481, 5, 5, '#3c3340')
}
// the same arm with nothing in it, and the case beside his shoes: while he waits at the counter (src/game/cast/held.ts)
L.armR_open = () => {
  const m = (q) => q.map(([x, ...r]) => [20 - x, ...r])
  shape(m([[-66,738],[-116,714],[-160,620],[-180,520],[-178,446],[-114,446],[-110,520],[-98,610],[-62,668]]), C_, { shade: CS, line: 7, dry: 10, cloth: 'wool', shift: [-14,10] })
  sleeveFolds([114,696], [158,570], [166,452], 74, CS, -1)
  handAt('rest', 166, 440, -1.62, .86, -1, SK, SKS)
  shape(m([[-184,470],[-110,468],[-110,438],[-182,436]]), CL, { shade: CS, line: 5, dry: 3 }); dot(192, 453, 5, 5, '#3c3340')
}
L.legs_floor = () => { g.save(); g.translate(40, -268); case_(); g.restore() }
L.head = () => {
  skinOf([[2,768],[70,768],[74,724],[36,706],[0,724]], SK, SKS, { line: 5 })
  earOf(-72, 838, -1, 1.16, SK, SKS); earOf(140, 832, 1, 1.12, SK, SKS)
  // a soft long face: all of it hangs a little
  skinOf([[-72,880],[-44,938],[34,958],[110,938],[140,880],[146,812],[122,752],[74,722],[6,720],[-46,748],[-76,808]], SK, SKS)
  facePlanes({ l: -72, r: 144, top: 944, chin: 722, eyes: [[-6,834],[80,832]], nose: [38,790], mouth: [44,748] }, SK, SKS)
  cheeks([[-34,792,32,24],[108,790,30,24]], .55)
  onto(() => soft(38, 742, 66, 32, '#a5776c', .34)); for (let i = 0; i < 22; i++) dot(r(-14,92), r(730,750), 1.4, 1.4, '#a5746a')
  lines_([[[6,733],[36,728],[66,734]]], 3, '#b56f5c')
}
L.front = () => {
  // what is left of the hair, damp, combed over; one lock has its own opinion
  hairOf([[-70,846],[-88,874],[-84,916],[-54,950],[-46,914],[-58,880],[-56,856]], HA, () => -1.75, { shade: '#33282c', light: '#8d7a6c', len: 52, wide: 9, line: 6, ends: 6 }); hairOf([[138,840],[158,868],[152,914],[122,950],[114,912],[126,880],[126,852]], HA, () => -1.4, { shade: '#33282c', light: '#8d7a6c', len: 52, wide: 9, line: 6, ends: 6 })
  hairOf([[-60,912],[-50,952],[4,978],[72,976],[124,948],[130,916],[104,944],[62,957],[14,958],[-28,942]], HA, (x) => .5 - (x + 60) * .0055, { shade: '#33282c', light: '#9a8579', len: 84, wide: 8, line: 6, ends: 5 })
  for (const q of [[[-48,938],[4,936],[44,918]],[[-32,950],[30,946],[74,922]],[[10,962],[60,952],[92,930]]]) stroke([[...q[0],1],[...q[1],1],[...q[2],.25]], 7, HA, { in: .05, out: .5 })
  lines_([[[-46,936],[10,962],[74,958]],[[-28,928],[20,950],[60,948]],[[60,966],[104,948],[124,918]]], 3.6, '#9a8579'); lines_([[[-76,906],[-78,884],[-66,862]],[[146,900],[150,880],[138,858]],[[-66,924],[-68,900],[-60,884]]], 4, GY)
  shape([[40,966],[50,986],[86,994,1,1],[76,980],[74,964]], HA, { line: 5, dry: 0 })
}
const EY = [[-6,834,-1],[80,832,1]]
const glasses = () => {
  for (const [x,y] of EY) { g.save(); g.globalAlpha = .16; dot(x, y, 36, 34, '#eaf6f2'); g.restore(); ringOf(x, y, 37, 35, 4.6, '#5b3a34'); stroke([[x-24,y+14,.2],[x-14,y+25,1],[x-2,y+29,.2]], 3.6, '#fffaf0') }
  stroke([[29,842,.8],[37,850,1],[45,842,.8]], 5.5, '#5b3a34'); stroke([[-42,840,1],[-70,848,.6]], 5, '#5b3a34'); stroke([[116,838,1],[138,844,.6]], 5, '#5b3a34')
  // the hinge, held together with a bit of tape
  shape([[108,850],[126,852],[128,834],[110,830]], '#f3e4c2', { line: 3, dry: 0, blots: 0, inset: 0 })
}
const brows = (d = 0) => { stroke([[-40,880+d,.4],[-14,896+d,1],[14,902+d,.7]], 9, HA); stroke([[60,900+d,.7],[88,894+d,1],[114,876+d,.4]], 9, HA) }
const nose = () => noseOf([[26,832],[46,834],[60,806],[68,788],[56,772],[38,768],[18,772],[8,788],[18,808]], '#eda588', [[8,794,.3],[14,775,.9],[38,767,1],[62,775,.8],[68,792,.3]])
L.eyesOpen = () => { brows(); for (const [x,y,s] of EY) { look_(x, y-2, 9.5, 11.5, s, '#6b4130', [1.15,1.3,.5], 6); stroke([[x-14,y-19,.2],[x,y-24,.9],[x+14,y-19,.2]], 3.4, '#c0796c') } glasses(); nose() }
L.eyesClosed = () => { brows(-3); for (const [x,y,s] of EY) { shut_(x, y, 17, -8, s, 6.5); stroke([[x-14,y-19,.2],[x,y-24,.9],[x+14,y-19,.2]], 3.4, '#c0796c') } glasses(); nose() }
// at something in his hand: the lids come down over half of the eye
L.eyesDown = () => { brows(-4); for (const [x,y,s] of EY) { dot(x, y-8, 8.5, 7, '#33202a'); dot(x+1, y-10, 5, 4, '#6b4130'); shut_(x, y-1, 18, 3, s, 6.5); stroke([[x-14,y+11,.2],[x,y+15,.8],[x+14,y+10,.2]], 3.2, '#c0796c') } glasses(); nose() }
L.mouthShut = () => { stroke([[14,752,.35],[34,746,1],[58,748,1],[76,758,.35]], 5.5, '#6e2f33'); stroke([[76,764,.2],[82,757,.8],[78,750,.2]], 3.4, '#b56f5c') }
L.mouthOpen = () => { shape([[14,758],[44,756],[76,762],[66,738],[44,730],[24,738]], '#6e2b34', { line: 4.5, dry: 0, blots: 0, inset: 0, inside: () => dot(46, 734, 18, 8, '#cf6f62') }) }
// What one sees when he walks out: the back of the coat, and of a head that worries (src/game/cast/index.ts, `backwards`). Drawn as the front is, the game mirrors it.
L.body_back = () => {
  shape([[-22,752],[34,744],[94,752],[136,706],[154,600],[166,450],[190,226],[178,204],[104,210],[46,206],[-66,206],[-146,214],[-158,232],[-142,430],[-138,590],[-122,702],[-78,738]], C_, { shade: CS, line: 8, grain: -1.55, dry: 14, cloth: 'wool', shift: [-30, 18], under: () => { soft(20, 200, 220, 110, '#3d5670', .5); soft(-86, 716, 76, 56, '#3d5670', .42); soft(120, 706, 60, 60, '#3d5670', .42) } })
  stroke([[30,722,.5],[26,560,1],[24,400,1],[20,212,.8]], 5, CS); fold([[24,392,.2],[34,300,1],[44,212,.5]], 20, CS, 1)
  fold([[-104,600,.2],[-100,470,1],[-116,260,.4]], 20, CS); fold([[116,580,.2],[126,430,1],[142,236,.5]], 20, CS, 1); fold([[-60,680,.2],[-20,650,1],[24,664,.2]], 12, CS, 0)
  shape([[-60,452],[24,444],[112,452],[112,420],[24,410],[-60,420]], CL, { shade: CS, line: 5, dry: 3 }); for (const x of [-42, 94]) { dot(x, 434, 10, 10, '#3c3340'); dot(x-3, 437, 3, 3, '#8d8490') }
  for (const [x, y] of [[-96,668],[-60,560],[-88,520],[-30,500],[-112,350],[-26,330],[108,640],[94,500],[110,330],[70,340],[-60,300],[126,260]]) { stroke([[x,y+12,.2],[x+1,y,1]], 4.2, '#b4cad0', { wob: .4 }); dot(x+1, y-1, 2.8, 3.4, '#cfe0e0') }
}
L.turned = () => {
  earOf(-72, 838, -1, 1.16, SK, SKS); earOf(140, 832, 1, 1.12, SK, SKS)
  skinOf([[-26,800],[96,800],[88,742],[36,728],[-20,742]], SK, SKS, { line: 5 })
  hairOf([[-78,850],[-76,900],[-46,946],[4,974],[72,974],[122,944],[150,896],[150,846],[128,800],[98,776],[66,784],[36,772],[4,784],[-26,774],[-56,800]], HA, combed(36, 840), { shade: '#33282c', light: '#9a8579', line: 7, ends: 10 })
  // thin on top, where he cannot see it himself
  onto(() => soft(40, 914, 34, 22, SK, .7))
  lines_([[[-30,930],[-56,880],[-44,816]],[[106,930],[132,880],[120,816]],[[18,884],[14,840],[16,796]],[[58,884],[62,838],[58,794]]], 4, GY)
  shape([[-40,762],[34,742],[112,762],[122,712],[36,690],[-56,712]], CL, { shade: CS, line: 6, dry: 4, shift: [-10,8] })
}
