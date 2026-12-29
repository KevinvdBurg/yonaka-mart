// Frost, drawn once with a brush of light: sixteen corners of a pane, each grown from the wood inwards. shader.ts lays another one, turned another way, in every corner of every pane.
import * as THREE from 'three/webgpu'

const SIDE = 4, CELL = 512
/** How many different corners there are. */
export const CORNERS = SIDE * SIDE
/** Corner (0, 0) is where the bars meet; the drawing thins out to nothing before the far edges. Red: how thick the ice is. */
export function frostSheet(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = SIDE * CELL; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.lineCap = 'round'
  let a = 7; const R = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  /** One frond: a stem that slowly bends, with shorter ones on both sides, longest a third of the way up. On the glass a cell is a hand wide, so there is air between them: closer together they run into one white patch. */
  const frond = (px: number, py: number, dir: number, long: number, curl: number, wide: number, depth: number) => {
    const gap = [9, 15, 23][depth]!, n = Math.max(2, Math.round(long / gap)), step = long / n, lean = 0.88 + R() * 0.2
    for (let i = 0; i < n; i++) {
      const u = i / n, qx = px + Math.cos(dir) * step, qy = py + Math.sin(dir) * step
      x.globalAlpha = [0.55, 0.75, 1][depth]! * (1 - u * 0.4); x.lineWidth = Math.max(1.6, wide * (1 - u * 0.7)); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke()
      if (depth) { const reach = long * (depth === 2 ? 0.5 : 0.3) * Math.min(1, 0.45 + u * 2.4) * (1.06 - u) ** 0.85 * (0.7 + R() * 0.4); for (const s of [1, -1]) if (reach > 7 && R() > 0.06) frond(px + (qx - px) * (s > 0 ? 0.25 : 0.75), py + (qy - py) * (s > 0 ? 0.25 : 0.75), dir + s * lean, reach, curl * 0.5 - s * 0.03, wide * 0.6, depth - 1) }
      px = qx; py = qy; dir += curl * (0.4 + u * 2.2) + (R() - 0.5) * 0.08
    }
  }
  for (let k = 0; k < CORNERS; k++) {
    x.save(); x.translate((k % SIDE) * CELL, Math.floor(k / SIDE) * CELL); x.beginPath(); x.rect(0, 0, CELL, CELL); x.clip(); x.globalCompositeOperation = 'lighten'; x.strokeStyle = '#fff'
    const rich = 0.3 + 0.7 * ((k * 7) % CORNERS) / (CORNERS - 1), many = 2 + Math.round(rich * 2.2), turn = R() < 0.5 ? 0 : 1
    for (let i = 0; i < many; i++) { // from near the corner first, then from places along either bar, each leaning its own way
      const bar = (i + turn) % 2 === 0, at = (i ? 0.2 + 0.2 * i + R() * 0.12 : R() * 0.07) * CELL, tilt = i ? 0.75 + R() * 0.75 : 0.35 + R() * 0.8, long = CELL * (i ? 0.2 + 0.22 * R() : 0.36 + 0.4 * rich) * (0.8 + R() * 0.3)
      frond(bar ? at : 0, bar ? 0 : at, bar ? tilt : Math.PI / 2 - tilt, long, (R() < 0.5 ? -1 : 1) * (0.02 + R() * 0.13), 5, 2)
    }
    for (let i = 0; i < 9 + rich * 14; i++) { const bar = R() < 0.5, at = R() * CELL * 0.96, l = CELL * (0.015 + 0.075 * R() ** 2.5), d = (bar ? Math.PI / 2 : 0) + (R() - 0.5) * 1.2; frond(bar ? at : 0, bar ? 0 : at, d, l, 0, 3, l > 20 ? 1 : 0) }
    // nothing is cut off in the middle of the pane
    x.globalAlpha = 1; x.globalCompositeOperation = 'multiply'
    for (const [gx, gy] of [[CELL, 0], [0, CELL]]) { const g = x.createLinearGradient(0, 0, gx!, gy!); g.addColorStop(0, '#fff'); g.addColorStop(0.62, '#fff'); g.addColorStop(0.97, '#000'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, CELL, CELL) }
    x.restore()
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t
}
