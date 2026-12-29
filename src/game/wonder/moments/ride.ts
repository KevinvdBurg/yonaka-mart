import * as THREE from 'three/webgpu'
import { cameraPosition, float, mix, mx_fractal_noise_float, mx_noise_float, positionGeometry, positionWorld, smoothstep, step, time, uniform, uv, varying, vec2, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { detail } from '../../../engine/chunks'
import { frames, type Frame } from '../../../engine/frame'
import { facing, instances, rand, sheet } from '../../../fx/common'
import { carriage } from '../../../fx/rain'
import { wheels } from '../../audio/ambience'
import { HALT, buried, halt } from '../../pieces/halt'
import type { Built } from '../../places'
import type { State } from '../../story/engine'

const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u) }
const CENTRE = -2.2 // the middle of the carriage, on the rails
const MOUTH = 6.8, LONG = 62 // where the tunnel begins, from the middle of the platform, and how long it is

/** Night 8. The player steps aboard, the doors slide shut and the station goes by. After the tunnel the line lies just under the sea; then the train climbs into snow clouds and comes down at the halt on the mountain, which is the real hill.
 *  The carriage stands still and the world goes past it. The fact `ride` says how far the story is, so a loaded game finds the train where it was. It lasts until the game shows another place. */
export function ride(standing: THREE.Object3D) {
  const object = new THREE.Group(), outside = new THREE.Group(), cabin = new THREE.Group(); object.userData.parked = true; object.add(outside); object.visible = false
  const run = uniform(0), high = uniform(0), starry = uniform(0), warm = uniform(new THREE.Color(1, 1, 1)), track = uniform(0), under = uniform(1), white = uniform(0), shown = uniform(1)
  { // the sea
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), v = positionWorld.sub(cameraPosition), d = v.length(), p = vec2(positionWorld.x.add(run), positionWorld.z), far = smoothstep(60, 330, d)
    const swell = mx_fractal_noise_float(vec3(p.x.mul(0.05), p.y.mul(0.16), time.mul(0.1)), 3), chop = mx_noise_float(vec3(p.x.mul(0.34), p.y.mul(1.15), time.mul(0.35))).mul(float(1).sub(smoothstep(14, 90, d)))
    const flat = v.xz.div(v.xz.length()), aim = flat.dot(vec2(-0.587, -0.81)), path = smoothstep(0.86, 1, aim).pow(2)
    const glint = smoothstep(0.12, 0.42, mx_noise_float(vec3(p.x.mul(0.5), p.y.mul(2.1), time.mul(0.6))).add(swell.mul(0.6)).add(path.mul(0.32))).mul(path).mul(float(1).sub(smoothstep(70, 260, d).mul(0.72)))
    m.colorNode = mix(mix(vec3(0.012, 0.043, 0.085), vec3(0.035, 0.12, 0.175), smoothstep(-0.25, 0.4, swell.add(chop.mul(0.6)))), vec3(0.052, 0.135, 0.18), far).add(vec3(0.8, 0.8, 0.6).mul(glint).mul(high.mul(0.03).min(1).mul(0.3).add(0.1))).add(vec3(0.05, 0.085, 0.09).mul(smoothstep(0.32, 0.5, chop.add(swell.mul(0.4)))))
    const zz = positionWorld.z.sub(track), beside = zz.abs().sub(3.5), rail = smoothstep(0.075, 0.03, beside.abs().sub(0.72).abs().add(chop.mul(0.05))), tie = smoothstep(0.17, 0.11, p.x.div(0.62).fract().sub(0.5).abs().mul(0.62)).mul(smoothstep(1.12, 1.02, beside.abs())), seen = smoothstep(46, 6, d).mul(under)
    m.colorNode = mix(m.colorNode as any, vec3(0.05, 0.075, 0.085), tie.mul(seen).mul(0.6)); m.colorNode = mix(m.colorNode as any, vec3(0.2, 0.3, 0.32), rail.mul(seen).mul(0.75))
    const sea = new THREE.Mesh(new THREE.CircleGeometry(390, 64).rotateX(-Math.PI / 2), m); sea.frustumCulled = false; sea.renderOrder = -9; sea.name = 'sea'; outside.add(sea)
  }
  { // telegraph poles that somebody once planted in the sea; low enough that the window shows their arms
    const bits = [new THREE.CylinderGeometry(0.075, 0.11, 5.2, 7).translate(0, 1.45, 0), new THREE.CylinderGeometry(0.3, 0.42, 0.7, 9).translate(0, 0.1, 0), new THREE.BoxGeometry(1.5, 0.1, 0.1).rotateY(0.6).translate(0, 3.75, 0), new THREE.BoxGeometry(1.1, 0.09, 0.09).rotateY(0.6).translate(0, 3.35, 0)].map((g) => (g.index ? g.toNonIndexed() : g))
    const m = new THREE.MeshBasicNodeMaterial({ fog: false }), n = 14, gap = 13
    const poles = new THREE.InstancedMesh(mergeGeometries(bits)!, m, n), q = new THREE.Matrix4(); for (let i = 0; i < n; i++) poles.setMatrixAt(i, q.makeTranslation((i - n / 2) * gap, 0, -8.5)); m.colorNode = mix(vec3(0.02, 0.035, 0.06), vec3(0.045, 0.066, 0.09), smoothstep(0.2, -0.4, positionGeometry.x.mul(9)))
    poles.frustumCulled = false; poles.name = 'poles'; poles.userData.gap = gap; outside.add(poles)
  }
  { // the shop, far down: one tower, one lit window brighter than the rest
    const m = sheet(), u = uv(), x = u.x.sub(0.5).mul(16).add(u.y.sub(0.2).mul(1.6)), y = u.y.mul(22), n = mx_noise_float(vec3(x, y, 1)).mul(0.25), tier = y.sub(1.5).div(3.1), floor = tier.floor(), half = float(4.4).sub(floor.mul(0.72)).add(n), body = step(x.abs(), half.sub(smoothstep(0.72, 1, tier.fract()).mul(-0.7))).mul(step(floor, 4)).mul(step(1.5, y))
    const isle = step(x.div(8).pow(2).add(y.div(2.4).add(n.mul(0.4)).pow(2)), 0.95), pane = smoothstep(0.34, 0.28, x.add(floor.mul(0.9)).mul(0.62).fract().sub(0.5).abs()).mul(smoothstep(0.24, 0.19, tier.fract().sub(0.4).abs())).mul(body).mul(step(0.5, float(3.4).sub(x.abs().sub(half.sub(3))))), one = step(floor.sub(3).abs(), 0.5).mul(step(x.abs(), 1.2))
    m.colorNode = mix(mix(vec3(0.02, 0.05, 0.06), vec3(0.035, 0.05, 0.085), body), vec3(1, 0.62, 0.24).mul(one.mul(0.9).add(0.55)), pane).add(vec3(1, 0.5, 0.16).mul(smoothstep(4.6, 0, vec2(x.add(0.2), y.sub(12.4)).length()).pow(3)).mul(0.35)); m.opacityNode = body.max(isle)
    const home = new THREE.Mesh(new THREE.PlaneGeometry(16, 22), m); home.name = 'home'; home.renderOrder = -8; outside.add(home)
  }
  { // clouds, painted flat below and round above, lit by the moon
    const m = sheet(), far = rand(1), side = step(0.22, rand(8)).mul(2).sub(1), z = far.mul(far).mul(74).add(9).mul(side.negate()), wide = rand(2).mul(13).add(9).add(far.mul(16)), span = float(190), x = rand(3).mul(span).sub(run.mul(1)).mod(span).add(span).mod(span).sub(span.div(2)), y = rand(4).mul(9).add(13).sub(high).sub(far.mul(4)), c = vec3(x, y, z), f = facing(c)
    m.positionNode = c.add(f.right.mul(positionGeometry.x.mul(wide))).add(vec3(0, positionGeometry.y.mul(wide.mul(0.36)), 0))
    const u = uv().mul(2).sub(1), s = varying(rand(5)).mul(50), n = mx_fractal_noise_float(vec3(u.x.mul(1.7).add(s), u.y.mul(1.1), s), 4), top = float(0.62).sub(u.x.mul(u.x).mul(0.9)).add(n.mul(0.62)), low = float(-0.45).add(mx_noise_float(vec3(u.x.mul(3).add(s), 1, 2)).mul(0.12))
    const shape = smoothstep(0, 0.16, top.sub(u.y)).mul(smoothstep(-0.12, 0.14, u.y.sub(low))).mul(smoothstep(1, 0.72, u.x.abs())), lit = smoothstep(0.62, 0.02, top.sub(u.y).add(u.x.mul(0.16)).add(n.mul(0.24)))
    m.colorNode = mix(vec3(0.05, 0.12, 0.19), vec3(0.62, 0.66, 0.6), lit.mul(0.8)).add(vec3(0.05, 0.05, 0.03)); m.opacityNode = shape.mul(varying(smoothstep(6, 16, z.abs()).mul(smoothstep(span.div(2), span.div(2).sub(26), x.abs()))).mul(0.93))
    const e = instances(new THREE.PlaneGeometry(2, 2), m, 46); e.object.name = 'clouds'; e.object.renderOrder = -6; outside.add(e.object)
  }
  { // among the stars: slow sparks that pass the glass, each a four-pointed stroke
    const m = sheet({ blending: THREE.AdditiveBlending }), span = float(80), side = step(0.3, rand(8)).mul(2).sub(1), z = rand(1).mul(34).add(3.2).mul(side.negate()), x = rand(2).mul(span).sub(run.mul(0.16)).mod(span).add(span).mod(span).sub(span.div(2)), c = vec3(x, rand(3).mul(22).sub(9).add(time.mul(0.3).add(rand(4).mul(9)).sin().mul(0.25)), z), f = facing(c), k = rand(5).pow(3).mul(0.3).add(0.05).mul(f.dist.mul(0.045).add(0.35))
    m.positionNode = c.add(f.right.mul(positionGeometry.x.mul(k))).add(vec3(0, positionGeometry.y.mul(k), 0)); const q = uv().mul(2).sub(1), star = float(0.035).div(q.x.abs().mul(q.y.abs()).mul(9).add(q.length().mul(0.32)).add(0.03)).mul(smoothstep(1, 0.2, q.length())), tw = varying(time.mul(rand(6).add(0.5)).add(rand(7).mul(30)).sin().mul(0.3).add(0.7)), tone = varying(rand(9))
    m.colorNode = mix(vec3(0.55, 0.8, 0.9), vec3(1, 0.74, 0.4), step(0.55, tone)).mul(star).mul(tw).mul(starry); const e = instances(new THREE.PlaneGeometry(2, 2), m, 170); e.object.name = 'sparks'; e.object.renderOrder = -5; outside.add(e.object)
  }
  const near: { o: THREE.Object3D; x: number; z: number }[] = [], solid = (parts: [THREE.BufferGeometry, string][]) => { const list = parts.map(([g, hex]) => { const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), n = q.attributes.position!.count; q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => c.toArray()[i % 3]!), 3)); return q }); const m = new THREE.MeshBasicNodeMaterial({ vertexColors: true, fog: false }); return new THREE.Mesh(mergeGeometries(list)!, m) }
  const pass = (o: THREE.Object3D, x: number, z: number) => { o.visible = false; outside.add(o); near.push({ o, x, z }) }, halo = (r: number, k: number) => { const m = sheet({ blending: THREE.AdditiveBlending }), q = uv().sub(0.5).length(); m.colorNode = vec3(1, 0.6, 0.24).mul(smoothstep(0.5, 0, q).pow(2)).mul(k); m.opacityNode = float(1); const o = new THREE.Mesh(new THREE.PlaneGeometry(r, r), m); o.renderOrder = -4; return o }
  const strip = (w: number, l: number, k: number) => { const m = sheet({ blending: THREE.AdditiveBlending }), q = uv(), n = mx_noise_float(vec3(q.x.mul(3), q.y.mul(l * 2.4), time.mul(0.7))); m.colorNode = vec3(1, 0.58, 0.22).mul(smoothstep(0.05, 0.3, n.add(q.y.mul(0.35)))).mul(smoothstep(0.5, 0.12, q.x.sub(0.5).abs())).mul(smoothstep(0, 0.6, q.y)).mul(k); m.opacityNode = float(1); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(0, 0.03, l / 2), m); o.renderOrder = -7; return o }
  { // a buoy with a lamp, leaning in the swell
    const g = new THREE.Group(), b = solid([[new THREE.CylinderGeometry(0.62, 0.42, 0.5, 14).translate(0, 0.1, 0), '#6b2f2a'], [new THREE.CylinderGeometry(0.16, 0.4, 1.5, 6).translate(0, 1.1, 0), '#7a3a30'], [new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12).translate(0, 1.88, 0), '#2b3346'], [new THREE.SphereGeometry(0.16, 12, 8).translate(0, 2.05, 0), '#ffd58a']]), h = halo(2.6, 0.55); h.position.y = 2.05; g.add(b, h, strip(0.9, 4.5, 0.4)); g.name = 'buoy'; pass(g, 62, -7.5)
  }
  { // one house on posts, somebody still up
    const g = new THREE.Group(), post = (x: number, z: number): [THREE.BufferGeometry, string] => [new THREE.CylinderGeometry(0.11, 0.13, 2.4, 7).translate(x, 0.2, z), '#161c2c'], roof = new THREE.CylinderGeometry(0.12, 3.1, 1.5, 4, 1).rotateY(Math.PI / 4).scale(1.15, 1, 0.8).translate(0, 4.2, 0)
    const b = solid([post(-1.9, -1.2), post(1.9, -1.2), post(-1.9, 1.2), post(1.9, 1.2), [new THREE.BoxGeometry(5.2, 0.16, 3.6).translate(0, 1.35, 0), '#332a34'], [new THREE.BoxGeometry(3.9, 2.1, 2.5).translate(0, 2.45, 0), '#3a3440'], [roof, '#1d2a42'], [new THREE.BoxGeometry(1.15, 0.85, 0.06).translate(-0.7, 2.5, 1.27), '#ffc870'], [new THREE.BoxGeometry(0.06, 0.85, 0.08).translate(-0.7, 2.5, 1.28), '#3a2a2c'], [new THREE.BoxGeometry(1.15, 0.06, 0.08).translate(-0.7, 2.5, 1.28), '#3a2a2c'], [new THREE.BoxGeometry(0.75, 1.6, 0.05).translate(1.05, 2.2, 1.27), '#6a4632'], [new THREE.BoxGeometry(1.9, 0.12, 0.7).translate(3.1, 0.2, 1.6), '#332a34']])
    const h = halo(4.6, 0.42); h.position.set(-0.7, 2.5, 1.5); const w = strip(1.6, 7, 0.5); w.position.set(-0.7, 0, 1.7); g.add(b, h, w); g.name = 'house'; pass(g, 118, -15)
  }
  // the tunnel behind the station: dark stone with a lamp now and then
  const tunnel = new THREE.Group(); { const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), p = positionGeometry, n = mx_fractal_noise_float(p.mul(vec3(0.7, 2.6, 1)), 3), lit = smoothstep(2.6, 0.2, vec2(p.x.div(9).fract().sub(0.5).mul(9), p.y.sub(1.9).mul(1.3)).length()); m.colorNode = vec3(0.022, 0.034, 0.055).mul(n.mul(0.7).add(1)).add(vec3(0.5, 0.24, 0.075).mul(lit.pow(2)).mul(n.mul(0.5).add(0.8))); for (const z of [-1.95, 1.95]) tunnel.add(new THREE.Mesh(new THREE.PlaneGeometry(LONG, 6).translate(LONG / 2, 1.2, z), m)); tunnel.visible = false; object.add(tunnel) }
  { // snow that goes past, and the inside of a cloud
    const m = sheet(), span = float(26), side = step(0.5, rand(7)).mul(2).sub(1), c = vec3(rand(1).mul(span).sub(run.mul(1)).mod(span).add(span).mod(span).sub(span.div(2)), rand(2).mul(7).sub(time.mul(rand(3).mul(0.5).add(0.5))).mod(7).add(7).mod(7).sub(1.5), rand(4).pow(2).mul(9).add(1.75).mul(side) /* well clear of the panes, or it seems to snow in here */.add(0)), f = facing(c.add(vec3(0, 0, 0))), k = rand(5).mul(0.028).add(0.018)
    m.positionNode = c.add(f.right.mul(positionGeometry.x.mul(k))).add(vec3(0, positionGeometry.y.mul(k), 0)); m.colorNode = vec3(0.62, 0.74, 0.82); m.opacityNode = smoothstep(1, 0.45, uv().mul(2).sub(1).length()).mul(white.min(1)).mul(0.9); const e = instances(new THREE.PlaneGeometry(2, 2), m, 260); e.object.name = 'flakes'; e.object.renderOrder = -2; outside.add(e.object)
    const w = sheet({ side: THREE.DoubleSide }), q = positionGeometry, n = mx_fractal_noise_float(vec3(q.x.add(run.mul(0.5)).mul(0.22), q.y.mul(0.42), time.mul(0.06).add(q.z)), 4); w.colorNode = mix(vec3(0.1, 0.17, 0.25), vec3(0.36, 0.45, 0.52), smoothstep(-0.5, 0.55, n.add(q.y.mul(0.09)))); w.opacityNode = smoothstep(-0.55, 0.25, n.add(shown.mul(2)).sub(1)); for (const z of [-3.4, 3.4]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(44, 16).translate(0, 1.5, z), w); o.name = 'mist'; o.renderOrder = -3; outside.add(o) }
  }
  // ---- inside: what the model leaves open, because nobody was ever meant to sit here
  const lamp = smoothstep(4.2, 0.4, positionWorld.sub(cameraPosition).length()), paint = (hex: string, rough = 1) => { const m = new THREE.MeshBasicNodeMaterial({ fog: false }), c = new THREE.Color(hex), p = positionGeometry, n = mx_fractal_noise_float(p.mul(vec3(5, 2.2, 5)), 3); m.colorNode = vec3(c.r, c.g, c.b).mul(n.mul(0.34 * rough).add(1)).mul(smoothstep(-0.2, 1.7, p.y).mul(0.5).add(0.5)).mul(lamp.mul(0.25).add(0.8)).mul(warm); return m }
  const cream = paint('#d9a35c'), wood = paint('#5b2f22'), red = paint('#8f2c22'), dark = paint('#3a2028'), slab = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 1, 4, 1).translate(x, y, z), m); cabin.add(o); return o }
  const leaves: THREE.Group[] = []
  for (const s of [-1, 1]) {
    slab(0.05, 2.5, 2.1, s * 3.19, 1.2, 0, cream); slab(0.06, 1.98, 0.86, s * 3.17, 0.97, 0, wood); slab(0.07, 0.56, 0.5, s * 3.155, 1.42, 0, dark); for (const z of [-0.47, 0.47]) slab(0.09, 2.05, 0.07, s * 3.15, 1.0, z, dark); slab(0.09, 0.07, 1.0, s * 3.15, 2.02, 0, dark)
    // the platform doors, slid shut
    const c = s * 0.285, leaf = new THREE.Group(); leaf.name = 'leaf'; leaf.userData.side = s; for (const o of [slab(0.57, 0.87, 0.045, c, 0.425, 1.05, red), slab(0.57, 0.12, 0.045, c, 1.92, 1.05, cream), ...[-1, 1].map((e) => slab(0.05, 1.02, 0.045, c + e * 0.26, 1.365, 1.05, cream))]) leaf.add(o); cabin.add(leaf); leaves.push(leaf)
  }
  // both doorways are lined: a sill, a lintel, a post on either side, and a rubber strip where the far doors meet. Nothing of the sea shows between the boards and the doors
  for (const s of [-1, 1]) { slab(1.26, 0.05, 0.2, 0, -0.012, s * 1.02, dark); slab(1.26, 0.09, 0.12, 0, 2.015, s * 1.05, cream); for (const e of [-1, 1]) slab(0.07, 2.0, 0.07, e * 0.605, 1.0, s * 1.06, dark) }
  slab(0.045, 1.98, 0.03, 0, 0.99, -1.05, dark)
  // the passengers are mostly luggage
  const cases = new THREE.Group(), leather = (hex: string, w: number, h: number, d: number, x: number, z: number, turn: number, y = 0.47) => { const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, 3, 3, 2).translate(0, h / 2, 0), paint(hex, 1.5)); g.add(body); const add = (a: number, b: number, c: number, x1: number, y1: number, z1: number, m: THREE.Material) => g.add(new THREE.Mesh(new THREE.BoxGeometry(a, b, c).translate(x1, y1, z1), m)); for (const s of [-1, 1]) { add(0.035, h + 0.012, d + 0.012, s * w * 0.28, h / 2, 0, dark); add(0.03, 0.03, 0.012, s * w * 0.28, h * 0.7, d / 2 + 0.01, brass); add(0.05, 0.05, d + 0.016, s * (w / 2 - 0.02), h - 0.02, 0, dark); add(0.05, 0.05, d + 0.016, s * (w / 2 - 0.02), 0.025, 0, dark); add(0.014, 0.05, 0.02, s * 0.07, h + 0.022, 0, dark) } add(0.155, 0.018, 0.024, 0, h + 0.05, 0, dark); g.position.set(x, y, z); g.rotation.y = turn; cases.add(g); return g }
  const brass = paint('#e0a13e', 0.3), old = leather('#7a4526', 0.56, 0.38, 0.2, 1.62, -0.78, 0.1)
  { const m = new THREE.MeshBasicNodeMaterial(), q = uv(), line = step(0.5, mx_noise_float(vec3(q.x.mul(26), q.y.mul(5).floor().mul(3.1), 2)).add(0.55)).mul(step(q.y.mul(5).fract().sub(0.5).abs(), 0.14)).mul(step(q.x.sub(0.5).abs(), 0.36)).mul(step(q.y.sub(0.5).abs(), 0.36)); m.colorNode = mix(vec3(0.78, 0.66, 0.44), vec3(0.22, 0.13, 0.12), line.mul(0.75)).mul(warm).mul(mx_noise_float(vec3(q.mul(6), 1)).mul(0.14).add(0.92)); const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), m); tag.position.set(0, 0.16, 0.112); tag.rotation.z = -0.06; old.add(tag) }
  leather('#3f5a56', 0.44, 0.3, 0.18, 2.3, -0.8, -0.16); leather('#8a3c30', 0.36, 0.22, 0.17, 2.28, -0.79, 0.12, 0.79); leather('#a57a3c', 0.5, 0.32, 0.2, -1.5, -0.78, 0.2); leather('#4c3a5c', 0.4, 0.44, 0.2, -2.25, -0.79, -0.05); leather('#6a4a2c', 0.52, 0.34, 0.2, -2.0, 0.78, 3.0)
  cabin.add(cases)
  let at = -1, place: Built | undefined, hill: Built | undefined, aboard = false, cleared = false, up = -1, gone = 0, speed = 0, door = 0, asked = 0
  const berth = new THREE.Vector3(), from = new THREE.Vector3(), start = new THREE.Vector3(), step_ = new THREE.Vector3(), undo: (() => void)[] = [], others: THREE.Object3D[] = []
  const hide = (o: THREE.Object3D) => { if (!o.visible) return; o.visible = false; others.push(o) }
  // the hill as it goes past: its own scenery in a frame of its own, so that everything painted by place stays where it belongs
  const land = new THREE.Group(), own = { ...frames.hill, inv: new THREE.Matrix4() } as Frame, slab_ = new THREE.Matrix4(), turnBack = new THREE.Matrix4().makeRotationY(Math.PI), stop_ = halt(); land.matrixAutoUpdate = false; land.userData.frame = own; land.visible = false; land.add(stop_.object); object.add(land)
  const doors = (k: number) => { for (const l of leaves) l.position.x = l.userData.side * 0.6 * ease(k) }
  function board(camera: THREE.Camera, skip: boolean) {
    const b = place!, train = b.train!, g = b.ground, was = { bounds: g.bounds, solid: g.solid, more: g.more, spot: b.spots.train }
    from.copy(train.position); const root = b.root.position.clone(), seen = train.visible; train.visible = true
    undo.push(() => { train.position.copy(from); train.visible = seen; b.root.position.copy(root); g.bounds = was.bounds; g.solid = was.solid; g.more = was.more; if (was.spot) b.spots.train = was.spot })
    start.set(camera.position.x, 0, camera.position.z); berth.set(start.x + 0.3, 0, start.z - 0.12 - CENTRE) // how far the train has to come for the player to stand in its aisle
    const x = berth.x, z = berth.z + CENTRE; g.bounds = [[x - 2.75, z - 0.3, x + 2.75, z + 0.3], [x - 0.5, z - 0.78, x + 0.5, z + 0.78]]; g.solid = []; g.more = []; b.spots.train = [x, 1.25, z + 1.05]
    b.root.traverse((o) => { if (b.rains.includes(o) || o === train) return; if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false }) } if ((o as THREE.Mesh).isMesh) detail(o as THREE.Mesh, 0.01) }) // pieces that were out of sight on the platform come past the window now
    for (const r of b.rains) hide(r); track.value = z; object.add(cabin); cabin.position.set(x, from.y, z); object.visible = true; aboard = true; outside.visible = false; run.value = gone = speed = 0; high.value = 0; door = 1
    outside.position.set(x, 0, z); tunnel.position.set(x, 0, z); if (skip) { at = 60; gone = 200; door = 0; speed = 13 }
  }
  /** The hill, held against the standing train: `far` metres still to go. */
  function approach(far: number) {
    const [x, y, z] = HALT.train, high_ = 0.022 * far * far + 0.1 * far
    // hill coordinates -> the train there -> the train here
    land.matrix.makeTranslation(-(x + far), -(y + high_), -z).premultiply(turnBack).premultiply(slab_.makeTranslation(cabin.position.x, cabin.position.y, cabin.position.z)); land.matrixWorldNeedsUpdate = true; own.snow = frames.hill.snow; land.updateMatrixWorld(true); own.inv.copy(land.matrixWorld).invert()
  }
  function bring() {
    const b = hill; if (!b || b.root.parent === land) return
    const back = b.root.parent!, was: [THREE.Object3D, boolean][] = [], fine: THREE.Mesh[] = []; b.root.traverse((o) => { if (b.rains.includes(o)) { was.push([o, o.visible]); o.visible = false } else if (!o.visible) { was.push([o, false]); o.visible = true } if ((o as THREE.Mesh).isMesh) fine.push(o as THREE.Mesh) })
    for (const m of fine) detail(m, 0.01); land.add(b.root); undo.push(() => { back.add(b.root); for (const [o, v] of was) o.visible = v })
  }
  // the same train as it stands at the halt, and the player's own steps in the snow
  const parked = new THREE.Group(); parked.visible = false; parked.userData.parked = true; standing.add(parked)
  const treads = (() => { const m = sheet(), q = uv().sub(0.5).mul(2), sole = vec2(q.x.mul(1.25), q.y.sub(0.22).mul(1.35)).length().min(vec2(q.x.mul(1.6), q.y.add(0.6).mul(2.5)).length()); m.colorNode = vec3(0.075, 0.115, 0.175); m.opacityNode = smoothstep(0.98, 0.78, sole.add(mx_noise_float(vec3(uv().mul(7), 3)).mul(0.1))).mul(0.62); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.31).rotateX(-Math.PI / 2), m, 90); o.count = 0; o.frustumCulled = false; standing.add(o); return o })()
  const foot = new THREE.Vector3(1e6, 0, 0), M = new THREE.Matrix4(), spare = new THREE.Vector3(); let feet = 0, there = false, left = false
  const wall: [number, number, number, number] = [1.45, 7.05, 9, 9.4], planks = { bounds: [HALT.floor, HALT.step], solid: [[3.45, 5.9, 3.65, 6.1], [6.2, 5.9, 7.7, 6.0]] as [number, number, number, number][], height: (x: number) => (x < HALT.floor[0] ? 0.27 : HALT.top) }
  return {
    object,
    get riding() { return object.visible },
    add(b: Built) { if (b.id === 'hill') hill = b; if (b.id === 'stop' && b.train && !parked.children.length) { const t = b.train as THREE.Mesh, copy = new THREE.Mesh(t.geometry, t.material); copy.position.copy(t.position); copy.quaternion.copy(t.quaternion); copy.scale.copy(t.scale); const inner = cabin.clone(); inner.position.z = CENTRE; for (const l of inner.children) if (l.name === 'leaf') l.position.x = l.userData.side * 0.6; const body = new THREE.Group(); const boards = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.02, 1.9, 1, 4, 1).translate(0, 0.02, CENTRE), paint('#b8743c')); body.add(copy, inner, boards) /* no snow blows in on the floor */; body.position.z = -CENTRE; parked.add(body); parked.position.set(...HALT.train); parked.rotation.y = Math.PI } },
    /** The player is in this place from now on. */
    enter(b: Built, s?: State, walked = false) {
      if (!walked || b.id !== 'stop') this.stop(); place = b; if (b.id === 'hill') hill = b
      if (b.id === 'hill') { const g = b.ground, on = !!s?.shown.includes('halt'); g.solid = g.solid.filter((x) => x !== wall); if (on) { g.more = [...(g.more ?? []), planks]; if (!there) { left = !!s?.facts.yama; there = true; treads.count = feet = 0 } if (!left) g.solid.push(wall) } }
    },
    start() { if (place?.train && at < 0) at = 0 },
    stop() { at = up = -1; aboard = cleared = false; wheels.loud = 1; object.visible = land.visible = tunnel.visible = false; run.value = high.value = starry.value = white.value = 0; for (const o of others.splice(0)) o.visible = true; for (const u of undo.splice(0).reverse()) u() },
    update(dt: number, t: number, camera: THREE.Camera, still: boolean, many: number, s?: State) {
      const stands = !!s?.shown.includes('halt'); if (!stands && there) { there = left = false; treads.count = feet = 0 }
      parked.visible = stands && !left; if (parked.visible) carriage.value.set(...HALT.train).applyMatrix4(frames.hill.toStreet); else if (place?.id === 'stop' && place.train?.visible) carriage.value.set(place.train.position.x, 0, place.train.position.z + CENTRE).applyMatrix4(frames.stop.toStreet); else carriage.value.y = -99; buried.value = left ? 1 : 0
      if (stands && place?.id === 'hill') {
        const c = camera.position, dx = HALT.train[0] - c.x, dz = HALT.train[2] - c.z, far = Math.hypot(dx, dz); camera.getWorldDirection(spare)
        // it goes when nobody looks: everyone turns round once
        if (!left && far > 5.5 && (dx * spare.x + dz * spare.z) / far < 0.1) { left = true; const g = place.ground; g.solid = g.solid.filter((x) => x !== wall) }
        const planked = c.x > HALT.step[0] - 0.1 && c.x < HALT.floor[2] && c.z > HALT.floor[1] - 0.1 && c.z < HALT.floor[3] + 0.1, gone_ = Math.hypot(c.x - foot.x, c.z - foot.z)
        if (gone_ > 0.55) { const a = Math.atan2(c.x - foot.x, c.z - foot.z) + Math.PI, side = feet % 2 ? 0.1 : -0.1, onStone = Math.abs(c.x) < 1.1 && c.z < 0.4; foot.copy(c); if (gone_ < 2 && !planked && !onStone) { const x = c.x + Math.cos(a) * side, z = c.z - Math.sin(a) * side; M.makeRotationY(a).setPosition(x, Math.max(0, (4 - z) * 0.13) + 0.018, z); treads.setMatrixAt(feet % 90, M); feet++; treads.count = Math.min(90, feet); treads.instanceMatrix.needsUpdate = true } }
      }
      if (at < 0 || !place?.train) return
      const word = s?.facts.ride as string | undefined; if (!aboard) { board(camera, !!word); if (word === 'halt') up = 99; else if (word && word !== 'sea') up = 0 }
      at += dt; const train = place.train; warm.value.copy(place.lights.warm.value)
      // step in: to the door first, then through it
      const k = ease(at / 1.3), m = ease((at - 0.9) / 1.4), D = step_; D.x = berth.x * k; D.z = (start.z + 0.72) * k * (1 - m) + berth.z * m
      door = at < 60 ? 1 - clamp((at - 3.1) / 1.3) : door
      if (word && word !== 'sea' && word !== 'halt' && up < 0) up = 0; if (up >= 0) up += dt
      // how fast: away from the platform, over the sea, and slower and slower up to the halt
      const REACH = 24, T = 15, arrive = up - 17; if (at > 4.7 && up < 17) speed = Math.min(still ? 6 : 13, speed + dt * (gone < 24 ? 1.25 : 3)); if (up >= 17) speed = arrive < T ? (3 * REACH / T) * (1 - arrive / T) ** 2 : 0
      gone += speed * dt; run.value += speed * dt; const rock = still ? 0 : (Math.sin(t * 2.1) * 0.006 + Math.sin(t * 5.3) * 0.002) * Math.min(1, speed / 6), sealed = at > 2.4
      const S = place.root.position; if (gone < 60) { S.set(D.x - gone, 0, D.z); if (gone > 10.2 && !cleared) clear() } else { clear(); S.set(berth.x, 0, berth.z) }
      train.position.set(from.x + (sealed ? berth.x : D.x) - S.x, from.y + rock, from.z + (sealed ? berth.z : D.z) - S.z); cabin.position.set(sealed ? berth.x : D.x, from.y + rock, (sealed ? berth.z : D.z) + CENTRE)
      tunnel.visible = gone > 1 && gone < MOUTH + LONG + 20; tunnel.position.x = berth.x + MOUTH - gone; outside.visible = gone > 26
      // doors: shut on the way, open once it stands
      if (arrive > T + 0.8) door = Math.min(1, door + dt / 1.4); doors(door)
      const rise = up < 0 ? 0 : still ? 14 * ease(up / 9) : 26 * ease(up / 12), cloud = up < 0 ? 0 : ease((up - 3) / 5) * (1 - ease((arrive - 0.6) / 4.5)), hill_ = up > 12
      high.value = rise; white.value = up < 0 ? 0 : ease((up - 2) / 4); shown.value = cloud; under.value = 1 - ease(up / 5); wheels.loud = up < 0 ? 1 : up < 17 ? 1 - 0.92 * ease((up - 3) / 5) : arrive < T ? 0.08 + 0.7 * ease(arrive / 4) * (1 - ease((arrive - T + 4) / 4)) : 0.02
      if (hill_) { bring(); land.visible = true; approach(arrive < 0 ? REACH : REACH * (1 - Math.min(1, arrive / T)) ** 3); stop_.update?.(dt, t) }
      const lamp_ = word === 'lamp' ? 1 : 0, look = word === 'window' ? 1 : 0; starry.value = up < 0 ? 0 : ease(up / 2) * (1 - ease((up - 7) / 3)) * (word === 'eyes' ? 1 : 0.25); cases.position.y = lamp_ && up < 2.6 && !still ? 0.012 * Math.abs(Math.sin(up * 9)) * (1 - ease(up / 2.6)) : 0 // asked where it goes, the luggage shuffles
      for (const o of outside.children) {
        if (o.name === 'sea') { o.position.y = -0.44 - high.value; o.visible = up < 13 }
        else if (o.name === 'poles') { const gap = o.userData.gap as number; o.position.set(-(run.value % gap), -0.6 - high.value, 0); o.visible = high.value < 13 }
        else if (o.name === 'home') { o.position.set(look ? 6 - up * 1.6 : -46 - Math.min(30, asked * 0.5), -1.0 - high.value * (look ? 0.75 : 1), look ? -44 : -88); o.visible = gone > 60 && up < 11; o.lookAt(camera.position.x, camera.position.y - (up > 0 ? 6 : 0), camera.position.z) }
        else if (o.name === 'clouds') { (o as THREE.InstancedMesh).count = Math.ceil(46 * many); o.visible = up < 13 }
        else if (o.name === 'sparks') { (o as THREE.InstancedMesh).count = Math.ceil(170 * many); o.visible = starry.value > 0 }
        else if (o.name === 'flakes') { (o as THREE.InstancedMesh).count = Math.ceil(260 * many); o.visible = white.value > 0 }
        else if (o.name === 'mist') o.visible = cloud > 0.01
      }
      asked += up < 0 ? dt : 0; const sea_ = gone - (MOUTH + LONG)
      for (const n of near) { const span = 190, x = ((n.x - sea_ + 60) % span + span) % span - 60; n.o.position.set(x, -0.44 - high.value + (n.o.name === 'buoy' && !still ? 0.05 * Math.sin(t * 1.7) : 0), n.z); if (n.o.name === 'buoy' && !still) n.o.rotation.z = 0.09 * Math.sin(t * 1.3); n.o.visible = high.value < 13 && (sea_ > -40) }
      function clear() { if (cleared) return; cleared = true; const walk = (o: THREE.Object3D) => { for (const c of o.children) { if (c === train) continue; let holds = false; train.traverseAncestors((a) => { if (a === c) holds = true }); if (holds) walk(c); else hide(c) } }; walk(place!.root) }
    },
  }
}
