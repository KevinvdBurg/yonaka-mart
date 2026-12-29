// The drawn creatures and things: moths and birds on two wings, and leaves, petals, seeds and snow.
import * as THREE from 'three/webgpu'
import { inCarriage } from '../../../fx/rain'
import { atan, cos, float, fract, mix, positionGeometry, sin, smoothstep, uv, varying, vec2, vec3 } from 'three/tsl'
import type { Node } from 'three/webgpu'
import { outdoorsAt, placeToStreet } from '../../../engine/frame'
import { phase, push, setFade, snowLine, u, vec4a } from './shared'

const INK = new THREE.Color('#1a1420')
const rgb = (c: THREE.Color) => vec3(c.r, c.g, c.b)
const lum = () => u.cool.x.add(u.cool.y).add(u.warm.x).add(u.warm.y).mul(0.25)

export const MOTH = 0, BIRD = 1
export type Wing = { at: [number, number, number]; roam: [number, number, number]; speed: number; span: number; kind: number }
export const wingSpec = (w: Wing, seed: number) => ({ aHome: [...w.at, seed], aMove: [...w.roam, w.speed], aStyle: [w.span, w.kind, 0, 0] })

/** Two wings hinged along the body. x = -1..1 across, y = -0.5..0.5 tail to head. */
export function wingGeometry() {
  const g = new THREE.BufferGeometry(), pos: number[] = [], tex: number[] = [], idx: number[] = []
  for (const side of [-1, 1]) {
    const n = pos.length / 3
    for (const [x, y] of [[0, -0.5], [1, -0.5], [1, 0.5], [0, 0.5]] as const) { pos.push(x * side, y, 0); tex.push(x, y + 0.5) }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx)
  return g
}

export function wingMaterial() {
  const home = vec4a('aHome'), move = vec4a('aMove'), style = vec4a('aStyle'), seed = home.w, bird = style.y.greaterThan(0.5), T = u.clock
  const path = (time: Node<'float'>) => {
    const t = time.mul(move.w).add(seed.mul(100))
    const a = t.add(sin(t.mul(0.73).add(phase(seed, 7.3))).mul(1.4)).mul(seed.greaterThan(0.5).select(1, -1))
    const moth = vec3(
      cos(a).mul(move.x).mul(sin(t.mul(1.31)).mul(0.3).add(0.75)),
      sin(t.mul(1.7).add(phase(seed, 3.9))).mul(move.y).add(sin(t.mul(4.3)).mul(0.035)),
      sin(a).mul(move.z).mul(sin(t.mul(0.87)).mul(0.3).add(0.75)),
    )
    const b = t.mul(0.35).add(phase(seed, 11.7).mul(0.15))
    const flock = vec3(cos(b).mul(move.x), sin(t.mul(0.21).add(phase(seed, 5.7))).mul(move.y), sin(b).mul(move.z))
    return home.xyz.add(bird.select(flock, moth))
  }
  const now = path(T)
  const p = bird.select(now, push(now, seed))
  const vel = path(T.add(0.08)).sub(now)
  const fwd = vel.div(vel.length().max(0.0001))
  const toEye = u.eye.sub(p).normalize()
  // Tip the body towards the player so the wings are seen as wings, never edge on.
  const up = mix(vec3(0, 1, 0), toEye, bird.select(float(0.45), float(0.7))).normalize()
  const side = fwd.cross(up).normalize()
  const top = side.cross(fwd).normalize()
  const glide = smoothstep(-0.2, 0.5, sin(T.mul(0.6).add(phase(seed, 9.9))))
  const beat = bird.select(sin(T.mul(5.2).add(phase(seed, 2.1))).mul(glide).mul(0.55).add(0.12), sin(T.mul(19).add(phase(seed, 2.1))).mul(0.85).add(0.2))
  const x = positionGeometry.x, half = style.x.mul(0.5)
  const offset = side.mul(x.mul(cos(beat))).mul(half).add(top.mul(x.abs().mul(sin(beat))).mul(half)).add(fwd.mul(positionGeometry.y).mul(bird.select(float(0.4), float(0.85))).mul(half))

  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })
  m.positionNode = p.add(offset)
  const dist = p.sub(u.eye).length()
  const vA = varying(smoothstep(0.7, 1.25, dist).mul(smoothstep(75, 55, dist)).mul(smoothstep(0.05, 0.3, lum())).mul(setFade))
  const vBird = varying(style.y), vFold = varying(cos(beat).abs().mul(0.3).add(0.7))
  const q = uv()

  // Moth: a long forewing over a round hindwing, cream with a smoke band, inside a dark brush edge.
  const turn = (c: [number, number], r: [number, number], a: number) => {
    const d = q.sub(vec2(...c)), ca = Math.cos(a), sa = Math.sin(a)
    return vec2(d.x.mul(ca).add(d.y.mul(sa)), d.y.mul(ca).sub(d.x.mul(sa))).div(vec2(...r)).length().sub(1)
  }
  const sdf = turn([0.48, 0.66], [0.53, 0.23], 0.28).min(turn([0.27, 0.32], [0.3, 0.24], -0.35))
  const body = turn([0.02, 0.5], [0.09, 0.34], 0)
  const d = sdf.min(body)
  const moth = smoothstep(0.1, -0.06, d)
  const band = smoothstep(0.14, 0.05, q.x.sub(0.6).add(sin(q.y.mul(22)).mul(0.03)).abs())
  const paint = mix(vec3(0.82, 0.68, 0.45), vec3(0.42, 0.29, 0.2), band.mul(0.7).max(smoothstep(0.55, 0.05, q.x).mul(0.35)))
  const spot = smoothstep(0.075, 0.045, q.sub(vec2(0.42, 0.66)).length())
  const mothColour = mix(mix(paint, rgb(INK), spot), rgb(INK), smoothstep(-0.36, -0.14, d).max(smoothstep(0.1, -0.1, body)))
  const mothLight = mix(u.cool.mul(0.45), u.warm.mul(1.05), 0.8)

  // Bird: one swept stroke.
  const spine = float(0.62).add(q.x.mul(0.3)).sub(q.x.mul(q.x).mul(0.62))
  const thick = q.x.oneMinus().pow(0.8).mul(0.17).add(0.012)
  const wing = smoothstep(thick, thick.mul(0.55), q.y.sub(spine).abs())
  const isBird = vBird.greaterThan(0.5)
  m.colorNode = isBird.select(vec3(0.075, 0.07, 0.12), mothColour.mul(mothLight).mul(vFold))
  m.opacityNode = isBird.select(wing.mul(0.85), moth).mul(vA)
  return m
}

export const SKITTER = 0, LIFT = 1, PETAL = 2, SEED = 3, SNOW = 4
export type Bit = {
  at: [number, number, number]; kind: number; size: number; color: [number, number, number]
  lo?: number; span?: number // the stretch of x it travels, wrapping round
  dir?: number; rise?: number // which way the wind goes; how high LIFT and PETAL reach
  box?: [number, number, number]; follow?: boolean // SNOW: the box it fills, and whether the box travels with the player
}
export const bitSpec = (b: Bit, seed: number) => ({
  aHome: [...b.at, seed],
  aArea: b.kind === SNOW ? [...b.box!, b.follow ? 1 : 0] : [b.lo ?? -6, b.span ?? 12, b.dir ?? 1, b.rise ?? 1.5],
  aTint: [...b.color, b.size + b.kind * 10],
})

export function bitMaterial() {
  const home = vec4a('aHome'), area = vec4a('aArea'), tint = vec4a('aTint'), seed = home.w, T = u.clock
  const kind = tint.w.add(0.001).div(10).floor(), size = tint.w.sub(kind.mul(10))
  const is = (k: number) => kind.sub(k).abs().lessThan(0.5)
  const r2 = fract(seed.mul(17.31)), r3 = fract(seed.mul(5.77))
  // where along its stretch of x, 0..1
  const lane = (moved: Node<'float'>) => fract(home.x.sub(area.x).add(moved.mul(area.z)).div(area.y.max(0.1)))
  const ends = (f: Node<'float'>) => smoothstep(0, 0.07, f).mul(smoothstep(1, 0.93, f))
  const at = (f: Node<'float'>) => area.x.add(f.mul(area.y))

  // A leaf skitters in gusts: it goes, stops, and goes again. The distance is the integral of the gust.
  const w = 0.75, gustPhase = T.mul(w).add(home.z.mul(0.35)).add(r2.mul(1.2))
  const gone = T.add(sin(gustPhase).mul(0.96 / w)).mul(r3.mul(0.35).add(0.55))
  const gust = cos(gustPhase).mul(0.96).add(1)
  const fSkit = lane(gone)
  const hop = smoothstep(1.1, 1.9, gust).mul(sin(gone.mul(5).add(seed.mul(30))).max(0))
  const skit = vec3(at(fSkit), home.y.add(hop.mul(r2.mul(0.14).add(0.03))).add(0.014), home.z.add(sin(gone.mul(1.3).add(seed.mul(9))).mul(0.3)))
  const skitSpin = seed.mul(6.28).add(gone.mul(r2.sub(0.5).mul(5)))
  const skitTilt = hop.mul(sin(gone.mul(9).add(seed.mul(20))).mul(1.3)).add(sin(seed.mul(91)).mul(0.12))

  // After two they lift off the ground and go round the wrong way, against the wind.
  const up = fract(T.mul(r3.mul(0.03).add(0.05)).add(seed))
  const circle = T.mul(-1.5).add(seed.mul(9))
  const reach = smoothstep(0, 0.3, up)
  const lift = vec3(
    home.x.sub(area.z.mul(up.mul(1.8))).add(cos(circle).mul(0.4).mul(reach)),
    home.y.add(0.014).add(smoothstep(0.04, 0.95, up).mul(area.w).mul(r2.mul(0.7).add(0.35))),
    home.z.add(sin(circle).mul(0.4).mul(reach)),
  )

  // Petals come down slowly, swinging.
  const fall = fract(home.y.div(area.w).sub(T.mul(r3.mul(0.1).add(0.22)).div(area.w)))
  const fPetal = lane(T.mul(0.25).add(sin(T.mul(0.9).add(phase(seed, 4.1))).mul(0.3)))
  const petal = vec3(at(fPetal), fall.mul(area.w), home.z.add(sin(T.mul(0.7).add(phase(seed, 8.3))).mul(0.4)))

  // Seeds ride the wind, nodding.
  const fSeed = lane(T.mul(r3.mul(0.2).add(0.28)).add(sin(T.mul(0.5).add(seed.mul(6))).mul(0.25)))
  const fluff = vec3(at(fSeed), home.y.add(sin(T.mul(0.8).add(phase(seed, 6.1))).mul(0.22)).add(sin(T.mul(2.1).add(seed.mul(20))).mul(0.04)), home.z.add(sin(T.mul(0.5).add(phase(seed, 12.9))).mul(0.45)))

  // Snow fills a box; a box that follows the player wraps the flakes round, so they stay put in the world.
  const box = area.xyz
  const drift = home.xyz.add(vec3(
    sin(T.mul(0.6).add(phase(seed, 3.1))).mul(0.3).add(T.mul(0.12)),
    T.mul(r3.mul(0.2).add(0.3)).negate(),
    cos(T.mul(0.47).add(phase(seed, 9.7))).mul(0.25),
  ))
  const centre = area.w.greaterThan(0.5).select(u.eye.add(vec3(0, 0.8, 0)), home.xyz)
  const rel = fract(area.w.greaterThan(0.5).select(drift.sub(centre), drift.sub(home.xyz).add(box.mul(vec3(r2, r3, seed).sub(0.5)))).div(box).add(0.5)).sub(0.5).mul(box)
  const snow = centre.add(rel)

  const raw = is(SKITTER).select(skit, is(LIFT).select(lift, is(PETAL).select(petal, is(SEED).select(fluff, snow))))
  const p = push(raw, seed)

  // flat things tumble in a basis of their own; fluff and snow face the player
  const spin = is(SKITTER).select(skitSpin, is(LIFT).select(circle.mul(0.8), T.mul(r2.sub(0.5).mul(2.2)).add(seed.mul(6))))
  const tilt = is(SKITTER).select(skitTilt, is(LIFT).select(sin(T.mul(2.4).add(seed.mul(30))).mul(1.1).mul(reach), sin(T.mul(1.7).add(seed.mul(30))).mul(1.2)))
  const faces = is(SEED).or(is(SNOW))
  const ax = faces.select(u.right, vec3(cos(spin), 0, sin(spin)))
  const ay = faces.select(u.up, vec3(sin(spin).negate().mul(cos(tilt)), sin(tilt), cos(spin).mul(cos(tilt))))

  const dist = p.sub(u.eye).length()
  const grown = size.mul(is(SNOW).select(fract(seed.mul(9.13)).pow(2).mul(1.15).add(0.45), float(1))).max(dist.mul(0.0024))
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })
  m.positionNode = p.add(ax.mul(positionGeometry.x.mul(grown))).add(ay.mul(positionGeometry.y.mul(grown)))

  const street = placeToStreet(p), open = outdoorsAt(street).mul(inCarriage(street).oneMinus()).mul(smoothstep(snowLine.sub(1.5), snowLine.add(1.5), street.y)) // none under the roof
  const wrap = is(SKITTER).select(ends(fSkit), is(LIFT).select(smoothstep(0, 0.05, up).mul(smoothstep(1, 0.75, up)), is(PETAL).select(ends(fPetal).mul(smoothstep(0, 0.12, fall)), is(SEED).select(ends(fSeed), is(SNOW).select(open, float(1))))))
  const far = size.mul(260).add(8)
  const vA = varying(wrap.mul(smoothstep(0.6, 1.2, dist)).mul(smoothstep(far, far.mul(0.6), dist)).mul(smoothstep(0.05, 0.3, lum())).mul(setFade))
  const vKind = varying(kind), vSeed = varying(seed), vShade = varying(sin(tilt).abs().mul(0.3).add(0.8))
  const vTint = varying(tint.rgb.mul(mix(u.cool, u.warm, 0.4)))
  const q = uv().mul(2).sub(1)

  // leaf: pointed at both ends, a midrib and a stalk, inside an ink edge
  const bend = q.y.mul(q.y).mul(0.14)
  const half = float(1).sub(q.y.div(0.86).pow(2)).max(0).mul(0.56).add(sin(q.y.mul(17).add(vSeed.mul(9))).mul(0.025))
  const out = q.x.sub(bend).abs().sub(half)
  const stalk = smoothstep(0.09, 0.04, q.x.sub(bend).abs()).mul(q.y.lessThan(-0.7).select(1, 0))
  const leafA = smoothstep(0.04, -0.03, out).mul(q.y.abs().lessThan(0.86).select(1, 0)).max(stalk)
  const vein = smoothstep(0.075, 0.025, q.x.sub(bend).abs()).max(smoothstep(0.06, 0.02, q.y.sub(q.x.sub(bend).abs().mul(0.9)).mul(2.4).fract().sub(0.5).abs()).mul(0.45))
  const leaf = mix(mix(vTint, vTint.mul(0.45), vein), rgb(INK), smoothstep(-0.2, -0.07, out).max(stalk))
  // petal: a round tip with a nick in it
  const pr = vec2(q.x.div(q.y.add(1).mul(0.33).add(0.2)), q.y).length().add(smoothstep(0.3, 0, q.x.abs()).mul(q.y.max(0)).mul(0.35))
  const petalA = smoothstep(0.98, 0.86, pr)
  const petalC = mix(vTint, vTint.mul(vec3(1.0, 0.7, 0.75)), smoothstep(0.2, -0.9, q.y))
  // seed: a little parasol of fine strokes over its husk
  const c = q.sub(vec2(0, 0.2)), cr = c.length(), ca = atan(c.y, c.x)
  const rays = smoothstep(0.45, 0.9, cos(ca.mul(11).add(vSeed.mul(20))).abs()).mul(smoothstep(0.82, 0.55, cr)).mul(c.y.greaterThan(-0.18).select(1, 0))
  const stem = smoothstep(0.07, 0.02, q.x.abs()).mul(q.y.lessThan(0.2).select(1, 0)).mul(q.y.greaterThan(-0.75).select(1, 0))
  const husk = smoothstep(0.17, 0.1, q.sub(vec2(0, -0.72)).mul(vec2(1.6, 1)).length())
  const seedA = rays.mul(0.75).max(stem.mul(0.6)).max(husk).max(smoothstep(0.22, 0.05, cr))
  const seedC = mix(vTint, vTint.mul(0.3), husk)
  // snow: a soft, uneven dab, every one a little different
  const flakeR = q.mul(vec2(vSeed.mul(40).sin().mul(0.22).add(1.12), vSeed.mul(40).sin().mul(-0.22).add(1.12))).length().add(sin(atan(q.y, q.x).mul(2).add(vSeed.mul(30))).mul(0.1)).add(sin(atan(q.y, q.x).mul(3).add(vSeed.mul(71))).mul(0.07))
  const flakeA = smoothstep(0.98, 0.12, flakeR).mul(vSeed.mul(53).sin().mul(0.2).add(0.74))

  const k = (n: number) => vKind.sub(n).abs().lessThan(0.5)
  m.colorNode = k(PETAL).select(petalC.mul(vShade), k(SEED).select(seedC, k(SNOW).select(vTint, leaf.mul(vShade))))
  m.opacityNode = k(PETAL).select(petalA, k(SEED).select(seedA, k(SNOW).select(flakeA, leafA))).mul(vA)
  return m
}
