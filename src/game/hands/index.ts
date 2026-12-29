import { Box3, CanvasTexture, CircleGeometry, Group, Matrix4, Mesh, type Object3D, MathUtils, MeshBasicNodeMaterial, PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace, Vector3 } from 'three/webgpu'
import type { HandAction, Hands, HandsHost } from '../contracts'
import { stage, wisp } from './stage'
import { wave } from './wave'
import { paper } from './paper'
import { oven } from './oven'
import { presentationScale, servedProp } from '../props'
import { indoors, originPlace, frames } from '../../engine/frame'
import type { Order, V3 } from './hand'
import { prepare, surfacePoints } from './store'
import { handLight, loose } from './skin'
import { uniform } from 'three/tsl'
import { clearing, dips, lifted, liquid as liquidPaint, pot, ringPaint, rings, ripples, surfaceAt } from './bench'
import { reach } from './reach'
import { handles } from './handles'
import { sweep } from './sweep'
import { polished, showPrep, skimmed, trimmed, wipedWindow } from './prepared'
import { HOB as KETTLE, dress, kettle as shopKettle, kettleAt, kettleHeld, lanterns as shopLanterns, keepThere, lampWish, moveLamps, mopHead, panOf } from './shop'
import { isOnce, lay, once, rest, tidy } from './once'
import { onceJobs } from '../story/parse'
import { carried as goods, grips, holdOf, shapeOf, thin } from './grips'

const clamp = (v: number, max = 1, min = 0) => MathUtils.clamp(v, min, max)
const ease = (v: number) => MathUtils.smoothstep(v, 0, 1)
const tau = 2 * Math.PI
/** How far the work on the counter leans back. */
const LIE = -0.42
/** The surface of the broth in the oden pot on the shop counter (tools/blender/scenes/game_shop.py), and free places on it: across, towards the clerk, size. */
const POT: V3 = [-1.3, 0.993, -1.6]
const FOAM: V3[] = [[0.304, 0.02, 0.02], [0.13, 0.164, 0.017], [-0.08, -0.17, 0.013], [-0.134, 0.164, 0.014], [0.13, -0.17, 0.012], [0.052, -0.056, 0.018], [0.052, -0.14, 0.02], [-0.152, -0.14, 0.016], [-0.272, -0.122, 0.013], [-0.194, -0.068, 0.019], [0.13, -0.092, 0.012], [0.304, 0.164, 0.017], [0.238, -0.104, 0.015], [-0.262, 0.045, 0.016], [-0.155, 0.15, 0.014], [-0.045, 0.045, 0.015], [0.055, 0.13, 0.017], [0.19, 0.055, 0.013]]
const v1 = new Vector3(), v2 = new Vector3(), q1 = new Quaternion()
/** For a screen reader. */
const DOING = { hold_post: 'Holding the post', oden: 'Dipping the ladle', rice: 'Shaping the rice', coffee: 'Pouring coffee', tea: 'Pouring tea', kettle: 'Filling the kettle', micro: 'Heating the bento', paint: 'Painting', broth: 'Skimming the broth', windows: 'Wiping the windows', lanterns: 'Trimming the wicks', floor: 'Mopping the floor' }

/** Puts the thing in the hand, or in both. `sway` is how light it is. */
function carry(s: ReturnType<typeof stage>, name: string, host: HandsHost) {
  const food = name.startsWith('oden_'), model = food ? servedProp(name, true) : host.prop(name), h = holdOf(name)
  const size = new Box3().setFromObject(model).getSize(new Vector3()).multiplyScalar(presentationScale(name)), span = Math.max(size.x, size.y, size.z)
  const seat = s.group(...(h.place ?? [0, 0, 0])), item = s.prop(model, span, 0, 0, 0, seat)
  if (h.turn) item.rotation.set(...h.turn)
  const box = new Box3(), points = () => surfacePoints(item, seat)
  seat.updateWorldMatrix(true, true); { const all = points(); for (const p of all) box.expandByPoint(new Vector3(...p)) }
  const d = box.getSize(new Vector3()), m = box.getCenter(new Vector3())
  const where = (at: V3): V3 => [m.x + at[0] * d.x, m.y + at[1] * d.y, m.z + at[2] * d.z]
  const key = shapeOf(name), first = s.hold(key, 1, points, { ...grips[h.grip], ...h.change, at: where(h.at) }, seat)
  if (h.other && first) s.hold(key + ' left', -1, points, { ...grips[h.other.grip], ...h.other.change, at: where([-h.other.at[0], h.other.at[1], h.other.at[2]]) }, seat, () => surfacePoints(first, seat, 700))
  seat.rotation.set(...(h.lean ?? [0, 0, 0]))
  return { item, sway: food || h.other || span > 0.26 ? 0.55 : 1 }
}

/** look.lights, when the game hands them over. Without them the hands use the tint of the place, which has the same hour but no colour of its own in the shade. */
type Lit = { light?(): { cool: V3; warm: V3 } }
let open = 0
/** Hands take the light the room is painted with: cream-brown shade indoors, blue-green in the open, and whatever the hour and the power do to both. */
function takeLight(host: HandsHost, dt: number) {
  const place = originPlace(), tint = frames[place].tint, l = (host as HandsHost & Lit).light?.(), cool = l?.cool ?? [tint.r, tint.g, tint.b], warm = l?.warm ?? cool
  open += ((indoors(place) ? 0 : 1) - open) * (1 - Math.exp(-dt * 5))
  const mix = (a: V3, b: V3) => a.map((v, i) => v + (b[i]! - v) * open) as V3
  const under = mix([0.7, 0.55, 0.44], [0.24, 0.36, 0.44]), over = mix([0.16, 0.16, 0.16], [0.22, 0.32, 0.37]), lamp = mix([0.84, 0.84, 0.84], [0.4, 0.35, 0.28]), edge = mix([0.52, 0.32, 0.13], [0.2, 0.24, 0.23])
  const of = (f: (i: number) => number) => [f(0), f(1), f(2)] as const
  handLight.shade.value.setRGB(...of((i) => under[i]! * cool[i]!))
  handLight.lit.value.setRGB(...of((i) => over[i]! * cool[i]! + lamp[i]! * warm[i]!))
  handLight.lamp.value.setRGB(...of((i) => edge[i]! * warm[i]!))
  // what is held stays a little easier to read than the room
  handLight.goods.value.setRGB(...of((i) => 0.2 + 0.8 * (over[i]! * cool[i]! + lamp[i]! * warm[i]!)))
}

/** The name of a piece on a slip of paper beside it. Drawn once, when it is first looked at. */
const slips = new Map<string, MeshBasicNodeMaterial>()
function slip(name: string) {
  let m = slips.get(name)
  if (!m) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const g = c.getContext('2d')!, ui = document.querySelector('.ym')
    g.font = `600 54px ${ui ? getComputedStyle(ui).fontFamily : 'sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(name).width + 44
    g.fillStyle = '#fbf0d3'; g.beginPath(); g.moveTo(192 - w / 2, 14); g.lineTo(192 + w / 2 - 3, 11); g.lineTo(192 + w / 2, 83); g.lineTo(192 - w / 2 + 4, 86); g.closePath(); g.fill(); g.fillStyle = '#26304a'; g.fillText(name, 192, 50)
    const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 4
    m = new MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false, depthTest: false }); slips.set(name, m)
  }
  return m
}

/** Work that is done, still in the picture that is being drawn. */
const spent: ReturnType<typeof stage>[] = []
const clearAway = () => { for (const s of spent.splice(0)) s.dispose() }

/** Also the umbrella handles of night 2, which are looked at, not worked on. `quarter` turns what is held a quarter round. */
export type HandWork = HandAction | 'handles' | 'hold_post'
/** `tried`: how often this job was done before. Who has done it twice is told only what cannot be guessed. */
type How = Parameters<Hands['start']>[1] & { tried?: number; /** Seconds in which you are still on your way to it: a tap in that time was meant for the thing itself. */ way?: number }
/** What goes with the line on the screen: `brief`, the line for who knows the job, and `state`, how far it is, in words, for who cannot see it. */
export type TipMore = { tried?: number; brief?: string; state?: string }
export type GameHands = Omit<Hands, 'start' | 'sample'> & { start(a: HandWork, o: How): ReturnType<Hands['start']>; sample(a: HandWork): Object3D; quarter(step: number): void }
export function createHands(host: HandsHost): GameHands {
  const root = new Group()
  root.renderOrder = 990; root.name = 'hands'
  host.camera.add(root)
  type Carried = { s: ReturnType<typeof stage>; item: Group; sway: number; age: number }
  let carried: Carried | undefined, leaving: Carried | undefined
  let active: ReturnType<typeof action> | undefined
  let holding: string | null = null, lastYaw = 0, lastPitch = 0, turn = 0, nod = 0
  let low = false, sunk = 0, offered = 0
  // One empty hand waits behind the eye, so its paint is ready before the first thing is taken up.
  let first: ReturnType<typeof stage> | undefined = stage(root, host)
  first.hand(1).position.z = 2
  first.root.traverse((o) => (o.frustumCulled = false))
  // whoever draws the hand is the renderer; the hand is the one thing here that sees it
  let renderer: unknown, since = 0
  first.root.traverse((o) => { if ((o as { isMesh?: boolean }).isMesh) o.onBeforeRender = (r) => { renderer = r } })
  const made = () => { first?.dispose(); first = undefined }
  let waving: ReturnType<typeof wave> | undefined
  const gone = () => { leaving?.s.dispose(); leaving = undefined }
  const plan = (work: (s: Order[]) => void) => () => { const orders: Order[] = []; work(orders); return orders }
  const take = (name: string) => plan((orders) => { const s = stage(root, host, orders); s.root.visible = false; carry(s, name, host); s.dispose() })
  const jobs: HandWork[] = ['handles', 'oden', 'rice', 'coffee', 'tea', 'micro', 'paint', 'broth', 'windows', 'lanterns', 'floor', 'kettle', ...onceJobs, 'hold_post']
  prepare([
    ...jobs.map((a) => plan((orders) => action({ ...host, painting: undefined }, root, a, { short: false }, () => {}, orders).finish(true))),
    ...([1, -1] as const).map((side) => plan((orders) => { const s = stage(root, host, orders); s.hand(side); s.dispose() })),
    ...goods.map(take), ...goods.filter((n) => holdOf(n).other).map(take),
  ])
  function cancel() {
    active?.finish(true)
  }
  return {
    get busy() {
      return !!active
    },
    hold(name) {
      if (holding === name) return
      holding = name
      gone()
      if (!name && carried && !active && !low && carried.age > 0.4 && !host.settings().reducedMotion) {
        // given away or put down: the hand follows it a little, opens, and goes
        leaving = { ...carried, age: 0 }; leaving.item.visible = false
      } else carried?.s.dispose()
      carried = undefined
      if (name) {
        made()
        const s = stage(root, host)
        carried = { s, ...carry(s, name, host), age: 0 }
        lastYaw = host.camera.rotation.y; lastPitch = host.camera.rotation.x
        turn = nod = 0
        s.root.visible = !active
      }
    },
    lower(on) {
      low = on
    },
    wave() {
      if (active || waving) return
      made()
      waving = wave(host, root, carried ? -1 : 1)
    },
    cancel,
    sample(a) { const s = new Group(); action({ ...host, sound: () => {}, tip: () => {} }, s, a, { short: true, auto: true }, () => {}).update(0); return s },
    start(a, o) {
      cancel(); clearAway()
      gone(); made()
      if (carried) carried.s.root.visible = false
      return new Promise((resolve) => {
        active = action(host, root, a, o, (result) => {
          active = undefined
          if (carried) { carried.s.root.visible = true; carried.age = 0 }
          host.tip(null)
          resolve(result)
        })
        active.update(0)
      })
    },
    move(dx, dy) {
      active?.move(dx, dy)
    },
    wheel(step) {
      active?.wheel(step)
    },
    quarter(step) {
      if (active && 'quarter' in active) active.quarter(step)
    },
    press(down) {
      active?.press(down)
    },
    update(dt, t) {
      clearAway(); tidy(dt)
      if ((since += dt) > 5 && renderer) { since = 0; sweep(renderer, host.camera.parent) }
      takeLight(host, dt); dress(); if (host.state) { const state = host.state(); lay(); rest(dt, state); showPrep(state) } moveLamps(dt)
      const h = (0.68 * Math.tan((host.camera.fov * Math.PI) / 360)) / host.camera.zoom
      const scale = Math.min(h / 0.36, (h * host.camera.aspect) / 0.44)
      root.scale.setScalar(scale)
      root.position.set(0, -0.045 * scale, -0.68)
      const it = carried ?? leaving
      if (it) {
        const still = host.settings().reducedMotion, { x: pitch, y: yaw } = host.camera.rotation, calm = 1 - Math.exp(-dt * 7)
        it.age += dt
        // the hand comes after the eyes, a little later and never far
        turn += (MathUtils.clamp(Math.sin(yaw - lastYaw) * 2, -0.08, 0.08) - turn) * calm
        nod += (MathUtils.clamp(Math.sin(pitch - lastPitch) * 1.6, -0.05, 0.05) - nod) * calm
        lastYaw = yaw; lastPitch = pitch
        sunk += ((low ? 1 : 0) - sunk) * (still ? 1 : 1 - Math.exp(-dt * 12))
        offered += (reach.out - offered) * (1 - Math.exp(-dt * 9)) // held out to somebody: to the middle, up and away from you
        const a = still ? 9 : it.age, away = it === leaving ? ease(a / 0.5) : 0
        // up from below, a finger's breadth too far, and to rest; the fingers close on the way
        const up = it === leaving ? 0 : Math.exp(-6.5 * a) * Math.cos(5.4 * a)
        loose.value = active ? 0 : it === leaving ? ease(a / 0.18) : 1 - ease((a - 0.1) / 0.24)
        const breath = still ? 0 : it.sway * Math.sin(t * 1.5), drop = 0.53 * sunk + 0.22 * up + 0.3 * away * away
        it.s.root.position.set(((0.52 - 0.34 * offered) * h * host.camera.aspect) / scale - 0.02 * breath * 0.1, (-0.425 * h) / scale + 0.0032 * breath - drop + (still ? 0 : nod * 0.12) + 0.13 * offered, 0.005 - 0.16 * offered - 0.09 * Math.sin(Math.min(1, a / 0.3) * Math.PI * 0.5) * (it === leaving ? 1 : 0))
        it.s.root.rotation.set(0.32 * drop + 0.006 * breath + (still ? 0 : nod), still ? 0 : turn, still ? 0 : 0.007 * breath + turn * it.sway * 0.7 - 0.35 * drop)
        if (reach.sip) { const k = reach.sip, r = it.s.root; r.position.x *= 1 - 0.93 * k; r.position.y += 0.2 * k; r.position.z += 0.13 * k; r.rotation.x += 0.62 * k } // to your lips, and tipped towards you
        if (it === leaving && a > 0.5) gone()
      } else loose.value = 0
      if (waving && (active || !waving.update(dt))) { waving.dispose(); waving = undefined }
      active?.update(dt)
    },
  }
}

function action(
  host: HandsHost,
  parent: Group,
  a: HandWork,
  { short, auto, stay, tried, way = 0 }: How,
  resolve: (r: Awaited<ReturnType<Hands['start']>>) => void,
  orders?: Order[],
) {
  if (a === 'handles') return handles(host, parent, !!auto, resolve, orders)
  if (a === 'hold_post' || isOnce(a)) return once(host, parent, a, !!auto, resolve, orders)
  const s = stage(parent, host, orders)
  const { group, shape, prop } = s
  const { singlePress, reducedMotion: still } = host.settings(),
    single = singlePress || !!auto
  const speed = auto ? 3.2 : short ? 2.45 : 1
  const left = a === 'rice' || a === 'paint' ? s.hand(-1) : group()
  const right = a === 'rice' || a === 'windows' || a === 'micro' ? s.hand(1, a === 'micro' ? 0.42 : a === 'windows' ? 0.1 : 0, a === 'windows' ? 0.45 : 1) : group()
  const cream = '#ffdfa0'
  // What is poured is held in the air. The rest lies on the counter: tilted away from the eye, as a thing on a table is.
  if (a === 'rice' || a === 'paint') s.boardOf()
  if (a === 'rice') { s.root.rotation.x = LIE; s.root.position.z = -0.02 }
  let item = '',
    quality = 1,
    age = 0,
    time = 0,
    down = false,
    started = false,
    ending = -1,
    looked = false
  let label = '',
    choice = 0,
    x = 0,
    y = 0,
    travel = 0
  let tick: (dt: number) => void = () => {}
  let input: (pressed: boolean) => void = () => {}
  let stroke: (dx: number, dy: number) => void = () => {}
  /** How far the work is, 0 to 1. Never on the screen: the thing itself shows it. */
  let far = 0
  function tip(t: string, brief = '') {
    const state = ending >= 0 ? DOING[a as keyof typeof DOING] + ': done' : !started ? '' : DOING[a as keyof typeof DOING] + (far < 0.45 ? ': begun' : far < 0.85 ? ': half done' : ': nearly done')
    if (label !== t + brief + state && !auto) {
      ;(host.tip as (t: string, more: TipMore) => void)(t, { tried, brief, state })
      label = t + brief + state
    }
  }
  let putBack: () => void = () => {}
  /** Seconds since the work was done, on the clock: however fast the job goes, nothing dries at once. */
  let since = 0
  const drying = auto || short ? 0.6 : 1.05
  const eye = new Vector3(), spot = new Vector3()
  /** Where a point of the shop is seen from here, on the plane where a hand works. `near`: how much smaller things are there. */
  function seen(at: Vector3, z: number, out: Vector3) {
    s.root.updateWorldMatrix(true, false)
    s.root.worldToLocal(host.camera.getWorldPosition(eye)); s.root.worldToLocal(out.copy(at).applyMatrix4(frames.shop.group.matrix))
    const near = (z - eye.z) / Math.min(-0.05, out.z - eye.z); out.sub(eye).multiplyScalar(near).add(eye); return near
  }
  /** Seconds since one had seen enough of the painting. Any key does it, or three seconds. */
  let leave = 0
  const enough = (e: KeyboardEvent) => { if (ending < 0 || since < 0.9 || e.repeat || looked) return; looked = true; e.preventDefault(); e.stopImmediatePropagation() }
  if (stay) addEventListener('keydown', enough, { capture: true })
  function finish(cancel = false) {
    putBack(); removeEventListener('keydown', enough, { capture: true })
    // the shop takes its own pot and kettle back a moment after this picture: until then these stay, or there is a hole for one picture
    if (cancel) s.dispose(); else spent.push(s)
    resolve(cancel ? null : { item, quality: clamp(quality, 1, 0.35) })
  }
  function done(sound: Parameters<HandsHost['sound']>[0]) {
    if (ending >= 0) return
    ending = 0
    host.sound(sound)
    tip('')
  }
  function steam(x: number, y: number, z: number) {
    const cloud = group(x, y, z)
    const curls = [0, 1, 2].map(() => s.own(new PlaneGeometry(0.036, 0.105), new MeshBasicNodeMaterial({ map: wisp(), transparent: true, depthWrite: false, opacity: 0 }), cloud))
    return (visible: boolean) => {
      cloud.visible = visible
      curls.forEach((v, i) => {
        const phase = still ? 0.45 : (age * 0.45 + i * 0.38) % 1
        v.position.set((i - 1) * 0.03, 0.03 + phase * 0.075, 0)
        v.scale.set(0.8 + phase * 0.7, 0.7 + phase * 0.5, 1)
        ;(v.material as MeshBasicNodeMaterial).opacity = 0.75 * Math.sin(phase * Math.PI)
      })
    }
  }
  const kinds =
    a === 'oden' ? ['daikon', 'egg', 'konnyaku', 'chikuwa', 'mochi', 'kombu'] : ['salmon', 'plum', 'plain']
  /** Behind the counter one sees the pot from its other side: what lies left in it is on the right. */
  const flipped = () => a === 'oden' && host.camera.getWorldDirection(v1).transformDirection(frames.shop.inv).z > 0
  if (flipped()) { x = 2; y = 1 }
  function wheel(step: number) {
    if (started || (a !== 'oden' && a !== 'rice')) return
    choice = (choice + kinds.length + Math.sign(step)) % kinds.length
    const seat = flipped() ? kinds.length - 1 - choice : choice
    x = seat % 3
    y = Math.floor(seat / 3)
    host.sound('ui')
  }
  if (a === 'oden') {
    // the pot on the counter stays where it is, with all that is in it; the ladle and the bowl come to it
    const pan = panOf(), place = group()
    if (pan) { place.add(pan.object); keepThere(place) }
    const mine = kinds.map((k) => pan?.pieces.find((q) => q.name === 'oden_' + k)), size = [0.09, 0.083, 0.093, 0.111, 0.088, 0.12]
    const food = kinds.map((kind, i) => { const piece = prop('oden_' + kind, size[i]!, 0, 0, 0.1); piece.visible = false; return piece })
    const cell = (i: number) => spot.set(-1.3 + ((i % 3) - 1) * 0.216, 1.03, -1.6 + (Math.floor(i / 3) - 0.5) * 0.19)
    const label = s.flat(new PlaneGeometry(0.17, 0.0425), slip(kinds[0]!), 0, 0, 0), up = kinds.map(() => 0)
    const bowl = group(-0.185, -0.175, 0.109)
    bowl.rotation.x = 0.5
    const dry = prop('bowl_empty', 0.171, 0, 0, 0, bowl)
    const broth = prop('bowl_broth', 0.171, 0, 0, 0, bowl)
    s.support(-1, 0.064, 0.05, bowl).position.y = -0.035
    const wrist = group(), ladle = group(0, 0, 0, wrist)
    wrist.rotation.x = LIE
    const spoon = prop('ladle', 0.298, 0.108, 0.016, 0.018, ladle); spoon.rotation.x = 0.89; wrist.name = 'job ladle'; bowl.name = 'job bowl'; food.forEach((f) => { f.name = 'job food' }) /* tools/game/touch-check.mjs */
    s.grip(1, 0.009, -1.43, ladle, [0.66, -0.74, -0.16], 1.05).position.set(0.192, 0.032, 0.036)
    // under the surface of the broth the ladle and what lies in it go brown, and are gone
    for (const o of [spoon, ...food]) o.traverse((m) => { if (m instanceof Mesh) m.material = dips(m.material) })
    /** The bottom of its cup, from the wrist. */
    const cup = new Vector3(-0.002, -0.017, -0.002)
    const load = s.own(new CircleGeometry(0.03, 28), liquidPaint('#e2a84c', '#a8651f', 0.25), ladle); load.position.set(-0.002, -0.004, 0.014); load.rotation.x = -0.68
    const waves = pan ? s.flat(new PlaneGeometry(0.645, 0.365).rotateX(-Math.PI / 2).translate(POT[0], 0, POT[2]), ringPaint(), 0, POT[1] + 0.0016, 0, place) : null
    const drops = [0, 1, 2].map(() => s.own(new SphereGeometry(0.0036, 10, 8).scale(1, 1.6, 1), liquidPaint('#e9b45c', '#a8651f', 0.4)))
    /** When each ring began, on the clock of the job. */
    const began = rings.map(() => -9); let clock = 0, wet = 0
    const ringAt = (i: number, x: number, z: number, wide: number) => { began[i] = clock; rings[i]!.value.set(x, z, 0, wide) }
    const mist = steam(-0.185, -0.105, 0.19), from = new Vector3(), q0 = new Quaternion(), q2 = new Quaternion()
    // Everything over the pot is counted in the room, and shown on the line from the eye at the distance of a hand: `near` times as large.
    let near = 1
    const inHand = (at: Vector3, out: Vector3) => s.root.worldToLocal(out.copy(at).applyMatrix4(frames.shop.group.matrix)).sub(eye).multiplyScalar(near).add(eye)
    const goal = new Vector3(), bottom = new Vector3(), hover = new Vector3(), across_ = new Vector3(), to = new Vector3(), last = new Vector3()
    const seam = group(0, 0, 0, ladle); seam.name = 'job cup'; seam.position.copy(cup)

    let lifting = false,
      lift = 0,
      rough = 0
    input = (pressed) => {
      if (pressed && !started) {
        started = true
        item = 'oden_' + kinds[choice]
      }
      if (!pressed && started && !single && !lifting) {
        lifting = true
        quality -= 0.48 * (1 - clamp(time / 1.3))
      }
    }
    stroke = (dx, dy) => {
      if (lifting) rough += Math.max(0, Math.hypot(dx, dy) - 12)
    }
    tick = (dt) => {
      const f = food[choice]!, own = mine[choice]
      if (pan) { keepThere(place); pan.alone() }
      dry.visible = lift < 2.58
      broth.visible = !dry.visible
      if (single && time >= 1.35) lifting = true
      if (lifting && time >= 1.25) lift += dt // let go too early, the ladle still goes all the way in
      const across = ease((lift - 0.95) / 1.15), tilt = ease((lift - 2.1) / 0.54), away = ease(ending / 0.55), come = still ? 1 : ease(age / 0.45)
      // down beside the piece, in under it, and straight up with it
      const down = ease((time - 0.25) / 0.6), under = ease((time - 0.7) / 0.5), rise = ease(lift / 0.85)
      clock += dt
      s.root.updateWorldMatrix(true, false); s.root.matrixWorld.decompose(v1, q1, v2); const unit = v2.x
      s.root.worldToLocal(host.camera.getWorldPosition(eye)); s.root.worldToLocal(spot.set(...POT).applyMatrix4(frames.shop.group.matrix)); near = (0.1 - eye.z) / Math.min(-0.05, spot.z - eye.z)
      { const h = host.camera.getWorldPosition(spot).y, y = v1.set(...POT).applyMatrix4(frames.shop.group.matrix).y; surfaceAt.value = lift < 1.2 && pan ? h + (y - h) * near : -1e6 }
      const mid = own ? own.at : cell(choice)
      // to the right, and towards you, as you stand
      across_.set(1, 0, 0).applyQuaternion(q1).transformDirection(frames.shop.inv).setY(0).normalize()
      // while you choose, the ladle waits beside the pot, out of the way of what you look at
      const go = ease(time / 0.5); hover.set(POT[0], POT[1] + 0.13, POT[2]).addScaledVector(across_, 0.47)
      goal.copy(mid).addScaledVector(across_, 0.065 * (1 - under)).lerp(hover, 1 - go).setY(POT[1] + 0.13 - 0.185 * down + 0.19 * rise)
      // the one you mean comes up out of the broth, and its name lies beside it
      mine.forEach((q, i) => { if (!q) return; up[i]! += ((i === choice && !started ? 1 : 0) - up[i]!) * (still ? 1 : 1 - Math.exp(-dt * 11)); q.object.position.copy(q.at); q.object.position.y += 0.028 * up[i]! })
      label.visible = !!pan && !started && age > 0.45
      if (label.visible) { label.material = slip(kinds[choice]!); label.scale.setScalar(near * 1.05); inHand(v1.copy(mid).setY(POT[1] + 0.02), label.position); label.position.y += (choice < 3 === flipped() ? -0.082 : 0.082) * near; /* the back row has its name above it, or it would lie on what is in front */ label.position.z += 0.02 }
      ladle.rotation.z = 0.3 - 0.32 * rise + tilt * 0.62
      inHand(goal, bottom); seam.userData.near = near
      to.copy(cup).applyEuler(ladle.rotation).applyEuler(wrist.rotation)
      const arc = 0.035 * Math.sin(across * Math.PI)
      wrist.position.copy(bottom).sub(to).lerp(v1.set(-0.136, -0.075, 0.14), across)
      wrist.position.x += 0.23 * away + 0.12 * (1 - come); wrist.position.y += arc + 0.105 * away - 0.3 * (1 - come)
      bottom.copy(to).add(wrist.position)
      // the surface: a ring where it goes in, one where it comes out, a small one for each drop
      const inIt = pan && goal.y < POT[1] ? 1 : 0
      if (inIt !== wet) { wet = inIt; ringAt(inIt ? 0 : 1, goal.x, goal.z, inIt ? 0.17 : 0.2); if (inIt) host.sound('ladle') }
      rings.forEach((r, i) => { r.value.z = Math.min(2, (clock - began[i]!) / (i < 2 ? 1.15 : 0.7)) })
      if (waves) waves.visible = rings.some((r) => r.value.z < 1)
      drops.forEach((d, i) => {
        const u = pan ? (lift - 0.72 - i * 0.2) / 0.24 : -1; d.visible = u >= 0 && u < 1; if (!d.visible) { if (u >= 1 && i < 2 && began[2 + i]! < 0) ringAt(2 + i, last.x, last.z, 0.07); return }
        last.copy(goal); v1.copy(goal); v1.y += (POT[1] - goal.y) * u * u; inHand(v1, d.position); d.scale.setScalar(1 - 0.2 * i)
      })
      load.visible = lift > 0.35 && lift < 2.72; { const left = ease((lift - 2.3) / 0.4); load.scale.set(1 - 0.35 * left, 1 - 0.6 * left, 1 - 0.6 * left) }
      // the piece you chose: it leaves its place in the pot, and at the end the next one comes up there
      if (own) { own.object.visible = !lift || ending >= 0; if (ending >= 0 && !still) own.object.position.y -= 0.07 * (1 - ease(ending / 0.7)) }
      f.visible = lift > 0
      if (lift > 0) {
        // it lies where it lay until the cup has it, and stays in the cup until the cup is over the bowl
        const has = ease(lift / 0.3), fall = ease((lift - 2.37) / 0.48), grow = own ? (own.size * near) / unit / size[choice]! : 1
        const lies = from.set(0, 1, 0).transformDirection(frames.shop.group.matrix).applyQuaternion(q2.copy(q1).invert()).multiplyScalar((0.044 * near) / unit * (1 - 0.35 * across)).add(bottom)
        if (own) f.position.copy(inHand(own.at, v1)).lerp(lies, has); else f.position.copy(lies)
        f.position.lerp(v1.set(-0.185, -0.159, 0.125), fall)
        q0.setFromEuler(f.rotation.set([1.32, 0.49, 0.22, 0.48, 0.2, 0.6][choice]! + LIE, 0, 0))
        if (own) { q2.copy(q1).invert().multiply(own.object.getWorldQuaternion(new Quaternion())); f.quaternion.slerpQuaternions(q2, q0, across) } else f.quaternion.copy(q0)
        f.scale.setScalar((grow + (1 - grow) * across) * (1 - 0.18 * has * (1 - fall))) // so that the rim of the ladle shows round it
        if (ending >= 0) f.position.set(-0.185, -0.159, 0.125)
        if (lift >= 2.85 && ending < 0) {
          quality -= rough * 0.001
          done('drop')
        }
      }
      mist(lift >= 2.78)
      far = clamp(time / 1.35) * 0.4 + clamp(lift / 2.85) * 0.6
      if (ending < 0)
        if (!started) tip(kinds[choice] + ' · Scroll to choose. ' + (single ? 'Press to serve' : 'Hold to dip'), kinds[choice])
        else tip(lifting || single || time < 1.25 ? '' : 'Let go to lift')
    }
  } else if (a === 'rice') {
    const options = kinds.map((k, i) => prop('onigiri_' + k, 0.098, (i - 1) * 0.153, 0.103, 0.057))
    // the cloth for wet hands
    prop('towel', 0.118, 0.226, 0.005, 0.02).rotation.set(Math.PI / 2, 0, 0, 'ZXY')
    const ball = prop('rice_ball', 0.148, 0, -0.049, 0.085)
    const pulse = shape('#f3dcae', 0.207, 0.185, 0.012, 0, -0.049, 0.02, s.root, true)
    let count = 0,
      last = 0,
      interval = 0
    function pressRice() {
      if (count === 1) interval = time - last
      if (count === 2 && !single) quality -= Math.abs(time - last - interval) * 0.52
      last = time
      count++
      host.sound('rice')
    }
    input = (p) => {
      if (!p || count === 3) return
      if (!started) {
        started = true
        item = 'onigiri_' + kinds[choice]
      } else if (!single) pressRice()
    }
    tick = () => {
      if (single && started && count < 3 && time > count + 1) pressRice()
      const beat = single ? 0 : Math.pow(0.5 + 0.5 * Math.cos((tau * time) / (short ? 2 : 1) /* quick hands, but no quick breath */), 3)
      const push = count ? Math.sin(Math.PI * clamp((time - last) / 0.55)) : 0
      pulse.scale.setScalar(1 + (still ? 0 : beat * 0.13))
      const breath = started && count < 3 ? 0.085 * beat * (1 - push) : 0 // the rice itself, for whoever is told to look at it
      ball.rotation.z = ((count - ease(1 - (time - last) / 0.5)) * tau) / 3
      ball.scale.set(1 + 0.12 * push + breath, 1 - 0.23 * push + breath, 1 + breath)
      if (count === 3 && time - last > 0.47 && ending < 0) {
        ball.visible = false
        done('put')
      }
      options.forEach((o, i) => {
        o.visible = ending < 0 || i === choice
        o.scale.setScalar(ending >= 0 ? 1.64 : i === choice ? 1.28 : 0.82)
        if (ending >= 0) o.position.copy(ball.position)
      })
      for (const [i, h] of [left, right].entries())
        h.position.set((i ? 1 : -1) * (0.135 - 0.043 * push), -0.09, 0.117)
      far = count / 3
      if (ending < 0)
        if (!started) tip(kinds[choice] + ' · Scroll to choose. Press to shape', kinds[choice])
        else tip(single || count === 3 ? '' : 'Press as the rice swells')
    }
  } else if (a === 'micro') {
    // the oven stands on the bench where the real one is; only the right hand comes to it
    const o = oven(s, host)
    const at = new Vector3(), eye = new Vector3(), want = new Vector3()
    let ready = false, first = true
    item = 'bento_hot'
    stroke = (dx, dy) => {
      if (!started) travel = clamp(travel + Math.hypot(dx, dy) / 145)
    }
    input = (p) => {
      if (p && single) travel = 1
      if (p && ready) done('latch')
    }
    tick = (dt) => {
      if (travel >= 1 && !started) {
        started = true
        host.sound('microwave')
      }
      if (time > 3.75 && !ready) {
        ready = true
        host.sound('ding')
      }
      if (single && time > 4.05) done('latch')
      const open = ease(ending / 0.52)
      o.place()
      o.run(-4 * travel * (1 - clamp(time / 3.75)), started && !ready, ready, open)
      o.steam(ending < 0 ? 0 : clamp(ending / 0.3), still ? 0.4 : age)
      // where the hand has business: at the dial, away while it runs, then at the handle
      const away = started && !ready
      if (ready) o.handle(at); else o.dial(at)
      // on the line from the eye to it, at the distance a hand is held
      s.root.updateWorldMatrix(true, false)
      s.root.worldToLocal(at)
      s.root.worldToLocal(host.camera.getWorldPosition(eye))
      want.copy(at).sub(eye).multiplyScalar((0.09 - eye.z) / (at.z - eye.z)).add(eye)
      want.x += 0.062; want.y -= 0.054
      if (away) { want.x += 0.03; want.y -= 0.1 - (still ? 0 : 0.003 * Math.sin(age * 1.6)) } // resting on the worktop, in the warm light
      if (ending > 0.6) want.y -= ease((ending - 0.6) / 0.3) * 0.3
      if (first) right.position.copy(want)
      else right.position.lerp(want, 1 - Math.exp(-dt * (open > 0 ? 30 : 9)))
      first = false
      right.rotation.z = ready || away ? 0 : -0.9 * travel
      far = ready ? 1 : clamp(time / 3.75) * 0.84
      if (ending < 0) tip(ready ? (single ? '' : 'Press to open') : started ? '' : single ? 'Press to heat' : 'Move to turn the dial')
    }
  } else if (a === 'coffee' || a === 'tea' || a === 'kettle') {
    const kettle = a === 'kettle', tea = a === 'tea'
    item = kettle ? '' : a + '_cup'
    const cup = group(-0.057, -0.07, 0.118)
    /** A disc lying level in the cup. */
    const disc = (r: number, paint: MeshBasicNodeMaterial, y = 0) => { const m = s.own(new CircleGeometry(r, 40).rotateX(-Math.PI / 2), paint, cup); m.position.y = y; return m }
    cup.rotation.x = 0.39
    const width = kettle ? 0.257 : tea ? 0.142 : 0.159
    // the kettle in the shop is the one in the hand: lifted off its place, and put back
    const K = kettle ? 0.6 : 0.72, kettleBody = a === 'coffee' ? null : shopKettle(kettle ? 'open' : 'whole'), lid = kettle ? shopKettle('lid') : null, pot0 = group(), lid0 = group()
    if (kettleBody) pot0.add(kettleBody)
    if (lid) lid0.add(lid)
    const empty = kettle && kettleBody ? group(0, 0, 0, cup) : prop(kettle ? 'kettle_open' : a + '_empty', width, kettle ? -0.004 : 0, 0, 0, cup)
    const full = kettle ? null : prop(item, width, 0, 0, 0, cup)
    const bottom = kettle ? -0.03 : -0.047
    const top = kettle ? 0.03 : tea ? 0.036 : 0.045
    const radius = kettle ? 0.0365 : tea ? 0.056 : 0.058
    const surface = disc(radius, kettle ? liquidPaint('#b8e6f0', '#5a9db4', 0.8) : tea ? liquidPaint('#f0a62c', '#a9500f', 0.75) : liquidPaint('#7a4022', '#351509'), bottom)
    const ripple = disc(0.03, ripples())
    let palm: Group | undefined, water: Object3D | undefined
    if (kettle) {
      palm = s.support(-1, 0.072, 0.052, cup)
      if (kettleBody) {
        // the inside and the water in it belong to the kettle, wherever it goes
        s.well(kettleAt.hole, 0.075 / K, pot0).position.y = kettleAt.brim
        water = s.own(new CircleGeometry(radius / K, 40).rotateX(-Math.PI / 2), surface.material as MeshBasicNodeMaterial, pot0); water.position.y = (top + 0.064) / K
      }
    } else {
      s.grip(-1, tea ? 0.064 : 0.061, 0, cup).position.y = -0.012
    }
    const pourer = group(-0.057, 0.083, 0.124)
    // Pivot at the lip so the stream meets it at every wrist angle.
    const span = tea ? 0.251 : 0.214
    const vessel = tea && kettleBody ? group(kettleAt.spout[0] * K, -kettleAt.spout[1] * K, 0, pourer) : prop(tea ? 'tea_kettle' : kettle ? 'water_jug' : 'coffee_pot', span, span/2 - 0.003, tea ? -0.035 : -0.044, 0, pourer)
    if (a === 'coffee') s.coffeeIn(vessel)
    // seen from the side: the palm on top of the bamboo, the fingers closed over it towards you, the wrist off to the right
    const inFist = tea && kettleBody ? group() : null
    if (inFist) s.hold('kettle handle', 1, () => Array.from({ length: 900 }, (_, i) => { const t = i * 2.39996; return [0.3 * (i / 899 - 0.5), Math.cos(t) * 0.0105, Math.sin(t) * 0.0105] as V3 }), { ...grips.wrap, ...thin, fingers: [0.2, 0.75, 0.65], palm: [0, -0.65, 0.75], arm: [0.95, -0.12, -0.2] }, inFist)
    const fist = inFist ? inFist : (s.grip(1, 0.012, 0, pourer).position.set(span-0.015, tea ? -0.043 : -0.051, 0), null)
    /** From where it stands (0) into the hand (1): `at` is the foot of the kettle there, `turn` how it is held. */
    const P0 = new Vector3(), P1 = new Vector3(), S0 = new Vector3(), Q0 = new Quaternion(), Q1 = new Quaternion(), Q2 = new Quaternion(), axis = new Vector3(0, 1, 0)
    const carryKettle = (o: Group, hold: Group, yaw: number, k: number, foot = 0) => {
      s.root.updateWorldMatrix(true, true); s.root.matrixWorld.decompose(P0, Q0, S0); const unit = 1 / S0.x
      s.root.worldToLocal(P0.copy(KETTLE).applyMatrix4(frames.shop.group.matrix)); Q0.invert()
      s.root.worldToLocal(hold.localToWorld(P1.set(0, foot, 0))); hold.getWorldQuaternion(Q1); Q2.copy(Q0).multiply(Q1).multiply(Q1.setFromAxisAngle(axis, yaw))
      o.position.lerpVectors(P0, P1, k); o.position.y += 0.05 * Math.sin(k * Math.PI); o.quaternion.slerpQuaternions(Q0, Q2, k); o.scale.setScalar(unit + (K - unit) * k)
    }
    const stream = s.stream(tea ? '#b5651f' : kettle ? '#7fbfd2' : '#4a2212')
    // how full: a gold line painted inside the cup, just under the rim
    const wall = tea ? 0.0555 : 0.0568
    if (!kettle) s.ring(wall, top - 0.0018, cup)
    const mist = steam(-0.057, 0.012, 0.177)
    // what is left to fall when the pouring stops
    const beads = [0, 1, 2].map(() => s.own(new SphereGeometry(0.0034, 10, 8).scale(1, 1.7, 1), liquidPaint(tea ? '#e0902a' : kettle ? '#b8e6f0' : '#5a2c16', tea ? '#b5651f' : kettle ? '#7fbfd2' : '#3a190c', 0)))
    let fell: [number, number] | null = null
    // Held on past the line it runs over: down the cup and onto the counter, and the hand that poured wipes it up. The cup is as good as any other
    const spill = kettle || single ? null : (() => {
      const paint = tea ? liquidPaint('#e0902a', '#a9500f', 0.6) : liquidPaint('#6b371c', '#351509', 0.6), there = group(), blob = new CircleGeometry(1, 40).rotateX(-Math.PI / 2), at = blob.attributes.position!
      for (let i = 1; i < at.count; i++) { const t = Math.atan2(at.getZ(i), at.getX(i)), r = 1 + 0.16 * Math.sin(3 * t + 1) + 0.1 * Math.sin(5 * t + 2.4); at.setXYZ(i, at.getX(i) * r, 0, at.getZ(i) * r) }
      const runs = [-0.75, 0.05, 0.8].map((a) => { const m = s.own(new SphereGeometry(0.0042, 10, 10).scale(1, 1, 0.55), paint, cup); m.rotation.y = a; m.visible = false; m.position.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(tea ? 0.069 : 0.0625); return m })
      const lies = s.flat(blob, paint.clone(), 0, 0, 0, there); (lies.material as MeshBasicNodeMaterial).depthNode = null; lies.visible = false
      const falling = [0, 1, 2].map(() => { const m = s.own(new SphereGeometry(0.0036, 10, 8).scale(1, 1.7, 1), paint); m.visible = false; return m })
      const wiper = group(0.3, -0.6, 0.09), palm = s.hand(1, 0.1, 0.45); wiper.add(palm); palm.position.set(0.046, -0.028, 0.042); palm.rotation.z = 0.72
      const cloth = prop('towel', 0.17, 0.012, 0.012, -0.012, wiper); cloth.rotation.set(1.05, 0, 0); cloth.scale.set(1, 0.55, 1.15); wiper.visible = false
      const place = new Vector3(), foot = new Vector3(), hand = new Vector3(), TOP = 0.953; let set = false, front = false
      return { /** How much ran over, 0 to 1. */ much: 0, /** Seconds since the pouring stopped. */ wiped: -1, draw(dt: number) {
        if (!this.much) return
        keepThere(there); s.root.updateWorldMatrix(true, false)
        if (!set) { // on the counter under the cup, as you see it: the one in front of you or the one at the wall
          set = true; host.camera.getWorldPosition(eye).applyMatrix4(frames.shop.inv); s.root.localToWorld(foot.set(-0.057, -0.2, 0.118)).applyMatrix4(frames.shop.inv).sub(eye)
          place.copy(foot).multiplyScalar((TOP - eye.y) / Math.min(-0.05, foot.y)).add(eye); front = eye.z > -1.3 || (eye.z < -1.9 && foot.z > 0)
          place.set(clamp(place.x, 2.9, -1.6), TOP, front ? clamp(place.z, -1.34, -1.86) : clamp(place.z, -3.03, -3.3)); if (!front) place.addScaledVector(foot.set(1, 0, 0).transformDirection(s.root.matrixWorld).transformDirection(frames.shop.inv).setY(0).normalize(), 0.16) // at the wall the cup would hide it
        }
        const w = this.wiped, sweep = w < 0 ? 0 : ease((w - 0.34) / 0.42), m = this.much * (1 - sweep)
        runs.forEach((r, i) => { const long = 0.075 * clamp(this.much * 1.5 - i * 0.22) * (1 - sweep); r.visible = long > 0.002; r.scale.y = 1 + long / 0.0084; r.position.y = top + 0.001 - long / 2 })
        lies.visible = m > 0.01; const r = 0.03 + 0.055 * this.much; lies.position.copy(place); lies.position.x -= r * sweep * Math.sign(eye.z - place.z || 1); lies.scale.set(r * Math.max(0.01, 1 - sweep), 1, r * 0.62)
        const near = seen(place, 0.1, hand); falling.forEach((d, i) => { const u = (age * 2.6 + i * 0.37) % 1; d.visible = w < 0 && this.much > 0.12; if (d.visible) d.position.set(-0.057 + (i - 1) * 0.021 + (hand.x + 0.057) * u * u, -0.13 + (hand.y + 0.13) * u * u, 0.125) })
        wiper.visible = w >= 0
        if (w >= 0) { const come = ease(w / 0.32) * (1 - ease((w - 0.8) / 0.3)); wiper.position.set(hand.x + (0.1 - (front ? 0.2 : 0.12) * sweep) * Math.min(1.3, near + 0.35) + 0.16 * (1 - come), hand.y + 0.01 - 0.42 * (1 - come), front ? 0.13 : 0.2); wiper.rotation.z = still ? 0 : 0.1 * Math.sin(sweep * Math.PI) }
        void dt
      } }
    })()
    const FULL = 4.1
    // the shop's kettle is in your hand: its shadow stays where it stood
    const hob = a === 'coffee' ? null : s.flat(new CircleGeometry(0.15, 40).rotateX(-Math.PI / 2), lifted(), 0, 0, 0)
    input = (p) => {
      if (p && !started) {
        started = true
        host.sound(a === 'coffee' ? 'coffee' : 'pour')
      }
      if (!p && started && !single && !kettle) {
        quality -= Math.abs(time - 3.85) * 0.44
        stop()
      }
    }
    const stop = () => {
      if (!spill?.much) return done('cup')
      if (spill.wiped >= 0 || ending >= 0) return
      spill.wiped = 0; quality = 0.4 /* n02.night and others have a line for a cup that is not up to the line: quality=0 */; host.sound('wipe')
    }
    tick = (dt) => {
      /** The pouring is over: since when. */
      const wiping = !!spill && spill.wiped >= 0
      if (wiping) { spill.wiped += dt; if (spill.wiped >= 1.05) done('cup') }
      const over = wiping ? spill.wiped + 0.15 : ending
      const up = still ? 1 : ease(age / 0.45) * (1 - ease((over - 0.3) / 0.46)), rise = still ? 1 : ease(age / 0.45)
      cup.position.y = -0.07 - 0.45 * (1 - rise) + (kettle ? 0.45 * (1 - rise) : 0)
      if (time >= 3.85 && (single || kettle)) done('cup')
      if (spill && time > FULL && !wiping && ending < 0) { if (!spill.much) host.sound('drop'); spill.much = clamp((time - FULL) / 0.65, 1, 0.05); if (time > FULL + 0.65) stop() }
      const amount = ending >= 0 ? 1 : clamp((time - 0.18) / 3.67, 1.05)
      const pour = started && time > 0.18 && ending < 0 && !wiping
      if (full) full.visible = ending >= 0
      empty.visible = !full || ending < 0
      if (hob) { hob.visible = up > 0.5; s.root.updateWorldMatrix(true, false); s.root.matrixWorld.decompose(v1, q1, v2); s.root.worldToLocal(hob.position.set(KETTLE.x, KETTLE.y - 0.0008, KETTLE.z)); hob.quaternion.copy(q1).invert(); hob.scale.setScalar(1 / v2.x) }
      surface.visible = amount > 0 && empty.visible
      surface.position.y = bottom + amount * (top - bottom)
      surface.scale.setScalar(tea || kettle ? 1 : 0.77 + 0.2 * amount)
      ripple.visible = pour && surface.visible
      ripple.position.y = surface.position.y + 0.0016
      ripple.scale.setScalar(Math.min(1, (radius * surface.scale.x) / 0.04))
      const tipOver = ease(time / 0.26) * (1 - ease(over / 0.34))
      pourer.rotation.z = 0.04 + tipOver * (0.53 + 0.15 * amount)
      pot.tip.value = pourer.rotation.z
      pot.level.value = 0.083 - 0.02 * amount - 0.006 * tipOver
      pourer.position.y = (kettle && kettleBody ? 0.175 : tea && kettleBody ? 0.093 /* the hand stays in the picture */ : 0.113) - 0.03 * tipOver
      if (!tea) pourer.position.x = -0.057 + (wiping || spill?.much ? 0.62 * ease((over - 0.12) / 0.4) : 0) // the pot is put aside
      stream.visible = pour
      if (kettleBody) {
        kettleHeld.value = up
        if (tea) {
          carryKettle(pot0, vessel, Math.PI, up)
          fist!.position.set(0, kettleAt.handle, 0).applyQuaternion(pot0.quaternion).multiplyScalar(pot0.scale.x).add(pot0.position); fist!.rotation.z = pourer.rotation.z * up
        } else {
          carryKettle(pot0, cup, 0.55, up, -0.064)
          // the lid waits on the counter, beside the coaster
          s.root.worldToLocal(P1.copy(KETTLE).add(v1.set(0.31 * up, -0.176 * ease((up - 0.5) * 2) + 0.12 * Math.sin(up * Math.PI), 0.1 * up)).applyMatrix4(frames.shop.group.matrix)); lid0.position.copy(P1); lid0.quaternion.copy(Q0); lid0.scale.setScalar(1 / S0.x)
          pourer.position.x = -0.057; pourer.position.y -= 0.5 * (1 - up); surface.visible &&= up > 0.9
          palm!.position.y = -0.066 - 0.45 * (1 - up); water!.visible = amount > 0 && ending >= 0 && up <= 0.9
        }
      }
      const end = cup.position.y + surface.position.y * Math.cos(cup.rotation.x)
      const wobble = still ? 0 : Math.sin(age * 31) * 0.05 + Math.sin(age * 19) * 0.04
      stream.position.set(-0.057, pourer.position.y, 0.126)
      stream.scale.set(1 + wobble, (pourer.position.y - end) * ease((time - 0.18) / 0.14), 1 - wobble)
      mist(!kettle && amount > 0.3)
      if (over >= 0 && started && !fell) fell = [pourer.position.y, end]
      beads.forEach((b, i) => {
        // one after the other off the lip, faster as they fall, gone when they reach the surface
        const u = fell ? (over - i * 0.11) / 0.3 : -1
        b.visible = u >= 0 && u < 1
        if (b.visible) { b.position.set(-0.059 - 0.006 * i * i * 0.5, fell![0] + (fell![1] - fell![0]) * u * u, 0.126); b.scale.setScalar(1 - 0.22 * i) }
      })
      spill?.draw(dt)
      if (fist && wiping) fist.visible = spill.wiped < 0.62
      far = clamp(amount)
      if (ending < 0) tip(single || kettle ? (started ? '' : 'Press to fill') : started ? (spill?.much ? '' : 'Let go at the gold line') : 'Hold to pour ' + a)
    }

  } else {
    const sheet = a === 'paint' || a === 'windows' || a === 'floor' ? paper(s, a, a === 'paint' ? host.painting?.() : undefined, host.camera.fov, host.camera) : null
    const tool = group()
    let mop: ((dt: number) => void) | null = null
    const lamps = shopLanterns(), beside = new Vector3()
    if (a === 'broth') {
      prop('ladle', 0.285, 0.104, 0.016, 0.016, tool).rotation.x = 0.82
      s.grip(1, 0.009, -1.43, tool).position.set(0.184, 0.032, 0.031)
    } else if (a === 'lanterns') {
      // three lanterns hang from the beam: they come down on their cords
      putBack = () => { lampWish.down = 0 }
      for (const i of [-1, 1])
        shape(cream, 0.15, 0.015, 0.013, 0.05, i * 0.008, 0, tool).rotation.z = i * 0.22
      // tongs, held as tongs: the thumb in front, the finger ends round the other side
      s.hold('tongs', 1, () => Array.from({ length: 700 }, (_, i) => { const t = i / 699, k = i * 2.39996; return [0.055 + t * 0.07, 0.012 * Math.cos(k), 0.007 * Math.sin(k)] as [number, number, number] }), { ...grips.pinch, at: [0.15, -0.05, 0], shut: [1.2, 1.3, 0.9] }, tool)
    } else if (a === 'windows') {
      // a folded cloth, flat on the glass, with the whole palm on it
      const cloth = prop('towel', 0.215, 0.012, 0.012, -0.012, tool)
      cloth.rotation.set(1.42, 0, 0); cloth.scale.set(1, 0.55, 1.15)
    }
    else if (a === 'floor') {
      // the head lies flat on the tiles where the eye points; the pole comes back up to the hand
      const there = group(), head = s.goods(mopHead(host.prop('mop')), there), pole = s.turned('#a56a3c', [[0, 0], [0.0125, 0], [0.0135, 1], [0, 1]], 0, 0, 0, there), fist = group()
      head.name = 'job mop head'; s.hold('mop pole', 1, () => Array.from({ length: 900 }, (_, i) => { const t = i * 2.39996; return [Math.cos(t) * 0.0108, 0.3 * (i / 899 - 0.5), Math.sin(t) * 0.0108] as V3 }), { ...grips.wrap, ...thin, arm: [0.1, -0.78, -0.6] }, fist)
      const p = new Vector3(), foot = new Vector3(), top = new Vector3(), hand = new Vector3(), way = new Vector3(), right = new Vector3(), m = new Matrix4(), was = new Vector3()
      let swish = 0
      mop = (dt) => {
        keepThere(there); s.root.updateWorldMatrix(true, false)
        const out = Math.max(1 - (still ? 1 : ease(age / 0.4)), still ? 0 : ease(since / 0.4)), toRoom = (v: Vector3) => s.root.localToWorld(v).applyMatrix4(frames.shop.inv)
        host.camera.getWorldPosition(eye).applyMatrix4(frames.shop.inv)
        toRoom(p.set(x, y, -0.05)).sub(eye); if (p.y > -0.2) p.y = -0.2
        p.multiplyScalar(-eye.y / p.y); const far = Math.hypot(p.x, p.z), k = Math.min(1, 2.9 / far); p.x *= k; p.z *= k; p.add(eye); p.x = clamp(p.x, 1.2, -1.2)
        toRoom(right.set(1, 0, 0)).sub(toRoom(way.set(0, 0, 0))).setY(0).normalize(); p.lerp(way.set(eye.x, 0, eye.z).addScaledVector(right, 0.25), out); p.y = 0.002 // it comes from your feet and goes back there
        const side = way.copy(p).sub(was).dot(right) / Math.max(dt, 0.001); was.copy(p); swish += (clamp(side * 0.25, 0.7, -0.7) - swish) * (1 - Math.exp(-dt * 9))
        head.position.copy(p); head.rotation.y = still ? 0 : swish
        foot.copy(p).setY(0.2); hand.set(0.17 + 0.5 * x + 0.3 * out, -0.2 + 0.2 * y - 0.3 * out, 0.0); fist.position.copy(hand)
        toRoom(top.copy(hand)); way.copy(top).sub(foot); const long = way.length(); way.normalize()
        pole.position.copy(foot); pole.quaternion.setFromUnitVectors(v1.set(0, 1, 0), way); pole.scale.y = long + 0.3
        // the hand is closed round the pole, thumb towards the head of the mop
        way.copy(s.root.worldToLocal(foot.applyMatrix4(frames.shop.group.matrix))).sub(hand).normalize(); v1.set(0, 1, 0).addScaledVector(way, -way.y).normalize(); fist.quaternion.setFromRotationMatrix(m.makeBasis(right.crossVectors(way, v1), way, v1))
      }
    } else {
      prop('brush', 0.235, 0.101, 0.058, 0, tool).rotation.z = 0.51
      s.grip(1, 0.008, -1.06, tool).position.set(0.13, 0.075, 0)
    }
    // grey foam on the broth, gone by the last stroke: it lies on the pot that stands on the counter
    const foam = a === 'broth' ? FOAM.map(() => s.foam()) : []
    const glint = uniform(0), clear = a === 'broth' ? s.own(new PlaneGeometry(0.66, 0.4).rotateX(-Math.PI / 2), clearing(glint), group()) : null
    const lieOnBroth = (left: number) => {
      s.root.updateWorldMatrix(true, false)
      s.root.matrixWorld.decompose(v1, q1, v2)
      foam.forEach((f, i) => {
        const [fx, fz, r] = FOAM[i]!, k = (1.45 * r * (1 + 0.12 * Math.sin(i * 5 + (still ? 0 : age * 1.3))) * Math.max(0.001, clamp(left * FOAM.length + 2 - i))) / v2.x
        f.position.set(POT[0] + fx, POT[1] + 0.0004 * (i % 4), POT[2] + fz); s.root.worldToLocal(f.position)
        f.quaternion.copy(q1).invert(); f.scale.set(k, k, k * (0.72 + 0.1 * (i % 3)))
      })
    }
    const wicks = a === 'lanterns' ? [0, 1, 2] : []
    const instructions = {
      paint: 'Brush the paper',
      windows: 'Wipe the mist',
      floor: 'Mop the floor',
      broth: 'Circle the ladle',
      lanterns: 'Press to trim each wick',
    }
    const sound = a === 'paint' ? 'brush' : a === 'broth' ? 'ladle' : a === 'lanterns' ? 'match' : a === 'windows' ? 'wipe' : a === 'floor' ? 'mop' : 'cloth'
    let coverage = 0,
      contacts = 0
    const glow = [0, 0, 0]
    let lastWick = 0
    function trim() {
      glow[contacts] = 1
      lampWish.glow = [...glow]
      if (lamps) lamps[contacts]!.wick.scale.y = 0.3
      contacts++
      host.sound(sound)
    }
    input = (p) => {
      if (!p) return
      started = true
      if (wicks.length && !single && contacts < 3) trim()
      else host.sound(sound)
    }
    stroke = (dx, dy) => {
      const [rx, ry] = sheet?.reach ?? [0.253, 0.145], k = rx > 0.3 ? 0.0021 : 0.001
      x = clamp(x + dx * k, rx, -rx)
      y = clamp(y - dy * k, ry, -ry)
      if (!single && !wicks.length) {
        started = true
        travel += Math.hypot(dx, dy) * speed
        coverage = sheet?.draw(x, y, true) ?? 0
        if (travel > contacts * 240) {
          host.sound(sound)
          contacts++
        }
      }
    }
    tick = (dt) => {
      if (single && started) {
        const [rx, ry] = sheet?.reach ?? [0.253, 0.145]
        x = rx * 0.85 * Math.sin(time * 5)
        y = ry * 0.9 * Math.cos(time * 2.4)
        sheet?.draw(x, y, true)
        if (wicks.length && contacts < 3 && time > contacts * 1.28 + 0.5) trim()
      }
      const p = single
        ? time / 4
        : wicks.length
          ? contacts / 3
          : Math.max(travel / (sheet ? 4200 : 2400), coverage / (a === 'paint' ? 0.55 : 0.68))
      if (wicks.length) {
        x = (Math.min(contacts, 2) - 1) * 0.166; y = 0.119
        if (lamps) { const near = seen(lamps[Math.min(contacts, 2)]!.top, 0.126, beside); if (near < 2) { x = clamp(beside.x, 0.35, -0.35) + 0.055; y = clamp(beside.y, 0.3, -0.4) } }
        if (!contacts) lampWish.glow = [0, 0, 0]
        lampWish.down = age > 0 && ending < 0.7 ? 1 : 0
        if (contacts === 3) { lastWick += dt; lampWish.glow[2] = 1 + (still ? 0 : 0.55 * Math.exp(-lastWick * 2.2)) } // the last one flares
      }
      // The room shows through as the cloth passes and the last of the foam lifts.
      if (a === 'windows') wipedWindow.value = Math.max(wipedWindow.value, clamp(p))
      if (a === 'floor') polished.value = Math.max(polished.value, clamp(p))
      if (a === 'broth') skimmed.value = Math.max(skimmed.value, clamp(p))
      if (a === 'lanterns' && contacts === 3) trimmed.value = 1
      if (foam.length) lieOnBroth(1 - p)
      sheet?.update(dt)
      if (a === 'windows' && p > 0.86 && !still) sheet!.gather()
      if (clear) {
        // the broth is clear: a soft light goes over it once
        const u = clamp(ending / 0.75); clear.visible = ending >= 0 && u < 1
        if (clear.visible) { s.root.matrixWorld.decompose(v1, q1, v2); s.root.worldToLocal(clear.position.set(POT[0], POT[1] + 0.003, POT[2])); clear.quaternion.copy(q1).invert(); clear.scale.setScalar((still ? 1 : 0.25 + 0.75 * ease(u)) / v2.x); glint.value = Math.sin(Math.PI * u) }
      }
      if (sheet) sheet.fade(ending >= 0 ? (a === 'floor' ? 1 - clamp(since / drying) : 1 - ease(ending / 0.6)) : a === 'floor' && !still ? ease(age / 0.5) : 1)
      if (a === 'broth') {
        x = 0.093 * Math.cos(p * tau * 5)
        y = 0.071 + 0.036 * Math.sin(p * tau * 5)
      }
      tool.position.set(x, y, a === 'broth' ? 0.12 : wicks.length ? 0.126 : 0.066)
      right.position.set(
        x + 0.046,
        y - 0.028,
        tool.position.z + 0.042,
      )
      if (a === 'windows') right.rotation.z = 0.72 + (still ? 0 : 0.14*Math.sin(x*11))
      if (a === 'paint' || a === 'floor') tool.rotation.z = still ? 0 : 0.12*Math.sin(x*8)
      if (p >= 1 && time >= (sheet && !single ? 1.2 : 3.4) && ending < 0) {
        sheet?.draw(x, y, true, true)
        done(a === 'paint' ? 'inkspread' : 'put')
      }
      if (ending >= 0) {
        // the hand takes the tool away downwards; nothing is gone from one picture to the next
        const gone = stay ? leave : since, away = 0.62 * ease(gone / 0.35)
        if (stay) {
          // the brush stays in the hand beside the page, while one looks at it
          const k = still ? 1 : ease(since / 0.7); tool.position.x += (0.262 - tool.position.x) * k; tool.position.y += (-0.17 - tool.position.y) * k; tool.rotation.z *= 1 - k
        }
        tool.position.y -= away; right.position.y -= away; tool.visible = gone < 0.36
        left.position.y = Math.min(left.position.y, -0.13 - away)
      }
      mop?.(dt)
      far = p
      if (ending < 0) tip(single ? (started ? '' : 'Press to start') : p < 1 ? instructions[a] : '')
    }
  }
  s.root.traverse((o) => (o.frustumCulled = false)) // much of it starts below the picture, and is made ready there
  /** Pressed while you were still on your way to it: counts when you are there, if you are still holding it. */
  let early = false
  if (auto) press(true)
  let shownOnce = false
  function press(p: boolean) {
    if (!started && ending < 0 && (age < way || (early && !p))) { early = p; return }
    if (ending >= 0) {
      if (p && ending > 0.9) looked = true
      return
    }
    if (p === down) return
    down = p
    input(p)
  }
  return {
    finish,
    wheel,
    move(dx: number, dy: number) {
      if (ending >= 0) return
      if (!started && (a === 'oden' || a === 'rice')) {
        x = clamp(x + dx / 99, 2)
        y = clamp(y + dy / 99, a === 'oden' ? 1 : 0)
        const at = Math.round(x) + 3 * Math.round(y), next = flipped() ? kinds.length - 1 - at : at
        if (next !== choice) host.sound('ui')
        choice = next
      } else if (!single) stroke(dx, dy)
    },
    press,
    update(dt: number) {
      // the first picture shows everything where it stood, however long that picture took
      if (dt && !shownOnce) { shownOnce = true; dt = 0 }
      age += dt
      if (early && age >= way) { early = false; press(true) }
      if (started && ending < 0) time += dt * speed
      if (ending >= 0) ending += dt * speed
      if (ending >= 0) since += dt
      if (stay && since > 3) looked = true
      if (looked) leave += dt
      if (!still && a !== 'micro') // the oven is bolted to the room, and must not nod with the hands
        s.root.position.y =
          0.002 * Math.sin(age * 3) -
          0.015 * Math.exp(-age * 12) * Math.cos(age * 20) +
          0.006 * Math.sin(clamp(ending / 0.6) * Math.PI)
      tick(dt * speed)
      const seen = a === 'floor' ? since > drying : ending > (a === 'paint' ? 1.5 : a === 'lanterns' ? 1.3 : 0.79)
      if (stay ? leave > 0.36 : seen) finish()
    },
  }
}
