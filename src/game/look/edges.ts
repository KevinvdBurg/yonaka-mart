import { Vector3, type Node, type PerspectiveCamera, type TextureNode } from 'three/webgpu'
import { frames, originPlace, worldToStreet } from '../../engine/frame'
import { Fn, If, float, getViewPosition, screenSize, screenUV, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl'

export function silhouettes(camera: PerspectiveCamera, depth: TextureNode, beauty: TextureNode, grain: Node<'float'>) {
  const view = getViewPosition(screenUV, depth.r, uniform(camera.projectionMatrixInverse))
  const distance = view.length().min(60)
  // in street coordinates, whichever place the player is in
  const world = uniform(worldToStreet).mul(uniform(camera.matrixWorld).mul(vec4(view.normalize().mul(distance), 1))).xyz as Node<'vec3'>
  // the moon hangs over the street, however the place at the origin is turned
  const moonWay = uniform(new Vector3()).onRenderUpdate(((_f: unknown, self: { value: Vector3 }) => { self.value.set(-0.5, 0.52, -0.69).transformDirection(frames[originPlace()].fromStreet) }) as never) as unknown as Node<'vec3'>
  const strength = uniform(0), moon = uniform(0), tint = uniform(new Vector3(1, 1, 1))
  const pixel = screenSize.y.div(720).max(0.75).div(screenSize)
  const reach = pixel.mul(float(3.1).div(distance.mul(0.105).add(1)).max(1))
  const sample = (x: number, y: number) => depth.sample(screenUV.add(reach.mul(vec2(x, y))).clamp(0, 1)).r

  // A step in perspective depth, expressed as a fraction of the foreground distance.
  const taps = vec4(sample(1, 0), sample(-1, 0), sample(0, -1), sample(0, 1))
  const step = taps.sub(depth.r).mul(view.z.negate()).mul(1 / camera.near - 1 / camera.far)
  const cut = smoothstep(0.052, 0.19, step)
  const edge = cut.x.max(cut.y).max(cut.z).max(cut.w)
  const direction = vec2(cut.x.sub(cut.y), cut.w.sub(cut.z))
  const fade = smoothstep(0.8, 1.5, distance).mul(smoothstep(12, 32, distance).oneMinus())
  const weight = fade.mul(edge).mul(strength)
  const rim = Fn(() => {
    const light = vec3(0).toVar()
    If(weight.greaterThan(0.001), () => {
      // Opposite cuts are often a single blade of grass or a twig.
      const clean = cut.x.mul(cut.y).max(cut.z.mul(cut.w)).oneMinus()
      const outward = direction.div(direction.length().max(0.01))
      const across = vec2(outward.y.negate(), outward.x)
      const behind = screenUV.add(outward.mul(reach).mul(1.65))
      const side = across.mul(reach).mul(0.95)
      const sky = uniform(camera.matrixWorldInverse).mul(vec4(moonWay, 0))
      const facing = outward.dot(vec2(sky.x, sky.y.negate())).max(0)
      const blue = vec3(0.037, 0.099, 0.145).mul(facing).mul(moon)
      const spill = beauty.sample(behind).rgb.mul(2).add(beauty.sample(behind.add(side)).rgb)
        .add(beauty.sample(behind.sub(side)).rgb).mul(0.25).min(1.2)
      const pigment = beauty.rgb.min(1).mul(0.32).add(0.68)
      const dry = smoothstep(-0.28, 0.14, grain).mul(0.85).add(0.15)
      light.assign(spill.mul(0.46).add(blue).mul(pigment).mul(dry).mul(tint).mul(weight).mul(clean))
    })
    return light
  })()
  return { distance, world, edge, rim, strength, moon, tint }
}
