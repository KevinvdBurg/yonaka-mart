// The raincoat child: a small stone statue in a yellow raincoat. Dry in the rain, moss at the hem, pebbles in the pocket to count with.
RIG = { neck: [0, 330], shoulderL: [-70, 300], shoulderR: [70, 300], walk: 'step', hand: [120, 190] }
painted({ tone: .078, joints: [[-68, 294, 46], [68, 294, 46]], melt: { armL: [[-54, 312], [-86, 266]], armR: [[54, 312], [86, 266]] } })
const Y = '#ecb63e', YS = '#bd7c2c', YF = '#9c5f28', ST = '#b9b7ab', STS = '#85858a', LN = '#6b3f22', MOSS = ['#7f9a48', '#5f7f3e', '#a3b45c']
const moss = (x, y, k, n) => { for (let i = 0; i < n; i++) { const a = r(0, 6.3), d = Math.sqrt(base()) * k; dot(x + Math.cos(a) * d, y + Math.sin(a) * d * .55, r(4, 9), r(3, 7), MOSS[i % 3]) } }
const pebble = (x, y, a, b, c) => { shape([[x-a,y],[x-a*.4,y+b],[x+a*.6,y+b*.9],[x+a,y],[x+a*.4,y-b],[x-a*.6,y-b*.9]], c, { shade: tint(c,-.3), shift: [-3,3], line: 4.4, dry: 0, blots: 1, inset: 1 }) }
L.legs = () => { for (const s of [-1, 1]) {
  // boots a size too big, toes turned in
  shape([[s*13,122],[s*60,124],[s*63,64],[s*76,42],[s*78,12],[s*62,0],[s*20,0],[s*9,14],[s*13,54]], '#cf5038', { shade: '#92322f', line: 8, dry: 4, shift: [-12, 10] })
  shape([[s*11,16],[s*44,9],[s*79,16],[s*74,0],[s*44,-3],[s*14,0]], '#8f3a33', { line: 4, dry: 0, blots: 0 })
  onto(() => soft(s*36 - 12, 44, 14, 22, '#ffc09a', .55)); stroke([[s*22,96,.2],[s*38,90,1],[s*56,96,.2]], 5, '#92322f')
} }
L.body = () => {
  const b = [[-50,356],[0,366],[50,356],[92,300],[122,216],[156,112],[158,84],[120,70],[70,78],[24,66],[-24,72],[-76,64],[-124,74],[-160,88],[-154,120],[-124,216],[-92,300]]
  shape(b, Y, { shade: YS, line: 10, grain: -1.4, dry: 8, cloth: 'cotton', shift: [-30, 18] })
  fold([[-66,280,.2],[-96,190,1],[-118,104,.4]], 17, YF); fold([[70,270,.2],[98,190,1],[124,104,.4]], 17, YF, 1); fold([[-34,170,.2],[-40,130,1],[-40,88,.4]], 12, YF); fold([[40,150,.2],[46,120,1],[50,88,.4]], 11, YF, 1)
  // the front laps over, wooden toggles, sewn on by somebody careful
  stroke([[24,344,.4],[30,220,1],[27,76,.6]], 5.5, LN); stitch([[14,334],[19,220],[17,82]], '#f6d583', 13, 11, 4.4)
  for (const y of [262,211,160]) { stroke([[2,y+1,1],[44,y+3,1]], 4.5, '#8a4a2c', { in: .05, out: .05 }); shape([[2,y+10],[24,y+13],[27,y+2],[22,y-8],[2,y-7],[-3,y+1]], '#a8683c', { shade: '#74432a', shift: [-3,3], line: 5, dry: 0, blots: 0 }) }
  // six pebbles, for counting; the pocket cannot quite hold them
  pebble(-92, 200, 14, 11, '#a9a69c'); pebble(-46, 202, 13, 10, '#8f9296'); pebble(-70, 206, 15, 13, '#c4b9a4')
  shape([[-112,194],[-72,188],[-28,196],[-30,146],[-44,126],[-92,122],[-114,142]], '#f2c455', { shade: YS, shift: [-12,10], line: 6, dry: 2 }); stitch([[-107,184],[-72,178],[-33,186]], '#fbe0a0', 7, 6, 2.6); fold([[-94,150,.2],[-72,140,1],[-48,148,.2]], 9, YF, 0, .4)
  patch([[74,186],[106,182],[110,150],[78,146]], '#7f9fa3', '#d6d2b0')
  stitch([[-150,102],[-76,82],[0,86],[76,92],[150,102]], '#fbe3a0', 13, 11, 5)
  // moss, as on anything that has stood by the water long enough
  onto(() => { moss(-134, 92, 34, 26); moss(-84, 76, 26, 14); moss(128, 88, 28, 18); moss(60, 78, 20, 8) })
  for (const [x,y] of [[-130,104],[-112,94]]) { for (let i = 0; i < 5; i++) dot(x + Math.cos(i*1.257)*5, y + Math.sin(i*1.257)*5, 3.6, 3.6, '#fdf6e4'); dot(x, y, 2.6, 2.6, '#e0a33a') }
  // the red bib somebody tied on, a long time before the raincoat
  shape([[-52,360],[52,360],[50,312],[24,284],[-14,280],[-46,302]], '#cf5038', { shade: '#92322f', line: 5, dry: 2, shift: [-8,6] }); stitch([[-40,310],[-12,290],[22,293],[43,316]], '#e39a7c', 6, 6, 2.4)
}
const arm = (s) => () => {
  const f = (p) => p.map(([x, y, ...q]) => [s*x, y, ...q]), hands = (list) => list.map(([x, y, X, Z, a, b, c = 0]) => [s*x, y, s*X, Z, a, b, s*c])
  handOf(hands([[136,156,141,136,18,16],[123,152,124,129,19,17],[110,154,108,134,18,16]]), f([[102,188],[142,190],[147,164],[134,148],[110,148],[100,164]]), ST, { shade: STS, line: 5, glow: null, back: hands([[106,172,96,152,17,15]]) })
  const p = f([[52,322],[84,312],[116,262],[142,208],[138,186],[104,180],[86,214],[58,266]])
  shape(s > 0 ? p : p.reverse(), Y, { shade: YS, line: 8.5, dry: 4, shift: [-12, 10] })
  sleeveFolds([s*70,296], [s*106,240], [s*122,192], 48, YF, -s, { bare: true })
  // sleeves too long, turned back twice
  const c = f([[92,212],[142,224],[149,194],[140,178],[100,170],[88,188]]); shape(s > 0 ? c : c.reverse(), '#f4cd6a', { shade: YS, line: 7, dry: 0, shift: [-6, 6] }); stitch(f([[96,199],[120,205],[143,211]]), '#cf9a48', 6, 6, 2.2)
}
L.armL = arm(-1); L.armR = arm(1)
// the head a little to one side, as somebody looks who has counted and wants to be sure
const tilt = (f) => () => { g.save(); g.translate(0, 330); g.rotate(.045); g.translate(0, -330); f(); g.restore() }
L.head = tilt(() => {
  const h = [[-58,548],[-26,584],[14,600],[52,597,1,1],[44,574],[70,550],[122,500],[144,430],[124,364],[66,326],[0,318],[-66,326],[-124,362],[-144,430],[-122,500]]
  shape(h, Y, { shade: YS, line: 11, dry: 8, grain: -1.2, cloth: 'cotton', shift: [-26, 18] })
  fold([[-66,536,.2],[-108,470,1],[-116,400,.2]], 15, YF); fold([[72,536,.2],[112,470,1],[118,396,.2]], 15, YF, 1); fold([[34,586,.3],[16,566,1],[-14,560,.2]], 11, YF, 0)
  // the dark inside of the hood, then the face: river stone, worn smooth by years of hands
  shape([[0,536],[66,520],[108,470],[108,400],[66,352],[0,340],[-66,352],[-108,400],[-108,470],[-66,520]], '#8a5326', { shade: '#5f3420', line: 5, dry: 0, shift: [14,-10], tone: .06 })
  shape([[0,520],[58,508],[96,462],[98,406],[60,360],[0,346],[-60,360],[-98,406],[-96,462],[-58,508]], ST, { shade: STS, line: 6, dry: 0, blots: 10, shift: [-18, 14], tone: .045, calm: .3, size: 20 })
  facePlanes({ l: -98, r: 98, top: 506, chin: 346, eyes: [[-41,440],[41,440]], nose: [0,410], mouth: [0,382] }, ST, STS, .4)
  onto(() => { soft(-26, 440, 66, 66, '#e8e2d0', .6); soft(0, 520, 100, 26, '#6d5a5c', .45); blush(-62, 400, 28, 20, '#e2694e', .55); blush(62, 400, 28, 20, '#e2694e', .55); blush(0, 410, 12, 9, '#e2694e', .28)
    for (let i = 0; i < 46; i++) { g.globalAlpha = r(.2, .5); dot(r(-92, 92), r(354, 512), r(1.4, 3), r(1.2, 2.4), base() < .5 ? '#77767a' : '#f3eee0') } g.globalAlpha = 1
    moss(-84, 372, 22, 16); moss(-98, 402, 10, 6) })
  // a worn little mark on the forehead, and a chip nobody has noticed
  dot(0, 494, 6, 6, '#908d88'); dot(-1, 495, 3.4, 3.4, '#d6d2c4'); stroke([[74,378,.9],[84,388,.7],[81,398,.2]], 4, '#77757a')
  stroke([[-9,414,.3],[1,406,1],[11,414,.3]], 5.5, '#7c7474')
  stitch([[-84,520],[-40,546],[0,552],[40,548],[84,520]], '#fbe3a0', 13, 11, 5)
})
const EX = [-41, 41], brow = (y, k = 0) => { for (const [i, x] of EX.entries()) { const s = i ? 1 : -1; stroke([[x-s*13,y+4+k,.5],[x+s*2,y+6,1],[x+s*16,y-3,.3]], 7, '#6c666a') } }
L.eyesOpen = tilt(() => { brow(476); for (const x of EX) { eye(x, 440, 14, 18.5, '#6b4430'); stroke([[x-17,450,.3],[x,461,1],[x+17,450,.3]], 6, '#3d3236') } })
L.eyesClosed = tilt(() => { brow(472); for (const x of EX) stroke([[x-19,441,.4],[x,431,1.1],[x+19,442,.4]], 8, '#3d3236') })
// looking down: heavy lids, the pupils under them
L.eyesDown = tilt(() => { brow(464, 7); for (const x of EX) { shape([[x-13,436],[x,440],[x+13,436],[x+8,422],[x,418],[x-8,422]], '#2a161c', { line: 0, dry: 0, blots: 0, inset: 0 }); dot(x+1, 424, 6, 4, '#7a4e36'); dot(x-5, 427, 3, 2.6, '#fff6de'); stroke([[x-20,433,.5],[x-2,440,1.2],[x+20,434,.4]], 8, '#3d3236'); stroke([[x-14,452,.1],[x,457,.8],[x+14,452,.1]], 4, '#8b8785') } })
L.mouthShut = tilt(() => { stroke([[-15,386,.4],[-2,380,1],[15,388,.4]], 6.5, '#5a4346'); stroke([[-7,368,.1],[1,366,.7],[9,369,.1]], 4, '#8f8b89') })
L.mouthOpen = tilt(() => shape([[-13,388],[0,391],[13,388],[8,374],[0,370],[-8,374]], '#5a2a30', { line: 5, dry: 0, blots: 0, inset: 1, inside: () => dot(0, 371, 8, 5, '#c9766a') }))
