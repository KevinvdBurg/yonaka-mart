// What stands before you when you sit down: a cup you poured for yourself, and on night 11 a bowl somebody else has filled.
// Nothing here counts anything. The hands lift it, three times, and then it stands there empty for the rest of the night.
import * as THREE from 'three/webgpu'
import { hasProp, prop, propSize, propTint, servedProp, solid } from '../props'
import { steam } from '../../fx/steam'
import { reach } from '../hands/reach'
import type { State } from '../story/engine'
import type { Sfx } from '../audio'
import { drawn, glow, join, turned, tube, type Piece } from './kit'
import { texture } from 'three/tsl'

const S = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp
/** The three things one can drink or eat from: the level of what is in it, how wide it is there, and the bottom, in metres over the foot. */
const FILL = { bowl_broth: { top: 0.0705, wide: 0.08, low: 0.036, foot: 0.05, colour: '#c98436', inside: '#c9a877' }, tea_cup: { top: 0.0855, wide: 0.0425, low: 0.026, foot: 0.034, colour: '#e8983a', inside: '#eadcae' }, coffee_cup: { top: 0.106, wide: 0.0425, low: 0.045, foot: 0.036, colour: '#4a2a1b', inside: '#e6dcc6' } } as const
type Vessel = keyof typeof FILL
const dry = new Map<string, THREE.BufferGeometry>(), pools = new Map<string, THREE.BufferGeometry>()
/** The vessel without what is in it: the inside was always there, under the liquid. */
function empty(name: Vessel, g: THREE.BufferGeometry, part = '') {
  let out = dry.get(name + part); if (out) return out
  const p = g.attributes.position!, ix = g.index!, f = FILL[name], keep: number[] = []
  for (let i = 0; i < ix.count; i += 3) { const t = [0, 1, 2].map((k) => ix.getX(i + k)); if (!t.every((k) => p.getY(k) > f.top - 0.0036 && p.getY(k) < f.top + 0.0045 && Math.hypot(p.getX(k), p.getZ(k)) < f.wide + 0.0022)) keep.push(...t) }
  out = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a); out.setIndex(keep); out.computeBoundingSphere(); dry.set(name + part, out); return out
}
const pool = (name: Vessel) => { let g = pools.get(name); if (!g) pools.set(name, (g = turned(FILL[name].colour, [[0, 0], [0.7, 0], [1, 0.0001]], [0, 0, 0]))); return g }
const lining = (name: Vessel) => { const f = FILL[name], key = name + ' in'; let g = pools.get(key); if (!g) pools.set(key, (g = turned(f.inside, [[0, f.low - 0.003], [f.foot * 0.85, f.low - 0.002], [f.foot, f.low + 0.006], [lerp(f.foot, f.wide, 0.7), lerp(f.low, f.top, 0.5)], [f.wide + 0.0008, f.top + 0.002]], [0, 0, 0], undefined, 32))); return g }
/** How much is left in a cup or a bowl, 1 to 0. Works on the one in the hands as well as on the one that stands there. */
export function left(o: THREE.Object3D, much: number) {
  const name = (Object.keys(FILL) as Vessel[]).find((n) => o.getObjectByName(n)); if (!name) return
  const body = o.getObjectByName(name)!.children[0] as THREE.Mesh, f = FILL[name]
  if (much < 1) body.geometry = empty(name, body.userData.full ??= body.geometry)
  // under the liquid there was nothing: a wall and a bottom, the glaze a little darker towards the foot
  for (const c of body.children as THREE.Mesh[]) if (!c.material) continue; else if ((c.material as THREE.Material).transparent) c.visible = much === 1; else if (much < 1 && !c.name && c.geometry.index) c.geometry = empty(name, c.userData.full ??= c.geometry, ' line')
  let wall = body.getObjectByName('inside'); if (!wall) { wall = new THREE.Mesh(lining(name), body.material); wall.name = 'inside'; wall.frustumCulled = false; body.add(wall) } wall.visible = much < 1
  let wet = body.getObjectByName('wet') as THREE.Mesh | undefined
  if (!wet) { wet = new THREE.Mesh(pool(name), body.material); wet.name = 'wet'; wet.frustumCulled = false; body.add(wet) }
  const w = lerp(f.foot, f.wide, Math.sqrt(much)); wet.visible = much < 1 && much > 0.02; wet.position.y = lerp(f.low, f.top, much); wet.scale.set(w, 1, w)
  const food = o.getObjectByName(name)!.children.find((c) => c.name.startsWith('oden_')); if (!food) return
  const whole = (food.userData.whole ??= food.scale.x) as number, k = whole * Math.cbrt(Math.max(0.0001, much)); food.visible = much > 0.1; if (food.children[1]) food.children[1].visible = much === 1 /* the line where the broth touched it */; food.scale.setScalar(k); if (much < 1) food.position.y = Math.max(f.low, lerp(f.low, f.top, much) - propSize(food.name).y * k * 0.5)
}

/** What was chosen on night 11. Whoever does not choose is given something good all the same. */
export const dishOf = (s: State) => (s.facts.mydish === 'egg' ? 'oden_egg' : s.facts.mydish === 'easy' ? 'oden_daikon' : 'oden_mochi')
/** The stool that is pulled up in front of the window seat on night 11, and the sill where an empty cup is left. Shop coordinates. */
export const TRAY = new THREE.Vector3(1.5, 0.565, 2.42)
const SILL: [number, number, number] = [2.72, 0.872, 3.4]
/** One piece for both: always there, mostly with nothing on it. `held`: which of the two is in your hands now. */
export function table(): Piece & { object: THREE.Group } {
  const object = new THREE.Group(), stand = new THREE.Group(), sill = new THREE.Group(); object.name = 'before you'; object.add(stand, sill); stand.position.set(TRAY.x, 0, TRAY.z); sill.position.set(...SILL); stand.visible = sill.visible = false
  if (hasProp('stool')) stand.add(prop('stool'))
  const tray = solid(join([turned('#7a2320', [[0, 0], [0.185, 0], [0.2, 0.02], [0.193, 0.022], [0.18, 0.008], [0, 0.008]], [0, TRAY.y - 0.008, 0], undefined, 28), tube('#d9a45c', 0.0032, 0.2, [0.02, TRAY.y + 0.004, 0.152], [0, 0.1, Math.PI / 2], 0.002, 6), tube('#d9a45c', 0.0032, 0.2, [0.02, TRAY.y + 0.004, 0.164], [0, 0.06, Math.PI / 2], 0.002, 6)]), 0.0016); stand.add(tray)
  const bowl = new THREE.Group(), cup = prop('tea_cup'); bowl.position.set(-0.068, TRAY.y, 0); cup.position.set(0.118, TRAY.y, -0.03); cup.rotation.y = 0.7; stand.add(bowl, cup)
  const heat = steam({ width: 0.13, height: 0.3, density: 0.7, color: '#ffe0b8', light: propTint }); heat.object.position.set(-0.068, TRAY.y + 0.07, 0); stand.add(heat.object)
  let dish = '', drunk = ''
  return { object, look: [TRAY.x, TRAY.y, TRAY.z], update: (dt, t) => { if (stand.visible) heat.update(dt, t) }, mode(_n, _i, s) {
    const on = s.night === 11 && s.shown.includes('dish') && !object.userData.wait, eaten = !!s.facts.dish_eaten, kind = String(s.facts['cup_' + s.night] ?? '')
    stand.visible = on; if (on && dish !== dishOf(s)) { dish = dishOf(s); bowl.clear(); bowl.add(servedProp(dish)) }
    if (on) { left(bowl, eaten ? 0 : 1); left(cup, eaten ? 0 : 1); heat.object.visible = !eaten; bowl.visible = !object.userData.held }
    sill.visible = !!kind && s.phase !== 'dawn'; if (kind && drunk !== kind) { drunk = kind; sill.clear(); const c = prop(kind); left(c, 0); c.rotation.y = 2.4; sill.add(c) }
  } }
}

/** The drying cloth: the towel of the shop, crumpled into the cup. */
const cloths = () => { const g = new THREE.Group(); for (const [x, y, z, k, a] of [[1.35, 0.2, 0.35, 0.36, -0.012], [1.2, 1.7, -0.3, 0.33, -0.004], [0.5, 2.9, 0.9, 0.27, 0.004]] as const) { const c = prop('towel', true); c.scale.setScalar(k); c.rotation.set(x, y, z); c.position.set(a, -0.014, a * 0.7); g.add(c) } return g }
/** The three cups on the bench by the kettle, after everybody has had tea. `dry`: how many you have done. */
export const RACK = new THREE.Vector3(2.62, 0.955, -2.965)
export function washed() {
  const g = new THREE.Group(); g.name = 'washed'; const cups = [0, 1, 2].map(() => { const c = prop('tea_cup'); left(c, 0); g.add(c); return c })
  /** From the left, wet and upside down, to the right, dry. The one in your hands is on neither side. */
  return { object: g, set(dry: number, held: boolean) { cups.forEach((c, i) => { const done = i < dry; c.visible = !(held && i === dry); c.position.set(done ? RACK.x + 0.08 + 0.12 * i : RACK.x - 0.27 + 0.12 * i, RACK.y + (done ? 0 : 0.098), RACK.z + 0.012 * (i % 2)); c.rotation.set(done ? 0 : Math.PI, 0.6 + i * 1.3, 0) }) } }
}

/** Eating or drinking what the hands hold. A press takes the next one sooner; whoever only waits gets there too. */
export function createMeal(host: { hands(): THREE.Object3D | undefined; reduced(): boolean; sound(n: Sfx): void }) {
  let LONG = 2.7, TIMES = 3, cloth: THREE.Object3D | null = null; let t = -1, done: ((whole: boolean) => void) | null = null, heard = -1, curl: ReturnType<typeof steam> | null = null
  function end(whole: boolean) { const d = done; t = -1; done = null; reach.sip = 0; cloth?.removeFromParent(); curl?.object.removeFromParent(); d?.(whole) }
  return {
    /** What the hands have to hold for it. */ holds: null as string | null,
    get running() { return t >= 0 },
    /** What a press does now. */ verb: 'Eat',
    /** Resolves when it is empty, or false when it was broken off. */
    start(name: string) { end(false); LONG = 2.7; TIMES = 3; this.verb = 'Eat'; this.holds = name; t = 0; heard = -1; return new Promise<boolean>((r) => { done = r }) },
    /** One washed cup, and a cloth that goes round it. */
    wipe(name: string) { const p = this.start(name); LONG = 3.3; TIMES = 1; this.verb = 'Dry'; return p },
    press() { if (t < 0) return; const u = t % LONG; if (u > 1.5) t += LONG - u; else if (u < 0.5) t += 0.5 - u },
    stop() { this.holds = null; end(false) },
    update(dt: number, clock: number) {
      if (t < 0) return
      t += dt; const i = Math.min(TIMES - 1, Math.floor(t / LONG)), u = t - i * LONG, up = S(u, 0.45, 1.1) * (1 - S(u, 1.6, 2.3)), o = host.hands(), name = this.holds!
      reach.sip = up * (host.reduced() ? 0.45 : 1)
      if (this.verb === 'Dry') {
        const cup = o?.getObjectByName(name), on = S(u, 0.35, 0.8) * (1 - S(u, 2.75, 3.1)), a = host.reduced() ? 1 : u * 5.2; reach.sip = 0.42 * on
        if (cup) { left(cup.parent!, 0); cloth ??= cloths(); const body = cup.children[0]!; if (cloth.parent !== body) { // in the paint of the hands, or it would lie behind them
          body.add(cloth); const line = body.children.find((c) => !c.name && (c as THREE.Mesh).material && !((c as THREE.Mesh).material as THREE.Material).transparent) as THREE.Mesh | undefined
          cloth.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const ink = !!(m.parent as THREE.Mesh).isMesh, from = ink ? line : (body as THREE.Mesh); m.frustumCulled = false; if (from) { m.material = from.material; m.renderOrder = from.renderOrder } })
        }; cloth.visible = on > 0.02; cloth.position.set(0.008 * Math.cos(a), 0.088 + 0.006 * Math.sin(a * 2) + 0.09 * (1 - on), 0.008 * Math.sin(a)); cloth.rotation.set(0.12 * Math.sin(a), 0.9 * Math.sin(a * 0.5), 0.12 * Math.cos(a)) }
        if (heard < Math.floor(u / 1.1)) { heard = Math.floor(u / 1.1); host.sound('wipe') }
        if (t >= LONG) end(true); return
      }
      const vessel = o?.getObjectByName(name.startsWith('oden_') ? 'bowl_broth' : name), it = vessel?.children[0]
      if (it) { left(vessel!.parent!, 1 - (i + S(u, 1.1, 1.6)) / TIMES); curl ??= steam({ width: 0.06, height: 0.16, density: 0.9, color: '#ffe0b8' }); if (curl.object.parent !== it) { it.add(curl.object); curl.object.position.y = 0.085; curl.object.traverse((x) => { x.frustumCulled = false }) } curl.object.visible = i < TIMES - 1 || u < 1.1; curl.update(dt, clock) }
      if (heard < i && u > 1.05) { heard = i; host.sound('slurp') }
      if (t >= TIMES * LONG) end(true)
    },
  }
}

/** While you sit at the window: now and then a light goes on over the road. It goes out again by itself, and nobody says anything about it. */
export function lateWindow() {
  const pane = drawn(128, 128, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 84, 6, 64, 66, 78); g.addColorStop(0, '#ffd277'); g.addColorStop(1, '#c0691e'); x.fillStyle = g; x.fillRect(10, 10, 108, 108); x.fillStyle = '#1b1210'; for (const k of [45, 80]) { x.fillRect(k, 10, 4, 108); x.fillRect(10, k, 108, 4) } x.beginPath(); x.ellipse(92, 116, 13, 17, 0, 0, 7); x.fill(); x.beginPath(); x.arc(92, 95, 9, 0, 7); x.fill() })
  const m = glow(texture(pane).rgb.mul(propTint.r)), object = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.8), m); object.position.set(-3.3, 3.5, 14.95); object.rotation.y = Math.PI; object.visible = false; m.opacity = 0
  return { object, set(k: number) { object.visible = k > 0.01; object.scale.setScalar(1); m.opacity = k } }
}
