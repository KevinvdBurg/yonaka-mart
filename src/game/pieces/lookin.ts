// At dawn one of them leaves the parade, comes over to the shop window, looks in at you, does one small thing, and catches up with the others.
// Nothing waits for them and nothing is kept: who comes is worked out from the save (who was here, whom you wrote about).
// All spots are in the coordinates of the shop, like the parade's own road (parade.ts).
import * as THREE from 'three/webgpu'
import { atan, attribute, mix, mx_noise_float, smoothstep, uniform, uv, vec2, vec3 } from 'three/tsl'
import { frames } from '../../engine/frame'
import type { Actor } from '../contracts'
import { propTint } from '../props'
import type { State } from '../story/engine'

type N = any
/** What each of them does at the glass: gestures of cast/acts.ts. `face`: breathes on the pane and draws one in it, with so many eyes. */
const DOES: Record<string, { acts: string[]; face?: number }> = {
  tanuki: { acts: ['waveslow'], face: 2 }, kappa: { acts: ['wave'] }, kitsune: { acts: ['flutter', 'bow'] }, lanternghost: { acts: ['show'] }, urashima: { acts: ['bow'] },
  noppera: { acts: ['waveslow'], face: 2 }, futakuchi: { acts: ['bow'] }, hitotsume: { acts: ['nod'], face: 1 }, yamabiko: { acts: ['nod', 'nod'] }, kasa: { acts: ['jump', 'jump'] }, teapot: { acts: ['bow'] }, child: { acts: ['nod'] },
}
/** Whom the line in the margin was about. People who only shop here do not walk in a parade. */
const ABOUT: Record<string, string> = { leaf: 'tanuki', coin: 'tanuki', north: 'tanuki', coat: 'child', cups: 'kitsune', bottle: 'urashima', boo: 'lanternghost', hat: 'noppera', five: 'futakuchi', suit: 'tanuki', mother: 'futakuchi', money: 'tanuki', hm: 'kitsune', garlic: 'kitsune', echo: 'yamabiko', first: 'yamabiko', card: 'urashima', difficult: 'kitsune' }
/** Who comes when nobody else is left: these two do not say much, so nobody may have noted that they were here. */
const ELSE = ['kasa', 'teapot', 'child', ...Object.keys(DOES)]
/** Whose turn it is on this night, or null: on the last one you walk along yourself. Another one each night. */
export function whoLooksIn(s: Pick<State, 'night' | 'facts' | 'stats'>): string | null {
  if (s.night < 1 || s.night > 13) return null
  const met = Object.keys(s.stats).filter((k) => k.startsWith('met.')).map((k) => k.split('.')), came = new Set<string>(); let who = ''
  for (let n = 1; n <= s.night; n++) {
    const last = ABOUT[String(s.facts['line' + (n - 1)] ?? '')], tonight = met.filter((k) => +k[1]! === n).map((k) => k[2]!), before = met.filter((k) => +k[1]! < n).map((k) => k[2]!).reverse()
    who = n === 6 ? 'beto' : [last ?? '', ...tonight, ...before, ...ELSE].find((id) => id in DOES && !came.has(id) && (id !== 'child' || n > 9)) ?? ELSE[0]!
    came.add(who)
  }
  return who
}

/** Out of the row, between the signboard and the crates to the glass, and on after the others. */
const FROM = [7.9, 7.45], TURN = [4.3, 7.3], AT = { x0: 2.85, x1: 3.9, z: 4.92 }, OFF = [[2.55, 5.75], [1.2, 7.3], [-5.2, 7.5]] as const
const GLASS = 3.55
const street = (x: number, z: number, y = 0) => new THREE.Vector3(x, y, z).applyMatrix4(frames.shop.toStreet)
const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))

/** A breath on the pane, and a round face drawn in it with one finger. */
function breath() {
  const W = 0.56, H = 0.5, fog = uniform(0), line = uniform(0), away = uniform(0), eyes = uniform(2)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), p: N = uv().sub(0.5).mul(vec2(W, H)), r: N = p.mul(vec2(1, 1.12)).length()
  const rag: N = mx_noise_float(vec3(p.mul(17), 3)).mul(0.028).add(mx_noise_float(vec3(p.mul(60), 8)).mul(0.008)), body: N = smoothstep(0.235, 0.09, r.add(rag).add(fog.oneMinus().mul(0.2))).mul(smoothstep(0, 0.35, fog))
  const shake: N = vec2(mx_noise_float(vec3(p.mul(9), 1)), mx_noise_float(vec3(p.mul(9), 5))).mul(0.0125).add(vec2(mx_noise_float(vec3(p.mul(34), 2)), 0).mul(0.003)), q: N = p.add(shake), pen = (d: N, w = 0.0065): N => smoothstep(w + 0.0035, w - 0.0015, d)
  const turn: N = (atan(q.x, q.y) as N).div(Math.PI * 2).add(0.5) // 0..1 round, begun and ended at the chin
  const round: N = pen(q.length().sub(0.112).abs()).mul(smoothstep(0, 0.02, line.div(0.55).sub(turn)))
  const dot = (x: number, at: number): N => pen(q.sub(vec2(x, 0.028)).length(), 0.0105).mul(smoothstep(at, at + 0.04, line))
  const two: N = dot(-0.038, 0.62).max(dot(0.038, 0.74)), one: N = pen(q.sub(vec2(0, 0.03)).length().sub(0.02).abs()).mul(smoothstep(0.62, 0.7, line)).max(dot(0, 0.76))
  const smile: N = pen(q.sub(vec2(0, 0.008)).length().sub(0.058).abs()).mul(smoothstep(-0.024, -0.03, q.y)).mul(smoothstep(0, 0.01, line.sub(0.84).div(0.16).mul(0.13).sub(q.x.add(0.06))))
  const drawn: N = round.max(mix(one, two, eyes.sub(1))).max(smile)
  m.colorNode = mix(vec3(0.5, 0.56, 0.6), vec3(0.78, 0.74, 0.68), smoothstep(-0.2, 0.2, p.y)); m.opacityNode = body.mul(0.62).mul(drawn.mul(0.93).oneMinus()).mul(smoothstep(1, 0.4, away.add(r.mul(1.6)).add(rag.mul(5)))).mul(away.oneMinus())
  const o = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateY(Math.PI), m); o.name = 'breath on the glass'; o.renderOrder = 4; o.visible = false; o.position.set(2.6, 1.6, GLASS); frames.shop.group.add(o)
  let t = -1
  return {
    /** Seconds until the face is there. */ long: 3.3,
    start(x: number, y: number, n: number) { eyes.value = n; o.position.set(Math.max(1.5, Math.min(3.4, x)), Math.max(1.28, Math.min(2.2, y)), GLASS); t = 0; o.visible = true; o.updateMatrixWorld(true) },
    stop() { t = -1; o.visible = false },
    update(dt: number) { if (t < 0) return; t += dt; fog.value = THREE.MathUtils.smoothstep(t, 0, 1.2); line.value = Math.max(0, Math.min(1, (t - 1.2) / 2.1)); away.value = THREE.MathUtils.smoothstep(t, 9, 16); if (t > 16) { t = -1; o.visible = false } },
  }
}

/** Wet prints of wooden sandals, one after the other, with nobody in them (beto.ts). */
function sandals() {
  const MOST = 40, g = new THREE.BufferGeometry(), at = new Float32Array(MOST * 12), shape = new Float32Array(MOST * 8), index: number[] = []
  for (let i = 0; i < MOST; i++) { shape.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); const o = i * 4; index.push(o, o + 2, o + 1, o, o + 3, o + 2) }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.BufferAttribute(shape, 2)); g.setIndex(index); g.setDrawRange(0, 0)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), q: N = (attribute('uv', 'vec2') as N).sub(0.5).mul(vec2(0.17, 0.33)), rag: N = mx_noise_float(vec3(q.mul(80), 2)).mul(0.005)
  const box = (z: number, w: number, h: number, r: number): N => { const d: N = q.sub(vec2(0, z)).abs().sub(vec2(w - r, h - r)); return d.max(0).length().add(d.x.max(d.y).min(0)).sub(r) }
  const plank: N = smoothstep(0.008, -0.008, box(0, 0.062, 0.138, 0.055).add(rag.mul(2))), teeth: N = smoothstep(0.004, -0.004, box(0.064, 0.058, 0.017, 0.005).min(box(-0.064, 0.058, 0.017, 0.005)).add(rag))
  m.colorNode = mix(vec3(0.02, 0.035, 0.05), vec3(0.5, 0.62, 0.68), teeth).mul(propTint); m.opacityNode = plank.mul(0.7).max(teeth.mul(0.9))
  const o = new THREE.Mesh(g, m); o.name = 'sandal prints'; o.renderOrder = 1; o.visible = false; o.frustumCulled = false; frames.street.group.add(o); let n = 0
  return {
    clear() { n = 0; g.setDrawRange(0, 0); o.visible = false },
    /** One print: where, and which way the toes point. In street coordinates. */
    put(p: THREE.Vector3, a: number) {
      if (n >= MOST) return
      const c = Math.cos(a), s = Math.sin(a); for (const [i, [u, v]] of ([[-0.105, -0.205], [0.105, -0.205], [0.105, 0.205], [-0.105, 0.205]] as const).entries()) at.set([p.x + c * u + s * v, p.y + 0.014, p.z - s * u + c * v], n * 12 + i * 3)
      n++; g.attributes.position!.needsUpdate = true; g.setDrawRange(0, n * 6); o.visible = true
    },
  }
}

export type LookInWorld = {
  load(id: string): Promise<Actor>
  /** Hang somebody in the street, and take them away again. */ enter(a: Actor, at: THREE.Vector3): void; leave(a: Actor): void; there(a: Actor): boolean
  /** Your eyes, in shop coordinates; null when you are not in the shop. */ eye(): THREE.Vector3 | null
  /** Height of the road, in street coordinates. */ ground(x: number, z: number): number
  step(at: THREE.Vector3): void
}
export function createLookIn(w: LookInWorld) {
  const pane = breath(), prints = sandals(); let mine: object = {}, here: Actor | null = null
  const on = (x: number, z: number) => { const p = street(x, z); return p.setY(w.ground(p.x, p.z)) }
  /** In front of you, but never on the crates or against the post box. */
  const spot = () => Math.max(AT.x0, Math.min(AT.x1, (w.eye()?.x ?? 2.6) + 0.12))
  async function nobody(live: () => boolean) {
    let side = 1
    const walk = async (points: (readonly [number, number])[], pace: number) => {
      const line = new THREE.CatmullRomCurve3(points.map(([x, z]) => street(x, z))), long = line.getLength(), n = Math.round(long / 0.62)
      for (let i = 1; i <= n; i++) {
        const p = line.getPointAt(i / n), d = line.getTangentAt(i / n), a = Math.atan2(d.x, d.z); side = -side
        p.x += Math.cos(a) * side * 0.1; p.z -= Math.sin(a) * side * 0.1; p.y = w.ground(p.x, p.z); prints.put(p, a); w.step(p); await wait(pace); if (!live()) return
      }
    }
    // further off than the others stop: nearer by, the sill would hide them
    const x = Math.max(2.5, Math.min(3.6, (w.eye()?.x ?? 2.6) - 0.05)), z = 6.05
    await walk([[7, 7.2], [4.6, 6.9], [x + 0.35, z + 0.3], [x, z]], 0.4); if (!live()) return
    for (const s of [1, -1]) { const p = on(x + s * 0.11, z - 0.28); prints.put(p, Math.PI); w.step(p); await wait(0.45); if (!live()) return }
    await wait(0.6); const e = w.eye(); if (!live()) return
    if (e) { pane.start(e.x + 0.05, e.y + 0.12, 2); await wait(pane.long + 1.4); if (!live()) return }
    await walk([[x - 0.3, z + 0.4], [0.6, 7.1], [-4, 7.4]], 0.32)
  }
  async function come(s: State) {
    const me = (mine = {}), live = () => mine === me, who = whoLooksIn(s); pane.stop(); prints.clear(); if (here) { w.leave(here); here = null }
    if (!who) return
    if (who === 'beto') { await wait(1.2); if (live()) await nobody(live); return }
    const a = await w.load(who).catch(() => null); if (!a) return // then nobody looks in this morning
    if (!live()) { a.dispose(); return }
    const does = DOES[who]!, still = () => live() && w.there(a); here = a; w.enter(a, on(FROM[0]!, FROM[1]!)); a.appear(0.5)
    await a.goTo(on(TURN[0]!, TURN[1]!), 1.45); if (!still()) return
    const from = w.eye(), x = spot(), z = a.height < 1.3 && from && from.y < 1.35 ? 5.75 : AT.z // from the seat the sill would hide a small one
    await a.goTo(on(x, z), 1.35); if (!still()) return
    await wait(0.55); if (!still()) return
    const e = w.eye()
    if (e) { // nobody there: then straight on
      if (does.face) { // the breath beside their face, on the side of the hand that draws
        const k = (GLASS - e.z) / (z - e.z), y = e.y + (a.headHeight - 0.07 - e.y) * k; void a.act?.('sigh'); await wait(0.7); if (!still()) return
        pane.start(e.x + (x - e.x) * k + 0.3, y + 0.02, does.face); await wait(1.1); if (!still()) return
      }
      for (const act of does.acts) { await a.act?.(act); if (!still()) return }
      await wait(0.7); if (!still()) return
    }
    for (const [x, z] of OFF) { await a.goTo(on(x, z), 1.6); if (!still()) return }
    await a.vanish(0.8); if (here === a) here = null; w.leave(a)
  }
  return {
    come, /** Who is outside now. */ get who() { return here }, update(dt: number) { pane.update(dt) },
    /** Another place, another day: whatever was on the way is forgotten. */ stop() { mine = {}; here = null; pane.stop(); prints.clear() },
  }
}
