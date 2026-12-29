// The band. Each call schedules one note into `out`.
import { type Group, type Kit, mtof, rng } from './core';

export type Inst = 'piano' | 'strings' | 'shamisen' | 'shaku' | 'taiko' | 'brush' | 'mallet';
type Play = (k: Kit, out: AudioNode, g: Group | undefined, t: number, midi: number, dur: number, vel: number, pan: number) => void;

/** Felt piano: a few slightly stretched partials, each with its own decay, plus a muted hammer. */
export function pianoBuffer(k: Kit, midi: number) {
  const f = mtof(midi), len = midi < 55 ? 5 : 4;
  return k.buffer(`piano:${midi}`, len, 1, (d, sr) => {
    const r = rng(midi);
    for (let n = 1; n <= 7; n++) {
      const fn = f * n * Math.sqrt(1 + 0.0004 * n * n);
      if (fn > 5000) break;
      const amp = [1, 0.42, 0.2, 0.11, 0.06, 0.035, 0.02][n - 1];
      const decay = (1.1 + (midi - 60) * 0.02) * (1 + (n - 1) * 0.6);
      for (const det of [-0.6, 0.7]) { // two strings, gently beating
        const w = (2 * Math.PI * (fn + det * 0.45)) / sr, ph = r() * 0.6;
        const c = 2 * Math.cos(w);
        let s1 = Math.sin(ph - w), s2 = Math.sin(ph - 2 * w);
        const step = Math.exp(-decay / sr);
        let e = amp * 0.5;
        for (let i = 0; i < d.length; i++) {
          const s = c * s1 - s2; s2 = s1; s1 = s;
          d[i] += s * e; e *= step;
        }
      }
    }
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      lp += 0.09 * (r() * 2 - 1 - lp);
      d[i] = d[i] * Math.min(1, t / 0.012) * Math.min(1, (len - t) / 0.4) + lp * 0.5 * Math.exp(-t * 90) * Math.min(1, t / 0.003);
      d[i] *= 0.6;
    }
  });
}

/** Karplus-Strong string with a soft plectrum, computed once per note. */
export function shamisenBuffer(k: Kit, midi: number) {
  return k.buffer(`sham:${midi}`, 1.8, 1, (d, sr) => {
    const r = rng(midi * 7), f = mtof(midi);
    const period = sr / f - 0.38, n = Math.floor(period), frac = period - n; // the averaging below is worth 0.38 of a sample
    const line = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < line.length; i++) { lp += 0.45 * (r() * 2 - 1 - lp); line[i] = lp; }
    // pluck position comb, and no DC
    const copy = line.slice(), off = Math.floor(line.length * 0.18);
    let mean = 0;
    for (let i = 0; i < line.length; i++) { line[i] = copy[i] - copy[(i + off) % line.length]; mean += line[i] / line.length; }
    for (let i = 0; i < line.length; i++) line[i] -= mean;
    let p = 0, prev = 0, ap = 0, apx = 0;
    const c = (1 - frac) / (1 + frac), loss = Math.pow(0.001, 1 / (f * 1.5));
    for (let i = 0; i < d.length; i++) {
      const x = line[p];
      const avg = (x * 0.62 + prev * 0.38) * loss; prev = x;
      ap = c * (avg - ap) + apx; apx = avg;
      line[p] = ap; p = (p + 1) % line.length;
      const t = i / sr;
      d[i] = x * Math.min(1, t / 0.002) * Math.min(1, (1.8 - t) / 0.2) + (r() - 0.5) * 0.25 * Math.exp(-t * 160); // skin snap
    }
    let peak = 0;
    for (const v of d) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i < d.length; i++) d[i] *= 0.6 / (peak || 1);
  });
}

const piano: Play = (k, out, g, t, midi, dur, vel, pan) => {
  const rel = k.swell(t, vel * 0.55, 0.004, Math.min(dur + 1.2, 3.6), 0.35);
  k.run(k.source(pianoBuffer(k, midi)), [k.filter('lowpass', 900 + vel * 2200, 0.5), rel, k.pan(pan)], out, t, t + Math.min(dur + 1.2, 3.6) + 0.4, g);
};

const shamisen: Play = (k, out, g, t, midi, dur, vel, pan) => {
  const end = Math.min(dur + 0.5, 1.6);
  k.run(k.source(shamisenBuffer(k, midi)), [k.filter('peaking', 1100, 1.2, 4), k.filter('lowpass', 3200, 0.5), k.swell(t, vel * 0.5, 0.002, end, 0.15), k.pan(pan)], out, t, t + end + 0.2, g);
};

const strings: Play = (k, out, g, t, midi, dur, vel, pan) => {
  const f = mtof(midi), w = k.wave('string', [1, 0.5, 0.3, 0.18, 0.1, 0.06, 0.04, 0.025]);
  const a = Math.min(1.6, dur * 0.4), rel = 2;
  for (const [det, p] of [[-7, -0.45], [1, 0.05], [8, 0.5]]) {
    const o = k.osc(w, f);
    o.detune.value = det;
    k.run(o, [k.filter('lowpass', 650 + vel * 900 + f * 0.6, 0.4), k.swell(t, vel * 0.055, a, dur, rel), k.pan(pan + p)], out, t, t + dur + rel + 0.05, g);
  }
};

/** Breathy end-blown flute: scoop into the note, late vibrato, noise around the pitch. A short note only leans in, and has no time to shake. */
const shaku: Play = (k, out, g, t, midi, dur, vel, pan) => {
  const f = mtof(midi), end = t + dur + 0.35;
  const o = k.osc(k.wave('shaku', [1, 0.14, 0.11, 0.03, 0.02]), f), short = dur < 0.9;
  o.detune.setValueAtTime(short ? -20 : -90, t);
  o.detune.setTargetAtTime(0, t, short ? 0.035 : 0.07);
  o.detune.setTargetAtTime(-45, t + dur, 0.15);
  const lfo = k.osc('sine', 4.6 + (midi % 3) * 0.25), depth = k.ctx.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.setValueAtTime(0, t + dur * 0.35);
  depth.gain.linearRampToValueAtTime(dur < 0.5 ? 0 : 22, t + dur);
  lfo.connect(depth).connect(o.detune);
  k.run(lfo, [], null, t, end, g, undefined, [depth]);
  k.run(o, [k.swell(t, vel * 0.2, Math.min(0.22, dur * 0.3), dur, 0.3), k.pan(pan)], out, t, end, g);
  for (const [mult, q, lv, a] of [[1, 9, 0.5, 0.09], [2, 6, 0.22, 0.04], [3.1, 1.2, 0.05, 0.02]]) {
    const n = k.source(k.noise('white'), 1, true);
    const e = k.swell(t, vel * lv, a, dur * 0.9, 0.3);
    e.gain.setTargetAtTime(vel * lv * 0.55, t + a, 0.2);
    k.run(n, [k.filter('bandpass', f * mult, q), e, k.pan(pan)], out, t, end, g, (midi * 0.37) % 6);
  }
};

const taiko: Play = (k, out, g, t, midi, _dur, vel, pan) => {
  const f = mtof(midi);
  const o = k.osc('sine', f * 1.9);
  o.frequency.setValueAtTime(f * 1.9, t);
  o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
  k.run(o, [k.env(t, vel * 0.6, 0.004, 1.1), k.pan(pan)], out, t, t + 1.3, g);
  const o2 = k.osc('sine', f * 1.59);
  k.run(o2, [k.env(t, vel * 0.18, 0.003, 0.4), k.pan(pan)], out, t, t + 0.5, g);
  k.run(k.source(k.noise('pink')), [k.filter('lowpass', 500, 0.7), k.env(t, vel * 0.9, 0.002, 0.14), k.pan(pan)], out, t, t + 0.2, g, 1.3);
};

/** A brush drawn over a drum skin, barely there. */
const brush: Play = (k, out, g, t, midi, dur, vel, pan) => {
  k.run(k.source(k.noise('pink')), [k.filter('bandpass', mtof(midi), 0.8), k.swell(t, vel, dur * 0.45, dur * 0.5, dur * 0.5), k.pan(pan)], out, t, t + dur * 1.1, g, (t * 1.7) % 6);
};

/** Wooden-bar chime with a small glassy halo: the shop door's voice. */
const mallet: Play = (k, out, g, t, midi, dur, vel, pan) => {
  const f = mtof(midi);
  for (const [r, a, d] of [[1, 0.5, 1.8], [2.001, 0.1, 0.9], [3.93, 0.07, 0.25], [1.004, 0.14, 2]]) {
    k.run(k.osc('sine', f * r), [k.env(t, vel * a, 0.006, d * Math.max(0.6, dur)), k.pan(pan)], out, t, t + d * Math.max(0.6, dur) + 0.1, g);
  }
  k.run(k.source(k.noise('pink')), [k.filter('bandpass', f * 2.2, 2), k.env(t, vel * 0.25, 0.002, 0.05), k.pan(pan)], out, t, t + 0.08, g, 2);
};

export const instruments: Record<Inst, Play> = { piano, strings, shamisen, shaku, taiko, brush, mallet };
