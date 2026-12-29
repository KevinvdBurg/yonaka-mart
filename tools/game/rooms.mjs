// Plays the seven rooms in the tower without a screen. node tools/game/rooms.mjs [games]
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, restorePockets, test, LAST } from '../../src/game/story/engine.ts'
import { items, prepJobs, roomNames, wares } from '../../src/game/story/items.ts'
import { createPlay, rooms } from '../../src/game/rooms/play.ts'
import { coming, served } from '../../src/game/rooms/guests.ts'
import { repairTower, freshTower, evening } from '../../src/game/rooms/state.ts'
import { finished, plans, shopSpots } from '../../src/game/rooms/spots.ts'
import { cases, waiting } from '../../src/game/rooms/lost.ts'
import { jobs, onBench } from '../../src/game/rooms/workshop.ts'
import { talks, quiet, rack, pairOf, guests } from '../../src/game/rooms/tea.ts'
import { cards, answered } from '../../src/game/rooms/post.ts'
import { thanks, wools } from '../../src/game/rooms/weaving.ts'
import { lamps } from '../../src/game/rooms/lookout.ts'

const dir = 'src/game/story/', files = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])), book = parseBook(files)
const ALL = Object.keys(roomNames), copy = (x) => JSON.parse(JSON.stringify(x)), tick = () => new Promise((r) => setImmediate(r))
const settle = async () => { for (let i = 0; i < 90; i++) await tick() }
const everybody = new Set(Object.values(book.blocks).flat().filter((b) => b.t === 'enter').map((b) => b.who))

/** A player at a save. `load` throws everything away except what was last saved, as a closed tab does. */
function sit(state, o = {}) {
  const g = { said: [], sounds: [], guests: new Map(), saved: null, set: { singlePress: !!o.single, reducedMotion: !!o.still }, mute: null }
  const boot = (s) => {
    g.e = new Engine(book, restorePockets(copy(s)), (e) => { if (e.e === 'save') g.saved = copy(g.e.s) }); g.guests.clear()
    const e = g.e
    g.p = createPlay({
      state: () => e.s, book, settings: () => g.set, every: o.every !== false,
      say: (who, text) => { if (g.mute !== null && g.mute-- <= 0) return new Promise(() => {}); if (who === '_') assert.match(text, /^\(.*\)$/, 'what you see is written in brackets: ' + text); g.said.push([who, text]); return tick() },
      wait: tick, sound: (n) => { g.sounds.push(n) }, save: () => { g.saved = copy(e.s) },
      gain: (i) => e.gain(i), pay: (n) => e.pay(n),
      guest: async (who, room, spot) => { if (spot) { assert.ok(plans[room].spots[spot], room + ' ' + spot); g.guests.set(who, spot) } else g.guests.delete(who) },
    })
  }
  boot(state); g.saved = copy(state)
  g.load = () => boot(g.saved)
  g.go = async (r) => { g.p.go(null); g.p.go(r); await settle() }
  g.can = () => g.p.things().filter((t) => t.label && t.act).map((t) => t.id)
  /** Hold until it is done, or only `part` of the way. */
  g.do = async (id, part) => {
    assert.ok(g.p.start(id), `${g.p.where}: cannot do ${id}, only ${g.can()}`)
    if (g.set.singlePress) g.p.press(false)
    for (let i = 0; g.p.holding && i < (part ? part * 20 : 400); i++) { drawn(g); g.p.update(0.05) }
    if (part) return
    await settle(); assert.equal(g.p.busy, false, id + ' never ends'); drawn(g)
  }
  return g
}
const shapes = new Set()
/** Everything shown has a place to stand, once, and nothing is offered twice. */
function drawn(g) {
  const list = g.p.things(), at = g.p.where; assert.equal(new Set(list.map((t) => t.id)).size, list.length, `${at}: an id twice in ${list.map((t) => t.id)}`)
  for (const t of list) {
    assert.ok((at === 'shop' ? shopSpots : plans[at].spots)[t.spot], `${at}: no spot ${t.spot}`)
    if (t.look && 'shape' in t.look) shapes.add(t.look.shape)
    if (t.look && 'prop' in t.look) assert.ok(props.has(t.look.prop), 'no model ' + t.look.prop)
    for (const v of [...(t.off ?? []), ...(t.turn ?? []), t.size ?? 1]) assert.ok(Number.isFinite(v))
    if (t.label) assert.ok(t.label.length < 48 && !/undefined/.test(t.label), t.label)
  }
}
const glb = readFileSync('public/models/game_props.glb'), props = new Set(JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).nodes.map((n) => n.name))

// ---- a whole game, played by somebody. Gives the state at each dusk and dawn, and who really came. ----
function game(seed, watch = () => {}) {
  let r = seed * 7919 + 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pick = (a) => a[Math.floor(rnd() * a.length)]
  const real = {}, e = new Engine(book, { ...fresh(), seed: seed + 1 }, (v) => {
    if (v.e !== 'enter' || !['evening', 'two'].includes(e.s.phase)) return
    const b = e.s.frames.at(-1)?.b ?? '', n = (real[e.s.night] ??= { cast: new Set(), small: 0 })
    if (/^[hy]_/.test(b)) n.small++; else n.cast.add(v.who)
  })
  e.run(); let seen = ''
  for (let i = 0; i < 9000 && e.wait.k !== 'over'; i++) {
    const w = e.wait, s = e.s, b = e.beat, mark = s.night + s.phase
    if (w.k === 'go' && mark !== seen && (s.phase === 'dusk' || s.phase === 'dawn')) { seen = mark; watch(e.s, s.phase) }
    if (w.k === 'want' && ['evening', 'two'].includes(s.phase) && !/^[hy]_/.test(s.frames.at(-1).b)) (real[s.night] ??= { cast: new Set(), small: 0 }).cast.add(w.who)
    if (w.k === 'talk') e.talk(w.who); else if (['say', 'timer', 'fx'].includes(w.k)) e.next(); else if (w.k === 'ask') e.choose(pick(w.opts).i)
    else if (w.k === 'go') e.arrive(w.place); else if (w.k === 'use') e.use(w.spot); else if (w.k === 'prep') e.doPrep(Object.keys(prepJobs).sort(() => rnd() - 0.5).slice(0, 3))
    else if (w.k === 'statues') { for (let k = 0; k < 5; k++) e.cover(k, 'hat'); if (rnd() < 0.6) e.cover(5, 'scarf'); e.leaveStatues() }
    else if (w.k === 'end') { for (const id of Object.keys(wares)) if (rnd() < 0.3) e.buy(id); e.sleep() }
    else if (w.k === 'want') {
      const all = Object.keys(items).filter((k) => items[k].from || s.bag.includes(k)), t = pick(b.takes.filter((t) => !t.stay && test(s, t.cond) && all.some((k) => t.items.some((x) => x === '*' || x === k || (x.endsWith('*') && k.startsWith(x.slice(0, -1)))))))
      const k = pick(all.filter((k) => t.items.some((x) => x === '*' || x === k || (x.endsWith('*') && k.startsWith(x.slice(0, -1)))))); if (!s.bag.includes(k)) e.gain(k); assert.ok(e.offer(k, rnd()))
    }
  }
  assert.equal(e.wait.k, 'over'); return real
}
const N = Number(process.argv[2] ?? 60), at = {} // at['9dusk'] = saves from different games
let forecasts = 0
for (let i = 0; i < N; i++) {
  const told = {}
  const real = game(i, (s, phase) => {
    (at[s.night + phase] ??= []).push(copy(s))
    if (evening(s) <= LAST) { const before = JSON.stringify(s); (told[evening(s)] ??= []).push(coming(book, s, evening(s))); assert.equal(JSON.stringify(s), before, 'looking ahead changed the game') }
  })
  for (const [n, list] of Object.entries(told)) for (const c of list) {
    const came = real[n] ?? { cast: new Set(), small: 0 }, guests = [...came.cast].filter((x) => !['kasa', 'zashiki'].includes(x) && !(x === 'crane' && Number(n) > 6))
    for (const who of c.sure) assert.ok(guests.includes(who), `night ${n}: ${who} was promised and did not come`)
    for (const who of guests) assert.ok(c.sure.includes(who) || c.maybe.includes(who), `night ${n}: ${who} came unannounced`)
    if (Number(n) >= 9) { assert.deepEqual(c.maybe, [], `night ${n} is not certain`); assert.equal(c.passers, came.small, `night ${n}: small customers`) }
    forecasts++
  }
}
console.log(`PASS lookout: ${forecasts} evenings read ahead from the script, all as they really went, in ${N} games`)

// ---- every room, on every night it can be there, in every way of playing ----
const opens = { garden: 1, lost: 2, tea: 3, workshop: 7, weaving: 9, post: 10, lookout: 8 }
const finish = {
  garden: async (g, r) => { for (let i = g.e.s.tower?.garden.cut.length ?? 0; i < 2; i++) { await g.do(['herb-mint', 'herb-shiso', 'herb-yomogi'][(i + r) % 3]); await cut(g) } await g.do('string') },
  lost: async (g, r) => {
    const id = waiting({ s: g.e.s, t: g.e.s.tower ?? freshTower(), key: evening(g.e.s), book }); if (!id) { assert.deepEqual(g.can(), []); return }
    const k = cases[id], n = g.said.length; await g.do('hands'); assert.equal(g.said.length, n + 1)
    if (r % 2) { await g.do('thing-' + k.others[r % 4 > 1 ? 1 : 0]); await cut(g); await g.do('hands'); assert.equal(g.e.s.tower.lost.found.includes(id), false); assert.equal(g.said.at(-1)[1], k.no) }
    await g.do('thing-' + k.item); await cut(g); await g.do('hands'); assert.ok(g.e.s.tower.lost.found.includes(id)); assert.equal(g.said.at(-1)[1], k.yes)
  },
  tea: async (g, r) => {
    const names = g.can().filter((x) => x.startsWith('name-')); assert.ok(names.length >= 2, 'nobody to invite'); const [a, b] = [names[r % names.length], names[(r + 1) % names.length]]
    await g.do(a); await g.do(a); await g.do(a); await cut(g); await g.do(b); await cut(g)
    g.mute = r % 3; g.p.start('kettle'); for (let i = 0; g.p.holding && i < 60; i++) g.p.update(0.05); await settle() // the tab is closed somewhere in the middle of their talk
    if (g.p.busy) { g.mute = null; const line = g.saved.tower.tea.line; g.load(); await g.go('tea'); assert.ok(line >= 0) } g.mute = null
    assert.equal(g.p.busy, false); assert.equal(g.guests.size, 0, 'guests stay behind')
  },
  workshop: async (g) => { const id = onBench({ s: g.e.s, t: g.e.s.tower ?? freshTower(), key: evening(g.e.s), book }); if (!id) return; await g.do('note'); for (let i = 0; i < 3; i++) { await g.do('bench'); await cut(g) } assert.ok(g.e.s.tower.workshop.mended.includes(id)) },
  weaving: async (g, r) => { const n = g.e.s.bag.includes('cloth_woven') ? g.e.s.portions?.cloth_woven?.length ?? 1 : 0; await g.do('wool-' + Object.keys(wools)[r % 3]); for (let i = 0; i < 6; i++) { await cut(g); await g.do('shuttle') } await cut(g); await g.do('cloth'); assert.ok(g.e.s.bag.includes('cloth_woven')); assert.equal(g.e.s.portions?.cloth_woven?.length ?? 1, n + 1) },
  post: async (g) => { while (g.can().includes('answer')) await g.do('answer'); const c = g.can().find((x) => x.startsWith('card-')); if (!c) return; await g.do(c); await cut(g); await g.do('slot'); assert.equal(g.e.s.tower.post.sent.at(-1).id, c.slice(5)) },
  lookout: async (g) => { const row = lamps({ s: g.e.s, t: g.e.s.tower ?? freshTower(), key: evening(g.e.s), book }); await g.do('cord'); assert.equal(g.e.s.tower.lookout.lit, row.length); assert.equal(g.p.things().filter((t) => t.id.startsWith('who')).length, row.filter((x) => x.kind === 'guest' || x.kind === 'maybe').length) },
}
let how = 0
/** Close the tab here, every other time also with something half done in the hands. */
async function cut(g) {
  if (how++ % 2) { const id = g.can()[0]; if (id && g.p.things().find((t) => t.id === id).hold) await g.do(id, 0.02) }
  const before = JSON.stringify(g.saved.tower); g.load(); await g.go(g.room); assert.equal(JSON.stringify(g.e.s.tower), before, 'reload changed the room')
}
let visits = 0
for (const room of ALL) {
  for (const [when, saves] of Object.entries(at)) {
    const night = parseInt(when), dusk = when.endsWith('dusk'); if (night < opens[room] || (dusk && night === opens[room])) continue
    for (const [i, s] of saves.filter((s) => s.rooms.includes(room)).slice(0, 6).entries()) {
      const g = sit(s, { single: i % 2 === 1, still: i % 3 === 1 }); g.room = room; await g.go(room); drawn(g)
      await finish[room](g, i); visits++
      const left = g.can().filter((x) => !/^pin-/.test(x)); assert.deepEqual(left, [], `${room} night ${when}: still offers ${left} after its one job`)
      g.load(); await g.go(room); assert.deepEqual(g.can().filter((x) => !/^pin-/.test(x)), [], room + ' starts again after a reload')
      if (g.e.s.phase === 'dawn' && night < LAST) { // the dusk after it is the same visit; the next dawn is a new one
        const d = copy(g.saved); d.night++; d.phase = 'dusk'; const h = sit(d); await h.go(room); assert.deepEqual(h.can().filter((x) => !/^(pin-|answer)/.test(x)), [], room + ' twice between two evenings')
      }
      assert.equal(existsSync('src/game/story/n' + String(night).padStart(2, '0') + '.night'), true)
    }
  }
}
console.log(`PASS all seven rooms: ${visits} visits, closed and opened again after every step and in mid-move, with holding and with single press`)

// ---- letting go early ----
{ const g = sit(at['3dusk'][0]); g.room = 'garden'; await g.go('garden'); g.p.start('herb-mint'); g.p.update(0.4); assert.ok(g.p.holding.u > 0.4); g.p.press(false); for (let i = 0; i < 20; i++) g.p.update(0.05); assert.equal(g.p.holding, null); assert.equal(g.e.s.tower.garden.cut.length, 0)
  g.p.start('herb-mint'); g.p.cancel(); assert.equal(g.p.busy, false) }
{ // half the lamps lit, then the tab closes
  const s = copy(at['11dawn'][0]); s.tower = { ...freshTower(), lookout: { key: 12, lit: 2, count: 1 } }; const g = sit(s); g.room = 'lookout'; await g.go('lookout'); assert.deepEqual(g.can(), ['cord']); await finish.lookout(g); assert.equal(g.e.s.tower.lookout.count, 1) }
console.log('PASS letting go early costs nothing')

// ---- what they give is real ----
{ // herbs: two cups by the kettle that evening, taken as tea, and gone the next
  const g = sit(at['4dawn'][0]); g.room = 'garden'; await g.go('garden'); await finish.garden(g, 0)
  const s = copy(g.saved); s.night = 5; s.phase = 'evening'; s.place = 'shop'; const e = sit(s); await e.go('shop'); assert.deepEqual(e.can(), ['herbs'])
  await e.do('herbs'); e.load(); await e.go('shop'); await e.do('herbs'); assert.deepEqual(e.can(), []); assert.equal(e.e.s.portions.herb_tea.length, 2)
  s.night = 6; const late = sit(s); await late.go('shop'); assert.deepEqual(late.can(), []); s.night = 5; s.phase = 'dusk'; const early = sit(s); await early.go('shop'); assert.deepEqual(early.can(), [])
}
const want = (id, i, more) => { const s = { ...copy(at['12dusk'][0]), phase: 'evening', place: 'shop', frames: [{ b: id, i }], people: [], greeted: null, ...more }; return s }
{ // a cloth: a present for anybody, and as good as a towel to somebody who asks for one
  const i = book.blocks.h_taxi3.findIndex((b) => b.t === 'want'), g = sit(want('h_taxi3', i, { bag: ['cloth_woven'], greeted: 'taxi', people: [{ who: 'taxi', spot: 'counter' }] })); g.e.run()
  assert.equal(g.e.wait.k, 'want'); assert.ok(g.e.asks('cloth_woven')); assert.equal(g.p.give('taxi', 'cloth_woven'), thanks.taxi); assert.equal(g.p.give('taxi', 'cloth_woven'), null); assert.ok(g.e.offer('cloth_woven')); assert.deepEqual(g.e.s.bag, [])
  const j = book.blocks.h_nurse6.findIndex((b) => b.t === 'want'), h = sit(want('h_nurse6', j, { bag: ['cloth_woven'], greeted: 'nurse', people: [{ who: 'nurse', spot: 'counter' }] })); h.e.run()
  assert.equal(h.e.asks('cloth_woven'), false); assert.ok(h.p.give('nurse', 'cloth_woven')); assert.ok(h.e.present('nurse', 'cloth_woven')); assert.equal(h.e.wait.k, 'want'); assert.equal(h.e.s.people[0].gift, 'cloth_woven'); assert.equal(h.p.give('nurse', 'tea_cup'), null)
  for (const who of everybody) if (who !== 'kasa') assert.ok(thanks[who], 'no thanks from ' + who)
}
{ // the coworker, both ways the ninth night can go
  const both = new Set(); for (const s of at['10dusk']) { const g = sit(s); await g.go('weaving'); assert.equal(g.said[0][0], 'crane'); both.add(s.facts.crane_door + g.said[0][1]); await g.go('weaving'); assert.equal(g.said.length, 3); assert.equal(g.guests.size, 0) } assert.equal(both.size, 2)
}
{ // post: the answer is there another night, never the same one; both ends of the tenth night have a card
  const kinds = new Set()
  for (const first of at['10dawn'].slice(0, 20)) {
    kinds.add(first.facts.ura_end); const g = sit(first); g.room = 'post'; await g.go('post'); const got = []
    for (let n = 11; n <= 15; n++) { await finish.post(g); assert.ok(!g.can().includes('answer')); assert.equal(answered({ s: g.e.s, t: g.e.s.tower, key: n }).length, 0); got.push(g.e.s.tower.post.read.length); g.e.s.night = n; g.e.s.phase = 'dawn'; g.saved = copy(g.e.s); g.load(); await g.go('post') }
    assert.deepEqual(got, [0, 1, 2, 3, 4])
  }
  assert.deepEqual([...kinds].sort(), ['letter', 'sit'])
}
{ // tea: only people who were served, also in a save that did not count that
  for (const saves of Object.values(at)) for (const s of saves.slice(0, 4)) if (s.night > 1) { const old = copy(s); for (const k of Object.keys(old.stats)) if (k.startsWith('served.')) delete old.stats[k]
    assert.deepEqual(served({ ...s, stats: { ...s.stats, 'served.7': 3, 'served.12': 40 } }, book), served(s, book), 'the count of a night is not a guest')
    const now = served(s, book), then = served(old, book); assert.ok(now.length); for (const w of then) assert.ok(s.stats[Object.keys(s.stats).find((k) => k.startsWith('came.') && k.endsWith('.' + w))], w); if (s.night > 3) assert.ok(then.length >= 5)
    for (const w of rack({ s, t: freshTower(), book, key: evening(s) })) assert.ok(now.includes(w)) }
  assert.ok(Object.keys(talks).length >= 8); const heard = new Set(), s = copy(at['14dusk'][0]), none = []
  for (const who of everybody) s.stats['served.' + who] = 1; s.facts.coworker = true; delete s.facts.lantern_met
  const here = guests({ s, book })
  for (const a of here) for (const b of here) if (a < b) {
    const g = sit({ ...s, tower: { ...freshTower(), tea: { key: 0, a, b, line: 0, heard: [], count: here.indexOf(a) } } }); await g.go('tea'); const pair = pairOf(a, b)
    assert.equal(g.e.s.tower.tea.key, 14); if (talks[pair]) { heard.add(pair); assert.equal(g.said.length, talks[pair].lines.length); assert.equal(g.e.s.tower.words.length, 1); for (const [who] of g.said) assert.ok([a, b, '_'].includes(who)) } else { assert.equal(g.said.length, 1); none.push(pair) } }
  assert.equal(heard.size, Object.keys(talks).length); console.log(`PASS tea: ${heard.size} pairs with a talk of their own, ${none.length} pairs with a quiet moment`)
}
{ // what guests say later: from the right evening on, once, with what they pay, and they are the ones who drop in
  let n = 0
  for (const [id, w] of Object.entries(Object.assign({}, ...Object.values(rooms).map((r) => r.words ?? {})))) {
    const s = copy(at['12dusk'][0]); s.tower = { ...freshTower(), words: [{ who: 'granny', id, from: 13 }] }; const g = sit(s); assert.equal(g.p.word('granny'), null); g.e.s.night = 13; const yen = g.e.s.yen
    assert.equal(g.p.word('nurse'), null); assert.equal(g.p.word('granny'), w.text); assert.equal(g.e.s.yen, yen + (w.yen ?? 0)); g.load(); assert.equal(g.p.word('granny'), null); n++
  }
  let hit = 0, runs = 0
  for (const s0 of at['12dusk'].slice(0, 20)) { const s = copy(s0); s.used = []; s.tower = { ...freshTower(), words: [{ who: 'nurse', id: 'mend.clock', from: 12 }] }; const e = new Engine(book, { ...s, phase: 'evening', place: 'shop', frames: [{ b: 'n12', i: book.blocks.n12.findIndex((b) => b.t === 'orders') }], people: [], greeted: null }); e.run(); runs++; if (e.wait.who === 'nurse') hit++ }
  assert.equal(hit, runs); console.log(`PASS ${n} things guests say later: once, not too early, paid for; whoever has something to say comes first`)
}

// ---- saves: before the tower, without rooms, damaged ----
for (const s of [fresh(), at['3dusk'][1], at['14dawn'][0]]) {
  const old = copy(s); delete old.tower; delete old.portions; const g = sit(old); assert.equal(g.e.s.tower, undefined); assert.equal(g.p.word('granny'), null); assert.equal(g.p.give('granny', 'tea_cup'), null); g.p.at(0, 5, 3); assert.equal(g.e.s.tower, undefined, 'looking at it wrote to an old save')
}
{ const s = { ...copy(at['12dusk'][0]), rooms: [] }, g = sit(s); for (const r of ALL) { await g.go(r); assert.deepEqual(g.p.things(), []); const b = plans[r].box; assert.equal(g.p.at((b[0] + b[2]) / 2, plans[r].y, (b[1] + b[3]) / 2), null) }
  const c = sit({ ...s, rooms: ALL }, { every: false }); for (const r of ALL) { assert.equal(c.p.open(r), finished.includes(r)); const b = plans[r].box; assert.equal(sit({ ...s, rooms: ALL }).p.at((b[0] + b[2]) / 2, plans[r].y, (b[1] + b[3]) / 2), r) } }
for (const bad of [null, 7, 'x', [], {}, { garden: 3, words: [null, { who: 1 }, { who: 'granny', id: 'nothing', from: 1 }] }, { tea: { a: 'nobody', b: 'office', line: 99 }, workshop: { job: 'gone', step: 9 }, post: { sent: [{ id: 'gone', key: 1 }], card: 'gone' }, lost: { held: 'gone', found: ['gone'] }, weaving: { wool: 'gone', rows: -3, cloths: ['gone'] }, garden: { ready: {}, cut: ['gone', 'gone', 'gone'] }, lookout: { lit: 1e9, key: 12 } }]) {
  assert.deepEqual(repairTower(repairTower(bad)), repairTower(bad)); const g = sit({ ...copy(at['12dusk'][0]), rooms: ALL, tower: bad }); for (const r of ALL) { await g.go(r); g.p.things(); assert.equal(g.p.busy, false, r + ' hangs on a damaged save') } g.p.word('granny')
}
console.log('PASS saves from before the tower, without rooms, with unfinished rooms, and damaged ones')

// ---- the words themselves ----
{ const src = readdirSync('src/game/rooms').filter((f) => f.endsWith('.ts')).map((f) => readFileSync('src/game/rooms/' + f, 'utf8')).join('\n')
  const lines = [...Object.values(cases).flatMap((k) => [...k.clues, k.no, k.yes, k.word]), ...Object.values(jobs).flatMap((j) => [j.ticket, j.after, j.word]), ...Object.values(talks).flatMap((t) => [...t.lines.map((l) => l[1]), t.word[1]]), ...quiet, ...Object.values(cards).flatMap((c) => [c.text, c.answer, c.word?.[1] ?? '']), ...Object.values(thanks), ...Object.values(rooms.garden.words).map((w) => w.text)]
  const long = lines.filter((l) => l.length > 150); assert.deepEqual(long, [], 'over 150'); assert.equal(new Set(lines.filter(Boolean)).size, lines.filter(Boolean).length)
  for (const who of ['kitsune', 'kappa']) for (const l of [thanks[who], ...Object.values(talks).flatMap((t) => t.lines.filter(([w]) => w === who).map(([, x]) => x))]) assert.ok(!/\b(n't|I'm|It's|you've|I've|that's)\b|n't/i.test(l), 'contraction: ' + l)
  const made = existsSync('src/game/rooms/shapes.ts') ? readFileSync('src/game/rooms/shapes.ts', 'utf8') : ''; for (const x of shapes) { const base = x.replace(/^sprig-|-cut$|-lit|-dim|-low/g, ''); assert.ok(new RegExp(`(^|[\\s,{'])${base}'?:`, 'm').test(made) || (base === 'lamp' && made.includes('lamp(-lit|-dim)?(-low)?')), 'no shape ' + x) }
  assert.ok(!/TODO|TEST/.test(src)); console.log(`PASS ${lines.length} lines within 150 characters, ${shapes.size} shapes drawn`) }
console.log('open in the game now:', finished.join(' ') || 'none')
