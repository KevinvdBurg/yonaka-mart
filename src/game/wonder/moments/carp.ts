import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, float, mix, modelWorldMatrix, mx_fractal_noise_float, mx_noise_float, positionLocal, smoothstep, uniform, varying, vec3, vec4, normalize } from 'three/tsl'

/** Half height and half width of the body along its length, nose (0) to tail root (1). */
const high = (u: number) => 0.128 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.045)), 0.72) * (1 - 0.35 * u) + 0.008, broad = (u: number) => high(u) * (0.86 - 0.3 * u)

/** One carp, nose at +x 0.5, tail root at -0.4, about 1.3 long with its fins. kind: 0 body, 1 fin; reach: 0 at the root of a fin, 1 at its edge. */
function build() {
  const pos: number[] = [], nor: number[] = [], kind: number[] = [], reach: number[] = [], idx: number[] = [], N = 40, M = 16
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const u = i / N, a = (j / M) * Math.PI * 2, x = 0.5 - u * 0.92, y = Math.cos(a) * high(u) * (Math.cos(a) > 0 ? 1 : 0.8), z = Math.sin(a) * broad(u)
    pos.push(x, y, z); const n = new THREE.Vector3((high(u - 0.02 < 0 ? 0 : u - 0.02) - high(Math.min(1, u + 0.02))) * -6, Math.cos(a) * 0.8, Math.sin(a)).normalize(); nor.push(n.x, n.y, n.z); kind.push(0); reach.push(u)
    if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1) }
  }
  /** A fin: a fan from a root line to a curved edge. */
  const fin = (root: (v: number) => number[], edge: (v: number) => number[], n: number[], rows = 10, cols = 10) => {
    const base = pos.length / 3
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const a = root(c / cols), b = edge(c / cols), t = r / rows; pos.push(...a.map((q, i) => q + (b[i]! - q) * t)); nor.push(...n); kind.push(1 + c / cols * 0.9); reach.push(t); if (r < rows && c < cols) { const k = base + r * (cols + 1) + c; idx.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1) } }
  }
  // tail: two long trailing lobes, like loaded brushes
  fin((v) => [-0.4, (v - 0.5) * 0.05, 0], (v) => [-0.8 - 0.34 * Math.sin(Math.PI * Math.min(1, Math.abs(v - 0.5) * 2.5)) ** 0.8, (v - 0.5) * 0.58, 0], [0, 0, 1], 18, 24)
  fin((v) => [0.2 - v * 0.36, 0.105 - v * 0.03, 0], (v) => [0.12 - v * 0.62, 0.11 + 0.14 * Math.sin(Math.PI * (0.22 + v * 0.7)), 0], [0, 0, 1])
  for (const s of [-1, 1]) {
    fin((v) => [0.27 - v * 0.08, -0.05, s * 0.07], (v) => [0.2 - 0.42 * v - 0.06 * Math.sin(Math.PI * v), -0.1 - v * 0.03, s * (0.1 + 0.3 * Math.sin(Math.PI * (0.3 + v * 0.58)))], [0, 1, 0])
    fin((v) => [-0.06 - v * 0.07, -0.075, s * 0.04], (v) => [-0.12 - v * 0.26, -0.12, s * (0.06 + 0.15 * Math.sin(Math.PI * (0.3 + v * 0.55)))], [0, 1, 0])
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1)); g.setAttribute('reach', new THREE.Float32BufferAttribute(reach, 1)); g.setIndex(idx); return g
}
let shape: THREE.BufferGeometry | undefined

export type Swim = { centre: [number, number, number]; size: [number, number, number]; pace: number; start: number; length: number }
/** A carp of ink that swims through the air on a wandering loop. `warm` marks the vermilion one. */
export function carp(way: Swim, warm: boolean) {
  const lamp = uniform(new THREE.Color(1, 1, 1)), phase = uniform(0), beat = uniform(1), here = uniform(0), bend = uniform(0), m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide, fog: false })
  const kind = attribute<'float'>('kind', 'float'), reach = attribute<'float'>('reach', 'float'), p = positionLocal, fin = kind.greaterThan(0.5).select(float(1), 0)
  // The swimming: a wave that grows towards the tail, and a body that leans into its turn.
  const s = float(0.5).sub(p.x), wave = s.mul(4.6).sub(phase).sin().mul(s.mul(s).mul(0.15).add(0.012)).mul(beat), trail = fin.mul(reach)
  const flow = s.mul(7).sub(phase.mul(1.15)).add(p.y.mul(6)).sin().mul(trail).mul(0.05), side = wave.add(flow).add(s.mul(s).mul(bend))
  const flat = p.z.abs().greaterThan(0.075).select(float(1), 0).mul(fin)
  m.positionNode = vec3(p.x, p.y.add(phase.mul(0.5).add(p.z.abs().mul(5)).sin().mul(flat).mul(reach).mul(0.045)), p.z.add(side))
  const at = varying(p), k = varying(kind), r = varying(reach), n = normalize(varying(modelWorldMatrix.mul(vec4(attribute<'vec3'>('normal', 'vec3'), 0)).xyz)), world = varying(modelWorldMatrix.mul(vec4(m.positionNode as never, 1)).xyz)
  const view = normalize(cameraPosition.sub(world)), isFin = smoothstep(0.4, 0.6, k)
  // Ink wash: pale rice-paper body, clouds of ink (or vermilion) soaked into it, scales in rows, a dark back.
  const blot = smoothstep(-0.02, 0.1, mx_fractal_noise_float(at.mul(vec3(4.2, 5, 5)).add(warm ? 7.3 : 2.1), 3).add(at.y.mul(0.7)))
  const scale = at.x.mul(46).add(at.y.mul(30).sin()).sin().mul(at.y.mul(62).add(at.x.mul(46).floor()).sin()), rows = smoothstep(0.1, 0.8, scale).mul(smoothstep(0.32, 0.2, at.x)).mul(smoothstep(-0.36, -0.15, at.x))
  const paper = vec3(0.86, 0.79, 0.64), pigment = warm ? vec3(0.86, 0.15, 0.03) : vec3(0.025, 0.05, 0.085)
  const body = mix(mix(paper, pigment, blot), vec3(0.02, 0.03, 0.05), smoothstep(0.045, 0.115, at.y).mul(warm ? 0.35 : 0.7)).mul(rows.mul(-0.28).add(1)).mul(n.y.mul(0.18).add(0.82))
  const strand = k.fract().mul(1 / 0.9).toVar(), hair = mx_noise_float(vec3(strand.mul(26), r.mul(1.6), warm ? 3 : 8)), fine = mx_noise_float(vec3(strand.mul(70), r.mul(2.4), 5))
  const tint = warm ? vec3(0.86, 0.3, 0.12) : vec3(0.2, 0.36, 0.42), veil = mix(mix(pigment, tint, 0.45), mix(tint, paper, 0.55), smoothstep(0.1, 0.95, r)).mul(hair.mul(0.3).add(fine.mul(0.22)).add(1))
  const eye = at.sub(vec3(0.385, 0.03, at.z)).length(), eyed = smoothstep(0.02, 0.016, eye), pupil = smoothstep(0.012, 0.009, eye)
  // A line of gold where the form turns away, as if a lamp stood behind it.
  const edge = smoothstep(0.42, 0.86, float(1).sub(n.dot(view).abs())).mul(float(1).sub(isFin)), rib = isFin.mul(smoothstep(0.06, 0.34, hair).mul(0.3).add(smoothstep(0.75, 1, r).mul(0.22)))
  const gold = vec3(1, 0.66, 0.26)
  m.colorNode = mix(mix(mix(body, veil, isFin), vec3(0.9, 0.62, 0.2), eyed), vec3(0.01, 0.01, 0.02), pupil).mul(0.72).mul(lamp.mul(0.72).add(vec3(0.08, 0.1, 0.13)).min(1.1)).add(gold.mul(edge.mul(0.75).add(rib.mul(0.6))))
  // It is painted into being from the nose back, and its fins stay sheer, dissolving to loose bristle at the ends.
  const drawn = smoothstep(0, 0.16, here.mul(1.75).sub(float(0.5).sub(at.x)).add(mx_noise_float(at.mul(11)).mul(0.09)))
  const bristle = smoothstep(0, 0.34, float(1.02).sub(r).add(hair.mul(0.42)).add(fine.mul(0.16))).mul(mix(float(1), float(0.6), smoothstep(0.1, 0.8, r)))
  m.opacityNode = mix(float(0.97), float(0.86).mul(bristle), isFin).mul(drawn)
  const object = new THREE.Mesh((shape ??= build()), m); object.frustumCulled = false; object.renderOrder = 5; object.scale.setScalar(way.length); object.visible = false
  let along = way.start, swim = way.start * 9, lean = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  const path = (q: number, o: THREE.Vector3) => o.set(way.centre[0] + way.size[0] * Math.sin(q) + way.size[0] * 0.16 * Math.sin(q * 3.1 + 1), way.centre[1] + way.size[1] * Math.sin(q * 1.7 + way.start), way.centre[2] + way.size[2] * Math.cos(q) + way.size[2] * 0.14 * Math.sin(q * 2.3))
  return {
    object, here, lamp,
    /** `shown` 0..1: how much of it has been painted. */
    update(dt: number, shown: number, still: boolean) {
      here.value = shown; object.visible = shown > 0.004; if (!object.visible) return
      // A push of the tail, then a glide.
      const push = 0.72 + 0.42 * Math.sin(along * 7.3) * Math.sin(along * 2.9), go = (still ? 0.35 : 1) * push
      path(along, a); path(along + 0.02, b); along += (dt * way.pace * go * 0.02) / Math.max(0.001, a.distanceTo(b)); swim += dt * (2.2 + 4.2 * push) * (still ? 0.4 : 1); phase.value = swim; beat.value = 0.5 + 0.6 * push
      path(along, a); path(along + 0.05, b); path(along + 0.22, c)
      const now = Math.atan2(-(b.z - a.z), b.x - a.x), next = Math.atan2(-(c.z - b.z), c.x - b.x), turn = Math.atan2(Math.sin(next - now), Math.cos(next - now)); lean += (turn - lean) * Math.min(1, dt * 2)
      object.position.copy(a); object.rotation.set(-lean * 0.45, now, Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) * 0.8, 'YXZ'); bend.value = lean * 0.42
    },
  }
}
