// The world's own sound: one continuous picture. Every source stands somewhere in the street's coordinates and is only alive while
// the ear could catch it. Nothing belongs to a "scene", so walking from the bed to the bridge changes levels and never starts anything over.
import { fade, glide, Group, hash, type Kit, type Mix, type Rng, rng } from './core';
import { type Ear, hear, type Heard, nearest, type Reach, ss, toStreet, type V3, type Zone, type Zones, zones } from './field';

export type Place = 'title' | 'shop' | 'room' | 'street' | 'bridge' | 'hill' | 'stop' | 'none';
export type Weather = 'rain' | 'showers' | 'fog' | 'snow' | 'drizzle' | 'storm' | 'clear' | 'still' | 'wind';

const RAIN: Record<Weather, number> = { rain: 1, showers: 0.75, drizzle: 0.35, storm: 1.35, fog: 0, snow: 0, clear: 0, still: 0, wind: 0 };
const WIND: Record<Weather, number> = { rain: 0.15, showers: 0.25, drizzle: 0.1, storm: 0.85, fog: 0.05, snow: 0.3, clear: 0.15, still: 0, wind: 1 };

/** The weather as it is now, on its way to what it will be. All 0..1 or a little over. */
/** How loud the wheels of the night train are: hardly there in the clouds. */
export const wheels = { loud: 1 };
interface Air { rain: number; wind: number; snow: number; fog: number; storm: number; /** Small animals speak up when it is not too wild. */ calm: number; dawn: number; clock: number; /** Riding in the night train. */ aboard: number }
type Ctx = { kit: Kit; out: AudioNode; group: Group; r: Rng; t: number; stops: ((t: number) => void)[] };
interface Every { next: number; min: number; max: number; fire(t: number): void }

// ---- how a sound is made ---------------------------------------------------------------------------------------
/** A looping filtered noise layer, optionally breathing slowly. */
function bed(c: Ctx, color: 'white' | 'pink' | 'brown', type: BiquadFilterType, f: number, q: number, gain: number, o: { pan?: number; lfo?: number; depth?: number; fdepth?: number; len?: number } = {}) {
  const { kit } = c, src = kit.source(kit.noise(color, o.len ?? 7.3), 1, true), fl = kit.filter(type, f, q), g = kit.gain(gain), extra: AudioNode[] = [];
  if (o.lfo) {
    // two slow waves that never line up again, so the breathing has no period one could learn
    for (const [k, a] of [[1, 0.62], [0.618, 0.38]] as const) {
      const l = kit.osc('sine', o.lfo * k), dg = kit.gain(gain * (o.depth ?? 0) * a), df = kit.gain((o.fdepth ?? 0) * a);
      l.connect(dg).connect(g.gain); l.connect(df).connect(fl.frequency); loop(c, l, [], null, [dg, df]);
    }
  }
  loop(c, src, [fl, g, kit.pan(o.pan ?? 0)], c.out, extra, c.r() * 6);
}
function loop(c: Ctx, src: AudioScheduledSourceNode, chain: AudioNode[], out: AudioNode | null, extra: AudioNode[] = [], offset?: number) {
  c.kit.run(src, chain, out, c.t, 1e7, c.group, offset, extra);
  c.stops.push((t) => src.stop(t));
}
type Rain = [name: string, perSec: number, lo: number, hi: number, decay: number];
const DROPS = { road: ['road', 55, 900, 3600, 0.004], glass: ['glass', 12, 500, 1700, 0.006], roof: ['roof', 34, 220, 900, 0.008], tin: ['tin', 30, 700, 2200, 0.006], leaves: ['leaves', 26, 420, 1500, 0.005], stream: ['stream', 34, 350, 1300, 0.012] } satisfies Record<string, Rain>;
/** Two lengths that only meet again after minutes, so no drop comes round in a rhythm. */
const TURNS = [13.1, 17.3] as const;
function dropBuffer(kit: Kit, [name, perSec, lo, hi, decay]: Rain, len: number) {
  return kit.buffer(`drops:${name}:${len}`, len, 1, (d, sr) => {
    const r = rng(hash(name) + Math.round(len * 10));
    for (let k = 0; k < perSec * len; k++) {
      // the loudest are held back: one loud drop per round is what gives a loop away
      const f = lo * (hi / lo) ** r(), a = Math.min(0.62, r() ** 3), n = Math.floor(sr * decay * 5), cos = 2 * Math.cos((2 * Math.PI * f) / sr), damp = Math.exp(-1 / (sr * decay));
      let at = Math.floor(r() * d.length), s1 = 0, s2 = -Math.sin((2 * Math.PI * f) / sr), e = a;
      for (let i = 0; i < n; i++) { d[at] += s1 * e * Math.min(1, i / 40); const s = cos * s1 - s2; s2 = s1; s1 = s; e *= damp; if (++at === d.length) at = 0; }
    }
  });
}
function drops(c: Ctx, kind: Rain, gain: number, spread = 0.6) {
  TURNS.forEach((len, i) => loop(c, c.kit.source(dropBuffer(c.kit, kind, len), 1, true), [c.kit.gain(gain * 0.85), c.kit.pan(i ? spread : -spread)], c.out, [], c.r() * len));
}
function hum(c: Ctx, f: number, gain: number) { loop(c, c.kit.osc('sine', f), [c.kit.gain(gain)], c.out); }
/** One short scheduled tone. */
function tone(c: Ctx, t: number, f: number, dur: number, gain: number, pan: number, f2?: number) {
  const o = c.kit.osc('sine', f);
  if (f2) { o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); }
  c.kit.run(o, [c.kit.swell(t, gain, dur * 0.25, dur * 0.6, dur * 0.4), c.kit.pan(pan)], c.out, t, t + dur + 0.02, c.group);
}
function puff(c: Ctx, t: number, f: number, q: number, dur: number, gain: number, pan: number, type: BiquadFilterType = 'bandpass', color: 'pink' | 'brown' = 'pink') {
  c.kit.run(c.kit.source(c.kit.noise(color), 1, true), [c.kit.filter(type, f, q), c.kit.swell(t, gain, dur * 0.3, dur * 0.4, dur * 0.6), c.kit.pan(pan)], c.out, t, t + dur + 0.05, c.group, c.r() * 6);
}
const every = (next: number, min: number, max: number, fire: (t: number) => void): Every[] => [{ next, min, max, fire }];

const drip = (gain: number, min = 0.7, max = 3, lo = 600) => (c: Ctx) => every(c.r() * 2, min, max, (t) => { const f = lo + c.r() * 500; tone(c, t, f, 0.07, gain * (0.5 + c.r()), (c.r() - 0.5) * 0.4, f * 1.7); });
const frogs = (gain: number, low = 340) => (c: Ctx) => every(1 + c.r() * 4, 2.2, 9, (t) => {
  const f = low + c.r() * 260, g = gain * (0.4 + c.r() * 0.6), n = 2 + Math.floor(c.r() * 5);
  for (let i = 0; i < n; i++) { const at = t + i * 0.085; tone(c, at, f, 0.055, g, 0, f * 1.12); tone(c, at, f * 2.4, 0.04, g * 0.3, 0); } // a croak is a train of soft pulses
});
const cricket = (gain: number, f: number) => (c: Ctx) => { let song = 0; return every(c.r() * 2, 0.42, 0.62, (t) => {
  if (song-- < -3 - c.r() * 6) song = 5 + Math.floor(c.r() * 14); if (song < 0) return; // sings a while, listens a while
  for (let i = 0; i < 4; i++) tone(c, t + i * 0.055, f * (0.995 + c.r() * 0.01), 0.035, gain * (0.7 + c.r() * 0.3), 0);
}); };
const bird = (gain: number) => (c: Ctx) => every(2 + c.r() * 4, 5, 14, (t) => { const f = 1500 + c.r() * 900; for (let i = 0; i < 2 + Math.floor(c.r() * 3); i++) tone(c, t + i * 0.19, f * (1 + c.r() * 0.2), 0.12, gain, 0, f * (c.r() < 0.5 ? 1.35 : 0.75)); });
const farTrain = (c: Ctx) => every(12 + c.r() * 25, 70, 140, (t) => {
  puff(c, t, 220, 0.6, 7, 0.12, 0, 'lowpass', 'brown');
  for (let i = 0; i < 10; i++) for (const d of [0, 0.16]) puff(c, t + 1.5 + i * 0.55 + d, 180, 1.5, 0.08, 0.085 * Math.sin((i + 1) / 3.6), 0);
  tone(c, t + 0.8, 330, 1.6, 0.009, 0); tone(c, t + 0.8, 392, 1.6, 0.006, 0);
});
/** Old wood: a few quick stick-slips that slide a little, never twice the same. */
const creak = (gain: number, min: number, max: number, f0 = 260) => (c: Ctx) => every(2 + c.r() * min, min, max, (t) => {
  const n = 4 + Math.floor(c.r() * 6), f = f0 * (0.8 + c.r() * 0.7), up = c.r() < 0.5 ? 1.03 : 0.97; let at = t;
  for (let i = 0; i < n; i++) { puff(c, at, f * up ** i, 9, 0.028, gain * (0.5 + 0.5 * Math.sin((Math.PI * (i + 1)) / (n + 1))), 0); at += 0.022 + c.r() * 0.03; }
});

// ---- what there is ---------------------------------------------------------------------------------------------
interface Source {
  id: string; zone: Zone; reach: Reach
  /** Where. A pair of points is a line: the nearest bit of it is what you hear. Several positions in `at` never sound twice. Without one it is all round. */
  at?: V3; line?: [V3, V3]; /** All round, with its own level and top per room. */ field?: Partial<Record<Zone, [number, number]>>
  /** How loud in this weather and at this spot, 0 is not there. */ level(a: Air, e: Ear): number
  make(c: Ctx): Every[] | void
}
const always = () => 1;
const shop = (x: number, y: number, z: number) => toStreet('shop', x, y, z), bridge = (x: number, y: number, z: number) => toStreet('bridge', x, y, z), hill = (x: number, y: number, z: number) => toStreet('hill', x, y, z), stop = (x: number, y: number, z: number) => toStreet('stop', x, y, z);
/** 0 in the street, 1 where the lane has turned its corner and the clearing opens. */
const bend = (e: Ear) => ss(-9, -18, e.x), wood = (e: Ear) => ss(-6, -12, e.x), high = (e: Ear) => ss(0, -20, e.z) * ss(2, 8, e.y), east = (e: Ear) => ss(9, 19, e.x);

export const SOURCES: Source[] = [
  // the rain: one sky, and what it falls on
  { id: 'rain', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 9000], shop: [0.34, 700], well: [0.22, 520], room: [0.4, 1100] }, level: (a, e) => a.rain * (1 - 0.45 * wood(e)) * (1 - 0.2 * high(e)),
    make: (c) => { bed(c, 'pink', 'lowpass', 3600, 0.4, 0.145, { lfo: 0.045, depth: 0.16 }); bed(c, 'brown', 'lowpass', 500, 0.5, 0.09, { len: 11.1 }); } },
  { id: 'rain-road', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 9000], shop: [0.05, 800] }, level: (a, e) => a.rain * (1 - wood(e)) * (1 - 0.7 * high(e)) * (1 - 0.6 * east(e)), make: (c) => { drops(c, DROPS.road, 0.17); } },
  { id: 'rain-leaves', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 9000] }, level: (a, e) => a.rain * Math.max(wood(e), 0.7 * high(e)), make: (c) => { drops(c, DROPS.leaves, 0.13); } },
  { id: 'rain-glass', zone: 'shop', reach: { ref: 1.6, max: 9, wide: 2 }, line: [[-2.9, 1.8, 2.55], [4.1, 1.8, 2.55]], level: (a) => a.rain, make: (c) => { drops(c, DROPS.glass, 0.17, 0.8); } },
  { id: 'rain-door', zone: 'shop', reach: { ref: 1.2, max: 9, wide: 0.8 }, at: [0.35, 1.2, 2.5], level: (a) => a.rain * 0.55, make: (c) => { bed(c, 'pink', 'bandpass', 1500, 0.4, 0.12, { len: 11.1 }); } },
  { id: 'rain-roof', zone: 'room', reach: { ref: 1, max: 1 }, field: { room: [1, 3000], well: [0.75, 1500] }, level: (a) => a.rain, make: (c) => { drops(c, DROPS.roof, 0.19, 0.75); } },
  { id: 'eaves', zone: 'out', reach: { ref: 1.6, max: 12, wide: 1.5 }, line: [[-4, 0.3, 3.55], [4.6, 0.3, 3.55]], level: (a) => Math.min(1, a.rain * 1.3), make: (c) => [...drip(0.06)(c), ...drip(0.04, 0.4, 1.7, 850)(c)] },
  { id: 'gutter', zone: 'out', reach: { ref: 1, max: 10 }, at: [5.35, 0.25, 2.9], level: (a) => a.rain, make: (c) => { bed(c, 'pink', 'bandpass', 900, 1.4, 0.1, { lfo: 0.3, depth: 0.25, fdepth: 120 }); return drip(0.1, 0.25, 0.8, 480)(c); } },
  { id: 'puddles', zone: 'out', reach: { ref: 2, max: 14 }, at: [-2.6, 0, 7.2], level: (a) => Math.min(1, a.rain) * 0.8, make: drip(0.055) },
  { id: 'thunder', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 6000], shop: [0.5, 260], well: [0.4, 200], room: [0.6, 340] }, level: (a) => a.storm, make: (c) => every(5, 16, 38, (t) => { const p = (c.r() - 0.5) * 0.9; puff(c, t, 170, 0.5, 4.5, 0.5, p, 'lowpass', 'brown'); puff(c, t + 0.4, 420, 0.5, 1.2, 0.2, p * 0.6, 'lowpass'); }) },

  // the air
  { id: 'night-air', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 2000], shop: [0.25, 220], room: [0.35, 300] }, level: always, make: (c) => { bed(c, 'brown', 'lowpass', 300, 0.5, 0.055, { len: 11.1, lfo: 0.03, depth: 0.3 }); } },
  { id: 'wind', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 6000], shop: [0.22, 260], well: [0.34, 420], room: [0.34, 330] }, level: (a, e) => Math.min(0.85, a.wind * 0.7 + 0.16 * wood(e) + 0.4 * high(e) + 0.22 * east(e)),
    make: (c) => { bed(c, 'pink', 'bandpass', 400, 1.3, 0.24, { lfo: 0.07, depth: 0.75, fdepth: 180, len: 11.1, pan: -0.2 }); bed(c, 'pink', 'bandpass', 860, 3, 0.055, { lfo: 0.13, depth: 0.9, fdepth: 240, pan: 0.35 }); } },
  { id: 'leaves', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 5000] }, level: (a, e) => (0.25 + Math.min(1, a.wind)) * Math.max(wood(e), 0.7 * high(e)) * (1 - a.snow * 0.8), make: (c) => { bed(c, 'pink', 'bandpass', 1700, 0.8, 0.045, { lfo: 0.11, depth: 0.85, fdepth: 420 }); } },
  { id: 'round-window', zone: 'well', reach: { ref: 1, max: 7 }, at: [0.35, 4.9, -5.7], level: (a) => Math.min(1, 0.12 + a.wind), make: (c) => { bed(c, 'pink', 'bandpass', 620, 7, 0.16, { lfo: 0.09, depth: 0.8, fdepth: 90 }); } },
  { id: 'far-train', zone: 'out', reach: { ref: 12, max: 95 }, at: [58, 2, 14], level: (a) => 1.6 * (1 - 0.6 * Math.min(1, a.rain)), make: farTrain },

  // the shop
  { id: 'shop-tone', zone: 'shop', reach: { ref: 1, max: 1 }, field: { shop: [1, 1200], well: [0.35, 300] }, level: always, make: (c) => { bed(c, 'brown', 'lowpass', 180, 0.7, 0.045); hum(c, 200, 0.0022); } },
  { id: 'fridge', zone: 'shop', reach: { ref: 1.3, roll: 1.1, max: 15, wide: 1.2 }, at: shop(-4.2, 1.0, 0.8), level: always, make: (c) => { hum(c, 100, 0.03); hum(c, 100.7, 0.012); hum(c, 200, 0.011); hum(c, 301, 0.004); bed(c, 'pink', 'bandpass', 330, 1.1, 0.03, { lfo: 0.05, depth: 0.2 }); } },
  { id: 'pot', zone: 'shop', reach: { ref: 1, max: 10 }, at: shop(-1.3, 1.05, -1.6), level: always, make: (c) => { bed(c, 'pink', 'bandpass', 420, 1.2, 0.032, { lfo: 0.31, depth: 0.5, fdepth: 60 }); return every(0.2, 0.06, 0.35, (t) => { const f = 180 + c.r() * 380; tone(c, t, f, 0.06, 0.045 * (0.3 + c.r()), 0, f * 1.9); }); } },
  { id: 'kettle', zone: 'shop', reach: { ref: 0.7, max: 6 }, at: shop(2.72, 1.05, -3.15), level: always, make: (c) => { bed(c, 'pink', 'bandpass', 2300, 1.4, 0.012, { lfo: 0.17, depth: 0.6, fdepth: 300 }); } },
  // stands still while it is two o'clock
  { id: 'clock', zone: 'shop', reach: { ref: 1.1, max: 9 }, at: shop(0, 2.74, 3.5), level: (a) => a.clock, make: (c) => { let tick = false; return every(0.5, 1, 1, (t) => { tick = !tick; puff(c, t, tick ? 1900 : 1500, 9, 0.025, 0.09, 0); tone(c, t, tick ? 820 : 660, 0.03, 0.011, 0); }); } },
  { id: 'shop-wood', zone: 'shop', reach: { ref: 1.5, max: 10 }, at: shop(3.4, 2.7, -2.8), level: always, make: creak(0.1, 24, 70, 220) },

  // stairs and bedroom. The alarm clock up there stopped at two, so it does not tick
  { id: 'well-tone', zone: 'well', reach: { ref: 1, max: 1 }, field: { well: [1, 500], room: [0.25, 260] }, level: always, make: (c) => { bed(c, 'brown', 'lowpass', 135, 1.6, 0.05, { lfo: 0.06, depth: 0.25 }); } },
  { id: 'stairs-wood', zone: 'well', reach: { ref: 1.6, max: 9 }, line: [shop(3.4, 0.5, -4.1), shop(0.8, 3.1, -4.1)], level: always, make: creak(0.15, 7, 19, 250) },
  { id: 'room-tone', zone: 'room', reach: { ref: 1, max: 1 }, field: { room: [1, 700], well: [0.3, 260] }, level: always, make: (c) => { bed(c, 'brown', 'lowpass', 200, 0.5, 0.034); } },
  { id: 'room-wood', zone: 'room', reach: { ref: 1.5, max: 7 }, at: [2.8, 5.5, 1.6], level: (a) => 0.6 + 0.4 * a.wind, make: creak(0.075, 18, 50, 300) },

  // the street
  { id: 'vending', zone: 'out', reach: { ref: 0.9, roll: 1.4, max: 11 }, at: [-7.45, 1.2, 3.3], level: always, make: (c) => { hum(c, 120, 0.03); hum(c, 240, 0.008); bed(c, 'pink', 'bandpass', 500, 1.2, 0.016); } },
  { id: 'lamp', zone: 'out', reach: { ref: 0.8, roll: 1.6, max: 8 }, at: [4.9, 4.1, 4.05], level: always, make: (c) => { hum(c, 200, 0.012); hum(c, 401, 0.004); } },
  { id: 'lanterns', zone: 'out', reach: { ref: 1.4, max: 9 }, line: [[-3.95, 2.6, 3.7], [4.65, 2.6, 3.7]], level: (a) => Math.min(1, a.wind * 1.2), make: creak(0.09, 5, 14, 520) },
  { id: 'frog-gutter', zone: 'out', reach: { ref: 2.5, max: 20 }, at: [-6.2, 0, 12.9], level: (a) => a.calm * 0.75, make: frogs(0.045, 420) },
  { id: 'frog-field', zone: 'out', reach: { ref: 3, max: 26 }, at: [13.5, 0, 3], level: (a) => a.calm, make: frogs(0.06, 360) },
  { id: 'cricket-street', zone: 'out', reach: { ref: 2, max: 13 }, at: [7.6, 0.2, 11.6], level: (a) => a.calm * (1 - 0.7 * Math.min(1, a.rain)), make: cricket(0.014, 3250) },

  // the stream: heard round the corner before it is seen. Woods in between keep the top of it back until the bend
  { id: 'stream', zone: 'out', reach: { ref: 3.6, roll: 0.95, max: 34, wide: 2.2 }, line: [bridge(-12, -0.5, 0), bridge(12, -0.5, 0)], level: (_a, e) => 0.5 + 0.5 * bend(e),
    make: (c) => { bed(c, 'pink', 'bandpass', 560, 0.7, 0.19, { lfo: 0.21, depth: 0.22, fdepth: 90 }); bed(c, 'brown', 'lowpass', 300, 0.6, 0.12, { len: 11.1 }); } },
  { id: 'stream-top', zone: 'out', reach: { ref: 2.6, roll: 1.2, max: 20, wide: 1.6 }, line: [bridge(-9, -0.4, 0.4), bridge(9, -0.4, 0.4)], level: (_a, e) => bend(e),
    make: (c) => { bed(c, 'pink', 'bandpass', 1500, 1, 0.065, { lfo: 0.37, depth: 0.4, fdepth: 220, len: 11.1 }); drops(c, DROPS.stream, 0.15, 0.7); } },
  { id: 'stream-stones', zone: 'out', reach: { ref: 1.6, max: 13 }, at: bridge(-3.4, -0.4, 0.9), level: always, make: (c) => { bed(c, 'pink', 'bandpass', 1050, 2.2, 0.075, { lfo: 0.53, depth: 0.5, fdepth: 210 }); return drip(0.05, 0.15, 0.7, 380)(c); } },
  { id: 'frog-stream', zone: 'out', reach: { ref: 2.6, max: 22 }, at: bridge(4.6, 0, 2.6), level: (a) => a.calm, make: frogs(0.06, 330) },
  { id: 'frog-reeds', zone: 'out', reach: { ref: 2.6, max: 22 }, at: bridge(-5.4, 0, -2.2), level: (a) => a.calm * 0.8, make: frogs(0.05, 480) },
  { id: 'bridge-wood', zone: 'out', reach: { ref: 1.6, max: 10 }, at: bridge(0.6, 0.6, -0.8), level: always, make: creak(0.07, 9, 26, 200) },

  // the hill
  { id: 'sea', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 900] }, level: (_a, e) => high(e), make: (c) => { bed(c, 'brown', 'lowpass', 420, 0.5, 0.11, { lfo: 0.09, depth: 0.7, fdepth: 90, pan: -0.45 }); } },
  ...([[-11.2, 9.4, -26.5, 3080], [-4.6, 9.3, -29, 3420], [-11.8, 9.8, -33.6, 3260], [-10.2, 5, -13.5, 3340], [-3.6, 9.6, -34, 2960]] as const).map(([x, y, z, f], i): Source => ({ id: 'cricket-' + i, zone: 'out', reach: { ref: 1.8, max: 13 }, at: [x, y, z], level: (a) => a.calm * (1 - 0.72 * Math.min(1, a.rain)) * (1 - 0.6 * a.dawn), make: cricket(0.026, f) })),
  { id: 'bird-hill', zone: 'out', reach: { ref: 4, max: 32 }, at: hill(4.5, 3.4, -3), level: (a) => a.calm * (0.25 + 0.75 * a.dawn), make: bird(0.05) },
  { id: 'bird-street', zone: 'out', reach: { ref: 4, max: 30 }, at: [6.2, 5.4, 13.4], level: (a) => a.calm * a.dawn, make: bird(0.045) },
  { id: 'gates-wood', zone: 'out', reach: { ref: 1.8, max: 12 }, line: [[-5.7, 3.4, -3], [-8, 10.5, -19]], level: (a) => 0.4 + 0.6 * Math.min(1, a.wind), make: creak(0.085, 8, 24, 240) },

  // the stop
  { id: 'rails', zone: 'out', reach: { ref: 1.7, max: 24, wide: 0.8 }, line: [stop(14, -0.6, -1.68), stop(-14, -0.6, -1.68)], level: always, make: (c) => every(1.5, 2, 9, (t) => { const f = 900 + c.r() * 300; for (const d of [0, 0.13]) { tone(c, t + d, f, 0.16, 0.06, 0); tone(c, t + d, f * 2.7, 0.07, 0.018, 0); puff(c, t + d, 700, 3, 0.03, 0.18, 0); } }) },
  { id: 'wires', zone: 'out', reach: { ref: 4, max: 24, wide: 3 }, line: [stop(14, 5.2, -2.2), stop(-14, 5.2, -2.2)], level: (a) => 0.5 + Math.min(1, a.wind), make: (c) => { for (const [f, g] of [[172, 0.05], [259, 0.03], [347, 0.016]]) bed(c, 'pink', 'bandpass', f, 26, g * 5, { lfo: 0.08 + f / 9000, depth: 0.8, fdepth: 3 }); } },
  { id: 'carriage', zone: 'out', reach: { ref: 1, max: 1 }, field: { out: [1, 2200] }, level: (a) => a.aboard * wheels.loud, make: (c) => {
    bed(c, 'brown', 'lowpass', 150, 0.8, 0.2, { lfo: 0.08, depth: 0.25 }); bed(c, 'pink', 'bandpass', 420, 0.8, 0.05, { lfo: 0.13, depth: 0.4, fdepth: 60, len: 11.1 }); hum(c, 87, 0.012);
    return every(0.4, 1.16, 1.24, (t) => { for (const [k, a] of [[0, 1], [0.15, 0.8], [0.5, 0.45], [0.65, 0.35]] as const) { tone(c, t + k, 92, 0.09, 0.1 * a, 0, 66); puff(c, t + k, 380, 1.2, 0.05, 0.12 * a, 0); } }); } },
  { id: 'rain-tin', zone: 'out', reach: { ref: 2.4, max: 13, wide: 2 }, at: stop(0, 2.6, 2.3), level: (a) => a.rain, make: (c) => { drops(c, DROPS.tin, 0.24, 0.7); return drip(0.06)(c); } },
];

/** Where the ear is when nobody says: the old way, one spot per place. */
const SPOT: Record<Exclude<Place, 'none'>, Ear> = {
  title: { x: 3.4, y: 1.6, z: 13.2, fx: -0.28, fz: -0.96 }, street: { x: 0.8, y: 1.6, z: 6.4, fx: 0, fz: -1 }, shop: { x: 0.45, y: 1.7, z: -3.4, fx: 0, fz: 1 }, room: { x: 0.55, y: 4.9, z: 0.2, fx: 0, fz: 1 },
  bridge: { x: -24.6, y: 1.6, z: 12, fx: -1, fz: 0 }, hill: { x: -8, y: 10.7, z: -27.6, fx: 0, fz: -1 }, stop: { x: 25.6, y: 1.55, z: 9.4, fx: 0, fz: 1 },
};

interface Live { s: Source; c: Ctx; gain: GainNode; top: BiquadFilterNode; pan: StereoPannerNode; ev: Every[]; quiet: number; g: number; lp: number; p: number }
/** Below this nobody hears it, not even in a quiet room. */
const FLOOR = 0.012;

export class Ambience {
  ear: Ear = { ...SPOT.shop }; door = 0; heard: Zones = zones(0, 1.6, 6);
  place: Place = 'none'; weather: Weather = 'clear'; /** The clock has stopped and no small animal speaks. */ still = false;
  private live = new Map<string, Live>();
  private air: Air = { rain: 0, wind: 0, snow: 0, fog: 0, storm: 0, calm: 0, dawn: 0, clock: 1, aboard: 0 };
  private last = -1; private given = -1e9; private easy = 0; private visit = 0; private birds = 0; private ticking = 1; private riding = 0;
  constructor(private kit: Kit, private mix: Mix, private out: AudioNode = mix.world) {}

  /** Which place the story is in, and its weather. Without `listen` this also puts the ear there. */
  set(place: Place, weather: Weather, now: number) {
    if (place === this.place && weather === this.weather) return;
    const fresh = this.place === 'none'; this.place = place; this.weather = weather;
    if (place === 'none') { for (const l of this.live.values()) this.end(l, now, 1.2); this.live.clear(); return; }
    if (now - this.given > 1) this.move(SPOT[place], now);
    if (fresh) this.breathe(1e3); // it is already raining when you come in
    this.update(now, true);
  }
  /** Where the ear is. */
  listen(ear: Ear, door: number, now: number, aboard = false) { this.given = now; this.riding = aboard ? 1 : 0; this.door = door; this.move(ear, now); if (now - this.last >= 1 / 30) this.update(now); }
  dawn(on: boolean) { this.birds = on ? 1 : 0; }
  clock(on: boolean) { this.ticking = on ? 1 : 0; }
  private move(ear: Ear, now: number) { if (Math.hypot(ear.x - this.ear.x, ear.y - this.ear.y, ear.z - this.ear.z) > 4) this.easy = now + 1.5; this.ear = { ...ear }; }

  private breathe(dt: number) {
    const w = this.weather, a = this.air, to = (k: keyof Air, v: number, tau: number) => { a[k] += (v - a[k]) * (1 - Math.exp(-dt / tau)); };
    to('rain', RAIN[w], 2.2); to('wind', WIND[w], 2.6); to('snow', w === 'snow' ? 1 : 0, 2.5); to('fog', w === 'fog' ? 1 : 0, 3); to('storm', w === 'storm' ? 1 : 0, 1.5);
    to('calm', this.still || w === 'snow' || w === 'storm' || w === 'wind' ? 0 : 1, 3); to('dawn', this.birds, 6); to('clock', this.still ? 0 : this.ticking, 0.15); to('aboard', this.riding, 0.9);
  }
  /** Set every source to what the ear gets of it now. */
  private update(now: number, force = false) {
    if (this.place === 'none') return;
    const dt = this.last < 0 ? 0 : now - this.last; if (!force && dt < 0.02) return; this.last = now; this.breathe(dt);
    const e = this.ear, here = (this.heard = zones(e.x, e.y, e.z)), a = this.air, tau = now < this.easy ? 0.45 : 0.07;
    // snow and fog take the top off everything out there
    const hush = here.out * Math.max(a.snow * 0.8, a.fog * 0.45);
    for (const s of SOURCES) {
      const h = this.at(s, e, here), shut = s.id === 'carriage' || s.zone !== 'out' ? 0 : a.aboard, g = h.g * s.level(a, e) * (1 - 0.75 * shut); let l = this.live.get(s.id);
      if (!l) { if (g < FLOOR) continue; l = this.begin(s, now, h); this.live.set(s.id, l); }
      if (g >= FLOOR * 0.6) l.quiet = now; else if (now - l.quiet > 3) { this.end(l, now, 0.4); this.live.delete(s.id); continue; }
      const lp = shut > 0.02 && h.lp > 700 ? h.lp ** (1 - shut) * 700 ** shut : h.lp > 1500 ? h.lp ** (1 - hush) * 1500 ** hush : h.lp;
      if (Math.abs(g - l.g) > 0.0015 + l.g * 0.004) glide(l.gain.gain, now, (l.g = g), tau);
      if (Math.abs(lp / l.lp - 1) > 0.012) glide(l.top.frequency, now, (l.lp = lp), tau);
      if (Math.abs(h.pan - l.p) > 0.006) glide(l.pan.pan, now, (l.p = h.pan), tau);
    }
    // the room answers what you do in it
    glide(this.mix.room.gain, now, 0.2 * here.shop + 0.34 * here.well + 0.13 * here.room + 0.015 * here.out, 0.12);
    glide(this.mix.air.gain, now, 0.025 + 0.055 * here.out * (1 - 0.8 * a.snow) + 0.05 * here.well, 0.12);
  }
  private at(s: Source, e: Ear, here: Zones): Heard {
    if (s.field) {
      let g = 0, top = 0; for (const z of ['out', 'shop', 'well', 'room'] as Zone[]) { const f = s.field[z]; if (!f || here[z] < 0.004) continue; let [k, lp] = f; if (z === 'shop' && s.zone === 'out') { k += (0.62 - k) * this.door * 0.45; lp *= 1 + 2.2 * this.door; } g += here[z] * k; top += here[z] * k * Math.log(lp); }
      return { g, lp: g ? Math.exp(top / g) : 400, pan: 0, d: 0 };
    }
    return hear(s.at ?? nearest(s.line![0], s.line![1], e), s.zone, s.reach, e, here, this.door);
  }
  private begin(s: Source, now: number, h: Heard): Live {
    const { kit } = this, gain = kit.gain(0), top = kit.filter('lowpass', h.lp, 0.4), pan = kit.pan(h.pan); gain.connect(top).connect(pan).connect(this.out);
    const c: Ctx = { kit, out: gain, group: new Group(kit, [gain, top, pan]), r: rng(hash(s.id) + 7919 * this.visit++), t: now, stops: [] }, ev = s.make(c) ?? []; for (const x of ev) x.next += now;
    return { s, c, gain, top, pan, ev, quiet: now, g: 0, lp: h.lp, p: h.pan };
  }
  private end(l: Live, now: number, seconds: number) { fade(l.gain.gain, now, 0, seconds); for (const stop of l.c.stops) stop(now + seconds + 0.05); l.ev = []; l.c.group.close(); }

  tick(now: number, horizon: number) {
    if (now - this.last > 0.15) this.update(now);
    for (const l of this.live.values()) for (const e of l.ev) {
      if (e.next < now - 0.2) e.next = now + l.c.r() * e.min;
      while (e.next < horizon) { e.fire(Math.max(now, e.next)); e.next += e.min + l.c.r() * (e.max - e.min); }
    }
  }
  /** What is heard now, loudest first. For measuring. */
  list() { return [...this.live.values()].map((l) => ({ id: l.s.id, g: +l.g.toFixed(3), lp: Math.round(l.lp), pan: +l.p.toFixed(2) })).sort((a, b) => b.g - a.g); }
  /** Everything that would take a while to work out, one bit at a time. */
  static warm(kit: Kit): (() => void)[] { return [...(['pink', 'brown'] as const).flatMap((k) => [7.3, 11.1].map((n) => () => void kit.noise(k, n))), () => void kit.noise('white'), ...Object.values(DROPS).flatMap((d) => TURNS.map((n) => () => void dropBuffer(kit, d as Rain, n)))]; }
}
