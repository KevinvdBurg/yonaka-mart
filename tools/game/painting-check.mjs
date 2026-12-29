// The painting at the end of a night: nobody hides anybody. Measured on the alpha of what paper.ts really draws.
// node tools/game/painting-check.mjs
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { items, prepJobs } from '../../src/game/story/items.ts'

const MOST = { week: 0.1, last: 0.2, face: 0, tower: 1 / 3, small: 60, ms: 50 }
const paperAt = '/src/game/hands/paper.ts'

// ---- who can be in it: the story played many times, with the choice game.ts makes
const game = readFileSync('src/game/game.ts', 'utf8')
if (!game.includes("tonight.slice(0, 5)") || !game.includes("['you', ...all.filter((i) => i !== 'you')].slice(0, 14)")) throw Error('game.ts no longer chooses the people as this check does')
const dir = 'src/game/story/', book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
function casts(runs) {
  const out = new Map()
  for (let r = 0; r < runs; r++) {
    let seed = r * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)]
    const e = new Engine(book, { ...fresh(), seed: r + 1 }); e.run()
    for (let step = 0; step < 9000 && e.wait.k !== 'over'; step++) {
      const w = e.wait, s = e.s, b = e.beat
      if ((w.k === 'say' || w.k === 'ask' || w.k === 'want') && w.who !== '_' && w.who !== 'me') s.stats['met.' + s.night + '.' + w.who] = 1 // as ui/index.ts does
      if (w.k === 'use' && w.spot === 'desk' && /[Pp]aint/.test(w.text)) {
        const here = Object.keys(s.stats).filter((k) => k.startsWith('met.')).map((k) => k.split('.')), came = here.filter((k) => +k[1] === s.night).map((k) => k[2]), main = e.cast(s.night), tonight = [...came.filter((id) => main.has(id)).reverse(), ...came.filter((id) => !main.has(id))], all = [...new Set(here.map((k) => k[2]))]
        const who = s.night === 14 ? ['you', ...all.filter((i) => i !== 'you')].slice(0, 14) : tonight.slice(0, 5)
        out.set(s.night + ':' + s.rooms.length + ':' + who.join(' '), { name: 'night ' + s.night, night: s.night, who, hats: s.statues.filter(Boolean).length, rooms: s.rooms.length })
      }
      if (w.k === 'talk') e.talk(w.who)
      else if (w.k === 'say' || w.k === 'timer' || w.k === 'fx') e.next()
      else if (w.k === 'ask') e.choose(pick(w.opts).i)
      else if (w.k === 'go') e.arrive(w.place)
      else if (w.k === 'use') e.use(w.spot)
      else if (w.k === 'prep') e.doPrep(Object.keys(prepJobs).sort(() => rnd() - 0.5).slice(0, 3))
      else if (w.k === 'want') { const all = Object.keys(items).filter((i) => items[i].from || s.bag.includes(i)), good = b.takes.filter((t) => !t.stay && test(s, t.cond)).flatMap((t) => all.filter((i) => t.items.some((x) => x === '*' || x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1)))))); const i = pick(good); if (!s.bag.includes(i)) e.gain(i); e.offer(i, rnd()) }
      else if (w.k === 'statues') { for (let k = 0; k < 5; k++) e.cover(k, 'hat'); if (rnd() < 0.8) e.cover(5, 'scarf'); e.leaveStatues() }
      else if (w.k === 'end') e.sleep()
    }
  }
  return [...out.values()]
}
const real = casts(300)
const nights = new Set(real.map((c) => c.night))
if (nights.size !== 14) throw Error('the story reached only nights ' + [...nights])

const known = new Function('return ' + /const known[^=]*= (\{[\s\S]*?\n\})\n/.exec(readFileSync('src/game/portrait.ts', 'utf8'))[1])()
const everybody = readdirSync('public/art/cast').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).concat('tanuki')

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--mute-audio', '--disable-crashpad-for-testing'] })
let result
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  await page.goto(server.resolvedUrls.local[0] + 'art/tanuki.json')
  result = await page.evaluate(async ({ paperAt, known, everybody, real }) => {
    const { portrait } = await import('/src/game/portrait.ts'), { paper } = await import(paperAt)
    const people = {}
    for (const id of everybody) people[id] = await portrait(id)
    // where each face is on its portrait: eyes and mouth, with cheeks and a forehead. The same sums as portrait.ts
    const faces = {}
    for (const id of everybody) {
      const at = '/art/' + (id === 'tanuki' ? '' : 'cast/'), j = await (await fetch(at + id + '.json')).json(), my = known[id] ?? {}
      const hidden = ['eyesClosed', 'eyesDown', 'mouthOpen', 'backOpen', 'turned', 'held'], seen = (n) => my.show?.includes(n) || !(hidden.includes(n) || n.includes('_') || my.hide?.includes(n))
      if (id === 'tanuki') j.order = 'tail coatBack legL legR body sash coatFront fanSleeve fan fanArm fanThumb armChest head hat earL earR eyesOpen pupils browL browR mouthShut'.split(' ')
      const k = j.texelsPerUnit, grip = j.grip ?? [0, 0], lean = -(my.lean ?? 0), c1 = Math.cos(lean), s1 = Math.sin(lean)
      const corners = (p, turn) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => { let x = p.ux + (u * p.w) / k, y = p.uy - (v * p.h) / k; if (turn) [x, y] = [grip[0] + x * Math.cos(turn) - y * Math.sin(turn), grip[1] + x * Math.sin(turn) + y * Math.cos(turn)]; return [x * c1 - y * s1, x * s1 + y * c1] })
      const parts = j.order.flatMap((n) => (n === 'fan' && j.fan ? j.fan.map(([leaf, d]) => [leaf, j.layers[leaf][0], (d * Math.PI) / 180]) : seen(n) && j.layers[n]?.[0] ? [[n, j.layers[n][0], 0]] : []))
      const all = parts.flatMap(([, p, t]) => corners(p, t)), x0 = Math.min(...all.map((q) => q[0])), y0 = Math.min(0, ...all.map((q) => q[1])), y1 = Math.max(...all.map((q) => q[1])), size = Math.min(1, 420 / (y1 - y0))
      const face = parts.filter(([n]) => /^(eyes|mouth|pupils|brow)/.test(n)).flatMap(([, p, t]) => corners(p, t))
      if (!face.length) throw Error('no face found for ' + id)
      const xs = face.map((q) => (q[0] - x0) * size), ys = face.map((q) => (y1 - q[1]) * size), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
      faces[id] = [Math.min(...xs) - 0.08 * w, Math.min(...ys) - 0.25 * h, Math.max(...xs) + 0.08 * w, Math.max(...ys) + 0.12 * h].map((v, i) => v / (i % 2 ? people[id].image.height : people[id].image.width))
    }
    // ink width in metres, to know who is widest
    const wide = Object.fromEntries(everybody.map((id) => { const v = people[id], d = v.image.getContext('2d').getImageData(0, 0, v.image.width, v.image.height).data; let l = v.image.width, r = 0; for (let q = 3; q < d.length; q += 4) if (d[q] > 40) { const x = (q >> 2) % v.image.width; l = Math.min(l, x); r = Math.max(r, x + 1) } return [id, ((r - l) * v.width) / v.image.width] }))
    const widest = everybody.slice().sort((a, b) => wide[b] - wide[a])
    const list = [...real]
    for (let n = 1; n <= 14; n++) for (const night of n <= 5 ? [1, 2, 3] : [14]) list.push({ name: n + ' widest, night ' + night, night, who: widest.slice(0, n), hats: 6, rooms: 7 })
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 200; i++) { const n = i % 2 ? 5 : 1 + Math.floor(rnd() * 14), night = n > 5 ? 14 : 1 + Math.floor(rnd() * 13); list.push({ name: 'any ' + n, night, who: everybody.slice().sort(() => rnd() - 0.5).slice(0, n), hats: 6, rooms: Math.floor(rnd() * 8) }) }

    const drawn = [], draw = CanvasRenderingContext2D.prototype.drawImage
    let now = new Map(), sheet
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) { if (now.has(img)) { drawn.push({ id: now.get(img), img, x: a[0], y: a[1], w: a[2], h: a[3] }); sheet = this } return draw.call(this, img, ...a) }
    const W = 800, H = 480, mc = new OffscreenCanvas(W, H), m = mc.getContext('2d', { willReadFrequently: true })
    const stage = { surface: () => ({ map: {}, mesh: { material: {} } }) }
    const worst = { week: [0], last: [0], face: [0], tower: [0], small: [1e9], off: [0], ms: [0] }
    const bad = [], note = (key, v, what, less) => { if ((key === 'week' && v > 0.1) || (key === 'last' && v > 0.2) || (key === 'face' && v > 0) || (key === 'small' && v < 60)) bad.push(key + ' ' + v.toFixed(2) + ' ' + what); if (less ? v < worst[key][0] : v > worst[key][0]) worst[key] = [v, what] }
    for (const c of list) {
      // fresh copies, so that nothing measured on an earlier picture is remembered
      const cast = c.who.map((id) => (people[id] ? { ...people[id] } : null)).filter(Boolean)
      now = new Map(c.who.filter((id) => people[id]).map((id) => [people[id].image, id])); drawn.length = 0
      const who = Promise.resolve(cast), t0 = performance.now()
      paper(stage, 'paint', { night: c.night, hats: c.hats, rooms: c.rooms, who })
      await who; await new Promise((r) => setTimeout(r))
      sheet?.getImageData(0, 0, 1, 1)
      if (cast.length) note('ms', performance.now() - t0, c.name)
      if (drawn.length !== cast.length) throw Error(c.name + ': ' + cast.length + ' came, ' + drawn.length + ' were painted')
      const what = c.name + ' (' + c.who.join(' ') + ')'
      const masks = drawn.map((d) => { m.clearRect(0, 0, W, H); m.drawImage(d.img, d.x, d.y, d.w, d.h); const a = m.getImageData(0, 0, W, H).data, on = new Uint8Array(W * H); let n = 0; for (let i = 0; i < W * H; i++) if (a[i * 4 + 3] > 40) { on[i] = 1; n++ } return { on, n } })
      const over = new Uint8Array(W * H)
      for (let k = drawn.length - 1; k >= 0; k--) {
        const d = drawn[k], { on, n } = masks[k], f = faces[d.id], x0 = d.x + f[0] * d.w, y0 = d.y + f[1] * d.h, x1 = d.x + f[2] * d.w, y1 = d.y + f[3] * d.h
        let hid = 0, face = 0, top = H, low = 0
        for (let i = 0; i < W * H; i++) if (on[i]) { const x = i % W, y = (i / W) | 0; if (y < top) top = y; if (y > low) low = y; if (over[i]) { hid++; if (x >= x0 && x <= x1 && y >= y0 && y <= y1) face++ } }
        note(cast.length > 5 ? 'last' : 'week', hid / n, what + ': ' + d.id)
        note('face', face, what + ': ' + d.id)
        note('small', low - top + 1, what + ': ' + d.id, true)
        // paint that falls off the paper
        let whole = 0; { const big = new OffscreenCanvas(Math.ceil(d.w), Math.ceil(d.h)).getContext('2d', { willReadFrequently: true }); big.drawImage(d.img, 0, 0, d.w, d.h); const a = big.getImageData(0, 0, big.canvas.width, big.canvas.height).data; for (let q = 3; q < a.length; q += 4) if (a[q] > 40) whole++ }
        note('off', Math.max(0, 1 - n / whole - 0.02), what + ': ' + d.id)
        for (let i = 0; i < W * H; i++) if (on[i]) over[i] = 1
      }
      // the tower: as paper.ts builds it, from the ground it stands behind to the top roof
      const tx = c.night % 2 ? 660 : 130, up = 380 - 34 * (3 + c.rooms) - 9
      let covered = 0, area = 0
      for (let y = Math.max(0, up); y < 380; y++) for (let x = tx - 57; x < tx + 57; x++) { area++; if (over[y * W + x]) covered++ }
      note('tower', covered / area, what)
    }
    return { worst, bad, pictures: list.length, real: real.length }
  }, { paperAt, known, everybody, real })
} finally {
  await browser.close()
  await server.close()
}
if (process.argv.includes('--list')) console.log(result.bad.join('\n'))
const { worst, pictures } = result, pc = (v) => (v * 100).toFixed(1) + '%'
console.log(pictures + ' pictures, ' + result.real + ' casts the story can bring')
const rows = [['ink covered, up to 5 people', worst.week, MOST.week, pc], ['ink covered, 6 to 14', worst.last, MOST.last, pc], ['face pixels covered', worst.face, MOST.face, String], ['of the tower covered', worst.tower, MOST.tower, pc], ['smallest person, px high', worst.small, MOST.small, String, true], ['of somebody off the paper', worst.off, 0, pc], ['ms to draw', worst.ms, MOST.ms, (v) => v.toFixed(1)]]
let failed = 0
for (const [name, [v, what], limit, show, atLeast] of rows) {
  const ok = atLeast ? v >= limit : v <= limit
  failed += !ok
  console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(28) + show(v).padStart(7) + '  (' + (atLeast ? 'at least ' : 'at most ') + show(limit) + ')  ' + (what ?? ''))
}
process.exit(failed ? 1 : 0)
