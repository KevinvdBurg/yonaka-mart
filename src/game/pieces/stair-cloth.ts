// The way down from the bedroom: light worn edges on the steps, and the curtain at the foot, which parts down the middle for whoever comes near and swings after them.
import * as THREE from 'three/webgpu'
import { attribute, float, mix, mx_noise_float, positionLocal, smoothstep, step, uniform, varying, vec3 } from 'three/tsl'
import { cameraPlace, eyeIn, positionPlace } from '../../engine/frame'
import { propTint } from '../props'

// tools/blender/scenes/game_stairs.py: first riser, depth and height of a step; tools/blender/scenes/game_shop.py: the curtain
const X0 = 3.6, RUN = 2.85 / 14, RISE = 3.2 / 15, CLOTH = { x: 4, z: -3.24, top: 2.1, long: 0.72, half: 0.45 }

/** Feet have worn the front of every step pale. One strip a step, broken here and there, so that the flight reads as a flight from above. */
export function wornEdges(colour: any): any {
  const w = positionPlace, up = w.y.div(RISE), n = up.add(0.12).floor(), back = float(X0).add(0.012).sub(w.x).sub(n.sub(1).mul(RUN)) // how far behind the front of its own step
  const on = step(1, n).mul(step(n, 15)).mul(smoothstep(0.012, 0.004, up.sub(n).abs().mul(RISE))).mul(step(-4.62, w.z)).mul(step(w.z, -3.56)).mul(step(w.x, 3.7)).mul(step(0.55, w.x))
  const rough = w.z.mul(23).add(n.mul(7.3)).sin().add(w.z.mul(61).add(n.mul(3.1)).sin().mul(0.6)).mul(0.45) /* sines: noise for every pixel of the walls cost a tenth of a millisecond and more */, wide = float(0.034).add(rough.mul(0.012)), strip = smoothstep(wide.add(0.007), wide.sub(0.004), back).mul(smoothstep(-0.05, -0.03, back))
  const middle = smoothstep(0.62, 0.2, w.z.add(4.09).abs()).mul(0.45).add(0.55) // most where one walks
  return mix(colour, colour.mul(1.5).add(vec3(0.085, 0.045, 0.015).mul(propTint)), on.mul(strip).mul(middle).mul(0.85))
}

export function partingCloth(cloth: THREE.Mesh, material: THREE.MeshBasicNodeMaterial, camera: THREE.Camera) {
  // the middle one of the three is cut from rod to hem: every triangle belongs to one side
  const old = cloth.geometry, g = old.index ? old.toNonIndexed() : old.clone(), p = g.attributes.position!, side = new Float32Array(p.count)
  for (let i = 0; i < p.count; i += 3) { const s = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 < CLOTH.x ? -1 : 1; for (let k = i; k < i + 3; k++) { side[k] = s; if ((p.getX(k) - CLOTH.x) * s < 0) p.setX(k, CLOTH.x) } }
  g.setAttribute('side', new THREE.BufferAttribute(side, 1)); cloth.geometry = g; cloth.frustumCulled = false
  const part = uniform(0), sway = uniform(0), q = positionLocal as any, s = attribute('side', 'float') as any
  const v = float(CLOTH.top).sub(q.y).div(CLOTH.long).clamp(0, 1), edge = q.x.sub(CLOTH.x).mul(s).div(CLOTH.half).clamp(0, 1.1) // 0 where the two halves meet, 1 at the post
  // gathered towards its own post, more the lower it hangs, in folds; and carried along by whoever goes through
  const go = part.mul(smoothstep(0, 0.42, v)), x = edge.oneMinus().mul(0.6).mul(CLOTH.half).mul(s).mul(go), fold = edge.mul(17).add(v.mul(2)).sin().mul(0.035).mul(go).mul(smoothstep(0, 0.3, v))
  material.positionNode = q.add(vec3(x, go.mul(0.035).mul(v), fold.add(sway.mul(v.mul(v)).mul(edge.mul(-0.4).add(1)))))
  const crease = varying(edge.mul(17).add(v.mul(2)).cos().mul(go).mul(0.34).add(edge.mul(9).add(v.mul(1.5)).sin().mul(0.13)).add(1)) as any
  // from the stairs: indigo cotton with the lamps of the shop behind it, the moon of the front showing through, and light along hem and cut
  const w = positionPlace, inside = step(cameraPlace.z, w.z), m = w.xy.sub(vec3(4.01, 1.775, 0).xy), moon = smoothstep(0.107, 0.1, m.length()).mul(smoothstep(0.09, 0.097, m.sub(vec3(0.045, 0.035, 0).xy).length())), weave = mx_noise_float(vec3(w.x.mul(60), w.y.mul(9), 2)).mul(0.1).add(mx_noise_float(vec3(w.x.mul(14), w.y.mul(1.6), 5)).mul(0.22)).add(1)
  const low = smoothstep(2.1, 1.4, w.y), lamp = (propTint as any).mul(vec3(0.017, 0.021, 0.043).mul(low.mul(0.9).add(0.75)).add(vec3(0.03, 0.014, 0.006).mul(low))).mul(weave)
  const lit = mix(lamp, (propTint as any).mul(vec3(0.27, 0.15, 0.05)), moon.mul(0.75)).add((propTint as any).mul(vec3(0.09, 0.04, 0.012)).mul(smoothstep(1.41, 1.385, w.y)))
  material.colorNode = mix((material.colorNode as any).mul(crease.sub(1).mul(0.6).mul(part).add(1)), lit.mul(crease), inside)

  const eye = new THREE.Vector3(); let open = 0, speed = 0, swing = 0, rate = 0, last = 9
  return {
    /** `free`: nothing else holds the curtain. */
    update(dt: number, free: boolean, calm: boolean) {
      eyeIn('shop', camera as THREE.PerspectiveCamera, eye); if (eye.y > 4 || !cloth.visible) { last = 9; if (open < 0.001) return }
      const z = eye.z - CLOTH.z, far = Math.hypot((eye.x - CLOTH.x) * 0.8, z), near = eye.y < 2.4 && Math.abs(eye.x - CLOTH.x) < 1.2, want = free && near ? 1 - THREE.MathUtils.smoothstep(far, z < 0 ? 0.75 : 0.45, z < 0 ? 1.3 : 1.05) : 0
      const d = Math.min(dt, 0.04), past = last < 9 && Math.sign(last) !== Math.sign(z) && Math.abs(last - z) < 0.6; if (past && !calm && free) rate += Math.sign(z - last) * 1.1; last = z
      const goal = want
      if (calm) { open += (goal - open) * (1 - Math.exp(-d * 6)); swing = 0 } else { speed += ((goal - open) * 46 - speed * (goal > open ? 11 : 6.5)) * d; open += speed * d; rate += (-swing * 34 - rate * 2.6) * d; swing += rate * d }
      part.value = THREE.MathUtils.clamp(open, 0, 1.05); sway.value = swing
    },
  }
}
