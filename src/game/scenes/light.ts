// Light that comes and goes in the shop while a scene plays. It is laid on in the paint of the baked shop itself, by where a spot is and which
// way it faces, so it falls behind whoever stands in front and costs no draw. At zero the paint is exactly what it was, and the sum is skipped.
import * as THREE from 'three/webgpu'
import { float, Fn, If, mix, mx_noise_float, smoothstep, uniform, vec2, vec3 } from 'three/tsl'
import { normalPlace, positionPlace } from '../../engine/frame'

type N = any
/** water, records: 0 to 1. beat: runs with the tune. clock: seconds of the water scene. fish: 0 with reduced motion. */
export const glow = { water: uniform(0), records: uniform(0), beat: uniform(0), clock: uniform(0), fish: uniform(1) }
/** The walls of the shop: half its width, and where its back and front are. */
const W = 4.45, BACK = -3.4, FRONT = 3.45, ROUND = 2 * (2 * W + FRONT - BACK)
/** Where the tank's lamp stands. */
const TANK = [4.2, 0.62, -2.0] as const
/** One after the other: when it leaves the tank, how high it swims, how long it is, how fast, in metres and seconds. The last one is large. */
const FISH = [[1.4, 2.0, 0.72, 0.62], [2.6, 2.6, 0.5, 0.7], [3.6, 1.72, 0.58, 0.64], [5.0, 2.35, 0.8, 0.6], [6.2, 1.9, 0.48, 0.72], [8.4, 2.12, 2.7, 0.8]] as const
export const WATER_SECONDS = 23

function web(p: N, t: N): N { // a net of light: the bright lines are where two slow folds cross
  const bent = p.add(vec3(mx_noise_float(p.mul(0.7).add(t.mul(0.11))), 0, mx_noise_float(p.mul(0.7).add(vec3(7, t.mul(0.1), 3)))).mul(0.55)) as N
  const a = mx_noise_float(bent.mul(1.7).add(vec3(0, t.mul(0.19), 0))).abs().oneMinus(), b = mx_noise_float(bent.mul(2.3).add(vec3(5, t.mul(-0.15), 2))).abs().oneMinus()
  const dab = mx_noise_float(p.mul(9)).mul(0.1) as N, wide = a.mul(b).add(dab.mul(0.5)) // the edge is brushed, not drawn with a pen
  return smoothstep(0.42, 0.95, wide).pow(1.6).mul(0.8).add(smoothstep(0.74, 0.86, wide).mul(0.3))
}
/** 1 where the shadow of a fish lies. u runs from its middle towards its nose, v up, both in lengths of the fish. */
function shape(u: N, v0: N, t: N, seed: number, soft: number): N {
  const v = v0.add(t.mul(3.1).add(seed * 2.1).add(u.mul(5)).sin().mul(0.045).mul(float(0.35).sub(u).max(0))) as N, s = soft
  const body = smoothstep(1 + s * 3, 1 - s * 3, vec2(u.sub(0.08).div(0.42), v.div(mix(float(0.115), float(0.15), smoothstep(-0.3, 0.25, u)))).length())
  const along = u.add(0.27).negate(), wide = along.mul(0.62).add(0.025), tail = smoothstep(s, -s, v.abs().sub(wide)).mul(smoothstep(-s, s, along)).mul(smoothstep(0.24 + s, 0.24 - s, along.add(v.abs().mul(-0.55))))
  const back = smoothstep(s, -s, v.sub(0.12).sub(smoothstep(-0.22, 0.06, u).mul(smoothstep(0.24, 0.05, u)).mul(0.1))).mul(smoothstep(-0.22 - s, -0.2 + s, u)).mul(smoothstep(0.24 + s, 0.22 - s, u)).mul(smoothstep(-s, s, v))
  const belly = smoothstep(1 + s * 5, 1 - s * 5, vec2(u.add(v.mul(-0.6)).sub(0.06).div(0.09), v.add(0.16).div(0.075)).length())
  return body.max(tail).max(back).max(belly.mul(0.85))
}
function lit(ink: N): N {
  return Fn(() => {
    const c = vec3(ink).toVar(), p = positionPlace as N, n = (normalPlace as N).normalize(), albedo = vec3(ink)
    If(glow.water.greaterThan(0), () => {
      const k = glow.water as N, t = glow.clock as N
      c.mulAssign(mix(vec3(1), vec3(0.44, 0.56, 0.66), k))
      // the water throws the light of the lamp upwards and out: strongest over the tank and on the walls beside it, only on what faces it
      const to = vec3(...TANK).sub(p) as N, d = to.length(), faces = smoothstep(-0.12, 0.35, n.dot(to.div(d.max(0.01)))), high = smoothstep(0.45, 1.5, p.y)
      const near = d.mul(-0.27).exp().mul(1.5), seen = faces.mul(high).mul(near)
      c.addAssign(vec3(0.16, 0.62, 0.62).mul(web(p, t)).mul(seen).mul(k).mul(albedo.dot(vec3(0.3, 0.55, 0.15)).mul(1.5).add(0.1)))
      c.addAssign(albedo.mul(vec3(0.05, 0.26, 0.28)).mul(seen).mul(k))
      // the fish: along the walls, all the way round, and over the edge of the ceiling. Only on the walls themselves, never on what stands in the room
      const side = float(W).sub(p.x.abs()), back = p.z.sub(BACK), front = float(FRONT).sub(p.z), inset = side.min(back).min(front)
      const s = mix(mix(mix(float(4 * W + 2 * (FRONT - BACK)).sub(p.z.sub(BACK)), float(2 * W).add(p.z.sub(BACK)), p.x.lessThan(0).select(1, 0)), float(2 * W + FRONT - BACK + W).add(p.x), front.lessThan(side).and(front.lessThan(back)).select(1, 0)), float(W).sub(p.x), back.lessThan(side).and(back.lessThan(front)).select(1, 0)) as N
      const h = p.y.add(inset.max(0).mul(smoothstep(2.5, 2.7, p.y))), wall = smoothstep(0.75, 0.55, inset).max(smoothstep(2.5, 2.6, p.y)).mul(smoothstep(1.05, 1.35, p.y)), shade = float(0).toVar()
      FISH.forEach(([from, y, long, fast], i) => {
        const gone = t.sub(from), way = gone.mul(fast), u = s.sub(way).add(1.4 + ROUND * 1.5).mod(ROUND).sub(ROUND / 2).div(long), v = h.sub(y).sub(gone.mul(0.5).add(i * 1.7).sin().mul(0.11)).div(long)
        shade.assign(shade.max(shape(u, v, t.mul(long > 1 ? 0.55 : 1), i, long > 1 ? 0.035 : 0.05).mul(smoothstep(0, 1.6, gone)).mul(long > 1 ? 1 : 0.86)))
      })
      c.mulAssign(shade.mul(wall).mul(k).mul(glow.fish as N).mul(0.74).oneMinus())
    })
    If(glow.records.greaterThan(0), () => {
      // four soft pools in front of the jukebox, wandering a hand's breadth with the tune. They fall from the height of its arch
      const k = glow.records as N, b = glow.beat as N, add = vec3(0).toVar(), lamp = vec3(-3.85, 0.7, -2.13), to = lamp.sub(p) as N, faces = smoothstep(0.0, 0.3, n.dot(to.div(to.length().max(0.01)))), out = smoothstep(-4.05, -3.75, p.x)
      ;([[-3.3, -2.75, 1.0, 0.25, 0.12, 0.62], [-3.05, -1.55, 1.0, 0.62, 0.12, 0.66], [-2.55, -2.35, 0.2, 0.85, 0.5, 0.7], [-3.35, -2.15, 0.35, 0.45, 1.0, 0.55]] as const).forEach(([x, z, r, g, bl, size], i) => {
        const a = b.mul(0.7854).add(i * 1.7), at = vec2(a.sin().mul(0.16).add(x), a.cos().mul(0.16).add(z)), d = vec3(p.x.sub(at.x), p.y.mul(0.8), p.z.sub(at.y)).length().div(size)
        add.addAssign(vec3(r, g, bl).mul(d.mul(d).mul(-2.2).exp()).mul(b.mul(Math.PI / 2).add(i * 1.57).sin().mul(0.22).add(0.78)))
      })
      c.addAssign(add.mul(albedo.mul(4.4).add(0.05)).mul(faces).mul(out).mul(k))
    })
    return c
  })()
}
/** Gives the baked parts of the shop this paint, once, before anything is drawn. Panes, steam and other clear things keep theirs. */
export function fitLight(root: THREE.Object3D) {
  const done = new Set<THREE.Material>()
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshBasicNodeMaterial | undefined
    if (!m || Array.isArray(m) || done.has(m) || !['room', 'shelves', 'wares', 'noren'].includes(o.name) || !m.colorNode || m.transparent) return
    done.add(m); m.colorNode = lit(m.colorNode); m.needsUpdate = true
  })
  return done.size
}
