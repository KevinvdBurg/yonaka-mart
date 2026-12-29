// What the counter jobs stand on and are filled with: worn wood, a soft shadow, clear broth, coffee that stays level in its pot, a brass kettle.
// Everything is painted by formula: no pictures, so nothing is added to the memory of the graphics card.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, LatheGeometry, type Material, MeshBasicNodeMaterial, Vector2, Vector4 } from 'three/webgpu'
import { color, float, frontFacing, max, mix, mx_noise_float, normalView, positionLocal, positionWorld, select, smoothstep, time, uniform, uv, vec2, vec3, vertexColor } from 'three/tsl'
import { goodsPaint, handLight, nearDepth } from './skin'

type N = any
const noise = (x: number, y: number, z = 1, at = 0): N => mx_noise_float(positionLocal.mul(vec3(x, y, z)).add(at))
const soft = (a: number, b: number, v: N): N => smoothstep(a, b, v)

/** A cutting board that has been scrubbed for forty years: three planks, pale in the middle, dark along the edge, a ring where a pot stood. */
export const BOARD = [0.58, 0.372, 0.026] as const
function wood() {
  const m = new MeshBasicNodeMaterial(), p = positionLocal as N, plank = p.y.add(0.062).div(0.124).floor(), shift = plank.mul(7.3)
  const grain = mx_noise_float(vec3(p.x.mul(5).add(shift), p.y.mul(105).add(p.x.mul(6).sin().mul(1.4)), shift)) as N, fine = mx_noise_float(vec3(p.x.mul(14), p.y.mul(300), shift)) as N, blot = noise(9, 12, 1, 4)
  const edge = max(p.x.abs().div(BOARD[0] / 2), p.y.abs().div(BOARD[1] / 2)).add(blot.mul(0.05)) as N
  let c: N = mix(color('#a8653a'), color('#cf9257'), soft(-0.5, 0.55, grain.add(blot.mul(0.5)).add(plank.mul(0.16))))
  c = mix(c, color('#dcae78'), soft(0.95, 0.25, edge).mul(0.42)).mul(fine.mul(0.07).add(1))
  c = mix(c, color('#7d4527'), soft(0.86, 1, edge).mul(0.55))
  const seam = p.y.add(0.062).div(0.124).fract().sub(0.5).abs().sub(0.5).abs().mul(0.124).add(noise(20, 20).mul(0.0006)) as N
  c = mix(c, color('#5f3420'), soft(0.0021, 0.0007, seam).mul(soft(1, 0.94, edge)).mul(0.8))
  const ring = vec2(p.x.add(0.2), p.y.add(0.02)).length().sub(0.046).add(noise(30, 30, 1, 9).mul(0.002)).abs() as N
  c = mix(c, color('#7a4124'), soft(0.0038, 0.0012, ring).mul(noise(16, 16, 1, 2).mul(0.6).add(0.42).clamp(0, 0.6)))
  const cut = p.y.add(p.x.mul(0.35)).add(noise(8, 8).mul(0.002)), nick = cut.div(0.019).fract().sub(0.5).abs().mul(0.019) as N
  c = mix(c, color('#8a5030'), soft(0.0009, 0.0003, nick).mul(soft(0.1, 0.35, noise(11, 40, 1, 20))).mul(soft(0.8, 0.5, edge)).mul(0.4))
  const n = normalView as N, face = n.y.mul(0.42).add(n.z.mul(0.58))
  m.colorNode = c.mul(mix(vec3(0.5, 0.38, 0.34), vec3(1.04, 1, 0.95), soft(0.12, 0.62, face.add(blot.mul(0.05))))).mul(handLight.goods)
  m.depthNode = nearDepth; return m
}
/** The shadow of what lies on the counter: closest and darkest under the front edge. The plane is `SPREAD` larger than the thing on every side. */
export const SPREAD = 0.07
function shadow(w: number, h: number) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), q = uv().sub(0.5).mul(vec2(w + 2 * SPREAD, h + 2 * SPREAD)).abs().sub(vec2(w / 2 - 0.02, h / 2 - 0.02)) as N
  const d = max(q, 0).length() as N
  m.colorNode = color('#26110f').mul(handLight.goods); m.opacityNode = soft(0.02 + SPREAD, 0.012, d).pow(1.7).mul(0.62); m.depthNode = nearDepth; return m
}
/** Clear broth, brown and gold: dark in the middle of a compartment, light at its wall, lamplight moving on it. Meniscus and shade lie round each piece. */
export const PAN = [0.468, 0.262] as const
const CELL = [0.157, 0.131] as const
function broth() {
  const m = new MeshBasicNodeMaterial(), p = positionLocal as N, slow = time.mul(0.35)
  const u = p.x.div(CELL[0]).add(0.5).fract().sub(0.5).mul(CELL[0]) as N, v = p.y.div(CELL[1]).fract().sub(0.5).mul(CELL[1]) as N
  const wall = max(u.abs().div(CELL[0] / 2), v.abs().div(CELL[1] / 2)) as N, sway = mx_noise_float(vec3(p.x.mul(26), p.y.mul(30), slow)) as N, r = vec2(u, v.mul(1.12)).length().add(sway.mul(0.004)) as N
  // the same five tones as the broth in the bowl (game_props.py)
  let c: N = mix(color('#84531a'), color('#a8702a'), soft(-0.3, 0.45, mx_noise_float(vec3(p.x.mul(20), p.y.mul(36), slow.mul(0.6)))))
  c = mix(c, color('#6a3f14'), soft(0.062, 0.034, r).mul(0.7))
  const lamp = mx_noise_float(vec3(p.x.mul(24).add(slow), p.y.mul(74), slow.mul(1.3))) as N
  c = mix(c, color('#c78a37'), soft(0.2, 0.42, lamp).mul(0.55))
  c = mix(c, color('#fbe3ac'), soft(0.5, 0.57, lamp).mul(0.6))
  c = mix(c, color('#e9b866'), soft(0.925, 0.965, wall.add(sway.mul(0.02))).mul(0.8))
  m.colorNode = c.mul(vec3(1.04, 0.95, 0.86)).mul(handLight.goods.mul(0.9).add(0.1)); m.depthNode = nearDepth; return m
}
/** What is left in the coffee pot keeps its surface level however the pot is held. `tip`: how far the pot is turned; `level`: height of the coffee above the foot. */
export const pot = { tip: uniform(0), level: uniform(0.08) }
const IN = 1.15 // game_props.py makes everything this much larger than its numbers
/** The body of the pot stands a little left of the middle of the model: the handle is longer than the spout. */
export const POT = -0.0167, KETTLE = 0.0079
const high = (): N => (positionLocal as N).x.mul(pot.tip.sin()).add(positionLocal.y.sub(0.05).mul(pot.tip.cos())).add(0.05)
function coffee() {
  const m = new MeshBasicNodeMaterial({ side: DoubleSide }), under = pot.level.sub(high()) as N, n = normalView as N, dab = noise(40, 26, 40)
  const body = mix(mix(color('#3a1a10'), color('#5b2c17'), soft(0.35, 0.95, n.z.add(dab.mul(0.16)))), color('#a3602c'), soft(0.0065, 0.0015, under.add(dab.mul(0.0015))).mul(0.85))
  m.colorNode = select(frontFacing, body, color('#8b4f27')).mul(handLight.goods); m.maskNode = under.greaterThan(0); m.depthNode = nearDepth; return m
}
export function coffeeShape() {
  const g = new LatheGeometry([[0, 0.003], [0.0525, 0.003], [0.0656, 0.009], [0.0717, 0.023], [0.0717, 0.045], [0.0651, 0.0695], [0.0587, 0.093]].map(([r, h]) => new Vector2(r! * IN, h! * IN)), 40)
  return g
}
/** The pot itself, without the block of coffee that was modelled into it. */
function carafe() { const m = goodsPaint(), r = vec2(positionLocal.x.sub(POT), positionLocal.z).length() as N; m.maskNode = r.lessThan(0.0688 * IN).and(positionLocal.y.lessThan(0.0745 * IN)).or(positionLocal.x.sub(POT).abs().lessThan(0.014).and((vertexColor() as N).b.greaterThan(0.5))).not(); return m } // nor the measuring lines: they would lie half under the coffee
/** The kettle from the back counter: hammered brass with three ribs. */
function brass() {
  const p = positionLocal as N, dent = mx_noise_float(p.mul(48)) as N
  let gold: N = mix(color('#b8752a'), color('#dda044'), soft(-0.55, 0.75, dent.mul(0.55).add(p.y.sub(0.055).mul(9))))
  const body = soft(0.094, 0.09, vec2(p.x.sub(KETTLE), p.z).length()) as N
  for (const y of [0.034, 0.059, 0.083]) { const d = p.y.sub(y * IN) as N; gold = mix(gold, color('#7c4717'), soft(0.0018, 0.0007, d.add(0.0012).abs()).mul(body).mul(0.8)); gold = mix(gold, color('#f6cf7d'), soft(0.0016, 0.0005, d.sub(0.0012).abs()).mul(body).mul(0.75)) }
  const was = vertexColor() as N, enamel = was.g.greaterThan(0.25).and(was.b.lessThan(0.15))
  return goodsPaint((c: N) => select(enamel, gold, c))
}
const once = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()) }
export const bench = { wood: once(wood), broth: once(broth), coffee: once(coffee) }
const shades = new Map<string, MeshBasicNodeMaterial>()
export const shade = (w: number, h: number) => { const k = w + ' ' + h; let m = shades.get(k); if (!m) shades.set(k, (m = shadow(w, h))); return m }
/** The frame of the oden pan, red like the pan on the counter. */
function lacquer() {
  const dab = noise(30, 30, 30), top = soft(0.036 * IN, 0.052 * IN, positionLocal.y) as N
  return goodsPaint((c: N) => mix(color('#7d2c17'), color('#c2512a'), top.add(dab.mul(0.35))).mul(c.g.mul(0.5).add(0.85)))
}
const metal = once(brass)
/** Things from the shop that look different at work. */
export const dressed: Record<string, () => MeshBasicNodeMaterial> = { coffee_pot: once(carafe), tea_kettle: metal, kettle_open: metal, oden_tray: once(lacquer) }

/** What runs out of a spout: it leaves the lip sideways, bends over and thins to a thread as it falls. One metre long, to be scaled; the lip is the origin. */
export const BEND = -0.022
export function streamShape(tint: string) {
  const R = 10, L = 18, pos: number[] = [], col: number[] = [], index: number[] = [], c = new Color(tint)
  for (let i = 0; i <= L; i++) for (let j = 0; j <= R; j++) {
    const t = i / L, a = (j / R) * Math.PI * 2, r = (0.0062 - 0.0044 * t ** 0.6) * (1 + 0.16 * Math.sin(t * 17) * t), x = BEND * (1 - (1 - t) ** 2.6)
    pos.push(x + Math.cos(a) * r, -t, Math.sin(a) * r); const k = 0.85 + 1.5 * Math.max(0, Math.cos(a - 2.2)) ** 6 + 0.25 * t; col.push(c.r * k, c.g * k, c.b * k)
  }
  for (let i = 0; i < L; i++) for (let j = 0; j < R; j++) { const p = i * (R + 1) + j, q = p + R + 1; index.push(p, p + 1, q, p + 1, q + 1, q) }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3)); g.setIndex(index); g.computeVertexNormals(); return g
}
export const plainPaint = once(() => { const m = new MeshBasicNodeMaterial({ side: DoubleSide }); m.colorNode = vertexColor().rgb.mul(handLight.goods).mul(float(1)) as N; m.depthNode = nearDepth; return m })
/** The stream is never quite still: a slow wave runs down it, wider the further it has fallen. */
export const streamPaint = once(() => {
  const m = plainPaint().clone(), p = positionLocal as N, down = p.y.negate()
  m.positionNode = p.add(vec3(down.mul(15).sub(time.mul(17)).sin().mul(down).mul(0.0022), 0, 0)); m.depthNode = nearDepth; return m
})
/** What stands in a cup: clear, lit from inside at the middle, deeper at the wall, with the lamp's glint lying on it. For a flat disc. */
export function liquid(middle: string, wall: string, gloss = 0.5) {
  const m = new MeshBasicNodeMaterial(), at = (uv() as N).sub(0.5).mul(2), r = at.length()
  const glint = soft(0.2, 0.02, at.sub(vec2(-0.34, 0.42)).mul(vec2(1, 2.6)).length()), lamp = (handLight.goods as N).mul(0.55).add(0.45)
  m.colorNode = mix(mix(color(middle), color(wall), soft(0.3, 1, r)), color('#fff2cf'), glint.mul(gloss)).mul(lamp); return m
}
/** A ring going out over the liquid from where the stream lands. */
export function ripples() {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), r = (uv() as N).sub(0.5).mul(2).length()
  const ring = (k: N) => soft(0.09, 0.02, r.sub(k).abs()).mul(k.oneMinus())
  m.colorNode = color('#fff0c2'); m.opacityNode = max(ring(time.mul(2.3).fract()), ring(time.mul(2.3).add(0.5).fract())).add(soft(0.14, 0.05, r).mul(0.8)).clamp(0, 1); return m
}
/** Rings on the broth in the pot, in the coordinates of the shop: each `at` is where it began (x, z), how old it is (0 to 1, over 1 is gone) and how wide it gets. */
export const rings = Array.from({ length: 4 }, () => uniform(new Vector4(0, 0, 2, 0.1)))
export const ringPaint = once(() => {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p = (positionLocal as N).xz
  let on: N = float(0)
  for (const u of rings) { const q = u as N, d = p.sub(q.xy).length() as N, w = q.w.mul(0.09).add(0.002), front = d.sub(q.z.mul(q.w)).abs(), after = d.sub(q.z.mul(q.w).mul(0.55)).abs(); on = on.add(soft(w, 0, front).add(soft(w, 0, after).mul(0.5)).mul(q.z.oneMinus().clamp(0, 1)).mul(soft(0, 0.12, q.z))) }
  m.colorNode = color('#ffe2a4').mul((handLight.goods as N).mul(0.6).add(0.4)); m.opacityNode = on.mul(0.62).clamp(0, 0.75); return m
})
/** What dips into the broth on the counter: the height in the world where the surface cuts it, as seen from the eye at the distance of the hand. */
export const surfaceAt = uniform(-1e6)
const dipped = new Map<Material, Material>()
/** The same paint, but under the surface it goes brown and is gone two fingers deep. */
export function dips(from: Material) {
  let m = dipped.get(from) as MeshBasicNodeMaterial | undefined
  if (!m) {
    m = from.clone() as MeshBasicNodeMaterial; const deep = (surfaceAt as N).sub((positionWorld as N).y), was = m.colorNode as N
    if (was) m.colorNode = mix(was.rgb, color('#9a5a22').mul(handLight.goods), soft(0, 0.005, deep).mul(0.6))
    m.opacityNode = soft(0.02, 0.001, deep); m.transparent = true; m.depthNode = nearDepth; dipped.set(from, m); dipped.set(m, m)
  }
  return m
}
/** A soft light that runs out over the broth. */
export function clearing(on: N) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), r = (uv() as N).sub(0.5).mul(2).length()
  m.colorNode = color('#ffe9b0'); m.opacityNode = soft(0.55, 0, r.sub(0.45).abs()).mul(0.3).mul(on); return m
}
/** The shadow of something round that has been lifted off the counter. */
export const lifted = once(() => {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  m.colorNode = color('#2a130c'); m.opacityNode = soft(1, 0.35, (uv() as N).sub(0.5).mul(2).length()).mul(0.5); return m
})
/** The gold line inside a cup, `r` wide. */
export function ringShape(r: number) {
  const g = new LatheGeometry([[r, 0], [r - 0.0018, 0.0002], [r - 0.0018, 0.0036], [r, 0.0038]].map(([x, y]) => new Vector2(x, y)), 40), n = g.attributes.position!.count, c = new Color('#e9a017')
  g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3)); return g
}
