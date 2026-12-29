// Playing with a controller. Its buttons press the keys the keyboard has, through the same listeners, so every rule about
// early, carried and held presses counts for both. Only the sticks are read by themselves: walking, looking, wiping.
// Nothing is looked at before the browser reports a controller, which it does after the first button.
import type { Settings } from './contracts'
import { returnKey, touched } from './ui/guidance'
import { steer, type Steer } from './ui/focus'

/** What the hands are at: choosing a piece, turning a handle, moving over something, or a job that goes by itself. */
type Work = 'choose' | 'turn' | 'stroke' | 'watch'
type Host = {
  settings: Settings
  /** The story runs: there is somewhere to walk. */ playing(): boolean
  /** A page is open. */ page(): boolean
  work(): Work | null
  /** Something B can stop, so that it does not pause the game. */ stops(): boolean
  seated(): boolean
  /** As the mouse would, in pixels. */ look(x: number, y: number): void
  move(x: number, y: number): void
  pause(): void
  /** Something was pressed: the sound may start, where the browser allows it. */ pressed(): void
  /** Another thing was touched than before: what is written about keys has to be written again. */ changed(): void
}
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, START = 9, CROSS: [number, Steer][] = [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']]
const DEAD = 0.15
/** Pixels a second with the stick right over: 2.6 radians, and 1.5 up and down. Mouse speed counts on top. */
const TURN = 1240, TILT = 720
/** How far the hand goes with the stick right over: to the edge of the paper, which is less high than wide. */
const WIDE = 250, HIGH = 160

/** Nothing in the middle, and from there 0 to 1. */
function stick(p: Gamepad, i: number): [number, number] {
  const x = p.axes[i] ?? 0, y = p.axes[i + 1] ?? 0, far = Math.hypot(x, y); if (far <= DEAD) return [0, 0]
  const k = Math.min(1, (far - DEAD) / (0.95 - DEAD)) / far; return [x * k, y * k]
}
function press(type: 'keydown' | 'keyup', code: string) {
  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Escape' ? code : '', bubbles: true, cancelable: true }))
}

export function createPad(host: Host) {
  let there = false, was: boolean[] | null = null, using: string | null = null
  let scene = '', way: Steer | null = null, again = Infinity, begun = false, still = true, sat = false, at: [number, number] = [0, 0], moved = 0
  let speech: HTMLElement | null = null
  const out = { x: 0, z: 0, read }
  const talking = () => !!(speech ??= document.querySelector<HTMLElement>('.ym > .speech')) && !speech.hidden
  const open = (names: string) => !!document.querySelector(`.ym > .shade:not([hidden]) > :is(${names}):not([hidden])`)

  function touch(pad: boolean) {
    moved = 0; if (touched.pad === pad) return
    touched.pad = pad; touched.settings = host.settings
    document.documentElement.style.cursor = pad ? 'none' : ''
    host.changed(); dispatchEvent(new Event('ym:touched'))
  }
  const byHand = (e: Event) => {
    if (!e.isTrusted || !touched.pad) return
    if (e instanceof MouseEvent && e.type === 'mousemove' && (moved += Math.abs(e.movementX) + Math.abs(e.movementY)) < 4) return // a table that shakes
    touch(false)
  }
  let listening = false
  addEventListener('gamepadconnected', () => {
    there = true; if (listening) return; listening = true
    for (const type of ['keydown', 'mousedown', 'mousemove', 'wheel']) addEventListener(type, byHand, { capture: true, passive: true })
  })
  addEventListener('gamepaddisconnected', () => { if (!all().length) gone() })
  const all = () => [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p?.connected && p.mapping === 'standard') // pedals and joysticks rest anywhere, and would turn the view for ever
  /** Out of power, or out of reach: whatever it held is let go, and the game waits. */
  function gone() {
    letGo(); there = false; was = null; out.x = out.z = 0
    if (touched.pad) { touch(false); if (host.playing() && !host.page()) host.pause() }
  }
  function letGo() { if (using) { const code = using; using = null; press('keyup', code) } }

  function down(b: number, page: boolean, talk: boolean, work: Work | null) {
    const keys = host.settings.keys, free = !page && !talk; host.pressed()
    if (b === A) {
      // a page outside the paper ones ("Go to a day") knows only Enter
      if (page && document.activeElement?.matches('button') && !document.activeElement.closest('.ym')) return steer('activate')
      if (work) begun = true
      using = keys.use; press('keydown', using)
    }
    else if (b === B) { if (page || (free && host.stops())) steer('back') }
    else if (b === X) { if (free) tap(returnKey(keys)) }
    else if (b === Y) { if (free || open('.journal')) tap(keys.scroll) }
    else if (b === START) { if (!page) host.pause(); else if (open('.pause, .prep, .journal')) steer('back') }
    else if ((b === LB || b === RB) && free) document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: b === LB ? -1 : 1, bubbles: true, cancelable: true }))
  }
  const tap = (code: string) => { press('keydown', code); press('keyup', code) }

  function flick(to: Steer, page: boolean, talk: boolean, work: Work | null) {
    if (page || talk) steer(to)
    else if (work === 'choose' && !begun) host.move(to === 'left' ? -99 : to === 'right' ? 99 : 0, to === 'up' ? -99 : to === 'down' ? 99 : 0)
    else if (work === 'turn' && (to === 'left' || to === 'right')) tap(host.settings.keys[to])
  }

  /** Once a picture. */
  function read(dt: number) {
    if (!there) return
    const pads = all(), p = pads.find((q) => q.buttons.some((b) => b.pressed) || q.axes.slice(0, 4).some((v) => Math.abs(v) > 0.5)) ?? pads[0]; if (!p) return gone()
    const now = p.buttons.map((b) => b.pressed), [x, y] = stick(p, 0), [u, v] = stick(p, 2)
    if (now.some(Boolean) || Math.hypot(x, y, u, v) > 0.25) touch(true)
    if (!touched.pad) { was = now; if (!now[A]) letGo(); out.x = out.z = 0; return }
    // the press that woke the controller is not meant for anything yet
    const before = was ?? now; was = now
    if (before[A] && !now[A]) letGo()
    for (const b of [A, B, X, Y, LB, RB, START]) if (now[b] && !before[b]) down(b, host.page(), talking(), host.work())

    const page = host.page(), talk = !page && talking(), work = page || talk ? null : host.work()
    if (!work) begun = false
    const on = page ? 'page' : talk ? 'talk' : work ?? 'world', fresh = on !== scene; scene = on
    const tilt = Math.hypot(x, y), cross = CROSS.find(([b]) => now[b])?.[1]
    const to = cross ?? (tilt < (way ? 0.3 : 0.5) ? null : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down')
    // a stick that was already over when a page or a question came up chooses nothing there
    if (fresh) { way = to; again = Infinity }
    else if (to !== way) { way = to; again = 0.42; if (to) flick(to, page, talk, work) }
    else if (to && (again -= dt) <= 0) { again = 0.13; flick(to, page, talk, work) }

    if (work === 'stroke') { const h: [number, number] = [x * WIDE, y * HIGH]; if (!fresh && (h[0] !== at[0] || h[1] !== at[1])) host.move(h[0] - at[0], h[1] - at[1]); at = h }
    // who sits stays seated until the stick was let go, and then really pushed
    const seated = host.seated(); if (seated && !sat) still = false; sat = seated; if (!tilt) still = true
    const walks = on === 'world' && host.playing() && (!seated || (still && tilt > 0.6)); out.x = walks ? x : 0; out.z = walks ? y : 0
    if (u || v) {
      const soft = Math.hypot(u, v) ** 0.8 // slow near the middle, for the small things on a shelf
      if (page) { if (v) document.body.dispatchEvent(new WheelEvent('wheel', { deltaY: v * soft * 900 * dt, bubbles: true, cancelable: true })) }
      else if (host.playing() && !work) host.look(u * soft * TURN * dt, v * soft * TILT * dt)
    }
  }
  return out
}
