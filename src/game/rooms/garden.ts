// Moss garden. Two sprigs, a knot, and there is something by the kettle in the evening.
import { coming } from './guests.ts'
import { promise, type Ctx, type Room, type Thing } from './kit.ts'

const herbs = { mint: 'mint', shiso: 'shiso', yomogi: 'mugwort' } as const
type Herb = keyof typeof herbs
const all = Object.keys(herbs) as Herb[]
/** What is found while picking, one each visit. */
const finds: { if?: (c: Ctx) => boolean; text: string }[] = [
  { if: (c) => c.s.bag.includes('seeds'), text: '(The packet by the till only said "thank you". It turns out to be mint.)' },
  { if: (c) => !!c.s.facts.six, text: '(There is one small stone footprint in the moss. The other foot must have been on the wall.)' },
  { if: (c) => c.key >= 4, text: '(A snail with a house on its back is asleep under the shiso. Upstairs has its light on.)' },
  { if: (c) => c.key >= 5, text: '(There\'s a leaf here with a caterpillar on it, and "10,000" written in one corner.)' },
  { if: (c) => c.key >= 6 && !!c.s.facts.kasa, text: '(Round hop marks go up to the mint and stop. The mint has been sniffed. It\'s wet.)' },
  { if: (c) => c.key >= 7 && !!c.s.facts.beto, text: '(A path is worn in the moss, exactly one person wide. You haven\'t been walking there.)' },
  { if: (c) => c.key >= 9 && !!c.s.facts.yama, text: '(A twig as long as the garden is leaning on the wall. Yamabiko must have been scratching.)' },
  { if: (c) => c.key >= 10, text: '(One rice cracker, planted upright and watered.)' },
  { if: (c) => c.key >= 13, text: '(The moss by the edge is pressed flat. Two people sat here for a while.)' },
]
const smells: Record<string, string> = {
  granny: 'Mugwort! I had that on my knees for a whole winter, dear. Didn\'t help. Smelled lovely.',
  office: 'It smells of outdoors in here. We have a picture of outdoors, at work.',
  student: 'What\'s that smell? It smells like I should go to bed early and drink water.',
  inspector: 'Are those on the inventory? ...No. I\'ll put "air".',
  tanuki: 'Leaves! By the kettle! And nobody told ME there was money lying about?',
  kitsune: 'You have been in the garden. There is moss on your knee. It suits you.',
  kappa: 'That is river mint. I am not accusing anybody. I am saying where it is from.',
  nurse: 'Oh, that smell. On the ward it all smells of lemon, and there\'s never been a lemon.',
  taxi: 'What have you got in that kettle? I\'ve had a pine tree on my mirror since spring. It gave up.',
  singer: 'Is that mint, love? I gargled with it before every show. Both shows.',
  baker: 'Put that in a bun and I\'d buy it. Then I\'d say I thought of it.',
  futakuchi: 'We could smell it from the corner. She says it\'s hers.',
  urashima: 'Oh, that\'s the smell from the path down to the boat!',
  yamabiko: '...Mountain. ...mountain...',
}
const bunch = (list: string[]) => [...new Set(list)].map((h) => herbs[h as Herb]).join(' and ')

export const garden: Room = {
  id: 'garden',
  things(c) {
    const g = c.t.garden, done = g.key === c.key, out: Thing[] = []
    all.forEach((h, i) => {
      const id = 'herb-' + h, u = c.held(id), taken = g.cut.filter((x) => x === h).length
      out.push({ id, spot: 'pot' + (i + 1), look: { shape: h + (done || taken ? '-cut' : '') }, turn: [0, i * 1.9, c.still ? 0 : u * 0.22], size: 1 + u * 0.06,
        label: done || g.cut.length >= 2 ? null : 'Pick some ' + herbs[h], hold: 0.8, start: 'leaf', done: 'pick', act: () => { g.cut.push(h) } })
    })
    const u = c.held('string')
    g.cut.forEach((h, i) => out.push({ id: 'sprig' + i, spot: 'string', look: { shape: 'sprig-' + h }, off: [(i ? 0.06 : -0.06) * (1 - u), 0.03, 0], turn: [Math.PI / 2, 0, (i ? 0.35 : -0.35) * (1 - u * 0.6)] }))
    out.push({ id: 'string', spot: 'string', look: g.cut.length ? { shape: 'loop' } : null, off: [0, 0.04, 0], size: 1 - u * 0.45, label: g.cut.length === 2 ? 'Tie them together' : null, hold: 1.1, start: 'cloth', done: 'leaf', act: (c) => tie(c) })
    // two hung there before you came; then one more for each you tied, the newest still green
    for (let i = 0; i < Math.min(11, g.count + 2); i++) out.push({ id: 'bundle' + i, spot: 'line' + (i + 1), look: { shape: g.count && i === Math.min(10, g.count + 1) ? 'bundle' : 'bundle-dry' }, turn: [0, i * 1.3, 0], size: 1.2 })
    if (g.count) out.push({ id: 'sprout', spot: 'pot4', look: { shape: 'sprout' }, size: 0.4 + 0.12 * Math.min(5, g.count) })
    return out
  },
}
async function tie(c: Ctx) {
  const g = c.t.garden
  g.ready = { night: c.key, herbs: g.cut, cups: 2 }; g.cut = []; g.key = c.key; g.count++
  const who = coming(c.book, c.s, c.key).sure.find((x) => smells[x] && !c.t.said.includes('herb.' + x))
  if (who) promise(c, who, 'herb.' + who)
  // which finds are left, without a list of its own: the save already keeps what was said
  const i = finds.findIndex((f, k) => !c.t.said.includes('find.' + k) && (!f.if || f.if(c)))
  if (i >= 0) { c.t.said.push('find.' + i); c.save(); await c.say('_', finds[i]!.text) }
}
garden.words = Object.fromEntries(Object.entries(smells).map(([who, text]) => ['herb.' + who, { text }]))

/** The other end of it, by the kettle in the shop. */
export function herbsByKettle(c: Ctx): Thing[] {
  const r = c.t.garden.ready, s = c.s
  if (!r || r.night !== s.night || r.cups < 1 || (s.phase !== 'evening' && s.phase !== 'two')) return []
  return [{ id: 'herbs', spot: 'herbs', look: { shape: 'bundle' }, turn: [Math.PI / 2, -1.45, 0], label: `Make tea with the ${bunch(r.herbs)}`, start: 'pour', hold: 1.2, done: 'cup', act: () => { r.cups--; c.gain('herb_tea') } }]
}
