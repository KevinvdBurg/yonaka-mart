// The game's sound. All synthesised; no files. See engine.ts for the parts and field.ts for where they stand.
import type { Place, Weather } from './ambience';
import { Engine, type Volumes, type Where } from './engine';
import { type Surface, toStreet } from './field';
import type { Mood } from './music';
import { playSfx, type Sfx } from './sfx';
import { type Song, startSong } from '../scenes/song';

export type { Mood, Place, Sfx, Surface, Weather };

let engine: Engine | null = null, made: Engine | null = null;
let starting: Promise<void> | null = null;
let paused = false, away = false, tried = 0;
const vol: Volumes = { master: 1, music: 1, sound: 1, voice: 1 };
let place: Place = 'none', weather: Weather = 'clear', mood: Mood = 'silence', night = 1, still = false;
const AHEAD = 1.5; // long lookahead: a busy page still gets a timer once a second

const live = () => (engine && engine.kit.ctx.state === 'running' ? engine : null);
const levels = (seconds: number) => engine?.levels(vol, paused, seconds);
/** Behind the title it always rains. */
const outside = () => (place === 'title' ? 'rain' : weather);

/** Work the long sounds out while nothing happens, so no step waits for one. */
function warm(e: Engine) {
  const jobs = e.warm(), idle = (f: () => void) => ('requestIdleCallback' in globalThis ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60));
  const next = () => { const j = jobs.shift(); if (!j) return; j(); idle(next); };
  idle(next);
}
/** Nothing sounds in a tab that nobody looks at, or on a page that is being left. */
function attend(gone: boolean) {
  away = gone; const ctx = engine?.kit.ctx as AudioContext | undefined; if (!ctx) return;
  if (gone) void ctx.suspend(); else void ctx.resume();
}

export const audio = {
  /** Opens the way to the speakers before anybody may hear something: the browser stands still for it, 0.1 s and more. It stays silent until `start`. */
  ahead(): void { try { if (!made) warm((made = new Engine(new AudioContext({ latencyHint: 'interactive' })))); } catch (e) { console.warn('no sound yet:', e); } },
  start(): Promise<void> {
    if (starting) return engine!.kit.ctx.state === 'suspended' && !away ? (engine!.kit.ctx as AudioContext).resume() : starting;
    this.ahead(); const e = (engine = made ?? new Engine(new AudioContext({ latencyHint: 'interactive' }))), ctx = e.kit.ctx as AudioContext;
    levels(0.02);
    e.music.night = night;
    e.still(still);
    e.place(place, outside());
    e.mood(mood);
    e.tick(AHEAD);
    const timer = setInterval(() => { if (ctx.state === 'running') e.tick(AHEAD); }, 200);
    document.addEventListener('visibilitychange', () => attend(document.hidden));
    addEventListener('pagehide', () => attend(true)); addEventListener('pageshow', (ev) => { if (ev.persisted) attend(false); });
    import.meta.hot?.dispose(() => { clearInterval(timer); void ctx.close(); });
    return (starting = ctx.resume());
  },
  volumes(v: Partial<Volumes>): void {
    let moved: keyof Volumes | null = null;
    for (const k of ['master', 'music', 'sound', 'voice'] as const) {
      const x = v[k];
      if (x !== undefined && Number.isFinite(x)) { const n = Math.max(0, Math.min(1, x)); if (n !== vol[k]) moved = k; vol[k] = n; }
    }
    levels(0.08);
    // the game is silent behind the menu, so a slider lets you hear what it does
    const e = live(); if (e && paused && moved && e.now - tried > 0.3) { tried = e.now; const g = e.kit.gain(vol[moved] ** 2); g.connect(e.mix.master); if (moved === 'voice') e.voices.say('clerk', 'Hm, yes.', e.now, { pan: 0, gain: 1, lp: 16000 }, g); else playSfx(e.kit, g, moved === 'music' ? 'success' : 'put', e.now + 0.01, Math.random); }
  },
  /** Every frame: the camera, and the place it is in (whose coordinates it is told in). `door` is how far the shop door stands open, 0..1; `aboard` is in the night train. */
  listen(camera: { matrixWorld: { elements: ArrayLike<number> } }, p: Place, o: { door?: number; aboard?: boolean } = {}): void {
    const e = live(); if (!e) return;
    const m = camera.matrixWorld.elements, [x, y, z] = toStreet(p, m[12]!, m[13]!, m[14]!), [fx, , fz] = toStreet(p, -m[8]!, 0, -m[10]!, true), n = Math.hypot(fx, fz) || 1;
    if (Number.isFinite(x + y + z + fx + fz)) e.listen({ x, y, z, fx: fx / n, fz: fz / n }, o.door ?? 0, o.aboard);
  },
  place(p: Place): void { place = p; engine?.place(place, outside()); engine?.tick(AHEAD); },
  weather(w: Weather): void { weather = w; engine?.place(place, outside()); engine?.tick(AHEAD); },
  /** Night 9: not a tick, and no small animal outside. */
  still(on: boolean): void { still = on; engine?.still(on); },
  mood(m: Mood): void { mood = m; engine?.mood(m); engine?.tick(AHEAD); },
  /** Which of the fourteen nights it is: the same themes, told a little differently. */
  night(n: number): void { night = n; if (engine) engine.music.night = n; },
  play(name: Sfx, o: { pan?: number; gain?: number } & Where = {}): void {
    const e = live(); if (e) e.play(name, o, paused || name === 'ui' || name === 'back' ? e.mix.ui : undefined);
  },
  /** One footstep. It finds out itself what it lands on. */
  step(o: { surface?: Surface; gain?: number } & Where = {}): void { if (!paused) live()?.step(o); },
  voice(who: string, text: string, o: Where = {}): void { if (!paused) live()?.voice(who, text, o); },
  /** Every frame while the parade passes: where its drum is. null when it is over. */
  parade(o: Where | null): void { live()?.parade(o); },
  /** The jukebox's song (scenes/song.ts), while the score makes room. null: no sound yet. */
  song(): Song | null { const e = live(); return e && startSong(e); },
  /** Pause menu: the line being spoken stops and the world goes quiet. Only the menu's own clicks sound. */
  pause(on: boolean): void {
    paused = on;
    if (on && engine) engine.voices.stop(engine.now);
    levels(on ? 0.35 : 0.8);
  },
  /** For checks: what is running and what is heard. */
  stats() { return engine && { state: engine.kit.ctx.state, time: engine.now, live: engine.kit.live, mb: +(engine.kit.bytes / 1e6).toFixed(1), place, weather, mood, paused, ear: engine.ambience.ear, zones: engine.ambience.heard, drums: engine.drums.on ? engine.drums.last : null, sources: engine.ambience.list(), sound: engine.mix.sound.gain.value, music: engine.mix.music.gain.value }; },
};
