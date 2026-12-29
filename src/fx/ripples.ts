import * as THREE from 'three/webgpu'
import { float, hash, instanceIndex, mix, mx_noise_float, positionGeometry, smoothstep, time, uniform, uv, varying, vec2, vec3 } from 'three/tsl'
import type { Node } from 'three/webgpu'
import { facing, instances, sheet, type Effect } from './common'

/** How many of the raindrop rings there are, 0..1. The drift of the water stays. */
export const rings = uniform(1)
const CELL = 0.42 // metres between raindrop rings

/**
 * Distortion for a puddle reflection: add the result to the reflector's uv. A slow wavy drift plus
 * widening raindrop rings. `strength` is roughly the largest shift in uv units.
 */
export function rippleOffset(worldXZ: Node<'vec2'>, strength = 0.02): Node<'vec2'> {
  const p = worldXZ.mul(2.2)
  const drift = vec2(
    mx_noise_float(vec3(p.x, p.y.mul(1.7), time.mul(0.35))),
    mx_noise_float(vec3(p.x.add(19.1), p.y.mul(1.7), time.mul(0.31))),
  ).mul(0.35)

  const g = worldXZ.div(CELL)
  const home = g.floor()
  let sum: Node<'vec2'> = vec2(0)
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const cell = home.add(vec2(i, j))
    const id = cell.x.add(512).mul(1024).add(cell.y.add(512)).toUint()
    const clock = time.mul(hash(id).mul(0.35).add(0.6)).add(hash(id.add(7)).mul(9))
    const age = clock.fract()
    const turn = id.add(clock.floor().toUint().mod(31).mul(1048576)) // a new place every drop
    const centre = cell.add(vec2(hash(turn.add(1)), hash(turn.add(2))).mul(0.8).add(0.1))
    const d = g.sub(centre)
    const len = d.length().max(0.0001)
    const x = len.sub(age.mul(0.95))
    const wave = x.mul(24).sin().mul(x.mul(x).mul(-45).exp()).mul(age.oneMinus().pow(1.6)).mul(smoothstep(0, 0.08, age)).mul(hash(id.add(11)).lessThan(rings).select(float(1), float(0)))
    sum = sum.add(d.div(len).mul(wave))
  }
  return drift.add(sum.mul(1.8)).mul(strength)
}

export type SplashOptions = { size: [number, number]; count?: number }

/** Tiny drawn crown splashes on the ground, scattered over size[0] by size[1] metres around the object. */
export function splashes({ size: [w, d], count = 70 }: SplashOptions): Effect {
  const clock = time.mul(8).add(hash(instanceIndex.mul(3).add(1)).mul(64)) // 8 drawings a second
  const beat = clock.floor().toUint()
  const frame = clock.floor().mod(7) // three drawings, then four beats of nothing
  const turn = instanceIndex.mul(977).add(beat.div(7).mod(61))
  const c = vec3(hash(turn.add(5)).sub(0.5).mul(w), 0.002, hash(turn.add(9)).sub(0.5).mul(d))
  const f = facing(c)
  const scale = hash(turn.add(13)).mul(0.6).add(0.7).mul(frame.lessThan(3).select(float(1), float(0)))

  const m = sheet()
  m.positionNode = c
    .add(f.right.mul(positionGeometry.x.mul(0.085).mul(scale)))
    .add(vec3(0, positionGeometry.y.mul(0.05).mul(scale), 0))

  const step = varying(frame)
  const seed = varying(hash(turn.add(21)))
  const p = vec2(uv().x.mul(2).sub(1), uv().y) // x -1..1, y 0..1 from the ground
  const stroke = (a: [number, number], b: [number, number], r: number) => {
    const pa = p.sub(vec2(...a)), ba = vec2(b[0] - a[0], b[1] - a[1])
    const k = pa.dot(ba).div(ba.dot(ba)).clamp(0, 1)
    // thick where it leaves the water, pointed at the tip
    return smoothstep(0.035, -0.02, pa.sub(ba.mul(k)).length().sub(mix(float(r), float(r * 0.25), k)))
  }
  const dot = (x: number, y: number, r: number) => smoothstep(0.035, -0.02, p.sub(vec2(x, y)).length().sub(r))
  const ring = (rx: number, t: number) => smoothstep(t, 0, p.sub(vec2(0, 0.14)).div(vec2(rx, 0.12)).length().sub(1).abs())
  const a = stroke([0, 0.12], [0, 0.6], 0.09).max(stroke([-0.08, 0.12], [-0.3, 0.38], 0.06)).max(stroke([0.08, 0.12], [0.28, 0.34], 0.06))
  const b = ring(0.5, 0.22)
    .max(stroke([-0.32, 0.18], [-0.68, 0.7], 0.08))
    .max(stroke([-0.08, 0.22], [-0.16, 0.86], 0.07))
    .max(stroke([0.14, 0.2], [0.32, 0.74], 0.07))
    .max(stroke([0.34, 0.16], [0.74, 0.52], 0.08))
  const e = ring(0.85, 0.16).mul(0.75).max(dot(-0.78, 0.66, 0.07)).max(dot(-0.2, 0.86, 0.055)).max(dot(0.42, 0.74, 0.06)).max(dot(0.82, 0.44, 0.05))
  const art = step.lessThan(0.5).select(a, step.lessThan(1.5).select(b, e))
  m.opacityNode = art.mul(seed.mul(0.35).add(0.3))
  m.colorNode = uniform(new THREE.Color('#8fbfc4'))

  const fx = instances(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m, count)
  fx.object.name = 'splashes'
  return fx
}
