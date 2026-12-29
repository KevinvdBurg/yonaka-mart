// A rice cracker close by, turned over in the hand: the way of looking of hands/handles.ts, with the same keys.
// It wraps the hands instead of being one of their jobs, so that nothing in hands/index.ts has to know about it.
import * as T from 'three/webgpu'
import type { HandsHost } from '../contracts'
import { CRACKERS, crackerShape, THICK, WIDE, type Cracker } from '../pieces/crackers'
import { keyName } from '../ui/guidance'
import type { GameHands } from './index'
import { grips } from './grips'
import type { Order, V3 } from './hand'
import { stage } from './stage'
import { prepare } from './store'

const ease = (v: number) => T.MathUtils.smoothstep(v, 0, 1), HALF = Math.PI
/** Beside their face, so that you see them wait; and how high the tin stands. */
const BESIDE = 0.2, LOW = -0.27
/** Which one was looked at last: a game that was paused goes on there. */
let at = 0

function crackers(host: HandsHost, parent: T.Object3D, resolve: (r: Cracker | null) => void, orders?: Order[]) {
  const s = stage(parent as T.Group, host, orders), { group } = s, set = host.settings(), still = set.reducedMotion
  // the tin they come out of, low on the left
  const tin = group(-0.36, LOW, -0.05); tin.rotation.set(0.62, 0.3, 0)
  s.shape('#8f2f2a', 0.27, 0.15, 0.2, 0, 0, 0, tin); s.shape('#e9c98a', 0.274, 0.022, 0.204, 0, 0.028, 0, tin); s.shape('#3a1c14', 0.246, 0.004, 0.176, 0, 0.075, 0, tin)
  for (const [x, z, lean] of [[-0.01, -0.045, -0.06], [0.015, 0, 0.05], [-0.02, 0.045, -0.02]] as const) { const o = s.shape('#c98238', 0.19, 0.13, 0.024, x, 0.075, z, tin); o.rotation.set(-0.12, 0, lean) }
  const held = group(BESIDE, 0.045, 0), turn = group(0, 0, 0, held), hand = group(0, 0, 0, held); held.rotation.x = -0.08
  const slab = (): V3[] => Array.from({ length: 1300 }, (_, i) => { const u = ((i * 0.7548777) % 1) * 2 - 1, v = ((i * 0.5698403) % 1) * 2 - 1; return [u * WIDE * 0.97, v * WIDE * 0.97, (i % 2 ? 1 : -1) * THICK] })
  s.hold('cracker', 1, slab, { ...grips.pinch, at: [WIDE * 0.86, -WIDE * 0.62, 0] }, hand)
  const ink = s.solid(new T.BoxGeometry(0.02, 0.02, 0.004), '#d08a3c', 0, 0, 0, turn) // inside the cracker: it brings the paint and the line of the hands
  const shown: Partial<Record<Cracker, T.Mesh>> = {}
  const bring = (k: Cracker) => { const g = crackerShape(k), m = new T.Mesh(g, ink.material); m.add(new T.Mesh(g, (ink.children[0] as T.Mesh).material)); m.traverse((o) => { o.renderOrder = 990; o.frustumCulled = false }); m.visible = false; turn.add(m); return (shown[k] = m) }
  s.root.traverse((o) => (o.frustumCulled = false))
  let age = 0, fresh = 0, since = 9, yaw = 0, goal = 0, ending = -1, over = false, down = false, told = '', picked: Cracker | null = null
  const tip = () => {
    const k = set.keys, free = !/^Arrow/.test(k.left) && !/^Arrow/.test(k.right), t = `${free ? `${keyName(k.left)} and ${keyName(k.right)}` : '↑ and ↓'} turn it  ·  ← → another  ·  Press for this one`
    if (t !== told) { told = t; host.tip(t) }
  }
  function finish() { if (over) return; over = true; s.dispose(); resolve(picked) }
  return {
    cancel() { if (ending < 0) picked = null; finish() },
    wheel(step: number) { if (ending >= 0 || !step) return; at = (at + CRACKERS.length + Math.sign(step)) % CRACKERS.length; fresh = 0; yaw = goal = 0; host.sound('pick') },
    /** Always right over: seen from its edge there is nothing to see. */
    quarter(step: number) { if (ending >= 0) return; goal = (Math.round(goal / HALF) + Math.sign(step)) * HALF; since = 9; host.sound('cloth') },
    move(dx: number) { if (!dx || ending >= 0) return; goal += dx * 0.008; since = 0 },
    press(p: boolean) { if (p === down) return; down = p; if (!p || ending >= 0 || age < 0.35) return; ending = 0; picked = CRACKERS[at]!; host.sound('pick') },
    update(dt: number) {
      dt = Math.min(dt, 0.1); age += dt; fresh += dt; since += dt; if (ending >= 0) ending += dt
      const k = CRACKERS[at]!; if (!shown[k]) bring(k); else if (age > 0.5) { const next = CRACKERS.find((x) => !shown[x]); if (next) bring(next) } // one in a picture, or it stutters
      for (const x of CRACKERS) if (shown[x]) shown[x].visible = x === k
      if (since > 0.6 && since < 8) goal = Math.round(goal / HALF) * HALF // let go with the mouse, it falls onto one of its sides
      yaw += (goal - yaw) * (still ? 1 : 1 - Math.exp(-dt * 10)); turn.rotation.y = yaw
      const open = Math.abs(Math.sin(yaw)); hand.position.set(0.05 * open, -0.07 * open, 0) // the fingers let go for as long as it turns
      const go = still ? (ending > 0.2 ? 1 : 0) : Math.max(1 - ease(Math.min(fresh / 0.3, age / 0.4)), ease(ending / 0.3))
      held.position.set(BESIDE - 0.4 * go * (ending < 0 ? 1 : 0), 0.045 - 0.6 * go, 0); tin.position.y = LOW - (still ? 0 : 0.3 * Math.max(1 - ease(age / 0.4), ease(ending / 0.3)))
      if (ending < 0) tip()
      if (ending > 0.3) finish()
    },
  }
}

export type WithCrackers = GameHands & { /** Which one was taken, or null when they were put back. */ crackers(): Promise<Cracker | null> }
export function withCrackers(hands: GameHands, host: HandsHost): WithCrackers {
  const root = () => host.camera.getObjectByName('hands')!; let one: ReturnType<typeof crackers> | undefined
  prepare([() => { const orders: Order[] = []; crackers({ ...host, tip: () => {}, sound: () => {} }, root(), () => {}, orders).cancel(); return orders }])
  return {
    get busy() { return !!one || hands.busy },
    crackers() { hands.cancel(); return new Promise((resolve) => { one = crackers(host, root(), (r) => { one = undefined; host.tip(null); resolve(r) }); one.update(0) }) },
    cancel() { if (one) one.cancel(); else hands.cancel() },
    move(dx, dy) { if (one) one.move(dx); else hands.move(dx, dy) },
    wheel(step) { if (one) one.wheel(step); else hands.wheel(step) },
    quarter(step) { if (one) one.quarter(step); else hands.quarter(step) },
    press(p) { if (one) one.press(p); else hands.press(p) },
    update(dt, t) { hands.update(dt, t); one?.update(dt) },
    hold: hands.hold, lower: hands.lower, wave: hands.wave, start: hands.start, sample: hands.sample,
  }
}
