// The queue of the festival, drawn with the brush of the guests (tools/game/cast/kit). Units: 700 to the metre before `tall` in src/game/pieces/festival.ts.
// Every grown-up is drawn twice: F comes towards you and looks to the left, B goes away from you to the left. The game mirrors both, which makes four sides.
// Parts: NAME_F_body, NAME_F_head ... What shows between cloth and mask is dusk, not skin. Nobody has hands in the sleeves.
// Painted like the guests, a little broader: they are met from two metres on, in lamplight.
painted({ dabs: 1.35, tone: .12, calm: .4, glow: .18 })
const DUSK = '#5a4a52', DUSKS = '#3a2e3c', HOLE = '#2a1c22', PAPER = '#e9dcc2', PAPERS = '#b9a184', RED = '#9c463c', REDS = '#6e2c30', WOOD = '#a97f56', WOODS = '#6d4a38'
const map2 = (pts, f) => pts.map((p) => [...f(p[0], p[1]), ...p.slice(2)])
const li = (pts, w, col) => stroke(pts.map((p, i) => [p[0], p[1], p[2] ?? (i === 0 || i === pts.length - 1 ? .3 : 1)]), w, col)
const pat = (a, f) => { g.save(); g.globalAlpha = a; f(); g.restore() }

// ---- cloth
const stripes = (b, col, gap, w, a = .75, lean = 0) => pat(a, () => { for (let x = b[0] - 60; x < b[2] + 60; x += gap) stroke([[x + lean, b[3], 1], [x + 4 * Math.sin(x), (b[1] + b[3]) / 2, 1], [x - lean, b[1], 1]], w, col, { in: .02, out: .02, wob: 1 }) })
const dots = (b, col, gap, rad, a = .8) => pat(a, () => { let q = 0; for (let y = b[1]; y < b[3] + gap; y += gap * .8, q++) for (let x = b[0]; x < b[2] + gap; x += gap) dot(x + (q % 2) * gap / 2 + r(-2, 2), y + r(-2, 2), rad, rad * .92, col) })
const checks = (b, col, n, a = .7) => pat(a, () => { let q = 0; for (let y = b[1]; y < b[3]; y += n, q++) for (let x = b[0] - (q % 2) * n; x < b[2]; x += n * 2) shape([[x + 1, y + 1, 1, 1], [x + n, y, 1, 1], [x + n, y + n, 1, 1], [x, y + n, 1, 1]], col, { line: 0, blots: 0, dry: 0, inset: 0, wob: .8 }) })
const flower = (x, y, R, col, mid = '#d9b56a') => { const t = r(0, 2); for (let i = 0; i < 5; i++) { const a = t + i * 1.257; dot(x + Math.cos(a) * R * .55, y + Math.sin(a) * R * .55, R * .5, R * .4, col, a) } dot(x, y, R * .2, R * .2, mid) }
const leaf = (x, y, a, l, col) => shape([[x, y, 1, 1], [x + Math.cos(a + .5) * l * .5, y + Math.sin(a + .5) * l * .5], [x + Math.cos(a) * l, y + Math.sin(a) * l, 1, 1], [x + Math.cos(a - .5) * l * .5, y + Math.sin(a - .5) * l * .5]], col, { line: 0, blots: 0, dry: 0, inset: 0 })
const waves = (b, col, R, a = .6) => pat(a, () => { let q = 0; for (let y = b[1] - R; y < b[3]; y += R * .5, q++) for (let x = b[0] - R; x < b[2] + R; x += R * 2) for (const k of [.92, .6, .3]) { const c = x + (q % 2) * R; stroke([[c - R * k, y, .8], [c - R * k * .7, y + R * k * .7, 1], [c, y + R * k, 1], [c + R * k * .7, y + R * k * .7, 1], [c + R * k, y, .8]], 3.4, col, { in: .05, out: .05, wob: .5 }) } })

// ---- what they stand on
/** A wooden sandal on two teeth with a foot in it. back: seen from the heel. */
function geta(x, k = 1, back = false, o = {}) {
  const P = (u, v) => [x + u * k, v * k], q = (l) => l.map(([u, v, ...z]) => [...P(u, v), ...z]), w = o.wood ?? WOOD, ws = tint(w, -.4)
  for (const u of back ? [-16, 26] : [-32, 22]) shape(q([[u - 13, 26, 1, 1], [u + 13, 28, 1, 1], [u + 12, 0, 1, 1], [u - 12, 0, 1, 1]]), ws, { shade: '#33222a', line: 5, dry: 2, blots: 0 })
  if (o.foot !== null) shape(q(back ? [[-30, 38], [-26, 92], [-4, 104], [22, 96], [34, 62], [32, 38]] : [[-56, 40], [-52, 60], [-26, 72], [-8, 104], [24, 104], [34, 70], [34, 40]]), o.foot ?? DUSK, { shade: o.footS ?? DUSKS, line: 5, dry: 0, blots: 2, skin: false })
  if (!back) { stroke(q([[-38, 50, .6], [-18, 74, 1], [16, 62, .8], [26, 42, .4]]), 9 * k, o.thong ?? RED) }
  shape(q(back ? [[-40, 40], [38, 44], [42, 28], [-42, 24]] : [[-66, 40], [38, 44], [42, 28], [-68, 24]]), w, { shade: ws, line: 5, dry: 5, grain: .05, shift: [-6, 8] })
}

// ---- clothes
/** The body of a robe. s: stretch sideways. hem: how far from the road. */
function robe(col, sh, o = {}) {
  const s = o.s ?? 1, h = o.hem ?? 84, t = o.top ?? 735, X = (l) => l.map(([x, y, ...z]) => [x * s + (o.x ?? 0) + (o.bend ? o.bend(y) : 0), y, ...z])
  const p = X(o.back ? [[-48, t - 4], [-96, t - 40], [-120, t - 150], [-118, 455], [-134, 330], [-126, 190], [-112, h + 8], [-10, h - 8], [94, h], [116, h + 12], [132, 210], [138, 340], [122, 455], [126, 580], [112, t - 52], [62, t - 4], [8, t + 8]]
    : [[-34, t + 2], [-88, t - 34], [-116, t - 150], [-114, 455], [-132, 330], [-124, 190], [-110, h + 8], [-14, h - 8], [90, h], [114, h + 12], [132, 210], [140, 340], [124, 455], [130, 590], [120, t - 48], [72, t - 4], [16, t + 6]])
  shape(p, col, { shade: sh, line: 8, cloth: o.cloth ?? 'cotton', dry: 12, shift: [-34, 18], inside: (b) => { o.pat?.(b); soft((o.x ?? 0) + 20 * s, h, 190 * s, 90, tint(sh, -.25), .5) } })
  const F = (l, w, side) => fold(X(l), w, tint(sh, -.12), side, .4)
  if (o.back) { F([[60, 420, .2], [74, 300, 1], [66, h + 10, .5]], 20, -1); F([[-54, 420, .2], [-72, 280, 1], [-60, h + 16, .5]], 22, 1); F([[6, 410, .1], [10, 250, .8], [2, h + 4, .5]], 15, 1); F([[84, 690, .2], [96, 600, 1], [90, 520, .2]], 16, 1) }
  else { li(X([[-46, 430, .5], [-62, 270, 1], [-34, h - 4, .8]]), 6, tint(sh, -.3)); F([[-38, 420, .2], [-46, 270, 1], [-18, h + 4, .5]], 22, 1); F([[70, 420, .2], [86, 280, 1], [78, h + 12, .5]], 22, -1); F([[24, 410, .1], [34, 260, .8], [30, h + 8, .4]], 14, 1); F([[-96, 420, .2], [-104, 300, .8], [-92, 170, .2]], 14, -1) }
}
/** Crossed collar with the throat in it. rev: drawn the other way round, for when the game mirrors the figure: left always lies over right. */
function collar(col, inner, o = {}) {
  const s = o.s ?? 1, t = o.top ?? 735, y0 = o.to ?? 540, X = (l) => l.map(([x, y, ...z]) => [x * s + (o.x ?? 0), y + t - 735, ...z]), C = { shade: tint(col, -.34), line: 5, dry: 2, shift: [-6, 6] }
  shape(X([[-40, 742], [-30, 700], [-14, 652], [18, 690], [64, 742], [10, 760]]), DUSK, { shade: DUSKS, line: 0, dry: 0, blots: 0, skin: false })
  const near = X([[84, 748], [58, 752], [14, 672], [-34, 604], [-62, y0 + 6], [-34, y0], [2, 590], [52, 664]]), far = X([[-58, 744], [-36, 754], [-24, 690], [-4, 644], [-10, 622], [-28, 628], [-42, 654], [-54, 696]])
  const near2 = X([[-60, 744], [-36, 754], [-20, 672], [8, 604], [30, y0 + 6], [4, y0], [-30, 596], [-54, 676]]), far2 = X([[84, 748], [58, 752], [34, 706], [2, 652], [6, 630], [26, 632], [48, 664], [70, 704]])
  shape(o.rev ? far2 : far, tint(inner, -.12), { ...C, shade: tint(inner, -.4) }); shape(o.rev ? near2 : near, col, C)
  li(X(o.rev ? [[-46, 736], [-28, 672], [2, 600], [16, y0 + 10]] : [[70, 740], [30, 674], [-20, 606], [-48, y0 + 10]]), 3, tint(col, .4))
  // what goes under a sash or a folded sleeve stops there
  if (o.under) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.moveTo(-300, o.under); g.quadraticCurveTo(0, o.under - 6, 300, o.under); g.lineTo(300, 0); g.lineTo(-300, 0); g.fill(); g.restore() }
}
function obi(col, sh, o = {}) {
  const s = o.s ?? 1, y = o.y ?? 440, h = o.h ?? 92, x = o.x ?? 0
  shape([[-122 * s + x, y + h - 4], [0 + x, y + h - 14], [126 * s + x, y + h], [130 * s + x, y + 6], [4 + x, y - 10], [-124 * s + x, y + 2]], col, { shade: sh, line: 7, dry: 6, grain: .05, shift: [-20, 10], inside: (b) => o.pat?.(b) })
  if (o.cord) { li([[-124 * s + x, y + h * .5, 1], [x, y + h * .42, 1], [128 * s + x, y + h * .54, 1]], 10, tint(o.cord, -.3)); li([[-124 * s + x, y + h * .53, 1], [x, y + h * .45, 1], [128 * s + x, y + h * .57, 1]], 7, o.cord) }
}
/** The bow of an obi, as seen from behind: two ears and two ends. */
function bow(x, y, k, col, sh) {
  const q = (l) => l.map(([u, v, ...z]) => [x + u * k, y + v * k, ...z]), C = { shade: sh, line: 7, dry: 6, shift: [-14, 12] }
  shape(q([[-20, 0], [-62, -60], [-70, -150], [-24, -142], [4, -20]]), col, C); shape(q([[6, 0], [30, -70], [36, -130], [78, -136], [64, -50], [26, 6]]), col, C)
  shape(q([[-8, 6], [-60, 54], [-116, 40], [-122, -20], [-76, -44], [-10, -16]]), col, C); shape(q([[10, 6], [56, 58], [112, 48], [122, -10], [80, -40], [12, -16]]), col, C)
  fold(q([[-20, 0, .3], [-62, 14, 1], [-100, 8, .2]]), 12, sh); fold(q([[22, 0, .3], [60, 16, 1], [100, 14, .2]]), 12, sh); shape(q([[-22, 22], [22, 24], [24, -26], [-20, -28]]), tint(col, -.08), C)
}
/** Sleeves. The opening is dark, and there is nothing in it. */
const SLEEVES = {
  // F: the near arm hangs, picture right. fore: folded over the front, both openings meet
  hang: { p: [[66, 712], [122, 692], [160, 610], [178, 510], [184, 380], [150, 366], [100, 376], [94, 470], [84, 560], [62, 640]], hole: [[106, 384], [146, 374], [144, 400], [110, 412]], folds: [[[112, 640, .2], [128, 540, 1], [140, 410, .3]], [[80, 560, .2], [104, 520, .8], [150, 500, .2]]] },
  fore: { p: [[66, 712], [124, 690], [158, 606], [158, 540], [130, 430], [78, 384], [22, 392], [-10, 470], [-46, 520], [-58, 566], [-30, 594], [40, 580], [66, 640]], hole: [[-56, 566], [-34, 592], [-18, 560], [-28, 508], [-46, 524]], folds: [[[104, 640, .2], [118, 570, 1], [40, 540, .2]], [[96, 540, .2], [76, 470, 1], [52, 402, .3]], [[40, 540, .1], [22, 480, .8], [20, 410, .2]]] },
  far: { p: [[-70, 704], [-112, 672], [-140, 590], [-132, 520], [-104, 420], [-60, 400], [-34, 470], [-36, 560], [-60, 620]], hole: [[-52, 560], [-34, 566], [-32, 500], [-48, 480]], folds: [[[-104, 640, .2], [-112, 560, 1], [-90, 450, .3]]] },
  // B: the near arm, picture left; it is held forward, so it leaves the outline
  bhang: { p: [[-60, 706], [-116, 684], [-152, 600], [-170, 500], [-176, 380], [-132, 366], [-88, 380], [-84, 480], [-76, 580], [-54, 650]], hole: null, folds: [[[-104, 640, .2], [-126, 540, 1], [-132, 410, .3]], [[-80, 580, .2], [-106, 520, .8], [-150, 506, .2]]] },
  bfore: { p: [[-58, 706], [-114, 686], [-156, 610], [-200, 560], [-196, 500], [-170, 410], [-116, 388], [-92, 470], [-78, 570], [-54, 650]], hole: [[-198, 560], [-186, 566], [-184, 510], [-194, 506]], folds: [[[-104, 640, .2], [-136, 570, 1], [-180, 546, .2]], [[-110, 560, .2], [-138, 480, 1], [-140, 410, .3]]] },
}
function sleeve(kind, col, sh, o = {}) {
  const S = SLEEVES[kind], s = o.s ?? 1, X = (l) => l.map(([x, y, ...z]) => [x * s + (o.x ?? 0), (y - 700) * (o.k ?? 1) + 700 + (o.dy ?? 0), ...z])
  shape(X(S.p), col, { shade: sh, line: 7, cloth: o.cloth ?? 'cotton', dry: 10, shift: [-18, 12], inside: (b) => { o.pat?.(b); if (o.trim) for (const w of [16, 6]) li(X(S.p.slice(3, 7)), w, o.trim) } })
  if (S.hole) shape(X(S.hole), HOLE, { line: 3, dry: 0, blots: 0, inset: 0, shade: '#1c1219' })
  for (const f of S.folds) fold(X(f), 16, tint(sh, -.12), 1, .4)
}

// ---- masks: worked out on a round face, so what is turned away from you grows narrow by itself
/** at: middle; R: half width; H: half height; turn: how far it looks to the left; tip: askew. */
function maskAt(at, R, H, turn = .55, tip = 0) {
  const c = Math.cos(tip), s = Math.sin(tip)
  return (u, v) => { const x = R * 1.05 * Math.sin(Math.max(-1.45, Math.min(1.45, u * 1.12 - turn))) + R * .42 * turn, y = v * H; return [at[0] + x * c - y * s, at[1] + x * s + y * c] }
}
const EGG = [[-.98, .1], [-.9, .62], [-.5, .96], [0, 1.04], [.5, .96], [.9, .62], [.98, .1], [.84, -.44], [.46, -.88], [0, -1.02], [-.46, -.88], [-.84, -.44]]
function plate(M, pts, col, sh, inside) {
  // its thickness first: these are things of paper and wood, and one sees the edge
  const q = map2(pts, M); shape(q.map(([x, y, ...z]) => [x + 9, y - 5, ...z]), tint(sh, -.25), { line: 6, dry: 0, blots: 0, inset: 0 })
  shape(q, col, { tone: .04, calm: .8, shade: sh, line: 6, dry: 9, grain: .4, blots: 6, shift: [-20, 16], skin: false, cloth: 'none', inside: (b) => { inside?.(b); for (let i = 0; i < 9; i++) { const x = r(b[0], b[2]), y = r(b[1], b[3]); g.globalAlpha = .3; li([[x, y], [x + r(-14, 14), y + r(-16, 16)], [x + r(-24, 24), y + r(-30, 30)]], 1.8, tint(sh, -.2)); g.globalAlpha = 1 } } })
}
const hole = (M, u, v, w, h, lean = 0) => { const p = [[-1, 0], [-.4, .9], [.4, .9], [1, 0], [.4, -.8], [-.4, -.8]].map(([a, b]) => M(u + a * w, v + b * h + a * lean)); shape(p, HOLE, { line: 0, dry: 0, blots: 0, inset: 0, wob: .6 }); g.save(); g.globalAlpha = .5; li([p[4], p[5], p[0]].map((q, i) => [q[0], q[1] - 3, i === 1 ? 1 : .3]), 3, '#fff3d8'); g.restore() }
const ml = (M, l, w, col) => li(l.map(([u, v, ...z]) => [...M(u, v), ...z]), w, col)
const sm = (M, u, v, a, b, col, al) => { const [x, y] = M(u, v); soft(x, y, a, b, col, al) }
const MASKS = {
  fox(M) {
    for (const s of [-1, 1]) { shape(map2([[s * .86, .5], [s * .98, 1.5, 1, 1], [s * .3, .92]], M), PAPER, { shade: PAPERS, line: 6, dry: 3 }); shape(map2([[s * .78, .74], [s * .86, 1.24, 1, 1], [s * .48, .94]], M), RED, { line: 0, dry: 2, blots: 1 }) }
    plate(M, [[-.96, .3], [-.8, .74], [-.3, .92], [.3, .92], [.8, .74], [.96, .3], [.82, -.16], [.4, -.6], [.14, -1.02], [-.14, -1.02], [-.4, -.6], [-.82, -.16]], PAPER, PAPERS, () => { sm(M, 0, -.5, 30, 60, '#fff6e0', .6); sm(M, -.6, -.2, 40, 30, '#8d6c5c', .3); sm(M, .5, -.3, 34, 40, '#8d6c5c', .35) })
    hole(M, -.46, .14, .24, .085, -.09); hole(M, .46, .14, .24, .085, .09); ml(M, [[-.8, .36], [-.5, .36], [-.16, .1]], 5, RED); ml(M, [[.8, .36], [.5, .36], [.16, .1]], 5, RED)
    ml(M, [[0, .82, .3], [0, .6, 1], [0, .46, .2]], 9, RED); shape(map2([[-.12, -.72], [.12, -.72], [0, -.88]], M), '#4a2a2c', { line: 0, dry: 0 }); ml(M, [[-.3, -.84], [0, -.93], [.3, -.84]], 4, '#5b3a34')
    for (const s of [-1, 1]) for (const v of [-.3, -.44]) ml(M, [[s * .4, v], [s * .6, v + .03], [s * .76, v + .1]], 3.4, RED)
  },
  oni(M) {
    for (const s of [-1, 1]) shape(map2([[s * .66, .8], [s * .58, 1.42, 1, 1], [s * .26, .92]], M), '#c9ab72', { shade: '#7d6144', line: 6, dry: 5, grain: .2 })
    plate(M, EGG.map(([u, v]) => [u * 1.02, v < -.5 ? v * .95 : v * .96]), RED, REDS, () => { sm(M, 0, .1, 40, 50, '#c9694f', .5); sm(M, -.5, -.3, 40, 30, '#c9694f', .4) })
    hole(M, -.44, .16, .2, .1, .06); hole(M, .44, .16, .2, .1, -.06)
    ml(M, [[-.84, .4, .6], [-.5, .46, 1.2], [-.12, .22, .8]], 17, '#4a2226'); ml(M, [[.84, .4, .6], [.5, .46, 1.2], [.12, .22, .8]], 17, '#4a2226'); ml(M, [[-.14, .3], [0, .5], [.14, .3]], 5, REDS)
    shape(map2([[-.12, .12], [.12, .12], [.26, -.2], [0, -.28], [-.26, -.2]], M), '#b45443', { shade: REDS, line: 4, dry: 0 })
    shape(map2([[-.56, -.42], [0, -.38], [.56, -.42], [.44, -.7], [0, -.76], [-.44, -.7]], M), HOLE, { line: 5, dry: 0, blots: 0 }); for (const s of [-1, 1]) shape(map2([[s * .5, -.64], [s * .4, -.32, 1, 1], [s * .26, -.68]], M), '#d9c391', { line: 3, dry: 0 }); ml(M, [[-.24, -.46], [0, -.44], [.24, -.46]], 9, '#cdb98f')
  },
  okame(M) {
    plate(M, [[-1.08, -.16], [-.92, .46], [-.56, .9], [0, 1.0], [.56, .9], [.92, .46], [1.08, -.16], [.92, -.64], [.44, -.94], [0, -.98], [-.44, -.94], [-.92, -.64]], '#ecdfc8', '#bca289', () => {
      shape(map2([[-1.2, 1.2], [1.2, 1.2], [.96, .52], [.5, .7], [0, .78], [-.5, .7], [-.96, .52]], M), '#43343a', { line: 0, dry: 8, blots: 2 }); for (const s of [-1, 1]) sm(M, s * .62, -.26, 40, 32, '#b4564a', .5); sm(M, 0, .16, 26, 40, '#fff4dc', .5) })
    for (const s of [-1, 1]) { ml(M, [[s * .72, .04], [s * .46, .2, 1.2], [s * .2, .06]], 9, HOLE); sm(M, s * .36, .5, 15, 9, '#5b4448', .8) }
    ml(M, [[-.1, -.22], [0, -.27], [.1, -.22]], 4, '#a57a68'); shape(map2([[-.17, -.5], [-.06, -.44], [0, -.47], [.06, -.44], [.17, -.5], [0, -.62]], M), RED, { line: 0, dry: 0 }); ml(M, [[-.18, -.51], [0, -.52], [.18, -.51]], 3, REDS)
  },
  hyottoko(M) {
    plate(M, EGG.map(([u, v]) => [u * .94, v]), '#d8b48c', '#94694f', () => { for (const s of [-1, 1]) sm(M, s * .5, -.2, 34, 28, '#b4564a', .45); sm(M, 0, .3, 40, 40, '#f0d6ae', .5) })
    hole(M, -.42, .2, .15, .1); hole(M, .44, .26, .1, .06); ml(M, [[-.74, .44], [-.44, .62], [-.16, .48]], 10, '#54403a'); ml(M, [[.2, .52], [.46, .74], [.74, .6]], 10, '#54403a')
    shape(map2([[-.12, .2], [.1, .2], [.2, -.1], [0, -.18], [-.2, -.1]], M), '#cfa27c', { shade: '#94694f', line: 4, dry: 0 })
    ml(M, [[-.02, -.3], [.3, -.36], [.36, -.56]], 4, '#7b5344'); shape(map2([[-.42, -.36], [-.16, -.3], [.06, -.44], [-.04, -.66], [-.32, -.66], [-.5, -.54]], M), '#b06a52', { shade: '#7a3f38', line: 5, dry: 0 }); hole(M, -.3, -.5, .09, .07)
  },
  still(M) {
    plate(M, EGG.map(([u, v]) => [u * .88, v]), '#ece2cf', '#b7a592', () => { sm(M, 0, .1, 50, 70, '#fff8e8', .5); for (const s of [-1, 1]) sm(M, s * .4, .62, 22, 10, '#6b5a60', .5) })
    for (const s of [-1, 1]) { hole(M, s * .38, .12, .19, .05); ml(M, [[s * .16, .15], [s * .38, .24], [s * .62, .14]], 3.6, '#8d7466') }
    ml(M, [[-.02, .06], [-.09, -.2], [.06, -.24]], 3.8, '#b0957f'); ml(M, [[-.17, -.48], [0, -.45], [.17, -.48]], 6, '#8c4a42'); ml(M, [[-.12, -.53], [0, -.57], [.12, -.53]], 6, '#a5605a')
    ml(M, [[.52, .9], [.4, .56], [.5, .34], [.42, .02]], 2.6, '#7d6a5e')
  },
  crow(M) {
    plate(M, EGG.map(([u, v]) => [u, v * .94]), '#54474a', '#2d2530', () => { sm(M, -.1, .4, 60, 40, '#7d6a62', .5); for (let i = 0; i < 26; i++) { const u = r(-.9, .9), v = r(.3, .95); ml(M, [[u, v], [u * 1.05, v - .1], [u * 1.1, v - .18]], 5, '#78675f') } })
    for (const s of [-1, 1]) { ml(M, [[s * .72, .1], [s * .44, .32, 1.2], [s * .16, .08]], 7, '#b0905c'); hole(M, s * .44, .1, .17, .1) }
    const [a, b] = M(-.04, .04), [c, d] = M(-.02, -.5); shape([[a - 26, b], [a + 24, b + 2], [c + 26, d + 12], [c - 30, d - 32], [c - 78, d - 84, 1, 1], [c - 66, d - 10]], '#a9834f', { shade: '#5f4331', line: 6, dry: 8, grain: -1.2, shift: [-12, 10] }); li([[c + 14, d + 2], [c - 26, d - 12], [c - 68, d - 66]], 5, '#4a2f2a')
  },
  kitten(M) {
    for (const s of [-1, 1]) { shape(map2([[s * .9, .44], [s * .92, 1.24], [s * .34, .9]], M), '#e6d4b4', { shade: '#b08e6c', line: 6, dry: 3 }); shape(map2([[s * .78, .74], [s * .82, 1.04], [s * .52, .92]], M), '#b9685a', { line: 0, dry: 0 }) }
    plate(M, EGG.map(([u, v]) => [u * 1.04, v * .92]), '#e6d4b4', '#b08e6c', () => { for (const s of [-1, 1]) sm(M, s * .6, -.24, 28, 22, '#b4564a', .4); shape(map2([[.2, 1], [.9, .9], [.98, .3], [.6, .3], [.3, .6]], M), '#a9794e', { line: 0, dry: 5 }) })
    for (const s of [-1, 1]) { hole(M, s * .42, .1, .15, .15); for (const v of [-.2, -.34]) ml(M, [[s * .5, v], [s * .74, v + .02], [s * .96, v + .08]], 3, '#7d5644') }
    shape(map2([[-.1, -.12], [.1, -.12], [0, -.24]], M), '#8c4a42', { line: 0, dry: 0 }); ml(M, [[-.22, -.36], [-.1, -.42], [0, -.28], [.1, -.42], [.22, -.36]], 4, '#5b3a34')
  },
  rabbit(M) {
    for (const [s, l] of [[-1, 2.0], [1, 1.86]]) { shape(map2([[s * .62, .66], [s * .76, 1.5], [s * .5, l], [s * .2, 1.5], [s * .14, .8]], M), '#e8e0d2', { shade: '#aea091', line: 6, dry: 4 }); shape(map2([[s * .52, .9], [s * .6, 1.46], [s * .48, l - .2], [s * .32, 1.46], [s * .3, .9]], M), '#b9756a', { line: 0, dry: 2 }) }
    plate(M, EGG.map(([u, v]) => [u * .96, v * .94]), '#e8e0d2', '#aea091', () => { for (const s of [-1, 1]) sm(M, s * .56, -.26, 28, 20, '#b4564a', .4) })
    for (const s of [-1, 1]) { hole(M, s * .44, .12, .13, .17); ml(M, [[s * .24, .32], [s * .46, .42], [s * .66, .3]], 5, RED) }
    shape(map2([[-.09, -.18], [.09, -.18], [0, -.28]], M), RED, { line: 0, dry: 0 }); ml(M, [[0, -.28], [0, -.4], [-.14, -.46]], 4, '#5b3a34'); ml(M, [[0, -.4], [.08, -.46], [.14, -.44]], 4, '#5b3a34')
  },
}
const cord = (pts, col = RED) => { const o = { in: .02, out: .02, wob: .6 }; stroke(pts.map(([x, y]) => [x + 1, y - 4, 1]), 8, tint(col, -.45), o); stroke(pts.map((p) => [...p, 1]), 7, col, o) }
/** The back of a head of hair with a cord round it and the edge of the mask beyond it, on the left. */
function hairBack(at, R, H, col, sh, rim, o = {}) {
  if (rim) shape([[at[0] - R * .5, at[1] + H * .82], [at[0] - R * .98, at[1] + H * .56], [at[0] - R * 1.2, at[1] - H * .06], [at[0] - R * .98, at[1] - H * .62], [at[0] - R * .56, at[1] - H * .9]], rim, { shade: tint(rim, -.35), line: 6, dry: 3 })
  shape([[at[0] - R * .92, at[1] + H * .2], [at[0] - R * .66, at[1] + H * .8], [at[0], at[1] + H * 1.04], [at[0] + R * .7, at[1] + H * .8], [at[0] + R, at[1] + H * .1], [at[0] + R * .84, at[1] - H * .54], [at[0] + R * .4, at[1] - H * .9], [at[0] - R * .3, at[1] - H * .9], [at[0] - R * .8, at[1] - H * .5]], col, { shade: sh, line: 7, dry: 26, grain: -1.3, blots: 4, shift: [-20, 18] })
  if (o.strands !== 0) for (let i = 0; i < 9; i++) { const u = -.7 + i * .17; li([[at[0] + u * R * .7, at[1] + H * .84], [at[0] + u * R * 1.1, at[1] + H * .1], [at[0] + u * R * .6, at[1] - H * .7]], 4, i % 2 ? tint(col, .2) : tint(sh, -.2)) }
}
/** Hair behind and over a mask that looks to the left. */
const hairFront = (at, R, H, col, sh) => shape([[at[0] - R * .7, at[1] + H * .7], [at[0] - R * .1, at[1] + H * 1.12], [at[0] + R * .66, at[1] + H * 1.0], [at[0] + R * 1.1, at[1] + H * .4], [at[0] + R * 1.08, at[1] - H * .34], [at[0] + R * .74, at[1] - H * .84], [at[0] + R * .1, at[1] - H * .8]], col, { shade: sh, line: 7, dry: 26, grain: -1.2, blots: 4, shift: [-20, 18] })
const neck = (x = 0, y = 740) => shape([[x - 36, y + 50], [x + 40, y + 50], [x + 40, y + 8], [x + 6, y - 14], [x - 34, y + 8]], DUSK, { shade: DUSKS, line: 0, dry: 0, blots: 0, skin: false })
const HAIR = '#4b3b3e', HAIRS = '#2c2229', GREY = '#a59a92', GREYS = '#6d6064'

// ================================================================ the queue
// 1. She is next. Dark blue with morning glories, a mustard obi, a round paper fan; under the hem hangs the tip of a tail.
const glories = (b) => { for (let y = b[1] + 20, q = 0; y < b[3]; y += 74, q++) for (let x = b[0] + 10 + (q % 2) * 50; x < b[2] + 30; x += 104) { const a = r(-14, 14), c = r(-12, 12); leaf(x + a + 24, y + c - 20, -.7, 34, '#7f9a86'); leaf(x + a - 20, y + c - 14, -2.4, 28, '#6d8a7c'); flower(x + a, y + c, 26, (q + Math.round(x)) % 3 ? '#cfd3cf' : '#c98f8a', '#efe0b4') } }
const IND = '#46597a', INDS = '#2a3553', MUS = '#c19a55', MUSS = '#83613a'
/** The far sleeve held up, something in the dark of it. */
const raised = (col, sh, pt, k = 1, y0 = 0) => { const Y = (l) => l.map(([x, y, ...z]) => [x * k, (y - 700) * k + 700 + y0, ...z]); shape(Y([[-60, 700], [-108, 672], [-146, 600], [-176, 566], [-158, 530], [-96, 440], [-52, 420], [-44, 520], [-62, 600]]), col, { shade: sh, line: 7, cloth: 'cotton', dry: 10, shift: [-16, 10], inside: pt }); shape(Y([[-178, 566], [-156, 580], [-140, 548], [-158, 528]]), HOLE, { line: 3, dry: 0, blots: 0 }); fold(Y([[-100, 640, .2], [-120, 560, 1], [-90, 470, .3]]), 15, sh) }
const tailTip = (x) => { shape([[x - 6, 170], [x + 40, 150], [x + 74, 96], [x + 70, 46], [x + 44, 22], [x + 8, 40], [x - 22, 96]], '#a8713f', { shade: '#6b4231', line: 6, dry: 16, grain: -1 }); shape([[x + 72, 78], [x + 72, 46], [x + 44, 20], [x + 14, 36], [x + 30, 50], [x + 42, 44], [x + 52, 66]], '#e2d0ac', { shade: '#a88c6d', line: 0, dry: 8, grain: -1 }) }
L.fox_F_body = () => { geta(-50, .92); geta(58, .96); tailTip(96); robe(IND, INDS, { pat: glories, s: .94 }); obi(MUS, MUSS, { s: .94, y: 452, h: 96, cord: '#8f4a40', pat: (b) => checks(b, '#d9b878', 22, .5) }); sleeve('hang', IND, INDS, { s: .94, pat: glories }) }
L.fox_F_collar = () => collar('#e4d8c0', '#b06a5a', { s: .94, under: 545 }); L.fox_F_collarM = () => collar('#e4d8c0', '#b06a5a', { s: .94, under: 545, rev: true })
const fan = (x, y, a, k = 1) => { const P = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * k, y + (u * Math.sin(a) + v * Math.cos(a)) * k]; shape([[-5, -80, 1, 1], [5, -80, 1, 1], [6, 40, 1, 1], [-6, 40, 1, 1]].map(([u, v]) => P(u, v)), WOOD, { shade: WOODS, line: 4, dry: 2 }); shape([[-22, 16], [-70, 52], [-84, 110], [-56, 166], [0, 184], [56, 166], [84, 110], [70, 52], [22, 16]].map(([u, v]) => P(u, v)), '#e4d6b8', { shade: '#ab9374', line: 6, dry: 6, inside: () => { for (let i = -4; i <= 4; i++) { g.globalAlpha = .4; li([P(0, 16), P(i * 9, 80), P(i * 17, 176)], 2.4, '#8f7458'); g.globalAlpha = 1 } for (const [u, v, d] of [[-14, 126, .5], [22, 78, 3.5]]) { const Z = (m, n) => P(u + (m * Math.cos(d) - n * Math.sin(d)), v + (m * Math.sin(d) + n * Math.cos(d))); shape([Z(26, 0), Z(8, 13), Z(-14, 5), Z(-38, 18), Z(-30, 0), Z(-38, -16), Z(-14, -5), Z(8, -12)], '#b8614c', { line: 0, dry: 3, blots: 1, inset: 0 }) } } }) }
L.fox_F_arm = () => { fan(-150, 610, .42, .95); raised(IND, INDS, glories) }
L.fox_F_head = () => { const at = [6, 866]; neck(8); hairFront(at, 104, 116, HAIR, HAIRS); shape([[52, 968], [32, 1010], [66, 1040], [112, 1022], [118, 980], [90, 956]], HAIR, { shade: HAIRS, line: 7, dry: 14, grain: .4 }); li([[30, 1030, 1], [92, 994, 1], [138, 962, 1]], 8, MUS); dot(28, 1032, 11, 11, RED); MASKS.fox(maskAt([-14, 856], 100, 108, .6, .05)); cord([[74, 896], [98, 890], [118, 880]]) }
L.fox_B_body = () => { geta(-46, .92, true); geta(56, .94, true); tailTip(44); robe(IND, INDS, { back: true, pat: glories, s: .94, hem: 92 }); obi(MUS, MUSS, { s: .92, y: 452, h: 96, pat: (b) => checks(b, '#d9b878', 22, .5) }); bow(34, 508, .86, MUS, MUSS); nape('#e4d8c0') }
L.fox_B_arm = () => { fan(-206, 640, .3, .9); sleeve('bfore', IND, INDS, { s: .94, pat: glories }) }
L.fox_B_head = () => { const at = [4, 862]; neck(8); hairBack(at, 104, 112, HAIR, HAIRS, PAPER); shape([[-86, 940], [-108, 1012, 1, 1], [-50, 964]], PAPER, { shade: PAPERS, line: 6, dry: 3 }); shape([[-10, 962], [-30, 1008], [10, 1042], [60, 1030], [76, 984], [44, 956]], HAIR, { shade: HAIRS, line: 7, dry: 14, grain: .4 }); li([[-46, 1018, 1], [20, 994, 1], [88, 968, 1]], 8, MUS); dot(-48, 1020, 11, 11, RED); cord([[-98, 886], [0, 868], [104, 884]]); knot(30, 868) }
function knot(x, y) { li([[x, y], [x + 18, y - 34], [x + 8, y - 66]], 7, RED); li([[x, y], [x - 12, y - 30], [x - 6, y - 56]], 7, RED); shape([[x, y], [x - 34, y + 20], [x - 38, y - 6]], RED, { shade: REDS, line: 4, dry: 0 }); shape([[x, y], [x + 34, y + 18], [x + 36, y - 8]], RED, { shade: REDS, line: 4, dry: 0 }); dot(x, y, 8, 8, REDS) }
const nape = (col, s = 1) => shape([[-54 * s, 738], [0, 756], [62 * s, 738], [54 * s, 706], [6, 716], [-46 * s, 708]], col, { shade: tint(col, -.34), line: 5, dry: 2 })

// 2. The broad one, in the coat of the street's own festival. It is only the coat that is broad.
const HAP = '#3f5560', HAPS = '#26343f'
const crest = (x, y, R) => { shape(Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * .524) * R, y + Math.sin(i * .524) * R]), '#ddcfae', { line: 0, dry: 8, blots: 2 }); shape(Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * .524) * R * .82, y + Math.sin(i * .524) * R * .82]), HAP, { line: 0, dry: 4, blots: 1 }); for (let i = 0; i < 5; i++) { const t = 1.571 + i * 1.257; shape(Array.from({ length: 9 }, (_, q) => [x + Math.cos(t) * R * .42 + Math.cos(q * .698) * R * .235, y + Math.sin(t) * R * .42 + Math.sin(q * .698) * R * .235]), '#ddcfae', { line: 0, dry: 0, blots: 0, inset: 0 }) } shape(Array.from({ length: 9 }, (_, q) => [x + Math.cos(q * .698) * R * .14, y + Math.sin(q * .698) * R * .14]), '#ddcfae', { line: 0, dry: 0, blots: 0, inset: 0 }) }
const hemTeeth = (b, y = 330) => { shape([[b[0] - 20, y + 44, 1, 1], [b[2] + 20, y + 44, 1, 1], [b[2] + 20, y - 90, 1, 1], [b[0] - 20, y - 90, 1, 1]], RED, { line: 0, dry: 10, blots: 3 }); for (let x = b[0] - 20; x < b[2] + 30; x += 46) shape([[x, y + 46, 1, 1], [x + 23, y + 8, 1, 1], [x + 46, y + 46, 1, 1]], '#ddcfae', { line: 0, dry: 0, blots: 0 }) }
const breeches = (back) => { const c = '#57505a', s = '#352f3c'; for (const q of [[[-104, 340], [-8, 340], [-18, 200], [-28, 84], [-92, 84], [-108, 200]], [[6, 340], [110, 340], [112, 200], [96, 84], [32, 84], [14, 200]]]) shape(q, c, { shade: s, line: 7, dry: 10, cloth: 'cotton' }); fold([[-60, 300, .2], [-64, 200, 1], [-58, 100, .3]], 16, s); fold([[62, 300, .2], [68, 200, 1], [62, 100, .3]], 16, s) }
L.oni_F_body = () => { geta(-60, 1.06, false, { foot: '#d9ccb2', footS: '#97856f', thong: '#3a3038' }); geta(66, 1.1, false, { foot: '#d9ccb2', footS: '#97856f', thong: '#3a3038' }); breeches()
  shape([[-40, 742], [-120, 706], [-152, 600], [-150, 440], [-146, 290], [-10, 272], [142, 286], [158, 440], [160, 600], [140, 700], [70, 740]], HAP, { shade: HAPS, line: 8, dry: 12, cloth: 'cotton', shift: [-36, 16], inside: (b) => hemTeeth(b) })
  shape([[-62, 736], [16, 752], [30, 600], [-8, 278], [-70, 280], [-52, 560]], '#d9ccb2', { shade: '#a5937c', line: 0, dry: 6 }); shape([[-64, 738], [-36, 750], [-34, 600], [-44, 420], [-60, 276], [-92, 280], [-74, 440], [-66, 600]], HAPS, { shade: '#1a242e', line: 5, dry: 4 }); shape([[62, 744], [34, 752], [14, 620], [6, 440], [4, 272], [40, 274], [44, 440], [54, 620]], HAPS, { shade: '#1a242e', line: 5, dry: 4 }); for (const y of [640, 560, 480]) { dot(-52, y, 11, 13, '#ddcfae'); dot(32, y - 4, 13, 14, '#ddcfae') }
  fold([[100, 520, .2], [116, 420, 1], [108, 300, .3]], 20, HAPS); shape([[-150, 452], [0, 432], [160, 452], [160, 416], [0, 396], [-150, 414]], '#d3c4a4', { shade: '#94805f', line: 6, dry: 6, grain: 0 }); shape([[-28, 440], [14, 436], [16, 396], [-24, 398]], '#d3c4a4', { shade: '#94805f', line: 5, dry: 2 }); li([[-10, 400], [-24, 350], [-14, 310]], 16, '#c4b391'); li([[4, 400], [18, 350], [10, 320]], 16, '#b7a682')
  shape([[90, 716], [146, 694], [196, 600], [204, 480], [190, 452], [112, 456], [106, 560], [88, 640]], HAP, { shade: HAPS, line: 7, dry: 10, cloth: 'cotton', shift: [-20, 12], inside: () => { li([[204, 494, 1], [150, 488, 1], [106, 500, 1]], 18, '#ddcfae') } }); shape([[122, 462], [184, 458], [178, 474], [128, 478]], HOLE, { line: 3, dry: 0 }); fold([[136, 660, .2], [156, 580, 1], [150, 500, .3]], 16, HAPS)
  shape([[-84, 712], [-134, 690], [-178, 600], [-184, 486], [-170, 456], [-112, 462], [-118, 560], [-96, 640]], HAP, { shade: HAPS, line: 7, dry: 10, cloth: 'cotton', shift: [-16, 12], inside: () => li([[-190, 500, 1], [-150, 492, 1], [-104, 504, 1]], 18, '#ddcfae') }); shape([[-168, 464], [-118, 468], [-124, 482], [-164, 480]], HOLE, { line: 3, dry: 0 }) }
L.oni_F_head = () => { const at = [6, 862]; neck(6); hairFront(at, 108, 116, HAIR, HAIRS); MASKS.oni(maskAt([-12, 852], 108, 112, .5, -.07)); shape([[-72, 936], [0, 968], [84, 952], [124, 900], [116, 868], [74, 908], [0, 926], [-74, 906]], '#d9ccb2', { shade: '#97856f', line: 6, dry: 5, grain: .1, inside: () => { for (const x of [-40, 10, 62]) dot(x, 936, 9, 9, '#4a5f74') } }); shape([[112, 894], [150, 930], [166, 900], [122, 872]], '#d9ccb2', { shade: '#97856f', line: 5, dry: 2 }) }
L.oni_B_body = () => { geta(-52, 1.06, true, { foot: '#d9ccb2', footS: '#97856f' }); geta(66, 1.08, true, { foot: '#d9ccb2', footS: '#97856f' }); breeches(true)
  shape([[-54, 742], [-130, 704], [-158, 600], [-154, 440], [-146, 288], [10, 272], [142, 290], [156, 440], [154, 600], [132, 706], [66, 744]], HAP, { shade: HAPS, line: 8, dry: 12, cloth: 'cotton', shift: [-36, 16], inside: (b) => { hemTeeth(b); crest(34, 588, 74) } })
  fold([[-60, 420, .2], [-70, 370, 1], [-64, 290, .3]], 18, HAPS); fold([[84, 420, .2], [96, 370, 1], [90, 290, .3]], 18, HAPS); shape([[-156, 452], [0, 436], [156, 452], [156, 416], [0, 400], [-154, 414]], '#d3c4a4', { shade: '#94805f', line: 6, dry: 6, grain: 0 })
  shape([[100, 712], [140, 688], [174, 600], [182, 486], [166, 458], [118, 462], [116, 560], [98, 640]], HAP, { shade: HAPS, line: 7, dry: 10, cloth: 'cotton', shift: [-16, 12], inside: () => li([[190, 500, 1], [150, 492, 1], [104, 504, 1]], 18, '#ddcfae') }); shape([[-72, 716], [-140, 696], [-198, 606], [-212, 486], [-196, 452], [-118, 458], [-110, 560], [-84, 640]], HAP, { shade: HAPS, line: 7, dry: 10, cloth: 'cotton', shift: [-20, 12], inside: () => li([[-216, 500, 1], [-160, 490, 1], [-104, 502, 1]], 18, '#ddcfae') }); fold([[-134, 660, .2], [-160, 580, 1], [-156, 500, .3]], 16, HAPS); nape(HAPS, 1.04) }
L.oni_B_head = () => { const at = [6, 858]; neck(6); shape([[-70, 948], [-92, 1010, 1, 1], [-32, 962]], '#c9ab72', { shade: '#7d6144', line: 6, dry: 4 }); hairBack(at, 108, 112, HAIR, HAIRS, RED); shape([[-104, 906], [0, 930], [112, 908], [116, 870], [0, 888], [-108, 870]], '#d9ccb2', { shade: '#97856f', line: 6, dry: 5, grain: .1, inside: () => { for (const x of [-70, -20, 74]) dot(x, 900, 9, 9, '#4a5f74') } }); for (const q of [[[34, 906], [2, 950], [-20, 924]], [[40, 906], [84, 948], [96, 918]]]) shape(q, '#d9ccb2', { shade: '#97856f', line: 5, dry: 2 }); shape([[22, 916], [54, 918], [54, 872], [22, 872]], '#cbbd9f', { shade: '#97856f', line: 5, dry: 0 }) }

// 3. The old lady, bent over her stick and her bundle.
const BR = '#8a6a58', BRS = '#573c3a', brPat = (b) => stripes(b, '#b59a7c', 26, 3.4, .6)
const bent = (y) => -Math.max(0, y - 400) * .16
L.okame_F_body = () => { geta(-46, .92, false, { foot: '#d9ccb2', footS: '#97856f' }); geta(56, .96, false, { foot: '#d9ccb2', footS: '#97856f' }); robe(BR, BRS, { pat: brPat, top: 672, bend: bent }); shape([[-150, 440], [-60, 424], [30, 430], [44, 160], [-20, 140], [-124, 152]], '#cdbf9f', { shade: '#968468', line: 6, dry: 8, cloth: 'linen', inside: () => { soft(-60, 160, 100, 60, '#8a7458', .4) } }); fold([[-60, 410, .2], [-70, 300, 1], [-60, 170, .3]], 16, '#968468'); fold([[0, 410, .2], [4, 300, 1], [0, 170, .3]], 14, '#968468'); obi('#6f7a5c', '#444d3c', { x: -14, y: 424, h: 60 }); sleeve('fore', BR, BRS, { x: -40, dy: -60, k: .8, pat: brPat })
  bundle(-84, 480, 1); stick(-150) }
function bundle(x, y, k) { const c = '#a8593f', s = '#6c3330'; shape([[x - 66, y + 10], [x - 74, y - 50], [x - 40, y - 92], [x + 30, y - 94], [x + 66, y - 52], [x + 58, y + 8], [x, y + 28]], c, { shade: s, line: 6, dry: 8, inside: (b) => dots(b, '#ddcfae', 30, 4.5, .7) }); fold([[x, y + 10, .4], [x - 26, y - 30, 1], [x - 40, y - 80, .2]], 10, s); fold([[x + 6, y + 10, .4], [x + 26, y - 30, 1], [x + 30, y - 80, .2]], 10, s); shape([[x - 4, y + 12], [x - 54, y + 60], [x - 30, y + 14]], c, { shade: s, line: 5, dry: 0 }); shape([[x + 4, y + 12], [x + 48, y + 64], [x + 32, y + 12]], c, { shade: s, line: 5, dry: 0 }); shape([[x - 16, y + 26], [x + 18, y + 26], [x + 16, y - 2], [x - 14, y - 2]], c, { shade: s, line: 5, dry: 0 }) }
const stick = (x) => { shape([[x - 7, 0, 1, 1], [x + 7, 0, 1, 1], [x + 18, 500], [x + 4, 502]], WOOD, { shade: WOODS, line: 5, dry: 6, grain: 1.55 }); li([[x + 10, 498, 1], [x - 8, 524, 1.2], [x - 34, 516, .8]], 16, WOODS); li([[x + 10, 500, 1], [x - 8, 526, 1.2], [x - 34, 518, .8]], 11, WOOD) }
const shawl = (x) => shape([[-60 + x, 694], [-116 + x, 640], [-128 + x, 560], [-40 + x, 596], [50 + x, 566], [116 + x, 560], [108 + x, 640], [60 + x, 694]], '#8f8296', { shade: '#5c5068', line: 7, dry: 10, cloth: 'wool', shift: [-22, 14] })
L.okame_F_head = () => { const at = [-48, 786]; shawl(-40); hairFront(at, 100, 108, GREY, GREYS); shape([[20, 872], [6, 910], [42, 934], [84, 910], [84, 872], [56, 854]], GREY, { shade: GREYS, line: 6, dry: 12, grain: .4 }); li([[4, 918, 1], [52, 892, 1], [98, 872, 1]], 7, RED); MASKS.okame(maskAt([-66, 774], 96, 100, .55, .1)); cord([[14, 812], [40, 806], [60, 796]]) }
L.okame_B_body = () => { stick(-160); geta(-46, .92, true, { foot: '#d9ccb2', footS: '#97856f' }); geta(56, .94, true, { foot: '#d9ccb2', footS: '#97856f' }); robe(BR, BRS, { back: true, pat: brPat, top: 672, bend: bent }); obi('#6f7a5c', '#444d3c', { x: -12, y: 424, h: 60 }); for (const [a, b] of [[-26, 10], [54, 40]]) li([[12, 452, 1], [a, 380, 1], [b, 300, .7]], 16, '#cdbf9f'); shape([[-6, 474], [30, 474], [32, 440], [-6, 440]], '#cdbf9f', { shade: '#968468', line: 5, dry: 0 }); shape([[8, 460], [-40, 492], [-46, 446]], '#cdbf9f', { shade: '#968468', line: 5, dry: 0 }); shape([[16, 460], [70, 494], [72, 446]], '#cdbf9f', { shade: '#968468', line: 5, dry: 0 }); sleeve('bfore', BR, BRS, { x: -14, dy: -60, k: .8, pat: brPat }); bundle(-176, 400, .8) }
L.okame_B_head = () => { const at = [-46, 784]; shawl(-40); hairBack(at, 98, 104, GREY, GREYS, '#ecdfc8'); shape([[-52, 868], [-76, 900], [-40, 932], [8, 922], [18, 884], [-14, 860]], GREY, { shade: GREYS, line: 6, dry: 12, grain: .4 }); li([[-94, 912, 1], [-30, 894, 1], [34, 874, 1]], 7, RED); cord([[-142, 806], [-46, 788], [48, 804]]); knot(-14, 790) }

// 4. The long thin one. There is rather more neck than there should be.
const GRN = '#77806a', GRNS = '#495243', gPat = (b) => stripes(b, '#4f5a4b', 34, 7, .55)
const long = (back) => shape([[-30, 744], [-30, 800], [-26, 850], [38, 850], [40, 800], [40, 744], [6, 724]], DUSK, { shade: DUSKS, line: 6, dry: 2, blots: 2, skin: false, shift: [-16, 0] })
L.tall_F_body = () => { geta(-42, .88); geta(48, .92); robe(GRN, GRNS, { pat: gPat, s: .8, cloth: 'linen' }); obi('#5d4a4c', '#37292f', { s: .8, y: 420, h: 48 }); sleeve('far', GRN, GRNS, { s: .84, pat: gPat }); sleeve('fore', GRN, GRNS, { s: .86, pat: gPat }) }
L.tall_F_collar = () => collar('#4f4148', '#d9ccb2', { s: .8, under: 588 }); L.tall_F_collarM = () => collar('#4f4148', '#d9ccb2', { s: .8, under: 588, rev: true })
const scarf = (b) => dots(b, '#50688a', 34, 8, .9)
L.tall_F_head = () => { long(); const at = [4, 930]; shape([[-70, 1010], [0, 1052], [72, 1036], [116, 970], [112, 890], [70, 836], [10, 846]], '#d9ccb2', { shade: '#97856f', line: 7, dry: 8, inside: scarf }); MASKS.hyottoko(maskAt([-14, 922], 98, 110, .6, .08)); shape([[-88, 984], [-40, 1044], [36, 1052], [84, 1020], [60, 992], [0, 1008], [-56, 978]], '#d9ccb2', { shade: '#97856f', line: 6, dry: 6, inside: scarf }); shape([[62, 850], [84, 800], [60, 786], [36, 828]], '#d9ccb2', { shade: '#97856f', line: 5, dry: 2 }); shape([[52, 850], [34, 806], [12, 812], [28, 844]], '#d9ccb2', { shade: '#97856f', line: 5, dry: 2 }) }
L.tall_B_body = () => { geta(-40, .88, true); geta(48, .9, true); robe(GRN, GRNS, { back: true, pat: gPat, s: .8, cloth: 'linen' }); obi('#5d4a4c', '#37292f', { s: .8, y: 420, h: 48 }); shape([[4, 470], [46, 476], [58, 436], [40, 404], [10, 410]], '#5d4a4c', { shade: '#37292f', line: 5, dry: 2 }); sleeve('bfore', GRN, GRNS, { s: .86, pat: gPat }); nape('#4f4148', .8) }
L.tall_B_head = () => { long(true); shape([[-70, 1000], [-104, 940], [-96, 870], [-58, 826]], '#d8b48c', { shade: '#94694f', line: 6, dry: 3 }); shape([[-88, 940], [-66, 1010], [4, 1040], [74, 1012], [106, 940], [90, 872], [50, 834], [-30, 832], [-74, 870]], '#d9ccb2', { shade: '#97856f', line: 7, dry: 8, shift: [-22, 18], inside: scarf }); fold([[-50, 1000, .2], [10, 930, 1], [30, 860, .4]], 14, '#97856f'); fold([[80, 980, .2], [60, 920, 1], [34, 862, .4]], 14, '#97856f'); shape([[14, 866], [-10, 806], [20, 796], [34, 850]], '#d9ccb2', { shade: '#97856f', line: 5, dry: 2 }); shape([[28, 866], [56, 800], [80, 816], [46, 858]], '#d9ccb2', { shade: '#97856f', line: 5, dry: 2 }); dot(28, 864, 15, 13, '#b9ab90') }

// 5 and 6. Two children, who have seen you.
const OCH = '#a9704f', OCHS = '#6a4038', cPat = (b) => { for (let y = b[1] + 14, q = 0; y < b[3]; y += 62, q++) for (let x = b[0] + (q % 2) * 40; x < b[2] + 20; x += 82) flower(x + r(-8, 8), y + r(-8, 8), 21, q % 2 ? '#ead9b6' : '#d9a07c', '#8c4a42') }
L.kitten_F_body = () => { for (const x of [-48, 60]) shape([[x - 28, 200], [x + 28, 200], [x + 26, 80], [x - 24, 80]], DUSK, { shade: DUSKS, line: 6, dry: 2, blots: 2, skin: false }); geta(-52, 1.05); geta(58, 1.08); robe(OCH, OCHS, { pat: cPat, s: 1.12, top: 640, hem: 150 }); shape([[-134, 470], [0, 452], [140, 470], [144, 410], [0, 388], [-134, 406]], '#5f7d7c', { shade: '#38504f', line: 6, dry: 6, grain: 0 }); fold([[-120, 440, .4], [0, 420, 1], [130, 442, .4]], 14, '#38504f', 0); shape([[96, 440], [150, 494], [196, 470], [178, 424], [128, 416]], '#5f7d7c', { shade: '#38504f', line: 6, dry: 3 }); shape([[104, 428], [150, 330], [196, 320], [170, 400], [130, 436]], '#5f7d7c', { shade: '#38504f', line: 6, dry: 3 }); sleeve('far', OCH, OCHS, { s: 1.14, dy: -92, k: .72, pat: cPat }); sleeve('hang', OCH, OCHS, { s: 1.12, dy: -92, k: .7, pat: cPat }) }
L.kitten_F_collar = () => collar('#e4d8c0', '#5f7d7c', { s: 1.0, top: 640, under: 474 }); L.kitten_F_collarM = () => collar('#e4d8c0', '#5f7d7c', { s: 1.0, top: 640, under: 474, rev: true })
L.kitten_F_head = () => { const at = [6, 776]; neck(4, 650); hairFront(at, 124, 128, '#5a4440', '#35272c'); for (const [x, y] of [[96, 884], [-52, 914]]) shape([[x, y], [x - 26, y + 34], [x + 8, y + 58], [x + 42, y + 36], [x + 34, y - 4]], '#5a4440', { shade: '#35272c', line: 6, dry: 10 }); MASKS.kitten(maskAt([-14, 764], 120, 122, .34, -.12)); cord([[96, 804], [118, 800], [136, 790]], '#5f7d7c') }
// the boy: a blue short jacket and trousers, and a paper windmill that never stands quite still
const JIN = '#5b7488', JINS = '#374a5f', jPat = (b) => waves(b, '#9fb2ba', 26, .55)
L.rabbit_F_body = () => { for (const x of [-52, 60]) shape([[x - 30, 250], [x + 30, 250], [x + 26, 80], [x - 24, 80]], DUSK, { shade: DUSKS, line: 6, dry: 2, blots: 2, skin: false }); geta(-52, 1.05); geta(60, 1.08); for (const q of [[[-120, 360], [0, 356], [-6, 216], [-104, 208], [-124, 222]], [[0, 356], [132, 362], [138, 222], [112, 206], [14, 214]]]) shape(q, JIN, { shade: JINS, line: 7, dry: 8, cloth: 'cotton', inside: jPat })
  shape([[-34, 644], [-96, 612], [-126, 500], [-134, 320], [0, 304], [142, 322], [136, 500], [118, 612], [64, 642]], JIN, { shade: JINS, line: 8, dry: 10, cloth: 'cotton', shift: [-30, 14], inside: jPat }); li([[-52, 520, .6], [-70, 420, 1], [-66, 312, .8]], 6, tint(JINS, -.3)); li([[-60, 420], [-96, 392], [-88, 362]], 7, '#ddcfae'); li([[-60, 420], [-34, 386], [-44, 356]], 7, '#ddcfae')
  sleeve('hang', JIN, JINS, { s: 1.12, dy: -92, k: .66, pat: jPat }) }
L.rabbit_F_collar = () => { collar('#ddcfae', '#ddcfae', { s: 1.0, top: 640, to: 556 }); tie(-50, 462) }; L.rabbit_F_collarM = () => { collar('#ddcfae', '#ddcfae', { s: 1.0, top: 640, to: 556, rev: true }); tie(18, 462) }
/** The little bow that keeps a short jacket shut. */
const tie = (x, y) => { const C = { shade: JINS, line: 5, dry: 2, blots: 1 }; for (const s of [-1, 1]) { shape([[x, y], [x + s * 12, y - 44], [x + s * 26, y - 40], [x + s * 12, y + 2]], '#6f8799', C); shape([[x, y], [x + s * 34, y + 20], [x + s * 38, y - 10]], '#6f8799', C) } shape([[x - 10, y + 10], [x + 10, y + 10], [x + 10, y - 10], [x - 10, y - 10]], '#66808f', C) }
L.rabbit_F_arm = () => { shape([[-196, 606, 1, 1], [-186, 606, 1, 1], [-154, 470, 1, 1], [-164, 468, 1, 1]], WOOD, { shade: WOODS, line: 4, dry: 2 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .3, P = (u, v) => [-192 + u * Math.cos(a) - v * Math.sin(a), 612 + u * Math.sin(a) + v * Math.cos(a)]; shape([[...P(0, 0), 1, 1], [...P(58, 8), 1, 1], [...P(50, 48), 1, 1], P(20, 34)], i % 2 ? '#c9705a' : '#e4d6b8', { shade: i % 2 ? '#8a4038' : '#a99274', line: 5, dry: 2 }) } dot(-192, 612, 8, 8, MUS); raised(JIN, JINS, jPat, .96, -92) }
L.rabbit_F_head = () => { const at = [6, 772]; neck(4, 650); hairFront(at, 118, 122, '#4b3b3e', '#2c2229'); MASKS.rabbit(maskAt([-14, 762], 112, 118, .3, .1)); cord([[92, 800], [112, 796], [128, 786]]) }

// 7. The still one, under an oiled-paper umbrella although it is dry. Plum and grey.
const PLU = '#85707f', PLUS = '#524355', pPat = (b) => { pat(.7, () => { for (let y = b[1] + 20, q = 0; y < 330; y += 58, q++) for (let x = b[0] + (q % 2) * 44; x < b[2]; x += 90) { li([[x - 20, y - 30], [x, y], [x + 26, y + 22]], 4, '#5c4a58'); flower(x + 14, y + 14, 15, '#d8c6bd', '#b06a5a') } }) }
const UM = '#a4574a', UMS = '#66303a'
function umbrella(x, y, k, tip = 0) { const n = 9, w = 236 * k, P = (u, v) => [x + (u * Math.cos(tip) - v * Math.sin(tip)), y + (u * Math.sin(tip) + v * Math.cos(tip))], rim = Array.from({ length: n * 2 + 1 }, (_, i) => { const u = -1 + i / n; return P(u * w, -96 * k * (1 - (1 - u * u) * .34) + (i % 2 ? 9 : -5) * k) })
  shape([P(0, 62 * k), P(-w * .4, 28 * k), P(-w * .8, -42 * k), ...rim, P(w * .8, -42 * k), P(w * .4, 28 * k)], UM, { shade: UMS, line: 8, dry: 16, grain: .2, shift: [-30, 20], inside: () => { for (const [a, c] of [[.62, '#ddcfae']]) stroke(Array.from({ length: 9 }, (_, i) => { const u = -1 + i / 4; return [...P(u * w * .72, -26 * k - 40 * k * u * u + 6), 1] }), 20 * k, c); for (let i = 1; i < n * 2; i += 2) { const q = rim[i], m = P((-1 + i / n) * w * .62, -4 * k); li([[...P(0, 60 * k), .6], [...m, 1], [...q, 1]], 5, UMS) } } }); shape([P(-12 * k, 58 * k), P(12 * k, 58 * k), P(8 * k, 92 * k), P(-8 * k, 92 * k)], '#4a363a', { line: 5, dry: 0 }) }
const underside = (x, y, k, tip = 0) => shape([[-226, -92], [-120, -40], [0, -24], [120, -40], [226, -92], [120, -122], [0, -132], [-120, -122]].map(([u, v]) => [x + (u * Math.cos(tip) - v * Math.sin(tip)) * k, y + (u * Math.sin(tip) + v * Math.cos(tip)) * k]), '#6b3c3a', { shade: '#3e2229', line: 0, dry: 4 })
L.still_F_body = () => { geta(-46, .9, false, { foot: '#d9ccb2', footS: '#97856f' }); geta(54, .94, false, { foot: '#d9ccb2', footS: '#97856f' }); robe(PLU, PLUS, { pat: pPat, s: .92 }); obi('#c3b596', '#857355', { s: .92, y: 444, h: 104, cord: '#7d4a4c', pat: (b) => waves(b, '#9c8762', 20, .5) }); sleeve('far', PLU, PLUS, { s: .92 }); shape([[104, 560, 1, 1], [114, 560, 1, 1], [98, 1010, 1, 1], [88, 1010, 1, 1]], WOOD, { shade: WOODS, line: 5, dry: 4, grain: 1.5 }); sleeve('fore', PLU, PLUS, { s: .92 }); }
L.still_F_collar = () => collar('#e4d8c0', '#a7685f', { s: .92, under: 588 }); L.still_F_collarM = () => collar('#e4d8c0', '#a7685f', { s: .92, under: 588, rev: true })
L.still_F_head = () => { const at = [4, 860]; neck(6); shape([[-6, 940], [96, 924], [126, 820], [118, 700], [96, 640], [60, 660], [30, 760]], HAIR, { shade: HAIRS, line: 7, dry: 26, grain: -1.45 }); hairFront(at, 104, 114, HAIR, HAIRS); MASKS.still(maskAt([-14, 852], 100, 114, .56, -.04)); cord([[72, 890], [96, 886], [114, 876]], '#c3b596') }
L.still_F_top = () => { underside(70, 1046, 1, -.1); umbrella(70, 1046, 1, -.1) }
L.still_B_body = () => { geta(-44, .9, true, { foot: '#d9ccb2', footS: '#97856f' }); geta(54, .92, true, { foot: '#d9ccb2', footS: '#97856f' }); robe(PLU, PLUS, { back: true, pat: pPat, s: .92 }); obi('#c3b596', '#857355', { s: .92, y: 444, h: 104, pat: (b) => waves(b, '#9c8762', 20, .5) }); shape([[-34, 580], [86, 586], [92, 420], [30, 396], [-32, 416]], '#c3b596', { shade: '#857355', line: 7, dry: 6, inside: (b) => waves(b, '#9c8762', 20, .5) }); li([[-110, 494, 1], [20, 484, 1], [116, 496, 1]], 9, '#7d4a4c'); shape([[-116, 560, 1, 1], [-106, 560, 1, 1], [-70, 1010, 1, 1], [-80, 1010, 1, 1]], WOOD, { shade: WOODS, line: 5, dry: 4, grain: 1.5 }); sleeve('bfore', PLU, PLUS, { s: .92 }); nape('#e4d8c0', .94) }
L.still_B_head = () => { neck(6); hairBack([4, 858], 102, 112, HAIR, HAIRS, '#ece2cf'); shape([[-60, 800], [-52, 700], [-24, 610], [16, 560], [46, 610], [76, 700], [82, 810]], HAIR, { shade: HAIRS, line: 6, dry: 30, grain: -1.5, shift: [-18, 6] }); for (const x of [-20, 10, 40]) li([[x, 810], [x + 4, 700], [x * .5 + 8, 600]], 4, tint(HAIR, .2)); shape([[-10, 690], [40, 692], [38, 664], [-8, 662]], '#e4d8c0', { shade: '#a99274', line: 5, dry: 0 }); cord([[-96, 880], [4, 864], [102, 880]], '#c3b596') }
L.still_B_top = () => { underside(-40, 1046, 1, .08); umbrella(-40, 1046, 1, .08) }

// 8. The last one, stout, a short black coat over ochre. The coat is of feathers at the bottom.
const COAT = '#544a55', COATS = '#312a37', SAND = '#a08a66', SANDS = '#665340', sPat = (b) => checks(b, '#8a7552', 20, .5)
const quills = (l) => { for (const [x, y, a, n] of l) shape([[x - 17, y + 40], [x + 17, y + 40], [x + 18 + a * .5, y - 30], [x + a, y - 74 - n], [x - 16 + a * .5, y - 26]], '#453c4a', { shade: '#272130', line: 5, dry: 8, grain: -1.5 }), li([[x, y + 30], [x + a * .5, y - 20], [x + a, y - 60 - n]], 3, '#7d7482') }
L.crow_F_body = () => { geta(-54, .98); geta(62, 1.02); robe(SAND, SANDS, { pat: sPat, s: 1.1 }); obi('#7a4038', '#4b2527', { s: 1.1, y: 404, h: 44 }); quills([[-124, 330, -10, 0], [104, 326, 6, 8], [134, 336, 14, 0], [74, 322, 2, 14]])
  shape([[-52, 738], [-104, 704], [-140, 580], [-150, 440], [-148, 318], [-92, 306], [-72, 460], [-56, 620], [-34, 742]], COAT, { shade: COATS, line: 7, dry: 12, cloth: 'cotton' }); shape([[54, 746], [30, 640], [28, 460], [30, 302], [150, 312], [160, 450], [152, 600], [136, 700], [84, 742]], COAT, { shade: COATS, line: 7, dry: 12, cloth: 'cotton', shift: [-26, 10] }); li([[-70, 500], [-24, 482], [30, 500]], 8, '#ddcfae'); shape([[-30, 490], [-40, 440], [-20, 410], [-8, 450], [-14, 490]], '#ddcfae', { shade: '#a99274', line: 4, dry: 2 })
  sleeve('fore', COAT, COATS, { s: 1.1 }) }
L.crow_F_collar = () => collar('#ddcfae', '#7a4038', { s: .98, under: 590 }); L.crow_F_collarM = () => collar('#ddcfae', '#7a4038', { s: .98, under: 590, rev: true })
const HAT = '#b59a68', HATS = '#75593c'
L.crow_F_head = () => { const at = [6, 862]; neck(6); hairFront(at, 106, 114, HAIR, HAIRS); MASKS.crow(maskAt([-12, 850], 106, 112, .55, .04)); hat(0) ; cord([[80, 876], [104, 866], [118, 852]], '#ddcfae') }
const hat = (x) => shape([[x - 150, 906], [x - 70, 962], [x - 10, 1010], [x + 34, 1010], [x + 90, 962], [x + 166, 900], [x + 90, 896], [x, 912], [x - 84, 900]], HAT, { shade: HATS, line: 8, dry: 20, grain: .5, shift: [-26, 18], inside: (b) => { for (let i = -7; i < 9; i++) { g.globalAlpha = .55; li([[x + 12, 1008], [x + i * 11, 960], [x + i * 23, 896]], 3.2, HATS); g.globalAlpha = 1 } } })
L.crow_B_body = () => { geta(-50, .98, true); geta(62, 1, true); robe(SAND, SANDS, { back: true, pat: sPat, s: 1.1 }); quills([[-110, 330, -12, 0], [-70, 322, -6, 10], [-28, 318, -2, 20], [16, 316, 2, 28], [58, 320, 6, 18], [98, 326, 10, 8], [130, 334, 16, 0]])
  shape([[-56, 742], [-118, 704], [-150, 580], [-154, 440], [-146, 316], [6, 298], [146, 316], [158, 440], [150, 590], [130, 704], [68, 744]], COAT, { shade: COATS, line: 8, dry: 14, cloth: 'cotton', shift: [-36, 14], inside: () => { shape(Array.from({ length: 10 }, (_, i) => [36 + Math.cos(i * .628) * 30, 640 + Math.sin(i * .628) * 30]), '#ddcfae', { line: 0, dry: 5 }); shape([[36, 664, 1, 1], [54, 628, 1, 1], [18, 628, 1, 1]], COAT, { line: 0, dry: 0 }) } }); fold([[20, 590, .2], [28, 450, 1], [16, 316, .4]], 18, COATS); fold([[-76, 560, .2], [-90, 440, 1], [-84, 320, .3]], 18, COATS); fold([[104, 560, .2], [112, 440, 1], [106, 320, .3]], 18, COATS); sleeve('bfore', COAT, COATS, { s: 1.08 }); nape('#ddcfae', 1.04) }
L.crow_B_head = () => { neck(6); shape([[-96, 846], [-172, 760, 1, 1], [-80, 800]], '#a9834f', { shade: '#5f4331', line: 6, dry: 4 }); hairBack([6, 856], 106, 110, HAIR, HAIRS, '#54474a'); hat(6); cord([[-96, 876], [6, 852], [108, 872]], '#ddcfae') }
