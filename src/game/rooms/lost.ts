// Lost and found. Somebody's shadow waits on the paper, and one of the three things is theirs.
import { soonest } from './guests.ts'
import { reach } from '../hands/reach.ts'
import { promise, turnBy, type Ctx, type Room, type Thing } from './kit.ts'

type Case = { who: string; item: string; others: [string, string]; from?: number; if?: (c: Ctx) => boolean; clues: [string, string]; no: string; yes: string; word: string; yen?: number }
export const cases: Record<string, Case> = {
  roof: { who: 'office', item: 'umbrella_clear', others: ['umbrella_red', 'umbrella_blue'],
    clues: ['(He lifts one arm over his head. The lamp shines straight through whatever he\'s holding.)', '(He holds a door for a second, for nobody.)'],
    no: '(He holds it up. It throws a shadow on the shadow. He gives it back with a small bow.)', yes: '(He opens it. Then he moves over, to make room for a second person.)',
    word: 'I\'ve got my umbrella back. The one you can see the rain through. I\'d told the whole of thirty-two it was stolen.', yen: 100 },
  chapter: { who: 'student', item: 'notebook', others: ['magazine', 'newspaper'],
    clues: ['(It nods off standing up. One hand goes on writing, on nothing.)', '(It wakes up, counts on its fingers, gets to nine, and lies down again.)'],
    no: '(It reads the first line, and falls asleep on it.)', yes: '(It holds it by one corner and kisses it. Something falls out. It\'s a noodle.)',
    word: 'You found chapter nine! I\'d been making chapter nine up. I got a better mark for the one I made up.', yen: 50 },
  knees: { who: 'granny', item: 'gloves', others: ['hat_knit', 'towel'],
    clues: ['(She blows into her hands and rubs them. Then she looks through her pockets, her bag and both boots.)', '(She tries to tie a knot in the air. Her fingers are too cold.)'],
    no: '(She puts it on her head and shows you her profile. Then she blows into her hands again.)', yes: '(They fit. She counts the fingers. She counts them again.)',
    word: 'I found them, dear. The 1960 ones. They were on my hands. I don\'t know who to thank, so I\'m telling everyone.', yen: 100 },
  teeth: { who: 'kitsune', item: 'comb', others: ['fan_paper', 'bell'],
    clues: ['(She doesn\'t move at all. Behind her, the wall does.)', '(She picks something off her sleeve. A single hair, a long one. It is orange.)'],
    no: '(She closes her hand round it, and opens it, and it is back on the shelf.)', yes: '(She waits until you look away. There\'s a sound like a brush on a coat, for some time.)',
    word: 'I had mislaid something. It has been returned. We need not say what, or how many teeth.', yen: 200 },
  profile: { who: 'noppera', item: 'mask_paper', others: ['hat_knit', 'magazine'], from: 5,
    clues: ['(A good hat, a good collar. Between them there\'s nothing sticking out.)', '(He turns to the side, to show you. It doesn\'t help.)'],
    no: '(He waves it away. Then he just waves.)', yes: '(He puts it on and turns sideways. For the first time you can see which way he\'s looking.)', word: '' },
  question: { who: 'inspector', item: 'umbrella_red', others: ['notebook', 'newspaper'], from: 6,
    clues: ['(She puts a folder on her head, and steps back out of a drip.)', '(She pats the wall beside her, where you\'d lean something and then forget it.)'],
    no: '(She has two of those already. They\'re both on her head.)', yes: '(She takes it, walks off, and comes back for the folder.)',
    word: 'Somebody ran after me with my umbrella. I turned round and there was only a wall. I\'ve put it down as "received".', yen: 100 },
  bside: { who: 'singer', item: 'cassette', others: ['magazine', 'comb'],
    clues: ['(One hand goes up, the other goes to the heart. The mouth opens, and there\'s no sound.)', '(The shadow winds something in the air with one finger, to get back to the beginning.)'],
    no: '(It sings into it. Still nothing.)', yes: '(You can\'t hear it either. But the wall is humming, a little flat, about a lift.)',
    word: 'My tape\'s come home, love. Side two\'s me asking if it\'s still on.', yen: 100 },
  stub: { who: 'lanternghost', item: 'candle', others: ['matches', 'batteries'], from: 5,
    clues: ['(It\'s the only shadow you\'ve met that\'s brighter in the middle. It isn\'t very bright.)', '(It leans to look down into itself, and gets a fright.)'],
    no: '(It holds that well away from the paper.)', yes: '(The shadow jumps, and settles, and has edges again.)',
    word: 'I\'d lost my spare! Everyone should have a spare. If I go out, would you... No. Cheerful things. Boo!' },
  lid: { who: 'teapot', item: 'saucer_worn', others: ['tape', 'soap'], from: 4,
    clues: ['(It puts down a newspaper before it puts itself down. It\'s trying not to drip.)', '(It lifts one foot, and there\'s a ring.)'],
    no: '(It sits on it. It gets up again.)', yes: '(It sits down. Clink. It sighs, out of the spout.)',
    word: 'Got my saucer back. Three hundred years, and I\'d been leaving rings on people.' },
  ward: { who: 'nurse', item: 'key', others: ['coin', 'bell'], from: 4,
    clues: ['(She pats her left pocket, her right pocket, and then the pocket of somebody who isn\'t there.)', '(She rattles a cupboard door. It doesn\'t open.)'],
    no: '(She turns it in the air. It doesn\'t open anything either.)', yes: '(Click. She takes out one biscuit, eats it, and locks the cupboard again.)',
    word: 'We\'ve got the biscuit cupboard open. Eleven weeks. I\'m not allowed to say what we\'d tried.', yen: 100 },
}
/** Nobody's shadow on the paper: something small may go past (pieces/portraits.ts). */
export const paper = { bare: false, still: false }
const met = (c: Ctx, who: string) => Object.keys(c.s.stats).some((k) => (k.startsWith('came.') || k.startsWith('met.')) && k.endsWith('.' + who))
/** Whose shadow it is tonight: somebody the player knows, and the one who comes to the shop soonest. */
export function waiting(c: Ctx): string | null {
  const l = c.t.lost; if (l.key === c.key) return null
  const open = Object.entries(cases).filter(([id, k]) => !l.found.includes(id) && c.key >= (k.from ?? 0) && met(c, k.who) && (!k.if || k.if(c)))
  if (!l.found.length && open.some(([id]) => id === 'roof')) return 'roof' // the first one is an umbrella, on the morning after all the umbrellas
  const who = soonest(c.book, c.s, c.key, open.map(([, k]) => k.who))
  return open.find(([, k]) => k.who === who)?.[0] ?? null
}
export const lost: Room = {
  id: 'lost',
  things(c) {
    const l = c.t.lost, id = waiting(c), out: Thing[] = []; reach.out = id && l.held ? c.held('hands') : 0
    paper.bare = !id && !going; paper.still = c.still
    if (!id && going) out.push({ id: 'shadow', spot: 'screen', look: { shadow: cases[going]!.who, high: 1.4, cut: 0.31 }, stir: true }, { id: 'given', spot: 'screen', look: { prop: cases[going]!.item, dark: true }, ...(cases[going]!.item.startsWith('umbrella') ? { off: [-0.008, -0.03, -0.28], size: 0.8 } : { off: [-0.008, 0.26, -0.3] }), stir: true })
    if (id) {
      const k = cases[id]!
      out.push({ id: 'shadow', spot: 'screen', look: { shadow: k.who, high: 1.4, cut: 0.31 }, stir: true })
      turnBy([k.item, ...k.others], id.length + c.key).forEach((item, i) => {
        if (l.held === item) return // in the player's hand, which holds it out
        out.push({ id: 'thing-' + item, spot: 'thing' + (i + 1), look: { prop: item }, off: [0, 0, 0], ...(item.startsWith('umbrella') ? lying : {}), label: 'Take the ' + called[item], start: 'pick', act: () => { l.held = item } })
      })
      out.push({ id: 'hands', spot: 'hands', look: null, wide: 1.6, reach: 2.4, label: l.held ? `Hold out the ${called[l.held]}` : 'Look at the shadow', ...(l.held ? { hold: 0.7, act: (c) => hold(c, id) } : { act: (c) => look(c, id) }) })
    }
    // two finds of their own kind, over the hat and before the ball that lie there twice
    out.push({ id: 'odd1', spot: 'odd1', look: { prop: 'jizo_hat_3' }, turn: [0.12, 0, 0.1], size: 0.85 }, { id: 'odd2', spot: 'odd2', look: { prop: 'teru_bozu' }, turn: [-0.1, 0.2, 0] })
    l.found.slice(-8).forEach((f, i) => out.push({ id: 'tag' + i, spot: 'tag' + (i + 1), look: { prop: 'locker_tag' }, turn: [0, 0, 0.12 * Math.sin(i * 5)] }))
    return out
  },
  enter() { going = null; reach.out = 0 },
}
/** An umbrella is longer than the shelf is high: it lies there, a little askew. */
const lying = { turn: [0, 0.45, -1.53] as [number, number, number], off: [-0.24, 0.045, 0.12] as [number, number, number], size: 0.7 }
/** Whoever has just been given their thing back stays until you have seen it. */
let going: string | null = null
const called: Record<string, string> = { umbrella_clear: 'clear umbrella', umbrella_red: 'red umbrella', umbrella_blue: 'blue umbrella', notebook: 'notebook', magazine: 'magazine', newspaper: 'newspaper', gloves: 'gloves', hat_knit: 'knitted hat', towel: 'towel', comb: 'comb', fan_paper: 'paper fan', bell: 'bell', mask_paper: 'paper mask', cassette: 'cassette', candle: 'candle stub', matches: 'matches', batteries: 'batteries', saucer_worn: 'saucer', tape: 'sticky tape', soap: 'soap', key: 'key', coin: 'coin' }
let asked = 0
const look = (c: Ctx, id: string) => c.say('_', cases[id]!.clues[asked++ % 2]!)
async function hold(c: Ctx, id: string) {
  const l = c.t.lost, k = cases[id]!, right = l.held === k.item
  l.held = ''
  if (!right) { c.sound('put'); await c.say('_', k.no); return }
  l.key = c.key; l.found.push(id); if (k.word) promise(c, k.who, 'lost.' + id)
  going = id; c.save(); c.sound('success'); await c.say('_', k.yes); going = null
}
lost.words = Object.fromEntries(Object.entries(cases).filter(([, k]) => k.word).map(([id, k]) => ['lost.' + id, { text: k.word, ...(k.yen ? { yen: k.yen } : {}) }]))
