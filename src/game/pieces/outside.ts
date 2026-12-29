import * as THREE from 'three/webgpu'
import { atan, attribute, float, mix, texture, mx_fractal_noise_float, mx_noise_float, positionLocal, smoothstep, step, uniform, uv, vec2, vec3, vec4, vertexColor } from 'three/tsl'
import { eyeIn, normalPlace, positionPlace } from '../../engine/frame'
import { steam } from '../../fx/steam'
import { propTint } from '../props'
import type { State } from '../story/engine'
import { box, drawn, glow, join, lampLight, lampMaterial, mesh, paint, paper, picture, turned, type Piece } from './kit'

/** A house door without a house: old cedar, paper with the light of a room behind it, one pane mended with a paper blossom, a sill worn by feet. */
export function fogDoor(): Piece {
  const object = new THREE.Group()
  object.position.set(1.75, 0, 9.55)
  object.rotation.y = 0.27
  const wood = '#7a4530', frame = '#54362c', upright: THREE.BufferGeometry[] = [], level: THREE.BufferGeometry[] = []
  for (const [i, c] of ['#74412d', '#824b33', '#6c3b2a', '#7d4730'].entries()) upright.push(box(c, [0.243, 0.86, 0.045], [-0.375 + i * 0.25, 0.55, 0]))
  upright.push(box('#3a2019', [0.98, 0.86, 0.03], [0, 0.55, 0]))
  for (const side of [-1, 1]) {
    upright.push(box(frame, [0.09, 2.08, 0.16], [side * 0.54, 1.06, 0]), box(wood, [0.055, 1.98, 0.075], [side * 0.468, 1.07, 0]))
    level.push(turned('#c99a4e', [[0, 0], [0.034, 0], [0.036, 0.008], [0.016, 0.014], [0.014, 0.034], [0.03, 0.045], [0.037, 0.06], [0.031, 0.075], [0.014, 0.083], [0, 0.084]], [0.4, 0.93, side * 0.036], [side * Math.PI / 2, 0, 0], 20))
  }
  for (let i = -2; i <= 2; i++) upright.push(box(wood, [0.021, 1.0, 0.062], [i / 6 + 0.0025 * Math.sin(i * 7), 1.56, 0], [0, 0, 0.004 * Math.sin(i * 5)]))
  for (let i = 1; i < 4; i++) level.push(box(wood, [0.9, 0.024, 0.07], [0, 1.04 + i * 0.26, 0], [0, 0, 0.004 * Math.sin(i * 9)]))
  level.push(box(frame, [1.3, 0.11, 0.2], [0, 2.135, 0], [0, 0, 0.006]), box(frame, [1.42, 0.035, 0.27], [0, 2.205, 0], [0, 0, 0.006]), box(wood, [0.9, 0.09, 0.078], [0, 1.0, 0]), box(wood, [0.9, 0.12, 0.078], [0, 0.13, 0]), box(wood, [0.9, 0.05, 0.078], [0, 2.055, 0]))
  // the sill: dark at the ends, pale and a little hollow where everybody stepped
  const pale = new THREE.Color('#c79a68'), dark = new THREE.Color('#4e3127'), sill = new THREE.BoxGeometry(1.24, 0.07, 0.34, 24, 1, 6), sp = sill.attributes.position!
  const worn = (x: number, z: number) => Math.exp(-((x + 0.08) ** 2) / 0.09) * (0.65 + 0.35 * Math.cos(z * 7))
  for (let i = 0; i < sp.count; i++) if (sp.getY(i) > 0) sp.setY(i, sp.getY(i) - 0.017 * worn(sp.getX(i), sp.getZ(i)))
  sill.computeVertexNormals(); level.push(paint(sill.translate(0, 0.036, 0), (x, y, z) => dark.clone().lerp(pale, y > 0.045 ? 0.95 * worn(x, z) : 0.1)))
  const lamp = { at: new THREE.Vector3(1.75, 1.48, 9.55), colour: [1.6, 0.83, 0.4] as [number, number, number], reach: 0.66 }, light = lampLight([lamp]), p = positionLocal
  // grain along the length of each board, with darker heart lines and the odd knot
  const grain = (along: any, a: any, b: any) => { const warp = mx_noise_float(vec3(along.mul(1.7), a.mul(5), b.mul(5))).mul(0.8), rings = a.add(b.mul(0.6)).mul(120).add(warp.mul(9)).sin().mul(0.5).add(0.5); return mix(float(0.7), float(1.16), rings.mul(0.55).add(mx_noise_float(vec3(along.mul(3), a.mul(95), b.mul(95))).mul(0.35)).add(0.28)).mul(mx_noise_float(vec3(along.mul(2.1), a.mul(3), 4)).mul(0.22).add(1)) }
  const kicked = smoothstep(0.42, 0.1, p.y.add(mx_noise_float(p.mul(11)).mul(0.12))).mul(0.32).oneMinus() // damp and shoes at the foot
  object.add(mesh(join(upright), lampMaterial(light, vertexColor().rgb.mul(grain(p.y, p.x, p.z)).mul(kicked)), 0.004), mesh(join(level), lampMaterial(light, vertexColor().rgb.mul(grain(p.x, p.y, p.z))), 0.004))
  // the paper
  const paperM = new THREE.MeshBasicNodeMaterial(), cell = vec2(p.x.mul(6).add(3), p.y.sub(1.04).div(0.26)), id = cell.floor(), f = cell.fract().sub(0.5), own = mx_noise_float(vec3(id.mul(3.7), 1.3)).mul(0.5)
  const near = vec2(p.x.add(0.1).mul(1.25), p.y.sub(1.42)).length(), cloud = mx_fractal_noise_float(vec3(p.x.mul(5), p.y.mul(4), 3), 3), glowing = smoothstep(0.82, 0.02, near.add(cloud.mul(0.13)))
  const fibre = smoothstep(0.32, 0.5, mx_noise_float(vec3(p.x.mul(26).add(p.y.mul(17)), p.y.mul(70).sub(p.x.mul(24)), 2))).mul(0.12), glued = smoothstep(0.3, 0.5, f.x.abs()).max(smoothstep(0.38, 0.5, f.y.abs())).mul(0.3).oneMinus()
  const sheet = mix(vec3(0.4, 0.18, 0.075), vec3(1.4, 0.92, 0.44), glowing).mul(own.mul(0.3).add(1)).mul(fibre.oneMinus()).mul(glued)
  // a blossom cut from newer paper covers the hole in one pane
  const c = p.xy.sub(vec2(0.085, 1.425)), ang = atan(c.y, c.x), petals = c.length().sub(ang.mul(2.5).add(0.6).sin().abs().mul(0.022).add(0.034)), here = smoothstep(0.003, -0.002, petals), under = smoothstep(0.012, 0.0, petals)
  paperM.colorNode = mix(sheet.mul(mix(float(1), float(0.5), under)), vec3(1.7, 1.42, 1.0).mul(smoothstep(0.012, 0.006, c.length()).mul(-0.35).add(1)), here)
  object.add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.02, 0.02).translate(0, 1.55, 0), paperM))
  // what falls through it on the wet road, with the bars in it
  const spread = uv().x.sub(0.5).mul(2), deep = uv().y.oneMinus(), wet = mx_fractal_noise_float(vec3(uv().mul(vec2(4, 9)), 1), 2)
  const fall = smoothstep(deep.mul(0.35).add(0.62), deep.mul(-0.2).add(0.3), spread.abs().add(wet.mul(0.12))).mul(smoothstep(1, 0.05, deep.add(wet.mul(0.15)))), bars = smoothstep(0.1, 0.22, spread.div(deep.mul(0.35).add(0.62)).mul(3).fract().sub(0.5).abs().sub(0.5).abs()).mul(0.4).add(0.6)
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.35).rotateX(-Math.PI / 2).translate(0, 0.012, 0.8), glow(vec3(1, 0.6, 0.27).mul(fall).mul(bars).mul(0.55))); pool.renderOrder = 2; object.add(pool)
  return { object, look: [0, 1.17, 0] }
}

/** The curtain over the shop door seen from inside: dyed cotton with the street lamps behind it, darker in its folds and hem, and the two brushed letters of the front
 *  coming through, mirrored and faint. q = street coordinates; the four cloths hang at x 0.35 + (-0.66, -0.22, 0.22, 0.66), y 1.93 to 2.35. */
export function curtainBack(q: any, warm: any, power: any, morning: any): any {
  const sheet = drawn(512, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 98px Brush'; x.fillText('夜', 128, 66); x.fillText('中', 384, 66) })
  const x = q.x.sub(0.35), u = vec2(x.div(1.76).add(0.5), q.y.sub(1.925).div(0.44)), ink = smoothstep(0.15, 0.75, texture(sheet, u).r) // 夜 at x -0.44, 中 at 0.44, as on the front
  const weave = mx_noise_float(vec3(q.x.mul(210), q.y.mul(24), 1)).mul(0.1).add(mx_noise_float(vec3(q.x.mul(22), q.y.mul(190), 2)).mul(0.1)).add(1)
  const cell = x.div(0.44).add(2).fract().sub(0.5), fold = x.mul(43).add(mx_noise_float(vec3(q.x.mul(3), q.y.mul(2.2), 5)).mul(2.6)).sin().mul(0.13).add(1), sewn = smoothstep(0.39, 0.45, cell.abs()).max(smoothstep(1.975, 1.955, q.y)).mul(0.42).oneMinus(), rod = smoothstep(2.24, 2.33, q.y).mul(0.45).oneMinus()
  const through = smoothstep(2.34, 1.96, q.y).mul(0.65).add(0.35).mul(mx_fractal_noise_float(vec3(q.x.mul(2.6), q.y.mul(2.4), 8), 2).mul(0.5).add(1)) // most light low down, from the lamps across the road
  const lamp = vec3(0.052, 0.062, 0.115).mul(through).add(vec3(0.02, 0.026, 0.07).mul(warm)), cloth = lamp.mul(power.mul(0.6).add(0.4)).add(vec3(0.13, 0.15, 0.25).mul(through).mul(morning))
  return mix(cloth, cloth.mul(1.9).add(vec3(0.045, 0.035, 0.018).mul(power)), ink.mul(0.42)).mul(weave).mul(fold).mul(sewn).mul(rod)
}
/** Where old repairs in the road have sunk, the rain stands: four pools with a soft, wandering rim. w = street x, z. 0..1 */
export function pools(w: any): any {
  const rag = mx_fractal_noise_float(vec3(w.mul(1.5), 12), 3).mul(0.42), pool = (x: number, z: number, a: number, b: number) => smoothstep(1.0, 0.72, w.sub(vec2(x, z)).div(vec2(a, b)).length().add(rag))
  return pool(3.4, 6.3, 1.1, 0.6).max(pool(-3.9, 10.2, 0.9, 1.0)).max(pool(5.2, 10.5, 0.8, 0.55)).max(pool(-4.9, 6.1, 1.35, 0.5))
}

/** Two people, side by side, one foot before the other: prints pressed into the snow, with a soft rim. */
export function tracks(): Piece {
  const at: number[] = [], shape: number[] = [], index: number[] = [], w = 0.12, l = 0.2
  for (const row of [-1, 1]) for (let i = 0; i < 19; i++) {
    const side = (i + (row > 0 ? 1 : 0)) % 2 ? -1 : 1, z = 0.2 + i * (row > 0 ? 0.52 : 0.5) + 0.03 * Math.sin(i * 5.1 + row), turn = -side * 0.14 + 0.05 * Math.sin(i * 2.3 + row)
    const x = row * 0.38 + side * 0.105 + Math.sin(i * 0.5 + row) * 0.04, n = at.length / 3
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const X = x + Math.cos(turn) * u * w + Math.sin(turn) * v * l, Z = z - Math.sin(turn) * u * w + Math.cos(turn) * v * l
      at.push(X, Math.abs(Z) < 3 ? 0.5 * Math.cos((Math.PI * Z) / 6) + 0.026 : 0.05, Z); shape.push(u * side, v, i * 2 + (row > 0 ? 1 : 0))
    }
    index.push(n, n + 2, n + 1, n, n + 3, n + 2)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('print', new THREE.Float32BufferAttribute(shape, 3)); g.setIndex(index)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), s = attribute<'vec3'>('print', 'vec3')
  const q = vec2(s.x.mul(w), s.y.mul(l)), crumb = mx_noise_float(vec3(q.mul(46), s.z)).mul(0.006).add(mx_noise_float(vec3(q.mul(17), s.z)).mul(0.007))
  const oval = (x: number, z: number, a: number, b: number) => q.sub(vec2(x, z)).div(vec2(a, b)).length().sub(1).mul(Math.min(a, b))
  const sole = oval(0.004, -0.045, 0.052, 0.088), heel = oval(-0.004, 0.077, 0.04, 0.05), join = 0.022, h = sole.sub(heel).abs().negate().add(join).max(0).div(join), d = sole.min(heel).sub(h.mul(h).mul(join * 0.25)).add(crumb)
  // deepest under the ball of the foot; the wall toward the bridge lies in shade
  const inside = smoothstep(0.009, -0.016, d), wall = smoothstep(-0.034, -0.004, d).mul(inside).mul(smoothstep(0.1, -0.16, q.y)), rim = smoothstep(0.03, 0.01, d).mul(smoothstep(0.0, 0.01, d)).mul(smoothstep(0.06, 0.17, q.y)) // only at the heel, where the snow was pushed down
  const pressed = mix(vec3(0.105, 0.143, 0.195), vec3(0.045, 0.066, 0.1), wall)
  m.colorNode = mix(vec3(0.3, 0.38, 0.48), pressed, smoothstep(0.012, 0.0, d)).mul(propTint); m.opacityNode = inside.mul(0.78).max(rim.mul(0.16))
  const o = new THREE.Mesh(g, m); o.renderOrder = 1
  return { object: o, look: [0, 0.5, 1.45] }
}

export function timetable(notice: boolean): Piece {
  const sheet = drawn(800, 600, (x) => {
    paper(x, 800, 600)
    x.textAlign = 'center'
    x.fillStyle = '#294044'; x.font = '700 72px Maru'
    x.fillText('時 刻 表', 400, 92)
    x.fillStyle = '#a3452c'; x.fillRect(40, 116, 720, 7)
    x.fillStyle = '#386462'; x.font = '700 35px Maru'
    x.fillText('時', 102, 171); x.fillText('分', 456, 171)
    for (let i = 0; i < 6; i++) {
      x.fillRect(40, 190 + i * 72, 720, 2)
      if (i < 5) x.fillText(String((22 + i) % 24), 102, 238 + i * 72)
    }
    x.fillRect(164, 129, 2, 420)
    x.translate(458, 357); x.rotate(-0.06)
    if (notice) {
      x.fillStyle = '#ffefc2'; x.fillRect(-265, -161, 530, 322)
      x.fillStyle = '#a3452c'; x.font = '400 66px Brush'; x.fillText('さがしています', 0, -76)
      x.beginPath(); x.arc(0, 52, 102, Math.PI, 2 * Math.PI); x.fill()
      x.strokeStyle = '#47362b'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, 52); x.lineTo(0, 126); x.stroke()
      x.fillStyle = '#f9d99a'; x.fillRect(26, -20, 38, 35)
    } else {
      x.fillStyle = '#514d4d'; x.font = '400 47px Brush'
      x.fillText('誰かに届けるものを', 0, -14); x.fillText('持っていれば来るよ', 0, 52)
    }
  })
  const object = new THREE.Mesh(new THREE.PlaneGeometry(0.745, 0.551), picture(sheet, vec3(0.79, 0.64, 0.43)))
  object.position.set(0.9, 1.35, 2.775); object.rotation.y = Math.PI
  return { object, look: [0, 0, 0] }
}

// ---- across the road -----------------------------------------------------------------------------------------
/** Upper windows of the houses opposite, in street coordinates: middle, half width, half height. The first four were painted lit, the last three dark. */
const upper: [name: string, x: number, y: number, w: number, h: number][] = [
  ['A' /* the old lady over the sweet shop, and her cat */, 4.008, 4.3, 0.55, 0.45], ['B' /* her other room */, 1.992, 4.3, 0.35, 0.45], ['C' /* over the tofu maker */, -4.968, 4.3, 0.5, 0.475], ['D' /* the family */, 6.236, 4.0, 0.45, 0.4],
  ['E' /* the barber */, -2.2, 4.016, 0.961, 0.575], ['F', -7.032, 4.3, 0.4, 0.475], ['G', 7.964, 4.0, 0.4, 0.4],
]
/** Who is up, for each night: in the evening, and after two. Night 10 stays as painted, for after two it is 1978. On the last night everybody is. */
const up = 'ABCD:AD BCE:B ACDG:AC ABCE:AB BDFG:DF ACDE:A ABEFG:BE BCD:D ADEG:AG ABCD:ABCD ABCF:B ACDE:DE ABDG:BG ABCDEFG:ABCDEFG'.split(' ').map((x) => x.split(':') as [string, string])
const lit = upper.map((_, i) => uniform(i < 4 ? 1 : 0))
/** Somebody behind the paper: where the head is in street x, how strong. First the old lady, then the tofu maker. */
const passer = { x: uniform(9), on: uniform(0), step: uniform(0) }, maker = { x: uniform(-5.4), on: uniform(0), bend: uniform(0) }

/** The houses opposite with tonight's windows. `colour` is what was painted, `warm` the lamplight of the hour. The road mirrors the same material. */
export function opposite(colour: any, warm: any): any {
  const p = positionPlace, face = step(p.z.sub(14.05).abs(), 0.3), amber = smoothstep(0.04, 0.2, colour.r.sub(colour.b)), lum = colour.dot(vec3(0.3, 0.55, 0.15))
  let off: any = float(0), on: any = float(0)
  for (const [i, [, x, y, w, h]] of upper.entries()) { const here = step(p.x.sub(x).abs(), w).mul(step(p.y.sub(y).abs(), h)); if (i < 4) off = off.add(here.mul(lit[i]!.oneMinus())); else on = on.add(here.mul(lit[i]!)) }
  // out: only glass, with a little of the sky in it. Lit: a lamp somewhere low in the room, and a curtain drawn half across
  const glass = vec3(0.012, 0.022, 0.04).add(vec3(0.016, 0.03, 0.045).mul(smoothstep(-0.2, 0.35, p.x.mul(1.4).sub(p.y).add(mx_noise_float(p.mul(3)).mul(0.5)).sin()))), pane = smoothstep(1.35, 1.8, colour.b.div(colour.r.max(0.0015)))
  const folds = p.x.mul(38).add(mx_noise_float(vec3(p.x.mul(4), p.y.mul(2), 3)).mul(2)).sin().mul(0.09).add(0.95), room = mix(vec3(1.05, 0.5, 0.15), vec3(0.85, 0.3, 0.07), smoothstep(3.8, 4.8, p.y.add(mx_noise_float(p.mul(2.2)).mul(0.35)))).mul(folds).mul(warm)
  let c = mix(colour, glass, off.mul(face).mul(amber)); c = mix(c, room, on.mul(face).mul(pane))
  // shadows on the paper
  const soft = (d: any) => smoothstep(0.035, -0.035, d), oval = (x: any, y: any, a: number, b: number) => vec2(x.div(a), y.div(b)).length().sub(1).mul(Math.min(a, b))
  const x = p.x.sub(passer.x), y = p.y.sub(4.3).sub(passer.step), lady = soft(oval(x, y, 0.085, 0.11).min(oval(x.sub(0.06), y.sub(0.11), 0.055, 0.05)).min(oval(x, y.add(0.36), 0.17, 0.25)))
  const u = p.x.sub(maker.x), v = p.y.sub(1.52).add(maker.bend.mul(0.16)), man = soft(oval(u.sub(maker.bend.mul(0.1)), v, 0.11, 0.14).min(oval(u.sub(maker.bend.mul(0.04)), v.add(0.27), 0.2, 0.15)).min(oval(u, v.add(0.62), 0.23, 0.46)).min(oval(u.sub(0.24), v.add(0.5), 0.17, 0.055)))
  const shade = lady.mul(passer.on).mul(step(p.y.sub(4.3).abs(), 0.46)).add(man.mul(maker.on).mul(step(p.y, 2.2)).mul(step(p.x.add(5.4).abs(), 1.1))).mul(face)
  return mix(c, c.mul(vec3(0.2, 0.13, 0.12)), shade.mul(smoothstep(0.1, 0.4, lum)).mul(off.oneMinus()))
}

/** Decides behind which windows somebody is up. Nothing changes in a window one can see. */
export function neighbours(): Piece {
  const object = new THREE.Group(), far = farms(), view = new THREE.Frustum(), m = new THREE.Matrix4(), at = new THREE.Vector3(), eye = new THREE.Vector3(); let s: State | undefined, camera: THREE.PerspectiveCamera | undefined, walked = '', since = -1, out = 0
  object.add(far.object)
  const inside = () => eye.z < 2.75 && eye.y < 8
  /** Is this spot in the picture? From the shop floor only through its panes and its door. */
  const seen = (x: number, y: number, z: number, r: number) => {
    if (!camera || !view.intersectsSphere(ball.set(at.set(x, y, z).applyMatrix4(object.matrixWorld), r))) return false
    if (!inside() || eye.y > 3.2) return true
    const k = (2.7 - eye.z) / (z - eye.z), X = eye.x + (x - eye.x) * k, Y = eye.y + (y - eye.y) * k; return Math.abs(X - 0.35) < 4.2 && Y > 0.8 && Y < 2.8
  }
  const ball = new THREE.Sphere()
  const after = (s?: State) => !!s && ['two', 'break', 'dawn'].includes(s.phase)
  const tonight = () => { const [eve, late] = up[Math.max(0, Math.min(13, (s?.night ?? 1) - 1))]!; return { list: after(s) ? late : eve, late: after(s) } }
  const settle = (at_once: boolean) => {
    const { list, late } = tonight()
    upper.forEach(([name, x, y, w], i) => { const to = list.includes(name) ? 1 : 0; if (lit[i]!.value !== to && (at_once || !seen(x, y, 14, w + 0.3))) lit[i]!.value = to })
    const works = late && s!.night !== 10 ? 1 : 0; if (maker.on.value !== works && (at_once || !seen(-5.4, 1.4, 14, 1.4))) maker.on.value = works
  }
  return {
    object, look: [0, 4, 14],
    mode(_name, instant, state) { s = state; if (instant) { settle(true); walked = ''; since = -1; passer.on.value = 0 } },
    update(dt, t) {
      if (!s) return
      let top: THREE.Object3D = object; while (top.parent) top = top.parent
      camera = top.children.find((o): o is THREE.PerspectiveCamera => (o as THREE.PerspectiveCamera).isPerspectiveCamera); if (!camera) return
      eyeIn('street', camera, eye); view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem); settle(false)
      if ((far.object.visible = eye.x < -14 && eye.y < 6)) far.update(dt, t, s.phase !== 'dawn')
      maker.x.value = -5.4 + 0.5 * Math.sin(t * 0.17) + 0.12 * Math.sin(t * 0.61); maker.bend.value = 0.5 + 0.5 * Math.sin(t * 0.9)
      // once on every night, a moment after one comes out: from one of her rooms to the other
      const key = s.night + ' ' + s.phase, look = !inside() && eye.z < 13 && Math.abs(eye.x) < 9 && (lit[0]!.value > 0 ? seen(4, 4.3, 14, 0.1) : lit[1]!.value > 0 && seen(2, 4.3, 14, 0.1))
      if (since < 0) { out = look && walked !== key && s.night !== 10 ? out + dt : 0; if (out > 1.6) { since = 0; walked = key } }
      else { since += dt; const x = lit[0]!.value > 0 ? 4.85 - since * 0.42 : 1.45 + since * 0.42; passer.x.value = x; passer.step.value = 0.012 * Math.sin(since * 7); passer.on.value = 1; if (since > (lit[0]!.value > 0 ? 8.2 : 2.8)) { since = -1; passer.on.value = 0 } }
    },
  }
}

// ---- beyond the river ------------------------------------------------------------------------------------------
/** The windows of the three farms that show from the bridge: middle in street coordinates, and the way their wall runs. */
const panes = ([[-16.24, 2.52, 31.06, 172], [-24.75, 4.32, 42.8, -10], [-39.65, 3.46, 37.25, 24]] as const).map(([x, y, z, a]) => ({ at: [x, y, z] as const, along: [Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)] as const }))
/** Two crossed bars and a frame in each, and light that is brighter low down than under the lintel. */
export function farmWindows(colour: any): any {
  const p = positionPlace; let here: any = float(0), bars: any = float(0), low: any = float(0)
  for (const { at, along } of panes) {
    const d = p.sub(vec3(...at)), u = d.x.mul(along[0]).add(d.z.mul(along[1])), it = step(u.abs(), 0.43).mul(step(d.y.abs(), 0.4)).mul(step(d.length(), 0.62))
    here = here.add(it); low = low.add(it.mul(d.y)); bars = bars.add(it.mul(smoothstep(0.045, 0.025, u.abs().min(d.y.abs())).max(smoothstep(0.35, 0.37, u.abs())).max(smoothstep(0.325, 0.345, d.y.abs()))))
  }
  return mix(colour, colour.mul(low.mul(-0.7).add(0.95)).mul(vec3(1, 0.93, 0.82)).mul(bars.mul(0.82).oneMinus()), here)
}
/** The light round those windows and on the grass under them, in one draw, and smoke from the nearest roof. */
function farms() {
  const object = new THREE.Group(), on = uniform(1), parts: THREE.BufferGeometry[] = []
  for (const { at: [x, y, z], along: [a, b] } of panes) for (const [w, h, dy, out, flat] of [[3.4, 2.6, 0, 0.12, 0], [3.2, 2.6, -1.18, 1.25, 1]] as const) {
    const g = new THREE.PlaneGeometry(w, h); if (flat) g.rotateX(-Math.PI / 2)
    parts.push(g.rotateY(Math.atan2(-b, a) + Math.PI).translate(x + (a < 0 ? -b : b) * out, y + dy, z - Math.abs(a) * out))
  }
  const m = glow(vec3(1, 0.5, 0.17).mul(smoothstep(0.5, 0.04, uv().sub(0.5).length()).pow(2)).mul(0.34).mul(on)); m.forceSinglePass = true; m.polygonOffset = true; m.polygonOffsetFactor = -2
  const light = new THREE.Mesh(join(parts), m); light.name = 'farm light'; light.renderOrder = 2
  const smoke = steam({ width: 0.95, height: 4.6, density: 0.9, color: '#b9c6d2', light: propTint }); ((smoke.object as THREE.Mesh).material as THREE.Material).forceSinglePass = true; smoke.object.position.set(-14.3, 4.75, 33.1)
  object.add(light, smoke.object)
  return { object, update(dt: number, t: number, night: boolean) { on.value += ((night ? 1 : 0) - on.value) * (1 - Math.exp(-dt)); smoke.update(dt, t) } }
}

/** One small stone lantern where the steps on the far side go into the dark. On the last night it is out. White on its hat when it snows. */
export const farLantern = (white: () => any) => (s: State): Piece => {
  const alight = s.night !== 14, stone = '#6f7a78', dark = '#4c5a5c', g: THREE.BufferGeometry[] = []
  g.push(turned(dark, [[0.2, -0.3], [0.2, 0.07], [0.15, 0.12], [0, 0.12]], [0, 0, 0], undefined, 6), turned(stone, [[0.09, 0.1], [0.065, 0.36], [0.07, 0.56], [0.1, 0.6], [0.19, 0.65], [0.19, 0.71], [0, 0.71]], [0, 0, 0], undefined, 12))
  for (const a of [-1, 1]) { for (const b of [-1, 1]) g.push(box(stone, [0.045, 0.21, 0.045], [a * 0.105, 0.8, b * 0.105])); g.push(box(dark, [0.014, 0.19, 0.01], [0, 0.8, a * 0.086]), box(dark, [0.01, 0.19, 0.014], [a * 0.086, 0.8, 0])) }
  g.push(box(alight ? '#ffce80' : '#222d36', [0.16, 0.18, 0.16], [0, 0.8, 0]), turned(stone, [[0.33, 0.9], [0.31, 0.94], [0.17, 1.0], [0.07, 1.08], [0.04, 1.09], [0.07, 1.14], [0.05, 1.19], [0, 1.23]], [0, 0, 0], undefined, 6))
  const m = new THREE.MeshBasicNodeMaterial(), c = vertexColor().rgb, dab = mx_noise_float(positionLocal.mul(17)).mul(0.22).add(1), up_ = normalPlace.y, around = positionLocal.sub(vec3(0, 0.8, 0)).length()
  const cool = c.mul(vec3(0.42, 0.62, 0.8)).mul(up_.mul(0.3).add(0.62)).mul(dab).mul(propTint), warm = c.mul(vec3(1.5, 0.72, 0.26)).mul(smoothstep(0.62, 0.1, around)).mul(alight ? 1.1 : 0)
  m.colorNode = mix(mix(cool.add(warm), vec3(0.42, 0.56, 0.72).mul(0.9), smoothstep(0.35, 0.7, up_.add(mx_noise_float(positionLocal.mul(9)).mul(0.2))).mul(white())), vec3(1.7, 0.98, 0.36), smoothstep(0.7, 0.8, c.r))
  const object = new THREE.Group(); object.position.set(1.42, 1.6, -12.75); object.rotation.y = 0.2; object.add(new THREE.Mesh(join(g), m))
  if (alight) { // the light round it, and on the last steps
    const halo = new THREE.PlaneGeometry(2.3, 2.3).translate(0, 0.8, 0.12), pool = new THREE.PlaneGeometry(3.4, 2.6).rotateX(-Math.PI / 2 + 0.3).translate(-0.6, 0.02, 0.6)
    const light = new THREE.Mesh(join([halo, pool]), glow(vec3(1, 0.52, 0.18).mul(smoothstep(0.5, 0.03, uv().sub(0.5).length()).pow(2)).mul(0.36))); light.renderOrder = 2; (light.material as THREE.Material).forceSinglePass = true; object.add(light)
  }
  return { object, look: [0, 0.8, 0] }
}

// ---- moved after the bake --------------------------------------------------------------------------------------
/** The slate wall that closed the lane between the sweet shop and the barber three metres in, with its window: while the lane is open it is not drawn (pieces/lane.ts). Cut per pixel: its triangles share corners with the houses beside it, moving those pulls them along. */
export function laneWall(mesh: THREE.Mesh, open: any) {
  const m = mesh.material as THREE.MeshBasicNodeMaterial, p: any = positionPlace, stays = p.z.sub(17.75).abs().lessThan(0.32).and(p.x.sub(0.1).abs().lessThan(1.3)).and(p.y.lessThan(5.2)).and(p.y.greaterThan(1.0)).and(open.greaterThan(0.5)).not()
  m.maskNode = m.maskNode ? (m.maskNode as any).and(stays) : stays
}
/** The bell of the hill shrine. One pull: it swings, slower and slower, with its rope and the paper beside it. */
export const bell = { swing: uniform(0), since: 99, pull() { this.since = 0 }, update(dt: number) { if (this.since > 7) return; this.since += dt; const q = this.since; this.swing.value = q > 7 ? 0 : 0.27 * Math.min(1, q * 7) * Math.exp(-q * 0.62) * Math.cos(q * 4.4) } }
/** Moves points of a painted mesh, told in the coordinates of its place. Its own numbers are packed, so they go there and back. */
function moved(mesh: THREE.Mesh, where: (p: any) => any) { mesh.updateWorldMatrix(true, false); const to = uniform(mesh.matrixWorld.clone()), back = uniform(mesh.matrixWorld.clone().invert()); return back.mul(vec4(where(to.mul(vec4(positionLocal, 1)).xyz), 1)).xyz }
export function hangBell(mesh: THREE.Mesh) {
  ;(mesh.material as THREE.MeshBasicNodeMaterial).positionNode = moved(mesh, (p) => { const drop = float(2.41).sub(p.y), mine = step(p.x.abs(), 0.15).mul(step(p.z.add(4.63).abs(), 0.12)).mul(step(0, drop)).mul(step(drop, 0.76)), a = bell.swing.mul(drop).mul(mine); return p.add(vec3(a.mul(0.95), a.abs().mul(0.12), a)) })
}
/** A ball of leaves over the far steps of the bridge that no branch carries: all its points go into the ground. */
export function noLooseCrown(mesh: THREE.Mesh) {
  ;(mesh.material as THREE.MeshBasicNodeMaterial).positionNode = moved(mesh, (p) => { const d = p.sub(vec3(-0.64, 6.5, -15.5)).abs(); return mix(p, vec3(-0.6, -4, -15.5), step(d.x, 0.66).mul(step(d.y, 0.56)).mul(step(d.z, 0.6))) })
}
