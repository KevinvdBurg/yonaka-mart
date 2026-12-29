// Small painted things anybody can use while acting. Origin: where the hand holds it. 700 units are a metre.
// They are the painted twins of the goods in the shop: the teal notebook with its cream label and orange band, the cream paper, the brick-red stamp.
const PAGE = '#f0e6d2', PAGES = '#cdb68c', TEAL = '#3a838c', TEALS = '#235560', PEN = '#6a5650'
/** Handwriting nobody can read: a line that rises and dips. */
const scrawl = (x, y, X, Y, w = 4) => { const n = Math.max(3, Math.round((X - x) / 11)), p = []; for (let i = 0; i <= n; i++) p.push([x + (X - x) * i / n, y + (Y - y) * i / n + (i % 2 ? 1 : -1) * r(1, 2.6), r(.55, 1.05)]); stroke(p, w, PEN, { in: .08, out: .16, wob: .6 }) }
// An open notebook seen from its cover side, held in both hands
L.book = () => {
  // the pages, a little swollen from being read by the kettle
  shape([[-106, 66, 1, 1], [-56, 72], [-4, 54, 1, 1], [48, 73], [102, 68, 1, 1], [106, -62, 1, 1], [-2, -82, 1, 1], [-110, -60, 1, 1]], PAGE, { shade: PAGES, shift: [-8, 8], line: 6, dry: 0, blots: 4 })
  for (const k of [0, 1]) { stroke([[-103, 60 - k * 5, .6], [-54, 65 - k * 5, 1], [-6, 48 - k * 5, .6]], 2.6, PAGES); stroke([[2, 48 - k * 5, .6], [48, 66 - k * 5, 1], [100, 61 - k * 5, .6]], 2.6, PAGES) }
  shape([[-116, 52], [-108, 57, 1, 1], [-6, 38, 1, 1], [-4, -92, 1, 1], [-110, -73], [-118, -66]], TEAL, { shade: TEALS, shift: [-12, 10], line: 8, dry: 6, cloth: 'linen' })
  shape([[-6, 38, 1, 1], [106, 59, 1, 1], [115, 52], [117, -64], [110, -73, 1, 1], [-4, -92, 1, 1]], blend(TEAL, '#5fa9a4', .3), { shade: TEALS, shift: [-12, 10], line: 8, dry: 6, cloth: 'linen' })
  stroke([[-6, 38, 1], [-5, -26, 1], [-4, -92, 1]], 13, TEALS, { in: .03, out: .03 }); for (let y = 24; y > -88; y -= 16) stroke([[-13, y, .7], [4, y - 1, 1]], 3.6, '#e7dcc0', { in: .1, out: .1 })
  // worn corners, a label, the band that keeps it shut
  onto(() => { for (const [x, y] of [[108, 54], [112, -68], [-112, 52], [-112, -68]]) soft(x, y, 10, 9, '#e8d9b4', .5) })
  shape([[22, 30, 1, 1], [80, 40, 1, 1], [82, -10, 1, 1], [24, -22, 1, 1]], PAGE, { shade: PAGES, shift: [-5, 4], line: 4.6, dry: 0, blots: 2 }); scrawl(32, 16, 70, 23, 5); stroke([[33, -4, .6], [52, 0, 1], [72, 3, .6]], 3.6, '#c8483a')
  stroke([[98, 60, 1], [100, -8, 1], [101, -75, 1]], 9, '#8e5a26', { in: .02, out: .02 }); stroke([[97, 60, 1], [99, -8, 1], [100, -75, 1]], 6, '#eba94c', { in: .02, out: .02 })
}
// A sheet, folded and closely written: price list, form, leaflet
L.paper = () => {
  shape([[-62, 92, 1, 1], [-2, 97], [56, 100, 1, 1], [62, 14], [66, -76, 1, 1], [8, -83], [-42, -87, 1, 1], [-57, -72, 1, 1], [-59, 6]], PAGE, { shade: PAGES, shift: [-9, 8], line: 6.6, dry: 0, blots: 6 })
  onto(() => { g.globalAlpha = .5; stroke([[-62, 8, .8], [0, 11, 1], [64, 14, .8]], 6, '#d8c398', { in: .02, out: .02 }); stroke([[-62, 13, .8], [0, 16, 1], [64, 19, .8]], 4, '#fffaf0', { in: .02, out: .02 }); g.globalAlpha = 1 })
  shape([[-57, -72, 1, 1], [-38, -66, 1, 1], [-42, -87, 1, 1]], '#e3cf9f', { shade: PAGES, line: 4.4, dry: 0, blots: 0, inset: 1 })
  // a heading with a small red lantern, then lines and prices
  shape([[-46, 76], [-38, 84], [-27, 84], [-20, 75], [-21, 62], [-29, 54], [-39, 54], [-46, 63]], '#d4553f', { shade: '#93352f', shift: [-3, 3], line: 4, dry: 0, blots: 0, inset: 1 }); for (const y of [76, 69, 62]) stroke([[-44, y, .4], [-33, y - 1.5, 1], [-22, y, .4]], 2, '#f7b592'); stroke([[-8, 70, .7], [14, 74, 1], [44, 74, .6]], 8, PEN)
  for (let i = 0; i < 5; i++) { const y = 40 - i * 20 - (i > 1 ? 7 : 0); scrawl(-44, y, 6 + (i * 7) % 15, y + 3); stroke([[34, y + 4, .7], [48, y + 5, .7]], 5, i === 2 ? '#c8483a' : PEN) }
  // the shop's stamp, a little crooked
  g.save(); g.translate(38, -58); g.rotate(-.16); shape([[-13, 12], [12, 13], [13, -12], [-12, -13]], '#d0503e', { line: 0, dry: 0, blots: 3, inset: 0 }); stroke([[-7, 5], [7, 6]], 3, PAGE); stroke([[0, 9], [0, -8]], 3, PAGE); stroke([[-7, -4], [7, -3]], 3, PAGE); g.restore()
}
L.leaf = () => {
  shape([[0, -46, 1, 1], [-24, -26], [-34, 2], [-26, 42], [6, 94, 1, 1], [26, 48], [34, 6], [22, -26]], '#86a448', { shade: '#50733a', shift: [-10, 8], line: 7, dry: 0, blots: 6 }); onto(() => { soft(-10, 34, 18, 40, '#d3d77a', .5); soft(20, 60, 16, 30, '#d98a3c', .5) })
  stroke([[2, -78, 1], [-1, -46, .9], [0, 0, .8], [5, 74, .2]], 6, '#3f5a2c', { in: .04, out: .5 })
  for (const [y, k] of [[-18, 22], [6, 26], [30, 22], [52, 14]]) { stroke([[0, y, .8], [-k * .6, y + 9, .7], [-k, y + 20, .1]], 3, '#50733a'); stroke([[1, y + 4, .8], [k * .6, y + 13, .7], [k * .95, y + 23, .1]], 3, '#50733a') }
}
// Notes that hang in the air: honey on the lamp side, a thin brown edge so they show on a cream wall as well
const HONEY = '#ffdf9a', EDGE = '#7a4a2c'
const head = (x, y, k = 1) => { shape([[x - 21 * k, y - 5 * k], [x - 10 * k, y + 13 * k], [x + 12 * k, y + 15 * k], [x + 21 * k, y + 4 * k], [x + 10 * k, y - 13 * k], [x - 12 * k, y - 15 * k]], HONEY, { shade: '#e09a45', shift: [-5, 5], line: 5, ink: EDGE, dry: 0, blots: 0, inset: 1 }); dot(x - 7 * k, y + 5 * k, 5 * k, 3 * k, '#fffaf0', .3) }
const stem = (p, w) => { stroke(p, w + 5, EDGE, { in: .02, out: .02, wob: .6 }); stroke(p, w, HONEY, { in: .02, out: .02, wob: .6 }) }
L.note = () => { stem([[15, -24, 1], [18, 24, 1], [21, 72, 1]], 6.5); shape([[17, 74, 1, 1], [38, 58], [52, 34], [46, 8, 1, 1], [38, 32], [18, 48, 1, 1]], HONEY, { shade: '#e09a45', shift: [-4, 4], line: 5, ink: EDGE, dry: 0, blots: 0, inset: 1 }); head(-2, -28) }
L.notes = () => { stem([[-25, -26, 1], [-20, 56, 1]], 6); stem([[36, -16, 1], [41, 68, 1]], 6); shape([[-25, 62, 1, 1], [8, 68], [45, 78, 1, 1], [44, 56, 1, 1], [8, 47], [-24, 42, 1, 1]], HONEY, { shade: '#e09a45', shift: [-4, 4], line: 5, ink: EDGE, dry: 0, blots: 0, inset: 1 }); head(-41, -30, .92); head(20, -20, .92) }
// tanuki: a mouth pursed for whistling (in his own units, beside mouthShut)
L.whistle = () => {
  shape([[-34, 566], [2, 584], [38, 567], [40, 542], [4, 524], [-34, 540]], '#e6d2a8', { shade: '#bf9a78', shift: [-7, 9], line: 0, dry: 0, blots: 3, inset: 3 })
  shape([[-18, 566], [-6, 577], [4, 573], [15, 577], [26, 565], [24, 548], [4, 536], [-16, 548]], '#c98a74', { shade: '#8f5548', shift: [-4, 5], line: 6.6, dry: 0, blots: 0, inset: 1 }); dot(4, 557, 9.5, 10.5, '#3d1a22'); dot(-7, 568, 4, 2.6, '#f7d3bd', .3)
  stroke([[-44, 582, .2], [-31, 560, 1], [-40, 536, .2]], 6); stroke([[52, 582, .2], [41, 560, 1], [49, 536, .2]], 6)
}
// tanuki: the paw without the fan, open. The arm as in L.fanArm of tanuki.mjs, so nothing jumps when they change places
L.paw = () => {
  const F = '#3d2b29', P = '#6b4a3c'
  const claw = (x, y, dx, dy) => { const d = Math.hypot(dx, dy), u = dx / d, v = dy / d, w = 20, at = (t, n) => [x + u * t - v * n, y + v * t + u * n]; shape([at(-14, -w), at(d * .6, -w * 1.02), at(d + 13, -w * .5), at(d + 15, w * .5), at(d * .6, w * 1.02), at(-14, w)], P, { shade: F, shift: [-6, 7], line: 7, dry: 0, blots: 2, inset: 2 }); onto(() => soft(x + dx * .95, y + dy * .95, 11, 11, '#d08a72', .75)) }
  for (const q of [[352, 546, -20, 28], [381, 560, -4, 37], [411, 555, 14, 33], [432, 530, 28, 17]]) claw(...q)
  const a = [[300, 372], [330, 396], [372, 452], [384, 478], [420, 486], [440, 518], [428, 552], [390, 566], [352, 552], [336, 514], [340, 476], [304, 424], [276, 396]]
  shape(a, F, { shade: '#231a22', line: 10, dry: 0, inside: (q) => pelt(q, '#46302c', () => .9, { size: 24, dark: '#281a22', light: '#80563f' }) })
  shape([[362, 512], [372, 538], [394, 544], [414, 530], [412, 506], [388, 496]], '#c98a72', { shade: '#8f5548', shift: [-6, 6], line: 5, dry: 0, blots: 2, inset: 1 }); onto(() => soft(382, 528, 12, 8, '#f3c3a8', .7))
}
// the office worker: a folding telephone, nine minutes warm
L.phone = () => {
  shape([[-20, -30, 1, 1], [18, -34, 1, 1], [24, 26, 1, 1], [-14, 30, 1, 1]], '#4a4f66', { shade: '#2c3046', line: 5, dry: 2, blots: 0 }); shape([[-14, 30, 1, 1], [24, 26, 1, 1], [32, 92, 1, 1], [-6, 98, 1, 1]], '#5b6180', { shade: '#363b54', line: 5, dry: 2, blots: 0 })
  shape([[-5, 44, 1, 1], [20, 41, 1, 1], [24, 82, 1, 1], [0, 86, 1, 1]], '#cfe9d8', { shade: '#8fbfae', line: 3, dry: 0, blots: 0 }); for (const y of [14, 0, -14]) stroke([[-10, y, 1], [14, y - 3, 1]], 5, '#cfc7bd'); stroke([[28, 92, .8], [40, 108, 1], [36, 122, .4]], 4, '#cf5a44')
}
