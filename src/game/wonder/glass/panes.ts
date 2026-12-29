import * as THREE from 'three/webgpu'

/** One pane of glass between its bars: left, bottom, width and height in metres, in the plane of its mesh. */
export type Light = [number, number, number, number]
/** A sheet of glass. `at` and `turn` place it; local +Z looks at the viewer. */
export type Sheet = { at: [number, number, number]; turn: number; lights: Light[] }

const grid = (x0: number, x1: number, cols: number, rows: [number, number][]): Light[] =>
  Array.from({ length: cols }, (_, i) => rows.map(([a, b]): Light => [x0 + ((x1 - x0) * i) / cols, a, (x1 - x0) / cols, b - a])).flat()

// Every number below is read from the Blender scenes and checked with rays against the exported models.
export const shopFront: Sheet = {
  at: [0, 0, 3.585], turn: Math.PI, // local x = -place x
  lights: [...grid(1.45, 3.7, 3, [[0.92, 1.92], [1.92, 2.32]]), ...grid(-4.05, -1.55, 3, [[0.86, 1.92], [1.92, 2.32]]), ...grid(-0.85, 0.85, 4, [[2.3, 2.52]])],
}
/** Glass of one door leaf, in the leaf's own space. */
export const doorLeaf: Sheet = { at: [0, 0, 0], turn: Math.PI, lights: grid(-0.34, 0.34, 2, [[-0.255, 0.1], [0.1, 0.55], [0.55, 0.99]]) }
export const roomWindow: Sheet = { at: [0, 0, -1.862], turn: 0, lights: grid(-0.25, 1.25, 3, [[0.78, 1.22], [1.22, 1.66]]) }
export const trainSide: Sheet = {
  at: [0, 0, 0], turn: 0, // in the train's space, centred on the world origin
  lights: [[-2.86, -2.16], [-1.94, -1.24], [1.24, 1.94], [2.16, 2.86]].flatMap(([a, b]) => grid(a!, b!, 1, [[0.95, 1.49], [1.5, 1.7]])),
}
export const hutFront: Sheet = { at: [0, 0, 0], turn: 0, lights: grid(-0.33, 0.33, 3, [[-0.3, 0], [0, 0.3]]) }
export const hutLeft: Sheet = { at: [0, 0, 0], turn: 0, lights: grid(-0.34, 0.34, 3, [[-0.33, 0], [0, 0.33]]) }

/** One mesh per sheet. Each corner knows its place in its pane, the pane's size and the hole in the wall that it may look through. */
export function sheetGeometry(lights: Light[], seed: number): THREE.BufferGeometry {
  const pos: number[] = [], pane: number[] = [], hole: number[] = [], id: number[] = [], index: number[] = []
  // panes that touch share one hole, so a drop can look past its own bars
  const holes = lights.map((l) => [...l] as Light)
  for (let again = true; again; ) {
    again = false
    for (const a of holes) for (const b of holes) {
      if (a === b || a.every((v, i) => v === b[i])) continue
      if (Math.abs(a[0] - b[0]) > Math.max(a[2], b[2]) + 0.001 || a[0] > b[0] + b[2] + 0.02 || b[0] > a[0] + a[2] + 0.02 || a[1] > b[1] + b[3] + 0.02 || b[1] > a[1] + a[3] + 0.02) continue
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.max(a[0] + a[2], b[0] + b[2]) - x, h = Math.max(a[1] + a[3], b[1] + b[3]) - y
      a.splice(0, 4, x, y, w, h); b.splice(0, 4, x, y, w, h); again = true
    }
  }
  lights.forEach(([x, y, w, h], i) => {
    const n = pos.length / 3, o = holes[i]!
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      pos.push(x + u * w, y + v * h, 0); pane.push(u * w, v * h, w, h); hole.push(o[0], o[1], o[0] + o[2], o[1] + o[3]); id.push(seed + i)
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('pane', new THREE.Float32BufferAttribute(pane, 4))
  g.setAttribute('hole', new THREE.Float32BufferAttribute(hole, 4)); g.setAttribute('paneId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(index)
  g.computeBoundingSphere(); return g
}
