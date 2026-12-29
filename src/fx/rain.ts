import * as THREE from 'three/webgpu'
import { float, fract, max, mix, mx_noise_float, positionGeometry, smoothstep, time, uniform, uv, varying, vec3, vec4 } from 'three/tsl'
import { frames, outdoorsAt, perPlace, worldToStreet, type V3 } from '../engine/frame'
import { facing, instances, rand, sheet, type Effect } from './common'

export type RainOptions = { size?: [number, number, number]; count?: number; wind?: number; color?: THREE.ColorRepresentation; /** The rain of one place: it goes where the eye goes, and falls only over this part of the ground. */ over?: Over }
/** [x0, z0, x1, z1] in street coordinates. Together the four cover the whole ground once, so two places never rain on the same spot. */
export type Over = keyof typeof GROUND
const GROUND = { street: [-17, -19, 17, 999], bridge: [-999, -999, -17, 999], stop: [17, -999, 999, 999], hill: [-17, -999, 17, -19] } as const
/** Under these no rain falls, on top of the rooms (engine/frame.ts, `dryBoxes`). Street coordinates, [low corner, high corner]; measured by rays upward from 1.9 m. */
export const roofs: [V3, V3][] = [
  [[25.4, -1, 7.0], [33.2, 3.2, 9.6]], // the shelter at the stop
  [[-4.4, -1, 2.55], [5.1, 3.0, 3.5]], // the eaves over the shop's front
  [[-9.5, -1, 13.3], [9.8, 3.0, 17]], // the eaves of the houses across the road
  [[-4.7, 8, -32.6], [-1.1, 12.3, -29.5]], // the hut on the hill
  [[11.8, -1, 11.0], [19.4, 3.6, 18.8]], // the tunnel by the lane, round the bend, and a step before its mouth: drops against that dark look as if they fell inside
]
/** The night train, wherever it stands with its doors open: neither rain nor snow comes in. The middle of its floor, in street coordinates; far below the ground when there is none. */
export const carriage = uniform(new THREE.Vector3(0, -99, 0))
/** 1 inside that train, 0 outside it, at a point in street coordinates. */
export function inCarriage(s: any): any { const d = s.sub(carriage).sub(vec3(0, 1.3, 0)).abs().sub(vec3(3.55, 1.45, 1.25)); return smoothstep(0.05, 0, max(d.x, max(d.y, d.z))) }
/** The falling box: this wide, this deep in front of the eye, and from this far under it. */
const BOX = 18, HIGH = 11, AHEAD = 5, UNDER = 4
const eye = new THREE.Vector3(), way = new THREE.Vector3()
const middle = uniform(new THREE.Vector3()).onRenderUpdate((({ camera }: { camera: THREE.Camera }, self: { value: THREE.Vector3 }) => {
  eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(worldToStreet)
  camera.getWorldDirection(way).transformDirection(worldToStreet).setY(0)
  self.value.copy(eye).addScaledVector(way.lengthSq() > 1e-4 ? way.normalize() : way.set(0, 0, 0), AHEAD)
}) as never) as any

/**
 * Gentle evening rain drawn as dry-brush strokes. The box is centred on the object in X and Z and
 * stands on it: y runs from 0 to size[1]. `wind` is sideways drift along +X in m/s.
 */
export function rain({ size = [BOX, HIGH, BOX], count = 1200, wind = 0.55, color = '#8fc4c0', over }: RainOptions): Effect {
  const [w, h, d] = size, speed = rand(4).mul(1.2).add(3.8), fall = rand(2).sub(time.mul(speed).div(h)), drift = rand(1).add(time.mul(wind / w))
  let center: any = vec3(fract(drift).sub(0.5).mul(w), fract(fall).mul(h), rand(3).sub(0.5).mul(d))
  let dir: any = vec3(float(wind).div(speed), -1, 0).normalize(), shown: any = float(1), high: any = center.y.div(h)
  if (over) {
    // each drop has its own place in the world and comes round again as the box moves off it, so nothing slides along with the eye
    const around = (k: any, wide: number, at: any) => fract(k.sub(at.div(wide)).add(0.5)).sub(0.5).mul(wide).add(at)
    const low = middle.y.sub(UNDER)
    const s = vec3(around(drift, w, middle.x), fract(fall.sub(low.div(h))).mul(h).add(low), around(rand(3), d, middle.z))
    const [x0, z0, x1, z1] = GROUND[over]
    let dry: any = float(0)
    for (const [a, b] of roofs) { const inx = s.x.sub(a[0]).min(float(b[0]).sub(s.x)), iny = s.y.sub(a[1]).min(float(b[1]).sub(s.y)), inz = s.z.sub(a[2]).min(float(b[2]).sub(s.z)); dry = max(dry, smoothstep(0, 0.01, inx.min(iny).min(inz))) }
    const mine = s.x.greaterThanEqual(x0).and(s.x.lessThan(x1)).and(s.z.greaterThanEqual(z0)).and(s.z.lessThan(z1))
    const edge = smoothstep(w / 2, w / 2 - 2.5, s.x.sub(middle.x).abs()).mul(smoothstep(d / 2, d / 2 - 2.5, s.z.sub(middle.z).abs()))
    shown = outdoorsAt(s).mul(dry.oneMinus()).mul(over === 'hill' || over === 'stop' ? inCarriage(s).oneMinus() : float(1)).mul(mine.select(float(1), float(0))).mul(edge)
    const into = perPlace(uniform(new THREE.Matrix4()), (f) => (f ?? frames.street).fromStreet) as any
    center = into.mul(vec4(s, 1)).xyz; high = s.y.sub(low).div(h)
    dir = into.mul(vec4(dir, 0)).xyz
  }
  const f = facing(center)
  const near = float(1).sub(smoothstep(2, 11, f.dist))
  const length = mix(float(0.1), float(0.42), near).mul(rand(5).mul(1.0).add(0.5))
  // Never thinner than about a pixel, so far rain stays a soft stroke and does not sparkle.
  const width = mix(float(0.008), float(0.019), near).max(f.dist.mul(0.0017))

  const m = sheet()
  m.positionNode = center.add(dir.mul(positionGeometry.y.negate().mul(length))).add(f.right.mul(positionGeometry.x.mul(width).mul(shown.greaterThan(0).select(float(1), float(0)))))

  const seed = varying(rand(6))
  const vNear = varying(near)
  // Faint up close, and gone before it can become a bar across the lens. Fades in at the top of the box.
  const vAlpha = varying(
    mix(float(0.5), float(0.24), near)
      .mul(rand(7).pow(1.5).mul(1.1).add(0.3))
      .mul(smoothstep(1, 2.8, f.dist))
      .mul(smoothstep(1, 0.9, high))
      .mul(shown),
  )
  const u = uv().x.mul(2).sub(1)
  const v = uv().y // 1 = tail (top), 0 = head
  const taper = v.pow(0.6).mul(Math.PI).sin().max(0).pow(0.7)
  const bristle = mx_noise_float(vec3(u.mul(2.2), v.mul(5.5).add(seed.mul(40)), seed.mul(9)))
  const body = smoothstep(taper, taper.mul(0.1), u.abs())
  const dry = mix(float(1), smoothstep(-0.12, 0.2, bristle), smoothstep(0.15, 0.55, v))
  m.opacityNode = body.mul(dry).mul(vAlpha)
  const tint = uniform(new THREE.Color(color))
  m.colorNode = tint.mul(mix(float(0.78), float(1.1), seed)).mul(mix(float(0.85), float(1.05), vNear))

  const fx = instances(new THREE.PlaneGeometry(1, 1), m, Math.min(count, 2500))
  fx.object.name = 'rain'
  return fx
}
