// How the parts of the game talk to each other.
import type { Camera, Object3D, PerspectiveCamera, RenderTarget, Vector3 } from 'three/webgpu'
import type { Sfx } from './audio'
import type { State } from './story/engine'
import type { OnceJob } from './story/parse'

export type Place = 'shop' | 'room' | 'street' | 'bridge' | 'hill' | 'stop' | 'tower'
export type Settings = {
  master: number; music: number; sound: number; voice: number // 0..1
  textSize: 1 | 1.25 | 1.5 | 1.75 | 2; textSpeed: 'slow' | 'normal' | 'instant'; captions: boolean
  reducedMotion: boolean; singlePress: boolean; sensitivity: number /* 0.3..2 */; invertY: boolean; keyTurn: number /* turning with keys, 0.4..1.5 */
  quality: 'low' | 'medium' | 'high'; dot: 'normal' | 'large'; brightness: number /* 0.8..1.4 */; fov: number /* 55..85, up and down */
  keepPockets: boolean /* pockets and money do not fade away */; plainHeadings: boolean /* titles and names in the letters of the text */
  keys: Record<'forward' | 'back' | 'left' | 'right' | 'turnLeft' | 'turnRight' | 'lookUp' | 'lookDown' | 'use' | 'putBack' | 'scroll', string> // KeyboardEvent.code
}

// ---- src/game/ui/index.ts : export function createUi(host: UiHost): Ui   and   export const defaultSettings: Settings
export type UiHost = { settings: Settings; changed(s: Settings): void; sound(name: Sfx): void }
export type Ui = {
  /** True while a full page (title, scroll, catalogue, prep, night page, pause) is open. The game then frees the mouse. */
  readonly modal: boolean
  title(o: { canContinue: boolean; night: number; done: boolean; page?: boolean }): Promise<'continue' | 'new' | 'page'> // page: a finished book can be opened again
  nightCard(n: number, title: string, resumed?: boolean, woke?: boolean): Promise<void>
  /** One line of speech. '_' is narration, 'me' the player. Resolves when the player moves on (first press completes the text). */
  say(who: string, text: string): Promise<void>
  /** Resolves with the chosen option's i. Works with the mouse locked: 1-4, arrows or wheel, then click, Enter or the use key. */
  ask(who: string, text: string, opts: { i: number; text: string }[]): Promise<number>
  /** What a customer is waiting for. Not on screen: the scroll shows it, in their own words, until clear(). */
  want(who: string, text: string, sketch?: import('./story/parse').Moment, /** the wish as the scroll has it */ alone?: string): void
  /** Remove speech, choice and want. A say or ask that is still open never resolves. */
  clear(): void
  /** The game leaves from the pause page to somewhere else: nothing waits behind that page any more. */
  unpause(): void
  prompt(text: string | null, low?: boolean): void // beside the centre dot, e.g. "Pour a coffee"; the ui adds the key. low: clear of the face of whoever you look at
  tip(text: string | null): void // instructions during a hand action
  hud(s: State, /** what stands in the row, as places in the bag */ row?: number[], /** what is in the hand can be put back from here */ back?: boolean): void // pockets (bag; held -1 is empty hands) and yen; night and clock show for a moment when they change
  visible(on: boolean): void
  toast(kind: 'item' | 'yen' | 'note' | 'room' | 'save', text: string): void
  caption(text: string): void // sound captions, when settings.captions
  prep(): Promise<string[]> // up to three ids of prepJobs
  scroll(s: State, hints: string[], hintUsed: () => void): Promise<void> // the request, what was just said, and hints one at a time on request
  catalogue(s: State, buy: (id: string) => boolean): Promise<void>
  nightEnd(s: State, title: string, /** With this head office's list has its own leaf behind a button. */ buy?: (id: string) => boolean): Promise<void>
  ending(s: State, picture?: string): Promise<void> // a warm last page and credits, looks back at what this player did
  /** A camera flash over the whole picture. */
  flash(): void
  pause(): Promise<'resume' | 'title'> // includes settings
  wipe(cover: boolean): Promise<void> // brushed ink that covers, or uncovers, the whole picture
  error(text: string): void
}

// ---- src/game/hands/index.ts : export function createHands(host: HandsHost): Hands
export type HandAction = 'oden' | 'rice' | 'coffee' | 'tea' | 'micro' | 'paint' | 'broth' | 'windows' | 'lanterns' | 'floor' | 'kettle' | OnceJob | 'hold_post' // the last ones happen once, on one night: they are no evening chores
export type HandsHost = {
  camera: PerspectiveCamera
  prop(name: string): Object3D // a fresh, shaded copy from game_props.glb, origin bottom centre, metres
  sound(name: Sfx, o?: { pan?: number; gain?: number }): void
  tip(text: string | null): void
  settings(): Settings
  /** The light the baked rooms are painted with now, so the hands stand in it too: look.lights. */
  light?(): Look['lights']
  /** How the story stands, for what the one-time jobs leave behind in the shop. */
  state?(): State | undefined
  /** What tonight's page of the scroll shows. */
  painting?(): import('./hands/paper').Painting
}
export type Hands = {
  readonly busy: boolean
  /** null when cancelled. item is an id from story/items.ts, or '' for actions that make nothing. quality 0..1. */
  /** auto: the hands do it by themselves, in about a second. stay: a finished painting waits for a press. */
  start(a: HandAction, o: { short: boolean; auto?: boolean; stay?: boolean }): Promise<{ item: string; quality: number } | null>
  /** Mouse movement in pixels while locked, already scaled by sensitivity. */
  move(dx: number, dy: number): void
  press(down: boolean): void
  wheel(step: number): void
  cancel(): void
  /** What a job looks like, to make its materials ready ahead of time. */
  sample(a: HandAction): Object3D
  /** Something the player carries, shown low on the right. null for nothing. */
  /** Your empty hand goes up for a moment. */ wave(): void
  hold(prop: string | null): void
  /** Out of the picture for a while, without letting go of it. */
  lower(on: boolean): void
  update(dt: number, t: number): void
}

// ---- src/game/cast/index.ts : export async function loadActor(id: string): Promise<Actor>
export type Actor = {
  id: string; object: Object3D /* origin between the feet */; height: number /* metres */; headHeight: number
  talk(on: boolean): void; mood(m: 'idle' | 'glad' | 'puzzled'): void
  goTo(p: Vector3, speed?: number): Promise<void> // walks, hops or glides as its rig says
  appear(seconds?: number): void; vanish(seconds?: number): Promise<void>
  light(warm: string, cool: string, amount: number): void // tints it into the place it stands in
  act?(name: string): Promise<void> // a gesture of cast/acts.ts, or 'leave'; what it does not know it does not do
  update(dt: number, t: number, eye: Vector3): void; dispose(): void
}
// ---- src/game/look/index.ts : export async function createLook(r: WebGPURenderer, scene: Scene, camera: PerspectiveCamera): Promise<Look>
export type LookFx = 'two' | 'fog' | 'clear' | 'blackout' | 'candle' | 'showa' | 'stool' | 'train' | 'paint' | 'parade'
export type Look = {
  render(): void; resize(): void; update(dt: number, t: number): void
  /** Grade for the hour and the weather. Fades over `seconds`. */
  grade(phase: string, weather: string, seconds?: number): void
  /** Where the camera stands, every frame: 0 indoors to 1 in the open, and how warm the place is graded. Follows the player's steps, so nothing switches at a threshold. */
  standing(at: { open: number; warmth: number }): void
  /** Prepare everything that is visible in the scene, so its first picture does not stutter. */
  warm(what?: Object3D, eye?: Camera, target?: RenderTarget): Promise<void>
  /** A one-off event. Resolves when play can go on; its lasting change stays until fx('clear') or another. */
  fx(name: LookFx, reduced: boolean): Promise<void>
  /** Light levels the game copies to its baked light groups each frame: colours multiplied into cool and warm. */
  readonly lights: { cool: [number, number, number]; warm: [number, number, number] }
}
