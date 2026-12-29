// Two sheets of ground, each lit by itself, meet in the woods and on the hill: one knows the evening sun, the other only the moon.
// tools/pack/ease.mjs measures both along the join; here each gives way towards the other over the last metres, so no line shows.
import * as THREE from 'three/webgpu'
import { float, smoothstep, texture, vec2, vec3 } from 'three/tsl'
import { frames, positionPlace } from './frame'
import joins from './ease.json'
import type { loadPainted } from './painted'

/** Over how many metres a sheet gives way. */
const REACH = 5
/** side: 'near' = the lane from the street, 'far' = the place it leads to. */
export function easeGround(part: Awaited<ReturnType<typeof loadPainted>>['baked'][string] | undefined, join: keyof typeof joins, side: 'near' | 'far') {
  if (!part) return
  const j = joins[join], give = j[side], data = new Uint16Array(give.length * 4)
  give.forEach((c, i) => { c.forEach((v, k) => { data[i * 4 + k] = THREE.DataUtils.toHalfFloat(v) }); data[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1) })
  const row = new THREE.DataTexture(data, give.length, 1, THREE.RGBAFormat, THREE.HalfFloatType); row.minFilter = row.magFilter = THREE.LinearFilter; row.needsUpdate = true
  // street coordinates; the places stand on quarter turns, so two rows of the matrix are enough
  const e = side === 'near' ? new THREE.Matrix4().elements : frames[join].toStreet.elements, p = positionPlace
  const x = p.x.mul(e[0]!).add(p.z.mul(e[8]!)).add(e[12]!), z = p.x.mul(e[2]!).add(p.z.mul(e[10]!)).add(e[14]!), [along, over] = j.axis === 'x' ? [x, z] : [z, x]
  const u = along.sub(j.from).div(j.step).add(0.5).div(give.length), near = smoothstep(float(REACH), float(0), over.sub(j.line).abs())
  part.color = part.color.mul(texture(row, vec2(u, 0.5)).rgb.sub(1).mul(near).add(vec3(1))) as typeof part.color
}
