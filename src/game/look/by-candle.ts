// The shop while the power is out (night 6). Only then: at `dark` 0 all of this is skipped. The locked colours of the hours stay in index.ts.
// It relights the finished picture by where a spot is and which way it faces. One candle on the counter is the only warm source: three tones laid
// beside each other as with a brush, and the shadows of what really stands round it, worked out from a few flat shapes. No shadow map.
// Cold light comes in at the door and the two windows, and lies on what looks that way.
import { Vector3, Vector4, type Node } from 'three/webgpu'
import { If, dFdx, dFdy, exp, float, luminance, mix, smoothstep, step, uniform, uniformArray, vec2, vec3 } from 'three/tsl'
import { layout } from '../../engine/frame'

type N = any
/** Who throws a shadow, and how many lights of their own the guests bring. */
const GUESTS = 4
const guests = Array.from({ length: GUESTS }, () => new Vector4()), lantern = uniform(new Vector4())
export const candleLight = {
  /** The flame, in street coordinates. */ at: uniform(new Vector3(0.9, 1.27, -2.45)), /** 0 is out. */ glow: uniform(0),
  /** 0..1: the power is out. */ dark: uniform(0), /** The player's eyes, in street coordinates. */ eye: uniform(new Vector3()), /** 1 while the player is in the shop. */ inside: uniform(0),
}
/** The people in the shop, once a frame: whoever stands nearest to the flame throws a shadow, and a lantern makes a pool of its own. Costs nothing by day. */
export function byCandle(people: Iterable<{ id: string; height: number; object: { position: Vector3; visible: boolean } }>) {
  if (!candleLight.dark.value) return
  let n = 0; lantern.value.w = 0
  for (const a of people) {
    const p = a.object.position; if (!a.object.visible) continue
    if (a.id === 'lanternghost') { lantern.value.set(p.x, p.y + a.height * 0.6, p.z, 1); continue } // paper with a light in it: it throws none
    if (n < GUESTS && a.id !== 'beto') guests[n++]!.set(p.x, p.z, a.height * 0.17, p.y + a.height)
  }
  while (n < GUESTS) guests[n++]!.set(0, 0, 0, 0)
}
const O = layout.shop.at, WARM = [[1, 0.7, 0.36], [1, 0.56, 0.25], [0.9, 0.4, 0.19]] as const
/** 1 inside of an edge, 0 outside; `d` runs outward. */
const within = (d: N, soft: N): N => smoothstep(soft, float(soft).negate(), d)
/** Things on the tops of the two shelves: how far from the middle of the shop, half as wide, how high over the board. */
const RIGHT = [[1.5, 0.17, 0.2], [2.35, 0.2, 0.14], [2.95, 0.16, 0.1]] as const, LEFT = [[1.52, 0.13, 0.23], [2.12, 0.16, 0.27], [2.62, 0.09, 0.25]] as const

/** Lays the light over the picture. `from`: where this spot of it is, in street coordinates. Use inside of If(candleLight.dark > 0). */
export function relit(picture: N, from: N): N {
  const c: N = vec3(picture).toVar(), world: N = vec3(from).toVar() // read once: this is where the depth of the picture is looked up
  const p: N = vec3(world.sub(vec3(...O))).toVar(), at: N = vec3((candleLight.at as N).sub(vec3(...O))).toVar(), eye: N = (candleLight.eye as N).sub(vec3(...O))
  const glow = candleLight.glow as N, dark = candleLight.dark as N
  const flat: N = (dFdx(world) as N).cross(dFdy(world)), n: N = flat.div(flat.length().max(1e-9)).toVar(); n.mulAssign(step(0, n.dot(eye.sub(p))).mul(2).sub(1))
  // the wavering of a brush, -0.6 to 0.6. A few waves bent by each other: real noise here was most of what the candle cost
  const dab: N = p.x.mul(2.9).add(p.z.mul(4.3).add(p.y.mul(2.1)).sin().mul(1.3)).sin().mul(p.y.mul(3.7).add(p.z.mul(2.6)).add(p.x.mul(5.1).sin().mul(1.1)).sin()).mul(0.45).add(p.x.mul(9.7).add(p.y.mul(12.1)).add(p.z.mul(8.3)).sin().mul(0.1)).toVar()
  const v: N = p.sub(at).toVar(), d: N = v.length().toVar(), to: N = v.div(d.max(0.01)).negate()

  // ---- what stands in the way of the flame. Each is only worked out where its shadow can fall
  const free: N = float(1).toVar(), rag: N = dab.mul(0.035).toVar()
  If(p.y.lessThan(0.93), () => { // the board of the counter: under it and right in front of it there is no candlelight at all
    const s: N = at.y.sub(0.93).div(at.y.sub(p.y).max(0.001)), q: N = at.xz.add(v.xz.mul(s)), out: N = q.sub(vec2(0.5, -1.6)).abs().sub(vec2(2.75, 0.4)), soft = d.mul(0.012).add(0.012)
    free.mulAssign(within(out.x.max(out.y).add(rag.mul(0.5)), soft).mul(step(p.y, 0.925)).oneMinus())
  })
  If(p.z.greaterThan(1.44), () => { // the two shelves, with their goods as a skyline: long shadows over the floor and the wall behind
    const s: N = float(1.2).sub(at.z).div(v.z.max(0.001)), x: N = at.x.add(v.x.mul(s)), y: N = at.y.add(v.y.mul(s)), u: N = x.abs(), side = step(0, x)
    const row = (list: typeof RIGHT | typeof LEFT): N => list.reduce((h: N, [m, w, up]) => h.max(smoothstep(w, w * 0.55, u.sub(m).abs()).mul(up)), float(0))
    const top: N = mix(float(-0.6), mix(row(LEFT), row(RIGHT), side).add(0.9), smoothstep(1.17, 1.22, u).mul(smoothstep(3.44, 3.38, u))), far: N = p.z.sub(1.2)
    free.mulAssign(within(y.sub(top).add(rag), far.max(0).mul(0.03).add(0.015)).mul(smoothstep(0.25, 0.5, far)).oneMinus())
  })
  If(p.x.greaterThan(1.24), () => { // the till, close by the flame: a broad dark over the buns and the right hand wall
    const s: N = float(1.02).sub(at.x).div(v.x.max(0.001)), y: N = at.y.add(v.y.mul(s)), z: N = at.z.add(v.z.mul(s))
    free.mulAssign(within(z.add(1.67).abs().sub(0.24).max(y.sub(1.3)).add(rag.mul(0.6)), 0.03).mul(smoothstep(1.25, 1.4, p.x)).mul(0.75).oneMinus())
  })
  const people: N = uniformArray(guests as never), body: N = float(0).toVar() // 1 on somebody
  for (let i = 0; i < GUESTS; i++) {
    const g: N = people.element(i); If(g.w.greaterThan(0), () => { const way: N = g.xy.sub(at.xz), off: N = way.length().max(0.05), a: N = way.div(off), along: N = v.xz.dot(a), s: N = off.div(along.max(0.001))
    const side: N = v.x.mul(a.y).sub(v.z.mul(a.x)).mul(s).abs(), y: N = at.y.add(v.y.mul(s)), tall: N = g.w.max(0.01)
    body.assign(body.max(within(p.xz.sub(g.xy).length().sub(g.z.max(0.3)), 0.04).mul(step(0.01, g.w)).mul(smoothstep(0.03, 0.12, p.y)).mul(within(p.y.sub(g.w).sub(0.12), 0.05))))
    // shoulders and a head, no more: at this size a shadow is a big quiet shape
    const trunk: N = side.sub(g.z.mul(mix(float(1.2), float(0.85), y.div(tall)))).max(y.sub(tall.mul(0.74))), head: N = vec2(side, y.sub(tall.mul(0.86))).length().sub(tall.mul(0.115))
    free.mulAssign(within(trunk.min(head).add(rag), along.sub(off).max(0).mul(0.02).add(0.02)).mul(smoothstep(0.22, 0.4, along.sub(off))).mul(step(0.01, g.w)).mul(0.88).oneMinus())
    })
  }

  // ---- the candle: three tones, each with a brushed edge
  // Where the picture jumps from one thing to the next there is no direction to be had. Paper lanterns and lamp shades have few corners, and lit one by
  // one these would show. People carry their own form (cast/shade.ts). All three take the light evenly.
  const jump: N = smoothstep(0.02, 0.05, dFdx(world).length().max(dFdy(world).length()).div(p.sub(eye).length().max(0.1)))
  const paper: N = smoothstep(1.6, 1.7, p.y).mul(smoothstep(2.46, 2.4, p.y)).mul(within(p.x.abs().sub(3.8), 0.05)).mul(within(p.z.sub(0.2).abs().sub(2.85), 0.05)).mul(body.oneMinus()), even: N = jump.max(paper).max(body).min(1)
  const face: N = mix(smoothstep(-0.12, 0.42, n.dot(to).add(dab.mul(0.12))).mul(0.86).add(0.14), mix(float(0.6), mix(float(0.8), float(1.5), smoothstep(1.6, 3.4, d)), body), even), r: N = d.add(dab.mul(0.42)).toVar()
  const near: N = within(r.sub(1.15), 0.22), mid: N = within(r.sub(2.35), 0.24), wide: N = within(r.sub(4.3), 0.35), last: N = within(r.sub(6.1), 0.7), hot: N = within(r.sub(0.5), 0.12)
  // the boards overhead are the big dark of the picture, but for a round of light over the flame
  const high: N = smoothstep(2.3, 2.5, p.y), over: N = mix(float(1), within(r.sub(2.0), 0.3).mul(0.7).add(0.22), high)
  const warm: N = vec3(...WARM[0]).mul(near.mul(2.2).add(hot.mul(1.6))).add(vec3(...WARM[1]).mul(mid.mul(2.3))).add(vec3(...WARM[2]).mul(wide.mul(0.75).add(last.mul(0.9)))).mul(face).mul(free).mul(over)
  // the paper lantern who may come in brings a pool too, small and without shadows
  const own: N = p.sub((lantern as N).xyz).length().add(dab.mul(0.35)), pool: N = vec3(...WARM[1]).mul(within(own.sub(0.9), 0.2).mul(1.6).add(within(own.sub(1.8), 0.3).mul(1))).mul((lantern as N).w)

  // ---- the night: from the door and the windows, on what looks their way
  const deep: N = float(3.45).sub(p.z).max(0), looks: N = smoothstep(-0.05, 0.75, n.z.mul(0.9).add(n.y.mul(0.5)).add(dab.mul(0.1))).mul(even.mul(0.6).oneMinus()).add(even.mul(0.35))
  const pane = (x: number, w: number): N => within(p.x.sub(x).sub(deep.mul(-0.12)).abs().sub(deep.mul(0.13).add(w)).add(dab.mul(0.06)), 0.07)
  const falls: N = pane(0, 0.42).max(pane(-2.65, 0.85).max(pane(2.65, 0.85)).mul(0.75)).mul(within(deep.sub(2.5).add(dab.mul(0.3)), 0.25)).mul(smoothstep(0.5, 0.9, n.y))
  const cold: N = mix(vec3(0.66, 0.92, 1.26), vec3(0.5, 0.84, 1.32), glow.min(1)).mul(mix(float(1.15), float(0.34), glow.min(1)).mul(high.mul(-0.35).add(1)).add(body.mul(mix(float(1.35), float(0.55), glow.min(1)))).add(looks.mul(exp(deep.mul(-0.3))).mul(0.95)).add(falls.mul(1.5)))

  // what is still painted bright under the lanterns belongs to lamps that are out now
  const lit: N = cold.add(warm.mul(glow)).add(pool).div(luminance(c).mul(paper).mul(4).add(1))
  // Only the shop itself, with its passage behind. What lies outside the panes is the night, a little bluer from in here.
  const box: N = p.sub(vec3(0, 1.45, -0.55)).abs().sub(vec3(4.75, 1.65, 4.06)), here: N = within(box.x.max(box.y).max(box.z), 0.03)
  const gain: N = mix(mix(vec3(1), vec3(0.94, 1.16, 1.42), candleLight.inside as N), lit, here).toVar()
  { // the candle itself is painted for the light that stood here before (wonder/moments/candle.ts), so for its wax and brass that light stays
    const wax: N = within(vec2(v.x, v.z).length().sub(0.13), 0.02).mul(step(0.956, p.y)).mul(step(p.y, 1.16)), old: N = vec3(1, 0.62, 0.3).mul(glow).mul(4.6).div(d.mul(d).mul(1.15).add(0.42)).add(1); gain.assign(mix(gain, old, wax))
    // the flame hangs in the air before whatever lies behind it, so it is found along the line of sight
    const sight: N = p.sub(eye), ahead: N = at.sub(eye).dot(sight).div(sight.dot(sight).max(0.001)).clamp(0, 1), gap: N = eye.add(sight.mul(ahead)).sub(at).add(vec3(0, 0.02, 0)).mul(vec3(1, 0.55, 1)).length()
    gain.assign(gain.max(vec3(2.1, 1.75, 1.3).mul(within(gap.sub(0.04), 0.03)).mul(glow)))
  }
  const o: N = c.mul(mix(vec3(1), gain, dark)).toVar()
  return mix(o, float(1).sub(o.negate().mul(1.25).exp()), smoothstep(0.55, 1, luminance(o)).mul(dark)) as Node<'vec3'>
}
