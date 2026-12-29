// What a face says. Nobody has loose brows or lids: they are painted on the two eye layers and the two mouth layers.
// So those four small nets are bent, on top of blinking and talking. Nothing extra is drawn or fetched.
export type Face = 'glad' | 'worn' | 'surprised' | 'soft'
/** In the units of the drawing. brow: up. tilt: inner ends up, outer ends down. top: upper lid up. low: lower lid up. cup: shut eyes become two arches. smile: corners up. wide, tall: added to the size of the mouth. */
export type Bend = { brow: number; tilt: number; top: number; low: number; cup: number; smile: number; wide: number; tall: number }
export const flat = (): Bend => ({ brow: 0, tilt: 0, top: 0, low: 0, cup: 0, smile: 0, wide: 0, tall: 0 })
export const FACES: Record<Face, Bend> = {
  glad: { brow: 9, tilt: 0, top: 4, low: 3, cup: 1, smile: 11, wide: 0.28, tall: 0 },
  worn: { brow: -2, tilt: 8, top: -8, low: 0, cup: 0, smile: -9, wide: -0.08, tall: 0 },
  surprised: { brow: 17, tilt: 1, top: 9, low: -2, cup: 0, smile: -7, wide: -0.24, tall: -0.08 },
  soft: { brow: 3, tilt: 5, top: -3, low: 2, cup: 0.7, smile: 6, wide: 0.1, tall: 0 },
}
export const FACE_NAMES = Object.keys(FACES) as Face[]

type Rig = {
  /** The middle of each eye. */ eyes: [[number, number], [number, number]]
  /** From there: up to the lashes, down to the edge of the iris, up to the lowest end of the brow. */ up: number; dn: number; brow: number
  /** The upper edge of a pair of glasses: nothing between the eye and there may move. */ rim?: number
  /** Drawn with the lids half down: how much further they go up when awake. */ sleepy?: number
  /** Shut eyes that are arches already. */ arched?: boolean
  /** Open eyes that are: a happy one shows those instead of shutting them. */ merry?: boolean
  /** The skin painted over a half shut eye ends here: a brow must not pull at it. */ skin?: number
  /** A moustache and a nose lie on the mouth layers: only the tips move. */ stache?: boolean
  /** How strongly the mouth goes along. */ mouth?: number
  /** What they look like when nothing is asked of them, and how much of it. */ own: [Face, number]
}
/** The people. The crane and the yokai have faces of their own. */
export const faceRigs: Record<string, Rig> = {
  student: { eyes: [[-70, 774], [20, 774]], up: 12, dn: 15, brow: 33, skin: 21, sleepy: 8, mouth: 1.25, own: ['worn', 0.35] },
  office: { eyes: [[-6, 834], [80, 832]], up: 18, dn: 14, brow: 45, rim: 40, mouth: 1.4, own: ['worn', 0.45] },
  nurse: { eyes: [[-68, 988], [28, 988]], up: 12, dn: 15, brow: 27, skin: 20, sleepy: 5, mouth: 1.3, own: ['worn', 0.5] },
  taxi: { eyes: [[-22, 1030], [78, 1030]], up: 17, dn: 13, brow: 21, stache: true, own: ['soft', 0.5] },
  granny: { eyes: [[70, 790], [177, 791]], up: 15, dn: 15, brow: 20, merry: true, mouth: 0.8, own: ['glad', 0.2] },
  baker: { eyes: [[-46, 1008], [58, 1010]], up: 19, dn: 14, brow: 25, arched: true, mouth: 1.8, own: ['soft', 0.45] },
  singer: { eyes: [[-46, 962], [50, 962]], up: 15, dn: 15, brow: 42, own: ['soft', 0.5] },
  inspector: { eyes: [[-42, 832], [43, 832]], up: 14, dn: 11, brow: 18, mouth: 1.3, own: ['worn', 0.25] },
  clerk: { eyes: [[-61, 1011], [29, 1021]], up: 18, dn: 15, brow: 31, own: ['soft', 0.3] },
  urashima: { eyes: [[-37, 984], [64, 983]], up: 26, dn: 23, brow: 34, arched: true, own: ['glad', 0.2] },
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const ramp = (x: number, a: number, b: number) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u) }
const line = (x: number, a: number, b: number) => clamp((x - a) / (b - a), 0, 1)
/** How far each corner of one of the four nets goes along with each part of the face: 5 numbers a corner. `xy`: the net at rest, in units of the drawing. */
export function weights(rig: Rig, layer: string, xy: (i: number) => [number, number], n: number, box: { x: number; y: number; half: number }): Float32Array {
  const out = new Float32Array(n * 5)
  for (let i = 0; i < n; i++) {
    const [x, y] = xy(i), o = i * 5
    if (layer.startsWith('mouth')) { // x: wide; y: smile, tall
      const u = (x - box.x) / box.half
      if (rig.stache) { out[o + 1] = 2.2 * u * u; continue }
      out[o] = x - box.x; out[o + 1] = (u * u - 0.35) * (rig.mouth ?? 1); out[o + 2] = y - box.y
      continue
    }
    const side = x < (rig.eyes[0][0] + rig.eyes[1][0]) / 2 ? 0 : 1, [ex, ey] = rig.eyes[side], s = side ? 1 : -1, v = y - ey, off = Math.abs(x - ex), by = 1 - ramp(off, 21, 30)
    const lift = line(v, rig.rim ?? rig.skin ?? rig.up, rig.brow), shut = layer === 'eyesClosed' ? 0 : 1, roof = rig.rim ? rig.rim - 8 : rig.brow
    out[o] = lift
    out[o + 1] = lift * clamp((-(x - ex) * s) / 28, -1.2, 1)
    out[o + 2] = shut * by * (v <= rig.up ? line(v, -rig.dn, rig.up) : 1 - line(v, rig.up, roof))
    out[o + 3] = shut * by * (v >= -rig.dn ? 1 - line(v, -rig.dn, rig.up) : line(v, -rig.dn - 6, -rig.dn))
    out[o + 4] = !shut && !rig.arched ? 21 * Math.max(0, 1 - (off / 23) ** 2) * line(v, -19, -13) * (1 - line(v, 5, 22)) : 0
  }
  return out
}
/** The bend for so much of each face. Never lower than the glasses or the lashes let a brow come. */
export function mix(rig: Rig, w: Record<Face, number>, out: Bend) {
  for (const k of Object.keys(out) as (keyof Bend)[]) { let a = 0; for (const f of FACE_NAMES) a += FACES[f][k] * w[f]; out[k] = a }
  out.top += (rig.sleepy ?? 0) * Math.min(1, w.glad + w.surprised + 0.6 * w.soft)
  const room = rig.brow - (rig.rim ?? rig.up); out.tilt = Math.min(out.tilt, room * 0.5 + Math.max(0, out.brow)); out.brow = Math.max(out.brow, -room * 0.3)
  out.top = clamp(out.top, -(rig.up + rig.dn) * 0.36, rig.rim ? (rig.rim - 8 - rig.up) * 0.8 : 40)
  return out
}

// ---- which face goes with which line
/** The lines that carry the story, by hand. Two faces together: the first is the mouth, the second only widens the eyes. */
const byHand: [RegExp, string, Face, Face?][] = [
  // student
  [/I passed\. I PASSED/, 'student', 'glad', 'surprised'], [/I got in! University/, 'student', 'glad', 'surprised'], [/It was the coffee\. I could|It was your tea\. My gran|It was the sour thing/, 'student', 'glad'],
  [/the silliest thing you sell/, 'student', 'glad'], [/^To chapter two/, 'student', 'glad'], [/There's a photo of this shop/, 'student', 'surprised'], [/kept the good one/, 'student', 'soft'],
  [/exam in nine hours/, 'student', 'worn'], [/Is this the shop that's open/, 'student', 'surprised'], [/Tell my mother I was happy/, 'student', 'worn'], [/paid for my mother's dinner/, 'student', 'glad'], [/what I had before that exam/, 'student', 'soft'],
  // office worker
  [/You're the new one/, 'office', 'soft'], [/that egg every Tuesday/, 'office', 'soft'], [/exactly the egg|Brown all the way in|lost a corner/, 'office', 'glad'], [/What was the name\?/, 'office', 'worn'],
  [/I can't feel them|They've gone again/, 'office', 'worn'], [/coming back, one finger|All reporting for work|That's nine\. \.\.\.Ten|Ten fingers, though/, 'office', 'glad'], [/minutes in me/, 'office', 'soft', 'surprised'], [/To nine minutes/, 'office', 'glad'],
  [/Thirty-two floors, in the dark/, 'office', 'worn'], [/None of my business/, 'office', 'soft'], [/daughter used to hold|daughter poured me/, 'office', 'soft'], [/It's you\. Have you eaten/, 'office', 'glad', 'surprised'], [/looks at the bowl, and then at the pot of mustard/, 'office', 'soft'],
  // nurse
  [/^Fourteen hours/, 'nurse', 'worn'], [/think about it\.$/, 'nurse', 'worn'], [/exactly how it feels/, 'nurse', 'soft'], [/There's no train to his house/, 'nurse', 'surprised'], [/Mr\. Tani went home/, 'nurse', 'soft'], [/Eleven whole minutes/, 'nurse', 'glad', 'surprised'], [/He's eating\./, 'nurse', 'glad'],
  // the old woman
  [/lost touch with my toes/, 'granny', 'worn'], [/alive till spring/, 'granny', 'surprised'], [/My husband used to tie/, 'granny', 'soft'], [/The last clerk used to stand/, 'granny', 'soft'], [/never had ten|Scottish up to the knee/, 'granny', 'glad'],
  // inspector
  [/forty-one questions/, 'inspector', 'worn'], [/It isn't on the form/, 'inspector', 'soft'], [/first warm thing today|like that\.$/, 'inspector', 'soft', 'surprised'], [/hair is eating a rice ball|That gentleman has no/, 'inspector', 'surprised'], [/\.\.\.You ran\?/, 'inspector', 'soft', 'surprised'],
  [/until spring/, 'inspector', 'soft'], [/^\.\.\.Whoever's still up/, 'inspector', 'soft'], [/I've resigned/, 'inspector', 'glad', 'surprised'], [/They'll hand the shop over/, 'inspector', 'glad'], [/a light somebody left on/, 'inspector', 'soft'],
  // the others
  [/Eleven years I've driven past/, 'taxi', 'soft'], [/nobody in it\.$/, 'taxi', 'surprised'], [/burnt my thumb/, 'baker', 'worn'], [/Tiny footprints\. Stone/, 'baker', 'surprised'], [/^\.\.\.That's me\. That's my song/, 'singer', 'soft', 'surprised'], [/karaoke place let me go/, 'singer', 'worn'],
]
const rules: [RegExp, Face][] = [
  [/\?!|\b[A-Z]{4,}\b|^(By who|Did you|Is that|What\b.*\?|Who\b.*\?|Your clock)|^Oo+h/, 'surprised'],
  [/!|\bperfect|\blovely|marvellous|there (it|they|she) (is|are)|^a+hh?\b|\bha\b|that's (it|the one|better|proper)|thank you|exactly|\bfestival|^good\b|nice one|holiday/i, 'glad'],
  [/\btired|asleep|\bexam\b|\bhours\b|\bcold(er)?\b|sorry|\blost\b|throbbing|\bdamn|never mind|run out|broken|gone\b|\bshut\b|unbearable|nobody\b/i, 'worn'],
  [/remember|used to|husband|mother|daughter|\bgran\b|grandson|\bson\b|\bhome\b|last clerk|good night|somebody|please\b|\blove\b|\bdear\b|quiet/i, 'soft'],
]
export type Feeling = { face: Face; eyes?: Face; /** Good or bad news that stays with them for the rest of the visit. */ stays: boolean }
export function feeling(id: string, text: string): Feeling | null {
  if (!faceRigs[id] || !text) return null
  for (const [re, who, face, eyes] of byHand) if (who === id && re.test(text)) return { face, ...(eyes ? { eyes } : {}), stays: true }
  const rule = rules.find(([re]) => re.test(text)); return rule ? { face: rule[1], stays: false } : null
}

// ---- what a line is about
/** Things in the shop that people talk about, and where they are. */
export const THINGS = { pot: [-1.3, 1.05, -1.6], steamer: [1.6, 1.15, -1.6], window: [3, 1.5, 3.6], shelf: [-2.3, 1.1, 1.3], photo: [-2.2, 1.52, -3.35] } as const
export type Thing = keyof typeof THINGS
const topics: [RegExp, Thing][] = [
  [/mustard|\bpot\b|\boden\b|\begg\b/i, 'pot'], [/\bbuns?\b/i, 'steamer'], [/photo of this shop/i, 'photo'], [/\bwindow\b|\bsnow\b|\brain|\bwind\b|\bbus\b|out in this|across the road|my cab|outside/i, 'window'], [/\bshelf\b|on the shelves|\btowel\?|\bgloves\b/i, 'shelf'],
]
export const topicOf = (text: string): Thing | null => topics.find(([re]) => re.test(text))?.[1] ?? null

/** The line that is being said now: cues() puts it here, and whoever starts to talk right after it takes it. */
let said = ''
export const saying = (text: string) => { said = text }
export const heardLine = () => { const s = said; said = ''; return s }
/** Lines about somebody who is not the one speaking. */
export const bystanders = (text: string) => byHand.filter(([re]) => re.test(text)).map(([, who]) => who)
