// How each thing sits in the hand. All of it is in the coordinates of the thing: x to the right, y up, z to the viewer.
import type { Grip, V3 } from './hand'

const G = (g: Partial<Grip> & Pick<Grip, 'fingers' | 'palm'>): Grip => ({ at: [0, 0, 0], arm: [0.5, -0.66, 0.56], ...g })
export const grips = {
  /** Round something upright: bottles, cups, handles. The fingers go round the back, the thumb round the front. */
  wrap: G({ fingers: [-0.5, 0.04, -0.86], palm: [-0.86, 0.06, 0.5], aim: [0.62, -0.5, 0.6], aimTo: [0.5, 0.35, 0.8], bend: [-0.25, 0.95, 0.1] }),
  /** The palm is a bowl: fruit, buns, small round things. */
  bowl: G({ fingers: [-0.74, 0.16, -0.65], palm: [-0.05, 0.96, 0.26], arm: [0.62, -0.6, 0.5], aim: [0.8, -0.25, 0.5], aimTo: [0.45, 0.3, 0.85], bend: [-0.35, 0.8, 0.3] }),
  /** From below and beside, one of two hands. */
  carry: G({ fingers: [-0.52, -0.08, -0.85], palm: [-0.62, 0.74, 0.26], arm: [0.5, -0.62, 0.6], aim: [0.8, -0.1, 0.55], aimTo: [0.55, 0.45, 0.75], bend: [-0.75, 0.5, 0.1] }),
  /** A flat thing between the thumb, in front, and the fingers behind it. */
  pinch: G({ fingers: [-0.8, 0.58, -0.1], palm: [-0.05, 0.08, 1], arm: [0.62, -0.72, 0.3], open: [0.02, 0.1, 0.05], shut: [0.9, 0.9, 0.5], aim: [0.35, 0.3, 0.95], aimTo: [-0.35, 0.8, 0.3], bend: [-0.75, 0.5, -0.6], thumb: [0, 0.6, 0.35] }),
} satisfies Record<string, Grip>
/** Round a thin handle the thumb folds over the fingers. */
export const thin: Partial<Grip> = { aimTo: [0.12, 0.5, 0.85], bend: [-0.55, 0.8, 0], thumb: [0, 1, 0.9], shut: [1.45, 1.9, 1.3] }
export type GripName = keyof typeof grips

type Hold = {
  grip: GripName
  /** Where the palm goes, as parts of the size of the thing, from its middle. */ at: V3
  change?: Partial<Grip>
  /** A second hand. Its numbers are for a right hand too; it is mirrored. */ other?: { grip: GripName; at: V3; change?: Partial<Grip> }
  /** Turn of the thing itself. */ turn?: V3
  /** Turn and place of thing and hands together, from the usual spot low on the right. */ lean?: V3; place?: V3
}
const H = (grip: GripName, at: V3 = [0, 0, 0], more: Partial<Hold> = {}): Hold => ({ grip, at, ...more })
const both = (grip: GripName, at: V3, more: Partial<Hold> = {}): Hold => H(grip, at, { other: { grip, at }, ...more })

const bottle = H('wrap', [0.1, -0.12, 0], { lean: [-0.05, 0, 0.12], place: [0, 0.05, 0] })
const mug = H('wrap', [0.1, -0.06, 0], { other: { grip: 'bowl', at: [0, -0.5, 0.05] }, lean: [0.16, 0, 0.02], place: [-0.06, 0.06, 0] })
const fruit = H('bowl', [0, -0.4, 0], { lean: [0.1, 0, 0], place: [0, 0.07, 0] })
const tray = both('carry', [0.42, -0.3, 0.1], { lean: [0.34, -0.12, 0], place: [-0.17, 0.07, -0.05] })
const card = H('pinch', [0.455, -0.2, 0], { lean: [-0.08, -0.25, -0.06], place: [-0.02, 0.09, 0] })
const page = H('pinch', [0.47, -0.22, 0], { turn: [Math.PI / 2, 0, 0], lean: [-0.08, -0.25, -0.06], place: [-0.03, 0.1, -0.03] })
const PI = Math.PI
const stick = (y: number, more: Partial<Hold> = {}): Hold => H('wrap', [0, y, 0], { lean: [0, 0, 0.3], place: [0, 0.08, 0], change: thin, ...more })
const mitten = { grip: 'pinch' as const, at: [0.29, -0.5, 0] as V3, change: { fingers: [-0.2, 0.95, -0.12] as V3, arm: [0.4, -0.85, 0.3] as V3 } }

export const holds: Record<string, Hold> = {
  tea_bottle: bottle, milk_bottle: bottle, ramune: bottle, peach_drink: bottle, soup_flask: { ...bottle, at: [0.44, -0.1, 0], change: { shut: [1.45, 1.8, 1.2] } },
  tea_cup: mug, coffee_cup: mug, teacup_chipped: mug,
  mikan: fruit, onigiri_salmon: fruit, onigiri_plum: fruit, onigiri_plain: fruit, pudding: fruit, pan_melon: fruit, nikuman: tray,
  coin: H('bowl', [0.42, -0.5, 0.36], { change: { relax: [0.62, 0.58, 0.62, 0.7] }, lean: [0.2, 0, 0], place: [0, 0.08, 0] }), saucer_worn: fruit,
  soap: fruit, matches: fruit, tape: fruit, bell: fruit, candle: fruit, needle_kit: fruit, teru_bozu: fruit, seeds: card, ice: tray,
  oden: both('carry', [0.36, -0.25, 0.1], { lean: [0.34, -0.12, 0], place: [-0.14, -0.045, -0.05] }), // low: the prompt is written across the middle
  bento: tray, bento_hot: tray, blanket: tray, towel: tray, cloth_black: tray, hat_knit: tray, hat_bundle: tray, scarf: tray, gloves: { ...mitten, other: mitten, lean: [0.05, 0, 0], place: [-0.15, 0.1, 0] }, mask_paper: card,
  photo: card, postcard: card, cassette: card, batteries: card, comb: card, locker_tag: card, name_plate: card, buy_clock: tray,
  letter: page, newspaper: page, magazine: page, fax: page, notebook: page, map_sketch: page, key: page, feather: { ...page, at: [0.1, -0.42, 0] },
  dango: stick(-0.36), cucumber: stick(-0.18, { change: {}, turn: [0, 0, PI / 2] }), brush: stick(0.05, { turn: [0, 0, PI / 2] }), leaf_umbrella: stick(-0.24), fan_paper: stick(-0.42),
  umbrella: H('wrap', [0.136, 0.3, 0], { turn: [0, PI, 0], lean: [0, 0, 0.34], place: [0, -0.2, 0] }),
}
export const holdOf = (name: string): Hold => holds[name] ?? holds[name.split('_')[0]!] ?? fruit
/** Things of one shape share their hands. */
export const shapeOf = (name: string) => (name.startsWith('oden_') ? 'oden' : name.startsWith('umbrella_') ? 'umbrella' : name === 'bento_hot' ? 'bento' : name)
/** Everything the player can carry. */
export const carried = Object.keys(holds).flatMap((n) => (n === 'oden' ? 'oden_egg' : n === 'umbrella' ? 'umbrella_red' : n === 'bento_hot' ? [] : n))
