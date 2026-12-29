// Is every hint worth asking for? node tools/game/hints-check.mjs [folder with the .night files]
// Fails on: (a) a first hint that only reuses the request's words, (c) a hint over 75 characters,
// (d) a third hint that names none of the accepted things. Prints: (b) requests with fewer than three hints.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseBook } from '../../src/game/story/parse.ts'
import { items } from '../../src/game/story/items.ts'

const dir = process.argv[2] ?? 'src/game/story'
const book = parseBook(Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.night')).map((f) => [f.slice(0, -6), readFileSync(join(dir, f), 'utf8')])))

const STOP = new Set(('a an and are as at be been but by can do does for from get give got has have he her hers him his i if in is it its ll m me my no not of on one only or our out re s she so some something somebody t that the their them then there these they thing this those to up ve want wants was we what when which who will with would you your please sell need needs').split(' '))
const words = (t) => new Set((t.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.length > 3 ? w.replace(/(?<!s)s$/, '') : w))
// every way a [cond?yes:no] line can read
const readings = (t) => { const m = t.match(/\[[^\]?]+\?([^\]:]*)(?::([^\]]*))?\]/); return m ? [m[1], m[2] ?? ''].flatMap((x) => readings(t.replace(m[0], x))) : [t] }

/** What a player would call each thing. */
const NAMES = {
  oden_daikon: ['daikon'], oden_egg: ['egg'], oden_konnyaku: ['konnyaku'], oden_chikuwa: ['chikuwa'], oden_mochi: ['mochi'], oden_kombu: ['kombu'],
  onigiri_salmon: ['salmon onigiri', 'salmon rice ball'], onigiri_plum: ['plum onigiri', 'plum rice ball'], onigiri_plain: ['salt onigiri', 'plain onigiri', 'plain salt onigiri'],
  bento: ['cold bento'], bento_hot: ['warm bento', 'hot bento'], pan_melon: ['melon bread'], nikuman: ['bun'], coffee_cup: ['coffee'], tea_cup: ['tea'], tea_bottle: ['barley tea'],
  milk_bottle: ['milk'], peach_drink: ['peach water'], hat_knit: ['hat'], mask_paper: ['mask'], fan_paper: ['fan'], needle_kit: ['needle'], teru_bozu: ['teru'],
  soup_flask: ['flask'], umbrella_red: ['umbrella'], umbrella_blue: ['umbrella'], umbrella_clear: ['umbrella'],
}
const names = (id, group) => [...(NAMES[id] ?? [items[id].name.toLowerCase()]), ...(group === 'oden_*' ? ['oden'] : []), ...(group === 'onigiri_*' ? ['onigiri', 'rice ball'] : [])]
const says = (text, name) => new RegExp('\\b' + name + '(e?s)?\\b', 'i').test(text)

const bad = { a: [], b: [], c: [], d: [] }
let requests = 0, lines = 0
for (const [block, beats] of Object.entries(book.blocks)) for (const beat of beats) {
  if (beat.t !== 'want') continue
  requests++; lines += beat.hints.length
  const at = `${block} ${beat.who}`, asked = words(readings(beat.text).join(' ')), [first, , third] = beat.hints
  if (beat.hints.length < 3) bad.b.push(`${at}: ${beat.hints.length} hints`)
  if (first && readings(first).some((r) => [...words(r)].every((w) => asked.has(w)))) bad.a.push(`${at}: "${first}"`)
  for (const h of beat.hints) for (const r of readings(h)) if (r.length > 75) bad.c.push(`${at}: ${r.length} "${r}"`)
  if (!third) continue
  const takes = beat.takes.filter((t) => !t.stay)
  const accepted = takes.flatMap((t) => t.shopOnly ? ['anything'] : t.items.flatMap((group) =>
    Object.keys(items).filter((id) => group.endsWith('*') ? id.startsWith(group.slice(0, -1)) : id === group).flatMap((id) => names(id, group))))
  if (!readings(third).every((r) => accepted.some((n) => says(r, n)))) bad.d.push(`${at}: "${third}"`)
}
const titles = { a: 'first hint only repeats the request', b: 'fewer than three hints (not a failure)', c: 'hint over 75 characters', d: 'third hint names no accepted item' }
for (const k of 'abcd') { console.log(`(${k}) ${titles[k]}: ${bad[k].length}`); for (const x of bad[k]) console.log('    ' + x) }
console.log(`${requests} requests, ${lines} hint lines`)
const fail = bad.a.length + bad.c.length + bad.d.length
console.log(fail ? 'FAIL' : 'PASS'); process.exit(fail ? 1 : 0)
