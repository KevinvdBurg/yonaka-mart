// What the set pieces share: painted shapes, lamplight, drawn cards and soft shadows.
import * as THREE from 'three/webgpu'
import { float, mx_noise_float, smoothstep, texture, uv, vec3, vec4, vertexColor } from 'three/tsl'
import { cameraPlace, normalPlace, positionPlace } from '../../engine/frame'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inkOutline } from '../../engine/ink'
import type { State } from '../story/engine'

export type V3 = [number, number, number]
export type Piece = {
  object: THREE.Object3D
  /** Where to look, in the piece's own space. */
  look: V3
  /** Small things pop in; big ones are simply there. */
  small?: boolean
  /** Two names can share one piece, such as a door that is shut or open. */
  mode?(name: string, instant: boolean, s: State): void
  /** calm: movement is switched down in the settings. */ update?(dt: number, t: number, calm?: boolean): void
}
export const noise = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v) }

/** Paint a shape in one colour with small hand-mixed differences, and drop what merging cannot use. */
export function paint(g: THREE.BufferGeometry, colour: string | ((x: number, y: number, z: number, i: number) => THREE.Color), wear = 0.07) {
  const out = g.index ? g.toNonIndexed() : g, p = out.attributes.position!, c = new Float32Array(p.count * 3), base = typeof colour === 'string' ? new THREE.Color(colour) : null, tone = new THREE.Color()
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); (base ? tone.copy(base).multiplyScalar(1 + wear * (Math.sin(x * 31 + y * 17) + Math.sin(z * 27 - y * 23))) : tone.copy((colour as (x: number, y: number, z: number, i: number) => THREE.Color)(x, y, z, i))).toArray(c, i * 3) }
  out.setAttribute('color', new THREE.BufferAttribute(c, 3)); out.deleteAttribute('uv'); return out
}
const place = (g: THREE.BufferGeometry, at: V3, turn: V3 = [0, 0, 0]) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)))
export const box = (c: string, size: V3, at: V3, turn?: V3) => paint(place(new THREE.BoxGeometry(...size, 2, 2, 2), at, turn), c)
export const tube = (c: string, r: number, h: number, at: V3, turn?: V3, top = r, seg = 12) => paint(place(new THREE.CylinderGeometry(top, r, h, seg), at, turn), c)
export const turned = (c: string, points: [number, number][], at: V3, turn?: V3, seg = 18) => paint(place(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg), at, turn), c)
export const line = (c: string, points: V3[], r: number, seg = 24) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, r, 5), c)
export const join = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!

/** Gouache under real lamps: warm where they reach, blue where they do not. Lamp places are in world metres. */
export type Lamp = { at: THREE.Vector3; colour: [number, number, number]; reach: number; level?: any }
export function lampLight(lamps: Lamp[], ambient: any = vec3(0.16, 0.2, 0.33), n: any = normalPlace.normalize()) {
  const dab = mx_noise_float(positionPlace.mul(26)).mul(0.6).add(mx_noise_float(positionPlace.mul(70)).mul(0.25))
  let l: any = vec3(ambient).mul(n.y.mul(0.25).add(0.8))
  for (const lamp of lamps) {
    const d = vec3(lamp.at.x, lamp.at.y, lamp.at.z).sub(positionPlace), r = d.length()
    l = l.add(vec3(...lamp.colour).mul(smoothstep(-0.45, 0.75, n.dot(d.div(r)).add(dab.mul(0.3)))).mul(float(1).div(r.div(lamp.reach).pow(2).add(1))).mul(lamp.level ?? 1))
  }
  return l.mul(dab.mul(0.16).add(1))
}
export function lampMaterial(light: any, base: any = vertexColor().rgb) { const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = base.mul(light); return m }
export function mesh(g: THREE.BufferGeometry, m: THREE.Material, ink = 0) { const o = new THREE.Mesh(g, m); if (ink) inkOutline(o, ink); return o }

const fonts = () => Promise.all([['400 90px Sign', '夜あ'], ['400 90px Brush', '夜あ'], ['700 40px Maru', 'あA']].map(([f, s]) => document.fonts.load(f!, s!))).catch(() => {})
/** Something drawn by hand on a small canvas. Drawn again once the lettering has loaded. */
export function drawn(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, data = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!, t = new THREE.CanvasTexture(c)
  t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8
  const go = () => { x.reset?.(); x.clearRect(0, 0, w, h); draw(x); t.needsUpdate = true }
  go(); void fonts().then(go); return Object.assign(t, { redraw: go })
}
export const down = (x: CanvasRenderingContext2D, text: string, X: number, Y: number, step: number) => { [...text].forEach((ch, i) => x.fillText(ch, X, Y + i * step)) }
/** Paper with fibres and foxed edges. */
export function paper(x: CanvasRenderingContext2D, w: number, h: number, tone = '#efdfba') {
  x.fillStyle = tone; x.fillRect(0, 0, w, h)
  for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? '#8a5a2c12' : '#fff6da22'; x.beginPath(); x.ellipse(noise(i) * w, noise(i + 40) * h, 4 + 46 * noise(i + 9), 2 + 10 * noise(i + 3), noise(i + 5) * 3, 0, 7); x.fill() }
  const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72); g.addColorStop(0, '#0000'); g.addColorStop(1, '#6a3a1c55'); x.fillStyle = g; x.fillRect(0, 0, w, h)
}
/** Draw a shape as a shadow with a soft edge. Works where canvas filters do not. */
export function soft(x: CanvasRenderingContext2D, colour: string, blur: number, shape: (x: CanvasRenderingContext2D) => void) {
  const far = 6000; x.save(); x.globalCompositeOperation = 'lighter'; x.shadowColor = colour; x.shadowBlur = blur; x.shadowOffsetX = far; x.translate(-far, 0); x.fillStyle = x.strokeStyle = colour; x.lineCap = x.lineJoin = 'round'; shape(x); x.restore()
}
/** A glow that only adds light. */
export function glow(colour: any) { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); m.colorNode = vec4(colour, 1); return m }
export const round = () => smoothstep(0.5, 0, uv().sub(0.5).length())
export const picture = (t: THREE.Texture, light: any = 1) => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, alphaTest: 0.4 }); const p = texture(t); m.colorNode = p.rgb.mul(light); m.opacityNode = p.a; return m }
export const nearness = () => cameraPlace.sub(positionPlace).length()

/** One feather lying flat, tip toward +x, a little curled. */
export function featherShape(long = 0.16) {
  const n = 12, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color()
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = 0.17 * long * Math.sin(Math.PI * Math.min(1, u * 1.05) ** 0.75) * (u < 0.16 ? u * 4 : 1) + 0.004 * long, y = 0.2 * long * (u - 0.45) ** 2 + 0.004, bend = 0.1 * long * Math.sin(u * 2.6)
    for (const s of [-1, 0, 1]) { pos.push((u - 0.5) * long, y + (s ? 0.03 * long : 0), bend + s * w * (s > 0 ? 1.15 : 0.85)); c.set(s ? '#f2f0ea' : '#b9ae9c').multiplyScalar(s && i % 3 === 1 ? 0.9 : 1).toArray(col, col.length) }
    if (i < n) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
}
