// Paint for the clerk's hands and coat. Every hand shares these materials, so taking something up never builds a new program.
import { BackSide, DoubleSide, BufferAttribute, BufferGeometry, Color, MeshBasicNodeMaterial, Vector3, type Material } from 'three/webgpu'
import { attribute, color, float, mix, mx_noise_float, normalLocal, normalViewGeometry, positionLocal, positionView, positionViewDirection, smoothstep, uniform, vec3, vertexColor } from 'three/tsl'
import { normalPlace } from '../../engine/frame'
import { NAILS } from './round'

type N = any
/** Drawn over the room, but in the right order among themselves. */
export const nearDepth = positionView.z.mul(-0.02)
/** The light of the place and the hour, set by the hands every frame: what shade and lamplight are multiplied with, and the lamp on the edge. */
export const handLight: { shade: N; lit: N; lamp: N; goods: N } = { shade: uniform(new Color(0.72, 0.58, 0.48)), lit: uniform(new Color(1, 1, 1)), lamp: uniform(new Color('#ffb469')), goods: uniform(new Color(1, 1, 1)) }

const key = new Vector3(-0.35, 0.8, 0.5).normalize(), keyView = new Vector3(-0.5, 0.72, 0.48).normalize(), rimView = new Vector3(-0.35, 0.8, -0.5).normalize()
const v3 = (v: Vector3) => vec3(v.x, v.y, v.z)
/** Two steps of gouache with a brushed border, coloured shade, and an edge that catches the lamp. `streak` is the way the brush went. */
function gouache(base: N, shade: N, streak: N): N {
  const n = normalViewGeometry as N, dab = mx_noise_float(positionLocal.mul(vec3(44, 30, 44))) as N
  const d = (normalPlace as N).normalize().dot(v3(key)).mul(0.3).add(n.dot(v3(keyView)).mul(0.7)).add(dab.mul(0.06)).add(streak.mul(0.07)).add(shade.sub(1).mul(0.9))
  const low = handLight.shade.mul(0.86), mid = handLight.shade.mul(0.42).add(handLight.lit.mul(vec3(0.42, 0.37, 0.34)))
  const tone = mix(mix(low, mid, smoothstep(-0.12, 0.05, d)), handLight.lit.mul(vec3(0.93, 0.87, 0.79)), smoothstep(0.36, 0.55, d))
  const edge = float(1).sub(n.dot(positionViewDirection).abs()), rim = smoothstep(0.55, 0.78, edge.add(streak.mul(0.1))).mul(smoothstep(0.1, 0.55, n.dot(v3(rimView))))
  return base.mul(streak.mul(0.085).add(dab.mul(0.05)).add(1)).mul(tone).add(handLight.lamp.mul(rim).mul(0.8))
}
const brushed = (x: number, y: number): N => (mx_noise_float(positionLocal.mul(vec3(x, y, x))) as N).add((mx_noise_float(positionLocal.mul(vec3(x * 2.3, y * 1.6, x * 2.3))) as N).mul(0.5))
/** 0 the fingers hold, 1 they have let go. */
export const loose: N = uniform(0)
const ink = color('#6b3524')
/** 1 on the line, 0 beside it. `d` is how far away the middle of the line is, in metres; the brush presses harder here and there. */
const drawn = (d: N, half: number, soft = 0.0007): N => { const w = mx_noise_float(positionLocal.mul(62)).mul(0.5).add(0.95).mul(half); return smoothstep(w, w.add(soft), d).oneMinus() }

const eased = (): N => mix(positionLocal, attribute('open', 'vec3'), loose)
function skinPaint() {
  const m = new MeshBasicNodeMaterial(), c = vertexColor().rgb as N, marks = attribute('marks', 'vec4') as N, rosy = c.x, shade = c.y, line = marks.x.abs().add(marks.w).min(marks.z.abs().add(c.z)) as N
  const streak = brushed(120, 34)
  let base: N = mix(color('#ecb592'), color('#df7a63'), smoothstep(0.22, 0.62, rosy.add(streak.mul(0.16))).mul(0.62))
  if (NAILS) base = mix(base, color('#f7cdb6'), smoothstep(0.8, 1.05, marks.y.add(streak.mul(0.15))).oneMinus().mul(NAILS))
  m.colorNode = mix(gouache(base, shade, streak), ink.mul(handLight.lit), drawn(line, 0.0009, 0.0008).mul(0.85))
  m.positionNode = eased()
  m.depthNode = nearDepth; return m
}
function coatPaint() {
  const m = new MeshBasicNodeMaterial(), marks = attribute('marks', 'vec4') as N, c = vertexColor().rgb as N
  // marks: round the arm in metres, along the arm in metres, fold, part (0 sleeve, 1 roll, 2 inside)
  const u = marks.x, s = marks.y, fold = marks.z, roll = marks.w, dab = brushed(95, 20)
  const weave = (mx_noise_float(vec3(u.mul(60), s.mul(620), 1)) as N).add(mx_noise_float(vec3(u.mul(620), s.mul(60), 5)) as N).mul(0.09)
  let base: N = mix(color('#293d76'), color('#354c84'), smoothstep(0.4, 0.6, roll))
  base = base.mul(dab.mul(0.1).add(1).add(weave))
  const each = (v: N, step: number) => v.div(step).fract().sub(0.5).mul(step)
  const wobble = mx_noise_float(vec3(u.mul(130), s.mul(130), 2)).mul(0.0007)
  // cream squares round the roll, as on the coat in the mirror
  const sq = each(u, 0.0262).abs().add(s.sub(0.0665).abs()).add(wobble)
  base = mix(base, color('#f3e2b8'), smoothstep(0.0058, 0.0065, sq).oneMinus().mul(smoothstep(0.4, 0.6, roll)))
  // running stitch along the hem and above the roll
  const dash = smoothstep(0.0021, 0.0026, each(u, 0.0078).abs()).oneMinus()
  for (const at of [0.0535, 0.0797]) base = mix(base, color('#cfdcec'), smoothstep(0.0006, 0.001, s.sub(at).add(wobble).abs()).oneMinus().mul(dash).mul(smoothstep(0.4, 0.6, roll)))
  // a mend: a square of older cloth, sewn on by hand with small crosses
  const pu = u.sub(0.012).sub(s.sub(0.158).mul(0.13)), ps = s.sub(0.158).add(u.mul(0.1)), box = pu.abs().max(ps.abs()).add(wobble), patch = smoothstep(0.0205, 0.0212, box).oneMinus().mul(smoothstep(0.3, 0.1, roll))
  const cu = each(pu, 0.0105), cs = each(ps, 0.0105), cross = cu.abs().min(cs.abs()), arm = cu.abs().max(cs.abs())
  base = mix(base, color('#5f7fb0').mul(dab.mul(0.12).add(1)), patch)
  base = mix(base, color('#f1e6cc'), patch.mul(smoothstep(0.00055, 0.0009, cross).oneMinus()).mul(smoothstep(0.0027, 0.0031, arm).oneMinus()).mul(smoothstep(0.0165, 0.0168, box).oneMinus()))
  const sewn = smoothstep(0.00085, 0.0013, box.sub(0.0207).abs()).oneMinus().mul(smoothstep(0.3, 0.1, roll))
  base = mix(base, color('#1b2450'), sewn.mul(0.9))
  base = mix(base, color('#1f2c5e'), smoothstep(1.4, 1.7, roll))
  const line = drawn(fold, 0.0011, 0.0012)
  m.colorNode = mix(gouache(base, c.y, dab), color('#1c1b3a').mul(handLight.lit), line.mul(0.8))
  m.depthNode = nearDepth; return m
}
/** Goods in the hand stand in the same light as the hand. Printed ink and flames (low alpha) keep their own colour, as in props.ts. */
export function goodsPaint(redo: (c: N) => N = (c) => c) {
  const m = new MeshBasicNodeMaterial({ side: DoubleSide }), was = vertexColor() as N, pigment = { rgb: redo(was.rgb), a: was.a }, own = mix(pigment.rgb, pigment.rgb.mul(0.88), smoothstep(0.4, 0.6, pigment.a)).mul(handLight.goods)
  m.colorNode = mix(own, gouache(pigment.rgb, float(1), brushed(60, 60)), smoothstep(0.65, 1, pigment.a)); m.depthNode = nearDepth; return m
}
/** A steady line round the whole hand, thick and thin, in deep brown. It does not redraw itself: that is for visitors. */
function linePaint(tone: string, width: number, from: N = positionLocal) {
  const m = new MeshBasicNodeMaterial({ side: BackSide }), press = mx_noise_float(positionLocal.mul(21)).mul(1.1).add(mx_noise_float(positionLocal.mul(70)).mul(0.25)).add(0.95).clamp(0.3, 1.9)
  m.positionNode = from.add(normalLocal.mul(press.mul(width))); m.colorNode = color(tone).mul(handLight.lit) as N; m.depthNode = nearDepth; return m
}
let made: { goods: Material; skin: Material; coat: Material; skinLine: Material; coatLine: Material } | undefined
export const paints = () => (made ??= { goods: goodsPaint(), skin: skinPaint(), coat: coatPaint(), skinLine: linePaint('#52281b', 0.0021, eased()), coatLine: linePaint('#25203f', 0.0025) })

/** The coat sleeve, rolled up twice. It runs away from the hand along -y, starting at the wrist, and is long enough never to show its end. */
let coat: BufferGeometry | undefined
export function sleeveShape(): BufferGeometry {
  if (coat) return coat
  const R = 44, pos: number[] = [], col: number[] = [], marks: number[] = [], index: number[] = []
  // [distance along the arm, radius, part, shade]
  const rows: number[][] = [[0.15, 0.0225, 2, 0.45], [0.09, 0.029, 2, 0.5], [0.062, 0.0345, 2, 0.62], [0.052, 0.0365, 2, 0.8], [0.0482, 0.0392, 1, 1], [0.0478, 0.0425, 1, 1], [0.05, 0.0452, 1, 1], [0.055, 0.0468, 1, 1], [0.0665, 0.0474, 1, 1], [0.078, 0.047, 1, 0.98], [0.0835, 0.0455, 1, 0.9], [0.086, 0.0425, 1, 0.7], [0.0862, 0.0405, 0, 0.62], [0.0885, 0.0418, 0, 0.72], [0.093, 0.0432, 0, 0.88]]
  for (let i = 1; i <= 44; i++) { const s = 0.093 + 0.0072 * i; rows.push([s, 0.0432 + 0.0165 * (1 - Math.exp(-(s - 0.093) * 9)), 0, 1]) }
  rows.push([0.5, 0.062, 0, 1], [0.8, 0.07, 0, 1], [1.25, 0.08, 0, 1])
  // soft pillows of cloth between a few deep creases, pushed up the arm and leaning over each other
  const wave = (a: number, s: number) => {
    const calm = Math.min(1, Math.max(0, (s - 0.088) / 0.012)) * Math.exp(-Math.max(0, s - 0.16) * 5), x = s * 62 + 0.75 * Math.sin(a + 0.6) + 0.45 * Math.sin(2 * a + 1.9) + 0.4
    return { calm, v: Math.abs(Math.sin(x)) ** 0.62, reach: 0.5 + 0.5 * Math.sin(a * 1.5 + Math.floor(x / Math.PI) * 2.1) }
  }
  for (const [s, r, part, dark] of rows) for (let j = 0; j <= R; j++) {
    const a = (j / R) * 2 * Math.PI - Math.PI, { calm, v, reach } = wave(a, s!), roll = part === 1 ? 0.0011 * Math.sin(3 * a + 1) + 0.0007 * Math.sin(7 * a) : 0
    const q = r! + (part === 0 ? 0.0115 * (v - 0.35) * calm : roll), oval = 1 + 0.05 * Math.cos(2 * a), along = s! + (part === 1 ? 0.0012 * Math.sin(2 * a + 2) : 0)
    pos.push(Math.sin(a) * q * oval, -along, Math.cos(a) * q); col.push(0, dark! * (part === 0 ? 1 - 0.42 * (1 - v) * calm : 1), 0)
    marks.push(a * 0.0417, s!, part === 0 ? v * 0.007 + (1 - Math.min(1, calm * 1.3)) * 0.02 + Math.max(0, 0.45 - reach) * 0.02 : 0.02, part!)
  }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < R; j++) { const p = i * (R + 1) + j, q = p + R + 1; index.push(p, q, p + 1, p + 1, q, q + 1) }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setAttribute('marks', new BufferAttribute(new Float32Array(marks), 4)); g.setIndex(index)
  g.computeVertexNormals()
  // the seam at the back of the arm: the same normal on both sides
  const n = g.attributes.normal as BufferAttribute; for (let i = 0; i < rows.length; i++) { const a = i * (R + 1), b = a + R, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) n.setXYZ(k, x / l, y / l, z / l) }
  g.computeBoundingSphere(); return (coat = g)
}
