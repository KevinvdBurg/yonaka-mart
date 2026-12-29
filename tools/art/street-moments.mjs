// Who one sees across the road now and then (src/game/pieces/street-moments.ts): somebody on a bicycle, and a neighbour who comes down the lane for sweets. The brush of the guests.
// Run: node tools/art/street-moments.mjs [--look FILE.png]    -> public/art/street_moments.webp, 2240 x 840, 220 pixels to the metre.
// Upper row, 448 x 440: four turns of the pedals, and the bicycle by itself. Lower row, 280 x 400: towards you (2), to the right (2), from behind: stands, reaches, walks (2)
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
const src = readFileSync('tools/game/cast.mjs', 'utf8'), kit = (f) => readFileSync(`tools/game/cast/kit/${f}.js`, 'utf8'), KIT = src.match(/const KIT = String\.raw`([\s\S]*?)\n`\n/)[1].replace("const INK = '#1b1420'", "const INK = '#33202a'") + kit('kit') + kit('wash') + kit('people')
const DRAW = String.raw`
// met a hundred points high, across a road: few strokes and wide ones
painted({ dabs: 1.9, tone: .14, calm: .35, glow: .2 })
const SKIN = '#e0a883', SKINS = '#a9684f', HAIR = '#4a3a42', HAIRS = '#2c2230', plain = { strokes: false, dry: 0, blots: 0 }
// ---- the bicycle. Wheels 0.66 m, middle of the pedals at PED
const GREEN = '#4f6a58', GREENS = '#2e3f3c', COAT = '#5a6480', COATS = '#33395a', CAP = '#b8683e', CAPS = '#74402f', TROUSER = '#6b5648', TROUSERS = '#413038', BAG = '#c9b184', BAGS = '#8a6c4c', R = 226, PED = [-30, 262], BACK = [-372, R], FORE = [392, R], LIMB = 316
const bar = (a, b, w, c = GREEN) => { stroke([[...a, 1], [...b, 1]], w + 7, '#33202a', { in: .01, out: .01, wob: .4 }); stroke([[...a, 1], [...b, 1]], w, c, { in: .01, out: .01, wob: .4 }) }
const wheel = ([x, y], spin) => {
  g.save(); g.lineCap = 'round'
  for (let i = 0; i < 9; i++) { const a = spin + i * Math.PI / 9; g.globalAlpha = .5; g.strokeStyle = '#a9a79c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + Math.cos(a) * R * .9, y + Math.sin(a) * R * .9); g.lineTo(x - Math.cos(a) * R * .9, y - Math.sin(a) * R * .9); g.stroke() }
  g.globalAlpha = 1; g.strokeStyle = '#2f2731'; g.lineWidth = 27; g.beginPath(); g.arc(x, y, R - 14, 0, 7); g.stroke(); g.strokeStyle = '#8c8984'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, R - 31, 0, 7); g.stroke(); g.strokeStyle = '#6d5c5c'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, R - 9, .5, 2.4); g.stroke(); g.restore()
  dot(x, y, 20, 20, '#5c575a')
}
function knee([hx, hy], [fx, fy]) { const d = Math.min(LIMB * 1.98, Math.hypot(fx - hx, fy - hy)), a = Math.atan2(fy - hy, fx - hx), b = Math.acos(d / 2 / LIMB); return [hx + Math.cos(a + b) * LIMB, hy + Math.sin(a + b) * LIMB] }
function leg(hip, foot, c, cs) {
  const k = knee(hip, foot), limb = (a, b, w0, w1) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = [-Math.sin(t), Math.cos(t)]; return [[a[0] + n[0] * w0, a[1] + n[1] * w0], [b[0] + n[0] * w1, b[1] + n[1] * w1], [b[0] - n[0] * w1, b[1] - n[1] * w1], [a[0] - n[0] * w0, a[1] - n[1] * w0]] }
  shape(limb(k, [foot[0] - 6, foot[1] + 44], 54, 38), c, { shade: cs, line: 9, dry: 0 }); shape(limb(hip, k, 78, 58), c, { shade: cs, line: 9, dry: 0 })
  const [x, y] = foot; shape([[x - 50, y + 52], [x + 22, y + 56], [x + 84, y + 26], [x + 88, y + 4], [x - 52, y + 2]], '#54383a', { shade: '#33202a', line: 7, ...plain })
}
function cycle(phase, rider) {
  const a = -phase * Math.PI / 2 + .5, p = (s) => [PED[0] + Math.cos(a + s) * 112, PED[1] + Math.sin(a + s) * 112], hip = [-150, 742]
  if (rider) leg([hip[0] + 12, hip[1] - 6], p(Math.PI), tint(TROUSER, -.22), TROUSERS)
  wheel(BACK, phase * .09); wheel(FORE, phase * .09 + .1)
  // the carrier with a box tied on, the guards, the frame
  bar([-520, 500], [-240, 506], 12); bar([-470, 500], BACK, 9)
  if (rider) { shape([[-520, 524], [-510, 690], [-262, 694], [-256, 520]], '#a9764c', { shade: '#6d452f', line: 9, dry: 0 }); stroke([[-400, 696, 1], [-396, 606, 1], [-392, 520, 1]], 9, '#e0cfa2') } else { shape([[-520, 522], [-506, 612], [-270, 616], [-256, 520]], '#a9764c', { shade: '#6d452f', line: 9, dry: 0 }) }
  g.save(); g.lineCap = 'round'; for (const [[x, y], from, to] of [[BACK, .5, 2.9], [FORE, .7, 2.5]]) { g.strokeStyle = '#33202a'; g.lineWidth = 23; g.beginPath(); g.arc(x, y, R + 17, from, to); g.stroke(); g.strokeStyle = GREEN; g.lineWidth = 15; g.beginPath(); g.arc(x, y, R + 17, from, to); g.stroke() } g.restore()
  bar(BACK, PED, 15); bar(BACK, [-128, 590], 13); bar(PED, [-150, 668], 20); bar(PED, [304, 640], 22); bar([-96, 520], [300, 560], 16); bar([284, 760], [324, 560], 20); bar([324, 560], FORE, 18)
  g.save(); g.strokeStyle = '#33202a'; g.lineWidth = 9; g.beginPath(); g.arc(PED[0], PED[1], 52, 0, 7); g.stroke(); g.restore(); bar(p(Math.PI), PED, 9, '#8c8984')
  shape([[-250, 700], [-246, 734], [-120, 730], [-46, 708], [-60, 690], [-140, 674]], '#54383a', { shade: '#33202a', line: 8, ...plain })
  bar([286, 770], [214, 806], 13, '#8c8984')
  bar([306, 660], [350, 716], 9, '#8c8984'); shape([[336, 700], [342, 752], [404, 760], [418, 730], [408, 694]], '#8c8984', { shade: '#4b474e', line: 8, ...plain }); shape([[402, 764], [420, 728], [406, 690], [432, 696], [444, 728], [430, 760]], '#fff0bd', { shade: '#ffc868', line: 5, ...plain })
  if (!rider) { bar(PED, p(0), 9, '#8c8984'); bar([-396, 210], [-330, 8], 10); return }
  bar(PED, p(0), 10, '#8c8984'); leg(hip, p(0), TROUSER, TROUSERS)
  // leaning a little into it: coat, bag, scarf that comes behind
  shape([[-34, 1064], [-120, 1040], [-300, 1010 + phase % 2 * 14], [-396, 954 + phase % 2 * 24], [-380, 902 + phase % 2 * 24], [-250, 940], [-100, 976]], '#d9b25c', { shade: '#94673a', line: 9, dry: 0 })
  shape([[-104, 1050], [-10, 1076], [66, 1040], [90, 950], [40, 830], [6, 700], [-30, 636], [-176, 616], [-268, 660], [-250, 780], [-206, 920], [-160, 1010]], COAT, { shade: COATS, line: 11, dry: 0, shift: [-30, 24] })
  fold([[-150, 960, .3], [-190, 820, 1], [-216, 690, .3]], 20, COATS); fold([[-20, 860, .2], [-50, 740, 1], [-80, 650, .3]], 18, COATS)
  shape([[-250, 800], [-150, 820], [-96, 790], [-90, 650], [-130, 596], [-262, 600], [-292, 660]], BAG, { shade: BAGS, line: 10, dry: 0 }); stroke([[-190, 812, 1], [-90, 960, 1], [20, 1046, .8]], 20, BAGS); shape([[-262, 800], [-150, 822], [-92, 790], [-100, 716], [-180, 700], [-276, 724]], tint(BAG, .08), { shade: BAGS, line: 8, dry: 0 })
  // head, cap with a turned-up edge
  shape([[-30, 1090], [-26, 1210], [20, 1262], [92, 1256], [122, 1200], [146, 1168], [124, 1148], [116, 1096], [60, 1064]], SKIN, { shade: SKINS, line: 8, dry: 0 }); shape([[-38, 1218], [-40, 1108], [4, 1092], [24, 1150], [20, 1222]], HAIR, { shade: HAIRS, line: 6, dry: 0 })
  blush(70, 1128, 24, 16, '#d8553c', .45); stroke([[74, 1184, .5], [92, 1190, 1], [108, 1182, .5]], 9, '#4a2a2a')
  shape([[-52, 1206], [-44, 1296], [10, 1346], [84, 1330], [122, 1262], [124, 1212], [30, 1232]], CAP, { shade: CAPS, line: 10, dry: 0 }); shape([[-62, 1240], [30, 1262], [134, 1240], [130, 1192], [30, 1210], [-62, 1190]], tint(CAP, .1), { shade: CAPS, line: 8, dry: 0 })
  shape([[-70, 1088], [20, 1056], [104, 1068], [112, 1026], [20, 1004], [-78, 1036]], '#d9b25c', { shade: '#94673a', line: 9, dry: 0 })
  shape([[-60, 1010], [20, 1016], [90, 910], [214, 838], [240, 800], [200, 760], [80, 800], [-20, 890]], tint(COAT, .07), { shade: COATS, line: 10, dry: 0, shift: [-14, 20] }); fold([[0, 960, .3], [60, 870, 1], [160, 806, .3]], 17, COATS); shape([[196, 842], [250, 846], [270, 806], [244, 764], [196, 772]], '#d9b25c', { shade: '#94673a', line: 8, dry: 0 })
}
// ---- the neighbour, short and wide: a padded jacket over a skirt, hair in a knot, a cloth bag
const JACKET = '#9c4f48', JACKETS = '#5e2c38', SKIRT = '#5d6a78', SKIRTS = '#363c52', WHITE = '#dccfae'
const crosses = (b) => { for (let y = b[1] + 40, q = 0; y < b[3]; y += 84, q++) for (let x = b[0] + 30 + q % 2 * 42; x < b[2]; x += 84) { stroke([[x - 13, y, 1], [x + 13, y, 1]], 8, '#cf9a80'); stroke([[x, y - 13, 1], [x, y + 13, 1]], 8, '#cf9a80') } }
const shoe = (x, y, side) => side ? shape([[x - 44, y + 56], [x + 14, y + 60], [x + 74, y + 28], [x + 76, y + 2], [x - 48, y]], '#7a5a44', { shade: '#4a3230', line: 8, ...plain }) : shape([[x - 42, y + 52], [x + 42, y + 52], [x + 48, y + 14], [x + 40, y], [x - 40, y], [x - 48, y + 14]], '#7a5a44', { shade: '#4a3230', line: 8, ...plain })
const shin = (x, y) => shape([[x - 34, 210], [x + 34, 210], [x + 27, y + 40], [x - 27, y + 40]], WHITE, { shade: '#9c8b78', line: 7, dry: 0 })
const bagAt = (x, y) => { stroke([[x - 40, y, 1], [x - 10, y + 96, 1], [x + 34, y, 1]], 11, '#4b5a4a'); shape([[x - 74, y + 6], [x + 66, y + 10], [x + 84, y - 90], [x + 50, y - 144], [x - 60, y - 146], [x - 88, y - 88]], '#6f8268', { shade: '#435044', line: 9, dry: 0 }) }
const knot = (x, y) => shape([[x - 46, y], [x - 34, y + 44], [x + 6, y + 58], [x + 46, y + 36], [x + 44, y - 10], [x, y - 28]], HAIR, { shade: HAIRS, line: 8, dry: 0 })
function neighbour(view, n) {
  const s = n ? 1 : -1
  if (view === 'side') {
    shin(-s * 66, s > 0 ? 24 : 0); shoe(-s * 66, s > 0 ? 24 : 0, true); shin(s * 66, s < 0 ? 20 : 0); shoe(s * 66, s < 0 ? 20 : 0, true)
    shape([[-120, 560], [130, 560], [168 + s * 8, 180], [20, 160], [-160 + s * 8, 184]], SKIRT, { shade: SKIRTS, line: 10, dry: 0 }); fold([[-30, 460, .2], [-50, 300, 1], [-56, 186, .4]], 18, SKIRTS); fold([[70, 460, .2], [88, 300, 1], [92, 190, .4]], 16, SKIRTS)
    knot(-124, 1056); shape([[-46, 880], [-80, 960], [-60, 1070], [30, 1112], [92, 1070], [106, 1008], [126, 984], [106, 966], [96, 902], [40, 860]], SKIN, { shade: SKINS, line: 9, dry: 0 }); shape([[-40, 890], [-116, 960], [-110, 1066], [-30, 1140], [70, 1128], [98, 1070], [40, 1066], [4, 1000], [-6, 930]], HAIR, { shade: HAIRS, line: 9, dry: 0 }); blush(54, 948, 22, 15, '#d8553c', .45); stroke([[54, 1000, .5], [70, 1006, 1], [86, 999, .5]], 8, '#4a2a2a')
    shape([[-96, 880], [30, 904], [104, 850], [142, 660], [160, 420], [10, 396], [-156, 416], [-160, 640], [-138, 800]], JACKET, { shade: JACKETS, line: 11, dry: 0, inside: crosses }); shape([[-76, 908], [30, 930], [92, 886], [70, 840], [-20, 850], [-90, 864]], WHITE, { shade: '#9c8b78', line: 8, dry: 0 })
    bagAt(46 + s * 14, 432); shape([[-50, 834], [34, 830], [70, 660], [84 + s * 10, 510], [44 + s * 10, 468], [-20, 500], [-60, 660]], tint(JACKET, .06), { shade: JACKETS, line: 10, dry: 0 }); fold([[0, 780, .3], [10, 650, 1], [30, 530, .3]], 15, JACKETS); shape([[14 + s * 10, 500], [74 + s * 10, 508], [70 + s * 10, 448], [26 + s * 10, 444]], SKIN, { shade: SKINS, line: 6, ...plain }); return
  }
  const back = view !== 'front', walk = view !== 'back', up = view === 'back' && n
  shin(-58, walk && s > 0 ? 34 : 0); shin(58, walk && s < 0 ? 34 : 0); shoe(-58, walk && s > 0 ? 34 : 0); shoe(58, walk && s < 0 ? 34 : 0)
  shape([[-126, 560], [126, 560], [170, 190], [60, 166], [-60, 166], [-170, 190]], SKIRT, { shade: SKIRTS, line: 10, dry: 0 }); fold([[-60, 460, .2], [-76, 310, 1], [-82, 190, .4]], 18, SKIRTS); fold([[50, 460, .2], [66, 310, 1], [70, 190, .4]], 16, SKIRTS)
  if (!back) { knot(0, 1130); shape([[-92, 1000], [-70, 890], [0, 850], [70, 890], [92, 1000], [70, 1090], [0, 1120], [-70, 1090]], SKIN, { shade: SKINS, line: 9, dry: 0 }); shape([[-104, 960], [-108, 1080], [-50, 1146], [50, 1146], [108, 1080], [104, 960], [78, 1050], [0, 1084], [-78, 1050]], HAIR, { shade: HAIRS, line: 9, dry: 0 }); for (const q of [-1, 1]) { blush(q * 52, 944, 20, 14, '#d8553c', .45); stroke([[q * 52, 992, .5], [q * 36, 998, 1], [q * 20, 990, .5]], 8, '#4a2a2a') } stroke([[-18, 928, .5], [0, 920, 1], [18, 928, .5]], 7, '#8a4a40') }
  bagAt(-150, 450 + (walk ? s * 8 : 0))
  shape([[-100, 880], [0, 906], [100, 880], [142, 790], [152, 600], [166, 420], [0, 396], [-166, 420], [-152, 600], [-142, 790]], JACKET, { shade: JACKETS, line: 11, dry: 0, inside: crosses })
  if (!back) { stroke([[-14, 880, .6], [-6, 640, 1], [-10, 404, .8]], 12, JACKETS); stroke([[14, 880, .6], [12, 640, 1], [12, 404, .8]], 12, WHITE) } else fold([[-6, 780, .2], [4, 600, 1], [-4, 420, .4]], 14, JACKETS)
  shape([[-92, 912], [0, 936], [92, 912], [86, 862], [0, 844], [-86, 862]], WHITE, { shade: '#9c8b78', line: 8, dry: 0 })
  const arm = (q, y) => { shape([[q * 96, 856], [q * 146, 800], [q * 184, 660], [q * 188, 520 + y], [q * 138, 486 + y], [q * 116, 600], [q * 96, 740]], tint(JACKET, .05), { shade: JACKETS, line: 10, dry: 0 }); shape([[q * 146, 506 + y], [q * 186, 514 + y], [q * 180, 452 + y], [q * 148, 452 + y]], SKIN, { shade: SKINS, line: 6, ...plain }) }
  arm(-1, walk ? s * 8 : 0)
  if (up) { shape([[92, 860], [140, 850], [212, 850], [268, 900], [292, 872], [250, 800], [176, 752], [104, 752]], tint(JACKET, .05), { shade: JACKETS, line: 10, dry: 0 }); shape([[262, 902], [300, 948], [322, 926], [294, 868]], SKIN, { shade: SKINS, line: 6, ...plain }) } else arm(1, walk ? -s * 8 : 0)
  if (back) { shape([[-100, 990], [-84, 900], [0, 866], [84, 900], [100, 990], [76, 1090], [0, 1128], [-76, 1090]], HAIR, { shade: HAIRS, line: 10, dry: 0 }); knot(0, 1100); stroke([[-54, 1126, .6], [60, 1112, 1]], 10, '#d9b25c') }
}
const K = 220 / 700, sheet = document.createElement('canvas'); sheet.width = 2240; sheet.height = 840
const cell = (w, h, x, y, seed, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(K, 0, 0, -K, w / 2, h - 6); LAYER = 'body'; base = rng(41); jit = rng(7 + seed); f(); sheet.getContext('2d').drawImage(c, x, y) }
for (let i = 0; i < 5; i++) cell(448, 440, i * 448, 0, i, () => cycle(i % 4, i < 4))
;[['front', 0], ['front', 1], ['side', 0], ['side', 1], ['back', 0], ['back', 1], ['away', 0], ['away', 1]].forEach(([v, n], i) => cell(280, 400, i * 280, 440, 10 + i, () => neighbour(v, n)))
return [sheet.toDataURL('image/webp', .88), sheet.toDataURL('image/png')]
`
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] }), page = await browser.newPage(); page.on('console', (m) => console.log(m.text()))
const [webp, png] = await page.evaluate(`(() => {${KIT}\n{${DRAW}}\n})()`), data = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'); await browser.close()
writeFileSync('public/art/street_moments.webp', data(webp)); console.log('public/art/street_moments.webp', (data(webp).length / 1e6).toFixed(2), 'MB')
const look = process.argv.indexOf('--look'); if (look > 0) writeFileSync(process.argv[look + 1], data(png))
