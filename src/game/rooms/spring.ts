// The garden's spring: the stream out of the bamboo pipe and the pool it falls into, painted in flat bands, about eight drawings a second.
// The meshes `spring` and `spring_pool` come from tools/blender/scenes/game_tower.py (spring()); UVs are described there.
import * as THREE from 'three/webgpu'
import { color, float, mix, mx_noise_float, smoothstep, time, uv, vec3 } from 'three/tsl'
import { propTint } from '../props'

export function spring(live: Record<string, THREE.Mesh>) {
  const beat = time.mul(8).floor(), round = uv().x.mul(Math.PI * 2), v = float(1).sub(uv().y) // the model file stores v upside down
  if (live.spring) {
    // long streaks that run down the stream; noise on a cylinder, so there is no seam
    const n = mx_noise_float(vec3(round.cos().mul(1.3), round.sin().mul(1.3), v.mul(7).sub(beat.mul(0.55))))
    const m = new THREE.MeshBasicNodeMaterial()
    m.colorNode = mix(color('#3d6a66'), color('#b4d2c4'), smoothstep(0.02, 0.14, n).mul(0.75).add(smoothstep(0.86, 0.97, v))).mul(propTint)
    live.spring.material = m
  }
  if (live.spring_pool) {
    const far = v.mul(0.5), ragged = mx_noise_float(vec3(round.cos().mul(2.2), round.sin().mul(2.2), beat.mul(0.3))).mul(0.008)
    // a ring every 6 cm, travelling outwards from where the stream lands and dying towards the rim
    const phase = far.add(ragged).div(0.06).sub(beat.div(8).mul(1.5)).fract()
    const ring = smoothstep(0.16, 0.08, phase.sub(0.5).abs()).mul(smoothstep(0.2, 0.04, far))
    const dab = mx_noise_float(vec3(round.cos().mul(far).mul(16), round.sin().mul(far).mul(16), beat.mul(0.12)))
    const splash = smoothstep(0.024, 0.014, far.add(ragged))
    let c: any = mix(color('#1d3b38'), color('#3c6a62'), smoothstep(-0.05, 0.25, dab))
    c = mix(c, color('#93b5a0'), ring.mul(0.8))
    const m = new THREE.MeshBasicNodeMaterial()
    m.colorNode = mix(c, color('#c4dccb'), splash).mul(propTint)
    live.spring_pool.material = m
  }
}
