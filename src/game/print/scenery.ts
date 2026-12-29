/** Things a printer cuts again and again: sky, water, weather, roofs, lamps. */
import { Pen, KEY, W, H, CREAM, type Pt, type Paint } from './pen'

export const sky = (p: Pen, stops: [number, string][], to = 700) => { p.g.fillStyle = p.grade(0, to, stops); p.g.fillRect(0, 0, W, H) }
export const orb = (p: Pen, x: number, y: number, r: number, c: string = CREAM, halo?: string) => { if (halo) p.glow(x, y, r * 2.1, halo, 0.14); p.ell(x, y, r, r, c, 0) }
/** A cloud or a bank of fog as a bar with round ends. */
export function bar(p: Pen, x: number, y: number, w: number, h: number, color = '#f6ead0', a = 1) {
  const g = p.g, k = p.k
  const d = (c: CanvasRenderingContext2D) => { c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.roundRect(x + w * 0.2, y - h * 0.72, w * 0.46, h, h / 2) }
  g.globalAlpha = a; d(g); g.fillStyle = color; g.fill(); g.globalAlpha = 1; k.globalCompositeOperation = 'destination-out'; k.globalAlpha = a; d(k); k.fill(); k.globalAlpha = 1; k.globalCompositeOperation = 'source-over'
}
/** A far line of hills, from edge to edge. */
export function ridge(p: Pen, y: number, amp: number, fill: Paint, phase = 0, lw = 4, f = 0.0052) {
  const pts: Pt[] = [[-10, H + 10]]
  for (let x = -10; x <= W + 16; x += 16) pts.push([x, y + amp * Math.sin(x * f + phase) + amp * 0.3 * Math.sin(x * f * 3.3 + phase * 2)])
  pts.push([W + 10, H + 10]); p.poly(pts, fill, lw)
}
/** Water in the scale pattern, larger the nearer it is. */
export function waves(p: Pen, y0: number, y1: number, top: string, bottom: string, foam = '#d9e6d8') {
  p.rect(-10, y0, W + 20, y1 - y0, p.grade(y0, y1, [[0, top], [1, bottom]]), 0)
  p.stroke([[-10, y0], [W + 10, y0]], 4)
  p.clip([[-10, y0 + 3], [W + 10, y0 + 3], [W + 10, y1], [-10, y1]], () => {
    const g = p.g
    for (let row = 0, y = y0 + 18; y < y1 + 60; row++) {
      const r = 22 + row * 4.2
      for (let x = (row % 2) * r - r; x < W + r; x += r * 2) {
        g.beginPath(); g.ellipse(x, y + r * 0.55, r, r, 0, 0, Math.PI * 2); g.fillStyle = p.grade(y0, y1, [[0, top], [1, bottom]]); g.fill()
        g.strokeStyle = foam; g.lineWidth = 2 + row * 0.3
        for (const k of [0.94, 0.66, 0.38]) { g.beginPath(); g.arc(x, y + r * 0.55, r * k, Math.PI, 0); g.stroke() }
      }
      y += r * 0.62
    }
  })
}
/** Long still ripples. */
export function ripples(p: Pen, y0: number, y1: number, color: string, n = 90) { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * p.R() ** 1.3, x = p.R() * W, l = 30 + 110 * p.R() * (0.3 + (y - y0) / (y1 - y0)); p.mark([[x, y], [x + l, y]], 3 + 4 * p.R(), color, 0.75) } }
/** Boards running away from the eye, or plain across. */
export function planks(p: Pen, pts: Pt[], wood: string, seam: string, slope = 0.1, start = 14) {
  p.poly(pts, wood, 7)
  const ys = pts.map((v) => v[1]), y0 = Math.min(...ys), y1 = Math.max(...ys)
  p.clip(pts, () => { for (let k = 0, y = y0 + start; y < y1 + W * Math.abs(slope); k++) { p.mark([[-20, y + W * slope * 0.5], [W + 20, y - W * slope * 0.5]], 4, seam); y += 18 + k * 8 } })
}
export function rain(p: Pen, n: number, len: number, lean: number, color = '#e6eef2', a = 0.5, w = 3.5) { for (let i = 0; i < n; i++) { const x = p.R() * (W + 300) - 150, y = p.R() * H, l = len * (0.6 + 0.8 * p.R()); p.mark([[x, y], [x - l * lean, y + l]], w, color, a) } }
export function snow(p: Pen, n: number) { const g = p.g; g.fillStyle = '#fbfaf2'; for (let i = 0; i < n; i++) { const r = 2 + 7 * p.R() ** 3, x = p.R() * W, y = p.R() * H; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() } }
export function stars(p: Pen, n: number, y1: number) { for (let i = 0; i < n; i++) { const x = p.R() * W, y = p.R() * y1, r = 2 + 3.5 * p.R() ** 3; p.g.fillStyle = '#fbf0c8'; p.g.beginPath(); p.g.arc(x, y, r, 0, Math.PI * 2); p.g.fill(); if (i % 9 === 0) { p.mark([[x - 12, y], [x + 12, y]], 2.5, '#fbf0c8'); p.mark([[x, y - 12], [x, y + 12]], 2.5, '#fbf0c8') } } }
/** Wind: long strokes that curl at the end. */
export function wind(p: Pen, list: [number, number, number][], color = '#f6ead0', a = 0.8) { for (const [x, y, l] of list) { const pts: Pt[] = []; for (let t = 0; t <= 20; t++) pts.push([x + (l * t) / 20, y + 14 * Math.sin(t * 0.3)]); for (let t = 1; t <= 14; t++) { const q = (t / 14) * 4.6, r = 34 * (1 - t / 18); pts.push([x + l + Math.sin(q) * r, y + 14 * Math.sin(6) - 34 + Math.cos(q) * r]) } p.mark(pts, 7, color, a) } }
/** The leaning tower: three storeys, and one more for every room that has grown. */
export function tower(p: Pen, x: number, base: number, floors: number, s = 1, wall = '#8e4640', wall2 = '#7a3b3c', roof = '#28345c') {
  let y = base
  for (let i = 0; i < floors; i++) {
    const w = (150 - i * 7) * s, h = 62 * s, l = x - i * i * 1.3 * s - w / 2
    p.poly([[l, y], [l + 3 * s, y - h], [l + w - 3 * s, y - h], [l + w, y]], i % 2 ? wall2 : wall, 5 * s)
    for (let n = 0; n < 3; n++) p.rect(l + 14 * s + (n * w) / 3.2, y - h + 22 * s, w / 7.5, 24 * s, p.R() > 0.25 ? '#f6c45e' : KEY, 3 * s)
    p.poly([[l - 30 * s, y - h + 16 * s], [l - 4 * s, y - h - 8 * s], [l + w + 4 * s, y - h - 8 * s], [l + w + 30 * s, y - h + 16 * s]], roof, 5 * s)
    y -= h
  }
  p.stroke([[x - floors * floors * 1.3 * s, y - 8 * s], [x - floors * floors * 1.3 * s, y - 44 * s]], 7 * s)
}
/** A house at night: wall, tiled roof, lit windows. */
export function house(p: Pen, x: number, y: number, w: number, h: number, wall: string, roof: string, lit = 2, snowy = false) {
  p.rect(x, y - h, w, h, wall, 4)
  p.poly([[x - w * 0.14, y - h + 6], [x + w * 0.12, y - h - h * 0.45], [x + w * 0.88, y - h - h * 0.45], [x + w * 1.14, y - h + 6]], snowy ? '#eef1ee' : roof, 4)
  for (let i = 0; i < lit; i++) { const ww = w / (lit * 2 + 1); p.rect(x + ww * (1 + i * 2), y - h * 0.68, ww, h * 0.36, '#f6c45e', 4) }
}
/** A paper lantern hanging from above. */
export function lantern(p: Pen, x: number, y: number, rx: number, color = '#d64a2c', from = 0) {
  const ry = rx * 1.14
  p.stroke([[x, from], [x, y - ry]], Math.max(3, rx / 14))
  p.ell(x, y, rx, ry, color, Math.max(4, rx / 18))
  const g = p.g; g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.clip(); g.strokeStyle = '#8f2a22'; g.lineWidth = Math.max(2, rx / 32)
  for (let t = y - ry + rx * 0.2; t < y + ry; t += rx * 0.2) { g.beginPath(); g.ellipse(x, t - rx * 0.26, rx * 1.45, rx * 0.35, 0, 0.25, Math.PI - 0.25); g.stroke() }
  g.fillStyle = '#ffb35a'; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(x - rx * 0.2, y - ry * 0.05, rx * 0.42, ry * 0.72, 0, 0, Math.PI * 2); g.fill(); g.restore()
  for (const t of [y - ry - rx * 0.06, y + ry - rx * 0.12]) p.poly([[x - rx * 0.5, t], [x + rx * 0.5, t], [x + rx * 0.44, t + rx * 0.2], [x - rx * 0.44, t + rx * 0.2]], KEY, 0)
}
/** A string of small lanterns sagging across the sky. */
export function lanterns(p: Pen, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, r: number) {
  const at = (t: number): Pt => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]
  p.stroke(Array.from({ length: 30 }, (_, i) => at(i / 29)), 4)
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n); p.glow(x, y + r, r * 2, '#ffb35a', 0.1); p.ell(x, y + r * 1.15, r * 0.82, r, i % 3 === 2 ? '#f2e3bf' : '#d64a2c', 3); p.rect(x - r * 0.4, y - 2, r * 0.8, r * 0.3, KEY, 0); p.rect(x - r * 0.4, y + r * 2, r * 0.8, r * 0.26, KEY, 0) }
}
export function umbrella(p: Pen, x: number, y: number, r: number, color: string, tilt = 0) {
  const c = Math.cos(tilt), s = Math.sin(tilt), at = (a: number, b: number): Pt => [x + a * c - b * s, y + a * s + b * c]
  p.stroke([at(0, -r * 0.7), at(0, r * 0.85), at(r * 0.16, r * 0.98), at(r * 0.26, r * 0.84)], Math.max(5, r / 14))
  const top: Pt[] = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI; top.push(at(Math.cos(a) * r, Math.sin(a) * r * 0.74)) }
  for (let i = 3; i >= -3; i -= 2) top.push(at((i / 4) * r + r / 4, -r * 0.14), at((i / 4) * r - r / 4, 0))
  p.poly(top, color, 5)
  for (const i of [-0.5, 0, 0.5]) p.stroke([at(0, -r * 0.74), at(i * r, -r * 0.12)], 3)
}
export function leaf(p: Pen, x: number, y: number, s: number, a: number, color: string) {
  const c = Math.cos(a), n = Math.sin(a), at = (u: number, v: number): Pt => [x + (u * c - v * n) * s, y + (u * n + v * c) * s]
  p.poly([at(-1, 0), at(-0.4, -0.45), at(0.3, -0.5), at(1, 0), at(0.3, 0.45), at(-0.5, 0.4)], color, 3); p.stroke([at(-1.3, 0), at(0.6, 0)], 2.5)
}
