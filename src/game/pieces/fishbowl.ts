// The goldfish bought at dawn: a glass bowl you look into, gravel, one water plant and the fish, which goes slowly round.
// The fish is moved by its own paint, so nothing has to be done for it frame by frame.
import * as THREE from 'three/webgpu'
import { attribute, color, float, mix, normalView, positionLocal, positionViewDirection, smoothstep, uv, vec2, vec3 } from 'three/tsl'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { livingClock } from '../../fx/clock'
import { propTint, solid } from '../props'

type N = any
const WATER = 0.166
/** [radius, height] of the glass, from the foot to the lip. */
const GLASS: [number, number][] = [[0.001, 0.016], [0.062, 0.016], [0.093, 0.028], [0.117, 0.055], [0.129, 0.096], [0.127, 0.136], [0.113, 0.172], [0.1, 0.192], [0.096, 0.196]]
/** Where the water touches the glass. */
const LINE = 0.1125
const rough = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const lathe = (profile: [number, number][], seg = 40) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg)
export function tinted(g: THREE.BufferGeometry, hex: string, shade: (x: number, y: number, z: number) => number = () => 1) {
  const p = g.getAttribute('position'), c = new THREE.Color(hex), a = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) { const k = shade(p.getX(i), p.getY(i), p.getZ(i)); a.set([c.r * k, c.g * k, c.b * k], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g
}
/** Clear stuff: all but unseen face on, bright where it turns away. */
export function clear(tint: string, edge: string, least: number, most: number) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), facing = (normalView as N).dot(positionViewDirection).abs(), rim = facing.oneMinus().pow(2.6)
  // the lamp over the counter lies on it as one upright stroke and a small dot
  const n = (normalView as N).xy, stroke = smoothstep(0.16, 0.04, n.sub(vec2(-0.6, 0.12)).mul(vec2(2.2, 0.55)).length()), dot = smoothstep(0.1, 0.03, n.sub(vec2(-0.45, 0.5)).length()), glint = stroke.mul(0.75).add(dot)
  m.colorNode = mix(mix(color(tint), color(edge), rim), color('#fffdf2'), glint.min(1)).mul(mix(vec3(1), propTint, 0.55)); m.opacityNode = rim.mul(most - least).add(least).add(glint.mul(0.6)).min(1); return m
}
/** Painted by its points, lit a little from above. */
export const painted = () => { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = (attribute('color', 'vec3') as N).mul(propTint).mul((normalView as N).y.mul(0.2).add(0.92)); return m }

/** The fish, nose to +x, 8 cm from nose to the end of its veil. */
function fish() {
  const body = tinted(new THREE.SphereGeometry(1, 18, 12).scale(0.028, 0.017, 0.012), '#f4671f', (x, y) => 1 + 0.55 * Math.max(0, -y / 0.017) + (x > 0.012 ? 0.1 : 0))
  const fin = (points: [number, number][], hex: string) => { const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))); return tinted(new THREE.ShapeGeometry(s).toNonIndexed(), hex, (x) => 1 + Math.max(0, -x - 0.02) * 14) }
  const tail = fin([[-0.022, 0], [-0.05, 0.027], [-0.043, 0.006], [-0.052, -0.02], [-0.033, -0.012]], '#ff8a3c')
  const back = fin([[0.01, 0.015], [-0.006, 0.03], [-0.018, 0.013]], '#ff8a3c')
  const eyes = [-1, 1].flatMap((s) => [tinted(new THREE.SphereGeometry(0.0048, 8, 6).translate(0.017, 0.0035, s * 0.0095), '#fff6e0'), tinted(new THREE.SphereGeometry(0.0027, 8, 6).translate(0.0185, 0.0035, s * 0.0128), '#1d1420')])
  const g = mergeGeometries([body.toNonIndexed(), tail, back, ...eyes.map((e) => e.toNonIndexed())])!
  g.computeVertexNormals()
  const m = painted(), p = positionLocal as N
  // round and round, rising and sinking a little, the tail never still
  const a = (livingClock as N).mul(0.34), beat = smoothstep(0.012, -0.05, p.x).mul((livingClock as N).mul(6.5).add(p.x.mul(70)).sin()).mul(0.009)
  const z = p.z.add(beat), c = a.cos(), s = a.sin(), at = vec2(c, s).mul(0.062), fx = s.negate(), fz = c // it looks the way it goes
  m.positionNode = vec3(at.x.add(fx.mul(p.x)).add(c.mul(z)), p.y.add(0.1).add((livingClock as N).mul(0.53).sin().mul(0.022)), at.y.add(fz.mul(p.x)).add(s.mul(z)))
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh
}

export function fishbowl() {
  const g = new THREE.Group(); g.name = 'buy_fishbowl'
  // a turned wooden stand
  g.add(solid(tinted(lathe([[0, 0], [0.093, 0], [0.1, 0.008], [0.082, 0.015], [0, 0.015]]), '#5b3a2a'), 0.0016))
  // gravel: small stones heaped a little towards the back
  const stones: THREE.BufferGeometry[] = []
  for (let i = 0; i < 190; i++) {
    const r = Math.sqrt(rough(i)) * 0.084, a = rough(i + 400) * Math.PI * 2, s = 0.0065 + 0.005 * rough(i + 800), y = 0.022 + 0.012 * rough(i + 900) * (1 - r / 0.1) + 0.008 * Math.max(0, r - 0.06) / 0.03
    stones.push(tinted(new THREE.IcosahedronGeometry(s, 0).scale(1, 0.7, 1).rotateY(rough(i + 70) * 6).translate(Math.cos(a) * r, y, Math.sin(a) * r), ['#d9b87a', '#a8896a', '#e8d9b4', '#7d6a58', '#c4633f', '#8fa8a0'][i % 6]!))
  }
  g.add(solid(mergeGeometries(stones)!, 0))
  // one water plant: five long leaves from one root, behind and to the side of the fish's way
  const leaves = [0, 1, 2, 3, 4].map((i) => {
    const tall = 0.075 + 0.07 * rough(i + 5), lean = (rough(i + 11) - 0.5) * 0.05, leaf = new THREE.PlaneGeometry(0.014, 1, 1, 10), p = leaf.getAttribute('position')
    for (let k = 0; k < p.count; k++) { const t = p.getY(k) + 0.5; p.setXYZ(k, p.getX(k) * (1 - t * t) + lean * t + 0.007 * Math.sin(t * 7 + i), 0.028 + t * tall, 0) }
    return tinted(leaf.rotateY(i * 1.3).translate(0.028 + 0.012 * Math.cos(i * 2.1), 0, -0.055 + 0.012 * Math.sin(i * 2.1)), i % 2 ? '#3f8a4a' : '#6aa84f', (_x, y) => 0.7 + y * 3)
  })
  const weed = new THREE.Mesh(mergeGeometries(leaves)!, painted()); g.add(weed)
  g.add(fish())
  // the water fills the glass up to its level, and its top is a sheet of its own with slow rings on it
  const inner: [number, number][] = [...GLASS.filter(([, y]) => y < WATER).map(([r, y]): [number, number] => [r * 0.965, y + 0.002]), [LINE, WATER]]
  const water = new THREE.Mesh(lathe(inner), clear('#8fd3d8', '#c9f4f2', 0.13, 0.42)); water.renderOrder = 1; g.add(water)
  const top = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), r = (uv() as N).sub(0.5).mul(2).length()
  const rings = smoothstep(0.75, 1, r.mul(19).sub((livingClock as N).mul(1.4)).sin()).mul(r.oneMinus()).mul(0.22)
  top.colorNode = mix(color('#a9e4e4'), color('#f4fffb'), smoothstep(0.86, 0.99, r)).mul(mix(vec3(1), propTint, 0.55)); top.opacityNode = float(0.36).add(rings).add(smoothstep(0.88, 0.99, r).mul(0.55))
  const surface = new THREE.Mesh(new THREE.CircleGeometry(LINE, 48).rotateX(-Math.PI / 2), top); surface.position.y = WATER; surface.renderOrder = 2; g.add(surface)
  // the water climbs the glass a little: a bright line all round, which is how one sees from the side that there is water
  const edge = new THREE.Mesh(new THREE.TorusGeometry(LINE, 0.0017, 6, 64).rotateX(Math.PI / 2), clear('#d9fbf6', '#ffffff', 0.75, 0.95)); edge.position.y = WATER; edge.renderOrder = 3; g.add(edge)
  // the lip lies straight on the opening: over a flared neck, which is clear, it floated like a ring of its own
  const glass = clear('#cdeee9', '#f2fffb', 0.05, 0.8); glass.opacityNode = (glass.opacityNode as N).add(smoothstep(0.168, 0.2, (positionLocal as N).y).mul(0.4))
  const shell = new THREE.Mesh(lathe(GLASS, 56), glass); shell.renderOrder = 3; g.add(shell)
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.0052, 10, 56).rotateX(Math.PI / 2), clear('#bfe9e4', '#ffffff', 0.55, 0.95)); lip.position.y = 0.198; lip.renderOrder = 4; g.add(lip)
  return g
}
