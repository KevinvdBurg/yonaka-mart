// One umbrella handle close by, turned round in the hand: the kappa's, somebody else's, or one that turns out to be nobody's.
// Nothing is written on it. With the hook towards you, left is left.
import * as T from 'three/webgpu'
import type { Hands, HandsHost } from '../contracts'
import { handleShape, KINDS, R, type Handle } from '../pieces/handles'
import { keyName } from '../ui/guidance'
import type { Order } from './hand'
import { stage } from './stage'

/** Which handles there still are to look at, and where one left off. Whoever starts the work sets it. */
export const rack: { kinds: Handle[]; at: number; yaw: number } = { kinds: [], at: 0, yaw: 0 }
/** How one takes it out of the stand: the hook to the left and a little away. */
export const REST = -1.9
const Q = Math.PI / 2, ease = (v: number) => T.MathUtils.smoothstep(v, 0, 1)

export function handles(host: HandsHost, parent: T.Group, auto: boolean, resolve: (r: Awaited<ReturnType<Hands['start']>>) => void, orders?: Order[]) {
  const s = stage(parent, host, orders), { group } = s, set = host.settings(), still = set.reducedMotion
  const held = group(0, -0.012, 0), turn = group(0, 0, 0, held); held.rotation.x = 0.1
  s.grip(1, R, 0, held).position.y = -0.242
  const ink = s.solid(new T.BoxGeometry(0.02, 0.02, 0.02), '#5f4a1f', 0, -0.45, 0, turn) // inside the bamboo: it brings the paint and the line of the hands
  const shown: Partial<Record<Handle, T.Object3D>> = {}
  const bring = (k: Handle) => {
    // these keep their colours and are kept: made once, they are there at once the next time, and the stage does not throw them away
    const g = handleShape(k, true), m = new T.Mesh(g, ink.material); m.add(new T.Mesh(g, (ink.children[0] as T.Mesh).material)); m.traverse((o) => { o.renderOrder = 990 }); turn.add(m)
    m.frustumCulled = m.children[0]!.frustumCulled = false; m.visible = auto; return (shown[k] = m)
  }
  if (auto) KINDS.forEach(bring)
  // the one that is no umbrella: what looked like a knot in the bamboo is an eye, shut
  const look = group(0, 0, 0, held), eye = group(0, 0, R * 0.55, look), size = [0.062, 0.045, 0.034] as const
  // round while the lids turn on it, and only then made as wide as an eye
  const ball = group(0, 0, 0, eye), half = (tint: string, k: number, p: T.Group, from: number, to: number) => s.solid(new T.SphereGeometry(k, 44, 24, 0, 2 * Math.PI, from, to), tint, 0, 0, 0, p, false)
  ball.scale.set(...size); half('#fff3d2', 1, ball, 0, Math.PI)
  const iris = group(0, 0, size[2] * 0.9, eye), disc = (r: number, tint: string, z: number, x = 0, y = 0) => s.solid(new T.SphereGeometry(r, 28, 14).scale(1, 1, 0.2), tint, x, y, z, iris, false)
  disc(0.027, '#8a4a16', 0); disc(0.0235, '#f0a02c', 0.0016); disc(0.013, '#22141c', 0.005); disc(0.0055, '#fffdf0', 0.0078, -0.009, 0.01)
  const upper = group(0, 0, 0, ball), lower = group(0, 0, 0, ball), LID = '#8d5c34'
  half(LID, 1.18, upper, 0, Q); half(LID, 1.15, lower, Q, Q)
  s.solid(new T.TorusGeometry(1.18, 0.055, 6, 44, Math.PI).rotateX(Q), '#2a1822', 0, 0, 0, upper, false)
  for (const a of [-0.95, -0.5, 0, 0.5, 0.95]) { const l = s.solid(new T.ConeGeometry(0.06, 0.42, 6).translate(0, -0.2, 0), '#2a1822', 1.2 * Math.sin(a), 0, 1.2 * Math.cos(a), upper, false); l.rotation.set(-0.55, a, 0.5 * a, 'YXZ') }

  s.root.traverse((o) => (o.frustumCulled = false))
  let age = 0, fresh = 0, ending = -1, over = false, told = '', yaw = rack.yaw, goal = rack.yaw, since = 9, awake = 0, turned = false, down = false, last: Handle | null = null, facing = 0, picked: Handle | null = null
  const kind = () => rack.kinds[Math.min(rack.at, rack.kinds.length - 1)] ?? 'left'
  const tip = () => {
    const k = set.keys, free = k && !/^Arrow/.test(k.left) && !/^Arrow/.test(k.right), t = `${free ? `${keyName(k.left)} and ${keyName(k.right)}` : '↑ and ↓'} turn it  ·  ${rack.kinds.length > 1 ? '← → another  ·  ' : ''}Press for this one`
    if (t !== told && !auto) { told = t; host.tip(t) }
  }
  function finish(cancel = false) { if (over) return; over = true; rack.yaw = goal; s.dispose(); resolve(cancel || !picked ? null : { item: picked, quality: 1 }) }
  function spin(by: number, sound = true) { if (ending >= 0) return; goal += by; since = 0; turned = true; if (sound) host.sound(kind() === 'kasa' ? 'hop' : 'cloth') }
  return {
    finish,
    /** To the next one. It comes up the way the last one was held, so that they can be laid side by side. */
    wheel(step: number) { if (ending >= 0 || rack.kinds.length < 2) return; rack.at = (rack.at + rack.kinds.length + Math.sign(step)) % rack.kinds.length; fresh = 0; since = 9; turned = false; host.sound('pick') },
    /** A quarter round: it always comes to rest with the hook to a side, away, or towards you. */
    quarter(step: number) { const to = step > 0 ? Math.floor(goal / Q + 1.001) * Q : Math.ceil(goal / Q - 1.001) * Q; spin(to - goal) },
    move(dx: number, _dy: number) { if (!dx || ending >= 0) return; goal += dx * 0.008; if (since > 0.5 && Math.abs(dx) > 1) since = 0.2; turned = true },
    press(p: boolean) { if (p === down) return; down = p; if (!p || ending >= 0 || age < 0.35) return; ending = 0; picked = kind(); host.sound('pick') },
    update(dt: number) {
      dt = Math.min(dt, 0.1); age += dt; fresh += dt; since += dt; if (ending >= 0) ending += dt
      const k = kind(); if (!shown[k]) bring(k); else if (age > 0.5) { const next = KINDS.find((x) => !shown[x]); if (next) bring(next) } // one in a picture, or it stutters
      if (k !== last) { last = k; awake = 0; for (const x of KINDS) if (shown[x]) shown[x].visible = auto || x === k; look.visible = auto || k === 'kasa'; facing = goal + 1.5 }
      yaw += (goal - yaw) * (still ? 1 : 1 - Math.exp(-dt * 11))
      const go = still ? (ending > 0.2 ? 1 : 0) : Math.max(1 - ease(Math.min(fresh / 0.3, age / 0.4)), ease(ending / 0.3))
      held.position.y = -0.012 - 0.62 * go; turn.rotation.y = yaw
      // it shivers when it is turned, and then it looks back at you, wherever you have turned it to
      if (k === 'kasa') {
        awake += ((turned ? 1 : fresh > 2.2 ? 0.45 : 0) - awake) * (still ? 1 : 1 - Math.exp(-dt * (turned ? 7 : 3)))
        facing += ((turned ? 0 : yaw + 1.5) - facing) * (still ? 1 : 1 - Math.exp(-dt * 9)); look.rotation.y = facing
        const blink = still ? 1 : 1 - Math.exp(-((((age % 3.1) - 2.9) / 0.05) ** 2)); upper.rotation.x = 0.32 - 0.94 * awake * blink; lower.rotation.x = 0.32 + 0.18 * awake * blink; iris.visible = awake * blink > 0.25
        iris.position.x = still ? 0 : 0.006 * Math.sin(age * 0.9) * awake; held.rotation.z = still ? 0 : 0.03 * Math.exp(-since * 2.6) * Math.sin(age * 62)
      } else held.rotation.z = 0
      if (ending < 0) tip()
      if (ending > 0.3) finish()
    },
  }
}
