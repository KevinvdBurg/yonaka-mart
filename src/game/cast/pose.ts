// What a body is asked to do in one frame. Lengths in metres of a grown-up (they shrink and grow with the character), angles in radians.
export type Hand = { x: number; y: number; z: number; /** turn of the wrist */ twist?: number; /** another drawing of the hand */ as?: string; /** which way the finger points, for a hand that has one drawn; x and y are then where its tip is */ dir?: number }
export type Shown = { name: string; at: 'l' | 'r' | 'both' | 'mouth'; x?: number; y?: number; turn?: number; size?: number; fade?: number }
export type Pose = {
  l: Hand | null; r: Hand | null
  /** Head: yaw to the viewer's right, nod down, tilt to a shoulder. */
  yaw: number; nod: number; tilt: number
  /** The whole figure leaning sideways, the upper body bowing forward, knees giving way (0 to 1), off the floor. */
  lean: number; bow: number; crouch: number; lift: number
  /** 0 faces you, 1 shows its back. */ spin: number
  /** Sitting on something this high. */ seat: number
  eyes: 'open' | 'closed' | 'down' | null; mouth: 'open' | 'shut' | null; back: boolean | null
  layers: string[]; shown: Shown[]; glow: number; tail: number; /** The ball: 0 in the hand, 1 on the floor. */ ball: number
  /** Draw a line in the air where this hand goes. */ trace: 'l' | 'r' | null
  /** Where what they were given goes, and the hands with it: `on` 0 stays where it is held, 1 there. `turn` about its own axis, `tip` towards the mouth. `let`: 1 and the hands are off it. */ thing: { x: number; y: number; z: number; on: number; turn: number; tip: number; let?: number } | null
}
export const blank = (): Pose => ({ l: null, r: null, yaw: 0, nod: 0, tilt: 0, lean: 0, bow: 0, crouch: 0, lift: 0, spin: 0, seat: 0, eyes: null, mouth: null, back: null, layers: [], shown: [], glow: 0, tail: 0, ball: 0, trace: null, thing: null })

/** The measures of one body, in its own metres. */
export type Body = {
  id: string; /** size next to a grown-up of 1.6 m */ k: number
  wide: number; hip: number; neck: number; face: number; top: number
  /** What it does with one hand it does with this one. */ main: 'l' | 'r'
  free: { l: boolean; r: boolean }; /** half the width of the head */ head: number
}
export const ease = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
/** Up between a and b, down between c and d. */
export const rise = (t: number, a: number, b: number, c = 1e9, d = 1e9 + 1) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)))
/** A place in front of the body. fx in half shoulders, outward for that hand; fy 0 at the hip, 1 at the neck. */
export function at(b: Body, side: 'l' | 'r', fx: number, fy: number, z = 0.12, more: Partial<Hand> = {}): Hand {
  const out = fy > 1 && fx > 1.3 ? Math.max(fx * b.wide, b.head + 0.09 * b.k) : fx * b.wide // a raised hand stays clear of a big head
  return { x: (side === 'l' ? -1 : 1) * out, y: b.hip + (b.neck - b.hip) * fy, z: z * b.k, ...more }
}
