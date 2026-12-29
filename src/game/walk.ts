// How a person gets from one spot to another without walking through the furniture. Only numbers, so it can be checked without a screen.
// Every solid thing is a box on the floor. Its corners, pushed outwards a little, are the only points where a shortest way ever bends.
export type Box = readonly [number, number, number, number] // x0, z0, x1, z1
export type Spot = readonly [number, number]

/** The shop floor, in shop coordinates. places.ts builds the player's ground from the same lists. */
export const shopFloor = {
  bounds: [-4.4, -3.2, 4.4, 3.4] as [number, number, number, number],
  /** Counter, kitchen, two shelves, fridge, chilled case, magazine rack, window seat. */
  solid: [[-2.2, -1.95, 3.2, -1.25], [-1.7, -3.5, 3.0, -2.9], [-3.4, 0.9, -1.2, 1.7], [1.2, 0.9, 3.4, 1.7], [-4.6, -1, -3.95, 2.6], [3.95, -0.8, 4.6, 1.8], [-3.6, 3.1, -1.6, 3.6], [2, 2.85, 4.2, 3.6]] as [number, number, number, number][],
  /** The lucky cat, and the umbrella stand and the plant by the door as the player meets them: only what is really there. The others never come near the cat. */
  slim: [[4.3, 2, 4.6, 2.35], [1.1, 3.1, 1.5, 3.6], [-1.4, 3.15, -1, 3.6]] as [number, number, number, number][],
  /** The crate of bottles, the umbrella stand and the plant, as wide as the others walk round them. */
  low: [[0.82, 1, 1.2, 1.62], [1, 3, 1.5, 3.6], [-1.4, 3.02, -0.86, 3.6]] as [number, number, number, number][],
  /** For the player only: bare walls, so that no view is ever filled by one of them. The others keep to the middle by themselves. */
  walls: [[4.39, -3.6, 5, -0.8], [4.39, 1.8, 5, 3.6], [-5, -3.6, -4.39, -1], [-5, 2.6, -4.39, 3.6], [-5, -4, -1.7, -3.17], [2.9, -4, 3.6, -3.17], [4.15, -1.11, 5, -0.8], [-5, -1.36, -4.15, -1], [-5, 3.1, -3.6, 4], [0.82, 3.3, 1.2, 4], [-1.2, 3.3, -0.82, 4]] as [number, number, number, number][],
  stands: { counter: [0, 0, -0.62], counter2: [0.95, 0, -0.45], stand: [1.02, 0, 2.66], stand2: [-1.0, 0, -0.35], seat: [3.0, 0, 2.95], bench: [2.25, 0, 2.95], stockroom: [-3.71, 0, -2.82], stool: [-1.3, 0, -0.78], far: [0.4, 0, 2.6], workroom: [4.0, 0, -3.02], party1: [-1.0, 0, 0.35], party2: [-0.01, 0, 1.41], party3: [-0.71, 0, 1.7], party4: [0.42, 0, 2.3], party6: [-0.07, 0, 2.41], party5: [-1.15, 0, 2.8] } as Record<string, [number, number, number]>,
}
/** How far a person stays from things. */
export const MARGIN = 0.28
/** Half the width of the player (player.ts, R). */
const BODY = 0.24

/** What a bought thing covers on the floor: the outline of its model where places.ts stands it (wareSpots). What is on the counter or a wall, and the flat rug, have none. */
export const wareBoxes: Record<string, Box> = { plant: [-4.37, 2.77, -3.87, 3.33], lamp: [4.04, 2.44, 4.4, 2.8], kotatsu: [2.46, 1.69, 3.64, 2.87], jukebox: [-4.29, -2.46, -3.91, -1.8], aquarium: [4.09, -2.43, 4.47, -1.57] }
const sets = new Map<string, readonly Box[]>()
/** Everything the others walk round, with what has been bought. One list for each set of things, so its net is worked out once. */
export function furnished(owned: readonly string[]): readonly Box[] {
  const ids = Object.keys(wareBoxes).filter((id) => owned.includes(id)), key = ids.join()
  let all = sets.get(key); if (!all) sets.set(key, (all = [...shopFloor.solid, ...shopFloor.low, ...ids.map((id) => wareBoxes[id]!)]))
  return all
}
/** Puts the bought things into the player's furniture, and takes them out. One that the player already stands in waits until they have stepped off, so nobody is ever stuck. */
export function underfoot(solid: Box[], owned: readonly string[], x: number, z: number, boxes = wareBoxes) {
  for (const [id, box] of Object.entries(boxes)) { const i = solid.indexOf(box), want = owned.includes(id) && !within(box, x, z, BODY); if (want && i < 0) solid.push(box); else if (!want && i >= 0) solid.splice(i, 1) }
}

/** With the kotatsu in front of the window seat nobody can walk up to it: one steps in at its near end and moves along the bench, behind the table. */
export const scoot = { step: [2.17, 2.56] as Spot, end: [2.25, 2.95] as Spot }
const behind = (p: Spot) => p[0] > 2.4 && p[0] < 3.8 && p[1] > 2.87
/** The way through the shop with what has been bought. The last point is exactly `to`. */
export function wayTo(from: Spot, to: Spot, owned: readonly string[]): Spot[] {
  const solids = furnished(owned), out = owned.includes('kotatsu') && behind(from), into = owned.includes('kotatsu') && behind(to), { step, end } = scoot
  if (out && (into || far(to, end) < 0.01)) return [to]
  if (into && far(from, end) < 0.01) return [to]
  return [...(out ? [end, step] : []), ...route(out ? step : from, into ? step : to, solids, shopFloor.bounds), ...(into ? [end, to] : [])]
}

const EPS = 1e-4 // a way that just touches a pushed-out corner is free
const within = (b: Box, x: number, z: number, m: number) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m
/** Does the straight line from a to b run through this box, made `m` larger all round? */
export function crosses(a: Spot, b: Spot, box: Box, m = 0): boolean {
  let t0 = 0, t1 = 1
  for (const k of [0, 1] as const) {
    const lo = box[k] - m, hi = box[k + 2]! + m, d = b[k] - a[k]
    if (Math.abs(d) < 1e-12) { if (a[k] <= lo || a[k] >= hi) return false; continue }
    const u = (lo - a[k]) / d, v = (hi - a[k]) / d
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v))
  }
  return t1 - t0 > 1e-9
}

type Net = { at: Spot[]; to: number[][] }
const nets = new WeakMap<readonly Box[], { key: string; net: Net }>()
const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** The corners and which of them see each other. The furniture stays where it is, so this is worked out once. */
function net(solids: readonly Box[], bounds: Box, m: number): Net {
  const key = m + ':' + bounds + ':' + solids.length, old = nets.get(solids); if (old?.key === key) return old.net
  const at = solids.flatMap((b): Spot[] => [[b[0] - m, b[1] - m], [b[2] + m, b[1] - m], [b[0] - m, b[3] + m], [b[2] + m, b[3] + m]])
    .filter(([x, z]) => within(bounds, x, z, -m + EPS) && !solids.some((s) => within(s, x, z, m - EPS)))
  const to = at.map((a, i) => at.flatMap((b, j) => (i !== j && !solids.some((s) => crosses(a, b, s, m - EPS)) ? [j] : [])))
  const made = { at, to }; nets.set(solids, { key, net: made }); return made
}
/** Where somebody who stands close to something first steps clear of it. Whoever stands free is there already. */
function clear(p: Spot, solids: readonly Box[], m: number): Spot {
  const tight = solids.filter((s) => within(s, p[0], p[1], m - EPS)); if (!tight.length) return p
  const xs = [p[0], ...tight.flatMap((s) => [s[0] - m, s[2] + m])], zs = [p[1], ...tight.flatMap((s) => [s[1] - m, s[3] + m])]; let best = p, near = Infinity
  for (const x of xs) for (const z of zs) { const q: Spot = [x, z], d = far(p, q); if (d < near && !solids.some((s) => within(s, x, z, m - EPS) || (!within(s, p[0], p[1], 0) /* one may step out of what one sits in */ && crosses(p, q, s, -EPS)))) { best = q; near = d } }
  return best
}

/** The shortest way that keeps `margin` from every solid: the points to walk to, one after the other. The last is exactly `to`.
 *  A start or an end inside a margin is fine; then only the step away from it, or up to it, is closer. No way at all: straight there. */
export function route(from: Spot, to: Spot, solids: readonly Box[], bounds: Box, margin = MARGIN): Spot[] {
  const a = clear(from, solids, margin), b = clear(to, solids, margin), free = (p: Spot, q: Spot) => !solids.some((s) => crosses(p, q, s, margin - EPS))
  const head = a === from ? [] : [a], tail: Spot[] = b === to ? [to] : [b, to]
  if (free(a, b)) return [...head, ...tail]
  const { at, to: sees } = net(solids, bounds, margin), n = at.length, cost = new Array<number>(n).fill(Infinity), before = new Array<number>(n).fill(-1), done = new Array<boolean>(n).fill(false)
  for (let i = 0; i < n; i++) if (free(a, at[i]!)) cost[i] = far(a, at[i]!)
  const last = at.map((p) => (free(p, b) ? far(p, b) : Infinity)); let end = -1, total = Infinity
  for (;;) {
    let i = -1; for (let k = 0; k < n; k++) if (!done[k] && cost[k]! < (i < 0 ? Infinity : cost[i]!)) i = k
    if (i < 0 || cost[i]! >= total) break
    done[i] = true; if (cost[i]! + last[i]! < total) { total = cost[i]! + last[i]!; end = i }
    for (const j of sees[i]!) { const d = cost[i]! + far(at[i]!, at[j]!); if (d < cost[j]!) { cost[j] = d; before[j] = i } }
  }
  if (end < 0) return [to]
  const way: Spot[] = []; for (let i = end; i >= 0; i = before[i]!) way.unshift(at[i]!)
  return [...head, ...way, ...tail]
}
