// Night 7. The festival in the street: a lit stall with a crooked sign, lanterns strung over the road, and a queue in masks (festival.ts).
import * as THREE from 'three/webgpu'
import { attribute, float, mix, mx_fractal_noise_float, mx_noise_float, positionGeometry, positionLocal, smoothstep, texture, time, uv, vec2, vec3, vertexColor } from 'three/tsl'
import { cameraPlace, positionPlace } from '../../engine/frame'
import { steam } from '../../fx/steam'
import { hasProp, prop, propSize, servedProp } from '../props'
import { morning, power } from '../places'
import { festivalQueue } from './festival'
import { box, down, drawn, glow, join, lampLight, lampMaterial, line, mesh, noise, paint, round, tube, turned, type Piece, type V3 } from './kit'

const X = -1.55, Z = 4.62 // the middle of the counter
const night = float(1).sub(morning.mul(0.75)).mul(power), always = night

/** Lanterns on ropes between these points, sagging by the last number. */
const ropes: [V3, V3, number, number][] = [
  [[-3.95, 3.7, 0.62], [-6.75, 4.3, 9.7], 0.75, 9], [[3.95, 3.7, 0.62], [6.95, 4.4, 8.9], 0.75, 8],
  [[-6.75, 4.3, 9.7], [6.95, 4.4, 8.9], 1.05, 15], [[-6.75, 4.3, 9.7], [3.95, 3.7, 0.62], 0.42, 13], [[6.95, 4.4, 8.9], [-3.95, 3.7, 0.62], 1.15, 13],
]
const along = ([a, b, sag]: [V3, V3, number, number], u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]

/** `night`: how much they are lit. */
export function lanterns(spots: [V3, number, number][], night: any = always, /** Seen close by before it is lit: turned with its letter to the front, its paper in the dusk. */ close = false) {
  const g = new THREE.Group(), n = spots.length, data = new Float32Array(n * 4), look = new Float32Array(n * 2)
  spots.forEach(([p, size, red], i) => { data.set([...p, size], i * 4); look.set([red, noise(i + 3)], i * 2) })
  const make = (base: THREE.BufferGeometry, m: THREE.Material, order: number) => { const b = new THREE.InstancedBufferGeometry(); b.setIndex(base.index); for (const [k, v] of Object.entries(base.attributes)) b.setAttribute(k, v); b.setAttribute('spot', new THREE.InstancedBufferAttribute(data, 4)); b.setAttribute('kind', new THREE.InstancedBufferAttribute(look, 2)); b.instanceCount = n; const o = new THREE.Mesh(b, m); o.frustumCulled = false; o.renderOrder = order; g.add(o) }
  const spot = attribute<'vec4'>('spot', 'vec4'), kind = attribute<'vec2'>('kind', 'vec2'), phase = kind.y.mul(40)
  const a = time.mul(1.25).add(phase).sin().mul(0.085).add(time.mul(2.1).add(phase.mul(2)).sin().mul(0.03)), p = positionGeometry
  const hang = (q: any) => spot.xyz.add(vec3(q.x.mul(a.cos()).sub(q.y.mul(a.sin())), q.x.mul(a.sin()).add(q.y.mul(a.cos())), q.z.add(q.y.mul(a).mul(0.6))).mul(spot.w))
  // the barrel: paper over hoops, dark rims, a brush letter on two sides
  const profile = [[0, -1.02], [0.34, -1.02], [0.36, -0.9], [0.5, -0.82], [0.74, -0.62], [0.88, -0.32], [0.92, 0], [0.88, 0.32], [0.74, 0.62], [0.5, 0.82], [0.36, 0.9], [0.34, 1.04], [0, 1.04]].map(([r, y]) => new THREE.Vector2(r!, y! * 0.98 - 1.25))
  const body = new THREE.LatheGeometry(profile, close ? 32 : 16), sign = drawn(256, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; x.font = '400 84px Brush'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('祭', 64, 66); x.fillText('祭', 192, 66) }, true)
  const m = new THREE.MeshBasicNodeMaterial(), y = p.y.add(1.25), rib = y.mul(26).sin().mul(0.5).add(0.5), flick = mx_noise_float(vec3(time.mul(1.7), phase, 0)).mul(0.12).add(1), up = smoothstep(-1.15, 0.5, y).mul(-0.35).add(1.15)
  const red = mix(vec3(0.62, 0.07, 0.03), vec3(1.75, 0.42, 0.13), smoothstep(1.05, 0.1, y.abs()).mul(up)), cream = mix(vec3(0.85, 0.36, 0.1), vec3(1.42, 0.88, 0.38), smoothstep(1.05, 0.1, y.abs()).mul(up)), ink = texture(sign, vec2(close ? uv().x.mul(2).fract().sub(0.5).mul(1.6).clamp(-0.5, 0.5).add(0.5).mul(0.5) : uv().x, y.mul(0.62).add(0.5))).r.mul(smoothstep(0.62, 0.55, y.abs()))
  const glowing = mix(mix(cream, vec3(0.5, 0.05, 0.03), ink.mul(0.9)), mix(red, vec3(1.9, 1.25, 0.6), ink.mul(0.85)), kind.x).mul(rib.mul(0.16).add(0.9)).mul(flick), paper = mix(vec3(0.62, 0.5, 0.36), vec3(0.42, 0.1, 0.08), kind.x), unlit = close ? mix(paper.mul(0.42), vec3(0.42, 0.36, 0.28), ink.mul(0.8)).mul(rib.mul(0.45).add(0.6)).mul(p.x.mul(0.3).add(0.8)).mul(smoothstep(-1.2, 0.9, y).mul(0.6).add(0.55)) : paper
  if (close) body.rotateY(Math.PI / 2)
  m.colorNode = mix(mix(unlit, glowing, night), vec3(0.035, 0.022, 0.035), smoothstep(0.86, 0.88, y.abs())); m.positionNode = hang(p); make(body, m, 0)
  // and the air it lights
  const halo = glow(mix(vec3(1, 0.56, 0.2), vec3(1, 0.24, 0.08), kind.x).mul(round().pow(2.4)).mul(flick).mul(night).mul(0.34)), c = spot.xyz.add(vec3(0, spot.w.mul(-1.25), 0)), to = cameraPlace.sub(c).normalize(), right = vec3(to.z, 0, to.x.negate()).normalize(), top = to.cross(right)
  halo.positionNode = c.add(right.mul(p.x).add(top.mul(p.y)).mul(spot.w.mul(9))).add(to.mul(0.12)); make(new THREE.PlaneGeometry(1, 1), halo, 5)
  return g
}

const SIGNS: Record<string, [string, string, string]> = { oden: ['おでん', '世界一', 'おでん'], dango: ['だんご', '焼きたて', 'だんご'], odd: ['なんでも', '他にない', '珍品屋'] }
/** A sawn piece that remembers how its grain runs: x along the wood, y across the face, z which board it is; `rim` = how near an edge, in metres. */
export function timber(c: string, size: V3, at: V3, turn?: V3) {
  const g = new THREE.BoxGeometry(...size), p = g.attributes.position!, n = g.attributes.normal!, L = size.indexOf(Math.max(...size)), grain = new Float32Array(p.count * 3), rim = new Float32Array(p.count * 4), id = noise(at[0] * 3 + at[1] * 5 + at[2] * 7) * 40
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], N = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), out = N.indexOf(Math.max(...N)), [a, b] = [0, 1, 2].filter((k) => k !== out).sort((k, l) => (k === L ? -1 : l === L ? 1 : 0)) as [number, number]
    grain.set([v[a]!, v[b]!, id + out * 3], i * 3); rim.set([v[a]!, v[b]!, size[a]! / 2, size[b]! / 2], i * 4)
  }
  g.setAttribute('grain', new THREE.BufferAttribute(grain, 3)); g.setAttribute('rim', new THREE.BufferAttribute(rim, 4))
  return paint(new THREE.BufferGeometry().copy(g).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(turn ?? [0, 0, 0] as V3))), new THREE.Vector3(1, 1, 1))), c, 0)
}
/** Brushed wood: long uneven strokes, dark seams of grain, a paler worn edge. */
export function woodPaint(light: any) {
  const g = attribute<'vec3'>('grain', 'vec3') as any, e = attribute<'vec4'>('rim', 'vec4') as any
  const wide = mx_noise_float(vec3(g.x.mul(2.2), g.y.mul(26), g.z)), fine = mx_noise_float(vec3(g.x.mul(5), g.y.mul(110), g.z.add(9))), blot = mx_noise_float(vec3(g.x.mul(5), g.y.mul(6), g.z.add(4)))
  const seam = smoothstep(0.1, 0, wide.add(fine.mul(0.25)).abs()).mul(0.3), near = e.z.sub(e.x.abs()).min(e.w.sub(e.y.abs())), worn = smoothstep(0.009, 0.002, near.add(blot.mul(0.006)))
  const tone = float(1).add(wide.mul(0.3)).add(fine.mul(0.2)).add(blot.mul(0.18)).sub(seam)
  return lampMaterial(light, mix(vertexColor().rgb.mul(tone), vec3(0.62, 0.36, 0.19), worn.mul(0.5)))
}

export function stall(kind: string): Piece {
  const object = new THREE.Group(), [big, small, cloth] = SIGNS[kind] ?? SIGNS.oden!
  const lamps = [{ at: new THREE.Vector3(X - 0.55, 1.86, Z + 0.1), colour: [2.0, 1.12, 0.46] as [number, number, number], reach: 1.05, level: night }, { at: new THREE.Vector3(X + 0.6, 1.86, Z + 0.1), colour: [2.0, 1.12, 0.46] as [number, number, number], reach: 1.05, level: night }]
  const light = lampLight(lamps, mix(vec3(0.13, 0.19, 0.34), vec3(0.62, 0.55, 0.56), morning)), painted = lampMaterial(light)
  // ---- wood, roof and counter
  const parts: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [], W = '#9a6440', D = '#6e4430'
  for (const x of [-1.16, 1.16]) { wood.push(timber(W, [0.075, 2.3, 0.075], [X + x, 1.15, Z + 0.42]), timber(W, [0.075, 2.62, 0.075], [X + x, 1.31, Z - 0.72]), timber(D, [0.05, 0.05, 1.2], [X + x, 1.98, Z - 0.15]), timber(D, [0.045, 0.045, 1.14], [X + x, 0.42, Z - 0.15])) }
  for (const [y, z] of [[2.24, 0.42], [2.52, -0.72], [1.98, 0.42]] as const) wood.push(timber(D, [2.5, 0.055, 0.055], [X, y, Z + z]))
  for (let i = 0; i < 4; i++) wood.push(timber(i % 2 ? '#a06a42' : '#8d5b39', [2.36, 0.045, 0.148], [X, 0.836, Z - 0.21 + i * 0.152])); wood.push(timber(W, [2.4, 0.07, 0.035], [X, 0.81, Z + 0.33]))
  wood.push(timber(D, [2.3, 0.04, 0.5], [X, 1.52, Z - 0.6]), timber(D, [2.24, 0.62, 0.03], [X, 0.42, Z - 0.68]))
  // back shelf: jars and folded paper bags
  for (let i = 0; i < 9; i++) {
    const c = ['#c8372f', '#f0d9a6', '#3f8f94', '#d99a3f'][i % 4]!, x = X - 0.98 + i * 0.245, z = Z - 0.6
    if (i % 3 !== 2) { parts.push(turned(c, [[0, 0], [0.06, 0], [0.075, 0.05], [0.07, 0.13], [0.045, 0.16], [0.05, 0.18], [0, 0.19]], [x, 1.54, z], undefined, 12)); continue }
    // a filled paper bag: narrower at the fold, the top turned over and clipped, a label on either side
    const at: V3 = [x, 1.615, z], turn: V3 = [0, 0.2, 0], on = (dx: number, dy: number, dz: number): V3 => [x + dx * Math.cos(0.2) + dz * Math.sin(0.2), 1.615 + dy, z - dx * Math.sin(0.2) + dz * Math.cos(0.2)]
    const bag = new THREE.BoxGeometry(0.15, 0.15, 0.1, 6, 6, 4), p = bag.attributes.position!; for (let k = 0; k < p.count; k++) { const up = p.getY(k) / 0.15 + 0.5, soft = 1 - 0.05 * Math.sin(p.getX(k) * 60 + up * 9 + i); p.setX(k, p.getX(k) * (1 - 0.08 * up)); p.setZ(k, p.getZ(k) * (1.12 - 0.72 * up * up) * soft) }
    bag.computeVertexNormals(); const base = new THREE.Color(c), m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1))
    parts.push(paint(bag.applyMatrix4(m), (px, py, pz) => base.clone().multiplyScalar(0.92 + 0.16 * noise(Math.round(px * 90) + Math.round(py * 70) * 3 + Math.round(pz * 90) * 7))))
    parts.push(box('#e9d3a4', [0.142, 0.028, 0.05], on(0, 0.082, 0), turn), tube('#5a3324', 0.006, 0.062, on(0, 0.082, 0), [Math.PI / 2, 0, 0]))
    for (const s of [-1, 1]) parts.push(box('#f3e6c6', [0.07, 0.06, 0.004], on(0, -0.022, s * 0.056), turn), box('#a8322a', [0.03, 0.03, 0.005], on(0, -0.022, s * 0.0572), [0, 0.2, Math.PI / 4]))
  }
  // the pot at the end of the counter
  // a glazed clay pot: bare foot, brown glaze, a pale band under the rim, two ears
  const potAt: V3 = [X + 0.96, 0.86, Z - 0.17]
  parts.push(turned('#8a5236', [[0, 0], [0.15, 0], [0.19, 0.03]], potAt, undefined, 28), turned('#6b3a2a', [[0.19, 0.03], [0.228, 0.07], [0.241, 0.12]], potAt, undefined, 28), turned('#e2c792', [[0.241, 0.12], [0.244, 0.15], [0.241, 0.175]], potAt, undefined, 28), turned('#5a2f24', [[0.241, 0.175], [0.25, 0.19], [0.257, 0.21], [0.25, 0.226], [0.232, 0.224], [0.224, 0.2], [0.218, 0.12]], potAt, undefined, 28))
  for (const s of [-1, 1]) parts.push(line('#5a2f24', [[potAt[0] + s * 0.235, 1.0, potAt[2] - 0.05], [potAt[0] + s * 0.285, 1.015, potAt[2] - 0.03], [potAt[0] + s * 0.285, 1.015, potAt[2] + 0.03], [potAt[0] + s * 0.235, 1.0, potAt[2] + 0.05]], 0.014, 10))
  const bob = (g: THREE.BufferGeometry, c: string, x: number, z: number, y = 1.04, turn: V3 = [0, 0, 0]) => { g.rotateX(turn[0]).rotateY(turn[1]).translate(potAt[0] + x, y, potAt[2] + z); return paint(g, c, 0.03) }
  parts.push(bob(new THREE.SphereGeometry(0.042, 18, 12).scale(1, 0.85, 1.25), '#f3dcb0', -0.1, 0.07, 1.045, [0, 0.6, 0]), bob(new THREE.SphereGeometry(0.04, 18, 12).scale(1, 0.85, 1.25), '#eccf9d', 0.02, 0.12, 1.043, [0, -0.5, 0]), bob(new THREE.CylinderGeometry(0.056, 0.053, 0.05, 20), '#f0dcae', 0.09, 0.03, 1.035, [0.12, 0, 0]), bob(new THREE.CylinderGeometry(0.052, 0.05, 0.05, 20), '#e6cb93', -0.03, -0.02, 1.03, [-0.1, 0, 0]),
    bob(new THREE.CylinderGeometry(0.027, 0.027, 0.15, 14).rotateZ(Math.PI / 2), '#c98a4c', -0.1, -0.09, 1.045, [0, 0.5, 0]), bob(new THREE.TorusKnotGeometry(0.022, 0.011, 40, 6), '#2f5138', 0.1, -0.09, 1.045, [1.2, 0, 0]), line('#4a2c24', [[X + 0.98, 1.02, Z - 0.23], [X + 1.05, 1.2, Z - 0.2], [X + 1.08, 1.34, Z - 0.23]], 0.011, 8))
  { const m = new THREE.MeshBasicNodeMaterial(), q = positionPlace.sub(vec3(...potAt)), r = q.xz.length(), fat = mx_noise_float(vec3(q.xz.mul(26), time.mul(0.12))), ring = smoothstep(0.16, 0.225, r)
    // clear broth: deep amber in the middle, thin and golden at the wall, drops of oil and the lamp in it
    const drops = smoothstep(0.34, 0.42, mx_noise_float(vec3(q.xz.mul(48).add(3), time.mul(0.05)))), shine = smoothstep(0.03, 0.012, q.xz.sub(vec2(0.045, -0.035)).add(fat.mul(0.008)).mul(vec2(0.45, 1.3)).length())
    m.colorNode = mix(vec3(0.2, 0.065, 0.014), vec3(0.62, 0.28, 0.07), ring.max(smoothstep(0, 0.5, fat).mul(0.3))).add(vec3(0.42, 0.24, 0.08).mul(drops)).add(vec3(1.1, 0.8, 0.42).mul(shine)).mul(night.mul(0.75).add(0.35))
    object.add(new THREE.Mesh(new THREE.CircleGeometry(0.224, 32).rotateX(-Math.PI / 2).translate(potAt[0], 1.042, potAt[2]), m)) }
  // awning: red and cream, scalloped at the front
  const N = 14, roof: THREE.BufferGeometry[] = []
  for (let i = 0; i < N; i++) {
    const w = 2.72 / N, x = X - 1.36 + (i + 0.5) * w, c = i % 2 ? '#f0dfba' : '#c2342a', g = new THREE.PlaneGeometry(w, 1.62, 1, 8).rotateX(-Math.PI / 2 + 0.235).translate(x, 2.44, Z - 0.1), p = g.attributes.position!
    for (let k = 0; k < p.count; k++) p.setY(k, p.getY(k) - 0.05 * Math.sin(((p.getZ(k) - Z + 0.9) / 1.6) * Math.PI)); g.computeVertexNormals(); roof.push(paint(g, c, 0.04))
    const flap = new THREE.CircleGeometry(w / 2, 10, Math.PI, Math.PI).scale(1, 1.15, 1).translate(x, 2.16, Z + 0.69), strip = new THREE.PlaneGeometry(w, 0.13).translate(x, 2.2, Z + 0.69); roof.push(paint(flap, c, 0.04), paint(strip, c, 0.04))
  }
  // two poles for the ropes, bamboo with leaves and paper wishes
  for (const [x, z, s] of [[-6.75, 9.7, 1], [6.95, 8.9, 2]] as const) {
    parts.push(tube('#6f8a4a', 0.05, 4.9, [x, 2.45, z], [0, 0, 0.012], 0.032, 9)); for (let i = 1; i < 11; i++) parts.push(tube('#4c6636', 0.056, 0.02, [x - i * 0.005, i * 0.45, z], undefined, 0.056, 9))
    for (let i = 0; i < 46; i++) { const a = noise(i * s + 2) * 6.28, y = 2.9 + noise(i + s * 30) * 2.1, r = 0.12 + noise(i + 7) * 0.62, leaf = new THREE.PlaneGeometry(0.05, 0.34, 1, 1).translate(0, -0.17, 0).rotateZ((noise(i + 9) - 0.5) * 1.8).rotateY(a).translate(x + Math.cos(a) * r, y - r * 0.4, z + Math.sin(a) * r); parts.push(paint(leaf, i % 7 === 0 ? ['#d2452f', '#f2c14e', '#e8d9f0'][i % 3]! : i % 2 ? '#5d8a4a' : '#3d6b3c')) }
  }
  for (const r of ropes) parts.push(line('#2a1f28', Array.from({ length: 11 }, (_, i) => along(r, i / 10)), 0.011, 30))
  painted.side = THREE.DoubleSide; object.add(mesh(join(parts), painted), mesh(join(wood), woodPaint(light), 0.004))
  const lit = positionPlace.sub(vec3(X, 2.1, Z + 0.1)).length(), clothM = lampMaterial(mix(vec3(0.16, 0.2, 0.33), vec3(0.7, 0.62, 0.6), morning).add(vec3(1.25, 0.72, 0.34).mul(smoothstep(1.9, 0.2, lit).mul(0.75).add(0.12)).mul(night)).mul(mx_fractal_noise_float(positionPlace.mul(vec3(5, 5, 14)), 2).mul(0.16).add(1))); clothM.side = THREE.DoubleSide; object.add(mesh(join(roof), clothM))

  // ---- lettering: the sign (meant to be crooked), the cloth in front, a small board
  const board = drawn(1024, 320, (x) => { x.fillStyle = '#f3dba2'; x.fillRect(0, 0, 1024, 320); for (let i = 0; i < 40; i++) { x.fillStyle = '#8a4a1c14'; x.fillRect(0, noise(i) * 320, 1024, 2 + 6 * noise(i + 4)) } x.strokeStyle = '#a02a1e'; x.lineWidth = 20; x.strokeRect(18, 18, 988, 284); x.fillStyle = '#b3261c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(560, 168); x.rotate(-0.03); x.font = `400 ${big.length > 3 ? 190 : 230}px Brush`; x.fillText(big, 0, 0); x.restore(); x.fillStyle = '#24304e'; x.font = '400 62px Sign'; down(x, small, 104, 166 - (small.length - 1) * 31, 62) })
  const bm = new THREE.MeshBasicNodeMaterial(), bu = uv(); bm.colorNode = texture(board).rgb.mul(mix(vec3(0.55, 0.47, 0.5), mix(vec3(1.5, 1.12, 0.72), vec3(0.95, 0.52, 0.3), smoothstep(0.1, 0.75, bu.sub(vec2(0.5, 0.35)).length())), night))
  const sign = new THREE.Group(); sign.position.set(X - 0.05, 2.86, Z + 0.28); sign.rotation.z = -0.075
  sign.add(mesh(join([box('#5a3324', [1.98, 0.66, 0.05], [0, 0, 0]), box('#3a2020', [2.06, 0.05, 0.09], [0, 0.34, 0])]), painted, 0.004), new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.594).translate(0, 0, 0.028), bm)); for (const x of [-0.8, 0.8]) sign.add(mesh(box('#3a2020', [0.04, 0.5, 0.04], [x, -0.42, -0.04]), painted)); object.add(sign)
  const front = drawn(1024, 300, (x) => { x.fillStyle = '#26406e'; x.fillRect(0, 0, 1024, 300); x.strokeStyle = '#e9dcc0'; x.lineWidth = 5; x.globalAlpha = 0.55; for (let r = 0; r < 3; r++) for (let i = -1; i < 18; i++) for (const k of [40, 27, 14]) { x.beginPath(); x.arc(i * 64 + (r % 2) * 32, 330 - r * 34, k, Math.PI, 0); x.stroke() } x.globalAlpha = 1; x.fillStyle = '#f6e9cc'; x.font = '400 150px Brush'; x.textAlign = 'center'; x.textBaseline = 'middle'; const s = [...cloth]; s.forEach((ch, i) => x.fillText(ch, 512 + (i - (s.length - 1) / 2) * 250, 112)) })
  const fm = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }), fp = positionLocal, wave = fp.x.mul(9).add(time.mul(1.4)).sin().mul(0.018).mul(smoothstep(0.78, 0.2, fp.y)); fm.colorNode = texture(front).rgb.mul(light.mul(0.75).add(vec3(0.24, 0.17, 0.12).mul(night))); fm.positionNode = fp.add(vec3(0, 0, wave))
  object.add(new THREE.Mesh(new THREE.PlaneGeometry(2.34, 0.68, 40, 4).translate(X, 0.46, Z + 0.37), fm))

  // ---- what is for sale stands where the hand reaches: x -2.4 and on, by 0.34
  for (const [i, n] of ['oden_egg', 'dango', 'nikuman', 'mask_paper', 'tea_cup', 'candle'].entries()) if (hasProp(n)) { const oden = n === 'oden_egg', g = oden ? servedProp(n) : prop(n), h = propSize(oden && hasProp('bowl_broth') ? 'bowl_broth' : n); g.position.set(-2.4 + i * 0.34, 0.87, 4.7); g.scale.setScalar(Math.min(1.5, 0.2 / Math.max(h.x, h.y, h.z))); object.add(g) }
  const heat = steam({ width: 0.4, height: 0.8, density: 0.7, color: '#ffd9a0', light: night.mul(0.55).add(0.4) }); heat.object.position.set(X + 0.96, 1.05, Z - 0.17); object.add(heat.object)

  // ---- light: strings, a row under the awning, bare bulbs, the pool on the road
  const spots: [V3, number, number][] = []; ropes.forEach((r, k) => { for (let i = 0; i < r[3]; i++) spots.push([along(r, (i + 0.7) / (r[3] + 0.4)), 0.155, (i + k) % 3 === 0 ? 1 : 0]) }); for (let i = 0; i < 6; i++) spots.push([[X - 1.12 + i * 0.448, 2.14, Z + 0.6], 0.1, i % 2]); object.add(lanterns(spots))
  const bulb = new THREE.MeshBasicNodeMaterial(); bulb.colorNode = mix(vec3(0.5, 0.45, 0.4), vec3(2.2, 1.7, 1.0), night); const bulbs = lamps.map((l) => new THREE.SphereGeometry(0.045, 10, 8).translate(l.at.x, l.at.y, l.at.z)); object.add(new THREE.Mesh(join(bulbs), bulb))
  const g = positionPlace, d = vec2(g.x.sub(X).mul(0.72), g.z.sub(Z + 0.9)).length(), dab = mx_fractal_noise_float(vec3(g.x.mul(1.4), g.z.mul(2.6), 3), 3).mul(0.4).add(0.9)
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2).translate(X, 0.045, Z + 1.5), glow(vec3(1, 0.5, 0.17).mul(smoothstep(3.4, 0.2, d).pow(1.7)).mul(dab).mul(night).mul(0.42))); pool.renderOrder = 2; object.add(pool)
  const guests = festivalQueue(night); object.add(guests.object)
  return { object, look: [X, 1.7, Z], update(dt, t) { heat.update(dt, t); guests.update(dt, t); sign.rotation.z = -0.075 + 0.006 * Math.sin(t * 0.8) } }
}
