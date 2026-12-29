/** The two blocks of a print: colour, and the key line over it. Whatever is laid on the colour hides the lines behind it. */
import { KEY, canvas, type Sprite } from './art'
export { KEY }
export const W = 1600, H = 960, PAPER = '#f2e3bf', CREAM = '#f8edc8'
export type Pt = [number, number]
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export type Paint = string | CanvasGradient

export class Pen {
  colour = canvas(W, H); line = canvas(W, H)
  g = this.colour.getContext('2d', { willReadFrequently: true })!; k = this.line.getContext('2d', { willReadFrequently: true })!
  R: () => number
  constructor(seed: number) { this.R = rng(seed); for (const c of [this.g, this.k]) { c.lineJoin = 'round'; c.lineCap = 'round' } }
  /** Draw one shape: filled on the colour block, outlined on the key block (lw 0: no line). */
  private shape(path: (c: CanvasRenderingContext2D) => void, fill: Paint | null, lw: number, ink: string = KEY) {
    const { g, k } = this
    if (fill) { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); k.globalCompositeOperation = 'destination-out'; k.globalAlpha = g.globalAlpha; k.beginPath(); path(k); k.fill(); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1 }
    if (lw) { k.beginPath(); path(k); k.strokeStyle = ink; k.lineWidth = lw; k.stroke() }
  }
  poly(pts: Pt[], fill: Paint | null, lw = 5) { this.shape((c) => { pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath() }, fill, lw) }
  rect(x: number, y: number, w: number, h: number, fill: Paint | null, lw = 5, r = 0) { this.shape((c) => (r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h)), fill, lw) }
  ell(x: number, y: number, rx: number, ry: number, fill: Paint | null, lw = 5) { this.shape((c) => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), fill, lw) }
  path(d: (c: CanvasRenderingContext2D) => void, fill: Paint | null, lw = 5) { this.shape(d, fill, lw) }
  /** A key line by itself. */
  stroke(pts: Pt[], w = 5, color = KEY) { const k = this.k; k.beginPath(); pts.forEach((p, i) => (i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1]))); k.strokeStyle = color; k.lineWidth = w; k.stroke() }
  /** A line of colour, part of the pattern. */
  mark(pts: Pt[], w: number, color: string, alpha = 1) { const g = this.g; g.globalAlpha = alpha; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.globalAlpha = 1 }
  text(t: string, x: number, y: number, size: number, color: string, font = 'Brush') { const g = this.g; g.fillStyle = color; g.font = `${size}px ${font}, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y) }
  glow(x: number, y: number, r: number, color: string, alpha: number) { const g = this.g; for (const k of [1, 0.72, 0.46]) { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.arc(x, y, r * k, 0, Math.PI * 2); g.fill() } g.globalAlpha = 1 }
  grade(y0: number, y1: number, stops: [number, string][]) { const q = this.g.createLinearGradient(0, y0, 0, y1); for (const [o, c] of stops) q.addColorStop(o, c); return q }
  clip(pts: Pt[], draw: () => void) { for (const c of [this.g, this.k]) { c.save(); c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.clip() } draw(); this.g.restore(); this.k.restore() }
  stamp(s: Sprite, x: number, y: number) { this.g.drawImage(s.fill, x, y); const k = this.k; k.globalCompositeOperation = 'destination-out'; k.drawImage(s.fill, x, y); k.globalCompositeOperation = 'source-over'; k.drawImage(s.key, x, y) }
}
