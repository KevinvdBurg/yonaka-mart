// Betobeto-san, night 6: a pair of old wooden sandals that walks by itself, its wet prints, and by candlelight the faint outline
// of who stands in them. Never a full character. Everything here is in the coordinates of the place the player is in.
import * as THREE from 'three/webgpu'
import { attribute, float, mix, mx_noise_float, screenUV, smoothstep, texture, uniform, uv, vec2, vec3, vec4, viewportTexture } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { across, frames, turnBetween } from '../engine/frame'
import type { Place } from './contracts'
import type { Player } from './player'
import { propSize, propTint, solid } from './props'
import { wareSpots, type Built } from './places'
import { shopFloor, wayTo } from './walk'

type V = THREE.Vector3
export type BetoWorld = {
  camera: THREE.PerspectiveCamera; player: Player; reduced: () => boolean
  here: () => Built | null; owned: () => readonly string[]
  /** Where the others in this place stand. */ others: () => V[]
  step: (at: V, gain: number) => void; sees: (spot: V) => boolean; moved: (o: THREE.Object3D) => void
}
type Line = { k: string; who?: string; text?: string }
type Told = { night: number; phase: string; fx?: string; facts: Record<string, unknown>; stats: Record<string, number> }

/** A towel or blanket for his feet is shaken out on the floor: wide enough to stand on. */
export const CLOTH_DOWN = [1.7, 0.55, 1.7] as const
const APART = 0.095
const smooth = (u: number) => u * u * (3 - 2 * u)
const flat = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z)
const headingTo = (from: V, to: V) => Math.atan2(to.x - from.x, to.z - from.z)
const beside = (at: V, a: number, side: number, out = new THREE.Vector3()) => out.set(at.x + Math.cos(a) * side * APART, at.y, at.z - Math.sin(a) * side * APART)

// ---- the sandals ----------------------------------------------------------------------------------------------
/** One geta: a worn plank, two teeth, a cloth thong in faded red. Toes to +z, the teeth stand on y = 0. `side`: 1 left, -1 right. */
function geta(side: number) {
  const parts: THREE.BufferGeometry[] = [], c = new THREE.Color(), wood = new THREE.Color('#b9784a'), dark = new THREE.Color('#633a28'), worn = new THREE.Color('#452519'), pale = new THREE.Color('#dda66e')
  const noise = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5; return v - Math.floor(v) }
  const add = (g: THREE.BufferGeometry, tone: (x: number, y: number, z: number, up: number) => THREE.Color) => {
    g.computeVertexNormals(); const p = g.attributes.position!, n = g.attributes.normal!, col = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) tone(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)).toArray(col, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); parts.push(g.index ? g.toNonIndexed() : g)
  }
  // the plank: rounded at both ends, a little hollow where an old foot has been
  const L = 0.27, W = 0.122, H = 0.034, plank = new THREE.BoxGeometry(W, H, L, 6, 1, 16), p = plank.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (2 * z) / L, round = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 4)), 0.5) * 0.7 + 0.3
    p.setXYZ(i, x * round * (1 + 0.05 * u), y + 0.062 - (y > 0 ? 0.003 * Math.max(0, 1 - u * u) : 0), z)
  }
  add(plank, (x, y, z, up) => {
    const grain = Math.sin(x * 340 + Math.sin(z * 31) * 1.7) * 0.5 + 0.5
    c.copy(wood).lerp(dark, grain * 0.32 + (up < 0.5 ? 0.4 : 0))
    if (up > 0.5) { // heel and ball have rubbed it dark, the rim is pale
      const foot = Math.max(1 - Math.hypot(x / 0.036, (z + 0.07) / 0.042), 1 - Math.hypot(x / 0.042, (z - 0.035) / 0.056)); if (foot > 0) c.lerp(worn, Math.min(1, foot * 1.6) * 0.8)
      else if (Math.abs(x) > 0.045 || Math.abs(z) > 0.11) c.lerp(pale, 0.45)
    }
    return c.multiplyScalar(0.93 + 0.14 * noise(x * 900 + z * 370 + y * 50))
  })
  for (const z of [-0.062, 0.062]) add(new THREE.BoxGeometry(0.112, 0.048, 0.026, 3, 1, 1).translate(0, 0.024, z), (x, y) => c.copy(dark).lerp(wood, y * 8).multiplyScalar(0.85 + 0.2 * Math.sin(x * 300)))
  // the thong: from the toe post back to both edges, a soft arch over the instep
  const top = 0.078, post = new THREE.Vector3(side * -0.006, top, 0.074)
  for (const edge of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([post.clone().setY(top + 0.022), new THREE.Vector3(edge * 0.026, top + 0.036, 0.034), new THREE.Vector3(edge * 0.046, top + 0.022, -0.012), new THREE.Vector3(edge * 0.05, top - 0.008, -0.038)])
    add(new THREE.TubeGeometry(path, 10, 0.0092, 6), (x, _y, z) => c.set('#b0453b').multiplyScalar(0.86 + 0.24 * noise(x * 800 + z * 500)))
  }
  add(new THREE.CylinderGeometry(0.008, 0.01, 0.028, 8).translate(post.x, top + 0.01, post.z), () => c.set('#8e3730'))
  add(new THREE.SphereGeometry(0.012, 8, 6).translate(post.x, top + 0.024, post.z), () => c.set('#c25a48'))
  const mesh = solid(mergeGeometries(parts)!, 0.0024); mesh.name = 'beto_geta'
  return mesh
}

/** A soft dark patch under a sandal, so it stands on the floor and does not float. */
function shadow() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  m.colorNode = vec3(0.004, 0.003, 0.006); m.opacityNode = smoothstep(1, 0.25, uv().sub(0.5).mul(2).length()).mul(0.6)
  const o = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.36).rotateX(-Math.PI / 2), m); o.renderOrder = 1; return o
}

/** A wet print of a sandal: the two teeth, and a breath of the plank between. */
function printMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const q = uv().sub(0.5).mul(vec2(0.15, 0.3)), crumb = mx_noise_float(vec3(q.mul(90), 2)).mul(0.005)
  const box = (z: number, w: number, h: number, r: number) => { const d = q.sub(vec2(0, z)).abs().sub(vec2(w, h).sub(r)); return d.max(0).length().add(d.x.max(d.y).min(0)).sub(r) }
  const teeth = box(0.062, 0.056, 0.015, 0.005).min(box(-0.062, 0.056, 0.015, 0.005)), plank = box(0, 0.06, 0.133, 0.055)
  // water darkens what it lies on, and catches a little light along the edges of what pressed it
  const body = smoothstep(0.008, -0.008, plank.add(crumb.mul(2))), bars = smoothstep(0.004, -0.004, teeth.add(crumb))
  const glint = smoothstep(0.004, 0.0, teeth.add(crumb).abs()).max(smoothstep(0.005, 0.0, plank.add(crumb.mul(2)).abs())).mul(smoothstep(-0.05, 0.35, mx_noise_float(vec3(q.mul(38), 5))))
  const worn = smoothstep(-0.5, 0.35, mx_noise_float(vec3(q.mul(30), 9))).mul(0.3).add(0.7)
  m.colorNode = mix(mix(vec3(0.014, 0.028, 0.042), vec3(0.13, 0.21, 0.28), bars), vec3(0.55, 0.7, 0.78), glint).mul(propTint)
  m.opacityNode = body.mul(0.42).max(bars.mul(0.68)).max(glint.mul(0.8)).mul(worn).mul(attribute('fade', 'float'))
  return m
}

// ---- who stands in them ---------------------------------------------------------------------------------------
const WIDE = 1.1, TALL = 1.75, RAISED = 0.1
/** The outline of an old traveller, stooped, in a loose coat under a wide sedge hat. Red: the shape. Green: the same, blurred. */
function traveller() {
  const w = 256, h = 416, c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')!, X = (m: number) => (m / WIDE + 0.5) * w, Y = (m: number) => h - ((m - RAISED) / TALL) * h
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'
  const shape = (start: [number, number], curves: number[][]) => { g.beginPath(); g.moveTo(X(start[0]), Y(start[1])); for (const [a, b, c2, d, e, f] of curves) g.bezierCurveTo(X(a!), Y(b!), X(c2!), Y(d!), X(e!), Y(f!)); g.closePath(); g.fill() }
  // the coat: sloping old shoulders well under the hat, wide sleeves, an uneven hem
  shape([-0.07, 1.3], [[-0.15, 1.26, -0.26, 1.23, -0.3, 1.11], [-0.35, 0.99, -0.43, 0.88, -0.41, 0.72], [-0.38, 0.68, -0.33, 0.69, -0.29, 0.74], [-0.29, 0.58, -0.33, 0.45, -0.34, 0.27],
    [-0.22, 0.31, -0.12, 0.22, 0, 0.27], [0.12, 0.3, 0.22, 0.23, 0.32, 0.3], [0.3, 0.5, 0.27, 0.6, 0.28, 0.74], [0.32, 0.7, 0.37, 0.7, 0.4, 0.74], [0.42, 0.89, 0.34, 1.0, 0.29, 1.11], [0.25, 1.22, 0.16, 1.27, 0.07, 1.3]])
  g.beginPath(); g.ellipse(X(0.01), Y(1.34), 0.075 / WIDE * w, 0.1 / TALL * h, 0, 0, 7); g.fill()
  // a bundle on the back shows past one shoulder
  g.beginPath(); g.ellipse(X(-0.27), Y(1.13), 0.12 / WIDE * w, 0.13 / TALL * h, -0.4, 0, 7); g.fill()
  // the sedge hat: a low pointed cone, far wider than the head, a little askew
  g.save(); g.translate(X(0.02), Y(1.43)); g.rotate(0.09); g.translate(-X(0), -Y(1.43))
  shape([-0.36, 1.38], [[-0.24, 1.45, -0.1, 1.56, 0, 1.64], [0.1, 1.56, 0.24, 1.45, 0.36, 1.38], [0.2, 1.41, -0.2, 1.41, -0.36, 1.38]]); g.restore()
  const px = g.getImageData(0, 0, w, h).data, sharp = new Float32Array(w * h); for (let i = 0; i < w * h; i++) sharp[i] = px[i * 4]! / 255
  const blur = (src: Float32Array, r: number) => {
    let a = src.slice(), b = new Float32Array(w * h)
    for (let pass = 0; pass < 2; pass++) for (const [n, m, dn, dm] of [[w, h, 1, w], [h, w, w, 1]] as const) {
      for (let j = 0; j < m; j++) { let sum = 0; const o = j * dm; for (let i = -r; i <= r; i++) sum += a[o + Math.min(n - 1, Math.max(0, i)) * dn]!; for (let i = 0; i < n; i++) { b[o + i * dn] = sum / (2 * r + 1); sum += a[o + Math.min(n - 1, i + r + 1) * dn]! - a[o + Math.max(0, i - r) * dn]! } }
      ;[a, b] = [b, a]
    }
    return a
  }
  const soft = blur(sharp, 7), data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = ((h - 1 - y) * w + x) * 4; data[o] = sharp[i]! * 255; data[o + 1] = soft[i]! * 255; data[o + 3] = 255 }
  const t = new THREE.DataTexture(data, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
}
function outline() {
  const tex = traveller(), strength = uniform(0), flame = uniform(new THREE.Vector2(1, 0)), stir = uniform(0)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
  const at = uv(), e = vec2(5 / 256, 5 / 416), tap = (x: number, y: number) => texture(tex, at.add(e.mul(vec2(x, y)))).g
  // the edge wavers like air over a flame
  const wob = vec2(mx_noise_float(vec3(at.mul(vec2(7, 12)), stir)), mx_noise_float(vec3(at.mul(vec2(7, 12)), stir.add(7))))
  const here = texture(tex, at.add(wob.mul(0.008))), inside = here.r, deep = here.g
  const slope = vec2(tap(1, 0).sub(tap(-1, 0)), tap(0, 1).sub(tap(0, -1))), out = slope.negate().div(slope.length().add(1e-4))
  const edge = inside.mul(smoothstep(0.98, 0.52, deep))
  const lit = smoothstep(-0.15, 0.85, out.dot(flame))
  // dry brush: it is not there all the way round
  const broken = smoothstep(-0.55, 0.35, mx_noise_float(vec3(at.mul(vec2(9, 16)), stir.mul(0.4).add(3))))
  const rim = edge.mul(lit.mul(0.8).add(0.2)).mul(broken.mul(0.55).add(0.45)).mul(smoothstep(0.02, 0.3, at.y))
  // nothing bends at the hem: on a chequered floor it would show as a torn edge
  const down = smoothstep(0.08, 0.34, at.y), bend = out.mul(edge).mul(0.011).add(wob.mul(inside).mul(0.0045)).mul(strength.min(1)).mul(down)
  const behind = viewportTexture(), tx = behind.value as THREE.Texture; tx.type = THREE.HalfFloatType; tx.name = 'beto' /* as the picture it copies */; tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = false
  const seen = behind.sample(screenUV.add(bend)).rgb
  m.colorNode = vec4(seen.mul(float(1).add(inside.mul(strength).mul(0.045).mul(down))).add(vec3(1, 0.52, 0.17).mul(rim.mul(0.17).add(inside.mul(0.005)).mul(strength).mul(smoothstep(0.02, 0.3, at.y)))), 1)
  m.opacityNode = smoothstep(0.02, 0.2, deep).mul(down)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, TALL).translate(0, TALL / 2 + RAISED, 0), m); mesh.name = 'beto_outline'; mesh.renderOrder = 8; mesh.visible = false
  return { mesh, strength, flame, stir }
}
/** The candle on the counter (wonder/moments/candle.ts), and the lanterns that burn outside (cast/shade.ts). */
const CANDLE = new THREE.Vector3(0.56, 1.15, -1.44)
const LANTERNS: Partial<Record<Place, [number, number, number][]>> = {
  street: [[-4.3, 2.3, 3.8], [-2.35, 2.3, 3.8], [2.35, 2.3, 3.8], [4.3, 2.3, 3.8]], bridge: [[-1.62, 1.05, 3.05], [1.55, 1.05, 3.35]], hill: [[5.2, 1.9, 0.6], [4.1, 1.8, -0.2]],
}

// ---- him ------------------------------------------------------------------------------------------------------
type Foot = { side: 1 | -1; object: THREE.Group; tilt: THREE.Group; shade: THREE.Mesh; at: V; yaw: number; from: V; to: V; yawFrom: number; yawTo: number; u: number; dur: number; print: boolean }
type Act = { kind: 'toe' | 'heel' | 'shift' | 'turn' | 'hop' | 'shy'; foot: number; u: number; dur: number }

export function createBeto(w: BetoWorld) {
  const root = new THREE.Group(); root.name = 'beto'; root.visible = false
  const feet: Foot[] = ([1, -1] as const).map((side) => {
    const object = new THREE.Group(), tilt = new THREE.Group(), shade = shadow(); object.name = 'beto_sandal_' + (side > 0 ? 'l' : 'r'); tilt.add(geta(side)); object.add(tilt); root.add(object, shade)
    return { side, object, tilt, shade, at: new THREE.Vector3(), yaw: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), yawFrom: 0, yawTo: 0, u: 1, dur: 0.3, print: false }
  })
  const ghost = outline(); root.add(ghost.mesh)
  const wet = printMaterial(), prints = Array.from({ length: 14 }, () => {
    const g = new THREE.PlaneGeometry(0.15, 0.3).rotateX(-Math.PI / 2); g.setAttribute('fade', new THREE.BufferAttribute(new Float32Array(4), 1))
    const o = new THREE.Mesh(g, wet); o.name = 'beto_print'; o.visible = false; o.renderOrder = 1; o.userData.strength = 1; return o
  })
  let printed = 0, place: Place | null = null, there = false, heard = 0, paler = false
  /** A walk that is under way: the line to follow, how far the pair has come, and the way the toes point at the end. */
  let walk: { line: V[]; s: number; long: number; end: number; pace: number; next: number } | null = null
  let trail: V[] = [], still = 0, frozen = false, said = '', acts: Act[] = [], rest = 1, shy = 0, onTowel = 0, checked = 0, off: V | null = null
  const lastPlayer = new THREE.Vector3()

  const centre = (out = new THREE.Vector3()) => out.copy(feet[0]!.at).add(feet[1]!.at).multiplyScalar(0.5)
  const eye = () => w.camera.position
  const floorAt = (x: number, z: number) => { const g = w.here()?.ground; return (g?.height?.(x, z) ?? 0) + (g?.lies?.(x, z) ?? 0) }
  const onFloor = (x: number, z: number) => new THREE.Vector3(x, floorAt(x, z), z)
  const meNow = () => w.player.seat ?? w.player.pos

  // ---- where may he stand? --------------------------------------------------------------------------------
  /** Does the straight line on the floor run through a piece of furniture? */
  function through(a: V, b: V, margin = 0) {
    const g = w.here()!.ground
    for (let i = 1; i < 24; i++) { const x = a.x + ((b.x - a.x) * i) / 24, z = a.z + ((b.z - a.z) * i) / 24; if (g.solid.some((s) => x > s[0] - margin && x < s[2] + margin && z > s[1] - margin && z < s[3] + margin)) return true }
    return false
  }
  function onRug(x: number, z: number) {
    if (w.here()!.id !== 'shop' || !w.owned().includes('rug')) return false
    const s = propSize('buy_rug'), [[rx, , rz], turn] = wareSpots.rug!, across = Math.abs(Math.sin(turn)) > 0.5, hx = (across ? s.z : s.x) / 2 + 0.16, hz = (across ? s.x : s.z) / 2 + 0.16
    return Math.abs(x - rx) < hx && Math.abs(z - rz) < hz
  }
  /** The crate of bottles, the umbrella stand, the plant and the cat: the player may brush past them, a sandal may not stand in them. */
  const clutter = (x: number, z: number) => w.here()!.id === 'shop' && [...shopFloor.low, ...shopFloor.slim].some((s) => x > s[0] - 0.16 && x < s[2] + 0.16 && z > s[1] - 0.16 && z < s[3] + 0.16)
  const free = (x: number, z: number) => w.player.fits(x, z) && !onRug(x, z) && !clutter(x, z) && !w.others().some((o) => Math.hypot(o.x - x, o.z - z) < 0.65) && Math.abs(floorAt(x, z) - w.player.level) < 0.55
  /** Somebody between the player and this spot? */
  const covered = (x: number, z: number) => {
    const p = meNow(), dx = x - p.x, dz = z - p.z, d2 = dx * dx + dz * dz || 1
    return w.others().some((o) => { const u = ((o.x - p.x) * dx + (o.z - p.z) * dz) / d2; return u > 0.1 && u < 1.05 && Math.hypot(o.x - p.x - dx * u, o.z - p.z - dz * u) < 0.5 })
  }
  /** A spot 1.6 to 2 m before the player, as near to where they look as the floor allows. */
  function before(): V {
    const p = meNow(), yaw = w.player.yaw, P = new THREE.Vector3(p.x, w.player.level, p.z)
    for (const ds of [[1.75, 1.9, 1.62, 2], [1.45, 1.3, 2.2], [1.1, 0.95]]) for (const turn of [0, 0.22, -0.22, 0.45, -0.45, 0.75, -0.75, 1.1, -1.1, 1.55, -1.55, 2.1, -2.1, 2.65, -2.65, Math.PI]) for (const d of ds) {
      const a = yaw + turn, x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d, spot = onFloor(x, z), h = headingTo(spot, P)
      if (!free(x, z) || [1, -1].some((s) => { const q = beside(spot, h, s); return !free(q.x, q.z) }) || through(P, spot, 0.06) || covered(x, z) || !w.sees(spot.clone().setY(spot.y + 0.08))) continue
      return spot
    }
    return onFloor(p.x + Math.sin(yaw) * 0.9, p.z + Math.cos(yaw) * 0.9)
  }
  /** The nearest free spot to one he has, when somebody comes to stand there. */
  function aside(from: V): V {
    for (const r of [0.5, 0.75, 1, 1.35, 1.7]) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = from.x + Math.sin(a) * r, z = from.z + Math.cos(a) * r
      if (free(x, z) && !through(from, onFloor(x, z)) && flat(onFloor(x, z), meNow()) > 0.8) return onFloor(x, z)
    }
    return from.clone()
  }
  /** A way on foot from one spot to another, round the furniture and not through the player. */
  function way(a: V, b: V): V[] {
    const line = [a.clone()]
    if (w.here()!.id === 'shop' && through(a, b)) for (const [x, z] of wayTo([a.x, a.z], [b.x, b.z], w.owned())) line.push(onFloor(x, z))
    else line.push(b.clone())
    const p = meNow()
    for (let i = 1; i < line.length; i++) {
      const u = line[i - 1]!, v = line[i]!, dx = v.x - u.x, dz = v.z - u.z, d2 = dx * dx + dz * dz; if (!d2) continue
      const t = Math.max(0, Math.min(1, ((p.x - u.x) * dx + (p.z - u.z) * dz) / d2)), cx = u.x + dx * t, cz = u.z + dz * t, near = Math.hypot(cx - p.x, cz - p.z)
      if (near < 0.55 && t > 0.05 && t < 0.95) { const nx = near > 0.01 ? (cx - p.x) / near : -dz / Math.sqrt(d2), nz = near > 0.01 ? (cz - p.z) / near : dx / Math.sqrt(d2); for (const s of [1, -1]) { const x = p.x + nx * s * 0.75, z = p.z + nz * s * 0.75; if (w.player.fits(x, z)) { line.splice(i++, 0, onFloor(x, z)); break } } }
    }
    return line
  }
  /** Round the player at arm's length and more, from out of sight to the spot. */
  function round(spot: V): V[] | null {
    const p = meNow(), d = flat(spot, p), end = Math.atan2(spot.x - p.x, spot.z - p.z)
    for (const sweep of [1.35, -1.35, 1.7, -1.7, 0.9, -0.9]) {
      const line: V[] = []
      for (let i = 0; i <= 10; i++) { const a = end + sweep * (1 - i / 10), r = Math.min(d, 1.6) + (d - Math.min(d, 1.6)) * (i / 10), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!w.player.fits(x, z)) break; line.push(onFloor(x, z)) }
      if (line.length === 11) return line
    }
    return null
  }

  // ---- steps ----------------------------------------------------------------------------------------------
  function step(f: Foot, to: V, yaw: number, dur: number, print = true) {
    f.from.copy(f.at); f.to.copy(to); f.yawFrom = f.yaw; f.yawTo = f.yaw + Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)); f.u = 0; f.dur = dur; f.print = print
  }
  const busy = () => feet.some((f) => f.u < 1)
  /** Side by side, toes this way, at once. */
  function put(at: V, yaw: number) { walk = null; for (const f of feet) { beside(at, yaw, f.side, f.at); f.yaw = yaw; f.u = 1 } }
  function along(line: V[], s: number, out = new THREE.Vector3()) {
    for (let i = 1; i < line.length; i++) { const d = flat(line[i - 1]!, line[i]!); if (s <= d || i === line.length - 1) return { at: out.lerpVectors(line[i - 1]!, line[i]!, d ? Math.min(1, s / d) : 1), a: headingTo(line[i - 1]!, line[i]!) }; s -= d }
    return { at: out.copy(line[0]!), a: 0 }
  }
  function go(line: V[], end: number, pace = 0.2) {
    let long = 0; for (let i = 1; i < line.length; i++) long += flat(line[i - 1]!, line[i]!)
    walk = { line, s: 0, long, end, pace: Math.max(0.11, Math.min(pace, 2.4 / Math.max(1, long / 0.38))), next: 0 }; acts = []; onTowel = 0; off = null
  }
  function walking() {
    if (!walk || busy()) return
    if (walk.s >= walk.long) { // the other foot comes up beside the first
      const last = walk.line.at(-1)!, f = feet.find((f) => flat(f.at, beside(last, walk!.end, f.side)) > 0.02 || Math.abs(Math.atan2(Math.sin(f.yaw - walk!.end), Math.cos(f.yaw - walk!.end))) > 0.05)
      if (f) step(f, beside(last, walk.end, f.side), walk.end, walk.pace, false); else walk = null
      return
    }
    walk.s = Math.min(walk.long, walk.s + 0.38); const { at, a } = along(walk.line, walk.s), f = feet[walk.next++ % 2]!
    step(f, beside(onFloor(at.x, at.z), a, f.side), walk.s >= walk.long ? walk.end : a, walk.pace)
  }
  function print(f: Foot) {
    const o = prints[printed++ % prints.length]!; frames[place!].group.add(o); o.position.set(f.to.x, floorAt(f.to.x, f.to.z) + 0.02, f.to.z); o.rotation.y = f.yawTo; o.userData.strength = paler ? 0.42 : 1; o.visible = true; w.moved(o)
    prints.forEach((p, i) => { const age = (printed - 1 - i + prints.length) % prints.length, a = p.geometry.attributes.fade as THREE.BufferAttribute; for (let k = 0; k < 4; k++) a.setX(k, (1 - age / prints.length) * p.userData.strength * 0.92); a.needsUpdate = true }) // the oldest have nearly dried
  }

  // ---- being there ----------------------------------------------------------------------------------------
  function enter() { const h = w.here()!; place = h.id; frames[place].group.add(root); w.moved(root); root.visible = there = true }
  function reset() { there = false; root.visible = false; walk = null; trail = []; acts = []; heard = 0; onTowel = 0; off = null; said = ''; frozen = false; for (const o of prints) o.visible = false; place = null }
  /** The player is in another place: the same spots, told in its coordinates. */
  function move(to: Place) {
    const from = place!, turn = turnBetween(to, from), conv = (v: V) => across(from, to, v)
    for (const f of feet) { conv(f.at); conv(f.from); conv(f.to); f.yaw += turn; f.yawFrom += turn; f.yawTo += turn }
    for (const v of trail) conv(v); if (walk) { for (const v of walk.line) conv(v); walk.end += turn } if (off) conv(off); conv(lastPlayer)
    place = to; frames[to].group.add(root); w.moved(root)
  }
  /** He comes before the player: at the first time round from behind, later by the shortest way. */
  function come(): V {
    const P = () => { const p = meNow(); return new THREE.Vector3(p.x, w.player.level, p.z) }
    const fine = () => {
      if (!there) return false
      const at = walk ? walk.line.at(-1)! : centre(), d = flat(at, meNow()), turn = headingTo(P(), at) - (w.player.yaw + Math.PI)
      return d > 1.55 && d < 2.1 && Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.5 && !through(P(), at) && !covered(at.x, at.z) && w.sees(at.clone().setY(at.y + 0.08))
    }
    frozen = false; trail = []
    if (fine()) { const at = walk ? walk.line.at(-1)! : centre(); if (!walk && !onTowel) { const h = headingTo(at, P()); if (Math.abs(Math.atan2(Math.sin(h - feet[0]!.yaw), Math.cos(h - feet[0]!.yaw))) > 0.3) go([at.clone(), at.clone()], h) } return at.clone() }
    const spot = before(), end = headingTo(spot, P())
    if (!there) {
      enter(); const line = heard ? round(spot) : null
      if (line) { put(line[0]!, headingTo(line[0]!, line[1]!)); go(line, end, 0.24) } else put(spot, end)
    } else {
      const from = centre()
      if (flat(from, meNow()) > 3.6 || Math.abs(from.y - spot.y) > 0.6) { // far off: he was never far behind
        const side = [1.2, -1.2, 2.2, -2.2].map((a) => { const h = w.player.yaw + a; return onFloor(meNow().x - Math.sin(h) * 1.6, meNow().z - Math.cos(h) * 1.6) }).find((v) => free(v.x, v.z) && !through(v, spot))
        if (side) { put(side, headingTo(side, spot)); go([side, spot], end) } else put(spot, end)
      } else go(way(from, spot), end)
    }
    return spot
  }
  /** Where the player looks when he speaks: between the sandals and where a face would be. `box` is where the text box starts, 0 at the top of the window and 1 at the bottom: the sandals stay above it. */
  function glance(box = 1): V | null {
    if (!w.here()) return null
    return look(come(), box)
  }
  /** The same for the next line, without his coming anywhere: he may stand on your towel. Close by the sandals are larger and need more room. */
  function again(box: number): V | null {
    if (!there || !w.here()) return null
    return look(walk ? walk.line.at(-1)! : feet.reduce((sum, f) => sum.add(f.u < 1 ? f.to : f.at), new THREE.Vector3()).multiplyScalar(0.5), box)
  }
  function look(at: V, box: number): V {
    const e = eye(), d = Math.hypot(at.x - e.x, at.z - e.z), low = Math.atan2(at.y + 0.05 - e.y, d), up = low + Math.atan(Math.min(0.37, box * 2 - 1 - 0.22 * Math.max(1, 1.75 / Math.max(d, 0.5))) * Math.tan((w.camera.fov * Math.PI) / 360)), a = Math.atan2(at.x - e.x, at.z - e.z)
    return new THREE.Vector3(e.x + Math.sin(a) * d, e.y + Math.tan(up) * d, e.z + Math.cos(a) * d)
  }

  // ---- what you gave him ----------------------------------------------------------------------------------
  /** Where the towel or the soap comes down: beside the sandals. */
  function gift(name: string): V {
    if (!there || flat(centre(), meNow()) > 2.6 || through(new THREE.Vector3(meNow().x, 0, meNow().z), centre())) come()
    const at = (walk ? walk.line.at(-1)! : centre()).clone(), h = headingTo(at, new THREE.Vector3(meNow().x, at.y, meNow().z))
    let spot: V | null = null
    for (const turn of [1.57, -1.57, 0.8, -0.8, 2.35, -2.35, 0, 3.14]) for (const d of [0.42, 0.55, 0.34]) {
      const x = at.x + Math.sin(h + turn) * d, z = at.z + Math.cos(h + turn) * d, v = onFloor(x, z)
      if (spot || ![1, -1].every((s) => { const q = beside(v, h, s * 1.3); return free(q.x, q.z) }) || through(at, v, 0.2) || through(new THREE.Vector3(meNow().x, at.y, meNow().z), v, 0.1) || covered(v.x, v.z) || !w.sees(v.clone().setY(v.y + 0.08))) continue
      spot = v
    }
    spot ??= at.clone()
    if (/towel|blanket/.test(name)) { // he steps up on to it
      walk = null; acts = []; off = at; onTowel = 6
      const top = spot.clone().setY(spot.y + propSize(name).y * CLOTH_DOWN[1] - 0.008)
      for (const f of feet) step(f, beside(top, h, f.side).setY(top.y), h, f.side > 0 ? 0.32 : 0.52, false)
    }
    return spot.clone().setY(spot.y + 0.01)
  }
  /** Is the player looking at him, or near him? */
  function near(ahead: V) {
    if (!there) return false
    const c = centre(), d = new THREE.Vector3()
    return [0.05, 0.45, 0.9, 1.4].some((y) => d.set(c.x, c.y + y, c.z).sub(eye()).angleTo(ahead) < 0.32)
  }
  const distance = () => centre().distanceTo(eye())

  // ---- every frame ----------------------------------------------------------------------------------------
  function idle(dt: number, talking: boolean, text: string) {
    if (text && text !== said) { // what he says, he shows with his feet
      said = text; if (/thank/i.test(text) && !w.reduced()) acts.push({ kind: 'hop', foot: 0, u: -0.25, dur: 0.42 })
      if (/kind\b|asked after|not certain|mouth|frightening/i.test(text)) shy = 4
    }
    shy = Math.max(0, shy - dt); rest -= dt
    if (rest > 0 || w.reduced() || walk || busy() || acts.length) return
    const r = Math.random()
    rest = talking ? 0.35 + r * 0.55 : 5 + r * 6
    const kind = !talking ? (r < 0.5 ? 'shift' : 'toe') : (['toe', 'heel', 'shift', 'toe', 'turn'] as const)[Math.floor(Math.random() * 5)]!
    const foot = Math.random() < 0.5 ? 0 : 1
    acts.push({ kind, foot, u: 0, dur: kind === 'shift' || kind === 'turn' ? 1.1 : 0.42 })
    if (kind === 'toe' && talking) acts.push({ kind, foot, u: -1, dur: 0.42 })
  }
  function draw(dt: number) {
    const hop = acts.find((a) => a.kind === 'hop'), calm = w.reduced()
    for (const [i, f] of feet.entries()) {
      let lift = 0, pitch = 0, roll = 0, turn = shy > 0 && f.u >= 1 ? -f.side * 0.36 * Math.min(1, shy * 2) * Math.min(1, (4 - shy) * 4) : 0, pivot = 0
      if (f.u < 1) {
        f.u = Math.min(1, f.u + dt / f.dur); const e = smooth(f.u)
        f.at.lerpVectors(f.from, f.to, e); f.yaw = f.yawFrom + (f.yawTo - f.yawFrom) * e; lift = Math.sin(Math.PI * f.u) * (calm ? 0.02 : 0.07); if (!calm) pitch = Math.sin(Math.PI * 2 * f.u) * 0.22
        if (f.u >= 1) { if (f.print) print(f); w.step(f.at.clone(), f.print ? 0.55 : 0.2) }
      }
      for (const a of acts) {
        if (a.u < 0 || (a.kind !== 'hop' && a.foot !== i)) continue
        const u = Math.min(1, a.u), bell = Math.sin(Math.PI * u)
        if (a.kind === 'toe') { pitch -= bell * 0.34; pivot = -0.125 } else if (a.kind === 'heel') { pitch += bell * 0.34; pivot = 0.125 } else if (a.kind === 'shift') roll += bell * 0.11 * f.side; else if (a.kind === 'turn') turn += bell * 0.3 * -f.side; else if (a.kind === 'hop') { lift += Math.sin(Math.PI * u) * 0.11; pitch += Math.sin(Math.PI * u) * 0.12 }
      }
      f.object.position.set(f.at.x, f.at.y + lift, f.at.z); f.object.rotation.set(0, f.yaw + turn, 0)
      f.tilt.position.set(0, 0, pivot); f.tilt.rotation.set(pitch, 0, roll); f.tilt.children[0]!.position.z = -pivot
      f.shade.position.set(f.at.x, f.at.y + 0.012, f.at.z); f.shade.rotation.y = f.yaw + turn; f.shade.scale.setScalar(1 - Math.min(0.5, lift * 4))
      w.moved(f.object)
    }
    for (const a of acts) { const was = a.u; a.u += dt / a.dur; if (a === hop && was < 1 && a.u >= 1) w.step(centre(), 0.4) }
    acts = acts.filter((a) => a.u < 1)
  }
  function light(t: number, s: Told) {
    const c = centre(), mid = new THREE.Vector3(c.x, c.y + 1, c.z), here = w.here()!.id
    let k = 0, from: V | null = null
    if (here === 'shop' && s.fx === 'candle') { k = 1 - THREE.MathUtils.smoothstep(mid.distanceTo(CANDLE), 1.6, 4); from = CANDLE }
    else for (const l of LANTERNS[here] ?? []) { const v = new THREE.Vector3(...l), here = 0.5 * (1 - THREE.MathUtils.smoothstep(Math.hypot(v.x - c.x, v.z - c.z), 1, 2.6)); if (here > k) { k = here; from = v } }
    const calm = w.reduced(); ghost.stir.value = calm ? 0 : t * 0.7
    ghost.strength.value = k * (calm ? 1 : 1 + 0.12 * Math.sin(t * 9) * Math.sin(t * 3.7)); ghost.mesh.visible = k > 0.02; ghost.mesh.userData.k = k
    if (!from) return
    const turn = Math.atan2(eye().x - c.x, eye().z - c.z), to = from.clone().sub(mid)
    ghost.mesh.position.copy(c); ghost.mesh.rotation.y = turn
    // what little is left of his back to the flame still catches it from one side
    const x = to.x * Math.cos(turn) - to.z * Math.sin(turn); ghost.flame.value.set(Math.sign(x || 1) * Math.max(0.55, Math.abs(x) / (to.length() || 1)), Math.max(-0.2, Math.min(0.6, to.y / (to.length() || 1)))).normalize()
    w.moved(ghost.mesh)
  }
  function follow(dt: number, waiting: boolean) {
    const p = w.player.pos, me = new THREE.Vector3(p.x, w.player.level, p.z), c = centre()
    const moved = flat(me, lastPlayer) > 0.01 * dt * 60; lastPlayer.copy(me); still = moved ? 0 : still + dt
    if (!trail.length || flat(trail.at(-1)!, me) > 0.12) { trail.push(me); if (trail.length > 60) trail.shift() }
    if (waiting) return
    if (flat(c, me) > 7) { const back = onFloor(p.x + Math.sin(w.player.yaw) * 2.4, p.z + Math.cos(w.player.yaw) * 2.4); put(w.player.fits(back.x, back.z) ? back : me, headingTo(back, me)); trail = [me]; return }
    const facing = new THREE.Vector3(-Math.sin(w.player.yaw), 0, -Math.cos(w.player.yaw)), to = c.clone().sub(me).setY(0), looked = to.length() < 6 && to.angleTo(facing) < 1.15
    if (looked) { // turned round: they stop at once, side by side
      if (!frozen) { frozen = true; walk = null; const h = headingTo(c, me); for (const f of feet) step(f, beside(onFloor(c.x, c.z), h, f.side), h, 0.09, false) }
      trail = [me]; return
    }
    frozen = false
    // the point on the player's own way that lies 2.4 m back
    let left = 2.4, goal: V | null = null
    for (let i = trail.length - 1; i > 0; i--) { const d = flat(trail[i]!, trail[i - 1]!); if (d >= left) { goal = new THREE.Vector3().lerpVectors(trail[i]!, trail[i - 1]!, left / d); break } left -= d }
    if (!goal || busy()) return
    const d = flat(c, goal), a = d > 0.05 ? headingTo(c, goal) : headingTo(c, me)
    if (d > 0.3) {
      walk = null
      const lead = Math.sin(a) * (feet[0]!.at.x - feet[1]!.at.x) + Math.cos(a) * (feet[0]!.at.z - feet[1]!.at.z), f = feet[lead > 0 ? 1 : 0]! // the one behind goes first
      const adv = Math.min(d, 0.45), far = Math.abs(lead) / 2 + adv; let x = c.x + Math.sin(a) * far, z = c.z + Math.cos(a) * far; if (!w.player.fits(x, z)) { x = goal.x; z = goal.z }
      step(f, beside(onFloor(x, z), a, f.side), a, d > 0.5 ? 0.14 : 0.24)
    } else if (still > 0.25) { const h = headingTo(c, me), f = feet.find((f) => flat(f.at, beside(onFloor(c.x, c.z), h, f.side)) > 0.06); if (f) step(f, beside(onFloor(c.x, c.z), h, f.side), h, 0.2, false) }
  }

  let spent = 0, ran = 0
  function update(dt: number, t: number, s: Told | null, on: boolean, line: Line) {
    const from = performance.now(); frame(dt, t, s, on, line); spent += performance.now() - from; ran++
  }
  let pinned = false
  function frame(dt: number, t: number, s: Told | null, on: boolean, line: Line) {
    if (pinned && on) return // the check counts one pose twice
    const here = w.here()
    if (!on || !s || !here) { if (there || heard) reset(); return }
    if (place && place !== here.id) move(here.id)
    paler = Object.keys(s.stats).some((k) => /^gave\.6\.beto\.(towel|blanket)$/.test(k))
    if (!s.facts.beto) { // not met yet: two steps at your back
      if (s.phase === 'two' && line.k === 'ask' && line.who === '_') {
        const was = heard; heard += dt
        for (const at of [0.25, 0.75]) if (was < at && heard >= at) w.step(new THREE.Vector3(w.player.pos.x + Math.sin(w.player.yaw) * 1.1, w.player.level, w.player.pos.z + Math.cos(w.player.yaw) * 1.1), 0.7)
      }
      return
    }
    if (!there) { // the first time he comes round into view. A saved game finds him standing
      if (heard && (line.k === 'say' || line.k === 'ask') && line.who === '_') return
      come()
    }
    const talking = (line.k === 'say' || line.k === 'ask') && line.who === 'beto', walkOut = s.phase === 'break' && (line.k === 'go' || line.k === 'use')
    if (walkOut) { onTowel = 0; off = null; follow(dt, false) } else { trail = [new THREE.Vector3(w.player.pos.x, w.player.level, w.player.pos.z)]; lastPlayer.copy(w.player.pos); frozen = false }
    if (onTowel > 0 && (onTowel -= dt) <= 0 && off) { const down = off; go([centre().setY(down.y), down], headingTo(down, new THREE.Vector3(meNow().x, down.y, meNow().z)), 0.3) }
    // somebody came to stand where he is
    if (!walkOut && !onTowel && (checked += dt) > 0.3) {
      checked = 0; const at = walk ? walk.line.at(-1)! : centre()
      if (w.others().some((o) => Math.hypot(o.x - at.x, o.z - at.z) < 0.55)) { const to = talking ? before() : aside(at); go(way(centre(), to), headingTo(to, new THREE.Vector3(meNow().x, to.y, meNow().z))) }
    }
    walking(); idle(dt, talking, talking ? line.text ?? '' : ''); draw(dt); light(t, s)
  }
  const api = { update, glance, again, gift, near, distance, reset }
  // for tools/game/beto-check.mjs: where the sandals are, and one of them painted flat to count its pixels
  if (import.meta.env.DEV) {
    const marker = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); marker.colorNode = vec3(8, 0, 8)
    const through = marker.clone(); through.depthTest = false; through.depthWrite = false
    ;(window as unknown as Record<string, unknown>).__beto = {
      state: () => ({ there, walking: !!walk || busy(), place, frozen, centre: centre().toArray(), feet: feet.map((f) => f.at.toArray()), outline: ghost.mesh.visible ? (ghost.mesh.userData.k as number) : 0, prints: printed, strength: prints.filter((p) => p.visible).map((p) => p.userData.strength as number), onTowel: onTowel > 0 }),
      /** Every corner of one sandal, in the world. */
      corners: (i: number) => { const g = feet[i]!.tilt.children[0] as THREE.Mesh, p = g.geometry.attributes.position!, v = new THREE.Vector3(); g.updateWorldMatrix(true, false); return Array.from({ length: p.count }, (_, k) => v.fromBufferAttribute(p, k).applyMatrix4(g.matrixWorld).toArray()) },
      /** 0 as it is, 1 flat where it is seen, 2 flat through everything, 3 gone. */
      mark: (i: number, how: number) => {
        pinned = how !== 0; const f = feet[i]!, g = f.tilt.children[0] as THREE.Mesh & { userData: { was?: THREE.Material } }; g.userData.was ??= g.material as THREE.Material
        g.material = how === 1 ? marker : how === 2 ? through : g.userData.was; g.renderOrder = how === 2 ? 99 : 0; for (const c of g.children) c.visible = how === 0; f.object.visible = how !== 3; f.shade.visible = how === 0
      },
      outlineOff: (off: boolean) => { ghost.mesh.layers.set(off ? 31 : 0) },
      triangles: () => { let n = 0; root.traverse((o) => { if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position!.count) / 3 }); return n + prints.length * 2 },
      /** Milliseconds a frame, on average since the last call. */
      cost: () => { const ms = spent / (ran || 1); spent = ran = 0; return ms },
      prints: () => prints.filter((p) => p.visible).map((p) => p.position.toArray()),
    }
  }
  return api
}
