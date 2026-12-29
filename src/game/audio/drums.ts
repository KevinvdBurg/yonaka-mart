// The parade, heard: one big drum on a cart, a small bell and now and then a flute, all coming from one spot that walks.
import { fade, glide, Group, type Kit, rng } from './core';
import { type Ear, hear, type V3, type Zones } from './field';
import { instruments } from './instruments';
import { note } from './music';

/** Beats of a slow festival walk: when, how hard, 1 is the rim. */
const BARS: [number, number, 0 | 1][][] = [
  [[0, 1, 0], [1.5, 0.5, 0], [2, 0.8, 0], [3, 0.35, 1], [3.5, 0.35, 1]],
  [[0, 1, 0], [1, 0.35, 1], [2, 0.8, 0], [2.5, 0.5, 0], [3, 0.7, 0]],
  [[0, 0.95, 0], [2, 0.75, 0], [3, 0.5, 0], [3.5, 0.6, 0]],
  [[0, 1, 0], [0.5, 0.35, 1], [1, 0.35, 1], [2, 0.8, 0], [3, 0.35, 1]],
];
const BEAT = 60 / 84, REACH = { ref: 4.5, roll: 0.8, max: 60, wide: 0.6 };

export class Drums {
  private live: { gain: GainNode; top: BiquadFilterNode; pan: StereoPannerNode; group: Group; next: number; bar: number } | null = null;
  private at: V3 = [0, 0, 0]; private dip = 0; private r = rng(311);
  /** For measuring. */ last = { g: 0, pan: 0, lp: 0 };
  constructor(private kit: Kit, private out: AudioNode) {}
  get on() { return !!this.live; }

  /** Where the drum is now, or null when there is no parade. */
  move(at: V3 | null, ear: Ear, here: Zones, door: number, now: number) {
    if (!at) { this.stop(now, 2.5); return; }
    const { kit } = this, fresh = !this.live;
    if (!this.live) {
      const gain = kit.gain(0), top = kit.filter('lowpass', 1200, 0.4), pan = kit.pan(0); gain.connect(top).connect(pan).connect(this.out);
      this.live = { gain, top, pan, group: new Group(kit, [gain, top, pan]), next: now + 0.15, bar: 0 };
    }
    // the drum came round again from the other side: it fades there and comes up here
    if (!fresh && Math.hypot(at[0] - this.at[0], at[2] - this.at[2]) > 3) this.dip = now + 0.5;
    this.at = at;
    const h = hear([at[0], at[1] + 1, at[2]], 'out', REACH, ear, here, door), l = this.live, out = now < this.dip;
    // wood and glass let a drum through better than rain, and the low skin carries what the window keeps back
    const g = out ? 0 : 1.6 * h.g ** 0.8; glide(l.gain.gain, now, g, fresh ? 0.9 : out ? 0.12 : 0.16);
    if (!out) { glide(l.top.frequency, now, h.lp, 0.12); glide(l.pan.pan, now, h.pan, 0.1); this.last = { g, pan: h.pan, lp: h.lp }; }
  }
  stop(now: number, seconds: number) {
    const l = this.live; if (!l) return; this.live = null;
    fade(l.gain.gain, now, 0, seconds); l.group.close();
  }
  tick(now: number, horizon: number) {
    const l = this.live; if (!l) return; const { kit, r } = this; if (l.next < now) l.next = now + 0.05;
    while (l.next < horizon) {
      const bar = l.bar % 8 === 7 ? BARS[3]! : BARS[Math.floor(r() * 3)]!, skin = 38 + (l.bar % 4 === 3 ? 2 : 0); // D and E, so it stands under the band's own bass
      for (const [b, v, rim] of bar) {
        const t = l.next + b * BEAT + r() * 0.012;
        if (rim) kit.run(kit.osc('sine', 610 + r() * 30), [kit.env(t, 0.1 * v, 0.002, 0.07)], l.gain, t, t + 0.1, l.group);
        else instruments.taiko(kit, l.gain, l.group, t, skin, 1, 0.62 * v * (0.9 + r() * 0.2), 0);
      }
      for (const b of [0, 1, 2, 3]) { const t = l.next + (b + 0.5) * BEAT, v = 0.022 * (b % 2 ? 1 : 0.6); for (const [k, a] of [[1, 1], [2.76, 0.35]]) kit.run(kit.osc('sine', 1318 * k), [kit.env(t, v * a, 0.002, 0.22)], l.gain, t, t + 0.24, l.group); }
      if (l.bar % 4 === 1) [[3, 1.4], [4, 0.6], [5, 1.8]].reduce((b, [d, len]) => { instruments.shaku(kit, l.gain, l.group, l.next + b * BEAT, note('yo', d, 0), len * BEAT * 0.9, 0.3, 0); return b + len; }, 0);
      l.next += 4 * BEAT; l.bar++;
    }
  }
}
