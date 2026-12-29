// The torn-off sheet with the evening's jobs, on the open end of the counter: written in a hurry, leaning to the left.
import * as THREE from 'three/webgpu'
import { attribute, smoothstep, texture, uniform, uv, vec2, vec3 } from 'three/tsl'
import { drawn, glow, paper, round } from './pieces/kit'
import { propTint } from './props'

const W = 0.2, L = 0.27, /** How far the shadow reaches past the sheet. */ ROOM = 0.06
/** `stir`: a draught lifts its near edge, and lamplight falls on it. */
export function jobSlip() {
  const g = new THREE.PlaneGeometry(W, L, 10, 14).rotateX(-Math.PI / 2), at = g.attributes.position!, flat = (at.array as Float32Array).slice(), shade = new Float32Array(at.count)
  // it lies flat, but for one corner that has curled up
  const curl = (i: number) => { const s = Math.max(0, (flat[i * 3]! / W + flat[i * 3 + 2]! / L - 0.42) / 0.58); return s * s }
  for (let i = 0; i < at.count; i++) shade[i] = 1 - 0.3 * Math.min(1, curl(i) * 1.6)
  g.setAttribute('shade', new THREE.BufferAttribute(shade, 1))
  const sheet = drawn(400, 540, (x) => {
    paper(x, 400, 540, '#f6e8c4'); x.fillStyle = x.strokeStyle = '#33283a'; x.lineCap = x.lineJoin = 'round'; x.textBaseline = 'middle'
    x.save(); x.transform(1, 0, 0.16, 1, -24, 0); x.font = '400 50px Brush'; x.fillText('Before opening', 52, 72, 310); x.lineWidth = 4; x.beginPath(); x.moveTo(50, 108); x.quadraticCurveTo(180, 98, 340, 110); x.stroke()
    ;['broth', 'windows', 'lanterns', 'floor', 'kettle'].forEach((w, i) => { const y = 168 + i * 68; x.lineWidth = 3; x.strokeRect(54, y - 13, 24, 25); x.font = '400 42px Brush'; x.fillText(w, 104, y) }); x.restore()
    x.strokeStyle = '#8a6b46'; x.lineWidth = 5; x.strokeRect(1, 1, 398, 538) // the edge of the sheet
  })
  const lit = uniform(0), lift = uniform(0), m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }) // always over its own shadow, also from the other end of the shop
  m.colorNode = texture(sheet).rgb.mul(propTint).mul(lit.mul(0.5).add(0.92)).mul(attribute<'float'>('shade', 'float'))
  // where it touches the wood the dark is narrow and close; under the corner, and under the edge while that is up, it is wide and soft
  const s = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  const p = uv().sub(0.5).mul(vec2(W + ROOM * 2, L + ROOM * 2)), d = p.sub(vec2(0.006, -0.008)).abs().sub(vec2(W / 2 - 0.012, L / 2 - 0.012)).max(0).length().sub(0.012), corner = p.sub(vec2(W / 2 + 0.002, -L / 2 - 0.004)).length()
  s.colorNode = vec3(0.022, 0.008, 0.012); s.opacityNode = smoothstep(0.03, -0.004, d).mul(lift.mul(-0.35).add(0.62)).max(smoothstep(0.06, 0, corner).mul(0.5))
  const object = new THREE.Group(), leaf = new THREE.Mesh(g, m), under = new THREE.Mesh(new THREE.PlaneGeometry(W + ROOM * 2, L + ROOM * 2).rotateX(-Math.PI / 2), s), pool = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.75).rotateX(-Math.PI / 2), glow(vec3(0.5, 0.29, 0.1).mul(round()).mul(lit)))
  object.name = 'slip'; leaf.position.y = 0.004; under.position.y = pool.position.y = 0.0015; leaf.rotation.y = under.rotation.y = Math.PI - 0.5; under.renderOrder = 1; object.add(leaf, under, pool)
  let since = 1e9, calm = false, laid = false
  const lay = (up: number, t: number) => {
    for (let i = 0; i < at.count; i++) { const u = (flat[i * 3 + 2]! + L / 2) / L, c = curl(i), a = u * u * up * (0.62 + 0.1 * Math.sin(t * 13 - u * 3)); at.setXYZ(i, flat[i * 3]! - 0.022 * c, 0.036 * c + L * u * Math.sin(a), -L / 2 + L * u * Math.cos(a) - 0.026 * c) }
    at.needsUpdate = true; laid = !up
  }
  lay(0, 0)
  return { object, stir(still: boolean) { since = 0; calm = still }, update(dt: number, t: number, there: boolean) {
    object.visible = there; if (!there) { since = 1e9; lit.value = 0; return }
    since += dt; const on = THREE.MathUtils.smoothstep(since, 0, 0.9) * (1 - THREE.MathUtils.smoothstep(since, 3.4, 5.5)); lit.value += (on - lit.value) * (1 - Math.exp(-dt * 4)); pool.visible = lit.value > 0.01
    const up = calm ? 0 : THREE.MathUtils.smoothstep(since, 0.2, 0.7) * (1 - THREE.MathUtils.smoothstep(since, 2.2, 3)); lift.value = up; if (up || !laid) lay(up, t)
  } }
}
