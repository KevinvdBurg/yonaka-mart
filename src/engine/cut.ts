// Cuts a painted model's list of triangles into pieces that lie together, each with coarser lists behind the full one.
// Used by tools/pack/cuts.mjs, which does it once and stores the result, and by chunks.ts when there is nothing stored. No three.js in here.
type Simplify = (indices: Uint32Array, points: Float32Array, stride: number, target: number, error: number, flags: never[]) => [Uint32Array, number]
export type Level = { off: number; start: number; count: number }
export type Piece = { ids: Uint32Array; levels: Level[]; box: [number, number, number, number, number, number] }
/** How far a coarser list may be off, in metres. */
const OFF = [0.003, 0.01, 0.03, 0.09]
/** How many triangles a piece may have, and the size in metres below which it is left whole. */
export const MOST = 7000
const SMALL = 1.2

export function cutUp(index: ArrayLike<number>, xyz: Float32Array, scale: number, simplify: Simplify): Piece[] {
  const n = index.length / 3, mids = new Float32Array(n * 3), out: Piece[] = []
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) mids[t * 3 + k] = (xyz[index[t * 3]! * 3 + k]! + xyz[index[t * 3 + 1]! * 3 + k]! + xyz[index[t * 3 + 2]! * 3 + k]!) / 3
  const cut = (list: Uint32Array, deep: number) => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]
    for (const t of list) for (let k = 0; k < 3; k++) { const v = mids[t * 3 + k]!; if (v < lo[k]!) lo[k] = v; if (v > hi[k]!) hi[k] = v }
    const size = hi.map((v, k) => v - lo[k]!), long = size.indexOf(Math.max(...size))
    if (list.length > MOST && size[long]! * scale > SMALL && deep < 12) {
      const middle = (lo[long]! + hi[long]!) / 2, a = list.filter((t) => mids[t * 3 + long]! < middle), b = list.filter((t) => mids[t * 3 + long]! >= middle)
      if (a.length && b.length) { cut(a, deep + 1); cut(b, deep + 1); return }
    }
    const own = new Map<number, number>(), back: number[] = [], box: Piece['box'] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], full = new Uint32Array(list.length * 3)
    list.forEach((t, i) => { for (let k = 0; k < 3; k++) { const at = index[t * 3 + k]!; let o = own.get(at); if (o === undefined) { own.set(at, (o = back.length)); back.push(at); for (let j = 0; j < 3; j++) { const v = xyz[at * 3 + j]!; if (v < box[j]!) box[j] = v; if (v > box[j + 3]!) box[j + 3] = v } } full[i * 3 + k] = o } })
    const points = new Float32Array(back.length * 3); back.forEach((at, i) => { for (let k = 0; k < 3; k++) points[i * 3 + k] = xyz[at * 3 + k]! * scale })
    const lists: Uint32Array[] = [full], levels: Level[] = [{ off: 0, start: 0, count: full.length }]; let end = full.length
    // Close by, open edges stay where they are: a label is an open sheet a few millimetres off its packet, and moving it sinks it.
    for (const off of OFF) { const [less] = simplify(lists.at(-1)!, points, 3, 0, off, (off < 0.02 ? ['ErrorAbsolute', 'Prune', 'LockBorder'] : ['ErrorAbsolute', 'Prune']) as never[]); if (!less.length || less.length > lists.at(-1)!.length * 0.85) continue; lists.push(less); levels.push({ off, start: end, count: less.length }); end += less.length }
    const ids = new Uint32Array(end); let to = 0; for (const l of lists) for (const o of l) ids[to++] = back[o]!
    out.push({ ids, levels, box })
  }
  cut(Uint32Array.from({ length: n }, (_, i) => i), 0)
  return out
}
/** A number that changes when the model does, so an old stored cut is never used. `points` is the raw list as it lies in the file. */
export function mark(index: ArrayLike<number>, points: ArrayBufferView, scale: number) {
  let h = 2166136261; const add = (v: number) => { h = Math.imul(h ^ v, 16777619) >>> 0 }, bits = new Uint8Array(points.buffer, points.byteOffset, points.byteLength)
  add(index.length); add(bits.length); add(Math.round(scale * 1e6)); for (let i = 0; i < index.length; i += 7) add(index[i]!); for (let i = 0; i < bits.length; i += 11) add(bits[i]!)
  return h.toString(36)
}
/** What public/models/<model>.cut holds, zipped: the length of the list, the list itself as JSON, then all indices, packed by meshoptimizer. */
export type Stored = Record<string, { mark: string; pieces: { levels: Level[]; box: Piece['box']; count: number; at: number; bytes: number }[] }>
