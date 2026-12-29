// Renders every sound offline in headless Chromium and measures it. Nothing is ever played.
// usage: node tools/game/audio-check.mjs [--png out.png] [--no-leak]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { build } from 'vite';

const root = fileURLToPath(new URL('../..', import.meta.url));
const png = process.argv.includes('--png') ? process.argv[process.argv.indexOf('--png') + 1] : null;
const out = await build({ root, configFile: false, logLevel: 'silent', publicDir: false,
  build: { write: false, minify: false, lib: { entry: `${root}src/game/audio/offline.ts`, formats: ['iife'], name: 'A' } } });
const code = [out].flat()[0].output[0].code;
const browser = await chromium.launch({ headless: true, args: ['--mute-audio', '--disable-crashpad-for-testing', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.setContent('<body style="margin:0;background:#111">');
await page.addScriptTag({ content: code });

await page.evaluate(() => {
  const SR = 44100;
  // ITU-R BS.1770 K-weighting at 44.1 kHz
  const biquad = (x, [b0, b1, b2, a1, a2]) => {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  };
  const shelf = [1.5308412, -2.6509799, 1.1690791, -1.6636551, 0.7125954];
  const hp = [1, -2, 1, -1.9891696, 0.9891991];
  const lufs = (ch) => {
    const k = ch.map((c) => biquad(biquad(c, shelf), hp));
    const win = Math.round(0.4 * SR), hop = win >> 2, blocks = [];
    for (let s = 0; s + win <= k[0].length; s += hop) {
      let e = 0;
      for (const c of k) for (let i = s; i < s + win; i++) e += c[i] * c[i];
      blocks.push(e / win);
    }
    const db = (e) => -0.691 + 10 * Math.log10(e);
    const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
    const abs = blocks.filter((e) => db(e) > -70);
    if (!abs.length) return -99;
    const rel = db(mean(abs)) - 10;
    return db(mean(abs.filter((e) => db(e) > rel)));
  };
  const fft = (re, im) => {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const p = i + k, q = p + len / 2;
          const tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
          re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
          [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
        }
      }
    }
  };
  const N = 2048;
  const spectrum = (mono, s) => {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (mono[s + i] || 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    fft(re, im);
    return Array.from({ length: N / 2 }, (_, i) => re[i] ** 2 + im[i] ** 2);
  };
  window.pictures = [];
  window.measure = (name, buf) => {
    const ch = [buf.getChannelData(0), buf.getChannelData(1)];
    const mono = ch[0].map((v, i) => (v + ch[1][i]) / 2);
    let peak = 0, nan = 0, last = 0;
    for (const c of ch) for (let i = 0; i < c.length; i++) {
      if (!Number.isFinite(c[i])) { nan++; continue; }
      const a = Math.abs(c[i]);
      if (a > peak) peak = a;
      if (a > 0.001 && i > last) last = i;
    }
    const w = SR / 20;
    let quiet = 0, total = 0;
    for (let s = 0; s + w <= mono.length; s += w, total++) {
      let e = 0;
      for (let i = s; i < s + w; i++) e += mono[i] ** 2;
      if (Math.sqrt(e / w) < 0.001) quiet++;
    }
    let num = 0, den = 0;
    for (let s = 0; s < mono.length; s += N) spectrum(mono, s).forEach((p, i) => { num += p * i * (SR / N); den += p; });
    window.pictures.push({ name, mono: mono.slice() });
    return { name, peak: 20 * Math.log10(peak || 1e-9), lufs: lufs(ch), quiet: quiet / total, centroid: den ? num / den : 0, nan, len: last / SR };
  };
  // drive an engine through an offline render, ticking like the live timer does
  window.render = async (seconds, setup, step = 0.5, each) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * SR), SR);
    const engine = new A.Engine(ctx);
    setup(engine);
    engine.tick(step + 1);
    for (let t = step; t < seconds; t += step) {
      ctx.suspend(t).then(() => { each?.(engine, t); engine.tick(step + 1); ctx.resume(); });
    }
    return { buf: await ctx.startRendering(), engine };
  };
  // spectrogram sheet: log frequency 40 Hz..10 kHz, waveform underneath
  window.sheet = (from, to, cols) => {
    const list = window.pictures.slice(from, to), W = 1400 / cols, H = 150;
    const cv = document.createElement('canvas');
    cv.width = 1400; cv.height = Math.ceil(list.length / cols) * H;
    const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    list.forEach(({ name, mono }, k) => {
      const x0 = (k % cols) * W, y0 = Math.floor(k / cols) * H;
      let end = mono.length;
      while (end > SR / 4 && Math.abs(mono[end - 1]) < 0.001) end--;
      for (let x = 0; x < W - 4; x += 2) {
        const sp = spectrum(mono, Math.floor((x / (W - 4)) * end));
        for (let y = 0; y < 100; y += 2) {
          const f = 40 * 250 ** (1 - y / 100), p = sp[Math.round((f * N) / SR)];
          const v = Math.max(0, Math.min(1, (10 * Math.log10(p + 1e-12) + 30) / 70));
          g.fillStyle = `rgb(${255 * v},${200 * v * v},${90 * v + 20})`;
          g.fillRect(x0 + x, y0 + 16 + y, 2, 2);
        }
        let m = 0;
        for (let i = Math.floor((x / W) * end); i < Math.floor(((x + 2) / W) * end); i++) m = Math.max(m, Math.abs(mono[i] || 0));
        g.fillStyle = '#9c9'; g.fillRect(x0 + x, y0 + 133 - m * 20, 2, m * 40 + 1);
      }
      g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(name, x0 + 4, y0 + 12);
    });
    return cv.toDataURL('image/png').split(',')[1];
  };
});

const row = (kind, name) => page.evaluate(async ([kind, name]) => {
  const r = window.render;
  let buf;
  if (kind === 'sfx') ({ buf } = await r(4.5, (e) => e.play(name), 5));
  if (kind === 'mood') ({ buf } = await r(40, (e) => e.mood(name)));
  if (kind === 'amb') { const [p, w] = name.split('/'); ({ buf } = await r(10, (e) => e.place(p, w))); }
  if (kind === 'voice') ({ buf } = await r(5, (e) => e.voice(name, 'Good evening. Is the oden still warm, or am I late again?'), 6));
  // worst case: everything loud at once must still sit under the ceiling
  if (kind === 'stress') ({ buf } = await r(12, (e) => { e.mood('finale'); e.place('street', 'storm'); }, 0.25, (e, t) => {
    if (t % 1 === 0) for (const n of ['thunder', 'drum', 'bell', 'stamp', 'train']) e.play(n, { gain: 1.5 });
  }));
  return window.measure(name, buf);
}, [kind, name]);

const PLACES = ['title/rain', 'shop/rain', 'room/rain', 'street/rain', 'street/storm', 'bridge/clear', 'hill/wind', 'stop/drizzle', 'shop/clear', 'street/snow'];
const MOODS = ['title', 'dusk', 'evening', 'two', 'outside', 'tender', 'dawn', 'finale'];
const names = await page.evaluate(() => ({ sfx: A.SFX_NAMES, voice: A.VOICE_IDS }));
const groups = [['sfx', names.sfx], ['mood', MOODS], ['amb', PLACES], ['voice', names.voice], ['stress', ['everything']]];
const fails = [], marks = [];
let count = 0;
for (const [kind, list] of groups) {
  console.log(`\n${kind.padEnd(16)} peak dBFS   LUFS  silent  centroid  length`);
  marks.push([kind, count]);
  for (const name of list) {
    const m = await row(kind, name);
    count++;
    console.log(`${name.padEnd(16)} ${m.peak.toFixed(1).padStart(8)} ${m.lufs.toFixed(1).padStart(6)} ${(m.quiet * 100).toFixed(0).padStart(5)}%  ${m.centroid.toFixed(0).padStart(7)}  ${kind === 'sfx' ? m.len.toFixed(2) + ' s' : ''}`);
    const bad = (why) => fails.push(`${kind} ${name}: ${why}`);
    if (m.nan) bad('NaN');
    if (m.peak > -3) bad('peak over -3 dBFS');
    if (m.peak < -45 || m.lufs < -60) bad('silent');
    if (kind === 'sfx' && m.len > 3.5) bad('longer than 3.5 s');
    if (kind === 'mood' && m.centroid > 2500) bad('centroid above 2500 Hz');
  }
}

if (png) {
  marks.push(['end', count]);
  for (let i = 0; i < marks.length - 2; i++) {
    const [kind, from] = marks[i];
    const data = await page.evaluate(([a, b, c]) => window.sheet(a, b, c), [from, marks[i + 1][1], kind === 'mood' ? 2 : kind === 'sfx' ? 5 : 4]);
    writeFileSync(png.replace('.png', `-${kind}.png`), Buffer.from(data, 'base64'));
  }
}

if (!process.argv.includes('--no-leak')) {
  // ten minutes of play: moods, places, sounds and voices changing all the time
  const leak = await page.evaluate(async ([moods, places, sfx, voices]) => {
    const seen = [];
    let n = 0;
    const { engine } = await window.render(600, (e) => { e.mood('title'); e.place('title', 'rain'); }, 0.5, (e, t) => {
      n++;
      if (t < 570) {
        if (n % 40 === 0) e.mood([...moods, 'silence'][(n / 40) % 9]);
        if (n % 54 === 0) { const [p, w] = places[(n / 54) % places.length].split('/'); e.place(p, w); }
        if (n % 3 === 0) e.play(sfx[(n / 3) % sfx.length]);
        if (n % 11 === 0) e.voice(voices[(n / 11) % voices.length], 'One more bowl, please. It is cold out there.');
      }
      if (t === 570) { e.mood('silence'); e.place('none', 'clear'); e.voices.stop(e.now); }
      if (n % 120 === 0 || t === 599.5) seen.push([t, e.kit.live]);
    });
    return { seen, end: engine.kit.live };
  }, [MOODS, PLACES, names.sfx, names.voice]);
  console.log('\nlive nodes over 10 min:', leak.seen.map(([t, v]) => `${t}s=${v}`).join('  '));
  const last = leak.seen.at(-1)[1];
  if (last > 40) fails.push(`node leak: ${last} nodes still live after silence`);
}
// the live object, muted: the calls the game makes, in awkward orders
await page.evaluate(async () => {
  const a = A.audio, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  a.play('ui'); a.voice('child', 'too early'); a.volumes({ master: 0.8 }); a.place('shop'); a.weather('rain'); a.mood('title');
  await Promise.all([a.start(), a.start()]);
  await a.start();
  for (const m of ['dusk', 'two', 'silence', 'finale', 'tender']) { a.mood(m); await wait(120); }
  a.place('street'); a.place('none'); a.place('hill'); a.weather('storm');
  a.voice('kasa', 'One line.'); a.voice('tanuki', 'Another, at once.'); a.voice('tanuki', '');
  a.play('chime', { pan: -1, gain: 0.5 }); a.pause(true); a.play('back'); await wait(500); a.pause(false); await wait(1500);
});
await browser.close();
if (errors.length) fails.push(...errors.map((e) => 'page error: ' + e));
console.log(fails.length ? `\nFAIL\n${fails.join('\n')}` : '\nPASS');
process.exit(fails.length ? 1 : 0);
