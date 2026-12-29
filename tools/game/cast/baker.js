// The baker, up since three: as wide as a door, small feet, a dotted headscarf, flour everywhere, a plaster on one thumb, the first loaves under one arm.
RIG = { neck: [0, 900], shoulderL: [-190, 844], shoulderR: [190, 832], walk: 'step', hand: [262, 590] }
painted({ joints: [[-200, 838, 60], [200, 828, 60]], melt: { armL: [[-146, 846], [-202, 824]], armL_open: [[-150, 850], [-204, 820]], armL_big_open: [[-150, 850], [-204, 820]], armR_open: [[150, 850], [204, 820]], armR_big_open: [[150, 850], [204, 820]], sleeve: [[150, 850], [204, 820]] } })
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
const SHI = '#d9924a', SHIS = '#a05c34', SHL = '#ecb672', AP = '#f6ead0', APS = '#cbaa84', SK = '#e9a981', SKS = '#b86c55', SC = '#46788a', SCS = '#2c4c62', PT = '#6b4f48', PTS = '#42302f', FL = '#fffaf0', HA = '#6a3f2c'
const flour = (x, y, rx, ry, n) => onto(() => { soft(x, y, rx, ry, '#fffaf0', .75); g.save(); g.globalAlpha = .8; for (let i = 0; i < n; i++) dot(x + r(-rx,rx)*r(.3,1), y + r(-ry,ry)*r(.3,1), r(1.6,4.5), r(1.6,4), FL); g.restore() })
L.legs = () => {
  for (const s of [-1, 1]) shape([[s*10,420],[s*150,420],[s*140,240],[s*124,72],[s*112,52],[s*46,52],[s*36,72],[s*26,240]], PT, { shade: PTS, line: 7, dry: 12 })
  for (const s of [-1, 1]) { fold([[s*82-34,110,.2],[s*82,98,1],[s*82+34,110,.2]], 12, PTS, 0); shape([[s*44,60],[s*112,62],[s*150,40],[s*160,14],[s*144,2],[s*44,2],[s*34,24]], '#a0603e', { shade: '#653a2c', line: 7, dry: 4, shift: [-12,8] }); stroke([[s*40,9,.7],[s*152,9,1]], 7, '#ecd9b4'); onto(() => soft(s*90, 44, 34, 14, '#fffaf0', .5)) }
}
L.body = () => {
  const b = [[-84,922],[0,900],[84,920],[206,878],[232,790],[240,640],[236,500],[204,400],[0,376],[-206,400],[-238,500],[-242,640],[-232,790],[-208,880]]
  shape(b, SHI, { shade: SHIS, line: 8, dry: 14, grain: -1.4, shift: [-34,22], cloth: 'cotton' })
  skinOf([[-62,920],[0,846],[62,918],[30,936],[-30,936]], SK, SKS, { line: 5 }); shape([[-88,924],[-60,934],[0,842],[-30,826],[-96,880]], SHL, { shade: SHIS, line: 6, dry: 0, shift: [-8,6] }); shape([[88,922],[60,932],[0,842],[30,826],[96,878]], SHL, { shade: SHIS, line: 6, dry: 0, shift: [-8,6] })
  for (const [u, s] of [[-1,1],[1,1]]) rod(u*104, 800, u*78, 916, 21, AP)
  // the apron over a proud round belly
  const a = [[-118,800],[0,790],[118,804],[130,680],[196,630],[232,480],[232,260],[214,226],[110,212],[0,208],[-110,212],[-214,228],[-234,262],[-234,480],[-196,626],[-130,680]]
  shape(a, AP, { tone: .045, shade: APS, line: 8, dry: 14, grain: -1.5, shift: [-38,24], cloth: 'linen', under: () => { soft(-50, 480, 150, 130, '#fffaf0', .75); soft(20, 610, 210, 40, '#c99a74', .4) } })
  // where the sleeves pull at the shirt
  fold([[-232,748,.4],[-190,742,1],[-142,776,.2]], 18, SHIS, 1, .36); fold([[232,740,.4],[190,734,1],[142,768,.2]], 18, SHIS, -1, .36)
  fold([[-128,430,.2],[-154,330,1],[-166,222,.5]], 24, APS); fold([[-40,380,.2],[-52,300,1],[-54,216,.5]], 18, APS); fold([[130,430,.2],[158,330,1],[172,226,.5]], 24, APS, 1);
  stitch([[-212,246],[-110,232],[0,226],[110,232],[212,244]], '#d3a077', 10, 9, 2.6)
  // apron string under the belly, and the pin tucked through it
  shape([[-222,592],[-110,566],[0,558],[110,566],[222,594],[226,562],[110,534],[0,526],[-110,534],[-226,560]], '#46788a', { shade: SCS, line: 6, dry: 4, shift: [-6,8] })
  shape([[-176,420],[-60,412],[-54,340],[-72,320],[-160,326],[-180,346]], AP, { tone: .045, shade: APS, line: 6, dry: 4, shift: [-10,8], cloth: 'linen' }); stitch([[-168,408],[-114,404],[-66,401]], '#d3a077', 8, 7, 2.4)
  // an oven cloth that has met the oven
  shape([[30,556],[86,554],[98,430],[84,404],[30,404],[18,426]], '#c4553f', { shade: '#863634', line: 6, dry: 4, shift: [-10,8], cloth: 'cotton', inside: () => { for (const y of [440, 472, 504]) stroke([[10,y,1],[106,y+2,1]], 7, '#f3dfb4') } }); onto(() => soft(66, 420, 24, 18, '#5a2f28', .55))
  // handprints: one going down, one patting it off
  for (const [x, y, q] of [[-58,700,-.3]]) { onto(() => { g.save(); g.globalAlpha = .95; g.translate(x, y); g.rotate(q); soft(0, 10, 42, 46, '#d9bf96', .4); shape([[-20,2],[-13,14],[2,17],[16,13],[20,0],[12,-15],[-4,-18],[-17,-11]], FL, { line: 0, dry: 0, blots: 0, inset: 0, strokes: false }); for (let i = 0; i < 4; i++) dot(-18 + i * 12, 30 - Math.abs(i - 1.5) * 4, 5, 12, FL); g.restore() }) }
}
// left fist planted on the hip
L.armL = () => {
  skinOf([[-396,690],[-320,716],[-262,662],[-196,626],[-216,574],[-290,596],[-376,634]], SK, SKS); flour(-300, 646, 46, 34, 16); handAt('rest', -214, 602, -.3, 1.14, 1, SK, SKS, { bare: 1 })
  shape([[-160,884],[-252,862],[-350,774],[-412,684],[-386,640],[-312,672],[-260,730],[-176,770]], SHI, { shade: SHIS, line: 8, dry: 8, shift: [-18,14], cloth: 'cotton' }); sleeveFolds([-170,826], [-282,746], [-372,678], 92, SHIS, 1, { bare: 1 })
  shape([[-424,698],[-398,712],[-296,696],[-290,658],[-316,646],[-416,660]], SHL, { shade: SHIS, line: 6, dry: 0, shift: [-8,6] })
}
// right arm carries a paper bag of the first loaves
const bag_ = () => {
  for (const [x, y, a, c] of [[132,738,1.9,'#d9953f'],[184,752,1.62,'#cf8436'],[238,738,1.3,'#dda04a']]) { const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; shape([P(-80,-26),P(30,-34),P(74,-26),P(96,0),P(74,26),P(30,34),P(-80,26)], c, { shade: '#96552a', line: 6, dry: 6, shift: [-12,6], way: () => a, inside: () => { for (const u of [-2,30,62]) stroke([[...P(u-10,-18),.5],[...P(u,0),1],[...P(u+12,18),.4]], 11, '#f3d596') } }) }
  shape([[84,718],[112,730],[140,712],[172,730],[206,712],[240,730],[282,716],[288,600],[276,496],[250,480],[110,480],[92,500]], '#e6cb94', { shade: '#b08c58', line: 8, dry: 10, grain: -1.5, shift: [-22,16], tone: .05, calm: .8 })
  fold([[116,690,.2],[128,600,1],[118,520,.3]], 14, '#a58050'); fold([[250,690,.2],[240,610,1],[254,520,.3]], 14, '#a58050', 1)
  // an ear of wheat, stamped by hand
  stroke([[186,520,.5],[188,570,1]], 4, '#a8553a'); for (const [y, k] of [[566,1],[552,1.1],[538,1]]) for (const s of [-1, 1]) dot(188+s*10*k, y+4, 8, 4.6, '#a8553a', s*.7)
}
L.armR = () => {
  skinOf([[228,692],[306,692],[304,620],[270,574],[196,566],[168,622],[230,642]], SK, SKS)
  shape([[164,880],[246,854],[308,760],[322,672],[230,660],[208,736],[164,772]], SHI, { shade: SHIS, line: 8, dry: 8, shift: [-18,14], cloth: 'cotton' }); sleeveFolds([172,826], [240,756], [276,684], 88, SHIS, -1, { bare: 1 })
  shape([[220,704],[330,694],[330,658],[220,664]], SHL, { shade: SHIS, line: 6, dry: 0, shift: [-8,6] })
  FINISH('sleeve') // here and not at the end: the loaves reach up to the shoulder
  bag_()
  handAt('rest', 206, 606, 3.02, 1.14, -1, SK, SKS, { bare: 1 })
  // hot trays, forty years of them
  shape([[164,650],[184,654],[186,638],[166,634]], '#f3d9a8', { line: 3, dry: 0, blots: 0, inset: 0 }); flour(262, 612, 34, 26, 10)
}
// both arms empty and hanging, and the bag of loaves on the floor: while he waits at the counter (src/game/cast/held.ts)
const hang = (f, big = false) => {
  const m = (q) => q.map(([x, ...r]) => [f * x, ...r])
  // `big`: flat hands, bent back at the wrist, so that they stand up with the thing between them when the forearm lies level
  if (big) handAt('open', f * 288, 500, f < 0 ? .12 : Math.PI - .12, 1.14, f, SK, SKS); else handAt('rest', f * 292, 494, -1.57 + f * .05, 1.14, -f, SK, SKS)
  skinOf(m([[222,700],[306,700],[318,600],[322,500],[298,474],[266,480],[250,590]]), SK, SKS); onto(() => { soft(f * 294, 482, 30, 17, SK, .95); soft(f * 294, 480, 24, 13, SK, .95) }); // the wrist runs on into the hand, no line across it
  flour(f * 290, 560, 26, 34, 12)
  shape(m([[164,880],[246,854],[306,770],[324,684],[226,668],[206,736],[164,772]]), SHI, { shade: SHIS, line: 8, dry: 8, shift: [-18,14], cloth: 'cotton' }); sleeveFolds([f * 172,826], [f * 238,758], [f * 274,690], 88, SHIS, -f, { bare: 1 })
  shape(m([[216,706],[328,716],[332,680],[220,668]]), SHL, { shade: SHIS, line: 6, dry: 0, shift: [-8,6] })
}
L.armL_open = () => hang(-1)
L.armR_open = () => hang(1)
L.armL_big_open = () => hang(-1, true)
L.armR_big_open = () => hang(1, true)
L.legs_floor = () => { g.save(); g.translate(170, -476); bag_(); g.restore() }
L.head = () => {
  earOf(-126, 1010, -1, 1.15, SK, SKS); earOf(132, 1012, 1, 1.15, SK, SKS)
  // wide and low, all cheeks, a chin on a chin
  skinOf([[-124,1060],[-86,1118],[4,1130],[94,1116],[132,1058],[148,990],[128,920],[70,878],[2,866],[-66,880],[-122,922],[-140,990]], SK, SKS)
  facePlanes({ l: -140, r: 148, top: 1078, chin: 868, eyes: [[-46,1008],[58,1010]], nose: [8,968], mouth: [8,918] }, SK, SKS, .9)
  cheeks([[-90,974,44,34],[98,976,44,34]], .62); lines_([[[-46,892],[4,880],[56,892]]], 4, '#b86c55')
  flour(-96, 960, 26, 16, 9)
}
L.front = () => {
  hairOf([[-134,1068],[-142,1024,1,1],[-122,1040],[-112,1010,1,1],[-98,1046],[-86,1078]], HA, () => -1.7, { shade: '#432820', light: '#8d5a3e', len: 30, wide: 7, line: 5, ends: 3 }); hairOf([[140,1066],[146,1026,1,1],[128,1042],[114,1016,1,1],[104,1048],[92,1078]], HA, () => -1.4, { shade: '#432820', light: '#8d5a3e', len: 30, wide: 7, line: 5, ends: 3 })
  // the knot at the back sticks out like two leaves
  shape([[118,1118],[166,1172],[204,1186],[214,1164],[176,1122],[132,1096]], SC, { shade: SCS, line: 6, dry: 3 }); shape([[122,1098],[180,1100],[222,1070],[208,1050],[160,1062],[122,1080]], SC, { shade: SCS, line: 6, dry: 3 })
  shape([[-140,1062],[-138,1122],[-88,1172],[4,1190],[98,1172],[142,1122],[142,1066],[70,1084],[2,1090],[-70,1082]], SC, { shade: SCS, line: 8, dry: 10, grain: -.3, shift: [-20,14], cloth: 'cotton', inside: () => { for (let y = 1070, q = 0; y < 1200; y += 32, q++) for (let x = -140 + (q%2)*22; x < 150; x += 44) dot(x + r(-3,3), y + r(-3,3), 6.5, 6.5, '#f3e6cc') } })
  shape([[-140,1064],[-70,1084],[2,1092],[70,1086],[142,1068],[140,1046],[70,1064],[2,1070],[-70,1062],[-138,1042]], '#386478', { shade: SCS, line: 6, dry: 0 }); dot(128, 1096, 19, 18, '#386478'); lines_([[[116,1092],[130,1104],[142,1098]]], 4, SCS)
}
const EYE = [[-46, 1008, -1], [58, 1010, 1]]
const brows = (d = 0) => { stroke([[-22,1040+d,.7],[-48,1048+d,1],[-80,1034+d,.4]], 15, HA); stroke([[34,1042+d,.7],[62,1050+d,1],[94,1036+d,.4]], 15, HA) }
const nose = () => { noseOf([[-6,1014],[18,1016],[36,990],[42,968],[24,948],[4,944],[-20,950],[-30,970],[-22,992]], '#e2906f', [[-28,974,.4],[-18,951,1],[6,943,1.1],[28,951,1],[40,974,.4]], 5.5); flour(16, 984, 10, 7, 3) }
L.eyesOpen = () => { brows(); nose(); for (const [x, y, s] of EYE) { look_(x, y, 10.5, 12, s, '#5f3f2a', [.6,1.35,.6], 6.5); stroke([[x-16,y-16,.3],[x,y-13,1],[x+17,y-17,.3]], 4, '#b86c55'); lines_([[[x+s*28,y+4],[x+s*36,y],[x+s*42,y+2]],[[x+s*28,y-5],[x+s*36,y-10],[x+s*42,y-10]]], 3, '#b86c55') } }
L.eyesClosed = () => { brows(5); nose(); for (const [x, y, s] of EYE) { shut_(x, y-3, 19, 14, s, 8); lines_([[[x+s*28,y+4],[x+s*36,y],[x+s*42,y+2]],[[x+s*28,y-5],[x+s*36,y-10],[x+s*42,y-10]]], 3, '#b86c55') } }
L.mouthShut = () => { stroke([[-54,936,.4],[-28,918,1],[8,912,1.1],[42,920,1],[68,940,.4]], 7, '#6e2f33'); for (const [x, s] of [[-60,-1],[74,1]]) stroke([[x-s*4,930,.2],[x+s*3,940,.9],[x-s*2,951,.2]], 4, '#b05f4c') }
L.mouthOpen = () => shape([[-54,940],[-20,930],[8,928],[38,931],[70,942],[56,908],[32,888],[4,882],[-24,888],[-44,908]], '#6e2b34', { line: 6, dry: 0, blots: 0, inset: 0, inside: () => { dot(8, 888, 32, 13, '#d07468'); shape([[-46,944],[-6,934],[-4,918],[-40,922]], '#f7ecd6', { line: 0, dry: 0, blots: 0, inset: 0 }); shape([[14,934],[62,944],[54,922],[14,918]], '#f7ecd6', { line: 0, dry: 0, blots: 0, inset: 0 }) } })
// What one sees when he walks out (src/game/cast/index.ts, `backwards`): braces of the apron, and its bow.
L.body_back = () => {
  shape([[-84,922],[0,900],[84,920],[206,878],[232,790],[240,640],[236,500],[204,400],[0,376],[-206,400],[-238,500],[-242,640],[-232,790],[-208,880]], SHI, { shade: SHIS, line: 8, dry: 14, grain: -1.4, shift: [-34,22], cloth: 'cotton' })
  for (const u of [-1, 1]) rod(u*78, 912, u*-60, 580, 21, AP); fold([[-150,760,.2],[-170,640,1],[-160,460,.4]], 22, SHIS); fold([[150,760,.2],[170,640,1],[160,460,.4]], 22, SHIS, 1)
  shape([[-234,592],[0,566],[234,594],[236,562],[0,534],[-238,560]], SC, { shade: SCS, line: 6, dry: 4, shift: [-6,8] })
  for (const u of [-1, 1]) { shape([[0,556],[u*50,600],[u*92,584],[u*74,540]], SC, { shade: SCS, line: 6, dry: 3 }); shape([[u*4,548],[u*22,440],[u*52,430],[u*30,546]], SC, { shade: SCS, line: 6, dry: 3 }) } dot(0, 552, 17, 17, SC)
  shape([[-100,926],[0,940],[100,926],[92,892],[0,874],[-92,892]], SHL, { shade: SHIS, line: 6, dry: 0, shift: [-8,6] })
}
L.turned = () => {
  earOf(-126, 1010, -1, 1.15, SK, SKS); earOf(132, 1012, 1, 1.15, SK, SKS)
  skinOf([[-104,1020],[108,1020],[104,930],[70,898],[2,888],[-66,898],[-98,930]], SK, SKS)
  hairOf([[-134,1060],[-130,980],[-100,934],[-44,948],[4,930],[50,948],[106,934],[136,982],[140,1060]], HA, (x) => -1.57 - x * .0012, { shade: '#432820', light: '#8d5a3e', len: 46, wide: 9, line: 5, ends: 9 })
  shape([[-140,1052],[-138,1122],[-88,1172],[4,1190],[98,1172],[142,1122],[142,1052],[70,1040],[2,1032],[-70,1040]], SC, { shade: SCS, line: 8, dry: 10, grain: -.3, shift: [-20,14], cloth: 'cotton', inside: () => { for (let y = 1040, q = 0; y < 1200; y += 32, q++) for (let x = -140 + (q%2)*22; x < 150; x += 44) dot(x + r(-3,3), y + r(-3,3), 6.5, 6.5, '#f3e6cc') } })
  for (const u of [-1, 1]) shape([[2,1056],[u*44,1086],[u*84,1072],[u*70,1036]], '#386478', { shade: SCS, line: 6, dry: 3 }); shape([[-6,1050],[-34,960],[-8,952],[6,1048]], '#386478', { shade: SCS, line: 6, dry: 3 }); shape([[4,1050],[30,954],[52,966],[16,1052]], '#386478', { shade: SCS, line: 6, dry: 3 }); dot(3, 1054, 15, 15, '#386478')
}
