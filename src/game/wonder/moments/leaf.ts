import * as THREE from 'three/webgpu'
import { float, mix, positionGeometry, smoothstep, time, uniform, uv, varying, vec2, vec3 } from 'three/tsl'
import { facing, instances, rand, sheet } from '../../../fx/common'
import { twoFront, twoOrigin as streetOrigin } from '../../look/two'
import { layout } from '../../../engine/frame'

/** While the world is a drawing, drops of ink hang in the air and drift up. When the colour comes back each one bursts into gold leaf that tumbles down. Both read the same fronts as the picture, so they never fall out of step. */
export function inkAndLeaf(count = 260) {
  const twoOrigin = streetOrigin.sub(vec3(...layout.shop.at))
  const object = new THREE.Group(), show = uniform(1)
  const home = vec3(rand(1).sub(0.5).mul(8), rand(2).mul(2.3).add(0.35), rand(3).mul(6.4).sub(3.1))
  const d = home.sub(twoOrigin).length(), seen = rand(9).lessThan(show).select(float(1), 0)
  const inked = twoFront.ink.sub(d), back = twoFront.back.sub(d)

  { // ink: a wet black bead, gold along its lower rim
    const m = sheet(), rise = inked.max(0).mul(0.035).mul(rand(4).add(0.5)), c = home.add(vec3(time.mul(0.9).add(rand(5).mul(6)).sin().mul(0.02), rise, 0)), f = facing(c)
    const k = smoothstep(0.2, 1.6, inked).mul(float(1).sub(smoothstep(-0.1, 0.12, back))).mul(seen).mul(smoothstep(0.7, 1.3, f.dist)).mul(rand(6).pow(3).mul(0.024).add(0.006))
    const wob = time.mul(2.3).add(rand(7).mul(20)).sin().mul(0.13)
    m.positionNode = c.add(f.right.mul(positionGeometry.x.mul(k).mul(float(1).add(wob)))).add(vec3(0, positionGeometry.y.mul(k).mul(float(1).sub(wob)), 0))
    const p = uv().mul(2).sub(1), r = p.length(), rim = smoothstep(0.62, 0.86, r).mul(smoothstep(0.55, -0.7, p.y)), glint = smoothstep(0.24, 0.12, p.sub(vec2(-0.32, 0.4)).length())
    m.colorNode = mix(vec3(0.004, 0.007, 0.014), vec3(1, 0.68, 0.3), rim.mul(0.85)).add(glint.mul(vec3(0.75, 0.86, 0.9))); m.opacityNode = smoothstep(1, 0.86, r)
    const e = instances(new THREE.PlaneGeometry(2, 2), m, count); e.object.renderOrder = 6; object.add(e.object)
  }
  { // gold leaf: torn squares that flash when they turn
    const m = sheet(), age = back.max(0), side = rand(11), push = home.sub(twoOrigin).normalize(), late = float(1).sub(age.mul(-0.9).exp())
    const tumble = age.mul(rand(12).mul(3.2).add(2)).add(rand(13).mul(6.28)), fall = age.mul(age).mul(0.028).mul(rand(14).add(0.4)), c = home.add(push.mul(late.mul(0.45))).add(vec3(age.mul(1.7).add(side.mul(9)).sin().mul(0.11), late.mul(0.16).sub(fall), age.mul(1.3).add(side.mul(5)).cos().mul(0.09))), f = facing(c)
    const k = smoothstep(-0.05, 0.1, back).mul(float(1).sub(smoothstep(2.4, 5.2, age.add(side.mul(1.2))))).mul(seen).mul(smoothstep(0.7, 1.4, f.dist)).mul(rand(15).mul(0.017).add(0.008))
    const x = positionGeometry.x, y = positionGeometry.y, a = rand(16).mul(6.28).add(age.mul(0.8)), rx = x.mul(a.cos()).sub(y.mul(a.sin())), ry = x.mul(a.sin()).add(y.mul(a.cos()))
    m.positionNode = c.add(f.right.mul(rx.mul(k).mul(tumble.cos()))).add(vec3(0, ry.mul(k), 0)).add(f.to.mul(rx.mul(k).mul(tumble.sin())))
    const flash = varying(tumble.mul(1.0).sin().abs().pow(9)), tone = varying(rand(17)), p = uv().sub(0.5).abs(), torn = p.x.max(p.y).add(uv().x.mul(9).add(tone.mul(30)).sin().mul(uv().y.mul(7).sin()).mul(0.07))
    m.colorNode = mix(vec3(0.62, 0.3, 0.07), vec3(1, 0.7, 0.28), tone).mul(flash.mul(1.9).add(0.55)); m.opacityNode = smoothstep(0.46, 0.4, torn)
    const e = instances(new THREE.PlaneGeometry(2, 2), m, count); e.object.renderOrder = 7; object.add(e.object)
  }
  return { object, show }
}
