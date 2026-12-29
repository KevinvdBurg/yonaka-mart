// Wordless murmurs: a soft pulse through two moving formants, plus breath. Nobody reads the line out: you hear the first breath of it,
// in that person's pitch, pace, melody and mouth, and then the words are yours.
import { fade, Group, hash, type Kit, rng } from './core';

/** How the pitch runs through a phrase, 0..1 along it, in semitones. */
const TUNES = {
  fall: (x: number) => 2 - 5 * x, rise: (x: number) => -2 + 5 * x, arc: (x: number) => 4 * Math.sin(Math.PI * x) - 1, dip: (x: number) => 1.5 - 4 * Math.sin(Math.PI * x),
  flat: () => 0, hop: (_x: number, i: number) => (i % 2 ? 4 : -1), steps: (x: number) => -Math.floor(x * 3) * 2, sway: (x: number) => 2.5 * Math.sin(x * 9),
};
interface Who {
  /** Hz, syllables per second, size of the mouth (small is high), roughness 0..1, breath 0..1 */
  f: number; rate: number; size: number; rough: number; air: number; level?: number;
  tune: keyof typeof TUNES;
  /** Which of a i u e o this mouth likes. */ mouth: string;
  /** 0 is a bright voice, 1 a dull one. */ dark?: number;
  /** Uneven length of syllables, 0..1, and the pause between them as a part of one. */ swing?: number; gap?: number;
  /** Share of syllables hummed with the mouth shut. */ hum?: number;
  /** Pitch glide within a syllable, in cents. */ glide?: number;
  extra?: 'creak' | 'cloth' | 'echo' | 'breath' | 'bubble' | 'flutter' | 'second' | 'ring';
}
const WHO: Record<string, Who> = {
  default: { f: 200, rate: 6, size: 1, rough: 0.1, air: 0.15, level: 1.08, tune: 'fall', mouth: 'auo' },
  clerk: { f: 218, rate: 5.8, size: 1.02, rough: 0.04, air: 0.2, level: 1.15, tune: 'arc', mouth: 'aeo', hum: 0.2 },
  child: { f: 372, rate: 5.2, size: 1.32, rough: 0.03, air: 0.2, level: 0.63, tune: 'flat', mouth: 'ie', glide: 120, gap: 0.35, dark: 0.3 },
  kasa: { f: 292, rate: 5.4, size: 1.12, rough: 0.4, air: 0.12, level: 1.05, tune: 'hop', mouth: 'ao', glide: 220, extra: 'creak', swing: 0.7 },
  tanuki: { f: 124, rate: 6.6, size: 0.84, rough: 0.2, air: 0.08, level: 1.41, tune: 'sway', mouth: 'oau', glide: -60, swing: 0.6, dark: 0.35 },
  kitsune: { f: 296, rate: 6.4, size: 1.14, rough: 0.02, air: 0.32, level: 0.56, tune: 'arc', mouth: 'uei', glide: 190, swing: 0.45, dark: 0.45 },
  futakuchi: { f: 236, rate: 8, size: 0.98, rough: 0.22, air: 0.1, level: 0.93, tune: 'fall', mouth: 'eai', glide: -120, extra: 'second' },
  noppera: { f: 0, rate: 3.6, size: 1, rough: 0, air: 1, level: 2.74, tune: 'flat', mouth: 'u', extra: 'cloth' },
  zashiki: { f: 428, rate: 6.4, size: 1.42, rough: 0, air: 0.35, tune: 'rise', mouth: 'uo', glide: 90, level: 0.61, dark: 0.6 },
  urashima: { f: 146, rate: 3.9, size: 0.92, rough: 0.3, air: 0.35, level: 1.46, tune: 'rise', mouth: 'oa', glide: -90, swing: 0.5, gap: 0.2 },
  yamabiko: { f: 92, rate: 3, size: 0.7, rough: 0.08, air: 0.1, level: 0.9, tune: 'flat', mouth: 'ou', extra: 'echo', dark: 0.5, gap: 0.15 },
  forgotten: { f: 170, rate: 3, size: 0.95, rough: 0, air: 1, level: 3.55, tune: 'fall', mouth: 'uoa', extra: 'breath' },
  crane: { f: 268, rate: 4, size: 1.08, rough: 0, air: 0.5, level: 0.73, tune: 'dip', mouth: 'ue', glide: 60, dark: 0.7, hum: 0.3 },
  office: { f: 164, rate: 7.8, size: 1.0, rough: 0.1, air: 0.2, level: 1.18, tune: 'steps', mouth: 'aei', glide: -40 },
  inspector: { f: 112, rate: 7.6, size: 0.88, rough: 0.28, air: 0.05, level: 1.84, tune: 'flat', mouth: 'eo', gap: 0.12 },
  student: { f: 248, rate: 8.6, size: 1.06, rough: 0.06, air: 0.2, level: 0.82, tune: 'rise', mouth: 'aie', glide: 90, swing: 0.2 },
  granny: { f: 196, rate: 4.2, size: 1.06, rough: 0.55, air: 0.35, level: 1.22, tune: 'sway', mouth: 'aeu', glide: -70, swing: 0.6, hum: 0.25 },
  kappa: { f: 262, rate: 6.6, size: 1.22, rough: 0.25, air: 0.08, level: 1.72, tune: 'steps', mouth: 'eaua', glide: 250, extra: 'bubble', gap: 0.2 },
  lanternghost: { f: 150, rate: 4.2, size: 0.82, rough: 0.12, air: 0.45, level: 0.85, tune: 'arc', mouth: 'uo', glide: 180, extra: 'flutter', dark: 0.3 },
  hitotsume: { f: 334, rate: 5.8, size: 1.2, rough: 0.15, air: 0.12, level: 0.56, tune: 'fall', mouth: 'ai', glide: -200, swing: 0.3 },
  teapot: { f: 470, rate: 7.6, size: 1.3, rough: 0.04, air: 0.25, level: 0.53, tune: 'hop', mouth: 'io', glide: 130, extra: 'ring', dark: 0.5 },
};
export const VOICE_IDS = Object.keys(WHO);
const VOWELS: Record<string, [number, number]> = { a: [730, 1150], i: [300, 2000], u: [350, 900], e: [500, 1700], o: [480, 880] };

export class Voices {
  private current: { gain: GainNode; group: Group; stops: ((t: number) => void)[] } | null = null;
  /** How much has been said lately. The more, the shorter and softer each murmur gets, so a long talk does not wear you out. */
  private talk = 0; private since = 0; private lastWho = '';
  constructor(private kit: Kit, private out: AudioNode) {}

  stop(now: number) {
    const c = this.current;
    if (!c) return;
    this.current = null;
    fade(c.gain.gain, now, 0, 0.06);
    for (const s of c.stops) s(now + 0.07);
  }

  /** Returns the murmur's length in seconds. */
  say(who: string, text: string, now: number, o: { pan: number; gain: number; lp: number } = { pan: 0, gain: 1, lp: 16000 }, out: AudioNode = this.out): number {
    this.stop(now);
    const words = text.trim();
    if (!words) return 0;
    this.talk = this.talk * Math.exp(-(now - this.since) / 45) + 1; this.since = now;
    if (who !== this.lastWho) this.talk *= 0.6; this.lastWho = who; // somebody else speaks up: listen again
    const tired = Math.min(1, Math.max(0, this.talk - 2) / 9);
    const { kit } = this, v = WHO[who] ?? WHO.default!, r = rng(hash(who + words) + Math.round(this.talk * 100));
    const gain = kit.gain(0.62 * (v.level ?? 1) * o.gain * (1 - 0.3 * tired)), soft = kit.filter('lowpass', Math.min(o.lp, 3600 - 1500 * (v.dark ?? 0)), 0.4), pan = kit.pan(o.pan), nodes: AudioNode[] = [gain, soft, pan];
    gain.connect(soft).connect(pan).connect(out);
    if (v.extra === 'echo') {
      // finite echoes, so there is no feedback loop to leak
      for (const [d, a] of [[0.42, 0.42], [0.84, 0.2]] as const) {
        const dl = kit.ctx.createDelay(1), lp = kit.filter('lowpass', 900), g = kit.gain(a);
        dl.delayTime.value = d; gain.connect(dl).connect(lp).connect(g).connect(pan); nodes.push(dl, lp, g);
      }
    }
    const group = new Group(kit, nodes), stops: ((t: number) => void)[] = [];
    this.current = { gain, group, stops };
    const run = (src: AudioScheduledSourceNode, chain: AudioNode[] | null, t: number, end: number, offset?: number, extra?: AudioNode[]) => {
      kit.run(src, chain ?? [], chain && gain, t, end, group, offset, extra);
      stops.push((s) => src.stop(s));
    };
    const hiss = (t: number, dur: number, f: number, q: number, a: number) =>
      run(kit.source(kit.noise('pink'), 1, true), [kit.filter('bandpass', f, q), kit.swell(t, a, dur * 0.3, dur * 0.6, dur * 0.5)], t, t + dur * 1.2, r() * 6);
    const dull = 1.05 + (v.dark ?? 0) * 0.9, wave = kit.wave('voice' + dull.toFixed(2), Array.from({ length: 12 }, (_, i) => (i + 1) ** -dull));

    // syllables follow the line, about one per three letters, and stop after a breath or two; the end always comes to rest
    const parts = words.split(/(?<=[.,!?;:…—])\s*/).filter(Boolean), most = Math.max(5, Math.round(v.rate * (1.9 - 0.8 * tired)));
    let t = now + 0.02, said = 0;
    for (const part of parts) {
      const n = Math.min(most - said, Math.max(1, Math.round(part.replace(/[^\p{L}\p{N}]/gu, '').length / 3.4)));
      if (n <= 0) break;
      const ask = part.endsWith('?'), base = v.f * 2 ** ((r() - 0.5) / 12);
      for (let i = 0; i < n; i++, said++) {
        const last = i === n - 1, x = n > 1 ? i / (n - 1) : 0.5, close = 1 - 0.35 * (said / most); // trails off
        const dur = (1 / v.rate) * (1 + (r() - 0.5) * (0.3 + (v.swing ?? 0.2))) * (last ? 1.4 : 1);
        const vow = VOWELS[v.mouth[(part.charCodeAt(Math.floor((i * part.length) / n)) + i) % v.mouth.length]!]!;
        if (v.extra === 'cloth') {
          hiss(t, dur, 700 + r() * 900, 0.8, 0.22 + r() * 0.1);
          if (r() < 0.3) hiss(t + dur * 0.5, dur * 0.4, 2000, 1.5, 0.08);
        } else if (v.extra === 'breath') {
          hiss(t, dur, vow[0] * v.size, 5, 0.7 * close);
          hiss(t, dur, vow[1] * v.size, 6, 0.3 * close);
        } else {
          const shut = r() < (v.hum ?? 0.08), semis = TUNES[v.tune](x, i) + (ask && i >= n - 2 ? 3 : 0) + (r() - 0.5) * 1.2, f = base * 2 ** (semis / 12);
          this.syllable({ v, f, vow: shut ? [260, 700] : vow, t, dur, wave, level: 0.34 * (1 - v.air * 0.5) * close * (shut ? 0.75 : 1), out: gain, run, r });
          if (v.extra === 'second' && last) this.syllable({ v: { ...v, size: 0.8, rough: 0.4 }, f: base * 0.5, vow: VOWELS.o!, t: t + dur * 0.8, dur: dur * 1.3, wave, level: 0.2 * close, out: gain, run, r }); // the other mouth has the last word
          if (v.air > 0.08) hiss(t, dur * 0.7, vow[1] * v.size, 2, v.air * 0.13 * close);
          if (v.extra === 'ring' && r() < 0.4) run(kit.osc('sine', f * 4.02), [kit.env(t, 0.035, 0.004, 0.3)], t, t + 0.32); // tin
          if (v.extra === 'bubble' && r() < 0.4) {
            const b = kit.osc('sine', 500); b.frequency.setValueAtTime(400 + r() * 300, t); b.frequency.exponentialRampToValueAtTime(1100, t + 0.06);
            run(b, [kit.env(t, 0.08, 0.008, 0.07)], t, t + 0.09);
          }
        }
        if (v.extra === 'creak' && r() < 0.28) {
          // a little wooden creak, then the hop's tap
          for (let k = 0; k < 5; k++) hiss(t + dur * 0.5 + k * 0.014, 0.012, 650 + k * 90, 12, 0.5);
          run(kit.osc('sine', 150), [kit.env(t + dur, 0.16, 0.004, 0.08)], t + dur, t + dur + 0.1);
        }
        t += dur * (1 + (v.gap ?? 0.06) + (r() < 0.12 ? 0.4 : 0));
      }
      t += 0.17;
    }
    group.close();
    return t - now;
  }

  private syllable({ v, f, vow, t, dur, wave, level, out, run, r }: { v: Who; f: number; vow: [number, number]; t: number; dur: number; wave: PeriodicWave; level: number; out: AudioNode; run: (src: AudioScheduledSourceNode, chain: AudioNode[] | null, t: number, end: number, offset?: number, extra?: AudioNode[]) => void; r: () => number }) {
    const { kit } = this, o = kit.osc(wave, f);
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 2 ** ((v.glide ?? 40) * (r() - 0.25) / 1200), t + dur);
    if (v.rough) for (let k = 0; k <= 4; k++) o.detune.setValueAtTime((r() - 0.5) * v.rough * 220, t + (dur * k) / 5);
    const end = t + dur + 0.06, e = kit.swell(t, level, Math.min(0.04, dur * 0.35), dur * 0.55, dur * 0.4), mix = kit.gain(1), extra: AudioNode[] = [];
    for (const [fi, amp, q] of [[0, 1, 4], [1, 0.45, 6]] as const) {
      const bp = kit.filter('bandpass', vow[fi] * v.size * 0.85, q), g = kit.gain(amp * 2);
      bp.frequency.setValueAtTime(vow[fi] * v.size * 0.8, t);
      bp.frequency.linearRampToValueAtTime(vow[fi] * v.size, t + dur * 0.6);
      o.connect(bp).connect(g).connect(mix);
      extra.push(bp, g);
    }
    const body = kit.filter('lowpass', Math.max(380, f * 1.3), 0.5), bg = kit.gain(0.45);
    o.connect(body).connect(bg).connect(mix);
    extra.push(body, bg);
    // the oscillator is wired through the formants above, so the chain starts at `mix`
    mix.connect(e).connect(out);
    run(o, null, t, end, undefined, [...extra, mix, e]);
    if (v.extra === 'flutter') { const l = kit.osc('sine', 11), d = kit.gain(60); l.connect(d).connect(o.detune); run(l, null, t, end, undefined, [d]); }
  }
}
