import {
  AdditiveBlending, Group, InstancedBufferAttribute, InstancedBufferGeometry, Layers, Mesh, PlaneGeometry,
  type PerspectiveCamera, type Scene, type Texture, Vector3,
} from 'three/webgpu'
import {
  attribute, cameraFar, cameraNear, cameraWorldMatrix, float, mix, mx_noise_float, pass,
  perspectiveDepthToViewZ, positionGeometry, positionView, screenUV, smoothstep, texture, uniform, uv, varying, vec3, vec4,
} from 'three/tsl'
import { cameraPlace, frames, intoPlace } from '../../../engine/frame'
import { facing, rand, sheet } from '../../../fx/common'
import { byHut, type Built } from '../../places'
import { amount, type MakePart } from '../types'
import { fixtures } from './fixtures'

const air = new WeakMap<Scene, { object: Group; depth: Texture }>()
const layer = 23

// Sample the finished depth buffer, including the cutouts in front of lamps. No framebuffer copy.
export function airPass(scene: Scene, camera: PerspectiveCamera, depth: Texture) {
  const object = new Group()
  air.set(scene, { object, depth })
  const layers = new Layers()
  layers.set(layer)
  return pass(object, camera, { samples: 0, depthBuffer: false }).setLayers(layers)
}

function quads(centres: number[][]) {
  const g = new InstancedBufferGeometry(), plane = new PlaneGeometry(1, 1)
  g.setIndex(plane.index)
  g.setAttribute('position', plane.attributes.position)
  g.setAttribute('uv', plane.attributes.uv)
  g.setAttribute('centre', new InstancedBufferAttribute(new Float32Array(centres.flat()), 3))
  g.instanceCount = centres.length
  return g
}

function build(place: Built, depth: Texture) {
  const { lamps, rain } = fixtures(place.id)
  const clock = uniform(0), moon = uniform(0), train = uniform(0)
  const group = new Group(), frame = frames[place.id]; group.userData.frame = frame; group.matrixAutoUpdate = false; group.matrix = frame.group.matrix
  const from = new Vector3(-0.64, 1, -0.88).transformDirection(frame.fromStreet).divideScalar(new Vector3(-0.64, 1, -0.88).normalize().y) // the way moonlight falls
  const centre = attribute('centre', 'vec3')
  const g = quads(lamps.map(l => l.centre))
  g.setAttribute('size', new InstancedBufferAttribute(new Float32Array(lamps.flatMap(l => l.size)), 3))
  g.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(lamps.flatMap(l => [...l.colour, Number(l.train)])), 4))

  const size = attribute('size', 'vec3'), tint = attribute('tint', 'vec4')
  const shaft = size.z.lessThan(0), cone = size.z.greaterThan(0)
  const local = positionGeometry.xy.mul(2).mul(size.xy)
  const card = intoPlace(cameraWorldMatrix.mul(vec4(local, 0, 0)).xyz)
  const side = facing(centre).right
  const slant = shaft.select(vec3(from.x, 1, from.z), vec3(0, 1, 0))
  const upright = side.mul(local.x).add(slant.mul(local.y))
  const m = sheet({ forceSinglePass: true, blending: AdditiveBlending, depthTest: false })
  m.positionNode = centre.add(size.z.equal(0).select(card, upright))

  const q = uv().mul(2).sub(1), down = uv().y.oneMinus()
  const radial = q.dot(q)
  const halo = radial.mul(-4.6).exp().mul(smoothstep(0.5, 1, radial).oneMinus())
  const width = cone.select(down.mul(0.81).add(0.19), down.mul(0.25).add(0.75))
  const along = smoothstep(0, 0.1, down).mul(smoothstep(0.2, 1, down).oneMinus())
  const noise = mx_noise_float(vec3(q.x.mul(4.3).add(clock.mul(0.12)), q.y.mul(1.8), centre.x.add(clock.mul(0.08))))
  const ray = smoothstep(0.04, width, q.x.abs()).oneMinus().pow(2).mul(along)
  const shape = size.z.equal(0).select(halo, ray).mul(noise.mul(shaft.select(0.58, 0.22)).add(1))
  const d = perspectiveDepthToViewZ(texture(depth, screenUV).r, cameraNear, cameraFar)
  const thickness = size.x.min(1.25).mul(0.64)
  const soft = smoothstep(thickness.negate(), thickness, positionView.z.sub(d))
  const eye = cameraPlace.sub(centre)
  const dist = size.z.equal(0).select(eye.length(), eye.xz.length())
  const gain = varying(smoothstep(size.x.mul(0.52).add(0.4), size.x.add(1.1), dist)
    .mul(shaft.select(moon, mix(float(1), train, tint.w))))
  const warm = place.id === 'hill' ? place.lights.warm.mul(varying(byHut(centre))) : place.lights.warm, powered = warm.mul(smoothstep(0.25, 0.7, warm.g))
  m.colorNode = tint.rgb.mul(powered).mul(gain).mul(shape).mul(soft)
  const mesh = new Mesh(g, m)
  mesh.frustumCulled = false
  mesh.layers.set(layer)
  group.add(mesh)

  const count = rain.length * 14
  const drops = quads(Array.from({ length: count }, (_, i) => rain[i % rain.length]))
  const streak = sheet({ forceSinglePass: true, blending: AdditiveBlending })
  const height = centre.y.min(place.id === 'hill' ? 1.36 : 3.6)
  const fall = rand(1).add(clock.mul(rand(2).add(3.9)).div(height)).fract()
  const offset = vec3(rand(3).sub(0.5).mul(1.3).add(fall.sub(0.5).mul(0.25)), fall.mul(height).negate(), rand(4).sub(0.5).mul(1.2))
  const p = centre.add(offset), f = facing(p)
  const length = rand(5).mul(0.11).add(0.08)
  streak.positionNode = p.add(f.right.mul(positionGeometry.x.mul(f.dist.mul(0.002).max(0.011))))
    .add(vec3(-0.09, 1, 0).mul(positionGeometry.y.mul(length)))
  const catchLight = varying(smoothstep(0.05, 0.28, fall).mul(smoothstep(0.45, 0.96, fall).oneMinus())
    .mul(smoothstep(0.8, 2.6, f.dist)).mul(smoothstep(0.1, 0.8, offset.xz.length()).oneMinus()))
  streak.colorNode = vec3(1, 0.65, 0.3).mul(powered).mul(0.63)
  streak.opacityNode = smoothstep(0, 1, radial).oneMinus().mul(catchLight)
  const shower = new Mesh(drops, streak)
  shower.frustumCulled = false
  group.add(shower)
  return { group, clock, moon, train, drops, count, shower, place }
}

export const makeLight: MakePart = async ({ scene, settings }) => {
  const target = air.get(scene)
  const object = target?.object ?? new Group()
  const built = new Map<Built, ReturnType<typeof build>>()
  return {
    object,
    add(place) {
      if (!target || built.has(place)) return
      const made = build(place, target.depth); built.set(place, made); object.add(made.group)
    },
    enter() {},
    event() {},
    update(dt, _t, _camera, state) {
      const night = state?.phase === 'two' || state?.phase === 'break'
      for (const { group, clock, moon, train, drops, count, shower, place } of built.values()) {
        moon.value += ((night ? 1 : 0) - moon.value) * (1 - Math.exp(-dt * 2.4))
        group.visible = frames[place.id].group.visible && place.root.visible; if (!group.visible) continue
        group.matrixWorldNeedsUpdate = true
        if (!settings.reducedMotion) clock.value += dt
        train.value = place.train?.visible ? 1 : 0
        shower.visible = count > 0 && !settings.reducedMotion && !!place.rains[0]?.visible
        drops.instanceCount = Math.ceil(count * amount(settings))
      }
    },
  }
}
