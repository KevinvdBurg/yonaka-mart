// Drawings that are held. Each of the regulars has one for coming in, one for waiting and one for when something has happened: no loops.
// A change goes a little the other way first, then there, and stays (index.ts). What the turn is, and on which line, is in `turns`: once a visit.
// Lengths in metres of the figure itself, right is the viewer's right. `wood`: that hand lies on the counter, wherever the body has gone.
import type { Hand, Pose, Shown } from './pose'
export type HeldHand = Hand & { /** Where the elbow is, for an arm that rests on something. */ e?: [x: number, y: number, z: number]; wood?: boolean; /** Up at the mouth, where a hand otherwise stays below it. */ mouth?: boolean; /** Hangs, and goes along with the walk. */ swings?: boolean
  /** Sitting: lies on the lap, 0 at the hip to 1 at the knee; `y` is then how high over it. */ lap?: number; /** Sitting: `y` is counted from the floor, for a hand on something that stands there. */ stands?: boolean }
export type Held = Partial<Pick<Pose, 'yaw' | 'nod' | 'tilt' | 'lean' | 'bow' | 'crouch' | 'eyes' | 'mouth'>> & {
  l?: HeldHand; r?: HeldHand; layers?: string[]; shown?: Shown[]
  /** Which drawing of the right arm: the one with something in it, or the empty one. */ arm: 'full' | 'empty'; /** Arms with flat hands instead of fists, where they are drawn (`armL_big_open`). */ flat?: boolean
  /** How far they come up to the counter; below 0 they keep away from it. */ near?: number
  /** The bag on the back slips off the shoulder. */ slip?: number
  /** For so many seconds the eyes are on what they do, then on you again. */ busy?: number
  /** A move that is made and over: after so many seconds they wait again. Without it the drawing stays. */ lasts?: number
  /** After so many seconds one look at the door behind them, once a visit. */ door?: number
  /** Sitting down: what stands on the floor in this drawing is still carried when they come. In the units of the drawing, `from`: how far from there it was carried, `grip`: where the hand has it. `by`: so many metres further to the side beside the seat. `worn`: the layer that shows it until the hand has it. */
  sets?: Down
}
/** How something is put down and taken up again. `dip`: how far they go down for it. */
export type Down = { from: [number, number]; grip: [number, number]; /** The hand rests on top of it while it stands there, and slides to the grip. */ top?: boolean; by?: number; /** So much further from the bench. */ out?: number; /** On their feet it goes right against the front of the counter, out of your sight. */ wood?: boolean; worn?: string[]; dip?: { crouch?: number; lean?: number; bow?: number } }
type Set = { /** On their feet: what stands beside them in every drawing that has the layer `on` was carried there, and is taken along when they go. */ down?: Down & { on: string }; come: Held; wait: Held; /** The same without a counter in front of them. */ stand?: Held; /** Beside the pot, from any side: warming themselves. */ pot?: Held; turns: Record<string, Held>
  /** What you hand them comes into their hands, and what they are like once they have it. Whoever has these has all four states. */ take?: Held; content?: Held; /** They also go away the way they came: seen from behind it is the same drawing. */ leaves?: boolean
  /** How they sit, and the turns that also work there. `not`: the nights on which they sit as they were drawn. */ seat?: { wait: Held; turns?: Record<string, Held>; not?: number[] } }
const officeArm: HeldHand = { x: -0.02, y: 0, z: 0, e: [-0.27, 0, 0], wood: true, twist: 0.12 }, side = (x: number): HeldHand => ({ x, y: 0.735, z: 0.05 }), CASE = ['legs_floor']
const stick = (x: number, y: number, e: [number, number, number]): HeldHand => ({ x, y, z: 0.2, e }), GRANNY_R = stick(0.135, 0.845, [0.36, 0.73, 0.12])
/** Behind the back: z below 0 is painted behind the body. */
const behind = (side: number): HeldHand => ({ x: side * 0.03, y: 0.8, z: -0.09, e: [side * 0.33, 0.97, -0.03] })
const BAG = ['legs_floor'], TOTE = ['body_tote'], STRAP: HeldHand = { x: 0.135, y: 1.12, z: 0.13, e: [0.31, 0.94, 0.08] }, HANGS = (x: number, y: number): HeldHand => ({ x, y, z: 0.06, swings: true })
const SLEEVES = { l: { x: 0.003, y: 0.9, z: 0.1 } as HeldHand, r: { x: 0.016, y: 0.9, z: 0.12 } as HeldHand }
const POCKET: HeldHand = { x: -0.07, y: 0.86, z: 0.1, e: [-0.25, 0.98, 0.04] }, BELLY: HeldHand = { x: -0.05, y: 0.5, z: 0.16 }
const HUG: HeldHand = { x: -0.09, y: 0.86, z: 0.17, e: [0.25, 0.8, 0.1] }
export const held: Record<string, Set> = {
  // the case beside his shoes, one forearm on the wood, and all of the day on that arm
  office: {
    down: { on: 'legs_floor', from: [-40, 268], grip: [180, 476], dip: { crouch: 0.5, lean: -0.13 } },
    come: { arm: 'full', bow: 0.13, nod: 0.24, crouch: 0.05, tilt: 0.05 },
    wait: { arm: 'empty', layers: CASE, near: 0.36, l: officeArm, r: side(0.285), lean: 0.085, bow: 0.15, nod: 0.12, tilt: -0.13, crouch: 0.07 },
    stand: { arm: 'empty', layers: CASE, r: side(0.285), bow: 0.1, nod: 0.16, tilt: 0.06, crouch: 0.06 },
    turns: {
      phone: { arm: 'empty', layers: CASE, near: 0.36, l: { x: -0.17, y: 1.09, z: 0.26, e: [-0.31, 0.95, 0.12] }, r: side(0.285), shown: [{ name: 'phone', at: 'l', x: 0.03, y: 0.05, turn: -0.12, size: 1.1 }], nod: 0.34, yaw: -0.2, tilt: 0.09, bow: -0.02, crouch: -0.03, eyes: 'down', lasts: 3.4 },
      hand: { arm: 'empty', layers: CASE, near: 0.36, l: { x: -0.15, y: 1.14, z: 0.26, e: [-0.31, 0.97, 0.12], twist: 0.2 }, r: side(0.285), nod: 0.36, yaw: -0.24, tilt: -0.06, bow: 0, crouch: -0.02, eyes: 'down', lasts: 3 },
      up: { arm: 'empty', layers: CASE, near: 0.36, l: { x: -0.24, y: 0, z: 0, wood: true }, r: side(0.285), nod: -0.2, tilt: 0.07, bow: -0.05, crouch: -0.03, eyes: 'open' },
    },
    // on the edge of it, elbows on his knees, hands hanging between them
    seat: { wait: { arm: 'empty', layers: CASE, sets: { from: [-40, 268], grip: [180, 476], dip: { lean: -0.14, bow: 0.12 } }, l: { x: -0.045, y: 0.09, z: 0, lap: 0.9, e: [-0.25, 0.79, 0.14], twist: 0.3 }, r: { x: 0.075, y: 0.075, z: 0, lap: 0.9, e: [0.3, 0.78, 0.14], twist: -0.3 }, lean: 0.03, bow: 0.2, nod: 0.1, tilt: -0.08 } },
  },
  // both hands on top of the staff and the whole of her on the hands
  granny: {
    down: { on: 'body_stick', from: [152, 0], grip: [264, 440], top: true },
    come: { arm: 'full', bow: 0.16, nod: -0.1, near: -0.2 },
    wait: { arm: 'empty', layers: ['body_stick'], near: -0.2, l: stick(0.05, 0.875, [-0.2, 0.74, 0.12]), r: GRANNY_R, bow: 0.12, nod: 0.06, crouch: 0.07, tilt: 0.07 },
    turns: {
      cheek: { arm: 'empty', layers: ['body_stick'], near: -0.2, l: { x: -0.035, y: 0.985, z: 0.24, e: [-0.19, 0.8, 0.14], twist: -0.25 }, r: GRANNY_R, tilt: 0.24, nod: -0.02, yaw: 0.1, bow: 0.02, crouch: 0.03, eyes: 'closed', lasts: 3.2 },
      // the staff up in the air, because it is that kind of news
      up: { arm: 'full', near: -0.2, r: { x: 0.5, y: 1.0, z: 0.16, e: [0.42, 0.76, 0.1] }, l: { x: -0.24, y: 0.62, z: 0.14, e: [-0.27, 0.78, 0.05] }, lean: 0.06, tilt: -0.12, nod: -0.16, bow: -0.06, crouch: -0.04, lasts: 2 },
    },
    // the staff beside her, one hand still on top of it, the other in her lap
    seat: { wait: { arm: 'empty', layers: ['body_stick'], sets: { from: [152, 0], grip: [264, 440], top: true, by: 0.217, out: 0.03 }, l: { x: -0.05, y: 0.07, z: 0, lap: 0.6 }, r: { x: 0.33, y: 0.68, z: 0.05, stands: true }, lean: -0.05, bow: 0.06, tilt: 0.1 } },
  },
  // round the book as if it were a pillow
  student: {
    come: { arm: 'empty', layers: ['body_book'], l: { x: 0.02, y: 0.95, z: 0.17, e: [-0.29, 0.85, 0.1] }, r: HUG, nod: 0.3, bow: 0.12, tilt: 0.08, crouch: 0.05, slip: 0.7 },
    wait: { arm: 'empty', layers: ['body_book'], l: { x: 0.02, y: 0.95, z: 0.17, e: [-0.29, 0.85, 0.1] }, r: HUG, nod: 0.24, tilt: 0.2, bow: 0.07, lean: -0.05, crouch: 0.07, slip: 1, eyes: 'down', mouth: null },
    turns: {
      wide: { arm: 'empty', layers: ['propR_book'], l: { x: -0.45, y: 1.4, z: 0.14, e: [-0.37, 1.19, 0.08] }, r: { x: 0.4, y: 1.39, z: 0.14, e: [0.33, 1.18, 0.08] }, nod: -0.15, tilt: -0.05, bow: -0.06, crouch: -0.06, eyes: 'open', mouth: 'open', lasts: 2 },
      awake: { arm: 'empty', layers: ['body_book'], l: { x: -0.29, y: 1.33, z: 0.16, e: [-0.42, 1.1, 0.1] }, r: HUG, nod: -0.1, tilt: -0.1, bow: -0.03, crouch: -0.05, slip: 0.5, eyes: 'open', lasts: 2 },
    },
    // the book in the lap now, one arm still round it
    seat: { wait: { arm: 'empty', layers: ['body_book'], l: { x: -0.1, y: 0.15, z: 0, lap: 0.6, e: [-0.29, 0.66, 0.08], twist: 0.3 }, r: HUG, nod: 0.26, tilt: 0.14, bow: 0.1, lean: -0.04, eyes: 'down' } },
  },
  // up since yesterday: the loaves on the floor, one forearm on the wood, all his weight on one hip and an arm that has stopped helping
  baker: {
    down: { on: 'legs_floor', from: [-170, 476], grip: [206, 606], dip: { crouch: 0.5, lean: -0.13 } },
    leaves: true, come: { arm: 'full', l: HANGS(-0.4, 0.68), bow: 0.07, nod: 0.14, crouch: 0.04, tilt: 0.05 },
    wait: { arm: 'empty', layers: BAG, near: 0.3, l: { x: -0.06, y: 0, z: 0, e: [-0.4, 0, 0], wood: true, twist: 0.1 }, r: HANGS(0.4, 0.66), lean: 0.1, bow: 0.12, nod: 0.12, tilt: -0.17, crouch: 0.08 },
    stand: { arm: 'empty', layers: BAG, l: HANGS(-0.4, 0.68), r: HANGS(0.41, 0.66), lean: 0.04, bow: 0.08, nod: 0.14, tilt: -0.1, crouch: 0.06 },
    turns: {
      // this big
      size: { arm: 'empty', flat: true, layers: BAG, near: 0.1, l: { x: -0.22, y: 1.0, z: 0.3, e: [-0.46, 0.93, 0.14], twist: 0.25 }, r: { x: 0.22, y: 1.0, z: 0.3, e: [0.46, 0.93, 0.14], twist: -0.25 }, nod: 0.12, tilt: 0.07, bow: -0.05, crouch: -0.02, lasts: 2 },
      // the thumb that knows whether it was hot
      thumb: { arm: 'empty', layers: BAG, near: 0.1, l: { x: -0.2, y: 1.12, z: 0.3, e: [-0.44, 0.94, 0.12], twist: 0.25 }, r: HANGS(0.4, 0.68), nod: 0.24, yaw: -0.2, tilt: -0.08, bow: 0.03, crouch: 0.02, lasts: 2.2 },
      wipe: { arm: 'empty', layers: BAG, near: 0.1, l: { x: -0.1, y: 0.98, z: 0.24, e: [-0.4, 0.92, 0.1] }, r: { x: 0.1, y: 0.95, z: 0.24, e: [0.4, 0.92, 0.1] }, nod: -0.12, tilt: 0.09, bow: -0.06, crouch: -0.02, lasts: 2.2 },
    },
    take: { arm: 'empty', layers: BAG, near: 0.1, nod: 0.12, tilt: -0.06, bow: 0.1, crouch: 0.03 },
    content: { arm: 'empty', layers: BAG, near: 0.1, nod: -0.05, tilt: 0.11, bow: -0.07, lean: -0.03, crouch: -0.02 },
    // a hand on each knee, and all of him on the hands
    seat: { wait: { arm: 'empty', layers: BAG, sets: { from: [-170, 476], grip: [206, 606], by: -0.08, dip: { lean: -0.12, bow: 0.12 } }, l: { x: -0.17, y: 0.08, z: 0, lap: 0.95, e: [-0.44, 0.86, 0.1], twist: 0.25 }, r: { x: 0.2, y: 0.07, z: 0, lap: 0.95, e: [0.46, 0.83, 0.1], twist: -0.25 }, lean: 0.05, bow: 0.12, nod: 0.08, tilt: -0.12 } },
  },
  // nothing of her is in a hurry. The one time a sleeve goes up, it is because she has said something
  kitsune: {
    leaves: true, come: { arm: 'empty', ...SLEEVES, nod: 0.02 },
    wait: { arm: 'empty', ...SLEEVES, tilt: 0.13, yaw: -0.12, nod: -0.05, bow: -0.03 },
    turns: { sleeve: { arm: 'empty', l: { x: 0.045, y: 1.25, z: 0.26, e: [-0.25, 1.01, 0.12], mouth: true }, r: SLEEVES.r, tilt: -0.14, yaw: 0.2, nod: 0.05, bow: -0.02, lean: -0.02, lasts: 7 } },
    take: { arm: 'full', l: SLEEVES.l, nod: 0.12, bow: 0.07 },
    content: { arm: 'full', l: SLEEVES.l, tilt: 0.1, nod: -0.06, bow: -0.03 },
    // the sleeves in her lap, her back as straight as ever
    seat: { wait: { arm: 'empty', l: { x: 0.003, y: 0.14, z: 0, lap: 0.35 }, r: { x: 0.016, y: 0.14, z: 0, lap: 0.45 }, tilt: 0.11, yaw: -0.12, nod: -0.04, bow: -0.03 },
      turns: { sleeve: { arm: 'empty', l: { x: 0.045, y: 1.25, z: 0.26, e: [-0.25, 1.01, 0.12], mouth: true }, r: { x: 0.016, y: 0.14, z: 0, lap: 0.45 }, tilt: -0.14, yaw: 0.2, nod: 0.05, bow: -0.02, lasts: 7 } } },
  },
  // she works here: her back a little against nothing, one hand in the apron, the other behind her
  crane: {
    come: { arm: 'full' },
    wait: { arm: 'full', near: -0.08, l: POCKET, r: { x: 0.05, y: 0.9, z: -0.07, e: [0.24, 1.02, -0.02] }, lean: -0.05, bow: -0.1, nod: 0.03, tilt: 0.1, crouch: 0.03 },
    turns: { neck: { arm: 'full', near: -0.08, l: POCKET, r: { x: 0.1, y: 1.4, z: -0.06, e: [0.37, 1.33, -0.02] }, lean: 0.03, bow: -0.05, nod: 0.16, tilt: -0.17, yaw: -0.14, crouch: 0.02, lasts: 3.4 } },
    take: { arm: 'full', l: POCKET, nod: 0.12, bow: 0.06 },
    content: { arm: 'full', l: POCKET, tilt: 0.12, bow: -0.06, lean: -0.03 },
    // hands one on the other in the lap. Night 9 at the fogged window stays as it was drawn
    seat: { not: [9], wait: { arm: 'full', l: { x: -0.03, y: 0.12, z: 0, lap: 0.55 }, r: { x: 0.04, y: 0.13, z: 0, lap: 0.6 }, lean: -0.03, bow: 0.05, nod: 0.06, tilt: 0.1 } },
  },
  // the belly goes first. When it comes to business he follows it, behind his own fan
  tanuki: {
    come: { arm: 'full', bow: -0.04 },
    wait: { arm: 'full', near: -0.06, l: BELLY, bow: -0.13, nod: -0.1, lean: -0.04, tilt: 0.05 },
    turns: { secret: { arm: 'full', near: 0.3, l: BELLY, r: { x: 0.45, y: 0.77, z: 0.3, twist: 0.45, mouth: true }, lean: -0.13, bow: 0.16, nod: 0.02, yaw: 0.26, tilt: -0.16, crouch: -0.05, lasts: 9 } },
    take: { arm: 'full', bow: 0.06, nod: 0.12 },
    content: { arm: 'full', bow: -0.12, nod: -0.12, tilt: 0.1 },
  },
  // the bag has been on that shoulder all day, and so has the ward
  nurse: {
    down: { on: 'legs_floor', from: [-60, 260], grip: [204, 596], wood: true, worn: TOTE, dip: { crouch: 0.45, lean: -0.12 } },
    come: { arm: 'empty', layers: TOTE, r: STRAP, l: HANGS(-0.29, 0.8), bow: 0.1, nod: 0.12, crouch: 0.03 },
    wait: { arm: 'empty', layers: TOTE, r: STRAP, l: HANGS(-0.28, 0.79), lean: -0.07, bow: 0.11, nod: 0.13, tilt: 0.15, crouch: 0.07 },
    turns: { drop: { arm: 'empty', layers: BAG, near: 0.22, l: HANGS(-0.3, 0.76), r: HANGS(0.29, 0.75), nod: -0.13, tilt: -0.16, bow: 0.02, crouch: 0.09, eyes: 'closed', busy: 3.2 } },
    take: { arm: 'empty', layers: BAG, near: 0.22, nod: 0.14, bow: 0.08, crouch: 0.04 },
    content: { arm: 'empty', layers: BAG, near: 0.22, tilt: 0.14, nod: 0.02, bow: 0.03, crouch: 0.05 },
    // both hands lie where they fell
    seat: { wait: { arm: 'empty', layers: BAG, sets: { from: [-60, 260], grip: [204, 596], by: -0.07, worn: TOTE, dip: { lean: -0.12, bow: 0.12 } }, l: { x: -0.06, y: 0.14, z: 0, lap: 0.55, e: [-0.27, 0.86, 0.06], twist: 0.35 }, r: { x: 0.08, y: 0.13, z: 0, lap: 0.65, e: [0.25, 0.84, 0.06], twist: -0.35 }, lean: -0.05, bow: 0.12, nod: 0.1, tilt: 0.14 },
      turns: { drop: { arm: 'empty', layers: BAG, sets: { from: [-60, 260], grip: [204, 596], by: -0.07, worn: TOTE, dip: { lean: -0.12, bow: 0.12 } }, l: { x: -0.24, y: 0.07, z: 0, lap: 0.3 }, r: { x: 0.26, y: 0.07, z: 0, lap: 0.3 }, lean: 0.03, bow: -0.09, nod: -0.16, tilt: -0.18, eyes: 'closed', busy: 3.2 } } },
  },
  // a chauffeur, whatever it says on the door: hands behind him, belly out, and the cab is out there
  taxi: {
    come: { arm: 'empty' },
    wait: { arm: 'empty', l: behind(-1), r: behind(1), bow: -0.08, nod: 0.04, crouch: -0.01, door: 2.4 },
    // the wheel is cold by two o'clock: both hands to the steam
    pot: { arm: 'empty', near: 0.12, l: { x: -0.045, y: 1.04, z: 0.3, e: [-0.34, 0.93, 0.12], twist: 0.15 }, r: { x: 0.06, y: 1.0, z: 0.32, e: [0.37, 0.91, 0.12], twist: -0.15 }, bow: 0.08, nod: 0.15, tilt: 0.09, crouch: 0.02, door: 2.4 },
    turns: { cap: { arm: 'empty', l: behind(-1), r: { x: 0.285, y: 1.4, z: 0.2, e: [0.45, 1.19, 0.08], twist: 0.35, mouth: true }, lean: 0.07, bow: 0.1, nod: 0.12, tilt: -0.2, yaw: 0.14, crouch: 0.03, eyes: 'closed', lasts: 2 } },
    take: { arm: 'empty', l: behind(-1), bow: 0.07, nod: 0.12 },
    content: { arm: 'empty', l: behind(-1), bow: -0.09, nod: -0.05, tilt: 0.09 },
    // the first seat today that does not go anywhere: one hand on the knee, one on the waistcoat
    seat: { wait: { arm: 'empty', l: { x: -0.13, y: 0.13, z: 0, lap: 0.8, e: [-0.35, 0.93, 0.08], twist: 0.2 }, r: { x: 0.07, y: 0.93, z: 0.16, e: [0.33, 0.92, 0.08], twist: 0.9 }, lean: -0.05, bow: -0.08, nod: 0.06, tilt: 0.08 } },
  },
}
/** The line on which the talk turns, how it shows, and how many seconds into the line that is. */
export const turns: [RegExp, string, string, number][] = [
  // office worker: nights 1, 3, 6, 8, 14, the night his fingers have gone again, and the lift
  [/What was the name\? I had it a minute ago/, 'office', 'hand', 1.4], [/I can't feel them/, 'office', 'hand', 0.8], [/Nobody said a word until the ninth/, 'office', 'up', 1.2], [/nine minutes in me/, 'office', 'phone', 1.2], [/^I've brought some people/, 'office', 'up', 0.2], [/All ten\. I dropped my ticket/, 'office', 'hand', 0.8], [/very nice people around nineteen/, 'office', 'up', 1],
  // old woman: nights 2, 4, 7, her toes again, and six small orders
  [/My husband used to tie those/, 'granny', 'cheek', 1], [/lost touch with my toes/, 'granny', 'cheek', 0.8], [/^Festival!/, 'granny', 'up', 0.1], [/The toes have gone off again/, 'granny', 'cheek', 0.8], [/it's rung him twice/, 'granny', 'cheek', 1.4], [/It told me\./, 'granny', 'up', 1], [/somewhere in 1960/, 'granny', 'cheek', 0.8], [/It's the soap\./, 'granny', 'cheek', 1.4], [/as far as "Dear"/, 'granny', 'cheek', 0.8], [/flowering in December/, 'granny', 'up', 0.8],
  // student: nights 2, 4, 10, the counting, and five small orders
  [/exam in nine hours/, 'student', 'awake', 0.9], [/I passed\. I PASSED/, 'student', 'wide', 0.5], [/I got in! University/, 'student', 'wide', 0.1], [/more than I've been at school/, 'student', 'awake', 0.8], [/^I'm not studying/, 'student', 'awake', 0.6], [/Is that a kotatsu\?/, 'student', 'wide', 0.3], [/That's the best corner in town/, 'student', 'awake', 0.4], [/been told to get some fresh air/, 'student', 'awake', 0.8],
  // baker: the ovens, a roll and its tiny prints, a pebble, a thumb, a draught, 1994, and the night of the fog
  [/haven't been awake at the same time/, 'baker', 'wipe', 1], [/takes one roll\. Tiny footprints/, 'baker', 'size', 1.6], [/smell your buns from my own ovens/, 'baker', 'wipe', 0.8], [/left me something\. A pebble/, 'baker', 'thumb', 1.2], [/I've burnt my thumb/, 'baker', 'thumb', 0.4], [/oven's got a draught/, 'baker', 'size', 1], [/fallen in the dough/, 'baker', 'size', 1.4], [/passed one postbox four times/, 'baker', 'wipe', 1], [/laughed so hard a loaf sank/, 'baker', 'size', 0.8],
  // fox lady: nights 2, 3, 7, 11, 12, 14, and the one she has not forgotten
  [/She only drinks tea|Most people hand me both/, 'kitsune', 'sleeve', 1], [/^Beard\? The clerk was/, 'kitsune', 'sleeve', 0.4], [/there is also a tanuki/, 'kitsune', 'sleeve', 1.4], [/much simpler than the list/, 'kitsune', 'sleeve', 0.6], [/I assumed that one was mine/, 'kitsune', 'sleeve', 1.2], [/find you difficult\. I do/, 'kitsune', 'sleeve', 1], [/rather charmed, if you must know/, 'kitsune', 'sleeve', 1.4], [/I was enjoying it|I shall not mention it/, 'kitsune', 'sleeve', 1],
  // coworker: nights 7, 8, 9, 10, 12, and two quiet remarks
  [/^I counted the till/, 'crane', 'neck', 1.6], [/What did you say to her, for nine minutes/, 'crane', 'neck', 0.8], [/turns out you can buy it/, 'crane', 'neck', 0.8], [/It's only a cloth/, 'crane', 'neck', 0.6], [/I've gone brown/, 'crane', 'neck', 0.6], [/I dusted the stockroom/, 'crane', 'neck', 0.4], [/apologised for coming in|I've been practising that/, 'crane', 'neck', 0.4], [/hoping someone would ask|I heard you all outside/, 'crane', 'neck', 1],
  // tanuki: the map, the job, the boss, the statue
  [/It shows the short way to the bridge/, 'tanuki', 'secret', 1.4], [/It's been in the family since this morning/, 'tanuki', 'secret', 0.8], [/I'm looking for a job/, 'tanuki', 'secret', 0.6], [/Sit down before I tell you how many|already spent my fifty/, 'tanuki', 'secret', 1.2], [/^Don't look round\./, 'tanuki', 'secret', 0.1], [/kept my leaflet|SAVING it|suit's all right\. Don't tell/, 'tanuki', 'secret', 0.6], [/That's the end of the roll/, 'tanuki', 'secret', 1.2],
  // nurse: fourteen hours, eleven minutes, Mr. Tani, a cake for ten, a morning off
  [/^Fourteen hours\./, 'nurse', 'drop', 0.8], [/Eleven whole minutes/, 'nurse', 'drop', 0.6], [/There's no train to his house/, 'nurse', 'drop', 1], [/There were eleven of us/, 'nurse', 'drop', 1.4], [/First morning off in a month/, 'nurse', 'drop', 0.6], [/Eight minutes\. Nobody rang/, 'nurse', 'drop', 1], [/straight past my own house/, 'nurse', 'drop', 0.8], [/singer's lost her voice/, 'nurse', 'drop', 1],
  // driver: the meter off, the wet passenger twice, the man with the egg twice, a fare going round, shoes, the shop that is open
  [/That's a holiday/, 'taxi', 'cap', 1.4], [/there was nobody in it/, 'taxi', 'cap', 2], [/started putting a towel down/, 'taxi', 'cap', 1], [/For nobody\./, 'taxi', 'cap', 2.4], [/So we went round\. Lovely evening/, 'taxi', 'cap', 1.6], [/it's the one that's open/, 'taxi', 'cap', 1.8], [/left a pair of shoes/, 'taxi', 'cap', 1], [/He went off at the second light/, 'taxi', 'cap', 1],
]
export const turnOf = (text: string) => { const t = turns.find(([re]) => re.test(text)); return t ? { who: t[1], how: t[2], after: t[3] } : null }

/** What you have just taken out: whoever stands near looks at it. game.ts says it, once a frame; the point is in the coordinates of the guests. */
export const offered = { what: null as string | null, n: 0, x: 0, y: 0, z: 0 }
export function offer(what: string | null, at: { x: number; y: number; z: number }, way: { x: number; z: number }) {
  if (what !== offered.what) { offered.what = what; offered.n++ }
  if (what) { offered.x = at.x + way.x * 0.55; offered.y = at.y - 0.36; offered.z = at.z + way.z * 0.55 }
}
