// How each of them walks, waits, comes in and goes. Lengths in metres, angles in radians.
export type Manner = {
  /** Length of one step, how high the foot comes, how much the body rises, rocks sideways and leans into it. */
  step: number; high: number; bounce: number; sway: number; ahead: number
  /** How far the arms swing, and how unevenly it goes: 0 flows, 1 stops at every step. */
  swing: number; halt: number
  hop?: boolean; glide?: boolean
  /** Acts: on coming to a stop, on going, now and then while waiting, while talking, when pleased. */
  arrive: string[]; leave: string; idle: string[]; talk: string[]; glad: string
}
const m = (step: number, high: number, bounce: number, sway: number, ahead: number, swing: number, halt: number, arrive: string, leave: string, idle: string, talk: string, glad = 'nod', more: Partial<Manner> = {}): Manner => ({ step, high, bounce, sway, ahead, swing, halt, arrive: arrive.split(' ').filter(Boolean), leave, idle: idle.split(' ').filter(Boolean), talk: talk.split(' ').filter(Boolean), glad, ...more })

export const manners: Record<string, Manner> = {
  // The office worker, the student and the old woman do nothing of themselves while they stand and talk: they hold a drawing (held.ts).
  // tired and tidy: long flat steps, the case hardly moves, a small bow in the door
  office: m(0.58, 0.05, 0.014, 0.012, 0.03, 0.35, 0.05, '', 'bow', '', '', 'nod'),
  // drags the heels, arms loose, half asleep
  student: m(0.5, 0.035, 0.02, 0.03, 0.05, 0.7, 0.15, '', 'wave', '', '', 'laugh'),
  // short and brisk, rocks from boot to boot, the stick keeps time
  granny: m(0.3, 0.06, 0.018, 0.055, 0.07, 0.25, 0.45, '', 'wave', '', '', 'laugh'),
  // on a line, like a ruler
  inspector: m(0.54, 0.07, 0.008, 0, 0, 0.15, 0, 'nod', 'bow', 'tags jot tags look2 jot', 'jot nod', 'nod'),
  nurse: m(0.5, 0.04, 0.012, 0.015, 0.02, 0.3, 0, 'sigh', 'wave', 'feet sigh feet look2', 'nod shrug', 'laugh'),
  baker: m(0.52, 0.06, 0.022, 0.045, 0, 0.35, 0.1, 'nod', 'nod', 'sniff look2 sniff pat', 'nod', 'laugh'), // no raised arm: the sleeve tears
  // rolls like a man who sits all day
  taxi: m(0.46, 0.05, 0.02, 0.05, -0.01, 0.6, 0.1, 'nod', 'nod', 'lounge look2', 'nod shrug', 'laugh'), // no raised arm: the drawing has no joint for it
  singer: m(0.36, 0.03, 0.01, 0.045, 0, 0.5, 0, 'spread', 'wave', 'hum pat hum sway', 'spread face sway', 'spread'),
  // no feet to be seen, no sound, no hurry
  kitsune: m(0.2, 0.01, 0.003, 0.01, 0, 0.08, 0, 'nod', 'bow', 'flutter look2 flutter', 'flutter nod', 'flutter', { glide: true }),
  // shy, small steps, everything held close
  crane: m(0.42, 0.05, 0.012, 0.01, 0.03, 0.2, 0.05, 'bow', 'bow', 'wait look wait', 'nod wait', 'bow'),
  crane_wet: m(0.34, 0.03, 0.01, 0.02, 0.09, 0, 0.25, 'shiver', 'bow', 'shiver look', 'nod', 'bow'),
  clerk: m(0.46, 0.05, 0.014, 0.02, 0.03, 0.35, 0.05, 'nod', 'wave', 'wait look2 face', 'shrug nod wait', 'laugh'),
  // tips from side to side, toes out
  tanuki: m(0.3, 0.07, 0.03, 0.09, -0.03, 0.5, 0.1, 'spread', 'wave', 'whistle pat look2', 'spread one pat', 'laugh'),
  // the parade walk: every step placed
  noppera: m(0.56, 0.05, 0.01, 0.008, 0, 0.4, 0, 'hat', 'hat', 'waveslow hat', '', 'cup'),
  futakuchi: m(0.3, 0.03, 0.016, 0.05, 0, 0.4, 0.05, 'nod', 'bow', 'dumplings pat look2', 'spread nod', 'laugh'),
  kappa: m(0.26, 0.09, 0.012, 0.03, -0.04, 0.3, 0.35, 'no', 'nod', 'look2 think pat', 'one spread', 'nod'), // never bows: the dish
  hitotsume: m(0.26, 0.06, 0.028, 0.03, 0.04, 0, 0, 'tofu', 'nod', 'tofu look2 look', 'tofu nod', 'jump'),
  zashiki: m(0.24, 0.08, 0.035, 0.03, 0.05, 0.4, 0, 'hop', 'hop', 'ball look2 ball hop', 'one no', 'hop'),
  // straight across the floor, no hurry, no sound
  child: m(0.22, 0.045, 0.012, 0.02, 0, 0.2, 0.2, 'prints', 'look', 'prints look', 'nod', 'nod'),
  urashima: m(0.56, 0.08, 0.03, 0.03, -0.03, 0.2, 0, 'look2', 'nod', 'look2 think', 'nod', 'laugh'),
  // the floor knows about it
  yamabiko: m(0.5, 0.05, 0.02, 0.05, 0.02, 0.1, 0.5, 'look', 'nod', 'sigh look look2', 'nod', 'nod'),
  forgotten: m(0.46, 0.05, 0.008, 0.012, 0.05, 0.1, 0.3, 'bow', 'bow', 'look sigh', 'nod', 'bow'),
  lanternghost: m(0.3, 0, 0.03, 0.04, 0.04, 0.4, 0, 'boo', 'look2', 'show look2 shiver', 'shrug spread', 'show', { glide: true }),
  kasa: m(0.42, 0.13, 0, 0.06, 0.05, 0.4, 1, 'look', 'away', 'look2 shiver hop', '', 'jump', { hop: true }),
  teapot: m(0.26, 0.09, 0, 0.09, 0.02, 0.4, 0.7, 'jump', 'jump', 'sway hop', 'spread pat', 'jump', { hop: true }),
  you: m(0.45, 0.05, 0.012, 0.02, 0.02, 0.5, 0, '', '', '', '', 'nod'),
}
export const plain: Manner = m(0.45, 0.05, 0.014, 0.02, 0.02, 0.4, 0, '', '', 'look2', 'nod')
