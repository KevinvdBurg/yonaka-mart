import * as THREE from 'three/webgpu'
import { color, float, fract, mix, mx_fractal_noise_float, mx_noise_float, positionWorld, cameraPosition, smoothstep, step, time, uniform, vec2, vec3 } from 'three/tsl'
import { intoPlace } from '../engine/frame'

type Tone = { low: string; mid: string; top: string; cloud: string; stars: number; moon: number; cover: number }
const tones: Record<string, Tone> = {
  dusk: { low: '#eab08c', mid: '#5f9fa6', top: '#24506a', cloud: '#d99a90', stars: 0.3, moon: 0, cover: 0.55 },
  night: { low: '#2f6070', mid: '#1c3f5c', top: '#111f3e', cloud: '#3a5c70', stars: 1, moon: 1, cover: 0.4 },
  dawn: { low: '#ffd08c', mid: '#f0a08e', top: '#5f9aa8', cloud: '#ffc4a0', stars: 0.1, moon: 0, cover: 0.45 },
}
/** One painted dome for every outdoor place. Its colours glide between evening, night and morning. */
export function gameSky() {
  const u = { low: uniform(new THREE.Color()), mid: uniform(new THREE.Color()), top: uniform(new THREE.Color()), cloud: uniform(new THREE.Color()), stars: uniform(0), moon: uniform(0), cover: uniform(0.4) }
  const d = intoPlace(positionWorld.sub(cameraPosition)).normalize(), /* one sky over all places, fixed to the street */ brush = mx_fractal_noise_float(vec3(d.x.mul(3), d.y.mul(14), d.z.mul(3)), 3).mul(0.06), h = d.y.add(brush)
  let c: any = mix(u.low, u.mid, smoothstep(0, 0.24, h)); c = mix(c, u.top, smoothstep(0.2, 0.75, h))
  const cell = d.xz.div(d.y.max(0.06)).mul(18), id = cell.floor(), rnd = fract(id.x.mul(127.1).add(id.y.mul(311.7)).sin().mul(43758.5))
  const twinkle = time.mul(rnd.mul(1.5).add(0.6)).add(rnd.mul(40)).sin().mul(0.25).add(0.75)
  c = c.add(smoothstep(0.02, 0.06, cell.fract().sub(vec2(rnd, fract(rnd.mul(17)))).length()).oneMinus().mul(step(0.88, rnd)).mul(smoothstep(0.12, 0.45, d.y)).mul(u.stars).mul(twinkle).mul(vec3(1, 0.93, 0.75)))
  const moon = d.sub(vec3(-0.5, 0.52, -0.69).normalize()).length()
  c = mix(c, color('#fff0c8'), smoothstep(0.075, 0.066, moon).mul(u.moon)).add(smoothstep(0.42, 0.05, moon).pow(2).mul(0.2).mul(u.moon).mul(vec3(1, 0.92, 0.7)))
  const q = vec3(d.x.mul(2.2).add(time.mul(0.004)), d.y.mul(7), d.z.mul(2.2)), puff = mx_fractal_noise_float(q, 5)
  const cl = smoothstep(float(0.62).sub(u.cover), float(0.86).sub(u.cover), puff.add(0.3)).mul(smoothstep(-0.02, 0.1, d.y)).mul(smoothstep(0.75, 0.3, d.y))
  c = mix(c, u.cloud.mul(mx_noise_float(q.mul(4)).mul(0.12).add(1)).mul(smoothstep(-0.1, 0.35, puff).mul(0.5).add(0.62)), cl.mul(0.8))
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }); m.colorNode = c
  const object = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), m); object.renderOrder = -10; object.frustumCulled = false
  const goal: Record<string, THREE.Color> = {}, want = { stars: 0, moon: 0, cover: 0.4 }; let speed = 1
  const set = (name: string, instant = false) => { const t = tones[name] ?? tones.night!; for (const k of ['low', 'mid', 'top', 'cloud'] as const) { goal[k] = new THREE.Color(t[k]); if (instant) u[k].value.copy(goal[k]) } Object.assign(want, { stars: t.stars, moon: t.moon, cover: t.cover }); if (instant) for (const k of ['stars', 'moon', 'cover'] as const) u[k].value = want[k]; speed = 0.5 }
  set('dusk', true)
  return { object, set, update(dt: number) { const k = 1 - Math.exp(-dt * speed); for (const n of ['low', 'mid', 'top', 'cloud'] as const) u[n].value.lerp(goal[n]!, k); for (const n of ['stars', 'moon', 'cover'] as const) u[n].value += (want[n] - u[n].value) * k } }
}
