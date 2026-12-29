// Shared plumbing. Everything here takes any BaseAudioContext so it can render offline.
export type Rng = () => number;
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
export const mtof = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Owns nodes shared by several sounds; disconnects them when closed and nothing is playing into them. */
export class Group {
  private n = 0;
  private closed = false;
  private done = false;
  constructor(private kit: Kit, private nodes: AudioNode[]) { kit.live += nodes.length; }
  hold() { this.n++; }
  drop() { this.n--; this.check(); }
  close() { this.closed = true; this.check(); }
  private check() {
    if (this.done || !this.closed || this.n > 0) return;
    this.done = true;
    for (const x of this.nodes) x.disconnect();
    this.kit.live -= this.nodes.length;
  }
}

export class Kit {
  /** Nodes created and not yet disconnected (for the leak check). */
  live = 0;
  /** Bytes of sound worked out in advance. Every buffer has a fixed name, so this stops growing. */
  bytes = 0;
  private cache = new Map<string, AudioBuffer>();
  constructor(readonly ctx: BaseAudioContext) {}

  buffer(key: string, seconds: number, channels: number, fill: (d: Float32Array, sr: number, ch: number) => void) {
    let b = this.cache.get(key);
    if (!b) {
      const sr = this.ctx.sampleRate;
      b = this.ctx.createBuffer(channels, Math.ceil(seconds * sr), sr);
      for (let c = 0; c < channels; c++) fill(b.getChannelData(c), sr, c);
      this.cache.set(key, b);
      this.bytes += b.length * channels * 4;
    }
    return b;
  }

  /** Pink or brown noise, peak about 0.5, seamless enough to loop. */
  noise(kind: 'white' | 'pink' | 'brown', seconds = 7.3) {
    return this.buffer(`noise:${kind}:${seconds}`, seconds, 2, (d, _sr, ch) => {
      const r = rng(hash(kind) + ch * 977 + Math.round(seconds * 10));
      let b0 = 0, b1 = 0, b2 = 0, br = 0;
      for (let i = 0; i < d.length; i++) {
        const w = r() * 2 - 1;
        if (kind === 'white') d[i] = w * 0.4;
        else if (kind === 'pink') {
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11;
        } else {
          br = (br + 0.02 * w) / 1.02;
          d[i] = br * 3;
        }
      }
      // crossfade the tail into the head
      const n = Math.min(2000, d.length >> 2);
      for (let i = 0; i < n; i++) {
        const k = i / n;
        d[i] = d[i] * Math.sqrt(k) + d[d.length - n + i] * Math.sqrt(1 - k);
      }
    });
  }

  gain(v: number) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  filter(type: BiquadFilterType, f: number, q = 0.7, gainDb = 0) {
    const n = this.ctx.createBiquadFilter();
    n.type = type; n.frequency.value = Math.min(f, this.ctx.sampleRate * 0.45); n.Q.value = q; n.gain.value = gainDb;
    return n;
  }
  pan(p: number) { const n = this.ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); return n; }

  /** source -> chain... -> out; started, stopped and fully disconnected when it ends. */
  run(src: AudioScheduledSourceNode, chain: AudioNode[], out: AudioNode | null, t: number, stop: number, group?: Group, offset?: number, extra: AudioNode[] = []) {
    let prev: AudioNode = src;
    for (const n of chain) { prev.connect(n); prev = n; }
    if (out) prev.connect(out); // null: the caller has wired the source itself
    const all = [src, ...chain, ...extra];
    this.live += all.length;
    group?.hold();
    src.onended = () => {
      for (const n of all) n.disconnect();
      this.live -= all.length;
      src.onended = null;
      group?.drop();
    };
    if (offset !== undefined) (src as AudioBufferSourceNode).start(t, offset);
    else src.start(t);
    src.stop(stop);
  }

  source(buf: AudioBuffer, rate = 1, loop = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate; s.loop = loop;
    return s;
  }
  osc(type: OscillatorType | PeriodicWave, f: number) {
    const o = this.ctx.createOscillator();
    if (type instanceof PeriodicWave) o.setPeriodicWave(type); else o.type = type;
    o.frequency.value = f;
    return o;
  }
  private waves = new Map<string, PeriodicWave>();
  /** Soft harmonic spectrum; no raw saw or square anywhere. */
  wave(name: string, amps: number[]) {
    let w = this.waves.get(name);
    if (!w) {
      const im = new Float32Array([0, ...amps]);
      w = this.ctx.createPeriodicWave(new Float32Array(im.length), im);
      this.waves.set(name, w);
    }
    return w;
  }

  /** Attack / exponential decay envelope gain. */
  env(t: number, peak: number, attack: number, dur: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setTargetAtTime(0, t + attack, Math.max(0.004, (dur - attack) / 4.5));
    return g;
  }
  /** Attack, hold, release envelope. */
  swell(t: number, peak: number, attack: number, dur: number, release: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, Math.max(t + attack, t + dur));
    g.gain.linearRampToValueAtTime(0, Math.max(t + attack, t + dur) + release);
    return g;
  }
}

export function fade(p: AudioParam, t: number, to: number, seconds: number) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else { const v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); }
  p.linearRampToValueAtTime(to, t + seconds);
}

/** Let a value glide to a new one. Safe to call many times a second: nothing piles up and nothing clicks. */
export function glide(p: AudioParam, t: number, to: number, tau: number) { p.cancelScheduledValues(t); p.setTargetAtTime(to, t, tau); }

export interface Mix {
  master: GainNode; music: GainNode; sound: GainNode; voice: GainNode;
  /** Inside `music` and `sound`: these can hold their breath without touching the player's own levels. */ score: GainNode; world: GainNode; hands: GainNode;
  /** Clicks of the menu. They sound while everything else is paused. */ ui: GainNode;
  /** How much of a small wooden room is heard round things, and how much open air. */ room: GainNode; air: GainNode;
}

function impulse(kit: Kit, key: string, seconds: number, late: number, start: number, dark: number, seed: number) {
  return kit.buffer(key, seconds, 2, (d, sr, ch) => {
    const r = rng(seed + ch);
    let lp = 0, e = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr, k = 0.55 * Math.exp(-t * dark) + 0.06; // gets darker as it decays
      lp += k * (r() * 2 - 1 - lp);
      d[i] = t < start ? 0 : lp * Math.exp(-t * late) * Math.min(1, (t - start) / (start + 0.002)) * Math.min(1, (seconds - t) / (seconds * 0.2));
      e += d[i] * d[i];
    }
    for (let i = 0; i < d.length; i++) d[i] *= 0.9 / Math.sqrt(e);
  });
}

/** buses -> two reverbs -> master -> gentle compressor -> soft ceiling at -3.1 dBFS. */
export function buildMix(kit: Kit): Mix {
  const ctx = kit.ctx, g = (v = 1) => kit.gain(v);
  const master = g(), music = g(), sound = g(), voice = g(), ui = g(), score = g(), world = g(), hands = g(), room = g(0.16), air = g(0.025);
  score.connect(music); world.connect(sound); hands.connect(sound);
  const reverb = (b: AudioBuffer) => { const c = ctx.createConvolver(); c.normalize = false; c.buffer = b; c.connect(master); return c; };
  const hall = reverb(impulse(kit, 'ir', 2.6, 2.7, 0.018, 2.2, 41)), box = reverb(impulse(kit, 'ir:room', 0.55, 11, 0.004, 9, 97));
  for (const bus of [music, sound, voice, ui]) bus.connect(master);
  music.connect(g(0.45)).connect(hall);
  // tapped after the player's own levels, so an echo never outlives its volume slider
  sound.connect(room); voice.connect(room); room.connect(box);
  sound.connect(air); voice.connect(air); air.connect(hall);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 3;
  comp.attack.value = 0.006; comp.release.value = 0.25;
  const trim = kit.gain(0.72); // undoes the compressor's built-in makeup gain
  const ceil = ctx.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1, a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.45 ? a : 0.45 + 0.24 * Math.tanh((a - 0.45) / 0.24));
  }
  ceil.curve = curve;
  master.connect(comp).connect(trim).connect(ceil).connect(ctx.destination);
  return { master, music, sound, voice, ui, score, world, hands, room, air };
}
