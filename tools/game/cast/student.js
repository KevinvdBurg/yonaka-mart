// The exam student: a puffed-up jacket on two thin legs, hair that slept badly, headphones round the neck, a bag too full of books.
// The game multiplies the cut-out by RIG.scale.
RIG = { neck: [-20, 700], shoulderL: [-110, 640], shoulderR: [80, 636], walk: 'step', hand: [150, 420], scale: 1.186 }
painted({ joints: [[-112, 640, 56], [84, 636, 56]], melt: { armL_open: [[-96, 676], [-138, 618]], armR: [[66, 676], [108, 618]] } })
/** Hair that lies as it fell: out from the whorl, and down. */
const crown = (cx, cy, down = .55) => (x, y) => { const d = Math.hypot(x - cx, y - cy) || 1; return Math.atan2((y - cy) / d - down, (x - cx) / d) }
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
const J = '#d2683a', JS = '#96402f', JL = '#e58c52', LI = '#f3dfb4', LIS = '#c79d72', PT = '#46607a', PTS = '#2b3b56', SK = '#f3c6a0', SKS = '#cb856c', HA = '#3b3148', HAS = '#241d30', HL = '#7d6f96', BG = '#6b7048', BGS = '#434a34', TL = '#4a8f8c'
/** Where the down is sewn through: a soft valley with the thread at the bottom of it. */
function seams(...list) { for (const q of list) { const p = q.map((v, i) => [v[0], v[1], i && i < q.length - 1 ? 1 : .6]); fold(p, 14, JS, 0, .5); stroke(p, 3.4, JS, { in: .06, out: .06 }) } }
L.legs = () => {
  for (const q of [[[-86,330],[-14,330],[-28,190],[-34,70],[-38,46],[-82,46],[-88,70],[-88,190]], [[-6,330],[70,330],[70,190],[72,70],[66,46],[24,46],[18,70],[8,190]]]) shape(q, PT, { shade: PTS, line: 6, dry: 10, grain: -1.5, tone: .06 })
  for (const x of [-60, 46]) { shape([[x-29,74],[x+27,74],[x+27,52],[x-28,52]], '#7f9ab0', { shade: PTS, line: 5, dry: 0 }); fold([[x-22,190,.2],[x,180,1],[x+22,192,.2]], 10, PTS, 0) }
  for (const [x, s, c] of [[-62,-1,'#e8a33c'],[48,1,'#4a8f8c']]) { shape([[x-s*26,56],[x+s*18,58],[x+s*42,40],[x+s*66,26],[x+s*68,8],[x+s*56,2],[x-s*30,2],[x-s*36,26]], '#f3e6cc', { shade: '#bfa58c', line: 6, dry: 3, shift: [-10,8] }); stroke([[x-s*34,8,.8],[x+s*64,8,1]], 7, '#b0503a'); for (const u of [12, 26]) stroke([[x+s*u,54-u*.4,1],[x+s*(u+12),38-u*.3,1]], 5, c, { in: .05, out: .1 }) }
}
// the bag sits behind, bulging with books and little flags
L.back = () => {
  for (const [x, y, w, h, c, a] of [[112,640,76,110,'#4a8f8c',.1],[166,628,46,120,'#e0ac4c',-.12],[208,600,44,100,'#b8473a',-.3]]) {
    const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), 1, 1]
    shape([P(-w/2+5,-h/2),P(w/2+5,-h/2),P(w/2+5,h/2-5),P(-w/2+5,h/2-5)], '#f6ecd2', { shade: '#c9b48c', line: 4, dry: 0 }); shape([P(-w/2,-h/2),P(w/2,-h/2),P(w/2,h/2),P(-w/2,h/2)], c, { shade: tint(c,-.35), line: 5, dry: 6 }); stroke([[...P(-w*.3,h*.26).slice(0,2),.7],[...P(w*.3,h*.26).slice(0,2),1]], 5, '#f6ecd2')
    for (const [u, k] of [[-.2,'#f0d060'],[.16,'#e88a7a']]) shape([P(w*u,h/2-4),P(w*u+10,h/2-4),P(w*u+10,h/2+16),P(w*u,h/2+16)], k, { line: 3, dry: 0, blots: 0, inset: 0 })
  }
  shape([[40,614],[120,600],[214,576],[262,500],[274,400],[254,310],[196,278],[110,282],[50,320]], BG, { shade: BGS, line: 7, dry: 16, grain: -1.3, cloth: 'linen' })
  shape([[150,440],[250,444],[258,350],[240,312],[160,308]], '#848a58', { shade: BGS, line: 5, dry: 8 }); stitch([[158,428],[200,432],[242,432]], '#b9bd84', 7, 7, 2.2)
  stroke([[262,330,.8],[282,306,1],[280,288,.8]], 4, '#c4553f'); dot(280, 276, 15, 15, '#efe0c0'); stroke([[272,280,1],[276,276,.6]], 4); stroke([[284,280,1],[288,276,.6]], 4); stroke([[274,268,.5],[280,264,1],[286,268,.5]], 3)
}
L.body = () => {
  // one big warm cloud, quilted
  const b = [[-78,706],[-20,694],[42,704],[106,666],[142,580],[158,450],[152,336],[116,292],[10,282],[-106,290],[-156,330],[-168,450],[-158,580],[-134,666]]
  shape(b, J, { shade: JS, line: 8, grain: -1.35, dry: 12, shift: [-28,20], under: () => soft(-60, 560, 90, 120, JL, .4) })
  for (const y of [560, 452, 354]) { const w = y > 500 ? 146 : 160; seams([[-w,y+4],[-70,y-14],[10,y-16],[80,y-12],[w-6,y+6]]); for (const x of [-110,-60,40,90]) fold([[x,y-14,1],[x+3,y-34,.2]], 8, JS, 0, .5) }
  stroke([[-18,650,.6],[-14,470,1],[-16,290,.6]], 7, JS); stroke([[-14,646,.6],[-10,470,1],[-12,294,.6]], 2.6, '#dfa06a')
  // knitted hem, a little too long
  shape([[-126,306],[-10,294],[124,304],[122,262],[100,248],[-8,242],[-104,248],[-126,264]], '#7c3a34', { shade: '#52262c', line: 7, dry: 0, cloth: 'knit', thread: 12 })
  // the hood lies round the neck like a cushion
  shape([[-106,698],[-82,734],[-20,744],[46,734],[68,704],[62,652],[26,626],[-20,634],[-64,626],[-98,654]], LI, { shade: LIS, line: 7, dry: 0, cloth: 'wool', shift: [-16,14] }); tufts([[-106,698],[-82,734],[-20,744],[46,734],[68,704],[62,652],[26,626],[-20,634],[-64,626],[-98,654]], 16, 9, 3.4, '#cba878')
  // headphones, quiet for once. Close to the neck: further out they would shine through the sleeves, which melt there (painted, melt)
  for (const [d, w, c] of [[0, 19, HAS], [5, 6, blend(HAS, HL, .8)]]) { g.save(); g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); curve([[-78,676+d],[-60,638+d],[-19,618+d],[22,638+d],[40,676+d]], false).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore() } // the brush gives a thing this long and thin a saw edge
  for (const [x, s] of [[-82,-1],[44,1]]) { shape([[x-20,704],[x,717],[x+20,702],[x+21,668],[x,656],[x-20,668]], TL, { shade: '#2f6266', line: 6, dry: 0 }); dot(x+s*3, 687, 8, 13, '#c4553f'); dot(x+s*3-2, 690, 4, 6, '#d97a58') }
  // a page marker nobody dares to mention
  shape([[-92,512],[-52,518],[-48,480],[-88,474]], '#f3d766', { shade: '#c9a640', line: 4, dry: 0, blots: 0 }); lines_([[[-82,503],[-72,505],[-60,507]],[[-82,491],[-74,492],[-66,493]]], 3.4, '#5b4a6a')
}
// left fist props up one sleepy cheek
L.armL = () => {
  // folded in front of its own shoulder: there is no joint to see, so its line stays
  const J_ = PAINT.joints; PAINT.joints = []
  handAt('rest', -130, 716, 1.62, .84, -1, SK, SKS)
  sleeveOf([
    [[-84,682],[-140,664],[-206,570],[-236,492],[-212,450],[-160,452],[-128,520],[-92,600]],
    [[-236,492],[-214,570],[-176,660],[-156,712],[-92,702],[-102,630],[-126,540],[-160,452],[-212,450]],
  ], J, { shade: JS, line: 8, dry: 8, shift: [-16,14] })
  PAINT.joints = J_
  seams([[-208,604],[-168,592],[-112,604]], [[-218,530],[-180,514],[-132,526]], [[-186,664],[-144,652],[-100,660]])
  shape([[-164,718],[-90,708],[-94,676],[-168,686]], '#7c3a34', { shade: '#52262c', line: 6, dry: 0, cloth: 'knit', thread: 10 })
}
// the same arm, hanging: shown as soon as the folded one goes somewhere (src/game/cast/rigs.ts, `open`)
L.armL_open = () => {
  const m = (q) => q.map(([x, ...r]) => [-30 - x, ...r])
  handAt('rest', -180, 440, -1.6, .84, 1, SK, SKS)
  shape(m([[62,684],[120,656],[168,570],[190,476],[172,436],[118,430],[102,490],[88,560],[64,620]]), J, { shade: JS, line: 8, dry: 8, shift: [-16,14] }); seams(m([[84,602],[130,588],[162,600]]), m([[102,524],[140,510],[184,524]]))
  shape(m([[112,462],[184,468],[184,436],[114,430]]), '#7c3a34', { shade: '#52262c', line: 6, dry: 0, cloth: 'knit', thread: 10 })
}
// right hand holds a warm can
L.armR = () => {
  shape([[62,684],[120,656],[168,570],[190,476],[172,436],[118,430],[102,490],[88,560],[64,620]], J, { shade: JS, line: 8, dry: 8, shift: [-16,14] }); seams([[84,602],[130,588],[162,600]], [[102,524],[140,510],[184,524]])
  shape([[112,462],[184,468],[184,436],[114,430]], '#7c3a34', { shade: '#52262c', line: 6, dry: 0, cloth: 'knit', thread: 10 })
}
L.propR_can = () => {
  shape([[112,440],[120,447],[186,449],[194,442],[192,334],[184,325],[120,323],[112,330]], '#e0ac4c', { shade: '#a06d30', line: 5, dry: 3, blots: 4, strokes: false }); shape([[114,372],[192,375],[192,346],[113,343]], '#7a4a34', { line: 3.5, dry: 0 }); dot(152, 359, 11, 10, '#f3dfb4'); stroke([[118,443,.7],[153,436,1],[188,444,.7]], 4, '#fff0cc')
}
// the textbook: hugged to the chest, or held up in the hand (src/game/cast/held.ts)
const book_ = (x, y, a, k = 1) => {
  const P = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * k, y + (u * Math.sin(a) + v * Math.cos(a)) * k, 1, 1]
  shape([P(-66,-94),P(74,-94),P(74,86),P(-66,86)], '#f6ecd2', { shade: '#c9b48c', line: 5, dry: 0 }); shape([P(-76,-88),P(62,-88),P(62,96),P(-76,96)], '#3f7f8c', { shade: '#28525f', line: 7, dry: 14, cloth: 'linen' })
  stroke([[...P(-58,-86).slice(0,2),1],[...P(-58,94).slice(0,2),1]], 6, '#28525f', { in: .03, out: .03 }); shape([P(-34,28),P(42,28),P(42,68),P(-34,68)], '#f6ecd2', { shade: '#d6c096', line: 4, dry: 0 }); for (const v of [40, 54]) stroke([[...P(-22,v).slice(0,2),.8],[...P(30,v).slice(0,2),.8]], 4, '#5b4a6a')
  for (const [u, c] of [[-14,'#f0d060'],[14,'#e88a7a'],[40,'#f0d060']]) shape([P(u,92),P(u+13,92),P(u+13,116),P(u,116)], c, { line: 3, dry: 0, blots: 0, inset: 0 })
}
L.body_book = () => book_(-14, 540, .09)
L.propR_book = () => book_(158, 352, .12, .92)
L.handR = () => {
  handAt('grip', 150, 436, -1.5, .84, -1, SK, SKS)
}
L.head = () => {
  skinOf([[-46,746],[6,746],[10,696],[-20,682],[-50,694]], SK, SKS, { line: 5 })
  earOf(82, 786, 1, 1, SK, SKS)
  // young, soft, one cheek pushed up by the fist
  skinOf([[-138,820],[-110,886],[-20,910],[62,886],[90,822],[88,764],[58,710],[4,684],[-48,684],[-94,708],[-128,756]], SK, SKS)
  facePlanes({ l: -134, r: 90, top: 858, chin: 684, eyes: [[-70,776],[20,776]], nose: [-26,750], mouth: [-24,714] }, SK, SKS, .75)
  cheeks([[-92,748,34,24],[48,744,34,24]], .54)
}
L.front = () => {
  // slept on one side: a soft heap, tufts where the pillow was
  const h = [[-134,744],[-160,780],[-172,832],[-196,858,1,1],[-164,872],[-166,908],[-136,938],[-104,952],[-76,964],[-46,966],[-34,990,1,1],[2,972],[44,964],[84,940],[110,904],[136,900,1,1],[122,874],[118,828],[108,782],[92,766],[86,800],[66,840],[52,818],[34,806],[24,826],[6,850],[-8,822],[-32,802],[-44,828],[-62,846],[-74,818],[-96,804],[-104,828],[-118,806]]
  hairOf(h, HA, crown(-24, 930), { shade: HAS, light: HL, len: 68, wide: 11, line: 7, ends: 5 })
}
const EYE = [[-70, 776, -1], [20, 776, 1]]
const nose = () => noseOf([[-32,762],[-18,762],[-10,748],[-12,738],[-26,734],[-40,739],[-40,750]], '#f0aa8c', [[-38,742,.3],[-26,734,1],[-13,741,.3]], 4.2)
const bags = () => { for (const [x, y, s] of EYE) { stroke([[x-s*18,y-19,.2],[x,y-27,1],[x+s*21,y-18,.2]], 5, '#b3728c') } }
const brows = (d = 0) => { stroke([[-52,818+d,.6],[-74,822+d,1],[-98,812+d,.4]], 7, HA); stroke([[2,820+d,.6],[24,826+d,1],[48,816+d,.4]], 7, HA) }
L.eyesOpen = () => { brows(); nose(); bags(); for (const [x, y, s] of EYE) { eye(x, y, 14, 15, '#6a4f5e'); shape([[x-22,y+19],[x+22,y+19],[x+20,y+4+(s<0?-3:0)],[x,y+6+(s<0?-3:0)],[x-20,y+4+(s<0?-3:0)]], SK, { line: 0, dry: 0, blots: 0, inset: 0 }); const d = s < 0 ? -3 : 0; stroke([[x-s*21,y+3+d,.6],[x,y+7+d,1],[x+s*24,y+2+d,.7]], 8) } }
L.eyesClosed = () => { brows(-4); nose(); bags(); for (const [x, y, s] of EYE) shut_(x, y, 21, -10, s, 8) }
// not asleep. Nearly
L.eyesDown = () => { brows(-6); nose(); bags(); for (const [x, y, s] of EYE) { dot(x, y-8, 11, 6, '#33202a'); shut_(x, y-1, 22, 2, s, 8.5) } }
L.mouthShut = () => stroke([[-44,712,.4],[-34,716,1],[-24,711,1],[-12,717,.9],[-2,713,.3]], 5.5, '#7c2f3a')
L.mouthOpen = () => shape([[-42,720],[-24,725],[-6,720],[-8,700],[-24,692],[-40,700]], '#6e2b34', { line: 5, dry: 0, blots: 0, inset: 0, inside: () => dot(-24, 696, 13, 7, '#d07468') })
// What one sees when he walks out (src/game/cast/index.ts, `backwards`).
L.body_back = () => {
  shape([[-78,706],[-20,694],[42,704],[106,666],[142,580],[158,450],[152,336],[116,292],[10,282],[-106,290],[-156,330],[-168,450],[-158,580],[-134,666]], J, { shade: JS, line: 8, grain: -1.35, dry: 12, shift: [-28,20], under: () => soft(-60, 560, 90, 120, JL, .4) })
  for (const y of [560, 452, 354]) { const w = y > 500 ? 146 : 160; seams([[-w,y+4],[-70,y-14],[10,y-16],[80,y-12],[w-6,y+6]]) }
  shape([[-126,306],[-10,294],[124,304],[122,262],[100,248],[-8,242],[-104,248],[-126,264]], '#7c3a34', { shade: '#52262c', line: 7, dry: 0, cloth: 'knit', thread: 12 })
}
// the hood hangs down his back
L.turned = () => {
  earOf(82, 786, 1, 1, SK, SKS); earOf(-126, 786, -1, 1, SK, SKS)
  hairOf([[-140,770],[-172,832],[-196,858,1,1],[-164,872],[-166,908],[-136,938],[-104,952],[-76,964],[-46,966],[-34,990,1,1],[2,972],[44,964],[84,940],[110,904],[136,900,1,1],[122,874],[118,828],[104,776],[78,734],[40,744],[8,722],[-26,740],[-62,720],[-104,738]], HA, crown(-20, 900, .7), { shade: HAS, light: HL, len: 76, wide: 11, line: 7, ends: 12 })
  const h = [[-138,716],[-84,742],[-20,734],[52,742],[104,712],[92,640],[50,560],[-18,530],[-86,562],[-126,640]]
  shape(h, LI, { shade: LIS, line: 7, dry: 0, cloth: 'wool', shift: [-16,14] }); tufts(h, 26, 9, 4, '#b58c62'); fold([[-60,700,.3],[-54,640,1],[-34,580,.3]], 13, LIS); fold([[30,700,.3],[24,640,1],[4,580,.3]], 13, LIS, 1)
}
