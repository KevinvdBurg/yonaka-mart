// Where sound is, and how it reaches the ear: rooms, openings, distance, sides. Everything in street coordinates, metres, y up.
import type { Place, Weather } from './ambience';

export type V3 = readonly [number, number, number];
/** Same numbers as `layout` in src/engine/frame.ts, kept here so that the sound can be rendered without three.js. */
export const LAYOUT: Record<Exclude<Place, 'title' | 'none'>, { at: V3; quarter: 0 | 1 | 2 | 3 }> = {
  street: { at: [0, 0, 0], quarter: 0 }, shop: { at: [0.35, 0.15, -1], quarter: 0 }, room: { at: [0.85, 3.35, 0.4], quarter: 2 },
  bridge: { at: [-29.8, 0, 12], quarter: 1 }, stop: { at: [27.4, 0, 10.4], quarter: 2 }, hill: { at: [-8, 9, -31], quarter: 0 },
};
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
/** A point (or, with `turnOnly`, a direction) of a place, in street coordinates. */
export function toStreet(place: Place, x: number, y: number, z: number, turnOnly = false): [number, number, number] {
  const l = place === 'title' || place === 'none' ? LAYOUT.street : LAYOUT[place], c = COS[l.quarter], s = SIN[l.quarter], o = turnOnly ? [0, 0, 0] : l.at;
  return [x * c + z * s + o[0], y + o[1], z * c - x * s + o[2]];
}

/** The ear: where it is and which way it looks (level, length 1). */
export interface Ear { x: number; y: number; z: number; fx: number; fz: number }
export type Zone = 'out' | 'shop' | 'well' | 'room';
export type Zones = Record<Zone, number>;
const ZONES: Zone[] = ['out', 'shop', 'well', 'room'];

export const ss = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const band = (v: number, a: number, b: number, soft: number) => ss(a - soft, a + soft, v) * (1 - ss(b - soft, b + soft, v));

/** The rooms above the shop sound like the bedroom: wood, and the weather behind the panes. Same box as `towerBox` in src/engine/frame.ts. */
const inTower = (x: number, y: number, z: number) => ss(3.4, 4.4, y) * (1 - ss(14, 14.6, y)) * band(z, -4.6, 2.1, 0.2) * band(x, -4.7, 6.4, 0.2);
/** How much an ear at this point is in each room. Adds up to 1 and never jumps: doorways are a metre and a half deep. */
export function zones(x: number, y: number, z: number): Zones {
  const up = ss(2.7, 3.9, y);
  const shop = (1 - up) * (1 - ss(1.9, 3.3, z)) * ss(-5, -4.1, z) * band(x, -4.7, 5.4, 0.3);
  const room = up * ss(-1.95, -1.05, z) * (1 - ss(2.3, 2.8, z)) * band(x, -1.7, 3.4, 0.25);
  const well = Math.max(band(z, -6.1, -4.55, 0.45) * band(x, -0.9, 5.5, 0.3), up * band(z, -5.6, -1.5, 0.45) * band(x, 0, 1.75, 0.25));
  const s = shop + room + well, k = s > 1 ? 1 / s : 1, rest = Math.max(0, 1 - s), tower = rest * inTower(x, y, z);
  return { out: rest - tower, shop: shop * k, well: well * k, room: room * k + tower };
}
export const zoneOf = (z: Zones): Zone => ZONES.reduce((a, b) => (z[b] > z[a] ? b : a));

/** What a wall leaves: level, the top that gets through, and the opening the sound seems to come out of. */
type Way = { g: number; lp: number; via?: (from: V3, ear: Ear) => V3 };
const OPEN = 16000;
/** The storefront: a sound outside is heard at the point of the glass it is behind. That is how one can tell the window. */
const front = (from: V3, ear: Ear): V3 => { const span = from[2] - ear.z, k = Math.abs(span) < 0.01 ? 0.5 : (2.6 - ear.z) / span; return [Math.max(-3.3, Math.min(4.3, ear.x + (from[0] - ear.x) * Math.max(0, Math.min(1, k)))), 1.7, 2.6]; };
const DOOR: V3 = [0.35, 1.2, 2.6], FOOT: V3 = [4.35, 1.3, -4.4], HEAD: V3 = [0.85, 4.6, -1.45], PANE: V3 = [0.35, 4.57, 2.3], ROUND: V3 = [0.35, 4.9, -5.7];
const via = (p: V3) => () => p;
const WAYS: Record<Zone, Record<Zone, Way>> = {
  out: { out: { g: 1, lp: OPEN }, shop: { g: 0.42, lp: 950, via: front }, well: { g: 0.26, lp: 700, via: via(ROUND) }, room: { g: 0.4, lp: 1250, via: via(PANE) } },
  shop: { out: { g: 0.3, lp: 1000, via: via(DOOR) }, shop: { g: 1, lp: OPEN }, well: { g: 0.55, lp: 1700, via: via(FOOT) }, room: { g: 0.1, lp: 420, via: via(HEAD) } },
  well: { out: { g: 0, lp: 400 }, shop: { g: 0.5, lp: 1700, via: via(FOOT) }, well: { g: 1, lp: OPEN }, room: { g: 0.45, lp: 1500, via: via(HEAD) } },
  room: { out: { g: 0.06, lp: 700, via: via(PANE) }, shop: { g: 0.08, lp: 400, via: via(FOOT) }, well: { g: 0.45, lp: 1500, via: via(HEAD) }, room: { g: 1, lp: OPEN } },
};
/** What the shop door does while it stands open. */
const throughDoor = (from: Zone, to: Zone) => (from === 'out' && to === 'shop') || (from === 'shop' && to === 'out');

export interface Reach { /** Level at one metre of `ref` and inside it is 1. */ ref: number; /** 1 is the open air, more falls off faster. */ roll?: number; /** Nothing is left at this distance. */ max: number; /** Metres of width: a stream beside you is not in one ear. */ wide?: number }
export interface Heard { g: number; lp: number; pan: number; d: number }

const dist = (a: V3, x: number, y: number, z: number) => Math.hypot(a[0] - x, a[1] - y, a[2] - z);
/** What the ear gets of a sound at this point. */
export function hear(at: V3, zone: Zone, r: Reach, ear: Ear, here: Zones, door: number): Heard {
  let g = 0, pan = 0, top = 0, far = dist(at, ear.x, ear.y, ear.z);
  for (const z of ZONES) {
    const w = here[z]; if (w < 0.004) continue;
    let { g: k, lp } = WAYS[zone][z]; if (k <= 0) continue;
    if (throughDoor(zone, z)) { k += (0.72 - k) * door * 0.8; lp *= (4200 / lp) ** (door * 0.8); }
    const p = WAYS[zone][z].via?.(at, ear) ?? at, d = p === at ? dist(at, ear.x, ear.y, ear.z) : dist(p, ear.x, ear.y, ear.z) + dist(p, at[0], at[1], at[2]);
    const fall = (r.ref / (r.ref + Math.max(0, d - r.ref) * (r.roll ?? 1))) * (1 - ss(r.max * 0.6, r.max, d));
    const dx = p[0] - ear.x, dz = p[2] - ear.z, flat = Math.hypot(dx, dz) || 1e-6, side = (dx * -ear.fz + dz * ear.fx) / flat, ahead = (dx * ear.fx + dz * ear.fz) / flat;
    // air and the back of the head take the top off
    lp *= 1 / (1 + Math.max(0, d - r.ref) * 0.018); if (ahead < 0) lp *= 1 + ahead * 0.35;
    const a = w * k * fall * (ahead < 0 ? 1 + ahead * 0.1 : 1);
    g += a; pan += a * Math.max(-0.92, Math.min(0.92, side * 1.15)) * (flat / (flat + 0.5 + (r.wide ?? 0))); top += a * Math.log(lp);
  }
  return g > 0 ? { g, lp: Math.max(120, Math.exp(top / g)), pan: pan / g, d: far } : { g: 0, lp: 400, pan: 0, d: far };
}

/** The nearest point of a line, for a stream or a railway. */
export function nearest(a: V3, b: V3, ear: Ear): V3 {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], k = Math.max(0, Math.min(1, ((ear.x - a[0]) * dx + (ear.y - a[1]) * dy + (ear.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
  return [a[0] + dx * k, a[1] + dy * k, a[2] + dz * k];
}

export type Surface = 'tile' | 'wood' | 'stairs' | 'planks' | 'wet' | 'road' | 'stone' | 'grass' | 'snow' | 'platform';
const RAINY = ['rain', 'showers', 'storm', 'drizzle'];
/** What is underfoot at an ear that is about 1.55 m above it. */
export function surfaceAt(ear: Ear, weather: Weather): Surface {
  const { x, y, z } = ear, zone = zoneOf(zones(x, y, z)), snow = weather === 'snow';
  if (zone === 'shop') return z > 2.35 ? 'stone' : 'tile';
  if (zone === 'room') return x < 0 && z > -3 && y > 8.1 && y < 9.3 ? 'stone' : x < 0 && z < -3.4 ? 'stairs' : 'wood'; // the flagstones of the garden, the steps of the tower
  if (zone === 'well') return z < -3.9 && x > 0.95 && x < 3.85 ? 'stairs' : 'wood';
  if (z > 2 && z < 2.9 && Math.abs(x - 0.35) < 1.2 && y < 3) return 'stone'; // under the lintel, no snow
  if (z < 1.4 && x > -9.6 && x < -4.4) return snow ? 'snow' : z < -22 ? 'grass' : 'stone'; // the steps, then the meadow
  if (z < -20) return snow ? 'snow' : 'grass';
  if (x > 20.4) return snow && z > 9.2 ? 'snow' : 'platform'; // the roof keeps the back of it clear
  if (Math.abs(x + 29.8) < 3 && Math.abs(z - 12) < 1.1) return snow ? 'snow' : 'planks';
  if (snow) return 'snow';
  if (x < -6.9) return 'grass';
  if (x > 7) return 'stone';
  if (z < 4.5 || z > 12.25) return 'stone';
  return RAINY.includes(weather) ? 'wet' : 'road';
}
