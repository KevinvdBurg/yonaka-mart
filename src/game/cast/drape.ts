// A blanket, a cloth or a towel round somebody's shoulders, drawn the way the people are: one flat painted layer that faces you, over the arms
// and under the head. It hangs from the shoulders and elbows of whoever wears it (rigs.ts), so it goes along with a stoop and a lean.
import * as T from 'three/webgpu'
import { attribute, dFdx, dFdy, float, mix, mx_noise_float, positionGeometry, smoothstep, uniform, vec2, vec3, vertexColor } from 'three/tsl'
import type { Limb, Point } from './rigs'

type N = any
/** One arm as it is held now, in metres. `reach`: how long the whole arm is. */
export type Arm = { s: Point; e: Point; reach: number }
export type Drape = {
  /** The layer, and the same shape for the depth. */ mesh: T.Mesh; mass: T.Mesh
  /** Give it its paint: the light and the way of appearing are those of whoever wears it. */
  dress(lit: (paint: N) => N, seen: N): void
  /** Lay it round these shoulders. `bend` puts a point of the upper body where that body is now. */
  fit(neck: Point, arms: readonly [Arm, Arm], k: number, bend: (v: T.Vector3) => T.Vector3): void
  dispose(): void
}
type Point2 = [number, number]
const NU = 9, NV = 12, WIDE = NU + 1, HALF = WIDE * (NV + 1)
export const armOf = (l: Limb, unit = 1): number => (Math.hypot(l.e[0] - l.s[0], l.e[1] - l.s[1]) + Math.hypot(l.h[0] - l.e[0], l.h[1] - l.e[1])) * unit
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

export function drape(kind: 'blanket' | 'towel'): T.Group {
  const n = HALF * 2, at = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage), weave = new Float32Array(n * 3), index: number[] = []
  for (const h of [0, 1]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = h * HALF + j * WIDE + i; weave.set([i / NU, j / NV, h], v * 3) // u 0 at the opening, 1 over the arm; v 0 at the neck, 1 at the hem
    if (i < NU && j < NV) index.push(v, v + WIDE, v + 1, v + 1, v + WIDE, v + WIDE + 1)
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', at); g.setAttribute('weave', new T.BufferAttribute(weave, 3)); g.setIndex(index)
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)) // the wool of a cloth from the loom comes in here (rooms/index.ts, `dyed`)
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.8, 0), 2)
  const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }), deep = new T.MeshBasicNodeMaterial({ transparent: true, colorWrite: false, depthWrite: true, alphaTest: 0.5, side: T.DoubleSide })
  const mesh = new T.Mesh(g, m), mass = new T.Mesh(g, deep), tartan = uniform(kind === 'blanket' ? 1 : 0), long = kind === 'blanket' ? 0.92 : 0.55, v3 = new T.Vector3()
  const own: Drape = {
    mesh, mass,
    dress(lit, seen) {
      const w = attribute<'vec3'>('weave', 'vec3') as N, u: N = w.x, v: N = w.y, half: N = w.z, p: N = positionGeometry.xy
      const band = (x: N, wide: number): N => smoothstep(wide + 0.02, wide, x.fract().sub(0.5).abs())
      const across: N = u.mul(half.mul(0.2).add(1.5)).add(half.mul(0.4)), along: N = v.mul(long * 3.6).add(u.mul(0.35)) // the pattern falls with the cloth
      const wool: N = mix(mix(mix(vec3(0.29, 0.024, 0.02), vec3(0.018, 0.06, 0.05), band(across, 0.2).mul(0.62)), vec3(0.018, 0.06, 0.05), band(along, 0.2).mul(0.62)), vec3(0.72, 0.57, 0.3), band(across.add(0.5), 0.012).max(band(along.add(0.5), 0.012)).mul(0.42))
      const cotton: N = mix(vec3(0.85, 0.76, 0.58), vec3(0.048, 0.15, 0.26), smoothstep(0.71, 0.73, v).mul(smoothstep(0.86, 0.84, v)))
      // soft folds from the shoulder down, painted in two strokes, and the shade where it turns away over the arm
      const brush: N = mx_noise_float(vec3(p.mul(15), half)).mul(0.5).add(mx_noise_float(vec3(p.x.mul(60), p.y.mul(14), 3)).mul(0.22))
      const fold: N = u.mul(half.mul(2.2).add(13)).add(v.mul(1.1)).add(half.mul(1.7)).sin().mul(smoothstep(0.08, 0.6, v))
      const tone: N = float(1).sub(smoothstep(0.1, 0.8, fold.add(brush)).mul(0.3)).add(smoothstep(-0.3, -0.9, fold.add(brush)).mul(0.12)).mul(mix(1, 0.68, smoothstep(0.7, 1, u))).mul(mix(0.7, 1, smoothstep(0, 0.2, v)))
      // how far it is to the edge, in metres on the figure, so the line is as wide on a child as on a tall man
      const pixel: N = dFdx(p).length().add(dFdy(p).length()).mul(0.5), off = (x: N): N => x.div(vec2(dFdx(x), dFdy(x)).length().max(1e-6)).mul(pixel)
      const edge: N = off(u).min(off(u.oneMinus())).min(off(v)).min(off(v.oneMinus())), press: N = mx_noise_float(vec3(p.mul(24), 5)).mul(0.0022).add(0.0062)
      const paint: N = mix(mix(cotton, wool, tartan).mul(vertexColor().rgb).mul(tone), vec3(0.022, 0.012, 0.018), smoothstep(press, press.mul(0.45), edge).mul(0.86))
      m.colorNode = lit(paint); m.opacityNode = seen; deep.opacityNode = seen; m.needsUpdate = deep.needsUpdate = true
    },
    fit(neck, arms, k, bend) {
      // A towel is a narrow long cloth: laid over both shoulders, its two ends down the front, one longer than the other.
      // A cloth from the loom has been dyed by now (rooms/index.ts) and is wide, like the blanket.
      if (kind === 'towel' && g.attributes.color!.getX(0) === 1) { lay(neck, arms, k, bend); return }
      const drop = Math.min(arms[0].reach, arms[1].reach) * 0.4 + Math.max(arms[0].reach, arms[1].reach) * 0.6, top = Math.max(neck[1], Math.max(arms[0].s[1], arms[1].s[1]) + 0.02 * k)
      for (const h of [0, 1] as const) {
        const a = arms[h], out = h ? 1 : -1, pad = 0.045 * k, S0 = a.s[0] + out * 0.03 * k, S1 = a.s[1] + 0.018 * k, hem = a.s[1] - drop * long
        // over the elbow, but no further out or up than a cloth hangs: an arm that is lifted comes out from under it
        const upper = Math.max(0.05, drop * 0.45), ex = out * Math.min(Math.max(out * (a.e[0] - a.s[0]), 0.1 * k), 0.75 * upper) + a.s[0], ey = a.s[1] - upper * 0.85
        for (let j = 0; j <= NV; j++) {
          const v = j / NV, y1 = S1 + (hem - S1) * v, t = (a.s[1] - y1) / Math.max(1e-3, a.s[1] - ey), swing = ease(Math.max(0, t) / 1.15)
          const outer = S0 + (ex + out * pad - S0) * swing + out * 0.012 * k * Math.sin(Math.PI * Math.min(1, v * 3)), low = top - 0.03 * k + (hem - 0.1 * drop - top) * v
          const inner = neck[0] + (S0 - neck[0]) * 0.12 + ((a.s[0] - neck[0]) * 0.26 - (S0 - neck[0]) * 0.12) * v * v // it falls open a little towards the hem
          for (let i = 0; i <= NU; i++) {
            const u = i / NU, round = 1 - Math.sqrt(Math.max(0, 1 - u * u * 0.96)), f = round * (1 - v) + u * v // round over the shoulder, level at the hem
            const x = inner + (outer - inner) * u, y = low + (y1 - low) * f + 0.011 * k * Math.sin(u * 13 + h * 1.7 + 1.1 * v) * v * v
            bend(v3.set(x, y, 0.05 + 0.03 * k * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)))); at.setXYZ(h * HALF + j * WIDE + i, v3.x, v3.y, v3.z)
          }
        }
      }
      at.needsUpdate = true
    },
    dispose() { g.dispose(); m.dispose(); deep.dispose() },
  }
  /** A smooth line through four points, `v` from 0 to 1. */
  const along = (p: readonly Point2[], v: number): Point2 => {
    const n = p.length - 1, i = Math.min(n - 1, Math.floor(v * n)), t = v * n - i, a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(n, i + 2)]!
    return [0, 1].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t * t * t)) as Point2
  }
  function lay(neck: Point, arms: readonly [Arm, Arm], k: number, bend: (v: T.Vector3) => T.Vector3) {
    const drop = (arms[0].reach + arms[1].reach) / 2
    for (const h of [0, 1] as const) {
      const a = arms[h], out = h ? 1 : -1, wide = a.s[0] - neck[0], broad = Math.min(0.125 * k, Math.max(0.07 * k, Math.abs(wide) * 0.8)), end = a.s[1] - drop * (h ? 0.56 : 0.8)
      const path: Point2[] = [[neck[0] + out * 0.045 * k, neck[1] + 0.012 * k], [neck[0] + wide * 0.8, a.s[1] + 0.012 * k], [neck[0] + wide * 0.66, a.s[1] - 0.11 * k], [neck[0] + wide * 0.56 + out * 0.008 * k, end]]
      for (let j = 0; j <= NV; j++) {
        const v = j / NV, c = along(path, v), before = along(path, Math.max(0, v - 0.04)), after = along(path, Math.min(1, v + 0.04))
        const tx = after[0] - before[0], ty = after[1] - before[1], len = Math.hypot(tx, ty) || 1
        // gathered where it bends over the shoulder, spreading again towards its end
        const w = broad * (0.72 + 0.16 * ease(v * 3) + 0.2 * ease((v - 0.5) * 2))
        for (let i = 0; i <= NU; i++) {
          const u = i / NU, off = (u - 0.5) * w, fold = Math.sin(u * 7.5 + h * 2 + v * 3)
          const x = c[0] - (out * ty / len) * off + 0.006 * k * Math.sin(v * 8 + u * 2 + h) * v
          const y = c[1] + (out * tx / len) * off + v ** 4 * k * ((u - 0.5) * out * 0.03 + 0.008 * fold)
          bend(v3.set(x, y, 0.06 + 0.012 * k * Math.sin(Math.PI * u) + 0.006 * k * fold * v)); at.setXYZ(h * HALF + j * WIDE + i, v3.x, v3.y, v3.z)
        }
      }
    }
    at.needsUpdate = true
  }
  const o = new T.Group(); o.add(mesh, mass); o.userData.worn = true; o.userData.drape = own; return o
}
