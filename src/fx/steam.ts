import * as THREE from 'three/webgpu'
import { float, instanceIndex, mix, mx_noise_float, positionGeometry, smoothstep, time, uniform, uv, varying, vec3 } from 'three/tsl'
import { facing, instances, rand, sheet } from './common'

export type SteamOptions = { width?: number; height?: number; density?: number; color?: THREE.ColorRepresentation; /** The light of the room, as a node. Steam has none of its own. */ light?: any }

const VEILS = 7

/**
 * Hand-painted steam: a few wide, soft veils. Origin = centre of the steaming surface, +Y up. `width` is the breadth of
 * that surface, `height` how far they climb, `color` the light under them, `density` the opacity.
 */
export function steam({ width = 0.5, height = 0.7, density = 1, color = '#ffb060', light: room = float(1) }: SteamOptions = {}): {
  object: THREE.Object3D
  update: (dt: number, t: number) => void
} {
  const ph = rand(1)
  // Spread along the surface by instance number, so no two stack and gaps stay open.
  const slot = float(instanceIndex).mul(0.618).add(0.21).fract()
  const base = vec3(slot.sub(0.5).mul(width * 0.8), 0, rand(3).sub(0.5).mul(width * 0.5))
  const y = positionGeometry.y // 0..1
  const tall = rand(4).mul(0.6).add(0.6).mul(height)
  const f = facing(base)
  const curl = y.mul(rand(7).mul(2).add(2.4)).sub(time.mul(0.62)).add(ph.mul(6.28)).sin().mul(y).mul(width * 0.16)
  const lean = rand(5).sub(0.5).mul(y.mul(y)).mul(width * 0.7)
  const wide = rand(6).mul(0.4).add(0.9).mul(width * 0.72).mul(y.mul(0.8).add(0.6))

  const m = sheet()
  m.positionNode = base
    .add(vec3(0, y.mul(tall), 0))
    // sway along camera-right, so the curl reads from every side
    .add(f.right.mul(positionGeometry.x.mul(wide).add(curl).add(lean)))

  const p = varying(ph)
  const u = uv().x.mul(2).sub(1)
  const v = uv().y
  const scroll = v.mul(1.7).sub(time.mul(0.3))
  const n1 = mx_noise_float(vec3(scroll, p.mul(31), time.mul(0.07)))
  const n2 = mx_noise_float(vec3(u.mul(1.3).add(n1.mul(0.6)).add(p.mul(17)), scroll.mul(1.5), 2))
  // The spine wanders as it climbs; the breadth grows from a thread at the broth to a veil.
  const spine = v.mul(4.6).sub(time.mul(0.75)).add(p.mul(6.28)).sin().mul(0.26).mul(v.add(0.2)).add(n1.mul(0.24))
  const half = v.mul(0.34).add(0.2).mul(n1.mul(0.35).add(1))
  const s = u.sub(spine).div(half).add(n2.mul(0.35))
  // One side of the stroke is a little firmer, neither is an edge.
  const shape = smoothstep(1.25, 0.25, s).mul(smoothstep(-1.7, 0.1, s))
  const torn = smoothstep(v.mul(0.9).sub(0.95), v.mul(0.9).sub(0.05), n2)
  const ends = smoothstep(0.0, 0.2, v).mul(smoothstep(0.96, 0.18, v)).mul(smoothstep(1.0, 0.55, u.abs()))
  const breath = time.mul(0.45).add(p.mul(6.28)).sin().mul(0.25).add(0.75)
  m.opacityNode = shape.mul(torn).mul(ends).mul(breath).mul(float(0.6 * density)).min(1)

  const under = uniform(new THREE.Color(color))
  const cream = uniform(new THREE.Color('#fff1da'))
  const shade = mix(cream, under, 0.45).mul(0.72)
  const body = mix(shade, cream, smoothstep(-0.6, 0.9, s.add(n2.mul(0.35))))
  m.colorNode = mix(mix(body, under, 0.5), body, smoothstep(0, 0.5, v)).mul(room)

  const fx = instances(new THREE.PlaneGeometry(1, 1, 1, 16).translate(0, 0.5, 0), m, VEILS)
  fx.object.name = 'steam'
  return fx
}
