// Every point of light: dust in lamplight, fireflies, the lights of after two, embers. One material, the kind is data.
import * as THREE from 'three/webgpu'
import { atan, cos, float, fract, mix, positionGeometry, sin, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl'
import type { Node } from 'three/webgpu'
import { phase, push, setFade, u, vec4a } from './shared'

export const DUST = 0, BLINK = 1, WAVE = 2, RISE = 3, ORBIT = 4, EMBER = 5
/** Seconds since the parade set off, and how strongly its embers show. */
export const parade = { age: uniform(0), on: uniform(0) }

export type Light = {
  at: [number, number, number]; mode: number
  /** How far it wanders on each axis; for ORBIT the radii. */
  roam?: [number, number, number]; speed?: number
  color: [number, number, number]; lit?: boolean
  core: number; halo: number; glow?: number // halo strength
  rise?: number // RISE and EMBER: how high; EMBER also wants `along`, metres down the parade's road
  along?: number
}
export const lightSpec = (l: Light, seed: number) => ({
  aHome: [...l.at, seed],
  aMove: [...(l.roam ?? [0.2, 0.15, 0.2]), l.speed ?? 0.5],
  aTint: [...l.color, l.lit ? 1 : 0],
  aShape: [l.core, l.halo, l.mode + (l.glow ?? 0.3) * 0.1, l.mode === EMBER ? l.along ?? 0 : l.rise ?? 0],
})

/**
 * A crisp brush dab in a faint halo, premultiplied: the dab covers, the halo only adds, so a crowd never burns white.
 * With `water` set to a height, it draws the same lights as their broken reflections lying on that water.
 */
export function glowMaterial(water?: number) {
  const home = vec4a('aHome'), move = vec4a('aMove'), tint = vec4a('aTint'), shape = vec4a('aShape')
  const seed = home.w, mode = shape.z.add(0.001).floor(), strength = shape.z.sub(mode).mul(10)
  const is = (k: number) => mode.sub(k).abs().lessThan(0.5)
  const T = u.clock

  const wander = (t: Node<'float'>) => vec3(
    sin(t.add(phase(seed, 13.1))).mul(0.62).add(sin(t.mul(0.37).add(phase(seed, 7.7))).mul(0.38)),
    sin(t.mul(0.71).add(phase(seed, 29.3))).mul(0.65).add(sin(t.mul(1.63).add(phase(seed, 3.3))).mul(0.35)),
    sin(t.mul(0.83).add(phase(seed, 17.9))).mul(0.6).add(sin(t.mul(0.29).add(phase(seed, 23.7))).mul(0.4)),
  ).mul(move.xyz)
  // Fraction of the way up, for the lights that climb.
  const climb = (time: Node<'float'>) => fract(time.mul(move.w).div(shape.w.max(0.1)).add(fract(seed.mul(5.3))))
  const emberLife = (time: Node<'float'>) => fract(time.mul(fract(seed.mul(7.1)).mul(0.22).add(0.28)).add(fract(seed.mul(3.7))))
  const path = (time: Node<'float'>) => {
    const t = time.mul(move.w).add(seed.mul(100))
    const drift = home.xyz.add(wander(t))
    const risen = home.xyz.add(wander(t.mul(0.6))).add(vec3(0, climb(time).mul(shape.w), 0))
    const a = time.mul(move.w).mul(seed.greaterThan(0.5).select(1, -0.8)).add(phase(seed, 41.3))
    const round = home.xyz.add(vec3(cos(a).mul(move.x), sin(t.mul(0.9)).mul(move.y).add(sin(t.mul(2.3)).mul(0.12)), sin(a).mul(move.z))).add(vec3(sin(t.mul(1.7)).mul(0.25), 0, cos(t.mul(1.3)).mul(0.25)))
    const e = emberLife(time)
    const ember = home.xyz.add(vec3(sin(time.mul(2.3).add(phase(seed, 19.7))).mul(0.16).add(0.35).mul(e), e.mul(move.x.add(1.2)), cos(time.mul(1.9).add(phase(seed, 5.1))).mul(0.2).mul(e)))
    return is(ORBIT).select(round, is(RISE).select(risen, is(EMBER).select(ember, drift)))
  }

  const now = path(T)
  const p0 = push(now, seed, water === undefined ? 1 : 1)
  // How it shines right now.
  const period = fract(seed.mul(9.1)).mul(3).add(3.4), f = fract(T.div(period).add(fract(seed.mul(31.7))))
  const blink = smoothstep(0, 0.07, f).mul(smoothstep(0.52, 0.08, f).pow(1.5))
  const wave = sin(T.div(5.5).sub(home.x.div(9)).mul(6.2832).add(fract(seed.mul(3)).mul(0.5))).mul(0.5).add(0.5).pow(2.6).mul(0.92).add(0.08)
  const dust = sin(T.mul(fract(seed.mul(11)).add(0.5)).add(phase(seed, 53.9))).mul(0.5).add(0.5).pow(2).mul(0.6).add(0.4)
  const g = climb(T), rising = smoothstep(0, 0.14, g).mul(smoothstep(1, 0.6, g))
  const e = emberLife(T)
  const ember = smoothstep(0, 0.06, e).mul(smoothstep(1, 0.35, e)).mul(parade.on).mul(shape.w.lessThan(parade.age.mul(1.15).add(9)).select(1, 0))
  const breathe = sin(T.mul(1.4).add(phase(seed, 61.3))).mul(0.18).add(0.82)
  const shine = is(BLINK).select(blink, is(WAVE).select(wave, is(RISE).select(rising, is(ORBIT).select(breathe, is(EMBER).select(ember, dust)))))

  let p: Node<'vec3'> = p0, size: Node<'float'> = shape.y, shrink: Node<'float'> = float(1), mirrorAlpha: Node<'float'> = float(1)
  if (water !== undefined) {
    // The point on the water where the eye sees the light's twin.
    const twin = vec3(p0.x, float(water * 2).sub(p0.y), p0.z)
    const k = u.eye.y.sub(water).div(u.eye.y.sub(twin.y).max(0.05)).clamp(0, 1)
    const on = u.eye.add(twin.sub(u.eye).mul(k))
    const ripple = sin(on.z.mul(31).add(T.mul(3.1)).add(seed.mul(20))).mul(0.025)
    const lifted = u.eye.add(on.sub(u.eye).mul(0.93)) // towards the eye, clear of the water's surface
    p = lifted.add(u.right.mul(ripple.mul(k)))
    shrink = k.mul(0.93)
    mirrorAlpha = smoothstep(1.55, 1.15, on.z.abs()).mul(smoothstep(13, 11, on.x.abs()))
  }

  const dist = p.sub(u.eye).length()
  // Never smaller than about a pixel and a half, and gone before it would be a sparkle.
  const core = shape.x.mul(shrink).max(dist.mul(0.0022))
  size = size.mul(shrink).max(core.mul(2))
  const far = shape.x.mul(850).add(6)
  const lamp = u.warm.x.mul(0.5).add(u.warm.y.mul(0.35)).add(u.warm.z.mul(0.15))
  const lit = mix(float(1), smoothstep(0.05, 0.4, lamp), tint.w)
  const alpha = shine.mul(smoothstep(0.6, 1.15, p0.sub(u.eye).length())).mul(smoothstep(far, far.mul(0.55), dist.div(shrink.max(0.05)))).mul(lit).mul(setFade).mul(mirrorAlpha)

  // Which way it is heading on screen, for tails.
  const vel = now.sub(path(T.sub(0.3)))
  const flat = vec2(vel.dot(u.right), vel.dot(u.up))
  const heading = flat.length().greaterThan(0.005).select(flat.div(flat.length().max(0.005)), vec2(0, 1))

  const stretch = water === undefined ? float(1) : float(2.4)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })
  m.blending = THREE.CustomBlending
  m.blendSrc = THREE.OneFactor
  m.blendDst = THREE.OneMinusSrcAlphaFactor
  m.positionNode = p.add(u.right.mul(positionGeometry.x.mul(size).mul(2))).add(u.up.mul(positionGeometry.y.mul(size).mul(2).mul(stretch)))

  const vA = varying(alpha), vK = varying(core.div(size)), vSeed = varying(seed), vMode = varying(mode), vGlow = varying(strength), vHead = varying(heading)
  const vTint = varying(tint.rgb.mul(mix(vec3(1), u.warm, tint.w))), vLit = varying(tint.w)
  const q = uv().mul(2).sub(1)
  const r = q.length(), ang = atan(q.y, q.x)
  // Not a perfect disc: a dab of the brush.
  const rough = r.mul(sin(ang.mul(2).add(vSeed.mul(20))).mul(0.08).add(sin(ang.mul(5).add(vSeed.mul(47))).mul(0.035)).add(1))
  const dab = smoothstep(vK.mul(1.25), vK.mul(0.7), rough)
  const along = q.dot(vHead), across = q.x.mul(vHead.y).sub(q.y.mul(vHead.x))
  const back = along.negate().div(0.9).clamp(0, 1)
  const flick = sin(along.mul(11).add(u.clock.mul(7)).add(vSeed.mul(30))).mul(back).mul(vK.mul(0.55))
  const width = vK.mul(back.oneMinus())
  const tail = smoothstep(width.add(0.02), width.mul(0.35), across.add(flick).abs()).mul(along.lessThan(0).select(1, 0)).mul(back.oneMinus().pow(0.5)).mul(vMode.sub(ORBIT).abs().lessThan(0.5).select(1, 0))
  const body = dab.max(tail.mul(0.75))
  const halo = smoothstep(1, vK.mul(0.5), r).pow(2.4).mul(vGlow)
  // Cores are brightest in the middle: a pale heart inside the colour.
  const heart = smoothstep(vK.mul(0.75), 0, rough).mul(vLit.oneMinus())
  const colour = mix(vTint, vTint.add(vec3(0.35, 0.4, 0.3)), heart)
  const a = body.mul(vA)
  m.colorNode = colour.mul(a).add(vTint.mul(halo).mul(vA))
  m.opacityNode = a.mul(mix(float(0.85), float(0.45), vLit))
  return m
}
