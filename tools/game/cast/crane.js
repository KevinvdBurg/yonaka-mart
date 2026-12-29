// The coworker: tall, slim, careful. White hair with one red lock, a dark high collar, a white coat whose sleeves end like feathers.
// crane.js and crane_wet.js are ONE drawing: edit crane.js, then  sed 's/WET = false/WET = true/' crane.js > crane_wet.js
// WET: the night she comes in out of the storm. No apron yet, soaked, one arm held close.
// 1.75 m does not fit the design window: the game must multiply the cut-out by RIG.scale.
const WET = false
const K = 0.98
RIG = { neck: [0, 790*K], shoulderL: [-62*K, 745*K], shoulderR: [66*K, 738*K], walk: 'step', hand: [118*K, 640*K], scale: +(1225 / (1016 * K)).toFixed(3) }
// Painted like the others, but quieter: she is nearly all white, and there every stroke shows.
// Head and hair keep the smooth line of before: a line gone over twice reads as a wrinkle on her.
const smoothInk = ink, calmly = (f) => { const loose = ink; ink = smoothInk; f(); ink = loose }
painted({ tone: .06, calm: .6, glow: .1, joints: [[-62*K, 744*K, 34], [66*K, 738*K, 34]], melt: { armL: [[-52*K, 784*K], [-84*K, 724*K]], armR: [[54*K, 780*K], [86*K, 720*K], [10*K, 662*K, 170*K, 900*K]] } })
const W_ = WET ? '#d5d2cd' : '#ebdfca', WS = WET ? '#8f97b2' : '#b3a9b9', FO = WET ? '#6f7a9c' : '#8f839c', HAIR = WET ? '#d9d8da' : '#f0e6d2', HS = WET ? '#949bb6' : '#b9b0c4', TIP = '#4b4863', RED = '#cf4634', AP = '#3f7f7c', APS = '#285458', SK = '#f5d3b8', SKS = '#cf987f', PT = '#4a4560', NECK = '#454062'
/** One feather, its last third dipped in ink. */
const feather = (x, y, x2, y2, w, dip = true) => {
  const dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy), nx = -dy / d * w, ny = dx / d * w, at = (t, s) => [x + dx * t + nx * s, y + dy * t + ny * s]
  shape([at(0, .7), at(.45, 1), at(.82, .72), [...at(1, 0), 1, .0], at(.82, -.72), at(.45, -1), at(0, -.7)], HAIR, { shade: HS, shift: [-6, 5], line: dip ? 5.4 : 3.4, size: 9, tone: .04, dry: 0, blots: 2, inset: 2, ink: blend(lineOf(HAIR), HS, dip ? .15 : .45), inside: () => { if (dip) { const q = g.createLinearGradient(...at(.58, 0), ...at(.95, 0)); q.addColorStop(0, TIP + '00'); q.addColorStop(1, TIP + 'f0'); g.fillStyle = q; g.fillRect(Math.min(x, x2) - 40, Math.min(y, y2) - 40, Math.abs(dx) + 80, Math.abs(dy) + 80) } } })
  stroke([[...at(.05, 0), .5], [...at(.5, .1), .8], [...at(.86, 0), .1]], 2.6, '#bdb4c4')
}
const drop = (x, y, s = 1) => { shape([[x, y + 13 * s, 1, 1], [x + 6 * s, y], [x, y - 6 * s], [x - 6 * s, y]], '#c4dbe6', { shade: '#7f9dbb', shift: [-2, 2], line: 4, dry: 0, blots: 0, inset: 1 }) }
/** Straight hair: away from the crown, and the lower it comes the more it simply hangs. */
const falls = (x, y) => Math.atan2(Math.min(-14, y - 1044), (x - 8) * Math.max(.05, Math.max(0, Math.min(1, (y - 860) / 170)) ** 1.5 * 1.4))
/** The ends of her hair, dipped in ink like the feathers. */
const dipped = (y0, y1) => onto(() => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, TIP + '00'); q.addColorStop(1, TIP + 'e4'); g.fillStyle = q; g.fillRect(-150, y1 - 60, 300, y0 - y1 + 60) })
const skin = (fingers, palm, back) => handOf(fingers, palm, SK, { shade: SKS, line: 3.8, glow: '#e0705a', back })
L.back = () => {
  // long straight hair, folded behind her like a wing, its ends dark
  const h = WET ? [[-78,960],[0,1016],[80,960],[98,860],[92,760],[84,664,1,1],[62,716],[44,640,1,1],[14,720],[-22,652,1,1],[-44,716],[-78,650,1,1],[-90,760],[-96,860]]
    : [[-84,960],[0,1020],[86,960],[108,860],[112,760],[120,676,1,1],[84,712],[66,640,1,1],[30,712],[-10,650,1,1],[-40,716],[-82,646,1,1],[-88,716],[-122,682,1,1],[-112,770],[-106,860]]
  hairOf(h, blend(HAIR, HS, .5), (x, y) => -1.57 + x * .0016, { shade: blend(HS, '#5f5878', .22), light: blend(HAIR, HS, .3), len: 130, wide: 12, line: 7, ends: 0 })
  dipped(742, 660)
}
L.legs = () => {
  const boot = (x, d, y) => { g.save(); g.translate(x, y); g.rotate(d > 0 ? 0 : .05)
    shape([[-19,70],[19,72],[20,44],[20+Math.max(0,d)*12,28],[18+Math.max(0,d)*24,8],[8,0],[-10,0],[-18+Math.min(0,d)*24,8],[-20+Math.min(0,d)*10,30]], '#8a5a41', { shade: '#5a3630', line: 6.6, dry: 3, shift: [-8, 8] })
    stroke([[-19,63,.6],[0,58,1],[19,65,.6]], 5, '#c48e62'); for (const y of [46,35]) stroke([[-7+d*5,y,.5],[8+d*5,y+2,1]], 3, '#ecd3a2', { in: .1, out: .1 }); stroke([[-18+Math.min(0,d)*20,8,.5],[0,6,1],[18+Math.max(0,d)*20,9,.4]], 3.6, '#4a2c2a'); g.restore() }
  shape([[-12,372],[-70,374],[-62,250],[-50,170],[-47,52],[-18,50],[-16,170],[-10,250]], PT, { shade: '#2f2a45', line: 6.6, dry: 8, grain: -1.5, shift: [-10, 8] })
  shape([[12,372],[72,374],[58,250],[44,176],[50,60],[22,56],[13,176],[8,250]], PT, { shade: '#2f2a45', line: 6.6, dry: 8, grain: -1.5, shift: [-10, 8] })
  fold([[-40,330,.2],[-40,220,1],[-32,100,.2]], 8, '#262138', -1, .4); fold([[40,330,.2],[34,220,1],[34,100,.2]], 8, '#262138', -1, .4)
  boot(-33, -1, 0); boot(37, 1, 4)
}
L.body = () => {
  // the coat: narrow shoulders, then it opens like a folded wing
  const c = [[-40,802],[0,790],[42,802],[76,772],[84,690],[78,590],[94,450],[138,292],[112,262],[70,250],[28,246],[-14,240],[-58,246],[-98,240],[-128,262],[-96,440],[-78,590],[-82,690],[-74,772]]
  shape(c, W_, { shade: WS, line: 8, grain: -1.5, dry: 0, cloth: 'cotton', shift: [-24, 14], under: () => {
    if (WET) { const q = g.createLinearGradient(0, 470, 0, 250); q.addColorStop(0, '#7587a800'); q.addColorStop(1, '#6d80a4b8'); g.fillStyle = q; g.fillRect(-160, 220, 320, 260) }
  } })
  fold([[-60,470,.2],[-76,360,1],[-92,268,.3]], 15, FO); fold([[70,470,.2],[88,360,1],[100,262,.3]], 15, FO, 1); fold([[-20,WET?520:350,.2],[-28,320,1],[-34,262,.3]], 12, FO); fold([[36,WET?500:350,.2],[42,310,1],[44,262,.3]], 12, FO, 1)
  fold([[-66,744,.2],[-58,690,1],[-66,620,.2]], 11, FO); fold([[68,740,.2],[60,680,1],[66,610,.2]], 11, FO, 1)
  if (WET) {
    // buttoned to the top, tied with the only string she had, and the rain still running down
    stroke([[2,776,.5],[6,640,1],[0,430,.5],[4,300,.2]], 5, '#6b6480'); for (const y of [730,672,548,490]) dot(14, y, 6, 6, '#6f5560')
    fold([[-70,560,.2],[-20,566,1],[64,550,.2]], 14, FO, 0); stroke([[-80,592,.8],[0,580,1],[80,596,.8]], 9, '#a98a62'); stitch([[-78,593],[0,581],[78,596]], '#e2cb9c', 5, 6, 2.2)
    stroke([[-22,582,1],[-40,556,.8],[-34,520,.3]], 7, '#a98a62'); stroke([[-22,582,1],[-12,550,.8],[-18,506,.3]], 7, '#a98a62'); dot(-22, 582, 8, 7, '#c3a274')
    for (const [x,a,b] of [[-52,720,610],[34,560,400],[58,700,620],[-56,430,300],[72,420,310]]) stroke([[x,a,.1],[x-3,(a+b)/2,.9],[x+2,b,.3]], 5, '#a3b3cd')
    for (const [x,y] of [[-90,222],[26,226],[100,238]]) drop(x, y)
  } else {
    // the shop's apron. It is the right length.
    const a = [[-42,706],[0,700],[44,708],[52,630],[78,556],[90,440],[96,338],[52,322],[0,330],[-50,320],[-94,340],[-88,440],[-76,556],[-50,630]]
    shape(a, AP, { shade: APS, line: 7, grain: -1.45, dry: 12, cloth: 'linen', shift: [-20, 12] })
    fold([[-62,540,.2],[-70,440,1],[-76,350,.4]], 13, APS); fold([[68,540,.2],[74,440,1],[78,348,.4]], 13, APS, 1); fold([[-20,404,.2],[-24,370,1],[-24,336,.4]], 10, APS)
    stroke([[-36,694,.5],[0,689,1],[38,695,.5]], 5, '#7fb0a4'); stitch([[-86,352],[-48,334],[0,343],[52,335],[88,350]], '#d9c792', 7, 7, 2.4)
    stroke([[-78,566,.8],[0,552,1],[80,568,.8]], 14, APS); stroke([[-74,570,.4],[0,557,1],[76,572,.4]], 4, '#6ea59b')
    // the pocket: a wooden bobbin, wound with one red thread
    shape([[-6,530,1,1],[20,534,1,1],[18,462,1,1],[-8,460,1,1]], RED, { shade: '#973630', shift: [-5,3], line: 5, dry: 0, blots: 0 }); for (const y of [514,504,494]) stroke([[-5,y,.6],[8,y+3,1],[19,y+1,.6]], 2.6, '#f0957a')
    shape([[-13,540],[27,544],[28,532],[-12,528]], '#c9955a', { shade: '#8f6038', shift: [-3,3], line: 5, dry: 0, blots: 0 })
    shape([[-44,492],[0,486],[46,494],[42,424],[0,410],[-42,422]], '#4b8f89', { shade: APS, shift: [-10,10], line: 4, dry: 4, cloth: 'linen' }); stitch([[-38,482],[0,477],[40,484]], '#d9c792', 6, 6, 2.4)
    stroke([[16,522,1],[44,514,1],[56,470,1],[42,436,.9],[52,392,.6]], 7.5, RED, { in: .05, out: .2 })
  }
  // white collar, folded open under the dark one
  shape([[-27,836],[0,830],[27,836],[33,796],[0,770],[-33,796]], NECK, { shade: '#2b2743', line: 6, dry: 3, shift: [-8,4] })
  for (const s of [-1, 1]) { shape([[s*30,816],[s*67,782],[s*47,742,1,1],[0,772,1,1],[s*20,792]], W_, { line: 0, dry: 0, blots: 0, inset: 0 }); fold([[s*50,736,.2],[s*24,750,1],[s*2,764,.6]], 9, FO, 0, .24); stroke([[s*52,739,.2],[s*26,756,1],[0,771,.9]], 3.4, blend(lineOf(W_), FO, .35)) }
}
// left arm hangs; the sleeve widens and ends like a wing
L.armL = () => {
  for (const f of [[-140,580,-196,462,14],[-138,560,-182,420,15],[-126,540,-158,392,15],[-102,540,-84,420,12]]) feather(...f)
  skin([[-137,450,-143,414,17,14],[-125,447,-129,404,18,14],[-112,449,-113,410,17,14]], [[-146,500],[-102,500],[-100,466],[-108,446],[-134,443],[-147,464]], [[-105,484,-93,450,17,14,-3]])
  shape([[-46,776],[-78,764],[-102,700],[-126,610],[-152,540],[-146,512],[-120,504],[-92,514],[-82,560],[-66,640],[-42,706]], W_, { shade: WS, line: 8, dry: 0, cloth: 'cotton', shift: [-14, 10] })
  g.save(); g.globalAlpha = .5; sleeveFolds([-64,745], [-104,640], [-122,528], 58, FO, 1, { bare: true }); g.restore()
  for (const f of [[-138,580,-164,492,15],[-96,580,-88,496,15],[-128,582,-140,482,17],[-110,584,-114,484,17]]) feather(...f, false)
  if (WET) {
    // where it was caught, somebody's red cord, tied one-handed
    stroke([[-116,668,.9],[-90,664,1],[-64,674,.8]], 15, RED); stroke([[-112,672,.4],[-88,668,.8],[-68,676,.4]], 3, '#f0957a'); stroke([[-108,664,1],[-128,648,.9],[-134,616,.3]], 7, RED); stroke([[-108,664,1],[-118,636,.8],[-116,606,.3]], 7, RED); dot(-108, 666, 8, 8, '#a83a30')
    drop(-178, 412); drop(-92, 404, .9)
  } else {
    // the same place, mended since: small red stitches
    stroke([[-110,650,1,1],[-101,670,1,1],[-93,649,1,1],[-84,671,1,1],[-75,652,1,1],[-68,668,.8,1]], 7.5, RED, { in: .05, out: .05 })
  }
}
const upper = [[46,774],[80,764],[108,700],[134,626],[134,580],[108,562],[86,582],[68,640],[42,704]]
L.armR = () => {
  if (WET) {
    // folded across, holding the other one still
    for (const f of [[78,582,98,470,13],[54,580,62,440,15],[28,580,24,430,15],[2,584,-12,452,14],[-20,592,-38,492,12]]) feather(...f)
    sleeveOf([[[46,774],[80,764],[106,700],[126,620],[116,572],[84,560],[70,600],[62,650],[42,704]], [[118,600],[104,566],[60,558],[4,572],[-42,590],[-46,642],[-16,650],[40,632],[84,634]]], W_, { shade: WS, line: 8, dry: 0, cloth: 'cotton', shift: [-12,12] })
    fold([[72,650,.2],[92,628,1],[112,632,.2]], 10, FO, 0); fold([[70,610,.2],[20,604,1],[-24,614,.2]], 10, FO, 0); fold([[76,742,.2],[92,690,1],[98,644,.2]], 11, FO)
    for (const f of [[52,614,54,540,15],[-14,620,-28,556,14],[28,618,24,536,17],[6,620,-4,542,16]]) feather(...f, false)
    skin([[-68,640,-112,644,18,15,2],[-70,626,-117,627,19,15,1],[-69,611,-113,610,18,15,-1]], [[-40,644],[-62,652],[-78,640],[-80,616],[-66,600],[-40,598]], [[-58,644,-88,666,18,14,-3]])
    drop(24, 418); return
  }
  for (const f of [[112,600,84,488,12],[126,606,114,462,14],[142,616,146,456,15],[156,630,178,482,15],[164,640,204,524,13]]) feather(...f)
  sleeveOf([upper, [[90,590],[112,562],[142,578],[178,622],[172,650],[146,664],[116,636]]], W_, { shade: WS, line: 8, dry: 0, cloth: 'cotton', shift: [-12,12] })
  fold([[78,730,.2],[98,680,1],[112,626,.2]], 11, FO); fold([[104,622,.2],[116,604,1],[134,602,.2]], 9, FO, 0)
  for (const f of [[106,626,108,556,14],[160,648,184,590,13],[124,634,132,560,16],[142,644,160,572,16]]) feather(...f, false)
}
// a tea bowl from the shop: brick glaze run down over cream
L.propR_cup = () => {
  shape([[122,720],[158,712],[194,721],[191,684],[178,652],[158,646],[138,652],[125,682]], '#f0e2c4', { shade: '#b99a78', shift: [-8,5], line: 6.8, dry: 2, inside: () => shape([[112,732],[204,732],[197,694],[182,684],[170,698],[154,682],[140,694],[120,688]], '#b8523c', { shade: '#7e3530', line: 0, dry: 0, blots: 3 }) })
  shape([[125,720],[158,729],[191,721],[158,711]], '#8a9a52', { shade: '#5f7040', shift: [-4,3], line: 5, dry: 0, blots: 0, inset: 1 }); stroke([[136,722,.2],[152,725,1],[164,725,.2]], 3.4, '#e4e8b8')
}
if (!WET) L.handR = () => {
  // cupped upward, as if something small might land in it
  skin([[150,640,150,657,17,15,0],[165,639,167,660,18,15,0],[180,639,184,655,17,14,0]], [[136,648],[160,652],[188,648],[192,634],[178,618],[152,616],[136,630]], [[146,634,128,660,18,15,-3]])
}
// ---- the head, tilted a little: she listens
const tilt = (f) => () => { g.save(); g.translate(0, 800); g.rotate(-.05); g.translate(0, -800); g.translate(0, 1031); g.scale(.9, .94); g.translate(0, -1031); f(); g.restore() }
L.head = tilt(() => {
  shape([[-24,850],[24,850],[27,780],[0,762],[-27,780]], NECK, { shade: '#2b2743', line: 6, dry: 0, shift: [-8,4] }); fold([[-22,792,.3],[0,784,1],[24,792,.3]], 6, '#241f38', 0, .5)
  // the face itself is the old one, line and all; only the planes are new, and faint
  calmly(() => plainShape([[-75,922],[-62,974],[0,998],[62,974],[76,920],[70,874],[50,832],[24,812],[-10,811],[-42,832],[-67,874]], SK, { shade: SKS, shift: [-14,12], line: 7, dry: 0 }))
  facePlanes({ l: -75, r: 76, top: 962, chin: 811, eyes: [[-32,889],[36,889]], nose: [4,866], mouth: [4,840] }, SK, SKS, .55)
  onto(() => { soft(-14, 900, 56, 62, '#ffe6cd', .55); blush(-48, 862, 25, 19, '#e8604a', .5); blush(52, 862, 22, 18, '#e8604a', .46); blush(4, 860, 10, 8, '#e8604a', .34); soft(0, 962, 76, 32, '#a8788a', .34) })
  stroke([[3,874,.2],[9,862,1],[1,857,.3]], 4.4, '#b5705c')
})
L.front = tilt(() => {
  const h = WET ? [[-88,770,1,1],[-100,860],[-94,950],[-62,1004],[0,1026],[64,1006],[96,950],[100,860],[84,764,1,1],[74,840],[70,896],[52,936],[16,966,1,1],[-14,934],[-44,914],[-68,896],[-72,850]]
    : [[-96,778,1,1],[-106,866],[-98,950],[-64,1008],[0,1031],[66,1010],[100,950],[108,866],[98,770,1,1],[78,836],[70,896],[52,936],[14,972,1,1],[-8,936],[-42,922],[-66,902],[-72,850]]
  calmly(() => { hairOf(h, HAIR, falls, { shade: blend(HAIR, HS, .6), light: tint(HAIR, .4), len: 104, wide: 13, line: 7.5, ends: 0 }); ink(h, lineWidth(5), { color: lineOf(HAIR) }) })
  onto(() => soft(-34, 984, 44, 20, '#ffffff', .4))
  // the few long lines she always had, softer now that the strands do most of it
  onto(() => { g.globalAlpha = .55; for (const [x,y,x1,y1,x2,y2] of [[4,1020,-40,990,-66,924],[12,1016,-14,984,-34,936],[-40,1004,-86,950,-92,860],[52,1004,88,950,94,850]]) stroke([[x,y,.2],[x1,y1,1],[x2,y2,.1]], 4.4, '#a59cb8') })
  dipped(822, 772)
  // wet strands stuck to the forehead
  if (WET) for (const q of [[[2,972],[-8,940],[2,906,.1]],[[-24,952],[-26,932],[-14,912,.1]],[[-60,926],[-70,890],[-66,846,.1]]]) { stroke(q, 11, '#5c5a80', { in: .1, out: .7 }); stroke(q, 6.5, HAIR, { in: .1, out: .6 }) }
  // the one red lock, from the crown
  calmly(() => hairOf([[-4,1030],[24,1032],[54,1004],[72,954],[76,902],[64,858,1,1],[56,904],[42,946],[14,982]], RED, falls, { shade: '#b23d33', light: '#ee8068', len: 96, wide: 9, line: 6, ends: 0 }))
  // a small one at the parting that will not lie down
  if (!WET) shape([[-10,1022],[-22,1040],[-52,1046,1,1],[-44,1034],[-30,1018]], HAIR, { shade: HS, shift: [-4,3], line: 5, dry: 0, blots: 0, inset: 1 })
  else { drop(-88, 754); drop(86, 748) }
})
const EYES = [[-32,889],[36,889]]
const lids = (down) => EYES.forEach(([x,y], i) => { const s = i ? 1 : -1
  // brows lifted in the middle; a touch of red at the outer corner, always
  stroke(WET ? [[x-s*13,y+37,.8],[x+s*2,y+33,1],[x+s*17,y+24,.2]] : [[x-s*14,y+33,.6],[x+s*2,y+34,1],[x+s*18,y+26,.2]], 5.5, '#8d8298')
  g.save(); g.globalAlpha = .7; stroke([[x+s*12,y+(down?0:9),.4],[x+s*20,y+(down?5:11),1],[x+s*27,y+(down?9:16),.2]], 7, '#d95a48'); g.restore() })
L.eyesOpen = tilt(() => { lids(false); EYES.forEach(([x,y], i) => { const s = i ? 1 : -1
  shape([[x-s*15,y+2],[x-s*2,y+15],[x+s*15,y+7],[x+s*12,y-7],[x-s*4,y-13]], '#f7ecd8', { line: 0, dry: 0, blots: 0, inset: 0 })
  eye(x+1, y, 10.5, 13.5, '#7a4a3c'); stroke([[x-s*17,y+4,.3],[x-s*2,y+16,1.1],[x+s*13,y+10,1],[x+s*22,y+12,.2]], 6.5, '#3a2430') }) })
L.eyesClosed = tilt(() => { lids(true); EYES.forEach(([x,y], i) => { const s = i ? 1 : -1; stroke([[x-s*17,y+3,.4],[x,y-6,1.1],[x+s*14,y,1],[x+s*22,y+7,.2]], 6.5, '#3a2430'); for (const q of [6,14]) stroke([[x+s*q,y-4+q*.2,1],[x+s*(q+5),y-10+q*.3,.2]], 3.4, '#3a2430') }) })
L.mouthShut = tilt(() => { stroke(WET ? [[-8,837,.3],[4,840,1],[17,836,.3]] : [[-12,843,.4],[-2,837,1],[8,836,1],[20,844,.3]], 5, '#8a3a3c'); stroke([[-2,827,.1],[5,825,.8],[12,828,.1]], 3.4, '#d08a78') })
L.mouthOpen = tilt(() => calmly(() => shape([[-10,843],[5,845],[20,843],[13,833],[5,829],[-3,833]], '#7a2c36', { line: 5, dry: 0, blots: 0, inset: 1, inside: () => dot(5, 830, 8, 4, '#d9776a') })))
if (WET) delete L.propR_cup
for (const n in L) { const f = L[n]; L[n] = () => { g.save(); g.scale(K, K); f(); g.restore() } }
