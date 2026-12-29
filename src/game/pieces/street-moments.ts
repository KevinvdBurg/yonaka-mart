// Three small things across the road, for whoever happens to look out: somebody goes by on a bicycle, a neighbour comes down the lane to the lit case of the sweet shop, the sweet shop draws its curtain.
// Rare: one every few minutes at most, and never the same twice in an evening. Nothing is asked, nothing says so, nothing is counted. Not in tender or silent scenes, not in the dark, not with the parade, not on nights 9 and 14.
// With movement switched down nobody crosses: a bicycle leans at the kerb, somebody stands at the case, the curtain is shut. That changes only while nobody looks.
// In street coordinates. The drawing: tools/art/street-moments.mjs, 220 pixels to the metre. All of it is hidden, and costs nothing, until its moment.
import * as THREE from 'three/webgpu'
import { float, mix, mx_noise_float, positionLocal, sRGBTransferEOTF, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { decoded } from '../../engine/decode'
import { eyeIn } from '../../engine/frame'
import { pictures } from '../../engine/painted'
import { weatherAt } from '../places'
import type { State } from '../story/engine'
import { glow, join, noise, type Piece } from './kit'
import { LANE, laneFloor } from './lane'

type N = any
export type Moment = 'bicycle' | 'case' | 'curtain'
const ALL: Moment[] = ['bicycle', 'case', 'curtain'], SHEET = [2240, 840] as const, PX = 220
/** The far lane of the road, well past where guests walk; the pavement before the case, and the spot where one stands at it. The panes of the sweet shop's door. */
const RIDE = 11.35, PAVE = 13.15, CASE = 1.87, PANES = { x: 3.79, y: 1.332, z: 13.66, w: 1.72, h: 1.236 }
/** How long until the first one, and between two of them, in seconds of being in the shop with nothing else going on. */
const FIRST = [80, 150] as const, GAP = [200, 330] as const
const mixd = (a: number, b: number, t: number) => a + (b - a) * t, smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** May anything go on out there now? */
export function quietOut(s: State) {
  if (s.night === 9 || s.night === 14 || !['dusk', 'evening', 'two', 'break'].includes(s.phase) || !['dusk', 'evening', 'two', 'outside'].includes(s.mood)) return false
  if (s.fx && s.fx !== 'two' && s.fx !== 'clear') return false
  return !(s.night === 1 && !s.served) // on the very first evening there is enough to look at
}
/** What there can be tonight, in tonight's order. */
export function possible(s: State): Moment[] {
  const w = weatherAt('street', s), out = ALL.map((m, i) => [m, noise(s.night * 7 + i * 3)] as const).sort((a, b) => a[1] - b[1]).map(([m]) => m)
  const bad = w === 'storm' || w === 'showers', taken = ['cab', 'fog_door', 'stall', 'footprints'].some((k) => s.shown.includes(k))
  return out.filter((m) => s.facts['seen_' + m] !== s.night && (m === 'curtain' || (!bad && w !== 'fog' && !(m === 'bicycle' && (w === 'snow' || taken)))))
}

export function streetMoments(): Piece {
  const object = new THREE.Group(); object.name = 'street moments'
  // ---- the one card on which whoever it is is drawn
  const cut = uniform(new THREE.Vector4(0, 0, 1, 1)), there = uniform(0), shop = uniform(0), empty = new THREE.DataTexture(new Uint8Array(4), 1, 1); empty.minFilter = empty.magFilter = THREE.LinearFilter; empty.needsUpdate = true
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, side: THREE.DoubleSide }), at: N = vec2(uv().x.mul(cut.z).add(cut.x), uv().y.mul(cut.w).add(cut.y)), p: N = texture(empty, at), ink: N = sRGBTransferEOTF(p.rgb.div(p.a.max(0.001)))
  // the night is on them. Before the lit case they are dark against it, with a warm edge where its light comes round them
  const own: N = smoothstep(0.62, 0.8, ink.r).mul(smoothstep(0.35, 0.6, ink.g)).mul(smoothstep(0.02, 0.0, float(0.83).sub(uv().x))).mul(shop.oneMinus()) // the glass of the bicycle lamp
  const left: N = texture(empty, at.add(vec2(0.0035, 0.002))), right: N = texture(empty, at.sub(vec2(0.0035, -0.002))), side: N = left.a.min(right.a), rim: N = p.a.sub(side).max(0).mul(shop)
  m.colorNode = ink.mul(mix(vec3(0.5, 0.54, 0.68), vec3(0.4, 0.36, 0.4), shop)).add(ink.mul(vec3(1.5, 0.75, 0.25)).mul(rim)).add(own.mul(vec3(1.6, 1.15, 0.5))); m.opacityNode = p.a.mul(there); m.maskNode = p.a.greaterThan(0.02)
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m); card.rotation.y = Math.PI; card.renderOrder = 3
  let ready = false
  void decoded('/art/street_moments.webp', { premultiply: true }).then((map) => { map.anisotropy = 4; for (const n of [p, left, right]) n.value = map; pictures.push(map); ready = true }).catch((e) => console.warn('nobody in the street:', e))
  // ---- under them the dark, before the bicycle its light on the road and in the damp air
  const dark = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); dark.colorNode = vec3(0.012, 0.016, 0.03); dark.opacityNode = smoothstep(0.5, 0.12, uv().sub(0.5).length()).mul(0.6).mul(there)
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.014, 0), dark); under.renderOrder = 2
  const flat = new THREE.PlaneGeometry(4.2, 1.5).rotateX(-Math.PI / 2).translate(2.6, 0.018, 0), ball = new THREE.PlaneGeometry(1.1, 1.1).translate(0.6, 1.03, -0.06)
  const d: N = uv().sub(vec2(0.32, 0.5)), beam: N = smoothstep(0.5, 0.02, uv().sub(0.5).length()).mul(smoothstep(0.65, 0.1, d.length())).mul(mx_noise_float(vec3((positionLocal as N).xz.mul(3), 2)).mul(0.25).add(0.9)), high: N = step(0.3, (positionLocal as N).y)
  const shine = new THREE.Mesh(join([flat, ball]), glow(mix(vec3(0.85, 0.62, 0.3).mul(beam).mul(0.75), vec3(1.1, 0.8, 0.4).mul(smoothstep(0.5, 0, uv().sub(0.5).length()).pow(2.4)).mul(0.9), high).mul(there))); shine.renderOrder = 4; (shine.material as THREE.Material).forceSinglePass = true
  // ---- the curtain of the sweet shop: it darkens what is painted behind it, so bars and panes stay where they are. `drawn` 0 open, 1 shut; whoever draws it is a shadow at its edge
  const drawn = uniform(0), hand = uniform(0), q: N = positionLocal, u: N = uv().x, edge: N = u.sub(drawn.mul(1.06)).add(mx_noise_float(vec3(q.y.mul(3), drawn.mul(3), 1)).mul(0.012)), cloth: N = smoothstep(0.006, -0.006, edge)
  const folds: N = u.div(drawn.max(0.12)).mul(46).add(mx_noise_float(vec3(u.mul(6), q.y.mul(1.4), 4)).mul(2.2)).sin().mul(0.12).add(0.92), hem: N = smoothstep(0.03, 0.05, uv().y).mul(0.35).add(0.65), weave: N = mx_noise_float(vec3(q.x.mul(40), q.y.mul(6), 2)).mul(0.08).add(1)
  const oval = (x: N, y: N, a: number, b: number): N => vec2(x.div(a), y.div(b)).length().sub(1).mul(Math.min(a, b)), px: N = q.x.sub(drawn.mul(1.06).sub(0.5).mul(PANES.w)).add(0.0), body: N = oval(px.sub(0.24), q.y.sub(0.29), 0.1, 0.125).min(oval(px.sub(0.29), q.y.sub(0.425), 0.055, 0.045)).min(oval(px.sub(0.26), q.y.sub(0.04), 0.185, 0.16)).min(oval(px.sub(0.27), q.y.add(0.32), 0.16, 0.42)).min(oval(px.sub(0.09), q.y.sub(0.08), 0.17, 0.045)), shade: N = smoothstep(0.03, -0.03, body).mul(hand).mul(cloth.oneMinus())
  const veil = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, side: THREE.DoubleSide })
  veil.colorNode = vec4(mix(vec3(1), vec3(0.56, 0.3, 0.3).mul(folds).mul(hem).mul(weave), cloth).mul(mix(vec3(1), vec3(0.2, 0.13, 0.12), shade)), 1)
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(PANES.w, PANES.h), veil); curtain.position.set(PANES.x, PANES.y, PANES.z); curtain.rotation.y = Math.PI; curtain.renderOrder = 2
  const parts = [card, under, shine, curtain]; for (const o of parts) o.visible = false
  object.add(...parts)

  // ---- when
  let s: State | undefined, night = -1, wait = 0, now: Moment | null = null, age = 0, x = 0, z = 0, way = 1, gone = 0, leg = 0, stands = 0, still = false, speed = 0
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3(), ball_ = new THREE.Sphere(), view = new THREE.Frustum(), mat = new THREE.Matrix4(), between = (r: readonly [number, number], n: number) => mixd(r[0], r[1], noise(n))
  const picture = (l: number, t: number, w: number, h: number) => { cut.value.set(l / SHEET[0], 1 - (t + h) / SHEET[1], w / SHEET[0], h / SHEET[1]); card.scale.set((w / PX) * card.userData.side, h / PX, 1) }
  const put = (px_: number, y: number, pz: number, lift = 0) => { card.position.set(px_, y - 6 / PX + lift, pz); under.position.set(px_, y, pz) }
  const end = (keep = false) => { now = null; if (!keep) for (const o of parts) if (o !== curtain) o.visible = false; there.value = keep ? there.value : 0; wait = between(GAP, (s?.night ?? 0) * 5 + age) }
  const clean = () => { now = null; for (const o of parts) o.visible = false; there.value = drawn.value = hand.value = 0; still = false }
  const rider = (n: number) => { card.userData.side = -way; picture(n * 448, 0, 448, 440) }, woman = (n: number, side = 1) => { card.userData.side = side; picture(n * 280, 440, 280, 400) }
  function begin(what: Moment, quiet: boolean) {
    now = what; age = 0; still = quiet; there.value = 0; s!.facts['seen_' + what] = s!.night; shop.value = 0
    if (what === 'curtain') { curtain.visible = true; drawn.value = quiet ? 1 : 0; hand.value = 0; if (quiet) end(true); return }
    card.visible = under.visible = true
    if (what === 'bicycle') { way = noise(s!.night + 31) < 0.5 ? 1 : -1; shine.visible = !quiet; under.scale.set(2, 1, 0.5); if (quiet) { way = -1; x = -1.15; there.value = 1; rider(4); put(x, 0.08, 13.0); end(true) } else { x = -way * 11.5; speed = 3 } }
    else { under.scale.set(0.75, 1, 0.42); if (quiet) { shop.value = there.value = 1; stands = 90; woman(4); put(CASE, 0.08, PAVE) } else { x = LANE.x; z = LANE.end; leg = gone = 0 } }
  }
  function ride(dt: number) {
    // whoever stands in its way is waited for
    const near = Math.hypot(eye.x - x, eye.z - RIDE), block = (eye.x - x) * way > -0.6 && near < 3.4 ? smooth(1.7, 3.4, near) : 1; speed += (3 * block - speed) * (1 - Math.exp(-dt * 3)); x += way * speed * dt; leg += speed * dt
    rider(Math.floor(leg / 0.62) & 3); there.value = smooth(11.5, 9.6, Math.abs(x)) * smooth(0.5, 1, near); put(x, 0, RIDE, 0.006 * Math.abs(Math.sin(leg * 2.5))); shine.position.set(x, 0, RIDE); shine.scale.x = way
    if (x * way > 11.5) end()
  }
  function errand(dt: number) {
    // down the lane, along the case, a while there, and home again. gone: how far along
    const near = Math.hypot(eye.x - x, eye.z - z) < 2.6; if (stands > 0 && gone === 2) { stands -= dt * (near ? 6 : 1); if (stands <= 0) gone = 3 } // somebody comes close: then it is time to go home
    const to = [[LANE.x, PAVE], [CASE, PAVE], null, [LANE.x, PAVE], [LANE.x, LANE.end]][gone]
    if (to) { const dx = to[0]! - x, dz = to[1]! - z, far = Math.hypot(dx, dz), go = Math.min(far, 0.8 * dt); if (far > 1e-4) { x += (dx / far) * go; z += (dz / far) * go } leg += go; if (far - go < 0.01) { gone++; if (gone === 2) stands = 9; if (gone > 4) return end() } }
    const n = Math.floor(leg / 0.36) & 1, reach = gone === 2 && stands > 2.4 && stands < 4.6
    if (gone === 2) woman(reach ? 5 : 4); else if (gone === 0) woman(n); else if (gone === 4) woman(6 + n); else woman(2 + n, gone === 1 ? -1 : 1)
    const lit = smooth(1.3, 0.3, Math.abs(x - CASE)) * smooth(1.2, 0.4, Math.abs(z - PAVE)); shop.value = lit
    there.value = smooth(LANE.end, LANE.end - 1.1, z) * smooth(0.45, 0.9, Math.hypot(eye.x - x, eye.z - z))
    foot += (laneFloor(z - 0.05) - foot) * (Math.abs(laneFloor(z) - foot) > 0.6 ? 1 : 1 - Math.exp(-dt * 12)); put(x, foot, z, gone === 2 ? 0 : 0.012 * Math.abs(Math.sin((leg / 0.36) * Math.PI)))
  }
  let foot = 0, walker: THREE.Object3D | undefined
  object.userData.play = (what: Moment, quiet = false) => { clean(); begin(what, quiet) } // for the checks: now
  object.userData.soon = () => { wait = 0 }
  object.userData.state = () => ({ now, x, z, there: there.value, drawn: drawn.value, wait, still })
  return {
    object, look: [0, 1, 13],
    mode(_n, _instant, state) { s = state; if (state.night !== night) { night = state.night; clean(); wait = between(FIRST, night * 11 + 2) } },
    update(dt, _t, calm) {
      if (!s || !dt || !ready) return
      const allowed = quietOut(s)
      if (now === 'curtain') { if (!allowed) { drawn.value = 1; hand.value = 0; end(true); return } // hidden until a hand has taken hold of it, and then in three pulls
        age += dt; const k = age - 1.2; hand.value = smooth(0, 1, age) * smooth(7.4, 6.2, age); drawn.value = k < 0 ? 0 : Math.min(1, 0.36 * smooth(0, 1.1, k) + 0.33 * smooth(1.6, 2.7, k) + 0.31 * smooth(3.2, 4.4, k)); if (age > 7.6) { drawn.value = 1; hand.value = 0; end(true) }; return
      }
      let top: THREE.Object3D = object; while (top.parent) top = top.parent
      const camera = top.children.find((o): o is THREE.PerspectiveCamera => (o as THREE.PerspectiveCamera).isPerspectiveCamera); if (!camera) return
      const indoors = s.place === 'shop'
      if (now || (!allowed && card.visible)) eyeIn('street', camera, eye)
      // the light goes, or it grows quiet: whoever is out there does not stay for that
      if (now && !allowed && (still || s.fx || now === 'bicycle')) { there.value = Math.max(0, there.value - dt * 2); if (!there.value) end(); return }
      if (now && !allowed && gone < 3) { gone = 3; stands = 0 }
      if (now && !still) { age += dt; if (now === 'bicycle') ride(dt); else errand(dt); return }
      /** Is that spot in the picture? The still ones only come and go while it is not. */
      const seen = () => { eyeIn('street', camera, eye); view.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem); object.updateWorldMatrix(true, false); return view.intersectsSphere(ball_.set(ahead.set(CASE - 0.6, 1.2, 13.4).applyMatrix4(object.matrixWorld), 3.6)) }
      if (now && still) { if ((stands -= dt) < 0 && !seen()) end(); return }
      if (!allowed || !indoors) return
      if ((wait -= dt) > 0) return
      walker ??= top.getObjectByName('passer-by'); if (walker?.children[0]?.visible) return // one at a time
      const next = possible(s)[0]; if (!next) { wait = 60; return }
      if (calm) { if (!seen()) begin(next, true); return }
      // it waits until one looks that way, so that it is not all over before anybody could have seen it
      eyeIn('street', camera, eye); camera.getWorldDirection(ahead); if (ahead.z > 0.55) { begin(next, false); foot = laneFloor(LANE.end) }
    },
  }
}
