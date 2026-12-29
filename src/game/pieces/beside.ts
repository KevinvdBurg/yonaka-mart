// The small things on the counter that a regular reaches for: the pot of mustard, the chopsticks in their jar, the paper bags.
// One press and the hand puts one down in front of whoever waits. What is down is kept in the story (engine.ts, `beside`); this only shows it.
import * as THREE from 'three/webgpu'
import type { Actor } from '../contracts'
import { reach } from '../hands/reach'
import { solid } from '../props'
import type { Engine } from '../story/engine'
import type { Beside } from '../story/parse'
import { box, join, tube, turned, type V3 } from './kit'

const TOP = 0.95, S = THREE.MathUtils.smoothstep
const NAMES: Record<Beside, string> = { mustard: 'Mustard', chopsticks: 'Chopsticks', bag: 'Paper bag' }
/** Where each stands when nobody needs it. The chopsticks are drawn from the jar that was always there. */
const HOME: Record<Beside, V3> = { mustard: [-0.6, TOP, -1.62], chopsticks: [-0.77, TOP + 0.07, -1.42], bag: [0.57, TOP, -1.67] }
/** Where it lies before a guest, across from the middle of them. Two pairs lie side by side. */
const DOWN: Record<Beside, [x: number, z: number, turn: number][]> = { mustard: [[-0.17, -1.47, 0.6]], chopsticks: [[0.12, -1.47, 0.12], [0.2, -1.47, -0.1]], bag: [[-0.1, -1.49, 1.45]] }
const made: Partial<Record<Beside, THREE.BufferGeometry>> = {}
const geometry = (t: Beside) => (made[t] ??= t === 'mustard' ? join([
  turned('#3f6f73', [[0, 0], [0.026, 0], [0.036, 0.012], [0.038, 0.034], [0.031, 0.05], [0.027, 0.05], [0.027, 0.042], [0, 0.042]], [0, 0, 0]),
  tube('#e2ab2e', 0.0265, 0.004, [0, 0.0435, 0]), tube('#b98548', 0.0035, 0.075, [0.017, 0.066, 0], [0, 0, -0.5]),
]) : t === 'chopsticks' ? join([
  ...[-1, 1].map((s) => tube('#d9a765', 0.0042, 0.2, [s * 0.006, 0.0045, 0], [Math.PI / 2, 0, s * 0.012], 0.003, 6)), box('#f3e6cc', [0.026, 0.0105, 0.07], [0, 0.0055, 0.055]), box('#c4553b', [0.0265, 0.011, 0.01], [0, 0.0055, 0.032]),
]) : join([
  box('#c99a62', [0.15, 0.006, 0.23], [0, 0.003, 0]), box('#b38450', [0.151, 0.0075, 0.03], [0, 0.0035, 0.1]), box('#e9d3a8', [0.06, 0.0072, 0.045], [0, 0.0034, -0.03]),
]))
type Thing = { t: Beside; k: number; o: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; turn: number; turns: number; at: number }

/** One of them for the hand to hold. */
export const besideProp = (name: string) => solid(geometry(name.slice(7) as Beside))

export function createBeside(o: { engine: () => Engine | null; shop: () => THREE.Object3D; guest: (who: string) => Actor | undefined; put: () => void; /** What the hands hold has changed. */ hands: () => void; eye: () => THREE.Vector3; reduced: () => boolean }) {
  const group = new THREE.Group(), stock = new Map<Beside, THREE.Object3D>(), lying: Thing[] = []; group.name = 'beside'
  for (const t of Object.keys(HOME) as Beside[]) {
    const g = new THREE.Group(); g.position.set(...HOME[t]); stock.set(t, g); group.add(g)
    if (t === 'chopsticks') { const jar = new THREE.Object3D(); g.add(jar) /* painted into the shop */ } else for (let i = 0; i < (t === 'bag' ? 5 : 1); i++) { const m = solid(geometry(t)); m.position.y = i * 0.0065; m.rotation.y = Math.sin(i * 2.3) * 0.07; g.add(m) }
  }
  let mine = false
  /** It lies there, and only then does the story hear of it. */
  const put = (t: Beside) => { mine = !o.reduced(); if (o.engine()?.lay(t)) o.put(); else mine = false }
  const hots = (Object.keys(HOME) as Beside[]).map((t) => ({
    id: 'beside:' + t, at: new THREE.Vector3(...HOME[t]).add(new THREE.Vector3(0, t === 'bag' ? 0.02 : 0.03, 0)), reach: 2.2, wide: 0.45,
    ...(t === 'chopsticks' ? {} : { thing: stock.get(t)! }), label: () => (!hand && o.engine()?.canLay(t) ? NAMES[t] : null), act: () => { if (o.reduced()) put(t); else { hand = t; held = 0.5; o.hands() } },
  }))
  /** Seconds that it is still in your own hand. `mine`: the next thing that lies down comes from there. */
  let held = 0, hand: Beside | null = null
  return {
    /** For the hands: what they are putting down just now. */
    get hand() { return hand ? 'beside_' + hand : undefined },
    hots: () => hots,
    update(dt: number) {
      const shop = o.shop(); if (group.parent !== shop) shop.add(group)
      if (held > 0) { held -= dt; reach.out = 0.9; if (held <= 0) { const t = hand!; hand = null; reach.out = 0; o.hands(); put(t) } }
      const x = o.engine()?.s.beside, down = x?.down ?? []
      // what is down follows the story, also after a reload or when the guest has gone
      for (let i = lying.length - 1; i >= 0; i--) { const l = lying[i]!; if (down.filter((d) => d === l.t).length <= l.k) { group.remove(l.o); lying.splice(i, 1) } }
      const count: Partial<Record<Beside, number>> = {}
      for (const t of down) {
        const k = count[t] = (count[t] ?? -1) + 1; if (lying.some((l) => l.t === t && l.k === k)) continue
        const [dx, z, turn] = DOWN[t][Math.min(k, DOWN[t].length - 1)]!, mid = THREE.MathUtils.clamp(o.guest(x!.who)?.object.position.x ?? 0, -0.1, 0.95)
        const m = solid(geometry(t)); group.add(m); lying.push({ t, k, o: m, from: new THREE.Vector3(...HOME[t]), to: new THREE.Vector3(mid + dx, TOP + 0.001, z), turn, turns: 0, at: o.reduced() ? 1 : 0 })
        if (mine) { const l = lying.at(-1)!; mine = false; l.from.copy(l.to).lerp(o.eye(), 0.3) }
      }
      stock.get('mustard')!.visible = !down.includes('mustard') && hand !== 'mustard'
      for (const l of lying) if (l.turns < 1) { l.at = Math.min(1, l.at + dt / (l.from.y > TOP + 0.1 ? 0.22 : 0.6)); l.turns = l.at; const e = S(l.at, 0, 1); l.o.position.lerpVectors(l.from, l.to, e); l.o.position.y += Math.sin(Math.PI * e) * (l.from.y > TOP + 0.1 ? 0 : 0.1); l.o.rotation.y = l.turn * e }
    },
  }
}
