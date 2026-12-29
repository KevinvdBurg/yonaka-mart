// One-shot sounds, built from filtered noise and damped modes: wood, paper, cloth, pottery, water.
import { fade, Group, type Kit, mtof, type Rng } from './core';
import { instruments } from './instruments';
import { MOTIF, note, RHYTHM } from './music';

export type Sfx = 'chime' | 'chimeBackward' | 'door' | 'step' | 'stepWet' | 'stepGrass' | 'pick' | 'put' | 'give' | 'page' | 'brush' | 'stamp' | 'coin' | 'till' | 'beep' | 'bag' | 'ladle' | 'pour' | 'drop' | 'sizzle' | 'microwave' | 'ding' | 'rice' | 'coffee' | 'cup' | 'slurp' | 'hop' | 'umbrella' | 'flip' | 'drum' | 'inkspread' | 'leaf' | 'cloth' | 'stone' | 'train' | 'bell' | 'unfold' | 'success' | 'unlock' | 'ui' | 'back' | 'wind' | 'thunder' | 'match' | 'stool'
  | 'stepTile' | 'stepWood' | 'stepStairs' | 'stepPlanks' | 'stepRoad' | 'stepStone' | 'stepSnow' | 'stepPlatform'
  | 'doorClose' | 'sign' | 'kettle' | 'pot' | 'wipe' | 'mop' | 'hat' | 'latch';

interface Pad {
  /** Filtered noise: a = attack, f2 = end frequency, c = colour. */
  n(t: number, dur: number, f: number, gain: number, o?: { q?: number; a?: number; f2?: number; type?: BiquadFilterType; c?: 'white' | 'pink' | 'brown' }): void;
  /** Damped sine: f2 = glide target. */
  s(t: number, f: number, dur: number, gain: number, o?: { f2?: number; a?: number }): void;
  /** Struck wooden or ceramic body: a few inharmonic modes plus the contact tick. */
  knock(t: number, f: number, gain: number, ring?: number): void;
  grains(t: number, span: number, count: number, lo: number, hi: number, gain: number, len?: number): void;
  note(t: number, midi: number, dur: number, vel: number): void;
  /** The door chime. */
  tape(t: number, turned: boolean): void;
  r: Rng;
}

const RECIPES: Record<Sfx, (p: Pad) => void> = {
  chime: (p) => p.tape(0, false),
  chimeBackward: (p) => p.tape(0, true),
  // both leaves run, then meet the post. The hand on the wood comes first, so it sounds the moment it is touched
  door: (p) => { p.knock(0, 310, 0.1, 0.04); p.n(0.02, 0.55, 500, 0.3, { f2: 1100, a: 0.18, c: 'pink', q: 1.2 }); p.grains(0.05, 0.4, 14, 250, 700, 0.12); p.knock(0.52, 150, 0.3); p.knock(0.6, 190, 0.14); },
  step: (p) => stepTile(p),
  // each step is a heel, then a toe; what is underfoot decides how hard, how hollow and how long
  stepTile: (p) => stepTile(p),
  stepWood: (p) => { const f = 118 + p.r() * 26; p.knock(0, f, 0.34, 0.13); p.n(0, 0.07, 520, 0.16, { type: 'lowpass' }); p.knock(0.07 + p.r() * 0.02, f * 1.28, 0.12, 0.08); if (p.r() < 0.16) squeak(p, 0.05, 330, 0.05); },
  stepStairs: (p) => { const f = 92 + p.r() * 24; p.knock(0, f, 0.42, 0.2); p.s(0.004, f * 1.52, 0.17, 0.07); p.n(0, 0.08, 420, 0.2, { type: 'lowpass' }); p.knock(0.08, f * 1.4, 0.1, 0.08); if (p.r() < 0.45) squeak(p, 0.03 + p.r() * 0.05, 230 + p.r() * 120, 0.11); },
  stepPlanks: (p) => { const f = 128 + p.r() * 34; p.knock(0, f, 0.36, 0.19); p.s(0.01, f * 0.52, 0.16, 0.1); p.knock(0.075, f * 1.6, 0.13, 0.07); p.grains(0.01, 0.07, 3, 600, 1300, 0.05); if (p.r() < 0.25) squeak(p, 0.05, 260, 0.07); },
  stepWet: (p) => { p.knock(0, 100, 0.18, 0.07); p.n(0, 0.18, 1400, 0.2, { f2: 2600, a: 0.02, q: 1, c: 'pink' }); p.grains(0.02, 0.12, 6, 900, 2400, 0.08); if (p.r() < 0.3) drip(p, 0.09 + p.r() * 0.05, 480 + p.r() * 300, 0.05); },
  stepRoad: (p) => { p.knock(0, 96 + p.r() * 14, 0.24, 0.06); p.n(0, 0.06, 900, 0.16, { c: 'pink', q: 0.6 }); p.grains(0.01, 0.09, 7, 1300, 3200, 0.07, 0.012); p.n(0.07, 0.05, 1200, 0.07, { c: 'pink' }); },
  stepStone: (p) => { p.knock(0, 168 + p.r() * 34, 0.28, 0.045); p.n(0, 0.05, 1300, 0.17, { c: 'pink', q: 0.7 }); p.knock(0.065, 236 + p.r() * 30, 0.12, 0.035); p.grains(0.03, 0.08, 4, 1500, 3000, 0.05, 0.012); },
  stepGrass: (p) => { p.n(0, 0.2, 2200, 0.14, { a: 0.04, c: 'pink' }); p.grains(0, 0.14, 12, 1500, 3800, 0.07); p.n(0, 0.08, 220, 0.3, { type: 'lowpass' }); },
  stepSnow: (p) => { p.n(0, 0.09, 260, 0.2, { type: 'lowpass' }); for (let i = 0; i < 20; i++) p.n(0.01 + i * 0.0095 + p.r() * 0.008, 0.018, 950 + p.r() * 700 - i * 14, 0.15 * Math.sin((Math.PI * (i + 1)) / 21), { q: 3.2, c: 'pink' }); p.n(0.01, 0.22, 1500, 0.08, { a: 0.05, c: 'pink' }); },
  stepPlatform: (p) => { p.knock(0, 82 + p.r() * 12, 0.36, 0.11); p.n(0, 0.055, 1000, 0.15, { c: 'pink', q: 0.6 }); p.knock(0.075, 150 + p.r() * 20, 0.13, 0.06); p.grains(0.02, 0.08, 4, 1200, 2600, 0.05, 0.012); },
  pick: (p) => { p.n(0, 0.09, 1200, 0.1, { f2: 2400, a: 0.03, c: 'pink' }); p.knock(0.05, 420, 0.2, 0.08); },
  put: (p) => { p.knock(0, 230, 0.4, 0.14); p.n(0, 0.07, 500, 0.16, { type: 'lowpass' }); },
  give: (p) => { p.n(0, 0.22, 900, 0.16, { a: 0.08, f2: 1500, c: 'pink' }); p.knock(0.18, 300, 0.26, 0.12); p.s(0.24, 587, 0.5, 0.05, { a: 0.03 }); },
  page: (p) => { p.n(0, 0.28, 1300, 0.22, { f2: 3200, a: 0.12, c: 'pink', q: 0.9 }); p.grains(0.04, 0.2, 9, 1800, 4000, 0.06); p.n(0.26, 0.07, 900, 0.14, { c: 'pink' }); },
  brush: (p) => { p.n(0, 0.45, 1100, 0.2, { f2: 2300, a: 0.16, c: 'pink', q: 1.1 }); p.n(0.06, 0.34, 420, 0.14, { a: 0.12, type: 'lowpass' }); },
  stamp: (p) => { p.knock(0, 130, 0.6, 0.16); p.n(0, 0.1, 800, 0.3, { type: 'lowpass' }); p.n(0.14, 0.12, 1800, 0.07, { a: 0.03, c: 'pink' }); },
  coin: (p) => { for (const [t, f] of [[0, 1900], [0.08, 2350], [0.135, 2150]]) { p.s(t, f * (0.97 + p.r() * 0.06), 0.22, 0.09); p.s(t, f * 1.52, 0.1, 0.035); p.knock(t, 600, 0.08, 0.04); } },
  till: (p) => { p.knock(0, 190, 0.35); p.n(0.04, 0.22, 700, 0.18, { a: 0.1, c: 'pink' }); p.knock(0.25, 140, 0.45, 0.2); p.s(0.27, 1320, 0.8, 0.1); p.s(0.27, 1976, 0.5, 0.035); },
  beep: (p) => { p.s(0, 880, 0.16, 0.16, { a: 0.02 }); p.s(0, 1760, 0.08, 0.025, { a: 0.02 }); p.knock(0, 500, 0.07, 0.03); },
  bag: (p) => { p.grains(0, 0.55, 40, 1200, 3600, 0.13, 0.025); p.n(0, 0.6, 1800, 0.07, { a: 0.2, c: 'pink' }); },
  ladle: (p) => { p.knock(0, 640, 0.18, 0.18); p.n(0.12, 0.45, 600, 0.24, { f2: 1200, a: 0.12, c: 'pink', q: 1.4 }); for (let i = 0; i < 7; i++) drip(p, 0.2 + i * 0.07 + p.r() * 0.04, 300 + p.r() * 500, 0.08); },
  // as long as a cup takes; setting the cup down ends it (see CUTS)
  pour: (p) => { p.n(0, 3, 560, 0.13, { f2: 1750, a: 0.2, c: 'pink', q: 2 }); for (let i = 0; i < 62; i++) drip(p, 0.05 + i * 0.046 + p.r() * 0.03, 300 + i * 11 + p.r() * 280, 0.05); },
  drop: (p) => { drip(p, 0, 520, 0.3); drip(p, 0.11, 850, 0.1); },
  sizzle: (p) => { p.n(0, 1.7, 2600, 0.07, { a: 0.15, c: 'pink', q: 0.6 }); p.grains(0, 1.5, 70, 1400, 4200, 0.09, 0.015); },
  microwave: (p) => { p.knock(0, 210, 0.3); for (const [f, g] of [[98, 0.11], [196, 0.06], [294, 0.02]]) p.s(0.12, f, 2.75, g, { a: 0.5 }); p.n(0.12, 2.65, 400, 0.1, { a: 0.5, type: 'lowpass', c: 'pink' }); },
  ding: (p) => { p.s(0, 1175, 1.6, 0.18, { a: 0.008 }); p.s(0, 1178, 1.4, 0.08); p.s(0, 2794, 0.5, 0.025); p.knock(0, 700, 0.07, 0.03); },
  rice: (p) => { for (const t of [0, 0.28, 0.56]) { p.n(t, 0.16, 650, 0.24, { a: 0.05, type: 'lowpass', c: 'pink' }); p.grains(t, 0.12, 8, 600, 1500, 0.06); p.knock(t + 0.1, 170, 0.1, 0.07); } },
  coffee: (p) => { p.knock(0, 260, 0.2); p.s(0.1, 118, 1, 0.08, { a: 0.25 }); p.n(0.1, 2.9, 900, 0.11, { a: 0.3, f2: 1600, c: 'pink', q: 1.2 }); p.grains(0.2, 1, 24, 500, 1600, 0.06); for (let i = 0; i < 44; i++) drip(p, 0.6 + i * 0.056 + p.r() * 0.03, 360 + i * 12 + p.r() * 120, 0.05); },
  cup: (p) => { p.knock(0, 880, 0.22, 0.14); p.knock(0.075, 940, 0.09, 0.1); p.n(0, 0.05, 400, 0.12, { type: 'lowpass' }); },
  slurp: (p) => { p.n(0, 0.3, 700, 0.28, { f2: 2000, a: 0.18, q: 3, c: 'pink' }); p.n(0.34, 0.24, 800, 0.22, { f2: 2200, a: 0.14, q: 3, c: 'pink' }); p.grains(0, 0.55, 14, 700, 1800, 0.07); },
  hop: (p) => { p.s(0, 210, 0.16, 0.18, { f2: 390, a: 0.02 }); p.knock(0.22, 140, 0.34, 0.1); p.grains(0.02, 0.08, 4, 500, 900, 0.1); },
  umbrella: (p) => { p.n(0, 0.2, 500, 0.3, { f2: 1600, a: 0.1, c: 'pink' }); p.knock(0.19, 280, 0.3, 0.08); p.n(0.19, 0.16, 800, 0.18, { type: 'lowpass' }); p.grains(0.22, 0.3, 14, 1200, 3000, 0.08); },
  flip: (p) => { p.n(0, 0.14, 800, 0.16, { f2: 2400, a: 0.07, c: 'pink' }); p.knock(0.14, 340, 0.3, 0.09); },
  drum: (p) => { p.s(0, 135, 0.9, 0.5, { f2: 72 }); p.s(0, 117, 0.35, 0.14); p.n(0, 0.12, 500, 0.4, { type: 'lowpass', c: 'pink' }); },
  inkspread: (p) => { p.n(0, 1.3, 300, 0.3, { f2: 1400, a: 0.6, type: 'lowpass', c: 'pink' }); p.grains(0.15, 0.8, 24, 500, 1400, 0.035); p.s(0.1, 147, 1.3, 0.07, { a: 0.5 }); },
  leaf: (p) => { p.grains(0, 0.3, 14, 1600, 4000, 0.08, 0.03); p.n(0, 0.34, 2000, 0.06, { a: 0.15, c: 'pink' }); },
  cloth: (p) => { p.n(0, 0.3, 700, 0.22, { a: 0.12, f2: 1500, c: 'pink' }); p.n(0.22, 0.28, 1100, 0.14, { a: 0.1, f2: 600, c: 'pink' }); },
  stone: (p) => { p.knock(0, 320, 0.3, 0.05); p.n(0, 0.1, 900, 0.22, { q: 1, c: 'pink' }); p.knock(0.09, 270, 0.14, 0.05); p.grains(0.1, 0.18, 7, 700, 2000, 0.07); },
  train: (p) => { p.n(0, 2.45, 260, 0.45, { a: 1.1, type: 'lowpass', c: 'brown' }); for (let i = 0; i < 5; i++) for (const d of [0, 0.14]) p.knock(0.3 + i * 0.42 + d, 120, 0.07 + 0.09 * Math.sin((i + 0.5) * 0.6), 0.08); for (const f of [311, 370]) p.s(0.4, f, 1.3, 0.035, { a: 0.35 }); },
  bell: (p) => { for (const [r, g, d] of [[1, 0.17, 3], [1.006, 0.09, 3], [2.4, 0.05, 1.6], [3.9, 0.02, 0.8], [0.5, 0.07, 2.8]]) p.s(0, 392 * r, d, g, { a: 0.006 }); p.knock(0, 500, 0.12, 0.05); },
  unfold: (p) => { for (const t of [0, 0.25, 0.55]) { p.n(t, 0.24, 1100, 0.17, { a: 0.09, f2: 2600, c: 'pink' }); p.grains(t, 0.18, 8, 1500, 3800, 0.06); } },
  success: (p) => { [3, 4, 5, 7].forEach((d, i) => p.note(i * 0.11, note('yo', d), 0.7, 0.3)); },
  unlock: (p) => { p.knock(0, 300, 0.3, 0.07); p.knock(0.12, 210, 0.35, 0.14); [0, 2, 3, 5, 8].forEach((d, i) => p.note(0.3 + i * 0.13, note('yo', d), 1, 0.26)); },
  ui: (p) => { p.knock(0, 520, 0.2, 0.06); p.n(0, 0.04, 1800, 0.04, { c: 'pink' }); },
  back: (p) => { p.knock(0, 340, 0.22, 0.07); p.knock(0.07, 270, 0.12, 0.06); },
  wind: (p) => { p.n(0, 2.8, 350, 0.3, { f2: 750, a: 1.2, q: 1.6, c: 'pink' }); p.n(0.4, 2.2, 900, 0.07, { f2: 600, a: 0.9, q: 4, c: 'pink' }); },
  thunder: (p) => { p.n(0, 2.5, 180, 0.7, { a: 0.12, f2: 70, type: 'lowpass', c: 'brown' }); p.n(0.05, 0.7, 500, 0.3, { a: 0.03, type: 'lowpass', c: 'pink' }); p.n(0.5, 1.7, 140, 0.4, { a: 0.3, type: 'lowpass', c: 'brown' }); },
  match: (p) => { p.n(0, 0.13, 2600, 0.18, { a: 0.02, f2: 4000, c: 'pink' }); p.n(0.13, 0.55, 700, 0.22, { a: 0.07, f2: 350, c: 'pink' }); p.grains(0.2, 0.4, 9, 800, 2200, 0.07); },
  doorClose: (p) => { p.n(0, 0.42, 950, 0.26, { f2: 480, a: 0.12, c: 'pink', q: 1.2 }); p.grains(0.04, 0.32, 11, 250, 700, 0.1); p.knock(0.4, 138, 0.28, 0.14); p.knock(0.455, 205, 0.12, 0.08); },
  // a wooden board turned on its string, coming to rest against the glass
  sign: (p) => { p.knock(0, 520, 0.12, 0.05); p.n(0, 0.16, 1000, 0.13, { f2: 2300, a: 0.06, c: 'pink' }); p.knock(0.17, 410, 0.3, 0.09); p.knock(0.27, 440, 0.14, 0.07); p.knock(0.345, 425, 0.07, 0.06); },
  // iron handle, lid, and the water moving inside
  kettle: (p) => { p.knock(0, 720, 0.17, 0.24); p.s(0.004, 1630, 0.3, 0.028); p.n(0.05, 0.34, 520, 0.12, { a: 0.1, f2: 900, c: 'pink', q: 1.6 }); p.knock(0.31, 860, 0.1, 0.17); for (let i = 0; i < 4; i++) drip(p, 0.1 + i * 0.06 + p.r() * 0.03, 260 + p.r() * 180, 0.05); },
  // the lid of the oden pot
  pot: (p) => { p.knock(0, 330, 0.22, 0.2); p.s(0.003, 1090, 0.26, 0.03); p.n(0.04, 0.5, 700, 0.14, { a: 0.18, f2: 1300, c: 'pink', q: 0.8 }); for (let i = 0; i < 5; i++) drip(p, 0.12 + i * 0.07 + p.r() * 0.04, 230 + p.r() * 260, 0.06); },
  // damp cloth on glass, and on the floor
  wipe: (p) => { p.n(0, 0.34, 850, 0.2, { a: 0.07, f2: 1700, c: 'pink', q: 1 }); for (let i = 0; i < 6; i++) p.s(0.07 + i * 0.03, 620 + i * 26 + p.r() * 20, 0.03, 0.028, { a: 0.008 }); },
  mop: (p) => { p.n(0, 0.42, 420, 0.24, { a: 0.1, f2: 800, c: 'pink', q: 0.8 }); p.grains(0.05, 0.3, 9, 700, 1700, 0.05); p.knock(0, 240, 0.09, 0.06); },
  // straw set down on a stone head, and pulled straight
  hat: (p) => { p.knock(0, 290, 0.24, 0.04); p.n(0, 0.07, 900, 0.18, { q: 0.8, c: 'pink' }); p.grains(0.01, 0.17, 16, 1300, 3400, 0.09, 0.014); p.n(0.24, 0.18, 1500, 0.09, { a: 0.06, c: 'pink', f2: 900 }); p.grains(0.25, 0.14, 8, 1500, 3200, 0.05, 0.012); },
  latch: (p) => { p.knock(0, 430, 0.24, 0.06); p.n(0.01, 0.05, 1500, 0.1, { c: 'pink' }); p.knock(0.065, 250, 0.32, 0.12); },
  stool: (p) => { p.n(0, 0.3, 240, 0.3, { a: 0.1, f2: 420, q: 3, c: 'pink' }); p.grains(0, 0.25, 10, 200, 500, 0.14); p.knock(0.3, 160, 0.4, 0.13); },
};

function stepTile(p: Pad) { p.knock(0, 105 + p.r() * 25, 0.3, 0.09); p.n(0, 0.09, 700, 0.14, { type: 'lowpass' }); p.knock(0.06 + p.r() * 0.015, 205 + p.r() * 30, 0.1, 0.05); p.n(0.05, 0.07, 1500, 0.04, { c: 'pink' }); }
function squeak(p: Pad, t: number, f: number, g: number) { for (let i = 0; i < 6; i++) p.n(t + i * 0.021, 0.03, f * 1.025 ** i, g, { q: 10, c: 'pink' }); }
/** When each note of the door chime falls, and which. Always the same, to the hair: it has to be known by heart before two o'clock. */
const CHIME = (() => { let t = 0; return MOTIF.map((d, i) => { const at = t; t += Math.min(RHYTHM[i], 1.5) * 0.23; return { t: at, f: mtof(note('yo', d, 0)), dur: i === MOTIF.length - 1 ? 0.95 : 0.6 }; }); })();
/** How much of the ringing-out the turned chime begins with. */
const RING = 0.8, TURNED = CHIME.at(-1)!.t + RING;
/** The chime as one recording, forwards or really backwards: every note swells up and closes on its own beginning. */
export function chimeTape(kit: Kit, turned: boolean) {
  const len = turned ? TURNED : CHIME.at(-1)!.t + 1.9;
  return kit.buffer(turned ? 'chime:turned' : 'chime', len, 1, (d, sr) => {
    for (const n of CHIME) for (const [r, a, ring] of [[1, 0.5, 1.8], [2.001, 0.1, 0.9], [3.93, 0.07, 0.25], [1.004, 0.14, 2]]) {
      const w = (2 * Math.PI * n.f * r) / sr, tau = (ring * Math.max(0.6, n.dur)) / 4.5, from = Math.round(n.t * sr);
      for (let i = from; i < d.length; i++) { const t = (i - from) / sr; if (t > tau * 9) break; d[i] += 0.34 * a * Math.sin(w * (i - from)) * Math.min(1, t / 0.006) * Math.exp(-t / tau); }
    }
    for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / (sr * (turned ? 0.25 : 0.1)));
    if (turned) d.reverse();
  });
}
function drip(p: Pad, t: number, f: number, g: number) {
  p.s(t, f, 0.09, g, { f2: f * 1.8, a: 0.006 });
}

/** Levels per sound so nothing is lost under the rain and nothing jumps out. */
const LEVEL: Record<Sfx, number> = {
  chime: 0.6, chimeBackward: 0.6, door: 1.4, step: 2.3, stepWet: 3.2, stepGrass: 1.9, pick: 2.1, put: 1.6, give: 1.4, page: 2.1,
  brush: 1.9, stamp: 0.95, coin: 1.5, till: 1, beep: 1.8, bag: 2.2, ladle: 1.4, pour: 1.5, drop: 2, sizzle: 2.2,
  microwave: 1.1, ding: 0.9, rice: 1.6, coffee: 1.2, cup: 2, slurp: 2, hop: 1, umbrella: 1.3, flip: 1.4, drum: 0.8,
  inkspread: 1.4, leaf: 2.6, cloth: 1.8, stone: 1.8, train: 0.9, bell: 0.8, unfold: 1.9, success: 0.9, unlock: 0.8, ui: 2.3,
  back: 2, wind: 1.6, thunder: 0.9, match: 1.6, stool: 1.1,
  stepTile: 2.3, stepWood: 1.7, stepStairs: 1.35, stepPlanks: 1.4, stepRoad: 3, stepStone: 2.1, stepSnow: 2.2, stepPlatform: 1.9,
  doorClose: 1.3, sign: 1.5, kettle: 1.7, pot: 1.5, wipe: 1.8, mop: 1.7, hat: 1.8, latch: 1.7,
};
export const SFX_NAMES = Object.keys(RECIPES) as Sfx[];

/** Setting the cup down ends the pouring, the bell ends the humming. */
export const CUTS: Partial<Record<Sfx, Sfx[]>> = { cup: ['pour', 'coffee'], ding: ['microwave'] };

/** Plays one sound and returns how to end it early. */
export function playSfx(kit: Kit, out: AudioNode, name: Sfx, t: number, r: Rng, o: { pan?: number; gain?: number; lp?: number } = {}): (t: number) => void {
  const recipe = RECIPES[name];
  if (!recipe) return () => {};
  const amp = kit.gain(LEVEL[name] * (o.gain ?? 1)), pan = kit.pan(o.pan ?? 0), far = o.lp && o.lp < 9000 ? [kit.filter('lowpass', o.lp, 0.4)] : [];
  [amp, ...far, pan, out].reduce((a, b) => a.connect(b));
  const g = new Group(kit, [amp, ...far, pan]);
  const tune = 0.97 + r() * 0.06;
  const offs = () => r() * 4;
  const n: Pad['n'] = (at, dur, f, gain, q = {}) => {
    const src = kit.source(kit.noise(q.c ?? 'white'), 1, true);
    const fl = kit.filter(q.type ?? 'bandpass', f * tune, q.q ?? (q.type === 'lowpass' ? 0.5 : 0.8));
    if (q.f2) { fl.frequency.setValueAtTime(f * tune, t + at); fl.frequency.exponentialRampToValueAtTime(q.f2 * tune, t + at + dur); }
    const a = q.a ?? 0.004;
    // long sounds keep their body, short ones decay like a tap
    const env = a > 0.03 ? kit.swell(t + at, gain, a, dur * 0.6, dur * 0.4) : kit.env(t + at, gain, a, dur);
    const soften = kit.filter('lowpass', 5200, 0.5);
    kit.run(src, [fl, soften, env], amp, t + at, t + at + dur + 0.03, g, offs());
  };
  const s: Pad['s'] = (at, f, dur, gain, q = {}) => {
    const osc = kit.osc('sine', f * tune);
    if (q.f2) { osc.frequency.setValueAtTime(f * tune, t + at); osc.frequency.exponentialRampToValueAtTime(q.f2 * tune, t + at + dur * 0.7); }
    const a = q.a ?? 0.004;
    const env = a > 0.1 ? kit.swell(t + at, gain, a, dur * 0.8, dur * 0.2) : kit.env(t + at, gain, a, dur);
    kit.run(osc, [env], amp, t + at, t + at + dur + 0.03, g);
  };
  recipe({
    n, s, r,
    knock: (at, f, gain, ring = 0.12) => {
      s(at, f, ring, gain * 0.7); s(at, f * 2.32, ring * 0.6, gain * 0.28); s(at, f * 4.1, ring * 0.3, gain * 0.1);
      n(at, 0.025, f * 4, gain * 0.5, { q: 0.7, c: 'pink', a: 0.002 });
    },
    grains: (at, span, count, lo, hi, gain, len = 0.02) => {
      for (let i = 0; i < count; i++) n(at + r() * span, len * (0.5 + r()), lo + r() * (hi - lo), gain * (0.4 + r()), { q: 2.5 });
    },
    note: (at, midi, dur, vel) => instruments.mallet(kit, amp, g, t + at, midi, dur, vel, 0),
    tape: (at, turned) => { const b = chimeTape(kit, turned); kit.run(kit.source(b), [], amp, t + at, t + at + b.duration, g); },
  });
  g.close();
  return (when) => fade(amp.gain, when, 0, 0.09);
}

// ---- the cats (src/game/cats.ts), added at the end: play('purr' as Sfx), play('mew' as Sfx) -------------------------
Object.assign(RECIPES as Record<string, (p: Pad) => void>, {
  // twenty-five soft beats a second, breathing in a little lighter than out
  purr: (p: Pad) => { for (let i = 0; i < 100; i++) { const t = i * 0.04, breath = 0.55 + 0.45 * Math.abs(Math.sin(t * 2.1)), edge = Math.min(1, t * 3, (4 - t) * 2); p.n(t, 0.028, 150 + 40 * Math.sin(t * 2.1), 0.5 * breath * edge, { type: 'lowpass', c: 'brown', a: 0.008 }); p.s(t, 52, 0.03, 0.05 * breath * edge, { a: 0.008 }); } },
  mew: (p: Pad) => { p.s(0, 560, 0.3, 0.09, { f2: 880, a: 0.06 }); p.s(0.02, 1120, 0.24, 0.025, { f2: 1700, a: 0.06 }); p.n(0, 0.2, 1500, 0.025, { a: 0.05, c: 'pink', q: 3 }); },
});
Object.assign(LEVEL as Record<string, number>, { purr: 0.55, mew: 0.45 });
