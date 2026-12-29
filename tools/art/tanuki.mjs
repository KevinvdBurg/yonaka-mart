// Draws the ink tanuki as cut-out layers, twice each (the line "boils" at runtime),
// packs them into atlases and writes previews.  Run: node tools/art/tanuki.mjs
// The brush is the one of the whole cast (tools/game/cast/kit). To try something first: KIT=<folder> OUT=<folder> node tools/art/tanuki.mjs
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync } from 'node:fs'

// ---------------------------------------------------------------- everything below runs in the page
function paint() {
  const S = 2 // texels per design unit; 700 units = 1 m, so 1400 texels per metre
  const W = 1500, H = 1150, CX = 800, CY = 1050 // design window; y points up
  const INK = '#33202a'
  const C = {
    fur: '#8d6544', furShade: '#5f4033', furDark: '#3d2b29', cream: '#e6d2a8', creamShade: '#bf9a78',
    coat: '#34467a', coatShade: '#232c55', wave: '#a9bfc9', sash: '#c4462e', sashShade: '#8d2c2a',
    straw: '#c9a257', strawShade: '#8f6c3c', leaf: '#6e8a43', leafShade: '#45612f', leaf2: '#8b9a47', mouth: '#4a1f27', tongue: '#b8564f',
  }
  let base = Math.random, jit = Math.random
  const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const r = (a, b) => a + base() * (b - a)
  const j = (a) => (jit() - 0.5) * 2 * a
  let g // current context

  /** Catmull-Rom through points [x, y, pressure?, sharp?]. */
  function curve(pts, closed, step = 3) {
    const n = pts.length, out = []
    const at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p1 = at(i), p2 = at(i + 1), p0 = p1[3] ? p1 : at(i - 1), p3 = p2[3] ? p2 : at(i + 2)
      const m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t
        const f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)
        out.push([f(0), f(1), (p1[2] ?? 1) * (1 - t) + (p2[2] ?? 1) * t])
      }
    }
    if (!closed) out.push([...pts[n - 1].slice(0, 2), pts[n - 1][2] ?? 1])
    return out
  }
  const trace = (s) => { g.beginPath(); s.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath() }
  const wob = (pts, a) => pts.map((p) => [p[0] + j(a), p[1] + j(a), p[2], p[3]])

  /** The brush: a filled outline, fat where pressed, pointed at both ends, slightly ragged. */
  function stroke(pts, w, color = INK, o = {}) {
    const s = curve(wob(pts, o.wob ?? 1.6), false, 2.5)
    if (s.length < 2) return
    const len = [0]
    for (let i = 1; i < s.length; i++) len.push(len[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]))
    const L = len[len.length - 1] || 1, A = [], B = [], ph = jit() * 9, k = 1 + j(0.1)
    for (let i = 0; i < s.length; i++) {
      const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)]
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const d = Math.hypot(nx, ny) || 1; nx /= d; ny /= d
      const u = len[i] / L
      const taper = Math.min(1, Math.pow(u / (o.in ?? 0.22) + 0.04, 0.7), Math.pow((1 - u) / (o.out ?? 0.35) + 0.02, 0.8))
      const rough = 1 + Math.sin(len[i] * 0.11 + ph) * 0.09 + (jit() - 0.5) * 0.22
      const h = Math.max(0.15, (w * k * s[i][2] * taper * rough) / 2)
      A.push([s[i][0] + nx * h, s[i][1] + ny * h]); B.push([s[i][0] - nx * h, s[i][1] - ny * h])
    }
    g.fillStyle = color; trace(A.concat(B.reverse())); g.fill()
  }

  /** Ink line around a closed outline: a few separate strokes that overshoot, heavier underneath. */
  function ink(pts, w, o = {}) {
    const s = curve(pts, true, 9)
    const n = s.length
    let area = 0
    for (let i = 0; i < n; i++) area += s[i][0] * s[(i + 1) % n][1] - s[(i + 1) % n][0] * s[i][1]
    const sign = area > 0 ? 1 : -1
    let i = Math.floor(base() * n), done = 0
    while (done < n) {
      const m = Math.min(n - done + 3, Math.floor(r(14, 34)))
      const seg = []
      for (let k = -1; k <= m + 1; k += 2) {
        const p = s[(i + k + n * 2) % n], a = s[(i + k - 1 + n * 2) % n], b = s[(i + k + 1 + n * 2) % n]
        const nx = (b[1] - a[1]) * sign, ny = -(b[0] - a[0]) * sign, d = Math.hypot(nx, ny) || 1
        const heavy = 0.9 + 1.1 * Math.max(0, (nx * 0.55 - ny * 0.83) / d) - 0.5 * Math.max(0, (-nx * 0.55 + ny * 0.83) / d)
        seg.push([p[0], p[1], heavy * (0.45 + 0.85 * Math.sin(Math.max(0, Math.min(1, k / m)) * Math.PI))])
      }
      stroke(seg, w * r(0.75, 1.25), o.color ?? INK, { in: 0.16, out: 0.34 })
      // a second, hair-thin pass that misses the first: the brush going back over
      if (base() < 0.4) { const off = r(4, 8) * (base() < 0.5 ? -1 : 1); stroke(seg.map((q) => [q[0] + off * 0.7, q[1] + off * 0.6, q[2]]), w * 0.22, o.color ?? INK, { in: 0.3, out: 0.5 }) }
      i += m; done += m
    }
  }

  function dry(box, angle, color, count, alpha, len = 60, w = 1.6) {
    g.save(); g.globalAlpha = alpha
    for (let i = 0; i < count; i++) {
      const x = r(box[0], box[2]), y = r(box[1], box[3]), a = angle + r(-0.25, 0.25), l = r(0.4, 1) * len
      stroke([[x, y, 0.6], [x + Math.cos(a) * l * 0.5 + r(-4, 4), y + Math.sin(a) * l * 0.5 + r(-4, 4), 1], [x + Math.cos(a) * l, y + Math.sin(a) * l, 0.3]], w * r(0.6, 1.8), color, { wob: 0.8 })
    }
    g.restore()
  }

  const bbox = (s) => s.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [1e9, 1e9, -1e9, -1e9])
  const tint = (hex, t) => '#' + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)).toString(16).padStart(2, '0') }).join('')

  /** One painted shape: paper tint, flat wash short of the line, shade, texture, ink. */
  function shape(pts, color, o = {}) {
    const p = wob(pts, o.wob ?? 1.4), s = curve(p, true)
    const b = bbox(s), mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2
    trace(s); g.fillStyle = o.line === 0 ? color : tint(color, 0.2); g.fill()
    g.save(); g.clip()
    // wash: the same outline pulled in a little, unevenly
    const inset = o.inset ?? 6
    trace(s.map((q, i) => {
      const dx = q[0] - mx, dy = q[1] - my, d = Math.hypot(dx, dy) || 1
      const k = Math.max(0, inset * (0.45 + 0.8 * Math.sin(i * 0.09 + base() * 0.3)))
      return [q[0] - (dx / d) * k, q[1] - (dy / d) * k]
    })); g.fillStyle = color; g.fill()
    // blotches, so no wash is perfectly flat
    for (let i = 0; i < (o.blots ?? 14); i++) {
      const x = r(b[0], b[2]), y = r(b[1], b[3]), rad = r(14, 60)
      const gr = g.createRadialGradient(x, y, 0, x, y, rad)
      const c = base() < 0.5 ? tint(color, -0.28) : tint(color, 0.25)
      gr.addColorStop(0, c + '38'); gr.addColorStop(0.8, c + '24'); gr.addColorStop(1, c + '00')
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    // shade: whatever the shifted outline no longer covers (lower right)
    if (o.shade) {
      const [dx, dy] = o.shift ?? [-28, 24]
      g.save(); g.globalAlpha = 0.72; g.fillStyle = o.shade
      g.beginPath(); g.rect(b[0] - 80, b[1] - 80, b[2] - b[0] + 160, b[3] - b[1] + 160)
      s.forEach((q, i) => { const x = q[0] + dx + Math.sin(i * 0.13) * 5, y = q[1] + dy + Math.cos(i * 0.11) * 5; i ? g.lineTo(x, y) : g.moveTo(x, y) })
      g.closePath(); g.fill('evenodd'); g.restore()
    }
    o.inside?.(b)
    const specks = Math.min(2600, ((b[2] - b[0]) * (b[3] - b[1])) / 70)
    for (let i = 0; o.dry !== 0 && i < specks; i++) { g.fillStyle = base() < 0.55 ? '#2a15201c' : '#fff3d41a'; g.beginPath(); g.ellipse(r(b[0], b[2]), r(b[1], b[3]), r(0.5, 2.2), r(0.4, 1.3), r(0, 3), 0, 6.3); g.fill() }
    dry(b, o.grain ?? -1.1, tint(color, -0.35), o.dry ?? 26, 0.33, 55, 1.5)
    dry(b, o.grain ?? -1.1, tint(color, 0.45), (o.dry ?? 26) / 2, 0.3, 40, 1.3)
    g.restore()
    if (o.line !== 0) ink(p, o.line ?? 9)
  }

  /** Tufts that break a smooth edge: pointed strokes leaving the outline. */
  function tufts(pts, count, len, w, color = INK, from = 0, to = 1) {
    const s = curve(pts, true, 6), n = s.length
    let area = 0
    for (let i = 0; i < n; i++) area += s[i][0] * s[(i + 1) % n][1] - s[(i + 1) % n][0] * s[i][1]
    const sign = area > 0 ? 1 : -1
    for (let c = 0; c < count; c++) {
      const i = Math.floor((from + base() * (to - from)) * n) % n
      const a = s[(i - 1 + n) % n], b = s[(i + 1) % n]
      let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d
      const nx = ty * sign, ny = -tx * sign, l = r(0.5, 1.2) * len
      const x = s[i][0], y = s[i][1]
      stroke([[x - nx * 4 - tx * 6, y - ny * 4 - ty * 6, 1], [x + nx * l * 0.45 + tx * l * 0.35, y + ny * l * 0.45 + ty * l * 0.35, 0.7], [x + nx * l * 0.7 + tx * l * 0.95, y + ny * l * 0.7 + ty * l * 0.95, 0.2]], w, color, { in: 0.05, out: 0.6 })
    }
  }
  const fur = (list, w, color) => list.forEach(([x, y, dx, dy]) => {
    for (let i = 0; i < 3; i++) {
      const ox = x + r(-14, 14), oy = y + r(-12, 12), k = r(0.6, 1.1)
      stroke([[ox, oy, 1], [ox + dx * 0.5 * k + r(-4, 4), oy + dy * 0.5 * k + r(-4, 4), 0.8], [ox + dx * k, oy + dy * k, 0.2]], w * r(0.7, 1.2), color, { in: 0.1, out: 0.6 })
    }
  })
  const dot = (x, y, rx, ry, color, rot = 0) => shape(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283; const u = Math.cos(a) * rx * r(0.9, 1.1), v = Math.sin(a) * ry * r(0.9, 1.1); return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)] }), color, { line: 0, blots: 0, dry: 0, inset: 0 })
  const mirror = (pts) => pts.map((p) => [-p[0], p[1], p[2], p[3]]).reverse()

  // ------------------------------------------------------------ the character
  /*KIT*/
  WOVEN = false
  const L = {}

  L.tail = () => {
    const spine = [[-110, 205, 55], [-240, 175, 80], [-380, 190, 112], [-495, 275, 132], [-548, 400, 122], [-530, 510, 92], [-468, 578, 52], [-400, 590, 6]]
    const at = (u) => {
      const f = u * (spine.length - 1), i = Math.min(spine.length - 2, Math.floor(f)), t = f - i
      const p = (a) => spine[i][a] * (1 - t) + spine[i + 1][a] * t
      const dx = spine[i + 1][0] - spine[i][0], dy = spine[i + 1][1] - spine[i][1], d = Math.hypot(dx, dy)
      return { x: p(0), y: p(1), w: p(2), tx: dx / d, ty: dy / d }
    }
    const side = (u, k) => { const a = at(u); return [a.x - a.ty * a.w * k, a.y + a.tx * a.w * k] }
    const t = []
    for (let i = 0; i <= 7; i++) t.push(side(i / 7, 1))
    for (let i = 6; i >= 0; i--) t.push(side(i / 7, -1))
    shape(t, '#a07a4e', {
      shade: C.furShade, shift: [26, 40], line: 11, dry: 0,
      inside: (q) => {
        const near = (x, y) => { let best = 0, d = 1e9; for (let i = 0; i <= 60; i++) { const a = at(i / 60), e = Math.hypot(a.x - x, a.y - y); if (e < d) { d = e; best = i / 60 } } return best }
        pelt(q, (x, y) => { const u = near(x, y); return [[0.2, 0.32], [0.43, 0.56], [0.66, 0.78], [0.88, 1.1]].some(([a, b]) => u > a && u < b) ? '#4a322d' : '#b08655' }, (x, y) => { const a = at(Math.min(0.98, near(x, y))); return Math.atan2(a.ty, a.tx) }, { size: 44, lit: (x, y) => 0.45 + (y - 330) * 0.0022 - (x + 380) * 0.0012 })
      },
    })
    tufts(t, 46, 30, 8, '#4a322d')
  }

  const leg = (m) => {
    const M = (p) => (m ? mirror(p) : p).map((q) => [q[0] + (m ? 14 : -14), q[1], q[2], q[3]])
    const l = M([[-200, 235], [-85, 230], [-78, 130], [-88, 70], [-75, 30], [-90, 6], [-150, -2], [-225, 2], [-262, 14, 1, 1], [-238, 36], [-205, 62], [-214, 140]])
    shape(l, C.furDark, { shade: '#231a22', line: 10, dry: 0, inside: (q) => pelt(q, '#46302c', () => (m ? -1.8 : -1.35), { size: 30, dark: '#281a22', light: '#80563f' }) })
    const s = m ? -1 : 1
    g.save(); g.translate(m ? 14 : -14, 0)
    for (const x of [-238, -205, -170]) stroke([[s * x, 6, 0.4], [s * (x + 6), 20, 1], [s * (x + 14), 34, 0.3]], 7)
    for (const x of [-252, -222, -190]) stroke([[s * x, 10, 1], [s * (x - 12), 2, 0.2]], 8)
    fur([[s * -190, 150, s * -16, -34], [s * -110, 110, s * -6, -36]], 5, '#8d6544')
    g.restore()
  }
  L.legL = () => leg(false)
  L.legR = () => leg(true)

  L.body = () => {
    const b = [[-135, 545], [0, 565], [138, 545], [182, 470], [222, 370], [262, 260], [232, 180], [150, 135], [45, 128], [0, 172, 1, 1], [-48, 128], [-150, 135], [-236, 185], [-264, 260], [-220, 372], [-180, 472]]
    shape(b, C.fur, { shade: C.furShade, line: 11, dry: 0, inside: (q) => pelt(q, C.fur, (x) => -1.57 + x * -0.0016, { size: 40 }) })
    tufts(b, 30, 24, 8, INK, 0.5, 0.95)
    const belly = [[-70, 468], [0, 450], [74, 470], [150, 400], [196, 300], [186, 215], [120, 160], [0, 154], [-122, 160], [-192, 218], [-198, 302], [-148, 402]]
    shape(belly, C.cream, { skin: true, line: 0, inset: 0, inside: (q) => { pelt(q, C.cream, (x, y) => -1.57 + x * 0.0035, { size: 46, part: 0.16, root: 0.5, dark: '#cfa57c', light: '#fff3d2', lit: (x, y) => 0.62 - x * 0.0022 + (y - 330) * 0.0022 }) } })
    // broken contour: the belly is drawn with a few loose strokes, never closed
    stroke([[-158, 396, 0.3], [-196, 310, 1], [-190, 225, 1], [-130, 170, 0.5]], 8)
    stroke([[192, 318, 0.3], [196, 236, 1.2], [140, 172, 1], [40, 154, 0.2]], 10)
    stroke([[-74, 466, 0.2], [-30, 448, 1], [6, 462, 0.2]], 6)
    stroke([[6, 450, 0.2], [44, 448, 1], [80, 470, 0.2]], 6)
    onto(() => { soft(-50, 350, 110, 80, '#fff0cc', 0.6); soft(90, 190, 110, 60, '#c9825a', 0.3) })
    fur([[-90, 330, -5, -22], [70, 360, 6, -22], [-20, 380, 0, -22], [110, 280, 8, -22], [-130, 270, -8, -22]], 3.2, '#b98d66')
    // navel: one curl of the brush, well clear of the sash
    stroke([[12, 196, 0.3], [-6, 206, 0.8], [-18, 192, 1], [-6, 174, 1.1], [20, 176, 0.9], [28, 196, 0.4]], 9)
    fur([[-120, 420, -16, -28], [130, 418, 18, -28], [-30, 440, -4, -24], [40, 438, 6, -24]], 4.5, '#8a6650')
  }

  const wave = (x0, y0, x1, y1) => {
    const R = 34
    for (let row = 0, y = y0; y < y1; y += R * 0.62, row++)
      for (let x = x0 + (row % 2) * R; x < x1; x += R * 2)
        for (const k of [1, 0.62]) stroke([[x - R * k, y, 0.3], [x - R * 0.7 * k, y + R * 0.7 * k, 1], [x, y + R * k, 1], [x + R * 0.7 * k, y + R * 0.7 * k, 0.9], [x + R * k, y, 0.2]], 5.5, C.wave, { wob: 1, in: 0.1, out: 0.2 })
  }

  L.coatBack = () => {
    const c = [[-150, 560], [0, 575], [150, 560], [215, 480], [262, 350], [330, 190], [352, 120, 1, 1], [270, 138], [185, 105, 1, 1], [100, 210], [0, 240], [-100, 210], [-190, 100, 1, 1], [-265, 135], [-345, 112, 1, 1], [-322, 195], [-262, 350], [-215, 482]]
    shape(c, C.coatShade, { cloth: 'cotton', shade: '#171c38', line: 10, grain: -1.5, inside: () => { g.globalAlpha = 0.35; wave(-340, 110, 340, 175); g.globalAlpha = 1 } })
  }

  L.coatFront = () => {
    const panel = [[-78, 556], [-140, 556], [-196, 505], [-240, 420], [-285, 300], [-318, 185], [-328, 150, 1, 1], [-255, 163], [-180, 140, 1, 1], [-178, 250], [-166, 360], [-128, 470]]
    for (const s of [1, -1]) {
      const p = s > 0 ? panel : mirror(panel).map((q) => [q[0], q[1] - (q[1] < 200 ? 14 : 0), q[2], q[3]])
      shape(p, C.coat, {
        cloth: 'cotton',
        shade: C.coatShade, line: 10, grain: -1.45,
        inside: () => {
          wave(-340, 135, 340, 232)
          stroke([[s * -340, 244, 0.5], [s * -250, 252, 1], [s * -160, 240, 0.6]], 6, C.wave)
        },
      })
      // collar band
      const band = [[s * -74, 560], [s * -122, 560], [s * -176, 466], [s * -206, 360], [s * -214, 250], [s * -218, 150], [s * -180, 140], [s * -178, 250], [s * -170, 360], [s * -134, 462]]
      shape(band, '#241f36', { line: 8, dry: 8, grain: -1.55 })
      // folds
      stroke([[s * -224, 430, 0.2], [s * -244, 350, 1], [s * -250, 290, 0.2]], 9)
      stroke([[s * -266, 290, 0.2], [s * -292, 225, 1], [s * -296, 190, 0.3]], 7)
      fold([[s * -210, 470, 0.2], [s * -236, 390, 1], [s * -262, 300, 0.2]], 18, '#1b2146', s); fold([[s * -240, 330, 0.2], [s * -262, 270, 1], [s * -270, 200, 0.3]], 16, '#1b2146', s)
    }
    // an old coat, looked after
    patch([[-286, 330], [-246, 338], [-240, 292], [-280, 284]], '#8a6a86')
    stitch([[126, 540], [186, 430], [208, 330], [216, 180]], '#a9bfc9', 8, 9, 3)
  }

  L.sash = () => {
    const b = [[-232, 312], [-120, 282], [0, 270], [120, 284], [232, 318], [238, 262], [130, 226], [0, 212], [-125, 224], [-236, 256]]
    shape(b, C.sash, { cloth: 'cotton', shade: C.sashShade, shift: [-8, 20], line: 9, grain: 0.05, dry: 20 })
    // tonight's money
    g.save(); g.translate(-96, 262); g.rotate(0.5); shape([[0, -10, 1, 1], [-22, 26], [-16, 66], [8, 96, 1, 1], [26, 62], [24, 22]], '#8b9a47', { shade: '#556b30', line: 6, dry: 4, blots: 3 }); stroke([[2, 0, 1], [2, 50, 1], [7, 86, 0.2]], 4, '#45612f'); g.restore()
    shape([[-150, 286], [-60, 268], [-56, 232], [-150, 246]], C.sash, { shade: C.sashShade, line: 0, dry: 6, inset: 2 })
    stroke([[-225, 290, 0.2], [-90, 250, 1], [40, 242, 0.8], [160, 262, 0.2]], 5, C.sashShade)
    stroke([[-200, 270, 0.2], [-80, 232, 1], [20, 232, 0.2]], 4, INK)
    shape([[108, 250], [132, 224], [118, 150], [96, 108, 1, 1], [142, 126], [168, 112, 1, 1], [172, 180], [170, 236]], C.sash, { shade: C.sashShade, line: 8, dry: 8, grain: -1.5 })
    shape([[152, 248], [190, 240], [222, 172], [236, 130, 1, 1], [200, 142], [182, 128, 1, 1], [166, 190]], C.sashShade, { line: 8, dry: 8 })
    shape([[100, 278], [140, 300], [182, 280], [186, 238], [146, 214], [106, 234]], C.sash, { shade: C.sashShade, line: 9, dry: 6 })
    stroke([[112, 270, 0.3], [146, 256, 1], [176, 232, 0.3]], 7)
  }

  L.head = () => {
    const h = [[-150, 800], [0, 822], [150, 802], [202, 748], [216, 698], [296, 660, 1, 1], [242, 645], [285, 592, 1, 1], [215, 590], [228, 548, 1, 1], [165, 548], [88, 508], [0, 497], [-90, 506], [-165, 543], [-222, 540, 1, 1], [-212, 585], [-288, 588, 1, 1], [-242, 638], [-294, 668, 1, 1], [-214, 698], [-200, 750]]
    shape(h, C.fur, { shade: C.furShade, shift: [-24, 20], line: 11, dry: 0, inside: (q) => pelt(q, C.fur, (x, y) => (y > 720 ? 1.57 - x * 0.006 : x < 0 ? 3.5 - (y - 640) * 0.006 : -0.36 + (y - 640) * 0.006), { size: 36 }) })
    tufts(h, 16, 30, 9, INK, 0.18, 0.4); tufts(h, 16, 30, 9, INK, 0.66, 0.86)
    // cream cheeks and brow flecks
    for (const s of [-1, 1]) {
      const cheek = [[s * 100, 640], [s * 196, 650], [s * 270, 648, 1, 1], [s * 214, 626], [s * 252, 594, 1, 1], [s * 188, 588], [s * 170, 556], [s * 96, 540], [s * 60, 590]]
      shape(s > 0 ? cheek : cheek.slice().reverse(), C.cream, { skin: true, line: 0, inset: 0, inside: (q) => pelt(q, C.cream, () => (s > 0 ? -0.35 : 3.5), { size: 30, dark: '#c79a70', light: '#fff0cc', lit: () => (s > 0 ? 0.35 : 0.7) }) })
      tufts(s > 0 ? cheek : cheek.slice().reverse(), 9, 22, 6, C.cream)
    }
    // dark mask: two slanted patches, not alike
    const maskL = [[-30, 690], [-44, 732], [-92, 750], [-150, 732], [-190, 688], [-228, 628, 1, 1], [-176, 640], [-128, 622], [-70, 632], [-40, 655]]
    const maskR = [[26, 694], [44, 746], [100, 772], [162, 750], [196, 700], [238, 636, 1, 1], [184, 648], [140, 624], [78, 628], [38, 654]]
    for (const m of [maskL, maskR]) { shape(m, C.furDark, { line: 0, inset: 0, dry: 0, inside: (q) => pelt(q, '#47312d', (x) => (m === maskL ? 3.7 : -0.55), { size: 26, dark: '#2a1a22', light: '#7a5240', lit: (x, y) => (m === maskL ? 0.45 : 0.25) + (y - 690) * 0.003 }) }); tufts(m, 14, 20, 6.5, C.furDark) }
    onto(() => { blush(-190, 600, 60, 40, '#d9643c', 0.34); blush(196, 604, 60, 40, '#d9643c', 0.34); soft(-60, 776, 120, 46, '#e0a868', 0.4) })
    // blaze up the middle
    shape([[-22, 660], [-16, 720], [-26, 770], [4, 748], [24, 790], [22, 725], [28, 660]], C.cream, { line: 0, dry: 6, inset: 5 })
    // muzzle
    const mz = [[0, 672], [46, 662], [92, 628], [150, 606], [146, 558], [80, 522], [0, 512], [-80, 524], [-140, 556], [-146, 600], [-92, 624], [-46, 660]]
    shape(mz, C.cream, { shade: C.creamShade, shift: [-18, 22], line: 0, inset: 8, dry: 10, grain: -0.1 })
    stroke([[40, 664, 0.2], [88, 630, 1], [150, 610, 0.3]], 7)
    stroke([[-44, 662, 0.2], [-88, 628, 1], [-146, 603, 0.3]], 7)
    // nose
    shape([[-38, 650], [0, 662], [40, 650], [36, 628], [8, 606], [-10, 606], [-34, 626]], '#2a1c24', { line: 7, dry: 6, blots: 3 })
    dot(-14, 646, 13, 6, '#cbb9b4', 0.3)
    stroke([[0, 606, 1], [2, 588, 0.8], [1, 574, 0.3]], 7)
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke([[s * (104 + i * 6), 604 - i * 16, 1], [s * 200, 608 - i * 26, 0.6], [s * (290 + i * 4), 596 - i * 40, 0.15]], 3.6, INK, { in: 0.05, out: 0.7 })
    fur([[-140, 778, -22, 16], [128, 782, 24, 14], [-210, 720, -34, -10], [214, 722, 34, -8], [-30, 800, -8, 18]], 6, INK)
  }

  const ear = (s) => {
    const e = [[-60, -22], [-64, 28], [-38, 64], [6, 80], [46, 74], [66, 38], [66, -2], [46, -30], [0, -42]].map((p) => [s * (236 + p[0]), 748 + p[1] + p[0] * 0.35])
    shape(e, C.furDark, { shade: '#241820', line: 11, dry: 12 })
    shape([[-32, 2], [-28, 34], [2, 50], [32, 44], [40, 16], [30, -4], [2, -14]].map((p) => [s * (236 + p[0]), 748 + p[1] + p[0] * 0.35]), '#b97c62', { line: 0, dry: 6, inset: 4 })
    for (const [x, y, dx, dy] of [[-24, 0, 4, 40], [-6, -6, 8, 46], [14, -2, 18, 30]]) stroke([[s * (236 + x), 748 + y, 1], [s * (236 + x + dx * 0.3), 748 + y + dy * 0.6, 0.7], [s * (236 + x + dx), 748 + y + dy, 0.1]], 8, C.cream, { out: 0.7 })
    for (const [x, y, dx, dy] of [[34, 76, 16, 22], [20, 80, 4, 24], [48, 66, 22, 10]]) stroke([[s * (236 + x), 748 + y, 1], [s * (236 + x + dx * 0.5), 748 + y + dy * 0.6, 0.7], [s * (236 + x + dx), 748 + y + dy, 0.1]], 9, INK, { out: 0.7 })
  }
  L.earL = () => ear(-1)
  L.earR = () => ear(1)

  // eyes: the right one is bigger and sits higher, under the raised brow
  const EYES = [[-98, 682, 36, 27, 0.14], [100, 694, 45, 40, 0.1]]
  const eyeShape = ([x, y, rx, ry, a], top = 1) => {
    const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]
    return [P(-rx * 1.12, -4), P(-rx * 0.66, ry * 0.8 * top), P(0, ry * top), P(rx * 0.7, ry * 0.8 * top), P(rx * 1.14, 3), P(rx * 0.66, -ry * 0.6), P(0, -ry * 0.64), P(-rx * 0.68, -ry * 0.62)]
  }
  const lid = (e, top, w) => { const s = eyeShape(e, top); stroke([[s[0][0] - 12, s[0][1] - 8, 0.5], s[0], s[1], s[2], s[3], s[4], [s[4][0] + 12, s[4][1] + 10, 0.3]], w, INK, { in: 0.15, out: 0.2 }) }
  const OPEN = [0.5, 0.95]
  L.eyesOpen = () => EYES.forEach((e, i) => {
    shape(eyeShape(e, OPEN[i]), '#f4d57a', { line: 0, inset: 1, dry: 0, blots: 3, shade: '#c48f3e', shift: [-4, -12] })
    ink(eyeShape(e, OPEN[i]), 4.5); lid(e, OPEN[i] + 0.04, 15)
    g.save(); trace(curve(eyeShape(e, OPEN[i]), true)); g.clip(); soft(e[0], e[1] - e[3] * 0.5, e[2] * 0.9, e[3] * 0.6, '#fff2b0', 0.75); soft(e[0], e[1] + e[3] * 0.8, e[2] * 1.2, e[3] * 0.5, '#8a4f1e', 0.6); g.restore(); lid(e, OPEN[i] + 0.04, 13)
    if (!i) lid(e, 1.15, 5)
    stroke([[e[0] - e[2], e[1] - e[3] - 6, 0.2], [e[0], e[1] - e[3] - 2, 1], [e[0] + e[2], e[1] - e[3] + 4, 0.2]], 5)
  })
  L.eyesHalf = () => EYES.forEach((e, i) => {
    const t = i ? 0.25 : 0.05
    shape(eyeShape(e, t), '#e8c773', { line: 0, inset: 1, dry: 0, blots: 3 })
    ink(eyeShape(e, t), 4.5); lid(e, t, 15)
    lid(e, 1.12, 5)
  })
  L.eyesClosed = () => EYES.forEach(([x, y, rx]) => {
    stroke([[x - rx * 1.25, y - 12, 0.5], [x - rx * 0.5, y + 12, 1], [x + rx * 0.2, y + 18, 1.1], [x + rx * 1.3, y - 8, 0.4]], 19, INK)
    stroke([[x - rx * 1.1, y + 4, 0.3], [x, y + 33, 1], [x + rx * 1.1, y + 10, 0.2]], 5, C.cream)
    stroke([[x + rx * 1.05, y - 3, 1], [x + rx * 1.45, y - 20, 0.2]], 7)
  })
  L.pupils = () => EYES.forEach(([x, y, , ry], i) => {
    const h = ry * (i ? 0.55 : 0.6)
    dot(x + 4, y - (i ? 0 : 4), h * 0.78, i ? h : h * 0.82, '#1d1016')
    dot(x - h * 0.18, y + h * 0.2 - (i ? 0 : 6), h * 0.24, h * 0.24, '#fff4d6')
  })
  L.browL = () => {
    // low and flat: the plotting side
    const b = [[-168, 722], [-118, 735], [-72, 730], [-34, 708, 1, 1], [-70, 718], [-120, 716]]
    shape(b, C.cream, { line: 0, dry: 6, inset: 2 }); tufts(b, 8, 18, 6, C.cream, 0, 0.45)
    stroke([[-170, 722, 0.4], [-116, 737, 1], [-70, 731, 0.8], [-32, 708, 0.3]], 8)
  }
  L.browR = () => {
    // high and arched
    const b = [[36, 744], [70, 784], [122, 800], [190, 784, 1, 1], [128, 778], [82, 762]]
    shape(b, C.cream, { line: 0, dry: 6, inset: 2 }); tufts(b, 9, 18, 6, C.cream, 0, 0.5)
    stroke([[34, 742, 0.3], [68, 786, 1], [122, 804, 1.1], [196, 783, 0.3]], 9)
  }

  L.mouth = () => {
    const up = [[-150, 602, 1, 1], [-100, 574], [-40, 566], [8, 573], [58, 570], [122, 596], [180, 652, 1, 1]]
    const lo = [[142, 560], [78, 520], [-4, 510], [-74, 521], [-124, 556]]
    shape(up.concat(lo), C.mouth, {
      shade: '#2a0f18', shift: [0, -18], line: 0, inset: 2, dry: 0, blots: 6,
      inside: () => {
        shape([[-56, 518], [-20, 544], [14, 532], [56, 548], [92, 530], [20, 498]], C.tongue, { line: 4, dry: 4, inset: 2 })
        stroke([[18, 536, 1], [14, 518, 0.3]], 4)
      },
    })
    const s = curve(up, false, 3), s2 = curve([[-150, 602], ...lo.slice().reverse(), [180, 652]], false, 3)
    const yOn = (c, x) => c.reduce((a, p) => (Math.abs(p[0] - x) < Math.abs(a[0] - x) ? p : a))[1]
    const tooth = (c, x, w, h, dir) => {
      const a = yOn(c, x - w / 2) - 4 * dir, b = yOn(c, x + w / 2) - 4 * dir
      const t = [[x - w / 2, a, 1, 1], [x + w / 2, b, 1, 1], [x + w * 0.4, b + h * dir * 0.8], [x + r(-3, 3), (a + b) / 2 + h * dir], [x - w * 0.42, a + h * dir * 0.7]]
      shape(t, '#eeddb4', { line: 3.6, dry: 0, blots: 2, inset: 1.5, wob: 1 })
    }
    for (const [x, w, h] of [[-122, 20, 14], [-99, 24, 19], [-72, 28, 17], [-45, 22, 33], [-20, 25, 18], [8, 29, 20], [38, 23, 14], [78, 28, 21], [106, 20, 15], [130, 22, 17], [152, 16, 11]]) tooth(s, x, w, h, -1)
    for (const [x, w, h] of [[-80, 24, 17], [-52, 18, 11], [66, 22, 14], [96, 21, 22]]) tooth(s2, x, w, h, 1)
    stroke([[-170, 620, 0.3], [-150, 601, 0.8], [-100, 574, 1], [-40, 566, 0.7], [8, 574, 0.7], [58, 571, 1], [122, 598, 1.1], [180, 652, 0.7], [196, 678, 0.15]], 13, INK, { in: 0.1, out: 0.15 })
    stroke([[-146, 594, 0.3], [-114, 545, 0.9], [-68, 515, 1.1], [-6, 505, 1.35], [72, 515, 1.1], [140, 557, 0.9], [178, 640, 0.3]], 12)
    stroke([[-168, 596, 0.3], [-156, 610, 1], [-154, 628, 0.2]], 8)
    stroke([[170, 672, 0.3], [192, 660, 1.2], [204, 630, 0.2]], 9)
    stroke([[-34, 492, 0.3], [4, 486, 1], [40, 494, 0.2]], 6)
  }

  L.hat = () => {
    g.save(); g.translate(-26, 800); g.rotate(0.15); g.translate(0, -800)
    const h = [[-292, 776, 1, 1], [-205, 846], [-90, 912], [30, 952, 1, 1], [112, 918], [205, 858], [284, 812, 1, 1], [210, 794], [110, 804], [0, 797], [-110, 788], [-205, 766]]
    shape(h, C.straw, {
      shade: C.strawShade, shift: [-44, 14], line: 11, dry: 16, grain: 0.3,
      inside: () => {
        for (let i = 0; i < 46; i++) {
          const x = -300 + i * 13 + r(-6, 6)
          stroke([[30 + r(-8, 8), 950, 0.3], [(x + 30) / 2 + r(-6, 6), 874 + (x > 0 ? 6 : -4), 0.9], [x, 768, 0.6]], r(2.5, 5), i % 3 ? C.strawShade : '#ead28f', { wob: 2 })
        }
        for (const [y, k] of [[838, 0.66], [888, 0.36]]) stroke([[-300 * k, y - 22, 0.3], [-100 * k, y, 1], [120 * k, y + 8, 1], [300 * k, y - 8, 0.3]], 7, '#6d4d2e')
      },
    })
    stroke([[-290, 777, 0.4], [-200, 779, 1], [-60, 801, 1], [90, 815, 0.9], [210, 806, 1], [284, 813, 0.3]], 9)
    for (const [x, y, dx, dy] of [[-280, 772, -34, -12], [-248, 768, -26, -22], [272, 808, 36, 4], [250, 800, 24, -18], [30, 946, 16, 26], [20, 944, -14, 20]]) stroke([[x, y, 1], [x + dx * 0.5, y + dy * 0.5, 0.7], [x + dx, y + dy, 0.15]], 7)
    // the leaf stuck in the hat
    leafShape([128, 862], 0.56, -0.95, C.leaf)
    g.restore()
  }

  /** A broad pointed leaf, stem at `o`, growing along angle (0 = up, positive = anticlockwise). */
  function leafShape(o, k, a, color) {
    const P = (u, v, s) => [o[0] + (u * Math.cos(a) - v * Math.sin(a)) * k, o[1] + (u * Math.sin(a) + v * Math.cos(a)) * k, 1, s]
    stroke([P(0, -34), P(-3, 10), P(2, 50)], 11 * k + 2, '#3d4a26')
    const l = [P(0, 34, 1), P(-30, 62), P(-48, 118), P(-36, 140, 1), P(-48, 180), P(-28, 236), P(12, 296, 1), P(22, 232), P(46, 190), P(36, 152, 1), P(50, 116), P(30, 62)]
    shape(l, color, { shade: C.leafShade, shift: [-20 * k, 8 * k], line: 8 * Math.max(0.8, k), dry: 8, blots: 8, grain: a + 1.57, inset: 4 })
    stroke([P(0, 36), P(-4, 120), P(4, 205), P(10, 272)], 7 * k, '#2f4023', { in: 0.05, out: 0.6 })
    for (const [v, x, y] of [[76, -32, 118], [80, 32, 116], [140, -32, 184], [148, 30, 188], [206, -16, 238], [212, 22, 240]]) stroke([P(0, v), P(x * 0.55, (v + y) / 2 + 6), P(x, y)], 4.5 * k, '#2f4023', { out: 0.6 })
  }
  L.leafA = () => leafShape([0, 0], 1, 0, C.leaf)
  L.leafB = () => leafShape([0, 0], 0.93, 0, '#a3a04c')

  L.fanSleeve = () => {
    const s = [[128, 522], [185, 512], [262, 446], [330, 420], [366, 396, 1, 1], [352, 330], [322, 250, 1, 1], [268, 300], [208, 356], [150, 420]]
    shape(s, C.coat, { cloth: 'cotton', shade: C.coatShade, line: 10, grain: -0.7, inside: () => wave(190, 240, 380, 330) })
    stroke([[180, 470, 0.2], [235, 402, 1], [292, 372, 0.2]], 9)
    stroke([[360, 394, 0.6], [330, 340, 1], [318, 262, 0.7]], 14, '#241f36')
  }
  L.fanArm = () => {
    const a = [[300, 372], [330, 396], [372, 452], [384, 478], [420, 486], [438, 520], [426, 556], [388, 566], [352, 550], [338, 512], [340, 476], [304, 424], [276, 396]]
    shape(a, C.furDark, { shade: '#231a22', line: 10, dry: 0, inside: (q) => pelt(q, '#46302c', () => 0.9, { size: 24, dark: '#281a22', light: '#80563f' }) })
    tufts(a, 10, 20, 7, INK, 0.75, 1)
    fur([[322, 410, 20, 28]], 5, C.fur)
  }
  L.fanThumb = () => {
    // fingers curled across the stems
    for (const [x, y, a] of [[392, 540, 0.1], [398, 514, -0.05], [396, 489, -0.2]]) shape([[x - 34, y - 8], [x - 10, y + 13], [x + 26, y + 11], [x + 38, y - 4], [x + 16, y - 15], [x - 14, y - 14]].map((p) => [p[0], p[1] + (p[0] - x) * a]), C.furDark, { line: 7, dry: 3, blots: 2, inset: 2 })
    stroke([[422, 544, 1], [440, 550, 0.15]], 7); stroke([[428, 518, 1], [447, 518, 0.15]], 7)
  }

  L.armChest = () => {
    const sl = [[-128, 522], [-190, 505], [-262, 430], [-318, 335], [-330, 288, 1, 1], [-262, 290], [-196, 268, 1, 1], [-176, 340], [-138, 420]]
    shape(sl, C.coat, { cloth: 'cotton', shade: C.coatShade, line: 10, grain: -2.2, inside: () => wave(-340, 268, -170, 340) })
    stroke([[-180, 468, 0.2], [-232, 400, 1], [-240, 352, 0.2]], 9)
    stroke([[-324, 292, 0.6], [-262, 298, 1], [-198, 274, 0.6]], 13, '#241f36')
    const f = [[-262, 326], [-206, 356], [-140, 372], [-92, 404], [-66, 424], [-44, 388], [-72, 362], [-132, 318], [-204, 284], [-258, 292]]
    shape(f, C.furDark, { shade: '#231a22', line: 10, dry: 0, inside: (q) => pelt(q, '#46302c', () => 0.35, { size: 24, dark: '#281a22', light: '#80563f' }) })
    tufts(f, 9, 20, 7, INK, 0.6, 0.85)
    fur([[-214, 326, 32, 8], [-160, 340, 28, 14]], 5, C.fur)
    const skin = '#6b4a3c'
    // fingers fanned over the heart, lowest first; the thumb points up
    for (const [x0, y0, x1, y1, w] of [[-52, 392, 14, 380, 15], [-55, 410, 28, 411, 17], [-60, 428, 22, 444, 17], [-70, 440, -2, 474, 16], [-78, 430, -66, 488, 15]]) {
      const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), nx = (-dy / d) * w, ny = (dx / d) * w
      shape([[x0 + nx, y0 + ny], [x0 + dx * 0.6 + nx * 0.8, y0 + dy * 0.6 + ny * 0.8], [x1 + nx * 0.6, y1 + ny * 0.6], [x1 + (dx / d) * 9, y1 + (dy / d) * 9], [x1 - nx * 0.7, y1 - ny * 0.7], [x0 + dx * 0.5 - nx * 0.85, y0 + dy * 0.5 - ny * 0.85], [x0 - nx, y0 - ny]], skin, { line: 6.5, dry: 3, blots: 2, inset: 3, shade: C.furDark, shift: [-5, 9] })
    }
    shape([[-94, 412], [-80, 444], [-52, 450], [-30, 420], [-40, 386], [-70, 378]], skin, { line: 0, dry: 6, inset: 4, shade: C.furDark, shift: [-10, 14] })
    stroke([[-92, 400, 0.2], [-78, 430, 1], [-54, 446, 0.3]], 7)
  }

  /** Lips pressed together, butter would not melt, one tooth giving the game away. */
  L.mouthShut = () => {
    shape([[-60, 548], [0, 560], [66, 556], [48, 520], [0, 508], [-46, 520]], C.cream, { line: 0, inset: 4, dry: 6, shade: C.creamShade, shift: [-10, 14] })
    shape([[46, 562, 1, 1], [72, 570, 1, 1], [64, 536, 1, 1]], '#f0e3bf', { line: 4.5, dry: 0, blots: 0, inset: 1 })
    stroke([[-96, 578, 0.3], [-52, 556, 1], [-10, 566, 0.6], [6, 570, 0.5], [30, 558, 0.9], [78, 568, 1.1], [112, 598, 0.5], [120, 614, 0.2]], 13, INK, { in: 0.1, out: 0.2 })
    stroke([[-108, 590, 0.2], [-94, 576, 1], [-98, 562, 0.2]], 7)
    stroke([[102, 612, 0.3], [122, 600, 1.2], [128, 578, 0.2]], 8)
    stroke([[-30, 528, 0.3], [4, 520, 1], [36, 530, 0.2]], 6)
  }

  L.shadow = () => {
    // drawn standing up; laid flat on the floor by the scene (y here is depth)
    g.save(); g.filter = 'blur(22px)'
    for (let i = 0; i < 34; i++) {
      const x = r(-330, 260), y = r(-60, 60)
      g.globalAlpha = 0.2
      stroke([[x - r(60, 170), y + r(-14, 14), 0.4], [x, y + r(-20, 20), 1], [x + r(60, 170), y + r(-14, 14), 0.3]], r(40, 90), '#1c0f14')
    }
    g.globalAlpha = 0.75
    for (const x of [-170, 170]) stroke([[x - 120, -4, 0.5], [x, 0, 1], [x + 115, 6, 0.5]], 70, '#14090f')
    g.restore()
  }

  // ------------------------------------------------------------ render, trim, pack
  const full = document.createElement('canvas'); full.width = W * S; full.height = H * S
  const fg = full.getContext('2d', { willReadFrequently: true })
  function render(name, variant) {
    fg.setTransform(1, 0, 0, 1, 0, 0); fg.clearRect(0, 0, full.width, full.height)
    fg.setTransform(S, 0, 0, -S, CX * S, CY * S)
    g = fg
    const seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) | 0
    base = rng(seed); jit = rng(seed * 13 + variant * 977 + 1)
    L[name]()
    const d = fg.getImageData(0, 0, full.width, full.height).data
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1
    for (let y = 0; y < full.height; y++) for (let x = 0; x < full.width; x++) if (d[(y * full.width + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    x0 -= 2; y0 -= 2; x1 += 3; y1 += 3
    const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0
    c.getContext('2d').drawImage(full, -x0, -y0)
    wash(c, S, name); return { name, variant, c, w: c.width, h: c.height, ux: x0 / S - CX, uy: CY - y0 / S }
  }

  return function run() {
    const items = []
    for (const name of Object.keys(L)) for (let v = 0; v < (name === 'shadow' ? 1 : 2); v++) items.push(render(name, v))
    // skyline packing, tallest first
    const PAD = 24, MAX = 4096, sheets = []
    for (const it of [...items].sort((a, b) => b.h - a.h || b.w - a.w)) {
      const w = it.w + PAD, h = it.h + PAD
      let best = null
      for (let s = 0; s <= sheets.length && !best; s++) {
        if (s === sheets.length) sheets.push(new Array(MAX / 8).fill(0))
        const sky = sheets[s], cols = Math.ceil(w / 8)
        for (let i = 0; i + cols <= sky.length; i++) {
          let y = 0; for (let k = i; k < i + cols; k++) y = Math.max(y, sky[k])
          if (y + h <= MAX && (!best || y < best.y)) best = { s, i, y, cols }
        }
      }
      for (let k = best.i; k < best.i + best.cols; k++) sheets[best.s][k] = best.y + h
      Object.assign(it, { sheet: best.s, x: best.i * 8 + PAD / 2, y: best.y + PAD / 2 })
    }
    const atlases = sheets.map((sky, s) => {
      const c = document.createElement('canvas'); c.width = MAX; c.height = Math.ceil(Math.max(...sky) / 4) * 4
      for (const it of items) if (it.sheet === s) c.getContext('2d').drawImage(it.c, it.x, it.y)
      return { url: c.toDataURL('image/webp', 0.9), w: c.width, h: c.height }
    })
    const layers = {}
    for (const it of items) (layers[it.name] ??= [])[it.variant] = { a: it.sheet, x: it.x, y: it.y, w: it.w, h: it.h, ux: it.ux, uy: it.uy }

    // previews of the opening pose, assembled the same way the scene does it
    const by = (n) => items.find((i) => i.name === n && i.variant === 0)
    const view = (crop, scale, black) => {
      const c = document.createElement('canvas'); c.width = crop[2] * scale; c.height = crop[3] * scale
      const x = c.getContext('2d')
      x.fillStyle = black ? '#e9dcc0' : '#54382f'; x.fillRect(0, 0, c.width, c.height)
      const put = (n, at) => {
        const it = by(n); x.save()
        x.setTransform(scale, 0, 0, scale, -crop[0] * scale, crop[1] * scale)
        if (at) { x.translate(at[0], -at[1]); x.rotate((-at[2] * Math.PI) / 180) }
        let img = it.c
        if (black) { img = document.createElement('canvas'); img.width = it.w; img.height = it.h; const k = img.getContext('2d'); k.drawImage(it.c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#000'; k.fillRect(0, 0, it.w, it.h) }
        x.drawImage(img, it.ux, -it.uy, it.w / S, it.h / S); x.restore()
      }
      for (const n of ['tail', 'coatBack', 'legL', 'legR', 'body', 'sash', 'coatFront', 'fanSleeve']) put(n)
      FAN.forEach(([n, a, k], i) => put(n, [GRIP[0], GRIP[1], a]))
      for (const n of ['fanArm', 'fanThumb', 'armChest', 'head', 'hat', 'earL', 'earR', 'eyesOpen', 'pupils', 'browL', 'browR', 'mouth']) put(n)
      return c.toDataURL('image/png')
    }
    const previews = {
      silhouette: view([-710, 1040, 1350, 1080], 1, true),
      whole: view([-710, 1040, 1350, 1080], 1, false),
      face: view([-330, 980, 660, 520], 2, false),
    }
    const leaf = (it) => FAN.find(([n]) => n === it.name), rest = ['tail', 'coatBack', 'legL', 'legR', 'body', 'sash', 'coatFront', 'fanSleeve', 'leafA', 'leafB', 'fanArm', 'fanThumb', 'armChest', 'head', 'hat', 'earL', 'earR', 'eyesOpen', 'pupils', 'browL', 'browR', 'mouth']
    const made = forms(items, atlases.map((a) => [a.w, a.h]), S, rest, CX, CY, W, H, (it, f, x, k) => { const at = leaf(it); if (at) { x.translate(GRIP[0] * k, -GRIP[1] * k); x.rotate((-at[1] * Math.PI) / 180) } f() })
    return { relief: reliefs(items, S), forms: made, atlases, layers, previews }
  }
}

const GRIP = [392, 506]
/** Leaves of the fan, back to front: layer, angle in degrees, closed-fan angle. */
const FAN = [['leafB', 48, -16], ['leafA', 18, -20], ['leafB', -12, -24], ['leafA', -44, -28], ['leafB', -78, -32]]

// ---------------------------------------------------------------- node side
const DIR = process.env.KIT ?? 'tools/game/cast/kit', OUT = process.env.OUT ?? 'public/art', KIT = readFileSync(`${DIR}/kit.js`, 'utf8') + readFileSync(`${DIR}/form.js`, 'utf8') + readFileSync(`${DIR}/wash.js`, 'utf8')
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage()
page.on('console', (m) => console.log('page:', m.text()))
const out = await page.evaluate(`const GRIP=${JSON.stringify(GRIP)}, FAN=${JSON.stringify(FAN)}; (${paint.toString().replace('/*KIT*/', () => KIT)})()()`)
await browser.close()

mkdirSync(OUT, { recursive: true }); mkdirSync('captures/tmp/ink', { recursive: true })
for (const f of readdirSync(OUT)) if (f.startsWith('tanuki')) rmSync(`${OUT}/${f}`)
const data = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')
let total = 0
const atlases = out.atlases.map((a, i) => {
  const b = data(a.url), file = `tanuki-${i}.webp`; total += b.length
  writeFileSync(`${OUT}/${file}`, b)
  const form = `tanuki-${i}n.webp`; writeFileSync(`${OUT}/${form}`, data(out.forms[i]))
  return { file, form, w: a.w, h: a.h }
})
writeFileSync(`${OUT}/tanuki.json`, JSON.stringify({ unitsPerMetre: 700, texelsPerUnit: 2, grip: GRIP, fan: FAN, atlases, layers: out.layers, relief: out.relief }))
for (const [k, u] of Object.entries(out.previews)) writeFileSync(`captures/tmp/ink/draw-${k}.png`, data(u))
console.log(atlases, (total / 1e6).toFixed(2), 'MB')
