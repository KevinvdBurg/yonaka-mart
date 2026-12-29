/** The guests as the print has them: their painted parts, posed, pulled in a few flat colours, with the key line kept apart. */
type Part = { a: number; x: number; y: number; w: number; h: number; ux: number; uy: number }
type Sheet = { unitsPerMetre: number; texelsPerUnit: number; order: string[]; atlases: { file: string }[]; layers: Record<string, Part[]>; rig: { scale?: number; neck: [number, number]; shoulderL?: [number, number]; shoulderR?: [number, number] }; grip?: [number, number]; fan?: [string, number, number][] }
type Art = { j: Sheet; images: CanvasImageSource[] }
export type Pose = { armL?: number; armR?: number; head?: number; show?: string[]; hide?: string[] }
export type Sprite = {
  id: string; /** colour blocks */ fill: HTMLCanvasElement; /** the key line over them */ key: HTMLCanvasElement; w: number; h: number
  /** where the feet are, in the sprite */ foot: [number, number]; hand: [number, number][]; /** eyes and mouth: x0 y0 x1 y1 */ face: [number, number, number, number]
}
export const KEY = '#1f2238'

const HIDDEN = ['eyesClosed', 'eyesDown', 'mouthOpen', 'backOpen', 'turned', 'held']
/** What everybody is remembered by (as portrait.ts has it), and how they stand for a print. */
const known: Record<string, Pose> = {
  futakuchi: { show: ['propL_rice', 'backOpen'], hide: ['backShut'], armL: 6 }, kappa: { show: ['propR_cucumber'], head: -5 }, taxi: { show: ['propR_can'], head: 4 },
  crane: { show: ['propR_cup'], head: 6 }, student: { show: ['propR_can'], armL: 10, head: -6 }, zashiki: { show: ['propL_ball'], head: 6 }, hitotsume: { show: ['held'], head: -4 },
  lanternghost: { show: ['mouthOpen'], hide: ['mouthShut'], armL: 16, armR: -10 }, singer: { show: ['mouthOpen'], hide: ['mouthShut'], head: -6 },
  yamabiko: { show: ['eyesClosed'], hide: ['eyesOpen'], head: 3 }, kitsune: { armR: -5, head: 5 }, urashima: { head: 7 }, office: { armL: 14, head: -5 },
  granny: { head: 6, show: ['mouthOpen'], hide: ['mouthShut'] }, child: { head: -5 }, inspector: { head: 5, armL: 6 }, noppera: { armR: -42, head: 4 },
  baker: { armL: 8, head: -4 }, nurse: { armR: -8, head: 4 }, clerk: { armL: 10, head: -5 }, you: { armL: 12, armR: -10, head: 3 }, forgotten: { head: 6 },
  tanuki: { armR: 0 }, teapot: {}, kasa: {},
}
/** Metres, where the drawing reaches much further than the person stands (a stick, a tail, a basket) or the person is small. */
export const tallness: Record<string, number> = { child: 0.82, zashiki: 0.82, kappa: 0.86, teapot: 0.8, kasa: 0.86, yamabiko: 1.3, hitotsume: 0.86, tanuki: 0.92, lanternghost: 0.94, granny: 0.9 }

const arts = new Map<string, Promise<Art | null>>(), ready = new Map<string, Art>()
const base = () => (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL + 'art/'
/** The traveller is hardly there until somebody paints them: dark lines on pale paper, as portrait.ts does it. */
function inked(i: HTMLImageElement) {
  const c = canvas(i.naturalWidth, i.naturalHeight), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0)
  const all = g.getImageData(0, 0, c.width, c.height), d = all.data, step = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }, paper = [232, 217, 184], line = [74, 66, 86]
  for (let q = 0; q < d.length; q += 4) { const a = d[q + 3]! / 255; if (!a) continue; const k = step(0.22, 0.6, a); for (let n = 0; n < 3; n++) d[q + n] = paper[n]! + (line[n]! - paper[n]!) * k; d[q + 3] = 247 * step(0.015, 0.06, a) }
  g.putImageData(all, 0, 0); return c
}
export function load(id: string): Promise<Art | null> {
  let p = arts.get(id)
  if (!p) arts.set(id, (p = (async () => {
    const at = base() + (id === 'tanuki' ? '' : 'cast/'), r = await fetch(at + id + '.json'); if (!r.ok) return null
    const j = (await r.json()) as Sheet
    if (id === 'tanuki') { j.order = 'tail coatBack legL legR body sash coatFront fanSleeve fan fanArm fanThumb armChest head hat earL earR eyesOpen pupils browL browR mouthShut'.split(' '); j.rig ??= { neck: [0, 900] } }
    const images = await Promise.all(j.atlases.map(async (a) => { if (id !== 'forgotten') return createImageBitmap(await (await fetch(at + a.file)).blob()); const i = new Image(); i.src = at + a.file; await i.decode(); return inked(i) }))
    const art = { j, images }; ready.set(id, art); return art
  })().catch(() => { arts.delete(id); return null })))
  return p
}
export const loaded = (id: string) => ready.get(id)

export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c }
const read = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!

/** Flat colours, as few blocks as a printer would cut. Worked at half size, and each spot takes what most of its neighbours are: no blotches, no flecks. */
function flat(c: HTMLCanvasElement, K: number, scale: number) {
  const w = Math.ceil(c.width * scale), h = Math.ceil(c.height * scale), t = canvas(w, h), q = read(t)
  q.drawImage(c, 0, 0, w, h)
  const img = q.getImageData(0, 0, w, h), d = img.data, some: number[] = []
  for (let p = 0; p < d.length; p += 4 * 5) if (d[p + 3]! > 200) some.push(p)
  if (some.length < K * 4) return null
  some.sort((a, b) => d[a]! + d[a + 1]! + d[a + 2]! - d[b]! - d[b + 1]! - d[b + 2]!)
  const mid = new Float32Array(K * 3), sum = new Float32Array(K * 4)
  for (let i = 0; i < K; i++) { const p = some[(((i + 0.5) / K) * some.length) | 0]!; mid[i * 3] = d[p]!; mid[i * 3 + 1] = d[p + 1]!; mid[i * 3 + 2] = d[p + 2]! }
  const near = (r: number, g: number, b: number) => { let best = 0, bd = 1e9; for (let i = 0; i < K; i++) { const x = r - mid[i * 3]!, y = g - mid[i * 3 + 1]!, z = b - mid[i * 3 + 2]!, e = 2 * x * x + 4 * y * y + 3 * z * z; if (e < bd) { bd = e; best = i } } return best }
  for (let it = 0; it < 4; it++) { sum.fill(0); for (const p of some) { const i = near(d[p]!, d[p + 1]!, d[p + 2]!) * 4; sum[i] = sum[i]! + d[p]!; sum[i + 1] = sum[i + 1]! + d[p + 1]!; sum[i + 2] = sum[i + 2]! + d[p + 2]!; sum[i + 3] = sum[i + 3]! + 1 } for (let i = 0; i < K; i++) if (sum[i * 4 + 3]) for (let n = 0; n < 3; n++) mid[i * 3 + n] = sum[i * 4 + n]! / sum[i * 4 + 3]! }
  // two blocks a printer could not tell apart become one: the larger takes the smaller
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) if (i !== j && sum[i * 4 + 3]! >= sum[j * 4 + 3]! && sum[j * 4 + 3]) {
    const x = mid[i * 3]! - mid[j * 3]!, y = mid[i * 3 + 1]! - mid[j * 3 + 1]!, z = mid[i * 3 + 2]! - mid[j * 3 + 2]!
    if (2 * x * x + 4 * y * y + 3 * z * z < 9000) { mid[j * 3] = mid[i * 3]!; mid[j * 3 + 1] = mid[i * 3 + 1]!; mid[j * 3 + 2] = mid[i * 3 + 2]! }
  }
  const lut = new Int8Array(32768).fill(-1), lab = new Uint8Array(w * h).fill(255)
  for (let i = 0, p = 0; i < w * h; i++, p += 4) if (d[p + 3]! > 24) { const key = ((d[p]! >> 3) << 10) | ((d[p + 1]! >> 3) << 5) | (d[p + 2]! >> 3); let v = lut[key]!; if (v < 0) lut[key] = v = near(d[p]!, d[p + 1]!, d[p + 2]!); lab[i] = v }
  // the most common label in a square around: running counts, column by column
  const R = 4, cols = new Uint16Array(w * K), acc = new Uint16Array(K)
  const col = (y: number, by: number) => { if (y < 0 || y >= h) return; for (let x = 0; x < w; x++) { const v = lab[y * w + x]!; if (v < K) cols[x * K + v] = cols[x * K + v]! + by } }
  for (let y = 0; y < R; y++) col(y, 1)
  for (let y = 0; y < h; y++) {
    col(y + R, 1); col(y - R - 1, -1); acc.fill(0)
    for (let x = 0; x < R && x < w; x++) for (let k = 0; k < K; k++) acc[k] = acc[k]! + cols[x * K + k]!
    for (let x = 0; x < w; x++) {
      if (x + R < w) for (let k = 0; k < K; k++) acc[k] = acc[k]! + cols[(x + R) * K + k]!
      if (x - R - 1 >= 0) for (let k = 0; k < K; k++) acc[k] = acc[k]! - cols[(x - R - 1) * K + k]!
      if (lab[y * w + x]! === 255) continue
      let best = 0; for (let k = 1; k < K; k++) if (acc[k]! > acc[best]!) best = k
      const p = (y * w + x) * 4; d[p] = mid[best * 3]!; d[p + 1] = mid[best * 3 + 1]!; d[p + 2] = mid[best * 3 + 2]!; d[p + 3] = 255
    }
  }
  q.putImageData(img, 0, 0); return t
}

/** Outlines of what is opaque: marching squares on a coarse grid, joined into lines. */
function contours(c: HTMLCanvasElement, step = 3) {
  const { width: w, height: h } = c, d = read(c).getImageData(0, 0, w, h).data, nx = Math.floor(w / step) + 2, ny = Math.floor(h / step) + 2
  const v = new Uint8Array(nx * ny)
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const x = Math.min(w - 1, i * step), y = Math.min(h - 1, j * step); v[j * nx + i] = d[(y * w + x) * 4 + 3]! > 110 ? 1 : 0 }
  const next = new Map<number, number[]>(), H2 = (i: number, j: number) => (j * nx + i) * 2, V = (i: number, j: number) => (j * nx + i) * 2 + 1
  const link = (a: number, b: number) => { let l = next.get(a); if (!l) next.set(a, (l = [])); l.push(b); let m = next.get(b); if (!m) next.set(b, (m = [])); m.push(a) }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const code = v[j * nx + i]! | (v[j * nx + i + 1]! << 1) | (v[(j + 1) * nx + i + 1]! << 2) | (v[(j + 1) * nx + i]! << 3)
    if (!code || code === 15) continue
    const T = H2(i, j), B = H2(i, j + 1), L = V(i, j), R = V(i + 1, j)
    const seg = [[], [[L, T]], [[T, R]], [[L, R]], [[R, B]], [[L, T], [R, B]], [[T, B]], [[L, B]], [[B, L]], [[T, B]], [[T, R], [B, L]], [[R, B]], [[L, R]], [[T, R]], [[L, T]]][code] as number[][]
    for (const [p, q] of seg) link(p!, q!)
  }
  const point = (k: number): [number, number] => { const n = k >> 1, i = n % nx, j = (n / nx) | 0; return k & 1 ? [i * step, (j + 0.5) * step] : [(i + 0.5) * step, j * step] }
  const seen = new Set<number>(), lines: [number, number][][] = []
  for (const start of next.keys()) {
    if (seen.has(start)) continue
    const line: [number, number][] = []; let k: number | undefined = start
    while (k !== undefined) { seen.add(k); line.push(point(k)); k = next.get(k)!.find((n) => !seen.has(n)) }
    if (line.length > 6) { for (let pass = 0; pass < 2; pass++) for (let i = 1; i < line.length - 1; i++) line[i] = [(line[i - 1]![0] + 2 * line[i]![0] + line[i + 1]![0]) / 4, (line[i - 1]![1] + 2 * line[i]![1] + line[i + 1]![1]) / 4]; lines.push(line) }
  }
  return lines
}

const HEAD = ['head', 'eyesOpen', 'eyesClosed', 'mouthShut', 'mouthOpen', 'front', 'hat', 'earL', 'earR', 'pupils', 'browL', 'browR']
const cache = new Map<string, Sprite>()
/** A guest at this height in pixels: arms turn about their shoulders and the head about the neck (degrees, clockwise on the paper). */
export function sprite(id: string, height: number, flip = false, line = 5): Sprite | null {
  const art = ready.get(id); if (!art) return null
  const name = `${id}|${Math.round(height)}|${flip}|${line}`
  let s = cache.get(name)
  if (s) return s
  const { j, images } = art, k = j.texelsPerUnit, rig = j.rig, my = known[id] ?? {}, grip = j.grip ?? [0, 0]
  const seen = (n: string) => my.show?.includes(n) || !(HIDDEN.includes(n) || n.includes('_') || my.hide?.includes(n))
  type Q = { n: string; p: Part; a: number; piv: [number, number] }
  const placed: Q[] = j.order.flatMap((n): Q[] => {
    if (n === 'fan' && j.fan) return j.fan.flatMap(([leaf, deg]) => (j.layers[leaf] ?? []).slice(0, 1).map((p) => ({ n: 'fan', p, a: (-deg * Math.PI) / 180, piv: [grip[0], -grip[1]] as [number, number] })))
    const p = j.layers[n]?.[0]; if (!p || !seen(n)) return []
    let deg = 0, piv: [number, number] = [0, 0]
    if (n === 'armL' && rig.shoulderL) { deg = my.armL ?? 0; piv = rig.shoulderL } else if ((n === 'armR' || n === 'propRb' || n.startsWith('propR_')) && rig.shoulderR) { deg = my.armR ?? 0; piv = rig.shoulderR } else if (HEAD.includes(n) && id !== 'tanuki') { deg = my.head ?? 0; piv = rig.neck }
    return [{ n, p, a: (deg * Math.PI) / 180, piv: [piv[0], -piv[1]] }]
  })
  const turn = (q: Q, x: number, y: number): [number, number] => { const c = Math.cos(q.a), sn = Math.sin(q.a), dx = x - q.piv[0], dy = y - q.piv[1]; return [q.piv[0] + dx * c - dy * sn, q.piv[1] + dx * sn + dy * c] }
  const corners = (q: Q) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => turn(q, q.p.ux + (u! * q.p.w) / k, -q.p.uy + (v! * q.p.h) / k))
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (const q of placed) for (const [x, y] of corners(q)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const sc = height / (y1 - y0), pad = 8, w = Math.ceil((x1 - x0) * sc + pad * 2), h = Math.ceil(height + pad * 2)
  const at = (x: number, y: number): [number, number] => { const px = (x - x0) * sc + pad; return [flip ? w - px : px, (y - y0) * sc + pad] }
  const fill = canvas(w, h), fg = read(fill), key = canvas(w, h), kg = read(key)
  for (const q of placed) {
    const { p } = q, box = corners(q).map((v) => at(...v))
    const bx = Math.max(0, Math.floor(Math.min(...box.map((v) => v[0])) - 4)), by = Math.max(0, Math.floor(Math.min(...box.map((v) => v[1])) - 4))
    const c = canvas(Math.min(w, Math.max(...box.map((v) => v[0])) + 4) - bx, Math.min(h, Math.max(...box.map((v) => v[1])) + 4) - by), g = read(c)
    g.translate(-bx, -by); if (flip) { g.translate(w, 0); g.scale(-1, 1) } g.translate(pad, pad); g.scale(sc, sc); g.translate(-x0, -y0)
    g.translate(q.piv[0], q.piv[1]); g.rotate(q.a); g.translate(-q.piv[0], -q.piv[1]); g.drawImage(images[p.a]!, p.x, p.y, p.w, p.h, p.ux, -p.uy, p.w / k, p.h / k)
    const face = /^(eyes|mouth|pupils|brow)/.test(q.n)
    // no tooth over closed lips: her fang is painted into this corner of the layer
    if (id === 'kitsune' && q.n === 'mouthShut') g.clearRect(p.ux + (0.705 * p.w) / k, -p.uy + (0.5 * p.h) / k, (0.17 * p.w) / k, (0.5 * p.h) / k)
    fg.drawImage(c, bx, by); kg.globalCompositeOperation = 'destination-out'; kg.drawImage(c, bx, by); kg.globalCompositeOperation = 'source-over'
    if (face) continue
    const f = c.width * c.height > 1600 ? flat(c, c.width * c.height > 40000 ? 5 : 4, Math.min(0.5, 340 / height)) : null
    if (f) { fg.save(); fg.globalAlpha = 0.9; fg.globalCompositeOperation = 'source-atop'
      // only where this part is: the blocks, clipped to it
      const t = canvas(c.width, c.height), tg = read(t); tg.drawImage(f, 0, 0, c.width, c.height); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(c, 0, 0); fg.drawImage(t, bx, by); fg.restore() }
    kg.save(); kg.translate(bx, by); kg.strokeStyle = KEY; kg.lineWidth = line; kg.lineJoin = 'round'; kg.lineCap = 'round'
    for (const l of contours(c)) { kg.beginPath(); l.forEach((pt, i) => (i ? kg.lineTo(...pt) : kg.moveTo(...pt))); if (Math.hypot(l[0]![0] - l[l.length - 1]![0], l[0]![1] - l[l.length - 1]![1]) < 8) kg.closePath(); kg.stroke() }
    kg.restore()
  }
  const hand: [number, number][] = []
  for (const n of ['armR', 'armL', 'fanArm', 'armChest']) { const q = placed.find((v) => v.n === n); if (q) hand.push(at(...turn(q, q.p.ux + q.p.w / k / 2, -q.p.uy + (q.p.h / k) * 0.86))) }
  if (!hand.length) hand.push([w / 2, h * 0.6])
  const fp = placed.filter((q) => /^(eyes|mouth|pupils|brow)/.test(q.n)).flatMap((q) => corners(q).map((v) => at(...v)))
  let face: Sprite['face'] = [w * 0.3, h * 0.1, w * 0.7, h * 0.35]
  if (fp.length) { const xs = fp.map((v) => v[0]), ys = fp.map((v) => v[1]), a = Math.min(...xs), b = Math.min(...ys), c = Math.max(...xs), d = Math.max(...ys); face = [a - 0.08 * (c - a), b - 0.25 * (d - b), c + 0.08 * (c - a), d + 0.12 * (d - b)] }
  s = { id, fill, key, w, h, foot: at(0, 0), hand, face }
  cache.set(name, s)
  if (cache.size > 40) cache.delete(cache.keys().next().value!)
  return s
}
