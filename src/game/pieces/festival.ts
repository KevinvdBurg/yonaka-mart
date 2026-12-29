// The queue at the festival stall (night 7): eight visitors in masks, painted on one sheet by tools/game/festival.mjs.
// Each grown-up stands with a face to one side and is drawn from in front and from behind; mirrored that makes four views. A view stands nearly still in the street while
// you walk past it, and the next one comes through it in patches of the brush. All of them together are two draws: the people, and what they leave on the road.
import * as THREE from 'three/webgpu'
import { attribute, float, mix, mx_noise_float, positionGeometry, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl'
import { decoded } from '../../engine/decode'
import { eyeIn } from '../../engine/frame'
import { parts, size } from './festival-sheet'
import { noise } from './kit'
import { morning } from '../places'

type N = any
/** at: where they stand. to: the point they are turned to (null: you). tall: times 700 units to the metre. neck: where the head turns, in drawing units. cloth: what the wet road gets of them. */
type Visitor = { name: string; at: [number, number]; to: [number, number] | null; tall: number; neck: [number, number]; cloth: string; side?: 1 | -1; pair?: number }
const visitors: Visitor[] = [
  { name: 'fox', at: [-1.98, 5.86], to: [-1.75, 4.2], tall: 1.1, neck: [6, 742], cloth: '#46597a' },
  { name: 'oni', at: [-2.92, 6.08], to: [-3.4, 7.3], tall: 1.2, neck: [6, 742], cloth: '#4c5058', pair: 0 },
  { name: 'okame', at: [-3.5, 6.92], to: [-2.7, 5.9], tall: 1.0, neck: [-44, 690], cloth: '#8a6a58', pair: 1 },
  { name: 'tall', at: [-4.36, 6.72], to: [-1.9, 4.9], tall: 1.25, neck: [6, 742], cloth: '#77806a' },
  { name: 'kitten', at: [-3.98, 8.12], to: null, tall: 0.83, neck: [4, 650], cloth: '#a9704f', side: 1 },
  { name: 'rabbit', at: [-4.68, 8.42], to: null, tall: 0.86, neck: [4, 650], cloth: '#5b7488', side: -1 },
  { name: 'still', at: [-5.3, 7.4], to: [-5.6, 9.2], tall: 1.14, neck: [6, 742], cloth: '#85707f', pair: 0 },
  { name: 'crow', at: [-5.98, 8.3], to: [-5.0, 7.3], tall: 1.17, neck: [6, 742], cloth: '#7d6a58', pair: 1 },
]
const ORDER = ['body', 'collar', 'arm', 'head', 'top'], MOST = visitors.length * 2 * ORDER.length, UNIT = 1 / 700
/** The road is the street's own floor: 0 between the kerbs, 0.08 on them (places.ts). */
const road = (z: number) => (z < 4.5 || z > 12.25 ? 0.08 : 0)
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), ease = (dt: number, k: number) => 1 - Math.exp(-dt * k), ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function festivalQueue(night: N): { object: THREE.Group; update(dt: number, t: number): void } {
  const object = new THREE.Group(); object.name = 'festival queue'
  // empty until the pictures are in, and smooth as they are: three.js gives a hard-edged picture no sampler, so one that came in the middle of the making left the program asking for more than it was given.
  // Each its own: WebGL takes two nodes that begin with the same picture for one, and showed the form in place of the paint
  const empty = () => { const e = new THREE.DataTexture(new Uint8Array(4), 1, 1); e.minFilter = e.magFilter = THREE.LinearFilter; e.needsUpdate = true; return e }, noPaint = empty(), noForm = empty()
  const many = (base: { position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; index: THREE.BufferAttribute }, n: number, names: string[]) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', base.position); g.setIndex(base.index)
    const data = names.map((k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a }); g.instanceCount = 0; return { g, data }
  }
  const put = (a: THREE.InstancedBufferAttribute, i: number, x: number, y: number, z: number, w: number) => { const d = a.array as Float32Array; i *= 4; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = w }
  const vec = (k: string): N => attribute(k, 'vec4')

  // ---- the people. foot: place, how much of them is there. way: where the card looks (x, z), mirrored, seed. box: left, bottom, width, height in metres. cut: the same on the sheet, 0..1.
  // turn: the joint (x, y), tilt, how far the head looks aside. pose: in front by, lean, how much you see it from the side, breath
  const net = new THREE.PlaneGeometry(1, 1, 8, 12).translate(0.5, 0.5, 0), cards = many({ position: net.attributes.position!, index: net.index! }, MOST, ['foot', 'way', 'box', 'cut', 'turn', 'pose'])
  const foot = vec('foot'), way = vec('way'), box = vec('box'), cut = vec('cut'), turn = vec('turn'), pose = vec('pose'), p: N = positionGeometry
  const spot: N = vec2(cut.x.add(p.x.mul(cut.z)), cut.y.add(p.y.mul(cut.w))), relief: N = (texture(noForm, spot) as N).level(0), out: N = relief.b.mul(0.09)
  const x0: N = box.x.add(p.x.mul(box.z)).sub(turn.x), y0: N = box.y.add(p.y.mul(box.w)).sub(turn.y), c: N = turn.z.cos(), s: N = turn.z.sin()
  // what stands out from the paper moves against the rest of it when one looks from the side: painted, and yet round
  const y: N = x0.mul(s).add(y0.mul(c)).add(turn.y).mul(pose.w.add(1)), x: N = x0.mul(c).sub(y0.mul(s)).add(turn.x).add(out.mul(turn.w)).add(y.mul(y).mul(pose.y)).mul(way.z).sub(out.mul(pose.z)), right: N = vec3(way.y, 0, way.x.negate())
  const at3: N = foot.xyz.add(right.mul(x)).add(vec3(0, y, 0)).add(vec3(way.x, 0, way.y).mul(pose.x))
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, forceSinglePass: true, alphaTest: 0.3 })
  m.positionNode = at3
  const at: N = varying(spot), here: N = varying(at3), look: N = varying(way), high: N = varying(y), there: N = varying(foot.w)
  const ink: N = texture(noPaint, at), form: N = texture(noForm, at), flat: N = form.xy.mul(2).sub(1.004), across: N = vec3(look.y, 0, look.x.negate()), facing: N = vec3(look.x, 0, look.y)
  const nx: N = flat.x.mul(look.z), nz: N = float(1).sub(flat.dot(flat)).max(0.03).sqrt(), rag: N = mx_noise_float(vec3(at.mul(vec2(110, 110)), 2)).mul(0.07)
  /** A lamp as a painter sees it: from the left or the right counts for more than from in front. Two strokes, the second where it looks straight at the cloth. */
  const lamp = (a: [number, number, number], reach: number): N => {
    const to: N = vec3(...a).sub(here), far: N = to.length(), l: N = to.div(far), v: N = vec3(l.dot(across).mul(1.9), l.y, l.dot(facing).mul(0.55)).normalize(), k: N = nx.mul(v.x).add(flat.y.mul(v.y)).add(nz.mul(v.z)).add(rag)
    return smoothstep(-0.15, 0.25, k).mul(0.4).add(smoothstep(0.35, 0.72, k).mul(0.6)).div(far.div(reach).pow(2).add(1))
  }
  const rim: N = smoothstep(0.5, 0.92, float(1).sub(nz)), stall: N = lamp([-1.55, 1.75, 4.95], 3.4), strings: N = lamp([-5.6, 3.5, 6.4], 1.7).add(lamp([-1.4, 3.3, 9.2], 1.7)), sky: N = smoothstep(-0.1, 0.8, flat.y.mul(0.7).add(nz.mul(0.35)).add(rag))
  const pale: N = mix(1, 0.8, smoothstep(0.35, 0.9, ink.rgb.dot(vec3(0.3, 0.59, 0.11)))), low: N = mix(0.7, 1, smoothstep(0, 0.5, high))
  const cool: N = mix(vec3(0.36, 0.37, 0.45), vec3(0.72, 0.64, 0.62), morning).mul(sky.mul(0.45).add(0.72)), warm: N = vec3(1.75, 0.98, 0.45).mul(stall).add(vec3(1.7, 1.02, 0.5).mul(strings)).mul(night)
  const lit: N = ink.rgb.mul(pale).mul(cool.add(warm)).mul(low).add(warm.mul(rim).mul(ink.rgb.mul(0.7).add(0.05)).mul(0.9))
  // the mist of the road lies round the ankles only
  const wisp: N = mx_noise_float(vec3(here.x.mul(3.1), here.y.mul(6), here.z.mul(3.1))).mul(0.06)
  m.colorNode = mix(lit, mix(vec3(0.05, 0.085, 0.12), vec3(0.3, 0.27, 0.27), morning), smoothstep(0.13, 0, high.add(wisp)).mul(0.2))
  const patch: N = mx_noise_float(vec3(here.mul(9))).mul(0.5).add(0.5)
  m.opacityNode = ink.a.mul(smoothstep(patch.mul(0.75), patch.mul(0.75).add(0.25), there))

  // ---- on the road: the dark under their sandals, the shadow away from the stall, and a smear of their colour in the wet. mark: middle, strength. axis: long side (x, z), half length, half width. tone: colour, kind
  const quad = new THREE.PlaneGeometry(2, 2), marks = many({ position: quad.attributes.position!, index: quad.index! }, visitors.length * 3, ['mark', 'axis', 'tone']), mark = vec('mark'), axis = vec('axis'), tone = vec('tone')
  const g = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
  g.positionNode = mark.xyz.add(vec3(axis.x.mul(p.x).mul(axis.z).add(axis.y.mul(p.y).mul(axis.w)), 0, axis.y.mul(p.x).mul(axis.z).sub(axis.x.mul(p.y).mul(axis.w))))
  const on: N = varying(p.xy), strong: N = varying(mark.w), hue: N = varying(tone), where: N = varying(g.positionNode as N)
  const soft: N = smoothstep(1, 0.3, on.length()), streak: N = mx_noise_float(vec3(on.y.mul(5), on.x.mul(1.3), hue.w.mul(7))).mul(0.5).add(0.6).mul(mx_noise_float(vec3(where.xz.mul(7), 1)).mul(0.5).add(0.7)), smear: N = smoothstep(1, 0.3, on.y.abs()).mul(smoothstep(1, -0.7, on.x)).mul(smoothstep(-1, -0.86, on.x)).mul(streak)
  const wet: N = hue.w.greaterThan(0), amount: N = wet.select(smear, soft).mul(strong)
  g.colorNode = vec4(hue.rgb.mul(amount), amount)

  const people = new THREE.Mesh(cards.g, m), ground = new THREE.Mesh(marks.g, g); people.name = 'festival visitors'; ground.name = 'festival shadows'
  people.renderOrder = 4; ground.renderOrder = 3; people.frustumCulled = ground.frustumCulled = false; object.add(ground, people); object.visible = false
  void Promise.all([decoded('/art/festival_queue.webp'), decoded('/art/festival_form.webp')]).then(([a, b]) => { a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8; ink.value = a; relief.value = form.value = b; object.visible = true })

  // ---- who looks: the eye in the scene, not the ones behind the wet road and in the mirrors
  const eye = new THREE.Vector3(-3, 1.55, 11)
  people.onBeforeRender = ((_r: unknown, _s: unknown, cam: THREE.Camera) => { if (cam.parent) eyeIn('street', cam, eye) }) as typeof people.onBeforeRender
  const state = visitors.map((v, i) => ({ v, i, x: 0, z: 0, ax: 0, az: 1, step: 0, view: -1, old: -1, fresh: 1, look: 0, aim: 0, wait: noise(i) * 4, yaw: 0, far: 0, colour: new THREE.Color(v.cloth) }))
  let first = true
  const cutOf = (name: string) => { const [px, py, w, h, l, t, uw, uh] = parts[name]!; return { l: l * UNIT, b: (t - uh) * UNIT, w: uw * UNIT, h: uh * UNIT, u: px / size[0], v: 1 - (py + h) / size[1], du: w / size[0], dv: h / size[1] } }
  const boxes = new Map(Object.keys(parts).map((n) => [n, cutOf(n)]))

  function update(dt: number, t: number) {
    if (!object.visible) return
    for (const o of state) {
      const { v, i } = o, hx = v.at[0], hz = v.at[1], dx = hx - eye.x, dz = hz - eye.z, d = Math.hypot(dx, dz)
      // too close: a step or two aside, never into the stall
      if (d > 0.15) { o.ax = dx / d; o.az = dz / d }
      const give = 0.62 * ramp(1.35, 0.45, d), gx = o.ax * give, gz = Math.max(5.5 - hz, o.az * give), k = first ? 1 : ease(dt, 3), mx = (gx - o.x) * k, mz = (gz - o.z) * k; o.x += mx; o.z += mz; o.step += Math.hypot(mx, mz)
      const X = hx + o.x, Z = hz + o.z, ex = eye.x - X, ez = eye.z - Z; o.far = Math.hypot(ex, ez)
      const cam = Math.atan2(ex, ez)
      if (v.to) {
        const face = Math.atan2(v.to[0] - hx, v.to[1] - hz), a = wrap(face - cam) // over zero: turned to your right
        const now = Math.abs(a) < Math.PI / 2 ? (a < 0 ? 0 : 1) : a < 0 ? 2 : 3, mid = o.view < 0 ? 0 : [-1, 1, -3, 3][o.view]! * Math.PI / 4
        // a view is kept until one is well past its end
        if (o.view < 0) o.view = now; else if (now !== o.view && Math.abs(wrap(a - mid)) > Math.PI / 4 + 0.14 && o.fresh >= 1) { o.old = o.view; o.view = now; o.fresh = 0 }
      } else { o.view = v.side! > 0 ? 0 : 1; const want = d < 8 ? cam : Math.atan2(-1.7 - hx, 4.6 - hz); o.yaw += wrap(want - o.yaw) * (first ? 1 : ease(dt, 2.2)) }
      o.fresh = Math.min(1, o.fresh + dt / 0.45)
      // looking round: now and then to somewhere else, and there it stays a while
      o.wait -= dt; if (o.wait < 0) { const n = noise(Math.floor(t * 3) + i * 17); o.aim = v.to ? (n - 0.5) * 1.5 : (n - 0.5) * 0.3; o.wait = 2.2 + 4.5 * noise(i * 5 + Math.floor(t)) }
      o.look += (o.aim - o.look) * ease(dt, 2.4)
    }
    first = false
    const near = [...state].sort((a, b) => b.far - a.far); let n = 0, q = 0
    const [F, W, B, C, T, P] = cards.data as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute], [M, A, H] = marks.data as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute]
    for (const o of near) {
      const { v, i } = o, X = v.at[0] + o.x, Z = v.at[1] + o.z, Y = road(Z), cam = Math.atan2(eye.x - X, eye.z - Z), k = v.tall, there = ramp(0.36, 0.85, o.far)
      const pace = 0.42 + 0.11 * noise(i + 60), swing = Math.tanh(2.2 * Math.sin(t * pace + i * 2.3)), lean = (0.011 * swing + 0.003 * Math.sin(t * 1.3 + i)) / k, hop = 0.014 * Math.abs(Math.sin(o.step * 14)), breath = 0.0035 * Math.sin(t * 1.5 + i * 1.7)
      const turnTalk = Math.sin(t * 0.55 + (v.pair ?? 0) * Math.PI + (i > 4 ? 2 : 0)), nod = v.pair === undefined ? 0 : 0.022 * Math.max(0, turnTalk) * Math.sin(t * 5.2 + i), tilt = 0.035 * Math.sin(t * 0.7 + i * 3.1) * noise(i + 4) - 0.012 * swing + nod
      const draw = (view: number, fade: number, ahead: number) => {
        if (fade < 0.02) return
        const mirror = view === 1 || view === 3 ? -1 : 1, name = `${v.name}_${view < 2 ? 'F' : 'B'}_`
        let yaw = o.yaw; if (v.to) { const face = Math.atan2(v.to[0] - v.at[0], v.to[1] - v.at[1]), mid = face - [-1, 1, -3, 3][view]! * Math.PI / 4, off = wrap(cam - mid); yaw = mid + off * 0.55 }
        const cx = Math.sin(yaw), cz = Math.cos(yaw), aside = Math.max(-0.7, Math.min(0.7, Math.tan(wrap(cam - yaw))))
        ORDER.forEach((part, layer) => {
          const b = boxes.get(name + (part === 'collar' && mirror < 0 ? 'collarM' : part)); if (!b) return
          const head = part === 'head', fan = part === 'arm' && v.name === 'fox', arm = part === 'arm', jx = head ? v.neck[0] : arm ? -72 : part === 'top' ? 40 : 0, jy = head ? v.neck[1] : arm ? 680 : part === 'top' ? 560 : 0
          const a = head ? tilt : fan ? 0.05 * Math.sin(t * 4.6) * ramp(-0.2, 0.5, Math.sin(t * 0.8)) + 0.02 : arm ? 0.02 * Math.sin(t * 1.9) : part === 'top' ? 0.012 * Math.sin(t * 0.6) : 0
          put(F, n, X, Y + hop, Z, fade * there); put(W, n, cx, cz, mirror, i); put(B, n, b.l * k, b.b * k, b.w * k, b.h * k); put(C, n, b.u, b.v, b.du, b.dv)
          put(T, n, jx * UNIT * k, jy * UNIT * k, a, head ? o.look : 0); put(P, n, ahead + layer * 0.006, lean, aside, breath); n++
        })
      }
      if (o.fresh < 1 && o.old >= 0) draw(o.old, 1 - ramp(0.55, 1, o.fresh), 0)
      draw(o.view, ramp(0, 0.75, o.fresh), 0.035)
      // the road
      const w = 0.17 * k, sx = X + 1.55, sz = Z - 4.95, sl = Math.hypot(sx, sz) || 1, ux = sx / sl, uz = sz / sl, el = Math.hypot(eye.x - X, eye.z - Z) || 1, vx = (eye.x - X) / el, vz = (eye.z - Z) / el, c0 = o.colour
      put(M, q, X, Y + 0.02, Z, 0.95 * there); put(A, q, vz, -vx, w * 2.0, w * 1.3); put(H, q, 0.012, 0.014, 0.026, 0); q++
      put(M, q, X + ux * 0.5 * k, Y + 0.019, Z + uz * 0.5 * k, 0.6 * there * Math.min(1, 3.2 / sl)); put(A, q, ux, uz, 0.72 * k, w * 1.25); put(H, q, 0.012, 0.016, 0.03, 0); q++
      put(M, q, X + vx * 0.62 * k, Y + 0.021, Z + vz * 0.62 * k, 0.4 * there); put(A, q, vx, vz, 0.62 * k, w * 1.1); put(H, q, c0.r * 0.6, c0.g * 0.5, c0.b * 0.5, i + 1); q++
    }
    cards.g.instanceCount = n; marks.g.instanceCount = q; for (const a of [...cards.data, ...marks.data]) a.needsUpdate = true
  }
  return { object, update }
}
