// The night's print: every cast the story can bring, with what each was given.
// node tools/game/print-check.mjs [--part=1|2]     1: casts, faces, sizes, sameness, a finished sheet; 2: times. Without --part both.
// The pictures: faces covered by a nearer guest (on the ink), how tall the front one and the smallest are, time, and that finishing leaves no bare paper.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, test } from '../../src/game/story/engine.ts'
import { items, prepJobs } from '../../src/game/story/items.ts'

const MOST = { face: 0.15, front: 0.55, small: 300, first: 150, later: 100 }
const part = process.argv.find((a) => a.startsWith('--part='))?.slice(7)
const game = readFileSync('src/game/game.ts', 'utf8')
if (!game.includes('tonight.slice(0, 5)') || !game.includes("['you', ...all.filter((i) => i !== 'you')].slice(0, 14)") || !game.includes('gave.${e.s.night}.${w.who}.${it}')) throw Error('game.ts no longer chooses the people or notes the gifts as this check does')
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
        const given = {}; for (const k of Object.keys(s.stats)) { const [word, night, id, item] = k.split('.'); if (word === 'gave' && +night === s.night) (given[id] ??= []).push(item) }
        out.set(s.night + ':' + s.rooms.length + ':' + who.join(' ') + ':' + JSON.stringify(given), { name: 'night ' + s.night, night: s.night, ids: who, given, hats: s.statues.filter(Boolean).length, rooms: s.rooms.length })
      }
      if (w.k === 'talk') e.talk(w.who)
      else if (w.k === 'say' || w.k === 'timer' || w.k === 'fx') e.next()
      else if (w.k === 'ask') e.choose(pick(w.opts).i)
      else if (w.k === 'go') e.arrive(w.place)
      else if (w.k === 'use') e.use(w.spot)
      else if (w.k === 'prep') e.doPrep(Object.keys(prepJobs).sort(() => rnd() - 0.5).slice(0, 3))
      else if (w.k === 'want') { const all = Object.keys(items).filter((i) => items[i].from || s.bag.includes(i)), good = b.takes.filter((t) => !t.stay && test(s, t.cond)).flatMap((t) => all.filter((i) => t.items.some((x) => x === '*' || x === i || (x.endsWith('*') && i.startsWith(x.slice(0, -1)))))); const i = pick(good); if (!s.bag.includes(i)) e.gain(i); const served = s.served; e.offer(i, rnd()); if (s.served > served) s.stats[`gave.${s.night}.${w.who}.${i}`] = 1 }
      else if (w.k === 'statues') { for (let k = 0; k < 5; k++) e.cover(k, 'hat'); if (rnd() < 0.8) e.cover(5, 'scarf'); e.leaveStatues() }
      else if (w.k === 'end') e.sleep()
    }
  }
  return [...out.values()]
}
const real = casts(300)
if (new Set(real.map((c) => c.night)).size !== 14) throw Error('the story did not reach all nights')
// each set of guests on each night once, with everything any of them was ever given there
const sets = new Map()
for (const c of real) { const key = c.night + ':' + [...c.ids].sort().join(' '), had = sets.get(key); if (!had) sets.set(key, structuredClone(c)); else for (const [id, its] of Object.entries(c.given)) had.given[id] = [...new Set([...its, ...(had.given[id] ?? [])])] }
const list = [...sets.values()]
// and every gift to every guest it was ever given to, on its night, so that each is drawn
const pairs = new Map()
for (const c of real) for (const [id, its] of Object.entries(c.given)) for (const it of its) pairs.set(id + it, { ...c, given: { [id]: [it] } })
list.push(...pairs.values())
// nobody, one alone, five (or the most) strangers to the night, on every night
const all = [...new Set(real.flatMap((c) => c.ids))].filter((i) => i !== 'beto')
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
for (let n = 1; n <= 14; n++) {
  const any = () => all.slice().sort(() => rnd() - 0.5)
  list.push({ name: 'nobody, night ' + n, night: n, ids: [], given: {}, hats: 0, rooms: 0 }, { name: 'one, night ' + n, night: n, ids: [any()[0]], given: {}, hats: 6, rooms: 7 })
  for (let i = 0; i < 3; i++) list.push({ name: 'any, night ' + n, night: n, ids: any().slice(0, n === 14 ? 14 : 5), given: {}, hats: 6, rooms: 7 })
}

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=metal', '--mute-audio', '--disable-crashpad-for-testing'] })
let failed = 0
const row = (ok, name, value, limit, what = '') => { failed += !ok; console.log((ok ? 'ok   ' : 'FAIL ') + name.padEnd(46) + String(value).padStart(8) + '  (' + limit + ')  ' + what) }
const errors = []
const open = async () => {
  const page = await browser.newPage(); page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0] + 'art/tanuki.json')
  await page.evaluate(() => { document.head.innerHTML = '<style>@font-face{font-family:Brush;src:url(/assets/fonts/web/YujiBoku-Regular.woff2)}</style>' })
  return page
}
try {
  if (!part || part === '1') {
    const page = await open()
    const r = await page.evaluate(async (list) => {
      const { make } = await import('/src/game/print.ts'), { DRAWN } = await import('/src/game/print/things.ts')
      const W = 1600, H = 960, c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true })
      const worst = { face: [0], front: [1], small: [1e9], thing: [0] }, bad = [], parcels = new Set()
      let drawn = 0
      for (const input of list) {
        const p = await make(input), what = input.name + ' (' + input.ids.join(' ') + ')'
        if (!p) { bad.push('not drawn: ' + what); continue }
        drawn++
        for (const list of Object.values(input.given)) for (const it of list) if (!DRAWN.includes(it)) parcels.add(it)
        const known = input.ids.filter((i) => i !== 'beto').length
        if (p.people.length !== Math.min(known, 14)) bad.push('somebody left out: ' + what + ' ' + p.people.length)
        // on the ink: nearest first, each face against what is already in front of it
        const over = new Uint8Array(W * H)
        for (let k = 0; k < p.people.length; k++) {
          const q = p.people[k], s = q.sprite
          g.clearRect(0, 0, W, H); g.drawImage(s.fill, q.x, q.y)
          const x0 = Math.max(0, q.x), y0 = Math.max(0, q.y), x1 = Math.min(W, q.x + s.w), y1 = Math.min(H, q.y + s.h), a = g.getImageData(x0, y0, x1 - x0, y1 - y0).data
          const f = [q.x + s.face[0], q.y + s.face[1], q.x + s.face[2], q.y + s.face[3]]
          let ink = 0, hid = 0, top = H, low = 0
          for (let y = y0, i = 3; y < y1; y++) for (let x = x0; x < x1; x++, i += 4) if (a[i] > 100) {
            if (x >= 34 && x < W - 34 && y >= 34 && y < H - 34) { if (y < top) top = y; if (y > low) low = y }
            if (x >= f[0] && x < f[2] && y >= f[1] && y < f[3]) { ink++; hid += over[y * W + x] }
            over[y * W + x] = 1
          }
          // what of the face is off the sheet is as good as covered
          const area = (f[2] - f[0]) * (f[3] - f[1]), inside = Math.max(0, Math.min(W - 34, f[2]) - Math.max(34, f[0])) * Math.max(0, Math.min(H - 34, f[3]) - Math.max(34, f[1]))
          const covered = Math.max(ink ? hid / ink : 1, 1 - inside / area), tall = low - top + 1
          if (covered > worst.face[0]) worst.face = [covered, what + ': ' + q.id]
          if (covered > 0.15) bad.push('face ' + (covered * 100).toFixed(0) + '% ' + what + ': ' + q.id)
          if (k === 0 && p.people.length > 1 && tall / H < worst.front[0]) worst.front = [tall / H, what + ': ' + q.id]
          if (!q.far && tall < worst.small[0]) worst.small = [tall, what + ': ' + q.id]
          for (const t of p.things) if (t.id !== q.id) {
            const hit = Math.max(0, Math.min(f[2], t.x + t.size * 0.5) - Math.max(f[0], t.x - t.size * 0.5)) * Math.max(0, Math.min(f[3], t.y + t.size * 0.5) - Math.max(f[1], t.y - t.size * 0.6)) / area
            if (hit > worst.thing[0]) worst.thing = [hit, what + ': ' + t.item + ' over ' + q.id]
          }
        }
      }
      return { worst, bad, drawn, parcels: [...parcels] }
    }, list)
    console.log(list.length + ' prints asked: ' + sets.size + ' casts the story brought, ' + pairs.size + ' gifts, the rest nobody, one, and strangers')
    const pc = (v) => (v * 100).toFixed(1) + '%', { worst } = r
    row(r.drawn === list.length && !errors.length, 'every cast draws', r.drawn, 'all ' + list.length, errors[0])
    row(worst.face[0] <= MOST.face, 'a face covered by a nearer guest, or cut off', pc(worst.face[0]), 'at most 15%', worst.face[1])
    row(worst.front[0] >= MOST.front, 'the front guest, of the height', pc(worst.front[0]), 'at least 55%', worst.front[1])
    row(worst.small[0] >= MOST.small, 'smallest named guest, px at 320 wide', (worst.small[0] / 5).toFixed(1), 'at least 60', worst.small[1])
    row(!r.bad.length, 'nobody missing, no face over the mark', r.bad.length, 'none', r.bad.slice(0, 4).join(' | '))
    console.log('     gift over another face at most ' + pc(worst.thing[0]) + '  ' + (worst.thing[1] ?? ''))
    console.log('     given as a wrapped parcel: ' + (r.parcels.join(' ') || 'nothing'))
    if (process.argv.includes('--list')) console.log(r.bad.join('\n'))

    // the same input, in two new pages
    const likely = Array.from({ length: 14 }, (_, i) => real.filter((c) => c.night === i + 1)[0])
    const prints = async (page) => page.evaluate(async (likely) => {
      const { make } = await import('/src/game/print.ts'), out = []
      for (const input of likely) { const p = await make(input); const d = new Uint8Array(await crypto.subtle.digest('SHA-1', p.final.getContext('2d').getImageData(0, 0, 1600, 960).data)); out.push([...d].join()) }
      return out
    }, likely)
    const a = await prints(await open()), b = await prints(await open()), differ = a.filter((v, i) => v !== b[i]).length
    row(!differ, 'the same input gives the same picture', 14 - differ, '14 of 14')

    // brushed as the game does it, and finished: the whole print is on the sheet
    const bare = await (await open()).evaluate(async (likely) => {
      const { paper } = await import('/src/game/hands/paper.ts'), { make } = await import('/src/game/print.ts')
      let most = 0
      for (const input of likely) {
        let face; const stage = { surface: (c) => ((face = c), { map: {}, mesh: { material: {} } }) }
        const sheet = paper(stage, 'paint', { night: input.night, hats: input.hats, rooms: input.rooms, ids: input.ids, given: input.given, who: Promise.resolve([]) })
        sheet.draw(-0.1, 0.05, true); sheet.draw(0.12, -0.04, true)
        await new Promise((r) => setTimeout(r, 1200))
        sheet.update(0.1); sheet.draw(0.1, 0, true, true)
        for (let i = 0; i < 90; i++) sheet.update(1 / 60) // the paint soaks in, as the game lets it: a second and a half
        const want = (await make(input)).final.getContext('2d').getImageData(0, 0, 1600, 960).data, got = face.getContext('2d').getImageData(0, 0, 1600, 960).data
        let off = 0; for (let i = 0; i < want.length; i += 4) if (Math.abs(want[i] - got[i]) + Math.abs(want[i + 1] - got[i + 1]) + Math.abs(want[i + 2] - got[i + 2]) > 24) off++
        most = Math.max(most, off)
      }
      return most
    }, likely)
    row(bare === 0, 'pixels not the print after finishing', bare, 'none, 14 nights')
  }
  if (!part || part === '2') {
    // one night per page, so that every one is a first call
    const likely = Array.from({ length: 14 }, (_, i) => real.filter((c) => c.night === i + 1)[0])
    const worst = { slice: [0], later: [0], pull: [0], cold: [0], total: [0] }
    for (const input of likely) {
      for (const cold of [false, true]) {
        const page = await open()
        const r = await page.evaluate(async ({ input, cold }) => {
          const m = await import('/src/game/print.ts')
          await m.prepare(input.ids)
          const timed = (fn) => { const t = performance.now(); fn(); return performance.now() - t }
          if (cold) return { cold: timed(() => m.print(input).final.getContext('2d').getImageData(0, 0, 1, 1)) }
          // the longest block in which the page does nothing else, while the print is made ahead of time
          const long = []; new PerformanceObserver((l) => long.push(...l.getEntries().map((e) => e.duration))).observe({ type: 'longtask' })
          const t = performance.now(), p = await m.make(input), total = performance.now() - t
          await new Promise((r) => setTimeout(r, 50))
          const pull = timed(() => m.print(input).final.getContext('2d').getImageData(0, 0, 1, 1))
          const long1 = Math.max(0, ...long); long.length = 0
          await m.make(input); await new Promise((r) => setTimeout(r, 50))
          return { slice: long1, total, pull, later: Math.max(timed(() => m.print(input).final.getContext('2d').getImageData(0, 0, 1, 1)), ...long) }
        }, { input, cold })
        for (const k in r) if (r[k] > worst[k][0]) worst[k] = [r[k], 'night ' + input.night]
        await page.close()
      }
    }
    const ms = (k) => worst[k][0].toFixed(0) + ' ms'
    row(worst.slice[0] <= MOST.first, 'longest block, first time, made ahead', ms('slice'), 'at most 150 ms', worst.slice[1])
    row(worst.later[0] <= MOST.later, 'longest block, again', ms('later'), 'at most 100 ms', worst.later[1])
    row(worst.pull[0] <= MOST.later, 'drawing, with the figures cut', ms('pull'), 'at most 100 ms', worst.pull[1])
    console.log('     made ahead, start to end, at most ' + ms('total') + '; one call with nothing cut beforehand at most ' + ms('cold') + ' (' + worst.cold[1] + ')')
    if (errors.length) row(false, 'errors in the page', errors.length, 'none', errors[0])
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
