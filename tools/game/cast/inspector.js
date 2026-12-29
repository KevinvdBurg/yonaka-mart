// The head office inspector, Kuroda: ruled with a straight edge, navy suit a size too stiff, forty-one questions on a clipboard, a nose red from the platform.
// The game multiplies the cut-out by RIG.scale.
RIG = { neck: [0, 760], shoulderL: [-70, 718], shoulderR: [70, 718], walk: 'step', hand: [20, 570], scale: 1.134 }
// everything about her is ruled: a quieter brush, and no hair out of place but the one
painted({ tone: .08, skin: .008, joints: [[-80, 712, 44], [80, 712, 44]], melt: { sleeve: [[-48, 730], [-90, 700]], sleeveR: [[48, 730], [90, 700]], armR_open: [[48, 730], [90, 700]] } })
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
const N = '#3a4b80', NS = '#222c56', NL = '#5367a0', SH = '#f7eedb', SK = '#f6cfb0', SKS = '#cf9480', HA = '#2f2a3e', HAS = '#1b1826', HL = '#7f789c', RE = '#b8473a'
L.legs = () => {
  for (const s of [-1, 1]) {
    // thick winter tights, against regulations
    shape([[s*6,330],[s*46,330],[s*36,190],[s*32,44],[s*8,44],[s*6,190]], '#8a5a62', { tone: .05, shade: '#5a3a48', line: 5, dry: 0, cloth: 'knit', thread: 8 })
    shape([[s*4,54],[s*36,54],[s*56,32],[s*66,12],[s*58,2],[s*4,2]], '#3b3148', { shade: '#241d30', line: 5, dry: 0 }); stroke([[s*14,38,.3],[s*34,34,1],[s*50,18,.2]], 4.5, '#9f96b8')
  }
  shape([[-62,450],[62,450],[84,300],[78,284],[0,278],[-78,284],[-84,300]], N, { shade: NS, line: 7, dry: 8, grain: -1.55, cloth: 'wool' }); for (const x of [-42, 0, 42]) fold([[x*.7,420,.2],[x,350,1],[x*1.2,286,.6]], 13, NS, x > 0 ? 1 : -1)
}
L.body = () => {
  const b = [[-34,764],[0,754],[34,764],[92,738],[98,716],[76,620],[62,546],[88,430],[80,416],[0,410],[-80,416],[-88,430],[-62,546],[-76,620],[-98,716],[-92,738]]
  shape(b, N, { shade: NS, line: 7, grain: -1.55, dry: 8, shift: [-18,12], cloth: 'wool' })
  shape([[-32,762],[0,752],[32,762],[4,632]], SH, { shade: '#cbb8a4', line: 5, dry: 0, shift: [-8,4] })
  shape([[0,736],[-34,752],[-38,720],[-4,722]], RE, { shade: '#7c2f30', line: 4.5, dry: 0 }); shape([[0,736],[34,752],[38,720],[4,722]], RE, { shade: '#7c2f30', line: 4.5, dry: 0 }); dot(0, 731, 10, 11, '#cf5a44')
  for (const s of [-1, 1]) shape([[s*34,766],[s*4,634],[s*50,680],[s*38,698],[s*66,718]], NL, { shade: NS, line: 5, dry: 0, shift: [-6,4] })
  stroke([[2,632,.5],[2,540,1],[0,416,.6]], 4.5, NS); for (const y of [598, 540, 482]) { dot(17, y, 9, 9, '#8a6a3c'); dot(16, y+1, 7, 7, '#e3b558') }
  fold([[-42,560,.2],[-50,500,1],[-58,436,.4]], 12, NS); fold([[42,560,.2],[50,500,1],[58,436,.4]], 12, NS, 1)
  // where the sleeves pull at the cloth
  fold([[-86,644,.4],[-66,642,1],[-44,658,.2]], 11, NS, 1, .34); fold([[86,644,.4],[66,642,1],[44,658,.2]], 11, NS, -1, .34)
  // head office pin, perfectly level
  shape([[50,668],[70,668],[70,648],[60,638],[50,648]], '#e3b558', { shade: '#96702f', line: 4, dry: 0, blots: 0 })
  shape([[36,494],[78,490],[80,474],[36,478]], NL, { shade: NS, line: 4.5, dry: 0 }); shape([[-36,494],[-78,490],[-80,474],[-36,478]], NL, { shade: NS, line: 4.5, dry: 0 })
}
// left arm holds the clipboard flat against the chest
L.armL = () => {
  shape([[-58,746],[-102,734],[-148,646],[-178,546],[-156,502],[-70,500],[-66,556],[-114,566],[-96,640],[-54,690]], N, { shade: NS, line: 7, dry: 6, shift: [-12,10], cloth: 'wool' }); sleeveFolds([-76,716], [-146,566], [-90,526], 54, NS, 1, { bare: 1 })
  FINISH('sleeve') // before the clipboard, which comes near the shoulder
  g.save(); g.translate(-48, -22); g.rotate(.12); g.translate(8, -4)
  shape([[-70,696],[66,684],[56,494],[-88,504]], '#c08a52', { shade: '#875a34', line: 6, dry: 8, grain: -1.5 }); shape([[-58,678],[54,668],[44,508],[-74,516]], SH, { shade: '#d6c4a4', line: 4, dry: 0, shift: [-6,4] })
  // the boxes, all ticked. The last one is drawn by hand
  for (let i = 0; i < 6; i++) { const y = 648 - i * 23, x = -46 - i * 2.4; if (i < 5) { shape([[x-6,y+6,1,1],[x+6,y+6,1,1],[x+6,y-6,1,1],[x-6,y-6,1,1]], '#fffaf0', { line: 3.4, dry: 0, blots: 0, inset: 0, wob: .4 }); stroke([[x-4,y+1,.6],[x-1,y-4,1],[x+8,y+9,.5]], 3.4, '#3a4b80') } stroke([[x+18,y,.8],[x+44,y-2,1],[x+70+(i%3)*8,y-4,.6]], 4, '#8d8090', { wob: .7 }) }
  ringOf(-56, 534, 11, 10, 4, RE)
  shape([[-34,706],[28,700],[24,676],[-30,682]], '#c9c0b0', { shade: '#857c80', line: 5, dry: 0 }); dot(-3, 695, 6, 6, '#6a6270'); g.restore()
  handAt('rest', -104, 520, .1, .82, 1, SK, SKS); shape([[-124,548],[-98,544],[-100,498],[-126,500]], SH, { shade: '#cbb8a4', line: 4.5, dry: 0 })
}
// right arm raised with a pen, waiting to write
L.armR = () => {
  handAt('grip', 66, 622, 2.95, .74, -1, SK, SKS)
  shape([[56,746],[102,734],[140,650],[162,586],[138,554],[72,594],[78,646],[98,640],[82,680],[56,694]], N, { shade: NS, line: 7, dry: 6, shift: [-12,10], cloth: 'wool' }); sleeveFolds([78,716], [130,604], [88,622], 50, NS, -1, { bare: 1 })
  FINISH('sleeveR'); shape([[64,598],[82,588],[98,638],[74,650]], SH, { shade: '#cbb8a4', line: 4.5, dry: 0 })
  // on top: behind a sleeve that melts it would shine through
  rod(12, 586, 58, 704, 11, '#b8473a'); rod(52, 688, 60, 708, 13, '#e3b558'); shape([[6,590],[18,585],[4,566,1,1]], '#e3b558', { line: 3.4, dry: 0, blots: 0, inset: 0 })
}
// the same arm, hanging: shown as soon as the folded one goes somewhere (src/game/cast/rigs.ts, `open`)
L.armR_open = () => {
  handAt('grip', 150, 500, -1.5, .74, -1, SK, SKS)
  rod(120, 438, 206, 470, 11, '#b8473a'); rod(192, 465, 210, 472, 13, '#e3b558'); shape([[121,444],[123,433],[102,431,1,1]], '#e3b558', { line: 3.4, dry: 0, blots: 0, inset: 0 })
  shape([[56,746],[102,734],[142,650],[166,570],[180,506],[124,494],[108,566],[86,630],[56,690]], N, { shade: NS, line: 7, dry: 6, shift: [-12,10], cloth: 'wool' }); sleeveFolds([78,716], [132,600], [152,506], 54, NS, -1)
  shape([[126,512],[176,522],[180,496],[128,486]], SH, { shade: '#cbb8a4', line: 4.5, dry: 0 })
}
L.back = () => hairOf([[-96,930],[-60,974],[0,986],[62,974],[98,930],[118,772,1,1],[60,764],[-60,764],[-116,770,1,1]], HA, () => -1.57, { shade: HAS, light: '#474062', len: 130, wide: 8, line: 7, ends: 0 })
L.head = () => {
  skinOf([[-20,800],[20,800],[20,756],[0,746],[-20,756]], SK, SKS, { line: 4.5 })
  // small and square, chin level
  skinOf([[-92,890],[-60,940],[0,948],[60,940],[92,890],[92,820],[70,774],[30,756],[0,753],[-30,756],[-70,774],[-92,820]], SK, SKS, { line: 5.5 })
  facePlanes({ l: -92, r: 92, top: 864, chin: 755, eyes: [[-42,832],[43,832]], nose: [0,810], mouth: [0,780] }, SK, SKS, .35)
  cheeks([[-56,804,26,18],[58,804,26,18]], .52)
}
L.front = () => {
  // the fringe: ruled with a straight edge. One hair has resigned
  const f = [[-98,772,1,1],[-108,860],[-104,930],[-66,980],[0,996],[68,980],[106,930],[110,860],[100,772,1,1],[82,774,1,1],[84,868,1,1],[0,870,1,1],[-82,868,1,1],[-80,774,1,1]]
  hairOf(f, HA, (x) => -1.57 + (x > 0 ? -1 : 1) * Math.max(0, 1 - Math.abs(x) / 30) * .02, { shade: HAS, light: '#514a6c', len: 110, wide: 7, line: 7, ends: 0 })
  stroke([[-74,938,.2],[-44,956,1],[-10,964,.2]], 6, '#776f95')
  stroke([[40,980,1],[62,998,.8],[90,1000,.2]], 6, HA, { in: .04, out: .6 })
}
const EYE = [[-42, 832, -1], [43, 832, 1]]
const brows = (d = 0) => { stroke([[-22,853+d,.9],[-42,859+d,1],[-68,857+d,.6]], 7, HA); stroke([[22,853+d,.9],[43,859+d,1],[69,857+d,.6]], 7, HA) }
const nose = () => noseOf([[-7,832],[7,832],[13,814],[8,804],[0,801],[-8,804],[-13,814]], '#ee9a80', [[-11,810,.3],[0,801,1],[12,810,.3]], 4)
// narrow and very awake
L.eyesOpen = () => { brows(); nose(); for (const [x, y, s] of EYE) { eye(x, y, 10, 11, '#4a5686'); stroke([[x-s*18,y+7,.7],[x,y+9,1],[x+s*21,y+10,.7]], 7); stroke([[x+s*16,y+9,1],[x+s*26,y+15,.15]], 4.5) } }
L.eyesClosed = () => { brows(-3); nose(); for (const [x, y, s] of EYE) { shut_(x, y, 17, -5, s, 7); stroke([[x+s*15,y-1,1],[x+s*25,y+3,.15]], 4) } }
L.mouthShut = () => { stroke([[-15,779,.6],[0,782,1],[15,778,.5]], 5.5, '#8a3a40'); stroke([[-5,768,.2],[0,766,.8],[6,768,.2]], 3, '#cf9480') }
L.mouthOpen = () => shape([[-13,788],[0,791],[14,787],[11,771],[0,765],[-10,771]], '#6e2b34', { line: 4.5, dry: 0, blots: 0, inset: 0, inside: () => dot(1, 768, 9, 5, '#d07468') })
