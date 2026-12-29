import * as THREE from 'three/webgpu'
import { atan, float, mix, mx_noise_float, positionGeometry, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl'
import { facing, instances, rand, sheet } from '../../../fx/common'

/** A new room on the tower: one brushstroke of gold closes round it, dust and gold leaf jump from the beams, and small paper lights are let go into the night. */
export function growth() {
  const object = new THREE.Group(), age = uniform(99); object.visible = false
  const ring = sheet({ depthTest: false }), p = uv().mul(2).sub(1), r = p.length(), a = atan(p.y, p.x.negate()).div(Math.PI * 2).add(0.5).add(0.2).fract()
  { // the circle: starts loaded and wet, ends dry and split
    const draw = smoothstep(0, 0.9, age), tip = smoothstep(0, 0.02, draw.mul(0.965).sub(a)), hair = mx_noise_float(vec3(r.mul(30), a.mul(3.2), 2)), wide = mix(float(0.15), float(0.06), a).mul(mx_noise_float(vec3(a.mul(7), 1, 1)).mul(0.35).add(1))
    const body = smoothstep(wide, wide.mul(0.72), r.sub(0.82).sub(mx_noise_float(vec3(p.mul(1.6), 4)).mul(0.035)).abs().add(hair.max(0).mul(0.09).mul(a.add(0.15))))
    const dry = smoothstep(-0.25, 0.1, hair.add(float(0.75).sub(a.mul(1.05)))), wear = smoothstep(-0.55, -0.15, mx_noise_float(vec3(p.mul(5), 9)).sub(smoothstep(1.5, 3.2, age).mul(1.5)))
    ring.colorNode = mix(vec3(0.92, 0.32, 0.04), vec3(1, 0.62, 0.16), hair.mul(0.6).add(0.55)).mul(smoothstep(0.07, 0, draw.mul(0.965).sub(a).abs()).mul(0.8).mul(float(1).sub(smoothstep(0.85, 1, age))).add(0.95)); ring.opacityNode = body.mul(tip).mul(dry).mul(wear).mul(0.95)
  }
  const circle = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), ring); circle.renderOrder = 2; object.add(circle)
  { // leaf
    const m = sheet(), th = rand(1).mul(6.28), out = vec3(th.cos(), rand(2).mul(0.9).sub(0.15), th.sin().mul(0.8)).normalize(), late = float(1).sub(age.mul(-1.5).exp()), side = rand(3)
    const c = out.mul(late.mul(rand(4).mul(1.7).add(0.7))).add(vec3(age.mul(1.5).add(side.mul(9)).sin().mul(0.16), age.mul(age).mul(-0.05).mul(side.add(0.5)).add(0.4), 0)), f = facing(c), turn = age.mul(side.mul(3).add(2.4)).add(side.mul(20)), k = rand(5).mul(0.045).add(0.022).mul(smoothstep(0, 0.12, age)).mul(float(1).sub(smoothstep(2.4, 4.2, age.add(side))))
    m.positionNode = c.add(f.right.mul(positionGeometry.x.mul(k).mul(turn.cos()))).add(vec3(0, positionGeometry.y.mul(k), 0)).add(f.to.mul(positionGeometry.x.mul(k).mul(turn.sin())))
    m.colorNode = mix(vec3(0.72, 0.32, 0.08), vec3(1, 0.74, 0.32), varying(turn.sin().abs().pow(6))).mul(1.15); m.opacityNode = smoothstep(0.5, 0.42, uv().sub(0.5).abs().x.max(uv().sub(0.5).abs().y).add(uv().x.mul(8).sin().mul(0.05)))
    const e = instances(new THREE.PlaneGeometry(2, 2), m, 130); e.object.renderOrder = 7; object.add(e.object)
  }
  { // paper lights, let go one after another
    const m = sheet(), born = rand(1).mul(1.5).add(0.2), t = age.sub(born).max(0), side = rand(2).mul(2).sub(1), c = vec3(side.mul(2.1).add(t.mul(0.7).add(side.mul(8)).sin().mul(0.16)).add(t.mul(0.12)), t.mul(rand(3).mul(0.3).add(0.42)).add(0.3), rand(4).mul(1.1).add(0.4)), f = facing(c)
    const k = rand(5).mul(0.1).add(0.19).mul(smoothstep(0, 0.6, t)), x = positionGeometry.x, y = positionGeometry.y; m.positionNode = c.add(f.right.mul(x.mul(k))).add(vec3(0, y.mul(k).mul(1.25), 0))
    const q = uv().mul(2).sub(1).mul(1.9), box = smoothstep(0.06, -0.02, q.x.abs().sub(q.y.mul(0.1).add(0.62)).max(q.y.abs().sub(0.78))), glow = smoothstep(1.9, 0.5, q.length()).pow(2), hot = smoothstep(1.2, 0, q.sub(vec2(0, -0.45)).length())
    const rib = smoothstep(0.06, 0.02, q.y.mul(2.6).fract().sub(0.5).abs()).mul(0.22), fade = varying(smoothstep(0, 0.6, t).mul(float(1).sub(smoothstep(4.2, 5.6, age))))
    m.colorNode = mix(vec3(1, 0.4, 0.1), mix(vec3(0.88, 0.36, 0.12), vec3(1, 0.84, 0.5), hot).mul(float(1).sub(rib)), box); m.opacityNode = box.mul(0.96).add(glow.mul(0.2)).min(1).mul(fade)
    const e = instances(new THREE.PlaneGeometry(2, 2), m, 18); e.object.renderOrder = 6; object.add(e.object)
  }
  return {
    object,
    start(room: THREE.Object3D, camera: THREE.Camera) { room.getWorldPosition(object.position); object.position.y += 0.7; circle.quaternion.copy(camera.quaternion); circle.position.copy(camera.position).sub(object.position).normalize().multiplyScalar(1.3); age.value = 0; object.visible = true },
    update(dt: number) { if (!object.visible) return; age.value += dt; if (age.value > 7) object.visible = false },
    stop() { object.visible = false },
  }
}
