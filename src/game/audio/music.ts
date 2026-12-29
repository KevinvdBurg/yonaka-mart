// The score: seeded phrases built around one motif, one "deck" per mood. A theme is told in short sections with real silence between them;
// every section has its own lead voice, its own harmony and its own way into the motif, and every night shuffles them.
import { fade, Group, hash, type Kit, type Rng, rng } from './core';
import { type Inst, instruments, pianoBuffer, shamisenBuffer } from './instruments';

export type Mood = 'title' | 'dusk' | 'evening' | 'two' | 'outside' | 'tender' | 'dawn' | 'finale' | 'silence';

const SCALES = { yo: [0, 2, 5, 7, 9], in: [0, 1, 5, 7, 8], hira: [0, 2, 3, 7, 8] };
type Scale = keyof typeof SCALES;
const ROOT = 62; // D
/** Scale degree (may be negative or past the octave) to midi. */
export const note = (s: Scale, deg: number, oct = 0) => ROOT + 12 * (oct + Math.floor(deg / 5)) + SCALES[s][((deg % 5) + 5) % 5];

/** The motif, as degrees and beats. In D yo: A B D B G A. */
export const MOTIF = [3, 4, 5, 4, 2, 3];
export const RHYTHM = [1, 0.5, 1.5, 1, 1, 3];

interface Ev { b: number; i: Inst; m: number; d: number; v: number; p: number } // b,d in beats
/** Where in the piece: n counts phrases, j phrases within this section, k sections. */
interface Spot { n: number; j: number; k: number; lead: Inst }
interface Def {
  scale: Scale; bpm: number; beats: number; level: number
  /** Phrases in a section, and seconds of nothing after it. */ span: [number, number]; rest: [number, number]
  /** Who may carry the melody, section by section. */ leads: Inst[]
  phrase(n: number, r: Rng, s: Scale, at: Spot): Ev[]
}

type Line = [deg: number, beats: number][];

/** The first phrase of every other section states the motif; the others lead into it, bend it, or answer with a short walk. */
function melody(at: Pick<Spot, 'j' | 'k'>, r: Rng, rest = 0.15): Line {
  const plain: Line = MOTIF.map((d, i) => [d, RHYTHM[i]]);
  if (at.j === 0 && at.k % 2 === 0) return plain;
  if (at.j === 0 || at.j % 3 === 2) {
    const kind = Math.floor(r() * 6);
    if (kind === 0) return plain.map(([d, b]) => [d - 2, b]);
    if (kind === 1) return [...plain.slice(0, 3), [3, 2], [-99, 3]];
    if (kind === 2) return [[-99, 1], ...plain.slice(0, 4), [r() < 0.5 ? 1 : 5, 3]];
    if (kind === 3) return [[3, 1.5], [4, 0.5], [5, 1], [7, 1], [5, 1], [3, 3]];
    if (kind === 4) return [[5, 2], [4, 1], [3, 1.5], [2, 0.5], [3, 3]]; // from the top down
    return [[3, 2], [4, 1], [5, 4], [-99, 1]]; // only its first half, slowly
  }
  const l: Line = [];
  let d = 2 + Math.floor(r() * 4), left = 8;
  while (left > 3) {
    const b = [0.5, 1, 1, 1.5, 2][Math.floor(r() * 5)];
    l.push([r() < rest ? -99 : d, b]);
    left -= b;
    d = Math.max(0, Math.min(8, d + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)]));
  }
  l.push([r() < 0.6 ? 0 : 3, Math.max(1, left)]);
  return l;
}

function lay(l: Line, i: Inst, s: Scale, oct: number, v: number, r: Rng, o: { at?: number; pan?: number; legato?: number; p?: number } = {}): Ev[] {
  const out: Ev[] = [];
  let b = o.at ?? 0;
  for (const [deg, beats] of l) {
    if (deg !== -99 && r() < (o.p ?? 1)) out.push({ b: b + r() * 0.04, i, m: note(s, deg, oct), d: beats * (o.legato ?? 1), v: v * (0.85 + r() * 0.3), p: (o.pan ?? 0) + (r() - 0.5) * 0.2 });
    b += beats;
  }
  return out;
}

const ROOTS = [0, 3, 2, 0, 1, 3, 4, 0];
const chord = (s: Scale, n: number) => { const d = ROOTS[n % ROOTS.length]; return [note(s, d, -2), note(s, d + 3, -2), note(s, d + 5, -2), note(s, d + 7, -2)]; };
const pad = (s: Scale, n: number, beats: number, v: number): Ev[] => chord(s, n).map((m, j) => ({ b: 0, i: 'strings', m, d: beats - 0.6, v: v * (j ? 0.8 : 1), p: (j - 1.5) * 0.25 }));
const low = (s: Scale, n: number, r: Rng, v: number): Ev[] => {
  const c = chord(s, n);
  return [{ b: 0, i: 'piano', m: c[0], d: 4, v, p: -0.2 }, { b: 2 + r() * 0.1, i: 'piano', m: c[1], d: 3, v: v * 0.7, p: -0.1 }, { b: 4, i: 'piano', m: c[2], d: 4, v: v * 0.6, p: -0.15 }];
};

/** The melody, given to whoever carries this section. */
const HOW: Partial<Record<Inst, { v: number; oct: number; p: number }>> = { piano: { v: 1, oct: 0, p: 0 }, mallet: { v: 0.72, oct: 0, p: 0.18 }, shamisen: { v: 1.05, oct: 0, p: -0.22 }, shaku: { v: 0.8, oct: 0, p: 0.24 } };
const sing = (l: Line, at: Spot, s: Scale, v: number, r: Rng, o: { at?: number; pan?: number; legato?: number; p?: number } = {}) => { const h = HOW[at.lead]!; return lay(l, at.lead, s, h.oct, v * h.v, r, { ...o, pan: h.p }); };

const DEFS: Record<Exclude<Mood, 'silence'>, Def> = {
  title: { scale: 'yo', bpm: 56, beats: 10, level: 0.64, span: [4, 6], rest: [6, 11], leads: ['piano', 'mallet', 'piano', 'shaku'], phrase: (n, r, s, at) => [
    ...pad(s, n, 10, 0.55), ...sing(melody(at, r), at, s, 0.62, r, { legato: 1.4 }), ...(n % 2 ? low(s, n, r, 0.35) : [])] },
  dusk: { scale: 'yo', bpm: 60, beats: 10, level: 0.7, span: [3, 5], rest: [11, 22], leads: ['piano', 'shamisen', 'piano', 'mallet'], phrase: (n, r, s, at) => [
    ...pad(s, n + 1, 10, 0.5), ...(at.j === 3 ? low(s, n, r, 0.4) : sing(melody(at, r, 0.25), at, s, 0.55, r, { legato: 1.3, at: 1 })),
    ...low(s, n + 1, r, 0.28)] },
  evening: { scale: 'yo', bpm: 52, beats: 8, level: 0.78, span: [3, 5], rest: [16, 34], leads: ['piano', 'mallet', 'piano', 'shamisen', 'shaku'], phrase: (n, r, s, at) => [
    ...low(s, n, r, 0.42), ...sing(melody(at, r, 0.3), at, s, 0.48, r, { legato: 1.5, p: at.j ? 0.85 : 1 }),
    ...(at.k % 3 === 2 ? [] : [1, 3, 5, 7].filter(() => r() < 0.8).map((b): Ev => ({ b, i: 'brush', m: 98, d: 0.7, v: 0.07, p: 0.25 }))),
    ...(n % 3 === 1 ? pad(s, n, 8, 0.3) : [])] },
  two: { scale: 'in', bpm: 92, beats: 8, level: 0.72, span: [6, 9], rest: [9, 17], leads: ['shamisen', 'shamisen', 'shaku'], phrase: (n, r, s, at) => {
    const call = lay(melody(at, r, 0.1), at.lead, s, 0, at.lead === 'shamisen' ? 0.62 : 0.5, r, { pan: -0.25, legato: 0.9 });
    const bounce = [0.5, 1.5, 2.5, 4.5, 5.5, 6.5].filter(() => r() < 0.55).map((b): Ev => ({ b: b + 0.08, i: 'shamisen', m: note(s, ROOTS[n % 8] + (r() < 0.5 ? 0 : 3), -1), d: 0.4, v: 0.35, p: -0.35 }));
    const flute = n % 2 && at.lead !== 'shaku' ? lay([[-99, 3], [5, 1], [7, 0.5], [5, 2.5]], 'shaku', s, 0, 0.6, r, { pan: 0.3 }) : [];
    const drum = (at.j === 0 ? [] : [0, 3.5, 4, ...(n % 4 === 3 ? [6, 6.5, 7] : [])]).map((b): Ev => ({ b, i: 'taiko', m: b === 3.5 ? 43 : 38, d: 1, v: b === 0 ? 0.5 : 0.26, p: 0.1 }));
    return [...call, ...bounce, ...flute, ...drum];
  } },
  outside: { scale: 'hira', bpm: 40, beats: 14, level: 0.52, span: [2, 3], rest: [14, 30], leads: ['shaku'], phrase: (n, r, s, at) => {
    const l: Line = at.j === 0 && at.k % 2 === 0 ? [[3, 1.5], [4, 0.5], [5, 2.5], [-99, 1], [4, 1], [2, 1], [3, 2.5]]
      : [[[5, 3, 2][n % 3], 2], [3 + Math.floor(r() * 3), 1], [-99, 1.5], [r() < 0.5 ? 1 : 2, 1], [0, 3]];
    return [...lay(l, 'shaku', s, 0, 0.72, r, { legato: 0.95 }), ...(at.k % 3 === 1 ? chord(s, n).slice(0, 2).map((m, j): Ev => ({ b: 5 + j * 0.4, i: 'piano', m, d: 5, v: 0.2, p: -0.25 })) : [])];
  } },
  tender: { scale: 'yo', bpm: 44, beats: 10, level: 0.98, span: [3, 4], rest: [9, 18], leads: ['piano', 'piano', 'shaku'], phrase: (n, r, s, at) => [
    ...sing(melody(at, r, 0.2), at, s, 0.42, r, { legato: at.lead === 'piano' ? 1.8 : 0.95 }),
    ...chord(s, n).slice(0, 3).map((m, j): Ev => ({ b: j * 0.35, i: 'piano', m, d: 6, v: 0.26, p: -0.2 }))] },
  dawn: { scale: 'yo', bpm: 58, beats: 10, level: 0.56, span: [4, 6], rest: [9, 18], leads: ['piano', 'mallet', 'shaku'], phrase: (n, r, s, at) => [
    ...pad(s, n, 10, 0.75), ...sing(melody(at, r, 0.1), at, s, 0.55, r, { legato: at.lead === 'shaku' ? 0.95 : 1.5 }),
    ...chord(s, n).map((m, j): Ev => ({ b: j * 0.5, i: 'piano', m: m + 12, d: 3, v: 0.25, p: 0.2 })),
    ...(n % 2 ? lay([[-99, 4], [7, 1.5], [8, 0.5], [10, 3]], 'strings', s, 0, 0.4, r) : [])] },
  finale: { scale: 'yo', bpm: 72, beats: 8, level: 0.52, span: [12, 16], rest: [6, 10], leads: ['piano'], phrase: (n, r, s, at) => {
    const m = melody(n % 2 ? { j: 0, k: 0 } : at, r, 0.05);
    return [...pad(s, n, 8, 0.7), ...lay(m, 'piano', s, 0, 0.55, r, { legato: 1.3 }),
      ...lay(m, 'shamisen', s, 0, 0.42, r, { pan: -0.35 }),
      ...(n % 2 ? lay(m, 'shaku', s, 0, 0.55, r, { pan: 0.35 }) : lay([[5, 4], [3, 4]], 'shaku', s, 0, 0.4, r, { pan: 0.35 })),
      ...[0, 2.5, 4, 6, ...(n % 4 === 3 ? [7, 7.5] : [])].map((b): Ev => ({ b, i: 'taiko', m: b % 4 ? 43 : 38, d: 1, v: b === 0 ? 0.45 : 0.22, p: 0 }))];
  } },
};

interface Deck { mood: Mood; def: Def; gain: GainNode; group: Group; start: number; next: number; n: number; j: number; k: number; span: number; tempo: number; queue: (Ev & { t: number; dur: number })[]; until: number; seed: number }
/** How long a theme waits before it speaks, after another one has gone. Nothing pushes in. */
const BREATH: Record<Exclude<Mood, 'silence'>, number> = { title: 0.6, dusk: 1.2, evening: 1.6, two: 0.8, outside: 2.4, tender: 2.4, dawn: 1.8, finale: 0.8 };

export class Music {
  private decks: Deck[] = [];
  private current: Mood = 'silence';
  private visit = 0;
  night = 1;
  constructor(private kit: Kit, private out: AudioNode) {}

  set(mood: Mood, now: number) {
    if (mood === this.current) return;
    this.current = mood;
    const live = this.decks.filter((d) => d.until === Infinity);
    // change at the sounding phrase's end, never more than 3 s away
    const sounding = live.find((d) => d.start <= now + 0.05);
    const retiring = this.decks.find((d) => d.until !== Infinity && d.until > now);
    const at = sounding ? Math.min(sounding.next > now ? sounding.next : now + 3, now + 3) : retiring ? retiring.until : now + 0.05;
    for (const d of live) {
      const t = d.start > now + 0.05 ? now : at;
      d.until = t;
      d.queue = d.queue.filter((e) => e.t < t);
      // the last chord rings out by itself while the level sinks under it
      fade(d.gain.gain, Math.max(now, t - 0.4), 0, t === now ? 0.05 : 3.2);
    }
    if (mood === 'silence') return;
    const def = DEFS[mood], start = at + (sounding || retiring ? BREATH[mood] : 0), seed = hash(mood) + 101 * this.visit++ + 7907 * this.night;
    const gain = this.kit.gain(0);
    gain.connect(this.out);
    gain.gain.setValueAtTime(def.level * 0.35, start);
    gain.gain.linearRampToValueAtTime(def.level, start + 2.2);
    this.decks.push({ mood, def, gain, group: new Group(this.kit, [gain]), start, next: start, n: 0, j: 0, k: (this.night % 3) * 2, span: between(def.span, rng(seed)), tempo: 1 + (((this.night * 37) % 7) - 3) * 0.011, queue: [], until: Infinity, seed });
  }

  /** Schedule everything that starts before `horizon`. */
  tick(now: number, horizon: number) {
    for (const d of this.decks) {
      const spb = 60 / (d.def.bpm * d.tempo), long = d.def.beats * spb;
      while (d.next < horizon && d.next < d.until) {
        const r = rng(d.seed + d.n * 7919);
        // after a long stall, skip ahead instead of dumping the backlog
        if (d.next + long >= now) for (const e of d.def.phrase(d.n + d.k * 3, r, d.def.scale, { n: d.n, j: d.j, k: d.k, lead: d.def.leads[(d.k + this.night) % d.def.leads.length]! })) {
          const t = d.next + e.b * spb;
          if (t < d.until) d.queue.push({ ...e, t, dur: e.d * spb });
        }
        d.next += long;
        d.n++;
        if (++d.j >= d.span) { d.j = 0; d.k++; d.span = between(d.def.span, r); d.next += d.def.rest[0] + r() * (d.def.rest[1] - d.def.rest[0]); }
      }
      d.queue = d.queue.filter((e) => {
        if (e.t >= horizon) return true;
        if (e.t >= now - 0.1) instruments[e.i](this.kit, d.gain, d.group, Math.max(e.t, now), e.m, e.dur, e.v, e.p);
        return false;
      });
      if (d.until !== Infinity && horizon >= d.until && !d.queue.length) d.group.close();
    }
    this.decks = this.decks.filter((d) => !(d.until !== Infinity && now > d.until + 3.5 && !d.queue.length));
  }

  /** Every string the themes can ask for, one by one. */
  static warm(kit: Kit): (() => void)[] {
    const want = new Map<string, () => void>();
    for (const def of Object.values(DEFS)) for (const lead of def.leads) for (let n = 0; n < 48; n++) for (const e of def.phrase(n, rng(n * 31), def.scale, { n, j: n % 5, k: n >> 2, lead }))
      if (e.i === 'piano') want.set('p' + e.m, () => void pianoBuffer(kit, e.m)); else if (e.i === 'shamisen') want.set('s' + e.m, () => void shamisenBuffer(kit, e.m));
    return [...want.values()];
  }
}
const between = ([a, b]: [number, number], r: Rng) => a + Math.floor(r() * (b - a + 1));
