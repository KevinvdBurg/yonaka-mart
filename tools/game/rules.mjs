import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { parseBook } from '../../src/game/story/parse.ts'
import { Engine, fresh, countInBag, restorePockets, pocketStart } from '../../src/game/story/engine.ts'
import { items, shelfItem } from '../../src/game/story/items.ts'
import { chooseFocus, clues, closedExit, handTip, hintTarget, reminder, returnKey } from '../../src/game/ui/guidance.ts'

const dir = 'src/game/story/'
const book = parseBook(Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.night'))
  .map(f => [f.slice(0, -6), readFileSync(dir + f, 'utf8')])))
function resume(s) {
  const e = new Engine(book, restorePockets(structuredClone(s)))
  e.run()
  return e
}
function at(night, match, data = {}) {
  const b = 'n' + night, i = book.blocks[b].findIndex(match)
  assert.ok(i >= 0)
  return resume({ ...fresh(night), frames: [{ b, i }], ...data })
}

for (const held of [0, 3, 6, 7]) {
  const bag = ['scarf', ...Array(6).fill('umbrella_clear'), 'coin']
  const s = restorePockets({ ...fresh(), bag, held, bare: false })
  assert.deepEqual(s.bag, ['scarf', 'umbrella_clear', 'coin'])
  assert.equal(s.bag[s.held], bag[held])
}
for (const id of Object.keys(items).filter(shelfItem)) {
  const e = new Engine(book, fresh())
  e.s.bag = ['scarf', 'coin', 'map_sketch', 'hat_bundle', 'fax', 'seeds', 'photo']
  e.pickup(id)
  const full = [...e.s.bag]
  e.select(0)
  const message = e.pickup(id)
  assert.ok(message)
  if (id === 'cucumber') assert.equal(message, 'Already carrying a cucumber')
  for (let i = 0; i < 10; i++) assert.equal(e.pickup(id), undefined)
  assert.deepEqual(e.s.bag, full)
  assert.equal(e.s.held, 7)
  assert.equal(e.putBack(id, 'wrong'), false)
  assert.ok(e.putBack(id, items[id].from))
  e.pickup(id)
  assert.deepEqual(e.s.bag, full)
  e.gain('key')
  assert.equal(pocketStart(e.s.held), 8)
  e.lose(id)
  assert.equal(e.s.bag[e.s.held], 'key')
}
console.log('PASS shelf products, migration, put-back, full pockets and selection')

const office = at(1, b => b.t === 'want' && b.who === 'office',
  { phase: 'evening', place: 'shop', greeted: 'office', people: [{ who: 'office', spot: 'counter' }] })
office.pickup('bento')
const untouched = resume(office.s)
assert.deepEqual(untouched.s.bag, ['bento'])
assert.ok(untouched.cook('bento_hot', .8, 'bento'))
assert.equal(untouched.cook('bento_hot', .8, 'bento'), false)
assert.deepEqual(untouched.s.bag, ['bento_hot'])
office.s.help.clues = 1
office.offer('bento')
assert.equal(office.wait.k, 'say')
office.next()
assert.equal(office.s.help.clues, 1)
assert.equal(office.s.help.failures, 1)
assert.equal(office.s.bag[office.s.held], 'bento')
assert.equal(hintTarget(office, ['oden']), 'oden')
office.cook('oden_egg', .94)
office.cook('oden_egg', .4)
const order = resume(office.s)
assert.deepEqual(order.wait, office.wait)
assert.equal(countInBag(order.s, 'oden_egg'), 2)
assert.equal(order.s.bare, false)
assert.ok(order.offer('oden_egg'))
const paid = resume(order.s)
assert.equal(paid.s.yen, 410)
assert.equal(paid.s.served, 1)
assert.equal(paid.s.people[0].gift, 'oden_egg')
assert.equal(paid.offer('oden_egg'), false)
assert.equal(paid.s.yen, 410)
assert.deepEqual(paid.s.portions.oden_egg, [.4])
assert.ok(paid.s.exchange.some(x => x.text.includes('egg')))
// a wrong item comes back as a tease on a later night: once, in words, for no money
{
  const e = resume(order.s); e.s.night = 5; e.s.missed = { taxi: { item: 'gloves', night: 4 } }; e.s.people = []; e.s.greeted = null; e.s.frames = [{ b: 'h_taxi1', i: 0 }]; e.run(); const yen = e.s.yen
  assert.ok(e.talk('taxi')); assert.match(e.wait.text, /some gloves/); assert.ok(e.next()); assert.match(e.wait.text, /meter/); assert.equal(e.s.yen, yen); assert.equal(e.s.missed.taxi, undefined)
  const soon = resume(order.s); soon.s.night = 4; soon.s.missed = { taxi: { item: 'gloves', night: 4 } }; soon.s.people = []; soon.s.greeted = null; soon.s.frames = [{ b: 'h_taxi1', i: 0 }]; soon.run(); soon.talk('taxi'); assert.match(soon.wait.text, /meter/)
}
console.log('PASS interrupted recipe, refusal, portion quality, one payment and one gift')

const bridge = at(1, b => b.t === 'statues', { place: 'bridge', phase: 'break', bag: ['scarf', 'hat_bundle'] })
for (const k of [3, 4, 0, 5, 1]) {
  assert.ok(bridge.cover(k, 'hat'))
  assert.ok(!bridge.cover(k, 'hat'))
  assert.ok(!clues(bridge).join(' ').includes('scarf'))
}
const five = resume(bridge.s)
assert.deepEqual(five.s.statues, ['hat', 'hat', null, 'hat', 'hat', 'hat'])
assert.deepEqual(five.s.bag, ['scarf'])
assert.equal(hintTarget(five, []), 'leave')
assert.ok(five.uncover(1))
assert.equal(countInBag(five.s, 'hat_bundle'), 1)
assert.ok(five.cover(1, 'hat'))
assert.ok(five.leaveStatues())
const dawn = at(1, b => b.t === 'use' && b.spot === 'till',
  { place: 'shop', phase: 'break', bag: ['coin', 'cucumber'], held: 1, bare: false })
dawn.use('till')
assert.equal(dawn.s.phase, 'dawn')
dawn.pickup('cucumber')
assert.equal(dawn.cook('tea_cup', .9), false)
assert.deepEqual(dawn.s.bag, ['coin'])
assert.ok(dawn.s.bare)
while (dawn.wait.k === 'say') dawn.next()
const windowSeat = resume(dawn.s)
assert.equal(clues(windowSeat)[0], 'Where are the drums coming from?')
assert.equal(closedExit(windowSeat.s, windowSeat.wait, 'door'), 'The drums are right outside the window.')
assert.equal(closedExit(windowSeat.s, windowSeat.wait, 'door'), undefined)
assert.ok(!windowSeat.s.shown.includes('parade'))
windowSeat.use('window')
assert.ok(resume(windowSeat.s).s.shown.includes('parade'))
while (windowSeat.wait.k === 'say') windowSeat.next()
assert.equal(resume(windowSeat.s).wait.place, 'room')
console.log('PASS five hats, closing time, closed exit and both sides of the parade')

const ping = reminder()
const talk = at(1, b => b.t === 'say' && b.who === 'office', { people: [{ who: 'office', spot: 'counter' }] })
assert.equal(talk.wait.k, 'talk')
assert.ok(clues(talk).length >= 2)
assert.equal(ping(talk, 100, true, 'KeyH'), undefined)
assert.equal(ping(talk, 59, false, 'KeyH'), undefined)
assert.equal(ping(talk, 1, false, 'KeyH'), 'H · There’s a note in the margin')
assert.equal(ping(resume(talk.s), 90, false, 'KeyH'), undefined)
const walk = at(1, b => b.t === 'go')
walk.s.help.failures = 3
assert.equal(ping(walk, 0, false, 'Tab'), 'Tab · There’s a note in the margin')
for (const job of 'windows floor kettle broth lanterns paint rice micro oden tea coffee'.split(' ')) assert.equal(clues(walk, job).length, 2)
assert.equal(returnKey({ use: 'KeyR' }), 'KeyF')
for (const verb of ['Press', 'Hold', 'Release']) {
  assert.match(handTip(verb + ' to start', { keys: { use: 'KeyQ' } }), new RegExp(verb + ' Q.*Esc'))
}
const target = (id, angle, distance = 1) => ({ id, angle, distance, reach: 2 })
for (const [a, b] of [['till', 'oden'], ['umbrella', 'door']]) {
  const left = target(a, .12)
  assert.equal(chooseFocus([left, target(b, .11)], a).id, a)
  assert.equal(chooseFocus([left, target(b, .08)], a).id, b)
  assert.equal(chooseFocus([left, target(b, 0, 3)], b).id, a)
  assert.equal(chooseFocus([left, { ...target(b, 0), blocked: true }], b).id, a)
}
console.log('PASS hints, paused timer, remapped keys, overlap and reach')

const final = at(14, b => b.t === 'ask' && b.text === 'Who gets the shop?', { phase: 'break', place: 'hill' })
assert.equal(final.s.finalChoice, true)
for (const [i, ending] of ['keep', 'pass', 'travel'].entries()) {
  const copy = resume(final.s)
  assert.ok(copy.choose(i))
  assert.equal(copy.s.facts.ending, ending)
  assert.equal(copy.s.finalChoice, false)
  copy.arrive('shop')
  let asked = 0
  while (['talk', 'say', 'fx', 'want'].includes(copy.wait.k) || copy.wait.k === 'ask' && /last morning/.test(copy.wait.text)) {
    if (copy.wait.k === 'ask') { assert.equal(copy.wait.opts.length, 3); assert.ok(copy.choose(copy.wait.opts[i].i)); assert.equal(copy.s.yen, 0); continue } // the last of the money goes to somebody
    if (copy.wait.k === 'talk') copy.talk(copy.wait.who)
    else if (copy.wait.k === 'want') { // whoever stays is asked for one thing: Haru wants the egg, and nothing else will do
      assert.equal(ending, 'keep'); assert.equal(copy.wait.who, 'clerk'); assert.equal(++asked, 1)
      for (const [item, right] of [['oden_daikon', false], ['oden_egg', true]]) {
        copy.s.bag.push(item); assert.equal(copy.asks(item), right); copy.offer(item)
        while (!right && copy.wait.k === 'say') copy.next()
        assert.equal(copy.wait.k === 'want', !right)
      }
    } else copy.next()
  }
  assert.equal(asked, ending === 'keep' ? 1 : 0)
  copy.arrive('room')
  const painting = resume(copy.s)
  assert.equal(painting.wait.spot, 'desk')
  painting.use('desk')
  assert.equal(resume(painting.s).wait.k, 'end')
  painting.sleep()
  assert.equal(resume(painting.s).wait.k, 'over')
  assert.equal(painting.s.photoPending, true)
}
console.log('PASS all three endings from one choice, painting and pending photograph')
