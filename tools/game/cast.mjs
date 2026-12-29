// Draws the cast as cut-out ink layers with the same brush as tools/art/tanuki.mjs (copied, so the two never break each other).
// Run: node tools/game/cast.mjs child kasa ...   (no names = everyone in tools/game/cast/)
// Each tools/game/cast/<id>.js is plain page code: it fills L.<layer> = () => {...} and sets RIG.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
const ORDER = ['tail', 'back', 'legs', 'body', 'armL', 'armR', 'head', 'eyesOpen', 'eyesClosed', 'mouthShut', 'mouthOpen', 'front', 'held']
const KIT = String.raw`
  const S = 1.3
  const W = 1500, H = 1500, CX = 800, CY = 1400 // design window; y points up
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
  const dot = (x, y, rx, ry, color, rot = 0) => shape(Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283; const u = Math.cos(a) * rx * r(0.9, 1.1), v = Math.sin(a) * ry * r(0.9, 1.1); return [x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)] }), color, { line: 0, blots: 0, dry: 0, inset: 0 })
  const mirror = (pts) => pts.map((p) => [-p[0], p[1], p[2], p[3]]).reverse()

  const L = {}; let RIG = {}
`
const PACK = String.raw`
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
    return { name, variant, c, w: c.width, h: c.height, ux: x0 / S - CX, uy: CY - y0 / S }
  }

  const run = () => {
    const items = []
    for (const name of Object.keys(L)) for (let v = 0; v < 2; v++) items.push(render(name, v))
    // skyline packing, tallest first
    const PAD = 16, MAX = 2048, sheets = []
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
      return { url: c.toDataURL('image/webp', 0.86), w: c.width, h: c.height }
    })
    const layers = {}
    for (const it of items) (layers[it.name] ??= [])[it.variant] = { a: it.sheet, x: it.x, y: it.y, w: it.w, h: it.h, ux: it.ux, uy: it.uy }

    const order = ORDER.filter((n) => L[n])
    const view = (names, black) => {
      const k = 0.62, c = document.createElement('canvas'); c.width = W * k; c.height = H * k
      const x = c.getContext('2d'); x.fillStyle = black ? '#e9dcc0' : '#6b4a3c'; x.fillRect(0, 0, c.width, c.height)
      for (const n of names) { const it = items.find((i) => i.name === n && i.variant === 0); if (!it) continue
        let img = it.c
        if (black) { img = document.createElement('canvas'); img.width = it.w; img.height = it.h; const q = img.getContext('2d'); q.drawImage(it.c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#000'; q.fillRect(0, 0, it.w, it.h) }
        x.drawImage(img, (it.ux + CX) * k, (CY - it.uy) * k, it.w / S * k, it.h / S * k) }
      return c.toDataURL('image/png')
    }
    const open = order.filter((n) => n !== 'eyesClosed' && n !== 'mouthOpen'), other = order.filter((n) => n !== 'eyesOpen' && n !== 'mouthShut')
    return { atlases, layers, rig: RIG, order, previews: { rest: view(open), talk: view(other), shape: view(open, true) } }
  }
  return run()
`
const ids = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync('tools/game/cast').filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3))
mkdirSync('public/art/cast', { recursive: true }); mkdirSync('captures/tmp/cast', { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' }), data = (u) => Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')
for (const id of ids) {
  const page = await browser.newPage(); page.on('console', (m) => console.log(id, 'page:', m.text()))
  const out = await page.evaluate(`(() => { const ORDER = ${JSON.stringify(ORDER)};\n${KIT}\n${readFileSync(`tools/game/cast/${id}.js`, 'utf8')}\n${PACK} })()`)
  await page.close()
  for (const f of readdirSync('public/art/cast')) if (f.startsWith(id + '-') || f === id + '.json') rmSync(`public/art/cast/${f}`)
  let total = 0
  const atlases = out.atlases.map((a, i) => { const b = data(a.url), file = `${id}-${i}.webp`; total += b.length; writeFileSync(`public/art/cast/${file}`, b); return { file, w: a.w, h: a.h } })
  writeFileSync(`public/art/cast/${id}.json`, JSON.stringify({ unitsPerMetre: 700, texelsPerUnit: 1.3, rig: out.rig, order: out.order, atlases, layers: out.layers }))
  for (const [k, u] of Object.entries(out.previews)) writeFileSync(`captures/tmp/cast/${id}-${k}.png`, data(u))
  console.log(id, out.order.join(' '), (total / 1e6).toFixed(2), 'MB', atlases.length, 'sheets')
}
await browser.close()
