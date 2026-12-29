// One context's worth of sound; the live game and the offline check both use this.
import { Ambience, type Place, type Weather } from './ambience';
import { buildMix, fade, glide, Kit, rng } from './core';
import { Drums } from './drums';
import { type Ear, hear, surfaceAt, type Surface, toStreet, type V3, zoneOf, zones } from './field';
import { Music, type Mood } from './music';
import { chimeTape, CUTS, playSfx, type Sfx } from './sfx';
import { Voices } from './voices';

/** `at` is a point in the coordinates of `in`, or of the place the ear is in. Without it the sound is in your own hands. */
export type Where = { at?: { x: number; y: number; z: number } | V3; in?: Place };
export type Volumes = { master: number; music: number; sound: number; voice: number };
const STEPS: Record<Surface, Sfx> = { tile: 'stepTile', wood: 'stepWood', stairs: 'stepStairs', planks: 'stepPlanks', wet: 'stepWet', road: 'stepRoad', stone: 'stepStone', grass: 'stepGrass', snow: 'stepSnow', platform: 'stepPlatform' };
/** How far a sound of the hand or a voice carries. */
const NEAR = { ref: 1.8, roll: 0.75, max: 40 };
/** Two o'clock, in seconds: the world holds its breath, the chime comes back, nothing, then the world. */
export const TWO = { still: 0.7, chime: 0.75, world: 4.1, music: 4.9 };

export class Engine {
  readonly kit: Kit; readonly mix; readonly music: Music; readonly ambience: Ambience; readonly voices: Voices; readonly drums: Drums;
  private r = rng(7); private fx: GainNode; private old: { g: GainNode; t: number }[] = []; private foot = 0;
  private sounding = new Map<Sfx, { cut: (t: number) => void; t: number }>();
  private quietUntil = 0; private quietFrom = -1;
  constructor(ctx: BaseAudioContext) {
    this.kit = new Kit(ctx);
    this.mix = buildMix(this.kit);
    this.music = new Music(this.kit, this.mix.score);
    this.ambience = new Ambience(this.kit, this.mix);
    this.voices = new Voices(this.kit, this.mix.voice);
    this.drums = new Drums(this.kit, this.mix.hands);
    this.fx = this.kit.gain(1); this.fx.connect(this.mix.hands);
  }
  get now() { return this.kit.ctx.currentTime; }
  place(p: Place, w: Weather) { const back = p === 'title' && this.ambience.place !== 'title'; this.ambience.set(p, w, this.now); if (back) this.clear(); }
  /** Every frame: where the ear is, in street coordinates. */
  listen(ear: Ear, door = 0, aboard = false) { this.ambience.listen(ear, door, this.now, aboard); }
  still(on: boolean) { this.ambience.still = on; }
  mood(m: Mood) { this.music.set(m, this.now); if (m !== 'silence') { this.ambience.clock(m !== 'two' && m !== 'tender' && m !== 'outside'); this.ambience.dawn(m === 'dawn'); } }

  /** What reaches the ear from a point. A thing in somebody's hands stays clear even when it stands far off. */
  private from(o: Where, least: number) {
    if (!o.at) return { pan: 0, gain: 1, lp: 16000 };
    const p = 'x' in o.at ? o.at : { x: o.at[0], y: o.at[1], z: o.at[2] }, a = this.ambience, at = toStreet(o.in ?? a.place, p.x, p.y, p.z);
    // the shop door belongs to whichever side you hear it from
    const door = Math.abs(at[0] - 0.35) < 1.3 && Math.abs(at[2] - 2.6) < 0.9 && at[1] < 3, h = hear(at, zoneOf(door ? a.heard : zones(...at)), NEAR, a.ear, a.heard, a.door);
    return { pan: h.pan, gain: least + (1 - least) * h.g, lp: Math.max(700, h.lp) };
  }
  play(n: Sfx, o: { pan?: number; gain?: number } & Where = {}, out: AudioNode = this.fx) {
    const t = this.now + 0.01, before = this.sounding.get(n);
    if (before && t - before.t < 0.03) return; // asked for twice in one breath
    for (const c of CUTS[n] ?? []) { this.sounding.get(c)?.cut(t); this.sounding.delete(c); }
    if (n === 'chimeBackward') this.two(t);
    const w = this.from(o, 0.12), cut = playSfx(this.kit, out, n, n === 'chimeBackward' ? t + TWO.chime : t, this.r, { pan: (o.pan ?? 0) + w.pan, gain: (o.gain ?? 1) * w.gain, lp: w.lp });
    this.sounding.set(n, { cut, t });
  }
  /** One footstep on whatever is under the ear, or on what is under somebody else. */
  step(o: { surface?: Surface; gain?: number } & Where = {}) {
    const a = this.ambience; this.foot ^= 1;
    let under = o.surface; if (!under) { if (o.at) { const p = 'x' in o.at ? o.at : { x: o.at[0], y: o.at[1], z: o.at[2] }, [x, y, z] = toStreet(o.in ?? a.place, p.x, p.y, p.z); under = surfaceAt({ x, y: y + 1.55, z, fx: 0, fz: 1 }, a.weather); } else under = surfaceAt(a.ear, a.weather); }
    this.play(STEPS[under], { ...o, pan: this.foot ? 0.09 : -0.09, gain: (o.gain ?? 0.5) * (0.84 + this.r() * 0.32) });
    return under;
  }
  voice(who: string, text: string, o: Where = {}) { const w = this.from(o, 0.45); return this.voices.say(who, text, this.now, { pan: w.pan * 0.6, gain: w.gain, lp: Math.max(1500, w.lp) }); }
  /** The parade's big drum: where it is now, or null. */
  parade(o: Where | null) {
    const was = this.drums.on, a = this.ambience; let at: V3 | null = null;
    if (o?.at) { const p = 'x' in o.at ? o.at : { x: o.at[0], y: o.at[1], z: o.at[2] }; at = toStreet(o.in ?? a.place, p.x, p.y, p.z); }
    if (!at && !was) return;
    this.drums.move(at, a.ear, a.heard, a.door, this.now);
    if (was !== this.drums.on && this.now > this.quietUntil) glide(this.mix.score.gain, this.now, this.drums.on ? 0.5 : 1, 1.2); // the band makes room
  }

  /** The world holds its breath round the turned chime. */
  private two(t: number) {
    const { world, score } = this.mix; this.quietFrom = t; this.quietUntil = t + TWO.music + 1; this.ambience.clock(false);
    fade(world.gain, t, 0.03, TWO.still); world.gain.setValueAtTime(0.03, t + TWO.world); world.gain.linearRampToValueAtTime(1, t + TWO.world + 2.6);
    fade(score.gain, t, 0, TWO.still); score.gain.setValueAtTime(0, t + TWO.music); score.gain.linearRampToValueAtTime(1, t + TWO.music + 0.8);
  }
  /** Nothing of before may still sound: a new title page, another save. */
  clear() {
    const t = this.now; this.voices.stop(t); this.drums.stop(t, 0.3); this.sounding.clear();
    fade(this.fx.gain, t, 0, 0.25); this.old.push({ g: this.fx, t: t + 5 }); this.fx = this.kit.gain(1); this.fx.connect(this.mix.hands);
    if (this.quietFrom >= 0) { this.quietFrom = -1; this.quietUntil = 0; } for (const g of [this.mix.world, this.mix.score]) fade(g.gain, t, 1, 0.4);
  }
  /** Squared, so a slider feels even. Paused, only the menu itself is heard. */
  levels(v: Volumes, paused: boolean, seconds: number) {
    const t = this.now, m = this.mix, on = paused ? 0 : 1;
    fade(m.master.gain, t, v.master ** 2, seconds); fade(m.music.gain, t, v.music ** 2 * on, seconds);
    fade(m.sound.gain, t, v.sound ** 2 * on, seconds); fade(m.voice.gain, t, v.voice ** 2 * on, seconds); fade(m.ui.gain, t, v.sound ** 2, seconds);
  }
  /** Schedule music and ambience events up to `ahead` seconds from now. */
  tick(ahead: number) {
    const t = this.now; this.music.tick(t, t + ahead); this.ambience.tick(t, t + ahead); this.drums.tick(t, t + ahead);
    if (this.old.length) this.old = this.old.filter((o) => { if (o.t > t) return true; o.g.disconnect(); return false; });
    if (this.quietFrom >= 0 && t > this.quietUntil) { this.quietFrom = -1; if (this.drums.on) glide(this.mix.score.gain, t, 0.5, 1.2); }
  }
  /** Everything that takes a moment to work out, one piece at a time, for when nothing is going on. */
  warm(): (() => void)[] { return [...Ambience.warm(this.kit), () => void chimeTape(this.kit, false), () => void chimeTape(this.kit, true), ...Music.warm(this.kit)]; }
}
