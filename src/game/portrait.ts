/** A flat picture of somebody, put together from their painted parts. For drawing on paper, not for the world. */
type Part = { a: number; x: number; y: number; w: number; h: number; ux: number; uy: number }
type Sheet = { unitsPerMetre: number; texelsPerUnit: number; order: string[]; atlases: { file: string }[]; layers: Record<string, Part[]>; rig?: { scale?: number }; grip?: [number, number]; fan?: [string, number, number][] }
export type Portrait = { image: HTMLCanvasElement; /** metres */ width: number; height: number; /** metres from the left edge to between the feet */ foot: number }

const base = import.meta.env.BASE_URL + 'art/cast/', hidden = ['eyesClosed', 'eyesDown', 'mouthOpen', 'backOpen', 'turned', 'held']
/** What everybody remembers them by: layers that are only here for the page, and what they replace. */
const known: Record<string, { show?: string[]; hide?: string[]; /** leaning to a side, in radians */ lean?: number }> = {
  futakuchi: { show: ['propL_rice', 'backOpen'], hide: ['backShut'] }, // the front has a rice ball, the back wants one
  kappa: { show: ['propR_cucumber'] }, taxi: { show: ['propR_can'] }, crane: { show: ['propR_cup'] }, student: { show: ['propR_can'] },
  zashiki: { show: ['propL_ball'] }, hitotsume: { show: ['held'] }, lanternghost: { show: ['mouthOpen'], hide: ['mouthShut'], lean: 0.08 }, kasa: { lean: 0.1 }, teapot: { lean: -0.08 }, singer: { show: ['mouthOpen'], hide: ['mouthShut'] },
  yamabiko: { show: ['eyesClosed'], hide: ['eyesOpen'] }, tanuki: { lean: 0.04 },
}
const done = new Map<string, Promise<Portrait | null>>()

export function portrait(id: string): Promise<Portrait | null> {
  let p = done.get(id)
  if (!p) done.set(id, (p = make(id).catch(() => null)))
  return p
}
/** The traveller is hardly there until somebody paints them. On the page they are painted: dark lines on pale paper, as cast/index.ts does it. */
function inked(i: HTMLImageElement) {
  const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0)
  const all = g.getImageData(0, 0, c.width, c.height), d = all.data, step = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }, paper = [232, 217, 184], line = [74, 66, 86]
  for (let q = 0; q < d.length; q += 4) { const a = d[q + 3]! / 255; if (!a) continue; const k = step(0.22, 0.6, a); for (let n = 0; n < 3; n++) d[q + n] = paper[n]! + (line[n]! - paper[n]!) * k; d[q + 3] = 247 * step(0.015, 0.06, a) }
  g.putImageData(all, 0, 0); return c
}
async function make(id: string): Promise<Portrait> {
  const at = id === 'tanuki' ? base.replace('cast/', '') : base, j = (await (await fetch(at + id + '.json')).json()) as Sheet, my = known[id] ?? {}
  if (id === 'tanuki') j.order = 'tail coatBack legL legR body sash coatFront fanSleeve fan fanArm fanThumb armChest head hat earL earR eyesOpen pupils browL browR mouthShut'.split(' ') // this drawing keeps its order in cast/index.ts
  const images = await Promise.all(j.atlases.map(async (a) => { const i = new Image(); i.src = at + a.file; await i.decode(); return id === 'forgotten' ? inked(i) : i }))
  const seen = (n: string) => my.show?.includes(n) || !(hidden.includes(n) || n.includes('_') || my.hide?.includes(n)), k = j.texelsPerUnit
  type Placed = { p: Part; turn: number }
  const parts: Placed[] = j.order.flatMap((n): Placed[] => (n === 'fan' && j.fan ? j.fan.flatMap(([leaf, degrees]) => j.layers[leaf]!.slice(0, 1).map((p) => ({ p, turn: (degrees * Math.PI) / 180 }))) : seen(n) ? (j.layers[n]?.slice(0, 1) ?? []).map((p) => ({ p, turn: 0 })) : []))
  // where the four corners of every part end up, with the lean of the whole figure
  const lean = -(my.lean ?? 0), c1 = Math.cos(lean), s1 = Math.sin(lean), grip = j.grip ?? [0, 0]
  const corners = parts.flatMap(({ p, turn }) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => { let x = p.ux + (u! * p.w) / k, y = p.uy - (v! * p.h) / k; if (turn) [x, y] = [grip[0] + x * Math.cos(turn) - y * Math.sin(turn), grip[1] + x * Math.sin(turn) + y * Math.cos(turn)]; return [x * c1 - y * s1, x * s1 + y * c1] as const }))
  const xs = corners.map((q) => q[0]), ys = corners.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys), y0 = Math.min(0, ...ys)
  const size = Math.min(1, 420 / (y1 - y0)), image = document.createElement('canvas'); image.width = Math.ceil((x1 - x0) * size); image.height = Math.ceil((y1 - y0) * size)
  const c = image.getContext('2d')!, metre = j.unitsPerMetre / (j.rig?.scale ?? 1)
  c.scale(size, size); c.translate(-x0, y1); c.rotate(-lean)
  for (const { p, turn } of parts) { c.save(); if (turn) { c.translate(grip[0], -grip[1]); c.rotate(-turn) } c.drawImage(images[p.a]!, p.x, p.y, p.w, p.h, p.ux, -p.uy, p.w / k, p.h / k); c.restore() }
  return { image, width: (x1 - x0) / metre, height: (y1 - y0) / metre, foot: -x0 / metre }
}
