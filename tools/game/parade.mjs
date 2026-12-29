// The night parade: small yokai walking left to right, every one painted on its own piece of one sheet.
// Run: node tools/game/parade.mjs -> public/art/parade-walkers.webp and src/game/parade-walkers.ts (boxes, feet and lights)
// The figures are stroke for stroke those of the old strip (4e09433, public/art/parade.webp): same seeds, same place on the pixel grid. Only the sign on the drum is new.
// Only the soft glow round the flames is left out; the game draws that as light. Looks: captures/tmp/cast/parade-*.png
// That is the drawing below, and it gives the boxes, feet, lights, round outlines and lamps. What one sees is painted over it by parade-hand.js, with the brush of the guests.
// The brush kit below is the KIT text of tools/game/cast.mjs, copied so the two never break each other.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const KIT = String.raw`
  const S = 1.3
  const W = 1500, H = 1150, CX = 800, CY = 1050 // design window; y points up
  const INK = '#1b1420'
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
  const note = (kind, x, y, rx, ry, c, pts) => { const k = kind + [x, y, rx, ry].map((v) => v.toFixed(2)).join(); if (!SEEN.ovals.has(k)) SEEN.ovals.set(k, { c, pts }); return pts }, SEEN = { ovals: new Map(), lines: [], lamps: [], on: false } // what parade-hand.js takes over
  const dot = (x, y, rx, ry, color, rot = 0) => shape(note('d', x, y, rx, ry, color, Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283; const u = Math.cos(a) * rx * r(0.9, 1.1), v = Math.sin(a) * ry * r(0.9, 1.1); return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)] })), color, { line: 0, blots: 0, dry: 0, inset: 0 })
  const mirror = (pts) => pts.map((p) => [-p[0], p[1], p[2], p[3]]).reverse()

  const L = {}; let RIG = {}
`
const PARADE = String.raw`
  // ------------------------------------------------------------ pale-line mode wraps the brush
  let OUT = false, GLOW = false
  const PALE = '#cdd6e4'
  const stroke0 = stroke, shape0 = shape
  stroke = (p, w, c = INK, o = {}) => stroke0(p, OUT ? w * 0.8 : w, OUT ? PALE : c, o)
  shape = (pts, color, o = {}) => {
    if (!OUT) return shape0(pts, color, o)
    if (o.line === 0) return
    const p = wob(pts, o.wob ?? 1.4), s = curve(p, true)
    g.save(); g.globalCompositeOperation = 'destination-out'; trace(s); g.fillStyle = '#000'; g.fill(); g.restore()
    o.inside?.(bbox(s))
    ink(p, Math.max(4, (o.line ?? 9) * 0.6))
  }

  // ------------------------------------------------------------ parts
  const P = (a) => a.map(([x, y, s]) => (s ? [x, y, 1, 1] : [x, y]))
  const sh = (pts, c, o = {}) => shape(P(pts), c, { shade: tint(c, -0.32), line: 9, dry: 8, blots: 6, ...o })
  const oval = (x, y, rx, ry, c, o = {}, tilt = 0) => sh(note('', x, y, rx, ry, c, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283, u = Math.cos(a) * rx * r(0.92, 1.08), v = Math.sin(a) * ry * r(0.92, 1.08); return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)] })), c, o)
  const line = (pts, w = 8, c = INK) => { SEEN.lines.push(pts); stroke(pts.map((p, i) => [p[0], p[1], 1]), w, c, { in: 0.08, out: 0.1 }) }
  /** A lamp on a sheet of its own, so the new hand can lay the very same one over its own paint. */
  const lampOf = (f) => (...a) => { if (!SEEN.on || a[4] === true || a[2] === 0.01) return f(...a); const under = g, c = document.createElement('canvas'); c.width = under.canvas.width; c.height = under.canvas.height; g = c.getContext('2d'); g.setTransform(under.getTransform()); f(...a); g = under; SEEN.lamps.push(c) }
  /** A limb: inked underneath, coloured on top. */
  const limb = (pts, w, c) => { line(pts, w + 13); if (!OUT) line(pts, w, c); else { g.save(); g.globalCompositeOperation = 'destination-out'; stroke0(pts.map((p) => [p[0], p[1], 1]), w * 0.7, '#000', { in: 0.08, out: 0.1 }); g.restore() } }
  const foot = (x, y, c, k = 1) => sh([[x - 22 * k, y + 26 * k], [x + 16 * k, y + 24 * k], [x + 50 * k, y + 8 * k], [x + 44 * k, y], [x - 24 * k, y]], c, { line: 7 })
  /** Two legs mid-stride, ending on the ground. */
  const legs = (x, hip, spread, w, c, fc = '#3a3748', k = 1) => {
    limb([[x - spread * 0.3, hip], [x - spread * 0.75, hip * 0.55], [x - spread, 26 * k]], w, c); foot(x - spread, 0, fc, k)
    limb([[x + spread * 0.3, hip], [x + spread * 0.85, hip * 0.55], [x + spread * 0.7, 26 * k]], w, c); foot(x + spread * 0.7, 0, fc, k)
  }
  const eye = (x, y, a, b = a) => {
    oval(x, y, a, b, '#e9ecdf', { line: 6, dry: 0, blots: 0, inset: 1, shade: undefined })
    if (!OUT) dot(x + a * 0.3, y - b * 0.05, a * 0.46, b * 0.5, INK); else line([[x + a * 0.3, y + b * 0.3], [x + a * 0.35, y - b * 0.3]], a * 0.5)
  }
  const shut = (x, y, a) => line([[x - a, y + a * 0.4], [x, y - a * 0.3], [x + a, y + a * 0.35]], 9)
  const grin = (x, y, w, h) => { sh([[x - w, y + h * 0.3, 1], [x, y], [x + w, y + h * 0.5, 1], [x + w * 0.4, y - h], [x - w * 0.5, y - h * 0.8]], '#3a2233', { line: 6, dry: 0, shade: undefined }); if (w > 30) for (const k of [-0.45, 0.25]) sh([[x + w * k - 9, y + 3, 1], [x + w * k + 9, y + 4, 1], [x + w * k + 2, y - h * 0.4, 1]], '#e9ecdf', { line: 3, shade: undefined }) }
  const LIT = [], glow = (x, y, rad) => { if (OUT) return; if (rad > 20) { const m = g.getTransform(); LIT.push([m.a * x + m.e, m.d * y + m.f, rad * m.a]) } if (!GLOW) return; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, '#ffb04a70'); gr.addColorStop(0.5, '#ff8a3028'); gr.addColorStop(1, '#ff8a3000'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  const flame = lampOf((x, y, k = 1) => {
    glow(x, y + 30 * k, 150 * k)
    sh([[x - 30 * k, y + 10 * k], [x - 44 * k, y + 46 * k], [x - 46 * k, y + 108 * k, 1], [x - 14 * k, y + 78 * k], [x - 4 * k, y + 130 * k, 1], [x + 18 * k, y + 74 * k], [x + 34 * k, y + 86 * k, 1], [x + 32 * k, y + 28 * k], [x, y - 4 * k]], '#e8782c', { shade: '#b8431f', line: 6 })
    sh([[x - 14 * k, y + 18 * k], [x - 10 * k, y + 72 * k, 1], [x + 16 * k, y + 34 * k], [x + 2 * k, y + 6 * k]], '#ffd36a', { line: 0, shade: undefined })
  })
  const torch = (x, y, len = 180, lean = 30, k = 1) => { limb([[x - lean, y - len], [x, y]], 14 * k, '#4b4552'); sh([[x - 24 * k, y - 4], [x + 24 * k, y], [x + 16 * k, y + 26 * k], [x - 18 * k, y + 24 * k]], '#2f2a38', { line: 6 }); flame(x, y + 24 * k, k) }
  const lantern = lampOf((x, y, rx = 46, ry = 58, face = false) => {
    glow(x, y, rx * 3.2)
    line([[x, y + ry + 30], [x, y + ry]], 7)
    oval(x, y, rx, ry, '#e99a3c', { shade: '#b8572a', inside: () => { if (!OUT) dot(x - rx * 0.2, y, rx * 0.55, ry * 0.55, '#ffd57c'); for (const v of [-0.5, 0, 0.5]) line([[x - rx, y + v * ry + 10], [x, y + v * ry - 6], [x + rx, y + v * ry + 10]], 4, '#8a3a22') } })
    for (const s of [1, -1]) sh([[x - rx * 0.55, y + s * (ry - 8), 1], [x + rx * 0.55, y + s * (ry - 8), 1], [x + rx * 0.45, y + s * (ry + 12), 1], [x - rx * 0.45, y + s * (ry + 12), 1]], '#2f2a38', { line: 5 })
    if (face) { eye(x - rx * 0.3, y + ry * 0.25, rx * 0.26); eye(x + rx * 0.45, y + ry * 0.2, rx * 0.2); grin(x + rx * 0.1, y - ry * 0.2, rx * 0.6, ry * 0.35) }
  })
  const banner = (x, y0, y1, w, c, mark) => {
    limb([[x, y0], [x + 8, y1 + 30]], 12, '#4b4552'); limb([[x - w - 16, y1 + 10], [x + 22, y1 + 18]], 9, '#4b4552')
    const h = (y1 - y0) * 0.62
    sh([[x - w, y1], [x, y1 + 6], [x - 6, y1 - h * 0.5], [x + 2, y1 - h, 1], [x - w * 0.5, y1 - h + 30], [x - w - 14, y1 - h - 10, 1], [x - w + 4, y1 - h * 0.5]], c, { dry: 14, grain: -1.5 })
    const mx = x - w * 0.5, my = y1 - h * 0.4
    if (mark) { line([[mx - 30, my + 30], [mx + 26, my + 46], [mx + 8, my + 6], [mx - 22, my - 10], [mx + 4, my - 40], [mx + 30, my - 24]], 15, '#d9dccd') } else eye(mx, my, 32, 24)
  }
  const robe = (x, top, base, wt, wb, c, o) => sh([[x - wt, top], [x, top + 18], [x + wt, top - 6], [x + wb * 0.7, (top + base) * 0.45], [x + wb, base, 1], [x + wb * 0.35, base + 22], [x, base - 4, 1], [x - wb * 0.4, base + 18], [x - wb, base - 6, 1], [x - wb * 0.72, (top + base) * 0.5]], c, o)

  // ------------------------------------------------------------ the walkers (feet at y = 0, facing right)
  const W1 = {}
  // 1 the tallest: a bald night giant with a great staff lantern
  W1.giant = (c = '#5d6b7c') => {
    legs(0, 330, 130, 62, '#4a4f63', '#343242', 2)
    robe(0, 760, 250, 130, 230, c, { grain: -1.4, dry: 24 })
    oval(46, 900, 128, 150, '#8f9a9c', {}, -0.25)
    eye(64, 935, 40, 46); eye(146, 920, 22, 26); line([[10, 994], [70, 1006], [112, 978]], 14); grin(98, 848, 56, 34)
    oval(-60, 912, 30, 44, '#8f9a9c')
    for (let i = 0; i < 5; i++) oval(-70 + i * 44, 738 - Math.sin(i * 0.8) * 62, 25, 25, '#c9cbbd', { line: 6 })
    limb([[-70, 690], [-170, 520], [-120, 360]], 54, c); oval(-118, 340, 34, 40, '#8f9a9c')
    limb([[262, 20], [248, 1040]], 18, '#4b4552'); limb([[90, 670], [190, 560], [250, 640]], 54, c); oval(252, 650, 38, 34, '#8f9a9c')
    limb([[248, 1040], [330, 1070], [350, 1010]], 12, '#4b4552'); lantern(350, 926, 50, 66)
  }
  // 2 long-necked lady, neck looping up and over, holding a lantern on a rod
  W1.neck = () => {
    foot(-40, 0, '#343242'); foot(60, 0, '#343242')
    robe(0, 380, 26, 74, 130, '#6a5a7e', { grain: -1.5 })
    sh([[-84, 250], [88, 244], [84, 190], [-88, 196]], '#a9b0b4', { line: 7 })
    const neck = [[0, 370], [-60, 470], [-130, 600], [-90, 730], [20, 760], [90, 700], [130, 640]]
    limb(neck, 30, '#cfd3cc')
    oval(160, 620, 72, 80, '#cfd3cc', {}, 0.3)
    sh([[84, 640], [96, 716], [170, 738], [236, 690], [242, 626], [206, 672], [150, 684], [112, 646], [92, 570]], '#2b2838', { line: 8 })
    oval(100, 724, 42, 34, '#2b2838'); line([[80, 750], [128, 726]], 9, '#d9dccd')
    shut(150, 628, 17); shut(202, 624, 13); line([[168, 576], [188, 566], [206, 578]], 8)
    limb([[40, 340], [130, 270], [190, 300]], 34, '#6a5a7e'); line([[170, 280], [290, 390]], 11); lantern(292, 290, 36, 48)
  }
  // 3 one-legged paper umbrella, hopping
  W1.umbrella = (c = '#64557a') => {
    limb([[0, 250], [18, 140], [-8, 62]], 34, '#b9b4ac'); line([[-30, 30], [-36, 2]], 18); line([[24, 34], [28, 2]], 18); sh([[-60, 62], [46, 66], [56, 40], [-66, 34]], '#5b5566')
    sh([[-150, 230], [-96, 320], [-40, 430], [6, 520, 1], [56, 420], [110, 320], [164, 244, 1], [104, 262], [64, 214, 1], [10, 252], [-40, 210, 1], [-86, 248]], c, { dry: 20, inside: () => { for (const x of [-96, -40, 30, 92]) line([[6, 505], [x * 0.7, 370], [x, 230]], 6, '#2f2a44') } })
    eye(36, 340, 42, 48); grin(48, 276, 42, 24)
    limb([[-100, 290], [-170, 330], [-190, 400]], 14, '#b9b4ac'); limb([[108, 300], [180, 280], [196, 220]], 14, '#b9b4ac')
    sh([[20, 250], [60, 232], [86, 178], [58, 160], [30, 200]], '#a5566a', { line: 6, shade: '#6f3a4c' })
  }
  // 4 a lantern that has grown legs
  W1.lanternwalk = () => { legs(0, 130, 70, 20, '#b9b4ac'); lantern(6, 236, 98, 124, true); limb([[-80, 240], [-150, 190], [-170, 240]], 14, '#4b4552'); limb([[96, 250], [160, 290], [150, 350]], 14, '#4b4552') }
  // 5 tiny kettle trotting
  W1.kettle = (c = '#5f6e74') => { legs(0, 70, 44, 15, '#4a4f63', '#343242', 0.6); limb([[56, 118], [112, 132], [136, 186]], 24, c); oval(0, 116, 82, 66, c); line([[-62, 150], [-40, 232], [42, 234], [66, 154]], 15); oval(2, 184, 30, 15, '#8b98a0'); eye(8, 122, 21); eye(58, 118, 15); grin(36, 92, 24, 14); oval(146, 232, 20, 17, '#dfe5e4', { line: 4 }); oval(128, 280, 27, 24, '#dfe5e4', { line: 4 }) }
  // 6 a broom that sweeps its own way
  W1.broom = () => {
    legs(0, 120, 46, 14, '#8b8f86', '#343242', 0.7)
    sh([[-92, 92, 1], [-44, 80], [6, 100, 1], [52, 82], [104, 100, 1], [44, 250], [30, 300], [-34, 296], [-44, 250]], '#77805f', { inside: () => { for (let x = -76; x <= 90; x += 24) line([[x * 0.3, 280], [x, 96]], 5, '#4c533c') } })
    limb([[0, 280], [34, 520]], 30, '#6d6478'); sh([[-48, 300], [46, 296], [42, 262], [-46, 266]], '#4b4860', { line: 6 })
    eye(0, 224, 20); eye(46, 220, 15); shut(22, 186, 18); limb([[-30, 240], [-120, 280], [-126, 350]], 12, '#8b8f86'); torch(-126, 350, 40, 0, 0.7)
  }
  // 7 horned ogre drummer's friend: big, slouching, horned, with a club and torch
  W1.ogre = (c = '#54707a') => {
    legs(-10, 220, 110, 66, c, '#3a3748', 1.6)
    oval(-20, 340, 170, 170, c, {}, 0.3)
    sh([[-170, 300], [140, 290], [160, 170, 1], [90, 214], [40, 160, 1], [-10, 214], [-80, 156, 1], [-120, 210], [-180, 180, 1]], '#8d8a7e', { inside: () => { for (let i = 0; i < 9; i++) line([[r(-150, 130), 280], [r(-150, 130), 210]], 14, '#4b4860') } })
    oval(60, 540, 118, 106, c)
    sh([[-10, 610], [-34, 720, 1], [36, 640]], '#cfd0c0'); sh([[110, 634], [170, 722, 1], [160, 600]], '#cfd0c0')
    sh([[-70, 560], [-44, 650], [30, 660], [100, 648], [176, 590], [120, 604], [96, 570], [60, 612], [30, 576], [4, 610], [-30, 540], [-60, 480]], '#2b2838')
    line([[46, 586], [90, 562]], 13); line([[114, 562], [162, 584]], 13); eye(80, 540, 20); eye(142, 540, 16); grin(108, 494, 56, 28)
    for (const x of [78, 144]) sh([[x - 10, 480], [x + 10, 482], [x + 2, 520, 1]], '#e9ecdf', { line: 4 })
    limb([[-110, 420], [-220, 330], [-190, 250]], 58, c); torch(-196, 250, 0.1, 0, 0.01)
    limb([[100, 400], [200, 350], [236, 430]], 58, c); torch(240, 520, 160, 20, 1.15); oval(236, 432, 34, 32, c)
  }
  // 8 drum on a cart, pushed by a frog-like drummer
  W1.cart = () => {
    const wheel = (x, y, R) => { oval(x, y, R, R, '#4b4552'); oval(x, y, R - 24, R - 24, '#77717c', { line: 6 }); for (let a = 0.3; a < 6.2; a += 1.047) line([[x, y], [x + Math.cos(a) * (R - 22), y + Math.sin(a) * (R - 22)]], 13); oval(x, y, 18, 18, '#2f2a38') }
    sh([[-180, 222, 1], [210, 232, 1], [200, 180, 1], [-176, 172, 1]], '#5c5866', { grain: 0 })
    oval(10, 390, 172, 168, '#6b6478'); oval(66, 390, 108, 150, '#c9c6b4')
    for (let a = 0; a < 6.2; a += 0.5) oval(66 + Math.cos(a) * 93, 390 + Math.sin(a) * 132, 9, 9, '#2f2a38', { line: 0 })
    // three round commas chasing each other (mitsudomoe), as on real drums: big round heads, thin tails. No straight arms and no corners
    for (let i = 0; i < 3; i++) for (let k = 0; k <= 22; k++) { const t = k / 22, a = i * 2.094 + 0.5 + t * 2.0, d = 36 + 40 * Math.pow(t, 0.7), w = 25 * Math.pow(1 - t, 0.8) + 2.5; oval(68 + Math.cos(a) * d * 0.74, 390 + Math.sin(a) * d * 1.05, w * 0.78, w, '#4a5a70', { line: 0, grain: 0 }) }
    wheel(-90, 108, 108); wheel(130, 108, 108); line([[208, 205], [330, 150]], 20)
    torch(-166, 640, 420, 0, 0.85); lantern(226, 130, 30, 40)
  }
  W1.frog = (c = '#5f7d68') => {
    limb([[-40, 130], [-130, 100], [-70, 30], [-120, 16]], 30, c); limb([[20, 120], [90, 80], [80, 24], [130, 14]], 30, c)
    oval(-6, 180, 90, 112, c, {}, -0.35); oval(30, 160, 48, 72, '#b9bfa0', { line: 6 }, -0.35)
    oval(36, 302, 100, 70, c); oval(0, 368, 38, 38, c); oval(80, 364, 34, 34, c); eye(4, 374, 24); eye(84, 370, 21)
    line([[-30, 290], [40, 262], [122, 302]], 11)
    limb([[0, 220], [100, 200], [170, 262]], 24, c); line([[150, 246], [232, 322]], 18); oval(236, 328, 22, 22, '#d9dccd')
  }
  // 9 covered palanquin on the shoulders of two long-eared bearers
  W1.palanquin = () => {
    const bearer = (x, c) => {
      legs(x, 170, 66, 28, c, '#343242')
      robe(x, 330, 130, 52, 84, '#4d5a72')
      oval(x + 34, 388, 66, 60, c)
      sh([[x - 4, 420], [x - 40, 520, 1], [x + 34, 446]], c); sh([[x + 46, 442], [x + 76, 530, 1], [x + 86, 420]], c)
      sh([[x + 80, 400], [x + 140, 368, 1], [x + 82, 350]], c, { line: 7 }); shut(x + 52, 396, 16); dot(x + 136, 370, 9, 8, INK)
      limb([[x + 10, 290], [x + 60, 270], [x + 30, 330]], 24, c)
    }
    bearer(-260, '#a9aca6'); bearer(250, '#8f938f')
    limb([[-370, 318], [380, 336]], 24, '#4b4552')
    sh([[-150, 600, 1], [-170, 352, 1], [160, 360, 1], [146, 604, 1]], '#4f4666', { grain: -1.55, dry: 16 })
    sh([[-108, 560, 1], [100, 566, 1], [108, 400, 1], [-116, 394, 1]], '#a9b3b0', { grain: -1.55, inside: () => { for (let x = -84; x < 100; x += 30) line([[x, 566], [x + 4, 396]], 4, '#5a626e') } })
    sh([[-30, 396], [-44, 470], [-16, 530], [22, 534], [46, 480], [34, 398]], '#2f2a44', { line: 0, shade: undefined }); eye(-14, 486, 11); eye(24, 488, 9)
    sh([[-232, 610, 1], [-150, 630], [-60, 700], [0, 724, 1], [70, 694], [150, 632], [236, 622, 1], [190, 596], [-180, 588]], '#35445a', { inside: () => { for (let x = -180; x <= 190; x += 46) line([[x * 0.25, 712], [x, 596]], 6, '#1f2a3c') } })
    oval(0, 746, 26, 28, '#a9aca6')
    lantern(-196, 512, 32, 44); lantern(196, 516, 32, 44)
  }
  // 10 tall thin beak-nosed standard bearer on high clogs
  W1.tengu = (c = '#47586a') => {
    banner(-130, 260, 1130, 150, '#3f4f72', true)
    for (const [x0, x1] of [[-10, -90], [20, 76]]) { limb([[x0, 420], [(x0 + x1) / 2 + 30, 250], [x1, 96]], 24, '#8b8f86'); sh([[x1 - 36, 96], [x1 + 50, 100], [x1 + 48, 66], [x1 - 36, 62]], '#4b4552'); limb([[x1 + 6, 66], [x1 + 6, 10]], 18, '#4b4552') }
    sh([[-40, 650], [-190, 560], [-236, 420, 1], [-170, 470], [-176, 380, 1], [-110, 450], [-90, 390, 1], [-30, 520]], '#2b2838', { dry: 18 })
    robe(0, 660, 380, 66, 120, c)
    oval(26, 738, 66, 72, '#9aa6a4'); sh([[76, 754], [200, 742], [236, 718, 1], [190, 710], [76, 720]], '#7d8f92')
    shut(50, 772, 19); line([[20, 802], [76, 786]], 12); line([[50, 694], [88, 700]], 8)
    sh([[0, 796], [6, 852], [56, 846], [62, 798]], '#2b2838')
    sh([[-30, 730], [-66, 700], [-40, 670], [-58, 640, 1], [6, 662], [20, 690]], '#d5d8cb', { line: 6 })
    limb([[30, 620], [120, 540], [176, 610]], 30, c); oval(178, 612, 24, 26, '#9aa6a4'); torch(184, 700, 120, 6, 0.8)
  }
  // 11 two-tailed cat dancing upright with a fan
  W1.cat = (c = '#8d8a94') => {
    limb([[-60, 140], [-150, 190], [-140, 310], [-190, 370]], 26, c); limb([[-60, 120], [-190, 100], [-240, 200], [-200, 260]], 26, c)
    limb([[-10, 130], [-50, 70], [-40, 20]], 34, c); foot(-40, 0, c); limb([[30, 140], [110, 130], [130, 70]], 34, c); oval(146, 56, 28, 20, c)
    oval(0, 210, 70, 112, c, {}, -0.2); oval(20, 200, 34, 70, '#d5d8cb', { line: 0 }, -0.2)
    oval(30, 356, 82, 68, c, {}, 0.15); sh([[-44, 380], [-40, 468, 1], [14, 418]], c); sh([[54, 420], [118, 460, 1], [108, 376]], c)
    shut(16, 364, 19); shut(78, 356, 15); grin(56, 334, 24, 16); for (const s of [1, -1]) line([[50 + s * 30, 340], [50 + s * 104, 338 + s * 6]], 4)
    limb([[30, 260], [120, 270], [150, 340]], 24, c); sh([[150, 340], [110, 440], [160, 470], [220, 456], [246, 396]], '#c9ccbd', { inside: () => { for (const p of [[118, 432], [160, 464], [212, 450], [240, 400]]) line([[150, 340], p], 5) } })
    limb([[-40, 260], [-100, 230], [-96, 180]], 24, c)
  }
  // 12 a walking plaster wall, sleepy
  W1.wall = () => {
    banner(-150, 200, 830, 140, '#5b4c6e', false)
    legs(0, 120, 100, 40, '#8b8f86', '#3a3748', 1.2)
    sh([[-170, 590, 1], [-40, 612], [164, 596, 1], [182, 350], [172, 92, 1], [0, 76], [-178, 96, 1], [-160, 340]], '#8e948f', { dry: 30, blots: 16, inside: () => { line([[-170, 250], [180, 236]], 6, '#565c5e'); line([[60, 590], [30, 520], [56, 480], [40, 430]], 7); for (let x = -130; x < 170; x += 74) line([[x, 236], [x + 6, 92]], 5, '#565c5e') } })
    shut(-20, 420, 36); shut(110, 414, 30); line([[10, 332], [60, 346], [104, 330]], 12)
    for (let i = 0; i < 8; i++) oval(r(-160, -60), r(560, 610), r(14, 26), r(10, 18), '#5f7a5c', { line: 4 })
    limb([[-160, 320], [-240, 250], [-210, 180]], 30, '#8e948f'); limb([[168, 330], [232, 380], [240, 452]], 30, '#8e948f'); torch(246, 490, 80, 10, 0.8)
  }
  // 13 an old sandal with one eye, the smallest
  W1.sandal = () => { legs(0, 56, 30, 12, '#b9b4ac', '#343242', 0.45); oval(0, 126, 56, 96, '#8a8f6c', { inside: () => { for (let y = 46; y < 220; y += 20) line([[-56, y], [0, y - 9], [56, y + 3]], 4, '#545a40') } }, -0.2); line([[-36, 190], [16, 148], [48, 182]], 14, '#4a5a70'); eye(14, 116, 28, 32); grin(20, 74, 24, 14); limb([[-46, 110], [-96, 140], [-90, 188]], 9, '#b9b4ac'); limb([[54, 108], [100, 90], [118, 128]], 9, '#b9b4ac') }
  // 14 a round moss beast, very wide
  W1.moss = (c = '#5a7064') => {
    foot(-130, 0, '#343242', 1.6); foot(110, 0, '#343242', 1.6)
    const b = [[-230, 120], [-250, 300], [-150, 450], [20, 490], [180, 420], [250, 260], [220, 100], [90, 40], [-110, 44]]
    sh(b, c, { dry: 40, line: 11 }); if (!OUT) tufts(P(b), 70, 40, 10, INK); else tufts(P(b), 40, 36, 8, PALE)
    eye(80, 318, 22); eye(166, 306, 17); line([[86, 250], [130, 234], [176, 252]], 9)
    sh([[50, 270], [64, 208, 1], [92, 260]], '#e9ecdf', { line: 4 })
    for (const [x, y] of [[-120, 446], [-30, 486], [70, 476]]) { line([[x, y], [x + 10, y + 70]], 9); for (const s of [-1, 1]) oval(x + 10 + s * 24, y + 76, 26, 13, '#7f9468', { line: 5 }, s * 0.5) }
    limb([[190, 190], [260, 140], [300, 180]], 40, c); torch(306, 300, 130, 6, 0.9)
  }
  // 15 snail with a little house on its back
  W1.snail = () => {
    sh([[-200, 0, 1], [-90, 44], [60, 52], [96, 140], [150, 170], [186, 120], [178, 40], [120, 0, 1]], '#8a9a9a')
    oval(-40, 160, 124, 118, '#5b5872'); line([[-40, 160], [-10, 182], [-44, 208], [-86, 178], [-72, 116], [-6, 98], [46, 150], [30, 232], [-44, 266], [-120, 232]], 10)
    sh([[-104, 262, 1], [20, 268, 1], [14, 346, 1], [-94, 342, 1]], '#a9aca6'); sh([[-134, 340, 1], [-40, 412, 1], [54, 346, 1]], '#35445a'); if (!OUT) { glow(-40, 304, 100); dot(-40, 304, 22, 26, '#ffc25a') } line([[-62, 304], [-18, 304]], 5); line([[-40, 278], [-40, 330]], 5)
    for (const [x, h] of [[120, 250], [184, 232]]) { limb([[x - 6, 156], [x, h]], 12, '#8a9a9a'); eye(x, h + 14, 22) }
    line([[140, 92], [164, 80], [180, 96]], 8)
  }
  // 16 a round-bellied badger beating its own belly
  W1.badger = (c = '#7a7380') => {
    legs(0, 110, 80, 34, '#4a4652')
    limb([[-90, 190], [-220, 160], [-230, 300]], 60, c); for (const y of [210, 262]) line([[-258, y], [-196, y + 10]], 18, '#2f2a38')
    oval(0, 214, 134, 128, c); oval(34, 194, 88, 90, '#c9c6b4', { line: 7 }); line([[40, 180], [30, 194], [46, 204], [56, 188]], 8)
    oval(40, 390, 90, 76, c); sh([[-44, 434], [-26, 500, 1], [20, 456]], '#2f2a38'); sh([[70, 462], [118, 496, 1], [120, 430]], '#2f2a38')
    oval(14, 396, 34, 24, '#2f2a38', { line: 0 }, 0.4); oval(84, 394, 30, 22, '#2f2a38', { line: 0 }, -0.4); eye(20, 398, 13); eye(82, 396, 12)
    oval(66, 352, 46, 30, '#c9c6b4', { line: 6 }); dot(76, 366, 14, 10, INK); line([[46, 342], [68, 330], [94, 344]], 6)
    sh([[-60, 462], [-10, 514], [90, 508], [128, 464], [40, 486]], '#77805f', { line: 7 })
    limb([[-70, 270], [-30, 190], [30, 214]], 36, c); limb([[110, 270], [190, 290], [170, 210]], 36, c)
  }
  // 17 a standing paper screen with eyes in its panes
  W1.screen = () => {
    legs(0, 130, 76, 18, '#8b8f86', '#343242', 0.8)
    sh([[-150, 500, 1], [-48, 530, 1], [-44, 112, 1], [-146, 92, 1]], '#a9b0aa', { grain: -1.55 }); sh([[-48, 530, 1], [62, 494, 1], [62, 100, 1], [-44, 112, 1]], '#868f8e', { grain: -1.55 }); sh([[62, 494, 1], [156, 522, 1], [152, 96, 1], [62, 100, 1]], '#a9b0aa', { grain: -1.55 })
    for (const y of [220, 330, 430]) { line([[-148, y - 10], [-46, y + 8]], 6); line([[-46, y + 8], [62, y - 8]], 6); line([[62, y - 8], [154, y + 6]], 6) }
    eye(-96, 382, 26, 20); eye(10, 388, 30, 34); eye(108, 270, 22, 16); shut(-94, 276, 20); shut(108, 380, 18); grin(8, 270, 40, 24)
    limb([[150, 300], [220, 280], [216, 340]], 12, '#8b8f86'); lantern(228, 250, 28, 38)
  }
  // 18 big-headed child spirit running with a torch
  W1.imp = (c = '#4d6478') => {
    legs(0, 100, 62, 22, '#b9bcb0', '#343242', 0.75)
    robe(0, 220, 80, 36, 70, c)
    oval(20, 292, 88, 82, '#c4c8bc', {}, -0.2); sh([[16, 366], [26, 440, 1], [52, 366]], '#d9dccd', { line: 7 }); sh([[-68, 300], [-46, 372], [20, 380], [-20, 340], [-40, 280]], '#2f2a44')
    eye(34, 302, 19); eye(88, 298, 14); grin(60, 260, 34, 22)
    limb([[-30, 190], [-100, 200], [-130, 150]], 18, c); limb([[30, 190], [110, 210], [140, 280]], 18, c); torch(146, 360, 110, 10, 0.75)
  }
  // 19 pale drifting woman in a long robe, no feet, just above the ground
  W1.drift = () => {
    sh([[-30, 520], [50, 510], [88, 380], [70, 230], [30, 130], [-40, 60], [-150, 30, 1], [-90, 90], [-190, 100, 1], [-104, 160], [-76, 300], [-80, 440]], '#b7c2c8', { shade: '#8595a8', grain: -1.1, dry: 22 })
    oval(30, 586, 62, 74, '#dfe3dc', {}, 0.2)
    sh([[-20, 640], [30, 678], [96, 644], [104, 580, 1], [74, 626], [20, 632], [-6, 590], [-20, 470], [-70, 340, 1], [-70, 480], [-60, 590]], '#2b3048', { dry: 20 })
    shut(32, 588, 13); shut(76, 584, 10); line([[52, 546], [66, 544]], 8)
    limb([[30, 450], [110, 400], [170, 430]], 30, '#b7c2c8'); lantern(204, 350, 30, 42)
  }
  // 20 an upright fish carrying two lanterns on a pole
  W1.fish = (c = '#5a7280') => {
    legs(0, 130, 56, 20, '#8b8f86', '#343242', 0.8)
    sh([[-40, 130], [-150, 60, 1], [-120, 150], [-170, 220, 1], [-60, 200]], '#3f5668')
    oval(0, 244, 88, 140, c, { inside: () => { for (let y = 140; y < 330; y += 34) for (let x = -70; x < 30; x += 40) line([[x - 14, y + 10], [x + 4, y - 8], [x + 18, y + 12]], 5, '#35485a') } }, -0.25)
    eye(50, 308, 30); line([[56, 246], [96, 250], [112, 270]], 11); line([[86, 230], [134, 206], [130, 180]], 6)
    limb([[-190, 410], [200, 480]], 11, '#4b4552'); lantern(-180, 320, 32, 44); lantern(196, 392, 32, 44)
    limb([[-10, 240], [60, 260], [30, 436]], 18, c)
  }

  // ------------------------------------------------------------ the procession: [walker, x, size, colour, lift, mirrored]
  const LINE = [
    ['sandal', 130, 1.0], ['imp', 340, 1.0], ['ogre', 700, 1.0], ['kettle', 1030, 1.0], ['neck', 1230, 1.0], ['moss', 1640, 0.95],
    ['umbrella', 1990, 0.92, '#4f6378'], ['tengu', 2270, 1.0], ['sandal', 2540, 0.82], ['cart', 2840, 1.0], ['frog', 3180, 1.0], ['cat', 3500, 1.0],
    ['giant', 3840, 1.04], ['broom', 4270, 1.0], ['palanquin', 4830, 1.0], ['lanternwalk', 5340, 1.0], ['wall', 5640, 1.0], ['kettle', 5970, 0.8, '#6d607c'],
    ['drift', 6170, 1.05], ['badger', 6510, 1.0], ['snail', 6860, 0.95], ['screen', 7180, 1.0], ['fish', 7490, 0.95], ['imp', 7720, 0.78, '#63587a'],
    ['umbrella', 7930, 0.66], ['lanternwalk', 8080, 0.45],
  ]
  const run = () => {
    const WIDE = 2048, PAD = 28, ONE = 1500, BASE = 1300, walkers = [], cells = []
    for (let i = 0; i < LINE.length; i++) {
      const [name, x, k, col] = LINE[i], c = document.createElement('canvas'); c.width = c.height = ONE; g = c.getContext('2d', { willReadFrequently: true })
      base = rng(101 + i * 71); jit = rng(9001 + i * 13); LIT.length = 0
      const mid = ONE / 2 + ((x * 0.5) % 1) // the same fraction of a pixel as in the strip
      g.setTransform(0.5 * k, 0, 0, -0.5 * k, mid, BASE); W1[name](col)
      const d = g.getImageData(0, 0, ONE, ONE).data, ink = (u, v) => d[(v * ONE + u) * 4 + 3]
      let x0 = ONE, x1 = 0, y0 = ONE, y1 = 0
      for (let v = 0; v < ONE; v++) for (let u = 0; u < ONE; u++) if (ink(u, v) > 3) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v) }
      // feet: what still touches the lowest 9 pixels above the ground, in pieces
      const feet = []; let from = -1, last = -99
      for (let u = x0; u <= x1 + 14; u++) { let on = false; for (let v = BASE - 9; v <= BASE; v++) if (u <= x1 && ink(u, v) > 128) on = true; if (on) { if (from < 0) from = u; last = u } else if (from >= 0 && u - last > 12) { if (last - from > 5) feet.push([(from + last) / 2 - mid, (last - from) / 2]); from = -1 } }
      cells.push({ i, c, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 })
      walkers.push({ name, x: x * 0.5, left: x0 - mid, top: BASE - y0, w: x1 - x0 + 1, h: y1 - y0 + 1, feet, lights: LIT.map(([u, v, r]) => [u - mid, BASE - v, r]) })
    }
    // shelves, the tallest first
    let px = PAD, py = PAD, row = 0
    for (const q of [...cells].sort((a, b) => b.h - a.h)) { if (px + q.w + PAD > WIDE) { px = PAD; py += row + PAD; row = 0 } q.px = px; q.py = py; px += q.w + PAD; row = Math.max(row, q.h) }
    const HIGH = Math.ceil((py + row + PAD) / 128) * 128, sheet = document.createElement('canvas'); sheet.width = WIDE; sheet.height = HIGH; const s = sheet.getContext('2d')
    for (const q of cells) { s.drawImage(q.c, q.x0, q.y0, q.w, q.h, q.px, q.py, q.w, q.h); walkers[q.i].at = [q.px, q.py] }
    // the old drawing at twice the size, for its outlines and lamps, and the new hand over it, in the same box
    const fresh = document.createElement('canvas'); fresh.width = WIDE; fresh.height = HIGH; const f = fresh.getContext('2d'), lost = []
    for (const q of cells) {
      const [name, x, k, col] = LINE[q.i], mid = ONE / 2 + ((x * 0.5) % 1), c = document.createElement('canvas'); c.width = c.height = ONE * 2; g = c.getContext('2d')
      base = rng(101 + q.i * 71); jit = rng(9001 + q.i * 13); SEEN.ovals.clear(); SEEN.lines.length = SEEN.lamps.length = 0; SEEN.on = true; g.setTransform(k, 0, 0, -k, mid * 2, BASE * 2); W1[name](col); SEEN.on = false
      const n = paintWalker(name, q.i, k, mid, BASE, ONE, col, SEEN), d = n.getContext('2d').getImageData(0, 0, ONE, ONE).data; let out = 0, y1 = 0; const side = [0, 0, 0, 0]
      for (let v = 0; v < ONE; v++) for (let u = 0; u < ONE; u++) if (d[(v * ONE + u) * 4 + 3] > 40) { y1 = v; if (u < q.x0 || v < q.y0 || u >= q.x0 + q.w || v >= q.y0 + q.h) { out++; side[u < q.x0 ? 0 : u >= q.x0 + q.w ? 1 : v < q.y0 ? 2 : 3]++ } }
      f.drawImage(n, q.x0, q.y0, q.w, q.h, q.px, q.py, q.w, q.h); lost.push(name + ' ' + out + (out ? ' (left, right, top, foot ' + side + ')' : '') + (q.y0 + q.h - 1 - y1 > 2 ? ', ends ' + (q.y0 + q.h - 1 - y1) + ' above the old sole' : ''))
    }
    // the old strip once more, glow and all, to prove that nobody has changed: painted in one go, and put together from the sheet
    const strip = (draw) => { const c = document.createElement('canvas'); c.width = 4096; c.height = 640; const x = c.getContext('2d', { willReadFrequently: true }); draw(x); return x.getImageData(0, 0, 4096, 640).data }
    const whole = strip((x) => { g = x; LINE.forEach(([name, u, k, col], i) => { base = rng(101 + i * 71); jit = rng(9001 + i * 13); x.setTransform(0.5 * k, 0, 0, -0.5 * k, u * 0.5, 600); W1[name](col) }) })
    const again = strip((x) => cells.forEach((q) => { const w = walkers[q.i]; x.drawImage(sheet, q.px, q.py, q.w, q.h, Math.floor(w.x) + q.x0 - ONE / 2, 600 - w.top, q.w, q.h) }))
    let off = 0, all = 0; for (let i = 0; i < whole.length; i += 4) if (whole[i + 3] > 8 || again[i + 3] > 8) { all++; if (Math.max(...[0, 1, 2, 3].map((k) => Math.abs(whole[i + k] - again[i + k]))) > 24) off++ }
    return { sheet: fresh.toDataURL('image/webp', 0.9), lost, wide: WIDE, high: HIGH, walkers, designs: Object.keys(W1).length, off, all }
  }
  return run()
`
mkdirSync('public/art', { recursive: true }); mkdirSync('captures/tmp/cast', { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio', '--disable-crashpad-for-testing'] }), page = await browser.newPage()
page.on('console', (m) => console.log('parade page:', m.text()))
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), HAND = [KIT, ...['cast/kit/kit.js', 'cast/kit/wash.js', 'cast/kit/people.js'].map(read), '{', read('parade-hand.js'), 'return paintWalker }'].join('\n')
const out = await page.evaluate(`(() => { const paintWalker = (() => {\n${HAND}\n})();\n${KIT}\n${PARADE} })()`)
console.log('outside their old box, in points:', out.lost.join('; '))
const b = Buffer.from(out.sheet.slice(out.sheet.indexOf(',') + 1), 'base64'); writeFileSync('public/art/parade-walkers.webp', b)
const n = (v) => +v.toFixed(1), row = (w) => `  { name: '${w.name}', x: ${n(w.x)}, at: [${w.at}], w: ${w.w}, h: ${w.h}, left: ${n(w.left)}, top: ${n(w.top)}, feet: [${w.feet.map((f) => `[${f.map(n)}]`).join(', ')}], lights: [${w.lights.map((l) => `[${l.map(n)}]`).join(', ')}] },`
writeFileSync('src/game/parade-walkers.ts', `// Written by tools/game/parade.mjs. Do not edit by hand.
/** One walker on the sheet, in pixels. x: place in the old strip. at, w, h: box on the sheet from its top left. left, top: that corner from the point on the road between the feet, up is positive. feet: [middle, half width]. lights: [x, up, radius]. */
export type Walker = { name: string; x: number; at: [number, number]; w: number; h: number; left: number; top: number; feet: [number, number][]; lights: [number, number, number][] }
export const sheet = [${out.wide}, ${out.high}] as const
export const walkers: Walker[] = [
${out.walkers.map(row).join('\n')}
]
`)
// to look at: everybody on the sheet, over night sky, with their boxes, feet and lights
const url = await page.evaluate(async ([src, W, H, list]) => {
  const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#8d97b8'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0); x.lineWidth = 2; x.font = '20px sans-serif'
  list.forEach((w, i) => { const [a, b] = w.at, X = a - w.left, Y = b + w.top; x.strokeStyle = '#fff'; x.strokeRect(a, b, w.w, w.h); x.fillStyle = '#fff'; x.fillText(i + ' ' + w.name, a, b - 5); x.strokeStyle = '#f00'; for (const [m, h] of w.feet) { x.beginPath(); x.moveTo(X + m - h, Y); x.lineTo(X + m + h, Y); x.stroke() } x.strokeStyle = '#ff0'; for (const [u, v] of w.lights) { x.beginPath(); x.arc(X + u, Y - v, 10, 0, 7); x.stroke() } })
  return c.toDataURL('image/png')
}, [out.sheet, out.wide, out.high, out.walkers])
writeFileSync('captures/tmp/cast/parade-walkers.png', Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
console.log('parade-walkers', (b.length / 1e6).toFixed(2), 'MB', out.wide, 'x', out.high, out.walkers.length, 'walkers', out.designs, 'designs; differs from the old strip in', out.off, 'of', out.all, 'pixels (glow left out)')
await browser.close()
